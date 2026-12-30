{
const NAME = 'Foldish', KEY = 'foldish-1', TIME = 30, QUICK = 15, app = document.getElementById('app'), $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])), m = n => Math.round(n).toLocaleString('en-AU') + ' m';
let mem = { days: {}, live: null, board: {}, me: {}, mute: false, free: { n: 0, best: 0 }, names: ['', ''] };
try { mem = { ...mem, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch {} };
// day 1 is 30 December 2026, by the clock on this device
const midnight = (o = 0) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + o); }, dayNo = () => { const d = midnight(); return Math.max(1, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(2026, 11, 30)) / 864e5) + 1); };
let S = { phase: 'home', mode: 'daily' }, hi = -1, tips = [];

const LIVE = typeof SHEET === 'undefined' ? null : SHEET; // the public copy reads its questions from a sheet
// ---- one round, whatever kind it is
const Q = r => r.k === 'name' ? { topic: CATS[r.c].name, q: CATS[r.c].q, want: CATS[r.c].f(r.t), hint: CATS[r.c].hint(r.t), chip: SC[r.sc]?.[0] || '', src: CATS[r.c].src, f: CATS[r.c].f }
  : r.k === 'year' ? { topic: 'Guess the year', q: item(r)[0], a: item(r)[1], f: String, fact: item(r)[2], src: item(r)[3] }
  : { topic: 'Guess the number', q: item(r)[0], a: item(r)[1], f: v => inUnit(item(r)[2], v), fact: item(r)[3], src: item(r)[4] };
const show = (r, v) => { if (r.k === 'year') return String(Math.round(v)); if (r.k === 'num') { const a = item(r)[1]; return inUnit(item(r)[2], a >= 1e4 || v > 100 ? Math.round(v) : +v.toFixed(2)); } return CATS[r.c].f(v); };
const off = (r, v) => { if (r.k === 'year') { const n = Math.round(v) - item(r)[1]; return n ? `${Math.abs(n)} ${Math.abs(n) === 1 ? 'year' : 'years'} too ${n > 0 ? 'late' : 'early'}` : 'Spot on'; } const t = r.k === 'name' ? r.t : item(r)[1], x = v / t; return Math.abs(x - 1) < 5e-4 ? 'Spot on' : x >= 2 ? `${x < 100 ? x.toFixed(1) : big(Math.round(x))} times too high` : x <= .5 ? `${1 / x < 100 ? (1 / x).toFixed(1) : big(Math.round(1 / x))} times too low` : `${(Math.abs(x - 1) * 100).toFixed(Math.abs(x - 1) < .1 ? 1 : 0)}% ${x > 1 ? 'over' : 'under'}`; };
const limit = () => S.mode === 'duel' ? QUICK : TIME, now = () => S.rounds[S.log.length], used = () => Math.max(0, (Date.now() - S.t0) / 1000);

// ---- sound
let ac; function tone(type, ...notes) { if (mem.mute) return; try { ac ??= new AudioContext(); ac.resume(); notes.forEach(([f, at, len, f2]) => { const o = ac.createOscillator(), v = ac.createGain(), s = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + len); v.gain.setValueAtTime(.0001, s); v.gain.exponentialRampToValueAtTime(.13, s + .015); v.gain.exponentialRampToValueAtTime(.0001, s + len); o.connect(v).connect(ac.destination); o.start(s); o.stop(s + len + .05); }); } catch {} }

