{
const $ = id => document.getElementById(id), cv = $('cv'), ctx = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)');
const W = makeWorld(), { ground: world, top: treetops, water, lights: glowing } = paintWorld(W), STEP = 165, KEY = 'thirty-wicks';
let S = fresh(), H, ver = 0, mons = [], hero, B = null, talk = null, tab = 'status', camp = null, lair = null, hold = 0, shownLv = 1, T = 0, zoneNow = 0, dirty = false, cloud = null, saving = false;
try { S = clean(JSON.parse(localStorage.getItem(KEY))) || S; } catch { }

// ---- saving: this browser at once, the player's account soon after ----
function save() { dirty = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } }
async function push() {
  if (!cloud || !dirty || saving) return;
  saving = true; dirty = false;
  try { await cloud.set({ n: S.n, s: JSON.stringify(S) }); } catch { dirty = true; }
  saving = false;
}
async function connect() {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const doc = db.doc(`data/users/${id}/save`), snap = await doc.get();
    if (snap.metadata?.fromCache) return;
    // ponytail: the save with more play in it wins; two devices played at the same moment are not merged
    if (snap.exists) { const o = clean(JSON.parse(snap.data().s)); if (o && o.n > S.n) { while (B) await new Promise(r => setTimeout(r, 300)); if (o.n > S.n) { S = o; boot(); toast('Loaded your saved game'); } } }
    cloud = doc; dirty = true; push(); if (tab === 'more') panel();
  } catch (e) { console.warn('cloud save unavailable', e); }
}
setInterval(push, 8000); addEventListener('visibilitychange', push);

// ---- sound ----
let ac;
function beep(f, d = .07, type = 'square', v = .035, to = f) {
  if (!S.sv) return; v *= (S.sv / 70) ** 2;
  try { wake(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g).connect(ac.destination); o.start(); o.stop(t + d); } catch { }
}
let band;
function wake() { if (!ac) { ac = new AudioContext(); band = makeBand(ac); band.volume(loud()); } if (ac.state === 'suspended' && !document.hidden) ac.resume(); }
const loud = () => (S.mv / 100) ** 2; let lastVol = 45; // squared, so the slider feels even from end to end
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { try { wake(); } catch { } }, true); // browsers only allow sound after a press
addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
setInterval(() => { // the tune follows where you are, the drums follow the fight, and the sound dims with the flame
  if (!band || ac.state !== 'running' || !S.mv) return; const b = B ? B.M.boss && B.M : lair;
  band.play(camp ? 'camp' : b ? (b.id === 10 ? 'dark' : 'boss') : W.zone[W.at(hero.x, hero.y)]); band.mood(!!B && !B.end, S.run && !camp ? glow(S) : 0); band.run();
}, 90);
const tune = a => a.forEach((f, i) => setTimeout(() => beep(f, .14), i * 85));

function toast(t) { for (const o of [...$('toasts').children]) if (o.textContent === t) o.remove(); const d = document.createElement('div'); d.textContent = t; $('toasts').append(d); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => d.remove(), 4200); }

// ---- world ----
const closed = i => W.gate[i] && !open(W.gate[i]);
const thingAt = (x, y) => W.things.find(t => t.y === y && (t.x === x || (t.t === 'hearth' && t.x + 1 === x)));
const has = t => 'way npc hearth mark'.includes(t.t) ? true : !S.run?.got.includes(t.k) && !(t.t === 'charm' && Object.keys(CHARMS).some(c => CHARMS[c].from === 'c' + t.z && c in S.ch));
const STAND = new Map(W.things.filter(t => 'npc boss hearth mark'.includes(t.t)).flatMap(t => [[W.at(t.x, t.y), t], ...(t.t === 'mark' ? [1, 2, -N, 1 - N, 2 - N].map(d => [W.at(t.x, t.y) + d, t]) : []), ...(t.t === 'hearth' ? [[W.at(t.x + 1, t.y), t]] : [])]));
const standing = i => { const t = STAND.get(i); return t && has(t) ? t : null; }; // somebody or something you bump into instead of walking onto
const monAt = (x, y) => mons.find(m => m.x === x && m.y === y);
const taken = (x, y) => (hero && Math.abs(hero.x - x) + Math.abs(hero.y - y) < 4) || monAt(x, y) || thingAt(x, y);
const crowded = (x, y) => taken(x, y) || (hero && Math.abs(hero.x - x) + Math.abs(hero.y - y) < 9) || mons.some(m => Math.abs(m.x - x) + Math.abs(m.y - y) < 6);
const open = z => z === TOWN || S.open.includes(z);
function fill() { for (const z of S.open) { let c = mons.filter(m => m.z === z && !m.spot).length; while (c++ < (W.wild[z] ?? 15)) { const m = spawn(W, z, crowded); if (m) mons.push(m); } } for (const p of W.spots) if (S.open.includes(p.z) && !mons.some(m => m.spot === p) && !taken(p.x, p.y)) mons.push(placed(p)); }
const where = () => W.zone[W.at(hero.x, hero.y)], keep = () => { if (S.run) { const z = where(), b = W.box[z]; Object.assign(S.run, { z, x: hero.x - b.x, y: hero.y - b.y }); } }; // saved as a spot inside its own place
function place(x, y) { hero = { x, y, px: x, py: y, t: STEP, d: STEP, dir: 'd', step: 0, trail: Array.from({ length: 4 }, () => [x, y]) }; keep(); }
function goHome() { const [x, y] = W.mid(TOWN); place(x, y + 3); }
function change() { H = derive(S); ver++; save(); hud(); panel(); }
function boot() {
  mons = []; talk = null; showTalk(); fillBoard(S); const R = S.run, b = W.box[R?.z];
  if (b && open(R.z) && R.x >= 0 && R.y >= 0 && R.x < b.w && R.y < b.h && !W.solid[W.at(b.x + R.x, b.y + R.y)] && !W.gate[W.at(b.x + R.x, b.y + R.y)]) place(b.x + R.x, b.y + R.y); else goHome();
  lair = null; fill(); zoneNow = 0; shownLv = R ? R.lv : 1; camp = R ? null : camp || {}; H = derive(S); ver++;
  if (R && R.wick <= 0) { camp = endRun(S); goHome(); }
  hud(); panel(); drawCamp(); offer();
}
function begin() { camp = null; shownLv = S.run ? S.run.lv : 1; drawCamp(); zoneNow = 0; $('side').classList.remove('open'); hud(); cv.focus({ preventScroll: true }); if (!S.runs && !S.run) { toast(`Welcome to Hearthwick. ${matchMedia('(pointer:coarse)').matches ? 'Drag anywhere to walk, and walk' : 'Walk'} into people to talk to them.`); setTimeout(() => toast('Guildmaster Brand, up to the north-west, can tell you where to start.'), 3500); } offer(); }
function light() { startRun(S); keep(); shownLv = S.run.lv; toast(`${CANDLES[S.run.c].n} lit: ${S.run.wick} wicks. Every win burns one, and a loss burns three.`); tune([392, 523, 659]); change(); }
function offer() { // the wax has dripped: choose what it sets into
  if (!S.run?.pick.length || camp || B) return false; halt(); tune([523, 784]);
  say(null, 'The wax drips', 'It is still warm. What should it set into? It lasts until this candle is out.', S.run.pick.map(id => ['drip-' + id, `<b>${DRIPS[id].n}</b>${S.run.drip[id] ? ` <span class="dim">have ${S.run.drip[id]}</span>` : ''}<br><span class="dim">${DRIPS[id].d}</span>`]), true); return true;
}
function finish() { lair = null; camp = endRun(S); goHome(); talk = null; showTalk(); drawCamp(); change(); tune([523, 392, 330, 262]); }

const clear = (x, y) => { const i = W.at(x, y); return !W.solid[i] && !standing(i) && !closed(i) && !monAt(x, y); };
function step(dx, dy) {
  if (dx && dy) { const a = clear(hero.x + dx, hero.y), b = clear(hero.x, hero.y + dy); if (!a || !b || W.solid[W.at(hero.x + dx, hero.y + dy)]) return a || !b ? step(dx, 0) : step(0, dy); } // never cut a corner: slide along whichever way is open
  const x = hero.x + dx, y = hero.y + dy, i = W.at(x, y); hero.dir = dx < 0 ? 'l' : dx > 0 ? 'r' : dy < 0 ? 'u' : 'd';
  const m = monAt(x, y); if (m) return engage(m);
  if (closed(i)) { halt(); return toast(`This road is for ${RANKS[W.gate[i]]} rank and above. Beat ${BOSS[W.gate[i]].n} in ${ZONES[W.gate[i] - 1].n} to earn it.`); }
  const p = standing(i); if (p) { if (p.t === 'boss') return engage(bossAt(p.id)); halt(); return speak(p); }
  if (W.solid[i]) return;
  hero.px = hero.x; hero.py = hero.y; hero.x = x; hero.y = y; hero.t = Math.min(40, Math.max(0, hero.t - hero.d)); hero.d = dx && dy ? STEP * 1.414 : STEP; hero.step++; hero.trail = [[x, y], ...hero.trail.slice(0, 3)];
  if (W.gate[i]) { trip = { g: W.gates.find(g => x >= g.x && y >= g.y && x < g.x + g.w && y < g.y + g.h), t: 0 }; beep(220, .25, 'sine', .03, 330); }
  else keep();
  if (tab in SHOPS) { tab = 'status'; $('side').classList.remove('open'); panel(); drawTabs(); }
  const t = thingAt(x, y); if (t && has(t)) pick(t);
}
let trip = null; // walking out of one place and into the next: fade out, move, fade in
function travel(dt) {
  const was = trip.t; trip.t += dt; if (was < 220 && trip.t >= 220) { const [x, y] = W.twin(trip.g).in, d = hero.dir, k = [...keys]; place(x, y); hero.dir = d; mons = mons.filter(m => m.x !== x || m.y !== y); if (!S.run && where() !== TOWN) light(); save(); for (const a of k) keys.add(a); }
  if (trip.t > 480) trip = null;
}
function pick(t) {
  const [lo, hi] = ZONES[t.z].lv, R = S.run;
  if (t.t === 'way') { if (S.way.includes(t.z)) return; S.way.push(t.z); toast(`Waystone lit. You can travel to ${ZONES[t.z].n} from the map.`); }
  else {
    R.got.push(t.k);
    if (t.t === 'wax') { R.wick++; R.max = Math.max(R.max, R.wick); toast('A lump of wax: one more wick'); }
    else if (t.t === 'charm') { const c = giveCharm(S, 'c' + t.z); if (c) toast(`New charm: ${CHARMS[c].n}. ${CHARMS[c].d(charmVal(c, 0))}`); }
    else { const g = Math.ceil(5 * Math.sqrt(lo * hi) ** .85 * (1 + H.m.gold)), sh = t.z * 5; S.gold += g; S.sh += sh; toast(`Chest: ${fmt(g)} gold, ${sh} shards`); }
  }
  S.n++; tune([659, 880]); change();
}

