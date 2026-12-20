import React, { useEffect, useRef, useState } from 'react';
import { MISSION_MAP, type ActiveMission } from '../../shared/types';
import type { CardBackId } from '../lib/profile';
import { CardBackView, ChiliIcon } from './CardVisuals';
import { playMissionIntroSound, playMissionSlamSound } from '../lib/audio';

interface MissionIntroOverlayProps {
  mission: ActiveMission;
  cardBack: CardBackId;
  onComplete: () => void;
}

const INTRO_DURATION_MS = 1450;

export const MissionIntroOverlay: React.FC<MissionIntroOverlayProps> = ({
  mission,
  cardBack,
  onComplete,
}) => {
  const def = MISSION_MAP[mission.id];
  const [countdown, setCountdown] = useState(3);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onCompleteRef.current();
      return;
    }

    playMissionIntroSound();

    const timer = window.setTimeout(() => {
      playMissionSlamSound();
      onCompleteRef.current();
    }, INTRO_DURATION_MS);

    let tick1: number | undefined;
    let tick2: number | undefined;
    if (mission.id === 'base_memory_3s') {
      tick1 = window.setTimeout(() => setCountdown(2), 420);
      tick2 = window.setTimeout(() => setCountdown(1), 840);
    }

    return () => {
      clearTimeout(timer);
      if (tick1) clearTimeout(tick1);
      if (tick2) clearTimeout(tick2);
    };
  }, [mission.id]);

  const isExpert = Boolean(def.isExpert);

  const renderGraphic = () => {
    switch (mission.id) {
      // === 1. ESCALADE : LED neon rising arrow sweeping straight up ===
      case 'escalade':
        return (
          <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
            {/* Vertical LED rails */}
            {[-120, -45, 45, 120].map((offset, idx) => (
              <div
                key={offset}
                className="absolute inset-y-0 w-[3px] rounded-full bg-gradient-to-t from-transparent via-[#f59e0b] to-transparent opacity-60"
                style={{
                  left: `calc(50% + ${offset}px)`,
                  animation: `m-led-trail ${0.72 + idx * 0.08}s linear infinite`,
                }}
              />
            ))}
            {/* Sweeping neon arrow */}
            <div
              className="m-neon-gold flex flex-col items-center"
              style={{ animation: 'm-escalade-sweep 1.35s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
            >
              <svg viewBox="0 0 120 220" className="w-32 h-56" aria-hidden="true">
                <defs>
                  <linearGradient id="escLed" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="#dc2626" stopOpacity="0.1" />
                    <stop offset="45%" stopColor="#ea580c" />
                    <stop offset="100%" stopColor="#fef08a" />
                  </linearGradient>
                </defs>
                <path
                  d="M60 12 L110 80 L76 80 L76 208 L44 208 L44 80 L10 80 Z"
                  fill="url(#escLed)"
                  stroke="#fef08a"
                  strokeWidth="4"
                  strokeLinejoin="round"
                />
                <path d="M60 44 L80 74 L40 74 Z" fill="#ffffff" opacity="0.85" />
              </svg>
            </div>
            <div className="absolute bottom-[18%] font-display font-black tracking-[0.22em] text-2xl sm:text-4xl text-[#fef08a] m-neon-gold uppercase">
              ↑ {def.name}
            </div>
          </div>
        );

      // === 2. PIOCHE +2 / +1 : 3D tilted deck shooting out glowing cards ===
      case 'draw_two':
      case 'base_draw_one': {
        const count = mission.id === 'draw_two' ? 2 : 1;
        return (
          <div className="relative flex flex-col items-center justify-center gap-12">
            <div className="relative w-56 h-56 flex items-center justify-center" style={{ perspective: '900px' }}>
              {/* Stacked 3D deck */}
              <div
                className="relative"
                style={{
                  transformStyle: 'preserve-3d',
                  animation: 'm-deck-kick 1.2s ease-in-out both',
                }}
              >
                {[0, 1, 2, 3, 4].map((layer) => (
                  <div
                    key={layer}
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-xl"
                    style={{
                      transform: `translateZ(${layer * 7}px)`,
                      filter: layer === 4 ? 'drop-shadow(0 0 18px rgba(245,196,25,0.65))' : 'none',
                    }}
                  >
                    <CardBackView size="lg" backTheme={cardBack} />
                  </div>
                ))}
              </div>

              {/* Flying dealt cards */}
              <div
                className="absolute z-20 m-neon-gold"
                style={{ animation: 'm-card-deal-1 0.85s 0.2s cubic-bezier(0.16, 1, 0.3, 1) both' }}
              >
                <CardBackView size="md" backTheme={cardBack} />
              </div>
              {count === 2 && (
                <div
                  className="absolute z-20 m-neon-gold"
                  style={{ animation: 'm-card-deal-2 0.85s 0.38s cubic-bezier(0.16, 1, 0.3, 1) both' }}
                >
                  <CardBackView size="md" backTheme={cardBack} />
                </div>
              )}
            </div>

            <div className="font-display font-black tracking-[0.18em] text-3xl sm:text-5xl text-[#f5c419] m-neon-gold uppercase">
              +{count} {count > 1 ? 'CARTES' : 'CARTE'}
            </div>
          </div>
        );
      }

      // === 3. CARTE MYSTÈRE : Giant neon ? with spinning LED rings ===
      case 'mystery_card':
        return (
          <div className="relative flex flex-col items-center justify-center gap-6">
            <div className="relative w-56 h-56 flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full border-4 border-dashed border-[#f5c419]/80 m-neon-gold"
                style={{ animation: 'm-spin-cw 2.6s linear infinite' }}
              />
              <div
                className="absolute inset-5 rounded-full border-2 border-[#ea580c]/90"
                style={{ animation: 'm-spin-ccw 1.8s linear infinite' }}
              />
              <div
                className="absolute inset-0 rounded-full border-2 border-[#fef08a]"
                style={{ animation: 'm-pulse-ring 1.2s ease-out infinite' }}
              />
              <span
                className="font-display font-black text-[132px] leading-none text-[#fef08a] m-neon-gold select-none"
                style={{ animation: 'm-mystery-pop 0.9s cubic-bezier(0.16, 1, 0.3, 1) both' }}
              >
                ?
              </span>
            </div>
            <div className="font-display font-black tracking-[0.2em] text-2xl sm:text-3xl text-[#f5c419] uppercase">
              {def.name}
            </div>
          </div>
        );

      // === 4. PASSAGE / ROTATION : Spinning neon directional arrows ===
      case 'pass_one':
      case 'pass_hand':
      case 'base_pass_x':
      case 'base_pass_all': {
        const isRight = mission.direction === 'right';
        return (
          <div className="relative flex flex-col items-center justify-center gap-6">
            <div className="relative w-60 h-60 flex items-center justify-center">
              <svg
                viewBox="0 0 200 200"
                className="w-60 h-60 m-neon-gold"
                style={{
                  transform: isRight ? 'scaleX(-1)' : 'none',
                  animation: `${isRight ? 'm-spin-cw' : 'm-spin-ccw'} 1.6s linear infinite`,
                }}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="passGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#fef08a" />
                    <stop offset="100%" stopColor="#ea580c" />
                  </linearGradient>
                </defs>
                {[0, 90, 180, 270].map((deg) => (
                  <g key={deg} transform={`rotate(${deg} 100 100)`}>
                    <path
                      d="M100 22 A78 78 0 0 1 168 62"
                      fill="none"
                      stroke="url(#passGrad)"
                      strokeWidth="10"
                      strokeLinecap="round"
                    />
                    <polygon points="174,72 150,62 170,46" fill="#fef08a" />
                  </g>
                ))}
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="scale-75 rotate-[-8deg] shadow-2xl">
                  <CardBackView size="md" backTheme={cardBack} />
                </div>
              </div>
            </div>
            <div className="font-display font-black tracking-[0.18em] text-2xl sm:text-3xl text-[#fef08a] m-neon-gold uppercase">
              {def.name} {isRight ? '→' : '←'}
            </div>
          </div>
        );
      }

      // === 5. SIMULTANÉ : 4 neon cards slamming inward at once ===
      case 'simultaneous':
        return (
          <div className="relative flex flex-col items-center justify-center gap-8">
            <div className="relative w-64 h-64 flex items-center justify-center">
              <div
                className="absolute inset-6 rounded-full border-2 border-[#2dd4bf] m-neon-teal"
                style={{ animation: 'm-pulse-ring 0.9s 0.4s ease-out infinite' }}
              />
              <div
                className="absolute w-14 h-20 rounded-lg bg-[#188a65] border-2 border-[#a7f3d0] m-neon-teal"
                style={{ animation: 'm-converge-top 0.72s cubic-bezier(0.22, 1, 0.36, 1) both' }}
              />
              <div
                className="absolute w-14 h-20 rounded-lg bg-[#dc2626] border-2 border-[#fecaca] m-neon-red"
                style={{ animation: 'm-converge-bottom 0.72s cubic-bezier(0.22, 1, 0.36, 1) both' }}
              />
              <div
                className="absolute w-20 h-14 rounded-lg bg-[#dca01d] border-2 border-[#fef08a] m-neon-gold"
                style={{ animation: 'm-converge-left 0.72s cubic-bezier(0.22, 1, 0.36, 1) both' }}
              />
              <div
                className="absolute w-20 h-14 rounded-lg bg-[#228bc4] border-2 border-[#bae6fd] m-neon-blue"
                style={{ animation: 'm-converge-right 0.72s cubic-bezier(0.22, 1, 0.36, 1) both' }}
              />
            </div>
            <div className="font-display font-black tracking-[0.22em] text-2xl sm:text-4xl text-[#5eead4] m-neon-teal uppercase">
              TOUS ENSEMBLE
            </div>
          </div>
        );

      // === 6. VALEURS INVERSÉES : Electric blue/indigo 1 ↔ 55 swap ===
      case 'base_inverted_values':
        return (
          <div className="relative flex flex-col items-center justify-center gap-6">
            <div className="relative w-56 h-56 flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full border-2 border-[#38bdf8] m-neon-blue"
                style={{ animation: 'm-spin-cw 2.4s linear infinite' }}
              />
              <div
                className="absolute w-24 h-32 rounded-xl bg-[#0284c7] border-2 border-[#bae6fd] flex items-center justify-center font-display font-black text-5xl text-white m-neon-blue"
                style={{ animation: 'm-invert-up 0.9s cubic-bezier(0.16, 1, 0.3, 1) both' }}
              >
                1
              </div>
              <div
                className="absolute w-24 h-32 rounded-xl bg-[#dc2626] border-2 border-[#fecaca] flex items-center justify-center font-display font-black text-4xl text-white m-neon-red"
                style={{ animation: 'm-invert-down 0.9s cubic-bezier(0.16, 1, 0.3, 1) both' }}
              >
                55
              </div>
            </div>
            <div className="font-display font-black tracking-[0.18em] text-2xl sm:text-3xl text-[#bae6fd] m-neon-blue uppercase">
              1 &gt; 55 · INVERSÉ
            </div>
          </div>
        );

      // === 7. PILIS DOUBLÉS / 1ER & DERNIER PLI : Crimson hazard slam ===
      case 'double_pilis':
      case 'base_first_last_penalty':
        return (
          <div className="relative flex flex-col items-center justify-center gap-5">
            <div className="relative w-56 h-56 flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full border-4 border-[#ef4444] m-neon-red"
                style={{ animation: 'm-pulse-ring 0.85s ease-out infinite' }}
              />
              <div
                className="absolute inset-4 rounded-full border-2 border-dashed border-[#fca5a5]"
                style={{ animation: 'm-spin-cw 2.2s linear infinite' }}
              />
              <div
                className="flex flex-col items-center m-neon-red"
                style={{ animation: 'm-stamp-slam 0.72s cubic-bezier(0.16, 1, 0.3, 1) both' }}
              >
                <ChiliIcon className="w-16 h-16 mb-1" />
                <span className="font-display font-black text-6xl text-[#fef2f2] leading-none">
                  {mission.id === 'double_pilis' ? '×2' : '#1 · #N'}
                </span>
              </div>
            </div>
            <div className="font-display font-black tracking-[0.2em] text-2xl sm:text-3xl text-[#fca5a5] m-neon-red uppercase">
              {def.name}
            </div>
          </div>
        );

      // === 8. MÉMOIRE 3S : Rapid glowing neon shutter countdown 3 · 2 · 1 ===
      case 'base_memory_3s':
        return (
          <div className="relative flex flex-col items-center justify-center gap-6">
            <div className="relative w-52 h-52 flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full border-4 border-[#ef4444] m-neon-red"
                style={{ animation: 'm-spin-cw 1.2s linear infinite' }}
              />
              <span
                key={countdown}
                className="font-display font-black text-[128px] leading-none text-[#fef08a] m-neon-gold"
                style={{ animation: 'm-stamp-slam 0.38s cubic-bezier(0.16, 1, 0.3, 1) both' }}
              >
                {countdown}
              </span>
            </div>
            <div className="font-display font-black tracking-[0.2em] text-2xl sm:text-3xl text-[#fecaca] m-neon-red uppercase">
              MÉMOIRE 3 SECONDES
            </div>
          </div>
        );

      // === 9. VISIBLE / AVEUGLE / FRONT : Laser scan over neon eye ===
      case 'visible_cards':
      case 'base_visible_all':
      case 'base_blind_bet':
      case 'front_cards':
      case 'base_front_card': {
        const isBlind = mission.id === 'base_blind_bet';
        return (
          <div className="relative flex flex-col items-center justify-center gap-6">
            <div className="relative w-64 h-44 flex items-center justify-center overflow-hidden rounded-2xl border border-[#f5c419]/40 bg-black/40">
              <div
                className="absolute inset-x-0 h-[3px] bg-[#f5c419] m-neon-gold"
                style={{ animation: 'm-scan-vertical 1.15s ease-in-out infinite' }}
              />
              <svg viewBox="0 0 180 100" className="w-44 h-24 m-neon-gold" aria-hidden="true">
                <path
                  d="M12 50 C40 12, 140 12, 168 50 C140 88, 40 88, 12 50 Z"
                  fill="none"
                  stroke="#fef08a"
                  strokeWidth="6"
                />
                <circle cx="90" cy="50" r="20" fill="#f5c419" />
                <circle cx="90" cy="50" r="9" fill="#1c100c" />
                {isBlind && (
                  <line x1="32" y1="86" x2="148" y2="14" stroke="#ef4444" strokeWidth="9" strokeLinecap="round" />
                )}
              </svg>
            </div>
            <div className="font-display font-black tracking-[0.18em] text-2xl sm:text-3xl text-[#fef08a] m-neon-gold uppercase">
              {def.name}
            </div>
          </div>
        );
      }

      // === 10. EXTRÉMITÉS : 3 glowing cards splitting apart ===
      case 'extremities':
        return (
          <div className="relative flex flex-col items-center justify-center gap-8">
            <div className="relative w-72 h-40 flex items-center justify-center">
              <div
                className="absolute m-neon-red"
                style={{ animation: 'm-spread-left 0.85s cubic-bezier(0.16, 1, 0.3, 1) both' }}
              >
                <div className="w-20 h-28 rounded-xl bg-[#dc2626] border-2 border-[#fecaca]" />
              </div>
              <div className="relative z-10 w-20 h-28 rounded-xl bg-[#1f2937] border-2 border-white/30 opacity-65" />
              <div
                className="absolute m-neon-teal"
                style={{ animation: 'm-spread-right 0.85s cubic-bezier(0.16, 1, 0.3, 1) both' }}
              >
                <div className="w-20 h-28 rounded-xl bg-[#188a65] border-2 border-[#a7f3d0]" />
              </div>
            </div>
            <div className="font-display font-black tracking-[0.2em] text-2xl sm:text-3xl text-[#fef08a] m-neon-gold uppercase">
              ← EXTRÉMITÉS →
            </div>
          </div>
        );

      // === 11. ÉCHANGE DE PILIS / CADEAU / DÉFAUSSE ===
      case 'swap_pilis':
      case 'gift_pili':
      case 'base_discard_pilis':
        return (
          <div className="relative flex flex-col items-center justify-center gap-6">
            <div className="relative w-64 h-40 flex items-center justify-center">
              <div
                className="absolute m-neon-red"
                style={{ animation: 'm-swap-lr 1.0s ease-in-out both' }}
              >
                <ChiliIcon className="w-20 h-20" />
              </div>
              {mission.id !== 'base_discard_pilis' && (
                <div
                  className="absolute m-neon-gold"
                  style={{ animation: 'm-swap-rl 1.0s ease-in-out both' }}
                >
                  <ChiliIcon className="w-20 h-20" />
                </div>
              )}
            </div>
            <div className="font-display font-black tracking-[0.18em] text-2xl sm:text-3xl text-[#f5c419] m-neon-gold uppercase">
              {def.name}
            </div>
          </div>
        );

      // === 12. DEFAULT / FALLBACK (forbid bet, adjust ±1, guardians, saboteurs) ===
      default: {
        const badge =
          mission.id === 'base_forbid_bet'
            ? `⊘ ${mission.forbiddenBetValue ?? 0}`
            : def.badgeText;
        return (
          <div className="relative flex flex-col items-center justify-center gap-6">
            <div className="relative w-52 h-52 flex items-center justify-center">
              <div
                className={`absolute inset-0 rounded-full border-4 ${
                  isExpert || mission.id === 'base_forbid_bet'
                    ? 'border-[#ef4444] m-neon-red'
                    : 'border-[#f5c419] m-neon-gold'
                }`}
                style={{ animation: 'm-pulse-ring 1s ease-out infinite' }}
              />
              <span
                className={`font-display font-black text-7xl sm:text-8xl leading-none ${
                  isExpert || mission.id === 'base_forbid_bet'
                    ? 'text-[#fecaca] m-neon-red'
                    : 'text-[#fef08a] m-neon-gold'
                }`}
                style={{ animation: 'm-stamp-slam 0.72s cubic-bezier(0.16, 1, 0.3, 1) both' }}
              >
                {badge}
              </span>
            </div>
            <div className="font-display font-black tracking-[0.2em] text-2xl sm:text-3xl text-[#fef08a] m-neon-gold uppercase">
              {def.name}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div
      onClick={onComplete}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,rgba(32,16,10,0.94)_0%,rgba(8,4,3,0.98)_76%)] cursor-pointer select-none overflow-hidden"
      style={{ animation: `m-intro-fade ${INTRO_DURATION_MS}ms ease-in-out both` }}
      role="status"
      aria-label={`Animation mission ${def.name}`}
    >
      {renderGraphic()}
      <span className="absolute bottom-7 text-[11px] tracking-widest uppercase text-[#d8c8b0]/65">
        Cliquez pour passer
      </span>
    </div>
  );
};
