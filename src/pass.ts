import { MAX_XP, QUESTS, TIER_COUNT, TIER_REWARDS, XP_PER_TIER, type Mode } from './game';
import { state, subscribe, tier, xp } from './store';
import { drawHero, icon } from './pass-art';
import { h, withFocus } from './ui';

export interface PassActions {
  play: (mode: Mode) => void;
  premium: () => void;
  claim: () => void;
}

const modes: { id: Mode; label: string; blurb: string; icon: string }[] = [
  { id: 'tycoon', label: 'Gift Card Tycoon', blurb: 'Click. Upgrade. Repeat.', icon: 'coin' },
  { id: 'fishing', label: 'Gone Fishin’', blurb: 'Reel in loot. And boots.', icon: 'rod' },
  { id: 'bench', label: 'The Workbench', blurb: 'Craft the real recipe.', icon: 'bench' },
];

export function mountPass(root: HTMLElement, actions: PassActions) {
  function draw() {
    const scroll = root.querySelector('.track')?.scrollLeft ?? 0;
    const s = state();
    const current = tier();
    const total = xp();
    const premium = Boolean(s.premium);
    const inTier = current >= TIER_COUNT ? XP_PER_TIER : total % XP_PER_TIER;

    const bar = h('section', { class: 'xp panel', 'aria-label': 'Pass progress' },
      h('div', { class: 'xp-head' },
        h('strong', {}, `Tier ${current}`),
        h('span', {}, `${total} / ${MAX_XP} XP`)),
      h('div', { class: 'meter', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': MAX_XP, 'aria-valuenow': total, 'aria-label': 'Pass XP' },
        h('div', { class: 'meter-fill', style: `width:${(total / MAX_XP) * 100}%` })),
      h('p', { class: 'xp-sub' }, current >= TIER_COUNT ? 'Pass complete. Touch grass.' : `${XP_PER_TIER - inTier} XP to Tier ${current + 1}`),
      current >= TIER_COUNT ? null : h('p', { class: 'xp-hint' }, 'Finish quests in the three games below to earn XP and climb the tiers.'));

    const missions = h('section', { class: 'missions' },
      ...modes.map((mode) => {
        const quests = QUESTS.filter((q) => q.mode === mode.id);
        const done = quests.filter((q) => s.quests.includes(q.id)).length;
        return h('article', { class: 'mission panel' },
          h('div', { class: 'mission-head' },
            h('span', { class: 'mission-icon', 'aria-hidden': 'true' }, icon(mode.icon, 44)),
            h('div', {}, h('h2', {}, mode.label), h('p', {}, mode.blurb))),
          h('ul', { class: 'quests' }, ...quests.map((q) => h('li', { class: s.quests.includes(q.id) ? 'done' : '' },
            h('span', { class: 'check', 'aria-hidden': 'true' }, s.quests.includes(q.id) ? '✔' : '○'),
            h('span', {}, q.title),
            h('em', {}, `+${q.xp}`)))),
          h('button', { class: 'btn primary', 'data-key': `play-${mode.id}`, onClick: () => actions.play(mode.id) }, done === quests.length ? 'Play again' : done ? 'Continue' : 'Play'));
      }));

    const tiers = TIER_REWARDS.map((reward, index) => {
      const n = index + 1;
      const reached = current >= n;
      const final = n === TIER_COUNT;
      const premiumOpen = reached && premium;
      const premiumCell = () => {
        if (final && premiumOpen) {
          return h('button', { class: 'btn gold', 'data-key': 'claim', onClick: actions.claim }, s.claimed ? 'View your code' : 'CLAIM');
        }
        if (final && reached && !premium) {
          return h('button', { class: 'btn', 'data-key': 'claim', onClick: actions.premium }, 'Premium required');
        }
        return h('span', { class: 'state' }, premiumOpen ? 'Unlocked' : premium ? 'Locked' : '🔒 Premium');
      };
      return h('li', { class: `tier${reached ? ' reached' : ''}${final ? ' final' : ''}` },
        h('div', { class: 'tier-num' }, final ? 'TIER 10' : `TIER ${n}`),
        h('div', { class: `reward free${reached ? ' open' : ''}`, 'data-tip': 'Free track. It shows.' },
          h('span', { class: 'reward-icon', 'aria-hidden': 'true' }, icon(reward.freeIcon, 40)),
          h('span', { class: 'reward-name' }, reward.free),
          h('span', { class: 'state' }, reached ? 'Claimed' : 'Locked')),
        h('div', { class: `reward premium${premiumOpen ? ' open' : ''}${premium ? '' : ' paywalled'}` },
          h('span', { class: 'reward-icon', 'aria-hidden': 'true' }, icon(reward.premiumIcon, final ? 64 : 40)),
          h('span', { class: 'reward-name' }, reward.premium),
          premiumCell()));
    });

    const hero = h('canvas', { class: 'hero-art', 'aria-hidden': 'true' });
    drawHero(hero);
    root.replaceChildren(
      h('div', { class: 'hero' }, hero, h('span', { class: 'hero-label' }, '★ SEASON 1 ★')),
      bar,
      h('div', { class: 'track-wrap' },
        h('div', { class: 'track-labels', 'aria-hidden': 'true' }, h('span', {}, 'FREE'), h('span', { class: 'gold-text' }, '★ PREMIUM')),
        h('ol', { class: 'track', 'data-key': 'track', tabindex: 0, 'aria-label': 'Battle pass tiers. Scroll sideways.' }, ...tiers)),
      missions,
    );
    root.querySelector('.track')!.scrollLeft = scroll;
  }

  const render = () => withFocus(root, draw);
  render();
  const stop = subscribe(render);
  return () => stop();
}
