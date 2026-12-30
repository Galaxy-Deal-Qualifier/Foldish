// Today's board, kept in one shared table that anyone with the link can read and add to. Scores can't be changed or removed from here.
const BOARD = (() => {
  const API = 'https://ovrgezgfwfmrgjbpqcew.supabase.co/rest/v1/foldish', KEY = 'sb_publishable_8awmfEDine-mC7Z0-4HEgA_WvVWNWh9'; // a public key: the table's own rules decide what it may do
  let mem, save, changed = () => {}, shared = {}, state = 'wait', busy = false;
  const k1 = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const good = e => e && typeof e.name === 'string' && e.name.trim() && Array.isArray(e.p) && e.p.length === 7 && e.p.every(p => Number.isInteger(p) && p >= 0 && p <= 250) && Number.isFinite(e.alt) && e.alt >= 0 && e.alt <= e.p.reduce((a, b) => a + b, 0) * 10;
  const tidy = s => s.replace(/[^\p{L}\p{N} .'’-]/gu, '').replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+/u, '').slice(0, 16).trim();
  const today = () => Math.round((Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) - Date.UTC(2026, 11, 30)) / 864e5) + 1;
  const call = (path, o = {}) => fetch(API + path, { ...o, headers: { apikey: KEY, 'Content-Type': 'application/json', ...o.headers }, signal: AbortSignal.timeout(9000) });
  function rows(n) {
    const own = mem.board[n] || {}, out = (shared[n] || []).filter(good).map(e => ({ ...e, mine: !!own[k1(e.name)] })), seen = new Set(out.map(e => k1(e.name)));
    for (const [k, e] of Object.entries(own)) if (!seen.has(k) && good(e)) out.push({ ...e, mine: true });
    out.sort((a, b) => b.alt - a.alt || (a.at || 0) - (b.at || 0)); out.forEach((e, i) => e.rank = i && out[i - 1].alt === e.alt ? out[i - 1].rank : i + 1); return out;
  }
  async function read() {
    const n = today();
    try {
      const r = await call(`?select=day,name,p,alt,created_at&day=gte.${n - 1}&day=lte.${n}&order=created_at&limit=500`); if (!r.ok) throw 0;
      const l = await r.json(); shared = { [n - 1]: [], [n]: [] }; for (const e of l) (shared[e.day] ??= []).push({ name: String(e.name), p: e.p, alt: e.alt, at: Date.parse(e.created_at) }); state = 'live';
    } catch { state = 'slow'; }
    changed();
  }
  // 'ok', 'taken', 'later' (try again) or 'no' (the table refused it)
  async function send(n, e) {
    try {
      const r = await call('', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ day: +n, name: e.name, p: e.p, alt: e.alt }) });
      if (r.ok) return 'ok';
      if (r.status === 409) { await read(); const x = (shared[n] || []).find(x => k1(x.name) === k1(e.name)); return x && x.name === e.name && x.alt === e.alt && String(x.p) === String(e.p) ? 'ok' : 'taken'; } // our own first try may have got through
      return r.status >= 500 || r.status === 429 ? 'later' : 'no';
    } catch { return 'later'; }
  }
  async function retry() {
    if (busy) return; busy = true;
    for (const [n, l] of Object.entries(mem.board)) for (const [k, e] of Object.entries(l)) if (!e.sent) {
      const r = await send(n, e); if (r === 'later') continue;
      if (r === 'taken') { delete l[k]; if (mem.me[n] === e.name) delete mem.me[n]; } else e.sent = r; save();
    }
    busy = false;
  }
  const turn = async () => { if (document.hidden) return; await retry(); await read(); };
  return {
    start(m, s, cb) { mem = m; save = s; changed = cb; turn(); setInterval(turn, 20000); document.addEventListener('visibilitychange', turn); }, rows, tidy,
    ok: name => !!k1(name), taken: (n, name) => rows(n).some(e => k1(e.name) === k1(name)),
    async add(n, name, p, alt) {
      const e = { name, p, alt, at: Date.now() }, r = await send(n, e); if (r === 'taken') return r;
      if (r !== 'later') e.sent = r; (mem.board[n] ??= {})[k1(name)] = e; for (const k of Object.keys(mem.board)) if (n - k > 30) delete mem.board[k]; save(); if (r === 'ok') read();
    },
    note: () => state === 'slow' ? 'Can’t reach the shared board right now. Your score is safe here and will be sent when it answers.' : '',
  };
})();
