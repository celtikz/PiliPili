export type CardColor = 'green' | 'amber' | 'blue' | 'brown' | 'joker';

export interface PlayingCard {
  id: string;
  value: number; // 1..55, or 0 for Joker before play
  isJoker: boolean;
  color: CardColor;
}

export type MissionPack = 'base' | 'extra_spicy';

export type MissionId =
  // Extra Spicy
  | 'escalade'
  | 'mystery_card'
  | 'draw_two'
  | 'extremities'
  | 'gift_pili'
  | 'guardians'
  | 'simultaneous'
  | 'adjust_bet'
  | 'pass_one'
  | 'pass_hand'
  | 'swap_pilis'
  | 'visible_cards'
  | 'front_cards'
  | 'double_pilis'
  | 'saboteurs'
  // Base Pili-Pili
  | 'base_pass_x'
  | 'base_pass_all'
  | 'base_forbid_bet'
  | 'base_front_card'
  | 'base_draw_one'
  | 'base_visible_all'
  | 'base_blind_bet'
  | 'base_discard_pilis'
  | 'base_inverted_values'
  | 'base_memory_3s'
  | 'base_first_last_penalty';

export type MissionTiming =
  | 'pre_bet'
  | 'post_bet'
  | 'play_rule'
  | 'post_trick'
  | 'end_round';

export interface MissionDefinition {
  id: MissionId;
  name: string;
  shortLabel: string;
  description: string;
  defaultCards: number;
  cardOptions?: number[];
  hasDirection?: boolean;
  timing: MissionTiming;
  badgeText: string;
  packs: MissionPack[];
  isExpert?: boolean;
}

export interface ActiveMission {
  id: MissionId;
  cardsToDeal: number;
  direction?: 'left' | 'right';
  forbiddenBetValue?: 0 | 1;
  passCount?: number;
}

