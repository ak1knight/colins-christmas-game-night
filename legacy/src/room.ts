import {
  AmbientLight, BoxGeometry, CanvasTexture, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  Group, Mesh, MeshStandardMaterial, PerspectiveCamera, PointLight, Raycaster, Scene,
  PlaneGeometry, MeshBasicMaterial, Sprite, SpriteMaterial, SRGBColorSpace, SphereGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { type ClueId } from './game';
import { createModelLibrary } from './models';
import { mountThreeUi, type ThreeUiLayer } from './ui-scene';

const wood = 0x8f4b32;
const darkWood = 0x512c25;
const gold = 0xffc15d;
const red = 0xb64b50;
const green = 0x32684f;
const cream = 0xffe2a2;

type StudyObject = ClueId | 'chest';

export interface Room {
  lightSlip: (clue: string) => void;
  moveTrain: (distance: number, code: string) => void;
  openChest: () => void;
  dispose: () => void;
  setProgress: (found: number, total: number) => void;
  mountUi: (element: HTMLElement) => () => void;
}

export function mountRoom(host: HTMLElement, inspect: (id: StudyObject) => void, coupled: [string, string]): Room {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return { lightSlip() {}, moveTrain() {}, dispose: () => {}, setProgress: () => {}, openChest: () => {}, mountUi: () => () => {} };
  }

  const scene = new Scene();
  const models = createModelLibrary();
  const camera = new PerspectiveCamera(52, 1, 0.1, 60);
  camera.position.set(0, 2.85, 5.9);
  camera.lookAt(0, 1.6, -0.55);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);
  host.classList.add('webgl');
  const uiLayer: ThreeUiLayer = mountThreeUi(host);
  const uiElements = new Map<HTMLElement, ReturnType<ThreeUiLayer['addElement']>>();
  const panelBounds = () => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    const panelWidth = Math.min(450, Math.max(240, width - 24));
    const panelHeight = Math.min(300, Math.max(185, Math.floor(height * 0.42)));
    return { x: Math.max(12, width - panelWidth - 12), y: Math.max(12, height - panelHeight - 12), width: panelWidth, height: panelHeight };
  };
  const mountUi = (element: HTMLElement) => {
    Object.assign(element.style, { boxSizing: 'border-box', maxHeight: '100%', overflow: 'auto' });
    const object = uiLayer.addElement(element, panelBounds());
    uiElements.set(element, object);
    return () => uiElements.delete(element);
  };

  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const roots = new Map<StudyObject, Group>();
  const materials = new Map<number, MeshStandardMaterial>();
  const mat = (color: number) => {
    let material = materials.get(color);
    if (!material) {
      material = new MeshStandardMaterial({ color, roughness: 0.78 });
      materials.set(color, material);
    }
    return material;
  };
  const box = (target: Group | Scene, color: number, dimensions: [number, number, number], position: [number, number, number]) => {
    const mesh = new Mesh(new BoxGeometry(...dimensions), mat(color));
    mesh.position.set(...position);
    target.add(mesh);
    return mesh;
  };
  const group = (id: StudyObject, x: number, y: number, z: number) => {
    const object = new Group();
    object.position.set(x, y, z);
    roots.set(id, object);
    scene.add(object);
    return object;
  };

  scene.add(new AmbientLight(0xffedd2, 2));
  const key = new DirectionalLight(0xffbb79, 2.6);
  key.position.set(4, 7, 3);
  scene.add(key);
  const fill = new DirectionalLight(0x81b7b0, 1);
  fill.position.set(-4, 3, -4);
  scene.add(fill);

  box(scene, darkWood, [13, 0.24, 13], [0, -0.21, 2]);
  for (let row = 0; row < 19; row++) {
    box(scene, [0xbb8257, 0xa56f49, 0xb47b4e][row % 3], [12.9, 0.12, 0.55], [0, -0.05, row * 0.56 - 2.52]);
  }
  box(scene, 0x355c52, [8.12, 3.7, 0.13], [0, 1.85, -2.8]);
  box(scene, 0x40675a, [0.13, 4.35, 9.3], [-4, 2.17, 1.82]);
  box(scene, 0x334d46, [0.13, 4.35, 9.3], [4, 2.17, 1.82]);
  box(scene, 0x47362e, [8.12, 0.15, 9.3], [0, 4.35, 1.82]);
  box(scene, 0x355c52, [8.12, 0.65, 0.13], [0, 4.02, -2.8]);
  box(scene, darkWood, [0.16, 0.16, 9.3], [3.91, 0.16, 1.82]);
  box(scene, darkWood, [8.12, 0.16, 0.18], [0, 0.16, -2.69]);
  box(scene, darkWood, [0.16, 0.16, 9.3], [-3.91, 0.16, 1.82]);
  box(scene, wood, [8.1, 0.14, 0.2], [0, 3.68, -2.7]);

  box(scene, darkWood, [2.22, 2.14, 0.13], [-1.57, 2.2, -2.65]);
  box(scene, 0x355169, [1.98, 1.9, 0.14], [-1.57, 2.2, -2.57]);
  box(scene, gold, [0.07, 1.9, 0.04], [-1.57, 2.2, -2.49]);
  box(scene, gold, [1.98, 0.07, 0.04], [-1.57, 2.2, -2.49]);
  const moon = new Mesh(new CircleGeometry(0.26, 24), mat(cream));
  moon.position.set(-2.05, 2.73, -2.48);
  scene.add(moon);
  for (const [x, y] of [[-2.33, 2.4], [-1.9, 1.9], [-0.96, 2.82], [-1.1, 2.47], [-0.85, 1.62]]) {
    box(scene, cream, [0.055, 0.055, 0.02], [x, y, -2.48]);
  }

  const rug = new Mesh(new CylinderGeometry(1.66, 1.66, 0.024, 40), mat(0x873744));
  rug.position.set(0.12, 0.035, 1.2);
  rug.scale.z = 0.72;
  scene.add(rug);
  const trim = new Mesh(new TorusGeometry(1.5, 0.023, 6, 42), mat(cream));
  trim.position.set(0.12, 0.055, 1.2);
  trim.rotation.x = -Math.PI / 2;
  trim.scale.y = 0.72;
  scene.add(trim);

  const desk = group('desk', 0.77, 0, -1.18);
  box(desk, darkWood, [2.66, 0.2, 1.36], [0, 1.42, 0]);
  box(desk, wood, [2.45, 0.38, 1.2], [0, 1.19, 0]);
  for (const x of [-1.05, 1.05]) for (const z of [-0.46, 0.46]) {
    box(desk, darkWood, [0.23, 1.11, 0.23], [x, 0.57, z]);
  }
  box(desk, gold, [0.28, 0.055, 0.055], [0, 1.19, 0.62]);
  const paper = new Group();
  desk.add(paper);
  paper.position.set(-0.44, 1.54, 0.14);
  paper.rotation.y = -0.24;
  box(paper, cream, [0.73, 0.045, 0.49], [0, 0, 0]);
  const paperFace = new MeshBasicMaterial({ color: cream });
  const writing = new Mesh(new PlaneGeometry(0.70, 0.46), paperFace);
  writing.position.y = 0.024;
  writing.rotation.x = -Math.PI / 2;
  paper.add(writing);
  const fold = box(paper, gold, [0.14, 0.035, 0.16], [0.27, 0.03, 0.15]);
  fold.rotation.z = -0.2;

  const candle = group('candle', 1.57, 1.54, -1.28);
  const holder = new Mesh(new CylinderGeometry(0.24, 0.27, 0.085, 20), mat(gold));
  candle.add(holder);
  const wax = new Mesh(new CylinderGeometry(0.11, 0.13, 0.51, 16), mat(cream));
  wax.position.y = 0.27;
  candle.add(wax);
  const flameMat = new MeshStandardMaterial({ color: 0xffd672, emissive: 0xff8019, emissiveIntensity: 1.3 });
  const flame = new Mesh(new SphereGeometry(0.085, 12, 8), flameMat);
  flame.position.y = 0.6;
  flame.scale.y = 1.75;
  candle.add(flame);
  const candleLight = new PointLight(0xffad54, 11, 3.5, 2);
  candleLight.position.y = 0.68;
  candle.add(candleLight);

  const tree = group('tree', 2.66, 0, 0.55);
  const trunk = new Mesh(new CylinderGeometry(0.16, 0.19, 0.75, 12), mat(darkWood));
  trunk.position.y = 0.41;
  tree.add(trunk);
  for (const [radius, height, y, color] of [[1.03, 1.35, 1.03, green], [0.81, 1.23, 1.64, 0x408463], [0.61, 1.19, 2.2, 0x548e69]]) {
    const bough = new Mesh(new ConeGeometry(radius, height, 10), mat(color));
    bough.position.y = y;
    tree.add(bough);
  }
  const baubles = [[0.3, 1.08, 0.59], [-0.54, 1, 0.45], [0.63, 0.92, 0.24], [0.44, 1.72, 0.32], [-0.22, 1.61, 0.49], [0.17, 2.2, 0.35]];
  baubles.forEach(([x, y, z], index) => {
    const bulb = new Mesh(new SphereGeometry(0.11, 10, 8), mat(index % 2 ? gold : red));
    bulb.position.set(x, y, z);
    tree.add(bulb);
  });
  box(tree, gold, [0.22, 0.22, 0.22], [0, 2.88, 0]).rotation.z = Math.PI / 4;
  void models.place(tree, 'holiday-kit/tree-decorated', [2.1, 2.95, 2.1], () => render(), { replace: true });
  box(tree, cream, [0.18, 0.23, 0.03], [-0.25, 1.26, 0.44]).rotation.z = -0.27;

  const lamps: Sprite[] = [];
  const digits: CanvasTexture[] = [];
  for (const z of [1.14, 1.52]) box(scene, darkWood, [4.36, 0.035, 0.055], [-0.08, 0.075, z]);
  for (let x = -2.15; x < 2.1; x += 0.29) box(scene, wood, [0.07, 0.035, 0.52], [x, 0.057, 1.33]);
  for (let i = 0; i < 3; i++) {
    const lamp = new Sprite(new SpriteMaterial({ color: 0x615749 }));
    lamp.position.set(-1.5 + (i + 1) * 0.94, 0.55, 0.80);
    lamp.scale.set(0.31, 0.35, 1);
    box(scene, gold, [0.05, 0.44, 0.05], [lamp.position.x, 0.24, 0.8]);
    lamps.push(lamp);
    scene.add(lamp);
  }
  const train = group('train', -1.5, 0.04, 1.33);
  train.rotation.y = -0.24;
  box(train, darkWood, [1.62, 0.08, 0.61], [0, 0.08, 0]);
  box(train, red, [0.63, 0.46, 0.52], [-0.4, 0.41, 0]);
  box(train, darkWood, [0.7, 0.08, 0.63], [-0.4, 0.68, 0]);
  const boiler = new Mesh(new CylinderGeometry(0.2, 0.2, 0.85, 14), mat(green));
  boiler.position.set(0.24, 0.35, 0);
  boiler.rotation.z = Math.PI / 2;
  train.add(boiler);
  const chimney = new Mesh(new CylinderGeometry(0.12, 0.1, 0.29, 12), mat(darkWood));
  chimney.position.set(0.53, 0.62, 0);
  train.add(chimney);
  for (const x of [-0.55, 0, 0.56]) for (const z of [-0.31, 0.31]) {
    const wheel = new Mesh(new CylinderGeometry(0.17, 0.17, 0.085, 14), mat(darkWood));
    wheel.position.set(x, 0.165, z);
    wheel.rotation.x = Math.PI / 2;
    train.add(wheel);
  }

  void models.place(train, 'holiday-kit/train-locomotive', [1.69, 0.96, 0.76], () => render(), { replace: true });
  box(train, gold, [0.18, 0.16, 0.03], [-0.30, 0.45, 0.31]);

  const tagCanvas = document.createElement('canvas');
  tagCanvas.width = 512;
  tagCanvas.height = 100;
  const tagInk = tagCanvas.getContext('2d')!;
  tagInk.fillStyle = '#e8c588';
  tagInk.fillRect(0, 8, 206, 84);
  tagInk.fillRect(306, 8, 206, 84);
  tagInk.fillStyle = '#402316';
  tagInk.font = 'bold 42px Georgia';
  tagInk.textAlign = 'center';
  tagInk.fillText(coupled[0], 103, 65);
  tagInk.fillText(coupled[1], 409, 65);
  tagInk.fillStyle = '#ffda79';
  tagInk.fillText('→', 256, 65);
  const tagMap = new CanvasTexture(tagCanvas);
  tagMap.colorSpace = SRGBColorSpace;
  const tag = new Sprite(new SpriteMaterial({ map: tagMap }));
  tag.position.set(0, 0.55, 0.44);
  tag.scale.set(1.22, 0.24, 1);
  train.add(tag);

  const chest = group('chest', -2.95, 0, -0.25);
  box(chest, darkWood, [1.1, 0.62, 0.74], [0, 0.34, 0]);
  const lid = new Group();
  lid.position.set(0, 0.65, -0.38);
  chest.add(lid);
  box(lid, wood, [1.14, 0.2, 0.78], [0, 0.09, 0.38]);
  box(chest, gold, [1.16, 0.07, 0.08], [0, 0.52, 0.38]);
  box(chest, gold, [0.08, 0.55, 0.74], [-0.4, 0.4, 0]);
  box(chest, gold, [0.08, 0.55, 0.74], [0.4, 0.4, 0]);
  const lockMat = new MeshStandardMaterial({ color: gold, emissive: 0xff5a3c, emissiveIntensity: 0.1 });
  const padlock = new Mesh(new BoxGeometry(0.2, 0.22, 0.08), lockMat);
  padlock.position.set(0, 0.55, 0.42);
  chest.add(padlock);
  for (const [index, lamp] of lamps.entries()) {
    const dial = new Sprite(lamp.material);
    dial.scale.set(0.18, 0.21, 1);
    dial.position.set((index - 1) * 0.2, 0.37, 0.48);
    chest.add(dial);
  }
  const chestLight = new PointLight(0xffd27a, 0, 2.6, 2);
  chestLight.position.set(0, 1.1, 0.5);
  chest.add(chestLight);

  const flakeMat = new MeshStandardMaterial({ color: 0xffffff, emissive: 0xcfe3ff, emissiveIntensity: 0.6 });
  const flakes = Array.from({ length: 16 }, (_, index) => {
    const flake = new Mesh(new BoxGeometry(0.05, 0.05, 0.02), flakeMat);
    flake.userData = { x: -2.4 + (index * 0.37) % 1.7, y: 1.35 + (index * 0.29) % 1.7, speed: 0.12 + (index % 5) * 0.03 };
    flake.position.set(flake.userData.x, flake.userData.y, -2.47);
    scene.add(flake);
    return flake;
  });

  const selector = new Mesh(new TorusGeometry(0.36, 0.026, 6, 22), mat(gold));
  selector.rotation.x = -Math.PI / 2;
  selector.visible = false;
  scene.add(selector);
  const anchors = {
    desk: new Vector3(0.18, 1.52, -0.75),
    tree: new Vector3(2.66, 1.6, 0.95),
    train: new Vector3(-1.5, 0.87, 1.72),
    candle: new Vector3(1.62, 2.31, -1.12),
    chest: new Vector3(-2.95, 0.83, 0.25),
  };
  const hotspots = Array.from(host.querySelectorAll<HTMLElement>('[data-object]'));
  const hotspotUi = new Map<HTMLElement, ReturnType<ThreeUiLayer['addElement']>>();
  function positionHotspot(button: HTMLElement) {
    const point = anchors[button.dataset.object as StudyObject].clone().project(camera);
    const rect = button.getBoundingClientRect();
    const buttonWidth = Math.max(104, Math.ceil(rect.width));
    const buttonHeight = Math.max(39, Math.ceil(rect.height));
    const bounds = {
      x: (point.x + 1) * host.clientWidth / 2 - buttonWidth / 2,
      y: (1 - point.y) * host.clientHeight / 2 - buttonHeight / 2,
      width: buttonWidth,
      height: buttonHeight,
    };
    button.style.left = '0';
    button.style.top = '0';
    const object = hotspotUi.get(button);
    if (object) uiLayer.setBounds(object, bounds);
    else hotspotUi.set(button, uiLayer.addElement(button, bounds));
  }
  let contextLost = false;
  const render = () => {
    if (!contextLost) renderer.render(scene, camera);
  };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  let glow = 0;

  function animate(time: number) {
    const t = time / 1000;
    const flicker = 1 + Math.sin(t * 9) * 0.07 + Math.sin(t * 23.7) * 0.05;
    candleLight.intensity = 11 * flicker;
    flame.scale.set(1 + (flicker - 1) * 0.6, 1.75 * flicker, 1);
    chestLight.intensity = glow * (0.7 + Math.sin(t * 2.4) * 0.3);
    lockMat.emissiveIntensity = 0.1 + glow * 0.5;
    for (const flake of flakes) {
      const { x, y, speed } = flake.userData;
      const fall = (y - t * speed) % 1.7;
      flake.position.set(x + Math.sin(t + x * 4) * 0.06, 1.35 + (fall < 0 ? fall + 1.7 : fall), -2.47);
    }
    render();
    frame = requestAnimationFrame(animate);
  }
  const startMotion = () => {
    cancelAnimationFrame(frame);
    if (!reduced.matches && !contextLost) frame = requestAnimationFrame(animate);
  };

  function size() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!height || !width) return;
    camera.aspect = width / height;
    camera.setViewOffset(width, height, 0, height * 0.09, width, height);
    camera.fov = Math.max(48, 2 * Math.atan(0.80 / camera.aspect) * 180 / Math.PI);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(width, height);
    renderer.setClearColor(new Color(0x172022), 1);
    for (const button of hotspots) positionHotspot(button);
    render();
  }

  function hit(event: PointerEvent) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const selectable = Array.from(roots.values());
    const [intersection] = raycaster.intersectObjects(selectable, true);
    if (!intersection) return;
    let object = intersection.object;
    while (object.parent && object.parent !== scene) object = object.parent;
    for (const [id, root] of roots) if (root === object) return { id, root };
  }

  const canvas = renderer.domElement;
  const onHover = (event: PointerEvent) => {
    const result = hit(event);
    selector.visible = Boolean(result);
    if (result) {
      const center = result.root.getWorldPosition(new Vector3());
      selector.position.set(center.x, center.y + 0.095, center.z);
    }
    canvas.style.cursor = result ? 'pointer' : '';
    render();
  };
  const onLeave = () => {
    selector.visible = false;
    render();
  };
  const onInspect = (event: PointerEvent) => {
    const result = hit(event);
    if (result) inspect(result.id);
  };
  const onLoss = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    host.classList.remove('webgl');
    cancelAnimationFrame(frame);
  };
  const onRestore = () => {
    contextLost = false;
    host.classList.add('webgl');
    size();
    startMotion();
  };
  canvas.addEventListener('pointermove', onHover);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointerup', onInspect);
  canvas.addEventListener('webglcontextlost', onLoss);
  canvas.addEventListener('webglcontextrestored', onRestore);
  const observer = new ResizeObserver(size);
  observer.observe(host);
  const uiObserver = new ResizeObserver(() => uiElements.forEach((object) => uiLayer.setBounds(object, panelBounds())));
  uiObserver.observe(host);
  reduced.addEventListener('change', startMotion);
  size();
  startMotion();

  const setProgress = (found: number, total: number) => {
    glow = found / total;
    chestLight.intensity = glow;
    lockMat.emissiveIntensity = 0.1 + glow * 0.5;
    render();
  };

  const dispose = () => {
    cancelAnimationFrame(frame);
    reduced.removeEventListener('change', startMotion);
    observer.disconnect();
    canvas.removeEventListener('pointermove', onHover);
    canvas.removeEventListener('pointerleave', onLeave);
    canvas.removeEventListener('pointerup', onInspect);
    canvas.removeEventListener('webglcontextlost', onLoss);
    canvas.removeEventListener('webglcontextrestored', onRestore);
    paperFace.map?.dispose();
    paperFace.dispose();
    tagMap.dispose();
    tag.material.dispose();
    lamps.forEach(lamp => lamp.material.dispose());
    digits.forEach(texture => texture.dispose());
    models.dispose();
    scene.traverse((object) => {
      if (object instanceof Mesh) object.geometry.dispose();
    });
    for (const material of materials.values()) material.dispose();
    flameMat.dispose();
    lockMat.dispose();
    flakeMat.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
  const openChest = () => {
    lid.rotation.x = -Math.PI / 2.7;
    padlock.visible = false;
    glow = 5;
    chestLight.intensity = glow;
    render();
  };
  function lightSlip(clue: string) {
    paper.position.set(0.42, 1.91, 0.15);
    paper.rotation.set(0.78, -0.24, 0);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 320;
    const ink = canvas.getContext('2d')!;
    ink.fillStyle = '#ffdfa5';
    ink.fillRect(0, 0, 512, 320);
    ink.fillStyle = '#673924';
    ink.font = '34px Georgia';
    let line = '', y = 64;
    for (const word of clue.split(' ')) {
      if (ink.measureText(line + word).width > 450) {
        ink.fillText(line, 28, y);
        y += 47;
        line = '';
      }
      line += word + ' ';
    }
    ink.fillText(line, 28, y);
    paperFace.map = new CanvasTexture(canvas);
    paperFace.map.colorSpace = SRGBColorSpace;
    paperFace.needsUpdate = true;
    render();
  }

  function moveTrain(distance: number, code: string) {
    train.position.x = -1.5 + distance * 0.94;
    for (let i = digits.length; i < Math.floor(distance); i++) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 64;
      const ink = canvas.getContext('2d')!;
      ink.fillStyle = '#ffce72';
      ink.fillRect(0, 0, 64, 64);
      ink.fillStyle = '#402316';
      ink.font = 'bold 52px Georgia';
      ink.textAlign = 'center';
      ink.fillText(code[i], 32, 51);
      const texture = new CanvasTexture(canvas);
      texture.colorSpace = SRGBColorSpace;
      digits.push(texture);
      lamps[i].material.map = texture;
      lamps[i].material.color.set(0xffffff);
      lamps[i].material.needsUpdate = true;
    }
    anchors.train.x = train.position.x;
    const label = hotspots.find(button => button.dataset.object === 'train')!;
    positionHotspot(label);
    render();
  }

  return {
    dispose() { observer.disconnect(); uiObserver.disconnect(); uiLayer.dispose(); dispose(); },
    setProgress, openChest, moveTrain, lightSlip, mountUi,
  };
}
