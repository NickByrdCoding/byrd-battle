// How each opponent thinks. `engine.go(fen,{depth,skill,pv})` resolves to {best,lines:[{cp,pv}]}.
import { Chess } from './chess.js';

export const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const rnd = n => Math.floor(Math.random() * n);
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const uci = m => m.from + m.to + (m.promotion || '');
export const parse = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });

export function material(ch, me = 'w') {
  let s = 0;
  for (const row of ch.board()) for (const p of row) if (p) s += (p.color === me ? 1 : -1) * VAL[p.type];
  return s;
}

// Does this move offer material? True for sacrifices (and for hopeful blunders).
export function isSac(fen, mv) {
  const c = new Chess(fen), m = c.move(mv);
  if (m.promotion) return false;
  const takers = c.moves({ verbose: true }).filter(x => x.to === m.to && x.captured);
  if (!takers.length) return false;
  const least = Math.min(...takers.map(x => VAL[x.piece] || 99));
  const defended = c.isAttacked(m.to, m.color);
  return VAL[m.piece] - VAL[m.captured || 'k'] - (defended ? least : 0) >= 1 && VAL[m.piece] >= 3;
}

// Small backup search, used only if the real engine cannot start.
export function backup(fen) {
  const c = new Chess(fen), me = c.turn();
  let best = null, top = -1e9;
  for (const m of c.moves({ verbose: true })) {
    c.move(m);
    let worst = c.isCheckmate() ? 1e6 : material(c, me);
    if (!c.isGameOver()) for (const r of c.moves({ verbose: true })) {
      if (r.captured) worst = Math.min(worst, material(c, me) - VAL[r.captured] + (c.isAttacked(r.to, me) ? VAL[r.piece] : 0));
    }
    c.undo();
    const s = worst + Math.random() * .4;
    if (s > top) { top = s; best = m; }
  }
  return uci(best);
}

export async function engineMove(engine, fen, opts) {
  try { return (await engine.go(fen, opts)).best; } catch { return backup(fen); }
}

// Nicky: looks at several good moves and falls for the most violent one.
export async function nickyMove(engine, fen, { depth, noise }) {
  let lines;
  try { lines = (await engine.go(fen, { depth, skill: 20, pv: 6 })).lines; } catch { return backup(fen); }
  const top = Math.max(...lines.map(l => l.cp));
  const pool = lines.filter(l => l.cp > top - 130).map(l => {
    const u = l.pv.split(' ')[0], c = new Chess(fen), m = c.move(parse(u));
    return { u, s: l.cp + (c.inCheck() ? 30 : 0) + (m.captured ? 15 : 0) + (isSac(fen, parse(u)) ? 55 : 0) + gauss() * noise };
  });
  return pool.sort((a, b) => b.s - a.s)[0].u;
}

// Mom: likes tidy moves and taking things, does not look ahead.
export function momMove(fen) {
  const c = new Chess(fen);
  const ms = c.moves({ verbose: true });
  return uci(ms.map(m => ({ m, s: Math.random() * 3 + (m.captured ? VAL[m.captured] * .5 : 0) + (m.piece === 'k' ? -1 : 0) + ('de'.includes(m.to[0]) ? .4 : 0) }))
    .sort((a, b) => b.s - a.s)[0].m);
}

