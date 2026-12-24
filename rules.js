// Thirty Wicks: all game data and maths. No drawing here, so test.js can play the game in Node.
const STATS = ['hp', 'spd', 'atk', 'int', 'def', 'mdf', 'lck'];
const STAT_NAME = { hp: 'Vitality', spd: 'Speed', atk: 'Attack', int: 'Magic', def: 'Defence', mdf: 'Resist', lck: 'Luck' };
const STAT_TAG = { hp: 'VIT', spd: 'SPD', atk: 'ATK', int: 'INT', def: 'DEF', mdf: 'RES', lck: 'LUK' };
const STAT_INFO = { hp: 'Six health for every point', spd: 'Who goes first, and strikes per round', atk: 'Damage of every weapon strike', int: 'Damage of your spell', def: 'Softens physical blows', mdf: 'Softens magic blows', lck: 'Hitting, dodging and critical hits' };
const PLANS = { Balanced: [2, 2, 3, 1, 2, 2, 1], Fighter: [2, 3, 5, 0, 2, 1, 2], Mage: [2, 2, 1, 5, 2, 2, 1], Swift: [1, 4, 4, 1, 1, 1, 3], Guard: [4, 1, 3, 1, 3, 3, 0] };
const ELEM = { f: ['fire', '#ff7a3d'], w: ['water', '#5ab8ff'], g: ['wood', '#7ed060'], l: ['light', '#ffe88a'], d: ['dark', '#b07ae0'] };
const BEATS = { f: 'g', g: 'w', w: 'f', l: 'd', d: 'l' };
const versus = (a, b) => BEATS[a] === b ? 1.3 : a === b || BEATS[b] === a ? .75 : 1;

// Zone 1 is index 1, and the town is 10. at = cell in the 3 wide, 4 tall world: the town sits in the middle with roads out on every side.
const ZONES = [null,
  { n: 'Tallow Meadow', lv: [1, 60], g: ['#5aa548', '#4a913f', '#78bd58'], wall: 'tree', c: ['#3f8a3c'], p: '#c8a468', sky: ['#8fdcf0', '#d8f5e4'] },
  { n: 'Gull Coast', lv: [40, 400], g: ['#e8cf94', '#d9bb7c', '#f4e2b2'], wall: 'palm', c: ['#4a9a4a'], p: '#f7ecc8', sky: ['#55c4e8', '#fdf0c8'] },
  { n: 'Copper Hills', lv: [200, 2500], g: ['#b98a52', '#a67843', '#cda266'], wall: 'rock', c: ['#a8643c'], p: '#d9b47c', sky: ['#ffb27a', '#ffe6bd'] },
  { n: 'Croak Mire', lv: [1200, 15000], g: ['#5c7a4c', '#4d6a42', '#74905a'], wall: 'dead', c: ['#6a5846'], p: '#8a7a58', sky: ['#4f8f86', '#b9d6a0'] },
  { n: 'Sunken Dunes', lv: [8000, 1e5], g: ['#e3b65c', '#d3a349', '#f0cd7e'], wall: 'cactus', c: ['#c98a4a'], p: '#f3dc9c', sky: ['#f98f5a', '#ffe08f'] },
  { n: 'Hushfrost', lv: [5e4, 7e5], g: ['#dde8f4', '#c6d6ea', '#f5faff'], wall: 'pine', c: ['#3c7468'], p: '#b4c6dc', sky: ['#7fb4dd', '#eaf6ff'] },
  { n: 'Glasswaste', lv: [4e5, 5e6], g: ['#a884b4', '#9672a4', '#bf9cc8'], wall: 'crystal', c: ['#58c4cc'], p: '#cbb0d4', sky: ['#e277a8', '#ffd9d0'] },
  { n: 'Starless Peak', lv: [3e6, 4e7], g: ['#6a6c80', '#5b5d72', '#80839a'], wall: 'rock', c: ['#565a78'], p: '#8c8ea2', sky: ['#1d2440', '#6b6f9c'] },
  { n: 'The Snuffed Court', lv: [2.5e7, 4e8], g: ['#5a3c50', '#4c3144', '#6c4a60'], wall: 'candle', c: ['#7c5c70'], p: '#a03848', sky: ['#2a0f1c', '#a33a3f'] },
  { n: 'Hearthwick', lv: [1, 1], g: ['#62a850', '#529448', '#80bf60'], wall: 'tree', c: ['#46903c'], p: '#c8b494', sky: ['#8fdcf0', '#d8f5e4'] },
];
const TOWN = 10;
const RANKS = ['', 'Spark', 'Ember', 'Taper', 'Lantern', 'Torch', 'Brazier', 'Beacon', 'Pyre', 'Dawn'];
const TIERS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

