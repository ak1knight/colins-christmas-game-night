import {
  freshSave, ITEMS, MAX_XP, PAGES, QUESTS, questXp, restoreSave, tierOf,
  type ItemId, type QuestId, type Save,
} from './game';
import { ACHIEVEMENTS } from './copy';
import { sfx } from './audio';
import { toast } from './toast';

const SAVE_KEY = 'colins-christmas-pass-v3';

let save: Save = (() => {
  try {
    return restoreSave(localStorage.getItem(SAVE_KEY));
  } catch {
    return freshSave();
  }
})();

const listeners = new Set<() => void>();
let writeTimer: number | undefined;
let dirty = false;

function persist() {
  window.clearTimeout(writeTimer);
  writeTimer = undefined;
  dirty = false;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage is disabled; the session keeps working without saving.
  }
}

export const state = () => save;

export function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Mutate the save. Writes are batched so the clicker can call this every frame. */
export function update(fn: (draft: Save) => void) {
  fn(save);
  dirty = true;
  // Throttle, not debounce: a clicker updating every 100 ms must still reach disk.
  if (writeTimer === undefined) writeTimer = window.setTimeout(persist, 250);
  listeners.forEach((listener) => listener());
}

/** Writes only if something changed, so an idle stale tab can never overwrite a newer save. */
export function flush() {
  if (dirty) persist();
}

window.addEventListener('pagehide', flush);
// Phones often kill a backgrounded tab without firing pagehide.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flush();
});
// Another tab wrote (for example the QR link unlocking Premium): adopt it instead of clobbering it later.
window.addEventListener('storage', (event) => {
  if (event.key !== SAVE_KEY || event.storageArea !== localStorage) return;
  window.clearTimeout(writeTimer);
  writeTimer = undefined;
  dirty = false;
  save = restoreSave(event.newValue);
  listeners.forEach((listener) => listener());
});

export const xp = () => Math.min(MAX_XP, questXp(save.quests));
export const tier = () => tierOf(xp());

export function complete(id: QuestId) {
  if (save.quests.includes(id)) return;
  const quest = QUESTS.find((q) => q.id === id)!;
  const before = tier();
  update((s) => {
    s.quests.push(id);
    for (const [item, count] of Object.entries(quest.items ?? {})) {
      s.inventory[item as ItemId] = (s.inventory[item as ItemId] ?? 0) + (count ?? 0);
    }
    for (const page of quest.pages ?? []) if (!s.pages.includes(page)) s.pages.push(page);
  });
  sfx('quest');
  const loot = [
    ...Object.entries(quest.items ?? {}).map(([item, n]) => `${n}x ${ITEMS[item as ItemId].name}`),
    ...(quest.pages ?? []).map((p) => PAGES[p].title),
  ];
  toast('quest', `Quest complete: ${quest.title}`, `+${quest.xp} XP${loot.length ? ' · ' + loot.join(', ') : ''}`);
  const after = tier();
  if (after > before) {
    window.setTimeout(() => {
      sfx('tier');
      toast('tier', `TIER ${after} UNLOCKED`, after === 10 ? 'You did it. The pass is complete.' : 'Rewards await on the pass.');
    }, 900);
  }
}

export function achieve(id: string) {
  if (save.achievements.includes(id)) return;
  const info = ACHIEVEMENTS[id];
  if (!info) return;
  update((s) => { s.achievements.push(id); });
  sfx('achievement');
  toast('achievement', `Achievement unlocked: ${info[0]}`, info[1]);
}

export function grant(item: ItemId, count: number) {
  update((s) => { s.inventory[item] = Math.max(0, (s.inventory[item] ?? 0) + count); });
}

export function resetEverything() {
  save = freshSave();
  persist();
  listeners.forEach((listener) => listener());
}
