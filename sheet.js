// Questions and answers come from a Google Sheet, so an edit there reaches the game without a new version of the page.
// If the sheet can't be read, the last copy this browser saw is used, and failing that the one saved in data.js (FEED).
const SHEET = (() => {
  const URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQC8VGWSye0sct8HwYwcr9FduRGxKafC03621II2RKQy4VCBDr7jyWWFqedUmUqzx_UIqtjZ1yBu8CQ/pub?gid=1784026955&single=true&output=csv', KEEP = 'foldish-sheet', TYPE = { 'S series': 'S', Note: 'N', Foldable: 'Z', 'A series': 'A', XCover: 'X', Tablet: 'T', Watch: 'W', 'Buds or ring': 'B' };
  const TOP = 'Year no,Question,Answer,Fact,Source,From,Number no,Question,Answer,Unit,Fact,Source,From,Device,Type,Year,Weight,Battery,Screen,Thickness,Price,Screen repair,Camera repair,From';
  // which column feeds which topic, for phones, tablets, watches and the rest. Columns count from the weight.
  const USES = { T: { tgram: 0, tmah: 1, screen: 2, price: 4, tscr: 5 }, W: { wmah: 1, screen: 2, price: 4 }, B: { price: 4 } }, PHONE = { gram: 0, mah: 1, screen: 2, thin: 3, price: 4, scr: 5, cam: 6 };
  let free = () => true, got = 0, job = null, old = null;
  function csv(s) {
    const rows = [[]]; let c = '', q = false;
    for (let i = 0; i < s.length; i++) {
      const x = s[i]; if (q) { if (x !== '"') c += x; else if (s[i + 1] === '"') { c += x; i++; } else q = false; continue; }
      if (x === '"') q = true; else if (x === ',') { rows.at(-1).push(c); c = ''; } else if (x === '\n') { rows.at(-1).push(c); c = ''; rows.push([]); } else if (x !== '\r') c += x;
    }
    rows.at(-1).push(c); return rows.map(r => r.map(v => v.replace(/\u00a0/g, ' ').trim()));
  }
  const num = s => /^\d*\.?\d+$/.test((s || '').replace(/,/g, '')) ? +s.replace(/,/g, '') : null;
  const day = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? Math.max(1, Math.round((Date.UTC(m[1], m[2] - 1, m[3]) - Date.UTC(2026, 11, 30)) / 864e5) + 1) : null; };
  // { Y, N: questions, each kept at its own number less one, so a removed question leaves a gap; D: topic -> devices }
  function read(text) {
    const [h, ...rows] = csv(text); if (h?.slice(0, 24).join() !== TOP) return null;
    const Y = [], N = [], D = {}, seen = new Set(); for (const k in CATS) D[k] = [];
    for (const r of rows) {
      const y = num(r[0]), n = num(r[6]), a = num(r[2]), b = num(r[8]);
      if (Number.isInteger(y) && y > 0 && y < 2000 && !Y[y - 1] && r[1] && Number.isInteger(a) && a >= 1800 && a <= 2100) { Y[y - 1] = [r[1], a, r[3], r[4]]; Y[y - 1].from = day(r[5]); }
      if (Number.isInteger(n) && n > 0 && n < 2000 && !N[n - 1] && r[7] && b > 0) { N[n - 1] = [r[7], b, r[9], r[10], r[11]]; N[n - 1].from = day(r[12]); }
      const s = TYPE[r[14]], k = r[13] && key(r[13]); if (!s || !k || seen.has(k)) continue; seen.add(k);
      for (const [c, i] of Object.entries(USES[s] || PHONE)) { const v = num(r[16 + i]); if (v > 0) D[c].push([r[13], v, s, num(r[15]) || 0, day(r[23])]); }
    }
    const daily = l => l.filter(x => x?.from).length; // a sheet caught half edited, or emptied by mistake, is not used
    return daily(Y) >= 5 && daily(N) >= 5 && Object.values(D).every(l => l.filter(x => x[4] === 1).length > 8 || l.filter(x => x[4]).length > 8) ? { Y, N, D } : null;
  }
  function use(x) { YEARS.length = NUMS.length = 0; x.Y.forEach((q, i) => YEARS[i] = q); x.N.forEach((q, i) => NUMS[i] = q); for (const k in CATS) CATS[k].all = x.D[k]; }
  use(read(FEED)); try { old = localStorage.getItem(KEEP); const x = old && read(old); if (x) use(x); } catch {}
  function load() {
    if (!URL || job || Date.now() - got < 18e4) return;
    job = (async () => {
      try {
        const r = await fetch(URL, { signal: AbortSignal.timeout(8000), cache: 'no-cache' }), s = r.ok ? await r.text() : '', x = read(s); if (!x) return;
        got = Date.now(); if (s === old || !free()) return; // never swap questions during a flight
        use(x); old = s; try { localStorage.setItem(KEEP, s); } catch {}
      } catch {} finally { job = null; }
    })();
  }
  return { read, load, start(f) { free = f; load(); }, busy: () => !!job, wait: () => Promise.race([job, new Promise(r => setTimeout(r, 3500))]) };
})();

// ---- choosing rounds from the sheet. The same day always gives the same flight; free flights use everything, the daily only what is dated by then.
const pack = (k, i) => ({ k, i, x: [...(k === 'year' ? YEARS : NUMS)[i]] });
// which question a day gets. It replays the days so far, so nothing comes back until most of the others have had a turn, and adding or removing one leaves the rest where they were.
function dealt(l, n, salt, free, rnd) {
  const all = Object.keys(l).map(Number); if (free) return all[Math.floor(rnd() * all.length)];
  const used = []; for (let d = 1; d <= n; d++) {
    const can = all.filter(i => l[i].from && l[i].from <= d); if (!can.length) { used.push(all[0]); continue; }
    const first = d === 1 && pick(Array.from({ length: can.at(-1) + 1 }, (_, i) => i), 0, 1, salt)[0]; if (d === 1 && can.includes(first)) { used.push(first); continue; }
    const late = new Set(used.slice(-Math.floor(can.length * .75))), dice = i => seeded(d * 7907 + i * 104651 + salt * 131)();
    used.push(can.filter(i => !late.has(i)).map(i => [dice(i), i]).sort((a, b) => a[0] - b[0])[0][1]);
  }
  return used.at(-1);
}
function flight(n, free) {
  const rnd = seeded(n * 104729 + 7), k = n - 1, d = free ? undefined : n; let cats = pick(Object.keys(CATS), k, 5, 13);
  if (new Set(cats).size < 5) { const spare = shuffle(Object.keys(CATS).filter(c => !cats.includes(c)), rnd); cats = cats.map((c, i) => cats.indexOf(c) === i ? c : spare.pop()); }
  // from day 2 each part has its own dice, so correcting one figure can't change the rest of today's flight
  const own = s => n > 1 ? seeded(n * 7907 + s * 131071) : rnd, r = [...cats.map((c, i) => aim(c, own(i + 1), d)), pack('year', dealt(YEARS, n, 31, free, own(6))), pack('num', dealt(NUMS, n, 47, free, own(7)))];
  const dice = own(8); return { rounds: shuffle(r, dice), gold: Math.floor(dice() * LEN) };
}
function duel(rnd) { const y = shuffle(Object.keys(YEARS).map(Number), rnd), m = shuffle(Object.keys(NUMS).map(Number), rnd); return shuffle([...y.slice(0, 3).map(i => pack('year', i)), ...m.slice(0, 4).map(i => pack('num', i))], rnd); }
