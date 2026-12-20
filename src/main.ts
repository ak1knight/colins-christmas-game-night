import './style.css';
import { mountPass } from './pass';
import { mountTycoon } from './tycoon';
import { mountFishing } from './fishing';
import { mountBench } from './bench';
import { achieve, complete, flush, resetEverything, state, subscribe, tier, update, xp } from './store';
import { setMuted, sfx } from './audio';
import { canUnseal, normalizeCode, unseal } from './seal';
import { COOKIE, CREDITS, DLC_TEASE, END_CARD, LOADING_TIPS, NARRATOR, PASS_TITLE, PATCH_NOTES, REDEEM_NOTE, REVEAL_NOTE, SINCERE_NOTE, STUDIO } from './copy';
import { bindPromptTriggers, consoleBanner, mountTokens, thinking, typeInto } from './ai';
import { MAX_XP, QUESTS, TIER_COUNT, type Mode } from './game';
import { toast } from './toast';
import { cursorCss, icon } from './pass-art';
import { h, openDialog, reducedMotion } from './ui';

type View = 'pass' | Mode;

const app = document.querySelector<HTMLElement>('#app')!;
setMuted(state().muted);
document.documentElement.style.setProperty('--cursor', cursorCss());

// ---------- Shell ----------

const countdown = h('span', { class: 'countdown' });
const muteBtn = h('button', { class: 'btn small', onClick: toggleMute });
const premiumBtn = h('button', { class: 'btn small gold', onClick: () => { setMenu(false); openPremium(); } });
const narratorTyped = h('span', { class: 'narrator-typed' });
const narratorText = h('span', { class: 'narrator-text', 'aria-hidden': 'true' }, narratorTyped);
const regen = h('button', { class: 'regen', 'aria-label': 'Regenerate response', 'data-tip': 'Regenerate response', onClick: () => { achieve('regen'); sfx('click'); nextNarration(); } }, '↻');
const narrator = h('p', { class: 'narrator' }, narratorText, regen);
const studioName = h('span', { class: 'studio' }, STUDIO);
const main = h('main', { class: 'view', id: 'view' });

// Phone shell: a tier chip and menu in the top bar, and a tab bar for the four sections.
const tierChip = h('span', { class: 'tier-chip', 'aria-label': 'Pass progress' });
const menuBtn = h('button', { class: 'menu-btn', 'aria-label': 'Menu', 'aria-expanded': 'false', onClick: () => setMenu(!document.body.classList.contains('menu-open')) }, '☰');
const menuReset = h('button', { class: 'btn small menu-reset', onClick: () => { setMenu(false); reset(); } }, 'Reset progress');
function setMenu(open: boolean) {
  document.body.classList.toggle('menu-open', open);
  menuBtn.setAttribute('aria-expanded', String(open));
}
document.addEventListener('click', (event) => {
  if (document.body.classList.contains('menu-open') && !(event.target as Element).closest('.topbar')) setMenu(false);
});
window.addEventListener('keydown', (event) => { if (event.key === 'Escape') setMenu(false); });

const tabDefs: { id: View; label: string; art: string }[] = [
  { id: 'pass', label: 'Pass', art: 'giftcard' },
  { id: 'tycoon', label: 'Tycoon', art: 'coin' },
  { id: 'fishing', label: 'Fishing', art: 'rod' },
  { id: 'bench', label: 'Bench', art: 'bench' },
];
const tabButtons = new Map<View, HTMLButtonElement>();
const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'Sections' }, ...tabDefs.map((tab) => {
  const button = h('button', { class: 'tab', onClick: () => {
    setMenu(false);
    if (view === tab.id) { window.scrollTo(0, 0); return; }
    sfx('click');
    go(tab.id);
  } }, h('span', { class: 'tab-icon', 'aria-hidden': 'true' }, icon(tab.art, 28)), h('span', { class: 'tab-label' }, tab.label));
  tabButtons.set(tab.id, button);
  return button;
}));
const phone = matchMedia('(max-width: 760px)');