// Mom's house rules: moves that are not chess. Returns {from,to,piece,taken,fen} or null.
const F = 'abcdefgh', at = (x, y) => x >= 0 && x < 8 && y >= 1 && y <= 8 ? F[x] + y : null;
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const HOP = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];
// `steal` limits it to taking the queen or a rook: 'reach' by a wrong move, 'any' by simply walking over.
export function momCheat(fen, steal) {
  const c = new Chess(fen), me = c.turn(), him = me === 'w' ? 'b' : 'w', out = [];
  const back = me === 'b' ? 1 : -1;
  for (const row of c.board()) for (const p of row) {
    if (!p || p.color !== me || p.type === 'q' || p.type === 'k') continue;
    const x = F.indexOf(p.square[0]), y = +p.square[1], to = [];
    const slide = ds => ds.forEach(([dx, dy]) => { for (let i = 1; i < 8; i++) { const s = at(x + dx * i, y + dy * i); if (!s) break; to.push(s); if (c.get(s)) break; } });
    if (p.type === 'n') slide(DIAG);
    if (p.type === 'r') slide(DIAG);
    if (p.type === 'b') HOP.forEach(([a, b]) => to.push(at(x + a, y + b)));
    if (p.type === 'p') [[0, back], [1, 0], [-1, 0]].forEach(([a, b]) => { const s = at(x + a, y + b); if (s && s[1] !== '1' && s[1] !== '8') to.push(s); });
    if (steal === 'any') for (const r of c.board()) for (const t of r) if (t) to.push(t.square);
    for (const s of to) {
      if (!s) continue;
      const t = c.get(s);
      if (t && (t.color === me || t.type === 'k')) continue;
      if (steal ? !'qr'.includes(t?.type || '-') : t?.type === 'q') continue;
      if (p.type === 'p' && '18'.includes(s[1])) continue;
      const far = Math.max(Math.abs(x - F.indexOf(s[0])), Math.abs(y - s[1]));
      const d = new Chess(fen);
      d.remove(p.square); d.remove(s); d.put({ type: p.type, color: me }, s);
      const f = d.fen().split(' ');
      const next = [f[0], him, f[2], '-', '0', +f[5] + 1].join(' ');
      let n; try { n = new Chess(next); } catch { continue; }
      const king = n.findPiece({ type: 'k', color: me })[0];
      if (n.isAttacked(king, him) || n.isGameOver()) continue;
      out.push({ from: p.square, to: s, piece: p.type, taken: t?.type, fen: next, s: steal ? Math.random() * 4 - far : (t ? VAL[t.type] * 2 : 0) + Math.random() * 2 });
    }
  }
  return out.sort((a, b) => b.s - a.s)[0] || null;
}

// Could White checkmate on the next move?
export function mateNext(fen) {
  const c = new Chess(fen);
  return c.moves({ verbose: true }).some(m => { c.move(m); const x = c.isCheckmate(); c.undo(); return x; });
}

// Mom's turn: an ordinary move or one of her own. Once a game she helps herself to the queen or a rook,
// on turn `stealAt` or sooner if checkmate is coming.
export function momTurn(fen, g) {
  if (!g.stole) {
    const u = momMove(fen), c = new Chess(fen); c.move(parse(u));
    const late = g.mine >= g.stealAt || mateNext(c.fen());
    const x = (g.mine >= 3 || late) && momCheat(fen, 'reach') || late && momCheat(fen, 'any');
    if (x) { g.stole = true; return { cheat: x }; }
    return { u };
  }
  const due = g.mine >= 4 + g.cheats * 4;
  const cheat = g.cheats < g.m.cheats && (due || new Chess(fen).inCheck()) && momCheat(fen);
  return cheat ? { cheat } : { u: momMove(fen) };
}

export const ALEX_FEN = '8/3b1pk1/6p1/7p/1P5P/3N2P1/5PK1/8 w - - 0 1';
export const NICKY_FEN = 'r1r3k1/pp1bpp1p/3p2pQ/q3n2n/3NP3/1BN2P2/PPP3P1/2KR3R b - - 0 15';
// Tuned so a player of about 2000 wins roughly one try in five against Alex, Nicky and Dad.
// `n` is how many times the level has been lost: only Mom eases off.
export const LEVELS = [
  { id: 'mom', name: 'Mom', rating: '250', mercy: n => ({ cheats: Math.max(1, 5 - n) }) },
  { id: 'alex', name: 'Alex', rating: '1600', fen: ALEX_FEN, mercy: () => ({ skill: 18, depth: 12 }) },
  { id: 'nicky', name: 'Nicky', rating: '1800', fen: NICKY_FEN, first: 'c8c3', mercy: () => ({ depth: 12, noise: 15, moves: 20 }) },
  { id: 'dad', name: 'Dad', rating: '2000+', mercy: () => ({ skill: 12, depth: 8 }) }
];
export const botMove = (engine, id, fen, m) => id === 'nicky' ? nickyMove(engine, fen, m) : engineMove(engine, fen, m);
