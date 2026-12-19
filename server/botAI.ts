import type { BotDifficulty, PlayedCard, PlayingCard, PlayerRole } from '../shared/types.js';

export interface BotContext {
  difficulty: BotDifficulty;
  hand: PlayingCard[];
  playableCards: PlayingCard[];
  cardsDealt: number;
  totalTricks: number;
  forbiddenBet: number | null;
  forbiddenBets?: number[];
  invertedValues?: boolean;
  playerCount: number;
  bet: number | null;
  tricksWon: number;
  role: PlayerRole;
  currentTrick: PlayedCard[];
  isLastTrick: boolean;
  highestInTrick: number | null;
  otherVisibleCards: PlayingCard[];
}

function cardStrength(card: PlayingCard, inverted = false): number {
  if (card.isJoker) return 0.96;
  return inverted ? (56 - card.value) / 55 : card.value / 55;
}

export function chooseBotBet(ctx: BotContext): number {
  const { hand, cardsDealt, forbiddenBet, forbiddenBets = [], invertedValues = false, playerCount, difficulty, otherVisibleCards } = ctx;
  const blocked = new Set<number>(forbiddenBets);
  if (forbiddenBet !== null) blocked.add(forbiddenBet);

  // In front_cards mode, bot doesn't know its own hand — estimate fairly from average / visible others
  const isFrontBlind = hand.length > 0 && otherVisibleCards.length > 0 && difficulty === 'clever';
  let expected = 0;

  if (ctx.role === 'normal' && isFrontBlind) {
    const othersAvg =
      otherVisibleCards.reduce((sum, c) => sum + cardStrength(c, invertedValues), 0) / Math.max(1, otherVisibleCards.length);
    const baseProb = Math.max(0.08, Math.min(0.65, 1 / playerCount + (0.5 - othersAvg) * 0.45));
    expected = cardsDealt * baseProb;
  } else {
    for (const card of hand) {
      const s = cardStrength(card, invertedValues);
      // Probability this card wins a trick against (playerCount - 1) random cards
      const winProb = card.isJoker ? 0.95 : Math.pow(s, Math.max(1, playerCount - 1));
      expected += winProb;
    }
  }

  let bet = Math.round(expected);
  if (difficulty === 'easy' && Math.random() < 0.35) {
    bet += Math.random() < 0.5 ? -1 : 1;
  }
  bet = Math.max(0, Math.min(cardsDealt, bet));

  if (blocked.has(bet)) {
    // Pick the nearest allowed bet in [0..cardsDealt]
    for (let offset = 1; offset <= cardsDealt + 1; offset++) {
      const up = bet + offset;
      const down = bet - offset;
      if (up <= cardsDealt && !blocked.has(up)) {
        bet = up;
        break;
      }
      if (down >= 0 && !blocked.has(down)) {
        bet = down;
        break;
      }
    }
  }
  return bet;
}

