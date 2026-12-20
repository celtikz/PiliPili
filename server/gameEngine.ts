import crypto from 'crypto';
import {
  ALL_MISSIONS,
  AVATAR_COLOR_OPTIONS,
  BASE_MISSION_IDS,
  EXTRA_SPICY_MISSION_IDS,
  HAT_OPTIONS,
  MISSION_MAP,
  type ActiveMission,
  type BotDifficulty,
  type CardColor,
  type CheatEvent,
  type GameLogEntry,
  type GameMode,
  type GamePhase,
  type HatId,
  type MissionId,
  type PlayedCard,
  type PlayerPublicView,
  type PlayerRole,
  type PlayingCard,
  type RoomSettings,
  type RoomStateView,
  type RoundHistoryEntry,
  type RoundPlayerResult,
} from '../shared/types.js';
import {
  chooseBotAdjustBet,
  chooseBotBet,
  chooseBotGiftPiliTarget,
  chooseBotMysteryCard,
  chooseBotPassCard,
  chooseBotPlay,
  chooseBotSwapPilisTarget,
} from './botAI.js';

const AVATAR_COLORS = AVATAR_COLOR_OPTIONS.map((c) => c.hex);

const BOT_NAMES = [
  'Koa',
  'Tahi',
  'Moana',
  'Lani',
  'Maka',
  'Nalu',
  'Hina',
  'Riko',
];

const DEFAULT_ENABLED_MISSIONS: MissionId[] = [...EXTRA_SPICY_MISSION_IDS];

interface ServerPlayer {
  id: string;
  sessionToken: string;
  name: string;
  avatarColor: string;
  hat: HatId;
  isHost: boolean;
  isBot: boolean;
  botDifficulty?: BotDifficulty;
  isConnected: boolean;
  pilis: number;
  bet: number | null;
  betAdjusted: boolean;
  tricksWon: number;
  hand: PlayingCard[];
  mysteryCard: PlayingCard | null;
  role: PlayerRole;
  hasPassedCard: boolean;
  pendingPassCardId: string | null;
  hasAdjustedBet: boolean;
  hasCheatedThisRound: boolean;
  hasAcknowledgedMission: boolean;
}

interface ServerRoom {
  code: string;
  settings: RoomSettings;
  phase: GamePhase;
  roundNumber: number;
  dealerIndex: number;
  turnOrder: string[];
  turnPointer: number;
  activeMission: ActiveMission | null;
  cardsDealt: number;
  trickNumber: number;
  totalTricks: number;
  deck: PlayingCard[];
  currentTrick: PlayedCard[];
  firstTrickWinnerId: string | null;
  lastTrickWinnerId: string | null;
  lastTrickWinningValue: number | null;
  pendingGiftPiliPlayerId: string | null;
  pendingSwapPilisPlayerId: string | null;
  pendingAdjustBetPlayerIds: string[];
  pendingPassRemaining: number;
  passReturnPhase: 'TRICK_PLAY' | 'ROUND_SUMMARY' | null;
  memoryRevealEndsAt: number | null;
  activeCheatEvent: CheatEvent | null;
  players: ServerPlayer[];
  roundHistory: RoundHistoryEntry[];
  lastRoundResults: RoundPlayerResult[] | null;
  winnerIds: string[];
  logs: GameLogEntry[];
  pilisBankRemaining: number;
  phaseEndsAt: number | null;
  timers: ReturnType<typeof setTimeout>[];
  createdAt: number;
  lastActivityAt: number;
}

function getCardColor(value: number): CardColor {
  if (value >= 1 && value <= 14) return 'green';
  if (value >= 15 && value <= 28) return 'blue';
  if (value >= 29 && value <= 42) return 'amber';
  return 'brown';
}

function createShuffledDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (let i = 1; i <= 55; i++) {
    deck.push({
      id: `c-${i}`,
      value: i,
      isJoker: false,
      color: getCardColor(i),
    });
  }
  deck.push({
    id: 'c-joker',
    value: 0,
    isJoker: true,
    color: 'joker',
  });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function generateRoomCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

function shortId(): string {
  return crypto.randomBytes(6).toString('hex');
}

const CLEANUP_INTERVAL_MS = 10 * 60 * 1000; // every 10 minutes
const DISCONNECTED_ROOM_TTL_MS = 30 * 60 * 1000; // 30 minutes with no connected humans
const MAX_ROOM_IDLE_MS = 4 * 60 * 60 * 1000; // 4 hours absolute idle cap

export class PiliPiliEngine {
  private rooms = new Map<string, ServerRoom>();
  private onBroadcast: (roomCode: string) => void;
  private cleanupTimer: ReturnType<typeof setInterval>;

  constructor(onBroadcast: (roomCode: string) => void) {
    this.onBroadcast = (roomCode: string) => {
      const room = this.rooms.get(roomCode);
      if (room) {
        room.lastActivityAt = Date.now();
      }
      onBroadcast(roomCode);
    };
    this.cleanupTimer = setInterval(() => {
      this.cleanupInactiveRooms();
    }, CLEANUP_INTERVAL_MS);
    this.cleanupTimer.unref?.();
  }

  public cleanupInactiveRooms(now = Date.now()): number {
    let removed = 0;
    for (const [code, room] of this.rooms.entries()) {
      const idleMs = now - room.lastActivityAt;
      const hasConnectedHuman = room.players.some((p) => !p.isBot && p.isConnected);
      const expired =
        idleMs >= MAX_ROOM_IDLE_MS ||
        (!hasConnectedHuman && idleMs >= DISCONNECTED_ROOM_TTL_MS);
      if (expired) {
        this.clearTimers(room);
        this.rooms.delete(code);
        removed += 1;
      }
    }
    return removed;
  }

  public dispose() {
    clearInterval(this.cleanupTimer);
    for (const room of this.rooms.values()) {
      this.clearTimers(room);
    }
    this.rooms.clear();
  }

  private clearTimers(room: ServerRoom) {
    for (const t of room.timers) {
      clearTimeout(t);
    }
    room.timers = [];
  }

  private schedule(room: ServerRoom, ms: number, fn: () => void) {
    const t = setTimeout(() => {
      const idx = room.timers.indexOf(t);
      if (idx !== -1) room.timers.splice(idx, 1);
      fn();
    }, ms);
    room.timers.push(t);
  }

  private addLog(room: ServerRoom, text: string, tone: GameLogEntry['tone'] = 'info') {
    room.logs.push({
      id: shortId(),
      timestamp: Date.now(),
      text,
      tone,
    });
    if (room.logs.length > 40) {
      room.logs.splice(0, room.logs.length - 40);
    }
  }

  private sanitizeName(raw: string): string {
    const trimmed = raw.trim().replace(/\s+/g, ' ');
    return (trimmed || 'Joueur').slice(0, 18);
  }

  public getRoom(code: string): ServerRoom | undefined {
    return this.rooms.get(code.toUpperCase());
  }

  public createRoom(name: string, sessionToken: string): { room: ServerRoom; playerId: string } {
    let code = generateRoomCode();
    while (this.rooms.has(code)) {
      code = generateRoomCode();
    }
    const playerId = shortId();
    const player: ServerPlayer = {
      id: playerId,
      sessionToken,
      name: this.sanitizeName(name),
      avatarColor: AVATAR_COLORS[0],
      hat: 'none',
      isHost: true,
      isBot: false,
      isConnected: true,
      pilis: 0,
      bet: null,
      betAdjusted: false,
      tricksWon: 0,
      hand: [],
      mysteryCard: null,
      role: 'normal',
      hasPassedCard: false,
      pendingPassCardId: null,
      hasAdjustedBet: false,
      hasCheatedThisRound: false,
      hasAcknowledgedMission: false,
    };

    const room: ServerRoom = {
      code,
      settings: {
        mode: 'missions',
        targetPilis: 7,
        enabledMissions: [...DEFAULT_ENABLED_MISSIONS],
      },
      phase: 'LOBBY',
      roundNumber: 0,
      dealerIndex: 0,
      turnOrder: [],
      turnPointer: 0,
      activeMission: null,
      cardsDealt: 5,
      trickNumber: 0,
      totalTricks: 5,
      deck: [],
      currentTrick: [],
      firstTrickWinnerId: null,
      lastTrickWinnerId: null,
      lastTrickWinningValue: null,
      pendingGiftPiliPlayerId: null,
      pendingSwapPilisPlayerId: null,
      pendingAdjustBetPlayerIds: [],
      pendingPassRemaining: 0,
      passReturnPhase: null,
      memoryRevealEndsAt: null,
      activeCheatEvent: null,
      players: [player],
      roundHistory: [],
      lastRoundResults: null,
      winnerIds: [],
      logs: [],
      pilisBankRemaining: 23,
      phaseEndsAt: null,
      timers: [],
      createdAt: Date.now(),
      lastActivityAt: Date.now(),
    };

    this.addLog(room, `${player.name} a ouvert la table ${code}.`, 'accent');
    this.rooms.set(code, room);
    return { room, playerId };
  }

