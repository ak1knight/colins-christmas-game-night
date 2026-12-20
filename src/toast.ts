export type ToastKind = 'achievement' | 'quest' | 'tier' | 'info';

const icons: Record<ToastKind, string> = { achievement: '🏆', quest: '✔', tier: '⭐', info: 'ℹ' };

let host: HTMLElement | undefined;

export function toast(kind: ToastKind, title: string, body = '') {
  if (!host) {
    host = document.createElement('div');
    host.className = 'toasts';
    host.setAttribute('role', 'status');
    host.setAttribute('aria-live', 'polite');
    document.body.append(host);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${kind}`;
  const icon = document.createElement('span');
  icon.className = 'toast-icon';
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = icons[kind];
  const text = document.createElement('div');
  const strong = document.createElement('strong');
  strong.textContent = title;
  const small = document.createElement('small');
  small.textContent = body;
  text.append(strong, small);
  el.append(icon, text);
  host.append(el);
  while (host.children.length > 3) host.firstElementChild?.remove();
  window.setTimeout(() => {
    el.classList.add('leaving');
    window.setTimeout(() => el.remove(), 400);
  }, kind === 'tier' ? 5200 : 4200);
}
