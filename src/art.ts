// Original pixel art, drawn in code so there are no image files or licenses to track.
import type { CatchId } from './game';

export type Color = string | null;
export type Buf = Color[][];

export const SIZE = 16;
const OUTLINE = '#1a1c2c';

export function blank(): Buf {
  return Array.from({ length: SIZE }, () => Array<Color>(SIZE).fill(null));
}

export function put(buf: Buf, x: number, y: number, color: Color) {
  if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) buf[y][x] = color;
}

export function rect(buf: Buf, x0: number, y0: number, x1: number, y1: number, color: Color) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(buf, x, y, color);
}

export function ellipse(buf: Buf, cx: number, cy: number, rx: number, ry: number, color: (x: number, y: number) => Color) {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) put(buf, x, y, color(x, y));
    }
  }
}

/** Adds a one-pixel dark outline around everything drawn. */
export function outline(buf: Buf): Buf {
  const out = buf.map((row) => [...row]);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (buf[y][x]) continue;
      const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => buf[y + dy]?.[x + dx]);
      if (near) out[y][x] = OUTLINE;
    }
  }
  return out;
}

function fish(body: string, belly: string, fin: string, spot: string): Buf {
  const buf = blank();
  // Tail first so the body overlaps it.
  for (let x = 11; x <= 14; x++) {
    const half = x - 10;
    rect(buf, x, 8 - half, x, 8 + half, fin);
  }
  ellipse(buf, 6, 8, 5.6, 3.6, (_x, y) => (y >= 9 ? belly : body));
  rect(buf, 5, 4, 8, 4, fin); // dorsal fin
  rect(buf, 6, 12, 7, 12, fin); // pelvic fin
  put(buf, 3, 7, OUTLINE); // eye
  put(buf, 2, 7, '#ffffff');
  put(buf, 5, 7, spot); put(buf, 5, 8, spot); put(buf, 5, 9, spot); // gill
  put(buf, 8, 7, spot); put(buf, 9, 8, spot); put(buf, 7, 9, spot);
  return outline(buf);
}

function puffer(): Buf {
  const buf = blank();
  ellipse(buf, 8, 8, 5.6, 5.4, (_x, y) => (y >= 9 ? '#fff1b0' : '#ffd24a'));
  for (const [x, y] of [[8, 1], [3, 3], [13, 3], [2, 8], [14, 8], [3, 13], [13, 13], [8, 15]]) put(buf, x, y, '#c9962a');
  rect(buf, 5, 6, 6, 7, '#ffffff'); rect(buf, 10, 6, 11, 7, '#ffffff');
  put(buf, 6, 7, OUTLINE); put(buf, 10, 7, OUTLINE);
  rect(buf, 7, 10, 9, 10, '#c9962a');
  return outline(buf);
}

function boot(): Buf {
  const buf = blank();
  rect(buf, 5, 1, 9, 2, '#c9a36b'); // cuff
  rect(buf, 5, 3, 9, 9, '#8b5a2b'); // shaft
  rect(buf, 5, 9, 14, 12, '#8b5a2b'); // foot
  rect(buf, 5, 13, 14, 13, '#5a3a1a'); // sole
  rect(buf, 9, 3, 9, 9, '#6e4521');
  for (const y of [4, 6, 8]) rect(buf, 6, y, 7, y, '#e9d5a1'); // laces
  rect(buf, 11, 10, 13, 11, '#a56d38'); // toe cap
  rect(buf, 3, 11, 4, 12, '#3f7a22'); put(buf, 3, 10, '#7bd147'); // seaweed
  return outline(buf);
}

function router(): Buf {
  const buf = blank();
  for (const x of [4, 11]) rect(buf, x, 2, x, 8, '#566074');
  put(buf, 4, 1, '#e5484d'); put(buf, 11, 1, '#e5484d');
  rect(buf, 1, 9, 14, 13, '#8a93a6');
  rect(buf, 1, 9, 14, 9, '#b4bccb');
  put(buf, 3, 11, '#7bd147'); put(buf, 5, 11, '#4aa8ff'); put(buf, 7, 11, '#e5484d');
  rect(buf, 10, 11, 12, 11, '#566074');
  rect(buf, 14, 5, 14, 8, '#3f7a22'); put(buf, 13, 6, '#7bd147'); // seaweed
  return outline(buf);
}