// w = stat shape (sums to 5); how each one looks is in beasts.js; pet = stat a caught one adds
const MON = {
  gloop: { n: 'Gloop', z: 1, w: [1.3, .8, .9, 1, 1], pet: 'hp' },
  capling: { n: 'Capling', z: 1, w: [1, 1.1, 1, .8, 1.1], pet: 'lck' },
  snapper: { n: 'Snapper', z: 2, w: [.9, 1, 1.6, .7, .8], pet: 'def' },
  drifter: { n: 'Drifter', z: 2, w: [1.2, .9, .7, 1.1, 1.1], pet: 'int' },
  rustmaw: { n: 'Rustmaw', z: 3, w: [.9, 1.3, .8, 1.3, .7], pet: 'atk' },
  cobble: { n: 'Cobble', z: 3, w: [1.4, 1, 1.5, .5, .6], pet: 'def' },
  wartcap: { n: 'Wartcap', z: 4, w: [1.3, 1.2, .8, .7, 1], pet: 'hp' },
  bogwing: { n: 'Bogwing', z: 4, w: [.7, 1.1, .7, 1.6, .9], pet: 'spd' },
  prickle: { n: 'Prickle', z: 5, w: [1.2, 1.1, 1.2, .6, .9], pet: 'def' },
  dustskull: { n: 'Dustskull', z: 5, w: [.8, 1.4, .9, 1, .9], pet: 'atk' },
  shiver: { n: 'Shiver', z: 6, w: [.8, 1, 1, 1.2, 1], pet: 'mdf' },
  rimefang: { n: 'Rimefang', z: 6, w: [1, 1.4, .8, 1.2, .6], pet: 'atk' },
  gawker: { n: 'Gawker', z: 7, w: [.8, 1.2, .8, .9, 1.3], pet: 'lck' },
  prismite: { n: 'Prismite', z: 7, w: [1.2, 1, 1.7, .5, .6], pet: 'def' },
  gloam: { n: 'Gloam', z: 8, w: [1, 1.3, .7, 1.2, .8], pet: 'spd' },
  hollowhelm: { n: 'Hollowhelm', z: 8, w: [1.1, 1.2, 1.4, .6, .7], pet: 'atk' },
  cinder: { n: 'Cinder', z: 9, w: [.8, 1.6, .6, 1.3, .7], pet: 'atk' },
  watcher: { n: 'Court Watcher', z: 9, w: [1.1, 1.2, 1, .8, .9], pet: 'int' },
};
// Boss b lives in zone b - 1. Beating it earns the rank that opens zone b; 10 is the last one.
const BOSS = {
  2: { n: 'Old Pincer', lv: 55, w: [1, 1, 1.4, .8, .8] },
  3: { n: 'Brakka the Tusked', lv: 260, w: [1.2, 1.3, .8, 1, .7] },
  4: { n: 'Mother Morel', lv: 1600, w: [1.5, 1, .9, .6, 1] },
  5: { n: 'King Sandjaw', lv: 1.1e4, w: [.9, 1.4, 1, .9, .8] },
  6: { n: 'Whitewing', lv: 7e4, w: [.9, 1.1, .8, 1.5, .7] },
  7: { n: 'The Unblinking', lv: 5.5e5, w: [1, 1.1, .9, .8, 1.2] },
  8: { n: 'Obsidian Drake', lv: 4e6, w: [1.2, 1.3, 1, .9, .6] },
  9: { n: 'Sir Extinguish', lv: 3.2e7, w: [1.1, 1.2, 1.3, .8, .6] },
  10: { n: 'The Long Dark', lv: 5e8, w: [1.3, 1.3, 1, .9, .5] },
};
// p strikes with a weapon, m with magic; the second letter is the element. Shapes above are [vitality, attack, defence, speed, luck].
const KIND = { gloop: 'pw', capling: 'pg', snapper: 'pw', drifter: 'mw', rustmaw: 'pf', cobble: 'pg', wartcap: 'mg', bogwing: 'pd', prickle: 'pg', dustskull: 'mf', shiver: 'mw', rimefang: 'pw', gawker: 'ml', prismite: 'pl', gloam: 'md', hollowhelm: 'pd', cinder: 'mf', watcher: 'ml' };
const BKIND = { 2: 'pw', 3: 'pf', 4: 'mg', 5: 'pf', 6: 'mw', 7: 'ml', 8: 'pd', 9: 'pl', 10: 'md' };
for (const [T, k] of [[MON, KIND], [BOSS, BKIND]]) for (const id in T) { const d = T[id], [hp, a, df, sp, lk] = d.w; d.mg = k[id][0] === 'm'; d.el = k[id][1]; d.w = [hp, sp, d.mg ? a * .4 : a, d.mg ? a : a * .4, d.mg ? df * .85 : df * 1.1, d.mg ? df * 1.2 : df * .8, lk]; }
const TALES = { // what each creature says about the land it lives in; numbers are bosses
  gloop: 'A candle left burning when its owner fled. It melted, and then it kept going. It still wears the dish.', capling: 'It hoards kindling for a fire it has no way to light. Hob would like his woodpile back.',
  snapper: 'It lives in a lantern from one of the ships that came in after the lighthouse went dark.', drifter: 'Lamps lost overboard, still burning, still looking for their ship.',
  rustmaw: 'A pit hound, fed on scrap when the miners ran out of meat. By now it is mostly trap.', cobble: 'A cave-in that learned to stand up. The helmet belonged to somebody.',
  wartcap: 'With no lamps left in the mire, it grew its own. It sits very still so they will not go out.', bogwing: 'A moth with nothing left to circle. It wears two flames so that the others will follow it.',
  prickle: 'It sprouted in a water jar that fell off a caravan, and got up to look for the rest of them.', dustskull: 'The lead ox of the last caravan. Nobody told it to stop, so it is still hauling.',
  shiver: 'The monks of Hushfrost swore silence until their flame was returned. It has not been returned.', rimefang: 'The abbey hound. Nobody has rung the bell to call it in.',
  gawker: 'An astronomer left it pointed at the sky the night the stars went out. It is still looking.', prismite: 'It mends its shell with broken windows. Some of the pieces have faces on them.',
  gloam: 'A piece of the night that swallowed a star. You can see it burning behind the ribs.', hollowhelm: 'An army marched up the Peak to take the stars back. The armour is still on duty.',
  cinder: 'A hearth fire, seized for tax and caged for a hundred years. It remembers whose kitchen it was.', watcher: 'A footman of the Court. They took out its candles and put in something that reports back.',
  2: 'The lighthouse did not fall down. It walked off.', 3: 'Every miner who tried their luck left a pick behind. One left a lamp, and it is still lit.', 4: 'She takes in every lost thing in the mire. She has never once let one leave.',
  5: 'He ate the last king of the dunes and kept the hat.', 6: 'She carried the monks\' letters. The last one is still sealed, because there was nobody left to open it.', 7: 'The abbey\'s great window saw who took the flame. It climbed down to follow them, and it has not closed since.',
  8: 'It breathed on the desert once, on the Court\'s orders. One night was enough to turn it all to glass.', 9: 'He put out a hundred thousand candles, one at a time, and bowed to every one.', 10: 'Not a beast. It is what is left in a room when the light has gone. It kept one flame for itself, because it was cold.',
};
const MATS = { 1: 'Meadow petal', 2: 'Tide pearl', 3: 'Copper nugget', 4: 'Mire moss', 5: 'Sun glass', 6: 'Frost fang', 7: 'Prism dust', 8: 'Star iron', 9: 'Court ash', 10: 'Golden thread' };
const SPELLS = { ember: { n: 'Ember', el: 'f' }, tide: { n: 'Tide', el: 'w' }, thorn: { n: 'Thorn', el: 'g' }, glare: { n: 'Glare', el: 'l' }, gloom: { n: 'Gloom', el: 'd' } };
// The candle itself: how low it has burned changes the world, the kind you light changes the run.
const DARK = [{ n: 'Bright', foe: 0, xp: 0 }, { n: 'Low', foe: .06, xp: .15 }, { n: 'Guttering', foe: .14, xp: .4 }];
const CANDLES = { // z: rank that unlocks it, every: wins between drips
  tallow: { n: 'Tallow candle', z: 1, d: 'Thirty wicks and no tricks', m: {} },
  bees: { n: 'Beeswax candle', z: 2, d: '8 more wicks, 20% fewer levels from each win', m: { wick: 8, xp: -.2 } },
  black: { n: 'Black candle', z: 3, d: 'Monsters are 25% stronger and give 45% more levels', m: { foe: .25, xp: .45 } },
  rose: { n: 'Rose candle', z: 4, d: '4 fewer wicks, but every drip offers five choices', m: { wick: -4, choice: 2 } },
  votive: { n: 'Votive candle', z: 6, d: 'Only 20 wicks and always guttering, but it drips every 3 wins', m: { wick: -10 }, every: 3, low: 1 },
};
const DRIPS = { // picked during a run, gone when it ends; the same one can be taken again
  blaze: { n: 'Blaze', d: '+25% attack and magic', m: { pow: .25 } }, crust: { n: 'Hard wax', d: '+30% defence and resist', m: { wal: .3 } },
  heart: { n: 'Tallow heart', d: '+35% vitality', m: { hp: .35 } }, quick: { n: 'Quick wick', d: '+30% speed', m: { spd: .3 } },
  wish: { n: 'Birthday wish', d: '+45% luck', m: { lck: .45 } }, smoke: { n: 'Smoke first', d: 'You always go first, and hit 50% harder in round one', m: { first: .5 } },
  moth: { n: 'Moth thirst', d: 'Heal 5% of the damage you deal', m: { leech: .05 } }, sting: { n: 'Hot wax', d: 'Return 20% of the damage you take', m: { thorns: .2 } },
  gilt: { n: 'Gilded holder', d: '+70% gold', m: { gold: .7 } }, study: { n: 'Study light', d: '+18% levels from every win', m: { xp: .18 } },
  twin: { n: 'Twin flame', d: 'Two extra strikes every three rounds', m: { extra: .67 } }, kindle: { n: 'Kindling', d: 'Cast your spell 2 more times a fight', m: { sp: 2 } },
  fresh: { n: 'Fresh wax', d: '3 more wicks, right now', m: {} }, dusk: { n: 'Friend of the dark', d: 'The dark pays 75% more levels', m: { dark: .75 } },
  last: { n: 'Last spark', d: '+45% to every stat while 10 wicks or fewer are left', m: { last: .45 } }, stray: { n: 'Stray lantern', d: '+9% to every stat for each pet with you', m: { pack: .09 } },
  giant: { n: 'Long shadow', d: '+45% damage to bosses', m: { boss: .45 } }, deep: { n: 'Deep well', d: '+25% stat points from every level', m: { soul: .25 } },
  thin: { n: 'Thin wax', d: '+60% attack and magic, 30% less vitality', m: { pow: .6, hp: -.3 } }, steady: { n: 'Steady hand', d: 'A lost fight burns one wick fewer', m: { stub: 1 } },
};
const ITEMS = {
  reset: { n: 'Rethink draught', d: 'Hands back every stat point you have spent this run', p: 5 },
  ash: { n: 'Phoenix ash', d: 'Used by itself: a lost fight burns 1 wick, not 3', p: 6 },
  stub: { n: 'Wax stub', d: 'Adds 2 wicks. Two at most in one run', p: 9 },
  lure: { n: 'Lure', d: 'Adds 35% to the chance of catching a monster', p: 3 },
};
const WEAPONS = ['Butter knife', 'Harpoon', 'Copper cleaver', 'Bogwood spear', 'Sunblade', 'Icicle rapier', 'Glass sabre', 'Meteor maul', 'Dawnbringer'];
const ARMORS = ['Quilted coat', 'Shellmail', 'Copper plate', 'Mudhide', 'Dune cloak', 'Frost furs', 'Mirror mail', 'Starless plate', 'Waxen aegis'];
const GPCT = [.12, .25, .42, .62, .85, 1.15, 1.5, 1.95, 2.6];
const FORGE = [1, .95, .9, .8, .7, .6, .5, .4, .3, .25];