  public joinRoom(code: string, name: string, sessionToken: string): { room: ServerRoom; playerId: string } {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) {
      throw new Error('Salle introuvable. Vérifiez le code.');
    }

    // Check reconnection first
    const existing = room.players.find((p) => p.sessionToken === sessionToken && !p.isBot);
    if (existing) {
      existing.isConnected = true;
      existing.name = this.sanitizeName(name) || existing.name;
      this.addLog(room, `${existing.name} est de retour à la table.`, 'info');
      this.onBroadcast(room.code);
      return { room, playerId: existing.id };
    }

    if (room.phase !== 'LOBBY') {
      throw new Error('La partie est déjà en cours dans cette salle.');
    }
    if (room.players.length >= 8) {
      throw new Error('La table est complète (8 joueurs maximum).');
    }

    const usedColors = new Set(room.players.map((p) => p.avatarColor));
    const color = AVATAR_COLORS.find((c) => !usedColors.has(c)) ?? AVATAR_COLORS[room.players.length % AVATAR_COLORS.length];

    const playerId = shortId();
    const player: ServerPlayer = {
      id: playerId,
      sessionToken,
      name: this.sanitizeName(name),
      avatarColor: color,
      hat: 'none',
      isHost: false,
      isBot: false,
      isConnected: true,
      pilis: 0,
      bet: null,
      betAdjusted: false,
      tricksWon: 0,
      hand: [],
      mysteryCard: null,
      role: 'normal',
      hasPassedCard: false,
      pendingPassCardId: null,
      hasAdjustedBet: false,
      hasCheatedThisRound: false,
      hasAcknowledgedMission: false,
    };

