/* ED160028 第 13 章：关节空间控制 */
(function () {
  const { fmt, rad, deg, range, add, sub, scale, dot, norm, clamp, mul, solve } = LA, PI = Math.PI, B = window.LIB_ed160028;
  const D = v => v + '°', P0 = Object.assign({}, B.P, { g: 0 }), PM = m => Object.assign({}, B.P, { m1: m, m2: m });
  const quint = z => z <= 0 ? [0, 0, 0] : z >= 1 ? [1, 0, 0] : [z ** 3 * (10 - 15 * z + 6 * z * z), 30 * z * z * (1 - z) ** 2, 60 * z * (1 - z) * (1 - 2 * z)];
  /* 时间当作最后一个状态一起积分，参考轨迹才对得准 */
  const simT = (f, x0, T, h = .005, ev = 2) => B.sim(x => [...f(x, x[x.length - 1]), 1], [...x0, 0], T, h, ev);
  const one = (g, x, y, q, L, o = {}) => { const e = [x + L * Math.cos(q), y + L * Math.sin(q)]; if (!o.a) g.dot(x, y, { r: 13, c: 'gray' }); g.line(x, y, ...e, { c: o.c || 'blue', w: o.w || 11, a: o.a, dash: o.dash }); if (!o.a) { g.dot(x, y, { r: 7, c: 'orange', ring: 'white' }); g.dot(...e, { r: 11, c: o.tc || 'purple', ring: 'white' }); } return e; };
  /* 双连杆的参考轨迹与四种控制器 */
  const W = 2 * PI / 2.4, des = t => ({ q: [rad(20) + rad(35) * Math.sin(W * t), rad(60) + rad(40) * Math.sin(W * t + .6)], w: [rad(35) * W * Math.cos(W * t), rad(40) * W * Math.cos(W * t + .6)], a: [-rad(35) * W * W * Math.sin(W * t), -rad(40) * W * W * Math.sin(W * t + .6)] });
  const pd = (q, w, d, wn) => [4, 1].map((m, i) => m * wn * wn * (d.q[i] - q[i]) + 2 * m * wn * (d.w[i] - w[i]));
  const CTL = {
    pd: (q, w, d, wn) => pd(q, w, d, wn), pdg: (q, w, d, wn, Pm) => add(pd(q, w, d, wn), B.dyn2(q, w, Pm).g),
    ff: (q, w, d, wn, Pm) => { const Z = B.dyn2(d.q, d.w, Pm); return add(pd(q, w, d, wn), add(mul(Z.M, d.a), add(Z.c, Z.g))); },
    ct: (q, w, d, wn, Pm) => { const Z = B.dyn2(q, w, Pm), v = [0, 1].map(i => d.a[i] + wn * wn * (d.q[i] - q[i]) + 2 * wn * (d.w[i] - w[i])); return add(mul(Z.M, v), add(Z.c, Z.g)); }
  };
  const track = (c, m, wn) => { const d = des(0), Pm = PM(m); return simT((x, t) => { const q = [x[0], x[1]], w = [x[2], x[3]]; return [...w, ...B.acc2(q, w, CTL[c](q, w, des(t), wn, Pm), B.P)]; }, [...d.q, ...d.w], 4.8, .01, 1); };
  const box = (g, x, y, w, h, tx, c, o = {}) => { g.rect(x - w / 2, y - h / 2, w, h, { fill: c, fa: .18, c, w: o.w || 2 }); g.text(x, y + (o.sub ? h * .16 : 0), tx, { bold: 1, bg: false, c: 'ink', fs: 14.5 }); if (o.sub) g.text(x, y - h * .24, o.sub, { bg: false, c: 'mut', fs: 12 }); };

  RCI.chapter(13, {
    title: '关节空间控制', en: 'Regelung im Gelenkraum / Joint Space Control',
    intro: { need: R`运动方程 \(\mathbf M\ddot{\mathbf q}+\mathbf h=\boldsymbol\tau\)（第 7–9 章），固有频率 \(\omega=\sqrt{k/m}\)（第 9 章），轨迹 \(\mathbf q_d(t)\)（第 11 章）。`, goals: ['说清前馈和反馈各管什么', '会按固有频率和阻尼比算 PD 增益', '画出串级控制的三个环，说出为什么里层要更快', '解释增益为什么不能无限大', '比较分散式与集中式控制，会算一步计算力矩'] },
    steps: [
      {
        sec: 'A 单个关节', title: '规划好了，为什么还需要控制',
        g: { q: '按模型算好每一刻的力矩，照着放给电机，不看实际位置。工件比模型里重了 10%。手臂最后会怎样？', o: ['低约 10%，然后停住', '差一点点，照样到位', '越偏越远，最后倒下去'], a: 2, why: '重力没被抵消干净，手臂往下加速；一偏离，算好的力矩更不对了。没人看着实际位置，偏差只会越积越大。' },
        why: ['第 9 章能算出力矩，但模型总有误差：摩擦、工件重量、电压波动。', '这一章要解决的是：怎样让手臂真正走到该到的地方。', '日常：照着菜谱上写的时间烤面包｜工业现场：每个关节的伺服驱动器里都跑着控制程序'],
        q: '力矩都算好了，照着放给电机就行了吗？',
        body: R`两种给力矩的办法：<ul><li><b>开环 / 前馈</b>（Steuerung / Vorsteuerung, feedforward）：按模型提前算好，\(\boldsymbol\tau=\mathbf M\ddot{\mathbf q}_d+\mathbf h\)。反应快，但发现不了误差</li><li><b>闭环 / 反馈</b>（Regelung, feedback）：测出实际值 \(q\)，和期望值 \(q_d\) 相减，得<b>控制误差</b>（Regelabweichung, control error）\[e=q_d-q\]再按 \(e\) 决定补多少力矩</li></ul>实际系统两者都用：前馈出大头，反馈修小差。注意德语里 Steuerung 指开环，Regelung 指闭环，考试常考这个区别。`,
        bodyS: '倒水：闭着眼睛按"数三秒"倒，杯子大小一变就洒，这是开环；睁眼看着水面，快满了就收手，这是<b>反馈</b>。<br>把工件调重一点点，比较两种方式。',
        one: '前馈按模型先出力，反馈看着误差来补。', next: '误差出现后，该补多大的力矩？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'md', label: '方式', opts: [['o', '开环'], ['c', '加上反馈']], val: 'o' }, { k: 'dm', label: '工件比模型重', min: 0, max: 30, step: 2, val: 10, fmt: v => v + '%' }],
        draw(g, s, t) { const ref = u => { const [Q, V, A] = quint(clamp(u / 1.5, 0, 1)); return [rad(-30) + rad(90) * Q, rad(90) * V / 1.5, rad(90) * A / 2.25]; }, S = B.memo(s, 'S', [s.md, s.dm], () => simT((x, u) => { const [d, v, a] = ref(u), m = 1 + s.dm / 100, tau = a + 9.81 * Math.cos(d) + (s.md === 'c' ? 100 * (d - x[0]) + 20 * (v - x[1]) : 0); return [x[1], (tau - m * 9.81 * Math.cos(x[0]) - .5 * x[1] * (s.md === 'o' ? .3 : 0)) / m]; }, [rad(-30), 0], 3)), u = s.locked ? 0 : t % 4, z = B.at(S, u), A = g.panel(0, 0, .5, 1, { x: [-1.4, 1.4], y: [-1.35, 1.35], free: false, title: '虚影是期望位置' }); one(A, 0, 0, ref(u)[0], 1, { a: .3, c: 'green' }); one(A, 0, 0, z.x[0], 1); B.plot(g, [.52, .1, 1, .9], { title: '角度 / °', x: [0, 3], y: [-200, 100], xt: [0, 1, 2, 3], yt: [-180, -90, 0, 90], xl: '时间 / s', now: Math.min(u, 3), legend: [['期望', 'green'], ['实际', 'blue']], series: [{ f: q => deg(ref(q)[0]), c: 'green', w: 3 }, ...(s.locked ? [] : [{ pts: S.map(p => [p.t, clamp(deg(p.x[0]), -200, 100)]), c: 'blue', w: 3, to: Math.min(u, 3) }])] }); s.o = deg(ref(9)[0] - S[S.length - 1].x[0]); },
        info: s => s.o != null && !s.locked ? `3 秒末的误差：<b>${fmt(s.o, 1)}°</b>` : ''
      },
      {
        sec: 'A 单个关节', title: 'PD 控制：虚拟的弹簧和阻尼器',
        why: ['反馈要有一条规则：误差多大，力矩给多大。', 'PD 只有两个数要调，却是绝大多数机器人关节的核心。', '日常：门上的闭门器，弹簧把门拉回去，油缸让它别撞上｜工业现场：示教软件里的"刚度、阻尼"参数就是这两个增益'],
        q: '用什么规则把误差变成力矩？',
        body: R`<b>PD 控制</b>（Proportional-Differential）：\[\tau=k_p\,(q_d-q)+k_d\,(\dot q_d-\dot q)\]\(k_p\) 是<b>比例增益</b>，单位 N·m/rad，等于一根<b>虚拟扭簧</b>的刚度：偏多少，按比例往回拉。\(k_d\) 是<b>微分增益</b>，单位 N·m·s/rad，等于一个<b>虚拟阻尼器</b>：按速度差刹车，消掉振荡。<br>只有 P 没有 D，关节像弹簧上的重物，会来回晃个不停。速度可以由编码器读数相减得到，但噪声会被放大，通常要滤波。`,
        bodyS: '在手臂和目标之间绑一根<b>看不见的橡皮筋</b>（P），再把手臂泡进<b>蜂蜜</b>里（D）。橡皮筋把它拉过去，蜂蜜让它别来回晃。<br>甩动绿色目标，再把阻尼调到 0 试试。',
        one: R`\(k_p\) 是虚拟弹簧，\(k_d\) 是虚拟阻尼器。`, next: '两个数怎么配，才能又快又不晃？',
        mis: R`误区："\(k_d\) 越大越稳"。过大时关节像陷在泥里，慢得要命，还会放大速度噪声。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '甩动绿色目标',
        knobs: [{ k: 'kp', label: R`\(k_p\)`, min: 10, max: 400, step: 10, val: 100, unit: ' N·m/rad' }, { k: 'kd', label: R`\(k_d\)`, min: 0, max: 80, step: 1, val: 6, unit: ' N·m·s/rad' }],
        init(s) { s.p = [.55, 1.05]; s.q = 0; s.w = 0; s.H = []; s.T = 0; },
        draw(g, s, t, dt) { const qd = Math.atan2(s.p[1], s.p[0]), n = 16, h = clamp(dt || 0, 0, .05) / n; let tp = 0, td = 0; range(n, () => { tp = s.kp * (qd - s.q); td = -s.kd * s.w; s.w += h * (tp + td) / 2; s.q += h * s.w; }); s.T += h * n; if (h > 0) s.H.push([s.T, deg(qd), deg(s.q)]); while (s.H.length && s.H[0][0] < s.T - 5) s.H.shift(); const A = g.panel(0, 0, .5, 1, { x: [-.5, 1.6], y: [-1.5, 1.5], free: false, title: '水平面内，惯量 J = 2 kg·m²' }); one(A, 0, 0, qd, 1, { a: .3, c: 'green' }); const e = [Math.cos(s.q), Math.sin(s.q)], f = [Math.cos(qd), Math.sin(qd)], v = sub(f, e), L = norm(v); if (L > .02) { const m = [-v[1] / L, v[0] / L]; A.path(range(23, i => add(add(e, v, i / 22), m, i < 3 || i > 19 ? 0 : (i % 2 ? .05 : -.05))), { c: 'orange', w: 2.5 }); } one(A, 0, 0, s.q, 1); A.handle('q', s.p, { c: 'green', r: 11, label: '目标', min: [.15, -1.3], max: [1.45, 1.3] }); const a = Math.max(0, s.T - 5); B.plot(g, [.52, .1, 1, .9], { title: '最近 5 秒的角度 / °', x: [a, a + 5], y: [-100, 100], xt: [], yt: [-90, -45, 0, 45, 90], legend: [['目标', 'green'], ['实际', 'blue']], series: s.H.length > 1 ? [{ pts: s.H.map(z => [z[0], z[1]]), c: 'green', w: 2.5 }, { pts: s.H.map(z => [z[0], clamp(z[2], -100, 100)]), c: 'blue', w: 3 }] : [] }); s.o = [tp, td, s.kd / 2 / Math.sqrt(2 * s.kp)]; },
        info: s => s.o ? `P 部分 ${fmt(s.o[0], 0)} N·m，D 部分 ${fmt(s.o[1], 0)} N·m，阻尼比 <b>${fmt(s.o[2])}</b>` : ''
      },
      {
        sec: 'A 单个关节', title: '用固有频率和阻尼比来调',
        why: ['直接试两个增益，换一个关节又要重试。', '换成"多快"和"多稳"两个直观的量，一次算出增益。', '日常：汽车悬架太软会一直颠，太硬又硌人，中间那档最舒服｜工业现场：伺服调试软件让你填"带宽"和"阻尼"，由它换算增益'],
        q: R`\(k_p\)、\(k_d\) 有没有公式可以算？`,
        body: R`惯量 \(J\) 的关节，目标不动：\(J\ddot q=k_p(q_d-q)-k_d\dot q\)。整理成标准的二阶系统：\[\ddot e+2D\omega_n\,\dot e+\omega_n^2\,e=0\]对照系数：\[\boxed{k_p=J\,\omega_n^2,\qquad k_d=2DJ\,\omega_n}\]\(\omega_n\) 是固有频率（Eigenfrequenz），决定<b>多快</b>；\(D\) 是<b>阻尼比</b>（Dämpfungsgrad, damping ratio），决定<b>晃不晃</b>：\(D\lt1\) 会冲过头，\(D=1\) 是<b>临界阻尼</b>（aperiodischer Grenzfall, critical damping），最快又不过冲；\(D\gt1\) 变慢。过冲比例 \(e^{-\pi D/\sqrt{1-D^2}}\)。机器人多取 \(D\approx1\)，免得撞上工件。`,
        bodyS: '弹簧门：阻尼太小，门来回摆好几下（会夹到人）；太大，半天关不上；<b>刚刚好</b>的那一档，一次关严不回弹。<br>先只动阻尼比，再只动固有频率：前者改形状，后者只改快慢。',
        one: R`\(k_p=J\omega_n^2\)，\(k_d=2DJ\omega_n\)；机器人取 \(D\approx1\)。`, next: '有外力一直压着，PD 能回到原位吗？',
        ex: { q: R`关节惯量 \(J=2\) kg·m²，要求 \(\omega_n=10\) rad/s。求 \(D=1\) 的增益；若 \(k_d\) 减半，过冲多少？`, s: [R`\(k_p=2\times10^2\)`, R`\(k_d=2\times1\times2\times10\)`, R`\(k_d\) 减半 → \(D=0.5\)：\(e^{-\pi\cdot0.5/0.866}=e^{-1.814}\)`], a: '200 N·m/rad，40 N·m·s/rad；过冲 16.3%' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'D', label: R`阻尼比 \(D\)`, min: .1, max: 2, step: .05, val: .3 }, { k: 'wn', label: R`\(\omega_n\)`, min: 4, max: 20, step: 1, val: 10, unit: ' rad/s' }],
        draw(g, s, t) { const f = (z, d) => { const a = d * s.wn, r = d * d - 1; if (Math.abs(r) < 1e-4) return 1 - Math.exp(-a * z) * (1 + a * z); if (r < 0) { const b = s.wn * Math.sqrt(-r); return 1 - Math.exp(-a * z) * (Math.cos(b * z) + a / b * Math.sin(b * z)); } const b = s.wn * Math.sqrt(r); return 1 - .5 * ((1 + a / b) * Math.exp((b - a) * z) + (1 - a / b) * Math.exp((-b - a) * z)); }, u = t % 3, A = g.panel(0, 0, .4, 1, { x: [-.4, 1.4], y: [-1.3, 1.4], free: false, title: '目标跳了 45°' }); one(A, 0, 0, rad(45), 1, { a: .3, c: 'green' }); one(A, 0, 0, rad(45) * f(Math.min(u, 2), s.D), 1); B.plot(g, [.42, .08, 1, .92], { title: '角度 / 目标', x: [0, 2], y: [0, 1.8], xt: [0, .5, 1, 1.5, 2], yt: [0, .5, 1, 1.5], xl: '时间 / s', now: Math.min(u, 2), legend: [['D = 1', 'gray'], ['现在', 'blue']], series: [{ f: () => 1, c: 'green', dash: true, w: 1.5 }, { f: z => f(z, 1), c: 'gray', w: 2.5 }, { f: z => f(z, s.D), c: 'blue', w: 3.5, n: 160 }] }); },
        info: s => `J = 2：\\(k_p\\) = <b>${fmt(2 * s.wn ** 2, 0)}</b>，\\(k_d\\) = <b>${fmt(4 * s.D * s.wn, 0)}</b>${s.D < 1 ? `，过冲 ${fmt(100 * Math.exp(-PI * s.D / Math.sqrt(1 - s.D * s.D)), 1)}%` : '，无过冲'}`
      },
      {
        sec: 'A 单个关节', title: '一直压着的外力',
        g: { q: 'PD 控制的手臂已经停稳。这时在末端挂一个重物，不撤走。最后手臂停在哪？', o: ['回到原来的位置，反馈会补回来', '停在低一点的位置，不再动', '一直往下掉，直到撞到限位'], a: 1, why: '要托住重物，P 必须出力；P 要出力，就必须有误差。于是停在"误差 × 增益 = 重物力矩"的地方。' },
        why: ['PD 像一根弹簧加一个阻尼器，要弄清外力一直存在时它会怎样。', '结论决定了控制律里要不要再加一项。', '日常：顶着一直刮的风站在原地｜工业现场：换了工件或夹具，手臂受到的外力就跟着变'],
        q: '外力一直压着时，PD 控制会停在哪？',
        body: R`静止时速度为 0，力矩平衡 \(k_pe=\tau_{\text{扰}}\)，剩下<b>静差</b>（bleibende Regelabweichung, steady-state error）：\[e_\infty=\frac{\tau_{\text{扰}}}{k_p}\]加<b>积分</b>（I-Anteil），成为 PID：\[\tau=k_pe+k_d\dot e+k_i\int e\,dt\]只要误差不为 0，积分就继续长大，直到刚好顶住外力。代价：<ol><li>会变得不稳定，必须满足 \(k_i\lt\dfrac{k_pk_d}{J}\)，实际取它的几分之一</li><li>电机到上限时积分还在涨，松开后猛冲，叫<b>积分饱和</b>（Windup），要停止累加</li></ol>机器人更喜欢直接补偿已知的重力（第 9 步），少用积分。`,
        bodyS: '弹簧秤托着一袋米，指针停在偏下的位置，这就是静差。积分像一个<b>记账的人</b>："还差一点，再加把劲；还差一点，再加……"直到指针回零。<br>先看只有 PD 时停在哪，再慢慢加积分；加过头会开始晃。',
        one: R`PD 留下静差 \(\tau_{\text{扰}}/k_p\)；积分消掉它，但会威胁稳定。`, next: '真实的驱动器里，这些控制器是怎么排布的？',
        ex: { q: R`\(J=2\)，\(k_p=200\)，\(k_d=40\)，扰动 10 N·m。静差多少度？\(k_i\) 的稳定上限？`, s: [R`\(e_\infty=10/200=0.05\) rad`, R`\(k_i\lt200\times40/2\)`], a: '2.86°；4000 N·m/(rad·s)，实际取几百' },
        hard: R`为什么有上限？误差方程是三阶的：\(J\dddot e+k_d\ddot e+k_p\dot e+k_ie=0\)。三阶多项式 \(a_3s^3+a_2s^2+a_1s+a_0\) 稳定的条件（Hurwitz）是系数全为正，而且 \(a_2a_1\gt a_3a_0\)，即 \(k_dk_p\gt Jk_i\)。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'ki', label: R`\(k_i\)`, min: 0, max: 4500, step: 100, val: 0 }, { k: 'kp', label: R`\(k_p\)（\(D=1\)）`, min: 100, max: 800, step: 50, val: 200 }, { k: 'L', label: '重物的力矩', min: 0, max: 20, step: 1, val: 10, unit: ' N·m' }],
        draw(g, s, t) { const kd = 2 * Math.sqrt(2 * s.kp), S = B.memo(s, 'S', [s.ki, s.kp, s.L], () => simT((x, u) => [x[1], (-s.kp * x[0] - kd * x[1] - s.ki * x[2] - (u > .3 ? s.L : 0)) / 2, x[0]], [0, 0, 0], 3)), u = s.locked ? 0 : t % 4, z = B.at(S, u), A = g.panel(0, 0, .42, 1, { x: [-.3, 1.5], y: [-1.1, 1.1], free: false, title: '角度偏差放大 4 倍画' }); one(A, 0, 0, 0, 1, { a: .3, c: 'green' }); const e = one(A, 0, 0, clamp(4 * z.x[0], -1.2, 1.2), 1); if (u > .3 && s.L) { A.line(...e, e[0], e[1] - .22, { c: 'ink', w: 2 }); const h = .12 + s.L * .008; A.rect(e[0] - h / 2, e[1] - .22 - h, h, h, { fill: 'gold', c: 'ink' }); } B.plot(g, [.44, .08, 1, .92], { title: '角度偏差 / °', x: [0, 3], y: [-9, 5], xt: [0, 1, 2, 3], yt: [-8, -4, 0, 4], xl: '时间 / s', now: Math.min(u, 3), series: [{ f: () => 0, c: 'green', dash: true, w: 1.5 }, ...(s.locked ? [] : [{ f: () => -deg(s.L / s.kp), c: 'orange', dash: true, w: 1.5 }, { pts: S.map(p => [p.t, clamp(deg(p.x[0]), -9, 5)]), c: 'blue', w: 3 }])] }); s.o = [deg(s.L / s.kp), s.kp * kd / 2]; },
        info: s => s.o && !s.locked ? `只用 PD 的静差 <b>${fmt(s.o[0])}°</b>（橙虚线）；\\(k_i\\) 的稳定上限 ${fmt(s.o[1], 0)}${s.ki > s.o[1] ? '，<b>已超过</b>' : ''}` : ''
      },
      {
        sec: 'B 工程结构', title: '串级控制：环里套环',
        why: ['电流变化比位置快上百倍，放在一个控制器里不好调。', '一层管一件事，由内到外逐层调好，出问题也容易查。', '日常：公司里老板定目标，经理排进度，员工干活，越往下反应越快｜工业现场：几乎所有伺服驱动器都是"位置–速度–电流"三环'],
        q: '真实的伺服驱动器内部是什么结构？',
        body: R`<b>串级控制</b>（Kaskadenregelung, cascade control）由三个环套在一起，外环的输出是内环的目标：<table><tr><th>环</th><th>输入</th><th>输出</th><th>典型周期</th></tr><tr><td>位置环 Lageregler（P）</td><td>角度误差</td><td>目标转速</td><td>约 1 ms</td></tr><tr><td>速度环 Drehzahlregler（PI）</td><td>转速误差</td><td>目标电流</td><td>约 0.1–0.5 ms</td></tr><tr><td>电流环 Stromregler（PI）</td><td>电流误差</td><td>电压</td><td>约 0.05–0.1 ms</td></tr></table>内环要比外环快 <b>3–5 倍以上</b>，外环才能把它当成"说到就做到"。调试<b>从内到外</b>。速度环近似为时间常数 \(T_v\) 的滞后，位置增益为 \(K_v\)（单位 1/s）时\[D=\frac{1}{2\sqrt{K_vT_v}}\;\Rightarrow\;\text{不过冲：}K_v\le\frac{1}{4T_v}\]`,
        bodyS: '开车：眼睛看路线决定"该开到 60"（位置环，慢），右脚盯着时速表调油门（速度环，快些），发动机自己调喷油（电流环，最快）。脚要是比眼睛还迟钝，车就开得一冲一冲。<br>把速度环调慢，看位置怎样开始过冲。',
        one: '位置环 → 速度环 → 电流环，越里面越快，调试从内到外。', next: '为什么不能把每个环都调得无限快？',
        ex: { q: R`速度环时间常数 5 ms。位置环不过冲时 \(K_v\) 最大多少？以 100°/s 匀速跑时，位置落后多少？`, s: [R`\(K_v\le1/(4\times0.005)=50\) 1/s`, R`匀速时目标转速全靠位置误差产生：\(e=\dot q/K_v=100/50\)`], a: '50 1/s；落后 2°。把期望速度直接加到速度环上（速度前馈），这个落后就消失' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'tv', label: R`速度环 \(T_v\)`, min: 2, max: 20, step: 1, val: 5, unit: ' ms' }, { k: 'kv', label: R`位置增益 \(K_v\)`, min: 10, max: 150, step: 5, val: 50, unit: ' 1/s' }],
        draw(g, s, t) {
          const y = 6.5, X = [1.75, 4.25, 6.75, 9.05], cs = ['purple', 'blue', 'orange', 'gray']; [['位置环', '1 ms'], ['速度环', '0.25 ms'], ['电流环', '0.06 ms'], ['电机', '手臂']].forEach((b, i) => box(g, X[i], y, 1.55, 1.1, b[0], cs[i], { sub: b[1] })); g.arrow(.05, y, X[0] - .8, y, { c: 'green', w: 2.5 }); ['目标转速', '目标电流', '电压'].forEach((n, i) => { g.arrow(X[i] + .78, y, X[i + 1] - .8, y, { c: 'ink', w: 2.5 }); g.text((X[i] + X[i + 1]) / 2, y, n, { fs: 11.5, dy: -13, bg: false, c: 'mut' }); }); [[X[2], 5.65, '电流', 0], [X[1], 5.2, '转速', 1], [X[0], 4.75, '角度', 2]].forEach(([x, z, n, i]) => { g.path([[X[3] - .25 + i * .25, y - .55], [X[3] - .25 + i * .25, z], [x, z], [x, y - .55]], { c: cs[2 - i], w: 2 }); g.dot(x, y - .6, { r: 4, c: cs[2 - i] }); g.text((x + X[3]) / 2 - .3, z, '测得的' + n, { fs: 12, c: cs[2 - i], bold: 1 }); }); g.text(.4, y, '目标角度', { fs: 11.5, dy: -13, bg: false, c: 'green' }); range(3, i => { const p = (t * [.35, .8, 1.8][i]) % 1; g.dot(X[i] + .78 + (X[i + 1] - X[i] - 1.58) * p, y, { r: 5, c: cs[i] }); });
          const Tv = s.tv / 1e3, S = B.memo(s, 'S', [s.tv, s.kv], () => B.sim(x => [x[1], (s.kv * (1 - x[0]) - x[1]) / Tv], [0, 0], .3, .0005, 4)), u = (t % 5) / 10, z = Math.min(u, .3), m = Math.max(...S.map(p => p.x[1])); B.plot(g, [0, .47, .49, 1], { title: '角度 / 目标', x: [0, .3], y: [0, 1.6], xt: [0, .1, .2, .3], xn: ['0', '0.1', '0.2', '0.3'], yt: [0, .5, 1, 1.5], xl: '时间 / s', now: z, series: [{ f: () => 1, c: 'green', dash: true, w: 1.5 }, { pts: S.map(p => [p.t, p.x[0]]), c: 'purple', w: 3 }] }); const top = Math.max(s.kv, m) * 1.15; B.plot(g, [.51, .47, 1, 1], { title: '转速', x: [0, .3], y: [-top * .35, top], xt: [0, .1, .2, .3], xn: ['0', '0.1', '0.2', '0.3'], yt: [0], xl: '时间 / s', now: z, legend: [['目标', 'mut'], ['实际', 'blue']], series: [{ pts: S.map(p => [p.t, s.kv * (1 - p.x[0])]), c: 'mut', w: 2, dash: true }, { pts: S.map(p => [p.t, p.x[1]]), c: 'blue', w: 3 }] }); s.o = [1 / 2 / Math.sqrt(s.kv * Tv), 1 / 4 / Tv];
        },
        info: s => s.o ? `D = <b>${fmt(s.o[0])}</b>，不过冲的上限 \\(K_v\\) = ${fmt(s.o[1], 1)} 1/s` : ''
      },
      {
        sec: 'B 工程结构', title: '增益能开到多大',
        g: { q: '编码器装在电机上。把增益开到很大，编码器读数纹丝不动。手臂末端呢？', o: ['跟着电机一起纹丝不动', '还在自己来回晃个不停', '慢慢下垂，停在低处'], a: 1, why: '控制器只看得见电机。电机被牢牢按住，手臂就像固定在墙上的弹簧摆，自己晃自己的，而且没人给它阻尼。' },
        why: [R`按 \(e_\infty=\tau/k_p\)，增益越大越准。那为什么不开到最大？`, '知道上限在哪，调参时心里才有数。', '日常：收音机音量旋钮也有拧到头的时候｜工业现场：换了更长的工具以后，伺服参数常要重新调'],
        q: '什么在限制增益？',
        body: R`<b>① 弹性</b>：第 9 章说过，减速器像刚度 \(K\) 的弹簧。电机被锁住时，臂侧惯量 \(J\) 的固有频率\[\omega_{\text{锁}}=\sqrt{K/J}\]经验法则：\[\omega_n\le\tfrac12\,\omega_{\text{锁}}\]测量装在<b>电机侧</b>，闭环稳定，但管不住臂的晃动。若只用<b>臂侧</b>的测量来做 PD（传感器和电机隔着弹簧），没有别的阻尼时<b>会发散</b>。<br><b>② 采样与延迟</b>：控制器每隔 \(T_s\) 才看一次，看到的是旧数据，增益大了就越纠越偏。采样频率通常取闭环频率的 <b>10–20 倍</b>以上。<br><b>③ 力矩上限和噪声</b>：\(k_d\) 会放大测速噪声。`,
        bodyS: '用橡皮绳牵着一个秤砣走。手慢慢动，秤砣乖乖跟着；手一快，秤砣就<b>自己甩起来</b>，手再稳也没用。<br>把频率调高：电机（橙）很快到位，手臂（蓝）却晃个不停。再切到"臂侧测量"看看。',
        one: R`\(\omega_n\le\frac12\sqrt{K/J}\)；延迟、噪声、力矩上限也在压增益。`, next: '一台机器人有六个关节，它们的控制器要不要互相商量？',
        ex: { q: R`臂侧惯量 8 kg·m²，减速器刚度 20000 N·m/rad。\(\omega_n\) 最大取多少？对应的 \(k_p\)（按 8 kg·m² 算）？`, s: [R`\(\omega_{\text{锁}}=\sqrt{20000/8}=50\) rad/s（约 8 Hz）`, R`\(\omega_n\le25\) rad/s`, R`\(k_p=8\times25^2\)`], a: '25 rad/s；5000 N·m/rad，是减速器刚度的 1/4' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'wn', label: R`\(\omega_n\)`, min: 5, max: 80, step: 1, val: 20, unit: ' rad/s' }, { type: 'chips', k: 'sd', label: '测量装在', opts: [['m', '电机侧'], ['l', '臂侧']], val: 'm' }],
        draw(g, s, t) { const S = B.memo(s, 'S', [s.wn, s.sd], () => { const kp = 10 * s.wn ** 2, kd = 14 * s.wn; return B.sim(([th, q, a, b]) => { const tau = kp * (1 - (s.sd === 'm' ? th : q)) - kd * (s.sd === 'm' ? a : b), f = 2e4 * (th - q); return [a, b, (tau - f) / 2, f / 8]; }, [0, 0, 0, 0], 1, .001, 5); }), T = S[S.length - 1].t, u = s.locked ? 0 : (t % 6) / 4, z = B.at(S, Math.min(u, T)).x, A = g.panel(0, 0, .42, 1, { x: [-1.35, 1.35], y: [-1.35, 1.35], free: false, title: '慢放 4 倍' }), am = v => rad(-20 + 60 * clamp(v, -1, 2.6)), qa = am(z[1]), qm = am(z[0]); one(A, 0, 0, rad(40), 1.1, { a: .25, c: 'green' }); A.circle(0, 0, .42, { fill: 'orange', fa: .25, c: 'orange', w: 3 }); A.line(0, 0, .42 * Math.cos(qm), .42 * Math.sin(qm), { c: 'orange', w: 6 }); one(A, 0, 0, qa, 1.1); A.text(0, -.62, '电机（减速后）', { c: 'orange', bold: 1 }); B.plot(g, [.44, .08, 1, .92], { title: '角度 / 目标', x: [0, 1], y: [-1, 3], xt: [0, .25, .5, .75, 1], xn: ['0', '0.25', '0.5', '0.75', '1'], yt: [-1, 0, 1, 2, 3], xl: '时间 / s', now: Math.min(u, 1), legend: [['电机', 'orange'], ['手臂', 'blue']], series: [{ f: () => 1, c: 'green', dash: true, w: 1.5 }, ...(s.locked ? [] : [{ pts: S.map(p => [p.t, clamp(p.x[0], -1, 3)]), c: 'orange', w: 2.5 }, { pts: S.map(p => [p.t, clamp(p.x[1], -1, 3)]), c: 'blue', w: 3 }])] }); s.o = Math.max(...S.map(p => p.x[1])); },
        info: s => s.o && !s.locked ? `锁定频率 50 rad/s，建议 \\(\\omega_n\\) ≤ 25。手臂最高冲到目标的 ${s.o > 5 ? '<b>很多倍：发散</b>' : `<b>${fmt(s.o)}</b> 倍`}` : ''
      },
      {
        sec: 'B 工程结构', title: '分散式控制：各管各的',
        why: ['六个关节写一个大控制器，又难算又难调。', '传统工业机器人每个关节一个独立的伺服，便宜、可靠。', '日常：合租时各人管各人的房间，偶尔被邻居吵一下｜工业现场：六轴机器人柜子里通常就是六个独立的驱动模块'],
        q: '每个关节只看自己，凭什么也能工作？',
        body: R`<b>分散式控制</b>（dezentrale Regelung, decentralized control）：第 \(i\) 个控制器只用 \(q_i,\dot q_i\)。把运动方程的第 \(i\) 行改写，加上折算后的转子惯量：\[\underbrace{(i^2J_M+m_{ii}(\mathbf q))}_{\text{自己的惯量}}\ddot q_i+\underbrace{\sum_{j\ne i}m_{ij}\ddot q_j+h_i}_{\text{别人来的，当作扰动 }d_i}=\tau_i\]减速比 \(i\) 大有两个好处：① \(i^2J_M\) 占大头，总惯量几乎不随姿势变；② 扰动折到电机侧只有 \(d_i/i\)。所以<b>大减速比 + 分散式</b>是经典搭配。直驱或低减速比、动作又快时，耦合就压不住了。`,
        bodyS: '两个人并排坐在一条长凳上，一个人猛地起身，另一个就会晃一下。如果每个人都<b>很重</b>，凳子就不怎么晃。大减速比让每个关节"显得很重"。<br>关节 1 的任务是不动，关节 2 猛甩 90°。调减速比，看关节 1 被带偏多少。',
        one: '每个关节独立控制，耦合当扰动；大减速比让扰动变小。', next: '扰动明明算得出来，为什么要等它把手臂推偏了再补？',
        ex: { q: R`转子惯量 \(4\times10^{-4}\) kg·m²，减速比 100，关节 1 的 \(m_{11}\) 随姿势在 1 到 5 kg·m² 之间变。总惯量变化几倍？直驱呢？`, s: [R`\(i^2J_M=10^4\times4\times10^{-4}=4\)`, R`总惯量 5 到 9，比值 1.8`, '直驱几乎只剩手臂自己：1 到 5'], a: '1.8 倍；直驱约 5 倍。增益按最大惯量 9 来定，别的姿势只会偏向过阻尼，不会晃' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'i', label: R`减速比 \(i\)`, min: 1, max: 160, step: 1, val: 1 }, { k: 'tm', label: '关节 2 的动作时间', min: .3, max: 1.2, step: .1, val: .5, unit: ' s' }],
        draw(g, s, t) { const run = i => { const r = i * i * 4e-4, K = [3 + r, 1 + r]; return simT((x, u) => { const [Q, V] = quint(u / s.tm), w = [x[2], x[3]], Z = B.dyn2([x[0], x[1]], w, P0); return [...w, ...solve([[Z.M[0][0] + r, Z.M[0][1]], [Z.M[1][0], Z.M[1][1] + r]], sub([K[0] * (-225 * x[0] - 30 * w[0]), K[1] * (225 * (PI / 2 * Q - x[1]) + 30 * (PI / 2 * V / s.tm - w[1]))], Z.c))]; }, [0, 0, 0, 0], 1.6, .005, 2); }, S = B.memo(s, 'S', [s.i, s.tm], () => run(s.i)), S1 = B.memo(s, 'S1', s.tm, () => run(1)), u = (t % 5) / 2.5, x = B.at(S, Math.min(u, 1.6)).x, A = g.panel(0, 0, .46, 1, { x: [-.35, 2.2], y: [-1.1, 1.5], free: false, title: '俯视，水平面内（慢放）' }), p = B.fk([x[0], x[1]], [1, 1]); one(A, 0, 0, 0, 1, { a: .3, c: 'green' }); A.dot(0, 0, { r: 13, c: 'gray' }); B.arm2(A, p, { tip: false }); [p[1], p[2]].forEach(e => A.dot(...e, { r: 10, c: 'purple', ring: 'white' })); A.text(.5, 0, '应该不动', { c: 'green', bold: 1, dy: 26 }); B.plot(g, [.48, .08, 1, .92], { title: '关节 1 被带偏 / °', x: [0, 1.6], y: [-7, 7], xt: [0, .4, .8, 1.2, 1.6], xn: ['0', '0.4', '0.8', '1.2', '1.6'], yt: [-6, -3, 0, 3, 6], xl: '时间 / s', now: Math.min(u, 1.6), legend: [['直驱', 'gray'], ['现在', 'blue']], series: [{ pts: S1.map(q => [q.t, clamp(deg(q.x[0]), -7, 7)]), c: 'gray', w: 2.5 }, { pts: S.map(q => [q.t, clamp(deg(q.x[0]), -7, 7)]), c: 'blue', w: 3.5 }] }); s.o = [Math.max(...S.map(q => Math.abs(deg(q.x[0])))), s.i ** 2 * 4e-4]; },
        info: s => s.o ? `\\(i^2J_M\\) = ${fmt(s.o[1])} kg·m²，关节 1 最大偏 <b>${fmt(s.o[0])}°</b>` : ''
      },
      {
        sec: 'C 用上模型', title: '前馈：先出力，再等误差',
        why: ['反馈要先有误差才出力，永远慢一拍。', '轨迹是提前知道的，需要多大力矩也能提前算。', '日常：看见前面有上坡就先踩油门，不等车慢下来｜工业现场：伺服里的"速度前馈、转矩前馈"能把跟随误差降一个量级'],
        q: '已经知道接下来要怎么动，怎样少走弯路？',
        body: R`把第 9 章的逆动力学当作<b>前馈</b>（Vorsteuerung），代入<b>期望</b>轨迹：\[\boldsymbol\tau=\underbrace{\hat{\mathbf M}(\mathbf q_d)\ddot{\mathbf q}_d+\hat{\mathbf h}(\mathbf q_d,\dot{\mathbf q}_d)}_{\text{前馈，可离线算好}}+\underbrace{\mathbf K_p\mathbf e+\mathbf K_d\dot{\mathbf e}}_{\text{反馈，修剩下的}}\]戴帽子的 \(\hat{\mathbf M},\hat{\mathbf h}\) 表示模型里的估计值，和真实值有出入。误差大约是\[e\approx\frac{\text{没被前馈补掉的力矩}}{k_p}\]前馈不看测量值，所以<b>不影响稳定性</b>。模型差 10%，误差也只剩原来的一成左右。`,
        bodyS: '接朋友的重箱子：等箱子压下来再用力，手会先沉一下；<b>看见他递过来就先绷住</b>，几乎不会沉。"先绷住"就是前馈，"沉一点再补"是反馈。<br>切换三种方式，看虚影（期望）和实际差多少；再把模型调错一点。',
        one: '前馈按期望轨迹提前出力，反馈只修模型的误差。', next: '重力占大头。只补重力，能保证手臂稳稳停在目标上吗？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'md', label: '控制器', opts: [['pd', '只有 PD'], ['pdg', 'PD + 重力'], ['ff', 'PD + 全部前馈']], val: 'pd' }, { k: 'dm', label: '模型质量的误差', min: -50, max: 50, step: 10, val: 0, fmt: v => (v > 0 ? '+' : '') + v + '%' }],
        draw(g, s, t) { const S = B.memo(s, 'S', [s.md, s.dm], () => track(s.md, 1 + s.dm / 100, 12)), u = 2.4 + t % 2.4, x = B.at(S, u).x, d = des(u), A = g.panel(0, 0, .46, 1, { x: [-1.1, 2.2], y: [-1.1, 2.1], free: false, title: '绿影是期望' }); B.arm2(A, B.fk(d.q, [1, 1]), { c: 'green', a: .35, tip: false }); A.dot(0, 0, { r: 13, c: 'gray' }); const p = B.fk([x[0], x[1]], [1, 1]); B.arm2(A, p, { tip: false }); [p[1], p[2]].forEach(e => A.dot(...e, { r: 10, c: 'purple', ring: 'white' })); const E = S.filter(q => q.t >= 2.39).map(q => { const c = des(q.t); return [q.t - 2.4, deg(c.q[0] - q.x[0]), deg(c.q[1] - q.x[1])]; }); B.plot(g, [.48, .08, 1, .92], { title: '误差 / °', x: [0, 2.4], y: [-12, 12], xt: [0, .6, 1.2, 1.8, 2.4], xn: ['0', '0.6', '1.2', '1.8', '2.4'], yt: [-10, -5, 0, 5, 10], xl: '时间 / s', now: u - 2.4, legend: [['关节 1', 'blue'], ['关节 2', 'orange']], series: [{ pts: E.map(e => [e[0], e[1]]), c: 'blue', w: 3 }, { pts: E.map(e => [e[0], e[2]]), c: 'orange', w: 3 }] }); s.o = Math.sqrt(E.reduce((a, e) => a + e[1] ** 2 + e[2] ** 2, 0) / E.length); },
        info: s => s.o != null ? `均方根误差 <b>${fmt(s.o)}°</b>` : ''
      },
      {
        sec: 'C 用上模型', title: 'PD + 重力补偿：能量只减不增',
        why: ['点到点的停靠任务，动态力停下来就没了，只剩重力要补。', '它很简单，却能<b>证明</b>一定停在目标上，不管耦合多复杂。', '日常：碗里的弹珠，有摩擦就一定停在碗底，不用算它怎么滚｜工业现场：协作臂的"拖动示教"，就是只留重力补偿，手感像失重'],
        q: '非线性的机器人，怎样保证一定停到目标？',
        body: R`控制律：\[\boldsymbol\tau=\mathbf K_p(\mathbf q_d-\mathbf q)-\mathbf K_d\dot{\mathbf q}+\mathbf g(\mathbf q)\]用<b>李雅普诺夫函数</b>（Ljapunow-Funktion, Lyapunov function）证明稳定：造一个像能量的量\[V=\tfrac12\dot{\mathbf q}^{\top}\mathbf M\dot{\mathbf q}+\tfrac12\mathbf e^{\top}\mathbf K_p\mathbf e\ \ge0\]第一项是动能，第二项是虚拟弹簧的弹性能。沿运动求导，惯性项和科氏项恰好消掉：\[\dot V=-\dot{\mathbf q}^{\top}\mathbf K_d\dot{\mathbf q}\le0\]"能量"只减不增，直到停下；而停得住的地方只有 \(\mathbf e=\mathbf0\)。注意 \(\mathbf g(\mathbf q)\) 用<b>实际</b>角度算。`,
        bodyS: '给手臂装上虚拟弹簧和阻尼，再把重力整个抵消掉，它就像在太空里被橡皮筋牵着、泡在蜂蜜里：晃几下，<b>能量耗光，停在橡皮筋的原长处</b>。<br>右图是"能量"。关掉重力补偿，停下的位置就不对了。',
        one: R`\(\boldsymbol\tau=\mathbf K_p\mathbf e-\mathbf K_d\dot{\mathbf q}+\mathbf g\)：能量只减不增，必停在目标。`, next: '能不能让控制器直接用上动力学模型？',
        hard: R`求导过程：\(\dot V=\dot{\mathbf q}^{\top}\mathbf M\ddot{\mathbf q}+\tfrac12\dot{\mathbf q}^{\top}\dot{\mathbf M}\dot{\mathbf q}-\dot{\mathbf q}^{\top}\mathbf K_p\mathbf e\)。代入 \(\mathbf M\ddot{\mathbf q}=\boldsymbol\tau-\mathbf C\dot{\mathbf q}-\mathbf g=\mathbf K_p\mathbf e-\mathbf K_d\dot{\mathbf q}-\mathbf C\dot{\mathbf q}\)（科氏项写成 \(\mathbf c=\mathbf C\dot{\mathbf q}\)），剩下 \(\tfrac12\dot{\mathbf q}^{\top}(\dot{\mathbf M}-2\mathbf C)\dot{\mathbf q}-\dot{\mathbf q}^{\top}\mathbf K_d\dot{\mathbf q}\)。第一项为 0，因为科氏力和离心力不做净功（\(\dot{\mathbf M}-2\mathbf C\) 反对称）。\(\dot V=0\) 时 \(\dot{\mathbf q}=\mathbf0\)，此时方程要求 \(\mathbf K_p\mathbf e=\mathbf0\)，这一步叫 LaSalle 不变原理。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '拖动起始姿势的末端',
        knobs: [{ type: 'chips', k: 'gc', label: '重力补偿', opts: [[1, '有'], [0, '没有']], val: 1 }, { k: 'kd', label: '阻尼', min: 2, max: 30, step: 1, val: 10 }],
        init(s) { s.p = [1.2, -1.2]; },
        draw(g, s, t) { const qd = [rad(60), rad(-40)], K = [60, 30], r = norm(s.p), pp = r > 1.95 ? scale(s.p, 1.95 / r) : r < .3 ? [.3, 0] : s.p, S = B.memo(s, 'S', [s.gc, s.kd, s.p], () => { const q0 = B.ik2(pp[0], pp[1], 1, 1, -1) || [0, 0]; return B.sim(x => { const q = [x[0], x[1]], w = [x[2], x[3]], tau = [K[0] * (qd[0] - q[0]) - s.kd * 1.6 * w[0], K[1] * (qd[1] - q[1]) - s.kd * .7 * w[1]]; return [...w, ...B.acc2(q, w, s.gc ? add(tau, B.dyn2(q, w, B.P).g) : tau, B.P)]; }, [...q0, 0, 0], 4, .005, 2); }), V = B.memo(s, 'V', [s.gc, s.kd, s.p], () => S.map(({ t: u, x }) => { const w = [x[2], x[3]]; return [u, .5 * dot(w, mul(B.dyn2(x, w, B.P).M, w)) + .5 * (K[0] * (qd[0] - x[0]) ** 2 + K[1] * (qd[1] - x[1]) ** 2)]; })), u = Math.min(t % 5.5, 4), x = B.at(S, u).x, A = g.panel(0, 0, .5, 1, { x: [-1.3, 2.1], y: [-1.9, 2.05], free: false, title: '绿影是目标' }), p = B.fk([x[0], x[1]], [1, 1]); B.arm2(A, B.fk(qd, [1, 1]), { c: 'green', a: .35, tip: false }); A.dot(0, 0, { r: 13, c: 'gray' }); B.arm2(A, p, { tip: false }); [p[1], p[2]].forEach(e => A.dot(...e, { r: 10, c: 'purple', ring: 'white' })); A.handle('p', s.p, { c: 'red', r: 9, label: '从这里松手', min: [-1.1, -1.75], max: [1.9, 1.8] }); const m = Math.max(10, ...V.map(v => v[1])) * 1.1, st = [5, 10, 20, 50, 100, 200, 500].find(z => m / z < 6) || 1000; B.plot(g, [.52, .08, 1, .92], { title: '像能量的量 V / J', x: [0, 4], y: [0, m], xt: [0, 1, 2, 3, 4], yt: range(Math.floor(m / st) + 1, i => i * st), xl: '时间 / s', now: u, series: [{ pts: V, c: 'purple', w: 3.5 }] }); const e = S[S.length - 1].x; s.o = [deg(qd[0] - e[0]), deg(qd[1] - e[1])]; },
        info: s => s.o ? `4 秒末误差：关节 1 <b>${fmt(s.o[0], 1)}°</b>，关节 2 <b>${fmt(s.o[1], 1)}°</b>` : ''
      },
      {
        sec: 'C 用上模型', title: '计算力矩控制',
        g: { q: '手臂伸直时惯量是折起时的好几倍。假设模型没有误差，用计算力矩控制，不同姿势下的响应快慢会差多少？', o: ['差好几倍', '差一点', '完全一样'], a: 2, why: '控制律先乘了当前姿势的惯量矩阵，力矩自动随姿势变大变小，正好抵消差别。每个关节都像同一个单位质量的滑块。模型有误差时只能接近这个效果。' },
        why: ['PD 的增益是按某个姿势调的，换个姿势响应就变了，关节还互相干扰。', '办法是在控制律里直接用上实时的动力学模型。', '日常：助力车按路况自动调整出力｜工业现场：高速 Delta 机器人、协作臂都用这类基于模型的控制'],
        q: '姿势变化对控制效果的影响，该怎么处理？',
        body: R`<b>计算力矩控制</b>（Computed-Torque-Regelung，也叫逆动力学控制）。先定想要的加速度 \(\mathbf v\)，再用<b>实际</b>状态算力矩：\[\mathbf v=\ddot{\mathbf q}_d+\mathbf K_d\dot{\mathbf e}+\mathbf K_p\mathbf e\]\[\boldsymbol\tau=\mathbf M(\mathbf q)\,\mathbf v+\mathbf h(\mathbf q,\dot{\mathbf q})\]代回运动方程，\(\mathbf h\) 抵消，\(\mathbf M\) 可逆，剩下 \(\ddot{\mathbf q}=\mathbf v\)，即\[\ddot{\mathbf e}+\mathbf K_d\dot{\mathbf e}+\mathbf K_p\mathbf e=\mathbf0\]每个关节<b>各自独立、线性</b>，增益直接取 \(\omega_n^2\) 和 \(2D\omega_n\)，单位变成 1/s² 和 1/s。需要全部关节的状态和模型，所以是<b>集中式控制</b>（zentrale Regelung, centralized control），每毫秒算一遍逆动力学。`,
        bodyS: '一匹脾气古怪的马，前后左右反应都不一样。请一位<b>懂它脾气的翻译</b>坐在中间：你说"往前一点"，他换算成该怎么拉缰绳。对你来说，这匹马突然变得很听话，每次都一样。<br>三条曲线是三种姿势。切到计算力矩，它们合成一条。',
        one: R`\(\boldsymbol\tau=\mathbf M\mathbf v+\mathbf h\)：抵消非线性，误差方程线性、互不干扰。`, next: '模型不准时会怎样？到底该选哪一种？',
        ex: { q: R`招牌双连杆，\(\mathbf q=(0°,90°)\)，\(\dot{\mathbf q}=(1,0)\) rad/s。\(\ddot{\mathbf q}_d=(1,0)\)，\(\mathbf e=(0.02,-0.01)\) rad，\(\dot{\mathbf e}=\mathbf0\)，\(K_p=100\)，\(K_d=20\)。求力矩。`, s: [R`\(\mathbf v=(1+100\times0.02,\ 100\times(-0.01))=(3,\ -1)\)`, R`\(\mathbf M=\begin{pmatrix}3&1\\1&1\end{pmatrix}\)，\(\mathbf M\mathbf v=(8,\ 2)\)`, R`\(\mathbf c=(0,\ 1)\)，\(\mathbf g=(19.62,\ 0)\)`, '三项相加'], a: 'τ = (27.62, 3) N·m' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'md', label: '控制器', opts: [['pd', '固定增益 PD'], ['ct', '计算力矩']], val: 'pd' }, { k: 'wn', label: R`\(\omega_n\)`, min: 4, max: 16, step: 1, val: 6, unit: ' rad/s' }],
        draw(g, s, t) { const A0 = [10, 90, 170], cs = ['blue', 'orange', 'green'], S = B.memo(s, 'S', [s.md, s.wn], () => A0.map(a => { const d = { q: [rad(30), rad(a)], w: [0, 0], a: [0, 0] }; return simT((x, u) => { const q = [x[0], x[1]], w = [x[2], x[3]]; return [...w, ...B.acc2(q, w, CTL[s.md](q, w, d, s.wn, P0), P0)]; }, [0, rad(a), 0, 0], 2, .01, 1); })), u = s.locked ? 0 : Math.min((t % 5) / 2, 2); A0.forEach((a, i) => { const A = g.panel(i / 3 + (i ? .005 : 0), 0, (i + 1) / 3 - (i < 2 ? .005 : 0), .42, { x: [-1.2, 2.3], y: [-.55, 1.9], free: false, title: ['伸直', '直角', '折起'][i] }), x = B.at(S[i], u).x, p = B.fk([x[0], x[1]], [1, 1]); A.line(0, 0, 1.5 * Math.cos(rad(30)), 1.5 * Math.sin(rad(30)), { c: 'gray', w: 1.5, dash: true }); A.dot(0, 0, { r: 10, c: 'gray' }); B.arm2(A, p, { c: cs[i], w: 8, tip: false }); [p[1], p[2]].forEach(e => A.dot(...e, { r: 7, c: 'purple', ring: 'white' })); }); const pl = (b, ti, y, yt, k, f) => B.plot(g, b, { title: ti, x: [0, 2], y, xt: [0, .5, 1, 1.5, 2], xn: ['0', '0.5', '1', '1.5', '2'], yt, xl: '时间 / s', now: u, series: s.locked ? [] : S.map((z, i) => ({ pts: z.map(p => [p.t, clamp(f(p.x[k], i), ...y)]), c: cs[i], w: [5, 3.5, 2][i] })) }); pl([0, .44, .495, 1], '关节 1 的角度 / °（目标 30）', [0, 40], [0, 10, 20, 30, 40], 0, v => deg(v)); pl([.505, .44, 1, 1], '关节 2 被带偏 / °', [-9, 9], [-8, -4, 0, 4, 8], 1, (v, i) => deg(v) - A0[i]); s.o = Math.max(...S.map((z, i) => Math.max(...z.map(p => Math.abs(deg(p.x[1]) - A0[i]))))); },
        info: s => s.o != null && !s.locked ? `关节 2 最多被带偏 <b>${fmt(s.o)}°</b>${s.md === 'ct' ? '，三条曲线重合' : ''}` : ''
      },
      {
        sec: 'C 用上模型', title: '选哪种：集中式还是分散式',
        why: ['四种控制器都学过了，工程上不是越复杂越好。', '看任务速度、减速比和模型可信度，就能选出合适的。', '日常：买菜骑自行车就够，搬家才叫卡车｜工业现场：码垛机器人用分散式，高速分拣和协作臂用集中式'],
        q: '模型不完全准时，哪种更可靠？',
        body: R`<table><tr><th></th><th>分散式</th><th>集中式</th></tr><tr><td>例子</td><td>关节 PD、串级</td><td>计算力矩、整臂前馈</td></tr><tr><td>要模型吗</td><td>几乎不要</td><td>要 \(\mathbf M,\mathbf h\)，还要辨识参数</td></tr><tr><td>耦合</td><td>当扰动压</td><td>算出来抵消</td></tr><tr><td>适合</td><td>大减速比、慢或中速</td><td>小减速比、高速、要跟踪精度</td></tr><tr><td>坏一个关节</td><td>其余照常</td><td>整体受影响</td></tr></table>图上是同一条轨迹、同样的 \(\omega_n=12\) rad/s。模型质量差 50% 时，加了模型的控制器<b>仍比纯 PD 准</b>，但优势缩小了。常见折中：每个关节一个快速内环，上层用整臂模型算前馈，是<b>集中前馈 + 分散反馈</b>。`,
        bodyS: '乐队里，每个乐手看自己的谱子（分散式），简单曲子没问题；复杂的交响乐需要<b>指挥</b>（集中式），但指挥记错谱子会带偏所有人。<br>拖动"模型误差"：模型准时，指挥完胜；模型越错，优势越小。',
        one: '慢而重用分散式；快而轻用集中式；常混着用。', next: '以上都在关节角里做。末端要压着工件干活，该在哪里控制？第 14 章。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'dm', label: '模型质量的误差', min: -50, max: 50, step: 5, val: 10, fmt: v => (v > 0 ? '+' : '') + v + '%' }],
        draw(g, s, t) { const X = [-50, -25, -10, 0, 10, 25, 50], Y = { pd: [6.61, 6.61, 6.61, 6.61, 6.61, 6.61, 6.61], ff: [3.32, 1.66, .67, 0, .67, 1.67, 3.34], ct: [4.34, 1.48, .5, 0, .41, .9, 1.51] }, at = (y, x) => { let i = 0; while (i < 5 && X[i + 1] < x) i++; return y[i] + (y[i + 1] - y[i]) * (x - X[i]) / (X[i + 1] - X[i]); }, V = ['pd', 'ff', 'ct'].map(k => at(Y[k], s.dm)), cs = ['gray', 'orange', 'blue'], p = B.plot(g, [0, .04, .62, .96], { title: '跟踪误差（均方根）/ °', x: [-50, 50], y: [0, 8], xt: X.filter(v => v % 50 === 0 || Math.abs(v) === 25), xn: ['−50%', '−25%', '0', '+25%', '+50%'], yt: [0, 2, 4, 6, 8], xl: '模型误差', legend: [['PD', 'gray'], ['PD+前馈', 'orange'], ['计算力矩', 'blue']], series: ['pd', 'ff', 'ct'].map((k, i) => ({ pts: X.map((x, j) => [x, Y[k][j]]), c: cs[i], w: 3.5 })) }); p.line(s.dm, 0, s.dm, 7.6, { c: 'purple', w: 1.5, dash: true }); V.forEach((v, i) => p.dot(s.dm, v, { r: 6, c: cs[i], ring: 'white' })); const A = g.panel(.64, .04, 1, .96, { x: [0, 3], y: [0, 8], title: '此刻的误差 / °' }); V.forEach((v, i) => { A.rect(i + .2, .5, .6, Math.max(.03, v * .95), { fill: cs[i], fa: .75, c: cs[i] }); A.text(i + .5, .5 + v * .95, fmt(v, 1), { bold: 1, dy: -12, c: cs[i], bg: false }); A.text(i + .5, .2, ['PD', '前馈', '计算'][i], { fs: 12.5, bg: false }); }); s.o = V; },
        info: s => s.o ? `纯 PD 不用模型，误差不变；计算力矩比它小 <b>${s.o[2] < .02 ? '100' : fmt(100 * (1 - s.o[2] / s.o[0]), 0)}%</b>（曲线由仿真预先算好）` : ''
      }
    ],
    quiz: [
      { q: 'Steuerung 和 Regelung 的区别是？', o: ['前者用于电机，后者用于液压', '前者的精度总比后者高', '前者是开环，后者有反馈', '两个词意思一样，可以互换'], a: 2, e: '德语里 Steuerung = 开环控制，Regelung = 闭环控制。中文都常说"控制"，要看有没有反馈。' },
      { q: R`关节惯量变成原来的 4 倍，\(k_p,k_d\) 不变。会怎样？`, o: ['频率和阻尼比都减半', '响应变快，阻尼比保持不变', '只是静差变大，动态不受影响', '固有频率加倍，阻尼比减半'], a: 0, e: R`\(\omega_n=\sqrt{k_p/J}\) 减半；\(D=k_d/(2\sqrt{k_pJ})\) 也减半。所以分散式控制的增益要按最大惯量来定。` },
      { q: '串级控制里，应该最先调哪个环？', o: ['最外面的位置环', '最里面的电流环', '中间的速度环', '三个环一起调'], a: 1, e: '外环把内环当成"说到做到"。内环没调好，外环怎么调都不对。' },
      { q: 'PD + 重力补偿里，停在目标点时力矩等于？', o: ['0', R`\(\mathbf K_p\mathbf e\)`, R`\(\mathbf M\ddot{\mathbf q}\)`, R`\(\mathbf g(\mathbf q)\)`], a: 3, e: '误差和速度都是 0，P、D 两项消失，只剩托住自重的那部分。' },
      { q: '前馈的模型差了 20%，会让闭环变得不稳定吗？', o: ['不会，只会留下跟踪误差', '会，模型一错闭环就会发散', '只在低速运动的时候才会', '要看反馈里有没有积分项'], a: 0, e: '前馈是一个只随时间变化的已知输入，不参与反馈回路。计算力矩用了实测状态，模型严重错误时才可能影响稳定。' },
      { q: '计算力矩控制为什么算"集中式"？', o: ['全部电机都集中装在底座上面', '算每个力矩都要用到全部关节的状态', '六个关节共用一个控制柜', '只控制末端，不控制各关节'], a: 1, e: R`\(\mathbf M(\mathbf q)\) 的一行里有所有关节的耦合项，少一个关节的读数就算不出来。` }
    ],
    drills: [
      { q: R`关节 \(J=0.5\) kg·m²，\(k_p=50\) N·m/rad，\(k_d=6\) N·m·s/rad。求 \(\omega_n\)、\(D\)、过冲；不过冲需要多大 \(k_d\)？`, en: R`Joint with \(J=0.5\) kg·m², \(k_p=50\) N·m/rad, \(k_d=6\) N·m·s/rad. Compute \(\omega_n\), \(D\) and the overshoot. How large must \(k_d\) be to avoid overshoot?`, de: R`Gelenk mit \(J=0.5\) kg·m², \(k_p=50\) N·m/rad, \(k_d=6\) N·m·s/rad. Berechnen Sie \(\omega_n\), \(D\) und die Überschwingweite. Wie groß muss \(k_d\) sein, damit kein Überschwingen auftritt?`, s: [R`\(\omega_n=\sqrt{50/0.5}=10\) rad/s`, R`\(D=\dfrac{6}{2\sqrt{50\times0.5}}=0.6\)`, R`过冲 \(e^{-\pi\cdot0.6/0.8}=9.5\%\)`, R`\(D=1\)：\(k_d=2\sqrt{k_pJ}\)`], a: '10 rad/s，0.6，9.5%；至少 10 N·m·s/rad' },
      { q: R`某关节 \(J=4\)，\(k_p=400\)，\(k_d=80\)，没有重力补偿，重力力矩 12 N·m。求静差；加积分时 \(k_i\) 的上限；如果改用重力补偿但模型少算了 10%，静差多少？`, en: R`A joint with \(J=4\), \(k_p=400\), \(k_d=80\), no gravity compensation and a gravity torque of 12 N·m. Compute the steady-state error; with integral action, the upper limit of \(k_i\); and the steady-state error if gravity compensation is used instead but the model underestimates the torque by 10%.`, de: R`Ein Gelenk mit \(J=4\), \(k_p=400\), \(k_d=80\), ohne Gravitationskompensation, Schwerkraftmoment 12 N·m. Berechnen Sie die bleibende Regelabweichung; mit I-Anteil die Obergrenze für \(k_i\); sowie die bleibende Regelabweichung, wenn stattdessen eine Gravitationskompensation verwendet wird, deren Modell 10 % zu wenig ansetzt.`, s: [R`\(e=12/400=0.03\) rad \(=1.72°\)`, R`\(k_i\lt400\times80/4=8000\)`, R`只剩 1.2 N·m：\(1.2/400=0.003\) rad`], a: '1.72°；8000 N·m/(rad·s)；0.17°' },
      { q: R`招牌双连杆，\(\mathbf q=(0°,-90°)\)，\(\dot{\mathbf q}=(2,-1)\) rad/s，\(\ddot{\mathbf q}_d=\mathbf0\)，\(\mathbf e=(0.05,0)\) rad，\(\dot{\mathbf e}=(0,0.1)\) rad/s，\(K_p=64\)，\(K_d=16\)。用计算力矩求 \(\boldsymbol\tau\)。提示：\(c_1=-\sin q_2(2\dot q_1\dot q_2+\dot q_2^2)\)，\(c_2=\sin q_2\,\dot q_1^2\)。`, en: R`Reference two-link arm, \(\mathbf q=(0°,-90°)\), \(\dot{\mathbf q}=(2,-1)\) rad/s, \(\ddot{\mathbf q}_d=\mathbf0\), \(\mathbf e=(0.05,0)\) rad, \(\dot{\mathbf e}=(0,0.1)\) rad/s, \(K_p=64\), \(K_d=16\). Compute \(\boldsymbol\tau\) using computed torque control. Hint: \(c_1=-\sin q_2(2\dot q_1\dot q_2+\dot q_2^2)\), \(c_2=\sin q_2\,\dot q_1^2\).`, de: R`Referenz-Zweigelenkarm, \(\mathbf q=(0°,-90°)\), \(\dot{\mathbf q}=(2,-1)\) rad/s, \(\ddot{\mathbf q}_d=\mathbf0\), \(\mathbf e=(0.05,0)\) rad, \(\dot{\mathbf e}=(0,0.1)\) rad/s, \(K_p=64\), \(K_d=16\). Berechnen Sie \(\boldsymbol\tau\) mit der Computed-Torque-Regelung. Hinweis: \(c_1=-\sin q_2(2\dot q_1\dot q_2+\dot q_2^2)\), \(c_2=\sin q_2\,\dot q_1^2\).`, s: [R`\(\mathbf v=(64\times0.05,\ 16\times0.1)=(3.2,\ 1.6)\)`, R`\(\mathbf M\mathbf v=(3\times3.2+1.6,\ 3.2+1.6)=(11.2,\ 4.8)\)`, R`\(\sin q_2=-1\)：\(c_1=2\cdot2\cdot(-1)+1=-3\)，\(c_2=-4\)`, R`\(\mathbf g=(19.62,\ 0)\)`], a: 'τ = (27.82, 0.80) N·m' },
      { q: R`（综合）臂侧惯量 10 kg·m²，减速器刚度 16000 N·m/rad。选 \(\omega_n\)、\(k_p\)、\(k_d\)（\(D=1\)），再说明采样频率取多少。`, en: R`(Combined) The arm-side inertia is 10 kg·m² and the gearbox stiffness 16000 N·m/rad. Choose \(\omega_n\), \(k_p\) and \(k_d\) (\(D=1\)), and state what sampling frequency should be used.`, de: R`(Kombinationsaufgabe) Abtriebsseitige Trägheit 10 kg·m², Getriebesteifigkeit 16000 N·m/rad. Wählen Sie \(\omega_n\), \(k_p\) und \(k_d\) (\(D=1\)) und geben Sie an, welche Abtastfrequenz zu wählen ist.`, s: [R`\(\omega_{\text{锁}}=\sqrt{16000/10}=40\) rad/s → \(\omega_n\le20\)`, R`\(k_p=10\times20^2=4000\)，\(k_d=2\times10\times20=400\)`, R`\(20\) rad/s \(=3.2\) Hz，乘 20 倍为 64 Hz；这是最低要求，实际用 500–1000 Hz`], a: '20 rad/s，4000 N·m/rad，400 N·m·s/rad；至少几十赫兹，实际 1 kHz' }
    ],
    summary: [
      { t: '反馈与前馈', d: '前馈先出力，反馈修误差', f: R`e=q_d-q` },
      { t: 'PD 增益', d: '虚拟弹簧和阻尼器', f: R`k_p=J\omega_n^2,\ k_d=2DJ\omega_n` },
      { t: '静差', d: '积分能消掉，但有稳定上限', f: R`e_\infty=\tau_{\text{扰}}/k_p` },
      { t: '串级与天花板', d: '里快外慢；柔性限制带宽', f: R`\omega_n\le\tfrac12\sqrt{K/J}` },
      { t: '分散式', d: '耦合当扰动，靠大减速比压', f: R`i^2J_M+m_{ii}` },
      { t: '集中式', d: '计算力矩抵消非线性', f: R`\boldsymbol\tau=\mathbf M\mathbf v+\mathbf h` }
    ],
    read: [
      { b: 'mr', s: '第 11 章 11.1–11.4 节', t: '读误差动态、PD、PID 和计算力矩控制。' },
      { b: 'sic', s: '第 8 章 Motion Control', t: '读分散式和集中式控制。' }
    ]
  });
})();
