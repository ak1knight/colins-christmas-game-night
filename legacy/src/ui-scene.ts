import {
  CSS3DObject,
  CSS3DRenderer,
} from 'three/addons/renderers/CSS3DRenderer.js';
import { OrthographicCamera, Scene } from 'three';

export interface UiBounds {
  /** Left edge in CSS pixels from the host's left edge. */
  x: number;
  /** Top edge in CSS pixels from the host's top edge. */
  y: number;
  width: number;
  height: number;
}

export interface ThreeUiLayer {
  /** Reparents an accessible DOM node into the CSS3D scene and positions it. */
  addElement(element: HTMLElement, bounds: UiBounds): CSS3DObject;
  /** Update an element's position and size after layout changes. */
  setBounds(object: CSS3DObject, bounds: UiBounds): void;
  /** Re-read the host size. Normally handled automatically by ResizeObserver. */
  resize(): void;
  /** Remove the layer and restore mounted elements to their original DOM parents. */
  dispose(): void;
}

interface MountedElement {
  object: CSS3DObject;
  element: HTMLElement;
  bounds: UiBounds;
  parent: Node | null;
  nextSibling: Node | null;
  width: string;
  height: string;
  position: string;
  left: string;
  top: string;
  margin: string;
  pointerEvents: string;
}

/**
 * Mounts a CSS3DRenderer layer for interactive, semantic UI over a Three.js
 * game scene. Coordinates are CSS pixels relative to the host's top-left.
 * Browser-native DOM hit testing, focus, keyboard activation, and accessibility
 * are preserved because controls remain real DOM elements.
 */
export function mountThreeUi(host: HTMLElement): ThreeUiLayer {
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
  camera.position.z = 1000;

  const renderer = new CSS3DRenderer();
  renderer.domElement.style.position = 'absolute';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.overflow = 'hidden';
  renderer.domElement.style.pointerEvents = 'none';
  renderer.domElement.style.zIndex = '2';

  const priorPosition = host.style.position;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.append(renderer.domElement);

  const mounted: MountedElement[] = [];
  let width = 0;
  let height = 0;
  let disposed = false;

  function resize() {
    if (disposed) return;
    const rect = host.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (!width || !height) return;

    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    for (const item of mounted) positionElement(item);
    renderer.render(scene, camera);
  }

  function positionElement(item: MountedElement) {
    const { x, y, width: elementWidth, height: elementHeight } = item.bounds;
    // CSS3DObject applies its own matrix transform. Explicit zero offsets keep
    // an element's former in-flow/static position from shifting that transform.
    item.element.style.left = '0px';
    item.element.style.top = '0px';
    item.element.style.margin = '0';
    item.element.style.width = `${elementWidth}px`;
    item.element.style.height = `${elementHeight}px`;
    item.object.position.set(
      x + elementWidth / 2 - width / 2,
      height / 2 - y - elementHeight / 2,
      0,
    );
  }

  function setBounds(object: CSS3DObject, bounds: UiBounds) {
    const record = mounted.find((item) => item.object === object);
    if (!record) throw new Error('The UI object is not mounted in this layer.');
    record.bounds = bounds;
    positionElement(record);
    renderer.render(scene, camera);
  }

  function addElement(element: HTMLElement, bounds: UiBounds) {
    if (disposed) throw new Error('Cannot add UI elements after disposal.');
    const priorStyles = {
      width: element.style.width,
      height: element.style.height,
      position: element.style.position,
      left: element.style.left,
      top: element.style.top,
      margin: element.style.margin,
      pointerEvents: element.style.pointerEvents,
    };
    const object = new CSS3DObject(element);
    const record: MountedElement = {
      object,
      element,
      bounds,
      parent: element.parentNode,
      nextSibling: element.nextSibling,
      ...priorStyles,
    };
    element.style.pointerEvents = 'auto';
    mounted.push(record);
    scene.add(object);
    setBounds(object, bounds);
    return object;
  }

  const observer = typeof ResizeObserver === 'undefined'
    ? undefined
    : new ResizeObserver(resize);
  observer?.observe(host);
  resize();

  return {
    addElement,
    setBounds,
    resize,
    dispose() {
      if (disposed) return;
      disposed = true;
      observer?.disconnect();
      for (const item of mounted) {
        scene.remove(item.object);
        item.element.style.width = item.width;
        item.element.style.height = item.height;
        item.element.style.position = item.position;
        item.element.style.left = item.left;
        item.element.style.top = item.top;
        item.element.style.margin = item.margin;
        item.element.style.pointerEvents = item.pointerEvents;
        if (item.parent) {
          item.parent.insertBefore(item.element, item.nextSibling?.parentNode === item.parent ? item.nextSibling : null);
        } else {
          item.element.remove();
        }
      }
      renderer.domElement.remove();
      host.style.position = priorPosition;
    },
  };
}
