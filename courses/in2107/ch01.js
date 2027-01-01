/* IN2107 第 1 章：这门课考什么、怎么报名、怎么选题、怎么排期 */
(function () {
  const { seg, fmt, clamp, lerp, range } = LA, L = LIB_in2107, V = { x: [0, 12.5], y: [0, 10] };
  /* —— 匹配示意市场：40 人、8 门课、每门 5 个名额 —— */
  const N = 40, C = 8, CAP = 5;
  function market(r) {
    const gum = () => -Math.log(-Math.log(r() * .9998 + .0001)), pref = range(N, () => { const u = range(C, c => -c * .42 + gum()); return range(C).sort((a, b) => u[b] - u[a]); });
    const pr = range(C, () => { const o = r.shuffle(range(N)), q = Array(N); o.forEach((k, i) => { q[k] = i; }); return q; }); return { pref, pr };
  }
  /* 学生提出的延迟接受；返回 0 号学生（你）被分到的课，没有则 −1 */
  function mine(M, my) {
    const li = M.pref.map((p, i) => i ? p : my), nx = Array(N).fill(0), hold = range(C, () => []), q = range(N);
    while (q.length) { const k = q.pop(), c = li[k][nx[k]++]; if (c === undefined) continue; const h = hold[c]; h.push(k); if (h.length > CAP) { let w = 0; h.forEach((x, i) => { if (M.pr[c][x] > M.pr[c][h[w]]) w = i; }); q.push(h.splice(w, 1)[0]); } }
    return hold.findIndex(h => h.includes(0));
  }
  const DAY = 864e5, D0 = Date.UTC(2027, 0, 27), dstr = d => { const x = new Date(D0 + d * DAY); return `${x.getUTCMonth() + 1} 月 ${x.getUTCDate()} 日`; };

  RCI.chapter(1, {
    title: '这门课考什么、怎么报名', en: 'What Is Graded and How to Get a Place',
    intro: { need: '什么都不需要。能看懂一张时间表就行。', goals: ['说出成绩由哪两部分组成、各占多少，并算出总评', '按时间顺序说出报名匹配的五个阶段', '手动推演一轮一轮的"延迟接受"，并解释志愿单该怎么填', '把一个过大的题目收窄到 10 页写得下', '从截止日期倒推出自己的开工日期'] },
    steps: [
      {
        sec: 'A 考什么', title: '没有笔试，分数从哪来',
        g: { q: '论文要写好几个星期，报告只讲几十分钟。总评里，论文占多少？', o: ['占一半', '占七成', '占九成'], a: 0, why: '论文、报告加讨论各占一半。报告那一半里，还包括你参与别人论文和报告讨论的程度。具体怎么算以你的教席为准。' },
        why: ['大多数课靠一场考试定分，这门课没有考试。', '先看清分数的组成，才知道力气往哪花。', '日常：做饭比赛既看菜，也看你怎么介绍这道菜｜研讨课：论文写得好，当场也得讲得清楚'],
        q: '这门课没有笔试，那成绩怎么来？',
        body: '成绩由两部分组成，权重 50 : 50：<br>• <b>书面论文</b>（written part）：7–14 页，用你自己检索到的科学文献写成。<br>• <b>报告加讨论</b>（presentation with discussion）：一共 30–60 分钟。评的内容包括讲得怎么样、能不能回应提问和建议、能不能批判地看待结果，还包括你参与<b>别人</b>讨论的程度。<br>总评是两个分数的加权平均：\\[G=0.5\\,G_{\\text{论文}}+0.5\\,G_{\\text{报告}}\\]在画面里就是两点连线的<b>中点</b>。德国分制 1.0 最好，4.0 及格，5.0 不及格。',
        bodyS: '一根扁担挑两只桶：左边是<b>论文</b>，右边是<b>报告和讨论</b>。总成绩就是扁担正中间的高度。<br>拖动两边的圆点试试：一边再高，另一边掉下去，中间也跟着掉。右边那只桶里还装着一样容易被忘掉的东西：<b>别人做报告时，你有没有参与讨论</b>。',
        one: '论文一半，报告加讨论一半，参与别人的讨论也算。', next: '两部分都要准备，一共得花多少时间？',
        ex: { q: '论文 1.7，报告加讨论 2.3，总评是多少？', s: ['两部分各占一半：\\(0.5\\times1.7+0.5\\times2.3\\)', '\\(0.85+1.15=2.0\\)'], a: '2.0' },
        mis: '"这门课没考试，所以容易过"——两部分都要当场拿出来，没有"押题"这回事。',
        note: '画面只做加权平均。怎样取整、单项不及格怎么办，由考试条例和教席规定，以你的教席为准。',
        drag: '拖动左右两个圆点，改变两部分的分数',
        scene: '2d', view: V,
        init(s) { s.a = [2.6, 8 - .7 * 1.5]; s.b = [9.9, 8 - 1.3 * 1.5]; },
        draw(g, s, t) {
          const Y = v => 8 - (v - 1) * 1.5, G = y => Math.round((1 + (8 - y) / 1.5) * 10) / 10, a = G(s.a[1]), b = G(s.b[1]), m = (a + b) / 2; s.v = [a, b, m];
          g.rect(1.2, Y(5), 10.1, Y(4) - Y(5), { fill: 'red', fa: .07, c: null, r: 8 }); g.text(6.25, Y(4.72), '4.0 以下（数字更大）：不及格', { c: 'red', fs: 13, bg: false });
          [1, 2, 3, 4, 5].forEach(v => { g.line(1.2, Y(v), 11.3, Y(v), { c: 'line', w: 1, dash: true }); g.text(1, Y(v), v.toFixed(1), { c: 'mut', fs: 13, align: 'right', bg: false }); });
          [[2.6, 'teal'], [9.9, 'orange']].forEach(([x, c]) => g.line(x, Y(1), x, Y(5), { c, w: 5, a: .28 }));
          for (let i = 0; i < 3; i++) L.page(g, 1.75 + i * .14, 8.55 + i * .1, .75, 1, { c: 'teal' }); L.lines(g, 2.15, 9.5, .5, 5, .15, { w: 2 }); g.text(3.1, 9.15, '书面论文\n7–14 页', { align: 'left', bold: 1, c: 'teal', bg: false });
          L.man(g, 8.75, 8.55, 1.15, 'orange'); g.text(9.35, 9.15, '报告 + 讨论\n30–60 分钟', { align: 'left', bold: 1, c: 'orange', bg: false });
          g.line(2.6, Y(a), 9.9, Y(b), { c: 'ink', w: 3 }); if (!s.locked) { g.line(6.25, Y(m), 6.25, Y(1) + .5, { c: 'blue', dash: true, w: 1.5 });
          g.dot(6.25, Y(m), { r: 10, c: 'blue' }); g.text(6.25, g.narrow ? 8.3 : 8.75, `总评 ${fmt(m, 2)}`, { c: 'blue', bold: 1, fs: g.narrow ? 18 : 22 });
          g.text(4.4, (Y(a) + Y(m)) / 2, '各走一半', { c: 'mut', fs: 13, dy: -18 }); g.text(8.1, (Y(b) + Y(m)) / 2, '各走一半', { c: 'mut', fs: 13, dy: -18 }); }
          g.handle('a', s.a, { c: 'teal', lockX: true, min: [0, Y(5)], max: [99, Y(1)], label: a.toFixed(1), dx: -30, dy: 0 }); g.handle('b', s.b, { c: 'orange', lockX: true, min: [0, Y(5)], max: [99, Y(1)], label: b.toFixed(1), dx: 32, dy: 0 });
          const k = seg(t, .6, 1.8); g.text(6.25, .85, '右边还包括：参与别人报告的讨论', { c: 'orange', bold: 1, a: s.locked ? 0 : k, bg: false });
        },
        info: s => s.v ? `\\(G=0.5\\times${s.v[0].toFixed(1)}+0.5\\times${s.v[1].toFixed(1)}=${s.v[2].toFixed(2)}\\)` : ''
      },
      {
        sec: 'A 考什么', title: '150 小时怎么花',
        why: ['上一步：两部分都要做，得先知道总预算。', '把小时数摊到每一周，才看得出"现在开始"和"最后再说"差多少。', '日常：每天存一点钱，和月底一次凑齐｜研讨课：阅读和写作都需要隔几天再看，压缩到最后几天质量会掉'],
        q: '一共得花多少时间？',
        body: '5 ECTS 在官方描述里对应 <b>150 小时</b>：其中<b>30 小时</b>是到场（见面课、听别人的报告；课表上记作 2 SWS），剩下 <b>120 小时</b>自己安排。<br>上面的条把 120 小时切成四块，拖动分隔点可以改分法。下面的柱子是把它摊到每周的样子：\\[\\text{每周小时数}=\\frac{120}{\\text{周数}}\\]题目通常在<b>上学期末</b>就给出（官方说法是"通常"），所以假期也能用。',
        bodyS: '你手里有 120 枚硬币，每枚是一小时。早点开始，每周花几枚，不疼；拖到最后四周，每周要掏 30 枚，等于多了一份兼职。<br>先用滑块改"还剩几周"，看柱子怎么变高；再拖上面的分隔点，决定硬币花在哪：<b>找和读</b>、<b>写</b>、<b>做报告</b>，别忘了留一小叠<b>备用</b>。',
        one: '自习 120 小时，摊得越早越轻松。', next: '时间够了。可名额不是报了就有，怎么才能进到一门研讨课？',
        ex: { q: '还剩 15 周交稿，120 小时平均每周几小时？如果拖到只剩 5 周呢？', s: ['\\(120\\div15=8\\) 小时', '\\(120\\div5=24\\) 小时，是原来的 3 倍'], a: '每周 8 小时；拖到 5 周就变成每周 24 小时' },
        note: '四块的初始分法只是一个起点，不是官方规定。题目越陌生，"找和读"越要多留。',
        drag: '拖动条上的三个分隔点',
        knobs: [{ k: 'w', label: '还剩几周', min: 3, max: 20, step: 1, val: 14, unit: ' 周' }],
        scene: '2d', view: V,
        init(s) { s.h = [45, 90, 108].map(v => [v, 0]); s.p = [[0, 0], [0, 0], [0, 0]]; },
        draw(g, s, t) {
          const x0 = 1, sc = 10.5 / 150, X = h => x0 + (h + 30) * sc, y = 7.2, H = 1.1, cut = [0, ...s.h.map(q => q[0]), 120], nm = ['找和读', '写论文', '做报告', '备用'], cs = ['teal', 'blue', 'orange', 'gray'];
          g.text(x0, 9.3, '总共 150 小时（5 ECTS）', { align: 'left', bold: 1, fs: 17, bg: false });
          g.rect(x0, y, 30 * sc, H, { fill: 'purple', fa: .25, c: 'purple', r: 6 }); g.text(x0 + 15 * sc, y + H / 2, '到场\n30 h', { bold: 1, fs: 13, c: 'purple', bg: false });
          nm.forEach((n, i) => { const a = cut[i], b = cut[i + 1], w = (b - a) * sc; g.rect(X(a), y, w, H, { fill: cs[i], fa: .22, c: cs[i], r: 6 }); if (w > .5) g.text(X((a + b) / 2), y + H / 2, g.ux < 40 && w * g.ux < 34 ? `${Math.round(b - a)}h` : `${n}\n${Math.round(b - a)} h`, { bold: 1, fs: g.ux < 40 ? 12 : 13, c: cs[i], bg: false, max: g.ux < 40 ? 0 : w * g.ux - 6 }); });
          s.p.forEach((p, i) => { p[0] = X(s.h[i][0]); p[1] = y - .02; const lo = X((i ? s.h[i - 1][0] : 0) + 5), hi = X((i < 2 ? s.h[i + 1][0] : 120) - 5); g.handle('d' + i, p, { c: 'ink', r: 7, lockY: true, min: [lo, 0], max: [hi, 9], on: q => { s.h[i][0] = Math.round((q[0] - x0) / sc - 30); } }); });
          g.line(X(0), y + H + .25, X(120), y + H + .25, { c: 'mut', w: 1.5 }); g.text(X(60), y + H + .25, '自己安排 120 小时', { c: 'mut', fs: 13, bold: 1 });
          const per = 120 / s.w, bx = 1.4, bw = 10.1 / 20, by = 1.1, yh = v => v / 40 * 4.3, k = seg(t, 0, .8); s.per = per;
          g.line(bx, by, bx + 10.1, by, { c: 'mut', w: 1.5 }); [10, 20, 40].forEach(v => { g.line(bx, by + yh(v), bx + 10.1, by + yh(v), { c: 'line', w: 1, dash: true }); g.text(bx - .12, by + yh(v), v + ' h', { align: 'right', fs: 12, c: 'mut', bg: false }); });
          for (let i = 0; i < s.w; i++) g.rect(bx + (20 - s.w + i) * bw + .06, by, bw - .12, yh(per) * k, { fill: per > 20 ? 'red' : per > 12 ? 'gold' : 'green', c: null, r: 3 });
          g.text(bx + 10.1, by, '交稿', { fs: 13, dy: 14, align: 'right', bold: 1, bg: false }); g.text(bx + (20 - s.w) * bw + .1, by, '开工', { fs: 13, dy: 14, align: 'left', bold: 1, bg: false });
          g.text(bx + (20 - s.w / 2) * bw, by + yh(per), `每周 ${fmt(per, 1)} 小时`, { bold: 1, dy: -14, fs: 15, c: per > 20 ? 'red' : 'ink' });
        },
        info: s => `120 ÷ ${s.w} = <b>${fmt(120 / s.w, 1)}</b> 小时／周。对照：一份 40 小时的全职工作 = 一整根 40 h 的柱子。`
      },
      {
        sec: 'B 抢名额', title: '报名走匹配系统，分五段',
        why: ['研讨课名额少，不能像普通课那样在 TUMonline 直接报。', '错过志愿那几天，系统里就补不进去了，只能自己去找剩余名额。', '日常：高考志愿有固定的填报窗口｜研讨课：志愿窗口只有几天，日期每学期不同'],
        q: '怎么进到一门研讨课？',
        body: 'IN2107 <b>不能</b>在 TUMonline 报名，只能走信息学系的<b>匹配系统</b>（matching system）。拖动"今天"，看五个阶段：<br>① 在 TUMonline 搜 IN2107，读每门课的先修要求；<br>② 参加感兴趣课程的<b>预备会</b>（Vorbesprechung），有的课把到场当作条件；<br>③ 在系统里排志愿，窗口期内可以随时改；<br>④ 公布结果；<br>⑤ 教席联系你定题目。没分到，就直接写信联系还有空位的课。<br>日期以说明站 docmatching-in.cit.tum.de 为准。',
        bodyS: '像坐一班发车时间固定的火车。先<b>看车次</b>（查课程），再<b>去站台打听</b>（预备会），然后只有几天<b>能买票</b>（排志愿），接着<b>出票</b>（公布结果），最后<b>上车找座位</b>（定题目）。<br>拖动下面的"今天"滑块，那条竖线跟着走，图下方的框告诉你此刻该做什么。最怕的是买票那几天在忙别的。',
        one: '查课程 → 预备会 → 排志愿 → 出结果 → 定题目。', next: '排完志愿，系统凭什么把名额给你或不给你？',
        mis: '"分到了不想去，不理它就行"——说明站写明：在教师规定的期限前没有退出，会按 5,0 记分。不想去要尽早告诉教师。',
        note: '画面里的日期是说明站上 2027 夏季学期的安排（2026 年 12 月查阅）。每学期都会变，报名前请重新查。',
        knobs: [{ k: 'd', label: '今天', min: 0, max: 51, step: 1, val: 9, fmt: dstr }],
        scene: '2d', view: V,
        draw(g, s, t) {
          const x0 = 3.1, X = d => x0 + d * 9 / 51, ph = [['查课程', 2, 23, 'teal', '在 TUMonline 搜 IN2107。\n逐门读先修要求，看要不要另发邮件申请。'], ['预备会', 7, 23, 'blue', '去听感兴趣课程的预备会，\n问清题目、模板、截止日期、出勤和 AI 使用规定。'], ['排志愿', 23, 28, 'red', '登录匹配系统，把愿意上的课都排进去。\n窗口期内可以随时修改。'], ['出结果', 35, 36, 'purple', '登录看分到哪门课。\n不想去就尽早告诉教师，别拖过期限。'], ['定题目', 35, 50, 'green', '教师联系你谈题目和形式。\n没分到：给有空位的课写信。']], d = s.d;
          [[0, '1/27'], [7, '2/3'], [14, '2/10'], [23, '2/19'], [35, '3/3'], [49, '3/17']].forEach(([q, n]) => { g.line(X(q), 3.5, X(q), 9, { c: 'line', w: 1 }); g.text(X(q), 9.25, n, { fs: 12, c: 'mut', bg: false }); });
          let now = null; ph.forEach(([n, a, b, c], i) => { const y = 8 - i * 1, on = d >= a && d < b, k = seg(t, i * .25, i * .25 + .6); if (on) now = i; g.text(2.85, y + .3, `${i + 1} ${n}`, { align: 'right', bold: 1, fs: 15, c: on ? c : 'mut', bg: false }); g.rect(X(a), y, (X(b) - X(a)) * k, .6, { fill: c, fa: on ? .75 : .25, c, w: on ? 3 : 1, r: 6 }); });
          g.line(X(d + .5), 3.4, X(d + .5), 9, { c: 'ink', w: 2.5 }); g.text(X(d + .5), 3.4, '今天 ' + dstr(d), { bold: 1, dy: 13, tag: true, fs: 13 });
          const act = ph.map((p, i) => i).filter(i => d >= ph[i][1] && d < ph[i][2]), pick = act.length ? (act.includes(4) && d > 35 ? 4 : act.includes(3) ? 3 : act[act.length - 1]) : -1;
          g.rect(1, .35, 10.6, 1.95, { fill: pick < 0 ? 'gray' : ph[pick][3], fa: .12, c: pick < 0 ? 'line' : ph[pick][3], r: 12 });
          g.text(1.4, 1.32, pick < 0 ? '等' : ph[pick][0], { align: 'left', bold: 1, fs: 21, c: pick < 0 ? 'mut' : ph[pick][3], bg: false }); g.text(3.3, 1.32, pick < 0 ? (d < 2 ? '课程信息还没整理好，先想想自己的方向。' : d > 49 ? '该开始找文献了，去看第 3 章。' : '志愿已经关闭，系统正在计算。\n把预备会上记的要求整理出来。') : ph[pick][4], { align: 'left', fs: 14.5, bg: false, max: 8.1 * g.ux });
        }
      },
      {
        sec: 'B 抢名额', title: '延迟接受：先占座，最后才算数',
        why: ['上一步：志愿交上去了，系统要给每个人分配。', '说明站写明用的是 Gale–Shapley 算法的"多对一"版本。', '日常：先口头答应，等所有人都问完再定｜研讨课：教席按先修要求、预备会等给学生排序，你给课程排序'],
        q: '系统凭什么把名额给你或不给你？',
        body: '每一轮只有两个动作：<br>① 没有座位的人，向自己名单上<b>还没被拒绝过的最高志愿</b>申请；<br>② 每门课把"手里暂留的人"和"新申请的人"放在一起，按<b>课程的排序</b>留下名额以内的前几名，其余拒绝。<br>没有人再申请时结束，<b>这时暂留才变成录取</b>，所以叫"延迟接受"（deferred acceptance）。<br>结果是<b>稳定</b>的：找不到一个人和一门课，双方都更想要对方、却没配上。看"你"：第 1 轮占到了 X，第 2 轮又被挤了出来。',
        bodyS: '像舞会前约舞伴：你先去问最想约的人，对方说"<b>先给你留着</b>，如果没有更合适的就是你"。过一会儿来了一个对方更中意的，你就被请出来，再去问名单上的下一位。<br>所以<b>早到没有用</b>，最后一刻才算数。按"下一轮"，看座位上的人怎么换来换去。',
        one: '申请最高志愿，课程暂留最优的几个，直到没人再动。', next: '既然可能一路被拒，志愿单该填几门？',
        ex: { q: '课 X 有 2 个名额，排序是"甲、丙、你、乙、丁"。手里暂留着甲和你，这时丙来申请。X 留谁、拒谁？', s: ['把三人放在一起：甲、你、丙', '按 X 的排序：甲第 1，丙第 2，你第 3', '只有 2 个名额，留前两名'], a: '留下甲和丙，拒绝你。你去申请名单上的下一门' },
        hard: '为什么一定会停？每个人每次被拒就从名单上划掉一门，划掉的不再申请；名单总长有限，所以轮数有限。<br>为什么稳定？假设你更想要 X 而最后在 Z。你一定先申请过 X 并被拒绝，拒绝时 X 手里全是排在你前面的人；之后 X 只会换成更靠前的人。所以 X 不会愿意用你换掉谁。<br>出处：Gale & Shapley (1962), <i>College Admissions and the Stability of Marriage</i>, American Mathematical Monthly 69(1), 9–15。',
        mis: '"第 1 轮被留下就稳了"——暂留不是录取，后面的人可能把你挤掉。',
        note: '这里 5 个人、3 门课都是自编的示意。官方说明没有写平级怎么打破，也没有写教席排序的细节，以系统说明为准。',
        knobs: [{ type: 'button', label: '下一轮', on(s) { const n = s.R.log.length; s.k0 = s.man ? s.k0 : s.k; s.man = 1; s.k0 = s.k0 >= n ? 1 : s.k0 + 1; s.t0 = s.t; } }, { type: 'button', label: '自动播放', on(s) { s.man = 0; s.off = s.t; } }],
        scene: '2d', view: V,
        init(s) {
          s.st = { 你: ['X', 'Y', 'Z'], 甲: ['X', 'Z', 'Y'], 乙: ['X', 'Y', 'Z'], 丙: ['Y', 'X', 'Z'], 丁: ['Y', 'Z', 'X'] };
          s.co = { X: { cap: 2, pr: ['甲', '丙', '你', '乙', '丁'] }, Y: { cap: 1, pr: ['乙', '你', '丁', '丙', '甲'] }, Z: { cap: 2, pr: ['你', '甲', '乙', '丙', '丁'] } };
          s.R = L.da(s.st, s.co); s.k = 1; s.off = 0; s.t0 = 0;
        },
        draw(g, s, t) {
          const T = 3.6, n = s.R.log.length, u = t - s.off; if (!s.man) { const r = Math.floor(u / T) % (n + 1); s.k = Math.min(n, r + 1); s.u = r === n ? 9 : u % T; } else { s.k = s.k0; s.u = t - s.t0; }
          const r = s.R.log[s.k - 1], prev = s.k > 1 ? s.R.log[s.k - 2].hold : { X: [], Y: [], Z: [] }, u1 = seg(s.u, .2, 1.1), u2 = seg(s.u, 1.5, 2.3), end = s.k === n && s.u > 2.4;
          const names = Object.keys(s.st), Yi = i => 8.2 - i * 1.65, cs = { X: 'blue', Y: 'orange', Z: 'green' }, cy = { X: 7.6, Y: 4.9, Z: 2.2 }, cn = { X: '课 X：机器人感知', Y: '课 Y：世界模型', Z: '课 Z：人机交互' };
          g.text(6.2, 9.6, end ? '没有人再申请：暂留变成录取' : `第 ${s.k} 轮`, { bold: 1, fs: 18, c: end ? 'green' : 'ink' });
          const rejOf = (k, upto) => { const o = []; for (let i = 0; i < upto; i++) s.R.log[i].rej.forEach(([a, c]) => { if (a === k) o.push(c); }); return o; };
          Object.keys(cy).forEach(c => { const y = cy[c]; g.rect(7.9, y - 1.05, 4.3, 2.1, { fill: cs[c], fa: .1, c: cs[c], r: 12 }); g.text(8.15, y + .72, cn[c], { align: 'left', bold: 1, c: cs[c], fs: 14.5, bg: false }); g.text(8.15, y - .78, (g.ux < 40 ? '排序：' + s.co[c].pr.join('') : '课程的排序：' + s.co[c].pr.join(' ')), { align: 'left', fs: 12, c: 'mut', bg: false }); for (let j = 0; j < s.co[c].cap; j++) g.circle(8.75 + j * 1.15, y, .43, { c: cs[c], w: 1.5, dash: true }); });
          const seat = (k, H) => { for (const c in H) { const j = H[c].indexOf(k); if (j >= 0) return [8.75 + j * 1.15, cy[c]]; } return null; };
          names.forEach((k, i) => {
            const y = Yi(i), me = k === '你', home = [3.4, y], out = rejOf(k, s.k - 1 + (u2 > .5 ? 1 : 0));
            g.rect(.25, y - .62, 3.7, 1.24, { fill: me ? 'red' : 'panel', fa: me ? .1 : .8, c: me ? 'red' : 'line', r: 10 });
            g.text(3.4, y, k, { bold: 1, fs: 15, c: me ? 'red' : 'gray', bg: false });
            s.st[k].forEach((c, j) => { const x = .75 + j * .72, no = out.includes(c); g.rect(x - .28, y - .28, .56, .56, { fill: cs[c], fa: no ? .06 : .28, c: no ? 'line' : cs[c], r: 6 }); g.text(x, y, c, { bold: 1, c: no ? 'gray' : cs[c], fs: 14, bg: false }); if (no) g.line(x - .24, y - .24, x + .24, y + .24, { c: 'red', w: 2.5 }); });
            const a0 = seat(k, prev), a1 = seat(k, r.hold), q = r.ask.find(a => a[0] === k), rj = r.rej.find(a => a[0] === k); let p;
            if (q) { const c = q[1], mid = [6.6, lerp(y, cy[c], .75)]; p = u2 > 0 ? (a1 ? lerp(mid, a1, u2) : lerp(mid, home, u2)) : lerp(home, mid, u1); if (u1 > 0 && u2 < 1) g.arrow(home[0], y, ...mid, { c: rj && u2 > .1 ? 'red' : cs[c], w: 2, a: .5 * (1 - u2) + .001, dash: true }); }
            else if (a0) p = a1 ? lerp(a0, a1, u2) : lerp(a0, home, u2); else p = home;
            s['p' + i] = { p, k, me, bad: rj && u2 > 0 && u2 < 1 };
          });
          names.forEach((k, i) => { const { p, me, bad } = s['p' + i]; g.node(p[0], p[1], k, { r: g.ux < 40 ? 12 : 19, fill: bad ? 'red' : me ? 'red' : 'ink', c: 'white', tc: g.dark && !me && !bad ? 'bg' : 'white', fs: g.ux < 40 ? 11.5 : 15 }); });
        },
        info(s) { const r = s.R.log[s.k - 1]; return `第 ${s.k} 轮申请：${r.ask.map(a => a[0] + '→' + a[1]).join('，')}<br>被拒绝：${r.rej.length ? '<b class="no">' + r.rej.map(a => a[0] + '（' + a[1] + '）').join('，') + '</b>' : '没有人'}`; }
      },
      {
        sec: 'B 抢名额', title: '志愿单该填几门',
        g: { q: '只填最想去的 1 门，会不会让系统更"不得不"把它给你？', o: ['会，系统看得出我非它不可', '不会，而且拿到它的机会还会变小', '不会，拿到它的机会不变，落空的机会变大'], a: 2, why: '名单上排在后面的志愿，只有前面的都拒绝你之后才会用到。多填不影响前面，只是给你兜底。' },
        q: '志愿单该填几门？',
        body: '画面是一个自编的小市场：40 个人抢 8 门课，每门 5 个名额，热门课挤的人更多。横轴是<b>你</b>填了几门；每根柱子由几百次随机模拟统计出来。<br>看<b>最下面的绿色</b>：拿到第 1 志愿的比例不随填的门数变化。变的是顶上的<b>红色</b>：一门都没分到的比例，填得越多越小。<br>说明站的建议与此一致：把每一门愿意上的课都填进去，用顺序表示优先；但只填你满足先修要求的课。',
        bodyS: '找钥匙时，先摸最可能的口袋，摸不到再摸下一个。多几个口袋，<b>不会让第一个口袋变空</b>，只会让"哪儿都找不到"变少。<br>拖动滑块增加志愿数，盯住两样东西：绿色那一截几乎不动，红色那一截越来越短。',
        one: '多填不会伤害第一志愿，只会减少落空。', next: '那顺序呢？要不要把"有把握的"放到最前面？',
        hard: '在学生提出的延迟接受里，你只有在被前 \\(j\\) 门全部拒绝之后，才会向第 \\(j+1\\) 门申请。于是"有没有拿到前 \\(j\\) 门中的一门"在你动用第 \\(j+1\\) 门之前就决定了。加长名单，只把原本的"落空"变成"也许拿到后面的某一门"。<br>模拟里填满 8 门时一定有位子：总共 40 个名额，除你之外只有 39 人，不可能 8 门全满。',
        mis: '"热门课多填几门就行"——全填热门课，等于几个口袋放在同一件衣服里，要空一起空。',
        note: '40 人、8 门课、每门 5 个名额都是示意，真实规模和热度不同。模拟里课程对学生的排序是随机的。',
        knobs: [{ k: 'k', label: '你填几门', min: 1, max: 8, step: 1, val: 2, unit: ' 门' }, { type: 'button', label: '换一批人重算', on(s) { s.seed += 1; s.r = LA.rng(s.seed * 97); s.n = 0; s.c = range(9, () => [0, 0, 0, 0]); } }],
        scene: '2d', view: V,
        init(s) { s.seed = 5; s.r = LA.rng(5 * 97); s.n = 0; s.c = range(9, () => [0, 0, 0, 0]); },
        draw(g, s, t) {
          if (!s.locked && s.n < 400) for (let q = 0; q < 2; q++) { const M = market(s.r); s.n++; for (let k = 1; k <= 8; k++) { const a = mine(M, M.pref[0].slice(0, k)), j = a < 0 ? 3 : M.pref[0].indexOf(a); s.c[k][a < 0 ? 3 : j === 0 ? 0 : j < 3 ? 1 : 2]++; } }
          const p = g.panel(.02, .1, .98, .86, { x: [.3, 8.7], y: [0, 1], pad: { l: 58, r: 14, t: 18, b: 36 } }), cs = ['green', 'teal', 'gold', 'red'], n = Math.max(1, s.n);
          [0, .25, .5, .75, 1].forEach(v => { p.line(.3, v, 8.7, v, { c: 'line', w: 1 }); p.text(.3, v, Math.round(v * 100) + '%', { fs: 12, c: 'mut', align: 'right', dx: -8, bg: false }); });
          for (let k = 1; k <= 8; k++) { let y = 0; s.c[k].forEach((v, i) => { const h = v / n; if (h > 0) p.rect(k - .36, y, .72, h, { fill: cs[i], fa: k === s.k ? .85 : .32, c: null, r: 0 }); if (k === s.k && h > .07) p.text(k, y + h / 2, Math.round(h * 100) + '%', { bold: 1, fs: 13, c: 'white', bg: false }); y += h; }); if (k === s.k && s.n) p.rect(k - .4, 0, .8, 1, { c: 'ink', w: 2.5, r: 4 }); p.text(k, 0, k + ' 门', { dy: 16, fs: 13, bold: k === s.k, bg: false }); }
          [['第 1 志愿', 0], ['第 2–3 志愿', 1], ['第 4 志愿以后', 2], ['一门都没分到', 3]].forEach(([n, i]) => { const nw = g.ux < 40, x = nw ? 1.4 + (i % 2) * 5.4 : .4 + i * 3.05, y = nw ? 10.25 - Math.floor(i / 2) * .62 : 9.35; g.rect(x, y, .34, .34, { fill: cs[i], c: null }); g.text(x + .48, y + .17, n, { align: 'left', fs: 14, bold: 1, c: cs[i], bg: false }); });
          g.text(6.25, .9, s.locked ? '猜完再开始模拟' : `你填的志愿数（已模拟 ${s.n} 次）`, { fs: 13, c: 'mut', bg: false });
        },
        info(s) { const c = s.c[s.k], n = Math.max(1, s.n); return `填 ${s.k} 门：拿到第 1 志愿 <b>${fmt(100 * c[0] / n, 0)}%</b>，一门都没有 <b class="${c[3] / n > .2 ? 'no' : 'ok'}">${fmt(100 * c[3] / n, 0)}%</b>`; }
      },
      {
        sec: 'B 抢名额', title: '要不要把保底课排第一',
        g: { q: '第 1 志愿很热门，你觉得抢不到。把更有把握的第 3 志愿挪到第 1 位，结果会更好吗？', o: ['会，先把有把握的占住', '不会，结果只会一样或更差', '看运气，有时更好有时更差'], a: 1, why: '先申请热门课被拒，并不会让你在后面的课里吃亏，因为座位到最后一刻才定。提前申请第 3 志愿，反而可能白白错过前两门。' },
        why: ['上一步定了填几门，这一步定谁排在前面。', '顺序会影响你最后进哪门课，值得认真想一想。', '日常：抢演唱会票时，有人会先挑一个差一点但稳的座位｜研讨课：排志愿前先想清楚自己真正想上哪几门'],
        q: '要不要把"有把握的"放到最前面？',
        body: '同一批人、同一批课，把你的志愿单交两次：一次<b>如实</b>，一次用你选的<b>策略</b>，其余 39 人不变，比较两次结果谁更合你的真实心意。重复几百次，计入三个格子。<br>不管哪种策略，"<b>更好</b>"那一格始终是 0。这个性质叫<b>防策略</b>（strategy-proof）。<br>真正能提高机会的，是让教席把你排得更靠前：满足先修要求、去预备会、按要求写动机信。',
        bodyS: '两个平行世界里，你交了两张不同的志愿单，其余的人和事都一样。一次次重来，数一数"耍聪明"的那个你，有几次过得比老实的那个你好。<br>答案写在画面最左边的格子里：<b>一次也没有</b>。换三种花招都试试。',
        one: '按真实喜好排，耍花招不会更好。', next: '名额的事清楚了。那么多门研讨课，挑哪些填进去？',
        hard: '直觉证明：设如实填报时你被分到第 \\(j\\) 志愿。前 \\(j-1\\) 门在算法结束时都装满了排在你前面的人。改动你的名单，只能改变你申请的先后；可以证明，在学生提出的延迟接受里，任何改动都换不来前 \\(j-1\\) 门中的一门（Dubins 与 Freedman、Roth 在 1980 年代初给出了证明）。',
        note: '这个结论对"课程排序没有平级"的学生提出版本严格成立。系统允许平级，平级如何处理以系统说明为准；官方说明仍然建议如实填报。',
        knobs: [{ type: 'chips', k: 'm', label: '策略', opts: [['third', '把第 3 志愿挪到第 1'], ['drop', '不写第 1 志愿'], ['rev', '整个倒过来']], val: 'third', on(v, s) { s.n = 0; s.w = [0, 0, 0]; s.r = LA.rng(77); } }],
        scene: '2d', view: V,
        init(s) { s.r = LA.rng(77); s.n = 0; s.w = [0, 0, 0]; s.f = []; },
        draw(g, s, t) {
          const F = { third: p => [p[2], p[0], p[1], ...p.slice(3)], drop: p => p.slice(1), rev: p => p.slice().reverse() }[s.m];
          if (!s.locked && s.n < 600) for (let q = 0; q < 2; q++) { const M = market(s.r), T = M.pref[0], lie = F(T), v = a => a < 0 ? 99 : T.indexOf(a), a = v(mine(M, T)), b = v(mine(M, lie)); s.n++; s.w[b < a ? 0 : b === a ? 1 : 2]++; s.last = [T, lie, a, b]; }
          const nm = '甲乙丙丁戊己庚辛', T = s.last || [range(8), F(range(8)), 0, 0], row = (y, ti, li, got, c) => { g.text(.4, y, ti, { align: 'left', bold: 1, fs: 15, c, bg: false }); li.forEach((k, i) => { const x = 3.1 + i * 1.12, hit = !s.locked && got < 99 && T[0].indexOf(k) === got; g.rect(x - .46, y - .4, .92, .8, { fill: hit ? c : 'panel', fa: hit ? .9 : 1, c: hit ? c : 'line', r: 8 }); g.text(x, y, nm[T[0].indexOf(k)], { bold: 1, fs: 16, c: hit ? 'white' : 'ink', bg: false }); }); };
          g.text(6.25, 9.6, '真实喜好：甲 > 乙 > 丙 > … > 辛（最近一次模拟）', { fs: 14, c: 'mut', bg: false });
          row(8.6, '如实填', T[0], T[2], 'green'); row(7.35, '耍策略', T[1], T[3], 'orange'); g.text(6.25, 6.45, '涂色的格子 = 那一次分到的课', { fs: 12.5, c: 'mut', bg: false });
          [['策略更好', 0, 'green'], ['一样', 1, 'gray'], ['策略更差', 2, 'red']].forEach(([n, i, c]) => { const x = .5 + i * 4, h = 3.4 * s.w[i] / Math.max(1, s.n); g.rect(x, 1.35, 3.5, 4.45, { fill: 'panel', c: 'line', r: 12 }); g.rect(x + .2, 1.55, 3.1, h, { fill: c, fa: .35, c: null, r: 6 }); g.text(x + 1.75, 5.35, n, { bold: 1, fs: 16, c, bg: false }); g.text(x + 1.75, 3.3, s.locked ? '?' : String(s.w[i]), { bold: 1, fs: 38, c, bg: false }); });
          g.text(6.25, .75, s.locked ? '猜完再开始模拟' : `已比较 ${s.n} 次`, { fs: 13, c: 'mut', bg: false });
        },
        info: s => `更好 <b>${s.w[0]}</b> 次，一样 ${s.w[1]} 次，更差 <b class="no">${s.w[2]}</b> 次`
      },
      {
        sec: 'C 选题', title: '挑课：先过门槛，再打分',
        why: ['上一步：要多填，但只填满足条件的。', '先用硬条件筛掉，再用权重比较剩下的，决定就说得清理由。', '日常：租房先看预算，再比通勤和采光｜研讨课：不满足先修要求，分到了也可能被教师移除'],
        q: '那么多门研讨课，挑哪些填？',
        body: '分两步：<br>① <b>硬条件</b>（先修要求、授课语言、预备会要求）：不满足就划掉，分数再高也没用。<br>② <b>软条件</b>：给每项打 1–5 分，乘上权重再相加：\\[S=w_1s_1+w_2s_2+w_3s_3\\]画面中五门课是自编的。拖动三个权重，名次会变；划掉的那门永远不参与排名。<br>权重没有标准答案，它逼你说清楚"<b>我这学期最看重什么</b>"。',
        bodyS: '像挑餐厅：对花生过敏的人，先划掉所有花生菜，再在剩下的里比好吃、比远近。<br>灰色划掉的那门课兴趣分打了满分，可是你没学过它要求的先修课。先承认这一点，再拖三个旋钮，看其余几门怎么<b>换位置</b>。',
        one: '硬条件先筛，软条件加权。', next: '课选好了，教席给了一个大方向。题目多大才写得完？',
        ex: { q: '权重：兴趣 5、基础 3、和毕业论文的关系 2。某课三项得分 4、2、5。总分是多少？', s: ['\\(5\\times4=20\\)', '\\(3\\times2=6\\)', '\\(2\\times5=10\\)', '相加：\\(20+6+10=36\\)'], a: '36 分（满分是 \\((5+3+2)\\times5=50\\)）' },
        knobs: [{ k: 'w1', label: '兴趣', min: 0, max: 5, step: 1, val: 4 }, { k: 'w2', label: '已有基础', min: 0, max: 5, step: 1, val: 2 }, { k: 'w3', label: '和毕业论文相关', min: 0, max: 5, step: 1, val: 2 }],
        scene: '2d', view: V,
        init(s) { s.D = [['抓取与操作', [4, 3, 5], 1], ['三维世界模型', [5, 2, 3], 1], ['可穿戴机器人', [3, 2, 1], 1], ['实时系统安全', [2, 5, 2], 1], ['量子软件', [5, 1, 1], 0]]; s.y = s.D.map((_, i) => 6.7 - i * 1.35); },
        draw(g, s, t, dt) {
          const w = [s.w1, s.w2, s.w3], S = s.D.map(d => LA.dot(w, d[1])), mx = Math.max(1, LA.sum(w) * 5), ord = range(5).sort((a, b) => (s.D[b][2] - s.D[a][2]) || S[b] - S[a] || a - b), cs = ['red', 'blue', 'green']; s.S = S; s.ord = ord;
          ['课程', '硬条件', '兴趣', '基础', '相关', '加权总分'].forEach((n, i) => g.text([.4, 3.7, 5, 5.9, 6.8, 7.7][i], 8.75, n, { align: i === 0 || i === 5 ? 'left' : 'center', bold: 1, fs: 14, c: i > 1 && i < 5 ? cs[i - 2] : 'mut', bg: false }));
          g.text(5.9, 9.4, `权重 ${w.join(' : ')}`, { bold: 1, fs: 14, bg: false });
          s.D.forEach((d, i) => { const r = ord.indexOf(i), ty = 7.4 - r * 1.42; s.y[i] += (ty - s.y[i]) * Math.min(1, (dt || 0) * 8 + (t < .05 ? 1 : 0)); const y = s.y[i], ok = d[2];
            g.rect(.2, y - .58, 12.1, 1.16, { fill: ok ? 'panel' : 'line', fa: ok ? .9 : .3, c: r === 0 && ok ? 'teal' : 'line', w: r === 0 && ok ? 3 : 1.2, r: 10 });
            g.text(.45, y, d[0], { align: 'left', bold: 1, fs: 15, c: ok ? 'ink' : 'gray', bg: false }); if (!ok) g.line(.4, y, 2.3, y, { c: 'red', w: 2.5 }); g.text(3.7, y, ok ? '✓' : '✗ 缺先修', { bold: 1, fs: ok ? 17 : 13, c: ok ? 'green' : 'red', bg: false });
            d[1].forEach((v, j) => g.text(5 + j * .9, y, v, { bold: 1, fs: 16, c: ok ? cs[j] : 'gray', bg: false }));
            if (ok) { let x = 7.7; d[1].forEach((v, j) => { const L0 = w[j] * v / mx * 3.6; if (L0 > 0) g.rect(x, y - .27, L0, .54, { fill: cs[j], fa: .6, c: null, r: 0 }); x += L0; }); g.text(x + .15, y, S[i], { align: 'left', bold: 1, fs: 16, bg: false }); } else g.text(7.7, y, '不参与排名', { align: 'left', fs: 13, c: 'gray', bg: false }); });
        },
        info(s) { if (!s.S) return ''; const b = s.ord[0], d = s.D[b]; return `第一名：<b>${d[0]}</b>，${[s.w1, s.w2, s.w3].map((w, i) => w + '×' + d[1][i]).join(' + ')} = <b>${s.S[b]}</b>`; }
      },
      {
        sec: 'C 选题', title: '题目要多大才合适',
        g: { q: '论文只有十来页。里面能认真比较多少篇论文？', o: ['五六十篇', '三四十篇', '十几篇'], a: 2, why: '能用来比较的正文常常只有五六页，每篇给三分之一页左右，也就十几篇。题目太大，只剩"谁做了什么"的流水账，所以要先收窄。' },
        q: '题目多大才写得完？',
        body: '先算容量：设正文中有 \\(P\\) 页用来综述和比较，每篇重点论文占 \\(p\\) 页，那么能认真写的篇数约为\\[n\\approx P/p\\]例如 5 页、每篇 1/3 页，约 15 篇。<br>再加<b>限定词</b>把候选论文收窄到这个量级：对象（透明物体）、方法（学习型）、条件（真机实验）、时间、是否公开数据。每加一个条件，画面里就暗掉一批点。<br>收窄后的题目要能写成一句话，而且一眼看得出<b>比较什么</b>。',
        bodyS: '相机的镜头：拉得太远，什么都在画面里，什么都看不清；推得太近，只剩一根头发。<br>画面里 400 个点是 400 篇（虚构的）论文。点亮上面的限定词，看还剩多少个点。指针落进<b>绿色区间</b>，就是一篇 10 页论文装得下的量。',
        one: '用限定词把题目收窄到十几篇重点论文。', next: '题目定了。什么时候该做什么，才不会撞上截止日期？',
        ex: { q: '论文上限 12 页，其中引言、背景、结论、图表等占 6 页。每篇重点论文打算写 0.4 页。能认真比较几篇？', s: ['留给综述和比较：\\(12-6=6\\) 页', '\\(6\\div0.4=15\\)'], a: '约 15 篇' },
        note: '绿色区间 10–25 篇是按页数估出来的经验范围，不是官方要求。画面里 400 篇和它们的属性是随机生成的。',
        drag: '点画面上方的限定词，点亮或熄灭',
        scene: '2d', view: V,
        init(s) { const r = LA.rng(21), p = [.3, .6, .42, .45, .4]; s.F = range(400, () => p.map(q => r() < q)); s.on = [0, 1, 0, 0, 0]; s.a = Array(400).fill(1); s.nm = ['透明物体', '学习型方法', '真机实验', '2021 年以后', '数据公开']; },
        tap(g, s, p) { for (let i = 0; i < 5; i++) if (L.hit(p, .3 + i * 2.42, 8.6, 2.25, .85)) s.on[i] = +!s.on[i]; },
        draw(g, s, t, dt) {
          s.nm.forEach((n, i) => L.btn(g, .3 + i * 2.42, g.ux < 40 ? 8.45 : 8.6, 2.25, g.ux < 40 ? 1.15 : .85, (s.on[i] ? '✓ ' : '+ ') + (g.ux < 40 ? ['透明\n物体', '学习型\n方法', '真机\n实验', '2021\n年以后', '数据\n公开'][i] : n), { on: s.on[i], fs: g.ux < 40 ? 12 : 14 }));
          let n = 0; s.F.forEach((f, i) => { const ok = f.every((v, j) => !s.on[j] || v); n += ok; s.a[i] += ((ok ? 1 : .1) - s.a[i]) * Math.min(1, (dt || 0) * 8); const x = .55 + (i % 40) * .292, y = 8 - Math.floor(i / 40) * .46; g.dot(x, y, { r: ok ? 5 : 4, c: ok ? 'teal' : 'gray', a: s.a[i] }); }); s.n = n; if (s.locked) return;
          const X = v => .8 + Math.log10(Math.max(1, v)) / Math.log10(400) * 10.9, y = 1.9; g.rect(X(1), y, X(10) - X(1), .5, { fill: 'gold', fa: .3, c: null, r: 0 }); g.rect(X(10), y, X(25) - X(10), .5, { fill: 'green', fa: .5, c: null, r: 0 }); g.rect(X(25), y, X(400) - X(25), .5, { fill: 'red', fa: .22, c: null, r: 0 });
          g.text(X(3.2), y - .3, '太窄：没得比', { fs: 13, c: 'gold', bold: 1, bg: false }); g.text(X(16), y - .3, '合适', { fs: 13, c: 'green', bold: 1, bg: false }); g.text(X(100), y - .3, '太宽：写不深', { fs: 13, c: 'red', bold: 1, bg: false });
          s.x = s.x == null ? X(n) : s.x + (X(n) - s.x) * Math.min(1, (dt || 0) * 8); g.arrow(s.x, y + 1.15, s.x, y + .52, { w: 4 }); g.text(s.x, y + 1.15, n + ' 篇', { bold: 1, fs: 19, dy: -13 });
          g.text(6.25, .85, '题目：' + (s.on[3] ? '近五年' : '') + (s.on[1] ? '学习型' : '各种') + '方法抓取' + (s.on[0] ? '透明物体' : '各类物体') + '的比较' + (s.on[2] ? '（只看真机实验）' : ''), { bold: 1, fs: 16, tag: true });
        },
        info: s => `剩 <b>${s.n}</b> 篇。如果有 5 页可写，每篇约 ${s.n ? fmt(5 / s.n, 2) : '—'} 页${s.n > 25 ? ' <span class="no">太挤</span>' : s.n < 10 ? ' <span class="no">材料偏少</span>' : ' <span class="ok">写得开</span>'}`
      },
      {
        sec: 'D 排期', title: '从截止日往回排',
        why: ['上一步：题目和篇数定了，工作量就能估了。', '从终点倒推，才看得出"最晚什么时候必须开工"。', '日常：赶飞机，从起飞时间往回算出门时间｜研讨课：论文、幻灯片、报告日各有期限，先问清楚，再倒推'],
        q: '什么时候该做什么？',
        body: '把每件事画成一根条，<b>从截止日向左</b>一根接一根地排，每根的右端贴着下一根的左端。第一根的左端就是<b>最晚开工日</b>。<br>拖动每根条左端的圆点改变它的长度；拖动红色圆点改变截止日。刻度 0 是开学，2 表示第 2 周末，负数是假期。题目通常在上学期末就给出，假期可以先完成"找文献"。<br>最后留 1–2 周<b>缓冲</b>：导师的反馈、生病、格式问题，总会来一样。',
        bodyS: '像穿一串珠子，先把最后一颗系在截止日那根钉子上，再一颗一颗往回穿。穿到头，手停在哪一周，那一周就<b>必须开工</b>。<br>把"写初稿"拉长一周看看，它前面的几颗珠子都会往左移。如果最左边移到了开学之前，就说明假期里得先动手。',
        one: '截止日减去所有工期和缓冲，就是最晚开工日。', next: '计划有了，第一件真正的工作是读论文。怎样读才不会读一篇忘一篇？下一章。',
        ex: { q: '截止日在第 14 周末。找文献 2 周、精读 3 周、比较 1.5 周、初稿 3 周、修改 1.5 周、缓冲 1 周，依次进行。最晚第几周开工？', s: ['总工期：\\(2+3+1.5+3+1.5+1=12\\) 周', '\\(14-12=2\\)'], a: '最晚在开学后 2 周动手，也就是第 2 周末、第 3 周一开始' },
        mis: '"先把文献全读完再写"——读和写可以重叠：读到第三篇就可以开始填比较表，表格就是论文的骨架。',
        note: '有的教席先报告后交论文，有的反过来，还常有初稿或互评的中间期限。以你的教席为准，把那些日期也钉上去。',
        drag: '拖每根条左端的圆点改工期，拖红点改截止日',
        scene: '2d', view: V,
        init(s) { s.T = [['找文献', 2, 'teal'], ['精读', 3, 'blue'], ['比较矩阵', 1.5, 'purple'], ['写初稿', 3, 'gold'], ['修改和格式', 1.5, 'orange'], ['缓冲', 1, 'gray']].map(a => a.slice()); s.end = 14; s.h = s.T.map(() => [0, 0]); s.e = [0, 0]; },
        draw(g, s, t) {
          const x0 = 2.7, k = 9.5 / 21, X = w => x0 + (w + 6) * k, W = x => (x - x0) / k - 6, r2 = v => Math.round(v * 2) / 2;
          for (let w = -6; w <= 15; w++) { g.line(X(w), 1.7, X(w), 9, { c: w === 0 ? 'ink' : 'line', w: w === 0 ? 2 : 1 }); if (w % 2 === 0) g.text(X(w), 9.25, w, { fs: 12, c: 'mut', bg: false }); }
          g.rect(X(-6), 1.7, X(0) - X(-6), 7.3, { fill: 'sky', fa: .12, c: null, r: 0 }); g.text(X(-3), 9.7, '假期', { fs: 13, bold: 1, c: 'blue', bg: false }); g.text(X(7.5), 9.7, '开学后过了几周', { fs: 13, bold: 1, c: 'mut', bg: false });
          let e = s.end; const st = []; for (let i = s.T.length - 1; i >= 0; i--) { st[i] = [e - s.T[i][1], e]; e -= s.T[i][1]; } s.start = e;
          s.T.forEach(([n, d, c], i) => { const y = 7.85 - i * 1.05, a = Math.max(-6, st[i][0]), b = Math.max(-6, st[i][1]), q = seg(t, (5 - i) * .3, (5 - i) * .3 + .5); g.text(2.5, y + .35, n, { align: 'right', bold: 1, fs: 14, c, bg: false }); g.rect(X(b) - (X(b) - X(a)) * q, y, Math.max(.01, (X(b) - X(a)) * q), .7, { fill: c, fa: .4, c, r: 6 }); g.text(X(b) + .15, y + .35, d + ' 周', { fs: 13, bold: 1, c, align: 'left', a: q }); if (i < 5) g.line(X(b), y, X(b), y - .35, { c: 'mut', w: 1.5, dash: true }); });
          s.T.forEach((T, i) => { const p = s.h[i]; p[0] = X(Math.max(-6, st[i][0])); p[1] = 7.85 - i * 1.05 + .35; g.handle('b' + i, p, { c: T[2], r: 7, lockY: true, min: [X(-6), 0], max: [X(st[i][1] - .5), 9], on: v => { T[1] = Math.max(.5, r2(st[i][1] - W(v[0]))); } }); });
          g.line(X(s.end), 1.7, X(s.end), 9, { c: 'red', w: 3 }); s.e[0] = X(s.end); s.e[1] = 1.7; g.handle('e', s.e, { c: 'red', r: 9, lockY: true, min: [X(4), 0], max: [X(15), 9], label: '截止日', dy: 24, on: v => { s.end = r2(W(v[0])); } });
          const q = Math.max(-6, e), late = e < 0; g.arrow(X(q), 1.35, X(q), 1.85, { c: late ? 'red' : 'green', w: 3 }); g.text(X(q), .95, e <= -6 ? '假期也不够' : `最晚开工：${e === 0 ? '开学当天' : (late ? '开学前 ' : '开学后 ') + fmt(Math.abs(e), 1) + ' 周'}`, { bold: 1, fs: 15, c: late ? 'red' : 'green', align: X(q) < 4.3 ? 'left' : 'center' });
        },
        info: s => `总工期 ${s.T.map(x => x[1]).join(' + ')} = <b>${LA.sum(s.T.map(x => x[1]))}</b> 周；${s.end} − ${LA.sum(s.T.map(x => x[1]))} = <b>${fmt(s.end - LA.sum(s.T.map(x => x[1])), 1)}</b>`
      }
    ],
    quiz: [
      { q: 'IN2107 的成绩由什么组成？', o: ['期末笔试 100%', '论文 70%，报告 30%', '论文 50%，报告加讨论 50%', '只有报告，论文不评分'], a: 2, e: '官方描述：书面部分（7–14 页）和报告加讨论（30–60 分钟），权重 50/50。没有笔试。' },
      { q: '第 1 轮你被课 X"暂留"。这意味着什么？', o: ['已经录取，可以放心关网页了', '还没定，之后仍可能被挤掉', '你不能再被别的课录取', 'X 还有空位'], a: 1, e: '暂留只是先占着位子：后面有 X 更想要的人申请，你就会被挤出来。延迟接受的关键就在"延迟"：每一轮都重新比较，直到没有人再申请，暂留才变成录取。' },
      { q: '关于志愿单，哪种做法最好？', o: ['愿意上的课都填，按真实喜好排', '只填最想去的一门，表示决心', '把有把握的课排第一，占住位子', '抢在系统开放的第一分钟提交'], a: 0, e: '多填不影响前面的志愿；谎报顺序不会更好；算法不看提交先后，早一分钟晚一天没有区别。填之前先确认自己满足先修要求。' },
      { q: '匹配结果出来后，你不想去分到的课。应该？', o: ['什么都不做，不去就等于退出', '等第一次课时当面说', '尽早告诉教师，并在规定期限前退出', '在 TUMonline 里换到别的课'], a: 2, e: '说明站写明：没有在教师规定的期限前退出，会按 5,0 记分。教师及早知道，也能把名额给别人。' },
      { q: '下面哪个题目最适合写成 10 页的比较综述？', o: ['深度学习在机器人抓取中的各种应用与发展', '机器人抓取从 1980 年代一直到今天的发展史', '某一篇论文里损失函数每一项的来历和推导', '2021 年后学习型方法抓透明物体的真机比较'], a: 3, e: '它限定了时间、方法、对象和证据类型，并且说清了要比较什么。"深度学习的各种应用"和"抓取发展史"太宽，只推导一个损失函数又太窄。' },
      { q: '截止日在第 12 周末，总工期（含缓冲）13 周。结论是？', o: ['第 1 周开工正好', '开学前 1 周就要开工', '来得及，把缓冲压掉就行了', '第 13 周开工'], a: 1, e: '12 − 13 = −1，负数表示开学前。先砍掉缓冲是最危险的做法，因为意外总会来。' }
    ],
    drills: [
      { q: '材料：三门课各 1 个名额。甲的志愿 P、Q、R；乙的志愿 P、R、Q；你的志愿 P、Q、R。课程排序：P：乙、甲、你；Q：你、甲、乙；R：甲、乙、你。动手推演延迟接受，写出每一轮谁申请、谁被拒，以及最后的结果。', en: "Three courses have one place each. Student A ranks P, Q, R; student B ranks P, R, Q; you rank P, Q, R. The courses rank the students as follows: P: B, A, you; Q: you, A, B; R: A, B, you. Carry out the deferred acceptance algorithm by hand: state for every round who applies and who is rejected, and give the final matching.", s: ['第 1 轮：三人都申请 P。P 的排序是乙、甲、你，只留乙，拒绝甲和你。', '第 2 轮：甲申请 Q，你也申请 Q。Q 的排序是你、甲、乙，留你，拒绝甲。', '第 3 轮：甲申请 R，R 空着，留甲。没有人再申请，结束。', '检查稳定：你更想要 P，但 P 更想要乙；甲更想要 P 和 Q，但 P 更想要乙，Q 更想要你。没有"双方都想换"的组合。'], a: '乙 → P，你 → Q，甲 → R' },
      { q: '材料：同学写给教师的邮件："老师好，我对您的课很感兴趣，请问还有名额吗？谢谢。"这是一封剩余名额申请信。指出它缺什么，并改写。', en: "A fellow student writes to a lecturer: \"Dear Professor, I am very interested in your course. Are there still places available? Thank you.\" This is an application for a remaining place. State what is missing, and rewrite the email.", s: ['缺：课程名和编号、你是谁（专业、学期）、为什么是这门课、你满足先修要求的证据、明确的请求。', '说明站提到，匹配后可以直接联系还有空位的课。教师会同时收到很多封，要让他 30 秒内能判断。', '控制在 6–8 句，一段说背景，一段说动机，一句说请求。'], a: '参考改写：主题写"剩余名额申请：Master-Seminar XYZ (IN2107)"。正文：我是 RCI 硕士第 1 学期学生。在匹配中没有分到研讨课，看到贵课仍有空位，想申请一个名额。我修过机器学习和计算机视觉，本科论文做过深度图去噪，和贵课"三维感知"的方向直接相关。我可以参加所有见面日期。如果需要成绩单或动机信，我马上发送。期待您的答复。' },
      { q: '材料：导师给的方向是"触觉在机器人中的应用"。论文上限 10 页。把它收窄成一句题目，并估算重点论文篇数。', en: "Your supervisor gives you the research direction \"applications of tactile sensing in robotics\". The paper is limited to 10 pages. Narrow the direction down to a one-sentence topic and estimate the number of key papers.", s: ['加限定词：任务（抓取时防止打滑）、方法（学习型）、对比维度（有触觉和没有触觉）、证据（真机）。', '写成一句话：比较什么、在什么条件下、用什么标准。', '估算：假设综述和比较占 5 页，每篇 1/3 页，\\(5\\div\\frac13=15\\) 篇。'], a: '参考：题目"加入触觉能不能减少抓取打滑：学习型方法在真机上的比较"，约 15 篇重点论文。你的答案不同也可以，检查三件事：有没有边界、有没有比较、装不装得下。' },
      { q: '材料：论文截止日是第 13 周末，报告在第 11 周末。你的估计：找文献 2 周、精读 3 周、比较 1 周、初稿 3 周、修改 1 周、缓冲 1 周；幻灯片和排练另需 1.5 周，必须在报告前完成，而且要等"比较"做完才能开始。每周只能专心做一件事。最晚什么时候开工？', en: "The seminar paper is due at the end of week 13 and the talk is at the end of week 11. Your estimate: 2 weeks for finding literature, 3 weeks for close reading, 1 week for comparison, 3 weeks for the first draft, 1 week for revision, and 1 week of buffer. Slides and rehearsal need another 1.5 weeks; they must be finished before the talk and cannot start until the comparison is done. You can concentrate on only one task per week. Determine the latest time at which you have to start.", s: ['论文链条共 \\(2+3+1+3+1+1=11\\) 周，加上报告准备 1.5 周，总共 12.5 周。', '每周只做一件事，所有工作排成一条线，到第 13 周末结束：\\(13-12.5=0.5\\)。', '再检查报告：前三项结束于 \\(0.5+6=6.5\\) 周。报告准备最晚从 \\(11-1.5=9.5\\) 周开始，可以先写 3 周初稿（6.5 到 9.5），再准备报告（9.5 到 11），然后修改和缓冲（11 到 13），刚好排满。'], a: '最晚在第 0.5 周，也就是开学那一周的中间就要开工；一点余地都没有，更稳妥的做法是假期先找文献' }
    ],
    summary: [
      { t: '两半成绩', d: '论文 7–14 页，报告加讨论 30–60 分钟；参与别人的讨论也算', f: 'G=0.5\\,G_{\\text{论文}}+0.5\\,G_{\\text{报告}}' },
      { t: '时间预算', d: '150 小时 = 到场 30 + 自习 120', f: '\\text{每周}=120/\\text{周数}' },
      { t: '五个阶段', d: '查课程 → 预备会 → 排志愿 → 出结果 → 定题目；日期每学期查' },
      { t: '延迟接受', d: '申请最高志愿，课程暂留最优的，最后才算数。如实填、多填' },
      { t: '收窄题目', d: '用限定词收到十几篇重点论文', f: 'n\\approx P/p' },
      { t: '倒推排期', d: '截止日减去工期和缓冲，得到最晚开工日' }
    ],
    read: [
      { b: 'craft', s: '第 1 章 1.1–1.2 节', t: '看怎样把一个兴趣收窄成题目，再变成研究问题' }
    ]
  });
})();