const pc = v => Math.round(v * 100) + '%';
const CHARMS = { // from: c = hidden chest in that zone, b = that zone's boss
  bell: { n: 'School bell', from: 'c1', k: 'xp', v: .15, d: v => `+${pc(v)} levels gained` },
  claw: { n: 'Pincer claw', from: 'b2', k: 'pow', v: .2, d: v => `+${pc(v)} attack and magic` },
  gull: { n: 'Gull feather', from: 'c2', k: 'spd', v: .25, d: v => `+${pc(v)} speed` },
  boar: { n: 'Boar heart', from: 'b3', k: 'hp', v: .35, d: v => `+${pc(v)} health` },
  magpie: { n: 'Magpie nest', from: 'c3', k: 'gold', v: .6, d: v => `+${pc(v)} gold` },
  bramble: { n: 'Bramble ring', from: 'b4', k: 'thorns', v: .15, d: v => `Returns ${pc(v)} of damage taken` },
  leech: { n: 'Leech jar', from: 'c4', k: 'leech', v: .06, d: v => `Heals ${pc(v)} of damage dealt` },
  coin: { n: 'Sun coin', from: 'b5', k: 'lck', v: .6, d: v => `+${pc(v)} luck` },
  glass: { n: 'Twin hourglass', from: 'c5', k: 'extra', v: .8, d: v => `+${v.toFixed(1)} strikes a round` },
  wick: { n: 'Spare wick', from: 'b6', k: 'wick', v: 3, d: v => `+${Math.floor(v)} wicks at the start of a run` },
  rime: { n: 'Rime shell', from: 'c6', k: 'wal', v: .6, d: v => `+${pc(v)} defence and resist` },
  tooth: { n: 'Giant tooth', from: 'b7', k: 'boss', v: .5, d: v => `+${pc(v)} damage to bosses` },
  prism: { n: 'Prism shard', from: 'c7', k: 'crit', v: .8, d: v => `Critical hits deal +${pc(v)}` },
  star: { n: 'Lodestar', from: 'b8', k: 'all', v: .25, d: v => `+${pc(v)} to every stat` },
  moth: { n: 'Moth mercy', from: 'c8', k: 'stand', v: .15, d: v => `Once a fight, survive a killing blow with ${pc(v)} health` },
  lens: { n: 'Eclipse lens', from: 'b9', k: 'first', v: 1, d: v => `Always go first, and the first round hits for +${pc(v)}` },
  crown: { n: 'Dawn crown', from: 'b10', k: 'xp', v: .8, d: v => `+${pc(v)} levels gained` },
};
const TREE = [
  { b: 'Fury', s: [
    { id: 'edge', n: 'Keen edge', max: 10, c: 1, k: 'pow', v: .08, d: v => `+${pc(v)} attack and magic` },
    { id: 'hands', n: 'Quick hands', max: 10, c: 1, k: 'spd', v: .06, d: v => `+${pc(v)} speed` },
    { id: 'cruel', n: 'Cruel luck', max: 8, c: 2, k: 'crit', v: .15, d: v => `Critical hits deal +${pc(v)}` },
    { id: 'giant', n: 'Giant slayer', max: 5, c: 3, k: 'boss', v: .12, d: v => `+${pc(v)} damage to bosses` },
    { id: 'flurry', n: 'Flurry', max: 4, c: 5, k: 'extra', v: .25, d: v => `+${v.toFixed(2)} strikes a round` }] },
  { b: 'Ward', s: [
    { id: 'heart', n: 'Big heart', max: 10, c: 1, k: 'hp', v: .08, d: v => `+${pc(v)} health` },
    { id: 'skin', n: 'Thick skin', max: 10, c: 1, k: 'wal', v: .08, d: v => `+${pc(v)} defence and resist` },
    { id: 'long', n: 'Long wick', max: 10, c: 2, k: 'wick', v: 1, d: v => `+${v} wicks at the start of a run` },
    { id: 'stub', n: 'Stubborn flame', max: 2, c: 5, k: 'stub', v: 1, d: v => `Losing a fight burns ${3 - v} wick${v < 2 ? 's' : ''}, not 3` },
    { id: 'wind', n: 'Second wind', max: 5, c: 4, k: 'regen', v: .02, d: v => `Heal ${pc(v)} each round` }] },
  { b: 'Fortune', s: [
    { id: 'learn', n: 'Fast learner', max: 10, c: 1, k: 'xp', v: .05, d: v => `+${pc(v)} levels gained` },
    { id: 'nose', n: 'Coin nose', max: 10, c: 1, k: 'gold', v: .15, d: v => `+${pc(v)} gold` },
    { id: 'soft', n: 'Soft voice', max: 5, c: 2, k: 'catch', v: .03, d: v => `+${pc(v)} chance to catch` },
    { id: 'head', n: 'Head start', max: 8, c: 3, k: 'head', v: 1, d: v => `Begin each run at level ${fmt(HEAD[v])}` },
    { id: 'soul', n: 'Old soul', max: 5, c: 5, k: 'soul', v: .1, d: v => `+${pc(v)} stat points per level` }] },
];
const HEAD = [1, 10, 40, 150, 600, 2500, 1e4, 5e4, 2.5e5];
const SKILLS = Object.fromEntries(TREE.flatMap(t => t.s).map(s => [s.id, s]));
const HEROES = [
  { n: 'Wren', d: '+10% levels gained', z: 1, m: { xp: .1 }, look: { hair: '#3c8c8c', skin: '#f4c49c', cloth: '#c84850', legs: '#4c5890', scarf: '#ffd062' } },
  { n: 'Bram', d: '+45% health and defence, 15% slower', z: 3, m: { hp: .45, def: .45, mdf: .3, spd: -.15 }, look: { hair: '#7a4a2c', skin: '#e0a078', cloth: '#4c7c4c', legs: '#6c5440', beard: 1, cape: '#8c4a34', scarf: '#d8b878' } },
  { n: 'Sable', d: '+45% speed and luck, 15% less health', z: 5, m: { spd: .45, lck: .45, hp: -.15 }, look: { hair: '#4a4078', skin: '#b87850', cloth: '#6c3c84', legs: '#383858', long: 1, cape: '#2c2450', scarf: '#a84c94' } },
  { n: 'Orla', d: '+90% magic, 2 more spells a fight, 15% less defence', z: 7, m: { int: .9, sp: 2, def: -.15 }, look: { hair: '#ece4f0', skin: '#8c5838', cloth: '#3870c0', legs: '#c8b890', long: 1, cape: '#e8e0f0', scarf: '#58c0d8' } },
];

function fmt(n) {
  n = Math.floor(n);
  if (n < 1e4) return n.toLocaleString('en-US');
  const u = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'], e = Math.min(u.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9)), v = n / 10 ** (e * 3);
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + u[e];
}

const fresh = () => ({ v: 1, n: 0, gold: 0, sh: 0, em: 0, best: 0, runs: 0, won: 0, hero: 0, pity: 0, lureOn: 0, plan: 0, step: 1, mv: 45, sv: 70, cand: 'tallow', stubs: [],
  wp: [0, -1, -1, -1, -1, -1, -1, -1, -1], ar: [0, -1, -1, -1, -1, -1, -1, -1, -1], w: 0, a: 0, bag: { lure: 3, reset: 1 }, mat: {}, ton: {}, mag: {}, spell: '', q: {}, board: [],
  ch: {}, eq: [], tree: {}, pets: {}, team: [], seen: {}, open: [1], way: [1], sp: 1, run: null });

