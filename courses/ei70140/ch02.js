/* EI70140 第 2 章：动态规划。小图倒推 → 剩余代价 → 最优性原理 → 小车格子 → 贝尔曼方程 → 标量两步 → 随机扰动 → 维数灾难 */
(function () {
  const R = String.raw, L = LIB_ei70140, { seg, fmt, range, clamp } = LA;

  /* —— 小图：S → {A,B} → {C,D} → G —— */
  const POS = { S: [0, 2], A: [2.6, 3.3], B: [2.6, .7], C: [5.2, 3.3], D: [5.2, .7], G: [7.8, 2] };
  const E = [['S', 'A', 1], ['S', 'B', 4], ['A', 'C', 6], ['A', 'D', 5], ['B', 'C', 1], ['B', 'D', 3], ['C', 'G', 2], ['D', 'G', 5]];
  const NEXT = { S: ['A', 'B'], A: ['C', 'D'], B: ['C', 'D'], C: ['G'], D: ['G'], G: [] };
  const cost = (a, b) => E.find(e => e[0] === a && e[1] === b)[2];
  /* 剩余代价：从终点往回算。over 可改某条边 */
  const solve = over => {
    const c = (a, b) => over && over[a + b] != null ? over[a + b] : cost(a, b), V = { G: 0 }, pi = {};
    ['C', 'D', 'A', 'B', 'S'].forEach(n => { let best = Infinity; NEXT[n].forEach(m => { const J = c(n, m) + V[m]; if (J < best) { best = J; pi[n] = m; } }); V[n] = best; });
    return { V, pi, c };
  };
  const path = pi => { const out = ['S']; while (out[out.length - 1] !== 'G') out.push(pi[out[out.length - 1]]); return out; };
  /* 画小图。o: hl 路径节点数组、val {节点: 值}、cost(a,b) */
  const graph = (g, o = {}) => {
    const on = (a, b) => o.hl && o.hl.indexOf(a) >= 0 && o.hl[o.hl.indexOf(a) + 1] === b;
    E.forEach(([a, b, c]) => {
      const P = POS[a], Q = POS[b], w = on(a, b), v = o.cost ? o.cost(a, b) : c;
      g.edge(P[0], P[1], Q[0], Q[1], { r: 20, arrow: true, c: w ? (o.hlc || 'gold') : 'gray', w: w ? 4.5 : 1.8 });
      const k = a === 'A' && b === 'D' || a === 'B' && b === 'C' ? .28 : .5;
      g.text(P[0] + (Q[0] - P[0]) * k, P[1] + (Q[1] - P[1]) * k, String(v), { c: w ? (o.hlc || 'gold') : 'ink', bold: 1, fs: 16, dy: k === .5 ? -10 : -2, tag: 'bg' });
    });
    Object.entries(POS).forEach(([n, p]) => {
      const pick = o.pick === n;
      g.node(p[0], p[1], n, { r: 20, c: pick ? 'gold' : n === 'G' ? 'green' : n === 'S' ? 'blue' : 'ink', fill: pick ? 'gold' : null });
      if (o.val && o.val[n] != null) g.text(p[0], p[1], 'V=' + o.val[n], { c: 'gold', bold: 1, fs: 14, dy: p[1] > 2.5 ? -31 : 33 });
    });
  };
  const sup = n => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('');
  const near = q => Object.keys(POS).find(n => Math.hypot(POS[n][0] - q[0], POS[n][1] - q[1]) < .6);
  const GV = { x: [-.6, 8.4], y: [-.3, 4.3] };

  /* —— 小车格子 —— */
  const G = L.GRID, key = L.key, DP = L.gridDP(6);
  /* 画 V 表：横轴 p，纵轴 v。o: n 剩余步数, hl, succ[[p,v]], pol 显示推力箭头 */
  const grid = (p, n, o = {}) => {
    const V = DP.V[n];
    G.P.forEach(a => G.V.forEach(b => {
      const z = V[key(a, b)], fin = isFinite(z), hl = o.hl && o.hl[0] === a && o.hl[1] === b, su = o.succ && o.succ.some(q => q && q[0] === a && q[1] === b);
      p.rect(a - .46, b - .46, .92, .92, { fill: hl ? 'gold' : su ? 'purple' : fin ? 'blue' : 'gray', fa: hl ? .45 : su ? .4 : fin ? clamp(.38 - Math.log10(1 + z) * .14, .08, .4) : .06, c: hl ? 'gold' : su ? 'purple' : 'line', w: hl || su ? 3 : 1, r: 6 });
      if (o.blank && !(a === 0 && b === 0)) return;
      p.text(a, b, fin ? String(z) : '✕', { c: fin ? 'ink' : 'mut', bold: 1, fs: p.narrow ? 13 : 15, bg: false, dy: o.pol && fin ? -8 : 0 });
      if (o.pol && fin && n > 0) { const u = DP.pi[n][key(a, b)]; p.text(a, b, u > 0 ? '→ +1' : u < 0 ? '← −1' : '· 0', { c: u ? 'orange' : 'mut', fs: 11, bold: 1, bg: false, dy: 11 }); }
    }));
    G.P.forEach(a => p.text(a, -2.75, 'p=' + String(a).replace('-', '−'), { c: 'mut', fs: 12, bg: false }));
    G.V.forEach(b => p.text(-4.85, b, 'v=' + String(b).replace('-', '−'), { c: 'mut', fs: 12, bg: false }));
  };
  const board = (g, v0, v1, o = {}) => g.panel(.02, v0, .98, v1, { title: o.title, x: [-5.25, .6], y: [-3, 2.5], free: true, pad: { l: 4, r: 4, t: o.title ? 28 : 6, b: 4 } });
  const cell = q => [Math.round(q[0]), Math.round(q[1])];
  /* 从 (p,v) 出发按表走；bump: 第几步后速度被改 */
  const run = (p, v, bump) => {
    const out = [[p, v, null]];
    for (let n = 6; n > 0; n--) {
      const u = DP.pi[n][key(p, v)];
      if (u == null) break;
      [p, v] = L.gridStep(p, v, u);
      if (bump && 6 - n === 0) v = clamp(v + bump, -2, 2);
      out[out.length - 1][2] = u;
      out.push([p, v, null]);
    }
    return out;
  };
  const track = (g, v0, v1, p, hit) => {
    const q = g.panel(.02, v0, .98, v1, { x: [-4.7, .9], y: [-.25, 1.05], free: false });
    q.line(-4.5, 0, .75, 0, { c: 'mut', w: 2.5 });
    q.line(0, -.05, 0, .7, { c: 'green', dash: true });
    q.poly([[.42, 0], [.72, 0], [.76, .55], [.38, .55]], { fill: 'gold', fa: .5, c: 'gold' });
    q.rect(p - .32, .1, .64, .34, { fill: 'blue', fa: .35, c: 'blue', w: 2.5, r: 5 });
    q.dot(p - .18, .07, { r: 5, c: 'ink' }); q.dot(p + .18, .07, { r: 5, c: 'ink' });
    [-4, -3, -2, -1].forEach(i => q.text(i, -.14, String(i).replace('-', '−'), { c: 'mut', fs: 12, bg: false }));
    return q;
  };

  RCI.chapter(2, {
    title: '动态规划', en: 'Dynamic Programming',
    intro: {
      need: '第 1 章的状态、模型、代价。会做加法和取最小值就够；期望值到第 11 步当场讲。',
      goals: ['在一张小图上从终点倒推出每个节点的剩余代价和最优路', '说清最优性原理，并写出贝尔曼方程', '对一个简单的系统手算两步倒推', '带随机扰动时用期望值做一步倒推', '说出动态规划为什么在高维系统上算不动']
    },
    steps: [
      {
        sec: 'A 倒着想', title: '每个路口挑最便宜的，行吗',
        q: '手要分三段走到杯子前，每段有两条路可选。怎么挑？',
        why: ['学完这一章，机器人多会一件事：一次算好"在任何地方该怎么走"。', '上一章穷举要试 3 的 N 次方串，这一章换个想法，工作量小得多。', '日常：导航到了路口，怎么决定往哪拐｜工业现场：路径规划、库存、排产都用动态规划'],
        g: { q: '每个路口都挑眼前花费最小的那条边，从 S 走到 G 一共花多少？它是最小的吗？', o: ['花 7，也就是最小的', '花 11，已经是最小的', '花 11，并不是最小的'], a: 2, why: 'S→A 只要 1，可是从 A 往后都很贵。S→B→C→G 头一步花 4，总共只要 7。' },
        body: R`图里从起点 S 到目标 G，中间有两层路点。边上的数是这一段的花费（比如用力加耗时）。第 1 章管这个和叫总代价，要它最小。<br>"每到一处挑最便宜的边"叫<b>贪心</b>（greedy）。它只看一步，看不到后面要付的账。画面里自己换路线，比一比总数。这张图只有 4 条路，能全列出来；路口多了就列不完。`,
        bodyS: '去机场，第一段你挑最便宜的公交，下车才发现只剩很贵的出租车可换。第一段多花一点坐地铁，后面全便宜。<br>画面里点两个按钮选路线，图上方是这条路的总价。最便宜的开头，不见得带来最便宜的全程。',
        one: '只看眼前一步，会错过总账最便宜的路。', next: '不用列出所有路，怎样找到总账最小的那条？',
        scene: '2d', view: GV,
        knobs: [{ type: 'chips', k: 'a', label: '第一段走', opts: [['A', 'S→A'], ['B', 'S→B']], val: 'A' }, { type: 'chips', k: 'b', label: '第二段走到', opts: [['C', 'C'], ['D', 'D']], val: 'D' }],
        draw(g, s) {
          const p = s.locked ? ['S'] : ['S', s.a, s.b, 'G'];
          graph(g, { hl: p });
          if (s.locked) { g.text(3.9, 4.15, '总花费 = ？', { bold: 1, fs: 18, c: 'gold' }); return; }
          const J = cost('S', s.a) + cost(s.a, s.b) + cost(s.b, 'G');
          g.text(3.9, 4.15, '总花费 ' + J, { bold: 1, fs: 20, c: J === 7 ? 'green' : 'gold' });
        },
        info: s => { const a = cost('S', s.a), b = cost(s.a, s.b), c = cost(s.b, 'G'); return `S→${s.a}→${s.b}→G：${a} + ${b} + ${c} = <b>${a + b + c}</b>${a + b + c === 7 ? '，这是最小值' : ''}`; }
      },
      {
        sec: 'A 倒着想', title: '从终点往回算',
        q: '从哪一头开始算，每个数只用算一次？',
        why: ['从起点看，不知道后面要付多少；从终点看，后面的账早就算好了。', '每个节点只要记一个数：从这里走到终点最少还要多少。', '日常：走迷宫从出口往回画往往更快｜工业现场：离线把"到目标还差多少"存成表，在线直接查'],
        body: R`给每个节点记一个数 \(V\)：从这里出发，到 G 最少还要花多少。它叫<b>剩余代价</b>（cost-to-go）。<br>终点自己是 \(V=0\)。然后<b>倒推</b>：先算离终点最近的一层，\[V(C)=2,\quad V(D)=5\]再算前一层。对 A 有两条路：走 C 是 \(6+V(C)=8\)，走 D 是 \(5+V(D)=10\)，取小的 \(V(A)=8\)。按"倒推一层"看每个数是怎么来的。`,
        bodyS: '你站在终点，先问隔壁两个路口："从你那儿到我这儿要多少？"他们记在牌子上。再往外一层的路口只要看邻居的牌子，加上自己那一段，挑小的写上。<br>画面里拖滑块，牌子一层层写出来。没有人需要从头走一遍。',
        one: '从终点往回，每个节点记"到终点最少还要多少"。', next: '为什么只记一个最小值就够，不用记整条路？',
        scene: '2d', view: GV,
        knobs: [{ k: 'n', label: '倒推到第几层', min: 0, max: 3, step: 1, val: 1 }],
        draw(g, s) {
          const { V } = solve(), lv = [['G'], ['C', 'D'], ['A', 'B'], ['S']], val = {};
          for (let i = 0; i <= s.n; i++) lv[i].forEach(n => { val[n] = V[n]; });
          graph(g, { val });
        },
        info: s => ['终点：\\(V(G)=0\\)', '\\(V(C)=2+0=2\\)，\\(V(D)=5+0=5\\)', '\\(V(A)=\\min(6+2,\\ 5+5)=8\\)<br>\\(V(B)=\\min(1+2,\\ 3+5)=3\\)', '\\(V(S)=\\min(1+8,\\ 4+3)=7\\)'][s.n]
      },
      {
        sec: 'A 倒着想', title: '换个起点，还走原来那段吗',
        q: '从 S 出发最好的那条路，它的后半段有什么性质？',
        why: ['这个性质是整个动态规划的依据。', '它决定了算过的结果能不能再用。', '日常：从北京到广州最短路经过武汉，走到武汉后怎么走？｜工业现场：路上改道时要重新给出走法'],
        g: { q: '从 S 出发的最优路是 S→B→C→G。现在小车直接从 B 出发，最优路是哪条？', o: ['B→C→G，和原来后半段一样', 'B→D→G，因为起点换了', '要把整张图重新算过才知道'], a: 0, why: '假如从 B 出发有更省的走法，原路把后半段换掉就更便宜了，和"原路已经最优"矛盾。' },
        body: R`<b>最优性原理</b>（principle of optimality，Bellman）：最优路径从中间任何一点截下后半段，这一段本身也是从那一点出发的最优路。<br>反过来说：要算从 A 出发的最好走法，只要枚举<b>第一步</b>，之后直接接上已经算好的 \(V\)：\[V(x)=\min_{\text{下一步}}\big[\text{这一步花费}+V(\text{到达处})\big]\]画面里点任意节点，看它的后半段。`,
        bodyS: '全班最快到校的路线，如果路过书店，那么从书店到学校那一截也一定是书店同学的最快路线。不然把那一截换掉，全程还能更快。<br>点画面里任意一个圆圈，金色那段就是从它出发的最好走法，和整条最优路完全接得上。',
        one: '最优路的任何后半段，也是最优路。', next: '除了最少花多少，还得知道每一步往哪走。',
        drag: '点任意一个节点',
        scene: '2d', view: GV,
        init(s) { s.p = 'B'; },
        tap(g, s, q) { const n = near(q); if (n) s.p = n; },
        draw(g, s) {
          const { V, pi } = solve(), p = [s.p];
          while (p[p.length - 1] !== 'G') p.push(pi[p[p.length - 1]]);
          if (s.locked) { graph(g, {}); g.text(3.9, 4.15, '从 B 出发走哪？', { bold: 1, c: 'gold' }); return; }
          graph(g, { hl: p, pick: s.p, val: V });
        },
        info: s => { const { V, pi } = solve(), p = [s.p]; while (p[p.length - 1] !== 'G') p.push(pi[p[p.length - 1]]); return `从 ${s.p} 出发最好走：<b>${p.join('→')}</b>，剩余代价 ${V[s.p]}`; }
      },
      {
        sec: 'B 剩余代价', title: '一张表同时给出值和走法',
        q: '每个节点记了剩余代价。该往哪走，从哪里读出来？',
        why: ['机器人要的是动作，只知道最少花多少还不能动。', '取最小值时顺手记下是哪条边，就得到任何位置的走法。', '日常：路牌上写着"前往机场请左转"｜工业现场：倒推出的查找表直接装进控制器'],
        body: R`剩余代价作为节点的函数 \(V(x)\)，叫<b>值函数</b>（value function）。取到最小值的那条边记成 \(\pi(x)\)，叫<b>策略</b>（policy）：\[\pi(x)=\arg\min_{\text{下一步}}\big[\text{花费}+V(\text{到达处})\big]\]\(\arg\min\) 指"使它最小的那个选择"。画面里调 S→B 这条边的花费，看值和金色路线怎么换。一旦改了某段花费，只要重做一遍倒推。`,
        bodyS: '每个路口立一块牌子，牌子上写两样：<b>离终点还差多少钱</b>，和<b>往哪边拐</b>。开车的人只看眼前这块牌子就行。<br>拖动旋钮把一段路变贵，看牌子上的数和箭头怎么变：贵到一定程度，大家改走另一条。',
        one: '值函数告诉多少钱，策略告诉往哪走。', next: '这比穷举到底省在哪里？',
        mis: '以为策略只是"最优路径"。策略给出每个节点的走法，偏离了原路也有答案。',
        scene: '2d', view: GV,
        knobs: [{ k: 'c', label: 'S→B 的花费', min: 1, max: 10, step: 1, val: 4 }],
        draw(g, s) {
          const r = solve({ SB: s.c });
          graph(g, { hl: path(r.pi), val: r.V, cost: r.c });
          ['A', 'B', 'C', 'D', 'S'].forEach(n => { const P = POS[n], Q = POS[r.pi[n]]; g.arrow(P[0] + (Q[0] - P[0]) * .1, P[1] + (Q[1] - P[1]) * .1, P[0] + (Q[0] - P[0]) * .2, P[1] + (Q[1] - P[1]) * .2, { c: 'orange', w: 4 }); });
        },
        info: s => { const r = solve({ SB: s.c }); return `\\(V(S)=\\min(1+8,\\ ${s.c}+3)=${r.V.S}\\)，最优路 <b>${path(r.pi).join('→')}</b>`; }
      },
      {
        sec: 'B 剩余代价', title: '倒推省了多少',
        q: '路口和层数多起来，穷举和倒推各要算多少次？',
        why: ['决定一个方法能不能用的，是问题变大时工作量怎么涨。', '倒推的工作量随层数线性增加，穷举是指数增加。', '日常：查一本排好序的字典，不用一页页翻｜工业现场：实时规划要在毫秒级给出答案'],
        body: R`设有 \(N\) 层、每层 \(M\) 个节点、相邻层全连通。<ul><li>穷举：路径数 \(M^N\)</li><li>倒推：每层 \(M\) 个节点，各比较 \(M\) 条边，一共约 \(N\,M^2\) 次</li></ul>\(M=10,\,N=10\)：穷举 \(10^{10}\) 条，倒推约 \(10^3\) 次。<br>差别来自<b>复用</b>：同一个节点的后半段只算一次，不管有多少条路经过它。`,
        bodyS: '一百个同学都要经过校门口那段路。穷举是让每人各自量一遍；动态规划是量一次，写在校门口的牌子上，大家都看这块牌子。<br>拖动层数和每层路口数，看两根柱子。一根几乎不动，另一根一路往上顶。',
        one: '每个节点只算一次，工作量从指数变成线性。', next: '回到小车：它的"节点"是什么？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'N', label: '层数 \\(N\\)', min: 2, max: 12, step: 1, val: 5 }, { k: 'M', label: '每层节点 \\(M\\)', min: 2, max: 10, step: 1, val: 5 }],
        draw(g, s) {
          const a = s.M ** s.N, b = s.N * s.M * s.M, la = Math.log10(a), lb = Math.log10(b), mx = 12;
          const q = g.panel(.02, .05, .98, .95, { title: '要算的次数（纵轴每格乘 10）', x: [0, 4], y: [-1.4, mx + 1], pad: { l: 40, r: 10, t: 30, b: 8 } });
          range(7, i => i * 2).forEach(i => { q.line(0, i, 4, i, { c: 'line', w: 1 }); q.text(0, i, '10' + sup(i), { c: 'mut', fs: 12, dx: -20 }); });
          [[.6, la, a, '穷举 M^N', 'red'], [2.4, lb, b, '倒推 N·M²', 'green']].forEach(([x, h, n, name, c]) => { q.rect(x, 0, 1, Math.min(h, mx), { fill: c, fa: .8, c: null }); q.text(x + .5, Math.min(h, mx), n < 1e6 ? String(n) : (n / 10 ** Math.floor(Math.log10(n))).toFixed(1) + '×10' + sup(Math.floor(Math.log10(n))), { bold: 1, dy: -12, c }); q.text(x + .5, 0, name, { dy: 18, bold: 1, fs: 13 }); });
        },
        info: s => `穷举 ${s.M}^${s.N} = <b>${(s.M ** s.N).toLocaleString('en-US')}</b> 条，倒推约 ${s.N}×${s.M}² = <b>${s.N * s.M * s.M}</b> 次`
      },
      {
        sec: 'C 小车上', title: '把小车的状态摆成格子',
        q: '小车的位置和速度是连续的。怎么变成有限个"节点"？',
        why: ['倒推需要一个个节点，连续量先得挑出有限个代表点。', '挑成整数，推力也取整数，每一步刚好落在另一个格子上。', '日常：地图导航把道路切成一段段路口｜工业现场：低维系统常把状态切成网格做离线规划'],
        body: R`取步长 \(T=1\) 秒，模型是 \[p'=p+v,\qquad v'=v+u\]位置 \(p\in\{-4,\dots,0\}\)，超过 0 就撞杯子；速度 \(v\in\{-2,\dots,2\}\)；推力 \(u\in\{-1,0,1\}\)。一共 \(5\times5=25\) 个状态。<br>点任意一格再切换推力，看下一格在哪。出界的推法（✕）不能选。代价取 \(p^2+u^2\)，最后一步之后 \(10(p^2+v^2)\)。`,
        bodyS: '把小车可能的"姿势"画成棋盘：横着是位置，竖着是速度。推一下，棋子从一格跳到另一格。跳出棋盘右边，就是撞杯子了。<br>点画面里的格子，换推力，看它跳到哪。这张棋盘就是本章前面那种小图，只是节点多了很多。',
        one: '格子上的状态 = 图上的节点，推力 = 边。', next: '怎样在这张棋盘上倒推？',
        note: '格子、步长和推力都取得很粗，是为了能手算。第 4、6 章讲不用格子的办法。',
        drag: '点格子选起点',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'u', label: '推力 \\(u\\)', opts: [[-1, '−1'], [0, '0'], [1, '+1']], val: 1 }],
        init(s) { s.p = [-3, 1]; },
        tap(g, s, q) { const p = board(g, 0, 1); const [a, b] = cell(p.inv(g.X(q[0]), g.Y(q[1]))); if (G.P.includes(a) && G.V.includes(b)) s.p = [a, b]; },
        draw(g, s) {
          const [a, b] = s.p, q = L.gridStep(a, b, +s.u), p = board(g, .02, .98, { title: '状态格子（横 p，纵 v）' });
          G.P.forEach(i => G.V.forEach(j => { const sel = i === a && j === b, nx = q && i === q[0] && j === q[1]; p.rect(i - .46, j - .46, .92, .92, { fill: sel ? 'gold' : nx ? 'purple' : i === 0 && j === 0 ? 'green' : 'blue', fa: sel ? .45 : nx ? .4 : .08, c: sel ? 'gold' : nx ? 'purple' : 'line', w: sel || nx ? 3 : 1, r: 6 }); if (i === 0 && j === 0) p.text(0, 0, '目标', { c: 'green', bold: 1, fs: 13, bg: false }); }));
          G.P.forEach(i => p.text(i, -2.75, 'p=' + String(i).replace('-', '−'), { c: 'mut', fs: 12, bg: false }));
          G.V.forEach(j => p.text(-4.85, j, 'v=' + String(j).replace('-', '−'), { c: 'mut', fs: 12, bg: false }));
          if (q) p.arrow(a, b, q[0], q[1], { c: 'orange', w: 3 });
          p.dot(a, b, { r: 7, c: 'gold' });
        },
        info: s => { const [a, b] = s.p, q = L.gridStep(a, b, +s.u); return q ? R`\((${a},${b})\) 推 \(${s.u}\) → \((${q[0]},${q[1]})\)，阶段代价 \((${a})^2+(${s.u})^2=${L.gridCost(a, +s.u)}\)` : R`\((${a},${b})\) 推 \(${s.u}\)：<b class="no">会出界，不能用</b>`; }
      },
      {
        sec: 'C 小车上', title: '在棋盘上倒推一格',
        q: '棋盘上某一格"还剩 n 步"的剩余代价，怎么算？',
        why: ['和小图上一样：试每种第一步，接上已经算好的下一层。', '整张表一层层写出来，代价是每格试 3 种推力。', '日常：填乘法表，每格只用看邻格｜工业现场：离线算表常用整晚的算力'],
        body: R`记 \(V_n(x)\)：<b>还剩 n 步</b>时从状态 \(x\) 出发的最小代价。起步是终端代价 \(V_0=10(p^2+v^2)\)。然后\[V_n(x)=\min_{u}\big[p^2+u^2+V_{n-1}(x')\big]\]\(x'\) 是推 \(u\) 之后到达的格子。点一个格子，下面列出三种推力各要多少；紫色格子就是它们的目的地。✕ 表示从这里怎样推都会出界。`,
        bodyS: '每格问三个邻居："跳到你那儿以后还要多少？"加上自己这一跳的费用，挑最小的写在自己格子里。<br>拖动"还剩几步"，看每格的数怎么改：多算几层以后，它们就不再变了。✕ 的格子怎么推都会出界：要么刹不住冲向杯子，要么从左边掉出去。',
        one: '一格的值 = 三种推力里（本步代价 + 下一层的值）最小者。', next: '把这条规则写成一个通用的方程。',
        ex: { q: R`\(x=(-1,1)\)，还剩 1 步。\(V_1\) 是多少？`, s: [R`三种推力都到 \(p'=0\)，速度分别是 \(0,1,2\)`, R`\(V_0\) 在那里是 \(0,\;10,\;40\)`, R`加上本步 \(p^2+u^2=1+u^2\)：\(u=-1\) 得 \(2+0=2\)，\(u=0\) 得 \(1+10=11\)，\(u=1\) 得 \(2+40=42\)`], a: R`\(V_1(-1,1)=2\)，推 \(u=-1\)` },
        drag: '点格子看计算',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '还剩几步 \\(n\\)', min: 0, max: 6, step: 1, val: 1 }],
        init(s) { s.p = [-1, 1]; },
        tap(g, s, q) { const p = board(g, 0, 1, { title: ' ' }); const [a, b] = cell(p.inv(g.X(q[0]), g.Y(q[1]))); if (G.P.includes(a) && G.V.includes(b)) s.p = [a, b]; },
        draw(g, s) {
          const [a, b] = s.p, succ = s.n ? G.U.map(u => L.gridStep(a, b, u)) : [], p = board(g, .02, .98, { title: '剩余代价表（横 p，纵 v）' });
          grid(p, s.n, { hl: [a, b], succ });
        },
        info: s => { const [a, b] = s.p; if (!s.n) return R`\(V_0(${a},${b})=10(p^2+v^2)=${L.gridEnd(a, b)}\)`; const t = L.tbl([['推力', '到达', '本步', '下一层值', '合计']].concat(G.U.map(u => { const q = L.gridStep(a, b, u); if (!q) return [String(u), '出界', '—', '—', '✕']; const z = DP.V[s.n - 1][key(...q)]; return [String(u), `(${q[0]},${q[1]})`, String(L.gridCost(a, u)), isFinite(z) ? String(z) : '✕', isFinite(z) ? String(z + L.gridCost(a, u)) : '✕']; }))); const v = DP.V[s.n][key(a, b)]; return t + R`<br>\(V_{${s.n}}(${a},${b})=\) <b>${isFinite(v) ? v : '✕'}</b>`; }
      },
      {
        sec: 'C 小车上', title: '贝尔曼方程',
        q: '把图和棋盘上的规则写成一个式子，长什么样？',
        why: ['这是这门课最重要的式子，后面 LQR、MPC、强化学习都从它出发。', '考试常要求对给定系统写出它，再手算一两步。', '日常：背包装多少东西，一件件决定都是同一个递推｜工业现场：求解器、强化学习算法都以它为内核'],
        body: R`对系统 \(\mathbf x_{k+1}=f(\mathbf x_k,u_k)\)，阶段代价 \(\ell\)，终端代价 \(V_N\)：\[V_N(\mathbf x)=\ell_N(\mathbf x)\]\[V_k(\mathbf x)=\min_{u}\big[\ell(\mathbf x,u)+V_{k+1}(f(\mathbf x,u))\big]\]第二式叫<b>贝尔曼方程</b>（Bellman equation），从 \(k=N-1\) 算到 \(0\)。最优策略是取到最小值的 \(u=\pi_k(\mathbf x)\)。注意下标：这里 \(V_k\) 按时刻编号，上一步棋盘按<b>剩余步数</b>编号，两者差 \(n=N-k\)。`,
        bodyS: '一句话读这条式子：<b>"现在的最好 = 这一步的花费 + 走到下一处后的最好"</b>，在所有走法里挑最小。<br>画面里把式子拆成三块，切换按钮看每一块对应棋盘上的什么。',
        one: '现在的最优 = 本步代价 + 下一步的最优，取最小。', next: '有没有能不用格子、直接写出公式的情形？',
        hard: R`为什么成立：固定现在的 \(u\)，之后的总代价是 \(\ell(\mathbf x,u)\) 加上从 \(f(\mathbf x,u)\) 出发的其余部分。最优性原理说其余部分取最优时就是 \(V_{k+1}\)。于是\[\min_{u_k,\dots,u_{N-1}}[\ldots]=\min_{u_k}\Big[\ell+\min_{u_{k+1},\dots}[\ldots]\Big]\]即把一个大的最小化拆成一连串小的最小化。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'h', label: '看哪一块', opts: [['l', '本步代价'], ['f', '到哪里'], ['v', '以后的最优']], val: 'l' }],
        draw(g, s) {
          const x = [-2, 1], u = -1, q = L.gridStep(x[0], x[1], u);
          const h = g.panel(.02, .02, .98, .25, { x: [0, 10], y: [0, 2], pad: { l: 4, r: 4, t: 4, b: 4 } });
          h.tex(5, 1, R`V_k(\mathbf x)=\min_u\big[\,\ell(\mathbf x,u)+V_{k+1}(f(\mathbf x,u))\,\big]`, { fs: g.narrow ? 14 : 20 });
          const p = board(g, .27, .98, { title: '例：x = (−2, 1)，推 u = −1' });
          G.P.forEach(i => G.V.forEach(j => { const sel = i === x[0] && j === x[1], nx = i === q[0] && j === q[1]; p.rect(i - .46, j - .46, .92, .92, { fill: sel ? 'gold' : nx ? 'purple' : 'blue', fa: sel ? (s.h === 'l' ? .6 : .25) : nx ? (s.h === 'l' ? .15 : .55) : .06, c: sel && s.h === 'l' ? 'gold' : nx && s.h !== 'l' ? 'purple' : 'line', w: (sel && s.h === 'l') || (nx && s.h !== 'l') ? 3 : 1, r: 6 }); }));
          if (s.h !== 'l') p.arrow(x[0], x[1], q[0], q[1], { c: 'orange', w: 3 });
          if (s.h === 'l') p.text(x[0], x[1], '5', { bold: 1, fs: 18, bg: false });
          if (s.h === 'v') p.text(q[0], q[1], String(DP.V[3][key(...q)]), { bold: 1, fs: 18, bg: false });
          G.P.forEach(i => p.text(i, -2.75, 'p=' + String(i).replace('-', '−'), { c: 'mut', fs: 12, bg: false }));
          G.V.forEach(j => p.text(-4.85, j, 'v=' + String(j).replace('-', '−'), { c: 'mut', fs: 12, bg: false }));
        },
        info: s => ({ l: R`本步代价：\(\ell=p^2+u^2=4+1=5\)`, f: R`到哪里：\(f(\mathbf x,u)=(-2+1,\ 1-1)=(-1,0)\)`, v: R`还剩 4 步时用 \(V_3\)：\(V_3(-1,0)=${DP.V[3][key(-1, 0)]}\)，再加 5，是这一推法的合计` })[s.h]
      },
      {
        sec: 'C 小车上', title: '表算好以后，在线怎么用',
        q: '表算好以后，小车怎么用？中途被碰到别的格子呢？',
        why: ['表是事先离线算的，在线要知道怎么用它。', '扰动会把小车推到计划之外的状态，用法要能应付。', '日常：开车时走错了一个路口｜工业现场：有些控制器把离线算好的结果存进芯片'],
        g: { q: '小车按表走完第 1 步，速度突然被碰大了 1。接下来该怎么办？', o: ['在表里查新格子给出的推力', '整张表从头重新倒推一遍', '照原计划的推力序列继续走'], a: 0, why: '表给的是每个状态的走法，不是一张按时间排的单子。换了格子，查新格子就行。' },
        body: R`倒推出的 \(\pi_n(x)\) 覆盖所有可行状态。在线：测量状态，看还剩几步，查表。橙色字是各状态在还剩 \(n\) 步时的推力。<br>画面里从 \((-4,0)\) 出发，第 1 步后速度被改；小车直接按新格子的表值继续。这就是第 1 章的<b>闭环</b>：动态规划自然得到反馈控制。`,
        bodyS: '手里有一张覆盖全城的路牌图，走到哪都能看到"下一步往哪"。被人推偏了一条街，你不用回家重做计划，看脚下这块牌就行。<br>切换"第 1 步后速度"，看小车换路：同一张表，照样把它带到终点附近。',
        one: '表里每个状态都有走法，扰动之后直接查新状态。', next: '连续的状态能不能不画格子？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'b', label: '第 1 步后速度', opts: [[0, '不变'], [1, '+1'], [-1, '−1']], val: 1 }],
        draw(g, s, t) {
          const way = run(-4, 0, +s.b), k = s.locked ? 0 : Math.min(Math.floor(t / .9), way.length - 1), [a, b] = way[k], n = 6 - k;
          track(g, .02, .26, a);
          const p = board(g, .28, .98, { title: s.locked ? '状态格子' : '还剩 ' + Math.max(n, 0) + ' 步的表' });
          if (s.locked) { grid(p, 6, { blank: true, hl: [a, b] }); p.text(-2, 0, '?', { fs: 40, c: 'gold', bold: 1, bg: false }); return; }
          grid(p, Math.max(n, 0), { hl: [a, b], pol: true });
          way.slice(0, k + 1).forEach((q, i) => { if (i) p.line(way[i - 1][0], way[i - 1][1], q[0], q[1], { c: 'gold', w: 2.5, a: .75 }); });
        },
        info: s => { const way = run(-4, 0, +s.b), last = way[way.length - 1]; return `轨迹（p, v）：${way.map(q => `(${q[0]},${q[1]})`).join('→')}<br>6 步后停在 p=${last[0]}，v=${last[1]}`; }
      },
      {
        sec: 'D 更一般', title: '连续状态：两步就能写出公式',
        q: '状态是连续实数时，值函数还能倒推吗？',
        why: ['格子会随维数爆炸，有公式的情形不需要格子。', '线性模型加二次代价时，每一步的值函数都是二次的。', '日常：按固定利率存钱，有公式就不必逐月列表｜工业现场：第 4 章的控制器就从这里来'],
        body: R`标量系统 \(x_{k+1}=x_k+u_k\)，\(\ell=x^2+u^2\)，终端 \(V_2=x^2\)。倒推一步：\[V_1(x)=\min_u\big[x^2+u^2+(x+u)^2\big]\]对 \(u\) 求导取零：\(2u+2(x+u)=0\Rightarrow u=-x/2\)，代回 \(V_1=\tfrac32x^2\)。再一步同样得 \(u=-0.6x\)，\(V_0=1.6x^2\)。<br>每一层都是 \(P_k x^2\)，策略都是 \(u=-K_kx\)。画面里拖 \(x\)，看哪个 \(u\) 最省。`,
        bodyS: '一根橡皮筋拴着你想去的原点：离得远费力气，动得猛也费力气。好办法是每次只补差距的一部分。<br>画面里三条碗形曲线是"还剩 2、1、0 步"的账单。往回看得越远，碗越陡一点；最优动作是按固定比例往回拉。',
        one: '线性加二次代价：值函数一直是二次的，策略是固定比例反馈。', next: '真实世界有随机扰动时，方程怎么改？',
        ex: { q: R`\(x_{k+1}=x_k+u_k\)，\(\ell=x^2+u^2\)，\(V_2=x^2\)，\(x_0=10\)。求最优推力和总代价。`, s: [R`\(V_1=\tfrac32x^2\)，\(\pi_1(x)=-x/2\)`, R`\(V_0=\min_u[x^2+u^2+1.5(x+u)^2]\)，导数 \(2u+3(x+u)=0\Rightarrow u=-0.6x\)`, R`\(V_0=1.6x^2\)；\(u_0=-6\)，\(x_1=4\)，\(u_1=-2\)，\(x_2=2\)`], a: R`总代价 \(160\)` },
        hard: R`一般形式 \(x'=ax+bu\)，\(\ell=qx^2+ru^2\)，\(V_{k+1}=P x^2\)：\[\min_u\big[qx^2+ru^2+P(ax+bu)^2\big]\]导数为零给出 \(u=-\dfrac{abP}{r+b^2P}x\)，代回得\[P_k=q+a^2P-\frac{a^2b^2P^2}{r+b^2P}\]第 4 章把它写成矩阵，叫里卡蒂递推。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'x', label: '现在的 \\(x\\)', min: -2, max: 2, step: .1, val: 1.5 }, { k: 'u', label: '试一个 \\(u\\)', min: -2.5, max: 2.5, step: .1, val: 0 }],
        draw(g, s) {
          const n = g.narrow;
          const a = L.scope(g, .02, .02, n ? .98 : .49, n ? .49 : .98, { title: '账单 V(x) = P·x²', x: [-2, 2], y: [-.6, 7], xt: [-1, 1], yt: [2, 4, 6] });
          [[1, 'gray', '还剩 0 步 x²'], [1.5, 'blue', '还剩 1 步 1.5x²'], [1.6, 'purple', '还剩 2 步 1.6x²']].forEach(([P, c, name], i) => { a.clip(() => a.plot(x => P * x * x, -2, 2, { c, w: 2.5 })); a.text(0, 6.6 - i * .75, name, { c, bold: 1, fs: 13 }); });
          a.dot(s.x, 1.6 * s.x * s.x, { r: 7, c: 'gold' });
          const J = u => s.x * s.x + u * u + 1.5 * (s.x + u) * (s.x + u), us = -.6 * s.x;
          const b = L.scope(g, n ? .02 : .51, n ? .51 : .02, .98, .98, { title: '还剩 2 步时，选 u 的总账', x: [-2.5, 2.5], y: [-1, 16], xt: [-2, -1, 1, 2], yt: [5, 10, 15] });
          b.clip(() => b.plot(J, -2.5, 2.5, { c: 'orange', w: 3 }));
          b.line(us, 0, us, J(us), { c: 'green', dash: true }); b.dot(us, J(us), { r: 6, c: 'green', label: '最低点' });
          b.dot(s.u, Math.min(J(s.u), 16), { r: 6, c: 'gold' });
        },
        info: s => { const J = u => s.x * s.x + u * u + 1.5 * (s.x + u) ** 2; return R`试的 \(u=${fmt(s.u)}\)：总账 ${fmt(J(s.u))}。最省 \(u=-0.6x=${fmt(-.6 * s.x)}\)：<b>${fmt(J(-.6 * s.x))}</b>`; }
      },
      {
        sec: 'D 更一般', title: '带扰动时：按期望来算',
        q: '同样的动作有时结果好，有时结果差。怎么倒推？',
        why: ['地面打滑、传动间隙，都让结果带随机性。', '没法保证每次最省，就让平均花费最小。', '日常：知道堵车概率才决定走哪条路｜工业现场：强化学习和随机控制都以期望为目标'],
        g: { q: '走近路：80% 只花 3，20% 打滑要花 14。走远路固定花 5。要平均最省，选哪条？', o: ['两条一样，都可能花 5', '走远路，近路平均花 5.2', '走近路，因为多半只花 3'], a: 1, why: '近路的平均值是 0.8×3 + 0.2×14 = 5.2，比固定的 5 贵一点。多半便宜并不代表平均便宜。' },
        body: R`扰动 \(w_k\) 是随机量，\(\mathbf x_{k+1}=f(\mathbf x_k,u_k,w_k)\)。<b>期望</b> \(\mathbb E\) 就是按概率加权的平均：\(0.8\times3+0.2\times14=5.2\)。贝尔曼方程变成\[V_k(x)=\min_u\ \mathbb E_w\big[\ell(x,u,w)+V_{k+1}(f(x,u,w))\big]\]先对每个动作求平均，再取最小。取期望在里、取最小在外，顺序不能反。策略仍然是反馈：结果发生了再看状态。`,
        bodyS: '抄近路大多数时候快，偶尔被打滑耽搁一大截。把很多次加起来平均，近路反而贵一点。<br>拖动打滑概率：概率低时走近路，超过大约 18% 就该绕远。',
        one: '有扰动时，对每个动作先求平均代价，再挑最小。', next: '这套办法这么好，为什么不用在机械臂上？',
        mis: '挑"最可能出现的结果"最好的动作。要比的是期望，不是最常见的那一次。',
        hard: R`有扰动时不能事先固定一串 \(u\)：最优的反应取决于 \(w\) 的实际结果，所以解是策略 \(\pi_k(x)\)。注意线性系统加二次代价、零均值扰动时，期望值多出一个与 \(x\) 无关的常数，最优增益不变（"确定性等价"）。`,
        scene: '2d', view: { x: [-.5, 8.5], y: [-.3, 4.3] },
        knobs: [{ k: 'p', label: '打滑概率 \\(q\\)', min: 0, max: .5, step: .01, val: .2 }],
        draw(g, s) {
          const q = s.locked ? .2 : s.p, E1 = 3 * (1 - q) + 14 * q, pick = s.locked ? null : E1 < 5 ? 'near' : E1 > 5 ? 'far' : null;
          g.node(0, 2, '起', { r: 22, c: 'blue' }); g.node(4, 3.2, '近路', { r: 26, c: pick === 'near' ? 'gold' : 'ink' }); g.node(4, .7, '远路', { r: 26, c: pick === 'far' ? 'gold' : 'ink' });
          g.edge(0, 2, 4, 3.2, { r: 26, arrow: true, c: pick === 'near' ? 'gold' : 'gray', w: pick === 'near' ? 4 : 2 });
          g.edge(0, 2, 4, .7, { r: 26, arrow: true, c: pick === 'far' ? 'gold' : 'gray', w: pick === 'far' ? 4 : 2 });
          g.node(7.8, 3.9, '3', { r: 18, c: 'green' }); g.node(7.8, 2.5, '14', { r: 18, c: 'red' }); g.node(7.8, .7, '5', { r: 18, c: 'green' });
          g.edge(4, 3.2, 7.8, 3.9, { r: 22, arrow: true, c: 'gray' }); g.edge(4, 3.2, 7.8, 2.5, { r: 22, arrow: true, c: 'gray' }); g.edge(4, .7, 7.8, .7, { r: 22, arrow: true, c: 'gray' });
          g.text(5.9, 3.55, `概率 ${fmt(1 - q)}`, { dy: -12, c: 'green', fs: 13 }); g.text(5.9, 2.85, `概率 ${fmt(q)}`, { dy: 14, c: 'red', fs: 13 }); g.text(5.9, .7, '概率 1', { dy: -12, c: 'mut', fs: 13 });
          if (!s.locked) { g.text(1.8, 3.7, `期望 ${fmt(E1)}`, { bold: 1, c: E1 < 5 ? 'gold' : 'mut', fs: 17 }); g.text(1.8, .15, '期望 5.00', { bold: 1, c: E1 > 5 ? 'gold' : 'mut', fs: 17 }); }
          else g.text(1.8, 3.7, '期望 = ？', { bold: 1, c: 'gold' });
        },
        info: s => { const E1 = 3 * (1 - s.p) + 14 * s.p; return R`\(\mathbb E=3(1-${fmt(s.p)})+14\times${fmt(s.p)}=${fmt(E1)}\)，远路固定 5 → ${E1 < 5 ? '走近路' : E1 > 5 ? '走远路' : '两条一样'}`; }
      },
      {
        sec: 'D 更一般', title: '维数灾难',
        q: '格子倒推在小车上很好用。换成机械臂呢？',
        why: ['决定方法能不能上真机的，是状态有多少维。', '看清上限，才知道后面为什么要学线性化、优化和学习。', '日常：一格一格记全城路况没问题，记全世界就装不下｜工业现场：六轴机械臂状态有 12 维，格子表放不下'],
        body: R`状态有 \(n\) 个分量、每个分量切 \(M\) 份，格子就有 \(M^n\) 个，每个都要倒推。取 \(M=100\)：<ul><li>小车（\(n=2\)）：\(10^4\) 格，很轻松</li><li>六轴机械臂（角度和角速度，\(n=12\)）：\(10^{24}\) 格</li></ul>这叫<b>维数灾难</b>（curse of dimensionality）。三条出路：有公式的结构（第 4 章）、只沿一条轨迹附近算（第 6–10 章）、用函数去近似值表（第 13–15 章）。`,
        bodyS: '一本菜谱记两种食材的所有配比很容易；记十二种食材的所有配比，世界上的纸都不够。<br>拖动状态的个数，看需要的格子数。每多一个分量，整本书就再厚一百倍。',
        one: '格子数随状态维数指数增长。', next: '下一章：没有固定终点时，剩余代价怎么算。',
        noteS: '真实问题里不一定每一维都切 100 份，这里只是为了看增长。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '状态个数 \\(n\\)', min: 1, max: 12, step: 1, val: 2 }],
        draw(g, s) {
          const q = g.panel(.02, .05, .98, .95, { title: '格子数（每维 100 份）', x: [0, 13], y: [-3, 27], pad: { l: 40, r: 10, t: 30, b: 14 } });
          [0, 6, 12, 18, 24].forEach(i => { q.line(.3, i, 13, i, { c: 'line', w: 1 }); q.text(.3, i, '10' + sup(i), { c: 'mut', fs: 12, dx: -20 }); });
          range(12, i => i + 1).forEach(k => { const h = 2 * k; q.rect(k - .35, 0, .7, h, { fill: k === s.n ? 'gold' : k <= s.n ? 'blue' : 'gray', fa: k <= s.n ? .85 : .2, c: null }); if (k === s.n) q.text(k, h, '10' + sup(h), { bold: 1, c: 'gold', dy: -12 }); q.text(k, 0, String(k), { dy: 14, fs: 12, c: 'mut' }); });
          if (s.n === 2) q.text(2, 8, '小车', { c: 'ink', bold: 1 }); if (s.n === 12) q.text(10.5, 26, '六轴机械臂', { c: 'ink', bold: 1 });
        },
        info: s => `\\(n=${s.n}\\)：\\(100^{${s.n}}=10^{${2 * s.n}}\\) 个格子`
      }
    ],
    quiz: [
      { q: '剩余代价 V(x) 指的是什么？', o: ['从 x 走到终点还需要的最小代价', '所有经过 x 的路径的平均总代价', '从起点走到 x 已经花掉的最小代价', '从 x 走一步到下一个点要的代价'], a: 0, e: '倒推从终点开始，记的是"以后还要付多少"。已经花掉的叫到达代价。' },
      { q: '最优路径是 S→B→C→G。下面哪个结论一定成立？', o: ['B→C→G 是从 B 出发的最优路', '经过 B 的任何路线都比经过 A 的好', 'S→B 是从 S 出发最便宜的一条边', '从 A 出发的最优路也经过 C 和 G'], a: 0, e: '最优性原理只对最优路自己的后半段说话。第一条边不一定最便宜。' },
      { q: '倒推时某个格子的值为什么要取三种推力里的最小值？', o: ['因为三种推力出现的概率相同', '因为终端代价只能取最小的值', '因为这一步推什么由我们决定', '因为较大的推力总会超出范围'], a: 2, e: '推力是决策变量。如果是随机扰动，才取期望。' },
      { q: '带随机扰动的贝尔曼方程里，期望和最小值的顺序是？', o: ['先取每个结果的最小，再求期望', '先对每个动作求期望，再取最小', '只对最常出现的那个结果取最小', '只对最坏情况取最大的那个动作'], a: 1, e: '动作要在扰动发生之前定下来，所以对每个动作算平均，然后挑最小。' },
      { q: '动态规划给出的最优解，为什么能直接当闭环控制器？', o: ['它给出一条固定的推力时间序列', '它给出每个状态该用的推力', '它只在起点状态上是最优的', '它要求中途没有任何扰动'], a: 1, e: '解是策略 π(x)，覆盖所有状态，中途偏了就查新状态。' },
      { q: '状态有 4 个分量，每个分量切 100 份，做格子倒推需要多少个状态点？', o: ['10⁶ 个', '400 个', '10⁴ 个', '10⁸ 个'], a: 3, e: '每个分量独立组合：100⁴ = 10⁸。' }
    ],
    drills: [
      { en: R`A layered graph has edges S→A (2), S→B (1), A→C (2), A→D (6), B→C (7), B→D (6), C→G (3), D→G (2). Compute the cost-to-go of all nodes by backward induction, give the optimal path, and compare with the greedy path.`, de: R`Ein geschichteter Graph hat die Kanten S→A (2), S→B (1), A→C (2), A→D (6), B→C (7), B→D (6), C→G (3), D→G (2). Berechnen Sie durch Rückwärtsrechnung die Restkosten aller Knoten, geben Sie den optimalen Pfad an und vergleichen Sie mit dem gierigen Pfad.`, q: R`分层图：S→A (2)，S→B (1)，A→C (2)，A→D (6)，B→C (7)，B→D (6)，C→G (3)，D→G (2)。用倒推求每个节点的剩余代价和最优路，并和贪心路比较。`, s: [R`\(V(C)=3,\ V(D)=2\)`, R`\(V(A)=\min(2+3,\,6+2)=5\)，\(V(B)=\min(7+3,\,6+2)=8\)`, R`\(V(S)=\min(2+5,\,1+8)=7\)`, '贪心：S 处选 B (1)，B 处选 D (6)，再到 G (2)，共 9'], a: '最优 S→A→C→G，代价 7；贪心 9' },
      { en: R`System \(x_{k+1}=2x_k+u_k\), stage cost \(x_k^2+u_k^2\), terminal cost \(V_2(x)=x^2\). Compute \(V_1,\pi_1,V_0,\pi_0\). For \(x_0=2\) give the inputs and the total cost.`, de: R`System \(x_{k+1}=2x_k+u_k\), Stufenkosten \(x_k^2+u_k^2\), Endkosten \(V_2(x)=x^2\). Berechnen Sie \(V_1,\pi_1,V_0,\pi_0\). Geben Sie für \(x_0=2\) die Eingänge und die Gesamtkosten an.`, q: R`系统 \(x_{k+1}=2x_k+u_k\)，阶段代价 \(x^2+u^2\)，终端 \(V_2=x^2\)。求 \(V_1,\pi_1,V_0,\pi_0\)。\(x_0=2\) 时的推力和总代价。`, s: [R`\(V_1=\min_u[x^2+u^2+(2x+u)^2]\)：\(u=-x\)，\(V_1=3x^2\)`, R`\(V_0=\min_u[x^2+u^2+3(2x+u)^2]\)：导数 \(2u+6(2x+u)=0\)，\(u=-1.5x\)，\(V_0=4x^2\)`, R`\(x_0=2\)：\(u_0=-3\)，\(x_1=1\)，\(u_1=-1\)，\(x_2=1\)`], a: R`总代价 \(16\)` },
      { en: R`From the current state an action A reaches a goal at cost 6 with certainty. Action B costs 2 now and then, with probability 0.7, continues with cost-to-go 3, otherwise with cost-to-go 10. Which action is optimal and what is \(V\)?`, de: R`Vom aktuellen Zustand erreicht Aktion A das Ziel sicher mit Kosten 6. Aktion B kostet sofort 2; danach folgen mit Wahrscheinlichkeit 0,7 Restkosten 3, sonst Restkosten 10. Welche Aktion ist optimal und wie groß ist \(V\)?`, q: R`当前状态：动作 A 一定花 6 到终点。动作 B 先花 2，之后以 0.7 的概率还要 3，以 0.3 的概率还要 10。哪个最优，\(V\) 是多少？`, s: [R`B 的期望：\(2+0.7\times3+0.3\times10=7.1\)`, R`和 A 的 6 比较取小`], a: R`选 A，\(V=6\)` },
      { en: R`On the integer grid \(p'=p+v,\ v'=v+u\), \(u\in\{-1,0,1\}\), \(p\in\{-4,\dots,0\}\), stage cost \(p^2+u^2\), terminal cost \(10(p^2+v^2)\). Compute \(V_1(-1,0)\) and the optimal input.`, de: R`Auf dem ganzzahligen Gitter \(p'=p+v,\ v'=v+u\), \(u\in\{-1,0,1\}\), \(p\in\{-4,\dots,0\}\), Stufenkosten \(p^2+u^2\), Endkosten \(10(p^2+v^2)\). Berechnen Sie \(V_1(-1,0)\) und den optimalen Eingang.`, q: R`整数格子 \(p'=p+v,\ v'=v+u\)，\(u\in\{-1,0,1\}\)，\(p\in\{-4,\dots,0\}\)，阶段代价 \(p^2+u^2\)，终端 \(10(p^2+v^2)\)。求 \(V_1(-1,0)\) 和最优推力。`, s: [R`三种推力都停在 \(p'=-1\)，速度为 \(-1,0,1\)`, R`终端代价分别 \(20,10,20\)`, R`加本步 \(1+u^2\)：\(u=-1\) 得 22，\(u=0\) 得 11，\(u=1\) 得 22`], a: R`\(V_1=11\)，\(u=0\)` }
    ],
    summary: [
      { t: '剩余代价', d: '从这里到终点最少还要多少', f: R`V_k(\mathbf x)` },
      { t: '最优性原理', d: '最优路的后半段也最优', f: R`\text{尾段也是最优解}` },
      { t: '贝尔曼方程', d: '本步加下一步的最优，取最小', f: R`V_k=\min_u[\ell+V_{k+1}(f)]` },
      { t: '策略', d: '取最小值的推力，每个状态都有', f: R`u=\pi_k(\mathbf x)` },
      { t: '随机情形', d: '先对动作求期望，再取最小', f: R`V_k=\min_u\mathbb E_w[\ell+V_{k+1}]` },
      { t: '维数灾难', d: '格子数随维数指数增长', f: R`M^n` }
    ],
    read: [
      { b: 'bertsekas', s: '第 1 卷讲动态规划算法的部分', t: '看最优性原理和带扰动的倒推' },
      { b: 'sb', s: '讲动态规划（Dynamic Programming）的一章', t: '看同一套方程在马尔可夫决策过程里的写法' }
    ]
  });
})();