// ---- fights ----
function engage(M) {
  if (B || camp || !S.run || offer()) return; hero.px = hero.x; hero.py = hero.y;
  const lv = S.run.lv, was = glow(S), sure = (M.o ?? 0) >= .95, r = battle(S, M); save(); push();
  $('toasts').textContent = '';
  B = { r, M, lv, was, i: 0, t: 0, h: r.H.hp, e: r.M.hp, fl: [], lh: 0, le: 0, sh: 0, end: 0, bg: null, gap: Math.min(210, 3600 / r.log.length) };
  if (S.sp === 8 && r.win && sure && !M.boss) { hold = T + 260; beep(520, .08, 'square', .03, 900); toast(`${M.n}: +${fmt(r.up)} levels, ${fmt(r.gold)} gold`); return leave(); } // quick mode skips fights you were sure to win
  $('spd').hidden = false; $('both').hidden = true; $('foe').hidden = true; $('spb').textContent = SPEED(S.sp); beep(180, .2, 'sawtooth', .03, 520);
}
const SPEED = v => v === 8 ? 'Quick' : v + 'x';
function strike(ev, quiet) {
  B.h = ev.h; B.e = ev.e; if (quiet) return;
  if (ev.miss) { B.fl.push({ x: [-34, 0, 34][B.fl.length % 3], y: 0, t: 0, s: 'Miss', me: ev.who !== 1, miss: 1 }); ev.who === 1 ? B.le = 1 : B.lh = 1; return beep(240, .05, 'sine', .03, 180); }
  if (ev.el) B.fx = { el: ev.el, t: 0, me: ev.who !== 1 };
  const me = ev.who !== 1; me ? (B.fe = 1, ev.el ? 0 : B.lh = 1) : (B.fh = 1, ev.el ? 0 : B.le = 1); if (ev.crit) B.sh = 1;
  B.fl.push({ x: [-34, 0, 34][B.fl.length % 3], y: 0, t: 0, s: fmt(Math.max(1, ev.dmg)), c: ev.crit, me });
  beep(me ? (ev.crit ? 620 : 380) : 150, .06, me ? 'square' : 'sawtooth', .025, me ? 200 : 80);
}
function conclude() {
  if (B.end) return; while (B.i < B.r.log.length) strike(B.r.log[B.i++], true);
  B.end = 1; B.t = 0; hud(); B.r.win ? tune(B.r.drops.length ? [523, 659, 784, 1047] : [523, 784]) : tune([220, 165]);
}
function leave() {
  const { r, M, was } = B; B = null; $('spd').hidden = true;
  mons = mons.filter(m => m !== M); r.drops.forEach(toast);
  if (r.rank) tune([523, 659, 784, 1047, 1319]); if (r.win && S.run.free > 0 && !S.plan) toast(`${fmt(S.run.free)} stat points to spend under Status`);
  if (M.id === 10 && r.win) toast(S.won > 1 ? 'The Long Dark falls again.' : 'Dawn breaks. You beat the Long Dark! Keep going for a higher record.');
  if (r.win && !M.boss) setTimeout(fill, 2500); fill(); change();
  if (S.run && S.run.wick <= 0) return finish();
  const now = glow(S), D = DARK[now]; if (now > was) toast(`The flame is ${now > 1 ? 'guttering' : 'burning low'}. Monsters are ${Math.round(D.foe * 100)}% stronger and give ${Math.round(D.xp * 100)}% more levels.`);
  offer();
}

