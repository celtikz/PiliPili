import React from 'react';
import { X } from 'lucide-react';
import { MISSION_MAP, type RoomStateView } from '../../shared/types';
import { ChiliIcon } from './CardVisuals';

interface ScoreboardPanelProps {
  open: boolean;
  onClose: () => void;
  state: RoomStateView;
}

export const ScoreboardPanel: React.FC<ScoreboardPanelProps> = ({ open, onClose, state }) => {
  if (!open) return null;

  const ranked = [...state.players].sort((a, b) => a.pilis - b.pilis);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex justify-end"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Tableau des scores en direct"
    >
      <aside
        className="w-full max-w-md h-full bg-[#24140f] border-l border-[#f5d6a5]/20 shadow-2xl flex flex-col animate-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#f5d6a5]/15">
          <div>
            <h2 className="font-display font-bold text-lg text-[#fbf6ec]">Scores en direct</h2>
            <p className="text-xs text-[#d8c8b0]">
              Objectif : finir sous {state.settings.targetPilis} Pilis
            </p>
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

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Current ranking */}
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold text-[#f5c419]">Classement actuel (moins de Pilis = mieux)</h3>
            <div className="space-y-1.5">
              {ranked.map((p, idx) => {
                const dangerPct = Math.min(100, Math.round((p.pilis / state.settings.targetPilis) * 100));
                return (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#1a0f0b] border border-[#f5d6a5]/10 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs text-[#b9a68f] w-5 tabular-nums">#{idx + 1}</span>
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: p.avatarColor }}
                        />
                        <span className="font-semibold text-sm text-[#fbf6ec] truncate">{p.name}</span>
                        {p.id === state.myId && <span className="text-[11px] text-[#f5c419]">Vous</span>}
                      </div>
                      <div className="flex items-center gap-1.5 font-mono font-bold text-sm tabular-nums text-[#fbf6ec] shrink-0">
                        <ChiliIcon className="w-4 h-4" />
                        <span>{p.pilis}</span>
                        <span className="text-[#9c8771] font-normal text-xs">/{state.settings.targetPilis}</span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          dangerPct >= 80 ? 'bg-[#dc2626]' : dangerPct >= 50 ? 'bg-[#ea580c]' : 'bg-[#188a65]'
                        }`}
                        style={{ width: `${dangerPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Round history */}
          <section className="space-y-2.5 pt-2 border-t border-[#f5d6a5]/12">
            <h3 className="text-xs font-semibold text-[#d8c8b0]">Historique des manches</h3>
            {state.roundHistory.length === 0 ? (
              <p className="text-xs text-[#9c8771] py-4 text-center">
                Les résultats apparaîtront dès la fin de la manche 1.
              </p>
            ) : (
              <div className="space-y-3">
                {[...state.roundHistory].reverse().map((entry) => {
                  const mName = entry.mission ? MISSION_MAP[entry.mission.id].name : 'Classique';
                  return (
                    <div
                      key={entry.roundNumber}
                      className="rounded-xl bg-[#1a0f0b] border border-[#f5d6a5]/12 overflow-hidden"
                    >
                      <div className="flex items-center justify-between px-3 py-2 bg-white/5 text-xs">
                        <span className="font-display font-bold text-[#fbf6ec]">
                          Manche {entry.roundNumber}
                        </span>
                        <span className="text-[#f5c419] font-medium">
                          {mName} · {entry.cardsDealt} cartes
                        </span>
                      </div>
                      <div className="divide-y divide-[#f5d6a5]/8">
                        {entry.results.map((r) => (
                          <div key={r.playerId} className="flex items-center justify-between px-3 py-1.5 text-xs">
                            <span className="text-[#e9dcc8] truncate pr-2">{r.name}</span>
                            <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                              <span className="text-[#b9a68f]">
                                {r.role === 'saboteur' ? 'Sab.' : `${r.tricksWon}/${r.bet ?? 0}`}
                              </span>
                              <span className={r.penalty > 0 ? 'text-[#fca5a5] font-bold' : 'text-[#86efac]'}>
                                {r.penalty > 0 ? `+${r.penalty}` : '0'}
                              </span>
                              <span className="text-[#fbf6ec] font-bold w-6 text-right">{r.totalPilisAfter}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Activity log */}
          <section className="space-y-2 pt-2 border-t border-[#f5d6a5]/12">
            <h3 className="text-xs font-semibold text-[#d8c8b0]">Journal de la table</h3>
            <div className="space-y-1 max-h-48 overflow-y-auto text-xs text-[#c7b59d]">
              {[...state.logs].reverse().slice(0, 18).map((l) => (
                <p
                  key={l.id}
                  className={
                    l.tone === 'danger'
                      ? 'text-[#fca5a5]'
                      : l.tone === 'accent'
                        ? 'text-[#fde047]'
                        : l.tone === 'success'
                          ? 'text-[#86efac]'
                          : l.tone === 'warn'
                            ? 'text-[#fdba74]'
                            : ''
                  }
                >
                  {l.text}
                </p>
              ))}
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
};
