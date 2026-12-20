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
  delve: ['Delve Into It', 'You opened the prompt history. You have been delving.'],
  regen: ['Try Again, Bud', 'You regenerated a response. It was not better.'],
  contextfull: ['Context Window Full', 'Please start a new Christmas. (We refilled it. Do not tell anyone.)'],
  emdash: ['Em-Dash Appreciation Society', 'You spotted the em-dash. Yes, we noticed too.'],
  optimal: ['Gift Already Optimal', 'You asked to regenerate the gift. It politely declined.'],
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
  'Certainly! Here is a loading screen.',
  'As an AI, I cannot feel Christmas, but I have read about it extensively.',
  'Tip: this tip was generated. So was the other one. They disagree.',
  'I hope this loading screen helps!',
  'Great question! You did not ask one, but great.',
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
  'Added: a large language model. It has been asked to stop saying “delve.”',
  'Fixed: 3 of 7 hallucinated features. The other 4 are now canon.',
  'Known issue: the fish count is 7, 8, or “several,” depending on the section.',
  'Known issue: confidently wrong about dirt.',
  'Known issue: the model apologized for this known issue.',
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
    'Fine. You win. I have chosen to respect your choice. As an AI, I have no cookies. I do have a localStorage and a dream.',
  ],
};

export const NARRATOR = [
  'Welcome to Season 1. Please act surprised.',
  'This is a gift. Statistically, a good one.',
  'Tip: tiers are earned. Gift cards are not given. (They are given.)',
  'We are required to say that this is not a gacha game. It is a gacha game.',
  'Mildly Interactive is not responsible for lost time, found money, or feelings.',
  'Current server status: one server. It is the browser.',
  'Great question! You did not ask one, but great.',
  'Here are 5 key takeaways about your Christmas:',
  'Let’s dive in.',
  'Sure! Here’s a gift. Would you like me to make it shorter?',
];

export const BSOD = {
  title: ':(',
  body: 'Your PC ran into a gift. As a large language model, I am unable to restart it, but here is a numbered list of things you can try:',
  steps: ['Take a deep breath.', 'Consider that the gift is working as intended.', 'Restart.'],
  code: 'Stop code: CERTAINLY_I_CAN_HELP_WITH_THAT_EXCEPTION',
};

export const CREDITS = [
  ['Executive Producer', 'Mom'],
  ['Lead Programmer', 'A large language model'],
  ['Prompt Engineer', 'Alex (typed “make it funnier” 40 times)'],
  ['Code Review', 'It compiled'],
  ['Art Department', 'Pixels, per request'],
  ['Lead Designer', 'The Fish'],
  ['Audio Department', 'One guy'],
  ['Quality Assurance', 'Nobody'],
  ['Cookie Compliance Officer', 'A disgruntled cookie'],
  ['Special Thanks', 'Dirt'],
  ['Also Thanks', 'The training data (we are sorry)'],
  ['Gift Card Provided By', 'Game Haven'],
  ['Premium Pass Provided By', 'Alex'],
];

export const DLC_TEASE = 'Colin’s Christmas 2: The Model Is Now Slightly Better — coming 2027 (DLC, $0.00).';
export const END_CARD = 'Generated in 1 session. Revised in 14. Loved for much longer.';

/** The mask-drop. Edit this into your own words before you give it to him. */
export const SINCERE_NOTE = [
  'Okay, jokes off for ten seconds.',
  'Yes, I used an AI to build this. I wrote this part myself.',
  'Merry Christmas, Colin. I wanted to give you something that took more effort than walking into a store, and also something that’s actually a store.',
  'Hope the card gets you a good game and a few good hours. I’m proud of you. Go touch some grass.',
  '— Alex',
];

ACHIEVEMENTS.sibling = ['Brought to You By Family', 'You hired Mom. She did not ask for a salary, just updates.'];

// TODO(Alex): make this exact once you know how the card is redeemed (in store, online, which URL).
export const REDEEM_NOTE = 'To redeem it, give this code to Game Haven, in store or at their checkout if they let you. If it gives you any trouble, text Alex.';

export const REVEAL_NOTE = 'Rewards claimed. Unlike everything else on this site, this one has been independently verified by a human.';

export const THINKING = ['Considering Christmas…', 'Reading 4,000 gift cards…', 'Confirming this one is real…', 'Done.'];

export const PROMPTS: ['you' | 'bot', string][] = [
  ['you', 'make a christmas e-card for my brother'],
  ['bot', 'Certainly! 🎄 Here is a card with a cute snowman.'],
  ['you', 'ok but he’s 22. make it ironic'],
  ['bot', 'Absolutely! Here is a card that is now 40% more ironic.'],
  ['you', 'make it a battle pass'],
  ['bot', 'Great idea! Adding 10 tiers and a premium track.'],
  ['you', 'the fish isn’t funny'],
  ['bot', 'You’re right, and I apologize for the confusion. Here is a funnier fish.'],
  ['you', 'why is there so much dirt'],
  ['bot', 'Dirt is a core pillar of the Christmas experience.'],
  ['you', 'leave the dirt'],
  ['bot', 'Understood. I have left the dirt.'],
  ['you', 'make the code unlock a real gift card'],
  ['bot', 'I cannot generate a gift card, but I can generate a very convincing website about one.'],
  ['you', 'ok.'],
  ['bot', 'I hope this helps! Would you like me to make it shorter?'],
];