// ---- drawing ----
let vw = 0, vh = 0, dpr = 1;
function size() { dpr = Math.min(2, devicePixelRatio || 1); vw = cv.width = Math.max(1, cv.clientWidth * dpr | 0); vh = cv.height = Math.max(1, cv.clientHeight * dpr | 0); if (B) B.bg = null; }
const ro = new ResizeObserver(size); ro.observe(cv);
const riskCol = o => o >= .85 ? '#b6f7a4' : o >= .4 ? '#ffe27a' : '#ff8a7d';
function text(s, x, y, px, col, al = 'center', max) { ctx.font = `${Math.round(px)}px DotGothic16,monospace`; ctx.textAlign = al; ctx.lineJoin = 'round'; ctx.lineWidth = px / 4.5; ctx.strokeStyle = K; ctx.strokeText(s, x, y, max); ctx.fillStyle = col; ctx.fillText(s, x, y, max); }
let tap = null; const keys = new Set(), DIR = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] };
let stick = null; // a thumb on the screen: where it went down, and the way it is pulling
const halt = () => { keys.clear(); tap = stick = null; };
function heading() { let x = 0, y = 0; const k = keys.size ? [...keys] : tap ? [tap] : null; if (!k) return stick ? [stick.dx, stick.dy] : [0, 0]; for (const [a, b] of k.map(k => DIR[k])) a ? x = a : y = b; return [x, y]; } // of two opposite keys the later one wins
let amb = null, cam = { x: 0, y: 0, s: 3 };
function drawWorld(dt) {
  const s = cam.s = Math.max(1, Math.round(Math.min(vw, vh * 1.1) / 270)), t16 = 16 * s, e = Math.min(1, hero.t / hero.d), hx = hero.px + (hero.x - hero.px) * e, hy = hero.py + (hero.y - hero.py) * e;
  const z0 = where(), b0 = W.box[z0], cl = (v, see, lo, size) => Math.round(size < see ? lo + (size - see) / 2 : Math.max(lo, Math.min(lo + size - see, v))); // stay inside the place, or centre it when it is smaller than the screen
  cam.x = cl(Math.round(hx * 16) + 8 - vw / s / 2, vw / s, b0.x * 16, b0.w * 16); cam.y = cl(Math.round(hy * 16) + 4 - vh / s / 2, vh / s, b0.y * 16, b0.h * 16);
  const cw = Math.ceil(vw / s), ch = Math.ceil(vh / s), x0 = Math.max(cam.x, b0.x * 16), y0 = Math.max(cam.y, b0.y * 16), w0 = Math.min(cam.x + cw, (b0.x + b0.w) * 16) - x0, h0 = Math.min(cam.y + ch, (b0.y + b0.h) * 16) - y0, layer = c => ctx.drawImage(c, x0, y0, w0, h0, x0, y0, w0, h0);
  ctx.imageSmoothingEnabled = false; ctx.setTransform(s, 0, 0, s, -cam.x * s, -cam.y * s); ctx.fillStyle = '#141030'; ctx.fillRect(cam.x, cam.y, cw, ch); layer(world);
  for (let y = cam.y >> 4; y <= cam.y + ch >> 4; y++) for (let x = cam.x >> 4; x <= cam.x + cw >> 4; x++) if (W.zone[W.at(x, y)] === z0 && water[W.at(x, y)]) { // ripples
    const q = (Math.floor(T / 420) + x * 3 + y * 5) % 8; ctx.fillStyle = '#ffffff70'; if (q < 4) { ctx.fillRect(x * 16 + 3 + q, y * 16 + 5 + (x + y) % 5, 5 - q % 2, 1); ctx.fillRect(x * 16 + 5 + q, y * 16 + 6 + (x + y) % 5, 3, 1); } }
  const on = (x, y) => x >= b0.x && y >= b0.y && x < b0.x + b0.w && y < b0.y + b0.h && x * 16 > cam.x - 40 && x * 16 < cam.x + cw + 40 && y * 16 > cam.y - 40 && y * 16 < cam.y + ch + 70, list = [], labels = [], marks = [];
  const beast = (id, k, x, y, b = 0, hop = 0) => { const c = monSpr(id, k, b), X = Math.round(x - c.width / 2), Y = y - c.height - hop, put = i => { if (hero.x * 16 + 8 < x - 4) { ctx.save(); ctx.translate(X * 2 + c.width, 0); ctx.scale(-1, 1); ctx.drawImage(i, X, Y); ctx.restore(); } else ctx.drawImage(i, X, Y); }; put(c); marks.push(() => put(c.glow)); return c; }; // they look your way, and their lights show in the dark
  const shadow = (x, y, w) => { ctx.fillStyle = '#10082860'; ctx.fillRect(x + 8 - w, y + 13, w * 2, 2); ctx.fillRect(x + 9 - w, y + 12, w * 2 - 2, 4); };
  const big = (id, x, y) => { ctx.fillStyle = '#10082870'; ctx.fillRect(x - 21, y - 5, 42, 6); for (let i = 0; i < 9; i++) { const u = (T / 1400 + i / 9) % 1; ctx.fillStyle = u < .5 ? '#ff7a6c' : '#a03870'; ctx.fillRect(Math.round(x - 24 + (i * 17) % 48), Math.round(y - u * 46), 2, 2); } const c = beast(id, 1, x, y, Math.floor(T / 460) % 2); if (Math.hypot(x / 16 - hero.x, y / 16 - hero.y) > 5) labels.push([x, y - c.height + c.top - 3, `${BOSS[id].n}, Lv ${fmt(BOSS[id].lv)}`, '#ffd23f']); };
  for (const t of W.things) if (on(t.x, t.y) && has(t)) list.push([t.y, () => {
    const x = t.x * 16, y = t.y * 16;
    if (t.t === 'boss') big(t.id, x + 8, y + 16); else if (t.t === 'hearth') { hearthArt(ctx, x, y, T);
      S.stubs.forEach((lv, i) => { const h = 3 + Math.round(Math.log10(Math.max(1, lv)) * 1.3), X = x + (i % 2 ? 38 + (i >> 1) * 7 : -10 - (i >> 1) * 7), Y = y + 13 - (i >> 1) % 2 * 4; ctx.fillStyle = K; ctx.fillRect(X - 1, Y - h - 1, 6, h + 2); ctx.fillStyle = '#e8d4a8'; ctx.fillRect(X, Y - h, 4, h); ctx.fillStyle = '#b08c60'; ctx.fillRect(X + 3, Y - h, 1, h); if (i === S.stubs.length - 1) { ctx.fillStyle = '#ffb040'; ctx.fillRect(X + 1, Y - h - 4 - Math.floor(T / 160) % 2, 2, 3); } }); } // a stub for every run you have finished, taller for a higher level
    else if (t.t === 'npc') { // people turn to face you, and wear a mark when they have something for you
      const dx = hero.x - t.x, dy = hero.y - t.y, near = Math.abs(dx) + Math.abs(dy) < 4, dir = !near ? 'd' : Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'l' : 'r') : dy < 0 ? 'u' : 'd'; shadow(x, y, 7);
      ctx.drawImage(npcSpr(t.k, dir), x, y - 14); const m = mark(t.k);
      if (m) marks.push(() => { const X = x + 5, Y = y - 25 + Math.round(Math.sin(T / 200) * 1.5), R = m === '!' ? [[2, 0, 3, 6], [2, 8, 3, 2]] : [[1, 0, 5, 2], [0, 1, 2, 2], [5, 1, 2, 3], [3, 4, 2, 2], [3, 8, 2, 2]]; for (const [o, c] of [[1, K], [0, m === '!' ? '#ffe04a' : '#8ef0a0']]) { ctx.fillStyle = c; for (const [a, b, w, h] of R) ctx.fillRect(X + a - o, Y + b - o, w + o * 2, h + o * 2); } });
      else if (near) labels.push([x + 8, y - 13, PEOPLE[t.k].n, '#fff']);
    } else if (t.t === 'mark') { if (Math.abs(hero.x - t.x - 1) < 4 && Math.abs(hero.y - t.y) < 4) labels.push([x + 24, y - 38, t.n, '#f0dcae']); } else thingArt(ctx, t.t, x, y, S.way.includes(t.z), T);
  }, t.x, t.y]);
  for (const g of W.gates) if (on(g.x, g.y)) { const X = g.x * 16, Y = g.y * 16, hor = g.h > g.w, len = (hor ? g.h : g.w) * 16, lock = !open(g.to);
    if (Math.hypot(hero.x - g.x, hero.y - g.y) < 7) labels.push([X + g.w * 8 + (hor ? (g.x < b0.x + b0.w / 2 ? 46 : -46) : 0), Y + (g.y < b0.y + 3 ? g.h * 16 + 18 : -13), lock ? `${RANKS[g.to]} rank` : `To ${ZONES[g.to].n}`, lock ? '#ffd23f' : '#fff']);
    if (lock) list.push([g.y + g.h - 1, () => { // a barrier until your rank is high enough
      const bar = (x, y, w, h, c) => { ctx.fillStyle = K; ctx.fillRect(x - 1, y - 1, w + 2, h + 2); ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, col = j => j % 2 ? '#f8f0e0' : '#d84858';
      if (hor) { const x = X + g.w * 8 - 3; for (const j of [0, len - 5]) bar(x, Y + j - 8, 5, 14, '#9c6c40'); for (let j = 0; j < (len - 4) / 7 - 0.1 | 0; j++) bar(x + 1, Y + j * 7 - 2, 3, 6, col(j)); }
      else { const y = Y + g.h * 8 - 4; for (const j of [1, len - 6]) bar(X + j, y - 4, 5, 18, '#9c6c40'); for (const v of [0, 7]) for (let j = 0; j < (len - 8) / 6 | 0; j++) bar(X + 5 + j * 6, y + v, 5, 3, col(j)); }
    }]); }
  let budget = 3;
  for (const m of mons) {
    m.t += dt;
    if (!on(m.x, m.y)) continue;
    if (!B && !camp && m.t > (m.w || 900)) {
      m.t = 0; m.w = 900 + Math.random() * 1800; m.px = m.x; m.py = m.y;
      const [a, b] = [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]][Math.random() * 5 | 0], x = m.x + a, y = m.y + b, i = W.at(x, y);
      if (Math.abs(m.x - hero.x) + Math.abs(m.y - hero.y) > 2 && !W.solid[i] && W.zone[i] === m.z && !W.gate[i] && !thingAt(x, y) && !monAt(x, y) && !(hero.x === x && hero.y === y)) { m.x = x; m.y = y; }
    }
    if (S.run && m.ver !== ver && budget-- > 0) { m.o = odds(H, m, 16); m.ver = ver; }
    const e = Math.min(1, m.t / 480), moving = e < 1 && (m.px !== m.x || m.py !== m.y), x = Math.round((m.px + (m.x - m.px) * e) * 16), y = Math.round((m.py + (m.y - m.py) * e) * 16);
    list.push([y / 16, () => { // monsters hop when they move and breathe when they do not
      const hop = moving ? Math.round(Math.abs(Math.sin(e * 6.283)) * 4) : 0; shadow(x, y, 8 - (hop >> 1)); const c = beast(m.id, .75, x + 8, y + 15, Math.floor(T / (moving ? 120 : 400) + m.x) % 2, hop);
      if (m.elite) { ctx.fillStyle = '#ffe88a'; for (let i = 0; i < 5; i++) { const a = T / 400 + i * 1.257; ctx.fillRect(x + 7 + Math.round(Math.cos(a) * 17), y + Math.round(Math.sin(a) * 11), 2, 2); } }
      labels.push([x + 8, y + 11 - c.height + c.top, fmt(m.lv), S.run ? riskCol(m.o ?? .5) : '#fff']);
      if (hunted(S, m)) marks.push(() => { const Y = Math.round(y + 11 - c.height + c.top - 17 * dpr / s - 9 + Math.sin(T / 200) * 1.5); for (const [o, q] of [[1, K], [0, '#ffe04a']]) { ctx.fillStyle = q; for (const [a, b, w, h] of [[2, 0, 3, 3], [0, 3, 7, 1], [1, 4, 5, 1], [2, 5, 3, 1], [3, 6, 1, 1]]) ctx.fillRect(x + 4.5 + a - o | 0, Y + b - o, w + o * 2, h + o * 2); } }); // a yellow arrow: somebody asked you to beat this one
    }, m.x, m.y]);
  }
  const walking = hero.t < hero.d && (hero.px !== hero.x || hero.py !== hero.y), frame = walking ? (e < .55 ? (hero.step % 2 ? 1 : 3) : 0) : 0;
  S.team.forEach((id, i) => { const [ax, ay] = hero.trail[i + 1], [bx, by] = hero.trail[Math.min(3, i + 2)], from = walking ? [bx, by] : [ax, ay], x = Math.round((from[0] + (ax - from[0]) * e) * 16), y = Math.round((from[1] + (ay - from[1]) * e) * 16); if (!walking && ax === hero.x && ay === hero.y) return; // the party trails behind
    list.push([y / 16 - .01 * (i + 1), () => { const hop = walking ? Math.round(Math.abs(Math.sin(e * 3.14)) * 3) : 0; shadow(x, y, 7); beast(id, .6, x + 8, y + 14, Math.floor(T / 380 + i) % 2, hop); }]); });
  list.push([hy + .01, () => { const x = Math.round(hx * 16), y = Math.round(hy * 16); shadow(x, y, 7); ctx.drawImage(heroSpr(S.hero, hero.dir, frame), x, y - 14); }, hero.x, hero.y]);
  list.sort((a, b) => a[0] - b[0]).forEach(l => l[1]());
  layer(treetops);
  { const a = labels.length, b = marks.length; ctx.globalAlpha = .5; for (const [, f, x, y] of list) if (x && [1, 2].some(j => [-1, 0, 1].some(i => W.solid[W.at(x + i, y + j)] && !water[W.at(x + i, y + j)]))) f(); ctx.globalAlpha = 1; labels.length = a; marks.length = b; } // whoever is behind leaves or a roof shows through
  // ---- night, pushed back by whatever is burning ----
  const f = S.run ? Math.min(1, S.run.wick / S.run.max) : 1, z = z0, rk = topZone(S), want = rgb(z === TOWN ? (S.won ? '#ffdcc0' : mix('#38305e', '#7c6080', (rk - 1) / 8)) : NIGHT[z]).map(v => v * (.62 + .24 * f));
  amb = amb ? amb.map((v, i) => v + (want[i] - v) * Math.min(1, dt / 500)) : want;
  const fl = calm.matches ? 1 : .93 + .07 * Math.sin(T / 90) * Math.sin(T / 37), L = [[hx * 16 + 8, hy * 16 - 2, (S.run?.both ? 76 : 56) + Math.round(f * 5) * 18, '#ffc488', .85 * fl], [hx * 16 + 8, hy * 16 - 8, 24, '#ffe8c0', .7 * fl]];
  for (const t of W.things) if (on(t.x, t.y) && has(t)) { const x = t.x * 16 + 8, y = t.y * 16;
    if (t.t === 'hearth') L.push([x + 8, y - 44, 180, '#ffa860', .7 * fl], [x + 8, y - 44, 60, '#ffe0a0', .8 * fl]); else if (t.t === 'mark') L.push([x + 16, y - 10, 46, ['', '#e8c890', '#90b0e0', '#ffb070', '#90ffb0', '#ffc880', '#a8d0ff', '#fff0b0', '#b0b8f0', '#ffb080'][t.z], .75]); else if (t.t === 'npc') L.push([x, y, 34, '#ffc890', .75]); else if (t.t === 'boss') L.push([x, y - 8, 62, '#ff7a68', .4 + .15 * Math.sin(T / 300)], [x, y - 10, 44, '#e8d8e0', .6]);
    else if (t.t === 'way') { if (S.way.includes(t.z)) L.push([x, y - 6, 70, '#ff9cb0', .8]); } else L.push([x, y + 2, t.t === 'wax' ? 40 : 26, t.t === 'charm' ? '#ff78b8' : '#ffd080', .8]); }
  for (const m of mons) if (on(m.x, m.y)) L.push([m.x * 16 + 8, m.y * 16, m.elite ? 40 : 26, m.elite ? '#ffe070' : '#a89cc0', m.elite ? .8 : .55]);
  // the town lights up as your rank rises
  let lamp = 0; for (const t of W.built) if (t.k === 'lamp' && (t.z !== TOWN || lamp++ < rk) && on(t.x, t.y)) L.push([t.x * 16 + 8, t.y * 16 - 18, 64, '#ffb868', .7 * fl]);
  for (const t of W.built) if (t.t === 'house' && on(t.x + 2, t.y) && (Object.keys(HOUSES).indexOf(t.k) < rk || S.won)) for (const d of [17, 62]) L.push([t.x * 16 + d, t.y * 16 - 14, 30, '#ffc868', .8]);
  for (const [x, y, z] of glowing) if (z === z0 && x > cam.x - 40 && x < cam.x + cw + 40 && y > cam.y - 40 && y < cam.y + ch + 40) L.push([x, y, 34, z === 9 ? '#ff9c50' : '#58d0e8', z === 9 ? .6 + .15 * Math.sin(T / 110 + x) : .5]);
  shine(ctx, cam.x, cam.y, cw, ch, amb, L);
  marks.forEach(f => f()); // quest marks stay bright in the dark
  const drift = { 1: ['#e8ff90', .004, -.003, 1], 4: ['#a0ffb0', .003, -.004, 1], 10: ['#ffe890', .003, -.004, 1], 6: ['#e8f0ff', .012, .03], 9: ['#ff9050', .006, -.026], 3: ['#e8b880', .03, .004], 5: ['#f0d090', .045, .006], 2: ['#b8d8ff', .01, -.002, 1], 7: ['#d8a0ff', .004, -.008, 1], 8: ['#a0a8e0', .02, .004] }[z]; // fireflies, snow, embers and dust
  if (drift && !calm.matches) for (let i = 0; i < 26; i++) { const [c, vx, vy, blink] = drift, wrap = (v, n) => (v % n + n) % n, X = wrap(i * 97.3 + T * vx * (1 + i % 3 * .4) + Math.sin(T / 900 + i) * 9 - cam.x, cw), Y = wrap(i * 61.7 + T * vy * (1 + i % 4 * .3) + Math.cos(T / 1100 + i * 2) * 7 - cam.y, ch), q = blink ? Math.sin(T / 500 + i * 1.7) : .3 + i % 3 * .2; if (q <= 0) continue; ctx.globalAlpha = q; ctx.fillStyle = c; ctx.fillRect(Math.round(cam.x + X), Math.round(cam.y + Y), i % 5 ? 1 : 2, i % 5 ? 1 : 2); }
  ctx.globalAlpha = 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (trip) { ctx.globalAlpha = trip.t < 220 ? trip.t / 220 : Math.max(0, 1 - (trip.t - 220) / 260); ctx.fillStyle = '#0a0722'; ctx.fillRect(0, 0, vw, vh); ctx.globalAlpha = 1; }
  else if (!camp) for (const [x, y, t, c, q] of labels) text(t, (x - cam.x) * s, (y - cam.y) * s, (q || 17) * dpr, c);
  if (stick) for (const [x, y, r, c] of [[stick.x, stick.y, 44, '#fbf3e230'], [stick.x + stick.dx * 24, stick.y + stick.dy * 24, 20, '#ffd062a0']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x * dpr, y * dpr, r * dpr, 0, 7); ctx.fill(); }
}
function win(x, y, w, h) { // the classic blue window
  const g = ctx.createLinearGradient(0, y, 0, y + h), u = dpr; g.addColorStop(0, '#3a2c58'); g.addColorStop(1, '#140e2a');
  const box = (d, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.roundRect(x + d * u, y + d * u, w - 2 * d * u, h - 2 * d * u, (8 - d) * u); ctx.fill(); };
  box(0, INK); box(1, '#a87c4c'); box(2, '#f0dcae'); box(4, '#6c4c50'); box(5, g);
}
function drawFight(dt) {
  const { r, M } = B, s = Math.max(1, Math.round(Math.min(vw / 185, vh / 190))), w = Math.ceil(vw / s), h = Math.ceil(vh / s), sp = Math.min(4, S.sp);
  if (!B.bg) B.bg = paintArena(M.z, w, h);
  B.t += dt * sp;
  if (!B.end) { while (B.i < r.log.length && B.t > B.gap + (B.i ? 0 : 450)) { B.t -= B.gap; strike(r.log[B.i++]); } if (B.i >= r.log.length && B.t > B.gap * 2) conclude(); }
  const dec = k => B[k] = Math.max(0, (B[k] || 0) - dt * sp / 200), lh = dec('lh'), le = dec('le'), fe = dec('fe'), fh = dec('fh'), sh = calm.matches ? 0 : dec('sh') * 3 * s, lost = B.end && !r.win, won = B.end && r.win;
  ctx.imageSmoothingEnabled = false; ctx.setTransform(s, 0, 0, s, Math.random() * sh, Math.random() * sh); ctx.drawImage(B.bg, 0, 0);
  const gy = Math.round(h * .66), hx = Math.round(w * .74 - Math.sin(lh * 3.14) * w * .24), ex = Math.round(w * .31 + Math.sin(le * 3.14) * w * .16), img = monSpr(M.id, 2, B.end || calm.matches ? 0 : Math.floor(T / 380) % 2), iw = img.width;
  const shade = (x, y, q) => { ctx.fillStyle = '#10082860'; ctx.beginPath(); ctx.ellipse(x, y, q, q * .28, 0, 0, 7); ctx.fill(); };
  if (!won || B.t < 600) shade(ex, gy, iw * .4); ctx.save(); ctx.translate(ex, gy); if (won) ctx.globalAlpha = Math.max(0, 1 - B.t / 600);
  ctx.drawImage(fe > .55 || (won && Math.floor(B.t / 70) % 2) ? white(img) : img, -iw >> 1, -img.height); ctx.restore();
  S.team.forEach((id, i) => { const p = monSpr(id, .6, Math.floor(T / 380 + i) % 2), x = Math.round(w * .74 + [21, 28, 14][i]), y = gy + [-13, 5, 18][i], b = won ? Math.abs(Math.sin(T / 130 + i)) * 5 | 0 : 0; shade(x, y, 8); ctx.save(); ctx.translate(x, 0); ctx.scale(-1, 1); ctx.drawImage(p, -p.width >> 1, y - p.height - b); ctx.restore(); });
  shade(hx, gy, 8);
  if (lost) { ctx.save(); ctx.translate(hx, gy); ctx.rotate(-1.571); ctx.drawImage(heroSpr(S.hero, 'l', 0), 0, -16); ctx.restore(); }
  else {
    const hop = won ? Math.round(Math.abs(Math.sin(T / 140)) * 6) : 0, f = lh > 0 ? (Math.floor(T / 60) % 2 ? 1 : 3) : won && hop > 2 ? 1 : 0, pose = heroSpr(S.hero, won ? 'd' : 'l', f), y = gy - 29 - hop;
    ctx.drawImage(fh > .55 ? white(pose) : pose, hx - 8, y);
    const a = won ? -1.57 : lh > .5 ? -1.2 - (1 - lh) * 2.6 : lh > 0 ? 2.6 : 3.7, px = hx + (won ? 7 : -3), py = y + (won ? 15 : 20); // the blade
    for (const [c, q] of [[INK, 3], ['#dfe8ff', 1]]) { ctx.fillStyle = c; for (let i = 2; i < 15; i++) ctx.fillRect(Math.round(px + Math.cos(a) * i) - (q >> 1), Math.round(py + Math.sin(a) * i) - (q >> 1), q, q); } ctx.fillStyle = '#e0b040'; ctx.fillRect(Math.round(px + Math.cos(a) * 3) - 1, Math.round(py + Math.sin(a) * 3) - 1, 3, 3);
  }
  if (fe > .15 && !B.end && !(B.fx?.me && B.fx.t < 420)) { const t = 1 - fe, q = iw * .55; for (let i = 0; i < 22; i++) { const u = i / 22; if (u > t * 1.7 || u < t * 1.7 - .8) continue; const X = ex + q * (.8 - 1.6 * u) + Math.sin(u * 3.14) * 6, Y = gy - img.height * .95 + img.height * .9 * u, z = Math.round(Math.sin(u * 3.14) * 3) + 1; ctx.fillStyle = '#9ad8ff'; ctx.fillRect(Math.round(X), Math.round(Y), z + 2, 2); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(X), Math.round(Y), z, 2); } }
  if (B.fx && (B.fx.t += dt * sp) < 420) { // spell burst
    const u = B.fx.t / 420, [cx, cy, q] = B.fx.me ? [ex, gy - img.height * .45, iw * .5] : [hx, gy - 14, 14], C = ELEM[B.fx.el][1];
    for (let i = 0; i < 26; i++) { const a = i * 2.4 + u * 3, d = q * (.25 + u) * (.5 + (i % 5) / 8), X = Math.round(cx + Math.cos(a) * d), Y = Math.round(cy + Math.sin(a) * d * .8 - u * 10), z = Math.max(1, Math.round((1 - u) * (3 + i % 4))); ctx.fillStyle = i % 3 ? C : '#fff'; ctx.fillRect(X - (z >> 1), Y - (z >> 1), z, z); }
  }
  { const fl = calm.matches ? 1 : .94 + .06 * Math.sin(T / 80), X = [[hx, gy - 26, 120, '#ffcc90', fl], [ex, gy - img.height * .45 | 0, 110, M.boss ? '#e08888' : '#a898d8', .8]]; if (B.fx && B.fx.t < 420) X.push([B.fx.me ? ex : hx, gy - 24, 90, ELEM[B.fx.el][1], 1 - B.fx.t / 420]); if (won) X.push([hx, gy - 26, 180, '#ffd8a0', .5]); shine(ctx, 0, 0, w, h, rgb(NIGHT[M.z] || '#4a5494').map(v => v * 1.25), X); if (!won) ctx.drawImage(img.glow, ex - (iw >> 1), gy - img.height); }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const f of B.fl = B.fl.filter(f => (f.t += dt * sp) < 850)) { const u = Math.min(1, f.t / 420), jump = Math.abs(Math.sin(u * 4.71)) * (1 - u * .7) * 30 * dpr; ctx.globalAlpha = Math.min(1, (850 - f.t) / 200); text(f.s, (f.me ? ex : hx) * s + f.x * dpr, (gy - (f.me ? 8 : 30)) * s - jump, (f.c ? 36 : f.miss ? 20 : 25) * dpr, f.miss ? '#c8d0f0' : f.me ? (f.c ? '#ffe04a' : '#fff') : '#ffa8a0'); ctx.globalAlpha = 1; }
  const x0 = 66 * dpr, tw = Math.min(vw - x0 - 10 * dpr, 760 * dpr), wy = vh - 106 * dpr, wh = 96 * dpr, a = tw * .47;
  const side = (x, W, name, v, max, col) => { win(x, wy, W, wh); const p = 14 * dpr, bw = W - 2 * p; text(name, x + p, wy + 30 * dpr, 17 * dpr, '#fff', 'left', bw); text(`${fmt(v)} / ${fmt(max)}`, x + W - p, wy + 56 * dpr, 17 * dpr, v < max * .25 ? '#ffe04a' : '#fff', 'right', bw); ctx.fillStyle = INK; ctx.fillRect(x + p, wy + 67 * dpr, bw, 11 * dpr); ctx.fillStyle = '#fff'; ctx.fillRect(x + p + dpr, wy + 68 * dpr, bw - 2 * dpr, 9 * dpr); ctx.fillStyle = '#28204c'; ctx.fillRect(x + p + 2 * dpr, wy + 69 * dpr, bw - 4 * dpr, 7 * dpr); ctx.fillStyle = col; ctx.fillRect(x + p + 2 * dpr, wy + 69 * dpr, (bw - 4 * dpr) * Math.max(0, v / max), 7 * dpr); };
  side(x0, a - 4 * dpr, `${M.elite ? 'Golden ' : ''}${M.n} Lv ${fmt(M.lv)}`, B.e, r.M.hp, '#f06858'); side(x0 + a, tw - a, `${HEROES[S.hero].n} Lv ${fmt(B.lv)}`, B.h, r.H.hp, '#58d078');
  if (B.end) {
    const W = Math.min(vw - 24 * dpr, 440 * dpr), y = 112 * dpr; win((vw - W) / 2, y, W, 88 * dpr);
    text(r.win ? `Gained ${fmt(r.up)} levels!` : `${HEROES[S.hero].n} was beaten...`, vw / 2, y + 40 * dpr, 27 * dpr, r.win ? '#ffe04a' : '#ffa8a0', 'center', W - 30 * dpr); text(r.win ? `${fmt(r.gold)} gold, ${r.sh} shards${r.mat ? ', ' + r.mat : ''}` : `${r.burn} wick${r.burn > 1 ? 's' : ''} burned`, vw / 2, y + 68 * dpr, 17 * dpr, '#fff', 'center', W - 30 * dpr);
    if (B.t > (r.drops.length || !r.win ? 2000 : 1500)) leave();
  }
}
function tick(t) {
  const dt = Math.min(60, t - T); T = t;
  if (B) drawFight(dt); else {
    hero.t += dt; if (trip) travel(dt);
    if (hero.t >= hero.d && !camp && !talk && !trip && T > hold) { const [x, y] = heading(); tap = null; if (x || y) step(x, y); }
    if (!B) drawWorld(dt);
    const z = W.zone[W.at(hero.x, hero.y)]; if (!camp && z !== zoneNow) { zoneNow = z; toast(`${ZONES[z].n}, ${z === TOWN ? 'your home town' : `levels ${fmt(ZONES[z].lv[0])} to ${fmt(ZONES[z].lv[1])}`}`); if (tab === 'map') panel(); }
    foe();
  }
  const lv = S.run && !B ? S.run.lv : B ? (B.end && B.r.win ? S.run.lv : B.lv) : shownLv;
  if (shownLv !== lv) { shownLv = Math.abs(lv - shownLv) < 1 ? lv : shownLv + (lv - shownLv) * .16 + Math.sign(lv - shownLv) * .5; if (Math.abs(lv - shownLv) < 1.1) shownLv = lv; $('lv').textContent = 'Lv ' + fmt(shownLv); }
  requestAnimationFrame(tick);
}
let foeKey = '';
function foe() {
  let m = null;
  if (!camp && S.run) {
    const c = mons.filter(m => Math.abs(m.x - hero.x) + Math.abs(m.y - hero.y) < 4);
    m = c.sort((a, b) => Math.hypot(a.x - hero.x, a.y - hero.y) - Math.hypot(b.x - hero.x, b.y - hero.y))[0];
    const l = W.things.find(t => t.t === 'boss' && has(t) && Math.hypot(t.x - hero.x, t.y - hero.y) < 5); if (l) m = bossAt(l.id);
    lair = l ? bossAt(l.id) : null;
  }
  if (m?.boss && m.ver !== ver) { m.o = odds(H, m, 24); m.ver = ver; }
  const key = m && !camp && S.run && !talk ? `${m.id}${m.lv}${m.o}${ver}` : ''; if (key === foeKey) return; foeKey = key;
  $('foe').hidden = !key; if (!key) return;
  const o = m.o ?? .5, w = o >= .97 ? 'Easy win' : o >= .85 ? 'Likely win' : o >= .4 ? 'Risky' : o > .03 ? 'Dangerous' : 'Hopeless for now';
  $('foe').innerHTML = `<b class="px">${m.elite ? 'Golden ' : ''}${m.n}, Lv ${fmt(m.lv)}</b>${hunted(S, m) ? `<div class="hot2">Quest: ${QUESTS[hunted(S, m)].n}, ${S.q[hunted(S, m)]}/${QUESTS[hunted(S, m)].c}</div>` : ''}<div>${w}. Win for +${fmt(levelsFor(H, m, S.run.lv))} levels${m.boss || m.id in S.pets ? '' : '. Not caught yet'}</div><div class="dim">${S.seen[m.boss ? 'b' + m.id : m.id] ? '' : `<i>${TALES[m.id]}</i><br>`}Hits with <span style="color:${m.mg ? '#d8a0ff' : '#fff'}">${m.mg ? 'magic' : 'weapons'}</span>, <span style="color:${ELEM[m.el][1]}">${ELEM[m.el][0]}</span>${H.el ? (v => v > 1 ? `. ${SPELLS[S.spell].n} is strong here` : v < 1 ? `. ${SPELLS[S.spell].n} is weak here` : '')(versus(H.el, m.el)) : ''}${S.run.free > 0 ? '. You have points to spend' : ''}</div><div class="odds"><i style="width:${Math.round(o * 100)}%;background:${riskCol(o)}"></i></div>`;
}
const bosses = {}; const bossAt = id => bosses[id] = bosses[id] || monster(id, BOSS[id].lv);

