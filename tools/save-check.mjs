#!/usr/bin/env node
/* 存档的合并和清洗：node tools/save-check.mjs     改了 assets/js/save.js 或存储格式以后跑，发布检查会一起跑 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DAY = 864e5, D0 = Date.UTC(2026, 0, 1);
export function saveCheck() {
  const w = {}; w.window = w; vm.createContext(w); vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js/save.js'), 'utf8'), w); const { clean, merge, stat } = w.RCI.saveCore, bad = [], J = JSON.stringify, say = (ok, t) => { if (!ok) bad.push(t); };
  const sort = v => v && typeof v === 'object' ? Array.isArray(v) ? [...v].sort() : Object.fromEntries(Object.keys(v).sort().map(k => [k, sort(v[k])])) : v, same = (a, b) => J(sort(a)) === J(sort(b));
  const A = clean({ 'prog.x1': { 1: { seen: [0, 1, 2], n: 5, at: 2, quiz: .5, g: { 1: 0 } } }, 'last.x1': 1, now: { c: 'x1', ch: 1, t: 100 }, srs: { 'x1/1/0': { b: 0, due: D0 + 11 * DAY }, 'x1/1/1': { b: 2, due: D0 + 8 * DAY } }, log: { q: { 'x1/1/0': { n: 3, ok: 1, w: { 2: 2 } } }, g: {}, u: { 'x1/1/2': 1 } }, 'mock.x1.0': { left: 5, done: 1, sc: { '0.0': 3 }, at: 9 }, level: 'phys', hard: false });
  const B = clean({ 'prog.x1': { 1: { seen: [2, 3], n: 5, at: 3, quiz: .8, g: { 1: 1, 3: 2 } }, 2: { seen: [0], n: 4, at: 0 } }, 'last.x1': 2, 'prog.y2': { 1: { seen: [0], n: 3 } }, now: { c: 'x1', ch: 2, t: 200 }, srs: { 'x1/1/0': { b: 3, due: D0 + 18 * DAY }, 'x1/1/1': { b: 3, due: D0 + 21 * DAY } }, log: { q: { 'x1/1/0': { n: 2, ok: 1, w: { 2: 1 } } }, g: {}, u: {} }, 'mock.x1.0': { left: 99, done: 0, sc: {}, at: 50 }, level: 'easy' });
  const M = merge(A, B), R = merge(B, A), c = M['prog.x1'][1];
  say(same(c.seen, [0, 1, 2, 3]) && M['prog.x1'][2] && M['prog.y2'], '看过的步没有取并集'); say(c.at === 3 && c.quiz === .8 && c.g[1] === 1 && c.g[3] === 2 && M['last.x1'] === 2 && M.now.ch === 2, '位置没有以更新的那边为准');
  say(R['last.x1'] === 2 && R['prog.x1'][1].at === 3, '旧存档冲掉了新位置'); say(M.srs['x1/1/0'].b === 0 && M.srs['x1/1/1'].b === 3, '复习题没有以最近答的那次为准（x1/1/0：存档里 1 月 3 日答对，这台机器 11 日答错）');
  say(M.log.q['x1/1/0'].n === 3 && M.log.u['x1/1/2'], '答题记录重复累加或丢了'); say(M['mock.x1.0'].done === 1 && M['mock.x1.0'].sc['0.0'] === 3, '没做完的卷子冲掉了成绩'); say(M.level === 'phys' && M.hard === false && merge({}, B).level === 'easy', '偏好没按规矩来');
  say(same(merge(M, B), M) && same(merge(A, A), A), '同一份存档读两次，结果变了'); say(same(merge({}, clean(JSON.parse(J(A)))), A), '空机器读完和原来不一样'); say(stat(M).steps === 6 && stat(M).quiz === 2 && stat(M).mocks === 1, '统计不对');
  const E = clean({ 'prog.x1': { 1: { seen: ['<img>', -1, 1.5, 7], n: '<b>', at: '"', quiz: 'x' }, __proto__x: 1 }, 'last.x1': '<i>', srs: { 'x1/1/0': { b: 'a', due: 1 }, '<x>/1/1': { b: 1, due: 1 } }, now: { c: '"><script>', ch: 1, t: 1 }, evil: 1, undo: { d: 1 }, level: 'constructor', log: 5, 'mock.x1.0': { left: 'x' } });
  say(same(E, { 'prog.x1': { 1: { seen: [7] } }, srs: {}, log: { q: {}, g: {}, u: {} } }), '坏数据没有洗干净：' + J(E)); for (const v of [null, 5, 'x', [], [1]]) say(same(clean(v), {}), '怪输入没有洗成空：' + J(v));
  { const L = [['IN2064'], ['IN2228'], ['IN2106']], N = [['IN2064', 'IN2346'], ['IN2228'], ['IN2106']], p = (x, t) => clean({ plan: x, now: { c: 'x1', ch: 1, t } }), a = p({ d: 'see', de: 0, m: { 'see.W.IN2067': L } }, 1), b = p({ d: 'hand', de: 1, m: { 'see.W.IN2067': N, 'hand.W.IN2067': L } }, 2), n = merge(a, b).plan, o = merge(b, a).plan;
    say(n.d === 'hand' && same(n.m['see.W.IN2067'], N) && o.d === 'hand' && same(o.m['see.W.IN2067'], N) && n.m['hand.W.IN2067'], '自己改过的走法没有以新的那边为准'); say(same(p({ d: '<b>', de: 9, m: { 'see.W.IN2067': [['<img>'], [], []], 'x': L } }, 1).plan, { d: null, de: 1, m: {} }), '坏的走法没有洗干净'); }
  /* 引擎里新加了要存的东西，存档也要认得 */
  const KNOWN = clean({ hard: true, level: 'easy', log: {}, look: 'doc', qlang: 'q', speed: 1, srs: {}, toured: 1, start: 'W', robLine: 'in2067', plan: {}, now: { c: 'x', ch: 1, t: 1 } }), SKIP = ['mapView', 'saved', 'undo'];
  for (const f of ['app', 'home', 'map', 'exam', 'review', 'paths']) { const p = path.join(ROOT, `assets/js/${f}.js`); if (fs.existsSync(p)) for (const [, k] of fs.readFileSync(p, 'utf8').matchAll(/\bset\('([A-Za-z]+)',/g)) if (!(k in KNOWN) && !SKIP.includes(k)) bad.push(`${f}.js 存了 "${k}"，存档不认得，换机器会丢`); }
  return bad;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const b = saveCheck(); b.forEach(x => console.log('✗ ' + x)); console.log(b.length ? `${b.length} 处不对` : '存档：合并和清洗都对'); process.exit(b.length ? 1 : 0); }
