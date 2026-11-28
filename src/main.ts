import { canPlay, gameIds, games, recordWin, restoreProgress, type GameId, type Progress } from './game';
import { mountMemory, mountCourier, mountStudy } from './challenges';
import './style.css';

const SAVE_KEY = 'colin-christmas-game-night-v2';
const greeting = document.querySelector<HTMLElement>('#greeting')!;
const table = document.querySelector<HTMLElement>('#table')!;
const screen = document.querySelector<HTMLElement>('#game-screen')!;
const status = document.querySelector<HTMLElement>('#status')!;
const reward = document.querySelector<HTMLDialogElement>('#reward')!;
const rewardTitle = document.querySelector<HTMLElement>('#reward-title')!;
const rewardAction = document.querySelector<HTMLButtonElement>('#reward-action')!;
const mountChallenge = { 1: mountMemory, 2: mountCourier, 3: mountStudy };

const illustrations = {
  cards: '<div class="ill-card ill-card-back"></div><div class="ill-card ill-card-front"><span>✶</span></div>',
  sleigh: '<div class="ill-snow">✧</div><div class="ill-parcel"></div><div class="ill-sleigh"></div>',
  lock: '<div class="ill-lock"><span>✦</span></div>',
};

let progress = load();
let active: GameId | null = null;
let dispose: (() => void) | undefined;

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

function renderTable(focusId?: GameId) {
  dispose?.();
  dispose = undefined;
  active = null;
  screen.hidden = true;
  screen.replaceChildren();
  greeting.hidden = false;
  table.hidden = false;

  table.innerHTML = `
    <div class="table-header">
      <span class="eyebrow">Choose a game</span>
      <span class="gift-count">${progress.wins.length} of 3 gifts unlocked</span>
    </div>
    <div class="game-grid">
      ${gameIds.map((id) => {
        const game = games[id];
        const won = progress.wins.includes(id);
        const locked = !canPlay(id, progress.wins);
        return `<article class="station station-${id}">
          <div class="station-art ${game.art}" aria-hidden="true">${illustrations[game.art]}</div>
          <div class="station-body">
            <p class="eyebrow">${game.package}${won ? ' · Unlocked' : ''}</p>
            <h2>${game.name}</h2>
            <p class="station-copy">${locked ? 'Win the first two games to unlock the study.' : game.subtitle}</p>
            <button class="primary station-action" data-game="${id}" ${locked ? 'disabled' : ''}>${locked ? 'Locked' : won ? 'Play again' : 'Play game'}<span class="sr-only"> — ${game.name}</span></button>
          </div>
        </article>`;
      }).join('')}
    </div>`;

  const target = focusId && table.querySelector<HTMLButtonElement>(`[data-game="${focusId}"]:enabled`);
  if (target) target.focus();
}

function enterGame(id: GameId) {
  if (!canPlay(id, progress.wins) || progress.pending) return;
  active = id;
  table.hidden = true;
  greeting.hidden = true;
  screen.hidden = false;
  screen.innerHTML = `
    <header class="screen-header">
      <button class="quiet" id="back-to-table">‹ Back to the table</button>
      <span class="eyebrow">${games[id].package}</span>
    </header>
    <div class="challenge-body">
      <h1 tabindex="-1">${games[id].name}</h1>
      <div id="challenge"></div>
    </div>`;
  screen.querySelector('h1')!.focus();
  screen.querySelector('#back-to-table')!.addEventListener('click', () => renderTable(id));
  dispose = mountChallenge[id](screen.querySelector('#challenge')!, () => {
    if (active !== id || progress.pending) return;
    const wasOpen = canPlay(3, progress.wins);
    save(recordWin(progress, id));
    const studyUnlocked = !wasOpen && canPlay(3, progress.wins);
    renderTable(studyUnlocked ? 3 : id);
    showReward(id, studyUnlocked);
  }, announce);
}

function showReward(id: GameId, studyUnlocked = false) {
  const game = games[id];
  reward.dataset.final = String(id === 3);
  reward.dataset.studyUnlocked = String(studyUnlocked);
  reward.querySelector('#reward-kicker')!.textContent = game.name;
  rewardTitle.textContent = `Open ${game.package}!`;
  reward.querySelector('#reward-note')!.textContent = game.note;
  rewardAction.textContent = studyUnlocked ? 'The study is unlocked' : 'Back to the table';
  reward.showModal();
  rewardTitle.focus();
}

table.addEventListener('click', (event) => {
  const control = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-game]');
  if (control) enterGame(Number(control.dataset.game) as GameId);
});

reward.addEventListener('cancel', (event) => event.preventDefault());
rewardAction.addEventListener('click', () => {
  const id = progress.pending;
  if (!id) return;
  const unlockedStudy = reward.dataset.studyUnlocked === 'true';
  save({ ...progress, pending: null });
  reward.close();
  renderTable(unlockedStudy ? 3 : id);
});

renderTable();
if (progress.pending) showReward(progress.pending);
