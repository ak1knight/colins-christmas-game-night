// The site's running admission that it was written by a chatbot.
import { PROMPTS, THINKING } from './copy';
import { sfx } from './audio';
import { achieve } from './store';
import { toast } from './toast';
import { h, openDialog, reducedMotion } from './ui';

let typingTimer: number | undefined;

/** Streams text into an element one character at a time, like a chatbot. */
export function typeInto(el: HTMLElement, text: string) {
  window.clearInterval(typingTimer);
  // The parent renders the full line invisibly (see .narrator-text), so its height never changes while typing.
  el.parentElement?.setAttribute('data-full', text);
  if (reducedMotion()) {
    el.textContent = text;
    el.classList.remove('typing');
    return;
  }
  let i = 0;
  el.textContent = '';
  el.classList.add('typing');
  typingTimer = window.setInterval(() => {
    el.textContent = text.slice(0, ++i);
    if (i >= text.length) {
      window.clearInterval(typingTimer);
      el.classList.remove('typing');
    }
  }, 22);
}

export function promptHistory() {
  achieve('delve');
  openDialog((close) => [
    h('p', { class: 'eyebrow' }, 'Prompt history · 1 conversation'),
    h('h2', {}, 'How this was made'),
    h('ol', { class: 'chat' }, ...PROMPTS.map(([who, text]) => h('li', { class: who }, h('span', { class: 'who' }, who === 'you' ? 'You' : 'Assistant'), text))),
    h('p', { class: 'fine-print' }, 'AI can make mistakes. The gift card cannot.'),
    h('button', { class: 'btn', onClick: close }, 'Close'),
  ], { className: 'modal-chat' });
}

/** Opens the prompt history when the studio name is clicked three times quickly, or on "?". */
export function bindPromptTriggers(studio: HTMLElement) {
  let clicks = 0;
  let timer: number | undefined;
  studio.setAttribute('role', 'button');
  studio.tabIndex = 0;
  const hit = () => {
    clicks++;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { clicks = 0; }, 1500);
    if (clicks >= 3) { clicks = 0; promptHistory(); }
  };
  studio.addEventListener('click', hit);
  studio.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); hit(); } });
  window.addEventListener('keydown', (event) => {
    const typing = (event.target as HTMLElement).closest?.('input, textarea');
    if (event.key === '?' && !typing && !document.querySelector('dialog[open]')) promptHistory();
  });
}

/** A short "thinking" sequence before the real gift. Resolves when done or skipped. */
export function thinking(): Promise<void> {
  return new Promise((resolve) => {
    const list = h('ul', { class: 'think-list', role: 'status' });
    let i = 0;
    const step = () => {
      if (i < THINKING.length) {
        list.append(h('li', {}, THINKING[i++]));
        sfx('click');
      } else {
        window.clearInterval(timer);
        window.setTimeout(() => close(), 500);
      }
    };
    const timer = window.setInterval(step, reducedMotion() ? 200 : 750);
    const close = openDialog((closeDialog) => [
      h('p', { class: 'eyebrow' }, 'Thinking'),
      list,
      h('button', { class: 'btn', onClick: closeDialog }, 'Skip'),
    ], { className: 'modal-think', dismissible: false, onClose: () => { window.clearInterval(timer); resolve(); } });
    step();
  });
}

/** The "tokens remaining" chip. Every click is a message; at zero, the context window refills. */
export function mountTokens(): HTMLElement {
  const START = 4096;
  let left = START;
  const chip = h('span', { class: 'tokens', 'data-tip': 'Every click is a message. Messages are not free.' });
  const render = () => { chip.textContent = `Tokens remaining: ${left.toLocaleString('en-US')}`; };
  render();
  document.addEventListener('pointerdown', () => {
    left -= 3 + Math.floor(Math.random() * 7);
    if (left <= 0) {
      left = START;
      toast('info', 'Context window full.', 'Please start a new Christmas.');
      achieve('contextfull');
      sfx('error');
    }
    render();
  }, true);
  return chip;
}

export function consoleBanner() {
  console.log('%cHello, curious one.', 'font: 800 22px monospace; color: #7bd147; text-shadow: 2px 2px 0 #000');
  console.log('Yes, this site was written by an AI. Yes, the dirt is intentional.\nNo, there is no bug you can fix with this. Merry Christmas, Colin.');
}
