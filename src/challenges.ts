import {
  clueIds, clues, courierPosition, courierTargets, COURIER_SHOTS, inLandingZone,
  LOCK_TRIES, memoryDeck, MEMORY_MISSES, memorySymbols, unlockStudy, type ClueId,
} from './game';
import { mountRoom } from './room';

type Outcome = () => void;
type Announce = (message: string) => void;

export function mountMemory(root: HTMLElement, win: Outcome, announce: Announce) {
  root.innerHTML = `
    <p class="instructions">Turn over two cards at a time. Match all six pairs before using up eight misses.</p>
    <div class="challenge-stats">
      <span id="pairs"></span><span id="misses"></span>
    </div>
    <div class="memory-grid" aria-label="Memory cards"></div>
    <p class="feedback" id="memory-feedback"></p>
    <button class="primary retry" id="memory-retry" hidden>Shuffle and retry</button>`;

  const grid = root.querySelector<HTMLElement>('.memory-grid')!;
  const pairs = root.querySelector<HTMLElement>('#pairs')!;
  const misses = root.querySelector<HTMLElement>('#misses')!;
  const feedback = root.querySelector<HTMLElement>('#memory-feedback')!;
  const retry = root.querySelector<HTMLButtonElement>('#memory-retry')!;
  let deck: number[];
  let buttons: HTMLButtonElement[];
  let matched: Set<number>;
  let first: number | null;
  let remaining: number;
  let turnTimer: number | undefined;

  function show(index: number, face: 'down' | 'up' | 'matched') {
    const card = buttons[index];
    const symbol = memorySymbols[deck[index]];
    card.dataset.face = face;
    card.textContent = face === 'down' ? '✦' : symbol.icon;
    card.setAttribute('aria-label', `Card ${index + 1}, ${face === 'down' ? 'face down' : symbol.name + (face === 'matched' ? ', matched' : '')}`);
    card.setAttribute('aria-disabled', String(face !== 'down' || remaining === 0));
  }

  function score() {
    pairs.textContent = `${matched.size / 2} of 6 pairs`;
    misses.textContent = `${remaining} ${remaining === 1 ? 'miss' : 'misses'} left`;
  }

  function turn(index: number) {
    if (turnTimer !== undefined || remaining === 0 || first === index || matched.has(index)) return;
    show(index, 'up');
    const symbol = memorySymbols[deck[index]].name;
    if (first === null) {
      first = index;
      announce(`Card ${index + 1}: ${symbol}.`);
      return;
    }

    const previous = first;
    first = null;
    if (deck[previous] === deck[index]) {
      matched.add(previous).add(index);
      show(previous, 'matched');
      show(index, 'matched');
      score();
      feedback.textContent = `Matched the ${symbol} pair.`;
      announce(`${feedback.textContent} ${pairs.textContent}.`);
      if (matched.size === deck.length) win();
      return;
    }

    remaining--;
    score();
    feedback.textContent = `${memorySymbols[deck[previous]].name} and ${symbol}: no match.`;
    announce(`${feedback.textContent} ${misses.textContent}.`);
    turnTimer = window.setTimeout(() => {
      turnTimer = undefined;
      show(previous, 'down');
      show(index, 'down');
      if (remaining > 0) return;
      feedback.textContent = 'You’re out of misses. Ready for a fresh shuffle?';
      announce(feedback.textContent);
      buttons.forEach((button) => button.setAttribute('aria-disabled', 'true'));
      retry.hidden = false;
      retry.focus();
    }, 1000);
  }

  function reset() {
    deck = memoryDeck();
    matched = new Set();
    first = null;
    remaining = MEMORY_MISSES;
    retry.hidden = true;
    feedback.textContent = '';
    buttons = deck.map((_, index) => {
      const button = document.createElement('button');
      button.className = 'memory-card';
      button.type = 'button';
      button.addEventListener('click', () => turn(index));
      return button;
    });
    grid.replaceChildren(...buttons);
    buttons.forEach((_, index) => show(index, 'down'));
    score();
  }

  retry.addEventListener('click', () => {
    reset();
    announce('Fresh shuffle. Eight misses left.');
    buttons[0].focus();
  });
  reset();
  return () => window.clearTimeout(turnTimer);
}

