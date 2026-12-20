import { CATCHES, rollCatch, type CatchId } from './game';
import { achieve, complete, state, update } from './store';
import { sfx } from './audio';
import { SPONSOR } from './copy';
import { BOBBER, drawScene, sprite } from './art';
import { h, openDialog, reducedMotion } from './ui';

type Phase = 'idle' | 'wait' | 'bite' | 'reel' | 'result';

const HOOK = 0.26;
const HOOK_ASSIST = 0.4;

export function mountFishing(root: HTMLElement) {
  let phase: Phase = 'idle';
  let target: CatchId = 'cod';
  let holding = false;
  let assist = false;
  let misses = 0;
  let timer: number | undefined;
  let frame = 0;
  let hookPos = 0;
  let hookVel = 0;
  let fishPos = 0.5;
  let fishGoal = 0.5;
  let goalTimer = 0;
  let progress = 0.35;
  let lastTime = 0;

  const message = h('p', { class: 'fish-message', role: 'status' }, 'Cast your line. Patience is a resource, and also a joke.');
  const bobber = h('div', { class: 'bobber', 'aria-hidden': 'true', style: `left:${BOBBER.x * 100}%;top:${BOBBER.y * 100}%` }, sprite('bobber', 32));
  const scene = h('canvas', { class: 'scene-canvas', 'aria-hidden': 'true' });
  drawScene(scene);
  const pond = h('div', { class: 'pond' }, scene, bobber);
  const result = h('div', { class: 'catch-card', hidden: true });
  const hookEl = h('div', { class: 'hook-zone' });
  const fishEl = h('div', { class: 'fish-icon', 'aria-hidden': 'true' }, sprite('cod', 32));
  const bar = h('div', { class: 'reel-bar', 'aria-hidden': 'true' }, hookEl, fishEl);
  const meter = h('div', { class: 'reel-meter', 'aria-hidden': 'true' }, h('div', { class: 'reel-fill' }));
  const reelBtn = h('button', { class: 'btn primary reel-btn', hidden: true }, 'Hold to reel', h('span', { class: 'kbd-hint' }, ' (Space)'));
  const castBtn = h('button', { class: 'btn primary', onClick: cast }, 'Cast line');
  const assistBtn = h('button', { class: 'btn assist', 'aria-pressed': 'false', onClick: () => setAssist(!assist) }, 'Assist mode: off');
  const died = h('div', { class: 'died', hidden: true, 'aria-hidden': 'true' }, h('strong', {}, 'SKILL ISSUE'), h('span', {}, 'The fish got away.'));
  const log = h('ul', { class: 'catch-log' });
  const reelStage = h('div', { class: 'reel-stage', hidden: true }, bar, meter);

  function setAssist(value: boolean) {
    assist = value;
    assistBtn.textContent = `Assist mode: ${assist ? 'on' : 'off'}`;
    assistBtn.setAttribute('aria-pressed', String(assist));
    hookEl.style.height = `${(assist ? HOOK_ASSIST : HOOK) * 100}%`;
  }

  function renderLog() {
    const caught = state().fishing.caught;
    const ids = Object.keys(caught) as CatchId[];
    log.replaceChildren(...(ids.length ? ids.map((id) => h('li', {}, sprite(id, 28), ` ${CATCHES[id].name} `, h('em', {}, `x${caught[id]}`)))
      : [h('li', { class: 'empty' }, 'Nothing caught yet. The pond is judging you.')]));
  }

  function setPhase(next: Phase) {
    phase = next;
    castBtn.hidden = next !== 'idle' && next !== 'result';
    castBtn.textContent = next === 'result' ? 'Cast again' : 'Cast line';
    reelBtn.hidden = next !== 'bite' && next !== 'reel';
    reelStage.hidden = next !== 'reel';
    pond.dataset.phase = next;
    result.hidden = next !== 'result';
  }

  function cast() {
    if (phase !== 'idle' && phase !== 'result') return;
    sfx('click');
    target = rollCatch(state().fishing);
    setPhase('wait');
    message.textContent = 'Waiting… (this is the game)';
    timer = window.setTimeout(bite, (reducedMotion() ? 900 : 1200) + Math.random() * 1400);
  }

  function bite() {
    setPhase('bite');
    message.textContent = '❗ Something bit! Hold to reel it in!';
    sfx('bite');
    reelBtn.focus({ preventScroll: true });
    timer = window.setTimeout(() => {
      message.textContent = 'Too slow. It left. It was probably a boot.';
      sfx('error');
      setPhase('idle');
      castBtn.focus({ preventScroll: true });
    }, 2200);
  }

  function startReel() {
    if (phase !== 'bite') return;
    window.clearTimeout(timer);
    setPhase('reel');
    message.textContent = 'Keep the green zone on the fish!';
    hookPos = 0.4;
    hookVel = 0;
    fishPos = 0.5;
    fishGoal = 0.5;
    goalTimer = 0;
    progress = 0.35;
    lastTime = performance.now();
    fishEl.replaceChildren(sprite(target, 32));
    frame = requestAnimationFrame(loop);
  }

  function loop(now: number) {
    if (phase !== 'reel') return;
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const size = assist ? HOOK_ASSIST : HOOK;
    hookVel += (holding ? 2.6 : -2.2) * dt;
    hookVel = Math.max(-1.4, Math.min(1.4, hookVel));
    hookPos += hookVel * dt;
    if (hookPos < 0) { hookPos = 0; hookVel = Math.max(0, hookVel * -0.25); }
    if (hookPos > 1 - size) { hookPos = 1 - size; hookVel = Math.min(0, hookVel * -0.25); }

    goalTimer -= dt;
    if (goalTimer <= 0) {
      fishGoal = Math.random();
      goalTimer = 0.6 + Math.random() * 0.9;
    }
    const speed = 0.38 * CATCHES[target].speed;
    const step = Math.sign(fishGoal - fishPos) * Math.min(Math.abs(fishGoal - fishPos), speed * dt);
    fishPos += step;

    const inside = fishPos >= hookPos && fishPos <= hookPos + size;
    progress += (inside ? 0.24 : -0.15) * dt;
    hookEl.style.bottom = `${hookPos * 100}%`;
    hookEl.style.height = `${size * 100}%`;
    hookEl.classList.toggle('on', inside);
    fishEl.style.bottom = `calc(${fishPos * 100}% - 16px)`;
    (meter.firstElementChild as HTMLElement).style.height = `${Math.max(0, Math.min(1, progress)) * 100}%`;

    if (progress >= 1) return land();
    if (progress <= 0) return lose();
    frame = requestAnimationFrame(loop);
  }

  function land() {
    sfx('catch');
    const info = CATCHES[target];
    update((s) => {
      s.fishing.casts++;
      s.fishing.caught[target] = (s.fishing.caught[target] ?? 0) + 1;
    });
    misses = 0;
    result.replaceChildren(
      sprite(target, 56, 'sprite catch-icon'),
      h('div', {}, h('strong', {}, `You caught: ${info.name}`), h('small', {}, info.line)));
    message.textContent = `You caught: ${info.name}. ${info.line}`;
    setPhase('result');
    renderLog();
    const caught = state().fishing.caught;
    complete('firstfish');
    if (Object.keys(caught).length >= 3) complete('threefish');
    if (target === 'book') complete('book');
    if (target === 'page') complete('page');
    if (target === 'boot') achieve('boot');
    castBtn.focus({ preventScroll: true });
  }

  function lose() {
    sfx('fail');
    achieve('skillissue');
    misses++;
    setPhase('idle');
    died.hidden = false;
    window.setTimeout(() => { died.hidden = true; }, reducedMotion() ? 900 : 1500);
    message.textContent = 'The fish got away. Cast again.';
    if (misses >= 2 && !assist) {
      setAssist(true);
      message.textContent += ' Assist mode enabled. The fish took pity on you.';
    }
    castBtn.focus({ preventScroll: true });
  }

  const down = () => { holding = true; if (phase === 'bite') startReel(); };
  const up = () => { holding = false; };
  reelBtn.addEventListener('pointerdown', (event) => { event.preventDefault(); reelBtn.setPointerCapture?.(event.pointerId); down(); });
  reelBtn.addEventListener('pointerup', up);
  reelBtn.addEventListener('pointercancel', up);
  reelBtn.addEventListener('keydown', (event) => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) down(); } });
  reelBtn.addEventListener('keyup', (event) => { if (event.key === ' ' || event.key === 'Enter') up(); });
  reelBtn.addEventListener('blur', up);

  root.replaceChildren(
    h('section', { class: 'panel fishing-main' },
      h('div', { class: 'fish-scene' }, pond, reelStage, died),
      result, message,
      h('div', { class: 'fish-actions' }, castBtn, reelBtn, assistBtn)),
    h('section', { class: 'panel fishing-log' }, h('h2', {}, 'Catch log'), log,
      h('p', { class: 'fine-print' }, 'Drop rates are unfair on purpose.')));
  setPhase('idle');
  renderLog();

  if (!state().seen.sponsor) {
    update((s) => { s.seen.sponsor = true; });
    sponsor();
  }

  return () => {
    window.clearTimeout(timer);
    cancelAnimationFrame(frame);
    phase = 'idle';
  };
}

function sponsor() {
  let left = 5;
  const skip = h('button', { class: 'btn skip-tiny', hidden: true, onClick: () => { achieve('ad'); close(); } }, 'skip ad ▸');
  const counter = h('span', { class: 'ad-timer' }, `Skip in ${left}`);
  const close = openDialog(() => [
    h('div', { class: 'ad' },
      h('p', { class: 'eyebrow' }, 'Ad · 0:15'),
      h('h2', {}, SPONSOR.title),
      ...SPONSOR.lines.map((line) => h('p', {}, line)),
      h('div', { class: 'ad-foot' }, counter, skip))],
  { dismissible: false, className: 'modal-ad' });
  const tick = window.setInterval(() => {
    left--;
    if (left <= 0) {
      window.clearInterval(tick);
      counter.hidden = true;
      skip.hidden = false;
      skip.focus();
    } else counter.textContent = `Skip in ${left}`;
  }, 1000);
}
