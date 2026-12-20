import React from 'react';
import {
  MISSION_MAP,
  type ActiveMission,
  type CardColor,
  type MissionId,
  type PlayingCard,
} from '../../shared/types';
import { CARD_BACK_MAP, type CardBackId } from '../lib/profile';

export const JOKER_IMG = '/src/assets/images/pili_joker_tiki_1797705382269.jpg';
export const CHILI_IMG = '/src/assets/images/pili_chili_card_1797705381700.jpg';
export const CARD_BACK_IMG = '/src/assets/images/pili_card_back_1797705382973.jpg';
export const TABLE_BG_IMG = '/src/assets/images/pili_tiki_table_bg_1797705381989.jpg';

const COLOR_STYLES: Record<CardColor, { bg: string; inner: string; border: string; accent: string }> = {
  green: {
    bg: 'bg-[#188a65]',
    inner: 'bg-[#137253]',
    border: 'border-[#0c4a35]',
    accent: 'text-[#a7f3d0]',
  },
  blue: {
    bg: 'bg-[#228bc4]',
    inner: 'bg-[#1a71a1]',
    border: 'border-[#104969]',
    accent: 'text-[#bae6fd]',
  },
  amber: {
    bg: 'bg-[#dca01d]',
    inner: 'bg-[#bd8613]',
    border: 'border-[#7c5609]',
    accent: 'text-[#fef08a]',
  },
  brown: {
    bg: 'bg-[#2c1d1a]',
    inner: 'bg-[#211513]',
    border: 'border-[#120b09]',
    accent: 'text-[#fdba74]',
  },
  joker: {
    bg: 'bg-[#2b1710]',
    inner: 'bg-[#1f100b]',
    border: 'border-[#f59e0b]',
    accent: 'text-[#fef08a]',
  },
};

export interface PlayingCardViewProps {
  card: PlayingCard;
  declaredValue?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  playable?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  highlightWinner?: boolean;
  onClick?: () => void;
  className?: string;
}

const SIZE_CLASSES = {
  xs: { box: 'w-9 h-[52px] rounded-md p-[2px]', num: 'text-base leading-none', corner: 'text-[8px]', showCorner: false },
  sm: { box: 'w-12 h-[70px] rounded-lg p-[3px]', num: 'text-2xl leading-none', corner: 'text-[9px]', showCorner: true },
  md: { box: 'w-[76px] h-[112px] rounded-xl p-1', num: 'text-[34px] leading-none', corner: 'text-[11px]', showCorner: true },
  lg: { box: 'w-[96px] h-[142px] rounded-2xl p-1.5', num: 'text-[44px] leading-none', corner: 'text-xs', showCorner: true },
};

