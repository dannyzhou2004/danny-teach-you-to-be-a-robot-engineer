RCI.course({
  id: 'in2068', code: 'IN2068', title: '基于传感器的机器人操作与行走', en: 'Sensor-based Robotic Manipulation and Locomotion', color: '#6b4f2a', version: 1,
  intro: '一台有两只手、会走路（或装了轮子）的机器人去端一杯水：从数清它能怎么动开始，到手上用力、两只手配合、走稳、看着去拿。',
  exam: '笔试 60 分钟：一部分是理解题，一部分是借助辅助材料解决机器人实践里的简单问题；能带哪些辅助材料没查到，以当期公告为准。学期末有补考。夏季学期开课，英语授课；建议先修 IN2067 机器人学和力学里动态系统的基本描述',
  source: { name: 'TUMonline 模块描述 IN2068（2026-12-31 查阅）', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=261771' },
  books: {
    mls: { a: 'Richard M. Murray, Zexiang Li, S. Shankar Sastry', t: 'A Mathematical Introduction to Robotic Manipulation', e: 'CRC Press，1994；出版社开放获取版（CC BY）', url: 'https://www.taylorfrancis.com/books/oa-mono/10.1201/9781315136370/', free: true },
    spong: { a: 'Mark W. Spong, Seth Hutchinson, M. Vidyasagar', t: 'Robot Modeling and Control', e: 'Wiley；第 2 版 2020（模块描述列的是 2006 年版）' },
    khatib: { a: 'Oussama Khatib', t: 'Lecture Notes: Advanced Robotic Manipulation', e: '讲义，模块描述列的参考' },
    slotine: { a: 'Jean-Jacques E. Slotine, Weiping Li', t: 'Applied Nonlinear Control', e: 'Prentice Hall（模块描述写 1990 年）' },
    frankel: { a: 'Theodore Frankel', t: 'The Geometry of Physics: An Introduction', e: 'Cambridge University Press，1997' }
  },
  chapters: [
    { title: '复杂机器人', en: 'Complex Robot Systems' },
    { title: '转动与刚体运动', en: 'Rotations and Rigid Body Motion' },
    { title: '速度和力是两种量', en: 'Vectors, Covectors and Tensors' },
    { title: '手上的动力学', en: 'Task-Space Dynamics' },
    { title: '手上的控制', en: 'Task-Space Control' },
    { title: '多出来的关节', en: 'Redundancy and Inverse Kinematics' },
    { title: '任务排先后', en: 'Task Prioritization' },
    { title: '抓握与抓取规划', en: 'Grasping and Grasp Planning' },
    { title: '多臂与灵巧手', en: 'Multi-Arm Systems and Dextrous Hands' },
    { title: '用腿走路', en: 'Legged Locomotion' },
    { title: '轮子底盘', en: 'Nonholonomic Mobile Robots' },
    { title: '看着去拿与综合', en: 'Visual Servoing and Wrap-up' }
  ],
  /* 官方条目逐条列，原文来自模块描述的 Inhalt；ch 是讲它的章号 */
  syllabus: [
    { off: 'Einführung: Manipulation und Lokomotion mit komplexen Robotersystemen', zh: '导论：复杂机器人系统的操作与行走', ch: [1] },
    { off: 'Grundbegriffe der Differentialgeometrie in der Robotik: Orientierungsdarstellungen, so3, se3', zh: '机器人学里的微分几何基本概念：姿态表示、so(3)、se(3)', ch: [2] },
    { off: 'Koordinatentransformationen für Vektoren, Konvektoren, Tensoren', zh: '向量、余向量、张量的坐标变换（官网拼作 Konvektoren，指 Kovektoren）', ch: [3] },
    { off: 'Aufgabenorientierte Regelung: Entkopplung im Task-Raum', zh: '面向任务的控制：在任务空间里解耦', ch: [5] },
    { off: 'Aufstellung der Robotergleichungen und Regelung in aufgabenbezogenen Koordinaten', zh: '在任务坐标里建立机器人方程并控制', ch: [4, 5] },
    { off: 'Redundante Systeme, Mikro-/Makromanipulation', zh: '冗余系统、宏—微操作', ch: [6, 7] },
    { off: 'Inverse Kinematik', zh: '逆运动学', ch: [6] },
    { off: 'Aufgaben-Priorisierung: kartesische und in Nullraum-Koordinaten', zh: '任务优先级：笛卡尔坐标和零空间坐标', ch: [7] },
    { off: 'Bewegungssteuerung paralleler Roboter: Zweiarmsysteme, Anthropomorphe Hände, Humanoide Manipulatoren, Laufroboter', zh: '并联机器人的运动控制：双臂、仿人手、仿人操作臂、步行机器人', ch: [9, 10] },
    { off: 'Greifplanung', zh: '抓取规划', ch: [8] },
    { off: 'Mobile Manipulation', zh: '移动操作', ch: [11, 12] },
    { off: 'Visual Servoing', zh: '视觉伺服', ch: [12] },
    { off: 'Mobile nichtholonome Robotersysteme', zh: '非完整约束的移动机器人', ch: [11] }
  ],
  beyond: '官方条目没有逐字列出的两处：第 1 章的自由度计数和接触力算身体加速度，是后面各章的共同起点；第 8 章的摩擦锥和力封闭，是"抓取规划"里绕不开的工具。'
});

/* 本课多章共用：平面两连杆逆解和几种反复出现的画法 */
window.LIB_in2068 = (function () {
  const L = {};
  L.G = 9.81;
  /* 平面多连杆（第 7、12 章用）：len 是各杆长，q 是相对关节角 */
  L.pts = (len, q, base = [0, 0]) => { const P = [base]; let a = 0; q.forEach((v, i) => { a += v; const p = P[i]; P.push([p[0] + len[i] * Math.cos(a), p[1] + len[i] * Math.sin(a)]); }); return P; };
  /* 第 k 杆末端的位置雅可比（2×n） */
  L.jac = (len, q, k = q.length) => { const P = L.pts(len, q), e = P[k]; return [q.map((_, j) => j < k ? -(e[1] - P[j][1]) : 0), q.map((_, j) => j < k ? e[0] - P[j][0] : 0)]; };
  /* 点质量 m[i] 放在第 i 杆末端时的关节惯量矩阵 */
  L.massN = (len, m, q) => { const n = q.length, M = Array.from({ length: n }, () => Array(n).fill(0)); m.forEach((mi, i) => { const J = L.jac(len, q, i + 1); for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) M[a][b] += mi * (J[0][a] * J[0][b] + J[1][a] * J[1][b]); }); return M; };
  /* 两连杆逆解：从 p 出发够到 t；够不着就把胳膊朝目标伸直。k = ±1 选肘朝哪边。返回 [肘, 末端] */
  L.ik2 = (p, t, l1, l2, k = 1) => {
    const dx = t[0] - p[0], dy = t[1] - p[1], d = Math.hypot(dx, dy) || 1e-9, r = LA.clamp(d, Math.abs(l1 - l2) + 1e-6, l1 + l2);
    const base = Math.atan2(dy, dx), a = base + k * Math.acos(LA.clamp((l1 * l1 + r * r - l2 * l2) / (2 * l1 * r), -1, 1));
    const e = [p[0] + l1 * Math.cos(a), p[1] + l1 * Math.sin(a)], end = d <= l1 + l2 && d >= Math.abs(l1 - l2) ? t : [p[0] + r * dx / d, p[1] + r * dy / d];
    return [e, end];
  };
  /* 一串连杆：关节画橙点 */
  L.chain = (g, P, o = {}) => { for (let i = 0; i < P.length - 1; i++) g.line(...P[i], ...P[i + 1], { c: o.c || 'blue', w: o.w || 9, a: o.a }); for (let i = 0; i < P.length - 1; i++) g.dot(...P[i], { r: o.r || 7, c: 'orange', ring: 'white', w: 2, a: o.a }); };
  /* 杯子：(x, y) 是杯底中点 */
  L.cup = (g, x, y, s = 1) => { g.poly([[x - .07 * s, y], [x + .07 * s, y], [x + .09 * s, y + .2 * s], [x - .09 * s, y + .2 * s]], { fill: 'gold', fa: .75, c: 'gold', w: 1.5 }); g.path([[x + .085 * s, y + .16 * s], [x + .15 * s, y + .13 * s], [x + .08 * s, y + .06 * s]], { c: 'gold', w: 3 }); };
  /* 第 4、5 章的两连杆臂：两杆各 0.5 m，肘处 2 kg、手处 1 kg 的点质量。角度从水平线量起，重力向下 */
  const A2 = { l1: .5, l2: .5, m1: 2, m2: 1 };
  L.A2 = A2;
  L.tip = q => [A2.l1 * Math.cos(q[0]) + A2.l2 * Math.cos(q[0] + q[1]), A2.l1 * Math.sin(q[0]) + A2.l2 * Math.sin(q[0] + q[1])];
  L.elbow = q => [A2.l1 * Math.cos(q[0]), A2.l1 * Math.sin(q[0])];
  L.J2 = q => { const s1 = Math.sin(q[0]), c1 = Math.cos(q[0]), s = Math.sin(q[0] + q[1]), c = Math.cos(q[0] + q[1]); return [[-A2.l1 * s1 - A2.l2 * s, -A2.l2 * s], [A2.l1 * c1 + A2.l2 * c, A2.l2 * c]]; };
  L.M2 = (q, p = A2) => { const c = Math.cos(q[1]), h = p.m2 * p.l1 * p.l2, a = p.m2 * p.l2 ** 2, b = a + h * c; return [[(p.m1 + p.m2) * p.l1 ** 2 + a + 2 * h * c, b], [b, a]]; };
  L.V2 = (q, d, p = A2) => { const h = p.m2 * p.l1 * p.l2 * Math.sin(q[1]); return [-h * (2 * d[0] * d[1] + d[1] * d[1]), h * d[0] * d[0]]; };
  L.G2 = (q, p = A2) => { const c12 = Math.cos(q[0] + q[1]); return [(p.m1 + p.m2) * L.G * p.l1 * Math.cos(q[0]) + p.m2 * L.G * p.l2 * c12, p.m2 * L.G * p.l2 * c12]; };
  /* dJ/dt · dq */
  L.Jdq = (q, d) => { const w = d[0] + d[1]; return [-(A2.l1 * Math.cos(q[0]) * d[0] ** 2 + A2.l2 * Math.cos(q[0] + q[1]) * w ** 2), -(A2.l1 * Math.sin(q[0]) * d[0] ** 2 + A2.l2 * Math.sin(q[0] + q[1]) * w ** 2)]; };
  /* 手上的惯量、速度项、重力项 */
  L.task = (q, d) => { const J = L.J2(q), Ji = LA.inv(J), JiT = LA.T(Ji), M = L.M2(q), Lam = LA.mul(LA.mul(JiT, M), Ji); return { J, Ji, JiT, Lam, p: LA.mul(JiT, L.G2(q)), mu: d ? LA.sub(LA.mul(JiT, L.V2(q, d)), LA.mul(Lam, L.Jdq(q, d))) : [0, 0] }; };
  /* 能量：动能 + 重力势能 */
  L.E2 = (q, d) => .5 * LA.dot(d, LA.mul(L.M2(q), d)) + (A2.m1 + A2.m2) * L.G * A2.l1 * Math.sin(q[0]) + A2.m2 * L.G * A2.l2 * Math.sin(q[0] + q[1]);
  /* 画两连杆臂，原点在 (x, y) */
  L.arm2 = (g, q, o = {}) => { const x = o.x || 0, y = o.y || 0, e = L.elbow(q), t = L.tip(q), P = [[x, y], [x + e[0], y + e[1]], [x + t[0], y + t[1]]]; L.chain(g, P, { w: o.w || 9, a: o.a, c: o.c }); g.dot(...P[1], { r: 10, c: 'gray', a: o.a }); g.dot(...P[2], { r: 8, c: 'red', ring: 'white', w: 2, a: o.a }); return P[2]; };
  return L;
})();