export const ALL_MISSIONS: MissionDefinition[] = [
  // === EXTRA SPICY ===
  {
    id: 'escalade',
    name: 'Escalade',
    shortLabel: 'Strictement +',
    description:
      'À chaque pli, vous devez jouer une carte de valeur strictement supérieure au joueur précédent (si possible). Le Joker peut être joué à tout moment.',
    defaultCards: 5,
    timing: 'play_rule',
    badgeText: '↑',
    packs: ['extra_spicy'],
  },
  {
    id: 'mystery_card',
    name: 'Carte mystère',
    shortLabel: 'Dernier pli',
    description:
      'Après les paris, chacun place devant lui face cachée 1 carte de son choix. Elle sera jouée automatiquement lors du dernier pli.',
    defaultCards: 5,
    timing: 'post_bet',
    badgeText: '?',
    packs: ['extra_spicy'],
  },
  {
    id: 'draw_two',
    name: 'Pioche +2',
    shortLabel: '+2 cartes',
    description:
      'Après les paris, chaque joueur pioche 2 cartes supplémentaires au hasard et les ajoute à sa main.',
    defaultCards: 3,
    timing: 'post_bet',
    badgeText: '+2',
    packs: ['extra_spicy'],
  },
  {
    id: 'extremities',
    name: 'Extrémités',
    shortLabel: 'Gauche / Droite',
    description:
      'Main verrouillée sans tri. À chaque pli, vous devez toujours jouer la carte la plus à gauche ou la plus à droite de votre main.',
    defaultCards: 5,
    timing: 'play_rule',
    badgeText: '↔',
    packs: ['extra_spicy'],
  },
  {
    id: 'gift_pili',
    name: 'Cadeau Pili',
    shortLabel: 'Donner 1 Pili',
    description:
      'Après chaque pli, le joueur qui remporte le pli peut donner l’un de ses Pilis au joueur de son choix.',
    defaultCards: 5,
    timing: 'post_trick',
    badgeText: '↗',
    packs: ['extra_spicy'],
  },
  {
    id: 'guardians',
    name: 'Gardiens',
    shortLabel: 'Triche / Veille',
    description:
      'Les joueurs avec le moins de Pilis (ou le donneur si égalité) sont Gardiens. Les autres peuvent tenter discrètement de défausser 1 Pili ; si un Gardien les attrape, +1 Pili !',
    defaultCards: 5,
    timing: 'play_rule',
    badgeText: '!',
    packs: ['extra_spicy'],
  },
  {
    id: 'simultaneous',
    name: 'Simultané',
    shortLabel: 'En même temps',
    description:
      'À chaque pli, tous les joueurs posent leur carte face cachée en même temps. Elles sont révélées ensemble.',
    defaultCards: 5,
    timing: 'play_rule',
    badgeText: '×',
    packs: ['base', 'extra_spicy'],
  },
  {
    id: 'adjust_bet',
    name: 'Ajustement ±1',
    shortLabel: 'Modifier un pari',
    description:
      'Après les paris, le ou les joueurs avec le plus de Pilis (ou le donneur si égalité) peuvent modifier de +1 ou -1 le pari d’un joueur.',
    defaultCards: 5,
    timing: 'post_bet',
    badgeText: '±1',
    packs: ['extra_spicy'],
  },
  {
    id: 'pass_one',
    name: 'Passage 1 carte',
    shortLabel: 'Donner 1 carte',
    description:
      'Après les paris et après chaque pli, tous les joueurs donnent une carte de leur choix au voisin dans le sens de la flèche.',
    defaultCards: 5,
    hasDirection: true,
    timing: 'post_trick',
    badgeText: '1↺',
    packs: ['extra_spicy'],
  },
  {
    id: 'pass_hand',
    name: 'Échange de main',
    shortLabel: 'Tourner les mains',
    description:
      'Après chaque pli, tous les joueurs passent l’intégralité de leur main au voisin dans le sens de la flèche.',
    defaultCards: 5,
    hasDirection: true,
    timing: 'post_trick',
    badgeText: '⟳',
    packs: ['extra_spicy'],
  },
  {
    id: 'swap_pilis',
    name: 'Échange de Pilis',
    shortLabel: 'Dernier pli',
    description:
      'Le joueur qui remporte le dernier pli échange tous ses Pilis avec un autre joueur de son choix, avant la distribution des pénalités.',
    defaultCards: 5,
    timing: 'end_round',
    badgeText: '⇄',
    packs: ['extra_spicy'],
  },
  {
    id: 'visible_cards',
    name: 'Cartes visibles',
    shortLabel: 'Sauf meneur',
    description:
      'Après les paris, chaque joueur joue cartes face visible devant lui, sauf celui ou ceux qui ont le plus de Pilis.',
    defaultCards: 5,
    timing: 'play_rule',
    badgeText: '◎',
    packs: ['extra_spicy'],
  },
  {
    id: 'front_cards',
    name: 'Sur le front',
    shortLabel: '2 ou 3 cartes',
    description:
      'Avant les paris, vous voyez les cartes des autres mais pas les vôtres ! Après les paris, vous reprenez vos cartes normalement.',
    defaultCards: 2,
    cardOptions: [2, 3],
    timing: 'pre_bet',
    badgeText: '2?',
    packs: ['extra_spicy'],
  },
  {
    id: 'double_pilis',
    name: 'Pilis doublés',
    shortLabel: 'Pénalités ×2',
    description:
      'Tous les Pilis reçus durant cette manche sont doublés !',
    defaultCards: 4,
    timing: 'end_round',
    badgeText: '×2',
    packs: ['extra_spicy'],
  },
  {
    id: 'saboteurs',
    name: 'Saboteurs',
    shortLabel: 'Sans pari',
    description:
      'Les joueurs avec le plus de Pilis (ou le donneur si égalité) deviennent Saboteurs : pas de pari, +2 cartes et aucune pénalité en fin de manche.',
    defaultCards: 4,
    timing: 'pre_bet',
    badgeText: '☠',
    packs: ['extra_spicy'],
  },

  // === BASE PILI-PILI ===
  {
    id: 'base_pass_x',
    name: 'Passage X cartes',
    shortLabel: 'Après les paris',
    description:
      'Après les paris, chaque joueur donne 1 ou 2 cartes de son choix au voisin à sa gauche ou à sa droite (selon la flèche).',
    defaultCards: 5,
    hasDirection: true,
    timing: 'post_bet',
    badgeText: 'X↺',
    packs: ['base'],
  },
  {
    id: 'base_pass_all',
    name: 'Échange total',
    shortLabel: 'Toute la main',
    description:
      'Après les paris, chaque joueur donne l’intégralité de ses cartes à son voisin (selon le sens de la flèche).',
    defaultCards: 5,
    hasDirection: true,
    timing: 'post_bet',
    badgeText: '↻',
    packs: ['base'],
  },
  {
    id: 'base_forbid_bet',
    name: 'Pari interdit',
    shortLabel: '0 ou 1 interdit',
    description:
      'Interdiction d’annoncer un pari de 0 ou de 1 (selon le chiffre inscrit sur la mission).',
    defaultCards: 5,
    timing: 'pre_bet',
    badgeText: '⊘',
    packs: ['base'],
  },
  {
    id: 'base_front_card',
    name: 'Sur le front',
    shortLabel: 'Cartes cachées',
    description:
      'Avant les paris et sans regarder vos cartes, placez-les sur votre front : vous voyez celles des autres, puis reprenez les vôtres après votre pari.',
    defaultCards: 2,
    cardOptions: [2, 3],
    timing: 'pre_bet',
    badgeText: '14',
    packs: ['base'],
  },
  {
    id: 'base_draw_one',
    name: 'Pioche +1',
    shortLabel: '+1 carte',
    description:
      'Après les paris, chaque joueur pioche une carte au hasard et l’ajoute à son jeu.',
    defaultCards: 4,
    timing: 'post_bet',
    badgeText: '+1',
    packs: ['base'],
  },
  {
    id: 'base_visible_all',
    name: 'Jeu ouvert',
    shortLabel: 'Tous visibles',
    description:
      'Après les paris, chaque joueur place toutes ses cartes face visible devant lui.',
    defaultCards: 5,
    timing: 'play_rule',
    badgeText: '◉',
    packs: ['base'],
  },
  {
    id: 'base_blind_bet',
    name: 'Pari à l’aveugle',
    shortLabel: 'Sans voir sa main',
    description:
      'Chaque joueur annonce son pari avant d’avoir vu ses cartes !',
    defaultCards: 5,
    timing: 'pre_bet',
    badgeText: '🙈',
    packs: ['base'],
  },
  {
    id: 'base_discard_pilis',
    name: 'Défausse Pilis',
    shortLabel: 'Pari réussi −Pilis',
    description:
      'Pari réussi ? Le joueur défausse autant de Pilis que la valeur de son pari !',
    defaultCards: 5,
    timing: 'end_round',
    badgeText: '−P',
    packs: ['base'],
  },
  {
    id: 'base_inverted_values',
    name: 'Valeurs inversées',
    shortLabel: 'Experte · 1 > 55',
    description:
      'Toutes les valeurs sont inversées : le 55 devient le plus faible et le 1 (ou le Joker à 0) devient le plus fort !',
    defaultCards: 5,
    timing: 'play_rule',
    badgeText: '⇅',
    packs: ['base'],
    isExpert: true,
  },
  {
    id: 'base_memory_3s',
    name: 'Mémoire 3s',
    shortLabel: 'Experte · Chrono 3s',
    description:
      'Les joueurs ont seulement 3 secondes pour regarder leurs cartes avant de parier à l’aveugle !',
    defaultCards: 5,
    timing: 'pre_bet',
    badgeText: '3s',
    packs: ['base'],
    isExpert: true,
  },
  {
    id: 'base_first_last_penalty',
    name: '1er / Dernier pli',
    shortLabel: 'Experte · +1 Pili',
    description:
      'Les joueurs qui remportent le premier et/ou le dernier pli reçoivent 1 Pili en pénalité (cumulable).',
    defaultCards: 5,
    timing: 'end_round',
    badgeText: '#1',
    packs: ['base'],
    isExpert: true,
  },
];

