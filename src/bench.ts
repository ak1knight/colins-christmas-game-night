import {
  ITEMS, matchRecipe, PAGES, RECIPES, visibleRows, wikiCheck,
  type Cell, type Grid, type ItemId, type Mark, type Recipe,
} from './game';
import { achieve, complete, state, subscribe, update } from './store';
import { sfx } from './audio';
import { icon } from './pass-art';
import { focusKey, h, withFocus } from './ui';

const SNARK = [
  'Recipe not found. Have you tried a different recipe?',
  'That is not a recipe. That is a cry for help.',
  'The crafting table is staring at you.',
  'Close, but “close” is not a crafting mechanic.',
  'Our wiki says no. Our wiki is you.',
  'Recipe not found. Please insert more Minecraft.',
];

const emptyGrid = (): Grid => [0, 1, 2].map(() => [null, null, null]);

export function mountBench(root: HTMLElement, onBack: () => void) {
  let grid = emptyGrid();
  let selected: ItemId | null = null;
  let marks: (Mark | null)[][] | null = null;
  let message = 'Pick an item, then click a grid square. Click a filled square to take the item back.';

  const gridEl = h('div', { class: 'craft-grid', role: 'group', 'aria-label': 'Crafting grid, three by three' });
  const resultEl = h('div', { class: 'craft-result' });
  const status = h('p', { class: 'fish-message', role: 'status' });
  const inventoryEl = h('ul', { class: 'inventory', 'aria-label': 'Inventory' });
  const bookEl = h('div', { class: 'recipe-book' });
  const wikiBtn = h('button', { class: 'btn', onClick: wiki, 'data-tip': 'Tells you which slots are right. Judges you silently.' }, '📖 Consult the Wiki');
  const clearBtn = h('button', { class: 'btn', onClick: clear }, 'Clear grid');

  // Items in the grid stay in the saved inventory until the result is taken, so closing the tab mid-craft loses nothing.
  const placed = (id: ItemId) => grid.flat().filter((cell) => cell === id).length;
  const available = (id: ItemId) => (state().inventory[id] ?? 0) - placed(id);

  function place(r: number, c: number) {
    marks = null;
    const here = grid[r][c];
    if (here) {
      grid[r][c] = null;
      sfx('place');
    } else if (selected && available(selected) > 0) {
      grid[r][c] = selected;
      sfx('place');
    } else {
      sfx('error');
      message = selected ? `You are out of ${ITEMS[selected].name}.` : 'Select an item first.';
    }
    afterChange();
  }

  function clear() {
    grid = emptyGrid();
    marks = null;
    message = 'Grid cleared.';
    afterChange();
  }

  function afterChange() {
    const match = matchRecipe(grid);
    const count = grid.flat().filter(Boolean).length;
    if (match) message = `Recipe found: ${match.name}! Take the result.`;
    else if (count >= 2) message = SNARK[Math.floor(Math.random() * SNARK.length)];
    else if (!count) message = 'Pick an item, then click a grid square.';
    renderAll();
  }

  function known(): Recipe['id'][] {
    return RECIPES.filter((r) => visibleRows(r.id, state().pages).length > 0).map((r) => r.id);
  }

  function wiki() {
    if (!grid.flat().some(Boolean)) { message = 'The wiki needs something to judge. Put items in the grid.'; renderAll(); return; }
    const verdict = wikiCheck(grid, known());
    achieve('wiki');
    if (!verdict) {
      message = 'The wiki shrugs. Nothing here resembles any recipe you know.';
      marks = null;
    } else {
      const rows = visibleRows(verdict.recipe.id, state().pages);
      marks = verdict.marks.map((row, r) => row.map((mark) => (rows.includes(r) ? mark : null)));
      message = `The wiki thinks you are attempting: ${verdict.recipe.name}. Green: right slot. Yellow: right item, wrong slot. Red: not part of it. Grey: the page has not told you.`;
    }
    sfx('click');
    renderAll();
  }

  function take() {
    const match = matchRecipe(grid);
    if (!match) return;
    const used = grid.flat().filter((cell): cell is ItemId => cell !== null);
    const have = state().inventory;
    if (used.some((id) => used.filter((other) => other === id).length > (have[id] ?? 0))) {
      // The save changed underneath us (for example in another tab).
      grid = emptyGrid();
      marks = null;
      message = 'Your inventory changed in another tab. Grid cleared.';
      renderAll();
      return;
    }
    grid = emptyGrid();
    marks = null;
    update((s) => {
      for (const id of used) s.inventory[id] = Math.max(0, (s.inventory[id] ?? 0) - 1);
      s.inventory[match.out] = (s.inventory[match.out] ?? 0) + match.count;
      if (!s.crafted.includes(match.id)) s.crafted.push(match.id);
    });
    sfx('craft');
    achieve('crafty');
    message = match.id === 'card'
      ? 'You crafted the Game Haven Gift Card! Head back to the Pass: Tier 10 is waiting.'
      : `You crafted ${match.count}x ${ITEMS[match.out].name}.`;
    if (match.id === 'sticks') complete('craftsticks');
    if (match.id === 'pickaxe') complete('craftpickaxe');
    if (match.id === 'card') complete('craftcard');
    renderAll();
    focusKey(root, 'slot-0-0'); // the result button just vanished: land on the grid
  }

  function renderGrid() {
    gridEl.replaceChildren(...grid.flatMap((row, r) => row.map((cell: Cell, c) => {
      const mark = marks?.[r]?.[c];
      return h('button', {
        class: `slot${cell ? ' filled' : ''}${mark ? ` mark-${mark}` : ''}`,
        'data-key': `slot-${r}-${c}`,
        'aria-label': `Row ${r + 1}, column ${c + 1}: ${cell ? ITEMS[cell].name : 'empty'}${mark ? ` (${mark === 'ok' ? 'correct' : mark === 'close' ? 'right item, wrong slot' : 'wrong'})` : ''}`,
        onClick: () => place(r, c),
      }, cell ? icon(cell, 44) : null);
    })));
    const match = matchRecipe(grid);
    resultEl.replaceChildren(match
      ? h('button', { class: 'slot filled result ready', 'data-key': 'result', 'aria-label': `Take ${match.count}x ${ITEMS[match.out].name}`, onClick: take }, icon(match.out, 44), match.count > 1 ? h('small', {}, `x${match.count}`) : null)
      : h('div', { class: 'slot result', 'aria-label': 'Result slot, empty' }, '→'));
  }

  function renderInventory() {
    const inventory = state().inventory;
    const ids = (Object.keys(ITEMS) as ItemId[]).filter((id) => (inventory[id] ?? 0) > 0 || id === selected);
    if (selected && !(ids.includes(selected))) selected = null;
    inventoryEl.replaceChildren(...(ids.length ? ids.map((id) => h('li', {},
      h('button', {
        class: `item${selected === id ? ' selected' : ''}`,
        'data-key': `item-${id}`,
        'aria-pressed': String(selected === id),
        'data-tip': ITEMS[id].blurb,
        onClick: () => { selected = id; sfx('click'); renderAll(); },
      }, icon(id, 28), h('span', {}, ITEMS[id].name), h('em', {}, `x${available(id)}`))))
      : [h('li', { class: 'empty' }, 'Your inventory is empty. Earn items in Tycoon and Fishing.')]));
  }

  function renderBook() {
    const pages = state().pages;
    bookEl.replaceChildren(...RECIPES.map((recipe) => {
      const rows = visibleRows(recipe.id, pages);
      const crafted = state().crafted.includes(recipe.id);
      const title = recipe.id === 'card' ? 'The Big One' : recipe.name;
      if (!rows.length) {
        return h('article', { class: 'page missing' }, h('h3', {}, title),
          h('p', {}, recipe.id === 'pickaxe' ? 'Page torn out. Something fishy about that.' : 'Page missing.'));
      }
      const partial = rows.length < 3 && recipe.pattern.length === 3 && recipe.id === 'card';
      return h('article', { class: `page${crafted ? ' crafted' : ''}` },
        h('h3', {}, title, crafted ? ' ✔' : ''),
        h('div', { class: 'mini-grid', 'aria-label': `${title} recipe` },
          ...[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => {
            const cell = recipe.pattern[r]?.[c] ?? null;
            const seen = rows.includes(r) || (recipe.pattern.length <= r && rows.length > 0);
            return h('span', { class: `mini${cell ? ' on' : ''}${seen ? '' : ' unknown'}` }, !seen ? '?' : cell ? icon(cell, 24) : null);
          }))),
        h('p', {}, partial ? 'Part of this page is missing.' : `Makes ${recipe.count}x ${ITEMS[recipe.out].name}.`));
    }));
  }

  function renderAll() {
    withFocus(root, () => {
      status.textContent = message;
      renderGrid();
      renderInventory();
      renderBook();
    });
  }

  root.replaceChildren(
    h('section', { class: 'panel bench-main' },
      h('div', { class: 'craft-row' }, gridEl, resultEl),
      status,
      h('div', { class: 'fish-actions' }, wikiBtn, clearBtn, h('button', { class: 'btn back-dup', onClick: onBack }, '‹ Back to the Pass'))),
    h('section', { class: 'panel bench-inv' }, h('h2', {}, 'Inventory'), inventoryEl),
    h('section', { class: 'panel bench-book' }, h('h2', {}, 'Recipe book'), bookEl));
  renderAll();
  const stop = subscribe(() => withFocus(root, () => { renderInventory(); renderBook(); }));
  return stop;
}
