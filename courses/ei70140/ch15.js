/* EI70140 第 15 章：新方向与综合。策略梯度 → 基线 → 在停车误差上学增益 → 深度强化学习 → 离线数据陷阱 → 悲观 → 安全集合 → 安全过滤 → LQR/MPC/策略搜索对照 → 怎么选 */
(function () {
  const R = String.raw, L = LIB_ei70140, { fmt, range, clamp } = LA;
  const neg = (v, n = 2) => fmt(Math.abs(v) < .5 * Math.pow(10, -n) ? 0 : v, n).replace(/^-/, '−');
  const noise = k => { const v = Math.sin((k + 1) * 12.9898) * 43758.5453; return 2 * (v - Math.floor(v)) - 1; };
  const gauss = k => Math.sqrt(-2 * Math.log(Math.max(1e-9, (noise(2 * k) + 1) / 2))) * Math.cos(Math.PI * (noise(2 * k + 1) + 1));
  const C = {}, T = .2;
  /* 单状态例子：u ~ N(mu, 1)，奖励 30 − (u − 2)² */
  const rw = u => 30 - (u - 2) * (u - 2);
  const grads = (base) => range(200, i => { const u = gauss(i + 11); return (rw(u) - (base ? 25 : 0)) * u; });
  const stat = a => { const m = a.reduce((s, v) => s + v, 0) / a.length; return [m, Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length)]; };
  /* x⁺ = x + u，策略 u = −k·x + σ·噪声；REINFORCE，回合长 8，每批 40 回合 */
  const pg = () => {
    if (C.pg) return C.pg;
    let k = 0.1, n = 0;
    const out = [k], SIG = .3, lr = .06;
    for (let it = 0; it < 120; it++) {
      const eps = range(40, () => {
        let x = n % 2 ? 1 : -1, J = 0, score = 0;
        for (let t = 0; t < 8; t++) { const e = gauss(5000 + n * 8 + t), u = -k * x + SIG * e; J += -(x * x + u * u); score += e * (-x) / SIG; x += u; }
        n++;
        return [J, score];
      });
      const b = eps.reduce((s, q) => s + q[0], 0) / eps.length;
      const g = eps.reduce((s, q) => s + (q[0] - b) * q[1], 0) / eps.length;
      k = clamp(k + lr * clamp(g, -1, 1) / (1 + it / 40), .05, 1.6);
      out.push(k);
    }
    return (C.pg = out);
  };
  /* 同一个系统上学模型：用同样的探索噪声跑一个回合（8 步），最小二乘估 a、b，再解里卡蒂 */
  const fit = () => {
    let x = 1; const k = .1, M = [[0, 0], [0, 0]], c = [0, 0];
    for (let t = 0; t < 8; t++) {
      const u = -k * x + .3 * gauss(5000 + t), y = x + u, z = [x, u];
      [0, 1].forEach(i => { [0, 1].forEach(j => M[i][j] += z[i] * z[j]); c[i] += z[i] * y; });
      x = y;
    }
    const [a, b] = LA.solve(M, c);
    let p = 1;
    for (let i = 0; i < 100; i++) p = 1 + a * a * p - (a * b * p) ** 2 / (1 + b * b * p);
    return { a, b, k: a * b * p / (1 + b * b * p), n: 8 };
  };
  /* 离线数据：真值 Q(u) = −(u − 0.3)²，数据只在 |u| ≤ w，用三次多项式拟合 */
  const tq = u => -(u - .3) * (u - .3);
  const offline = w => {
    const d = range(12, i => { const u = w * noise(i + 40); return [u, tq(u) + .05 * noise(i + 80)]; });
    const phi = u => [1, u, u * u, u * u * u];
    const M = range(4, i => range(4, j => d.reduce((s, q) => s + phi(q[0])[i] * phi(q[0])[j], 0) + (i === j ? 1e-6 : 0)));
    const th = LA.solve(M, range(4, i => d.reduce((s, q) => s + phi(q[0])[i] * q[1], 0)));
    const f = u => phi(u).reduce((s, v, i) => s + v * th[i], 0);
    return { d, f };
  };
  const dist = (d, u) => Math.min(...d.map(q => Math.abs(q[0] - u)));
  const bestU = f => range(301, i => -1.5 + i * .01).reduce((b, u) => f(u) > f(b) ? u : b, -1.5);
  /* 安全：小车 p、v，推力限 ±1。从 v 全力刹车还要走多远（按离散步长） */
  const stopDist = v => { let d = 0; while (v > 1e-9) { d += T * v; v -= T; } return d; };
  const h = x => L.CUP - x[0] - stopDist(x[1]);
  const filt = (x, u) => {
    const ok = a => h(L.step(x, a, T)) >= -1e-9;
    if (ok(u)) return u;
    if (!ok(-1)) return -1;
    let lo = -1, hi = u;
    for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; ok(m) ? lo = m : hi = m; }
    return lo;
  };
  const push = on => { const xs = [[-1, 0]], us = []; let x = [-1, 0]; for (let k = 0; k < 16; k++) { const u = on ? filt(x, 1) : 1; x = L.step(x, u, T); us.push(u); xs.push(x); } return { xs, us }; };
  /* 三种做法，同一任务 */
  const rollK = (K, n = 30) => { const xs = [[-1, 0]], us = []; let x = [-1, 0]; for (let k = 0; k < n; k++) { const u = clamp(-(K[0] * x[0] + K[1] * x[1]), -1, 1); x = L.step(x, u, T); us.push(u); xs.push(x); } return { xs, us }; };
  const score = r => r.xs.slice(0, -1).reduce((s, x, k) => s + T * (x[0] * x[0] + .01 * r.us[k] * r.us[k]), 0);
  const penal = r => score(r) + 50 * Math.max(0, Math.max(...r.xs.map(x => x[0])) - L.CUP);
  const three = () => {
    if (C.three) return C.three;
    const K = L.riccati(L.A(T), L.B(T), [[T, 0], [0, 0]], T * .01, [[0, 0], [0, 0]], 400).K[0];
    const lqr = rollK(K);
    const xs = [[-1, 0]], us = []; let x = [-1, 0];
    for (let k = 0; k < 30; k++) { const u = L.mpcPlan(x, 10, { r: .01, qf: 10, umax: 1, pmax: L.CUP }).us[0]; x = L.step(x, clamp(u, -1, 1), T); us.push(clamp(u, -1, 1)); xs.push(x); }
    /* 策略搜索：只靠试跑打分，随机改增益，变好就留 */
    let best = [.5, .5], bs = penal(rollK(best)), tries = 1;
    const hist = [{ K: best, s: bs, n: 1 }];
    for (let i = 0; i < 600; i++) {
      const cand = [best[0] + .5 * gauss(9000 + 2 * i), best[1] + .5 * gauss(9001 + 2 * i)], s = penal(rollK(cand));
      tries++;
      if (s < bs) { best = cand; bs = s; }
      hist.push({ K: best, s: bs, n: tries });
    }
    return (C.three = { lqr, mpc: { xs, us }, hist, K });
  };
  const frame = (g, o) => { const p = g.panel(.02, o.v0 || .03, .98, o.v1 || .97, { title: o.title, x: o.x, y: o.y, pad: { l: 38, r: 10, t: 28, b: 16 } }); p.axes({ at: o.at, xt: o.xt, yt: o.yt }); return p; };

  RCI.chapter(15, {
    title: '新方向与综合', en: 'Frontiers and Synthesis',
    intro: {
      need: '整门课，尤其第 4、8、13、14 章。',
      goals: ['说清策略梯度在做什么并算一步', '解释离线数据为什么会骗人', '写出一步安全过滤', '在同一任务上比较 LQR、MPC 和强化学习']
    },
    steps: [
      {
        sec: 'A 直接学', title: '不打分表，直接改动作',
        q: '动作是连续的时候，"对所有动作取最大"做不到，怎么办？',
        why: ['学完这一章，机器人多会一件事：在没有模型、动作连续时直接改进策略，并用安全过滤兜住它。', '策略梯度直接对策略参数做梯度上升。', '日常：投篮偏左就往右调一点｜工业现场：腿足机器人的步态训练'],
        g: { q: '策略按高斯分布随机出动作。某次动作拿到的奖励比平时高。均值该怎么动？', o: ['保持不动，只改方差', '朝相反方向退开一些', '朝这次的动作挪过去'], a: 2, why: '让好动作出现的概率变大。' },
        body: R`策略带参数 \(\theta\)，随机出动作：\(u\sim\pi_\theta(u\mid x)\)。目标是让期望回报 \(J(\theta)\) 变大。<b>策略梯度</b>（policy gradient）定理给出\[\nabla J=\mathbb E\big[\nabla_\theta\log\pi_\theta(u\mid x)\cdot G\big]\]对 \(u\sim\mathcal N(\mu,1)\)：\(\nabla_\mu\log\pi=u-\mu\)，于是一次采样的估计是 \((u-\mu)\,r\)。画面奖励 \(r=30-(u-2)^2\)，当前 \(\mu=0\)。`,
        bodyS: '随手试一个动作，结果好就把习惯朝它靠一点，结果差就离远一点。<br>换一个抽到的动作。',
        one: '策略梯度：按回报给"抽到的动作"加权。', next: '这里所有奖励都是正的，会有什么麻烦？',
        ex: { q: R`\(\mu=0\)，抽到 \(u=1\)，\(r=29\)，步长 0.05。新均值？`, s: [R`梯度估计 \((1-0)\times29=29\)`], a: R`\(1.45\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'u', label: '抽到的动作 \\(u\\)', min: -2, max: 3, step: .5, val: 1, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const u = s.locked ? 1 : s.u, mu = s.locked ? 0 : clamp(.05 * u * rw(u), -2, 3);
          const p = frame(g, { title: '紫：策略分布　橙：奖励/60', x: [-3, 4], y: [-.06, .6], at: [-3, 0], xt: [-2, -1, 1, 2, 3], yt: [.2, .4] });
          p.clip(() => { p.plot(x => rw(x) / 60, -3, 4, { c: 'orange', w: 2 }); p.plot(x => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI), -3, 4, { c: 'purple', w: 3 }); if (!s.locked) p.plot(x => Math.exp(-((x - mu) ** 2) / 2) / Math.sqrt(2 * Math.PI), -3, 4, { c: 'blue', w: 3, dash: true }); });
          p.dot(u, 0, { r: 8, c: 'gold' });
          if (s.locked) p.text(2.6, .52, '均值往哪挪？', { bold: 1, c: 'gold' });
        },
        info: s => `梯度估计 (u − 0) × r = ${neg(s.u * rw(s.u))}，步长 0.05 后均值 <b>${neg(.05 * s.u * rw(s.u))}</b>`
      },
      {
        sec: 'A 直接学', title: '减掉一个基线',
        q: '单次估计抖得厉害，能不能让它稳一点又不带偏？',
        why: ['方差太大，学习就要多得多的数据。', '减去与动作无关的数，期望不变。', '日常：考 80 分好不好，要和平均分比｜工业现场：演员评论家结构里的评论家'],
        g: { q: '把 (u−μ)·r 改成 (u−μ)·(r−b)，b 是与动作无关的常数。梯度估计会？', o: ['期望会被整体改变', '波动一定会变成零', '期望不变、波动可变小'], a: 2, why: '(u−μ) 的期望为零，乘常数也还是零。' },
        body: R`先记一个恒等式 \(\nabla\pi=\pi\,\nabla\log\pi\)（对 \(\log\pi\) 求导即得），于是\[\mathbb E[\nabla\log\pi]=\int\pi\,\nabla\log\pi\,du=\int\nabla\pi\,du=\nabla\int\pi\,du=\nabla 1=0\]所以对任何不依赖动作的<b>基线</b>（baseline）\(b\)：\[\mathbb E\big[\nabla\log\pi\,(G-b)\big]=\nabla J\]取 \(b\approx V(x)\)，则 \(G-b\) 就是第 13 章的优势估计。学 \(V\) 的部分叫<b>评论家</b>（critic），学策略的部分叫<b>演员</b>（actor），合起来是 actor-critic。画面是 200 次独立估计。`,
        bodyS: '分数都是正的时候，每个动作都像"好"，只是程度不同。先减去平均分，好坏才分得清。<br>开关基线，看点的散开程度。',
        one: '基线不改变期望，选得好能降低方差。', next: '把它用到停车误差上，能学出 LQR 增益吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'b', label: '基线 b = 25', opts: [['0', '关'], ['1', '开']], val: '0' }],
        draw(g, s) {
          const a = grads(!s.locked && s.b === '1'), p = frame(g, { title: '200 次梯度估计（绿线：真值 4）', x: [0, 201], y: [-90, 110], at: [0, 0], yt: [-50, 50, 100] });
          p.line(0, 4, 201, 4, { c: 'green', w: 2 }); p.clip(() => a.forEach((v, i) => p.dot(i + 1, v, { r: 2.6, c: 'blue' })));
          if (s.locked) p.text(100, 95, '减去基线，点会怎样？', { bold: 1, c: 'gold' });
        },
        info: s => { const [m, sd] = stat(grads(s.b === '1')); return `均值 ${fmt(m)}，标准差 <b>${fmt(sd)}</b>`; }
      },
      {
        sec: 'A 直接学', title: '学出停车增益',
        q: '不知道模型，只看回合得分，能学到最优增益 0.618 吗？',
        why: ['这是最朴素的 REINFORCE 算法。', '也能看到它要用掉多少数据。', '日常：靠反复试找到手感｜工业现场：仿真里训练再上真机'],
        body: R`第 13 章的 \(x^+=x+u\)，奖励 \(-(x^2+u^2)\)，策略 \(u=-kx+0.3\,\epsilon\)。每轮跑 40 个回合（每回合 8 步），\(k\) 沿梯度估计走一小步，回报减去本批平均作基线。画面是实际跑出来的 \(k\)，绿线是理论最优。`,
        bodyS: '没人告诉它公式，它跑一批、看总分、调一点。慢慢爬到最好的位置附近，还一路抖。<br>拖轮数。',
        one: '能学到，但要很多回合，且带噪声。', next: '状态一多，V 和策略都换成神经网络。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '训练轮数', min: 0, max: 120, step: 10, val: 20 }],
        draw(g, s) {
          const k = pg(), p = frame(g, { title: '增益 k 随训练', x: [0, 124], y: [-.08, 1], at: [0, 0], xt: [40, 80, 120], yt: [.2, .4, .6, .8] });
          p.line(0, .618, 124, .618, { c: 'green', dash: true });
          p.path(k.slice(0, s.n + 1).map((v, i) => [i, v]), { c: 'blue', w: 3 }); p.dot(s.n, k[s.n], { r: 8, c: 'gold' });
        },
        info: s => `k = <b>${fmt(pg()[s.n], 3)}</b>，已用 ${s.n * 40 * 8} 步经验`
      },
      {
        sec: 'A 直接学', title: '换上神经网络',
        q: '深度强化学习多了什么，又多了什么麻烦？',
        why: ['表格换成网络，才处理得了图像和高维状态。', 'DQN、PPO、SAC 这些名字都由前面的零件组成。', '日常：同一套思路换了更大的脑子｜工业现场：灵巧手操作、腿足行走、无人机竞速'],
        body: R`<b>深度强化学习</b> = 前面的算法 + 神经网络：<ul><li><b>DQN</b>：Q-learning + 经验回放 + 冻结一段时间的目标网络。</li><li><b>PPO</b>：策略梯度 + 限制每次改动幅度。</li><li><b>SAC</b>：演员评论家 + 鼓励随机性（熵）。</li></ul>麻烦：需要大量交互、对超参数敏感、仿真到现实有差距、行为难以验证。常见做法是在仿真里随机改质量和摩擦来训练（域随机化）。画面在<b>同一个系统</b>（上一步的 \(x^+=x+u\)）上比较两种做法用掉的步数：学模型只跑 1 回合，用最小二乘估出两个参数就能算增益。这个系统没有噪声、模型形式又已知，学模型占尽便宜；真实机器人上差距通常没这么大。`,
        bodyS: '脑子大了能看图认物，代价是学得慢、脾气难摸。<br>切换做法，看数据用量。',
        one: '深度 RL 能力强，代价是数据量和可验证性。', next: '不能在线试错时，只用旧数据学行不行？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '高亮', opts: [['model', '学模型'], ['pg', '策略梯度（上一步）']], val: 'model' }],
        draw(g, s) {
          const p = g.panel(.02, .03, .98, .97, { title: '达到接近最优所用的步数（对数刻度）', x: [0, 3], y: [-.5, 5], pad: { l: 40, r: 10, t: 28, b: 16 } });
          p.axes({ at: [0, 0], yt: [1, 2, 3, 4] });
          p.text(.08, 4.6, '纵轴：10 的几次方', { c: 'mut', align: 'left' });
          [['model', 1, fit().n, 'orange', '学模型'], ['pg', 2, 120 * 320, 'blue', '策略梯度']].forEach(([k, x, n, c, name]) => { p.rect(x - .25, 0, .5, Math.log10(n), { fill: c, fa: s.m === k ? .9 : .35, c: null }); p.text(x, -.3, name, { c: 'mut', bold: 1 }); });
        },
        info: s => { if (s.m !== 'model') return `策略梯度：跑了 <b>38400</b> 步，k = ${fmt(pg()[120], 3)}，仍带抖动`; const f = fit(); return `学模型：<b>${f.n}</b> 步，估出 a = ${fmt(f.a, 2)}、b = ${fmt(f.b, 2)}，算出 k = ${fmt(f.k, 3)}`; }
      },
      {
        sec: 'C 离线', title: '数据里没有的动作最诱人',
        q: '只用一批旧数据学 Q，再取最大的动作，会出什么事？',
        why: ['这叫离线强化学习的外推误差。', '取最大值会专门挑出高估的地方。', '日常：从没开过 200 码，却"推算"那样最省时｜工业现场：从日志学策略最大的坑'],
        g: { q: '数据里的动作都在 ±0.4 以内。用拟合出的 Q 在 ±1.5 里找最大值。结果容易？', o: ['选到数据外、被高估的动作', '稳稳地落在数据的中心处', '会报告无法确定并停下来'], a: 0, why: '没有数据约束的地方，拟合曲线可以任意高。' },
        body: R`<b>离线强化学习</b>（offline RL）不能再采数据。画面：真值 \(Q(u)=-(u-0.3)^2\)（虚线），12 个带噪声的样本只覆盖 \(|u|\le w\)，用三次多项式拟合（紫线）。策略取 \(\arg\max\hat Q\)：最大化会<b>主动寻找</b>被高估的地方，而没有新数据能纠正它。`,
        bodyS: '只见过慢走的数据，让它推断冲刺的效果，它敢说"冲刺最好"。<br>拖数据覆盖宽度。',
        one: '离线学习里，数据外的高估会被策略利用。', next: '怎样让它老实待在数据附近？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'w', label: '数据覆盖 \\(|u|\\le w\\)', min: .2, max: 1.4, step: .2, val: .4, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const w = s.locked ? .4 : Math.round(s.w * 10) / 10, m = offline(w), u = bestU(m.f);
          const p = frame(g, { title: '虚线真值，紫线拟合', x: [-1.6, 1.6], y: [-3.6, 2.4], at: [0, 0], xt: [-1, -.5, .5, 1], yt: [-3, -2, -1, 1, 2] });
          p.rect(-w, -3.6, 2 * w, 6, { fill: 'green', fa: .1, c: null });
          m.d.forEach(q => p.dot(q[0], q[1], { r: 4, c: 'blue' }));
          if (s.locked) { p.text(.9, 1.9, '最大值会选在哪？', { bold: 1, c: 'gold' }); return; }
          p.clip(() => { p.plot(tq, -1.5, 1.5, { c: 'mut', w: 2, dash: true }); p.plot(m.f, -1.5, 1.5, { c: 'purple', w: 3 }); });
          p.dot(u, clamp(m.f(u), -3.5, 2.3), { r: 9, c: 'gold' });
        },
        info: s => { const m = offline(Math.round(s.w * 10) / 10), u = bestU(m.f); return `选中 u = ${neg(u)}：它以为 ${neg(m.f(u))}，实际 <b>${neg(tq(u))}</b>`; }
      },
      {
        sec: 'C 离线', title: '没见过的，往低了估',
        q: '一个简单的保守办法是什么？',
        why: ['宁可低估没数据的动作。', '离线 RL 的主流方法大多是"悲观"的变体。', '日常：没吃过的东西先按难吃算｜工业现场：限制策略偏离示范数据'],
        g: { q: '给每个动作的估值扣掉"到最近数据的距离"乘 β。β 从 0 加大，选中的动作会？', o: ['完全不受影响', '被拉回数据附近', '跑到离数据更远处'], a: 1, why: '远处扣得多，不再划算。' },
        body: R`用<b>悲观</b>估值\[\tilde Q(u)=\hat Q(u)-\beta\cdot d(u,\mathcal D)\]\(d\) 是到最近数据动作的距离。\(\beta\) 太小挡不住高估，太大则只会照抄数据里的动作，改进空间变小。实际算法里常见的做法是约束策略靠近行为策略，或对数据外的 Q 加惩罚。`,
        bodyS: '离熟悉的地方越远，打的折扣越狠。<br>拖 β。',
        one: '离线学习要悲观：数据外扣分。', next: '能在线试错时，又怎么保证试的时候不出事？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'b', label: '惩罚系数 \\(\\beta\\)', min: 0, max: 8, step: 1, val: 0 }],
        draw(g, s) {
          const m = offline(.4), beta = s.locked ? 0 : s.b, f = u => m.f(u) - beta * dist(m.d, u), u = bestU(f);
          const p = frame(g, { title: '紫：扣分后的估值', x: [-1.6, 1.6], y: [-3.6, 2.4], at: [0, 0], xt: [-1, -.5, .5, 1], yt: [-3, -2, -1, 1, 2] });
          p.rect(-.4, -3.6, .8, 6, { fill: 'green', fa: .1, c: null });
          m.d.forEach(q => p.dot(q[0], q[1], { r: 4, c: 'blue' }));
          p.clip(() => { p.plot(tq, -1.5, 1.5, { c: 'mut', w: 2, dash: true }); p.plot(f, -1.5, 1.5, { c: 'purple', w: 3 }); });
          p.dot(u, clamp(f(u), -3.5, 2.3), { r: 9, c: 'gold' });
          if (s.locked) p.text(.9, 1.9, 'β 加大后金点去哪？', { bold: 1, c: 'gold' });
        },
        info: s => { const m = offline(.4), u = bestU(v => m.f(v) - s.b * dist(m.d, v)); return `选中 u = ${neg(u)}，实际价值 <b>${neg(tq(u))}</b>`; }
      },
      {
        sec: 'D 安全', title: '哪些状态还来得及',
        q: '位置没过线，就一定安全吗？',
        why: ['安全要考虑"之后还刹不刹得住"。', '满足这一点的状态集合就是第 9 章的不变集。', '日常：车速快时，离墙一米已经晚了｜工业现场：速度与间距监控'],
        g: { q: '推力限 ±1。小车在停车点前 0.3 米，速度 1.2 m/s 朝杯子去。现在安全吗？', o: ['取决于控制器的代价权重', '已经来不及刹住了', '位置没过线就安全'], a: 1, why: '全力刹车也要走约 0.84 米，远超剩下的距离。' },
        body: R`定义<b>障碍函数</b>（barrier function）\[h(p,v)=p_{\max}-p-d_{stop}(v)\]\(d_{stop}(v)\) 是从速度 \(v\) 全力刹车还要走的距离（连续时间是 \(v^2/2\)，画面按 0.2 秒一步计算）。\(h\ge0\) 的状态叫<b>安全集</b>：只要在里面，总有一个动作能让下一步还在里面。`,
        bodyS: '看的不是现在撞没撞，而是现在踩死刹车来不来得及。<br>拖位置和速度。',
        one: '安全集 = 还能刹得住的状态。', next: '有了安全集，怎么管住一个乱出动作的策略？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'p', label: '位置 \\(p\\)', min: -1.2, max: 0, step: .1, val: -.3, fmt: v => fmt(v, 1) }, { k: 'v', label: '速度 \\(v\\)', min: 0, max: 1.6, step: .2, val: 1.2, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const sp = s.locked ? -.3 : s.p, sv = s.locked ? 1.2 : s.v;
          const p = frame(g, { title: '相平面（横轴位置，纵轴速度）', x: [-1.3, .2], y: [-.12, 1.7], at: [-1.3, 0], xt: [-1, -.5], yt: [.5, 1, 1.5] });
          p.line(L.CUP, 0, L.CUP, 1.7, { c: 'red', dash: true });
          if (!s.locked) p.poly([[-1.3, 0]].concat(range(81, i => { const v = 1.7 * i / 80; return [clamp(L.CUP - stopDist(v), -1.3, .2), v]; })).concat([[-1.3, 1.7]]), { fill: 'green', fa: .2, c: null });
          p.dot(sp, sv, { r: 9, c: 'gold' });
          if (s.locked) p.text(-.8, 1.5, '这个点安全吗？', { bold: 1, c: 'gold' });
        },
        info: s => { const hv = h([s.p, s.v]); return `刹车距离 ${fmt(stopDist(s.v))} 米，h = <b>${neg(hv)}</b>：${hv >= 0 ? '安全' : '来不及了'}`; }
      },
      {
        sec: 'D 安全', title: '只在必要时改一下',
        q: '不重写策略，怎样保证它不撞？',
        why: ['这叫安全过滤器，可以套在任何策略外面。', '它解一个很小的优化问题。', '日常：教练车的副刹车｜工业现场：力和速度限制层'],
        g: { q: '一个学坏的策略一直全力向前推。加上安全过滤后，小车会？', o: ['从头到尾原地一步也不动', '照原样冲过去撞到那个杯子', '先照推，快来不及时改为刹车'], a: 2, why: '过滤器只在原动作会离开安全集时才修改。' },
        body: R`<b>安全过滤</b>（safety filter）：\[u=\arg\min_u\,(u-u_{RL})^2\quad\text{s.t.}\quad h(f(x,u))\ge0,\ |u|\le1\]原动作安全就原样放行，否则改到<b>最接近</b>的安全动作。一维问题里就是截断。要保证有效，模型要够准；有扰动时还要像第 10、12 章那样留余量。`,
        bodyS: '平时不插手，眼看要收不住了才把手搭上来，而且只改到刚好够用。<br>开关过滤器。',
        one: '最小改动投影到安全动作上。', next: '最后，让三种控制器做同一件事。',
        ex: { q: R`\(x^+=x+u\)，安全集 \(x\le1\)。当前 \(x=0.5\)，策略给 \(u=0.8\)。过滤后？`, s: [R`要求 \(0.5+u\le1\)`], a: R`\(u=0.5\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'f', label: '安全过滤', opts: [['0', '关'], ['1', '开']], val: '1' }],
        draw(g, s) {
          const r = push(!s.locked && s.f === '1');
          if (s.locked) { L.scope(g, .02, .03, .98, .97, { title: '位置 p(t)，红线是杯子边', x: [0, 3.2], y: [-1.1, .5], xt: [1, 2, 3], yt: [-1, -.5], cs: [{ P: L.line(r.xs, T, 0), c: 'orange', w: 3 }], refs: [{ y: L.CUP, c: 'red' }] }); g.text(.4, .75, '加上过滤器呢？', { bold: 1, c: 'gold' }); return; }
          L.scope(g, .02, .02, .98, .56, { title: '位置 p(t)，红线是杯子边', x: [0, 3.2], y: [-1.1, .5], xt: [1, 2, 3], yt: [-1, -.5], cs: [{ P: L.line(r.xs, T, 0), c: s.f === '1' ? 'blue' : 'orange', w: 3 }], refs: [{ y: L.CUP, c: 'red' }] });
          L.scope(g, .02, .58, .98, .98, { title: '实际推力 u', x: [0, 3.2], y: [-1.3, 1.3], xt: [1, 2, 3], yt: [-1, 1], cs: [{ P: L.stairs(r.us, T), c: 'green' }] });
        },
        info: s => { const m = Math.max(...push(s.f === '1').xs.map(x => x[0])); return `最远 <b>${neg(m, 3)}</b> 米${m > L.CUP + 1e-6 ? '，<b class="no">撞翻了</b>' : '，守住了'}`; }
      },
      {
        sec: 'E 综合', title: '一个任务，三种做法',
        q: 'LQR、MPC、从试错中学，做同一次停车，差在哪？',
        why: ['把整门课放到一张图上。', '差别不只在代价数字，还在需要知道什么。', '日常：背公式、边走边看、靠练手感｜工业现场：选型时的实际考量'],
        g: { q: 'LQR 增益算出来后直接把推力截到 ±1，它保证不越过杯子线吗？', o: ['有保证，代价里含位置项', '没有保证，这次就越线了', '有保证，推力已经被限住'], a: 1, why: 'LQR 推导里没有任何约束。' },
        body: R`任务：从 \(p=-1\) 静止停到 0，\(|u|\le1\)，\(p\le0.05\)。<ul><li><b>LQR</b>（第 4 章）：要模型；约束只能事后截断。</li><li><b>MPC</b>（第 8 章）：要模型，在线优化，约束直接写进去。</li><li><b>策略搜索</b>（无模型）：随机改两个增益，跑一次打分，变好就留；越线在打分里重罚。</li></ul>代价都按 \(\sum T(p^2+0.01u^2)\) 算。`,
        bodyS: '第一个照公式做，第二个每步重新打算盘，第三个靠一次次试出来。<br>切换做法。',
        one: '有模型有约束用 MPC；没模型可试错才轮到学习。', next: '最后用一张清单帮你决定。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '做法', opts: [['lqr', 'LQR'], ['mpc', 'MPC'], ['rl', '策略搜索']], val: 'lqr' }, { k: 'n', label: '搜索的试跑次数', min: 1, max: 601, step: 50, val: 601 }],
        draw(g, s) {
          const t = three(), r = s.locked ? t.lqr : s.m === 'lqr' ? t.lqr : s.m === 'mpc' ? t.mpc : rollK(t.hist[s.n - 1].K);
          const col = s.m === 'mpc' ? 'green' : s.m === 'rl' ? 'purple' : 'blue';
          L.scope(g, .02, .02, .98, .56, { title: '位置 p(t)，红线是杯子边', x: [0, 6], y: [-1.1, .4], xt: [1, 2, 3, 4, 5], yt: [-1, -.5], cs: s.locked ? [] : [{ P: L.line(r.xs, T, 0), c: col, w: 3 }], refs: [{ y: L.CUP, c: 'red' }] });
          L.scope(g, .02, .58, .98, .98, { title: '推力 u', x: [0, 6], y: [-1.3, 1.3], xt: [1, 2, 3, 4, 5], yt: [-1, 1], cs: s.locked ? [] : [{ P: L.stairs(r.us, T), c: col }] });
          if (s.locked) g.text(.55, .62, 'LQR 会守住红线吗？', { bold: 1, c: 'gold' });
        },
        info: s => { const t = three(), r = s.m === 'lqr' ? t.lqr : s.m === 'mpc' ? t.mpc : rollK(t.hist[s.n - 1].K), m = Math.max(...r.xs.map(x => x[0])); return `代价 <b>${fmt(score(r), 3)}</b>，最远 ${neg(m, 3)} 米${m > L.CUP + 1e-4 ? '，<b class="no">越线</b>' : '，守住了'}${s.m === 'rl' ? `（试跑 ${s.n} 次）` : ''}`; }
      },
      {
        sec: 'E 综合', title: '遇到新任务怎么选',
        q: '面对一个具体机器人任务，先问自己哪几件事？',
        why: ['这门课的终点是会选方法。', '多数实际系统是混合使用。', '日常：工具箱里挑合适的那把｜工业现场：方案评审常见问题'],
        body: R`依次问：<ol><li><b>模型有多可信？</b>可信就用基于模型的方法。</li><li><b>有没有硬约束？</b>有就要 MPC 或安全过滤。</li><li><b>能不能大量试错？</b>能（有好仿真器）才考虑无模型学习。</li><li><b>算力和周期？</b>在线优化来不及就离线算好策略。</li></ol>当前研究常见的组合：学习模型 + 鲁棒 MPC（第 12 章）、强化学习 + 安全过滤、仿真训练 + 在线适应。`,
        bodyS: '先看知道多少、能不能犯错、算得过来吗，再挑工具，常常几样一起用。<br>切换场景看建议。',
        one: '按模型、约束、数据、算力四问来选。', next: '课程结束。去考题演练里做一套模拟卷。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'c', label: '场景', opts: [['arm', '机械臂搬运'], ['dog', '四足过碎石'], ['log', '只有旧日志']], val: 'arm' }],
        draw(g, s) {
          const p = g.panel(.02, .03, .98, .97, { title: '四个问题', x: [0, 10], y: [0, 10], pad: { l: 10, r: 10, t: 28, b: 8 } });
          const A_ = { arm: ['模型：较准', '约束：严格', '试错：真机贵', '建议：MPC，残差再学习'], dog: ['模型：接触难写', '约束：有，可过滤', '试错：仿真可大量', '建议：仿真训练 RL + 安全层'], log: ['模型：从日志拟合', '约束：严格', '试错：不允许', '建议：悲观离线学习或学模型 MPC'] }[s.c];
          A_.forEach((t, i) => { const y = 8.2 - i * 2.2; p.rect(.6, y - .8, 8.8, 1.6, { fill: i === 3 ? 'gold' : 'blue', fa: i === 3 ? .35 : .18, c: null }); p.text(5, y, t, { bold: i === 3 ? 1 : 0, fs: g.narrow ? 12 : 16 }); });
        },
        info: s => ({ arm: '模型可信且约束严 → 以 MPC 为主', dog: '模型难写但能仿真 → 学习为主，安全层兜底', log: '不能试错 → 悲观地用数据' })[s.c]
      }
    ],
    quiz: [
      { q: '策略梯度方法的更新对象是什么？', o: ['状态转移的概率', '奖励函数的形状', '约束的上下界值', '策略的参数本身'], a: 3, e: '对期望回报做梯度上升。' },
      { q: '策略梯度里减去与动作无关的基线，作用是？', o: ['让策略变成确定的', '改变梯度的期望值', '省去回报的采样', '降低估计的方差'], a: 3, e: '期望不变。' },
      { q: '离线强化学习的主要风险是？', o: ['对数据外动作的价值高估', '代价函数无法写成二次型', '数据太多导致训练太慢', '贝尔曼方程不再成立'], a: 0, e: '最大化会利用这些高估。' },
      { q: '安全过滤器对原策略动作做什么？', o: ['把它乘上一个固定的折扣', '忽略它并重新训练整个策略', '仅在不安全时做最小修改', '始终用刹车动作整个替换它'], a: 2, e: '投影到安全动作集合。' },
      { q: '模型可靠且有严格状态约束时，通常首选？', o: ['不带截断的 LQR', '纯离线数据拟合', '模型预测控制', '无模型的 Q-learning'], a: 2, e: '约束能直接写进优化。' }
    ],
    drills: [
      { en: R`Gaussian policy \(u\sim\mathcal N(\mu,1)\), \(\mu=1\). Sample \(u=0.5\), return \(G=-4\), baseline \(b=-6\), step size \(0.1\). Compute the new mean.`, q: R`高斯策略 \(u\sim\mathcal N(\mu,1)\)，\(\mu=1\)。抽到 \(u=0.5\)，回报 \(G=-4\)，基线 \(-6\)，步长 0.1。新均值？`, s: [R`梯度估计 \((0.5-1)\times(-4+6)=-1\)`], a: R`\(\mu=0.9\)` },
      { en: R`Explain why subtracting a state-dependent baseline does not bias the policy gradient.`, q: R`解释为什么减去只依赖状态的基线不会给策略梯度带来偏差。`, s: [R`计算 \(\mathbb E_u[\nabla\log\pi(u\mid x)]\)`, R`用 \(\nabla\pi=\pi\nabla\log\pi\) 和 \(\int\pi\,du=1\)`], a: R`\(\mathbb E_u[\nabla\log\pi\cdot b(x)]=b(x)\nabla\int\pi\,du=0\)。` },
      { en: R`Scalar system \(x^+=x+u\), safe set \(|x|\le2\), \(|u|\le1\). At \(x=1.6\) the policy proposes \(u=0.9\). Apply a safety filter.`, q: R`\(x^+=x+u\)，安全集 \(|x|\le2\)，\(|u|\le1\)。\(x=1.6\) 时策略给 \(u=0.9\)。过滤后的动作？`, s: [R`要求 \(-2\le1.6+u\le2\)`], a: R`\(u=0.4\)` },
      { en: R`A robot has an accurate model, hard joint limits and a 10 ms control period. Name a suitable method and one practical measure to meet the deadline.`, q: R`某机器人模型准确、关节限位是硬的、控制周期 10 毫秒。选什么方法？怎样保证算得完？`, s: [R`按四个问题判断`, R`回想第 10 章`], a: R`MPC；用热启动、每周期只做一次迭代（实时迭代）；还超时就缩短预测时域。` }
    ],
    summary: [
      { t: '策略梯度', d: '按回报加权改策略', f: R`\nabla J=\mathbb E[\nabla\log\pi\,(G-b)]` },
      { t: '离线陷阱', d: '数据外别当真', f: R`\tilde Q=\hat Q-\beta\,d(u,\mathcal D)` },
      { t: '障碍函数', d: '还刹得住才算安全', f: R`h(x)\ge0` },
      { t: '安全过滤', d: '最小改动', f: R`\min(u-u_{RL})^2\ \text{s.t.}\ h(x^+)\ge0` },
      { t: '选法四问', d: '模型、约束、数据、算力', f: R`\text{LQR}\to\text{MPC}\to\text{RL}` }
    ],
    read: [
      { b: 'sb', s: '讲策略梯度的部分', t: '看 REINFORCE、基线与演员评论家' },
      { b: 'bertsekasrl', s: '讲近似与在线决策的部分', t: '看学习和最优控制怎样接起来' }
    ]
  });
})();
