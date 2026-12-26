/* IN2138 第 11 章：卡尔曼滤波。链条：两个说法 → 高斯 → 融合公式 → 预测 → 更新 → 一圈圈跑 → 增益 → Q 和 R → 位置和速度 → 手算一步 → 总账 */
(function () {
  const L = LIB_in2138, { seg, fmt, clamp } = LA;
  const memo = {};
  const once = (k, f) => memo[k] || (memo[k] = f());
  /* 一维钟形曲线的画法：横轴是位置，纵轴是可能性 */
  const BV = { x: [-.5, 20.5], y: [-2.2, 8.2] };
  const axis = (g, lo = 0, hi = 20) => { g.line(lo, 0, hi, 0, { c: 'mut', w: 1.5 }); for (let v = lo; v <= hi; v += 5) { g.line(v, 0, v, -.15, { c: 'mut' }); g.text(v, -.6, String(v), { c: 'mut', fs: 12 }); } };
  const bell = (g, mu, v, c, o = {}) => g.path(L.bell(mu, v, 0, 20, 14), Object.assign({ c, w: 3 }, o));
  const tag = (g, mu, v, txt, c, dy = -10) => g.text(mu, 14 / Math.sqrt(2 * Math.PI * v), txt, { c, bold: 1, dy });

  /* 轨道小车仿真：每步走 1，过程噪声方差 Q，测距噪声方差 R；滤波器用 q、r 两个假设值 */
  const sim = (Q, R, q, r, seed, n = 40) => once([Q, R, q, r, seed, n].join(), () => {
    const f = LA.rng(seed), out = []; let tru = 0, x = 0, P = 1;
    for (let k = 1; k <= n; k++) {
      tru += 1 + Math.sqrt(Q) * f.n(); const z = tru + Math.sqrt(R) * f.n();
      const u = L.fuse(x + 1, P + q, z, r); x = u.x; P = u.P; out.push({ k, tru, z, x, P, K: u.K });
    }
    return out;
  });
  const rmse = (Q, R, q, r) => once('rm' + [Q, R, q, r].join(), () => { let ez = 0, ex = 0, m = 0; for (let s = 1; s <= 200; s++) sim(Q, R, q, r, s).slice(5).forEach(d => { ez += (d.z - d.tru) ** 2; ex += (d.x - d.tru) ** 2; m++; }); return [Math.sqrt(ez / m), Math.sqrt(ex / m)]; });
  const trace = (g, D, upto) => {
    const X = k => k / 40 * 20, Y = v => v / 45 * 9.4;
    g.line(0, 0, 20, 0, { c: 'mut' }); g.line(0, 0, 0, 9.4, { c: 'mut' }); g.text(18.5, -.6, '步数', { c: 'mut', fs: 12 }); g.text(1.6, 9.7, '位置', { c: 'mut', fs: 12 });
    const P = D.slice(0, upto); if (!P.length) return;
    g.path([[0, 0]].concat(P.map(d => [X(d.k), Y(d.tru)])), { c: 'mut', w: 2, dash: [6, 5] });
    P.forEach(d => g.dot(X(d.k), Y(d.z), { r: 3, c: 'orange' }));
    g.path([[0, 0]].concat(P.map(d => [X(d.k), Y(d.x)])), { c: 'green', w: 3.5 });
  };
  const TV = { x: [-1, 21], y: [-1.3, 10.3] };

  /* 二维：横轴位置，纵轴速度 */
  const PV = { x: [-3, 7], y: [-1.6, 4] };
  const axes2 = g => { g.line(-3, 0, 7, 0, { c: 'mut' }); g.line(0, -1.6, 0, 4, { c: 'mut' }); g.text(6.4, -.35, '位置', { c: 'mut', fs: 13 }); g.text(.6, 3.7, '速度', { c: 'mut', fs: 13 }); for (let v = -2; v <= 6; v += 2) if (v) g.text(v, -.3, String(v), { c: 'mut', fs: 11 }); for (let v = 1; v <= 3; v++) g.text(-.35, v, String(v), { c: 'mut', fs: 11 }); };
  const blob = (g, m, P, c, fa = .2) => { g.poly(L.ellipse(m, P, 1), { fill: c, fa, c, w: 2.5 }); g.dot(...m, { r: 5, c }); };
  const step2 = (x, P, z, R, q = 0) => {
    const F = [[1, 1], [0, 1]], xp = [x[0] + x[1], x[1]], Pp = L.mm(L.mm(F, P), L.tr(F)); Pp[1][1] += q;
    const S = Pp[0][0] + R, K = [Pp[0][0] / S, Pp[1][0] / S], e = z - xp[0];
    return { xp, Pp, S, K, x: [xp[0] + K[0] * e, xp[1] + K[1] * e], P: [[Pp[0][0] - K[0] * Pp[0][0], Pp[0][1] - K[0] * Pp[0][1]], [Pp[1][0] - K[1] * Pp[0][0], Pp[1][1] - K[1] * Pp[0][1]]] };
  };

  RCI.chapter(11, {
    title: '卡尔曼滤波', en: 'Kalman Filtering',
    intro: {
      need: '平均值、方差（散布的平方）。2×2 矩阵相乘。IN2064 第 3、4 章讲过高斯，IN2106 第 7 章有一维入门。',
      goals: ['融合两个带噪声的测量', '手算一维滤波的预测和更新', '说清增益大小意味着什么', '在二维状态上手算一步']
    },
    steps: [
      {
        sec: 'A 两个数', title: '两把尺子，信谁',
        why: ['前面的规划都假设知道自己在哪。实际上传感器有噪声。', '两个都不准的读数合起来能比任一个都准。', '日常：两个人估同一段距离，取个偏向行家的中间值｜工业现场：激光和编码器同时报位置'],
        q: '两个带噪声的测量怎么合成一个？',
        g: { q: '两个独立传感器量同一距离：甲的方差是 4，乙的方差是 2。按最优办法合起来，结果的方差会怎样？', o: ['等于两者平均 3', '落在 2 和 4 之间', '比乙的方差还小'], a: 2, why: '每多一个独立信息，不确定性只减不增：合成方差是 4/3。' },
        body: R`把每个读数看成"以读数为中心、有一定宽度"的可能性曲线。<b>融合</b>就是两条曲线相乘再归一化：两个都说可能的地方才可能。<br>蓝是甲（读数 8，方差 4），橙是乙（读数 12，方差 2），绿是合成。绿比两条都<b>窄</b>，中心偏向更准的乙。`,
        bodyS: '甲说大概 8 米，乙说大概 12 米，乙一向更靠谱。合起来你会说约 10.7 米，而且比只听任何一个都更有把握。',
        one: '独立信息相乘：更窄，偏向更准的一方。', next: '这条曲线到底是什么形状？',
        scene: '2d', view: BV,
        draw(g, s) {
          axis(g); bell(g, 8, 4, 'blue'); bell(g, 12, 2, 'orange'); tag(g, 8, 4, '甲', 'blue'); tag(g, 12, 2, '乙', 'orange');
          if (s.locked) return; const u = L.fuse(8, 4, 12, 2); bell(g, u.x, u.P, 'green', { w: 4 }); tag(g, u.x, u.P, '合成', 'green');
        },
        info: s => s.locked ? '' : '合成：均值 <b>' + fmt(L.fuse(8, 4, 12, 2).x) + '</b>，方差 <b>' + fmt(4 / 3) + '</b>'
      },
      {
        sec: 'A 两个数', title: '高斯：两个数说清一条曲线',
        why: ['滤波器要在计算机里存下"大概在哪、有多确定"。', '高斯只要两个数。', '日常：说"大概三点，前后五分钟"｜工业现场：定位模块输出位姿和协方差'],
        q: '怎样用最少的数描述不确定？',
        body: R`<b>高斯分布</b> \(\mathcal N(\mu,\sigma^2)\)：<b>均值</b> \(\mu\) 是最可能的位置，<b>方差</b> \(\sigma^2\) 是散布大小，\(\sigma\) 叫标准差。<br>约 68% 的可能落在 \(\mu\pm\sigma\) 内，95% 在 \(\mu\pm2\sigma\) 内。拖两个旋钮：均值平移曲线；方差大，曲线矮而宽（面积总是 1）。`,
        bodyS: '一座小山：山顶在哪是均值，山有多胖是方差。越胖越说不准，山也越矮，因为土的总量不变。',
        one: '均值定位置，方差定宽度。', next: '两条高斯相乘能写成公式吗？',
        knobs: [{ k: 'm', label: '均值 μ', min: 4, max: 16, step: 1, val: 10 }, { k: 'v', label: '方差 σ²', min: 1, max: 9, step: 1, val: 4 }],
        scene: '2d', view: BV,
        draw(g, s) { axis(g); const sd = Math.sqrt(s.v); g.poly([[s.m - sd, 0]].concat(L.bell(s.m, s.v, s.m - sd, s.m + sd, 14), [[s.m + sd, 0]]), { fill: 'blue', fa: .3, c: 'blue', w: 1 }); bell(g, s.m, s.v, 'blue'); g.text(s.m, -1.6, '±σ 约 68%', { c: 'blue', fs: 12 }); },
        info: s => '标准差 σ = <b>' + fmt(Math.sqrt(s.v)) + '</b>　68% 区间 [' + fmt(s.m - Math.sqrt(s.v), 1) + ', ' + fmt(s.m + Math.sqrt(s.v), 1) + ']'
      },
      {
        sec: 'A 两个数', title: '合成公式：按可信度加权',
        why: ['考试要能不靠电脑算出合成结果。', '这就是滤波器更新步的内核。', '日常：加权平均分｜工业现场：多传感器定位按协方差加权'],
        q: '融合结果的均值和方差怎么算？',
        body: R`两个独立高斯读数 \(z_1,z_2\)，方差 \(R_1,R_2\)：<br>\[\frac1{\sigma^2}=\frac1{R_1}+\frac1{R_2},\qquad \mu=\sigma^2\Big(\frac{z_1}{R_1}+\frac{z_2}{R_2}\Big)\]<br>方差的倒数叫<b>信息量</b>：信息量相加，均值按信息量加权。拖乙的读数和方差。`,
        bodyS: '谁说话越有把握，权重越大。把各人的"把握"加起来，就是合起来的把握。',
        one: '信息量相加，按信息量加权平均。', next: '机器人一动，之前的把握还剩多少？',
        ex: { q: R`甲读数 10、方差 4，乙读数 13、方差 2。求合成。`, s: [R`\(1/\sigma^2=1/4+1/2=3/4\)，\(\sigma^2=4/3\)`, R`\(\mu=\frac43(10/4+13/2)=\frac43\cdot9\)`], a: '均值 12，方差 4/3' },
        knobs: [{ k: 'z', label: '乙读数', min: 8, max: 16, step: 1, val: 12 }, { k: 'r', label: '乙方差', min: 1, max: 9, step: 1, val: 2 }],
        scene: '2d', view: BV,
        draw(g, s) { axis(g); const u = L.fuse(8, 4, s.z, s.r); bell(g, 8, 4, 'blue'); bell(g, s.z, s.r, 'orange'); bell(g, u.x, u.P, 'green', { w: 4 }); s.u = u; },
        info: s => s.u ? '甲固定为 8、方差 4。合成均值 <b>' + fmt(s.u.x) + '</b>　方差 <b>' + fmt(s.u.P) + '</b>' : ''
      },
      {
        sec: 'B 滤一圈', title: '走一步：把握变少',
        why: ['机器人在动，上一刻的位置估计要跟着移。', '轮子打滑让移动本身也不准。', '日常：蒙眼走十步后，对自己在哪更没底｜工业现场：里程计误差随距离累积'],
        q: '运动之后，估计和方差怎样变？',
        body: R`<b>预测</b>（prediction）：命令走 \(u\)，实际会有<b>过程噪声</b>，方差 \(Q\)。<br>\[x^-=x+u,\qquad P^-=P+Q\]<br>\(x\) 是估计，\(P\) 是它的方差，上标减号表示"还没看传感器"。看读数之前的这份估计叫<b>先验</b>（prior）。曲线<b>平移并变胖</b>。拖 \(u\) 和 \(Q\)。`,
        bodyS: '你估自己在门口，闭眼往前走两步。现在估计往前挪两步，但心里更没数了，范围画大一圈。',
        one: '预测：均值加控制，方差加 Q。', next: '这时来了一个读数呢？',
        ex: { q: R`\(x=10,P=4\)，前进 2，\(Q=1\)。`, s: [R`\(x^-=12\)`, R`\(P^-=5\)`], a: '12，方差 5' },
        knobs: [{ k: 'u', label: '命令 u', min: 0, max: 8, step: 1, val: 4 }, { k: 'q', label: '过程噪声 Q', min: 0, max: 8, step: 1, val: 3 }],
        scene: '2d', view: BV,
        draw(g, s, t) { const k = seg(t, .5, 2); axis(g); bell(g, 6, 2, 'blue', { dash: [6, 5], w: 2 }); bell(g, 6 + s.u * k, 2 + s.q * k, 'purple', { w: 4 }); tag(g, 6, 2, '之前', 'blue'); g.text(6 + s.u, -1.6, '预测', { c: 'purple', bold: 1 }); },
        info: s => 'x⁻ = 6 + ' + s.u + ' = <b>' + (6 + s.u) + '</b>　P⁻ = 2 + ' + s.q + ' = <b>' + (2 + s.q) + '</b>'
      },
      {
        sec: 'B 滤一圈', title: '看一眼：往读数靠多少',
        why: ['传感器读数和预测通常对不上。', '差距按比例采纳，比例由两边方差决定。', '日常：导航说你在路东，但你记得刚走在路西，折中｜工业现场：激光匹配结果修正里程计'],
        q: '拿到读数 \(z\) 后怎么改估计？',
        body: R`<b>更新</b>（update），\(z\) 的噪声方差 \(R\)：<br>\[K=\frac{P^-}{P^-+R},\qquad x=x^-+K(z-x^-),\qquad P=(1-K)P^-\]<br>看过读数之后的估计叫<b>后验</b>（posterior）。<br>\(z-x^-\) 叫<b>新息</b>（innovation）：读数比预期多出多少。\(K\) 叫<b>卡尔曼增益</b>，在 0 和 1 之间。这和上面的融合公式是同一件事。`,
        bodyS: '你本来猜 12，仪器说 15。两边一样靠谱就取中间 13.5；你更靠谱就偏向 12；仪器更靠谱就偏向 15。',
        one: '新息乘增益加到预测上，方差缩小。', next: '一步步循环下去会怎样？',
        ex: { q: R`接上题：\(x^-=12,P^-=5\)，读数 \(z=15\)，\(R=5\)。`, s: [R`\(K=5/10=0.5\)`, R`\(x=12+0.5\times3=13.5\)`, R`\(P=0.5\times5=2.5\)`], a: 'x = 13.5，P = 2.5' },
        knobs: [{ k: 'r', label: '传感器方差 R', min: 1, max: 20, step: 1, val: 5 }],
        scene: '2d', view: BV,
        draw(g, s) { const u = L.fuse(12, 5, 15, s.r); axis(g); bell(g, 12, 5, 'purple'); bell(g, 15, s.r, 'orange'); bell(g, u.x, u.P, 'green', { w: 4 }); tag(g, 12, 5, '预测', 'purple', -8); g.text(15, -1.6, '读数 15', { c: 'orange', bold: 1 }); s.u = u; },
        info: s => s.u ? 'K = 5/(5+' + s.r + ') = <b>' + fmt(s.u.K) + '</b>　x = ' + fmt(s.u.x) + '　P = ' + fmt(s.u.P) : ''
      },
      {
        sec: 'B 滤一圈', title: '一圈一圈转下去',
        why: ['滤波器就是预测、更新不停循环。', '只需保存 x 和 P，不用保存历史读数。', '日常：边走边看路牌，随时修正位置感｜工业现场：控制周期里每拍执行一次'],
        q: '一直滤下去，不确定性会到哪里？',
        g: { q: '机器人一直走、一直测，运动和传感器噪声的大小都不变。估计的方差 P 长期会怎样？', o: ['降到某个正值后稳住', '先下降然后无限增大', '一路下降直到变成零'], a: 0, why: '每步预测加进 Q，更新又压下去，两者平衡在一个正值上。' },
        body: R`灰虚线是真实位置，橙点是读数（方差 4），绿线是估计。过程噪声方差 0.25。<br>每步 \(P^-=P+0.25\)，再更新缩小。约几步后 \(P\) 稳定在 <b>0.88</b>，不管开始多大。200 个种子实测：直接用读数误差均方根约 2.0，滤波后约 0.95。`,
        bodyS: '边走边看模糊的里程牌。你不会百分之百确定，因为每走一步又添一点不确定；但把握很快稳定在一个水平，比单看里程牌好得多。',
        one: '有过程噪声时，方差趋于一个正的稳定值。', next: '增益的大小说明了什么？',
        knobs: [{ type: 'chips', k: 'seed', label: '随机种子', opts: [[1, '1'], [2, '2'], [3, '3']], val: 1 }],
        scene: '2d', view: TV,
        draw(g, s, t) {
          if (s.locked) { trace(g, sim(.25, 4, .25, 4, 1), 0); g.dot(0, 0, { r: 7, c: 'green' }); g.text(10, 5, '40 步', { c: 'mut', bold: 1 }); return; }
          const D = sim(.25, 4, .25, 4, s.seed), n = Math.round(40 * seg(t, .2, 4)); trace(g, D, n); s.st = D[Math.max(0, n - 1)];
        },
        info: s => s.locked || !s.st ? '' : '第 ' + s.st.k + ' 步：P = <b>' + fmt(s.st.P) + '</b>　K = ' + fmt(s.st.K) + '<br>200 个种子的误差均方根：读数 ' + fmt(rmse(.25, 4, .25, 4)[0]) + '，滤波 <b>' + fmt(rmse(.25, 4, .25, 4)[1]) + '</b>'
      },
      {
        sec: 'C 调参', title: '增益：听谁的',
        why: ['增益是滤波器行为的总开关。', '看它一眼就知道系统信模型还是信传感器。', '日常：固执的人 K 小，耳根软的人 K 大｜工业现场：调滤波器主要就是调它'],
        q: '\(K\) 接近 0 或接近 1 各是什么情况？',
        body: R`\(K=P^-/(P^-+R)\)。<br>传感器很糟（\(R\) 大）：\(K\to0\)，几乎只信预测。<br>传感器极好（\(R\to0\)）或自己很没底（\(P^-\) 大）：\(K\to1\)，几乎照抄读数。<br>拖 \(R\) 看曲线上的点。`,
        bodyS: '仪器很差时，看一眼也不改主意；仪器极准时，立刻按它说的改。自己越心虚，越愿意听别人的。',
        one: 'K 是"对读数的信任比例"。', next: '可 Q 和 R 是谁给的？',
        knobs: [{ k: 'p', label: '预测方差 P⁻', min: 1, max: 9, step: 1, val: 4 }, { k: 'r', label: '传感器方差 R', min: 0, max: 36, step: 2, val: 4 }],
        scene: '2d', view: { x: [-1.4, 11], y: [-1, 6.4] },
        draw(g, s) { const X = r => r / 36 * 10, Y = k => k * 5; g.line(0, 0, 10, 0, { c: 'mut' }); g.line(0, 0, 0, 5, { c: 'mut' }); g.text(-.6, 5, '1', { c: 'mut' }); g.text(-.6, 2.5, '0.5', { c: 'mut' }); g.text(-.6, 0, '0', { c: 'mut' }); g.text(10, -.6, 'R = 36', { c: 'mut', fs: 12 }); g.text(1, 5.6, '增益 K', { c: 'mut', fs: 13 }); g.path(LA.range(73, i => [X(i / 2), Y(s.p / (s.p + i / 2))]), { c: 'blue', w: 4 }); g.dot(X(s.r), Y(s.p / (s.p + s.r)), { r: 8, c: 'orange', ring: 'white' }); },
        info: s => 'K = ' + s.p + '/(' + s.p + '+' + s.r + ') = <b>' + fmt(s.p / (s.p + s.r)) + '</b>'
      },
      {
        sec: 'C 调参', title: 'Q 和 R 填错了会怎样',
        why: ['实际中噪声大小要靠标定和试。', '填错了滤波器照样运行，只是变差。', '日常：高估自己记性的人不爱查地图｜工业现场：调试时看新息是否长期偏大'],
        q: '滤波器里的 \(Q,R\) 和真实值不一致，有什么后果？',
        body: R`真实 \(Q=0.25,R=4\)。\(R\) 用静止时反复读数的方差估；\(Q\) 常按经验调。切换滤波器<b>以为</b>的值：<br><b>Q 太小</b>：过分自信，反应迟钝，偏了很久纠不回来。<br><b>Q 太大</b>：几乎照抄读数，噪声全进来了。<br>误差数字是 200 个种子的实测。`,
        bodyS: '太自负，事实变了也不肯改口；太没主见，别人随口一句就跟着晃。调参就是在两者间找位置。',
        one: 'Q 过小迟钝，过大跟着噪声抖。', next: '要是还想估速度呢？',
        knobs: [{ type: 'chips', k: 'q', label: '滤波器用的 Q', opts: [[.001, '0.001'], [.25, '0.25（正确）'], [25, '25']], val: .001 }],
        scene: '2d', view: TV,
        draw(g, s) { const D = sim(.25, 4, s.q, 4, 3); trace(g, D, 40); s.st = rmse(.25, 4, s.q, 4); },
        info: s => s.st ? '误差均方根：读数 ' + fmt(s.st[0]) + '，滤波 <b>' + fmt(s.st[1]) + '</b>' : ''
      },
      {
        sec: 'D 二维', title: '只量位置的传感器',
        why: ['机器人状态通常不止一个数。', '变量之间的关联让一个测量改到多个量。', '日常：知道几点出门、现在到哪，就能推出走多快｜工业现场：只有位置传感器却要控制速度'],
        q: '只测位置，速度估计会被修正吗？',
        g: { q: '状态是位置和速度。传感器只量位置。更新时，速度的估计值会变吗？', o: ['不变，没量到就不会动', '数值不变，只是把握变大', '会变，靠二者之间的关联'], a: 2, why: '预测让位置和速度相关：位置比预期靠前，多半是速度比以为的大。' },
        body: R`状态 \(x=(p,v)\)，不确定性用<b>协方差矩阵</b> \(P\)：对角是各自方差，非对角是<b>协方差</b>（一起偏大的倾向）。画面是"一个标准差"椭圆。<br>预测 \(p^-=p+v\) 之后，椭圆<b>斜了</b>：位置偏大往往伴随速度偏大。于是读到位置，两个量一起改。`,
        bodyS: '两个量绑在一根橡皮筋上：走得快的人此刻应该更靠前。发现他比预计靠前，你自然也会调高对他速度的猜测。',
        one: '协方差非零，测一个能改另一个。', next: '这一步能手算吗？',
        knobs: [{ type: 'chips', k: 'ph', label: '阶段', opts: [[0, '之前'], [1, '预测后'], [2, '更新后']], val: 2 }],
        scene: '2d', view: PV,
        draw(g, s) {
          const u = step2([0, 1], [[1, 0], [0, 1]], 3, 2); axes2(g);
          if (s.locked) { blob(g, u.xp, u.Pp, 'purple'); g.line(3, -1.4, 3, 3.6, { c: 'orange', w: 2, dash: [6, 5] }); g.text(3, 3.8, '位置读数 3', { c: 'orange', bold: 1 }); return; }
          blob(g, [0, 1], [[1, 0], [0, 1]], 'blue', s.ph === 0 ? .25 : .05); if (s.ph >= 1) blob(g, u.xp, u.Pp, 'purple', s.ph === 1 ? .25 : .08); if (s.ph === 2) { g.line(3, -1.4, 3, 3.6, { c: 'orange', w: 2, dash: [6, 5] }); g.text(3, 3.8, '位置读数 3', { c: 'orange', bold: 1 }); blob(g, u.x, u.P, 'green', .3); }
        },
        info: s => { if (s.locked) return ''; const u = step2([0, 1], [[1, 0], [0, 1]], 3, 2), m = [[0, 1], u.xp, u.x][s.ph]; return '位置 <b>' + fmt(m[0]) + '</b>　速度 <b>' + fmt(m[1]) + '</b>'; }
      },
      {
        sec: 'D 二维', title: '手算一步',
        why: ['考试要能在 2×2 上走完一轮。', '公式和一维一一对应。', '日常：按固定步骤报税｜工业现场：嵌入式代码就是这几行矩阵运算'],
        q: '矩阵形式的卡尔曼滤波怎么算？',
        body: R`\[x^-=Fx,\quad P^-=FPF^T+Q\]\[S=HP^-H^T+R,\quad K=P^-H^TS^{-1}\]\[x=x^-+K(z-Hx^-),\quad P=(I-KH)P^-\]<br>\(F\) 把旧状态推到下一刻，\(H\) 从状态里取出传感器能看到的部分。只测位置时 \(H=(1\ 0)\)，\(S\) 是一个数。`,
        bodyS: '五行：推状态、推不确定度、算新息的不确定度、算增益、修正。只测一个量时，除法就是普通除法。',
        one: '预测两行，更新三行。', next: '这套公式靠哪些假设？',
        hard: R`控制量作为已知项加在 \(x^-=Fx+Bu\) 里。\(T\) 表示转置（行列互换）。线性高斯时该滤波器给出后验的精确均值和协方差。`,
        ex: {
          q: R`\(x=(0,1)^T\)，\(P=I\)，\(F=\begin{pmatrix}1&1\\0&1\end{pmatrix}\)，\(Q=0\)，只测位置，\(R=2\)，\(z=3\)。`,
          s: [R`\(x^-=(1,1)\)，\(P^-=\begin{pmatrix}2&1\\1&1\end{pmatrix}\)`, R`\(S=2+2=4\)，\(K=(2/4,\ 1/4)^T\)`, R`新息 \(3-1=2\)，\(x=(1,1)+(1,0.5)\)`, R`\(P=P^--K\,(2\ \ 1)\)`], a: 'x = (2, 1.5)，P = [[1, 0.5], [0.5, 0.75]]'
        },
        knobs: [{ k: 'z', label: '读数 z', min: -1, max: 5, step: .5, val: 3, fmt: v => fmt(v, 1) }, { k: 'r', label: '方差 R', min: .5, max: 8, step: .5, val: 2, fmt: v => fmt(v, 1) }],
        scene: '2d', view: PV,
        draw(g, s) { const u = step2([0, 1], [[1, 0], [0, 1]], s.z, s.r); axes2(g); blob(g, u.xp, u.Pp, 'purple', .1); g.line(s.z, -1.4, s.z, 3.6, { c: 'orange', w: 2, dash: [6, 5] }); blob(g, u.x, u.P, 'green', .3); s.u = u; },
        info: s => s.u ? 'S = ' + fmt(s.u.S, 1) + '　K = (' + fmt(s.u.K[0]) + ', ' + fmt(s.u.K[1]) + ')<br>x = (<b>' + fmt(s.u.x[0]) + '</b>, <b>' + fmt(s.u.x[1]) + '</b>)' : ''
      },
      {
        sec: 'D 二维', title: '它靠什么才这么好用',
        why: ['用对地方才可靠。', '下一章要处理它不适用的情形。', '日常：直尺量不了弯路｜工业现场：转向机器人几乎都要用扩展版'],
        q: '卡尔曼滤波要求什么？',
        body: R`<table><tr><th>假设</th><th>不满足时</th></tr><tr><td>运动和测量是线性的</td><td>EKF、UKF（第 12 章）</td></tr><tr><td>噪声是高斯、零均值</td><td>有偏差要先标定</td></tr><tr><td>只有一个"峰"</td><td>贝叶斯、粒子滤波（第 13 章）</td></tr><tr><td>Q、R 大致知道</td><td>标定和调参</td></tr></table>满足时，它是平均平方误差最小的估计，而且每步计算量固定。`,
        bodyS: '它像一把很快的刀，只切得了直的东西：直线运动、对称的误差、单一的猜测。弯的、多个猜测的，要换工具。',
        one: '线性、高斯、单峰时最优且高效。', next: '运动和测量是弯的怎么办？',
        scene: '2d', view: TV,
        draw(g, s, t) { const D = sim(.25, 4, .25, 4, 2); trace(g, D, Math.round(40 * seg(t, .2, 4))); }
      }
    ],
    quiz: [
      { q: '两个方差都是 6 的独立读数融合后，方差是多少？', o: ['3', '12', '6', '2'], a: 0, e: '1/6+1/6=1/3。' },
      { q: '预测步骤里方差为什么增大？', o: ['控制命令被放大了两倍', '增益在这一步接近于一', '传感器给出了新读数', '运动本身带有过程噪声'], a: 3, e: 'P⁻=P+Q。' },
      { q: '传感器噪声方差 R 趋于无穷大时，增益怎样？', o: ['变成负数反向修正', '趋于二分之一左右', '趋于零，不理读数', '趋于一，照抄读数'], a: 2, e: 'K=P/(P+R)。' },
      { q: '只测位置为什么能修正速度？', o: ['速度就是位置乘上增益', '传感器内部会自动求导', '协方差矩阵里两者相关', '过程噪声直接加在速度'], a: 2, e: '靠非对角元。' },
      { q: '滤波器里 Q 设得远小于真实值，表现如何？', o: ['每步都完全照抄传感器读数', '过分相信模型而反应迟钝', '方差会不断增大直到发散', '估计跟着读数剧烈抖动'], a: 1, e: 'P 被压得过小，增益偏低。' },
      { q: '下面哪种情形直接套用线性卡尔曼滤波不合适？', o: ['匀速小车加位置传感器', '按角度测量远处的灯塔', '水箱液位加线性流量计', '两支温度计量同一水温'], a: 1, e: '角度与位置是非线性关系。' }
    ],
    drills: [
      { en: R`Position estimate x = 5, P = 3. The robot moves u = 4 with Q = 1. A sensor reads z = 11 with R = 4. Compute prediction and update.`, q: '估计 x=5、P=3。前进 u=4，Q=1。读数 z=11，R=4。算预测和更新。', s: [R`\(x^-=9,\ P^-=4\)`, R`\(K=4/8=0.5\)`, R`\(x=9+0.5\times2=10\)，\(P=2\)`], a: 'x = 10，P = 2' },
      { en: R`Fuse two range sensors: z1 = 20 (variance 9), z2 = 24 (variance 3).`, q: '融合两个测距：20（方差 9）、24（方差 3）。', s: [R`\(1/\sigma^2=1/9+3/9=4/9\)`, R`\(\mu=\frac94(20/9+8)=\frac{20}{4}+18\)`], a: '均值 23，方差 2.25' },
      { en: R`State (p, v) = (2, 0), P = diag(2, 2), F = [[1,1],[0,1]], Q = 0. Position sensor R = 4 reads z = 6. One full step.`, q: '状态 (2,0)，P=对角(2,2)，F=[[1,1],[0,1]]，Q=0，位置传感器 R=4 读到 6。走一步。', s: [R`\(x^-=(2,0)\)，\(P^-=\begin{pmatrix}4&2\\2&2\end{pmatrix}\)`, R`\(S=8\)，\(K=(0.5,0.25)^T\)`, R`新息 4，\(x=(4,1)\)`, R`\(P=P^--K\,(4\ \ 2)\)`], a: 'x = (4, 1)，P = [[2, 1], [1, 1.5]]' },
      { en: R`With Q = 0 and a static robot, what happens to P after n readings of variance R, starting from a very uncertain prior?`, q: '机器人静止且 Q=0，先验极不确定。读 n 次（方差 R）后 P 大约是多少？', s: ['信息量逐次相加', R`\(1/P\approx n/R\)`], a: 'P ≈ R/n，趋于零（没有过程噪声时）' }
    ],
    summary: [
      { t: '融合', d: '信息量相加', f: '1/\\sigma^2=1/R_1+1/R_2' },
      { t: '预测', d: '移动均值，加大方差', f: 'P^-=FPF^T+Q' },
      { t: '增益', d: '对读数的信任', f: 'K=P^-H^T(HP^-H^T+R)^{-1}' },
      { t: '更新', d: '按新息修正', f: 'x=x^-+K(z-Hx^-)' },
      { t: '关联', d: '协方差让测一个改一个', f: '' },
      { t: '前提', d: '线性、高斯、单峰', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 8 章 Kalman Filtering', t: '读线性卡尔曼滤波和它的推导' },
      { b: 'lavalle', s: '第 11 章', t: '按索引查 Kalman filter' }
    ]
  });
})();
