/* IN2107 第 5 章：写论文。研究问题、大纲、篇幅、段落、比较式综述、摘要、修改 */
(function () {
  const { seg, fmt, clamp, lerp, range } = LA, L = LIB_in2107, V = { x: [0, 12.5], y: [0, 10] };
  const KS = Object.keys(L.M), HOW = { '端到端检测': 'orange', '先补全深度': 'blue', '先重建形状': 'green', '触觉闭环': 'purple' };
  const cyc = (s, k, d) => { const i = KS.indexOf(s[k]); let j = i; do { j = (j + d + KS.length) % KS.length; } while (KS[j] === s.A && k === 'B' || KS[j] === s.B && k === 'A'); s[k] = KS[j]; };

  RCI.chapter(5, {
    title: '写论文', en: 'Writing the Seminar Paper',
    intro: { need: '第 2 章的读书卡和第 4 章的对比矩阵。', goals: ['把题目改写成一个有边界、有比较、有标准的研究问题', '排出"先解释、后使用"的大纲，并把 7–14 页分到各节', '写出"主题句 → 证据 → 解释 → 过渡"的段落', '把"某某提出了……"的流水账改成按维度比较的综述', '按职责和比例写出一段摘要，并用反向大纲检查全文'] },
    steps: [
      {
        sec: 'A 骨架', title: '研究问题：好问题自带一张答案表',
        why: ['手里有矩阵和读书卡，直接动笔会写成大杂烩。', '一个清楚的问题决定了哪些论文要写、哪些列要留、结论长什么样。', '日常：问"吃什么"没完没了，问"附近 15 欧以内哪家面最好"马上有答案｜研讨课：引言最后一段就该写出研究问题'],
        g: { q: '哪一个更适合当 10 页综述的研究问题？', o: ['同一评测上，补全和重建谁更准更快', '机器人抓取透明物体的技术发展与未来趋势', '玻璃物体为什么让机器人很难抓起来'], a: 0, why: '它说清了比较谁（补全深度和重建形状两类做法）、按什么标准、在什么条件下比，读者看完问题就知道答案会是一张怎样的表。' },
        q: '材料有了，第一笔该写什么？',
        body: '<b>研究问题</b>（research question, RQ）由四块拼成：<b>对象</b>、<b>比较谁</b>、<b>按什么标准</b>、<b>在什么条件下</b>。点画面里的四块积木，填上或拿掉。<br>检验办法：看着问题，能不能画出一张<b>空的答案表</b>？行是比较的对象，列是标准。画不出来，就说明还缺一块。<br>综述的研究问题要能靠<b>文献</b>回答。"怎样造出最好的抓取机器人"需要你自己做实验，不适合。一篇 7–14 页的论文有一个主问题就够，最多拆成两三个子问题。',
        bodyS: '去药店说"我不舒服"，店员没法拿药；说"大人，发烧 38 度，有没有不犯困的"，立刻能从架子上拿下两盒给你挑。<br>四块积木填满以后，右边会<b>自动长出一张空表</b>，等你往里填数字。积木缺一块，表就缺一边，写到一半才发现就晚了。先填一块，再填两块，看表怎么长。',
        one: '对象、比较、标准、条件齐了，答案表就画得出来。', next: '问题有了，章节按什么顺序排？',
        mis: '"研究问题就是题目"——题目是名词短语，研究问题是一句能被回答的问句，两者都要有。',
        drag: '点左边四块积木，填上或拿掉',
        scene: '2d', view: V,
        init(s) { s.on = [1, 0, 0, 0]; s.N = [['对象', '抓取透明物体', '机器人', 'teal'], ['比较谁', '先补全深度 / 先重建形状', '还没定', 'blue'], ['标准', '统一评测成功率、感知耗时', '还没定', 'orange'], ['条件', '2019 年以后，有真机实验', '还没定', 'purple']]; },
        tap(g, s, p) { s.N.forEach((_, i) => { if (L.hit(p, .3, 7.5 - i * 1.6, 5.3, 1.35)) s.on[i] = +!s.on[i]; }); },
        draw(g, s, t) {
          const o = s.locked ? [0, 0, 0, 0] : s.on; s.N.forEach(([n, a, b, c], i) => { const y = 7.5 - i * 1.6; g.rect(.3, y, 5.3, 1.35, { fill: o[i] ? c : 'panel', fa: o[i] ? .15 : 1, c: o[i] ? c : 'line', w: o[i] ? 3 : 1.5, r: 12 }); g.text(.6, y + .95, n, { align: 'left', fs: 13, bold: 1, c: o[i] ? c : 'mut', bg: false }); g.text(.6, y + .42, o[i] ? a : b, { align: 'left', bold: 1, fs: 16, c: o[i] ? 'ink' : 'gray', bg: false }); g.text(5.3, y + .67, o[i] ? '✓' : '+', { align: 'right', bold: 1, fs: 20, c: o[i] ? c : 'gray', bg: false }); });
          g.text(9.2, 9.35, '你能画出的答案表', { bold: 1, fs: 16, bg: false }); const rows = o[1] ? ['先补全深度', '先重建形状'] : ['？'], cols = o[2] ? ['成功率', '耗时'] : ['？'], x0 = 6.2, y0 = 8.6, w0 = 2.2, cw = 3.8 / cols.length;
          g.rect(x0, y0 - .8, w0, .8, { fill: 'line', fa: .4, c: 'line', r: 0 }); cols.forEach((c, j) => { g.rect(x0 + w0 + j * cw, y0 - .8, cw, .8, { fill: o[2] ? 'orange' : 'red', fa: .15, c: 'line', r: 0 }); g.text(x0 + w0 + (j + .5) * cw, y0 - .4, c, { bold: 1, fs: 15, c: o[2] ? 'orange' : 'red', bg: false }); });
          rows.forEach((r, i) => { const y = y0 - 1.9 - i * 1.1; g.rect(x0, y, w0, 1.1, { fill: o[1] ? 'blue' : 'red', fa: .13, c: 'line', r: 0 }); g.text(x0 + w0 / 2, y + .55, r, { bold: 1, fs: 14.5, c: o[1] ? 'blue' : 'red', bg: false }); cols.forEach((c, j) => { g.rect(x0 + w0 + j * cw, y, cw, 1.1, { fill: 'panel', c: 'line', r: 0 }); g.text(x0 + w0 + (j + .5) * cw, y + .55, o[1] && o[2] ? '待填' : '？', { fs: 14, c: 'mut', bg: false }); }); });
          if (o[3]) g.text(9.2, 5.0, '范围：2019 年以后，有真机实验', { fs: 13.5, c: 'purple', bold: 1, bg: false }); const n = o.reduce((a, b) => a + b, 0); g.text(9.2, 3.6, ['缺四块', '缺三块', '缺两块', '还缺一块', '可以动笔了'][n], { bold: 1, fs: 22, c: n === 4 ? 'green' : 'red', bg: false });
          const q = (o[3] ? '在 2019 年以后、有真机实验的研究中，' : '') + (o[0] ? '抓取透明物体时，' : '机器人') + (o[1] ? '先补全深度和先重建形状两类方法' : o[0] ? '各种方法' : '的各种方法') + (o[2] ? '在统一评测成功率和感知耗时上有什么差别？' : '怎么样？'); g.rect(.3, .25, 11.9, 1.75, { fill: n === 4 ? 'green' : 'panel', fa: n === 4 ? .12 : 1, c: n === 4 ? 'green' : 'line', w: 2, r: 12 }); g.text(6.25, 1.12, L.wrap(q, 11.2 * g.ux, 16.5), { bold: 1, fs: 16.5, bg: false });
        }
      },
      {
        sec: 'A 骨架', title: '大纲：先解释，后使用',
        why: ['上一步定了问题，下一件事是安排读者先看什么。', '读者碰到没解释过的词就会卡住，回头翻，然后放弃。', '日常：菜谱先列材料再写步骤｜研讨课：先写大纲给指导老师看，十分钟就能避免重写三天'],
        q: '章节按什么顺序排？',
        body: '一条规则管住顺序：<b>每个概念，先解释，再使用</b>。画面里红色箭头表示"这里用到了还没讲的东西"。拖动左边的圆点调整顺序，直到红色箭头全部消失。<br>综述论文的常见骨架：引言（问题和 RQ）→ 背景 → 评价标准 → 按<b>思路</b>分的方法各节 → 比较与讨论 → 局限 → 结论。<br>方法各节的标题来自对比矩阵的分组，<b>不要</b>按论文一篇一节。结论不加新内容，只回答 RQ。',
        bodyS: '搭积木塔，下面那块没放稳，上面就悬空。红箭头就是<b>悬空的积木</b>：这一节踩着后面才出现的东西。<br>把它们上下拖一拖，等红箭头一根不剩，塔就稳了。注意看，通常不止一种排法是对的。拿不准谁该在前，就问一句：不知道这个，能看懂那个吗？如果看不懂，就把它往前挪一格。',
        one: '每个概念先解释后使用，红箭头为零。', next: '顺序有了，7–14 页怎么分给各节？',
        note: '依赖关系是按这个示例题目写的。有些教席提供固定的章节模板，以你的教席为准。',
        drag: '拖左边的圆点，上下调整顺序',
        knobs: [{ type: 'button', label: '看一种参考顺序', on(s) { s.o.ord = [0, 1, 2, 3, 4, 5, 6, 7]; } }],
        scene: '2d', view: V,
        init(s) { s.N = [['引言：问题和 RQ', 'teal'], ['背景：深度相机为何失灵', 'gray'], ['评价标准：成功率、统一评测', 'orange'], ['方法一：先补全深度', 'blue'], ['方法二：先重建形状', 'green'], ['比较与讨论：对比矩阵', 'purple'], ['局限与空白', 'red'], ['结论：回答 RQ', 'teal']]; s.D = [[1, 0], [2, 0], [3, 1], [4, 1], [3, 2], [4, 2], [5, 3], [5, 4], [6, 5], [7, 5], [7, 6]]; },
        draw(g, s, t) {
          s.o = L.sort(g, s, 'q', 8, { x: .3, y: 9.6, w: 6.6, h: .94, gap: .2, init: [5, 0, 3, 2, 1, 4, 7, 6], hc: i => s.N[i][1], draw: (i, r, x, y, on) => { g.rect(x, y, 6.6, .94, { fill: s.N[i][1], fa: on ? .3 : .12, c: s.N[i][1], w: on ? 3 : 1.8, r: 10 }); g.text(x + (g.ux < 40 ? .75 : .85), y + .47, `${r + 1}　${s.N[i][0]}`, { align: 'left', bold: 1, fs: g.ux < 40 ? 12.5 : 15.5, bg: false }); } });
          const bad = s.D.filter(([a, b]) => s.o.ord.indexOf(a) < s.o.ord.indexOf(b)); s.bad = bad.length; bad.forEach(([a, b], i) => { const y1 = s.o.p[a][1], y2 = s.o.p[b][1], x = 7.05, d = 1 + Math.abs(y1 - y2) * .42; g.curve([x, y1], [x + d, y1], [x + d, y2], [x + .15, y2], { c: 'red', w: 2.5, a: .8 }); g.arrow(x + .3, y2, x, y2, { c: 'red', w: 2.5 }); });
          g.text(11, 8.9, bad.length, { bold: 1, fs: g.ux < 40 ? 34 : 54, c: bad.length ? 'red' : 'green', bg: false }); g.text(11, g.ux < 40 ? 7.6 : 7.9, bad.length ? '处用到了\n还没讲的内容' : '顺序成立', { bold: 1, fs: g.ux < 40 ? 12 : 15, c: bad.length ? 'red' : 'green', bg: false });
        },
        info: s => { if (!s.o || !s.bad) return '<span class="ok">没有悬空的章节。</span>'; const [a, b] = s.D.find(([a, b]) => s.o.ord.indexOf(a) < s.o.ord.indexOf(b)); return `例如："${s.N[a][0]}"排在"${s.N[b][0]}"前面，却要用到它。`; }
      },
      {
        sec: 'A 骨架', title: '7–14 页怎么分',
        why: ['上一步排好了顺序，还没有说每节写多少。', '先分页再写，才不会背景写了四页，比较只剩半页。', '日常：旅行前先分好每个城市几天｜研讨课：页数超了要砍，先砍背景，别砍比较'],
        q: '7–14 页怎么分给各节？',
        body: '拖动分隔点，给五个部分分页数；上面的小纸片会按颜色填满。<br>经验分法（10 页）：引言 1、背景 1.5、方法综述 3.5、比较与讨论 3、局限和结论 1。<b>比较与讨论</b>对应官方点名的能力"分析并比较性地评价"，不应少于方法综述的一半。<br>再算密度：\\[\\text{每篇页数}=\\frac{\\text{方法综述页数}}{\\text{重点论文篇数}}\\]低于 0.15 页（大约六七行），每篇只能写"谁做了什么"。官方范围是 7–14 页；参考文献、标题页算不算在内，用什么模板，以你的教席为准。',
        bodyS: '一只行李箱，衣服塞满了就放不下相机。很多人把<b>背景</b>这件大衣先塞进去，最后<b>比较</b>这台相机只能拎在手上。<br>先拖动分隔点，把相机的位置留出来。右下角会告诉你，每篇论文分到了几行字。再把论文篇数往上拉，看每篇分到的地方怎么缩水：箱子没变大，塞的东西多了，每件都皱成一团。',
        one: '先给比较留足篇幅，再分其他部分。', next: '每节里面是一个个段落。段落怎么搭？',
        ex: { q: '总共 12 页，引言 1、背景 2、比较 3.5、局限和结论 1.5，其余给方法综述，写 16 篇重点论文。每篇多少页？', s: ['方法综述：\\(12-1-2-3.5-1.5=4\\) 页', '\\(4\\div16=0.25\\) 页'], a: '每篇约 0.25 页，四分之一页，写得开' },
        note: '分法是经验建议，不是官方规定。',
        drag: '拖动彩条上的四个分隔点',
        knobs: [{ k: 'N', label: '总页数', min: 7, max: 14, step: 1, val: 10, unit: ' 页', on(v, s) { const k = v / s.o; s.c = s.c.map(x => Math.round(x * k * 4) / 4); s.o = v; } }, { k: 'm', label: '重点论文', min: 5, max: 30, step: 1, val: 14, unit: ' 篇' }],
        scene: '2d', view: V,
        init(s) { s.o = 10; s.c = [1, 2.5, 6, 9]; s.h = range(4, () => [0, 0]); s.nm = [['引言', 'teal'], ['背景', 'gray'], ['方法综述', 'blue'], ['比较与讨论', 'purple'], ['局限、结论', 'orange']]; },
        draw(g, s, t) {
          const cut = [0, ...s.c, s.N], X = v => .6 + v / s.N * 11.3, W = 11.6 / 7, k0 = seg(t, 0, 1);
          for (let i = 0; i < s.N; i++) { const x = .45 + (i % 7) * W, y = g.narrow ? 7.55 - Math.floor(i / 7) * 2.6 : 7.35 - Math.floor(i / 7) * 2.35; L.page(g, x, y, 1.4, 2.05); s.nm.forEach(([, c], j) => { const a = Math.max(cut[j], i) - i, b = Math.min(cut[j + 1], i + 1) - i; if (b > a) { g.rect(x + .1, y + 1.95 - b * 1.85 * k0, 1.2, (b - a) * 1.85 * k0, { fill: c, fa: .3, c: null, r: 2 }); } }); L.lines(g, x + .22, y + 1.75, .95, 8, .22, { w: 1.6, a: .7 }); g.text(x + .7, y, i + 1, { fs: 12, c: 'mut', dy: 9, bg: false }); }
          const y = 3.1; s.nm.forEach(([n, c], j) => { const a = cut[j], b = cut[j + 1], w = X(b) - X(a); g.rect(X(a), y, w, .85, { fill: c, fa: .28, c, r: 5 }); g.text((X(a) + X(b)) / 2, y + .42, fmt(b - a, 2).replace(/\.?0+$/, ''), { bold: 1, fs: 16, c, bg: false }); g.text((X(a) + X(b)) / 2, y, n, { fs: 13, bold: 1, c, dy: j % 2 ? 31 : 15, bg: false }); });
          s.h.forEach((p, i) => { p[0] = X(s.c[i]); p[1] = y + .85; g.handle('d' + i, p, { c: 'ink', r: 7, lockY: true, min: [X((i ? s.c[i - 1] : 0) + .25), 0], max: [X((i < 3 ? s.c[i + 1] : s.N) - .25), 9], on: q => { s.c[i] = Math.round((q[0] - .6) / 11.3 * s.N * 4) / 4; } }); });
          const me = s.c[2] - s.c[1], cm = s.c[3] - s.c[2], d = me / s.m, w1 = cm < me / 2; s.v = [me, cm, d];
          g.box(3.2, 1.1, 5.4, 1.3, w1 ? '比较太少：有流水账的风险' : '比较的篇幅够用', { sub: g.ux < 40 ? `比较÷综述 = ${fmt(cm / me)}` : `比较 ${fmt(cm, 2)} 页 ÷ 综述 ${fmt(me, 2)} 页 = ${fmt(cm / me)}`, fill: w1 ? 'red' : 'green', fa: .1, c: w1 ? 'red' : 'green', tc: w1 ? 'red' : 'green', fs: g.ux < 40 ? 13 : 16 }); const w2 = d < .15; g.box(9.2, 1.1, 5.4, 1.3, w2 ? '每篇只够一两句话' : '每篇写得开', { sub: g.ux < 40 ? `${fmt(d)} 页／篇` : `${fmt(me, 2)} 页 ÷ ${s.m} 篇 = ${fmt(d)} 页／篇`, fill: w2 ? 'red' : 'green', fa: .1, c: w2 ? 'red' : 'green', tc: w2 ? 'red' : 'green', fs: g.ux < 40 ? 13 : 16 });
        }
      },
      {
        sec: 'B 段落', title: '段落积木：四块怎么排',
        g: { q: '要写一段话比较两类方法。第一句放什么最好？', o: ['先铺垫背景，一步步引到结论', '先把实验数字一个个摆出来', '开门见山，一上来就亮出结论'], a: 2, why: '读者常常只扫每段的第一句。结论放在第一句，把这些句子连起来就是全文的主线；数字和解释跟在后面支撑它。' },
        q: '一个段落怎么搭？',
        body: '一段只说<b>一件事</b>，按四种积木排：<br>① <b>主题句</b>（topic sentence）：先给结论；<br>② <b>证据</b>：数字、出处；<br>③ <b>解释</b>：为什么会这样，说明什么；<br>④ <b>过渡</b>：把读者带到下一段。<br>画面里五句话打乱了，拖动排好。放对的会变绿。<br>初稿里最常缺的是<b>解释</b>：只摆数字，不说意味着什么。检查时逐段问："所以呢？"答不上来，就缺一句解释。',
        bodyS: '像给朋友讲八卦：先说"<b>他俩分手了</b>"，再说你看到了什么，接着说为什么，最后说"后来还有更精彩的"。没有人会先报三个日期再说结论。<br>把五块积木按这个顺序拖好，结论那块永远在最上面。要是放在最下面，听的人前半段一直在猜你想说什么，等答案出来，他已经累了。',
        one: '主题句 → 证据 → 解释 → 过渡，一段一件事。', next: '积木搭对了，每一块本身够结实吗？',
        note: '示例中的论文和数字是虚构的。两句证据谁先谁后都说得通，这里先写慢的再写快的，好接上后面的解释。',
        drag: '拖左边的圆点，把句子排好',
        knobs: [{ type: 'button', label: '看参考顺序', on(s) { s.o.ord = [0, 1, 2, 3, 4]; } }],
        scene: '2d', view: V,
        init(s) { s.T = [['主题句', '先重建形状的一类方法成绩最好，速度却相差约八倍。', 'red'], ['证据', 'H 在统一评测上达到 84%，每次感知耗时 2.5 秒 [H]。', 'blue'], ['证据', 'I 沿用同样的思路，成功率 82%，只需 0.3 秒 [I]。', 'blue'], ['解释', '差别来自 I 重复利用了已经算好的场景特征，说明慢并非这类方法的本性。', 'green'], ['过渡', '既然速度不再是障碍，下一段讨论它们在堆叠场景中的表现。', 'purple']]; },
        draw(g, s, t) {
          s.o = L.sort(g, s, 'q', 5, { x: .3, y: 9.6, h: 1.45, gap: .22, init: [2, 4, 0, 3, 1], hc: (i, r) => i === r ? 'green' : 'gray', fixed: s.locked, draw: (i, r, x, y, on) => { const ok = i === r && !s.locked, T = s.T[i]; g.rect(x, y, 11.9, 1.45, { fill: ok ? 'green' : 'panel', fa: ok ? .12 : 1, c: on ? 'ink' : ok ? 'green' : 'line', w: on || ok ? 2.8 : 1.5, r: 12 }); g.text(x + .85, y + .72, L.wrap(T[1], 8.2 * g.ux, 16), { align: 'left', fs: 16, bg: false }); g.text(x + 11.6, y + .72, ok ? T[0] + ' ✓' : '？', { align: 'right', bold: 1, fs: 16, c: ok ? T[2] : 'gray', bg: false }); } });
          const n = s.o.ord.filter((v, r) => v === r).length; if (!s.locked) g.text(6.25, .75, n === 5 ? '全段成立：结论先行，数字支撑，解释收束' : `${n} / 5 块放对了`, { bold: 1, fs: 18, c: n === 5 ? 'green' : 'mut', bg: false });
        }
      },
      {
        sec: 'B 段落', title: '句子手术：换掉说了等于没说的词',
        why: ['上一步搭好了段落，可积木里常常是空心砖。', '把模糊词换成数字、名字和条件，读者就没有可追问的漏洞。', '日常："马上到"和"还有 8 分钟到"｜研讨课：答辩时最常见的追问，都是论文里的模糊词招来的'],
        q: '每一块积木本身够结实吗？',
        body: '下面是一句典型的初稿，五处红色都是<b>模糊词</b>。点每一行，把它换成具体的说法，看右边的追问一条条消失。<br>常见的五类毛病：<b>数量</b>（很多、大量）、<b>评价</b>（不错、显著）、<b>指代</b>（它、这种方法）、<b>比较对象</b>缺失、<b>幅度</b>缺失。<br>"显著"（significant）在科学写作里有统计学含义，没有做过检验就不要用。<br>另外两条：一句话只说一件事，超过两行就拆；写论文做过的事用主动说法，例如"作者测试了"。',
        bodyS: '一桶水，桶壁有五个洞。每个模糊词就是一个洞，读者的问题从洞里漏出来："多少？多好？谁？和谁比？好多少？"<br>点一行，就<b>堵上一个洞</b>。五个都堵上，这句话才端得住水，别人想问也找不到缝。改完以后回头读一遍底下那句话，它变长了一点，可是没有一个字是空的。',
        one: '数量、名字、条件写清楚，读者就没有可追问的洞。', next: '句子扎实了。最难写的"相关工作"怎么才不是流水账？',
        drag: '点每一行，替换模糊词',
        knobs: [{ type: 'button', label: '全部改好', on(s) { s.on = [1, 1, 1, 1, 1]; } }, { type: 'button', label: '恢复初稿', on(s) { s.on = [0, 0, 0, 0, 0]; } }],
        scene: '2d', view: V,
        init(s) { s.on = [1, 0, 0, 0, 0]; s.W = [['很多方法', '6 种方法', '多少种？'], ['取得了不错的效果', '在统一评测上超过了 52% 的基线', '多好才算不错？'], ['它', 'H（先重建形状）', '"它"是谁？'], ['比以前的方法', '比 D（先补全深度）', '以前的哪一个？'], ['好很多', '高 10 个百分点（84% 对 74%）', '好多少？']]; s.pre = ['近年来，', '', '，其中', '', '']; },
        tap(g, s, p) { s.W.forEach((_, i) => { if (L.hit(p, .3, 7.95 - i * 1.2, 11.9, 1.05)) s.on[i] = +!s.on[i]; }); },
        draw(g, s, t) {
          g.text(2.3, 9.45, '初稿', { bold: 1, fs: 15, c: 'red', bg: false }); g.text(6.6, 9.45, '改稿', { bold: 1, fs: 15, c: 'green', bg: false }); g.text(10.9, 9.45, '读者的追问', { bold: 1, fs: 15, c: 'mut', bg: false });
          s.W.forEach(([a, b, q], i) => { const y = 7.95 - i * 1.2, on = s.on[i]; g.rect(.3, y, 4, 1.05, { fill: 'red', fa: on ? .04 : .15, c: on ? 'line' : 'red', w: on ? 1 : 2.5, r: 10 }); g.text(2.3, y + .52, a, { bold: !on, fs: 16, c: on ? 'gray' : 'red', bg: false }); if (on) g.line(1.1, y + .52, 3.5, y + .52, { c: 'gray', w: 2 }); g.arrow(4.4, y + .52, 4.85, y + .52, { c: on ? 'green' : 'line', w: 3 }); g.rect(4.95, y, 4.4, 1.05, { fill: on ? 'green' : 'panel', fa: on ? .13 : .5, c: on ? 'green' : 'line', w: on ? 2.5 : 1, r: 10, dash: on ? null : true }); g.text(7.15, y + .52, on ? b : '点我', { bold: on, fs: on ? 15 : 14, c: on ? 'green' : 'gray', bg: false, max: 4.2 * g.ux }); g.text(10.9, y + .52, on ? '（没话问了）' : q, { bold: !on, fs: 15, c: on ? 'line' : 'orange', bg: false }); });
          const T = s.W.map((w, i) => s.pre[i] + (s.on[i] ? w[1] : w[0])).join('').replace('近年来，6', '2019 年以来，6') + '。', n = LA.sum(s.on); g.rect(.3, .35, 11.9, 2.15, { fill: n === 5 ? 'green' : 'panel', fa: n === 5 ? .1 : 1, c: n === 5 ? 'green' : 'line', w: 2, r: 12 }); g.text(6.25, 1.45, L.wrap(T, 11.2 * g.ux, 17), { bold: 1, fs: 17, bg: false });
        }
      },
      {
        sec: 'C 综述', title: '相关工作一节，怎么写',
        g: { q: '相关工作一节把 15 篇论文逐篇介绍，篇篇准确，导师却让重写。最可能因为？', o: ['每篇的方法步骤写得太简略', '开头的句式应该每段换一换', '看不出这些论文之间的关系'], a: 2, why: '逐篇罗列等于把读书卡念了一遍。谁和谁同路、差在哪里、哪条路走得更远，都要读者自己去拼，你的判断也没有露面。' },
        q: '相关工作怎样才不是流水账？',
        body: '同样八篇论文，切换两种排法：<br><b>按论文排</b>：一篇一句，主语总是作者。换掉任何一句的位置，意思都不变，说明句子之间没有关系。<br><b>按问题排</b>：先按"思路"分组，每组第一句给出<b>这一组的共同点和结论</b>，再写组内差别，主语是方法和性质。<br>学院的行为守则也写明：不加思考地把引文串在一起，不算你自己的贡献。你的贡献就在<b>分组、比较、判断</b>里。',
        bodyS: '介绍一个班：念花名册，"张三，李四，王五……"，听完什么也没记住；换成"这个班分三拨，一拨爱踢球，一拨爱画画，一拨两样都爱"，马上有了画面。<br>点一下切换，看八张卡片从一条<b>长队</b>，飞成几个<b>小组</b>。再切回去一次，试着只凭长队说出谁和谁是一类，你会发现很难。',
        one: '按思路分组，每组先说结论，再说组内差别。', next: '组分好了，一个比较句具体怎么写出来？',
        knobs: [{ type: 'chips', k: 'm', label: '排法', opts: [['list', '按论文排（流水账）'], ['theme', '按问题排（比较）']], val: 'theme', on(v, s) { s.man = 1; } }],
        scene: '2d', view: V,
        init(s) { s.G = [['端到端检测', ['G', 'B'], '最快，成绩垫底', '不管中间过程，直接出抓取点。\n0.05 秒，成功率 52%–71%。'], ['先补全深度', ['K', 'D'], '沿用旧规划器，成绩居中', '只修好感知的输入。\n0.12–0.8 秒，成功率 74%–80%。'], ['先重建形状', ['H', 'I', 'E'], '成绩最高，速度差别大', '先得到完整的三维形状。\n0.3–6 秒，成功率 76%–84%。'], ['触觉闭环', ['J'], '自成一支，没有可比数据', '用触觉边抓边修正。\n缺统一评测。']]; s.y = KS.slice().sort((a, b) => L.P[a].y - L.P[b].y || (a < b ? -1 : 1)); s.p = {}; },
        draw(g, s, t, dt) {
          const th = s.locked || (!s.man && t < 1.2) ? 'list' : s.m, tg = {}; s.y.forEach((k, i) => { tg[k] = [1.2, 8.75 - i * 1.13]; }); if (th === 'theme') s.G.forEach(([, ks], i) => ks.forEach((k, j) => { tg[k] = [.95 + j * .82, 8.0 - i * 2.33]; }));
          s.a = (s.a || 0) + ((th === 'theme' ? 1 : 0) - (s.a || 0)) * Math.min(1, (dt || 0) * 4); const a = clamp(s.a * 2.2 - 1.15, 0, 1), z = clamp(1 - s.a * 2.4, 0, 1);
          if (a > .01) s.G.forEach(([n, , c, d], i) => { const y = 7.2 - i * 2.33, q = HOW[n]; g.rect(.2, y, 12.1, 2.1, { fill: q, fa: .1 * a, c: q, a, w: 2, r: 14 }); g.text(3.5, y + 1.55, `${n}：${c}`, { align: 'left', bold: 1, fs: 17, c: q, a, bg: false }); g.text(3.5, y + .68, d, { align: 'left', fs: 14.5, a, bg: false }); });
          if (z > .01) s.y.forEach((k, i) => { const y = 8.75 - i * 1.13; g.text(1.9, y, `"${k} 等人（${L.P[k].y}）提出了${L.P[k].t}。"`, { align: 'left', fs: 15, c: 'mut', a: z, bg: false }); });
          if (z > .01 && !s.locked) g.text(9.9, 5, '换换顺序也没人发现', { fs: 15, bold: 1, c: 'red', a: z, rot: .12, bg: false });
          KS.forEach(k => { const p = s.p[k] || (s.p[k] = tg[k].slice()); p[0] += (tg[k][0] - p[0]) * Math.min(1, (dt || 0) * 5); p[1] += (tg[k][1] - p[1]) * Math.min(1, (dt || 0) * 5); g.node(...p, k, { r: g.narrow ? 12 : 20, fill: HOW[L.M[k].how], c: 'white', tc: 'white', fs: g.narrow ? 14 : 16 }); });
        },
        info: s => s.m === 'list' ? '主语：作者。句子之间没有"但是""同样""因此"。' : '主语：方法。每组第一句就是一个判断，读者可以同意或反对。'
      },
      {
        sec: 'C 综述', title: '从矩阵到比较句：同、异、所以',
        why: ['上一步分好了组，组内还要一篇一篇地比。', '比较句有固定骨架，照着矩阵填，就不会写成两句各说各话。', '日常："两款都防水，A 轻一半，所以跑步选 A"｜研讨课：写不出"所以"，说明还没有比完'],
        q: '一个比较句具体怎么写？',
        body: '骨架三段：<br><b>同</b>："A 和 B 都……"，先立共同点，说明它们可比；<br><b>异</b>："A ……，而 B ……"，同一个维度、同一个单位；<br><b>所以</b>："因此，在……条件下……更合适"，这是你的判断。<br>点论文圆牌两侧的箭头换论文，再点中间的行，选要写进句子的维度。下面的句子由矩阵里的数据<b>现拼出来</b>：相同的维度进"同"，不同的进"异"。<br>选的维度要服务研究问题，两三个就够，把所有列都写进去又成了流水账。',
        bodyS: '两个人站在一起比身高，要先<b>站在同一块地上</b>（同），再看<b>谁高多少</b>（异），最后说<b>谁能摸到书架</b>（所以）。<br>换两篇论文，点几行，看下面那段话自己长出来。如果只出来"异"，没有"所以"，读者会问：然后呢？把一篇换成没有统一成绩的 J，看看"所以"会变成什么样。',
        one: '先说同，再说异，最后说"所以在什么条件下选谁"。', next: '正文写完了，最短也最难的摘要怎么写？',
        mis: '"A 的成功率是 84%，B 的速度是 0.3 秒"——两边说的不是同一个维度，不构成比较。',
        drag: '点圆牌旁的箭头换论文，点中间的行选维度',
        scene: '2d', view: V,
        init(s) { s.A = 'H'; s.B = 'I'; s.on = { how: 1, f: 1, t: 1 }; s.R = [['how', '思路'], ['in', '输入'], ['f', '统一评测'], ['t', '感知耗时'], ['cl', '堆叠场景'], ['da', '公开数据']]; s.fv = (k, c) => { const v = L.M[k][c]; return c === 'f' ? (v == null ? '无' : v + '%') : c === 't' ? v + ' s' : c === 'cl' ? (v ? '测过' : '没测') : c === 'da' ? (v ? '公开' : '未公开') : v; }; },
        tap(g, s, p) { [['A', .5, -1], ['A', 2.9, 1], ['B', 8.8, -1], ['B', 11.2, 1]].forEach(([k, x, d]) => { if (L.hit(p, x, 8.2, .8, 1.2)) cyc(s, k, d); }); s.R.forEach(([c], i) => { if (L.hit(p, .3, 7.1 - i * .78, 11.9, .7)) s.on[c] = s.on[c] ? 0 : 1; }); },
        draw(g, s, t) {
          [['A', 2.1], ['B', 10.4]].forEach(([k, x]) => { const id = s[k], c = HOW[L.M[id].how]; g.node(x, 8.8, id, { r: 27, fill: c, c: 'white', tc: 'white', fs: 22 }); g.text(x - 1.2, 8.8, '◀', { fs: 20, c: 'mut', bg: false }); g.text(x + 1.2, 8.8, '▶', { fs: 20, c: 'mut', bg: false }); }); g.text(6.25, 8.8, '比较', { bold: 1, fs: 18, bg: false });
          s.R.forEach(([c, n], i) => { const y = 7.1 - i * .78, on = s.on[c], a = s.fv(s.A, c), b = s.fv(s.B, c), eq = a === b; g.rect(.3, y, 11.9, .7, { fill: on ? (eq ? 'teal' : 'orange') : 'panel', fa: on ? .16 : .7, c: on ? (eq ? 'teal' : 'orange') : 'line', w: on ? 2.5 : 1, r: 8 }); g.text(2.1, y + .35, a, { fs: 15.5, bold: on, bg: false }); g.text(10.4, y + .35, b, { fs: 15.5, bold: on, bg: false }); g.text(6.25, y + .35, `${on ? '✓ ' : ''}${n}${on ? (eq ? '　相同' : '　不同') : ''}`, { fs: 14.5, bold: on, c: on ? (eq ? 'teal' : 'orange') : 'mut', bg: false }); });
          const E = s.R.filter(([c]) => s.on[c]), eq = E.filter(([c]) => s.fv(s.A, c) === s.fv(s.B, c)), ne = E.filter(([c]) => s.fv(s.A, c) !== s.fv(s.B, c)), a = L.M[s.A], b = L.M[s.B], w = { how: k => `采用"${L.M[k].how}"的思路`, in: k => `使用${L.M[k].in}`, f: k => L.M[k].f == null ? '没有统一评测成绩' : `统一评测为 ${L.M[k].f}%`, t: k => `感知耗时 ${L.M[k].t} 秒`, cl: k => L.M[k].cl ? '测过堆叠场景' : '没有测过堆叠场景', da: k => L.M[k].da ? '公开了数据' : '没有公开数据' };
          const S1 = eq.length ? `${s.A} 和 ${s.B} 都${eq.map(([c]) => w[c](s.A)).join('，都')}。` : '', S2 = ne.length ? `${s.A} ${ne.map(([c]) => w[c](s.A)).join('，')}；${s.B} ${ne.map(([c]) => w[c](s.B)).join('，')}。` : ''; let S3 = ''; if (s.on.f && s.on.t && a.f != null && b.f != null) { const hi = a.f >= b.f ? s.A : s.B, fa = a.t <= b.t ? s.A : s.B, ra = Math.max(a.t, b.t) / Math.min(a.t, b.t); S3 = hi === fa ? `因此在这两项上 ${hi} 都不落后，可以优先考虑。` : `因此追求精度选 ${hi}（高 ${Math.abs(a.f - b.f)} 个百分点），要求实时选 ${fa}（耗时只有对方的 ${fmt(100 / ra, 0)}%）。`; } else if (s.on.f && (a.f == null || b.f == null)) S3 = '因此两者的成功率目前无法直接比较。';
          s.S = [S1, S2, S3]; g.rect(.3, .1, 11.9, 2.75, { fill: 'panel', c: 'teal', w: 2, r: 12 }); let y = 2.65; [[S1, '同', 'teal'], [S2, '异', 'orange'], [S3, '所以', 'green']].forEach(([x, n, c]) => { g.text(.95, y - .24, n, { bold: 1, fs: 15, c, bg: false }); y -= Math.max(.5, L.para(g, 1.55, y, x || (n === '所以' ? '（选上"统一评测"和"感知耗时"，才写得出条件化的结论）' : '（没有选中的维度）'), 10.4, { fs: 14.5, c: x ? 'ink' : 'gray' })) + .12; });
        }
      },
      {
        sec: 'D 成稿', title: '摘要：把字数给结果',
        why: ['正文写完，摘要才写得出来，因为它是全文的浓缩。', '多数读者只看摘要，评分者也先看它。', '日常：简历上写做成了什么，比写公司介绍有用｜研讨课：摘要最后写，却放在最前面'],
        q: '最短也最难的摘要怎么写？',
        body: '第 2 章拆过五种句子，现在反过来写。难点不在有没有这五句，在<b>比例</b>：初稿常把一半字数花在背景上，结果只剩半句。<br>切换"初稿"和"改稿"，或者自己拖动分隔点。灰框是建议区间：背景和缺口各 10–20%，做法 20–30%，结果 30–40%，意义 10–15%。<br>综述论文的"结果"是<b>比较得出的结论</b>，要带数字和条件。写完核对三条：没有正文里没出现的内容；不放引用编号；缩写第一次出现写全称。字数上限以你的教席或模板为准。',
        bodyS: '电梯里碰到教授，你只有四十秒。前二十秒讲"随着科技发展"，他已经到了；先用几秒说<b>问题</b>，把大头留给<b>发现了什么</b>，他会按住开门键听完。<br>拖动分隔点，让绿色的"结果"成为最长的一段。先看初稿：灰色的背景占了快一半，绿色只剩窄窄一条。再切到改稿，对比一下教授听到了什么。',
        one: '结果占三到四成，背景别超过两成；摘要最后写。', next: '初稿齐了，怎么改才不白费力气？',
        ex: { q: '摘要限 200 个英文词，结果占 35%，做法占 25%，其余三部分平分。各多少词？', s: ['结果：\\(200\\times0.35=70\\)', '做法：\\(200\\times0.25=50\\)', '剩下 \\(200-70-50=80\\)，三部分各约 27'], a: '结果 70，做法 50，背景、缺口、意义各约 27 个词' },
        note: '比例区间是经验建议，不是官方规定。',
        drag: '拖动彩条上的四个分隔点',
        knobs: [{ type: 'chips', k: 'm', label: '版本', opts: [['bad', '初稿'], ['good', '改稿']], val: 'bad', on(v, s) { s.c = v === 'bad' ? [48, 60, 86, 94] : [14, 28, 54, 88]; s.tx = v; } }, { k: 'W', label: '字数上限', min: 100, max: 300, step: 10, val: 200, unit: ' 词' }],
        scene: '2d', view: V,
        init(s) { s.c = [48, 60, 86, 94]; s.tx = 'bad'; s.h = range(4, () => [0, 0]); s.R = [['背景', 'gray', 10, 20], ['缺口', 'red', 10, 20], ['做法', 'blue', 20, 30], ['结果', 'green', 30, 40], ['意义', 'purple', 10, 15]]; s.T = { bad: ['随着人工智能的飞速发展，机器人正在走进千家万户。玻璃制品在日常生活中十分常见，有着悠久的历史。', '透明物体很难抓。', '本文介绍了许多相关的方法，并对它们进行了总结和讨论。', '不同方法各有优缺点。', '未来仍有很大的研究空间。'], good: ['家用机器人需要抓取透明物体。', '但深度相机在透明表面失灵，各种补救方法又很少在相同条件下比较。', '本文选取 14 篇有真机实验的论文，按思路分为三类，比较统一评测成功率和感知耗时。', '先重建形状的方法成功率最高（76%–84%），其中最快的只需 0.3 秒；先补全深度的方法为 74%–80%；端到端方法最快，但不超过 71%。', '堆叠场景和触觉方法仍缺少可比的数据。'] }; },
        draw(g, s, t) {
          const cut = [0, ...s.c, 100], X = v => .6 + v / 100 * 11.3, up = g.ux < 40 ? 1 : 0, y = 7.5 + up; let ok = 0; s.R.forEach(([n, c, lo, hi], i) => { const a = cut[i], b = cut[i + 1], v = b - a, good = v >= lo - .5 && v <= hi + .5; ok += good; g.rect(X(a), y, X(b) - X(a), 1.1, { fill: c, fa: .28, c, w: 2, r: 5 }); if (v > 5) g.text(X((a + b) / 2), y + .55, g.ux < 40 && v < 9 ? `${Math.round(v)}%` : `${n}\n${Math.round(v)}%`, { bold: 1, fs: 13.5, c, bg: false, max: (X(b) - X(a)) * g.ux - 4 }); }); s.ok = ok;
          s.h.forEach((p, i) => { p[0] = X(s.c[i]); p[1] = y + 1.1; g.handle('d' + i, p, { c: 'ink', r: 7, lockY: true, min: [X((i ? s.c[i - 1] : 0) + 3), 0], max: [X((i < 3 ? s.c[i + 1] : 100) - 3), 10], on: q => { s.c[i] = Math.round((q[0] - .6) / 11.3 * 100); } }); }); g.text(.6, 9.35 + up, `摘要 ${s.W} 词怎么分`, { align: 'left', bold: 1, fs: 16, bg: false }); g.text(11.9, 9.35 + up, `${ok} / 5 部分在建议区间`, { align: 'right', bold: 1, fs: 15, c: ok === 5 ? 'green' : 'red', bg: false });
          const bx = i => .75 + i * 2.35; s.R.forEach(([n, c, lo, hi], i) => { const v = cut[i + 1] - cut[i], H = 1.7, yb = 5.1 + up, Yv = q => yb + Math.min(50, q) / 50 * H; g.rect(bx(i) + .1, Yv(lo), 1.5, Yv(hi) - Yv(lo), { fill: 'gray', fa: .18, c: 'gray', w: 1, r: 3 }); g.rect(bx(i) + .5, yb, .7, Yv(v) - yb, { fill: c, fa: .8, c: null, r: 3 }); g.text(bx(i) + .85, yb, `${n} ${Math.round(s.W * v / 100)} 词`, { fs: 13, bold: 1, c, dy: 13, bg: false }); g.line(bx(i), yb, bx(i) + 1.7, yb, { c: 'mut', w: 1.2 }); });
          g.rect(.4, .1, 11.7, 4.3 + up, { fill: 'panel', c: s.tx === 'good' ? 'green' : 'red', w: 2, r: 12 }); let yy = 4.2 + up; s.T[s.tx].forEach((x, i) => { g.rect(.6, yy - .55, .1, .42, { fill: s.R[i][1], c: null, r: 1 }); yy -= L.para(g, .9, yy - .1, x, 10.9, { fs: g.ux < 40 ? 12.5 : 15 }) + (g.ux < 40 ? .12 : .22); });
        }
      },
      {
        sec: 'D 成稿', title: '初稿写完，从哪里改起',
        g: { q: '初稿写完，第一件该做的修改是什么？', o: ['列出每段主旨，检查结构', '逐句查错别字和标点符号', '把用词换得更正式、更专业'], a: 0, why: '先改大的。如果某一段最后要整段删掉，之前给它改的错字就全白费了。做法是每段抄一句主旨，只看这张清单。' },
        q: '怎么改才不白费力气？',
        body: '<b>反向大纲</b>（reverse outline）：给写完的每一段抄一句主旨，不看正文，只看这张清单，逐条问："它在回答研究问题的哪一部分？"<br>• 说得出 → <b>保留</b>；<br>• 说不出 → <b>删除</b>，再心疼也删；<br>• 和前面重复 → <b>合并</b>。<br>点画面中每一段右边的按钮来判断。改完结构，再依次改<b>段落</b>（主题句）、<b>句子</b>（模糊词）、<b>格式和错字</b>。每一轮之间隔一天，或者请同学读一遍，效果远好于连改三遍。',
        bodyS: '搬家装车：先决定<b>哪些家具不要了</b>，再擦干净要带走的。有人先花一下午擦一张桌子，最后发现新家放不下。<br>七段话排在画面里，先别管措辞，只决定<b>留、删、并</b>。每删一段，右边省下来的篇幅都可以留给比较。注意第 6 段：东西没坏，只是家里已经有一件一样的，合成一件就好。',
        one: '先改结构，再改段落、句子，最后改错字。', next: '写的时候引用了别人的话和数字，怎么标才对？下一章。',
        drag: '点每段右边的按钮：保留 → 删除 → 合并',
        knobs: [{ type: 'button', label: '看参考判断', on(s) { s.v = s.a.slice(); } }],
        scene: '2d', view: V,
        init(s) { s.P = [['深度相机为什么在玻璃上失灵', .8], ['深度相机从 1980 年代到今天的发展', 1.2], ['先补全深度：D 和 K 的共同点与差别', 1], ['神经网络的基本原理', 1.1], ['先重建形状：H、I、E 的共同点与差别', 1.1], ['再次说明玻璃会让深度相机失灵', .5], ['两类方法在精度和速度上的取舍', .7]]; s.a = [0, 1, 0, 1, 0, 2, 0]; s.v = [0, 0, 0, 0, 0, 0, 0]; s.w = ['回答"为什么难"', '和问题无关', '回答"方法一怎样"', '读者已经知道', '回答"方法二怎样"', '和第 1 段重复', '直接回答 RQ']; },
        tap(g, s, p) { s.P.forEach((_, i) => { if (L.hit(p, 7.1, 7.75 - i * 1.17, 2.1, 1)) { s.v[i] = (s.v[i] + 1) % 3; s.tch = s.tch || {}; s.tch[i] = 1; } }); },
        draw(g, s, t) {
          if (s.locked) { g.text(.3, 9.35, '初稿（7 段）', { align: 'left', bold: 1, fs: 16, bg: false }); s.P.forEach((_, i) => { const y = 7.75 - i * 1.17; g.rect(.3, y, 11.9, 1, { fill: 'panel', c: 'line', r: 10 }); g.text(.6, y + .5, `第 ${i + 1} 段`, { align: 'left', fs: 14, c: 'mut', bg: false }); [0, 1].forEach(j => g.line(2.2, y + .66 - j * .34, 11.6 - j * 2.2, y + .66 - j * .34, { c: 'line', w: 4 })); }); return; }
          g.text(.3, 9.35, '每段的主旨', { align: 'left', bold: 1, fs: 16, bg: false }); g.text(8.15, 9.35, '你的判断', { bold: 1, fs: 16, bg: false }); g.text(11, 9.35, '还剩多少页', { bold: 1, fs: 16, bg: false }); let sum = 0, n = 0;
          s.P.forEach(([x, w], i) => { const y = 7.75 - i * 1.17, v = s.v[i], ok = v === s.a[i], c = ['green', 'red', 'gold'][v]; n += ok; if (v === 0) sum += w; else if (v === 2) sum += .1; const sh = s.tch && s.tch[i] || s.v.join() === s.a.join(); g.rect(.3, y, 6.6, 1, { fill: v === 0 ? 'panel' : c, fa: v === 0 ? 1 : .08, c: 'line', r: 10, a: v === 1 ? .6 : 1 }); g.text(.6, y + (sh ? .66 : .5), `${i + 1}　${x}`, { align: 'left', fs: 15, bold: v !== 1, c: v === 1 ? 'gray' : 'ink', bg: false, max: 6.2 * g.ux }); if (v === 1) g.line(.6, y + (sh ? .66 : .5), 5.6, y + (sh ? .66 : .5), { c: 'red', w: 2 }); if (sh && !s.locked) g.text(1.05, y + .26, s.w[i], { align: 'left', fs: 12.5, c: ok ? 'green' : 'red', bg: false }); L.btn(g, 7.1, y, 2.1, 1, ['保留', '删除', '合并'][v], { on: 1, c, fs: 15.5 }); });
          const H = 6.9, tot = LA.sum(s.P.map(q => q[1])), h = sum / tot * H; g.rect(10.2, 1, 1.6, H, { fill: 'line', fa: .3, c: 'line', r: 6 }); g.rect(10.2, 1, 1.6, h, { fill: 'teal', fa: .6, c: null, r: 6 }); g.text(11, 1 + h, fmt(sum, 1) + ' 页', { bold: 1, fs: 18, c: 'teal', dy: -14 }); if (tot - sum > .3) g.text(11, 1 + H, `省出 ${fmt(tot - sum, 1)} 页`, { fs: 13.5, bold: 1, c: 'green', dy: -13, bg: false }); s.n = n;
        },
        info: s => s.n === 7 ? '<span class="ok">七段都判断对了。</span>省出的篇幅给第 7 段：它只有 0.7 页，却直接回答研究问题。' : `判断正确 ${s.n || 0} / 7`
      }
    ],
    quiz: [
      { q: '哪一句最适合作为综述论文的研究问题？', o: ['深度学习在移动机器人导航中都有哪些应用？', '我能不能自己训练出一个比现有方法更好的导航网络？', '人群中预测式与反应式导航的碰撞率、耗时差多少？', '为什么社交导航在人机共存的时代如此重要？'], a: 2, e: '它有对象、有两个比较方、有两个标准，而且靠文献就能回答。应用罗列太宽，造网络需要自己做实验，问"为什么重要"得不到一张可比较的答案表。' },
      { q: '方法一节用到了"查全率"，而它的定义在后面的评价标准一节。怎么改最好？', o: ['在方法一节加一句"见后文"', '把评价标准一节移到方法之前', '删掉定义', '在结论里再解释一次'], a: 1, e: '先解释后使用。"见后文"让读者来回翻，只在实在绕不开时使用。' },
      { q: '一段话里有三个带出处的数字，却没有说明它们意味着什么。缺了哪块积木？', o: ['主题句', '过渡', '证据', '解释'], a: 3, e: '数字是证据，"所以说明……"是解释。只摆数字，读者不知道该得出什么结论。' },
      { q: '哪一句是真正的比较？', o: ['"D 的成功率为 74%，而 I 的单帧耗时只有 0.3 秒。"', '"I 比 D 高 8 个百分点，但耗时是 D 的 2.5 倍。"', '"D 提出了一种深度补全网络，I 提出了一种基于隐式场的重建方法。"', '"D 和 I 在透明物体抓取上都取得了很好的效果，值得关注。"'], a: 1, e: '比较要在同一维度、同一单位下进行（82 − 74 = 8，0.3 ÷ 0.12 = 2.5），写进论文时前面再交代两者的共同点。拿 D 的成功率对 I 的耗时不是同一维度；各说各的做法和空泛夸奖都没有比较。' },
      { q: '论文上限 10 页，初稿写了 13 页。先砍哪里？', o: ['偏长的背景和跑题段落', '比较与讨论那几节', '参考文献表里的条目', '先把字号和页边距调小'], a: 0, e: '背景偏长和与研究问题无关的段落先砍。比较与讨论是你的贡献，应当最后才动。调小字号通常违反模板要求，删参考文献会让引用不完整。' },
      { q: '摘要应该在什么时候定稿？', o: ['最先写，用来指导全文', '写完引言之后', '正文和结论完成之后', '交稿后再补'], a: 2, e: '摘要浓缩的是已经写成的内容。可以早写一个草稿帮自己理思路，但定稿一定在正文之后。' }
    ],
    drills: [
      { q: '材料（流水账）："甲 (2020) 提出用激光雷达检测行人。乙 (2021) 提出用相机检测行人，准确率 81%。丙 (2022) 提出融合激光和相机，准确率 88%。丁 (2023) 用相机，准确率 85%。"改写成一段按问题组织的比较（甲在同一数据集上为 79%，单帧耗时 20 毫秒；乙 35、丙 90、丁 40 毫秒）。', en: "Consider this list-like related work paragraph: \"A (2020) proposed pedestrian detection with LiDAR. B (2021) proposed pedestrian detection with a camera, with an accuracy of 81%. C (2022) proposed fusing LiDAR and camera, with an accuracy of 88%. D (2023) uses a camera, with an accuracy of 85%.\" Rewrite it as a paragraph that compares the methods by problem. (On the same dataset, A achieves 79% and needs 20 ms per frame; B needs 35 ms, C 90 ms and D 40 ms.)", s: ['先分组：单一传感器（甲、乙、丁）和融合（丙）。', '每组找一个结论：单一传感器快，在 79%–85%；融合最准，但最慢。', '按"主题句 → 证据 → 解释 → 所以"写。'], a: '参考："行人检测方法可以按传感器数量分成两类。单一传感器的方法速度快，准确率在 79% 到 85% 之间：激光雷达（甲）耗时 20 毫秒，相机方法（乙、丁）为 35 和 40 毫秒，其中丁比乙高 4 个百分点。融合方法（丙）的准确率最高，为 88%，但耗时 90 毫秒，是丁的两倍多。因此在算力有限的机器人上，丁是更平衡的选择；如果优先考虑安全、算力充足，则选丙。"' },
      { q: '材料：下面五句话顺序被打乱，排成一段。(a) 这说明触觉主要弥补的是接触之后的信息。(b) 加入触觉能明显减少打滑，但对定位帮助不大。(c) 打滑率从 18% 降到 6%。(d) 下一节讨论触觉传感器的成本。(e) 抓取前的定位误差则几乎不变，为 3.1 和 3.0 毫米。', en: "The following five sentences are out of order. Arrange them into one paragraph. (a) This shows that tactile sensing mainly makes up for information that becomes available after contact. (b) Adding tactile sensing clearly reduces slipping but helps little with localization. (c) The slip rate drops from 18% to 6%. (d) The next section discusses the cost of tactile sensors. (e) The localization error before grasping, by contrast, hardly changes: 3.1 mm and 3.0 mm.", s: ['找主题句：哪一句是结论？(b)。', '证据有两条：(c) 对应"减少打滑"，(e) 对应"定位帮助不大"，(e) 里的"则"说明它接在 (c) 后面。', '解释：(a) 以"这说明"开头。过渡：(d)。'], a: 'b → c → e → a → d' },
      { q: '材料：初稿摘要第一句："随着科学技术的不断进步和社会的飞速发展，机器人在人们的生活中扮演着越来越重要的角色，引起了学术界和工业界的广泛关注。"你的论文题目是"触觉能否减少抓取打滑"。改写这一句，不超过 25 个字，并说明删掉了什么。', en: "The first sentence of the abstract in a draft reads: \"With the continuous progress of science and technology and the rapid development of society, robots play an increasingly important role in people's lives and have attracted wide attention from academia and industry.\" The title of your paper is \"Can Tactile Sensing Reduce Grasp Slippage?\". Rewrite this sentence in no more than 25 words and explain what you removed.", s: ['问：这句话换到任何一篇机器人论文里是否也成立？是，说明它没有信息。', '直接从你的问题出发：打滑会怎样，为什么视觉不够。'], a: '参考："物体在手中打滑，是机器人抓取失败的主要原因之一。"删掉了时代背景、社会发展、广泛关注，它们对这篇论文没有贡献。注意"主要原因之一"也需要一条文献来支撑。' },
      { q: '材料：论文上限 14 页，要写 18 篇重点论文。你想让每篇至少占 0.25 页，比较与讨论不少于综述的 60%，引言 1 页，局限和结论共 1.25 页。背景最多能写几页？', en: "A paper is limited to 14 pages and has to cover 18 key papers. Each paper should get at least 0.25 pages, the comparison and discussion should be no less than 60% of the length of the survey, the introduction takes 1 page, and limitations and conclusion take 1.25 pages together. Compute the maximum number of pages available for the background.", s: ['方法综述：\\(18\\times0.25=4.5\\) 页', '比较与讨论：\\(4.5\\times0.6=2.7\\) 页', '剩余：\\(14-4.5-2.7-1-1.25=4.55\\) 页'], a: '背景最多 4.55 页，但没有必要写满。建议背景 2 页左右，把多出来的篇幅加给比较与讨论' }
    ],
    summary: [
      { t: '研究问题', d: '对象、比较、标准、条件齐全，就画得出空的答案表' },
      { t: '大纲', d: '每个概念先解释后使用；方法按思路分节' },
      { t: '篇幅', d: '先给比较留足页数', f: '\\text{每篇}=\\text{综述页数}/\\text{篇数}' },
      { t: '段落', d: '主题句 → 证据 → 解释 → 过渡；模糊词换成数字和名字' },
      { t: '比较句', d: '同、异、所以：同一维度、同一单位、带条件的结论' },
      { t: '摘要和修改', d: '结果占三到四成；先改结构，最后改错字' }
    ],
    read: [
      { b: 'craft', s: '第 10、11 章', t: '起草、按结构组织、再修改' },
      { b: 'craft', s: '第 14 章', t: '引言和结论怎样写' }
    ]
  });
})();
