// 16-bit style pixel art, all original and all drawn by code at one pixel density: a tile is 16px, people are 16x28.
const INK = '#160c28', cache = {}, K = INK;
function make(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; }
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
const rgb = h => [1, 3, 5].map(i => parseInt((h.length < 7 ? '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3] : h).slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const ramps = {}, ramp = c => ramps[c] = ramps[c] || [mix(c, '#1c1048', .62), mix(c, '#241458', .34), c, mix(c, '#fff0b0', .32), mix(c, '#fffbe0', .66)];
const tone = (r, v, x, y) => r[Math.max(0, Math.min(4, Math.floor(v + bay(x, y))))];

const white = c => { if (c.w) return c.w; const [o, g] = make(c.width, c.height); g.drawImage(c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); return c.w = o; };

// ---- people: three views, a four-step walk, arms that swing against the legs ----
// H hair, S skin, T clothes, P trousers, B boots (small letter = shade, I and U = light); l long hair, b beard, G belt, O outline
const HEAD_ = {
d: `.......FF.......|......FYYF......|.......YW.......|.......Ww.......|.....OOWwOO.....|...OOIIHHHHOO...|..OIIIHHHHHHhO..|..OIHHHHHHHHhO..|.OIHHHhHHhHHHhO.|.OHHhSShSSShHhO.|.OHhSSSSSSSShhO.|.OHhSESSSSEShhO.|.OlOSESSSSEsOlO.|..lOSSSSSSSsOl..|..l.OsbbbbsO.l..`,
u: `.......FF.......|......FYYF......|.......YW.......|.......Ww.......|.....OOWwOO.....|...OOIIHHHHOO...|..OIIIHHHHHHhO..|..OIHHHHHHHHhO..|.OIIHHHHHHHHHhO.|.OIHHHHHHHHHHhO.|.OIHHHHhHHHHhhO.|.OHHhHHHhHHhhhO.|.OHHhHHhhHHhhhO.|..OHhhHhhHhhhO..|..lOOhhhhhhOOl..`,
l: `.......FF.......|......FYYF......|.......YW.......|.......Ww.......|.....OOWwOO.....|....OIIHHHHOO...|...OIIHHHHHHhO..|..OIIHHHHHHHHhO.|..OIHHHHHHHHHhO.|..OHShHHhHHHHhO.|..OSSSShHHHHhhO.|..OSESSShHHHhhO.|..OSESSSSHHhhO..|..OSSSSSsOhhhO..|...ObbbsOOllO...` };
const BODY = {
d: `..l.OOTssTOO.l..|..OTUTTTTTTttO..|.OUTOTUTTTTOttO.|.OTTOTTTTTtOttO.|.OSSOGGYYGGOssO.|..OOOTTTTTtOOO..|...OTUTTTTttO...`,
u: `..lOOTTTTTTOOl..|..OTUTTTTTTttO..|.OUTOTUTTTTOttO.|.OTTOTTTTTtOttO.|.OSSOGGGGGGOssO.|..OOOTTTTTtOOO..|...OTUTTTTttO...`,
l: `....OOOTTTOll...|....OUTTTttOl...|....OUTTTTtO....|....OTTTTttO....|....OGGGGGGO....|....OUTTTttO....|....OUTTTttO....` };
const LEGS = {
d: [`...OPPPOOPPpO...|...OPPpOOPPpO...|...OPPpOOPPpO...|...OBBBOOBBhO...|...OBBBOOBBBO...|....OOO..OOO....`, `...OPPPOOPPpO...|...OPPpOOPppO...|...OPPpOOBBBO...|...OBBBO.OOO....|...OBBBO........|....OOO.........`],
l: [`.....OPPppO.....|.....OPPppO.....|.....OPPppO.....|....OBBBBBO.....|....OBBBBBO.....|.....OOOOO......`, `.....OPPppO.....|....OPPOOppO....|...OPPO..OppO...|..OBBO....OBBO..|..OBBBO...OBBO..|...OOO.....OO...`, `.....OPPppO.....|.....OppPPO.....|....OppOPPO.....|...OBBOOBBO.....|...OBBBOBBBO....|....OOO.OOO.....`] };
const IRONS = '#9098b4', TOOL = { hammer: [IRONS, [[13, 15, 3, 3]], 11], axe: [IRONS, [[12, 13, 3, 4], [11, 14, 1, 2]], 14], pick: [IRONS, [[11, 13, 5, 1], [10, 14, 1, 1], [15, 14, 1, 1]], 13], rod: ['#e8e0d0', [[14, 4, 1, 1]], 24], staff: ['#c89850', [[13, 9, 3, 2], [12, 10, 1, 2]], 17], candle: ['#fff0b8', [[13, 14, 2, 4], [13, 12, 2, 2]], 3], sword: ['#c0c8e0', [[14, 15, 1, 8], [13, 14, 3, 1]], 2] };
const heroSpr = (i, dir, f) => person('hero' + i, HEROES[i].look, true, dir, f), npcSpr = (id, dir) => person(id, PEOPLE[id].look, false, dir);
function person(id, L, candle, dir = 'd', f = 0) { // f: 0 and 2 stand, 1 and 3 are the two strides
  const key = 'man' + id + dir + f; if (cache[key]) return cache[key];
  const [c, g] = make(16, 29), v = dir === 'r' ? 'l' : dir, h = ramp(L.hair), s = ramp(L.skin), t = ramp(L.cloth), p = ramp(L.legs);
  const pal = { O: INK, H: h[2], h: h[1], I: h[3], S: s[2], s: s[1], T: t[2], t: t[1], U: t[3], G: '#a8702c', P: p[2], p: p[1], B: '#8a5430', F: '#ff7a3d', Y: '#ffe88a', W: '#fffaf0', w: '#d8bf98', E: '#2a1840', l: L.long ? h[1] : null, b: L.beard ? h[2] : s[2] };
  const put = (art, y, flip) => art.split('|').forEach((r, j) => [...r].forEach((ch, x) => { const col = pal[ch]; if (col) { g.fillStyle = col; g.fillRect(flip ? 15 - x : x, y + j, 1, 1); } }));
  const stride = f % 2, bob = stride ? 0 : 1;
  put(v === 'l' ? LEGS.l[stride ? (f === 1 ? 1 : 2) : 0] : LEGS.d[stride], 22 + bob, v !== 'l' && f === 3);
  put(BODY[v], 15 + bob);
  if (v === 'l') { const ax = 6 + (f === 1 ? 2 : f === 3 ? -2 : 0), y = 16 + bob; for (const [dx, dy, w, H, col] of [[-1, 0, 4, 5, INK], [0, 0, 2, 4, t[3]], [1, 0, 1, 4, t[1]], [0, 4, 2, 1, s[2]]]) { g.fillStyle = col; g.fillRect(ax + dx, y + dy, w, H); } }
  else if (stride) for (const [x, up] of [[1, f === 1], [12, f === 3]]) { const q = g.getImageData(x, 17, 3, 3); g.clearRect(x, 17, 3, 4); g.putImageData(q, x, up ? 16 : 18); }
  put(candle ? HEAD_[v] : HEAD_[v].split('|').map((r, j) => j < 4 ? '' : j === 4 ? r.replace('OWwO', 'OOOO') : r).join('|'), bob);
  if (L.small) { const q = g.getImageData(0, 0, 16, 23); g.clearRect(0, 0, 16, 23); const [t, tg] = make(16, 23); tg.putImageData(q, 0, 0); g.clearRect(0, 23, 16, 1); g.drawImage(t, 0, 4); } // a child: the same head, shorter legs
  const up = L.small ? 4 : 0, r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y + bob + up, w, h); };
  if (L.cape) { const q = ramp(L.cape); if (v === 'u') { r(2, 15, 12, 10, INK); r(3, 15, 10, 9, q[2]); r(3, 15, 3, 9, q[3]); r(11, 16, 2, 8, q[1]); r(7, 18, 1, 6, q[1]); } else if (v === 'l') { r(10, 15, 4, 10, INK); r(10, 15, 3, 9, q[2]); r(12, 16, 1, 8, q[1]); } else for (const x of [1, 13]) { r(x, 20, 2, 5, INK); r(x, 20, 1, 4, q[1]); } }
  if (L.apron && v !== 'u') { const q = ramp(L.apron), x = v === 'l' ? 4 : 5, w = v === 'l' ? 4 : 6; r(x, 17, w, 8, q[2]); r(x, 17, 1, 8, q[3]); r(x + w - 1, 18, 1, 7, q[1]); r(x, 19, w, 1, q[1]); r(x + 1, 22, w - 2, 1, q[1]); }
  if (L.scarf) { const q = ramp(L.scarf); r(4, 14, 8, 2, q[2]); r(4, 14, 4, 1, q[3]); r(4, 16, 8, 1, q[0]); if (v === 'l') { r(11, 15, 3, 2, q[2]); r(13, 17, 1, 2, q[1]); } else r(v === 'u' ? 7 : 10, 16, 2, v === 'u' ? 6 : 4, q[v === 'u' ? 2 : 1]); }
  if (L.hat) { const [k, col] = L.hat, q = ramp(col);
    if (k === 'wide') { r(4, 2, 8, 5, INK); r(5, 3, 6, 4, q[2]); r(5, 3, 3, 3, q[3]); r(5, 6, 6, 1, q[0]); r(0, 7, 16, 3, INK); r(1, 7, 14, 2, q[2]); r(1, 7, 8, 1, q[4]); r(3, 9, 10, 1, q[0]); }
    else if (k === 'hood') { r(4, 3, 8, 1, INK); r(3, 4, 10, 1, INK); r(2, 5, 12, 2, INK); r(5, 4, 6, 1, q[3]); r(3, 5, 10, 3, q[2]); r(4, 5, 4, 1, q[4]); if (v === 'u') { r(1, 7, 14, 9, INK); r(2, 7, 12, 8, q[2]); r(2, 7, 3, 7, q[3]); r(11, 8, 3, 7, q[1]); r(7, 9, 1, 6, q[1]); } else if (v === 'l') { r(7, 7, 8, 9, INK); r(7, 7, 7, 8, q[2]); r(12, 8, 2, 7, q[1]); r(3, 7, 4, 1, q[1]); } else { for (const [x, i] of [[1, 3], [13, 1]]) { r(x, 7, 2, 9, INK); r(x === 1 ? 2 : 12, 7, 2, 8, q[i]); } r(4, 8, 8, 1, q[0]); } }
    else if (k === 'chef') { r(3, 0, 10, 6, INK); r(4, 0, 8, 5, q[3]); r(4, 0, 3, 4, '#fff'); r(9, 1, 1, 3, q[1]); r(4, 5, 8, 2, INK); r(4, 5, 8, 1, q[2]); }
    else if (k === 'band') { r(3, 8, 10, 1, INK); r(3, 7, 10, 1, q[3]); if (v !== 'u') r(v === 'l' ? 4 : 7, 6, 2, 2, '#e84c5c'); }
    else if (k === 'lens') { r(2, 7, 12, 3, INK); r(3, 8, 10, 1, '#6c4c3c'); if (v !== 'u') for (const x of v === 'l' ? [3] : [4, 9]) { r(x, 7, 3, 3, q[2]); r(x, 7, 1, 1, '#fff'); } }
    else { r(4, 3, 8, 1, INK); r(3, 4, 10, 4, INK); r(4, 4, 8, 3, q[2]); r(4, 4, 4, 1, q[4]); r(2, 7, 12, 2, INK); r(v === 'l' ? 1 : 3, 7, v === 'l' ? 11 : 10, 1, q[1]); if (k === 'lamp' && v !== 'u') { r(v === 'l' ? 3 : 7, 3, 3, 3, INK); r(v === 'l' ? 3 : 7, 4, 2, 2, '#fff0a0'); } } }
  if (L.tool && v !== 'u') { const [col, head, len] = TOOL[L.tool], q = ramp(col), y0 = Math.min(...head.map(h => h[1])); if (len > 8) { const y = Math.min(y0, 26 - len); r(13, y, 3, 27 - y - bob, INK); r(14, y, 1, 26 - y - bob, '#a87444'); } for (const [x, y, w, h] of head) r(x - 1, y - 1, w + 2, h + 2, INK); for (const [x, y, w, h] of head) { r(x, y, w, h, q[2]); r(x, y, 1, 1, q[4]); } if (L.tool === 'candle') r(13, 12, 2, 2, '#ff9a3c'); if (L.tool === 'rod') r(15, 5, 1, 9, '#e8e8f8'); r(13, 20, 2, 2, s[2]); }
  if (dir !== 'r') return cache[key] = c;
  const [o, og] = make(16, 29); og.scale(-1, 1); og.drawImage(c, -16, 0); return cache[key] = o;
}

// ---- scenery ----
const dot = (g, x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function disc(g, x, y, r, col) { g.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r * .6)); g.fillRect(x - w, y + j, w * 2 + 1, 1); } }
function stroke(g, x, y, X, Y, w, r) { const n = Math.ceil(Math.max(Math.abs(X - x), Math.abs(Y - y))) || 1; for (let p = 0; p < 2; p++) for (let i = 0; i <= n; i++) { const a = Math.round(x + (X - x) * i / n), b = Math.round(y + (Y - y) * i / n), t = Math.max(1, Math.round(w * (1 - .4 * i / n))); if (!p) dot(g, a - 1, b - 1, INK, t + 2, t + 2); else { dot(g, a, b, r[2], t, t); dot(g, a, b, r[3], 1, t); dot(g, a + t - 1, b, r[1], 1, t); } } }
// A bushy crown: a dark mass, then leaf clumps painted from the shaded underside up to the lit top left.
function leaves(g, cx, cy, rx, ry, R, r, n = 34) {
  for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(1 - y * y / ry / ry) + Math.sin(y * 2.1) * 1.2); dot(g, cx - w, cy + y, mix(R[0], INK, .55), w * 2, 1); }
  const pts = Array.from({ length: n }, () => { const a = r() * 6.283, q = Math.sqrt(r()) * .84; return [Math.cos(a) * q, Math.sin(a) * q]; }).sort((a, b) => b[1] + b[0] * .5 - a[1] - a[0] * .5);
  for (const [a, b] of pts) { const l = 1.9 - b * 1.5 - a * .8, x = Math.round(cx + a * rx), y = Math.round(cy + b * ry), t = q => R[Math.max(0, Math.min(4, Math.round(l + q)))]; disc(g, x, y + 1, 3, t(-1.4)); disc(g, x, y, 2, t(-.3)); dot(g, x - 2, y - 2, t(.8), 3, 1); dot(g, x - 2, y - 1, t(.8), 1, 1); }
}
function prop(kind, col, seed) { // 32x48, standing on its bottom middle
  const key = 'prop' + kind + col + seed; if (cache[key]) return cache[key];
  const [c, g] = make(32, 48), r = rand(seed * 77 + 5), R = ramp(col), wood = ramp('#8a5a38');
  g.fillStyle = '#10082860'; g.beginPath(); g.ellipse(17, 45, 12, 3, 0, 0, 7); g.fill();
  if (kind === 'tree') { stroke(g, 14, 44, 14, 28, 5, wood); stroke(g, 12, 45, 13, 42, 3, wood); stroke(g, 19, 45, 17, 42, 3, wood); leaves(g, 16, 20, 14, 16, R, r, 46); if (seed === 2) for (const [x, y] of [[9, 17], [20, 13], [15, 25], [23, 22]]) { dot(g, x, y, '#a8283c', 3, 3); dot(g, x, y, '#ff8a70', 1, 1); } }
  else if (kind === 'bush') leaves(g, 16, 38, 12, 7, R, r, 26);
  else if (kind === 'pine') { stroke(g, 14, 45, 14, 38, 4, wood); for (let k = 3; k--;) { const top = 2 + k * 10, h = 19, w = 7 + k * 3; for (let y = 0; y < h; y++) { const W = Math.round(w * y / h + (y % 3) * .8); dot(g, 16 - W - 1, top + y, INK, W * 2 + 2, 1); for (let x = -W; x < W; x++) dot(g, 16 + x, top + y, tone(R, 2.3 - x / w * 1.5 - y / h, x, y)); if (y < 13) for (let x = -W; x < W * .35; x++) if (bay(x, y) > (y - 5) / 8) dot(g, 16 + x, top + y, x > -W * .3 + 1 ? '#c8d8f0' : '#f8fcff'); } } }
  else if (kind === 'palm') { for (let i = 0; i < 30; i++) { const x = Math.round(16 + Math.sin(i / 14) * 4 - 2); dot(g, x - 1, 45 - i, INK, 6, 1); dot(g, x, 45 - i, wood[i % 4 ? 2 : 1], 4, 1); dot(g, x, 45 - i, wood[3]); } for (const [X, Y, dr] of [[-15, 3, 9], [-12, -6, 8], [-3, -11, 5], [9, -8, 8], [14, 1, 10], [-8, 8, 6], [8, 8, 6]]) for (let p = 0; p < 2; p++) for (let i = 0; i <= 14; i++) { const t = i / 14, x = Math.round(17 + X * t), y = Math.round(14 + Y * t + dr * t * t * .8), w = Math.max(1, Math.round(5 * Math.sin(Math.min(1, t * 1.2 + .15) * 2.7))); if (!p) dot(g, x - 1, y - 1, INK, 3, w + 2); else { dot(g, x, y, R[X < 0 ? 3 : 2], 2, Math.ceil(w / 2)); dot(g, x, y + Math.ceil(w / 2), R[1], i % 2 ? 1 : 2, w >> 1); } } disc(g, 15, 17, 2, '#6a4020'); disc(g, 19, 18, 2, '#6a4020'); dot(g, 14, 16, '#c08850'); }
  else if (kind === 'dead') { const W = ramp(col); stroke(g, 14, 44, 15, 22, 5, W); stroke(g, 14, 28, 5, 16, 3, W); stroke(g, 6, 18, 2, 9, 2, W); stroke(g, 16, 24, 25, 12, 3, W); stroke(g, 24, 14, 29, 9, 2, W); stroke(g, 15, 22, 13, 6, 3, W); stroke(g, 21, 18, 21, 8, 2, W); leaves(g, 7, 15, 5, 4, ramp('#7a9a3c'), r, 8); leaves(g, 24, 13, 6, 4, ramp('#7a9a3c'), r, 8); for (const x of [5, 9, 22, 27]) dot(g, x, 18, '#5c7a34', 1, 5 + x % 4); }
  else if (kind === 'crystal') { for (const [X, h, w] of [[3, 20, 8], [21, 25, 8], [9, 41, 14]]) for (let i = 0; i < h; i++) { const W = Math.min(w, 2 + i), L = X + (w - W >> 1), y = 46 - h + i; dot(g, L - 1, y, INK, W + 2, 1); for (let x = 0; x < W; x++) dot(g, L + x, y, tone(R, x < W * .28 ? 3.6 : x < W * .6 ? 2.4 - i / h * .4 : 1.1 - i / h * .5, x, y)); } dot(g, 13, 16, '#fff', 1, 9); dot(g, 24, 28, '#fff', 1, 4); }
  else if (kind === 'cactus') { const G = ramp('#4c9450'); for (const [x, y, w, h] of [[12, 12, 8, 33], [3, 20, 6, 11], [6, 27, 8, 5], [23, 15, 6, 13], [18, 24, 8, 5]]) dot(g, x - 1, y - 1, INK, w + 2, h + 1); for (const [x, y, w, h] of [[12, 12, 8, 32], [3, 20, 6, 11], [6, 27, 7, 4], [23, 15, 6, 13], [19, 24, 7, 4]]) for (let i = 0; i < w; i++) dot(g, x + i, y, i % 3 === 2 ? G[1] : i < w / 2 ? G[3] : G[2], 1, h); disc(g, 16, 10, 3, '#e8507c'); dot(g, 14, 8, '#ffc0d0', 2, 2); }
  else if (kind === 'rock') { for (const [x, y, q] of [[21, 38, 8], [12, 34, 11]]) { disc(g, x, y, q + 1, INK); for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (i * i + j * j <= q * q + q * .6) dot(g, x + i, y + j, tone(R, 2 - (i * .8 + j) / q * 1.3 - ((i * 3 + j * 5 + 90) % 11 < 1 ? 1 : 0), x + i, y + j)); } }
  else if (kind === 'candle') { const S = ramp('#e8d4a8'), M = ramp('#a87c34'); stroke(g, 15, 45, 15, 18, 2, M); dot(g, 9, 43, INK, 14, 4); dot(g, 10, 44, M[2], 12, 2); dot(g, 5, 20, INK, 22, 4); dot(g, 6, 21, M[3], 20, 1); dot(g, 6, 22, M[1], 20, 1); for (const [x, h] of [[6, 7], [14, 11], [22, 7]]) { dot(g, x - 1, 20 - h, INK, 6, h); dot(g, x, 21 - h, S[3], 2, h - 1); dot(g, x + 2, 21 - h, S[1], 2, h - 1); dot(g, x, 16 - h, '#ff7a3d', 4, 4); dot(g, x + 1, 14 - h, '#ff7a3d', 2, 3); dot(g, x + 1, 17 - h, '#ffe88a', 2, 3); } }
  return cache[key] = c;
}
function thingArt(g, t, x, y, on, time) {
  const b = Math.round(Math.sin(time / 380) * 2); g.fillStyle = '#10082860'; g.fillRect(x + 1, y + 12, 15, 4);
  const box = (X, Y, w, h, col) => { const R = ramp(col); dot(g, x + X - 1, y + Y - 1, INK, w + 2, h + 2); dot(g, x + X, y + Y, R[2], w, h); dot(g, x + X, y + Y, R[3], w, 1); dot(g, x + X, y + Y, R[3], 1, h); dot(g, x + X + w - 1, y + Y, R[1], 1, h); dot(g, x + X, y + Y + h - 1, R[1], w, 1); };
  if (t === 'way') { // a floating crystal on a stone plinth
    box(1, 9, 14, 5, '#9a94b0'); box(3, 6, 10, 4, '#b4aec8'); const R = ramp(on ? '#ff6a78' : '#7078a0');
    for (let i = 0; i < 20; i++) { const w = Math.min(5, 1 + Math.floor(i < 8 ? i * .75 : (19 - i) * .5)), Y = y - 17 + i + b; dot(g, x + 7 - w, Y, INK, w * 2 + 2, 1); dot(g, x + 8 - w, Y, R[3], w, 1); dot(g, x + 8, Y, R[1], w, 1); dot(g, x + 8 - w, Y, R[4]); }
    if (on) for (let i = 0; i < 3; i++) { const a = time / 500 + i * 2.1; dot(g, Math.round(x + 7 + Math.cos(a) * 9), Math.round(y - 7 + Math.sin(a) * 6), '#ffe8f0', 2, 2); }
  } else if (t === 'wax') { box(4, 3 + b, 7, 9, '#f0dcae'); dot(g, x + 6, y - 3 + b, '#ff7a3d', 3, 5); dot(g, x + 7, y - 5 + b, '#ff7a3d', 1, 2); dot(g, x + 7, y - 1 + b, '#ffe88a', 1, 3); }
  else { const col = t === 'charm' ? '#d8487c' : '#a8642c'; box(1, 5, 14, 9, col); box(1, 0, 14, 6, col); for (const X of [2, 12]) dot(g, x + X, y, '#e0b040', 2, 14); dot(g, x, y + 5, INK, 16, 1); box(6, 4, 4, 5, '#f0c850'); dot(g, x + 7, y + 6, INK, 2, 2); }
}