// Rebuilds a save from untrusted text: unknown keys are dropped and every value is a number or a known id.
function clean(o) {
  const s = fresh(), num = (v, d = 0) => Number.isFinite(+v) && +v >= 0 ? +v : d;
  if (!o || typeof o !== 'object' || o.v !== 1) return null;
  const old = !('plan' in o); // saves from before the town: five stats, and points that spent themselves
  for (const k in s) if (typeof s[k] === 'number') s[k] = num(o[k], s[k]);
  for (const k of ['wp', 'ar']) s[k] = s[k].map((d, i) => { const v = +(o[k] || [])[i]; return v >= -1 && v <= 10 ? Math.floor(v) : d; });
  const map = (src, ref, max = Infinity) => Object.fromEntries(Object.keys(src || {}).filter(k => Object.hasOwn(ref, k)).map(k => [k, Math.min(max, num(src[k]))]));
  s.ch = map(o.ch, CHARMS); s.pets = map(o.pets, MON); s.seen = map(o.seen, { ...MON, ...Object.fromEntries(Object.keys(BOSS).map(k => ['b' + k, 1])) });
  for (const [k, v] of Object.entries(map(o.tree, SKILLS))) s.tree[k] = Math.min(SKILLS[k].max, Math.floor(v));
  const list = (a, ok) => [...new Set(Array.isArray(a) ? a : [])].filter(ok), str = (k, ref) => typeof k === 'string' && Object.hasOwn(ref, k);
  s.bag = old ? { lure: num(o.lure), reset: 1 } : map(o.bag, ITEMS); s.mat = map(o.mat, MATS); s.ton = map(o.ton, STAT_NAME, TONICS); s.mag = map(o.mag, SPELLS); s.q = map(o.q, QUESTS);
  if (!('mv' in o)) { if (o.mus === 0) s.mv = 0; if (o.mute) s.sv = 0; } for (const k of ['mv', 'sv']) s[k] = Math.min(100, s[k]); s.stubs = (Array.isArray(o.stubs) ? o.stubs : []).map(v => num(v)).slice(-12);
  s.spell = str(o.spell, s.mag) ? o.spell : ''; if (old) s.plan = 1;
  s.plan = Math.min(Object.keys(PLANS).length, Math.floor(s.plan)); if (![1, 10, 50, 100].includes(s.step)) s.step = 1;
  s.open = list([1, ...(Array.isArray(o.open) ? o.open : [])], z => Number.isInteger(z) && z > 0 && z < TOWN); s.way = list([1, ...(Array.isArray(o.way) ? o.way : [])], z => s.open.includes(z));
  s.board = (Array.isArray(o.board) ? o.board : []).filter(b => b && str(b.m, MON)).slice(0, 3).map(b => ({ m: b.m, c: Math.max(1, num(b.c, 5)), g: num(b.g) }));
  s.cand = str(o.cand, CANDLES) && s.open.includes(CANDLES[o.cand].z) ? o.cand : 'tallow';
  s.eq = list(o.eq, k => str(k, s.ch)).slice(0, slots(s)); s.team = list(o.team, k => str(k, s.pets)).slice(0, 3);
  if (!(s.wp[s.w] >= 0)) s.w = 0; if (!(s.ar[s.a] >= 0)) s.a = 0;
  if (!HEROES[s.hero] || !s.open.includes(HEROES[s.hero].z)) s.hero = 0;
  s.wp[0] = Math.max(0, s.wp[0]); s.ar[0] = Math.max(0, s.ar[0]);
  if (![1, 2, 4, 8].includes(s.sp)) s.sp = 1;
  const r = o.run;
  if (r && Array.isArray(r.pts) && [5, 7].includes(r.pts.length)) {
    let p = r.pts.map(v => num(v)); if (p.length === 5) p = [p[0], p[3], p[1], p[1] * .4, p[2], p[2] * .8, p[4]].map(v => v * 1.2);
    s.run = { z: ZONES[r.z | 0] ? r.z | 0 : 0, x: old ? 0 : Math.floor(num(r.x)), y: old ? 0 : Math.floor(num(r.y)), lv: Math.max(1, num(r.lv, 1)), wick: num(r.wick), max: num(r.max, 30), won: num(r.won), lost: num(r.lost), free: num(r.free), stub: num(r.stub), c: str(r.c, CANDLES) ? r.c : 'tallow', both: +!!r.both, drip: map(r.drip, DRIPS, 99), pick: list(r.pick, k => str(k, DRIPS)).slice(0, 5), pts: p, got: old ? [] : list(r.got, k => typeof k === 'string' && /^[a-z0-9]{1,6}$/.test(k)) };
  }
  return s;
}

const slots = S => S.open.includes(6) ? 4 : 3;
const charmLv = kills => Math.min(20, 1 + Math.floor(Math.sqrt(kills / 4)));
const charmVal = (id, kills) => CHARMS[id].v * (1 + .08 * (charmLv(kills) - 1));
const petLv = kills => Math.min(50, 1 + Math.floor(Math.sqrt(kills / 1.5)));
const petVal = (id, kills) => (.05 + .012 * petLv(kills)) * (1 + .12 * MON[id].z);
const gearVal = (t, plus) => ({ flat: Math.round((4 + ZONES[t + 1].lv[0] * .12) * 1.12 ** plus), pct: GPCT[t] * (1 + .12 * plus) });
const price = t => { const [a, b] = ZONES[t + 1].lv, p = 14 * Math.sqrt(a * b) ** .85, m = 10 ** Math.floor(Math.log10(p) - 1); return Math.ceil(p / m) * m; };
const topZone = S => Math.max(...S.open), rank = S => RANKS[topZone(S)];
const purse = (S, z = topZone(S)) => Math.ceil(3 * Math.sqrt(ZONES[z].lv[0] * ZONES[z].lv[1]) ** .85); // about one fight's gold
const itemPrice = (S, id) => Math.ceil(purse(S) * ITEMS[id].p);
const forgeCost = (t, plus) => ({ sh: (t + 1) * (plus + 1) * 2, gold: Math.ceil(price(t) * .08 * (plus + 1)) });
const forgeOdds = (S, plus) => Math.min(1, FORGE[plus] + S.pity * .1);
const skillCost = (S, id) => SKILLS[id].c * ((S.tree[id] || 0) + 1);
const embers = (S, lv) => Math.floor(Math.log10(Math.max(1, lv)) ** 1.9) + 1;