export const BASE_MISSION_IDS: MissionId[] = ALL_MISSIONS.filter((m) => m.packs.includes('base')).map((m) => m.id);
export const EXTRA_SPICY_MISSION_IDS: MissionId[] = ALL_MISSIONS.filter((m) => m.packs.includes('extra_spicy')).map((m) => m.id);

export const MISSION_MAP: Record<MissionId, MissionDefinition> = ALL_MISSIONS.reduce(
  (acc, m) => {
    acc[m.id] = m;
    return acc;
  },
  {} as Record<MissionId, MissionDefinition>,
);

export type BotDifficulty = 'easy' | 'clever';

export type HatId =
  | 'none'
  | 'cap'
  | 'tophat'
  | 'ushanka'
  | 'cowboy'
  | 'beret'
  | 'crown'
  | 'beanie'
  | 'straw'
  | 'pirate'
  | 'viking'
  | 'wizard'
  | 'halo'
  | 'chef';

export interface HatOption {
  id: HatId;
  label: string;
}

export const HAT_OPTIONS: HatOption[] = [
  { id: 'none', label: 'Aucun' },
  { id: 'cap', label: 'Casquette' },
  { id: 'tophat', label: 'Haut-de-forme' },
  { id: 'ushanka', label: 'Chapka' },
  { id: 'cowboy', label: 'Cowboy' },
  { id: 'beret', label: 'Béret' },
  { id: 'crown', label: 'Couronne' },
  { id: 'beanie', label: 'Bonnet' },
  { id: 'straw', label: 'Chapeau paille' },
  { id: 'pirate', label: 'Tricorne' },
  { id: 'viking', label: 'Viking' },
  { id: 'wizard', label: 'Sorcier' },
  { id: 'halo', label: 'Auréole' },
  { id: 'chef', label: 'Toque chef' },
];

