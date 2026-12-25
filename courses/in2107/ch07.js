/* IN2107 第 7 章：做报告。取舍内容、故事线、幻灯片、图、字号、时间、排练、紧张、英德句式 */
(function () {
  const { seg, fmt, clamp, lerp, range } = LA, L = LIB_in2107, V = { x: [0, 12.5], y: [0, 10] };
  const KS = Object.keys(L.M).filter(k => L.M[k].f != null);
  const btns = (g, s, N, x, w, y0, h, gap) => N.forEach(([n, d], i) => { const y = y0 - i * (h + gap), on = s.on[i]; g.rect(x, y, w, h, { fill: on ? 'green' : 'panel', fa: on ? .14 : 1, c: on ? 'green' : 'line', w: on ? 2.8 : 1.6, r: 11 }); g.text(x + .3, y + h * .66, `${on ? '✓ ' : ''}${n}`, { align: 'left', bold: 1, fs: 15, c: on ? 'green' : 'ink', bg: false, max: (w - .4) * g.ux }); g.text(x + .3, y + h * .27, d, { align: 'left', fs: 12, c: 'mut', bg: false, max: (w - .4) * g.ux }); });
  const tapB = (s, n, p, x, w, y0, h, gap) => { for (let i = 0; i < n; i++) if (L.hit(p, x, y0 - i * (h + gap), w, h)) s.on[i] = +!s.on[i]; };

  RCI.chapter(7, {
    title: '做报告', en: 'Giving the Talk',
    intro: { need: '第 5 章的研究问题和比较结论。没有演讲经验也可以。', goals: ['在限定时间里选出该讲和不该讲的内容', '排出一条前后相扣的故事线，每页一句结论配一张图', '按最后一排的距离算出字号，把图改到一眼能懂', '分配报告和讨论的时间，并准备好超时的对策', '用呼吸、开场白和现成句式稳住前两分钟'] },
    steps: [
      {
        sec: 'A 故事线', title: '报告的任务：让人想读论文',
        why: ['论文写完了，另一半分数来自报告和讨论。', '听众和读者不一样：只听一遍，不能回翻。', '日常：给朋友讲一部看过的电影，十分钟怎么讲｜研讨课：报告之后是讨论，问题由听众来提'],
        g: { q: '报告有 20 分钟。把读过的 14 篇论文逐篇讲清做法和结果，大约用掉多久？', o: ['十几分钟，大半场没了', '三四分钟，开个头而已', '七八分钟，不到一半'], a: 0, why: '每篇哪怕只讲一分钟，14 篇就是 14 分钟，还只回答了"有哪几类"。听众没法回翻，所以先定他们该带走什么，再挑内容。' },
        q: '一篇综述，怎么变成一场报告？',
        body: '先写下听众走出教室时应该<b>答得出</b>的几个问题，再为每个问题选最少的内容。<br>左边是候选内容和所需分钟数，点一下装进右边的时间桶。目标：五盏灯全亮，桶不溢出。<br>网络结构细节、公式推导、完整历史通常不放进主线，做成<b>备用页</b>，有人问再翻出来。<br>对你最珍贵的内容（花了三天才读懂的那个证明）往往是第一个该拿掉的。报告时长以你的教席为准，官方只给出报告加讨论共 30–60 分钟。',
        bodyS: '收拾一个随身小包去旅行。护照、手机、钱包必须带；那本厚书虽然是你最爱的，装进去拉链就拉不上了。<br>一件件点进桶里，看水位线。<b>五盏灯都亮、水没溢出来</b>，就可以出发。那本厚书，放进备用箱。先试着只装那本厚书，看看能亮几盏灯；再把它拿出来，同样的空间能换回多少东西。',
        one: '先定听众要带走的答案，再选内容，其余做备用页。', next: '内容选好了，按什么顺序讲？',
        note: '分钟数是练习用的估计。',
        drag: '点左边的内容，装进或取出',
        knobs: [{ k: 'T', label: '报告时长', min: 10, max: 40, step: 1, val: 20, unit: ' 分钟' }],
        scene: '2d', view: V,
        init(s) { s.N = [['玻璃杯抓取失败的例子', 2, 0], ['三类方法的总览图', 3, 1], ['每类挑一个代表讲原理', 6, 1], ['统一评测上的对比', 3, 2], ['精度和速度怎么取舍', 3, 3], ['局限和研究空白', 2, 4], ['14 篇论文逐篇介绍', 14, 1], ['隐式场的公式推导', 7, -1], ['深度相机的发展史', 4, -1]]; s.Q = ['为什么难？', '有哪几类？', '谁更好？', '该选谁？', '还缺什么？']; s.on = [1, 0, 0, 0, 0, 0, 1, 0, 0]; s.C = ['red', 'blue', 'blue', 'purple', 'green', 'orange', 'gray', 'gray', 'gray']; },
        tap(g, s, p) { tapB(s, 9, p, .3, 5.2, 8.65, .84, .16); },
        draw(g, s, t) {
          if (s.locked) { g.rect(1.2, 3, 3.6, 4.8, { fill: 'panel', c: 'ink', w: 2, r: 10 }); range(7, j => g.line(1.7, 7 - j * .55, j % 3 === 2 ? 3.4 : 4.3, 7 - j * .55, { c: 'line', w: 4 })); g.text(3, 2.3, '读过的论文：14 篇', { bold: 1, fs: 17, bg: false }); g.arrow(5.1, 5.4, 7.2, 5.4, { c: 'mut', w: 4 }); g.text(6.15, 6.2, '？', { bold: 1, fs: 32, c: 'mut', bg: false }); g.rect(7.5, 3.8, 4.4, 3.2, { fill: 'panel', c: 'ink', w: 3, r: 6 }); g.text(9.7, 2.3, '报告：20 分钟', { bold: 1, fs: 17, bg: false }); return; }
          s.N.forEach(([n, m], i) => { const y = 8.65 - i, on = s.on[i]; g.rect(.3, y, 5.2, .84, { fill: on ? s.C[i] : 'panel', fa: on ? .18 : 1, c: on ? s.C[i] : 'line', w: on ? 2.8 : 1.5, r: 10 }); g.text(.6, y + .42, n, { align: 'left', bold: on, fs: g.ux < 40 ? 12.5 : 15, bg: false, max: 3.9 * g.ux }); g.text(5.25, y + .42, m + ' 分', { align: 'right', bold: 1, fs: g.ux < 40 ? 12 : 14, c: on ? s.C[i] : 'mut', bg: false }); });
          const S = s.N.reduce((a, n, i) => a + n[1] * s.on[i], 0), H = 7.6, k = H / Math.max(40, S), over = S > s.T; s.S = S; g.rect(6.3, .7, 2.3, H, { fill: 'line', fa: .25, c: 'ink', w: 2, r: 6 }); let y = .7; s.N.forEach(([n, m], i) => { if (!s.on[i]) return; g.rect(6.38, y + .02, 2.14, m * k - .04, { fill: s.C[i], fa: .55, c: null, r: 4 }); y += m * k; }); g.line(6.05, .7 + s.T * k, 8.85, .7 + s.T * k, { c: over ? 'red' : 'green', w: 4 }); g.text(7.45, 8.75, `${S} / ${s.T} 分钟`, { bold: 1, fs: 18, c: over ? 'red' : 'green', bg: false }); if (over) g.text(7.45, 9.3, '溢出', { bold: 1, fs: 14, c: 'red', bg: false });
          const lit = s.Q.map((_, q) => s.N.some((n, i) => s.on[i] && n[2] === q)); s.lit = lit.filter(Boolean).length; if (!s.locked) g.text(10.75, 9.2, '听众答得出吗', { bold: 1, fs: 15, bg: false }); s.Q.forEach((q, i) => { if (s.locked) return; const y = 7.9 - i * 1.55, on = lit[i] && !s.locked; g.rect(9.3, y - .5, 2.9, 1.05, { fill: on ? 'gold' : 'panel', fa: on ? .25 : 1, c: on ? 'gold' : 'line', w: on ? 3 : 1.5, r: 24 }); g.text(10.75, y + .02, q, { bold: on, fs: 16, c: on ? 'ink' : 'gray', bg: false }); }); if (!s.locked && s.lit === 5 && !over) g.text(10.75, .85, '可以出发了', { bold: 1, fs: 17, c: 'green', bg: false });
        },
        info: s => `用时 ${s.S || 0} 分钟，亮灯 ${s.lit || 0} / 5。${s.on && s.on[6] ? '<b class="no">逐篇介绍一项就占了 14 分钟，只回答了一个问题。</b>' : ''}`
      },
      {
        sec: 'A 故事线', title: '故事线：每页的问题，由下一页回答',
        why: ['上一步选好了内容，散着讲还是会让人走神。', '前一页留下的问题正好由后一页回答，听众就会一直跟着你。', '日常：连续剧每集结尾都留个悬念｜研讨课：过渡句写不出来，通常是顺序不对'],
        q: '选好的内容，按什么顺序讲？',
        body: '各页之间的先后关系叫<b>故事线</b>（storyline）。给每一页写两样东西：<b>这一页的结论</b>，和听完后<b>自然会冒出来的问题</b>。如果下一页正好回答它，两页就扣上了。<br>拖动画面里的六张卡片。相邻两张扣上时，中间出现绿色的问题；扣不上，是红色的断口。<br>常用的骨架：<b>麻烦 → 原因 → 有哪些办法 → 谁更好 → 该怎么选 → 还缺什么</b>。<br>不需要单独一页"报告结构"念目录；说一句"我会比较三条路，最后告诉你怎么选"就够了。',
        bodyS: '多米诺骨牌：前一张倒下，正好推到后一张，一路响到底。中间错开一张，就<b>断在那里</b>，听众的注意力也停在那里。<br>拖动六张卡片，把红色断口一个个接上。每接好一处，中间就长出一句话，那就是你上台时要说的过渡句。右边那条线是台下的注意力，断一处，它就往左掉一截。',
        one: '每页留一个问题，下一页回答它。', next: '顺序定了，每一页上放什么？',
        drag: '拖左边的圆点，调整顺序',
        knobs: [{ type: 'button', label: '看参考顺序', on(s) { s.o.ord = [0, 1, 2, 3, 4, 5]; } }],
        scene: '2d', view: V,
        init(s) { s.T = [['机器人把玻璃杯碰倒了（10 秒视频）', '为什么抓不住？', 'red'], ['深度相机看穿玻璃，读到的是背后的墙', '有什么补救办法？', 'orange'], ['三条路：直接检测、补全深度、重建形状', '哪条路更好？', 'blue'], ['同一评测：重建最准，直接检测最快', '那我该选哪条？', 'purple'], ['要精度选 H，要实时选 I', '还有什么没解决？', 'green'], ['堆叠和触觉还缺可比的数据', '', 'teal']]; },
        draw(g, s, t) {
          const H = 1.02, gap = .58; s.o = L.sort(g, s, 'q', 6, { x: .3, y: 9.65, w: 8.6, h: H, gap, init: [3, 0, 2, 5, 1, 4], hc: i => s.T[i][2], draw: (i, r, x, y, on) => { const c = s.T[i][2]; g.rect(x, y, 8.6, H, { fill: c, fa: on ? .28 : .12, c, w: on ? 3 : 2, r: 11 }); g.text(x + .85, y + H / 2, `${r + 1}　${s.T[i][0]}`, { align: 'left', bold: 1, fs: 16.5, bg: false, max: 7.6 * g.ux }); } }); let n = 0;
          for (let r = 0; r < 5; r++) { const a = s.o.ord[r], b = s.o.ord[r + 1], ok = b === a + 1, y = 9.65 - (r + 1) * (H + gap) + gap / 2; n += ok; g.arrow(4.2, y + .26, 4.2, y - .26, { c: ok ? 'green' : 'red', w: ok ? 4 : 2 }); g.text(4.55, y, ok ? `"${s.T[a][1]}"` : a === 5 ? '已经收尾了，后面还在讲' : `"${s.T[a][1]}"　没人回答`, { align: 'left', bold: 1, fs: 14, c: ok ? 'green' : 'red', bg: false }); }
          s.n = n; const X = 10.75; g.text(X, 9.0, '听众的注意力', { bold: 1, fs: 15, bg: false }); let a = .9; const P = [[a, 8.4]]; for (let r = 0; r < 5; r++) { a = s.o.ord[r + 1] === s.o.ord[r] + 1 ? Math.min(1, a + .1) : Math.max(.1, a - .22); P.push([a, 8.4 - (r + 1) * 1.45]); } g.line(9.5, 1, 9.5, 8.6, { c: 'line', w: 1 }); g.line(12.1, 1, 12.1, 8.6, { c: 'line', w: 1 }); g.path(P.map(([a, y]) => [9.5 + a * 2.6, y]), { c: n === 5 ? 'green' : 'red', w: 4 }); P.forEach(([a, y]) => g.dot(9.5 + a * 2.6, y, { r: 6, c: n === 5 ? 'green' : 'red' })); g.text(9.5, .65, '走神', { fs: 12.5, c: 'mut', bg: false }); g.text(12, .65, '跟着你', { fs: 12.5, c: 'mut', bg: false });
        },
        info: s => `扣上 ${s.n || 0} / 5 处。右边的曲线是示意：每个断口让听众掉一截。`
      },
      {
        sec: 'B 幻灯片', title: '幻灯片的标题写什么',
        g: { q: '一页幻灯片的标题，哪种更好？', o: ['实验结果', '先重建形状最准，其中 I 能实时', '第 4.2 节：各方法在统一评测上的成功率与耗时对比'], a: 1, why: '标题直接说出结论，听众几秒钟就知道该看什么。另外两种都要等你讲完才明白这一页的意思。' },
        why: ['顺序有了，每一页要让人看一眼就懂。', '听众没法一边读长句一边听你说话，两样会互相抢。', '日常：路牌上只写"慕尼黑 →"，不写城市简介｜研讨课：一页一分半钟，满屏文字谁也读不完'],
        q: '每一页上放什么？',
        body: '<b>断言–证据式</b>（assertion–evidence）：标题是一句<b>完整的结论</b>，正文是支撑它的<b>图</b>，细节由你口头说。<br>左边四个改动，逐个点开，看同一页怎么变。注意屏幕上的字数：从一百多字降到二三十字。<br>一项 111 人的对照实验（Garner 等，2011）里，看这种幻灯片的学生在复杂概念的题目上得分更高；次年的后续研究趋势相同，但差别不显著。<br>检验方法：只读所有标题，能不能串成整场报告的摘要？能，就成了。这和第 5 章的主题句是同一个道理。',
        bodyS: '高速公路上，你有两秒看路牌。写着"关于前往慕尼黑方向的若干说明"，车已经开过去了；写着<b>"慕尼黑 →"</b>，刚刚好。<br>逐个打开四个改动，看这一页从说明书变成路牌。最后那个亮起来的点，就是你开口要讲的地方。底下那个数字是屏幕上的字数，看它从红色一路降到绿色。',
        one: '标题写结论，正文放证据，细节用嘴说。', next: '图放上去了，怎样让人一眼看懂？',
        note: '出处：J. Garner, M. Alley, K. Wolfe, S. Zappe, L. Sawarynski (2011), <i>Assertion-Evidence Slides Appear to Lead to Better Comprehension and Recall of More Complex Concepts</i>, ASEE Annual Conference；后续研究：K. Wolfe, M. Alley, J. Garner (2012), ASEE Annual Conference。按第 4 章的说法，这是"提示"有好处，还不是定论。图中数据为虚构。',
        drag: '点左边的四项改动',
        scene: '2d', view: V,
        init(s) { s.on = [0, 0, 0, 0]; s.N = [['标题写成结论', '主题词 → 完整的一句话'], ['文字换成图', '四条要点 → 一张散点图'], ['标出重点', '一眼知道看哪里'], ['去掉装饰', '边框、标志、页脚口号']]; s.B = ['方法 H 的成功率为 84%，感知耗时为 2.5 秒，精度最高但是速度较慢', '方法 I 的成功率为 82%，感知耗时仅为 0.3 秒，兼顾了精度和速度', '方法 K 的成功率为 80%，感知耗时为 0.8 秒，表现处于中等水平', '方法 G 的成功率为 71%，感知耗时为 0.05 秒，速度最快但精度不足']; },
        tap(g, s, p) { tapB(s, 4, p, .3, 3.6, 7.4, 1.5, .3); },
        draw(g, s, t) {
          const o = s.locked ? [0, 0, 0, 0] : s.on; if (!s.locked) btns(g, { on: o }, g.ux < 40 ? [['标题写成结论', '主题词 → 一句话'], ['文字换成图', '要点 → 散点图'], ['标出重点', '一眼看到哪里'], ['去掉装饰', '边框、口号']] : s.N, .3, 3.6, 7.4, 1.5, .3); const x = 4.3, y = 3.7, w = 7.9, h = 5.2; g.rect(x, y, w, h, { fill: 'panel', c: 'ink', w: 3, r: 6 }); let wd = 0; const cnt = q => { wd += [...q].filter(c => /[\u4e00-\u9fffA-Z0-9]/.test(c)).length; return q; };
          if (!o[3]) { g.rect(x, y + h - .28, w, .28, { fill: 'purple', fa: .7, c: null, r: 3 }); g.rect(x, y, w, .5, { fill: 'purple', fa: .25, c: null, r: 3 }); const foot = cnt('硕士研讨课 · 某某大学 · 创新引领未来 · 第 9 页共 34 页'); g.text(x + w / 2, y + .25, g.ux < 40 ? '某某大学 · 第 9/34 页' : foot, { fs: 11.5, c: 'purple', bg: false }); g.poly([[x + 7.1, y + 4.35], [x + 7.6, y + 4.35], [x + 7.35, y + 4.8]], { fill: 'gold', fa: .8, c: 'purple' }); }
          g.text(x + .4, y + h - .75, cnt(o[0] ? '先重建形状最准，其中 I 能实时' : '实验结果'), { align: 'left', bold: 1, fs: o[0] ? 21 : 24, c: o[0] ? 'ink' : 'purple', bg: false, max: 6.9 * g.ux });
          if (!o[1]) s.B.forEach((b, i) => { cnt(b); const yy = y + 3.75 - i * .8, hi = o[2] && i === 1; if (hi) g.rect(x + .25, yy - .55, 7.4, .72, { fill: 'gold', fa: .35, c: null, r: 6 }); L.para(g, x + .4, yy + .12, '• ' + b, 7.1, { fs: g.ux < 40 ? 11 : 13, c: 'ink', bold: hi }); }); else { const ax = x + 1.2, ay = y + 1.05, W = 5.9, HH = 2.75, lx = v => ax + (Math.log10(v) + 1.5) / 2.5 * W, ly = v => ay + (v - 48) / 40 * HH; g.arrow(ax, ay, ax + W + .2, ay, { c: 'mut', w: 2 }); g.arrow(ax, ay, ax, ay + HH + .25, { c: 'mut', w: 2 }); g.text(ax + W, ay - .28, cnt('耗时（秒）→'), { align: 'right', fs: 13, c: 'mut', bg: false }); g.text(ax - .15, ay + HH, cnt('成功率'), { align: 'right', fs: 13, c: 'mut', bg: false }); KS.forEach(k => { const m = L.M[k], hi = o[2] && k === 'I', c = o[2] ? (hi ? 'red' : 'gray') : 'blue'; if (hi) g.circle(lx(m.t), ly(m.f), .36 + .05 * Math.sin(t * 4), { c: 'red', w: 3 }); g.dot(lx(m.t), ly(m.f), { r: hi ? 10 : 7, c }); g.text(lx(m.t), ly(m.f), cnt(hi ? 'I：82%，0.3 秒' : k), { fs: hi ? 16 : 14, bold: hi, c, dy: hi ? -34 : -16, bg: false }); }); }
          s.wd = wd; const c = wd < 45 ? 'green' : wd < 90 ? 'orange' : 'red'; g.text(5.8, 2.35, wd, { bold: 1, fs: g.ux < 40 ? 28 : 42, c, bg: false }); g.text(5.8, 1.45, '屏幕上的字数', { fs: 14, c: 'mut', bg: false }); g.rect(7.3, .8, 4.9, 2.2, { fill: 'teal', fa: .09, c: 'teal', r: 12 }); g.text(7.55, 2.65, '你口头说的：', { align: 'left', bold: 1, fs: 14, c: 'teal', bg: false }); L.para(g, 7.55, 2.35, o[1] ? '"越往上越准，越往左越快。请看红点：只比最准的低 2 个点，速度却快得多。"' : '（只能把屏幕上的字再念一遍）', 4.5, { fs: 14 });
        }
      },
      {
        sec: 'B 幻灯片', title: '把图改到一眼能懂',
        why: ['上一步把文字换成了图，可软件默认画的图往往也看不懂。', '每多一样没用的墨，听众就多花一秒去排除它。', '日常：菜单上最想卖的那道菜会单独框出来｜研讨课：别人论文里的图多半为印刷设计，直接截图上台，后排什么也看不清'],
        q: '怎样让人一眼看懂图？',
        body: '同一组数据，五项改动，点开看效果：<br>• <b>按大小排序</b>：名次不用自己找；<br>• <b>数字直接标在柱子上</b>：不用来回对坐标轴；<br>• <b>去掉网格和图例</b>：眼睛少跑几趟；<br>• <b>只给重点上色</b>：其余一律灰；<br>• <b>字放大</b>：后排也看得见。<br>重画别人的图要标"根据 [H] 图 3 重画"。上台讲图按三步：<b>横轴是什么、纵轴是什么、请看哪里</b>。截断的纵轴会夸大差别，第 2 章讲过，自己画图时从 0 开始，或者明说。',
        bodyS: '一桌子菜，七个颜色七种摆盘，客人不知道先夹哪个。撤掉空盘子，把主菜摆到正中间，<b>别的菜都退后一步</b>。<br>逐个点开五项改动。数据一个没变，变的是你的眼睛要跑多少路。先什么都不点，数一数你花了几秒才找到 I；全部点开以后再找一次。台下每个人都要花这几秒，省下来，就能专心听你说话。',
        one: '排序、直接标数、去杂、只亮一处、字放大。', next: '字要放到多大，最后一排才看得见？',
        drag: '点左边的五项改动',
        knobs: [{ type: 'button', label: '全部改好', on(s) { s.on = [1, 1, 1, 1, 1]; } }, { type: 'button', label: '恢复默认图', on(s) { s.on = [0, 0, 0, 0, 0]; } }],
        scene: '2d', view: V,
        init(s) { s.on = [0, 0, 0, 0, 0]; s.N = [['按大小排序', '名次一目了然'], ['数字直接标上', '不用对坐标轴'], ['去掉网格和图例', '减少杂物'], ['只给重点上色', '其余退成灰色'], ['字放大', '照顾后排']]; s.x = {}; s.C = ['red', 'orange', 'gold', 'green', 'teal', 'blue', 'purple']; },
        tap(g, s, p) { tapB(s, 5, p, .3, 3.6, 7.9, 1.35, .28); },
        draw(g, s, t, dt) {
          btns(g, s, s.N, .3, 3.6, 7.9, 1.35, .28); const o = s.on, p = g.panel(.33, .04, 1, .97, { title: o[3] ? 'I 的成功率 82%，仅次于 H（虚构数据）' : '各方法在统一评测上的成功率（虚构数据）', x: [0, 7.4], y: [0, 100], pad: { l: 50, r: o[2] ? 16 : 86, t: 46, b: 46 } }), big = o[4] ? 20 : 11;
          const ord = o[0] ? KS.slice().sort((a, b) => L.M[b].f - L.M[a].f) : KS; if (!o[2]) for (let v = 0; v <= 100; v += 5) p.line(0, v, 7.4, v, { c: 'mut', w: v % 20 ? .8 : 1.5, a: .5 }); if (!o[1] || !o[2]) range(6, i => p.text(0, i * 20, i * 20, { align: 'right', dx: -7, fs: g.ux < 40 ? Math.max(11, big * .8) : big * .8, c: 'mut', bg: false })); p.line(0, 0, 7.4, 0, { c: 'ink', w: 2 });
          KS.forEach((k, i) => { const tx = ord.indexOf(k) + .7; if (s.x[k] == null) s.x[k] = tx; s.x[k] += (tx - s.x[k]) * Math.min(1, (dt || 0) * 7); const x = s.x[k], hi = k === 'I', c = o[3] ? (hi ? 'red' : 'gray') : s.C[i]; p.rect(x - .38, 0, .76, L.M[k].f, { fill: c, fa: o[3] && !hi ? .4 : .8, c: o[2] ? null : 'ink', w: 1.5, r: 2 }); if (o[1]) p.text(x, L.M[k].f, L.M[k].f + (o[4] ? '' : '%'), { fs: big, bold: 1, c: o[3] && !hi ? 'mut' : 'ink', dy: -big * .75, bg: false }); p.text(x, 0, k, { fs: big, bold: hi && o[3], c: o[3] && hi ? 'red' : 'ink', dy: 8 + big * .5, bg: false }); if (!o[2]) { p.rect(7.55, 88 - i * 8, .22, 5, { fill: s.C[i], c: 'ink', w: 1 }); p.text(7.86, 90.5 - i * 8, '方法 ' + k, { align: 'left', fs: 11, bg: false }); } }); s.k = LA.sum(o);
        },
        info: s => `改动 ${s.k || 0} / 5。${s.on && s.on[3] ? '标题也跟着换成了结论。' : '现在问自己：这张图想让人看哪一根？'}`
      },
      {
        sec: 'B 幻灯片', title: '最后一排看得见吗：算一下',
        g: { q: '在自己电脑上看着舒服的 12 磅字，投到 2 米高的幕布上，坐在 10 米外的人能看清吗？', o: ['很吃力，眯着眼也难认清', '能，幕布比电脑屏幕大多了', '跟坐在电脑前看差不多'], a: 0, why: '字放大了几倍，人却远了十几倍。看得清靠的是张角，约等于字高除以距离。算下来比在 30 厘米外看手机小字还费劲。' },
        q: '字要多大，最后一排才看得见？',
        body: '看得清靠<b>张角</b>：字在眼睛里张开的角度，约等于<b>字高除以距离</b>。\\[\\alpha\\approx\\frac{h}{d}\\text{（弧度）}\\times3438'
          + '\\text{（角分）}\\]常见 16:9 幻灯片高 540 磅，大写字母高约是字号的 0.7，所以\\[h=\\frac{\\text{字号}}{540}\\times0.7\\times H\\]\\(H\\) 是幕布高。视力 1.0 的极限约 5 角分；要读得轻松，一般按 <b>20 角分左右</b>来设计。<br>拖动座位，换字号。12 磅在 10 米处只有约 11 角分；24 磅约 21 角分，才轻松。最简单的检验：把幻灯片缩到屏幕的四分之一，坐直了看。',
        bodyS: '天上的月亮和手里的硬币，看上去差不多大，因为眼睛只认<b>张开的角度</b>。字放到幕布上变大了，可是人坐远了，角度又缩回去。<br>把座位拖到最后一排，再看右下角：那就是同样大小的字印在手机上的样子。你愿意盯着它看二十分钟吗？如果不愿意，就把字放大，或者少写几个字。',
        one: '看得清靠字高除以距离；正文至少 24 磅。', next: '一页看得清了，整场时间怎么分？',
        ex: { q: '幕布高 2 米，最后一排 8 米，字号 18 磅。张角是多少角分？够轻松吗？', s: ['字高：\\(18/540\\times0.7\\times2\\approx0.0467\\) 米', '\\(\\alpha=0.0467/8\\approx0.00583\\) 弧度', '\\(0.00583\\times3438\\approx20\\) 角分'], a: '约 20 角分，刚好够；坐到 10 米就只剩 16 角分' },
        note: '20 角分是设计上的经验值，不是硬性标准；幕布亮度、对比度、中文笔画多少也有影响。中文笔画密，宜再大一些。',
        drag: '左右拖动观众的座位',
        knobs: [{ type: 'chips', k: 'pt', label: '字号', opts: [[12, '12 磅'], [18, '18 磅'], [24, '24 磅'], [32, '32 磅']], val: 12 }, { k: 'H', label: '幕布高', min: 1, max: 3, step: .1, val: 2, unit: ' 米' }],
        scene: '2d', view: V,
        init(s) { s.p = [9, 4.9]; },
        draw(g, s, t) {
          const X = d => 1 + d * .8, d = (s.p[0] - 1) / .8, h = s.pt / 540 * .7 * s.H, al = h / d * 3438, c = s.locked ? 'gray' : al >= 19.5 ? 'green' : al >= 10 ? 'orange' : 'red'; s.v = [d, h, al]; g.line(.4, 3.5, 12.2, 3.5, { c: 'mut', w: 3 }); const y0 = 4.6, hh = s.H * 1.55; g.rect(.72, y0, .22, hh, { fill: 'blue', fa: .3, c: 'blue', r: 2 }); g.text(1, y0 + hh, `幕布 ${fmt(s.H, 1)} 米`, { align: 'left', fs: 13.5, c: 'blue', bold: 1, dy: -13, bg: false });
          const hv = clamp(h * 14, .15, 2.2), ym = 5.75; g.poly([[1, ym + hv / 2], [1, ym - hv / 2], [s.p[0] - .15, 5.35]], { fill: c, fa: .22, c, w: 1.5 }); g.line(1, ym - hv / 2, 1, ym + hv / 2, { c, w: 7 }); g.text(1.25, ym, '字', { align: 'left', bold: 1, fs: 15, c, bg: false }); for (let i = 3; i <= 13; i += 2) { g.line(X(i), 3.4, X(i), 3.6, { c: 'mut' }); g.text(X(i), 3.1, i + ' 米', { fs: 12.5, c: 'mut', bg: false }); } L.man(g, s.p[0] + .1, 3.5, 2, 'ink'); s.p[1] = 6.1; g.handle('seat', s.p, { c: 'purple', lockY: true, min: [X(2), 0], max: [X(13.8), 10], label: `坐在 ${fmt(d, 1)} 米处`, dy: -22 });
          g.rect(.4, .35, 5.6, 2.3, { fill: c, fa: .1, c, w: 2, r: 12 }); g.text(3.2, 1.95, s.locked ? '? 角分' : fmt(al, 0) + ' 角分', { bold: 1, fs: 28, c, bg: false }); g.text(3.2, .95, s.locked ? '' : al >= 19.5 ? '读得轻松' : al >= 10 ? '能认出来，但很累' : '接近看不清', { bold: 1, fs: 15, c, bg: false }); const mm = h / d * 300; g.rect(6.4, .35, 5.8, 2.3, { fill: 'panel', c: 'line', r: 12 }); g.text(6.65, 2.25, '相当于 30 厘米外手机上的字：', { align: 'left', fs: 13.5, c: 'mut', bg: false }); if (!s.locked) { g.text(8.1, 1.2, `字母高 ${fmt(mm, 1)} 毫米`, { bold: 1, fs: 16, bg: false }); g.text(10.9, 1.2, 'Robot', { bold: 0, fs: clamp(mm / .7 * 3.78, 5, 40), bg: false }); g.text(10.9, .62, '大约这么大', { fs: 11.5, c: 'mut', bg: false }); }
          g.text(6.8, 9.3, '看得清 = 张开的角度够大', { bold: 1, fs: 18, bg: false });
        },
        info: s => s.v ? `字高 ${fmt(s.v[1] * 100, 1)} 厘米 ÷ ${fmt(s.v[0], 1)} 米 → <b>${fmt(s.v[2], 1)} 角分</b>` : ''
      },
      {
        sec: 'C 时间', title: '时间表盘：给比较和讨论留够',
        why: ['内容、顺序、页面都有了，还没有对上钟表。', '先分好时间，才知道每段最多几页。', '日常：煮一桌菜要倒推每道菜几点下锅｜研讨课：官方给的 30–60 分钟包含讨论，问清楚教席怎么分'],
        q: '整场时间怎么分给各段？',
        body: '表盘一圈就是全部时间。拖动边缘的五个点，分给开场、背景、方法、比较结论、收尾，剩下的都是<b>讨论</b>。<br>经验值：<br>• 每页 <b>1–2 分钟</b>，所以页数 ≈ 报告分钟数 ÷ 1.5；<br>• 背景不超过报告的四分之一；<br>• 比较和结论不少于方法介绍的六成；<br>• 自己讲的部分留 <b>10% 的余量</b>，正式讲往往比排练慢。<br>讨论也评分，把它挤没了，等于放弃一部分分数。报告和讨论各多少分钟、超时怎么处理，以你的教席为准。',
        bodyS: '切蛋糕：六个人，一刀一刀转着切。前面的人切得太大方，最后一位（讨论）只剩奶油。而最后那位偏偏是<b>打分的人</b>。<br>拖动表盘边上的点重新切。看右边的提示，哪一块切得不合适，它会告诉你。切之前先想好最后一块留多大，把它单独放到一边，剩下的再分给前面五位，就不会切着切着没了。',
        one: '页数约等于分钟数除以 1.5，留一成余量，保住讨论。', next: '表排得再好，现场超时了怎么办？',
        ex: { q: '整场 45 分钟，讨论 15 分钟，自己讲的部分留 10% 余量，每页 1.5 分钟。准备多少页？', s: ['报告：\\(45-15=30\\) 分钟', '留余量：\\(30\\times0.9=27\\) 分钟', '页数：\\(27\\div1.5=18\\)'], a: '18 页主线，另外准备几页备用页' },
        drag: '拖动表盘边缘的五个点',
        knobs: [{ k: 'T', label: '整场时长', min: 30, max: 60, step: 5, val: 45, unit: ' 分钟', on(v, s) { s.c = s.c.map(x => x * v / s.o); s.o = v; } }],
        scene: '2d', view: V,
        init(s) { s.o = 45; s.c = [2, 12, 25, 31, 34]; s.N = [['开场', 'red'], ['背景', 'gray'], ['方法', 'blue'], ['比较结论', 'purple'], ['收尾', 'orange'], ['讨论', 'green']]; s.h = range(5, () => [0, 0]); },
        draw(g, s, t) {
          const cx = 3.95, cy = 5, R = 3.35, A = m => Math.PI / 2 - 2 * Math.PI * m / s.T, P = (m, r) => [cx + r * Math.cos(A(m)), cy + r * Math.sin(A(m))], cut = [0, ...s.c, s.T]; s.N.forEach(([n, c], i) => { const a = cut[i], b = cut[i + 1], k = Math.max(2, Math.ceil((b - a) * 2)); g.poly([[cx, cy], ...range(k + 1, j => P(lerp(a, b, j / k), R))], { fill: c, fa: .3, c, w: 2 }); const m = P((a + b) / 2, R * .68); if (b - a >= 1.6) g.text(m[0], m[1], `${n}\n${fmt(b - a, 1).replace('.0', '')} 分`, { bold: 1, fs: 13.5, c, bg: false }); });
          for (let m = 0; m < s.T; m += 5) { const a = P(m, R * 1.0), b = P(m, R * 1.05), q = P(m, R * 1.17); g.line(...a, ...b, { c: 'mut', w: 2 }); g.text(q[0], q[1], m, { fs: 12.5, c: 'mut', bg: false }); } const u = (t * 2) % s.T; g.line(cx, cy, ...P(u, R * .95), { c: 'ink', w: 2.5 }); g.dot(cx, cy, { r: 6, c: 'ink' });
          s.h.forEach((p, i) => { const q = P(s.c[i], R); p[0] = q[0]; p[1] = q[1]; g.handle('m' + i, p, { c: s.N[i][1], r: 9, on: z => { let m = (Math.PI / 2 - Math.atan2(z[1] - cy, z[0] - cx)) / (2 * Math.PI); m = ((m % 1) + 1) % 1 * s.T; const lo = (i ? s.c[i - 1] : 0) + 1, hi = (i < 4 ? s.c[i + 1] : s.T) - 1; if (Math.abs(m - s.c[i]) < s.T / 2) s.c[i] = Math.round(clamp(m, lo, hi) * 2) / 2; } }); });
          const talk = s.c[4], dis = s.T - talk, bg = s.c[1] - s.c[0], me = s.c[2] - s.c[1], cm = s.c[3] - s.c[2], pg = Math.floor(talk * .9 / 1.5 + 1e-9), K = [[`背景占报告 ${fmt(100 * bg / talk, 0)}%`, bg <= talk * .25 + 1e-9, '最多四分之一'], [`比较 ÷ 方法 = ${fmt(cm / me)}`, cm >= me * .6 - 1e-9, '至少 0.6'], [`讨论 ${fmt(dis, 1)} 分钟`, dis >= s.T / 4 - 1e-9, '练习里按四分之一估']]; s.pg = pg;
          g.text(10.2, 9.1, '主线页数', { fs: 15, c: 'mut', bg: false }); g.text(10.2, 8.1, pg + ' 页', { bold: 1, fs: 34, c: 'teal', bg: false }); g.text(10.2, 7.3, `${fmt(talk, 1)} × 0.9 ÷ 1.5`, { fs: 13.5, c: 'mut', bg: false }); K.forEach(([a, ok, w], i) => { const y = 5.35 - i * 1.65; g.rect(8.3, y, 3.9, 1.4, { fill: ok ? 'green' : 'red', fa: .1, c: ok ? 'green' : 'red', w: 2, r: 12 }); g.text(10.25, y + .95, `${ok ? '✓' : '✗'} ${a}`, { bold: 1, fs: g.ux < 40 ? 13 : 15.5, c: ok ? 'green' : 'red', bg: false }); g.text(10.25, y + .4, w, { fs: 12.5, c: 'mut', bg: false }); });
        }
      },
      {
        sec: 'C 时间', title: '排练：超时了怎么办',
        g: { q: '讲到一半发现慢了 4 分钟。最好的补救是？', o: ['每一页都讲快一点，内容一页不删', '照原速讲完，向讨论环节借几分钟', '跳过标好的可选页，结论照常讲完'], a: 2, why: '说得快，听众跟不上；超时会挤掉讨论。事先标好可跳过的页，现场只需多按一下翻页键。' },
        q: '现场超时了怎么办？',
        body: '横轴是<b>实际时间</b>，纵轴是<b>讲到第几页</b>。灰线是计划，彩线是你。12 页，每页计划 1.5 分钟，上限 20 分钟。<br>前半程讲得起劲，每页都拖一点，误差就<b>累加</b>起来：每页多 40%，到第 6 页已经慢了 3.6 分钟。切换三种对策，看终点落在哪里。<br>排练三件事：① <b>出声</b>、站着、计时，默念会快很多；② 在中间页写上"到这里应是 9 分钟"，这就是<b>检查点</b>；③ 标出 3–4 页<b>可以跳过</b>的页，结论页永远不能跳。',
        bodyS: '赶火车：路上每个红灯都多等一会儿，到半路已经晚了。这时可以<b>狂奔</b>，到站时话都说不出来；也可以走事先看好的<b>小路</b>，从容上车。<br>切换三种对策，看彩色的线能不能在红线之前走到顶。"小路"就是你提前标好的可跳过页。注意半路那个检查点：早发现，才来得及拐弯。',
        one: '出声计时排练，设检查点，标好可跳过的页。', next: '时间稳了，人还是紧张怎么办？',
        ex: { q: '12 页，每页计划 1.5 分钟，前 6 页每页多讲 40%。讲完第 6 页时，比计划晚多少？', s: ['实际每页：\\(1.5\\times1.4=2.1\\) 分钟', '6 页：\\(12.6\\) 分钟；计划：\\(9\\) 分钟', '\\(12.6-9=3.6\\)'], a: '晚 3.6 分钟' },
        knobs: [{ k: 'x', label: '每页多讲', min: 0, max: 60, step: 5, val: 40, unit: '%', on(v, s) { s.t0 = s.t; } }, { type: 'chips', k: 'm', label: '第 6 页时的对策', opts: [['none', '不管它'], ['fast', '加快语速'], ['skip', '跳过可选页']], val: 'none', on(v, s) { s.t0 = s.t; } }],
        scene: '2d', view: V,
        init(s) { s.t0 = 0; },
        draw(g, s, t) {
          const f = 1.5 * (1 + s.x / 100), P = [[0, 0]]; let T = 0; for (let i = 1; i <= 6; i++) { T += f; P.push([T, i, 0]); } const opt = [8, 9, 10, 11]; let sk = []; if (s.m === 'skip') { const need = Math.max(0, Math.ceil((T + 6 * f - 20) / f - 1e-9)); sk = opt.slice(0, need); } for (let i = 7; i <= 12; i++) { const q = sk.includes(i); T += q ? .08 : s.m === 'fast' ? 1.05 : f; P.push([T, i, q]); } s.T = T; s.sk = sk.length;
          const mode = s.locked ? 'none' : s.m, c = { none: 'red', fast: 'orange', skip: 'green' }[mode], p = g.panel(0, .02, 1, g.narrow ? .84 : .81, { title: '讲到第几页', x: [0, 30], y: [0, 13], pad: { l: 40, r: 20, t: 40, b: 44 } }); range(13, i => { p.line(0, i, 30, i, { c: 'line', w: 1 }); if (i % 2 === 0) p.text(0, i, i, { align: 'right', dx: -8, fs: 12.5, c: 'mut', bg: false }); }); for (let v = 0; v <= 30; v += 5) p.text(v, 0, v + (v === 30 ? ' 分钟' : ''), { fs: 12.5, c: 'mut', dy: 16, bg: false }); p.rect(20, 0, 10, 12.6, { fill: 'red', fa: .07, c: null }); p.line(20, 0, 20, 12.6, { c: 'red', w: 3 }); p.text(20, 12.7, '上限 20 分钟', { c: 'red', bold: 1, fs: 14, align: 'left', dx: 6 });
          p.line(0, 0, 18, 12, { c: 'gray', w: 3, dash: true }); p.text(11, 7.9, '计划', { c: 'gray', bold: 1, fs: 14, bg: false }); const lim = s.locked ? P[6][0] : Math.max(0, (t - s.t0)) * 6, Q = []; for (let i = 0; i < P.length; i++) { if (P[i][0] <= lim) Q.push(P[i]); else { const a = P[i - 1], k = (lim - a[0]) / (P[i][0] - a[0]); Q.push([lim, lerp(a[1], P[i][1], k)]); break; } } p.path(Q.map(q => [q[0], q[1]]), { c, w: 5 }); Q.forEach(q => { if (Number.isInteger(q[1]) && q[1]) { p.dot(q[0], q[1], { r: q[2] ? 8 : 5, c: q[2] ? 'white' : c, ring: q[2] ? c : null }); if (q[2]) p.text(q[0], q[1], '跳过', { align: 'left', dx: 13, fs: 12.5, c, bold: 1 }); } });
          p.line(0, 6, 30, 6, { c: 'teal', w: 1.5, dash: true }); p.text(29.5, 6, '检查点：第 6 页应是 9 分钟', { align: 'right', dy: -11, fs: 13, c: 'teal', bold: 1 }); const end = lim >= T; g.rect(.3, .15, 11.9, 1.25, { fill: end && !s.locked ? c : 'panel', fa: end && !s.locked ? .13 : 1, c: end && !s.locked ? c : 'line', w: 2, r: 12 }); g.text(6.25, .78, s.locked ? '你会怎么补救？' : !end ? '正在讲……' : mode === 'none' ? (T > 20 ? `${fmt(T, 1)} 分钟讲完，超时 ${fmt(T - 20, 1)} 分钟，结论被打断` : `${fmt(T, 1)} 分钟讲完，还在上限之内`) : mode === 'fast' ? `${fmt(T, 1)} 分钟讲完，可是后 6 页每页只有 1 分钟出头，听众跟不上` : T <= 20 ? `${fmt(T, 1)} 分钟讲完，跳过 ${s.sk} 页，结论从容讲完` : `跳了 ${s.sk} 页仍然超时，可选页准备得不够`, { bold: 1, fs: 17, c: end && !s.locked ? c : 'mut', bg: false, max: 11.4 * g.ux });
        },
        info: s => `每页实际 ${fmt(1.5 * (1 + s.x / 100), 2)} 分钟，到第 6 页用了 ${fmt(9 * (1 + s.x / 100), 1)} 分钟`
      },
      {
        sec: 'D 上台', title: '紧张时：慢呼吸，背熟前三句',
        why: ['准备得再好，开口前心跳还是会加快，这很正常。', '前两分钟稳住了，后面就会顺。', '日常：起跑前深吸一口气｜研讨课：用第二语言报告时，开场背熟能省下最多的脑力'],
        q: '人还是紧张怎么办？',
        body: '三件有用的事：<br>① <b>慢呼吸</b>：跟着圆圈，吸 4 秒，呼 6 秒，每分钟 6 次，上场前做两分钟。综述研究 (Zaccaro 等，2018) 发现，慢呼吸与更放松、更少的焦虑有关。<br>② <b>换个说法</b>：对自己说"我很兴奋"，效果好过"我要冷静"。Brooks (2014) 的几个实验里，这样做的人演讲和唱歌表现更好。<br>③ <b>背熟前三句</b>：大脑空白最常出现在开头。拖动滑块盖住越来越多的词，直到全盖住也能说出来。<br>忘词了就停一下，看标题，把标题那句结论读出来，自然就能接上。',
        bodyS: '荡秋千，用力乱蹬只会更晃；跟着它自己的节奏，<b>一下一下</b>就稳了。圆圈变大时吸气，变小时慢慢呼出来。<br>跟着做五个来回，再去玩右边的盖词游戏：把滑块一点点往右推，词一个个消失，看你还能不能说出完整的三句话。顺序别反：先把呼吸放慢，脑子才腾得出地方记词。',
        one: '吸四秒呼六秒；背熟前三句；把紧张说成兴奋。', next: '背熟了开头，后面用英语怎么接？',
        note: '出处：A. W. Brooks (2014), <i>Get excited: Reappraising pre-performance anxiety as excitement</i>, J. Exp. Psychology: General 143(3)；A. Zaccaro 等 (2018), Frontiers in Human Neuroscience 12。呼吸时头晕就停下来恢复正常呼吸。这不是医疗建议，长期严重焦虑请找学校的心理咨询。',
        knobs: [{ k: 'h', label: '盖住的词', min: 0, max: 100, step: 10, val: 30, unit: '%' }],
        scene: '2d', view: V,
        init(s) { s.L = ['Good morning, and thank you for coming.', 'Robots can pick up a mug, but they knock over a wine glass.', 'In the next twenty minutes, I will compare three ways to fix this.']; const r = LA.rng(5); s.W = s.L.map(q => q.split(' ')); s.rk = {}; const id = []; s.W.forEach((w, i) => w.forEach((_, j) => id.push(i + '_' + j))); r.shuffle(id).forEach((k, i) => { s.rk[k] = i / id.length; }); },
        draw(g, s, t) {
          const u = t % 10, inh = u < 4, k = inh ? .5 - .5 * Math.cos(Math.PI * u / 4) : .5 + .5 * Math.cos(Math.PI * (u - 4) / 6), cx = 3, cy = 5.6, R = 1.05 + 1.35 * k; g.circle(cx, cy, 2.4, { c: 'line', w: 2 }); g.circle(cx, cy, R, { fill: inh ? 'blue' : 'teal', fa: .25, c: inh ? 'blue' : 'teal', w: 4 }); g.text(cx, cy + (g.ux < 40 ? .35 : .15), inh ? '吸气' : '呼气', { bold: 1, fs: 24, c: inh ? 'blue' : 'teal', bg: false }); g.text(cx, cy - (g.ux < 40 ? .6 : .5), Math.ceil(inh ? 4 - u : 10 - u), { bold: 1, fs: 18, c: 'mut', bg: false }); g.text(cx, 8.75, '跟着圆圈呼吸', { bold: 1, fs: 16, bg: false }); const n = Math.floor(t / 10); g.text(cx, 2.55, `完成 ${n} 次　每分钟 6 次`, { fs: 14.5, c: 'mut', bg: false }); range(5, i => g.dot(cx - 1 + i * .5, 1.9, { r: 6, c: i < n ? 'green' : 'line' }));
          g.text(9.1, 8.75, '开口的前三句', { bold: 1, fs: 16, bg: false }); s.W.forEach((w, i) => { const y0 = 7.9 - i * 2.35; g.rect(6.1, y0 - 1.85, 6.1, 2.05, { fill: 'panel', c: 'line', w: 1.5, r: 12 }); let x = 6.4, y = y0 - .4; w.forEach((q, j) => { const fz = g.ux < 40 ? 11 : 17, ww = L.width(q, fz) / g.ux + .04; if (x + ww > 12) { x = 6.4; y -= g.ux < 40 ? .52 : .62; } const hid = s.rk[i + '_' + j] < s.h / 100; if (hid) g.rect(x, y - .2, ww, .42, { fill: 'gray', fa: .5, c: null, r: 5 }); else g.text(x, y, q, { align: 'left', fs: fz, bold: 1, bg: false }); x += ww + .13; }); }); g.text(9.1, .7, s.h === 100 ? '全盖住也能说出来，就算背熟了' : '说一遍，再把滑块往右推一格', { fs: 14.5, bold: 1, c: s.h === 100 ? 'green' : 'mut', bg: false });
        }
      },
      {
        sec: 'D 上台', title: '现成句式：放在时间线上用',
        why: ['开场背熟了，后面还有过渡、讲图、比较、收尾、应答。', '每个位置备两三句现成的话，脑子就能留给内容。', '日常：点餐、问路都有固定说法，练熟就不慌｜研讨课：报告语言是英语还是德语，以你的教席为准'],
        q: '背熟了开头，后面怎么接？',
        body: '报告里的话大多有固定功能。点时间线上的任一站，看这一刻可以说什么；切换英语和德语。<br>三条说话原则：<br>• <b>短句</b>：一句一个意思，说完停一拍；<br>• <b>先指路再给内容</b>：先说"请看左边的柱子"，等大家的目光到了，再说结论；<br>• <b>强调靠停顿</b>，不靠加快。重要数字前停一秒。<br>别逐字写讲稿照念，每页只记一句结论和一句过渡。语法小错没人在意，说不清重点才要紧。',
        bodyS: '开车时导航只在<b>路口</b>说话："前方右转"。它从不解释这条路的历史。报告也一样，路口就是开场、换页、看图、收尾。<br>点一下时间线上的路口，听听导航会怎么说。把每个路口的一句话练熟，直路上就可以自由发挥。切到德语再走一遍，你会发现路口的位置完全一样，只是换了说法。',
        one: '每个路口备一句，先指路，再给内容。', next: '报告讲完，提问开始。下一章：讨论与综合。',
        note: '句子为本课编写。人名、数字换成你自己的内容。',
        drag: '点时间线上的任一站',
        knobs: [{ type: 'chips', k: 'g', label: '语言', opts: [['en', '英语'], ['de', '德语']], val: 'en' }],
        scene: '2d', view: V,
        init(s) { s.k = 2; s.P = [['开场', 'red', '抛出麻烦，说清会带走什么', ['Why does a robot fail at something a child can do?', 'By the end, you will know which method to choose, and when.'], ['Warum scheitert ein Roboter an einem einfachen Glas?', 'Am Ende wissen Sie, welche Methode wann passt.']], ['过渡', 'orange', '用上一页的问题引出下一页', ['So the camera is the problem. How can we fix it?', 'That was accuracy. Now let us look at speed.'], ['Die Kamera ist also das Problem. Wie lösen wir es?', 'So viel zur Genauigkeit. Kommen wir zur Geschwindigkeit.']], ['讲图', 'blue', '先说坐标轴，再说看哪里', ['The x-axis shows time, the y-axis shows success rate.', 'Please look at the red dot on the left.'], ['Die x-Achse zeigt die Zeit, die y-Achse die Erfolgsrate.', 'Achten Sie bitte auf den roten Punkt links.']], ['比较', 'purple', '先说同，再说异，给出条件', ['Both methods rebuild the shape, but I is much faster.', 'If you need real-time speed, choose I.'], ['Beide rekonstruieren die Form, aber I ist deutlich schneller.', 'Wenn es schnell gehen muss, nehmen Sie I.']], ['收尾', 'green', '重复结论，停住，邀请提问', ['If you remember one thing, it is this: test on the same benchmark.', 'Thank you. I am happy to take your questions.'], ['Wenn Sie sich eines merken: Vergleichen Sie auf demselben Benchmark.', 'Vielen Dank. Ich freue mich auf Ihre Fragen.']], ['应答', 'teal', '先确认问题，再回答', ['If I understand you correctly, you are asking about clutter.', 'I do not know, but I can tell you how I would find out.'], ['Wenn ich Sie richtig verstehe, geht es um Stapel von Objekten.', 'Das weiß ich nicht, aber ich würde es so herausfinden.']]]; },
        tap(g, s, p) { s.P.forEach((_, i) => { if (Math.hypot(p[0] - (1.2 + i * 2.02), p[1] - 8.2) < .95) s.k = i; }); },
        draw(g, s, t, dt) {
          const X = i => 1.2 + i * 2.02; s.mx = s.mx == null ? X(s.k) : s.mx + (X(s.k) - s.mx) * Math.min(1, (dt || 0) * 5); g.line(X(0), 8.2, X(5), 8.2, { c: 'line', w: 8 }); g.line(X(0), 8.2, s.mx, 8.2, { c: s.P[s.k][1], w: 8 }); s.P.forEach(([n, c], i) => { const on = i === s.k; g.node(X(i), 8.2, n, { r: on ? 31 : 25, fill: on ? c : 'panel', c, tc: on ? 'white' : c, fs: on ? 16 : 14 }); });
          const P = s.P[s.k], c = P[1]; g.text(6.25, 6.75, P[2], { bold: 1, fs: 18, c, bg: false }); L.man(g, 1.3, .9, 3.1, 'ink'); const T = P[s.g === 'de' ? 4 : 3]; T.forEach((q, i) => { const y = 3.95 - i * 2.35; g.rect(3, y, 9.2, 2.05, { fill: c, fa: .1, c, w: 2, r: 16 }); if (!i) g.poly([[3, y + .9], [2.2, y + .3], [3, y + .5]], { fill: c, fa: .1, c, w: 2 }); g.text(7.6, y + 1.02, L.wrap(q, 8.4 * g.ux, 19), { bold: 1, fs: 19, bg: false }); }); g.text(7.6, .85, '试着出声说两遍，第二遍换成你自己的内容', { fs: 14, c: 'mut', bg: false });
        }
      }
    ],
    quiz: [
      { q: '准备报告的第一步是什么？', o: ['挑一个清爽好看的幻灯片模板', '定下听众该答得出的问题', '把论文每一节改成两页幻灯片', '先把整场的逐字稿写出来'], a: 1, e: '先定目标，才知道哪些内容能留下。模板和讲稿都在这之后。' },
      { q: '哪一个是断言–证据式的标题？', o: ['三类抓取方法的实验结果对比', '3.2 节：成功率与耗时的实验设置', '补全深度让成功率升到 74%', '结果与讨论（续）：透明物体部分'], a: 2, e: '断言是一句完整的结论，正文里的图就是它的证据，比如画出从 52% 到 74% 的提升。其余三个只是主题词。' },
      { q: '幕布高 2 米，字号 24 磅，坐在 10 米处。大写字母的张角约为多少角分？', o: ['约 2', '约 21', '约 5', '约 60'], a: 1, e: '字高 24/540 × 0.7 × 2 ≈ 0.0622 米，除以 10 得 0.00622 弧度，乘 3438 约 21 角分，读起来轻松。' },
      { q: '整场 30 分钟，讨论占 10 分钟，报告部分留 10% 余量，每页 1.5 分钟。主线大约多少页？', o: ['20 页', '18 页', '8 页', '12 页'], a: 3, e: '报告 20 分钟，留余量后 18 分钟，18 ÷ 1.5 = 12 页。' },
      { q: '讲图表时，正确的顺序是？', o: ['先讲坐标轴，再指位置，后下结论', '先把结论说完，坐标轴留给听众自己看', '从左到右把数字逐个念一遍', '让听众静静看一分钟再开口'], a: 0, e: '听众第一次见这张图，得先知道横轴纵轴是什么，目光到了正确的位置，结论才听得进去。' },
      { q: '离结束还有 3 分钟，你还剩 5 页没讲。怎么办？', o: ['每页压到 30 秒讲完', '向主持人申请加时间', '跳过可选页，讲结论', '停下来向听众道歉'], a: 2, e: '结论页最重要。可选页要事先标好，里面的内容可以留到讨论时回答，也可以翻备用页。' }
    ],
    drills: [
      { q: '材料：一页幻灯片标题为"背景"，下面六条要点，共 130 字，讲的是"深度相机发出的红外光穿过玻璃，落在背后的墙上，所以测到的是墙的距离"。把它改成断言–证据式：写标题，描述图，写一句口头说明。', en: "A slide is titled \"Background\" and has six bullet points, 130 characters in total, explaining that \"the infrared light emitted by a depth camera passes through glass and hits the wall behind it, so the measured distance is that of the wall\". Turn it into an assertion–evidence slide: write the headline, describe the figure, and write one sentence that you would say aloud.", s: ['标题：把六条要点压成一句结论。', '图：要让人看见光线穿过玻璃。', '口头：指路，加一句数字或后果。'], a: '标题："深度相机量到的是玻璃背后的墙。"图：侧视图，相机发出的光线穿过杯子，打在墙上，墙上的落点标红，杯子处画一个空洞。口头："请看红点：相机以为杯子在一米外，其实只有半米，机械手于是伸过了头。"' },
      { q: '材料：某同学的报告安排为：开场 1 分钟，目录 2 分钟，背景 9 分钟，方法 10 分钟，比较 2 分钟，结论 1 分钟，共 25 分钟，讨论 5 分钟。指出两个最严重的问题，并给出一个改法（总长仍为 30 分钟）。', en: "A fellow student plans a talk as follows: opening 1 minute, outline 2 minutes, background 9 minutes, method 10 minutes, comparison 2 minutes, conclusion 1 minute, 25 minutes in total, followed by 5 minutes of discussion. State the two most serious problems and propose an improved plan (the total remains 30 minutes).", s: ['背景占 \\(9/25=36\\%\\)，超过四分之一。', '比较 2 分钟，只有方法的五分之一，这是最该讲的部分。', '目录 2 分钟可以并成开场里的一句话；讨论只有六分之一。'], a: '一种改法：开场 2、背景 4、方法 8、比较 5、结论 2，共 21 分钟，讨论 9 分钟。比较 ÷ 方法 ≈ 0.63，背景占 19%。讨论时长以教席要求为准' },
      { q: '材料：你排练三次，用时 24、26、25 分钟，教席给的报告时间是 25 分钟。主线共 16 页。要不要改？改多少？', en: "You rehearse three times and need 24, 26 and 25 minutes; the chair allows 25 minutes for the talk. The main part has 16 slides. Decide whether you need to change anything, and if so, how much.", s: ['平均 25 分钟，正好卡在上限，没有余量；正式讲通常更慢。', '目标 \\(25\\times0.9=22.5\\) 分钟，要减 2.5 分钟。', '平均每页 \\(25/16\\approx1.56\\) 分钟，\\(2.5/1.56\\approx1.6\\)，约 2 页。'], a: '要改：主线砍掉 2 页放进备用页，另外标出 2–3 页可以跳过，并在第 7 页写上检查点（约 11 分钟）' },
      { q: '材料（口头稿）："然后呢，这个图是关于成功率的，这里有很多柱子，然后 H 是最高的，然后 I 是第二，然后……"改成四句话，用在同一张图上。', en: "A spoken script reads: \"So, um, this figure is about success rates, there are lots of bars here, and then H is the highest, and then I is second, and then …\" Rewrite it as four sentences to be used with the same figure.", s: ['第一句说坐标轴，第二句指路，第三句给结论，第四句过渡。', '删掉"然后"，每句说完停一拍。'], a: '参考："横轴是七种方法，纵轴是统一评测上的成功率。请看最左边两根红色的柱子。它们都先重建形状，成功率超过 80%。那么代价是什么？下一页看速度。"' }
    ],
    summary: [
      { t: '选内容', d: '先定听众要带走的答案，其余做备用页' },
      { t: '故事线', d: '麻烦 → 原因 → 办法 → 谁更好 → 怎么选 → 还缺什么' },
      { t: '每一页', d: '标题写结论，正文放一张证据图，细节用嘴说' },
      { t: '字号', d: '正文至少 24 磅，坐到最后一排检查', f: '\\alpha\\approx h/d' },
      { t: '时间', d: '页数 ≈ 分钟 × 0.9 ÷ 1.5；设检查点，标可跳过的页' },
      { t: '上台', d: '吸 4 秒呼 6 秒，背熟前三句，每个路口备一句' }
    ],
    read: [
      { b: 'naegle', s: '规则 1–4、7–8', t: '一页一个意思、一分钟一页、标题给结论、控制信息量' },
      { b: 'craft', s: '第 16 章', t: '研究报告与书面论文的不同' }
    ]
  });
})();
