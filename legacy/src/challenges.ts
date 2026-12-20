import {
  clueIds, clues, courierPosition, courierTargets, COURIER_SHOTS, inLandingZone,
  LOCK_TRIES, memoryDeck, MEMORY_MISSES, memorySymbols, nextRoute, stationDigits, stations, type Station, type ClueId,
} from './game';
import { mountRoom } from './room';
import type { CourierView, MemoryView } from './venues';

type Outcome = (rewardDelay?: number) => void;
type Announce = (message: string) => void;

export function mountMemory(root: HTMLElement, win: Outcome, announce: Announce, view?: MemoryView) {
  root.innerHTML = `
    <p class="instructions">Each pair has one bell and one bow. Find six pairs before eight misses.</p>
    <div class="challenge-stats">
      <span id="pairs"></span><span id="misses"></span>
    </div>
    <div class="memory-grid" aria-label="Memory cards"></div>
    <p class="feedback" id="memory-feedback"></p>
    <div class="courier-actions" id="wager" hidden>
      <button class="quiet" id="accept-miss">Take one miss</button>
      <button class="primary" id="third-flip">🎀 Spend ribbon · third flip</button>
    </div>
    <button class="primary retry" id="memory-retry" hidden>Shuffle and retry</button>`;

  const grid = root.querySelector<HTMLElement>('.memory-grid')!;
  const pairs = root.querySelector<HTMLElement>('#pairs')!;
  const misses = root.querySelector<HTMLElement>('#misses')!;
  const feedback = root.querySelector<HTMLElement>('#memory-feedback')!;
  const retry = root.querySelector<HTMLButtonElement>('#memory-retry')!;
  let deck: number[];
  let buttons: HTMLButtonElement[];
  let matched: Set<number>;
  const wager = root.querySelector<HTMLElement>('#wager')!;
  let seals: boolean[];
  let revealed: number[] = [];
  let bonus = true;
  let introducedRibbon = false;
  let remaining: number;
  let turnTimer: number | undefined;

  function show(index: number, face: 'down' | 'up' | 'matched') {
    const card = buttons[index];
    const symbol = memorySymbols[deck[index]];
    card.dataset.face = face;
    const seal = seals[index] ? 'bell' : 'bow';
    card.textContent = face === 'down' ? (seals[index] ? '🔔' : '🎀') : symbol.icon;
    card.setAttribute('aria-label', `Card ${index + 1}, ${seal} seal, ${face === 'down' ? 'face down' : symbol.name + (face === 'matched' ? ', matched' : '')}`);
    card.setAttribute('aria-disabled', String(face !== 'down' || remaining === 0));
    view?.showCard(index, face, deck[index], seals[index]);
  }

  function score() {
    pairs.textContent = `${matched.size / 2} of 6 pairs`;
    misses.textContent = `${remaining} ${remaining === 1 ? 'miss' : 'misses'} left`;
  }

  function miss(cost: number, immediately = false) {
    remaining = Math.max(0, remaining - cost);
    wager.hidden = true;
    score();
    feedback.textContent = cost === 1 ? 'No match. One miss spent.' : 'Three different symbols. Two misses spent.';
    announce(`${feedback.textContent} ${misses.textContent}.`);
    const clearCards = () => {
      turnTimer = undefined;
      revealed.forEach((index) => show(index, 'down'));
      revealed = [];
      if (remaining) return;
      buttons.forEach(button => button.setAttribute('aria-disabled', 'true'));
      feedback.textContent = 'Out of misses. Shuffle for a new board.';
      announce(feedback.textContent);
      retry.hidden = false;
      retry.focus();
    };
    if (immediately) clearCards();
    else turnTimer = window.setTimeout(clearCards, 900);
  }

  function turn(index: number) {
    if (turnTimer !== undefined || !remaining || revealed.includes(index) || matched.has(index)) return;
    if (!wager.hidden) {
      miss(1, true);
      if (!remaining) return;
      feedback.textContent = 'One miss spent. New turn.';
    }
    show(index, 'up');
    const partner = revealed.find((other) => deck[other] === deck[index]);
    revealed.push(index);
    if (partner !== undefined) {
      matched.add(partner).add(index);
      revealed.forEach((other) => show(other, matched.has(other) ? 'matched' : 'down'));
      revealed = [];
      score();
      feedback.textContent = `Matched the ${memorySymbols[deck[index]].name} pair!`;
      announce(`${feedback.textContent} ${pairs.textContent}.`);
      if (matched.size === deck.length) {
        const delay = view?.flipDuration() ?? 0;
        win(delay ? delay + 32 : 0);
      }
    } else if (revealed.length === 1) {
      announce(buttons[index].getAttribute('aria-label')!);
    } else if (bonus && revealed.length === 2) {
      wager.hidden = false;
      feedback.textContent = introducedRibbon ? 'Flip another card for a new turn, or spend your ribbon.'
        : 'Flip another card to take one miss and start a turn. Or spend your ribbon: match either card for free, or spend two misses.';
      introducedRibbon = true;
      announce(feedback.textContent);

    } else {
      miss(revealed.length === 3 ? 2 : 1);
    }
  }

  root.querySelector('#accept-miss')!.addEventListener('click', () => {
    buttons[revealed[0]].focus({ preventScroll: true });
    miss(1);
  });
  root.querySelector('#third-flip')!.addEventListener('click', () => {
    bonus = false;
    wager.hidden = true;
    feedback.textContent = 'Choose a third card to match either revealed symbol.';
    announce(feedback.textContent);
    buttons.find((_, index) => !revealed.includes(index) && !matched.has(index))?.focus({ preventScroll: true });
  });

  function reset() {
    deck = memoryDeck();
    matched = new Set();
    revealed = [];
    wager.hidden = true;
    bonus = true;
    introducedRibbon = false;
    const firstSeals = new Map<number, boolean>();
    seals = deck.map((symbol) => {
      if (firstSeals.has(symbol)) return !firstSeals.get(symbol);
      const bell = Math.random() < 0.5;
      firstSeals.set(symbol, bell);
      return bell;
    });
    remaining = MEMORY_MISSES;
    retry.hidden = true;
    feedback.textContent = '';
    buttons = deck.map((_, index) => {
      const button = document.createElement('button');
      button.className = 'memory-card';
      button.type = 'button';
      button.addEventListener('click', () => turn(index));
      button.addEventListener('focus', () => view?.focusCard(index));
      button.addEventListener('blur', () => view?.focusCard(null));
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
  view?.bindCards(turn);
  view?.mountUi(root);
  reset();
  return () => window.clearTimeout(turnTimer);
}

export function mountCourier(root: HTMLElement, win: Outcome, announce: Announce, view?: CourierView) {
  root.innerHTML = `
    <p class="instructions courier-fallback">The pale marker previews your first landing. Miss the first toss for a free resend. Parcels slide six meters in the direction of travel. Make three deliveries in five shots.</p>
    <p class="instructions courier-scene"></p>
    <div class="challenge-stats">
      <span id="deliveries"></span><span id="shots"></span>
    </div>
    <div class="runway" aria-hidden="true">
      <div class="landing-zone"></div><div class="release-guide" hidden></div><div class="landing-mark" hidden></div><div class="parcel-marker"></div>
    </div>
    <div class="courier-actions">
      <button class="primary" id="send-parcel">Start the sleigh</button>
      <button class="quiet" id="choose-precision" aria-pressed="false">Use untimed mode</button>
    </div>
    <button class="quiet" id="basket" aria-pressed="false">Raise basket · double catch area</button>
    <div class="precision" hidden>
      <label for="parcel-distance">Release distance</label>
      <input id="parcel-distance" type="range" min="0" max="100" value="0" step="1">
      <label>Travel direction <select id="direction"><option value="1">Outbound →</option><option value="-1">Inbound ←</option></select></label>
      <output for="parcel-distance" id="distance-readout"></output>
    </div>
    <p class="feedback" id="courier-feedback"></p>`;

  const sceneHint = root.querySelector<HTMLElement>('.courier-scene')!;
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
  const basket = root.querySelector<HTMLButtonElement>('#basket')!;
  const directionSelect = root.querySelector<HTMLSelectElement>('#direction')!;
  let basketState: 'ready' | 'raised' | 'spent' = 'ready';
  let direction = 1;
  let practice = true;
  const guide = root.querySelector<HTMLElement>('.release-guide')!;
  const mark = root.querySelector<HTMLElement>('.landing-mark')!;
  let sliding = false;
  let delivered = 0;
  let remaining = COURIER_SHOTS;
  let position = 0;
  let frame = 0;
  let startedAt = 0;
  let running = false;
  let failed = false;
  let untimed = false;

  function target() {
    const stop = courierTargets[delivered];
    return { ...stop, width: stop.width * (basketState === 'raised' ? 2 : 1) };
  }

  function landing() {
    return position + 6 * direction;
  }

  function markerAt(value: number) {
    position = value;
    marker.style.left = `${value}%`;
    view?.moveSleigh(value);
    guide.hidden = !practice;
    guide.style.opacity = '1';
    guide.style.left = `${landing()}%`;
    view?.aimGuide(guide.hidden ? null : landing());
  }

  function score() {
    deliveries.textContent = `${delivered} of 3 delivered`;
    shots.textContent = `${remaining} ${remaining === 1 ? 'shot' : 'shots'} left`;
  }

  function render() {
    score();
    markerAt(position);
    const { center, width } = target();
    zone.style.left = `${center - width / 2}%`;
    zone.style.width = `${width}%`;
    view?.showLandingZone(center, width);
    view?.raiseBasket(center, basketState === 'raised');
    basket.textContent = basketState === 'spent' ? 'Basket used' : basketState === 'raised' ? 'Lower basket · save for later' : 'Raise basket · double catch area';
    basket.disabled = failed || sliding || basketState === 'spent';
    basket.setAttribute('aria-pressed', String(basketState === 'raised'));
    sceneHint.textContent = failed ? 'Select the sled or runway to try again.'
      : untimed ? 'Choose a release spot and direction. Select the sled to send the gift six meters farther.'
      : running ? 'Release six meters early so the gift slides into the gold zone.'
      : 'Select the sled or runway to start. Gifts slide six meters. Reach three snowmen in five shots.';
    if (practice && !sliding) sceneHint.textContent += ' The pale marker previews your landing. Miss this first toss and try again for free.';
    button.textContent = untimed || running ? 'Send parcel' : 'Start the sleigh';
    if (failed) button.textContent = 'Retry deliveries';
    mode.textContent = untimed ? 'Use timing mode' : 'Use untimed mode';
    mode.setAttribute('aria-pressed', String(untimed));
    precision.hidden = !untimed;
    distance.disabled = failed || sliding;
    directionSelect.disabled = failed || sliding;
    mode.disabled = sliding;
    button.disabled = sliding;
    readout.textContent = `Release at ${position} m → land at ${landing()} m. Catch area ${(center - width / 2).toFixed(1)}–${(center + width / 2).toFixed(1)} m.`;
  }

  function tick(now: number) {
    const pace = Math.max(0, now - startedAt);
    const elapsed = reduced.matches ? Math.floor(pace / 95) * 95 : pace;
    direction = elapsed % (2 * target().legMs) < target().legMs ? 1 : -1;
    markerAt(courierPosition(Math.max(0, elapsed), target().legMs));
    frame = window.requestAnimationFrame(tick);
  }

  function reset() {
    window.cancelAnimationFrame(frame);
    delivered = 0;
    basketState = 'ready';
    practice = true;
    mark.hidden = true;
    view?.landingMark(null);
    sliding = false;
    direction = 1;
    directionSelect.value = '1';
    view?.moveParcel(null);
    view?.showDelivered(0);
    remaining = COURIER_SHOTS;
    failed = false;
    running = false;
    distance.value = '0';
    markerAt(0);
    feedback.textContent = '';
    render();
  }

  basket.addEventListener('click', () => {
    basketState = basketState === 'ready' ? 'raised' : 'ready';
    render();
    const { center, width } = target();
    announce(`Catch area from ${center - width / 2} to ${center + width / 2} meters.`);
  });
  directionSelect.addEventListener('change', () => {
    direction = Number(directionSelect.value);
    render();
    announce(readout.textContent);
  });
  mode.addEventListener('click', () => {
    if (sliding || delivered === courierTargets.length) return;
    if (running) {
      window.cancelAnimationFrame(frame);
      running = false;
    }
    untimed = !untimed;
    direction = untimed ? Number(directionSelect.value) : 1;
    distance.value = '0';
    markerAt(0);
    render();
    announce(untimed ? 'Untimed mode. Set a landing distance, then send a parcel.' : 'Timing mode. Start the sleigh when ready.');
  });
  distance.addEventListener('input', () => {
    if (sliding || delivered === courierTargets.length) return;
    markerAt(distance.valueAsNumber);
    render();
  });

  function send() {
    if (sliding || delivered === courierTargets.length) return;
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

    window.cancelAnimationFrame(frame);
    mark.hidden = true;
    view?.landingMark(null);
    sliding = true;
    const release = position;
    const end = landing();
    const landed = inLandingZone(end, target());
    if (landed || !practice) remaining--;
    render();
    const start = performance.now();
    function coast(now: number) {
      const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - start) / 520));
      const current = release + (end - release) * (1 - (1 - t) ** 2);
      if (practice) {
        view?.aimGuide(end, 1 - t);
        guide.style.opacity = String(1 - t);
      }
      view?.moveParcel(current);
      marker.style.left = `${current}%`;
      if (t < 1) frame = requestAnimationFrame(coast);
      else settle(landed, end);
    }
    coast(start);
  }

  function settle(landed: boolean, end: number) {
    sliding = false;
    const { center, width } = target();
    const freeResend = practice && !landed;
    practice = false;
    if (basketState === 'raised') basketState = 'spent';
    view?.raiseBasket(target().center, false);
    if (landed) {
      delivered++;
      view?.showDelivered(delivered);
    }
    if (delivered === courierTargets.length) {
      window.cancelAnimationFrame(frame);
      running = false;
      score();
      basket.disabled = true;
      directionSelect.disabled = true;
      sceneHint.hidden = true;
      button.disabled = true;
      mode.disabled = true;
      distance.disabled = true;
      feedback.textContent = 'All three snowmen got their gifts!';
      announce(feedback.textContent);
      win(view && !reduced.matches ? 550 : 0);
      return;
    }

    failed = remaining < courierTargets.length - delivered;
    feedback.textContent = `Delivered at ${Math.round(end)} m.`;
    if (!landed) {
      const error = Math.abs(end - center) - width / 2;
      const long = (end - center) * direction > 0;
      feedback.textContent = `${Math.max(0.1, Math.round(error * 10) / 10)} m ${long ? 'long' : 'short'}. Release ${long ? 'earlier' : 'later'} on that pass.${freeResend ? ' Practice toss — all five shots left.' : ''}`;
      mark.hidden = false;
      mark.style.left = `${end}%`;
      view?.landingMark(end);
    }
    view?.moveParcel(null);
    markerAt(position);
    if (failed) {
      window.cancelAnimationFrame(frame);
      running = false;
      feedback.textContent += ' Too few shots left for the remaining deliveries.';
    } else if (running) {
      startedAt = performance.now();
      direction = 1;
      markerAt(0);
      frame = requestAnimationFrame(tick);
    }
    render();
    announce(`${feedback.textContent} ${deliveries.textContent}. ${shots.textContent}.`);
  }

  button.addEventListener('click', send);
  view?.bindRunway((aim, hitSleigh) => {
    if (sliding || delivered === courierTargets.length) return;
    if (failed || !untimed || hitSleigh) {
      send();
      return;
    }
    distance.value = String(aim);
    markerAt(aim);
    render();
    announce(readout.textContent);
  });
  view?.mountUi(root);
  reset();
  return () => window.cancelAnimationFrame(frame);
}