// ---- panels ----
const TABS = { status: 'Status', gear: 'Gear', pets: 'Party', quests: 'Quests', map: 'Map', more: 'Options' }, SHOPS = { smith: 1, market: 1, inn: 1, keeper: 1, shrine: 1, guild: 1 };
const btn = (a, t, x = '', off = false) => `<button data-a="${a}" ${x} ${off ? 'disabled' : ''}>${t}</button>`;
const pressed = v => `aria-pressed="${!!v}"`;
function hud() {
  const R = S.run, f = R ? R.wick / Math.max(30, R.max) : 1;
  $('coins').textContent = `${fmt(S.gold)} gold`; $('track').innerHTML = tracked().slice(0, 3).map(t => `<div>${t}</div>`).join(''); $('dish').textContent = R ? R.wick : ''; $('wax').style.height = `calc(${Math.max(0, f) * 100}% - ${50 * f}px)`; $('flame').style.visibility = R && R.wick > 0 && !camp ? '' : 'hidden';
  $('hud').style.visibility = camp ? 'hidden' : ''; $('candle').style.visibility = camp || !R ? 'hidden' : ''; $('both').hidden = !!(camp || !R || B); $('both').setAttribute('aria-pressed', !!R?.both); $('flame').className = R?.both ? 'both' : R ? ['', 'low', 'gut'][glow(S)] : ''; $('lv').textContent = 'Lv ' + fmt(shownLv);
  drawTabs();
}
function drawTabs() {
  const can = { status: S.run?.free > 0, quests: Object.keys(S.q).some(q => questReady(S, q)) || S.board.some(b => b.g >= b.c) };
  const act = document.activeElement?.dataset?.a;
  $('tabs').innerHTML = Object.entries(TABS).map(([k, n]) => btn('tab-' + k, n + (can[k] ? '<span class="dot" title="Something to do"></span>' : ''), pressed(tab === k))).join('');
  if (act?.startsWith('tab-')) $('tabs').querySelector(`[data-a="${act}"]`)?.focus();
}
const line = (l, r) => `<div class="row g"><div class="g">${l}</div>${r}</div>`;
function tracked() { // what the corner of the screen reminds you of
  const o = Object.keys(S.q).filter(q => !questDone(S, q)).map(q => questReady(S, q) ? `<span class="ok">Return to ${PEOPLE[QUESTS[q].who].n}</span>` : `${questGoal(q)} ${fmt(questNow(S, q))}/${fmt(QUESTS[q].c)}`);
  for (const b of S.board) if (b.g) o.push(b.g >= b.c ? '<span class="ok">Guild job done</span>' : `${MON[b.m].n} ${b.g}/${b.c}`);
  return o;
}
const foeLike = () => { const lv = S.run?.lv || 1, z = Math.max(1, ZONES.findIndex(o => o && lv <= o.lv[1])); return (lv + 7) * 1.32 ** (z - 1); }; // an average monster of your level
const icon = (id, z = 2) => `<canvas class="s" data-i="${id}" data-z="${z}"></canvas>`;
const KITS = { wp: [WEAPONS, 'w'], ar: [ARMORS, 'a'] }, gives = (kind, t, pl) => { const v = gearVal(t, pl); return `+${pc(v.pct)} ${kind === 'ar' ? `defence and resist, +${pc(v.pct * .7)} vitality` : 'attack and magic'}, +${fmt(v.flat)} flat`; };
let look = ''; // what was last tapped in the gear menu
const tile = (id, name, on, badge = '') => `<button class="tile" data-a="look-${id}" title="${name}" aria-label="${name}" ${pressed(on)} ${look === id ? 'data-on' : ''}>${icon(id)}${badge !== '' ? `<i>${badge}</i>` : ''}</button>`;
const bare = t => `<div class="tile bare">${t}</div>`;
function about(id) { // [name, what it does, button] for anything you can carry
  const kit = /^(wp|ar)(\d)$/.exec(id);
  if (kit) { const [, k, t] = kit, [names, eq] = KITS[k], e = S[eq], on = +t === e; return [`${names[t]} +${S[k][t]}`, gives(k, +t, S[k][t]) + (on ? '' : `<br><span class="dim">Wearing ${names[e]} +${S[k][e]}: ${gives(k, e, S[k][e])}</span>`), on ? '<span class="ok">In use</span>' : btn(`eq-${k}-${t}`, 'Use this')]; }
  if (id in SPELLS) return [SPELLS[id].n, `A <span style="color:${ELEM[SPELLS[id].el][1]}">${ELEM[SPELLS[id].el][0]}</span> spell, level ${spellLv(S.mag[id])}. It grows as you win fights with it.`, S.spell === id ? '<span class="ok">Ready</span>' : btn('spell-' + id, 'Use this')];
  if (id in CHARMS) return [CHARMS[id].n, `${CHARMS[id].d(charmVal(id, S.ch[id]))}<br><span class="dim">Charm, level ${charmLv(S.ch[id])}. It grows with every fight you win while wearing it.</span>`, btn('charm-' + id, S.eq.includes(id) ? 'Take off' : 'Wear')];
  if (id in ITEMS) return [`${ITEMS[id].n} x${S.bag[id] || 0}`, ITEMS[id].d, id === 'stub' || id === 'reset' ? btn('use-' + id, 'Use', '', !S.run || !(S.bag[id] > 0) || (id === 'stub' && S.run.stub > 1)) : ''];
  if (id === 'sh') return [`Shards x${fmt(S.sh)}`, 'Greta the smith forges gear with these.', ''];
  const z = +id.slice(1); return [`${MATS[z]} x${fmt(S.mat[z] || 0)}`, z === 10 ? 'Dropped by golden monsters. Sister Vesper brews it into tonics.' : `From the monsters of ${ZONES[z].n}. Fern feeds it to pets, and Sister Vesper brews tonics with it.`, ''];
}
const owned = id => { const k = /^(wp|ar)(\d)$/.exec(id); return k ? S[k[1]][k[2]] >= 0 : id in SPELLS ? id in S.mag : id in CHARMS ? id in S.ch : id in ITEMS || id === 'sh' || /^m\d+$/.test(id); };
const item = kind => { const [names, eq] = KITS[kind], own = S[kind], e = S[eq], pl = own[e], c = forgeCost(e, Math.min(9, pl)); // the smith's counter
  return `<div class="card"><div class="row">${icon(kind + e, 3)}<div class="g"><h3>${names[e]} +${pl}</h3><p>${gives(kind, e, pl)}</p></div></div>${pl < 10 ? btn('forge-' + kind, `Forge for ${fmt(c.gold)} gold, ${c.sh} shards (${pc(forgeOdds(S, pl))})`, '', S.gold < c.gold || S.sh < c.sh) : '<p class="ok">Fully forged</p>'}</div>
  <div class="grid">${TIERS.map(t => t - 1).filter(t => own[t] >= 0 || S.open.includes(t + 1)).map(t => own[t] >= 0 ? btn(`eq-${kind}-${t}`, `${icon(kind + t)}${names[t]}<span class="dim">${t === e ? 'In use' : 'Owned +' + own[t]}</span>`, pressed(t === e)) : btn(`buy-${kind}-${t}`, `${icon(kind + t)}${names[t]}<span class="dim">${fmt(price(t))} gold</span>`, '', S.gold < price(t))).join('')}</div>`; };
