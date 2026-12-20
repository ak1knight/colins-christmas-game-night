/// <reference types="vite/client" />

import { Box3, Group, Mesh, Texture, Vector3, type Material } from 'three';

type Dimensions = [width: number, height: number, depth: number];

export function createModelLibrary() {
  let loader: Promise<import('three/addons/loaders/GLTFLoader.js').GLTFLoader> | undefined;
  const pending = new Map<string, Promise<Group | null>>();
  const loaded = new Set<Group>();
  const placements = new Set<Group>();
  let disposed = false;

  function release(model: Group) {
    const geometries = new Set<Mesh['geometry']>();
    const materials = new Set<Material>();
    const textures = new Set<Texture>();
    model.traverse((node) => {
      if (!(node instanceof Mesh)) return;
      geometries.add(node.geometry);
      for (const material of [node.material].flat() as Material[]) materials.add(material);
    });
    geometries.forEach((geometry) => geometry.dispose());
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value instanceof Texture) textures.add(value);
      }
      material.dispose();
    }
    for (const texture of textures) {
      texture.dispose();
      if (typeof ImageBitmap !== 'undefined' && texture.image instanceof ImageBitmap) texture.image.close();
    }
  }

  function load(path: string) {
    let request = pending.get(path);
    if (!request) {
      loader ??= import('three/addons/loaders/GLTFLoader.js').then(({ GLTFLoader }) => new GLTFLoader());
      request = loader.then((gltf) => gltf.loadAsync(`${import.meta.env.BASE_URL}models/${path}.glb`)).then(({ scene }) => {
        if (disposed) {
          release(scene);
          return null;
        }
        loaded.add(scene);
        return scene;
      }, (error: unknown) => {
        console.warn(`Could not load model ${path}`, error);
        return null;
      });
      pending.set(path, request);
    }
    return request;
  }

  async function place(parent: Group, path: string, dimensions: Dimensions, redraw: () => void, options: { replace?: boolean; rotation?: number } = {}) {
    const fallback = options.replace ? [...parent.children] : [];
    const source = await load(path);
    if (!source || disposed) return;
    const pivot = new Group();
    pivot.name = path;
    const model = source.clone(true);
    model.rotation.y += options.rotation ?? 0;
    pivot.add(model);
    const bounds = new Box3().setFromObject(pivot);
    const size = bounds.getSize(new Vector3());
    if (bounds.isEmpty() || size.x <= 0 || size.y <= 0 || size.z <= 0) return;
    const center = bounds.getCenter(new Vector3());
    const scale = Math.min(dimensions[0] / size.x, dimensions[1] / size.y, dimensions[2] / size.z);
    model.position.sub(new Vector3(center.x, bounds.min.y, center.z));
    pivot.scale.setScalar(scale);
    for (const object of fallback) object.traverse((part) => part.layers.disable(0));
    parent.add(pivot);
    placements.add(pivot);
    redraw();
  }

  return {
    place,
    dispose() {
      disposed = true;
      placements.forEach((pivot) => pivot.removeFromParent());
      placements.clear();
      for (const model of loaded) release(model);
      loaded.clear();
      pending.clear();
    },
  };
}