export const PlayingCardView: React.FC<PlayingCardViewProps> = ({
  card,
  declaredValue,
  size = 'md',
  playable = false,
  dimmed = false,
  selected = false,
  highlightWinner = false,
  onClick,
  className = '',
}) => {
  const s = SIZE_CLASSES[size];
  const style = COLOR_STYLES[card.color] ?? COLOR_STYLES.brown;
  const interactive = Boolean(onClick) && playable && !dimmed;

  const baseCls = [
    'relative select-none shrink-0 border-2 shadow-[0_6px_16px_rgba(0,0,0,0.45)] transition-transform duration-150',
    s.box,
    style.bg,
    style.border,
    selected ? 'ring-3 ring-[#f5c419] -translate-y-2.5' : '',
    highlightWinner ? 'ring-3 ring-[#f5c419] shadow-[0_0_24px_rgba(245,196,25,0.55)] animate-trick-win' : '',
    dimmed ? 'opacity-45 grayscale-[35%] cursor-not-allowed' : '',
    interactive ? 'cursor-pointer hover:-translate-y-2.5 hover:shadow-[0_12px_22px_rgba(0,0,0,0.55)] active:scale-95 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-[#f5c419]' : '',
    className,
  ].join(' ');

  if (card.isJoker) {
    return (
      <button
        type="button"
        onClick={interactive ? onClick : undefined}
        disabled={!interactive && Boolean(onClick)}
        className={baseCls}
        aria-label={declaredValue !== undefined ? `Joker valeur ${declaredValue}` : 'Carte Joker'}
      >
        <div className="relative w-full h-full rounded-[inherit] overflow-hidden border border-[#f59e0b]/60 bg-[#2b1710] flex flex-col items-center justify-center">
          <img
            src={JOKER_IMG}
            alt="Joker Tiki"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.16] pointer-events-none"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-1 py-0.5 flex flex-col items-center">
            <span className="font-display font-extrabold tracking-wide text-[#f5c419] text-[10px] leading-tight uppercase">
              Joker
            </span>
            {declaredValue !== undefined && (
              <span className="font-mono font-bold tabular-nums text-[#fbf6ec] text-xs leading-none">
                {declaredValue}
              </span>
            )}
          </div>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={interactive ? onClick : undefined}
      disabled={!interactive && Boolean(onClick)}
      className={baseCls}
      aria-label={`Carte ${card.value}`}
    >
      <div className={`relative w-full h-full rounded-[inherit] ${style.inner} border border-white/15 overflow-hidden flex items-center justify-center`}>
        {/* Subtle geometric tribal pattern SVG */}
        <svg
          aria-hidden="true"
          viewBox="0 0 80 120"
          className="absolute inset-0 w-full h-full opacity-[0.14] pointer-events-none"
          preserveAspectRatio="none"
        >
          <path d="M40 8 L68 60 L40 112 L12 60 Z" fill="none" stroke="#fbf6ec" strokeWidth="2.5" />
          <path d="M40 26 L56 60 L40 94 L24 60 Z" fill="none" stroke="#fbf6ec" strokeWidth="2" />
          <circle cx="14" cy="14" r="5" fill="#fbf6ec" />
          <circle cx="66" cy="14" r="5" fill="#fbf6ec" />
          <circle cx="14" cy="106" r="5" fill="#fbf6ec" />
          <circle cx="66" cy="106" r="5" fill="#fbf6ec" />
        </svg>

        {s.showCorner && (
          <>
            <span className={`pili-card-num-sm absolute top-1 left-1.5 font-mono tabular-nums leading-none ${s.corner}`}>
              {card.value}
            </span>
            <span className={`pili-card-num-sm absolute bottom-1 right-1.5 font-mono tabular-nums leading-none rotate-180 ${s.corner}`}>
              {card.value}
            </span>
          </>
        )}

        <span className={`relative z-10 tabular-nums tracking-tight ${size === 'sm' || size === 'xs' ? 'pili-card-num-sm' : 'pili-card-num'} ${s.num}`}>
          {card.value}
        </span>
      </div>
    </button>
  );
};

