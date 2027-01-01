/* IN2068 第 10 章：用腿走路 */
(function () {
  const { fmt, rad, range } = LA, L = LIB_in2068, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const G0 = 9.81;

  /* 线性倒立摆 ẍ = ω²(x − p)，四阶龙格库塔；p 可以是时间的函数 */
  const lipm = (x0, v0, p, h, T, dt = .005) => {
    const w2 = G0 / h, f = (x, v, t) => [v, w2 * (x - (typeof p === 'function' ? p(t) : p))];
    let x = x0, v = v0, t = 0; const out = [{ t, x, v }];
    for (let i = 0; i < Math.round(T / dt); i++) {
      const k1 = f(x, v, t), k2 = f(x + dt / 2 * k1[0], v + dt / 2 * k1[1], t + dt / 2), k3 = f(x + dt / 2 * k2[0], v + dt / 2 * k2[1], t + dt / 2), k4 = f(x + dt * k3[0], v + dt * k3[1], t + dt);
      x += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); v += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); t += dt; out.push({ t, x, v });
    }
    return out;
  };
  const cache = {};
  const run = (x0, v0, p, h, T) => cache[[x0, v0, p, h, T]] || (cache[[x0, v0, p, h, T]] = lipm(x0, v0, p, h, T));
  const at = (tr, t) => tr[Math.min(tr.length - 1, Math.max(0, Math.round(t / .005)))];
  const omega = h => Math.sqrt(G0 / h);
  const zmp = (xc, a, h) => xc - h / G0 * a;

  /* 俯视图：凸包（单调链）和点是否在里面 */
  const hull = P => { const Q = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const half = A => { const h = []; A.forEach(p => { while (h.length > 1 && cr(h.at(-2), h.at(-1), p) <= 1e-12) h.pop(); h.push(p); }); h.pop(); return h; }; return [...half(Q), ...half(Q.slice().reverse())]; };
  const inside = (H, p) => H.every((a, i) => { const b = H[(i + 1) % H.length]; return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= -1e-12; });
  const sole = (x, y) => [[x - .07, y - .12], [x + .07, y - .12], [x + .07, y + .12], [x - .07, y + .12]];
  const STANCE = { both: [[-.16, 0], [.16, .08]], left: [[-.16, 0]], right: [[.16, .08]] };
  const FEET4 = [[-.3, .35], [.3, .35], [-.3, -.35], [.3, -.35]], NAMES = ['左前', '右前', '左后', '右后'];

  /* 一个简单的小人：脚在 p，质心在 (x, h) */
  const foot = (g, x, len = .2, c = 'gray') => g.rect(x - len / 2, -.035, len, .035, { fill: c, fa: .85, c, r: 2 });
  const person = (g, p, x, h, o = {}) => { g.line(p, 0, x, h, { c: o.c || 'blue', w: 8, a: o.a }); g.dot(x, h, { r: 13, c: 'gold', ring: 'white', w: 2, a: o.a }); };
  const ground = g => g.line(-3, -.035, 3, -.035, { c: 'mut', w: 3 });
  const VIEW = { x: [-.6, .9], y: [-.25, 1.35] };

  /* 连续走：每步时长 T，步长 S，落脚点让捕获点偏移保持 b = S / (e^{ωT} − 1) */
  const walkSim = (h, T, S, n, err) => {
    const w = omega(h), b = S / (Math.exp(w * T) - 1); let x = 0, v = 0, p = 0; const out = [], feet = [0];
    /* 起步：让捕获点在脚前 b 处 */
    v = w * (b - x + p);
    for (let k = 0; k < n; k++) {
      const tr = lipm(x, v, p, h, T, .005); tr.forEach(z => out.push({ x: z.x, v: z.v, p, t: k * T + z.t }));
      const e = tr.at(-1); x = e.x; v = e.v + (k === 1 ? err : 0);
      p = x + v / w - b; feet.push(p);
    }
    return { out, feet, b };
  };
  const wc = {};
  const walk = (S, T, err) => wc[[S, T, err]] || (wc[[S, T, err]] = walkSim(.9, T, S, 6, err));

  RCI.chapter(10, {
    title: '用腿走路', en: 'Legged Locomotion',
    intro: {
      need: '牛顿第二定律和力矩平衡；第 8 章的摩擦锥。',
      goals: ['说明机器人悬空时为什么改不了质心轨迹', '算出零力矩点并判断脚会不会翘', '用倒立摆模型预测摔倒的快慢', '用捕获点决定往哪迈步', '把总地面力分给两只脚']
    },
    steps: [
      {
        sec: 'A 站住', title: '跳到半空时',
        g: { q: '机器人跳到空中，落地前它想靠摆动腿和手臂让质心拐个弯、往旁边多飞一点。做得到吗？', o: ['做得到，摆腿快就能把质心带过去', '做得到，收起双腿能让质心飞得更远', '做不到，质心只按重力走抛物线'], a: 2, why: '空中只剩重力，内部关节力成对出现、互相抵消。整体动量的变化只来自外力。所以质心沿抛物线走，关节再怎么动也改不了。' },
        why: ['机器人没有固定在地面的基座。', '腾空时手脚还能动，这能帮上什么？', '日常：跳远运动员在空中摆手摆腿｜工业现场：跳跃机器人规划落点'],
        q: '空中的机器人还能控制什么？',
        body: '走路机器人是<b>浮动基座</b>（floating base）：躯干位置没有电机直接管。整体满足\\[M\\ddot{\\mathbf c}=\\sum\\mathbf f_{脚}+M\\mathbf g\\]\\(\\mathbf c\\) 是质心。没有脚接触时右边只剩重力，质心走抛物线。画面两个质点（身体 30 kg、脚 10 kg），拖收腿量，看质心虚线。',
        bodyS: '在空中蹬腿挥手，只是身体各部分互换位置，整团东西的中心走的路不变。',
        one: '没有接触力，质心轨迹改不了。', next: '脚踩地时，力从哪一点作用？',
        ex: { q: '身体 30 kg、脚 10 kg，脚相对身体下移 0.4 m。身体相对质心偏移多少？', s: ['质心在两者之间，按质量反比：\\(0.4\\times10/40\\)'], a: '0.1 m，向上' },
        scene: '2d', view: { x: [-.1, 2.1], y: [-.1, 1.9] },
        knobs: [{ k: 'tuck', label: '收腿幅度（m）', min: 0, max: .5, step: .1, val: .3 }],
        draw(g, s, t) {
          g.line(-.1, 0, 2.1, 0, { c: 'mut', w: 3 });
          const tau = s.locked ? .35 : (t % 2.2) / 2.2, c = u => [.2 + 1.6 * u, .8 + 3.2 * u * (1 - u)];
          if (!s.locked) g.path(range(41, i => c(i / 40)), { c: 'gold', w: 2, dash: true });
          const C = c(tau), len = .6 - s.tuck * Math.sin(PI * tau), body = [C[0], C[1] + len * .25], ft = [C[0], C[1] - len * .75];
          g.line(...body, ...ft, { c: 'blue', w: 7 }); g.dot(...body, { r: 17, c: 'blue' }); g.dot(...ft, { r: 10, c: 'green' });
          if (!s.locked) { g.dot(...C, { r: 7, c: 'gold', ring: 'white', w: 2 }); g.text(1, 1.8, '金点：质心，沿虚线走', { bold: 1, fs: 16 }); }
        },
        info: s => s.locked ? '' : `身体在质心上方 ${n2((.6 - s.tuck) * .25)}～${n2(.15)} m 之间变化，质心的抛物线不受影响`
      },
      {
        sec: 'A 站住', title: '脚底下的力合成一个点',
        why: ['地面给脚的压力分布在整个脚底。', '可以用一个点来代表。', '日常：站着把重心往脚尖挪，脚跟变轻｜工业现场：脚底力传感器'],
        q: '脚底分布的压力怎样用一个力代替？',
        body: '把脚底各点的法向力加起来，合力作用的那一点叫<b>压力中心</b> CoP：\\[x_{cop}=\\frac{\\sum x_if_i}{\\sum f_i}\\]地面只能推（\\(f_i\\ge0\\)），所以 CoP 一定落在脚掌范围内。画面里脚跟和脚尖各一个传感器，拖两处压力。',
        bodyS: '整只脚承受的力，可以当作集中在某一点上的一个力。',
        one: 'CoP 落在脚掌范围内。', next: '脚掌以外，这个点还能落到哪些地方？',
        ex: { q: '脚跟 \\(x=-0.08\\) m 承受 100 N，脚尖 \\(x=0.12\\) m 承受 300 N。CoP？', s: ['\\((-0.08\\times100+0.12\\times300)/400\\)'], a: '0.07 m' },
        scene: '2d', view: { x: [-.25, .3], y: [-.08, .32] },
        knobs: [{ k: 'f1', label: '脚跟力（N）', min: 0, max: 400, step: 50, val: 250 }, { k: 'f2', label: '脚尖力（N）', min: 0, max: 400, step: 50, val: 150 }],
        draw(g, s) {
          g.rect(-.1, -.03, .24, .03, { fill: 'gray', fa: .8, c: 'gray' }); g.line(-.25, -.03, .3, -.03, { c: 'mut', w: 3 });
          g.arrow(-.08, -.0, -.08, s.f1 * .0005, { c: 'blue', w: 5 }); g.arrow(.12, 0, .12, s.f2 * .0005, { c: 'green', w: 5 });
          const sum = s.f1 + s.f2; if (sum > 0) { const x = (-.08 * s.f1 + .12 * s.f2) / sum; g.dot(x, 0, { r: 8, c: 'red', ring: 'white', w: 2 }); g.text(x, -.055, 'CoP', { c: 'red', fs: 14, bold: 1 }); g.text(0, .28, `CoP 在 x = ${n2(x, 3)} m`, { bold: 1, fs: 18 }); }
          else g.text(0, .28, '两处都没力：脚离地了', { bold: 1, fs: 18 });
        },
        info: s => s.f1 + s.f2 > 0 ? `合力 ${s.f1 + s.f2} N，CoP 在脚跟与脚尖之间` : '没有接触力，CoP 无定义'
      },
      {
        sec: 'A 站住', title: '脚围出一块地',
        why: ['两只脚、三只脚着地时，可用的区域更大。', '这块区域叫支撑区域。', '日常：扎马步比单脚站稳｜工业现场：宽步态让机器人更稳'],
        q: '几只脚着地时，ZMP 允许在哪里？',
        body: '这里先给个名字：<b>零力矩点</b>（ZMP）是地面上这样一点，地面反力对它的水平力矩为零；静止站着时它就是上一步的 CoP。从上往下看，把所有接触脚底的点用橡皮筋围起来，得到<b>支撑区域</b>（support polygon），也就是这些点的凸包。ZMP 要在里面。画面俯视两只脚，拖红点，切换哪只脚着地。',
        bodyS: '两脚之间的空地也算数：重心的着力点落在那块地上方，人就不会倒。',
        one: 'ZMP 要落在支撑脚的凸包里。', next: '质心在加速时，这个点在哪里？',
        ex: { q: '两只脚外沿左右相距 0.46 m，单脚宽 0.14 m。左右方向的可用范围，双脚比单脚宽多少？', s: ['\\(0.46-0.14\\)'], a: '0.32 m' },
        scene: '2d', view: { x: [-.5, .5], y: [-.3, .38] },
        knobs: [{ type: 'chips', k: 'm', label: '着地的脚', opts: [['both', '两只'], ['left', '只有左脚'], ['right', '只有右脚']], val: 'both' }],
        init(s) { s.p = [0, .03]; },
        drag: '拖红点当 ZMP',
        draw(g, s) {
          const H = hull(STANCE[s.m].flatMap(c => sole(...c)));
          g.poly(H, { fill: 'green', fa: .18, c: 'green', w: 2 });
          Object.entries({ left: STANCE.left[0], right: STANCE.right[0] }).forEach(([k, c]) => { const on = s.m === 'both' || s.m === k; g.poly(sole(...c), { fill: 'gray', fa: on ? .8 : .15, c: 'gray', w: 1 }); });
          const ok = inside(H, s.p); g.handle('p', s.p, { c: 'red', min: [-.42, -.22], max: [.42, .27] });
          g.text(0, .33, ok ? '在支撑区域内：不翻' : '出了支撑区域：会翻', { bold: 1, fs: 18, c: ok ? 'green' : 'red' });
        },
        info: s => `ZMP (${n2(s.p[0])}, ${n2(s.p[1])}) m：${inside(hull(STANCE[s.m].flatMap(c => sole(...c))), s.p) ? '在' : '不在'}区域内`
      },
      {
        sec: 'A 站住', title: '起步太猛会怎样',
        g: { q: '质心高 0.9 m 的机器人双脚并拢站着，身体突然以 2 m/s² 向前加速。脚掌从脚踝向后伸 8 cm，向前伸 14 cm。会发生什么？', o: ['脚尖翘起，身体往后仰', '脚跟翘起，身体往前扑', '脚掌贴地，只是往前走'], a: 0, why: '零力矩点 p = x − (h/g)a = 0 − (0.9/9.81)×2 ≈ −0.18 m，跑到脚跟后面去了。地面的力做不到那么靠后，脚尖就离地。' },
        why: ['加速度要靠地面给力，力矩必须平衡。', '起步快慢要有依据。', '日常：公交车起步时站着的乘客｜工业现场：给行走机器人定起步加速度'],
        q: '怎样从质心的运动算出地面力应作用在哪？',
        body: '把机器人简化成高度恒定的一个质点。质点运动时，上一步说的<b>零力矩点</b>（地面上地面反力对它水平力矩为零的那一点）在：\\[p=x_c-\\frac{z_c}{g}\\ddot x_c\\]\\(x_c\\) 是质心水平位置，\\(z_c\\) 是高度。只要 ZMP 在脚掌（支撑区域）内，这个模型里脚掌就不会翻。拖加速度。',
        bodyS: '往前冲得越猛，地面的"着力点"就要越靠后。挪到脚跟外面就站不住了。',
        hard: '① 质点在 \\((x_c,z_c)\\)，地面力作用在地面的点 \\(p\\)。② 高度不变，竖直方向没有加速度，地面竖直力 \\(F_z=mg\\)。③ 水平方向：\\(F_x=m\\ddot x_c\\)。④ 不计绕质心的角动量变化，地面力对质心就不能有力矩，它的作用线必须穿过质心：\\(\\dfrac{x_c-p}{z_c}=\\dfrac{F_x}{F_z}=\\dfrac{\\ddot x_c}{g}\\)。⑤ 解出 \\(p=x_c-\\dfrac{z_c}{g}\\ddot x_c\\)。<br>这一步简化了什么：高度恒定、不计绕质心的角动量、地面平。',
        one: 'p = x − (h/g)a；出了脚掌就翻。', next: '把"质点在杆顶"当作一个模型，它怎么倒？',
        ex: { q: '\\(z_c=1.0\\) m，\\(x_c=0.05\\) m，\\(\\ddot x_c=2\\) m/s²。ZMP？', s: ['\\(0.05-\\tfrac{1.0}{9.81}\\times2\\)'], a: '约 −0.154 m' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'a', label: '质心加速度（m/s²）', min: -2, max: 2, step: .25, val: 2 }],
        draw(g, s) {
          ground(g); g.rect(-.08, -.035, .22, .035, { fill: 'gray', fa: .85, c: 'gray' });
          const p = zmp(0, s.locked ? 0 : s.a, .9), tip = !s.locked && (p < -.08 || p > .14);
          person(g, 0, 0, .9); if (s.locked) return;
          g.arrow(0, .9, s.a * .15, .9, { c: 'green', w: 4 }); g.dot(p, 0, { r: 8, c: tip ? 'red' : 'green', ring: 'white', w: 2 }); g.text(p, -.1, 'ZMP', { fs: 14, bold: 1 });
          g.text(.15, 1.25, tip ? (p < 0 ? '出了脚跟：脚尖翘起' : '出了脚尖：脚跟翘起') : '在脚掌内：脚不翻', { bold: 1, fs: 18, c: tip ? 'red' : 'green' });
        },
        info: s => s.locked ? '' : `p = 0 − (0.9/9.81)×(${n2(s.a)}) = <b>${n2(zmp(0, s.a, .9), 3)}</b> m，脚掌范围 −0.08～0.14 m`
      },
      {
        sec: 'B 倒立摆', title: '倒下有多快',
        g: { q: '两根倒立摆，质心高度分别是 0.5 m 和 1.0 m，支点不动。质心同样偏出支点 2 cm、从静止放开。哪根偏到 10 cm 用时更长？', o: ['高的那根倒得慢，用时更长', '矮的那根倒得慢，用时更长', '两根一样快，和高度无关'], a: 0, why: '偏移按 cosh(ωt) 增长，ω = √(g/h)。高度越大 ω 越小。这就是顶长杆比顶短棍容易的原因。' },
        why: ['走路本质上是一次次把摔倒接住。', '要知道摔得多快。', '日常：手心顶一根棍子｜工业现场：给机器人定反应时间'],
        q: '质心高度怎样决定摔倒的快慢？',
        body: '高度不变的倒立摆，支点在 \\(p\\)：\\[\\ddot x=\\omega^2(x-p),\\quad\\omega=\\sqrt{g/h}\\]这叫<b>线性倒立摆</b>。\\(x\\) 离支点越远，远离得越快。静止放开时 \\(x-p=(x_0-p)\\cosh\\omega t\\)。画面用数值积分同时放两根。拖高度。',
        bodyS: '棍子越长，倒得越慢，你有更多时间把手挪过去接住它。',
        one: 'ω = √(g/h)，越高越慢。', next: '知道怎么倒了，往哪里迈步能停住？',
        ex: { q: '\\(h=0.8\\) m。\\(\\omega\\)？', s: ['\\(\\sqrt{9.81/0.8}\\)'], a: '约 3.50 s⁻¹' },
        scene: '2d', view: { x: [-.7, .9], y: [-.25, 1.35] },
        knobs: [{ k: 'h1', label: '蓝杆高度（m）', min: .3, max: 1.2, step: .1, val: .5 }, { k: 'h2', label: '绿杆高度（m）', min: .3, max: 1.2, step: .1, val: 1 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; ground(g);
          /* 放到矮的那根偏出 45 cm 为止，停一下再重放 */
          const T1 = Math.acosh(.45 / .02) / omega(Math.min(s.h1, s.h2)), tm = s.locked ? 0 : Math.min(T1, (t - s.t0) % (T1 + .7));
          [[s.h1, -.3, 'blue'], [s.h2, .3, 'green']].forEach(([h, p, c]) => { const z = at(run(p + .02, 0, p, h, 2), tm); const x = Math.min(z.x, p + .45); g.dot(p, 0, { r: 6, c: 'mut' }); person(g, p, x, h, { c }); if (!s.locked) g.text(p, -.12, `偏 ${n2((z.x - p) * 100, 0)} cm`, { fs: 14, c }); });
          if (!s.locked) g.text(.1, 1.3, `t = ${n2(tm)} s`, { bold: 1, fs: 18 });
        },
        info: s => { if (s.locked) return ''; const tt = h => Math.acosh(.1 / .02) / omega(h); return `偏到 10 cm：蓝 <b>${n2(tt(s.h1))}</b> s，绿 <b>${n2(tt(s.h2))}</b> s（公式 t = acosh(5)/ω）`; }
      },
      {
        sec: 'B 倒立摆', title: '往哪一步能停住',
        g: { q: '质心高 0.9 m，正好在脚上方，被推得以 0.6 m/s 向前。想一步之后能停住，新的支点应放在哪？', o: ['正好在质心下方，脚下对脚下', '质心前方约 18 cm 处', '质心前方约 60 cm 处'], a: 1, why: '捕获点 ξ = x + v/ω = 0 + 0.6/3.30 ≈ 0.18 m。支点落在这里，质心速度逐渐减到零，停在支点正上方。' },
        why: ['被推了一下，要迈步。', '迈短了还会往前倒，迈长了会弹回来。', '日常：被人推一把，会不自觉地跨一大步｜工业现场：人形机器人的扰动恢复'],
        q: '落脚点放哪才能刚好停住？',
        body: '<b>捕获点</b>（capture point）：\\[\\xi=x+\\frac{\\dot x}{\\omega}\\]支点 \\(p=\\xi\\) 时，质心以指数方式逼近支点并停下。真机要不停微调，差几毫米也会慢慢倒；画面里离 \\(\\xi\\) 不到半格时按正好踩中处理。画面里机器人被推，0 时刻瞬间换脚到你选的位置。拖落脚点。',
        bodyS: '有一个点，踩在那里就能把冲劲正好吃掉。踩不到，就会继续往前或往后倒。',
        hard: '① 倒立摆：\\(\\ddot x=\\omega^2(x-p)\\)。② 对 \\(\\xi=x+\\dot x/\\omega\\) 求导：\\(\\dot\\xi=\\dot x+\\ddot x/\\omega=\\dot x+\\omega(x-p)=\\omega(\\xi-p)\\)。③ 所以 \\(p=\\xi\\) 时 \\(\\dot\\xi=0\\)，捕获点不再动；\\(p\\) 偏在一侧，\\(\\xi-p\\) 按 \\(e^{\\omega t}\\) 越拉越大。④ \\(\\xi\\) 固定时，由定义得 \\(\\dot x=\\omega(\\xi-x)\\)：质心按指数靠近 \\(\\xi\\)，速度趋于零。<br>这一步简化了什么：换脚是瞬间完成的，质心高度不变。',
        one: 'ξ = x + v/ω：踩在这里能停住。', next: '走路不是要停住，而是一步接一步。',
        ex: { q: '\\(h=0.9\\) m，\\(x=0.1\\) m，\\(\\dot x=-0.33\\) m/s。\\(\\xi\\)？', s: ['\\(\\omega=3.30\\)', '\\(0.1-0.33/3.30\\)'], a: '约 0.00 m' },
        scene: '2d', view: { x: [-.55, 1.05], y: [-.25, 1.35] },
        knobs: [{ k: 'p', label: '落脚点（m）', min: -.1, max: .45, step: .01, val: .18 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; ground(g); if (s.locked) { person(g, 0, 0, .9); foot(g, 0); g.arrow(0, .9, .25, .9, { c: 'red', w: 4 }); return; }
          const xc = .6 / omega(.9), pp = Math.abs(s.p - xc) < .005 ? xc : s.p, tr = run(0, .6, pp, .9, 2.6), far = tr.find(o => Math.abs(o.x - pp) > .45), tm = Math.min((t - s.t0) % 2.6, far ? far.t : 2.6), z = at(tr, tm), x = Math.max(-.5, Math.min(z.x, 1));
          const xi = .6 / omega(.9); g.line(xi, -.035, xi, 1.1, { c: 'gold', w: 1.5, dash: true }); g.text(xi, 1.18, '捕获点', { c: 'gold', fs: 14 });
          foot(g, s.p, .12, 'blue'); person(g, s.p, x, .9);
          g.text(.25, 1.3, `t = ${n2(tm)} s　速度 ${n2(z.v)} m/s`, { bold: 1, fs: 17 });
        },
        info: s => s.locked ? '' : (Math.abs(s.p - .6 / omega(.9)) < .005 ? '离捕获点不到半格（5 mm），按正好落在 ξ 上仿真：停住' : s.p < .6 / omega(.9) ? '比捕获点近：还会向前倒' : '比捕获点远：被弹回向后倒') + `；ξ = ${n2(.6 / omega(.9), 3)} m`
      },
      {
        sec: 'B 倒立摆', title: '一步接一步',
        why: ['走路时捕获点总要跑在脚前面。', '每步让偏差恢复原样，步态就周期稳定。', '日常：走得稳的人每步差不多｜工业现场：落脚点规划'],
        q: '连续走路，落脚点怎么定？',
        body: '希望每一步结束时捕获点领先新支点同一个量 \\(b\\)。倒立摆下 \\(\\xi-p\\) 按 \\(e^{\\omega t}\\) 增长，步长 \\(S\\)、步时 \\(T\\) 时：\\[b=\\frac{S}{e^{\\omega T}-1},\\quad p_{下一步}=\\xi-b\\]画面走 6 步，第 2 步末被推一下（速度加 \\(\\Delta v\\)）。拖步长、步时和推力。',
        bodyS: '每迈一步，都瞄准"冲劲的落点"后面一点点；往前被推一下，这一步就迈大些；往后被推，就迈小些。',
        hard: '\\(\\Delta v\\) 很大时，算出的步长超出腿长，这里没有限制。',
        one: '落脚点 = 捕获点减固定偏移。', next: '两只脚同时着地时，力怎么分？',
        ex: { q: '\\(\\omega=3\\)，\\(T=0.5\\) s，\\(S=0.3\\) m。\\(b\\)？', s: ['\\(e^{1.5}=4.48\\)', '\\(0.3/3.48\\)'], a: '约 0.086 m' },
        scene: '2d', view: { x: [-.3, 2.3], y: [-.25, 1.35] },
        knobs: [{ k: 'S', label: '步长 S（m）', min: .1, max: .4, step: .05, val: .25 }, { k: 'T', label: '步时 T（s）', min: .3, max: .6, step: .05, val: .45 }, { k: 'dv', label: '中途推力 Δv（m/s）', min: -.3, max: .3, step: .1, val: .2 }],
        draw(g, s, t) {
          ground(g); const w = walk(s.S, s.T, s.dv), tm = t % (6 * s.T), z = w.out[Math.min(w.out.length - 1, Math.round(tm / .005) + Math.floor(tm / s.T))];
          w.feet.slice(0, 6).forEach(p => foot(g, p, .1, 'gray'));
          person(g, z.p, z.x, .9);
          const xi = z.x + z.v / omega(.9); g.dot(xi, 0, { r: 7, c: 'gold', ring: 'white', w: 2 });
          g.text(.9, 1.28, `金点：捕获点　偏移目标 b = ${n2(w.b, 3)} m`, { bold: 1, fs: 16 });
        },
        info: s => { const w = walk(s.S, s.T, s.dv); return `落脚点（m）：${w.feet.slice(0, 6).map(p => n2(p, 2)).join('、')}`; }
      },
      {
        sec: 'C 两脚分力', title: '四条腿抬一条',
        why: ['四足机器人慢走时每次只抬一条腿。', '剩下三只脚要托得住。', '日常：爬梯子时三点接触｜工业现场：巡检机器狗的静步态'],
        q: '抬起一条腿时，身体应该放在哪里？',
        body: '慢走时加速度小，ZMP 几乎就是质心在地面的投影，要在三只支撑脚围成的三角形里。抬腿前先把身体挪过去。画面俯视：选抬哪条腿，拖质心投影。',
        bodyS: '抬左前腿之前，身体先往右后靠一靠，不然那个角没人撑着。',
        hard: '① 由前面的 \\(p=x_c-\\tfrac{z_c}{g}\\ddot x_c\\)：动作很慢时 \\(\\ddot x_c\\approx0\\)，所以 ZMP 就在质心正下方（前后、左右都一样）。② 三只脚的位置记作 \\(\\mathbf r_i\\)，竖直力 \\(f_i\\) 加起来等于 \\(mg\\)，而且只能推不能拉，\\(f_i\\ge0\\)。③ 力矩平衡给出质心投影 \\(\\mathbf c=\\sum_i\\tfrac{f_i}{mg}\\mathbf r_i\\)。④ 权重都不小于零、加起来是 1，这样的点恰好铺满三只脚围成的三角形。出了三角形，就得有某只脚往下拉地面。<br>这一步简化了什么：动作很慢、忽略摆动腿本身的质量。',
        one: '静步态：质心投影留在支撑三角形里。', next: '两只脚着地时，力具体怎么分？',
        ex: { q: '脚在 \\((\\pm0.3,\\pm0.35)\\)。抬右后腿时，质心投影在正中央行不行？', s: ['剩下的三角形斜边过正中央'], a: '刚好在边上，没有余量' },
        scene: '2d', view: { x: [-.65, .65], y: [-.55, .65] },
        knobs: [{ type: 'chips', k: 'leg', label: '抬起哪条腿', opts: [['0', '左前'], ['1', '右前'], ['2', '左后'], ['3', '右后']], val: '0' }],
        init(s) { s.c = [.08, -.1]; },
        drag: '拖金点挪身体',
        draw(g, s) {
          const up = +s.leg, H = hull(FEET4.filter((_, i) => i !== up));
          g.poly(H, { fill: 'green', fa: .18, c: 'green', w: 2 });
          FEET4.forEach((f, i) => { g.dot(...f, { r: 11, c: i === up ? 'red' : 'blue', hollow: i === up, w: 2 }); g.text(f[0], f[1] + (f[1] > 0 ? .09 : -.09), NAMES[i], { c: 'mut', fs: 13 }); });
          const ok = inside(H, s.c); g.handle('c', s.c, { c: 'gold', min: [-.45, -.45], max: [.45, .45] });
          g.text(0, .58, ok ? '稳：质心投影在三角形里' : '要翻：投影在三角形外', { bold: 1, fs: 17, c: ok ? 'green' : 'red' });
        },
        info: s => `抬起${NAMES[+s.leg]}腿：投影 (${n2(s.c[0])}, ${n2(s.c[1])}) m ${inside(hull(FEET4.filter((_, i) => i !== +s.leg)), s.c) ? '在' : '不在'}支撑三角形内`
      },
      {
        sec: 'C 两脚分力', title: '两只脚分担体重',
        why: ['双脚着地时，总力要分给两只脚。', '分得不好，一只脚负担过重或打滑。', '日常：重心挪到左脚，右脚变轻｜工业现场：步态切换时平滑过渡'],
        q: '知道总地面力和 ZMP，两脚各分多少？',
        body: '总竖直力 \\(F=m(g+\\ddot z)\\)。两脚中心在 \\(x_1,x_2\\)，整体 CoP 要落在 \\(p\\)：\\[f_2=F\\,\\frac{p-x_1}{x_2-x_1},\\quad f_1=F-f_2\\]要求 \\(p\\) 在两脚之间，否则有一只脚要往上拉。和第 9 章两手分担是同一套杠杆。拖 CoP。',
        bodyS: '哪只脚离着力点近，哪只脚扛得多。着力点跑到两脚外面，远的那只脚就抬起来了。',
        one: '力按到 CoP 的杠杆臂反比分配。', next: '水平方向的力还要受摩擦限制。',
        ex: { q: '\\(m=50\\) kg，脚在 0 和 0.3 m，\\(p=0.1\\) m，静止。两脚力？', s: ['\\(F=490.5\\) N', '\\(f_2=490.5\\times0.1/0.3\\)'], a: '\\(f_1=327\\) N，\\(f_2=163.5\\) N' },
        scene: '2d', view: { x: [-.45, .65], y: [-.15, 1.2] },
        knobs: [{ k: 'p', label: 'CoP 位置 p（m）', min: -.1, max: .5, step: .02, val: .12 }],
        draw(g, s) {
          const x1 = 0, x2 = .4, F = 40 * G0, f2 = F * (s.p - x1) / (x2 - x1), f1 = F - f2;
          ground(g); [x1, x2].forEach(x => foot(g, x, .1)); g.text(x1 - .17, .07, 'x₁ = 0', { c: 'mut', fs: 14 }); g.text(x2 + .17, .07, 'x₂ = 0.4 m', { c: 'mut', fs: 14 }); g.line(x1, 0, .2, .8, { c: 'blue', w: 7 }); g.line(x2, 0, .2, .8, { c: 'blue', w: 7 }); g.dot(.2, .8, { r: 14, c: 'gold', ring: 'white', w: 2 });
          [[x1, f1, 'blue'], [x2, f2, 'green']].forEach(([x, f, c]) => { if (f > 0) g.arrow(x, 0, x, f * .0012, { c, w: 6 }); g.text(x, -.09, `${n2(f, 0)} N`, { bold: 1, fs: 15, c: f < 0 ? 'red' : c }); });
          g.dot(s.p, 0, { r: 8, c: 'red', ring: 'white', w: 2 }); g.text(.2, 1.12, (s.p >= x1 && s.p <= x2) ? 'CoP 在两脚之间' : '要求某只脚往下拉地面：做不到', { bold: 1, fs: 17 });
        },
        info: s => { const f2 = 40 * G0 * s.p / .4; return `质量 40 kg，两脚中心在 0 和 0.4 m：左 <b>${n2(40 * G0 - f2, 1)}</b> N，右 <b>${n2(f2, 1)}</b> N`; }
      },
      {
        sec: 'C 两脚分力', title: '是先翻还是先滑',
        why: ['加速太快有两种失败方式。', '要知道哪个限制更紧。', '日常：冰面上走路不敢迈大步｜工业现场：按地面材料设定加速度上限'],
        q: '最大能加速多快？',
        body: '不翻：ZMP 在脚掌内。向前加速时 ZMP 往后移，\\(a\\le g\\,d_{后}/h\\)；刹车时 ZMP 往前移，减速度大小 \\(\\le g\\,d_{前}/h\\)（\\(d_{后},d_{前}\\) 是脚掌在质心后方、前方的长度，本章前面的脚是后 8 cm、前 14 cm）。下面画面算向前加速，\\(d=d_{后}\\)。不滑：水平力在摩擦锥内，\\(\\lvert a\\rvert\\le\\mu g\\)。取小者。拖摩擦系数、脚长和高度。',
        bodyS: '脚长一点，不容易翻；地面糙一点，不容易滑。哪个先撑不住，就受哪个限制。',
        hard: '① 不翻：取质心正下方为 0，\\(p=-\\tfrac hg a\\)。② 向前加速 \\(a>0\\)，\\(p\\) 在后面，要 \\(p\\ge-d_{后}\\)，得 \\(a\\le g\\,d_{后}/h\\)。③ 刹车 \\(a<0\\)，\\(p\\) 在前面，要 \\(p\\le d_{前}\\)，得 \\(\\lvert a\\rvert\\le g\\,d_{前}/h\\)。④ 不滑：地面水平力 \\(F_x=ma\\)，法向力 \\(F_z=mg\\)，摩擦要求 \\(\\lvert F_x\\rvert\\le\\mu F_z\\)，得 \\(\\lvert a\\rvert\\le\\mu g\\)。⑤ 两条都要满足，所以取小的那个。<br>这一步简化了什么：质心高度不变、水平地面、法向力等于体重。',
        one: '最大加速度 = min(g d/h, μ g)。', next: '下一章：轮子不能横着走，怎么去任何地方。',
        ex: { q: '\\(h=0.9\\) m，\\(d=0.09\\) m，\\(\\mu=0.6\\)。最大加速度？', s: ['\\(9.81\\times0.09/0.9=0.981\\)', '\\(\\mu g=5.89\\)'], a: '0.98 m/s²，先翻' },
        scene: '2d', view: { x: [-.2, 4.4], y: [-.6, 3.6], free: true },
        knobs: [{ k: 'mu', label: '摩擦系数 μ', min: .05, max: .8, step: .05, val: .3 }, { k: 'd', label: '质心后方脚长 d（cm）', min: 4, max: 24, step: 2, val: 10 }, { k: 'h', label: '质心高度 h（m）', min: .4, max: 1.2, step: .1, val: .9 }],
        draw(g, s) {
          const a1 = G0 * (s.d / 100) / s.h, a2 = s.mu * G0, m = Math.min(a1, a2);
          [[a1, '不翻上限', 'blue', 1], [a2, '不滑上限', 'gold', 2.6]].forEach(([a, n, c, x]) => { g.rect(x, 0, .9, a * .4, { fill: c, fa: .6, c }); g.text(x + .45, -.28, n, { fs: 15 }); g.text(x + .45, a * .4 + .2, `${n2(a)} m/s²`, { bold: 1, fs: 16 }); });
          g.line(0, 0, 4.2, 0, { c: 'mut', w: 2 }); g.text(2.1, 3.45, a1 < a2 ? '限制来自翻倒' : '限制来自打滑', { bold: 1, fs: 20 });
        },
        info: s => `最大加速度 <b>${n2(Math.min(G0 * s.d / 100 / s.h, s.mu * G0))}</b> m/s²`
      }
    ],
    quiz: [
      { q: '机器人腾空时，什么量不能靠关节运动改变？', o: ['各关节的角度', '整体质心的运动', '手相对躯干的位置', '两脚之间的距离'], a: 1, e: '内力成对抵消，动量只由外力改变。' },
      { q: '压力中心 CoP 一定落在哪里？', o: ['机器人质心的正下方', '两脚连线的正中点', '脚掌接触范围内', '捕获点所在位置'], a: 2, e: '地面只能推，合力作用点在接触区域内。' },
      { q: '向前加速时，零力矩点相对质心正下方往哪移？', o: ['向后移', '向前移', '向上移', '不移动'], a: 0, e: 'p = x − (h/g)a。' },
      { q: '倒立摆高度加大，摔倒怎样变化？', o: ['更快，因为杆更长更重', '速度不变', '取决于质量', '更慢，因为 ω 变小'], a: 3, e: 'ω = √(g/h)。' },
      { q: '支点落在捕获点上，之后会怎样？', o: ['质心以原速度继续前进', '质心趋于支点并停下', '质心立即静止不动', '质心往返振荡不停'], a: 1, e: '这正是捕获点的定义。' },
      { q: '按两个点脚的模型，要求的 CoP 落在两点之外意味着什么？', o: ['两只脚分到一样大的力', '地面给机器人的总力变为零', '有一只脚得往上拉地面', '机器人重心下降得特别快'], a: 2, e: '地面只能推。' }
    ],
    drills: [
      { q: '质心高 \\(0.8\\) m，\\(x_c=0.02\\) m，加速度 \\(-1.5\\) m/s²。脚掌从 −0.07 到 0.13 m。ZMP？脚会翻吗？', en: 'The centre of mass is 0.8 m high at x = 0.02 m and accelerates at −1.5 m/s². The sole spans −0.07 to 0.13 m. Find the ZMP and state whether the foot tips.', s: ['\\(p=x_c-\\tfrac{h}{g}a=0.02+\\tfrac{0.8}{9.81}\\times1.5\\)'], a: '\\(p\\approx0.142\\) m，超过脚尖 0.13 m：脚跟翘起' },
      { q: '质心高 \\(0.9\\) m，位置 0.05 m，前向速度 0.5 m/s。求 \\(\\omega\\) 和捕获点。', en: 'For a linear inverted pendulum with CoM height 0.9 m, position 0.05 m and forward velocity 0.5 m/s, compute ω and the capture point.', s: ['\\(\\omega=\\sqrt{9.81/0.9}=3.30\\)', '\\(\\xi=0.05+0.5/3.30\\)'], a: '\\(\\omega\\approx3.30\\)，\\(\\xi\\approx0.201\\) m' },
      { q: '质量 40 kg，两脚在 \\(x=-0.1\\) 和 \\(0.2\\) m，CoP 在 \\(0.11\\) m，静止。两脚竖直力？', en: 'A 40 kg robot stands with feet at x = −0.1 m and 0.2 m. The centre of pressure is at 0.11 m. Find the vertical force on each foot.', s: ['\\(F=392.4\\) N', '\\(f_2=F\\times(0.11+0.1)/0.3\\)'], a: '\\(f_1\\approx117.7\\) N，\\(f_2\\approx274.7\\) N' }
    ],
    summary: [
      { t: '质心方程', d: '只有外力能改变', f: 'M\\ddot{\\mathbf c}=\\textstyle\\sum\\mathbf f+M\\mathbf g' },
      { t: '零力矩点', d: '出脚掌就翻', f: 'p=x_c-\\tfrac{z_c}{g}\\ddot x_c' },
      { t: '线性倒立摆', d: '越高倒得越慢', f: '\\ddot x=\\tfrac gh(x-p)' },
      { t: '捕获点', d: '踩这里能停住', f: '\\xi=x+\\dot x/\\omega' },
      { t: '两脚分力', d: '杠杆分配', f: 'f_2=F\\tfrac{p-x_1}{x_2-x_1}' }
    ],
    read: [
      { b: 'khatib', s: '按索引查 legged locomotion、ZMP、capture point', t: '步行控制的基本模型' }
    ]
  });
})();
