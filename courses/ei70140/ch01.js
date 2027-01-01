/* EI70140 第 1 章：最优控制问题。任务 → 状态 → 模型 → 欧拉离散 → 代价 → 权重 → 约束 → 标准写法 → 穷举 → 开环 → 闭环 → 倒立摆 */
(function () {
  const R = String.raw, L = LIB_ei70140, { seg, fmt, range, clamp } = LA;

  /* 舞台：小车 + 杯子，放在画面的一块里 */
  const stage = (g, v0, v1, o = {}) => g.panel(o.u0 == null ? .02 : o.u0, v0, o.u1 == null ? .98 : o.u1, v1, { title: g.narrow ? null : o.title, x: o.x || (g.narrow ? [-1.3, .66] : [-1.55, .78]), y: g.narrow ? [-.05, .46] : [-.14, .66], free: false });
  /* 第 1 步：先用 F 推 t1 秒，再用 F 反向刹 t1 秒，从 p = −1 出发（解析解） */
  const push = (F, t1) => {
    const at = t => {
      if (t < t1) return { p: -1 + .5 * F * t * t, v: F * t, u: F };
      if (t < 2 * t1) { const d = t - t1; return { p: -1 + .5 * F * t1 * t1 + F * t1 * d - .5 * F * d * d, v: F * t1 - F * d, u: -F }; }
      return { p: -1 + F * t1 * t1, v: 0, u: 0 };
    };
    const end = -1 + F * t1 * t1;
    let tc = null;
    if (end > L.CUP) for (let t = 0; t <= 2 * t1 + 1e-9; t += .005) if (at(t).p > L.CUP) { tc = t; break; }
    return { at, end, tc, time: 2 * t1, eff: F * F * 2 * t1 };
  };
  /* 沿着一条离散轨迹插值 */
  const interp = (xs, T, t) => { const k = clamp(Math.floor(t / T), 0, xs.length - 1), j = Math.min(k + 1, xs.length - 1), a = clamp(t / T - k, 0, 1); return [xs[k][0] + (xs[j][0] - xs[k][0]) * a, xs[k][1] + (xs[j][1] - xs[k][1]) * a]; };
  const hitTime = (xs, T) => { for (let t = 0; t <= (xs.length - 1) * T; t += .01) if (interp(xs, T, t)[0] > L.CUP) return t; return null; };
  /* 让小车沿轨迹走；撞上杯子就停在撞的位置 */
  const ride = (g, xs, us, T, tau, o = {}) => {
    const tc = hitTime(xs, T), hit = tc != null && tau >= tc, x = hit ? [L.CUP, 0] : interp(xs, T, tau), k = Math.floor(tau / T);
    L.stage(g, { hit });
    L.cart(g, x[0], { v: x[1], u: !hit && us && k < us.length ? clamp(us[k], -2, 2) : 0, c: o.c });
  };
  /* 第 9 步：每步推力只能取 −1、0、+1，把 3^N 串全部算一遍 */
  const W9 = { qp: 1, qv: 0, r: .25, fp: 4, fv: 1 };
  const brute = N => {
    const all = [], n = 3 ** N;
    let best = null;
    for (let i = 0; i < n; i++) {
      let c = i;
      const us = range(N, () => { const u = (c % 3) - 1; c = Math.floor(c / 3); return u; });
      const tr = L.roll([-1, 0], N, .5, k => us[k]);
      const J = L.cost(tr.xs, us, W9);
      all.push(tr.xs.map((x, k) => [k * .5, x[0]]));
      if (!best || J < best.J - 1e-12) best = { J, us, xs: tr.xs };
    }
    return { all, best, n };
  };
  /* 第 10、11 步：第 8 步时小车被碰一下 */
  const bumped = d => {
    const P = L.plan(.1), nom = L.roll([-1, 0], 25, .2, P.u), kick = k => k === 7 ? d : 0;
    return { nom, open: L.roll([-1, 0], 25, .2, k => nom.us[k], kick), closed: L.roll([-1, 0], 25, .2, P.u, kick) };
  };
  /* 第 12 步：倒立摆，θ0 = 0.2 弧度 */
  const pendRun = k => {
    let x = [.2, 0];
    const out = [x.slice()];
    for (let i = 0; i < 400; i++) { if (Math.abs(x[0]) < Math.PI) x = L.pend(x, z => -k * z[0] - 4 * z[1], .01); else x = [Math.sign(x[0]) * Math.PI, 0]; out.push(x.slice()); }
    return out;
  };

  RCI.chapter(1, {
    title: '最优控制问题', en: 'Optimal Control Problems',
    intro: {
      need: '会解一次方程，知道"速度是位置每秒变多少"。导数、状态这些词，第一次用到时当场讲。',
      goals: ['给一个任务写出状态、输入、模型、代价、约束', '用欧拉法手算一步离散模型', '给一条轨迹算出总代价', '说清开环和闭环的区别，以及闭环为什么扛得住扰动']
    },
    steps: [
      {
        sec: 'A 任务与状态', title: '手伸向杯子，推多大力才好',
        q: '机器人要把手停到杯子前面。该怎么推，什么时候刹？',
        why: ['学完这一章，机器人多会一件事：把"做好这个动作"写成一道能计算的题。', '人靠手感试几次就会；机器人得有一个说得清的标准，再按标准算。', '日常：停车时想快点停好，又怕撞到前车｜工业现场：贴片机要又快又稳地停到焊点上方'],
        g: { q: '现在推力 1、推 1 秒再刹 1 秒，正好停在杯子前。把推力和刹车力都改成 2，时间不变，会怎样？', o: ['停在原处，只是到得快些', '半路就停下，到不了杯子', '冲到两倍远处，撞翻杯子'], a: 2, why: '走出的距离是"推力 × 时间的平方"。时间不变、推力翻倍，距离也翻倍，杯子就被撞了。' },
        body: R`把手爪看成一辆质量 1 kg 的小车，从停车点左边 1 米处出发。做法很简单：用力 \(F\) 向前推 \(t_1\) 秒，再用同样的力向后刹 \(t_1\) 秒。停下时走了 \(F\,t_1^2\) 米，所以要停准，得让 \(F\,t_1^2=1\)。<br>停得准的组合有很多。想<b>快</b>（\(2t_1\) 小），就得大力气；想<b>省力</b>（画面用 \(F^2\times\) 用时来记），就得慢；想<b>不洒</b>，一步都不能冲过头。三件事互相牵扯。`,
        bodyS: '端一杯水走到桌边。走得急，停下那一下水就晃出来；走得太慢，半天到不了；一直绷着劲，胳膊又酸。<br>画面里两个旋钮是"用多大劲"和"推多久"。拧一拧，看小车停在哪、花了几秒、费了多少力。想三样都好，只能挑一个折中。',
        one: '快、省力、不撞翻，三个要求互相牵扯。', next: '要让机器人自己挑推力，它得先知道什么？',
        note: '地面当作没有摩擦；"费力"用推力的平方乘时间，只是一种记法，第 5 步开始会正式定义代价。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'F', label: '推力 \\(F\\)（牛）', min: .5, max: 3, step: .25, val: 2, fmt: v => fmt(v, 2) }, { k: 't1', label: '推多久 \\(t_1\\)（秒）', min: .5, max: 1.5, step: .05, val: 1 }],
        draw(g, s, t) {
          const m = push(s.locked ? 1 : s.F, s.locked ? 1 : s.t1), tau = s.locked ? 0 : t % (m.time + 1.8), hit = m.tc != null && tau >= m.tc, q = m.at(Math.min(tau, m.time));
          const p = s.locked ? stage(g, .08, .92, { x: [-1.3, .66] }) : stage(g, .03, .55);
          L.stage(p, { hit });
          L.cart(p, hit ? L.CUP : q.p, { u: hit ? 0 : q.u * .5, v: hit ? 0 : q.v });
          p.text(-1, .5, '起点 p = −1 m', { fs: 12, c: 'mut' });
          if (s.locked) { p.text(-.72, .4, g.narrow ? '力改成 2？' : '力都改成 2，停在哪？', { bold: 1, c: 'gold', fs: g.narrow ? 13 : 17 }); return; }
          const rows = [['用时 2t₁（秒）', m.time, 3, 'blue'], ['费力 F²·2t₁', m.eff, 27, 'orange'], ['停下处离停车点（米）', Math.abs(m.end), 2, Math.abs(m.end) <= L.CUP ? 'green' : 'red']];
          rows.forEach(([n, v, mx, c], i) => { const y = .39 - i * .12; g.text(.04, y, n, { align: 'left', fs: g.narrow ? 12 : 14 }); const x0 = g.narrow ? .52 : .4; g.rect(x0, y - .025, .34, .05, { fill: 'gray', fa: .12, c: null }); g.rect(x0, y - .025, .34 * Math.min(1, v / mx), .05, { fill: c, fa: .85, c: null }); g.text(x0 + .36, y, fmt(v, 2), { align: 'left', fs: 13, bold: 1, c }); });
        },
        info: s => { const m = push(s.F, s.t1); return m.end > L.CUP ? `停车点在 0，小车要冲到 ${fmt(m.end)} 米：<b class="no">撞翻杯子</b>` : m.end < -L.CUP ? `停在 ${fmt(m.end)} 米：<b class="no">还没到</b>` : `停在 ${fmt(m.end)} 米：<b class="ok">停准了</b>，用时 ${fmt(m.time)} 秒，费力 ${fmt(m.eff)}`; }
      },
      {
        sec: 'A 任务与状态', title: '状态：决定下一步要看哪些量',
        q: '决定下一下推还是刹，光看小车现在在哪够吗？',
        why: ['控制器每一步都要做决定，它手上必须有够用的信息。', '信息少了会判断错；把够用的那几个量叫做状态。', '日常：倒车入库只看离墙多远不够，还要看车速｜工业现场：关节控制器同时读角度和角速度'],
        body: R`两辆小车都在停车点左边 0.5 米。上面那辆静止，下面那辆正以 1.2 m/s 冲向杯子。上面的该推，下面的该刹。<br><b>状态</b>（state）是决定以后会怎样所需的全部信息。这辆小车的状态是两个数：位置 \(p\)（米）和速度 \(v\)（米/秒），写成一个向量 \(\mathbf x=\begin{bmatrix}p\\v\end{bmatrix}\)。右边的平面叫状态平面：横轴是 \(p\)，纵轴是 \(v\)，<b>一个状态就是平面上一个点</b>。`,
        bodyS: '只告诉你"车离墙 1 米"，你没法决定踩油门还是刹车。再加一句"正在以每秒 1 米靠近"，马上就知道了。<br>画面右边那张图把两个数合成一个点。拖动下面的旋钮，看小车变化时，那个点在图上怎么走。',
        one: '状态 = 预测未来需要的全部数：这里是位置和速度。', next: '知道状态以后，怎么知道推一下会发生什么？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'p', label: '下车位置 \\(p\\)', min: -1.2, max: 0, step: .05, val: -.5 }, { k: 'v', label: '下车速度 \\(v\\)', min: -.5, max: 1.5, step: .05, val: 1.2 }],
        draw(g, s) {
          const n = g.narrow, a = n ? [.02, .01, .98, .3] : [.02, .03, .55, .47], b = n ? [.02, .31, .98, .6] : [.02, .5, .55, .94], c = n ? [.02, .61, .98, .99] : [.57, .03, .98, .94];
          [[a, -.5, 0, '上面的车：静止', 'blue'], [b, s.p, s.v, n ? '下面的车' : '下面的车：旋钮控制', 'purple']].forEach(([r, p0, v0, title, col]) => {
            const P = g.panel(r[0], r[1], r[2], r[3], { title: n ? null : title, x: n ? [-1.3, .62] : [-1.55, .78], y: n ? [-.05, .46] : [-.14, .6], free: false });
            L.stage(P); L.cart(P, p0, { v: v0, c: col });
            if (n) P.text(-1, .4, p0 === -.5 && v0 === 0 ? '上：静止' : '下：在动', { c: col, bold: 1, fs: 13 });
          });
          const q = g.panel(c[0], c[1], c[2], c[3], { title: '状态平面（p, v）', x: [-1.35, .45], y: [-.8, 1.75], pad: { l: 30, r: 14, t: 28, b: 14 } });
          q.axes({ xt: [-1], yt: g.narrow ? [-.5, 1.5] : [-.5, .5, 1, 1.5] });
          q.text(.36, 0, 'p', { dy: 14, c: 'mut' }); q.text(0, 1.68, 'v', { dx: 12, c: 'mut' });
          q.dot(0, 0, { r: 6, c: 'green', label: '目标' });
          q.dot(-.5, 0, { r: 7, c: 'blue' }); q.text(-.5, 0, '上', { c: 'blue', bold: 1, dy: 18 });
          q.dot(s.p, s.v, { r: 8, c: 'purple' }); q.text(s.p, s.v, '下', { c: 'purple', bold: 1, dy: -16 });
          q.line(s.p, 0, s.p, s.v, { c: 'gray', dash: true }); q.line(0, s.v, s.p, s.v, { c: 'gray', dash: true });
        },
        info: s => R`下面的车：\(\mathbf x=(${fmt(s.p)},\ ${fmt(s.v)})\)。如果不推不刹，1 秒后位置是 <b>${fmt(s.p + s.v)}</b> 米`
      },
      {
        sec: 'B 模型', title: '模型：推一下，状态怎么变',
        q: '知道现在的状态，再给一个推力，状态接下来怎么变？',
        why: ['机器人想提前知道"这么推会到哪"，就要有一条能算的规则。', '这条规则叫模型；有了它就能在电脑里先试，不用拿真机撞。', '日常：烧水壶功率越大水温升得越快｜工业现场：离线仿真机械臂轨迹，确认不撞再上真机'],
        body: R`规则写成"<b>变化率</b>"。\(\dot p\)（字母上加一点）读作 p 的导数，意思是 p 每秒变多少，它就是速度：\[\dot p = v,\qquad \dot v = u\]第二条说：推力 \(u\)（牛）除以质量 1 kg 就是加速度。两条合起来记作 \(\dot{\mathbf x}=f(\mathbf x,u)\)。<br>\(u\) 叫<b>控制输入</b>：控制器能直接决定的只有它，\(p\)、\(v\) 靠它间接改变。这种"积两次才到位置"的系统叫<b>双积分器</b>。`,
        bodyS: '你不能直接把车"放"到某个位置，能做的只是踩油门或踩刹车。踩下去先改变的是速度变化的快慢，速度攒起来，位置才跟着走。<br>拖动推力：上面的曲线是速度，永远是一条直线；下面的曲线是位置，是弯的：推力为正就往上弯，为负就往下弯。模型就是这两条曲线背后的规矩。',
        one: '模型回答：此刻状态加输入，状态以什么速度变。', next: '电脑不能无限细地算。怎么切成一步一步？',
        hard: R`把两条式子写成矩阵：\[\dot{\mathbf x}=\begin{bmatrix}0&1\\0&0\end{bmatrix}\mathbf x+\begin{bmatrix}0\\1\end{bmatrix}u\]第一行读作"\(\dot p=0\cdot p+1\cdot v\)"，第二行读作"\(\dot v=u\)"。这种写法叫<b>状态空间</b>表示：以后无论是机械臂还是无人机，只是矩阵变大。当 \(u\) 不变时可直接解出 \[v(t)=v_0+ut,\quad p(t)=p_0+v_0t+\tfrac12ut^2\]`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'u', label: '推力 \\(u\\)（牛）', min: -.5, max: 2, step: .25, val: .75, fmt: v => fmt(v, 2) }],
        draw(g, s, t) {
          const tau = Math.min(t % 2.6, 1.5), at = x => [-1 + .5 * s.u * x * x, s.u * x], q = at(tau), hit = q[0] > L.CUP;
          const p = stage(g, .02, .34);
          L.stage(p, { hit }); L.cart(p, hit ? L.CUP : q[0], { v: hit ? 0 : q[1], u: hit ? 0 : s.u * .5 });
          const P = i => range(61, k => [k * .025, at(k * .025)[i]]);
          const a = L.scope(g, .02, .36, .98, .66, { title: '速度 v(t)', x: [0, 1.5], y: [-1, 3.2], xt: [.5, 1, 1.5], yt: g.narrow ? [2] : [1, 2, 3], cs: [{ P: P(1), c: 'purple' }] });
          const b = L.scope(g, .02, .68, .98, .98, { title: '位置 p(t)', x: [0, 1.5], y: [-2, 1.4], xt: [.5, 1, 1.5], yt: [-1, 1], cs: [{ P: P(0), c: 'blue' }], refs: [{ y: 0, c: 'green', label: '停车点' }] });
          a.dot(tau, q[1], { r: 6, c: 'purple' }); b.dot(tau, q[0], { r: 6, c: 'blue' });
        },
        info: s => R`起点 \(\mathbf x=(-1,0)\)。\(t=1\) 秒时 \(v=${fmt(s.u)}\)，\(p=${fmt(-1 + .5 * s.u)}\)`
      },
      {
        sec: 'B 模型', title: '把连续的运动切成一步步来算',
        q: '控制器每隔 T 秒决定一次。怎么从这一步的状态算出下一步的？',
        why: ['电脑一拍一拍地工作，决定和计算都只在离散的时刻发生。', '切成步以后，整段运动就是一张表格，代价和约束也能逐步算。', '日常：记账按天记，不记每一秒｜工业现场：机器人控制器常见的周期是 1 毫秒量级'],
        g: { q: '小车静止在 p = −1，推力 u = 2。用欧拉法走一步 T = 0.5 秒，算出的新位置是？', o: ['−0.75，往前走了 0.25 米', '0，往前走了整整 1 米', '−1，位置还完全没有移动'], a: 2, why: '欧拉法用这一步开始时的速度算位置，开始时速度是 0，所以位置不变；这一步只把速度加到 1。' },
        body: R`<b>欧拉法</b>（Euler）假设这一步里变化率不变，用开始时刻的值：\[p_{k+1}=p_k+T\,v_k,\qquad v_{k+1}=v_k+T\,u_k\]下标 \(k\) 是第几步，\(T\)（秒）是<b>步长</b>。合起来记作 \(\mathbf x_{k+1}=f(\mathbf x_k,u_k)\)。<br>它是近似：真实的小车在第一步里就走了 \(\tfrac12uT^2=0.25\) 米。步长切得越小，误差越小。画面里拖步长看看。`,
        bodyS: '看天气预报那样推算："现在是 1 米远，现在速度是 0，半秒后就还在 1 米远。"它没有想到这半秒里车已经在动了。<br>步子越小，这种"看走眼"就越少。画面里灰线是真实的运动，蓝点连线是一步步推算出来的，换小步长，两条线就贴在一起。',
        one: '欧拉一步：新状态 = 旧状态 + 步长 × 此刻的变化率。', next: '能一步步算出运动了。哪一条运动最好？',
        ex: { q: R`起点 \(\mathbf x_0=(-1,0)\)，\(T=0.5\)，\(u_0=2\)，\(u_1=-2\)。求 \(\mathbf x_1,\mathbf x_2\)。`, s: [R`\(p_1=p_0+Tv_0=-1+0.5\times0=-1\)`, R`\(v_1=v_0+Tu_0=0+0.5\times2=1\)`, R`\(p_2=p_1+Tv_1=-1+0.5\times1=-0.5\)`, R`\(v_2=v_1+Tu_1=1+0.5\times(-2)=0\)`], a: R`\(\mathbf x_1=(-1,1)\)，\(\mathbf x_2=(-0.5,0)\)` },
        mis: '把 $v_{k+1}$ 代进位置那一行。欧拉法两行都用第 k 步的旧值。'.replace('$v_{k+1}$', '\\(v_{k+1}\\)'),
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'T', label: '步长 \\(T\\)', opts: [[1, '1 秒'], [.5, '0.5'], [.25, '0.25'], [.1, '0.1']], val: .5 }],
        draw(g, s, t) {
          const T = +s.T, N = Math.round(2 / T), u = k => k * T < 1 - 1e-9 ? 1 : -1, tr = L.roll([-1, 0], N, T, u);
          const exact = x => x <= 1 ? -1 + x * x / 2 : -.5 + (x - 1) - (x - 1) ** 2 / 2;
          const k = s.locked ? 0 : Math.min(N, Math.floor(t * N / 2.5)), p = stage(g, .02, .34);
          L.stage(p); L.cart(p, tr.xs[k][0], { v: tr.xs[k][1] });
          const q = L.scope(g, .02, .36, .98, .98, { title: s.locked ? '位置 p(t)' : '位置 p(t)：灰＝真实，蓝＝欧拉', x: [0, 2], y: [-1.15, .15], xt: [.5, 1, 1.5, 2], yt: [-1, -.5], refs: [{ y: 0, c: 'green', label: '停车点' }] });
          if (s.locked) { q.dot(0, -1, { r: 7, c: 'blue', label: '起点' }); return; }
          q.path(range(81, i => [i * .025, exact(i * .025)]), { c: 'gray', w: 3 });
          q.path(tr.xs.slice(0, k + 1).map((x, i) => [i * T, x[0]]), { c: 'blue', w: 2.5 });
          tr.xs.slice(0, k + 1).forEach((x, i) => q.dot(i * T, x[0], { r: T < .2 ? 3 : 5, c: 'blue' }));
          q.line(1, -1.15, 1, .1, { c: 'gray', dash: true });
        },
        info: s => { const T = +s.T; return R`前 1 秒推 \(u=1\)，后 1 秒刹 \(u=-1\)。\(t=1\) 秒时真实位置 −0.50，欧拉法算出 <b>${fmt(-.5 - T / 2)}</b>，差 ${fmt(T / 2)} 米`; }
      },
      {
        sec: 'C 代价与约束', title: '代价：把"好"变成一个数',
        q: '两种推法，怎么比出哪种更好？',
        why: ['机器人要自己挑推法，就需要能比大小的数。', '代价把快、省力、停得准合成一个分数，越小越好。', '日常：打车软件按路程和时间算一个价钱｜工业现场：规划器用代价函数给上百条候选路径打分'],
        body: R`最优控制里习惯<b>取最小</b>。<b>代价函数</b>（cost function）由两部分相加：\[J=\sum_{k=0}^{N-1}\ell(\mathbf x_k,u_k)+V_N(\mathbf x_N)\]\(\ell\) 是<b>阶段代价</b>（每一步记一次），\(V_N\) 是<b>终端代价</b>（只看最后停在哪），\(N\) 是步数。<br>画面里 \(N=2\)、\(T=0.5\)，取 \(\ell=p^2+0.25u^2\)，\(V_N=4p_N^2+v_N^2\)。换三种推法，看分数怎么加出来。`,
        bodyS: '像给一次停车打分：每走一步，离目标远扣分，用力猛也扣分；停下那一刻离得远，还要重重扣一笔。扣分最少的推法就是最好的。<br>画面里每根柱子是一步扣的分：蓝色是"离得远"，橙色是"用了力"。右边合计。换换推法，看哪部分涨、哪部分降。',
        one: '总代价 = 每步阶段代价之和 + 终端代价，越小越好。', next: '"离得远"和"用了力"两项，凭什么这么配比？',
        ex: { q: R`起点 \((-1,0)\)，\(T=0.5\)，\(u=(2,-2)\)。\(\ell=p^2+0.25u^2\)，\(V_N=4p^2+v^2\)。求 \(J\)。`, s: [R`轨迹：\(\mathbf x_1=(-1,1)\)，\(\mathbf x_2=(-0.5,0)\)`, R`第 0 步：\(\ell=(-1)^2+0.25\times2^2=2\)`, R`第 1 步：\(\ell=(-1)^2+0.25\times(-2)^2=2\)`, R`终端：\(V_N=4\times(-0.5)^2+0=1\)`], a: R`\(J=2+2+1=5\)` },
        hard: R`\(J\) 只要由阶段项和终端项相加，后面几章的动态规划就能用。常见的二次型写法是 \(\ell=\mathbf x^{\top}\mathbf Q\mathbf x+r u^2\)，\(\mathbf Q\) 是一个对称矩阵，这里 \(\mathbf Q=\mathrm{diag}(1,0)\)、\(r=0.25\)。第 4 章专讲这种情形。如果代价来自连续时间的积分 \(\int \ell\,dt\)，离散化后每步要乘 \(T\)。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '推法', opts: [[2, '猛推 (2, −2)'], [1, '轻推 (1, −1)'], [0, '不推 (0, 0)']], val: 2 }],
        draw(g, s, t) {
          const u = [+s.m, -s.m], tr = L.roll([-1, 0], 2, .5, k => u[k]), rows = [0, 1].map(k => [tr.xs[k][0] ** 2, .25 * u[k] ** 2]);
          rows.push([4 * tr.xs[2][0] ** 2 + tr.xs[2][1] ** 2, 0]);
          const p = stage(g, .02, .36);
          L.stage(p); const now = interp(tr.xs, .5, Math.min(1, t % 2.4)); L.cart(p, now[0], { v: now[1] });
          const q = g.panel(.02, .38, .98, .98, { title: '每一步扣的分', x: [0, 4], y: [-.9, 4.8], pad: { l: 10, r: 10, t: 28, b: 8 } });
          q.line(.15, 0, 3.05, 0, { c: 'mut' });
          rows.forEach(([a, b], i) => {
            const x = .3 + i * .95;
            q.rect(x, 0, .55, a, { fill: 'blue', fa: .8, c: null });
            q.rect(x, a, .55, b, { fill: 'orange', fa: .9, c: null });
            q.text(x + .275, a + b, fmt(a + b), { bold: 1, dy: -11, fs: 14 });
            q.text(x + .275, 0, i < 2 ? '第 ' + i + ' 步' : '终端', { dy: 14, fs: 12, c: 'mut' });
          });
          const J = rows.reduce((n, r) => n + r[0] + r[1], 0);
          q.text(3.55, 2.6, '合计 J', { c: 'mut', fs: 13 }); q.text(3.55, 1.9, fmt(J), { bold: 1, fs: 26, c: 'gold' });
          q.text(.3, 4.55, '蓝：离得远　橙：用了力', { align: 'left', fs: 12, c: 'mut' });
        },
        info: s => { const u = [+s.m, -s.m], tr = L.roll([-1, 0], 2, .5, k => u[k]); return R`轨迹 \(p:\ ${tr.xs.map(x => fmt(x[0])).join(R`\to `)}\)，\(J=${fmt(L.cost(tr.xs, u, W9))}\)`; }
      },
      {
        sec: 'C 代价与约束', title: '权重：力气的价钱改了，选谁',
        q: '"用了力"扣得更重或更轻，最划算的推法会变吗？',
        why: ['同一个任务，电池紧张和赶时间时，想要的动作不一样。', '权重就是这个偏好的旋钮，改它不用改控制器的结构。', '日常：赶时间就打车，省钱就坐公交｜工业现场：调机时常常只改权重，让动作变柔和'],
        g: { q: '力气的价钱 r 从 0.25 调到 2。猛推、轻推、不推三种推法里，哪种总代价最小？', o: ['不推 (0, 0)', '轻推 (1, −1)', '猛推 (2, −2)'], a: 0, why: '力气越贵，推得越多扣得越多。r = 2 时猛推扣 19、轻推扣 8.25，一步不动只扣 6。' },
        body: R`把阶段代价写成 \(\ell=p^2+r\,u^2\)，\(r\) 是<b>权重</b>（weight）：力气的价钱。三种推法的总代价随 \(r\) 是三条直线：<br><table><tr><th>推法</th><th>总代价</th></tr><tr><td>猛推</td><td>\(3+8r\)</td></tr><tr><td>轻推</td><td>\(4.25+2r\)</td></tr><tr><td>不推</td><td>\(6\)</td></tr></table>\(r&lt;0.21\) 猛推最好；\(0.21&lt;r&lt;0.875\) 轻推最好；再贵就干脆不推。<b>最优</b>永远是"对这个代价而言"最优。`,
        bodyS: '打车很快但贵，走路免费但慢。钱要紧时你走路，时间要紧时你打车。"最好"取决于你把什么看得重。<br>画面里三条线是三种推法的总扣分。拖动 r，竖线移过去，落在最低那条线上的就是冠军。注意冠军换了两次。',
        one: '权重改变偏好，最优解跟着变。', next: '有些要求不是"贵一点"，是根本不许。怎么写？',
        mis: '以为权重只影响分数大小。只有各项的比例变了，冠军才会换；所有项一起乘 10 不改变最优解。',
        hard: R`只要把所有权重乘同一个正数，\(J\) 整体放大，取最小的那个 \(u\) 不变。所以起作用的是相对大小。后面第 4 章里，把状态的权重 \(\mathbf Q\) 调大会推得更猛，把输入的权重调大会推得更柔。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'r', label: '力气价钱 \\(r\\)', min: 0, max: 2, step: .05, val: .25 }],
        draw(g, s) {
          const F = [r => 3 + 8 * r, r => 4.25 + 2 * r, () => 6], C = ['red', 'blue', 'gray'], N = ['猛推', '轻推', '不推'];
          const q = g.panel(.02, .03, .98, .97, { title: '三种推法的总代价', x: [0, 2.3], y: [0, 20], pad: { l: 32, r: 8, t: 30, b: 30 } });
          q.axes({ at: [0, 0], xt: [.5, 1, 1.5, 2], yt: [5, 10, 15] });
          q.text(2.22, 0, 'r', { dy: -10, c: 'mut' });
          if (s.locked) { q.text(1.1, 11, '先猜，再看三条线', { c: 'mut', bold: 1 }); return; }
          F.forEach((f, i) => { q.path([[0, f(0)], [2, f(2)]], { c: C[i], w: 3 }); q.text(2, f(2), N[i], { c: C[i], bold: 1, dx: 4, align: 'left', fs: 13 }); });
          const w = [0, 1, 2].reduce((a, i) => F[i](s.r) < F[a](s.r) ? i : a, 0);
          q.line(s.r, 0, s.r, 20, { c: 'gold', dash: true, w: 2 });
          F.forEach((f, i) => q.dot(s.r, f(s.r), { r: i === w ? 9 : 4, c: C[i] }));
        },
        info: s => { const v = [3 + 8 * s.r, 4.25 + 2 * s.r, 6], n = ['猛推', '轻推', '不推'], m = Math.min(...v); return R`\(r=${fmt(s.r)}\)：猛推 ${fmt(v[0])}，轻推 ${fmt(v[1])}，不推 ${fmt(v[2])}。最省的是 <b>${n[v.indexOf(m)]}</b>`; }
      },
      {
        sec: 'C 代价与约束', title: '约束：和代价分开写的要求',
        q: '电机只有那么大力气，杯子也碰不得。这种要求怎么写进问题里？',
        why: ['代价里的东西可以用别的好处换掉，硬性的要求不能换。', '把它单独写成约束，算出的动作才能在真机上执行。', '日常：导航可以绕远路省钱，但不能闯红灯｜工业现场：关节限位和最大力矩是硬限制，超了会报警停机'],
        g: { q: '算出的最优推力最大要 6.35 牛，电机只给 1 牛。办法：超出部分砍掉，其余照原来的规则推。结果？', o: ['只是慢一些，照样稳稳停住', '冲过停车点，最后撞上杯子', '推力太小，停在半路到不了'], a: 1, why: '原来的规则指望着后半程能猛刹；砍掉以后刹不住，车就冲过头了。' },
        body: R`<b>约束</b>（constraint）是必须成立的条件，写在代价外面，比如\[|u_k|\le u_{\max},\qquad p_k\le 0.05\]第一条限制推力，第二条说"不许撞到杯子"。<br>事后把超限的推力砍掉（画面里的"超了就砍"）并不能保证第二条。要在<b>算的时候</b>就知道这些限制，这正是后面优化（第 5、6 章）和模型预测控制（第 8 章）要做的事。`,
        bodyS: '你按平时的习惯开车，到路口才猛踩刹车。换了一辆刹车很弱的车，同样的习惯就停不住了。<br>画面里切换"不设上限"和"超了就砍"。上限调大，砍掉的部分就少；上限调到 1，车冲过停车点，杯子倒了。',
        one: '约束是硬条件，事后砍推力保不住它。', next: '状态、模型、代价、约束都有了，整道题怎么写？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '推力上限', opts: [['cut', '超了就砍'], ['free', '不设上限']], val: 'cut' }, { k: 'um', label: '上限 \\(u_{\\max}\\)（牛）', min: .8, max: 7, step: .1, val: 1 }],
        draw(g, s, t) {
          const P = L.plan(.01), cut = s.m === 'cut', tr = L.roll([-1, 0], 25, .2, (k, x) => cut ? clamp(P.u(k, x), -s.um, s.um) : P.u(k, x));
          if (s.locked) {
            const q = stage(g, .03, .52, { x: [-1.3, .66] }); L.stage(q); L.cart(q, -1, {});
            const b = g.panel(.02, .55, .98, .97, { title: '推力（牛）', x: [0, 10], y: [0, 3], pad: { l: 10, r: 10, t: 28, b: 8 } });
            [['原来算出的最大推力', 6.35, 'orange', 2], ['电机最多给', 1, 'red', .8]].forEach(([nm, v, c, y]) => { b.text(.15, y + .28, nm, { align: 'left', bold: 1, fs: 14 }); b.rect(.15, y - .28, v * 1.3, .34, { fill: c, fa: .8, c: null }); b.text(.3 + v * 1.3, y - .11, String(v), { align: 'left', bold: 1, c }); });
            return;
          }
          const tau = Math.min(t % 6.5, 5), p = stage(g, .02, .32);
          ride(p, tr.xs, tr.us, .2, tau);
          L.scope(g, .02, .34, .98, .65, { title: '推力 u(t)（牛）', x: [0, 5], y: [-7, 7], xt: [1, 2, 3, 4, 5], yt: g.narrow ? [-6, 6] : [-6, -3, 3, 6], cs: [{ P: L.stairs(tr.us, .2), c: 'orange' }], refs: cut ? [{ y: s.um, c: 'red', label: '上限' }, { y: -s.um, c: 'red', dy: 12 }] : [] }).line(tau, -7, tau, 7, { c: 'gold', dash: true });
          L.scope(g, .02, .67, .98, .98, { title: '位置 p(t)', x: [0, 5], y: [-1.15, .4], xt: [1, 2, 3, 4, 5], yt: [-1, -.5], cs: [{ P: L.line(tr.xs, .2, 0), c: 'blue' }], refs: [{ y: L.CUP, c: 'red', label: '杯子' }] }).line(tau, -1.15, tau, .4, { c: 'gold', dash: true });
        },
        info: s => { const P = L.plan(.01), cut = s.m === 'cut', tr = L.roll([-1, 0], 25, .2, (k, x) => cut ? clamp(P.u(k, x), -s.um, s.um) : P.u(k, x)), mp = Math.max(...tr.xs.map(x => x[0])), mu = Math.max(...tr.us.map(Math.abs)); return `最大推力 ${fmt(mu)} 牛，最远到 ${fmt(mp)} 米：${mp > L.CUP ? '<b class="no">撞上杯子</b>' : '<b class="ok">没有撞</b>'}`; }
      },
      {
        sec: 'D 怎么解', title: '最优控制问题的标准写法',
        q: '把前面几样拼起来，一道完整的题长什么样？',
        why: ['写成标准形状以后，各种求解方法都能直接接上。', '换一个机器人，只是把这几格换个内容。', '日常：填表格，姓名、日期各有固定的格｜工业现场：求解器的接口就要这几项'],
        body: R`给定<b>初始状态</b> \(\mathbf x_0\)（起点），求一串输入 \(u_0,\dots,u_{N-1}\)：\[\min_{u_0,\dots,u_{N-1}} \sum_{k=0}^{N-1}\ell(\mathbf x_k,u_k)+V_N(\mathbf x_N)\]满足<br>• 模型 \(\mathbf x_{k+1}=f(\mathbf x_k,u_k)\)<br>• 约束 \(u_k\in\mathcal U,\ \mathbf x_k\in\mathcal X\)<br>• 起点 \(\mathbf x_0\) 给定<br>\(\mathcal U,\mathcal X\) 是允许取值的集合。\(N\) 叫<b>时域长度</b>（horizon）。考试里先会把文字题填进这几格。`,
        bodyS: '像填一张任务单：<b>从哪出发</b>、<b>世界按什么规矩走</b>、<b>什么绝对不行</b>、<b>怎么打分</b>。四格填完，电脑就知道该找什么。<br>画面里点下面的按钮，看每一格对应车和杯子的哪个部分。',
        one: '给定起点，在模型和约束下，选输入使总代价最小。', next: '题写好了。能不能把所有推法试一遍，挑最小的？',
        hard: R`这里决策变量是 \(N\) 个输入；状态由模型算出来，不能单独挑。如果状态也当变量、模型写成等式约束，就是第 6 章的"多重打靶"写法。没有模型时（第 13、14 章），同样的问题靠试错来解。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'h', label: '看哪一格', opts: [['J', '代价'], ['f', '模型'], ['c', '约束'], ['x', '起点']], val: 'J' }],
        draw(g, s, t) {
          const rows = [['J', '代价', R`\min\ \sum \ell(\mathbf x_k,u_k)+V_N(\mathbf x_N)`], ['f', '模型', R`\mathbf x_{k+1}=f(\mathbf x_k,u_k)`], ['c', '约束', R`|u_k|\le u_{\max},\ \ p_k\le 0.05`], ['x', '起点', R`\mathbf x_0=(-1,\,0)`]];
          const q = g.panel(.02, .02, .98, .6, { x: [0, 10], y: [0, 4.4], pad: { l: 4, r: 4, t: 4, b: 4 } });
          rows.forEach(([k, n, tex], i) => { const y = 3.8 - i * 1.07, on = s.h === k; q.rect(.1, y - .45, 9.8, .9, { fill: on ? 'gold' : 'panel', fa: on ? .2 : .4, c: on ? 'gold' : 'line', w: on ? 2.5 : 1, r: 10 }); q.text(1, y, n, { bold: 1, c: on ? 'gold' : 'mut', bg: false }); q.tex(5.9, y, tex, { fs: g.narrow ? 13 : 17, bg: false }); });
          const p = stage(g, .62, .98);
          L.stage(p);
          const x = -1 + .9 * seg(t % 3.5, 1, 2.6);
          if (s.h === 'x') { L.cart(p, -1, { c: 'gold' }); p.text(-1, .4, '从这里出发', { c: 'gold', bold: 1 }); }
          else if (s.h === 'f') { L.cart(p, x, { u: .6, v: .5 }); p.text(x, .45, '推一下，状态就变', { c: 'gold', bold: 1 }); }
          else if (s.h === 'c') { L.cart(p, L.CUP - .001, { c: 'red' }); p.line(L.CUP + .15, -.05, L.CUP + .15, .5, { c: 'red', w: 3 }); p.text(-.45, .45, '车头不能越过红线', { c: 'red', bold: 1 }); }
          else { L.cart(p, x, {}); p.line(x, .06, 0, .06, { c: 'gold', w: 4 }); p.text(-.72, g.narrow ? .34 : .45, '离得越远，扣分越多', { c: 'gold', bold: 1 }); }
        }
      },
      {
        sec: 'D 怎么解', title: '最笨的办法：把推法全试一遍',
        q: '能不能列出所有可能的推力序列，逐个算代价？',
        why: ['这是最直接的解法，能帮我们看清问题有多大。', '看清它为什么不行，才知道下一章的动态规划省在哪。', '日常：三位密码锁试一千次能开｜工业现场：控制周期只有毫秒级，没有时间乱试'],
        body: R`为了能数清，先限制每步推力只取 \(-1,0,+1\) 三种，步长 0.5 秒。走 \(N\) 步共有 \(3^N\) 串推力，画面里每一串画一条位置曲线，代价最小的那串加粗（\(\ell=p^2+0.25u^2\)，\(V_N=4p^2+v^2\)）。<br>\(N=2\) 只有 9 串。\(N=20\)（10 秒）就是 \(3^{20}\approx3.5\times10^9\) 串。步数每加 1，工作量乘 3。`,
        bodyS: '每走一步面前有三条岔路，走 20 步就有三十多亿条不同的走法。挨个走完再挑，走到天黑也走不完。<br>拖动步数，看那团线越长越密。下一章的办法是从终点往回想，不用一条一条试。',
        one: '穷举的工作量随步数指数增长。', next: '我们选出的推力序列，拿到真实世界里照着放，行吗？',
        noteS: '真实的推力可以取任意值，这里只挑三种，是为了能数得清。',
        hard: R`如果推力可以连续取值，可能性是无穷多，根本列不完。即使每步取 \(m\) 个值、状态有 \(n\) 个分量，工作量也是 \(m^N\) 级。下一章的动态规划把它降到大约与 \(N\) 成正比（代价是要在状态上建表）。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'N', label: '步数 \\(N\\)', min: 2, max: 7, step: 1, val: 4 }],
        draw(g, s) {
          if (!s.c || s.c.N !== s.N) s.c = { N: s.N, b: brute(s.N) };
          const { all, best, n } = s.c.b;
          const q = L.scope(g, .02, .03, .98, g.narrow ? .58 : .65, { title: '位置 p(t)：每条线是一串推力', x: [0, 3.5], y: [-3.5, 2.5], xt: [.5, 1, 1.5, 2, 2.5, 3, 3.5], yt: [-3, -2, -1, 1, 2], refs: [{ y: 0, c: 'green', label: '停车点' }] });
          q.clip(() => { const a = n > 500 ? .12 : n > 100 ? .25 : .55; all.forEach(P => q.path(P, { c: 'gray', w: 1, a })); q.path(best.xs.map((x, k) => [k * .5, x[0]]), { c: 'gold', w: 4 }); });
          const p = stage(g, g.narrow ? .6 : .67, .98, { title: '最省的那串推力' });
          ride(p, best.xs, best.us, .5, Math.min(s.t % (s.N * .5 + 1.5), s.N * .5));
        },
        info: s => { const b = s.c && s.c.N === s.N ? s.c.b : brute(s.N); return R`\(3^{${s.N}}=${b.n}\) 串。最省的是 \((${b.best.us.map(u => fmt(u, 0)).join(R`,`)})\)，\(J=${fmt(b.best.J)}\)`; }
      },
      {
        sec: 'D 怎么解', title: '开环：算好一张单子照着放',
        q: '算出了最优的一串推力，照单子放出去就行了吗？',
        why: ['最省事的用法是离线算好，在线照放。', '要知道它什么时候会失灵，才知道缺什么。', '日常：闭眼走去开门，靠的是事先记好的路｜工业现场：固定节拍的动作按预先编好的顺序执行'],
        g: { q: '走到第 1.6 秒，小车被人往后碰了一下，速度突然少了 0.4 m/s。照原来的单子推完，结果？', o: ['靠末尾刹车，还停在停车点', '只差几厘米，和原来差不多', '离停车点差出一米多才停'], a: 2, why: '单子是按"没被碰"算的。少掉的速度没人补，剩下的 3.4 秒里一直少走，累计约 1.36 米。' },
        body: R`事先把 \(u_0,\dots,u_{N-1}\) 全算好，执行时不看实际状态，叫<b>开环</b>（open loop）控制。<br>模型准、没有干扰时它很好。一旦有<b>扰动</b>（disturbance，例如被碰一下），或者模型不准（比如真实质量是 1.2 kg），偏差不会被发现，也就不会被纠正，只会越积越大。画面里调碰撞大小看看。`,
        bodyS: '照着早上写好的路线单子开车：左转、右转、直行两百米。中途有车别了你一下，你偏了半个车道，单子不知道，照念。<br>虚线是单子想让车走的路，实线是被碰了以后实际走的路。没有人看车走到哪，偏差就一直留着。',
        one: '开环不看实际状态，扰动造成的偏差没人纠正。', next: '如果每一步先看一眼现在在哪，再决定呢？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'd', label: '碰一下，速度变化（m/s）', min: -.6, max: .6, step: .1, val: -.4 }],
        draw(g, s, t) {
          const B = bumped(s.locked ? 0 : s.d), tau = s.locked ? 0 : Math.min(t % 6.5, 5), p = stage(g, .02, .34, { x: g.narrow ? [-1.55, .66] : null });
          if (s.locked) { L.stage(p); L.cart(p, -1, {}); } else ride(p, B.open.xs, B.open.us, .2, tau);
          const q = L.scope(g, .02, .36, .98, .98, { title: s.locked ? '照单子的计划 p(t)' : '虚线＝计划，蓝＝实际', x: [0, 5], y: [-2.6, 1.3], xt: [1, 2, 3, 4, 5], yt: [-2, -1, 1], refs: [{ y: L.CUP, c: 'red', label: '杯子' }], cs: [{ P: L.line(B.nom.xs, .2, 0), c: 'gray', dash: true }] });
          q.line(1.6, -2.6, 1.6, 1.3, { c: 'orange', dash: true }); q.text(1.6, 1.15, '在这里被碰', { c: 'orange', fs: 13, align: 'left', dx: 6 });
          if (!s.locked) q.path(L.line(B.open.xs, .2, 0), { c: 'blue', w: 3 });
        },
        info: s => { const B = bumped(s.d), e = B.open.xs[25][0]; return `5 秒时停在 <b class="${Math.abs(e) <= L.CUP ? 'ok' : 'no'}">${fmt(e)}</b> 米${e > L.CUP ? '，撞上杯子' : e < -L.CUP ? '，没到' : ''}`; }
      },
      {
        sec: 'D 怎么解', title: '闭环：每一步看一眼再决定',
        q: '把"一串推力"换成"看到什么状态给什么推力"，会怎样？',
        why: ['真实世界里扰动和模型误差总是有的。', '把当前状态反馈进决定，偏了就会被拉回来。', '日常：骑车时眼睛一直看路，手跟着修正｜工业现场：伺服电机每个周期都读编码器再出力'],
        body: R`<b>闭环</b>（feedback）控制用一条规则 \(u_k=\pi_k(\mathbf x_k)\)，叫<b>控制律</b>或策略：每一步读实际状态，再出推力。本例的规则是\[u_k=-(k_1\,p_k+k_2\,v_k)\]两个系数叫<b>增益</b>，由代价和模型算出（第 4 章讲怎么算）。本例 25 步各有一组增益，前面大部分几乎一样，快结束时略有变化。没有扰动时，它走出的路和开环单子一样；被碰了以后，偏差进入下一步的计算，推力自动改变。`,
        bodyS: '手扶着方向盘，看着车道线：偏左了就往右打一点，偏得越多打得越多。没人需要知道是谁别了你，只要看得见自己偏了多少。<br>切换两种控制方式，再调碰撞大小：开环那条线越偏越远，闭环这条线弯回停车点。',
        one: '闭环把实际状态放进决定里，偏差会被纠正。', next: '这套填格子的办法，换一个机器人还能用吗？',
        note: '反馈纠正偏差，但不保证约束：往前碰（速度变化取正）时，闭环也可能冲过停车点一点。实际传感器还有噪声，需要状态估计（第 4 章提一句）。',
        hard: R`开环输出的是"序列" \(\{u_k\}\)，闭环输出的是"函数" \(\pi_k\)。没有扰动时两者得到同一条轨迹；有扰动时，函数能回答任何状态下该怎么办。下一章的动态规划算出的正是这种函数。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '控制方式', opts: [['closed', '闭环'], ['open', '开环']], val: 'closed' }, { k: 'd', label: '碰一下，速度变化（m/s）', min: -.6, max: .6, step: .1, val: -.4 }],
        draw(g, s, t) {
          const B = bumped(s.d), m = B[s.m], tau = Math.min(t % 6.5, 5), p = stage(g, .01, .34, { x: g.narrow ? [-1.55, .66] : null });
          ride(p, m.xs, m.us, .2, tau, { c: s.m === 'closed' ? 'green' : 'blue' });
          const q = L.scope(g, .02, .34, .98, .68, { title: '位置 p(t)：绿＝闭环，蓝＝开环', x: [0, 5], y: [-2.6, 1.3], xt: [1, 2, 3, 4, 5], yt: g.narrow ? [-2, 1] : [-2, -1, 1], refs: [{ y: L.CUP, c: 'red', label: '杯子' }], cs: [{ P: L.line(B.open.xs, .2, 0), c: 'blue', w: s.m === 'open' ? 3.5 : 1.8 }, { P: L.line(B.closed.xs, .2, 0), c: 'green', w: s.m === 'closed' ? 3.5 : 1.8 }] });
          q.line(1.6, -2.6, 1.6, 1.3, { c: 'orange', dash: true });
          const r = L.scope(g, .02, .7, .98, .98, { title: '推力 u(t)', x: [0, 5], y: [-3, 3], xt: [1, 2, 3, 4, 5], yt: g.narrow ? [2] : [-2, 2], cs: [{ P: L.stairs(m.us, .2), c: 'orange' }] });
          r.line(1.6, -3, 1.6, 3, { c: 'orange', dash: true });
        },
        info: s => { const e = bumped(s.d)[s.m].xs[25][0]; return `${s.m === 'closed' ? '闭环' : '开环'}：5 秒时停在 <b class="${Math.abs(e) <= L.CUP ? 'ok' : 'no'}">${fmt(e)}</b> 米`; }
      },
      {
        sec: 'D 怎么解', title: '换一个机器人：立起来的杆',
        q: '倒立摆也能按同样的格子来写吗？',
        why: ['平衡车、双足机器人的躯干都像一根倒立的杆。', '看它和小车的差别，就知道后面章节为什么要讲稳定性。', '日常：手掌上顶扫帚，手得一直动｜工业现场：两轮平衡车靠不停修正才不倒'],
        body: R`一根长 1 m、末端 1 kg 的杆，转轴在下面。\(\theta\) 是它偏离竖直向上的角（弧度，1 弧度约 57°），\(u\) 是转轴力矩（牛·米）。状态 \(\mathbf x=(\theta,\dot\theta)\)，模型\[\ddot\theta = 9.81\sin\theta + u\]重力让偏角越大、倒得越快：小偏差自己长大，这叫<b>不稳定</b>（unstable）。代价可取 \(\theta^2+r\,u^2\)，约束 \(|u|\le u_{\max}\)。四个格子一样填。画面用 \(u=-k\theta-4\dot\theta\)，其中 \(-4\dot\theta\) 这一项固定不变，专门用来刹住晃动。`,
        bodyS: '手掌顶着扫帚：放着不动，它只要歪一点就越歪越快。你的手必须跟着它的歪斜去补。<br>旋钮 k 就是"歪一点补多少力"。补得太少，还是倒；补得够了，杆子回到竖直。小车放着不管只会原地待着，扫帚不行。',
        one: '同一套问题格子；不稳定系统必须靠反馈。', next: '下一章：从终点往回算，不用穷举就找到最优。',
        ex: { q: R`填格子：倒立摆要回到竖直，力矩不超过 5 N·m。写出状态、输入、代价、约束。`, s: [R`状态：角度和角速度 \((\theta,\dot\theta)\)`, R`输入：转轴力矩 \(u\)`, R`代价：\(\sum(\theta_k^2+r\,u_k^2)\)，目标是 \(\theta=0\)`, R`约束：\(|u_k|\le5\)；模型 \(\ddot\theta=9.81\sin\theta+u\)`], a: '四样加上起点，就是完整的最优控制问题。' },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k', label: '增益 \\(k\\)', min: 0, max: 25, step: 1, val: 0 }],
        draw(g, s, t) {
          if (!s.c || s.c.k !== s.k) s.c = { k: s.k, x: pendRun(s.k) };
          const tau = Math.min(t % 5.5, 4), x = s.c.x[Math.round(tau * 100)], n = g.narrow;
          const p = g.panel(.02, .01, n ? .98 : .46, n ? .66 : .98, { title: n ? null : '倒立摆', x: n ? [-1.15, 1.15] : [-1.35, 1.35], y: n ? [-1.12, 1.32] : [-1.35, 1.45], free: false });
          p.line(-.5, 0, .5, 0, { c: 'mut', w: 3 }); p.line(0, 0, 0, 1.2, { c: 'green', dash: true });
          p.line(0, 0, Math.sin(x[0]), Math.cos(x[0]), { c: 'blue', w: 8 });
          p.dot(Math.sin(x[0]), Math.cos(x[0]), { r: 12, c: 'red' }); p.dot(0, 0, { r: 8, c: 'ink' });
          p.text(0, 1.22, '竖直', { c: 'green', dy: -8, fs: 13 });
          L.scope(g, n ? .02 : .48, n ? .67 : .02, .98, .99, { title: '偏角 θ(t)（弧度）', x: [0, 4], y: [-.5, 3.3], xt: [1, 2, 3, 4], yt: [1, 2, 3], cs: [{ P: s.c.x.filter((_, i) => i % 4 === 0).map((v, i) => [i * .04, v[0]]), c: 'blue' }], refs: [{ y: 0, c: 'green' }] }).dot(tau, x[0], { r: 6, c: 'red' });
        },
        info: s => { const x = pendRun(s.k)[400][0]; return R`4 秒时 \(\theta=${fmt(x)}\) 弧度：${Math.abs(x) < .05 ? '<b class="ok">回到竖直</b>' : Math.abs(x) > 1 ? '<b class="no">倒了</b>' : s.k < 9.81 ? '<b class="no">还在越歪越大</b>' : '<b>还在慢慢回正</b>'}`; }
      }
    ],
    quiz: [
      { q: '光滑地面上推一辆小车。要预测它以后的运动，除了以后的推力，还需要知道现在的什么？', o: ['现在的位置和速度', '只需知道现在的速度', '现在的位置和推力', '只需知道现在的位置'], a: 0, e: '位置和速度合起来是状态。只知道位置，不知道它正冲过来还是停着；推力是输入，由我们决定。' },
      { q: '机械臂第二个关节的力矩最大 20 N·m，超过就会烧坏。在最优控制问题里应该怎么写？', o: ['在模型里把力矩 u 乘上系数 20', '在阶段代价里给 u² 加上权重', '在终端代价里对超限加 20 分', '写成一条约束 |u| ≤ 20'], a: 3, e: '烧坏电机不能用别的好处抵消，属于硬条件。只给 u² 加权重，代价小但仍可能超过 20。' },
      { q: '用欧拉法离散小车模型，下一步的位置 p 等于什么？', o: ['旧位置加步长乘旧速度', '旧速度加步长乘旧推力', '旧位置加步长乘新速度', '旧位置加步长乘推力'], a: 0, e: '欧拉法两个式子都用这一步开始时的值：p 用旧速度，v 用旧推力。' },
      { q: '下面哪一种做法属于闭环控制？', o: ['事先算好一整天的开关时刻表', '定时器让暖气开十分钟后关掉', '测到室温低于设定值时才加热', '按出厂写好的固定时序放开关'], a: 2, e: '闭环要先读实际状态再决定。另外三种都不看现在的室温。' },
      { q: '把阶段代价里力气那一项的权重调得很大，最优的推力会怎样？', o: ['变得正负交替得更频繁', '不变，只是代价变大', '整体更大，动作更快', '整体更小，动作更慢'], a: 3, e: '力气贵了，多花时间换少用力更划算。权重改的是各项的比例，最优解跟着变。' },
      { q: '开环放一串最优推力，但小车实际质量比模型里大 20%。最可能的情况是？', o: ['误差在最后几步自动抵消掉', '只要推力算得精就没有影响', '车走得比计划少，停在半路', '车走得比计划多，撞上杯子'], a: 2, e: '车更重，同样的推力加速度更小，位移变小。开环没人发现，所以停在半路。' }
    ],
    drills: [
      { en: R`A cart obeys \(p_{k+1}=p_k+Tv_k,\ v_{k+1}=v_k+Tu_k\) with \(T=0.5\). Starting at \((p,v)=(0,2)\), apply \(u_0=-2,\ u_1=-2\). Compute \(\mathbf x_1,\mathbf x_2\).`, de: R`Für einen Wagen gilt \(p_{k+1}=p_k+Tv_k,\ v_{k+1}=v_k+Tu_k\) mit \(T=0{,}5\). Ausgehend von \((p,v)=(0,2)\) wirken \(u_0=-2,\ u_1=-2\). Berechnen Sie \(\mathbf x_1,\mathbf x_2\).`, q: R`小车模型 \(p_{k+1}=p_k+Tv_k,\ v_{k+1}=v_k+Tu_k\)，\(T=0.5\)。从 \((p,v)=(0,2)\) 出发，依次施加 \(u_0=-2,\ u_1=-2\)。求 \(\mathbf x_1,\mathbf x_2\)。`, s: [R`\(p_1=0+0.5\times2=1\)，\(v_1=2+0.5\times(-2)=1\)`, R`\(p_2=1+0.5\times1=1.5\)，\(v_2=1+0.5\times(-2)=0\)`], a: R`\(\mathbf x_1=(1,1)\)，\(\mathbf x_2=(1.5,0)\)` },
      { en: R`For \(T=1\), the cart starts at \((1,0)\). Stage cost \(\ell=p^2+v^2+2u^2\), terminal cost \(V_2=8p^2\). Compare the total cost of the input sequences \((-1,1)\) and \((0,0)\).`, de: R`Für \(T=1\) startet der Wagen in \((1,0)\). Stufenkosten \(\ell=p^2+v^2+2u^2\), Endkosten \(V_2=8p^2\). Vergleichen Sie die Gesamtkosten der Eingangsfolgen \((-1,1)\) und \((0,0)\).`, q: R`步长 \(T=1\)，小车从 \((1,0)\) 出发。阶段代价 \(\ell=p^2+v^2+2u^2\)，终端代价 \(V_2=8p^2\)。比较推力序列 \((-1,1)\) 和 \((0,0)\) 的总代价。`, s: [R`序列 \((-1,1)\)：\(\mathbf x_1=(1,-1)\)，\(\mathbf x_2=(0,0)\)`, R`\(J=(1+0+2)+(1+1+2)+0=7\)`, R`序列 \((0,0)\)：状态一直是 \((1,0)\)，\(J=1+1+8=10\)`], a: R`\((-1,1)\) 更好：\(J=7<10\)` },
      { en: R`A mobile robot drives along a line from \(p=0\) to a charger at \(p=2\,\mathrm m\). It is a double integrator with \(|u|\le0.5\,\mathrm{m/s^2}\). It accelerates at \(+0.5\) for \(t_1\) and then brakes at \(-0.5\) for \(t_1\), and must stop exactly at the charger. Find \(t_1\) and the total time.`, de: R`Ein mobiler Roboter fährt geradlinig von \(p=0\) zu einer Ladestation bei \(p=2\,\mathrm m\). Er ist ein Doppelintegrator mit \(|u|\le0{,}5\,\mathrm{m/s^2}\). Er beschleunigt für die Zeit \(t_1\) mit \(+0{,}5\) und bremst dann für \(t_1\) mit \(-0{,}5\). Er soll genau an der Station stehen. Bestimmen Sie \(t_1\) und die Gesamtzeit.`, q: R`移动机器人沿直线从 \(p=0\) 开到 \(p=2\) 米处的充电桩，模型是双积分器，\(|u|\le0.5\) 米/秒²。先以 \(+0.5\) 加速 \(t_1\) 秒，再以 \(-0.5\) 减速 \(t_1\) 秒，要正好停在桩前。求 \(t_1\) 和总时间。`, s: [R`加速段走 \(\tfrac12\times0.5\,t_1^2\)，减速段走同样远，一共 \(0.5\,t_1^2\)`, R`\(0.5\,t_1^2=2\)，所以 \(t_1^2=4\)，\(t_1=2\) 秒`, '总时间是两段之和'], a: R`\(t_1=2\) 秒，总时间 4 秒` },
      { en: R`A heating pad under a sensor must keep its temperature \(x\) near \(40^\circ\mathrm C\). The heating power \(u\in[0,100]\,\mathrm W\). Model: \(x_{k+1}=0.9x_k+0.05u_k+2\). Formulate an optimal control problem over 10 steps with state, input, model, cost and constraints.`, de: R`Eine Heizplatte unter einem Sensor soll ihre Temperatur \(x\) nahe \(40^\circ\mathrm C\) halten. Die Heizleistung ist \(u\in[0,100]\,\mathrm W\). Modell: \(x_{k+1}=0{,}9x_k+0{,}05u_k+2\). Formulieren Sie ein Optimalsteuerungsproblem über 10 Schritte mit Zustand, Eingang, Modell, Kosten und Beschränkungen.`, q: R`传感器下面的加热垫要把温度 \(x\) 保持在 40°C 附近，加热功率 \(u\in[0,100]\) 瓦。模型 \(x_{k+1}=0.9x_k+0.05u_k+2\)。写出 10 步的最优控制问题：状态、输入、模型、代价、约束。`, s: [R`状态：温度 \(x_k\)；输入：功率 \(u_k\)`, R`模型：\(x_{k+1}=0.9x_k+0.05u_k+2\)，起点 \(x_0\) 给定`, R`代价：\(\sum_{k=0}^{9}\big[(x_k-40)^2+r\,u_k^2\big]+(x_{10}-40)^2\)，目标不是 0，所以用偏差`, R`约束：\(0\le u_k\le100\)`], a: R`在模型和 \(0\le u_k\le100\) 下，对 \(u_0,\dots,u_9\) 取上面代价的最小值` }
    ],
    summary: [
      { t: '状态与输入', d: '状态够预测未来；输入是能直接决定的量', f: R`\mathbf x=(p,v),\ u` },
      { t: '模型', d: '现在的状态和输入决定下一步', f: R`\mathbf x_{k+1}=f(\mathbf x_k,u_k)` },
      { t: '欧拉法', d: '两行都用这一步开始时的值', f: R`p_{k+1}=p_k+Tv_k,\ v_{k+1}=v_k+Tu_k` },
      { t: '代价', d: '阶段之和加终端，越小越好', f: R`J=\sum_{k=0}^{N-1}\ell(\mathbf x_k,u_k)+V_N(\mathbf x_N)` },
      { t: '约束', d: '硬条件，不能用代价换', f: R`u_k\in\mathcal U,\ \mathbf x_k\in\mathcal X` },
      { t: '开环与闭环', d: '单子照放；或看状态再决定', f: R`u_k\ \text{vs}\ u_k=\pi_k(\mathbf x_k)` }
    ],
    read: [
      { b: 'bertsekas', s: '第 1 卷第 1 章开头两节（Introduction、The Basic Problem）', t: '看最优控制问题怎样一步步写成标准形式' },
      { b: 'rmd', s: '按索引查 “stage cost”', t: '看同一套状态、输入、代价在模型预测控制里的写法' }
    ]
  });
})();
