/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  playBetSound,
  playCardSound,
  playCheatAlertSound,
  playMissionSound,
  playPiliPenaltySound,
  playTickSound,
  playTrickWinSound,
  playTurnBellSound,
  playVictorySound,
} from './lib/audio';
import {
  CARD_BACK_MAP,
  FELT_THEME_MAP,
  getNewlyUnlockedItems,
  loadProfile,
  saveProfile,
  type CardBackId,
  type FeltThemeId,
  type PlayerProfile,
} from './lib/profile';
import {
  fetchDiscordStatus,
  syncDiscordProfile,
  type DiscordUser,
} from './lib/discordAuth';
import { usePiliSocket } from './lib/usePiliSocket';
import { HomeView } from './components/HomeView';
import { LobbyView } from './components/LobbyView';
import { GameTableView } from './components/GameTableView';
import { RulesModal } from './components/RulesModal';
import { ScoreboardPanel } from './components/ScoreboardPanel';

export default function App() {
  const { state, connected, error, joining, clearError, send, createRoom, joinRoom, leaveRoom } = usePiliSocket();
  const [rulesOpen, setRulesOpen] = useState(false);
  const [scoreboardOpen, setScoreboardOpen] = useState(false);
  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const [newlyUnlocked, setNewlyUnlocked] = useState<string[]>([]);
  const [discordUser, setDiscordUser] = useState<DiscordUser | null>(null);

  const prevPhaseRef = useRef<string | null>(null);
  const prevTrickLenRef = useRef<number>(0);
  const prevCheatIdRef = useRef<string | null>(null);
  const prevTurnMineRef = useRef<boolean>(false);
  const recordedRoundKeyRef = useRef<string | null>(null);
  const recordedGameKeyRef = useRef<string | null>(null);
  const lastMemoryTickRef = useRef<number | null>(null);

  const refreshDiscordStatus = async () => {
    const status = await fetchDiscordStatus();
    setDiscordUser(status.connected ? status.user : null);
    if (status.connected && status.profile) {
      const serverProfile = status.profile;
      setProfile((prev) => {
        const mergedStats = {
          gamesPlayed: Math.max(prev.stats.gamesPlayed, serverProfile.stats.gamesPlayed),
          wins: Math.max(prev.stats.wins, serverProfile.stats.wins),
          perfectBets: Math.max(prev.stats.perfectBets, serverProfile.stats.perfectBets),
          jokerWins: Math.max(prev.stats.jokerWins, serverProfile.stats.jokerWins),
          currentStreak: Math.max(prev.stats.currentStreak, serverProfile.stats.currentStreak),
          bestStreak: Math.max(prev.stats.bestStreak, serverProfile.stats.bestStreak),
        };
        const merged: PlayerProfile = {
          stats: mergedStats,
          feltTheme: FELT_THEME_MAP[prev.feltTheme]?.isUnlocked(mergedStats)
            ? prev.feltTheme
            : 'emerald',
          cardBack: CARD_BACK_MAP[prev.cardBack]?.isUnlocked(mergedStats)
            ? prev.cardBack
            : 'classic',
        };
        saveProfile(merged);
        void syncDiscordProfile(merged);
        return merged;
      });
    }
  };

  useEffect(() => {
    void refreshDiscordStatus();
  }, []);

  const commitProfile = (updater: (prev: PlayerProfile) => PlayerProfile) => {
    setProfile((prev) => {
      const next = updater(prev);
      saveProfile(next);
      if (discordUser) {
        void syncDiscordProfile(next);
      }
      return next;
    });
  };

  // Auto-dismiss transient error banner
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(clearError, 4500);
    return () => clearTimeout(t);
  }, [error, clearError]);

  // Play Web Audio cues and record local session stats on real server transitions
  useEffect(() => {
    if (!state) {
      prevPhaseRef.current = null;
      prevTrickLenRef.current = 0;
      prevCheatIdRef.current = null;
      prevTurnMineRef.current = false;
      recordedRoundKeyRef.current = null;
      recordedGameKeyRef.current = null;
      lastMemoryTickRef.current = null;
      return;
    }

    const isTurnMine =
      (state.phase === 'BETTING' || state.phase === 'TRICK_PLAY') &&
      state.currentTurnPlayerId === state.myId;
    if (isTurnMine && !prevTurnMineRef.current) {
      playTurnBellSound();
    }
    prevTurnMineRef.current = isTurnMine;

    if (state.phase !== prevPhaseRef.current) {
      if (state.phase === 'LOBBY') {
        recordedRoundKeyRef.current = null;
        recordedGameKeyRef.current = null;
        setNewlyUnlocked([]);
      }
      if (state.phase === 'MISSION_REVEAL') {
        playMissionSound();
        if (state.roundNumber === 1) {
          setNewlyUnlocked([]);
        }
      }
      if (state.phase === 'TRICK_RESULT') {
        playTrickWinSound();
        // Track Joker trick wins locally
        const winningCard = state.currentTrick.find(
          (pc) => pc.playerId === state.lastTrickWinnerId && pc.playerId === state.myId,
        );
        if (winningCard?.card.isJoker) {
          commitProfile((prev) => ({
            ...prev,
            stats: { ...prev.stats, jokerWins: prev.stats.jokerWins + 1 },
          }));
        }
      }
      if (state.phase === 'ROUND_SUMMARY') {
        const myRes = state.lastRoundResults?.find((r) => r.playerId === state.myId);
        if (myRes && myRes.penalty > 0) playPiliPenaltySound();
        else playTrickWinSound();

        const roundKey = `${state.code}:${state.roundNumber}`;
        if (myRes && myRes.role !== 'saboteur' && myRes.penalty <= 0 && recordedRoundKeyRef.current !== roundKey) {
          recordedRoundKeyRef.current = roundKey;
          setProfile((prev) => {
            const nextStats = { ...prev.stats, perfectBets: prev.stats.perfectBets + 1 };
            const unlocked = getNewlyUnlockedItems(prev.stats, nextStats);
            if (unlocked.length > 0) {
              setNewlyUnlocked((curr) => [...new Set([...curr, ...unlocked])]);
            }
            const next = { ...prev, stats: nextStats };
            saveProfile(next);
            if (discordUser) void syncDiscordProfile(next);
            return next;
          });
        }
      }
      if (state.phase === 'GAME_OVER') {
        playVictorySound();
        const gameKey = `${state.code}:${state.roundNumber}:${state.winnerIds.join(',')}`;
        if (recordedGameKeyRef.current !== gameKey) {
          recordedGameKeyRef.current = gameKey;
          const iWon = state.winnerIds.includes(state.myId);
          setProfile((prev) => {
            const nextStreak = iWon ? prev.stats.currentStreak + 1 : 0;
            const nextStats = {
              ...prev.stats,
              gamesPlayed: prev.stats.gamesPlayed + 1,
              wins: prev.stats.wins + (iWon ? 1 : 0),
              currentStreak: nextStreak,
              bestStreak: Math.max(prev.stats.bestStreak, nextStreak),
            };
            const unlocked = getNewlyUnlockedItems(prev.stats, nextStats);
            if (unlocked.length > 0) {
              setNewlyUnlocked((curr) => [...new Set([...curr, ...unlocked])]);
            }
            const next = { ...prev, stats: nextStats };
            saveProfile(next);
            if (discordUser) void syncDiscordProfile(next);
            return next;
          });
        }
      }
      prevPhaseRef.current = state.phase;
    }

    if (state.phase === 'TRICK_PLAY' && state.currentTrick.length > prevTrickLenRef.current) {
      playCardSound();
    }
    prevTrickLenRef.current = state.currentTrick.length;

    const cheatId = state.activeCheatEvent?.id ?? null;
    if (cheatId && cheatId !== prevCheatIdRef.current && !state.activeCheatEvent?.resolved) {
      playCheatAlertSound();
    }
    prevCheatIdRef.current = cheatId;
  }, [state]);

  // Countdown tick cues during the 3-second Memory mission reveal
  useEffect(() => {
    if (!state || state.phase !== 'BETTING' || state.activeMission?.id !== 'base_memory_3s' || !state.memoryRevealEndsAt) {
      lastMemoryTickRef.current = null;
      return;
    }
    const endAt = state.memoryRevealEndsAt;
    const id = window.setInterval(() => {
      const rem = endAt - Date.now();
      if (rem <= 0) {
        clearInterval(id);
        return;
      }
      const sec = Math.ceil(rem / 1000);
      if (sec <= 3 && sec !== lastMemoryTickRef.current) {
        lastMemoryTickRef.current = sec;
        playTickSound(sec === 1);
      }
    }, 100);
    return () => clearInterval(id);
  }, [state?.phase, state?.activeMission?.id, state?.memoryRevealEndsAt]);

  const handleSelectFeltTheme = (feltTheme: FeltThemeId) => {
    if (!FELT_THEME_MAP[feltTheme]?.isUnlocked(profile.stats)) return;
    commitProfile((prev) => ({ ...prev, feltTheme }));
  };

  const handleSelectCardBack = (cardBack: CardBackId) => {
    if (!CARD_BACK_MAP[cardBack]?.isUnlocked(profile.stats)) return;
    commitProfile((prev) => ({ ...prev, cardBack }));
  };

  return (
    <>
      {!state ? (
        <HomeView
          connected={connected}
          joining={joining}
          discordUser={discordUser}
          onRefreshDiscord={() => void refreshDiscordStatus()}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
          onOpenRules={() => setRulesOpen(true)}
        />
      ) : state.phase === 'LOBBY' ? (
        <LobbyView
          state={state}
          profile={profile}
          discordUser={discordUser}
          onRefreshDiscord={() => void refreshDiscordStatus()}
          onSelectFeltTheme={handleSelectFeltTheme}
          onSelectCardBack={handleSelectCardBack}
          onUpdateSettings={(settings) => send({ type: 'room:updateSettings', settings })}
          onUpdateHat={(hat) => send({ type: 'room:updateHat', hat })}
          onUpdateColor={(color) => send({ type: 'room:updateColor', color })}
          onAddBot={(difficulty) => send({ type: 'room:addBot', difficulty })}
          onRemovePlayer={(playerId) => send({ type: 'room:removePlayer', playerId })}
          onStartGame={() => send({ type: 'room:startGame' })}
          onLeave={leaveRoom}
          onOpenRules={() => setRulesOpen(true)}
        />
      ) : (
        <GameTableView
          state={state}
          feltTheme={profile.feltTheme}
          cardBack={profile.cardBack}
          stats={profile.stats}
          newlyUnlocked={newlyUnlocked}
          onOpenScoreboard={() => setScoreboardOpen(true)}
          onOpenRules={() => setRulesOpen(true)}
          onLeave={leaveRoom}
          onContinueMission={() => send({ type: 'game:continueFromMission' })}
          onPlaceBet={(bet) => {
            playBetSound();
            send({ type: 'game:placeBet', bet });
          }}
          onPickMysteryCard={(cardId) => {
            playCardSound();
            send({ type: 'game:pickMysteryCard', cardId });
          }}
          onAdjustBet={(targetPlayerId, delta) => {
            playBetSound();
            send({ type: 'game:adjustBet', targetPlayerId, delta });
          }}
          onPassOneCard={(cardId) => {
            playCardSound();
            send({ type: 'game:passOneCard', cardId });
          }}
          onPlayCard={(cardId, jokerValue) => {
            playCardSound();
            send({ type: 'game:playCard', cardId, jokerValue });
          }}
          onGiftPili={(targetPlayerId) => send({ type: 'game:giftPili', targetPlayerId })}
          onSwapPilis={(targetPlayerId) => send({ type: 'game:swapPilis', targetPlayerId })}
          onCheatAttempt={() => send({ type: 'game:cheatAttempt' })}
          onCheatAccuse={(cheaterId) => send({ type: 'game:cheatAccuse', cheaterId })}
          onNextRound={() => send({ type: 'game:nextRound' })}
          onRematch={() => send({ type: 'game:rematch' })}
          onBackToLobby={() => send({ type: 'game:backToLobby' })}
        />
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />

      {state && (
        <ScoreboardPanel
          open={scoreboardOpen}
          onClose={() => setScoreboardOpen(false)}
          state={state}
        />
      )}

      {error && (
        <div
          role="alert"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] max-w-md px-4 py-2.5 rounded-xl bg-[#7f1d1d] border border-[#f87171]/60 text-[#fecaca] text-xs font-semibold shadow-2xl animate-fade-up"
        >
          {error}
        </div>
      )}
    </>
  );
}