function house(kind, col) { // 80x80: roof, timbered wall, door and a hanging sign
  const key = 'house' + kind; if (cache[key]) return cache[key];
  const [c, g] = make(80, 80), R = ramp(col), W = ramp('#e8d8b4'), T = ramp('#7c5034'), S = ramp('#9088a0');
  g.fillStyle = '#10082855'; g.fillRect(4, 76, 76, 4);
  dot(g, 5, 38, INK, 70, 40); for (let y = 39; y < 77; y++) for (let x = 6; x < 74; x++) dot(g, x, y, y > 70 ? tone(S, ((x + (y >> 2) * 5) % 9 ? 2 : .6), x, y) : tone(W, 2.4 - (y < 45 ? 1.4 : 0) - x / 90, x, y)); // walls on a stone foot
  for (const x of [6, 26, 50, 70]) { dot(g, x, 39, T[2], 4, 32); dot(g, x, 39, T[3], 1, 32); dot(g, x + 3, 39, T[1], 1, 32); } dot(g, 6, 55, T[1], 20, 2); dot(g, 54, 55, T[1], 18, 2);
  dot(g, 31, 50, INK, 18, 27); dot(g, 32, 51, T[2], 16, 26); for (let x = 32; x < 48; x += 4) dot(g, x, 51, T[1], 1, 26); dot(g, 32, 51, T[3], 16, 1); dot(g, 44, 64, '#ffd84a', 2, 2); dot(g, 30, 77, S[3], 20, 3); dot(g, 30, 79, S[0], 20, 1);
  for (const x of [12, 57]) { dot(g, x - 1, 43, INK, 12, 12); dot(g, x, 44, '#ffdc78', 10, 10); dot(g, x, 44, '#fff4c0', 5, 4); dot(g, x + 4, 44, T[0], 1, 10); dot(g, x, 48, T[0], 10, 1); dot(g, x - 2, 55, T[3], 14, 2); for (let i = 0; i < 5; i++) dot(g, x + i * 2, 53, ['#ff7a8c', '#ffffff', '#ffd84a'][i % 3], 2, 2); }
  for (let y = 0; y < 38; y++) { const w = Math.min(40, 27 + Math.floor(y * .42)), x0 = 40 - w; dot(g, x0 - 1, y + 3, INK, w * 2 + 2, 1); for (let x = 0; x < w * 2; x++) { const row = y >> 2, off = (x + x0 + row * 4) % 8; dot(g, x0 + x, y + 3, tone(R, 3.1 - y / 26 - (y % 4 === 3 ? 1.3 : 0) - (off === 0 ? .9 : 0) - x / w / 4, x, y)); } } // tiled roof
  dot(g, 12, 2, INK, 56, 3); dot(g, 13, 2, R[4], 54, 1); dot(g, 13, 3, R[3], 54, 1); dot(g, 0, 40, INK, 80, 2); dot(g, 57, 0, INK, 10, 12); dot(g, 58, 1, S[2], 8, 10); dot(g, 58, 1, S[3], 3, 10); dot(g, 58, 5, S[1], 8, 1);
  dot(g, 30, 32, INK, 20, 17); dot(g, 31, 33, T[3], 18, 15); dot(g, 32, 34, '#f4e4bc', 16, 13); // sign
  const px = (rows, pal) => rows.split('|').forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) dot(g, 34 + x, 35 + y, pal[ch]); })), P = { k: INK, r: '#d83c4c', b: '#3c68c8', y: '#e8a820', g: '#3c9448', w: '#fff', s: '#8c94ac', n: '#8c5430' };
  px({ guild: 'kkkkkkkkkkkk|krrrrrrrrrrk|krryyyyyyrrk|krryrrrryrrk|krryryyryrrk|krryrrrryrrk|krryyyyyyrrk|.krrrrrrrrk.|..krrrrrrk..|...kkkkkk...', inn: '............|k...........|kk..........|kkkwwwbbbbkk|knkwwbbbbbbk|knnnnnnnnnnk|knnnnnnnnnnk|k..........k|k..........k', smith: '.........kk.|........ksk.|.......ksk..|......ksk...|.....ksk....|.k..ksk.....|.kkksk......|..kkk.......|.knkkk......|kkk.........', market: '....kkkk....|.....nn.....|....kyyk....|...kyyyyk...|..kyykyyyk..|..kykkkyyk..|..kyyykyyk..|..kykkkyyk..|...kkkkkk...', keeper: '..kk...kk...|.krrk.krrk..|..kk...kk...|kk..kkk..kk.|rkkrrrrrkkrk|kkkrrrrrrkkk|..krrrrrrk..|..krrkkrrk..|...kk..kk...', shrine: '.....y......|....yyy.....|.....y......|....kkk.....|....kwk.....|....kwk.....|....kwk.....|..kkkwkkk...|..kyyyyyk...|...kkkkk....', home: '.....kk.....|....krrk....|...krrrrk...|..krrrrrrk..|.krrrrrrrrk.|..kwwwwwwk..|..kwkkwbwk..|..kwkkwwwk..|..kkkkkkkk..', bakery: '............|...kkkkkk...|..kyyyyyyk..|.kyywyywyyk.|kyywyywyyyyk|kyyyyyyyyyyk|knnnnnnnnnnk|.kkkkkkkkkk.' }[kind], P);
  return cache[key] = c;
}
function decor(kind) {
  const key = 'decor' + kind; if (cache[key]) return cache[key]; if (kind === 'tree') return prop('tree', '#46903c', 2);
  const [c, g] = make(32, 48), T = ramp('#8c5a34'), S = ramp('#8c88a4'), M = ramp('#50506c'); g.fillStyle = '#10082855'; g.fillRect(8, 43, 18, 4);
  if (kind === 'lamp') { dot(g, 14, 20, INK, 5, 26); dot(g, 15, 20, M[3], 1, 25); dot(g, 16, 20, M[1], 2, 25); dot(g, 12, 43, INK, 9, 4); dot(g, 13, 44, M[2], 7, 2); dot(g, 11, 8, INK, 11, 13); dot(g, 12, 10, '#ffdc78', 9, 9); dot(g, 14, 12, '#fff8d8', 4, 5); dot(g, 10, 7, INK, 13, 2); dot(g, 13, 5, INK, 7, 2); }
  else if (kind === 'barrel') { // bulging staves, hoops that curve round them, and a lid you can see the top of
    const half = y => 5.6 + 2 * Math.sin((y - 27) / 18 * 3.14), sag = x => Math.round(2 * Math.sqrt(Math.max(0, 1 - ((x - 15.5) / 8) ** 2)));
    for (let p = 0; p < 2; p++) for (let x = 7; x < 25; x++) for (let y = 26; y < 48; y++) { const u = (x - 15.5) / (half(Math.min(45, y - sag(x))) + (p ? 0 : 1)); if (Math.abs(u) > 1 || y - sag(x) > (p ? 44 : 45)) continue; if (!p) { dot(g, x, y, INK); continue; }
      const row = y - sag(x), hoop = row === 30 || row === 31 || row === 40 || row === 41, seam = [-.62, -.2, .24, .66].some(s => Math.abs(u - s) < .07); dot(g, x, y, tone(hoop ? S : T, 3 - (u + .5) ** 2 * 1.5 - (hoop ? .5 : seam ? 1.2 : 0), x, y)); }
    for (let y = 23; y < 31; y++) for (let x = 7; x < 25; x++) { const e = q => ((x - 15.5) / (6 + q)) ** 2 + ((y - 26.5) / (2.5 + q)) ** 2 <= 1; if (e(0)) dot(g, x, y, e(-1) ? T[x % 4 === 3 ? 1 : 2] : T[4]); else if (y < 27 && e(1)) dot(g, x, y, INK); } }
  else if (kind === 'crate') { dot(g, 8, 30, INK, 16, 16); dot(g, 9, 31, T[3], 14, 14); dot(g, 11, 33, T[1], 10, 10); for (let i = 0; i < 10; i++) dot(g, 11 + i, 33 + i, T[3], 2, 1); }
  else if (kind === 'well') { disc(g, 16, 39, 10, INK); for (let y = 32; y < 46; y++) for (let x = 7; x < 26; x++) if ((x - 16) ** 2 + (y - 39) ** 2 * 1.6 < 84) dot(g, x, y, tone(S, 2.6 - (x - 7) / 12, x, y)); disc(g, 16, 36, 6, INK); disc(g, 16, 37, 5, '#3470b8'); for (const x of [6, 24]) { dot(g, x, 16, INK, 3, 24); dot(g, x + 1, 17, T[2], 1, 23); } for (let y = 0; y < 9; y++) { dot(g, 14 - y - 1, 8 + y, INK, 5 + y * 2 + 1, 1); dot(g, 14 - y, 8 + y, T[y % 3 ? 2 : 1], 4 + y * 2, 1); } }
  else { dot(g, 0, 26, INK, 32, 20); dot(g, 1, 34, T[2], 30, 11); dot(g, 1, 34, T[3], 30, 1); for (let x = 0; x < 32; x++) { dot(g, x, 14, (x >> 2) % 2 ? '#e84c5c' : '#fff8e8', 1, 13); dot(g, x, 24, (x >> 2) % 2 ? '#a02c40' : '#d0c4b8', 1, 3); } dot(g, 0, 13, INK, 32, 1); for (let i = 0; i < 7; i++) disc(g, 4 + i * 4, 32, 1, ['#e84c3c', '#f0a030', '#58b048'][i % 3]); }
  return cache[key] = c;
}
function hearthArt(g, x, y, time) { // the great candle in the town square, two tiles wide
  const S = ramp('#f0dcae'), P = ramp('#9088a0'), f = Math.floor(time / 130) % 3;
  g.fillStyle = '#10082860'; g.fillRect(x - 3, y + 10, 38, 7);
  dot(g, x - 1, y + 4, INK, 34, 12); dot(g, x, y + 5, P[2], 32, 9); dot(g, x, y + 5, P[4], 32, 1); dot(g, x, y + 11, P[1], 32, 3); dot(g, x + 4, y - 1, INK, 24, 7); dot(g, x + 5, y, P[3], 22, 5);
  dot(g, x + 7, y - 34, INK, 18, 35); for (let i = 0; i < 16; i++) dot(g, x + 8 + i, y - 33, S[i < 4 ? 4 : i < 8 ? 3 : i < 12 ? 2 : 1], 1, 33); for (const [a, h] of [[8, 12], [13, 7], [20, 16]]) { dot(g, x + a, y - 34, S[4], 3, h); dot(g, x + a, y - 34 + h, S[1], 3, 1); }
  dot(g, x + 15, y - 38, INK, 2, 5); for (const [c, w, h] of [['#ff5a3c', 10, 17], ['#ffa83c', 7, 12], ['#fff0a0', 4, 7]]) for (let i = 0; i < h; i++) { const q = Math.max(1, Math.round(w * Math.sin(Math.min(1, (i + 1) / h * 1.15) * 2.6))), s = i < h * .5 ? [-1, 0, 1][f] : 0; dot(g, x + 16 - (q >> 1) + s, y - 37 - h + i, c, q, 1); }
}