// ---- the flight
function begin(mode, again) {
  const n = dayNo(); scene.two(false); [0, 1].forEach(i => { scene.gold(false, i); scene.mood('calm', i); });
  if (mode === 'daily') {
    if (mem.days[n] && !again) { const d = mem.days[n]; S = { phase: 'end', mode, n, ...d }; return draw(); }
    const l = !again && mem.live?.n === n ? mem.live : null, f = l || (again && mem.days[n]) || flight(n); S = { mode, n, rounds: f.rounds, gold: f.gold, log: l?.log || [], alt: l?.alt || 0, t0: l?.t0 || 0, held: l?.held };
  } else S = { mode, n: mem.free.n + 1, ...flight(1 + Math.floor(Math.random() * 1e6), true), log: [], alt: 0, t0: 0 };
  scene.set(S.alt); S.log.length >= LEN ? finish() : S.t0 ? ask(true) : ask();
}
// the clock is a time of day, so closing the page does not stop it
function ask(back) { S.phase = 'ask'; if (!back) S.t0 = Date.now(); S.beep = 0; keep(); hi = -1; tips = []; scene.mood('think', S.mode === 'duel' ? S.turn : 0); if (S.mode !== 'duel') scene.gold(false); draw(); tone('triangle', [520, 0, .1]); }
function keep() { if (S.mode === 'daily') { mem.live = { n: S.n, rounds: S.rounds, gold: S.gold, log: S.log, alt: S.alt, t0: S.t0 }; save(); } }
function lock(a, v) {
  const r = now(), sec = Math.min(limit(), used()), p = v == null ? 0 : r.k === 'name' ? scoreName(r, v) : scoreNum(r, v);
  if (S.mode === 'duel') return lockDuel(v, p);
  const i = S.log.length, gold = i === S.gold, dial = p >= 100, pts = (p + (dial ? 25 : 0)) * (gold ? 2 : 1), sink = sinkFor(v == null ? TIME : sec), was = S.alt;
  S.alt = Math.max(0, was + pts * 10 - sink); S.log.push({ a, v, p, pts, sink, gold }); S.t0 = 0; S.phase = 'fly'; keep(); scene.gold(gold); scene.mood(p >= 87 ? 'joy' : p >= 64 ? 'happy' : p >= 35 ? 'calm' : 'sad'); draw();
  tone('triangle', pts ? [260, 0, .9, 260 + pts * 5] : [240, 0, .6, 120]);
  const me = S; scene.fly([[0, S.alt]], () => { if (S !== me || S.phase !== 'fly') return; S.phase = 'show'; S.at = performance.now(); draw(); if (dial) { scene.pop(); tone('triangle', [523, 0, .16], [659, .1, .16], [784, .2, .16], [1047, .3, .5]); } });
}
function finish() {
  S.phase = 'end'; S.fresh = true; if (S.mode === 'daily') { mem.days[S.n] = { rounds: S.rounds, gold: S.gold, log: S.log, alt: S.alt }; delete mem.me[S.n]; mem.live = null; } else { mem.free.n++; mem.free.best = Math.max(mem.free.best, S.alt); } save(); draw();
}
// ---- two players, one phone: both answer the same question, then see it together
function startDuel() { const n = [0, 1].map(i => ($('n' + i).value.trim() || 'Player ' + (i + 1)).slice(0, 14)); mem.names = [0, 1].map(i => $('n' + i).value.trim().slice(0, 14)); save(); S = { phase: 'pass', mode: 'duel', names: n, rounds: duel(Math.random), log: [], alts: [0, 0], turn: 0, got: [] }; scene.two(true); [0, 1].forEach(i => { scene.set(0, i); scene.gold(false, i); scene.mood('calm', i); }); draw(); }
function lockDuel(v, p) {
  S.got[S.turn] = { v, p, pts: p + (p >= 100 ? 25 : 0) }; scene.mood('calm', S.turn); S.t0 = 0; tone('triangle', [440, 0, .1]);
  if (S.got[0] && S.got[1]) { S.log.push(S.got); S.got = []; S.alts = S.alts.map((a, i) => a + S.log.at(-1)[i].pts * 10); S.phase = 'fly'; S.log.at(-1).forEach((x, i) => scene.mood(x.p >= 87 ? 'joy' : x.p >= 64 ? 'happy' : x.p >= 35 ? 'calm' : 'sad', i)); draw(); const me = S; return scene.fly([[0, S.alts[0]], [1, S.alts[1]]], () => { if (S !== me) return; S.phase = 'show'; S.at = performance.now(); draw(); S.log.at(-1).forEach((x, i) => x.p >= 100 && scene.pop(i)); }); }
  S.turn = 1 - S.turn; S.phase = 'pass'; draw();
}

