import {
  AmbientLight, BoxGeometry, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry, Raycaster, Scene, SphereGeometry, SRGBColorSpace,
  Vector2, WebGLRenderer, type Object3D,
} from 'three';
import { courierTargets, gameIds, memorySymbols, canPlay, type Progress, type GameId } from './game';
import { venueMaterial } from './venue-materials';
import { createModelLibrary } from './models';
import { mountThreeUi, type ThreeUiLayer } from './ui-scene';

type Venue = 'table' | 1 | 2;
const giftColors = [0x9b3741, 0x326755, 0x65507f];
const gold = 0xfad498;

type CardFace = 'down' | 'up' | 'matched';

export interface MemoryView {
  flipDuration: () => number;
  bindCards: (turn: (index: number) => void) => void;
  showCard: (index: number, face: CardFace, symbol: number, bell: boolean) => void;
  focusCard: (index: number | null) => void;
  mountUi: (element: HTMLElement) => () => void;
}

export interface CourierView {
  bindRunway: (action: (position: number, hitSleigh: boolean) => void) => void;
  moveSleigh: (position: number) => void;
  aimGuide: (position: number | null, opacity?: number) => void;
  landingMark: (position: number | null) => void;
  moveParcel: (position: number | null) => void;
  raiseBasket: (center: number, raised: boolean) => void;
  showDelivered: (count: number) => void;
  showLandingZone: (center: number, width: number) => void;
  mountUi: (element: HTMLElement) => () => void;
}

interface VenueView extends MemoryView, CourierView {
  dispose: () => void;
}

const flipDuration = 290;
const cardHeight = 1.105;
type CardFlip = { from: number; to: number; started: number };

const runwayStart = 0.4;
const runwayLength = 7.3;
const runwayZ = (position: number) => runwayStart - runwayLength * position / 100;

function cardSurface(face: CardFace, icon: string) {
  const artwork = document.createElement('canvas');
  artwork.width = 192;
  artwork.height = 256;
  const ink = artwork.getContext('2d')!;
  ink.fillStyle = { down: '#873748', up: '#f9e3b1', matched: '#376a54' }[face];
  ink.fillRect(0, 0, artwork.width, artwork.height);
  ink.strokeStyle = face === 'up' ? '#ac7856' : '#f9d08a';
  ink.lineWidth = 4;
  ink.strokeRect(12, 12, 168, 232);
  ink.lineWidth = 2;
  ink.strokeRect(21, 21, 150, 214);
  ink.fillStyle = face === 'up' ? '#843648' : '#ffe5a6';
  ink.font = '100px Georgia, serif';
  ink.textAlign = 'center';
  ink.textBaseline = 'middle';
  ink.fillText(icon, 96, 134);
  const map = new CanvasTexture(artwork);
  map.colorSpace = SRGBColorSpace;
  return new MeshBasicMaterial({ map });
}