// ---- the overworld: a ground layer, and a layer of treetops and cliffs you can walk behind ----
const CLIFF = [3, 5, 8, 9];
const dusk = c => mix(c, '#30285c', .14), night = (s, i) => mix(s, i ? '#2c1a50' : '#0a0722', i ? .58 : .78);
const PAINTED = [{ g: ['#141030', '#100c28', '#181438'], c: ['#1c1840'], p: '#141030', wall: 'rock' }, ...ZONES.slice(1).map(z => ({ ...z, g: z.g.map(dusk), c: z.c.map(dusk), p: dusk(z.p), sky: z.sky.map(night) }))]; // cell 0 is the empty dark
function paintWorld(W, ZONES = PAINTED) {
  const NH = W.NH, [c, g] = make(N * 16, NH * 16), [top, tg] = make(N * 16, NH * 16), r = rand(7), water = W.water;
  const n1 = (x, y) => Math.sin(x * .061 + Math.sin(y * .047) * 2) + Math.sin(y * .073 + Math.sin(x * .039) * 2);
  const img = g.createImageData(N * 16, NH * 16), px = img.data, tones = ZONES.map(z => z && z.g.map(rgb)), col = Array.from({ length: N * 16 }, (_, x) => Math.sin(x * .039) * 2);
  for (let y = 0, p = 0; y < NH * 16; y++) for (let x = 0, row = Math.sin(y * .047) * 2; x < N * 16; x++, p += 4) { const t = tones[W.zone[(y >> 4) * N + (x >> 4)]], v = Math.sin(x * .061 + row) + Math.sin(y * .073 + col[x]) + (bay(x, y) - .5) * .7, q = t[v > .85 ? 2 : v < -.75 ? 1 : 0]; px[p] = q[0]; px[p + 1] = q[1]; px[p + 2] = q[2]; px[p + 3] = 255; }
  g.putImageData(img, 0, 0);
  const all = f => { for (let i = 0; i < N * NH; i++) f(i, i % N * 16, (i / N | 0) * 16, W.zone[i]); };
  const wood = ramp('#9c6c40'), wet = (i, d) => water[i + d] || (W.path[i + d] && water[i + 2 * d]), plank = (i, d) => wet(i, d) && wet(i, -d); // a road with water on both sides is a bridge
  for (const [q, d] of [[12, 1], [11, 0]]) all((i, X, Y, z) => { if (W.path[i] === 1) disc(g, X + 8, Y + 8, q + (i * 7 % 3 > 1 ? 1 : 0), d ? mix(ZONES[z].p, ZONES[z].g[1], .55) : ZONES[z].p); });
  all((i, X, Y, z) => { const o = ZONES[z], P = ramp(o.p); if ((W.solid[i] && z !== TOWN) || !z) return;
    if (W.path[i] === 2) { const Q = ramp('#a8a0a8'); dot(g, X, Y, Q[1], 16, 16); for (const [a, b, q, h] of [[0, 0, 7, 5], [8, 0, 7, 5], [-4, 6, 7, 4], [4, 6, 7, 4], [12, 6, 4, 4], [0, 11, 7, 4], [8, 11, 7, 4]]) { const k = r(), x = Math.max(0, a); dot(g, X + x, Y + b, mix(Q[2], Q[3], k), q - (x - a), h); dot(g, X + x, Y + b, Q[3], q - (x - a), 1); } return; }
    if (W.path[i] && plank(i, N)) { for (let x = 0; x < 16; x += 4) { dot(g, X + x, Y, wood[2 + (r() * 2 | 0)], 3, 16); dot(g, X + x + 3, Y, wood[0], 1, 16); } for (const [d, y] of [[-N, 0], [N, 13]]) if (water[i + d]) { dot(g, X, Y + y, INK, 16, 3); dot(g, X, Y + y, wood[4], 16, 1); } return; }
    if (W.path[i] && plank(i, 1)) { for (let y = 0; y < 16; y += 4) { dot(g, X, Y + y, wood[2 + (r() * 2 | 0)], 16, 3); dot(g, X, Y + y + 3, wood[0], 16, 1); } for (const [d, x] of [[-1, 0], [1, 13]]) if (water[i + d]) { dot(g, X + x, Y, INK, 3, 16); dot(g, X + x, Y, wood[4], 1, 16); } return; }
    if (W.path[i]) { for (let k = 0; k < 3; k++) { const a = r() * 13 | 0, b = r() * 14 | 0; dot(g, X + a, Y + b + 1, mix(o.p, P[1], .5), 2, 1); dot(g, X + a, Y + b, P[3], 2, 1); } if (r() < .05) { dot(g, X + 5, Y + 7, P[0], 5, 3); dot(g, X + 5, Y + 6, P[1], 4, 3); dot(g, X + 5, Y + 6, P[3], 2, 1); } return; }
    for (let k = 0; k < 4; k++) { const a = r() * 12 | 0, b = r() * 12 | 0, d = mix(o.g[1], INK, .16);
      if (z === 1 || z === 4 || z === 10) { dot(g, X + a, Y + b, d, 1, 2); dot(g, X + a + 1, Y + b + 1, d, 1, 2); dot(g, X + a + 2, Y + b - 1, o.g[2], 1, 3); }
      else if (z === 2 || z === 5) { dot(g, X + a, Y + b, o.g[1], 4, 1); dot(g, X + a + 1, Y + b + 1, o.g[2], 3, 1); }
      else { dot(g, X + a, Y + b, o.g[2], 2, 1); dot(g, X + a + 1, Y + b + 1, d, 2, 1); } }
    if (r() < (z === 1 || z === 10 ? .13 : .04)) { const a = X + 2 + (r() * 8 | 0), b = Y + 3 + (r() * 7 | 0); if (z === 1 || z === 4 || z === 10) { const f = ['#ffffff', '#ffd84a', '#ff8aa8', '#a8b4ff'][r() * 4 | 0]; dot(g, a, b + 2, '#2c6a30', 1, 3); dot(g, a - 1, b, f, 3, 1); dot(g, a, b - 1, f, 1, 3); dot(g, a, b, '#e88a30'); } else { const R = ramp(o.c[0]); dot(g, a, b + 1, INK, 6, 3); dot(g, a, b, R[2], 5, 3); dot(g, a, b, R[4], 2, 1); } } });
  all((i, X, Y, z) => { if (!water[i]) return; const base = z === 4 ? '#3c7068' : z === 6 ? '#8cbce0' : '#3478c0', R = ramp(base);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) dot(g, X + x, Y + y, tone(R, 2 + Math.sin((X + x) / 9 + Math.sin((Y + y) / 6)) * .35 - .3, x, y));
    const land = d => !water[i + d] && W.zone[i + d], bank = ramp(z === 2 ? '#c89c5c' : z === 6 ? '#a8bcd8' : '#7a5a3c'), foam = R[4];
    if (land(-N)) { dot(g, X, Y, bank[2], 16, 3); dot(g, X, Y + 3, bank[1], 16, 3); dot(g, X, Y + 6, INK, 16, 1); for (let x = 0; x < 16; x += 4) dot(g, X + x, Y + 2, bank[0], 1, 4); dot(g, X, Y + 8, foam, 12, 1); }
    if (land(N)) { dot(g, X, Y + 13, foam, 16, 1); dot(g, X, Y + 14, bank[3], 16, 2); } if (land(-1)) { dot(g, X, Y, bank[3], 2, 16); dot(g, X + 2, Y, foam, 1, 16); } if (land(1)) { dot(g, X + 14, Y, bank[1], 2, 16); dot(g, X + 13, Y, foam, 1, 16); } });
  { const q = rand(41); for (let z = 1; z <= 9; z++) { const open = (W.reach[z] || []).filter(i => !W.path[i] && !water[i] && !W.things.some(t => t.y * N + t.x === i)); for (let k = 0; k < 16 && open.length; k++) { const i = open.splice(q() * open.length | 0, 1)[0], c = litterSpr(z, q() * 2 | 0); g.drawImage(c, i % N * 16 - 2, (i / N | 0) * 16 + 14 - c.height + 1); } } }
  const props = [], lights = []; all((i, X, Y, z) => { if (!W.solid[i] || water[i] || W.cover[i] || !z) return; const o = ZONES[z];
    if (CLIFF.includes(z)) {
      const R = ramp(o.c[0]), sol = d => i + d < 0 || i + d >= N * NH || (W.solid[i + d] && !water[i + d] && !W.cover[i + d]), up = sol(-N), tops = z === 9 ? 1 : 3;
      dot(g, X, Y, R[tops], 16, 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = n1(X * 2 + x * 2, Y * 2 + y * 2) + bay(x, y) - .5; if (v > 1 || v < -1) dot(g, X + x, Y + y, mix(R[tops], v > 0 ? R[4] : R[0], .22)); }
      if (!up) { dot(g, X, Y, INK, 16, 1); dot(g, X, Y + 1, R[4], 16, 1); } if (!sol(-1)) { dot(g, X, Y, INK, 1, 16); dot(g, X + 1, Y, R[4], 1, 16); } if (!sol(1)) { dot(g, X + 15, Y, INK, 1, 16); dot(g, X + 14, Y, R[1], 1, 16); }
      if (!sol(N)) { // the rock face, two tiles tall where there is room behind it
        const h = up ? 25 : 12, y0 = Y + 16 - h;
        for (let y = 0; y < h; y++) for (let x = 0; x < 16; x++) { const brick = z === 9, col = brick ? ((y >> 2) % 2 * 4 + X + x) % 8 === 0 || y % 4 === 0 ? 0 : 1.7 : 1.9 + Math.sin((X + x) * 1.1 + Math.sin(y * .5 + X) * 1.2) * .9; dot(g, X + x, y0 + y, tone(R, col - y / h * .9, x, y)); }
        dot(g, X, y0 - 1, R[4], 16, 2); dot(g, X, y0 + 1, R[0], 16, 1); dot(g, X, Y + 15, INK, 16, 1); if (!sol(-1)) dot(g, X, y0, INK, 1, h); if (!sol(1)) dot(g, X + 15, y0, INK, 1, h); g.fillStyle = '#10082855'; g.fillRect(X, Y + 16, 16, 5);
      }
      if (!sol(N) || !sol(1) || r() > (z === 9 ? .2 : z === 5 ? .16 : .09)) return;
    }
    // low bushes in front of people, so you can see them
    const seed = r() * 4 | 0, k = W.things.some(t => t.t === 'npc' && i % N - t.x >= -1 && i % N - t.x <= 1 && (i / N | 0) - t.y >= 1 && (i / N | 0) - t.y <= 2) ? prop('bush', o.c[0], seed) : prop(o.wall, o.c[0], seed); props.push([k, X - 8, Y]); if ((z === 9 || z === 7) && r() < .5) lights.push([X + 8, Y - (z === 9 ? 14 : 4), z]); });
  for (const [k, X, Y] of props) { g.drawImage(k, 0, 32, 32, 16, X, Y, 32, 16); tg.drawImage(k, 0, 0, 32, 32, X, Y - 32, 32, 32); }
  const stamp = (k, X, Y, over) => { g.drawImage(k, 0, over, k.width, k.height - over, X, Y + over, k.width, k.height - over); tg.drawImage(k, 0, 0, k.width, over, X, Y, k.width, over); };
  for (const t of W.built) t.t === 'house' ? stamp(house(t.k, HOUSES[t.k]), t.x * 16, t.y * 16 - 64, 32) : stamp(decor(t.k), t.x * 16 - 8, t.y * 16 - 32, 32);
  for (const t of W.things) if (t.t === 'mark') { const k = placeSpr(t.p), X = t.x * 16 - 2, Y = t.y * 16 + 15 - k.height; g.fillStyle = '#10082860'; g.fillRect(X + 3, t.y * 16 + 11, 47, 6); stamp(k, X, Y, k.height - 28); }
  return { ground: c, top, water, lights };
}

