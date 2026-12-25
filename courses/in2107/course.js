RCI.course({
  id: 'in2107', code: 'IN2107', title: '硕士研讨课', en: 'Advanced Seminar Course', color: '#0b7285', version: 1,
  intro: '没有教科书，也没有笔试。这门课练的是一整套研究基本功：拿到一个陌生题目，自己找文献、读懂、比较，写成一篇 7–14 页的论文，再讲给同学听并回答提问。',
  exam: '书面论文（7–14 页）和报告加讨论（30–60 分钟），各占 50%。5 ECTS，2 SWS，每学期都开，德语或英语。题目、模板、截止日期、出勤要求由各教席定，以你的教席为准',
  source: { name: 'TUMonline 模块描述 IN2107（2026/27 冬季学期查阅）', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1248712' },
  chapters: [
    { title: '这门课考什么、怎么报名', en: 'What Is Graded and How to Get a Place' },
    { title: '读懂一篇论文', en: 'Reading a Paper' },
    { title: '找文献', en: 'Finding Literature' },
    { title: '评价与比较', en: 'Evaluating and Comparing Evidence' },
    { title: '写论文', en: 'Writing the Seminar Paper' },
    { title: '引用与学术诚信', en: 'Citation and Academic Integrity' },
    { title: '做报告', en: 'Giving the Talk' },
    { title: '讨论与综合', en: 'Discussion and Putting It All Together' }
  ],
  books: {
    craft: { a: 'W. C. Booth, G. G. Colomb, J. M. Williams, J. Bizup, W. T. FitzGerald', t: 'The Craft of Research', e: '第 5 版，University of Chicago Press，2024', url: 'https://press.uchicago.edu/ucp/books/book/chicago/C/bo215874008.html' },
    keshav: { a: 'S. Keshav', t: 'How to Read a Paper', e: 'ACM SIGCOMM Computer Communication Review 37(3)，2007', url: 'http://ccr.sigcomm.org/online/files/p83-keshavA.pdf', free: true },
    tum: { a: 'TUM 大学图书馆', t: 'TUM Citation Guide', e: '网页查阅于 2026 年 12 月', url: 'https://www.ub.tum.de/en/citation-guide', free: true },
    naegle: { a: 'K. M. Naegle', t: 'Ten simple rules for effective presentation slides', e: 'PLOS Computational Biology 17(12)，2021', url: 'https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1009554', free: true }
  },
  syllabus: [
    { off: 'Familiarize themselves with a challenging scientific topic', zh: '熟悉一个有难度的科学主题', ch: [1, 2] },
    { off: 'Independent assessment of a scientifically demanding theme', zh: '独立评估有难度的科学主题', ch: [2, 4] },
    { off: 'Dealing with scientific literature: researching', zh: '处理科学文献：检索', ch: [3] },
    { off: 'Dealing with scientific literature: evaluating', zh: '处理科学文献：评价', ch: [2, 4] },
    { off: 'Dealing with scientific literature: citing', zh: '处理科学文献：引用', ch: [6] },
    { off: 'Preparation of a seminar paper with an overview of sources', zh: '写带文献综述的研讨论文', ch: [5, 6] },
    { off: 'Written part (7-14 pages), 50 %', zh: '书面论文 7–14 页，占一半成绩', ch: [1, 5] },
    { off: 'Presentation and discussion of scientific results', zh: '报告与讨论科学结果', ch: [7, 8] },
    { off: 'Presentation with discussion (30-60 minutes), 50 %; supported by visual media', zh: '报告加讨论 30–60 分钟，占一半成绩；用投影等视觉媒体', ch: [1, 7] },
    { off: 'Analyze and comparatively evaluate the results', zh: '分析并比较性地评价结果', ch: [4, 8] },
    { off: 'Respond to questions, suggestions and discussion points; critically reflect on results', zh: '回应提问、建议和讨论点；批判性地反思结果', ch: [8] },
    { off: 'Participate in the discussion on the work of the other participants', zh: '参与对其他同学工作的讨论（也计入评价）', ch: [8] },
    { off: 'Registration only through the matching system (CIT web page)', zh: '报名只走匹配系统，不走 TUMonline（学院网页）', ch: [1] },
    { off: 'Complete and correct citations to avoid plagiarism (CIT web page)', zh: '完整、正确地引用，避免抄袭（学院网页）', ch: [6] }
  ],
  beyond: '统计基础（均值、标准误、p 值）、论文写作句式和报告练习没有单独列在官方条目里，但"评价"和"比较性评价"离不开前者，"写论文"和"做报告"离不开后两者。全课共用一个虚构的示例题目"让机械臂抓取透明物体"，其中论文 A 到 L 以及它们的数字都是自编的，不是真实文献；真实的方法论文献会给出作者、年份和刊物。'
});

/* ---------- 本课各章共用 ---------- */
window.LIB_in2107 = (function () {
  const L = {};
  /* 虚构文献库：y 年份，t 短标题，r 参考文献（只列库内的） */
  L.P = {
    A: { y: 2016, t: '深度相机在玻璃上失灵', r: [] },
    B: { y: 2017, t: '从彩色深度图检测抓取', r: [] },
    C: { y: 2018, t: '用仿真造透明物体数据', r: ['A'] },
    D: { y: 2019, t: '先补全深度再抓取', r: ['A', 'B', 'C'] },
    E: { y: 2020, t: '多视角重建玻璃杯', r: ['A', 'D'] },
    F: { y: 2021, t: '公开数据集与统一评测', r: ['A', 'B', 'D', 'E'] },
    G: { y: 2021, t: '只用彩色图直接抓取', r: ['B', 'C', 'D'] },
    H: { y: 2022, t: '神经隐式场重建', r: ['D', 'E', 'F'] },
    I: { y: 2023, t: '隐式场的实时版本', r: ['F', 'H'] },
    J: { y: 2023, t: '触觉加视觉', r: ['D', 'F', 'G'] },
    K: { y: 2024, t: '扩散模型补全深度', r: ['D', 'F', 'H'] },
    L: { y: 2025, t: '大规模策略学习', r: ['F', 'G', 'I', 'K'] }
  };
  /* 对比矩阵数据（虚构）：in 输入，how 思路，n 真机抓取次数，own 自报成功率 %，f 在论文 F 的统一评测上的成功率 %，t 感知耗时 s，cl 测过堆叠，da 公开数据或代码 */
  L.M = {
    B: { in: '彩色+深度', how: '端到端检测', n: 200, own: 52, f: 52, t: .05, cl: 0, da: 1 },
    D: { in: '彩色+深度', how: '先补全深度', n: 200, own: 86, f: 74, t: .12, cl: 0, da: 1 },
    E: { in: '多视角彩色', how: '先重建形状', n: 60, own: 90, f: 76, t: 6, cl: 0, da: 0 },
    G: { in: '单张彩色', how: '端到端检测', n: 300, own: 78, f: 71, t: .05, cl: 1, da: 1 },
    H: { in: '多视角彩色', how: '先重建形状', n: 150, own: 92, f: 84, t: 2.5, cl: 1, da: 1 },
    I: { in: '多视角彩色', how: '先重建形状', n: 240, own: 90, f: 82, t: .3, cl: 1, da: 1 },
    J: { in: '彩色+触觉', how: '触觉闭环', n: 100, own: 94, f: null, t: 3, cl: 0, da: 0 },
    K: { in: '彩色+深度', how: '先补全深度', n: 180, own: 89, f: 80, t: .8, cl: 1, da: 1 }
  };
  L.ids = Object.keys(L.P);
  L.citedBy = id => L.ids.filter(k => L.P[k].r.includes(id));

  L.hit = (p, x, y, w, h) => p[0] >= x && p[0] <= x + w && p[1] >= y && p[1] <= y + h;
  /* 角标：示例是虚构的 */
  L.fic = (g, str) => g.text(g.vx[1], g.vy[0], str || '示例论文与数字均为虚构', { c: 'mut', fs: 12, align: 'right', dy: 12, bg: false });
  const cw = c => /[\u2e80-\uffef\u2018-\u201d\u2026\u2014]/.test(c) ? 1 : .56;
  L.width = (s, fs) => { let w = 0; for (const c of String(s)) w += cw(c); return w * fs; };
  /* 按像素宽度折行：中文按字，英文按词；行首不放标点 */
  L.wrap = (str, px, fs) => String(str).split('\n').map(par => {
    const tk = par.match(/[A-Za-z0-9_.,;:%()\-–'"/+=]+\s*|\s+|[\s\S]/g) || [], out = []; let cur = '', w = 0;
    tk.forEach(k => { const q = L.width(k.trimEnd(), fs); if (cur && w + q > px && !/^[，。；：、！？）」”%·]/.test(k)) { out.push(cur.trimEnd()); cur = ''; w = 0; if (/^\s+$/.test(k)) return; } cur += k; w += L.width(k, fs); });
    if (cur) out.push(cur.trimEnd()); return out.join('\n');
  }).join('\n');
  /* 画布实际字号与 fs 的比值（宽屏按屏幕高度放大，窄屏缩小），折行和排版要用它 */
  L.fk = g => { if (!g.ctx) return g.narrow ? .86 : 1; g.text((g.vx[0] + g.vx[1]) / 2, (g.vy[0] + g.vy[1]) / 2, ' ', { fs: 100, a: 0, bg: false }); const m = /([\d.]+)px/.exec(g.ctx.font || ''); return m ? m[1] / 100 : g.narrow ? .86 : 1; };
  /* 左上角对齐的自动折行段落。w 是世界宽度；返回占用的世界高度 */
  L.para = (g, x, y, str, w, o = {}) => {
    const fs = (o.fs || 14) * L.fk(g), s = L.wrap(str, w * g.ux - 4, fs * 1.02), n = s.split('\n').length, H = n * fs * 1.35;
    g.text(x, y, s, Object.assign({ align: 'left', bg: false }, o, { dy: H / 2 + (o.dy || 0) })); return H / g.uy;
  };
  /* 画布里的按钮（配合 tap 使用） */
  L.btn = (g, x, y, w, h, label, o = {}) => { g.rect(x, y, w, h, { fill: o.on ? (o.c || 'teal') : 'panel', fa: o.on ? .2 : 1, c: o.on ? (o.c || 'teal') : 'line', w: o.on ? 2.5 : 1.5, r: 9, a: o.a }); if (label) g.text(x + w / 2, y + h / 2, label, { bold: 1, fs: o.fs || 14, bg: false, c: o.tc || (o.on ? (o.c || 'teal') : 'ink'), max: w * g.ux - 10, a: o.a }); };
  /* 竖排可拖动排序。S = s[k]；S.ord[行] = 条目编号。左边圆点拖动，松手后滑回格子 */
  L.sort = (g, s, k, n, o) => {
    const S = s[k] || (s[k] = { ord: (o.init || LA.range(n)).slice(), p: {}, act: null, at: -9, lt: 0 }), row = r => o.y - r * (o.h + o.gap) - o.h / 2, t = g.t, dt = Math.max(0, Math.min(.1, t - S.lt)); S.lt = t;
    S.ord.forEach((id, r) => { if (!S.p[id]) S.p[id] = [o.x + .32, row(r)]; });
    if (S.act != null) { const y = S.p[S.act][1], to = LA.clamp(Math.round((o.y - o.h / 2 - y) / (o.h + o.gap)), 0, n - 1), from = S.ord.indexOf(S.act); if (to !== from) { S.ord.splice(from, 1); S.ord.splice(to, 0, S.act); S.moved = 1; } if (t - S.at > .35) S.act = null; }
    S.ord.forEach((id, r) => { const p = S.p[id]; if (id !== S.act) p[1] += (row(r) - p[1]) * Math.min(1, dt * 12); });
    const list = S.ord.filter(i => i !== S.act).concat(S.act != null ? [S.act] : []);
    list.forEach(id => { const p = S.p[id], r = S.ord.indexOf(id); o.draw(id, r, o.x, p[1] - o.h / 2, id === S.act); if (!o.fixed) g.handle('srt' + k + id, p, { c: o.hc ? o.hc(id, r) : 'teal', r: 8, lockX: true, min: [0, o.y - n * (o.h + o.gap)], max: [99, o.y], on: () => { S.act = id; S.at = g.t; } }); });
    return S;
  };
  /* 延迟接受（学生提出）。st: {名: [课…]}，co: {课: {cap, pr: [学生…]}}；返回每一轮的记录 */
  L.da = (st, co) => {
    const nx = {}, hold = {}, log = []; Object.keys(st).forEach(k => { nx[k] = 0; }); Object.keys(co).forEach(c => { hold[c] = []; });
    for (let it = 0; it < 500; it++) {
      const inn = {}; Object.values(hold).forEach(a => a.forEach(k => { inn[k] = 1; })); const free = Object.keys(st).filter(k => !inn[k] && nx[k] < st[k].length); if (!free.length) break;
      const ask = free.map(k => [k, st[k][nx[k]++]]), rej = []; const by = {}; ask.forEach(([k, c]) => { (by[c] = by[c] || []).push(k); });
      Object.keys(by).forEach(c => { const pool = hold[c].concat(by[c]).filter(k => { const ok = co[c].pr.includes(k); if (!ok) rej.push([k, c]); return ok; }).sort((a, b) => co[c].pr.indexOf(a) - co[c].pr.indexOf(b)); hold[c] = pool.slice(0, co[c].cap); pool.slice(co[c].cap).forEach(k => rej.push([k, c])); });
      log.push({ ask, rej, hold: JSON.parse(JSON.stringify(hold)) });
    }
    const got = {}; Object.keys(st).forEach(k => { got[k] = null; }); Object.keys(hold).forEach(c => hold[c].forEach(k => { got[k] = c; })); return { log, hold, got };
  };
  /* 均值、样本标准差、Wilson 区间 */
  L.sd = a => { const m = LA.mean(a); return Math.sqrt(LA.sum(a.map(x => (x - m) ** 2)) / (a.length - 1)); };
  L.wilson = (k, n, z = 1.96) => { const p = k / n, d = 1 + z * z / n, c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d; return [Math.max(0, c - h), Math.min(1, c + h)]; };
  /* 小图标：一张纸 */
  L.page = (g, x, y, w, h, o = {}) => { g.rect(x, y, w, h, { fill: o.fill || 'panel', c: o.c || 'line', w: o.w || 1.5, r: 5, a: o.a }); };
  L.lines = (g, x, y, w, n, dy, o = {}) => { for (let i = 0; i < n; i++) g.line(x, y - i * dy, x + w * (i === n - 1 ? .62 : 1), y - i * dy, { c: o.c || 'line', w: o.w || 3, a: o.a }); };
  /* 小人 */
  L.man = (g, x, y, h, c, o = {}) => { g.circle(x, y + h * .78, h * .2, { fill: c, c: null, a: o.a }); g.poly([[x - h * .3, y], [x - h * .26, y + h * .4], [x - h * .1, y + h * .54], [x + h * .1, y + h * .54], [x + h * .26, y + h * .4], [x + h * .3, y]], { fill: c, c: null, a: o.a }); };
  return L;
})();