export function mountVenue(host: HTMLElement, venue: Venue, choose?: (id: GameId) => void, progress?: Progress, opening?: GameId): VenueView {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true });
  } catch {
    return {
      dispose() {}, flipDuration: () => 0, bindCards() {}, showCard() {}, focusCard() {}, mountUi: () => () => {},
      bindRunway() {}, moveSleigh() {}, aimGuide() {}, landingMark() {}, moveParcel() {}, raiseBasket() {}, showDelivered() {}, showLandingZone() {},
    };
  }

  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  host.append(canvas);
  // Apply the venue's fixed/absolute layout before mountThreeUi inspects it;
  // otherwise the CSS3D layer would turn this scene host into a relative box.
  host.classList.add('webgl');
  const uiLayer: ThreeUiLayer = mountThreeUi(host);
  const uiElements = new Map<HTMLElement, ReturnType<ThreeUiLayer['addElement']>>();
  const panelBounds = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    const panelWidth = Math.min(450, Math.max(220, width - 24));
    // Keep the persistent controls in a compact bottom dock so they don't
    // cover the lower row of the Match board or the Courier runway.
    const panelHeight = Math.min(300, Math.max(210, Math.floor(height * 0.4)));
    return { x: Math.max(12, width - panelWidth - 12), y: Math.max(12, height - panelHeight - 12), width: panelWidth, height: panelHeight };
  };
  const mountUi = (element: HTMLElement) => {
    element.classList.add('three-ui-panel');
    const title = element.parentElement?.querySelector<HTMLElement>(':scope > h1');
    if (title) element.prepend(title);
    Object.assign(element.style, {
      position: 'absolute', boxSizing: 'border-box', overflow: 'auto', padding: '12px 15px',
      border: '1px solid #bd936974', borderRadius: '10px', background: '#201915ed',
      boxShadow: '0 4px 24px #140f0c88', color: '#fff0d1',
    });
    const object = uiLayer.addElement(element, panelBounds());
    uiElements.set(element, object);
    return () => { uiElements.delete(element); element.classList.remove('three-ui-panel'); };
  };
  const scene = new Scene();
  const models = createModelLibrary();
  const deliveries: Group[] = [];
  const camera = new PerspectiveCamera(42, 1, 0.1, 45);
  let sleigh: Group | undefined;
  const parcel = new Group();
  const basket = new Group();
  const guide = new Group();
  let guideMaterial: MeshStandardMaterial | undefined;
  const imprint = new Group();
  let runway: Mesh | undefined;
  let landingZone: Mesh | undefined;
  const cards: Mesh<BoxGeometry, (MeshStandardMaterial | MeshBasicMaterial)[]>[] = [];
  const cardHitAreas: Mesh[] = [];
  const flips = new Map<number, CardFlip>();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let flipFrame = 0;
  let unwrapFrame = 0;
  let poseGift: ((t: number) => void) | undefined;
  const surfaceMaterials: MeshStandardMaterial[] = [];
  const cardMaterials: Record<CardFace, MeshBasicMaterial[]> = { down: [], up: [], matched: [] };
  let turnCard: ((index: number) => void) | undefined;
  let useRunway: ((position: number, hitSleigh: boolean) => void) | undefined;
  let focusedCard: number | null = null;
  const cardFocus = new Group();
  const gifts = new Map<Group, GameId>();
  const materials = new Map<number, MeshStandardMaterial>();

  function mesh(geometry: BoxGeometry | CylinderGeometry | SphereGeometry | ConeGeometry, color: number, x: number, y: number, z: number, parent = scene as Scene | Group) {
    let material = materials.get(color);
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: 0.75 });
      materials.set(color, material);
    }
    const object = new Mesh(geometry, material);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }
  function box(w: number, h: number, d: number, color: number, x: number, y: number, z: number, parent?: Group) {
    return mesh(new BoxGeometry(w, h, d), color, x, y, z, parent);
  }

  function prop(x: number, y: number, z: number) {
    const group = new Group();
    group.position.set(x, y, z);
    scene.add(group);
    return group;
  }

  function applySurface(object: Mesh, surface: Parameters<typeof venueMaterial>[0]) {
    const material = venueMaterial(surface);
    object.material = material;
    surfaceMaterials.push(material);
  }

  scene.background = new Color(venue === 2 ? 0x152e41 : 0x231713);
  scene.add(new AmbientLight(venue === 2 ? 0xc9ecff : 0xffdfbb, 1.6));
  const light = new DirectionalLight(venue === 2 ? 0xaadaff : 0xffc27d, 2.5);
  light.position.set(-3, 6, 4);
  scene.add(light);

  if (venue === 'table') {
    camera.position.set(0, 4.8, 7.4);
    camera.lookAt(0, 0.95, 0);
    box(11, 0.22, 6, 0x603b29, 0, 0, 0);
    box(9.2, 0.024, 2.55, 0x903745, 0, 0.12, 0);
    for (const z of [-1.18, 1.18]) box(9.2, 0.025, 0.038, gold, 0, 0.14, z);
    for (const id of gameIds) {
      const gift = new Group();
      gift.position.set((id - 2) * 2.55, 0.14, 0);
      gift.rotation.y = (2 - id) * 0.17;
      scene.add(gift);
      gifts.set(gift, id);
      const height = id === 3 ? 0.32 : id === 2 ? 1.46 : 1.12;
      const color = giftColors[id - 1];
      const opened = progress?.wins.includes(id) && progress.pending !== id;
      if (id === 3) {
        box(1.8, 0.08, 1.22, 0xe5c89e, 0, 0.08, 0, gift);
        const flap = mesh(new ConeGeometry(0.94, 0.05, 3), 0xfde5bc, 0, 0.15, opened ? -0.57 : 0, gift);
        flap.scale.z = 0.68;
        if (opened) {
          flap.rotation.x = -0.85;
          const letter = box(1.36, 0.04, 1.20, 0xffedc5, 0.15, 0.24, -0.28, gift);
          letter.rotation.y = -0.15;
          if (opening === id) poseGift = (t) => {
            flap.rotation.x = -0.85 * t;
            letter.position.z = 0.14 - 0.42 * t;
            letter.position.y = 0.14 + 0.10 * t;
          };
          for (let line = 0; line < 3; line++) box(0.78 - line * 0.11, 0.01, 0.025, 0x96664e, 0.13, 0.267, -0.52 + line * 0.14, gift);
        }
        const loose = progress && canPlay(3, progress.wins);
        box(0.16, 0.035, 1.35, gold, loose ? 1.06 : 0, loose ? 0.05 : 0.19, 0, gift).rotation.y = loose ? -0.62 : 0;
        mesh(new CylinderGeometry(0.15, 0.15, 0.05, 12), 0x953144, loose ? 0.94 : 0, loose ? 0.09 : 0.23, loose ? 0.26 : 0, gift);
        continue;
      }
      if (opened) {
        box(1.75, 0.08, 1.40, 0x442820, 0, 0.05, 0, gift);
        for (const sign of [-1, 1]) {
          box(1.77, height * 0.7, 0.09, color, 0, height * 0.35, sign * 0.69, gift);
          box(0.09, height * 0.7, 1.4, color, sign * 0.84, height * 0.35, 0, gift);
        }
        const lid = box(1.87, 0.13, 1.45, color, -0.32, height * 0.50, -0.99, gift);
        lid.rotation.set(0.65, -0.23, 0.12);
        if (opening === id) poseGift = (t) => {
          lid.position.set(-0.32 * t, height * (0.74 - 0.24 * t) + Math.sin(t * Math.PI) * 0.66, -0.99 * t);
          lid.rotation.set(0.65 * t, -0.23 * t, 0.12 * t);
        };
        box(0.17, 0.03, 1.61, gold, 0.65, 0.03, 0.86, gift).rotation.y = -0.71;
        continue;
      }
      box(1.77, height, 1.42, color, 0, height / 2, 0, gift);
      box(1.9, 0.15, 1.55, color, 0, height, 0, gift);
      box(0.23, height + 0.17, 1.565, gold, 0, height / 2, 0, gift);
      box(1.915, 0.04, 0.24, gold, 0, height + 0.087, 0, gift);
      for (const side of [-1, 1]) {
        const bow = mesh(new SphereGeometry(0.23, 16, 8), gold, side * 0.23, height + 0.2, 0, gift);
        bow.scale.set(1.25, 0.5, 0.65);
        bow.rotation.z = side * 0.36;
      }
      const model = id === 1 ? 'present-a-cube' : 'present-b-cube';
      void models.place(gift, `holiday-kit/${model}`, [1.94, height + 0.28, 1.62], redraw, { replace: true });
    }
  } else if (venue === 1) {
    camera.position.set(0, 6.5, 3.75);
    camera.lookAt(0, 1.08, -0.6);
    box(16, 0.22, 13, 0x56372c, 0, -0.12, 0);
    box(15, 5, 0.2, 0x6d303a, 0, 2.5, -3.6);
    for (let x = -7; x <= 7; x++) {
      box(0.05, 4.5, 0.08, 0x9b4d51, x, 2.25, -3.45);
    }
    box(14, 0.1, 0.12, gold, 0, 1.15, -3.42);
    void models.place(prop(0, 0.88, -3.31), 'holiday-kit/wreath-decorated', [0.95, 0.90, 0.35], redraw);
    mesh(new CylinderGeometry(2.6, 2.65, 0.23, 48), 0x5e3426, 0, 0.94, -0.6);
    applySurface(mesh(new CylinderGeometry(2.4, 2.4, 0.02, 48), 0x285442, 0, 1.07, -0.6), 'felt');
    mesh(new CylinderGeometry(0.38, 0.68, 0.9, 20), 0x714431, 0, 0.45, -0.6);
    cardMaterials.down.push(cardSurface('down', '🎀'), cardSurface('down', '🔔'));
    for (const { icon } of memorySymbols) {
      cardMaterials.up.push(cardSurface('up', icon));
      cardMaterials.matched.push(cardSurface('matched', icon));
    }
    const geometry = new BoxGeometry(0.68, 0.045, 0.9);
    const hitGeometry = new PlaneGeometry(0.68, 0.9);
    const edge = new MeshStandardMaterial({ color: 0xe9c791, roughness: 0.8 });
    surfaceMaterials.push(edge);
    for (let index = 0; index < 12; index++) {
      const x = (index % 4 - 1.5) * 0.83;
      const z = -0.6 + (Math.floor(index / 4) - 1) * 1.04;
      const card = new Mesh(geometry, [edge, edge, cardMaterials.down[0], cardMaterials.up[0], edge, edge]);
      card.position.set(x, cardHeight, z);
      const hitArea = new Mesh(hitGeometry, cardMaterials.down[0]);
      hitArea.rotation.x = -Math.PI / 2;
      hitArea.position.set(x, 1.129, z);
      hitArea.visible = false;
      cards.push(card);
      cardHitAreas.push(hitArea);
      scene.add(card, hitArea);
    }
    for (const side of [-1, 1]) {
      box(0.78, 0.025, 0.027, 0xffe6a1, 0, 0, side * 0.48, cardFocus);
      box(0.027, 0.025, 0.98, 0xffe6a1, side * 0.38, 0, 0, cardFocus);
    }
    cardFocus.visible = false;
    scene.add(cardFocus);
  } else {
    camera.position.set(7.1, 5.4, -3.25);
    camera.lookAt(0, 0, -3.25);
    box(25, 0.2, 22, 0xb5d6d7, 0, -0.16, -4);
    runway = box(2.65, 0.035, runwayLength + 0.8, 0x528ea4, 0, -0.038, runwayZ(50));
    landingZone = box(2.45, 0.026, 1, 0xf3bb55, 0, -0.003, runwayZ(50));
    applySurface(runway, 'ice');
    applySurface(landingZone, 'landing');
    for (let index = 0; index < 8; index++) {
      const z = 0.55 - index * 1.08;
      for (const side of [-1, 1]) {
        box(0.09, 0.05, 0.68, 0xe6f5ef, side * 1.23, 0, z);
        const x = side * (3.25 + (index % 3) * 0.72);
        const tree = prop(x, 0, z - 0.6);
        mesh(new ConeGeometry(0.59, 1.7, 8), 0x326373, 0, 0.8, 0, tree);
        mesh(new ConeGeometry(0.44, 1.12, 8), 0xc2e1e0, 0, 1.15, 0, tree);
        const model = index % 3 === 1 ? 'tree-snow-a' : 'tree-snow-b';
        void models.place(tree, `holiday-kit/${model}`, [1.65, 1.8 + (index % 3) * 0.22, 1.65], redraw, { replace: true, rotation: index });
      }
    }
    for (const [index, { center }] of courierTargets.entries()) {
      const z = runwayZ(center);
      const recipient = prop(-1.81, 0, z);
      mesh(new SphereGeometry(0.24, 12, 10), 0xeaf6ff, 0, 0.22, 0, recipient);
      mesh(new SphereGeometry(0.16, 12, 10), 0xeaf6ff, 0, 0.53, 0, recipient);
      void models.place(recipient, 'holiday-kit/snowman', [0.6, 0.88, 0.65], redraw, { replace: true, rotation: Math.PI / 2 });
      const delivery = prop(-1.68, 0, z + 0.32);
      box(0.24, 0.22, 0.24, giftColors[index], 0, 0.11, 0, delivery);
      box(0.07, 0.23, 0.25, gold, 0, 0.12, 0, delivery);
      void models.place(delivery, 'holiday-kit/present-b-rectangle', [0.33, 0.29, 0.3], redraw, { replace: true, rotation: index });
      delivery.visible = false;
      deliveries.push(delivery);
    }
    void models.place(prop(-3, -0.12, 0.92), 'nature-kit/rock_smallA', [1.1, 0.55, 0.85], redraw, { rotation: 0.5 });
    void models.place(prop(2.7, 0, -7.9), 'mini-forest/rocks-low', [1.3, 0.75, 1.1], redraw);
    sleigh = prop(0, 0.08, runwayStart);
    const sled = new Group();
    sleigh.add(sled);
    box(0.95, 0.26, 1.2, 0xa5414d, 0, 0.28, 0, sled);
    box(0.95, 0.53, 0.18, 0xa5414d, 0, 0.57, -0.48, sled);
    for (const x of [-0.39, 0.39]) box(0.11, 0.08, 1.55, gold, x, 0.06, 0, sled);
    void models.place(sled, 'holiday-kit/sled', [1.0, 0.68, 1.62], redraw, { replace: true });
    scene.add(basket, guide, imprint);
    imprint.visible = false;
    box(0.32, 0.015, 0.08, 0x492e49, -0.10, 0.04, 0, imprint).rotation.y = 0.6;
    box(0.32, 0.015, 0.08, 0x492e49, 0.10, 0.04, 0, imprint).rotation.y = -0.6;
    for (const side of [-1, 1]) {
      box(0.38, 0.012, 0.035, 0xfff2cb, 0, 0.04, side * 0.21, guide);
      box(0.035, 0.012, 0.43, 0xfff2cb, side * 0.18, 0.04, 0, guide);
    }
    guideMaterial = new MeshStandardMaterial({ color: 0xfff2cb, transparent: true, depthWrite: false });
    surfaceMaterials.push(guideMaterial);
    for (const edge of guide.children) {
      if (edge instanceof Mesh) edge.material = guideMaterial;
    }
    basket.visible = false;
    box(0.44, 0.26, 0.48, 0xb47b44, 0, 0, 0, basket);
    box(0.46, 0.06, 0.50, gold, 0, 0.13, 0, basket);
    box(0.08, 0.28, 0.50, 0xb8344c, 0, 0, 0, basket);
    parcel.position.set(0, 0.17, 0.13);
    sleigh.add(parcel);
    box(0.52, 0.37, 0.5, 0x3d735e, 0, 0.19, 0, parcel);
    box(0.13, 0.39, 0.52, gold, 0, 0.19, 0, parcel);
    void models.place(parcel, 'holiday-kit/present-b-rectangle', [0.58, 0.48, 0.62], redraw, { replace: true });
  }

  let contextLost = false;
  function render() {
    if (contextLost) return;
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    camera.aspect = width / height;
    // Keep the playfield above the controls while drawing to the entire canvas.
    camera.setViewOffset(width, height, 0, height * (venue === 'table' ? 0.045 : 0.10), width, height);
    const horizontal = venue === 2 ? 0.62 : venue === 1 ? 0.35 : 0.63;
    const minimum = venue === 1 ? 38 : 34;
    camera.fov = Math.max(minimum, 2 * Math.atan(horizontal / camera.aspect) * 180 / Math.PI);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  }
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  function aim(event: PointerEvent) {
    const rect = canvas.getBoundingClientRect();
    pointer.set((event.clientX - rect.left) * 2 / rect.width - 1, 1 - (event.clientY - rect.top) * 2 / rect.height);
    raycaster.setFromCamera(pointer, camera);
  }
  function giftAt() {
    const [hit] = raycaster.intersectObjects([...gifts.keys()], true);
    let object: Object3D | null | undefined = hit?.object;
    while (object && object !== scene) {
      if (object instanceof Group && gifts.has(object)) return gifts.get(object);
      object = object.parent ?? undefined;
    }
  }
  function cardAt() {
    const [hit] = raycaster.intersectObjects(cardHitAreas);
    return hit ? cardHitAreas.indexOf(hit.object as Mesh) : -1;
  }
  function runwayAt() {
    if (!runway || !sleigh) return;
    const [hit] = raycaster.intersectObjects([runway, sleigh], true);
    if (hit) return {
      hitSleigh: hit.object !== runway,
      position: Math.max(0, Math.min(100, Math.round((runwayStart - hit.point.z) * 100 / runwayLength))),
    };
  }
  const hover = (event: PointerEvent) => {
    aim(event);
    canvas.style.cursor = giftAt() || cardAt() >= 0 || runwayAt() ? 'pointer' : '';
  };
  const select = (event: PointerEvent) => {
    if (event.button !== 0) return;
    aim(event);
    const id = giftAt();
    if (id) {
      choose?.(id);
      return;
    }
    const card = cardAt();
    if (card >= 0) turnCard?.(card);
    const track = runwayAt();
    if (track) useRunway?.(track.position, track.hitSleigh);
  };
  const loseContext = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    finishFlips();
    host.classList.remove('webgl');
  };
  const restoreContext = () => {
    contextLost = false;
    host.classList.add('webgl');
    render();
  };
  canvas.addEventListener('pointermove', hover);
  canvas.addEventListener('click', select);
  canvas.addEventListener('webglcontextlost', loseContext);
  canvas.addEventListener('webglcontextrestored', restoreContext);
  const resize = new ResizeObserver(render);
  resize.observe(host);
  const uiResize = new ResizeObserver(() => uiElements.forEach((object) => uiLayer.setBounds(object, panelBounds())));
  uiResize.observe(host);
  restoreContext();
  if (poseGift && !reduced.matches) {
    const start = performance.now();
    const unwrap = (now: number) => {
      const t = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - start) / 510));
      poseGift!(t * t * (3 - 2 * t));
      redraw();
      if (t < 1) unwrapFrame = requestAnimationFrame(unwrap);
    };
    unwrap(start);
  }
  reduced.addEventListener('change', onMotionPreference);

  function dispose() {
    resize.disconnect();
    uiResize.disconnect();
    uiLayer.dispose();
    cancelAnimationFrame(unwrapFrame);
    cancelAnimationFrame(flipFrame);
    reduced.removeEventListener('change', onMotionPreference);
    canvas.removeEventListener('pointermove', hover);
    canvas.removeEventListener('click', select);
    canvas.removeEventListener('webglcontextlost', loseContext);
    canvas.removeEventListener('webglcontextrestored', restoreContext);
    models.dispose();
    const geometries = new Set(scene.getObjectsByProperty('isMesh', true).map((object) => (object as Mesh).geometry));
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    surfaceMaterials.forEach((material) => material.dispose());
    for (const material of Object.values(cardMaterials).flat()) {
      material.map?.dispose();
      material.dispose();
    }
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    host.classList.remove('webgl');
  }
  function redraw() {
    if (!contextLost) renderer.render(scene, camera);
  }
  function poseCard(index: number, angle: number) {
    const card = cards[index];
    card.rotation.x = angle;
    card.position.y = cardHeight + Math.sin(angle) * 0.43;
  }

  function animateFlips(time: number) {
    flipFrame = 0;
    for (const [index, { from, to, started }] of flips) {
      const progress = Math.max(0, Math.min(1, (time - started) / flipDuration));
      const eased = progress * progress * (3 - 2 * progress);
      poseCard(index, from + (to - from) * eased);
      if (progress === 1) flips.delete(index);
    }
    redraw();
    if (flips.size) flipFrame = requestAnimationFrame(animateFlips);
  }

  function finishFlips() {
    cancelAnimationFrame(flipFrame);
    flipFrame = 0;
    for (const [index, { to }] of flips) poseCard(index, to);
    flips.clear();
    redraw();
  }

  function onMotionPreference() {
    if (reduced.matches) finishFlips();
  }

  return {
    mountUi,
    dispose,
    flipDuration: () => reduced.matches || contextLost ? 0 : flipDuration,
    bindCards(turn) { turnCard = turn; },
    showCard(index, face, symbol, bell) {
      const card = cards[index];
      if (!card) return;
      card.material[2] = cardMaterials.down[Number(bell)];
      if (face === 'down' && card.rotation.x === 0) redraw();
      if (face !== 'down') card.material[3] = cardMaterials[face][symbol];
      const to = face === 'down' ? 0 : Math.PI;
      const from = card.rotation.x;
      const active = flips.get(index);
      if ((active?.to ?? from) === to) {
        if (face === 'matched') redraw();
        return;
      }
      if (reduced.matches || contextLost) {
        flips.delete(index);
        poseCard(index, to);
        redraw();
        return;
      }
      flips.set(index, { from, to, started: performance.now() });
      if (!flipFrame) flipFrame = requestAnimationFrame(animateFlips);
    },
    focusCard(index) {
      if (focusedCard === index) return;
      focusedCard = index;
      cardFocus.visible = index !== null;
      if (index !== null) {
        cardFocus.position.copy(cardHitAreas[index].position);
      }
      redraw();
    },
    bindRunway(action) { useRunway = action; },
    moveSleigh(position) {
      if (!sleigh || sleigh.position.z === runwayZ(position)) return;
      sleigh.position.z = runwayZ(position);
      redraw();
    },
    aimGuide(position, opacity = 1) {
      if (!guideMaterial) return;
      if (position === null && !guide.visible) return;
      guideMaterial.opacity = opacity;
      guide.visible = position !== null;
      if (position !== null) guide.position.set(0.56, 0, runwayZ(position));
      redraw();
    },
    landingMark(position) {
      imprint.visible = position !== null;
      if (position !== null) imprint.position.set(0.56, 0, runwayZ(position));
      redraw();
    },
    moveParcel(position) {
      if (!sleigh) return;
      if (position === null) {
        sleigh.add(parcel);
        parcel.position.set(0, 0.17, 0.13);
      } else {
        if (parcel.parent !== scene) scene.add(parcel);
        parcel.position.set(0.56, 0.03, runwayZ(position));
      }
      redraw();
    },
    raiseBasket(center, raised) {
      basket.visible = raised;
      basket.position.set(-1.48, 0.52, runwayZ(center));
      redraw();
    },
    showDelivered(count) {
      deliveries.forEach((delivery, index) => { delivery.visible = index < count; });
      redraw();
    },
    showLandingZone(center, width) {
      if (!landingZone) return;
      landingZone.position.z = runwayZ(center);
      landingZone.scale.z = runwayLength * width / 100;
      redraw();
    },
  };
}