// 0 bright, 1 low, 2 guttering
const glow = S => { const R = S.run; if (!R) return 0; const f = R.wick / R.max; return CANDLES[R.c].low || f <= .3 ? 2 : f <= .6 ? 1 : 0; };
const TONICS = 30, tonicMat = k => STATS.indexOf(k) + 1, tonicCost = (S, k) => 3 + Math.floor((S.ton[k] || 0) * 1.2);
const spellLv = n => Math.min(20, 1 + Math.floor(Math.sqrt(n / 6)));
function derive(S) {
  const m = { hp: 0, spd: 0, atk: 0, int: 0, def: 0, mdf: 0, lck: 0, pow: 0, wal: 0, all: 0, sp: 0, xp: 0, gold: 0, crit: 0, thorns: 0, leech: 0, extra: 0, wick: 0, boss: 0, stand: 0, first: 0, stub: 0, regen: 0, catch: 0, head: 0, soul: 0, foe: 0, dark: 0, last: 0, pack: 0, choice: 0, both: 0 }, R = S.run;
  const h = HEROES[S.hero].m, w = gearVal(S.w, S.wp[S.w]), a = gearVal(S.a, S.ar[S.a]);
  // Each source multiplies the others through its own bracket, which is what makes the numbers run away.
  const g = { hp: a.pct * .7, spd: 0, atk: w.pct, int: w.pct, def: a.pct, mdf: a.pct, lck: 0 }, p = { hp: 0, spd: 0, atk: 0, int: 0, def: 0, mdf: 0, lck: 0 };
  for (const id of S.eq) m[CHARMS[id].k] += charmVal(id, S.ch[id]);
  for (const id in S.tree) m[SKILLS[id].k] += SKILLS[id].v * S.tree[id];
  for (const id of S.team) p[MON[id].pet] += petVal(id, S.pets[id]);
  const flat = { hp: a.flat, spd: (w.flat + a.flat) / 4, atk: w.flat, int: w.flat, def: a.flat, mdf: a.flat, lck: (w.flat + a.flat) / 6 }, out = { m };
  for (const k in h) if (!(k in p)) m[k] += h[k];
  if (R) {
    const add = (o, n) => { for (const k in o) m[k] += o[k] * n; }, t = DARK[glow(S)]; add(CANDLES[R.c].m, 1); for (const id in R.drip) add(DRIPS[id].m, R.drip[id]);
    m.foe += t.foe; m.xp += t.xp * (1 + m.dark); m.all += m.pack * S.team.length + (R.wick <= 10 ? m.last : 0); m.both = R.both && R.wick > 1 ? 1 : 0; m.stub = Math.min(2, m.stub); m.hp = Math.max(-.8, m.hp);
  }
  const pair = { atk: m.pow, int: m.pow, def: m.wal, mdf: m.wal };
  STATS.forEach((k, i) => out[k] = (10 + (S.run ? S.run.pts[i] : 0) + flat[k]) * (1 + g[k]) * (1 + m[k] + m.all + (pair[k] || 0)) * (1 + p[k]) * (1 + (h[k] || 0)) * (1 + .03 * (S.ton[k] || 0)));
  if (m.both) { out.atk *= 1.3; out.int *= 1.3; out.spd *= 1.3; }
  out.hp *= 6; out.pets = S.team.length;
  out.spell = S.spell; out.el = S.spell ? SPELLS[S.spell].el : ''; const sl = S.spell ? spellLv(S.mag[S.spell]) : 0;
  out.casts = S.spell ? 3 + Math.floor(sl / 5) + m.sp : 0; out.power = 1.7 * (1 + .04 * sl);
  return out;
}

function monster(id, lv, elite) {
  const boss = typeof id === 'number', d = boss ? BOSS[id] : MON[id], o = { id, lv, elite: !!elite, boss, n: d.n, z: boss ? id - 1 : d.z, mg: d.mg, el: d.el };
  STATS.forEach((k, i) => o[k] = (lv + 7) * 1.32 ** (o.z - 1) * d.w[i] * (elite ? 1.2 : 1));
  o.hp *= boss ? 10 : 6;
  return o;
}

// Works the whole fight out at once; the screen only replays the log.
const hitOdds = (a, b) => { const x = Math.log(a / b) / Math.log(3.5); return Math.max(.3, Math.min(.99, .9 + (x > 0 ? .09 : .45) * x)); };
const dodgeOdds = (a, b) => Math.max(.01, Math.min(.5, .08 + .34 * Math.log(a / b) / Math.log(3.5)));
const critOdds = (a, b) => Math.min(.85, a / (a + 4 * b));
const strikes = (a, b) => Math.max(1, Math.min(9, 2 * Math.sqrt(a / b)));
const fierce = (M, f) => { if (!f) return M; M = { ...M }; for (const k of STATS) M[k] *= 1 + f; return M; };
function fight(H, M, rng = Math.random, log = null) {
  M = fierce(M, H.m.foe);
  let h = H.hp, e = M.hp, stood = false, sp = H.casts;
  const m = H.m, num = (a, b, x) => { const v = strikes(a, b) + x; return Math.floor(v) + (rng() < v % 1 ? 1 : 0); };
  const hit = (a, d) => a * a / (a + d) * (.85 + rng() * .3), D = o => [o.def + o.mdf / 10, o.mdf + o.def / 10], [md, mr] = D(M), [hd, hr] = D(H);
  const cc = critOdds(H.lck, M.lck), mc = critOdds(M.lck, H.lck), acc = hitOdds(H.lck, M.lck), dg = dodgeOdds(H.lck, M.lck), big = M.boss ? 1 + m.boss : 1;
  const put = (who, dmg, crit, x) => log && log.push({ who, dmg, crit, h: Math.max(0, h), e: Math.max(0, e), ...x });
  const mine = r => {
    const f = r === 0 ? 1 + m.first : 1;
    if (sp > 0) { sp--; const d = hit(H.int, mr) * H.power * versus(H.el, M.el) * big * f; e -= d; h = Math.min(H.hp, h + d * m.leech); put(0, d, false, { el: H.el }); } // spells never miss and never crit
    for (let i = num(H.spd, M.spd, m.extra); i-- && e > 0;) {
      if (rng() > acc) { put(0, 0, false, { miss: 1 }); continue; }
      const c = rng() < cc, d = hit(H.atk, md) * (c ? 2 + m.crit : 1) * big * f;
      e -= d; h = Math.min(H.hp, h + d * m.leech); put(0, d, c);
    }
    for (let i = 0; i < H.pets && e > 0; i++) { const d = hit(Math.max(H.atk, H.int) * .3, md * .3); e -= d; put(2 + i, d, false); }
  };
  const theirs = () => {
    for (let i = num(M.spd, H.spd, 0); i-- && h > 0 && e > 0;) {
      if (rng() < dg) { put(1, 0, false, { miss: 1 }); continue; }
      const c = !M.mg && rng() < mc, d = (M.mg ? hit(M.int, hr) : hit(M.atk, hd)) * (c ? 1.8 : 1); h -= d; e -= d * m.thorns;
      if (h <= 0 && m.stand && !stood) { stood = true; h = H.hp * m.stand; }
      put(1, d, c, M.mg ? { el: M.el } : 0);
    }
  };
  const first = m.first > 0 || H.spd >= M.spd;
  for (let r = 0; r < 40 && h > 0 && e > 0; r++) {
    if (first) { mine(r); theirs(); } else { theirs(); if (h > 0) mine(r); }
    if (h > 0) h = Math.min(H.hp, h + H.hp * m.regen);
  }
  return e <= 0 && h > 0;
}
const odds = (H, M, n = 24) => { let w = 0; for (let i = 0; i < n; i++) w += fight(H, M); return w / n; };

const levelsFor = (H, M, lv) => Math.max(1, Math.round((3 + M.lv * .085 * (M.boss ? 2 : M.elite ? 2 : 1)) * Math.max(.2, 1 + H.m.xp) * (H.m.both ? 2.2 : 1) * Math.min(1.5, Math.max(.1, M.lv / lv)) ** .5));
function gainLevels(S, n) { S.run.lv += n; S.run.free += Math.round(n * PTS * (1 + derive(S).m.soul)); autoSpend(S); }
const PTS = 6;
function autoSpend(S) { // follow the chosen plan, or leave the points for the player
  const w = Object.values(PLANS)[S.plan - 1]; if (!w || !S.run) return;
  const t = w.reduce((a, b) => a + b, 0), f = S.run.free; S.run.pts = S.run.pts.map((v, i) => v + f * w[i] / t); S.run.free = 0;
}
function spend(S, i) { // step is a percentage of what is left, except 1, which is a single point
  const R = S.run; if (!R || R.free <= 0) return false;
  const n = Math.min(R.free, S.step === 1 ? 1 : S.step === 100 ? R.free : Math.max(1, Math.ceil(R.free * S.step / 100))); R.pts[i] += n; R.free -= n; return true;
}
function startRun(S) {
  const m = derive({ ...S, run: null }).m, max = 30 + Math.floor(m.wick + (CANDLES[S.cand].m.wick || 0) + 1e-9);
  S.run = { z: 0, x: 0, y: 0, lv: 1, wick: max, max, won: 0, lost: 0, free: 0, stub: 0, c: S.cand, both: 0, drip: {}, pick: [], pts: STATS.map(() => 0), got: [] };
  const h = HEAD[Math.round(m.head)]; if (h > 1) gainLevels(S, h - 1);
}
function endRun(S) {
  const lv = S.run.lv, r = { lv, em: embers(S, lv), record: lv > S.best, won: S.run.won, lost: S.run.lost };
  S.stubs = [...S.stubs, lv].slice(-12); S.em += r.em; S.best = Math.max(S.best, lv); S.runs++; S.n++; S.run = null;
  return r;
}
const giveCharm = (S, from) => { const id = Object.keys(CHARMS).find(k => CHARMS[k].from === from); if (!id || id in S.ch) return null; S.ch[id] = 0; if (S.eq.length < slots(S)) S.eq.push(id); return id; };

