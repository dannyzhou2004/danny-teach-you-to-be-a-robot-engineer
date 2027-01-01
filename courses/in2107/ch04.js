/* IN2107 第 4 章：评价与比较。公平比较、误差、统计陷阱、对比矩阵 */
(function () {
  const { seg, fmt, clamp, lerp, range } = LA, L = LIB_in2107, V = { x: [0, 12.5], y: [0, 10] };
  const KS = Object.keys(L.M), COL = { '端到端检测': 'orange', '先补全深度': 'blue', '先重建形状': 'green', '触觉闭环': 'purple' };
  const TQ = { 3: 4.303, 5: 2.776, 10: 2.262, 20: 2.093, 50: 2.01 };
  const pmf = (n, k, p) => { let c = 1; for (let i = 0; i < k; i++) c = c * (n - i) / (i + 1); return c * p ** k * (1 - p) ** (n - k); };
  const yt = (p, a, b, vs, u = '') => vs.forEach(v => { p.line(a, v, b, v, { c: 'line', w: 1 }); p.text(a, v, v + u, { fs: 12, c: 'mut', align: 'right', dx: -7, bg: false }); });

  RCI.chapter(4, {
    title: '评价与比较', en: 'Evaluating and Comparing Evidence',
    intro: { need: '第 2 章的"主张配证据"和读书卡；会加减乘除和开平方。统计概念从零讲。', goals: ['指出一次比较是否公平：基线、数据集、额外资源', '手算平均值、标准差、标准误和 95% 置信区间', '说出"9/10 次成功"和"90/100 次成功"差在哪里', '用打乱标签的方法解释 p 值，并识破"只报最好一次"', '把十几篇论文排进一张对比矩阵，从中读出结论和空白'] },
    steps: [
      {
        sec: 'A 公平', title: '提高 28 个百分点，算多吗',
        g: { q: '论文 K 说比基线提高了 28 个百分点。换成认真调过参数的最强对手，差距还剩多少？', o: ['大约 25 个百分点', '大约 14 个百分点', '大约 2 个百分点'], a: 2, why: '28 是对着很弱的基线 B 算的。换成调过参数的 D（78%），K（80%）只高 2 个百分点。看到"提高了多少"，先问基线是谁、调得认不认真。' },
        why: ['第 3 章找来的论文，几乎每篇都说自己最好。', '学会追问，才知道一句"提高了"值不值得写进综述。', '日常：看到"销量翻倍"，先别急着惊讶｜研讨课：报告里的每个百分数都可能被人追问'],
        q: '十几篇论文都说自己最好，该信谁？',
        body: '<b>基线</b>（baseline）是用来对照的方法。一个好的基线应当是<b>当时较强</b>的方法，并且和新方法花了同样的力气调参。<br>同一个 80%，换不同基线，"提高"可以从 28 变成 2。还要留意三种说法：<br>• <b>百分点</b>：\\(80-74=6\\) 个百分点；<br>• <b>相对提高</b>：\\(6/74\\approx8\\%\\)；<br>• <b>错误率下降</b>：失败从 26% 降到 20%，\\(6/26\\approx23\\%\\)。<br>三个数都对，听起来却差很多。综述里统一用<b>百分点</b>，并写出两个原始数字。',
        bodyS: '一个人说"我跑步超过了第二名整整 28 米"。先看看第二名是谁：如果是拄着拐杖的爷爷，这 28 米不说明什么。<br>切换四位对手，蓝色柱子（论文 K）一动不动，<b>差距却忽大忽小</b>。作者最爱挑哪一位对手来写摘要，你现在知道了。以后看到"提高了多少"，先去找基线那根柱子。',
        one: '先看基线强不强，再看提高了多少。', next: '对手选对了，考卷一样吗？',
        ex: { q: '新方法成功率 80%，基线 52%。分别用百分点、相对提高、失败率下降三种说法表示。', s: ['百分点：\\(80-52=28\\)', '相对提高：\\(28/52\\approx54\\%\\)', '失败率从 48% 降到 20%：\\(28/48\\approx58\\%\\)'], a: '28 个百分点；相对提高约 54%；失败率下降约 58%' },
        mis: '"提高 8%"和"提高 8 个百分点"是一个意思——从 74% 相对提高 8% 是 80%；提高 8 个百分点是 82%。',
        knobs: [{ type: 'chips', k: 'b', label: '基线', opts: [[0, 'B 原始深度'], [1, 'G 只用彩色'], [2, 'D 补全深度'], [3, 'D 认真调参后']], val: 0 }],
        scene: '2d', view: V,
        init(s) { s.B = [['B', 52, 'gray'], ['G', 71, 'orange'], ['D', 74, 'green'], ['D 调参后', 78, 'red']]; s.h = 52; },
        draw(g, s, t, dt) {
          if (s.locked) { g.rect(2.2, 3.2, 8.1, 3.8, { fill: 'panel', c: 'blue', w: 2.5, r: 16 }); g.text(6.25, 6.1, '论文 K（虚构）的摘要里写着', { fs: 14, c: 'mut', bg: false }); g.text(6.25, 4.6, '"比基线提高 28 个百分点。"', { bold: 1, fs: 24, bg: false, max: 7.6 * g.ux }); return; }
          const b = s.B[s.b]; s.h += (b[1] - s.h) * Math.min(1, (dt || 0) * 7); const p = g.panel(0, .02, .66, .98, { title: '统一评测上的成功率（虚构）', x: [0, 3], y: [0, 100], pad: { l: 48, r: 14, t: 42, b: 36 } });
          yt(p, 0, 3, [0, 20, 40, 60, 80, 100], '%'); p.rect(.35, 0, .8, s.h, { fill: b[2], fa: .6, c: null, r: 3 }); p.rect(1.75, 0, .8, 80, { fill: 'blue', fa: .75, c: null, r: 3 }); p.text(.75, s.h, Math.round(s.h) + '%', { bold: 1, fs: 18, dy: -14 }); p.text(2.15, 80, '80%', { bold: 1, fs: 18, dy: -14 }); p.text(.75, 0, '基线：' + b[0], { fs: 14, bold: 1, dy: 17, bg: false }); p.text(2.15, 0, '论文 K', { fs: 14, bold: 1, dy: 17, bg: false });
          p.line(1.15, s.h, 1.7, s.h, { c: 'red', dash: true, w: 1.5 }); if (!s.locked) { p.arrow(1.45, s.h, 1.45, 80, { c: 'red', w: 3 }); }
          const d = 80 - b[1]; [['百分点', d + '', 'red', `80 − ${b[1]}`], ['相对提高', fmt(100 * d / b[1], 0) + '%', 'blue', `${d} ÷ ${b[1]}`], ['失败率下降', fmt(100 * d / (100 - b[1]), 0) + '%', 'purple', `${d} ÷ ${100 - b[1]}`]].forEach(([n, v, c, f], i) => { const y = 6.75 - i * 2.95; g.rect(8.65, y, 3.6, 2.6, { fill: c, fa: .09, c, r: 14 }); g.text(10.45, y + 2.15, n, { bold: 1, fs: 15, c, bg: false }); g.text(10.45, y + 1.25, s.locked ? '?' : v, { bold: 1, fs: 32, c, bg: false }); g.text(10.45, y + .4, f, { fs: 13, c: 'mut', bg: false }); });
        },
        info: s => ['摘要里最爱用的对手：最旧、最弱。', '同期方法，没有用深度信息，可以比，但不是最强。', '同一思路的前一代，合理的基线。', '给基线同样的调参时间后，差距只剩 2 个百分点。'][s.b]
      },
      {
        sec: 'A 公平', title: '两篇论文的分数，能直接比吗',
        g: { q: 'E 和 K 各用各的物体，自报成功率 90% 和 89%。让两者抓同一套物体，E 会怎样？', o: ['仍在 90% 左右，排第一', '掉到 76%，排到 K 后面', '升到 95%，甩开 K 更远'], a: 1, why: 'E 自报时用的物体可能更好抓。统一评测里 E 只有 76%，K 有 80%，名次反过来了。只有同一份考卷上的分数才能直接比。' },
        q: '对手选对了，考卷一样吗？',
        body: '左列是各论文<b>自己报告</b>的成功率，各用各的物体和场景；右列是在论文 F 的<b>统一评测</b>（benchmark）上测出的成绩。连线交叉，说明名次变了。点任一篇，突出它的线。<br>比较之前核对四样：<b>同样的数据集、同样的指标、同样的判定标准、同样的额外资源</b>（训练数据量、传感器）。<br>J 在右边没有点：它需要触觉传感器，统一评测里没有。这时要如实写"<b>没有可比的数据</b>"，不能拿自报的 94% 去和别人的统一成绩比。',
        bodyS: '两个学生，一个在自己学校考了 90，一个在另一所学校考了 89。谁学得更好？<b>不知道</b>，卷子不一样。让他们坐进同一间考场，成绩单可能就翻过来了。<br>画面左边是各校自己的成绩，右边是<b>联考</b>。看看哪几条线往下掉得最厉害。掉得多的，多半是自己出题时手下留情了。',
        one: '只有同一份考卷上的分数，才能直接相减。', next: '考卷也一样了。新方法赢了，功劳该归谁？',
        note: '所有数字都是虚构的。真实领域里，统一评测本身也有偏向，例如只含某几类物体。',
        mis: '"没有统一评测就什么都不能比"——仍然可以比做法、条件、适用范围，只是不能给数字排名。',
        drag: '点左侧或右侧的论文，突出它的连线',
        scene: '2d', view: V,
        init(s) { s.k = 'E'; s.lb = (c, gap = 2.6) => { const a = KS.filter(k => L.M[k][c] != null).sort((x, y) => L.M[y][c] - L.M[x][c]), o = {}; let last = 99; a.forEach(k => { const y = Math.min(last - gap, L.M[k][c]); o[k] = y; last = y; }); return o; }; s.a = s.lb('own'); s.b = s.lb('f'); },
        tap(g, s, p) { const Y = v => .9 + (v - 45) / 52 * 7.9; let bd = .35; KS.forEach(k => { [[s.a[k], p[0] < 4.2], [s.b[k], p[0] > 8.2]].forEach(([v, ok]) => { if (ok && v != null && Math.abs(Y(v) - p[1]) < bd) { bd = Math.abs(Y(v) - p[1]); s.k = k; } }); }); },
        draw(g, s, t) {
          const nw = g.ux < 40; s.a = s.lb('own', nw ? 3.2 : 2.6); s.b = s.lb('f', nw ? 3.2 : 2.6); const Y = v => .9 + (v - 45) / 52 * 7.9, x1 = 4, x2 = 8.4, k = s.locked ? 0 : seg(t, .3, 1.8); g.text(x1, 9.5, '各自报告', { bold: 1, fs: 17, bg: false }); g.text(x2, 9.5, '统一评测', { bold: 1, fs: 17, bg: false }); g.line(x1, .6, x1, 9.1, { c: 'mut', w: 2 }); g.line(x2, .6, x2, 9.1, { c: 'mut', w: 2 });
          KS.forEach(q => { const m = L.M[q], on = q === s.k, c = on ? 'red' : 'gray', a = on ? 1 : .55; if (m.f != null && k > 0) g.line(x1, Y(m.own), lerp(x1, x2, k), lerp(Y(m.own), Y(m.f), k), { c, w: on ? 5 : 2, a }); g.dot(x1, Y(m.own), { r: on ? 8 : 5, c }); g.text(x1, Y(s.a[q]), `${q}　${m.own}%`, { align: 'right', dx: -14, bold: on, fs: nw ? (on ? 13 : 11) : on ? 17 : 14.5, c: on ? 'red' : 'ink', bg: false }); if (k > .95 && m.f != null) { g.dot(x2, Y(m.f), { r: on ? 8 : 5, c }); g.text(x2, Y(s.b[q]), `${m.f}%　${q}`, { align: 'left', dx: 14, bold: on, fs: nw ? (on ? 13 : 11) : on ? 17 : 14.5, c: on ? 'red' : 'ink', bg: false }); } });
          if (s.k === 'J' && k > .9) g.text(8.4, 9.05, 'J：没有成绩（缺触觉传感器）', { align: 'left', dx: 12, c: 'red', bold: 1, fs: 13 }); L.fic(g);
        },
        info(s) { const rk = (c, k) => KS.filter(q => L.M[q][c] != null && L.M[q][c] > L.M[k][c]).length + 1, m = L.M[s.k]; return m.f == null ? `<b>${s.k}</b>（${L.P[s.k].t}）：自报第 ${rk('own', s.k)}，统一评测<b class="no">没有数据</b>` : `<b>${s.k}</b>（${L.P[s.k].t}）：自报第 ${rk('own', s.k)} 名（${m.own}%），统一评测第 ${rk('f', s.k)} 名（${m.f}%）`; }
      },
      {
        sec: 'A 公平', title: '消融：一次只拿掉一样',
        why: ['上一步比的是整套系统，可一套系统里往往同时改了好几样。', '逐个拿掉，才知道提高来自方法、数据，还是调参。', '日常：换了新面粉又换了新烤箱，蛋糕变好吃该谢谁｜研讨课：找论文里的 ablation 表，没有就记一条局限'],
        q: '新方法赢了，功劳该归谁？',
        body: '<b>消融实验</b>（ablation study）：从完整系统出发，每次<b>只拿掉一个部件</b>，看成绩掉多少。掉得多，说明这个部件重要。<br>画面里的系统有三样改动：新网络、十倍训练数据、更久的调参。点它们开或关。论文标题写的是"新网络"，可是拿掉新网络只掉 3 个百分点，拿掉多出来的数据要掉 10 个。<br>写综述时这样说："提高主要来自训练数据的增加，新网络贡献约 3 个百分点（表 5）。"',
        bodyS: '一道菜换了新锅、新盐、新牛肉，变好吃了。厨师说"多亏我的新锅"。验证很简单：<b>一次只换回一样</b>。换回旧锅，几乎没差；换回旧牛肉，立刻不行。<br>点画面上的三样东西，每次只关掉一个，看哪一个让圆点掉得最多。做菜和做研究一样，同时换三样，成功了也不知道该谢谁。',
        one: '一次只拿掉一样，才知道功劳是谁的。', next: '同一个方法跑五次，五个数都不同，该信哪个？',
        ex: { q: '完整系统 80%。去掉 A 是 77%，去掉 B 是 70%，去掉 C 是 75%。哪个部件最重要？', s: ['去掉 A 掉 \\(80-77=3\\)', '去掉 B 掉 \\(80-70=10\\)', '去掉 C 掉 \\(80-75=5\\)'], a: 'B 最重要，拿掉后损失 10 个百分点' },
        note: '这里三个部件的效果直接相加，数字是虚构的。真实系统的部件常常互相影响，单独拿掉的损失之和不等于全部拿掉的损失。',
        drag: '点三个部件，打开或关掉',
        scene: '2d', view: V,
        init(s) { s.on = [1, 1, 1]; s.h = 80; s.N = [['新网络', 3, 'blue', '标题里写的'], ['十倍训练数据', 10, 'green', '藏在第 6 页'], ['更久的调参', 5, 'orange', '附录里一句话']]; },
        tap(g, s, p) { s.N.forEach((_, i) => { if (L.hit(p, .3, 6.7 - i * 2.4, 4.9, 1.9)) s.on[i] = +!s.on[i]; }); },
        draw(g, s, t, dt) {
          const v = 62 + s.N.reduce((a, n, i) => a + n[1] * s.on[i], 0); s.v = v; s.h += (v - s.h) * Math.min(1, (dt || 0) * 7);
          s.N.forEach(([n, d, c, w], i) => { const y = 6.7 - i * 2.4, on = s.on[i]; g.rect(.3, y, 4.9, 1.9, { fill: on ? c : 'panel', fa: on ? .15 : .6, c: on ? c : 'line', w: on ? 3 : 1.5, r: 14, a: on ? 1 : .8 }); g.text(.7, y + 1.25, n, { align: 'left', bold: 1, fs: 18, c: on ? c : 'gray', bg: false }); g.text(.7, y + .55, w, { align: 'left', fs: 13, c: 'mut', bg: false }); g.rect(4, y + .7, .85, .5, { fill: on ? c : 'gray', fa: on ? 1 : .4, c: null, r: 12 }); g.dot(on ? 4.6 : 4.25, y + .95, { r: 10, c: 'white' }); });
          const p = g.panel(.46, .02, 1, .98, { title: '成功率（虚构）', x: [0, 4], y: [50, 85], pad: { l: 46, r: 10, t: 40, b: 48 } }); yt(p, 0, 4, [50, 60, 70, 80], '%'); p.line(0, 80, 4, 80, { c: 'red', dash: true, w: 1.5 }); p.text(4, 80, '完整系统', { fs: 12.5, c: 'red', align: 'right', dy: -11 });
          if (s.h < 79.7) p.arrow(.55, 80, .55, s.h, { c: 'teal', w: 5 }); p.dot(.55, s.h, { r: 11, c: 'teal' }); p.text(.55, s.h, Math.round(s.h) + '%', { bold: 1, fs: 19, dy: 28, c: 'teal' }); p.text(.55, 50, '你的组合', { fs: 12.5, bold: 1, dy: 17, bg: false });
          s.N.forEach(([n, d, c], i) => { const x = 1.55 + i * .95; p.arrow(x, 80, x, 80 - d, { c, w: 4 }); p.dot(x, 80 - d, { r: 7, c }); p.text(x, 80 - d, `${80 - d}%\n掉 ${d}`, { fs: 14, dy: 28, bold: 1, c }); p.text(x, 50, '去掉\n' + (g.ux < 40 ? ['网络', '数据', '调参'][i] : n), { fs: 12, dy: 24, c, bg: false }); });
          p.text(2.5, 84, '右边三个：各拿掉一样', { fs: 12.5, c: 'mut', bg: false });
        },
        info: s => `62 + ${s.N.map((n, i) => s.on[i] ? n[1] : 0).join(' + ')} = <b>${s.v}%</b>，比完整系统低 ${80 - s.v} 个百分点`
      },
      {
        sec: 'B 误差', title: '平均值和标准差：中心和散布',
        why: ['同一方法换随机种子、换物体，成绩每次都不同。', '两个数就能概括一堆数：中心在哪，散得多开。', '日常：两趟公交都平均 10 分钟到，一趟很准，一趟忽快忽慢｜研讨课：论文表格里的 80.0 ± 3.8 就是这两个数'],
        q: '跑五次，五个数都不同，该信哪个？',
        body: '把 \\(n\\) 次结果记作 \\(x_1,\\dots,x_n\\)。<b>平均值</b>（mean）是中心，<b>标准差</b>（standard deviation, SD）描述单次结果离中心通常有多远：\\[\\bar x=\\frac1n\\sum_{i=1}^n x_i,\\qquad s=\\sqrt{\\frac{1}{n-1}\\sum_{i=1}^n(x_i-\\bar x)^2}\\]拖动五个点，看蓝色的平均线和橙色的 ±1 个标准差宽度怎么变。把一个点拖到很远，平均值被拉走，标准差猛增。<br>只报平均值、不报散布的论文，等于只说"公交平均 10 分钟到"。',
        bodyS: '五支飞镖扎在一条横线上。<b>平均值</b>是它们的重心，<b>标准差</b>是它们散开的宽度。两个人的重心可以一样，一个扎得密，一个扎得满墙都是。<br>拖动任何一支镖，看重心和橙色带怎么跟着动。先试着把五支镖挤到一起，再把其中一支拽到最边上，看看一个离群的数能把重心拖走多远。',
        one: '平均值说中心，标准差说散布，两个都要报。', next: '多跑几次，平均值会更可靠吗？可靠多少？',
        ex: { q: '五次成功率：78、82、80、85、75。求平均值和标准差。', s: ['平均值：\\((78+82+80+85+75)/5=400/5=80\\)', '各自离平均值：\\(-2,2,0,5,-5\\)，平方：\\(4,4,0,25,25\\)，和为 58', '除以 \\(n-1=4\\)：\\(58/4=14.5\\)', '开平方：\\(\\sqrt{14.5}\\approx3.81\\)'], a: '\\(\\bar x=80,\\ s\\approx3.81\\)' },
        hard: '为什么除以 \\(n-1\\)？\\(\\bar x\\) 是用同一批数据算出来的，它会自动贴近这批数据，于是离差平方和偏小一点。除以 \\(n-1\\) 正好补偿这个偏差。直观地说：知道了平均值和前 \\(n-1\\) 个数，最后一个数就定了，自由变化的只有 \\(n-1\\) 个。',
        drag: '左右拖动五个点',
        scene: '2d', view: V,
        init(s) { s.p = [78, 82, 80, 85, 75].map((v, i) => [v, 5 - i]); },
        draw(g, s, t) {
          const p = g.panel(0, .04, 1, .86, { title: '五次重复实验的成功率（%）', x: [60, 100], y: [0, 6.2], pad: { l: 24, r: 24, t: 40, b: 42 } }), x = s.p.map(q => q[0]), m = LA.mean(x), d = L.sd(x), k = seg(t, 0, 1); s.v = [m, d];
          for (let v = 60; v <= 100; v += 5) { p.line(v, 0, v, 5.6, { c: 'line', w: 1 }); p.text(v, 0, v, { fs: 12.5, c: 'mut', dy: 15, bg: false }); } p.rect(m - d * k, .15, 2 * d * k, 5.4, { fill: 'orange', fa: .15, c: null, r: 0 }); p.line(m, 0, m, 5.7, { c: 'blue', w: 3 }); p.text(m, 5.9, `平均 ${fmt(m, 1)}`, { c: 'blue', bold: 1, fs: 16 });
          p.arrow(m, .4, m + d * k, .4, { c: 'orange', w: 3, both: 0 }); p.arrow(m, .4, m - d * k, .4, { c: 'orange', w: 3 }); p.text(m + d, .4, `± ${fmt(d, 1)}`, { c: 'orange', bold: 1, align: 'left', dx: 8, fs: 15 });
          s.p.forEach((q, i) => { p.line(q[0], q[1], m, q[1], { c: 'mut', dash: true, w: 1.5 }); if (Math.abs(q[0] - m) > 1.5) p.text((q[0] + m) / 2, q[1], fmt(q[0] - m, 1), { fs: 12, c: 'mut', dy: -10 }); p.handle('p' + i, q, { c: 'teal', lockY: true, min: [60, 0], max: [100, 6], label: null, on: z => { z[0] = Math.round(z[0]); } }); });
          g.text(6.25, .6, s.p.map(q => Math.round(q[0])).join('、'), { fs: 17, bold: 1, bg: false });
        },
        info: s => s.v ? `\\(\\bar x=${s.v[0].toFixed(1)}\\)，\\(s=${s.v[1].toFixed(2)}\\)，论文里写成 ${fmt(s.v[0], 1)} ± ${fmt(s.v[1], 1)}（SD，n = 5）` : ''
      },
      {
        sec: 'B 误差', title: '误差条画的到底是什么',
        g: { q: '图注只写"误差条"，没有说明是什么。同一批数据，换一种误差条，长度会变吗？', o: ['不会，误差条都一样', '会，但差别可以忽略', '会，可能相差好几倍'], a: 2, why: '标准差、标准误、95% 置信区间是三种不同的量。n = 20 时，标准差大约是标准误的 4.5 倍。' },
        q: '多跑几次，平均值会更可靠吗？',
        body: '<b>标准误</b>（standard error, SE）描述的是<b>平均值本身</b>有多准，\\(n\\) 越大越小：\\[SE=\\frac{s}{\\sqrt n},\\qquad \\bar x\\pm t^{*}\\,SE\\ \\text{（95% 置信区间）}\\]\\(t^{*}\\) 查表，随 \\(n\\) 变化：\\(n=5\\) 取 2.78，\\(n=20\\) 取 2.09，\\(n\\) 很大时约 1.96。<br><b>95% 置信区间</b>（CI）的意思：反复做同样的实验，画出的区间大约 95% 会盖住真实平均值。右边 20 条就是 20 次重复，红色的没盖住。<br>所以读图先找图注：误差条是 <b>SD、SE 还是 CI？n 是多少？</b>没写就当证据减分。',
        bodyS: '问一个人猜罐子里有多少糖，答案很散；问二十个人取平均，就稳得多。<b>标准差</b>说的是"一个人会差多少"，<b>标准误</b>说的是"平均下来会差多少"。<br>把每次实验的 n 从 3 加到 50：标准差没有一路变小，只是在 5 上下晃；标准误总体越来越短。右边那排短线是二十次重来，看有几条<b>没碰到</b>真实答案的那条竖线。',
        one: '标准差说单次，标准误说平均值，先看图注再下结论。', next: '成功率这种"成了几次"的数据，误差怎么算？',
        ex: { q: '接上一步：\\(\\bar x=80,\\ s=3.81,\\ n=5\\)。求标准误和 95% 置信区间。', s: ['\\(SE=3.81/\\sqrt5=3.81/2.236\\approx1.70\\)', '\\(n=5\\) 时 \\(t^{*}=2.78\\)：\\(2.78\\times1.70\\approx4.7\\)'], a: '约 \\(80\\pm4.7\\)，即 75.3 到 84.7' },
        mis: '"两条误差条重叠，就说明没有差别"——要看是哪种误差条、n 多大。两条 95% 置信区间略有重叠时，差别仍可能是真的。',
        note: '出处与更多读图规则：G. Cumming, F. Fidler, D. L. Vaux (2007), <i>Error bars in experimental biology</i>, Journal of Cell Biology 177(1), 7–11。',
        knobs: [{ type: 'chips', k: 'ty', label: '误差条', opts: [['sd', '标准差 SD'], ['se', '标准误 SE'], ['ci', '95% 区间 CI']], val: 'ci' }, { type: 'chips', k: 'n', label: '每次实验 n', opts: [[3, '3'], [5, '5'], [10, '10'], [20, '20'], [50, '50']], val: 10, on(v, s) { s.mk(); } }],
        scene: '2d', view: V,
        init(s) { s.mk = () => { const r = LA.rng(41 + s.n); s.X = range(20, () => range(s.n, () => r.n(80, 5))); }; s.mk(); },
        draw(g, s, t) {
          const h = x => { const d = L.sd(x); return s.ty === 'sd' ? d : s.ty === 'se' ? d / Math.sqrt(x.length) : TQ[x.length] * d / Math.sqrt(x.length); }, c = { sd: 'orange', se: 'purple', ci: 'blue' }[s.ty], x0 = s.X[0];
          const p = g.panel(0, .02, .46, .95, { title: `一次实验，n = ${s.n}`, x: [0, 4], y: [62, 98], pad: { l: 40, r: 10, t: 40, b: 40 } }); yt(p, 0, 4, [65, 70, 75, 80, 85, 90, 95]); x0.forEach((v, i) => p.dot(.35 + (i * .37 % 1) * .7, v, { r: 4.5, c: 'teal', a: .65 }));
          if (s.locked) return; const m = LA.mean(x0), d = L.sd(x0), se = d / Math.sqrt(s.n), W = { sd: d, se, ci: TQ[s.n] * se };
          [['sd', 'SD', 'orange'], ['se', 'SE', 'purple'], ['ci', 'CI', 'blue']].forEach(([k, n, q], i) => { const x = 1.75 + i * .85, on = k === s.ty; p.line(x, m - W[k], x, m + W[k], { c: q, w: on ? 5 : 2.5, a: on ? 1 : .45 });[-1, 1].forEach(z => p.line(x - .15, m + z * W[k], x + .15, m + z * W[k], { c: q, w: on ? 5 : 2.5, a: on ? 1 : .45 })); p.dot(x, m, { r: on ? 7 : 4, c: q }); p.text(x, 62, n, { bold: on, fs: 14, c: q, dy: 17, bg: false }); }); p.text(.7, 62, '数据', { fs: 13, c: 'teal', dy: 17, bg: false });
          const q = g.panel(.49, .02, 1, .95, { title: '同样的实验重做 20 次', x: [62, 98], y: [0, 21], pad: { l: 14, r: 14, t: 40, b: 40 } }); [65, 70, 75, 80, 85, 90, 95].forEach(v => q.text(v, 0, v, { fs: 12, c: 'mut', dy: 15, bg: false })); q.line(80, 0, 80, 20.6, { c: 'ink', w: 2, dash: true }); let hit = 0;
          s.X.forEach((x, i) => { const mm = LA.mean(x), w = h(x), ok = Math.abs(mm - 80) <= w; hit += ok; if (t < i * .1) return; const y = 20 - i; q.line(mm - w, y, mm + w, y, { c: ok ? c : 'red', w: 3 }); q.dot(mm, y, { r: 4, c: ok ? c : 'red' }); }); s.hit = hit; g.text(9.3, g.narrow ? .15 : -.05, '虚线：真实平均值 80（现实中看不到）', { fs: 12.5, c: 'mut', bg: false });
        },
        info(s) { const x = s.X[0], d = L.sd(x), se = d / Math.sqrt(s.n); return `\\(s=${d.toFixed(2)}\\)，\\(SE=${se.toFixed(2)}\\)，\\(t^{*}SE=${(TQ[s.n] * se).toFixed(2)}\\)。右图 20 条里有 <b>${s.hit == null ? '—' : s.hit}</b> 条盖住真实值`; }
      },
      {
        sec: 'B 误差', title: '9/10 和 90/100，都是 90% 吗',
        why: ['上一步的数据是连续的分数；机器人论文常见的是"试 10 次成 9 次"。', '机器人实验费时，次数常常很少，得知道这样的成绩能信几分。', '日常：投篮 10 中 9，和 100 中 90，你更信谁｜研讨课：看到成功率，先去找试了多少次'],
        g: { q: '一个方法真实的成功率只有 80%。只试 10 次，它碰巧成功 9 次或以上的机会有多大？', o: ['接近 40%，很常见', '约 1%，几乎不可能', '约 10%'], a: 0, why: '算出来是 37.6%。所以"10 次里成功 9 次"并不能排除它其实只有 80%。试 100 次时，成功 90 次以上的机会只有约 0.6%。' },
        q: '成功率的误差怎么算？',
        body: '试 \\(n\\) 次成功 \\(k\\) 次，估计值 \\(\\hat p=k/n\\)。它的标准误约为\\[SE=\\sqrt{\\frac{\\hat p(1-\\hat p)}{n}}\\]\\(90/100\\)：\\(SE=0.03\\)，95% 区间约 \\(90\\%\\pm6\\%\\)。\\(9/10\\)：\\(SE\\approx0.095\\)，区间宽了三倍多，用更准的 Wilson 公式算是 60% 到 98%。<br>上图的柱子是"真实成功率为 \\(p\\) 时，试 \\(n\\) 次会成功几次"的精确概率，红色是考出 90% 或更好的那部分。下图是观察到 90% 时的 95% 区间。',
        bodyS: '一枚硬币抛 10 次，出现 7 次正面不稀奇；抛 1000 次出现 700 次正面，这枚硬币肯定有问题。<b>次数越多，碰巧就越难</b>。<br>把真实成功率设成 80%，看红色部分：试 10 次，碰巧拿到"九成"很容易；试 100 次，红色几乎看不见了。所以先问次数。',
        one: '看到成功率，先看试了多少次；次数少，区间宽得惊人。', next: '两个方法差了几个点，怎么知道不是碰巧？',
        ex: { q: '某方法 200 次抓取成功 172 次。用上面的公式估计 95% 区间（用 1.96 倍标准误）。', s: ['\\(\\hat p=172/200=0.86\\)', '\\(SE=\\sqrt{0.86\\times0.14/200}=\\sqrt{0.000602}\\approx0.0245\\)', '\\(1.96\\times0.0245\\approx0.048\\)'], a: '约 86% ± 4.8%，即 81% 到 91%' },
        hard: 'Wilson (1927) 的区间在 \\(n\\) 小或 \\(\\hat p\\) 靠近 0、1 时也可靠，取 \\(z=1.96\\)：\\[\\frac{\\hat p+\\frac{z^2}{2n}\\pm z\\sqrt{\\frac{\\hat p(1-\\hat p)}{n}+\\frac{z^2}{4n^2}}}{1+\\frac{z^2}{n}}\\]代入 \\(9/10\\) 得 0.596 到 0.982，代入 \\(90/100\\) 得 0.826 到 0.945。简单公式在 \\(9/10\\) 时会给出超过 100% 的上限，所以次数少时不要用。',
        knobs: [{ type: 'chips', k: 'n', label: '试多少次', opts: [[10, '10'], [20, '20'], [50, '50'], [100, '100'], [200, '200']], val: 10 }, { k: 'p', label: '真实成功率', min: 50, max: 95, step: 1, val: 80, fmt: v => v + '%' }],
        scene: '2d', view: V,
        draw(g, s, t) {
          const n = s.n, pr = s.p / 100, P = range(n + 1, k => pmf(n, k, pr)), mx = Math.max(...P), need = Math.ceil(n * .9 - 1e-9), tail = LA.sum(P.slice(need)); s.tail = tail; const p = g.panel(0, .02, 1, .6, { title: `真实成功率 ${s.p}% 时，试 ${n} 次的结果`, x: [-6, 106], y: [0, 1.22], pad: { l: 20, r: 20, t: 40, b: 40 } }), bw = 100 / n;
          for (let v = 0; v <= 100; v += 10) p.text(v, 0, v + '%', { fs: 12, c: 'mut', dy: 15, bg: false }); const k0 = seg(t, 0, 1); P.forEach((q, k) => { if (s.locked || q / mx < .002) return; p.rect(100 * k / n - bw * .42, 0, bw * .84, q / mx * k0, { fill: k >= need && !s.locked ? 'red' : 'teal', fa: .75, c: null, r: n < 50 ? 3 : 0 }); }); p.line(s.p, 0, s.p, 1.1, { c: 'ink', dash: true, w: 1.5 }); p.text(s.p, 1.14, '真实值', { fs: 12.5, bg: false });
          p.text(2, .98, s.locked ? '90% 以上的结果占多大一块？' : `考出 90% 或更好：${fmt(tail * 100, 1)}%`, { align: 'left', bold: 1, fs: 18, c: 'red', bg: false });
          if (s.locked) { g.text(6.25, 3.2, '试 10 次，每次成或不成，结果还没揭晓', { bold: 1, fs: 16, c: 'mut', bg: false }); range(10, i => { const x = .9 + i * 1.19; g.rect(x - .48, 1.1, .96, 1.4, { fill: 'panel', c: 'blue', w: 2, r: 10 }); g.text(x, 1.8, '？', { bold: 1, fs: 24, c: 'blue', bg: false }); }); return; } const q = g.panel(0, .64, 1, 1, { title: '观察到的成功率是 90% 时，95% 区间（Wilson）', x: [0, 100], y: [0, 4], pad: { l: 70, r: 20, t: 34, b: 24 } }); for (let v = 0; v <= 100; v += 20) { q.line(v, 0, v, 4, { c: 'line', w: 1 }); q.text(v, 0, v + '%', { fs: 12, c: 'mut', dy: 11, bg: false }); }[[10, 3.4], [50, 2.4], [100, 1.4], [200, .5]].forEach(([m, y]) => { const w = L.wilson(Math.round(m * .9), m).map(v => v * 100), on = m === n; q.line(w[0], y, w[1], y, { c: on ? 'blue' : 'gray', w: on ? 7 : 4 }); q.dot(90, y, { r: on ? 7 : 5, c: on ? 'blue' : 'gray' }); q.text(0, y, `${m * .9}/${m}`, { align: 'right', dx: -8, fs: 13, bold: on, bg: false }); q.text(w[0], y, `${Math.round(w[0])}–${Math.round(w[1])}%`, { align: 'right', dx: -8, fs: 13, bold: on, c: on ? 'blue' : 'mut', bg: false }); });
        },
        info: s => `真实 ${s.p}%，试 ${s.n} 次，碰巧达到 90% 以上的概率：<b class="no">${fmt((s.tail || 0) * 100, 1)}%</b>`
      },
      {
        sec: 'C 陷阱', title: '是真差别还是运气：打乱标签试试',
        why: ['上一步：单个成绩都有误差，两个成绩的差当然也有。', '用"打乱重来"这一招，不需要背公式也能判断。', '日常：两队踢了三场，赢两场能说明强弱吗｜研讨课：看懂论文里的 p < 0.05，并指出它没有说什么'],
        q: '两个方法差了几个点，怎么知道不是碰巧？',
        body: '假设两个方法<b>其实没有差别</b>，那么"甲""乙"只是随便贴的标签。于是把标签反复打乱，每次重算两组平均值之差，看看<b>单凭运气</b>能差多少。<br>把观察到的差距放进这堆差距里，达到或超过它的比例就是 <b>p 值</b>。p 很小，说明单凭运气很难做到，差别多半是真的。习惯上以 0.05 为界。<br>画面做的就是这件事：灰柱是打乱几千次的结果，红色是和观察值一样大或更大的部分。改变真实差距和重复次数，看 p 怎么变。',
        bodyS: '有人说"戴红帽子的人跑得更快"。验证办法：把帽子<b>随便换着戴</b>，重新算一算红帽子组快多少。换一千次，如果经常也能快这么多，那帽子没什么用；如果几乎从来没有，那可能真有关系。<br>画面就在不停地换帽子。红色越少，越不像运气。先把真实差距调到 0，看看纯靠运气能差多少。',
        one: 'p 值：假如没差别，单凭运气得到这么大差距的比例。', next: '方法没错，数字也没编，还能怎么误导人？',
        ex: { q: '甲三次：80、82、84；乙三次：74、76、78。单侧打乱检验的 p 值是多少？', s: ['观察到的差：\\(82-76=6\\)', '6 个数里选 3 个给甲，共 \\(\\binom63=20\\) 种分法', '甲拿到最大的三个数时差距最大，正好是现在这种，只有 1 种达到 6', '\\(p=1/20=0.05\\)'], a: '0.05。三次对三次时，这已经是能得到的最小单侧 p 值' },
        mis: '"p = 0.03 表示有 97% 的把握差别是真的"——p 是在"没有差别"这个假设下算的，不是假设成立的概率。另外，p 大也不等于"没有差别"，可能只是次数太少。',
        note: '画面用双侧检验（差距的绝对值），数据是从正态分布抽出的虚构成绩，标准差 5。',
        knobs: [{ k: 'd', label: '真实差距', min: 0, max: 12, step: 1, val: 5, unit: ' 点', on(v, s) { s.mk(); } }, { type: 'chips', k: 'n', label: '每组次数', opts: [[3, '3'], [5, '5'], [10, '10'], [20, '20']], val: 10, on(v, s) { s.mk(); } }, { type: 'button', label: '重新做一次实验', on(s) { s.seed++; s.mk(); } }],
        scene: '2d', view: V,
        init(s) { s.seed = 3; s.mk = () => { const r = LA.rng(s.seed * 101 + s.n); s.r = r; s.A = range(s.n, () => r.n(75 + s.d, 5)); s.B = range(s.n, () => r.n(75, 5)); s.ob = LA.mean(s.A) - LA.mean(s.B); s.H = Array(41).fill(0); s.N = 0; s.c = 0; }; s.mk(); },
        draw(g, s, t) {
          const all = s.A.concat(s.B); if (s.N < 4000) for (let q = 0; q < 40; q++) { const z = s.r.shuffle(all), d = LA.mean(z.slice(0, s.n)) - LA.mean(z.slice(s.n)); s.N++; if (Math.abs(d) >= Math.abs(s.ob) - 1e-9) s.c++; const b = Math.round(d + 20); if (b >= 0 && b <= 40) s.H[b]++; }
          const pv = s.c / Math.max(1, s.N); s.pv = pv; const p = g.panel(0, .02, 1, .32, { title: '观察到的成绩', x: [55, 105], y: [0, 3], pad: { l: 40, r: 16, t: 34, b: 24 } }); [60, 70, 80, 90, 100].forEach(v => { p.line(v, 0, v, 3, { c: 'line', w: 1 }); p.text(v, 0, v, { fs: 12, c: 'mut', dy: 11, bg: false }); });[[s.A, 2.1, 'blue', '甲'], [s.B, .9, 'orange', '乙']].forEach(([a, y, c, n]) => { a.forEach(v => p.dot(v, y, { r: 5.5, c, a: .6 })); p.line(LA.mean(a), y - .5, LA.mean(a), y + .5, { c, w: 4 }); p.text(55, y, n, { bold: 1, c, fs: 16, align: 'right', dx: -10, bg: false }); });
          const q = g.panel(0, .35, 1, 1, { title: `打乱标签 ${s.N} 次后，两组平均值之差`, x: [-16, 16], y: [0, 1.2], pad: { l: 20, r: 20, t: 38, b: 38 } }), mx = Math.max(...s.H, 1); for (let v = -15; v <= 15; v += 5) q.text(v, 0, v, { fs: 12.5, c: 'mut', dy: 15, bg: false });
          s.H.forEach((h, i) => { const x = i - 20; if (Math.abs(x) > 16 || !h) return; q.rect(x - .43, 0, .86, h / mx, { fill: Math.abs(x) >= Math.abs(s.ob) - .5 ? 'red' : 'gray', fa: .7, c: null, r: 2 }); });[-1, 1].forEach(z => { const x = clamp(z * Math.abs(s.ob), -15.8, 15.8); q.line(x, 0, x, 1.05, { c: 'red', w: 2.5, dash: true }); }); q.text(clamp(Math.abs(s.ob), 0, 13), 1.1, `观察到 ${fmt(s.ob, 1)}`, { c: 'red', bold: 1, fs: 14 }); q.text(-15.5, .95, `p ≈ ${pv < .001 ? '< 0.001' : fmt(pv, 3)}`, { align: 'left', bold: 1, fs: 24, c: pv < .05 ? 'green' : 'mut', bg: false }); q.text(-15.5, .78, pv < .05 ? '单凭运气很难做到' : '运气也能做到', { align: 'left', fs: 14, c: pv < .05 ? 'green' : 'mut', bg: false });
        },
        info: s => `每组 ${s.n} 次，真实差距 ${s.d}，观察到 ${fmt(s.ob, 1)}。${s.pv != null && s.pv >= .05 && s.d > 0 ? '<b class="no">真有差别，却没检测出来：次数不够。</b>' : s.d === 0 && s.pv < .05 ? '<b class="no">其实没差别，这次碰巧"显著"。</b>' : ''}`
      },
      {
        sec: 'C 陷阱', title: '只报最好的一次',
        g: { q: '甲、乙是同一个方法，单次成绩平均 80%、标准差 4 个点。乙跑 10 次只报最好的，平均比甲高多少？', o: ['1 个点左右', '6 个点左右', '20 个点左右'], a: 1, why: '从 10 个结果里挑最大的，平均会比中心高约 1.5 个标准差。标准差是 4 时，凭空多出约 6 个点。' },
        q: '数字没编，还能怎么误导人？',
        body: '很多方法的成绩随<b>随机种子</b>（random seed）波动。跑 \\(k\\) 次只报最好的，会系统性地偏高：\\(k\\) 越大，偏得越多。画面里真实水平是 80，标准差 4；红色分布是"\\(k\\) 次里最好的一次"。<br>强化学习里这个问题尤其明显：Henderson 等人 (2018) 发现，换几组随机种子，同一算法的曲线就能差到看上去像两种算法。<br>同类的还有：试了很多指标只报有利的那个；在测试集上反复调参。<br>检查办法：找"几个种子、报平均还是最好、基线是否同样处理"。',
        bodyS: '两个人箭术一样。一个射一箭就交卷；另一个射十箭，把最好的一箭裁下来交上去。看成绩单，后者是神射手。<br>拖动下面的滑块改次数 k，看红色的山包怎么<b>自己往右跑</b>。没有人撒谎，只是没有告诉你一共射了几箭。把 k 拖回 1，两座山包又重合了。记住这个对比：同一个人，只因为多射几箭再挑一箭，成绩就变了。',
        one: '挑出来的最好成绩一定偏高；要问跑了几次、怎么报的。', next: '每篇都能评价了。十几篇放在一起，怎么比？',
        note: '出处：P. Henderson 等 (2018), <i>Deep Reinforcement Learning That Matters</i>, AAAI 2018。画面里的正态分布和标准差 4 是示意。',
        knobs: [{ k: 'k', label: '跑几次选最好', min: 1, max: 20, step: 1, val: 10, on(v, s) { s.H2 = Array(41).fill(0); s.n = 0; s.sm = 0; } }],
        scene: '2d', view: V,
        init(s) { s.r = LA.rng(9); s.H2 = Array(41).fill(0); s.n = 0; s.sm = 0; s.last = [80]; },
        draw(g, s, t) {
          if (!s.locked && s.n < 6000) for (let q = 0; q < 25; q++) { const x = range(s.k, () => s.r.n(80, 4)), m = Math.max(...x); if (q === 0 && Math.floor(t * 1.2) !== s.tk) { s.tk = Math.floor(t * 1.2); s.last = x; } s.H2[clamp(Math.round((m - 60) / 1), 0, 40)]++; s.n++; s.sm += m; }
          const p = g.panel(0, .02, 1, .62, { title: '蓝：单次成绩的分布　红：挑最好一次的分布', x: [62, 100], y: [0, 1.2], pad: { l: 20, r: 20, t: 40, b: 36 } }); for (let v = 65; v <= 100; v += 5) p.text(v, 0, v, { fs: 12.5, c: 'mut', dy: 15, bg: false }); const mx = Math.max(...s.H2, 1); s.H2.forEach((h, i) => { if (h) p.rect(60 + i - .44, 0, .88, h / mx, { fill: 'red', fa: .5, c: null, r: 2 }); }); p.plot(x => Math.exp(-((x - 80) ** 2) / 32), 62, 98, { c: 'blue', w: 3, area: 0 }); p.line(80, 0, 80, 1.08, { c: 'blue', dash: true, w: 2 }); p.text(80, 1.13, '真实水平 80', { c: 'blue', bold: 1, fs: 14 });
          const m = s.n ? s.sm / s.n : 80; s.m = m; if (!s.locked && m > 80.6) { p.line(m, 0, m, .96, { c: 'red', dash: true, w: 2 }); p.arrow(80, .5, m, .5, { c: 'red', w: 3 }); p.text(m, 1.01, `报告的平均 ${fmt(m, 1)}`, { c: 'red', bold: 1, fs: 14, align: 'left', dx: 4 }); }
          const q = g.panel(0, .65, 1, 1, { title: `这一轮的 ${s.k} 次成绩：只有星标的那次写进论文`, x: [62, 100], y: [0, 2], pad: { l: 20, r: 20, t: 34, b: 28 } }); q.line(62, .8, 98, .8, { c: 'mut', w: 1.5 }); const best = Math.max(...s.last); s.last.forEach(v => q.dot(v, .8, { r: v === best ? 9 : 6, c: s.locked ? 'gray' : v === best ? 'red' : 'blue', a: v === best ? 1 : .45 })); if (!s.locked) q.text(best, .8, '★ ' + fmt(best, 1), { c: 'red', bold: 1, dy: -24, fs: 16 }); for (let v = 65; v <= 100; v += 5) q.text(v, 0, v, { fs: 12, c: 'mut', dy: 8, bg: false });
        },
        info: s => `模拟 ${s.n} 轮：跑 ${s.k} 次选最好，平均报告 <b>${fmt(s.m || 80, 1)}</b>，比真实水平高 <b class="no">${fmt((s.m || 80) - 80, 1)}</b>`
      },
      {
        sec: 'D 矩阵', title: '对比矩阵：一行一篇，一列一问',
        why: ['前面几步都在评价单篇，综述要的是它们之间的关系。', '矩阵把十几篇论文变成一张能排序、能找空白的表。', '日常：买手机前列一张参数对比表｜研讨课：这张表往往就是论文里最有价值的一页，相关工作一节直接按它的列来写'],
        q: '十几篇放在一起，怎么比？',
        body: '每行一篇论文，每列一个<b>和研究问题有关的维度</b>。格子里填读书卡上的事实，不填感想。<br>点列标题，按那一列排序或归类：<br>• 按"思路"排：三大派浮现出来，这就是相关工作的<b>分组</b>；<br>• 按"统一评测"排：前三名里有两篇是先重建形状，这是一条<b>规律</b>；<br>• 看红色的格子：E 和 J 数据不公开，J 没有统一成绩，这是<b>空白</b>。<br>列选什么？拿研究问题去套：删掉这一列，还能回答问题吗？能，就删。',
        bodyS: '一堆照片散在地上看不出门道，按<b>时间</b>排一遍，按<b>地点</b>排一遍，按<b>人物</b>排一遍，故事就出来了。<br>点每一列的标题，让八篇论文重新站队。每站一次队，下面就多出一句可以写进论文的话。先按名字排，再按思路排，感受一下差别：同样八行字，换个站法，就从一堆杂物变成了一张地图。',
        one: '列来自研究问题，行来自读书卡，排序后规律自己浮出来。', next: '材料、证据、比较都有了，怎么写成一篇论文？下一章。',
        mis: '"列越多越全面"——超过七八列，读者就看不过来了，也说明你还没想清楚要比什么。',
        note: '按概念而不是按作者组织综述的做法，见 J. Webster 与 R. T. Watson (2002), <i>Analyzing the Past to Prepare for the Future: Writing a Literature Review</i>, MIS Quarterly 26(2), xiii–xxiii。',
        drag: '点列标题来排序',
        scene: '2d', view: V,
        init(s) { s.c = 2; s.C = [['论文', .95, k => k, null], ['输入', 2, k => L.M[k].in, 'in'], ['思路', 1.95, k => L.M[k].how, 'how'], ['抓取次数', 1.4, k => L.M[k].n, 'n'], ['自报', 1.15, k => L.M[k].own + '%', 'own'], ['统一评测', 1.4, k => L.M[k].f == null ? '无' : L.M[k].f + '%', 'f'], ['耗时', 1.15, k => L.M[k].t + ' s', 't'], ['堆叠', 1, k => L.M[k].cl ? '测过' : '没测', 'cl'], ['公开', 1.1, k => L.M[k].da ? '是' : '否', 'da']]; let x = .15; s.X = s.C.map(c => { const q = x; x += c[1]; return q; }); s.y = {}; },
        tap(g, s, p) { if (p[1] > 8.2 && p[1] < 9.4) s.C.forEach((c, i) => { if (p[0] >= s.X[i] && p[0] < s.X[i] + c[1]) s.c = i; }); },
        draw(g, s, t, dt) {
          const key = s.C[s.c][3], val = k => key ? L.M[k][key] : k, ord = KS.slice().sort((a, b) => { const x = val(a), y = val(b); if (typeof x === 'string') return x < y ? -1 : x > y ? 1 : (L.M[b].f || 0) - (L.M[a].f || 0); if (x == null) return 1; if (y == null) return -1; return key === 't' ? x - y : y - x; }); s.ord = ord;
          s.C.forEach((c, i) => { const on = i === s.c; g.rect(s.X[i] + .04, 8.35, c[1] - .08, .9, { fill: on ? 'teal' : 'line', fa: on ? .9 : .35, c: null, r: 8 }); const nw = g.ux < 40; g.text(s.X[i] + c[1] / 2, 8.8, nw ? (c[0].length > 2 ? c[0].slice(0, 2) + '\n' + c[0].slice(2) : c[0]) : c[0] + (on ? ' ▾' : ''), { bold: 1, fs: nw ? 12 : 14, c: on ? 'white' : 'ink', bg: false, max: nw ? 0 : c[1] * g.ux - 12 }); });
          ord.forEach((k, r) => { const ty = 7.45 - r * .82; if (s.y[k] == null) s.y[k] = ty; s.y[k] += (ty - s.y[k]) * Math.min(1, (dt || 0) * 7); const y = s.y[k], hc = COL[L.M[k].how]; g.rect(.15, y, 12.1, .74, { fill: hc, fa: .1, c: 'line', w: 1, r: 6 }); g.rect(.15, y, .12, .74, { fill: hc, c: null, r: 2 }); s.C.forEach((c, i) => { const v = String(c[2](k)), bad = v === '无' || v === '没测' || v === '否'; if (bad) g.rect(s.X[i] + .12, y + .1, c[1] - .24, .54, { fill: 'red', fa: .16, c: null, r: 5 }); const nw = g.ux < 40; g.text(s.X[i] + c[1] / 2, y + .37, nw ? v.replace(' s', 's') : v, { fs: nw ? (i ? 11.5 : 14) : i ? 14 : 17, bold: i === s.c || !i, c: bad ? 'red' : i === 2 ? hc : 'ink', bg: false, max: nw ? 0 : c[1] * g.ux - 8 }); }); });
          const S = ['按名字排看不出任何东西，这是"流水账"的顺序。', '多视角和单视角两类输入各有代表，触觉只有一篇。', '可以分成三大派，再加上触觉闭环一支。这就是相关工作的小节。', '抓取次数从 60 到 300，E 只有 60 次，证据最弱。', 'J 自报最高，但只测了 100 次，也没有统一成绩。', '统一评测的前三名里，两篇先重建形状，一篇先补全深度。', '最快和最慢差 120 倍，快的方法成功率偏低。', '一半论文没测过堆叠：这是一个研究空白。', 'E 和 J 没有公开数据或代码，别人无法复现。'][s.c]; g.rect(.15, .15, 12.1, 1.05, { fill: 'teal', fa: .12, c: 'teal', r: 10 }); g.text(6.2, .68, '读出：' + S, { bold: 1, fs: 15.5, c: 'teal', bg: false, max: 11.7 * g.ux });
        },
        info: () => '颜色 = 思路：<b style="color:#e07a1f">端到端检测</b>、<b style="color:#1f5fe0">先补全深度</b>、<b style="color:#0f9f6e">先重建形状</b>、<b style="color:#7b3fc4">触觉闭环</b>。论文和数字均为虚构。'
      }
    ],
    quiz: [
      { q: '基线 60%，新方法 66%。哪一句话是对的？', o: ['提高了 6 个百分点，相对提高 10%', '提高了 10 个百分点，相对提高 6%', '提高了 6 个百分点，相对提高 6%', '失败率从 40% 降到 34%，相对下降 6%'], a: 0, e: '66 − 60 = 6 个百分点；6 ÷ 60 = 10% 是相对提高；失败率从 40% 降到 34%，相对下降 6 ÷ 40 = 15%。' },
      { q: '两篇论文各用自己的物体测试，一篇 92%，一篇 88%，没有统一评测。综述里怎么写最合适？', o: ['前者优于后者', '两者没有差别', '取平均，说这一类方法约为 90%', '分别列出成绩和测试条件，并说明不能直接比较'], a: 3, e: '考卷不同，数字不能相减。把条件并排写出来，读者才知道差别可能来自物体而不是方法。' },
      { q: '图中误差条标注"标准误，n = 25"。想知道单次结果的标准差，该怎么算？', o: ['除以 25', '乘以 5', '除以 5', '不变，两者是同一个量'], a: 1, e: 'SE = s/√n，所以 s = SE × √25 = 5 × SE。标准误的图看上去很紧凑，单次结果其实散开五倍。' },
      { q: '论文说"我们的机器人成功率 100%（5/5）"。最恰当的评价是？', o: ['完美，没有改进空间', '数据肯定造假', '试的次数太少，真实成功率可能低得多', '100% 比 99% 好，应排第一'], a: 2, e: '5 次全成功时，95% 的 Wilson 区间下限只有约 57%。次数少，满分也说明不了多少。' },
      { q: 'p = 0.20 说明了什么？', o: ['两种方法其实并没有任何差别的概率正好是 20%', '假如没差别，这么大或更大的差距有 20% 机会', '有 80% 的把握，观察到的差距是真实存在的', '两种方法已被证明一样好，再做实验也没有用'], a: 1, e: 'p 是在"没有差别"的假设下算出来的比例。p 大只说明证据不足，也可能是重复次数太少，不能证明没有差别。它也不是"没有差别"或"差别是真的"本身的概率。' },
      { q: '对比矩阵的列应该怎么选？', o: ['论文里出现过的所有指标都列上', '按作者姓名和发表年份就够了', '选能回答研究问题的维度', '选数字最漂亮的几项'], a: 2, e: '每一列都要对研究问题有用。检验办法：删掉这一列，还能回答问题吗？能，就不需要它。' }
    ],
    drills: [
      { q: '材料：同一方法用四个随机种子，成功率为 70、74、72、76。算平均值、标准差、标准误和 95% 置信区间（\\(n=4\\) 时 \\(t^{*}=3.18\\)），并写成论文里的一句话。', en: "One method is run with four random seeds and achieves success rates of 70, 74, 72 and 76. Compute the mean, the standard deviation, the standard error and the 95% confidence interval (for \\(n=4\\), \\(t^{*}=3.18\\)), and report the result in one sentence as you would in a paper.", s: ['平均值：\\(292/4=73\\)', '离差 \\(-3,1,-1,3\\)，平方和 \\(9+1+1+9=20\\)，\\(s=\\sqrt{20/3}\\approx2.58\\)', '\\(SE=2.58/2=1.29\\)；\\(3.18\\times1.29\\approx4.1\\)'], a: '"成功率为 73.0% ± 4.1%（4 个随机种子的平均值，95% 置信区间）。"写明是哪种误差、几次重复，缺一不可' },
      { q: '材料：甲三次成绩 90、84、87，乙三次成绩 80、85、78。作者说"甲明显更好"。用打乱标签的办法算单侧 p 值，并给出评价。', en: "Method A scores 90, 84 and 87 in three runs; method B scores 80, 85 and 78. The authors claim that \"A is clearly better\". Compute the one-sided p-value using a label permutation test, and assess the claim.", s: ['平均值：甲 87，乙 81，观察到的差是 6。', '6 个数是 78、80、84、85、87、90，总和 504。选 3 个给甲，差 \\(\\ge6\\) 等价于甲的和 \\(\\ge261\\)。', '和 \\(\\ge261\\) 的组合：90+87+85=262，90+87+84=261；下一个 90+85+84=259，不够。共 2 种。', '\\(p=2/20=0.10\\)'], a: 'p = 0.10，单凭运气也有十分之一的机会得到这样的差距。评价：甲的平均值较高，但三次重复不足以支持"明显更好"，建议增加重复次数' },
      { q: '材料（虚构摘要）："我们的抓取网络在自建的 12 个物体上达到 95% 的成功率，比 2016 年的方法提高 31 个百分点。结果为 5 次训练中最好的一次。"找出至少四个让证据变弱的地方，并各写一句你会问作者的话。', en: "Read the following (fictitious) abstract: \"Our grasping network achieves a success rate of 95% on 12 objects from our own collection, an improvement of 31 percentage points over a method from 2016. The result is the best of 5 training runs.\" Identify at least four points that weaken the evidence, and for each write one question you would ask the authors.", s: ['基线太旧：2016 年的方法不是当前较强的对手。', '自建数据：没有统一评测，别人无法比较。', '只报最好一次：应报平均值和散布。', '没说每个物体试了几次；训练数据量是否相同也没提。'], a: '可以这样问：① 和近两年的方法相比提高多少？② 在公开评测上的成绩是多少？③ 5 次训练的平均值和标准差是多少？④ 每个物体抓了几次，总次数是多少？⑤ 基线有没有用同样多的数据重新训练？' },
      { q: '材料：完整系统 88%；去掉注意力模块 86%；去掉数据增强 79%；去掉预训练 71%。论文标题是《注意力让抓取更可靠》。写一句客观的综述。', en: "The full system achieves 88%; without the attention module 86%; without data augmentation 79%; without pre-training 71%. The paper is titled \"Attention Makes Grasping More Reliable\". Write one objective sentence summarizing it for a survey.", s: ['注意力：掉 2 个百分点；数据增强：掉 9；预训练：掉 17。', '标题强调的部件贡献最小。', '写法：先说总成绩，再说各部件的贡献，数字带出处。'], a: '参考："该系统的成功率为 88%。消融实验显示，预训练的贡献最大（17 个百分点），其次是数据增强（9 个百分点），注意力模块贡献约 2 个百分点。"' }
    ],
    summary: [
      { t: '基线', d: '先问和谁比；统一用百分点，并写出原始数字' },
      { t: '同一份考卷', d: '数据、指标、判定、资源都相同才能相减' },
      { t: '中心与散布', d: '平均值、标准差、标准误各说一件事', f: 'SE=s/\\sqrt n' },
      { t: '成功率', d: '次数少，区间就宽', f: 'SE=\\sqrt{\\hat p(1-\\hat p)/n}' },
      { t: '运气检验', d: 'p 值：没差别时单凭运气得到这么大差距的比例；警惕只报最好一次' },
      { t: '对比矩阵', d: '列来自研究问题；排序后读出分组、规律、空白' }
    ],
    read: [
      { b: 'craft', s: '第 7 章 7.4–7.5 节', t: '区分证据和对证据的转述，并检查证据是否够硬' },
      { b: 'craft', s: '第 13 章 13.5 节', t: '怎样画图表才不误导人' }
    ]
  });
})();
