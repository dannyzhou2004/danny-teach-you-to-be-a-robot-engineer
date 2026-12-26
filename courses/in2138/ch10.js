/* IN2138 第 10 章：扩张性与窄通道。链条：缝越窄越难 → 看得见多少 → ε → 瞭望点 → α 与 β → 一次撒中 → 一串球 → 定点数 → 改进取样 → 全部方法总账 */
(function () {
  const L = LIB_in2138, { fmt, clamp } = LA;
  const VIEW = { x: [-.15, 10.15], y: [-.15, 6.15] }, S0 = [.7, .8], G0 = [9.3, 5.2];
  const memo = {};
  const once = (k, f) => memo[k] || (memo[k] = f());
  const room = (g, W) => { g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); W.forEach(P => L.obst(g, P)); };
  const ends = g => { g.dot(...S0, { r: 8, c: 'blue', ring: 'white' }); g.dot(...G0, { r: 8, c: 'gold', ring: 'white' }); g.text(S0[0], S0[1], '起', { c: 'blue', bold: 1, dy: 20 }); g.text(G0[0], G0[1], '终', { c: 'gold', bold: 1, dy: 20 }); };
  const uni = (gap, n, seed) => once(['u', gap, n, seed].join(), () => { const W = L.gapW(gap), m = L.prm(W, { n, r: 1.8, seed }); return { m, q: L.query(m.V, m.E, S0, G0, W, 1.8) }; });
  const rate = (gap, n) => once('r' + gap + n, () => L.rate(L.gapW(gap), { n, r: 1.8 }, S0, G0, 40));

  /* L 形走廊：两条臂宽 1、长 3；a 是臂长 */
  const ELL = a => [[0, 0], [a, 0], [a, 1], [1, 1], [1, a], [0, a]];
  const inEll = (p, a) => p[0] >= 0 && p[1] >= 0 && p[0] <= a && p[1] <= a && (p[0] <= 1 || p[1] <= 1);
  const keep = (p, a) => { let q = [clamp(p[0], .02, a - .02), clamp(p[1], .02, a - .02)]; if (q[0] > 1 && q[1] > 1) { if (q[0] - 1 < q[1] - 1) q[0] = 1; else q[1] = 1; } return q; };
  const see = (q, P, n = 720) => {
    const out = [];
    const angs = LA.range(n, i => i * 2 * Math.PI / n).concat(...P.map(v => { const a = Math.atan2(v[1] - q[1], v[0] - q[0]); return [a - 1e-5, a, a + 1e-5]; })).map(a => Math.atan2(Math.sin(a), Math.cos(a))).sort((a, b) => a - b);
    angs.forEach(th => { const d = [Math.cos(th), Math.sin(th)]; let t = 1e9; P.forEach((a, i) => { const b = P[(i + 1) % P.length], e = [b[0] - a[0], b[1] - a[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-12) return; const w = [a[0] - q[0], a[1] - q[1]], u = (w[0] * e[1] - w[1] * e[0]) / den, v = (w[0] * d[1] - w[1] * d[0]) / den; if (u > 1e-9 && v >= -1e-9 && v <= 1 + 1e-9) t = Math.min(t, u); }); if (t < 1e8) out.push([q[0] + t * d[0], q[1] + t * d[1]]); });
    return out;
  };
  const area = P => Math.abs(LA.sum(P.map((a, i) => { const b = P[(i + 1) % P.length]; return a[0] * b[1] - b[0] * a[1]; }))) / 2;
  const EV = { x: [-.3, 3.3], y: [-.3, 3.3] };

  /* 按撒法取到恰好 n 个节点 */
  const sample = (W, n, seed, mode) => once(['s', W[0][2][1], n, seed, mode].join(), () => {
    const f = LA.rng(seed), V = [], jump = () => { const r = .5 * Math.sqrt(-2 * Math.log(1 - f())), t = 2 * Math.PI * f(); return [r * Math.cos(t), r * Math.sin(t)]; }; let tries = 0;
    while (V.length < n && tries < 2e5) {
      tries++; const q = [f() * 10, f() * 6];
      if (mode === 'uni' || (mode === 'mix' && V.length < n / 2)) { if (L.freeQ(q, W)) V.push(q); continue; }
      const d = jump(), q2 = [q[0] + d[0], q[1] + d[1]];
      if (!L.freeQ(q, W) && !L.freeQ(q2, W)) { const m = [(q[0] + q2[0]) / 2, (q[1] + q2[1]) / 2]; if (L.freeQ(m, W)) V.push(m); }
    }
    return { V, tries };
  });
  const mrate = (gap, mode) => once('m' + gap + mode, () => { let k = 0, t = 0; const W = L.gapW(gap); for (let s = 1; s <= 60; s++) { const m = sample(W, 100, s * 7 + 3, mode), c = L.connect(m.V, W, { r: 1.8 }); t += m.tries; if (L.query(m.V, c.E, S0, G0, W, 1.8).P) k++; } return [k, Math.round(t / 60)]; });
  const GAPS = { type: 'chips', k: 'gap', label: '缝宽', opts: [[1.2, '1.2'], [.8, '0.8'], [.4, '0.4']], val: .8 };

  RCI.chapter(10, {
    title: '扩张性与窄通道', en: 'Expansiveness and Narrow Passages',
    intro: {
      need: '第 8 章的撒点与路线图。概率里的"独立事件连乘"。',
      goals: ['说出窄通道为什么难', '对一个小空间算出 ε', '用"一串球"的办法估计需要多少点', '知道几种针对窄通道的取样办法']
    },
    steps: [
      {
        sec: 'A 窄门', title: '缝窄一半，会怎样',
        why: ['采样法最常见的失败就在窄处。', '先把现象量出来，再解释。', '日常：闭眼扔飞镖，很难扎进一道细缝｜工业现场：把零件插进夹具时规划器常超时'],
        q: '窄缝对撒点法影响有多大？',
        g: { q: '两间屋子靠一道缝相连，撒同样多的点建路线图。缝从 1.2 米缩到 0.4 米，查到路的成功率会怎样？', o: ['基本不变，撒的点数没变', '反而上升，路线更好确定', '明显下降，缝里难落到点'], a: 2, why: '路必须穿过缝，缝里或缝口要有节点。缝越小，均匀随机点落进去的机会越小。' },
        body: R`切换缝宽，拖撒点数。下方是 40 个种子里成功的次数。<br>撒 60 个点时，缝宽 1.2、0.8、0.4 米分别成功 25、20、11 次。加点能补回来，但缝越窄要加得越多。下面几步把"难"变成可以计算的量。`,
        bodyS: '往两间屋里扔豆子，要求豆子能从一间一直连到另一间。门越窄，门口越难落到豆子；多扔就行，但要扔多少？',
        one: '窄通道使需要的点数大增。', next: '能不能用一个数描述"空间好不好探"？',
        knobs: [GAPS, { k: 'n', label: '撒点数 n', min: 30, max: 240, step: 30, val: 60 }],
        scene: '2d', view: VIEW,
        draw(g, s) {
          const W = L.gapW(s.gap); room(g, W);
          if (s.locked) { g.text(7.6, 3, '缝有多宽？', { c: 'mut', bold: 1 }); ends(g); return; }
          const r = uni(s.gap, s.n, 2); L.drawMap(g, r.m, { r: 2.5 }); if (r.q.P) g.path(r.q.P, { c: 'green', w: 4 }); ends(g); s.st = rate(s.gap, s.n);
        },
        info: s => s.locked || s.st == null ? '' : '缝宽 ' + s.gap + '，n = ' + s.n + '：40 次里成功 <b>' + s.st + '</b> 次'
      },
      {
        sec: 'B 三个数', title: '站在一点能看见多少',
        why: ['连边靠直线，一个节点的用处取决于它看得见多大地方。', '"看得见"就是直线能连到。', '日常：路口的摄像头比墙角的管得宽｜工业现场：相机架设位置决定视野覆盖'],
        q: '一个构型"看得见"什么？',
        body: R`点 \(q\) 的<b>可见区域</b> \(V(q)\)：自由空间里能和 \(q\) 用无碰撞直线相连的所有点。<br>拖圆点在 L 形走廊里走。拐角附近几乎全看见；走到一条臂的尽头，另一条臂大部分看不见。空间总面积 5。`,
        bodyS: '在直角走廊里拿手电：站拐角，两条走廊都照得到；站一头尽头，另一条走廊只能照到一小角，甚至照不到。',
        one: '可见区域 = 能直线相连的部分。', next: '最差的位置能看见多少？',
        drag: '拖圆点',
        scene: '2d', view: EV,
        init(s) { s.p = [2.6, .2]; },
        draw(g, s) { const W = ELL(3); s.p = keep(s.p, 3); const V = see(s.p, W); g.poly(V, { fill: 'green', fa: .3, c: 'green', w: 1 }); g.poly(W, { c: 'gray', w: 2.5, fill: 'gray', fa: 0 }); g.handle('p', s.p, { c: 'blue', r: 10 }); s.st = area(V); },
        info: s => s.st ? '看得见面积 <b>' + fmt(s.st) + '</b> / 5 = ' + fmt(100 * s.st / 5, 0) + '%' : ''
      },
      {
        sec: 'B 三个数', title: 'ε：最差的点看见几成',
        why: ['用最坏情形描述整个空间。', '考试要能在小例子上算出它。', '日常：看一个场地有没有死角｜工业现场：评估传感器布置的最小覆盖率'],
        q: 'ε 怎么定义、怎么算？',
        g: { q: 'L 形走廊的两条臂不断加长，宽度不变。视野最差的那个点看得见的面积比例会趋向多少？', o: ['趋向一半，总能看见本臂', '趋向一成，拐角越来越远', '趋向零，尽头几乎看不到'], a: 0, why: '尽头的点至少看得见自己这条臂，而两条臂一样长，本臂约占总面积一半。' },
        body: R`若自由空间 \(F\) 里<b>每一点</b>的可见区域都至少占 \(F\) 的 \(\varepsilon\) 倍面积，就说 \(F\) 是 <b>ε-good</b>。取最大的那个 \(\varepsilon\)：<br>\[\varepsilon=\min_{q\in F}\frac{\mu(V(q))}{\mu(F)}\]<br>\(\mu\) 是面积（高维时是体积）。L 形里最差在臂的尽头内侧角（靠另一臂那一边的角）：只看见本臂，\(\varepsilon=3/5=0.6\)。拖臂长看它下降。`,
        bodyS: '全屋找视野最差的那个座位，看它能看到全屋的几成。这个比例就是 ε。走廊越长，尽头的人越吃亏。',
        one: 'ε 是最差点的可见比例。', next: '一个区域里，有没有人能看见区域外面？',
        ex: { q: R`L 形走廊两臂宽 1、臂长 5（含公共方格）。求 \(\varepsilon\)。`, s: [R`总面积 \(5+5-1=9\)`, '臂尽头内侧角只看见本臂，面积 5'], a: 'ε = 5/9 ≈ 0.56' },
        knobs: [{ k: 'a', label: '臂长', min: 2, max: 6, step: 1, val: 3 }],
        scene: '2d', view: { x: [-.5, 6.5], y: [-.5, 6.5] },
        draw(g, s) { const W = ELL(s.a), q = [s.a - .001, .999]; if (!s.locked) g.poly(see(q, W), { fill: 'orange', fa: .35, c: 'orange', w: 1 }); g.poly(W, { c: 'gray', w: 2.5, fill: 'gray', fa: 0 }); g.dot(...q, { r: 8, c: 'orange', ring: 'white' }); },
        info: s => s.locked ? '' : 'ε = 臂长 / (2·臂长 − 1) = ' + s.a + '/' + (2 * s.a - 1) + ' = <b>' + fmt(s.a / (2 * s.a - 1)) + '</b>'
      },
      {
        sec: 'B 三个数', title: '能带人走出去的瞭望点',
        why: ['只有 ε 还不够：两间大屋一扇小门，每个点也能看见近一半。', '关键是屋里有多少点能看见屋外。', '日常：房间里只有门口的人看得到走廊｜工业现场：狭缝装配时只有少数姿态能通向外面'],
        q: '怎样描述"从这块区域出得去"？',
        body: R`取自由空间的一块 \(S\)。它的 <b>β-瞭望集</b>（lookout）：\(S\) 中能看见外面部分 \(F\setminus S\) 至少 \(\beta\) 倍的点。<br>画面：\(S\) 是横臂（面积 3），外面是竖臂上段（面积 2）。拖 \(\beta\)，橙色是合格的点。要求越高，瞭望点越少。`,
        bodyS: '屋里的人，谁站的位置能看到屋外至少一半？只有靠门的那几位。他们是带大家出去的人。',
        one: '瞭望点：区域内能看见足够多外面的点。', next: '瞭望点占区域的几成？',
        knobs: [{ k: 'b', label: '要求 β', min: .25, max: 1, step: .25, val: .5 }],
        scene: '2d', view: EV,
        draw(g, s) {
          const W = ELL(3), C = once('lk', () => { const out = []; const up = [[0, 1], [1, 1], [1, 3], [0, 3]]; for (let x = .05; x < 3; x += .1) for (let y = .05; y < 1; y += .1) { let k = 0, n = 0; for (let ux = .05; ux < 1; ux += .1) for (let uy = 1.05; uy < 3; uy += .1) { n++; const t = (1 - y) / (uy - y), cx = x + (ux - x) * t; if (cx <= 1 + 1e-9 || x <= 1) k++; } out.push([x, y, k / n]); } return { out, up }; });
          g.poly(C.up, { fill: 'purple', fa: .2, c: 'purple', w: 1 }); let cnt = 0;
          C.out.forEach(([x, y, f]) => { const okk = f >= s.b - 1e-9; if (okk) cnt++; g.rect(x - .05, y - .05, .1, .1, { fill: okk ? 'orange' : 'blue', fa: okk ? .75 : .18, c: okk ? 'orange' : 'blue', w: .2, r: 0 }); });
          g.poly(W, { c: 'gray', w: 2.5, fill: 'gray', fa: 0 }); g.text(2.4, 1.25, 'S：横臂', { c: 'blue', bold: 1 }); g.text(1.55, 2.3, 'S 之外', { c: 'purple', bold: 1 }); s.st = cnt / C.out.length;
        },
        info: s => s.st != null ? '瞭望点约占 S 的 <b>' + fmt(100 * s.st, 0) + '%</b>（网格估算）' : ''
      },
      {
        sec: 'B 三个数', title: '三个数合起来：扩张性',
        why: ['理论结果用这三个数说话。', '知道含义即可，不必背证明。', '日常：好逛的商场死角少、出口多｜工业现场：说明书里"窄通道性能差"的理论依据'],
        q: '(ε, α, β)-扩张是什么意思？',
        body: R`Hsu、Latombe、Motwani（1997）的定义：\(F\) 是 <b>(ε, α, β)-扩张</b>的，如果<br>① \(F\) 是 ε-good；<br>② 对任意连通子集 \(S\)，其 β-瞭望集的面积至少是 \(\alpha\,\mu(S)\)。<br>三者描述的性质叫<b>扩张性</b>。都大时空间好探索：失败概率随节点数<b>指数下降</b>。任一个很小（窄通道），需要的节点就很多。`,
        bodyS: '三句话：没有人的视野太小；任何一片区域里，都有够多的人能看到外面；他们看到的外面也够多。三样都好，撒点就省心。',
        one: '三个数越大，采样规划越容易。', next: '能不能直接算需要多少点？',
        ex: {
          q: R`上一步的 \(S\)（横臂），\(\beta=0.5\)，瞭望点的面积约 1.25。\(S\) 面积 3。这个 \(S\) 给出的 \(\alpha\) 是多少？`,
          s: ['公共方格里的点看见全部外面，面积 1', '右侧还有一块三角形，面积 0.25', R`\(1.25/3\)`], a: '约 0.42。整个空间的 α 要对所有 S 取最坏值'
        },
        scene: '2d', view: VIEW,
        draw(g, s, t) { const W = L.gapW(.4), r = uni(.4, 120, 2); room(g, W); g.rect(0, 0, 4.6, 6, { fill: 'blue', fa: .1, c: 'blue', w: 1.5, r: 0 }); L.drawMap(g, r.m, { r: 2.5 }); g.text(2.3, 5.6, 'S：左屋', { c: 'blue', bold: 1 }); g.circle(4.6, 3, .55, { c: 'orange', w: 3 }); g.text(4.6, 3.95, '能看到右屋的只在门附近', { c: 'orange', bold: 1 }); }
      },
      {
        sec: 'C 算点数', title: '撒 n 次，一次都没中',
        why: ['要算点数，先算一个小区域被漏掉的概率。', '独立重复事件，连乘即可。', '日常：抽奖中奖率 1%，抽一百次仍可能不中｜工业现场：按可接受的失败率设采样上限'],
        q: '一个区域占总面积 p，撒 n 个点全没落进去的概率是多少？',
        body: R`每个点落进去的概率 \(p\)，落不进去是 \(1-p\)。\(n\) 个点独立：<br>\[P(\text{全没中})=(1-p)^n\le e^{-pn}\]<br>右边那个上界方便手算。拖 \(p\)、\(n\)。例：\(p=0.01\)，\(n=300\)，上界 \(e^{-3}\approx 0.05\)。`,
        bodyS: '往靶子里一个小圈扔豆子，圈占百分之一。扔三百颗，一颗都不进的机会大约只有二十分之一。',
        one: '漏掉概率不超过 e 的负 pn 次方。', next: '一条路要经过很多处窄地方呢？',
        knobs: [{ k: 'p', label: '区域占比 p', min: .005, max: .05, step: .005, val: .01, fmt: v => fmt(v, 3) }, { k: 'n', label: '点数 n', min: 50, max: 1000, step: 50, val: 300 }],
        scene: '2d', view: { x: [-.9, 5.4], y: [-.6, 3.5] },
        draw(g, s) {
          const X = n => n / 200, Y = v => v * 3;
          g.line(0, 0, 5, 0, { c: 'mut', w: 1.5 }); g.line(0, 0, 0, 3, { c: 'mut', w: 1.5 }); [0, .5, 1].forEach(v => g.text(-.3, Y(v), String(v), { c: 'mut', fs: 12 })); [250, 500, 750, 1000].forEach(v => g.text(X(v), -.25, String(v), { c: 'mut', fs: 12 })); g.text(2.5, -.52, '点数 n', { c: 'mut', fs: 12 }); g.text(1.6, 3.35, '全没中的概率', { c: 'mut', fs: 12 });
          g.path(LA.range(101, i => [X(i * 10), Y(Math.pow(1 - s.p, i * 10))]), { c: 'blue', w: 4 }); g.path(LA.range(101, i => [X(i * 10), Y(Math.exp(-s.p * i * 10))]), { c: 'orange', w: 2, dash: [6, 5] });
          g.dot(X(s.n), Y(Math.pow(1 - s.p, s.n)), { r: 7, c: 'blue', ring: 'white' });
        },
        info: s => '精确 (1−p)ⁿ = <b>' + fmt(Math.pow(1 - s.p, s.n), 4) + '</b>　上界 e⁻ᵖⁿ = ' + fmt(Math.exp(-s.p * s.n), 4)
      },
      {
        sec: 'C 算点数', title: '沿着路放一串小球',
        why: ['把"找到路"化成"几个小区域都撒中"。', '整个推导只用连乘和相加。', '日常：过河要每块垫脚石都在｜工业现场：按最小间隙估计规划难度'],
        q: '怎样从"路的间隙"推出失败概率？',
        body: R`设有一条长 \(L\) 的路，离障碍至少 \(\rho\)（间隙）。沿路每隔不超过 \(\rho/2\) 放圆心，画半径 \(\rho/2\) 的小球，共约 \(N=2L/\rho\) 个。<br>相邻两球各有一个节点时，它们的直线段在半径 \(\rho\) 的空球里，必然不撞（连接半径取 \(\ge 1.5\rho\)）。所以<br>\[P(\text{失败})\le N(1-p)^n\le N e^{-pn}\]<br>\(p\) 是一个小球占自由空间的比例。拖 \(\rho\)。`,
        bodyS: '沿着想走的路摆一串盘子，每个盘子里要接到至少一颗豆子。盘子小（路窄），就要多扔；盘子多（路长），出漏子的机会多一点。',
        one: '失败概率 ≤ 球数 × (1−p)ⁿ。', next: '反过来，给定失败率要撒多少点？',
        hard: R`对第 \(i\) 个球，没有节点落入的概率是 \((1-p)^n\)。任一球落空的概率不超过各球落空概率之和（并的界），故乘以 \(N\)。\(d\) 维时 \(p\propto\rho^d\)，间隙减半，\(p\) 变为 \(1/2^d\)。`,
        knobs: [{ k: 'r', label: '间隙 ρ', min: .4, max: 1.2, step: .2, val: .8, fmt: v => fmt(v, 1) }],
        scene: '2d', view: VIEW,
        draw(g, s) {
          const P = [[.8, 1], [3, 5], [5.5, 4.5], [6.5, 1.4], [9.2, 2.5]], len = L.pathLen(P), N = Math.ceil(len / (s.r / 2));
          g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); g.path(P, { c: 'green', w: 3 });
          let acc = 0, k = 0; for (let i = 1; i < P.length; i++) { const d = L.D(P[i - 1], P[i]); while (k <= N && k * len / N <= acc + d + 1e-9) { const u = (k * len / N - acc) / d, c = [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u]; g.circle(...c, s.r / 2, { fill: 'blue', fa: .18, c: 'blue', w: 1.5 }); if (k === 3) g.circle(...c, s.r, { c: 'orange', w: 2, dash: [5, 4] }); k++; } acc += d; }
          s.st = [len, N, Math.PI * s.r * s.r / 4 / 60];
        },
        info: s => s.st ? '路长 ' + fmt(s.st[0], 1) + '，球数约 ' + s.st[1] + '，每球占比 p ≈ <b>' + fmt(s.st[2], 4) + '</b>（场地面积按 60 计）' : ''
      },
      {
        sec: 'C 算点数', title: '要多少点才放心',
        why: ['把不等式解出 n，就能定采样上限。', '考试按这个手算。', '日常：想九成九抽中，至少抽多少次｜工业现场：给规划器设最大迭代数'],
        q: '要求失败概率不超过 δ，n 至少取多少？',
        g: { q: '平面里一条路的间隙从 1 米缩到 0.5 米，路长和失败上限不变。需要撒的点数大约变成原来的多少？', o: ['四倍出头，跟小球面积走', '两倍左右，跟间隙成反比', '十倍以上，按指数往上涨'], a: 0, why: '小球面积变为四分之一，p 变四分之一，点数约四倍；球数翻倍只进对数，再多一点。' },
        body: R`令 \(N e^{-pn}\le\delta\)，两边取对数：<br>\[n\ge\frac{\ln(N/\delta)}{p}\]<br>\(\delta\) 缩小十倍，只多加 \(\ln 10/p\approx 2.3/p\) 个点，很便宜；\(p\) 减半，点数<b>翻倍</b>，很贵。在平面里间隙减半，\(p\) 变四分之一，点数约四倍；\(d\) 维是 \(2^d\) 倍。`,
        bodyS: '想更保险，多扔一小把就够；可盘子要是小了一半，就得多扔好几倍。窄，才是真正的贵。',
        one: 'n ≥ ln(N/δ) / p。', next: '能不能不靠硬撒？',
        ex: {
          q: R`自由面积 31.4，间隙 \(\rho=1\)，路长 10，要求失败概率 \(\le 0.02\)。估计 \(n\)。给出 \(\pi\approx3.14\)，\(\ln 10\approx2.3\)。`,
          s: [R`\(p=\pi(0.5)^2/31.4=0.025\)`, R`\(N=2\times10/1=20\)`, R`\(\ln(20/0.02)=\ln 1000\approx 6.9\)`, R`\(n\ge 6.9/0.025\)`], a: 'n 约 276（π 和 ln 取了近似值；按精确值向上取整是 277，相差 1～2 都算对）'
        },
        knobs: [{ type: 'chips', k: 'd', label: '失败上限 δ', opts: [[.1, '0.1'], [.01, '0.01'], [.001, '0.001']], val: .01 }, { k: 'r', label: '间隙 ρ', min: .25, max: 1, step: .25, val: .5, fmt: v => fmt(v, 2) }],
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        draw(g, s) {
          if (s.locked) { [[1, 1.6], [.5, 4.9]].forEach(([w, y]) => { g.line(1, y - w, 9, y - w, { c: 'gray', w: 6 }); g.line(1, y, 9, y, { c: 'gray', w: 6 }); g.line(1, y - w / 2, 9, y - w / 2, { c: 'green', w: 2, dash: [6, 5] }); g.text(5, y + .35, '间隙 ' + w + ' m', { c: 'mut', bold: 1 }); }); return; }
          const rows = [1, .75, .5, .25];
          rows.forEach((r, i) => { const p = Math.PI * r * r / 4 / 50, N = Math.ceil(20 / r), n = Math.ceil(Math.log(N / s.d) / p), y = 4.8 - i * 1.2, on = r === s.r; g.text(1.2, y, 'ρ = ' + r, { c: on ? 'ink' : 'mut', bold: 1 }); g.rect(2.4, y - .3, Math.max(.06, 5.4 * n / 11600), .6, { fill: on ? 'orange' : 'gray', fa: .55, c: 'gray' }); g.text(9, y, 'n ≥ ' + n, { c: on ? 'orange' : 'mut', bold: 1 }); });
          g.text(5, .2, '自由面积 50，路长 10', { c: 'mut', fs: 13 });
        }
      },
      {
        sec: 'D 改进与总', title: '把点撒到缝里去',
        why: ['间隙改不了，分布可以改。', '不同取样办法的代价不同。', '日常：找门要沿墙摸，不在屋中央乱走｜工业现场：装配任务常手工给几个关键中间姿态'],
        q: '有什么办法专门对付窄通道？',
        body: R`<b>桥测试</b>（bridge test）：两个相距很近的点<b>都撞</b>，而中点不撞，保留中点。它专挑夹缝。单用时大屋里没点、连不成网，所以和均匀点<b>对半混合</b>。<br>画面各取 100 个节点，60 个种子。缝 0.4 时混合 53 次成功，均匀 35 次；缝 0.8 时为 55 和 51，差不多。代价：找到一个桥点要试很多次。`,
        bodyS: '两脚都踩进墙里、身子却在空处，那一定是站在缝中间。专门找这种位置插旗，再配合四处撒的旗。',
        one: '桥测试混合均匀取样，对窄缝有效。', next: '所有方法放在一张表上看。',
        knobs: [{ type: 'chips', k: 'mode', label: '撒法', opts: [['uni', '均匀'], ['mix', '一半桥测试']], val: 'mix' }, Object.assign({}, GAPS, { val: .4 })],
        scene: '2d', view: VIEW,
        draw(g, s) {
          const W = L.gapW(s.gap), m = sample(W, 100, 17, s.mode), c = once('c9' + s.mode + s.gap, () => L.connect(m.V, W, { r: 1.8 })), q = L.query(m.V, c.E, S0, G0, W, 1.8);
          room(g, W); L.drawMap(g, { V: m.V, E: c.E }, { r: 3 }); if (q.P) g.path(q.P, { c: 'green', w: 4 }); ends(g); s.st = mrate(s.gap, s.mode);
        },
        info: s => s.st ? '60 个种子成功 <b>' + s.st[0] + '</b> 次；平均每次尝试 ' + s.st[1] + ' 回才凑满 100 节点' : ''
      },
      {
        sec: 'D 改进与总', title: '到目前为止的全部方法',
        why: ['规划部分到此结束。', '考试常问给定系统该选哪种。', '日常：按天气、路程挑交通工具｜工业现场：先看地图有没有、维数多高、要不要最短'],
        q: '怎样按任务选规划方法？',
        body: R`<table><tr><th>方法</th><th>要地图</th><th>完备</th><th>最优</th></tr><tr><td>Bug</td><td>否</td><td>是</td><td>否</td></tr><tr><td>波前</td><td>是</td><td>分辨率</td><td>格子上</td></tr><tr><td>可见图</td><td>是</td><td>是</td><td>平面最短</td></tr><tr><td>Voronoi、单元分解</td><td>是</td><td>是</td><td>否</td></tr><tr><td>势场</td><td>局部可</td><td>否</td><td>否</td></tr><tr><td>PRM、RRT</td><td>检测器</td><td>概率</td><td>否</td></tr><tr><td>RRT*</td><td>检测器</td><td>概率</td><td>渐近</td></tr></table>先问：有地图吗、几维、要不要保证、查几次。`,
        bodyS: '没地图用 Bug；平面又要最短用可见图；要离墙远用 Voronoi；关节多用撒点法；实时避让可加势场。',
        one: '按地图、维数、保证、次数来选。', next: '可机器人连自己在哪都测不准呢？',
        note: '"完备""最优"都指理论模型准确时。Voronoi 与单元分解的结论限本课讲的二维多边形情形。',
        scene: '2d', view: VIEW,
        draw(g, s, t) { const r = uni(.8, 150, 2), W = L.gapW(.8); room(g, W); L.drawMap(g, r.m, { r: 2.5 }); if (r.q.P) g.path(r.q.P, { c: 'green', w: 4 }); ends(g); }
      }
    ],
    quiz: [
      { q: 'ε-good 说的是什么？', o: ['障碍总面积占比不超过 ε', '任意两点距离都小于 ε', '任一点可见区域占比够大', '每条边长度不超过固定值'], a: 2, e: '最差点的可见比例至少为 ε。' },
      { q: 'β-瞭望集里的点有什么特点？', o: ['是区域里最早取到的点', '可见区域完全落在区内', '能看见区域外足够大部分', '离区域边界距离最远'], a: 2, e: '它们能把搜索带出当前区域。' },
      { q: '撒 n 个点全部漏掉占比 p 的区域，概率是多少？', o: ['(1 − p)ⁿ', 'p 乘以 n', '1 − pⁿ', 'pⁿ'], a: 0, e: '独立事件连乘。' },
      { q: '失败概率上限从 0.01 收紧到 0.001，所需点数怎样变？', o: ['变成原来的整整两倍', '固定减少约 2.3/p 个', '变成原来的十倍之多', '固定增加约 2.3/p 个'], a: 3, e: '只在对数里多一个 ln10。' },
      { q: '6 维构型空间里间隙减半，每个小球占的比例大约变成原来的几分之一？', o: ['约六分之一，和维数成比例', '约十二分之一，是两倍的维数', '约二分之一，和间隙成正比', '约六十四分之一，是二的六次方'], a: 3, e: 'd 维球的体积与半径的 d 次方成正比。' },
      { q: '桥测试保留哪种点？', o: ['两端都撞而中点空的中点', '两端都空而中点撞的中点', '一端撞一端空时的空端点', '离最近障碍最远处的点位'], a: 0, e: '这种情形只在夹缝里常见。' }
    ],
    drills: [
      { en: R`L-shaped corridor, both arms of width 1 and length 4 (the corner square counted in both). Sketch the worst point and compute ε.`, q: 'L 形走廊两臂宽 1、长 4（公共方格两臂都含）。画出最差点并求 ε。', s: ['面积 4+4−1 = 7', '臂尽头内侧角只看见本臂，面积 4'], a: 'ε = 4/7' },
      { en: R`A region covers 2% of free space. How many uniform samples so that the probability of missing it is at most about e^-4?`, q: '某区域占自由空间 2%。撒多少点，漏掉它的概率不超过约 e 的 −4 次方？', s: [R`要 \(pn\ge4\)`, R`\(n\ge 4/0.02\)`], a: '200' },
      { en: R`Free area 62.8, path length 5, clearance 2, δ = 0.01. Estimate n (π ≈ 3.14, ln 10 ≈ 2.3, ln 5 ≈ 1.6).`, q: '自由面积 62.8，路长 5，间隙 2，δ=0.01。估计 n（π≈3.14，ln10≈2.3，ln5≈1.6）。', s: [R`\(p=\pi\cdot1^2/62.8=0.05\)`, R`\(N=2\times5/2=5\)`, R`\(\ln(5/0.01)=\ln 500=\ln5+2\ln10\approx6.2\)`, R`\(n\ge6.2/0.05\)`], a: 'n 约 124（用给定近似值算；按精确值向上取整是 125，相差 1～2 都算对）' },
      { en: R`Explain why two large rooms joined by a tiny door can have large ε but small α or β.`, q: '为什么"两间大屋加一扇小门"ε 可以不小，α 或 β 却很小？', s: ['任一点至少看得见自己那间屋，约一半面积', '但能看见另一屋大片地方的点只在门口很小一块'], a: 'ε 约 1/2；S 取一间屋时瞭望点极少' }
    ],
    summary: [
      { t: 'ε', d: '最差点可见比例', f: '\\varepsilon=\\min_q \\mu(V(q))/\\mu(F)' },
      { t: 'β 与 α', d: '瞭望点看外面的比例；瞭望点占区域的比例', f: '' },
      { t: '漏掉概率', d: '独立撒点连乘', f: '(1-p)^n\\le e^{-pn}' },
      { t: '球覆盖', d: '失败不超过球数乘漏掉概率', f: 'N(1-p)^n' },
      { t: '点数', d: '收紧 δ 便宜，缝变窄昂贵', f: 'n\\ge \\ln(N/\\delta)/p' },
      { t: '改进', d: '桥测试、贴障碍取样，混合均匀', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 7 章 Sampling-Based Algorithms', t: '读 PRM 分析和扩张性' },
      { b: 'lavalle', s: '第 5 章', t: '按索引查 narrow passage' }
    ]
  });
})();