function book(): Buf {
  const buf = blank();
  rect(buf, 3, 2, 12, 13, '#2a5fa8');
  rect(buf, 12, 3, 13, 12, '#f2e6c4'); // pages
  rect(buf, 3, 2, 4, 13, '#1f4a85'); // spine
  rect(buf, 6, 4, 11, 4, '#ffd24a'); rect(buf, 6, 11, 11, 11, '#ffd24a');
  rect(buf, 6, 4, 6, 11, '#ffd24a'); rect(buf, 11, 4, 11, 11, '#ffd24a');
  rect(buf, 8, 6, 9, 9, '#7fe0ff'); put(buf, 7, 7, '#7fe0ff'); put(buf, 10, 8, '#7fe0ff');
  return outline(buf);
}

function page(): Buf {
  const buf = blank();
  rect(buf, 4, 2, 11, 13, '#f2e6c4');
  for (const [x, y] of [[10, 2], [11, 2], [11, 3]]) put(buf, x, y, null); // torn corner
  for (const y of [4, 6, 8]) rect(buf, 5, y, 9, y, '#8a93a6');
  ellipse(buf, 8, 10, 2.8, 2.2, () => '#7fb3e0'); // water stain
  rect(buf, 5, 12, 6, 12, '#8a93a6');
  return outline(buf);
}

function bobber(): Buf {
  const buf = blank();
  ellipse(buf, 8, 9, 4.2, 4.2, (_x, y) => (y <= 8 ? '#e5484d' : '#ffffff'));
  rect(buf, 8, 3, 8, 4, '#566074');
  return outline(buf);
}

const builders: Record<CatchId | 'bobber', () => Buf> = {
  cod: () => fish('#c9a36b', '#ecd9ab', '#8b5a2b', '#8b5a2b'),
  salmon: () => fish('#ff8f8f', '#ffd0d0', '#d9534f', '#b83a3a'),
  puffer,
  boot,
  router,
  book,
  page,
  bobber,
};

const cache = new Map<string, string>();

/** Renders a 16x16 buffer to a cached data URL (4x scale). */
export function bufUrl(key: string, build: () => Buf): string {
  const hit = cache.get(key);
  if (hit) return hit;
  const scale = 4;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE * scale;
  const ctx = canvas.getContext('2d')!;
  build().forEach((row, y) => row.forEach((color, x) => {
    if (!color) return;
    ctx.fillStyle = color;
    ctx.fillRect(x * scale, y * scale, scale, scale);
  }));
  const url = canvas.toDataURL();
  cache.set(key, url);
  return url;
}

function dataUrl(name: CatchId | 'bobber'): string {
  return bufUrl(name, builders[name]);
}

export function sprite(name: CatchId | 'bobber', size = 32, className = 'sprite'): HTMLImageElement {
  const img = document.createElement('img');
  img.src = dataUrl(name);
  img.alt = '';
  img.width = img.height = size;
  img.className = className;
  img.setAttribute('aria-hidden', 'true');
  return img;
}

// ---------- Scene ----------

export const SCENE_W = 192;
export const SCENE_H = 112;
/** Where the bobber sits, as a fraction of the scene. */
export const BOBBER = { x: 80 / SCENE_W, y: 63 / SCENE_H };

