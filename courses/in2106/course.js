RCI.course({
  id: 'in2106', code: 'IN2106', title: '硕士实践课', en: 'Master-Praktikum / Advanced Practical Course', color: '#c2410c', version: 1,
  intro: '这门课没有统一教材：每个课题组出自己的题目，具体技术内容由你选中的课题决定。官方模块描述只统一规定了一件事——小组按软件工程的办法，把一个有难度的项目从定义做到测试，并把每一步写下来。本课程按这条主线，教各类机器人实践课都会用到的共同能力：选题、规划、工具、ROS 2、仿真、集成、测试、交付。',
  exam: 'Projektarbeit（项目作业），官方写明每人 10–20 页书面文档；小组最多 5 人。评分细则、是否做口头报告，以你的课题组为准',
  source: { name: 'TUMonline 模块描述 IN2106（版本 2，2026-12-23 查阅）；另据 RCI 考试规章 FPSO 附件 1 与学院公开课题列表', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1248717' },
  books: {
    somm: { a: 'I. Sommerville', t: 'Software Engineering', e: '第 10 版，Pearson', url: 'https://software-engineering-book.com/' },
    progit: { a: 'S. Chacon, B. Straub', t: 'Pro Git', e: '第 2 版（网页版）', url: 'https://git-scm.com/book/en/v2', free: true },
    ros2: { a: 'ROS 2 官方', t: 'ROS 2 Documentation', e: 'Jazzy 版', url: 'https://docs.ros.org/en/jazzy/', free: true },
    probrob: { a: 'S. Thrun, W. Burgard, D. Fox', t: 'Probabilistic Robotics', e: 'MIT Press，2005', url: 'http://robots.stanford.edu/probabilistic-robotics/' }
  },
  chapters: [
    { title: '认识实践课：选题与匹配', en: 'What It Is, Topics and Matching' },
    { title: '项目规划', en: 'Project Planning' },
    { title: '工程工具箱：命令行与 Git', en: 'Shell, Git and Code Review' },
    { title: '可复现的环境', en: 'Reproducible Environments' },
    { title: 'ROS 2（上）：节点与通信', en: 'ROS 2 Nodes and Communication' },
    { title: 'ROS 2（下）：坐标、时间与排错', en: 'ROS 2 Frames, Time and Debugging' },
    { title: '仿真与传感器', en: 'Simulation and Sensors' },
    { title: '把系统连起来', en: 'Integration, Safety and Testing' },
    { title: '交付与迷你项目', en: 'Delivery and a Mini Project' }
  ],
  syllabus: [
    { off: 'FPSO: Pflichtmodul Praktikum – IN2106 Master-Praktikum, 6 SWS, 10 Credits, Projektarbeit, DE/EN', zh: '必修实践课：6 学时/周、10 学分、项目作业、德语或英语', ch: [1] },
    { off: '300 hours total: 90 contact hours, 210 self-study hours', zh: '总工作量 300 小时：面授 90，自主 210', ch: [1, 2] },
    { off: 'project work (10-20 pages) per student', zh: '考核：每人 10–20 页的项目作业', ch: [1, 9] },
    { off: 'phases of a software project: definition, design', zh: '项目阶段：定义、设计', ch: [1, 2] },
    { off: 'phases of a software project: development, implementation', zh: '项目阶段：开发、实现', ch: [3, 4, 5, 6, 7, 8] },
    { off: 'phases of a software project: testing', zh: '项目阶段：测试', ch: [4, 7, 8, 9] },
    { off: 'phases of a software project: documentation; results are documented in written form', zh: '项目阶段：文档；结果以书面形式记录', ch: [3, 4, 9] },
    { off: 'teams of up to 5 students; work in a goal-oriented way', zh: '最多 5 人一组，目标明确地协作', ch: [1, 2, 3] },
    { off: 'methodologically clean and solution-oriented approach', zh: '方法规范、面向解决问题的开发方式', ch: [2, 3, 4, 8] },
    { off: 'rigorous software engineering … according to a specification and with tight schedule', zh: '按规格说明、在紧的时间表下做严格的软件工程', ch: [2, 3, 4, 8] },
    { off: 'Implementation of a software application or subapplication in teams', zh: '小组实现一个软件应用或其中一部分', ch: [5, 6, 8, 9] },
    { off: 'Application specific methods and systems according to the current state of the art', zh: '使用符合当前技术水平的专用方法和系统（这里以 ROS 2、仿真、传感器融合为例）', ch: [5, 6, 7, 8] },
    { off: 'Techniques for documentation of results or intermediate results in application development', zh: '记录最终结果与中间结果的方法', ch: [3, 4, 9] },
    { off: 'The individual phases of system building are to be documented', zh: '系统构建的每个阶段都要有文档', ch: [2, 9] },
    { off: 'content varies by chair: databases, compiler construction, information systems, networks, groupware, graphics, robotics, image processing', zh: '内容随课题组变化，可来自数据库、编译器、网络、图形学、机器人、图像处理等方向', ch: [1] },
    { off: 'platform for collaborative work, software development environment, application specific tools', zh: '协作平台、软件开发环境、专用工具', ch: [2, 3, 4, 5, 6] }
  ],
  beyond: '官方描述只规定工作方式，没有指定任何具体工具，也没有统一的知识点清单。ROS 2、Git、Docker、仿真、传感器模型、安全、实验统计这些内容，是依据公开课题列表里的机器人类课题挑出来的共同基础，属于本课程的选择，不是官方条目。你的课题若不用 ROS 2，第 5、6 章的思路（拆模块、带时间戳、分坐标系）仍然适用。旧版德文描述还要求"用报告展示中间结果"，现行版本没有这一句，但很多课题组仍会安排，所以第 9 章也讲了演示。'
});

/* 全课共用的小工具：小车运动学、赛道、射线、终端画法 */
window.LIB_in2106 = (() => {
  const { clamp, range, wrap } = LA, PI = Math.PI, L = {};
  /* 固定步长推进：猜题锁住时不走；单帧最多 cap 步 */
  L.tick = (s, dt, h, f, cap = 400) => { if (s.locked) return; s._a = (s._a || 0) + Math.min(dt, .2); let n = 0; while (s._a >= h - 1e-9 && n++ < cap) { s._a -= h; f(h); } };
  /* 差速小车：以 v（m/s）前进、w（rad/s）转向，精确圆弧积分 */
  L.drive = (p, v, w, h) => { const a = p[2]; if (Math.abs(w) < 1e-9) return [p[0] + v * h * Math.cos(a), p[1] + v * h * Math.sin(a), a]; const r = v / w; return [p[0] + r * (Math.sin(a + w * h) - Math.sin(a)), p[1] - r * (Math.cos(a + w * h) - Math.cos(a)), a + w * h]; };
  L.bot = (g, x, y, th, o = {}) => { const R = o.R || .35, c = Math.cos(th), n = Math.sin(th), P = (u, v) => [x + R * (u * c - v * n), y + R * (u * n + v * c)], a = o.a == null ? 1 : o.a;
    [1, -1].forEach(k => g.poly([P(-.42, k * .78), P(.42, k * .78), P(.42, k * 1.08), P(-.42, k * 1.08)], { fill: 'ink', c: 'ink', w: 1, a }));
    g.circle(x, y, R * .86, { fill: o.c || 'blue', fa: a, c: 'white', w: 1.5, a }); g.poly([P(.72, 0), P(.12, .42), P(.12, -.42)], { fill: 'white', c: null, a }); if (o.label) g.text(x, y, o.label, { c: o.lc || o.c || 'blue', bold: 1, dy: o.dy || -(R * g.unit + 13), a, fs: o.fs || 13 }); };
  /* 终端 / 代码面板：左上角 (x,y)，lines = 字符串 或 [字符串, 颜色] */
  /* 小屏放不下时自动收紧行距、缩小字号，不让文字漏到框外 */
  L.term = (g, x, y, w, h, title, lines, o = {}) => { let fs = o.fs || 13, k = o.lh || 1.55; const room = (h - (title ? .52 : .16) - .04) * g.uy, n = lines.length; if (n * k * fs > room) { k = Math.max(1.12, room / (n * fs)); if (n * k * fs > room) fs = Math.max(8.5, room / (n * k)); } const lh = k * fs / g.uy; g.rect(x, y - h, w, h, { fill: 'panel', c: o.c || 'line', w: 1.5, r: 10 }); let y0 = y - .16;
    if (title) { g.text(x + .16, y - .24, title, { align: 'left', bold: 1, fs: 12.5, c: 'mut', bg: false, max: (w - .3) * g.ux }); g.line(x, y - .46, x + w, y - .46, { c: 'line', w: 1 }); y0 = y - .52; }
    lines.forEach((l, i) => { const [q, c, b] = Array.isArray(l) ? l : [l]; if (q) { if (b) g.rect(x + .06, y0 - (i + 1) * lh, w - .12, lh, { fill: b, fa: .16, c: null, r: 4 }); g.text(x + .16, y0 - (i + .5) * lh, q, { align: 'left', mono: 1, fs, c: c || 'ink', bg: false, max: (w - .3) * g.ux }); } }); };
  /* 射线与线段组求交，返回距离（没打到返回 max） */
  L.ray = (x, y, a, segs, max) => { const dx = Math.cos(a), dy = Math.sin(a); let d = max; segs.forEach(([x1, y1, x2, y2]) => { const ex = x2 - x1, ey = y2 - y1, D = dx * ey - dy * ex; if (Math.abs(D) < 1e-12) return; const u = ((x1 - x) * ey - (y1 - y) * ex) / D, k = ((x1 - x) * dy - (y1 - y) * dx) / D; if (u > 1e-6 && k >= 0 && k <= 1 && u < d) d = u; }); return d; };
  L.boxSeg = (x, y, w, h) => [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]];
  /* 闭合赛道：极坐标曲线，返回点列（逆时针） */
  L.track = (cx, cy, rx, ry, k, n = 240) => range(n, i => { const f = i / n * 2 * PI, q = 1 + k * Math.cos(3 * f + .6); return [cx + rx * q * Math.cos(f), cy + ry * q * Math.sin(f)]; });
  /* 最近点：{i, e 有符号横向偏差（线在车左边为正）, th 切线方向} */
  L.near = (T, x, y) => { let b = 1e9, i = 0; T.forEach((q, j) => { const d = (q[0] - x) ** 2 + (q[1] - y) ** 2; if (d < b) { b = d; i = j; } }); const n = T.length, a = T[(i + n - 1) % n], c = T[(i + 1) % n], th = Math.atan2(c[1] - a[1], c[0] - a[0]); return { i, th, e: -(x - T[i][0]) * -Math.sin(th) - (y - T[i][1]) * Math.cos(th) }; };
  L.wrap = wrap; L.clamp = clamp;
  /* 一排命令按钮：list = [[文字, s => {}], …]，点一次执行一次 */
  L.cmds = (k, label, list) => ({ type: 'chips', k, label, val: -1, opts: list.map((x, i) => [i, x[0]]), on: (v, s) => { if (list[v]) list[v][1](s); } });
  /* 一行勾叉 */
  L.ok = b => b ? '<span class="ok">✓</span>' : '<span class="no">✗</span>';
  return L;
})();
