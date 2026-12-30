// Scoring, the daily seven, and reading what people type. No page code in here, so check.js can run it.
const LEN = 7, TIERS = [['Miss', 0], ['Cold', 35], ['Warm', 64], ['Close', 87], ['Dialed', 100]];
const tierOf = p => p >= 100 ? 4 : p >= 87 ? 3 : p >= 64 ? 2 : p >= 35 ? 1 : 0;
const sinkFor = s => Math.round(Math.min(108, Math.max(0, (s - 3) * 4)));

// a year or number question; the public copy packs the whole question into the round, so changing the sheet never changes a flight already dealt
const item = r => r.x || (r.k === 'year' ? YEARS : NUMS)[r.i], inUnit = (u, v) => typeof u === 'function' ? u(v) : (n => !u ? n : /^(US|A)?\$$/.test(u) ? u + n : n + ' ' + u)(v >= 1e6 ? big(v) : plain(v));
const listOf = r => { const s = SC[r.sc], l = r.d ? CATS[r.c].all.filter(x => x[4] && x[4] <= r.d) : CATS[r.c].all; const out = s ? l.filter(s[1]) : l; return out.length || !r.d || r.t == null ? out : CATS[r.c].all; }; // a round already flown still shows if its devices have since left the sheet
const gap = (v, t) => Math.abs(Math.log(v / t));
// Half for how close the value is, half for how many answers on the list were closer. The best one there is counts as Dialed.
function scoreName(r, v) {
  const l = listOf(r), d = gap(v, r.t), closer = l.filter(x => gap(x[1], r.t) < d - 1e-9).length;
  if (d <= .01 || !closer) return 100;
  const p = Math.round(50 * Math.exp(-1.5 * d) + 50 * (1 - closer / (l.length - 1)));
  return Math.min(d > Math.LN2 ? 34 : 99, p);
}
function scoreNum(r, v) {
  if (r.k === 'year') { const n = Math.abs(v - item(r)[1]); return n ? Math.round(100 * Math.exp(-.043 * n)) : 100; }
  if (!(v > 0)) return 0;
  const d = gap(v, item(r)[1]); return d <= .01 ? 100 : Math.min(99, Math.round(100 * Math.exp(-1.5 * d)));
}

// ---- choosing rounds. The same seed always gives the same flight.
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
function shuffle(a, r) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function aim(c, rnd, d) {
  let scopes = CATS[c].scopes.filter(sc => listOf({ c, sc, d }).length > 8), out; const C = CATS[c]; if (!scopes.length) scopes = [''];
  for (let n = 0; n < 80; n++) {
    const sc = scopes[Math.floor(rnd() * scopes.length)], v = listOf({ c, sc, d }).map(x => x[1]).sort((a, b) => a - b), at = q => v[Math.round(q * (v.length - 1))], lo = Math.log(at(.05)), hi = Math.log(at(.95));
    const t = +(Math.round(Math.exp(lo + rnd() * (hi - lo)) / C.step) * C.step).toFixed(1), g = v.map(x => gap(x, t)), m = Math.min(...g);
    out = { k: 'name', c, sc, t, d };
    // a good target has an answer nearby, but not half the list sitting on it
    if (m < .05 && g.filter(x => x <= Math.max(.01, m + 1e-9)).length <= Math.max(3, v.length * .06)) return out;
  }
  return out;
}
// n: the day. A long shuffled run each of topics, years and numbers, so nothing comes back until its run is used up.
const pick = (l, k, per, salt) => { const out = []; for (let j = 0; j < per; j++) { const i = k * per + j, round = Math.floor(i / l.length); out.push(shuffle(l, seeded(round * 7919 + salt))[i % l.length]); } return out; };

// ---- reading a name
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\+/g, ' plus ').replace(/\bsaint\b/g, 'st').replace(/\bmt\b/g, 'mount').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const drop = (s, w) => { const r = s.split(' ').filter(x => !w.includes(x)); return (r.length ? r : s.split(' ')).join(''); };
const key = s => drop(norm(s), ['samsung', 'galaxy', 'z', '5g', '4g', 'lte', 'the', 'a']), bare = s => key(s).replace(/^(tab|watch|buds)(?=.)/, '');
const FIRST = { fold1: 'fold', flip1: 'flip', note1: 'note', s1: 's', galaxys: 's', galaxynote: 'note' };
function exact(l, text) { let k = key(text); if (!k) return null; k = FIRST[k] || k; const a = l.find(x => key(x[0]) === k); if (a) return a; const b = l.filter(x => bare(x[0]) === k); return b.length === 1 ? b[0] : null; }
function suggest(l, text, max = 6) {
  const k = key(text); if (!k) return [];
  const rank = x => { const a = key(x[0]), b = bare(x[0]); return a === k ? 0 : a.startsWith(k) ? 1 : b.startsWith(k) ? 2 : a.includes(k) ? 3 : 9; };
  return l.map(x => [rank(x), x]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1][0].length - b[1][0].length || a[1][0].localeCompare(b[1][0])).slice(0, max).map(x => x[1]);
}
function dist(a, b) { let q, r = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const s = [i]; for (let j = 1; j <= b.length; j++) { s[j] = Math.min(r[j] + 1, s[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); if (q && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) s[j] = Math.min(s[j], q[j - 2] + 1); } q = r; r = s; } return r[b.length]; }
// near misses in spelling, never in the digits
function nearly(l, text) { const k = key(text), d = s => (s.match(/\d+/g) || []).join('-'); return l.map(x => { const a = key(x[0]); return [d(a) === d(k) ? dist(k, a) : 99, x]; }).filter(([n, x]) => n <= (Math.min(k.length, key(x[0]).length) >= 9 ? 2 : k.length >= 5 ? 1 : 0)).sort((a, b) => a[0] - b[0]).slice(0, 3).map(x => x[1]); }

// ---- reading a number: "2.5k", "$1,200", "8 billion", "26 km". A bare m means million only when the answer runs to millions, otherwise metres.
function readNum(s, huge, unit) {
  s = s.toLowerCase().trim(); if (typeof unit === 'string' && unit && !(huge && unit.length < 2) && s.endsWith(unit.toLowerCase())) s = s.slice(0, -unit.length);
  const m = s.replace(/(\d)\s*k(?=\s|$)/, '$1thousand').replace(/[,$\s~]|^us|^au|about/g, '').match(/^(\d*\.?\d+)(thousand|million|billion|mil|bn|k(?!m)|b|m)?(km²|km2|m²|m2|km|mm|mah|mp|kg|g|w|m|years?(?:old)?|inch(?:es)?|people|folds|dollars|watts?|shops|hz|days?|times|x)?$/); if (!m) return null;
  let u = m[2] || ''; if (u === 'm' && !huge) u = '';
  const v = parseFloat(m[1]) * ({ t: 1e3, k: 1e3, m: 1e6, b: 1e9 }[u[0]] || 1); return isFinite(v) && v > 0 ? v : null;
}