// ---- battle backdrop ----
function paintArena(z, w, h) {
  const o = PAINTED[z], [c, g] = make(w, h), r = rand(z * 9), hz = Math.round(h * .42), A = rgb(o.sky[0]), B = rgb(o.sky[1]);
  for (let y = 0; y < hz; y++) for (let x = 0; x < w; x++) { const t = Math.max(0, Math.min(1, Math.floor(y / hz * 9 + bay(x, y)) / 9)); g.fillStyle = `rgb(${A.map((v, i) => v + (B[i] - v) * t | 0)})`; g.fillRect(x, y, 1, 1); }
  for (let i = 0; i < 40; i++) dot(g, r() * w | 0, r() * hz * .7 | 0, r() < .25 ? '#fff4d8' : '#8c80b8');
  if (z > 7) { for (let i = 0; i < 60; i++) dot(g, r() * w | 0, r() * hz * .8 | 0, r() < .2 ? '#fff' : '#b8a8d8'); disc(g, Math.round(w * .5), Math.round(hz * .35), 11, '#f8d8c8'); disc(g, Math.round(w * .5) + 4, Math.round(hz * .35) - 2, 9, '#e0a8a0'); }
  else for (let k = 0; k < 6; k++) { const x = r() * w | 0, y = hz * (.12 + r() * .4) | 0; for (let i = 0; i < 6; i++) { const q = 3 + r() * 4 | 0, X = x + i * 5; disc(g, X, y + 1, q, mix(o.sky[1], o.sky[0], .3)); disc(g, X - 1, y - 1, q - 1, mix(o.sky[1], '#c8b8e8', .22)); } }
  [[.3, .55, 34], [.17, .2, 20]].forEach(([a, haze, f], k) => { const R = ramp(mix(o.c[0], o.sky[1], haze)), H = x => { const p = (x / f + z * .37 + k * .5) % 1; return Math.round(h * a * (.45 + .55 * (p < .5 ? p * 2 : 2 - p * 2)) + Math.sin(x * 1.7) * 1.5); }; for (let x = 0; x < w; x++) { const t = H(x), l = H(x + 1) >= t; for (let y = 0; y < t; y++) dot(g, x, hz - t + y, tone(R, (l ? 2.6 : 1.1) - y / t * .5 + (y < 4 && z !== 5 ? 1 : 0), x, y)); } });
  for (let y = hz; y < h; y++) { const d = (y - hz) / (h - hz); for (let x = 0; x < w; x++) dot(g, x, y, o.g[(v => v > .55 ? 2 : v < -.4 ? 1 : 0)(Math.sin(x / (9 + d * 26) + Math.sin(y / (2 + d * 7)) * 2) * .8 + (bay(x, y) - .5) * .8 - (d < .1 ? .7 : 0))]); }
  for (let i = 0; i < w * h / 300; i++) { const y = hz + 10 + r() * (h - hz - 10) | 0, x = r() * w | 0; dot(g, x, y, mix(o.g[1], INK, .2), 2 + r() * 3 | 0, 1); dot(g, x + 1, y - 1, o.g[2], 2, 1); }
  for (let x = -20; x < w; x += (z === 9 ? 34 : 13) + r() * 13) g.drawImage(prop(z === 9 ? 'candle' : z === 5 && r() < .5 ? 'rock' : o.wall, o.c[0], r() * 4 | 0), x | 0, hz - 40 + (r() * 7 | 0));
  return c;
}

