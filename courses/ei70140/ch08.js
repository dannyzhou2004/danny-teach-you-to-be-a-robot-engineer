/* EI70140 第 8 章：模型预测控制。撞杯的原因 → 滚动时域 → 反馈 → 预测矩阵 → 拼成 QP → 约束 → 解出来对比 → 预测长度 → 终端权重 → 无解 → 和 LQR 的关系 */
(function () {
  const R = String.raw, L = LIB_ei70140, { fmt, range, clamp } = LA;
  const sign = v => fmt(v).replace(/^-/, '−');
  const T = .2, X0 = [-1, 0];
  const BASE = { r: .01, qf: 10, umax: 1 };
  const maxP = xs => Math.max(...xs.map(x => x[0]));
  /* 第 1 章第 7 步的做法：按无限制的计划算推力，超了就砍到 ±1 */
  let CL;
  const clipped = () => CL || (CL = (() => { const P = L.plan(.01); return L.roll(X0, 25, T, (k, x) => clamp(P.u(k, x), -1, 1)); })());
  const mpc = (o, N, steps = 25) => L.mpcRun(X0, N, o, steps);
  let LQR;
  const lqr = () => LQR || (LQR = L.riccati(L.A(T), L.B(T), [[T, 0], [0, 0]], T * .01, [[0, 0], [0, 0]], 600));

  /* 场景 + 位置曲线。runs: [{xs, c, name}]，停到第 k 步 */
  const show = (g, t, t0, runs, o = {}) => {
    const n = Math.max(...runs.map(r => r.xs.length)) - 1, k = Math.floor(((t - t0) % (n * T + 1.6)) / T);
    const st = g.panel(.02, .02, .98, .36, { x: [-1.3, .7], y: [-.1, .5], free: false });
    st.line(-1.25, 0, .68, 0, { c: 'mut', w: 2.5 });
    st.line(0, -.04, 0, .4, { c: 'green', dash: true, w: 2 });
    const hit = runs.find(r => r.xs.slice(0, k + 1).some(x => x[0] > L.CUP));
    if (hit) { st.poly([[.22, 0], [.48, 0], [.5, .15], [.25, .18]], { fill: 'gold', fa: .7, c: 'gold', w: 2 }); st.text(.5, .28, (runs.length > 1 && hit.name ? hit.name + '：' : '') + '撞到了', { c: 'red', bold: 1, fs: 14 }); }
    else st.poly([[.21, 0], [.37, 0], [.39, .26], [.19, .26]], { fill: 'gold', fa: .5, c: 'gold', w: 2 });
    runs.forEach((r, i) => {
      const x = r.xs[Math.min(k, r.xs.length - 1)], p = clamp(x[0], -1.15, .1);
      st.rect(p - .15, .06 + i * .02, .3, .16, { fill: r.c, fa: .3, c: r.c, w: 2.5, r: 5 });
    });
    const s = L.scope(g, .02, .39, .98, .98, { title: o.title || '位置 p(t)，红线是杯子边', x: [0, o.tmax || 5], y: o.y || [-1.1, .35], xt: [1, 2, 3, 4], yt: [-1, -.5], cs: runs.map(r => ({ P: L.line(r.xs, T, 0), c: r.c, w: 3 })), refs: [{ y: L.CUP, c: 'red' }, { y: 0, c: 'green' }] });
    runs.forEach((r, i) => { if (r.name) s.text((o.tmax || 5) * .66, -.55 - i * .2, r.name, { c: r.c, bold: 1, fs: 13 }); });
  };
  /* 矩阵显示 */
  const mat = (g, p, x, y, rows, o = {}) => {
    const w = o.w || 34, h = 24, nc = rows[0].length, W = nc * w, H = rows.length * h, cx = p.X(x), cy = p.Y(y), c = g.ctx;
    rows.forEach((r, i) => r.forEach((v, j) => p.text(x, y, String(v), { bold: 1, fs: o.fs || 15, c: (o.hl && o.hl(i, j)) ? 'gold' : 'ink', bg: false, dx: (j - (nc - 1) / 2) * w, dy: (i - (rows.length - 1) / 2) * h })));
    c.save(); c.strokeStyle = g.col('mut'); c.lineWidth = 1.8;
    [-1, 1].forEach(d => { const X = cx + d * (W / 2 + 3); c.beginPath(); c.moveTo(X - d * 6, cy - H / 2); c.lineTo(X, cy - H / 2); c.lineTo(X, cy + H / 2); c.lineTo(X - d * 6, cy + H / 2); c.stroke(); });
    c.restore();
  };
  const sheet = g => g.panel(.02, .03, .98, .97, { x: [0, 10], y: [0, 10], free: true, pad: { l: 4, r: 4, t: 4, b: 4 } });

  RCI.chapter(8, {
    title: '模型预测控制 MPC', en: 'Model Predictive Control',
    intro: {
      need: '第 6 章的二次规划、第 4 章的 LQR 和里卡蒂。矩阵乘法按行乘列即可。',
      goals: ['说清滚动时域控制每个周期做的三件事', '把线性系统的预测写成矩阵，并拼出二次规划', '手算预测两步的 MPC', '说出预测长度和终端权重的影响', '说清无约束 MPC 和 LQR 的关系']
    },
    steps: [
      {
        sec: 'A 滚动时域', title: '砍掉多余的力，行不行',
        q: '电机最多给 1 牛。按无限制的公式算推力，超了就砍，会发生什么？',
        why: ['学完这一章，机器人多会一件事：带着力的上限和障碍边界做规划，并且边走边改。', '第 4 章的 LQR 写不进上限，得另想办法处理上限。', '日常：导航按不限速给出的时间能信吗？｜工业现场：电机的出力有上限'],
        g: { q: '第 1 章的计划要求最大推力约 6.35 牛，实际只能给 1 牛。直接砍到 1 牛执行，末端会怎样？', o: ['停在停车点前不远处', '和原计划完全一样停好', '冲过停车点撞到杯子'], a: 2, why: '原计划指望后半段用大力刹车，实际刹车力只有 1 牛，刹不住，最远冲到 0.11 米。' },
        body: R`小车从 \(p=-1\) 静止出发，目标停在 0，杯子边在 \(p=0.05\)。LQR 按"想用多大力就用多大力"算出增益。实际执行时砍成 \(\pm1\)，这叫<b>饱和</b>（saturation）。<br>计划里开始用大力加速、末尾用大力刹车。砍掉以后加速变慢，增益却还按原计划行事：刚开始刹车时给得偏轻，后面想补又只有 1 牛。问题出在<b>算的时候不知道有上限</b>。`,
        bodyS: '你本来打算最后一脚急刹车停在线上，结果刹车只有一点点力气，车就滑过去了。应该从一开始就知道刹车多弱，提前减速。<br>画面是砍掉之后的结果。',
        one: '规划时不考虑上限，事后硬砍就会过冲。', next: '能不能算的时候就把上限写进去？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        init(s) { s.t0 = 0; },
        draw(g, s, t) {
          if (s.locked) { const P = L.plan(.01), free = L.roll(X0, 25, T, P.u); show(g, t, s.t0, [{ xs: free.xs, c: 'purple', name: '无限制的计划' }]); g.text(.5, .28, '砍到 1 牛之后呢？', { bold: 1, c: 'gold' }); return; }
          show(g, t, s.t0, [{ xs: clipped().xs, c: 'orange', name: 'LQR 后砍' }]);
        },
        info: () => `最远冲到 <b>${fmt(maxP(clipped().xs))}</b> 米，越过杯子边 0.05 米`
      },
      {
        sec: 'A 滚动时域', title: '算出来的十步，怎么用',
        q: '算出了未来 N 步的推力，要全部照做吗？',
        why: ['这是模型预测控制的核心节奏。', '计划和实际会有出入。', '日常：出门前排好的行程，路上要怎么用？｜工业现场：化工过程控制用这类方法已有几十年'],
        g: { q: '当前时刻解出了未来 10 步的推力序列。按模型预测控制的做法，接下来怎么用？', o: ['只执行第一步，然后重算', '十步全部执行完再重新算', '取十个推力的平均值执行'], a: 0, why: '下一时刻有了新的测量，重新优化；后面九步只是"打算"，用来看远一点。' },
        body: R`<b>模型预测控制</b>（model predictive control, MPC）每个采样周期：① 读当前状态；② 在未来 \(N\) 步内解一个带约束的最优控制问题；③ 只执行第一个输入。下一周期整个窗口向前挪一格，这叫<b>滚动时域</b>（receding horizon）。<br>画面：蓝实线是走过的路，虚线是此刻对未来 10 步的打算。`,
        bodyS: '像下棋：每次想好后面好几步，但只走眼前这一步，对手走完再重新想。<br>拖时间，看虚线怎样跟着变。',
        one: '每个周期解一次有限步问题，只执行第一步。', next: '重新算有什么用？照原计划走不一样吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k', label: '当前第几步', min: 0, max: 20, step: 1, val: 2 }],
        draw(g, s) {
          const r = mpc(BASE, 10), k = s.locked ? 0 : s.k;
          const p = g.panel(.02, .03, .98, .6, { title: '位置：实线走过，虚线打算', x: [0, 6.2], y: [-1.1, .3], pad: { l: 32, r: 10, t: 28, b: 14 } });
          p.axes({ at: [0, 0], xt: [1, 2, 3, 4, 5], yt: [-1, -.5] });
          p.line(0, L.CUP, 6.2, L.CUP, { c: 'red', dash: true });
          p.path(L.line(r.xs.slice(0, k + 1), T, 0), { c: 'blue', w: 3.5 });
          p.dot(k * T, r.xs[k][0], { r: 7, c: 'blue' });
          if (s.locked) { p.text(3, -.6, '10 步推力算好了，然后呢？', { bold: 1, c: 'gold' }); return; }
          const plan = r.plans[k];
          p.clip(() => p.path(plan.xs.map((x, i) => [(k + i) * T, x[0]]), { c: 'gold', w: 2.5, dash: true }));
          const q = g.panel(.02, .62, .98, .98, { title: '推力：蓝是执行过的，金是这次算的', x: [0, 6.2], y: [-1.4, 1.4], pad: { l: 32, r: 10, t: 28, b: 8 } });
          q.axes({ at: [0, 0], yt: [-1, 1] });
          q.path(L.stairs(r.us.slice(0, k), T), { c: 'blue', w: 3 });
          q.clip(() => q.path(plan.us.flatMap((u, i) => [[(k + i) * T, u], [(k + i + 1) * T, u]]), { c: 'gold', w: 2.5, dash: true }));
        },
        info: s => `第 ${s.k} 步：这次算出的第一个推力 <b>${sign(mpc(BASE, 10).plans[s.k].us[0])}</b> 牛`
      },
      {
        sec: 'A 滚动时域', title: '中途被推了一下',
        q: '执行中途小车被碰了一下，两种做法差多少？',
        why: ['扰动和模型误差总是存在。', '要比一比两种做法。', '日常：走路时被人碰了一下｜工业现场：抓取时工件可能被轻碰'],
        g: { q: '第 6 步时小车被向前推了一下（速度增加 0.4）。照原计划走完和每步重算，谁停得更准？', o: ['照原计划走完更准一些', '两者结果应当完全相同', '每步重算的那个更准些'], a: 2, why: '原计划不知道自己被推过；重算以当前实测状态为起点。' },
        body: R`<b>开环</b>执行：一次算出全部推力，不再看状态。<b>滚动时域</b>：每步以实测状态为起点重算。后者的输入依赖当前状态，实际上构成了一个反馈控制器\[u_k=\kappa(x_k)\]\(\kappa\) 就是"解一个优化问题后取第一个元素"这个映射。和 LQR 的区别是它没有简单公式，但能处理约束。`,
        bodyS: '一种是闭着眼按背好的步子走完，一种是每走一步睁眼看一次。被人推一下，前者一错到底。<br>改推力大小看差别。',
        one: '滚动时域本身就是反馈，扰动由下一次重算吸收。', next: '优化问题具体长什么样？从预测说起。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'b', label: '第 6 步推一下（速度增量）', min: -.4, max: .4, step: .2, val: .4 }],
        init(s) { s.t0 = 0; },
        draw(g, s, t) {
          const b = s.locked ? 0 : s.b, kick = k => k === 6 ? b : 0, r = L.mpcRun(X0, 10, Object.assign({}, BASE, { pmax: null }), 25, kick), plan = mpc(BASE, 10).us;
          if (s.locked) { show(g, 0, 0, [{ xs: [X0], c: 'blue' }]); g.text(.5, .28, '被推一下以后呢？', { bold: 1, c: 'gold' }); return; }
          const open = L.roll(X0, 25, T, k => plan[k], kick);
          show(g, t, s.t0, [{ xs: open.xs, c: 'orange', name: '照原计划' }, { xs: r.xs, c: 'blue', name: '每步重算' }], { y: [-1.1, .8] });
        },
        info: s => { const kick = k => k === 6 ? s.b : 0, r = L.mpcRun(X0, 10, BASE, 25, kick), o = L.roll(X0, 25, T, k => mpc(BASE, 10).us[k], kick); return `5 秒末位置：照原计划 ${sign(o.xs[25][0])}，每步重算 <b>${sign(Math.abs(r.xs[25][0]) < .005 ? 0 : r.xs[25][0])}</b>`; }
      },
      {
        sec: 'B 写成二次规划', title: '把未来写成一个矩阵式',
        q: '未来几步的状态，怎样只用当前状态和推力表示？',
        why: ['这样优化变量就只剩推力。', '考试常让手写预测矩阵。', '日常：存款由本金和各笔存入决定｜工业现场：控制器启动时把这两个矩阵算好存起来'],
        body: R`反复代入 \(x_{k+1}=Ax_k+Bu_k\)：\[x_1=Ax_0+Bu_0,\quad x_2=A^2x_0+ABu_0+Bu_1\]叠起来写成 \(X=\Phi x_0+\Gamma U\)。\(\Phi\) 里是 \(A\) 的各次幂；\(\Gamma\) 是下三角：<b>后面的推力影响不了前面的状态</b>。\(n\) 个状态、\(m\) 个输入、\(N\) 步时，\(\Phi\) 是 \(Nn\times n\)，\(\Gamma\) 是 \(Nn\times Nm\)。画面用步长 1 秒的小车，\(N=3\)。`,
        bodyS: '每个未来时刻的位置 = "不管它的话会到哪" + "每一步推力各贡献多少"。贡献表是个阶梯形，下面才有数。<br>拖行号，高亮看那一步由谁决定。',
        one: '预测 = 自由运动部分加上推力的线性组合。', next: '状态写好了，代价怎样变成二次规划的形式？',
        ex: { q: R`\(A=\begin{bmatrix}1&1\\0&1\end{bmatrix},B=\begin{bmatrix}0\\1\end{bmatrix}\)。求 \(x_2\) 对 \(u_0\) 的系数。`, s: [R`系数是 \(AB\)`, R`\(AB=\begin{bmatrix}1\\1\end{bmatrix}\)`], a: R`\(u_0\) 对 \(p_2\)、\(v_2\) 的系数都是 1` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'i', label: '看第几步的状态', min: 1, max: 3, step: 1, val: 2 }],
        draw(g, s) {
          const p = sheet(g), i = s.i, row = r => Math.floor(r / 2) === i - 1;
          p.text(1.3, 9.4, 'X（6×1）', { bold: 1, fs: 13 });
          mat(g, p, 1.3, 5.6, [['p₁'], ['v₁'], ['p₂'], ['v₂'], ['p₃'], ['v₃']], { hl: row });
          p.text(2.6, 5.6, '=', { bold: 1, fs: 20 });
          p.text(4.2, 9.4, 'Φ（6×2）', { bold: 1, fs: 13 });
          mat(g, p, 4.2, 5.6, [[1, 1], [0, 1], [1, 2], [0, 1], [1, 3], [0, 1]], { hl: row, w: 26 });
          p.text(5.4, 5.6, 'x₀ +', { bold: 1, fs: 14 });
          p.text(8, 9.4, 'Γ（6×3）', { bold: 1, fs: 13 });
          mat(g, p, 8, 5.6, [[0, 0, 0], [1, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 0], [1, 1, 1]], { hl: row, w: 26 });
          p.text(9.75, 5.6, 'U', { bold: 1, fs: 16 });
          p.text(5, 1.3, 'U = (u₀, u₁, u₂)', { c: 'mut', bg: false });
        },
        info: s => [R`\(p_1=p_0+v_0\)，\(v_1=v_0+u_0\)：\(u_1,u_2\) 还没起作用`, R`\(p_2=p_0+2v_0+u_0\)，\(v_2=v_0+u_0+u_1\)`, R`\(p_3=p_0+3v_0+2u_0+u_1\)，\(v_3=v_0+u_0+u_1+u_2\)`][s.i - 1]
      },
      {
        sec: 'B 写成二次规划', title: '代价拼成 H 和 f',
        q: '把预测式代进代价，得到什么？',
        why: ['得到第 6 章那种标准二次规划，现成求解器就能解。', '两步问题可以手算，是常见考题形式。', '日常：先把账列成只含要做决定的几项｜工业现场：实时控制代码里每周期只更新 f'],
        body: R`代价 \(J=X^\top\bar QX+U^\top\bar RU\)，\(\bar Q,\bar R\) 是把各步权重排在对角线上。代入 \(X=\Phi x_0+\Gamma U\)：\[J=\tfrac12U^\top HU+f^\top U+\text{常数}\]\[H=2(\Gamma^\top\bar Q\Gamma+\bar R),\quad f=2\Gamma^\top\bar Q\Phi x_0\]\(H\) 与当前状态无关，可提前算好；只有 \(f\) 每周期变。画面取 \(N=2\)，只罚末端 \(x_2\)（权重 \(I\)），\(R=1\)，\(x_0=(-2,0)\)。`,
        bodyS: '四步走：写出末端状态、平方求和、整理成"二次项 + 一次项"、读出两个矩阵。<br>拖第几步看每一步算出了什么。',
        one: '有限步线性二次问题化成只含推力的二次规划。', next: '上限和杯子边界怎么写进去？',
        ex: { q: R`用画面里的 \(H,f\) 求不受限的最优推力。`, s: [R`\(HU=-f\)：\(6u_0+2u_1=4\)，\(2u_0+4u_1=0\)`, R`\(u_1=-u_0/2\)，\(5u_0=4\)`], a: R`\(U=(0.8,-0.4)\)，MPC 这一步给 \(u_0=0.8\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'i', label: '第几步', min: 1, max: 3, step: 1, val: 1 }],
        draw(g, s) {
          const p = sheet(g), i = s.i;
          p.text(.3, 9, '末端状态', { align: 'left', bold: 1, c: i === 1 ? 'gold' : 'ink' });
          p.text(2.8, 7.8, 'x₂ =', { bold: 1 }); mat(g, p, 4.2, 7.8, [[-2], [0]]); p.text(5.5, 7.8, '+', { bold: 1 }); mat(g, p, 6.9, 7.8, [[1, 0], [1, 1]], { w: 30 }); p.text(8.5, 7.8, 'U', { bold: 1 });
          if (i >= 2) { p.text(.3, 5.7, '二次项', { align: 'left', bold: 1, c: i === 2 ? 'gold' : 'ink' }); p.text(3.3, 4.5, 'H = 2(ΓᵀΓ + I) =', { bold: 1 }); mat(g, p, 7.4, 4.5, [[6, 2], [2, 4]], { w: 30 }); }
          if (i >= 3) { p.text(.3, 2.5, '一次项', { align: 'left', bold: 1, c: 'gold' }); p.text(3.3, 1.2, 'f = 2Γᵀ(−2, 0)ᵀ =', { bold: 1 }); mat(g, p, 7.4, 1.2, [[-4], [0]], { w: 30 }); }
        },
        info: s => [R`\(p_2=-2+u_0\)，\(v_2=u_0+u_1\)`, R`\(\Gamma=\begin{bmatrix}1&0\\1&1\end{bmatrix}\)，\(\Gamma^\top\Gamma=\begin{bmatrix}2&1\\1&1\end{bmatrix}\)`, R`\(\Gamma^\top(-2,0)^\top=(-2,0)\)，乘 2 得 \(f=(-4,0)\)`][s.i - 1]
      },
      {
        sec: 'B 写成二次规划', title: '约束写成不等式组',
        q: '"推力不超过 1、位置不超过 0.05"怎样变成 U 的不等式？',
        why: ['约束是 MPC 存在的主要理由。', '状态约束借预测矩阵变成推力的线性不等式。', '日常："月底余额不能为负"其实限制了每笔支出｜工业现场：关节限位、碰撞边界'],
        body: R`输入限制直接写：\(-1\le u_k\le1\)。状态限制用预测式换成输入的限制：\(p_k\le0.05\) 即\[\Gamma_{p,k}U\le0.05-\Phi_{p,k}x_0\]\(\Gamma_{p,k}\) 是 \(\Gamma\) 里第 \(k\) 步位置那一行。右端含当前状态，<b>每周期变化</b>。约束全是线性的，所以仍然是二次规划。<br>画面用 \(N=2\) 步长 1 秒、\(x_0=(-2,v_0)\)。`,
        bodyS: '每个"以后不许"都能翻译成"现在怎么推"的限制。在 (u₀, u₁) 平面上，可行的推法是一个多边形。<br>改初速度，看可行区域收缩。',
        noterm: ['收缩'],
        one: '状态约束经预测矩阵变成输入的线性不等式。', next: '拼好了，在浏览器里解出来看看。',
        note: '这里为了能画在平面上，用 1 秒步长和两步预测，推力限 ±1。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'v', label: '当前速度 \\(v_0\\)', min: 0, max: 2.5, step: .25, val: 1, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const v = s.v, p = g.panel(.02, .03, .98, .97, { title: '(u₀, u₁) 平面：绿色可行', x: [-1.5, 1.5], y: [-1.4, 1.4], free: false, pad: { l: 26, r: 10, t: 28, b: 14 } });
          p.axes({ xt: [-1, 1], yt: [-1, 1], xl: 'u₀', yl: 'u₁' });
          /* p1 = −2+v0（与 u 无关），p2 = −2+2v0+u0 ≤ 0.05 */
          const cap = .05 + 2 - 2 * v, lim = Math.min(1, cap);
          if (lim >= -1) p.rect(-1, -1, lim + 1, 2, { fill: 'green', fa: .25, c: 'green', w: 2 });
          p.path([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]], { c: 'mut', w: 1.5, dash: true });
          if (cap > -1.5 && cap < 1.5) { p.line(cap, -1.4, cap, 1.4, { c: 'red', w: 3 }); p.text(cap, 1.2, 'p₂ = 0.05', { c: 'red', bold: 1, fs: 13 }); }
          if (lim < -1) p.text(0, 0, '没有可行的推法', { c: 'red', bold: 1, fs: 17 });
        },
        info: s => { const cap = 2.05 - 2 * s.v; return `p₂ ≤ 0.05 变成 u₀ ≤ <b>${sign(cap)}</b>${cap < -1 ? '，和 u₀ ≥ −1 矛盾：无解' : cap < 1 ? '' : '，比推力上限还宽，不起作用'}`; }
      },
      {
        sec: 'C 约束与参数', title: '同一个任务，解给你看',
        q: '把上限写进优化里，小车会怎样走？',
        why: ['这就是第 1 章那个问题的正解。', '二次规划在你的浏览器里现解。', '日常：知道刹车弱就早点松油门｜工业现场：带力矩限制的机械臂点到点运动'],
        g: { q: 'MPC 知道推力最多 1 牛。在刹车的第一步，它给的力和"算完再砍"相比怎样？', o: ['两种做法给得一样大', 'MPC 这一步刹得更轻', 'MPC 这一步刹得更重'], a: 2, why: '后砍法这一步只给约 0.45 牛，它以为以后能用大力补上；MPC 知道补不了，立刻给约 0.85 牛。' },
        body: R`权重和第 1 章相同：阶段代价 \(T(p^2+0.01u^2)\)，末端 \(10(p^2+v^2)\)，预测 \(N=10\) 步（2 秒）。约束 \(|u|\le1\)。每个周期现解一次二次规划，只取第一个推力。<br>橙线是"LQR 算完再砍"，蓝线是 MPC。再加一条状态约束 \(p\le0\)，连停车点都不许越过。`,
        bodyS: '同样的刹车力，一个一开始就踩够，一个以为后面还能补、先轻踩。<br>切换约束，看蓝线还过不过停车点。',
        one: 'MPC 把上限算进预测，刹车一开始就给够，不撞杯。', next: '预测多远才够？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'c', label: '约束', opts: [['u', '只限推力'], ['p', '再加 p ≤ 0']], val: 'u' }],
        init(s) { s.t0 = 0; },
        draw(g, s, t) {
          const r = mpc(Object.assign({}, BASE, { pmax: s.c === 'p' ? 0 : null }), 10);
          if (s.locked) { show(g, t, s.t0, [{ xs: clipped().xs, c: 'orange', name: 'LQR 后砍' }]); return; }
          show(g, t, s.t0, [{ xs: clipped().xs, c: 'orange', name: 'LQR 后砍' }, { xs: r.xs, c: 'blue', name: 'MPC' }]);
        },
        info: s => { const r = mpc(Object.assign({}, BASE, { pmax: s.c === 'p' ? 0 : null }), 10), k = clipped().us.findIndex(v => v < 0); return `第 ${k} 步开始刹车：MPC 给 <b>${sign(r.us[k])}</b> 牛，后砍法 ${sign(clipped().us[k])} 牛。最远：MPC ${sign(Math.abs(maxP(r.xs)) < .0005 ? 0 : maxP(r.xs))} 米，后砍法 ${fmt(maxP(clipped().xs))} 米`; }
      },
      {
        sec: 'C 约束与参数', title: '预测多远才够',
        q: '末端不额外加权时，只看两三步会怎样？',
        why: ['预测越长，每周期要解的问题越大。', '步数取多少，要在算力和效果之间权衡。', '日常：雾天开车只看得见几米｜工业现场：按采样周期和算力选步数'],
        g: { q: '取消末端的额外权重，推力限 1 牛。预测只有 2 步（0.4 秒），小车会怎样？', o: ['远远冲过停车点再回来', '照样稳稳停在停车点', '在原地不动不敢出发'], a: 0, why: '只看 0.4 秒时，看不到"现在加速、以后刹不住"，一路加速。' },
        body: R`这里末端权重和阶段权重相同。画面里改 \(N\)，并看两个数：最远冲到哪、整段实际代价。<br>\(N\) 小：控制器<b>短视</b>，过冲大。\(N\) 够大后结果几乎不再变化，继续加长只多花计算。刹车时间给了一个参照：从全速 \(v\) 停下要 \(v/u_{\max}\) 秒，预测至少要盖住它。`,
        bodyS: '往前看得太近，像只盯着脚尖走路，到墙跟前才发现停不下。看得够远就行，再远没有收益。<br>换步数。',
        one: '预测时域要足够覆盖刹车过程，再长收益很小。', next: '算力紧、步数只能短时，还能在别处做文章吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'N', label: '预测步数 \\(N\\)', opts: [['2', '2'], ['3', '3'], ['5', '5'], ['8', '8'], ['15', '15']], val: '5' }],
        init(s) { s.t0 = 0; },
        draw(g, s, t) {
          const o = { r: .01, qf: null, umax: 1 };
          if (s.locked) { show(g, 0, 0, [{ xs: [X0], c: 'blue' }]); g.text(.5, .28, '只看 0.4 秒会怎样？', { bold: 1, c: 'gold' }); return; }
          const r = mpc(o, +s.N, 30);
          show(g, t, s.t0, [{ xs: r.xs, c: 'blue' }], { y: [-1.1, .65], tmax: 6 });
        },
        info: s => { const r = mpc({ r: .01, qf: null, umax: 1 }, +s.N, 30), J = L.cost(r.xs, r.us, { qp: 1, qv: 0, r: .01, fp: 0, fv: 0, dt: T }); return `N = ${s.N}：最远 <b>${fmt(maxP(r.xs))}</b> 米，6 秒累计代价 ${fmt(J, 3)}`; }
      },
      {
        sec: 'C 约束与参数', title: '给末端一个大权重',
        q: '步数只能取 3，在末端加权重，轨迹会怎样变？',
        why: ['末端权重代替了"看不见的以后"。', '这是下一章稳定性的主角之一。', '日常：短期计划里加一条"结束时不能欠账"｜工业现场：终端代价常取里卡蒂解'],
        g: { q: 'N = 3。在末端状态上加权重 10(p² + v²)，过冲会怎样？', o: ['明显变大，冲得比原来更远', '明显变小，几乎停在停车点', '基本不变，和末端权重无关'], a: 1, why: '末端要求速度也接近零，三步之内就得开始减速。' },
        body: R`末端项 \(V_f(x_N)\) 是对"预测窗口以后还要付多少"的估计。没有它（或太小），控制器以为过了第 \(N\) 步就万事大吉。取得大一些，尤其对速度加权，它就不敢带着高速离开窗口。<br>画面固定 \(N=3\)，改末端权重 \(Q_f\)。最自然的选择是第 4 章的里卡蒂解 \(P\)：不考虑约束时，它记的正是窗口之后一直走下去的总账。`,
        bodyS: '只能看三步时，规定"第三步结束时得停得差不多"，就不会莽撞加速。<br>切换末端权重。',
        one: '终端代价近似窗口之后的账，能弥补时域短。', next: '再加上状态约束，短时域会出别的问题吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'q', label: '末端权重', opts: [['0', '同阶段'], ['1', '1'], ['10', '10'], ['P', '里卡蒂 P']], val: '0' }],
        init(s) { s.t0 = 0; },
        draw(g, s, t) {
          const q = s.locked ? '0' : s.q;
          show(g, t, s.t0, [{ xs: mpc(tail(q), 3, 30).xs, c: 'blue' }], { y: [-1.1, .65], tmax: 6 });
        },
        info: s => { const r = mpc(tail(s.q), 3, 30); return `最远 <b>${sign(Math.abs(maxP(r.xs)) < .0005 ? 0 : maxP(r.xs))}</b> 米`; }
      },
      {
        sec: 'C 约束与参数', title: '看得近，又不许越界',
        q: '再加上"不许越过杯子边"，只看 3 步会怎样？',
        why: ['约束会带来新问题。', '这是下一章要解决的问题。', '日常：离停车线多远开始踩刹车｜工业现场：控制器要考虑各种异常情况'],
        g: { q: 'N = 3、无额外末端权重，加上状态约束 p ≤ 0.05。闭环运行时会发生什么？', o: ['照常运行，只是走得慢些', '第一步就无解，根本不动', '中途某一步优化问题无解'], a: 2, why: '前几步看不出问题，速度积累起来后，三步之内已经刹不住。问题无解时控制器给不出推力。' },
        body: R`前几步全力加速，预测里都没碰到边界。等边界进入 3 步窗口时，速度太快：即使全力刹车也会越界。二次规划<b>无可行解</b>（infeasible）。<br>这说明"当下可行"不保证"以后一直可行"。加长时域能避开这次；第 9 章给出保证的办法。画面里换步数。`,
        bodyS: '看得太近，等看见墙时已经刹不住，问"怎么做才不撞"没有答案。<br>换步数，看哪个会中途断掉。',
        one: '短时域加状态约束，可能走进无解的状态。', next: '最后回头：MPC 和 LQR 到底什么关系？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'N', label: '预测步数', opts: [['3', '3'], ['5', '5'], ['10', '10']], val: '3' }],
        init(s) { s.t0 = 0; },
        draw(g, s, t) {
          if (s.locked) { show(g, 0, 0, [{ xs: [X0], c: 'blue' }]); g.text(.5, .28, '加上边界，N = 3，会怎样？', { bold: 1, c: 'gold' }); return; }
          const r = mpc({ r: .01, qf: null, umax: 1, pmax: L.CUP }, +s.N, 30);
          show(g, t, s.t0, [{ xs: r.xs, c: 'blue' }], { tmax: 6 });
          if (r.fail != null) g.text(.55, .9, '第 ' + r.fail + ' 步：无可行解', { c: 'red', bold: 1, fs: 16 });
        },
        info: s => { const r = mpc({ r: .01, qf: null, umax: 1, pmax: L.CUP }, +s.N, 30); if (r.fail == null) return `全程可行，最远 ${fmt(maxP(r.xs))} 米`; const x = r.xs[r.xs.length - 1]; return `第 <b>${r.fail}</b> 步无解：此时位置 ${sign(x[0])}，速度 ${sign(x[1])}，全力刹车也会到 ${fmt(x[0] + x[1] * x[1] / 2)} 米附近`; }
      },
      {
        sec: 'D 和 LQR', title: '什么时候 MPC 就是 LQR',
        q: '没有约束时，MPC 和第 4 章有什么不同？',
        why: ['考试常问两者关系。', '比较两者，就知道 MPC 多出来的价值在哪。', '日常：路上没限制时，两种走法比一比｜工业现场：约束不起作用时，要知道控制器在做什么'],
        g: { q: '无任何约束，终端代价取里卡蒂解 xᵀPx。MPC 的第一个推力和 LQR 的 −Kx 相比？', o: ['只有预测很长时才接近', '完全相同，和步数无关', '总是偏小，因为窗口有限'], a: 1, why: '终端代价正好等于窗口之后的最优代价，动态规划原理保证两者一致。' },
        body: R`若没有约束，终端代价是无限时域的 \(x^\top Px\)，则\[\kappa(x)=-Kx\]与预测步数无关：第 2 章的最优性原理说，把后面的账准确打包，前面就和整个问题一样。<br>MPC 的价值在约束起作用时。代价是每周期要解优化问题：LQR 只做一次矩阵乘法。画面对比两者在不同状态下的第一个推力。`,
        bodyS: '限制不起作用的时候，边走边算得出的，和事先推好的公式是同一个数。限制一起作用，公式就失灵。<br>切换有没有推力上限，看蓝点。',
        one: '无约束且终端取 P 时，MPC 就是 LQR；有约束时各走各的。', next: '下一章：怎样保证它一直可行、而且稳定。',
        ex: { q: R`什么情况下应当选 LQR 而不是 MPC？`, s: [R`约束几乎永远不起作用`, R`采样很快、算力很小`], a: R`这时固定增益足够；否则考虑 MPC` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'c', label: '推力上限', opts: [['no', '无'], ['1', '1 牛']], val: 'no' }],
        draw(g, s) {
          const P = lqr().P, K = lqr().K[0], o = { r: .01, Pf: P, umax: s.locked || s.c === 'no' ? null : 1 };
          if (!s.pts || s.sig !== s.c + String(s.locked)) { s.sig = s.c + String(s.locked); s.pts = range(21, i => -1 + i * .1).map(p => [p, L.mpcPlan([p, 0], 3, o).us[0]]); }
          const q = g.panel(.02, .03, .98, .97, { title: '第一个推力随位置变化（速度 0）', x: [-1.15, 1.15], y: [-7.5, 7.5], pad: { l: 30, r: 10, t: 28, b: 14 } });
          q.axes({ xt: [-1, -.5, .5, 1], yt: [-5, -1, 1, 5], xl: 'p', yl: 'u' });
          q.plot(p => -K[0] * p, -1.1, 1.1, { c: 'orange', w: 6, a: .45 });
          if (s.locked) { q.text(.5, 4, 'MPC（N = 3）的点落在哪？', { bold: 1, c: 'gold' }); return; }
          s.pts.forEach(([p, u]) => q.dot(p, u, { r: 5, c: 'blue' }));
          q.text(.6, 5.5, '橙：LQR', { c: 'orange', bold: 1 }); q.text(.6, 4.2, '蓝点：MPC', { c: 'blue', bold: 1 });
        },
        info: s => { const K = lqr().K[0], o = { r: .01, Pf: lqr().P, umax: s.c === 'no' ? null : 1 }, u = L.mpcPlan([-1, 0], 3, o).us[0]; return `p = −1 处：LQR 给 ${fmt(K[0])}，MPC 给 <b>${fmt(u)}</b>`; }
      }
    ],
    quiz: [
      { q: 'MPC 每个采样周期执行优化结果中的哪部分？', o: ['最末尾那个输入', '整段的全部输入', '所有输入的均值', '最前面那个输入'], a: 3, e: '其余部分只用于"看得远"，下一周期重算。' },
      { q: '对线性系统、二次代价、线性约束，每周期要解的是哪类问题？', o: ['线性规划', '二次规划', '整数规划', '线性方程组'], a: 1, e: '代价二次、约束线性。' },
      { q: '预测矩阵 Γ 呈下三角结构，原因是？', o: ['权重矩阵取成了对角阵', '系统本身一定是稳定的', '后面的输入改不了更早状态', '约束条件只作用在输入上'], a: 2, e: '因果性：x_k 只依赖 u_0 到 u_{k−1}。' },
      { q: '状态约束 p_k ≤ p_max 在二次规划里表现为？', o: ['关于输入序列的线性不等式', '代价函数里的一个常数项', '动力学模型里的额外状态', '关于输入序列的二次等式'], a: 0, e: '用 p_k = Φx₀ + ΓU 代换得到。' },
      { q: '无约束、终端代价取无限时域里卡蒂解时，MPC 控制律是？', o: ['只在原点附近才存在', '总比 LQR 的推力小一半', '取决于预测步数的非线性律', '与同权重的 LQR 反馈一致'], a: 3, e: '动态规划原理：终端代价精确代表窗口以后。' },
      { q: '预测时域取得过短时，常见后果是什么？', o: ['短视，过冲甚至中途无解', '二次规划变成非凸问题', '最优解一定出现多个', '每周期计算量显著变大'], a: 0, e: '看不到刹车需求；带状态约束时可能无可行解。' }
    ],
    drills: [
      { en: R`For \(x_{k+1}=2x_k+u_k\) and horizon \(N=2\), write the prediction matrices \(\Phi,\Gamma\) with \(X=(x_1,x_2)\).`, de: R`Für \(x_{k+1}=2x_k+u_k\) und Horizont \(N=2\) geben Sie die Prädiktionsmatrizen \(\Phi,\Gamma\) mit \(X=(x_1,x_2)\) an.`, q: R`\(x_{k+1}=2x_k+u_k\)，\(N=2\)，\(X=(x_1,x_2)\)。写出 \(\Phi,\Gamma\)。`, s: [R`\(x_1=2x_0+u_0\)`, R`\(x_2=4x_0+2u_0+u_1\)`], a: R`\(\Phi=\begin{bmatrix}2\\4\end{bmatrix},\ \Gamma=\begin{bmatrix}1&0\\2&1\end{bmatrix}\)` },
      { en: R`System \(x_{k+1}=x_k+u_k\), cost \(u_0^2+u_1^2+x_1^2+x_2^2\), \(x_0=3\). Solve the two-step MPC problem and give the input that is applied.`, de: R`System \(x_{k+1}=x_k+u_k\), Kosten \(u_0^2+u_1^2+x_1^2+x_2^2\), \(x_0=3\). Lösen Sie das Zwei-Schritt-MPC-Problem und geben Sie die angewandte Stellgröße an.`, q: R`\(x_{k+1}=x_k+u_k\)，代价 \(u_0^2+u_1^2+x_1^2+x_2^2\)，\(x_0=3\)。解两步 MPC，给出实际施加的输入。`, s: [R`\(x_1=3+u_0,\ x_2=3+u_0+u_1\)`, R`对 \(u_1\) 求导：\(u_1+x_2=0\Rightarrow u_1=-(3+u_0)/2\)`, R`对 \(u_0\)：\(u_0+x_1+x_2=0\Rightarrow u_0+1.5(3+u_0)=0\)`], a: R`\(u_0=-1.8,\ u_1=-0.6\)；施加 \(u_0=-1.8\)` },
      { en: R`In the previous problem add \(|u|\le1\). What is applied now, and what is \(u_1\)?`, de: R`Ergänzen Sie in der vorigen Aufgabe \(|u|\le1\). Was wird nun angewandt, und wie groß ist \(u_1\)?`, q: R`上题加上 \(|u|\le1\)。现在施加什么？\(u_1\) 是多少？`, s: [R`\(u_0\) 顶在 \(-1\)`, R`\(x_1=2\)，最小化 \(u_1^2+(2+u_1)^2\)`, R`不受限解 \(u_1=-1\)，恰在边界上`], a: R`\(u_0=-1,\ u_1=-1\)` },
      { en: R`Double integrator \(p^+=p+v,\ v^+=v+u\), \(x_0=(0,1)\), constraint \(p_2\le1.5\), \(|u|\le1\). Which inequality on \(u_0\) results, and is the problem feasible?`, de: R`Doppelintegrator \(p^+=p+v,\ v^+=v+u\), \(x_0=(0,1)\), Nebenbedingungen \(p_2\le1{,}5\), \(|u|\le1\). Welche Ungleichung für \(u_0\) ergibt sich, und ist das Problem zulässig?`, q: R`双积分器 \(p^+=p+v,\ v^+=v+u\)，\(x_0=(0,1)\)，约束 \(p_2\le1.5\)、\(|u|\le1\)。\(u_0\) 要满足什么？有解吗？`, s: [R`\(p_2=p_0+2v_0+u_0=2+u_0\)`, R`\(2+u_0\le1.5\Rightarrow u_0\le-0.5\)`], a: R`\(-1\le u_0\le-0.5\)，可行` }
    ],
    summary: [
      { t: '滚动时域', d: '解一段，走一步', f: R`u_k=\kappa(x_k)` },
      { t: '预测矩阵', d: '状态由当前值和输入决定', f: R`X=\Phi x_0+\Gamma U` },
      { t: '拼成二次规划', d: '只有一次项随状态变', f: R`H=2(\Gamma^\top\bar Q\Gamma+\bar R)` },
      { t: '约束', d: '全部化成输入的不等式', f: R`\Gamma_pU\le p_{\max}-\Phi_px_0` },
      { t: '时域与终端', d: '太短会短视，终端代价能补', f: R`V_f(x_N)` },
      { t: '与 LQR', d: '无约束且终端取 P 时相同', f: R`\kappa(x)=-Kx` }
    ],
    read: [
      { b: 'rmd', s: '开头讲模型预测控制基本做法的部分', t: '看滚动时域的定义和线性 MPC' },
      { b: 'bbm', s: '讲有限时域约束最优控制的部分', t: '看预测矩阵和二次规划的标准写法' }
    ]
  });

  function tail(q) {
    if (q === 'P') return { r: .01, umax: 1, Pf: lqr().P };
    return { r: .01, umax: 1, qf: q === '0' ? null : +q };
  }
})();
