RCI.course({
  id: 'in2067', code: 'IN2067', title: '机器人学', en: 'Robotics', color: '#1f5fe0', version: 1,
  intro: '从"坐标系"这一件小事开始，一路走到能让真机械臂按计划轨迹运动、按计划用力。官方目标一句话：把机械臂变成数学模型，再从模型算出控制参数。',
  exam: '笔试 90 分钟（法规允许范围 90–150 分钟）：给一台机械臂建立运动学模型、求关节力矩与运动状态的关系、设计稳定的 PID 控制器。课程官网（2026/27 冬季学期）写明闭卷，可带一张自己手写的 A4 纸（两面）；以当年公告为准',
  source: { name: 'TUMonline 模块描述 IN2067（2026/27 冬季学期查阅）', url: 'https://campus.tum.de/tumonline/wbModHb.wbShowMHBReadOnly?pKnotenNr=261359' },
  books: {
    craig: { a: 'John J. Craig', t: 'Introduction to Robotics: Mechanics and Control', e: '第 3 版（Pearson Prentice Hall，2005）；TUMonline 模块描述列的参考书' },
    mr: { a: 'Kevin M. Lynch, Frank C. Park', t: 'Modern Robotics: Mechanics, Planning, and Control', e: 'Cambridge University Press，2017；节号按作者主页 2019 年 12 月版预印本', url: 'https://hades.mech.northwestern.edu/index.php/Modern_Robotics', free: true }
  },
  chapters: [
    { title: '坐标系与旋转', en: 'Frames and Rotations' },
    { title: '齐次变换', en: 'Homogeneous Transformations' },
    { title: 'DH 参数', en: 'Denavit–Hartenberg Parameters' },
    { title: '正运动学', en: 'Forward Kinematics' },
    { title: '逆运动学', en: 'Inverse Kinematics' },
    { title: '速度与雅可比矩阵', en: 'Velocities and the Jacobian' },
    { title: '静力与关节力矩', en: 'Static Forces and Joint Torques' },
    { title: '牛顿–欧拉法', en: 'Newton–Euler Formulation' },
    { title: '拉格朗日法', en: 'Lagrangian Formulation' },
    { title: '动力学模型与轨迹', en: 'Manipulator Dynamics and Trajectories' },
    { title: '位置控制与 PID', en: 'PID Position Control' },
    { title: '力控制与综合', en: 'Force Control and Wrap-up' }
  ],
  syllabus: [
    { off: 'Coordinate Systems (Denavit-Hartenberg)', zh: '坐标系（DH 约定）', ch: [1, 2, 3] },
    { off: 'Forwards kinematics', zh: '正运动学', ch: [4] },
    { off: 'Inverse kinematics', zh: '逆运动学', ch: [5] },
    { off: 'Newton-Euler / Lagrange analysis', zh: '牛顿–欧拉 / 拉格朗日分析', ch: [8, 9] },
    { off: 'Dynamic modeling of the manipulator', zh: '机械臂动力学建模', ch: [6, 7, 10] },
    { off: 'PID control of position and force', zh: '位置与力的 PID 控制', ch: [11, 12] }
  ],
  beyond: '雅可比、静力和轨迹没有单独列在官方条目里，但它们是动力学建模和控制绕不开的一步，也在官方教材 Craig《Introduction to Robotics》的主线上，所以单独成章。'
});
/* 本课多章共用的小工具：平面臂的运动学 / 动力学，以及几种反复出现的画法 */
window.LIB_in2067 = (function () {
  const L = {}, cos = Math.cos, sin = Math.sin, PI = Math.PI;
  /* —— 运动学（平面转动臂；q 各关节角，l 各杆长）—— */
  L.fk = (q, l) => { let a = 0, p = [0, 0]; const P = [p]; q.forEach((x, i) => { a += x; p = [p[0] + l[i] * cos(a), p[1] + l[i] * sin(a)]; P.push(p); }); return P; };
  L.jac = (q, l) => { const P = L.fk(q, l), e = P[P.length - 1]; return [q.map((_, i) => -(e[1] - P[i][1])), q.map((_, i) => e[0] - P[i][0])]; };
  /* 2R 逆解：k = +1 时 θ2 > 0，k = −1 时 θ2 < 0；够不着返回 null */
  L.ik = (x, y, l, k = 1) => { const c = (x * x + y * y - l[0] ** 2 - l[1] ** 2) / (2 * l[0] * l[1]); if (Math.abs(c) > 1 + 1e-9) return null; const b = k * Math.acos(LA.clamp(c, -1, 1)); return [Math.atan2(y, x) - Math.atan2(l[1] * sin(b), l[0] + l[1] * cos(b)), b]; };
  /* —— 2R 动力学。p = {l1, l2, r1, r2, m1, m2, I1, I2, g}，r = 关节到质心的距离 —— */
  L.dyn = p => {
    const h = p.m2 * p.l1 * p.r2, M = q => { const c = cos(q[1]), a = p.I2 + p.m2 * p.r2 ** 2, b = a + h * c; return [[p.I1 + p.m1 * p.r1 ** 2 + p.m2 * p.l1 ** 2 + a + 2 * h * c, b], [b, a]]; };
    const V = (q, d) => { const s = h * sin(q[1]); return [-s * (2 * d[0] * d[1] + d[1] ** 2), s * d[0] ** 2]; };
    const G = q => { const b = p.m2 * p.r2 * p.g * cos(q[0] + q[1]); return [(p.m1 * p.r1 + p.m2 * p.l1) * p.g * cos(q[0]) + b, b]; };
    const tau = (q, d, a) => LA.add(LA.add(LA.mul(M(q), a), V(q, d)), G(q));
    const acc = (q, d, t) => LA.solve(M(q), LA.sub(LA.sub(t, V(q, d)), G(q)));
    const K = (q, d) => .5 * LA.dot(d, LA.mul(M(q), d)), U = q => (p.m1 * p.r1 + p.m2 * p.l1) * p.g * sin(q[0]) + p.m2 * p.r2 * p.g * sin(q[0] + q[1]);
    /* 积分一步：x = [q1, q2, dq1, dq2]，力矩函数 f(q, dq) */
    const step = (x, f, dt) => LA.rk4(z => { const q = [z[0], z[1]], d = [z[2], z[3]], a = acc(q, d, f(q, d)); return [d[0], d[1], a[0], a[1]]; }, x, dt);
    return { M, V, G, tau, acc, K, U, step };
  };
  /* —— 画法 —— */
  L.base = (g, x = 0, y = 0, o = {}) => { const k = 1 / g.unit, w = (o.s || 24) * k; g.poly([[x - w * .8, y - w], [x + w * .8, y - w], [x + w * .42, y], [x - w * .42, y]], { fill: 'gray', fa: .55, c: 'gray', w: 1.5 }); L.hatch(g, x - w * 1.5, y - w, x + w * 1.5, y - w); };
  L.hatch = (g, x1, y1, x2, y2, o = {}) => { const k = 1 / g.unit, d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(d / (9 * k))), ux = (x2 - x1) / d, uy = (y2 - y1) / d, nx = uy, ny = -ux, s = 8 * k; g.line(x1, y1, x2, y2, { c: o.c || 'mut', w: 2.5 }); for (let i = 0; i <= n; i++) { const a = x1 + (x2 - x1) * i / n, b = y1 + (y2 - y1) * i / n; g.line(a, b, a + (nx - ux * .7) * s, b + (ny - uy * .7) * s, { c: o.c || 'mut', w: 1.2 }); } };
  L.arm = (g, q, l, o = {}) => { const P = L.fk(q, l).map(p => [p[0] + (o.x || 0), p[1] + (o.y || 0)]), w = o.w || 12, a = o.a == null ? 1 : o.a, n = P.length - 1; if (o.base !== false) L.base(g, P[0][0], P[0][1]); for (let i = 0; i < n; i++) g.line(...P[i], ...P[i + 1], { c: Array.isArray(o.c) ? o.c[i % o.c.length] : o.c || 'blue', w, a }); for (let i = 0; i < n; i++) g.dot(...P[i], { r: w * .72, c: 'orange', ring: 'white', w: 2.5, a }); if (o.tip !== false) g.dot(...P[n], { r: w * .56, c: 'red', ring: 'white', w: 2, a }); return P; };
  /* 弹簧 */
  L.spring = (g, x1, y1, x2, y2, o = {}) => { const n = o.n || 8, d = Math.hypot(x2 - x1, y2 - y1) || 1e-6, ux = (x2 - x1) / d, uy = (y2 - y1) / d, h = (o.h || 9) / g.unit, P = [[x1, y1]]; for (let i = 0; i < n * 2; i++) { const k = .12 + .76 * (i + .5) / (n * 2), s = (i % 2 ? 1 : -1) * h; P.push([x1 + (x2 - x1) * k - uy * s, y1 + (y2 - y1) * k + ux * s]); } P.push([x2, y2]); g.path(P, { c: o.c || 'gray', w: o.w || 2, a: o.a }); };
  /* 带括号的矩阵：x, y 为中心；M 元素为数字或文字；col(i,j) 返回颜色名；box(i,j) 返回底色 */
  L.mat = (g, x, y, M, o = {}) => { const cw = o.cw || .8, ch = o.ch || .5, r = M.length, c = M[0].length, W = cw * c, H = ch * r, x0 = x - W / 2, y0 = y + H / 2, a = o.a == null ? 1 : o.a, k = 7 / g.ux; M.forEach((R, i) => R.forEach((v, j) => { const b = o.box && o.box(i, j), t = typeof v === 'number' ? LA.fmt(v, o.n == null ? 2 : o.n) : v; if (b) g.rect(x0 + j * cw + cw * .04, y0 - (i + 1) * ch + ch * .06, cw * .92, ch * .88, { fill: b, fa: .16, c: null, r: 6, a }); g.text(x0 + (j + .5) * cw, y0 - (i + .5) * ch, t, { fs: o.fs || 15, bold: 1, bg: false, a, c: (o.col && o.col(i, j)) || b || 'ink', max: cw * g.ux - 4 }); })); [[x0, 1], [x0 + W, -1]].forEach(([u, s]) => g.path([[u + s * k, y0], [u, y0], [u, y0 - H], [u + s * k, y0 - H]], { c: 'ink', w: 2, a })); if (o.label) g.text(x, y0, o.label, { bold: 1, fs: o.lfs || 14, dy: -14, c: o.lc || 'ink', a, bg: false }); return { x0, y0, W, H }; };
  /* 示波器：g.panel + 坐标轴 + 若干曲线。cs = [{P:[[t,y]…], c, w, dash}]，refs = [{y, c, label}] */
  L.scope = (g, u0, v0, u1, v1, o) => { const p = g.panel(u0, v0, u1, v1, { title: o.title, x: o.x, y: o.y, pad: Object.assign({ l: 40, r: 14, t: 30, b: 24 }, o.pad) }); p.axes({ at: [o.x[0], LA.clamp(0, o.y[0], o.y[1])], xt: o.xt, yt: o.yt, xl: o.xl, yl: o.yl, xn: o.xn, yn: o.yn }); p.clip(() => { (o.refs || []).forEach(r => { p.line(o.x[0], r.y, o.x[1], r.y, { c: r.c || 'gray', dash: true, w: 1.5 }); if (r.label) p.text(o.x[1], r.y, r.label, { c: r.c || 'gray', align: 'right', dy: r.dy == null ? -10 : r.dy, fs: 12 }); }); (o.cs || []).forEach(c => { if (c.P && c.P.length > 1) p.path(c.P, { c: c.c, w: c.w || 2.5, dash: c.dash, a: c.a }); }); }); return p; };
  L.legend = (g, x, y, items, o = {}) => { const k = 1 / g.uy, d = o.d || 20; items.forEach(([t, c, dash], i) => { const yy = y - i * d * k; g.line(x, yy, x + 22 / g.ux, yy, { c, w: 4, dash: dash || false }); g.text(x + 28 / g.ux, yy, t, { align: 'left', fs: o.fs || 13, c: 'ink', bold: 1 }); }); };
  /* 3D 夹爪：局部原点在两指尖中间，局部 z 朝前 */
  L.grip = (w, o = {}) => { const k = o.k || 1, g = w.group(o.in ? { in: o.in } : {}); w.box([0, 0, -.2 * k], [.12 * k, .32 * k, .07 * k], { c: 'gray', in: g }); [-1, 1].forEach(s => w.box([0, s * .13 * k, -.08 * k], [.07 * k, .04 * k, .18 * k], { c: 'ink', in: g })); return g; };
  /* 六轴臂（改进 DH，球形手腕）：q 为弧度；sixT 返回 {0}…{6}{T} 的位姿，sixIK 由末端位姿反解 */
  L.SIX = { h: .6, b: .15, l2: .7, a3: .1, d4: .65, dt: .25 };
  L.sixT = q => { const p = L.SIX, D = LA.dhc; return LA.chain([D(0, 0, p.h, q[0]), D(PI / 2, p.b, 0, q[1]), D(0, p.l2, 0, q[2]), D(PI / 2, p.a3, p.d4, q[3]), D(-PI / 2, 0, 0, q[4]), D(PI / 2, 0, 0, q[5]), D(0, 0, p.dt, 0)]); };
  L.sixIK = (T, k = -1, flip = 1) => { const p = L.SIX, z = [T[0][2], T[1][2], T[2][2]], w = LA.add(LA.t(T), z, -p.dt), q1 = Math.atan2(w[1], w[0]), be = Math.atan2(-p.d4, p.a3), a = L.ik(Math.hypot(w[0], w[1]) - p.b, w[2] - p.h, [p.l2, Math.hypot(p.a3, p.d4)], k); if (!a) return null; const q3 = a[1] - be, R3 = LA.R(L.sixT([q1, a[0], q3, 0, 0, 0])[3]), M = LA.mul(LA.rotx(-PI / 2), LA.T(R3), LA.R(T)), s5 = Math.hypot(M[2][0], M[2][1]), q5 = Math.atan2(flip * s5, M[2][2]); return s5 < 1e-7 ? [q1, a[0], q3, 0, 0, Math.atan2(M[1][0], M[0][0])] : [q1, a[0], q3, Math.atan2(flip * M[1][2], flip * M[0][2]), q5, Math.atan2(flip * M[2][1], -flip * M[2][0])].map(LA.wrap).map((v, i) => i === 1 || i === 2 ? [q1, a[0], q3][i] : v); };
  /* 几何雅可比（全转动关节）：T = 位姿链，关节坐标系为 T[1..n]，pe = 末端位置；返回 6×n（上三行线速度，下三行角速度） */
  L.jacG = (T, n, pe) => LA.T(LA.range(n, i => { const Q = T[i + 1], z = [Q[0][2], Q[1][2], Q[2][2]]; return [...LA.cross(z, LA.sub(pe, LA.t(Q))), ...z]; }));
  /* 阻尼最小二乘：dq = Jᵀ(JJᵀ+λ²I)⁻¹ v */
  L.dls = (J, v, lam) => LA.mul(LA.T(J), LA.solve(LA.add(LA.mul(J, LA.T(J)), LA.I(J.length), lam * lam), v) || v.map(() => 0));
  /* 转动方向的弧线（箭头比 g.arc 大，粗线也看得清） */
  L.turn = (g, x, y, r, a0, a1, o = {}) => { if (Math.abs(a1 - a0) < .25) return; const w = o.w || 5, s = Math.sign(a1 - a0), h = (w * 1.5 + 6) / g.unit, b = a1 - s * Math.min(Math.abs(a1 - a0) * .6, h / r), P = LA.range(31, i => { const a = a0 + (b - a0) * i / 30; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }), k = (w + 3) / g.unit; g.path(P, { c: o.c, w, a: o.a }); g.path([[x + (r - k) * Math.cos(b), y + (r - k) * Math.sin(b)], [x + (r + k) * Math.cos(b), y + (r + k) * Math.sin(b)], [x + r * Math.cos(a1 + s * .02), y + r * Math.sin(a1 + s * .02)]], { close: true, fill: o.c, fa: o.a == null ? 1 : o.a, c: o.c, w: 1, a: o.a }); };
  /* 读数区的小表格：rows 第一行为表头；hl = 高亮的行号 */
  L.tbl = (rows, hl) => '<table>' + rows.map((r, i) => `<tr${i === hl ? ' style="background:rgba(240,165,0,.22)"' : ''}>` + r.map(c => `<${i ? 'td' : 'th'} style="padding:2px 13px 2px 4px;text-align:left">${typeof c === 'string' ? c.replace(/^-/, '−') : c}</${i ? 'td' : 'th'}>`).join('') + '</tr>').join('') + '</table>';
  L.DH = ['\\(i\\)', '\\(\\alpha_{i-1}\\)', '\\(a_{i-1}\\)', '\\(d_i\\)', '\\(\\theta_i\\)'];
  L.deg = v => String(v).replace('-', '−') + '°';
  return L;
})();