export const CardBackView: React.FC<{
  size?: 'xs' | 'sm' | 'md' | 'lg';
  mystery?: boolean;
  backTheme?: CardBackId;
  className?: string;
}> = ({ size = 'md', mystery = false, backTheme = 'classic', className = '' }) => {
  const s = SIZE_CLASSES[size];
  const theme = CARD_BACK_MAP[backTheme] ?? CARD_BACK_MAP.classic;

  return (
    <div
      className={`relative shrink-0 overflow-hidden border-2 shadow-[0_5px_12px_rgba(0,0,0,0.45)] ${s.box} ${className}`}
      style={{ backgroundColor: theme.bgHex, borderColor: backTheme === 'classic' ? '#4d3527' : theme.borderHex }}
      aria-label="Carte face cachée"
    >
      <div className="relative w-full h-full rounded-[inherit] overflow-hidden flex items-center justify-center">
        {backTheme === 'classic' ? (
          <img
            src={CARD_BACK_IMG}
            alt="Dos de carte"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover scale-[1.28] pointer-events-none"
          />
        ) : (
          <svg
            viewBox="0 0 80 120"
            className="w-full h-full pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <rect width="80" height="120" fill={theme.bgHex} />
            <rect x="5" y="5" width="70" height="110" rx="6" fill="none" stroke={theme.borderHex} strokeWidth="3.5" />
            <rect x="11" y="11" width="58" height="98" rx="4" fill="none" stroke={theme.borderHex} strokeWidth="1.2" opacity="0.5" />
            {backTheme === 'chili' && (
              <>
                <path d="M40 20 L62 60 L40 100 L18 60 Z" fill={theme.accentHex} opacity="0.88" />
                <path d="M40 34 C48 48 52 60 40 84 C28 60 32 48 40 34 Z" fill={theme.badgeHex} />
                <circle cx="40" cy="60" r="6" fill={theme.bgHex} />
              </>
            )}
            {backTheme === 'gold' && (
              <>
                <path d="M40 18 L64 60 L40 102 L16 60 Z" fill="none" stroke={theme.borderHex} strokeWidth="3" />
                <path d="M40 32 L54 60 L40 88 L26 60 Z" fill={theme.accentHex} opacity="0.85" />
                <circle cx="40" cy="60" r="9" fill={theme.badgeHex} />
                <circle cx="20" cy="22" r="3" fill={theme.badgeHex} opacity="0.7" />
                <circle cx="60" cy="22" r="3" fill={theme.badgeHex} opacity="0.7" />
                <circle cx="20" cy="98" r="3" fill={theme.badgeHex} opacity="0.7" />
                <circle cx="60" cy="98" r="3" fill={theme.badgeHex} opacity="0.7" />
              </>
            )}
            {backTheme === 'wave' && (
              <>
                <path d="M10 38 Q25 26 40 38 T70 38" fill="none" stroke={theme.borderHex} strokeWidth="2.5" opacity="0.75" />
                <path d="M10 60 Q25 48 40 60 T70 60" fill="none" stroke={theme.accentHex} strokeWidth="3.5" />
                <path d="M10 82 Q25 70 40 82 T70 82" fill="none" stroke={theme.borderHex} strokeWidth="2.5" opacity="0.75" />
                <circle cx="40" cy="60" r="10" fill={theme.bgHex} stroke={theme.badgeHex} strokeWidth="2.5" />
                <circle cx="40" cy="60" r="4" fill={theme.badgeHex} />
              </>
            )}
          </svg>
        )}
        {mystery && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <span className="font-display font-extrabold text-[#f5c419] text-2xl drop-shadow">?</span>
          </div>
        )}
      </div>
    </div>
  );
};

export const ChiliIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      d="M14.5 3.5c1.5-.8 3.2-.2 3.8 1.2-.9.2-1.8.8-2.2 1.8"
      fill="none"
      stroke="#22c55e"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M15.8 6.4c-2.6-.7-4.8.7-5.6 3.1-.8 2.6-1.2 5.4-3.7 7.8-1.4 1.3-2.9 2.1-3.2 2.9-.2.6.6 1 1.6.9 4.5-.3 8.8-2.8 11.4-6.9 1.7-2.6 2.1-6.9-.5-7.8Z"
      fill="#dc2626"
      stroke="#450a0a"
      strokeWidth="1.2"
    />
    <path
      d="M14.2 8.7c-.8 1.8-1.4 4.1-3.4 6.2"
      fill="none"
      stroke="#fca5a5"
      strokeWidth="1.3"
      strokeLinecap="round"
      opacity="0.7"
    />
  </svg>
);

