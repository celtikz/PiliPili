import React, { useEffect, useState } from 'react';
import { BookOpen, ArrowRight, Users } from 'lucide-react';
import type { PlayingCard } from '../../shared/types';
import { getSavedPlayerName } from '../lib/usePiliSocket';
import type { DiscordUser } from '../lib/discordAuth';
import { ChiliIcon, PlayingCardView, TABLE_BG_IMG } from './CardVisuals';
import { DiscordLoginButton } from './DiscordLoginButton';

const SHOWCASE_CARDS: Array<{ card: PlayingCard; rotate: string; offset: string }> = [
  { card: { id: 's18', value: 18, isJoker: false, color: 'green' }, rotate: '-rotate-[14deg]', offset: 'translate-y-4' },
  { card: { id: 's38', value: 38, isJoker: false, color: 'amber' }, rotate: '-rotate-[6deg]', offset: 'translate-y-1' },
  { card: { id: 'sj', value: 0, isJoker: true, color: 'joker' }, rotate: 'rotate-0', offset: '-translate-y-2 z-10' },
  { card: { id: 's10', value: 10, isJoker: false, color: 'blue' }, rotate: 'rotate-[6deg]', offset: 'translate-y-1' },
  { card: { id: 's54', value: 54, isJoker: false, color: 'brown' }, rotate: 'rotate-[14deg]', offset: 'translate-y-4' },
];

