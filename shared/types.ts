export type CardColor = 'green' | 'amber' | 'blue' | 'brown' | 'joker';

export interface PlayingCard {
  id: string;
  value: number; // 1..55, or 0 for Joker before play
  isJoker: boolean;
  color: CardColor;
}

export type MissionId =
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
  | 'saboteurs';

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
}

export interface ActiveMission {
  id: MissionId;
  cardsToDeal: number;
  direction?: 'left' | 'right';
}

export const ALL_MISSIONS: MissionDefinition[] = [
  {
    id: 'escalade',
    name: 'Escalade',
    shortLabel: 'Strictement +',
    description:
      'À chaque pli, vous devez jouer une carte de valeur strictement supérieure au joueur précédent (si possible). Le Joker peut être joué à tout moment.',
    defaultCards: 5,
    timing: 'play_rule',
    badgeText: '↑',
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
  },
  {
    id: 'visible_cards',
    name: 'Cartes visibles',
    shortLabel: 'Jeu ouvert',
    description:
      'Après les paris, chaque joueur joue cartes face visible devant lui, sauf celui ou ceux qui ont le plus de Pilis.',
    defaultCards: 5,
    timing: 'play_rule',
    badgeText: '◎',
  },
  {
    id: 'front_cards',
    name: 'Sur le front',
    shortLabel: 'Cartes cachées',
    description:
      'Avant les paris, vous voyez les cartes des autres mais pas les vôtres ! Après les paris, vous reprenez vos cartes normalement.',
    defaultCards: 2,
    cardOptions: [2, 3],
    timing: 'pre_bet',
    badgeText: '2?',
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
  },
];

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
  | 'straw';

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

export type GameMode = 'classic' | 'missions';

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
  totalBetsPlaced: number;
  currentTrick: PlayedCard[];
  lastTrickWinnerId: string | null;
  lastTrickWinningValue: number | null;
  highestCardValueInTrick: number | null;
  playableCardIds: string[];
  myId: string;
  myHand: PlayingCard[];
  myHiddenInFrontMode: boolean;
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