export interface AvatarColorOption {
  hex: string;
  label: string;
}

export const AVATAR_COLOR_OPTIONS: AvatarColorOption[] = [
  { hex: '#188a65', label: 'Émeraude' },
  { hex: '#dca01d', label: 'Mangue' },
  { hex: '#228bc4', label: 'Lagon' },
  { hex: '#dc2626', label: 'Pili' },
  { hex: '#ea580c', label: 'Volcan' },
  { hex: '#8b5cf6', label: 'Orchidée' },
  { hex: '#db2777', label: 'Hibiscus' },
  { hex: '#0d9488', label: 'Récif' },
  { hex: '#65a30d', label: 'Citron vert' },
  { hex: '#64748b', label: 'Ardoise' },
];

export type GameMode = 'classic' | 'missions_base' | 'missions' | 'missions_all';

export interface RoomSettings {
  mode: GameMode;
  targetPilis: number;
  enabledMissions: MissionId[];
}

export type GamePhase =
  | 'LOBBY'
  | 'MISSION_REVEAL'
  | 'BETTING'
  | 'MYSTERY_PICK'
  | 'ADJUST_BET'
  | 'PASS_ONE_CARD'
  | 'TRICK_PLAY'
  | 'TRICK_RESULT'
  | 'GIFT_PILI'
  | 'SWAP_PILIS'
  | 'ROUND_SUMMARY'
  | 'GAME_OVER';

export type PlayerRole = 'normal' | 'guardian' | 'saboteur';

export interface PlayedCard {
  playerId: string;
  card: PlayingCard;
  declaredValue: number; // 1..55 or 0..56 for Joker
  hidden?: boolean; // used during simultaneous phase
}

export interface RoundPlayerResult {
  playerId: string;
  name: string;
  role: PlayerRole;
  bet: number | null;
  tricksWon: number;
  penalty: number;
  totalPilisAfter: number;
  pilisBeforePenalty: number;
  swappedWithName?: string;
}

export interface RoundHistoryEntry {
  roundNumber: number;
  mission: ActiveMission | null;
  cardsDealt: number;
  results: RoundPlayerResult[];
}

export interface CheatEvent {
  id: string;
  cheaterId: string;
  cheaterName: string;
  expiresAt: number;
  resolved: boolean;
  caughtBy?: string;
  succeeded?: boolean;
}