// ---- candlelight: soft pools of light in dithered steps, so the glow is pixel art too ----
function pool(r, col) {
  const key = 'pool' + r + col; if (cache[key]) return cache[key];
  const [c, g] = make(r * 2, r * 2), im = g.createImageData(r * 2, r * 2), C = rgb(col);
  for (let y = 0, p = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++, p += 4) { const d = Math.hypot(x + .5 - r, y + .5 - r) / r, v = d >= 1 ? 0 : Math.min(1, (1 - d) ** 1.15 * 1.35); im.data[p] = C[0]; im.data[p + 1] = C[1]; im.data[p + 2] = C[2]; im.data[p + 3] = Math.min(1, Math.floor(v * 7 + bay(x, y)) / 7) * 255; }
  g.putImageData(im, 0, 0); return cache[key] = c;
}
const NIGHT = { 1: '#4a5494', 2: '#46589c', 3: '#5e4474', 4: '#34525e', 5: '#6c4864', 6: '#5468a8', 7: '#5c4088', 8: '#34366c', 9: '#4a2846' };
const [mask, mg] = make(1, 1);
function shine(g, x, y, w, h, amb, L) { // darken everything, then let each lamp in L push the dark back: [x, y, radius, colour, strength]
  if (mask.width !== w || mask.height !== h) { mask.width = w; mask.height = h; }
  mg.globalCompositeOperation = 'source-over'; mg.globalAlpha = 1; mg.fillStyle = `rgb(${amb.map(Math.round)})`; mg.fillRect(0, 0, w, h); mg.globalCompositeOperation = 'lighter';
  const draw = (t, k, ox, oy) => { for (const [X, Y, r, col, s] of L) if (X + r > x && X - r < x + w && Y + r > y && Y - r < y + h) { t.globalAlpha = Math.min(1, s * k); t.drawImage(pool(r, col), Math.round(X - r - ox), Math.round(Y - r - oy)); } };
  draw(mg, 1, x, y); mg.globalAlpha = 1; mg.globalCompositeOperation = 'darken'; mg.fillStyle = '#ffdfb4'; mg.fillRect(0, 0, w, h); // never brighter than candlelight
  g.globalCompositeOperation = 'multiply'; g.drawImage(mask, x, y); g.globalCompositeOperation = 'lighter'; draw(g, .06, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
}
