/* EI70140 第 11 章：从数据学模型。质量未知 → 最小二乘 → 激励 → 选特征 → 神经网络 → 多步误差 → 贝叶斯线性回归 → 预测的不确定性 → 一个数据点的高斯过程 → 长度尺度 */
(function () {
  const R = String.raw, L = LIB_ei70140, { fmt, range, clamp } = LA;
  const sign = v => fmt(v).replace(/^-/, '−');
  const noise = k => { const v = Math.sin((k + 1) * 12.9898) * 43758.5453; return 2 * (v - Math.floor(v)) - 1; };
  const C = {};
  /* 小车速度增量 y = b·u + 噪声，真值 b = 0.2（步长 0.2 秒、质量 1 kg） */
  const BT = .2;
  const data = n => range(n, k => { const u = noise(3 * k + 1); return [u, BT * u + .06 * noise(3 * k + 2)]; });
  const fit = d => d.reduce((s, q) => s + q[0] * q[1], 0) / d.reduce((s, q) => s + q[0] * q[0], 0);
  /* 两个参数 v⁺ = a·v + b·u 的数据 */
  const data2 = fb => range(20, k => { const v = noise(5 * k + 1), u = fb ? -2 * v : noise(5 * k + 3); return [v, u, v + BT * u + .02 * noise(5 * k + 4)]; });
  const sse2 = (d, a, b) => d.reduce((s, q) => s + (q[2] - a * q[0] - b * q[1]) ** 2, 0);
  /* 单摆角速度增量（步长 0.1 秒）：Δω = 0.981 sin θ + 噪声 */
  const truth = th => .981 * Math.sin(th);
  const pdata = range(25, k => { const th = 1.5 * noise(7 * k + 1); return [th, truth(th) + .03 * noise(7 * k + 2)]; });
  const lin1 = () => pdata.reduce((s, q) => s + q[0] * q[1], 0) / pdata.reduce((s, q) => s + q[0] * q[0], 0);
  const sin1 = () => pdata.reduce((s, q) => s + Math.sin(q[0]) * q[1], 0) / pdata.reduce((s, q) => s + Math.sin(q[0]) ** 2, 0);
  /* 一层 8 个 tanh 单元的小网络，批量梯度下降 */
  const net = (w, x) => { let y = w.c; for (let i = 0; i < 8; i++) y += w.v[i] * Math.tanh(w.a[i] * x + w.b[i]); return y; };
  const SNAP = [0, 50, 300, 1500, 6000];
  const train = () => {
    if (C.nn) return C.nn;
    const w = { a: range(8, i => 1.2 * noise(i + 100)), b: range(8, i => 1.5 * noise(i + 200)), v: range(8, i => .3 * noise(i + 300)), c: 0 };
    const out = [], lr = .05, n = pdata.length;
    for (let it = 0; it <= SNAP[SNAP.length - 1]; it++) {
      if (SNAP.includes(it)) out.push({ w: JSON.parse(JSON.stringify(w)), mse: pdata.reduce((s, q) => s + (net(w, q[0]) - q[1]) ** 2, 0) / n });
      const ga = Array(8).fill(0), gb = Array(8).fill(0), gv = Array(8).fill(0);
      let gc = 0;
      pdata.forEach(([x, y]) => {
        const e = 2 * (net(w, x) - y) / n;
        gc += e;
        for (let i = 0; i < 8; i++) { const t = Math.tanh(w.a[i] * x + w.b[i]), d = e * w.v[i] * (1 - t * t); gv[i] += e * t; ga[i] += d * x; gb[i] += d; }
      });
      for (let i = 0; i < 8; i++) { w.a[i] -= lr * ga[i]; w.b[i] -= lr * gb[i]; w.v[i] -= lr * gv[i]; }
      w.c -= lr * gc;
    }
    return (C.nn = out);
  };
  /* 多步预测：真摆和学来的线性特征模型 Δω = k·θ 各走 n 步 */
  const roll = (f, n) => { let th = .2, w = 0; const out = [th]; for (let i = 0; i < n; i++) { const w2 = w + f(th); th += .1 * w; w = w2; out.push(th); } return out; };
  /* 一维贝叶斯线性回归：先验 b ~ N(0, 1)，噪声标准差 0.2 */
  const SN = .2;
  const post = n => { const d = range(n, k => { const u = noise(3 * k + 1); return [u, BT * u + SN * noise(3 * k + 2)]; }); const prec = 1 + d.reduce((s, q) => s + q[0] * q[0], 0) / SN ** 2; return { d, v: 1 / prec, m: d.reduce((s, q) => s + q[0] * q[1], 0) / SN ** 2 / prec }; };
  /* 高斯过程（平方指数核，信号方差 1） */
  const ker = (a, b, l) => Math.exp(-((a - b) ** 2) / (2 * l * l));
  const gp = (d, l, sn) => {
    const K = d.map((p, i) => d.map((q, j) => ker(p[0], q[0], l) + (i === j ? sn * sn : 0))), Ki = LA.inv(K);
    const al = Ki.map(r => r.reduce((s, v, j) => s + v * d[j][1], 0));
    return x => { const k = d.map(p => ker(x, p[0], l)), m = k.reduce((s, v, i) => s + v * al[i], 0), q = Ki.map(r => r.reduce((s, v, j) => s + v * k[j], 0)); return [m, Math.max(0, 1 - k.reduce((s, v, i) => s + v * q[i], 0))]; };
  };
  const GD = [[-2, -.9], [-1.2, -.95], [-.3, -.3], [1, .85], [1.4, .98]];
  const band = (p, f, x0, x1) => {
    const up = range(81, i => { const x = x0 + (x1 - x0) * i / 80, [m, v] = f(x); return [x, m + 2 * Math.sqrt(v)]; });
    const lo = range(81, i => { const x = x1 - (x1 - x0) * i / 80, [m, v] = f(x); return [x, m - 2 * Math.sqrt(v)]; });
    p.clip(() => { p.poly(up.concat(lo), { fill: 'purple', fa: .2, c: null }); p.path(range(81, i => { const x = x0 + (x1 - x0) * i / 80; return [x, f(x)[0]]; }), { c: 'purple', w: 3 }); });
  };
  const frame = (g, o) => { const p = g.panel(.02, o.v0 || .03, .98, o.v1 || .97, { title: o.title, x: o.x, y: o.y, pad: { l: 34, r: 10, t: 28, b: 16 } }); p.axes({ xt: o.xt, yt: o.yt }); return p; };

  RCI.chapter(11, {
    title: '从数据学模型', en: 'Learning Models from Data',
    intro: {
      need: '矩阵乘法、第 8 章的预测模型。概率只需要"均值"和"方差"，第一次用到时当场讲。',
      goals: ['用最小二乘从数据里估计模型参数', '说清数据要"够丰富"才能辨识', '比较线性特征和神经网络的外推', '手算一维的贝叶斯更新', '说出高斯过程在没数据处给出什么']
    },
    steps: [
      {
        sec: 'A 最小二乘', title: '拿起一个不知多重的杯子',
        q: '端起东西以后小车质量变了，模型里的系数怎么知道？',
        why: ['学完这一章，机器人多会一件事：从自己的运动记录里学出模型，并且知道哪里还没把握。', 'MPC 靠模型预测，模型错了预测就错。', '日常：拎一桶不知道多重的水｜工业现场：机械臂上电后常先做参数辨识'],
        g: { q: '每个周期记下推力 u 和速度增量 Δv（带噪声）。数据点越来越多，估出的系数会怎样？', o: ['越来越偏离真实值', '越来越靠近真实值', '和数据多少毫无关系'], a: 1, why: '噪声正负相抵，平均下来剩下真实关系。' },
        body: R`小车 \(v_{k+1}=v_k+b\,u_k\)，\(b=T/m\)，单位 (m/s)/N。\(T=0.2\) s、质量 1 kg 时 \(b=0.2\)。控制器不知道 \(b\)，但能记下每一步的 \(u\) 和 \(\Delta v=v_{k+1}-v_k\)。这就是<b>系统辨识</b>（system identification）：用输入输出数据定模型。画面里过原点的直线斜率就是估计值。`,
        bodyS: '推一下，看快了多少。记很多次，画在纸上，点大致排成一条线，线的斜度就说明车有多重。<br>拖数据个数。',
        one: '模型参数可以从输入输出数据里估出来。', next: '"最合适的直线"到底怎么算？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '数据个数', min: 2, max: 60, step: 2, val: 4 }],
        draw(g, s) {
          const d = data(s.locked ? 4 : s.n), p = frame(g, { title: '每个点：一次推力和速度变化', x: [-1.15, 1.15], y: [-.34, .34], xt: [-1, -.5, .5, 1], yt: [-.2, .2] });
          d.forEach(q => p.dot(q[0], q[1], { r: 5, c: 'blue' }));
          if (s.locked) { p.text(0, .28, '点再多下去会怎样？', { bold: 1, c: 'gold' }); return; }
          p.line(-1.1, -1.1 * fit(d), 1.1, 1.1 * fit(d), { c: 'orange', w: 3 });
        },
        info: s => `${s.n} 个点：估计 b = <b>${fmt(fit(data(s.n)), 3)}</b>（真值 0.2）`
      },
      {
        sec: 'A 最小二乘', title: '让误差平方和最小',
        q: '点不在一条线上，选哪条线算最好？',
        why: ['最小二乘是几乎所有模型学习的起点。', '有现成公式，三个点就能手算。', '日常：用几次的油耗估平均油耗｜工业现场：机器人动力学参数辨识用的就是它'],
        body: R`每个点的<b>残差</b>（residual）是实测减预测：\(e_k=y_k-b\,u_k\)。<b>最小二乘</b>（least squares）选让 \(S(b)=\sum e_k^2\) 最小的 \(b\)。\(S\) 是 \(b\) 的二次函数，求导为零：\[\hat b=\frac{\sum u_ky_k}{\sum u_k^2}\]多个参数时写成 \(y=\Phi\theta\)，解是 \(\hat\theta=(\Phi^\top\Phi)^{-1}\Phi^\top y\)。帽子 \(\hat{\ }\) 表示估计值。`,
        bodyS: '每个点到线的竖直距离算一个"错"，错的平方加起来。转动直线，找总和最小的那个角度。<br>拖斜率试试。',
        one: '最小二乘：残差平方和最小，有闭式解。', next: '两个系数一起估时，什么数据都行吗？',
        ex: { q: R`数据 \((u,y)=(1,0.3),(2,0.3),(-1,-0.2)\)。估计 \(b\)。`, s: [R`\(\sum uy=0.3+0.6+0.2=1.1\)`, R`\(\sum u^2=1+4+1=6\)`], a: R`\(\hat b=11/60\approx0.183\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'b', label: '直线斜率 \\(b\\)', min: 0, max: .4, step: .01, val: .05 }],
        draw(g, s) {
          const d = data(10), S = b => d.reduce((a, q) => a + (q[1] - b * q[0]) ** 2, 0);
          const p = frame(g, { title: '竖线：每个点的残差', v0: .02, v1: .58, x: [-1.15, 1.15], y: [-.34, .34], xt: [-1, 1], yt: [-.2, .2] });
          d.forEach(q => { p.line(q[0], q[1], q[0], s.b * q[0], { c: 'red', w: 2 }); p.dot(q[0], q[1], { r: 5, c: 'blue' }); });
          p.line(-1.1, -1.1 * s.b, 1.1, 1.1 * s.b, { c: 'orange', w: 3 });
          const m = frame(g, { title: '平方和 S(b)', v0: .6, v1: .98, x: [0, .41], y: [-.04, S(0) * 1.15], xt: [.1, .2, .3], yt: [.04, .08] });
          m.clip(() => m.plot(S, 0, .4, { c: 'blue', w: 3 })); m.dot(s.b, S(s.b), { r: 8, c: 'gold' });
        },
        info: s => { const d = data(10), S = d.reduce((a, q) => a + (q[1] - s.b * q[0]) ** 2, 0); return `S = <b>${fmt(S, 3)}</b>；最小二乘解 b = ${fmt(fit(d), 3)}`; }
      },
      {
        sec: 'A 最小二乘', title: '什么样的数据够用',
        q: '一边用反馈控制一边记数据，能把模型学准吗？',
        why: ['数据是从什么样的运行里来的，值得留意。', '这里要看的叫激励条件。', '日常：只在平路开车学不会爬坡｜工业现场：参数辨识前要先设计试验'],
        g: { q: '模型 v⁺ = a·v + b·u。数据全部来自反馈 u = −2v 的运行。能同时估出 a 和 b 吗？', o: ['不能，许多组合同样吻合', '能，噪声会帮忙区分', '能，只要数据点足够多'], a: 0, why: 'u 永远是 v 的固定倍数，只能定出 a − 2b 这一个组合。控制得越好，数据往往越单调，所以辨识时常故意加探测信号。' },
        body: R`两个参数时要解 \((\Phi^\top\Phi)\theta=\Phi^\top y\)，\(\Phi\) 的两列是 \(v\) 和 \(u\)。若 \(u=-2v\)，两列成比例，\(\Phi^\top\Phi\) <b>不可逆</b>：只能定出 \(a-2b\)。数据能把参数区分开，叫<b>持续激励</b>（persistent excitation）。画面是误差平方和在 \((a,b)\) 平面上的高低，颜色越浓误差越小。`,
        bodyS: '如果你每次踩油门的力度都严格跟着车速走，就分不清车速变化是惯性造成的还是油门造成的。偶尔乱踩几下，才分得开。<br>切换两种数据来源。',
        one: '输入要有独立的变化，参数才能辨识。', next: '单摆的关系是弯的，直线拟合还行吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '输入从哪来', opts: [['fb', '反馈 u = −2v'], ['rand', '随机']], val: 'fb' }],
        draw(g, s) {
          if (s.locked) { const p = frame(g, { title: '记录到的 (v, u)', x: [-1.2, 1.2], y: [-2.4, 2.4], xt: [-1, 1], yt: [-2, 2] }); data2(true).forEach(q => p.dot(q[0], q[1], { r: 5, c: 'blue' })); p.text(.45, 1.8, '能定出几个数？', { bold: 1, c: 'gold' }); return; }
          const d = data2(s.m === 'fb');
          const p = frame(g, { title: '误差平方和（颜色越浓越小）', x: [.3, 1.7], y: [-.3, .7], xt: [.5, 1, 1.5], yt: [.2, .6] });
          p.clip(() => range(35, i => i).forEach(i => range(25, j => j).forEach(j => { const a = .3 + (i + .5) * .04, b = -.3 + (j + .5) * .04; p.rect(a - .02, b - .02, .039, .039, { fill: 'blue', fa: clamp(1 / (1 + 4 * sse2(d, a, b)), .04, .95), c: null }); })));
          p.dot(1, BT, { r: 8, c: 'gold' }); p.text(1, BT, '真值', { c: 'gold', bold: 1, dy: -16 });
        },
        info: s => { const d = data2(s.m === 'fb'), a = sse2(d, 1, .2), b = sse2(d, 1.4, .4); return `参数 (1, 0.2) 的平方和 ${fmt(a, 3)}；(1.4, 0.4) 的平方和 <b>${fmt(b, 3)}</b>${s.m === 'fb' ? '：分不出来' : '：明显更差'}`; }
      },
      {
        sec: 'B 网络', title: '选对形状，事半功倍',
        q: '单摆的重力项是正弦形，用什么去拟合？',
        why: ['线性回归可以拟合弯曲关系，只要特征选对。', '特征怎么选很关键。', '日常：画曲线前，先想想它大概是什么形状｜工业现场：机器人动力学按物理结构写成参数线性形式'],
        g: { q: '数据只在 |θ| < 1.5。分别用特征 θ 和 sin θ 拟合，到 θ = 3 处谁更准？', o: ['用 θ 本身的那个更接近', '两个在数据外一样准确', '用 sin θ 的那个更接近'], a: 2, why: '真实关系就是正弦形，特征对了，数据外的形状也对。' },
        body: R`单摆每 0.1 秒角速度增量 \(\Delta\omega=0.981\sin\theta\)（力矩为 0）。"线性回归"指对<b>参数</b>线性：\(\Delta\omega=\theta_1\phi(x)\)，\(\phi\) 叫<b>特征</b>（feature），可以是任意函数。画面的数据只在 \(\pm1.5\) 弧度内。在数据范围之外做预测叫<b>外推</b>（extrapolation）。`,
        bodyS: '同样一把点，你拿直尺去连还是拿对的曲线板去连，点与点之间差不多，点外面就天差地别。<br>切换特征。',
        one: '参数线性的回归可以拟合非线性；特征决定外推好坏。', next: '不知道该选什么特征时怎么办？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'f', label: '特征', opts: [['lin', 'θ'], ['sin', 'sin θ']], val: 'lin' }],
        draw(g, s) {
          const p = frame(g, { title: 'Δω 随 θ 的变化', x: [-3.3, 3.3], y: [-2.2, 2.2], xt: [-3, -1.5, 1.5, 3], yt: [-1, 1] });
          p.rect(-1.5, -2.2, 3, 4.4, { fill: 'green', fa: .1, c: null });
          pdata.forEach(q => p.dot(q[0], q[1], { r: 4, c: 'blue' }));
          if (s.locked) { p.text(2.4, 1.6, '这里呢？', { bold: 1, c: 'gold' }); return; }
          const k = s.f === 'lin' ? lin1() : sin1(), f = x => k * (s.f === 'lin' ? x : Math.sin(x));
          p.clip(() => { p.plot(truth, -3.2, 3.2, { c: 'mut', w: 2, dash: true }); p.plot(f, -3.2, 3.2, { c: 'orange', w: 3 }); });
        },
        info: s => { const k = s.f === 'lin' ? lin1() : sin1(), f = s.f === 'lin' ? k * 3 : k * Math.sin(3); return `θ = 3 处：预测 ${fmt(f)}，真值 ${fmt(truth(3))}，误差 <b>${fmt(Math.abs(f - truth(3)))}</b>`; }
      },
      {
        sec: 'B 网络', title: '让网络自己找形状',
        q: '神经网络不需要手选特征，代价是什么？',
        why: ['机器人上有摩擦、接触等写不出公式的力。', '网络能拟合很复杂的形状，代价要看清。', '日常：学生遇到没练过的题型｜工业现场：学习到的动力学上机前要检验'],
        g: { q: '网络在 |θ| < 1.5 的数据上训练到误差很小。在 θ = 3 处的预测会怎样？', o: ['和数据范围内一样准', '可能差得很远，没有保证', '一定返回零，表示不知道'], a: 1, why: '损失函数只惩罚有数据处的错，数据外的值由网络结构随意决定。' },
        body: R`一层<b>神经网络</b>\[\hat y=c+\sum_{i=1}^{8}v_i\tanh(a_ix+b_i)\]里面的 \(a_i,b_i\) 也要学，对参数不再是线性的，没有闭式解，只能用<b>梯度下降</b>：沿误差减小的方向反复小步调整。画面在你浏览器里训练 8 个单元。`,
        bodyS: '八条弯曲的小曲线叠在一起，一点点调，直到穿过数据点。没有点的地方，它爱怎么弯怎么弯。<br>拖训练轮数。',
        one: '网络能拟合复杂关系，数据之外不可信。', next: '一步预测准了，连续预测很多步呢？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'i', label: '训练阶段', min: 0, max: 4, step: 1, val: 1 }],
        draw(g, s) {
          const r = train()[s.locked ? 4 : s.i], p = frame(g, { title: '网络的预测', x: [-3.3, 3.3], y: [-2.2, 2.2], xt: [-3, -1.5, 1.5, 3], yt: [-1, 1] });
          p.rect(-1.5, -2.2, 3, 4.4, { fill: 'green', fa: .1, c: null });
          pdata.forEach(q => p.dot(q[0], q[1], { r: 4, c: 'blue' }));
          p.clip(() => p.plot(x => net(r.w, x), s.locked ? -1.5 : -3.2, s.locked ? 1.5 : 3.2, { c: 'orange', w: 3 }));
          if (s.locked) p.text(2.4, 1.6, '这里呢？', { bold: 1, c: 'gold' }); else p.clip(() => p.plot(truth, -3.2, 3.2, { c: 'mut', w: 2, dash: true }));
        },
        info: s => { const r = train()[s.i]; return `训练 ${SNAP[s.i]} 轮：数据上均方误差 ${fmt(r.mse, 4)}，θ = 3 处误差 <b>${fmt(Math.abs(net(r.w, 3) - truth(3)))}</b>`; }
      },
      {
        sec: 'B 网络', title: '连续预测很多步',
        q: '单步误差很小的模型，连续预测几十步还准吗？',
        why: ['MPC 和强化学习都要用模型连续推好多步。', '每一步的输出是下一步的输入。', '日常：传话游戏，一个接一个地传｜工业现场：模型常要连续推很多步来用'],
        g: { q: '用直线特征学到的单摆模型，单步误差很小。连续预测 1.4 秒（14 步），误差会怎样？', o: ['保持在单步误差的水平', '前面大，后面自动抵消', '逐步累积，越来越大'], a: 2, why: '不稳定系统里偏差被放大；每步还添新的偏差。' },
        body: R`从 \(\theta=0.2\) 放手，用学到的 \(\Delta\omega=k\,\theta\) 连续推：上一步的预测当这一步的输入。这叫<b>开环推演</b>（rollout）。单摆在竖直附近不稳定，偏差会按指数放大。所以规划时域不能远超模型可信的长度；滚动时域每步用实测状态重置，正好限制了累积。`,
        bodyS: '第一步差一丝，第二步在错的位置上再差一丝。走得越远错得越多。<br>拖预测步数。',
        one: '模型误差随推演步数累积。', next: '能不能让模型自己说出"这里我不确定"？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '预测步数', min: 2, max: 14, step: 2, val: 6 }],
        draw(g, s) {
          const n = s.locked ? 14 : s.n, tr = roll(truth, n), k = lin1(), md = roll(th => k * th, n);
          const top = Math.max(.6, ...tr, ...(s.locked ? [] : md)) * 1.15;
          const p = frame(g, { title: '摆角：灰＝真实，橙＝模型', x: [0, 1.45], y: [-top * .07, top], xt: [.5, 1], yt: top > 3 ? [1, 2, 3, 4] : [.2, .4, .6] });
          p.clip(() => { p.path(tr.map((v, i) => [i * .1, v]), { c: 'mut', w: 4 }); if (!s.locked) p.path(md.map((v, i) => [i * .1, v]), { c: 'orange', w: 3 }); });
          if (s.locked) p.text(.6, top * .8, '模型曲线会跟到哪？', { bold: 1, c: 'gold' });
        },
        info: s => { const k = lin1(), a = roll(truth, s.n)[s.n], b = roll(th => k * th, s.n)[s.n]; return `${s.n} 步后：真实 ${fmt(a)}，模型 ${fmt(b)}，差 <b>${fmt(Math.abs(a - b))}</b>`; }
      },
      {
        sec: 'C 贝叶斯', title: '不只给一个数，还给把握',
        q: '只有两三个数据点时，估出的 b 有多可信？',
        why: ['控制器需要知道模型有多不确定，才能留余量。', '贝叶斯方法给出的是一个分布。', '日常：试吃一口只敢说"大概是甜的"｜工业现场：不确定性大时放慢动作'],
        g: { q: '贝叶斯线性回归里，数据越来越多，b 的后验方差会怎样？', o: ['不断变小，把握更足', '保持先验的值不变', '忽大忽小，看噪声'], a: 0, why: '每个数据点都让精度（方差的倒数）增加 u²/σ²。' },
        body: R`先有一个猜测（<b>先验</b>）：\(b\sim\mathcal N(0,1)\)，即均值 0、方差 1 的高斯分布。<b>方差</b>表示分布有多宽。看到数据 \(y_k=b\,u_k+\epsilon\)（噪声标准差 \(\sigma=0.2\)）后得到<b>后验</b>，仍是高斯：\[\frac1{s^2}=\frac11+\frac{\sum u_k^2}{\sigma^2},\qquad \mu=s^2\,\frac{\sum u_ky_k}{\sigma^2}\]一句话：精度相加。这就是<b>贝叶斯线性回归</b>。<br>图里纵轴是<b>概率密度</b>：曲线下的面积才是概率，所以高度可以超过 1。`,
        bodyS: '一开始对车重毫无头绪，猜测的钟形曲线又宽又矮。每多一条记录，钟就变窄变高一点。<br>拖数据个数。',
        one: '后验精度 = 先验精度 + 数据带来的精度。', next: '参数不确定，预测值有多不确定？',
        ex: { q: R`先验 \(\mathcal N(0,1)\)，\(\sigma=1\)，一个数据 \(u=2,y=1\)。求后验。`, s: [R`\(1/s^2=1+4=5\)`, R`\(\mu=\tfrac15\times2\)`], a: R`\(\mathcal N(0.4,\ 0.2)\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '数据个数', min: 0, max: 20, step: 1, val: 2 }],
        draw(g, s) {
          const n = s.locked ? 0 : s.n, q = post(n), pdf = x => Math.exp(-((x - q.m) ** 2) / (2 * q.v)) / Math.sqrt(2 * Math.PI * q.v);
          const top = Math.max(1, pdf(q.m)) * 1.15;
          const p = frame(g, { title: '对 b 的看法', x: [-1.5, 1.5], y: [-top * .07, top], xt: [-1, -.5, .5, 1], yt: top > 4 ? [2, 4, 6] : [.5, 1] });
          p.clip(() => p.path(range(301, i => { const x = -1.5 + i * .01; return [x, pdf(x)]; }), { c: 'purple', w: 3 }));
          p.line(BT, 0, BT, top, { c: 'gold', dash: true });
          if (s.locked) p.text(.8, top * .8, '来了数据以后？', { bold: 1, c: 'gold' });
        },
        info: s => { const q = post(s.n); return `均值 ${sign(q.m)}，标准差 <b>${fmt(Math.sqrt(q.v), 3)}</b>（黄线：真值 0.2）`; }
      },
      {
        sec: 'C 贝叶斯', title: '预测的把握有多大',
        q: '对一个新的推力 u，预测值的不确定范围是多少？',
        why: ['这条不确定带可以直接拿去收紧约束。', '这条带子的形状值得看清。', '日常：估计一脚油门能让车快多少｜工业现场：安全控制器只在带子窄的区域大胆动作'],
        g: { q: '模型 y = b·u，b 有后验方差 s²。预测的不确定度（两倍标准差）随 |u| 怎样变化？', o: ['和 u 无关，处处一样', '随 |u| 增大而变窄', '随 |u| 增大而变宽'], a: 2, why: '预测值 b·u 的标准差是 s·|u|。' },
        body: R`新输入 \(u_*\) 处的预测：均值 \(\mu u_*\)，参数带来的方差 \(s^2u_*^2\)。实际观测还要加噪声 \(\sigma^2\)。\[y_*\sim\mathcal N\big(\mu u_*,\ s^2u_*^2+\sigma^2\big)\]画面紫带是参数不确定性的 \(\pm2\) 倍标准差（约 95%）。`,
        bodyS: '斜率没定准时，离原点越远，两条可能的直线分得越开。<br>拖数据个数看带子收窄。',
        one: '预测方差 = 参数不确定（随输入变化）+ 噪声。', next: '连函数的形状都不想预先假设呢？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '数据个数', min: 1, max: 20, step: 1, val: 2 }],
        draw(g, s) {
          const q = post(s.locked ? 2 : s.n), p = frame(g, { title: '预测与不确定带', x: [-2.2, 2.2], y: [-1.3, 1.3], xt: [-2, -1, 1, 2], yt: [-1, 1] });
          q.d.forEach(z => p.dot(z[0], z[1], { r: 4, c: 'blue' }));
          p.line(-2.2, -2.2 * q.m, 2.2, 2.2 * q.m, { c: 'purple', w: 3 });
          if (s.locked) { p.text(1.2, 1.05, '带子是什么形状？', { bold: 1, c: 'gold' }); return; }
          const sd = Math.sqrt(q.v);
          p.clip(() => p.poly([[-2.2, -2.2 * q.m - 4.4 * sd], [0, 0], [2.2, 2.2 * q.m - 4.4 * sd], [2.2, 2.2 * q.m + 4.4 * sd], [0, 0], [-2.2, -2.2 * q.m + 4.4 * sd]], { fill: 'purple', fa: .2, c: null }));
        },
        info: s => `u = 2 处的带宽（±2 标准差）<b>±${fmt(4 * Math.sqrt(post(s.n).v))}</b>`
      },
      {
        sec: 'D 高斯过程', title: '只见过一个点',
        q: '只有一个数据点时，别处的函数值能说什么？',
        why: ['高斯过程不预设函数形状，只假设"近处的值相近"。', '一个点的情形可以手算。', '日常：用邻居家的房价估自家的｜工业现场：高斯过程常用来学残差动力学'],
        g: { q: '高斯过程在 x = 0 有一个观测。离它很远处的预测方差会是多少？', o: ['缩到接近零，非常肯定', '和观测点处一样小', '回到先验方差，即不知道'], a: 2, why: '远处和观测几乎不相关，数据没提供任何信息。' },
        body: R`<b>高斯过程</b>（Gaussian process, GP）：任意几个位置上的函数值服从联合高斯分布，相关程度由<b>核函数</b>给出：\[k(x,x')=\exp\!\Big(-\frac{(x-x')^2}{2\ell^2}\Big)\]\(\ell\) 是<b>长度尺度</b>：多远算"近"。一个观测 \((x_1,y_1)\)、噪声方差 \(\sigma^2\) 时\[\mu(x)=\frac{k(x,x_1)}{1+\sigma^2}y_1,\qquad v(x)=1-\frac{k(x,x_1)^2}{1+\sigma^2}\]画面取 \(x_1=0\)、\(y_1=1\)、\(\sigma^2=0.01\)、\(\ell=1\)。`,
        bodyS: '钉一颗钉子在那里，附近的绳子被它固定住，越远越松，最远处跟没钉一样。<br>拖查询位置。',
        one: '有数据处确定，远处退回先验。', next: '多个数据点呢？"多近算近"又怎么定？',
        ex: { q: R`\(y_1=2\)，\(\sigma^2=1\)，查询点与 \(x_1\) 重合。求均值和方差。`, s: [R`\(k=1\)`, R`\(\mu=2/2,\ v=1-1/2\)`], a: R`\(\mu=1,\ v=0.5\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'x', label: '查询位置 \\(x\\)', min: -4, max: 4, step: .2, val: 0 }],
        draw(g, s) {
          const f = gp([[0, 1]], 1, .1), p = frame(g, { title: '紫线均值，紫带 ±2 标准差', x: [-4.2, 4.2], y: [-2.4, 2.6], xt: [-3, -1, 1, 3], yt: [-2, 1, 2] });
          if (!s.locked) band(p, f, -4.2, 4.2);
          p.dot(0, 1, { r: 8, c: 'blue' });
          if (s.locked) { p.text(2.5, 1.8, '远处的把握？', { bold: 1, c: 'gold' }); return; }
          const [m] = f(s.x); p.line(s.x, -2.4, s.x, 2.6, { c: 'gold', dash: true }); p.dot(s.x, m, { r: 7, c: 'gold' });
        },
        info: s => { const [m, v] = gp([[0, 1]], 1, .1)(s.x); return `均值 ${fmt(m)}，方差 <b>${fmt(v)}</b>`; }
      },
      {
        sec: 'D 高斯过程', title: '多远算近',
        q: '长度尺度 ℓ 取得很小，曲线会变成什么样？',
        why: ['核函数和长度尺度决定模型的性格。', '实际中常用数据的似然来自动挑。', '日常：有人一点经验就推广到一切，有人只认见过的｜工业现场：超参数选错，不确定带会误导控制器'],
        g: { q: '把长度尺度 ℓ 从 1 缩小到 0.2。两个数据点之间的不确定带会怎样？', o: ['缩下去，几乎为零', '鼓起来，变得很宽', '完全不变，只看噪声'], a: 1, why: '"近"的范围变小，数据之间的地方和谁都不相关。' },
        body: R`多个数据点时\[\mu(x)=k_*^\top(K+\sigma^2I)^{-1}y,\quad v(x)=1-k_*^\top(K+\sigma^2I)^{-1}k_*\]\(K\) 是数据点两两之间的核值矩阵，\(k_*\) 是查询点与各数据点的核值。要解 \(n\times n\) 的方程，数据多时很贵，工程上常只挑一部分代表点。`,
        bodyS: 'ℓ 大：几个点就能画出平滑的大趋势。ℓ 小：只相信钉子附近，钉子之间鼓成大包。<br>拖 ℓ。',
        one: '长度尺度决定数据能影响多远。', next: '下一章：把学到的模型和它的不确定性接进控制器。',
        hard: R`超参数 \(\ell,\sigma\) 常通过最大化边缘似然 \(\log p(y)=-\tfrac12y^\top K_y^{-1}y-\tfrac12\log\det K_y+c\) 来选。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'l', label: '长度尺度 \\(\\ell\\)', min: .2, max: 2, step: .2, val: 1 }],
        draw(g, s) {
          const l = s.locked ? 1 : Math.round(s.l * 10) / 10, p = frame(g, { title: '五个数据点', x: [-3.2, 3.2], y: [-2.6, 2.6], xt: [-2, -1, 1, 2], yt: [-2, -1, 1, 2] });
          band(p, gp(GD, l, .1), -3.2, 3.2);
          GD.forEach(z => p.dot(z[0], z[1], { r: 6, c: 'blue' }));
          if (s.locked) p.text(1.6, -1.9, 'ℓ 缩到 0.2 呢？', { bold: 1, c: 'gold' });
        },
        info: s => `两点之间 x = 0.35 处的标准差 <b>${fmt(Math.sqrt(gp(GD, Math.round(s.l * 10) / 10, .1)(.35)[1]))}</b>`
      }
    ],
    quiz: [
      { q: '最小二乘选择参数的准则是什么？', o: ['最大的那个残差等于零', '参数本身的大小取最小', '残差的平方和取到最小', '残差之和恰好等于零'], a: 2, e: '平方和是参数的二次函数，有闭式解。' },
      { q: '闭环数据里输入始终是状态的固定倍数，后果是？', o: ['估计方差自动变为零', '噪声的影响完全消失', '最小二乘变成非凸问题', '参数不能唯一确定'], a: 3, e: '回归矩阵的列线性相关。' },
      { q: '下面哪个模型对参数是线性的？', o: ['y = tanh(a·x + b)', 'y = a·sin x + b·x²', 'y = x / (a + x)', 'y = exp(a·x)'], a: 1, e: '特征可以非线性，参数要线性出现。' },
      { q: '神经网络动力学模型在训练数据范围之外？', o: ['方差必定为零', '自动退回线性模型', '预测没有任何保证', '误差有固定的上界'], a: 2, e: '训练只约束了有数据的区域。' },
      { q: '高斯过程在离所有数据很远处给出什么？', o: ['回到先验的均值和方差', '方差为零的确定预测', '最近数据点的观测值', '所有观测值的最大值'], a: 0, e: '相关性趋于零，数据不起作用。' },
      { q: '贝叶斯线性回归比最小二乘多给出了什么？', o: ['更小的训练误差', '参数的不确定程度', '不需要任何数据', '非线性的特征函数'], a: 1, e: '后验分布的方差。' }
    ],
    drills: [
      { en: R`Data for \(y=\theta u\): \((1,2),(2,3),(3,7)\). Compute the least-squares estimate.`, q: R`\(y=\theta u\) 的数据 \((1,2),(2,3),(3,7)\)。求最小二乘估计。`, s: [R`\(\sum uy=2+6+21=29\)`, R`\(\sum u^2=14\)`], a: R`\(\hat\theta=29/14\approx2.07\)` },
      { en: R`Prior \(b\sim\mathcal N(0,4)\), measurement \(y=bu+\epsilon\) with \(\epsilon\sim\mathcal N(0,1)\), observed \(u=1,\ y=2\). Give the posterior mean and variance.`, q: R`先验 \(b\sim\mathcal N(0,4)\)，\(y=bu+\epsilon\)，\(\epsilon\sim\mathcal N(0,1)\)，观测 \(u=1,y=2\)。求后验均值和方差。`, s: [R`精度 \(=1/4+1=5/4\)`, R`\(\mu=\tfrac45\times2\)`], a: R`\(\mu=1.6,\ s^2=0.8\)` },
      { en: R`GP with \(k(x,x)=1\), noise variance \(0.25\), one observation \(y_1=1\) at \(x_1\). At a test point with \(k(x,x_1)=0.5\), give mean and variance.`, q: R`高斯过程 \(k(x,x)=1\)，噪声方差 0.25，在 \(x_1\) 处观测 \(y_1=1\)。某点 \(k(x,x_1)=0.5\)，求均值和方差。`, s: [R`\(\mu=0.5/1.25\)`, R`\(v=1-0.25/1.25\)`], a: R`\(\mu=0.4,\ v=0.8\)` },
      { en: R`A one-step model has error \(e_{k+1}=1.2e_k+0.01\), \(e_0=0\). What is \(e_3\)?`, q: R`模型推演误差 \(e_{k+1}=1.2e_k+0.01\)，\(e_0=0\)。\(e_3\) 是多少？`, s: [R`\(e_1=0.01,\ e_2=0.022\)`], a: R`\(e_3=0.0364\)` }
    ],
    summary: [
      { t: '最小二乘', d: '残差平方和最小', f: R`\hat\theta=(\Phi^\top\Phi)^{-1}\Phi^\top y` },
      { t: '激励', d: '数据要能区分参数', f: R`\Phi^\top\Phi\ \text{可逆}` },
      { t: '网络', d: '拟合强，外推无保证', f: R`\hat y=c+\sum v_i\tanh(a_ix+b_i)` },
      { t: '贝叶斯回归', d: '精度相加', f: R`s^{-2}=s_0^{-2}+\sum u^2/\sigma^2` },
      { t: '高斯过程', d: '远处退回先验', f: R`v=1-k_*^\top K_y^{-1}k_*` }
    ],
    read: [
      { b: 'ljung', s: '讲最小二乘与激励条件的部分', t: '看系统辨识的标准做法' },
      { b: 'bertsekasrl', s: '讲用网络做参数近似的部分', t: '看网络近似在控制里的用法' }
    ]
  });
})();