app.append(
  h('header', { class: 'topbar' },
    h('div', { class: 'brand' },
      studioName,
      // On phones the "Season 1: " prefix is dropped to fit the top bar.
      h('h1', {}, ...(PASS_TITLE.includes(': ')
        ? [h('span', { class: 'season' }, PASS_TITLE.slice(0, PASS_TITLE.indexOf(': ') + 2)), PASS_TITLE.slice(PASS_TITLE.indexOf(': ') + 2)]
        : [PASS_TITLE])),
      h('div', { class: 'meta-row' }, countdown, mountTokens())),
    tierChip, menuBtn,
    h('div', { class: 'top-actions' }, premiumBtn, muteBtn),
    menuReset),
  narrator,
  main,
  h('footer', { class: 'foot' },
    h('span', {}, `© ${new Date().getFullYear()} ${STUDIO}. Made by a human `, h('span', { class: 'emdash', 'data-tip': 'Yes, we noticed too.' }, '—'), ' with a chatbot. All wrongs reserved.'),
    h('button', { class: 'linklike', 'data-tip': 'Starts the whole season over. Dramatic.', onClick: reset }, 'Reset progress')),
  tabbar);

function renderChrome() {
  const s = state();
  // The long label is dropped on phones (see .wide), leaving the icon.
  muteBtn.replaceChildren(s.muted ? '🔇' : '🔊', h('span', { class: 'wide' }, s.muted ? ' Unmute' : ' Mute (you coward)'));
  muteBtn.setAttribute('aria-label', s.muted ? 'Unmute' : 'Mute (you coward)');
  muteBtn.setAttribute('aria-pressed', String(s.muted));
  premiumBtn.textContent = s.premium ? '★ Premium ✓' : '★ Get Premium  $9.99';
  premiumBtn.disabled = Boolean(s.premium);
  tierChip.textContent = `Tier ${tier()} · ${xp()} XP`;
  tierChip.setAttribute('aria-label', `Tier ${tier()}, ${xp()} of ${MAX_XP} XP`);
}
subscribe(renderChrome);
renderChrome();

function toggleMute() {
  const muted = !state().muted;
  update((s) => { s.muted = muted; });
  setMuted(muted);
  if (muted) achieve('mute');
  else sfx('click');
}

function reset() {
  openDialog((close) => [
    h('h2', {}, 'Reset all progress?'),
    h('p', {}, 'I apologize for the confusion, but this will erase every tier, item and achievement, including your premium unlock. You will need the code again.'),
    h('div', { class: 'dialog-actions' },
      h('button', { class: 'btn', onClick: close }, 'Never mind'),
      h('button', { class: 'btn danger', onClick: () => { resetEverything(); setMuted(false); update((s) => { s.seen.patch = true; s.seen.cookies = true; }); complete('patch'); close(); go('pass', true); toast('info', 'I’ve reset your progress.', 'Is there anything else I can help you with?'); } }, 'Reset everything')),
  ]);
}

// ---------- Season countdown, narrator, idle ----------

// The season ends when Christmas Day does (local time), and stays ended rather than rolling over to next year.
const SEASON_END = new Date(2026, 11, 26).getTime();

function updateCountdown() {
  const left = SEASON_END - Date.now();
  if (left <= 0) { countdown.textContent = 'Season over (still playable, out of pity)'; return; }
  const days = Math.floor(left / 86400000);
  const hours = Math.floor((left % 86400000) / 3600000);
  countdown.textContent = `Season ends in ${days}d ${hours}h`;
}
updateCountdown();
window.setInterval(updateCountdown, 60000);

let narratorIndex = 0;
function nextNarration() {
  typeInto(narratorTyped, NARRATOR[narratorIndex++ % NARRATOR.length]);
}
nextNarration();
window.setInterval(nextNarration, 14000);

let idleTimer: number | undefined;
function bumpIdle() {
  window.clearTimeout(idleTimer);
  document.title = `${PASS_TITLE}`;
  idleTimer = window.setTimeout(() => { achieve('grass'); document.title = `${PASS_TITLE} (generating…)`; }, 120000);
}
['pointerdown', 'keydown'].forEach((name) => window.addEventListener(name, bumpIdle, { passive: true }));
bumpIdle();