export function mountCourier(root: HTMLElement, win: Outcome, announce: Announce) {
  root.innerHTML = `
    <p class="instructions">Send the parcel when it crosses the gold landing zone. Make three deliveries in five shots.</p>
    <div class="challenge-stats">
      <span id="deliveries"></span><span id="shots"></span>
    </div>
    <div class="runway" aria-hidden="true">
      <div class="landing-zone"></div><div class="parcel-marker"></div>
    </div>
    <div class="courier-actions">
      <button class="primary" id="send-parcel">Start the sleigh</button>
      <button class="quiet" id="choose-precision" aria-pressed="false">Use untimed mode</button>
    </div>
    <div class="precision" hidden>
      <label for="parcel-distance">Landing distance</label>
      <input id="parcel-distance" type="range" min="0" max="100" value="0" step="1">
      <output for="parcel-distance" id="distance-readout"></output>
    </div>
    <p class="feedback" id="courier-feedback"></p>`;

  const button = root.querySelector<HTMLButtonElement>('#send-parcel')!;
  const mode = root.querySelector<HTMLButtonElement>('#choose-precision')!;
  const precision = root.querySelector<HTMLElement>('.precision')!;
  const distance = root.querySelector<HTMLInputElement>('#parcel-distance')!;
  const readout = root.querySelector<HTMLOutputElement>('#distance-readout')!;
  const marker = root.querySelector<HTMLElement>('.parcel-marker')!;
  const zone = root.querySelector<HTMLElement>('.landing-zone')!;
  const deliveries = root.querySelector<HTMLElement>('#deliveries')!;
  const shots = root.querySelector<HTMLElement>('#shots')!;
  const feedback = root.querySelector<HTMLElement>('#courier-feedback')!;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let delivered = 0;
  let remaining = COURIER_SHOTS;
  let position = 0;
  let frame = 0;
  let startedAt = 0;
  let running = false;
  let failed = false;
  let untimed = false;

  function target() {
    return courierTargets[delivered];
  }

  function markerAt(value: number) {
    position = value;
    marker.style.left = `${value}%`;
  }

  function render() {
    deliveries.textContent = `${delivered} of 3 delivered`;
    shots.textContent = `${remaining} ${remaining === 1 ? 'shot' : 'shots'} left`;
    const { center, width } = target();
    zone.style.left = `${center - width / 2}%`;
    zone.style.width = `${width}%`;
    button.textContent = untimed || running ? 'Send parcel' : 'Start the sleigh';
    if (failed) button.textContent = 'Retry deliveries';
    mode.textContent = untimed ? 'Use timing mode' : 'Use untimed mode';
    mode.setAttribute('aria-pressed', String(untimed));
    precision.hidden = !untimed;
    distance.disabled = failed;
    readout.textContent = `${distance.value} meters. Aim for ${center} meters.`;
  }

  function tick(now: number) {
    const pace = now - startedAt;
    const elapsed = reduced.matches ? Math.floor(pace / 95) * 95 : pace;
    markerAt(courierPosition(Math.max(0, elapsed), target().legMs));
    frame = window.requestAnimationFrame(tick);
  }

  function reset() {
    window.cancelAnimationFrame(frame);
    delivered = 0;
    remaining = COURIER_SHOTS;
    failed = false;
    running = false;
    distance.value = '0';
    markerAt(0);
    feedback.textContent = '';
    render();
  }

  mode.addEventListener('click', () => {
    if (running) {
      window.cancelAnimationFrame(frame);
      running = false;
    }
    untimed = !untimed;
    distance.value = '0';
    markerAt(0);
    render();
    announce(untimed ? 'Untimed mode. Set a landing distance, then send a parcel.' : 'Timing mode. Start the sleigh when ready.');
  });
  distance.addEventListener('input', () => {
    markerAt(distance.valueAsNumber);
    render();
  });

  button.addEventListener('click', () => {
    if (failed) {
      reset();
      announce('New delivery route. Five shots left.');
      return;
    }
    if (!untimed && !running) {
      running = true;
      startedAt = performance.now();
      frame = window.requestAnimationFrame(tick);
      render();
      return;
    }

    remaining--;
    const landed = inLandingZone(position, target());
    if (landed) delivered++;
    if (delivered === courierTargets.length) {
      window.cancelAnimationFrame(frame);
      win();
      return;
    }

    failed = remaining < courierTargets.length - delivered;
    feedback.textContent = landed ? 'Parcel delivered!' : 'Missed the landing zone.';
    if (failed) {
      window.cancelAnimationFrame(frame);
      running = false;
      feedback.textContent += ' Too few shots left for the remaining deliveries.';
    } else if (running) {
      startedAt = performance.now();
      markerAt(0);
    }
    render();
    announce(`${feedback.textContent} ${deliveries.textContent}. ${shots.textContent}.`);
  });

  reset();
  return () => window.cancelAnimationFrame(frame);
}

