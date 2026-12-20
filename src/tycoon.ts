import { clickPower, perSecond, upgradeCost, UPGRADES, type UpgradeId } from './game';
import { achieve, complete, state, update } from './store';
import { sfx } from './audio';
import { BSOD } from './copy';
import { drawCard, icon } from './pass-art';
import { h, money, openDialog, reducedMotion } from './ui';

export function mountTycoon(root: HTMLElement) {
  let clicks = 0;
  let last = performance.now();

  const dollars = h('strong', { class: 'big-number', id: 'dollars' });
  const rates = h('span', { class: 'rates' });
  const hint = h('p', { class: 'hint' }, 'Click the gift card. That is the whole game. We are not sorry.');
  const real = h('p', { class: 'fine-print', 'data-tip': 'Real value of the dollars you are making. Do the math.' }, 'Real-world value of these dollars: $0.00');
  const pop = h('div', { class: 'pops', 'aria-hidden': 'true' });
  const art = h('canvas', { class: 'card-art', 'aria-hidden': 'true' });
  drawCard(art);
  const card = h('button', { class: 'gift-card', 'aria-label': 'Click the gift card to make money', onClick: onClick },
    art,
    h('span', { class: 'gc-top' }, 'GAME HAVEN'),
    h('span', { class: 'gc-bottom' }, '$ ? ? ?'));
  const list = h('ul', { class: 'upgrades' });
  // On phones the shop is a drawer above the tab bar, so the chest stays tappable while you shop.
  const handleNote = h('span', { class: 'handle-note' });
  const handle = h('button', { class: 'sheet-handle', 'aria-expanded': 'false', onClick: () => {
    const open = shop.classList.toggle('open');
    handle.setAttribute('aria-expanded', String(open));
    sfx('click');
  } }, h('span', { class: 'grab', 'aria-hidden': 'true' }), h('strong', {}, 'Upgrades'), handleNote);
  const shop = h('section', { class: 'panel tycoon-shop' }, h('h2', { class: 'shop-title' }, 'Upgrades'), handle, list);
  const buttons = new Map<UpgradeId, { button: HTMLButtonElement; cost: HTMLElement; owned: HTMLElement }>();

  for (const up of UPGRADES) {
    const cost = h('span', { class: 'up-cost' });
    const owned = h('span', { class: 'up-owned' });
    const button = h('button', { class: 'upgrade', onClick: () => buy(up.id), 'data-tip': up.blurb },
      icon(up.id, 36), h('span', { class: 'up-main' }, h('strong', {}, up.name), h('small', {}, up.blurb)), owned, cost);
    buttons.set(up.id, { button, cost, owned });
    list.append(h('li', {}, button));
  }

  function onClick(event: Event) {
    const gain = clickPower(state().owned);
    update((s) => { s.dollars += gain; s.totalDollars += gain; });
    clicks++;
    sfx('click');
    if (clicks === 1) achieve('firstclick');
    if (clicks === 100) achieve('carpal');
    hint.hidden = true;
    check();
    refresh();
    if (!reducedMotion()) {
      const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const mouse = event as MouseEvent;
      const x = mouse.clientX ? mouse.clientX - rect.left : rect.width / 2;
      const y = mouse.clientY ? mouse.clientY - rect.top : rect.height / 2;
      const el = h('span', { class: 'pop', style: `left:${x}px;top:${y}px` }, `+${gain}`);
      pop.append(el);
      window.setTimeout(() => el.remove(), 700);
    }
  }

  function buy(id: UpgradeId) {
    const s = state();
    const cost = upgradeCost(id, s.owned[id] ?? 0);
    if (s.dollars < cost) { sfx('error'); return; }
    update((draft) => { draft.dollars -= cost; draft.owned[id] = (draft.owned[id] ?? 0) + 1; });
    sfx('buy');
    if (id === 'mom') achieve('sibling');
    check();
    refresh();
  }

  function check() {
    const s = state();
    if (s.totalDollars >= 10) complete('money10');
    if ((s.owned.brother ?? 0) >= 1) complete('autoclick');
    if (s.totalDollars >= 750) complete('money750');
    if (s.totalDollars >= 2000 && !s.achievements.includes('bsod')) bsod();
    if (s.totalDollars >= 4000) complete('money4000');
  }

  function bsod() {
    achieve('bsod');
    const opened = performance.now();
    openDialog((close) => [
      // Ignore the click that was already mid-spam when the screen appeared.
      h('div', { class: 'bsod', onClick: () => { if (performance.now() - opened > 900) close(); } },
        h('h2', {}, BSOD.title),
        h('p', {}, BSOD.body),
        h('ol', { class: 'bsod-steps' }, ...BSOD.steps.map((step) => h('li', {}, step))),
        h('p', { class: 'bsod-code' }, BSOD.code),
        h('p', { class: 'bsod-small' }, '(Click anywhere to restart.)')),
    ], { className: 'modal-bsod' });
  }

  function refresh() {
    const s = state();
    dollars.textContent = money(s.dollars);
    rates.textContent = `${clickPower(s.owned)} per click · ${perSecond(s.owned)} per second`;
    const ready = UPGRADES.filter((up) => s.dollars >= upgradeCost(up.id, s.owned[up.id] ?? 0)).length;
    handleNote.textContent = ready ? `${ready} ready` : '';
    for (const up of UPGRADES) {
      const refs = buttons.get(up.id)!;
      const cost = upgradeCost(up.id, s.owned[up.id] ?? 0);
      refs.cost.textContent = money(cost);
      refs.owned.textContent = `x${s.owned[up.id] ?? 0}`;
      refs.button.setAttribute('aria-disabled', String(s.dollars < cost));
      refs.button.classList.toggle('poor', s.dollars < cost);
    }
  }

  const timer = window.setInterval(() => {
    const now = performance.now();
    const dt = Math.min(1, (now - last) / 1000);
    last = now;
    const rate = perSecond(state().owned);
    if (rate > 0) {
      update((s) => { s.dollars += rate * dt; s.totalDollars += rate * dt; });
      check();
      refresh();
    }
  }, 100);

  root.replaceChildren(
    h('section', { class: 'panel tycoon-main' },
      h('p', { class: 'eyebrow' }, 'Current balance'),
      dollars, rates,
      h('div', { class: 'card-stage' }, card, pop),
      hint, real),
    shop);
  refresh();
  check();
  return () => { window.clearInterval(timer); };
}