const P = {
  status: () => { const R = S.run, F = foeLike(), pl = Object.keys(PLANS);
    return `<h2>${HEROES[S.hero].n}, level ${fmt(R ? R.lv : 1)}</h2><p>${HEROES[S.hero].d}. ${RANKS[topZone(S)]} rank.</p>
    ${line(`<span style="font-size:22px;color:${R?.free > 0 ? 'var(--wax)' : 'inherit'}">${fmt(R ? R.free : 0)}</span> points to spend`, '')}
    <div class="wrap" role="group" aria-label="How much each press spends">${[[1, '1 point'], [10, '10%'], [50, 'Half'], [100, 'All']].map(([v, t]) => btn('step-' + v, t, pressed(S.step === v))).join('')}</div>
    <div class="stats">${STATS.map((k, i) => `<div><span class="tag">${STAT_TAG[k]}</span><span class="g"><b>${STAT_NAME[k]}</b><br><span class="dim">${STAT_INFO[k]}</span></span><span class="v">${fmt(k === 'hp' ? H.hp / 6 : H[k])}<br><span class="dim">${fmt(R ? R.pts[i] : 0)} spent</span></span>${btn('add-' + i, '+', `aria-label="Raise ${STAT_NAME[k]}"`, !(R?.free > 0))}</div>`).join('')}</div>
    <div class="card"><h3>What that gives you</h3><p>Health ${fmt(H.hp)}${S.spell ? `. ${SPELLS[S.spell].n} ${H.casts} times a fight` : ''}</p><p class="dim">Against an average monster of your level: ${strikes(H.spd, F).toFixed(1)} strikes a round, ${pc(hitOdds(H.lck, F))} to hit, ${pc(critOdds(H.lck, F))} critical, ${pc(dodgeOdds(H.lck, F))} to dodge.</p></div>
    <h3>Spend points for me</h3><div class="wrap">${['By hand', ...pl].map((n, i) => btn('plan-' + i, n, pressed(S.plan === i))).join('')}</div>${S.plan ? `<p class="dim">${pl[S.plan - 1]} shares: ${STATS.map((k, i) => `${STAT_TAG[k]} ${PLANS[pl[S.plan - 1]][i]}`).join(', ')}</p>` : ''}
    ${R ? `<div class="card"><h3>${CANDLES[R.c].n}, ${DARK[glow(S)].n.toLowerCase()}</h3><p>${glow(S) ? `Monsters are ${Math.round(DARK[glow(S)].foe * 100)}% stronger and give ${Math.round(DARK[glow(S)].xp * 100)}% more levels.` : 'The lower it burns, the fiercer the monsters, and the more levels they give.'} It drips every ${CANDLES[R.c].every || 5} wins.</p>${Object.keys(R.drip).map(k => `<p><span class="hot2">${DRIPS[k].n}${R.drip[k] > 1 ? ' x' + R.drip[k] : ''}</span> <span class="dim">${DRIPS[k].d}</span></p>`).join('')}</div>` : ''}
    ${btn('use-reset', `Drink a Rethink draught (${S.bag.reset || 0})`, '', !R || !(S.bag.reset > 0))}`; },
  gear: () => { if (!owned(look)) look = 'wp' + S.w; const [n, d, act] = about(look), kit = k => S[k].map((v, t) => [k + t, v]).filter(([id, v]) => v >= 0 && id !== k + S[KITS[k][1]]).map(([id, v]) => tile(id, KITS[k][0][id[2]], false, '+' + v)),
      spare = [...kit('wp'), ...kit('ar'), ...Object.keys(S.mag).filter(k => k !== S.spell).map(k => tile(k, SPELLS[k].n)), ...Object.keys(CHARMS).filter(c => c in S.ch && !S.eq.includes(c)).map(c => tile(c, CHARMS[c].n, false, charmLv(S.ch[c])))];
    return `<h2>Gear</h2><div class="worn"><canvas class="s" data-h="${S.hero}" data-z="4"></canvas>${tile('wp' + S.w, WEAPONS[S.w], true, '+' + S.wp[S.w])}${tile('ar' + S.a, ARMORS[S.a], true, '+' + S.ar[S.a])}${S.spell ? tile(S.spell, SPELLS[S.spell].n, true, spellLv(S.mag[S.spell])) : bare('No spell')}<span></span>${Array.from({ length: slots(S) }, (_, i) => S.eq[i] ? tile(S.eq[i], CHARMS[S.eq[i]].n, true, charmLv(S.ch[S.eq[i]])) : bare('Charm')).join('')}</div>
    <div class="card row" id="about">${icon(look, 3)}<div class="g"><h3>${n}</h3><p>${d}</p>${act}</div></div>
    <h3>Pack</h3>${spare.length ? `<div class="tiles">${spare.join('')}</div>` : '<p class="dim">Nothing spare. Greta sells gear, bosses carry charms, and every place hides one in a pink chest.</p>'}
    <h3>Bag</h3><div class="tiles">${Object.keys(ITEMS).map(k => tile(k, ITEMS[k].n, false, S.bag[k] || 0)).join('')}</div>
    <h3>Materials</h3><div class="tiles">${tile('sh', 'Shards', false, fmt(S.sh))}${Object.keys(MATS).filter(k => S.mat[k] > 0).map(k => tile('m' + k, MATS[k], false, fmt(S.mat[k]))).join('')}</div>`; },
  smith: () => `<h2>Greta's smithy</h2><p>${fmt(S.gold)} gold and ${fmt(S.sh)} shards. Forging can fail but never breaks an item, and each failure raises the next chance.</p>${item('wp')}${item('ar')}`,
  market: () => `<h2>Odo's market</h2><p>${fmt(S.gold)} gold. Prices follow your rank.</p>${Object.keys(ITEMS).map(k => `<div class="card row">${icon(k)}${line(`<b>${ITEMS[k].n}</b>, you have ${S.bag[k] || 0}<br><span class="dim">${ITEMS[k].d}</span>`, btn('shop-' + k, `${fmt(itemPrice(S, k))} gold`, `aria-label="Buy ${ITEMS[k].n}"`, S.gold < itemPrice(S, k)))}</div>`).join('')}`,
  inn: () => `<h2>The Snug Snuffer</h2><p>${S.run ? 'Your candle is already lit. Come back when it is out to hand it to somebody else.' : 'Who carries the candle next?'}</p>${HEROES.map((h, i) => { const ok = S.open.includes(h.z); return btn('who-' + i, `<div class="row"><canvas class="s" data-h="${i}"></canvas><span class="g"><b>${h.n}</b><br>${ok ? h.d : `Arrives once you hold ${RANKS[h.z]} rank`}</span></div>`, `style="text-align:left" ${pressed(S.hero === i)}`, !ok || !!S.run); }).join('')}`,
  keeper: () => `<h2>Fern's pet yard</h2><p>Feed a pet two materials from its own zone and it grows.</p>${Object.keys(S.pets).map(id => { const z = MON[id].z, n = S.mat[z] || 0; return `<div class="card row"><canvas class="s" data-m="${id}"></canvas><div class="g"><b>${MON[id].n}</b>, level ${petLv(S.pets[id])}<br><span class="dim">+${pc(petVal(id, S.pets[id]))} ${STAT_NAME[MON[id].pet].toLowerCase()}. ${fmt(n)} ${MATS[z].toLowerCase()}</span></div>${btn('feed-' + id, 'Feed', `aria-label="Feed ${MON[id].n}"`, n < 2 || petLv(S.pets[id]) >= 50)}</div>`; }).join('') || '<p>No pets yet. Turn on lures under Party, then beat a monster you like the look of.</p>'}`,
  pets: () => `<h2>Party</h2><p>Take up to three pets. Each one strikes every round, adds to a stat, and grows as you win.</p>
  <div class="card row">${icon('lure')}${line(`<b>${S.bag.lure || 0} lures</b><br><span class="dim">Adds 35% to the chance of catching a monster you beat. Odo sells them.</span>`, btn('lure', S.lureOn ? 'Using' : 'Off', pressed(S.lureOn) + ' aria-label="Use lures"'))}</div>
  <div class="grid">${Object.keys(MON).map(id => { const c = id in S.pets, n = S.seen[id]; return btn('pet-' + id, `<canvas class="s" data-m="${id}" data-dark="${n || c ? '' : 1}"></canvas>${n || c ? MON[id].n : 'Unknown'}<span class="dim" ${S.team.includes(id) ? 'style="color:inherit"' : ''}>${c ? `Lv ${petLv(S.pets[id])}, +${pc(petVal(id, S.pets[id]))} ${STAT_NAME[MON[id].pet].toLowerCase()}` : n ? `Beaten ${fmt(n)}` : ZONES[MON[id].z].n}</span>`, pressed(S.team.includes(id)), !c); }).join('')}</div>
  <h3>Field notes</h3><p class="dim">What each creature was, before the lights went out. Beat one to learn its story.</p>${[...Object.keys(MON), ...Object.keys(BOSS)].filter(id => S.seen[BOSS[id] ? 'b' + id : id]).map(id => { const o = MON[id] || BOSS[id]; return `<div class="card row"><canvas class="s" data-m="${id}"></canvas><div class="g"><b>${o.n}</b><br>${TALES[id]}<br><span class="dim">${BOSS[id] ? `Boss, level ${fmt(o.lv)}` : ZONES[o.z].n}</span></div></div>`; }).join('') || '<p>Nothing written yet.</p>'}`,
  shrine: () => `<h2>Shrine of embers</h2><p><b>${fmt(S.em)} embers</b> to offer. A run leaves embers behind when it ends, more for a higher level.</p>
  <h3>Tonics</h3><p class="dim">Each one raises a stat by 3% for good, up to ${TONICS} of each. They take a golden thread, dropped by golden monsters, and materials.</p>${STATS.map(k => { const n = S.ton[k] || 0, m = tonicMat(k), c = tonicCost(S, k); return `<div class="card row">${icon('m' + m)}${line(`<b>${STAT_NAME[k]} tonic</b> <span class="dim">${n} of ${TONICS}</span><br><span class="dim">${c} ${MATS[m].toLowerCase()} (have ${fmt(S.mat[m] || 0)}), 1 golden thread (have ${fmt(S.mat[10] || 0)})</span>`, n >= TONICS ? '<span class="ok">Full</span>' : btn('brew-' + k, 'Brew', `aria-label="Brew ${STAT_NAME[k]} tonic"`, !(S.mat[m] >= c && S.mat[10] > 0)))}</div>`; }).join('')}
  ${TREE.map(b => `<h3>${b.b}</h3>${b.s.map(s => { const l = S.tree[s.id] || 0, full = l >= s.max, c = skillCost(S, s.id); return `<div class="card">${line(`<b>${s.n}</b> <span class="dim">${l} of ${s.max}</span><br>${s.d(s.v * (full ? l : l + 1))}`, full ? '<span class="ok">Full</span>' : btn('learn-' + s.id, `${c} ember${c > 1 ? 's' : ''}`, `aria-label="Learn ${s.n} for ${c} embers"`, S.em < c))}</div>`; }).join('')}`).join('')}`,
  guild: () => `<h2>Guild job board</h2><p>Take as many as you like: every fight counts. Hand them in here for gold, embers and materials.</p>${S.board.map((b, i) => `<div class="card">${line(`<b>Beat ${b.c} ${MON[b.m].n}s</b> in ${ZONES[MON[b.m].z].n}<br><span class="dim">${prize(jobPrize(b))}</span>`, b.g >= b.c ? btn('job-' + i, 'Collect', 'class="go"') : `${b.g}/${b.c}`)}</div>`).join('')}
  <h3>Ranks</h3>${RANKS.map((r, z) => z ? `<div class="row"><span class="g ${topZone(S) >= z ? '' : 'dim'}">${r}${z > 1 ? `: beat ${BOSS[z].n}, Lv ${fmt(BOSS[z].lv)}` : ''}</span>${S.open.includes(z) ? '<span class="ok">Earned</span>' : ''}</div>` : '').join('')}`,
  quests: () => { const on = Object.keys(S.q).filter(q => !questDone(S, q)), done = Object.keys(S.q).filter(q => questDone(S, q)), z = topZone(S) + 1;
    return `<h2>Quests</h2><div class="card"><h3>${z > 10 || S.won ? 'The dawn has come' : z === 10 ? 'Beat the Long Dark' : `Earn ${RANKS[z]} rank`}</h3><p>${S.won ? 'You beat the Long Dark. How high can you go?' : `${BOSS[z].n}, level ${fmt(BOSS[z].lv)}, waits ${den(z)}.`}</p></div>
    ${on.map(q => `<div class="card">${line(`<b>${QUESTS[q].n}</b><br>${questReady(S, q) ? `<span class="ok">Go back to ${PEOPLE[QUESTS[q].who].n}</span>` : questGoal(q)}<br><span class="dim">Reward: ${prize(QUESTS[q].r)}</span>`, `${fmt(questNow(S, q))}/${fmt(QUESTS[q].c)}`)}</div>`).join('') || '<p>No errands yet. People with a yellow mark over their heads have one for you.</p>'}
    <h3>Guild jobs</h3>${S.board.map(b => line(`${MON[b.m].n}s in ${ZONES[MON[b.m].z].n}`, b.g >= b.c ? '<span class="ok">Collect at the guild</span>' : `${b.g}/${b.c}`)).join('')}${done.length ? `<h3>Finished</h3><p class="dim">${done.map(q => QUESTS[q].n).join(', ')}</p>` : ''}`; },
  map: () => `<h2>Map</h2><canvas id="mini" role="img" aria-label="World map with your position"></canvas><p class="dim">Touch a waystone once and you can travel to it for good.</p>
  <div class="card">${line('<b>Hearthwick</b><br><span class="dim">Home, shops and the guild</span>', btn('go-10', 'Travel'))}</div>
  ${ZONES.map((z, i) => i && i < TOWN && S.open.includes(i) ? `<div class="card">${line(`<b>${z.n}</b><br><span class="dim">Levels ${fmt(z.lv[0])} to ${fmt(z.lv[1])}</span>`, i === 9 ? '' : btn('go-' + i, S.way.includes(i) ? 'Travel' : 'Not lit', '', !S.way.includes(i)))}</div>` : '').join('')}`,
  more: () => `<h2>Options</h2><h3>Sound</h3>${[['mv', 'Music'], ['sv', 'Effects']].map(([k, n]) => `<label class="vol"><span>${n}</span><input type="range" min="0" max="100" step="5" value="${S[k]}" data-r="${k}"><output>${S[k]}%</output></label>`).join('')}<p class="dim">M turns the music on and off.</p>
  <h3>Fights</h3><div class="wrap">${btn('speed', `Fight speed: ${SPEED(S.sp)}`)}</div><p class="dim">Quick skips any ordinary fight you were almost sure to win.</p>
  <div class="res"><div><b>${fmt(S.best)}</b>best level</div><div><b>${fmt(S.runs)}</b>runs</div><div><b>${S.won}</b>dawns</div></div>
  <h3>How to play</h3><p>Move with WASD or the arrow keys, two at once to go diagonally. On a phone, put a thumb down anywhere and drag. Walk into people to talk and into monsters to fight. Fights play by themselves. A win burns one wick, a loss burns up to three. When the wicks run out you wake in Hearthwick at level 1, but gear, charms, pets, spells, skills and rank all stay.</p><p>A level in green means you should win, yellow is a gamble, red will hurt. The box in the corner says whether a monster hits with weapons or magic: Defence stops one, Resist stops the other.</p>
  <p>Every 5 wins the wax drips and you choose a boon for the run. As the candle burns down the dark closes in: monsters get stronger, but give more levels. Burning both ends costs 2 wicks for each win, and gives 30% more attack, magic and speed and 2.2 times the levels.</p>
  <h3>Save</h3><p>${cloud ? 'Saved to your Claude account and in this browser.' : 'Saved in this browser.'} You can also copy your save as a code and load it anywhere.</p>
  <textarea id="code" aria-label="Save code" placeholder="Paste a save code here">${codeText}</textarea><div class="wrap">${btn('copy', 'Copy save code')}${btn('load', 'Load pasted code')}</div>
  <claude-share></claude-share>${btn('wipe', wipe ? 'Tap again to erase everything' : 'Start over')}`,
};