export function mountStudy(root: HTMLElement, win: Outcome, announce: Announce) {
  root.innerHTML = `
    <div class="room-view">
      <p class="room-fallback">Inspect the objects to search the study.</p>
      <div class="inspect-actions" role="group" aria-label="Objects in the study">
        ${clueIds.map((id) => `<button class="quiet inspect" data-object="${id}"><span aria-hidden="true">✦</span> ${clues[id].label}</button>`).join('')}
        <button class="quiet inspect" data-object="chest"><span aria-hidden="true">✦</span> Chest</button>
      </div>
    </div>
    <div class="study-tools">
      <p class="study-objective">Inspect the room for clues, then unlock the chest.</p>
      <details class="journal">
        <summary>Clue notebook <span id="clue-count">0 of 4</span></summary>
        <ul id="journal-entries"><li>Inspect the room to collect clues.</li></ul>
      </details>
      <button class="quiet" id="pick-slip" hidden>Pick up the embossed slip</button>
      <details class="railway" hidden>
        <summary>Clockwork railway</summary>
        <p>Choose a slot, then a station token or its object in the room.</p>
        <div class="rail-slots">${stations.map((_, i) => `<button class="quiet" data-slot="${i}"></button>`).join('')}</div>
        <div class="rail-tokens">${stations.map(id => `<button class="quiet" data-token="${id}">${clues[id].label}</button>`).join('')}</div>
        <button class="primary" id="run-train">Run the train</button>
        <button class="quiet" id="rail-hint" hidden>Ask for a hint</button>
        <p id="rail-status" role="status"></p>
      </details>
      <details class="lock-panel">
        <summary>Chest lock</summary>
        <form id="lock-form" novalidate>
          <label for="lock-code" class="sr-only">Chest lock code</label>
          <div class="lock-entry">
            <input id="lock-code" type="text" inputmode="numeric" autocomplete="off" maxlength="3" pattern="[0-9]{3}" placeholder="000" aria-describedby="lock-feedback">
            <button class="primary" type="submit">Try code</button>
          </div>
        </form>
        <p class="feedback" id="lock-feedback">3 tries left.</p>
        <button class="primary retry" id="lock-retry" hidden>Reset the lock</button>
      </details>
    </div>`;

  const view = root.querySelector<HTMLElement>('.room-view')!;
  const form = root.querySelector<HTMLFormElement>('#lock-form')!;
  const code = root.querySelector<HTMLInputElement>('#lock-code')!;
  const feedback = root.querySelector<HTMLElement>('#lock-feedback')!;
  const retry = root.querySelector<HTMLButtonElement>('#lock-retry')!;
  const journal = root.querySelector<HTMLDetailsElement>('.journal')!;
  const lock = root.querySelector<HTMLDetailsElement>('.lock-panel')!;
  const found = new Set<ClueId>();
  let tries = LOCK_TRIES;

  const route = nextRoute();
  const routeCode = route.map(id => stationDigits[id]).join('');
  const [first, middle, last] = route.map(id => clues[id].label);
  const riddle = `The ${first.toLowerCase()} is the first stop.`;
  const coupling = `Two tokens are coupled on the locomotive, ${middle} → ${last}. These stops are consecutive in that direction.`;
  const hint = root.querySelector<HTMLButtonElement>('#rail-hint')!;
  const slipButton = root.querySelector<HTMLButtonElement>('#pick-slip')!;
  const railway = root.querySelector<HTMLDetailsElement>('.railway')!;
  const slots = [...root.querySelectorAll<HTMLButtonElement>('[data-slot]')];
  const run = root.querySelector<HTMLButtonElement>('#run-train')!;
  const railStatus = root.querySelector<HTMLElement>('#rail-status')!;
  const tokens = [...root.querySelectorAll<HTMLButtonElement>('[data-token]')];
  const order: (Station | null)[] = [null, null, null];
  let slip: 'desk' | 'held' | 'read' = 'desk';
  let slot = 0;
  let visited = 0;
  let departed = false;
  let railFrame = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function updateSlots() {
    slots.forEach((control, index) => {
      const station = order[index];
      control.textContent = `${index + 1} · ${station ? clues[station].label : 'Empty'}${index < visited ? ' · ' + stationDigits[route[index]] : ''}`;
      control.setAttribute('aria-pressed', String(slot === index && !departed));
      control.disabled = departed;
    });
    tokens.forEach(control => { control.disabled = departed; });
    run.disabled = departed || order.includes(null);
  }
  function assign(station: Station) {
    const oldSlot = order.indexOf(station);
    if (oldSlot >= 0) order[oldSlot] = order[slot];
    order[slot] = station;
    slot = order.includes(null) ? order.indexOf(null) : (slot + 1) % slots.length;
    railStatus.textContent = order.includes(null) ? `Choose a token for slot ${slot + 1}.` : 'Ready to test the route.';
    updateSlots();
  }
  slots.forEach((button, index) => button.addEventListener('click', () => { slot = index; updateSlots(); }));
  tokens.forEach(button => button.addEventListener('click', () => assign(button.dataset.token as Station)));
  run.addEventListener('click', () => {
    if (!found.has('train')) {
      railStatus.textContent = 'Inspect the locomotive to read its coupled tokens.';
      return;
    }
    if (!route.every((station, i) => order[i] === station)) {
      railStatus.textContent = 'The points stay closed. Check the slip and the coupled tokens.';
      hint.hidden = false;
      return;
    }
    hint.hidden = true;
    departed = true;
    updateSlots();
    const start = performance.now();
    function journey(now: number) {
      const distance = reduced.matches ? 3 : Math.min(3, Math.max(0, now - start) / 620);
      const stops = Math.floor(distance);
      room.moveTrain(distance, routeCode);
      if (stops !== visited) {
        visited = stops;
        updateSlots();
        railStatus.textContent = visited === 3 ? `The station lamps read ${routeCode.split('').join(' · ')}. Turn the chest lock.` : `${clues[route[visited - 1]].label} station lights up.`;
      }
      if (distance < 3) railFrame = requestAnimationFrame(journey);
    }
    journey(start);
  });
  hint.addEventListener('click', () => {
    railStatus.textContent = `Put the slip’s station in slot one. Read the locomotive’s arrow from left to right for the remaining slots.`;
  });
  updateSlots();
  slipButton.addEventListener('click', () => {
    slip = 'held';
    slipButton.hidden = true;
    root.querySelector('.study-objective')!.textContent = 'You’re holding the embossed slip. Select the candle to read it.';
    announce('Slip collected. Hold it beside the candle.');
    root.querySelector<HTMLButtonElement>('[data-object="candle"]')!.focus({ preventScroll: true });
  });

  function inspect(id: ClueId) {
    if (slip === 'held' && id === 'candle') {
      slip = 'read';
      room.lightSlip(riddle);
      railway.hidden = false;
      railway.open = true;
      root.querySelector('.study-objective')!.textContent = riddle;
      railStatus.textContent = found.has('train') ? coupling : 'The locomotive carries the rest of the route.';
    } else if (id === 'train' && !found.has('train')) {
      railStatus.textContent = coupling;
    } else if (railway.open && !departed && id !== 'desk') {
      assign(id);
    }
    slipButton.hidden = !(slip === 'desk' && (id === 'desk' || found.has('desk')));
    found.add(id);
    journal.open = slip !== 'read';
    root.querySelector<HTMLElement>(`[data-object="${id}"]`)!.dataset.found = 'true';
    root.querySelector('#clue-count')!.textContent = `${found.size} of ${clueIds.length}`;
    root.querySelector('#journal-entries')!.innerHTML = clueIds.filter((key) => found.has(key)).map((key) =>
      `<li><strong>${clues[key].label}</strong> ${key === 'desk' && slip === 'read' ? riddle : key === 'train' ? coupling : clues[key].note}</li>`,
    ).join('');
    room.setProgress(found.size, clueIds.length);
    if (found.size === clueIds.length && tries === LOCK_TRIES) {
      feedback.textContent = visited === 3 ? 'Use the three station digits to open the chest.' : 'Light the three station lamps to power the lock.';
    }
    announce(id === 'candle' && slip === 'read' ? riddle : id === 'train' ? coupling : `${clues[id].label}. ${clues[id].note}`);
  }

  for (const id of clueIds) {
    root.querySelector(`[data-object="${id}"]`)!.addEventListener('click', () => inspect(id));
  }
  function approachChest() {
    railway.open = false;
    lock.open = true;
    (tries === 0 ? retry : code).focus();
  }
  root.querySelector('[data-object="chest"]')!.addEventListener('click', approachChest);
  const room = mountRoom(view, (id) => id === 'chest' ? approachChest() : inspect(id), [middle, last]);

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
    if (visited < 3) {
      feedback.textContent = 'The lock needs power from all three railway lamps.';
      announce(feedback.textContent);
      return;
    }
    if (guess === routeCode) {
      room.openChest();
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

  const removeStudyUi = room.mountUi(root.querySelector<HTMLElement>('.study-tools')!);
  return () => { cancelAnimationFrame(railFrame); removeStudyUi(); room.dispose(); };
}
