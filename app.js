import { Chess } from './chess.js';
import { LEVELS, VAL, parse, material, isSac, momTurn, botMove } from './bots.js';
import { face, gift, TALK, PRIZE } from './people.js';

const $ = id => document.getElementById(id), pick = a => a[Math.floor(Math.random() * a.length)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const FILES = 'abcdefgh', KEY = 'beat-the-family-1';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* saved progress */
let save = { level: 0, lost: [0, 0, 0, 0] };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.lost?.length === 4) save = s; } catch {}
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };

/* engine worker, one search at a time */
const engine = {
  w: null, dead: false, chain: Promise.resolve(),
  state: 'starting',
  // Try the engine file directly, then as a blob, and wait for it to answer.
  boot() {
    const attempt = make => new Promise(async (ok, no) => {
      const t = setTimeout(() => no(new Error('no answer')), 15000);
      try {
        const w = await make();
        w.onerror = e => { clearTimeout(t); no(e); };
        w.onmessage = e => { if (String(e.data).includes('uciok')) { clearTimeout(t); ok(w); } };
        w.postMessage('uci');
      } catch (e) { clearTimeout(t); no(e); }
    });
    this.chain = attempt(() => new Worker('stockfish.js'))
      .catch(() => attempt(async () => new Worker(URL.createObjectURL(new Blob([await (await fetch('stockfish.js')).text()], { type: 'text/javascript' })))))
      .then(w => { this.w = w; this.state = 'ready'; w.onerror = () => { this.dead = true; this.fail?.(new Error('engine')); }; })
      .catch(() => { this.dead = true; this.state = 'blocked, using the weak backup'; })
      .then(() => preview(true));
  },
  go(fen, o) { const p = this.chain.then(() => this.run(fen, o)); this.chain = p.catch(() => {}); return p; },
  run(fen, { depth = 8, skill = 20, pv = 1 }) {
    return new Promise((ok, no) => {
      if (this.dead) return no(new Error('engine'));
      const L = {}, t = setTimeout(() => { this.dead = true; this.w.terminate(); no(new Error('timeout')); }, 40000);
      this.fail = e => { clearTimeout(t); no(e); };
      this.w.onmessage = e => {
        const l = String(e.data), m = l.match(/multipv (\d+) score (cp|mate) (-?\d+).* pv (.+)/);
        if (m) L[m[1]] = { cp: m[2] === 'cp' ? +m[3] : m[3] > 0 ? 10000 - m[3] : -10000 - m[3], pv: m[4] };
        if (l.startsWith('bestmove')) { clearTimeout(t); ok({ best: l.split(' ')[1], lines: Object.values(L) }); }
      };
      for (const c of ['setoption name Skill Level value ' + skill, 'setoption name MultiPV value ' + pv, 'position fen ' + fen, 'go depth ' + depth]) this.w.postMessage(c);
    });
  }
};

/* sound */
let ac, muted = false;
function beep(kind) {
  if (muted) return;
  try {
    ac ||= new AudioContext();
    const seq = { move: [[190, .05]], take: [[130, .07], [95, .06]], check: [[520, .08], [660, .1]], win: [[523, .13], [659, .13], [784, .13], [1047, .3]], lose: [[300, .18], [220, .3]], loud: [[110, .12], [165, .12], [220, .35]] }[kind];
    let t = ac.currentTime;
    for (const [f, d] of seq) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = kind === 'loud' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(kind === 'loud' ? .12 : .25, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); t += d * .8;
    }
  } catch {}
}

/* game state. G is replaced for each new game, so late replies to an old one are ignored. */
let G = null;
const piece = k => `<svg viewBox="0 0 40 40"><use href="#${k}"/></svg>`;

function newGame(i) {
  const lv = LEVELS[i], n = save.lost[i];
  G = { i, lv, talk: TALK[lv.id], ch: lv.fen ? new Chess(lv.fen) : new Chess(), m: lv.mercy(n),
    log: [], last: [], sel: null, pre: null, over: false, live: false, mine: 0, quiet: 0, cheats: 0, stole: false, stealAt: 4 + Math.floor(Math.random() * 3), used: new Set(), cheatSq: null, view: null };
  G.hist = [{ fen: G.ch.fen(), last: [], cheat: null }];
  G.startMat = tally(G.ch);
  say(G.talk.intro, 'calm'); draw();
}
const tally = ch => { const c = { w: {}, b: {} }; for (const r of ch.board()) for (const p of r) if (p) c[p.color][p.type] = (c[p.color][p.type] || 0) + 1; return c; };

