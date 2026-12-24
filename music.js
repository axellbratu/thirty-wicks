// The soundtrack: original tunes written as notes, played live by a small synthesiser with a console-style echo.
// A tune is 8th notes: k = beats of an 8th per bar, ch = one chord a bar, mel = the melody (note-length, r = rest).
const TUNES = {
  town: { k: 6, ch: 'F C Dm Am Bb F Gm C F C Dm Am Bb C F F Dm Am Bb F Gm Dm Bb C',
    mel: 'C5-2 F5-2 A5-2 G5-4 E5-2 F5-2 D5-2 A4-2 C5-6 Bb4-2 D5-2 F5-2 A5-3 G5-1 F5-2 G5-2 F5-2 D5-2 E5-6 C5-2 F5-2 A5-2 C6-4 G5-2 A5-2 F5-2 D5-2 E5-4 C5-2 D5-2 F5-2 Bb5-2 A5-2 G5-2 E5-2 F5-6 r-6 A5-4 D5-2 C5-4 E5-2 D5-2 F5-2 D5-2 C5-6 Bb4-2 D5-2 G5-2 F5-4 A5-2 G5-3 F5-1 D5-2 E5-4 C5-2' },
  field: { k: 8, ch: 'Am G F G Am G F E C G Am F C G F E',
    mel: 'A4-2 C5-2 E5-3 D5-1 B4-4 G4-2 B4-2 C5-2 A4-2 F5-3 E5-1 D5-6 r-2 A4-2 C5-2 E5-3 D5-1 G5-4 D5-2 B4-2 C5-3 D5-1 C5-2 A4-2 B4-6 r-2 G5-4 E5-2 C5-2 D5-4 B4-2 G4-2 A4-2 C5-2 E5-2 A5-2 A5-2 G5-2 F5-4 E5-4 G5-2 E5-2 D5-3 E5-1 D5-2 B4-2 C5-2 A4-2 F5-2 A5-2 G#5-6 r-2' },
  mire: { k: 8, ch: 'Gm9 Gm9 Am9 Am9 Gm9 Gm9 Am9 Am9 Bbmaj7 Bbmaj7 Am9 Am9 Gm9 Gm9 A7 A7', // the home chord never arrives, so it never feels safe
    mel: 'r-4 D5-2 F5-2 A5-6 G5-2 E5-8 r-4 C5-2 E5-2 D5-3 Bb4-1 A4-4 r-4 Bb4-2 D5-2 C5-4 E5-4 G5-8 F5-4 D5-4 A5-4 F5-4 E5-6 C5-2 B4-8 Bb4-2 D5-2 F5-2 A5-2 G5-8 E5-4 C#5-4 A4-8' },
  cold: { k: 8, ch: 'Em Cmaj7 G D Em Cmaj7 Am B C D Em Em C D B B',
    mel: 'B4-2 E5-2 G5-4 G5-2 E5-2 B4-4 D5-2 G5-2 B5-4 A5-6 r-2 G5-2 F#5-2 E5-2 B4-2 C5-2 E5-2 G5-4 A5-2 G5-2 E5-2 C5-2 D#5-8 E5-3 G5-1 C6-4 A5-2 B5-2 F#5-4 G5-8 r-4 B4-2 D5-2 E5-3 G5-1 C6-4 D6-2 C6-2 A5-4 B5-8 r-8' },
  desert: { k: 8, ch: 'D Eb D Cm D Eb Cm D Gm Gm D D Cm Eb D D',
    mel: 'D5-3 Eb5-1 F#5-4 G5-2 F5-2 Eb5-4 D5-2 A4-2 D5-2 F#5-2 G5-2 Eb5-2 C5-4 A5-3 G5-1 F#5-2 D5-2 Bb5-2 A5-2 G5-4 Eb5-2 D5-2 C5-2 Eb5-2 D5-8 Bb5-2 A5-2 G5-2 D5-2 G5-6 r-2 F#5-2 G5-2 A5-4 F#5-8 G5-2 Eb5-2 C5-2 Eb5-2 G5-4 Bb5-4 A5-4 F#5-4 D5-8' },
  court: { k: 6, ch: 'Cm G Bb F Ab Eb Fm G Cm Ab Fm G Cm Ab Db G',
    mel: 'C5-4 Eb5-2 D5-4 B4-2 Bb4-2 D5-2 F5-2 A5-4 F5-2 Ab5-2 G5-2 Eb5-2 G5-4 Bb4-2 C5-2 F5-2 Ab5-2 G5-6 G5-2 C6-4 C6-2 Bb5-2 Ab5-2 Ab5-4 F5-2 D5-4 G5-2 Eb5-2 G5-2 C6-2 Eb6-4 C6-2 Db6-2 Ab5-2 F5-2 D5-2 B4-4' },
  boss: { k: 8, ch: 'Am Am F G Am Am F E Dm G C F Dm E Am Am',
    mel: 'A4-1 C5-1 E5-2 D5-1 C5-1 D5-2 E5-3 A5-1 G5-2 E5-2 F5-2 E5-1 D5-1 C5-2 A4-2 B4-2 D5-2 G5-4 A5-2 G5-1 E5-1 D5-2 C5-2 E5-4 r-2 A4-1 B4-1 C5-2 D5-2 F5-2 A5-2 G#5-6 r-2 F5-3 E5-1 D5-2 A5-2 G5-4 B4-2 D5-2 E5-3 D5-1 C5-2 G5-2 A5-4 F5-4 D5-2 F5-2 A5-2 D6-2 B5-4 G#5-4 A5-6 r-2 r-8' },
  dark: { k: 8, ch: 'Cm Cm Ab G Cm Cm Db G Fm Bb Eb Ab Fm G Cm Cm',
    mel: 'C5-1 Eb5-1 G5-2 F5-1 Eb5-1 F5-2 G5-3 C6-1 Bb5-2 G5-2 Ab5-2 G5-1 F5-1 Eb5-2 C5-2 D5-2 F5-2 B5-4 C6-2 Bb5-1 G5-1 F5-2 Eb5-2 G5-6 r-2 Ab5-2 F5-2 Db5-2 F5-2 D5-2 G5-2 B5-4 Ab5-3 G5-1 F5-2 C6-2 Bb5-4 F5-2 D5-2 G5-3 F5-1 Eb5-2 Bb5-2 C6-4 Ab5-4 F5-2 Ab5-2 C6-2 F6-2 D6-4 B5-4 C6-8 r-8' },
};
// How each place plays its tune: q = 8ths a minute, tr = semitones, v = lead voice, ac = accompaniment, dr = drums per bar in 16ths (k kick, s snare, h hat)
const PLACES = {
  camp: { t: 'town', q: 128, tr: -5, v: 'bell', ac: 'slow' }, 10: { t: 'town', q: 186, tr: 0, v: 'flute', ac: 'waltz' },
  1: { t: 'field', q: 208, tr: 0, v: 'flute', ac: 'harp', dr: 'k...h...k.k.h...' }, 2: { t: 'cold', q: 200, tr: 0, v: 'reed', ac: 'harp', dr: 'k...h.h.k...h...' },
  3: { t: 'desert', q: 224, tr: 0, v: 'reed', ac: 'march', dr: 'k..kh.k.k..kh.h.' }, 4: { t: 'mire', q: 164, tr: 0, v: 'bell', ac: 'harp' },
  5: { t: 'desert', q: 196, tr: -3, v: 'flute', ac: 'harp', dr: 'k..k..h.k...h.h.' }, 6: { t: 'cold', q: 148, tr: -2, v: 'bell', ac: 'slow' },
  7: { t: 'mire', q: 188, tr: 3, v: 'reed', ac: 'harp', dr: 'k.......h.......' }, 8: { t: 'court', q: 150, tr: -3, v: 'string', ac: 'slow' }, 9: { t: 'court', q: 172, tr: 0, v: 'organ', ac: 'waltz', dr: 'k...h...h...' },
  boss: { t: 'boss', q: 312, tr: 0, v: 'reed', ac: 'drive', dr: 'k.hhs.h.k.hks.h.' }, dark: { t: 'dark', q: 330, tr: 0, v: 'organ', ac: 'drive', dr: 'k.hks.hkk.hks.kh' },
};
const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pitch = n => { const [, l, a, o] = /^([A-G])(#|b)?(\d)?/.exec(n); return NOTE[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0) + 12 * (+(o || 0) + 1); };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m9: [0, 3, 7, 10, 14] };
const readChord = c => { const [, r, q] = /^([A-G][#b]?)(.*)$/.exec(c); return { root: pitch(r + '2'), iv: QUAL[q] }; };
const readTune = t => { let at = 0; const mel = {}; t.mel.split(' ').forEach(x => { const [n, l] = x.split('-'); if (n !== 'r') mel[at] = [pitch(n), +l]; at += +l; }); return { k: t.k, ch: t.ch.split(' ').map(readChord), mel, len: at }; };

function makeBand(ac) {
  const Q = Object.fromEntries(Object.entries(TUNES).map(([k, t]) => [k, readTune(t)])), gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const out = gain(1, ac.destination), lim = ac.createDynamicsCompressor(); lim.connect(out);
  const vol = gain(0, lim), dim = ac.createBiquadFilter(); dim.type = 'lowpass'; dim.frequency.value = 9000; dim.connect(vol);
  const wet = gain(.3, dim), echo = ac.createDelay(1), back = gain(.38, echo), soft = ac.createBiquadFilter(); echo.delayTime.value = .27; soft.type = 'lowpass'; soft.frequency.value = 2400; echo.connect(soft); soft.connect(back); soft.connect(wet);
  const wave = a => ac.createPeriodicWave(new Float32Array(a.length), new Float32Array(a)), WAVE = {
    flute: wave([0, 1, .18, .1, .03]), reed: wave([0, 1, .7, .3, 0, -.18, -.22, -.12, 0, .1, .08]), string: wave([0, 1, .5, .34, .24, .18, .13, .1, .08]), organ: wave([0, 1, .8, .1, .5, 0, .1, 0, .3]),
    harp: wave([0, 1, .35, .22, .06, .04]), bell: wave([0, 1, 0, .12, .3, 0, 0, .1]), bass: wave([0, 1, .4, .25, .1]) };
  const hiss = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate); { const d = hiss.getChannelData(0); let x = 7; for (let i = 0; i < d.length; i++) { x = x * 16807 % 2147483647; d[i] = x / 1073741823 - 1; } }
  const ENV = { flute: [.04, .8], reed: [.02, .7], string: [.16, .9], organ: [.03, .9], harp: [.004, 0], bell: [.003, 0], bass: [.008, .55], pad: [.35, .9] }; // attack, held level (0 = plucked)
  function note(v, p, at, len, vel, bus, rev = 1) {
    const o = ac.createOscillator(), g = ac.createGain(), [a, hold] = ENV[v], f = 440 * 2 ** ((p - 69) / 12), end = at + (hold ? len + .09 : Math.max(len, v === 'bell' ? 1.5 : .7));
    o.setPeriodicWave(WAVE[v === 'pad' ? 'string' : v]); o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vel, at + a);
    if (hold) { g.gain.setTargetAtTime(vel * hold, at + a, .12); g.gain.setTargetAtTime(0, at + Math.max(a, len - .03), .035); } else g.gain.exponentialRampToValueAtTime(.0004, end);
    if (hold && len > .45 && v !== 'bass') { const l = ac.createOscillator(), d = gain(0, o.detune); l.frequency.value = 5.2; d.gain.setValueAtTime(0, at + .18); d.gain.linearRampToValueAtTime(11, at + .5); l.connect(d); l.start(at); l.stop(end + .2); }
    o.connect(g); g.connect(bus.dry); if (rev) g.connect(bus.wet); o.start(at); o.stop(end + .2);
  }
  function drum(c, at, vel, bus) {
    const g = ac.createGain(); g.connect(bus.dry); g.gain.setValueAtTime(vel, at);
    if (c === 'k') { const o = ac.createOscillator(); o.frequency.setValueAtTime(130, at); o.frequency.exponentialRampToValueAtTime(42, at + .11); g.gain.exponentialRampToValueAtTime(.001, at + .2); o.connect(g); o.start(at); o.stop(at + .22); return; }
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), d = c === 's' ? .15 : .045; n.buffer = hiss; f.type = c === 's' ? 'bandpass' : 'highpass'; f.frequency.value = c === 's' ? 1900 : 7000; g.gain.setValueAtTime(vel * (c === 's' ? .8 : .35), at); g.gain.exponentialRampToValueAtTime(.001, at + d); n.connect(f); f.connect(g); n.start(at); n.stop(at + d + .02);
  }
  let cur = null, state = { fight: false, tier: 0 };
  function eighth(s, i, at) { // everything that starts on one 8th note
    const { P, Q: q, bus } = s, d = 60 / P.q, bar = i / q.k | 0, u = i % q.k, C = q.ch[bar % q.ch.length], r = C.root + P.tr, tones = [0, 1, 2, 3, 4, 5, 6].map(n => r + 24 + C.iv[n % Math.min(4, C.iv.length)] + 12 * (n / Math.min(4, C.iv.length) | 0)), top = C.iv.length > 4 ? r + 24 + C.iv[4] : null;
    const pass = i / q.len | 0, m = q.mel[i % q.len], low = state.tier === 2 && P.t !== 'boss' && P.t !== 'dark';
    if (m && !(pass % 3 === 2 && P.ac === 'harp' && bar % q.ch.length < 8)) note(P.v, m[0] + P.tr, at, m[1] * d * .94, P.v === 'bell' ? .15 : P.v === 'flute' ? .13 : .115, bus);
    if (m && pass % 2 === 1 && m[1] > 2) note('harp', m[0] + P.tr - 12, at + d, d, .05, bus); // a quiet answer on repeats
    if (P.ac === 'harp') { const n = [0, 1, 2, 3, 4, 3, 2, 1][u]; note('harp', n === 4 && top ? top : tones[n], at, d, u ? .06 : .085, bus); if (u === 0) note('bass', r, at, d * 3, .17, bus, 0); if (u === 5) note('bass', r + 7, at, d * 2, .11, bus, 0); }
    if (P.ac === 'waltz') { if (!u) note('bass', r, at, d * 2, .17, bus, 0); else if (u % 2 === 0) for (const n of [0, 1, 2]) note('harp', tones[n], at, d, .042, bus); }
    if (P.ac === 'slow') { if (u % 2 === 0) note('harp', tones[[0, 2, 3, 1][u / 2 % 4]], at, d * 2, .07, bus); if (!u) note('bass', r, at, d * q.k * .9, .12, bus, 0); }
    if (P.ac === 'march') { note('bass', r + (u === 3 || u === 7 ? 7 : 0), at, d * .7, u % 4 ? .1 : .17, bus, 0); if (u % 4 === 2) for (const n of [0, 1, 2]) note('harp', tones[n], at, d, .05, bus); }
    if (P.ac === 'drive') { note('bass', r + [0, 0, 12, 0, 0, 12, 0, 7][u], at, d * .75, .17, bus, 0); note('harp', tones[[2, 3, 4, 3, 2, 3, 4, 5][u]], at, d, .045, bus); }
    if (!u) for (const n of [0, 1, 2]) note('pad', tones[n], at, d * q.k * .96, .022, bus);
    const own = P.dr || '', hot = state.fight && P.ac !== 'drive', line = hot ? 'k.h.s.hkk.h.s.h.'.slice(0, q.k * 2) : own; // a fight brings the drums in without changing the tune
    for (const j of [0, 1]) { const c = line[(u * 2 + j) % (line.length || 1)]; if (c && c !== '.') drum(c, at + j * d / 2, hot ? .3 : P.ac === 'drive' ? .28 : .15, bus); }
    if (hot && u % 2 === 0) note('bass', r + (u === 4 ? 12 : 0), at, d * .8, .12, bus, 0);
    if (low && !u) { drum('k', at, .4, bus); drum('k', at + d * .8, .26, bus); } // a heartbeat once the wick is nearly gone
  }
  function run() {
    const now = ac.currentTime; if (!cur) return; if (cur.at < now - .3) cur.at = now + .05; // after a pause, carry on from here
    while (cur.at < now + .3) { eighth(cur, cur.i++, cur.at); cur.at += 60 / cur.P.q; }
  }
  return {
    out: lim, run, eighth, bus: () => ({ dry: dim, wet: echo }), Q,
    play(id) { if (cur?.id === id) return; const t = ac.currentTime; if (cur) { const b = cur.bus; b.dry.gain.setTargetAtTime(0, t, .25); b.wet.gain.setTargetAtTime(0, t, .25); setTimeout(() => { b.dry.disconnect(); b.wet.disconnect(); }, 2500); }
      const P = PLACES[id]; cur = { id, P, Q: Q[P.t], i: 0, at: t + (cur ? .35 : .1), bus: { dry: gain(1, dim), wet: gain(1, echo) } }; },
    mood(fight, tier) { if (state.tier !== tier || state.fight !== fight) dim.frequency.setTargetAtTime([9000, 5200, 2600][tier] * (fight ? 1.6 : 1), ac.currentTime, .6); state = { fight, tier }; },
    volume(v) { vol.gain.setTargetAtTime(v, ac.currentTime, .15); },
  };
}
if (typeof module !== 'undefined') module.exports = { TUNES, PLACES, readTune };
