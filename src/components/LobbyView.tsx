import React, { useState } from 'react';
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  Crown,
  Flame,
  Lock,
  LogOut,
  Play,
  RotateCw,
  Share2,
  Target,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  ALL_MISSIONS,
  AVATAR_COLOR_OPTIONS,
  BASE_MISSION_IDS,
  EXTRA_SPICY_MISSION_IDS,
  HAT_OPTIONS,
  type BotDifficulty,
  type HatId,
  type MissionId,
  type RoomSettings,
  type RoomStateView,
} from '../../shared/types';
import {
  CARD_BACK_THEMES,
  FELT_THEMES,
  HAT_UNLOCK_RULES,
  isHatUnlocked,
  type CardBackId,
  type FeltThemeId,
  type PlayerProfile,
} from '../lib/profile';
import { CardBackView, ChiliIcon, MissionIconSvg, TABLE_BG_IMG } from './CardVisuals';
import { CharacterPreview3D } from './CharacterPreview3D';
import { HatIcon } from './HatIcon';
import { DiscordLoginButton } from './DiscordLoginButton';
import type { DiscordUser } from '../lib/discordAuth';

type CustomTab = 'color' | 'hat' | 'felt' | 'card';

interface LobbyViewProps {
  state: RoomStateView;
  profile: PlayerProfile;
  discordUser: DiscordUser | null;
  onRefreshDiscord: () => void;
  onSelectFeltTheme: (feltTheme: FeltThemeId) => void;
  onSelectCardBack: (cardBack: CardBackId) => void;
  onUpdateSettings: (settings: Partial<RoomSettings>) => void;
  onUpdateHat: (hat: HatId) => void;
  onUpdateColor: (color: string) => void;
  onAddBot: (difficulty: BotDifficulty) => void;
  onRemovePlayer: (playerId: string) => void;
  onStartGame: () => void;
  onLeave: () => void;
  onOpenRules: () => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  state,
  profile,
  discordUser,
  onRefreshDiscord,
  onSelectFeltTheme,
  onSelectCardBack,
  onUpdateSettings,
  onUpdateHat,
  onUpdateColor,
  onAddBot,
  onRemovePlayer,
  onStartGame,
  onLeave,
  onOpenRules,
}) => {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [customTab, setCustomTab] = useState<CustomTab>('hat');
  const me = state.players.find((p) => p.id === state.myId);
  const isHost = Boolean(me?.isHost);
  const canStart = state.players.length >= 2;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(state.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const copyInviteLink = async () => {
    try {
      const url = `${window.location.origin}${window.location.pathname}?room=${state.code}`;
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore
    }
  };

  const visibleMissions =
    state.settings.mode === 'missions_base'
      ? ALL_MISSIONS.filter((m) => BASE_MISSION_IDS.includes(m.id))
      : state.settings.mode === 'missions'
        ? ALL_MISSIONS.filter((m) => EXTRA_SPICY_MISSION_IDS.includes(m.id))
        : state.settings.mode === 'missions_all'
          ? ALL_MISSIONS
          : [];

  const visibleMissionIds = visibleMissions.map((m) => m.id);
  const enabledVisibleCount = visibleMissionIds.filter((id) =>
    state.settings.enabledMissions.includes(id),
  ).length;

  const toggleMission = (id: MissionId) => {
    if (!isHost) return;
    const set = new Set(state.settings.enabledMissions);
    if (set.has(id)) {
      const remainingInMode = visibleMissionIds.filter((mid) => mid !== id && set.has(mid));
      if (remainingInMode.length === 0) return; // keep at least 1 mission in active pack
      set.delete(id);
    } else {
      set.add(id);
    }
    onUpdateSettings({ enabledMissions: [...set] });
  };

  const selectAllMissions = () => {
    if (!isHost) return;
    onUpdateSettings({ enabledMissions: [...new Set([...state.settings.enabledMissions, ...visibleMissionIds])] });
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col">
      <img
        src={TABLE_BG_IMG}
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover pointer-events-none select-none"
      />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(28,16,12,0.58)_0%,rgba(18,10,7,0.92)_100%)] pointer-events-none" />

      {/* Top Bar */}
      <header className="relative z-10 flex items-center justify-between gap-6 px-5 sm:px-8 py-4 border-b border-[#f5d6a5]/15 bg-[#1d110d]/75 backdrop-blur-xs">
        <span className="font-display font-extrabold text-xl text-[#fbf6ec] whitespace-nowrap shrink-0">
          Pili-Pili
        </span>
        <div className="flex items-center gap-2 text-xs text-[#d8c8b0]">
          <span>Lobby</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono font-bold text-[#f5c419] tracking-widest tabular-nums">{state.code}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenRules}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#e9dcc8] hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Règles
          </button>
          <button
            type="button"
            onClick={onLeave}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#fca5a5] hover:bg-[#dc2626]/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Quitter
          </button>
        </div>
      </header>

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 py-8 grid lg:grid-cols-[0.95fr_1.05fr] gap-6 items-start">
        {/* Left column: Room Code + Players */}
        <section className="bg-[#251510]/92 border border-[#f5d6a5]/18 rounded-2xl p-6 shadow-xl space-y-6">
          {/* Invite card */}
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#f5d6a5]/12">
            <div>
              <p className="text-xs text-[#d8c8b0] mb-1">Code de la salle</p>
              <div className="font-mono font-bold text-3xl tracking-[0.2em] text-[#f5c419] tabular-nums">
                {state.code}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyCode}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#352019] hover:bg-[#442a20] border border-[#f5d6a5]/15 text-xs font-semibold text-[#fbf6ec] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-[#4ade80]" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedCode ? 'Copié' : 'Copier'}
              </button>
              <button
                type="button"
                onClick={copyInviteLink}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#352019] hover:bg-[#442a20] border border-[#f5d6a5]/15 text-xs font-semibold text-[#fbf6ec] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-[#4ade80]" /> : <Share2 className="w-3.5 h-3.5" />}
                {copiedLink ? 'Lien copié' : 'Lien'}
              </button>
            </div>
          </div>

          {/* Player roster */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg text-[#fbf6ec]">
                Joueurs à table <span className="font-mono text-sm text-[#d8c8b0] tabular-nums ml-1">{state.players.length}/8</span>
              </h2>
              {isHost && state.players.length < 8 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAddBot('easy')}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#188a65]/25 hover:bg-[#188a65]/40 border border-[#188a65]/50 text-xs font-semibold text-[#a7f3d0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    Bot cool
                  </button>
                  <button
                    type="button"
                    onClick={() => onAddBot('clever')}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#dca01d]/20 hover:bg-[#dca01d]/35 border border-[#dca01d]/50 text-xs font-semibold text-[#fef08a] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    Bot rusé
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-2">
              {state.players.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#1b100c] border border-[#f5d6a5]/10"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="relative w-9 h-9 rounded-full flex items-center justify-center font-display font-bold text-sm text-[#fbf6ec] shrink-0 border-2 border-black/30"
                      style={{ backgroundColor: p.avatarColor }}
                    >
                      {p.isBot ? <Bot className="w-4 h-4" /> : p.name.charAt(0).toUpperCase()}
                      {p.hat && p.hat !== 'none' && (
                        <span
                          className="absolute -top-3 left-1/2 -translate-x-1/2 pointer-events-none"
                          title={HAT_OPTIONS.find((h) => h.id === p.hat)?.label}
                        >
                          <HatIcon hat={p.hat} color={p.avatarColor} className="w-6 h-6 drop-shadow" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-[#fbf6ec] truncate">{p.name}</span>
                        {p.isHost && <Crown className="w-3.5 h-3.5 text-[#f5c419] shrink-0" />}
                        {p.id === state.myId && (
                          <span className="text-[11px] text-[#f5c419] font-medium">Vous</span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#b9a68f]">
                        {p.isBot
                          ? p.botDifficulty === 'clever'
                            ? 'Bot rusé'
                            : 'Bot tranquille'
                          : p.isConnected
                            ? 'Prêt à jouer'
                            : 'Hors ligne'}
                        {p.hat && p.hat !== 'none' && (
                          <span> · {HAT_OPTIONS.find((h) => h.id === p.hat)?.label}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isHost && p.id !== state.myId && (
                    <button
                      type="button"
                      onClick={() => onRemovePlayer(p.id)}
                      className="p-1.5 rounded-lg text-[#b9a68f] hover:text-[#fca5a5] hover:bg-[#dc2626]/20 transition-colors cursor-pointer"
                      aria-label={`Retirer ${p.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Start CTA */}
          <div className="pt-2">
            {isHost ? (
              <button
                type="button"
                disabled={!canStart}
                onClick={onStartGame}
                className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#f5c419] hover:bg-[#fde047] disabled:opacity-45 text-[#1c100c] font-display font-bold text-base shadow-[0_4px_0_#9a6f08] active:translate-y-0.5 active:shadow-[0_2px_0_#9a6f08] transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {canStart ? 'Lancer la partie' : 'Ajoutez au moins 1 joueur ou bot'}
              </button>
            ) : (
              <p className="text-center text-sm text-[#d8c8b0] py-2">
                En attente de l’hôte pour lancer la partie…
              </p>
            )}
          </div>
        </section>

        {/* Right column: 3D Character Customizer + Game Settings & 15 Missions selector */}
        <div className="space-y-6">
          {me && (
            <section className="bg-[#251510]/94 border border-[#f5d6a5]/20 rounded-2xl p-5 sm:p-6 shadow-xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display font-bold text-lg text-[#fbf6ec]">Personnalisation</h2>
                  <p className="text-xs text-[#b9a68f]">Aperçu 3D en direct — récompenses débloquées en jouant</p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] text-[#d8c8b0]">
                  <RotateCw className="w-3 h-3 text-[#f5c419]" />
                  Glissez pour tourner
                </span>
              </div>

              {/* Local Profile Stats Strip */}
              <div className="grid grid-cols-4 gap-2 p-2.5 rounded-xl bg-[#190e0b] border border-[#f5d6a5]/12 text-center">
                <div>
                  <div className="font-mono font-bold text-sm tabular-nums text-[#fbf6ec]">{profile.stats.gamesPlayed}</div>
                  <div className="text-[10px] text-[#b9a68f]">Parties</div>
                </div>
                <div>
                  <div className="flex items-center justify-center gap-1 font-mono font-bold text-sm tabular-nums text-[#f5c419]">
                    <Trophy className="w-3 h-3" />
                    {profile.stats.wins}
                  </div>
                  <div className="text-[10px] text-[#b9a68f]">Victoires</div>
                </div>
                <div>
                  <div className="flex items-center justify-center gap-1 font-mono font-bold text-sm tabular-nums text-[#4ade80]">
                    <Target className="w-3 h-3" />
                    {profile.stats.perfectBets}
                  </div>
                  <div className="text-[10px] text-[#b9a68f]">Paris parfaits</div>
                </div>
                <div>
                  <div className="flex items-center justify-center gap-1 font-mono font-bold text-sm tabular-nums text-[#fb923c]">
                    <Flame className="w-3 h-3" />
                    {profile.stats.bestStreak}
                  </div>
                  <div className="text-[10px] text-[#b9a68f]">Série max</div>
                </div>
              </div>

              <div className="grid sm:grid-cols-[200px_1fr] gap-5 items-center">
                {/* Live 3D turntable stage (solid dark background, zero backdrop-blur) */}
                <div className="relative h-[220px] sm:h-[250px] w-full rounded-xl overflow-hidden border border-[#f5d6a5]/18 bg-[radial-gradient(circle_at_50%_42%,#3f2419_0%,#1c100b_68%,#130a07_100%)]">
                  <CharacterPreview3D
                    color={me.avatarColor}
                    hat={me.hat}
                    feltTheme={profile.feltTheme}
                    className="w-full h-full"
                  />
                  <div className="pointer-events-none absolute bottom-2 inset-x-2 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-[#fbf6ec]">
                    <span
                      className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                      style={{ backgroundColor: me.avatarColor }}
                    />
                    <span className="truncate">{me.name}</span>
                  </div>
                </div>

                {/* Tabbed Customization Controls */}
                <div className="space-y-3">
                  <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-[#190e0b] border border-[#f5d6a5]/12">
                    {(
                      [
                        { id: 'color', label: 'Couleur' },
                        { id: 'hat', label: 'Chapeau' },
                        { id: 'felt', label: 'Tapis' },
                        { id: 'card', label: 'Cartes' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setCustomTab(t.id)}
                        className={`py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          customTab === t.id
                            ? 'bg-[#f5c419] text-[#1c100c]'
                            : 'text-[#d8c8b0] hover:text-[#fbf6ec]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {customTab === 'color' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#d8c8b0]">Teinte du personnage</span>
                        <span className="text-xs text-[#f5c419]">
                          {AVATAR_COLOR_OPTIONS.find((c) => c.hex.toLowerCase() === me.avatarColor.toLowerCase())?.label ?? ''}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2.5">
                        {AVATAR_COLOR_OPTIONS.map((c) => {
                          const active = me.avatarColor.toLowerCase() === c.hex.toLowerCase();
                          return (
                            <button
                              key={c.hex}
                              type="button"
                              onClick={() => onUpdateColor(c.hex)}
                              title={c.label}
                              aria-label={`Couleur ${c.label}`}
                              className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform cursor-pointer border-2 ${
                                active
                                  ? 'border-[#f5c419] scale-110 shadow-[0_0_0_2px_rgba(245,196,25,0.35)]'
                                  : 'border-black/40 hover:scale-105'
                              }`}
                              style={{ backgroundColor: c.hex }}
                            >
                              {active && <Check className="w-4 h-4 text-[#fbf6ec] drop-shadow" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {customTab === 'hat' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#d8c8b0]">Chapeaux ({HAT_OPTIONS.length})</span>
                        <span className="text-xs text-[#f5c419]">
                          {HAT_OPTIONS.find((h) => h.id === me.hat)?.label ?? 'Aucun'}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 max-h-[188px] overflow-y-auto pr-1">
                        {HAT_OPTIONS.map((opt) => {
                          const unlocked = isHatUnlocked(opt.id, profile.stats);
                          const rule = HAT_UNLOCK_RULES[opt.id];
                          const selected = me.hat === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => unlocked && onUpdateHat(opt.id)}
                              title={unlocked ? opt.label : `Déblocage : ${rule?.unlockHint}`}
                              className={`relative flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl border text-center transition-all ${
                                !unlocked
                                  ? 'bg-[#170e0a] border-[#f5d6a5]/8 text-[#7a6856] opacity-65 cursor-not-allowed'
                                  : selected
                                    ? 'bg-[#f5c419]/20 border-[#f5c419] text-[#fbf6ec] cursor-pointer'
                                    : 'bg-[#1b100c] border-[#f5d6a5]/12 text-[#c7b59d] hover:border-[#f5d6a5]/35 hover:text-[#fbf6ec] cursor-pointer'
                              }`}
                            >
                              {!unlocked && (
                                <Lock className="absolute top-1 right-1 w-2.5 h-2.5 text-[#f5c419]/80" />
                              )}
                              <HatIcon hat={opt.id} color={me.avatarColor} className="w-6 h-6" />
                              <span className="text-[10px] font-medium leading-tight truncate w-full">
                                {opt.label}
                              </span>
                              {!unlocked && rule && (
                                <span className="text-[9px] text-[#f5c419]/80 leading-none truncate w-full">
                                  {rule.unlockHint}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {customTab === 'felt' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#d8c8b0]">Couleur du tapis</span>
                        <span className="text-xs text-[#f5c419]">
                          {FELT_THEMES.find((f) => f.id === profile.feltTheme)?.label}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {FELT_THEMES.map((felt) => {
                          const unlocked = felt.isUnlocked(profile.stats);
                          const selected = profile.feltTheme === felt.id;
                          return (
                            <button
                              key={felt.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => unlocked && onSelectFeltTheme(felt.id)}
                              title={unlocked ? felt.label : `Déblocage : ${felt.unlockHint}`}
                              className={`relative flex items-center gap-2 p-2 rounded-xl border text-left transition-all ${
                                !unlocked
                                  ? 'bg-[#170e0a] border-[#f5d6a5]/8 text-[#7a6856] opacity-65 cursor-not-allowed'
                                  : selected
                                    ? 'bg-[#f5c419]/18 border-[#f5c419] text-[#fbf6ec] cursor-pointer'
                                    : 'bg-[#1b100c] border-[#f5d6a5]/12 text-[#d8c8b0] hover:border-[#f5d6a5]/35 cursor-pointer'
                              }`}
                            >
                              <span
                                className="w-7 h-7 rounded-full shrink-0 border-2 border-[#c89b4b]/60"
                                style={{
                                  background: `radial-gradient(circle at 35% 35%, ${felt.centerHex}, ${felt.edgeHex})`,
                                }}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block text-[11px] font-semibold truncate">{felt.label}</span>
                                {!unlocked && felt.unlockHint && (
                                  <span className="flex items-center gap-1 text-[9px] text-[#f5c419]/85 truncate">
                                    <Lock className="w-2.5 h-2.5 shrink-0" />
                                    {felt.unlockHint}
                                  </span>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {customTab === 'card' && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#d8c8b0]">Style du dos de cartes</span>
                        <span className="text-xs text-[#f5c419]">
                          {CARD_BACK_THEMES.find((c) => c.id === profile.cardBack)?.label}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {CARD_BACK_THEMES.map((cb) => {
                          const unlocked = cb.isUnlocked(profile.stats);
                          const selected = profile.cardBack === cb.id;
                          return (
                            <button
                              key={cb.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => unlocked && onSelectCardBack(cb.id)}
                              title={unlocked ? cb.label : `Déblocage : ${cb.unlockHint}`}
                              className={`relative flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all ${
                                !unlocked
                                  ? 'bg-[#170e0a] border-[#f5d6a5]/8 text-[#7a6856] opacity-65 cursor-not-allowed'
                                  : selected
                                    ? 'bg-[#f5c419]/18 border-[#f5c419] text-[#fbf6ec] cursor-pointer'
                                    : 'bg-[#1b100c] border-[#f5d6a5]/12 text-[#d8c8b0] hover:border-[#f5d6a5]/35 cursor-pointer'
                              }`}
                            >
                              {!unlocked && (
                                <Lock className="absolute top-1.5 right-1.5 w-3 h-3 text-[#f5c419]/80" />
                              )}
                              <CardBackView size="sm" backTheme={cb.id} />
                              <span className="text-[10px] font-semibold truncate w-full text-center">
                                {cb.label}
                              </span>
                              {!unlocked && cb.unlockHint && (
                                <span className="text-[9px] text-[#f5c419]/85 leading-none text-center">
                                  {cb.unlockHint}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#f5d6a5]/10">
                <p className="text-[11px] text-[#9c8771]">
                  {discordUser
                    ? `Connecté en tant que ${discordUser.displayName} — stats synchronisées.`
                    : 'Progression locale active — connectez Discord pour synchroniser.'}
                </p>
                <DiscordLoginButton user={discordUser} onAuthChanged={onRefreshDiscord} compact />
              </div>
            </section>
          )}

          <section className="bg-[#251510]/92 border border-[#f5d6a5]/18 rounded-2xl p-6 shadow-xl space-y-6">
            <div className="space-y-4">
              <h2 className="font-display font-bold text-lg text-[#fbf6ec]">Paramètres de partie</h2>

            {/* Mode */}
            <div className="space-y-2">
              <span className="block text-xs text-[#d8c8b0]">Mode de jeu</span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#190e0b] border border-[#f5d6a5]/10">
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ mode: 'classic' })}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default ${
                    state.settings.mode === 'classic'
                      ? 'bg-[#f5c419] text-[#1c100c]'
                      : 'text-[#d8c8b0] hover:text-[#fbf6ec]'
                  }`}
                >
                  Classique (5 cartes)
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ mode: 'missions_base' })}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default ${
                    state.settings.mode === 'missions_base'
                      ? 'bg-[#188a65] text-[#fbf6ec]'
                      : 'text-[#d8c8b0] hover:text-[#fbf6ec]'
                  }`}
                >
                  Missions Base (12)
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ mode: 'missions' })}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default ${
                    state.settings.mode === 'missions'
                      ? 'bg-[#f5c419] text-[#1c100c]'
                      : 'text-[#d8c8b0] hover:text-[#fbf6ec]'
                  }`}
                >
                  Extra Spicy (15)
                </button>
                <button
                  type="button"
                  disabled={!isHost}
                  onClick={() => onUpdateSettings({ mode: 'missions_all' })}
                  className={`px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-default ${
                    state.settings.mode === 'missions_all'
                      ? 'bg-[#ea580c] text-[#fbf6ec]'
                      : 'text-[#d8c8b0] hover:text-[#fbf6ec]'
                  }`}
                >
                  Tout mélangé ({ALL_MISSIONS.length})
                </button>
              </div>
            </div>

            {/* Pilis threshold */}
            <div className="space-y-2">
              <span className="flex items-center gap-1.5 text-xs text-[#d8c8b0]">
                <ChiliIcon className="w-3.5 h-3.5" />
                Fin de partie dès qu’un joueur atteint
              </span>
              <div className="flex items-center gap-2">
                {[5, 7, 10].map((val) => (
                  <button
                    key={val}
                    type="button"
                    disabled={!isHost}
                    onClick={() => onUpdateSettings({ targetPilis: val })}
                    className={`flex-1 py-2 rounded-lg font-mono font-bold text-sm tabular-nums border transition-colors cursor-pointer disabled:cursor-default ${
                      state.settings.targetPilis === val
                        ? 'bg-[#dc2626] border-[#f87171] text-[#fbf6ec]'
                        : 'bg-[#190e0b] border-[#f5d6a5]/15 text-[#d8c8b0] hover:text-[#fbf6ec]'
                    }`}
                  >
                    {val} Pilis
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mission deck toggle */}
          {state.settings.mode !== 'classic' && (
            <div className="space-y-3 pt-4 border-t border-[#f5d6a5]/12">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display font-bold text-sm text-[#fbf6ec]">
                  {state.settings.mode === 'missions_base'
                    ? 'Missions de Base'
                    : state.settings.mode === 'missions'
                      ? 'Missions Extra Spicy'
                      : 'Toutes les Missions'}{' '}
                  <span className="font-mono text-xs text-[#f5c419] tabular-nums ml-1">
                    {enabledVisibleCount}/{visibleMissions.length}
                  </span>
                </h3>
                {isHost && (
                  <button
                    type="button"
                    onClick={selectAllMissions}
                    className="text-xs text-[#f5c419] hover:underline cursor-pointer"
                  >
                    Tout activer
                  </button>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1">
                {visibleMissions.map((m) => {
                  const active = state.settings.enabledMissions.includes(m.id);
                  const expert = Boolean(m.isExpert);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={!isHost}
                      onClick={() => toggleMission(m.id)}
                      title={m.description}
                      className={`flex items-center gap-2.5 p-2 rounded-xl border text-left transition-all cursor-pointer disabled:cursor-default ${
                        active
                          ? expert
                            ? 'bg-[#dc2626]/20 border-[#f87171]/70 text-[#fbf6ec]'
                            : 'bg-[#f5c419]/15 border-[#f5c419]/60 text-[#fbf6ec]'
                          : 'bg-[#190e0b]/70 border-[#f5d6a5]/10 text-[#9c8771] opacity-65'
                      }`}
                    >
                      <div
                        className={`w-9 h-10 rounded-md flex items-center justify-center shrink-0 border border-[#1c100c] ${
                          active
                            ? expert
                              ? 'bg-[#fee2e2]'
                              : 'bg-[#f5c419]'
                            : 'bg-[#6e5d4b]'
                        }`}
                      >
                        <MissionIconSvg id={m.id} className="w-7 h-7" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-xs truncate">{m.name}</div>
                        <div className="text-[11px] opacity-80 truncate">{m.shortLabel}</div>
                      </div>
                      {active && <Check className={`w-3.5 h-3.5 shrink-0 ${expert ? 'text-[#f87171]' : 'text-[#f5c419]'}`} />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          </section>
        </div>
      </main>
    </div>
  );
};