    room.players.push(player);
    this.addLog(room, `${player.name} a rejoint la table.`, 'success');
    this.onBroadcast(room.code);
    return { room, playerId };
  }

  public rejoinRoom(code: string, sessionToken: string): { room: ServerRoom; playerId: string } {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) {
      throw new Error('Salle expirée ou introuvable.');
    }
    const existing = room.players.find((p) => p.sessionToken === sessionToken && !p.isBot);
    if (!existing) {
      throw new Error('Session introuvable dans cette salle.');
    }
    existing.isConnected = true;
    this.onBroadcast(room.code);
    return { room, playerId: existing.id };
  }

  public disconnectPlayer(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;
    player.isConnected = false;
    if (room.phase === 'MISSION_REVEAL') {
      this.checkAllAcknowledgedMission(room);
      return;
    }
    this.onBroadcast(room.code);
  }

  public leaveRoom(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    const idx = room.players.findIndex((p) => p.id === playerId);
    if (idx === -1) return;
    const [removed] = room.players.splice(idx, 1);

    if (room.phase === 'LOBBY') {
      if (removed.isHost) {
        const nextHuman = room.players.find((p) => !p.isBot);
        if (nextHuman) nextHuman.isHost = true;
      }
      this.addLog(room, `${removed.name} a quitté le lobby.`, 'info');
      const hasHuman = room.players.some((p) => !p.isBot);
      if (!hasHuman) {
        this.clearTimers(room);
        this.rooms.delete(code);
        return;
      }
      this.onBroadcast(room.code);
      return;
    }

    // If leaving mid-game, convert slot into a clever bot so the table keeps flowing
    const botReplacement: ServerPlayer = {
      ...removed,
      isBot: true,
      botDifficulty: 'clever',
      isConnected: true,
      isHost: false,
      name: `${removed.name} (Bot)`,
    };
    room.players.splice(idx, 0, botReplacement);
    if (removed.isHost) {
      const nextHuman = room.players.find((p) => !p.isBot);
      if (nextHuman) nextHuman.isHost = true;
    }
    const hasHuman = room.players.some((p) => !p.isBot);
    if (!hasHuman) {
      this.clearTimers(room);
      this.rooms.delete(code);
      return;
    }
    this.addLog(room, `${removed.name} est remplacé par un bot pour finir la partie.`, 'warn');
    if (room.phase === 'MISSION_REVEAL') {
      this.checkAllAcknowledgedMission(room);
      return;
    }
    this.onBroadcast(room.code);
    this.scheduleBotIfNeeded(room);
  }

  public updateSettings(code: string, playerId: string, partial: Partial<RoomSettings>) {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player?.isHost) throw new Error('Seul l’hôte peut modifier les réglages.');
    if (room.phase !== 'LOBBY') throw new Error('Impossible de modifier pendant la partie.');

    const validModes: GameMode[] = ['classic', 'missions_base', 'missions', 'missions_all'];
    if (partial.mode && validModes.includes(partial.mode)) {
      const modeChanged = room.settings.mode !== partial.mode;
      room.settings.mode = partial.mode;
      if (modeChanged && !Array.isArray(partial.enabledMissions)) {
        if (partial.mode === 'missions_base') {
          room.settings.enabledMissions = [...BASE_MISSION_IDS];
        } else if (partial.mode === 'missions') {
          room.settings.enabledMissions = [...EXTRA_SPICY_MISSION_IDS];
        } else if (partial.mode === 'missions_all') {
          room.settings.enabledMissions = ALL_MISSIONS.map((m) => m.id);
        }
      }
    }
    if (typeof partial.targetPilis === 'number' && partial.targetPilis >= 3 && partial.targetPilis <= 15) {
      room.settings.targetPilis = Math.round(partial.targetPilis);
    }
    if (Array.isArray(partial.enabledMissions)) {
      const valid = partial.enabledMissions.filter((id): id is MissionId => id in MISSION_MAP);
      if (valid.length > 0) {
        room.settings.enabledMissions = [...new Set(valid)];
      } else {
        room.settings.enabledMissions =
          room.settings.mode === 'missions_base'
            ? [...BASE_MISSION_IDS]
            : room.settings.mode === 'missions_all'
              ? ALL_MISSIONS.map((m) => m.id)
              : [...EXTRA_SPICY_MISSION_IDS];
      }
    }
    this.onBroadcast(room.code);
  }

  public addBot(code: string, playerId: string, difficulty: BotDifficulty) {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player?.isHost) throw new Error('Seul l’hôte peut ajouter des bots.');
    if (room.phase !== 'LOBBY') throw new Error('Impossible d’ajouter un bot pendant la partie.');
    if (room.players.length >= 8) throw new Error('La table est complète (8 joueurs max).');

    const usedNames = new Set(room.players.map((p) => p.name));
    const baseName = BOT_NAMES.find((n) => !usedNames.has(n)) ?? `Tiki ${room.players.length}`;
    const usedColors = new Set(room.players.map((p) => p.avatarColor));
    const color = AVATAR_COLORS.find((c) => !usedColors.has(c)) ?? AVATAR_COLORS[room.players.length % AVATAR_COLORS.length];

    const botHatPool = HAT_OPTIONS.filter((h) => h.id !== 'none');
    const usedHats = new Set(room.players.map((p) => p.hat));
    const botHat =
      botHatPool.find((h) => !usedHats.has(h.id))?.id ??
      botHatPool[Math.floor(Math.random() * botHatPool.length)].id;

    const bot: ServerPlayer = {
      id: shortId(),
      sessionToken: `bot-${shortId()}`,
      name: baseName,
      avatarColor: color,
      hat: botHat,
      isHost: false,
      isBot: true,
      botDifficulty: difficulty,
      isConnected: true,
      pilis: 0,
      bet: null,
      betAdjusted: false,
      tricksWon: 0,
      hand: [],
      mysteryCard: null,
      role: 'normal',
      hasPassedCard: false,
      pendingPassCardId: null,
      hasAdjustedBet: false,
      hasCheatedThisRound: false,
      hasAcknowledgedMission: true,
    };
    room.players.push(bot);
    this.addLog(room, `Bot ${bot.name} (${difficulty === 'clever' ? 'rusé' : 'tranquille'}) ajouté.`, 'info');
    this.onBroadcast(room.code);
  }

  public updateHat(code: string, playerId: string, hat: HatId) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'LOBBY') return;
    const valid = HAT_OPTIONS.some((h) => h.id === hat);
    if (!valid) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;
    player.hat = hat;
    this.onBroadcast(room.code);
  }

  public updateColor(code: string, playerId: string, color: string) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'LOBBY') return;
    const valid = AVATAR_COLORS.includes(color);
    if (!valid) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;
    player.avatarColor = color;
    this.onBroadcast(room.code);
  }

  public removePlayer(code: string, requesterId: string, targetId: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    const requester = room.players.find((p) => p.id === requesterId);
    if (!requester?.isHost) throw new Error('Seul l’hôte peut retirer un joueur.');
    if (room.phase !== 'LOBBY') return;
    if (requesterId === targetId) return;
    const idx = room.players.findIndex((p) => p.id === targetId);
    if (idx === -1) return;
    const [removed] = room.players.splice(idx, 1);
    this.addLog(room, `${removed.name} retiré du lobby.`, 'info');
    this.onBroadcast(room.code);
  }

  public startGame(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player?.isHost) throw new Error('Seul l’hôte peut lancer la partie.');
    if (room.players.length < 2) throw new Error('Il faut au moins 2 joueurs (ou bots) pour commencer.');

    room.roundNumber = 0;
    room.dealerIndex = Math.floor(Math.random() * room.players.length);
    room.roundHistory = [];
    room.lastRoundResults = null;
    room.winnerIds = [];
    room.pilisBankRemaining = 23;
    for (const p of room.players) {
      p.pilis = 0;
      p.bet = null;
      p.betAdjusted = false;
      p.tricksWon = 0;
      p.hand = [];
      p.mysteryCard = null;
      p.role = 'normal';
    }
    this.startNextRound(room);
  }

  public rematch(code: string, playerId: string) {
    this.startGame(code, playerId);
  }

  public backToLobby(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player?.isHost) return;
    this.clearTimers(room);
    room.phase = 'LOBBY';
    room.activeMission = null;
    room.currentTrick = [];
    room.activeCheatEvent = null;
    room.phaseEndsAt = null;
    room.winnerIds = [];
    this.addLog(room, 'Retour au lobby.', 'info');
    this.onBroadcast(room.code);
  }

  private drawMission(room: ServerRoom): ActiveMission | null {
    if (room.settings.mode === 'classic') return null;

    const allowedForMode =
      room.settings.mode === 'missions_base'
        ? BASE_MISSION_IDS
        : room.settings.mode === 'missions'
          ? EXTRA_SPICY_MISSION_IDS
          : ALL_MISSIONS.map((m) => m.id);

    const enabledInMode = room.settings.enabledMissions.filter((id) => allowedForMode.includes(id));
    const pool = enabledInMode.length > 0 ? enabledInMode : allowedForMode;

    // Avoid immediate repeat if pool > 1
    const prevId = room.activeMission?.id;
    const filtered = pool.length > 1 ? pool.filter((id) => id !== prevId) : pool;
    const pickedId = filtered[Math.floor(Math.random() * filtered.length)];
    const def = MISSION_MAP[pickedId];
    const maxSafeCards = Math.max(2, Math.floor(54 / room.players.length));
    let cardsToDeal = def.defaultCards;
    if (def.cardOptions && def.cardOptions.length > 0) {
      cardsToDeal = def.cardOptions[Math.floor(Math.random() * def.cardOptions.length)];
    }
    // Leave room for draw_two (+2), saboteurs (+2), or base_draw_one (+1)
    const reserve =
      pickedId === 'draw_two' || pickedId === 'saboteurs'
        ? 2
        : pickedId === 'base_draw_one'
          ? 1
          : 0;
    cardsToDeal = Math.max(2, Math.min(cardsToDeal, Math.max(2, maxSafeCards - reserve)));
    return {
      id: pickedId,
      cardsToDeal,
      direction: def.hasDirection ? (Math.random() < 0.5 ? 'left' : 'right') : undefined,
      forbiddenBetValue: pickedId === 'base_forbid_bet' ? (Math.random() < 0.5 ? 0 : 1) : undefined,
      passCount: pickedId === 'base_pass_x' ? (Math.random() < 0.65 ? 1 : 2) : undefined,
    };
  }

  private buildTurnOrder(room: ServerRoom, startPlayerId: string): string[] {
    const startIdx = room.players.findIndex((p) => p.id === startPlayerId);
    if (startIdx === -1) return room.players.map((p) => p.id);
    const order: string[] = [];
    for (let i = 0; i < room.players.length; i++) {
      order.push(room.players[(startIdx + i) % room.players.length].id);
    }
    return order;
  }

  private getCurrentTurnPlayerId(room: ServerRoom): string | null {
    if (room.phase === 'BETTING' || (room.phase === 'TRICK_PLAY' && room.activeMission?.id !== 'simultaneous')) {
      return room.turnOrder[room.turnPointer] ?? null;
    }
    if (room.phase === 'GIFT_PILI') return room.pendingGiftPiliPlayerId;
    if (room.phase === 'SWAP_PILIS') return room.pendingSwapPilisPlayerId;
    if (room.phase === 'ADJUST_BET') return room.pendingAdjustBetPlayerIds[0] ?? null;
    return null;
  }

  private getMaxPilisPlayerIds(room: ServerRoom): string[] {
    const maxPilis = Math.max(...room.players.map((p) => p.pilis));
    const winners = room.players.filter((p) => p.pilis === maxPilis).map((p) => p.id);
    if (winners.length === room.players.length) {
      return [room.players[room.dealerIndex].id];
    }
    return winners;
  }

  private getMinPilisPlayerIds(room: ServerRoom): string[] {
    const minPilis = Math.min(...room.players.map((p) => p.pilis));
    const winners = room.players.filter((p) => p.pilis === minPilis).map((p) => p.id);
    if (winners.length === room.players.length) {
      return [room.players[room.dealerIndex].id];
    }
    return winners;
  }

  private startNextRound(room: ServerRoom) {
    this.clearTimers(room);
    room.roundNumber += 1;
    if (room.roundNumber > 1) {
      room.dealerIndex = (room.dealerIndex + 1) % room.players.length;
    }
    room.deck = createShuffledDeck();
    room.activeMission = this.drawMission(room);
    room.cardsDealt = room.activeMission ? room.activeMission.cardsToDeal : 5;
    // Cap cardsDealt so 56 cards always cover everyone
    const maxPerPlayer = Math.floor(56 / room.players.length);
    room.cardsDealt = Math.max(2, Math.min(room.cardsDealt, maxPerPlayer));
    room.totalTricks = room.cardsDealt;
    room.trickNumber = 0;
    room.currentTrick = [];
    room.firstTrickWinnerId = null;
    room.lastTrickWinnerId = null;
    room.lastTrickWinningValue = null;
    room.pendingGiftPiliPlayerId = null;
    room.pendingSwapPilisPlayerId = null;
    room.pendingAdjustBetPlayerIds = [];
    room.pendingPassRemaining = 0;
    room.passReturnPhase = null;
    room.memoryRevealEndsAt = null;
    room.activeCheatEvent = null;
    room.lastRoundResults = null;

    // Reset player round states
    for (const p of room.players) {
      p.bet = null;
      p.betAdjusted = false;
      p.tricksWon = 0;
      p.hand = [];
      p.mysteryCard = null;
      p.role = 'normal';
      p.hasPassedCard = false;
      p.pendingPassCardId = null;
      p.hasAdjustedBet = false;
      p.hasCheatedThisRound = false;
      p.hasAcknowledgedMission = p.isBot;
    }

    // Assign mission roles
    const mId = room.activeMission?.id;
    if (mId === 'guardians') {
      const guardianIds = new Set(this.getMinPilisPlayerIds(room));
      for (const p of room.players) {
        if (guardianIds.has(p.id)) p.role = 'guardian';
      }
    } else if (mId === 'saboteurs') {
      const saboteurIds = new Set(this.getMaxPilisPlayerIds(room));
      for (const p of room.players) {
        if (saboteurIds.has(p.id)) p.role = 'saboteur';
      }
    }

    // Deal cards
    for (let c = 0; c < room.cardsDealt; c++) {
      for (const p of room.players) {
        const card = room.deck.pop();
        if (card) p.hand.push(card);
      }
    }

    // Saboteurs receive 2 extra cards (if deck permits)
    if (mId === 'saboteurs') {
      for (const p of room.players) {
        if (p.role === 'saboteur') {
          for (let i = 0; i < 2; i++) {
            const extra = room.deck.pop();
            if (extra) p.hand.push(extra);
          }
        }
      }
    }

    // Sort hands unless mission is 'extremities'
    if (mId !== 'extremities') {
      for (const p of room.players) {
        p.hand.sort((a, b) => (a.isJoker ? 56 : a.value) - (b.isJoker ? 56 : b.value));
      }
    }

    const dealer = room.players[room.dealerIndex];
    room.turnOrder = this.buildTurnOrder(room, dealer.id);
    room.turnPointer = 0;

    if (room.activeMission) {
      const def = MISSION_MAP[room.activeMission.id];
      const dirText = room.activeMission.direction
        ? ` (vers la ${room.activeMission.direction === 'left' ? 'gauche' : 'droite'})`
        : '';
      this.addLog(
        room,
        `Manche ${room.roundNumber} — Mission : ${def.name}${dirText} (${room.cardsDealt} cartes).`,
        'accent',
      );
      room.phase = 'MISSION_REVEAL';
      room.phaseEndsAt = null;
      this.onBroadcast(room.code);
    } else {
      this.addLog(room, `Manche ${room.roundNumber} — Mode classique (5 cartes). Donneur : ${dealer.name}.`, 'accent');
      this.enterBettingPhase(room);
    }
  }

  private checkAllAcknowledgedMission(room: ServerRoom) {
    const activeHumans = room.players.filter((p) => !p.isBot && p.isConnected);
    if (activeHumans.length === 0 || activeHumans.every((p) => p.hasAcknowledgedMission)) {
      this.enterBettingPhase(room);
    } else {
      this.onBroadcast(room.code);
    }
  }

  public continueFromMission(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'MISSION_REVEAL') return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player || player.hasAcknowledgedMission) return;
    player.hasAcknowledgedMission = true;
    this.checkAllAcknowledgedMission(room);
  }

  private enterBettingPhase(room: ServerRoom) {
    room.phase = 'BETTING';
    room.phaseEndsAt = null;
    const dealer = room.players[room.dealerIndex];
    room.turnOrder = this.buildTurnOrder(room, dealer.id);
    room.turnPointer = 0;

    if (room.activeMission?.id === 'base_memory_3s') {
      room.memoryRevealEndsAt = Date.now() + 3000;
      this.addLog(room, 'Mémoire 3s : mémorisez vos cartes avant qu’elles ne se retournent !', 'warn');
      this.schedule(room, 3050, () => {
        if (room.phase === 'BETTING' && room.activeMission?.id === 'base_memory_3s') {
          this.onBroadcast(room.code);
        }
      });
    } else {
      room.memoryRevealEndsAt = null;
    }

    // Advance past any saboteurs at the start
    this.advancePastSaboteursInBetting(room);
    this.onBroadcast(room.code);
    this.scheduleBotIfNeeded(room);
  }

  private advancePastSaboteursInBetting(room: ServerRoom) {
    while (room.turnPointer < room.turnOrder.length) {
      const p = room.players.find((x) => x.id === room.turnOrder[room.turnPointer]);
      if (p && p.role === 'saboteur') {
        room.turnPointer += 1;
      } else {
        break;
      }
    }
  }

  private getForbiddenBet(room: ServerRoom, playerId: string): number | null {
    const bettors = room.turnOrder.filter((id) => {
      const p = room.players.find((x) => x.id === id);
      return p && p.role !== 'saboteur';
    });
    const remaining = bettors.filter((id) => {
      const p = room.players.find((x) => x.id === id);
      return p && p.bet === null;
    });
    if (remaining.length === 1 && remaining[0] === playerId) {
      const currentSum = bettors.reduce((acc, id) => {
        const p = room.players.find((x) => x.id === id);
        return acc + (p?.bet ?? 0);
      }, 0);
      const forbidden = room.cardsDealt - currentSum;
      if (forbidden >= 0 && forbidden <= room.cardsDealt) {
        return forbidden;
      }
    }
    return null;
  }

  private getForbiddenBetValues(room: ServerRoom, playerId: string): number[] {
    const blocked = new Set<number>();
    const sumForbidden = this.getForbiddenBet(room, playerId);
    if (sumForbidden !== null) blocked.add(sumForbidden);
    if (room.activeMission?.id === 'base_forbid_bet' && room.activeMission.forbiddenBetValue !== undefined) {
      blocked.add(room.activeMission.forbiddenBetValue);
    }
    return [...blocked];
  }

  public placeBet(code: string, playerId: string, bet: number) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'BETTING') return;
    const currentId = room.turnOrder[room.turnPointer];
    if (currentId !== playerId) throw new Error('Ce n’est pas votre tour de parier.');
    const player = room.players.find((p) => p.id === playerId);
    if (!player || player.role === 'saboteur') return;

    const cleanBet = Math.round(bet);
    if (cleanBet < 0 || cleanBet > room.cardsDealt) {
      throw new Error(`Le pari doit être entre 0 et ${room.cardsDealt}.`);
    }
    const missionForbidden =
      room.activeMission?.id === 'base_forbid_bet' ? room.activeMission.forbiddenBetValue : undefined;
    if (missionForbidden !== undefined && cleanBet === missionForbidden) {
      throw new Error(`Mission Pari interdit : impossible de parier ${missionForbidden}.`);
    }
    const forbidden = this.getForbiddenBet(room, playerId);
    if (forbidden !== null && cleanBet === forbidden) {
      throw new Error(`Pari interdit : la somme ne peut pas égaler ${room.cardsDealt}.`);
    }

    player.bet = cleanBet;
    this.addLog(room, `${player.name} parie ${cleanBet} pli${cleanBet > 1 ? 's' : ''}.`, 'info');
    room.turnPointer += 1;
    this.advancePastSaboteursInBetting(room);

    if (room.turnPointer >= room.turnOrder.length) {
      room.memoryRevealEndsAt = null;
      this.onAfterBetting(room);
    } else {
      this.onBroadcast(room.code);
      this.scheduleBotIfNeeded(room);
    }
  }

  private onAfterBetting(room: ServerRoom) {
    const mId = room.activeMission?.id;

    if (mId === 'draw_two' || mId === 'base_draw_one') {
      const drawCount = mId === 'draw_two' ? 2 : 1;
      let drawn = false;
      for (const p of room.players) {
        for (let i = 0; i < drawCount; i++) {
          const extra = room.deck.pop();
          if (extra) {
            p.hand.push(extra);
            drawn = true;
          }
        }
        p.hand.sort((a, b) => (a.isJoker ? 56 : a.value) - (b.isJoker ? 56 : b.value));
      }
      if (drawn) {
        room.totalTricks = Math.max(...room.players.map((p) => p.hand.length));
      }
      this.addLog(
        room,
        mId === 'draw_two'
          ? 'Pioche +2 : chaque joueur reçoit 2 cartes supplémentaires !'
          : 'Pioche +1 : chaque joueur reçoit 1 carte supplémentaire !',
        'accent',
      );
    }

    if (mId === 'mystery_card') {
      room.phase = 'MYSTERY_PICK';
      room.phaseEndsAt = null;
      this.addLog(room, 'Choisissez 1 carte face cachée pour le dernier pli.', 'accent');
      this.onBroadcast(room.code);
      this.scheduleBotIfNeeded(room);
      return;
    }

    if (mId === 'adjust_bet') {
      const adjusters = this.getMaxPilisPlayerIds(room);
      room.pendingAdjustBetPlayerIds = [...adjusters];
      room.phase = 'ADJUST_BET';
      room.phaseEndsAt = null;
      const names = adjusters
        .map((id) => room.players.find((p) => p.id === id)?.name)
        .filter(Boolean)
        .join(', ');
      this.addLog(room, `Ajustement ±1 : ${names} peut modifier un pari.`, 'accent');
      this.onBroadcast(room.code);
      this.scheduleBotIfNeeded(room);
      return;
    }

    if (mId === 'base_pass_all') {
      const dir = room.activeMission?.direction === 'left' ? 1 : -1;
      const hands = room.players.map((p) => p.hand);
      for (let i = 0; i < room.players.length; i++) {
        const receiverIndex = (i + dir + room.players.length) % room.players.length;
        room.players[receiverIndex].hand = hands[i];
      }
      const dirLabel = room.activeMission?.direction === 'left' ? 'gauche' : 'droite';
      this.addLog(room, `Échange total : toutes les mains tournent vers la ${dirLabel} !`, 'accent');
      this.startTrickPlay(room);
      return;
    }

    if (mId === 'pass_one') {
      room.pendingPassRemaining = 1;
      this.enterPassOneCardPhase(room, 'TRICK_PLAY');
      return;
    }

    if (mId === 'base_pass_x') {
      room.pendingPassRemaining = room.activeMission?.passCount ?? 1;
      this.enterPassOneCardPhase(room, 'TRICK_PLAY');
      return;
    }

    this.startTrickPlay(room);
  }

  public pickMysteryCard(code: string, playerId: string, cardId: string) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'MYSTERY_PICK') return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player || player.mysteryCard) return;
    const idx = player.hand.findIndex((c) => c.id === cardId);
    if (idx === -1) throw new Error('Carte introuvable dans votre main.');
    const [picked] = player.hand.splice(idx, 1);
    player.mysteryCard = picked;

    if (room.players.every((p) => p.mysteryCard !== null)) {
      this.addLog(room, 'Toutes les cartes mystère sont posées face cachée !', 'info');
      this.startTrickPlay(room);
    } else {
      this.onBroadcast(room.code);
    }
  }

  public adjustBet(code: string, playerId: string, targetPlayerId: string, delta: -1 | 0 | 1) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'ADJUST_BET') return;
    if (room.pendingAdjustBetPlayerIds[0] !== playerId) return;
    const actor = room.players.find((p) => p.id === playerId);
    const target = room.players.find((p) => p.id === targetPlayerId);
    if (!actor || !target) return;

    if (delta !== 0 && target.bet !== null) {
      const next = Math.max(0, Math.min(room.totalTricks, target.bet + delta));
      if (next !== target.bet) {
        target.bet = next;
        target.betAdjusted = true;
        this.addLog(
          room,
          `${actor.name} ajuste le pari de ${target.name} (${delta > 0 ? '+1' : '-1'}) → ${next}.`,
          'warn',
        );
      }
    } else {
      this.addLog(room, `${actor.name} ne modifie aucun pari.`, 'info');
    }

    actor.hasAdjustedBet = true;
    room.pendingAdjustBetPlayerIds.shift();
    if (room.pendingAdjustBetPlayerIds.length === 0) {
      this.startTrickPlay(room);
    } else {
      this.onBroadcast(room.code);
      this.scheduleBotIfNeeded(room);
    }
  }

  private enterPassOneCardPhase(room: ServerRoom, returnPhase: 'TRICK_PLAY' | 'ROUND_SUMMARY') {
    const everyoneHasCard = room.players.every((p) => p.hand.length > 0);
    if (!everyoneHasCard) {
      if (returnPhase === 'TRICK_PLAY') this.startNextTrick(room);
      else this.finalizeRoundOrSwapPilis(room);
      return;
    }
    room.passReturnPhase = returnPhase;
    room.phase = 'PASS_ONE_CARD';
    room.phaseEndsAt = null;
    for (const p of room.players) {
      p.hasPassedCard = false;
      p.pendingPassCardId = null;
    }
    const dirLabel = room.activeMission?.direction === 'left' ? 'gauche' : 'droite';
    this.addLog(room, `Passez 1 carte de votre choix vers la ${dirLabel}.`, 'accent');
    this.onBroadcast(room.code);
    this.scheduleBotIfNeeded(room);
  }

  public passOneCard(code: string, playerId: string, cardId: string) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'PASS_ONE_CARD') return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player || player.hasPassedCard) return;
    if (!player.hand.some((c) => c.id === cardId)) {
      throw new Error('Carte introuvable dans votre main.');
    }
    player.pendingPassCardId = cardId;
    player.hasPassedCard = true;

    if (room.players.every((p) => p.hasPassedCard)) {
      const dir = room.activeMission?.direction === 'left' ? 1 : -1;
      const transfers: Array<{ receiverIndex: number; card: PlayingCard }> = [];
      for (let i = 0; i < room.players.length; i++) {
        const p = room.players[i];
        const idx = p.hand.findIndex((c) => c.id === p.pendingPassCardId);
        if (idx !== -1) {
          const [card] = p.hand.splice(idx, 1);
          const receiverIndex = (i + dir + room.players.length) % room.players.length;
          transfers.push({ receiverIndex, card });
        }
        p.pendingPassCardId = null;
        p.hasPassedCard = false;
      }
      for (const tr of transfers) {
        room.players[tr.receiverIndex].hand.push(tr.card);
      }
      if (room.activeMission?.id !== 'extremities') {
        for (const p of room.players) {
          p.hand.sort((a, b) => (a.isJoker ? 56 : a.value) - (b.isJoker ? 56 : b.value));
        }
      }
      this.addLog(room, 'Les cartes ont été échangées !', 'info');
      const next = room.passReturnPhase ?? 'TRICK_PLAY';
      if (room.pendingPassRemaining > 1) {
        room.pendingPassRemaining -= 1;
        this.enterPassOneCardPhase(room, next);
        return;
      }
      room.pendingPassRemaining = 0;
      room.passReturnPhase = null;
      if (next === 'TRICK_PLAY') {
        if (room.trickNumber === 0) this.startTrickPlay(room);
        else this.startNextTrick(room);
      } else {
        this.finalizeRoundOrSwapPilis(room);
      }
    } else {
      this.onBroadcast(room.code);
    }
  }

  private startTrickPlay(room: ServerRoom) {
    room.trickNumber = 0;
    const dealer = room.players[room.dealerIndex];
    room.turnOrder = this.buildTurnOrder(room, dealer.id);
    this.startNextTrick(room);
  }

  private startNextTrick(room: ServerRoom) {
    room.trickNumber += 1;
    room.currentTrick = [];
    room.turnPointer = 0;
    room.phase = 'TRICK_PLAY';
    room.phaseEndsAt = null;

    // For mystery_card, on the final trick move everyone's mysteryCard into hand automatically
    const isMysteryFinalTrick =
      room.activeMission?.id === 'mystery_card' &&
      room.players.every((p) => p.hand.length === 0 && p.mysteryCard !== null);

    if (isMysteryFinalTrick) {
      for (const p of room.players) {
        if (p.mysteryCard) {
          p.hand.push(p.mysteryCard);
          p.mysteryCard = null;
        }
      }
      this.addLog(room, 'Dernier pli : votre carte mystère est jouée !', 'accent');
    }

    this.onBroadcast(room.code);
    this.scheduleBotIfNeeded(room);
  }

  private getPlayableCards(room: ServerRoom, player: ServerPlayer): PlayingCard[] {
    if (player.hand.length === 0) return [];
    const mId = room.activeMission?.id;

    if (mId === 'extremities') {
      if (player.hand.length === 1) return [player.hand[0]];
      return [player.hand[0], player.hand[player.hand.length - 1]];
    }

    if (mId === 'escalade' && room.currentTrick.length > 0) {
      const prevDeclared = room.currentTrick[room.currentTrick.length - 1].declaredValue;
      const strictlyHigher = player.hand.filter((c) => c.isJoker || c.value > prevDeclared);
      if (strictlyHigher.length > 0) {
        return strictlyHigher;
      }
      return player.hand;
    }

    return player.hand;
  }

  public playCard(code: string, playerId: string, cardId: string, jokerValue?: number) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'TRICK_PLAY') return;
    const isSimul = room.activeMission?.id === 'simultaneous';

    if (!isSimul) {
      const currentId = room.turnOrder[room.turnPointer];
      if (currentId !== playerId) throw new Error('Ce n’est pas votre tour.');
    } else {
      if (room.currentTrick.some((pc) => pc.playerId === playerId)) return;
    }

    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    const playable = this.getPlayableCards(room, player);
    const card = playable.find((c) => c.id === cardId);
    if (!card) {
      throw new Error('Cette carte ne peut pas être jouée maintenant.');
    }

    let declaredValue = card.value;
    if (card.isJoker) {
      const v = typeof jokerValue === 'number' ? Math.round(jokerValue) : 56;
      declaredValue = Math.max(0, Math.min(56, v));
    }

    // Remove card from hand
    const handIdx = player.hand.findIndex((c) => c.id === card.id);
    if (handIdx !== -1) player.hand.splice(handIdx, 1);

    room.currentTrick.push({
      playerId,
      card,
      declaredValue,
      hidden: isSimul,
    });

    if (!isSimul) {
      if (card.isJoker) {
        this.addLog(room, `${player.name} joue le Joker avec la valeur ${declaredValue} !`, 'accent');
      }
      room.turnPointer += 1;
    }

    if (room.currentTrick.length === room.players.length) {
      // Reveal all simultaneous cards
      for (const pc of room.currentTrick) {
        pc.hidden = false;
      }
      this.resolveTrick(room);
    } else {
      this.onBroadcast(room.code);
      this.scheduleBotIfNeeded(room);
    }
  }

  private resolveTrick(room: ServerRoom) {
    const inverted = room.activeMission?.id === 'base_inverted_values';
    // First played card wins ties (only possible if Joker matches another card's exact value)
    let winnerEntry = room.currentTrick[0];
    for (let i = 1; i < room.currentTrick.length; i++) {
      const candidate = room.currentTrick[i].declaredValue;
      const best = winnerEntry.declaredValue;
      if (inverted ? candidate < best : candidate > best) {
        winnerEntry = room.currentTrick[i];
      }
    }

    const winner = room.players.find((p) => p.id === winnerEntry.playerId)!;
    winner.tricksWon += 1;
    if (room.trickNumber === 1) {
      room.firstTrickWinnerId = winner.id;
    }
    room.lastTrickWinnerId = winner.id;
    room.lastTrickWinningValue = winnerEntry.declaredValue;
    room.turnOrder = this.buildTurnOrder(room, winner.id);
    room.phase = 'TRICK_RESULT';
    room.phaseEndsAt = Date.now() + 2100;

    this.addLog(
      room,
      `${winner.name} remporte le pli ${room.trickNumber} (${winnerEntry.card.isJoker ? `Joker ${winnerEntry.declaredValue}` : winnerEntry.declaredValue}) !`,
      'success',
    );
    this.onBroadcast(room.code);

    this.schedule(room, 2100, () => {
      this.afterTrickResult(room, winner);
    });
  }

  private afterTrickResult(room: ServerRoom, winner: ServerPlayer) {
    const mId = room.activeMission?.id;
    const isRoundOver =
      room.trickNumber >= room.totalTricks ||
      room.players.some((p) => p.role !== 'saboteur' && p.hand.length === 0 && !p.mysteryCard);

    if (mId === 'gift_pili' && winner.pilis > 0) {
      room.pendingGiftPiliPlayerId = winner.id;
      room.phase = 'GIFT_PILI';
      room.phaseEndsAt = null;
      this.addLog(room, `${winner.name} peut donner 1 Pili à un adversaire.`, 'warn');
      this.onBroadcast(room.code);
      this.scheduleBotIfNeeded(room);
      return;
    }

    this.continueAfterGiftPili(room, isRoundOver);
  }

  public giftPili(code: string, playerId: string, targetPlayerId: string | null) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'GIFT_PILI') return;
    if (room.pendingGiftPiliPlayerId !== playerId) return;
    const giver = room.players.find((p) => p.id === playerId);
    if (!giver) return;

    if (targetPlayerId && giver.pilis > 0 && targetPlayerId !== playerId) {
      const target = room.players.find((p) => p.id === targetPlayerId);
      if (target) {
        giver.pilis -= 1;
        target.pilis += 1;
        this.addLog(room, `${giver.name} offre 1 Pili à ${target.name} !`, 'danger');
      }
    } else {
      this.addLog(room, `${giver.name} garde ses Pilis.`, 'info');
    }

    room.pendingGiftPiliPlayerId = null;
    const isRoundOver =
      room.trickNumber >= room.totalTricks ||
      room.players.some((p) => p.role !== 'saboteur' && p.hand.length === 0 && !p.mysteryCard);
    this.continueAfterGiftPili(room, isRoundOver);
  }

  private continueAfterGiftPili(room: ServerRoom, isRoundOver: boolean) {
    const mId = room.activeMission?.id;

    if (isRoundOver) {
      this.finalizeRoundOrSwapPilis(room);
      return;
    }

    if (mId === 'pass_one') {
      this.enterPassOneCardPhase(room, 'TRICK_PLAY');
      return;
    }

    if (mId === 'pass_hand') {
      const dir = room.activeMission?.direction === 'left' ? 1 : -1;
      const hands = room.players.map((p) => p.hand);
      for (let i = 0; i < room.players.length; i++) {
        const receiverIndex = (i + dir + room.players.length) % room.players.length;
        room.players[receiverIndex].hand = hands[i];
      }
      const dirLabel = room.activeMission?.direction === 'left' ? 'gauche' : 'droite';
      this.addLog(room, `Échange de main : toutes les mains tournent vers la ${dirLabel} !`, 'accent');
    }

    this.startNextTrick(room);
  }

  private finalizeRoundOrSwapPilis(room: ServerRoom) {
    if (room.activeMission?.id === 'swap_pilis' && room.lastTrickWinnerId && room.players.length >= 2) {
      room.pendingSwapPilisPlayerId = room.lastTrickWinnerId;
      room.phase = 'SWAP_PILIS';
      room.phaseEndsAt = null;
      const winner = room.players.find((p) => p.id === room.lastTrickWinnerId);
      this.addLog(room, `${winner?.name} doit échanger tous ses Pilis avec un autre joueur !`, 'warn');
      this.onBroadcast(room.code);
      this.scheduleBotIfNeeded(room);
      return;
    }

    this.finishRound(room);
  }

  public swapPilis(code: string, playerId: string, targetPlayerId: string) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'SWAP_PILIS') return;
    if (room.pendingSwapPilisPlayerId !== playerId) return;
    if (playerId === targetPlayerId) return;
    const actor = room.players.find((p) => p.id === playerId);
    const target = room.players.find((p) => p.id === targetPlayerId);
    if (!actor || !target) return;

    const tmp = actor.pilis;
    actor.pilis = target.pilis;
    target.pilis = tmp;
    this.addLog(
      room,
      `${actor.name} échange tous ses Pilis avec ${target.name} ! (${actor.pilis} ↔ ${target.pilis})`,
      'danger',
    );
    room.pendingSwapPilisPlayerId = null;
    this.finishRound(room, { [actor.id]: target.name, [target.id]: actor.name });
  }

  private finishRound(room: ServerRoom, swapNames: Record<string, string> = {}) {
    const mId = room.activeMission?.id;
    const isDouble = mId === 'double_pilis';
    const isDiscardOnSuccess = mId === 'base_discard_pilis';
    const isFirstLastPenalty = mId === 'base_first_last_penalty';
    const results: RoundPlayerResult[] = [];

    for (const p of room.players) {
      const pilisBefore = p.pilis;
      let penalty = 0;
      if (p.role !== 'saboteur' && p.bet !== null) {
        const diff = Math.abs(p.bet - p.tricksWon);
        if (diff === 0 && isDiscardOnSuccess && p.bet > 0) {
          penalty = -Math.min(p.pilis, p.bet);
        } else {
          penalty = isDouble ? diff * 2 : diff;
        }
      }
      if (isFirstLastPenalty) {
        if (room.firstTrickWinnerId === p.id) penalty += 1;
        if (room.lastTrickWinnerId === p.id) penalty += 1;
      }

      p.pilis = Math.max(0, p.pilis + penalty);
      if (penalty > 0) {
        room.pilisBankRemaining = Math.max(0, room.pilisBankRemaining - penalty);
      } else if (penalty < 0) {
        room.pilisBankRemaining = Math.min(23, room.pilisBankRemaining - penalty);
      }
      results.push({
        playerId: p.id,
        name: p.name,
        role: p.role,
        bet: p.bet,
        tricksWon: p.tricksWon,
        penalty,
        pilisBeforePenalty: pilisBefore,
        totalPilisAfter: p.pilis,
        swappedWithName: swapNames[p.id],
      });
    }

    room.lastRoundResults = results;
    room.roundHistory.push({
      roundNumber: room.roundNumber,
      mission: room.activeMission ? { ...room.activeMission } : null,
      cardsDealt: room.cardsDealt,
      results,
    });
    room.activeCheatEvent = null;

    const anyoneEliminated = room.players.some((p) => p.pilis >= room.settings.targetPilis);
    if (anyoneEliminated) {
      const minPilis = Math.min(...room.players.map((p) => p.pilis));
      room.winnerIds = room.players.filter((p) => p.pilis === minPilis).map((p) => p.id);
      room.phase = 'GAME_OVER';
      room.phaseEndsAt = null;
      const winNames = room.players
        .filter((p) => room.winnerIds.includes(p.id))
        .map((p) => p.name)
        .join(' & ');
      this.addLog(room, `Fin de partie ! Victoire de ${winNames} (${minPilis} Pili${minPilis > 1 ? 's' : ''}) !`, 'success');
    } else {
      room.phase = 'ROUND_SUMMARY';
      room.phaseEndsAt = null;
      this.addLog(room, `Fin de la manche ${room.roundNumber}.`, 'accent');
    }

    this.onBroadcast(room.code);
  }

  public nextRound(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room || room.phase !== 'ROUND_SUMMARY') return;
    const p = room.players.find((x) => x.id === playerId);
    if (!p?.isHost) {
      // Allow any human to advance if host is disconnected
      const hostConnected = room.players.some((x) => x.isHost && x.isConnected);
      if (hostConnected) throw new Error('Seul l’hôte peut lancer la manche suivante.');
    }
    this.startNextRound(room);
  }

  public cheatAttempt(code: string, playerId: string) {
    const room = this.rooms.get(code);
    if (!room || room.activeMission?.id !== 'guardians') return;
    if (room.phase !== 'BETTING' && room.phase !== 'TRICK_PLAY') return;
    if (room.activeCheatEvent && !room.activeCheatEvent.resolved) return;

    const player = room.players.find((p) => p.id === playerId);
    if (!player || player.role === 'guardian' || player.hasCheatedThisRound || player.pilis <= 0) return;

    player.hasCheatedThisRound = true;
    const event: CheatEvent = {
      id: shortId(),
      cheaterId: player.id,
      cheaterName: player.name,
      expiresAt: Date.now() + 4500,
      resolved: false,
    };
    room.activeCheatEvent = event;
    this.addLog(room, `Un joueur semble manipuler ses Pilis… Gardiens, ouvrez l’œil !`, 'warn');
    this.onBroadcast(room.code);

    // Check if a bot Guardian catches the cheater
    const botGuardians = room.players.filter((p) => p.isBot && p.role === 'guardian');
    if (botGuardians.length > 0) {
      const detector = botGuardians[0];
      const catchChance = detector.botDifficulty === 'clever' ? 0.55 : 0.3;
      if (Math.random() < catchChance) {
        const delay = 1400 + Math.random() * 2000;
        this.schedule(room, delay, () => {
          if (room.activeCheatEvent?.id === event.id && !room.activeCheatEvent.resolved) {
            this.cheatAccuse(room.code, detector.id, player.id);
          }
        });
      }
    }

    // Timeout -> cheat succeeds!
    this.schedule(room, 4500, () => {
      if (room.activeCheatEvent?.id === event.id && !room.activeCheatEvent.resolved) {
        event.resolved = true;
        event.succeeded = true;
        if (player.pilis > 0) player.pilis -= 1;
        this.addLog(room, `${player.name} a réussi à tricher et défausse 1 Pili !`, 'success');
        this.onBroadcast(room.code);
        this.schedule(room, 2200, () => {
          if (room.activeCheatEvent?.id === event.id) {
            room.activeCheatEvent = null;
            this.onBroadcast(room.code);
          }
        });
      }
    });
  }

  public cheatAccuse(code: string, guardianId: string, cheaterId: string) {
    const room = this.rooms.get(code);
    if (!room || !room.activeCheatEvent || room.activeCheatEvent.resolved) return;
    const guardian = room.players.find((p) => p.id === guardianId);
    const cheater = room.players.find((p) => p.id === cheaterId);
    if (!guardian || guardian.role !== 'guardian' || !cheater) return;

    const event = room.activeCheatEvent;
    if (event.cheaterId !== cheaterId) return;

    event.resolved = true;
    event.succeeded = false;
    event.caughtBy = guardian.name;
    cheater.pilis += 1;
    this.addLog(room, `${guardian.name} a attrapé ${cheater.name} en flagrant délit ! +1 Pili !`, 'danger');
    this.onBroadcast(room.code);
    this.schedule(room, 2600, () => {
      if (room.activeCheatEvent?.id === event.id) {
        room.activeCheatEvent = null;
        this.onBroadcast(room.code);
      }
    });
  }

  private scheduleBotIfNeeded(room: ServerRoom) {
    const delayBase = 680 + Math.floor(Math.random() * 480);

    // Simultaneous phases: mystery pick, pass one card, simultaneous trick play
    if (room.phase === 'MYSTERY_PICK') {
      for (const p of room.players) {
        if (p.isBot && !p.mysteryCard && p.hand.length > 0) {
          this.schedule(room, delayBase + Math.random() * 400, () => {
            if (room.phase !== 'MYSTERY_PICK' || p.mysteryCard) return;
            const cid = chooseBotMysteryCard(p.hand, p.bet, room.totalTricks);
            this.pickMysteryCard(room.code, p.id, cid);
          });
        }
      }
      return;
    }

    if (room.phase === 'PASS_ONE_CARD') {
      for (const p of room.players) {
        if (p.isBot && !p.hasPassedCard && p.hand.length > 0) {
          this.schedule(room, delayBase + Math.random() * 450, () => {
            if (room.phase !== 'PASS_ONE_CARD' || p.hasPassedCard) return;
            const cid = chooseBotPassCard(p.hand, p.bet, p.tricksWon);
            this.passOneCard(room.code, p.id, cid);
          });
        }
      }
      return;
    }

      if (room.phase === 'TRICK_PLAY' && room.activeMission?.id === 'simultaneous') {
        for (const p of room.players) {
          if (p.isBot && !room.currentTrick.some((pc) => pc.playerId === p.id) && p.hand.length > 0) {
            this.schedule(room, delayBase + Math.random() * 500, () => {
              if (room.phase !== 'TRICK_PLAY' || room.currentTrick.some((pc) => pc.playerId === p.id)) return;
              const playable = this.getPlayableCards(room, p);
              const decision = chooseBotPlay({
                difficulty: p.botDifficulty ?? 'clever',
                hand: p.hand,
                playableCards: playable,
                cardsDealt: room.cardsDealt,
                totalTricks: room.totalTricks,
                forbiddenBet: null,
                playerCount: room.players.length,
                bet: p.bet,
                tricksWon: p.tricksWon,
                role: p.role,
                currentTrick: room.currentTrick,
                isLastTrick: room.trickNumber >= room.totalTricks,
                highestInTrick: null,
                otherVisibleCards: [],
              });
              this.playCard(room.code, p.id, decision.cardId, decision.jokerValue);
            });
          }
        }
        return;
      }

      // Sequential phases
      const activeId = this.getCurrentTurnPlayerId(room);
      if (!activeId) return;
      const active = room.players.find((p) => p.id === activeId);
      if (!active || !active.isBot) return;

      this.schedule(room, delayBase, () => {
        if (this.getCurrentTurnPlayerId(room) !== active.id) return;

        if (room.phase === 'BETTING') {
          const otherVisibleCards =
            room.activeMission?.id === 'front_cards' || room.activeMission?.id === 'base_front_card'
              ? room.players.filter((x) => x.id !== active.id).flatMap((x) => x.hand)
              : [];
          const bet = chooseBotBet({
            difficulty: active.botDifficulty ?? 'clever',
            hand: active.hand,
            playableCards: active.hand,
            cardsDealt: room.cardsDealt,
            totalTricks: room.totalTricks,
            forbiddenBet: this.getForbiddenBet(room, active.id),
            forbiddenBets: this.getForbiddenBetValues(room, active.id),
            invertedValues: room.activeMission?.id === 'base_inverted_values',
            playerCount: room.players.length,
            bet: active.bet,
            tricksWon: active.tricksWon,
            role: active.role,
            currentTrick: room.currentTrick,
            isLastTrick: false,
            highestInTrick: null,
            otherVisibleCards,
          });
          this.placeBet(room.code, active.id, bet);
        } else if (room.phase === 'ADJUST_BET') {
          const pick = chooseBotAdjustBet(
            room.players.map((x) => ({
              id: x.id,
              bet: x.bet,
              pilis: x.pilis,
              tricksMax: room.totalTricks,
            })),
            active.id,
          );
          this.adjustBet(room.code, active.id, pick.targetPlayerId, pick.delta);
        } else if (room.phase === 'TRICK_PLAY') {
          // Occasionally bot tries to cheat during guardians mission!
          if (
            room.activeMission?.id === 'guardians' &&
            active.role !== 'guardian' &&
            !active.hasCheatedThisRound &&
            active.pilis > 0 &&
            !room.activeCheatEvent &&
            Math.random() < 0.25
          ) {
            this.cheatAttempt(room.code, active.id);
          }
          const playable = this.getPlayableCards(room, active);
          const inverted = room.activeMission?.id === 'base_inverted_values';
          const trickBest =
            room.currentTrick.length > 0
              ? inverted
                ? Math.min(...room.currentTrick.map((c) => c.declaredValue))
                : Math.max(...room.currentTrick.map((c) => c.declaredValue))
              : null;
          const decision = chooseBotPlay({
            difficulty: active.botDifficulty ?? 'clever',
            hand: active.hand,
            playableCards: playable,
            cardsDealt: room.cardsDealt,
            totalTricks: room.totalTricks,
            forbiddenBet: null,
            invertedValues: inverted,
            playerCount: room.players.length,
            bet: active.bet,
            tricksWon: active.tricksWon,
            role: active.role,
            currentTrick: room.currentTrick,
            isLastTrick: room.trickNumber >= room.totalTricks,
            highestInTrick: trickBest,
            otherVisibleCards: [],
          });
          this.playCard(room.code, active.id, decision.cardId, decision.jokerValue);
        } else if (room.phase === 'GIFT_PILI') {
          const opps = room.players.filter((x) => x.id !== active.id).map((x) => ({ id: x.id, pilis: x.pilis }));
          const targetId = opps.length > 0 ? chooseBotGiftPiliTarget(opps) : null;
          this.giftPili(room.code, active.id, targetId);
        } else if (room.phase === 'SWAP_PILIS') {
          const opps = room.players.filter((x) => x.id !== active.id).map((x) => ({ id: x.id, pilis: x.pilis }));
          const targetId = chooseBotSwapPilisTarget(active.pilis, opps);
          this.swapPilis(room.code, active.id, targetId);
        }
      });
  }

  public getStateForPlayer(code: string, viewerId: string): RoomStateView | null {
    const room = this.rooms.get(code);
    if (!room) return null;
    const viewer = room.players.find((p) => p.id === viewerId);
    if (!viewer) return null;

    const currentTurnPlayerId = this.getCurrentTurnPlayerId(room);
    const dealerId = room.players[room.dealerIndex]?.id ?? null;
    const mId = room.activeMission?.id;
    const isFrontBetting =
      (mId === 'front_cards' || mId === 'base_front_card') &&
      (room.phase === 'BETTING' || room.phase === 'MISSION_REVEAL');
    const isBlindBetting =
      mId === 'base_blind_bet' &&
      (room.phase === 'BETTING' || room.phase === 'MISSION_REVEAL');
    const isMemoryHidden =
      mId === 'base_memory_3s' &&
      room.phase === 'BETTING' &&
      room.memoryRevealEndsAt !== null &&
      Date.now() >= room.memoryRevealEndsAt;
    const myHandHiddenReason: 'front' | 'blind' | 'memory' | null = isFrontBetting
      ? 'front'
      : isBlindBetting
        ? 'blind'
        : isMemoryHidden
          ? 'memory'
          : null;
    const hideMyHand = myHandHiddenReason !== null;

    const isVisibleCardsMode =
      (mId === 'visible_cards' || mId === 'base_visible_all') &&
      room.phase !== 'LOBBY' &&
      room.phase !== 'MISSION_REVEAL' &&
      room.phase !== 'BETTING';

    const maxPilisIds =
      mId === 'visible_cards' && isVisibleCardsMode ? new Set(this.getMaxPilisPlayerIds(room)) : new Set<string>();
    const isSimul = mId === 'simultaneous';
    const invertedValues = mId === 'base_inverted_values';

    const players: PlayerPublicView[] = room.players.map((p) => {
      const isSelf = p.id === viewerId;
      let visibleHand: PlayingCard[] | undefined;
      if (isFrontBetting && !isSelf) {
        visibleHand = p.hand;
      } else if (isVisibleCardsMode && !isSelf && (mId === 'base_visible_all' || !maxPilisIds.has(p.id))) {
        visibleHand = p.hand;
      }

      return {
        id: p.id,
        name: p.name,
        avatarColor: p.avatarColor,
        hat: p.hat,
        isHost: p.isHost,
        isBot: p.isBot,
        botDifficulty: p.botDifficulty,
        isConnected: p.isConnected,
        pilis: p.pilis,
        bet: p.bet,
        betAdjusted: p.betAdjusted,
        tricksWon: p.tricksWon,
        handCount: p.hand.length,
        visibleHand,
        hasMysteryCard: p.mysteryCard !== null,
        mysteryCard: isSelf && p.mysteryCard ? p.mysteryCard : undefined,
        role: p.role,
        hasPassedCard: p.hasPassedCard,
        hasSubmittedSimultaneous: isSimul ? room.currentTrick.some((pc) => pc.playerId === p.id) : false,
        hasAdjustedBet: p.hasAdjustedBet,
        hasCheatedThisRound: p.hasCheatedThisRound,
        hasAcknowledgedMission: p.hasAcknowledgedMission,
        isDealer: p.id === dealerId,
        isTurn: p.id === currentTurnPlayerId,
      };
    });

    const playableCards =
      room.phase === 'TRICK_PLAY' && (isSimul || currentTurnPlayerId === viewerId)
        ? this.getPlayableCards(room, viewer)
        : [];

    const totalBetsPlaced = room.players.reduce((sum, p) => sum + (p.bet ?? 0), 0);
    const highestCardValueInTrick =
      room.currentTrick.some((c) => !c.hidden)
        ? invertedValues
          ? Math.min(...room.currentTrick.filter((c) => !c.hidden).map((c) => c.declaredValue))
          : Math.max(...room.currentTrick.filter((c) => !c.hidden).map((c) => c.declaredValue))
        : null;

    // Mask hidden cards in simultaneous mode before reveal
    const projectedTrick: PlayedCard[] = room.currentTrick.map((pc) => {
      if (pc.hidden && pc.playerId !== viewerId) {
        return {
          playerId: pc.playerId,
          card: { id: 'hidden', value: 0, isJoker: false, color: 'brown' },
          declaredValue: 0,
          hidden: true,
        };
      }
      return pc;
    });

    const activeCheatEvent = room.activeCheatEvent ? { ...room.activeCheatEvent } : null;
    const forbiddenBetValues =
      room.phase === 'BETTING' && currentTurnPlayerId === viewerId
        ? this.getForbiddenBetValues(room, viewerId)
        : room.phase === 'BETTING' && mId === 'base_forbid_bet' && room.activeMission?.forbiddenBetValue !== undefined
          ? [room.activeMission.forbiddenBetValue]
          : [];

    return {
      code: room.code,
      settings: { ...room.settings, enabledMissions: [...room.settings.enabledMissions] },
      phase: room.phase,
      roundNumber: room.roundNumber,
      dealerId,
      currentTurnPlayerId,
      activeMission: room.activeMission ? { ...room.activeMission } : null,
      cardsDealt: room.cardsDealt,
      trickNumber: room.trickNumber,
      totalTricks: room.totalTricks,
      forbiddenBetForCurrentPlayer:
        room.phase === 'BETTING' && currentTurnPlayerId === viewerId
          ? this.getForbiddenBet(room, viewerId)
          : null,
      forbiddenBetValues,
      invertedValues,
      totalBetsPlaced,
      currentTrick: projectedTrick,
      lastTrickWinnerId: room.lastTrickWinnerId,
      lastTrickWinningValue: room.lastTrickWinningValue,
      highestCardValueInTrick,
      playableCardIds: playableCards.map((c) => c.id),
      myId: viewerId,
      myHand: hideMyHand ? [] : viewer.hand,
      myHiddenInFrontMode: hideMyHand,
      myHandHiddenReason,
      memoryRevealEndsAt: room.memoryRevealEndsAt,
      pendingGiftPiliPlayerId: room.pendingGiftPiliPlayerId,
      pendingSwapPilisPlayerId: room.pendingSwapPilisPlayerId,
      pendingAdjustBetPlayerIds: [...room.pendingAdjustBetPlayerIds],
      passReturnPhase: room.passReturnPhase,
      activeCheatEvent,
      players,
      roundHistory: room.roundHistory,
      lastRoundResults: room.lastRoundResults,
      winnerIds: [...room.winnerIds],
      logs: [...room.logs],
      deckRemaining: room.deck.length,
      pilisBankRemaining: room.pilisBankRemaining,
      phaseEndsAt: room.phaseEndsAt,
    };
  }
}
