import Phaser from 'phaser';

const WIDTH = 810;
const HEIGHT = 490;

const spaces = [
  [105, 391], [252, 391], [397, 391], [542, 391], [695, 391],
  [695, 247], [542, 247], [397, 247], [252, 247],
  [252, 103], [397, 103], [542, 103], [695, 103],
] as const;

const stops = new Map([
  [4, { number: '1', label: 'SNACK BREAK', color: 0x8e3038 }],
  [8, { number: '2', label: 'REFRESHMENT ROUND', color: 0x315747 }],
  [12, { number: '3', label: 'GAME NIGHT', color: 0x8e3038 }],
]);

const palette = [0xb35250, 0x527460, 0xc38e47];
const cream = 0xffedc2;

class BoardScene extends Phaser.Scene {
  private pawn!: Phaser.GameObjects.Container;

  constructor(private readonly startPosition: number, private readonly ready: (scene: BoardScene) => void) {
    super('christmas-board');
  }

  create() {
    const paper = this.add.graphics();
    paper.fillStyle(0xeed8aa).fillRect(0, 0, WIDTH, HEIGHT);
    paper.fillStyle(0xf5e3ba).fillRoundedRect(13, 13, WIDTH - 26, HEIGHT - 26, 11);

    const random = new Phaser.Math.RandomDataGenerator(['christmas-table']);
    for (let i = 0; i < 4400; i++) {
      const ink = i % 2 === 0 ? 0x6b402b : 0xffffff;
      paper.fillStyle(ink, random.realInRange(0.08, 0.23));
      paper.fillCircle(random.between(2, WIDTH - 2), random.between(2, HEIGHT - 2), random.realInRange(0.15, 1.3));
    }

    paper.lineStyle(2, 0x9e7346, 0.85).strokeRoundedRect(11, 11, WIDTH - 22, HEIGHT - 22, 10);
    paper.lineStyle(1, 0x9e7346, 0.65).strokeRoundedRect(19, 19, WIDTH - 38, HEIGHT - 38, 7);

    this.decorations();
    this.route();
    spaces.forEach(([x, y], index) => this.tile(x, y, index));

    this.pawn = this.createPawn();
    this.place(this.startPosition);
    this.ready(this);
  }

  private route() {
    const trail = this.add.graphics();
    const plot = () => {
      trail.beginPath();
      spaces.forEach(([x, y], index) => {
        if (index === 0) trail.moveTo(x, y);
        else trail.lineTo(x, y);
      });
      trail.strokePath();
    };
    trail.lineStyle(17, 0xb88b55, 0.42);
    plot();
    trail.lineStyle(9, 0xf8e7bf, 0.95);
    plot();

    for (let i = 1; i < spaces.length; i++) {
      const [x1, y1] = spaces[i - 1];
      const [x2, y2] = spaces[i];
      const arrow = this.add.graphics({ x: (x1 + x2) / 2, y: (y1 + y2) / 2 });
      arrow.lineStyle(2.5, 0x946334, 0.9).beginPath().moveTo(-4, -5).lineTo(2, 0).lineTo(-4, 5).strokePath();
      arrow.rotation = Math.atan2(y2 - y1, x2 - x1);
    }
  }

  private tile(x: number, y: number, index: number) {
    const stop = stops.get(index);
    const size = stop ? 76 : index === 0 ? 64 : 56;
    const half = size / 2;
    const color = stop?.color ?? (index === 0 ? 0x3d604a : palette[(index - 1) % palette.length]);
    const tile = this.add.graphics();

    tile.fillStyle(0x55341e, 0.27).fillRoundedRect(x - half + 2, y - half + 5, size, size, 13);
    tile.fillStyle(color).fillRoundedRect(x - half, y - half, size, size, 13);
    tile.lineStyle(2, stop ? 0x9c6535 : 0x573b2b, 0.65).strokeRoundedRect(x - half, y - half, size, size, 13);
    tile.lineStyle(1, cream, stop ? 0.80 : 0.44).strokeRoundedRect(x - half + 5, y - half + 5, size - 10, size - 10, 9);

    if (stop) {
      this.present(x - 5, y, index === 12);
      tile.fillStyle(0xf5d68e).fillCircle(x + 25, y - 24, 12);
      this.label(x + 25, y - 24, stop.number, 16, '#493321');
      this.label(x, y + 57, stop.label, 13, '#5c381f');
      return;
    }

    if (index === 0) {
      this.label(x, y + 49, 'START', 14, '#4c3d28');
    } else {
      this.label(x, y, String(index), 23, '#fff0ce');
    }
  }

  private present(x: number, y: number, envelope: boolean) {
    const art = this.add.graphics({ x, y });
    art.lineStyle(2, cream, 1);
    if (envelope) {
      art.strokeRoundedRect(-19, -13, 38, 26, 4);
      art.beginPath().moveTo(-18, -11).lineTo(0, 3).lineTo(18, -11).strokePath();
      art.fillStyle(cream).fillCircle(0, 4, 3);
      return;
    }

    art.strokeRoundedRect(-15, -4, 30, 19, 2);
    art.strokeRoundedRect(-17, -10, 34, 7, 2);
    art.lineBetween(0, -9, 0, 14);
    art.strokeEllipse(-5, -14, 10, 6);
    art.strokeEllipse(5, -14, 10, 6);
  }

