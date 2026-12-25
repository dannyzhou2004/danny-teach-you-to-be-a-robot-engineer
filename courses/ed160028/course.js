RCI.course({
  id: 'ed160028', code: 'ED160028', title: '机器人动力学', en: 'Robot Dynamics / Roboterdynamik', color: '#b3263f', version: 1,
  intro: '从一台机器人的零件讲起，一路推到它的运动方程，再用这组方程规划动作、设计控制器。官方目标一句话：对刚性串联机器人，会分析结构、描述运动、建立动力学模型，并会评价和使用轨迹规划与控制的主要方法。',
  exam: '笔试 90 分钟：概念题 + 计算题，也会问常见机器人的实物部件。允许带书写工具和课程统一发的公式摘要（学期中就在用）。授课德语、英语混用，两种语言的术语都要认得。',
  source: { name: 'TUMonline 模块描述 MW0867 Roboterdynamik（ED160028 的旧编号，系里页面写作 MW0867/ED160028；2026-12-23 查阅，内容条目取自该描述）', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1838219' },
  chapters: [
    { title: '机器人的结构与部件', en: 'Struktur und Komponenten / Structure and Components' },
    { title: '位姿与齐次变换', en: 'Homogene Transformation / Pose and Homogeneous Transformation' },
    { title: 'DH 参数与正运动学', en: 'Direkte Kinematik / DH Parameters and Forward Kinematics' },
    { title: '相对运动学与递推', en: 'Relativkinematik / Relative Kinematics and Recursion' },
    { title: '雅可比与逆运动学', en: 'Inverse Kinematik / Jacobian and Inverse Kinematics' },
    { title: '冗余机器人', en: 'Redundante Roboter / Redundant Robots' },
    { title: 'd’Alembert 与 Jourdain 原理', en: 'Prinzipien von d’Alembert und Jourdain' },
    { title: '牛顿–欧拉与多体系统', en: 'Newton-Euler-Gleichungen / Newton–Euler and Multibody Systems' },
    { title: '驱动动力学', en: 'Antriebsdynamik / Actuator Dynamics' },
    { title: '工作空间的运动方程', en: 'Bewegungsgleichung im Arbeitsraum / Task-Space Dynamics' },
    { title: '轨迹规划一：从路径到轨迹', en: 'Bahn und Trajektorie / Paths and Trajectories' },
    { title: '轨迹规划二：环境、搜索、优化', en: 'Umweltmodell, Suche, Optimierung / Planning and Optimization' },
    { title: '关节空间控制', en: 'Regelung im Gelenkraum / Joint-Space Control' },
    { title: '工作空间控制与力控制', en: 'Regelung im Arbeitsraum, Kraftregelung / Task-Space and Force Control' }
  ],
  books: {
    mr: { a: 'K. M. Lynch, F. C. Park', t: 'Modern Robotics: Mechanics, Planning, and Control', e: 'Cambridge University Press，2017；作者提供免费预印本（2017 年 5 月版），节号按预印本', url: 'https://hades.mech.northwestern.edu/images/7/7f/MR.pdf', free: true },
    sic: { a: 'B. Siciliano, L. Sciavicco, L. Villani, G. Oriolo', t: 'Robotics: Modelling, Planning and Control', e: 'Springer，2009（模块描述记作 2010 年印本）', url: 'https://link.springer.com/book/9781846286414' },
    craig: { a: 'J. J. Craig', t: 'Introduction to Robotics: Mechanics and Control', e: '第 4 版，Pearson，2018', url: 'https://www.pearson.com/en-us/subject-catalog/p/introduction-to-robotics-mechanics-and-control/P200000003304/9780133489798' },
    pf: { a: 'F. Pfeiffer, E. Reithmeier', t: 'Roboterdynamik: Eine Einführung in die Grundlagen und technischen Anwendungen', e: 'Teubner，1987（德文）' }
  },
  syllabus: [
    { off: 'die Struktur zu analysieren (steife serielle Roboter)', zh: '分析刚性串联机器人的结构', ch: [1, 3] },
    { off: 'physische Komponenten gängiger Roboter', zh: '常见机器人的实物部件', ch: [1, 9] },
    { off: 'Kinematik: Relativkinematik', zh: '相对运动学', ch: [4] },
    { off: 'Kinematik: Rekursive Berechnung', zh: '递推计算', ch: [4, 8] },
    { off: 'Kinematik: Denavit-Hartenberg Parameter', zh: 'DH 参数', ch: [3] },
    { off: 'Kinematik: Homogene Transformation', zh: '齐次变换', ch: [2] },
    { off: 'Kinematik: Direkte und Inverse Kinematik', zh: '正运动学与逆运动学', ch: [3, 5] },
    { off: 'Kinematik: Redundante Roboter', zh: '冗余机器人', ch: [6] },
    { off: 'Kinetik: Prinzipien von d\'Alembert und Jourdain', zh: 'd’Alembert 原理与 Jourdain 原理', ch: [7] },
    { off: 'Kinetik: Newton-Euler-Gleichungen', zh: '牛顿–欧拉方程', ch: [8] },
    { off: 'Kinetik: Antriebsdynamik', zh: '驱动动力学', ch: [9] },
    { off: 'Kinetik: Direkte und Inverse Dynamik', zh: '正动力学与逆动力学', ch: [9] },
    { off: 'Kinetik: Bewegungsgleichung im Arbeitsraum', zh: '工作空间的运动方程', ch: [10] },
    { off: 'Trajektorienplanung: Bahn- und Trajektoriebeschreibung', zh: '路径与轨迹的描述', ch: [11] },
    { off: 'Trajektorienplanung: Umweltmodellierung', zh: '环境建模', ch: [12] },
    { off: 'Trajektorienplanung: Suche nach möglichen Bewegungen', zh: '搜索可行的运动', ch: [12] },
    { off: 'Trajektorienplanung: Optimierung der Bewegungen', zh: '运动的优化', ch: [12] },
    { off: 'Regelung: Gelenkraum und Arbeitsraum', zh: '关节空间与工作空间控制', ch: [13, 14] },
    { off: 'Regelung: Zentrale und dezentrale Regelung', zh: '集中式与分散式控制', ch: [13] },
    { off: 'Regelung: Kraft- und Positionsregelung', zh: '力控制与位置控制', ch: [14] }
  ],
  beyond: '官方先修要求写着"技术力学基础：相对运动学、动量定理与角动量定理"。这门课把这些从头讲一遍，所以旋转矩阵、雅可比、惯性张量都有单独的步骤，不要求学过别的机器人课。'
});

/* ===== 全课共用的小工具 ===== */
window.LIB_ed160028 = (function () {
  const { rt, mul, dh, chain, add, sub, scale, solve, T: tr, fmt, range, rk4, clamp } = LA, PI = Math.PI, L = {};
  /* 只有 key 变了才重算（仿真结果缓存） */
  L.memo = (s, name, key, fn) => { const k = JSON.stringify(key), c = s._m || (s._m = {}); if (!c[name] || c[name].k !== k) c[name] = { k, v: fn() }; return c[name].v; };

  /* ---- 2D 画图 ---- */
  L.base2 = (g, x, y, o = {}) => { const w = o.w || .34, c = o.c || 'gray'; g.poly([[x - w * .55, y - w * .75], [x + w * .55, y - w * .75], [x + w * .28, y], [x - w * .28, y]], { fill: c, fa: .35, c, w: 2 }); g.line(x - w, y - w * .75, x + w, y - w * .75, { c, w: 2.5 }); range(6, i => { const u = x - w + (i + .3) * w * .36; g.line(u, y - w * .75, u - w * .18, y - w * 1.02, { c, w: 1.3 }); }); };
  /* 平面机械臂：pts = 各关节点（含末端） */
  L.arm2 = (g, pts, o = {}) => { const c = o.c || 'blue', a = o.a == null ? 1 : o.a, w = o.w || 11; for (let i = 0; i < pts.length - 1; i++) g.line(...pts[i], ...pts[i + 1], { c: Array.isArray(c) ? c[i % c.length] : c, w, a: a * (o.la || .85) }); pts.forEach((p, i) => { if (i < pts.length - 1) { g.dot(p[0], p[1], { r: w * .72, c: o.jc || 'orange', ring: 'white', w: 2, a }); } else if (o.tip !== false) g.dot(p[0], p[1], { r: w * .55, c: o.tc || 'red', a }); }); };
  /* 图表面板：box=[u0,v0,u1,v1]；series:[{f|pts,c,w,dash,to}]；legend:[[字,色],…] */
  L.plot = (g, box, o) => {
    /* 窄屏上标题和图例挤在一行会互相盖住：量一下，放不下就让图例另起一行 */
    const wide = s => [...String(s || '')].reduce((w, ch) => w + (/[\u2e80-\uffef]/.test(ch) ? 13.5 : 7.6), 0), two = o.title && o.legend && 12 + wide(o.title) + o.legend.reduce((w, [n]) => w + wide(n) + 12, 0) + 14 > (box[2] - box[0]) * g.W;
    const p = g.panel(...box, { title: o.title, x: o.x, y: o.y, free: true, pad: { l: o.pl || 40, r: 14, t: two ? 48 : o.title || o.legend ? 32 : 14, b: 26 } }), [x0, x1] = o.x, [y0, y1] = o.y;
    p.line(x0, y0, x0, y1, { c: 'mut', w: 1.2 }); p.line(x0, clamp(0, y0, y1), x1, clamp(0, y0, y1), { c: 'mut', w: 1.2 });
    (o.xt || []).forEach(v => { p.line(v, y0, v, y1, { c: 'grid', w: 1 }); p.text(v, y0, (o.xn && o.xn[o.xt.indexOf(v)]) || fmt(v, v % 1 ? 1 : 0), { fs: 12, c: 'mut', dy: 12, bg: false }); });
    (o.yt || []).forEach(v => { p.line(x0, v, x1, v, { c: 'grid', w: 1 }); p.text(x0, v, (o.yn && o.yn[o.yt.indexOf(v)]) || fmt(v, Math.abs(v % 1) > 1e-9 ? (Math.abs(v * 10 % 1) > 1e-6 ? 2 : 1) : 0), { fs: 12, c: 'mut', dx: -6, align: 'right', bg: false }); });
    if (o.xl) p.text(x1, y0, o.xl, { fs: 12, c: 'mut', align: 'right', dy: -10 });
    p.clip(() => (o.series || []).forEach(q => { if (q.f) p.plot(q.f, q.a == null ? x0 : q.a, q.to == null ? x1 : Math.min(x1, q.to), { c: q.c, w: q.w || 2.5, dash: q.dash, a: q.al }); else { const P = q.to == null ? q.pts : q.pts.filter(r => r[0] <= q.to); if (P.length > 1) p.path(P, { c: q.c, w: q.w || 2.5, dash: q.dash, a: q.al }); } }));
    if (o.now != null) p.line(clamp(o.now, x0, x1), y0, clamp(o.now, x0, x1), y1, { c: 'gold', w: 1.5, dash: true });
    if (o.legend) { let x = -4; [...o.legend].reverse().forEach(([n, c]) => { p.text(x1, y1, n, { c, bold: 1, fs: 12.5, align: 'right', dx: x, dy: -14, bg: false }); let w = 0; for (const ch of n) w += /[\u2e80-\uffef]/.test(ch) ? 13 : 7.6; x -= w * (g.narrow ? .86 : 1) + 12; }); }
    return p;
  };
  /* 数值表格（流程 / 递推）用的一行小读数 */
  L.v2 = (a, n = 2) => '(' + a.map(x => fmt(x, n)).join(', ') + ')';

  /* ---- 平面运动学 ---- */
  L.fk = (q, l) => { let x = 0, y = 0, a = 0; const P = [[0, 0]]; q.forEach((v, i) => { a += v; x += l[i] * Math.cos(a); y += l[i] * Math.sin(a); P.push([x, y]); }); return P; };
  L.jac = (q, l) => { const P = L.fk(q, l), e = P[q.length]; return [q.map((_, i) => -(e[1] - P[i][1])), q.map((_, i) => e[0] - P[i][0])]; };
  L.ik2 = (x, y, l1, l2, up = 1) => { const r2 = x * x + y * y, c = (r2 - l1 * l1 - l2 * l2) / (2 * l1 * l2); if (Math.abs(c) > 1) return null; const s = up * Math.sqrt(1 - c * c), q2 = Math.atan2(s, c); return [Math.atan2(y, x) - Math.atan2(l2 * s, l1 + l2 * c), q2]; };

  /* ---- 平面双连杆动力学。默认：两个 1 kg 质点在杆端、杆长 1 m（全课的"招牌双连杆"） ---- */
  L.P = { l1: 1, l2: 1, m1: 1, m2: 1, a1: 1, a2: 1, I1: 0, I2: 0, g: 9.81 };
  L.dyn2 = (q, w, P = L.P) => { const { l1, m1, m2, a1, a2, I1, I2, g } = P, c2 = Math.cos(q[1]), s2 = Math.sin(q[1]), k = m2 * l1 * a2; const m12 = I2 + m2 * a2 * a2 + k * c2; return { M: [[I1 + I2 + m1 * a1 * a1 + m2 * (l1 * l1 + a2 * a2) + 2 * k * c2, m12], [m12, I2 + m2 * a2 * a2]], c: [-k * s2 * (2 * w[0] * w[1] + w[1] * w[1]), k * s2 * w[0] * w[0]], g: [(m1 * a1 + m2 * l1) * g * Math.cos(q[0]) + m2 * a2 * g * Math.cos(q[0] + q[1]), m2 * a2 * g * Math.cos(q[0] + q[1])] }; };
  L.h2 = (q, w, P) => { const d = L.dyn2(q, w, P); return add(d.c, d.g); };
  L.acc2 = (q, w, tau, P) => { const d = L.dyn2(q, w, P); return solve(d.M, sub(sub(tau, d.c), d.g)); };
  L.energy2 = (q, w, P = L.P) => { const d = L.dyn2(q, w, P); return .5 * LA.dot(w, mul(d.M, w)) + P.g * ((P.m1 * P.a1 + P.m2 * P.l1) * Math.sin(q[0]) + P.m2 * P.a2 * Math.sin(q[0] + q[1])); };
  /* 平面 n 连杆，质点在每根杆端（m[i]）：返回 M、速度项 c、重力项 g、末端雅可比 J、以及 J̇q̇ */
  L.dynN = (q, w, l, m, g = 9.81) => { const n = q.length, P = L.fk(q, l), M = LA.zeros(n, n), c = Array(n).fill(0), gv = Array(n).fill(0); let J, a = [0, 0], S = 0, W = 0; for (let k = 0; k < n; k++) { S += q[k]; W += w[k]; a = [a[0] - l[k] * W * W * Math.cos(S), a[1] - l[k] * W * W * Math.sin(S)]; J = [range(n, i => i <= k ? P[i][1] - P[k + 1][1] : 0), range(n, i => i <= k ? P[k + 1][0] - P[i][0] : 0)]; for (let i = 0; i < n; i++) { c[i] += m[k] * (J[0][i] * a[0] + J[1][i] * a[1]); gv[i] += m[k] * g * J[1][i]; for (let j = 0; j < n; j++) M[i][j] += m[k] * (J[0][i] * J[0][j] + J[1][i] * J[1][j]); } } return { M, c, g: gv, J, Jw: a }; };
  /* 通用积分：f(x,t)→ẋ，返回每步的 {t,x}；ctl 在每个大步开始时算一次并保持 */
  L.sim = (f, x0, T, h = .005, every = 2) => { let x = x0.slice(), t = 0; const out = [{ t: 0, x }], n = Math.round(T / h); for (let i = 1; i <= n; i++) { const t0 = t; x = rk4(y => f(y, t0), x, h); t = i * h; if (x.some(v => !isFinite(v) || Math.abs(v) > 1e6)) break; if (i % every === 0) out.push({ t, x }); } return out; };
  L.at = (S, t) => { const T = S[S.length - 1].t, i = clamp(Math.round(t / (S[1].t - S[0].t)), 0, S.length - 1); return t >= T ? S[S.length - 1] : S[i]; };

  /* ---- 课程六轴臂（标准 DH，球形手腕） ---- */
  L.D6 = [[0, .4, 0, PI / 2], [0, 0, .5, 0], [0, 0, 0, PI / 2], [0, .45, 0, -PI / 2], [0, 0, 0, PI / 2], [0, .18, 0, 0]];
  L.fk6 = q => chain(L.D6.map((r, i) => dh(r[0] + q[i], r[1], r[2], r[3])));
  L.jac6 = q => { const T = L.fk6(q), e = LA.t(T[6]), J = [[], [], [], [], [], []]; for (let i = 0; i < 6; i++) { const z = [T[i][0][2], T[i][1][2], T[i][2][2]], v = LA.cross(z, sub(e, LA.t(T[i]))); for (let k = 0; k < 3; k++) { J[k].push(v[k]); J[k + 3].push(z[k]); } } return J; };
  /* 六轴臂解析逆解（球形手腕）：sh 肩前/后，el 肘 ±1，wr 腕 ±1；到不了返回 null */
  L.ik6 = (T, sh = 1, el = 1, wr = 1) => { const p = add(LA.t(T), [T[0][2], T[1][2], T[2][2]], -.18), r = sh * Math.hypot(p[0], p[1]), q1 = LA.wrap(Math.atan2(p[1], p[0]) + (sh < 0 ? PI : 0)), k = L.ik2(r, p[2] - .4, .5, .45, el); if (!k) return null; const q = [q1, k[0], k[1] + PI / 2], M = chain(L.D6.slice(0, 3).map((d, i) => dh(d[0] + q[i], d[1], d[2], d[3])))[3], Q = mul(LA.T(LA.R(M)), LA.R(T)), c = clamp(Q[2][2], -1, 1), s5 = Math.sqrt(1 - c * c); if (s5 < 1e-6) return [...q, 0, c > 0 ? 0 : PI, Math.atan2(Q[1][0], c > 0 ? Q[1][1] : -Q[1][1])]; return [...q, Math.atan2(wr * Q[1][2], wr * Q[0][2]), wr * Math.acos(c), Math.atan2(wr * Q[2][1], -wr * Q[2][0])].map(LA.wrap); };
  /* 带外壳的六轴臂；.set(q, 爆炸量 0–1) */
  L.robot6 = (w, o = {}) => {
    const op = o.op, c = o.c || 'blue', j = o.jc || 'orange', G = range(7, () => w.group({ in: o.in })), C = (a, b, r, col, i, x = {}) => w.cyl(a, b, r, Object.assign({ c: col, in: G[i], op }, x));
    C([0, 0, 0], [0, 0, .05], .19, 'gray', 0); C([0, 0, .05], [0, 0, .18], .13, 'gray', 0, { r2: .16 });
    C([0, -.21, 0], [0, -.05, 0], .105, c, 1); C([0, 0, -.12], [0, 0, .12], .098, j, 1);
    C([-.5, 0, 0], [0, 0, 0], .062, c, 2); C([0, 0, -.095], [0, 0, .095], .08, j, 2);
    C([0, 0, 0], [0, 0, .24], .058, c, 3);
    C([0, .2, 0], [0, 0, 0], .045, c, 4); C([0, 0, -.062], [0, 0, .062], .055, j, 4);
    C([0, 0, 0], [0, 0, .075], .042, c, 5);
    C([0, 0, -.1], [0, 0, -.075], .045, 'gray', 6); w.box([0, 0, -.062], [.05, .11, .026], { c: 'ink', in: G[6], op }); w.box([0, -.042, -.025], [.03, .014, .055], { c: 'ink', in: G[6], op }); w.box([0, .042, -.025], [.03, .014, .055], { c: 'ink', in: G[6], op });
    const A = { G, set(q, x = 0) { const T = L.fk6(q); T.forEach((t, i) => { const m = t.map(r => r.slice()); if (x) { const d = [[0, 0, 0], [0, 0, .16], [.22, 0, .22], [.42, 0, .26], [.62, 0, .26], [.78, 0, .22], [.96, 0, .18]][i]; for (let k = 0; k < 3; k++) m[k][3] += d[k] * x; } G[i].set(m); }); A.T = T; return A; } };
    return A.set(o.q || [0, 1.2, .9, 0, .6, 0]);
  };
  /* 平行夹爪（局部 z 为工具朝向，原点在指尖中心），返回组 */
  L.hand = (w, o = {}) => { const g = w.group({ in: o.in }), k = o.s || 1, op = o.op, c = o.c || 'blue'; w.cyl([0, 0, -1.05 * k], [0, 0, -.72 * k], .2 * k, { c, in: g, op }); w.box([0, 0, -.62 * k], [.34 * k, .95 * k, .24 * k], { c, in: g, op }); [-1, 1].forEach(d => w.box([0, d * .36 * k, -.22 * k], [.22 * k, .13 * k, .6 * k], { c: 'ink', in: g, op })); if (o.mark !== false) w.box([.19 * k, 0, -.62 * k], [.05 * k, .3 * k, .12 * k], { c: 'red', in: g, op }); return g; };
  /* 空心圆环（轴沿局部 z）：r1 内半径，r2 外半径，h 厚度，z 中心高度 */
  L.ring = (w, grp, r1, r2, h, z, o = {}) => { const T3 = w.THREE, m = new T3.Mesh(new T3.LatheGeometry([[r1, -h / 2], [r2, -h / 2], [r2, h / 2], [r1, h / 2], [r1, -h / 2]].map(p => new T3.Vector2(p[0], p[1])), 48), w.mat(o.c || 'gray', Object.assign({ double: true, flat: true }, o))); m.rotation.x = PI / 2; m.position.set(0, 0, z); grp.add(m); return m; };
  return L;
})();
