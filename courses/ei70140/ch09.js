/* EI70140 第 9 章：稳定性与可行性。注定撞线的状态 → 标量小系统 → 不变集 → 终端约束与递归可行 → 可行域 → 代价当李雅普诺夫函数 → 终端代价条件 → 取里卡蒂解 → 回到小车 */
(function () {
  const R = String.raw, L = LIB_ei70140, { fmt, range, clamp } = LA;
  const sign = v => fmt(v).replace(/^-/, '−');
  const T = .2, PHI = (1 + Math.sqrt(5)) / 2, PR = 2 + Math.sqrt(5), XF = 1 / PHI;
  /* 标量系统 x+ = 2x + u，|u| ≤ 1。N 步 MPC：Σ(x² + u²) + P·x_N²，可加 |x_N| ≤ xf */
  const mpc1 = (x0, N, o = {}) => {
    const P = o.P || 0;
    const free = range(N + 1, k => 2 ** k * x0), G = range(N + 1, k => range(N, j => j < k ? 2 ** (k - 1 - j) : 0));
    const H = range(N, i => range(N, j => {
      let h = i === j ? 2 : 0;
      for (let k = 1; k <= N; k++) h += 2 * (k === N ? P : 1) * G[k][i] * G[k][j];
      return h;
    }));
    const f = range(N, i => { let v = 0; for (let k = 1; k <= N; k++) v += 2 * (k === N ? P : 1) * G[k][i] * free[k]; return v; });
    const A = range(N, i => range(N, j => i === j ? 1 : 0)), lo = Array(N).fill(-1), hi = Array(N).fill(1);
    if (o.xf != null) { A.push(G[N].slice()); lo.push(-o.xf - free[N]); hi.push(o.xf - free[N]); }
    const s = L.qp(H, f, A, lo, hi), xs = free.map((v, k) => v + G[k].reduce((a, g, j) => a + g * s.z[j], 0));
    const J = s.z.reduce((a, u, k) => a + xs[k] ** 2 + u * u, 0) + P * xs[N] ** 2;
    return { us: s.z, xs, J, ok: s.viol < 2e-4 };
  };
  const C = {};
  const run1 = (x0, N, o, steps = 8) => {
    const key = JSON.stringify([x0, N, o, steps]);
    if (C[key]) return C[key];
    const xs = [x0], us = [], Js = [];
    let x = x0;
    for (let k = 0; k < steps; k++) {
      const p = mpc1(x, N, o);
      if (!p.ok || Math.abs(x) > 40) break;
      Js.push(p.J); us.push(p.us[0]); x = 2 * x + p.us[0]; xs.push(x);
    }
    return (C[key] = { xs, us, Js });
  };
  /* 标量轨迹图 */
  const seq = (g, v0, v1, xs, o = {}) => {
    const p = g.panel(.02, v0, .98, v1, { title: o.title, x: [-.5, o.n || 8.5], y: o.y || [-2.2, 2.2], pad: { l: 30, r: 10, t: 28, b: 14 } });
    p.axes({ at: [-.5, 0], xt: [2, 4, 6, 8].filter(v => v < (o.n || 8.5)), yt: o.yt || [-2, -1, 1, 2] });
    (o.bands || []).forEach(b => p.rect(-.5, -b.a, (o.n || 8.5) + .5, 2 * b.a, { fill: b.c, fa: .13, c: null }));
    p.clip(() => { p.path(xs.map((x, k) => [k, x]), { c: o.c || 'blue', w: 3 }); xs.forEach((x, k) => p.dot(k, x, { r: 6, c: o.c || 'blue' })); });
    return p;
  };
  const stopCart = N => L.mpcRun([-1, 0], N, { r: .01, qf: null, umax: 1, pmax: L.CUP, stop: true }, 30);
  const badCart = () => L.mpcRun([-1, 0], 3, { r: .01, qf: null, umax: 1, pmax: L.CUP }, 30);
  const phase = (g, o = {}) => {
    const p = g.panel(.02, .03, .98, .97, { title: o.title, x: [-1.25, .35], y: [-.2, 1.6], pad: { l: 28, r: 10, t: 28, b: 16 } });
    p.axes({ xt: [-1, -.5], yt: [.5, 1, 1.5], xl: 'p', yl: 'v' });
    p.line(L.CUP, -.2, L.CUP, 1.6, { c: 'red', w: 3 });
    p.text(L.CUP, 1.45, '杯子线', { c: 'red', align: 'left', dx: 6, fs: 12 });
    return p;
  };
  const doom = p => {
    p.clip(() => p.poly(range(41, i => { const v = i * .04; return [L.CUP - v * v / 2, v]; }).concat([[L.CUP, 1.6]]), { fill: 'red', fa: .22, c: 'red', w: 2 }));
  };

  RCI.chapter(9, {
    title: '稳定性与可行性', en: 'Stability and Feasibility',
    intro: {
      need: '第 8 章的滚动时域和约束二次规划，第 4 章的里卡蒂解。',
      goals: ['判断一个状态是否已经注定违反约束', '说清不变集和终端约束怎样保证一直有解', '用"移位序列"证明递归可行性', '验证终端代价让总代价逐步下降', '对标量系统算出终端集和终端权重']
    },
    steps: [
      {
        sec: 'A 可行性', title: '有些状态早就来不及了',
        q: '上一章 3 步的控制器中途无解。问题出在哪一刻？',
        why: ['学完这一章，机器人多会一件事：保证自己的控制器每一步都有解，而且最后停得住。', '刹车力有限时，速度太快又离线太近，任何推法都越界。', '日常：离路口十米、时速一百，踩到底也停不住｜工业现场：安全监控要在"来不及"之前就动作'],
        g: { q: '推力限 1 牛（质量 1 kg）。小车离杯子线 0.2 米，正以 1 m/s 冲过去。还能停在线前吗？', o: ['不能，刹车距离有 0.5 米', '能，只要预测步数足够长', '能，现在全力刹车正好停住'], a: 0, why: '刹车距离 v²/2u = 0.5 米，大于 0.2 米。预测再长也改变不了物理。' },
        body: R`全力刹车 \(u=-1\)，从速度 \(v>0\) 停下要走 \(v^2/2\) 米。所以只要\[p+\tfrac12v^2>0.05\]就<b>注定</b>越线，不管控制器多聪明。画面里红色区域就是这些状态。蓝线是上一章 3 步 MPC 走过的状态：它开进红区之前一直"有解"，因为只看 3 步（0.6 秒），看不见墙。`,
        bodyS: '车速越快，刹车要的路越长。离墙的距离一旦短于刹车距离，结局就定了。好的控制器要在进入这种状态之前就收手。<br>拖两个滑块，看哪些点在红区里。',
        one: '可行不只看眼前几步，还要看以后有没有路走。', next: '换一个更小的系统，把"有没有路走"算清楚。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'p', label: '位置 \\(p\\)', min: -1, max: 0, step: .05, val: -.2 }, { k: 'v', label: '速度 \\(v\\)', min: 0, max: 1.5, step: .05, val: 1 }],
        draw(g, s) {
          const p = phase(g, { title: s.locked ? '位置—速度平面' : '红区：注定越线' });
          const x = s.locked ? [-.15, 1] : [s.p, s.v];
          if (!s.locked) { doom(p); const r = badCart(); p.path(r.xs.map(q => [q[0], q[1]]), { c: 'blue', w: 3 }); r.xs.forEach(q => p.dot(q[0], q[1], { r: 4, c: 'blue' })); }
          p.dot(x[0], x[1], { r: 9, c: 'gold' });
          if (s.locked) { p.arrow(x[0], x[1], x[0] + .15, x[1], { c: 'purple', w: 3 }); p.text(-.75, .9, '还停得住吗？', { bold: 1, c: 'gold' }); }
        },
        info: s => { const end = s.p + s.v * s.v / 2; return `全力刹车停在 p = <b>${sign(end)}</b>：${end > L.CUP + 1e-9 ? '<b class="no">注定越线</b>' : '还来得及'}`; }
      },
      {
        sec: 'A 可行性', title: '最小的不稳定系统',
        q: '状态每步翻倍、输入又有上限时，哪些起点还拉得回来？',
        why: ['一个数的系统可以把所有结论手算出来。', '考试常用它出终端集的题。', '日常：欠款每月翻倍、每月最多还 1 万｜工业现场：倒立摆偏过某个角度就扶不回来'],
        g: { q: '系统 x⁺ = 2x + u，|u| ≤ 1，从 x = 1.2 出发。尽全力往回拉，会怎样？', o: ['几步之后回到零点附近', '越跑越远，再也回不来', '停在 1.2 附近来回摆动'], a: 1, why: '2×1.2 − 1 = 1.4，比原来还远；之后只会更远。' },
        body: R`系统 \(x_{k+1}=2x_k+u_k\)，\(|u_k|\le1\)。最卖力的推法是让 \(u\) 朝反方向顶满。从 \(x>0\) 出发，下一步最小是 \(2x-1\)。它比 \(x\) 小的条件是\[2x-1<x\iff x<1\]所以 \(|x|<1\) 的起点拉得回来，\(|x|>1\) 的拉不回来。\(|x|=1\) 只能原地不动。`,
        bodyS: '每一步先翻倍，再让你最多扳回 1。原来的偏差小于 1，扳得回；大于 1，扳的速度赶不上翻的速度。<br>拖起点。',
        one: '输入受限的不稳定系统，只有有限范围能被拉回。', next: '怎样描述"只要进去就能一直待着"的范围？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'x0', label: '起点 \\(x_0\\)', min: -1.4, max: 1.4, step: .1, val: 1.2, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const x0 = s.locked ? 1.2 : s.x0, xs = [x0];
          for (let k = 0; k < 8; k++) xs.push(2 * xs[k] - clamp(2 * xs[k], -1, 1));
          const p = seq(g, .03, .97, s.locked ? [x0] : xs, { title: s.locked ? '起点 x₀ = 1.2' : '全力往回拉时的 x', y: [-5, 5], yt: [-4, -1, 1, 4], bands: s.locked ? [] : [{ a: 1, c: 'green' }] });
          if (s.locked) p.text(4, 2.5, '下一步、再下一步呢？', { bold: 1, c: 'gold' });
        },
        info: s => { let x = s.x0; for (let k = 0; k < 8; k++) x = 2 * x - clamp(2 * x, -1, 1); const a = Math.abs(s.x0); return `8 步后 x = <b>${sign(Math.abs(x) < .005 ? 0 : x)}</b>：${a < 1 - 1e-9 ? '拉回来了' : a > 1 + 1e-9 ? '<b class="no">跑掉了</b>' : '原地不动'}`; }
      },
      {
        sec: 'B 终端集', title: '进去就出不来的集合',
        q: '固定一条反馈律 u = −1.5x，哪个区间里可以放心一直用它？',
        why: ['这种集合是保证"以后也有解"的落脚点。', '它要同时满足两条：不跑出去，输入不超限。', '日常：小区里限速内开车，永远不会违章也不会开出小区｜工业现场：控制器的"安全工作区"'],
        g: { q: '用 u = −1.5x，输入限 |u| ≤ 1。区间 |x| ≤ a 里处处合法，a 最大是多少？', o: ['约 0.67，再大输入就超限', '1.5，和增益的大小相同', '1，和能拉回的范围一样'], a: 0, why: '要求 1.5|x| ≤ 1，即 |x| ≤ 2/3。' },
        body: R`一个集合 \(\mathcal X_f\) 称为在反馈律 \(\kappa\) 下的<b>不变集</b>（invariant set）：只要 \(x\in\mathcal X_f\)，就有 \(f(x,\kappa(x))\in\mathcal X_f\)，并且 \(\kappa(x)\) 合法。系统若还有状态约束 \(x\in\mathcal X\)（比如不许越线），集合本身也要在里面：\(\mathcal X_f\subseteq\mathcal X\)。<br>这里 \(\kappa(x)=-1.5x\)，闭环 \(x^+=2x-1.5x=0.5x\)，越来越小，不会跑出区间。限制来自输入：\(1.5a\le1\)。画面里调 \(a\)：区间两端的点下一步到哪、需要多大输入。`,
        bodyS: '划一个圈，圈里任何一点按规矩走一步还在圈里，而且用的力不超标。这样的圈一旦进去就永远安全。<br>拖圈的大小。',
        one: '不变集：在里面按某条反馈律走，永远合法、永远出不去。', next: '把"预测末端必须落进这个集合"写进优化会怎样？',
        ex: { q: R`改用 \(\kappa(x)=-1.8x\)，最大的不变区间是什么？`, s: [R`闭环 \(x^+=0.2x\)，不会跑出`, R`输入限制 \(1.8|x|\le1\)`], a: R`\(|x|\le 5/9\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: '区间半宽 \\(a\\)', min: .2, max: 1.2, step: .05, val: .5 }],
        draw(g, s) {
          const a = s.locked ? .5 : s.a, p = g.panel(.02, .03, .98, .97, { title: '上：现在的 x；下：下一步的 x', x: [-1.5, 1.5], y: [-1.4, 1.4], free: true, pad: { l: 8, r: 8, t: 28, b: 8 } });
          [[.6, '现在'], [-.6, '下一步']].forEach(([y, n]) => { p.line(-1.4, y, 1.4, y, { c: 'mut', w: 2 }); [-1, 0, 1].forEach(t => p.text(t, y - .2, sign(t), { c: 'mut', fs: 12, bg: false })); p.text(-1.4, y + .25, n, { align: 'left', c: 'mut', fs: 13 }); });
          if (s.locked) { p.line(.5, .6, .25, -.6, { c: 'blue', w: 2 }); p.dot(.5, .6, { r: 8, c: 'blue' }); p.dot(.25, -.6, { r: 8, c: 'gold' }); p.text(0, 1.15, 'a 最大能取多少？', { bold: 1, c: 'gold' }); return; }
          const ok = 1.5 * a <= 1 + 1e-9, c = ok ? 'green' : 'red';
          p.rect(-a, .52, 2 * a, .16, { fill: c, fa: .35, c, w: 1.5 });
          p.rect(-a / 2, -.68, a, .16, { fill: c, fa: .35, c, w: 1.5 });
          [-a, a].forEach(x => { p.arrow(x, .5, x / 2, -.46, { c: 'blue', w: 2.5 }); p.text(x, .92, 'u=' + sign(-1.5 * x), { c: ok ? 'ink' : 'red', fs: 13, bold: 1 }); });
        },
        info: s => `端点需要 |u| = <b>${fmt(1.5 * s.a)}</b>：${1.5 * s.a <= 1 + 1e-9 ? '合法，区间不变' : '<b class="no">超过上限，这个区间不行</b>'}`
      },
      {
        sec: 'B 终端集', title: '终端约束：给以后留条路',
        q: '怎样保证这一步有解，下一步也一定有解？',
        why: ['这叫递归可行性，是 MPC 理论的核心考点。', '证明只用一招：把上一步的解平移一格。', '日常：出门前确认回家的末班车，路上每一站都还回得去｜工业现场：轨迹末端要求能安全停下'],
        g: { q: '这一步解出 u₀…u₃，预测末端落进不变集。下一步可以直接拿什么当可行解？', o: ['原样再用一遍 u₀ u₁ u₂ u₃', '全部取零推力，先停下来再说', 'u₁ u₂ u₃ 加反馈律给的一个'], a: 2, why: '走完 u₀ 后，u₁~u₃ 仍把状态送进不变集，再按不变集里的反馈律补一步，末端还在集合内。' },
        body: R`在优化里加<b>终端约束</b>（terminal constraint）\(x_N\in\mathcal X_f\)，这里 \(\mathcal X_f\) 是不变集，且 \(\mathcal X_f\subseteq\mathcal X\)（集合里每个状态都满足状态约束）。设本步最优输入 \((u_0,\dots,u_{N-1})\)。施加 \(u_0\) 后，新状态正是预测的 \(x_1\)，于是序列\[\big(u_1,\dots,u_{N-1},\ \kappa(x_N)\big)\]合法：前几项本来就合法（输入和沿途状态都是），末项因为 \(x_N\) 在不变集里也合法，新的末端仍在集合内。有一个可行解，优化问题就有解。归纳下去，<b>每一步都有解</b>。`,
        bodyS: '每次计划都要求结尾停在安全区。下一步哪怕什么新办法都想不出来，照着上次的计划走、结尾用安全区的老规矩，也一定行得通。<br>拖时间，看蓝格子平移、金格子补在末尾。',
        one: '终端集不变时，上一步的解平移一格就是下一步的可行解。', next: '要求末端进小圈，能出发的起点会不会变少？',
        hard: R`证明依赖"没有扰动和模型误差"：新状态必须等于预测的 \(x_1\)。有扰动时要用第 10 章的收紧约束。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k', label: '时刻 \\(k\\)', min: 0, max: 3, step: 1, val: 1 }],
        draw(g, s) {
          const k = s.locked ? 0 : s.k, p = g.panel(.02, .02, .98, .46, { title: '每一步的计划（蓝：沿用；金：补上）', x: [-1.1, 7.2], y: [-.5, 4], free: true, pad: { l: 4, r: 4, t: 28, b: 4 } });
          const x0 = .9, plan = mpc1(x0, 4, { P: PR, xf: XF });
          range(k + 1, i => i).forEach(i => {
            const y = 3.3 - i * .95;
            p.text(-.6, y, 'k=' + i, { fs: 12, c: 'mut', bg: false });
            range(4, j => j).forEach(j => {
              const nw = i > 0 && j === 3;
              p.rect(i + j + .05, y - .35, .9, .7, { fill: nw ? 'gold' : 'blue', fa: j === 0 ? .6 : .25, c: nw ? 'gold' : 'blue', w: 1.5, r: 4 });
              p.text(i + j + .5, y, 'u' + '₀₁₂₃₄₅₆'[i + j], { fs: 12, bg: false, bold: j === 0 });
            });
          });
          const q = seq(g, .5, .98, s.locked ? [x0] : run1(x0, 4, { P: PR, xf: XF }).xs, { title: '状态 x（绿带：终端集）', y: [-1.2, 1.2], yt: [-1, 1], bands: [{ a: XF, c: 'green' }] });
          if (s.locked) p.text(4.6, 1.2, 'k=1 用什么？', { bold: 1, c: 'gold' });
          else q.clip(() => q.path(mpc1(run1(x0, 4, { P: PR, xf: XF }).xs[k], 4, { P: PR, xf: XF }).xs.map((x, j) => [k + j, x]), { c: 'gold', w: 2.5, dash: true }));
        },
        info: s => { const o = { P: PR, xf: XF }, r = run1(.9, 4, o), p = mpc1(r.xs[s.k], 4, o); return `第 ${s.k} 步：状态 ${fmt(r.xs[s.k])}，预测末端 <b>${sign(p.xs[4])}</b>，落在 ±0.62 之内`; }
      },
      {
        sec: 'B 终端集', title: '能出发的范围有多大',
        q: '加了终端约束，哪些起点一开始就有解？',
        why: ['终端约束有代价：起点太远、步数太短就无解。', '加长时域能扩大可行域，但超不过物理极限。', '日常：要求两小时内到家，出发地不能太远｜工业现场：时域和终端集一起决定控制器能从哪启动'],
        g: { q: '终端集 |x| ≤ 0.62。预测步数 N 越来越大，可行起点的范围会怎样？', o: ['始终保持不变，只由终端集决定', '变大，但超不过 |x| < 1', '一直变大，最后任何起点都可行'], a: 1, why: '能拉回来的范围本身就只有 |x| < 1。' },
        body: R`记 \(\mathcal X_N\) 为 \(N\) 步问题有解的起点集合。往回推一步：要让 \(2x+u\) 落进半宽 \(c_n\) 的区间，且 \(|u|\le1\)，需要\[c_{n+1}=\frac{c_n+1}{2}\]从 \(c_0=0.618\) 起：\(0.81,\ 0.91,\ 0.95,\dots\) 逼近 1。画面对每个起点试算：全力往回拉 \(N\) 步能不能进终端集，量出的范围和公式一致。`,
        bodyS: '倒着想：终点是一个小圈，往前一步能进圈的起点是个大一点的圈，再往前一步更大。越往前增加得越少，顶到 1 就停了。<br>拖步数。',
        one: '可行域随时域单调扩大，上限是能控制回来的范围。', next: '有解了，那它会不会收敛到零？',
        ex: { q: R`终端集换成 \(|x|\le0.5\)，\(N=2\) 的可行域？`, s: [R`\(c_1=(0.5+1)/2=0.75\)`, R`\(c_2=(0.75+1)/2\)`], a: R`\(|x|\le0.875\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'N', label: '预测步数 \\(N\\)', min: 1, max: 5, step: 1, val: 1 }],
        draw(g, s) {
          const p = g.panel(.02, .03, .98, .97, { title: '每一行：这个 N 下有解的起点', x: [-1.45, 1.25], y: [-.7, 5.7], free: true, pad: { l: 8, r: 8, t: 28, b: 14 } });
          p.line(-1, -.3, -1, 5.3, { c: 'red', dash: true }); p.line(1, -.3, 1, 5.3, { c: 'red', dash: true });
          [-1, 0, 1].forEach(t => p.text(t, -.55, sign(t), { c: 'mut', fs: 12, bg: false }));
          range(6, i => i).forEach(n => {
            const y = 5 - n, c = 1 - (1 - XF) / 2 ** n;
            p.text(-1.3, y, n ? 'N=' + n : '终端集', { fs: 12, c: 'mut', bg: false });
            if (n === 0 || (!s.locked && n <= s.N)) p.rect(-c, y - .25, 2 * c, .5, { fill: n ? 'blue' : 'green', fa: n === s.N ? .55 : .25, c: n ? 'blue' : 'green', w: 1.5 });
          });
          if (s.locked) p.text(0, 2.5, 'N 变大，蓝条能有多宽？', { bold: 1, c: 'gold' });
        },
        info: s => { const reach = x => { for (let k = 0; k < s.N; k++) x = 2 * x - clamp(2 * x, -1, 1); return Math.abs(x) <= XF; }; let x = 0; while (x < 1.2 && reach(x + .001)) x += .001; return `逐点试算 N = ${s.N} 时最远可行起点 ≈ <b>${fmt(x)}</b>，公式 ${fmt(1 - (1 - XF) / 2 ** s.N)}`; }
      },
      {
        sec: 'C 稳定性', title: '有解不等于停得住',
        q: '不加终端代价，只看一两步，会怎样？',
        why: ['稳定性：状态最终回到目标，并且不会先跑很远。', '判断工具是一个"只减不增"的量。', '日常：只顾这个月少花钱，债反而越滚越大｜工业现场：短视的控制器可能让系统发散'],
        g: { q: '同一个系统，代价 x² + u²，不设终端代价，N = 1。MPC 从 x = 0.3 出发会给什么？', o: ['推力为零，状态每步翻倍', '推力 −0.6，一步归零', '推力 −0.3，原地不动'], a: 0, why: '一步问题只看 x₀² + u₀²，u₀ 影响的 x₁ 没有进代价，最省就是不动。' },
        body: R`<b>李雅普诺夫函数</b>（Lyapunov function）：一个量 \(V(x)\)，在目标处为 0、别处为正，并且沿闭环每走一步都下降。有这样的量，状态只能往目标走。<br>MPC 天然的候选是<b>本步最优代价</b> \(J^\ast_N(x)\)。\(N=1\)、无终端代价时输入恒为 0，系统按原样发散；\(N=2\) 时停在原地；\(N=3\) 才收敛。画面同时画出状态和 \(J^\ast\)。`,
        bodyS: '找一个"剩余账单"，如果每走一步账单都在变少，终归能走到头。账单不降反升，就说明控制器在胡来。<br>拖步数，看账单曲线。',
        one: '最优代价每步下降，才能断定闭环稳定。', next: '怎样选终端代价，让下降有保证？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'N', label: '预测步数 \\(N\\)', min: 1, max: 5, step: 1, val: 1 }],
        draw(g, s) {
          const r = run1(.3, s.locked ? 1 : s.N, {}, 8);
          if (s.locked) { const p = seq(g, .03, .97, [.3], { title: '起点 x₀ = 0.3', y: [-1, 2], yt: [1] }); p.text(4, 1.4, 'N = 1 时下一步到哪？', { bold: 1, c: 'gold' }); return; }
          const top = Math.max(.5, ...r.xs.slice(0, 6)) * 1.15;
          seq(g, .02, .49, r.xs, { title: '状态 x', y: [-top * .12, Math.min(top, 12)], yt: top > 3 ? [5, 10] : [.5, 1] });
          const jt = Math.max(.3, ...r.Js.slice(0, 6)) * 1.15;
          seq(g, .51, .98, r.Js, { title: '本步最优代价 J*', y: [-jt * .12, Math.min(jt, 200)], yt: jt > 20 ? [50, 100] : [.2, .5, 1], c: 'gold' });
        },
        info: s => { const r = run1(.3, s.N, {}, 8), d = r.Js[1] - r.Js[0]; return `J*：${fmt(r.Js[0], 3)} → ${fmt(r.Js[1], 3)}，${d < -1e-4 ? '在下降' : d > 1e-4 ? '<b class="no">在上升</b>' : '<b class="no">不变</b>'}；8 步后 x = <b>${fmt(r.xs[8])}</b>`; }
      },
      {
        sec: 'C 稳定性', title: '终端代价要够大',
        q: '终端代价 P·x² 取多大，才能保证代价逐步下降？',
        why: ['考试典型题：给定反馈律，求最小的终端权重。', '条件的意思：终端代价不能低估"以后还要花的钱"。', '日常：报价要覆盖后续维护费，否则越做越亏｜工业现场：终端权重常由离线计算给出'],
        g: { q: '终端集里用 u = −1.5x。终端权重 P 取得很小（比如 1），下降条件还成立吗？', o: ['不成立，它低估了后续花费', '成立与否和 P 大小没有关系', '成立，P 越小代价越低越好'], a: 0, why: '按 u = −1.5x 走，实际以后要花约 4.33x²，P = 1 远远不够。' },
        body: R`充分条件：在终端集里\[V_f\big(f(x,\kappa(x))\big)-V_f(x)\le-\ell\big(x,\kappa(x)\big)\]一句话：走一步，终端代价至少减掉这一步的花费。此时用移位序列可得 \(J^\ast_N(x^+)\le J^\ast_N(x)-\ell(x,u_0)\)，代价必下降。<br>本例 \(V_f=Px^2\)，\(x^+=0.5x\)，\(\ell=x^2+(1.5x)^2=3.25x^2\)：\[0.25P-P\le-3.25\iff P\ge\tfrac{13}{3}\approx4.33\]`,
        bodyS: '终端代价是对"以后总账"的估价。走一步后估价减少的量，要抵得过这一步实付的钱。估价太低，账就对不上。<br>拖 P，比两根柱子。',
        one: '终端代价每步的下降量要不少于阶段代价。', next: '有没有一个现成的、刚好够大的 P？',
        ex: { q: R`改用 \(\kappa(x)=-1.8x\)，最小的 \(P\)？`, s: [R`\(x^+=0.2x\)，\(\ell=(1+3.24)x^2=4.24x^2\)`, R`\(0.96P\ge4.24\)`], a: R`\(P\ge4.42\)（约）` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'P', label: '终端权重 \\(P\\)', min: 1, max: 7, step: .5, val: 1, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const p = g.panel(.02, .03, .98, .97, { title: '取 x = 0.5', x: [0, 3], y: [-.35, 1.6], free: true, pad: { l: 30, r: 10, t: 28, b: 8 } });
          p.axes({ at: [0, 0], yt: [.5, 1, 1.5] });
          const need = 3.25 * .25;
          p.rect(.5, 0, .7, need, { fill: 'orange', fa: .5, c: 'orange' });
          p.text(.85, -.2, '这一步花费', { fs: 13, c: 'orange', bold: 1 });
          if (!s.locked) { const drop = .75 * s.P * .25, c = drop >= need - 1e-9 ? 'green' : 'red'; p.rect(1.8, 0, .7, drop, { fill: c, fa: .5, c }); p.text(2.15, -.2, '终端代价下降', { fs: 13, c, bold: 1 }); }
          else p.text(2.15, .7, 'P = 1 时够吗？', { bold: 1, c: 'gold' });
        },
        info: s => `下降 ${fmt(.1875 * s.P, 3)}，花费 0.813：${.1875 * s.P >= .8125 - 1e-9 ? '<b class="ok">条件成立</b>' : '<b class="no">不够</b>'}`
      },
      {
        sec: 'C 稳定性', title: '拿里卡蒂解来用',
        q: '终端代价取 LQR 的值函数，会怎样？',
        why: ['这是工程上的标准做法。', '里卡蒂解恰好让下降条件取等号。', '日常：后续费用按最省方案如实报价｜工业现场：线性化点附近用 LQR 当终端控制器'],
        g: { q: '终端代价取无限时域 LQR 的 V = P x²，终端集里用它的反馈律。下降条件会怎样？', o: ['左边差很多，条件不成立', '只在原点成立，别处不行', '两边恰好相等，条件成立'], a: 2, why: '里卡蒂方程本身就是"P x² = 这一步花费 + P x⁺²"。' },
        body: R`\(x^+=2x+u\)，权重 1、1 的里卡蒂方程 \(P=1+4P-\dfrac{4P^2}{1+P}\) 给出\[P=2+\sqrt5\approx4.24,\quad K=\dfrac{2P}{1+P}\approx1.62\]终端集由输入限制定：\(K|x|\le1\)，即 \(|x|\le0.618\)。三件套齐了：<b>终端代价、终端集、终端反馈律</b>。在可行域里，闭环既一直有解，又渐近稳定。`,
        bodyS: '第 4 章算出的"以后最少要花多少"，正好是最合适的估价。用它当终端代价，账一分不差。<br>拖起点看状态回零、账单下降。',
        one: '终端代价、终端集、终端律配套，可行性和稳定性一起到手。', next: '回到小车：终端集怎么选最省事？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'x0', label: '起点', min: -.9, max: .9, step: .1, val: .9, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const r = run1(s.locked ? .5 : Math.round(s.x0 * 10) / 10, 3, { P: PR, xf: XF }, 8);
          if (s.locked) { const p = seq(g, .03, .97, [.5], { title: '起点 0.5', y: [-1.2, 1.2], yt: [-1, 1], bands: [{ a: XF, c: 'green' }] }); p.text(4, .9, '下降条件两边差多少？', { bold: 1, c: 'gold' }); return; }
          seq(g, .02, .49, r.xs, { title: '状态 x（绿带：终端集）', y: [-1.1, 1.1], yt: [-1, 1], bands: [{ a: XF, c: 'green' }] });
          const top = Math.max(1, ...r.Js) * 1.15;
          seq(g, .51, .98, r.Js, { title: '最优代价 J*', y: [-top * .1, top], yt: top > 3 ? [2, 4] : [.5, 1], c: 'gold' });
        },
        info: s => { const r = run1(Math.round(s.x0 * 10) / 10, 3, { P: PR, xf: XF }, 8); return r.Js.length ? `N = 3：J* 从 ${fmt(r.Js[0])} 降到 <b>${fmt(r.Js[r.Js.length - 1], 3)}</b>` : '无可行解'; }
      },
      {
        sec: 'D 回到小车', title: '末端停住就够了',
        q: '小车的不变集怎么找？',
        why: ['最简单的不变集：停住不动的状态。', '停住后输入取 0 就永远待在原地。', '日常：计划总以"能停稳"收尾｜工业现场：移动机器人轨迹末端速度置零'],
        g: { q: 'N = 3、有杯子线约束。再要求预测末端速度为零，闭环还会中途无解吗？', o: ['会，3 步太短照样看不见墙', '不会，每步都留着停车余地', '会，而且第一步就解不出来'], a: 1, why: '每个计划都以停住收尾，移位后仍停住，递归可行。' },
        body: R`终端约束 \(v_N=0\)、\(p_N\le0.05\)。集合里取 \(u=0\) 状态不变，所以它是不变集。同样 3 步、同样 1 牛：小车不再猛冲，因为每一刻都必须能在 0.6 秒内刹停。<br>代价是保守：比长时域走得慢。加长 \(N\)，保守程度下降。`,
        bodyS: '规定自己"任何时候计划的最后一刻都是停稳的"，就永远不会陷入刹不住。胆子小一点，走得慢一点。<br>切换步数比一比。',
        one: '终端速度为零是最省事的终端约束，换来永远有解。', next: '下一章：模型不准、有扰动时，这些保证还在吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'N', label: '预测步数', opts: [['3', '3'], ['5', '5'], ['10', '10']], val: '3' }],
        draw(g, s) {
          const bad = badCart(), r = stopCart(+s.N);
          const top = L.scope(g, .02, .02, .98, .55, { title: '位置 p(t)', x: [0, 6], y: [-1.1, .25], xt: [1, 2, 3, 4, 5], yt: [-1, -.5], cs: [{ P: L.line(bad.xs, T, 0), c: 'orange', w: 3 }].concat(s.locked ? [] : [{ P: L.line(r.xs, T, 0), c: 'blue', w: 3 }]), refs: [{ y: L.CUP, c: 'red' }] });
          L.scope(g, .02, .57, .98, .98, { title: '速度 v(t)', x: [0, 6], y: [-.2, 1.5], xt: [1, 2, 3, 4, 5], yt: [.5, 1], cs: [{ P: L.line(bad.xs, T, 1), c: 'orange', w: 3 }].concat(s.locked ? [] : [{ P: L.line(r.xs, T, 1), c: 'blue', w: 3 }]) });
          top.text(3.6, -.35, '橙：无终端约束，中断', { c: 'orange', bold: 1, fs: 13 });
          if (s.locked) top.text(3.6, -.7, '加 v_N = 0 以后？', { bold: 1, c: 'gold' });
          else top.text(3.6, -.6, '蓝：末端停住', { c: 'blue', bold: 1, fs: 13 });
        },
        info: s => { const r = stopCart(+s.N), k = r.xs.findIndex(x => x[0] > -.05); return `${r.fail == null ? '30 步全部可行' : '第 ' + r.fail + ' 步无解'}，最远 ${sign(Math.max(...r.xs.map(x => x[0])))} 米${k < 0 ? '' : `，${fmt(k * T, 1)} 秒到达目标附近`}`; }
      }
    ],
    quiz: [
      { q: '"递归可行性"指的是什么？', o: ['可行域随时间不断向外扩大', '每一步都用递归程序求解', '任意起点出发时问题都有解', '本步有解则以后每步都有解'], a: 3, e: '从一个可行状态出发，闭环不会走到无解处。' },
      { q: '下面哪个说法正确描述了不变集？', o: ['按给定律走一步仍在集合内', '集合里的状态永远保持不动', '集合的大小不随参数改变', '集合外的状态无法被控制'], a: 0, e: '还要求该反馈律给出的输入合法。' },
      { q: '证明递归可行性时构造的候选解是？', o: ['无约束 LQR 给出的全段', '所有输入全部取成零值', '上步解左移一格再补一项', '把上一步整段解原样重复'], a: 2, e: '末项由终端反馈律给出。' },
      { q: 'MPC 稳定性证明里常用的李雅普诺夫函数是？', o: ['当前状态分量的绝对值和', '预测末端状态与原点距离', '上一步实际施加的输入', '本步优化问题的最优代价'], a: 3, e: '最优代价每步至少下降一个阶段代价。' },
      { q: '加长预测时域，对带终端约束 MPC 的可行域一般有何影响？', o: ['一定缩小，约束变多了', '只会扩大或者保持不变', '完全不变，由模型决定', '先扩大后缩小到零为止'], a: 1, e: '终端集不变时，能进集合的起点只多不少。' },
      { q: '终端代价取得太小，可能出现什么问题？', o: ['输入上限约束会被违反', '终端集合自动变为空集', '最优代价不降，闭环不稳', '优化问题变成非凸而难解'], a: 2, e: '终端代价低估以后花费时，下降条件失效。' }
    ],
    drills: [
      { en: R`For \(x^+=1.5x+u\), \(|u|\le1\), with terminal law \(u=-x\): find the largest invariant interval \(|x|\le a\).`, de: R`Für \(x^+=1{,}5x+u\), \(|u|\le1\), mit dem Endregler \(u=-x\): Bestimmen Sie das größte invariante Intervall \(|x|\le a\).`, q: R`\(x^+=1.5x+u\)，\(|u|\le1\)，终端律 \(u=-x\)。求最大不变区间 \(|x|\le a\)。`, s: [R`闭环 \(x^+=0.5x\)，不会跑出区间`, R`输入限制 \(|x|\le1\)`], a: R`\(a=1\)` },
      { en: R`Same system and law, stage cost \(x^2+u^2\), terminal cost \(Px^2\). What is the smallest \(P\) satisfying the decrease condition?`, de: R`Gleiches System und gleicher Regler, Stufenkosten \(x^2+u^2\), Endkosten \(Px^2\). Wie groß muss \(P\) mindestens sein, damit die Abstiegsbedingung gilt?`, q: R`同一系统和终端律，阶段代价 \(x^2+u^2\)，终端代价 \(Px^2\)。满足下降条件的最小 \(P\)？`, s: [R`\(\ell=2x^2\)，\(x^+=0.5x\)`, R`\(0.25P-P\le-2\)`], a: R`\(P\ge 8/3\)` },
      { en: R`For \(x^+=1.5x+u\), \(|u|\le1\), terminal set \(|x|\le1\): which initial states are feasible with horizon \(N=1\)?`, de: R`Für \(x^+=1{,}5x+u\), \(|u|\le1\), Endmenge \(|x|\le1\): Welche Anfangszustände sind mit Horizont \(N=1\) zulässig?`, q: R`同一系统，终端集 \(|x|\le1\)。\(N=1\) 时哪些起点可行？`, s: [R`需要某个 \(|u|\le1\) 使 \(|1.5x+u|\le1\)`, R`\(1.5|x|-1\le1\)`], a: R`\(|x|\le 4/3\)` },
      { en: R`A cart with \(|u|\le2\) m/s² moves at \(v=2\) m/s towards a wall. Below which distance is a collision unavoidable?`, de: R`Ein Wagen mit \(|u|\le2\) m/s² fährt mit \(v=2\) m/s auf eine Wand zu. Unterhalb welchen Abstands ist eine Kollision unvermeidbar?`, q: R`小车加速度限 \(|u|\le2\) m/s²，以 \(2\) m/s 冲向墙。离墙多近就注定撞上？`, s: [R`刹车距离 \(v^2/(2u_{\max})\)`], a: R`小于 \(1\) 米` }
    ],
    summary: [
      { t: '注定违约', d: '刹车距离超过余量', f: R`p+\tfrac{v^2}{2u_{\max}}>p_{\max}` },
      { t: '不变集', d: '出不来，状态和输入都合规', f: R`f(x,\kappa(x))\in\mathcal X_f` },
      { t: '递归可行', d: '上步解移位补一项', f: R`(u_1,\dots,u_{N-1},\kappa(x_N))` },
      { t: '下降条件', d: '终端代价不低估以后', f: R`\Delta V_f\le-\ell` },
      { t: '稳定', d: '最优代价当李雅普诺夫函数', f: R`J^*_N(x^+)\le J^*_N(x)-\ell` }
    ],
    read: [
      { b: 'rmd', s: '讲稳定性与终端条件的部分', t: '看下降条件和终端集的完整证明' },
      { b: 'bbm', s: '讲递归可行性与不变集的部分', t: '看多面体不变集怎样计算' }
    ]
  });
})();
