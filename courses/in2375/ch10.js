/* IN2375 第 10 章：同时跟很多个。链条：先检测再连线 → 代价表 → 贪心不够 → 加外观 → 低分框 → 生与死 → 身份换错 → MOTA → IDF1 → HOTA → 三个指标对比 */
(function () {
  const { fmt, range } = LA, L = LIB_in2375, V = L.view, Y = L.Y;
  const F = { x: [0, 16], y: [0, 12] };
  const perms = n => (n ? perms(n - 1).flatMap(p => range(n, i => p.slice(0, i).concat(n - 1, p.slice(i)))) : [[]]);
  /* 一对一指派：让 IoU 之和最大（穷举），低于门槛的对子不要 */
  const best = M => perms(M.length).map(p => ({ p, s: p.reduce((a, j, i) => a + M[i][j], 0) })).sort((a, b) => b.s - a.s)[0].p;
  const greedy = M => { const all = M.flatMap((r, i) => r.map((v, j) => [v, i, j])).sort((a, b) => b[0] - a[0]), p = M.map(() => -1), used = []; all.forEach(([, i, j]) => { if (p[i] < 0 && !used[j]) { p[i] = j; used[j] = 1; } }); return p; };
  const IOU = [[.6, .5], [.5, 0]];
  const APP = { iou: [[.45, .55], [.55, .45]], app: [[.1, .8], [.8, .1]] };
  const table = (g, M, x, y, c, pick, thr) => L.cells(g, M.map(r => r.map(v => fmt(v, 2))), x, y, c, { fs: 15, style: (v, i, j) => (pick && pick[j] === i && +v >= thr ? { fill: 'green', fa: .55, c: 'green', w: 3 } : {}) });

  RCI.chapter(10, {
    title: '同时跟很多个', en: 'Multiple Object Tracking',
    intro: {
      need: '第 1 章的重合度和查准查全，第 5 章的一对一匹配，第 9 章的预测。学完本章，机器人能给桌上每只杯子一个固定编号，手一挥过去也不弄混。',
      goals: ['说出"先检测再连线"的流程', '用代价表做一次最优指派', '说清新目标和消失目标怎么管', '手算一段小视频的 MOTA 和 IDF1', '说出 MOTA、IDF1、HOTA 各看重什么']
    },
    steps: [
      {
        sec: 'A 连线', title: '先检测，再连线',
        why: ['目标有好几个，还会进进出出。', '检测器每帧给框，跟踪只需决定哪个框是哪个编号。', '日常：每分钟拍一张教室，再把同一个人连起来｜工业现场：相机逐帧找件，控制器维持件号'],
        q: '多目标跟踪分成哪两件事？',
        body: '<b>多目标跟踪</b>（multiple object tracking，MOT）的常见做法叫 <b>tracking-by-detection</b>：每帧先跑检测器，再把相邻帧的框<b>连起来</b>，同一条线上的框用同一个编号。下面是模拟的检测结果，拖帧号看编号。',
        bodyS: '每一帧都像一张新合影，先把人圈出来，再和上一张对号入座。',
        ex: { q: '3 帧里各检测到 2、3、2 个框，只有 3 个不同的物体。连线后有几个编号？', s: ['编号跟物体走'], a: '3 个' },
        one: '检测给框，关联给编号。', next: '上一帧的 2 号和这一帧的哪个框是同一个？',
        scene: '2d', view: V,
        knobs: [{ k: 'f', label: '第几帧', min: 0, max: 5, step: 1, val: 0 }],
        draw(g, s) {
          const o = L.scene(+s.f); L.draw(g, o);
          o.filter(x => x.kind === 'cup').forEach(x => { L.rect(g, x.box, { c: 'yellow', w: 2 }); L.tag(g, x.box, `编号 ${x.id}`, 'yellow'); });
          g.text(320, 462, '黄框 = 模拟的检测结果', { bold: 1, fs: 15, tag: true });
        },
        info: s => `第 ${s.f} 帧：3 个框，编号 1、2、3`
      },
      {
        sec: 'A 连线', title: '一张代价表', noterm: ['分数'],
        why: ['要决定哪个旧目标配哪个新框，先给每一对打分。', '最常用的分数是预测框和新框的重合度。', '日常：把每件行李和每张行李牌对一对｜工业现场：上一拍的位置和这一拍的读数两两比'],
        q: '"像同一个"怎么写成一张表？',
        body: '做法（<b>SORT</b>）：每个目标用匀速卡尔曼滤波预测这一帧的框，和每个检测框算 IoU，得到一张<b>目标 × 检测</b>的表。IoU 越大越像；把 \\(1-\\mathrm{IoU}\\) 当代价，就是标题说的"代价表"（格子里写的是 IoU）。IoU 低于门槛的对子不允许。拖检测框 A 的位置看表变化。',
        bodyS: '先猜每个人这会儿该走到哪，再看哪个框和这个猜测叠得最多。',
        ex: { q: '目标 1 的预测框和三个检测框的 IoU 是 0.05、0.7、0.2，门槛 0.3。允许配哪个？', s: ['只有 0.7 过门槛'], a: '第二个' },
        one: '行是目标，列是检测框，格子是 IoU。', next: '表有了，按什么规则挑对子？',
        scene: '2d', view: V,
        knobs: [{ k: 'x', label: '检测框 A 的左边', min: 100, max: 300, step: 10, val: 130 }],
        draw(g, s) {
          const P = [[100, 180, 200, 300], [260, 180, 360, 300]], D = [[s.x, 190, s.x + 100, 310], [290, 170, 390, 290]];
          P.forEach((b, i) => { L.rect(g, b, { c: 'green', w: 3 }); L.tag(g, b, `预测 ${i + 1}`, 'green'); });
          D.forEach((b, i) => { L.rect(g, b, { c: i ? 'blue' : 'yellow', w: 2 }); g.text(b[2] - 8, Y(b[3]) - 12, 'AB'[i], { c: i ? 'blue' : 'yellow', bold: 1 }); });
          s.M = P.map(p => D.map(d => L.iou(p, d)));
          g.text(500, 310, '检测 A　检测 B', { bold: 1, fs: 13 }); table(g, s.M, 440, 290, 62);
          g.text(422, 260, '1', { c: 'green', bold: 1 }); g.text(422, 198, '2', { c: 'green', bold: 1 });
        },
        info: s => s.M ? `目标 1 和检测 A 的 IoU <b>${fmt(s.M[0][0], 2)}</b>` : ''
      },
      {
        sec: 'B 指派', title: '这张表怎么挑',
        g: { q: 'IoU 表：目标甲对两个框是 0.6、0.5；目标乙是 0.5、0。门槛 0.3。先挑最大的格子，再挑剩下的，能配成几对？', o: ['配成 2 对', '一对也没有', '只配成 1 对'], a: 2, why: '先拿走 0.6，乙只剩 0 那格，过不了门槛。' },
        why: ['一张表里，同一个框可能同时被两个目标看上。', '一个框只能给一个目标，得定个挑法。', '日常：两个人看中同一间房｜工业现场：两台机器人都想接同一个活'],
        q: '怎样才是整体最好的配法？',
        body: '把它当<b>指派问题</b>：一对一，让总代价最小（这里代价取 \\(1-\\mathrm{IoU}\\)）。第 5 章讲过的<b>匈牙利算法</b>正好解这个。配完再把低于门槛的对子拆掉。切换两种挑法。',
        bodyS: '别让第一个人随便挑走最好的座位，让大家整体都有座。',
        ex: { q: '表 [[0.8, 0.7], [0.6, 0.1]]。两种完整配法的 IoU 和是多少？', s: ['对角：\\(0.8+0.1=0.9\\)', '交叉：\\(0.7+0.6=1.3\\)'], a: '取交叉配法' },
        note: '匈牙利算法可以处理行列数不等的表；画面用穷举，结果相同。',
        one: '全局指派胜过逐个挑最大。', next: '两个人挨在一起时，重合度几乎分不出谁是谁。',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '挑法', opts: [[0, '先挑最大'], [1, '整体最优']], val: 0 }],
        draw(g, s) {
          g.text(8, 10.8, '框 1　　　框 2', { bold: 1, fs: 16 });
          const p = s.locked ? null : (+s.m ? best(IOU) : greedy(IOU)); table(g, IOU, 5, 10, 3, p, .3); g.text(3.8, 8.5, '甲', { bold: 1 }); g.text(3.8, 5.5, '乙', { bold: 1 });
          if (p) { s.n = p.filter((j, i) => IOU[i][j] >= .3).length; s.sum = p.reduce((a, j, i) => a + (IOU[i][j] >= .3 ? IOU[i][j] : 0), 0); }
        },
        info: s => s.locked || s.n == null ? '' : `配成 <b>${s.n}</b> 对，IoU 和 <b>${fmt(s.sum, 1)}</b>`
      },
      {
        sec: 'B 指派', title: '再加上长相',
        why: ['两个目标交叉时，框几乎重在一起。', '被挡一阵再出现，位置预测早就偏了。', '日常：人群里靠衣服颜色认回朋友｜工业现场：靠工件上的标记区分两个同型件'],
        q: '位置分不清时靠什么？',
        body: '给每个框用一个小网络提一个<b>外观特征</b>，比余弦距离。<b>Deep SORT</b> 把两种代价按权重相加：\\[c_{ij}=\\lambda\\,d^{\\text{motion}}_{ij}+(1-\\lambda)\\,d^{\\text{app}}_{ij}\\]两个量都是越小越像。拖 \\(\\lambda\\)。',
        bodyS: '一个线索看"在不在该在的地方"，另一个看"长得像不像"，两个按比重合起来。',
        ex: { q: '位置代价 0.6，外观代价 0.2，\\(\\lambda=0.5\\)。总代价？', s: ['\\(0.5\\times0.6+0.5\\times0.2\\)'], a: '0.4' },
        note: '原论文的位置代价是马氏距离，并且先用门限排除不可能的对子；这里用简单的数代替。',
        one: '位置代价加外观代价。', next: '被遮住一半的杯子，检测分数会很低。扔掉吗？',
        scene: '2d', view: F,
        knobs: [{ k: 'lam', label: '\\(\\lambda\\)（位置权重）', min: 0, max: 1, step: .05, val: 1, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const C = APP.iou.map((r, i) => r.map((v, j) => s.lam * v + (1 - s.lam) * APP.app[i][j]));
          s.gap = (C[0][1] + C[1][0]) - (C[0][0] + C[1][1]);
          g.text(8, 11, '代价表：行 = 两个目标，列 = 两个框', { bold: 1, fs: 15 });
          table(g, C, 5, 10, 3, [0, 1], -1);
          g.text(8, 2.4, `配对正确时总代价 ${fmt(C[0][0] + C[1][1], 2)}，配反时 ${fmt(C[0][1] + C[1][0], 2)}`, { bold: 1, fs: 15, max: 15 * g.ux });
        },
        info: s => s.gap == null ? '' : `两种配法相差 <b>${fmt(s.gap, 2)}</b>（越大越不容易配错）`
      },
      {
        sec: 'B 指派', title: '低分框别急着扔',
        why: ['常规做法只留高分框。', '半遮挡的真目标分数会掉下去。', '日常：雾里模糊的人影，如果正在你等的位置上，多半是他｜工业现场：弱回波落在预期位置就先认下'],
        q: '低分框里有没有值得留的？',
        body: '<b>ByteTrack</b>：分两轮。第一轮用高分框配所有轨迹；第二轮拿<b>没配上的轨迹</b>去配低分框，只看重合度；还配不上的低分框当背景丢掉。画面：二号杯正被手挡着。拖高分门槛。',
        bodyS: '先认清楚的，再拿剩下的名字去认模糊的。模糊又对不上任何名字的，就当没看见。',
        ex: { q: '框分数 0.9、0.35、0.2，高低分界 0.5。轨迹有两条。第一轮最多配几对？', s: ['高分框只有 1 个'], a: '1 对，另一条进第二轮' },
        one: '低分框只用来续已有的轨迹。', next: '轨迹什么时候开始，什么时候结束？',
        scene: '2d', view: V,
        knobs: [{ k: 'th', label: '高分门槛', min: .1, max: .8, step: .05, val: .5, fmt: v => fmt(v, 2) }, { type: 'chips', k: 'two', label: '第二轮', opts: [[0, '关'], [1, '开']], val: 0 }],
        draw(g, s) {
          const o = L.scene(2); L.photo(g); o.filter(x => x.kind !== 'hand').forEach(x => L[x.kind](g, x.box, x.c)); L.hand(g, [260, 320, 380, 410]);
          const D = [[o[0].box, .92], [o[1].box, .3], [o[2].box, .87]]; s.n = 0;
          D.forEach(([b, sc]) => { const hi = sc >= s.th, keep = hi || +s.two === 1; if (keep) s.n++; L.rect(g, b, { c: keep ? (hi ? 'green' : 'yellow') : 'mut', w: keep ? 3 : 1, dash: !keep }); L.tag(g, b, fmt(sc, 2), keep ? (hi ? 'green' : 'yellow') : 'mut'); });
          g.text(320, 462, '绿 = 第一轮配上，黄 = 第二轮配上，灰虚线 = 丢掉', { bold: 1, fs: 14, tag: true });
        },
        info: s => s.n == null ? '' : `三条轨迹中续上了 <b>${s.n}</b> 条`
      },
      {
        sec: 'C 生死', title: '什么时候删掉轨迹',
        g: { q: '轨迹连续没配上超过 1 帧就删。杯子被手挡了 3 帧后重新露出来，它拿到什么编号？', o: ['原来的旧编号', '一个全新编号', '没有任何编号'], a: 1, why: '旧轨迹早已删掉，重新出现的框只能当新目标。' },
        why: ['没配上的框可能是新来的，也可能是误报。', '没配上的轨迹留多久，需要一条规矩。', '日常：点名时有人没应，名单上还留不留他｜工业现场：某工位信号中断，记录保不保留'],
        q: '轨迹的出生和死亡怎么定规则？',
        body: '常见规则：没配上的检测框开一条<b>待确认</b>轨迹，连续配上几次才转正；轨迹连续没配上超过 <b>最大丢失帧数</b> 就删除。SORT 论文的实验里这个数取 1。画面里杯子第 4–6 帧被挡。拖最大丢失帧数。',
        bodyS: '设得短，人一躲到柱子后就被销号；设得长，早就走掉的人还占着名额，容易张冠李戴。',
        ex: { q: '最多容忍丢 2 帧。某轨迹在第 5、6 帧没配上，第 7 帧配上了。还在吗？', s: ['连续丢了 2 帧，没有超过'], a: '在，编号不变' },
        note: '删除前轨迹一直按匀速模型向前推，遮挡太久推出来的位置会越来越偏。',
        one: '容忍帧数决定能否熬过遮挡。', next: '编号换了算多大的错？得有个数。',
        scene: '2d', view: F,
        knobs: [{ k: 'a', label: '最大丢失帧数', min: 0, max: 5, step: 1, val: 1 }],
        draw(g, s) {
          const hidden = f => f >= 4 && f <= 6; let id = 1, miss = 0, alive = true, next = 2; s.last = 1;
          range(10, k => k + 1).forEach(f => { let lab = ''; if (hidden(f)) { miss++; if (miss > +s.a) alive = false; } else { if (!alive) { id = next++; alive = true; } miss = 0; lab = id; s.last = id; } const x = .9 + (f - 1) * 1.55; g.rect(x - .65, 5, 1.3, 1.8, { fill: hidden(f) ? 'mut' : s.locked ? 'blue' : id === 1 ? 'green' : 'gold', fa: hidden(f) ? .25 : .65, c: 'line', r: 3 }); if (!s.locked) g.text(x, 5.9, lab === '' ? '挡' : lab, { bold: 1 }); else g.text(x, 5.9, hidden(f) ? '挡' : '?', { bold: 1 }); g.text(x, 4.2, f, { c: 'mut' }); });
          g.text(8, 9, '每一格是一帧，数字是这只杯子拿到的编号', { bold: 1, fs: 15, max: 15 * g.ux });
        },
        info: s => s.locked ? '' : (s.last === 1 ? '编号从头到尾是 <b class="ok">1</b>' : '重新出现时换成了 <b class="no">2</b>')
      },
      {
        sec: 'D 打分', title: '身份换错', noterm: ['分数'],
        why: ['框都对，编号换了，下游照样出错。', '要单独数"换号"的次数。', '日常：名单上两个人的成绩对调，总分没变｜工业现场：件号串了，追溯记录全错'],
        q: '什么叫一次身份切换？',
        body: '某个真实目标这次匹配到的编号和<b>上一次匹配到的编号不同</b>，记一次<b>身份切换</b>（identity switch，IDSW）。画面是两个真目标 8 帧，第几帧开始两人编号互换由你拖。',
        bodyS: '一路叫他"1 号"，忽然改叫"2 号"，就记一笔。',
        ex: { q: '某目标 6 帧匹配到的编号是 4, 4, 7, 7, 4, 4。几次身份切换？', s: ['4→7 一次，7→4 一次'], a: '2 次' },
        one: '编号变一次记一次。', next: '漏检、误报、换号怎样合成一个分数？',
        scene: '2d', view: F,
        knobs: [{ k: 'k', label: '从第几帧互换', min: 2, max: 9, step: 1, val: 5 }],
        draw(g, s) {
          s.n = +s.k <= 8 ? 2 : 0;
          ['目标甲', '目标乙'].forEach((n, i) => { const y = 7.4 - i * 3; g.text(1.2, y + .7, n, { bold: 1 }); range(8, f => { const id = f + 1 >= +s.k ? 2 - i : i + 1; g.rect(2.6 + f * 1.62, y, 1.45, 1.4, { fill: id === 1 ? 'red' : 'blue', fa: .6, c: f + 1 === +s.k ? 'yellow' : 'line', w: f + 1 === +s.k ? 4 : 1, r: 3 }); g.text(3.32 + f * 1.62, y + .7, id, { bold: 1 }); }); });
          range(8, f => g.text(3.32 + f * 1.62, 3, f + 1, { c: 'mut' }));
        },
        info: s => s.n == null ? '' : `身份切换共 <b>${s.n}</b> 次`
      },
      {
        sec: 'D 打分', title: '三类错，一个分数',
        g: { q: '一个目标 100 帧，框全对。第 51 帧起编号换成新的并一直用下去。MOTA 大约是多少？', o: ['约 0.50', '约 0.00', '约 0.99'], a: 2, why: '漏检 0、误报 0、换号只有 1 次：1 − 1/100 = 0.99。' },
        why: ['漏掉、多报、换号是三类不同的错。', '想用一个数比较两种方法。', '日常：一张检查单上有好几类扣分｜工业现场：几类缺陷要汇成一个指标'],
        q: '一个视频的总分怎么算？',
        body: '<b>MOTA</b>（multiple object tracking accuracy，来自 CLEAR MOT 指标）：\\[\\mathrm{MOTA}=1-\\frac{\\sum_t(\\mathrm{FN}_t+\\mathrm{FP}_t+\\mathrm{IDSW}_t)}{\\sum_t\\mathrm{GT}_t}\\]\\(\\mathrm{GT}_t\\) 是第 \\(t\\) 帧真目标个数。错误很多时它可以是负数。拖三种错误的个数（真目标框共 20 个）。',
        bodyS: '每个错扣一分，除以应该认出的总人次。一次换号只扣一分，哪怕之后一直叫错。',
        ex: { q: '真目标框共 10 个：漏 1、误报 2、换号 0。MOTA？', s: ['\\(1-3/10\\)'], a: '0.7' },
        note: 'CLEAR MOT 做帧内匹配时会优先保留上一帧的对应关系，这里直接给出错误个数。',
        one: 'MOTA 是数错误个数。', next: '换号只扣一次，太轻了吧？',
        scene: '2d', view: F,
        knobs: [{ k: 'fn', label: '漏检 FN', min: 0, max: 10, step: 1, val: 3 }, { k: 'fp', label: '误报 FP', min: 0, max: 10, step: 1, val: 2 }, { k: 'sw', label: '换号 IDSW', min: 0, max: 10, step: 1, val: 1 }],
        draw(g, s) {
          if (s.locked) { g.rect(1, 5, 14, 1.6, { fill: 'green', fa: .5, c: 'green', r: 3 }); g.line(8, 4.4, 8, 7.2, { c: 'yellow', w: 3 }); g.text(4.5, 3.6, '第 1–50 帧：编号 1', { fs: 14 }); g.text(11.5, 3.6, '第 51–100 帧：新编号', { fs: 14 }); return; }
          const e = +s.fn + +s.fp + +s.sw; s.m = 1 - e / 20;
          range(20, i => { const x = 1 + (i % 10) * 1.4, y = 7.6 - Math.floor(i / 10) * 1.5; g.rect(x, y, 1.2, 1.2, { fill: 'green', fa: .45, c: 'green', r: 2 }); });
          range(e, i => g.circle(1.2 + i * .47, 4, .2, { fill: i < s.fn ? 'gold' : i < +s.fn + +s.fp ? 'red' : 'purple', c: null }));
          g.text(8, 10, '方块 = 20 个真目标框；圆点 = 错误（黄漏检、红误报、紫换号）', { fs: 13, max: 15 * g.ux }); g.text(8, 2, `MOTA = 1 − ${e}/20 = ${L.neg(fmt(s.m, 2))}`, { bold: 1, fs: 18 });
        },
        info: s => s.locked || s.m == null ? '' : `MOTA = <b>${L.neg(fmt(s.m, 2))}</b>`
      },
      {
        sec: 'D 打分', title: '看身份保持了多久',
        why: ['MOTA 主要反映检测好不好。', '很多应用更关心同一个编号覆盖了多长。', '日常：导游更在意整天有没有跟丢某个人｜工业现场：单件追溯要求全程同号'],
        q: '怎样让"一直叫错"多扣分？',
        body: '<b>IDF1</b>：先在<b>整段视频</b>上做一次一对一匹配，每个真实目标只认一个编号，使对上的框最多，记为 \\(\\mathrm{IDTP}\\)；没对上的预测框是 \\(\\mathrm{IDFP}\\)，没对上的真框是 \\(\\mathrm{IDFN}\\)：\\[\\mathrm{IDF1}=\\frac{2\\,\\mathrm{IDTP}}{2\\,\\mathrm{IDTP}+\\mathrm{IDFP}+\\mathrm{IDFN}}\\]画面仍是那个 100 帧的目标，拖换号的帧。',
        bodyS: '一个人一辈子只认一个号。别的号下的经历，全部算没对上。',
        ex: { q: '一个目标 10 帧，框全对，编号前 7 帧是 1、后 3 帧是 2。IDF1？', s: ['最好让它对编号 1：IDTP = 7', 'IDFP = 3，IDFN = 3', '\\(14/20\\)'], a: '0.7' },
        one: 'IDF1 看最长的那个身份覆盖了多少。', next: '一个偏检测，一个偏身份。能不能平衡？',
        scene: '2d', view: F,
        knobs: [{ k: 'k', label: '从第几帧换号', min: 1, max: 101, step: 5, val: 51 }],
        draw(g, s) {
          const a = +s.k - 1, b = 100 - a, tp = Math.max(a, b); s.mota = a && b ? .99 : 1; s.idf = 2 * tp / (2 * tp + 2 * (100 - tp));
          const w = 14 * a / 100; if (a) g.rect(1, 7, w, 1.4, { fill: 'red', fa: .65, c: 'red', r: 3 }); if (b) g.rect(1 + w, 7, 14 - w, 1.4, { fill: 'blue', fa: .65, c: 'blue', r: 3 }); g.text(8, 9.4, '红 = 编号 1 的帧，蓝 = 编号 2 的帧', { fs: 13 });
          [[s.mota, 'gold', 'MOTA', 5], [s.idf, 'green', 'IDF1', 11]].forEach(([v, c, n, x]) => { g.rect(x - 1.4, 1.6, 2.8, v * 4, { fill: c, fa: .6, c, r: 3 }); g.text(x, 1.6 + v * 4, fmt(v, 2), { bold: 1, dy: -12, fs: 16 }); g.text(x, .9, n, { bold: 1 }); });
        },
        info: s => s.idf == null ? '' : `MOTA <b>${fmt(s.mota, 2)}</b>，IDF1 <b>${fmt(s.idf, 2)}</b>`
      },
      {
        sec: 'D 打分', title: '检测和关联各半', noterm: ['分数'],
        why: ['MOTA 偏检测，IDF1 偏关联。', 'HOTA 把两件事分别打分再取几何平均。', '日常：两门课都要过，总评用相乘开方｜工业现场：速度和精度两个指标都不能为零'],
        q: '有没有一个两边都不偏的数？',
        body: '<b>HOTA</b>：检测分 \\(\\mathrm{DetA}=\\frac{TP}{TP+FN+FP}\\)；关联分 \\(\\mathrm{AssA}\\) 是对每个配上的框，问"它所在的真轨迹和预测编号有多大部分重合"（\\(\\frac{TPA}{TPA+FNA+FPA}\\)，A 表示关联），再取平均。\\[\\mathrm{HOTA}_\\alpha=\\sqrt{\\mathrm{DetA}_\\alpha\\cdot\\mathrm{AssA}_\\alpha}\\]\\(\\alpha\\) 是定位的重合度门槛，最后对多个门槛取平均。拖两个分数。',
        bodyS: '认得全不全打一个分，认得稳不稳打一个分，两个相乘再开方。哪个差都拖后腿。',
        ex: { q: '100 帧单目标、框全对，中间换一次号（各 50 帧）。HOTA？', s: ['\\(\\mathrm{DetA}=1\\)', '每个框 TPA 50、FNA 50、FPA 0，AssA = 0.5', '\\(\\sqrt{0.5}\\)'], a: '约 0.71' },
        one: 'HOTA = 检测分与关联分的几何平均。', next: '三个数放一起，各自什么时候看？',
        scene: '2d', view: F,
        knobs: [{ k: 'd', label: 'DetA', min: 0, max: 1, step: .05, val: .9, fmt: v => fmt(v, 2) }, { k: 'a', label: 'AssA', min: 0, max: 1, step: .05, val: .4, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          s.h = Math.sqrt(s.d * s.a);
          [[s.d, 'blue', 'DetA', 3], [s.a, 'purple', 'AssA', 8], [s.h, 'green', 'HOTA', 13]].forEach(([v, c, n, x]) => { g.rect(x - 1.4, 2, 2.8, Math.max(.05, v * 8), { fill: c, fa: .6, c, r: 3 }); g.text(x, 2 + v * 8, fmt(v, 2), { bold: 1, dy: -12, fs: 16 }); g.text(x, 1.2, n, { bold: 1 }); });
        },
        info: s => s.h == null ? '' : `HOTA = <b>${fmt(s.h, 3)}</b>`
      },
      {
        sec: 'D 打分', title: '同一个跟踪器三个分',
        why: ['同一份结果，三个指标可能差很远。', '选指标就是在说自己在乎哪种错。', '日常：同一个学生，按出勤和按考试排名不同｜工业现场：节拍优先和追溯优先选不同的验收指标'],
        q: '报告里该看哪一个？',
        body: '切换三种结果：<b>编号中途换一次</b>、<b>漏掉三成框</b>、<b>两种毛病都有</b>（单目标 100 帧，数字由上面三个公式算出）。',
        bodyS: '只换了一次号，数错误的指标几乎看不出来；漏得多时，MOTA 和 HOTA 都比 IDF1 掉得多。',
        ex: { q: '应用只在乎"每帧有多少东西没看见"。哪个指标最直接？', s: ['数漏检'], a: 'MOTA（或直接看 FN）' },
        one: 'MOTA 重检测，IDF1 重身份，HOTA 两者兼顾。', next: '一帧帧地连会目光短浅。把整段视频一起考虑呢？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '哪种结果', opts: [[0, '换一次号'], [1, '漏三成'], [2, '两种都有']], val: 0 }],
        draw(g, s) {
          /* A、B：两个编号各覆盖的帧数；miss：漏掉的帧数 */
          const [A, B, sw] = [[50, 50, 1], [70, 0, 0], [35, 35, 1]][s.m], n = A + B, miss = 100 - n, tp = Math.max(A, B);
          const mota = 1 - (miss + sw) / 100, idf = 2 * tp / (2 * tp + (n - tp) + (100 - tp)), det = n / 100, ass = (A * A / 100 + B * B / 100) / n; s.v = [mota, idf, Math.sqrt(det * ass)];
          s.v.forEach((v, k) => { const x = 3 + k * 5, c = ['gold', 'green', 'blue'][k]; g.rect(x - 1.4, 2, 2.8, v * 8, { fill: c, fa: .6, c, r: 3 }); g.text(x, 2 + v * 8, fmt(v, 2), { bold: 1, dy: -12, fs: 16 }); g.text(x, 1.2, ['MOTA', 'IDF1', 'HOTA'][k], { bold: 1 }); });
        },
        info: s => s.v ? `MOTA ${fmt(s.v[0], 2)}　IDF1 ${fmt(s.v[1], 2)}　HOTA ${fmt(s.v[2], 2)}` : ''
      }
    ],
    quiz: [
      { q: '"先检测再连线"里，连线这一步决定什么？', o: ['每个框的类别名', '每个框的编号', '检测器的门槛', '图像的分辨率'], a: 1, e: '检测给框，关联决定哪个框属于哪个编号。' },
      { q: '为什么用整体指派而不是逐个挑最大？', o: ['逐个挑可能让别人无框可配', '逐个挑无法处理两个目标', '整体指派不需要代价表', '整体指派从不产生换号'], a: 0, e: '先挑走的格子可能是另一行唯一可行的选择。' },
      { q: 'ByteTrack 的第二轮拿低分框做什么？', o: ['开一批新的轨迹', '训练外观特征网络', '删掉所有旧的轨迹', '续上没配到的轨迹'], a: 3, e: '低分框只和剩下的轨迹比重合度，配不上的丢掉。' },
      { q: '最大丢失帧数设得很大，主要风险是？', o: ['目标一挡就换编号', '待确认轨迹全转正', '旧轨迹错认后来的框', '检测框分数整体下降'], a: 2, e: '早该结束的轨迹还在推位置，可能抢走别人的框。' },
      { q: '下面哪一项不进 MOTA 的分子？', o: ['漏检个数', '框的重合度', '误报个数', '身份切换数'], a: 1, e: '重合度只用来决定配没配上。' },
      { q: 'DetA 很高、AssA 很低，说明什么？', o: ['框常漏掉，编号很稳', '框和编号两头都很好', '框和编号两头都很差', '框找得到，编号常乱'], a: 3, e: '检测分高、关联分低。' }
    ],
    drills: [
      { q: '3×3 的 IoU 表按行为 [0.7,0.4,0.1]、[0.6,0.2,0.1]、[0.1,0.1,0.8]，门槛 0.3。求 IoU 和最大的指派。', en: 'The IoU matrix between three tracks (rows) and three detections (columns) is [0.7,0.4,0.1], [0.6,0.2,0.1], [0.1,0.1,0.8], with a minimum IoU of 0.3. Find the assignment with the largest total IoU.', s: ['第三行配第三列 0.8', '前两行：\\(0.4+0.6=1.0\\) 大于 \\(0.7+0.2=0.9\\)'], a: '轨迹 1→框 2，2→框 1，3→框 3' },
      { q: '3 帧，每帧有真目标甲、乙。结果：帧 1 甲=1、乙=2；帧 2 甲=1、乙漏；帧 3 甲=2、乙=1，另多一个框编号 3。求 MOTA。', en: 'Three frames each contain objects A and B. Frame 1: A is ID 1, B is ID 2. Frame 2: A is ID 1, B is missed. Frame 3: A is ID 2, B is ID 1, and there is one extra box with ID 3. Compute MOTA.', s: ['GT = 6，FN = 1，FP = 1', '第 3 帧甲 1→2、乙 2→1，IDSW = 2', '\\(1-4/6\\)'], a: '约 0.333' },
      { q: '接上题，求 IDF1。', en: 'For the same three frames, compute IDF1.', s: ['最好的一对一：甲对 1（2 帧），乙对 2（1 帧），IDTP = 3', '预测框共 6 个，IDFP = 3；IDFN = 3', '\\(6/12\\)'], a: '0.5' },
      { q: '某门槛下 DetA = 0.8，AssA = 0.45。HOTA 是多少？', en: 'At one localisation threshold DetA = 0.8 and AssA = 0.45. What is HOTA at that threshold?', s: ['\\(\\sqrt{0.8\\times0.45}=\\sqrt{0.36}\\)'], a: '0.6' }
    ],
    summary: [
      { t: '先检测再连线', d: '代价表 + 指派', f: 'c=1-\\mathrm{IoU}' },
      { t: '外观', d: '与位置加权', f: '\\lambda d_m+(1-\\lambda)d_a' },
      { t: 'MOTA', d: '数三类错误', f: '1-\\frac{\\mathrm{FN}+\\mathrm{FP}+\\mathrm{IDSW}}{\\mathrm{GT}}' },
      { t: 'IDF1', d: '整段一对一', f: '\\frac{2\\mathrm{IDTP}}{2\\mathrm{IDTP}+\\mathrm{IDFP}+\\mathrm{IDFN}}' },
      { t: 'HOTA', d: '检测与关联', f: '\\sqrt{\\mathrm{DetA}\\cdot\\mathrm{AssA}}' }
    ],
    read: [
      { b: 'sort', s: '按 Kalman、Hungarian 查', t: '最简流程' },
      { b: 'hota', s: '按 DetA、AssA 查', t: '三种指标的比较' }
    ]
  });
})();
