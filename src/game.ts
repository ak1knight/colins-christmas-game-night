// Pure game rules and save parsing. No DOM access here.

export const SEASON_NAME = 'Colin’s Christmas';
export const TIER_COUNT = 10;
export const XP_PER_TIER = 100;
export const MAX_XP = TIER_COUNT * XP_PER_TIER;

// ---------- Items, pages, recipes ----------

export type ItemId = 'planks' | 'cobble' | 'stick' | 'pickaxe' | 'income' | 'giftcard';
export type PageId = 'sticks' | 'pickaxe' | 'card-top' | 'card-bottom';

export const ITEMS: Record<ItemId, { name: string; icon: string; blurb: string }> = {
  planks: { name: 'Oak Planks', icon: '🪵', blurb: 'Flat. Wooden. Load-bearing joke material.' },
  cobble: { name: 'Cobblestone', icon: '🪨', blurb: 'You have 4,000 of these in every other game.' },
  stick: { name: 'Stick', icon: '🥢', blurb: 'The most valuable resource in the game.' },
  pickaxe: { name: 'Pickaxe', icon: '⛏️', blurb: 'For mining. Or crafting. We cut corners.' },
  income: { name: 'Disposable Income', icon: '💸', blurb: 'Extremely rare. Drops from tycoon bosses.' },
  giftcard: { name: 'Game Haven Gift Card', icon: '🎁', blurb: 'The thing. The whole thing.' },
};

export type Cell = ItemId | null;
export type Grid = Cell[][];

export interface Recipe {
  id: 'sticks' | 'pickaxe' | 'card';
  name: string;
  out: ItemId;
  count: number;
  pattern: Grid;
}

export const RECIPES: Recipe[] = [
  { id: 'sticks', name: 'Sticks', out: 'stick', count: 4, pattern: [['planks'], ['planks']] },
  {
    id: 'pickaxe', name: 'Pickaxe', out: 'pickaxe', count: 1,
    pattern: [['cobble', 'cobble', 'cobble'], [null, 'stick', null], [null, 'stick', null]],
  },
  {
    id: 'card', name: 'Gift Card', out: 'giftcard', count: 1,
    pattern: [[null, 'pickaxe', null], ['stick', 'income', 'stick'], [null, 'stick', null]],
  },
];

export const PAGES: Record<PageId, { title: string; recipe: Recipe['id']; rows: number[] }> = {
  sticks: { title: 'Page 1: Sticks', recipe: 'sticks', rows: [0, 1] },
  pickaxe: { title: 'Page 2: Pickaxe (Mending… it’s a PDF)', recipe: 'pickaxe', rows: [0, 1, 2] },
  'card-top': { title: 'Page 3a: The Big One (top half)', recipe: 'card', rows: [0, 1] },
  'card-bottom': { title: 'Page 3b: The Big One (soggy)', recipe: 'card', rows: [2] },
};

/** Which rows of each recipe the player can currently read. */
export function visibleRows(recipe: Recipe['id'], pages: PageId[]): number[] {
  const rows = new Set<number>();
  for (const page of pages) if (PAGES[page].recipe === recipe) PAGES[page].rows.forEach((r) => rows.add(r));
  return [...rows].sort();
}

function trim(grid: Grid): Grid {
  const rows = grid.map((row) => row.some(Boolean));
  const first = rows.indexOf(true);
  if (first < 0) return [];
  const last = rows.lastIndexOf(true);
  const cols = grid[0].map((_, c) => grid.some((row) => row[c]));
  const left = cols.indexOf(true);
  const right = cols.lastIndexOf(true);
  return grid.slice(first, last + 1).map((row) => row.slice(left, right + 1));
}

export function sameGrid(a: Grid, b: Grid): boolean {
  const x = trim(a);
  const y = trim(b);
  return x.length === y.length && x.every((row, r) => row.length === y[r].length && row.every((cell, c) => cell === y[r][c]));
}

export function matchRecipe(grid: Grid): Recipe | null {
  return RECIPES.find((recipe) => sameGrid(grid, recipe.pattern)) ?? null;
}

