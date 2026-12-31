/* IN2068 第 11 章：轮子底盘 */
(function () {
  const { fmt, rad, deg, range, mul, T, inv, add, sub, scale } = LA, L = LIB_in2068, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  /* 匀速 (v, w) 走时间 t 的精确解（圆弧） */
  const arc = (q, v, w, t) => { const [x, y, th] = q; if (Math.abs(w) < 1e-9) return [x + v * t * Math.cos(th), y + v * t * Math.sin(th), th]; return [x + v / w * (Math.sin(th + w * t) - Math.sin(th)), y - v / w * (Math.cos(th + w * t) - Math.cos(th)), th + w * t]; };
  /* 侧方挪车：前进 d、左转 φ、后退 d、右转 φ */
  const park = (d, phi, q0 = [0, 0, 0]) => { const a = arc(q0, d, 0, 1), b = arc(a, 0, phi, 1), c = arc(b, -d, 0, 1), e = arc(c, 0, -phi, 1); return [q0, a, b, c, e]; };
  /* 第五段：沿车头直行，把前后偏差 d(1 - cos phi) 抵掉 */
  const fix = (d, phi) => -d * (1 - Math.cos(phi));
  /* 反复动作里走到第 u 段（0..4）中间某处的位姿 */
  const parkAt = (d, phi, u) => { const k = Math.min(4, Math.floor(u)), f = u - k, seq = park(d, phi); return arc(seq[k], [d, 0, -d, 0, fix(d, phi)][k], [0, phi, 0, -phi, 0][k], f); };

  /* 带反馈的仿真（四阶龙格库塔，控制量逐阶重算） */
  const simU = (q0, ctrl, T_, dt = .01) => {
    const f = (q, t) => { const [v, w] = ctrl(q, t); return [v * Math.cos(q[2]), v * Math.sin(q[2]), w]; };
    let q = q0; const out = [q];
    for (let i = 0; i < Math.round(T_ / dt); i++) {
      const t = i * dt, k1 = f(q, t), k2 = f(add(q, scale(k1, dt / 2)), t + dt / 2), k3 = f(add(q, scale(k2, dt / 2)), t + dt / 2), k4 = f(add(q, scale(k3, dt)), t + dt);
      q = add(q, scale(add(add(k1, scale(k2, 2)), add(scale(k3, 2), k4)), dt / 6)); out.push(q);
    }
    return out;
  };
  const cache = {};
  const memo = (key, f) => cache[key] || (cache[key] = f());
  /* 朴素反馈：v 只看纵向误差，w 只看朝向误差 */
  const naive = y0 => memo('n' + y0, () => simU([-.8, y0, .5], q => [-1.5 * (q[0] * Math.cos(q[2]) + q[1] * Math.sin(q[2])), -1.5 * q[2]], 8));
  /* 前视点跟踪圆 */
  const RC = 1, WC = .5;
  const ref = t => ({ p: [RC * Math.cos(WC * t), RC * Math.sin(WC * t)], v: [-RC * WC * Math.sin(WC * t), RC * WC * Math.cos(WC * t)] });
  const look = (q, b) => [q[0] + b * Math.cos(q[2]), q[1] + b * Math.sin(q[2])];
  const toVW = (th, b, u) => [Math.cos(th) * u[0] + Math.sin(th) * u[1], (-Math.sin(th) * u[0] + Math.cos(th) * u[1]) / b];
  const track = b => memo('t' + b, () => simU([.6, -.3, PI / 2], (q, t) => { const r = ref(t), p = look(q, b), u = add(r.v, scale(sub(r.p, p), 2)); return toVW(q[2], b, u); }, 10));
  /* 沿直线 y = 0 走 */
  const line = (ke, kt, v = .5) => memo('l' + ke + ',' + kt, () => simU([0, .5, 0], q => [v, -ke * v * q[1] - kt * wrap(q[2])], 10));

  const car = (g, q, o = {}) => { const [x, y, th] = q, c = Math.cos(th), s = Math.sin(th), P = [[.14, .09], [.14, -.09], [-.14, -.09], [-.14, .09]].map(([a, b]) => [x + a * c - b * s, y + a * s + b * c]); g.poly(P, { fill: o.c || 'blue', fa: o.fa || .35, c: o.c || 'blue', w: 2 }); g.line(x, y, x + .18 * c, y + .18 * s, { c: 'white', w: 2 }); g.dot(x, y, { r: 4, c: o.c || 'blue' }); };
  const trail = (g, out, c = 'gold', w = 2) => g.path(out.filter((_, i) => i % 3 === 0).map(q => [q[0], q[1]]), { c, w });

  /* 底盘 + 两连杆臂（俯视）：控制量 (v, w, dq1, dq2) */
  const AL = [.4, .35], MOUNT = .1;
  const mm = st => { const [x, y, th, a, b] = st, m = [x + MOUNT * Math.cos(th), y + MOUNT * Math.sin(th)], e = [m[0] + AL[0] * Math.cos(th + a), m[1] + AL[0] * Math.sin(th + a)], h = [e[0] + AL[1] * Math.cos(th + a + b), e[1] + AL[1] * Math.sin(th + a + b)]; return { m, e, h }; };
  const mmJ = st => { const { m, e, h } = mm(st), th = st[2], perp = p => [-(h[1] - p[1]), h[0] - p[0]]; const cols = [[Math.cos(th), Math.sin(th)], perp([st[0], st[1]]), perp(m), perp(e)]; return [cols.map(c => c[0]), cols.map(c => c[1])]; };
  const wsolve = (J, v, wb) => { const Wi = [1 / wb, 1 / wb, 1, 1], JW = J.map(r => r.map((x, i) => x * Wi[i])), A = mul(JW, T(J)); return mul(T(JW), mul(inv(add(A, [[1e-4, 0], [0, 1e-4]])), v)); };
  const mmStep = (st, u, dt) => { const [x, y, th, a, b] = st; return [x + u[0] * Math.cos(th) * dt, y + u[0] * Math.sin(th) * dt, th + u[1] * dt, a + u[2] * dt, b + u[3] * dt]; };
  const reach = (wb, T_ = 5, dt = .01) => memo('r' + wb, () => { let st = [0, 0, 0, rad(30), rad(60)]; const goal = [1.6, .7], out = [st]; for (let i = 0; i < Math.round(T_ / dt); i++) { const e = sub(goal, mm(st).h); st = mmStep(st, wsolve(mmJ(st), scale(e, 1.2), wb), dt); out.push(st); } return out; });
  const drawMM = (g, st, o = {}) => { const { m, e, h } = mm(st); car(g, st.slice(0, 3), o); g.line(...m, ...e, { c: 'green', w: 6, a: o.a }); g.line(...e, ...h, { c: 'green', w: 6, a: o.a }); g.dot(...m, { r: 5, c: 'white' }); g.dot(...h, { r: 8, c: 'red', ring: 'white', w: 2 }); };

  RCI.chapter(11, {
    title: '轮子底盘', en: 'Wheeled Mobile Bases',
    intro: {
      need: '第 2 章的转动和速度；第 6 章的零空间与加权伪逆。',
      goals: ['说出轮子底盘为什么不能横移却到得了任何位姿', '用一个李括号算出"挪出来"的方向', '解释为什么简单反馈停不到指定位姿', '用前视点把速度指令换成 v 和 ω', '让底盘和手臂分担手的运动']
    },
    steps: [
      {
        sec: 'A 能去哪', title: '侧面那个车位',
        g: { q: '小车的轮子不能侧滑。目标位姿在车的正右侧 40 cm 处、车头朝向不变。能不能开过去？', o: ['开不过去，轮子根本不能横着走', '开得过去，靠前后和转向组合', '只能开到附近，朝向一定对不上'], a: 1, why: '每一刻确实只能沿车头方向走，但把"前进、转、后退、转回"串起来，净效果会有侧向位移；前后多出来的那点，再直走一段就抵掉了。' },
        why: ['机器人端着水杯，要挪到桌子侧面。', '轮子不能横着滑，得想清楚它能到哪。', '日常：停车时车位就在正旁边｜工业现场：叉车靠边取货'],
        q: '这一刻不能横走，是否永远到不了侧边？',
        body: 'ED160028 第 7 章第 10 步讲过非完整约束：\\(\\dot x\\sin\\theta-\\dot y\\cos\\theta=0\\)。这里往前一步看"能去哪"。独轮车模型只有两个输入，线速度 \\(v\\) 和转速 \\(\\omega\\)：\\[\\dot x=v\\cos\\theta,\\ \\dot y=v\\sin\\theta,\\ \\dot\\theta=\\omega\\]画面先做四段动作：前进、左转、后退、转回；做完车偏前了一点，第五段沿车头直线退回来。拖段长和转角。',
        bodyS: '没有横着走的按钮，但可以用几个动作拼出横移的效果。',
        one: '瞬时不能横移，但能拼出横移。', next: '前四段动作的净位移到底多大？',
        ex: { q: '车头朝 \\(x\\)，前进 0.3 m 后停下。现在位置？', s: ['\\(\\theta=0\\)'], a: '\\((0.3,\\ 0)\\)' },
        scene: '2d', view: { x: [-.55, .75], y: [-.75, .4] },
        knobs: [{ k: 'd', label: '前后走多远（m）', min: .1, max: .5, step: .1, val: .4 }, { k: 'phi', label: '转多少度', min: 15, max: 90, step: 15, val: 90 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; const phi = rad(s.phi);
          g.line(-.55, -.4, .75, -.4, { c: 'green', w: 1.5, dash: true }); car(g, [0, -.4, 0], { c: 'green', fa: .15 }); g.text(.35, -.55, '目标位姿', { c: 'green', fs: 14 });
          if (s.locked) { car(g, [0, 0, 0]); return; }
          const u = Math.min(5, ((t - s.t0) % 7)); trail(g, range(Math.floor(u * 25) + 1, i => parkAt(s.d, phi, i / 25)), 'gold', 2);
          car(g, parkAt(s.d, phi, u));
          g.text(.1, .32, `五段后净位移 ${vec(parkAt(s.d, phi, 5).slice(0, 2), 3)} m`, { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : (() => { const q = park(s.d, rad(s.phi))[4]; return `前四段：向前 <b>${n2(q[0], 3)}</b> m、向右 <b>${n2(-q[1], 3)}</b> m，朝向回到 ${n2(deg(q[2]), 1)}°；第五段再退 ${n2(q[0], 3)} m`; })()
      },
      {
        sec: 'A 能去哪', title: '动作缩小一半',
        g: { q: '上一步的四段动作，把"走的距离"和"转的角度"都缩小到原来的一半（很小的情况下）。侧向净位移大约变成原来的多少？', o: ['约一半，和动作成正比', '约八分之一', '约四分之一'], a: 2, why: '侧向位移是 d·sin φ。两个量都小时约等于 d·φ，各减半后乘积是四分之一。这叫二阶小量。' },
        why: ['想知道微小动作能攒出什么。', '想知道动作变小以后效果怎么变。', '日常：停车位窄时来回微调｜工业现场：路径规划里的小段机动'],
        q: '小机动的净位移按什么规律缩小？',
        body: '四段动作从 \\(\\theta=0\\) 出发，净位移可以精确算出：\\[\\Delta x=d(1-\\cos\\varphi),\\qquad\\Delta y=-d\\sin\\varphi\\]取 \\(d=\\varphi=\\varepsilon\\) 很小：\\(\\Delta y\\approx-\\varepsilon^2\\)，而每个单独动作是 \\(\\varepsilon\\)。侧向位移是<b>二阶</b>的。拖缩放倍数。',
        bodyS: '动作越小，挤出的横移越小得更快：来回挪的次数要多很多。',
        one: '侧移正比于 ε²。', next: '这个二阶效果有没有现成的公式？',
        ex: { q: '\\(d=0.2\\) m，\\(\\varphi=30^\\circ\\)。净位移？', s: ['\\(0.2(1-0.866)\\)', '\\(-0.2\\times0.5\\)'], a: '\\((0.027,\\ -0.1)\\) m' },
        scene: '2d', view: { x: [-.15, 1.2], y: [-.3, .5], free: true },
        knobs: [{ k: 'k', label: '缩放倍数', min: .125, max: 1, step: .125, val: 1 }],
        draw(g, s) {
          const d = .5 * s.k, phi = rad(45) * s.k, q = park(d, phi)[4];
          const ks = range(33, i => i / 32), P = ks.map(k => [k, -park(.5 * k, rad(45) * k)[4][1]]);
          /* 猜之前不画曲线：曲线形状就是答案 */
          g.axes({ xl: '缩放', yl: '侧移 m', xt: [.25, .5, .75, 1], yt: [.1, .2, .3], at: [0, 0] });
          if (s.locked) { g.text(.6, .45, '缩放 1 倍：走 0.5 m，转 45°', { bold: 1, fs: 16 }); g.dot(1, -park(.5, rad(45))[4][1], { r: 7, c: 'red', ring: 'white', w: 2 }); return; }
          g.path(P, { c: 'blue', w: 3 });
          g.dot(s.k, -q[1], { r: 8, c: 'red', ring: 'white', w: 2 }); g.text(.6, .45, `缩放 ${n2(s.k, 3)} 倍：侧移 ${n2(-q[1], 4)} m`, { bold: 1, fs: 17 });
        },
        info: s => s.locked ? '' : (() => { const a = -park(.5 * s.k, rad(45) * s.k)[4][1], b = -park(.5, rad(45))[4][1]; return `和原来相比：<b>${n2(a / b, 3)}</b> 倍（ε² 近似给 ${n2(s.k * s.k, 3)}）`; })()
      },
      {
        sec: 'A 能去哪', title: '藏着的第三个方向',
        why: ['两个输入凑出三个自由度。', '这个凑出来的方向有公式。', '日常：拧瓶盖的同时轻轻提一下，能解开卡住的盖子｜工业现场：分析底盘能否控制到任意位姿'],
        q: '两个输入方向怎样生出第三个方向？',
        body: '写成 \\(\\dot{\\mathbf q}=\\mathbf g_1v+\\mathbf g_2\\omega\\)，\\(\\mathbf g_1=(\\cos\\theta,\\sin\\theta,0)\\)，\\(\\mathbf g_2=(0,0,1)\\)。<b>李括号</b>\\[[\\mathbf g_1,\\mathbf g_2]=\\frac{\\partial\\mathbf g_2}{\\partial\\mathbf q}\\mathbf g_1-\\frac{\\partial\\mathbf g_1}{\\partial\\mathbf q}\\mathbf g_2=(\\sin\\theta,\\,-\\cos\\theta,\\,0)\\]正是侧向。三个向量张满三维，这个系统<b>可控</b>。拖朝向。',
        bodyS: '前进和转头交替着做，会长出一个"横移"的方向。',
        hard: '四段小动作各持续 \\(\\varepsilon\\) 时，净位移就是 \\(\\varepsilon^2[\\mathbf g_1,\\mathbf g_2]\\) 加更高阶项。',
        one: '李括号给出侧向，三个方向张满。', next: '到得了任何地方，能用反馈稳稳停住吗？',
        ex: { q: '\\(\\theta=30^\\circ\\)。\\([\\mathbf g_1,\\mathbf g_2]\\)？', s: ['\\((\\sin30^\\circ,-\\cos30^\\circ,0)\\)'], a: '\\((0.5,\\ -0.866,\\ 0)\\)' },
        scene: '2d', view: { x: [-1.2, 1.2], y: [-.85, .95] },
        knobs: [{ k: 'th', label: '车头朝向（°）', min: 0, max: 360, step: 15, val: 30 }],
        draw(g, s) {
          const th = rad(s.th), q = [0, 0, th]; car(g, q);
          g.arrow(0, 0, .55 * Math.cos(th), .55 * Math.sin(th), { c: 'gold', w: 5 }); g.arrow(0, 0, .55 * Math.sin(th), -.55 * Math.cos(th), { c: 'red', w: 5 }); g.arc(0, 0, .28, 0, 1.6 * PI, { c: 'green', w: 3 });
          g.text(0, .85, '金：g1 前进　绿：g2 转向　红：李括号', { c: 'mut', fs: 14 });
        },
        info: s => { const th = rad(s.th); return `g1 = ${vec([Math.cos(th), Math.sin(th), 0])}<br>[g1, g2] = ${vec([Math.sin(th), -Math.cos(th), 0])}，和 g1 垂直`; }
      },
      {
        sec: 'B 怎么控', title: '照搬比例控制',
        g: { q: '机器人想停到原点、车头朝 x。起点在 (−0.8, 0.5) m、车头朝向 0.5 rad（约 29°，斜着朝上）。用很自然的反馈：v 正比于"沿车头方向的位置误差"，ω 正比于朝向误差。最后停在哪？侧向偏差指离 x 轴多远。', o: ['侧向偏差没消掉', '准确停在原点、朝向正确', '一直绕着原点转圈停不住'], a: 0, why: '朝向误差先归零后，车头对准 x；侧向偏差 y 再也没有任何反馈去碰它。第 5 章那种简单反馈在这里失灵了。偏差还比起步时大：起步车头斜着朝上，朝目标开的这一段先往上走了一截（0.5 → 0.66 m）。' },
        why: ['最顺手的控制写法，用在小车上行不行？', '上机前要先推一遍。', '日常：倒车进车位｜工业现场：底盘泊车'],
        q: '这样的反馈能让车停到哪里？',
        body: '<b>Brockett 定理</b>说：像这样的非完整系统，不存在连续的静态状态反馈能把它镇定到一个固定位姿。可控不等于能用光滑反馈停住。实际办法：分段控制、时变反馈，或放宽要求（只控位置，或跟一条轨迹）。画面跑朴素反馈，拖起点侧向偏差。',
        bodyS: '能开过去，不代表一脚油门加一把方向就能自动停进去。',
        hard: '这里只验证这一个控制器失败；定理说的是所有连续静态反馈。',
        one: '连续静态反馈停不到固定位姿。', next: '那就换个问题：控车头前面的一个点。',
        ex: { q: '把目标换成"只要位置，朝向随意"，Brockett 的限制还挡路吗？', s: ['那是另一个问题，状态只剩 2 维，输入也 2 个'], a: '不挡，有光滑反馈能做到' },
        scene: '2d', view: { x: [-1.1, .6], y: [-.35, .95] },
        knobs: [{ k: 'y0', label: '起点侧向偏差（m）', min: 0, max: .8, step: .1, val: .5 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; car(g, [0, 0, 0], { c: 'green', fa: .15 });
          const out = naive(s.y0); if (s.locked) { car(g, out[0]); return; }
          const i = Math.min(out.length - 1, Math.round((t - s.t0) % 9 / .01)); trail(g, out.slice(0, i + 1)); car(g, out[i]);
          g.text(-.25, .85, `剩余侧向偏差 ${n2(out[i][1], 2)} m`, { bold: 1, fs: 18 });
        },
        info: s => { if (s.locked) return ''; const e = naive(s.y0).at(-1); return `8 s 时位姿 (${n2(e[0])}, ${n2(e[1])}, ${n2(deg(e[2]), 1)}°)`; }
      },
      {
        sec: 'B 怎么控', title: '盯着车头前面的点',
        why: ['控制中心点受约束。', '控制前面一个点，就能任意给速度。', '日常：开车时眼睛盯前面几米处｜工业现场：移动机器人轨迹跟踪常用'],
        q: '怎样把"这个点往哪走"换成 v 和 ω？',
        body: '取车轴中心前方距离 \\(b\\) 处的点 \\(\\mathbf p\\)：\\[\\dot{\\mathbf p}=\\begin{bmatrix}\\cos\\theta&-b\\sin\\theta\\\\ \\sin\\theta&b\\cos\\theta\\end{bmatrix}\\begin{bmatrix}v\\\\\\omega\\end{bmatrix}\\]\\(b\\ne0\\) 时可逆。要让点以速度 \\(\\mathbf u\\) 走：\\[v=u_x\\cos\\theta+u_y\\sin\\theta,\\quad\\omega=\\frac{-u_x\\sin\\theta+u_y\\cos\\theta}{b}\\]拖想要的速度方向和 \\(b\\)。',
        bodyS: '车身走不了侧方，但车头前面的那个点能往任何方向走。',
        one: '点不在轮轴上，就能任意指定它的速度。', next: '让这个点去追一条轨迹。',
        ex: { q: '\\(b=0.1\\) m，\\(\\theta=0\\)，想让点以 \\((0.2,0.05)\\) m/s 走。\\(v,\\omega\\)？', s: ['\\(v=0.2\\)', '\\(\\omega=0.05/0.1\\)'], a: '\\(v=0.2\\) m/s，\\(\\omega=0.5\\) rad/s' },
        scene: '2d', view: { x: [-.7, .9], y: [-.65, .75] },
        knobs: [{ k: 'dir', label: '想要的方向（°）', min: 0, max: 360, step: 15, val: 90 }, { k: 'b', label: '前视距离 b（m）', min: .1, max: .5, step: .05, val: .25 }],
        draw(g, s) {
          const q = [0, 0, 0], p = look(q, s.b), u = [.2 * Math.cos(rad(s.dir)), .2 * Math.sin(rad(s.dir))], [v, w] = toVW(0, s.b, u);
          car(g, q); g.dot(...p, { r: 7, c: 'red', ring: 'white', w: 2 }); g.arrow(p[0], p[1], p[0] + u[0] * 2, p[1] + u[1] * 2, { c: 'red', w: 4 }); g.arrow(0, 0, v * 2, 0, { c: 'gold', w: 5 });
          g.text(0, .65, `v = ${n2(v)} m/s　ω = ${n2(w)} rad/s`, { bold: 1, fs: 18 }); g.text(0, -.5, '红：点的速度　金：车身前进速度', { c: 'mut', fs: 13 });
        },
        info: s => { const [v, w] = toVW(0, s.b, [.2 * Math.cos(rad(s.dir)), .2 * Math.sin(rad(s.dir))]); return `v = <b>${n2(v, 3)}</b> m/s，ω = <b>${n2(w, 3)}</b> rad/s`; }
      },
      {
        sec: 'B 怎么控', title: '追着圆走',
        g: { q: '用前视点追踪一个半径 1 m 的圆，起点偏离圆。把前视距离 b 从 30 cm 减到 10 cm，转速指令最大值会怎样？', o: ['变小，点离车轴越近越好控', '变大，同样横向速度要转得更猛', '不变，b 只影响位置不影响 ω'], a: 1, why: 'ω = (横向分量)/b。b 越小，同样的横向修正需要越大的转速。b 太小会超过电机能力。' },
        why: ['跟踪轨迹时，b 是主要的调参量。', '它到底影响什么，要心里有数。', '日常：开车时眼睛看多远｜工业现场：前视距离怎么设'],
        q: '前视距离怎样影响控制？',
        body: '反馈 \\(\\mathbf u=\\dot{\\mathbf p}_d+k(\\mathbf p_d-\\mathbf p)\\)（这里 \\(k=2\\)），再按上一步换成 \\(v,\\omega\\)。前视点的误差按 \\(e^{-kt}\\) 衰减，与 \\(b\\) 无关；但 \\(\\omega\\) 指令与 \\(1/b\\) 有关。仿真跑 10 秒。拖 \\(b\\)。',
        bodyS: '盯得太近，为了追上稍有偏差就得猛打方向。',
        hard: '车轴中心并不在那个圆上：稳定后它的半径是 \\(\\sqrt{R^2-b^2}\\)，偏内约 \\(b^2/(2R)\\)。',
        one: 'b 小则 ω 大。', next: '沿直线走时，偏了怎么拉回来？',
        ex: { q: '圆半径 1 m，角速度 0.5 rad/s。参考点速度大小？', s: ['\\(R\\omega_r\\)'], a: '0.5 m/s' },
        scene: '2d', view: { x: [-1.6, 1.6], y: [-1.3, 1.45] },
        knobs: [{ k: 'b', label: '前视距离 b（m）', min: .1, max: .4, step: .05, val: .3 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; g.circle(0, 0, RC, { c: 'green', w: 2, dash: true });
          const out = track(s.b); if (s.locked) { car(g, out[0]); return; }
          const tm = (t - s.t0) % 11, i = Math.min(out.length - 1, Math.round(tm / .01)); g.path(out.slice(0, i + 1).filter((_, j) => j % 3 === 0).map(q => look(q, s.b)), { c: 'gold', w: 2 }); car(g, out[i]); g.dot(...look(out[i], s.b), { r: 6, c: 'red' }); g.dot(...ref(Math.min(10, tm)).p, { r: 6, c: 'green' });
        },
        info: s => { if (s.locked) return ''; const out = track(s.b), wm = Math.max(...out.map((q, i) => { const r = ref(i * .01), u = add(r.v, scale(sub(r.p, look(q, s.b)), 2)); return Math.abs(toVW(q[2], s.b, u)[1]); })); return `最大转速指令 <b>${n2(wm, 1)}</b> rad/s；10 s 时点的误差 ${n2(Math.hypot(...sub(ref(10).p, look(out.at(-1), s.b))) * 100, 2)} cm`; }
      },
      {
        sec: 'B 怎么控', title: '贴着直线走',
        why: ['很多场合只要沿走廊中线走。', '这时能用小角度线性控制。', '日常：在走廊里不蹭墙走｜工业现场：AGV 沿磁条行驶'],
        q: '偏离直线了，怎么打方向？',
        body: '匀速 \\(v\\)，横向偏差 \\(e\\)，朝向 \\(\\theta\\)。小角度下 \\(\\dot e\\approx v\\theta\\)。取 \\(\\omega=-k_e v e-k_\\theta\\theta\\)，得\\[\\ddot e+k_\\theta\\dot e+v^2k_e e=0\\]是第 5 章那样的二阶系统。画面按非线性模型仿真。拖两个增益。',
        bodyS: '偏了就朝回来的方向打，回来快到中线时提前回正。',
        hard: '线性结论只在偏角小时精确。',
        one: '线性化后就是二阶阻尼系统。', next: '有没有能横着走的底盘？',
        ex: { q: '\\(v=1\\)，\\(k_e=4\\)，\\(k_\\theta=4\\)。阻尼类型？', s: ['\\(s^2+4s+4=(s+2)^2\\)'], a: '临界阻尼' },
        scene: '2d', view: { x: [-.3, 4.3], y: [-.7, .95] },
        knobs: [{ k: 'ke', label: '横向增益 \\(k_e\\)', min: 2, max: 20, step: 2, val: 8 }, { k: 'kt', label: '朝向增益 \\(k_\\theta\\)', min: 1, max: 8, step: 1, val: 4 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; g.line(-.3, 0, 4.3, 0, { c: 'green', w: 2, dash: true });
          const out = line(s.ke, s.kt), tm = (t - s.t0) % 9, i = Math.min(out.length - 1, Math.round(tm / .01));
          trail(g, out.slice(0, i + 1)); car(g, out[i]);
          g.text(2, .85, `偏差 ${n2(out[i][1] * 100, 1)} cm`, { bold: 1, fs: 18 });
        },
        info: s => { const w = .5 * Math.sqrt(s.ke), z = s.kt / (2 * w); return `线性模型阻尼比 ζ = <b>${n2(z)}</b>（${z < .999 ? '会过冲' : '不过冲'}）`; }
      },
      {
        sec: 'B 怎么控', title: '能横着走的轮子',
        why: ['换一种轮子，约束就没了。', '代价是结构复杂、抓地弱。', '日常：办公椅的脚轮能往任意方向滑｜工业现场：仓库里的全向底盘'],
        q: '三个全向轮怎样让车往任意方向走？',
        body: '全向轮沿轮面方向主动驱动，垂直方向可自由滚动。三个轮装在 \\(\\alpha_i=90^\\circ,210^\\circ,330^\\circ\\)、距中心 \\(R\\) 处：\\[s_i=-\\sin\\alpha_i\\,v_x+\\cos\\alpha_i\\,v_y+R\\,\\omega\\]\\(3\\times3\\) 矩阵可逆，任意 \\((v_x,v_y,\\omega)\\) 都能实现，没有速度约束。拖三个指令。',
        bodyS: '轮子上的小滚子让它在不用劲的方向上顺势滑过去。',
        one: '全向底盘：三个速度指令任意给。', next: '底盘再装一条手臂。',
        ex: { q: '\\(v_x=1,\\ v_y=0,\\ \\omega=0\\)。第一个轮（\\(90^\\circ\\)）的速度？', s: ['\\(-\\sin90^\\circ\\times1\\)'], a: '\\(-1\\)' },
        scene: '2d', view: { x: [-1, 1], y: [-.75, .95] },
        knobs: [{ k: 'vx', label: '向右速度 \\(v_x\\)', min: -1, max: 1, step: .5, val: 0 }, { k: 'vy', label: '向上速度 \\(v_y\\)', min: -1, max: 1, step: .5, val: 1 }, { k: 'w', label: '转速 ω', min: -2, max: 2, step: 1, val: 0 }],
        draw(g, s) {
          const Rr = .45; g.circle(0, 0, Rr, { fill: 'blue', fa: .2, c: 'blue', w: 2 });
          [90, 210, 330].forEach((a, i) => { const al = rad(a), p = [Rr * Math.cos(al), Rr * Math.sin(al)], d = [-Math.sin(al), Math.cos(al)], sp = -Math.sin(al) * s.vx + Math.cos(al) * s.vy + Rr * s.w; g.line(p[0] - d[0] * .1, p[1] - d[1] * .1, p[0] + d[0] * .1, p[1] + d[1] * .1, { c: 'gray', w: 12 }); g.arrow(p[0], p[1], p[0] + d[0] * sp * .22, p[1] + d[1] * sp * .22, { c: 'gold', w: 4 }); g.text(p[0] * 1.55, p[1] * 1.4, `轮${i + 1}: ${n2(sp)}`, { fs: 14 }); });
          g.arrow(0, 0, s.vx * .25, s.vy * .25, { c: 'green', w: 6 });
        },
        info: s => `轮速 ${vec([90, 210, 330].map(a => -Math.sin(rad(a)) * s.vx + Math.cos(rad(a)) * s.vy + .45 * s.w))} m/s（R = 0.45 m）`
      },
      {
        sec: 'C 底盘加手臂', title: '手要横着移',
        why: ['手臂装在底盘上，手的运动由两者合成。', '底盘不能横移，手臂可以补。', '日常：端着托盘挪步，手臂同时调整｜工业现场：移动操作机器人'],
        q: '底盘加手臂，手能往任意方向走吗？',
        body: '把控制量并成 \\((v,\\omega,\\dot q_1,\\dot q_2)\\)，手速 \\(\\dot{\\mathbf h}=\\mathbf J\\mathbf u\\)。4 个输入管 2 维手速，多出 2 维冗余。用加权最小范数（第 6 章）分配。底盘权重大表示"少动底盘"。画面要手向侧面走，拖权重。',
        bodyS: '手要往旁边移，底盘挪不过去的部分，胳膊弯一弯就补上了。',
        hard: '底盘的"不能横移"已经包含在 \\(\\mathbf u\\) 里：它没有侧向速度这一项。',
        one: '合并雅可比，冗余按权重分配。', next: '要够很远的目标，权重会决定谁先动。',
        ex: { q: '\\(\\mathbf J\\) 是几行几列？', s: ['手速 2 维，输入 4 个'], a: '2 行 4 列' },
        scene: '2d', view: { x: [-.6, 1.5], y: [-.5, 1.2] },
        knobs: [{ k: 'wb', label: '底盘权重', min: .2, max: 10, step: .2, val: 1 }],
        draw(g, s) {
          const st = [0, 0, 0, rad(30), rad(60)]; drawMM(g, st); const h = mm(st).h, u = wsolve(mmJ(st), [0, .2], s.wb);
          g.arrow(h[0], h[1], h[0], h[1] + .3, { c: 'red', w: 4 });
          g.text(.45, 1.1, `底盘 v = ${n2(u[0])}，ω = ${n2(u[1])}　关节 ${vec(u.slice(2))}`, { bold: 1, fs: 15 });
        },
        info: s => { const u = wsolve(mmJ([0, 0, 0, rad(30), rad(60)]), [0, .2], s.wb); return `实现的手速 ${vec(mul(mmJ([0, 0, 0, rad(30), rad(60)]), u), 3)}（要求 (0, 0.2)）`; }
      },
      {
        sec: 'C 底盘加手臂', title: '走过去够杯子',
        why: ['远处的东西光靠手臂够不到。', '权重决定是先走还是先伸手。', '日常：杯子在桌子那头，人会边走边伸手｜工业现场：取料机器人'],
        q: '同样够到目标，权重不同路径有什么不同？',
        body: '仿真：\\(\\mathbf u=\\mathbf J_W^{+}\\,k(\\mathbf h_d-\\mathbf h)\\)，积分 5 秒。目标在 1.6 m 外。底盘权重大时先伸手臂、底盘少动；权重小时底盘冲得多。拖权重，看轨迹和手臂最后的弯曲程度。手臂伸直时雅可比接近奇异，方程里加了很小的阻尼。',
        bodyS: '设得"底盘很懒"，手臂会先伸得笔直；底盘勤快，胳膊就保持舒服的弯。',
        hard: '实际系统还会在零空间里让手臂回到舒服姿势（第 6 章）。',
        one: '权重决定底盘与手臂怎么分工。', next: '下一章：看着目标，把整件事连起来。',
        ex: { q: '\\(\\mathbf J=[2,1]\\)，权重 \\(\\mathrm{diag}(1,4)\\)，要手速 3。分给两个输入？', s: ['\\(\\mathbf W^{-1}\\mathbf J^\\top=(2,0.25)\\)', '\\(\\mathbf J\\mathbf W^{-1}\\mathbf J^\\top=4.25\\)'], a: '\\((1.41,\\ 0.18)\\)' },
        scene: '2d', view: { x: [-.45, 2.1], y: [-.45, 1.3] },
        knobs: [{ k: 'wb', label: '底盘权重', min: .2, max: 10, step: .2, val: 6 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; const out = reach(s.wb), i = Math.min(out.length - 1, Math.round(((t - s.t0) % 6) / .01));
          g.dot(1.6, .7, { r: 11, c: 'gold', hollow: true, w: 3 });
          g.path(out.slice(0, i + 1).filter((_, j) => j % 5 === 0).map(st => mm(st).h), { c: 'gold', w: 2 }); drawMM(g, out[i]);
          g.text(.8, 1.22, `离目标 ${n2(Math.hypot(...sub([1.6, .7], mm(out[i]).h)) * 100, 1)} cm`, { bold: 1, fs: 18 });
        },
        info: s => { const e = reach(s.wb).at(-1); return `底盘走了 <b>${n2(Math.hypot(e[0], e[1]), 2)}</b> m，肘角 ${n2(deg(wrap(e[4])), 0)}°，手误差 ${n2(Math.hypot(...sub([1.6, .7], mm(e).h)) * 100, 1)} cm`; }
      }
    ],
    quiz: [
      { q: '独轮车的瞬时速度限制是什么？', o: ['不能原地转向', '不能倒车', '不能侧移', '朝向不能改变'], a: 2, e: '车轮不侧滑。' },
      { q: '可控性里李括号给出的方向是什么？', o: ['和前进方向相同', '竖直向上', '朝向角方向', '与车头垂直的侧向'], a: 3, e: '前进与转向交替生成侧向。' },
      { q: 'Brockett 定理对独轮车说了什么？', o: ['光滑静态反馈停不稳', '任何办法都停不到位姿', '不需要反馈就能停住', '只能控制朝向不能控位置'], a: 0, e: '可控，但要时变或不连续反馈。' },
      { q: '前视点方法要求什么？', o: ['车必须全向', '前视距离不为零', '前视点取在轮轴上', '转速必须恒定'], a: 1, e: 'b = 0 时矩阵不可逆。' },
      { q: '前视距离缩小，同样的横向修正需要什么？', o: ['更小的转速', '更大的前进距离', '更长的时间不变转速', '更大的转速'], a: 3, e: 'ω = 横向分量 / b。' },
      { q: '全向三轮底盘相比独轮车多了什么？', o: ['能直接横移', '更高的载重', '不需要电机', '朝向不能改变'], a: 0, e: '没有非完整约束。' }
    ],
    drills: [
      { q: '独轮车从原点朝 \\(x\\) 出发：前进 0.4 m，左转 30°，后退 0.4 m，右转 30°。净位移和朝向？', en: 'A unicycle robot starts at the origin facing x. It drives forward 0.4 m, turns left by 30°, drives back 0.4 m and turns right by 30°. Find the net displacement and final heading.', s: ['\\(\\Delta x=0.4(1-\\cos30^\\circ)\\)', '\\(\\Delta y=-0.4\\sin30^\\circ\\)'], a: '\\((0.054,\\ -0.2)\\) m，朝向不变' },
      { q: '前视距离 0.2 m，车头 \\(\\theta=90^\\circ\\)，想让前视点以 \\((0.1,0)\\) m/s 走。求 \\(v,\\omega\\)。', en: 'With look-ahead distance 0.2 m and heading θ = 90°, the look-ahead point should move with velocity (0.1, 0) m/s. Find v and ω.', s: ['\\(v=0.1\\cos90^\\circ+0=0\\)', '\\(\\omega=(-0.1\\sin90^\\circ)/0.2\\)'], a: '\\(v=0\\)，\\(\\omega=-0.5\\) rad/s' },
      { q: '沿直线控制：\\(v=0.5\\) m/s，\\(k_e=8\\)，\\(k_\\theta=4\\)。写出线性化误差方程并判断阻尼。', en: 'Line following with v = 0.5 m/s, k_e = 8 and k_θ = 4. Write the linearised lateral error equation and classify the damping.', s: ['\\(\\ddot e+4\\dot e+v^2k_e e=0\\)，\\(v^2k_e=2\\)', '\\(\\zeta=4/(2\\sqrt2)\\)'], a: '\\(\\ddot e+4\\dot e+2e=0\\)，\\(\\zeta\\approx1.41\\)，过阻尼' }
    ],
    summary: [
      { t: '非完整约束', d: '限速度不限位置', f: '\\dot x\\sin\\theta=\\dot y\\cos\\theta' },
      { t: '李括号', d: '生出侧向', f: '[\\mathbf g_1,\\mathbf g_2]=(\\sin\\theta,-\\cos\\theta,0)' },
      { t: 'Brockett', d: '连续静态反馈停不到固定位姿', f: '' },
      { t: '前视点', d: 'b≠0 可逆', f: '\\omega=(-u_x\\sin\\theta+u_y\\cos\\theta)/b' },
      { t: '底盘加手臂', d: '合并雅可比分配', f: '\\dot{\\mathbf h}=\\mathbf J\\mathbf u' }
    ],
    read: [
      { b: 'mls', s: '第 7、8 章', t: '非完整系统与运动规划' },
      { b: 'slotine', s: '按索引查 Lie bracket / nonholonomic', t: '李括号与可控性' }
    ]
  });
})();