// ---- talking ----
const mark = k => { const q = questOf(S, k); return q ? (questReady(S, q) ? '?' : q in S.q ? '' : '!') : k === 'brand' && S.board.some(b => b.g >= b.c) ? '?' : ''; };
function den(b) { const t = W.things.find(t => t.t === 'boss' && t.id === b); if (b === 10) return 'in the middle of the Snuffed Court'; const [x, y] = W.mid(t.z), a = t.x - x, c = t.y - y; return `${[c < -4 ? 'north' : c > 4 ? 'south' : '', a < -4 ? 'west' : a > 4 ? 'east' : ''].filter(Boolean).join('-')} of the waystone in ${ZONES[t.z].n}`; }
function hints() { // Tilda looks at how you are really doing
  const o = [], R = S.run, z = topZone(S);
  if (R?.free > 0) o.push('You are walking around with stat points in your pocket, dear. Spend them under Status before your next fight.');
  if (!S.spell) o.push('Hob the woodcutter knows a fire spell. Find him by the waystone in Tallow Meadow, just south of here.');
  if (z < 10 && !S.won) o.push(`${BOSS[z + 1].n} waits ${den(z + 1)}. It strikes with ${BOSS[z + 1].mg ? 'magic, so raise your Resist' : 'weapons, so raise your Defence'}, and its element is ${ELEM[BOSS[z + 1].el][0]}.`);
  const c = S.open.find(z => z < 9 && !Object.keys(CHARMS).some(c => CHARMS[c].from === 'c' + z && c in S.ch)); if (c) o.push(`There is a pink chest in ${ZONES[c].n} that nobody has opened. Charms from those last for good.`);
  if (S.em > 5) o.push(`${fmt(S.em)} embers, and you have not taken them to Sister Vesper? She is just west of me.`);
  if (S.mat[10] > 0) o.push('Golden thread! Sister Vesper can brew that into a tonic, and a tonic lasts forever.');
  if (!S.team.length) o.push('Turn on your lures under Party and bring something home. A pet makes every one of your fights easier.');
  if (S.sh > 20 && S.wp[S.w] < 3) o.push('Shards are no use in a pocket. Greta will put them into your weapon.');
  if (S.open.includes(3) && S.cand === 'tallow') o.push('There is more than one kind of candle now, you know. Ask the great candle before you leave.');
  if (R && glow(S)) o.push('Your flame is low. The things out there like that. Fight them anyway: they are worth more in the dark.');
  o.push('Saving a boss for the end of the candle? Burn both ends when you get there. You will not need the wicks afterwards.', 'Those stubs around the great candle are yours, one for each run. The tall ones are the good ones.', 'Every zone hides a lump of wax. Pick it up and your candle burns one wick longer.', 'Bosses come back with every new candle. They are worth twice the levels.', 'A monster far above your level gives far more. If the number is yellow, sometimes yellow is worth it.', 'Fire eats wood, wood drinks water, water douses fire. Light and dark undo each other.');
  return o;
}
let hintAt = 0;
function speak(t) {
  beep(520, .05, 'square', .02); const k = t.k, p = PEOPLE[k], bye = ['bye', 'Goodbye'];
  if (t.t === 'mark') return say(null, ...[t.n, t.s].map(s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')), [['bye', 'Walk on']]);
  if (t.t === 'hearth') return say(null, 'The great candle', S.run ? `Your own candle has ${S.run.wick} wicks left. Snuff it here to end the run and collect your embers.` : 'The only candle in the world that has never gone out. Light yours from it and take one of the roads out of town. The south road is the gentlest. Which candle will you carry?', S.run ? [['snuff', 'Snuff my candle'], ['bye', 'Leave it burning']] : [...Object.keys(CANDLES).filter(k => S.open.includes(CANDLES[k].z)).map(k => ['wick-' + k, `<b>${CANDLES[k].n}</b><br><span class="dim">${CANDLES[k].d}</span>`]), ['bye', 'Not yet']]);
  const q = questOf(S, k), Q = QUESTS[q];
  if (Q) {
    if (questReady(S, q)) { const r = turnIn(S, q); tune([523, 659, 784]); change(); return say(k, p.n, `You did it! Here, with my thanks: ${prize(r)}.`, [bye]); }
    if (q in S.q) return say(k, p.n, `${questGoal(q)}: ${fmt(questNow(S, q))} of ${fmt(Q.c)} so far. ${p.tip || 'You can do it!'}`, [bye]);
    return say(k, p.n, `${Q.ask} <span class="hot2">Reward: ${prize(Q.r)}.</span>`, [['take-' + q, 'I will do it'], ['bye', 'Not now']]);
  }
  const z = topZone(S) + 1, SAY = {
    guild: [S.won ? 'Dawn rank, and the dawn itself. There is nothing left I can teach you. There are always jobs, though.' : `You hold ${RANKS[z - 1]} rank. ${z === 10 ? 'One thing is left: the Long Dark itself, in the middle of the Snuffed Court.' : `Beat ${BOSS[z].n}, level ${fmt(BOSS[z].lv)}, and I will make you ${RANKS[z]} rank. That opens the road to ${ZONES[z].n}. Look ${den(z)}.`}`, 'See the job board'],
    smith: ['Steel first, stories later. What do you need?', 'Buy and forge'], market: ['Fresh in this morning! Well, most of it.', 'See the goods'], inn: ['Sit, sit! The others are all here, warming their hands.', 'Change who goes'],
    keeper: [Object.keys(S.pets).length ? 'They missed you! Did you bring them something to eat?' : 'You have no little ones yet? Turn on your lures under Party and go and find one.', 'Feed my pets'], shrine: ['Every candle that burns out leaves something behind. Shall we see what yours left?', 'Make an offering'],
  }[p.does];
  if (SAY) return say(k, p.n, SAY[0], [['shop-open-' + p.does, SAY[1]], bye]);
  if (p.does === 'hint') { const h = hints(); return say(k, p.n, h[hintAt++ % h.length], [['more-hint', 'Anything else?'], bye]); }
  say(k, p.n, p.tip || 'Good to see you! The whole town is talking about you.', [bye]);
}
function say(face, name, html, acts, must) { talk = { face, name, html, acts, must }; showTalk(); }
function showTalk() {
  const el = $('talk'); el.hidden = !talk; if (!talk) return; $('foe').hidden = true; foeKey = '';
  el.innerHTML = `${talk.face ? '<canvas class="s"></canvas>' : ''}<div class="g"><h3>${talk.name}</h3><p>${talk.html}</p><div class="wrap">${talk.acts.map(([a, t]) => btn(a, t)).join('')}</div></div>`;
  const c = el.querySelector('canvas'); if (c) { c.width = 16; c.height = 14; c.style.width = '80px'; c.getContext('2d').drawImage(npcSpr(talk.face, 'd'), 0, -4); }
  talk.must ? document.activeElement.blur() : el.querySelector('button').focus({ preventScroll: true }); // a choice that lasts is never made by a stray Enter
}
let wipe = false, codeText = '';
function panel() {
  const el = $('panel'), a = document.activeElement?.dataset?.a, y = el.scrollTop; if ($('code')) codeText = $('code').value.replace(/[^A-Za-z0-9+/=]/g, '');
  el.innerHTML = btn('close', 'Close', 'id="x"') + P[tab](); el.scrollTop = y;
  if (a) el.querySelector(`[data-a="${a}"]`)?.focus({ preventScroll: true });
  sprites(el);
  const m = $('mini'); if (m) { // every place where it sits in LDtk, with the roads between them
    const bs = Object.entries(W.box), L = Math.min(...bs.map(([, b]) => b.at[0])), U = Math.min(...bs.map(([, b]) => b.at[1])), wide = Math.max(...bs.map(([, b]) => b.at[0] + b.w)) - L, tall = Math.max(...bs.map(([, b]) => b.at[1] + b.h)) - U, k = Math.min(576 / wide, 900 / tall);
    m.width = wide * k; m.height = tall * k; const g = m.getContext('2d'), on = (z, x, y) => { const b = W.box[z]; return [(b.at[0] - L + x - b.x + .5) * k, (b.at[1] - U + y - b.y + .5) * k]; }, dotAt = ([x, y], r, c) => { g.fillStyle = K; g.fillRect(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); };
    g.fillStyle = '#141030'; g.fillRect(0, 0, m.width, m.height); g.strokeStyle = '#8c80b8'; g.lineWidth = 3; g.setLineDash([7, 6]);
    for (const a of W.gates) if (a.z < a.to) { const b = W.twin(a); g.beginPath(); g.moveTo(...on(a.z, a.x, a.y)); g.lineTo(...on(b.z, b.x, b.y)); g.stroke(); }
    for (const [z, b] of bs) { const [x, y] = on(z, b.x - .5, b.y - .5); g.drawImage(world, b.x * 16, b.y * 16, b.w * 16, b.h * 16, x, y, b.w * k, b.h * k); if (!open(+z)) { g.fillStyle = '#0c1040d8'; g.fillRect(x, y, b.w * k, b.h * k); } }
    for (const t of W.things) if (t.t === 'way' && S.open.includes(t.z)) dotAt(on(t.z, t.x, t.y), 5, S.way.includes(t.z) ? '#ff6a5c' : '#fff'); dotAt(on(where(), hero.x, hero.y), 7, '#ffe27a');
  }
}
function sprites(el) { for (const c of el.querySelectorAll('canvas[data-m],canvas[data-h],canvas[data-i]')) { const s = c.dataset.i ? iconSpr(c.dataset.i) : c.dataset.h ? heroSpr(+c.dataset.h) : monSpr(+c.dataset.m || c.dataset.m, 2); c.width = s.width; c.height = s.height; c.style.width = s.width * (c.dataset.z || (s.width < 32 ? 2 : 1)) + 'px'; const g = c.getContext('2d'); g.drawImage(s, 0, 0); if (c.dataset.dark) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#0c1040'; g.fillRect(0, 0, s.width, s.height); } } }
function drawCamp() {
  const el = $('camp'); el.hidden = !camp; if (!camp) return;
  const r = camp.lv ? camp : null;
  el.innerHTML = `<h1>${r ? 'Lv ' + fmt(r.lv) : 'Thirty Wicks'}</h1>
  ${r ? `<p>${r.record ? 'The candle is out. That is a new record.' : `The candle is out. Your best is still level ${fmt(S.best)}.`} You wake up at home in Hearthwick, with embers for the shrine.</p><div class="res"><div><b>${r.em}</b>embers earned</div><div><b>${r.won}</b>fights won</div><div><b>${r.lost}</b>lost</div></div>`
    : S.runs ? `<p>${RANKS[topZone(S)]} rank. Your best is level ${fmt(S.best)}.</p>` : '<p>Your candle has thirty wicks and every fight burns one. Set out from Hearthwick, pick your battles, grow absurdly strong, and get as far as you can before the dark.</p>'}
  ${btn('begin', r ? 'Wake up' : S.runs ? 'Continue' : 'Begin', 'class="go" style="font-size:20px;padding:10px 26px"')}`;
  sprites(el);
}

// ---- input ----
const ACT = {
  tab: k => { const s = $('side'); if (tab === k && s.classList.contains('open')) s.classList.remove('open'); else { s.classList.add('open'); tab = k; } wipe = false; $('panel').scrollTop = 0; panel(); drawTabs(); },
  close: () => { $('side').classList.remove('open'); drawTabs(); },
  bye: () => { talk = null; showTalk(); cv.focus({ preventScroll: true }); },
  take: q => { S.q[q] = 0; S.n++; ACT.bye(); toast(`New quest: ${QUESTS[q].n}`); tune([523, 659]); change(); },
  light: () => { ACT.bye(); if (!S.run) light(); },
  add: i => { if (spend(S, +i)) beep(700, .05); change(); },
  step: v => { S.step = +v; change(); },
  plan: i => { S.plan = +i; if (S.run) autoSpend(S); change(); },
  use: k => { if (B) return; if (useItem(S, k)) { tune([440, 660]); toast(k === 'stub' ? 'Two more wicks' : 'Every point is yours to spend again'); } change(); },
  look: id => { look = id; panel(); },
  spell: k => { S.spell = k; change(); },
  shop: (k, d) => { if (k === 'open') { ACT.bye(); tab = d; $('side').classList.add('open'); $('panel').scrollTop = 0; panel(); return drawTabs(); } if (buyItem(S, k)) tune([523, 659]); change(); },
  more: () => speak({ t: 'npc', k: 'tilda' }),
  feed: id => { if (feed(S, id)) tune([600, 800]); change(); },
  brew: k => { if (brew(S, k)) { tune([523, 659, 784]); toast(`${STAT_NAME[k]} is up 3% for good`); } change(); },
  job: i => { const r = claimJob(S, +i); if (r) { tune([523, 659, 784]); toast(`Paid: ${prize(r)}`); } change(); },
  speed: () => { S.sp = S.sp > 7 ? 1 : S.sp * 2; $('spb').textContent = SPEED(S.sp); save(); if (tab === 'more') panel(); },
  both: () => { const R = S.run; if (!R || B) return; R.both = +!R.both; beep(R.both ? 300 : 500, .25, 'sawtooth', .03, R.both ? 700 : 250); toast(R.both ? 'Burning both ends: stronger, 2.2 times the levels, 2 wicks a win' : 'Back to burning one end'); change(); },
  drip: id => { if (takeDrip(S, id)) { tune([523, 659, 880]); toast(`${DRIPS[id].n}: ${DRIPS[id].d}`); } ACT.bye(); change(); },
  wick: id => { if (S.run || !S.open.includes(CANDLES[id].z)) return; S.cand = id; ACT.bye(); light(); },
  skip: () => { if (B) B.end ? leave() : conclude(); },
  snuff: () => { if (B || !S.run) return; ACT.bye(); finish(); },
  forge: k => { const r = forge(S, k, S[k === 'wp' ? 'w' : 'a']); if (r !== null) { r ? tune([440, 880]) : beep(140, .2, 'sawtooth'); toast(r ? 'The forging worked' : 'It failed. The next try is more likely to work.'); } change(); },
  eq: (k, t) => { S[k === 'wp' ? 'w' : 'a'] = +t; change(); },
  buy: (k, t) => { if (buy(S, k, +t)) tune([523, 659]); change(); },
  charm: c => { if (S.eq.includes(c)) S.eq = S.eq.filter(x => x !== c); else if (S.eq.length < slots(S)) S.eq.push(c); else toast('Take a charm off first'); change(); },
  lure: () => { S.lureOn = +!S.lureOn; change(); },
  pet: id => { if (S.team.includes(id)) S.team = S.team.filter(x => x !== id); else if (S.team.length < 3) S.team.push(id); else toast('Your team is full. Tap a pet to leave it behind.'); change(); },
  learn: id => { if (learn(S, id)) tune([587, 740, 880]); change(); },
  go: z => { if (B || trip) return; z = +z; const [x, y] = W.mid(z); talk = null; showTalk(); if (z === TOWN) goHome(); else { place(x, y + 2); if (!S.run) light(); } mons = mons.filter(m => m.x !== hero.x || m.y !== hero.y); $('side').classList.remove('open'); change(); beep(300, .3, 'sine', .05, 900); offer(); },
  copy: async () => { codeText = btoa(JSON.stringify(S)); $('code').value = codeText; try { await navigator.clipboard.writeText(codeText); toast('Save code copied'); } catch { $('code').select(); toast('Press Ctrl+C or Cmd+C to copy the code'); } },
  load: () => { if (B) return; let o = null; try { o = clean(JSON.parse(atob($('code').value.trim()))); } catch { } if (!o) return toast('That is not a Thirty Wicks save code'); o.n = Math.max(o.n, S.n) + 1; S = o; camp = null; boot(); change(); toast('Save loaded'); },
  wipe: () => { if (B) return; if (!wipe) { wipe = true; return panel(); } wipe = false; const n = S.n + 1; S = fresh(); S.n = n; camp = null; boot(); change(); toast('A fresh start'); },
  who: i => { if (!S.run) S.hero = +i; change(); },
  begin,
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [a, ...x] = b.dataset.a.split('-'); ACT[a](...x); });
cv.addEventListener('pointerdown', e => {
  if (B) return ACT.skip(); if (camp) return; if (talk) return talk.must || ACT.bye();
  if (e.pointerType !== 'mouse') { cv.setPointerCapture(e.pointerId); stick = { id: e.pointerId, x: e.offsetX, y: e.offsetY, dx: 0, dy: 0 }; }
});
cv.addEventListener('pointermove', e => {
  if (stick?.id !== e.pointerId) return; const x = e.offsetX - stick.x, y = e.offsetY - stick.y, d = Math.hypot(x, y), a = Math.round(Math.atan2(y, x) * 4 / Math.PI) * Math.PI / 4;
  stick.dx = d < 14 ? 0 : Math.round(Math.cos(a)); stick.dy = d < 14 ? 0 : Math.round(Math.sin(a)); if (d > 50) { stick.x += x * (1 - 50 / d); stick.y += y * (1 - 50 / d); } // it follows a thumb that wanders off
});
for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (stick?.id === e.pointerId) stick = null; });
document.addEventListener('input', e => { const k = e.target.dataset?.r; if (!k) return; S[k] = +e.target.value; e.target.nextElementSibling.textContent = S[k] + '%'; k === 'mv' ? band?.volume(loud()) : beep(520, .08); save(); });
document.addEventListener('change', e => { if (e.target.dataset?.r) cv.focus({ preventScroll: true }); }); // so the walking keys work again straight after
const norm = k => k.length === 1 ? k.toLowerCase() : k;
addEventListener('keydown', e => {
  if (e.key === 'Tab') return e.preventDefault();
  if (e.ctrlKey || e.metaKey || e.altKey || /TEXTAREA|INPUT/.test(e.target.tagName)) return;
  const k = norm(e.key), onBtn = e.target.closest?.('button');
  if (B && (k === 'Enter' || k === ' ') && !onBtn) { e.preventDefault(); if (!e.repeat) ACT.skip(); }
  if (k === 'Escape') { if (talk) return talk.must || ACT.bye(); ACT.close(); }
  if (talk && DIR[k]) { const b = [...$('talk').querySelectorAll('button')], i = b.indexOf(document.activeElement); e.preventDefault(); b[(Math.max(0, i + (DIR[k][0] + DIR[k][1] > 0 ? 1 : b.length - 1))) % b.length].focus(); }
  if (!talk && !camp && (k === 'm' || k === 'b') && !e.repeat) { if (k === 'm') { if (S.mv) { lastVol = S.mv; S.mv = 0; } else S.mv = lastVol; band?.volume(loud()); save(); toast(`Music: ${S.mv ? S.mv + '%' : 'off'}`); if (tab === 'more') panel(); } else ACT.both(); }
  if (DIR[k] && !camp && !talk) { e.preventDefault(); if (!e.repeat) { keys.add(k); tap = k; } }
});
addEventListener('keyup', e => keys.delete(norm(e.key))); addEventListener('blur', halt);

boot(); size(); drawTabs(); requestAnimationFrame(t => { T = t; tick(t); }); connect();
}
