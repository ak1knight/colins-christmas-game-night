// Pixel icons for the battle pass, drawn in code like the fishing art.
import { blank, bufUrl, ellipse, outline, pine, put, rect, seeded, type Buf } from './art';

const DARK = '#2b2b3a';

function mask(buf: Buf, x0: number, y0: number, rows: string[], color: string) {
  rows.forEach((row, dy) => [...row].forEach((ch, dx) => { if (ch === 'X') put(buf, x0 + dx, y0 + dy, color); }));
}

function block(top: string, body: string, speck: string, grass = true): Buf {
  const buf = blank();
  rect(buf, 2, 3, 13, 14, body);
  for (const [x, y] of [[4, 8], [9, 7], [6, 11], [11, 10], [3, 13], [8, 13], [12, 13]]) put(buf, x, y, speck);
  rect(buf, 2, 3, 13, 5, top);
  if (grass) for (const x of [3, 6, 10, 12]) put(buf, x, 6, top);
  return outline(buf);
}

const builders: Record<string, () => Buf> = {
  dirt: () => block('#7bd147', '#8b5a2b', '#6e4521'),
  dirtblue: () => block('#8ccbff', '#3a6fd1', '#264f9a'),
  smiley: () => {
    const buf = blank();
    ellipse(buf, 8, 8, 6, 6, (_x, y) => (y > 10 ? '#e8b923' : '#ffd24a'));
    rect(buf, 5, 6, 6, 8, DARK); rect(buf, 10, 6, 11, 8, DARK);
    mask(buf, 4, 10, ['X.......X', '.XXXXXXX.'], DARK);
    return outline(buf);
  },
  flag: () => {
    const buf = blank();
    rect(buf, 3, 2, 3, 14, '#8b5a2b');
    rect(buf, 4, 3, 13, 9, '#e5484d');
    rect(buf, 4, 6, 13, 6, '#ffffff');
    for (const [x, y] of [[13, 3], [13, 9], [12, 9]]) put(buf, x, y, null);
    return outline(buf);
  },
  spray: () => {
    const buf = blank();
    rect(buf, 5, 5, 10, 14, '#94a3b8'); rect(buf, 5, 8, 10, 11, '#ff9fb2');
    rect(buf, 6, 3, 9, 4, DARK); put(buf, 8, 2, '#566074');
    for (const [x, y] of [[12, 3], [13, 2], [12, 5], [14, 4], [13, 6]]) put(buf, x, y, '#ff9fb2');
    return outline(buf);
  },
  bulb: () => {
    const buf = blank();
    ellipse(buf, 8, 6, 4.4, 4.4, () => '#ffd24a');
    rect(buf, 6, 10, 10, 13, '#94a3b8'); rect(buf, 6, 11, 10, 11, '#566074');
    put(buf, 6, 4, '#fff7c9'); put(buf, 6, 5, '#fff7c9');
    for (const [x, y] of [[8, 0], [2, 2], [14, 2], [1, 6], [15, 6]]) put(buf, x, y, '#ffd24a');
    return outline(buf);
  },
  sword: () => {
    const buf = blank();
    line2(buf, 12, 3, 6, 9, '#c9a36b');
    line2(buf, 5, 8, 9, 12, '#5a3a1a');
    line2(buf, 4, 10, 2, 13, '#8b5a2b');
    put(buf, 13, 2, '#fff7c9');
    return outline(buf);
  },
  empty: () => {
    const buf = blank();
    for (let i = 2; i <= 13; i += 2) { put(buf, i, 3, '#566074'); put(buf, i, 13, '#566074'); put(buf, 2, i + 1, '#566074'); put(buf, 13, i + 1, '#566074'); }
    return buf;
  },
  medal: () => {
    const buf = blank();
    rect(buf, 5, 1, 6, 6, '#e5484d'); rect(buf, 9, 1, 10, 6, '#4aa8ff');
    ellipse(buf, 8, 10, 4.4, 4.4, (x, y) => (x + y > 18 ? '#c9962a' : '#ffd24a'));
    put(buf, 8, 9, '#fff1b0'); put(buf, 7, 10, '#fff1b0'); put(buf, 9, 10, '#fff1b0'); put(buf, 8, 11, '#fff1b0'); put(buf, 8, 10, '#fff1b0');
    return outline(buf);
  },
  cursor: () => {
    const buf = blank();
    for (let y = 2; y <= 12; y++) for (let x = 3; x <= 3 + Math.min(y - 2, 7); x++) put(buf, x, y, '#ffffff');
    rect(buf, 6, 10, 7, 14, '#ffffff');
    for (const [x, y] of [[12, 3], [13, 4], [12, 5], [14, 1]]) put(buf, x, y, '#7fe0ff');
    return outline(buf);
  },
  tag: () => {
    const buf = blank();
    rect(buf, 3, 5, 12, 12, '#e9d5a1');
    for (const [x, y] of [[12, 5], [12, 6], [11, 5]]) put(buf, x, y, null);
    put(buf, 4, 8, DARK);
    rect(buf, 6, 7, 10, 7, '#8a93a6'); rect(buf, 6, 9, 10, 9, '#8a93a6'); rect(buf, 6, 11, 8, 11, '#8a93a6');
    line2(buf, 4, 8, 2, 3, '#e5484d');
    return outline(buf);
  },
  hat: () => {
    const buf = blank();
    const ghost = '#8a93a655';
    rect(buf, 5, 3, 10, 10, ghost); rect(buf, 2, 11, 13, 12, ghost);
    rect(buf, 5, 9, 10, 10, '#e5484d55');
    for (const [x, y] of [[8, 0], [11, 1], [4, 1]]) put(buf, x, y, '#ffffff');
    return outline(buf);
  },
  heart: () => {
    const buf = blank();
    mask(buf, 2, 3, ['..XXX.XXX..', '.XXXXXXXXX.', 'XXXXXXXXXXX', 'XXXXXXXXXXX', '.XXXXXXXXX.', '..XXXXXXX..', '...XXXXX...', '....XXX....', '.....X.....'], '#7bd147');
    mask(buf, 3, 4, ['XX', 'X.'], '#d8ffc2');
    mask(buf, 8, 9, ['XXXX', '.XX.'], '#3f7a22');
    return outline(buf);
  },
  cape: () => {
    const buf = blank();
    for (let y = 4; y <= 13; y++) {
      const half = 2 + Math.floor((y - 4) * 0.5);
      rect(buf, 8 - half, y, 7 + half, y, y > 10 ? '#a52f33' : '#c33a3f');
    }
    rect(buf, 5, 3, 10, 4, '#ffd24a');
    rect(buf, 8, 6, 8, 13, '#9b2226');
    return outline(buf);
  },
  mic: () => {
    const buf = blank();
    ellipse(buf, 8, 5, 3.4, 3.4, () => '#94a3b8');
    for (const [x, y] of [[7, 4], [9, 4], [8, 6], [6, 5], [10, 5]]) put(buf, x, y, '#566074');
    rect(buf, 6, 8, 10, 8, '#e5484d');
    rect(buf, 7, 9, 9, 14, '#566074');
    return outline(buf);
  },
  receipt: () => {
    const buf = blank();
    rect(buf, 4, 2, 11, 13, '#ffffff');
    for (const x of [5, 7, 9, 11]) put(buf, x, 13, null);
    rect(buf, 5, 4, 10, 4, '#8a93a6'); rect(buf, 5, 6, 8, 6, '#8a93a6');
    mask(buf, 5, 9, ['XXX.X', 'X.X.X', 'XXX.X'], '#3f7a22');
    return outline(buf);
  },
  box: () => {
    const buf = blank();
    rect(buf, 2, 6, 13, 14, '#7a4fd1');
    rect(buf, 1, 3, 14, 6, '#9a76e8');
    rect(buf, 7, 3, 8, 14, '#ffd24a');
    mask(buf, 3, 8, ['XX', '.X', 'X.'], '#ffd24a');
    return outline(buf);
  },
  ticket: () => {
    const buf = blank();
    for (const x0 of [2, 8]) for (let c = 0; c < 5; c++) { const half = 4 - c; rect(buf, x0 + c, 8 - half, x0 + c, 7 + half, '#7fe0ff'); }
    return outline(buf);
  },
  giftcard: () => {
    const buf = blank();
    rect(buf, 1, 4, 14, 12, '#c0392b');
    rect(buf, 1, 4, 14, 4, '#ffd24a'); rect(buf, 1, 12, 14, 12, '#ffd24a');
    rect(buf, 1, 6, 14, 7, DARK);
    rect(buf, 3, 9, 5, 10, '#ffd24a');
    mask(buf, 8, 9, ['X.X.X', 'XXX.X'], '#ffd24a');
    return outline(buf);
  },
  coin: () => {
    const buf = blank();
    ellipse(buf, 8, 8, 6.3, 6.3, (x, y) => (x + y > 17 ? '#e8b923' : '#ffd24a'));
    mask(buf, 7, 5, ['XXX', 'X..', 'XXX', '..X', 'XXX'], '#9a6f0f');
    put(buf, 8, 4, '#9a6f0f'); put(buf, 8, 10, '#9a6f0f');
    return outline(buf);
  },
  rod: () => {
    const buf = blank();
    line2(buf, 3, 13, 12, 3, '#8b5a2b');
    ellipse(buf, 5, 11, 1.6, 1.6, () => '#94a3b8');
    for (let y = 4; y <= 10; y++) put(buf, 13, y, '#cfe3ff');
    ellipse(buf, 13, 12, 1.6, 1.6, (_x, y) => (y <= 12 ? '#e5484d' : '#ffffff'));
    return outline(buf);
  },
  bench: () => {
    const buf = blank();
    rect(buf, 2, 3, 13, 6, '#c9a36b');
    for (const x of [5, 8, 11]) rect(buf, x, 3, x, 6, '#8b5a2b');
    rect(buf, 2, 5, 13, 5, '#8b5a2b');
    rect(buf, 2, 7, 13, 14, '#a56d38');
    rect(buf, 2, 10, 13, 10, '#8b5a2b'); rect(buf, 2, 14, 13, 14, '#8b5a2b');
    rect(buf, 4, 8, 6, 9, '#94a3b8'); rect(buf, 9, 11, 11, 13, '#566074');
    return outline(buf);
  },
};

