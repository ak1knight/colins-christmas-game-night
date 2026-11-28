import { mountBoard } from './board';
import { draw, FINISH, gifts, newGame, pendingGift, reachedGifts, restoreGame, type GameState } from './game';
import './style.css';

const SAVE_KEY = 'colin-christmas-game-night-v1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const playfield = document.querySelector<HTMLElement>('#playfield')!;
const action = document.querySelector<HTMLButtonElement>('#turn-action')!;
const heading = document.querySelector<HTMLElement>('#turn-heading')!;
const hint = document.querySelector<HTMLElement>('#turn-hint')!;
const card = document.querySelector<HTMLElement>('#playing-card')!;
const cardValue = document.querySelector<HTMLElement>('#card-value')!;
const cardCaption = document.querySelector<HTMLElement>('#card-caption')!;
const progressCount = document.querySelector<HTMLElement>('#progress-count')!;
const progressItems = [...document.querySelectorAll<HTMLElement>('.gift-progress li')];
const status = document.querySelector<HTMLElement>('#game-status')!;
const dialog = document.querySelector<HTMLDialogElement>('#gift-dialog')!;
const giftKicker = document.querySelector<HTMLElement>('#gift-kicker')!;
const giftTitle = document.querySelector<HTMLElement>('#gift-title')!;
const giftNote = document.querySelector<HTMLElement>('#gift-note')!;
const giftAction = document.querySelector<HTMLButtonElement>('#gift-action')!;

let state = restoreGame(readSave());
let moving = false;
let boardReady = false;
const board = mountBoard(playfield, state.position);

function readSave() {
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

function setState(next: GameState) {
  state = next;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // The current game remains playable with storage disabled.
  }
}

function render() {
  const gift = pendingGift(state);
  const unlocked = reachedGifts(state);
  const showingMove = state.lastDraw !== null;

  card.dataset.face = showingMove ? 'move' : 'back';
  cardValue.textContent = showingMove ? String(state.lastDraw) : '';
  cardCaption.innerHTML = showingMove ? 'Spaces' : 'Christmas<br>Game Night';

  heading.textContent = state.started ? 'Your turn, Colin' : 'Ready to play?';
  action.textContent = state.started ? 'Draw a card' : 'Open the card';
  action.disabled = !boardReady || !!gift;
  action.setAttribute('aria-disabled', String(moving || action.disabled));
  hint.textContent = state.started
    ? 'Follow the trail and stop at each gift.'
    : 'Have Boxes 1 and 2 and Envelope 3 nearby.';

  progressCount.textContent = `${unlocked} of ${gifts.length}`;
  progressItems.forEach((item, index) => {
    const isUnlocked = index < unlocked;
    item.classList.toggle('unlocked', isUnlocked);
    item.setAttribute('aria-label', `${gifts[index].package}, ${isUnlocked ? 'unlocked' : 'locked'}`);
  });
}

function openGift() {
  const gift = pendingGift(state);
  if (!gift) return;

  giftKicker.textContent = gift.name;
  giftTitle.textContent = `Open ${gift.package}!`;
  giftNote.textContent = gift.note;
  giftAction.textContent = state.position === FINISH ? 'Play again' : 'Keep playing';
  dialog.dataset.final = String(state.position === FINISH);
  dialog.showModal();
  giftTitle.focus();
}

action.addEventListener('click', async () => {
  if (!boardReady || moving || pendingGift(state)) return;

  if (!state.started) {
    setState({ ...state, started: true });
    render();
    if (!reducedMotion.matches) {
      playfield.animate(
        [
          { opacity: 0.68, transform: 'perspective(850px) rotateX(-14deg)', transformOrigin: 'center top' },
          { opacity: 1, transform: 'none', transformOrigin: 'center top' },
        ],
        { duration: 340, easing: 'ease-out' },
      );
    }
    status.textContent = 'You are at the start. Draw a card to move.';
    return;
  }

  const from = state.position;
  const next = draw(state);
  if (next === state) return;

  moving = true;
  setState(next);
  card.dataset.face = 'move';
  cardValue.textContent = String(state.lastDraw);
  cardCaption.textContent = 'Spaces';
  action.setAttribute('aria-disabled', 'true');
  if (!reducedMotion.matches) {
    card.animate(
      [{ opacity: 0.35, transform: 'translateY(7px) rotate(-4deg)' }, { opacity: 1, transform: 'none' }],
      { duration: 220, easing: 'ease-out' },
    );
  }

  const renderer = await board;
  await renderer.move(from, state.position, reducedMotion.matches);
  moving = false;
  render();

  const gift = pendingGift(state);
  if (gift) {
    status.textContent = `Space ${state.position}. ${gift.name} unlocked.`;
    openGift();
  } else {
    const moved = state.position - from;
    status.textContent = `Moved ${moved} ${moved === 1 ? 'space' : 'spaces'}. You are on space ${state.position} of ${FINISH}.`;
  }
});

dialog.addEventListener('cancel', (event) => event.preventDefault());
giftAction.addEventListener('click', async () => {
  if (!dialog.open) return;

  const finished = state.position === FINISH;
  setState(finished ? { ...newGame(), started: true } : { ...state, acknowledged: state.acknowledged + 1 });
  dialog.close();
  if (finished) (await board).place(0);
  render();
  status.textContent = finished ? 'Back at the start. Draw a card to play again.' : 'Draw a card when you are ready.';
  action.focus();
});

render();
void board.then(() => {
  boardReady = true;
  render();
  openGift();
});
