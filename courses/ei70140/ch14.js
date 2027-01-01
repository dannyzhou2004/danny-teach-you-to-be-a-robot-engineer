/* EI70140 第 14 章：无模型强化学习。蒙特卡洛 → TD → 两者比较 → SARSA → Q-learning → 探索 → 杯子边上的两种学法 → 经验回放 → 近似发散 → 同一条经验三种更新 */
(function () {
  const R = String.raw, { fmt, range, clamp } = LA;
  const neg = (v, n = 2) => fmt(Math.abs(v) < .5 * Math.pow(10, -n) ? 0 : v, n).replace(/^-/, '−');
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const C = {}, GAM = .9;
  /* 停车误差分成格：x ∈ {−3..3}，推力 u ∈ {−1,0,1}，各有 10% 被多推或少推一格 */
  const XS = [-3, -2, -1, 0, 1, 2, 3], US = [-1, 0, 1];
  const move = (x, u, rnd) => { const v = rnd(), w = v < .1 ? -1 : v < .2 ? 1 : 0; return clamp(x + u + w, -3, 3); };
  const rew = (x, u) => -(x * x + u * u);
  const outcomes = (x, u) => [[-1, .1], [0, .8], [1, .1]].map(([w, p]) => [clamp(x + u + w, -3, 3), p]);
  const iterate = pick => { let V = Array(7).fill(0); for (let i = 0; i < 300; i++) V = XS.map((x, s) => pick(x, US.map(u => rew(x, u) + GAM * outcomes(x, u).reduce((a, [y, p]) => a + p * V[y + 3], 0)))); return V; };
  const PI = x => -Math.sign(x);
  const VPI = () => C.vpi || (C.vpi = iterate((x, q) => q[PI(x) + 1]));
  const VSTAR = () => C.vs || (C.vs = iterate((x, q) => Math.max(...q)));
  const QSTAR = () => C.qs || (C.qs = XS.map(x => US.map(u => rew(x, u) + GAM * outcomes(x, u).reduce((a, [y, p]) => a + p * VSTAR()[y + 3], 0))));
  const episode = (rnd, len = 40) => { let x = XS[Math.floor(rnd() * 7)]; const out = []; for (let t = 0; t < len; t++) { const u = PI(x), y = move(x, u, rnd); out.push([x, u, rew(x, u), y]); x = y; } return out; };
  const rms = V => Math.sqrt(XS.reduce((a, x, s) => a + (V[s] - VPI()[s]) ** 2, 0) / 7);
  /* 返回每个回合之后的 V */
  const learnV = (kind, seed, n) => {
    const rnd = rng(seed), V = Array(7).fill(0), N = Array(7).fill(0), hist = [V.slice()];
    for (let e = 0; e < n; e++) {
      const ep = episode(rnd);
      if (kind === 'mc') {
        let G = 0;
        const gs = ep.map(() => 0);
        for (let t = ep.length - 1; t >= 0; t--) { G = ep[t][2] + GAM * G; gs[t] = G; }
        /* 只用前半段：后半段离截断太近，回报不完整 */
        for (let t = 0; t < ep.length / 2; t++) { const s = ep[t][0] + 3; N[s]++; V[s] += (gs[t] - V[s]) / N[s]; }
      } else ep.forEach(([x, u, r, y]) => { const s = x + 3; N[s]++; const al = Math.max(.02, 1 / (1 + N[s] / 10)); V[s] += al * (r + GAM * V[y + 3] - V[s]); });
      hist.push(V.slice());
    }
    return hist;
  };
  const curveRms = kind => C['rms' + kind] || (C['rms' + kind] = (() => { const runs = range(20, i => learnV(kind, 100 + i, 60).map(rms)); return range(61, e => runs.reduce((a, r) => a + r[e], 0) / 20); })());
  /* Q 学习（表格），返回在各检查点的 Q */
  const argmax = a => a.reduce((b, v, i) => v > a[b] ? i : b, 0);
  const qlearn = (eps, seed, steps, replay = 0) => {
    const key = [eps, seed, steps, replay].join();
    if (C[key]) return C[key];
    const rnd = rng(seed), Qt = XS.map(() => [0, 0, 0]), buf = [], snaps = {};
    const up = ([x, i, r, y]) => { Qt[x + 3][i] += .15 * (r + GAM * Math.max(...Qt[y + 3]) - Qt[x + 3][i]); };
    let x = -3;
    for (let t = 0; t < steps; t++) {
      if (t % 25 === 0) x = XS[Math.floor(rnd() * 7)];
      const i = rnd() < eps ? Math.floor(rnd() * 3) : argmax(Qt[x + 3]), y = move(x, US[i], rnd), tr = [x, i, rew(x, US[i]), y];
      up(tr); buf.push(tr);
      for (let k = 0; k < replay; k++) up(buf[Math.floor(rnd() * buf.length)]);
      x = y;
    }
    return (C[key] = Qt);
  };
  /* 贪心策略的真实价值与最优价值的平均差距 */
  const loss = Qt => { const pol = Qt.map(argmax), V = iterate((x, q) => q[pol[x + 3]]); return XS.reduce((a, x, s) => a + VSTAR()[s] - V[s], 0) / 7; };
  const lossAvg = (eps, steps, replay = 0) => { const k = 'L' + [eps, steps, replay].join(); return C[k] != null ? C[k] : (C[k] = range(20, i => loss(qlearn(eps, 500 + i, steps, replay))).reduce((a, b) => a + b, 0) / 20); };
  /* 杯子边：x ∈ {−3..0}，x=0 是停车点，再往前一格就撞杯子（−20，回到 −3） */
  const cup = (kind, eps = .3) => {
    const key = 'cup' + kind + eps;
    if (C[key]) return C[key];
    const rnd = rng(7), Qt = range(4, () => [0, 0, 0]);
    const pick = s => rnd() < eps ? Math.floor(rnd() * 3) : argmax(Qt[s]);
    const env = (s, i) => { const y = s - 3 + US[i]; if (y > 0) return [0, -20]; const ns = clamp(y, -3, 0) + 3; return [ns, ns === 3 ? 0 : -1]; };
    let s = 0, i = pick(0), hits = 0, n = 200000;
    for (let t = 0; t < n; t++) {
      const [y, r] = env(s, i), j = pick(y), al = t < n / 2 ? .1 : .01;
      if (r === -20) hits++;
      Qt[s][i] += al * (r + GAM * (kind === 'q' ? Math.max(...Qt[y]) : Qt[y][j]) - Qt[s][i]);
      s = y; i = j;
    }
    let p = 0; const path = [0];
    for (let t = 0; t < 8; t++) { p = env(p, argmax(Qt[p]))[0]; path.push(p); }
    return (C[key] = { Qt, rest: path[8] - 3, hits: hits / n });
  };
  /* 线性近似 V = w·φ，φ(s1)=1，φ(s2)=3，s1→s2，s2→s2，奖励 0 */
  const approx = (d2, n) => { const out = [1]; let w = 1; for (let k = 0; k < n; k++) { w += .1 * ((1 - d2) * (GAM * 3 * w - w) * 1 + d2 * (GAM * 3 * w - 3 * w) * 3); out.push(w); } return out; };
  const frame = (g, o) => { const p = g.panel(.02, o.v0 || .03, .98, o.v1 || .97, { title: o.title, x: o.x, y: o.y, pad: { l: 38, r: 10, t: 28, b: 16 } }); p.axes({ at: o.at, xt: o.xt, yt: o.yt }); return p; };
  const bars = (p, vals, o) => vals.forEach((v, s) => p.rect(XS[s] + (o.dx || 0), Math.min(0, v), o.w || .35, Math.abs(v), { fill: o.c, fa: o.a || .8, c: null }));
  const qGrid = (g, Qt, title) => {
    const p = g.panel(.02, .03, .98, .97, { title, x: [-3.7, 3.7], y: [-.9, 3.5], pad: { l: 30, r: 8, t: 28, b: 16 } });
    XS.forEach((x, s) => { US.forEach((u, i) => { const best = argmax(Qt[s]) === i; p.rect(x - .47, i, .94, .94, { fill: best ? 'gold' : 'blue', fa: best ? .55 : .12, c: null }); p.text(x, i + .47, neg(Qt[s][i], 1), { fs: g.narrow ? 10 : 13 }); }); p.text(x, -.45, String(x).replace('-', '−'), { c: 'mut', fs: 12 }); });
    US.forEach((u, i) => p.text(-3.66, i + .47, u > 0 ? '+1' : String(u).replace('-', '−'), { c: 'mut', fs: 12 }));
  };

  RCI.chapter(14, {
    title: '无模型强化学习', en: 'Model-free Reinforcement Learning',
    intro: {
      need: '第 13 章的 V、Q、同策略和异策略。',
      goals: ['手算蒙特卡洛、时序差分和 Q-learning 的更新', '说清 SARSA 与 Q-learning 的区别', '解释为什么需要探索', '说出经验回放的作用和函数近似的风险']
    },
    steps: [
      {
        sec: 'A 估值', title: '走完再算平均',
        q: '没有模型，只能让机器人一遍遍地试，怎么估出价值？',
        why: ['学完这一章，机器人多会一件事：只靠试出来的经验，把动作打分表学出来。', '接触、摩擦这类东西常常没有可用的模型。', '日常：新餐馆吃几次取个平均印象｜工业现场：真机反复试验统计成功率'],
        g: { q: '固定一个策略，从某状态出发跑很多回合，把得到的回报取平均。回合越多，平均值？', o: ['靠近该状态的真实价值', '总是等于第一次的回报', '随回合数无限增大'], a: 0, why: '价值本来就定义为回报的期望。' },
        body: R`本章的小世界：停车误差分成 7 格 \(x\in\{-3,\dots,3\}\)，推力 \(u\in\{-1,0,1\}\)，每步有 10% 被多推一格、10% 少推一格；奖励 \(-(x^2+u^2)\)，\(\gamma=0.9\)。<b>蒙特卡洛</b>（Monte Carlo, MC）：跑完一个回合，对经过的状态记下之后的回报 \(G_t\)，取平均\[V(x)\leftarrow V(x)+\frac1{N(x)}\big(G_t-V(x)\big)\]固定策略是"朝停车点推一格"。`,
        bodyS: '从每个格子出发走很多遍，把每次扣的分取平均，就是这个格子值多少。<br>拖回合数。',
        one: '蒙特卡洛：用实际回报的平均值估价值。', next: '要等整个回合走完才能学吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '回合数', min: 1, max: 60, step: 1, val: 2 }],
        draw(g, s) {
          const V = learnV('mc', 3, 60)[s.locked ? 1 : s.n];
          const p = frame(g, { title: '蓝：估计的 V　灰框：真值', x: [-3.6, 3.6], y: [-24, 2], at: [-3.6, 0], xt: [-2, 0, 2], yt: [-20, -15, -10, -5] });
          if (!s.locked) bars(p, VPI(), { dx: -.4, w: .8, c: 'gray', a: .45 });
          bars(p, V, { dx: -.18, w: .36, c: 'blue' });
          if (s.locked) p.text(0, -19, '回合多了以后？', { bold: 1, c: 'gold' });
        },
        info: s => `${s.n} 回合：和真值的均方根差 <b>${fmt(rms(learnV('mc', 3, 60)[s.n]))}</b>`
      },
      {
        sec: 'A 估值', title: '什么时候可以更新',
        q: '只走了一步，还不知道后面如何，能更新吗？',
        why: ['这是强化学习里最关键的想法。', '这关系到能不能在线学。', '日常：估好的到家时间，路上能不能改？｜工业现场：控制器能不能在线学'],
        g: { q: '时序差分用 r + γV(x′) 作目标。它需要等回合结束吗？', o: ['需要，必须知道总回报', '需要，还得知道转移概率', '不需要，走一步就能更新'], a: 2, why: '下一状态的估值代替了还没发生的后续回报，所以任务没有终点也能学。' },
        body: R`<b>时序差分</b>（temporal difference, TD）学习：用"一步奖励 + 下一状态现有的估值"当目标\[V(x)\leftarrow V(x)+\alpha\,\underbrace{\big(r+\gamma V(x')-V(x)\big)}_{\delta:\ \text{TD 误差}}\]\(\alpha\) 是<b>学习率</b>。用估计去更新估计叫<b>自举</b>（bootstrapping）。画面里 \(x=2\)、\(u=-1\)、\(x'=1\)、\(r=-5\)，原来 \(V(2)=-6\)、\(V(1)=-4\)。`,
        bodyS: '不等走到终点：看看刚付了多少、下一处标价多少，加起来和原来的标价比一比，差多少就改一点。<br>拖学习率。',
        one: '目标是 r + γV(x′)，每一步都能学。', next: '两种方法哪个学得快？',
        ex: { q: R`\(r=-5,\ \gamma=0.9,\ V(x')=-4,\ V(x)=-6,\ \alpha=0.5\)。新值？`, s: [R`目标 \(-5+0.9\times(-4)=-8.6\)`, R`\(\delta=-2.6\)`], a: R`\(-7.3\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: '学习率 \\(\\alpha\\)', min: 0, max: 1, step: .1, val: .5, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const nv = -6 + s.a * -2.6;
          const p = frame(g, { title: '一次更新', x: [0, 4], y: [-10, 1], at: [0, 0], yt: [-8, -6, -4, -2] });
          p.rect(.4, -6, .7, 6, { fill: 'gray', fa: .6, c: null }); p.text(.75, -6, '旧 V(x)', { c: 'mut', dy: 18, bold: 1 });
          if (s.locked) { p.text(2.6, -3, '新信息从哪来？', { bold: 1, c: 'gold' }); return; }
          p.rect(1.65, -5, .7, 5, { fill: 'orange', fa: .8, c: null }); p.rect(1.65, -8.6, .7, 3.6, { fill: 'purple', fa: .8, c: null }); p.text(2, -8.6, '目标 r+γV(x′)', { c: 'mut', dy: 18, bold: 1 });
          p.rect(2.9, nv, .7, -nv, { fill: 'blue', fa: .85, c: null }); p.text(3.25, nv, '新 V(x)', { c: 'mut', dy: 18, bold: 1 });
        },
        info: s => `新 V(x) = −6 + ${fmt(s.a, 1)} × (−2.6) = <b>${neg(-6 - 2.6 * s.a)}</b>`
      },
      {
        sec: 'A 估值', title: '两种估法赛一场',
        q: '回合数一样时，蒙特卡洛和时序差分谁更准？',
        why: ['一个无偏但波动大，一个波动小但起步有偏。', '这决定了实际算法的选择。', '日常：靠整趟经历总结，还是随时根据路标修正｜工业现场：真机数据贵，要挑省数据的'],
        body: R`MC 的目标 \(G_t\) 是真实回报：<b>无偏</b>，但它累加了很多步随机性，<b>方差大</b>。TD 的目标只含一步随机，方差小；但 \(V(x')\) 还没学准，目标带<b>偏差</b>。画面是 20 次独立实验的平均误差。具体谁快和任务、学习率有关。`,
        bodyS: '一个等看到最后结果才打分，结果受运气影响大；一个边走边估，稳当些，但一开始估得不准。<br>拖回合数看两条曲线。',
        one: 'MC 无偏高方差；TD 低方差但自举带偏差。', next: '光有 V 选不了动作。改学 Q。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '回合数', min: 1, max: 60, step: 1, val: 10 }],
        draw(g, s) {
          const a = curveRms('mc'), b = curveRms('td'), p = frame(g, { title: '和真值的误差（橙 MC，蓝 TD）', x: [0, 62], y: [-.5, 13], at: [0, 0], xt: [20, 40, 60], yt: [3, 6, 9, 12] });
          p.clip(() => { p.path(a.map((v, i) => [i, v]), { c: 'orange', w: 3 }); p.path(b.map((v, i) => [i, v]), { c: 'blue', w: 3 }); });
          p.line(s.n, 0, s.n, 13, { c: 'mut', dash: true });
        },
        info: s => `${s.n} 回合：MC 误差 ${fmt(curveRms('mc')[s.n])}，TD 误差 <b>${fmt(curveRms('td')[s.n])}</b>`
      },
      {
        sec: 'B 学 Q', title: 'SARSA',
        q: '把 TD 用到 Q 上，下一步的动作取哪个？',
        why: ['这是第一个能直接学出控制策略的算法。', '名字来自五元组 s, a, r, s′, a′。', '日常：评估一个决定，要想清楚之后怎么做｜工业现场：学习过程本身要安全时用'],
        g: { q: 'SARSA 更新 Q(x,u) 时，下一状态的动作 u′ 从哪里来？', o: ['对全部动作取最大值', '当前策略实际选出的那个', '固定取推力为零那个'], a: 1, why: '它评价的是正在执行的策略，所以是同策略。' },
        body: R`<b>SARSA</b>\[Q(x,u)\leftarrow Q(x,u)+\alpha\big(r+\gamma Q(x',u')-Q(x,u)\big)\]\(u'\) 是在 \(x'\) <b>实际</b>要执行的动作，因此是<b>同策略</b>方法。画面的例子：\(Q(x,u)=-6\)，\(r=-5\)，下一状态三个动作的 \(Q\) 为 \(-9,\,-5,\,-3\)（对应 \(u'=-1,0,+1\)）。`,
        bodyS: '下一步我打算干什么，就拿那个动作的分数来对账，哪怕它是一次乱试。<br>换下一步实际选的动作。',
        one: 'SARSA 用实际下一动作，是同策略。', next: '如果目标里直接取最大呢？',
        ex: { q: R`上例中实际 \(u'=0\)，\(\gamma=0.9\)，\(\alpha=0.5\)。新 \(Q\)？`, s: [R`目标 \(-5+0.9\times(-5)=-9.5\)`], a: R`\(-6+0.5\times(-3.5)=-7.75\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'j', label: '实际下一动作', opts: [['0', 'u′ = −1'], ['1', 'u′ = 0'], ['2', 'u′ = +1']], val: '1' }],
        draw(g, s) {
          const q = [-9, -5, -3], j = +s.j;
          const p = frame(g, { title: '下一状态的三个 Q', x: [-1.6, 1.6], y: [-11, 1], at: [-1.6, 0], xt: [-1, 1], yt: [-9, -5, -3] });
          q.forEach((v, i) => p.rect(i - 1 - .3, v, .6, -v, { fill: !s.locked && i === j ? 'gold' : 'blue', fa: !s.locked && i === j ? .9 : .5, c: null }));
          if (s.locked) p.text(0, -10, '目标里用哪一根？', { bold: 1, c: 'gold' });
        },
        info: s => { const q = [-9, -5, -3][+s.j], t = -5 + .9 * q; return `目标 ${neg(t)}，新 Q = <b>${neg(-6 + .5 * (t + 6))}</b>`; }
      },
      {
        sec: 'B 学 Q', title: 'Q-learning',
        q: '能不能一边乱试，一边学出最优策略？',
        why: ['Q-learning 是异策略的代表。', '它和 SARSA 只差在目标里的一处。', '日常：看一个新手在路上乱走｜工业现场：用历史日志学策略'],
        g: { q: 'Q-learning 把目标里的 Q(x′,u′) 换成 max Q(x′,·)。它学到的是什么？', o: ['当前行为策略的价值', '最优策略的动作价值', '只是随机策略的价值'], a: 1, why: '目标里总假设下一步选最好的动作，所以和采数据时多爱乱试无关。' },
        body: R`<b>Q-learning</b>\[Q(x,u)\leftarrow Q(x,u)+\alpha\big(r+\gamma\max_{u'}Q(x',u')-Q(x,u)\big)\]目标对应第 13 章的贝尔曼最优方程，行为策略只需保证每个 \((x,u)\) 都被试到。画面是学出的表：每列一个状态，每行一个动作，金色是贪心选择。`,
        bodyS: '对账时总拿下一处最好的那个分数，不管实际下一步做了什么。表慢慢趋向"最好的走法值多少"。<br>换训练步数。',
        one: '目标取最大：异策略，趋向最优 Q。', next: '动作要怎么挑着试？',
        ex: { q: R`同上例数据，做一次 Q-learning 更新。`, s: [R`\(\max=-3\)`, R`目标 \(-5+0.9\times(-3)=-7.7\)`], a: R`\(-6+0.5\times(-1.7)=-6.85\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'n', label: '训练步数', opts: [['100', '100'], ['1000', '1000'], ['20000', '两万']], val: '1000' }],
        draw(g, s) {
          if (s.locked) { qGrid(g, XS.map(() => [0, 0, 0]), '初始的表'); g.text(.5, .9, '这张表最后记的是谁的价值？', { bold: 1, c: 'gold' }); return; }
          qGrid(g, qlearn(.3, 9, +s.n), '学到的 Q（行：u，列：x）');
        },
        info: s => `贪心策略比最优平均少拿 <b>${fmt(loss(qlearn(.3, 9, +s.n)))}</b>`
      },
      {
        sec: 'B 学 Q', title: '只挑眼前最好的会怎样',
        q: '总是选现在分数最高的动作，行不行？',
        why: ['这一步看要不要故意尝试别的动作。', '这叫探索与利用的取舍。', '日常：老点同一道菜，还是换一道试试｜工业现场：部署时探索幅度要受限'],
        g: { q: 'ε = 0（从不随机试）和 ε = 0.3 相比，同样走 2000 步，学出的策略哪个更接近最优？', o: ['ε = 0.3 的更接近', 'ε = 0 的更接近', '两个完全一样'], a: 0, why: '不探索时很多动作几乎没被试过。' },
        body: R`<b>ε-贪心</b>（epsilon-greedy）：以概率 \(\varepsilon\) 随机选动作，其余时间选当前最好的。理论上要求每个状态动作对无限次访问、学习率适当减小，Q-learning 才收敛到最优。画面是 20 次实验的平均差距。`,
        bodyS: '大部分时候按经验办，偶尔故意换个做法看看。一次也不换，就发现不了更好的。<br>拖探索比例。',
        one: '没有探索就没有保证；ε 控制试新的频率。', next: '可探索是有代价的：试错可能撞杯子。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'e', label: '探索比例 \\(\\varepsilon\\)', min: 0, max: 1, step: .1, val: .3, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const e = s.locked ? 0 : Math.round(s.e * 10) / 10;
          if (s.locked) { qGrid(g, qlearn(0, 500, 2000), 'ε = 0 时学到的表'); g.text(.5, .9, 'ε = 0.3 会更好吗？', { bold: 1, c: 'gold' }); return; }
          qGrid(g, qlearn(e, 500, 2000), '2000 步后学到的 Q');
        },
        info: s => `ε = ${fmt(s.e, 1)}：平均比最优少拿 <b>${fmt(lossAvg(Math.round(s.e * 10) / 10, 2000))}</b>（20 次平均）`
      },
      {
        sec: 'C 实践', title: '杯子边上的两种学法',
        q: '训练时还在乱试，紧挨着杯子停车划算吗？',
        why: ['同策略和异策略在这里给出不同的行为。', '两种学法评价的对象不一样。', '日常：手不稳时端汤，你会怎么走？｜工业现场：训练期间的安全'],
        g: { q: '停车点再往前一格就撞杯子。训练时 ε = 0.3。SARSA 学出的贪心走法最后停在哪？', o: ['冲过停车点一直撞杯子', '正好停在停车点上不动', '退得远远的，宁可多扣分'], a: 2, why: 'SARSA 知道在停车点上随机一推就可能撞杯子。' },
        body: R`小变化：\(x\in\{-3,\dots,0\}\)，停在 0 每步 0 分，别处每步 −1；在 0 处再 \(u=+1\) 就撞杯子：−20 并回到 −3。没有随机扰动，只有探索。<b>Q-learning</b> 假设以后都选最好的，学出"停到 0"；<b>SARSA</b> 评价的是带 \(\varepsilon\) 抖动的自己，学出"退到最左边 −3 待着"：每步扣 1 分，也胜过离杯子近、偶尔手抖扣 20 分。数字是训练中撞杯子的步数比例。`,
        bodyS: '一个想的是"高手该停哪"，一个想的是"我这种手抖的人该停哪"。<br>切换两种学法。',
        one: '有探索时，SARSA 偏保守，Q-learning 学理想走法。', next: '真机数据很贵，用过的数据还能做什么？',
        hard: R`让 \(\varepsilon\to0\)，两者学到的策略趋于一致。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '算法', opts: [['sarsa', 'SARSA'], ['q', 'Q-learning']], val: 'sarsa' }],
        draw(g, s) {
          const r = s.locked ? null : cup(s.m);
          const p = g.panel(.02, .03, .98, .97, { title: '停车道：最右边是杯子', x: [-3.6, 1.8], y: [-1.2, 2], pad: { l: 8, r: 8, t: 28, b: 8 } });
          [-3, -2, -1, 0].forEach(x => { p.rect(x - .47, 0, .94, .8, { fill: x === 0 ? 'green' : 'blue', fa: .2, c: null }); p.text(x, -.3, String(x).replace('-', '−'), { c: 'mut' }); });
          p.rect(.6, 0, .6, .8, { fill: 'gold', fa: .75, c: null }); p.text(.9, 1.1, '杯子', { c: 'gold', bold: 1 });
          if (!r) { p.dot(-3, .4, { r: 12, c: 'blue' }); p.text(-1.2, 1.6, '最后停在哪一格？', { bold: 1, c: 'gold' }); return; }
          p.dot(r.rest, .4, { r: 14, c: 'gold' }); p.text(r.rest, 1.25, '停在这里', { c: 'gold', bold: 1 });
        },
        info: s => { const r = cup(s.m); return `贪心走法停在 <b>${neg(r.rest, 0)}</b>；训练中撞杯子的步占 ${fmt(100 * r.hits, 1)}%`; }
      },
      {
        sec: 'C 实践', title: '旧经验反复用',
        q: '同样多的真实步数，能不能学得更多？',
        why: ['存起来随机抽着重放，叫经验回放。', '它还打乱了相邻数据的相关性。', '日常：错题本翻着做几遍｜工业现场：机器人数据回放训练'],
        g: { q: '每走一步真实交互，再从记录里抽 10 条旧数据各更新一次。同样 500 个真实步，策略会？', o: ['和不回放完全一样', '明显更接近最优', '更差，旧数据有害'], a: 1, why: '每条信息被多次传播到相邻状态。' },
        body: R`<b>经验回放</b>（experience replay）：把 \((x,u,r,x')\) 存进缓冲区，每步随机抽一批做更新。只有<b>异策略</b>方法（如 Q-learning、DQN）能放心重用旧数据，因为目标里的下一动作按当前策略另算。画面固定真实步数为 500。`,
        bodyS: '走过的路记下来，闲时翻出来反复琢磨，不用再走一遍。<br>拖每步重放几条。',
        one: '回放提高数据利用率，也打散相关性。', next: '状态一多，表格放不下，只能用函数近似。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'r', label: '每个真实步重放条数', min: 0, max: 10, step: 2, val: 10 }],
        draw(g, s) {
          if (s.locked) { qGrid(g, qlearn(.3, 500, 500, 0), '不回放时学到的表'); g.text(.5, .9, '重放 10 条呢？', { bold: 1, c: 'gold' }); return; }
          qGrid(g, qlearn(.3, 500, 500, s.r), '500 个真实步后的 Q');
        },
        info: s => `重放 ${s.r} 条：平均比最优少拿 <b>${fmt(lossAvg(.3, 500, s.r))}</b>（20 次平均）`
      },
      {
        sec: 'D 风险', title: '一个两状态的小例子',
        q: '用函数代替表格，更新会怎样？',
        why: ['神经网络就是这种函数。', '换成函数以后，更新会怎样需要检验。', '日常：改一处，连带另一处也跟着变｜工业现场：训练时要盯着价值的大小'],
        g: { q: '两个状态共用一个参数：V = w·φ，φ 为 1 和 3。只反复更新 1→3 这一条转移（奖励 0，γ = 0.9），w 会？', o: ['保持初值不动', '越来越大，发散', '收敛到零'], a: 1, why: '目标 2.7w 总比当前值 w 大，追着自己跑。' },
        body: R`状态 \(s_1,s_2\)，特征 \(\phi=1,3\)，转移 \(s_1\to s_2\to s_2\)，奖励全 0，真值 \(V=0\)（即 \(w=0\)）。半梯度 TD：\[w\leftarrow w+\alpha\big(\gamma\,w\phi(s')-w\phi(s)\big)\phi(s)\]只更新 \(s_1\)：\(w\leftarrow w(1+1.7\alpha)\)。更新 \(s_2\) 时 \(w\leftarrow w(1-0.9\alpha)\)。更新 \(s_2\) 的比例超过约 65% 才收敛。<b>函数近似、自举、异策略</b>三者同时出现时可能发散，称作"致命三要素"。`,
        bodyS: '两个格子的分数被一根绳拴在一起。只改第一格时，把它抬高，当目标的第二格跟着抬得更高，永远追不上；把更新多分给第二格，才拉得回来。<br>拖更新比例。',
        one: '近似 + 自举 + 异策略：可能发散。', next: '最后把三种更新放在同一条经验上各算一次。',
        hard: R`DQN 用经验回放和冻结一段时间的目标网络来缓解，但一般没有收敛保证。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'd', label: '更新花在 \\(s_2\\) 上的比例', min: 0, max: 1, step: .1, val: 0, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const d2 = s.locked ? 0 : Math.round(s.d * 10) / 10, w = approx(d2, 30);
          const p = frame(g, { title: 'w 随更新次数', x: [0, 31], y: [-1, 12], at: [0, 0], xt: [10, 20, 30], yt: [1, 5, 10] });
          if (s.locked) { p.dot(0, 1, { r: 8, c: 'blue' }); p.text(16, 8, 'w 往哪走？', { bold: 1, c: 'gold' }); return; }
          p.clip(() => p.path(w.map((v, i) => [i, v]), { c: 'blue', w: 3 }));
        },
        info: s => { const d2 = Math.round(s.d * 10) / 10, v = approx(d2, 30)[30]; return `30 次更新后 w = <b>${v > 100 ? fmt(v, 0) : fmt(v, 3)}</b>${v > 1 ? '，发散中' : '，在收敛'}`; }
      },
      {
        sec: 'D 风险', title: '同一条经验，三种改法',
        q: '三种更新的区别到底在哪一项？',
        why: ['考试常给一张小表让你分别算。', '区别只在"目标"是什么。', '日常：同一件事三种复盘方式｜工业现场：选算法前先看清目标项'],
        body: R`经验：在 \(x\) 做 \(u\)，得 \(r=-2\)，到 \(x'\)；之后实际又拿到 \(-3,\,-1\) 后回合结束。表中 \(Q(x,u)=-4\)，\(Q(x',\cdot)=(-6,\,-2)\)，实际下一动作是第一个。\(\gamma=0.9\)，\(\alpha=0.5\)。<ul><li>MC 目标：\(-2+0.9(-3)+0.81(-1)\)</li><li>SARSA 目标：\(-2+0.9\times(-6)\)</li><li>Q-learning 目标：\(-2+0.9\times(-2)\)</li></ul>新值都是 \(-4+0.5(\text{目标}+4)\)。`,
        bodyS: '一个看后来真正发生了什么，一个看我接下来要做什么，一个看接下来最好能做什么。<br>切换三种算法。',
        one: '三者只差目标项：实际回报、实际动作、最好动作。', next: '下一章：直接优化策略，以及怎样学得安全。',
        ex: { q: R`用表中数字算三个新值。`, s: [R`目标依次 \(-5.51,\,-7.4,\,-3.8\)`], a: R`\(-4.755,\,-5.7,\,-3.9\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '算法', opts: [['mc', '蒙特卡洛'], ['s', 'SARSA'], ['q', 'Q-learning']], val: 'mc' }],
        draw(g, s) {
          const t = { mc: -5.51, s: -7.4, q: -3.8 }[s.m], nv = -4 + .5 * (t + 4);
          const p = frame(g, { title: '旧值、目标、新值', x: [0, 4], y: [-9, 1], at: [0, 0], yt: [-6, -4, -2] });
          [[.75, -4, 'gray', '旧 Q'], [2, t, 'purple', '目标'], [3.25, nv, 'blue', '新 Q']].forEach(([x, v, c, name]) => { p.rect(x - .35, v, .7, -v, { fill: c, fa: .8, c: null }); p.text(x, v, name + ' ' + neg(v, 3).replace(/\.?0+$/, ''), { c: 'mut', dy: 18, bold: 1 }); });
        },
        info: s => { const t = { mc: -5.51, s: -7.4, q: -3.8 }[s.m]; return `目标 ${neg(t)}，新 Q = <b>${neg(-4 + .5 * (t + 4), 3)}</b>`; }
      }
    ],
    quiz: [
      { q: '时序差分的目标 r + γV(x′) 属于哪种做法？', o: ['用下一状态的现有估值代替', '用完整回合的实际总回报', '用已知的转移概率求期望', '用最优控制的解析解代入'], a: 0, e: '这叫自举。' },
      { q: 'Q-learning 是异策略方法，因为它的目标里？', o: ['使用整个回合的实际回报', '使用实际执行的下一个动作', '对下一状态的动作取最大', '使用环境给出的转移模型'], a: 2, e: '与实际选了什么无关。' },
      { q: 'ε-贪心里的 ε 表示？', o: ['价值函数的误差上限', '随机选动作的概率', '每次更新的学习率', '对未来奖励的折扣'], a: 1, e: '用来保证探索。' },
      { q: '蒙特卡洛估值相对时序差分的特点是？', o: ['必须事先知道转移概率', '偏差较大而方差很小', '每一步都可以立即更新', '无偏但方差通常较大'], a: 3, e: '目标是真实回报，累积了多步随机性。' },
      { q: '经验回放的主要好处是？', o: ['旧数据可以多次利用', '保证函数近似一定收敛', '让探索变得完全不需要', '让同策略变得更加准确'], a: 0, e: '也能打散数据相关性。' },
      { q: '容易引起发散的"三要素"组合是？', o: ['模型已知、动态规划、贪心', '小学习率、回放、有终止状态', '函数近似、自举、异策略', '表格、蒙特卡洛、同策略'], a: 2, e: '三者同时出现时没有收敛保证。' }
    ],
    drills: [
      { en: R`\(V(s)=2\), \(V(s')=5\), \(r=1\), \(\gamma=0.9\), \(\alpha=0.1\). Perform one TD(0) update of \(V(s)\).`, de: R`\(V(s)=2\), \(V(s')=5\), \(r=1\), \(\gamma=0{,}9\), \(\alpha=0{,}1\). Führen Sie ein TD(0)-Update für \(V(s)\) durch.`, q: R`\(V(s)=2\)，\(V(s')=5\)，\(r=1\)，\(\gamma=0.9\)，\(\alpha=0.1\)。做一次 TD(0) 更新。`, s: [R`目标 \(1+4.5=5.5\)`], a: R`\(2+0.1\times3.5=2.35\)` },
      { en: R`\(Q(s,a)=1\), \(r=0\), \(\gamma=0.5\), \(\alpha=0.2\), \(Q(s',\cdot)=(4,\,2)\), the agent actually takes the second action next. Give the SARSA and Q-learning updates.`, de: R`\(Q(s,a)=1\), \(r=0\), \(\gamma=0{,}5\), \(\alpha=0{,}2\), \(Q(s',\cdot)=(4,\,2)\), als Nächstes wird tatsächlich die zweite Aktion gewählt. Geben Sie das SARSA- und das Q-Learning-Update an.`, q: R`\(Q(s,a)=1\)，\(r=0\)，\(\gamma=0.5\)，\(\alpha=0.2\)，\(Q(s',\cdot)=(4,2)\)，实际下一动作是第二个。求 SARSA 和 Q-learning 的更新结果。`, s: [R`SARSA 目标 \(1\)`, R`Q-learning 目标 \(2\)`], a: R`SARSA：\(1\)；Q-learning：\(1.2\)` },
      { en: R`An episode gives rewards \(-1,-1,10\), \(\gamma=0.9\). What is the Monte-Carlo target for the first state?`, de: R`Eine Episode liefert die Belohnungen \(-1,-1,10\), \(\gamma=0{,}9\). Wie lautet das Monte-Carlo-Ziel für den ersten Zustand?`, q: R`一个回合的奖励为 \(-1,-1,10\)，\(\gamma=0.9\)。第一个状态的蒙特卡洛目标？`, s: [R`\(-1-0.9+0.81\times10\)`], a: R`\(6.2\)` },
      { en: R`Explain why SARSA and Q-learning can learn different behaviour near a cliff when exploring with \(\varepsilon>0\).`, de: R`Erklären Sie, warum SARSA und Q-Learning bei Exploration mit \(\varepsilon>0\) in der Nähe eines Abgrunds unterschiedliches Verhalten lernen können.`, q: R`解释为什么 \(\varepsilon>0\) 时，SARSA 和 Q-learning 在悬崖（这里是杯子）旁会学出不同走法。`, s: [R`写出两者的目标项`, R`说明随机动作是否进入价值`], a: R`SARSA 的目标含实际（可能随机）的下一动作，风险进入价值，故远离边缘；Q-learning 假设以后都取最优，学贴边的最优走法。` }
    ],
    summary: [
      { t: '蒙特卡洛', d: '实际回报取平均', f: R`V\leftarrow V+\tfrac1N(G-V)` },
      { t: '时序差分', d: '走一步就改', f: R`\delta=r+\gamma V(x')-V(x)` },
      { t: 'SARSA / Q', d: '实际动作或最大', f: R`r+\gamma Q(x',u')\ \text{vs}\ r+\gamma\max Q` },
      { t: '探索与回放', d: '试新的，旧的反复用', f: R`\varepsilon\text{-greedy}` },
      { t: '致命三要素', d: '可能发散', f: R`w\leftarrow w(1+1.7\alpha)` }
    ],
    read: [
      { b: 'sb', s: '讲时序差分、SARSA 与 Q-learning 的部分', t: '看原始算法与收敛条件' },
      { b: 'sb', s: '讲函数近似与发散例子的部分', t: '看更多不稳定的例子' }
    ]
  });
})();