// Tooltip hovering earns an achievement.
let tipTimer: number | undefined;
document.addEventListener('mouseover', (event) => {
  const tip = (event.target as HTMLElement).closest?.('[data-tip]');
  window.clearTimeout(tipTimer);
  if (tip) tipTimer = window.setTimeout(() => achieve(tip.classList.contains('emdash') ? 'emdash' : 'tooltip'), 700);
});

const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let konamiAt = 0;
window.addEventListener('keydown', (event) => {
  konamiAt = event.key === konami[konamiAt] ? konamiAt + 1 : event.key === konami[0] ? 1 : 0;
  if (konamiAt === konami.length) { konamiAt = 0; achieve('konami'); }
});

// ---------- Routing and loading screens ----------

let view: View = 'pass';
let lastMode: Mode | undefined;
let disposeView: (() => void) | undefined;
let loadingTimer: number | undefined;

function mount(next: View) {
  disposeView?.();
  view = next;
  main.dataset.view = next;
  document.body.dataset.view = next;
  for (const [id, button] of tabButtons) {
    button.classList.toggle('active', id === next);
    if (id === next) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  }
  main.replaceChildren();
  const body = h('div', { class: 'view-body' });
  if (next === 'pass') {
    main.append(body);
    disposeView = mountPass(body, { play: (mode) => go(mode), premium: () => openPremium(), claim: openReveal });
    return;
  }
  lastMode = next;
  const titles: Record<Mode, string> = { tycoon: 'Gift Card Tycoon', fishing: 'Gone Fishin’', bench: 'The Workbench' };
  const nextQuest = h('p', { class: 'next-quest' });
  const showNextQuest = () => {
    const quest = QUESTS.find((q) => q.mode === next && !state().quests.includes(q.id));
    nextQuest.textContent = quest ? `Next quest: ${quest.title} (+${quest.xp} XP)` : 'Every quest here is done. Go touch grass.';
  };
  showNextQuest();
  const stopNextQuest = subscribe(showNextQuest);
  main.append(
    h('div', { class: 'mode-head' },
      h('button', { class: 'btn', onClick: () => go('pass') }, '‹ Back to the Pass'),
      h('h2', {}, titles[next])),
    nextQuest,
    body);
  const stopGame = next === 'tycoon' ? mountTycoon(body) : next === 'fishing' ? mountFishing(body) : mountBench(body, () => go('pass'));
  disposeView = () => { stopNextQuest(); stopGame(); };
  main.querySelector<HTMLElement>('.mode-head h2')!.tabIndex = -1;
}

function arrive(next: View) {
  const from = lastMode;
  mount(next);
  window.scrollTo(0, 0);
  // Coming back from a game, put keyboard focus on that game's Play button.
  const back = next === 'pass' && from ? main.querySelector<HTMLElement>(`[data-key="play-${from}"]`) : null;
  (back ?? main.querySelector<HTMLElement>('h2'))?.focus({ preventScroll: true });
}

function go(next: View, instant = false) {
  window.clearTimeout(loadingTimer);
  document.querySelector('.loading')?.remove();
  if (instant) { mount(next); return; }
  // Tabs switch instantly on phones; the loading-screen gags are for bigger screens.
  if (phone.matches) { arrive(next); return; }
  const tip = LOADING_TIPS[Math.floor(Math.random() * LOADING_TIPS.length)];
  const overlay = h('div', { class: 'loading', role: 'status' },
    h('div', { class: 'spinner', 'aria-hidden': 'true' }),
    h('strong', {}, 'Loading…'),
    h('p', {}, tip),
    h('small', { class: 'fine-print' }, 'Tap anywhere to skip'));
  const finish = () => {
    window.clearTimeout(loadingTimer);
    overlay.remove();
    arrive(next);
  };
  overlay.addEventListener('click', finish);
  document.body.append(overlay);
  loadingTimer = window.setTimeout(finish, reducedMotion() ? 350 : next === 'pass' ? 300 : 800);
}

// ---------- Premium ----------

