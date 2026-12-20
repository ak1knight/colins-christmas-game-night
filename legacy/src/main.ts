import { canPlay, gameIds, games, recordWin, restoreProgress, type GameId, type Progress } from './game';
import { mountMemory, mountCourier, mountStudy } from './challenges';
import { mountVenue } from './venues';
import { mountThreeUi } from './ui-scene';
import './style.css';

const SAVE_KEY = 'colin-christmas-game-night-v2';
const greeting = document.querySelector<HTMLElement>('#greeting')!;
const table = document.querySelector<HTMLElement>('#table')!;
const screen = document.querySelector<HTMLElement>('#game-screen')!;
const status = document.querySelector<HTMLElement>('#status')!;
const reward = document.querySelector<HTMLDialogElement>('#reward')!;
const rewardTitle = document.querySelector<HTMLElement>('#reward-title')!;
const rewardAction = document.querySelector<HTMLButtonElement>('#reward-action')!;
const shell = document.querySelector<HTMLElement>('.shell')!;
const uiHost = document.createElement('div');
uiHost.className = 'hub-ui-host';
uiHost.hidden = true;
shell.append(uiHost);

const illustrations = {
  cards: '<div class="ill-card ill-card-back"></div><div class="ill-card ill-card-front"><span>✶</span></div>',
  sleigh: '<div class="ill-snow">✧</div><div class="ill-parcel"></div><div class="ill-sleigh"></div>',
  lock: '<div class="ill-lock"><span>✦</span></div>',
};

let progress = load();
let active: GameId | null = null;
let disposeTable: (() => void) | undefined;
let dispose: (() => void) | undefined;
let disposeHubUi: (() => void) | undefined;
let hubRoot: HTMLElement | undefined;
let disposeRewardUi: (() => void) | undefined;

function load() {
  try {
    return restoreProgress(localStorage.getItem(SAVE_KEY));
  } catch {
    return restoreProgress(null);
  }
}

function save(next: Progress) {
  progress = next;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch {
    // Play continues for the current page when storage is disabled.
  }
}

function announce(message: string) {
  status.textContent = message;
}

function clearHubUi() {
  disposeHubUi?.();
  disposeHubUi = undefined;
  hubRoot = undefined;
  uiHost.replaceChildren();
  uiHost.hidden = true;
}

function mountHubUi() {
  const header = table.querySelector<HTMLElement>('.table-header')!;
  const cards = table.querySelector<HTMLElement>('.game-grid')!;
  const panel = document.createElement('section');
  panel.className = 'table hub-panel';
  panel.setAttribute('aria-label', 'Choose a Christmas game');
  panel.append(header, cards);

  const root = document.createElement('div');
  root.className = 'hub-ui';
  root.append(greeting, panel);
  hubRoot = root;
  uiHost.hidden = false;

  const layer = mountThreeUi(uiHost);
  const bounds = () => ({ x: 0, y: 0, width: uiHost.clientWidth, height: uiHost.clientHeight });
  const object = layer.addElement(root, bounds());
  root.style.setProperty('pointer-events', 'none', 'important');
  const resize = () => {
    layer.resize();
    layer.setBounds(object, bounds());
  };
  window.addEventListener('resize', resize);
  disposeHubUi = () => {
    window.removeEventListener('resize', resize);
    layer.dispose();
    root.remove();
  };
}

function renderTable(focusId?: GameId, opening?: GameId) {
  dispose?.();
  dispose = undefined;
  clearHubUi();
  active = null;
  screen.hidden = true;
  screen.classList.remove('room-screen', 'study-screen');
  document.body.classList.remove('in-room');
  screen.replaceChildren();
  greeting.hidden = false;
  table.hidden = false;
  table.setAttribute('aria-hidden', 'true');

  disposeTable?.();
  disposeTable = undefined;
  const pending = progress.pending;
  table.innerHTML = `
    <div class="table-header">
      <span class="eyebrow">${pending ? `Open ${games[pending].package}` : 'Choose a game'}</span>
      <span class="gift-count">${progress.wins.length} of 3 gifts unlocked</span>
    </div>
    <div class="venue table-venue" aria-hidden="true"></div>
    <div class="game-grid">
      ${gameIds.map((id) => {
        const game = games[id];
        const won = progress.wins.includes(id);
        const locked = !canPlay(id, progress.wins) || (pending !== null && pending !== id);
        return `<article class="station station-${id}">
          <div class="station-art ${game.art}" aria-hidden="true">${illustrations[game.art]}</div>
          <div class="station-body">
            <p class="eyebrow">${game.package}${pending === id ? ' · Ready' : won ? ' · Opened' : ''}</p>
            <h2>${game.name}</h2>
            <p class="station-copy">${pending === id ? 'Your gift is ready to unwrap.' : !canPlay(id, progress.wins) ? 'Win the first two games to unlock the study.' : game.subtitle}</p>
            <button class="primary station-action" data-game="${id}" ${locked ? 'disabled' : ''}>${pending === id ? `Open ${game.package}` : locked ? 'Locked' : won ? 'Play again' : 'Play game'}<span class="sr-only"> — ${game.name}</span></button>
            ${id === 3 && won && !pending ? '<button class="quiet reread" data-letter>Read your letter</button>' : ''}
          </div>
        </article>`;
      }).join('')}
    </div>`;

  disposeTable = mountVenue(table.querySelector('.table-venue')!, 'table', id => {
    if (id === 3 && progress.wins.includes(3) && !progress.pending) showReward(3, true);
    else selectGift(id);
  }, progress, opening).dispose;
  mountHubUi();
  const target = focusId && hubRoot?.querySelector<HTMLButtonElement>(`[data-game="${focusId}"]:enabled`);
  if (target) target.focus();
}