export function mountStudy(root: HTMLElement, win: Outcome, announce: Announce) {
  root.innerHTML = `
    <p class="story">The fire has burned low and the house is asleep. Somewhere in this study, a brass-bound chest holds the last present of the night. Look closely at everything the candlelight touches, then turn the lock.</p>
    <div class="study-layout">
      <div>
        <div class="room-view" aria-label="Miniature Christmas study">
          <p class="room-fallback">Inspect the objects below to search the study.</p>
        </div>
        <div class="inspect-actions" aria-label="Inspect objects">
          ${clueIds.map((id) => `<button class="quiet inspect" data-clue="${id}">Inspect ${clues[id].label.toLowerCase()}</button>`).join('')}
        </div>
      </div>
      <div class="study-tools">
        <details class="journal" open>
          <summary>Clue notebook <span id="clue-count">0 of 4</span></summary>
          <ul id="journal-entries"><li>Inspect the room to collect clues.</li></ul>
        </details>
        <form id="lock-form" novalidate>
          <label for="lock-code">Chest lock code</label>
          <div class="lock-entry">
            <input id="lock-code" type="text" inputmode="numeric" autocomplete="off" maxlength="3" pattern="[0-9]{3}" placeholder="000" aria-describedby="lock-feedback">
            <button class="primary" type="submit">Try code</button>
          </div>
        </form>
        <p class="feedback" id="lock-feedback">The chest waits in the corner. 3 tries left.</p>
        <button class="primary retry" id="lock-retry" hidden>Reset the lock</button>
      </div>
    </div>`;

  const view = root.querySelector<HTMLElement>('.room-view')!;
  const form = root.querySelector<HTMLFormElement>('#lock-form')!;
  const code = root.querySelector<HTMLInputElement>('#lock-code')!;
  const feedback = root.querySelector<HTMLElement>('#lock-feedback')!;
  const retry = root.querySelector<HTMLButtonElement>('#lock-retry')!;
  const journal = root.querySelector<HTMLDetailsElement>('.journal')!;
  const found = new Set<ClueId>();
  let tries = LOCK_TRIES;

  function inspect(id: ClueId) {
    found.add(id);
    journal.open = true;
    root.querySelector<HTMLElement>(`[data-clue="${id}"]`)!.dataset.found = 'true';
    root.querySelector('#clue-count')!.textContent = `${found.size} of ${clueIds.length}`;
    root.querySelector('#journal-entries')!.innerHTML = clueIds.filter((key) => found.has(key)).map((key) =>
      `<li><strong>${clues[key].label}</strong> ${clues[key].note}</li>`,
    ).join('');
    room.setProgress(found.size, clueIds.length);
    if (found.size === clueIds.length && tries === LOCK_TRIES) {
      feedback.textContent = 'Every clue is in your notebook. The chest’s brass lock gleams in the candlelight.';
    }
    announce(`${clues[id].label}. ${clues[id].note}`);
  }

  for (const id of clueIds) {
    root.querySelector(`[data-clue="${id}"]`)!.addEventListener('click', () => inspect(id));
  }
  const room = mountRoom(view, inspect);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (tries === 0) return;
    const guess = code.value.trim();
    if (!/^\d{3}$/.test(guess)) {
      feedback.textContent = 'Enter three digits.';
      announce(feedback.textContent);
      code.focus();
      return;
    }
    if (unlockStudy(guess)) {
      win();
      return;
    }
    tries--;
    feedback.textContent = tries === 0 ? 'The lock jams with a dull clunk. Reset it to try again. Your clues stay in the notebook.' : `The dials click, but the lock holds fast. ${tries} ${tries === 1 ? 'try' : 'tries'} left.`;
    announce(feedback.textContent);
    if (tries === 0) {
      form.hidden = true;
      retry.hidden = false;
      retry.focus();
    } else {
      code.focus();
      code.select();
    }
  });
  retry.addEventListener('click', () => {
    tries = LOCK_TRIES;
    form.hidden = false;
    retry.hidden = true;
    code.value = '';
    feedback.textContent = 'The lock springs free again. 3 tries left.';
    announce('Lock reset. Three tries left.');
    code.focus();
  });

  return room.dispose;
}
