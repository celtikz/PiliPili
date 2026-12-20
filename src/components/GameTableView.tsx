import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Box,
  Check,
  Clock,
  Copy,
  Crown,
  Eye,
  LogOut,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  MISSION_MAP,
  type PlayingCard,
  type RoomStateView,
} from '../../shared/types';
import {
  formatPodiumForDiscord,
  type CardBackId,
  type FeltThemeId,
  type PlayerStats,
} from '../lib/profile';
import {
  CardBackView,
  ChiliIcon,
  MissionCardView,
  PlayingCardView,
} from './CardVisuals';
import { TavernScene3D, type TableViewMode } from './TavernScene3D';
import { HatIcon } from './HatIcon';
import { AudioSettingsMenu } from './AudioSettingsMenu';
import { MissionIntroOverlay } from './MissionIntroOverlay';

interface GameTableViewProps {
  state: RoomStateView;
  feltTheme: FeltThemeId;
  cardBack: CardBackId;
  stats: PlayerStats;
  newlyUnlocked: string[];
  onOpenScoreboard: () => void;
  onOpenRules: () => void;
  onLeave: () => void;
  onContinueMission: () => void;
  onPlaceBet: (bet: number) => void;
  onPickMysteryCard: (cardId: string) => void;
  onAdjustBet: (targetPlayerId: string, delta: -1 | 0 | 1) => void;
  onPassOneCard: (cardId: string) => void;
  onPlayCard: (cardId: string, jokerValue?: number) => void;
  onGiftPili: (targetPlayerId: string | null) => void;
  onSwapPilis: (targetPlayerId: string) => void;
  onCheatAttempt: () => void;
  onCheatAccuse: (cheaterId: string) => void;
  onNextRound: () => void;
  onRematch: () => void;
  onBackToLobby: () => void;
}