// ---- taking an answer
function say(t, no) { $('msg').textContent = t; $('msg').className = no ? 'no' : ''; if (no) { const f = $('f'); f.classList.remove('nudge'); void f.offsetWidth; f.classList.add('nudge'); $('say').focus(); tone('triangle', [170, 0, .14]); } }
function submit(text) {
  if (S.phase !== 'ask') return; const r = now(); if (!text.trim()) return $('say').focus();
  if (r.k !== 'name') { const v = readNum(text, r.k === 'num' && item(r)[1] >= 1e6, item(r)[2]); return v == null ? say('That does not read as a number. Try digits, like 1,200 or 2.5k.', true) : lock(null, v); }
  const l = listOf(r), hit = hi >= 0 ? tips[hi] : exact(l, text) || (suggest(l, text).length === 1 ? suggest(l, text)[0] : null); if (hit) return lock(hit[0], hit[1]);
  if (suggest(l, text).length) return say('Which one? Pick it below.', true);
  const near = nearly(l, text); if (near.length) { offer(near); return say('Did you mean one of these?', true); }
  const out = exact(CATS[r.c].all, text); say(out && SC[r.sc] ? `${out[0]} is real, but it does not fit this round: ${SC[r.sc][0]}.` : `“${text.trim().slice(0, 24)}” is not on this list. Try another.`, true);
}
function offer(l) { tips = l; hi = -1; $('tips').innerHTML = l.map((x, i) => `<button type="button" role="option" aria-selected="false" data-tip="${i}">${esc(x[0])}</button>`).join(''); }
function typed() { const r = now(), t = $('say').value; say(''); if (r.k === 'name') return offer(suggest(listOf(r), t)); const v = readNum(t, r.k === 'num' && item(r)[1] >= 1e6, item(r)[2]); if (t.trim() && v != null) say('Reads as ' + show(r, v)); }

// ---- screens
const pips = () => S.rounds.map((_, i) => { const x = S.log[i]; return `<i class="${x ? 'c' + (S.mode === 'duel' ? 2 : tierOf(x.p)) : i === S.log.length && S.phase !== 'show' && S.phase !== 'fly' ? 'now' : ''}"></i>`; }).join('');
const hud = () => { const n = Math.min(LEN, S.log.length + (S.phase === 'ask' || S.phase === 'pass' ? 1 : 0));
  return S.mode === 'duel' ? `<div id="hud"><div><span class="p0">${esc(S.names[0])}</span><b class="num" id="alt0">${m(scene.alt(0))}</b></div><div id="pips" role="img" aria-label="Round ${n} of ${LEN}">${pips()}</div><div><span class="p1">${esc(S.names[1])}</span><b class="num" id="alt1">${m(scene.alt(1))}</b></div></div>`
    : `<div id="hud"><div><span>Altitude</span><b class="num" id="alt0">${m(scene.alt())}</b></div><div id="pips" role="img" aria-label="Round ${n} of ${LEN}">${pips()}</div><div><span>${S.phase === 'ask' ? 'Time' : 'Round'}</span><b class="num" id="clock" role="${S.phase === 'ask' ? 'timer' : 'text'}">${S.phase === 'ask' ? '' : `${n} of ${LEN}`}</b></div></div>`; };
