/* IN2406 第 3 章：有信息搜索与 A* */
(function () {
  const { clamp, seg, range } = LA, L = LIB_in2406, G = L.MAP, h = L.MAPH, C = L.cols;
  const RG = L.search(G, 'S', 'G', { alg: 'greedy', h }), RA = L.search(G, 'S', 'G', { alg: 'astar', h }), fv = n => n.g + n.h, gh = n => n.g + '+' + n.h + '=' + (n.g + n.h);
  const HS = {}; Object.keys(G.pos).forEach(n => { HS[n] = L.search(G, n, 'G', { alg: 'ucs' }).cost; });
  const M2 = L.MAP2, H2 = L.MAP2H, A2 = L.search(M2, 'S', 'G', { alg: 'astar', h: H2 }), G2 = L.search(M2, 'S', 'G', { alg: 'greedy', h: H2 });

  /* 方格地图：默认的墙会把贪心骗进死胡同 */
  const W = 16, H = 11, W0 = () => { const w = new Set(); for (let y = 1; y <= 8; y++) w.add('5,' + y); for (let y = 1; y <= 4; y++) w.add('7,' + y); for (let x = 9; x < 16; x++) w.add(x + ',6'); return w; }, S0 = [1, 5], T0 = [14, 5];
  const W1 = new Set(['7,3', '7,4', '7,5', '7,6', '7,7']), RC = L.gridSearch({ W, H, wall: W1, s: [3, 5], t: [12, 5], alg: 'astar' });

  /* 可采纳但不一致的小例子 */
  const X = { pos: { S: [0, 1], A: [2.5, 2.6], C: [5, 1], G: [8, 1] }, dir: true, E: [['S', 'A', 1], ['A', 'C', 1], ['S', 'C', 3], ['C', 'G', 3]] }, XH = { S: 2, A: 4, C: 1, G: 0 }, RX = L.search(X, 'S', 'G', { alg: 'astar', h: XH });

  /* 八数码 */
  const GO = '123456780', mv = s => { const z = s.indexOf('0'), x = z % 3, y = Math.floor(z / 3), o = []; [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(([a, b]) => { const p = x + a, q = y + b; if (p < 0 || q < 0 || p > 2 || q > 2) return; const c = [...s], j = q * 3 + p; [c[z], c[j]] = [c[j], c[z]]; o.push(c.join('')); }); return o; };
  const tile = s => [...s].map((c, i) => { if (c === '0') return 0; const j = GO.indexOf(c); return Math.abs(i % 3 - j % 3) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3)); }), h1 = s => tile(s).filter(x => x).length, h2 = s => LA.sum(tile(s));
  const pz = (s, hf) => { const B = [], g = { [s]: 0 }, cl = new Set(); let n = 0; const push = (x, q) => { const f = q + hf(x); (B[f] = B[f] || []).push(x); }; push(s, 0); for (let f = 0; f < 60; f++) while (B[f] && B[f].length) { const x = B[f].pop(); if (cl.has(x)) continue; if (x === GO) return [g[x], n]; cl.add(x); n++; mv(x).forEach(y => { if (!(y in g) || g[x] + 1 < g[y]) { g[y] = g[x] + 1; push(y, g[y]); } }); if (B[f - 1] && B[f - 1].length) f--; } return [null, n]; };
  let EXP = null; const experiment = () => { if (EXP) return EXP; const D = { [GO]: 0 }; let q = [GO]; const by = [[GO]]; for (let d = 1; d <= 12; d++) { const n = []; q.forEach(s => mv(s).forEach(x => { if (!(x in D)) { D[x] = d; n.push(x); } })); by.push(n); q = n; } const r = LA.rng(2); return EXP = [2, 4, 6, 8, 10, 12].map(d => { const P = range(8, () => r.pick(by[d])); return [d, ...[() => 0, h1, h2].map(hf => Math.round(LA.mean(P.map(s => pz(s, hf)[1]))))]; }); };
  const board = (g, x, y, u, s, o = {}) => { const d = tile(s); [...s].forEach((c, i) => { const X = x + (i % 3) * u, Y = y - (Math.floor(i / 3) + 1) * u; g.rect(X, Y, u * .95, u * .95, { fill: c === '0' ? 'line' : o.col && d[i] ? 'red' : 'panel', fa: c === '0' ? .5 : o.col && d[i] ? .18 : 1, c: o.col && d[i] ? 'red' : 'line', w: 2, r: 6 }); if (c !== '0') { g.text(X + u * .47, Y + u * .47, c, { bold: 1, fs: o.fs || 22, bg: false, dy: o.d ? -5 : 0 }); if (o.d) g.text(X + u * .47, Y + u * .47, '差 ' + d[i], { fs: 12, bg: false, c: d[i] ? 'red' : 'mut', dy: 17 }); } }); };
  const START = '413726580';
  const cell = (g, u, x, y, c, a = .6) => g.rect(x * u, y * u, u, u, { fill: c, fa: a, c: 'line', w: .8, r: 0 });

  RCI.chapter(3, {
    title: '有信息搜索与 A*', en: 'Informed Search and A*',
    intro: { need: '第 2 章：frontier、图搜索、一致代价搜索（按 g 取）。', goals: ['解释启发函数 h(n) 是什么，并为地图和拼图问题写出 h', '用表格手算贪心最佳优先搜索和 A* 的全过程', '检查一个 h 是否可采纳、是否一致', '讲清 A* 为什么最优，以及条件不满足时会错在哪', '用放松问题设计启发函数，并比较两个 h 的好坏'] },
    steps: [
      {
        sec: 'A 方向感', title: '启发函数：估一估还剩多远',
        why: ['UCS 只看"已经走了多少"，会朝着背离目标的方向也扩展一大片。', '给每个状态一个"还剩多少"的估计，就能先试有希望的方向。', '日常：在陌生城市看着电视塔走，大方向不会错｜工业现场：导航软件用直线距离估剩余路程'],
        q: '如果有人能估一估"还剩多远"，搜索能省多少事？',
        body: R`<b>启发函数</b>（heuristic function）\(h(n)\)：估计从结点 n 的状态走到目标的<b>最小</b>代价。要求 \(h(\text{目标})=0\)，\(h\ge0\)。<br>地图问题常用<b>直线距离</b>：路再直也直不过直线。这里 h 是"按最高速度走直线至少要的秒数"。<br>真正的最小剩余代价记作 \(h^*(n)\)。通常不知道 \(h^*\)，知道了就不用搜索了。画面里用 UCS 从每个站算出来，和 h 摆在一起对照。`,
        bodyS: '你在城里迷了路，抬头能看见电视塔。塔有多远，用眼睛估一个数，这就是<b>启发函数</b>。真正走过去要绕楼、等红灯，肯定比眼睛估的远。<br>画面里每个站有两根柱子：<b>紫色</b>是眼睛估的，<b>灰色</b>是真正走过去要的秒数。紫柱都不比灰柱高，这一点后面会非常重要。',
        one: 'h(n) 估计"从这里到目标还要多少"，算起来要便宜。', next: '有了这个估计，最直接的用法是什么？',
        mis: 'h(n) 是"从起点走过来的代价"——那是 g(n)。g 是已经花掉的，h 是估计还要花的。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        draw(g, s, t) {
          const p = g.panel(0, 0, 1, .56, { title: '虚线：直线距离', x: [-.8, 8.8], y: [-1.1, 4.7], free: false }), K = Object.keys(G.pos), i = Math.floor(t * .9) % 7, n = 'SABCDEF'[i]; L.graph(p, G, { r: 18, node: q => q === n ? C.cur : q === 'G' ? C.path : { sub: '' } }); p.line(...G.pos[n], ...G.pos.G, { c: 'purple', w: 4, dash: true });
          const q = g.panel(0, .575, 1, 1, { title: '估计 h（紫）与真正的最小剩余代价 h*（灰）', x: [0, 8], y: [-.18, 1.12] }), k = seg(t, 0, 1.2); q.line(0, 0, 8, 0, { c: 'mut', w: 1.5 }); K.forEach((a, j) => { const on = a === n; q.rect(j + .18, 0, .3, h[a] / 20 * k, { fill: 'purple', c: null, r: 3, a: on ? 1 : .6 }); q.rect(j + .52, 0, .3, HS[a] / 20 * k, { fill: 'gray', c: null, r: 3, a: on ? 1 : .6 }); q.text(j + .33, h[a] / 20 * k, String(h[a]), { bold: 1, c: 'purple', dy: -10, fs: 13 }); q.text(j + .67, HS[a] / 20 * k, String(HS[a]), { bold: 1, c: 'mut', dy: -10, fs: 13 }); q.text(j + .5, 0, a, { bold: 1, dy: 13, c: on ? 'orange' : 'ink' }); });
        }
      },
      {
        sec: 'A 方向感', title: '贪心最佳优先：只看还剩多少',
        g: { q: '贪心搜索每次都去"看起来离目标最近"的站。它找到的路一定最便宜吗？', o: ['一定，每步都选了最好的', '不一定，它不看已花的代价', '只要 h 估得准就一定最便宜'], a: 1, why: '从 S 直接去 D 看着最近（h=5），但这条边要 10 秒；经 B 到 D 只要 9 秒。贪心不看花掉的，得到 19，最优是 18。' },
        q: '最直接的用法是什么？',
        body: R`<b>贪心最佳优先搜索</b>（greedy best-first search）：总是取出 <b>h(n) 最小</b>的结点，也就是 \(f(n)=h(n)\)。<br>• 常常很快，扩展的结点少<br>• <b>不最优</b>：不管 g<br>• 图搜索在有限状态空间里<b>完备</b>；树搜索可能在两个状态间来回打转<br>• 最坏时间、空间都是 \(O(b^m)\)，好的 h 能大幅减少<br>画面里只扩展 S、D、F 就到了 G，代价 19，比最优的 18 差一点。`,
        bodyS: '登山时只认"哪边离山顶近就往哪边迈"。多数时候很快，但它<b>从不回头算账</b>：眼前这条近路收费 10 块，旁边绕一个弯只要 9 块，它看都不看。<br>右上的清单按"还剩多少"排队，最小的先走。留意它一步都没有去 B，所以永远不知道自己多花了 1 秒。',
        one: '贪心只看 h，跑得快，但不保证最便宜。', next: '把"已经花的"和"还要花的"加在一起看，会怎样？',
        ex: { q: '用贪心最佳优先搜索从 S 到 G，写出每步的 frontier（括号里是 h）。', s: ['h：S 11，A 9，B 8，C 6，D 5，E 5，F 3，G 0。每次取 h 最小的。', L.trTable(RG, { val: n => n.h })], a: '路径 S–D–F–G，代价 10 + 4 + 5 = 19（最优是 18）。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()], draw(g, s, t) { L.drawSearch(g, RG, s.locked ? 1 : L.k(s, t, RG.tr.length, 1.4), { val: n => n.h, vn: 'h=', h, qt: 'frontier：按 h 从小到大排' }); }
      },
      {
        sec: 'B A*', title: 'A*：已花的加上估计还要花的',
        why: ['UCS 只看过去，贪心只看将来，各漏了一半。', '两者相加，就是"经过这里走到目标，全程大约要多少"。', '日常：买机票看"票价 + 去机场的车费"｜工业现场：移动机器人的全局路径规划，最常见的就是 A* 和它的变体'],
        q: '把两边加在一起看，会怎样？',
        body: R`<b>A* 搜索</b>（读作 A-star）按 \[f(n)=g(n)+h(n)\]从小到大取结点：<ul><li>\(g(n)\)：从起点到 n 已经花的</li><li>\(h(n)\)：从 n 到目标估计还要花的</li><li>\(f(n)\)：经过 n 的整条路的估计总代价</li></ul>其余规则和 UCS 完全一样：更便宜就更新，<b>取出目标时才停</b>。\(h\equiv0\) 时 A* 就是 UCS。<br>对照 UCS：同样得 18，UCS 扩展了 7 个，A* 只扩展 5 个，A 和 C 始终没有被扩展。`,
        bodyS: '打车回家，司机报价要看两样：<b>表上已经跳的</b>，加上<b>估计剩下的</b>。只看表上的数，会觉得"刚起步最便宜"；只看剩下的，会不管前面绕了多贵。加起来，才是这趟车的总价。<br>画面里每个结点旁写着"已花 + 还要 = 全程"。A 的全程估计是 20，一直排在后面，等到 G 以 18 出队，A 就再也不用看了。',
        one: R`A* 按 \(f=g+h\) 取，取出目标才停。`, next: '在真正的地图上，三种算法差多少？',
        ex: { q: '用 A* 从 S 到 G，写出每步的 frontier，括号里写 g+h=f。', s: ['每个新结点先算 g，再查 h，相加得 f。', L.trTable(RA, { val: gh }), '第 2 步：D 的 g 从 10 降到 4+5 = 9，f 从 15 变成 14。第 5 步：G 的 g 从 21 降到 13+5 = 18。', '第 4 步时 G(21) 已在 frontier 里，但 F(16) 更小，不能停。'], a: '最优路径 S–B–D–F–G，代价 18。扩展顺序 S、B、D、E、F，然后取出 G。' },
        mis: '扩展到目标的邻居、把目标放进 frontier 就可以停——和 UCS 一样，要等目标被取出。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()], draw(g, s, t) { L.drawSearch(g, RA, L.k(s, t, RA.tr.length, 1.5), { val: gh, h, qt: 'frontier：按 f = g + h 从小到大排' }); }
      },
      {
        sec: 'B A*', title: '同一张地图，三种走法',
        q: '在真正的地图上，三种算法差多少？',
        body: R`方格地图，每步可以上下左右走一格，代价 1。这里的 h 用<b>曼哈顿距离</b>（Manhattan distance）：\[h=|x-x_G|+|y-y_G|\]横着差几格加竖着差几格，不允许斜走时它不会高估。<br>切换算法，看颜色铺开的次序（浅 → 深）：UCS 往四面八方铺；贪心直冲目标，撞进死胡同后绕了远路；A* 只在有希望的方向上铺，并且路最短。<b>点格子可以加墙或拆墙。</b>`,
        bodyS: '三个人找出口：<br>• <b>稳当的人</b>（UCS）：四面八方均匀地找，一定最短，但几乎把整层楼走遍。<br>• <b>心急的人</b>（贪心）：看准方向就冲，撞进口袋形的死胡同，出来时已经绕了远路。<br>• <b>会算账的人</b>（A*）：也朝目标走，但发现"已经走得太多"就换条路。<br>点画面里的格子砌几堵墙，看谁会上当。',
        one: 'UCS 稳但慢，贪心快但会绕，A* 又短又省。', next: 'A* 总能给出最短的路吗？要满足什么条件？',
        scene: '2d', view: { x: [-.2, 16.2], y: [-1.6, 11.6] }, drag: '点格子：砌墙 / 拆墙', knobs: [{ type: 'chips', k: 'm', label: '算法', opts: [['ucs', 'UCS'], ['greedy', '贪心'], ['astar', 'A*']], val: 'astar', on: (v, s) => { s.t0 = s.t; } }, { type: 'button', label: '恢复默认的墙', on(s) { s.w = W0(); s.R = null; s.t0 = s.t; } }],
        init(s) { s.w = W0(); s.t0 = 0; },
        tap(g, s, [x, y]) { const a = Math.floor(x), b = Math.floor(y), k = a + ',' + b; if (a < 0 || b < 0 || a >= W || b >= H || k === S0.join() || k === T0.join()) return; s.w.has(k) ? s.w.delete(k) : s.w.add(k); s.R = null; s.t0 = s.t; },
        draw(g, s, t) {
          if (!s.R) s.R = {}; const R = s.R[s.m] || (s.R[s.m] = L.gridSearch({ W, H, wall: s.w, s: S0, t: T0, alg: s.m })), n = Math.min(R.ord.length, Math.floor((t - s.t0) * 38)), done = n >= R.ord.length;
          for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cell(g, 1, x, y, s.w.has(x + ',' + y) ? 'ink' : 'panel', s.w.has(x + ',' + y) ? .75 : 1); R.ord.slice(0, n).forEach((o, i) => cell(g, 1, o.i % W, Math.floor(o.i / W), 'blue', .18 + .5 * i / R.ord.length));
          if (done && R.path) g.path(R.path.map(p => [p[0] + .5, p[1] + .5]), { c: 'green', w: 6 }); g.dot(S0[0] + .5, S0[1] + .5, { r: 13, c: 'orange' }); g.text(S0[0] + .5, S0[1] + .5, 'S', { bold: 1, bg: false, c: 'white' }); g.dot(T0[0] + .5, T0[1] + .5, { r: 13, c: 'green' }); g.text(T0[0] + .5, T0[1] + .5, 'G', { bold: 1, bg: false, c: 'white' });
          L.note(g, 8, -.9, `${{ ucs: 'UCS', greedy: '贪心', astar: 'A*' }[s.m]}：扩展 ${n} 格${done ? R.path ? `，路长 ${R.cost}` : '，没有路' : ''}`, { fs: 16, c: 'purple' });
        },
        info: s => { const f = a => L.gridSearch({ W, H, wall: s.w, s: S0, t: T0, alg: a }); s.R = s.R || {}; const r = ['ucs', 'greedy', 'astar'].map(a => s.R[a] || (s.R[a] = f(a))); return '<table><tr><th></th><th>UCS</th><th>贪心</th><th>A*</th></tr><tr><td>扩展格数</td>' + r.map(x => `<td>${x.ord.length}</td>`).join('') + '</tr><tr><td>路长</td>' + r.map(x => `<td>${x.path ? x.cost : '—'}</td>`).join('') + '</tr></table>'; }
      },
      {
        sec: 'C 为何最优', title: '可采纳：h 能不能估高',
        g: { q: '把地图上所有的 h 都乘以 3，再跑 A*。会发生什么？', o: ['扩展得更少，路径仍然是 18', '改走代价为 19 的次优路', '一直展开下去，找不到目标'], a: 1, why: '放大后 h(B)=24，而从 B 出发的真实剩余只有 14。A* 被吓住了，不敢去 B，于是走了 S–D–F–G。估高会把好路吓跑。' },
        q: 'A* 总能给出最短的路吗？',
        body: R`<b>可采纳</b>（admissible）：对所有 n，\[0\le h(n)\le h^*(n)\]从不高估，也就是永远<b>乐观</b>。<br>可采纳时，<b>树搜索</b>的 A* 最优。<br>把 h 统一乘以 w，看表里哪些格子超过 \(h^*\)（红色）。w=2 时已经不可采纳，但碰巧仍得 18；w=3 时出错。结论要会说准：<b>可采纳 ⇒ 保证最优；不可采纳 ⇒ 没有保证，不等于一定错</b>。`,
        bodyS: '装修前问师傅报价。师傅<b>报低了</b>，你会真的去谈一谈，谈完才知道实价，不会错过便宜的。师傅<b>报高了</b>，你扭头就走，哪怕他其实最便宜。<br>A* 也是这样：估低只是多跑几趟腿，估高会<b>错过真正的好路</b>。拖动倍数，紫柱一旦高过灰柱就变红，再看下面的结果什么时候从 18 变成 19。',
        one: '从不高估的 h 叫可采纳；高估会吓跑好路。', next: '图搜索会跳过已扩展的状态，只有可采纳够不够？',
        ex: { q: 'h*(A)=13，h*(B)=14，h*(D)=9。下面哪组 h 可采纳？甲：(9, 8, 5)；乙：(13, 14, 9)；丙：(10, 15, 4)。', s: ['甲：9≤13，8≤14，5≤9，全部满足', '乙：恰好相等，也满足。这是最理想的 h', '丙：15 > 14，B 被高估'], a: '甲、乙可采纳，丙不可采纳。只要有一处高估就不算。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'w', label: 'h 的倍数 w', min: 0, max: 4, step: .5, val: 1 }],
        draw(g, s, t) {
          const w = s.locked ? 1 : s.w, hw = {}; Object.keys(h).forEach(n => { hw[n] = h[n] * w; }); const K = Object.keys(h).filter(n => n !== 'G'), R = L.search(G, 'S', 'G', { alg: 'astar', h: hw }); const p = g.panel(0, 0, 1, .5, { title: 'A* 找到的路', x: [-.8, 8.8], y: [-1.1, 4.7], free: false }); L.graph(p, G, { r: 17, path: s.locked ? [] : R.path, node: n => s.locked ? {} : R.path.includes(n) ? C.path : R.order.includes(n) ? C.done : {} });
          const q = g.panel(0, .515, 1, .88, { title: `w·h（紫 / 红）与 h*（灰）`, x: [0, 7], y: [-.2, 1.15] }); q.line(0, 0, 7, 0, { c: 'mut', w: 1.5 }); K.forEach((a, j) => { const v = hw[a], bad = v > HS[a] + 1e-9, u = 45; q.rect(j + .16, 0, .32, v / u, { fill: bad ? 'red' : 'purple', c: null, r: 3 }); q.rect(j + .52, 0, .32, HS[a] / u, { fill: 'gray', c: null, r: 3, a: .7 }); q.text(j + .32, v / u, L.n(v, 1), { bold: 1, c: bad ? 'red' : 'purple', dy: -10, fs: 13 }); q.text(j + .68, HS[a] / u, String(HS[a]), { bold: 1, c: 'mut', dy: -10, fs: 13 }); q.text(j + .5, 0, a, { bold: 1, dy: 12 }); });
          const ok = K.every(a => hw[a] <= HS[a] + 1e-9); L.note(g, 5, g.narrow ? .15 : .4, s.locked ? '原来的 h' : `${ok ? '可采纳' : '不可采纳（有高估）'}　→　代价 ${R.cost}，扩展 ${R.order.length - 1} 个`, { fs: 16, c: R.cost > 18 ? 'red' : ok ? 'green' : 'gold' });
        }
      },
      {
        sec: 'C 为何最优', title: '一致：每走一步，估计不能掉太多',
        q: '只有可采纳够不够？',
        body: R`<b>一致</b>（consistent，也叫单调）：对每条边 \(n\to n'\)，代价 c，\[h(n)\le c+h(n')\]这就是<b>三角不等式</b>：直接估的剩余，不超过"先走一步再估"。<br>三个结论要记住：<ul><li>一致 ⇒ 可采纳（反过来不成立）</li><li>一致 ⇒ 沿任何路径 f <b>不下降</b></li><li>一致 ⇒ <b>图搜索</b>的 A* 最优，一个状态被取出时 g 已经是最小的</li></ul>无向边要两个方向都检查，合起来就是 \(|h(n)-h(n')|\le c\)。`,
        bodyS: '你说"离家还有 9 公里"，走了 4 公里之后，应该至少还说"有 5 公里"。如果突然改口"只剩 2 公里"，前后就对不上了：<b>走 4 公里，剩余最多少 4 公里</b>。<br>画面逐条检查每条路：两头估计的差，不能超过这条路的长度。全部打勾，说明这套估计<b>自己跟自己不打架</b>。',
        one: R`一致：\(|h(n)-h(n')|\le c\)，f 沿路不下降。`, next: '可采纳却不一致，图搜索真的会出错吗？',
        hard: R`<b>f 不下降</b>：设 \(n'\) 是 n 的后继，\[f(n')=g(n)+c+h(n')\ge g(n)+h(n)=f(n)\]<b>一致 ⇒ 可采纳</b>：对离目标的边数做归纳。目标处 \(h=0=h^*\)。若 \(n'\) 是最优路上的下一个，且 \(h(n')\le h^*(n')\)，则\[h(n)\le c+h(n')\le c+h^*(n')=h^*(n)\]`,
        ex: { q: '地图的 h 是 A 9、C 6、D 5、F 3。检查边 A–C(4)、A–D(4)、C–F(4)、D–F(4)。', s: ['A–C：|9 − 6| = 3 ≤ 4 ✓', 'A–D：|9 − 5| = 4 ≤ 4 ✓（相等也行）', 'C–F：|6 − 3| = 3 ≤ 4 ✓', 'D–F：|5 − 3| = 2 ≤ 4 ✓'], a: '四条都满足。考试里要把每条边都查一遍才能说"一致"。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav('逐条检查')],
        draw(g, s, t) {
          const k = L.k(s, t, G.E.length + 1, .7), e = G.E[Math.min(k, G.E.length - 1)], p = g.panel(0, 0, 1, .55, { title: 'h 写在站的下方，边上是代价', x: [-.8, 8.8], y: [-1.4, 4.7], free: false }); L.graph(p, G, { r: 18, node: n => ({ sub: 'h=' + h[n], ...(k < G.E.length && (n === e[0] || n === e[1]) ? C.cur : {}) }), edge: (a, b) => { const i = G.E.findIndex(q => q[0] === a && q[1] === b); return i === k ? { c: 'orange', w: 6 } : i < k ? { c: 'green', w: 3.5 } : {}; } });
          const rows = G.E.map(([a, b, c]) => [a + '–' + b, `|${h[a]}−${h[b]}|=${Math.abs(h[a] - h[b])}`, '≤ ' + c, Math.abs(h[a] - h[b]) <= c ? '✓' : '✗']), T = [['边', '差', '代价', ''], ...rows.map((r, i) => i <= k ? r : [r[0], '', '', ''])]; g.table(.2, 3.45, T.slice(0, 7), { cw: [1.1, 1.7, 1, .7], rh: .46, head: 1, fs: 13.5, hl: (i, j) => i && i - 1 === k ? 'yellow' : i && i - 1 < k && j === 3 ? 'green' : null }); g.table(5.2, 3.45, [T[0], ...T.slice(7)], { cw: [1.1, 1.7, 1, .7], rh: .46, head: 1, fs: 13.5, hl: (i, j) => i && i + 5 === k ? 'yellow' : i && i + 5 < k && j === 3 ? 'green' : null });
          if (k >= G.E.length) L.note(g, 7.4, .4, '11 条边全部满足：h 是一致的', { c: 'green', fs: 15 });
        }
      },
      {
        sec: 'C 为何最优', title: '可采纳但不一致，行不行',
        g: { q: '画面里的 h 每个都不超过真实剩余（可采纳），但边 A→C 不满足一致性。图搜索的 A*（已扩展的不再打开）会得到什么？', o: ['代价为 5 的最优路', '代价为 6 的次优路', 'C 已关闭，返回无解'], a: 1, why: 'A 的 f = 1+4 = 5 偏大，C 的 f = 3+1 = 4，于是先扩展了 C，那时它的 g 是 3。等到扩展 A，发现到 C 只要 2，可 C 已经关闭，好路被丢掉。' },
        q: '图搜索真的会出错吗？',
        body: R`逐个核对（有向边）：真实剩余 \(h^*\)：S 5，A 4，C 3。给定 \(h\)：S 2，A 4，C 1，全部 ≤ \(h^*\)，<b>可采纳</b>。<br>但边 A→C：\(h(A)=4>c+h(C)=1+1=2\)，<b>不一致</b>。f 沿路从 5 掉到 3，下降了。<br>结果：C 以 g=3 被扩展并关闭，之后更便宜的 g=2 被丢弃，得到 6 而不是 5。<br><b>补救</b>：发现更小的 g 时，把已关闭的状态重新放回 frontier；或者改用一致的 h。`,
        bodyS: 'A 站的牌子写"还剩 4 公里"，听着挺远，大家就先去了牌子上写"还剩 1 公里"的 C 站，并且在本子上把 C 划掉："处理完了"。<br>后来有人走 A 这条路到了 C，发现其实更近，可是 C 已经被划掉，<b>本子不许改</b>，好路就这样丢了。毛病出在两块牌子互相打架：从 A 走 1 公里到 C，剩余却从 4 掉到 1。',
        one: '图搜索的 A* 要求一致；只有可采纳，关闭的状态可能不是最优的。', next: '条件都满足时，怎么证明 A* 一定最优？',
        mis: '可采纳就够了——对树搜索够；图搜索不重新打开已扩展状态时，需要一致。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()], draw(g, s, t) { L.drawSearch(g, RX, s.locked ? 1 : L.k(s, t, RX.tr.length, 1.5), { G: X, mx: [-.8, 8.8], my: [-1, 3.9], h: XH, val: gh, mt: '有向图：S→A→C→G 只要 5', qt: 'frontier：按 f 排' }); }
      },
      {
        sec: 'C 为何最优', title: '最优性：一层一层的等高线',
        q: '怎么证明 A* 一定最优？',
        body: R`h 一致时 f 沿路不下降，A* 取出的 f 也就一个比一个大（或相等），像<b>等高线</b>一样往外推。记最优代价为 \(C^*\)：<ul><li>所有 \(f(n)<C^*\)、且能一路走到的结点，<b>一定</b>会被扩展</li><li>\(f(n)=C^*\) 的，扩展其中一部分</li><li>\(f(n)>C^*\) 的，<b>一个也不扩展</b></li></ul>所以给定同一个一致的 h，没有别的最优算法能保证比 A* 扩展得更少（平局除外），这叫<b>最优效率</b>（optimally efficient）。但它要存所有生成的结点，<b>内存</b>常常先用完。`,
        bodyS: '往碗里慢慢加水，水面从最低处一圈一圈涨。每一圈代表"全程估计要这么多"。水先漫过全程估计最小的地方，<b>第一次碰到目标时的水位，就是最短路长</b>。比这个水位高的地方，一滴水都没沾到。<br>画面下方的折线是每次取出的 f，只会走平或上台阶，从来不往下掉。上方格子的颜色和下面的台阶对应：同一种颜色就是同一个 f。',
        one: R`f 从小到大推进，先碰到的目标就是最优；\(f>C^*\) 的从不扩展。`, next: '这么依赖 h，那好的 h 从哪来？',
        hard: R`<b>反证（树搜索，h 可采纳）</b>：设 A* 取出了一个代价 \(C>C^*\) 的目标。最优路上总有一个结点 n 还在 frontier 里，而且它是沿最优路到达的，\(g(n)=g^*(n)\)。于是\[f(n)=g^*(n)+h(n)\le g^*(n)+h^*(n)=C^*\]而那个目标的 \(f=C+0=C>C^*\ge f(n)\)，A* 应当先取 n，矛盾。<br><b>图搜索（h 一致）</b>：f 不下降，所以任一状态第一次被取出时，走的已是最便宜的路，关闭它不会丢掉好路。`,
        note: '这里的地图每步代价都是 1，f 一次跳 2：曼哈顿距离每步要么减 1 要么加 1。',
        scene: '2d', view: { x: [0, 16], y: [-4.2, 11.2] }, knobs: [L.nav('扩展')],
        draw(g, s, t) {
          const n = RC.ord.length, k = L.k(s, t, n, .18), cs = ['sky', 'blue', 'purple', 'red'], lv = [...new Set(RC.ord.map(o => o.f))].sort((a, b) => a - b); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cell(g, 1, x, y, W1.has(x + ',' + y) ? 'ink' : 'panel', W1.has(x + ',' + y) ? .75 : 1); RC.ord.slice(0, k + 1).forEach(o => { const x = o.i % W, y = Math.floor(o.i / W); cell(g, 1, x, y, cs[lv.indexOf(o.f)], .45); if (o.h && o.g) g.text(x + .5, y + .5, String(o.f), { fs: 12.5, bold: 1, bg: false }); });
          if (k === n - 1) g.path(RC.path.map(p => [p[0] + .5, p[1] + .5]), { c: 'green', w: 5, a: .8 }); [[3.5, 5.5, 'S', 'orange'], [12.5, 5.5, 'G', 'green']].forEach(([x, y, l, c]) => { g.dot(x, y, { r: 12, c }); g.text(x, y, l, { c: 'white', bold: 1, bg: false }); });
          const x0 = 1.6, X = i => x0 + i * 13.6 / n, Y = f => -3.6 + (f - 8) * .4; g.line(x0, -3.6, 15.6, -3.6, { c: 'mut', w: 1.5 }); lv.forEach((f, i) => g.text(x0, Y(f), 'f=' + f, { align: 'right', dx: -6, fs: 12.5, c: cs[i], bold: 1 })); const P = []; RC.ord.slice(0, k + 1).forEach((o, i) => { P.push([X(i), Y(o.f)], [X(i + 1), Y(o.f)]); }); g.path(P, { c: 'purple', w: 4 }); g.line(x0, Y(RC.cost), 15.6, Y(RC.cost), { c: 'green', dash: true }); g.text(15.6, Y(RC.cost), 'C* = ' + RC.cost, { c: 'green', bold: 1, align: 'right', dy: -11 }); g.text(8.4, -3.6, '第几个被取出 →', { fs: 12.5, c: 'mut', dy: 13 });
        }
      },
      {
        sec: 'D 设计 h', title: '好的 h 从哪来：把规则放松',
        q: '好的 h 从哪来？',
        body: R`<b>放松问题</b>（relaxed problem）：去掉一些限制。限制少了，原来的解仍然能用，最优代价只会更小，所以<b>放松问题的最优代价就是可采纳且一致的 h</b>。<br>滑块拼图（八数码）：块只能滑进相邻的空格。<ul><li>允许直接拿起来放到任何地方 → \(h_1\) = <b>放错位置的块数</b></li><li>允许滑到相邻格、不管有没有被占 → \(h_2\) = 各块<b>曼哈顿距离之和</b></li></ul>空格不算块。点空格旁边的块试着滑动，看 h 怎么变。`,
        bodyS: '想估计"收拾完房间至少要多久"，先假装<b>规则更宽松</b>：假如东西能隔空搬回原位，每件一下就好，那么有几件放错就至少要几下。再现实一点：东西只能一格一格挪，但可以互相穿过去，那就把每件要挪的格数加起来。<br>真实情况更难，所以这两个数都<b>不会估高</b>。红色的块是放错的，下面写着它离家几格。',
        one: '放松规则后的最优代价，就是一个可采纳的 h。', next: '有两个都可采纳的 h，用哪一个？',
        ex: { q: '状态（按行）4 1 3 / 7 2 6 / 5 8 空，目标 1 2 3 / 4 5 6 / 7 8 空。求 h₁ 和 h₂。', s: ['逐块看差几格：1 差 1，2 差 1，3 在位，4 差 1', '5 从左下角到中间：横 1 + 竖 1 = 2', '6 在位，7 差 1，8 在位', 'h₁ = 放错的块数：1、2、4、5、7，共 5 个', 'h₂ = 1 + 1 + 1 + 2 + 1'], a: 'h₁ = 5，h₂ = 6。真正的最少步数是 8，两者都没有高估。' },
        mis: '算 h 时把空格也算进去——空格不是块。算进去，离目标 1 步时会数出 2，就高估了。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点空格旁边的块，让它滑过去', knobs: [{ type: 'button', label: '回到例题的状态', on(s) { s.b = START; s.n = 0; } }],
        init(s) { s.b = START; s.n = 0; },
        tap(g, s, [x, y]) { const i = Math.floor((x - .4) / 1.6), j = Math.floor((6.7 - y) / 1.6); if (i < 0 || j < 0 || i > 2 || j > 2) return; const k = j * 3 + i, z = s.b.indexOf('0'), c = [...s.b]; if (Math.abs(i - z % 3) + Math.abs(j - Math.floor(z / 3)) !== 1) return; [c[k], c[z]] = [c[z], c[k]]; s.b = c.join(''); s.n++; },
        draw(g, s) { g.text(2.8, 7.2, '现在', { bold: 1, fs: 16 }); board(g, .4, 6.7, 1.6, s.b, { col: 1, d: 1, fs: 25 }); g.text(7.75, 7.2, '目标', { bold: 1, fs: 16, c: 'green' }); board(g, 6.3, 6.7, .97, GO, { fs: 18 }); const a = h1(s.b), b = h2(s.b); g.table(5.9, 3.2, [['', '值'], ['h₁ 放错的块数', a], ['h₂ 距离之和', b], ['你已经滑了', s.n + ' 步']], { cw: [2.3, 1.3], rh: .52, head: 1, fs: 14.5, hl: (i, j) => j && i === 1 ? 'blue' : j && i === 2 ? 'purple' : null }); L.note(g, 5, .55, s.b === GO ? '完成！两个 h 都是 0' : `h₁ = ${a} ≤ h₂ = ${b} ≤ 真正的最少步数`, { c: s.b === GO ? 'green' : 'purple', fs: 15 }); }
      },
      {
        sec: 'D 设计 h', title: '两个启发函数，谁更好',
        g: { q: 'h₁ 和 h₂ 都可采纳，而且处处 h₂ ≥ h₁。A* 用哪个扩展的结点更少？', o: ['h₁，它的估计更小更保险', 'h₂，它更接近真实代价', '一样多，因为两个都可采纳'], a: 1, why: R`A* 会扩展所有 \(f=g+h<C^*\) 的结点。h 越大，满足这个条件的越少，所以 h₂ 不会更差。` },
        q: '用哪一个？',
        body: R`<b>支配</b>（dominance）：若对所有 n 有 \(h_2(n)\ge h_1(n)\)，且都可采纳，就说 \(h_2\) 支配 \(h_1\)，A* 用 \(h_2\) 扩展得不会更多（平局除外）。<br>几个可采纳的 h 谁也不支配谁时，取<b>最大值</b>：\[h(n)=\max\{h_1(n),\dots,h_k(n)\}\]仍然可采纳，而且支配每一个。<b>不能相加</b>：和可能高估。<br>画面是实跑结果：每种最短步数取 8 个随机拼图，算平均扩展数。也要权衡：h 算得太慢，省下的扩展就白省了。`,
        bodyS: '三位向导都保证"不会夸大路程"。第一位永远说"还剩 0 公里"，话是没错，一点用也没有。第二位说"至少 3 公里"，第三位说"至少 7 公里"。都没夸大，当然<b>听说得最大的那位</b>，他知道得最多。<br>柱子是三位向导带路时各走过多少个路口。拼图越难，差距拉得越开。',
        one: '可采纳的 h 越大越好；拿不准就取最大值。', next: '搜索时我们把状态当成一个整体。如果打开看看里面的零件，能不能更聪明？',
        ex: { q: '某结点 h₁ = 4，h₂ = 7，h₃ = 5，都可采纳，真实剩余 h* = 9。max 和相加各是多少？能用吗？', s: ['max{4, 7, 5} = 7 ≤ 9，可采纳', '4 + 7 + 5 = 16 > 9，高估'], a: '用 max = 7。相加得 16，不可采纳。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        draw(g, s, t) {
          const E = experiment(), k = seg(t, 0, 1.5), N = ['h = 0（UCS）', 'h₁ 放错块数', 'h₂ 距离之和'], cs = ['gray', 'blue', 'purple']; if (s.locked) { board(g, 3, 6.2, 1.3, START, { col: 1, d: 1, fs: 22 }); g.text(5, 6.9, `h₁ = ${h1(START)}，h₂ = ${h2(START)}`, { bold: 1, fs: 18 }); return; }
          const p = g.panel(0, 0, 1, .56, { title: '平均扩展的结点数（柱高按 10 的几次方）', x: [0, 6], y: [-.12, 1.2] }), m = Math.log10(1 + Math.max(...E.map(r => r[1]))); p.line(0, 0, 6, 0, { c: 'mut' }); E.forEach((r, i) => { [1, 2, 3].forEach(j => { const v = Math.log10(1 + r[j]) / m * k; p.rect(i + .14 + (j - 1) * .25, 0, .22, v, { fill: cs[j - 1], c: null, r: 3 }); }); p.text(i + .5, 0, r[0] + ' 步', { dy: 13, fs: 13, bold: 1 }); }); N.forEach((n, i) => { p.rect(.1, 1.08 - i * .13, .1, .07, { fill: cs[i], c: null, r: 2 }); p.text(.27, 1.115 - i * .13, n, { align: 'left', fs: 12.5, c: cs[i], bold: 1, bg: false }); });
          g.table(.6, 3.25, [['最短步数', ...E.map(r => r[0])], ...N.map((n, i) => [n, ...E.map(r => r[i + 1])])], { cw: [2.2, 1.1, 1.1, 1.1, 1.1, 1.1, 1.1], rh: .6, head: 1, fs: 14.5, hl: (i, j) => i === 3 && j ? 'purple' : null });
        }
      }
    ],
    quiz: [
      { q: R`A* 中 \(f(n)=g(n)+h(n)\) 表示什么？`, o: ['从起点走到 n 已经花掉的代价', '从 n 走到目标还要花的估计代价', '经过 n 的整条路的估计总代价', '从起点到目标的真实最优代价'], a: 2, e: 'g 是已经花的，h 是估计还要花的，相加是"经过 n 的整条路"的估计总价。' },
      { q: R`把 \(h(n)=0\) 用在 A* 里，它变成哪种算法？`, o: ['一致代价搜索', '贪心最佳优先搜索', '任何代价下的广度优先', '深度优先'], a: 0, e: 'f = g，就是按已花代价取，等于 UCS。只有每步代价相同时，它的展开次序才和 BFS 一层层推进一致。' },
      { q: '关于可采纳和一致（目标处 h = 0），哪句对？', o: ['可采纳的 h 一定也是一致的', '两个性质互相独立，谁也推不出谁', '一致的 h 仍然可能高估剩余代价', '一致的 h 一定也是可采纳的'], a: 3, e: '从目标（h = 0）往回推，每条边都满足三角不等式，就得到处处不高估。反过来不成立，本章有反例。' },
      { q: '在八数码里，下面哪个 h <b>不</b>可采纳？', o: ['放错的块数', '曼哈顿距离之和的 2 倍', '恒为 0', '放错块数与距离之和里取较大者'], a: 1, e: '离目标 1 步时，距离之和是 1，乘 2 得 2 > 1，高估。取最大值仍然可采纳。' },
      { q: '贪心最佳优先搜索找到的路不是最优，根本原因是？', o: ['它排序时没有用到启发函数 h', '它排序时没看已花代价 g', '它用图搜索，关闭了扩展过的结点', '它要等取出目标时才肯停下'], a: 1, e: '只按 h 排，花了多少都不在意，所以会选"看着近、实际贵"的路。' },
      { q: '实际用 A* 解大问题时，通常最先遇到的困难是？', o: ['算出来的解不是最优解', 'h 和真实剩余代价对不上', '内存装不下生成的结点', '遇到有环的图就停不下来'], a: 2, e: 'A* 要保存 frontier 和已扩展的状态，数量仍可能是指数级，内存往往先用完。' }
    ],
    drills: [
      { q: '无向图：S–A 2，S–B 6，A–B 3，A–C 7，B–C 3，B–D 5，C–G 4，D–G 1。h：S 9，A 7，B 5，C 4，D 1，G 0。用 A*（图搜索）写出每步 frontier，给出路径与代价。', en: R`Undirected graph: S–A 2, S–B 6, A–B 3, A–C 7, B–C 3, B–D 5, C–G 4, D–G 1. h: S 9, A 7, B 5, C 4, D 1, G 0. Using A* (graph search), write down the frontier at every step, and give the path and its cost.`, s: ['S 出发：A 是 2+7 = 9，B 是 6+5 = 11。取 A。', 'A 扩展：B 更新为 5+5 = 10；C 是 9+4 = 13。', L.trTable(A2, { val: gh })], a: '路径 S–A–B–D–G，代价 11。和 UCS 相比，C 没有被扩展。' },
      { q: '同一张图、同一组 h，用贪心最佳优先搜索，写出过程，并和 A* 比较。', en: R`On the same graph with the same h, run greedy best-first search, show the steps, and compare the result with A*.`, s: ['按 h 从小到大取。', L.trTable(G2, { val: n => n.h })], a: '路径 S–B–D–G，代价 6 + 5 + 1 = 12，比最优的 11 贵。它直奔 h 更小的 B，没注意先去 A 再到 B 只要 5。' },
      { q: '检查上面那组 h 是否一致、是否可采纳。', en: R`Check whether the above h is consistent and whether it is admissible.`, s: ['逐边算 |h 之差| ≤ 代价：S–A：2≤2 ✓；S–B：4≤6 ✓；A–B：2≤3 ✓；A–C：3≤7 ✓', 'B–C：1≤3 ✓；B–D：4≤5 ✓；C–G：4≤4 ✓；D–G：1≤1 ✓', '全部满足 → 一致；目标处 h = 0 → 一致推出可采纳'], a: '一致，因此也可采纳。核对：真实剩余 S 11、A 9、B 6、C 4、D 1，确实都不小于 h。' },
      { q: '滑块拼图：1 5 2 / 空 4 3 / 7 8 6，目标 1 2 3 / 4 5 6 / 7 8 空。求 h₁、h₂。', en: R`Sliding-tile puzzle: 1 5 2 / blank 4 3 / 7 8 6, goal 1 2 3 / 4 5 6 / 7 8 blank. Compute h₁ and h₂.`, s: ['5 应在中间，现在在上排中间：差 1', '2 应在上排中间，现在在上排右边：差 1', '4 应在中排左边，现在在正中：差 1', '3 应在上排右边，现在在中排右边：差 1', '6 应在中排右边，现在在下排右边：差 1；1、7、8 在位'], a: 'h₁ = 5，h₂ = 5。这一题真正的最少步数也是 5。' }
    ],
    summary: [
      { t: '启发函数', d: '估计从 n 到目标还要多少，目标处为 0', f: R`h(n)\approx h^*(n)` },
      { t: '贪心', d: '只看 h，快，不保证最优', f: R`f(n)=h(n)` },
      { t: 'A*', d: '已花 + 估计还要花；取出目标才停', f: R`f(n)=g(n)+h(n)` },
      { t: '可采纳', d: '从不高估；树搜索 A* 最优', f: R`h(n)\le h^*(n)` },
      { t: '一致', d: '三角不等式；图搜索 A* 最优', f: R`h(n)\le c+h(n')` },
      { t: '设计 h', d: '放松规则；多个可采纳的取最大值', f: R`h=\max\{h_1,\dots,h_k\}` }
    ],
    read: [ { b: 'aima', s: '第 4 版第 3 章 3.5–3.6 节（第 3 版第 3 章）', t: '读贪心、A* 和启发函数怎么设计' } ]
  });
})();
