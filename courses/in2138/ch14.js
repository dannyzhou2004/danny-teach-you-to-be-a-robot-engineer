/* IN2138 第 14 章：SLAM 与综合。链条：鸡和蛋 → 状态里放地标 → 加第一个地标 → 再看一次 → 相关性传开 → 闭环 → 代价 → 认错地标 → 粒子版 → 拿杯子 → 全课总账 */
(function () {
  const L = LIB_in2138, { seg, fmt, clamp } = LA;
  const memo = {};
  const once = (k, f) => memo[k] || (memo[k] = f());
  const slam = o => once(JSON.stringify(o), () => L.ekfSlam(o));
  const WV = { x: [-5, 17], y: [-3, 15.5] };
  const truth = g => L.LM.forEach(m => { g.rect(m[0] - .25, m[1] - .25, .5, .5, { fill: 'gold', fa: .8, c: 'gold', r: 0 }); });
  const show = (g, H, k, ell = true) => {
    truth(g); const h = H[k];
    g.path(H.slice(0, k + 1).map(x => x.real), { c: 'mut', w: 2, dash: [6, 5] });
    g.path(H.slice(0, k + 1).map(x => x.est), { c: 'green', w: 3 });
    h.lm.forEach(l => { if (ell) g.circle(...l.p, 2 * Math.sqrt(l.v), { c: 'blue', w: 1.5 }); g.dot(...l.p, { r: 4, c: 'blue' }); });
    g.circle(...h.real, .35, { fill: 'white', fa: .9, c: 'white' }); g.dot(...h.est, { r: 6, c: 'green' });
  };
  /* 一维手算：[机器人 x, 地标 m] 的协方差 */
  const COV = [[[1, 0], [0, 0]], [[1, 1], [1, 2]], [[2, 1], [1, 2]], [[5 / 3, 4 / 3], [4 / 3, 5 / 3]]];
  const table = (g, M, x0, y0, names = ['x', 'm']) => { names.forEach((n, i) => { g.text(x0 + i * 1.4 + .7, y0 + .45, n, { c: 'mut', bold: 1 }); g.text(x0 - .5, y0 - i * 1.1 - .55, n, { c: 'mut', bold: 1 }); }); M.forEach((r, i) => r.forEach((v, j) => { g.rect(x0 + j * 1.4, y0 - (i + 1) * 1.1, 1.3, 1, { fill: i === j ? 'blue' : 'purple', fa: Math.min(.7, .12 + Math.abs(v) * .25), c: 'gray', r: 0 }); g.text(x0 + j * 1.4 + .65, y0 - (i + 1) * 1.1 + .5, fmt(v, 2), { bold: 1 }); })); };
  /* 粒子版：每个粒子带自己的位置和地标小滤波器 */
  const fast = once('fast', () => {
    const f = LA.rng(5), path = L.loopPath(), N = 60, H = slam({ seed: 1 }), hist = [];
    let P = LA.range(N, () => ({ x: [0, 0], lm: {}, tr: [[0, 0]], lw: 0 }));
    path.forEach((tru, t) => {
      const real = H[t].real, obs = L.LM.map((m, id) => ({ m, id })).filter(o => L.D(o.m, real) <= 4.5).map(o => ({ id: o.id, z: [o.m[0] - real[0] + .2 * f.n(), o.m[1] - real[1] + .2 * f.n()] }));
      const w = P.map(p => {
        if (t) { p.x = [p.x[0] + tru[0] - path[t - 1][0] + .2 * f.n(), p.x[1] + tru[1] - path[t - 1][1] + .2 * f.n()]; p.tr.push(p.x); }
        let lw = 0;
        obs.forEach(o => { const y = [p.x[0] + o.z[0], p.x[1] + o.z[1]], l = p.lm[o.id]; if (!l) { p.lm[o.id] = { m: y, v: .04 }; return; } const S = l.v + .04, e = [y[0] - l.m[0], y[1] - l.m[1]], K = l.v / S; lw += -(e[0] * e[0] + e[1] * e[1]) / (2 * S) - Math.log(S); p.lm[o.id] = { m: [l.m[0] + K * e[0], l.m[1] + K * e[1]], v: (1 - K) * l.v }; });
        p.lw += lw; return p.lw;
      });
      const top = Math.max(...w), ww = w.map(v => Math.exp(v - top)), W = LA.sum(ww);
      const best = ww.indexOf(Math.max(...ww));
      hist.push({ real, all: P.map(p => p.x.slice()), best: P[best].tr.slice(), lm: Object.values(P[best].lm).map(l => l.m), err: L.D(P[best].x, real) });
      const eff = W * W / LA.sum(ww.map(v => v * v));
      if (eff < N / 2) { const idx = L.resample(P.map((_, i) => i), ww, f()); P = idx.map(i => ({ x: P[i].x.slice(), lm: Object.assign({}, P[i].lm), tr: P[i].tr.slice(), lw: 0 })); }
    });
    return hist;
  });
  /* 拿杯子的房间 */
  const ROOM = [L.rect(2.5, 0, 3.3, 3.8), L.rect(5.5, 2.2, 7.4, 3.6), L.rect(8, 4.6, 10, 5.2)], CUP = [9.3, 5.6], ME = [.8, .8];
  const cupPath = once('cup', () => L.shortcut(L.rrt(ROOM, { start: ME, goal: CUP, step: .6, max: 3000, connect: true, seed: 3 }).path, ROOM, 80, 1));

  RCI.chapter(14, {
    title: 'SLAM 与综合', en: 'SLAM and Wrap-up',
    intro: {
      need: '第 11–13 章的滤波。第 7、8 章以来的规划方法。IN2228 第 12 章讲过视觉 SLAM，这里只讲概率框架。',
      goals: ['说清定位和建图为什么要一起做', '手算加入一个地标后的协方差', '解释闭环为什么让很多估计一起变好', '把规划和估计接成一个完整任务']
    },
    steps: [
      {
        sec: 'A 两难', title: '没地图也不知道自己在哪',
        why: ['定位要地图，建图要位置。', '陌生环境里两样都没有。', '日常：第一次逛迷宫，边走边在纸上画｜工业现场：新仓库里首次部署搬运车'],
        q: '地图和位置都未知时怎么办？',
        g: { q: '机器人进入陌生房间：没有地图，里程计有误差，传感器能看到一些固定物体。地图和自身位置能同时估出来吗？', o: ['能，只要里程计校准得足够准', '能，把两者放在一起联合估计', '不能，两者之中必须先知道一个'], a: 1, why: '固定物体反复被看到，位置误差和地图误差就互相约束；以出发点为原点即可。' },
        body: R`<b>SLAM</b>（Simultaneous Localization and Mapping，同时定位与建图）：把<b>机器人位置和地图里的东西</b>当成一个大的未知量一起估计。<br>坐标原点取在出发处。灰虚线是真实轨迹，绿线是估计，黄方块是真实地标，蓝点是估出的地标（圈是 2 倍标准差）。`,
        bodyS: '在陌生城市里，你一边在本子上标出看到的塔和桥，一边根据它们判断自己走到了哪。两件事互相帮忙。',
        one: '位置和地图一起估。', next: '"一起估"在数学上是什么样？',
        scene: '2d', view: WV,
        draw(g, s, t) { if (s.locked) { truth(g); g.dot(0, 0, { r: 8, c: 'white' }); g.text(0, -1.2, '从这里出发', { c: 'mut', bold: 1 }); return; } const H = slam({ seed: 1 }); show(g, H, Math.round((H.length - 1) * seg(t, .3, 6))); }
      },
      {
        sec: 'A 两难', title: '状态向量里塞进地标',
        why: ['只要把地标当成状态的一部分，卡尔曼公式就能直接用。', '协方差矩阵记下谁和谁有关联。', '日常：名单里每来一个新朋友就加一行｜工业现场：建图程序内存随地标数增长'],
        q: 'EKF-SLAM 的状态是什么样的？',
        body: R`平面上机器人 \((x,y,\theta)\) 加 \(M\) 个地标 \((m_x,m_y)\)：<br>\[\mathbf s=(x,y,\theta,m_{1x},m_{1y},\ldots,m_{Mx},m_{My})\]<br>长度 \(3+2M\)，协方差矩阵边长同样是它。拖 \(M\) 看矩阵长大。蓝是机器人块，绿是地标块，紫是两者的<b>协方差</b>。`,
        bodyS: '一张关系表：每多认识一个地标，就多两行两列，记下它和机器人、和所有老地标之间"一起偏"的程度。',
        one: '状态 = 位置 + 所有地标。', next: '新地标第一次进表时填什么？',
        ex: { q: R`机器人 3 个状态，10 个地标。状态长度？协方差有多少个数？`, s: [R`\(3+2\times10=23\)`, R`\(23^2\)`], a: '长 23，529 个数（对称，不重复的 276 个）' },
        knobs: [{ k: 'm', label: '地标数 M', min: 0, max: 8, step: 1, val: 3 }],
        scene: '2d', view: { x: [-1, 20], y: [-1, 20] },
        draw(g, s) { const n = 3 + 2 * s.m, c = 18 / Math.max(n, 9); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const r = i < 3 && j < 3, l = i >= 3 && j >= 3; g.rect(j * c, 19 - (i + 1) * c, c * .92, c * .92, { fill: r ? 'blue' : l ? 'green' : 'purple', fa: .55, c: 'gray', w: .5, r: 0 }); } s.st = n; },
        info: s => s.st ? '状态长度 ' + s.st + '，协方差 ' + s.st + '×' + s.st + ' = <b>' + s.st * s.st + '</b> 个数' : ''
      },
      {
        sec: 'A 两难', title: '加进第一个地标',
        why: ['考试要能说出或算出新行新列。', '新地标的不确定性一出生就和机器人绑在一起。', '日常：以自己估计的位置标出一棵树，位置错树也跟着错｜工业现场：初始化新特征点'],
        q: '加入一个地标后协方差变成什么样？',
        g: { q: '机器人自己的位置方差是 1，测地标的噪声方差也是 1。第一次把这个地标记进地图时，地标位置的方差是多少？', o: ['比上面两个数都要更小', '等于测量噪声方差本身', '比机器人自己的方差还大'], a: 2, why: '地标位置是“自己的估计加上测得的相对距离”，两份不确定性相加。' },
        body: R`一维版：机器人 \(x\) 方差 1，看到地标，读数 \(z=m-x\)，噪声方差 \(R=1\)。新地标估计 \(m=x+z\)，于是<br>\[\mathrm{Var}(m)=P_x+R=2,\qquad \mathrm{Cov}(x,m)=P_x=1\]<br>地标继承了机器人的不确定性，再加上测量噪声。非对角的 1 表示：<b>要是机器人实际偏右，地标也偏右</b>。`,
        bodyS: '你自己说不准站在哪，却指着前方说"树在我前面十步"。那树的位置至少和你一样说不准，而且会跟着你一起偏。',
        one: '新地标方差 = 机器人方差 + 测量方差。', next: '走一步再看它一次呢？',
        ex: { q: R`机器人方差 4，测量方差 1。加地标后的 2×2 协方差？`, s: [R`\(\mathrm{Var}(m)=4+1\)`, R`协方差等于机器人方差`], a: '[[4, 4], [4, 5]]' },
        scene: '2d', view: { x: [-1, 8.5], y: [-.6, 4.2] },
        draw(g, s) { table(g, COV[0], .3, 3.2); g.text(1.7, .5, '看到前', { c: 'mut' }); if (s.locked) return; table(g, COV[1], 4.8, 3.2); g.text(6.2, .5, '看到后', { c: 'mut' }); }
      },
      {
        sec: 'B EKF 版', title: '走一步，再看它一眼',
        why: ['这一步显示相关性有什么用。', '一个测量同时改机器人和地标。', '日常：再次看到那棵树，既修正自己也修正树｜工业现场：视觉里程计对同一特征反复观测'],
        q: '重新观测地标时发生什么？',
        body: R`走一步，过程噪声 1：只有机器人那格加 1，得 \([[2,1],[1,2]]\)。再测 \(m-x\)，\(H=(-1,\ 1)\)，\(R=1\)：<br>\[S=HPH^T+R=3,\quad K=PH^T/S=(-\tfrac13,\ \tfrac13)^T\]<br>新协方差 \(\begin{pmatrix}5/3&4/3\\4/3&5/3\end{pmatrix}\)：两个对角都<b>变小</b>。切换阶段。`,
        bodyS: '看到树比预计近了一点：也许是自己走得比以为的远，也许树标得太远。两边各退一步，各自都更有把握。',
        one: '一次观测同时改进位置和地标。', next: '地标一多会怎样？',
        ex: { q: R`用上面数字，新息（实测减预测）为 \(+3\)。机器人和地标估计各改多少？`, s: [R`\(K=(-1/3,\ 1/3)\)`], a: '机器人 −1，地标 +1' },
        knobs: [{ type: 'chips', k: 'ph', label: '阶段', opts: [[1, '加地标'], [2, '走一步'], [3, '再看一次']], val: 3 }],
        scene: '2d', view: { x: [-1, 8.5], y: [-.6, 4.2] },
        draw(g, s) { table(g, COV[s.ph], 2.4, 3.2); g.text(3.8, .5, ['', '加地标后', '走一步后', '再看一次后'][s.ph], { c: 'mut' }); }
      },
      {
        sec: 'B EKF 版', title: '相关性把好处传开',
        why: ['SLAM 的精髓。', '看一个地标能改善很多从没同时看到的东西。', '日常：确认了一处位置，整张手绘地图都能对齐｜工业现场：一次重定位拉直整条轨迹'],
        q: '绕一圈回到起点时，哪些估计会变好？',
        g: { q: '机器人沿方形走一圈，一路建了很多地标。快回到起点时，又看到出发时的第一个地标。哪些估计会明显改善？', o: ['只有这一个地标的位置', '机器人和沿途建的许多地标', '只有最近新建的两个地标'], a: 1, why: '协方差的非对角项记录了它们的共同误差，一处被纠正，相关的都跟着纠正。' },
        body: R`这叫<b>闭环</b>（loop closure）。拖时间步到 44 附近：重新看到第一个地标的瞬间，许多蓝圈<b>一起缩小</b>。<br>100 个种子实测：闭环前后，机器人位置误差平均从 0.55 降到 0.29，地标误差从 0.34 降到 0.27。`,
        bodyS: '手绘地图画歪了一点点，越画越歪。走回起点那扇门时发现对不上，你按比例把整条路上画的东西都往回拉。',
        one: '闭环让相关的估计一起改善。', next: '这些好处要多少计算量？',
        knobs: [{ k: 'stp', label: '时间步', min: 0, max: 52, step: 1, val: 44 }, { type: 'chips', k: 'seed', label: '随机种子', opts: [[1, '1'], [2, '2'], [3, '3']], val: 1 }],
        scene: '2d', view: WV,
        init(s) { s.stp = 44; },
        draw(g, s) { if (s.locked) { truth(g); g.path(L.loopPath(), { c: 'mut', w: 2, dash: [6, 5] }); g.dot(0, 0, { r: 8, c: 'white' }); return; } const H = slam({ seed: s.seed }); show(g, H, s.stp); s.st = H[s.stp]; },
        info: s => !s.locked && s.st ? '地标 ' + s.st.lm.length + ' 个，圈的平均半径 <b>' + fmt(2 * LA.mean(s.st.lm.map(l => Math.sqrt(l.v)))) + '</b><br>机器人估计误差 ' + fmt(L.D(s.st.est, s.st.real)) : '',
        note: '本页朝向当作已知，观测是地标的相对坐标，因此滤波器是线性的。真实系统还要估朝向，用第 12 章的 EKF。'
      },
      {
        sec: 'B EKF 版', title: '地图越大，越算不动',
        why: ['每次观测要更新整个矩阵。', '地标上千时成为瓶颈。', '日常：通讯录每加一人都要和所有人对一遍｜工业现场：大型场地分子图建图'],
        q: 'EKF-SLAM 的代价随地标数怎样长？',
        body: R`一次更新要改协方差矩阵里的每个数，代价 \(O(M^2)\)。存储也是 \(O(M^2)\)。<br>地标 100 个时约 \(4\times10^4\) 个数，1000 个时约 \(4\times10^6\) 个。对策：只对附近地标做、分子地图、用图优化等。拖 \(M\)。`,
        bodyS: '十个人开会，每个人和每个人握手，几十次就完事；一千个人就要几十万次。',
        one: '代价和地标数的平方成正比。', next: '要是认错了地标呢？',
        knobs: [{ type: 'chips', k: 'm', label: '地标数', opts: [[10, '10'], [100, '100'], [1000, '1000']], val: 100 }],
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        draw(g, s) { [10, 100, 1000].forEach((m, i) => { const n = 3 + 2 * m, y = 4.8 - i * 1.6, on = m === s.m; g.text(1.2, y, m + ' 个地标', { c: on ? 'ink' : 'mut', bold: 1 }); g.rect(2.6, y - .35, .15 + i * i * 1.3, .7, { fill: on ? 'orange' : 'gray', fa: .55, c: 'gray' }); g.text(8.8, y, (n * n).toLocaleString('en-US') + ' 个数', { c: on ? 'orange' : 'mut', bold: 1 }); }); g.text(5, .2, '条长只示意大小顺序', { c: 'mut', fs: 12 }); },
        info: s => { const n = 3 + 2 * s.m; return '协方差 ' + n + '×' + n + ' = <b>' + (n * n).toLocaleString('en-US') + '</b> 个数'; }
      },
      {
        sec: 'B EKF 版', title: '认错一个地标的后果',
        why: ['前面默认知道看到的是哪个地标。', '实际上两个长得像、位置近的很容易认错。', '日常：把双胞胎叫错，之后的记忆都串了｜工业现场：重复结构造成错误闭环'],
        q: '怎样判断这次看到的是哪个地标？',
        body: R`<b>数据关联</b>（data association）：比较读数和每个已知地标的预测，按不确定性归一化的距离<br>\[d^2=\frac{(z-\hat z)^2}{S}\]<br>取最小且小于<b>门限</b>（如 4，即两个标准差）的；都不满足就当新地标。拖读数：两个预测靠得近时容易认错，EKF 认错后很难撤销。`,
        bodyS: '认人时看和记忆里哪张脸最像，还要看像到什么程度。都不够像就当陌生人。',
        one: '按归一化距离匹配，超门限算新地标。', next: '能不能同时保留几种认法？',
        ex: { q: R`预测两个地标读数 3 和 5，各自 \(S=0.25\)。实测 3.6。取哪个？门限 4。`, s: [R`\(d_1^2=0.36/0.25=1.44\)`, R`\(d_2^2=1.96/0.25=7.84\)`], a: '匹配第一个' },
        knobs: [{ k: 'z', label: '实测读数', min: 2, max: 7, step: .2, val: 3.6, fmt: v => fmt(v, 1) }],
        scene: '2d', view: { x: [.5, 8.5], y: [-1.4, 3.4] },
        draw(g, s) { g.line(1, 0, 8, 0, { c: 'mut' }); for (let v = 1; v <= 8; v++) g.text(v, -.5, String(v), { c: 'mut', fs: 12 }); [[3, 'blue', '地标甲'], [5, 'purple', '地标乙']].forEach(([m, c, name]) => { g.path(L.bell(m, .25, 1, 8, 2.5), { c, w: 3 }); g.rect(m - 1, -.12, 2, .24, { fill: c, fa: .35, c, r: 0 }); g.text(m, 2.5, name, { c, bold: 1 }); }); g.line(s.z, -.2, s.z, 3, { c: 'orange', w: 3 }); g.text(s.z, 3.2, '读数', { c: 'orange', bold: 1 }); },
        info: s => { const a = (s.z - 3) ** 2 / .25, b = (s.z - 5) ** 2 / .25, m = Math.min(a, b); return 'd² 甲 = ' + fmt(a) + '　乙 = ' + fmt(b) + '<br>结论：<b>' + (m > 4 ? '当作新地标' : a < b ? '匹配甲' : '匹配乙') + '</b>'; }
      },
      {
        sec: 'C 粒子版', title: '每个粒子自带一张地图',
        why: ['粒子能保留多种轨迹和认法。', '给定轨迹后，各地标可以分开估。', '日常：几位绘图员各按自己的猜测画图，对不上的淘汰｜工业现场：栅格地图的粒子 SLAM'],
        q: '粒子滤波怎样做 SLAM？',
        body: R`<b>FastSLAM</b> 思路：每个粒子是一条<b>轨迹猜测</b>，并自带一套地标估计。轨迹定了，各地标彼此独立，各用一个很小的滤波器。<br>观测和粒子自己地图对得上，权重就高。权重一步步累乘；当少数粒子占了大部分权重时才重采样，之后所有权重归为相等。画面是 60 个粒子中权重最高的那条。`,
        bodyS: '十个人各自记路线并画图。回到起点时，谁的图对得上门的位置，大家就抄谁的，继续往下走。',
        one: '粒子管轨迹，小滤波器管地标。', next: '规划和估计怎么接起来？',
        knobs: [{ k: 'stp', label: '时间步', min: 0, max: 52, step: 1, val: 52 }],
        scene: '2d', view: WV,
        init(s) { s.stp = 52; },
        draw(g, s) { const h = fast[s.stp]; truth(g); g.path(fast.slice(0, s.stp + 1).map(x => x.real), { c: 'mut', w: 2, dash: [6, 5] }); h.all.forEach(p => g.dot(...p, { r: 2.5, c: 'sky' })); g.path(h.best, { c: 'green', w: 3 }); h.lm.forEach(p => g.dot(...p, { r: 5, c: 'blue' })); s.st = h.err; },
        info: s => s.st != null ? '最高权重粒子的位置误差 <b>' + fmt(s.st) + '</b>' : '',
        note: '长时间运行后，重采样会使早期轨迹的多样性丧失，闭环能力随之下降。'
      },
      {
        sec: 'D 综合', title: '去陌生房间拿杯子',
        why: ['整门课的方法各管一段。', '知道怎么接起来才能用。', '日常：找东西时边看边记边走｜工业现场：服务机器人抓取任务的软件流程'],
        q: '怎样把这门课的部件接成一个任务？',
        body: R`循环：<b>看</b>（传感器）→ <b>估</b>（SLAM 得位置和地图）→ <b>规划</b>（构型空间里用 RRT 或波前）→ <b>走一小段</b> → 回到看。<br>地图有新障碍就重规划。画面示意用双树 RRT 加抄近路。机械臂抓杯子时换成关节空间里同样的做法。`,
        bodyS: '进一个没去过的房间找杯子：先看清一点，在脑子里标上；想好一小段路走过去；看到新的椅子就改路线。',
        one: '感知、估计、规划、执行循环。', next: '整门课放在一张表上。',
        knobs: [{ type: 'chips', k: 'ph', label: '阶段', opts: [[0, '看和估'], [1, '规划'], [2, '走到']], val: 1 }],
        scene: '2d', view: { x: [-.15, 10.15], y: [-.15, 6.15] },
        draw(g, s, t) {
          g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); ROOM.forEach(P => L.obst(g, P, s.ph === 0 ? { fa: .2 } : {})); g.dot(...CUP, { r: 8, c: 'gold', ring: 'white' }); g.text(CUP[0], CUP[1], '杯子', { c: 'gold', bold: 1, dy: -18 });
          if (s.ph === 0) { g.circle(...ME, 3, { c: 'sky', dash: [6, 6], w: 1.5 }); g.circle(...ME, .25, { fill: 'green', fa: .9, c: 'white' }); return; }
          g.path(cupPath, { c: 'green', w: 3 }); let u = L.pathLen(cupPath) * (s.ph === 2 ? seg(t, .2, 3) : 0), p = cupPath[0]; for (let i = 1; i < cupPath.length; i++) { const d = L.D(cupPath[i - 1], cupPath[i]); if (u <= d || i === cupPath.length - 1) { const k = clamp(u / d, 0, 1); p = [cupPath[i - 1][0] + (cupPath[i][0] - cupPath[i - 1][0]) * k, cupPath[i - 1][1] + (cupPath[i][1] - cupPath[i - 1][1]) * k]; break; } u -= d; } g.circle(...p, .25, { fill: 'green', fa: .9, c: 'white' });
        }
      },
      {
        sec: 'D 综合', title: '全课总账',
        why: ['回头看每部分解决了哪一块。', '考试常要为具体系统设计方案。', '日常：按工具清单挑工具｜工业现场：系统设计评审'],
        q: '给定一个机器人系统，怎样设计？',
        body: R`<table><tr><th>先问</th><th>选择</th></tr><tr><td>几维、有地图吗</td><td>低维直接法；高维撒点</td></tr><tr><td>只能看身边</td><td>Bug、势场</td></tr><tr><td>要最短</td><td>可见图、RRT*</td></tr><tr><td>传感器噪声</td><td>线性用卡尔曼，弯的用 EKF/UKF</td></tr><tr><td>多种可能</td><td>粒子</td></tr><tr><td>没地图</td><td>SLAM</td></tr></table>答题时写出假设、保证（完备、最优）和代价。`,
        bodyS: '先问清楚条件，再挑办法，最后说清它保证什么、不保证什么。',
        one: '按条件选方法，并说清保证与代价。', next: '接下来可以做模拟考试。',
        scene: '2d', view: WV,
        draw(g, s, t) { const H = slam({ seed: 2 }); show(g, H, Math.round((H.length - 1) * seg(t, .3, 8)), false); }
      }
    ],
    quiz: [
      { q: 'SLAM 里被联合估计的是什么？', o: ['只有机器人当前的朝向角度', '机器人位姿与环境中的地标', '障碍物的颜色和所用的材质', '只有传感器噪声的方差大小'], a: 1, e: '位置和地图一起估。' },
      { q: '2 维地标 20 个、机器人状态 3 个，状态向量长度是多少？', o: ['23', '40', '60', '43'], a: 3, e: '3+2×20。' },
      { q: '机器人位置方差 3、测量方差 2，新加的一维地标方差是多少？', o: ['2', '3', '1.2', '5'], a: 3, e: '3+2。' },
      { q: '闭环时为什么很多地标同时改善？', o: ['滤波器把旧数据全部删掉重算', '所有地标都被重新测量了一遍', '协方差里记着它们之间的相关', '过程噪声在闭环时自动变为零'], a: 2, e: '靠非对角项传播。' },
      { q: 'FastSLAM 里一个粒子带着什么？', o: ['全局唯一的一张大协方差矩阵', '传感器的噪声参数和标定值', '一个地标的位置和它的编号', '一条轨迹猜测和它自己的地图'], a: 3, e: '轨迹加各地标的小滤波器。' },
      { q: '数据关联出错对 EKF-SLAM 意味着什么？', o: ['错误信息被融合进去难撤销', '只影响速度不影响估计结果', '地标数量会自动减少一半', '下一次观测会自动撤销错误'], a: 0, e: 'EKF 不保留其他认法。' }
    ],
    drills: [
      { en: R`1D SLAM: robot variance 2 (no landmarks yet). Measure a landmark with R = 0.5. Give the 2x2 covariance.`, q: '一维 SLAM：机器人方差 2。以 R=0.5 测到一个新地标。写出 2×2 协方差。', s: [R`\(\mathrm{Var}(m)=2.5\)，\(\mathrm{Cov}=2\)`], a: '[[2, 2], [2, 2.5]]' },
      { en: R`Continue: the robot moves with Q = 1, then measures m − x again with R = 0.5. Compute S, K and the new covariance.`, q: '接上题：走一步 Q=1，再以 R=0.5 测 m−x。求 S、K、新协方差。', s: [R`\(P=[[3,2],[2,2.5]]\)`, R`\(HP=(-1,\ 0.5)\)，\(S=0.5-(-1)+0.5=2\)`, R`\(K=(-0.5,\ 0.25)\)`, R`\(P-K\,(HP)\)`], a: 'S=2，K=(−0.5, 0.25)，P=[[2.5, 2.25], [2.25, 2.375]]' },
      { en: R`A measurement predicts 4.0 with S = 0.04; the reading is 4.5. Gate d² ≤ 4. Accept?`, q: '预测 4.0，S=0.04，读数 4.5，门限 d²≤4。接受吗？', s: [R`\(d^2=0.25/0.04=6.25\)`], a: '超过门限，不匹配（当新地标或丢弃）' },
      { en: R`Design a pipeline for a robot fetching a cup in an unknown room. Name one method per stage.`, q: '为陌生房间里取杯子的机器人设计流程，每个环节写一种方法。', s: ['定位建图：EKF-SLAM 或粒子版', '底盘规划：波前或 RRT', '机械臂规划：关节空间 RRT-Connect', '避突发障碍：势场或重规划'], a: '感知→估计→规划→执行，循环' }
    ],
    summary: [
      { t: 'SLAM', d: '位姿和地图一起估', f: '' },
      { t: '状态', d: '机器人加地标', f: '3+2M' },
      { t: '新地标', d: '继承机器人不确定性', f: 'P_m=P_x+R' },
      { t: '闭环', d: '相关性让估计一起变好', f: '' },
      { t: '代价', d: 'EKF 版按平方增长', f: 'O(M^2)' },
      { t: '粒子版', d: '轨迹用粒子，地标各自滤波', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 8 章 Kalman Filtering 与第 9 章 Bayesian Methods', t: '读 SLAM 相关小节' },
      { b: 'lavalle', s: '第 12 章', t: '按索引查 SLAM' }
    ]
  });
})();