export interface PlayerPublicView {
  id: string;
  name: string;
  avatarColor: string;
  hat: HatId;
  isHost: boolean;
  isBot: boolean;
  botDifficulty?: BotDifficulty;
  isConnected: boolean;
  pilis: number;
  bet: number | null;
  betAdjusted?: boolean;
  tricksWon: number;
  handCount: number;
  visibleHand?: PlayingCard[]; // for self, front_cards (others only), visible_cards (non-leaders)
  hasMysteryCard: boolean;
  mysteryCard?: PlayingCard; // only visible to self
  role: PlayerRole;
  hasPassedCard?: boolean;
  hasSubmittedSimultaneous?: boolean;
  hasAdjustedBet?: boolean;
  hasCheatedThisRound?: boolean;
  hasAcknowledgedMission?: boolean;
  isDealer: boolean;
  isTurn: boolean;
}

export interface GameLogEntry {
  id: string;
  timestamp: number;
  text: string;
  tone?: 'info' | 'warn' | 'accent' | 'danger' | 'success';
}

export interface RoomStateView {
  code: string;
  settings: RoomSettings;
  phase: GamePhase;
  roundNumber: number;
  dealerId: string | null;
  currentTurnPlayerId: string | null;
  activeMission: ActiveMission | null;
  cardsDealt: number;
  trickNumber: number;
  totalTricks: number;
  forbiddenBetForCurrentPlayer: number | null;
  forbiddenBetValues: number[];
  invertedValues: boolean;
  totalBetsPlaced: number;
  currentTrick: PlayedCard[];
  lastTrickWinnerId: string | null;
  lastTrickWinningValue: number | null;
  highestCardValueInTrick: number | null;
  playableCardIds: string[];
  myId: string;
  myHand: PlayingCard[];
  myHiddenInFrontMode: boolean;
  myHandHiddenReason: 'front' | 'blind' | 'memory' | null;
  memoryRevealEndsAt: number | null;
  pendingGiftPiliPlayerId: string | null;
  pendingSwapPilisPlayerId: string | null;
  pendingAdjustBetPlayerIds: string[];
  passReturnPhase: 'TRICK_PLAY' | 'ROUND_SUMMARY' | null;
  activeCheatEvent: CheatEvent | null;
  players: PlayerPublicView[];
  roundHistory: RoundHistoryEntry[];
  lastRoundResults: RoundPlayerResult[] | null;
  winnerIds: string[];
  logs: GameLogEntry[];
  deckRemaining: number;
  pilisBankRemaining: number;
  phaseEndsAt: number | null;
}

export type ClientMessage =
  | { type: 'room:create'; name: string; sessionToken: string }
  | { type: 'room:join'; code: string; name: string; sessionToken: string }
  | { type: 'room:rejoin'; code: string; sessionToken: string }
  | { type: 'room:leave' }
  | { type: 'room:updateSettings'; settings: Partial<RoomSettings> }
  | { type: 'room:updateHat'; hat: HatId }
  | { type: 'room:updateColor'; color: string }
  | { type: 'room:addBot'; difficulty: BotDifficulty }
  | { type: 'room:removePlayer'; playerId: string }
  | { type: 'room:startGame' }
  | { type: 'game:continueFromMission' }
  | { type: 'game:placeBet'; bet: number }
  | { type: 'game:pickMysteryCard'; cardId: string }
  | { type: 'game:adjustBet'; targetPlayerId: string; delta: -1 | 0 | 1 }
  | { type: 'game:passOneCard'; cardId: string }
  | { type: 'game:playCard'; cardId: string; jokerValue?: number }
  | { type: 'game:giftPili'; targetPlayerId: string | null }
  | { type: 'game:swapPilis'; targetPlayerId: string }
  | { type: 'game:cheatAttempt' }
  | { type: 'game:cheatAccuse'; cheaterId: string }
  | { type: 'game:nextRound' }
  | { type: 'game:rematch' }
  | { type: 'game:backToLobby' }
  | { type: 'ping' };

export type ServerMessage =
  | { type: 'room:state'; state: RoomStateView }
  | { type: 'room:error'; message: string }
  | { type: 'room:left' }
  | { type: 'pong' };