// Wax drips every few wins, and what it sets into is yours to choose.
function drip(S, rng = Math.random) { const p = [], ids = Object.keys(DRIPS).filter(k => (k !== 'kindle' || S.spell) && (k !== 'stray' || S.team.length)); while (p.length < 3 + derive(S).m.choice) p.push(...ids.splice(rng() * ids.length | 0, 1)); S.run.pick = p; }
function takeDrip(S, id) { const R = S.run; if (!R || !R.pick.includes(id)) return false; R.pick = []; R.drip[id] = (R.drip[id] || 0) + 1; if (id === 'fresh') { R.wick += 3; R.max = Math.max(R.max, R.wick); } S.n++; return true; }

// Fight, then apply everything it changes. Returns what the screen has to show.
function battle(S, M, rng = Math.random) {
  const H = derive(S), log = [], win = fight(H, M, rng, log), r = { win, log, H, M: fierce(M, H.m.foe), up: 0, gold: 0, sh: 0, drops: [] }, R = S.run;
  S.n++;
  if (!win) { r.burn = Math.min(R.wick, 3 - H.m.stub + H.m.both); if (r.burn > 1 && S.bag.ash > 0) { S.bag.ash--; r.burn = 1; r.drops.push('Phoenix ash saved your wicks'); } R.lost++; }
  else {
    const low = glow(S); r.burn = 1 + H.m.both; R.won++;
    r.up = levelsFor(H, M, R.lv); gainLevels(S, r.up);
    for (const id in S.q) { const q = QUESTS[id]; if (q.t === 'level' && S.q[id] < q.c) { S.q[id] = Math.min(q.c, Math.max(S.q[id], R.lv)); if (S.q[id] >= q.c) r.drops.push(`Done: ${q.n}. Go back to ${PEOPLE[q.who].n}`); } }
    r.gold = Math.ceil(3 * M.lv ** .85 * (.8 + rng() * .4) * (1 + H.m.gold) * (M.boss ? 6 : M.elite ? 4 : 1)); S.gold += r.gold;
    r.sh = (1 + M.z) * (M.boss ? 6 : M.elite ? 4 : 1); S.sh += r.sh;
    const n = (M.boss ? 4 : M.elite ? 3 : rng() < .55 ? 1 : 0) + (low === 2 ? 1 : 0); if (n) { S.mat[M.z] = (S.mat[M.z] || 0) + n; r.mat = `${MATS[M.z]}${n > 1 ? ' x' + n : ''}`; }
    if (M.elite) { S.mat[10] = (S.mat[10] || 0) + 1; r.mat += ', ' + MATS[10]; }
    for (const c of S.eq) S.ch[c]++;
    for (const p of S.team) S.pets[p]++;
    if (S.spell) S.mag[S.spell]++;
    const key = M.boss ? 'b' + M.id : M.id; S.seen[key] = (S.seen[key] || 0) + 1;
    for (const b of S.board) if (b.m === M.id && b.g < b.c && ++b.g === b.c) r.drops.push(`Guild job done: ${b.c} ${M.n}`);
    for (const id in S.q) { const q = QUESTS[id]; if (hunted({ q: { [id]: S.q[id] } }, M) && ++S.q[id] === q.c) r.drops.push(`Done: ${q.n}. Go back to ${PEOPLE[q.who].n}`); }
    if (M.boss) {
      R.got.push('b' + M.id);
      if (M.id < 10 && !S.open.includes(M.id)) { S.open.push(M.id); r.rank = 1; r.drops.push(`Rank up: ${RANKS[M.id]}! The road to ${ZONES[M.id].n} is open`); }
      if (M.id === 10) S.won++;
      const c = giveCharm(S, 'b' + M.id); if (c) r.drops.push(`New charm: ${CHARMS[c].n}`);
      const he = HEROES.find(x => x.z === M.id); if (he && S.seen[key] === 1) r.drops.push(`${he.n} is waiting at the inn`);
    } else if (!(M.id in S.pets)) {
      let ch = .04 + H.m.catch;
      if (S.lureOn && S.bag.lure > 0) { S.bag.lure--; ch += .35; }
      if (rng() < ch) { S.pets[M.id] = 0; if (S.team.length < 3) S.team.push(M.id); r.drops.push(`Caught a ${M.n}!`); }
    }
  }
  R.wick -= r.burn; if (win && R.wick > 0 && R.won % (CANDLES[R.c].every || 5) === 0) drip(S, rng);
  S.best = Math.max(S.best, R.lv);
  return r;
}
function forge(S, kind, t, rng = Math.random) {
  const a = S[kind], c = forgeCost(t, a[t]);
  if (a[t] < 0 || a[t] >= 10 || S.gold < c.gold || S.sh < c.sh) return null;
  S.gold -= c.gold; S.sh -= c.sh; S.n++;
  if (rng() < forgeOdds(S, a[t])) { a[t]++; S.pity = 0; return true; }
  S.pity++; return false;
}
function buy(S, kind, t) {
  if (S[kind][t] >= 0 || !S.open.includes(t + 1) || S.gold < price(t)) return false;
  S.gold -= price(t); S[kind][t] = 0; S[kind === 'wp' ? 'w' : 'a'] = t; S.n++; return true;
}
function learn(S, id) {
  const l = S.tree[id] || 0, c = skillCost(S, id);
  if (l >= SKILLS[id].max || S.em < c) return false;
  S.em -= c; S.tree[id] = l + 1; S.n++; return true;
}

function useItem(S, id) {
  const R = S.run; if (!R || !(S.bag[id] > 0)) return false;
  if (id === 'reset') { R.free += R.pts.reduce((a, b) => a + b, 0); R.pts = R.pts.map(() => 0); autoSpend(S); }
  else if (id === 'stub' && R.stub < 2) { R.stub++; R.wick += 2; R.max = Math.max(R.max, R.wick); }
  else return false;
  S.bag[id]--; S.n++; return true;
}
function buyItem(S, id) { const p = itemPrice(S, id); if (S.gold < p) return false; S.gold -= p; S.bag[id] = (S.bag[id] || 0) + 1; S.n++; return true; }
function brew(S, k) { const m = tonicMat(k), c = tonicCost(S, k); if ((S.ton[k] || 0) >= TONICS || !(S.mat[m] >= c) || !(S.mat[10] >= 1)) return false; S.mat[m] -= c; S.mat[10]--; S.ton[k] = (S.ton[k] || 0) + 1; S.n++; return true; }
function feed(S, id) { const z = MON[id].z; if (!(S.mat[z] >= 2) || petLv(S.pets[id]) >= 50) return false; S.mat[z] -= 2; S.pets[id] += 5 + z; S.n++; return true; }