  private label(x: number, y: number, text: string, size: number, color: string) {
    return this.add.text(x, y, text, {
      fontFamily: 'Georgia, serif', fontSize: size, fontStyle: 'bold', color,
    }).setOrigin(0.5);
  }

  private decorations() {
    const details = this.add.graphics();
    const marks = [[84, 176, 8], [148, 208, 5], [84, 283, 5], [132, 313, 9], [769, 171, 5], [749, 313, 6], [471, 321, 5]];
    for (const [x, y, size] of marks) {
      details.lineStyle(1.5, 0xa4783f, 0.75);
      details.lineBetween(x - size, y, x + size, y);
      details.lineBetween(x, y - size, x, y + size);
      details.lineStyle(1, 0xa4783f, 0.65);
      details.lineBetween(x - size / 2, y - size / 2, x + size / 2, y + size / 2);
      details.lineBetween(x - size / 2, y + size / 2, x + size / 2, y - size / 2);
    }

    for (const [x, y, rotation] of [[82, 83, -0.75], [143, 263, 0.8], [568, 171, -0.22]]) {
      const sprig = this.add.graphics({ x, y });
      sprig.rotation = rotation;
      sprig.lineStyle(2, 0x4b6248, 0.95).lineBetween(-34, 0, 32, 0);
      for (let i = -27; i < 31; i += 7) {
        const length = 12 - Math.abs(i) / 5;
        sprig.lineBetween(i, 0, i - 8, -length);
        sprig.lineBetween(i, 0, i - 8, length);
      }
      sprig.fillStyle(0x9a4244).fillCircle(20, 7, 3).fillCircle(25, 10, 3).fillCircle(27, 5, 3);
    }

    details.lineStyle(1, 0x9e7346, 0.6);
    details.lineBetween(347, 450, 388, 450);
    details.lineBetween(422, 450, 463, 450);
    this.label(405, 450, '✦', 21, '#966432');
  }

  private createPawn() {
    const shadow = this.add.ellipse(0, 3, 43, 14, 0x2b1b14, 0.35);
    const wood = this.add.graphics();
    const points = [
      [0, -39], [6, -38], [11, -34], [12, -28], [9, -23], [17, -20],
      [24, -14], [23, -9], [19, -7], [12, -10], [15, 4], [5, 6],
      [0, -2], [-5, 6], [-15, 4], [-12, -10], [-19, -7],
      [-23, -9], [-24, -14], [-17, -20], [-9, -23], [-12, -28], [-11, -34], [-6, -38],
    ].map(([x, y]) => new Phaser.Math.Vector2(x, y));
    wood.fillStyle(0x80502e).fillPoints(points.map(({ x, y }) => new Phaser.Math.Vector2(x, y + 3)), true);
    wood.fillStyle(0xe2ab65).fillPoints(points, true);
    wood.lineStyle(2, 0x704727, 1).strokePoints(points, true);
    wood.lineStyle(1, 0xffd793, 0.75).lineBetween(-7, -29, -4, -34).lineBetween(-16, -16, -10, -19);
    wood.lineStyle(1, 0xa97742, 0.55).lineBetween(-5, -19, -5, -12).lineBetween(5, -20, 5, -6);
    return this.add.container(0, 0, [shadow, wood]);
  }

  place(position: number) {
    const [x, y] = spaces[position];
    this.pawn.setPosition(x, y + 11);
  }

  async move(from: number, to: number, reducedMotion: boolean) {
    if (reducedMotion) {
      this.place(to);
      return;
    }

    for (let position = from + 1; position <= to; position++) {
      const [x, y] = spaces[position];
      const startX = this.pawn.x;
      const startY = this.pawn.y;
      await new Promise<void>((resolve) => {
        this.tweens.addCounter({
          from: 0, to: 1, duration: 240,
          onUpdate: (tween) => {
            const progress = tween.getValue() ?? 0;
            const lift = Math.sin(progress * Math.PI) * 19;
            this.pawn.setPosition(Phaser.Math.Linear(startX, x, progress), Phaser.Math.Linear(startY, y + 11, progress) - lift);
          },
          onComplete: () => {
            this.place(position);
            resolve();
          },
        });
      });
    }
  }
}

export interface Board {
  place(position: number): void;
  move(from: number, to: number, reducedMotion: boolean): Promise<void>;
}

export function mountBoard(parent: HTMLElement, position: number): Promise<Board> {
  return new Promise((resolve) => {
    new Phaser.Game({
      type: Phaser.CANVAS,
      parent,
      width: WIDTH,
      height: HEIGHT,
      transparent: true,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
      scene: new BoardScene(position, resolve),
      banner: false,
      audio: { noAudio: true },
    });
  });
}