function say(text, mood = 'calm', loud = false) {
  $('say').style.visibility = ''; $('say').textContent = text; $('say').classList.toggle('loud', loud); $('say').classList.toggle('long', text.length > 84); $('face').innerHTML = face(G.lv.id, mood); G.quiet = 0;
  if (!calm) $('say').animate?.([{ transform: 'scale(.94)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'ease-out' });
}
// Prefers lines not heard yet this game.
const line = (list, mood) => { const fresh = list.filter(t => !G.used.has(t)), t = pick(fresh.length ? fresh : list); G.used.add(t); say(t, mood); };

/* drawing */
const sqs = {};
for (let r = 8; r >= 1; r--) for (let f = 0; f < 8; f++) {
  const b = document.createElement('button'), s = FILES[f] + r;
  b.className = 'sq' + ((f + r) % 2 ? '' : ' d'); b.dataset.s = s; sqs[s] = b; $('board').append(b);
}
for (const s in sqs) sqs[s].base = sqs[s].className;

function draw() {
  const old = G.view === null ? null : G.hist[G.view], ch = old ? new Chess(old.fen) : G.ch, last = old ? old.last : G.last, cheatSq = old ? old.cheat : G.cheatSq;
  const legal = !old && G.sel && myTurn() ? ch.moves({ square: G.sel, verbose: true }) : [];
  const chk = ch.inCheck() ? ch.findPiece({ type: 'k', color: ch.turn() })[0] : null;
  for (const s in sqs) {
    const p = ch.get(s), b = sqs[s], h = legal.find(m => m.to === s);
    b.className = b.base + (last.includes(s) ? ' last' : '') + (cheatSq?.includes(s) ? ' cheat' : '') + (s === G.sel ? ' sel' : '') + (s === chk ? ' chk' : '') + (G.pre && (G.pre.from === s || G.pre.to === s) ? ' pre' : '') + (h ? ' hint' + (h.captured ? ' cap' : '') : '');
    b.innerHTML = (s[0] === 'a' ? `<i class="r">${s[1]}</i>` : '') + (s[1] === '1' ? `<i class="f">${s[0]}</i>` : '') + (p ? piece(p.color + p.type) : '');
    b.setAttribute('aria-label', s + (p ? ` ${p.color === 'w' ? 'white' : 'black'} ${{ p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }[p.type]}` : ''));
  }
  const now = tally(ch), gone = c => { let s = 0; for (const t of 'pnbrq') s += Math.max(0, (G.startMat[c][t] || 0) - (now[c][t] || 0)) * VAL[t]; return s; };
  const bar = (id, name, sub, taken) => `${id === 'you' ? face(id) : ''}<div><b>${name}</b> <small>${sub}</small><div class="took">${taken ? 'Captured ' + taken + (taken === 1 ? ' point' : ' points') : 'Nothing captured'}</div></div>`;
  $('top').innerHTML = bar(G.lv.id, G.lv.name, G.lv.rating, gone('w'));
  $('bottom').innerHTML = bar('you', 'You', G.lv.id === 'nicky' ? `Survived ${Math.min(G.mine, G.m.moves)} of ${G.m.moves} moves` : '', gone('b'));
  $('ladder').innerHTML = LEVELS.map((l, i) => `<div class="${i < save.level ? 'won' : i === G.i ? 'now' : ''}">${face(l.id, i < save.level ? 'mad' : 'calm')}${i < save.level ? 'Beaten' : l.name}</div>`).join('') + `<div class="gift">${gift(false)}Gift</div>`;
  let sub = G.talk.sub;
  if (G.lv.id === 'nicky') { sub = `Last ${G.m.moves} moves and don't finish behind on material. A checkmate or a draw also wins.`; }
  $('goal').innerHTML = `${G.talk.rule}<span>${sub}</span>` + (G.lv.id === 'nicky' ? `<span>Move ${Math.min(G.mine, G.m.moves)} of ${G.m.moves}. Material: ${(x => x === 0 ? 'even' : x > 0 ? 'you are up ' + x : 'you are down ' + -x)(material(G.ch))}.</span>` : '');
  $('meter').hidden = G.lv.id !== 'nicky'; $('meter').firstChild.style.width = Math.min(100, 100 * G.mine / (G.m.moves || 1)) + '%';
  const first = G.lv.first ? 1 : 0; let h = '';
  const L = first ? ['…', ...G.log] : G.log;
  for (let i = 0; i < L.length; i += 2) h += `<span>${i / 2 + 1}.</span>` + [i, i + 1].map(k => L[k] && k >= first ? `<button data-k="${k - first + 1}">${L[k]}</button>` : `<div>${L[k] || ''}</div>`).join('');
  const box = $('moves'), at = old ? G.view : G.hist.length - 1; box.innerHTML = h;
  const cur = box.querySelector(`[data-k="${at}"]`); cur?.classList.add('cur');
  if (!old) box.scrollTop = 1e6; else box.scrollTop = cur ? cur.offsetTop - box.offsetTop - 60 : 0;
  $('board').classList.toggle('past', !!old);
  $('back').disabled = at === 0; $('fwd').disabled = !old;
  $('resign').disabled = !G.live;
}
function slide(from, to) {
  const e = sqs[to].querySelector('svg'); if (calm || !e || !e.animate) return;
  const a = sqs[from].getBoundingClientRect(), b = sqs[to].getBoundingClientRect();
  sqs[to].style.zIndex = 3;
  e.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 150, easing: 'ease-out' }).onfinish = () => { sqs[to].style.zIndex = ''; };
}

/* player input: click, drag, and one queued premove */
const myTurn = () => G.live && !G.over && G.ch.turn() === 'w';
let drag = null;
$('board').addEventListener('pointerdown', e => {
  const s = e.target.closest?.('.sq')?.dataset.s; if (!s || !G.live || e.button) return;
  if (G.view !== null) { look(1e6); swallow = true; setTimeout(() => { swallow = false; }, 300); return; }
  const p = G.ch.get(s);
  if (G.pre) { G.pre = null; draw(); }
  if (p?.color === 'w') { drag = { s, x: e.clientX, y: e.clientY, was: G.sel === s }; if (!(G.sel && G.sel !== s && tryMove(G.sel, s, true))) { G.sel = s; draw(); } }
});
addEventListener('pointermove', e => {
  if (!drag) return;
  if (!drag.g && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5) {
    const p = G.ch.get(drag.s); if (!p) { drag = null; return; }
    const g = drag.g = document.createElement('div'); g.id = 'ghost'; g.innerHTML = piece(p.color + p.type);
    g.style.width = g.style.height = sqs.a1.offsetWidth + 'px'; document.body.append(g);
    const own = sqs[drag.s].querySelector('svg'); if (own) own.style.opacity = .3;
  }
  if (drag.g) { drag.g.style.left = e.clientX + 'px'; drag.g.style.top = e.clientY + 'px'; }
});
addEventListener('pointerup', e => {
  const d = drag; drag = null; if (!d?.g) return;
  d.g.remove(); d.done = true; swallow = true; setTimeout(() => { swallow = false; }, 0);
  const s = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.sq')?.dataset.s;
  if (s && s !== d.s) tryMove(d.s, s); else draw();
});
addEventListener('pointercancel', () => { drag?.g?.remove(); drag = null; });
let swallow = false;
$('board').addEventListener('click', e => {
  const s = e.target.closest?.('.sq')?.dataset.s; if (!s || swallow || !G.live) return;
  if (G.view !== null) { look(1e6); return; }
  const p = G.ch.get(s);
  if (e.detail === 0 && p?.color === 'w') { G.sel = s; draw(); return; }
  if (G.sel && s !== G.sel && p?.color !== 'w') tryMove(G.sel, s);
});
// The king dropped on his own rook also castles, as long as castling is legal.
function castleTo(from, to) {
  const k = G.ch.get(from), r = G.ch.get(to), side = to[0] === 'h' ? 'g1' : 'c1';
  return from === 'e1' && k?.type === 'k' && r?.type === 'r' && r.color === k.color && G.ch.moves({ square: from, verbose: true }).some(x => x.to === side && x.san.startsWith('O-O')) ? side : to;
}
function tryMove(from, to, probe) {
  if (!G.live || G.over) return false;
  if (!myTurn()) { if (probe) return false; G.pre = { from, to }; G.sel = null; draw(); return true; }
  to = castleTo(from, to);
  const m = G.ch.moves({ square: from, verbose: true }).filter(x => x.to === to);
  if (!m.length) { if (!probe) { G.sel = null; draw(); } return false; }
  if (m[0].promotion) { promote(from, to); return true; }
  mine({ from, to }); return true;
}
function promote(from, to) {
  const g = G, d = document.createElement('div'); d.id = 'promo';
  d.innerHTML = [...'qrbn'].map(t => `<button data-t="${t}" aria-label="Promote to ${{ q: 'queen', r: 'rook', b: 'bishop', n: 'knight' }[t]}">${piece('w' + t)}</button>`).join('');
  for (const ev of ['pointerdown', 'click']) d.addEventListener(ev, e => e.stopPropagation());
  d.addEventListener('click', e => { const t = e.target.closest('button')?.dataset.t; d.remove(); if (t && g === G && myTurn()) mine({ from, to, promotion: t }); else draw(); });
  $('board').append(d);
}

/* looking back through the game: arrow keys, buttons or a click on a move */
const record = () => { G.hist.push({ fen: G.ch.fen(), last: G.last, cheat: G.cheatSq }); G.view = null; };
function look(k) {
  const end = G.hist.length - 1, was = G.view ?? end; k = Math.max(0, Math.min(end, k));
  if (k === was) return;
  G.view = k === end ? null : k; G.sel = null; $('promo')?.remove(); draw();
  const h = G.hist[Math.max(k, was)], [a, b] = h.last.length ? h.last : h.cheat || [];
  if (a && Math.abs(k - was) === 1) k > was ? slide(a, b) : slide(b, a);
}
const step = d => look((G.view ?? G.hist.length - 1) + d);
addEventListener('keydown', e => {
  const f = { ArrowLeft: () => step(-1), ArrowRight: () => step(1), ArrowUp: () => look(0), ArrowDown: () => look(1e6) }[e.key];
  if (!f || !G || drag || !$('modal').hidden || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault(); f();
});
$('back').onclick = () => step(-1); $('fwd').onclick = () => step(1);
$('moves').addEventListener('click', e => { const k = e.target.dataset.k; if (k) look(+k); });

/* turns */
function apply(mv) {
  const m = G.ch.move(mv); G.log.push(m.san); G.last = [m.from, m.to]; G.sel = null; G.cheatSq = null; record();
  draw(); slide(m.from, m.to); beep(G.ch.inCheck() ? 'check' : m.captured ? 'take' : 'move');
  return m;
}
function mine(mv) {
  const m = apply(mv); G.mine++;
  if (finished()) return;
  const nicky = G.lv.id === 'nicky', talks = !nicky || (G.quiet > 1 && Math.random() < .3);
  if (talks && m.captured && (VAL[m.captured] >= 3 || Math.random() < .4)) { line(G.talk.lost, 'up'); if (nicky) G.quiet = -1; }
  else if (talks && G.ch.inCheck()) { line(G.talk.checked, 'mad'); if (nicky) G.quiet = -1; }
  theirs();
}
function finished() {
  const { ch } = G;
  if (ch.isCheckmate()) { end(ch.turn() === 'b' ? 'win' : 'lose', 'Checkmate.'); return true; }
  if (ch.isDraw()) { end(G.lv.id === 'nicky' ? 'win' : 'draw', ch.isStalemate() ? 'Stalemate.' : 'Drawn position.'); return true; }
  return false;
}

async function theirs() {
  const g = G, { ch, lv, talk } = g, fen = ch.fen(), t0 = performance.now();
  let u, cheat = null;
  if (lv.id === 'mom') {
    ({ u, cheat = null } = momTurn(fen, g));
  } else if (g.mine === 0 && lv.first) u = lv.first;
  else u = await botMove(engine, lv.id, fen, g.m);
  // Human-looking pace.
  const think = lv.id === 'mom' ? 900 + Math.random() * 900 : ch.moves().length < 3 ? 500 : g.mine === 0 && lv.first ? 1400 : 900 + Math.random() * (g.mine < 6 ? 1200 : 2600);
  await wait(Math.max(0, think - (performance.now() - t0)));
  if (g !== G || g.over) return;

  if (cheat) {
    g.cheats++; g.ch.load(cheat.fen);
    g.log.push({ n: 'N', b: 'B', r: 'R', p: '' }[cheat.piece] + cheat.to + '??'); g.last = []; g.sel = null; g.cheatSq = [cheat.from, cheat.to]; record();
    draw(); slide(cheat.from, cheat.to); beep(cheat.taken ? 'take' : 'move'); say(pick(talk.steal[cheat.taken] && !g.told ? talk.steal[cheat.taken] : talk.cheat[cheat.piece]), 'up'); g.told ||= cheat.taken in talk.steal;
  } else {
    const sac = lv.id === 'nicky' && isSac(fen, parse(u)), m = apply(parse(u));
    if (sac) { say(talk.sac[0], 'mad', true); beep('loud'); }
    else if (lv.id === 'nicky' && !(++g.quiet > 2 && Math.random() < .6)) { if (g.quiet > 0) $('say').style.visibility = 'hidden'; } // mostly he just plays
    else if (lv.id === 'nicky') ch.inCheck() ? line(talk.check, 'smug') : line(m.captured ? talk.took : talk.chat, 'smug');
    else if (ch.inCheck()) line(talk.check, lv.id === 'mom' ? 'up' : 'smug');
    else if (m.captured && (VAL[m.captured] >= 3 || Math.random() < .4)) line(talk.took, lv.id === 'mom' ? 'up' : 'smug');
    else if (++g.quiet >= 3 && Math.random() < .5) line(talk.chat, pick(lv.id === 'mom' ? ['calm', 'up'] : ['calm', 'smug', 'up']));
  }
  if (finished()) return;
  if (lv.id === 'nicky' && g.mine >= g.m.moves) {
    const x = material(ch); return end(x >= 0 ? 'win' : 'lose', x >= 0 ? 'You survived the attack.' : `You lasted, but you are down ${-x} points.`);
  }
  if (g.pre) { const { from } = g.pre, to = castleTo(from, g.pre.to); g.pre = null; const m = ch.moves({ square: from, verbose: true }).find(x => x.to === to); if (m) mine({ from, to, promotion: m.promotion && 'q' }); else draw(); }
}

/* cards */
function card(html, go, cls = '') {
  $('promo')?.remove(); $('card').className = cls; $('card').innerHTML = html; $('modal').hidden = false;
  const b = $('card').querySelector('button'); if (b) { b.onclick = go; b.focus({ preventScroll: true }); }
}
function intro(i) {
  if (named() >= 0) history.replaceState(null, '', '#' + LEVELS[i].id);
  newGame(i); const t = G.talk, n = save.lost[i];
  card(`<div class="pic">${face(G.lv.id, i ? 'smug' : 'up')}</div><h2>${t.title}</h2>${t.rules ? t.rules(G.m.moves) : `<p>${n ? t.mercy : i === 3 && save.skipped ? t.introSkipped : t.intro}</p><p><b>${t.rule}</b> ${t.sub}</p>`}<button class="btn go">Play ${G.lv.name}</button>`, () => {
    $('modal').hidden = true; G.live = true; line(t.rules && n ? [t.mercy] : t.start, i ? 'smug' : 'calm'); draw(); beep('move');
    if (G.lv.first) theirs();
  });
}
function end(res, why) {
  if (G.over) return; G.over = true; G.live = false; G.pre = null; const g = G, i = g.i;
  draw(); beep(res === 'win' ? 'win' : 'lose');
  if (res === 'win') { save.level = Math.max(save.level, i + 1); store(); say(g.talk.lose, 'mad'); }
  else { save.lost[i]++; store(); say(res === 'draw' ? g.talk.draw : g.talk.win, 'up'); }
  setTimeout(() => {
    if (g !== G) return;
    if (res === 'win') card(`<div class="pic">${face(g.lv.id, 'mad')}</div><h2>You beat ${g.lv.name}</h2><p>${why}</p><p>“${g.talk.lose}”</p><button class="btn go">${i < 3 ? 'Next: ' + LEVELS[i + 1].name : 'Open your present'}</button>`, () => i < 3 ? intro(i + 1) : prize());
    else card(`<div class="pic">${face(g.lv.id, 'up')}</div><h2>${res === 'draw' ? 'A draw is not enough' : g.lv.name + ' wins this one'}</h2><p>${why}</p><p>“${res === 'draw' ? g.talk.draw : g.talk.win}”</p><button class="btn go">Try ${g.lv.name} again</button>`, () => intro(i));
  }, 1600);
}
function prize() {
  if (named() >= 0) history.replaceState(null, '', location.pathname + location.search);
  if (!G) newGame(3);
  beep('win');
  card(`<div class="pic">${gift(true)}</div><h2>${PRIZE.h}</h2><p>${save.skipped ? PRIZE.p.replace('all four of us', 'us') : PRIZE.p}</p><div class="says">${Object.entries(PRIZE.says).map(([k, v]) => `<div>${face(k, 'up')}“${v}”</div>`).join('')}</div><p>${PRIZE.mail}</p><button class="btn go">Play it all again</button>`, () => { save = { level: 0, lost: [0, 0, 0, 0] }; store(); hello(); }, 'win');
  if (!calm) for (let k = 0; k < 70; k++) {
    const e = document.createElement('div'), x = Math.random() * innerWidth;
    e.style.cssText = `position:fixed;top:-20px;left:${x}px;width:9px;height:14px;z-index:30;pointer-events:none;background:${pick(['#f2c14e', '#fff', '#6f9150', '#ff8f7a'])}`;
    document.body.append(e);
    e.animate([{ transform: 'none' }, { transform: `translate(${Math.random() * 160 - 80}px,${innerHeight + 60}px) rotate(${Math.random() * 1400}deg)` }], { duration: 2400 + Math.random() * 2600, delay: Math.random() * 900, easing: 'ease-in' }).onfinish = () => e.remove();
  }
}
function hello() {
  newGame(0);
  card(`<h2>Merry Christmas!</h2><div class="four">${LEVELS.map(l => face(l.id, l.id === 'mom' ? 'up' : 'smug')).join('')}</div><p>You need to beat us to find your gift. Best of luck!</p><button class="btn go">I'm ready</button>`, () => intro(0));
}

$('resign').onclick = () => { if (G.live) end('lose', 'You resigned.'); };
$('mute').onclick = () => { muted = !muted; $('mute').textContent = muted ? 'Sound off' : 'Sound on'; };
const bulbs = ['#e0453a', '#f2c14e', '#6fae5a', '#5aa3d8'];
$('lights').innerHTML = '<path d="' + Array.from({ length: 10 }, (_, i) => `M${i * 160} 2q80 28 160 0`).join('') + '" fill="none" stroke="#5a564f" stroke-width="2"/>' + Array.from({ length: 50 }, (_, i) => { const t = (i % 5 + .5) / 5; return `<circle cx="${i * 32 + 16}" cy="${2 + 56 * t * (1 - t) + 7}" r="5.500" fill="${bulbs[i % 4]}"/>`; }).join('');

// Add #preview to the link to jump straight to any level.
function preview(only) {
  $('skip').hidden = location.hash !== '#preview'; if ($('skip').hidden) return;
  $('skip').innerHTML = LEVELS.map(l => l.name).concat('Gift').map((n, i) => `<button class="btn" data-i="${i}">${n}</button>`).join('') + `<div>Chess engine: ${engine.state}</div>`;
  if (only === true) return;
  $('skip').onclick = e => { const i = e.target.dataset.i; if (i === undefined) return; if (+i === 4) prize(); else { save.level = +i; intro(+i); } };
  if ($('modal').hidden === false && !G.live) $('modal').hidden = true;
}
// #dad (or a link ending in /Dad, sent here by 404.html) starts that opponent. The name follows him to
// the next level, so a refresh does not send him back to the start.
const named = () => LEVELS.findIndex(l => '#' + l.id === location.hash.toLowerCase());
function jump() {
  const i = named(); if (i < 0) return false;
  if (i > save.level) { save.skipped = true; store(); }
  intro(i); return true;
}
if (jump()) ; else if (save.level >= 4) prize(); else if (save.level || save.lost[0]) intro(save.level); else hello();
engine.boot(); preview(); addEventListener('hashchange', () => { preview(); jump(); });