export function line(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string) {
  ctx.fillStyle = color;
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

export function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

export function pine(ctx: CanvasRenderingContext2D, x: number, base: number, height: number) {
  ctx.fillStyle = '#5a3a1a';
  ctx.fillRect(x - 1, base - 3, 2, 3);
  const tiers = 3;
  for (let t = 0; t < tiers; t++) {
    const top = base - height + t * Math.floor(height / 4);
    const rows = Math.floor(height / 2.2);
    for (let r = 0; r < rows; r++) {
      const half = Math.floor(r * 0.9) + 1 + t;
      ctx.fillStyle = r < 2 ? '#f0f6ff' : '#1f5a3a';
      ctx.fillRect(x - half, top + r + t, half * 2, 1);
    }
  }
}

/** Draws the snowy night pond with a Santa-hatted angler. The canvas is 192x112. */
export function drawScene(canvas: HTMLCanvasElement) {
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  const ctx = canvas.getContext('2d')!;
  const rand = seeded(7);
  const horizon = 56;

  ['#0f1730', '#152041', '#1b2a52', '#233463', '#2d4075', '#3a5088'].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, i * 9.4, SCENE_W, 10);
  });
  for (let i = 0; i < 34; i++) {
    ctx.fillStyle = rand() < 0.3 ? '#cfd8ff' : '#ffffff';
    ctx.fillRect(Math.floor(rand() * SCENE_W), Math.floor(rand() * 34), 1, 1);
  }
  ctx.fillStyle = '#fff6cf';
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y <= 25 && !((x + 2) ** 2 + (y - 1) ** 2 <= 14)) ctx.fillRect(158 + x, 15 + y, 1, 1);

  for (let x = 0; x < SCENE_W; x++) {
    const top = Math.round(46 - 5 * Math.sin(x / 17) - 3 * Math.sin(x / 7 + 1));
    ctx.fillStyle = '#c6d4f5';
    ctx.fillRect(x, top, 1, 2);
    ctx.fillStyle = '#2a3a62';
    ctx.fillRect(x, top + 2, 1, horizon - top);
  }
  for (const [x, h] of [[100, 24], [118, 30], [136, 22], [152, 32], [172, 26], [186, 20], [84, 18]]) pine(ctx, x, horizon + 1, h);
  ctx.fillStyle = '#e8f0ff';
  ctx.fillRect(96, horizon, SCENE_W - 96, 3);

  const shades = ['#2a79b8', '#256fad', '#1f639f', '#1a5790', '#154b82', '#123e70', '#0f3563'];
  for (let y = horizon + 3; y < SCENE_H; y++) {
    ctx.fillStyle = shades[Math.min(shades.length - 1, Math.floor((y - horizon) / 8))];
    ctx.fillRect(0, y, SCENE_W, 1);
  }
  for (let y = horizon + 6; y < SCENE_H; y += 5) {
    ctx.fillStyle = y % 10 === 1 ? '#6fb8ea' : '#4a98d2';
    for (let i = 0; i < 6; i++) ctx.fillRect(Math.floor(rand() * SCENE_W), y, 3 + Math.floor(rand() * 4), 1);
  }
  ctx.fillStyle = '#fff6cf';
  for (let y = horizon + 4; y < SCENE_H; y += 4) ctx.fillRect(158 - ((y / 4) % 3), y, 4 + ((y / 4) % 3), 1);

  // Dock and posts.
  ctx.fillStyle = '#5a3a1a';
  for (const x of [6, 26, 50]) ctx.fillRect(x, horizon - 2, 3, 22);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(0, horizon - 4, 58, 5);
  ctx.fillStyle = '#5a3a1a';
  for (let x = 5; x < 58; x += 8) ctx.fillRect(x, horizon - 4, 1, 5);
  ctx.fillStyle = '#a56d38';
  ctx.fillRect(0, horizon - 4, 58, 1);

  // Angler in a Santa hat.
  const feet = horizon - 4;
  ctx.fillStyle = '#2a3a6a'; ctx.fillRect(28, feet - 9, 3, 9); ctx.fillRect(32, feet - 9, 3, 9);
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(27, feet - 1, 4, 1); ctx.fillRect(32, feet - 1, 4, 1);
  ctx.fillStyle = '#e5484d'; ctx.fillRect(27, feet - 21, 9, 12);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(27, feet - 11, 9, 1);
  ctx.fillStyle = '#f1c9a0'; ctx.fillRect(28, feet - 28, 7, 7);
  ctx.fillStyle = '#1a1c2c'; ctx.fillRect(33, feet - 26, 1, 1);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(28, feet - 23, 7, 2);
  ctx.fillStyle = '#e5484d'; ctx.fillRect(28, feet - 32, 7, 4); ctx.fillRect(25, feet - 31, 4, 3);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(27, feet - 29, 9, 2); ctx.fillRect(23, feet - 30, 3, 3);
  ctx.fillStyle = '#c33a3f'; ctx.fillRect(36, feet - 19, 3, 3);

  line(ctx, 37, feet - 18, 66, 24, '#5a3a1a');
  line(ctx, 66, 24, Math.round(BOBBER.x * SCENE_W), Math.round(BOBBER.y * SCENE_H) - 4, '#cfe3ff');
}
