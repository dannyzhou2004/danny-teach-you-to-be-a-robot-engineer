#!/usr/bin/env node
/* 教学质量体检：node tools/audit.mjs [课程id…] [--list | --json]    不带课程 = 全部；--list 列出要改的每一处；--json 给脚本用
   validate.mjs 查"会不会坏"，这里查"教得好不好"里能用数字看出来的部分：
   测验能不能靠猜（最长的就是对的 / 答案扎堆 / 答案按字母轮流 / 绝对化用词露馅）、动手比例、阅读量、没解释的缩写、连续重复的画面、空话。
   "选最长/最短能对%"：什么都不懂，每题都挑最长（或最短）的选项能对多少。两个数都该接近"瞎猜应为%"（测验/猜题）；最长压下去、最短冒上来就是改过头了。
   数字只用来找线索，改不改由人判断。 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), argv = process.argv.slice(2), LIST = argv.includes('--list'), ids = argv.filter(a => a[0] !== '-');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const plain = s => String(s ?? '').replace(/\\[\[(]([\s\S]*?)\\[\])]/g, (_, m) => m.replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}^_\\\s]/g, '')).replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, ' ').trim();
const len = s => plain(s).length, pct = (a, b) => b ? Math.round(100 * a / b) : 0;
const ABS = /总是|永远|一定(?!程度|范围|的)|必然|完全|绝对|所有情况|任何情况|根本不|从不|只能/, FILL = /让我们|众所周知|显而易见|不言而喻|值得注意的是|总而言之|综上所述|非常非常/;
// 标题在作答前就看得见。拿 RCI 七门课 326 道先猜题试过：人工改掉的 166 个标题里它报出 105 个；报出来的 144 个里 39 个没问题，所以要人看一眼
const ASKS = /[？?吗呢谁]|什么|怎么|怎样|哪|多少|几个|几步|如何|还是|(.)不\1|有没有|是不是|多大|多重|多远/, CLAIM = /不(?!变量|等式|动点|确定)|就|都|只|没|越|才|永远|更|够|必|等于|得|也|会|像|被|总|最(?!小二乘|大似然|大化|小化|优化)|，/;
const COMMON = new Set('TUM RCI ETC PDF CPU GPU USB LED URL HTML USA PC ID OK AI ML IT 2D 3D'.split(' '));
const COURSES = ids.length ? ids : fs.readdirSync(path.join(ROOT, 'courses')).filter(d => d[0] !== '_' && fs.existsSync(path.join(ROOT, 'courses', d, 'course.js')));
const rows = [], notes = [];

for (const id of COURSES) {
  const D = { ch: {}, terms: [] }, g = { console, Math, setTimeout, performance, R: String.raw, TEX: { html: s => s, errors: [] }, G2: {}, G3: {}, document: { createElement: () => ({ style: {} }) } };
  g.RCI = new Proxy({ course: c => { D.c = c; }, gloss: a => D.terms.push(...a), chapter: (n, c) => { D.ch[n] = c; } }, { get: (t, k) => k in t ? t[k] : undefined });
  g.window = g; g.self = g; vm.createContext(g); const run = f => vm.runInContext(read(f), g, { filename: f });
  run('assets/js/la.js'); run(`courses/${id}/course.js`); run(`courses/${id}/gloss.js`);
  const N = D.c.chapters.length; for (let n = 1; n <= N; n++) { const f = `courses/${id}/ch${String(n).padStart(2, '0')}.js`; if (fs.existsSync(path.join(ROOT, f))) run(f); }
  const known = new Set(D.terms.flatMap(t => [t.t, t.en, t.de, ...(t.k || [])]).join(' ').match(/[A-Za-z][A-Za-z0-9-]+/g)?.map(x => x.toUpperCase()) || []);
  const m = { id, steps: 0, act: 0, qn: 0, qLong: 0, qShare: 0, gn: 0, gLong: 0, absW: 0, absR: 0, read: 0, same: 0, lock: 0, claim: 0, out: 0, outR: 0, fill: 0, ex: 0, why: 0, abbr: new Map() }, pos = {}, allText = [];
  const opt = (w, q, kind) => {
    const L = q.o.map(len), a = L[q.a], rest = L.filter((_, i) => i !== q.a), longest = a > Math.max(...rest) * 1.15 && a - Math.max(...rest) >= 3;
    { const top = L.filter(x => x >= Math.max(...L) - 1).length, low = L.filter(x => x <= Math.min(...L) + 1).length;   // 差 1 个字看不出来，算并列，按并列个数均分
      m[kind + 'Max'] = (m[kind + 'Max'] || 0) + (a >= Math.max(...L) - 1 ? 1 / top : 0); m[kind + 'Min'] = (m[kind + 'Min'] || 0) + (a <= Math.min(...L) + 1 ? 1 / low : 0); }
    m[kind + 'n']++; m[kind + 'Share'] = (m[kind + 'Share'] || 0) + 1 / q.o.length; if (longest) { m[kind + 'Long']++; notes.push(`${id} ${w} 正确答案明显最长（${a} 对 ${Math.max(...rest)}）：${plain(q.o[q.a]).slice(0, 40)}`); }
    { const o = [...L].sort((x, y) => y - x); if (o[0] > o[1] * 1.15 && o[0] - o[1] >= 3) { m.out++; if (longest) m.outR++; } }
    q.o.forEach((o, i) => { if (ABS.test(plain(o))) i === q.a ? m.absR++ : m.absW++; }); if (kind === 'q') pos[q.a] = (pos[q.a] || 0) + 1;
  };
  for (const [n, c] of Object.entries(D.ch)) {
    let prev = '', chLen = 0; { const Q = c.quiz || []; for (let i = 1; i < Q.length; i++) { m.seqN = (m.seqN || 0) + 1; if (Q[i].a === (Q[i - 1].a + 1) % Q[i].o.length) m.seq = (m.seq || 0) + 1; } } (c.quiz || []).forEach((q, i) => opt(`第${n}章 测验${i + 1}`, q, 'q'));
    c.steps.forEach((s, i) => {
      const w = `第${n}章 第${i + 1}步`; m.steps++; if (s.knobs || s.drag) m.act++; if (s.ex) m.ex++; if (s.why) m.why++; if (s.g) opt(w + ' 先猜', s.g, 'g');
      const vis = String(s.draw || '') + String(s.build || '') + String(s.tick || ''); if (s.g && !/locked/.test(vis + String(s.init || ''))) { m.lock++; notes.push(`${id} ${w} 有先猜，但画面没处理锁定状态（s.locked）：去看锁定时的截图，确认没露答案`); }
      if (s.g) { const t = plain(s.title); if (!ASKS.test(t) && CLAIM.test(t)) { m.claim++; notes.push(`${id} ${w} 先猜步的标题像一句结论，看它有没有说漏答案：「${t}」 ✔「${plain(s.g.o[s.g.a]).slice(0, 40)}」`); } }
      if (vis === prev && vis) { m.same++; notes.push(`${id} ${w} 画面代码和上一步完全相同`); } prev = vis;
      const txt = [s.body, s.hard, s.mis, s.note, s.one, ...(s.why || []), s.ex?.q, ...(s.ex?.s || [])].map(plain).join(' '); chLen += txt.length; allText.push(txt);
      if (FILL.test(txt + plain(s.bodyS))) { m.fill++; notes.push(`${id} ${w} 有空话：${(txt + plain(s.bodyS)).match(FILL)[0]}`); }
      const raw = [s.body, s.bodyS].join(' ').replace(/\\[\[(][\s\S]*?\\[\])]/g, ' ').replace(/<[^>]+>/g, ' ');
      for (const a of raw.match(/(?<![A-Za-z0-9_])[A-Z][A-Z0-9]{1,5}(?![A-Za-z0-9_])/g) || []) if (!known.has(a) && !COMMON.has(a)) m.abbr.set(a, m.abbr.get(a) || `${n}-${i + 1}`);
    });
    m.read += chLen;
  }
  const nCh = Object.keys(D.ch).length, unused = D.terms.filter(t => !(t.k || [t.t]).some(k => allText.some(x => x.toLowerCase().includes(plain(k).toLowerCase())))).map(t => plain(t.t));
  rows.push({ 课程: id, 章: nCh, 步: m.steps, '可动手%': pct(m.act, m.steps), '有例题%': pct(m.ex, m.steps), '测验最长即对%': pct(m.qLong, m.qn), '猜题最长即对%': pct(m.gLong, m.gn), '测验选最长/最短能对%': `${pct(m.qMax, m.qn)}/${pct(m.qMin, m.qn)}`, '猜题选最长/最短能对%': `${pct(m.gMax, m.gn)}/${pct(m.gMin, m.gn)}`, '瞎猜应为%': `${pct(m.qShare, m.qn)}/${pct(m.gShare, m.gn)}`, '答案位置': [0, 1, 2, 3].map(i => pct(pos[i] || 0, m.qn)).join('/'), '绝对词 错/对': `${m.absW}/${m.absR}`, '每章千字': +(m.read / nCh / 1000).toFixed(1), 可能露答案: m.lock, 先猜标题像结论: m.claim, 重复画面: m.same, 空话: m.fill, 缩写: m.abbr.size, 闲置术语: unused.length });
  { const over = (k, w) => { const n = m[k + 'n']; if (n < 20) return; const base = pct(m[k + 'Share'], n); [['Max', '最长'], ['Min', '最短']].forEach(([s, t]) => { const v = pct(m[k + s], n); if (v > base + 10) notes.push(`${id} ${w}每题都选${t}的能对 ${v}%，瞎猜应为 ${base}%：长短在露馅，差一两个字也算`); }); }; over('q', '测验'); over('g', '先猜题'); }
  if (m.seqN >= 20 && pct(m.seq, m.seqN) >= 50) notes.push(`${id} 测验答案按 A、B、C、D 轮着排：相邻两题 ${pct(m.seq, m.seqN)}% 是"下一个字母"（随机约 25%），看几章就能猜中`);
  if (m.out >= 10) { const r = pct(m.outR, m.out); if (r >= 60 || r <= 8) notes.push(`${id} 有一项明显最长的题 ${m.out} 道，其中 ${r}% 最长的就是对的：${r >= 60 ? '看到长的就能选' : '看到长的就能排除'}`); }
  if (m.abbr.size) notes.push(`${id} 没登记进术语表的缩写（首次出现 章-步）：${[...m.abbr].map(x => x.join('@')).join(' ')}`); if (unused.length) notes.push(`${id} 正文里没出现的术语：${unused.join('、')}`);
}
if (argv.includes('--json')) { console.log(JSON.stringify(rows)); process.exit(0); }
console.table(rows); if (LIST) notes.forEach(x => console.log('· ' + x)); else console.log(`${notes.length} 条线索，加 --list 查看`);
