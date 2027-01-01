/* IN2106 第 1 章：认识实践课——工作量、课题、匹配算法、组队 */
(function () {
  const { seg, clamp, fmt, range, rng, dot } = LA, PI = Math.PI;
  /* 学生提出的延迟接受算法（Gale–Shapley）。P[i] 学生志愿，R[c] 课程对学生的排序，cap 名额 */
  function gs(P, R, cap) {
    const ptr = P.map(() => 0), held = cap.map(() => []), log = [], free = range(P.length);
    while (free.length) {
      const i = free.shift(); if (ptr[i] >= P[i].length) { log.push({ i, end: 1, held: held.map(h => h.slice()), ptr: ptr.slice() }); continue; }
      const c = P[i][ptr[i]]; let out = null; held[c].push(i);
      if (held[c].length > cap[c]) { held[c].sort((a, b) => R[c].indexOf(a) - R[c].indexOf(b)); out = held[c].pop(); ptr[out]++; free.unshift(out); }
      log.push({ i, c, out, held: held.map(h => h.slice()), ptr: ptr.slice() });
    }
    return { held, log };
  }
  const NM = ['你', '小安', '小柯', '小贝', '小丹'], CN = ['课 A', '课 B', '课 C'], CAP = [2, 1, 2], RK = [[1, 0, 4, 2, 3], [3, 0, 2, 1, 4], [3, 0, 4, 2, 1]], OTH = [[0, 1, 2], [1, 2, 0], [1, 0, 2], [0, 2, 1]];
  /* 蒙特卡洛：36 个学生抢 6 门课 × 5 个名额，你的真实偏好是 0>1>…>5 */
  const memo = {}, STR = { real: [0, 1, 2, 3, 4, 5], hot: [1, 2, 3, 4, 5, 0], one: [0] };
  function sim(pop) {
    if (memo[pop]) return memo[pop]; const W = 300, nS = 36, nC = 6, cap = Array(nC).fill(5), pw = [pop, 1.5, 1.2, 1, 1, 1], out = {}; Object.keys(STR).forEach(k => { out[k] = { cnt: [0, 0, 0, 0], better: 0, worse: 0 }; });
    for (let w = 0; w < W; w++) {
      const r = rng(1000 + w), P = range(nS, () => pw.map((p, c) => [Math.pow(r(), 1 / p), c]).sort((a, b) => b[0] - a[0]).map(x => x[1])), Rr = range(nC, () => r.shuffle(range(nS)));
      const rank = p => { const Q = P.slice(); Q[0] = p; const h = gs(Q, Rr, cap).held.findIndex(x => x.includes(0)); return h < 0 ? 9 : h; }, base = rank(STR.real);
      Object.keys(STR).forEach(k => { const u = k === 'real' ? base : rank(STR[k]), o = out[k]; o.cnt[u > 5 ? 3 : Math.min(u, 2)]++; if (u < base) o.better++; if (u > base) o.worse++; });
    }
    Object.values(out).forEach(o => { o.p = o.cnt.map(x => x / W); }); return (memo[pop] = out);
  }
  const PH = [['定义', 'definition', '需求清单、验收标准'], ['设计', 'design', '模块图、接口约定'], ['开发', 'development', '选型、原型、分支'], ['实现', 'implementation', '能跑的代码'], ['测试', 'testing', '测试记录、缺陷清单']];
  const TOP = {
    body: ['机器人本体与控制', 'blue', ['Robot Modelling and Identification', 'Cybathlon Challenge: Mechanism Design & Control', 'Dodo Alive! – Mechanism Design & Control', 'Assistive Wearable Robotics（两门）', 'Building a BBQ Robot'], '第 5、7、8 章'],
    see: ['视觉与导航', 'green', ['Vision-based Navigation', 'Praktikum on 3D Computer Vision', 'Deep Learning for 3D Perception', 'Shape Quest: Learning to Explore the 3D World'], '第 4、6、7 章'],
    learn: ['机器人学习', 'purple', ['Robot Learning from Demonstration for Household Tasks', 'Safe Reinforcement Learning for Modular Robots', 'Simulation-Based Machine Learning in Robotics', 'Teaching Robots a Spatial Language Understanding'], '第 4、7、8 章'],
    car: ['自动驾驶与安全', 'red', ['Building an Autonomous Truck', 'Motion planning for autonomous vehicles', 'Foundation Models … for Autonomous Driving', 'Scenario-Based Testing of Cyber-Physical Vehicles'], '第 6、8 章'],
    small: ['从零造一台', 'orange', ['Micromouse: Designing an Educational Racing-Robot from Scratch', 'Intelligent Machine Design Laboratory'], '第 2、7、9 章'],
    other: ['非机器人方向', 'gray', ['IoT (Internet of Things)', 'Systems Programming', 'Implementation of Database Systems', 'GPU-Pro (Computer Games Laboratory)'], '第 2、3、4、9 章']
  };
  const ASK = ['目标：最后要演示什么？', '评分：代码、报告、演示各占多少？', '硬件：几台机器人，怎么预约？', '安全：谁批准上真机？', '代码：仓库放哪，能不能公开？', '例会：多久一次，带什么来？', '文档：语言、格式、截止日期？', '求助：卡住两天以后找谁？'];

  RCI.chapter(1, {
    title: '认识实践课：选题与匹配', en: 'What It Is, Topics and Matching',
    intro: { need: '不需要任何基础。会四则运算就够；算法部分每一步都会演示。', goals: ['说出这门课怎么考核、总工作量多少，并换算成每周几小时', '用加权打分比较几个课题，说出自己为什么选它', '手算一次 Gale–Shapley 匹配，解释志愿表该怎么填、为什么', '算出 n 人小组有多少条沟通线，说出人多的代价', '列出开工第一周必须问清的问题'] },
    steps: [
      {
        sec: 'A 这门课', title: '这门课怎么算成绩',
        g: { q: '这门课没有笔试，要做出一个系统。除此之外，每个人还得交多少书面材料？', o: ['1–2 页的使用说明', '10–20 页的项目作业', '不用写字，现场演示就行'], a: 1, why: '官方写的考核方式是 project work（项目作业），每人 10–20 页，差不多一篇小论文。过程和结果都要写下来，只交一台会动的机器人是不够的。' },
        why: ['前面几门课练的主要是解题，实践课练的是另一套本事。', '在有老师兜底的环境里，把一个项目从头到尾走一遍。', '日常：看菜谱和真的做一桌菜是两回事｜工业现场：入职后的第一个任务，多半就是接手别人的半个系统'],
        q: '实践课到底在练什么？',
        body: '考核方式是<b>项目作业</b>（project work）。官方描述给出六个阶段：定义（definition）、设计（design）、开发（development）、实现（implementation）、测试（testing）、文档（documentation）。小组最多 5 人，也可以只负责其中几个阶段。<br>画面里的小圆点就是项目。它绕圈走，每走完一圈多一层功能；<b>文档在圆心</b>，因为每个阶段都要往里写。点选一个阶段，看它要交出什么。',
        bodyS: '普通课像学游泳理论，实践课是把你放进有救生员的泳池。<br>画面里的小圆点绕着五站一圈圈走，像餐厅试新菜：想清楚做什么、定配方、备料、下锅、试吃，然后回去改配方再来一圈。<b>中间那本册子</b>一直开着，每到一站就记一笔。最后交上去的，是菜，也是这本册子。',
        one: '实践课 = 一个项目走完六个阶段，并留下书面记录。', next: '这么多事，要花多少时间？',
        mis: '最后两周一起补文档——那时已经没人记得第 3 周为什么换了传感器。文档要跟着阶段走。',
        note: '六个阶段来自官方描述。各阶段占多少时间、按什么权重评分，以你的课题组为准。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'p', label: '看哪一站', opts: PH.map((p, i) => [i, p[0]]), val: 0 }],
        draw(g, s, t) {
          const cx = 5, cy = 4.1, R = 2.75, A = i => PI / 2 - i * 2 * PI / 5, u = t / 5, lap = Math.floor(u), a = PI / 2 - (u % 1) * 2 * PI;
          g.circle(cx, cy, R, { c: 'line', w: 10 }); g.arc(cx, cy, R, PI / 2, a, { c: 'orange', w: 6 }); g.dot(cx + R * Math.cos(a), cy + R * Math.sin(a), { r: 11, c: 'orange', ring: 'white' });
          PH.forEach((p, i) => { const x = cx + R * Math.cos(A(i)), y = cy + R * Math.sin(A(i)), on = s.p === i && !s.locked; g.line(cx + 1.2 * Math.cos(A(i)), cy + 1.2 * Math.sin(A(i)), x, y, { c: 'line', dash: true, w: 1.5 }); g.box(x, y, 1.75, .92, p[0], { sub: p[1], c: on ? 'orange' : 'line', w: on ? 3 : 1.5, fs: 16 }); });
          g.circle(cx, cy, 1.18, { fill: 'panel', c: 'teal', w: 3 }); g.text(cx, cy, s.locked ? '?' : '文档', { bold: 1, fs: 18, c: 'teal', dy: s.locked ? 0 : -12, bg: false }); if (!s.locked) g.text(cx, cy, 'documentation', { fs: 12, c: 'mut', dy: 10, bg: false });
          if (!s.locked) g.text(5, .42, `「${PH[s.p][0]}」这一站要交出：${PH[s.p][2]}`, { bold: 1, fs: 16, c: 'orange' });
          range(Math.min(4, lap)).forEach(i => g.rect(8.6, 1 + i * .45, 1.1, .36, { fill: 'green', fa: .3 + .15 * i, c: 'green', w: 1.5 })); if (lap) g.text(9.15, 1 + Math.min(4, lap) * .45, '功能层', { fs: 13, c: 'green', dy: -12, bold: 1 });
        }
      },
      {
        sec: 'B 工作量', title: '10 学分 = 300 小时',
        why: ['上一步：六个阶段都得有人花时间。', '把学分换成小时，才知道每周该留出几天。', '日常：报名马拉松前先算每周要跑几次｜工业现场：报价单上的"人天"就是这样一格一格数出来的'],
        q: '10 个学分到底要花多少时间？',
        body: '学分按工作量计：1 学分约 30 小时，所以 \\(10\\times30=300\\) 小时。官方描述把它拆成<b>面授 90 小时</b>和<b>自主 210 小时</b>。6 SWS 的意思是讲课期每周 6 学时，\\(6\\times15=90\\)，正好对上。<br>每个小格是 1 小时。拖动周数，看每周该占多少格。每周小时数 \\(=300/\\text{周数}\\)。',
        bodyS: '把整个学期想成一板 300 格的巧克力，<b>每格 1 小时</b>。橙色的 90 格是和老师、组员一起吃的，蓝色的 210 格得自己啃。<br>拖一拖周数：分成 15 周，每周 20 格，等于每周拿出两天半。想少留几天，巧克力不会变小，只会剩到最后。',
        one: '300 小时 ÷ 15 周 = 每周 20 小时。', next: '如果前几周没怎么动，后面会怎样？',
        ex: { q: '一组 4 人，项目实际只有 14 周可用。全组总工时是多少？每人每周要多少小时？', s: ['每人 300 小时，4 人共 \\(4\\times300=1200\\) 小时', '每人每周 \\(300/14\\approx21.4\\) 小时', '其中自主部分每周 \\(210/14=15\\) 小时'], a: '全组 1200 小时；每人每周约 21.4 小时' },
        note: '"1 学分约 30 小时"是换算惯例，与官方写的 300 小时一致。讲课期长度每学期略有不同，15 周只是方便计算。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'n', label: '实际周数', min: 8, max: 26, step: 1, val: 15, unit: ' 周' }],
        draw(g, s, t) {
          const cols = 25, W = 9.2, d = W / cols, k = seg(t, 0, 2.2) * 300, per = 300 / s.n, wk = Math.floor(t * 1.2) % s.n;
          range(300).forEach(i => { const x = .4 + (i % cols) * d, y = 6.9 - Math.floor(i / cols) * d, con = (i % 10) < 3, now = i >= wk * per && i < (wk + 1) * per; if (i < k) g.rect(x + .02, y + .02, d - .04, d - .04, { fill: con ? 'orange' : 'blue', fa: now && t > 2.4 ? 1 : .42, c: null, r: 2 }); });
          g.text(.4, 7.65, '300 小时', { align: 'left', bold: 1, fs: 18 }); g.rect(5.2, 7.5, .28, .28, { fill: 'orange', c: null }); g.text(5.6, 7.64, '面授 90', { align: 'left', c: 'orange', bold: 1 }); g.rect(7.2, 7.5, .28, .28, { fill: 'blue', c: null }); g.text(7.6, 7.64, '自主 210', { align: 'left', c: 'blue', bold: 1 });
          const y0 = .75, h = 1.45, bw = 9.2 / s.n; g.line(.4, y0, 9.6, y0, { c: 'mut', w: 1.5 }); range(s.n).forEach(i => { const x = .4 + i * bw, c1 = 90 / s.n / 40 * h, c2 = 210 / s.n / 40 * h; g.rect(x + bw * .12, y0, bw * .76, c1, { fill: 'orange', c: null, r: 1, fa: i === wk ? 1 : .5 }); g.rect(x + bw * .12, y0 + c1, bw * .76, c2, { fill: 'blue', c: null, r: 1, fa: i === wk ? 1 : .5 }); });
          g.text(.4, y0, '第 1 周', { align: 'left', dy: 14, c: 'mut', fs: 12 }); g.text(9.6, y0, `第 ${s.n} 周`, { align: 'right', dy: 14, c: 'mut', fs: 12 }); g.text(5, y0 + 1.15, `每周 ${fmt(per, 1)} 小时`, { bold: 1, fs: 20, c: 'orange' });
        },
        info: s => `每周 <b>${fmt(300 / s.n, 1)}</b> 小时 = 面授 ${fmt(90 / s.n, 1)} + 自主 ${fmt(210 / s.n, 1)}，约合每周 ${fmt(300 / s.n / 8, 1)} 个工作日`
      },
      {
        sec: 'B 工作量', title: '晚开工几周，后面会怎样',
        g: { q: '自主工作共 210 小时，学期 15 周。拖到第 10 周末才认真开工，之后每周要做多少小时？', o: ['21 小时，是原来的 1.5 倍', '28 小时，是原来的 2 倍', '42 小时，是原来的 3 倍'], a: 2, why: '原来平均每周 \\(210/15=14\\) 小时；现在只剩 5 周，\\(210/5=42\\) 小时，相当于一份全职工作，这还没算面授和别的课。剩余周数在分母上，越往后涨得越陡。' },
        q: '前几周没怎么动，后面会怎样？',
        body: '第 \\(s\\) 周末才开工，剩下 \\(15-s\\) 周，每周要做 \\[h(s)=\\frac{210}{15-s}\\ \\text{小时}\\]画面里蓝色矩形的<b>面积永远是 210</b>：起点往右推，宽度变窄，高度只能往上长。曲线在前半段几乎是平的，过了第 9 周突然变陡，所以"感觉还来得及"的时间很长，来不及的时候很突然。',
        bodyS: '一块固定体积的面团，两边往里一挤，中间就鼓起来。<br>拖动蓝点把开工日往后推：面团的<b>面积没变</b>，只是变窄变高。虚线是一周 40 小时的全职工作量。面团顶到虚线的那一刻，你已经别的课都不用上了。',
        one: '工作量不变，时间窗越窄，每周越高，而且涨得越来越快。', next: '知道要花多少力气了。这力气该花在哪类题目上？',
        drag: '拖动蓝点：哪一周开工',
        scene: '2d', view: { x: [-1.2, 16], y: [-9, 78], free: true },
        init(s) { s.p = [4, 0]; },
        draw(g, s, t) {
          const f = x => 210 / (15 - x), a = clamp(s.p[0], 0, 12.2), h = f(a); g.axes({ at: [0, 0], xt: [0, 3, 6, 9, 12, 15], yt: [14, 20, 40, 60], xl: '', yl: '每周小时数' }); g.text(8, -6.5, '学期周次', { c: 'mut', fs: 13 });
          g.line(0, 40, 15.6, 40, { c: 'red', dash: true, w: 1.8 }); g.text(.3, 40, '全职 40 小时 / 周', { c: 'red', fs: 13, align: 'left', dy: -12, bold: 1 });
          if (!s.locked) { g.rect(a, 0, 15 - a, h, { fill: h > 40 ? 'red' : 'blue', fa: .22, c: h > 40 ? 'red' : 'blue', w: 2.5, r: 2 }); g.plot(f, 0, 12.2, { c: 'orange', w: 3 }); g.dot(a, h, { r: 6, c: 'orange' }); g.text((a + 15) / 2, h / 2, `面积\n${fmt(15 - a, 1)} 周 × ${fmt(h, 1)} = 210`, { bold: 1, fs: 14, bg: false }); g.text(a, h, `${fmt(h, 1)} 小时/周`, { bold: 1, c: 'orange', dy: -14, dx: -10, align: a < 2 ? 'left' : 'right' }); }
          g.handle('p', s.p, { lockY: true, min: [0, 0], max: [12, 0], label: '' });
        },
        info: s => `第 ${fmt(s.p[0], 1)} 周末开工 → 每周 <b>${fmt(210 / (15 - clamp(s.p[0], 0, 12.2)), 1)}</b> 小时自主工作`
      },
      {
        sec: 'C 选课题', title: '同一个编号下，题目五花八门',
        why: ['上一步：20 小时一周，花在不喜欢的题上会很难熬。', '先看清有哪些类型，再决定往哪边看。', '日常：同一张电影票，十几个厅放不同的片子｜工业现场：同叫"机器人工程师"，有人写驱动，有人训网络，有人画图纸'],
        q: 'IN2106 到底是哪一门课？',
        body: 'IN2106 是一个<b>模块编号</b>，底下挂着几十门实践课，由不同课题组开设。官方描述说得很直接：内容随课题组变化，可来自数据库、编译器、网络、图形学、<b>机器人</b>、图像处理等方向。<br>画面是 2026/27 冬季学期公开列表里的真实题目，按方向分了组。点一个方向，看具体题目，以及本课程哪几章最先用得上。',
        bodyS: '一个大食堂，门口牌子写着 IN2106，进去是几十个窗口：有烤肉机器人，有找路的小老鼠车，也有完全不做机器人的数据库窗口。<br>点一点画面里的窗口，<b>先看菜名</b>。喜欢动手拧螺丝的往一边走，喜欢训网络的往另一边走。每个窗口收的人都不多，所以下一步要学会怎么挑。',
        one: 'IN2106 是编号，不是一门固定内容的课。', next: '看上好几个，怎么比？',
        mis: '所有 IN2106 都是机器人课——名单里大半不是。看题目和课题组的说明，别只看编号。',
        note: '题目每学期都变，以当学期 TUMonline 和学院页面为准。分组和"先看哪几章"是本课程的归类，不是官方分类。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'c', label: '方向', opts: Object.keys(TOP).map(k => [k, TOP[k][0]]), val: 'body' }],
        draw(g, s, t) {
          const K = Object.keys(TOP), nw = g.narrow, cx = nw ? .85 : 1.55, bx = nw ? 3.1 : 4.15, bw = nw ? 2.6 : 1.85, px = nw ? 4.7 : 5.5, tx = nw ? .2 : .25; g.node(cx, 4.2, 'IN2106', { r: nw ? 28 : 44, c: 'orange', w: 3, fs: nw ? 13 : 16 }); /* 小屏：左边收窄，右边的课题框放宽 */
          K.forEach((k, i) => { const y = 7.3 - i * 1.24, on = k === s.c, [n, c] = TOP[k]; g.edge(cx, 4.2, bx - bw / 2 + .02, y, { r1: nw ? 30 : 46, r2: 2, c: on ? c : 'line', w: on ? 4 : 2, arrow: false }); g.box(bx, y, bw, .72, n, { c: on ? c : 'line', w: on ? 3 : 1.5, fs: 13, tc: on ? c : 'mut' }); });
          const [n, c, L, ch] = TOP[s.c], k = seg(t % 1e9, 0, .5); g.rect(px, .75, 9.9 - px, 6.9, { fill: 'panel', c, w: 2.5, r: 14 }); g.text(px + tx, 7.2, n, { align: 'left', bold: 1, c, fs: 17, bg: false });
          const wrap = q => { const w = q.split(' '), o = ['']; w.forEach(x => { if ((o[o.length - 1] + ' ' + x).length > (nw ? 27 : 31)) o.push(x); else o[o.length - 1] = (o[o.length - 1] + ' ' + x).trim(); }); return o; };
          let y = 6.55; L.forEach((q, i) => { const W = wrap(q); g.dot(px + (nw ? .25 : .35), y, { r: 4, c, a: k }); g.text(px + (nw ? .46 : .58), y - (W.length - 1) * (nw ? .2 : .14), W.join('\n'), { align: 'left', fs: nw ? 13 : 13.5, bg: false, a: k, max: (nw ? 4.65 : 3.7) * g.ux }); y -= nw ? .18 + W.length * .43 : .42 + W.length * .34; });
          g.line(px + tx, 1.55, 9.65, 1.55, { c: 'line', w: 1 }); g.text(px + tx, 1.15, '本课程先看：' + ch, { align: 'left', bold: 1, fs: 14, c: 'orange', bg: false });
        }
      },
      {
        sec: 'C 选课题', title: '给课题打分：先定权重，再看分数',
        why: ['上一步：几十个题目，凭感觉挑容易被名字骗。', '把"我在乎什么"写成权重，比较就有了依据，也方便和组员讨论。', '日常：租房时给通勤、租金、采光各定个分量｜工业现场：选传感器、选供应商用的就是这张加权表'],
        q: '看上好几个，怎么比？',
        body: '给每条标准一个权重 \\(w_i\\)，给每个课题在这条标准上打 1–5 分 \\(x_i\\)，总分是加权平均：\\[S=\\frac{\\sum_i w_i x_i}{\\sum_i w_i}\\]<b>先定权重，再打分</b>，否则很容易为了让喜欢的那个赢去改权重。拖动权重，看第一名什么时候换人：换得很容易，说明几个课题对你差不多；怎么拖都是它，就可以放心了。',
        bodyS: '买鞋的时候，好看、舒服、便宜，每个人看重的不一样。<br>三双鞋的分数不变，拖动的是<b>你有多在乎每一条</b>。把"已有基础"拖小，第一名就换了。先问自己在乎什么、再去看鞋，就不会被橱窗灯光带着走。',
        one: '总分 = 权重 × 得分，再除以权重之和。', next: '想好了第一志愿，学校怎么决定谁能进？',
        ex: { q: '权重：兴趣 4、已有基础 3、硬件 2、时间合适 1。课题 X 得分 5、2、3、4；课题 Y 得分 3、5、4、3。哪个高？', s: ['权重和 \\(4+3+2+1=10\\)', '\\(S_X=(4\\cdot5+3\\cdot2+2\\cdot3+1\\cdot4)/10=36/10=3.6\\)', '\\(S_Y=(4\\cdot3+3\\cdot5+2\\cdot4+1\\cdot3)/10=38/10=3.8\\)'], a: 'Y 略高（3.8 对 3.6），差距很小，值得再去听一次说明会' },
        mis: '总分差 0.1 就算分出高下——你打的分本身就有半分左右的误差，这么小的差距等于打平。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'w0', label: '兴趣', min: 0, max: 5, step: 1, val: 4 }, { k: 'w1', label: '已有基础', min: 0, max: 5, step: 1, val: 3 }, { k: 'w2', label: '真机硬件多', min: 0, max: 5, step: 1, val: 2 }, { k: 'w3', label: '时间合适', min: 0, max: 5, step: 1, val: 1 }],
        draw(g, s, t) {
          const w = [s.w0, s.w1, s.w2, s.w3], W = LA.sum(w) || 1, T = [['课题 X', [5, 2, 3, 4]], ['课题 Y', [3, 5, 4, 3]], ['课题 Z', [2, 3, 5, 5]]], S = T.map(q => dot(w, q[1]) / W), best = Math.max(...S), C = ['orange', 'blue', 'teal', 'purple'];
          g.table(.3, 7.6, [['标准', '权重', 'X', 'Y', 'Z'], ...['兴趣', '已有基础', '真机硬件多', '时间合适'].map((n, i) => [n, w[i], ...T.map(q => q[1][i])])], { cw: [2.8, 1.5, 1.7, 1.7, 1.7], rh: .56, head: 1, fs: 15, tc: (i, j) => i && j === 1 ? C[i - 1] : 'ink' });
          T.forEach(([n, x], j) => { const y = 3.55 - j * 1.15; let u = 1.55; g.text(.3, y + .3, n, { align: 'left', bold: 1, fs: 15 }); x.forEach((v, i) => { const L = w[i] * v / W * 1.42 * seg(t, 0, .8); if (L > .001) g.rect(u, y, L, .62, { fill: C[i], fa: .75, c: null, r: 2 }); u += L; }); g.text(u, y + .3, fmt(S[j], 2) + (S[j] === best ? '  第一' : ''), { align: 'left', dx: 10, bold: 1, fs: 16, c: S[j] === best ? 'orange' : 'ink' }); });
          g.line(1.55, .95, 1.55, 4.4, { c: 'mut', w: 1.5 }); g.text(5, .45, '每段颜色 = 一条标准贡献了多少分', { c: 'mut', fs: 13 });
        }
      },
      {
        sec: 'D 匹配', title: '名额怎么分：先收下，随时换更好的',
        why: ['上一步：你排好了志愿，别人也排好了，热门课坐不下。', '学院用 Gale–Shapley 算法分配，结果是稳定匹配：没有哪个学生和哪门课会想私下换过去。', '日常：先占着座，等更合适的人来了再让｜工业现场：医院分配实习医生、任务分配给机器人，用的是同一类算法'],
        q: '热门课人人想要，学校怎么决定谁进？',
        body: '匹配系统的规则（学生提出版）：<br>① 每个还没着落的学生，向自己名单上<b>下一个</b>志愿提出申请。<br>② 课程先<b>暂收</b>；超过名额，就按自己的排序把最靠后的一个请出去。<br>③ 被请出去的人再申请下一志愿，直到没人需要再申请。<br>注意是"暂收"：先到先得在这里不成立，早填表没有好处。换一换你的第一志愿，看全过程。',
        bodyS: '像抢餐厅座位，但服务员有规矩：<b>先让你坐下，来了更合适的客人再请你起来</b>，你就去下一家。<br>看你自己（橙圈）：先在课 B 坐下了；小贝一来，课 B 更想要小贝，你就起身去课 A，那里正好有位。谁先进门不重要，全过程走完才算数。',
        one: '学生按志愿依次申请，课程只暂收，满了就换掉排最后的。', next: '既然热门课难进，要不要把它往后放，"保险"一点？',
        hard: '为什么一定会停：每次被拒，学生的指针就往后移一格，志愿表有限长，总次数不超过"人数 × 课程数"。<br>为什么稳定：假设学生 \\(i\\) 更想要课 \\(c\\) 却没进去。那么 \\(i\\) 一定早就申请过 \\(c\\)，并且被拒了；被拒说明 \\(c\\) 当时手里全是它更喜欢的人，而课程手里的人只会越换越好。所以 \\(c\\) 不会想换 \\(i\\)，没有人能私下成交。',
        ex: { q: '三名学生 1、2、3，三门课 A、B、C 各 1 个名额。志愿：1 和 2 都是 A>B>C，3 是 B>A>C。A 的排序 3>2>1，B 的排序 1>2>3。结果？', s: ['1 申请 A，暂收。2 申请 A，A 更喜欢 2，1 被换出', '1 申请 B，暂收。3 申请 B，B 更喜欢 1，3 被拒', '3 申请 A，A 更喜欢 3，2 被换出', '2 申请 B，B 更喜欢 1，2 被拒；2 申请 C，暂收'], a: '3→A，1→B，2→C' },
        note: '算法名称和"早填无优势"来自匹配系统的官方说明页。画面里的 5 个人、3 门课是编的；第一轮匹配之后若还有剩余名额，要直接联系课程负责人。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'my', label: '你的志愿', opts: [['012', 'A > B > C'], ['102', 'B > A > C'], ['201', 'C > A > B']], val: '102', on: (v, s) => { s.i = 0; s.ck = 0; } }, { type: 'button', label: '走一步', on: s => { s.man = 1; s.i = Math.min(s.i + 1, s.n); } }, { type: 'button', label: '从头来', on: s => { s.i = 0; s.man = 1; } }],
        init(s) { s.i = 0; s.ck = 0; s.n = 9; },
        draw(g, s, t, dt) {
          const P = [[...s.my].map(Number), ...OTH], { log } = gs(P, RK, CAP); s.n = log.length; if (!s.man && !s.locked) { s.ck += dt; if (s.ck > 1.15 && s.i < s.n) { s.ck = 0; s.i++; } }
          const cur = s.i ? log[s.i - 1] : null, held = cur ? cur.held : [[], [], []], ptr = cur ? cur.ptr : [0, 0, 0, 0, 0], ys = i => 6.95 - i * 1.3, yc = c => 6.3 - c * 2.25;
          g.text(1.7, 7.75, '学生和志愿', { bold: 1, c: 'mut' }); g.text(8.2, 7.75, '课程和名额', { bold: 1, c: 'mut' });
          held.forEach((h, c) => h.forEach(i => g.line(3.05, ys(i), 6.75, yc(c), { c: 'green', w: 3.5, a: .75 })));
          if (cur && !cur.end) { const x = cur.out; if (x != null) { g.line(3.05, ys(x), 6.75, yc(cur.c), { c: 'red', dash: true, w: 2.5 }); g.cross(4.9, (ys(x) + yc(cur.c)) / 2, { c: 'red', w: 3 }); } if (cur.out !== cur.i) g.arrow(3.05, ys(cur.i), 6.7, yc(cur.c), { c: 'orange', w: 4.5 }); }
          NM.forEach((n, i) => { g.node(.7, ys(i), n, { r: 24, c: i ? 'mut' : 'orange', w: i ? 2 : 3.5, fs: 14 }); P[i].forEach((c, k) => { const dead = k < ptr[i], on = held[c].includes(i); g.box(1.55 + k * .55, ys(i), .48, .5, 'ABC'[c], { fs: 14, c: on ? 'green' : dead ? 'red' : 'line', fill: on ? 'green' : 'panel', fa: on ? .25 : 1, a: dead ? .4 : 1, w: on ? 3 : 1.5 }); if (dead) g.line(1.4 + k * .55, ys(i) - .15, 1.7 + k * .55, ys(i) + .15, { c: 'red', w: 2 }); }); });
          CN.forEach((n, c) => { g.rect(6.8, yc(c) - .85, 2.95, 1.7, { fill: 'panel', c: 'blue', w: 2, r: 12 }); g.text(6.98, yc(c) + .52, `${n}　名额 ${CAP[c]}`, { align: 'left', bold: 1, c: 'blue', bg: false, fs: 15 }); range(CAP[c]).forEach(k => { const m = held[c][k]; g.node(7.35 + k * .85, yc(c) - .12, m == null ? '' : NM[m], { r: g.narrow ? 14 : 20, fs: 12, dash: m == null, c: m == null ? 'line' : 'green' }); }); g.text(g.narrow ? 6.9 : 6.98, yc(c) - (g.narrow ? .68 : .64), '更想要：' + RK[c].slice(0, 3).map(i => NM[i]).join('>'), { align: 'left', fs: 12, c: 'mut', bg: false, max: 2.75 * g.ux }); });
          g.text(5, .35, !cur ? '还没人申请' : `第 ${s.i} 步：${NM[cur.i]} 申请 ${CN[cur.c]}，${cur.out == null ? '有空位，暂收' : cur.out === cur.i ? '名额已满且排名靠后，被拒' : `挤掉了 ${NM[cur.out]}`}${s.i === s.n ? '（结束）' : ''}`, { bold: 1, fs: 16, c: cur && cur.out != null ? 'red' : 'orange' });
        }
      },
      {
        sec: 'D 匹配', title: '志愿顺序：热门课放哪儿',
        g: { q: '最想去的课很热门。为了"保险"，把它放到志愿表最后，会让你的结果更好吗？', o: ['会，先锁定容易进的，热门的当备胎', '不会，如实填写永远不吃亏', '看运气，有时更好有时更差'], a: 1, why: '申请第一志愿被拒，对后面的志愿没有任何影响：你照样能申请第二志愿，机会一点没少。提前放弃它，只会白白丢掉可能成功的那次。' },
        q: '把热门课往后放，会不会更保险？',
        body: '这里真的跑了 300 次匹配：36 个学生抢 6 门课，每门 5 个名额，其他人的志愿和课程的排序每次随机。同一批对手下，比较三种填法。<br>"热门放最后"一次都没有让你更好，却有几十次更差。"只填一个"最危险：没进就<b>什么都没有</b>。学生提出版的 Gale–Shapley 有个已证明的性质：如实填写是占优策略。',
        bodyS: '挨家敲门问"还收人吗"，第一家说不收，对第二家<b>没有任何影响</b>，第二家不知道你先去过别处，也不会因此少给你机会。所以按真心顺序敲就行。<br>画面里三组柱子是三种敲门法，每种都试了 300 个学期。红色那条是"一家都没进"，看看只敲一家门的人有多惨。<br>滑块管的是你最想去的那门课有多抢手：1 表示和普通课差不多，数越大，别的同学越爱把它排在前面。',
        one: '按真实偏好填，并且多填几个。', next: '名额到手，接下来是组队。人越多越好吗？',
        mis: '第二志愿会因为"你没把它放第一"而嫌弃你——课程能看到谁选了它，但看不到你排第几。',
        note: '其他学生的偏好和课程排序是随机生成的，真实情况里数字会不同；"如实填写不吃亏"这个结论与随机数无关。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'pop', label: '那门课有多热门', min: 1, max: 6, step: 1, val: 4 }],
        draw(g, s, t) {
          const D = sim(s.pop), G = [['real', '如实填写'], ['hot', '热门放最后'], ['one', '只填最想去的']], C = ['green', 'blue', 'gray', 'red'], L = ['进了真正的第 1 志愿', '进了第 2 志愿', '进了第 3 志愿或更后', '一门都没进'], k = s.locked ? 0 : seg(t, .2, 1.6);
          L.forEach((n, i) => { const x = .5 + (i % 2) * 4.9, y = 7.55 - Math.floor(i / 2) * .48; g.rect(x, y - .14, .3, .28, { fill: C[i], c: null }); g.text(x + .45, y, n, { align: 'left', fs: 14 }); });
          G.forEach(([key, n], j) => { const p = D[key].p, y = 5 - j * 1.75; let x = .5; g.text(.5, y + .98, n, { align: 'left', bold: 1, fs: 16 }); g.rect(.5, y, 9, .72, { fill: 'line', fa: .3, c: 'line', w: 1 }); p.forEach((v, i) => { const w = 9 * v * k; if (w > .002) { g.rect(x, y, w, .72, { fill: C[i], fa: .8, c: null, r: 1 }); if (v > .055 && k > .9) g.text(x + w / 2, y + .36, fmt(v * 100, 0) + '%', { c: 'white', bold: 1, bg: false, fs: 14 }); } x += w; }); if (k > .9) g.text(9.5, y + .98, key === 'real' ? '基准' : `比如实：更好 ${D[key].better} 次，更差 ${D[key].worse} 次`, { align: 'right', bold: 1, fs: 14, c: key === 'real' ? 'mut' : 'red' }); });
          g.text(5, .5, s.locked ? '猜完再看 300 次匹配的结果' : '同样的 300 批对手，只改你的填法', { c: 'mut', fs: 13 });
        }
      },
      {
        sec: 'E 组队', title: '组里多两个人，会怎样',
        g: { q: '小组从 3 人加到 5 人，两两之间的沟通线变成原来的几倍？', o: ['5/3 倍，约 1.7', '2 倍', '3.3 倍'], a: 2, why: '3 人有 3 条线，5 人有 10 条线。人数是线性增加，两两组合是按平方增加。' },
        why: ['上一步拿到名额，官方规定一组最多 5 人。', '算清沟通成本，才知道为什么要分工、要写接口文档。', '日常：两个人约饭一句话，十个人约饭要建群投票｜工业现场：大项目拆成小团队，靠接口文件对接，就是为了砍掉这些线'],
        q: '人越多越好吗？',
        body: '\\(n\\) 个人两两沟通，线的条数是 \\[L=\\frac{n(n-1)}{2}\\]每条线都要花时间对齐："你那边角度是弧度还是度？"<br>切到<b>有接口约定</b>：每个人只对着中间那份写好的接口文档说话，线数降到 \\(n\\)。这份文档写清话题名、消息类型、单位、坐标系、频率，第 5、6 章会逐个讲。',
        bodyS: '五个人一起做饭，如果谁切多粗都要挨个问，一共要问 <b>10 对</b>人。<br>把菜谱贴在墙上，大家只看菜谱，5 个人只需要 5 条线。拖动人数，看线怎么变成一团毛线；再切到"有接口约定"，毛线马上理顺了。',
        one: 'n 个人有 n(n−1)/2 条沟通线；写好接口能降到 n 条。', next: '人齐了，第一周先做什么？',
        ex: { q: '5 人小组，如果每条沟通线每周花 30 分钟对齐，全组每周花多少人时？（一条线占两个人）', s: ['\\(L=5\\times4/2=10\\) 条', '每条线 0.5 小时，占 2 个人：\\(10\\times0.5\\times2=10\\) 人时'], a: '每周 10 人时，约等于半个组员的工作量（每人每周约 20 小时）' },
        scene: '2d', view: { x: [-5, 5], y: [-4, 4] },
        knobs: [{ k: 'n', label: '人数', min: 2, max: 8, step: 1, val: 5 }, { type: 'chips', k: 'm', label: '怎么对齐', opts: [['p2p', '两两商量'], ['hub', '有接口约定']], val: 'p2p' }],
        draw(g, s, t) {
          const n = s.n, P = range(n, i => [2.7 * Math.cos(PI / 2 - i * 2 * PI / n), 2.7 * Math.sin(PI / 2 - i * 2 * PI / n) - .1]), hub = s.m === 'hub', RL = ['感知', '规划', '控制', '硬件', '测试', '仿真', '文档', '界面'], E = [];
          range(n).forEach(i => range(i).forEach(j => E.push([i, j]))); if (!s.locked) { if (hub) P.forEach((p, i) => g.line(0, -.1, p[0], p[1], { c: 'green', w: 3.5 })); else E.forEach(([i, j], q) => { if (t * 14 < q) return; g.line(...P[i], ...P[j], { c: 'red', w: 2.2, a: .7 }); }); const u = (t * .8) % 1; if (hub) P.forEach(p => g.dot(p[0] * u, -.1 + (p[1] + .1) * u, { r: 4, c: 'green' })); }
          if (hub) g.box(0, -.1, 1.9, 1, '接口文档', { c: 'green', w: 3, fs: 15, sub: '名字 / 单位 / 频率' });
          P.forEach((p, i) => g.node(p[0], p[1], RL[i], { r: 27, c: i < 5 ? 'blue' : 'gray', w: 2.5, fs: 14 }));
          g.text(0, 3.62, s.locked ? '每个圆是一名组员' : hub ? `${n} 条线` : `${n * (n - 1) / 2} 条线`, { bold: 1, fs: 24, c: hub ? 'green' : 'red' }); if (n > 5) g.text(0, -3.65, '灰色：超过官方规定的 5 人上限，仅作对比', { c: 'mut', fs: 13 });
        },
        info: s => `两两商量：\\(${s.n}\\times${s.n - 1}/2=${s.n * (s.n - 1) / 2}\\) 条；有接口约定：${s.n} 条`
      },
      {
        sec: 'E 组队', title: '第一周：把八个问题问清楚',
        q: '人齐了，第一周先做什么？',
        body: '第一周不急着写代码，先把<b>边界</b>问清楚。画面里八个问题，每个都对应一种常见的返工：没问清评分，会把力气花在不算分的地方；没问清谁批准上真机，会在演示前一周才发现要先做安全培训。<br>点一下格子表示"已问清并写进文档"。每个问题标了<b>拖到什么时候才知道，就要赔进去多少</b>的大致感觉，先问贵的。',
        bodyS: '搬家前先看清新房子：门多宽、有没有电梯、几点能搬。沙发抬到楼下才发现进不去，那就晚了。<br>画面里八张卡片就是八扇门，<b>点一下</b>等于量过尺寸。底部的条越长，代表还没量的门越多，后面撞上的机会越大。',
        one: '先问清目标、评分、硬件、安全，再写第一行代码。', next: '边界清楚了。下一章：把目标变成一张排得开的计划表。',
        note: '每个问题的"代价"是按经验粗略给的相对分值，只用来排先后，不是统计数据。具体答案以你的课题组为准。',
        drag: '点画面里的卡片，表示已经问清',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { s.d = Array(8).fill(false); },
        tap(g, s, [x, y]) { ASK.forEach((_, i) => { const cx = i % 2 ? 7.55 : 2.45, cy = 7 - Math.floor(i / 2) * 1.5; if (Math.abs(x - cx) < 2.35 && Math.abs(y - cy) < .62) s.d[i] = !s.d[i]; }); },
        draw(g, s, t) {
          const W = [5, 5, 4, 4, 2, 2, 3, 2]; ASK.forEach((q, i) => { const cx = i % 2 ? 7.55 : 2.45, cy = 7 - Math.floor(i / 2) * 1.5, on = s.d[i], [a, b] = q.split('：'); g.rect(cx - 2.35, cy - .62, 4.7, 1.24, { fill: on ? 'green' : 'panel', fa: on ? .16 : 1, c: on ? 'green' : 'line', w: on ? 2.5 : 1.5, r: 12 }); g.circle(cx - 1.9, cy, .24, { c: on ? 'green' : 'mut', w: 2.5, fill: on ? 'green' : null }); if (on) g.path([[cx - 2.02, cy], [cx - 1.93, cy - .1], [cx - 1.77, cy + .1]], { c: 'white', w: 3 }); g.text(cx - 1.5, cy, a, { align: 'left', bold: 1, fs: 15, dy: -11, bg: false, c: on ? 'green' : 'ink' }); g.text(cx - 1.5, cy, b, { align: 'left', fs: 13, dy: 12, bg: false, c: 'mut', max: 2.9 * g.ux }); range(W[i]).forEach(k => g.dot(cx + 2.15 - k * .17, cy + .42, { r: 4, c: on ? 'line' : 'red' })); });
          const left = W.reduce((q, w, i) => q + (s.d[i] ? 0 : w), 0), all = LA.sum(W); g.text(.1, .82, '还没问清的风险', { align: 'left', bold: 1, fs: 14 }); g.rect(2.6, .62, 7.2, .42, { fill: 'line', fa: .4, c: 'line', w: 1 }); if (left) g.rect(2.6, .62, 7.2 * left / all, .42, { fill: left > 13 ? 'red' : 'orange', c: null }); g.text(5, .2, left ? '红点越多的，越要先问' : '全部问清，可以开工', { fs: 13, c: left ? 'mut' : 'green', bold: !left });
        },
        info: s => `已问清 <b>${s.d.filter(Boolean).length}</b> / 8`
      }
    ],
    quiz: [
      { q: '根据官方模块描述，下面哪句是对的？', o: ['小组人数不限，由学生自己决定', '每人交 10–20 页项目作业', '所有 IN2106 课题内容都相同', '期末另有 90 分钟的闭卷笔试'], a: 1, e: '考核是 project work，每人 10–20 页；小组最多 5 人；内容随课题组变化。' },
      { q: '一门 5 学分的课，讲课期 15 周。平均每周大约要花多少小时？', o: ['5 小时', '7.5 小时', '10 小时', '15 小时'], a: 2, e: '\\(5\\times30=150\\) 小时，\\(150/15=10\\) 小时。学分不等于每周小时数。' },
      { q: '在匹配系统里，课 A 名额已满，又来了一名它更喜欢的学生。会发生什么？', o: ['按先到先得，拒掉新来的', '临时加一个名额，都收下', '收下新人，换掉排最后的', '清空重来，重新抽签决定'], a: 2, e: '课程手里的人都只是"暂收"。来了更喜欢的，就把最靠后的请出去，那个人再去申请自己的下一志愿。' },
      { q: '你最想去的课特别热门。志愿表怎么填最好？', o: ['放最后，先把有把握的保住', '只填它一个，好表示诚意', '干脆不填，免得浪费位置', '放第一，后面填能接受的'], a: 3, e: '如实填写不吃亏：被它拒绝不影响后面的机会。只填一个的风险是一门都没有。' },
      { q: '小组从 4 人变成 5 人，沟通线增加了几条？', o: ['4 条', '1 条', '5 条', '10 条'], a: 0, e: '4 人有 6 条，5 人有 10 条，多了 4 条：新人要和原来的每个人各连一条。' },
      { q: '加权打分时，为什么要先定权重再看课题？', o: ['定好了权重，加法可以算得更快', '权重总和必须先凑成 10', '免得看了结果再倒改权重', '打分范围要靠权重来决定'], a: 2, e: '先看结果再调权重，等于用数字包装已有的偏好。权重之和是多少都行，公式里会除掉。' }
    ],
    drills: [
      { q: '某组 5 人，学期 15 周，但第 7–8 周放假不工作，最后 1 周留给写文档和演示。真正能用来开发的有几周？如果每人自主工作的 210 小时里有 30 小时花在文档和演示上，开发期每人每周要投入多少自主时间？', en: 'A team has 5 members. The semester lasts 15 weeks, but no work is done in weeks 7–8 because of holidays, and the final week is reserved for writing documentation and the demo. Determine how many weeks are actually available for development. If 30 of each person\'s 210 self-study hours are spent on documentation and the demo, compute how much self-study time each person must invest per week during the development phase.', s: ['可开发周数：\\(15-2-1=12\\) 周', '开发用的自主时间：\\(210-30=180\\) 小时', '每周：\\(180/12=15\\) 小时'], a: '12 周；每人每周 15 小时自主时间（面授另算）' },
      { q: '四名学生 P、Q、S、T 申请两门课 A（2 个名额）、B（1 个名额）。志愿：P、Q、S 都是 A>B，T 是 B>A。A 的排序 T>S>P>Q，B 的排序 Q>P>T>S。按 P、Q、S、T 的顺序走一遍学生提出版算法，谁没有名额？', en: 'Four students P, Q, S, T apply to two courses A (2 places) and B (1 place). Preferences: P, Q and S all rank A > B; T ranks B > A. Course A ranks T > S > P > Q; course B ranks Q > P > T > S. Run the student-proposing algorithm, processing the students in the order P, Q, S, T. State who does not receive a place.', s: ['P→A 暂收；Q→A 暂收（A 满）', 'S→A：A 里排最后的是 Q，Q 被换出。A 手里是 P、S', 'Q→B 暂收（B 满）', 'T→B：B 更喜欢 Q，T 被拒', 'T→A：A 最喜欢 T，手里排最后的是 P，P 被换出。A 手里是 S、T', 'P→B：B 更喜欢 Q，P 被拒，P 的名单用完了'], a: 'A：S、T；B：Q；P 没有名额，要去找剩余名额' },
      { q: '你在两个课题之间犹豫。权重：兴趣 5、基础 2、硬件可用 3。甲得分 4、4、2；乙得分 3、5、4。算出总分。再想一想：如果"硬件可用"其实是硬性条件（没有机器人就做不成），加权打分有什么问题？', en: 'You are hesitating between two project topics. Weights: interest 5, background knowledge 2, hardware availability 3. Topic A scores 4, 4, 2; topic B scores 3, 5, 4. Compute the total scores. Then consider: if "hardware availability" is in fact a hard constraint (without a robot the project cannot be done), what is wrong with weighted scoring?', s: ['权重和 10', '甲：\\((20+8+6)/10=3.4\\)', '乙：\\((15+10+12)/10=3.7\\)', '加权平均允许"用兴趣补硬件"。硬性条件不该参与加权，应该先当门槛筛一遍，不过线的直接去掉，再给剩下的打分'], a: '甲 3.4，乙 3.7。硬性条件先筛选，再加权' }
    ],
    summary: [
      { t: '考核', d: '项目作业，每人 10–20 页；小组最多 5 人；细则以课题组为准' },
      { t: '工作量', d: '面授 90 + 自主 210', f: '10\\times30=300\\ \\text{小时}' },
      { t: '开工时间', d: '面积不变，越晚越陡', f: 'h(s)=\\dfrac{210}{15-s}' },
      { t: '选题', d: '先定权重再打分，硬条件先筛', f: 'S=\\dfrac{\\sum w_i x_i}{\\sum w_i}' },
      { t: '匹配', d: '学生依次申请，课程暂收再替换；如实填写不吃亏' },
      { t: '组队', d: '写好接口，把毛线理顺', f: 'L=\\dfrac{n(n-1)}{2}' }
    ],
    read: [
      { b: 'somm', s: '第 22 章 Project management', t: '看团队怎么组织、沟通，项目经理管哪些事' }
    ]
  });
})();
