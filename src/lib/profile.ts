import { HAT_OPTIONS, type HatId, type RoomStateView } from '../../shared/types';

export type FeltThemeId = 'emerald' | 'crimson' | 'ocean' | 'obsidian' | 'amethyst';
export type CardBackId = 'classic' | 'chili' | 'gold' | 'wave';

export interface PlayerStats {
  gamesPlayed: number;
  wins: number;
  perfectBets: number;
  jokerWins: number;
  currentStreak: number;
  bestStreak: number;
}

export interface PlayerProfile {
  stats: PlayerStats;
  feltTheme: FeltThemeId;
  cardBack: CardBackId;
}

export interface FeltThemeDef {
  id: FeltThemeId;
  label: string;
  centerHex: string;
  midHex: string;
  edgeHex: string;
  ringHex: string;
  pedestalHex: number;
  unlockHint?: string;
  isUnlocked: (stats: PlayerStats) => boolean;
}

export interface CardBackThemeDef {
  id: CardBackId;
  label: string;
  bgHex: string;
  borderHex: string;
  accentHex: string;
  badgeHex: string;
  unlockHint?: string;
  isUnlocked: (stats: PlayerStats) => boolean;
}

export interface HatUnlockRule {
  unlockHint: string;
  isUnlocked: (stats: PlayerStats) => boolean;
}

export const FELT_THEMES: FeltThemeDef[] = [
  {
    id: 'emerald',
    label: 'Émeraude',
    centerHex: '#216648',
    midHex: '#13422c',
    edgeHex: '#0b2619',
    ringHex: 'rgba(220, 174, 78, 0.36)',
    pedestalHex: 0x164a32,
    isUnlocked: () => true,
  },
  {
    id: 'crimson',
    label: 'Velours Pili',
    centerHex: '#6f1d22',
    midHex: '#461015',
    edgeHex: '#25080b',
    ringHex: 'rgba(245, 196, 25, 0.38)',
    pedestalHex: 0x4c1318,
    isUnlocked: () => true,
  },
  {
    id: 'ocean',
    label: 'Lagon sombre',
    centerHex: '#18546e',
    midHex: '#0e3345',
    edgeHex: '#071b26',
    ringHex: 'rgba(186, 230, 253, 0.34)',
    pedestalHex: 0x10384b,
    isUnlocked: () => true,
  },
  {
    id: 'obsidian',
    label: 'Obsidienne',
    centerHex: '#2d2b30',
    midHex: '#1b1a1e',
    edgeHex: '#0d0c0f',
    ringHex: 'rgba(245, 196, 25, 0.42)',
    pedestalHex: 0x1f1e22,
    unlockHint: '3 parties jouées',
    isUnlocked: (s) => s.gamesPlayed >= 3,
  },
  {
    id: 'amethyst',
    label: 'Améthyste',
    centerHex: '#4f2769',
    midHex: '#311743',
    edgeHex: '#180a22',
    ringHex: 'rgba(245, 208, 254, 0.36)',
    pedestalHex: 0x351a48,
    unlockHint: '5 paris parfaits',
    isUnlocked: (s) => s.perfectBets >= 5,
  },
];

export const FELT_THEME_MAP: Record<FeltThemeId, FeltThemeDef> = FELT_THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<FeltThemeId, FeltThemeDef>,
);

export const CARD_BACK_THEMES: CardBackThemeDef[] = [
  {
    id: 'classic',
    label: 'Classique',
    bgHex: '#1b110d',
    borderHex: '#c89b4b',
    accentHex: '#dc2626',
    badgeHex: '#f5c419',
    isUnlocked: () => true,
  },
  {
    id: 'chili',
    label: 'Flamme Pili',
    bgHex: '#3a0e0e',
    borderHex: '#f97316',
    accentHex: '#dc2626',
    badgeHex: '#fde047',
    unlockHint: '1 partie jouée',
    isUnlocked: (s) => s.gamesPlayed >= 1,
  },
  {
    id: 'gold',
    label: 'Or Royal',
    bgHex: '#251a08',
    borderHex: '#f5c419',
    accentHex: '#d97706',
    badgeHex: '#fef08a',
    unlockHint: '1 victoire',
    isUnlocked: (s) => s.wins >= 1,
  },
  {
    id: 'wave',
    label: 'Vague Tiki',
    bgHex: '#0b2533',
    borderHex: '#38bdf8',
    accentHex: '#0d9488',
    badgeHex: '#bae6fd',
    unlockHint: '3 paris parfaits',
    isUnlocked: (s) => s.perfectBets >= 3,
  },
];

