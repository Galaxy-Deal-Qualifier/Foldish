// The two kinds of round.
// CATS: "name the thing closest to the target". The answers and their values are in data.js.
// YEARS and NUMS: "guess the number". Each is [question, answer, how to show it, the fact, where it comes from]. sheet.js fills them in.
const GSM = 'GSMArena', RRP = 'Samsung Australia RRP, December 2026', FIX = 'Samsung Australia repair estimator, 23 December 2026';
const dollars = v => '$' + v.toLocaleString('en-AU'), plain = v => v.toLocaleString('en-AU');
const SC = { S: ['S series only', r => r[2] === 'S'], A: ['A series only', r => r[2] === 'A'], Z: ['Foldables only', r => r[2] === 'Z'], old: ['2020 and earlier', r => r[3] && r[3] < 2021], now: ['2021 and later', r => r[3] > 2020], T: ['Tablets only', r => r[2] === 'T'], P: ['Phones only', r => 'SNZAX'.includes(r[2])], N: ['No phones', r => 'TWB'.includes(r[2])] };
const CATS = {
  gram: { name: 'Phone weight', q: 'Name a Galaxy phone that weighs closest to', f: v => `${v} g`, step: 1, scopes: ['', 'S', 'Z', 'A', 'old', 'now'], hint: v => `About ${(v / 46).toFixed(1)} golf balls`, src: GSM },
  mah: { name: 'Phone battery', q: 'Name a Galaxy phone with a battery closest to', f: v => `${plain(v)} mAh`, step: 50, scopes: ['', 'S', 'Z', 'old'], hint: v => `About ${(v / 1500).toFixed(1)} times the first Galaxy S`, src: GSM },
  thin: { name: 'Phone thickness', q: 'Name a Galaxy phone with a body closest to', f: v => `${v} mm thick`, step: .1, scopes: ['', 'S', 'A', 'Z'], hint: () => 'Foldables are measured open', src: GSM },
  tgram: { name: 'Tablet weight', q: 'Name a Galaxy tablet that weighs closest to', f: v => `${v} g`, step: 1, scopes: [''], hint: v => `About ${(v / 162).toFixed(1)} Galaxy S25s`, src: GSM },
  tmah: { name: 'Tablet battery', q: 'Name a Galaxy tablet with a battery closest to', f: v => `${plain(v)} mAh`, step: 100, scopes: [''], hint: v => `About ${(v / 5000).toFixed(1)} times an S26 Ultra`, src: GSM },
  screen: { name: 'Screen size', q: 'Name a Galaxy device with a screen closest to', f: v => `${v} inches`, step: .1, scopes: ['', 'P', 'T'], hint: () => 'Foldables count the big inner screen', src: GSM },
  price: { name: 'Shelf price', q: 'Name something Galaxy with a price closest to', f: dollars, step: 10, scopes: ['', 'P', 'N'], hint: () => 'RRP of the cheapest version', src: RRP },
  scr: { name: 'Broken screen', q: 'Name a Galaxy phone whose screen repair is closest to', f: dollars, step: 5, scopes: ['', 'S', 'A', 'Z'], hint: () => 'Out of warranty. Foldables: the main screen, top quote', src: FIX },
  cam: { name: 'Broken camera', q: 'Name a Galaxy phone whose rear camera repair is closest to', f: dollars, step: 5, scopes: ['', 'S', 'A'], hint: () => 'Out of warranty', src: FIX },
  tscr: { name: 'Broken tablet', q: 'Name a Galaxy tablet whose screen repair is closest to', f: dollars, step: 5, scopes: [''], hint: () => 'Out of warranty', src: FIX },
  wmah: { name: 'Watch battery', q: 'Name a Galaxy Watch with a battery closest to', f: v => `${v} mAh`, step: 5, scopes: [''], hint: () => 'The biggest size of each model', src: GSM },
};
for (const [k, c] of Object.entries(CATS)) Object.assign(c, { id: k, all: DATA[k] });

const YEARS = [
];
const NUMS = [
];
function big(v) { return v >= 1e9 ? +(v / 1e9).toFixed(2) + ' billion' : v >= 1e6 ? +(v / 1e6).toFixed(2) + ' million' : plain(v); }
