// Tiny WebAudio synth so the card needs no sound files.
export type Sound = 'click' | 'buy' | 'quest' | 'tier' | 'achievement' | 'bite' | 'catch' | 'fail' | 'craft' | 'error' | 'place';

let context: AudioContext | undefined;
let muted = false;

export function setMuted(value: boolean) { muted = value; }

function tone(freq: number, start: number, length: number, type: OscillatorType, volume = 0.06, slideTo?: number) {
  const ctx = context!;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + start + length);
  gain.gain.setValueAtTime(volume, ctx.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(ctx.currentTime + start);
  osc.stop(ctx.currentTime + start + length + 0.02);
}

const patterns: Record<Sound, (() => void)> = {
  click: () => tone(520 + Math.random() * 120, 0, 0.06, 'square', 0.035),
  place: () => tone(300, 0, 0.07, 'square', 0.04),
  buy: () => { tone(440, 0, 0.08, 'square'); tone(660, 0.07, 0.1, 'square'); },
  quest: () => { tone(523, 0, 0.1, 'triangle', 0.08); tone(659, 0.09, 0.1, 'triangle', 0.08); tone(784, 0.18, 0.18, 'triangle', 0.08); },
  tier: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.22, 'square', 0.06)),
  achievement: () => { tone(880, 0, 0.08, 'sine', 0.09); tone(1320, 0.08, 0.3, 'sine', 0.09); },
  bite: () => { tone(900, 0, 0.1, 'square', 0.07); tone(900, 0.14, 0.1, 'square', 0.07); },
  catch: () => [392, 523, 659].forEach((f, i) => tone(f, i * 0.08, 0.14, 'triangle', 0.08)),
  fail: () => tone(300, 0, 0.5, 'sawtooth', 0.06, 70),
  craft: () => { tone(220, 0, 0.08, 'square'); tone(330, 0.09, 0.08, 'square'); tone(660, 0.18, 0.2, 'triangle', 0.08); },
  error: () => { tone(160, 0, 0.12, 'square', 0.05); tone(130, 0.1, 0.16, 'square', 0.05); },
};

export function sfx(name: Sound) {
  if (muted) return;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume();
    patterns[name]();
  } catch {
    // Audio is optional.
  }
}