export const MissionIconSvg: React.FC<{ id: MissionId; className?: string }> = ({ id, className = 'w-8 h-8' }) => {
  switch (id) {
    case 'escalade':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 6l11 13h-7v15h-8V19H9L20 6z" fill="#1c100c" stroke="#1c100c" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M20 11l6 7h-3v12h-6V18h-3l6-7z" fill="#ea580c" />
        </svg>
      );
    case 'mystery_card':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="9" y="5" width="22" height="30" rx="3" fill="#1c100c" />
          <text x="20" y="27" textAnchor="middle" fill="#fbf6ec" fontSize="20" fontWeight="800" fontFamily="sans-serif">?</text>
        </svg>
      );
    case 'draw_two':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="10" y="6" width="20" height="28" rx="3" fill="#1c100c" />
          <text x="20" y="26" textAnchor="middle" fill="#fbf6ec" fontSize="17" fontWeight="800" fontFamily="sans-serif">+2</text>
        </svg>
      );
    case 'extremities':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="5" y="13" width="9" height="19" rx="1.5" fill="#dc2626" stroke="#1c100c" strokeWidth="1.6" />
          <rect x="15.5" y="11" width="9" height="21" rx="1.5" fill="#228bc4" stroke="#1c100c" strokeWidth="1.6" />
          <rect x="26" y="13" width="9" height="19" rx="1.5" fill="#188a65" stroke="#1c100c" strokeWidth="1.6" />
          <path d="M9 10L6 6m0 0l4 0m-4 0l0 4M31 10l3-4m0 0l-4 0m4 0l0 4" stroke="#1c100c" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'gift_pili':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M20 5l7 8h-4v6h-6v-6h-4l7-8z" fill="#1c100c" />
          <path d="M27 21c-5-2-9 2-12 7-2 3-5 5-5 7 5 1 13-2 17-7 2-3 3-6 0-7z" fill="#dc2626" stroke="#1c100c" strokeWidth="1.6" />
        </svg>
      );
    case 'guardians':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M13 13l-2-6 5 4 4-6 4 6 5-4-2 6H13z" fill="#ea580c" stroke="#1c100c" strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="12" y="13" width="16" height="21" rx="3" fill="#dca01d" stroke="#1c100c" strokeWidth="2" />
          <circle cx="17" cy="20" r="1.8" fill="#1c100c" />
          <circle cx="23" cy="20" r="1.8" fill="#1c100c" />
          <rect x="18" y="24" width="4" height="10" rx="2" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.5" />
        </svg>
      );
    case 'simultaneous':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="15" y="4" width="10" height="11" rx="1.5" fill="#188a65" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="15" y="25" width="10" height="11" rx="1.5" fill="#dc2626" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="4" y="15" width="11" height="10" rx="1.5" fill="#dca01d" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="25" y="15" width="11" height="10" rx="1.5" fill="#228bc4" stroke="#1c100c" strokeWidth="1.5" />
        </svg>
      );
    case 'adjust_bet':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <text x="20" y="27" textAnchor="middle" fill="#1c100c" fontSize="22" fontWeight="900" fontFamily="sans-serif">±1</text>
        </svg>
      );
    case 'pass_one':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M9 14a11 11 0 0 1 20-5l2-3 1 8-8-1 2-2a7 7 0 0 0-13 3H9z" fill="#1c100c" />
          <path d="M31 26a11 11 0 0 1-20 5l-2 3-1-8 8 1-2 2a7 7 0 0 0 13-3h4z" fill="#1c100c" />
          <rect x="15" y="13" width="10" height="14" rx="1.5" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.6" />
          <text x="20" y="24" textAnchor="middle" fill="#1c100c" fontSize="11" fontWeight="800">1</text>
        </svg>
      );
    case 'pass_hand':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="12" fill="none" stroke="#1c100c" strokeWidth="3" strokeDasharray="13 6" />
          <rect x="16" y="4" width="8" height="10" rx="1" fill="#1c100c" />
          <rect x="16" y="26" width="8" height="10" rx="1" fill="#1c100c" />
          <rect x="4" y="16" width="10" height="8" rx="1" fill="#1c100c" />
          <rect x="26" y="16" width="10" height="8" rx="1" fill="#1c100c" />
        </svg>
      );
    case 'swap_pilis':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M7 13h20l-4-4m4 4l-4 4M33 27H13l4-4m-4 4l4 4" stroke="#1c100c" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx="11" cy="20" r="4" fill="#dc2626" stroke="#1c100c" strokeWidth="1.5" />
          <circle cx="29" cy="20" r="4" fill="#dc2626" stroke="#1c100c" strokeWidth="1.5" />
        </svg>
      );
    case 'visible_cards':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="7" y="7" width="9" height="15" rx="1.5" fill="#dc2626" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="15.5" y="5" width="9" height="17" rx="1.5" fill="#188a65" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="24" y="7" width="9" height="15" rx="1.5" fill="#228bc4" stroke="#1c100c" strokeWidth="1.5" />
          <path d="M6 29c4-6 24-6 28 0-4 6-24 6-28 0z" fill="#fbf6ec" stroke="#1c100c" strokeWidth="2" />
          <circle cx="20" cy="29" r="3.6" fill="#1c100c" />
        </svg>
      );
    case 'front_cards':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="12" y="15" width="16" height="21" rx="3" fill="#dca01d" stroke="#1c100c" strokeWidth="2" />
          <rect x="13" y="4" width="14" height="13" rx="2" fill="#dc2626" stroke="#1c100c" strokeWidth="1.8" />
          <text x="20" y="14" textAnchor="middle" fill="#fbf6ec" fontSize="10" fontWeight="900">2/3</text>
          <circle cx="17" cy="23" r="1.8" fill="#1c100c" />
          <circle cx="23" cy="23" r="1.8" fill="#1c100c" />
          <rect x="16" y="29" width="8" height="2.5" rx="1" fill="#1c100c" />
        </svg>
      );
    case 'double_pilis':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M29 10c-5-2-9 2-12 7-2 3-5 5-5 7 5 1 13-2 17-7 2-3 3-6 0-7z" fill="#dc2626" stroke="#1c100c" strokeWidth="1.5" opacity="0.55" />
          <text x="20" y="29" textAnchor="middle" fill="#1c100c" fontSize="22" fontWeight="900" fontFamily="sans-serif">×2</text>
        </svg>
      );
    case 'saboteurs':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="10" y="10" width="20" height="24" rx="3" fill="#ea580c" stroke="#1c100c" strokeWidth="2" />
          <path d="M10 14h20v-4H10z" fill="#1c100c" />
          <circle cx="16" cy="20" r="2.2" fill="#1c100c" />
          <circle cx="24" cy="20" r="2.8" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.5" />
          <path d="M14 27h12v3H14z" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.4" />
        </svg>
      );
    case 'base_pass_x':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="12" fill="none" stroke="#1c100c" strokeWidth="2.5" strokeDasharray="10 6" />
          <rect x="15" y="4" width="10" height="10" rx="1.5" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="15" y="26" width="10" height="10" rx="1.5" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.5" />
          <text x="20" y="12.5" textAnchor="middle" fill="#1c100c" fontSize="8" fontWeight="900">X</text>
          <text x="20" y="34.5" textAnchor="middle" fill="#1c100c" fontSize="8" fontWeight="900">X</text>
        </svg>
      );
    case 'base_pass_all':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="20" r="12" fill="none" stroke="#1c100c" strokeWidth="2.6" strokeDasharray="12 6" />
          <rect x="13" y="4" width="14" height="9" rx="1.5" fill="#188a65" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="13" y="27" width="14" height="9" rx="1.5" fill="#228bc4" stroke="#1c100c" strokeWidth="1.5" />
        </svg>
      );
    case 'base_forbid_bet':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <path d="M8 10h24a4 4 0 0 1 4 4v11a4 4 0 0 1-4 4H17l-7 5v-5H8a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="#fbf6ec" stroke="#1c100c" strokeWidth="2" />
          <circle cx="20" cy="19.5" r="7.5" fill="none" stroke="#dc2626" strokeWidth="2.8" />
          <path d="M15 24.5l10-10" stroke="#dc2626" strokeWidth="2.8" />
        </svg>
      );
    case 'base_front_card':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="12" y="15" width="16" height="21" rx="3" fill="#2c1d1a" stroke="#1c100c" strokeWidth="2" />
          <rect x="14" y="4" width="12" height="12" rx="2" fill="#188a65" stroke="#1c100c" strokeWidth="1.8" />
          <text x="20" y="13" textAnchor="middle" fill="#fbf6ec" fontSize="8.5" fontWeight="900">14</text>
          <circle cx="17" cy="23" r="1.8" fill="#fbf6ec" />
          <circle cx="23" cy="23" r="1.8" fill="#fbf6ec" />
        </svg>
      );
    case 'base_draw_one':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="10" y="6" width="20" height="28" rx="3" fill="#1c100c" />
          <text x="20" y="26" textAnchor="middle" fill="#fbf6ec" fontSize="17" fontWeight="800" fontFamily="sans-serif">+1</text>
        </svg>
      );
    case 'base_visible_all':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="7" width="9" height="14" rx="1.5" fill="#dca01d" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="15.5" y="5" width="9" height="16" rx="1.5" fill="#dc2626" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="25" y="7" width="9" height="14" rx="1.5" fill="#188a65" stroke="#1c100c" strokeWidth="1.5" />
          <path d="M6 29c4-6 24-6 28 0-4 6-24 6-28 0z" fill="#fbf6ec" stroke="#1c100c" strokeWidth="2" />
          <circle cx="20" cy="29" r="3.6" fill="#1c100c" />
        </svg>
      );
    case 'base_blind_bet':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="9" y="6" width="22" height="18" rx="2.5" fill="#2c1d1a" stroke="#1c100c" strokeWidth="1.8" />
          <circle cx="20" cy="15" r="5" fill="#fbf6ec" />
          <path d="M16 19l8-8" stroke="#dc2626" strokeWidth="2.5" />
          <path d="M11 27h18a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H16l-5 3v-3a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3z" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.6" />
        </svg>
      );
    case 'base_discard_pilis':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <circle cx="20" cy="12" r="7" fill="#188a65" stroke="#1c100c" strokeWidth="1.8" />
          <path d="M16.5 12l2.3 2.3 4.7-4.8" fill="none" stroke="#fbf6ec" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="13" y="22" width="14" height="14" rx="2" fill="#2c1d1a" stroke="#1c100c" strokeWidth="1.6" />
          <text x="20" y="33" textAnchor="middle" fill="#fca5a5" fontSize="11" fontWeight="900">−1</text>
        </svg>
      );
    case 'base_inverted_values':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="12" y="4" width="16" height="14" rx="2" fill="#228bc4" stroke="#1c100c" strokeWidth="1.6" />
          <text x="20" y="14.5" textAnchor="middle" fill="#fbf6ec" fontSize="10" fontWeight="900">1</text>
          <rect x="12" y="22" width="16" height="14" rx="2" fill="#dc2626" stroke="#1c100c" strokeWidth="1.6" />
          <text x="20" y="32.5" textAnchor="middle" fill="#fbf6ec" fontSize="9.5" fontWeight="900">55</text>
          <path d="M7 10v18m0 0l-2.5-3m2.5 3l2.5-3M33 30V12m0 0l-2.5 3m2.5-3l2.5 3" stroke="#1c100c" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'base_memory_3s':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="5" y="10" width="9" height="18" rx="1.5" fill="#dc2626" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="15.5" y="8" width="9" height="20" rx="1.5" fill="#dca01d" stroke="#1c100c" strokeWidth="1.5" />
          <rect x="26" y="10" width="9" height="18" rx="1.5" fill="#188a65" stroke="#1c100c" strokeWidth="1.5" />
          <circle cx="29" cy="29" r="8" fill="#fbf6ec" stroke="#dc2626" strokeWidth="2.2" />
          <text x="29" y="32.5" textAnchor="middle" fill="#dc2626" fontSize="9" fontWeight="900">3s</text>
        </svg>
      );
    case 'base_first_last_penalty':
      return (
        <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
          <rect x="6" y="5" width="28" height="16" rx="2.5" fill="#fbf6ec" stroke="#1c100c" strokeWidth="1.8" />
          <text x="20" y="16.5" textAnchor="middle" fill="#dc2626" fontSize="11" fontWeight="900">#1 · #N</text>
          <path d="M27 24c-5-2-9 2-12 7-2 2-4 4-4 5 5 1 13-2 17-7 2-3 2-5-1-5z" fill="#dc2626" stroke="#1c100c" strokeWidth="1.5" />
        </svg>
      );
  }
};