// ---- people and quests ----
// Every quest is one errand for one person. t: kill (m species or 'gold' for golden ones), have (m material), level (in one run), pets (caught)
const QUESTS = {
  oona: { who: 'oona', n: 'Sharp and fast', t: 'level', c: 300, ask: 'Nobody from my kitchen has ever passed level 300 on one candle. Would you try?', r: { item: ['reset', 2], em: 3 } },
  oona2: { who: 'oona', after: 'oona', n: 'Fresh from the oven', t: 'level', c: 50000, ask: 'Now they say level 50,000 cannot be done either. Prove them wrong.', r: { item: ['stub', 3], em: 10 } },
  pip: { who: 'pip', n: 'A friend for Pip', t: 'pets', c: 1, ask: 'Can you really catch monsters? Show me one! Turn your lures on under Party first.', r: { item: ['lure', 6], em: 2 } },
  pip2: { who: 'pip', after: 'pip', n: 'A whole menagerie', t: 'pets', c: 8, ask: 'I want to see eight different ones. Eight!', r: { item: ['ash', 4], em: 12 } },
  hob: { who: 'hob', n: 'Mushroom trouble', t: 'kill', m: 'capling', c: 4, ask: 'Caplings are eating my woodpile. Clear out four and I will teach you the fire my gran taught me.', r: { spell: 'ember' } },
  marla: { who: 'marla', n: 'Clear the nets', t: 'kill', m: 'snapper', c: 5, ask: 'Five Snappers in my nets, and I know a word that moves water. Fair trade?', r: { spell: 'tide' } },
  dunn: { who: 'dunn', n: 'The last cartload', t: 'have', m: 3, c: 8, ask: 'I am eight copper nuggets short of a cartload. The beasts round here carry them.', r: { item: ['ash', 3], em: 5 } },
  wen: { who: 'wen', n: 'Bad spores', t: 'kill', m: 'wartcap', c: 6, ask: 'Wartcap spores have choked my garden. Six fewer, and the thorns will answer to you as well.', r: { spell: 'thorn' } },
  sefa: { who: 'sefa', n: 'All that glitters', t: 'kill', m: 'gold', c: 2, ask: 'Golden monsters, the ones that sparkle. Beat two, anywhere, and I will pay in embers.', r: { em: 14 } },
  isk: { who: 'isk', n: 'Quiet the cold', t: 'kill', m: 'shiver', c: 7, ask: 'The Shivers were monks once. Give seven of them rest, and take our light with you.', r: { spell: 'glare' } },
  vitra: { who: 'vitra', n: 'A window for the guild', t: 'have', m: 7, c: 10, ask: 'Ten measures of prism dust and I can finish the guild window.', r: { item: ['stub', 3], em: 18 } },
  exile: { who: 'exile', n: 'Old comrades', t: 'kill', m: 'hollowhelm', c: 8, ask: 'Those Hollowhelms were my company. Lay eight to rest. I will give you the dark I carried away with me.', r: { spell: 'gloom' } },
};
const PEOPLE = { // z: the region they live in; the rest live in town. does: the counter they open
  brand: { n: 'Guildmaster Brand', does: 'guild', look: { hair: '#8c8c9c', skin: '#e0a078', cloth: '#7c2c3c', legs: '#383048', beard: 1, hat: ['band', '#d8a83c'], cape: '#4c1c30' } },
  greta: { n: 'Greta the smith', does: 'smith', look: { hair: '#c8582c', skin: '#e8b088', cloth: '#5c4c44', legs: '#40404c', long: 1, apron: '#8c6444', tool: 'hammer' } },
  odo: { n: 'Odo the grocer', does: 'market', look: { hair: '#3c2c24', skin: '#c08050', cloth: '#3c8c5c', legs: '#6c5838', beard: 1, hat: ['cap', '#8c5c34'], apron: '#e8dcc0' } },
  ivo: { n: 'Ivo the innkeeper', does: 'inn', look: { hair: '#d8b050', skin: '#f0c098', cloth: '#486cb0', legs: '#4c3c34', apron: '#f0e8d8' } },
  fern: { n: 'Fern the pet keeper', does: 'keeper', look: { hair: '#5c9c4c', skin: '#a86c44', cloth: '#d89c3c', legs: '#4c6440', long: 1, hat: ['wide', '#d8b868'] } },
  sister: { n: 'Sister Vesper', does: 'shrine', look: { hair: '#e8e0f0', skin: '#e8b890', cloth: '#8c5cb0', legs: '#5c3c7c', long: 1, hat: ['hood', '#6c4490'], tool: 'candle' } },
  tilda: { n: 'Old Tilda', does: 'hint', look: { hair: '#d8d8e0', skin: '#e0a888', cloth: '#4c7c84', legs: '#3c4c5c', long: 1, hat: ['hood', '#a85c5c'], tool: 'staff' } },
  oona: { n: 'Oona the baker', look: { hair: '#7c3c2c', skin: '#8c5838', cloth: '#f0e0c8', legs: '#a86848', hat: ['chef', '#fff8ec'], apron: '#fff8ec' } },
  pip: { n: 'Pip', look: { hair: '#e89c3c', skin: '#f4c49c', cloth: '#50a0c8', legs: '#6c4c38', small: 1, scarf: '#d8485c' } },
  hob: { n: 'Hob the woodcutter', z: 1, tip: 'Monsters are weakest near the waystone and toughest out by the edges. Work your way outward.', look: { hair: '#6c4428', skin: '#e0a078', cloth: '#b04030', legs: '#4c5468', beard: 1, hat: ['cap', '#4c6c44'], tool: 'axe' } },
  marla: { n: 'Marla the fisher', z: 2, tip: 'Drifters sting with magic. Defence does nothing against that. You want Resist.', look: { hair: '#304878', skin: '#b87850', cloth: '#e0c050', legs: '#386088', long: 1, hat: ['wide', '#e8c878'], tool: 'rod' } },
  dunn: { n: 'Dunn the miner', z: 3, tip: 'Cobbles are all armour and no speed. Strike often, or burn them: fire beats wood.', look: { hair: '#40342c', skin: '#d09068', cloth: '#c08030', legs: '#5c4838', beard: 1, hat: ['lamp', '#d8a038'], tool: 'pick' } },
  wen: { n: 'Old Wen', z: 4, tip: 'Can you not land a hit on a Bogwing? That is your luck, dear, not your arm.', look: { hair: '#b8c0b0', skin: '#d8a078', cloth: '#587848', legs: '#4c4438', long: 1, hat: ['wide', '#7c8c50'], tool: 'staff' } },
  sefa: { n: 'Sefa the caravaner', z: 5, tip: 'Golden thread, a pocket of glass, and Sister Vesper brews tonics that last for good.', look: { hair: '#2c2430', skin: '#8c5838', cloth: '#c85838', legs: '#e0c898', long: 1, hat: ['hood', '#e8d0a0'], scarf: '#d8485c' } },
  isk: { n: 'Brother Isk', z: 6, tip: 'Light and dark undo each other. Every other element fears just one: water douses fire, fire eats wood, wood drinks water.', look: { hair: '#6c7c98', skin: '#e8c0a0', cloth: '#a8b8d0', legs: '#607090', beard: 1, hat: ['hood', '#8498b8'], tool: 'candle' } },
  vitra: { n: 'Vitra the glazier', z: 7, tip: 'Twice an enemy\'s speed is not twice the strikes. Four times is. Spread your points about.', look: { hair: '#d870a8', skin: '#f0c0a0', cloth: '#409898', legs: '#5c4878', long: 1, hat: ['lens', '#70d8d8'], apron: '#6c4c3c' } },
  exile: { n: 'The Exile', z: 8, tip: 'Sir Extinguish carries light. The one behind him is made of dark. Pack your spells accordingly.', look: { hair: '#383848', skin: '#c0a090', cloth: '#404868', legs: '#282c40', long: 1, hat: ['hood', '#2c3050'], cape: '#2c3050', tool: 'sword' } },
};
const questNow = (S, q) => { const Q = QUESTS[q]; return Math.min(Q.c, Q.t === 'have' ? S.mat[Q.m] || 0 : Q.t === 'pets' ? Object.keys(S.pets).length : S.q[q] || 0); };
const DONE = 1e9, questDone = (S, q) => S.q[q] >= DONE, questReady = (S, q) => q in S.q && !questDone(S, q) && questNow(S, q) >= QUESTS[q].c;
const questOf = (S, who) => Object.keys(QUESTS).find(q => QUESTS[q].who === who && !questDone(S, q) && (!QUESTS[q].after || questDone(S, QUESTS[q].after)));
const hunted = (S, M) => Object.keys(S.q).find(q => { const Q = QUESTS[q]; return Q.t === 'kill' && S.q[q] < Q.c && (Q.m === M.id || (Q.m === 'gold' && M.elite)); }); // the quest that wants this monster beaten, if any
const questGoal = q => { const Q = QUESTS[q]; return Q.t === 'kill' ? (Q.m === 'gold' ? 'Beat golden monsters' : `Beat ${MON[Q.m].n}s`) : Q.t === 'have' ? `Collect ${MATS[Q.m].toLowerCase()}` : Q.t === 'pets' ? 'Catch different monsters' : 'Reach this level in one run'; };
const prize = r => [r.gold && `${fmt(r.gold)} gold`, r.spell && `the ${SPELLS[r.spell].n} spell`, r.item && `${ITEMS[r.item[0]].n} x${r.item[1]}`, r.em && `${r.em} ember${r.em > 1 ? "s" : ""}`, r.mat && `${MATS[r.mat[0]]} x${r.mat[1]}`].filter(Boolean).join(', ');
function give(S, r) { S.gold += r.gold || 0; S.em += r.em || 0; if (r.item) S.bag[r.item[0]] = (S.bag[r.item[0]] || 0) + r.item[1]; if (r.mat) S.mat[r.mat[0]] = (S.mat[r.mat[0]] || 0) + r.mat[1]; if (r.spell && !(r.spell in S.mag)) { S.mag[r.spell] = 0; S.spell = S.spell || r.spell; } S.n++; }
function turnIn(S, q) { if (!questReady(S, q)) return null; const Q = QUESTS[q]; if (Q.t === 'have') S.mat[Q.m] -= Q.c; S.q[q] = DONE; give(S, Q.r); return Q.r; }
// The guild board: three repeatable jobs near your rank.
const jobPrize = b => { const z = MON[b.m].z; return { gold: purse(null, z) * b.c * 2, em: 1 + Math.floor(z / 2), mat: [z, 3] }; };
function fillBoard(S, rng = Math.random) { while (S.board.length < 3) { const t = topZone(S), ids = Object.keys(MON).filter(k => MON[k].z <= t && MON[k].z >= t - 2 && !S.board.some(b => b.m === k)); if (!ids.length) break; S.board.push({ m: ids[rng() * ids.length | 0], c: 4 + (rng() * 4 | 0), g: 0 }); } }
function claimJob(S, i, rng) { const b = S.board[i]; if (!b || b.g < b.c) return null; const r = jobPrize(b); give(S, r); S.board.splice(i, 1); fillBoard(S, rng); return r; }