export const GameTableView: React.FC<GameTableViewProps> = ({
  state,
  feltTheme,
  cardBack,
  stats,
  newlyUnlocked,
  onOpenScoreboard,
  onOpenRules,
  onLeave,
  onContinueMission,
  onPlaceBet,
  onPickMysteryCard,
  onAdjustBet,
  onPassOneCard,
  onPlayCard,
  onGiftPili,
  onSwapPilis,
  onCheatAttempt,
  onCheatAccuse,
  onNextRound,
  onRematch,
  onBackToLobby,
}) => {
  const [jokerPromptCard, setJokerPromptCard] = useState<PlayingCard | null>(null);
  const [jokerValue, setJokerValue] = useState<number>(56);
  const [showMissionDetail, setShowMissionDetail] = useState(false);
  const [viewMode, setViewMode] = useState<TableViewMode>('bar3d');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [penaltyShake, setPenaltyShake] = useState(false);
  const [copiedDiscord, setCopiedDiscord] = useState(false);
  const [missionIntroDoneKey, setMissionIntroDoneKey] = useState<string | null>(null);
  const [introReplayNonce, setIntroReplayNonce] = useState(0);

  const missionIntroKey =
    state.phase === 'MISSION_REVEAL' && state.activeMission
      ? `${state.code}:${state.roundNumber}:${state.activeMission.id}:${introReplayNonce}`
      : null;
  const showMissionIntro = Boolean(missionIntroKey && missionIntroDoneKey !== missionIntroKey);

  const me = state.players.find((p) => p.id === state.myId)!;
  const opponents = state.players.filter((p) => p.id !== state.myId);
  const missionDef = state.activeMission ? MISSION_MAP[state.activeMission.id] : null;
  const isSimul = state.activeMission?.id === 'simultaneous';
  const mySimulPlayed = isSimul && state.currentTrick.some((pc) => pc.playerId === state.myId);
  const isMyBetTurn = state.phase === 'BETTING' && state.currentTurnPlayerId === state.myId && me.role !== 'saboteur';
  const isMyPlayTurn =
    state.phase === 'TRICK_PLAY' &&
    ((isSimul && !mySimulPlayed && state.myHand.length > 0) ||
      (!isSimul && state.currentTurnPlayerId === state.myId));
  const isMyMysteryPick = state.phase === 'MYSTERY_PICK' && !me.hasMysteryCard;
  const isMyPassCard = state.phase === 'PASS_ONE_CARD' && !me.hasPassedCard;
  const isMyAdjustBet = state.phase === 'ADJUST_BET' && state.pendingAdjustBetPlayerIds[0] === state.myId;
  const isMyGiftPili = state.phase === 'GIFT_PILI' && state.pendingGiftPiliPlayerId === state.myId;
  const isMySwapPilis = state.phase === 'SWAP_PILIS' && state.pendingSwapPilisPlayerId === state.myId;

  const canCheat =
    state.activeMission?.id === 'guardians' &&
    (state.phase === 'BETTING' || state.phase === 'TRICK_PLAY') &&
    me.role !== 'guardian' &&
    me.pilis > 0 &&
    !me.hasCheatedThisRound &&
    (!state.activeCheatEvent || state.activeCheatEvent.resolved);

  const cheatActive = Boolean(state.activeCheatEvent && !state.activeCheatEvent.resolved);
  const memoryActive =
    state.phase === 'BETTING' &&
    state.activeMission?.id === 'base_memory_3s' &&
    state.memoryRevealEndsAt !== null &&
    state.memoryRevealEndsAt > nowMs;

  useEffect(() => {
    if (!cheatActive) return;
    const id = setInterval(() => setNowMs(Date.now()), 200);
    return () => clearInterval(id);
  }, [cheatActive]);

  useEffect(() => {
    if (!state.memoryRevealEndsAt || state.phase !== 'BETTING' || state.activeMission?.id !== 'base_memory_3s') {
      return;
    }
    const endAt = state.memoryRevealEndsAt;
    let rafId = 0;
    const tick = () => {
      const now = Date.now();
      setNowMs(now);
      if (now < endAt) {
        rafId = requestAnimationFrame(tick);
      }
    };
    tick();
    return () => cancelAnimationFrame(rafId);
  }, [state.memoryRevealEndsAt, state.phase, state.activeMission?.id]);

  // Brief tactile screen shake when receiving a Pili penalty at round end
  useEffect(() => {
    if (state.phase !== 'ROUND_SUMMARY') return;
    const myRes = state.lastRoundResults?.find((r) => r.playerId === state.myId);
    if (!myRes || myRes.penalty <= 0) return;
    setPenaltyShake(true);
    const t = window.setTimeout(() => setPenaltyShake(false), 450);
    return () => clearTimeout(t);
  }, [state.phase, state.roundNumber, state.myId, state.lastRoundResults]);

  const handleCopyDiscord = async () => {
    try {
      await navigator.clipboard.writeText(formatPodiumForDiscord(state));
      setCopiedDiscord(true);
      window.setTimeout(() => setCopiedDiscord(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCardClick = (card: PlayingCard) => {
    if (isMyMysteryPick) {
      onPickMysteryCard(card.id);
      return;
    }
    if (isMyPassCard) {
      onPassOneCard(card.id);
      return;
    }
    if (isMyPlayTurn) {
      if (!state.playableCardIds.includes(card.id)) return;
      if (card.isJoker) {
        const defaultVal =
          me.bet !== null && me.tricksWon >= me.bet && me.role !== 'saboteur' ? 0 : 56;
        setJokerValue(defaultVal);
        setJokerPromptCard(card);
        return;
      }
      onPlayCard(card.id);
    }
  };

  const confirmJoker = () => {
    if (!jokerPromptCard) return;
    onPlayCard(jokerPromptCard.id, jokerValue);
    setJokerPromptCard(null);
  };

  const phaseLabel = (() => {
    switch (state.phase) {
      case 'MISSION_REVEAL':
        return 'Lecture Mission';
      case 'BETTING':
        return 'Paris en cours';
      case 'MYSTERY_PICK':
        return 'Carte mystère';
      case 'ADJUST_BET':
        return 'Ajustement ±1';
      case 'PASS_ONE_CARD':
        return 'Passage 1 carte';
      case 'TRICK_PLAY':
        return isSimul ? 'Pli simultané' : `Pli ${state.trickNumber}/${state.totalTricks}`;
      case 'TRICK_RESULT':
        return 'Fin du pli';
      case 'GIFT_PILI':
        return 'Cadeau Pili';
      case 'SWAP_PILIS':
        return 'Échange de Pilis';
      case 'ROUND_SUMMARY':
        return 'Fin de manche';
      case 'GAME_OVER':
        return 'Partie terminée';
      default:
        return '';
    }
  })();

  const cheatSecondsLeft =
    cheatActive && state.activeCheatEvent
      ? Math.max(0, Math.ceil((state.activeCheatEvent.expiresAt - nowMs) / 1000))
      : 0;

  // Mission acknowledgement stats (human connected players)
  const humanPlayers = state.players.filter((p) => !p.isBot && p.isConnected);
  const ackedCount = humanPlayers.filter((p) => p.hasAcknowledgedMission).length;
  const iAckedMission = Boolean(me.hasAcknowledgedMission);

  const is3D = viewMode === 'bar3d';

  return (
    <div className={`relative min-h-screen w-full flex flex-col overflow-x-hidden ${penaltyShake ? 'animate-pili-penalty' : ''}`}>
      {/* Live Procedural Three.js Liar's Bar Tavern Scene with 3D characters & cards on felt */}
      <TavernScene3D
        viewMode={viewMode}
        opponents={opponents}
        myId={state.myId}
        currentTrick={state.currentTrick}
        phase={state.phase}
        currentTurnPlayerId={state.currentTurnPlayerId}
        lastTrickWinnerId={state.lastTrickWinnerId}
        trickNumber={state.trickNumber}
        activeMission={state.activeMission}
        feltTheme={feltTheme}
        cardBack={cardBack}
      />
      {/* Subtle dark vignette (no backdrop-blur for smooth WebGL performance) */}
      <div className="fixed inset-0 z-[1] bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0)_28%,rgba(12,6,4,0.62)_100%)] pointer-events-none" />

      {/* Top HUD Bar (solid warm rgba without backdrop-filter over WebGL) */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 sm:px-6 py-2.5 bg-[rgba(22,12,8,0.88)] border-b border-[#f5d6a5]/15">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-display font-extrabold text-base sm:text-lg text-[#fbf6ec] whitespace-nowrap shrink-0">
            Pili-Pili
          </span>
          <span className="text-[#806a55] hidden sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline text-xs text-[#d8c8b0] whitespace-nowrap tabular-nums">
            Manche {state.roundNumber}
          </span>
          <span className="text-[#806a55] hidden md:inline" aria-hidden="true">·</span>
          <span className="hidden md:inline text-xs font-medium text-[#f5c419] whitespace-nowrap">
            {phaseLabel}
          </span>
        </div>

        {/* Active Mission Chip */}
        <div className="flex items-center justify-center min-w-0">
          {state.activeMission ? (
            <MissionCardView
              mission={state.activeMission}
              compact
              onClick={() => setShowMissionDetail(true)}
            />
          ) : (
            <span className="text-xs text-[#d8c8b0] whitespace-nowrap">
              Classique · {state.cardsDealt} cartes
            </span>
          )}
        </div>

        {/* Actions + 3D Camera Switch */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'bar3d' ? 'topdown' : 'bar3d'))}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#2e1c15] hover:bg-[#3e261d] border border-[#f5d6a5]/18 text-xs font-semibold text-[#f5c419] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Changer l'angle de caméra"
          >
            <Box className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{is3D ? 'Vue 3D Bar' : 'Vue Dessus'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenScoreboard}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#2e1c15] hover:bg-[#3e261d] border border-[#f5d6a5]/15 text-xs font-semibold text-[#fbf6ec] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#f5c419]" />
            <span className="hidden sm:inline">Scores</span>
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            className="p-1.5 rounded-lg text-[#d8c8b0] hover:text-[#fbf6ec] hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Règles"
          >
            <BookOpen className="w-4 h-4" />
          </button>
          <AudioSettingsMenu />
          <button
            type="button"
            onClick={onLeave}
            className="p-1.5 rounded-lg text-[#fca5a5] hover:bg-[#dc2626]/20 transition-colors cursor-pointer"
            aria-label="Quitter la salle"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Playfield */}
      <main className="relative z-10 flex-1 flex flex-col justify-between px-3 sm:px-6 pt-3 pb-3 gap-2 max-w-7xl w-full mx-auto">
        {/* Opponents seated across the Liar's Bar table (gentle curved arc in 3D mode) */}
        <section className="flex flex-wrap items-start justify-center gap-2.5 sm:gap-4 pt-1">
          {opponents.map((opp, idx) => {
            const isBettingActive = state.phase === 'BETTING' && opp.isTurn;
            const isPlayingActive =
              state.phase === 'TRICK_PLAY' &&
              ((isSimul && !opp.hasSubmittedSimultaneous) || (!isSimul && opp.isTurn));
            const isWinner = state.phase === 'TRICK_RESULT' && state.lastTrickWinnerId === opp.id;
            const activeRing = isWinner
              ? 'ring-2 ring-[#f5c419] bg-[rgba(59,38,17,0.92)]'
              : isBettingActive || isPlayingActive
                ? 'ring-2 ring-[#f5c419]/85 bg-[rgba(46,29,22,0.94)]'
                : 'border border-[#f5d6a5]/18 bg-[rgba(26,15,11,0.86)]';

            // Semicircular arc dip for outer players in 3D Bar mode
            const mid = (opponents.length - 1) / 2;
            const distFromMid = Math.abs(idx - mid);
            const arcOffset = is3D && opponents.length >= 3 ? Math.round(distFromMid * 16) : 0;

            return (
              <div
                key={opp.id}
                style={{ transform: arcOffset > 0 ? `translateY(${arcOffset}px)` : undefined }}
                className={`min-w-[144px] max-w-[225px] rounded-xl px-3 py-2.5 transition-all shadow-[0_12px_28px_rgba(0,0,0,0.55)] ${activeRing}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="relative w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-[#fbf6ec] shrink-0 border border-black/40"
                      style={{ backgroundColor: opp.avatarColor }}
                    >
                      {opp.isBot ? <Bot className="w-3.5 h-3.5" /> : opp.name.charAt(0).toUpperCase()}
                      {opp.hat && opp.hat !== 'none' && (
                        <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 pointer-events-none">
                          <HatIcon hat={opp.hat} color={opp.avatarColor} className="w-5 h-5 drop-shadow" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="font-semibold text-xs text-[#fbf6ec] truncate">{opp.name}</span>
                        {opp.isDealer && (
                          <span className="text-[10px] font-mono text-[#f5c419]" title="Donneur">D</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[#d8c8b0] tabular-nums">
                        <ChiliIcon className="w-3 h-3" />
                        <span className="font-mono font-bold text-[#fbf6ec]">{opp.pilis}</span>
                        {opp.role === 'guardian' && (
                          <span className="text-[#86efac]">· Gardien</span>
                        )}
                        {opp.role === 'saboteur' && (
                          <span className="text-[#fb923c]">· Saboteur</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bet / tricks row */}
                <div className="mt-2 pt-1.5 border-t border-[#f5d6a5]/10 flex items-center justify-between text-[11px] tabular-nums">
                  <span className="text-[#b9a68f]">
                    {opp.role === 'saboteur'
                      ? 'Sans pari'
                      : opp.bet === null
                        ? 'Pari : …'
                        : `Pari : ${opp.bet}${opp.betAdjusted ? '*' : ''}`}
                  </span>
                  <span className="font-mono font-bold text-[#fbf6ec]">
                    Plis {opp.tricksWon}
                  </span>
                </div>

                {/* Visible cards (front_cards or visible_cards) */}
                {opp.visibleHand && opp.visibleHand.length > 0 ? (
                  <div className="mt-2 flex items-center justify-center gap-1 flex-wrap">
                    {opp.visibleHand.map((c) => (
                      <PlayingCardView key={c.id} card={c} size="xs" />
                    ))}
                  </div>
                ) : (
                  <div className="mt-2 flex items-center justify-between text-[10px] text-[#b9a68f]">
                    <span className="tabular-nums">{opp.handCount} carte{opp.handCount > 1 ? 's' : ''}</span>
                    <div className="flex items-center gap-1">
                      {opp.hasMysteryCard && <span className="text-[#f5c419]">? mystère</span>}
                      {state.phase === 'PASS_ONE_CARD' && opp.hasPassedCard && (
                        <span className="text-[#86efac]">Prêt</span>
                      )}
                      {isSimul && state.phase === 'TRICK_PLAY' && opp.hasSubmittedSimultaneous && (
                        <span className="text-[#86efac]">Posé</span>
                      )}
                    </div>
                  </div>
                )}

                {!opp.isConnected && !opp.isBot && (
                  <div className="mt-1 text-[10px] text-[#fca5a5]">Déconnecté</div>
                )}
              </div>
            );
          })}
        </section>

        {/* Active Cheat Alert Banner (Mission: Gardiens) */}
        {state.activeCheatEvent && (
          <div className="mx-auto max-w-xl w-full animate-shake-soft">
            {!state.activeCheatEvent.resolved ? (
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-[#7f1d1d]/95 border-2 border-[#f5c419] text-[#fbf6ec] shadow-xl">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                  <ShieldAlert className="w-5 h-5 text-[#f5c419] shrink-0" />
                  <span>
                    {state.activeCheatEvent.cheaterId === state.myId
                      ? `Chut ! Vous tentez de défausser 1 Pili… (${cheatSecondsLeft}s)`
                      : `${state.activeCheatEvent.cheaterName} tente de tricher ! (${cheatSecondsLeft}s)`}
                  </span>
                </div>
                {me.role === 'guardian' && state.activeCheatEvent.cheaterId !== state.myId && (
                  <button
                    type="button"
                    onClick={() => onCheatAccuse(state.activeCheatEvent!.cheaterId)}
                    className="px-3 py-1.5 rounded-lg bg-[#f5c419] hover:bg-[#fde047] text-[#1c100c] font-display font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Accuser !
                  </button>
                )}
              </div>
            ) : (
              <div
                className={`text-center px-4 py-2 rounded-xl text-xs font-semibold border ${
                  state.activeCheatEvent.succeeded
                    ? 'bg-[#14532d]/95 border-[#4ade80]/50 text-[#bbf7d0]'
                    : 'bg-[#7f1d1d]/95 border-[#f87171]/50 text-[#fecaca]'
                }`}
              >
                {state.activeCheatEvent.succeeded
                  ? `${state.activeCheatEvent.cheaterName} a réussi sa triche (−1 Pili) !`
                  : `${state.activeCheatEvent.caughtBy} a attrapé ${state.activeCheatEvent.cheaterName} (+1 Pili) !`}
              </div>
            )}
          </div>
        )}

        {/* Center 3D Felt Trick Arena (sitting directly on the lit Three.js tavern table!) */}
        <section className="flex-1 flex flex-col items-center justify-center min-h-[220px] py-2 gap-3">
          {/* Betting summary bar */}
          {state.phase === 'BETTING' && (
            <div className="bg-[rgba(22,12,8,0.88)] border border-[#f5d6a5]/22 rounded-xl px-4 py-2 text-center space-y-1 shadow-xl">
              <div className="flex items-center justify-center gap-3 text-xs text-[#e9dcc8] tabular-nums">
                <span>Cartes distribuées : <strong className="font-mono text-[#fbf6ec]">{state.cardsDealt}</strong></span>
                <span aria-hidden="true">·</span>
                <span>Somme des paris : <strong className="font-mono text-[#f5c419]">{state.totalBetsPlaced}</strong></span>
              </div>
              {memoryActive && state.memoryRevealEndsAt !== null && (() => {
                const remainingMs = Math.max(0, state.memoryRevealEndsAt - nowMs);
                const pct = Math.max(0, Math.min(100, (remainingMs / 3000) * 100));
                const barColor =
                  pct > 60 ? '#4ade80' : pct > 30 ? '#f5c419' : '#ef4444';
                return (
                  <div className="pt-1 space-y-1">
                    <div className="flex items-center justify-between gap-4 text-[11px] font-bold tabular-nums">
                      <span className="text-[#f5c419]">Mémorisez vos cartes !</span>
                      <span style={{ color: barColor }}>{(remainingMs / 1000).toFixed(1)}s</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-black/50 border border-[#f5d6a5]/20 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-[background-color] duration-150"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: barColor,
                          boxShadow: `0 0 10px ${barColor}66`,
                        }}
                      />
                    </div>
                  </div>
                );
              })()}
              {state.activeMission?.id === 'base_forbid_bet' && state.activeMission.forbiddenBetValue !== undefined && (
                <p className="text-xs font-semibold text-[#fca5a5]">
                  Mission : interdiction de parier <span className="font-mono">{state.activeMission.forbiddenBetValue}</span>.
                </p>
              )}
              {state.forbiddenBetForCurrentPlayer !== null && (
                <p className="text-xs font-semibold text-[#fca5a5]">
                  Dernier pari : interdiction de parier <span className="font-mono">{state.forbiddenBetForCurrentPlayer}</span> (pour éviter l’égalité à {state.cardsDealt}).
                </p>
              )}
              {!isMyBetTurn && state.currentTurnPlayerId && (
                <p className="text-xs text-[#d8c8b0]">
                  Tour de pari : <strong className="text-[#fbf6ec]">{state.players.find((p) => p.id === state.currentTurnPlayerId)?.name}</strong>
                </p>
              )}
            </div>
          )}

          {/* Trick Cards: 3D felt directly in bar3d mode + crisp compact 2D readout strip */}
          {(state.phase === 'TRICK_PLAY' || state.phase === 'TRICK_RESULT') && (
            is3D ? (
              <div className="flex flex-col items-center justify-end flex-1 w-full pb-1 gap-2">
                {state.invertedValues && (
                  <div className="bg-[#7f1d1d]/92 border border-[#f87171] px-3 py-0.5 rounded-lg text-[11px] font-semibold text-[#fecaca] shadow">
                    Valeurs inversées : la plus petite carte (1 / Joker 0) remporte le pli !
                  </div>
                )}
                {state.phase === 'TRICK_RESULT' && state.lastTrickWinnerId && (
                  <div className="bg-[rgba(22,12,8,0.92)] border border-[#f5c419] px-4 py-1 rounded-xl text-sm font-display font-bold text-[#f5c419] shadow-xl animate-fade-up">
                    {state.players.find((p) => p.id === state.lastTrickWinnerId)?.name} remporte le pli !
                  </div>
                )}

                {/* Compact 2D Trick Readout Strip so every played card & author is unmistakable */}
                {state.currentTrick.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-2 rounded-xl bg-[rgba(20,11,8,0.86)] border border-[#f5d6a5]/20 shadow-xl">
                    {state.currentTrick.map((pc) => {
                      const owner = state.players.find((p) => p.id === pc.playerId);
                      const isTrickWinner =
                        state.phase === 'TRICK_RESULT' && state.lastTrickWinnerId === pc.playerId;
                      return (
                        <div
                          key={pc.playerId}
                          className={`flex items-center gap-2 px-2 py-1 rounded-lg border transition-colors ${
                            isTrickWinner
                              ? 'bg-[#f5c419]/18 border-[#f5c419]'
                              : 'bg-[rgba(34,20,14,0.85)] border-[#f5d6a5]/12'
                          }`}
                        >
                          {pc.hidden && pc.playerId !== state.myId ? (
                            <CardBackView size="xs" backTheme={cardBack} />
                          ) : (
                            <PlayingCardView
                              card={pc.card}
                              declaredValue={pc.card.isJoker ? pc.declaredValue : undefined}
                              size="xs"
                              highlightWinner={isTrickWinner}
                            />
                          )}
                          <div className="flex flex-col leading-tight pr-1">
                            <span className="flex items-center gap-1.5 text-xs font-semibold text-[#fbf6ec] whitespace-nowrap">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/30"
                                style={{ backgroundColor: owner?.avatarColor ?? '#888' }}
                              />
                              {owner?.name}
                            </span>
                            <span className={`font-mono text-[11px] tabular-nums ${isTrickWinner ? 'text-[#f5c419] font-bold' : 'text-[#d8c8b0]'}`}>
                              {pc.hidden && pc.playerId !== state.myId
                                ? 'Cachée'
                                : pc.card.isJoker
                                  ? `Joker ${pc.declaredValue}`
                                  : `Carte ${pc.card.value}`}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {state.phase === 'TRICK_PLAY' && (
                  <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#f5e7c8] bg-[rgba(20,11,8,0.8)] px-3.5 py-1 rounded-xl border border-[#f5d6a5]/15 tabular-nums shadow-lg">
                    <span>
                      {isSimul
                        ? 'Jouez tous en même temps'
                        : isMyPlayTurn
                          ? 'À vous de jouer'
                          : `Tour de ${state.players.find((p) => p.id === state.currentTurnPlayerId)?.name ?? '…'}`}
                    </span>
                    {!isSimul && state.highestCardValueInTrick !== null && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Plus forte : <strong className="font-mono text-[#f5c419]">{state.highestCardValueInTrick}</strong></span>
                      </>
                    )}
                    {state.activeMission?.id === 'escalade' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#f5c419]">Escalade</span>
                      </>
                    )}
                    {state.activeMission?.id === 'extremities' && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#f5c419]">Extrémités</span>
                      </>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 w-full">
                <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 min-h-[152px] px-4">
                  {state.currentTrick.length === 0 ? (
                    <div className="flex flex-col items-center gap-2 text-center text-[#f5e7c8]/90 bg-[rgba(11,37,25,0.45)] border border-dashed border-[#f5c419]/30 rounded-2xl px-10 py-8">
                      <span className="text-sm font-medium">
                        {isSimul
                          ? 'Jouez tous une carte en même temps !'
                          : isMyPlayTurn
                            ? 'À vous d’ouvrir le pli !'
                            : `En attente de ${state.players.find((p) => p.id === state.currentTurnPlayerId)?.name ?? '…'}`}
                      </span>
                      {state.activeMission?.id === 'escalade' && (
                        <span className="text-xs text-[#f5c419]">Escalade : montez strictement si possible</span>
                      )}
                      {state.activeMission?.id === 'extremities' && (
                        <span className="text-xs text-[#f5c419]">Extrémités : carte de gauche ou de droite uniquement</span>
                      )}
                    </div>
                  ) : (
                    state.currentTrick.map((pc) => {
                      const owner = state.players.find((p) => p.id === pc.playerId);
                      const isTrickWinner =
                        state.phase === 'TRICK_RESULT' && state.lastTrickWinnerId === pc.playerId;
                      return (
                        <div key={pc.playerId} className="flex flex-col items-center gap-1.5 animate-card-pop">
                          {pc.hidden && pc.playerId !== state.myId ? (
                            <CardBackView size="lg" backTheme={cardBack} />
                          ) : (
                            <PlayingCardView
                              card={pc.card}
                              declaredValue={pc.card.isJoker ? pc.declaredValue : undefined}
                              size="lg"
                              highlightWinner={isTrickWinner}
                            />
                          )}
                          <div className="flex items-center gap-1.5 text-xs bg-[rgba(18,10,7,0.82)] px-2 py-0.5 rounded-md">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: owner?.avatarColor ?? '#888' }}
                            />
                            <span className={isTrickWinner ? 'font-bold text-[#f5c419]' : 'text-[#e9dcc8]'}>
                              {owner?.name}
                              {isTrickWinner ? ' · Pli gagné !' : ''}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {state.phase === 'TRICK_PLAY' && !isSimul && state.highestCardValueInTrick !== null && (
                  <div className="text-xs text-[#e9dcc8] bg-[rgba(22,12,8,0.86)] px-3 py-1 rounded-lg border border-[#f5d6a5]/18 tabular-nums shadow-lg">
                    Plus forte carte du pli : <strong className="font-mono text-[#f5c419]">{state.highestCardValueInTrick}</strong>
                  </div>
                )}
              </div>
            )
          )}

          {/* Mission Contextual Action Panels */}
          {state.phase === 'MYSTERY_PICK' && (
            <div className="bg-[rgba(34,20,14,0.95)] border border-[#f5c419]/60 rounded-2xl px-5 py-3.5 text-center space-y-1 shadow-xl">
              <p className="font-display font-bold text-[#f5c419]">Mission : Carte mystère</p>
              <p className="text-xs text-[#e9dcc8]">
                {isMyMysteryPick
                  ? 'Cliquez sur une carte de votre main pour la cacher jusqu’au dernier pli.'
                  : 'En attente des autres joueurs…'}
              </p>
            </div>
          )}

          {state.phase === 'PASS_ONE_CARD' && state.activeMission && (
            <div className="bg-[rgba(34,20,14,0.95)] border border-[#f5c419]/60 rounded-2xl px-5 py-3.5 text-center space-y-1 shadow-xl">
              <div className="flex items-center justify-center gap-2 font-display font-bold text-[#f5c419]">
                {state.activeMission.direction === 'left' && <ArrowLeft className="w-4 h-4" />}
                <span>
                  Passage 1 carte vers la {state.activeMission.direction === 'left' ? 'gauche' : 'droite'}
                </span>
                {state.activeMission.direction === 'right' && <ArrowRight className="w-4 h-4" />}
              </div>
              <p className="text-xs text-[#e9dcc8]">
                {isMyPassCard
                  ? 'Cliquez sur la carte de votre main que vous souhaitez donner.'
                  : 'En attente des autres joueurs…'}
              </p>
            </div>
          )}

          {state.phase === 'ADJUST_BET' && (
            <div className="bg-[rgba(34,20,14,0.95)] border border-[#f5c419]/60 rounded-2xl p-4 w-full max-w-lg shadow-xl space-y-3">
              <div className="text-center">
                <h3 className="font-display font-bold text-[#f5c419]">Ajustement de pari (±1)</h3>
                <p className="text-xs text-[#d8c8b0]">
                  {isMyAdjustBet
                    ? 'Choisissez un joueur pour modifier son pari de +1 ou -1.'
                    : `En attente de ${state.players.find((p) => p.id === state.pendingAdjustBetPlayerIds[0])?.name ?? '…'}`}
                </p>
              </div>
              {isMyAdjustBet && (
                <div className="space-y-2">
                  {state.players
                    .filter((p) => p.bet !== null)
                    .map((p) => (
                      <div key={p.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#1b100c]">
                        <span className="text-sm font-medium text-[#fbf6ec] truncate">
                          {p.name} <span className="font-mono text-xs text-[#f5c419] tabular-nums ml-1">(pari {p.bet})</span>
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={(p.bet ?? 0) <= 0}
                            onClick={() => onAdjustBet(p.id, -1)}
                            className="px-2.5 py-1 rounded bg-[#228bc4] hover:bg-[#38bdf8] disabled:opacity-35 text-xs font-mono font-bold text-[#fbf6ec] cursor-pointer"
                          >
                            -1
                          </button>
                          <button
                            type="button"
                            disabled={(p.bet ?? 0) >= state.totalTricks}
                            onClick={() => onAdjustBet(p.id, 1)}
                            className="px-2.5 py-1 rounded bg-[#dc2626] hover:bg-[#ef4444] disabled:opacity-35 text-xs font-mono font-bold text-[#fbf6ec] cursor-pointer"
                          >
                            +1
                          </button>
                        </div>
                      </div>
                    ))}
                  <button
                    type="button"
                    onClick={() => onAdjustBet(state.myId, 0)}
                    className="w-full py-2 rounded-lg border border-[#f5d6a5]/20 text-xs text-[#d8c8b0] hover:text-[#fbf6ec] hover:bg-white/5 cursor-pointer"
                  >
                    Ne rien modifier
                  </button>
                </div>
              )}
            </div>
          )}

          {state.phase === 'GIFT_PILI' && (
            <div className="bg-[rgba(34,20,14,0.95)] border border-[#dc2626]/70 rounded-2xl p-4 w-full max-w-md shadow-xl space-y-3 text-center">
              <h3 className="font-display font-bold text-[#f5c419]">Cadeau Pili</h3>
              <p className="text-xs text-[#e9dcc8]">
                {isMyGiftPili
                  ? 'Vous avez gagné ce pli : offrez 1 de vos Pilis à un adversaire !'
                  : `${state.players.find((p) => p.id === state.pendingGiftPiliPlayerId)?.name} choisit à qui donner 1 Pili…`}
              </p>
              {isMyGiftPili && (
                <div className="flex flex-wrap justify-center gap-2">
                  {opponents.map((opp) => (
                    <button
                      key={opp.id}
                      type="button"
                      onClick={() => onGiftPili(opp.id)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#dc2626] hover:bg-[#ef4444] text-xs font-semibold text-[#fbf6ec] cursor-pointer"
                    >
                      <ChiliIcon className="w-3.5 h-3.5" />
                      {opp.name} ({opp.pilis})
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => onGiftPili(null)}
                    className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-[#d8c8b0] cursor-pointer"
                  >
                    Garder
                  </button>
                </div>
              )}
            </div>
          )}

          {state.phase === 'SWAP_PILIS' && (
            <div className="bg-[rgba(34,20,14,0.95)] border border-[#f5c419]/70 rounded-2xl p-4 w-full max-w-md shadow-xl space-y-3 text-center">
              <h3 className="font-display font-bold text-[#f5c419]">Échange de Pilis</h3>
              <p className="text-xs text-[#e9dcc8]">
                {isMySwapPilis
                  ? 'Dernier pli gagné ! Échangez tous vos Pilis avec un autre joueur avant les pénalités.'
                  : `${state.players.find((p) => p.id === state.pendingSwapPilisPlayerId)?.name} échange ses Pilis…`}
              </p>
              {isMySwapPilis && (
                <div className="flex flex-wrap justify-center gap-2">
                  {opponents.map((opp) => (
                    <button
                      key={opp.id}
                      type="button"
                      onClick={() => onSwapPilis(opp.id)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#f5c419] hover:bg-[#fde047] text-xs font-bold text-[#1c100c] cursor-pointer"
                    >
                      {opp.name} ({opp.pilis} Pilis)
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Bottom Player Dock (solid warm rgba, curved hand in 3D Bar mode!) */}
        <section className="space-y-2 pt-1">
          {/* Bet Selector strip */}
          {isMyBetTurn && (
            <div className="mx-auto max-w-2xl bg-[rgba(34,20,14,0.95)] border-2 border-[#f5c419] rounded-2xl px-4 py-3 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-3 animate-fade-up">
              <div className="text-center sm:text-left">
                <p className="font-display font-bold text-sm text-[#f5c419]">Combien de plis pariez-vous ?</p>
                {state.myHandHiddenReason === 'front' && (
                  <p className="text-[11px] text-[#e9dcc8]">
                    Mode Front : observez les cartes des autres !
                  </p>
                )}
                {state.myHandHiddenReason === 'blind' && (
                  <p className="text-[11px] text-[#e9dcc8]">
                    Pari à l’aveugle : vous découvrirez vos cartes après les paris.
                  </p>
                )}
                {state.myHandHiddenReason === 'memory' && (
                  <p className="text-[11px] text-[#fca5a5]">
                    Temps écoulé : pariez de mémoire !
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {Array.from({ length: state.cardsDealt + 1 }, (_, n) => {
                  const forbidden = state.forbiddenBetValues.includes(n);
                  return (
                    <button
                      key={n}
                      type="button"
                      disabled={forbidden}
                      onClick={() => onPlaceBet(n)}
                      className={`min-w-[44px] h-11 rounded-xl font-display font-extrabold text-lg tabular-nums border-2 transition-all cursor-pointer ${
                        forbidden
                          ? 'bg-[#3a1616] border-[#7f1d1d] text-[#f87171]/60 line-through cursor-not-allowed'
                          : 'bg-[#1a0f0b] border-[#f5d6a5]/30 text-[#fbf6ec] hover:bg-[#f5c419] hover:text-[#1c100c] hover:border-[#1c100c]'
                      }`}
                      title={forbidden ? 'Pari interdit' : `Parier ${n}`}
                    >
                      {n}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Player status + hand */}
          <div className="bg-[rgba(22,12,8,0.88)] border border-[#f5d6a5]/18 rounded-2xl px-4 py-3 shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-3">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center font-display font-bold text-sm text-[#fbf6ec] border border-black/40"
                  style={{ backgroundColor: me.avatarColor }}
                >
                  {me.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm">
                    <span className="font-bold text-[#fbf6ec]">{me.name}</span>
                    {me.isDealer && <span className="text-[11px] text-[#f5c419]">· Donneur</span>}
                    {me.role === 'guardian' && <span className="text-[11px] text-[#86efac]">· Gardien</span>}
                    {me.role === 'saboteur' && <span className="text-[11px] text-[#fb923c]">· Saboteur (sans pari)</span>}
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#d8c8b0] tabular-nums">
                    <span className="flex items-center gap-1">
                      <ChiliIcon className="w-3.5 h-3.5" />
                      <strong className="font-mono text-[#fbf6ec]">{me.pilis}</strong>/{state.settings.targetPilis}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Pari : <strong className="font-mono text-[#f5c419]">{me.role === 'saboteur' ? '—' : me.bet ?? '…'}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Plis gagnés : <strong className="font-mono text-[#fbf6ec]">{me.tricksWon}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {me.mysteryCard && (
                  <div className="flex items-center gap-1.5 text-xs text-[#f5c419] bg-[#2a1913] px-2.5 py-1 rounded-lg border border-[#f5c419]/30">
                    <Eye className="w-3.5 h-3.5" />
                    <span>Mystère : {me.mysteryCard.isJoker ? 'Joker' : me.mysteryCard.value}</span>
                  </div>
                )}
                {canCheat && (
                  <button
                    type="button"
                    onClick={onCheatAttempt}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#dc2626]/25 hover:bg-[#dc2626]/40 border border-[#dc2626]/60 text-xs font-semibold text-[#fecaca] transition-colors cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    Tenter de tricher (−1 Pili)
                  </button>
                )}
                {isMyPlayTurn && (
                  <span className="text-xs font-display font-bold text-[#f5c419]">
                    À votre tour !
                  </span>
                )}
              </div>
            </div>

            {/* Cards in hand (slight fan tilt in 3D Bar mode like holding cards at a tavern!) */}
            <div className="flex items-end justify-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 pt-2 min-h-[128px]">
              {state.myHiddenInFrontMode ? (
                Array.from({ length: me.handCount }, (_, idx) => (
                  <CardBackView key={idx} size="md" mystery backTheme={cardBack} />
                ))
              ) : state.myHand.length === 0 ? (
                <p className="text-xs text-[#9c8771] py-8">
                  {state.phase === 'TRICK_PLAY' && mySimulPlayed
                    ? 'Carte posée — en attente de la révélation…'
                    : 'Aucune carte en main.'}
                </p>
              ) : (
                state.myHand.map((card, idx) => {
                  const canSelectForMission = isMyMysteryPick || isMyPassCard;
                  const canPlay = isMyPlayTurn && state.playableCardIds.includes(card.id);
                  const dimmed = isMyPlayTurn && !canPlay;
                  const isExtremityLeft = state.activeMission?.id === 'extremities' && idx === 0;
                  const isExtremityRight =
                    state.activeMission?.id === 'extremities' && idx === state.myHand.length - 1;

                  const handMid = (state.myHand.length - 1) / 2;
                  const fanDeg = is3D ? (idx - handMid) * 3.2 : 0;
                  const fanDrop = is3D ? Math.abs(idx - handMid) * 4 : 0;

                  return (
                    <div
                      key={card.id}
                      style={{
                        transform: is3D ? `translateY(${fanDrop}px) rotate(${fanDeg}deg)` : undefined,
                      }}
                      className="flex flex-col items-center gap-1 transition-transform duration-150"
                    >
                      <PlayingCardView
                        card={card}
                        size="md"
                        playable={canPlay || canSelectForMission}
                        dimmed={dimmed}
                        onClick={canPlay || canSelectForMission ? () => handleCardClick(card) : undefined}
                      />
                      {(isExtremityLeft || isExtremityRight) && isMyPlayTurn && (
                        <span className="text-[10px] font-mono text-[#f5c419]">
                          {isExtremityLeft ? '←' : '→'}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </main>

      {/* MISSION REVEAL OVERLAY — plays neon/3D intro animation BEFORE slamming in the card! */}
      {state.phase === 'MISSION_REVEAL' && state.activeMission && showMissionIntro && (
        <MissionIntroOverlay
          key={missionIntroKey!}
          mission={state.activeMission}
          cardBack={cardBack}
          onComplete={() => setMissionIntroDoneKey(missionIntroKey)}
        />
      )}

      {state.phase === 'MISSION_REVEAL' && state.activeMission && !showMissionIntro && (
        <div
          className="fixed inset-0 z-40 bg-black/78 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex flex-col items-center gap-5 max-w-md w-full bg-[rgba(28,16,11,0.96)] border border-[#f5d6a5]/25 rounded-2xl p-6 shadow-2xl animate-fade-up">
            <div className="text-center space-y-1">
              <div className="flex items-center justify-center gap-2">
                <p className="text-xs text-[#f5c419] font-semibold">Manche {state.roundNumber}</p>
                <span className="text-[#806a55]" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setIntroReplayNonce((n) => n + 1)}
                  className="text-[11px] text-[#d8c8b0] hover:text-[#f5c419] underline cursor-pointer"
                >
                  Revoir l’anim
                </button>
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#fbf6ec]">
                Nouvelle carte Mission
              </h2>
              <p className="text-xs text-[#d8c8b0]">
                La manche démarre dès que tout le monde a lu la carte.
              </p>
            </div>

            <div className="animate-mission-slam">
              <MissionCardView mission={state.activeMission} />
            </div>

            {/* Live player read checklist */}
            <div className="w-full pt-1 space-y-2">
              <div className="flex items-center justify-between text-xs text-[#d8c8b0]">
                <span>Joueurs prêts</span>
                <span className="font-mono font-bold text-[#f5c419] tabular-nums">
                  {ackedCount}/{humanPlayers.length}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {humanPlayers.map((p) => {
                  const ok = Boolean(p.hasAcknowledgedMission);
                  return (
                    <div
                      key={p.id}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs border ${
                        ok
                          ? 'bg-[#14532d]/60 border-[#4ade80]/50 text-[#bbf7d0]'
                          : 'bg-[#1a0f0b] border-[#f5d6a5]/15 text-[#d8c8b0]'
                      }`}
                    >
                      {ok ? (
                        <Check className="w-3.5 h-3.5 text-[#4ade80]" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-[#f5c419]" />
                      )}
                      <span className="font-medium">{p.name}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={iAckedMission}
              onClick={onContinueMission}
              className={`w-full py-3 rounded-xl font-display font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                iAckedMission
                  ? 'bg-[#14532d]/70 border border-[#4ade80]/40 text-[#bbf7d0] cursor-default'
                  : 'bg-[#f5c419] hover:bg-[#fde047] text-[#1c100c] shadow-[0_4px_0_#9a6f08] active:translate-y-0.5 cursor-pointer'
              }`}
            >
              {iAckedMission ? (
                <>
                  <Check className="w-4 h-4" />
                  Lu ! En attente des autres joueurs…
                </>
              ) : (
                'J’ai lu la mission — Je suis prêt'
              )}
            </button>
          </div>
        </div>
      )}

      {/* MISSION DETAIL POPUP */}
      {showMissionDetail && state.activeMission && missionDef && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setShowMissionDetail(false)}
        >
          <div className="flex flex-col items-center gap-4 animate-fade-up" onClick={(e) => e.stopPropagation()}>
            <MissionCardView mission={state.activeMission} />
            <button
              type="button"
              onClick={() => setShowMissionDetail(false)}
              className="px-5 py-2 rounded-lg bg-[#2a1913] border border-[#f5d6a5]/25 text-xs font-semibold text-[#fbf6ec] cursor-pointer"
            >
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* JOKER VALUE PICKER */}
      {jokerPromptCard && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#2a1913] border-2 border-[#f5c419] rounded-2xl p-6 shadow-2xl space-y-5 text-center animate-fade-up">
            <div className="flex flex-col items-center gap-2">
              <PlayingCardView card={jokerPromptCard} size="md" />
              <h3 className="font-display font-bold text-xl text-[#fbf6ec]">Valeur du Joker</h3>
              <p className="text-xs text-[#d8c8b0]">
                Choisissez une valeur entre 0 et 56. En cas d’égalité, la première carte posée l’emporte.
              </p>
            </div>

            <div className="space-y-3">
              <div className="font-display font-extrabold text-5xl text-[#f5c419] tabular-nums">
                {jokerValue}
              </div>
              <input
                type="range"
                min={0}
                max={56}
                value={jokerValue}
                onChange={(e) => setJokerValue(Number(e.target.value))}
                className="w-full accent-[#f5c419]"
              />
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setJokerValue(0)}
                  className="px-3 py-1.5 rounded-lg bg-[#1b100c] border border-[#f5d6a5]/20 text-xs font-mono font-bold text-[#fbf6ec] hover:border-[#f5c419] cursor-pointer"
                >
                  0 (perdre)
                </button>
                {state.highestCardValueInTrick !== null && state.highestCardValueInTrick < 56 && (
                  <button
                    type="button"
                    onClick={() => setJokerValue(Math.min(56, state.highestCardValueInTrick! + 1))}
                    className="px-3 py-1.5 rounded-lg bg-[#1b100c] border border-[#f5d6a5]/20 text-xs font-mono font-bold text-[#fbf6ec] hover:border-[#f5c419] cursor-pointer"
                  >
                    {Math.min(56, state.highestCardValueInTrick + 1)} (battre)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setJokerValue(56)}
                  className="px-3 py-1.5 rounded-lg bg-[#1b100c] border border-[#f5d6a5]/20 text-xs font-mono font-bold text-[#fbf6ec] hover:border-[#f5c419] cursor-pointer"
                >
                  56 (max)
                </button>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setJokerPromptCard(null)}
                className="flex-1 py-2.5 rounded-xl border border-[#f5d6a5]/25 text-sm font-medium text-[#d8c8b0] hover:bg-white/5 cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={confirmJoker}
                className="flex-1 py-2.5 rounded-xl bg-[#f5c419] hover:bg-[#fde047] text-[#1c100c] font-display font-bold text-sm cursor-pointer"
              >
                Jouer ({jokerValue})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ROUND SUMMARY MODAL */}
      {state.phase === 'ROUND_SUMMARY' && state.lastRoundResults && (
        <div
          className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-[#261611] border border-[#f5d6a5]/25 rounded-2xl p-6 shadow-2xl space-y-5 animate-fade-up">
            <div className="text-center space-y-1">
              <p className="text-xs text-[#f5c419] font-semibold">
                Manche {state.roundNumber} terminée
                {state.activeMission?.id === 'double_pilis' ? ' · Pilis doublés ×2 !' : ''}
              </p>
              <h2 className="font-display font-extrabold text-2xl text-[#fbf6ec]">Distribution des Pilis</h2>
            </div>

            <div className="rounded-xl bg-[#1a0f0b] border border-[#f5d6a5]/12 overflow-hidden">
              <div className="grid grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_0.8fr] px-4 py-2 text-[11px] font-semibold text-[#b9a68f] border-b border-[#f5d6a5]/10">
                <span>Joueur</span>
                <span className="text-center">Pari</span>
                <span className="text-center">Plis</span>
                <span className="text-center">Pénalité</span>
                <span className="text-right">Total</span>
              </div>
              <div className="divide-y divide-[#f5d6a5]/8">
                {state.lastRoundResults.map((r) => (
                  <div
                    key={r.playerId}
                    className="grid grid-cols-[1.4fr_0.8fr_0.8fr_0.8fr_0.8fr] items-center px-4 py-2.5 text-sm tabular-nums"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-[#fbf6ec] truncate block">{r.name}</span>
                      {r.swappedWithName && (
                        <span className="text-[10px] text-[#f5c419]">Échangé avec {r.swappedWithName}</span>
                      )}
                      {r.role === 'saboteur' && (
                        <span className="text-[10px] text-[#fb923c]">Saboteur (immunisé)</span>
                      )}
                    </div>
                    <span className="text-center font-mono text-[#d8c8b0]">
                      {r.role === 'saboteur' ? '—' : r.bet}
                    </span>
                    <span className="text-center font-mono text-[#fbf6ec]">{r.tricksWon}</span>
                    <span
                      className={`text-center font-mono font-bold ${
                        r.penalty > 0 ? 'text-[#fca5a5]' : 'text-[#86efac]'
                      }`}
                    >
                      {r.penalty > 0 ? `+${r.penalty}` : r.penalty < 0 ? `${r.penalty} Pili` : 'Parfait'}
                    </span>
                    <span className="flex items-center justify-end gap-1 font-mono font-bold text-[#fbf6ec]">
                      <ChiliIcon className="w-3.5 h-3.5" />
                      {r.totalPilisAfter}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {me.isHost || !state.players.some((p) => p.isHost && p.isConnected) ? (
              <button
                type="button"
                onClick={onNextRound}
                className="w-full py-3 rounded-xl bg-[#f5c419] hover:bg-[#fde047] text-[#1c100c] font-display font-bold text-base shadow-[0_4px_0_#9a6f08] active:translate-y-0.5 cursor-pointer"
              >
                Manche suivante
              </button>
            ) : (
              <p className="text-center text-xs text-[#d8c8b0]">
                En attente de l’hôte pour lancer la manche suivante…
              </p>
            )}
          </div>
        </div>
      )}

      {/* GAME OVER PODIUM MODAL */}
      {state.phase === 'GAME_OVER' && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-[#261611] border-2 border-[#f5c419] rounded-2xl p-7 shadow-2xl space-y-6 text-center animate-fade-up">
            <div className="flex flex-col items-center gap-2">
              <div className="w-14 h-14 rounded-full bg-[#f5c419]/20 border-2 border-[#f5c419] flex items-center justify-center">
                <Trophy className="w-7 h-7 text-[#f5c419]" />
              </div>
              <p className="text-xs text-[#f5c419] font-semibold">Partie terminée</p>
              <h2 className="font-display font-extrabold text-3xl text-[#fbf6ec]">
                Victoire de{' '}
                {state.players
                  .filter((p) => state.winnerIds.includes(p.id))
                  .map((p) => p.name)
                  .join(' & ')}
                !
              </h2>
            </div>

            <div className="rounded-xl bg-[#1a0f0b] border border-[#f5d6a5]/12 divide-y divide-[#f5d6a5]/10 text-left">
              {[...state.players]
                .sort((a, b) => a.pilis - b.pilis)
                .map((p, idx) => {
                  const isWin = state.winnerIds.includes(p.id);
                  return (
                    <div key={p.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs text-[#b9a68f] w-6 tabular-nums">#{idx + 1}</span>
                        {isWin && <Crown className="w-4 h-4 text-[#f5c419]" />}
                        <span className={`font-semibold ${isWin ? 'text-[#f5c419]' : 'text-[#fbf6ec]'}`}>
                          {p.name}
                        </span>
                      </div>
                      <span className="flex items-center gap-1.5 font-mono font-bold tabular-nums text-[#fbf6ec]">
                        <ChiliIcon className="w-4 h-4" />
                        {p.pilis} Pili{p.pilis > 1 ? 's' : ''}
                      </span>
                    </div>
                  );
                })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-[#d8c8b0] bg-[#1a0f0b] rounded-xl py-2 px-3 border border-[#f5d6a5]/10">
              <span>Parties : <strong className="font-mono text-[#fbf6ec] tabular-nums">{stats.gamesPlayed}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Victoires : <strong className="font-mono text-[#f5c419] tabular-nums">{stats.wins}</strong></span>
              <span aria-hidden="true">·</span>
              <span>Paris parfaits : <strong className="font-mono text-[#4ade80] tabular-nums">{stats.perfectBets}</strong></span>
            </div>

            {newlyUnlocked.length > 0 && (
              <div className="rounded-xl bg-[#f5c419]/15 border border-[#f5c419]/55 px-4 py-2.5 text-left space-y-1">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#f5c419]">
                  <Sparkles className="w-3.5 h-3.5" />
                  Nouvelles récompenses débloquées !
                </p>
                <p className="text-xs text-[#fbf6ec]">{newlyUnlocked.join(' · ')}</p>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopyDiscord}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#5865F2]/20 hover:bg-[#5865F2]/35 border border-[#5865F2]/60 text-xs font-semibold text-[#e0e7ff] transition-colors cursor-pointer"
            >
              {copiedDiscord ? <Check className="w-3.5 h-3.5 text-[#4ade80]" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedDiscord ? 'Podium copié pour Discord !' : 'Copier le podium pour Discord'}
            </button>

            {me.isHost ? (
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onBackToLobby}
                  className="flex-1 py-3 rounded-xl border border-[#f5d6a5]/25 text-sm font-semibold text-[#e9dcc8] hover:bg-white/5 cursor-pointer"
                >
                  Retour au lobby
                </button>
                <button
                  type="button"
                  onClick={onRematch}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[#f5c419] hover:bg-[#fde047] text-[#1c100c] font-display font-bold text-sm cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Rejouer
                </button>
              </div>
            ) : (
              <p className="text-xs text-[#d8c8b0]">En attente de l’hôte pour relancer une partie…</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