export const MissionCardView: React.FC<{
  mission: ActiveMission;
  compact?: boolean;
  onClick?: () => void;
}> = ({ mission, compact = false, onClick }) => {
  const def = MISSION_MAP[mission.id];
  const isExpert = Boolean(def.isExpert);
  const dirLabel = mission.direction
    ? mission.direction === 'left'
      ? '← Gauche'
      : 'Droite →'
    : null;
  const extraLabel =
    mission.id === 'base_forbid_bet' && mission.forbiddenBetValue !== undefined
      ? `Interdit : ${mission.forbiddenBetValue}`
      : mission.id === 'base_pass_x' && mission.passCount !== undefined
        ? `${mission.passCount} carte${mission.passCount > 1 ? 's' : ''}`
        : null;

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`flex items-center gap-2.5 text-[#1c100c] border-2 rounded-lg px-2.5 py-1 shadow-[0_3px_0_#1c100c] hover:brightness-105 transition-transform active:translate-y-px cursor-pointer whitespace-nowrap shrink-0 ${
          isExpert ? 'bg-[#fecaca] border-[#dc2626]' : 'bg-[#f5c419] border-[#1c100c]'
        }`}
      >
        <div
          className={`relative flex items-center justify-center w-7 h-7 rounded border border-[#1c100c]/30 shrink-0 ${
            isExpert ? 'bg-[#fee2e2]' : 'bg-[#fde047]'
          }`}
        >
          <MissionIconSvg id={mission.id} className="w-6 h-6" />
        </div>
        <span className="font-display font-bold text-sm leading-none">{def.name}</span>
        {dirLabel && (
          <span className="font-mono text-[11px] font-bold opacity-80">{dirLabel}</span>
        )}
        {extraLabel && (
          <span className="font-mono text-[11px] font-bold text-[#991b1b]">{extraLabel}</span>
        )}
        <span className="font-mono tabular-nums text-xs font-bold bg-[#1c100c] text-[#f5c419] rounded px-1.5 py-0.5 leading-none">
          {mission.cardsToDeal}
        </span>
      </button>
    );
  }

  return (
    <div
      className={`relative w-[228px] text-[#1c100c] border-[3px] rounded-2xl p-4 shadow-[0_12px_28px_rgba(0,0,0,0.55)] flex flex-col items-center text-center gap-3 ${
        isExpert ? 'bg-[#fef2f2] border-[#dc2626]' : 'bg-[#f5c419] border-[#1c100c]'
      }`}
    >
      {isExpert && (
        <span className="absolute -top-2.5 right-3 bg-[#dc2626] text-[#fbf6ec] text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border border-[#1c100c]">
          Experte
        </span>
      )}
      <div
        className={`w-24 h-24 rounded-xl border-2 border-[#1c100c]/20 flex items-center justify-center ${
          isExpert ? 'bg-[#fee2e2]' : 'bg-[#fde047]'
        }`}
      >
        <MissionIconSvg id={mission.id} className="w-20 h-20" />
      </div>
      <div className="space-y-1">
        <h3 className="font-display font-extrabold text-xl leading-tight">{def.name}</h3>
        {(dirLabel || extraLabel) && (
          <p className="font-mono text-xs font-bold text-[#991b1b]">
            {[dirLabel, extraLabel].filter(Boolean).join(' · ')}
          </p>
        )}
        <p className="text-xs leading-snug font-medium text-[#2c1d1a]/90">{def.description}</p>
      </div>
      {/* Bottom-left card count badge faithful to official Mission cards */}
      <div
        className={`absolute -bottom-3 -left-3 w-11 h-12 rounded-lg text-[#fbf6ec] border-2 border-[#fbf6ec] flex items-center justify-center shadow-lg font-display font-extrabold text-xl tabular-nums ${
          isExpert ? 'bg-[#dc2626]' : 'bg-[#1c100c]'
        }`}
        title="Nombre de cartes distribuées"
      >
        {mission.cardsToDeal}
      </div>
    </div>
  );
};