const play = body => `${hud()}<div id="gapbox"></div>${body ? `<div class="sheet">${body}</div>` : ''}`, icon = () => `<button id="mute" aria-label="${mem.mute ? 'Turn sound on' : 'Turn sound off'}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 6v12l-4.500-3.500H4z" fill="currentColor"/>${mem.mute ? '<path d="M16 9.500l5 5M21 9.500l-5 5"/>' : '<path d="M15.500 9a4.200 4.200 0 0 1 0 6M18.300 6.500a8 8 0 0 1 0 11"/>'}</svg></button>`;
const streak = () => { let s = 0, n = dayNo(); if (!mem.days[n]) n--; for (; mem.days[n]; n--) s++; return s; };
const closest = r => [...listOf(r)].sort((a, b) => gap(a[1], r.t) - gap(b[1], r.t));
function scale(r, v) { // every answer on one line, spread by ratio, with the target in the middle
  const t = r.k === 'name' ? r.t : Q(r).a, yr = r.k === 'year', pos = x => 50 + 47 * Math.max(-1, Math.min(1, yr ? (x - t) / 30 : Math.log(x / t) / Math.log(2.2))), out = [], c = x => Math.max(12, Math.min(88, x));
  if (r.k === 'name') for (const x of listOf(r)) if (Math.abs(Math.log(x[1] / t)) < Math.log(2.2)) out.push(`<i style="left:${pos(x[1])}%"></i>`);
  const vs = Array.isArray(v) ? v : [v]; vs.forEach((x, i) => { if (x != null) out.push(`<s class="${i ? 'b' : ''}" style="left:${pos(x)}%"></s>`); });
  if (vs.length === 1 && v != null) out.push(`<span class="dn" style="left:${c(pos(v))}%">You</span>`); return `<div class="scale" aria-hidden="true"><u style="left:50%"></u><span class="up" style="left:50%">${esc(r.k === 'name' ? 'Target ' + Q(r).want : Q(r).f(t))}</span>${out.join('')}</div>`;
}
const head = (r, q) => `<p class="topic"><span>${q.topic}</span>${q.chip ? `<b>${q.chip}</b>` : ''}</p>`;
const VIEW = {
  home() {
    const n = dayNo(), done = mem.days[n], going = mem.live?.n === n && !done, d = midnight().toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' }), s = streak();
    return `<header><span class="logo" role="img" aria-label="${NAME}"><span>Fold</span><i>ish</i></span>${icon()}</header><div id="gapbox"></div><div class="sheet${S.duel ? ' race' : ''}" id="home">${S.duel ? `<h1>Two players, one phone</h1><p class="lead">Seven number questions, 15 seconds each. You both answer the same one, then see who got closer. The higher Fold wins.</p><form id="duel"><div class="names"><label>Red<input id="n0" maxlength="14" autocomplete="off" placeholder="Player 1" value="${esc(mem.names[0])}"></label><label>Green<input id="n1" maxlength="14" autocomplete="off" placeholder="Player 2" value="${esc(mem.names[1])}"></label></div><button class="go">Start the race</button></form><div class="row" style="margin-top:10px"><button class="alt" id="back">Back</button></div>`
      : S.how ? `<h2>How to play</h2><ul id="how"><li>Each round gives you <b>30 seconds</b>. Five ask you to <b>name something</b> close to a target. Two ask you to <b>guess a number</b>.</li><li>On naming rounds, half your points are for how close it is and half for how few answers were closer. On number rounds it is all closeness.</li><li>Points are measured as a ratio, so double the target scores the same as half.</li><li>Within 1%, or the best answer on the list, is <b>Dialed</b>: 100 points and 25 more.</li><li>Every point climbs 10 metres. After 3 seconds you sink 4 metres a second.</li><li>One round a day is the <b>Golden Round</b> and counts double. You find out which after you answer.</li><li>A perfect day reaches 10,000 metres, where the galaxy starts.</li></ul><div class="row"><button class="go" id="fly">${done ? 'See today’s flight' : going ? 'Keep flying' : 'Play'}</button><button class="alt" id="how1">Back</button></div>`
      : `<div class="hero"><div><p class="when">Flight ${n}, ${d}</p><h1>Get as close as you can</h1><p class="lead">Seven targets a day about Galaxy gear: weights, batteries, prices, repairs and history. Name the closest thing you know and your Fold climbs.</p></div>
<div class="side"><button class="go" id="fly">${done ? 'See today’s flight' : going ? 'Keep flying' : 'Play'}<small>${done ? `You reached ${m(done.alt)}` : going ? `Round ${mem.live.log.length + 1} of ${LEN}` : '7 rounds, about 3 minutes'}</small></button><p class="facts"><span id="crew"></span>${s ? `<span>${s} day streak</span>` : ''}</p><div class="row"><button class="alt" id="free">Free flight</button><button class="alt" id="two">Two players</button><button class="alt" id="how1">How to play</button></div></div></div>
<p class="fine">A fan game inspired by Jetish. Not made by Samsung or Jetish.</p>`}</div>`;
  },
  ask() {
    const r = now(), q = Q(r), num = r.k !== 'name', who = S.mode === 'duel' ? `<p class="topic"><span class="p${S.turn}">${esc(S.names[S.turn])}, your go</span></p>` : head(r, q);
    return play(`${who}<h2>${esc(q.q)}</h2>${num ? '' : `<p class="want">${esc(q.want)}${q.chip ? ` <b class="lim">${q.chip}</b>` : ''}</p><p class="hint">${esc(q.hint)}</p>`}<form id="f"><input id="say" type="text" ${num ? 'inputmode="decimal"' : 'role="combobox" aria-expanded="true" aria-controls="tips" aria-autocomplete="list"'} aria-label="Your answer" placeholder="${r.k === 'year' ? 'Type a year' : num ? 'Type a number' : 'Type a name'}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" maxlength="40"><button class="go">Lock in</button></form><div id="bar"><i></i></div><p id="msg" role="status"></p><div id="tips" role="listbox" aria-label="Matching answers"></div>`);
  },
  fly: () => play(''),
  pass: () => play(`<p class="topic"><span>Question ${S.log.length + 1} of ${LEN}</span></p><h2 style="font-size:36px;font-weight:700;margin-bottom:8px">Pass it to <span class="p${S.turn}">${esc(S.names[S.turn])}</span></h2><p class="hint">${S.got[1 - S.turn] ? `${esc(S.names[1 - S.turn])} has locked in. Same question, no peeking at the answer.` : `${esc(S.names[1 - S.turn])}, look away.`} The 15 seconds start when you tap.</p><button class="go" id="ready">I’m ready</button>`),
  show() {
    const r = S.rounds[S.log.length - 1], q = Q(r), last = S.log.length >= LEN;
    if (S.mode === 'duel') { const x = S.log.at(-1), w = x[0].pts === x[1].pts ? -1 : x[0].pts > x[1].pts ? 0 : 1; return play(`<p class="topic"><span>${esc(q.q)}</span></p><p class="want">${esc(q.f(q.a))}</p>${scale(r, x.map(y => y.v))}<div class="vs">${x.map((y, i) => `<div><span class="p${i}" style="font-weight:600">${esc(S.names[i])}</span><b>${y.v == null ? 'No answer' : esc(show(r, y.v))}</b>${y.v == null ? 'Ran out of time' : off(r, y.v)}. +${m(y.pts * 10)}</div>`).join('')}</div><p class="fact">${w < 0 ? 'Level on that one. ' : `<b>${esc(S.names[w])} was closer.</b> `}${esc(q.fact)}</p><button class="go" id="next">${last ? 'See who won' : 'Next question'}</button>`); }
    const x = S.log.at(-1), t = tierOf(x.p), top = r.k === 'name' ? closest(r) : [], beat = top.filter(y => gap(y[1], r.t) < gap(x.v || 1e-9, r.t) - 1e-9).length;
    return play(`<div class="res"><h2 class="t${x.v == null ? 0 : t}">${x.v == null ? 'Time’s up' : TIERS[t][0]}</h2><p>${x.pts ? `+${m(x.pts * 10)}` : 'No climb'}<small>${x.sink ? `${m(x.sink)} lost to the clock` : 'Nothing lost to the clock'}</small></p></div>${x.gold ? '<p class="gold">That was the Golden Round. Points counted double.</p>' : ''}
${x.v == null ? '' : `<p class="you"><b>${esc(x.a ? `${x.a}, ${q.f(x.v)}` : show(r, x.v))}</b>. ${off(r, x.v)}${r.k === 'name' && !beat ? ', and the best answer there was' : ''}</p>`}${scale(r, x.v)}
${r.k === 'name' ? `<ol class="best" aria-label="Closest answers">${top.slice(0, 3).map(y => `<li><span>${esc(y[0])}</span><span>${esc(q.f(y[1]))}</span></li>`).join('')}</ol><p class="fact"><small>${top.length} answers on this list. ${esc(q.src)}</small></p>` : `<p class="fact"><b>${esc(q.f(q.a))}.</b> ${esc(q.fact)}<small>${esc(q.src)}</small></p>`}<button class="go" id="next">${last ? 'Finish the flight' : 'Next round'}</button>`);
  },
  end() {
    if (S.mode === 'duel') { const [a, b] = S.alts, w = a === b ? -1 : a > b ? 0 : 1; return `<div id="end" class="race"><div class="air"></div><div class="sheet"><p class="topic"><span>After seven questions</span></p><h1 style="font-size:clamp(44px,11vw,76px)">${w < 0 ? 'A dead heat' : `${esc(S.names[w])} wins`}</h1><div class="vs">${[0, 1].map(i => `<div><span class="p${i}" style="font-weight:600">${esc(S.names[i])}</span><b>${m(S.alts[i])}</b>${(k => `${k} ${k === 1 ? 'round' : 'rounds'} won`)(S.log.filter(x => x[i].pts > x[1 - i].pts).length)}</div>`).join('')}</div><button class="go" id="again">Race again</button><div class="row" style="margin-top:10px"><button class="alt" id="land">Back to the shop</button></div></div></div>`; }
    const day = S.mode === 'daily', me = mem.me[S.n], a = S.alt, away = S.log.every(x => x.v == null) && S.log.some(x => x.pts), L = [[10000, 'You reached the galaxy. That is a perfect flight.'], [8849, 'Higher than Everest.'], [5000, 'Well above the clouds. Everest is next.'], [2500, 'Up in the clouds.'], [828, 'Higher than the Burj Khalifa, which Samsung helped build.'], [452, 'Level with the Petronas Towers.'], [0, 'Still in sight of the car park.']].find(x => a >= x[0])[1];
    return `<div id="end"><div class="air"></div><div class="sheet"><p class="topic"><span>${day ? `Flight ${S.n}` : `Free flight ${S.n}`}</span></p><h1>${m(a)}</h1><p class="lead">${L}</p><div class="row"><button class="alt" id="copy">Copy result</button><button class="alt" id="free">${day ? 'Free flight' : 'Fly again'}</button><button class="alt" id="land">Back to the shop</button></div>
<div class="cols">${day ? `<section><h3>Today’s board</h3>${me ? '' : '<form id="sign"><label for="who">Put your name on the board</label><div><input id="who" type="text" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Your name"><button class="alt">Add me</button></div><p class="mute" style="margin-top:6px">First name or nickname. Anyone with the link can see the board.</p><p id="oops" role="alert"></p></form>'}<ol id="board"></ol><p class="mute" id="bnote"></p>${me && S.n === dayNo() ? '<p style="margin-top:12px"><button class="alt" id="turn">Next pilot</button></p><p class="mute" style="margin-top:6px">Someone else on this device? Same seven targets, their own name.</p>' : ''}<p class="mute" id="wait" style="margin-top:12px"></p></section>` : ''}
<section><h3>Your seven rounds</h3>${away ? '<p class="mute" style="margin:-4px 0 12px">You flew this on another device, so your points are here but not your answers.</p>' : ''}<ol id="log">${S.log.map((x, i) => { const r = S.rounds[i], q = Q(r); return `<li><i class="c${tierOf(x.p)}"></i><span>${esc(away ? (r.k === 'name' ? q.want : q.f(q.a)) : x.v == null ? 'No answer' : x.a ? `${x.a}, ${q.f(x.v)}` : show(r, x.v))}<small>${esc(q.q)} ${r.k === 'name' ? `<b>${esc(q.want)}</b>${q.chip ? `, <b class="lim">${q.chip}</b>` : ''}. Best: ${esc(closest(r)[0][0])}, ${esc(q.f(closest(r)[0][1]))}` : `<b>${esc(q.f(q.a))}</b>`}</small></span><em>${x.pts}<small>${x.gold ? 'Golden' : TIERS[tierOf(x.p)][0]}</small></em></li>`; }).join('')}</ol></section>${day ? '' : `<section><h3>Free flight record</h3><p>${m(mem.free.best)} is your best of ${mem.free.n} ${mem.free.n === 1 ? 'flight' : 'flights'}.</p></section>`}</div></div></div>`;
  },
};
const share = () => `${NAME} ${S.mode === 'daily' ? S.n : 'free flight'}\n${S.mode === 'daily' && mem.me[S.n] ? mem.me[S.n] + ': ' : ''}${m(S.alt)}\n${S.log.map(x => ['⬛', '🟫', '🟦', '🟩', '🟨'][tierOf(x.p)]).join('')}`;
function seat(first) { const b = $('gapbox') || app.querySelector('.air'); if (!b) return; const r = b.getBoundingClientRect(); scene.seat(r.top + r.height * (S.phase === 'home' ? .68 : S.phase === 'fly' ? .45 : .52), first, r.height); }
function draw(first) {
  if (S.phase === 'home') { scene.two(!!S.duel); [0, 1].forEach(i => { scene.set(0, i); scene.mood('happy', i); scene.gold(false, i); }); } if (S.phase === 'end' && !S.fresh && S.mode !== 'duel') scene.set(S.alt);
  app.innerHTML = VIEW[S.phase](); app.id = 'app'; app.className = `${S.phase} ${S.mode}`; document.body.id = ['ask', 'show', 'fly', 'pass'].includes(S.phase) ? 'play' : ''; seat(first);
  if (S.phase === 'ask') $('say').focus({ preventScroll: true }); else if (S.phase === 'show' || S.phase === 'pass') app.querySelector('.go').focus({ preventScroll: true }); paint(); clock();
}
function paint() { // only the board changes when a score arrives, never a box being typed in
  const n = S.phase === 'end' ? S.n : dayNo(), l = BOARD.rows(n), who = mem.me[n], c = l.length, crew = `${c} ${c === 1 ? 'pilot' : 'pilots'}`;
  if ($('crew')) $('crew').textContent = c ? `${crew} on today’s board` : 'Nobody on today’s board yet';
  if ($('board')) { const gold = flight(n).gold; $('board').innerHTML = who ? l.map(e => `<li class="${e.mine && e.name === who ? 'me' : ''}"><span>${e.rank}</span><b>${esc(e.name)}</b><i aria-hidden="true">${e.p.map((p, i) => { const q = i === gold ? p / 2 : p; return `<u class="c${q >= 125 ? 4 : tierOf(Math.min(99, q))}"></u>`; }).join('')}</i><em>${m(e.alt)}</em></li>`).join('') : ''; $('bnote').textContent = who ? BOARD.note() : c ? `${crew} already on it. Add your name to see the scores.` : 'Nobody is on it yet. Be the first.'; }
}
async function sign(name) { if (sign.busy) return; name = BOARD.tidy(name); const bad = !BOARD.ok(name) ? 'Type a name first.' : BOARD.taken(S.n, name) ? `${name} is already on today’s board. Add an initial?` : ''; if (bad) { $('oops').textContent = bad; return $('who').focus(); } const at = S; sign.busy = true; const r = await BOARD.add(S.n, name, S.log.map(x => x.pts), S.alt); sign.busy = false; if (r === 'taken') { if ($('oops')) $('oops').textContent = `${name} is already on today’s board. Add an initial?`; return $('who')?.focus(); } mem.me[at.n] = name; if (S !== at) return save(); save(); draw(); tone('triangle', [523, 0, .14], [784, .1, .3]); }
function clock() {
  if (S.phase === 'ask') {
    const u = used(), left = limit() - u; if (left <= 0) return lock(null, null); const n = Math.ceil(left), hot = n <= 5;
    if ($('clock')) { $('clock').textContent = n + ' s'; $('clock').classList.toggle('hot', hot); const a = Math.max(0, S.alt - sinkFor(u)); scene.set(a); } $('bar').className = hot ? 'hot' : ''; $('bar').firstChild.style.transform = `scaleX(${left / limit()})`; if (hot && S.beep !== n) { S.beep = n; tone('triangle', [n === 1 ? 880 : 660, 0, .06]); }
  }
  [0, 1].forEach(i => { if ($('alt' + i)) $('alt' + i).textContent = m(scene.alt(i)); });
  if ($('wait')) { const s = Math.max(0, Math.floor((midnight(1) - new Date()) / 1000)); $('wait').textContent = `Next flight in ${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min`; }
}
setInterval(clock, 100);
const home = x => { S = { phase: 'home', mode: 'daily', ...x }; draw(true); LIVE?.load(); };
// a sheet still on its way gets a moment to arrive, so everyone flies the same questions
const fresh = f => async () => { const at = S; if (LIVE?.busy()) await LIVE.wait(); if (S === at) f(); };
const DO = {
  fly: fresh(() => begin('daily')), free: fresh(() => begin('free')), two: () => home({ duel: true }), back: () => home(), land: () => home(), again: () => home({ duel: true }), turn: () => begin('daily', true), ready: () => ask(), how1: () => { S.how = !S.how; draw(); $('how1').focus({ preventScroll: true });  },
  next: () => { if (performance.now() - S.at < 250) return; if (S.log.length >= LEN) return S.mode === 'duel' ? (S.phase = 'end', draw()) : finish(); if (S.mode === 'duel') { S.turn = S.log.length % 2; S.phase = 'pass'; return draw(); } ask(); },
  mute: () => { mem.mute = !mem.mute; save(); $('mute').outerHTML = icon(); $('mute').focus(); }, copy: async () => { try { await navigator.clipboard.writeText(share()); $('copy').textContent = 'Copied'; } catch { $('copy').textContent = 'Copy was blocked'; } },
};
app.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tip) { const x = tips[+b.dataset.tip]; return S.phase === 'ask' && x && lock(x[0], x[1]); } if (b.type !== 'submit' || !b.closest('form')) DO[b.id]?.(); });
app.addEventListener('submit', e => { e.preventDefault(); ({ f: () => submit($('say').value), sign: () => sign($('who').value), duel: startDuel })[e.target.id]?.(); });
app.addEventListener('input', e => { if (e.target.id === 'say') typed(); });
app.addEventListener('keydown', e => { if (e.target.id !== 'say' || !tips.length || !/^Arrow(Up|Down)$/.test(e.key)) return; e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + tips.length) % tips.length; [...$('tips').children].forEach((b, i) => b.setAttribute('aria-selected', i === hi)); });
addEventListener('resize', () => seat(true)); app.addEventListener('scroll', () => S.phase === 'end' && seat(true), true); document.fonts?.ready.then(() => seat(true));

// If the page updates mid-flight, pick up where it was.
window.claude?.hot?.snapshot?.(() => ({ S }));
const boot = d => { if (d?.S && VIEW[d.S.phase]) { S = d.S; if (S.phase === 'fly') { S.phase = 'show'; S.at = 0; } if (S.mode === 'duel') { scene.two(true); S.alts?.forEach((a, i) => scene.set(a, i)); } else scene.set(S.alt || 0); } draw(true); };
LIVE?.start(() => S.phase === 'home');
BOARD.start(mem, save, () => {
  const n = dayNo(), mine = BOARD.rows(n).filter(e => e.mine).sort((a, b) => b.at - a.at)[0]; // flown today on another device: today is used up here too
  if (mine && !mem.days[n] && mem.live?.n !== n && S.phase === 'home' && !S.duel) { const f = flight(n); mem.days[n] = { ...f, alt: mine.alt, log: f.rounds.map((_, i) => ({ a: null, v: null, p: mine.p[i] >= 125 ? 100 : Math.min(99, i === f.gold ? Math.round(mine.p[i] / 2) : mine.p[i]), pts: mine.p[i], sink: 0, gold: i === f.gold })) }; mem.me[n] = mine.name; save(); draw(); } else paint();
});
window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
}
