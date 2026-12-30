// The two kinds of round.
// CATS: "name the thing closest to the target". The answers and their values are in data.js.
// YEARS and NUMS: "guess the number". Each is [question, answer, how to show it, the fact, where it comes from].
const GSM = 'GSMArena', RRP = 'Samsung Australia RRP, December 2026', FIX = 'Samsung Australia repair estimator, 23 December 2026', WIKI = 'Wikipedia';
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
  ['In what year was Samsung founded?', 1938, 'It began as a trading company. The name means “three stars”.', WIKI],
  ['In what year was Samsung Electronics founded?', 1969, 'The parent company was already 31 years old.', WIKI],
  ['In what year did Samsung make its first handheld mobile, the SH-100?', 1988, 'Its first car phone came four years earlier, in 1984.', WIKI],
  ['In what year did the very first Galaxy phone launch?', 2009, 'It was simply called the Samsung Galaxy, and arrived in June.', WIKI],
  ['In what year did the first Galaxy S go on sale?', 2010, 'It had a 4 inch screen and a 1,500 mAh battery.', GSM],
  ['In what year did the first Galaxy Tab go on sale?', 2010, 'A 7 inch tablet, first shown in Berlin that September.', WIKI],
  ['In what year did the first Galaxy Note go on sale?', 2011, 'Its 5.3 inch screen was considered enormous.', GSM],
  ['In what year did Samsung’s first smartwatch, the Galaxy Gear, go on sale?', 2013, 'It was shown in Berlin on the same day as the Note 3.', WIKI],
  ['In what year did the last Galaxy S with a removable battery come out?', 2014, 'That was the S5. The S6 sealed it in.', WIKI],
  ['In what year did Ellen DeGeneres take the famous Oscars selfie on a Galaxy Note 3?', 2014, 'It was retweeted more than 3.4 million times.', WIKI],
  ['In what year did Samsung Pay launch?', 2015, 'It could also pay at old swipe terminals.', WIKI],
  ['In what year was the Galaxy Note 7 recalled?', 2016, 'The first recall was announced on 2 September.', WIKI],
  ['In what year did Samsung announce Bixby?', 2017, 'It replaced S Voice.', WIKI],
  ['In what year did Samsung finish buying Harman, the company behind JBL and AKG?', 2017, 'The US$8 billion deal closed on 10 March.', WIKI],
  ['In what year did the first watch called Galaxy Watch come out?', 2018, 'Before it, Samsung’s watches were called Gear.', WIKI],
  ['In what year did the first Galaxy Fold go on sale?', 2019, 'It reached shops that September.', GSM],
  ['In what year did the first Galaxy Buds come out?', 2019, 'They took over from the Gear IconX.', WIKI],
  ['In what year did the first Galaxy Z Flip go on sale?', 2020, 'On Valentine’s Day.', WIKI],
  ['In what year did the last Galaxy Note come out?', 2020, 'The Note 20 and Note 20 Ultra, on 21 August.', GSM],
  ['In what year did the Galaxy S series lose its headphone jack?', 2020, 'The S20 was the first S phone without one.', WIKI],
  ['In what year did the Galaxy Ring come out?', 2024, 'It was announced beside the Fold6 and Flip6.', WIKI],
  ['In what year did Everland, Samsung’s theme park, open?', 1976, 'It opened as Yongin Farmland.', WIKI],
  ['In what year did Samsung’s chairman tell staff to “change everything except your wife and kids”?', 1993, 'Lee Kun-hee said it to executives he had gathered in Frankfurt.', WIKI],
  ['In what year did the Burj Khalifa, built by Samsung’s construction arm, open?', 2010, 'Samsung C&T built it with BESIX and Arabtec.', WIKI],
];
const NUMS = [
  ['How tall is the Burj Khalifa, built by Samsung’s construction arm?', 828, v => `${plain(v)} m`, 'Samsung C&T also worked on Taipei 101 and one of the Petronas Towers.', WIKI],
  ['How tall are the Petronas Towers? Samsung built one of the two.', 452, v => `${plain(v)} m`, 'Samsung built Tower 2, the eastern one.', WIKI],
  ['How tall is Taipei 101, which Samsung C&T helped to build?', 508, v => `${plain(v)} m`, 'It has 101 storeys above the ground.', WIKI],
  ['How many US dollars did Samsung pay for Harman, the owner of JBL?', 8e9, v => 'US$' + big(v), 'The biggest name in the box was JBL. AKG came with it.', WIKI],
  ['How many Galaxy S4 phones were sold?', 8e7, big, '10 million of them went in the first 27 days.', WIKI],
  ['How many Galaxy S III phones were ordered before it was released?', 9e6, big, 'Those orders came from more than 100 phone carriers.', WIKI],
  ['How many folds was the first Galaxy Fold rated for?', 2e5, plain, 'About five years of opening it 100 times a day.', WIKI],
  ['How many times was the Oscars selfie, taken on a Note 3, retweeted?', 3.4e6, big, 'It broke the old record in 35 minutes.', WIKI],
  ['How many levels of pressure could the Note 7’s S Pen sense?', 4096, plain, 'Twice as many as the 2,048 of earlier Notes.', WIKI],
  ['How many years of updates did Samsung promise for the Galaxy S24?', 7, v => `${v} years`, 'It was the first Galaxy S to get that many.', WIKI],
  ['How many people visited Everland, Samsung’s theme park, in 2018?', 5.85e6, big, 'That ranked it 19th in the world.', WIKI],
  ['How old was Lee Byung-chul when he founded Samsung?', 28, v => `${v} years old`, 'He started with trucks and property in Daegu.', WIKI],
  ['How many megapixels is the main camera on the Galaxy S26 Ultra?', 200, v => `${v} MP`, 'The Fold8 Ultra matches it.', GSM],
  ['How many watts can the Galaxy S26 Ultra charge at with a cable?', 60, v => `${v} W`, 'The S25 Ultra stopped at 45 W.', GSM],
  ['How many mAh was the battery in the first Galaxy S?', 1500, v => `${plain(v)} mAh`, 'And you could swap it for a spare.', GSM],
  ['How many grams does the Galaxy Z TriFold weigh?', 309, v => `${v} g`, 'It opens out to a 10 inch screen.', WIKI],
  ['How many millimetres thick is the Galaxy S25 Edge?', 5.8, v => `${v} mm`, 'The S25 Ultra is 8.2 mm.', GSM],
  ['How many dollars is a 1TB Galaxy Z Fold8 Ultra?', 3899, dollars, 'The 256GB one is $2,999.', RRP],
  ['How many dollars is a 1TB Tab S12 Ultra with LTE?', 3449, dollars, 'It is the most expensive tablet on our list.', RRP],
  ['How many dollars is a Galaxy Fit 3?', 149, dollars, 'It is the cheapest thing in this game.', RRP],
  ['How many dollars to replace a Galaxy Ring out of warranty?', 561, dollars, 'A new one is $699.', FIX],
  ['How many dollars to replace one lost or broken Buds4 Pro earbud?', 161, dollars, 'A whole new pair is $399.', FIX],
  ['How many dollars is the top quote for a Fold8 Ultra main screen?', 1260, dollars, 'Out of warranty. The outer screen is $361.', FIX],
  ['How many mAh is the battery in the Tab S12 Ultra?', 11600, v => `${plain(v)} mAh`, 'More than two S26 Ultras.', GSM],
  ['How many people worked for Harman, Samsung’s audio company, in 2025?', 39000, plain, 'JBL, AKG and Harman Kardon are all in there.', WIKI],
];
function big(v) { return v >= 1e9 ? +(v / 1e9).toFixed(2) + ' billion' : v >= 1e6 ? +(v / 1e6).toFixed(2) + ' million' : plain(v); }
