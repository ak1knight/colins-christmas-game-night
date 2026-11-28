export type GameId = 1 | 2 | 3;

export const games = {
  1: {
    name: 'Holiday Match',
    subtitle: 'Find six pairs before you run out of misses.',
    package: 'Box 1',
    note: 'Every good game night needs snacks.',
    art: 'cards',
  },
  2: {
    name: 'Sleigh Courier',
    subtitle: 'Time three deliveries across an icy runway.',
    package: 'Box 2',
    note: 'Your meeple gets a refill.',
    art: 'sleigh',
  },
  3: {
    name: 'The Locked Study',
    subtitle: 'Search the room and crack the lock.',
    package: 'Envelope 3',
    note: 'You made it! Merry Christmas, Colin. I hope your next game night is a good one.',
    art: 'lock',
  },
} as const;

export const gameIds: GameId[] = [1, 2, 3];
export const memorySymbols = [
  { name: 'star', icon: '★' }, { name: 'spade', icon: '♠' }, { name: 'diamond', icon: '♢' },
  { name: 'snowflake', icon: '❄' }, { name: 'jewel', icon: '◈' }, { name: 'moon', icon: '☾' },
];

export const MEMORY_MISSES = 8;
export const COURIER_SHOTS = 5;
export const courierTargets = [
  { center: 32, width: 23, legMs: 1150 },
  { center: 70, width: 19, legMs: 1040 },
  { center: 49, width: 17, legMs: 940 },
] as const;

export const clues = {
  desk: { label: 'Desk', note: 'A note reads: “The tree comes before the train. The candle comes after the train.”' },
  tree: { label: 'Tree', note: 'A paper tag hangs from a branch. Someone wrote a 4 on it in gold ink.' },
  train: { label: 'Train', note: 'The toy engine carries a brass number plate marked 2.' },
  candle: { label: 'Candle', note: 'There is a 7 scratched into the base of the candleholder.' },
} as const;

export type ClueId = keyof typeof clues;
export const clueIds: ClueId[] = ['desk', 'tree', 'train', 'candle'];
export const LOCK_TRIES = 3;

export interface Progress {
  wins: GameId[];
  pending: GameId | null;
}

export function canPlay(id: GameId, wins: GameId[]): boolean {
  return id !== 3 || (wins.includes(1) && wins.includes(2));
}

export function recordWin(progress: Progress, id: GameId): Progress {
  if (!canPlay(id, progress.wins) || progress.pending !== null) return progress;
  return {
    wins: progress.wins.includes(id) ? progress.wins : [...progress.wins, id],
    pending: id,
  };
}

export function restoreProgress(saved: string | null): Progress {
  try {
    const data = JSON.parse(saved ?? 'null');
    if (!data || !Array.isArray(data.wins)) return { wins: [], pending: null };

    const wins = gameIds.filter((id) => data.wins.includes(id));
    if (!canPlay(3, wins) && wins.includes(3)) wins.splice(wins.indexOf(3), 1);
    return { wins, pending: wins.includes(data.pending) ? data.pending : null };
  } catch {
    return { wins: [], pending: null };
  }
}

export function memoryDeck(random = Math.random): number[] {
  const cards = memorySymbols.flatMap((_, index) => [index, index]);
  for (let end = cards.length - 1; end > 0; end--) {
    const other = Math.floor(random() * (end + 1));
    [cards[end], cards[other]] = [cards[other], cards[end]];
  }
  return cards;
}

export function courierPosition(elapsed: number, legMs: number): number {
  const phase = (elapsed / legMs) % 2;
  return (phase <= 1 ? phase : 2 - phase) * 100;
}

export function inLandingZone(position: number, target: { center: number; width: number }): boolean {
  return Math.abs(position - target.center) <= target.width / 2;
}

export function unlockStudy(guess: string): boolean {
  return guess === '427';
}
