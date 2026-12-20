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
    note: `Dear Colin,

I could have put a stamp on your Christmas card. Somehow, sending it by toy train felt more like game night.

The snacks and the refill are for the table. My wish for our next game night is that we lose track of the score, reach for the last snack at the same time, and decide there’s room for one more round.

Merry Christmas, Colin. Save me a seat.`,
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
  desk: { label: 'Desk', note: 'An embossed slip has a folded corner. Pick it up and hold it beside the candle.' },
  tree: { label: 'Tree', note: 'A tag on the branch bears the same tree as a railway token.' },
  train: { label: 'Train', note: 'Three station lamps are dark. A token fits into each brass slot.' },
  candle: { label: 'Candle', note: 'The low flame casts long shadows across the desk.' },
} as const;

export type Station = 'tree' | 'train' | 'candle';
export const stations: Station[] = ['tree', 'train', 'candle'];
export const stationDigits = { tree: '4', train: '2', candle: '7' };
const routes: Station[][] = [
  ['tree', 'train', 'candle'],
  ['candle', 'tree', 'train'],
  ['train', 'candle', 'tree'],
];
let routeIndex = Math.floor(Math.random() * routes.length);
export function nextRoute() {
  const route = routes[routeIndex];
  routeIndex = (routeIndex + 1) % routes.length;
  return route;
}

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