export const CARD_BACK_MAP: Record<CardBackId, CardBackThemeDef> = CARD_BACK_THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<CardBackId, CardBackThemeDef>,
);

export const HAT_UNLOCK_RULES: Partial<Record<HatId, HatUnlockRule>> = {
  halo: {
    unlockHint: '1 victoire',
    isUnlocked: (s) => s.wins >= 1,
  },
  chef: {
    unlockHint: '3 paris parfaits',
    isUnlocked: (s) => s.perfectBets >= 3,
  },
};

export function isHatUnlocked(hat: HatId, stats: PlayerStats): boolean {
  const rule = HAT_UNLOCK_RULES[hat];
  return rule ? rule.isUnlocked(stats) : true;
}

const STORAGE_KEY = 'pilipili_profile_v1';

const DEFAULT_STATS: PlayerStats = {
  gamesPlayed: 0,
  wins: 0,
  perfectBets: 0,
  jokerWins: 0,
  currentStreak: 0,
  bestStreak: 0,
};

export function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { stats: { ...DEFAULT_STATS }, feltTheme: 'emerald', cardBack: 'classic' };
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const stats: PlayerStats = {
      gamesPlayed: Math.max(0, Number(parsed.stats?.gamesPlayed) || 0),
      wins: Math.max(0, Number(parsed.stats?.wins) || 0),
      perfectBets: Math.max(0, Number(parsed.stats?.perfectBets) || 0),
      jokerWins: Math.max(0, Number(parsed.stats?.jokerWins) || 0),
      currentStreak: Math.max(0, Number(parsed.stats?.currentStreak) || 0),
      bestStreak: Math.max(0, Number(parsed.stats?.bestStreak) || 0),
    };
    const feltTheme =
      parsed.feltTheme && FELT_THEME_MAP[parsed.feltTheme]?.isUnlocked(stats)
        ? parsed.feltTheme
        : 'emerald';
    const cardBack =
      parsed.cardBack && CARD_BACK_MAP[parsed.cardBack]?.isUnlocked(stats)
        ? parsed.cardBack
        : 'classic';
    return { stats, feltTheme, cardBack };
  } catch {
    return { stats: { ...DEFAULT_STATS }, feltTheme: 'emerald', cardBack: 'classic' };
  }
}

export function saveProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function getUnlockedLabels(stats: PlayerStats): Map<string, string> {
  const map = new Map<string, string>();
  for (const h of HAT_OPTIONS) {
    if (HAT_UNLOCK_RULES[h.id]?.isUnlocked(stats)) {
      map.set(`hat:${h.id}`, `Chapeau « ${h.label} »`);
    }
  }
  for (const f of FELT_THEMES) {
    if (f.unlockHint && f.isUnlocked(stats)) {
      map.set(`felt:${f.id}`, `Tapis « ${f.label} »`);
    }
  }
  for (const c of CARD_BACK_THEMES) {
    if (c.unlockHint && c.isUnlocked(stats)) {
      map.set(`card:${c.id}`, `Dos de cartes « ${c.label} »`);
    }
  }
  return map;
}

export function getNewlyUnlockedItems(prevStats: PlayerStats, nextStats: PlayerStats): string[] {
  const before = getUnlockedLabels(prevStats);
  const after = getUnlockedLabels(nextStats);
  const unlocked: string[] = [];
  for (const [key, label] of after.entries()) {
    if (!before.has(key)) unlocked.push(label);
  }
  return unlocked;
}

export function formatPodiumForDiscord(state: RoomStateView): string {
  const sorted = [...state.players].sort((a, b) => a.pilis - b.pilis);
  const modeLabel =
    state.settings.mode === 'classic'
      ? 'Classique'
      : state.settings.mode === 'missions_base'
        ? 'Missions de Base'
        : state.settings.mode === 'missions'
          ? 'Extra Spicy'
          : 'Tout mélangé';

  const medals = ['🥇', '🥈', '🥉'];
  const lines = [
    `🌶️ **Pili-Pili** — ${modeLabel} (${state.roundNumber} manche${state.roundNumber > 1 ? 's' : ''})`,
    '',
    ...sorted.map((p, idx) => {
      const rank = medals[idx] ?? `**#${idx + 1}**`;
      const isWin = state.winnerIds.includes(p.id);
      const crown = isWin ? ' 👑' : '';
      return `${rank} **${p.name}**${crown} — ${p.pilis} Pili${p.pilis > 1 ? 's' : ''}`;
    }),
  ];
  return lines.join('\n');
}
