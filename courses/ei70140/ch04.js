/* EI70140 第 4 章：LQR。一个数的系统 → 里卡蒂递推和稳态 → 极点 → 矩阵版 → 调 Q、R → 有限/无限时域 → 跟踪 → 估计 */
(function () {
  const R = String.raw, L = LIB_ei70140, { seg, fmt, range, clamp, mul, T: tr } = LA;
  const P5 = (1 + Math.sqrt(5)) / 2, T = .2;

  /* 标量系统 x' = a x + b u，代价 q x² + r u²：从 P_N = q 往前推 n 步 */
  const sric = (a, b, q, r, n, PN = q) => {
    const Ps = [PN], Ks = [];
    for (let i = 0; i < n; i++) {
      const P = Ps[i], K = a * b * P / (r + b * b * P);
      Ks.push(K); Ps.push(q + a * a * P - (a * b * P) ** 2 / (r + b * b * P));
    }
    return { Ps, Ks };
  };
  /* 小车的无限时域增益（步长 0.2 s）。q、qv、r 是位置、速度、用力的权重 */
  const memo = {};
  const dare = (q, qv, r) => {
    const k = q + '|' + qv + '|' + r;
    if (memo[k]) return memo[k];
    const res = L.riccati(L.A(T), L.B(T), [[T * q, 0], [0, T * qv]], T * r, [[0, 0], [0, 0]], 500);
    const K = res.K[0];
    const M = [[1, T], [-T * K[0], 1 - T * K[1]]], t = M[0][0] + M[1][1], d = M[0][0] * M[1][1] - M[0][1] * M[1][0], disc = t * t / 4 - d;
    const poles = disc >= 0 ? [[t / 2 + Math.sqrt(disc), 0], [t / 2 - Math.sqrt(disc), 0]] : [[t / 2, Math.sqrt(-disc)], [t / 2, -Math.sqrt(-disc)]];
    return (memo[k] = { K, P: res.P, poles });
  };
  const sim = (K, N, x0 = [-1, 0]) => L.roll(x0, N, T, (k, x) => -(K[0] * x[0] + K[1] * x[1]));
  const sign = v => fmt(v).replace(/^-/, '−');
  const pm = z => sign(z[0]) + (Math.abs(z[1]) > 1e-6 ? (z[1] > 0 ? ' + ' : ' − ') + fmt(Math.abs(z[1])) + 'i' : '');

  /* 标量小车：一根数轴上的位置 x，箭头是这一步的推法 */
  const axis = (g, v0, v1, o) => {
    const p = g.panel(.02, v0, .98, v1, { title: o.title, x: o.x, y: [-.5, 1.1], free: false });
    p.line(o.x[0] + .1, 0, o.x[1] - .1, 0, { c: 'mut', w: 2.5 });
    p.line(0, -.15, 0, .65, { c: 'green', dash: true, w: 2 });
    o.xt.forEach(i => { p.dot(i, 0, { r: 3, c: 'mut' }); p.text(i, -.3, String(i).replace('-', '−'), { c: 'mut', fs: 12, bg: false }); });
    return p;
  };
  /* 主线小车的场景加位置曲线 */
  const carRun = (g, t, t0, sm, o = {}) => {
    const st = g.panel(.02, .02, .98, .4, { x: [-1.3, .7], y: [-.1, .55], free: false });
    st.line(-1.25, 0, .68, 0, { c: 'mut', w: 2.5 });
    st.line(0, -.04, 0, .4, { c: 'green', dash: true, w: 2 });
    st.poly([[.21, 0], [.37, 0], [.39, .26], [.19, .26]], { fill: 'gold', fa: .5, c: 'gold', w: 2 });
    const N = sm.us.length, tt = Math.max(0, t - t0) % (N * T + 1.5), k = Math.min(N, Math.floor(tt / T)), x = sm.xs[k], p = clamp(x[0], -1.15, .08);
    st.rect(p - .15, .06, .3, .16, { fill: 'blue', fa: .35, c: 'blue', w: 2.5, r: 5 });
    st.dot(p - .09, .035, { r: 6, c: 'ink' }); st.dot(p + .09, .035, { r: 6, c: 'ink' });
    const u = k < N ? sm.us[k] : 0;
    if (Math.abs(u) > .02) st.arrow(p, .34, p + clamp(u * .14, -.45, .45), .34, { c: 'orange', w: 4 });
    L.scope(g, .02, .43, .98, .98, Object.assign({ title: '位置 p(t)，虚线是杯子边', x: [0, N * T], y: [-1.1, .3], xt: range(Math.floor(N * T), i => i + 1), yt: [-1, -.5], cs: [{ P: L.line(sm.xs, T, 0), c: 'blue', w: 3 }], refs: [{ y: L.CUP, c: 'red' }, { y: 0, c: 'green' }] }, o));
  };

  RCI.chapter(4, {
    title: '线性二次调节器 LQR', en: 'Linear Quadratic Regulator',
    intro: {
      need: '第 2 章的倒推和贝尔曼方程。矩阵只用到乘法、转置和逆，形状在第 6 步逐个标出。导数只用到"二次函数在最低点斜率为零"。',
      goals: ['手算标量系统的两步里卡蒂递推和稳态值', '由增益算闭环极点，并判断是否稳定', '写出矩阵版里卡蒂方程，说清每个矩阵的形状', '说出调大 Q 或 R 时小车怎么变', '知道怎样跟踪移动目标，状态看不全时怎样接一个估计器']
    },
    steps: [
      {
        sec: 'A 一个数', title: '格子装不下的状态',
        q: '位置可以是任何实数，没法一格格列表。剩余代价怎么记？',
        why: ['学完这一章，机器人多会一件事：看一眼自己在哪，立刻算出该用多大力。', '第 2、3 章靠一张表，状态连续时表有无穷多格。少数特殊情形能直接写成公式。', '日常：扶正一根竖着的扫帚，偏得越多手动得越大｜工业现场：硬盘磁头、云台、无人机姿态常用这类控制器'],
        g: { q: '偏差翻一倍（从 1 米变成 2 米），最优情况下以后要付的总代价变成几倍？', o: ['还是 1 倍，总代价不变', '变成 2 倍，和偏差同步', '变成 4 倍，按偏差平方'], a: 2, why: '偏差翻倍，最优的每一步推力和位置都跟着翻倍，代价里全是平方，于是是 4 倍。' },
        body: R`先看最小的系统：位置 \(x\)，每步挪动 \(u\)，\(x_{k+1}=x_k+u_k\)。每步扣 \(x^2+u^2\) 分，走两步后再按 \(x^2\) 结一次账。这正是第 2 章第 10 步那题，当时倒推出 \(V_0(x)=1.6x^2\)，第一步推 \(u=-0.6x\)。<br>两个结果都很整齐：<b>推力和偏差成正比</b>，<b>剩余代价和偏差的平方成正比</b>。记一个系数就等于记下整张表。`,
        bodyS: '离目标远一点，就用力一点，按比例来。账单则涨得更快：远一倍，要花四倍。<br>拖动起点，看箭头长度和账单怎么跟着变。',
        one: '剩余代价是 P 乘偏差平方，只要记一个数 P。', next: '这个系数 P 是怎么一步步算出来的？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'x0', label: '起点 \\(x_0\\)（米）', min: -2, max: 2, step: .25, val: 1, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const x = s.locked ? 1 : s.x0;
          const q = axis(g, .02, .36, { x: [-2.6, 2.6], xt: [-2, -1, 1, 2] });
          q.rect(x - .2, .08, .4, .3, { fill: 'blue', fa: .35, c: 'blue', w: 2.5, r: 5 });
          if (!s.locked && x) q.arrow(x, .55, x - .6 * x, .55, { c: 'orange', w: 4 });
          if (s.locked) q.text(1, .75, '偏 1 米。偏 2 米呢？', { bold: 1, c: 'gold' });
          const p = g.panel(.02, .4, .98, .98, { title: '以后总共要付的分', x: [-2.3, 2.3], y: [-.7, 7], pad: { l: 30, r: 10, t: 30, b: 10 } });
          p.axes({ xt: [-2, -1, 1, 2], yt: [2, 4, 6] });
          if (s.locked) { p.dot(1, 1.6, { r: 7, c: 'gold' }); p.text(1, 1.6, '1.6', { bold: 1, dx: 24 }); p.text(2, 4, '?', { bold: 1, fs: 24, c: 'gold' }); return; }
          p.plot(z => 1.6 * z * z, -2.1, 2.1, { c: 'gold', w: 3 });
          p.dot(x, 1.6 * x * x, { r: 8, c: 'blue' });
          p.text(1, 6.2, 'V(x) = 1.6 x²', { c: 'gold', bold: 1 });
        },
        info: s => R`\(u=-0.6\times ${fmt(s.x0)}=${fmt(-.6 * s.x0)}\)，\(V=1.6\times ${fmt(s.x0)}^2=\) <b>${fmt(1.6 * s.x0 * s.x0)}</b>`
      },
      {
        sec: 'A 一个数', title: '一步里卡蒂：找碗底',
        q: '已知下一步的系数 P，这一步该推多少、系数变成多少？',
        why: ['这是整个 LQR 的发动机，矩阵版只是把它换个写法。', '以后的账已经打包成 P·x²，只需要在一条抛物线上找最低点。', '日常：定价时两头的损失相加，找总损失最小的点｜工业现场：控制器参数就是这样递推出来的'],
        body: R`贝尔曼方程，下一步的剩余代价是 \(P x'^2\)，\(x'=x+u\)：\[V(x)=\min_u\big[x^2+u^2+P(x+u)^2\big]\]方括号对 \(u\) 是一条开口向上的抛物线，最低点处斜率为零：\(2u+2P(x+u)=0\)，解出\[u=-\frac{P}{1+P}x\]代回去，\(V=\big(1+\tfrac{P}{1+P}\big)x^2\)。新的系数记作 \(P'=1+\dfrac{P}{1+P}\)。这一步递推叫<b>里卡蒂递推</b>（Riccati recursion）。`,
        bodyS: '两份账单相加：现在用力花的分，和用力后剩下的偏差要花的分。力太小剩得多，力太大花得多，中间有个最低点。<br>画面里拖动推法，找到曲线的底。改 P，看底挪到哪。',
        one: '在二次曲线上找最低点，就得到增益和新的 P。', next: '把新的 P 再代进去，反复很多次会怎样？',
        ex: { q: R`下一步系数 \(P=1\)，当前 \(x=2\)。求最优 \(u\) 和 \(V(2)\)。`, s: [R`\(u=-\dfrac{1}{1+1}\times2=-1\)`, R`\(V=2^2+(-1)^2+1\times(2-1)^2\)`], a: R`\(u=-1\)，\(V=6\)（即 \(P'=1.5\)，\(1.5\times4=6\)）` },
        hard: R`一般形式 \(x'=ax+bu\)，阶段代价 \(qx^2+ru^2\)：\(u=-Kx\)，\(K=\dfrac{abP}{r+b^2P}\)，\(P'=q+a^2P-\dfrac{(abP)^2}{r+b^2P}\)。最低点存在是因为 \(r+b^2P>0\)。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'u', label: '推法 \\(u\\)', min: -2, max: .5, step: .05, val: 0 }, { type: 'chips', k: 'P', label: '下一步系数 \\(P\\)', opts: [['1', '1'], ['1.5', '1.5'], ['4', '4']], val: '1' }],
        draw(g, s) {
          const P = +s.P, x = 2, f = u => x * x + u * u + P * (x + u) ** 2, us = -P / (1 + P) * x;
          const p = g.panel(.02, .03, .98, .97, { title: '从 x = 2 出发：这一步 + 以后', x: [-2.3, .7], y: [-3, 34], pad: { l: 30, r: 10, t: 30, b: 14 } });
          p.axes({ at: [0, 0], xt: [-2, -1.5, -1, -.5, .5], yt: [10, 20, 30] });
          p.clip(() => {
            p.plot(u => x * x + u * u, -2.3, .7, { c: 'orange', w: 2, dash: true });
            p.plot(u => P * (x + u) ** 2, -2.3, .7, { c: 'purple', w: 2, dash: true });
            p.plot(f, -2.3, .7, { c: 'gold', w: 3.5 });
          });
          p.line(us, 0, us, f(us), { c: 'green', dash: true });
          p.dot(us, f(us), { r: 6, c: 'green' }); p.dot(s.u, f(s.u), { r: 9, c: 'blue' });
          p.text(-1.1, 31, '合计', { c: 'gold', bold: 1 }); p.text(-.45, 31, '现在花的', { c: 'orange', bold: 1, fs: 13 }); p.text(.3, 31, '以后花的', { c: 'purple', bold: 1, fs: 13 });
        },
        info: s => { const P = +s.P, f = 4 + s.u * s.u + P * (2 + s.u) ** 2, us = -P / (1 + P) * 2; return `合计 <b>${fmt(f)}</b>；最低点 u = ${sign(us)}，值 ${fmt(4 * (1 + P / (1 + P)))}`; }
      },
      {
        sec: 'A 一个数', title: '一直往回推，P 会怎样',
        q: '步数越来越多，系数会无限变大吗？',
        why: ['手臂不知道任务要持续多久，需要一个长期固定的增益。', '增益由这个系数算出；它怎么变，决定控制器要不要随时间换。', '日常：长期习惯和只剩最后几天时的做法不同｜工业现场：有些控制器上电后要长期运行'],
        g: { q: '从 P = 1 出发一遍遍代入 P′ = 1 + P/(1+P)，结果会怎样？', o: ['每代一次加大一截，没有上限', '很快停在大约 1.62 不动', '在两个固定的数之间来回跳'], a: 1, why: '依次是 1、1.5、1.6、1.615、1.618，越变越小步，停在 (1+√5)/2。' },
        body: R`稳下来时 \(P'=P\)：\[P=1+\frac{P}{1+P}\ \Rightarrow\ P^2-P-1=0\ \Rightarrow\ P=\frac{1+\sqrt5}{2}\approx1.618\]这个"自己等于自己"的方程叫<b>代数里卡蒂方程</b>（algebraic Riccati equation）。增益也跟着定下来，\(K=P/(1+P)\approx0.618\)。和第 3 章的价值迭代是同一回事：反复代入直到不变，只是这次整张表只有一个数。`,
        bodyS: '一次次往回算，数字变化越来越小，最后不动了。不动的那个数就是长期做法。<br>拖步数、切换权重，看它停在哪里：嫌用力贵，停得高一些；怕偏差，也停得高。',
        one: '反复递推收敛到稳态值，增益也随之固定。', next: '固定增益用起来，小车一定能回到原点吗？',
        note: '这里的权重 q、r 表示偏差和用力各多贵：阶段代价 q·x² + r·u²。',
        ex: { q: R`\(x'=x+u\)，\(q=1,r=1\)，从 \(P=1\) 做两次递推。`, s: [R`\(P_1=1+\tfrac{1}{2}=1.5\)`, R`\(P_2=1+\tfrac{1.5}{2.5}=1.6\)`], a: R`\(1\to1.5\to1.6\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '往回推几步', min: 0, max: 8, step: 1, val: 1 }, { type: 'chips', k: 'r', label: '用力权重 \\(r\\)', opts: [['0.2', '0.2'], ['1', '1'], ['5', '5']], val: '1' }],
        draw(g, s) {
          const r = +s.r, { Ps } = sric(1, 1, 1, r, 9);
          const top = r > 2 ? 4 : 2.2;
          const p = g.panel(.02, .03, .98, .97, { title: '系数 P（横轴：往回推的步数）', x: [-.6, 8.6], y: [-.3, top], pad: { l: 34, r: 10, t: 30, b: 16 } });
          p.axes({ at: [-.6, 0], xt: [1, 2, 3, 4, 5, 6, 7, 8], yt: r > 2 ? [1, 2, 3] : [.5, 1, 1.5, 2] });
          if (s.locked) { p.dot(0, 1, { r: 7, c: 'gold' }); p.text(0, 1, 'P = 1', { dy: -16, bold: 1 }); p.text(4, 1.5, '接下去往哪走？', { bold: 1, c: 'gold' }); return; }
          const lim = (1 + Math.sqrt(1 + 4 * r)) / 2;
          p.line(-.6, lim, 8.6, lim, { c: 'green', dash: true, w: 2 }); p.text(6.8, lim, '稳态 ' + fmt(lim), { c: 'green', bold: 1, dy: -12, fs: 13 });
          p.path(Ps.slice(0, s.n + 1).map((v, i) => [i, v]), { c: 'gold', w: 3 });
          Ps.slice(0, s.n + 1).forEach((v, i) => p.dot(i, v, { r: 6, c: 'gold' }));
          p.text(s.n, Ps[s.n], fmt(Ps[s.n], 3), { dy: 18, bold: 1, c: 'gold', fs: 13 });
        },
        info: s => { const { Ps, Ks } = sric(1, 1, 1, +s.r, s.n + 1); return `P = <b>${fmt(Ps[s.n], 3)}</b>，对应增益 K = ${fmt(Ks[s.n], 3)}`; }
      },
      {
        sec: 'A 一个数', title: '增益定下来，会不会发散',
        q: '用固定的 u = −K x，偏差一步步变成什么？',
        why: ['装上控制器前，先要查它稳不稳。', '一个数就能判断：每一步偏差乘上多少。', '日常：洗澡调水温，旋钮拧多少要有分寸｜工业现场：上电前先查闭环是否稳定'],
        g: { q: '系统 x′ = x + u，用 u = −2.5 x（用力很猛）。从 x = 1 开始，偏差会怎样？', o: ['来回变号，而且越摆越大', '一直同号，慢慢爬回原点', '两三步就稳稳停在原点上'], a: 0, why: 'x′ = (1 − 2.5)x = −1.5x，每步换边并放大到 1.5 倍。' },
        body: R`代入得 \(x_{k+1}=(a-bK)x_k\)，这里是 \((1-K)x_k\)。乘数 \(a-bK\) 叫<b>闭环极点</b>（closed-loop pole）。反馈接上以后的系统叫闭环系统。<br>偏差每步乘同一个数，于是 \(x_k=(a-bK)^kx_0\)：<b>绝对值小于 1</b> 就越来越小，叫<b>稳定</b>；大于 1 就越来越大。负数表示每步换到另一边。<br>最优增益 \(K=0.618\) 的极点是 \(0.382\)：不过头，也收得快。`,
        bodyS: '每走一步，偏差打个折。乘以 0.4 很快就没了；乘以 −1.5 就是越过了头还越过得更多。<br>画面里调 K，看点子是收拢还是散开。',
        one: '闭环极点的绝对值小于 1，偏差才会消失。', next: '小车有位置和速度两个数，公式怎么写？',
        mis: '增益越大越好——超过某个值后反而来回振荡，再大就发散。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'K', label: '增益 \\(K\\)', min: 0, max: 2.5, step: .1, val: .6 }],
        draw(g, s, t) {
          const K = s.locked ? 0 : s.K, a = 1 - K, xs = range(9, k => a ** k);
          const p = g.panel(.02, .03, .98, .97, { title: '每一步的偏差 x（从 1 出发）', x: [-.6, 8.6], y: [-3, 3], pad: { l: 30, r: 10, t: 30, b: 14 } });
          p.axes({ at: [-.6, 0], xt: [1, 2, 3, 4, 5, 6, 7, 8], yt: [-2, -1, 1, 2] });
          if (s.locked) { p.dot(0, 1, { r: 8, c: 'gold' }); p.text(0, 1, 'x = 1', { dy: -16, bold: 1 }); p.text(4, 1.6, 'K = 2.5 时，下一点在哪？', { bold: 1, c: 'gold' }); return; }
          const n = Math.min(8, Math.floor((t % 6) / .45)), c = Math.abs(a) < 1 - 1e-9 ? 'green' : 'red';
          p.clip(() => p.path(xs.slice(0, n + 1).map((v, k) => [k, v]), { c, w: 2.5 }));
          xs.slice(0, n + 1).forEach((v, k) => { if (Math.abs(v) <= 3) p.dot(k, v, { r: 7, c }); });
          p.text(4, -2.4, '极点 ' + sign(a), { c, bold: 1, fs: 17 });
        },
        info: s => { const a = 1 - s.K, m = Math.abs(a); return `每步乘 <b>${sign(a)}</b>：${m < 1 - 1e-9 ? '稳定' : m > 1 + 1e-9 ? '发散' : '既不收也不放'}`; }
      },
      {
        sec: 'B 换成矩阵', title: '两个数的状态，V 是一只碗',
        q: '小车的状态是位置和速度两个数，"P 乘 x 的平方"怎么写？',
        why: ['实际机器人的状态有几个到几十个分量。', '两个数时平方项还多一个交叉项 p·v，用矩阵一次装下。', '日常：同样离车位半米，还在往外退比往里开更费事｜工业现场：位置和速度一起反馈是最常见的控制器'],
        body: R`状态 \(x=\begin{bmatrix}p\\v\end{bmatrix}\) 是 \(2\times1\)。剩余代价写成\[V(x)=x^\top Px,\qquad P=\begin{bmatrix}P_{11}&P_{12}\\P_{12}&P_{22}\end{bmatrix}\]\(\top\) 是转置（竖着的变横着的），\(P\) 是 \(2\times2\) 对称矩阵。展开就是 \(P_{11}p^2+2P_{12}pv+P_{22}v^2\)。<br>画面用的是小车（步长 0.2 s，权重 \(q=1,r=0.1\)）算出的 \(P\)。每个圈上代价相同，圈是斜的椭圆：<b>位置和速度方向相同比相反更贵</b>。`,
        bodyS: '把每个"位置＋速度"组合的账单画成等高线，是一圈圈斜椭圆，中心是停好了的状态。<br>拖动两个滑块换状态。离得远、还在往外跑时最贵。',
        one: '多维时剩余代价是一只二次型的碗。', next: '这个矩阵 P 怎么递推出来？',
        hard: R`对称正定 \(P\) 的等高线是椭圆，长短轴沿特征向量方向。\(P_{12}>0\) 使椭圆主轴落在二、四象限：\(p<0\) 时向前的速度正好在抵消偏差。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'p', label: '位置 \\(p\\)', min: -1, max: 1, step: .1, val: -1 }, { k: 'v', label: '速度 \\(v\\)', min: -1.5, max: 1.5, step: .1, val: 0 }],
        draw(g, s) {
          const P = dare(1, 0, .1).P, a = P[0][0], b = P[0][1], c = P[1][1];
          const q = g.panel(.02, .03, .98, .97, { title: '等高线：同一圈上总代价相同', x: [-1.5, 1.5], y: [-1.7, 1.7], pad: { l: 30, r: 12, t: 30, b: 12 } });
          q.axes({ xt: [-1, 1], yt: [-1, 1], xl: 'p', yl: 'v' });
          const l11 = Math.sqrt(a), l21 = b / l11, l22 = Math.sqrt(c - l21 * l21);
          q.clip(() => [.25, 1, 2.25, 4].forEach(lv => {
            const k = Math.sqrt(lv);
            q.path(range(61, i => { const th = i / 60 * 2 * Math.PI, w2 = k * Math.sin(th) / l22, w1 = (k * Math.cos(th) - l21 * w2) / l11; return [w1, w2]; }), { c: 'purple', w: 1.8, a: .75 });
          }));
          const V = a * s.p * s.p + 2 * b * s.p * s.v + c * s.v * s.v;
          q.dot(0, 0, { r: 6, c: 'green' }); q.dot(s.p, s.v, { r: 9, c: 'gold' });
          q.text(s.p, s.v, 'V=' + fmt(V), { bold: 1, c: 'gold', dy: -18 });
        },
        info: s => { const P = dare(1, 0, .1).P, a = P[0][0], b = P[0][1], c = P[1][1]; return R`\(P\approx\begin{bmatrix}${fmt(a)}&${fmt(b)}\\${fmt(b)}&${fmt(c)}\end{bmatrix}\)，\(V=\) <b>${fmt(a * s.p * s.p + 2 * b * s.p * s.v + c * s.v * s.v)}</b>`; }
      },
      {
        sec: 'B 换成矩阵', title: '矩阵里卡蒂：手算一遍',
        q: '把标量公式里的乘除换成矩阵运算，长什么样？',
        why: ['考试要求写得出、也算得动一步。', '公式和第 2 步一一对应：平方变成转置乘两次，除法变成求逆。', '日常：同一张记账表，从记一项变成记好几项｜工业现场：控制软件里一行调用解的就是它'],
        body: R`模型 \(x'=Ax+Bu\)，阶段代价 \(x^\top Qx+u^\top Ru\)。\(n\) 个状态、\(m\) 个输入时：\(A\) 是 \(n\times n\)，\(B\) 是 \(n\times m\)，\(Q,P\) 是 \(n\times n\)，\(R\) 是 \(m\times m\)，\(K\) 是 \(m\times n\)。\[K=(R+B^\top PB)^{-1}B^\top PA\]\[P'=Q+A^\top PA-A^\top PB\,K,\qquad u=-Kx\]画面取步长 1 秒的小车：\(A=\begin{bmatrix}1&1\\0&1\end{bmatrix}\)，\(B=\begin{bmatrix}0\\1\end{bmatrix}\)，只罚位置 \(Q=\begin{bmatrix}1&0\\0&0\end{bmatrix}\)，\(R=1\)，末端 \(P_N=I\)（单位矩阵）。一步步点开。`,
        bodyS: '照着菜谱四道工序做：先算下一步的账，除一下得到增益，再回代更新账本。<br>拖"第几道"，看每个矩阵是怎么乘出来的。这里输入只有一个，要求逆的只是一个数。',
        one: '矩阵版里卡蒂：先算 K，再用 K 更新 P。', next: '权重 Q 和 R 是我们自己定的，调它们会怎样？',
        ex: { q: R`接着上面得到的 \(P=\begin{bmatrix}2&1\\1&1.5\end{bmatrix}\)，再求一步的 \(K\)。`, s: [R`\(B^\top P=[1,\ 1.5]\)`, R`\(R+B^\top PB=1+1.5=2.5\)`, R`\(B^\top PA=[1,\ 2.5]\)`], a: R`\(K=[0.4,\ 1]\)` },
        hard: R`输入多于一个时要解 \(m\times m\) 线性方程组。\(R\) 正定、\(Q\) 半正定时该矩阵一定可逆。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'i', label: '第几道', min: 1, max: 4, step: 1, val: 1 }],
        draw(g, s) {
          const M = (p, x, y, rows, o = {}) => {
            const w = o.w || 34, h = 26, nc = rows[0].length, W = nc * w, H = rows.length * h, cx = p.X(x), cy = p.Y(y), c = g.ctx;
            rows.forEach((r, i) => r.forEach((v, j) => p.text(x, y, String(v), { bold: 1, fs: 16, c: o.c || 'ink', bg: false, dx: (j - (nc - 1) / 2) * w, dy: (i - (rows.length - 1) / 2) * h })));
            c.save(); c.strokeStyle = g.col(o.c || 'mut'); c.lineWidth = 1.8;
            [-1, 1].forEach(d => { const X = cx + d * (W / 2 + 3); c.beginPath(); c.moveTo(X - d * 6, cy - H / 2); c.lineTo(X, cy - H / 2); c.lineTo(X, cy + H / 2); c.lineTo(X - d * 6, cy + H / 2); c.stroke(); });
            c.restore();
          };
          const p = g.panel(.02, .03, .98, .97, { x: [0, 10], y: [0, 10], free: true, pad: { l: 4, r: 4, t: 4, b: 4 } });
          const row = (y, i, label, shape, rows) => {
            const on = s.i >= i;
            p.text(.2, y, label, { align: 'left', bold: 1, c: on ? 'ink' : 'mut', fs: p.narrow ? 13 : 15 });
            M(p, 6.6, y, on ? rows : rows.map(r => r.map(() => '?')), { c: s.i === i ? 'gold' : on ? 'ink' : 'mut' });
            p.text(9.8, y, shape, { align: 'right', c: 'mut', fs: 12, bg: false });
          };
          row(8.7, 1, '① BᵀP', '1×2', [[0, 1]]);
          row(6.6, 2, '② R + BᵀPB', '1×1', [[2]]);
          row(4.4, 3, '③ K = ②⁻¹·BᵀPA', '1×2', [[0, .5]]);
          row(1.6, 4, '④ 新的 P', '2×2', [[2, 1], [1, 1.5]]);
        },
        info: s => [R`\(B^\top P_N=[0,1]\begin{bmatrix}1&0\\0&1\end{bmatrix}=[0,\ 1]\)`, R`\(R+B^\top P_NB=1+1=2\)`, R`\(B^\top P_NA=[0,\ 1]\)，除以 2 得 \(K=[0,\ 0.5]\)`, R`\(Q+A^\top A-A^\top P_NBK=\begin{bmatrix}1&0\\0&0\end{bmatrix}+\begin{bmatrix}1&1\\1&2\end{bmatrix}-\begin{bmatrix}0&0\\0&0.5\end{bmatrix}\)`][s.i - 1]
      },
      {
        sec: 'C 调 Q、R', title: '嫌用力贵，小车会怎样',
        q: 'Q 罚偏差，R 罚用力。调它们，增益和走法怎么变？',
        why: ['实际工作里 LQR 的"调参"就是调这两个权重。', '一个数看不出快慢，要连着极点和轨迹一起看。', '日常：赶时间和省油，开法各有讲究｜工业现场：电机发热、部件磨损限制了能用多大力'],
        g: { q: '其他不变，把用力权重 r 从 0.1 调大到 1，小车从 1 米外停过来会怎样？', o: ['起步推力更小，到得更晚', '起步推力和到达快慢都不变', '起步推力更大，到得更早'], a: 0, why: 'R 大表示用力贵，增益从约 2.46 降到 0.87，起步轻，收得慢。' },
        body: R`闭环是 \(x_{k+1}=(A-BK)x_k\)。矩阵 \(M\) 乘向量时，有些向量只被拉伸、方向不变：\(Mv=\lambda v\)，倍数 \(\lambda\) 叫<b>特征值</b>。2×2 时解 \(\det(\lambda I-M)=0\)（\(\det\) 是行列式，即 \(ad-bc\)）。例如 \(M=\begin{bmatrix}0&1\\-0.25&0\end{bmatrix}\)：\(\lambda^2+0.25=0\)，\(\lambda=\pm0.5i\)。复数 \(a+bi\) 的<b>模</b> \(\sqrt{a^2+b^2}\) 是它离原点的距离，这里是 0.5。<br>闭环矩阵的特征值叫<b>极点</b>。画面右上是<b>极点图</b>：两个状态就有两个极点，可能是带 \(i\) 的复数。复数极点表示走法里有来回摆动；离圆心的距离小于 1 才稳定，越靠圆心收得越快。<br>换几组权重对比。只有<b>比例</b>起作用：\(q=10,r=1\) 和 \(q=1,r=0.1\) 给出同一个增益。给速度权重 \(q_v\) 加一点，冲过头会变小。`,
        bodyS: '怕偏差，就调大 q，小车冲得猛；怕费力，就调大 r，小车慢悠悠。<br>看上面的车怎么走、下面的曲线冲过停车点多少。圈里的两个点越靠中心，停得越干脆。',
        one: 'Q 对 R 的比例决定快慢；极点越靠圆心收得越快。', next: '这里用的是固定增益，有限步任务的增益也固定吗？',
        mis: '把 Q 和 R 同时放大十倍会让控制更猛——增益完全不变。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [
          { type: 'chips', k: 'q', label: '位置权重 \\(q\\)', opts: [['1', '1'], ['10', '10']], val: '1' },
          { type: 'chips', k: 'r', label: '用力权重 \\(r\\)', opts: [['0.01', '0.01'], ['0.1', '0.1'], ['1', '1']], val: '0.1' },
          { type: 'chips', k: 'qv', label: '速度权重 \\(q_v\\)', opts: [['0', '0'], ['1', '1']], val: '0' }],
        init(s) { s.t0 = 0; s.sig = ''; },
        draw(g, s, t) {
          const q = +s.q, qv = +s.qv, r = s.locked ? .1 : +s.r, d = dare(q, qv, r), sm = sim(d.K, 30), sig = q + '/' + qv + '/' + r;
          if (s.sig !== sig) { s.sig = sig; s.t0 = t; }
          const st = g.panel(.02, .02, .58, .4, { x: [-1.3, .55], y: [-.12, .5], free: false });
          st.line(-1.25, 0, .5, 0, { c: 'mut', w: 2.5 }); st.line(0, -.04, 0, .4, { c: 'green', dash: true, w: 2 });
          st.poly([[.21, 0], [.37, 0], [.39, .26], [.19, .26]], { fill: 'gold', fa: .5, c: 'gold', w: 2 });
          const k = Math.min(30, Math.floor(((t - s.t0) % 7.5) / T)), x = sm.xs[k], u = k < 30 ? sm.us[k] : 0, p = clamp(x[0], -1.15, .08);
          st.rect(p - .15, .06, .3, .16, { fill: 'blue', fa: .35, c: 'blue', w: 2.5, r: 5 });
          if (Math.abs(u) > .02) st.arrow(p, .34, p + clamp(u * .12, -.45, .45), .34, { c: 'orange', w: 4 });
          const c = g.panel(.6, .02, .98, .4, { title: '极点', x: [-1.25, 1.25], y: [-1.15, 1.15], aspect: 1, pad: { l: 4, r: 4, t: 24, b: 4 } });
          const circ = range(61, i => [Math.cos(i / 60 * 2 * Math.PI), Math.sin(i / 60 * 2 * Math.PI)]);
          c.path(circ, { c: 'mut', w: 1.5 }); c.line(-1.2, 0, 1.2, 0, { c: 'line' }); c.line(0, -1.1, 0, 1.1, { c: 'line' });
          if (!s.locked) d.poles.forEach(z => c.dot(z[0], z[1], { r: 7, c: 'gold' }));
          L.scope(g, .02, .43, .98, .98, { title: '位置 p(t)', x: [0, 6], y: [-1.1, .3], xt: [1, 2, 3, 4, 5], yt: [-1, -.5], cs: [{ P: L.line(sm.xs, T, 0), c: 'blue', w: 3 }], refs: [{ y: 0, c: 'green' }] });
        },
        info: s => { const d = dare(+s.q, +s.qv, +s.r), sm = sim(d.K, 30); return `\\(K=[${fmt(d.K[0])},\\ ${fmt(d.K[1])}]\\)，起步推力 <b>${fmt(Math.abs(sm.us[0]))}</b> 牛<br>极点 ${pm(d.poles[0])} 和 ${pm(d.poles[1])}`; }
      },
      {
        sec: 'C 调 Q、R', title: '有限步和无限步',
        q: '任务只有 25 步时，每一步的增益还是同一个吗？',
        why: ['考试常问有限时域和无限时域的区别。', '步数有限和步数无限，要分开看。', '日常：有截止时间的事和没有截止时间的事｜工业现场：抓一次是定长动作，持续稳住是长期任务'],
        g: { q: '25 步的任务（步长 0.2 秒），从头到尾增益 K 的变化情况是哪一种？', o: ['开头变化剧烈，后面保持不变', '每一步都明显不同，一直在变', '前面几乎不变，临近末尾才变'], a: 2, why: '倒推从末端开始，几步之后 P 就收敛，对应时间轴上靠前的大部分。' },
        body: R`有限时域：从末端 \(P_N=Q_f\) 倒推，每步得到一个 \(K_k\)，一共 \(N\) 个。这里末端权重 \(Q_f\) 是对角元为 10 的对角矩阵。<br>倒推几步后 \(P\) 就稳住了，所以时间轴上前面那一大段增益是常数，等于无限时域的解。画面里最后一步的位置增益 \(K_1\) 总是 0：最后一下推力只改得了速度，改不了末端位置。<b>无限时域</b>就是只用这个常数：\[u_k=-Kx_k\]要它存在且稳定，系统需要能被输入控制住（<b>可镇定</b>），并且不稳定的运动要在代价里看得见（<b>可检测</b>）。`,
        bodyS: '时间还多的时候，做法每一步都一样。只有快收尾时才会变：末端权重大就加大用力，权重是 0 就干脆收手。<br>切换末端权重，看右端的尾巴怎么翘；左边那段平线不动。',
        one: '远离终点时增益是常数，只有末尾几步不同。', next: '目标不是停在原点，而是跟着一个移动目标呢？',
        hard: R`可镇定：所有不稳定模态可控。可检测：\((A,Q^{1/2})\) 的不稳定模态可观。两条成立时代数里卡蒂方程有唯一的半正定镇定解。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'f', label: '末端权重 \\(Q_f\\)', opts: [['0', '0'], ['10', '10'], ['100', '100']], val: '10' }],
        draw(g, s) {
          const f = +s.f, res = L.riccati(L.A(T), L.B(T), [[T, 0], [0, 0]], T * .1, [[f, 0], [0, f]], 25);
          const top = f > 50 ? 26 : 8;
          if (s.locked) {
            const sm = L.roll([-1, 0], 25, T, (k, x) => -(res.K[k][0] * x[0] + res.K[k][1] * x[1]));
            L.scope(g, .02, .03, .98, .97, { title: '这 25 步任务里小车的位置 p(t)', x: [0, 5], y: [-1.1, .3], xt: [1, 2, 3, 4, 5], yt: [-1, -.5], cs: [{ P: L.line(sm.xs, T, 0), c: 'blue', w: 3 }], refs: [{ y: 0, c: 'green' }] });
            g.text(.5, .82, '这 25 步里，增益 K 怎么变？', { bold: 1, c: 'gold', fs: 17 }); return;
          }
          const p = g.panel(.02, .03, .98, .97, { title: '每一步用的增益（横轴：第几步）', x: [-1.5, 25.5], y: [-top * .08, top], pad: { l: 30, r: 10, t: 30, b: 18 } });
          p.axes({ at: [-1.5, 0], xt: [5, 10, 15, 20], yt: f > 50 ? [5, 10, 15, 20] : [2, 4, 6] });
          [[0, 'blue', 'K₁（位置）'], [1, 'purple', 'K₂（速度）']].forEach(([j, c, n], i) => {
            p.clip(() => p.path(res.K.map((k, i2) => [i2, k[j]]), { c, w: 3 }));
            p.text(6, top * (.88 - i * .12), n, { c, bold: 1, fs: 13 });
          });
        },
        info: s => { const f = +s.f, res = L.riccati(L.A(T), L.B(T), [[T, 0], [0, 0]], T * .1, [[f, 0], [0, f]], 25); return `第 0 步 K = [${fmt(res.K[0][0])}, ${fmt(res.K[0][1])}]，最后一步 K = [${fmt(res.K[24][0])}, ${fmt(res.K[24][1])}]`; }
      },
      {
        sec: 'D 用到车上', title: '跟着移动的目标走',
        q: '杯子在传送带上来回移动，手要一直停在它前面固定距离处，怎么办？',
        why: ['抓传送带上的工件、沿规划好的路径走，都是跟踪。', '把"偏差"定义成和参考的差，原来的增益还能用。', '日常：骑车跟着前面的人，看的是相对距离｜工业现场：机械臂沿示教轨迹运动'],
        body: R`参考轨迹给出 \(p_r(t),v_r(t)\) 和它需要的加速度 \(u_r(t)\)。定义偏差 \(e=x-x_r\)，控制写成\[u=u_r-K(x-x_r)\]\(u_r\) 叫<b>前馈</b>（feedforward）：不等出现偏差，提前把该用的力用上。\(-K(x-x_r)\) 是反馈，收拾剩下的误差。参考若符合模型，偏差的动力学和原来一样，所以 \(K\) 直接沿用。`,
        bodyS: '只看"差多远"去追，总是慢半拍；知道目标接下来要加速还是减速，就能同步。<br>切三种做法，看蓝线和虚线贴得有多紧。',
        one: '跟踪等于前馈加对偏差的反馈。', next: '速度传感器没有装，偏差里的速度从哪来？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '做法', opts: [['pos', '只给目标位置'], ['ref', '加目标速度'], ['ff', '再加前馈']], val: 'pos' }],
        draw(g, s, t) {
          const tk = track(s.m), tt = t % 12, k = Math.min(60, Math.floor(tt / T));
          const st = g.panel(.02, .02, .98, .34, { x: [-1.3, .6], y: [-.1, .5], free: false });
          st.line(-1.25, 0, .55, 0, { c: 'mut', w: 2.5 });
          const pr = tk.pr[k], px = tk.xs[k][0];
          st.line(pr, -.04, pr, .4, { c: 'green', dash: true, w: 2.5 });
          st.text(pr, .4, '目标', { c: 'green', bold: 1, fs: 13, dy: -11 });
          st.rect(px - .12, .06, .24, .16, { fill: 'blue', fa: .35, c: 'blue', w: 2.5, r: 5 });
          L.scope(g, .02, .37, .98, .98, { title: '位置：虚线是目标，实线是小车', x: [0, 12], y: [-1.15, .35], xt: [3, 6, 9], yt: [-1, -.5], cs: [{ P: tk.pr.map((v, i) => [i * T, v]), c: 'green', dash: true }, { P: L.line(tk.xs, T, 0), c: 'blue', w: 3 }] });
        },
        info: s => `后半段的最大跟踪误差 <b>${fmt(track(s.m).err)}</b> 米`
      },
      {
        sec: 'D 用到车上', title: '只量得到位置，还带噪声',
        q: '控制律要用速度，传感器只给带抖动的位置。怎么办？',
        why: ['真机上很多状态量不到，或量得很脏。', '模型能预测下一刻在哪，测量能纠正预测，两个合起来比任何一个都准。', '日常：闭眼走几步靠估计，睁眼看一下马上修正｜工业现场：编码器配观测器估速度'],
        body: R`做一个<b>状态估计器</b>（state estimator，也叫观测器）：先用模型推一步得到预测 \(\bar x=A\hat x+Bu\)，再按测量 \(y\) 和预测的差修正\[\hat x=\bar x+G\,(y-\bar p)\]带帽子的 \(\hat x\) 是估计值，\(G\) 是修正增益。控制器照用同一个 \(K\)：\(u=-K\hat x\)。模型线性、噪声是高斯时，"最优估计（卡尔曼滤波）加 LQR"合起来仍是最优的，这叫<b>分离原理</b>（separation principle）；组合叫 LQG（线性二次高斯控制）。<br>画面里估计器起步时猜错了位置，中途小车还被推了一下。`,
        bodyS: '脑子里一直有个"我现在大概在哪"，每看一眼就往看到的方向挪一点。全信眼睛会跟着抖；全不信眼睛就永远不知道被推过。<br>拖"多信测量"，三种情形都试试。',
        one: '状态看不全就先估计，再把估计值代进控制律。', next: '力有上限、杯子不能碰，这些 LQR 写不进去。先补优化的基础。',
        note: '这里的修正增益按一个旋钮简化给出，没有按噪声大小去算卡尔曼增益。',
        hard: R`旋钮值 \(\alpha\) 对应 \(G=[\alpha,\ \beta/T]^\top\)，\(\beta=\alpha^2/(2-\alpha)\)（α-β 滤波器）。\(\alpha=1\) 时速度估计就是两次测量之差除以 \(T\)。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'al', label: '多信测量 \\(\\alpha\\)', min: 0, max: 1, step: .1, val: .4 }],
        draw(g, s, t) {
          const o = observe(s.al), k = Math.min(40, Math.floor((t % 9.5) / T));
          L.scope(g, .02, .02, .98, .5, { title: '位置：点是测量，蓝是真值，金是估计', x: [0, 8], y: [-1.2, .5], xt: [2, 4, 6], yt: [-1, -.5], cs: [{ P: L.line(o.xs.slice(0, k + 1), T, 0), c: 'blue', w: 3 }, { P: L.line(o.hs.slice(0, k + 1), T, 0), c: 'gold', w: 2.5 }] });
          const q = L.scope(g, .02, .52, .98, .98, { title: '速度：蓝是真值，金是估计', x: [0, 8], y: [-1.2, 1.4], xt: [2, 4, 6], yt: [-1, 1], cs: [{ P: L.line(o.xs.slice(0, k + 1), T, 1), c: 'blue', w: 3 }, { P: L.line(o.hs.slice(0, k + 1), T, 1), c: 'gold', w: 2.5 }] });
          const p0 = g.panel(.02, .02, .98, .5, { x: [0, 8], y: [-1.2, .5], pad: { l: 36, r: 12, t: 28, b: 24 }, frame: false });
          p0.clip(() => o.ys.slice(0, k + 1).forEach((y, i) => p0.dot(i * T, y, { r: 3, c: 'mut' })));
        },
        info: s => { const o = observe(s.al); return `速度估计的均方根误差 <b>${fmt(o.rms)}</b> 米/秒`; }
      }
    ],
    quiz: [
      { q: '线性模型加二次代价时，剩余代价 V(x) 是什么形状？', o: ['状态的二次型 xᵀPx', '按指数增长的曲线', '只在原点取值的常数', '和偏差成正比的折线'], a: 0, e: '倒推一步保持二次形式，所以只需记矩阵 P。' },
      { q: '标量系统 x′ = x + u，取 u = −1.2x，偏差会怎样？', o: ['同号地慢慢缩小到零', '每步换号并逐渐缩小', '第一步就停在原点上', '每步换号并逐渐放大'], a: 1, e: '乘数是 1 − 1.2 = −0.2，绝对值小于 1，且为负。' },
      { q: '4 个状态、2 个输入的系统，增益 K 是几乘几？', o: ['2×2', '2×4', '4×2', '4×4'], a: 1, e: 'u = −Kx：2×1 = (2×4)(4×1)。' },
      { q: '把 Q 和 R 同时乘以 10，最优增益 K 怎样？', o: ['大约变成原来的十分之一', '大约变成原来的十倍', '变大，但倍数视系统而定', '一点不变，只有代价放大'], a: 3, e: '目标函数整体乘常数不改变最优解，P 放大十倍，K 不变。' },
      { q: 'N 步有限时域 LQR 的增益，通常在哪里和稳态值差得多？', o: ['靠近末端的几步', '刚开始的几步', '处处差得一样多', '正中间的一段'], a: 0, e: '倒推从末端出发，收敛需要几步，对应时间上的最后几步。' },
      { q: '跟踪参考轨迹时，前馈项 u_r 的作用是什么？', o: ['测量噪声大时用来滤波', '保证推力不超过电机上限', '代替反馈去消除模型误差', '提前给出参考本身需要的力'], a: 3, e: '前馈按参考给力，反馈只处理剩下的偏差；上限它管不了。' }
    ],
    drills: [
      { en: R`Scalar system \(x_{k+1}=2x_k+u_k\), stage cost \(x^2+u^2\), terminal cost \(x_N^2\). Compute \(P_{N-1},K_{N-1},P_{N-2},K_{N-2}\).`, de: R`Skalares System \(x_{k+1}=2x_k+u_k\), Stufenkosten \(x^2+u^2\), Endkosten \(x_N^2\). Berechnen Sie \(P_{N-1},K_{N-1},P_{N-2},K_{N-2}\).`, q: R`\(x_{k+1}=2x_k+u_k\)，阶段代价 \(x^2+u^2\)，末端 \(x_N^2\)。求 \(P_{N-1},K_{N-1},P_{N-2},K_{N-2}\)。`, s: [R`\(K=\dfrac{2P}{1+P}\)，\(P'=1+4P-\dfrac{4P^2}{1+P}\)`, R`由 \(P_N=1\)：\(K_{N-1}=1\)，\(P_{N-1}=1+4-2=3\)`, R`由 \(P=3\)：\(K_{N-2}=6/4=1.5\)，\(P_{N-2}=1+12-9=4\)`], a: R`\(P_{N-1}=3,\ K_{N-1}=1;\ P_{N-2}=4,\ K_{N-2}=1.5\)` },
      { en: R`For the system above find the steady-state solution \(P\), the gain \(K\) and the closed-loop pole. Is the closed loop stable?`, de: R`Bestimmen Sie für dieses System die stationäre Lösung \(P\), die Verstärkung \(K\) und den Pol des geschlossenen Regelkreises. Ist er stabil?`, q: R`同一系统，求稳态 \(P\)、增益 \(K\) 和闭环极点，判断稳定性。`, s: [R`\(P=1+4P-\dfrac{4P^2}{1+P}\) 整理得 \(P^2-4P-1=0\)`, R`取正根 \(P=2+\sqrt5\approx4.24\)`, R`\(K=2P/(1+P)\approx1.62\)，极点 \(2-K\)`], a: R`\(P\approx4.24,\ K\approx1.62\)，极点 \(\approx0.38\)，稳定` },
      { en: R`Double integrator with \(A=\begin{bmatrix}1&1\\0&1\end{bmatrix}\), \(B=\begin{bmatrix}0\\1\end{bmatrix}\), \(Q=I\), \(R=1\), \(P_N=I\). Compute \(K_{N-1}\) and \(P_{N-1}\).`, de: R`Doppelintegrator mit \(A=\begin{bmatrix}1&1\\0&1\end{bmatrix}\), \(B=\begin{bmatrix}0\\1\end{bmatrix}\), \(Q=I\), \(R=1\), \(P_N=I\). Berechnen Sie \(K_{N-1}\) und \(P_{N-1}\).`, q: R`\(A=\begin{bmatrix}1&1\\0&1\end{bmatrix}\)，\(B=\begin{bmatrix}0\\1\end{bmatrix}\)，\(Q=I\)，\(R=1\)，\(P_N=I\)。求 \(K_{N-1}\) 和 \(P_{N-1}\)。`, s: [R`\(R+B^\top B=2\)，\(B^\top A=[0,\ 1]\)，\(K=[0,\ 0.5]\)`, R`\(P=I+A^\top A-A^\top BK\)`, R`\(A^\top A=\begin{bmatrix}1&1\\1&2\end{bmatrix}\)，\(A^\top BK=\begin{bmatrix}0&0\\0&0.5\end{bmatrix}\)`], a: R`\(K=[0,\ 0.5]\)，\(P=\begin{bmatrix}2&1\\1&2.5\end{bmatrix}\)` },
      { en: R`The same double integrator is controlled with \(u=-[0.5,\ 1]\,x\). Compute the closed-loop poles and decide whether the system is stable.`, de: R`Derselbe Doppelintegrator wird mit \(u=-[0{,}5,\ 1]\,x\) geregelt. Berechnen Sie die Pole des geschlossenen Kreises und beurteilen Sie die Stabilität.`, q: R`同一双积分器，用 \(u=-[0.5,\ 1]x\)。求闭环极点并判断稳定性。`, s: [R`\(A-BK=\begin{bmatrix}1&1\\-0.5&0\end{bmatrix}\)`, R`特征方程 \(\lambda^2-\lambda+0.5=0\)`, R`\(\lambda=0.5\pm0.5i\)`], a: R`\(|\lambda|\approx0.71<1\)，稳定，带摆动` }
    ],
    summary: [
      { t: '二次剩余代价', d: '整张表缩成一个矩阵', f: R`V=x^\top Px` },
      { t: '增益', d: '推力和偏差成正比', f: R`K=(R+B^\top PB)^{-1}B^\top PA` },
      { t: '里卡蒂递推', d: '从末端往回', f: R`P'=Q+A^\top PA-A^\top PBK` },
      { t: '稳定', d: '闭环极点都在单位圆内', f: R`|\lambda(A-BK)|<1` },
      { t: '跟踪', d: '前馈加反馈', f: R`u=u_r-K(x-x_r)` },
      { t: '输出反馈', d: '先估计再控制', f: R`u=-K\hat x` }
    ],
    read: [
      { b: 'bertsekas', s: '第 1 卷线性系统与二次代价部分', t: '看里卡蒂方程的推导和稳态解的存在条件' },
      { b: 'stengel', s: '线性二次控制和状态估计部分', t: '看 LQG 与分离原理' }
    ]
  });

  /* 跟踪：目标 −0.5 + 0.4 sin t */
  function track(mode) {
    const K = dare(1, 0, .1).K, ref = t => [-.5 + .4 * Math.sin(t), .4 * Math.cos(t), -.4 * Math.sin(t)];
    const r = L.roll([-1, 0], 60, T, (k, x) => { const [p, v, a] = ref(k * T); return (mode === 'ff' ? a : 0) - K[0] * (x[0] - p) - K[1] * (x[1] - (mode === 'pos' ? 0 : v)); });
    const pr = range(61, i => ref(i * T)[0]);
    let err = 0;
    for (let i = 30; i <= 60; i++) err = Math.max(err, Math.abs(r.xs[i][0] - pr[i]));
    return { xs: r.xs, pr, err };
  }
  /* 观测器：测量 = 真位置 + 固定的一串伪噪声；第 20 步速度被推了 +0.6 */
  function observe(al) {
    const K = dare(1, 0, .1).K, be = al * al / (2 - al), noise = k => .06 * Math.sin(12.9898 * (k + 1)) * Math.cos(4.1414 * (k + 2) * (k + 1));
    let x = [-1, 0], h = [-.6, 0];
    const xs = [x], hs = [h], ys = [x[0] + noise(0)];
    for (let k = 0; k < 40; k++) {
      const u = -(K[0] * h[0] + K[1] * h[1]);
      x = L.step(x, u, T);
      if (k === 19) x = [x[0], x[1] + .6];
      const y = x[0] + noise(k + 1), b = L.step(h, u, T), e = y - b[0];
      h = [b[0] + al * e, b[1] + be / T * e];
      xs.push(x); hs.push(h); ys.push(y);
    }
    const rms = Math.sqrt(xs.reduce((s, z, i) => s + (z[1] - hs[i][1]) ** 2, 0) / xs.length);
    return { xs, hs, ys, rms };
  }
})();
