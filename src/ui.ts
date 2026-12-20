type Child = Node | string | null | undefined | false;
type Attrs = Record<string, string | number | boolean | ((event: Event) => void) | undefined>;

/** Tiny hyperscript helper. `on*` attributes are event listeners. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Attrs = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === 'class') el.className = String(value);
    else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, String(value));
  }
  for (const kid of kids) if (kid) el.append(kid);
  return el;
}

export function money(value: number): string {
  return `$${Math.floor(value).toLocaleString('en-US')}`;
}

export function reducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Opens a native modal dialog. Returns a close function. */
export function openDialog(build: (close: () => void) => Node[] | Node, options: { className?: string; dismissible?: boolean; onClose?: () => void } = {}) {
  const dialog = h('dialog', { class: `modal ${options.className ?? ''}` });
  const close = () => { if (dialog.open) dialog.close(); };
  const content = build(close);
  dialog.append(...(Array.isArray(content) ? content : [content]));
  if (options.dismissible === false) dialog.addEventListener('cancel', (event) => event.preventDefault());
  dialog.addEventListener('close', () => {
    dialog.remove();
    options.onClose?.();
  });
  document.body.append(dialog);
  dialog.showModal();
  return close;
}