function selectGift(id: GameId) {
  if (progress.pending !== id) {
    enterGame(id);
    return;
  }
  save({ ...progress, pending: null });
  renderTable(id, id);
  const animate = table.querySelector('.webgl') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (animate) {
    uiHost.inert = true;
    window.setTimeout(() => {
      uiHost.inert = false;
      showReward(id);
    }, 560);
  } else showReward(id);
}

function enterGame(id: GameId) {
  if (!canPlay(id, progress.wins) || progress.pending) return;
  clearHubUi();
  disposeTable?.();
  disposeTable = undefined;
  active = id;
  table.hidden = true;
  greeting.hidden = true;
  screen.hidden = false;
  screen.classList.toggle('study-screen', id === 3);
  screen.classList.add('room-screen');
  document.body.classList.add('in-room');
  screen.innerHTML = `
    <header class="screen-header">
      <button class="quiet" id="back-to-table">‹ Back to the table</button>
      <span class="eyebrow">${games[id].package}</span>
    </header>
    ${id === 3 ? '' : '<div class="venue room-venue" aria-hidden="true"></div>'}
    <div class="challenge-body">
      <h1 tabindex="-1">${games[id].name}</h1>
      <div id="challenge"></div>
    </div>`;
  screen.querySelector('h1')!.focus({ preventScroll: true });
  screen.querySelector('#back-to-table')!.addEventListener('click', () => {
    if (!progress.pending) renderTable(id);
  });
  const venue = id === 3 ? undefined : mountVenue(screen.querySelector('.room-venue')!, id);
  const challenge = screen.querySelector<HTMLElement>('#challenge')!;
  let rewardTimer: number | undefined;
  const win = (rewardDelay = 0) => {
    if (active !== id || progress.pending) return;
    const replay = progress.wins.includes(id);
    if (!replay) save(recordWin(progress, id));
    const revealReward = () => {
      if (active !== id) return;
      renderTable(id);
      if (replay) showReward(id);
      else announce(`Your gift is ready. Open ${games[id].package} on the table.`);
    };
    if (rewardDelay) rewardTimer = window.setTimeout(revealReward, rewardDelay);
    else revealReward();
  };
  const disposeChallenge = id === 1 ? mountMemory(challenge, win, announce, venue)
    : id === 2 ? mountCourier(challenge, win, announce, venue)
    : mountStudy(challenge, win, announce);
  dispose = () => {
    window.clearTimeout(rewardTimer);
    disposeChallenge();
    venue?.dispose();
  };
}

function showReward(id: GameId, rereading = false) {
  const game = games[id];
  disposeRewardUi?.();
  reward.dataset.final = String(id === 3);
  reward.dataset.gift = String(id);
  reward.querySelector('#reward-kicker')!.textContent = game.name;
  rewardTitle.textContent = rereading ? 'A letter for Colin' : `Open ${game.package}!`;
  reward.querySelector('#reward-note')!.textContent = game.note;
  rewardAction.textContent = 'Back to the table';
  if (!reward.open) reward.showModal();
  rewardTitle.focus();

  // Keep the dialog native for modal focus and keyboard behavior while its
  // visible card is rendered and positioned by the Three.js CSS3D scene.
  requestAnimationFrame(() => {
    if (!reward.open) return;
    const card = reward.querySelector<HTMLElement>('.reward-card')!;
    const width = Math.min(window.innerWidth - 30, id === 3 ? 490 : 430);
    const height = card.getBoundingClientRect().height;
    const bounds = {
      x: Math.max(15, (window.innerWidth - width) / 2),
      y: Math.max(15, (window.innerHeight - height) / 2),
      width,
      height,
    };
    const layer = mountThreeUi(reward);
    const object = layer.addElement(card, bounds);
    const onResize = () => {
      const nextWidth = Math.min(window.innerWidth - 30, id === 3 ? 490 : 430);
      card.style.width = `${nextWidth}px`;
      const nextHeight = card.getBoundingClientRect().height;
      layer.setBounds(object, {
        x: Math.max(15, (window.innerWidth - nextWidth) / 2),
        y: Math.max(15, (window.innerHeight - nextHeight) / 2),
        width: nextWidth,
        height: nextHeight,
      });
    };
    window.addEventListener('resize', onResize);
    disposeRewardUi = () => {
      window.removeEventListener('resize', onResize);
      layer.dispose();
      disposeRewardUi = undefined;
    };
  });
}

reward.addEventListener('close', () => disposeRewardUi?.());

document.addEventListener('click', (event) => {
  const control = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-game]');
  if (control) selectGift(Number(control.dataset.game) as GameId);
  if ((event.target as HTMLElement).closest('[data-letter]')) showReward(3, true);
});

reward.addEventListener('cancel', (event) => event.preventDefault());
rewardAction.addEventListener('click', () => {
  reward.close();
  const gift = Number(reward.dataset.gift) as GameId;
  const next = canPlay(3, progress.wins) && !progress.wins.includes(3) ? 3 : gift;
  hubRoot?.querySelector<HTMLButtonElement>(`[data-game="${next}"]`)?.focus();
});

renderTable(progress.pending ?? undefined);
