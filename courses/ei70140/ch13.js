/* EI70140 第 13 章：强化学习的语言。奖励与代价 → 马尔可夫决策过程 → V → Q → 优势 → 策略改进 → 两个 Q → 同策略与异策略 → 学模型再练 → 滚动更新 */
(function () {
  const R = String.raw, { fmt, range, clamp } = LA;
  const sign = v => fmt(v).replace(/^-/, '−');
  const neg = (v, n = 2) => fmt(v, n).replace(/^-/, '−');
  const noise = k => { const v = Math.sin((k + 1) * 12.9898) * 43758.5453; return 2 * (v - Math.floor(v)) - 1; };
  const gauss = k => Math.sqrt(-2 * Math.log(Math.max(1e-9, (noise(2 * k) + 1) / 2))) * Math.cos(Math.PI * (noise(2 * k + 1) + 1));
  /* 一维停车误差：x⁺ = x + u，每步奖励 r = −(x² + u²)；策略 u = −k·x 的价值是 −p·x² */
  const pk = (k, g = 1) => (1 + k * k) / (1 - g * (1 - k) * (1 - k));
  const PHI = (1 + Math.sqrt(5)) / 2;
  const Q = (x, u, p, g = 1) => -(x * x + u * u + g * p * (x + u) * (x + u));
  const greedy = (p, g = 1) => g * p / (1 + g * p);
  const iterK = n => { let k = .1; const out = [k]; for (let i = 0; i < n; i++) { k = greedy(pk(k)); out.push(k); } return out; };
  /* 从数据拟合 Q(x,u) = h1 x² + h2 xu + h3 u² + h4（折扣 0.9） */
  const G = .9, KB = .2, KT = .6, C = {};
  const fitQ = (sig, on) => {
    const key = sig + '' + on;
    if (C[key]) return C[key];
    const phi = (x, u) => [x * x, x * u, u * u, 1];
    const M = range(4, () => Array(4).fill(0)), v = Array(4).fill(0);
    for (let i = 0; i < 40000; i++) {
      const x = 1.5 * noise(3 * i + 5), u = -KB * x + sig * gauss(i + 11), x2 = x + u;
      const u2 = on ? -KB * x2 + sig * gauss(i + 90011) : -KT * x2;
      const a = phi(x, u), b = phi(x2, u2), d = a.map((q, j) => q - G * b[j]), r = -(x * x + u * u);
      /* 工具变量法：用当前特征去乘贝尔曼残差 */
      for (let m = 0; m < 4; m++) { v[m] += a[m] * r; for (let n = 0; n < 4; n++) M[m][n] += a[m] * d[n]; }
    }
    return (C[key] = LA.solve(M, v));
  };
  const valOf = (h, k) => h[0] - h[1] * k + h[2] * k * k;
  /* 有模型：真实系统 x⁺ = a x + b u + w，a = 1.1，b = 0.5 */
  const TA = 1.1, TB = .5, SW = .1;
  const lsq = d => { let xx = 0, xu = 0, uu = 0, xy = 0, uy = 0; d.forEach(([x, u, y]) => { xx += x * x; xu += x * u; uu += u * u; xy += x * y; uy += u * y; }); const det = xx * uu - xu * xu; return [(uu * xy - xu * uy) / det, (xx * uy - xu * xy) / det]; };
  const lqr = (a, b) => { let p = 1; for (let i = 0; i < 300; i++) p = 1 + a * a * p / (1 + b * b * p); return a * b * p / (1 + b * b * p); };
  /* 增益 k 在真实系统上的每步平均代价（不稳定返回 null） */
  const avg = k => { const c = TA - TB * k; return Math.abs(c) < 1 ? (1 + k * k) * SW * SW / (1 - c * c) : null; };
  const batch = n => range(n, i => { const x = noise(4 * i + 2), u = noise(4 * i + 3); return [x, u, TA * x + TB * u + SW * gauss(i + 700)]; });
  const rounds = n => {
    const out = [{ a: 1, b: 2, k: lqr(1, 2), d: [] }];
    let data = [], x = 1;
    for (let j = 0; j < n; j++) {
      const k = out[j].k;
      for (let i = 0; i < 8; i++) { const u = -k * x + .2 * gauss(j * 8 + i + 900), y = TA * x + TB * u + SW * gauss(j * 8 + i + 1300); data.push([x, u, y]); x = clamp(y, -3, 3); }
      const [a, b] = lsq(data);
      out.push({ a, b, k: lqr(a, b), d: data.slice() });
    }
    return out;
  };
  const frame = (g, o) => { const p = g.panel(.02, o.v0 || .03, .98, o.v1 || .97, { title: o.title, x: o.x, y: o.y, pad: { l: 36, r: 10, t: 28, b: 16 } }); p.axes({ at: o.at, xt: o.xt, yt: o.yt }); return p; };
  const curve = (p, f, x0, x1, o) => p.clip(() => p.plot(f, x0, x1, o));

  RCI.chapter(13, {
    title: '强化学习的语言', en: 'The Language of Reinforcement Learning',
    intro: {
      need: '第 2、3 章的动态规划与值迭代，第 4 章的 LQR。第 2 章叫"代价到终点"的东西，这里换个名字和符号。',
      goals: ['在代价最小和奖励最大之间换算', '写出马尔可夫决策过程的要素', '由 V 求 Q 和优势', '区分同策略和异策略', '说清有模型强化学习在做什么']
    },
    steps: [
      {
        sec: 'A 换说法', title: '代价和奖励',
        q: '强化学习说"最大化奖励"，和我们一直做的"最小化代价"是两回事吗？',
        why: ['学完这一章，机器人多会一件事：用数据给自己的每个动作打分，并据此改进，不必先有公式模型。', '两套术语都会遇到，符号要分清。', '日常：记账时有人记支出，有人记结余｜工业现场：控制论文和机器学习论文的对照'],
        g: { q: '把每步代价整个加上负号当作奖励，再求奖励总和最大的策略。最优策略会怎样？', o: ['变成原来的相反动作', '和原来完全相同', '需要重新推导公式'], a: 1, why: '最小化 J 和最大化 −J 取到的是同一个点。' },
        body: R`本章用停车误差 \(x\) 的一维模型：\(x_{k+1}=x_k+u_k\)。控制里的每步<b>代价</b> \(x^2+u^2\)，强化学习里写成<b>奖励</b>（reward）\[r=-(x^2+u^2)\]总奖励叫<b>回报</b>（return）。从本章起按强化学习的习惯<b>求最大</b>，价值都是负数或零。策略从"反馈律"改叫 <b>policy</b>，记作 \(\pi\)。`,
        bodyS: '一个说"扣分越少越好"，一个说"得分越高越好"，把扣分记成负的得分就是一回事。<br>拖增益，看两条曲线互为镜像。',
        one: '奖励 = 负代价；最优策略不变。', next: '再加上随机性和打折，就是强化学习的标准框架。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k', label: '增益 \\(k\\)', min: .2, max: 1.6, step: .1, val: 1.2 }],
        draw(g, s) {
          const p = frame(g, { title: '从 x = 1 出发：上＝代价，下＝回报', x: [0, 1.8], y: [-4, 4], at: [0, 0], xt: [.5, 1, 1.5], yt: [-3, -2, -1, 1, 2, 3] });
          curve(p, k => pk(k), .15, 1.75, { c: 'orange', w: 3 });
          if (s.locked) { p.text(1.1, -2.5, '回报曲线长什么样？', { bold: 1, c: 'gold' }); return; }
          curve(p, k => -pk(k), .15, 1.75, { c: 'blue', w: 3 });
          p.line(s.k, -pk(s.k), s.k, pk(s.k), { c: 'mut', dash: true }); p.dot(s.k, pk(s.k), { r: 7, c: 'gold' }); p.dot(s.k, -pk(s.k), { r: 7, c: 'gold' });
        },
        info: s => `代价 ${fmt(pk(s.k))}，回报 <b>${neg(-pk(s.k))}</b>；最好的增益 0.618`
      },
      {
        sec: 'A 换说法', title: '五样东西定义一个问题',
        q: '未来的奖励要不要和眼前的一样看重？',
        why: ['状态、动作、转移、奖励、折扣，合起来叫马尔可夫决策过程。', '有了它，任何任务都能套同一套算法。', '日常：今天的一百元和十年后的一百元｜工业现场：建模一个任务的第一步'],
        g: { q: '把折扣因子 γ 调到接近 0，智能体的行为会偏向什么？', o: ['对所有时刻一视同仁', '只关心很久以后的结果', '只顾眼前这一步的奖励'], a: 2, why: '第 k 步的奖励乘 γᵏ，γ 很小时后面几乎不计。' },
        body: R`<b>马尔可夫决策过程</b>（Markov decision process, MDP）：状态 \(s\)、动作 \(a\)、<b>转移概率</b> \(p(s'\mid s,a)\)、奖励 \(r\)、<b>折扣因子</b> \(\gamma\in[0,1]\)。"马尔可夫"指下一状态只取决于当前状态和动作。回报\[G=\sum_{k\ge0}\gamma^k r_k\]本章 \(s=x,\ a=u\)，转移是确定的；带噪声时就是一个分布。策略 \(\pi(a\mid s)\) 给出在状态下选动作的规则。`,
        bodyS: '越远的好处打越多折。折扣为零时只看眼前，折扣为一时远近一样算。<br>拖折扣，看哪些步还算数。',
        one: 'MDP = 状态、动作、转移、奖励、折扣。', next: '给定一个策略，怎么给每个状态打分？',
        ex: { q: R`奖励依次为 \(-4,-2,-1\)，\(\gamma=0.5\)。回报？`, s: [R`\(-4-0.5\times2-0.25\times1\)`], a: R`\(-5.25\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'g', label: '折扣因子 \\(\\gamma\\)', min: 0, max: 1, step: .1, val: .9 }],
        draw(g, s) {
          const gam = s.locked ? 1 : Math.round(s.g * 10) / 10, rs = range(12, k => -(Math.pow(.75, 2 * k) * 1.0625));
          const p = frame(g, { title: '每步奖励（灰）和打折后的值（蓝）', x: [-.6, 12], y: [-1.2, .1], at: [-.6, 0], yt: [-1, -.5] });
          rs.forEach((r, k) => { p.rect(k - .4, r, .38, -r, { fill: 'gray', fa: .5, c: null }); if (!s.locked) p.rect(k + .02, r * Math.pow(gam, k), .38, -r * Math.pow(gam, k), { fill: 'blue', fa: .8, c: null }); });
          if (s.locked) p.text(6, -.7, 'γ 接近 0 时还剩什么？', { bold: 1, c: 'gold' });
        },
        info: s => { const gam = Math.round(s.g * 10) / 10, G_ = range(60, k => -Math.pow(.75, 2 * k) * 1.0625 * Math.pow(gam, k)).reduce((a, b) => a + b, 0); return `回报 G = <b>${neg(G_)}</b>`; }
      },
      {
        sec: 'B 打分', title: 'V：从这里出发能拿多少',
        q: '固定一个策略，每个状态值多少分？',
        why: ['这就是第 2 章"代价到终点"的负数。', '它是评价和改进策略的基础。', '日常：这个棋形"形势值几分"｜工业现场：评估一个控制器在各工况下的表现'],
        g: { q: '策略 u = −k·x 的价值 V(x)，随 x 的形状是什么样？', o: ['过原点的一条直线', '向下开口的抛物线', '向上开口的抛物线'], a: 1, why: '离目标越远代价按平方增长，价值是它的相反数。' },
        body: R`<b>状态价值函数</b>（state-value function）\[V^\pi(x)=\mathbb E_\pi[\,G\mid x_0=x\,]\]\(\mathbb E\) 是对随机性取平均。它满足<b>贝尔曼方程</b>：当下的奖励加上下一状态打折后的价值\[V^\pi(x)=r(x,\pi(x))+\gamma V^\pi(x')\]对本例取 \(\gamma=1\)、\(\pi(x)=-kx\)，猜 \(V=-p\,x^2\) 代入得 \(p=\dfrac{1+k^2}{1-(1-k)^2}\)。`,
        bodyS: '每个位置标一个分数：从这里按这套办法走到底，一共扣多少。分数表自己能对上号：这里的分 = 这一步的分 + 下一处的分。<br>拖增益看分数表。',
        one: 'V 是状态到长期回报的表；满足贝尔曼方程。', next: 'V 只评价状态，想比较不同动作呢？',
        ex: { q: R`\(k=1\)（一步到位）。求 \(p\)。`, s: [R`\(x'=0\)`, R`\(p=(1+1)/(1-0)\)`], a: R`\(p=2,\ V(x)=-2x^2\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k', label: '策略的增益 \\(k\\)', min: .2, max: 1.6, step: .1, val: 1.4 }],
        draw(g, s) {
          const p = frame(g, { title: '价值 V(x)', x: [-2, 2], y: s.locked ? [-12, 12] : [-12, 1], at: [0, 0], xt: [-1, 1], yt: s.locked ? [-10, -5, 5, 10] : [-10, -5] });
          if (s.locked) { [-1.5, -.75, .75, 1.5].forEach(x => p.dot(x, 0, { r: 5, c: 'mut' })); p.text(1, -8, 'V(x) 画出来是什么形状？', { bold: 1, c: 'gold' }); return; }
          curve(p, x => -PHI * x * x, -2, 2, { c: 'green', w: 2, dash: true }); curve(p, x => -pk(s.k) * x * x, -2, 2, { c: 'blue', w: 3 });
        },
        info: s => `p = ${fmt(pk(s.k))}，V(1) = <b>${neg(-pk(s.k))}</b>；最优（绿虚线）是 −1.618`
      },
      {
        sec: 'B 打分', title: 'Q：先走这一步，以后照旧',
        q: '不知道模型也想挑动作，需要什么样的分数表？',
        why: ['有了 Q，挑动作只需比大小，不用预测下一状态。', '无模型算法几乎都在学它。', '日常："在这种局面下走这步棋值几分"｜工业现场：机器人抓取里给候选动作打分'],
        g: { q: '已知 V 和模型。要得到 Q(x,u)，应当怎么组合？', o: ['V(x) 直接乘上动作 u', '这一步奖励加下一状态的 V', '当前状态的 V 减去动作代价'], a: 1, why: 'Q 是先执行 u，拿到奖励，再按策略走下去。' },
        body: R`<b>动作价值函数</b>（action-value function）\[Q^\pi(x,u)=r(x,u)+\gamma\,V^\pi(x')\]本例 \[Q^\pi(x,u)=-\big[x^2+u^2+p\,(x+u)^2\big]\]有了它，改进策略只需 \(\arg\max_u Q(x,u)\)，即让 \(Q\) 最大的 \(u\)。反过来 \(V^\pi(x)=Q^\pi(x,\pi(x))\)。`,
        bodyS: 'V 问"站在这里值几分"，Q 问"站在这里先这么干一下值几分"。<br>拖状态和动作。',
        one: 'Q = 这一步奖励 + 折扣 × 下一状态的 V。', next: '某个动作比策略本来的选择好多少？',
        ex: { q: R`\(p=2,x=1,u=-0.5\)，\(\gamma=1\)。求 \(Q\)。`, s: [R`\(x'=0.5\)`, R`\(-(1+0.25+2\times0.25)\)`], a: R`\(-1.75\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'x', label: '状态 \\(x\\)', min: -1.5, max: 1.5, step: .5, val: 1 }, { k: 'u', label: '动作 \\(u\\)', min: -2, max: 2, step: .1, val: 0, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const p = frame(g, { title: 'Q(x, u) 随动作 u（用 k = 1 的 p = 2）', x: [-2, 2], y: [-14, 1], at: [0, 0], xt: [-1, 1], yt: [-10, -5] });
          if (s.locked) { p.text(0, -7, 'Q 由哪两部分拼成？', { bold: 1, c: 'gold' }); return; }
          curve(p, u => Q(s.x, u, 2), -2, 2, { c: 'purple', w: 3 });
          p.dot(s.u, Q(s.x, s.u, 2), { r: 8, c: 'gold' }); p.line(-2 * s.x / 3, -14, -2 * s.x / 3, 0, { c: 'green', dash: true });
        },
        info: s => `Q = <b>${neg(Q(s.x, s.u, 2))}</b>；这条曲线最高处 u = ${sign(-2 * s.x / 3)}`
      },
      {
        sec: 'B 打分', title: '优势：比平时好多少',
        q: '怎样一眼看出一个动作值不值得换？',
        why: ['优势把状态本身的好坏扣掉，只看动作。', '策略梯度方法（第 15 章）就用它。', '日常：这次比平时快了几分钟｜工业现场：比较新旧控制指令'],
        g: { q: '策略 π 自己选的那个动作，优势 A(x, π(x)) 是多少？', o: ['恰好为零', '一定为负', '一定为正'], a: 0, why: 'Q(x, π(x)) 就是 V(x)，两者相减为零。' },
        body: R`<b>优势函数</b>（advantage function）\[A^\pi(x,u)=Q^\pi(x,u)-V^\pi(x)\]\(A>0\)：先做 \(u\) 再照旧，比一直照旧好。若处处没有正优势，\(\pi\) 就是最优的。本例最优策略的优势是 \[A^*(x,u)=-(1+p^*)(u+0.618\,x)^2,\quad p^*=1.618\]永远不大于零。`,
        bodyS: '优势就是"换成这个动作，比按老办法多得几分"。全都不大于零，说明老办法已经最好。<br>拖动作找正的区域。',
        one: 'A = Q − V；存在正优势就能改进。', next: '把每个状态都换成优势最大的动作。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'k', label: '当前策略', opts: [['1', 'k = 1'], ['0.618', '最优']], val: '1' }, { k: 'u', label: '换成动作 \\(u\\)', min: -2, max: .5, step: .1, val: -1, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const k = +s.k === 1 ? 1 : PHI - 1, pp = pk(k), adv = u => Q(1, u, pp) + pp;
          const p = frame(g, { title: '状态 x = 1 处的优势 A(u)', x: [-2, .5], y: [-4, 1], at: [0, 0], xt: [-1.5, -1, -.5], yt: [-3, -2, -1] });
          if (s.locked) { p.line(-1, -4, -1, 1, { c: 'mut', dash: true }); p.text(-.9, -2.5, '策略在这里', { c: 'mut', bold: 1, align: 'left' }); p.text(-1, .6, '优势是多少？', { bold: 1, c: 'gold' }); return; }
          curve(p, adv, -2, .5, { c: 'purple', w: 3 });
          p.line(-k, -4, -k, 1, { c: 'mut', dash: true }); p.dot(s.u, adv(s.u), { r: 8, c: 'gold' }); p.dot(-k, 0, { r: 5, c: 'blue' });
        },
        info: s => { const k = +s.k === 1 ? 1 : PHI - 1, pp = pk(k), a = Q(1, s.u, pp) + pp; return `A = <b>${neg(Math.abs(a) < .005 ? 0 : a)}</b>${a > .005 ? '：值得换' : '：不比现在好'}`; }
      },
      {
        sec: 'B 打分', title: '评价，改进，再评价',
        q: '反复"打分、挑最好的"，能走到最优吗？',
        why: ['这是策略迭代，绝大多数强化学习算法的骨架。', '在 LQR 上它收敛到第 4 章的增益。', '日常：复盘、改做法、再复盘｜工业现场：控制器的迭代整定'],
        g: { q: '从一个很差但稳定的增益 k = 0.1 开始。做几轮"评价再贪心改进"能接近 0.618？', o: ['永远到不了', '几百轮以上', '三轮左右就够'], a: 2, why: '这里相当于牛顿法，收敛很快。' },
        body: R`<b>贪心改进</b>：新策略取每个状态下 \(Q^\pi\) 最大的动作。本例对 \(u\) 求导得 \[k_{new}=\frac{p}{1+p}\]先<b>评价</b>（由 \(k\) 算 \(p\)），再<b>改进</b>（由 \(p\) 算 \(k\)），循环即<b>策略迭代</b>。极限满足<b>贝尔曼最优方程</b>\[V^*(x)=\max_u\big[r(x,u)+\gamma V^*(x')\big]\]第 3 章的值迭代是只评价一步就改进。`,
        bodyS: '打分、换掉吃亏的动作、重新打分。几个回合就换无可换。<br>拖轮数。',
        one: '评价与改进交替，收敛到最优策略。', next: '这里的 Q 和 LQR 权重 Q 撞名了，理一下。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '改进轮数', min: 0, max: 4, step: 1, val: 0 }],
        draw(g, s) {
          const n = s.locked ? 0 : s.n, ks = iterK(n);
          const p = frame(g, { title: '每轮的增益 k（绿线：最优）', x: [-.3, 4.4], y: [-.06, 1], at: [-.3, 0], xt: [1, 2, 3, 4], yt: [.2, .4, .6, .8] });
          p.line(-.3, PHI - 1, 4.4, PHI - 1, { c: 'green', dash: true });
          p.path(ks.map((v, i) => [i, v]), { c: 'blue', w: 3 }); ks.forEach((v, i) => p.dot(i, v, { r: 7, c: 'blue' }));
          if (s.locked) p.text(2.3, .25, '几轮能到绿线？', { bold: 1, c: 'gold' });
        },
        info: s => { const k = iterK(s.n)[s.n]; return `k = <b>${fmt(k, 4)}</b>，p = ${fmt(pk(k), 4)}`; }
      },
      {
        sec: 'C 数据', title: '两个 Q，别弄混',
        q: 'LQR 的权重 Q 和动作价值 Q 是同一个东西吗？',
        why: ['教材和论文两种记号都在用，考试也会同时出现。', '搞清关系后能看出：学 Q 函数等于在学反馈增益。', '日常：同一个缩写在两个行业意思不同｜工业现场：控制组和学习组开会时常撞车'],
        body: R`第 4 章的 \(Q\) 是<b>状态权重矩阵</b>，由设计者给定。本章的 \(Q(x,u)\) 是<b>价值函数</b>，需要算或学。线性二次问题里后者是二次型\[Q(x,u)=-\begin{bmatrix}x\\u\end{bmatrix}^\top\begin{bmatrix}H_{xx}&H_{xu}\\H_{ux}&H_{uu}\end{bmatrix}\begin{bmatrix}x\\u\end{bmatrix}\]最优动作 \(u=-H_{uu}^{-1}H_{ux}\,x\)。本例权重 \(Q=R=1\)：\(H_{xx}=1+p,\ H_{xu}=p,\ H_{uu}=1+p\)。<b>只要学到 \(H\)，不用知道模型就有增益。</b>`,
        bodyS: '一个是出题人定的"扣分规则"，一个是算出来的"动作分数表"。分数表里藏着最好的动作。<br>拖 p，看增益怎么从表里读出来。',
        one: '权重 Q 是给定的；函数 Q 是算出的，增益可从它读出。', next: '要从数据里学 Q，数据该由谁产生？',
        ex: { q: R`学到 \(H_{uu}=3,H_{ux}=1.2\)。最优反馈？`, s: [R`\(u=-H_{uu}^{-1}H_{ux}x\)`], a: R`\(u=-0.4\,x\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'p', label: '价值系数 \\(p\\)', min: 1, max: 5, step: .5, val: 2 }],
        draw(g, s) {
          const p = frame(g, { title: 'Q(1, u) 的最高点就是最优动作', x: [-2, .5], y: [-13, 1], at: [0, 0], xt: [-1.5, -1, -.5], yt: [-10, -5] });
          const u = -s.p / (1 + s.p);
          curve(p, v => Q(1, v, s.p), -2, .5, { c: 'purple', w: 3 }); p.dot(u, Q(1, u, s.p), { r: 8, c: 'gold' }); p.line(u, -13, u, Q(1, u, s.p), { c: 'gold', dash: true });
        },
        info: s => `H = [[${fmt(1 + s.p)}, ${fmt(s.p)}], [${fmt(s.p)}, ${fmt(1 + s.p)}]]，最优 u = <b>${neg(-s.p / (1 + s.p), 3)}</b>（x = 1）`
      },
      {
        sec: 'C 数据', title: '谁在动手，在评谁',
        q: '用一个探索性的策略收集数据，能评价另一个策略吗？',
        why: ['决定了旧数据能否重复利用。', '也决定了学到的分数里含不含探索的代价。', '日常：看别人开车学自己开车｜工业现场：用示教数据改进控制器'],
        g: { q: '数据由带随机抖动的策略产生。异策略做法评价一个固定目标策略，抖动加大时结果会？', o: ['变成产生数据者的价值', '基本不变，仍是目标的价值', '随抖动变得越来越差'], a: 1, why: '下一步动作按目标策略计算，抖动只影响访问到哪些点。' },
        body: R`产生数据的叫<b>行为策略</b>，被评价的叫<b>目标策略</b>。两者相同是<b>同策略</b>（on-policy），不同是<b>异策略</b>（off-policy）。做法是拿每条数据 \((x,u,r,x')\) 去满足\[Q(x,u)=r+\gamma Q(x',u')\]区别只在 \(u'\)：同策略用实际下一步做的动作，异策略用目标策略该做的动作。画面里行为 \(k=0.2\) 加抖动，目标 \(k=0.6\)，\(\gamma=0.9\)，用 4 万条数据拟合。同策略的分数里还扣着抖动本身的代价：抖得越大，分数越低。`,
        bodyS: '同样的行车记录，可以问"这位司机开得怎样"，也可以问"如果每个路口之后换成我来开，会怎样"。<br>切换两种问法。',
        one: 'u′ 来自行为者是同策略；来自目标是异策略。', next: '数据还有一种用法：先学模型。',
        hard: R`异策略要求行为策略在目标策略会去的 \((x,u)\) 上都有数据；函数近似下异策略可能不稳定，见第 14 章。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '下一步动作用谁的', opts: [['off', '目标（异策略）'], ['on', '行为（同策略）']], val: 'off' }, { k: 's', label: '抖动大小', min: .2, max: 1, step: .2, val: .4 }],
        draw(g, s) {
          const sig = s.locked ? .2 : Math.round(s.s * 10) / 10, on = !s.locked && s.m === 'on';
          const p = frame(g, { title: '学到的价值 V(x)', x: [-1.5, 1.5], y: [-20, 1], at: [0, 0], xt: [-1, 1], yt: [-15, -10, -5] });
          curve(p, x => -pk(KT, G) * x * x, -1.5, 1.5, { c: 'mut', w: 6, a: .5 });
          if (s.locked) { p.text(0, -14, '抖动加大，蓝线会离开灰线吗？', { bold: 1, c: 'gold' }); return; }
          const h = fitQ(sig, on), k = on ? KB : KT, c = on ? -(h[3] + h[2] * sig * sig) : -h[3];
          curve(p, x => valOf(h, k) * x * x - c, -1.5, 1.5, { c: 'blue', w: 3 });
        },
        info: s => { const sig = Math.round(s.s * 10) / 10, on = s.m === 'on', h = fitQ(sig, on), v = valOf(h, on ? KB : KT) + (on ? h[3] + h[2] * sig * sig : h[3]); return `学到的 V(1) = <b>${neg(v)}</b>；目标策略 k=0.6 的真值 ${neg(-pk(KT, G))}`; }
      },
      {
        sec: 'D 有模型', title: '先学模型，在脑子里练',
        q: '手上只有一小批数据，怎样最省地得到好策略？',
        why: ['学到模型后可以无限次模拟，不损耗真机。', '这一步看它要多少真实数据。', '日常：开车前在脑子里过一遍路线｜工业现场：机器人先在学到的仿真器里训练'],
        g: { q: '真实系统 x⁺ = 1.1x + 0.5u 加噪声。用随机试验学模型，再对模型求最优增益。数据几十条时？', o: ['真实代价已接近最优', '需要几百万条才能用', '策略一定让真实系统发散'], a: 0, why: '只有两个参数要估，几十条足够。' },
        body: R`<b>有模型强化学习</b>（model-based RL）：<ol><li>由数据拟合 \(\hat a,\hat b\)（第 11 章的最小二乘）。</li><li>在模型里求最优策略（这里直接解里卡蒂方程；复杂问题里在模型上跑模拟、做规划）。</li><li>放到真系统上用。</li></ol>指标是真系统上<b>每步平均代价</b>，越小越好。画面里每步代价是 \(x^2+u^2\)（权重都是 1），噪声标准差 0.1。`,
        bodyS: '先摸清这台车的脾气，然后闭上眼反复演练，想好了再动手。<br>拖数据条数。',
        one: '学模型、在模型里优化、回到现实执行。', next: '模型错得离谱时，这套流程还能救回来吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '数据条数', min: 4, max: 60, step: 4, val: 4 }],
        draw(g, s) {
          const d = batch(s.locked ? 4 : s.n), [a, b] = lsq(d), k = lqr(a, b), ks = lqr(TA, TB);
          const p = frame(g, { title: '真系统上的代价随增益', x: [.3, 3.6], y: [-.002, .08], at: [.3, 0], xt: [1, 2, 3], yt: [.02, .04, .06] });
          curve(p, v => { const c = avg(v); return c == null ? .2 : c; }, .25, 3.6, { c: 'blue', w: 3 });
          p.dot(ks, avg(ks), { r: 6, c: 'green' }); p.text(ks, avg(ks), '最优', { c: 'green', bold: 1, dy: 18 });
          if (s.locked) { p.text(2.4, .065, '学出的增益落在哪？', { bold: 1, c: 'gold' }); return; }
          const c = avg(k); p.dot(clamp(k, .3, 3.6), c == null ? .078 : Math.min(c, .078), { r: 9, c: 'gold' });
        },
        info: s => { const [a, b] = lsq(batch(s.n)), k = lqr(a, b), c = avg(k); return `模型 a=${fmt(a)}，b=${fmt(b)}；增益 ${fmt(k)}；代价 <b>${c == null ? '发散' : fmt(c, 4)}</b>（最优 ${fmt(avg(lqr(TA, TB)), 4)}）`; }
      },
      {
        sec: 'D 有模型', title: '做一段，改一次',
        q: '一开始的模型很离谱，边用边改能走到最优附近吗？',
        why: ['真实系统里数据是策略自己采的。', '这就是迭代的有模型强化学习。', '日常：新换的车要边开边摸脾气｜工业现场：上线后持续在线辨识'],
        g: { q: '初始模型把输入增益估成真值的 4 倍。每轮用当前策略采 8 条数据再重学。几轮后代价？', o: ['很快降到最优附近', '停在初始水平不变', '越来越大，直到发散'], a: 0, why: '新数据纠正了模型，新模型给出更好的增益。' },
        body: R`循环：当前模型 → 最优增益 → 带少量抖动在真系统上跑 8 步 → 把数据加进去重新拟合。抖动保证数据能辨识（第 11 章的激励条件）。\(\hat b=2\) 时控制器以为推一点就很灵，于是增益太小，真系统上的代价接近最优值的两倍；数据一进来模型很快被纠正。模型错得更离谱时第一轮可能直接发散，真机上要配第 15 章的安全过滤。`,
        bodyS: '以为油门特别灵，于是轻轻点。发现车根本不动，改掉看法，下次就用对力气。<br>拖轮数。',
        one: '采数据、改模型、改策略，循环进行。', next: '下一章：干脆不学模型，直接从经验里学 Q。',
        ex: { q: R`一轮里数据 \((x,u,x')\)：\((1,0,1.1)\)、\((0,1,0.5)\)。拟合出的 \(a,b\)？`, s: [R`第一条直接给出 \(a\)`, R`第二条给出 \(b\)`], a: R`\(a=1.1,\ b=0.5\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '已经做了几轮', min: 0, max: 5, step: 1, val: 0 }],
        draw(g, s) {
          const all = rounds(5), n = s.locked ? 0 : s.n;
          const p = frame(g, { title: '增益 k（蓝）与模型里的 b（紫）', x: [-.3, 5.4], y: [-.15, 2.4], at: [-.3, 0], xt: [1, 2, 3, 4, 5], yt: [.5, 1, 1.5, 2] });
          const ks = lqr(TA, TB); p.line(-.3, ks, 5.4, ks, { c: 'green', dash: true }); p.line(-.3, TB, 5.4, TB, { c: 'mut', dash: true });
          const r = all.slice(0, n + 1);
          p.path(r.map((v, i) => [i, v.k]), { c: 'blue', w: 3 }); r.forEach((v, i) => p.dot(i, v.k, { r: 7, c: 'blue' }));
          p.path(r.map((v, i) => [i, v.b]), { c: 'purple', w: 3 }); r.forEach((v, i) => p.dot(i, v.b, { r: 5, c: 'purple' }));
          if (s.locked) p.text(3, 1.7, '以后几轮会怎样？', { bold: 1, c: 'gold' });
        },
        info: s => { const r = rounds(s.n)[s.n], c = avg(r.k); return `b 估计 ${fmt(r.b)}，增益 ${fmt(r.k)}，真系统代价 <b>${c == null ? '发散' : fmt(c, 4)}</b>`; }
      }
    ],
    quiz: [
      { q: '下面哪一项不是马尔可夫决策过程的组成要素？', o: ['状态转移的概率分布', '状态与动作的集合', '控制器的采样硬件型号', '奖励函数与折扣因子'], a: 2, e: 'MDP 是数学描述，与硬件无关。' },
      { q: 'V^π(x) 与 Q^π(x,u) 的关系，正确的是？', o: ['V 等于 Q 在 π 所选动作处的值', 'V 是 Q 对所有状态取的最大值', 'Q 恒等于 V 再加上这一步奖励', 'Q 是 V 对动作 u 求得的导数'], a: 0, e: '确定性策略下 V(x) = Q(x, π(x))。' },
      { q: '某动作的优势 A^π(x,u) 大于零，说明？', o: ['它一定是全局最优动作', '先做它再按 π 走更好', 'π 在所有状态都要重设', '该状态的价值小于零'], a: 1, e: '只说明比 π 的选择好。' },
      { q: '异策略（off-policy）学习是指？', o: ['学习过程中完全不用任何策略', '评价的策略与采数据的不同', '策略参数在训练时保持固定', '只能在仿真器里进行的训练'], a: 1, e: '目标策略与行为策略分开。' },
      { q: '有模型强化学习相对无模型方法的主要优点是？', o: ['真实数据的利用效率高', '计算量总是小得多', '完全没有模型误差问题', '不需要任何真实数据'], a: 0, e: '学到的模型可以反复用来模拟。' },
      { q: 'LQR 的权重矩阵 Q 与动作价值 Q(x,u) 的区别是？', o: ['前者依赖策略，后者不依赖', '前者要从数据学，后者给定', '前者由人给定，后者要算出来', '两者只是写法不同的同一矩阵'], a: 2, e: '权重是设计参数；价值函数依赖策略。' }
    ],
    drills: [
      { en: R`For \(x^+=x+u\), \(r=-(x^2+u^2)\), \(\gamma=1\) and \(V(x)=-3x^2\): write \(Q(x,u)\) and find the greedy policy.`, de: R`Für \(x^+=x+u\), \(r=-(x^2+u^2)\), \(\gamma=1\) und \(V(x)=-3x^2\): Geben Sie \(Q(x,u)\) und die gierige Strategie an.`, q: R`\(x^+=x+u\)，\(r=-(x^2+u^2)\)，\(\gamma=1\)，\(V(x)=-3x^2\)。写出 \(Q(x,u)\) 和贪心策略。`, s: [R`\(Q=-(x^2+u^2+3(x+u)^2)\)`, R`对 \(u\) 求导：\(u+3(x+u)=0\)`], a: R`\(u=-0.75x\)` },
      { en: R`Evaluate the policy \(u=-0.5x\) for the same system with \(\gamma=1\).`, de: R`Bewerten Sie die Strategie \(u=-0{,}5x\) für dasselbe System mit \(\gamma=1\).`, q: R`同一系统、\(\gamma=1\)，评价策略 \(u=-0.5x\)。`, s: [R`\(p=(1+0.25)/(1-0.25)\)`], a: R`\(V(x)=-\tfrac53x^2\)` },
      { en: R`Rewards \(1, 0, 4\) and \(\gamma=0.9\). Compute the return.`, de: R`Belohnungen \(1, 0, 4\) und \(\gamma=0{,}9\). Berechnen Sie den Return.`, q: R`奖励依次 \(1,0,4\)，\(\gamma=0.9\)。回报是多少？`, s: [R`\(1+0+0.81\times4\)`], a: R`\(4.24\)` },
      { en: R`Explain the difference between on-policy and off-policy evaluation in terms of the next action in the Bellman equation.`, de: R`Erklären Sie den Unterschied zwischen On-Policy- und Off-Policy-Bewertung anhand der Folgeaktion in der Bellman-Gleichung.`, q: R`用贝尔曼方程里的下一步动作解释同策略与异策略评价的区别。`, s: [R`写出 \(Q(x,u)=r+\gamma Q(x',u')\)`, R`说明 \(u'\) 从哪来`], a: R`同策略的 \(u'\) 是产生数据的策略实际选的；异策略的 \(u'\) 由被评价的目标策略给出。` }
    ],
    summary: [
      { t: 'MDP', d: '状态、动作、转移、奖励、折扣', f: R`G=\sum\gamma^kr_k` },
      { t: 'V 与 Q', d: '状态分与动作分', f: R`Q(x,u)=r+\gamma V(x')` },
      { t: '优势', d: '比当前策略多得多少', f: R`A=Q-V` },
      { t: '同/异策略', d: '下一步动作是谁的', f: R`Q(x,u)=r+\gamma Q(x',u')` },
      { t: '有模型 RL', d: '学模型，在里面练', f: R`\hat a,\hat b\to k\to\text{data}` }
    ],
    read: [
      { b: 'sb', s: '讲马尔可夫决策过程与价值函数的部分', t: '看 V、Q 和贝尔曼方程的标准写法' },
      { b: 'bertsekasrl', s: '讲策略迭代的部分', t: '看它和最优控制的对应' }
    ]
  });
})();
