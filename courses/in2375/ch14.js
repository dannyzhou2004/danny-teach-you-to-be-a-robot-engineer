/* IN2375 第 14 章：轨迹预测与综合。链条：过去猜未来 → 匀速基线 → 社会力 → 网络看邻居 → 平均路撞墙 → 多条预测 → ADE → FDE → k 取最好 → 整条流水线 → 延迟补偿 */
(function () {
  const { fmt, range } = LA, L = LIB_in2375;
  const F = { x: [0, 16], y: [0, 12] };
  const d2 = (v, n = 2) => L.neg(fmt(v, n));

  /* 两人对向走：驱动力 + 指数排斥力（简化版社会力），单位 m、s */
  const sim = A => { const dt = .05, p = [[0, .05], [8, -.05]], v = [[1.3, 0], [-1.3, 0]], tr = [[], []]; let min = 1e9;
    for (let k = 0; k < 120; k++) { const acc = [0, 1].map(i => { const goal = i ? -1.3 : 1.3, dx = p[i][0] - p[1 - i][0], dy = p[i][1] - p[1 - i][1], d = Math.hypot(dx, dy), f = A * Math.exp(-d / .5) / (d || 1); return [(goal - v[i][0]) / .5 + f * dx, (0 - v[i][1]) / .5 + f * dy]; });
      [0, 1].forEach(i => { v[i] = [v[i][0] + acc[i][0] * dt, v[i][1] + acc[i][1] * dt]; p[i] = [p[i][0] + v[i][0] * dt, p[i][1] + v[i][1] * dt]; tr[i].push(p[i].slice()); });
      min = Math.min(min, Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1])); }
    return { tr, min }; };

  /* 嵌套：条数多的集合包含条数少的 */
  const ENDS = { 1: [0], 3: [-3, 0, 3], 5: [-4, -3, 0, 2, 3] };
  const GT = [[1, 0], [2, 0], [3, 1], [4, 2]];
  const CAND = [[[1, 0], [2, 0], [3, 0], [4, 0]], [[1, -1], [2, -2], [3, -3], [4, -4]], [[1, 0], [2, 1], [3, 2], [4, 3]], [[1, 0], [2, 0], [3, 1], [4, 2.5]]];
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ade = P => P.reduce((s, p, i) => s + dist(p, GT[i]), 0) / P.length, fde = P => dist(P[P.length - 1], GT[GT.length - 1]);

  RCI.chapter(14, {
    title: '轨迹预测与综合', en: 'Trajectory Prediction and Wrap-up',
    intro: {
      need: '第 9–13 章的跟踪和三维位置。学完本章，机器人能估计走动的手和人下一步到哪儿，把前面各章接成"看见—盯住—伸手"的一整条线。',
      goals: ['说清轨迹预测的输入输出', '用匀速基线做预测', '说明为什么要预测多条', '手算 ADE、FDE 和 k 取最好', '把全课的模块接成流水线并补偿延迟']
    },
    steps: [
      {
        sec: 'A 任务', title: '从过去猜未来',
        why: ['机器人动作要花时间。', '只知道现在的位置，手到的时候东西可能已经挪走。', '日常：过马路先看车下一秒在哪｜工业现场：机械臂抓传送带上的件要提前量'],
        q: '轨迹预测要输入什么、输出什么？',
        body: '<b>轨迹预测</b>：输入目标过去若干步的位置（来自跟踪器），输出未来若干步的位置。画面是一个人过去 4 步，拖要预测的步数。',
        bodyS: '看了朋友走的前几步，猜他接下来几步踩在哪。',
        ex: { q: '每步 0.4 秒，预测 12 步。看多远的未来？', s: ['\\(12\\times0.4\\)'], a: '4.8 秒' },
        one: '过去的位置进，未来的位置出。', next: '最简单的猜法是什么？',
        scene: '2d', view: F,
        knobs: [{ k: 'n', label: '预测步数', min: 1, max: 6, step: 1, val: 3 }],
        draw(g, s) {
          range(4, i => { g.dot(1.5 + i * 1.4, 4 + i * .4, { r: 7, c: 'blue' }); if (i) g.line(1.5 + (i - 1) * 1.4, 4 + (i - 1) * .4, 1.5 + i * 1.4, 4 + i * .4, { c: 'blue', w: 2 }); });
          range(+s.n, i => g.circle(7.1 + i * 1.4, 5.6 + i * .4, .25 + i * .08, { c: 'gold', w: 2 }));
          g.text(3.6, 8, '过去（已知）', { c: 'blue', bold: 1 }); g.text(11, 9.6, '未来（要预测）', { c: 'gold', bold: 1 });
        },
        info: s => `要输出 <b>${s.n}</b> 个未来位置`
      },
      {
        sec: 'A 任务', title: '匀速基线很难打败',
        why: ['短时间里人多半保持原来的速度和方向。', '任何复杂方法都该先和它比。', '日常：估到达时间按当前车速算｜工业现场：传送带按恒速外推'],
        q: '什么都不学能猜多准？',
        body: '<b>匀速模型</b>：\\[\\hat p_{t+k}=p_t+k\\,(p_t-p_{t-1})\\]Schöller 等人 2019 年的论文发现，这样一个模型在行人数据上能胜过当时不少神经网络。画面里真实的人中途开始转弯，拖转弯程度。',
        bodyS: '他刚才怎么走，接下来就当他还这么走。走直线时很准，一拐弯就偏了。',
        ex: { q: '\\(p_{t-1}=(2,1)\\)，\\(p_t=(3,1.5)\\)。预测再过 2 步在哪？', s: ['速度 (1, 0.5)', '\\((3,1.5)+2\\times(1,0.5)\\)'], a: '(5, 2.5)' },
        note: '结论来自那篇论文所用的数据和评测设置，不能推广到所有场景。',
        one: '匀速外推是必须比较的基线。', next: '两个人对面走来，会直直撞上吗？',
        scene: '2d', view: F,
        knobs: [{ k: 'c', label: '真实转弯程度', min: 0, max: 1.5, step: .1, val: .6, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const truth = range(9, i => [1 + i * 1.6, 4 + (i > 3 ? s.c * (i - 3) ** 2 * .18 : 0)]);
          g.path(truth, { c: 'green', w: 3 }); truth.forEach((p, i) => g.dot(p[0], p[1], { r: 5, c: i < 4 ? 'blue' : 'green' }));
          range(5, k => g.circle(1 + (4 + k) * 1.6, 4, .3, { c: 'gold', w: 2 }));
          s.e = s.c * 25 * .18; g.text(8, 1.5, '金圈 = 匀速预测，绿线 = 真实路线', { bold: 1, fs: 15, max: 15 * g.ux });
        },
        info: s => s.e == null ? '' : `最后一步偏差 <b>${fmt(s.e, 2)}</b>`
      },
      {
        sec: 'B 互动', title: '迎面走来的两个人',
        g: { q: '两人正对着走，模型里每人只有"朝目标走"这一个力，没有任何排斥。他们最近时相距约多少？', o: ['约 1 米开外', '几乎贴在一起', '永远停在原地'], a: 1, why: '谁也不让谁，两条几乎重合的直线上迎面穿过。' },
        why: ['匀速模型只看自己的过去，不知道旁边有没有人。', '要补什么，先看缺了它会怎样。', '日常：走廊里迎面来人｜工业现场：两台小车在同一通道对开'],
        q: '人和人的影响怎么建模？',
        body: '<b>社会力模型</b>（social force）：把行为写成力。一个把人拉向想要的速度 \\(\\frac{v^0e-v}{\\tau}\\)，另一个把彼此推开，越近越强（这里取 \\(A\\,e^{-d/B}\\)）。合力决定加速度。其中 \\(v^0\\) 是想走的速率（m/s），\\(e\\) 是指向目标的单位方向，\\(v\\) 是现在的速度（m/s），\\(\\tau\\) 是把速度调过来要花的时间（s）；\\(d\\) 是两人距离（m），\\(A\\) 是排斥加速度的强度（m/s²），\\(B\\) 是排斥随距离衰减的尺度（m，这里取 0.5）。画面现场一步步积分。拖排斥强度 \\(A\\)。',
        bodyS: '每个人心里一根皮筋拉着他往前，别人身上像带着一团软软的气垫，靠太近就被顶开。',
        ex: { q: '想要速度 1.2 m/s，当前 0.8 m/s，\\(\\tau=0.5\\) s。驱动加速度？', s: ['\\((1.2-0.8)/0.5\\)'], a: '0.8 m/s²' },
        note: '原论文的排斥势是沿运动方向拉长的椭圆形，还有墙和吸引项；这里只用圆形指数力。参数是示意值。',
        one: '目标吸引加他人排斥。', next: '这些规则能让网络自己学吗？',
        scene: '2d', view: { x: [-.5, 8.5], y: [-2, 2] },
        knobs: [{ k: 'A', label: '排斥强度 A', min: 0, max: 20, step: 1, val: 0 }],
        draw(g, s) {
          if (s.locked) { g.dot(0, .05, { r: 8, c: 'red' }); g.dot(8, -.05, { r: 8, c: 'blue' }); g.arrow(.4, .05, 2, .05, { c: 'red', w: 3 }); g.arrow(7.6, -.05, 6, -.05, { c: 'blue', w: 3 }); g.text(4, 1.4, '起点相距 8 m，对向而行', { bold: 1 }); return; }
          const r = sim(+s.A); s.m = r.min; r.tr.forEach((t, i) => { g.path(t, { c: i ? 'blue' : 'red', w: 3 }); g.dot(i ? 8 : 0, i ? -.05 : .05, { r: 7, c: i ? 'blue' : 'red' }); });
        },
        info: s => s.locked || s.m == null ? '' : `最近距离 <b>${fmt(s.m, 2)}</b> m`
      },
      {
        sec: 'B 互动', title: '让网络看见邻居',
        why: ['手写的力只覆盖想得到的行为。', '用数据训练网络，同时把周围人的状态喂进去。', '日常：跟人群走久了自然知道怎么让路｜工业现场：从运行记录里学避让行为'],
        q: '网络怎样同时考虑几个人？',
        body: '<b>Social LSTM</b>：每个人一个循环网络 <b>LSTM</b>（按时间步读位置、带记忆），每一步再把<b>附近邻居的记忆状态</b>按位置汇总进来。切换看有没有邻居信息。',
        bodyS: '每个人配一个记性好的跟班，只跟自己那位；每走一步，跟班们再和附近的同事通个气。',
        ex: { q: '邻域里两个邻居状态 2 和 5，同一格内相加。汇总值？', s: ['\\(2+5\\)'], a: '7' },
        note: '论文把邻域分成网格再汇总；状态实际是向量。',
        one: '把邻居的状态汇总进每个人的网络。', next: '到岔路口，未来可能有两种。网络会怎么答？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '邻居信息', opts: [[0, '不看'], [1, '看']], val: 1 }],
        draw(g, s) {
          [0, 1, 2].forEach(i => { const y = 9.4 - i * 3.2; g.box(3, y, 4, 1.5, `第 ${i + 1} 人的过去`, { fill: 'blue', fa: .2, c: 'blue' }); g.arrow(5.2, y, 7, y, { c: 'mut' }); g.box(9, y, 3.4, 1.5, 'LSTM', { fill: 'purple', fa: .25, c: 'purple' }); g.arrow(10.9, y, 12.6, y, { c: 'mut' }); g.box(14.2, y, 2.6, 1.5, '未来', { fill: 'gold', fa: .25, c: 'gold' }); });
          if (+s.m) { g.line(9, 8.6, 9, 7, { c: 'green', w: 4 }); g.line(9, 5.4, 9, 3.8, { c: 'green', w: 4 }); }
        },
        info: s => (+s.m ? '每一步交换邻居状态' : '各走各的，可能预测出相撞')
      },
      {
        sec: 'C 多条', title: '柱子前的岔路',
        g: { q: '走到一根柱子前，一半人从左绕，一半从右绕。网络只输出一条路，用均方误差训练。它倾向于预测什么？', o: ['固定从左边绕行', '固定从右边绕行', '正中间直撞柱子'], a: 2, why: '让均方误差最小的单个答案是两种结果的平均，也就是中间。' },
        why: ['未来往往不止一种。', '训练数据里，同样的过去会接着不同的走法。', '日常：同一个路口，有人左拐有人右拐｜工业现场：同一道工序两个工人手法不同'],
        q: '只猜一条会出什么问题？',
        body: '均方误差 \\(\\frac12\\big[(\\hat x-x_1)^2+(\\hat x-x_2)^2\\big]\\) 在 \\(\\hat x=\\frac{x_1+x_2}2\\) 最小。绕柱子的两条路取平均，正好穿过柱子。拖预测的横向位置看损失。',
        bodyS: '问一群人往左还是往右，答案加起来除以二是"往前"，可前面是根柱子。',
        ex: { q: '两个可能结果 2 和 8。均方损失最小的单一预测？', s: ['取平均'], a: '5' },
        one: '单一输出会把多种可能平均掉。', next: '那就让网络给出好几条。',
        scene: '2d', view: F,
        knobs: [{ k: 'x', label: '预测的横向位置', min: -4, max: 4, step: .5, val: 0, fmt: v => L.neg(fmt(v, 1)) }],
        draw(g, s) {
          g.circle(8, 6, 1.1, { fill: 'gray', fa: .7, c: 'gray' }); g.text(8, 6, '柱', { bold: 1, bg: false });
          [-1, 1].forEach(k => g.path(range(21, i => [8 + k * 3 * Math.sin(Math.PI * i / 20), 1.4 + i * .46]), { c: 'green', w: 3 }));
          if (s.locked) return;
          s.l = ((s.x - 3) ** 2 + (s.x + 3) ** 2) / 2; g.path(range(21, i => [8 + +s.x * Math.sin(Math.PI * i / 20), 1.4 + i * .46]), { c: 'yellow', w: 4, dash: true });
          g.text(8, 11.6, `均方损失 = ${fmt(s.l, 2)}`, { bold: 1, fs: 16 });
        },
        info: s => s.locked || s.l == null ? '' : Math.abs(s.x) < 1.5 ? `损失 ${fmt(s.l, 2)}，但<b class="no">穿过柱子</b>` : `损失 ${fmt(s.l, 2)}，绕得过去`
      },
      {
        sec: 'C 多条', title: '一次给几条',
        why: ['让网络每次采样出不同的未来。', '训练时只罚最接近真值的那一条，其余可以保留别的可能。', '日常：天气预报给几种情形｜工业现场：对手部动作准备两套避让预案'],
        q: '怎样鼓励多样的预测？',
        body: '<b>Social GAN</b> 用生成对抗网络采样多条，并加一项 <b>variety loss</b>：生成 \\(k\\) 条，只对误差<b>最小</b>的那条算距离损失：\\[L=\\min_{j=1..k}\\lVert Y-\\hat Y_j\\rVert_2\\]切换看条数。',
        bodyS: '让学生交几种解法，只挑最好的那份打分。这样他敢尝试不同思路。',
        ex: { q: '三条预测的误差 2.0、0.6、1.5。variety loss 取多少？', s: ['取最小'], a: '0.6' },
        note: '生成对抗网络的判别器部分这里没有画。',
        one: '只罚最近的那条，鼓励分散。', next: '给了好几条，怎么打分？先看一条怎么打。',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'k', label: '条数', opts: [[1, '1'], [3, '3'], [5, '5']], val: 3 }],
        draw(g, s) {
          const ends = ENDS[s.k];
          g.line(8, 1, 8, 4, { c: 'blue', w: 4 }); g.text(9.2, 2, '过去', { c: 'blue' }); ends.forEach(e => g.path(range(11, i => [8 + e * (i / 10) ** 1.5, 4 + i * .65]), { c: 'gold', w: 2.5 }));
          g.path(range(11, i => [8 + 2.6 * (i / 10) ** 1.5, 4 + i * .65]), { c: 'green', w: 3, dash: true }); g.text(12.4, 10.8, '虚线 = 真实', { c: 'green' });
        },
        info: s => `最近一条的终点偏差约 <b>${fmt(Math.min(...ENDS[s.k].map(e => Math.abs(e - 2.6))), 1)}</b>`
      },
      {
        sec: 'D 打分', title: '平均位移误差',
        why: ['要量预测路线整体偏多少。', '每一步算直线距离，再平均。', '日常：导航路线平均偏离多少米｜工业现场：轨迹跟踪的平均偏差'],
        q: '一条预测轨迹的好坏怎么量？',
        body: '<b>ADE</b>（average displacement error，平均位移误差）：\\[\\mathrm{ADE}=\\frac1T\\sum_{t=1}^T\\lVert\\hat p_t-p_t\\rVert_2\\]画面 4 步真实路线和一条预测。切换预测看每步偏差。',
        bodyS: '两条路线按同样的时刻一一对齐，量每一对点隔多远，求平均。',
        ex: { q: '3 步偏差 0、1、2 m。ADE？', s: ['\\((0+1+2)/3\\)'], a: '1 m' },
        one: 'ADE = 每步距离的平均。', next: '终点偏得远不远，常常单独关心。',
        scene: '2d', view: { x: [0, 5], y: [-4.6, 3.4] },
        knobs: [{ type: 'chips', k: 'm', label: '预测', opts: [[0, '直走'], [2, '偏上'], [3, '接近']], val: 0 }],
        draw(g, s) {
          const P = CAND[s.m]; s.v = ade(P); g.path([[0, 0]].concat(GT), { c: 'green', w: 3 }); g.path([[0, 0]].concat(P), { c: 'yellow', w: 3, dash: true });
          P.forEach((p, i) => { g.line(p[0], p[1], GT[i][0], GT[i][1], { c: 'red', w: 2 }); g.dot(p[0], p[1], { r: 5, c: 'yellow' }); g.dot(GT[i][0], GT[i][1], { r: 5, c: 'green' }); });
        },
        info: s => s.v == null ? '' : `ADE = <b>${fmt(s.v, 3)}</b>`
      },
      {
        sec: 'D 打分', title: '终点位移误差',
        why: ['到达点决定去哪里拦、去哪里接。', '只看最后一步。', '日常：快递关心送没送到门口｜工业现场：抓取只在意末端到位误差'],
        q: '只关心终点怎么量？',
        body: '<b>FDE</b>（final displacement error，终点位移误差）：\\[\\mathrm{FDE}=\\lVert\\hat p_T-p_T\\rVert_2\\]切换预测，比较两个数。',
        bodyS: '只量最后那一个点差多远。路上怎么走的不管。',
        ex: { q: '预测终点 (3,4)，真实终点 (0,0)。FDE？', s: ['\\(\\sqrt{9+16}\\)'], a: '5' },
        one: 'FDE 只看最后一步。', next: '多条预测怎么算这两个数？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '预测', opts: [[0, '直走'], [2, '偏上'], [3, '接近']], val: 0 }],
        draw(g, s) {
          const P = CAND[s.m]; s.a = ade(P); s.f = fde(P);
          [[s.a, 'blue', 'ADE', 5], [s.f, 'purple', 'FDE', 11]].forEach(([v, c, n, x]) => { g.rect(x - 1.4, 2, 2.8, Math.max(.05, v * 3.6), { fill: c, fa: .6, c, r: 3 }); g.text(x, 2 + v * 3.6, fmt(v, 2), { bold: 1, dy: -12, fs: 17 }); g.text(x, 1.2, n, { bold: 1 }); });
        },
        info: s => s.f == null ? '' : `ADE ${fmt(s.a, 2)}，FDE ${fmt(s.f, 2)}`
      },
      {
        sec: 'D 打分', title: '多条预测怎么算分',
        g: { q: '原有 1 条预测，再补充到 4 条（原来那条保留）。"4 条里取最小 ADE"和原来相比会怎样？', o: ['不会变得更大', '一定会变更大', '要看补充顺序'], a: 0, why: '原来那条还在候选里，最小值只能持平或变小。' },
        why: ['给了好几条预测，得有个打分规矩。', '两种方法比成绩，条件要对得上。', '日常：投篮比赛要先定好怎么记分｜工业现场：多套路径方案怎么评'],
        q: '多条预测怎么算分？',
        body: '<b>minADE\\(_k\\)</b>、<b>minFDE\\(_k\\)</b>：\\(k\\) 条里取误差最小的。注意它<b>随 \\(k\\) 变大只降不升</b>，所以比较时 \\(k\\) 必须一样。拖 \\(k\\)。',
        bodyS: '猜的次数越多，蒙中一次的机会越大。所以比成绩要规定都只能猜几次。',
        ex: { q: '4 条的 ADE 是 1.4、0.9、1.1、0.5。k=2（前两条）和 k=4 的最小值？', s: ['前两条最小 0.9', '四条最小 0.5'], a: '0.9 和 0.5' },
        one: '取 k 条里最好的；k 要一致。', next: '全课的模块齐了。怎样接成一条线？',
        scene: '2d', view: F,
        knobs: [{ k: 'k', label: '\\(k\\)', min: 1, max: 4, step: 1, val: 4 }],
        draw(g, s) {
          if (s.locked) { g.rect(2, 3, 2.4, 4, { fill: 'blue', fa: .5, c: 'blue', r: 3 }); g.text(3.2, 1.8, '第 1 条', { bold: 1 }); g.text(10, 6, '还要补 3 条', { bold: 1, fs: 18 }); return; }
          const all = CAND.map(ade), use = all.slice(0, +s.k); s.v = Math.min(...use);
          all.forEach((v, i) => { const on = i < s.k, best = on && v === s.v, x = 2 + i * 3.6; g.rect(x, 2, 2.4, v * 2.8, { fill: best ? 'green' : 'blue', fa: on ? .65 : .12, c: best ? 'green' : 'line', w: best ? 4 : 1, r: 3 }); g.text(x + 1.2, 2 + v * 2.8, fmt(v, 2), { bold: 1, dy: -12 }); g.text(x + 1.2, 1.2, `第 ${i + 1} 条`, { c: on ? 'text' : 'mut' }); });
        },
        info: s => s.locked || s.v == null ? '' : `minADE = <b>${fmt(s.v, 3)}</b>`
      },
      {
        sec: 'E 综合', title: '从视频到伸手',
        why: ['每一章解决一小步，机器人要的是整条线。', '每一步都花时间，加起来就是延迟。', '日常：看到、想到、手动到，中间有时间差｜工业现场：视觉到执行的节拍预算'],
        q: '各章的东西按什么顺序接起来？',
        body: '一条常见流水线：<b>检测或分割</b>（第 1–8 章）→ <b>跟踪</b>编号（第 9–11 章）→ <b>掩码与三维位置</b>（第 12、13 章）→ <b>预测</b>（本章）→ 机械臂。各环节耗时相加。拖检测耗时。',
        bodyS: '一个接力：看出有什么、认准是哪个、量出在哪、猜它去哪、然后出手。每一棒都花一点时间。',
        ex: { q: '四个环节耗时 50、10、20、5 毫秒，机械臂反应 100 毫秒。总延迟？', s: ['全部相加'], a: '185 ms' },
        note: '实际系统很多环节并行或异步，总延迟不一定是简单相加；耗时数字是假设。',
        one: '检测 → 跟踪 → 定位 → 预测 → 行动。', next: '总延迟里杯子又走了多远？',
        scene: '2d', view: F,
        knobs: [{ k: 'd', label: '检测耗时（ms）', min: 10, max: 200, step: 10, val: 60 }],
        draw(g, s) {
          const T = [['检测', +s.d, 'red'], ['跟踪', 10, 'gold'], ['定位', 20, 'green'], ['预测', 10, 'blue'], ['机械臂', 100, 'purple']]; s.sum = T.reduce((a, x) => a + x[1], 0);
          let x = .6; T.forEach(([n, v, c], i) => { const w = v / s.sum * 14.8; g.rect(x, 5, w, 2, { fill: c, fa: .65, c, r: 2 }); g.text(x + w / 2, i % 2 ? 4.2 : 8, `${n} ${v}`, { c, bold: 1, fs: 13 }); x += w; });
        },
        info: s => s.sum ? `总延迟 <b>${s.sum}</b> ms` : ''
      },
      {
        sec: 'E 综合', title: '提前量',
        why: ['手到达时，杯子已不在原处。', '用预测把目标位置往前推一个总延迟。', '日常：接飞盘手伸到前面去｜工业现场：传送带抓取加提前量'],
        q: '机械手该伸向哪里？',
        body: '用匀速预测：\\[p_{\\text{抓}}=p_{\\text{看到}}+v\\,\\Delta t\\]\\(\\Delta t\\) 是从拍照到手到位的总时间。杯子在动，拖速度和延迟看偏差。',
        bodyS: '瞄移动的东西要瞄它前面一点。延迟越长、走得越快，提前得越多。',
        ex: { q: '杯子速度 0.2 m/s，总延迟 0.2 s。不补偿差多少？', s: ['\\(0.2\\times0.2\\)'], a: '0.04 m，即 4 cm' },
        one: '按总延迟提前量伸手。', next: '课程到此：机器人能看见、分清、盯住，并提前一步出手。',
        scene: '2d', view: F,
        knobs: [{ k: 'v', label: '杯子速度（m/s）', min: 0, max: .6, step: .05, val: .3, fmt: v => fmt(v, 2) }, { k: 'dt', label: '总延迟（s）', min: .05, max: .8, step: .05, val: .3, fmt: v => fmt(v, 2) }, { type: 'chips', k: 'c', label: '补偿', opts: [[0, '不补偿'], [1, '补偿']], val: 0 }],
        draw(g, s) {
          s.e = s.v * s.dt; const x = 3 + s.e * 20; g.line(.5, 5, 15.5, 5, { c: 'line', w: 2 });
          g.circle(3, 5, .8, { c: 'mut', w: 2 }); g.text(3, 3.4, '拍照时', { c: 'mut' }); g.circle(x, 5, .8, { fill: 'red', fa: .6, c: 'red' }); g.text(x, 6.8, '手到时', { c: 'red', bold: 1 });
          const h = +s.c ? x : 3; g.arrow(h, 10, h, 6, { c: 'yellow', w: 4 }); g.text(h, 10.8, '手的落点', { c: 'yellow', bold: 1 });
        },
        info: s => s.e == null ? '' : +s.c ? '匀速假设下对准了' : `偏差 <b>${fmt(s.e * 100, 1)}</b> cm`
      }
    ],
    quiz: [
      { q: '匀速基线用什么估计速度？', o: ['整段轨迹的最大步长', '最近两步的位置差', '邻居速度的平均值', '固定的每秒一米'], a: 1, e: '当前位置减上一位置。' },
      { q: '社会力模型里的两类作用是？', o: ['重力和地面摩擦', '亮度差和颜色差', '朝目标走和避开人', '检测分和跟踪分'], a: 2, e: '驱动项拉向目标速度，排斥项推开他人。' },
      { q: '为什么单输出加均方误差在岔路口不好？', o: ['倾向给出中间的平均路', '训练时损失无法求导', '只能预测一步的位置', '一定偏向左边的那条'], a: 0, e: '平方损失的最优解是均值。' },
      { q: 'variety loss 对哪一条预测计损失？', o: ['k 条的平均', '第一条生成的', '离得最远的那条', '离真值最近的那条'], a: 3, e: '只罚最好的，其余可覆盖别的可能。' },
      { q: '两个方法分别报 k = 5 和 k = 20 的 minADE，能直接比吗？', o: ['能，数越小越好', '不能，k 大占便宜', '能，k 不影响结果', '不能，单位根本不同'], a: 1, e: 'minADE 随 k 增大只降不升。' },
      { q: '总延迟加倍、速度不变，不补偿时的偏差？', o: ['大约不变', '减到一半', '变成两倍', '变成四倍'], a: 2, e: '偏差 = 速度 × 时间。' }
    ],
    drills: [
      { q: '真实 (1,1)、(2,2)、(3,3)；预测 (1,0)、(2,0)、(3,0)。ADE、FDE？', en: 'The true positions are (1,1), (2,2), (3,3) and the predictions are (1,0), (2,0), (3,0). Compute ADE and FDE.', s: ['每步偏差 1、2、3', 'ADE \\(=6/3\\)'], a: '2；3' },
      { q: '两条预测的每步偏差分别是 (0.2, 0.4, 1.8) 和 (0.6, 0.8, 1.0)。minADE 和 minFDE（k=2）？', en: 'Two predicted trajectories have per-step errors (0.2, 0.4, 1.8) and (0.6, 0.8, 1.0). What are minADE and minFDE for k = 2?', s: ['ADE 分别 0.8、0.8', 'FDE 分别 1.8、1.0'], a: '0.8；1.0' },
      { q: '上一位置 (4,2)，当前 (4.5,2.4)，步长 0.5 s。匀速预测 2 s 后在哪？', en: 'The previous position was (4,2), the current one (4.5,2.4), with 0.5 s per step. Where does the constant velocity model put the object 2 s later?', s: ['2 s 是 4 步', '\\((4.5,2.4)+4\\times(0.5,0.4)\\)'], a: '(6.5, 4)' },
      { q: '检测 80 ms、跟踪 15 ms、预测 5 ms、机械臂 150 ms，物体 0.4 m/s。不补偿偏多少？', en: 'Detection takes 80 ms, tracking 15 ms, prediction 5 ms and the arm 150 ms; the object moves at 0.4 m/s. How large is the error without compensation?', s: ['总 250 ms', '\\(0.4\\times0.25\\)'], a: '0.1 m' }
    ],
    summary: [
      { t: '匀速基线', d: '必比的简单方法', f: 'p_t+k(p_t-p_{t-1})' },
      { t: '互动', d: '吸引加排斥或邻居状态', f: '\\frac{v^0e-v}{\\tau}+f_{rep}' },
      { t: '多条预测', d: '只罚最近一条', f: '\\min_j\\lVert Y-\\hat Y_j\\rVert' },
      { t: '打分', d: '平均与终点', f: '\\mathrm{ADE},\\ \\mathrm{FDE}' },
      { t: '延迟补偿', d: '伸向将来的位置', f: 'p+v\\Delta t' }
    ],
    read: [
      { b: 'sgan', s: '按 variety loss 查', t: '多样化的轨迹预测' },
      { b: 'cvm', s: '按 constant velocity 查', t: '简单基线的对照' }
    ]
  });
})();