function line2(buf: Buf, x0: number, y0: number, x1: number, y1: number, color: string) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    put(buf, x, y, color);
    put(buf, x + 1, y, color);
  }
}

/** A pixel icon as an <img>. Unknown ids fall back to the id text. */
export function icon(id: string, size = 40): HTMLElement {
  const build = builders[id];
  if (!build) return Object.assign(document.createElement('span'), { textContent: id });
  const img = document.createElement('img');
  img.src = bufUrl(`pass:${id}`, build);
  img.alt = '';
  img.width = img.height = size;
  img.className = 'sprite';
  img.setAttribute('aria-hidden', 'true');
  return img;
}

export const HERO_W = 192;
export const HERO_H = 44;

/** The snowy header banner: pines, moon and a pile of presents. */
export function drawHero(canvas: HTMLCanvasElement) {
  canvas.width = HERO_W;
  canvas.height = HERO_H;
  const ctx = canvas.getContext('2d')!;
  const rand = seeded(21);
  ['#0f1730', '#152041', '#1b2a52', '#233463', '#2d4075'].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, i * 8, HERO_W, 9);
  });
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = rand() < 0.3 ? '#cfd8ff' : '#ffffff';
    ctx.fillRect(Math.floor(rand() * HERO_W), Math.floor(rand() * 26), 1, 1);
  }
  ctx.fillStyle = '#fff6cf';
  for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 16 && !((x + 2) ** 2 + (y - 1) ** 2 <= 9)) ctx.fillRect(166 + x, 11 + y, 1, 1);
  for (let x = 0; x < HERO_W; x++) {
    const top = Math.round(34 - 4 * Math.sin(x / 15) - 2 * Math.sin(x / 6));
    ctx.fillStyle = '#c6d4f5'; ctx.fillRect(x, top, 1, 2);
    ctx.fillStyle = '#2a3a62'; ctx.fillRect(x, top + 2, 1, HERO_H - top);
  }
  for (const [x, h] of [[12, 22], [30, 28], [48, 20], [128, 24], [146, 30], [176, 22], [190, 18]]) pine(ctx, x, 40, h);
  ctx.fillStyle = '#e8f0ff'; ctx.fillRect(0, 40, HERO_W, 4);

  // Presents.
  const present = (x: number, y: number, w: number, h: number, wrap: string, ribbon: string) => {
    ctx.fillStyle = '#1a1c2c'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = wrap; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = ribbon; ctx.fillRect(x + Math.floor(w / 2) - 1, y, 2, h); ctx.fillRect(x, y + Math.floor(h / 2) - 1, w, 2);
    ctx.fillRect(x + Math.floor(w / 2) - 3, y - 3, 3, 2); ctx.fillRect(x + Math.floor(w / 2) + 1, y - 3, 3, 2);
  };
  present(70, 30, 14, 12, '#e5484d', '#ffd24a');
  present(88, 26, 16, 16, '#3a6fd1', '#ffffff');
  present(108, 32, 12, 10, '#3f9b3a', '#ffd24a');
}
