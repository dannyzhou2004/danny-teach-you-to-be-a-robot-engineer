/* IN2406 第 9 章：贝叶斯网络 */
(function () {
  const { clamp, seg, range, lerp } = LA, L = LIB_in2406, n3 = x => L.n(x, 3), n4 = x => L.n(x, 4);
  /* 送货网络：R 下雨，B 低电，W 地湿，L 迟到，C 投诉 */
  const V = ['R', 'B', 'W', 'L', 'C'], ZH = { R: '下雨', B: '低电', W: '地湿', L: '迟到', C: '投诉', H: '高峰', D: '差评' }, PAR = { R: [], B: [], W: ['R'], L: ['R', 'B'], C: ['L'] }, CPT = { R: { '': .2 }, B: { '': .1 }, W: { 1: .9, 0: .1 }, L: { 11: .9, 10: .6, '01': .5, '00': .1 }, C: { 1: .6, 0: .1 } };
  const N = L.bn(V, PAR, CPT), POS = { R: [2.2, 6.9], B: [7.6, 6.9], W: [1, 4.9], L: [4.6, 4.9], C: [4.6, 2.9] }, EDG = V.flatMap(v => PAR[v].map(p => [p, v])), P1 = { R: [1.6, 6.9], B: [5.2, 6.9], W: [1, 4.9], L: [3.4, 4.9], C: [3.4, 2.9] }, nmz = v => `${v} ${ZH[v]}`, NMS = Object.fromEntries(Object.keys(ZH).map(v => [v, nmz(v)]));
  const net = (g, o = {}) => L.net(g, o.pos || POS, o.E || EDG, Object.assign({ names: NMS, fs: 15, rx: .85, ry: .38 }, o)), sg = (v, b) => (b ? '' : '¬') + v.toLowerCase();
  const TRUE = N.ask('R', { C: 1 }).p;

  /* 任意次序构造：找最小的父集合（用联合分布数值检验条件独立） */
  const J32 = L.models(V).map(m => [m, N.joint(m)]), pc = (x, ev) => { let a = 0, b = 0; J32.forEach(([m, p]) => { if (Object.keys(ev).every(k => m[k] === ev[k])) { b += p; if (m[x]) a += p; } }); return a / b; };
  const minPar = (x, pre) => { const subs = range(2 ** pre.length, i => pre.filter((_, j) => i >> j & 1)).sort((a, b) => a.length - b.length), full = L.models(pre).map(m => [m, pc(x, m)]); return subs.find(S => full.every(([m, p]) => Math.abs(pc(x, Object.fromEntries(S.map(k => [k, m[k]]))) - p) < 1e-9)); };
  const ORD = { a: ['R', 'B', 'W', 'L', 'C'], b: ['C', 'L', 'R', 'B', 'W'], c: ['W', 'C', 'B', 'R', 'L'] }, ordC = {}, build = k => ordC[k] || (ordC[k] = ORD[k].map((x, i) => ({ x, p: minPar(x, ORD[k].slice(0, i)) })));

  /* d-分离：枚举无向简单路，逐个检查中间结点 */
  const DE = [['R', 'W'], ['R', 'L'], ['B', 'L'], ['H', 'L'], ['L', 'C'], ['H', 'C'], ['C', 'D']], DP = { W: [1, 5], R: [2.1, 7], B: [4.9, 7], H: [8.3, 7], L: [4.4, 5], C: [6.1, 3.4], D: [2.6, 3.4] }, desc = (x, E) => { const o = [x]; for (let i = 0; i < o.length; i++) E.forEach(([a, b]) => { if (a === o[i] && !o.includes(b)) o.push(b); }); return o; };
  const paths = (x, y, E) => { const out = [], go = p => { const u = p[p.length - 1]; if (u === y) { out.push(p); return; } E.forEach(([a, b]) => { const w = a === u ? b : b === u ? a : null; if (w && !p.includes(w)) go([...p, w]); }); }; go([x]); return out; };
  const has = (E, a, b) => E.some(e => e[0] === a && e[1] === b), chk = (p, z, E) => range(p.length - 2, i => { const [a, m, b] = p.slice(i, i + 3), col = has(E, a, m) && has(E, b, m), open = col ? desc(m, E).some(q => z.includes(q)) : !z.includes(m); return { m, col, open }; });
  const dsep = (x, y, z, E) => paths(x, y, E).every(p => chk(p, z, E).some(c => !c.open)); L.dsep9 = dsep;

  /* 因子与变量消元 */
  const fac = (name, v, fn) => ({ name, v, t: L.models(v).map(m => ({ m, p: fn(m) })) }), val = (f, m) => f.t.find(r => f.v.every(k => r.m[k] === m[k])).p;
  const F0 = () => [fac('P(R)', ['R'], m => N.pr('R', m)), fac('P(B)', ['B'], m => N.pr('B', m)), fac('P(L|R,B)', ['L', 'R', 'B'], m => N.pr('L', m)), fac('P(c|L)', ['L'], m => N.pr('C', Object.assign({ C: true }, m)))];
  const elim = (F, x, id) => { const use = F.filter(f => !x || f.v.includes(x)), v = ['R', 'B', 'L'].filter(k => k !== x && use.some(f => f.v.includes(k))), t = L.models(v).map(m => { const parts = (x ? [true, false] : [null]).map(b => use.map(f => val(f, x ? Object.assign({}, m, { [x]: b }) : m))); return { m, p: LA.sum(parts.map(q => q.reduce((a, c) => a * c, 1))), s: parts.map(q => q.map(n4).join('×')).join(' + ') }; }), nf = { name: x ? `f${'₀₁₂₃'[id]}(${v.join(',')})` : '相乘', v, t }; return { use, nf, F: F.filter(f => !use.includes(f)).concat(nf), x }; };
  const VEL = { a: ['L', 'B'], b: ['B', 'L'] }, ve = o => { let F = F0(); const st = [{ F, use: [], nf: null, x: null }]; VEL[o].concat([null]).forEach((x, i) => { const r = elim(F, x, i + 1); st.push(Object.assign({ F0: F }, r)); F = r.F; }); return st; };

  /* 采样：固定种子，结果可重现 */
  const SMP = (() => { const r = LA.rng(7), pr = [], lw = [], gb = []; let a = 0, c = 0, wr = 0, w = 0; for (let i = 0; i < 2000; i++) { const m = N.sample(r); if (m.C) { c++; if (m.R) a++; } pr.push({ m, e: c ? a / c : NaN, c, a }); const q = {}; V.forEach(v => { q[v] = v === 'C' ? true : r() < N.p1(v, q); }); const wt = N.p1('C', q); w += wt; if (q.R) wr += wt; lw.push({ m: q, w: wt, e: wr / w, wr, ws: w }); } let s = { R: false, B: false, W: false, L: false, C: true }, k = 0; const G = ['R', 'B', 'W', 'L']; for (let i = 0; i < 8000; i++) { const v = G[i % 4], A = Object.assign({}, s, { [v]: true }), B = Object.assign({}, s, { [v]: false }), ja = N.joint(A), jb = N.joint(B), p = ja / (ja + jb), u = r(), o = s; s = Object.assign({}, s, { [v]: u < p }); if (s.R) k++; gb.push({ m: s, v, p, old: o, e: k / (i + 1) }); } return { pr, lw, gb }; })();
  const conv = (g, arr, n, col) => { const p = g.panel(.62, .06, .99, .36, { x: [0, n * 1.02], y: [0, 1] }); p.axes({ yt: [0, .5, 1] }); p.line(0, TRUE, n, TRUE, { c: 'purple', w: 2, dash: [6, 5] }); const st = Math.max(1, Math.floor(n / 200)), P = []; for (let i = 0; i < n; i += st) if (isFinite(arr[i].e)) P.push([i + 1, arr[i].e]); if (P.length > 1) p.path(P, { c: col, w: 3 }); p.text(n * .98, TRUE, `真值 ${n3(TRUE)}`, { c: 'purple', bold: 1, fs: 13, dy: 14, align: 'right' }); };
  const smpNet = (g, m, o = {}) => net(g, Object.assign({ node: v => m[v] == null ? {} : { fill: m[v] ? 'green' : 'line', fa: m[v] ? .45 : 1, c: o.fix === v ? 'orange' : m[v] ? 'green' : 'gray', w: o.fix === v || o.hl === v ? 5 : 2, sub: m[v] ? '真' : '假' }, pos: { R: [1.5, 7], B: [4.3, 7], W: [.95, 5.3], L: [3.4, 5.3], C: [3.4, 3.7] }, ry: .42 }, o.x));

  RCI.chapter(9, {
    title: '贝叶斯网络', en: 'Bayesian Networks',
    intro: { need: '第 8 章的链式法则、条件独立、归一化。', goals: ['读懂网络，写出联合分布的分解式，数清参数', '用三种基本结构和 d-分离判断条件独立', '用枚举法完整手算一个后验概率', '用变量消元法写出每一步的因子表', '说清四种采样方法各自怎么做、怎么算权重'] },
    steps: [
      {
        sec: 'A 语义', title: '把"谁影响谁"画成图',
        why: ['5 个变量的联合表有 32 格，20 个就是一百多万格，写不出来也存不下。', '现实里每个变量只受少数几个直接原因影响，画成图就能省下绝大多数数字。', '日常：家庭医生脑子里有一张"病因—症状"图｜工业现场：打印机、发动机的故障诊断系统就用这种网络'],
        q: '怎样画清楚谁影响谁？',
        body: R`<b>贝叶斯网络</b>（Bayesian network）是一张<b>有向无环图</b>：<ul><li>结点 = 随机变量</li><li>箭头 X → Y = X 直接影响 Y，X 叫 Y 的<b>父结点</b></li><li>每个结点有一张<b>条件概率表</b>（conditional probability table, CPT）：\(P(X\mid\text{父结点})\)</li></ul>画面是送货机器人：下雨和低电都会导致迟到，迟到引来投诉，下雨还会让地变湿。<b>没画箭头的地方，也是信息</b>。点结点看它的表。`,
        bodyS: '多米诺骨牌：推倒"下雨"，会碰倒"地湿"，也可能碰倒"迟到"；"迟到"再碰倒"投诉"。箭头画的就是<b>谁会碰倒谁</b>。<br>每块牌旁边写着一张小纸条："我前面的牌倒了没有？在每种情况下，我倒下的可能性是多少。"<br>点一点画面里的圆圈，看看它的纸条。没有前面的牌，纸条上只有一个数。',
        one: '图画出直接影响，每个结点只存一张小表。', next: '这些小表拼起来，等于那张大表吗？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点结点看条件概率表', init(s) { s.sel = 'L'; },
        tap(g, s, [x, y]) { V.forEach(v => { if (Math.hypot(P1[v][0] - x, (P1[v][1] - y) / .6) < 1) s.sel = v; }); },
        draw(g, s) { net(g, { pos: P1, node: v => v === s.sel ? { fill: 'purple', fa: .25, c: 'purple', w: 5 } : PAR[s.sel].includes(v) ? { fill: 'orange', fa: .3, c: 'orange', w: 3 } : {}, edge: (a, b) => b === s.sel ? { c: 'orange', w: 5 } : {} }); const v = s.sel, p = PAR[v], T = [[...p.map(q => ZH[q]), `P(${ZH[v]})`, `P(不${ZH[v]})`], ...L.models(p).map(m => [...p.map(q => m[q] ? '真' : '假'), n3(N.p1(v, m)), n3(1 - N.p1(v, m))])], w = 1.25, tw = T[0].length * w; g.table(9.75 - tw, 4.6, T, { cw: w, rh: .5, head: 1, fs: 14.5, hl: (i, j) => i && j === p.length ? 'purple' : null }); g.text(9.75 - tw / 2, 4.85, `${nmz(v)} 的条件概率表`, { bold: 1, c: 'purple', fs: 15 }); L.note(g, 5, 1.1, p.length ? `橙色是父结点：${p.map(q => ZH[q]).join('、')}；每一行加起来是 1` : '没有父结点，只要一个先验概率', { fs: 15 }); }
      },
      {
        sec: 'A 语义', title: '小表相乘，就是大表',
        g: { q: '5 个真假变量，完整联合表要 31 个独立的数。这个网络只要几个？', o: ['10 个', '25 个', '31 个'], a: 0, why: '每一行表只需一个数（另一个是 1 减它）。R 1、B 1、W 2、L 4、C 2，一共 10 个。' },
        q: '小表拼起来，等于大表吗？',
        body: R`网络的<b>语义</b>：联合分布 = 每个结点的条件概率相乘\[P(x_1,\dots,x_n)=\prod_{i=1}^{n}P\big(x_i\mid \mathrm{parents}(X_i)\big)\]本例：\(P(r)P(b)P(w\mid r)P(l\mid r,b)P(c\mid l)\)。<br>和链式法则对比，它多了一条假设：<b>给定父结点，X 与其他非后代变量条件独立</b>。<br>参数：每个真假变量有 k 个真假父结点，就要 \(2^k\) 个数，总数不超过 \(n\,2^k\)，随 n 线性增长。`,
        bodyS: '想知道"没下雨、电量低、地没湿、迟到了、有投诉"这一整串情形有多大可能？沿着骨牌走一遍，每块牌的纸条上查一个数，<b>五个数乘起来</b>就行。<br>点画面里的结点，切换真假，看下面的乘式跟着变。32 种情形全都能这样算出来，加起来正好是 1，却只存了 10 个数。',
        one: R`\(P(x_1..x_n)=\prod_i P(x_i\mid\text{父结点})\)。`, next: '箭头画反了，或者次序换一换，会怎样？',
        note: '父结点很多时，CPT 仍会有 2ᵏ 行。noisy-OR 假设每个原因各自独立地"失灵"，失灵概率 qᵢ，则所有原因都没起作用的概率是相应 qᵢ 的乘积，只需 k 个数。',
        ex: { q: '求 P(¬r, b, ¬w, l, c)。', s: ['P(¬r)=0.8，P(b)=0.1', 'P(¬w|¬r)=0.9', 'P(l|¬r,b)=0.5，P(c|l)=0.6', '0.8 × 0.1 × 0.9 × 0.5 × 0.6'], a: '0.0216' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点结点：真 / 假', init(s) { s.m = { R: false, B: true, W: false, L: true, C: true }; },
        tap(g, s, [x, y]) { V.forEach(v => { if (Math.hypot((POS[v][0] - x) / 1, (POS[v][1] - y) / .6) < 1) s.m[v] = !s.m[v]; }); },
        draw(g, s) { net(g, { ry: .44, node: v => ({ fill: s.m[v] ? 'green' : 'line', fa: s.m[v] ? .45 : 1, c: s.m[v] ? 'green' : 'gray', w: 3, sub: s.m[v] ? '真' : '假' }) }); if (s.locked) { g.text(8, 4, '每张表\n各要几个数？', { bold: 1, fs: 16, c: 'purple' }); return; } V.forEach((v, i) => { const x = .3 + i * 1.9, p = PAR[v], z = p.length ? '|' + p.map(q => sg(q, s.m[q])).join(',') : ''; g.rect(x, 1.05, 1.75, 1, { fill: 'panel', c: 'purple', w: 2, r: 9 }); g.text(x + .87, 1.78, `P(${sg(v, s.m[v])}${z})`, { bold: 1, fs: 14, bg: false, c: 'purple' }); g.text(x + .87, 1.36, n3(N.pr(v, s.m)), { bold: 1, fs: 19, bg: false }); if (i) g.text(x - .08, 1.5, '×', { bold: 1, fs: 16 }); }); g.text(5, .5, `= ${L.n(N.joint(s.m), 6)}`, { bold: 1, fs: 22, c: 'green' }); g.text(8, 4.3, '数字个数\n1 + 1 + 2 + 4 + 2 = 10', { bold: 1, fs: 15, c: 'orange' }); }
      },
      {
        sec: 'A 语义', title: '怎样搭网络：次序很要紧',
        q: '箭头次序换一换，会怎样？',
        body: R`构造步骤：<ol><li>把变量排个次序 \(X_1,\dots,X_n\)</li><li>依次加入 \(X_i\)，从已加入的变量里选<b>最少</b>的父结点，使\[P(X_i\mid X_{i-1},\dots,X_1)=P(X_i\mid\mathrm{parents}(X_i))\]</li><li>画箭头，填表</li></ol><b>任何次序都能得到正确的网络</b>，但原因在前、结果在后，箭头最少，数字也最好估计。切换次序逐步看：父结点由程序按上式数值检验得出。`,
        bodyS: '讲故事，从头讲起最省力："下雨了，所以迟到了，所以被投诉。"要是倒着讲："有投诉。那么迟到了吗？多半是。那么下雨了吗？这得看有没有迟到、地湿不湿……"<b>每一句都要牵扯前面一大堆</b>。<br>画面比较三种讲法。箭头越多，纸条越长，而讲的是同一个故事。',
        one: '先放原因，后放结果，箭头最少。', next: '看着图，怎样判断两个变量有没有关系？',
        mis: '箭头方向错了，网络就错了——箭头不一定代表因果，反向的网络也能表示同一个分布，只是更臃肿。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'o', label: '次序', opts: [['a', '原因在前'], ['b', '从投诉倒推'], ['c', '乱序']], val: 'c', on: (v, s) => L.reset(s) }, L.nav()],
        draw(g, s, t) { const B = build(s.o), k = L.k(s, t, 5, 1.3), on = B.slice(0, k + 1), seen = on.map(b => b.x), E = on.flatMap(b => b.p.map(p => [p, b.x])); const P = {}; seen.forEach(v => { P[v] = POS[v]; }); net(g, { pos: P, E, node: v => v === B[k].x ? { fill: 'orange', fa: .4, c: 'orange', w: 4 } : {}, edge: (a, b) => b === B[k].x ? { c: 'orange', w: 4.5 } : {} }); L.row(g, 3.2, 1.95, ORD[s.o].map((v, i) => ({ t: v, c: i === k ? 'orange' : i < k ? 'green' : 'mut' })), { w: .75, h: .62, title: '加入次序' }); const b = B[k], cnt = LA.sum(on.map(q => 2 ** q.p.length)); g.text(8.1, 4.6, `加入 ${ZH[b.x]}`, { bold: 1, fs: 17, c: 'orange' }); g.text(8.1, 4, b.p.length ? '父结点：' + b.p.map(q => ZH[q]).join('、') : '不需要父结点', { bold: 1, fs: 14.5 }); g.text(8.1, 3.4, `这张表：${2 ** b.p.length} 个数`, { fs: 14.5 }); L.note(g, 5, .6, `箭头 ${E.length} 条，数字 ${cnt} 个${k === 4 ? '（完成）' : ''}`, { fs: 18, c: k === 4 ? (s.o === 'a' ? 'green' : 'red') : 'mut' }); }
      },
      {
        sec: 'B 独立', title: '三种基本结构',
        g: { q: '已经知道机器人迟到了。这时又看见在下雨。"低电"的可能性会怎样？', o: ['升高', '降低', '保持不变'], a: 1, why: '下雨已经足够解释迟到，低电的嫌疑就小了。本来互不相关的两个原因，一旦知道共同结果，就会此消彼长。' },
        q: '怎样从图上看两个变量有没有关系？',
        body: R`<ul><li><b>链</b> R → L → C：信息能通过；<b>知道 L</b> 后被挡住</li><li><b>叉</b> W ← R → L：同一个原因，信息能通过；<b>知道 R</b> 后被挡住</li><li><b>对撞</b> R → L ← B：平时<b>不通</b>；<b>知道 L</b>（或 L 的任何后代）后反而打开</li></ul>对撞打开的现象叫<b>解释消除</b>（explaining away）。数字：\(P(B)=0.1\)，\(P(B\mid l)=0.244\)，\(P(B\mid l,r)=0.143\)。`,
        bodyS: '• <b>链</b>：小明告诉小红，小红告诉小刚。直接问过小红，就不必再问小明。<br>• <b>叉</b>：两个孩子都从妈妈那里听到消息。问过妈妈，两个孩子说的就不是新消息。<br>• <b>对撞</b>：蛋糕没了，可能是猫吃的，也可能是狗吃的。猫和狗本来没关系。可一旦<b>发现蛋糕没了</b>，又查到猫嘴边有奶油，狗就洗清了嫌疑。',
        one: '链和叉：中间已知就挡住；对撞：中间已知反而打开。', next: '路更长、分支更多时怎么判断？',
        ex: { q: '算出 P(B | l) 和 P(B | l, r)。', s: ['P(b,l) = 0.1×(0.2×0.9 + 0.8×0.5) = 0.058', 'P(¬b,l) = 0.9×(0.2×0.6 + 0.8×0.1) = 0.18', '0.058 / 0.238 ≈ 0.244', 'P(b,r,l) = 0.1×0.2×0.9 = 0.018；P(¬b,r,l) = 0.9×0.2×0.6 = 0.108', '0.018 / 0.126 ≈ 0.143'], a: '0.1 → 0.244 → 0.143：先升后降。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'p', label: '结构', opts: [['a', '链'], ['b', '叉'], ['c', '对撞']], val: 'c' }],
        draw(g, s) { const [x, m, y, E, P] = { a: ['R', 'L', 'C', [['R', 'L'], ['L', 'C']], { R: [1.7, 6.6], L: [5, 6.6], C: [8.3, 6.6] }], b: ['W', 'R', 'L', [['R', 'W'], ['R', 'L']], { W: [2, 5.9], R: [5, 7.1], L: [8, 5.9] }], c: ['R', 'L', 'B', [['R', 'L'], ['B', 'L']], { R: [2, 7.1], L: [5, 5.9], B: [8, 7.1] }] }[s.p]; net(g, { pos: P, E, rx: .95, ry: .42, fs: 16, node: v => v === m ? { fill: 'purple', fa: .2, c: 'purple', w: 4 } : {} }); if (s.locked) { g.text(5, 3.4, '知道 L 为真之后\n再知道 R，B 会怎样变？', { fs: 18, bold: 1, c: 'purple' }); return; } const rows = [[`不知道 ${ZH[m]}`, {}], [`已知 ${ZH[m]}为真`, { [m]: true }]]; rows.forEach(([l, ev], i) => { const X = .3 + i * 4.9, a = pc(y, Object.assign({ [x]: true }, ev)), b = pc(y, Object.assign({ [x]: false }, ev)), same = Math.abs(a - b) < 1e-9; g.rect(X, 1.2, 4.6, 3.7, { fill: 'panel', c: same ? 'gray' : 'green', w: 2.5, r: 12 }); g.text(X + 2.3, 4.5, l, { bold: 1, fs: 16, bg: false });[[a, `${ZH[x]}时`, 'orange'], [b, `不${ZH[x]}时`, 'blue']].forEach(([p, z, c], j) => { const yy = 3.65 - j * .95; g.text(X + 1.35, yy, z, { align: 'right', fs: 14, bg: false, bold: 1, c }); g.rect(X + 1.45, yy - .28, g.narrow ? 1.9 : 2.3, .56, { fill: 'line', fa: .5, c: null, r: 4 }); g.rect(X + 1.45, yy - .28, (g.narrow ? 1.9 : 2.3) * p, .56, { fill: c, c: null, r: 4 }); g.text(X + (g.narrow ? 3.4 : 3.85), yy, n3(p), { align: 'left', bold: 1, fs: g.narrow ? 12 : 15, bg: false }); }); g.text(X + 2.3, 1.65, same ? '一样：挡住了' : '不一样：通着', { bold: 1, fs: 15.5, bg: false, c: same ? 'mut' : 'green' }); }); g.text(5, .6, `两条横杠 = ${ZH[y]}的概率`, { fs: 14.5, c: 'mut' }); }
      },
      {
        sec: 'B 独立', title: 'd-分离：检查每一条路',
        q: '路更长、分支更多时怎么判断？',
        body: R`判断 X 与 Y 在证据集 Z 下是否条件独立：<ol><li>列出 X 到 Y 的<b>所有路</b>（不管箭头方向）</li><li>逐个看路上的中间结点：<br>链或叉的中间：<b>在 Z 里 → 堵</b><br>对撞的中间：<b>它和它的后代都不在 Z 里 → 堵</b></li><li>一条路上只要有<b>一处堵</b>，整条路就堵</li><li>所有路都堵 → <b>d-分离</b> → 条件独立</li></ol>点画面里的结点，把它放进或拿出证据集，看路怎样开合。`,
        bodyS: '水管网。水从 X 流到 Y，要一路畅通。普通的接头平时是通的，<b>一贴上"已知"的标签就关上</b>；"对撞"接头正好相反，平时关着，<b>贴上标签（或者它下游有标签）才打开</b>。<br>一条管子只要有一处关着，水就过不去。所有管子都不通，X 和 Y 就没有关系。',
        one: '所有路都被堵住，就条件独立。', next: '把一个结点和全世界隔开，最少要知道谁？',
        ex: { q: '用画面里的网络判断：(a) 下雨 ⟂ 低电？(b) 下雨 ⟂ 低电 | 差评？(c) 地湿 ⟂ 投诉 | 迟到？', s: ['(a) 只有一条路：下雨 → 迟到 ← 低电。迟到是对撞点，它和它的后代都未知 → 堵', '(b) 差评是迟到的后代，对撞打开 → 通', '(c) 地湿 ← 下雨 → 迟到 → 投诉：迟到已知 → 堵；地湿 ← 下雨 → 迟到 ← 高峰 → 投诉：迟到是对撞点且已知 → 打开，高峰未知 → 通'], a: '(a) 独立　(b) 不能保证独立　(c) 不能保证独立。再加上"高峰"作证据，(c) 就独立了。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点结点：放进 / 拿出证据', knobs: [{ type: 'chips', k: 'q', label: '问', opts: [['RB', '下雨–低电'], ['WC', '地湿–投诉'], ['RH', '下雨–高峰'], ['WB', '地湿–低电']], val: 'WC', on: (v, s) => { s.z = s.z.filter(k => !v.includes(k)); } }], init(s) { s.z = ['L']; },
        tap(g, s, [x, y]) { Object.keys(DP).forEach(v => { if (Math.hypot(DP[v][0] - x, (DP[v][1] - y) / .6) < 1 && !s.q.includes(v)) s.z = s.z.includes(v) ? s.z.filter(k => k !== v) : [...s.z, v]; }); },
        draw(g, s) { const [x, y] = s.q, P = paths(x, y, DE), C = P.map(p => chk(p, s.z, DE)), op = C.map(c => c.every(q => q.open)), use = new Set(); P.forEach((p, i) => { if (op[i]) p.slice(1).forEach((v, j) => { use.add(p[j] + v); use.add(v + p[j]); }); }); net(g, { pos: DP, E: DE, node: v => v === x || v === y ? { fill: 'blue', fa: .3, c: 'blue', w: 4 } : s.z.includes(v) ? { fill: 'purple', fa: .45, c: 'purple', w: 4, sub: '已知' } : {}, edge: (a, b) => use.has(a + b) ? { c: 'green', w: 6 } : {}, ry: .42 }); P.forEach((p, i) => { const yy = 2.35 - i * .62, z = p.map((v, j) => (j ? (has(DE, p[j - 1], v) ? ' → ' : ' ← ') : '') + ZH[v]).join(''), bl = C[i].find(c => !c.open); g.text(.2, yy, z, { align: 'left', bold: 1, fs: 14.5, c: op[i] ? 'green' : 'mut' }); g.text(6, yy, op[i] ? '通' : `堵在"${ZH[bl.m]}"：${bl.col ? '对撞且未知' : '已知'}`, { align: 'left', bold: 1, fs: 14.5, c: op[i] ? 'green' : 'red' }); }); const d = op.every(o => !o); L.note(g, 5, .45, `${ZH[x]} 与 ${ZH[y]}${s.z.length ? '，已知 ' + s.z.map(k => ZH[k]).join('、') : ''}：${d ? '条件独立' : '不能保证独立'}`, { fs: 17, c: d ? 'red' : 'green' }); }
      },
      {
        sec: 'B 独立', title: '马尔可夫毯：最小的隔离带',
        q: '把一个结点和全世界隔开，最少要知道谁？',
        body: R`<b>马尔可夫毯</b>（Markov blanket）= <b>父结点 + 子结点 + 子结点的其他父结点</b>。给定它，X 与网络里其余所有变量条件独立：\[P(X\mid \text{其余全部})=P(X\mid \mathrm{mb}(X))\propto P(x\mid \mathrm{pa}(X))\prod_{Y\in \text{子}}P(y\mid \mathrm{pa}(Y))\]为什么要"子结点的其他父结点"？子结点已知，对撞就打开了，必须把那一头也按住。最后的采样方法 Gibbs 就靠这个公式。`,
        bodyS: '想完全了解小明最近的状态，要问谁？<b>他的父母</b>（谁影响他）、<b>他的孩子</b>（他影响了谁），还有<b>孩子的另一位家长</b>（孩子的表现也可能是对方造成的）。把这几个人问遍，别的亲戚就不用问了。<br>点画面里的结点，看它的"毯子"包住了谁。',
        one: '父、子、子的其他父：知道它们就够了。', next: '看懂图了。真要算 P(下雨 | 投诉)，怎么算？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点结点看它的马尔可夫毯', init(s) { s.sel = 'R'; },
        tap(g, s, [x, y]) { Object.keys(DP).forEach(v => { if (Math.hypot(DP[v][0] - x, (DP[v][1] - y) / .6) < 1) s.sel = v; }); },
        draw(g, s) { const x = s.sel, pa = v => DE.filter(e => e[1] === v).map(e => e[0]), ch = DE.filter(e => e[0] === x).map(e => e[1]), sp = [...new Set(ch.flatMap(pa))].filter(v => v !== x && !pa(x).includes(v) && !ch.includes(v)); net(g, { pos: DP, E: DE, ry: .42, node: v => v === x ? { fill: 'purple', fa: .5, c: 'purple', w: 5 } : pa(x).includes(v) ? { fill: 'orange', fa: .4, c: 'orange', w: 4, sub: '父' } : ch.includes(v) ? { fill: 'green', fa: .4, c: 'green', w: 4, sub: '子' } : sp.includes(v) ? { fill: 'blue', fa: .3, c: 'blue', w: 4, sub: '子的父' } : { fill: 'line', c: 'line', tc: 'mut' } }); const z = a => a.length ? a.map(v => ZH[v]).join('、') : '无'; [['父结点', pa(x), 'orange'], ['子结点', ch, 'green'], ['子结点的其他父结点', sp, 'blue']].forEach(([l, a, c], i) => g.text(5, 2.2 - i * .6, `${l}：${z(a)}`, { bold: 1, fs: 16, c })); }
      },
      {
        sec: 'C 精确', title: '枚举推断：完整手算一遍',
        q: '有投诉了，下雨的概率是多少？',
        body: R`三类变量：<b>查询</b> R，<b>证据</b> c，其余是<b>隐变量</b> B、L、W，要加掉：\[P(R\mid c)=\alpha\sum_{b}\sum_{l}\sum_w P(R)P(b)P(w\mid R)P(l\mid R,b)P(c\mid l)\]把不含求和变量的因子提到外面，\(\sum_w P(w\mid R)=1\)：\[=\alpha P(R)\sum_b P(b)\sum_l P(l\mid R,b)P(c\mid l)\]画面从叶子往上算。R 真得 0.083，R 假得 0.136，归一化后 \(P(r\mid c)=0.083/0.219\approx0.379\)。`,
        bodyS: '有人投诉了。下雨有没有责任？把<b>所有可能的经过</b>列出来：下雨、电低、迟到、投诉；下雨、电低、没迟到、投诉……每条经过的可能性是沿途的数相乘，再把属于"下雨"的加在一起，属于"没下雨"的加在一起，看谁占多少。<br>画面从树的底部往上收。用按钮切换"下雨"和"没下雨"两棵树，最后比一比两个总数。',
        one: '写乘积 → 加掉隐变量 → 归一化。', next: '树上有些地方算了好几遍，能不能只算一次？',
        ex: { q: '地也湿了：求 P(r | w, c)。', s: ['P(w|r)=0.9、P(w|¬r)=0.1 不含求和变量，直接乘在外面', 'r：0.2 × 0.9 × 0.415 = 0.0747', '¬r：0.8 × 0.1 × 0.17 = 0.0136', '0.0747 / 0.0883'], a: '≈ 0.846。0.415 和 0.17 就是画面里两棵树的括号值，不用重算。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'r', label: '这棵树', opts: [[1, '下雨 r'], [0, '没下雨 ¬r']], val: 1 }, L.nav()],
        draw(g, s, t) {
          const R0 = !!s.r, k = L.k(s, t, 5, 1.7), lf = [[1, 1], [1, 0], [0, 1], [0, 0]].map(([b, l]) => { const p1 = N.pr('L', { R: R0, B: !!b, L: !!l }), p2 = N.pr('C', { L: !!l, C: true }); return { b, l, p1, p2, v: p1 * p2 }; }), sb = [lf[0].v + lf[1].v, lf[2].v + lf[3].v], tot = N.pr('B', { B: true }) * sb[0] + N.pr('B', { B: false }) * sb[1], pr = N.pr('R', { R: R0 }), X = [1.35, 3.8, 6.2, 8.65], XB = [2.57, 7.42];
          XB.forEach((x, i) => { g.line(5, 7, x, 5.25, { c: k >= 3 ? 'orange' : 'gray', w: 3 }); g.text(lerp(5, x, .5), 6.2, `P(${i ? '¬b' : 'b'}) = ${n3(i ? .9 : .1)}`, { bold: 1, fs: 14.5 }); [0, 1].forEach(j => { const q = i * 2 + j; g.line(x, 5.25, X[q], 3, { c: k >= 2 ? 'orange' : 'gray', w: 3 }); g.text(lerp(x, X[q], .52), 4.1, n3(lf[q].p1), { bold: 1, fs: 15 }); }); }); lf.forEach((q, i) => { g.node(X[i], 3, q.l ? 'l' : '¬l', { r: 20, fill: q.l ? 'orange' : 'panel', fs: 16 }); g.text(X[i], 2.35, `P(c|${q.l ? 'l' : '¬l'}) = ${n3(q.p2)}`, { fs: g.narrow ? 11 : 14 }); if (k >= 1) g.text(X[i], g.narrow ? 1.9 - (i % 2) * .4 : 1.85, `${n3(q.p1)}×${n3(q.p2)} = ${n4(q.v)}`, { bold: 1, fs: g.narrow ? 11 : 14.5, c: 'green' }); }); XB.forEach((x, i) => { g.node(x, 5.25, i ? '¬b' : 'b', { r: 21, fs: 17 }); if (k >= 2) g.text(x, 5.25, `Σ = ${n4(sb[i])}`, { dx: 72, bold: 1, c: 'green', fs: 16 }); }); g.node(5, 7, R0 ? 'r' : '¬r', { r: 23, fs: 18, fill: R0 ? 'sky' : 'panel' }); if (k >= 3) g.text(5, 7, `0.1×${n4(sb[0])} + 0.9×${n4(sb[1])} = ${n4(tot)}`, { dx: g.narrow ? 0 : 135, dy: g.narrow ? -34 : -14, bold: 1, c: 'green', fs: g.narrow ? 12 : 15 }); g.text(5, 7, `P(${R0 ? 'r' : '¬r'}) = ${n3(pr)}`, { dx: -75, bold: 1, fs: 15 }); L.note(g, 5, .75, ['先写好每条枝上的数', '叶子：两个数相乘', '同一个 b 下面的两片叶子相加', '乘上 P(b)，再相加', `乘上 P(${R0 ? 'r' : '¬r'})：${n3(pr)} × ${n4(tot)} = ${n4(pr * tot)}`][k], { fs: 17, c: k === 4 ? 'green' : 'purple' }); if (k === 4) g.text(5, .2, `P(r|c) = 0.083 ÷ (0.083 + 0.136) = ${n3(TRUE)}`, { bold: 1, fs: 14.5, c: 'red' });
        }
      },
      {
        sec: 'C 精确', title: '变量消元：算过的存成表',
        q: '能不能不重复计算？',
        body: R`<b>变量消元</b>（variable elimination）：把每张表看成一个<b>因子</b>（factor），逐个去掉隐变量：<ol><li>代入证据：\(P(c\mid L)\) 只留 c 真的一列</li><li>去掉<b>无关变量</b>：既不是查询、证据，也不是它们的祖先，如 W</li><li>选一个隐变量 X：<b>把含 X 的因子相乘，再对 X 求和</b>，得到新因子</li><li>重复到只剩查询变量，归一化</li></ol>次序不影响答案，只影响中间表的大小。单连通网络（polytree）时间随网络大小线性增长；一般网络精确推断是 #P 难的。`,
        bodyS: '枚举像每次出门都重新查一遍地图；变量消元是把查过的结果<b>写在便条上</b>，下次直接看便条。<br>画面上方的方块是手头的表。每一轮挑一个要去掉的变量，把提到它的表合成一张新表，旧的扔掉。切换先去掉谁，<b>中间的便条不同，最后的答案一样</b>。',
        one: '含 X 的因子相乘，对 X 求和，得到新因子。', next: '网络太大，精确算不动了怎么办？',
        ex: { q: '先消 L、后消 B，写出每张因子表，求 P(R | c)。', s: ['f₁(R,B) = Σ_L P(L|R,B)·P(c|L)：', '<table><tr><th>R</th><th>B</th><th>计算</th><th>f₁</th></tr>' + ve('a')[1].nf.t.map(r => `<tr><td>${r.m.R ? 1 : 0}</td><td>${r.m.B ? 1 : 0}</td><td>${r.s}</td><td>${n4(r.p)}</td></tr>`).join('') + '</table>', 'f₂(R) = Σ_B P(B)·f₁(R,B)：', '<table><tr><th>R</th><th>计算</th><th>f₂</th></tr>' + ve('a')[2].nf.t.map(r => `<tr><td>${r.m.R ? 1 : 0}</td><td>${r.s}</td><td>${n4(r.p)}</td></tr>`).join('') + '</table>', '乘 P(R)：0.2×0.415 = 0.083；0.8×0.17 = 0.136', '归一化：除以 0.219'], a: 'P(R | c) = ⟨0.379, 0.621⟩' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'o', label: '次序', opts: [['a', '先 L 后 B'], ['b', '先 B 后 L']], val: 'a', on: (v, s) => L.reset(s) }, L.nav()],
        draw(g, s, t) { const st = ve(s.o), k = L.k(s, t, 5, 2), f = st[Math.min(k, 3)]; const cur = k === 0 ? f.F : f.F0; let x = 5 - cur.length * 2 / 2; g.text(5, 7.6, '手头的因子', { c: 'mut', fs: 14.5 }); cur.forEach(q => { const on = f.use.includes(q); g.rect(x + .06, 6.35, 1.88, .85, { fill: on ? 'orange' : 'panel', fa: on ? .4 : 1, c: on ? 'orange' : 'ink', w: on ? 4 : 2, r: 9 }); g.text(x + 1, 6.78, q.name, { bold: 1, fs: 16, bg: false }); x += 2; }); if (!k) { L.note(g, 5, 4.6, 'P(W|R) 已去掉：W 既不是查询也不是证据，\n也不是它们的祖先，对它求和等于 1', { fs: 16 }); g.text(5, 2.9, '证据"有投诉"代入后，P(C|L) 变成 P(c|L) = ⟨0.6, 0.1⟩', { bold: 1, fs: 16 }); return; } g.arrow(5, 6.2, 5, 5.55, { c: 'orange', w: 4 }); g.text(5, 5.2, k < 3 ? `合并含 ${f.x} 的因子，对 ${f.x} 求和，得到 ${f.nf.name}` : k === 3 ? '只剩 R：全部相乘' : '归一化', { bold: 1, fs: 17, c: 'orange' }); const z = LA.sum(f.nf.t.map(r => r.p)), T = [[...f.nf.v, '计算', k === 4 ? '÷ 总和' : f.nf.name], ...f.nf.t.map(r => [...f.nf.v.map(v => r.m[v] ? '真' : '假'), r.s, k === 4 ? `${n4(r.p)} ÷ ${n4(z)} = ${n3(r.p / z)}` : n4(r.p)])], cw = [...f.nf.v.map(() => .9), 4.2, k === 4 ? 2.8 : 1.7], tw = LA.sum(cw); g.table(5 - tw / 2, 4.75, T, { cw, rh: .66, head: 1, fs: 16, hl: (i, j) => i && j === T[0].length - 1 ? 'green' : null }); g.text(5, .7, k === 4 ? `P(r | c) = ${n3(f.nf.t[0].p / z)}，和枚举的结果一样` : `新因子有 ${f.nf.t.length} 行`, { bold: 1, fs: 17, c: k === 4 ? 'green' : 'mut' }); }
      },
      {
        sec: 'D 采样', title: '先验采样与拒绝采样',
        g: { q: '按网络随机造 1000 个世界，来估计 P(下雨 | 投诉)。大约有多少个用得上？', o: ['全部 1000 个', '约 220 个', '约 40 个'], a: 1, why: 'P(投诉)=0.219，只有约 219 个世界里有投诉，其余的都要扔掉。证据越罕见，扔得越多。' },
        q: '网络太大，精确算不动怎么办？',
        body: R`<b>先验采样</b>（prior sampling）：按拓扑次序（父在前）逐个掷骰子，得到一个完整的世界。重复 N 次，频率趋近概率。<br><b>拒绝采样</b>（rejection sampling）：和证据不符的世界<b>扔掉</b>，在剩下的里数：\[\hat P(r\mid c)=\frac{\text{有 r 且有 c 的个数}}{\text{有 c 的个数}}\]误差约按 \(1/\sqrt{N_{\text{留下}}}\) 缩小。缺点：证据变量越多，留下的比例指数级减少。拖动样本数看估计怎样靠近真值。`,
        bodyS: '算不清就<b>试</b>。让电脑把这一天演一遍：先掷骰子看下不下雨、电低不低，再按纸条决定迟不迟到、有没有投诉。演一千遍，把有投诉的挑出来，数数其中多少天在下雨。<br>毛病也明显：没投诉的那些天都白演了。画面下方的小格子，灰色的就是扔掉的。',
        one: '随机造世界，扔掉不符合证据的，数频率。', next: '扔掉太浪费，能不能让每个样本都有用？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'n', label: '样本数', min: 5, max: 2000, step: 5, val: 300 }],
        draw(g, s, t) { const n = s.n, last = SMP.pr[n - 1], i = Math.min(n - 1, Math.floor(t * 2.2)); smpNet(g, SMP.pr[i].m); g.text(2.5, 2.95, `第 ${i + 1} 个世界：${SMP.pr[i].m.C ? '有投诉，留下' : '没投诉，扔掉'}`, { bold: 1, fs: 14.5, c: SMP.pr[i].m.C ? 'green' : 'red' }); if (s.locked) return; conv(g, SMP.pr, n, 'orange'); const m = Math.min(n, 400), w = 50; range(m, j => { const q = SMP.pr[j].m; g.rect(.3 + (j % w) * .188, 2.35 - Math.floor(j / w) * .19, .16, .16, { fill: !q.C ? 'line' : q.R ? 'blue' : 'orange', c: null, r: 1 }); }); g.text(8, 4.75, `留下 ${last.c} / ${n}`, { bold: 1, fs: 16 }); g.text(8, 4.2, `其中下雨 ${last.a} 个`, { bold: 1, fs: 16, c: 'blue' }); g.text(8, 3.5, `估计 ${last.c ? n3(last.a / last.c) : '—'}`, { bold: 1, fs: 21, c: 'orange' }); g.text(5, .45, `灰：扔掉　蓝：投诉且下雨　橙：投诉没下雨${n > 400 ? '（只画前 400 个）' : ''}`, { fs: 13.5, c: 'mut' }); }
      },
      {
        sec: 'D 采样', title: '似然加权：不扔，给权重',
        q: '能不能让每个样本都有用？',
        body: R`<b>似然加权</b>（likelihood weighting）：<ul><li>证据变量<b>固定</b>成观察到的值，不掷骰子</li><li>其他变量按拓扑次序照常采样</li><li>每遇到一个证据变量，权重乘上 \(P(e\mid \mathrm{parents})\)</li></ul>\[w=\prod_{i}P(e_i\mid \mathrm{parents}(E_i)),\qquad \hat P(r\mid e)=\frac{\sum_{r\text{ 真}}w}{\sum w}\]每个样本都用上了。弱点：证据在<b>下游</b>时，上游的采样不知道证据，多数样本权重很小，少数几个说了算。`,
        bodyS: '导演规定：<b>剧本结尾必须有投诉</b>。前面随便演，但每一场戏要打个"可信分"：如果迟到了，结尾有投诉很自然，给 0.6 分；没迟到却硬加上投诉，很牵强，只给 0.1 分。最后不是数场次，而是<b>加分数</b>。<br>画面的表是前几场戏，右边一列就是分数。',
        one: '证据固定，权重 = 证据在其父结点下的概率之积。', next: '证据总在下游时，有没有能"往回看"的方法？',
        ex: { q: '查询 P(R | w, c)，证据 W=真、C=真。一次采样得到 R=真、B=假、L=真。权重是多少？', s: ['W 是证据：× P(w|r) = 0.9', 'C 是证据：× P(c|l) = 0.6', 'R、B、L 是采样得到的，不进权重'], a: 'w = 0.54' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'n', label: '样本数', min: 5, max: 2000, step: 5, val: 300 }],
        draw(g, s, t) { const n = s.n, i = Math.min(n - 1, 6, Math.floor(t / 1.2)), last = SMP.lw[n - 1]; smpNet(g, SMP.lw[i].m, { fix: 'C' }); g.text(3.4, 3.05, '证据：固定为真', { c: 'orange', bold: 1, fs: 13 }); conv(g, SMP.lw, n, 'green'); const T = [['样本', 'R', 'B', 'W', 'L', '权重 P(c|L)'], ...range(i + 1, j => { const q = SMP.lw[j]; return [j + 1, ...['R', 'B', 'W', 'L'].map(v => q.m[v] ? '真' : '假'), n3(q.w)]; }).slice(-4)]; g.table(.2, 2.75, T, { cw: [.8, .7, .7, .7, .7, 1.7], rh: .47, head: 1, fs: 14, hl: (a, b) => a && b === 5 ? (T[a][5] === '0.6' ? 'green' : null) : null }); g.text(7.9, 4.5, `权重总和 ${n3(last.ws)}`, { bold: 1, fs: 15.5 }); g.text(7.9, 3.9, `下雨的权重 ${n3(last.wr)}`, { bold: 1, fs: 15.5, c: 'blue' }); g.text(7.9, 3.1, `估计 ${n3(last.e)}`, { bold: 1, fs: 21, c: 'green' }); g.text(7.9, 2.3, `${n} 个样本全部有用`, { fs: 14, c: 'mut' }); }
      },
      {
        sec: 'D 采样', title: 'Gibbs 采样：在世界里随机走',
        q: '有没有能"往回看"的方法？',
        body: R`<b>Gibbs 采样</b>（马尔可夫链蒙特卡洛 MCMC 的一种）：<ol><li>证据固定，其余随便给个初值</li><li>选一个非证据变量 X，按 \(P(X\mid \mathrm{mb}(X))\) 重新掷，其他不动</li><li>每走一步都计数，频率就是估计</li></ol>重掷时看的是整条马尔可夫毯，<b>包括子结点</b>，所以下游的证据能影响上游。开头受初值影响，常丢掉一段（burn-in）。概率接近 0 或 1 时走得很慢。<br><b>方法对比</b>：拒绝最简单但浪费；加权不浪费但怕下游证据；Gibbs 会往回看，但样本前后相关。`,
        bodyS: '一间屋子，证据是"有投诉"，这件事不许动。其他摆设随便放一个样子，然后每次只挑<b>一件</b>，看看它周围的几件，决定要不要翻个面。翻来翻去，屋子的样子会在各种可能之间游走，<b>越合理的样子待得越久</b>。数一数"下雨"这块牌子朝上的时间占多少，就是答案。',
        one: '每次只重掷一个变量，条件是它的马尔可夫毯。', next: '世界会随时间变化，昨天的状态影响今天，网络该怎么画？',
        ex: { q: '当前 B=假、W=真、L=真、C=真。重掷 R，算 P(R=真 | 毯子)。', s: ['r：P(r)P(w|r)P(l|r,¬b) = 0.2×0.9×0.6 = 0.108', '¬r：0.8×0.1×0.1 = 0.008', '0.108 / 0.116'], a: '≈ 0.931。C 不在 R 的毯子里，用不上。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'n', label: '总步数', min: 40, max: 8000, step: 40, val: 2000 }],
        draw(g, s, t) { const i = Math.min(s.n - 1, Math.floor(t / 1.4)), q = SMP.gb[i], mb = { R: ['W', 'L', 'B'], B: ['L', 'R'], W: ['R'], L: ['R', 'B', 'C'] }[q.v]; smpNet(g, q.m, { fix: 'C', x: { edge: (a, b) => (a === q.v && mb.includes(b)) || (b === q.v && mb.includes(a)) || (mb.includes(a) && mb.includes(b)) ? { c: 'purple', w: 5 } : {} } }); const pp = { R: [1.5, 7], B: [4.3, 7], W: [.95, 5.3], L: [3.4, 5.3] }[q.v]; g.ellipse(pp[0], pp[1], 1.02, .56, 0, { c: 'red', w: 4 }); conv(g, SMP.gb, s.n, 'purple'); g.text(2.6, 2.9, `第 ${i + 1} 步：重掷 ${ZH[q.v]}`, { bold: 1, fs: 17, c: 'red' }); g.text(2.6, 2.3, `毯子：${mb.map(v => ZH[v] + '=' + (q.old[v] ? '真' : '假')).join('，')}`, { fs: 14.5, c: 'purple', bold: 1 }); g.text(2.6, 1.7, `P(${ZH[q.v]} | 毯子) = ${n3(q.p)}`, { bold: 1, fs: 16 }); g.text(2.6, 1.1, `掷出：${q.m[q.v] ? '真' : '假'}`, { bold: 1, fs: 16, c: q.m[q.v] ? 'green' : 'mut' }); g.text(8, 4.4, `${s.n} 步后估计`, { fs: 15, c: 'mut' }); g.text(8, 3.7, n3(SMP.gb[s.n - 1].e), { bold: 1, fs: 24, c: 'purple' }); g.text(8, 2.9, `误差 ${n3(Math.abs(SMP.gb[s.n - 1].e - TRUE))}`, { fs: 15, c: 'mut' }); }
      }
    ],
    quiz: [
      { q: '网络 A → C ← B，C → D，全是真假变量。需要几个独立参数？', o: ['4', '15', '8', '10'], a: 2, e: 'A 1、B 1、C 有两个父结点 4、D 2，共 8。完整联合分布要 15 个。' },
      { q: 'A → C ← B。下面哪种情况下 A 与 B <b>独立</b>？', o: ['C 未知，C 的后代也未知', 'C 已知', 'C 未知，但 C 的子结点已知', '任何情况都不独立'], a: 0, e: '对撞结构平时是堵的，知道 C 或它的后代就会打开。' },
      { q: 'X 的马尔可夫毯<b>不</b>包括？', o: ['X 的父结点', 'X 的子结点', 'X 的子结点的其他父结点', 'X 的父结点的父结点'], a: 3, e: '祖父结点的影响要经过父结点，父结点已知就挡住了。' },
      { q: '变量消元时，改变消去次序会影响什么？', o: ['最后算出来的后验概率值', '中间因子的大小，即计算量', '需要用到哪些条件概率表', '哪些变量被当作证据'], a: 1, e: '求和与相乘的次序不改变结果，但坏的次序会产生很大的中间因子。' },
      { q: '似然加权中，一个样本的权重等于？', o: ['样本里所有变量给定父结点的概率之积', '查询变量的先验概率', '各证据变量给定父结点的概率之积', '样本总数的倒数，每个样本相同'], a: 2, e: '非证据变量已经按各自的分布采样，不再进入权重。' },
      { q: 'P(证据)=0.01，想留下约 500 个样本，拒绝采样大约要生成多少个？', o: ['50 000', '500', '5 000', '100 000'], a: 0, e: '留下的比例约为 0.01，500 / 0.01 = 50 000。' }
    ],
    drills: [
      { q: '6 个真假变量：A、B 无父结点；C 的父结点 A、B；D 和 E 的父结点都是 C；F 的父结点 D、E。写出联合分布的分解式，数出参数。若 C 有 3 个取值呢？', en: R`6 Boolean variables: A and B have no parents; C has parents A and B; D and E both have parent C; F has parents D and E. Write the factorisation of the joint distribution and count the parameters. What if C has 3 values?`, s: ['P(A)P(B)P(C|A,B)P(D|C)P(E|C)P(F|D,E)', '1+1+4+2+2+4 = 14', 'C 三个取值：C 的表 4 行 × 2 个数 = 8；D、E 各 3 行'], a: '14 个（完整联合要 63 个）。C 有 3 个取值时：1+1+8+3+3+4 = 20 个。' },
      { q: '网络：A → C ← B，C → D，B → E。判断是否条件独立：(1) A ⟂ B　(2) A ⟂ B | D　(3) A ⟂ E　(4) A ⟂ E | C　(5) A ⟂ E | B, C　(6) A ⟂ D | C', en: R`Network: A → C ← B, C → D, B → E. Decide whether each conditional independence holds: (1) A ⟂ B　(2) A ⟂ B | D　(3) A ⟂ E　(4) A ⟂ E | C　(5) A ⟂ E | B, C　(6) A ⟂ D | C`, s: ['(1) 对撞点 C 未知 → 堵', '(2) D 是 C 的后代且已知 → 打开', '(3) A→C←B→E：C 未知 → 堵', '(4) C 已知打开，B 未知 → 通', '(5) C 打开，但 B 已知，叉被堵', '(6) 链的中间已知 → 堵'], a: '(1) 独立 (2) 不独立 (3) 独立 (4) 不独立 (5) 独立 (6) 独立' },
      { q: '链 A → B → C。P(a)=0.3；P(b|a)=0.8，P(b|¬a)=0.2；P(c|b)=0.7，P(c|¬b)=0.1。用变量消元求 P(a | c)。', en: R`Chain A → B → C. P(a)=0.3; P(b|a)=0.8, P(b|¬a)=0.2; P(c|b)=0.7, P(c|¬b)=0.1. Compute P(a | c) by variable elimination.`, s: ['消 B：f(a)=0.8×0.7+0.2×0.1=0.58；f(¬a)=0.2×0.7+0.8×0.1=0.22', '乘先验：0.3×0.58=0.174；0.7×0.22=0.154', '归一化：0.174 / 0.328'], a: '≈ 0.530' },
      { q: '本章网络，证据是有投诉。似然加权得到 5 个样本，(R, L) 依次为 (真,真)、(假,假)、(假,真)、(真,假)、(假,假)。估计 P(R | c)。', en: R`Use the network of this chapter, with the evidence that there is a complaint. Likelihood weighting yields 5 samples, with (R, L) in order (true,true), (false,false), (false,true), (true,false), (false,false). Estimate P(R | c).`, s: ['权重 = P(c|L)：0.6、0.1、0.6、0.1、0.1', 'R 真的权重：0.6+0.1 = 0.7', '总和：1.5'], a: '0.7 / 1.5 ≈ 0.467（真值 0.379，样本太少）。' }
    ],
    summary: [
      { t: '语义', d: '联合 = 各结点条件概率之积', f: R`\prod_i P(x_i\mid \mathrm{pa}(X_i))` },
      { t: '三种结构', d: '链、叉：已知则堵；对撞：已知则开' },
      { t: 'd-分离', d: '所有路都堵 → 条件独立' },
      { t: '马尔可夫毯', d: '父、子、子的其他父' },
      { t: '变量消元', d: '含 X 的因子相乘，对 X 求和', f: R`f(\cdot)=\sum_x\prod_j f_j` },
      { t: '采样', d: '拒绝：扔；加权：乘证据的似然；Gibbs：按毯子重掷' }
    ],
    read: [ { b: 'aima', s: '第 4 版第 13 章 13.1–13.4 节（第 3 版第 14 章）', t: '读网络语义、精确推断和采样' },
      { b: 'poole', s: '第 9 章', t: '免费网页版，读信念网络' } ]
  });
})();
