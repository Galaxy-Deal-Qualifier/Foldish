// The sky and what flies through it. Heights are in metres and the camera follows the plane up.
// The art is painted ahead of time (source/plane) and only moved about here.
const scene = (() => {
  const cv = document.getElementById('sky'), g = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const ART = {}, fetchArt = async (n, tries = 3) => { const i = new Image(); try { await new Promise((ok, no) => { i.onload = ok; i.onerror = no; i.src = `art/${n}.webp`; }); ART[n] = i; } catch { if (tries > 1) setTimeout(fetchArt, 1200, n, tries - 1); } };
  // what the first screen shows comes first
  (async () => { await Promise.all(['ground', 'plane-0', 'sprites'].map(n => fetchArt(n))); for (const n of ['clouds', 'plane-2', 'everest', 'aurora', 'galaxy', 'plane-1']) await fetchArt(n); })();
  const pic = (n, ...a) => { if (ART[n]) g.drawImage(ART[n], ...a); };
  let W = 0, H = 0, PX = .3, G = 1, seatY = 200, seat = 200, room = 200, size1 = .5, cam = 0, drift = 0, last = 0, t = 0, bits = [], near = true, near1 = true, two = false, land = null;
  const P = [0, 1].map(i => ({ alt: 0, from: 0, to: 0, t0: 0, ms: 0, pitch: 0, wing: 4, mood: 'calm', skin: i ? 0 : 1, solo: 0 }));
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  // dusk at the horizon, night above it, space above that
  const SKY = [[250, [246, 178, 128]], [480, [226, 140, 128]], [760, [158, 108, 142]], [1150, [92, 88, 150]], [1800, [54, 68, 134]], [3000, [32, 47, 102]], [5000, [19, 31, 76]], [7600, [10, 18, 50]], [9300, [6, 10, 30]], [10600, [3, 5, 16]]];
  const sky = m => { let i = 0; while (i < SKY.length - 2 && m > SKY[i + 1][0]) i++; const [a, A] = SKY[i], [b, B] = SKY[i + 1], k = cl((m - a) / (b - a)); return `rgb(${A.map((v, j) => Math.round(mix(v, B[j], k)))})`; };
  const rnd = seeded(2026), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), stars = many(420, () => ({ x: rnd(), m: 1500 + rnd() * 12500, r: rnd() ** 6 * 1.5 + .5, w: rnd() * 6.3 }));
  const clouds = many(26, i => ({ x: rnd() * 3000, m: 1250 + i * 262 + rnd() * 150, s: .42 + rnd() * .62, d: .3 + rnd() * .7, n: Math.floor(rnd() * 5) })), balloons = [[.5, 690, .5, 0], [.86, 1240, .8, 1], [.12, 1560, .5, 1], [.3, 2050, .34, 0]];
  const Y = m => seatY + (cam - m) * PX;
  const tag = (s, x, y) => { if (y < 92) return; g.font = '500 13px "Red Hat Text", system-ui, sans-serif'; const w = g.measureText(s).width / 2 + 14; x = cl(x, w, W - w); g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.save(); g.shadowColor = '#04081a'; g.shadowBlur = 8; g.fillStyle = '#e6ecff'; g.fillText(s, x, y); g.restore(); };
  const glow = (x, y, r, c, a) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, c + 'ff'); l.addColorStop(.3, c + '66'); l.addColorStop(1, c + '00'); g.globalAlpha = a; g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };

  function backdrop() {
    const l = g.createLinearGradient(0, 0, 0, H); for (let i = 0; i <= 16; i++) l.addColorStop(i / 16, sky(cam + (seatY - i / 16 * H) / PX)); g.fillStyle = l; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; for (const s of stars) { const y = Y(s.m * .55 + cam * .45); if (y < 0 || y > H) continue; const a = sm(1100, 5200, cam + (seatY - y) / PX); if (a <= .02) continue; g.globalAlpha = a * (calm ? .8 : .62 + .38 * Math.sin(t * .0015 + s.w * 7)); g.beginPath(); g.arc(s.x * W, y, s.r, 0, 7); g.fill(); } g.globalAlpha = 1;
    const wide = Math.min(1, W / 1100);
    { const y = Y(10350), w = mix(560, 1080, wide), h = w * 760 / 1300; if (y > -h && y < H + h) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = sm(6500, 9600, cam); g.translate(W * .64, y); if (!calm) g.rotate(Math.sin(t * .00004) * .06); pic('galaxy', -w / 2, -h / 2, w, h); g.restore(); } }
    { const y = Y(3900), s = mix(70, 118, wide); if (y > -s * 2 && y < H + s * 2) { glow(W * .8, y, s * 1.9, '#cfdcff', .3); pic('sprites', 0, 0, 260, 260, W * .8 - s * .68, y - s * .68, s * 1.36, s * 1.36); } }
    { const y = Y(7000), w = Math.max(W * 1.15, 900), h = w * .42; if (y > -h && y < H + h) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .62 * (calm ? 1 : .82 + .18 * Math.sin(t * .0006)); pic('aurora', (W - w) / 2 + (calm ? 0 : Math.sin(t * .00012) * 40), y - h * .6, w, h); g.restore(); } }
    { const s = mix(.5, .92, wide), y = Y(8849), x = W * .7 + (8849 - cam) * .05; if (y < H + 20 && y + 1000 * s > 0) { pic('everest', x - 738 * s, y - 14 * s, 1500 * s, 1000 * s); if (Math.abs(cam - 8849) < 2600) tag('Everest, 8,849 m', x, y - 12); } }
    // three towers Samsung's construction arm worked on, at their real heights beside the plane
    { const k = PX / .6, base = Y(0); if (base - 830 * PX < H && cam > 4) for (const [m, cx, w, name, at] of [[452, 1080, 130, 'Petronas Towers', .74], [508, 920, 70, 'Taipei 101', .2], [828, 760, 100, 'Burj Khalifa', .8]]) { const x = W * at + (m - cam) * .34 * Math.max(.7, wide), a = sm(0, 120, cam); g.globalAlpha = a; const kx = k * 1.25; pic('sprites', cx - w / 2, 100, w, 510, x - w / 2 * kx, base - 500 * k, w * kx, 510 * k); if (Math.abs(cam - m) < 420) { g.globalAlpha = a * (1 - sm(260, 420, Math.abs(cam - m))); tag(`${name}, ${m} m`, x, base - m * PX - 10); } g.globalAlpha = 1; } }
  }
  function cloud(c) {
    const y = Y(c.m), w = 620 * c.s, h = 260 * c.s; if (y < -h || y > H + h) return; const span = Math.max(3000 * .7, W + w * 2), x = ((c.x - drift * c.d) % span + span) % span - w, k = sm(2600, 4600, c.m), a = c.m > 7600 ? .35 : mix(.66, .86, k);
    if (k < 1) { g.globalAlpha = a * (1 - k); pic('clouds', 0, c.n * 260, 620, 260, x, y - h / 2, w, h); } if (k > 0) { g.globalAlpha = a * k; pic('clouds', 620, c.n * 260, 620, 260, x, y - h / 2, w, h); } g.globalAlpha = 1;
  }
  function balloon([fx, m, s, i]) { const y = Y(m) + (calm ? 0 : Math.sin(t * .0005 + m) * 6), k = s * Math.max(.72, Math.min(1, W / 900)); if (y < -120 || y > H + 120) return; const x = W * fx + (m - cam) * .1 + (calm ? 0 : Math.sin(t * .0001 + m) * 18); glow(x, y + 30 * k, 110 * k, '#ffb45a', .32); pic('sprites', 285 + i * 190, 10, 170, 220, x - 85 * k, y - 90 * k, 170 * k, 220 * k); }
  // where a plane sits across the screen: beside the shop on the ground, in the middle once it is up
  const across = i => two ? W * (i ? .73 : .27) : W * mix(W > 760 ? .31 : .5, .5, sm(0, 500, P[0].alt));
  function ground() {
    const top = Y(0) + 333 / 440 * 440 * size1 - 220 * size1 - 356 * G; if (top > H) return; const w = 2200 * G, shop = W * (two || W <= 760 ? .5 : .68) - cam * .22; let x = shop - w / 2;
    if (x > 0) { g.save(); g.translate(x * 2, 0); g.scale(-1, 1); pic('ground', x, top, w, 620 * G); g.restore(); } if (x + w < W) { const e = x + w; g.save(); g.translate(e * 2, 0); g.scale(-1, 1); pic('ground', e - w, top, w, 620 * G); g.restore(); } pic('ground', x, top, w, 620 * G);
    if (top + 618 * G < H) { g.fillStyle = '#080b16'; g.fillRect(0, top + 617 * G, W, H); }
  }
  function plane(p, i, y, k) {
    const x = across(i), up = sm(2, 46, p.alt), skin = p.gold ? 2 : two ? (i ? 0 : 1) : 0, busy = p.busy ? 1 : 0;
    const bob = calm ? 0 : (Math.sin(t * .0017 + i * 2) * 5 + Math.sin(t * .0007 + i) * 4) * up;
    if (up < 1 && ART['plane-' + skin]) { g.save(); g.translate(x, y + 116 * k); g.scale(1, .13); const l = g.createRadialGradient(0, 0, 10 * k, 0, 0, 230 * k); l.addColorStop(0, '#02040cdd'); l.addColorStop(1, '#02040c00'); g.globalAlpha = 1 - up; g.fillStyle = l; g.fillRect(-240 * k, -240 * k, 480 * k, 480 * k); g.restore(); }
    g.save(); g.translate(x, y + bob); g.rotate(p.pitch); g.scale(k, k);
    if (up > 0 && !calm) for (const [ox, oy, a] of [[-68, 104, 1], [-150, 12, .5]]) { const len = 420 + busy * 380, l = g.createLinearGradient(ox, 0, ox - len, 0); l.addColorStop(0, '#ffffff00'); l.addColorStop(.06, '#eaf2ff'); l.addColorStop(1, '#eaf2ff00'); g.save(); g.translate(0, oy + 10); g.rotate(-.13); g.globalAlpha = up * a * (.4 + busy * .35); g.fillStyle = l; g.beginPath(); g.moveTo(ox, -2 + ox * .13); g.lineTo(ox - len, -13 + ox * .13); g.lineTo(ox - len, 13 + ox * .13); g.lineTo(ox, 3 + ox * .13); g.fill(); g.restore(); }
    const frame = (n, a) => { g.globalAlpha = a; pic('plane-' + skin, n % 4 * 640, Math.floor(n / 4) * 440, 640, 440, -320, -220, 640, 440); };
    if (up < 1) frame(15, 1); if (up > 0) frame(cl(Math.round((p.wing * 3.6 - 2) / 1.75), 0, 14), up); g.globalAlpha = 1;
    if (busy) { g.globalCompositeOperation = 'lighter'; glow(-78, 108, 46, ['#7df0c3', '#ff8a70', '#ffd05c'][skin], .9); }
    if (!calm && t % 1300 < 90) { g.globalCompositeOperation = 'lighter'; glow(p.alt > 24 ? 222 : 176, p.alt > 24 ? 56 : 70, 30, '#8effcf', .9); } g.restore();
  }
  function draw(now) {
    const real = now - last, dt = Math.min(50, real), ease = 1 - Math.exp(-real / 130); last = now; t = now; let any = false;
    P.forEach((p, i) => { if (p.ms) { const k = cl((now - p.t0) / p.ms), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; p.alt = mix(p.from, p.to, e); if (k >= 1) { p.ms = 0; p.busy = false; } else any = true; }
      const air = p.alt > 3, slow = 1 - Math.exp(-dt / 260); p.pitch += ((p.busy ? -.17 : !air ? 0 : p.mood === 'sad' ? .1 : p.mood === 'joy' ? -.05 : 0) - p.pitch) * slow;
      const beat = calm ? 0 : Math.sin(t * (p.mood === 'joy' ? .006 : .0019) + i * 2); p.wing += ((p.busy ? 1.2 : p.mood === 'sad' ? 6 : 3.4) + beat * (p.mood === 'joy' ? 2.4 : 1.1) - p.wing) * slow; });
    if (!any && land) { const f = land; land = null; f(); }
    seatY += (seat - seatY) * (near ? 1 : ease); near = false; cam = two ? (P[0].alt + P[1].alt) / 2 : P[0].alt; if (!calm) drift += dt * (P[0].busy ? .16 : .022);
    const D = Math.min(2, devicePixelRatio || 1); g.setTransform(D, 0, 0, D, 0, 0); g.imageSmoothingQuality = 'high';
    const fit = Math.min(.74, Math.max(.38, W / 1750), room / 300) * (two ? Math.min(1, W / 760) * .74 + .04 : 1); size1 += (Math.max(.26, fit) - size1) * (near1 ? 1 : ease); near1 = false;
    backdrop(); clouds.forEach(c => c.d < .8 && cloud(c)); balloons.forEach(balloon); ground();
    const lim = Math.max(30, seat * .4); (two ? [1, 0] : [0]).forEach(i => plane(P[i], i, seatY - (two ? cl((P[i].alt - cam) * PX, -lim, lim) : 0), size1)); if (cam > 900) clouds.forEach(c => c.d >= .8 && cloud(c));
    bits = bits.filter(b => (b.l -= real) > 0); g.globalCompositeOperation = 'lighter'; for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= .985; b.vy = b.vy * .985 + .00022 * dt; const a = cl(b.l / 700); glow(b.x, b.y, b.r * 5, b.c, a * .8); g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, b.y, b.r * .6, 0, 7); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  const size = () => { const D = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * D; cv.height = H * D; PX = cl(H / 2600, .24, .36); G = cl(W / 1300, .74, 1.15); };
  const watch = new ResizeObserver(size); watch.observe(cv); size(); let live = 0; const loop = n => { draw(n); live = requestAnimationFrame(loop); }; live = requestAnimationFrame(loop);
  const go = (i, m, ms) => { const p = P[i]; Object.assign(p, { from: p.alt, to: m, t0: performance.now(), ms: calm || document.hidden ? 1 : ms, busy: m > p.alt + 5 }); };
  return {
    seat(y, now, h) { seat = y; room = h; if (now) near = near1 = true; }, two(v) { two = v; }, alt: (i = 0) => P[i].alt,
    set(m, i = 0) { const p = P[i]; p.alt = m; p.ms = 0; p.busy = false; }, mood(m, i = 0) { P[i].mood = m; }, gold(v, i = 0) { P[i].gold = v; },
    fly(list, done) { land = done; list.forEach(([i, m]) => go(i, m, Math.min(2300, 900 + Math.abs(m - P[i].alt) * .8))); if (document.hidden) setTimeout(() => { if (land === done) { land = null; list.forEach(([i, m]) => this.set(m, i)); done(); } }, 60); },
    pop(i = 0) { if (calm) return; for (let n = 0; n < 46; n++) { const a = n / 46 * 6.28 + Math.random() * .2, v = .1 + Math.random() * .2; bits.push({ x: across(i), y: seatY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 700 + Math.random() * 500, r: 1.2 + Math.random() * 1.4, c: ['#ffd05c', '#7df0c3', '#ffffff'][n % 3] }); } },
  };
})();
