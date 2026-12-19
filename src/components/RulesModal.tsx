import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ALL_MISSIONS } from '../../shared/types';
import { ChiliIcon, MissionIconSvg } from './CardVisuals';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  const [tab, setTab] = useState<'rules' | 'missions'>('rules');

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Règles de Pili-Pili"
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] bg-[#2a1913] border border-[#f5d6a5]/25 rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#f5d6a5]/15">
          <div className="flex items-center gap-4">
            <h2 className="font-display font-bold text-xl text-[#fbf6ec]">Règles de Pili-Pili</h2>
            <div className="flex items-center gap-1 p-1 bg-[#1b100c] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('rules')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'rules'
                    ? 'bg-[#f5c419] text-[#1c100c]'
                    : 'text-[#d8c8b0] hover:text-[#fbf6ec]'
                }`}
              >
                Règles de base
              </button>
              <button
                type="button"
                onClick={() => setTab('missions')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === 'missions'
                    ? 'bg-[#f5c419] text-[#1c100c]'
                    : 'text-[#d8c8b0] hover:text-[#fbf6ec]'
                }`}
              >
                15 Missions
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#d8c8b0] hover:text-[#fbf6ec] hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm text-[#e9dcc8] leading-relaxed">
          {tab === 'rules' ? (
            <>
              <section className="space-y-2">
                <h3 className="font-display font-bold text-lg text-[#f5c419]">But du jeu</h3>
                <p>
                  Un pli désigne les cartes jouées pendant un tour et ramassées par le joueur qui a posé la carte de plus grande valeur.
                  Devinez combien de plis vous allez gagner… et essayez de vous y tenir. Si vous échouez, vous récoltez des Pilis en pénalité.
                </p>
              </section>

              <section className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#f5d6a5]/12">
                <div>
                  <h4 className="font-display font-bold text-[#fbf6ec] mb-1">1. Distribution</h4>
                  <p className="text-[#d8c8b0]">
                    Le paquet contient 55 cartes numérotées de 1 à 55 (les couleurs n’ont aucune importance) et 1 carte Joker. En mode classique, 5 cartes sont distribuées par joueur.
                  </p>
                </div>
                <div>
                  <h4 className="font-display font-bold text-[#fbf6ec] mb-1">2. Les paris</h4>
                  <p className="text-[#d8c8b0]">
                    À partir du donneur, chacun parie le nombre de plis qu’il pense remporter. Pour qu’il y ait toujours un perdant, la somme des paris ne peut jamais être égale au nombre de cartes distribuées.
                  </p>
                </div>
                <div>
                  <h4 className="font-display font-bold text-[#fbf6ec] mb-1">3. Les plis et le Joker</h4>
                  <p className="text-[#d8c8b0]">
                    La carte de plus grande valeur remporte le pli et son propriétaire entame le pli suivant. Quand un joueur pose le Joker, il choisit sa valeur entre 0 et 56.
                  </p>
                </div>
                <div>
                  <h4 className="font-display font-bold text-[#fbf6ec] mb-1">4. Pilis & victoire</h4>
                  <p className="text-[#d8c8b0] flex items-start gap-2">
                    <ChiliIcon className="w-4 h-4 shrink-0 mt-1" />
                    <span>
                      Chaque joueur reçoit 1 Pili par écart entre son pari et ses plis remportés (0 si le pari est réussi). Dès qu’un joueur atteint 7 Pilis (ou le seuil choisi), la partie s’arrête : le joueur avec le moins de Pilis gagne !
                    </span>
                  </p>
                </div>
              </section>
            </>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {ALL_MISSIONS.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-3 p-3 rounded-xl bg-[#1f120e] border border-[#f5d6a5]/12"
                >
                  <div className="w-12 h-14 rounded-lg bg-[#f5c419] border-2 border-[#1c100c] flex flex-col items-center justify-center shrink-0 relative">
                    <MissionIconSvg id={m.id} className="w-8 h-8" />
                    <span className="absolute -bottom-1 -left-1 text-[10px] font-mono font-bold bg-[#1c100c] text-[#fbf6ec] rounded px-1 tabular-nums">
                      {m.defaultCards}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-display font-bold text-[#fbf6ec] leading-tight">{m.name}</h4>
                    <p className="text-xs text-[#d8c8b0] mt-1 leading-snug">{m.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