// ---- the world: every place is painted in LDtk, any size and shape (see maps/ and tools/ldtk.js), and joined to the others by exits ----
const N = 128; // all the places are packed side by side into one grid this wide
const HOUSES = { guild: '#9c3c4c', inn: '#4468ac', smith: '#6c6478', market: '#3c8c5c', keeper: '#c88c34', shrine: '#8458b0', home: '#4c848c', bakery: '#b8684c' }; // roof colours; 5 wide, 4 tall. Their windows light up in this order as your rank grows
const DECOR = ['lamp', 'well', 'stall', 'barrel', 'crate', 'tree'];
function rand(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeWorld(maps = MAPS) {
  const box = {}; let X = 1, Y = 3, row = 0; // squares between the places keep them, and their treetops, apart
  for (const z of Object.keys(maps).sort((a, b) => maps[b].ground.length - maps[a].ground.length)) { const g = maps[z].ground, w = g[0].length, h = g.length; if (X + w >= N) { X = 1; Y += row + 3; row = 0; } box[z] = { x: X, y: Y, w, h, at: maps[z].at }; X += w + 1; row = Math.max(row, h); }
  const NH = Y + row + 1, grid = () => new Uint8Array(N * NH), solid = grid().fill(1), gate = grid(), zone = grid(), path = grid(), water = grid(), cover = grid(), at = (x, y) => y * N + x;
  const things = [], built = [], spots = [], gates = [], wild = {}, home = {}, reach = {}, fill = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = at(x + i, y - j); solid[c] = cover[c] = 1; water[c] = 0; } };
  for (const z in maps) {
    const M = maps[z], b = box[z], here = t => ({ ...t, x: b.x + t.x, y: b.y + t.y, z: +z });
    M.ground.forEach((r, y) => [...r].forEach((c, x) => { if (c === ' ') return; const i = at(b.x + x, b.y + y); zone[i] = z; solid[i] = +(c === 't' || c === 'w'); water[i] = +(c === 'w'); path[i] = c === 'c' ? 2 : +(c === 'p'); }));
    things.push(...M.things.map(here)); built.push(...M.built.map(here)); spots.push(...M.monsters.map(here)); gates.push(...M.exits.map(here)); wild[z] = M.wild;
  }
  for (const g of gates) for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) gate[at(g.x + i, g.y + j)] = g.to;
  for (const t of built) t.t === 'house' ? fill(t.x, t.y, 5, 3) : fill(t.x, t.y, 1, 1); // you can walk behind a roof
  for (const t of things) if (t.t === 'mark') fill(t.x, t.y, 3, 2); else if (t.t === 'way' || t.t === 'hearth' || t.k === 'b10') home[t.z] = [t.x, t.y + (t.t === 'hearth')];
  for (const g of gates) { // the square you arrive on: the open one beside the exit, nearest its middle
    let best = 1e9; for (let y = g.y - 1; y <= g.y + g.h; y++) for (let x = g.x - 1; x <= g.x + g.w; x++) { const i = at(x, y), d = Math.hypot(x - g.x - (g.w - 1) / 2, y - g.y - (g.h - 1) / 2), side = (x >= g.x && x < g.x + g.w) || (y >= g.y && y < g.y + g.h); if (side && zone[i] === g.z && !solid[i] && !gate[i] && d < best) { best = d; g.in = [x, y]; } }
  }
  for (const z in maps) { // what can be reached inside each place, nearest first: from its waystone, and from the road you first arrive by
    const q = [at(home[z][0] + 1, home[z][1] + 1)], first = gates.filter(g => g.z === +z && g.in).sort((a, b) => a.to % TOWN - b.to % TOWN)[0]; if (first && first.to % TOWN < z) { if (z > 8) q.pop(); q.push(at(...first.in)); } const seen = new Set(q);
    for (const c of q) for (const d of [1, -1, N, -N]) { const n = c + d; if (!seen.has(n) && zone[n] === +z && !solid[n] && !gate[n]) { seen.add(n); q.push(n); } }
    reach[z] = q;
  }
  return { NH, box, solid, gate, zone, path, water, cover, gates, things, built, reach, spots, wild, mid: z => home[z], at, twin: g => gates.find(e => e.z === g.to && e.to === g.z) };
}
const stand = (id, lv, x, y, rng) => ({ ...monster(id, lv, rng() < .05), x, y, px: x, py: y, t: 0 });
const placed = (p, rng = Math.random) => ({ ...stand(p.id, Math.round(p.lo * (p.hi / p.lo) ** rng()), p.x, p.y, rng), spot: p }); // a monster placed by hand, always on its own spot
function spawn(W, z, taken, rng = Math.random) {
  const ids = Object.keys(MON).filter(k => MON[k].z === z), [lo, hi] = ZONES[z].lv, [cx, cy] = W.mid(z);
  for (let i = 0; i < 40; i++) {
    const k = rng() * W.reach[z].length | 0, c = W.reach[z][k], x = c % N, y = c / N | 0;
    if (taken(x, y) || Math.abs(x - cx) + Math.abs(y - cy) < 4) continue;
    const f = k / W.reach[z].length * .75 + rng() * .25, lv = Math.max(1, Math.round(lo * (hi / lo) ** f));
    return stand(ids[rng() * ids.length | 0], lv, x, y, rng);
  }
  return null;
}
if (typeof module !== 'undefined') module.exports = { hunted, HOUSES, DECOR, STATS, PLANS, ZONES, MON, BOSS, TALES, CHARMS, TREE, SKILLS, HEROES, QUESTS, PEOPLE, SPELLS, CANDLES, DRIPS, glow, takeDrip, TOWN, N, fmt, fresh, clean, slots, derive, monster, fight, odds, levelsFor, startRun, endRun, battle, forge, forgeCost, buy, price, itemPrice, buyItem, useItem, spend, brew, feed, learn, skillCost, fillBoard, claimJob, turnIn, questOf, questReady, makeWorld, spawn, placed, giveCharm, rand };
