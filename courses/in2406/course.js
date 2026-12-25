RCI.course({
  id: 'in2406', code: 'IN2406', title: '人工智能基础', en: 'Fundamentals of Artificial Intelligence', color: '#7a3fc2', version: 1,
  intro: '一台机器怎样"想一想再行动"？从搜索一条路开始，到用逻辑推理、用概率处理不确定、用期望效用做决定，最后学会从数据里学习，并看一眼这些方法怎样装进机器人。',
  exam: '学期末笔试 90 分钟，覆盖大部分内容；题目通常比习题短，难度相近，会有推导和计算。可带笔（不能是红色、绿色或铅笔）、非编程计算器和公式表；公式表是发放还是自己写，考前另行通知。自愿完成足够的编程挑战可获 0.3 的成绩加分。',
  source: { name: 'TUMonline 模块描述 IN2406', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=3106358' },
  books: {
    aima: { a: 'Stuart Russell, Peter Norvig', t: 'Artificial Intelligence: A Modern Approach', e: '第 4 版（美国版）；第 3 版章号不同', url: 'https://aima.cs.berkeley.edu/' },
    poole: { a: 'David Poole, Alan Mackworth', t: 'Artificial Intelligence: Foundations of Computational Agents', e: '第 3 版（2023）', url: 'https://artint.info/', free: true },
    sb: { a: 'Richard Sutton, Andrew Barto', t: 'Reinforcement Learning: An Introduction', e: '第 2 版（2018）', url: 'http://incompleteideas.net/book/the-book-2nd.html', free: true }
  },
  chapters: [
    { title: '智能体与任务环境', en: 'Agents and Task Environments' },
    { title: '无信息搜索', en: 'Uninformed Search' },
    { title: '有信息搜索与 A*', en: 'Informed Search and A*' },
    { title: '约束满足问题', en: 'Constraint Satisfaction Problems' },
    { title: '命题逻辑', en: 'Propositional Logic' },
    { title: '一阶逻辑', en: 'First-Order Logic' },
    { title: '一阶逻辑推理', en: 'Inference in First-Order Logic' },
    { title: '不确定性与概率', en: 'Uncertainty and Probability' },
    { title: '贝叶斯网络', en: 'Bayesian Networks' },
    { title: '隐马尔可夫模型', en: 'Hidden Markov Models' },
    { title: '理性决策一：效用', en: 'Rational Decisions I: Utility' },
    { title: '理性决策二：MDP', en: 'Rational Decisions II: MDPs' },
    { title: '学习', en: 'Learning' },
    { title: '机器人学入门与综合', en: 'Introduction to Robotics and Wrap-up' }
  ],
  syllabus: [
    { off: 'Task environments', zh: '任务环境', ch: [1] },
    { off: 'The structure of intelligent agents', zh: '智能体的结构', ch: [1] },
    { off: 'Solving problems by searching', zh: '用搜索求解问题（问题形式化）', ch: [2, 3] },
    { off: 'Breadth-first search', zh: '广度优先搜索', ch: [2] },
    { off: 'Uniform-cost search', zh: '一致代价搜索', ch: [2] },
    { off: 'Depth-first search', zh: '深度优先搜索', ch: [2] },
    { off: 'Depth-limited search', zh: '深度受限搜索', ch: [2] },
    { off: 'Iterative deepening search', zh: '迭代加深搜索', ch: [2] },
    { off: 'Greedy best-first search', zh: '贪心最佳优先搜索', ch: [3] },
    { off: 'A* search', zh: 'A* 搜索', ch: [3] },
    { off: 'Defining constraint satisfaction problems', zh: '约束满足问题的定义', ch: [4] },
    { off: 'Backtracking search for constraint satisfaction problems', zh: '约束满足的回溯搜索', ch: [4] },
    { off: 'Heuristics for backtracking search', zh: '回溯搜索的启发式', ch: [4] },
    { off: 'Interleaving search and inference', zh: '搜索与推理交替（前向检查、弧一致）', ch: [4] },
    { off: 'The structure of constraint satisfaction problems', zh: '约束满足问题的结构', ch: [4] },
    { off: 'Logical agents: propositional logic', zh: '逻辑智能体：命题逻辑', ch: [5] },
    { off: 'Propositional theorem proving', zh: '命题定理证明', ch: [5] },
    { off: 'Syntax and semantics of first-order logic', zh: '一阶逻辑的语法与语义', ch: [6] },
    { off: 'Using first-order logic', zh: '使用一阶逻辑', ch: [6] },
    { off: 'Knowledge engineering in first-order logic', zh: '一阶逻辑中的知识工程', ch: [6] },
    { off: 'Reducing first-order inference to propositional inference', zh: '把一阶推理化为命题推理', ch: [7] },
    { off: 'Unification and lifting', zh: '合一与提升', ch: [7] },
    { off: 'Forward chaining', zh: '前向链接', ch: [5, 7] },
    { off: 'Backward chaining', zh: '后向链接', ch: [5, 7] },
    { off: 'Resolution', zh: '归结', ch: [5, 7] },
    { off: 'Acting under uncertainty', zh: '在不确定下行动', ch: [8] },
    { off: 'Basics of probability theory', zh: '概率论基础', ch: [8] },
    { off: 'Bayesian networks', zh: '贝叶斯网络', ch: [9] },
    { off: 'Inference in Bayesian networks', zh: '贝叶斯网络中的推断', ch: [9] },
    { off: 'Approximate inference in Bayesian networks', zh: '贝叶斯网络中的近似推断', ch: [9] },
    { off: 'Time and uncertainty', zh: '时间与不确定性', ch: [10] },
    { off: 'Inference in hidden Markov models: filtering', zh: 'HMM 推断：滤波', ch: [10] },
    { off: 'Inference in hidden Markov models: prediction', zh: 'HMM 推断：预测', ch: [10] },
    { off: 'Inference in hidden Markov models: smoothing', zh: 'HMM 推断：平滑', ch: [10] },
    { off: 'Inference in hidden Markov models: most likely explanation', zh: 'HMM 推断：最可能解释', ch: [10] },
    { off: 'Approximate inference in hidden Markov models', zh: 'HMM 中的近似推断', ch: [10] },
    { off: 'Introduction to utility theory', zh: '效用理论入门', ch: [11] },
    { off: 'Utility functions', zh: '效用函数', ch: [11] },
    { off: 'Decision networks', zh: '决策网络', ch: [11] },
    { off: 'The value of information', zh: '信息价值', ch: [11] },
    { off: 'Markov decision processes', zh: '马尔可夫决策过程', ch: [12] },
    { off: 'Value iteration', zh: '价值迭代', ch: [12] },
    { off: 'Policy iteration', zh: '策略迭代', ch: [12] },
    { off: 'Partially observable Markov decision processes', zh: '部分可观测马尔可夫决策过程', ch: [12] },
    { off: 'Types of learning', zh: '学习的类型', ch: [13] },
    { off: 'Supervised learning', zh: '监督学习', ch: [13] },
    { off: 'Learning decision trees', zh: '学习决策树', ch: [13] },
    { off: 'Reinforcement learning', zh: '强化学习', ch: [13] },
    { off: 'Robot hardware', zh: '机器人硬件', ch: [14] },
    { off: 'Robotic perception', zh: '机器人感知', ch: [14] },
    { off: 'Path planning', zh: '路径规划', ch: [14] },
    { off: 'Planning uncertain movements', zh: '不确定运动的规划', ch: [14] },
    { off: 'Control of movements', zh: '运动控制', ch: [14] },
    { off: 'Application domains', zh: '应用领域', ch: [14] },
    { off: 'Learning outcome: analyze problems of AI and judge how difficult it is to solve them', zh: '学习成果：分析 AI 问题并判断求解难度', ch: [1, 2, 14] },
    { off: 'Learning outcome: critically assess the advantages and disadvantages of logics', zh: '学习成果：评价逻辑的优缺点', ch: [5, 6, 7] },
    { off: 'Learning outcome: advantages and disadvantages of probabilistic and logic-based reasoning', zh: '学习成果：概率推理与逻辑推理的优缺点', ch: [8] }
  ],
  beyond: '官方模块描述把内容分成九块，这里按"由易到难"拆成十四章。少数内容没有单独写在官方条目里，但属于条目的必要部分：第 5 章的 CNF 转换（归结的前提）、第 9 章的 d-分离（判断条件独立的标准方法）、第 13 章的探索策略（主动强化学习的前提）。参考书按官方列表：Russell & Norvig《Artificial Intelligence: A Modern Approach》第 4 版。例子、数字和图均为本课自编。'
});

/* ---------- 本课共用函数 ---------- */
window.LIB_in2406 = (function () {
  const L = {}, { clamp, range } = LA;
  /* 数字：去掉多余的 0；负号用 − */
  L.n = (x, d = 3) => { if (!isFinite(x)) return x > 0 ? '∞' : '−∞'; const v = +(+x).toFixed(d); return String(v === 0 ? 0 : v).replace('-', '−'); };

  L.sup = x => String(x).replace(/[0-9]/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).replace('-', '⁻');
  L.big = x => x >= 1e15 ? (x / 10 ** Math.floor(Math.log10(x))).toFixed(1) + '×10' + L.sup(Math.floor(Math.log10(x))) : Math.round(x).toLocaleString('en-US');

  /* 播放器：一排按钮（自动 / 退 / 进 / 到底）。draw 里用 L.k(s,t,总帧数,每帧秒数) 取当前帧 */
  L.nav = (label = '播放') => ({ type: 'chips', k: 'nav', label, opts: [['auto', '▶ 自动'], ['prev', '◀ 退一步'], ['next', '进一步 ▶'], ['end', '到最后']], val: 'auto', on(v, s) { const n = s._n || 1; s.k = s.k || 0; if (v === 'auto') s._t0 = (s.t || 0) - (s.k >= n - 1 ? 0 : s.k) * (s._per || 1); else if (v === 'prev') s.k = Math.max(0, s.k - 1); else if (v === 'next') s.k = Math.min(n - 1, s.k + 1); else s.k = n - 1; } });
  L.reset = s => { s.k = 0; s._t0 = s.t || 0; };
  L.k = (s, t, n, per = 1) => { s._n = n; s._per = per; if (s.nav === undefined || s.nav === 'auto') s.k = Math.floor((t - (s._t0 || 0)) / per + 1e-6); return s.k = clamp(s.k || 0, 0, n - 1); };

  /* 一排方块：items = [{t, sub, c}]，x,y 为左上角 */
  L.row = (g, x, y, items, o = {}) => { const w = o.w || 1, h = o.h || .62, gap = o.gap == null ? .08 : o.gap; if (o.title) g.text(x, y - h / 2, o.title, { align: 'right', bold: 1, dx: -8, fs: o.tfs || 13.5, c: o.tc || 'mut', bg: false }); items.forEach((it, i) => { const X = x + i * (w + gap); g.rect(X, y - h, w, h, { fill: it.c || 'panel', fa: it.c ? .2 : 1, c: it.c || 'line', w: it.c ? 2 : 1.5, r: 6 }); g.text(X + w / 2, y - h / 2, it.t, { bold: 1, fs: o.fs || 14, bg: false, dy: it.sub ? -7 : 0, max: w * g.ux - 6 }); if (it.sub) g.text(X + w / 2, y - h / 2, it.sub, { fs: o.sfs || 12, c: 'mut', bg: false, dy: 9, max: w * g.ux - 4 }); }); if (!items.length) g.text(x, y - h / 2, o.empty || '（空）', { align: 'left', c: 'mut', fs: 13, bg: false }); };

  /* 多行左对齐文字；hl = 高亮的行号或数组 */
  L.code = (g, x, y, lines, hl, o = {}) => { const lh = o.lh || .42, H = Array.isArray(hl) ? hl : [hl]; lines.forEach((l, i) => { const on = H.includes(i); if (on) g.rect(x - .12, y - i * lh - lh, o.w || 5, lh, { fill: o.hc || 'gold', fa: .25, c: null, r: 6 }); g.text(x, y - (i + .5) * lh, l, { align: 'left', bold: on, fs: o.fs || 13.5, bg: false, c: on ? 'ink' : (o.c || 'ink'), max: (o.w || 5) * g.ux - 10 }); }); };

  L.note = (g, x, y, str, o = {}) => g.text(x, y, str, Object.assign({ tag: true, bold: 1, fs: 14 }, o));

  /* ---------- 搜索 ----------
     G = { pos:{S:[x,y]}, E:[[a,b,代价]], dir:是否有向 }
     约定：子结点按字母序生成；优先级相同按字母序取；图搜索每个状态只留最便宜的一条 */
  L.nbr = (G, u) => { const r = []; G.E.forEach(([a, b, c]) => { if (a === u) r.push([b, c]); else if (!G.dir && b === u) r.push([a, c]); }); return r.sort((p, q) => p[0] < q[0] ? -1 : 1); };
  L.search = (G, S, goal, o) => {
    const { alg, h = {}, limit = 1e9, tree } = o, N = [], tr = [], isStack = alg === 'dfs' || alg === 'dls', H = x => h[x] || 0;
    const f = n => alg === 'bfs' ? n.id : alg === 'ucs' ? n.g : alg === 'greedy' ? H(n.s) : alg === 'astar' ? n.g + (o.w == null ? 1 : o.w) * H(n.s) : 0;
    const mk = (s, p, g) => { const n = { id: N.length, s, p, g, d: p == null ? 0 : N[p].d + 1, h: H(s) }; N.push(n); return n; };
    let fr = [], done = [], res = null, cut = false; const snap = (type, cur, note, extra) => tr.push(Object.assign({ type, cur, note, n: N.length, fr: order().map(n => n.id), done: done.slice(), dead: dead.slice() }, extra)), dead = [];
    const order = () => isStack ? fr.slice().reverse() : fr.slice().sort((a, b) => f(a) - f(b) || (a.s < b.s ? -1 : a.s > b.s ? 1 : a.id - b.id));
    const pathOf = n => { const P = []; for (let k = n; k; k = k.p == null ? null : N[k.p]) P.unshift(k.s); return P; };
    const root = mk(S, null, 0); fr.push(root); snap('init', null, `把起点 ${S} 放进 frontier`);
    if (alg === 'bfs' && S === goal) res = root;
    while (!res && fr.length && tr.length < 400) {
      const n = order()[0]; fr = fr.filter(x => x !== n);
      if (alg !== 'bfs' && n.s === goal) { done.push(n.id); res = n; snap('goal', n.id, `取出 ${goal}：到达目标，停止`); break; }
      done.push(n.id); const add = [], upd = [], skip = []; let hit = null;
      if (isStack && n.d >= limit) { cut = true; snap('cut', n.id, `取出 ${n.s}：深度已到界限 ${limit}，不再扩展`); continue; }
      const ch = L.nbr(G, n.s), seq = isStack ? ch.slice().reverse() : ch;
      for (const [b, c] of seq) {
        if (isStack) { if (pathOf(n).includes(b)) { skip.push(b); continue; } fr.push(mk(b, n.id, n.g + c)); add.unshift(b); continue; }
        if (!tree) { if (done.some(i => N[i].s === b)) { skip.push(b); continue; } const old = fr.find(x => x.s === b); if (old) { if (alg !== 'bfs' && n.g + c < old.g) { fr = fr.filter(x => x !== old); dead.push(old.id); fr.push(mk(b, n.id, n.g + c)); upd.push(b); } else skip.push(b); continue; } }
        const m = mk(b, n.id, n.g + c); add.push(b); if (alg === 'bfs' && b === goal) { hit = m; break; } fr.push(m);
      }
      let note = `扩展 ${n.s}：` + ([add.length ? '加入 ' + add.join('、') : '', upd.length ? '更新 ' + upd.join('、') : '', skip.length ? '跳过 ' + skip.sort().join('、') : ''].filter(Boolean).join('；') || '没有新结点');
      if (hit) { res = hit; snap('goal', n.id, `扩展 ${n.s}：生成了目标 ${goal}，停止`, { hit: hit.id }); } else snap('exp', n.id, note, { add, upd, skip });
    }
    return { N, tr, path: res ? pathOf(res) : null, cost: res ? res.g : Infinity, cut, last: res, gen: N.length, order: done.map(i => N[i].s) };
  };
  L.pathIds = (N, id) => { const r = []; for (let k = id; k != null; k = N[k].p) r.unshift(k); return r; };

  /* 画状态图。o.node(n)->{fill,c,sub,fa}，o.path = 状态数组（加粗绿线） */
  L.graph = (g, G, o = {}) => {
    const P = o.path || [], on = (a, b) => P.some((p, i) => i && ((P[i - 1] === a && p === b) || (P[i - 1] === b && p === a)));
    G.E.forEach(([a, b, c]) => { const A = G.pos[a], B = G.pos[b], hot = on(a, b), e = o.edge ? o.edge(a, b) || {} : {}; g.edge(A[0], A[1], B[0], B[1], Object.assign({ r: o.r || 17, arrow: !!G.dir, c: hot ? 'green' : 'gray', w: hot ? 5 : 2, label: o.cost === false ? null : c, fs: 12.5, lc: hot ? 'green' : 'mut' }, e)); });
    Object.keys(G.pos).forEach(n => { const q = G.pos[n], st = (o.node && o.node(n)) || {}; g.node(q[0], q[1], n, Object.assign({ r: o.r || 17, fs: 14 }, st)); });
  };
  /* 画搜索树：N 全部结点（布局按全部算，画前 n 个），box=[x0,x1,y下,y上] */
  L.layout = (N, maxD) => { const kids = N.map(() => []); N.forEach(n => { if (n.p != null) kids[n.p].push(n.id); }); let c = 0; const X = []; const go = i => { const k = kids[i].slice().sort((a, b) => N[a].s < N[b].s ? -1 : N[a].s > N[b].s ? 1 : a - b); if (!k.length) { X[i] = c++; return; } k.forEach(go); X[i] = (X[k[0]] + X[k[k.length - 1]]) / 2; }; go(0); const D = maxD || Math.max(1, ...N.map(n => n.d)); return { X, W: Math.max(1, c - 1), D, one: c === 1 }; };
  L.tree = (g, N, n, box, o = {}) => {
    const Y = o.lay || L.layout(N), px = i => Y.one ? (box[0] + box[1]) / 2 : box[0] + (box[1] - box[0]) * Y.X[i] / Y.W, py = d => box[3] - (box[3] - box[2]) * d / Y.D, r = Math.min(o.r || 14, (box[3] - box[2]) * g.uy / Y.D * .47), hot = new Set(o.path || []);
    for (let i = 0; i < n; i++) if (N[i].p != null) { const on = hot.has(i) && hot.has(N[i].p); g.edge(px(N[i].p), py(N[N[i].p].d), px(i), py(N[i].d), { r, arrow: false, c: on ? 'green' : 'gray', w: on ? 4 : 1.6 }); }
    for (let i = 0; i < n; i++) { const st = (o.node && o.node(N[i])) || {}; g.node(px(i), py(N[i].d), N[i].s, Object.assign({ r, fs: Math.min(13, r * 1.15) }, st, { sub: null })); if (st.sub != null) g.text(px(i), py(N[i].d), g.narrow ? short(st.sub) : st.sub, g.narrow ? { fs: 11, c: 'mut', align: 'left', dx: r + 2, a: st.a, bold: 1 } : { fs: 12, c: 'mut', align: 'left', dx: r + 4, a: st.a, bold: 1 }); }
    return [px, py];
  };
  /* 第 2、3 章共用的仓库地图：S 充电桩，G 目标货架；边上的数是行驶秒数；MAPH = 直线开过去至少要的秒数 */
  L.MAP = { pos: { S: [0, 2], A: [2, 3.7], B: [1.9, .2], C: [4.2, 3.9], D: [4, 1.9], E: [4.6, -.2], F: [6.5, 3.2], G: [8, 1.2] }, E: [['S', 'A', 11], ['S', 'B', 4], ['A', 'C', 4], ['A', 'D', 4], ['B', 'D', 5], ['B', 'E', 6], ['C', 'F', 4], ['D', 'F', 4], ['E', 'G', 11], ['F', 'G', 5], ['S', 'D', 10]] };
  L.MAP2 = { pos: { S: [0, 1.5], A: [2, 3.2], B: [2.6, .2], C: [5, 3], D: [5.2, 0], G: [7.6, 1.6] }, E: [['S', 'A', 2], ['S', 'B', 6], ['A', 'B', 3], ['A', 'C', 7], ['B', 'C', 3], ['B', 'D', 5], ['C', 'G', 4], ['D', 'G', 1]] }; L.MAP2H = { S: 9, A: 7, B: 5, C: 4, D: 1, G: 0 };
  L.MAPH = { S: 11, A: 9, B: 8, C: 6, D: 5, E: 5, F: 3, G: 0 };
  /* 搜索的一帧：左上地图、右上 frontier 与已扩展、下方搜索树。o.val(n) = 结点旁的数，o.vn = 这个数叫什么 */
  /* 手机上格子窄，"10+5=15" 只写结果 f=15 */
  const short = v => String(v).includes('+') ? 'f=' + String(v).split('=').pop() : v;
  L.drawSearch = (g, R, k, o = {}) => {
    const G = o.G || L.MAP, f = R.tr[k], N = R.N, C = L.cols, goal = f.type === 'goal', pid = goal ? L.pathIds(N, R.last.id) : [], pst = goal ? R.path : [], fr = f.fr.map(i => N[i]), dn = f.done.map(i => N[i]), val = o.val || (() => null), cur = f.cur == null ? null : N[f.cur];
    const stS = n => pst.includes(n) ? C.path : cur && cur.s === n ? C.cur : fr.some(x => x.s === n) ? C.front : dn.some(x => x.s === n) ? C.done : {};
    const m = g.panel(0, 0, .56, .47, { title: o.mt || '地图', x: o.mx || [-.7, 8.7], y: o.my || [-1.1, 4.5], free: false }); L.graph(m, G, { path: pst, cost: o.cost, edge: (a, b) => g.narrow && o.h && ((a === 'S' && b === 'D') || (a === 'A' && b === 'B') || (a === 'B' && b === 'C') || (a === 'S' && b === 'C')) ? { dy: 9 } : {}, node: n => Object.assign({}, stS(n), o.h ? { sub: 'h=' + o.h[n], sfs: 11.5 } : {}), r: 16 });
    const q = g.panel(.57, 0, 1, .47, { title: o.qt || 'frontier：最左边的先取出', x: [0, 5], y: [0, 4], free: true });
    const show = fr.slice(0, 5); L.row(q, .15, 3.75, show.map(n => ({ t: n.s, sub: val(n) == null ? null : g.narrow ? short((o.vn || '') + val(n)) : (o.vn || '') + val(n), c: 'blue' })), { w: .86, h: .92, fs: 16, sfs: 12, empty: '（空）' }); if (fr.length > 5) q.text(4.85, 2.55, `还有 ${fr.length - 5} 个`, { fs: 12, c: 'mut', align: 'right', bg: false });
    q.text(.15, g.narrow ? 2.45 : 2.2, '已扩展的顺序', { align: 'left', bold: 1, c: 'mut', fs: 13.5, bg: false }); q.text(.15, g.narrow ? 1.65 : 1.72, (g.narrow ? dn.map((n, i) => (i && i % 6 === 0 ? '\n' : '') + n.s).join('→') : dn.map(n => n.s).join(' → ')) || '（还没有）', { align: 'left', fs: g.narrow ? 12 : 15, bold: 1, bg: false, max: 4.7 * q.ux });
    q.text(2.5, g.narrow ? .65 : .95, f.note, { bold: 1, fs: 14, c: goal ? 'green' : f.type === 'cut' ? 'red' : 'orange', bg: false, max: 4.8 * q.ux }); if (goal) q.text(2.5, g.narrow ? .1 : .32, `路径 ${R.path.join('–')}，代价 ${R.cost}`, { bold: 1, fs: 14, c: 'green', bg: false, max: 4.8 * q.ux });
    const T = g.panel(0, .485, 1, 1, { title: o.tt || '搜索树', x: [0, 10], y: [0, 4] }); R._lay = R._lay || L.layout(N);
    L.tree(T, N, f.n, [.6, val(N[0]) == null ? 9.4 : 8.9, .55, 3.55], { lay: R._lay, path: pid, r: o.tr || 15, node: n => Object.assign({}, pid.includes(n.id) ? C.path : cur && cur.id === n.id ? C.cur : f.dead.includes(n.id) ? C.dead : f.fr.includes(n.id) ? C.front : f.done.includes(n.id) ? C.done : {}, (o.mark && o.mark(n, f, N)) || {}, val(n) == null ? {} : { sub: (o.vn || '') + val(n) }) });
    if (!o.noleg) [['blue', 'frontier'], ['orange', '当前'], ['gray', '已扩展'], ['green', '答案路径']].forEach(([c, n], i) => { const lx = g.narrow ? .5 + i * 2.4 : 6.0 + i * 1.05; T.dot(lx, 3.92, { r: 5, c }); T.text(lx, 3.92, n, { align: 'left', fs: 12, c: 'mut', dx: 9, bg: false }); });
  };
  /* 把真实的运行记录排成"手算表"（HTML） */
  L.trTable = (R, o = {}) => { const v = o.val || (() => null), nm = n => { const q = v(n); return n.s + (q == null ? '' : '(' + q + ')'); }; return '<table><tr><th>步</th><th>取出并扩展</th><th>frontier（下一个取最左）</th></tr>' + R.tr.map((f, i) => `<tr><td>${i}</td><td>${f.cur == null ? '—' : nm(R.N[f.cur])}${f.type === 'cut' ? '（到界限）' : ''}${f.type === 'goal' ? '　✓ 目标' : ''}</td><td>${f.type === 'goal' ? '停止' : f.fr.map(j => nm(R.N[j])).join('，') || '空'}</td></tr>`).join('') + '</table>'; };

  /* 方格地图上的搜索：wall = Set('x,y')，4 邻域、每步代价 1，h = 曼哈顿距离。平局先取 h 小的，再按加入先后 */
  L.gridSearch = ({ W, H, wall, s, t, alg = 'astar', cost }) => {
    const K = (x, y) => y * W + x, h = i => Math.abs(i % W - t[0]) + Math.abs(Math.floor(i / W) - t[1]), S = K(...s), T = K(...t), g = { [S]: 0 }, par = {}, cl = new Set(), ord = []; let fr = [[0, S]], c = 0; const fk = i => alg === 'ucs' ? g[i] : alg === 'greedy' ? h(i) : g[i] + h(i);
    while (fr.length) { let b = 0; for (let i = 1; i < fr.length; i++) { const A = fk(fr[i][1]), B = fk(fr[b][1]); if (A < B || (A === B && (h(fr[i][1]) < h(fr[b][1]) || (h(fr[i][1]) === h(fr[b][1]) && fr[i][0] < fr[b][0])))) b = i; } const n = fr.splice(b, 1)[0][1]; if (cl.has(n)) continue; cl.add(n); ord.push({ i: n, g: g[n], h: h(n), f: fk(n) }); if (n === T) break; const x = n % W, y = Math.floor(n / W); [[0, 1], [1, 0], [0, -1], [-1, 0]].forEach(([a, d]) => { const X = x + a, Y = y + d; if (X < 0 || Y < 0 || X >= W || Y >= H || wall.has(X + ',' + Y)) return; const m = K(X, Y), q = g[n] + (cost ? cost(X, Y) : 1); if (cl.has(m)) return; if (g[m] == null || q < g[m]) { if (g[m] == null) fr.push([++c, m]); g[m] = q; par[m] = n; } }); }
    let path = null; if (cl.has(T)) { path = []; for (let k = T; k != null; k = par[k]) path.unshift([k % W, Math.floor(k / W)]); } return { ord, path, cost: path ? g[T] : Infinity, g };
  };

  /* 搜索的统一配色：frontier 蓝、当前 橙、已扩展 灰、路径 绿 */
  L.cols = { front: { fill: 'sky', c: 'blue' }, cur: { fill: 'yellow', c: 'orange', w: 3.5 }, done: { fill: 'line', c: 'gray' }, path: { fill: 'green', c: 'green', tc: 'white' }, dead: { a: .35, dash: 1 } };

  /* ---------- 命题逻辑 ---------- 公式：'P' | ['not',a] | ['and',a,b…] | ['or',a,b…] | ['imp',a,b] | ['iff',a,b] */
  L.ev = (f, m) => typeof f === 'string' ? !!m[f] : f[0] === 'not' ? !L.ev(f[1], m) : f[0] === 'and' ? f.slice(1).every(x => L.ev(x, m)) : f[0] === 'or' ? f.slice(1).some(x => L.ev(x, m)) : f[0] === 'imp' ? !L.ev(f[1], m) || L.ev(f[2], m) : L.ev(f[1], m) === L.ev(f[2], m);
  L.show = (f, up = 0) => { if (typeof f === 'string') return f; const [op, ...a] = f, pr = { not: 5, and: 4, or: 3, imp: 2, iff: 1 }[op], j = { and: ' ∧ ', or: ' ∨ ', imp: ' ⇒ ', iff: ' ⇔ ' }[op], t = op === 'not' ? '¬' + L.show(a[0], 5) : a.map(x => L.show(x, pr + (op === 'imp' || op === 'iff' ? .5 : 0))).join(j); return pr < up ? '(' + t + ')' : t; };
  L.models = v => range(2 ** v.length, i => { const m = {}; v.forEach((x, j) => { m[x] = !((i >> (v.length - 1 - j)) & 1); }); return m; });

  /* ---------- 布尔贝叶斯网络 ---------- cpt[X] = {'父变量取值位串': P(X=真)}，无父变量用 '' */
  L.bn = (vars, par, cpt) => {
    const p1 = (v, m) => cpt[v][par[v].map(q => m[q] ? 1 : 0).join('')], pr = (v, m) => m[v] ? p1(v, m) : 1 - p1(v, m), joint = m => vars.reduce((a, v) => a * pr(v, m), 1);
    const ask = (q, ev = {}) => { const s = [0, 0]; L.models(vars).forEach(m => { if (Object.keys(ev).every(k => m[k] === !!ev[k])) s[m[q] ? 0 : 1] += joint(m); }); const z = s[0] + s[1]; return { p: s[0] / z, raw: s, z }; };
    return { vars, par, cpt, p1, pr, joint, ask, sample: r => { const m = {}; vars.forEach(v => { m[v] = r() < p1(v, m); }); return m; } };
  };
  /* 画有向网络：pos 坐标，o.node 同上，椭圆结点 */
  L.net = (g, pos, E, o = {}) => { const rx = o.rx || .85, ry = o.ry || .36; E.forEach(([a, b]) => { const A = pos[a], B = pos[b], dx = B[0] - A[0], dy = B[1] - A[1], k = Math.sqrt((dx / rx) ** 2 + (dy / ry) ** 2) || 1, st = (o.edge && o.edge(a, b)) || {}; g.arrow(A[0] + dx / k, A[1] + dy / k, B[0] - dx / k * 1.06, B[1] - dy / k * 1.06, Object.assign({ c: 'mut', w: 2.5 }, st)); }); Object.keys(pos).forEach(n => { const st = Object.assign({ fill: 'panel', c: 'ink' }, (o.node && o.node(n)) || {}), [x, y] = pos[n], shape = st.shape; if (shape === 'box') g.rect(x - rx, y - ry, 2 * rx, 2 * ry, { fill: st.fill, c: st.c, w: st.w || 2, r: 3, fa: st.fa }); else if (shape === 'dia') g.poly([[x - rx * 1.15, y], [x, y + ry * 1.5], [x + rx * 1.15, y], [x, y - ry * 1.5]], { fill: st.fill, c: st.c, w: st.w || 2, fa: st.fa }); else g.ellipse(x, y, rx, ry, 0, { fill: st.fill, c: st.c, w: st.w || 2, fa: st.fa }); g.text(x, y, st.label || (o.names && o.names[n]) || n, { bold: 1, fs: st.fs || o.fs || 14, bg: false, c: st.tc || 'ink', dy: st.sub ? -7 : 0, max: 2 * rx * g.ux - 8 }); if (st.sub) g.text(x, y, st.sub, { fs: 12, bg: false, c: st.sc || 'mut', dy: 9, max: 2 * rx * g.ux - 8 }); }); };

  /* ---------- 网格世界 MDP ---------- 坐标 [列,行]，行从下往上；动作 0上 1右 2下 3左；打滑：左右各 slip */
  L.A4 = [[0, 1], [1, 0], [0, -1], [-1, 0]]; L.AN = ['↑', '→', '↓', '←']; L.AZ = ['上', '右', '下', '左'];
  L.mdp = ({ W, H, walls = [], term = {}, r = 0, slip = .1, gam = .9 }) => {
    const key = (x, y) => x + ',' + y, wall = new Set(walls.map(w => key(...w))), S = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!wall.has(key(x, y))) S.push([x, y]); const idx = {}; S.forEach((s, i) => { idx[key(...s)] = i; });
    const mv = (i, a) => { const [x, y] = S[i], j = idx[key(x + L.A4[a][0], y + L.A4[a][1])]; return j == null ? i : j; }, T = S.map(s => term[key(...s)]);
    const tr = (i, a) => slip ? [[1 - 2 * slip, mv(i, a)], [slip, mv(i, (a + 3) % 4)], [slip, mv(i, (a + 1) % 4)]] : [[1, mv(i, a)]];
    const M = { W, H, S, idx, key, T, wall, r, gam, slip, tr, mv };
    /* 终止格的 V 固定为它的回报；其他格：V = r + γ max Σ p V' */
    M.q = (V, i, a) => r + M.gam * tr(i, a).reduce((s, [p, j]) => s + p * V[j], 0);
    M.V0 = () => S.map((_, i) => T[i] != null ? T[i] : 0);
    M.best = (V, i) => { const q = range(4, a => M.q(V, i, a)); let b = 0; for (let a = 1; a < 4; a++) if (q[a] > q[b] + 1e-9) b = a; return [b, q[b], q]; };
    M.sweep = V => V.map((v, i) => T[i] != null ? T[i] : M.best(V, i)[1]);
    M.vi = (n = 200, eps = 1e-9) => { let V = M.V0(); const h = [V]; for (let k = 0; k < n; k++) { const U = M.sweep(V), d = Math.max(...U.map((u, i) => Math.abs(u - V[i]))); h.push(U); V = U; if (d < eps) break; } return h; };
    M.pi = V => S.map((_, i) => T[i] != null ? -1 : M.best(V, i)[0]);
    M.evalPi = pi => { const n = S.length, A = LA.I(n), b = S.map((_, i) => T[i] != null ? T[i] : r); S.forEach((_, i) => { if (T[i] == null) tr(i, pi[i]).forEach(([p, j]) => { A[i][j] -= M.gam * p; }); }); return LA.solve(A, b); };
    return M;
  };
  L.gridDraw = (g, M, V, pi, o = {}) => { const x0 = o.x || 0, y0 = o.y || 0, u = o.u || 1, hi = Math.max(1e-6, ...V.map(Math.abs)); for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) { const i = M.idx[M.key(x, y)], X = x0 + x * u, Y = y0 + y * u; if (i == null) { g.rect(X, Y, u, u, { fill: 'gray', c: 'line', w: 1, r: 0 }); continue; } const v = V[i], t = M.T[i] != null, k = Math.min(1, Math.abs(v) / hi); g.rect(X, Y, u, u, { fill: 'panel', c: 'line', w: 1.2, r: 0 }); if (o.heat !== false) g.rect(X, Y, u, u, { fill: v >= 0 ? 'green' : 'red', fa: .62 * k, c: null, r: 0 }); if (t) g.rect(X + .05 * u, Y + .05 * u, .9 * u, .9 * u, { c: v >= 0 ? 'green' : 'red', w: 3, r: 4 }); if (o.val !== false) g.text(X + u / 2, Y + u / 2, L.n(v, o.d == null ? 2 : o.d), { bold: 1, fs: o.fs || 14, bg: false, dy: pi && !t ? 11 : 0 }); if (pi && !t && pi[i] >= 0) g.text(X + u / 2, Y + u / 2, L.AN[pi[i]], { bold: 1, fs: o.afs || 19, bg: false, dy: o.val === false ? 0 : -10, c: 'purple' }); if (o.hl === i) g.rect(X, Y, u, u, { c: 'orange', w: 4, r: 0 }); } };
  /* 第 12–14 章共用的仓库：5 列 4 行，充电桩 (5,1) +10，台阶 (3,2) −10；正文里格子写成（列，行），从 1 数起 */
  L.whMk = o => L.mdp(Object.assign({ W: 5, H: 4, walls: [[1, 2], [2, 2], [3, 2]], term: { '4,0': 10, '2,1': -10 }, r: -.5, gam: .9, slip: .1 }, o)); L.WH = { x: .45, y: 1.5, u: 1.4 };
  L.whBoard = (g, m, V, pi, o = {}) => { const x = o.x == null ? L.WH.x : o.x, y = o.y == null ? L.WH.y : o.y, u = o.u || L.WH.u; L.gridDraw(g, m, V, pi, Object.assign({ x, y, u }, o)); if (o.lab !== false) [[4, 0, '充电桩', 10], [2, 1, '台阶', -10]].forEach(([a, b, n, v]) => { if (o.val === false) g.text(x + (a + .5) * u, y + (b + .5) * u, L.n(v), { bold: 1, fs: 17, bg: false, dy: -8 }); g.text(x + (a + .5) * u, y + (b + .5) * u, n, { fs: g.narrow ? 11 : 12, bg: false, dy: o.val === false ? 12 : g.narrow ? 12 : 17 }); }); if (o.ax !== false) { range(5, i => g.text(x + (i + .5) * u, y, String(i + 1), { fs: 12, c: 'mut', dy: 11 })); range(4, i => g.text(x, y + (i + .5) * u, String(i + 1), { fs: 12, c: 'mut', dx: -11 })); } return (i, dx = 0, dy = 0) => [x + (m.S[i][0] + .5 + dx) * u, y + (m.S[i][1] + .5 + dy) * u]; };
  /* 小机器人图标：(x,y) 为底部中心，u 为大小 */
  L.bot = (g, x, y, u = 1, o = {}) => { const c = o.c || 'purple'; g.rect(x - .3 * u, y + .1 * u, .6 * u, .42 * u, { fill: c, c: null, r: 6, a: o.a }); g.rect(x - .2 * u, y + .54 * u, .4 * u, .26 * u, { fill: 'panel', c, w: 2.5, r: 5, a: o.a }); g.circle(x - .08 * u, y + .67 * u, .035 * u, { fill: c, c: null, a: o.a }); g.circle(x + .08 * u, y + .67 * u, .035 * u, { fill: c, c: null, a: o.a }); g.circle(x - .17 * u, y + .07 * u, .07 * u, { fill: 'ink', c: null, a: o.a }); g.circle(x + .17 * u, y + .07 * u, .07 * u, { fill: 'ink', c: null, a: o.a }); if (o.label) g.text(x, y + .8 * u, o.label, { bold: 1, c, dy: -12, fs: 13 }); };
  return L;
})();