interface HomeViewProps {
  connected: boolean;
  joining: boolean;
  discordUser: DiscordUser | null;
  onRefreshDiscord: () => void;
  onCreateRoom: (name: string) => void;
  onJoinRoom: (code: string, name: string) => void;
  onOpenRules: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  connected,
  joining,
  discordUser,
  onRefreshDiscord,
  onCreateRoom,
  onJoinRoom,
  onOpenRules,
}) => {
  const [name, setName] = useState(() => getSavedPlayerName());
  const [roomCode, setRoomCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (discordUser && !name.trim()) {
      setName(discordUser.displayName.slice(0, 18));
    }
  }, [discordUser, name]);

  useEffect(() => {
    try {
      const code = new URLSearchParams(window.location.search).get('room');
      if (code) setRoomCode(code.toUpperCase().slice(0, 5));
    } catch {
      // ignore
    }
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) {
      setFormError('Choisissez un pseudo pour entrer à la table.');
      return;
    }
    setFormError(null);
    onCreateRoom(clean);
  };

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    const code = roomCode.trim().toUpperCase();
    if (!clean) {
      setFormError('Choisissez un pseudo avant de rejoindre.');
      return;
    }
    if (code.length < 4) {
      setFormError('Entrez le code de la salle (5 caractères).');
      return;
    }
    setFormError(null);
    onJoinRoom(code, clean);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden flex flex-col">
      {/* Tiki wood table background */}
      <img
        src={TABLE_BG_IMG}
        alt=""
        aria-hidden="true"
        className="fixed inset-0 w-full h-full object-cover pointer-events-none select-none"
      />
      <div className="fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(28,16,12,0.52)_0%,rgba(20,11,8,0.88)_100%)] pointer-events-none" />

      {/* Top navigation bar (minimal, clean 3-zone) */}
      <header className="relative z-10 flex items-center justify-between gap-8 px-6 sm:px-10 py-5">
        <span className="font-display font-extrabold text-xl tracking-tight text-[#fbf6ec] whitespace-nowrap shrink-0">
          Pili-Pili
        </span>
        <nav className="hidden sm:flex items-center gap-6 text-sm text-[#d8c8b0]">
          <button
            type="button"
            onClick={onOpenRules}
            className="hover:text-[#fbf6ec] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Règles du jeu
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            className="hover:text-[#fbf6ec] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            15 Missions
          </button>
        </nav>
        <div className="flex items-center gap-2 shrink-0">
          <DiscordLoginButton user={discordUser} onAuthChanged={onRefreshDiscord} compact />
          <button
            type="button"
            onClick={onOpenRules}
            className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold text-[#fbf6ec] bg-[#2f1d16]/90 border border-[#f5d6a5]/20 hover:bg-[#3f261d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Mémo règles
          </button>
        </div>
      </header>

      {/* Main split / centered table entry */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-8 py-8">
        <div className="w-full max-w-5xl grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-center">
          {/* Left: Visual brand & fanned real Pili-Pili cards */}
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-center lg:justify-start gap-2 text-xs text-[#f5c419] font-medium">
                <ChiliIcon className="w-4 h-4" />
                <span>2 à 8 joueurs</span>
                <span aria-hidden="true">·</span>
                <span>Multijoueur & Bots</span>
                <span aria-hidden="true">·</span>
                <span>15 Missions</span>
              </div>
              <h1 className="font-display font-extrabold text-[clamp(2.8rem,5.5vw,4.5rem)] leading-[0.98] tracking-tight text-[#fbf6ec] text-balance">
                Devinez vos plis, évitez les Pilis.
              </h1>
              <p className="text-base text-[#d8c8b0] max-w-lg leading-relaxed">
                Ouvrez une table en un clic, partagez le code à vos amis ou ajoutez des bots IA. Score en direct et règles complètes intégrées.
              </p>
            </div>

            {/* Fanned cards showcase */}
            <div className="flex items-end justify-center lg:justify-start -space-x-5 sm:-space-x-3 pt-4 pb-2">
              {SHOWCASE_CARDS.map(({ card, rotate, offset }) => (
                <div key={card.id} className={`transition-transform duration-200 hover:-translate-y-3 ${rotate} ${offset}`}>
                  <PlayingCardView card={card} size="md" />
                </div>
              ))}
            </div>
          </div>

          {/* Right: Play panel */}
          <div className="w-full max-w-md mx-auto bg-[#261611]/95 border border-[#f5d6a5]/20 rounded-2xl p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-6">
            <div className="space-y-1">
              <h2 className="font-display font-bold text-2xl text-[#fbf6ec]">Rejoindre la table</h2>
              <p className="text-sm text-[#d8c8b0]">Aucun compte requis — juste votre pseudo.</p>
            </div>

            <div className="space-y-2">
              <label htmlFor="player-name" className="block text-xs font-semibold text-[#e9dcc8]">
                Votre pseudo
              </label>
              <input
                id="player-name"
                type="text"
                maxLength={18}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setFormError(null);
                }}
                placeholder="Ex. Camille, Téo, Koa..."
                className="w-full px-4 py-3 rounded-xl bg-[#190e0b] border border-[#f5d6a5]/20 text-[#fbf6ec] placeholder:text-[#9c8771] focus:outline-none focus:ring-2 focus:ring-[#f5c419] focus:border-transparent"
              />
            </div>

            {formError && (
              <p className="text-xs font-medium text-[#fca5a5] bg-[#dc2626]/15 border border-[#dc2626]/35 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <form onSubmit={handleCreate}>
              <button
                type="submit"
                disabled={!connected || joining}
                className="w-full flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#f5c419] hover:bg-[#fde047] disabled:opacity-50 text-[#1c100c] font-display font-bold text-base shadow-[0_4px_0_#9a6f08] active:translate-y-0.5 active:shadow-[0_2px_0_#9a6f08] transition-all cursor-pointer"
              >
                <span>{joining ? 'Connexion…' : 'Créer une salle'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="flex items-center gap-3 text-xs text-[#a8947d]">
              <div className="flex-1 h-px bg-[#f5d6a5]/15" />
              <span>ou</span>
              <div className="flex-1 h-px bg-[#f5d6a5]/15" />
            </div>

            <form onSubmit={handleJoin} className="space-y-3">
              <label htmlFor="room-code" className="block text-xs font-semibold text-[#e9dcc8]">
                Code de salle
              </label>
              <div className="flex gap-2">
                <input
                  id="room-code"
                  type="text"
                  maxLength={5}
                  value={roomCode}
                  onChange={(e) => {
                    setRoomCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''));
                    setFormError(null);
                  }}
                  placeholder="EX7K2"
                  className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-[#190e0b] border border-[#f5d6a5]/20 text-[#fbf6ec] font-mono tabular-nums tracking-[0.2em] uppercase placeholder:text-[#7c6956] placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-[#f5c419]"
                />
                <button
                  type="submit"
                  disabled={!connected || joining}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#dc2626] hover:bg-[#ef4444] disabled:opacity-50 text-[#fbf6ec] font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  Rejoindre
                </button>
              </div>
            </form>

            {!connected && (
              <p className="text-xs text-[#f5c419]/85 text-center">
                Connexion au serveur de jeu…
              </p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