export type Mark = 'ok' | 'close' | 'wrong';

/** Wordle-style feedback for the recipe the grid most resembles. */
export function wikiCheck(grid: Grid, known: Recipe['id'][]): { recipe: Recipe; marks: (Mark | null)[][] } | null {
  let best: { recipe: Recipe; marks: (Mark | null)[][]; score: number } | null = null;
  for (const recipe of RECIPES.filter((r) => known.includes(r.id))) {
    const ingredients = new Set(recipe.pattern.flat().filter(Boolean));
    let score = 0;
    const marks = grid.map((row, r) => row.map((cell, c): Mark | null => {
      if (!cell) return null;
      const want = recipe.pattern[r]?.[c];
      if (want === cell) { score += 2; return 'ok'; }
      if (ingredients.has(cell)) { score += 1; return 'close'; }
      return 'wrong';
    }));
    if (!best || score > best.score) best = { recipe, marks, score };
  }
  return best && best.score > 0 ? { recipe: best.recipe, marks: best.marks } : null;
}

// ---------- Tycoon ----------

export type UpgradeId = 'mouse' | 'brother' | 'mom' | 'channel' | 'sponsor';

export const UPGRADES: { id: UpgradeId; name: string; blurb: string; base: number; growth: number; click?: number; cps?: number }[] = [
  { id: 'mouse', name: 'Gaming Mouse (RGB)', blurb: '+1 per click. The RGB adds 40% speed. Allegedly.', base: 15, growth: 1.4, click: 1 },
  { id: 'brother', name: 'Auto-Clicker (your brother)', blurb: '+1/s. Does it for free. Suspicious.', base: 30, growth: 1.22, cps: 1 },
  { id: 'mom', name: 'Passive Income (Mom)', blurb: '+6/s. “Have you eaten?”', base: 180, growth: 1.22, cps: 6 },
  { id: 'channel', name: 'YouTube Channel (12 subs)', blurb: '+28/s. 11 of them are family.', base: 900, growth: 1.22, cps: 28 },
  { id: 'sponsor', name: 'Sponsorship Deal', blurb: '+130/s. Brought to you by a VPN.', base: 4500, growth: 1.22, cps: 130 },
];

export function upgradeCost(id: UpgradeId, owned: number): number {
  const up = UPGRADES.find((u) => u.id === id)!;
  return Math.ceil(up.base * up.growth ** owned);
}

export function clickPower(owned: Partial<Record<UpgradeId, number>>): number {
  return 1 + UPGRADES.reduce((sum, u) => sum + (u.click ?? 0) * (owned[u.id] ?? 0), 0);
}

export function perSecond(owned: Partial<Record<UpgradeId, number>>): number {
  return UPGRADES.reduce((sum, u) => sum + (u.cps ?? 0) * (owned[u.id] ?? 0), 0);
}

// ---------- Fishing ----------

export type CatchId = 'cod' | 'salmon' | 'boot' | 'router' | 'puffer' | 'book' | 'page';

export const CATCHES: Record<CatchId, { name: string; icon: string; line: string; speed: number }> = {
  cod: { name: 'Raw Cod', icon: '🐟', line: 'It’s a fish. Wow.', speed: 1 },
  salmon: { name: 'Raw Salmon', icon: '🍣', line: 'Premium cod.', speed: 1.15 },
  boot: { name: 'Old Boot', icon: '🥾', line: 'Trash. It counts as a catch though.', speed: 0.8 },
  router: { name: 'Waterlogged Router', icon: '📡', line: 'Explains the lag.', speed: 0.9 },
  puffer: { name: 'Pufferfish (it’s just a ball)', icon: '🐡', line: 'Inflates when you look at it.', speed: 1.3 },
  book: { name: 'Enchanted Book: Mending', icon: '📘', line: 'It’s a PDF. Crafting recipe unlocked.', speed: 1.1 },
  page: { name: 'Soggy Recipe Page', icon: '📄', line: 'The ink ran. Mostly legible.', speed: 1.2 },
};

