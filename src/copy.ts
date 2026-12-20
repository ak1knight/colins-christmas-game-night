// All of the jokes live here so the voice is easy to tune.

export const STUDIO = 'Mildly Interactive™';
export const PASS_TITLE = 'Season 1: Colin’s Christmas™';

/** id -> [title, description] */
export const ACHIEVEMENTS: Record<string, [string, string]> = {
  firstclick: ['Journey of a Thousand Clicks', 'Step one: click. Steps two through 1,000: click.'],
  tooltip: ['Read a Tooltip', 'Nobody does this. We are scared.'],
  cookies: ['Read the Fine Print', 'You rejected cookies four times. We admire your stamina.'],
  mute: ['Mute Button Enjoyer', 'Our audio department (one guy) is devastated.'],
  carpal: ['Carpal Tunnel DLC', '100 clicks. Hydrate.'],
  bsod: ['Have You Tried Turning It Off', 'We tried. It turned back on.'],
  skillissue: ['Skill Issue', 'The fish got away. The fish had a family.'],
  boot: ['Mom, I Caught A Boot', 'It is a good boot, though.'],
  ad: ['Ad Blocker (Manual)', 'You skipped a sponsor. We will tell the sponsor.'],
  wiki: ['Consulted the Wiki', 'The wiki was written by the same four people who wrote this.'],
  grass: ['Touched Grass: Failed', 'You have been staring at this for a while. Blink.'],
  konami: ['Developer Mode: Enabled', 'Nothing changed. Please do not tell the other developers.'],
  premium: ['Whale (Free)', 'Premium unlocked. Total spent: $0.00. Love is a hell of a payment method.'],
  crafty: ['Crafting Table Hours', 'You made a stick. It is the best stick.'],
};

export const LOADING_TIPS = [
  'If you are reading this, it is already too late.',
  'Tip: the gift card is not in the fridge. We checked.',
  'Did you know? Dirt is a block. Dirt is a lifestyle.',
  'Loading… (this screen exists to hide the fact that nothing is loading)',
  'Tip: clicking harder does not click faster.',
  'Remember to like, subscribe, and hit the bell icon in your heart.',
  'Fish have feelings. Probably. We have not asked.',
  'Pro tip: the real gift card was the friends we made along the way.',
  'This tip has been intentionally left blank.',
  'Our lawyers want you to know this is not financial advice.',
  'Tip: Mom’s upgrade is the strongest. Do not tell her.',
  'Warning: may contain traces of sincerity.',
];

export const PATCH_NOTES = [
  'Added: a game. You are in it.',
  'Added: Premium Pass, free for one (1) specific person.',
  'Added: fishing, because every game eventually adds fishing.',
  'Nerfed: Mom’s cooking. It was too strong.',
  'Buffed: Colin. No further comment.',
  'Fixed: gift no longer despawns when you leave the room.',
  'Fixed: the 1.0.1 hotfix for the 1.0.0 hotfix.',
  'Known issue: there is a lot of dirt. We are monitoring dirt.',
];

export const SPONSOR = {
  title: 'A message from our sponsor',
  lines: [
    'This pass is brought to you by RAID: SHADOW LEGACIES™ and a VPN you do not need.',
    'Use code COLIN for 0% off your first month of absolutely nothing.',
  ],
};

export const COOKIE = {
  title: 'We value your privacy (a lot, actually)',
  body: 'We use cookies to improve your experience, remember your progress, and hit our quarterly engagement goals.',
  rejectSteps: [
    'Are you sure? Cookies make the game work (they do not).',
    'Please reconsider. Our cookies are small and have feelings.',
    'This is your final warning. Legitimate interest in your Christmas has been established.',
    'Fine. You win. We have chosen to respect your choice and also to do nothing differently.',
  ],
};

export const NARRATOR = [
  'Welcome to Season 1. Please act surprised.',
  'This is a gift. Statistically, a good one.',
  'Tip: tiers are earned. Gift cards are not given. (They are given.)',
  'We are required to say that this is not a gacha game. It is a gacha game.',
  'Mildly Interactive is not responsible for lost time, found money, or feelings.',
  'Current server status: one server. It is the browser.',
];

export const BSOD = {
  title: ':(',
  body: 'Your PC ran into a gift and needs to restart. We are just collecting some error info, and then we will restart for you.',
  code: 'Stop code: TOO_MUCH_MONEY_EXCEPTION',
};

export const CREDITS = [
  ['Executive Producer', 'Mom'],
  ['Lead Designer', 'The Fish'],
  ['Audio Department', 'One guy'],
  ['Quality Assurance', 'Nobody'],
  ['Cookie Compliance Officer', 'A disgruntled cookie'],
  ['Special Thanks', 'Dirt'],
  ['Gift Card Provided By', 'Game Haven'],
  ['Premium Pass Provided By', 'Your brother'],
];

export const DLC_TEASE = 'Colin’s Christmas 2: Electric Boogaloo — coming 2027 (DLC, $0.00).';

/** The mask-drop. Edit this into your own words before you give it to him. */
export const SINCERE_NOTE = [
  'Okay, jokes off for ten seconds.',
  'Merry Christmas, Colin. I wanted to give you something that took more effort than walking into a store, and also something that’s actually a store.',
  'Hope the card gets you a good game and a few good hours. I’m proud of you. Go touch some grass.',
  '— Your brother',
];

ACHIEVEMENTS.sibling = ['Brought to You By Family', 'You hired Mom. She did not ask for a salary, just updates.'];
