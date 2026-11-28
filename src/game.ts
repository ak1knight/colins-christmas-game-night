const MOVES = [1, 2, 3] as const;
export const SPACES_PER_LEG = 4;
export const FINISH = 12;

export const gifts = [
  {
    name: 'Snack Break',
    package: 'Box 1',
    note: 'Every good game night needs snacks.',
  },
  {
    name: 'Refreshment Round',
    package: 'Box 2',
    note: 'Your meeple gets a refill.',
  },
  {
    name: 'Game Night',
    package: 'Envelope 3',
    note: 'You made it! Merry Christmas, Colin. I hope your next game night is a good one.',
  },
] as const;

type Move = (typeof MOVES)[number];

export interface GameState {
  position: number;
  started: boolean;
  deck: Move[];
  acknowledged: number;
  lastDraw: Move | null;
}

export function newGame(): GameState {
  return { position: 0, started: false, deck: [], acknowledged: 0, lastDraw: null };
}

export function reachedGifts(state: GameState): number {
  return Math.floor(state.position / SPACES_PER_LEG);
}

export function pendingGift(state: GameState) {
  return state.acknowledged < reachedGifts(state) ? gifts[state.acknowledged] : undefined;
}

function shuffle(random: () => number): Move[] {
  const deck: Move[] = [...MOVES];
  for (let end = deck.length - 1; end > 0; end--) {
    const other = Math.floor(random() * (end + 1));
    [deck[end], deck[other]] = [deck[other], deck[end]];
  }
  return deck;
}

export function draw(state: GameState, random = Math.random): GameState {
  if (!state.started || pendingGift(state) || state.position === FINISH) return state;

  const nextStop = (reachedGifts(state) + 1) * SPACES_PER_LEG;
  const [move, ...rest] = state.deck.length ? state.deck : shuffle(random);
  const position = Math.min(state.position + move, nextStop);
  return { ...state, position, lastDraw: move, deck: position === nextStop ? [] : rest };
}

export function restoreGame(saved: string | null): GameState {
  if (!saved) return newGame();

  try {
    const state = JSON.parse(saved);
    if (
      state && typeof state.started === 'boolean' &&
      Number.isInteger(state.position) && state.position >= 0 && state.position <= FINISH &&
      Number.isInteger(state.acknowledged) && state.acknowledged >= 0 &&
      state.acknowledged <= reachedGifts(state) && reachedGifts(state) - state.acknowledged <= 1 &&
      (state.acknowledged === reachedGifts(state) || state.position % SPACES_PER_LEG === 0) &&
      state.acknowledged < gifts.length &&
      (state.lastDraw === null || MOVES.includes(state.lastDraw)) &&
      Array.isArray(state.deck) && state.deck.every((move: Move) => MOVES.includes(move)) &&
      new Set(state.deck).size === state.deck.length &&
      (state.position % SPACES_PER_LEG === 0 ? state.deck.length === 0 : state.deck.length > 0) &&
      (state.started || state.position === 0)
    ) {
      return state;
    }
  } catch {
    // An unreadable save can be replaced by a fresh game.
  }

  return newGame();
}