export interface FishingSave {
  casts: number;
  caught: Partial<Record<CatchId, number>>;
}

const junk: { id: CatchId; weight: number }[] = [
  { id: 'cod', weight: 30 }, { id: 'salmon', weight: 20 }, { id: 'boot', weight: 20 },
  { id: 'router', weight: 12 }, { id: 'puffer', weight: 10 },
];

/** Picks what the next fish is. The special pages arrive on a pity timer so nobody fishes forever. */
export function rollCatch(fishing: FishingSave, random = Math.random): CatchId {
  const { casts, caught } = fishing;
  if (!caught.book && (casts >= 2 || random() < 0.3)) return 'book';
  if (caught.book && !caught.page && (casts >= 5 || random() < 0.3)) return 'page';
  const total = junk.reduce((sum, j) => sum + j.weight, 0);
  let roll = random() * total;
  for (const j of junk) if ((roll -= j.weight) < 0) return j.id;
  return 'cod';
}

// ---------- Quests and the pass ----------

export type Mode = 'tycoon' | 'fishing' | 'bench';

export type QuestId =
  | 'patch' | 'money10' | 'autoclick' | 'money750' | 'money4000'
  | 'firstfish' | 'threefish' | 'book' | 'page'
  | 'craftsticks' | 'craftpickaxe' | 'craftcard';

export interface Quest {
  id: QuestId;
  mode: Mode | 'pass';
  title: string;
  xp: number;
  items?: Partial<Record<ItemId, number>>;
  pages?: PageId[];
}

export const QUESTS: Quest[] = [
  { id: 'patch', mode: 'pass', title: 'Read the patch notes (nobody does)', xp: 50 },
  { id: 'money10', mode: 'tycoon', title: 'Earn your first $10', xp: 50, items: { planks: 4 } },
  { id: 'autoclick', mode: 'tycoon', title: 'Hire an Auto-Clicker', xp: 50, items: { planks: 2 } },
  { id: 'money750', mode: 'tycoon', title: 'Earn $750 in total', xp: 100, items: { cobble: 3 } },
  { id: 'money4000', mode: 'tycoon', title: 'Earn $4,000 in total', xp: 150, items: { income: 1 }, pages: ['card-top'] },
  { id: 'firstfish', mode: 'fishing', title: 'Catch your first thing', xp: 50 },
  { id: 'threefish', mode: 'fishing', title: 'Catch 3 different things', xp: 100 },
  { id: 'book', mode: 'fishing', title: 'Catch the Enchanted Book', xp: 100, pages: ['pickaxe'] },
  { id: 'page', mode: 'fishing', title: 'Fish out the soggy page', xp: 50, pages: ['card-bottom'] },
  { id: 'craftsticks', mode: 'bench', title: 'Craft Sticks', xp: 50 },
  { id: 'craftpickaxe', mode: 'bench', title: 'Craft a Pickaxe', xp: 100 },
  { id: 'craftcard', mode: 'bench', title: 'Craft the Gift Card', xp: 150 },
];

export const TIER_REWARDS: { free: string; premium: string; freeIcon: string; premiumIcon: string }[] = [
  { free: '1x Dirt Block', freeIcon: 'dirt', premium: 'Cursor Skin: Slightly Cooler', premiumIcon: 'cursor' },
  { free: 'Emote: Thank You', freeIcon: 'smiley', premium: 'Title: Certified Gift Enjoyer', premiumIcon: 'tag' },
  { free: 'Banner: Unlucky', freeIcon: 'flag', premium: 'Exclusive Hat (Invisible)', premiumIcon: 'hat' },
  { free: '2x Dirt Block', freeIcon: 'dirt', premium: '+3 Brotherly Love (non-refundable)', premiumIcon: 'heart' },
  { free: 'Spray: “gg”', freeIcon: 'spray', premium: 'Cape: Sibling Edition', premiumIcon: 'cape' },
  { free: 'Loading Tip Pack', freeIcon: 'bulb', premium: 'Developer Commentary (it’s me)', premiumIcon: 'mic' },
  { free: 'Wooden Sword (decorative)', freeIcon: 'sword', premium: 'Season Pass Tax Refund: $0.00', premiumIcon: 'receipt' },
  { free: 'Dirt Block, but blue', freeIcon: 'dirtblue', premium: 'Mystery Box (contains: hope)', premiumIcon: 'box' },
  { free: 'Nothing (placeholder)', freeIcon: 'empty', premium: 'Priority Queue in Life', premiumIcon: 'ticket' },
  { free: 'Title: Tried', freeIcon: 'medal', premium: '$50 Game Haven Gift Card', premiumIcon: 'giftcard' },
];

