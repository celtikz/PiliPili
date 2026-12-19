/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import {
  isMuted,
  playBetSound,
  playCardSound,
  playCheatAlertSound,
  playMissionSound,
  playPiliPenaltySound,
  playTrickWinSound,
  playVictorySound,
  setMuted,
} from './lib/audio';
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
  const [muted, setMutedState] = useState(() => isMuted());

  const prevPhaseRef = useRef<string | null>(null);
  const prevTrickLenRef = useRef<number>(0);
  const prevCheatIdRef = useRef<string | null>(null);

  // Auto-dismiss transient error banner
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(clearError, 4500);
    return () => clearTimeout(t);
  }, [error, clearError]);

  // Play subtle Web Audio cues on real server state transitions
  useEffect(() => {
    if (!state) {
      prevPhaseRef.current = null;
      prevTrickLenRef.current = 0;
      prevCheatIdRef.current = null;
      return;
    }

    if (state.phase !== prevPhaseRef.current) {
      if (state.phase === 'MISSION_REVEAL') playMissionSound();
      if (state.phase === 'TRICK_RESULT') playTrickWinSound();
      if (state.phase === 'ROUND_SUMMARY') {
        const myRes = state.lastRoundResults?.find((r) => r.playerId === state.myId);
        if (myRes && myRes.penalty > 0) playPiliPenaltySound();
        else playTrickWinSound();
      }
      if (state.phase === 'GAME_OVER') playVictorySound();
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

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setMutedState(next);
  };

  return (
    <>
      {!state ? (
        <HomeView
          connected={connected}
          joining={joining}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
          onOpenRules={() => setRulesOpen(true)}
        />
      ) : state.phase === 'LOBBY' ? (
        <LobbyView
          state={state}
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
          muted={muted}
          onToggleMute={toggleMute}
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