export function chooseBotPlay(ctx: BotContext): { cardId: string; jokerValue?: number } {
  const { playableCards, bet, tricksWon, highestInTrick, invertedValues = false, difficulty, role, isLastTrick } = ctx;
  if (playableCards.length === 0) {
    throw new Error('Bot has no playable cards');
  }

  // Sort weakest -> strongest (in invertedValues mode, 55 is weakest and 1 is strongest, Joker can always win/lose)
  const sortKey = (c: PlayingCard) => {
    if (c.isJoker) return 56;
    return invertedValues ? 56 - c.value : c.value;
  };
  const sortedAsc = [...playableCards].sort((a, b) => sortKey(a) - sortKey(b));

  const needMoreTricks = role === 'saboteur' ? true : bet !== null && tricksWon < bet;
  const wantToLose = role !== 'saboteur' && bet !== null && tricksWon >= bet;

  let chosen: PlayingCard = sortedAsc[0];

  if (difficulty === 'easy') {
    if (wantToLose) {
      chosen = sortedAsc[0];
    } else if (needMoreTricks && Math.random() < 0.7) {
      chosen = sortedAsc[sortedAsc.length - 1];
    } else {
      chosen = sortedAsc[Math.floor(Math.random() * sortedAsc.length)];
    }
  } else {
    // Clever play
    const trickRef = highestInTrick;
    const beatsTrick = (c: PlayingCard): boolean => {
      if (c.isJoker) return true;
      if (trickRef === null) return true;
      return invertedValues ? c.value < trickRef : c.value > trickRef;
    };

    if (role === 'saboteur') {
      chosen = sortedAsc[sortedAsc.length - 1];
    } else if (wantToLose) {
      if (trickRef !== null) {
        const losingCards = sortedAsc.filter((c) => !c.isJoker && !beatsTrick(c));
        chosen = losingCards.length > 0 ? losingCards[losingCards.length - 1] : sortedAsc[0];
      } else {
        chosen = sortedAsc[0];
      }
    } else {
      if (trickRef !== null) {
        const winningCards = sortedAsc.filter((c) => beatsTrick(c));
        if (winningCards.length > 0) {
          chosen = winningCards[0];
          if (chosen.isJoker && winningCards.length > 1 && !isLastTrick) {
            chosen = winningCards[1];
          }
        } else {
          chosen = sortedAsc[0];
        }
      } else {
        const nonJoker = sortedAsc.filter((c) => !c.isJoker);
        chosen = nonJoker.length > 0 ? nonJoker[nonJoker.length - 1] : sortedAsc[0];
      }
    }
  }

  let jokerValue: number | undefined;
  if (chosen.isJoker) {
    if (invertedValues) {
      if (wantToLose) jokerValue = 56;
      else if (needMoreTricks) jokerValue = 0;
      else jokerValue = highestInTrick !== null ? Math.min(56, highestInTrick + 1) : 28;
    } else {
      if (wantToLose) jokerValue = 0;
      else if (needMoreTricks) jokerValue = 56;
      else jokerValue = highestInTrick !== null ? Math.max(0, highestInTrick - 1) : 28;
    }
  }

  return { cardId: chosen.id, jokerValue };
}

export function chooseBotMysteryCard(hand: PlayingCard[], bet: number | null, totalTricks: number): string {
  const sortedAsc = [...hand].sort((a, b) => (a.isJoker ? 56 : a.value) - (b.isJoker ? 56 : b.value));
  if (bet !== null && bet === 0) {
    return sortedAsc[0].id;
  }
  if (bet !== null && bet >= Math.ceil(totalTricks / 2)) {
    return sortedAsc[sortedAsc.length - 1].id;
  }
  return sortedAsc[Math.floor(sortedAsc.length / 2)].id;
}

export function chooseBotPassCard(hand: PlayingCard[], bet: number | null, tricksWon: number): string {
  const sortedAsc = [...hand].sort((a, b) => (a.isJoker ? 56 : a.value) - (b.isJoker ? 56 : b.value));
  const wantToLose = bet !== null && tricksWon >= bet;
  if (wantToLose) {
    // Dump highest card to neighbor!
    return sortedAsc[sortedAsc.length - 1].id;
  }
  // Pass lowest card away
  return sortedAsc[0].id;
}

export function chooseBotAdjustBet(
  candidates: Array<{ id: string; bet: number | null; pilis: number; tricksMax: number }>,
  selfId: string,
): { targetPlayerId: string; delta: -1 | 0 | 1 } {
  const opponents = candidates.filter((c) => c.id !== selfId && c.bet !== null);
  if (opponents.length === 0) {
    return { targetPlayerId: selfId, delta: 0 };
  }
  // Pick opponent with fewest pilis (leader) to disrupt
  opponents.sort((a, b) => a.pilis - b.pilis);
  const target = opponents[0];
  const bet = target.bet ?? 0;
  let delta: -1 | 1 = bet >= Math.ceil(target.tricksMax / 2) ? 1 : -1;
  if (bet + delta < 0) delta = 1;
  if (bet + delta > target.tricksMax) delta = -1;
  return { targetPlayerId: target.id, delta };
}

export function chooseBotGiftPiliTarget(
  opponents: Array<{ id: string; pilis: number }>,
): string {
  const sorted = [...opponents].sort((a, b) => a.pilis - b.pilis);
  return sorted[0].id;
}

export function chooseBotSwapPilisTarget(
  selfPilis: number,
  opponents: Array<{ id: string; pilis: number }>,
): string {
  const sorted = [...opponents].sort((a, b) => a.pilis - b.pilis);
  // Swap with the player who has the fewest Pilis if they have strictly fewer
  if (sorted[0].pilis < selfPilis) return sorted[0].id;
  return sorted[0].id;
}
