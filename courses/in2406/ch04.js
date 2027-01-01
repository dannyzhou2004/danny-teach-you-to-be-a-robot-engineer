/* IN2406 第 4 章：约束满足问题 */
(function () {
  const { clamp, seg, range } = LA, L = LIB_in2406, ne = (a, b) => a !== b, lt = (a, b) => a < b;
  const ok = (P, x, a, y, b) => P.C.every(c => c[0] === x && c[1] === y ? c[2](a, b) : c[0] === y && c[1] === x ? c[2](b, a) : true);
  const nb = (P, x) => [...new Set(P.C.flatMap(c => c[0] === x ? [c[1]] : c[1] === x ? [c[0]] : []))].sort();
  const cp = D => Object.fromEntries(Object.entries(D).map(([k, v]) => [k, v.slice()]));
  /* AC-3：q0 = 初始队列；返回每一步的记录 */
  const ac3 = (P, D0, q0) => { const D = cp(D0), q = q0.map(a => a.slice()), tr = [{ arc: null, rem: [], add: [], q: q.map(a => a.slice()), D: cp(D) }]; while (q.length) { const [x, y] = q.shift(), rem = D[x].filter(a => !D[y].some(b => ok(P, x, a, y, b))), add = []; if (rem.length) { D[x] = D[x].filter(a => !rem.includes(a)); if (D[x].length) nb(P, x).filter(z => z !== y).forEach(z => { if (!q.some(a => a[0] === z && a[1] === x)) { q.push([z, x]); add.push([z, x]); } }); } tr.push({ arc: [x, y], rem, add, q: q.map(a => a.slice()), D: cp(D), dead: !D[x].length }); if (!D[x].length) break; } return { D, tr, ok: Object.values(D).every(d => d.length) }; };
  const arcs = P => P.C.flatMap(c => [[c[0], c[1]], [c[1], c[0]]]);
  /* 回溯搜索。o = {mrv, deg, lcv, inf:'fc'|'mac'}；记录每次赋值和退回 */
  const back = (P, o = {}) => {
    const N = [{ id: 0, s: '', p: null, d: 0 }], tr = [], st = { tries: 0, backs: 0 }; let sol = null; const snap = (type, id, asg, D, note) => tr.push({ type, id, asg: Object.assign({}, asg), D: cp(D), note, n: N.length }); const legal = (x, asg, D) => D[x].filter(a => Object.keys(asg).every(y => ok(P, x, a, y, asg[y])));
    snap('init', 0, {}, P.D, '还没有赋值');
    const rec = (asg, D, pid) => {
      const un = P.V.filter(v => !(v in asg)); if (!un.length) { sol = asg; return true; } let c = un; if (o.mrv) { const m = Math.min(...c.map(v => legal(v, asg, D).length)); c = c.filter(v => legal(v, asg, D).length === m); } if (o.deg) { const dg = v => nb(P, v).filter(y => !(y in asg)).length, m = Math.max(...c.map(dg)); c = c.filter(v => dg(v) === m); }
      const x = c[0]; let vals = D[x].slice(); if (o.lcv) { const cost = a => LA.sum(nb(P, x).filter(y => !(y in asg)).map(y => D[y].filter(b => !ok(P, x, a, y, b)).length)); vals.sort((a, b) => cost(a) - cost(b) || a - b); }
      for (const a of vals) {
        const bad = Object.keys(asg).filter(y => !ok(P, x, a, y, asg[y])), id = N.length; N.push({ id, s: x + a, x, v: a, p: pid, d: N[pid].d + 1, bad: bad.length > 0 }); st.tries++; if (bad.length) { snap('clash', id, asg, D, `试 ${x}=${a}：和 ${bad.join('、')} 冲突`); continue; }
        const A2 = Object.assign({}, asg, { [x]: a }); let D2 = cp(D), dead = null; D2[x] = [a]; const cut = [];
        if (o.inf === 'fc') nb(P, x).filter(y => !(y in A2)).forEach(y => { const r = D2[y].filter(b => !ok(P, x, a, y, b)); if (r.length) cut.push(`${y} 去掉 ${r.join('、')}`); D2[y] = D2[y].filter(b => !r.includes(b)); if (!D2[y].length) dead = dead || y; });
        if (o.inf === 'mac') { const r = ac3(P, D2, nb(P, x).filter(y => !(y in A2)).map(y => [y, x])); D2 = r.D; dead = P.V.find(v => !D2[v].length) || null; }
        if (dead) { N[id].dead = 1; snap('dead', id, A2, D2, `${x}=${a} 后 ${dead} 的值域空了，退回`); continue; }
        snap('set', id, A2, D2, `${x}=${a}` + (cut.length ? '：' + cut.join('，') : '，不冲突')); if (rec(A2, D2, id)) return true; st.backs++; N[id].dead = 1; snap('back', id, asg, D, `${x}=${a} 走不通，退回`);
      } return false;
    }; const okk = rec({}, P.D, 0); if (okk) snap('done', N.length - 1, sol, Object.fromEntries(P.V.map(v => [v, [sol[v]]])), '全部赋值完成'); return { N, tr, sol, st };
  };
  /* 主例题：6 个工位分 3 个频道 */
  const EDG = [['A', 'B'], ['A', 'C'], ['B', 'C'], ['B', 'D'], ['C', 'D'], ['C', 'E'], ['D', 'E'], ['E', 'F']], POS = { A: [0, 2], B: [2, 3.7], C: [2.2, .4], D: [4.3, 3], E: [5.8, 1], F: [8, 1.6] }, V6 = 'ABCDEF'.split('');
  const P = { V: V6, D: { A: [1, 2, 3], B: [1, 2], C: [1, 2], D: [1, 3], E: [1, 2, 3], F: [2, 3] }, C: EDG.map(([a, b]) => [a, b, ne]) }, CC = { 1: 'red', 2: 'green', 3: 'blue' };
  const R0 = back(P), RM = back(P, { mrv: 1, deg: 1 }), RF = back(P, { inf: 'fc' }), RALL = back(P, { mrv: 1, deg: 1, lcv: 1, inf: 'fc' }), RMAC = back(P, { inf: 'mac' });
  /* 弧一致例题：三道工序 */
  const SC = { V: ['A', 'B', 'C'], D: { A: [1, 2, 3, 4], B: [1, 2, 3, 4], C: [1, 2, 3] }, C: [['A', 'B', lt], ['B', 'C', lt]] }, RS = ac3(SC, SC.D, arcs(SC));
  const DR = { V: ['X', 'Y', 'Z'], D: { X: [1, 2, 3, 4], Y: [1, 2, 3, 4], Z: [2, 3, 4] }, C: [['X', 'Y', (a, b) => a + b === 5], ['Y', 'Z', (a, b) => a > b]] }, RDR = ac3(DR, DR.D, arcs(DR));
  /* 树形例题 */
  const TP = { V: ['A', 'B', 'C', 'D', 'E'], D: { A: [1, 2, 3], B: [1, 2], C: [2], D: [1, 2], E: [1] }, C: [['A', 'B', ne], ['B', 'C', ne], ['B', 'D', ne], ['D', 'E', ne]] }, TPOS = { A: [0, 1.5], B: [2, 1.5], C: [4, 2.7], D: [4, .4], E: [6, .4] };
  const TS = (() => { const D = cp(TP.D), tr = [{ n: '拓扑序：A、B、C、D、E（每个结点排在父结点后面）', D: cp(D), asg: {} }]; [['D', 'E'], ['B', 'D'], ['B', 'C'], ['A', 'B']].forEach(([x, y]) => { const r = D[x].filter(a => !D[y].some(b => a !== b)); D[x] = D[x].filter(a => !r.includes(a)); tr.push({ e: [x, y], n: `从后往前：让 ${x} → ${y} 弧一致，${r.length ? x + ' 去掉 ' + r.join('、') : '不用删'}`, D: cp(D), asg: {} }); }); const par = { B: 'A', C: 'B', D: 'B', E: 'D' }, asg = {}; TP.V.forEach(v => { asg[v] = D[v].find(a => !par[v] || a !== asg[par[v]]); tr.push({ v, n: `从前往后：${v} 取 ${asg[v]}${par[v] ? `（和 ${par[v]}=${asg[par[v]]} 不同）` : ''}，不用退回`, D: cp(D), asg: Object.assign({}, asg) }); }); return tr; })();

  const ds = d => d.length ? '{' + d.join(',') + '}' : '∅';
  const acTable = R => { const V = Object.keys(R.D); return '<table><tr><th>步</th><th>取出的弧</th><th>删掉</th><th>新入队</th>' + V.map(v => `<th>${v}</th>`).join('') + '</tr>' + R.tr.map((f, i) => `<tr><td>${i}</td><td>${f.arc ? f.arc.join('→') : '—'}</td><td>${f.arc ? (f.rem.length ? f.arc[0] + ' 去掉 ' + f.rem.join(',') : '无') : '—'}</td><td>${f.add.map(a => a.join('→')).join('，') || '—'}</td>${V.map(v => `<td>${ds(f.D[v])}</td>`).join('')}</tr>`).join('') + '</table>'; };
  /* 约束图：已赋值的结点涂频道色 */
  const cgraph = (g, P0, pos, o = {}) => { P0.C.forEach(([a, b]) => { const h = o.hot && ((o.hot[0] === a && o.hot[1] === b) || (o.hot[0] === b && o.hot[1] === a)), bad = o.asg && o.asg[a] != null && o.asg[a] === o.asg[b]; g.edge(...pos[a], ...pos[b], { r: o.r || 20, arrow: false, c: bad ? 'red' : h ? 'orange' : 'gray', w: bad || h ? 5 : 2 }); }); P0.V.forEach(v => { const a = o.asg && o.asg[v]; g.node(...pos[v], v, Object.assign({ r: o.r || 20, fs: 15 }, a != null ? { fill: CC[a], c: CC[a], tc: 'white' } : {}, o.hl && o.hl.includes(v) ? { c: 'orange', w: 5 } : {})); if (a != null) g.text(...pos[v], '频道 ' + a, { fs: 12, c: CC[a], bold: 1, dy: (o.r || 20) + 11 }); else if (o.dom) g.text(...pos[v], ds(o.dom[v]), { fs: 12.5, c: o.dom[v].length < P0.D[v].length ? 'orange' : 'mut', bold: 1, dy: (o.r || 20) + 11 }); }); };
  /* 值域表：每个变量一行；被删的值画成叉 */
  const domTab = (g, x, y, P0, D, asg, o = {}) => { const w = o.w || .62, h = o.h || .5, all = o.all || [1, 2, 3]; P0.V.forEach((v, i) => { const Y = y - i * h; g.text(x, Y - h / 2, v, { bold: 1, align: 'right', dx: -8, fs: 14.5, bg: false, c: o.hl === v ? 'orange' : 'ink' }); all.forEach((a, j) => { const X = x + j * w, had = P0.D[v].includes(a), has = D[v].includes(a), set = asg && asg[v] === a; g.rect(X, Y - h * .92, w * .9, h * .84, { fill: has ? CC[a] || 'purple' : 'line', fa: set ? .95 : has ? .22 : .25, c: has ? CC[a] || 'purple' : 'line', w: set ? 3 : 1.5, r: 5 }); if (had) g.text(X + w * .45, Y - h * .5, String(a), { fs: 13.5, bold: 1, bg: false, c: set ? 'white' : has ? 'ink' : 'mut' }); if (had && !has) g.cross(X + w * .45, Y - h * .5, { c: 'red', r: 8, w: 2.5 }); }); }); };
  /* 回溯搜索的三联图：约束图 + 值域表 + 搜索树 */
  const drawBack = (g, R, k, o = {}) => {
    const f = R.tr[k], c = { clash: 'red', dead: 'red', back: 'orange', set: 'green', done: 'green', init: 'mut' }[f.type]; const p = g.panel(0, 0, .56, .46, { title: '约束图：相连的不能同频道', x: [-.8, 8.8], y: [-.6, 4.5], free: false }); cgraph(p, P, POS, { asg: f.asg, dom: f.D, r: 17 });
    const q = g.panel(.57, 0, 1, .46, { title: o.dt || '还剩哪些值', x: [0, 4], y: [0, 4] }); domTab(q, .75, 3.85, P, f.D, f.asg, { w: .72, h: .62 });
    const T = g.panel(0, .475, 1, 1, { title: `搜索树　试了 ${R.tr.slice(0, k + 1).filter(x => ['clash', 'dead', 'set'].includes(x.type)).length} 次`, x: [0, 10], y: [0, 4.2] }); R._lay = R._lay || L.layout(R.N); const path = new Set(); for (let i = f.id; i != null; i = R.N[i].p) path.add(i); const gone = i => { for (let j = 0; j <= k; j++) if ((R.tr[j].type === 'back' || R.tr[j].type === 'dead') && R.tr[j].id === i) return true; return false; };
    L.tree(T, R.N, f.n, [.45, 9.55, .95, 3.7], { lay: R._lay, r: 14, node: n => n.id === 0 ? { r: 8, fill: 'gray' } : n.bad ? { fill: 'panel', c: 'red', tc: 'red', dash: 1 } : gone(n.id) ? { fill: 'line', c: 'gray', tc: 'mut' } : { fill: CC[n.v], c: n.id === f.id ? 'orange' : CC[n.v], w: n.id === f.id ? 4 : 2, tc: 'white' } }); T.text(5, .38, f.note, { bold: 1, fs: 15, c, bg: false });
  };

  /* 4×4 数独 */
  const SU = [[1, 0, 0, 4], [0, 4, 0, 0], [0, 0, 4, 0], [4, 0, 0, 1]];
  const stl = [['普通回溯', R0], ['+ MRV、度', RM], ['+ 前向检查', RF], ['+ 维持弧一致', RMAC], ['MRV、度、LCV + 前向检查', RALL]];

  RCI.chapter(4, {
    title: '约束满足问题', en: 'Constraint Satisfaction Problems',
    intro: { need: '第 2 章的深度优先搜索和"退回"的想法。', goals: ['把排班、分配类问题写成变量、值域、约束', '手工执行回溯搜索，并用 MRV、度、LCV 决定先选谁、先试哪个值', '做前向检查，填写每一步的值域表', '用队列手算 AC-3 的完整过程', '说出树形结构和割集条件化怎样把指数代价降下来'] },
    steps: [
      {
        sec: 'A 定义', title: '打开状态，看见零件',
        why: ['普通搜索把状态当黑盒，只能问"是不是目标"。', '把状态拆成"变量 = 值"，就能一眼看出哪里已经错了，提前掉头。', '日常：排课表、数独、安排座位｜工业现场：产线排程、机器人工位分配、芯片布线'],
        q: '打开状态看看里面的零件，能不能更聪明？',
        body: R`<b>约束满足问题</b>（constraint satisfaction problem, CSP）由三部分组成：<ul><li><b>变量</b> \(X=\{X_1,\dots,X_n\}\)：6 个工位 A–F</li><li><b>值域</b> \(D_i\)：每个变量能取的值，这里是无线频道 1、2、3，老设备选择更少</li><li><b>约束</b> \(C\)：哪些组合允许。相邻工位频道不同，如 \(A\neq B\)</li></ul><b>一致的赋值</b>：不违反任何约束；<b>完整的赋值</b>：每个变量都有值。两者都满足就是<b>解</b>。点工位换频道，自己试着填满。`,
        bodyS: '安排一桌客人的座位：每位客人是一个<b>变量</b>，能坐的椅子是<b>值域</b>，"甲和乙不能挨着"是<b>约束</b>。排好了、没人抗议，就是一个解。<br>画面里 6 个工位要各选一个频道，连着线的两个互相干扰，不能一样。点工位来回切换，红线表示冲突。能把红线全消掉、又人人有频道吗？',
        one: 'CSP = 变量 + 值域 + 约束；解 = 完整且一致的赋值。', next: '约束都长什么样？只有"两两不等"吗？',
        note: 'B、C 只支持频道 1 和 2，D 只支持 1 和 3，F 只支持 2 和 3。这组数据整章通用。',
        scene: '2d', view: { x: [-1.2, 9.2], y: [-1.9, 5.8] }, drag: '点工位：换下一个频道', knobs: [{ type: 'button', label: '全部清空', on(s) { s.a = {}; } }],
        init(s) { s.a = {}; },
        tap(g, s, [x, y]) { V6.forEach(v => { if (Math.hypot(POS[v][0] - x, POS[v][1] - y) < .75) { const d = P.D[v], i = d.indexOf(s.a[v]); if (i === d.length - 1) delete s.a[v]; else s.a[v] = d[i + 1]; } }); },
        draw(g, s) { cgraph(g, P, POS, { asg: s.a, dom: P.D, r: 27 }); const bad = EDG.filter(([a, b]) => s.a[a] != null && s.a[a] === s.a[b]).length, n = Object.keys(s.a).length; L.note(g, 4, -1.4, bad ? `${bad} 处冲突：不一致` : n === 6 ? '完整且一致：这就是一个解' : `已填 ${n} / 6，没有冲突：一致但不完整`, { fs: 16, c: bad ? 'red' : n === 6 ? 'green' : 'mut' }); }
      },
      {
        sec: 'A 定义', title: '约束有几种，图怎么画',
        q: '约束都长什么样？',
        body: R`按涉及几个变量分：<ul><li><b>一元</b>（unary）：只管一个变量，如"左上角 = 1"。可以事先直接从值域里删掉</li><li><b>二元</b>（binary）：两个变量，如 \(A\neq B\)</li><li><b>全局</b>（global）：任意多个，如 \(\text{Alldiff}(X_1,\dots,X_4)\)，一行全不同</li></ul><b>约束图</b>（constraint graph）：变量是点，二元约束是线。高阶约束可以加辅助变量化成二元。<br>还有<b>偏好约束</b>（soft）：违反了只扣分，变成约束优化问题。`,
        bodyS: '家规也分几种：<br>• 只管一个人的："小明必须坐主位"，这是一元。<br>• 管两个人的："甲乙不能挨着"，这是二元。<br>• 管一群人的："这一排每人口味都不同"，这是全局。<br>还有一种是"最好靠窗"，做不到也能吃饭，只是不太高兴，这叫偏好。<br>切换画面里的迷你数独，看每种约束圈住哪些格子。',
        one: '一元删值域，二元连线，全局管一群；软约束只扣分。', next: '既然能当搜索来做，直接用上一章的算法行不行？',
        ex: { q: '迷你数独（4×4，行、列、2×2 宫内数字不重复）写成 CSP：变量、值域、约束各有多少？', s: ['变量：16 个格子', '值域：空格 {1,2,3,4}；给定的格子只有一个值（一元约束）', '全局约束：4 行 + 4 列 + 4 宫 = 12 个 Alldiff', R`化成二元：每个 Alldiff 有 \(\binom42=6\) 对，共 72 对，其中宫里同行、同列的 4 对重复，每宫扣 4，共 16`], a: '16 个变量，12 个 Alldiff；化成二元"不等"约束是 72 − 16 = 56 条。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'm', label: '看哪种', opts: [['u', '一元'], ['b', '二元'], ['g', '全局 Alldiff'], ['s', '偏好']], val: 'g' }],
        draw(g, s, t) {
          const u = 1.35, x0 = .6, y0 = 1.4, k = Math.floor(t * .7), bl = k % 3; for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = SU[r][c]; let hl = null; if (s.m === 'u' && v) hl = 'blue'; if (s.m === 'b' && ((r === 1 && c === 2) || (r === 1 && c === 3))) hl = 'orange'; if (s.m === 'g' && ((bl === 0 && r === k % 4) || (bl === 1 && c === k % 4) || (bl === 2 && r < 2 && c >= 2))) hl = 'purple'; if (s.m === 's' && r === 2 && c === 1) hl = 'green'; g.rect(x0 + c * u, y0 + (3 - r) * u, u, u, { fill: hl || 'panel', fa: hl ? .28 : 1, c: 'line', w: 1.5, r: 0 }); g.text(x0 + (c + .5) * u, y0 + (3.5 - r) * u, v ? String(v) : '', { bold: 1, fs: 26, bg: false }); if (!v) g.text(x0 + (c + .5) * u, y0 + (3.5 - r) * u, '1234', { fs: 12, c: 'mut', bg: false, dy: 22 }); }
          g.rect(x0, y0, 4 * u, 4 * u, { c: 'ink', w: 3, r: 0 }); g.line(x0 + 2 * u, y0, x0 + 2 * u, y0 + 4 * u, { w: 3 }); g.line(x0, y0 + 2 * u, x0 + 4 * u, y0 + 2 * u, { w: 3 }); if (s.m === 'b') g.arrow(x0 + 2.75 * u, y0 + 2.5 * u, x0 + 3.25 * u, y0 + 2.5 * u, { c: 'orange', w: 3, both: 1 });
          const T = { u: ['一元约束', '只涉及一个格子：\n这一格 = 给定的数', 'blue'], b: ['二元约束', '两个格子不能相等', 'orange'], g: ['全局约束 Alldiff', ['这一行 4 格全不同', '这一列 4 格全不同', '这一宫 4 格全不同'][bl], 'purple'], s: ['偏好约束', '"这一格最好填小的数"\n违反了只扣分，仍算解', 'green'] }[s.m]; g.text(8, 5, T[0], { bold: 1, fs: 18, c: T[2] }); g.text(8, 4.05, T[1], { fs: 15 });
        }
      },
      {
        sec: 'A 定义', title: '交换律：先填谁有没有影响',
        g: { q: '4 个变量、每个 3 个值。如果每一步都允许"任选一个还没赋值的变量，给它任意一个值"，搜索树底层有多少片叶子？真正不同的完整赋值有多少？', o: ['叶子 81，不同赋值 81', '叶子 1944，不同赋值 81', '叶子 1944，不同赋值 1944'], a: 1, why: R`叶子数：第一步 4×3 种，第二步 3×3，再 2×3，再 1×3，乘起来 \(4!\times3^4=1944\)。但最后结果只有 \(3^4=81\) 种，每种被数了 24 遍。` },
        q: '直接用上一章的算法行不行？',
        body: R`能用，但很浪费。赋值有<b>交换律</b>（commutativity）：先 A=1 再 B=2，和先 B=2 再 A=1，结果一样。<br>所以每个结点上<b>只考虑一个变量</b>，叶子从 \(n!\cdot d^{n}\) 降到 \(d^{n}\)，不会漏解。<br>另一个好处：约束可以在<b>半路</b>检查。A 和 B 冲突了，后面所有完整赋值都不用看。普通搜索的目标测试只在最后才说"不行"。`,
        bodyS: '填一张表，先填姓名还是先填电话，填完都是同一张表。如果把"填写的顺序"也当成不同方案，4 个空格就多出 24 倍的重复劳动。<br>而且填表时，一发现电话少了一位，立刻就能改，<b>不用等整张表填完再退回来</b>。画面左边是两条路通向同一个结果，右边是省下来的倍数。',
        one: R`每层只管一个变量：\(n!\,d^n\) 降到 \(d^n\)，还能半路就掉头。`, next: '具体怎样一边填一边退？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'n', label: '变量个数 n', min: 2, max: 10, step: 1, val: 4 }, { k: 'd', label: '每个几个值 d', min: 2, max: 5, step: 1, val: 3 }],
        draw(g, s, t) {
          const k = seg(t % 6, .3, 1.5), k2 = seg(t % 6, 1.8, 3); g.box(1.9, 7, 2, .7, '还没填', { c: 'line' }); g.box(.95, 5, 1.6, .7, 'A=1', { c: 'red', fill: 'red', fa: .15 }); g.box(3.15, 5, 1.6, .7, 'B=2', { c: 'green', fill: 'green', fa: .15 }); g.box(2.05, 3, 2.4, .8, 'A=1，B=2', { c: 'purple', fill: 'purple', fa: .15 }); [[1.7, 6.65, 1.1, 5.4, k], [2.3, 6.65, 3, 5.4, k], [1.1, 4.65, 1.7, 3.45, k2], [3, 4.65, 2.4, 3.45, k2]].forEach(([a, b, c, d, q]) => g.arrow(a, b, a + (c - a) * q, b + (d - b) * q, { c: 'purple', w: 3 })); if (!s.locked) g.text(2.05, 2.2, '两条路，同一个结果', { c: 'purple', bold: 1 });
          if (s.locked) return; const F = range(s.n, i => i + 1).reduce((a, b) => a * b, 1), b = s.d ** s.n, a = F * b, m = Math.log10(a); g.bars(5.2, 1.8, 4.4, 4.6, [Math.log10(a), Math.log10(b)], { max: Math.max(m, 1), c: ['red', 'green'] }); g.text(6.3, 1.8, '不管顺序 n!·dⁿ', { dy: 14, c: 'red', bold: 1, fs: 13 }); g.text(8.5, 1.8, '每层一个变量 dⁿ', { dy: 14, c: 'green', bold: 1, fs: 13 }); g.text(6.3, 1.8 + 4.6, L.big(a), { c: 'red', bold: 1, dy: -12, fs: 16 }); g.text(8.5, 1.8 + 4.6 * Math.log10(b) / Math.max(m, 1), L.big(b), { c: 'green', bold: 1, dy: -12, fs: 16 }); L.note(g, 7.4, .6, `省下 ${s.n}! = ${L.big(F)} 倍`, { c: 'purple', fs: 16 });
        }
      },
      {
        sec: 'B 回溯', title: '回溯搜索：填、查、退',
        q: '具体怎样一边填一边退？',
        body: '<b>回溯搜索</b>（backtracking search）是用在 CSP 上的深度优先搜索：<ol><li>选一个还没赋值的变量</li><li>按顺序试它的值；和已有赋值冲突就换下一个</li><li>不冲突就填上，进入下一个变量</li><li>所有值都不行，就<b>退回</b>上一个变量，换它的值</li></ol>只需记住当前这条路，省内存。画面按 A→F 的次序、值从小到大。A=1 和 A=2 都白忙一场，因为 B、C 只剩同一个值。一共试了 18 次，退回 4 次。',
        bodyS: '填数独时用铅笔：写一个数，看看行列有没有冲突；没有就写下一格；某一格怎么填都不对，说明<b>前面某格错了</b>，擦掉它换一个。<br>画面上方是正在填的工位，下方的树记录每次尝试：<b class="no">红圈</b>是一写就冲突，灰色是后来擦掉的，彩色是还留着的。看它在 A=1、A=2 上各浪费了多少。',
        one: '选变量、试值、冲突就换、没值就退。', next: '次序是随便定的。换个次序，能不能少退几次？',
        ex: { q: '按字母序选变量、值从小到大，写出回溯搜索的过程（前半段到 A=3 为止）。', s: ['A=1；B 试 1 冲突，B=2；C 试 1 和 A 冲突，试 2 和 B 冲突 → C 无值可选，退回 B', 'B 也没有别的值 → 退回 A', 'A=2；B=1；C 试 1 和 B 冲突，试 2 和 A 冲突 → 退回；B 试 2 和 A 冲突 → 退回 A', 'A=3；B=1；C 试 1 冲突，C=2；D 试 1 和 B 冲突，D=3；E=1；F=2'], a: '解：A=3，B=1，C=2，D=3，E=1，F=2。共试 18 次，退回 4 次。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()], draw(g, s, t) { drawBack(g, R0, L.k(s, t, R0.tr.length, .9), { dt: '值域（普通回溯不删值）' }); }
      },
      {
        sec: 'B 回溯', title: '先填哪个变量',
        g: { q: '两个工位还没填：X 只剩 1 个值可选，Y 还有 3 个值可选。先填谁更划算？', o: ['先填 Y，选择多，更容易填成功', '先填 X，它只剩一个值', '没有区别，两个早晚都得填上'], a: 1, why: 'X 只有一个选择，先填它几乎没有代价；如果它其实填不了，现在就能发现，不用把 Y 的 3 种情况都试一遍。' },
        q: '换个次序，能不能少退几次？',
        body: '两条选<b>变量</b>的规则：<ul><li><b>MRV</b>（minimum remaining values，最少剩余值）：先选合法值最少的变量，也叫"最先失败"</li><li><b>度启发式</b>（degree heuristic）：MRV 平局时，选和未赋值变量连线最多的</li></ul>还平局就按字母序。<br>一开始 B、C、D、F 都剩 2 个值；度数 C 是 4、B 和 D 是 3、F 是 1，所以先填 C。结果<b>一次也没退</b>，试 12 次。',
        bodyS: '安排聚餐时间，先问谁？先问<b>最忙的那个人</b>：他只有周三有空，那就定周三。要是先跟闲人定好周五，最后问到忙人，全部推倒重来。<br>两个人一样忙，就先问<b>朋友最多的那个</b>，他一定下来，牵动的人最多。<br>画面里填好的工位涂上了频道颜色。按钮下面那行字写着每个没填的工位"还能填几个值"，括号里是它还连着几个没填的工位。',
        one: '先填剩余值最少的；平局先填牵连最多的。', next: '变量选好了，先试哪个值？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()], draw(g, s, t) { drawBack(g, RM, s.locked ? 0 : L.k(s, t, RM.tr.length, 1), { dt: '值域（选可填值最少的）' }); },
        info: s => { const f = RM.tr[s.k || 0], un = V6.filter(v => !(v in f.asg)); return un.length ? '还能填几个值（度）：' + un.map(v => `${v} <b>${P.D[v].filter(a => nb(P, v).every(y => f.asg[y] !== a)).length}</b>（${nb(P, v).filter(y => !(y in f.asg)).length}）`).join('，') : '全部填完'; }
      },
      {
        sec: 'B 回溯', title: '先试哪个值：给别人留余地',
        q: '变量选好了，先试哪个值？',
        body: '<b>LCV</b>（least constraining value，最少约束值）：先试让<b>邻居损失最少选择</b>的值。<br>给 C 选值时数一数邻居 A、B、D、E 会失去几个值：<ul><li>C=1：A、B、D、E 各失去"1"，共 4 个</li><li>C=2：A、B、E 各失去"2"，D 本来就没有 2，共 3 个</li></ul>所以先试 C=2。<br>为什么变量挑最难的，值却挑最宽松的？每个变量<b>迟早都要填</b>，而值<b>只要找到一个能用的</b>就行。',
        bodyS: '自助餐只剩两样菜，你两样都行。后面排队的人里，有三位只吃得了鱼，那你就拿另一样，<b>给别人留条活路</b>，整队人都吃上饭的机会最大。<br>点切换 C 的取值，看画面里哪些邻居的格子被划掉：划掉越少的越先试。如果目的是找出<b>所有</b>的解，先试哪个就没差别了。',
        one: '变量挑最难的，值挑最不碍事的。', next: '划掉邻居的值，这个动作本身能不能当成检查工具？',
        mis: 'LCV 和 MRV 是同一件事——MRV 用来挑变量，LCV 用来排值的先后。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'v', label: '试 C =', opts: [[1, '1'], [2, '2']], val: 1 }],
        draw(g, s, t) { const D = cp(P.D); nb(P, 'C').forEach(y => { D[y] = D[y].filter(a => a !== s.v); }); D.C = [s.v]; const p = g.panel(0, 0, 1, .56, { title: `假设 C = ${s.v}`, x: [-.8, 8.8], y: [-.7, 4.6], free: false }); cgraph(p, P, POS, { asg: { C: s.v }, dom: D, r: 20, hl: ['C'] }); const q = g.panel(0, .575, .5, 1, { title: '邻居被划掉的值', x: [0, 5], y: [0, 4] }); domTab(q, 1.2, 3.8, P, D, { C: s.v }, { w: 1, h: .62 }); const n = v => LA.sum(nb(P, 'C').map(y => P.D[y].filter(a => a === v).length)); const b = g.panel(.51, .575, 1, 1, { title: '各种选择让邻居损失几个值', x: [0, 4], y: [0, 5.2] }); b.bars(.4, .7, 3.2, 3.6, [n(1), n(2)], { max: 4, c: i => CC[i + 1], labels: ['C=1', 'C=2'], vals: v => String(v), fs: 14 }); b.rect(s.v === 1 ? .5 : 2.1, .6, 1.4, 4.2, { c: 'orange', w: 3, r: 8 }); }
      },
      {
        sec: 'C 推理', title: '前向检查：填一个，马上划掉邻居的',
        why: ['普通回溯要到碰上冲突才知道错了，错误其实早就注定。', '每次填值后立刻更新邻居的值域，谁的值域空了就立刻退回。', '日常：订会议室，一间被占，系统马上把它从别人的列表里去掉｜工业现场：排产软件每排一单，就收紧其余订单的可选时段'],
        q: '划掉邻居的值，能当检查工具吗？',
        body: R`<b>前向检查</b>（forward checking, FC）：每次给 X 赋值后，对每个<b>未赋值的邻居</b> Y，从 \(D_Y\) 删掉和 X 冲突的值。某个值域变空，就立刻退回；退回时<b>把删掉的值恢复</b>。<br>这就是"搜索与推理交替"（interleaving search and inference）：填一步，推一步。<br>只加前向检查：18 次降到 10 次。再配上 MRV、度、LCV，只要 6 次，一次不退。MRV 需要的"剩余值"正好由它顺手算出来。`,
        bodyS: '每坐下一位客人，服务员就把旁边不能坐的椅子贴上封条。等某位客人发现<b>所有椅子都贴了封条</b>，不用等他走过来，现在就知道排错了。<br>画面右上的小方块是每个工位还能选的频道，红叉是刚贴上的封条。看 A=1、B=2 之后，C 那一行全被划掉，树马上掉头。',
        one: '填一个值就更新邻居的值域，空了立刻退。', next: 'A=1 时 B、C 都只剩 2，注定冲突，前向检查为什么没看出来？',
        ex: { q: '用前向检查，变量按字母序。写出 A=1、B=2 之后各变量的值域。', s: ['A=1：邻居 B 去掉 1 → {2}；C 去掉 1 → {2}', 'B=2：邻居 C 去掉 2 → ∅；D 没有 2，仍是 {1,3}', 'C 的值域空了 → 立刻退回'], a: 'A{1}，B{2}，C∅，D{1,3}，E{1,2,3}，F{2,3}。不用等到给 C 赋值就知道不行。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'm', label: '搭配', opts: [['f', '只用前向检查'], ['a', '再加 MRV、度、LCV']], val: 'f', on: (v, s) => L.reset(s) }, L.nav()], draw(g, s, t) { const R = s.m === 'f' ? RF : RALL; drawBack(g, R, L.k(s, t, R.tr.length, 1.1), { dt: '值域：红叉 = 被划掉' }); }
      },
      {
        sec: 'C 推理', title: '弧一致与 AC-3',
        q: '怎样看出"两个邻居之间"也有矛盾？',
        body: R`<b>弧一致</b>（arc consistency）：弧 \(X\to Y\) 一致，指 X 的<b>每个</b>值，在 Y 里都<b>至少有一个</b>能配的值。不满足的值从 X 删掉。<br><b>AC-3</b> 算法：<ol><li>把所有弧（每条约束两个方向）放进队列</li><li>取出一条 \(X\to Y\)，删掉 X 中没有搭档的值</li><li>若 X 变小了，把其他邻居指向 X 的弧 \(Z\to X\) 重新入队</li><li>值域空 → 无解；队列空 → 完成</li></ol>画面：工序 A 早于 B，B 早于 C，时段如图。约束 \(A<B<C\)。`,
        bodyS: '相亲角里，每个人手里的条件清单要和对面对得上：<b>你的每一条要求，对面至少得有一个人满足</b>，满足不了的就划掉。<br>你一划，别人原来指望你这条的也要重新核对，于是把他们再叫回来排队。一直核对到没人再需要划，或者有人的清单<b>划光了</b>。<br>画面中间是排队核对的名单，下面是三道工序还能用的时段。',
        one: '删掉没有搭档的值；谁变小，就把指向它的弧重新入队。', next: '全部弧都一致了，是不是就一定有解？',
        ex: { q: 'A、B ∈ {1,2,3,4}，C ∈ {1,2,3}，A < B，B < C。用 AC-3，初始队列 A→B、B→A、B→C、C→B。写出每一步。', s: ['A→B：A=4 找不到更大的 B，删 4', 'B→A：B=1 找不到更小的 A，删 1', 'B→C：C 最大是 3，B=3、4 都不行，删掉；B 变小，把 A→B 入队', 'C→B：B 只剩 2，C 必须 >2，删 1、2（邻居只有 B，不用入队）', 'A→B：B=2，A 必须 <2，删 2、3', acTable(RS)], a: 'A{1}，B{2}，C{3}：这一题光靠 AC-3 就解出来了。' },
        mis: '弧没有方向——X→Y 检查的是 X 的值，Y→X 检查的是 Y 的值，要分别处理。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) {
          const k = L.k(s, t, RS.tr.length, 1.8), f = RS.tr[k], pos = { A: [1.6, 6.6], B: [5, 6.6], C: [8.4, 6.6] }; [['A', 'B'], ['B', 'C']].forEach(([a, b]) => { const h = f.arc && f.arc.includes(a) && f.arc.includes(b), fw = h && f.arc[0] === a; g.edge(...pos[a], ...pos[b], { r: 26, arrow: false, c: h ? 'orange' : 'gray', w: h ? 5 : 2 }); if (h) { const q = pos[fw ? a : b], z = pos[fw ? b : a], d = Math.sign(z[0] - q[0]); g.arrow(q[0] + .45 * d, q[1] + .35, z[0] - .45 * d, z[1] + .35, { c: 'orange', w: 3 }); } g.text((pos[a][0] + pos[b][0]) / 2, 6.6, '<', { bold: 1, fs: 22, dy: 20 }); }); Object.keys(pos).forEach(v => g.node(...pos[v], v, { r: 26, fs: 19, c: f.arc && f.arc[0] === v ? 'orange' : 'ink', w: 3 })); g.text(1.6, 7.45, '打孔', { fs: 13, c: 'mut' }); g.text(5, 7.45, '上漆', { fs: 13, c: 'mut' }); g.text(8.4, 7.45, '质检', { fs: 13, c: 'mut' });
          L.row(g, 1.7, 5.3, f.q.map(a => ({ t: a.join('→'), c: f.add.some(b => b.join() === a.join()) ? 'orange' : 'blue' })), { w: 1.15, h: .62, title: '队列', empty: '（空，结束）' });
          const p = k ? RS.tr[k - 1].D : SC.D; ['A', 'B', 'C'].forEach((v, i) => { const y = 3.9 - i * .85; g.text(1.5, y - .35, v, { bold: 1, fs: 17, align: 'right', bg: false }); [1, 2, 3, 4].forEach((a, j) => { const had = SC.D[v].includes(a), has = f.D[v].includes(a), now = p[v].includes(a) && !has; if (!had) return; g.rect(1.8 + j * 1.05, y - .72, .92, .72, { fill: has ? 'purple' : now ? 'red' : 'line', fa: has ? .22 : .3, c: has ? 'purple' : now ? 'red' : 'line', w: 2, r: 6 }); g.text(2.26 + j * 1.05, y - .36, String(a), { bold: 1, fs: 16, bg: false, c: has ? 'ink' : 'mut' }); if (!has) g.cross(2.26 + j * 1.05, y - .36, { c: 'red', r: 10, w: 2.5 }); }); });
          L.note(g, 7.9, 3.1, f.arc ? (f.rem.length ? `${f.arc.join('→')}\n${f.arc[0]} 去掉 ${f.rem.join('、')}` : `${f.arc.join('→')}\n不用删`) : '准备：4 条弧入队', { c: f.rem.length ? 'red' : 'mut', fs: 15 }); if (f.add.length) g.text(7.9, 2.1, `${f.arc[0]} 变小了：\n${f.add.map(a => a.join('→')).join('，')} 重新入队`, { c: 'orange', bold: 1, fs: 14 }); if (k === RS.tr.length - 1) L.note(g, 5, .6, '队列空了：A=1，B=2，C=3', { c: 'green', fs: 16 });
        }
      },
      {
        sec: 'C 推理', title: '弧一致以后呢',
        g: { q: '三个工位两两相邻，每个都能选频道 1 或 2。AC-3 会删掉什么？这个问题有解吗？', o: ['值域会被删空，所以无解', '一个也不删，而且这题有解', '一个也不删，但其实无解'], a: 2, why: '任取一条弧，1 能配 2，2 能配 1，全部弧一致。可三个两两不同的工位只有 2 个频道，一定无解。弧一致只看两两关系。' },
        q: '全部弧都一致了，就一定有解吗？',
        body: R`不一定。弧一致是<b>必要</b>条件：值域空了一定无解；没空时仍可能无解，还要继续搜索。<br><b>代价</b>：有 \(c\) 条二元约束、值域最多 \(d\)，每条弧最多重新入队 \(d\) 次，每次检查 \(d^2\)，总共 \(O(c\,d^3)\)。<br><b>MAC</b>（maintaining arc consistency）：每次赋值后，从邻居指向它的弧开始跑 AC-3。比前向检查看得远：A=1 后 B、C 都只剩 2，MAC 当场发现矛盾。<br>表里是同一个问题的实跑次数。`,
        bodyS: '三个人住两间房，每人都不愿和另外两人同屋。两两去问："你俩分开住行吗？"都说行。可三个人放一起，就是<b>排不开</b>。只查两两关系，看不出三个人凑一起的矛盾。<br>所以推理做得再多，也常常要配合着试填。画面下方的柱子是五种搭配各试了几次：<b>边填边推理，最省</b>。',
        one: '弧一致能早点发现矛盾，但不能代替搜索。', next: '问题再大十倍怎么办？约束图的形状能帮忙吗？',
        hard: R`更强的检查叫 <b>k-一致</b>（k-consistency）：任意 k−1 个变量的一致赋值，都能扩展到第 k 个变量。k=2 就是弧一致，k=3 叫<b>路径一致</b>，能看出上面三角形的矛盾。若对 \(1,\dots,n\) 全部成立（强 n-一致），不用退回就能直接填完，但建立它的代价在最坏情况下是 n 的指数。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        draw(g, s, t) {
          const p = g.panel(0, 0, 1, .42, { title: s.locked ? '三个工位两两相邻' : '三角形：两两都行，三个不行', x: [0, 10], y: [0, 3.4], free: false }), Q = [[2, 2.7], [.8, .8], [3.2, .8]], k = Math.floor(t * 1.2) % 4, asg = [k > 0 ? 1 : 0, k > 1 ? 2 : 0, 0]; [[0, 1], [1, 2], [0, 2]].forEach(([a, b]) => p.edge(...Q[a], ...Q[b], { r: 20, arrow: false, w: 2.5, c: k === 3 && b === 2 ? 'red' : 'gray' })); Q.forEach((q, i) => p.node(...q, 'XYZ'[i], { r: 20, fill: asg[i] ? CC[asg[i]] : 'panel', tc: asg[i] ? 'white' : 'ink', sub: asg[i] ? '' : '{1,2}' })); p.text(6.8, 2.2, s.locked ? '每条弧都一致吗？有解吗？' : ['每条弧都一致', 'X 取 1', 'Y 只能取 2', 'Z 和 X、Y 都要不同：无值可选'][k], { bold: 1, fs: 17, c: k === 3 ? 'red' : 'ink' }); if (s.locked) return;
          const q = g.panel(0, .435, 1, 1, { title: '六个工位的问题：试了几次值', x: [0, 10], y: [0, 5.2] }), kk = seg(t, 0, 1.2); stl.forEach(([n, R], i) => { const y = 4.5 - i * .92; q.text(3.6, y, n, { align: 'right', bold: 1, fs: 14.5, bg: false }); q.rect(3.8, y - .28, R.st.tries / 18 * 4.6 * kk, .56, { fill: i === 4 ? 'green' : i ? 'blue' : 'red', fa: .8, c: null, r: 5 }); q.text(3.8 + R.st.tries / 18 * 4.6 * kk, y, `${R.st.tries} 次`, { align: 'left', dx: 8, bold: 1, bg: false }); });
        }
      },
      {
        sec: 'D 结构', title: '约束图是树：一次都不用退',
        q: '约束图的形状能帮忙吗？',
        body: R`<b>不相连的几块</b>可以分开解，代价从相乘变成相加。<br><b>树形</b>约束图（没有环）可以在 \(O(n\,d^2)\) 内解完：<ol><li>任选一个根，按父在前、子在后排好（拓扑序）</li><li><b>从后往前</b>：对每条"父→子"的弧做一次弧一致</li><li><b>从前往后</b>：每个变量取一个和父结点相容的值，一定取得到</li></ol>20 个变量、3 个值：树形约 \(19\times9=171\) 次检查，蛮力要 \(3^{20}\approx3.5\times10^9\)。`,
        bodyS: '一条传话的队伍，只有前后两人之间有规矩。先从<b>队尾往前</b>问一遍："你后面的人，能接得上你的哪些话？"接不上的划掉。问到队头时，剩下的话保证后面每个人都接得住。<br>然后从队头往后说一遍，<b>一次就说到底，不用反悔</b>。如果队伍首尾相接成了圈，这招就不灵了。',
        one: R`树形约束图：先从后往前删，再从前往后填，\(O(nd^2)\)。`, next: '有环怎么办？能不能先"剪断"它？',
        ex: { q: '树 A–B，B–C，B–D，D–E，约束都是不等。A{1,2,3}，B{1,2}，C{2}，D{1,2}，E{1}。求解。', s: ['拓扑序 A、B、C、D、E。从后往前：', 'D→E：D=1 没有搭档，删 → D{2}', 'B→D：B=2 没有搭档，删 → B{1}；B→C：1 能配 2，不删', 'A→B：A=1 没有搭档，删 → A{2,3}', '从前往后：A=2，B=1，C=2，D=2，E=1'], a: 'A=2，B=1，C=2，D=2，E=1，没有任何退回。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) { const k = L.k(s, t, TS.length, 1.3), f = TS[k], p = g.panel(0, 0, 1, .56, { title: '树形约束图', x: [-.8, 6.8], y: [-.7, 3.4], free: false }); cgraph(p, TP, TPOS, { asg: f.asg, dom: f.D, r: 22, hot: f.e, hl: f.v ? [f.v] : f.e ? [f.e[0]] : [] }); const q = g.panel(0, .575, .55, 1, { title: '值域', x: [0, 5], y: [0, 3.6] }); domTab(q, 1, 3.45, TP, f.D, f.asg, { w: 1.1, h: .66, hl: f.v || (f.e && f.e[0]) }); const m = g.panel(.56, .575, 1, 1, { title: k === 0 ? '第一步：排序' : k < 5 ? '第二步：从后往前删' : '第三步：从前往后填', x: [0, 4], y: [0, 3] }); const n = f.n.replace(/[:：]/, '：\n').replace('，', '，\n'); m.text(2, 1.6, n, { bold: 1, fs: 15, c: k < 5 ? 'orange' : 'green', bg: false, max: 3.8 * m.ux }); }
      },
      {
        sec: 'D 结构', title: '割集条件化：剪掉几个点变成树',
        q: '有环怎么办？',
        body: R`<b>割集条件化</b>（cutset conditioning）：找一小组变量 S，去掉它们后剩下的是树，S 叫<b>环割集</b>（cycle cutset）。<ol><li>对 S 的每一种一致的赋值，</li><li>从其余变量的值域里删掉冲突的值，</li><li>用树形算法解剩下的；解不出就换 S 的下一种赋值。</li></ol>割集大小为 \(c\) 时，时间 \[O\big(d^{\,c}\cdot(n-c)\,d^2\big)\]工位问题去掉 C，剩下一条链 A–B–D–E–F：\(3^1\times5\times9=135\) 次检查，蛮力是 \(3^6=729\) 种（两个数都按每个工位有 3 个频道估）。`,
        bodyS: '一张渔网理不顺，因为到处是圈。找到那个<b>牵着所有圈的结</b>，先把它捏住固定下来，剩下的绳子抖一抖就是一条直线，一捋就顺。<br>画面里 C 就是那个结。画面先假定 C=2，把邻居的 2 划掉，剩下的排成一串，从头捋到尾。要是不行，就换 C 的下一个值再捋一遍。最多试的次数，就是 C 能取几个值。',
        one: '先枚举割集的取值，剩下的树一捋到底。', next: '约束只能说"允许或不允许"。要让机器自己推出新的事实，需要一种语言：逻辑。',
        hard: R`找最小的环割集本身是 NP 难的（还没有已知的快速精确算法），但有不错的近似办法。另一条路是<b>树分解</b>（tree decomposition）：把变量分成若干重叠的小组，小组之间连成树，每组当成一个大变量来解。若最大的组有 \(w+1\) 个变量（树宽 \(w\)），时间是 \(O(n\,d^{\,w+1})\)。另外，值可以互换时（频道 1、2、3 地位相同）存在<b>值对称</b>，加一条次序约束就能砍掉 \(d!\) 倍的重复。`,
        scene: '2d', view: { x: [-1.2, 9.2], y: [-1.9, 5.8] }, knobs: [{ type: 'chips', k: 'c', label: '固定 C =', opts: [[0, '还没固定'], [1, '1'], [2, '2']], val: 2 }],
        draw(g, s, t) { const D = cp(P.D); if (!s.c) { cgraph(g, P, POS, { dom: P.D, r: 25, hl: ['C'] }); L.note(g, 4, -1.4, '图里的环全都经过 C', { c: 'orange', fs: 16 }); return; } nb(P, 'C').forEach(y => { D[y] = D[y].filter(a => a !== s.c); }); const ch = ['A', 'B', 'D', 'E', 'F'], k = seg(t, .4, 1.8), pos = {}; ch.forEach((v, i) => { pos[v] = LA.lerp(POS[v], [i * 1.95, 2.9], k); }); [['A', 'B'], ['B', 'D'], ['D', 'E'], ['E', 'F']].forEach(([a, b]) => g.edge(...pos[a], ...pos[b], { r: 25, arrow: false, w: 3, c: 'purple' })); ['A', 'B', 'D', 'E'].forEach(v => g.line(...pos[v], ...LA.lerp(POS.C, [3.9, -.1], k), { c: 'gray', dash: true, w: 1.2, a: .5 })); const T = cp(D), lost = {}; for (let i = 3; i >= 0; i--) { const x = ch[i], y = ch[i + 1]; T[x] = T[x].filter(a => T[y].some(b => a !== b)); } const asg = {}; ch.forEach((v, i) => { asg[v] = T[v].find(a => !i || a !== asg[ch[i - 1]]); }); void lost; const m = Math.floor((t - 2.4) / .6); ch.forEach((v, i) => { const on = m >= i; g.node(...pos[v], v, { r: 25, fs: 16, fill: on ? CC[asg[v]] : 'panel', c: on ? CC[asg[v]] : 'ink', tc: on ? 'white' : 'ink' }); g.text(...pos[v], on ? '频道 ' + asg[v] : ds(D[v]), { dy: 38, fs: 13.5, bold: 1, c: on ? CC[asg[v]] : D[v].length < P.D[v].length ? 'orange' : 'mut' }); }); const c = LA.lerp(POS.C, [3.9, -.1], k); g.node(...c, 'C', { r: 25, fs: 16, fill: CC[s.c], c: 'orange', w: 5, tc: 'white' }); L.note(g, 4, -1.4, `C 固定为 ${s.c}，其余排成一条链，从头填到尾`, { c: 'purple', fs: 16 }); }
      }
    ],
    quiz: [
      { q: '回溯搜索里，MRV 用来决定什么？', o: ['选中变量后先试哪个值', '下一个给哪个变量赋值', '队列里先检查哪条弧', '什么时候该回溯一层'], a: 1, e: 'MRV 挑剩余合法值最少的变量，让失败尽早出现。先试哪个值由 LCV 决定。' },
      { q: '前向检查和弧一致（MAC）相比，差别在哪？', o: ['前向检查比 MAC 删得更多', '前向检查回溯时不用恢复值域', '两者删掉的值会一模一样', '前向检查不检查邻居之间的弧'], a: 3, e: '两个未赋值的邻居都只剩同一个值时，前向检查看不出来，MAC 会沿着弧继续传下去。' },
      { q: 'AC-3 处理弧 X→Y 时删掉了 X 的一个值。接下来要把哪些弧入队？', o: ['其他邻居 Z 的弧 Z→X', '从 X 指向各邻居的弧 X→Z', '只要反向的那一条弧 Y→X', '问题里的所有弧重新入队'], a: 0, e: 'Z 是 X 除 Y 以外的邻居。X 变小，可能让 Z 的某些值失去搭档，所以检查 Z→X。Y→X 不用加：被删的值在 Y 里本来就没有搭档，Y 不会因此少掉支持。' },
      { q: 'AC-3 结束时没有值域变空，可以断定？', o: ['问题已经有解了', '问题已经无解了', '每个变量都只剩下一个值', '还不能确定有没有解'], a: 3, e: '弧一致只是必要条件。三角形配两种颜色就是"全部弧一致但无解"。' },
      { q: '约束图是一棵有 50 个变量的树，每个变量 4 个值。求解代价大约是？', o: [R`\(4^{50}\) 量级`, R`\(50\times4^2\) 量级`, R`\(50!\) 量级`, R`\(4\times50^2\) 量级`], a: 1, e: R`树形 CSP 只要 \(O(nd^2)\)：49 条弧，每条最多 16 次检查，共 784 次。` },
      { q: '为什么给 CSP 赋值时，每层只需要考虑一个变量？', o: ['因为赋值的先后不影响结果', '因为每条约束最多涉及两个变量', '因为每个变量的值域都是有限的', '因为 MRV 总会选对变量'], a: 0, e: '这就是交换律。同一组赋值换个次序还是同一组，所以不必在每层枚举"先填谁"。' }
    ],
    drills: [
      { q: 'X, Y ∈ {1,2,3,4}，Z ∈ {2,3,4}，约束 X + Y = 5，Y > Z。初始队列 X→Y、Y→X、Y→Z、Z→Y。用 AC-3 写出全过程。', en: R`X, Y ∈ {1,2,3,4}, Z ∈ {2,3,4}, with constraints X + Y = 5 and Y > Z. The initial queue is X→Y, Y→X, Y→Z, Z→Y. Show the complete run of AC-3.`, s: ['X→Y：每个 X 都有 5−X 做搭档，不删。Y→X 同理不删', 'Y→Z：Y 要大于某个 Z（最小是 2），删 Y=1、2；把 X→Y 重新入队', 'Z→Y：Y 最大是 4，删 Z=4', 'X→Y：Y 只剩 3、4，X 只能是 2、1，删 3、4', acTable(RDR)], a: 'X{1,2}，Y{3,4}，Z{2,3}。值域没空，也没缩成单个值，还要继续搜索，例如 X=1，Y=4，Z=2。' },
      { q: '工位问题中先给 E 赋值 2。做前向检查，写出各变量值域；接着 MRV + 度（再按字母序）会选谁？', en: R`In the workstation problem, first assign E = 2. Apply forward checking and write down the domain of every variable. Which variable would MRV + degree heuristic (then alphabetical order) select next?`, s: ['E 的邻居是 C、D、F', 'C：{1,2} 去掉 2 → {1}；D：{1,3} 没有 2 → 不变；F：{2,3} 去掉 2 → {3}', 'A{1,2,3}，B{1,2} 不变', '剩 1 个值的有 C 和 F：平局看度。C 的未赋值邻居 A、B、D 共 3 个；F 的邻居只有 E，已赋值，度为 0'], a: 'A{1,2,3}，B{1,2}，C{1}，D{1,3}，E{2}，F{3}。下一个选 C。' },
      { q: '接上题，C=1 之后再做前向检查，并用 LCV 给下一个变量排值的先后。', en: R`Continuing the previous question: after C = 1, apply forward checking again, and use LCV to order the values of the next variable.`, s: ['C=1：A 去掉 1 → {2,3}；B 去掉 1 → {2}；D 去掉 1 → {3}', 'MRV：B、D、F 都剩 1 个值。度：B 连 A、D（2）；D 连 B（1，E、C 已赋值）；F 为 0 → 选 B', 'B 只有一个值 2，不用排。B=2：A 去掉 2 → {3}；D 没有 2 → 不变'], a: 'A{3}，B=2，C=1，D{3}，E=2，F{3}。A 和 D 不相邻，都取 3 可以，得到解 A3 B2 C1 D3 E2 F3。' },
      { q: '一个 CSP 有 30 个变量，每个 3 个值。(a) 约束图分成 3 块互不相连、每块 10 个变量；(b) 约束图整体相连，但去掉 2 个变量后变成树。分别估计最坏的工作量，并和蛮力比较。', en: R`A CSP has 30 variables with 3 values each. (a) The constraint graph splits into 3 unconnected components of 10 variables each; (b) the constraint graph is connected, but becomes a tree after removing 2 variables. Estimate the worst-case effort in each case and compare it with brute force.`, s: [R`蛮力：\(3^{30}\approx2.06\times10^{14}\)`, R`(a) 三块相加：\(3\times3^{10}=3\times59049=177\,147\)`, R`(b) \(d^c(n-c)d^2=3^2\times28\times9=2268\)`], a: '(a) 约 17.7 万；(b) 约 2268 次检查；蛮力约 2×10¹⁴。结构比算法细节更重要。' }
    ],
    summary: [
      { t: 'CSP', d: '变量、值域、约束；解要完整且一致', f: R`(X,\ D,\ C)` },
      { t: '回溯搜索', d: '每层一个变量，冲突就换，没值就退', f: R`n!\,d^n\to d^n` },
      { t: '选择的规矩', d: '变量：MRV，再看度；值：LCV' },
      { t: '前向检查', d: '填一个，就从邻居值域里删冲突的' },
      { t: 'AC-3', d: '删掉没有搭档的值，谁变小谁的邻居重新入队', f: R`O(c\,d^{3})` },
      { t: '结构', d: '树形不用退；有环就先固定割集', f: R`O(nd^2),\ O(d^{c}(n-c)d^2)` }
    ],
    read: [ { b: 'aima', s: '第 4 版第 6 章 6.1–6.3、6.5 节（第 3 版第 6 章）', t: '读约束传播、回溯启发式和问题结构' },
      { b: 'poole', s: '第 4 章', t: '免费网页版，另一种讲法的约束推理' } ]
  });
})();