async function applyCode(code: string): Promise<boolean> {
  const gift = await unseal(code);
  if (!gift) return false;
  update((s) => { s.premium = normalizeCode(code); });
  sfx('tier');
  achieve('premium');
  toast('tier', 'PREMIUM PASS UNLOCKED', 'Thank you for your purchase. Total: $0.00.');
  return true;
}

function openPremium() {
  if (state().premium) return;
  const input = h('input', { id: 'code', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', placeholder: 'XXXX-XXXX-XXXX', 'aria-describedby': 'code-feedback' });
  const feedback = h('p', { class: 'feedback', id: 'code-feedback', role: 'status' }, canUnseal ? '' : 'This page needs HTTPS or localhost to check codes. Open the link from the card.');
  const submit = h('button', { class: 'btn gold', type: 'submit' }, 'Redeem');
  openDialog((close) => [
    h('h2', {}, '★ Premium Pass'),
    h('p', {}, h('s', {}, '$9.99'), ' ', h('strong', {}, '$0.00'), ' with the code on your card.'),
    h('p', { class: 'fine-print' }, 'Includes: all premium rewards. Excludes: refunds, dignity.'),
    h('form', {
      class: 'code-form',
      onSubmit: async (event) => {
        event.preventDefault();
        submit.disabled = true;
        feedback.textContent = 'Checking your code…';
        if (await applyCode(input.value)) { close(); return; }
        sfx('error');
        feedback.textContent = 'That code did not work. Check the card for typos.';
        submit.disabled = false;
        input.select();
      },
    }, h('label', { for: 'code' }, 'Premium code'), input, submit),
    feedback,
    h('button', { class: 'btn', onClick: close }, 'Maybe later'),
  ]);
  input.focus();
}

// ---------- Reveal ----------

let revealing = false;

async function openReveal() {
  if (revealing) return;
  revealing = true;
  try { await runReveal(); } finally { revealing = false; }
}

async function runReveal() {
  const s = state();
  if (!s.premium || tier() < TIER_COUNT) return;
  const gift = await unseal(s.premium);
  if (!gift) {
    // The saved code no longer opens the seal (for example it was re-sealed). Let the player type it again.
    update((draft) => { draft.premium = null; });
    toast('info', 'Your saved code stopped working', 'Type the code from the card again.');
    openPremium();
    return;
  }
  if (!s.claimed) await thinking();
  update((draft) => { draft.claimed = true; });
  sfx('tier');
  const copy = h('button', { class: 'btn', onClick: async () => {
    try { await navigator.clipboard.writeText(gift); copy.textContent = 'Copied ✔'; } catch { copy.textContent = 'Select and copy it by hand'; }
  } }, 'Copy code');
  openDialog((close) => [
    h('p', { class: 'eyebrow' }, 'Tier 10 · Premium reward'),
    h('div', { class: 'reveal-art' }, icon('giftcard', 96)),
    h('h2', {}, '$50 Game Haven Gift Card'),
    h('p', {}, REVEAL_NOTE),
    h('output', { class: 'gift-code', 'aria-label': 'Gift card code' }, gift),
    h('div', { class: 'dialog-actions' }, copy),
    h('p', {}, REDEEM_NOTE),
    h('p', { class: 'fine-print' }, 'Your code stays here. Come back to this page anytime and press “View your code”.'),
    h('div', { class: 'dialog-actions' },
      h('button', { class: 'btn primary', onClick: () => { close(); credits(); } }, 'Roll credits'),
      h('button', { class: 'btn', onClick: close }, 'Close'),
      h('button', { class: 'btn small', onClick: (event) => { achieve('optimal'); (event.currentTarget as HTMLElement).textContent = 'Gift is already optimal.'; } }, '↻ Regenerate gift')),
  ], { className: 'modal-reveal' });
}

function credits() {
  const rolling = h('div', { class: 'credits-roll' },
    h('h2', {}, PASS_TITLE),
    ...CREDITS.map(([role, who]) => h('p', {}, h('small', {}, role), h('strong', {}, who))),
    h('p', { class: 'dlc' }, DLC_TEASE),
    h('p', { class: 'fine-print' }, END_CARD));
  const loot = h('button', { class: 'btn', onClick: () => {
    loot.disabled = true;
    loot.textContent = 'Just kidding. 😇 Nothing costs $0.99 here.';
    sfx('craft');
  } }, 'Open another loot box ($0.99)');
  const stage = h('div', { class: 'credits' }, rolling);
  let ended = false;
  const skip = h('button', { class: 'btn' }, reducedMotion() ? 'Close' : 'Skip to the end');
  // However the credits end (they finish, or get skipped), the last thing on screen is the note from Alex.
  const showNote = () => {
    if (ended) return;
    ended = true;
    loot.remove();
    stage.classList.add('ended');
    stage.replaceChildren(h('div', { class: 'credits-note' }, note()));
    skip.textContent = 'Close';
  };
  rolling.addEventListener('animationend', showNote);
  if (reducedMotion()) rolling.append(note());
  openDialog((close) => {
    skip.addEventListener('click', () => { if (ended || reducedMotion()) close(); else showNote(); });
    return [stage, h('div', { class: 'dialog-actions credits-actions' }, loot, skip)];
  }, { className: 'modal-credits' });
}

function note() {
  return h('div', { class: 'note' }, ...SINCERE_NOTE.map((line) => h('p', {}, line)));
}

// ---------- Startup ----------

function showPatchNotes() {
  if (state().seen.patch) { cookieBanner(); return; }
  openDialog((close) => [
    h('p', { class: 'eyebrow' }, `${STUDIO} presents`),
    h('h2', {}, `${PASS_TITLE} · Patch 1.0.0`),
    h('ul', { class: 'patch' }, ...PATCH_NOTES.map((line) => h('li', {}, line))),
    h('div', { class: 'sticky-foot' }, h('button', { class: 'btn primary', onClick: close }, 'Okay, I “read” it')),
  ], {
    className: 'modal-patch',
    dismissible: false,
    onClose: () => {
      update((s) => { s.seen.patch = true; });
      complete('patch');
      cookieBanner();
    },
  });
}

function cookieBanner() {
  if (state().seen.cookies) return;
  let step = 0;
  const text = h('p', {}, COOKIE.body);
  const reject = h('button', { class: 'btn', onClick: () => {
    if (step < COOKIE.rejectSteps.length) {
      text.textContent = COOKIE.rejectSteps[step++];
      reject.textContent = step < COOKIE.rejectSteps.length ? 'Reject all (really)' : 'Okay';
      sfx('click');
      return;
    }
    done();
    achieve('cookies');
  } }, 'Reject all');
  const banner = h('section', { class: 'cookies', 'aria-label': 'Cookie preferences' },
    h('strong', {}, COOKIE.title), text,
    h('div', { class: 'dialog-actions' }, reject, h('button', { class: 'btn primary', onClick: done }, 'Accept all')));
  function done() {
    update((s) => { s.seen.cookies = true; });
    banner.remove();
  }
  document.body.append(banner);
}

// The QR code carries the unlock code in the #fragment so it never reaches a server log.
async function readCodeFromLink() {
  const match = /(?:^#|&)code=([^&]+)/.exec(location.hash);
  if (!match) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (state().premium) return;
  let code = match[1];
  try { code = decodeURIComponent(code); } catch { /* a stray % in the link: try the raw text */ }
  if (!(await applyCode(code))) toast('info', 'That QR code did not unlock Premium', 'Press “Get Premium” and type the code from the card.');
}

window.addEventListener('beforeunload', flush);
bindPromptTriggers(studioName);
consoleBanner();
mount('pass');
showPatchNotes();
void readCodeFromLink();

if (import.meta.env.DEV) {
  // Console helpers for testing: __pass.xp(400) completes quests until that XP is reached.
  (window as unknown as Record<string, unknown>).__pass = {
    unlock: (code: string) => applyCode(code),
    finish: () => import('./game').then(({ QUESTS }) => QUESTS.forEach((q) => complete(q.id))),
    reset: resetEverything,
    view: () => view,
  };
}