export function questXp(done: QuestId[]): number {
  return QUESTS.filter((q) => done.includes(q.id)).reduce((sum, q) => sum + q.xp, 0);
}

export function tierOf(xp: number): number {
  return Math.min(TIER_COUNT, Math.floor(xp / XP_PER_TIER));
}

// ---------- Save data ----------

export interface Save {
  v: 3;
  quests: QuestId[];
  achievements: string[];
  premium: string | null;
  claimed: boolean;
  dollars: number;
  totalDollars: number;
  owned: Partial<Record<UpgradeId, number>>;
  fishing: FishingSave;
  inventory: Partial<Record<ItemId, number>>;
  pages: PageId[];
  crafted: Recipe['id'][];
  seen: { patch: boolean; cookies: boolean; sponsor: boolean };
  muted: boolean;
}

export function freshSave(): Save {
  return {
    v: 3, quests: [], achievements: [], premium: null, claimed: false,
    dollars: 0, totalDollars: 0, owned: {}, fishing: { casts: 0, caught: {} },
    inventory: {}, pages: ['sticks'], crafted: [],
    seen: { patch: false, cookies: false, sponsor: false }, muted: false,
  };
}

const questIds = QUESTS.map((q) => q.id);
const upgradeIds = UPGRADES.map((u) => u.id);
const itemIds = Object.keys(ITEMS) as ItemId[];
const pageIds = Object.keys(PAGES) as PageId[];
const catchIds = Object.keys(CATCHES) as CatchId[];

function counts<T extends string>(raw: unknown, ids: readonly T[]): Partial<Record<T, number>> {
  const out: Partial<Record<T, number>> = {};
  if (raw && typeof raw === 'object') {
    for (const id of ids) {
      const value = (raw as Record<string, unknown>)[id];
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) out[id] = Math.floor(value);
    }
  }
  return out;
}

function list<T extends string>(raw: unknown, ids: readonly T[]): T[] {
  return Array.isArray(raw) ? ids.filter((id) => raw.includes(id)) : [];
}

function num(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) && raw > 0 ? raw : 0;
}

export function restoreSave(text: string | null): Save {
  const fresh = freshSave();
  try {
    const data = JSON.parse(text ?? 'null');
    if (!data || data.v !== 3) return fresh;
    const pages = list(data.pages, pageIds);
    if (!pages.includes('sticks')) pages.unshift('sticks');
    return {
      v: 3,
      quests: list(data.quests, questIds),
      achievements: Array.isArray(data.achievements) ? data.achievements.filter((a: unknown) => typeof a === 'string') : [],
      premium: typeof data.premium === 'string' && data.premium.length < 100 ? data.premium : null,
      claimed: data.claimed === true,
      dollars: num(data.dollars),
      totalDollars: num(data.totalDollars),
      owned: counts(data.owned, upgradeIds),
      fishing: { casts: Math.floor(num(data.fishing?.casts)), caught: counts(data.fishing?.caught, catchIds) },
      inventory: counts(data.inventory, itemIds),
      pages,
      crafted: list(data.crafted, RECIPES.map((r) => r.id)),
      seen: { patch: data.seen?.patch === true, cookies: data.seen?.cookies === true, sponsor: data.seen?.sponsor === true },
      muted: data.muted === true,
    };
  } catch {
    return fresh;
  }
}
