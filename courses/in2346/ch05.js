/* IN2346 第 5 章：优化器。小批量噪声 → 山谷里的 SGD → 动量、Nesterov → RMSProp、Adam、AdamW → 二阶方法 → 赛跑 */
(function () {
  const { fmt, clamp, range, rng } = LA, L = LIB_in2346, n2 = L.n;
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };

  /* —— 小批量：400 个样本各自给出的梯度，平均值就是整批梯度 —— */
  const G = (() => { const r = rng(11); return range(400, () => 2 + r.n(0, 4)); })();
  const FULL = G.reduce((a, b) => a + b, 0) / G.length;
  const batchMeans = (B, K, seed) => { const r = rng(seed); return range(K, () => { let s = 0; for (let i = 0; i < B; i++) s += G[Math.floor(r() * G.length)]; return s / B; }); };
  const std = a => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
  const hist = (g, B, o) => {
    const vals = batchMeans(B, 600, 31), bins = range(48, () => 0);
    vals.forEach(v => { const k = Math.floor((v + 10) / 24 * 48); if (k >= 0 && k < 48) bins[k]++; });
    const top = Math.max(...bins);
    const P = L.plot(g, { x: 1.6, y: o.y, w: 11.6, h: o.h, xr: [-10, 14], yr: [0, 1.1], xt: [-8, -4, 0, 4, 8, 12], title: o.title });
    bins.forEach((n, k) => { if (n) g.rect(P.X(-10 + k * .5), P.Y(0), 11.6 / 48 * .9, n / top * o.h / 1.1, { fill: 'blue', fa: .75, c: null, r: 0 }); });
    g.line(P.X(FULL), o.y, P.X(FULL), o.y + o.h, { c: 'gold', w: 2.5 });
    return std(vals);
  };

  /* —— 窄长山谷 E = (x² + 20y²)/2 —— */
  const grad = p => [p[0], 20 * p[1]];
  const loss = p => .5 * (p[0] * p[0] + 20 * p[1] * p[1]);
  const START = [-8, 2];
  const descend = (kind, lr, beta, steps) => {
    let p = START.slice(), v = [0, 0];
    const path = [p.slice()];
    for (let t = 1; t <= steps; t++) {
      const at = kind === 'nag' ? [p[0] - lr * beta * v[0], p[1] - lr * beta * v[1]] : p;
      const g = grad(at);
      v = [beta * v[0] + g[0], beta * v[1] + g[1]];
      p = [p[0] - lr * v[0], p[1] - lr * v[1]];
      path.push(p.slice());
    }
    return path;
  };
  const adamPath = (lr, steps) => {
    let p = START.slice(); const m = [0, 0], v = [0, 0], path = [p.slice()];
    for (let t = 1; t <= steps; t++) {
      const g = grad(p);
      p = p.map((x, i) => { m[i] = .9 * m[i] + .1 * g[i]; v[i] = .999 * v[i] + .001 * g[i] * g[i]; return x - lr * (m[i] / (1 - .9 ** t)) / (Math.sqrt(v[i] / (1 - .999 ** t)) + 1e-8); });
      path.push(p.slice());
    }
    return path;
  };
  const valley = (g, o = {}) => {
    const P = L.plot(g, { x: 1.2, y: 1.2, w: 12.4, h: 7.6, xr: [-9.5, 9.5], yr: [-3, 3], xt: [-8, -4, 0, 4, 8], yt: [-2, 0, 2], xl: 'w₁（缓）', yl: 'w₂（陡）', ...o });
    [1, 5, 14, 32, 56].forEach(c => P.path(range(121, i => { const a = i / 120 * Math.PI * 2; return [Math.sqrt(2 * c) * Math.cos(a), Math.sqrt(2 * c / 20) * Math.sin(a)]; }), { c: 'line', w: 1.2 }));
    P.dot(0, 0, { r: 6, c: 'green' });
    return P;
  };
  const trail = (P, path, c, upto) => { const q = path.slice(0, upto + 1); P.path(q, { c, w: 2.2 }); q.forEach(([x, y]) => P.dot(x, y, { r: 2.6, c })); const e = q[q.length - 1]; P.dot(e[0], e[1], { r: 6, c, ring: 'white', w: 1.5 }); };

  /* —— Adam 第一步 —— */
  const first = (gr, lr = .001) => { const m = .1 * gr, v = .001 * gr * gr, mh = m / .1, vh = v / .001; return { m, v, mh, vh, step: lr * mh / (Math.sqrt(vh) + 1e-8), raw: lr * m / (Math.sqrt(v) + 1e-8) }; };

  /* —— 权重衰减：两个权重，一个常有数据梯度，一个没有 —— */
  const decayRun = adamw => {
    const lr = .01, lam = .1, r = rng(5);
    let w = [1, 1]; const m = [0, 0], v = [0, 0], hist2 = [[1, 1]];
    for (let t = 1; t <= 100; t++) {
      const data = [r.n(0, 5), 0];
      w = w.map((x, i) => {
        const gr = data[i] + (adamw ? 0 : lam * x);
        m[i] = .9 * m[i] + .1 * gr; v[i] = .999 * v[i] + .001 * gr * gr;
        const step = lr * (m[i] / (1 - .9 ** t)) / (Math.sqrt(v[i] / (1 - .999 ** t)) + 1e-8);
        return (adamw ? x * (1 - lr * lam) : x) - step;
      });
      hist2.push(w.slice());
    }
    return hist2;
  };

  /* —— 赛跑：小网络分两条螺旋，三个优化器同样的起点和同样的批 —— */
  const DATA = (() => { const r = rng(17), D = []; for (let c = 0; c < 2; c++) for (let i = 0; i < 50; i++) { const t = .35 + i / 50 * 2.6, a = t * 2.6 + c * Math.PI; D.push([t * Math.cos(a) + r.n(0, .06), t * Math.sin(a) + r.n(0, .06), c]); } return D; })();
  const SIZES = [2, 8, 8, 1];
  const makeNet = () => { const r = rng(3); const P = []; for (let k = 0; k < 3; k++) for (let i = 0; i < SIZES[k + 1]; i++) { for (let j = 0; j < SIZES[k]; j++) P.push(r.n(0, 1.2 / Math.sqrt(SIZES[k]))); P.push(r.n(0, .5)); } return P; };
  const passNet = (P, x, gOut, y) => {
    const A = [x]; let o = 0; const off = [];
    for (let k = 0; k < 3; k++) { off.push(o); const n = SIZES[k], out = []; for (let i = 0; i < SIZES[k + 1]; i++) { let z = P[o + n]; for (let j = 0; j < n; j++) z += P[o + j] * A[k][j]; out.push(k === 2 ? LA.sigmoid(z) : Math.tanh(z)); o += n + 1; } A.push(out); }
    const prob = A[3][0];
    if (gOut) {
      let d = [prob - y];
      for (let k = 2; k >= 0; k--) {
        const n = SIZES[k];
        d.forEach((di, i) => { const base = off[k] + i * (n + 1); gOut[base + n] += di; for (let j = 0; j < n; j++) gOut[base + j] += di * A[k][j]; });
        if (k > 0) d = A[k].map((a, j) => d.reduce((s, di, i) => s + P[off[k] + i * (n + 1) + j] * di, 0) * (1 - a * a));
      }
    }
    return prob;
  };
  const netLoss = P => DATA.reduce((s, p) => { const q = clamp(passNet(P, [p[0], p[1]]), 1e-9, 1 - 1e-9); return s - (p[2] ? Math.log(q) : Math.log(1 - q)); }, 0) / DATA.length;
  const RACE = ['sgd', 'mom', 'adam'];
  const raceInit = () => ({ t: 0, r: rng(41), nets: RACE.map(makeNet), m: RACE.map(() => null), v: RACE.map(() => null), curve: RACE.map(() => [[0, netLoss(makeNet())]]) });
  const raceStep = R => {
    R.t++;
    const batch = range(16, () => DATA[Math.floor(R.r() * DATA.length)]);
    RACE.forEach((kind, a) => {
      const P = R.nets[a], gr = P.map(() => 0);
      batch.forEach(p => passNet(P, [p[0], p[1]], gr, p[2]));
      if (!R.m[a]) { R.m[a] = P.map(() => 0); R.v[a] = P.map(() => 0); }
      const m = R.m[a], v = R.v[a], t = R.t;
      for (let i = 0; i < P.length; i++) {
        const g = gr[i] / 16;
        if (kind === 'sgd') P[i] -= .2 * g;
        else if (kind === 'mom') { m[i] = .9 * m[i] + g; P[i] -= .05 * m[i]; }
        else { m[i] = .9 * m[i] + .1 * g; v[i] = .999 * v[i] + .001 * g * g; P[i] -= .03 * (m[i] / (1 - .9 ** t)) / (Math.sqrt(v[i] / (1 - .999 ** t)) + 1e-8); }
      }
      if (t % 10 === 0) R.curve[a].push([t, netLoss(P)]);
    });
  };

  RCI.chapter(5, {
    title: '优化器', en: 'Optimizers',
    intro: {
      need: '第 4 章的梯度和学习率。平方根和指数第一次用到时现讲。学完本章，机器人能挑一种合适的更新办法，让训练又快又稳。',
      goals: ['说清批量大小怎样影响梯度的噪声', '手算两步动量更新', '手算带偏差修正的 Adam 第一步', '说出 AdamW 改了什么', '解释二阶方法为什么很少用']
    },
    steps: [
      {
        sec: 'A 小批量', title: '只看一部分数据',
        why: ['训练数据动辄几十万条，每走一步都看完太慢。', '随手抽一小批算梯度，方向大致就对。', '日常：尝一勺汤判断整锅咸淡｜工业现场：抽检几个零件估计整批质量'],
        q: '不看全部数据，梯度还能用吗？',
        body: '整批梯度是每个样本梯度的平均。只抽 \\(B\\) 个样本求平均，叫<b>小批量</b>（mini-batch）梯度，\\(B\\) 叫<b>批量大小</b>（batch size）。它是整批梯度的一个估计：平均下来没有偏，但每次都有抖动。<br>金色竖线是 400 个样本的整批梯度。切换 \\(B\\)，看 600 次抽取的结果落在哪里。',
        bodyS: '民意调查：问 1 个人，答案东倒西歪；问几十个人，结果就接近全体的看法。问得越多越稳，也越费时间。',
        one: '小批量梯度是整批梯度的带噪声估计。', next: '批量加大，抖动能缩小多少？',
        ex: { q: '4 个样本的梯度是 1、5、−2、4。整批梯度是多少？只抽前两个呢？', s: ['整批：\\((1+5-2+4)/4=2\\)', '前两个：\\((1+5)/2=3\\)'], a: '整批 2，这一批估成 3' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'B', label: '批量大小 B', opts: [[1, '1'], [4, '4'], [16, '16'], [64, '64']], val: 1 }],
        draw(g, s) { s.sd = hist(g, s.B, { y: 1.8, h: 7, title: '一批算出的梯度落在哪里' }); },
        info: s => `600 批的标准差（抖动幅度）约 <b>${fmt(std(batchMeans(s.B, 600, 31)), 2)}</b>；整批梯度 ${fmt(FULL, 2)}`
      },
      {
        sec: 'A 小批量', title: '批量放大四倍',
        g: { q: '批量从 4 放大到 16（四倍），梯度的抖动幅度大约怎样？', o: ['缩小到原来的一半左右', '缩小到原来的四分之一左右', '基本保持原样，看不出变化'], a: 0, why: 'B 个独立样本求平均，标准差按 1/√B 缩小。√4 = 2，所以减半。' },
        why: ['批量越大，一步越贵。', '要知道多花的算力换来多少稳定。', '日常：做调查前先定要问多少人｜工业现场：定一个零件要量几次'],
        q: '抖动随批量大小按什么规律缩小？',
        body: '\\(B\\) 个独立样本的平均值，标准差是\\[\\frac{\\sigma}{\\sqrt B}\\]\\(\\sigma\\) 是单个样本梯度的标准差（标准差：数值偏离平均值的典型幅度；\\(\\sqrt B\\) 是"自己乘自己等于 \\(B\\)"的数）。计算量随 \\(B\\) 成倍增加，抖动只随 \\(\\sqrt B\\) 减小。上下两个直方图比较 \\(B=4\\) 和放大后的批量。',
        bodyS: '付四倍的钱，只买到两倍的稳。所以实际训练常用几十到几百的批量，而不是把全部数据塞进一步。',
        one: '抖动按 1/√B 缩小，批量四倍抖动减半。', next: '就算梯度算得准，走的路线一定好吗？',
        ex: { q: '单样本梯度标准差是 4。批量 64 时抖动多大？', s: ['\\(\\sqrt{64}=8\\)', '\\(4/8\\)'], a: '0.5' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'B', label: '对比的批量', opts: [[16, '16'], [64, '64']], val: 16 }],
        draw(g, s) {
          hist(g, 4, { y: 6, h: 3.2, title: 'B = 4' });
          if (s.locked) { g.text(7.4, 2.6, '？', { fs: 42, bold: 1 }); return; }
          hist(g, s.B, { y: 1, h: 3.2, title: `B = ${s.B}` });
        },
        info: s => s.locked ? '' : `标准差：B=4 时 ${fmt(std(batchMeans(4, 600, 31)), 2)}，B=${s.B} 时 <b>${fmt(std(batchMeans(s.B, 600, 31)), 2)}</b>`
      },
      {
        sec: 'B 动量', title: '窄长的山谷',
        why: ['不同权重的坡度常常差很多倍。', '同一个学习率要同时照顾陡方向和缓方向。', '日常：在窄胡同里推大车，左右磕碰却走不快｜工业现场：刚度差异大的系统，控制增益很难兼顾'],
        q: '各方向陡缓悬殊时，梯度下降走得怎样？',
        body: '损失\\[E=\\tfrac12\\left(w_1^2+20\\,w_2^2\\right)\\]等高线是扁椭圆：\\(w_2\\) 方向陡 20 倍。陡方向限制了学习率（超过 0.1 会发散），缓方向因此走得很慢，路线还左右折返。<br>切换学习率看 30 步的轨迹。用小批量时只是再叠上抖动。',
        bodyS: '一条又窄又长的水槽，球在两壁之间来回弹，顺着槽底前进得却很慢。步子迈大一点，直接弹出槽外。',
        one: '陡缓悬殊时，普通梯度下降会来回折返。', next: '能不能把来回抵消掉、把一致的方向攒起来？',
        ex: { q: '从 \\(w=(-8,2)\\)，学习率 0.05 走一步，到哪？', s: ['梯度 \\((-8,\\ 40)\\)', '\\((-8+0.4,\\ 2-2)\\)'], a: '\\((-7.6,\\ 0)\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'lr', label: '学习率', opts: [[.02, '0.02'], [.05, '0.05'], [.095, '0.095'], [.105, '0.105']], val: .095 }],
        draw(g, s, t) { const P = valley(g); trail(P, descend('sgd', s.lr, 0, 30), 'blue', Math.min(30, Math.floor(t * 8))); },
        info: s => { const p = descend('sgd', s.lr, 0, 30)[30]; return loss(p) > loss(START) ? '30 步后离得更远了：发散' : `30 步后损失 <b>${fmt(loss(p), 3)}</b>（起点 72）`; }
      },
      {
        sec: 'B 动量', title: '给更新加惯性',
        why: ['来回折返的分量正负相消，一直同向的分量应当累积。', '动量几乎不增加计算，用得非常广。', '日常：推秋千每次顺势加一把｜工业现场：低通滤波保留趋势、压掉抖动'],
        q: '动量更新怎么算？',
        body: '<b>动量</b>（momentum）多存一个量 \\(v\\)（速度）：\\[v\\leftarrow\\beta v+\\nabla E,\\qquad w\\leftarrow w-\\eta v\\]\\(\\nabla E\\) 读作"E 的梯度"，\\(\\beta\\) 常取 0.9（学习率要配着调小）。梯度一直朝一个方向时，\\(v\\) 越攒越大，最多放大到 \\(1/(1-\\beta)\\) 倍；来回变号的部分互相抵消。图里学习率取得偏大，\\(\\beta=0\\) 时左右来回跳。切换 \\(\\beta\\) 比较。',
        bodyS: '像一个有分量的球：一直朝一边的下坡越滚越快，一左一右的推力抵掉一部分。\\(\\beta\\) 是"记得多少刚才的速度"：0 时球在两壁间来回跳，0.5 时很快稳下来；0.9 记得太多，球收不住，照样大幅摆动。',
        one: '动量：速度是梯度的指数累积。', next: '球冲得快了容易过头，能不能先往前看一眼？',
        ex: { q: '一个权重，两步梯度都是 4，\\(\\beta=0.9,\\ \\eta=0.1\\)，\\(v\\) 从 0 开始。两步各挪多少？', s: ['第一步：\\(v=4\\)，挪 \\(-0.4\\)', '第二步：\\(v=0.9\\times4+4=7.6\\)，挪 \\(-0.76\\)'], a: '−0.4 和 −0.76' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'beta', label: 'β', opts: [[0, '0'], [.5, '0.5'], [.9, '0.9']], val: .5 }],
        draw(g, s, t) { const P = valley(g); trail(P, descend('sgd', .095, s.beta, 40), 'orange', Math.min(40, Math.floor(t * 10))); },
        info: s => `学习率 0.095，40 步后损失 <b>${fmt(loss(descend('sgd', .095, s.beta, 40)[40]), 3)}</b>`
      },
      {
        sec: 'B 动量', title: '先看一步再算梯度',
        why: ['动量会带着球冲过谷底。', '在"即将到达的位置"算梯度，可以提早刹车。', '日常：骑车看前方路面，不只看车轮下｜工业现场：前馈控制提前补偿'],
        q: 'Nesterov 动量和普通动量差在哪？',
        body: '<b>Nesterov 动量</b>只改一处：梯度不在当前位置算，而在按惯性先走到的位置算。\\[v\\leftarrow\\beta v+\\nabla E(w-\\eta\\beta v),\\quad w\\leftarrow w-\\eta v\\]快冲过头时，前方的梯度已经反向，刹车更早。图里橙色是普通动量，绿色是 Nesterov。PyTorch 的 <code>SGD(..., momentum=0.9, nesterov=True)</code> 用的是一个等价改写的形式。',
        bodyS: '开车时盯着前面十几米：看到要拐弯就先松油门，而不是到了弯心才反应。',
        one: 'Nesterov：在惯性落点处取梯度，提早修正。', next: '动量解决方向问题；陡缓差异还能怎样直接处理？',
        note: 'PyTorch 文档写明它的 Nesterov 公式依据 Sutskever 等人 2013 年的论文，写法和上式不完全相同。本课没有运行这段代码。',
        ex: { q: '\\(w=1,\\ v=2,\\ \\beta=0.9,\\ \\eta=0.1\\)。Nesterov 在哪一点算梯度？', s: ['\\(w-\\eta\\beta v=1-0.1\\times0.9\\times2\\)'], a: '0.82' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'lr', label: '学习率', opts: [[.01, '0.01'], [.02, '0.02'], [.04, '0.04']], val: .02 }],
        draw(g, s, t) { const P = valley(g), k = Math.min(40, Math.floor(t * 10)); trail(P, descend('sgd', s.lr, .9, 40), 'orange', k); trail(P, descend('nag', s.lr, .9, 40), 'green', k); },
        info: s => `40 步后损失：动量 ${fmt(loss(descend('sgd', s.lr, .9, 40)[40]), 3)}，Nesterov <b>${fmt(loss(descend('nag', s.lr, .9, 40)[40]), 3)}</b>`
      },
      {
        sec: 'C 自适应', title: '每个方向各调步长',
        g: { q: '两个方向的梯度是 10 和 0.1。各自除以自己梯度大小的估计之后，第一步走的距离怎样？', o: ['两个方向几乎一样长', '陡方向仍长一百倍', '缓方向反过来长一百倍'], a: 0, why: '每个方向都除以自己的梯度量级，大小约掉了，只剩下符号。' },
        why: ['陡方向梯度大、缓方向梯度小。', '看看能不能让不同的参数走不同大小的步子。', '日常：合唱团里有人嗓门大、有人嗓门小｜工业现场：各传感器通道的信号强弱不同'],
        q: '能不能给每个参数单独的步长？',
        body: '<b>RMSProp</b> 为每个参数记一个梯度平方的滑动平均 \\(s\\)：\\[s\\leftarrow\\alpha s+(1-\\alpha)g^2,\\qquad w\\leftarrow w-\\eta\\frac{g}{\\sqrt s+\\varepsilon}\\]\\(\\sqrt s\\) 是这个参数近来梯度的典型大小；\\(\\varepsilon\\) 是很小的数，防止除以 0。除完以后，大梯度和小梯度走的步子差不多。切换两个梯度看。',
        bodyS: '每个人按自己平时的音量校准：平时大声的人，这次大声不算什么；平时小声的人，一点动静就很显著。',
        one: 'RMSProp：梯度除以自己的均方根。', next: '再加上动量，就是最常用的 Adam。',
        ex: { q: '\\(\\alpha=0.9\\)，\\(s=0\\)，\\(g=10\\)。第一步的 \\(g/\\sqrt s\\) 是多少？', s: ['\\(s=0.1\\times100=10\\)', '\\(10/\\sqrt{10}\\approx3.16\\)'], a: '约 3.16' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'g1', label: '陡方向梯度', opts: [[10, '10'], [100, '100']], val: 10 }, { type: 'chips', k: 'g2', label: '缓方向梯度', opts: [[.1, '0.1'], [1, '1']], val: .1 }],
        draw(g, s) {
          const rows = [['陡方向', s.g1, 7], ['缓方向', s.g2, 3.6]];
          g.text(5.2, 9.3, '原始梯度', { bold: 1 }); g.text(11, 9.3, '除以均方根后', { bold: 1 });
          rows.forEach(([name, gr, y]) => {
            g.text(1.2, y, name, { bold: 1 });
            g.rect(2.8, y - .5, Math.max(.06, gr / 100 * 5.4), 1, { fill: 'blue', fa: .8, c: null, r: 2 }); g.text(5.4, y - 1.1, String(gr), { c: 'blue', bold: 1, bg: false });
            if (s.locked) { g.text(11, y, '？', { fs: 30, bold: 1 }); return; }
            const step = gr / (Math.sqrt(.1 * gr * gr) + 1e-8);
            g.rect(9.2, y - .5, step, 1, { fill: 'green', fa: .8, c: null, r: 2 }); g.text(9.2 + step / 2, y - 1.1, fmt(step, 2), { c: 'green', bold: 1, bg: false });
          });
        },
        info: s => s.locked ? '' : `两个方向除完都是 ${fmt(1 / Math.sqrt(.1), 2)}（第一步，α = 0.9）`
      },
      {
        sec: 'C 自适应', title: 'Adam 的第一步',
        g: { q: 'Adam 学习率 0.001。第一步时，梯度是 200 的参数和梯度是 0.02 的参数各挪多少？', o: ['都约 0.001', '一个 0.2，一个 0.00002', '都约 0.2'], a: 0, why: '修正以后第一步是 η·g/|g|，只和符号有关，大小约等于学习率。' },
        why: ['Adam 把动量和逐参数缩放合在一起。', '考试常让手算第一步，含偏差修正。', '日常：刚开学只有一次成绩，平均分要按一次来算｜工业现场：滤波器刚上电时输出偏低，需要补偿'],
        q: 'Adam 的偏差修正是做什么的？',
        body: '<b>Adam</b> 记两个滑动平均：\\[m\\leftarrow\\beta_1m+(1-\\beta_1)g,\\quad v\\leftarrow\\beta_2v+(1-\\beta_2)g^2\\]两者从 0 开始，头几步明显偏小，所以除回去（\\(t\\) 是步数）：\\[\\hat m=\\frac{m}{1-\\beta_1^t},\\ \\hat v=\\frac{v}{1-\\beta_2^t},\\ w\\leftarrow w-\\eta\\frac{\\hat m}{\\sqrt{\\hat v}+\\varepsilon}\\]默认 \\(\\beta_1=0.9,\\ \\beta_2=0.999\\)。切换 \\(g\\) 看第一步每个量。',
        bodyS: '记账本从空白开始：第一天的"近期平均"被一大片空白拉低了。修正就是只按实际记过的天数来平均。',
        one: 'Adam 第一步的大小约等于学习率。', next: '想让权重别长太大，衰减该加在哪里？',
        hard: '不做修正时，第一步是 \\(\\eta\\cdot0.1g/\\sqrt{0.001g^2}\\approx3.16\\eta\\)：分母里的 \\(\\sqrt v\\) 缩得比分子 \\(m\\) 更多（约 0.032 倍对 0.1 倍），步长反而偏大。',
        ex: { q: '\\(g=4,\\ \\eta=0.001,\\ t=1\\)。求 \\(\\hat m,\\hat v\\) 和更新量。', s: ['\\(m=0.4,\\ v=0.016\\)', '\\(\\hat m=0.4/0.1=4,\\ \\hat v=0.016/0.001=16\\)', '\\(0.001\\times4/\\sqrt{16}\\)'], a: '约 0.001' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'gr', label: '第一步的梯度 g', opts: [[200, '200'], [4, '4'], [.02, '0.02']], val: 4 }],
        draw(g, s) {
          const a = first(s.gr);
          const rows = [['m = 0.1·g', a.m], ['v = 0.001·g²', a.v], ['m̂ = m / 0.1', a.mh], ['v̂ = v / 0.001', a.vh], ['更新量', a.step]];
          rows.forEach(([lab, val], i) => {
            const y = 8.8 - i * 1.7, hide = s.locked && i >= 2;
            g.text(4, y, lab, { bold: 1, fs: 16 });
            g.rect(7.4, y - .6, 5, 1.2, { fill: 'panel', c: i === 4 ? 'gold' : 'line', w: 1.8, r: 8 });
            g.text(9.9, y, hide ? '？' : String(+val.toPrecision(3)), { bold: 1, fs: 16, bg: false, c: i === 4 ? 'gold' : 'ink' });
          });
        },
        info: s => s.locked ? '' : `不做修正的话，第一步会是 ${String(+first(s.gr).raw.toPrecision(3))}（约 3.16 倍学习率：分母 √v 比分子 m 缩得更多）`
      },
      {
        sec: 'C 自适应', title: '权重衰减放哪里',
        why: ['让权重不要无故变大，是常用的防过拟合手段。', 'Adam 里加法的位置不同，效果很不一样。', '日常：每人按比例缴会费，和按发言音量打折缴不一样｜工业现场：补偿项应放在归一化之前还是之后'],
        q: 'AdamW 改了什么？',
        body: '<b>权重衰减</b>（weight decay）：每步把权重往 0 缩一点。老办法是把 \\(\\lambda w\\) 加进梯度，它会跟着被 \\(\\sqrt{\\hat v}\\) 除，各参数缩得不一样。<b>AdamW</b> 把它拿出来单独做：\\[w\\leftarrow w-\\eta\\lambda w,\\ \\text{再做 Adam 步}\\]图里两个权重都从 1 出发：蓝色常收到带噪声的数据梯度，橙色收不到。<br><code>opt = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=0.01)<br>opt.zero_grad(); loss.backward(); opt.step()</code>',
        bodyS: '想让大家都慢慢"减重"。老办法把减重掺进了各人的运动计划里，结果有人瘦得快有人几乎不瘦；新办法单独规定：人人按同一比例。',
        one: 'AdamW：权重衰减和梯度缩放分开做。', next: '梯度只说坡度。用上"弯曲程度"会不会更好？',
        note: 'AdamW 的更新顺序和 PyTorch 官方文档的算法框一致；本课没有运行这段代码。画面是本页自己算的 100 步。',
        ex: { q: '\\(\\eta=0.01,\\ \\lambda=0.1\\)。没有数据梯度时，AdamW 走 100 步后 \\(w=1\\) 变成多少？', s: ['每步乘 \\(1-0.001=0.999\\)', '\\(0.999^{100}\\approx0.905\\)'], a: '约 0.905' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'mode', label: '做法', opts: [[0, '衰减加进梯度'], [1, 'AdamW']], val: 0 }],
        draw(g, s) {
          const H = decayRun(s.mode === 1), P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [0, 100], yr: [-.2, 1.2], xl: '步数', yl: '权重的值', xt: [0, 50, 100], yt: [0, .5, 1] });
          P.path(H.map((w, i) => [i, w[0]]), { c: 'blue', w: 2.5 }); P.path(H.map((w, i) => [i, w[1]]), { c: 'orange', w: 2.5 });
        },
        info: s => { const w = decayRun(s.mode === 1)[100]; return `100 步后：有数据梯度的 ${fmt(w[0], 2)}，没有数据梯度的 <b>${fmt(w[1], 2)}</b>`; }
      },
      {
        sec: 'D 比较', title: '为什么不用二阶方法',
        g: { q: '网络有 100 万个参数。二阶方法要的 Hessian 矩阵（所有二阶偏导）有多少个元素？', o: ['100 万个', '1 万亿个', '200 万个'], a: 1, why: '每两个参数之间都有一个二阶偏导：100 万 × 100 万 = 1 万亿。' },
        why: ['二阶方法知道坡面弯得多厉害，步长不用试。', '要说清它好在哪、又贵在哪。', '日常：有整张地形图当然好走，可画图太贵｜工业现场：小型标定问题常用二阶法，大网络少用'],
        q: '知道弯曲程度，能走多好？代价是什么？',
        body: '<b>牛顿法</b>用二阶导数组成的矩阵 \\(\\mathbf H\\)（Hessian）：\\[\\mathbf w\\leftarrow\\mathbf w-\\mathbf H^{-1}\\nabla E\\]\\(\\mathbf H^{-1}\\) 是它的逆矩阵（相当于"除以它"）。对二次型损失一步就到谷底。可 \\(n\\) 个参数的 \\(\\mathbf H\\) 有 \\(n^2\\) 个元素，还要求逆；小批量噪声又让二阶估计很不稳。所以训练深度网络主要用一阶方法。',
        bodyS: '一阶方法像盲人拄杖试坡；二阶方法是手里有完整的地形图，一步走到谷底。可地形图的大小按人数的平方增长，网络一大就装不下。',
        one: '二阶法一步准，但存储按 n² 增长。', next: '把几种一阶方法放在同一个网络上赛一赛。',
        ex: { q: '\\(n=10^5\\)，Hessian 每个元素 4 字节，要多少内存？', s: ['元素数 \\(10^{10}\\)', '\\(\\times4=4\\times10^{10}\\) 字节'], a: '约 40 GB' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'n', label: '参数个数 n', opts: [[1000, '1 千'], [100000, '10 万'], [1000000, '100 万']], val: 1000 }],
        draw(g, s) {
          const gb = s.n * s.n * 4;
          g.text(3.6, 8.6, '梯度', { bold: 1 }); g.rect(3.2, 2.4, .8, 5.4, { fill: 'blue', fa: .7, c: 'blue', r: 3 }); g.text(3.6, 1.4, `n 个数`, { c: 'mut' });
          g.text(9.6, 8.6, 'Hessian', { bold: 1 }); if (s.locked) { g.text(9.6, 5.1, '每一对参数一个二阶偏导\n一共多少个？', { bold: 1, fs: 16 }); return; } g.rect(6.9, 2.4, 5.4, 5.4, { fill: 'red', fa: .3, c: 'red', w: 2, r: 4 }); g.text(9.6, 1.4, `n × n 个数`, { c: 'mut' });
          g.text(9.6, 5.1, (gb >= 1e12 ? `${gb / 1e12} TB` : gb >= 1e9 ? `${gb / 1e9} GB` : `${gb / 1e6} MB`), { bold: 1, fs: 24 });
        },
        info: s => s.locked ? '' : `按每个数 4 字节算，Hessian 占 <b>${s.n >= 1e6 ? '4 TB' : s.n >= 1e5 ? '40 GB' : '4 MB'}</b>`
      },
      {
        sec: 'D 比较', title: '三个优化器同场',
        why: ['学过的更新办法要放在同一件事上比。', '同样的网络、起点和数据批，只换更新规则。', '日常：同一段路换三种走法计时｜工业现场：换控制算法时保持工况不变再比较'],
        q: '在真实的小网络上，它们差多少？',
        body: '一个小网络分两条螺旋。三份参数起点相同，每步抽同样的 16 个样本：SGD（学习率 0.2）、动量（0.05，β=0.9）、Adam（0.03）。曲线是全部数据上的损失，现场训练。<br>这个结果只说明这一个任务和这组学习率。换任务、调学习率后，名次可能变。',
        bodyS: '三个人爬同一座山，起点相同，看到的路况也相同，只是走法不同。谁先到，和这座山的形状、各人步子大小都有关系。',
        one: '优化器好坏要在相同条件下、调过学习率再比。', next: '下一章：训练跑起来以后，怎样看曲线、调学习率。',
        mis: 'Adam 并不保证最终效果最好；不少图像任务上，调好的带动量 SGD 很有竞争力。',
        ex: { q: '要公平比较两个优化器，至少固定哪些东西？', s: ['网络结构和初始参数', '数据和抽批顺序', '各自的学习率都要调过'], a: '起点、数据、训练步数，并给各自合适的超参数' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '重新开赛', on(s) { s.R = raceInit(); } }],
        init(s) { s.R = raceInit(); },
        draw(g, s) {
          for (let i = 0; i < 4 && s.R.t < 600; i++) raceStep(s.R);
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 11.6, h: 7.4, xr: [0, 600], yr: [0, .8], xl: '步数', yl: '损失', xt: [0, 200, 400, 600], yt: [0, .2, .4, .6, .8] });
          const C = ['blue', 'orange', 'green'], N = ['SGD', '动量', 'Adam'];
          s.R.curve.forEach((c, a) => { P.path(c.map(([u, v]) => [u, Math.min(v, .8)]), { c: C[a], w: 2.5 }); g.text(4.2 + a * 3.4, 9.6, N[a], { c: C[a], bold: 1, fs: 16 }); });
        },
        info: s => `第 ${s.R.t} 步：` + ['SGD', '动量', 'Adam'].map((n, a) => `${n} ${fmt(netLoss(s.R.nets[a]), 2)}`).join('，')
      }
    ],
    quiz: [
      { q: '批量从 25 增到 100，小批量梯度的标准差变为原来的？', o: ['二分之一', '四分之一', '两倍', '不变'], a: 0, e: '按 \\(1/\\sqrt B\\)：批量四倍，标准差减半。' },
      { q: '动量法里梯度持续为同一个常数 \\(g\\)、\\(\\beta=0.9\\)，速度 \\(v\\) 最终接近？', o: ['\\(0.9g\\)', '\\(g\\)', '\\(10g\\)', '\\(100g\\)'], a: 2, e: '稳定时 \\(v=0.9v+g\\)，解得 \\(v=10g\\)。' },
      { q: 'Adam 第一步（含偏差修正）的更新量大小约为？', o: ['梯度的大小', '学习率', '学习率的三倍', '梯度的平方'], a: 1, e: '修正后 \\(\\hat m=g,\\ \\hat v=g^2\\)，更新量约 \\(\\eta\\)。' },
      { q: 'Nesterov 动量和普通动量的区别是？', o: ['梯度在惯性落点处计算', '速度每一步都清零', '学习率按平方根缩小', '多存一份梯度平方'], a: 0, e: '先按惯性看一步，在那里取梯度。梯度平方是 RMSProp 和 Adam 的做法。' },
      { q: 'AdamW 相对"把 \\(\\lambda w\\) 加进梯度的 Adam"改了什么？', o: ['衰减项不再被梯度幅度缩放', '去掉了一阶动量的累积', '批量大小随步数逐渐增加', '用二阶导数决定步长'], a: 0, e: '衰减单独作用在权重上，每个参数按同样比例缩小。' },
      { q: '深度网络很少直接用牛顿法，主要因为？', o: ['它需要比一阶法小得多的学习率才稳定', '二阶导数在网络里总是等于零', 'Hessian 大小按参数个数平方增长', '它的推导只适用于分类任务'], a: 2, e: '百万参数对应万亿个元素，存不下更求不了逆。' }
    ],
    drills: [
      { q: '动量：\\(\\beta=0.5\\)，\\(\\eta=0.1\\)，初始 \\(w=1,v=0\\)。两步的梯度依次是 2 和 −2。求两步后的 \\(w\\)。', en: 'Momentum with beta = 0.5 and learning rate 0.1 starts at w = 1, v = 0. The gradients of two steps are 2 and -2. Compute w after both steps.', s: ['第一步：\\(v=2\\)，\\(w=0.8\\)', '第二步：\\(v=0.5\\times2-2=-1\\)', '\\(w=0.8+0.1=0.9\\)'], a: '0.9' },
      { q: 'Adam：\\(\\beta_1=0.9,\\ \\beta_2=0.999,\\ \\eta=0.01\\)。第一步梯度 \\(g=-5\\)。写出 \\(m,v,\\hat m,\\hat v\\) 和参数的变化量（忽略 \\(\\varepsilon\\)）。', en: 'Perform the first Adam step for a gradient g = -5 with beta1 = 0.9, beta2 = 0.999 and learning rate 0.01. Give m, v, the bias-corrected values and the parameter change.', s: ['\\(m=-0.5,\\ v=0.025\\)', '\\(\\hat m=-5,\\ \\hat v=25\\)', '变化量 \\(-0.01\\times(-5)/5\\)'], a: '\\(+0.01\\)' },
      { q: 'RMSProp：\\(\\alpha=0.9\\)，\\(s=4\\)，新梯度 \\(g=4\\)，\\(\\eta=0.1\\)。求新的 \\(s\\) 和更新量（忽略 \\(\\varepsilon\\)，\\(\\sqrt{5.2}\\approx2.28\\)）。', en: 'RMSProp with alpha = 0.9 has running average s = 4 and receives gradient g = 4 with learning rate 0.1. Compute the new s and the step size.', s: ['\\(s=0.9\\times4+0.1\\times16=5.2\\)', '\\(0.1\\times4/2.28\\)'], a: '\\(s=5.2\\)，约 0.175' }
    ],
    summary: [
      { t: '小批量', d: '抖动按根号缩小', f: '\\sigma/\\sqrt B' },
      { t: '动量', d: '累积一致的方向', f: 'v\\leftarrow\\beta v+g' },
      { t: 'RMSProp', d: '按自身梯度量级缩放', f: 'w\\leftarrow w-\\eta g/\\sqrt s' },
      { t: 'Adam', d: '动量加缩放，带修正', f: '\\hat m=m/(1-\\beta_1^t)' },
      { t: 'AdamW', d: '衰减单独做', f: 'w\\leftarrow w-\\eta\\lambda w' },
      { t: '二阶法', d: '存储按平方增长', f: 'n^2' }
    ],
    read: [
      { b: 'goodfellow', s: '第 8 章', t: '读优化一章：动量、自适应学习率和二阶方法' },
      { b: 'd2l', s: '第 9 章', t: '对照各优化器的推导和曲线' }
    ]
  });
})();
