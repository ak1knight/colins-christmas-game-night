import {
  AmbientLight, BoxGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  Group, Mesh, MeshStandardMaterial, OrthographicCamera, PointLight, Raycaster, Scene,
  SphereGeometry, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { type ClueId } from './game';

const wood = 0x8f4b32;
const darkWood = 0x512c25;
const gold = 0xffc15d;
const red = 0xb64b50;
const green = 0x32684f;
const cream = 0xffe2a2;

export interface Room {
  dispose: () => void;
  setProgress: (found: number, total: number) => void;
}

export function mountRoom(host: HTMLElement, inspect: (id: ClueId) => void): Room {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true });
  } catch {
    return { dispose: () => {}, setProgress: () => {} };
  }

  const scene = new Scene();
  const camera = new OrthographicCamera(-5, 5, 3.1, -3.1, 0.1, 60);
  camera.position.set(8.4, 7.5, 12);
  camera.lookAt(0, 1.3, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);
  host.classList.add('webgl');

  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const roots = new Map<ClueId, Group>();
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
  const group = (id: ClueId, x: number, y: number, z: number) => {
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

  box(scene, darkWood, [8.15, 0.24, 5.75], [0, -0.21, 0]);
  for (let row = 0; row < 10; row++) {
    box(scene, [0xbb8257, 0xa56f49, 0xb47b4e][row % 3], [8, 0.12, 0.55], [0, -0.05, row * 0.56 - 2.52]);
  }
  box(scene, 0x355c52, [8.12, 3.7, 0.13], [0, 1.85, -2.8]);
  box(scene, 0x40675a, [0.13, 3.7, 5.5], [-4, 1.85, -0.04]);
  box(scene, darkWood, [8.12, 0.16, 0.18], [0, 0.16, -2.69]);
  box(scene, darkWood, [0.16, 0.16, 5.5], [-3.91, 0.16, -0.04]);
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
  box(desk, cream, [0.73, 0.045, 0.49], [-0.44, 1.54, 0.14]).rotation.y = -0.24;
  const ink = box(desk, 0x6f3929, [0.48, 0.014, 0.027], [-0.43, 1.568, 0.13]);
  ink.rotation.y = -0.24;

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
  box(tree, cream, [0.18, 0.23, 0.03], [-0.36, 1.26, 0.58]).rotation.z = -0.27;

  const train = group('train', -1.5, 0.04, 1.33);
  train.rotation.y = -0.24;
  box(train, darkWood, [1.62, 0.08, 0.61], [0, 0.08, 0]);
  box(train, red, [0.63, 0.46, 0.52], [-0.4, 0.41, 0]);
  box(train, gold, [0.18, 0.16, 0.03], [-0.45, 0.45, 0.27]);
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

  const chest = new Group();
  chest.position.set(-3, 0, -1.7);
  scene.add(chest);
  box(chest, darkWood, [1.1, 0.62, 0.74], [0, 0.34, 0]);
  box(chest, wood, [1.14, 0.2, 0.78], [0, 0.74, 0]);
  box(chest, gold, [1.16, 0.07, 0.08], [0, 0.52, 0.38]);
  box(chest, gold, [0.08, 0.7, 0.8], [-0.4, 0.4, 0]);
  box(chest, gold, [0.08, 0.7, 0.8], [0.4, 0.4, 0]);
  const lockMat = new MeshStandardMaterial({ color: gold, emissive: 0xff5a3c, emissiveIntensity: 0.1 });
  const padlock = new Mesh(new BoxGeometry(0.2, 0.22, 0.08), lockMat);
  padlock.position.set(0, 0.55, 0.42);
  chest.add(padlock);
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
  const render = () => renderer.render(scene, camera);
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
    if (!reduced.matches) frame = requestAnimationFrame(animate);
  };

  function size() {
    const { clientWidth: width, clientHeight: height } = host;
    if (!height || !width) return;
    const aspect = width / height;
    const vertical = Math.max(3.1, 4.9 / aspect);
    camera.left = -vertical * aspect;
    camera.right = vertical * aspect;
    camera.top = vertical;
    camera.bottom = -vertical;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    renderer.setClearColor(new Color(0x251b20), 0);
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
    host.classList.remove('webgl');
    cancelAnimationFrame(frame);
  };
  const onRestore = () => {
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
  return { dispose, setProgress };
}
