/* IN2375 第 3 章：一阶段检测。链条：一次出结果 → 格子认领 → 输出多大 → 一格装不下 → 多层特征 → 哪层认领 → 金字塔 → 背景太多 → 焦点损失 → 总账 → 怎么选 */
(function () {
  const { fmt, range } = LA, L = LIB_in2375, V = L.view, Y = L.Y, W = L.W, H = L.H;
  const F = { x: [0, 16], y: [0, 12] };
  const OBJ = L.scene(0), mid = b => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
  /* S×S 格：中心落在哪一格 */
  const cellOf = (b, S) => { const [x, y] = mid(b); return [Math.min(S - 1, Math.floor(x / (W / S))), Math.min(S - 1, Math.floor(y / (H / S)))]; };
  const grid = (g, sx, sy, c = 'line', w = 1) => { for (let x = 0; x <= W; x += sx) g.line(x, 0, x, H, { c, w }); for (let y = 0; y <= H; y += sy) g.line(0, Y(y), W, Y(y), { c, w }); };
  const cellRect = (g, i, j, S, o) => L.rect(g, [i * W / S, j * H / S, (i + 1) * W / S, (j + 1) * H / S], Object.assign({ r: 0 }, o));

  const LV = [{ n: '浅层', stride: 8, s: 64, c: 'blue' }, { n: '中层', stride: 16, s: 128, c: 'green' }, { n: '深层', stride: 32, s: 256, c: 'purple' }];
  const RA = [.5, 1, 2];
  const anchor = (cx, cy, s, r) => { const w = s / Math.sqrt(r), h = s * Math.sqrt(r); return [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2]; };
  /* 这一层所有锚框里，和目标框重合最高的那个 */
  const bestAt = (lv, box) => { let best = 0, bb = null, n = 0; for (let x = lv.stride / 2; x < W; x += lv.stride) for (let y = lv.stride / 2; y < H; y += lv.stride) RA.forEach(r => { const a = anchor(x, y, lv.s, r), v = L.iou(a, box); if (v > .5) n++; if (v > best) { best = v; bb = a; } }); return [best, bb, n]; };

  const TOP = [[4, 1], [0, 3]], LAT = [[1, 0, 2, 1], [0, 1, 1, 0], [2, 2, 0, 1], [1, 0, 1, 3]];
  const up2 = M => range(M.length * 2, j => range(M[0].length * 2, i => M[j >> 1][i >> 1]));
  const add = (A, B) => A.map((r, j) => r.map((v, i) => v + B[j][i]));
  const SUM = add(up2(TOP), LAT);

  const ce = p => -Math.log(p), fl = (p, g) => Math.pow(1 - p, g) * ce(p);
  const totals = (g, nNeg) => [nNeg * fl(.99, g), 10 * fl(.3, g)];

  RCI.chapter(3, {
    title: '一阶段检测', en: 'One-Stage Detection',
    intro: {
      need: '第 2 章的锚框、框回归、正负样本和交叉熵。学完本章，机器人能过一遍网络就给出全部框，手一伸过来就能跟着反应。',
      goals: ['算出 YOLO 输出张量的大小', '说清多层特征图各管多大的物体，并算一次金字塔融合', '解释正负样本悬殊为什么坏事', '手算焦点损失并和交叉熵比较', '比较一阶段和两阶段各适合什么']
    },
    steps: [
      {
        sec: 'A 格子', title: '一遍就给全部答案',
        why: ['两阶段要逐个候选过检测头，物体一多就慢。', '把"提候选"和"认类别"合成一次，网络直接吐出框和类别。', '日常：一眼扫过桌面就知道有几只杯子｜工业现场：传送带上的件来一个判一个，等不起两轮'],
        q: '能不能不先提候选？',
        body: '<b>一阶段检测</b>：整张图过一次网络，在固定位置上直接输出类别和框。没有候选区域，也没有区域池化。代表之一是 <b>YOLO</b>（You Only Look Once）。<br>画面把图切成 \\(S\\times S\\) 格，网络对<b>每一格</b>同时给答案。拖 \\(S\\) 看格子变化。',
        bodyS: '阅卷时不再先圈出可疑段落、再逐段细读，而是拿一张印好格子的答题纸，每个格子当场填：有没有东西、是什么、框在哪。',
        note: '这里讲最早一版 YOLO 的思路，后续版本改了很多。',
        one: '一阶段：固定位置直接出类别和框。', next: '格子那么多，一只杯子该归哪一格？',
        scene: '2d', view: V,
        knobs: [{ k: 'S', label: '每边格数 S', min: 2, max: 13, step: 1, val: 7 }],
        draw(g, s, t) {
          L.draw(g, OBJ); grid(g, W / s.S, H / s.S, 'blue', 1.5);
          const n = Math.floor(t * 40) % (s.S * s.S); cellRect(g, n % s.S, Math.floor(n / s.S), s.S, { fill: 'gold', fa: .35, c: 'gold', w: 2 });
          g.text(320, 460, `${s.S}×${s.S} = ${s.S * s.S} 格，一次前向全部给出`, { bold: 1, fs: 15, tag: true });
        },
        info: s => `网络只跑 <b>1</b> 次，回答 ${s.S * s.S} 个位置`
      },
      {
        sec: 'A 格子', title: '中心落在哪格就归谁',
        why: ['训练时每个物体要指定由哪个输出负责。', '一个物体盖住很多格，全都报会重复。', '日常：快递按收件地址归到一个网点｜工业现场：压在两个工位交界的件按中心归属'],
        q: '一个物体由哪一格负责？',
        body: 'YOLO 的规定：物体<b>框中心</b>落在哪一格，就由哪一格负责报它。格号（从 0 数）\\[i=\\Big\\lfloor\\frac{x_c}{W/S}\\Big\\rfloor,\\quad j=\\Big\\lfloor\\frac{y_c}{H/S}\\Big\\rfloor\\]\\((x_c,y_c)\\) 是框中心，\\(W,H\\) 是图宽高。拖蓝点移动杯子中心，看归属怎样跳。',
        bodyS: '一个人站的位置横跨两块地砖，规定看他肚脐在哪块，就归哪块管。只看一个点，永远不会两块都认领。',
        ex: { q: '图 448×448，S = 7，框中心 (200, 90)。归哪格？', s: ['每格 \\(448/7=64\\)', '\\(\\lfloor200/64\\rfloor=3\\)，\\(\\lfloor90/64\\rfloor=1\\)'], a: '第 3 列第 1 行（从 0 数）' },
        mis: '以为框碰到的格子都要报。只有中心所在的那一格负责。',
        one: '中心点决定归属。', next: '这一格要输出哪些数？整张图一共输出多少个？',
        drag: '拖动蓝点移动杯子',
        scene: '2d', view: V,
        knobs: [],
        init(s) { s.p = [141, Y(251)]; },
        draw(g, s) {
          const x = s.p[0], y = H - s.p[1], b = [x - 45, y - 55, x + 45, y + 55]; s.c = cellOf(b, 7); s.x = [x, y];
          cellRect(g, s.c[0], s.c[1], 7, { fill: 'gold', fa: .45, c: 'gold', w: 3 }); grid(g, W / 7, H / 7);
          L.cup(g, b, 'red'); L.rect(g, b, { c: 'red', w: 2, r: 0 }); g.handle('p', s.p, { min: [45, 55], max: [W - 45, H - 55] });
          g.text(320, 462, '黄格负责报这只杯子', { bold: 1, fs: 15, tag: true });
        },
        info: s => s.c ? `中心 (${Math.round(s.x[0])}, ${Math.round(s.x[1])})<br>格号：第 <b>${s.c[0]}</b> 列，第 <b>${s.c[1]}</b> 行（从 0 数）` : ''
      },
      {
        sec: 'A 格子', title: '输出是一个三维数组',
        g: { q: '7×7 格，每格预测 2 个框（每框 5 个数），另有 20 个类别概率。一共输出多少个数？', o: ['1470 个', '1960 个', '490 个'], a: 0, why: '每格 2×5+20 = 30 个数，7×7×30 = 1470。' },
        why: ['网络最后吐出的是一堆数，要知道每个数是什么意思。', '按"行、列、内容"排成三维数组，解读时按位置取。', '日常：课程表按星期和节次排格子｜工业现场：传感器阵列按行列编号读数'],
        q: '网络一次到底吐出什么？',
        body: '每格给 \\(B\\) 个框，每框 5 个数（中心 x、y，宽、高，<b>置信度</b>），再给 \\(C\\) 个类别概率（一格内的框共用）。输出大小\\[S\\times S\\times(5B+C)\\]置信度学的是"这里有物体，且框得多准"。最终某类的分数 = 类别概率 × 置信度。拖 \\(S,B,C\\)。',
        bodyS: '每个格子交一张小表：两份"框在哪、多大、我有几成把握"，加一份"要是有东西，它是各类的可能性"。全班的表摞起来就是网络的输出。',
        ex: { q: 'S = 13，B = 3，C = 4。输出多少个数？', s: ['每格 \\(5\\times3+4=19\\)', '\\(13\\times13\\times19\\)'], a: '3211' },
        note: '后来的做法常让每个框各带一套类别概率，公式随之改成 \\(S\\times S\\times B(5+C)\\)。',
        one: '输出 = 格数 × (5B + C)。', next: '每格只有一套类别概率。两个物体中心挤在一格会怎样？',
        scene: '2d', view: F,
        knobs: [{ k: 'S', label: '每边格数 S', min: 3, max: 13, step: 1, val: 7 }, { k: 'B', label: '每格框数 B', min: 1, max: 4, step: 1, val: 2 }, { k: 'C', label: '类别数 C', min: 2, max: 80, step: 1, val: 20 }],
        draw(g, s) {
          const n = 7, c = .8; range(n, j => range(n, i => g.rect(.5 + i * c, 9.6 - (j + 1) * c, c * .92, c * .92, { c: 'line', fill: i === 2 && j === 3 ? 'gold' : 'panel', fa: i === 2 && j === 3 ? .5 : 1, r: 2 })));
          g.text(3.3, 10.4, `${s.S}×${s.S} 格`, { bold: 1 }); g.line(.5 + 3 * c, 9.6 - 3.5 * c, 8.2, 8.4, { c: 'gold', dash: true });
          const cells = [...range(s.B, k => [`框 ${k + 1}：x y w h 置信度`, '5 个数', 'blue']), ['类别概率（共用）', `${s.C} 个数`, 'green']];
          if (s.locked) { g.text(12, 6, '一格里装了什么？\n见题目', { bold: 1, fs: 16 }); return; }
          L.flow(g, cells, 12, 10.4, 7, 1.5, .25);
        },
        info: s => `每格 5×${s.B}+${s.C} = ${5 * s.B + s.C}<br>共 ${s.S}×${s.S}×${5 * s.B + s.C} = <b>${s.S * s.S * (5 * s.B + s.C)}</b>`
      },
      {
        sec: 'A 格子', title: '两个物体挤进一格',
        g: { q: '两个不同类别物体的中心落进同一格，这一格只有一套类别概率。结果最可能是什么？', o: ['两个都能正确报出', '这一格会自动分裂', '其中一个会被漏掉'], a: 2, why: '一格只能认一个类别，另一个物体没有输出可以代表它。' },
        why: ['格子的划法是事先定死的，物体摆在哪里却不由它。', '知道结构在什么情况下吃力，才知道该改哪里。', '日常：座位事先排好，客人却结伴而来｜工业现场：料盘按固定格位登记，来料摆法多变'],
        q: '物体挤在一起时，格子方案哪里撑不住？',
        body: '画面对桌面上五样东西按中心归格，<b>红格</b>里不止一个物体。最早版 YOLO 这样的一格只能报一类，其余漏掉，所以对成群的小物体吃力。把格子切细能缓解，输出也跟着变大。调 \\(S\\)。',
        bodyS: '班委一人只管一个座位区，每区只能交一个名字。两个同学挤在同一区，总有一个名字报不上去。座位区划得细一点，撞车就少。',
        one: '中心撞进同一格，就会漏。', next: '细格子看小物体，粗格子看大物体。网络里现成有粗细不同的特征图。',
        scene: '2d', view: V,
        knobs: [{ k: 'S', label: '每边格数 S', min: 2, max: 9, step: 1, val: 3 }],
        draw(g, s) {
          const m = {}; OBJ.forEach(o => { const k = cellOf(o.box, s.S).join(); (m[k] = m[k] || []).push(o); });
          L.draw(g, OBJ); if (!s.locked) Object.entries(m).forEach(([k, a]) => { const [i, j] = k.split(',').map(Number); cellRect(g, i, j, s.S, { fill: a.length > 1 ? 'red' : 'green', fa: .3, c: a.length > 1 ? 'red' : 'green', w: 3 }); });
          grid(g, W / s.S, H / s.S, 'mut', 1.2); OBJ.forEach(o => { const [x, y] = mid(o.box); g.dot(x, Y(y), { r: 5, c: 'ink' }); });
          s.lost = Object.values(m).reduce((n, a) => n + a.length - 1, 0);
          g.text(320, 462, '白点 = 各物体中心', { fs: 14, tag: true });
        },
        info: s => `${OBJ.length} 个物体，每格只报一个时漏掉 <b class="${s.lost ? 'no' : 'ok'}">${s.lost || 0}</b> 个`
      },
      {
        sec: 'B 尺度', title: '在几层特征图上同时找',
        why: ['最后一层特征图很粗，小物体缩得几乎没了。', '前面层分辨率高，后面层看得广，各找各的尺寸。', '日常：找针用放大镜，找椅子抬头看就行｜工业现场：大件和小螺钉用不同倍率的相机'],
        q: '大小差很多的物体，怎么都顾到？',
        body: '<b>SSD</b>（Single Shot MultiBox Detector）的办法：在<b>几层</b>特征图上各放一套锚框。浅层步幅小、格子密，配小锚框；深层步幅大、感受野大，配大锚框。总数是各层之和\\[\\sum_{\\text{层}} W_l\\times H_l\\times k\\]\\(k\\) 是每处锚框数。切换层看。',
        bodyS: '安排三拨人巡场：第一拨走得密，专找掉在地上的小纽扣；第三拨站得高，专看大件行李。三拨的结果合在一起交。',
        ex: { q: '两层特征图 38×38 和 19×19，每处 4 个锚框。总数？', s: ['\\((1444+361)\\times4\\)'], a: '7220' },
        note: '各层步幅 8、16、32 和锚框边长 64、128、256 是本课示意取法。',
        one: '浅层找小的，深层找大的。', next: '一个具体物体，到底哪一层认领它？',
        scene: '2d', view: V,
        knobs: [{ type: 'chips', k: 'l', label: '看哪一层', opts: [[0, '步幅 8'], [1, '步幅 16'], [2, '步幅 32']], val: 1 }],
        draw(g, s) {
          const v = LV[s.l]; L.draw(g, OBJ); grid(g, v.stride * (v.stride < 16 ? 2 : 1), v.stride * (v.stride < 16 ? 2 : 1), 'line', .8);
          RA.forEach(r => L.rect(g, anchor(320, 240, v.s, r), { c: v.c, w: 3, r: 0 })); g.dot(320, Y(240), { r: 5, c: 'yellow' });
          g.text(320, 462, `${W / v.stride}×${H / v.stride} 个位置，锚框边长约 ${v.s}`, { bold: 1, fs: 15, tag: true });
          if (v.stride < 16) g.text(320, 16, '网格线每两格画一条', { c: 'mut', fs: 12 });
        },
        info: s => `三层共 (4800+1200+300)×3 = <b>18900</b> 个锚框<br>本层 ${W / LV[s.l].stride * H / LV[s.l].stride * 3} 个`
      },
      {
        sec: 'B 尺度', title: '哪些锚框认领这个物体',
        why: ['每个真框要分给某些锚框当正样本。', '逐个锚框看重合度，大小合适的自然过线。', '日常：衣服按尺码挂，试哪排最合身就归哪排｜工业现场：按外形尺寸分拣到不同料道'],
        q: '怎么决定由哪些锚框来报？',
        body: 'SSD 是<b>逐个锚框</b>看门槛：和某个真框重合度超过门槛（0.5）的锚框<b>都</b>当正样本，它们可以来自不同的层。一个都过不了线时，才取重合最高的那一个，免得这个物体没人管。画面对选中的物体<b>现场</b>算出三层各自的最好值和过线个数，虚线是门槛。切换物体看。',
        bodyS: '三个尺码的画框都去套同一只杯子。套得够服帖的全都记名，不分是哪个尺码组的；要是一个都不够格，就把最接近的那个拉来顶上。',
        ex: { q: '四个锚框和某真框的重合度：浅层 0.58，中层 0.74 和 0.52，深层 0.21。门槛 0.5，哪些是正样本？', s: ['0.58、0.74、0.52 过线'], a: '浅层 1 个、中层 2 个，共 3 个' },
        one: '过门槛的锚框都认领，可以跨层。', next: '浅层分辨率高但"看不懂"，深层看得懂但粗。能不能取长补短？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'o', label: '物体', opts: [[2, '橙杯'], [0, '红杯'], [3, '纸盒']], val: 0 }],
        draw(g, s) {
          const b = OBJ[s.o].box, res = LV.map(v => bestAt(v, b)); s.r = res.map(r => r[0]); s.n = res.map(r => r[2]);
          const top = s.r.indexOf(Math.max(...s.r)), none = s.n.every(v => !v);
          g.text(8, 11.4, `${OBJ[s.o].name}：框 ${b[2] - b[0]}×${b[3] - b[1]}`, { bold: 1, fs: 16 });
          res.forEach(([v], k) => { const x = 3 + k * 5; g.rect(x - 1.5, 1.8, 3, Math.max(.05, v * 8), { fill: LV[k].c, fa: s.n[k] || (none && k === top) ? .8 : .3, c: LV[k].c, w: s.n[k] || (none && k === top) ? 4 : 1.5, r: 3 }); g.text(x, 1.8 + v * 8, fmt(v, 2), { bold: 1, dy: -12, fs: 16 }); g.text(x, 1.1, `步幅 ${LV[k].stride}`, { c: LV[k].c, bold: 1 }); g.text(x, .3, `过线 ${s.n[k]} 个`, { fs: 13 }); });
          g.line(.8, 5.8, 15.2, 5.8, { c: 'yellow', w: 2, dash: true }); g.text(15.2, 6.2, '门槛 0.5', { c: 'yellow', fs: 12, align: 'right' });
          g.line(.8, 1.8, 15.2, 1.8, { c: 'mut' });
        },
        info: s => !s.n ? '' : s.n.some(v => v) ? `正样本锚框：${s.n.map((v, k) => v ? `${LV[k].n} ${v} 个` : '').filter(Boolean).join('，')}` : `没有过线的：取${LV[s.r.indexOf(Math.max(...s.r))].n}那个最高的`
      },
      {
        sec: 'B 尺度', title: '特征金字塔',
        why: ['浅层位置准，但认不出是什么；深层认得出，但位置粗。', '把深层放大后加到浅层上，两样都有。', '日常：看地图时先看全局找到街区，再看细节找门牌｜工业现场：粗定位和精测量的结果合并'],
        q: '怎样让细的那层也"看得懂"？',
        body: '<b>特征金字塔网络</b>（feature pyramid network，<b>FPN</b>）：从最深层开始，<b>放大 2 倍</b>（每个数抄成 2×2），再和同样大小的浅层<b>逐格相加</b>，如此一层层往下。浅层先过一个 1×1 卷积把通道数对齐。画面是一个通道的小算例，点"显示下一段"逐步出现。',
        bodyS: '总编把大纲摊开到每一小节上，再和各节自己的细节笔记叠在一起。这样每一节既知道自己写了什么，也知道整本书在讲什么。',
        ex: { q: '深层某格是 5，它对应的浅层四格是 [[1,2],[0,3]]。融合后？', s: ['5 抄成 2×2', '逐格相加'], a: '[[6,7],[5,8]]' },
        note: '相加之后通常还有一个 3×3 卷积；数字是随手编的。',
        one: '深层放大 + 浅层相加。', next: '多层锚框加起来上万个，绝大部分压着空桌面。',
        scene: '2d', view: F,
        knobs: [{ type: 'button', label: '显示下一段', on(s) { s.k = (s.k + 1) % 3; s.hold = true; } }],
        init(s) { s.k = 0; s.hold = false; },
        draw(g, s, t) {
          const k = s.hold ? s.k : Math.min(2, Math.floor(t / 1.2));
          const hl = (v, i, j) => ({ fill: ['blue', 'green', 'orange', 'purple'][(j >> 1) * 2 + (i >> 1)], fa: .28 });
          g.text(2.2, 11.2, '深层 2×2', { bold: 1 }); L.cells(g, TOP, .6, 10.4, 1.6, { fs: 17, style: (v, i, j) => ({ fill: ['blue', 'green', 'orange', 'purple'][j * 2 + i], fa: .4 }) });
          if (k >= 1) { g.arrow(4.2, 8.8, 5.6, 8.8, { c: 'mut', w: 3 }); g.text(8, 11.2, '放大 2 倍', { bold: 1 }); L.cells(g, up2(TOP), 5.8, 10.4, 1.1, { style: hl }); }
          g.text(3, 5.6, '浅层 4×4', { bold: 1 }); L.cells(g, LAT, .8, 4.9, 1.1);
          if (k >= 2) { g.text(12.6, 5.6, '相加结果', { bold: 1 }); L.cells(g, SUM, 10.4, 4.9, 1.1, { style: hl }); g.text(7.9, 2.7, '+  →', { fs: 26, bold: 1 }); }
        },
        info: s => '同色的四格来自深层同一个数'
      },
      {
        sec: 'C 失衡', title: '一万个背景样本',
        g: { q: '10000 个轻松的背景样本（正确类概率 0.99）和 10 个难的物体样本（0.3），用交叉熵。背景占总损失约多少？', o: ['约 1%', '约 10%', '约 90%'], a: 2, why: '背景每个约 0.01，合计约 100；物体每个约 1.2，合计约 12。背景占约 89%。' },
        why: ['两阶段先筛过一遍候选，一阶段没有这道筛子。', '绝大多数预设框里什么都没有，它们全都进了损失。', '日常：一屋子人都在说话，想听清其中一个｜工业现场：合格品远多于缺陷品'],
        q: '上万个背景样本会造成什么？',
        body: '训练的总损失是所有样本损失之和。背景样本大多一眼就能分对，单个损失极小，但数量是正样本的上千倍，合起来主导梯度，网络忙着把本就对的背景弄得更对。画面是两类样本的损失总和。调背景个数。<br>旧办法：只抽一部分难的负样本（<b>难负样本挖掘</b>，SSD 保持正负约 1 : 3）。',
        bodyS: '一张卷子一万道一加一，十道难题。总分几乎全由一加一决定，学生当然去反复练一加一。',
        ex: { q: '正样本 20 个，按正负 1 : 3 抽负样本。抽多少？', s: ['\\(20\\times3\\)'], a: '60 个' },
        one: '容易的背景靠数量占掉大部分损失。', next: '不丢样本，能不能让容易的样本自己变得不重要？',
        scene: '2d', view: F,
        knobs: [{ k: 'n', label: '轻松背景个数', min: 100, max: 20000, step: 100, val: 10000 }],
        draw(g, s) {
          const [a, b] = totals(0, s.n), tot = a + b; s.sh = a / tot;
          g.text(8, 11.3, '损失之和（交叉熵）', { bold: 1, fs: 16 });
          if (s.locked) { g.text(8, 6.5, `${s.n} 个背景，每个很小\n10 个物体，每个较大\n哪边总和大？`, { bold: 1, fs: 17 }); return; }
          const k = 8.4 / Math.max(a, b, 1);
          [[a, `背景 ${s.n} 个`, 'mut', 4.5], [b, '物体 10 个', 'red', 11.5]].forEach(([v, n, c, x]) => { g.rect(x - 1.7, 1.8, 3.4, v * k, { fill: c, fa: .6, c, r: 3 }); g.text(x, 1.8 + v * k, fmt(v, 1), { bold: 1, dy: -12, fs: 17 }); g.text(x, 1.1, n, { c: c === 'mut' ? 'ink' : c, bold: 1 }); });
          g.line(1, 1.8, 15, 1.8, { c: 'mut' });
        },
        info: s => `背景占比 <b>${fmt((s.sh || 0) * 100, 0)}%</b>`
      },
      {
        sec: 'C 失衡', title: '焦点损失',
        g: { q: '某样本正确类概率 0.9。焦点损失（γ = 2）是它交叉熵的几分之几？', o: ['百分之一', '十分之一', '十分之九'], a: 0, why: '前面乘的系数是 (1−0.9)² = 0.01。' },
        why: ['背景样本实在太多。', '需要一个办法调整各个样本的分量。', '日常：复习时间有限，各种题混在一起｜工业现场：大量正常信号里找少数异常'],
        q: '怎样让容易样本的损失缩得更狠？',
        body: '<b>焦点损失</b>（focal loss，RetinaNet 提出）：\\[\\mathrm{FL}(p_t)=-(1-p_t)^{\\gamma}\\ln p_t\\]\\(p_t\\) 是给<b>正确</b>类别的概率，\\(\\gamma\\ge0\\) 控制打折力度，\\(\\gamma=0\\) 就是交叉熵。\\(p_t\\) 越接近 1，系数 \\((1-p_t)^\\gamma\\) 越接近 0。常见取 \\(\\gamma=2\\)，再乘一个类别权重 \\(\\alpha\\)。拖两个量。',
        bodyS: '老师改作业：你有九成把握就答对的题，几乎不扣也不讲（只剩原来的百分之一）；把握只有三成的题，扣分只打个对折左右，照样细讲。\\(\\gamma\\) 是老师"懒得管简单题"的程度。',
        ex: { q: '\\(p_t=0.8\\)，\\(\\gamma=2\\)，不乘 \\(\\alpha\\)。焦点损失？', s: ['\\(-\\ln0.8\\approx0.223\\)', '\\((0.2)^2=0.04\\)'], a: '约 0.0089' },
        one: '焦点损失 = 交叉熵 × (1−p)^γ。', next: '单个样本打折了，总账会变成什么样？',
        scene: '2d', view: { x: [-.12, 1.1], y: [-.6, 4.6], free: true },
        knobs: [{ k: 'p', label: '正确类概率 \\(p_t\\)', min: .05, max: .99, step: .01, val: .9, fmt: v => fmt(v, 2) }, { k: 'gm', label: 'γ', min: 0, max: 5, step: .5, val: 2 }],
        draw(g, s) {
          g.axes({ at: [0, 0], xt: [.25, .5, .75, 1], yt: [1, 2, 3, 4], xl: 'p_t', yl: '损失' });
          g.clip(() => { g.plot(ce, .012, 1, { c: 'red', w: 3 }); if (!s.locked) g.plot(p => fl(p, s.gm), .012, 1, { c: 'blue', w: 4 }); });
          g.dot(s.p, ce(s.p), { r: 6, c: 'red' }); if (!s.locked) g.dot(s.p, fl(s.p, s.gm), { r: 7, c: 'blue' });
          g.text(.62, 3.8, '红：交叉熵', { c: 'red', bold: 1 }); if (!s.locked) g.text(.62, 3.2, `蓝：γ = ${s.gm}`, { c: 'blue', bold: 1 });
        },
        info: s => `交叉熵 = ${fmt(ce(s.p), 4)}<br>焦点损失 = <b>${fmt(fl(s.p, s.gm), 4)}</b><br>系数 (1−p)^γ = ${fmt(Math.pow(1 - s.p, s.gm), 4)}`
      },
      {
        sec: 'C 失衡', title: '总账翻过来了',
        why: ['打折的效果要放到全体样本上看。', '容易背景的总和塌下去，难样本成了主角。', '日常：噪声压低后，说话声就清楚了｜工业现场：滤掉大量正常记录后，故障特征才显出来'],
        q: '打折之后，谁在主导训练？',
        body: '还是那一批样本：背景 10000 个（\\(p_t=0.99\\)），物体 10 个（\\(p_t=0.3\\)）。拖 \\(\\gamma\\) 看两边总和与背景占比。背景每个的系数是 \\(0.01^\\gamma\\)，物体是 \\(0.7^\\gamma\\)，缩得慢得多。RetinaNet 靠它在不做两阶段筛选的情况下训练密集锚框。',
        bodyS: '同样那张卷子，简单题每道的分值几乎清零以后，总分就由十道难题说了算，学生只好去啃难题。',
        ex: { q: '100 个背景样本（\\(p_t=0.9\\)），\\(\\gamma=2\\)。总焦点损失？', s: ['单个：\\(0.01\\times0.105\\approx0.00105\\)', '乘 100'], a: '约 0.105' },
        one: 'γ 越大，容易样本的总和塌得越快。', next: '一阶段的零件齐了。什么时候选它，什么时候选两阶段？',
        scene: '2d', view: F,
        knobs: [{ k: 'gm', label: 'γ', min: 0, max: 3, step: .5, val: 0 }],
        draw(g, s) {
          const [a, b] = totals(s.gm, 10000); s.sh = a / (a + b); s.ab = [a, b];
          g.text(8, 11.3, '背景和物体各占总损失的多少', { bold: 1, fs: 16 });
          const bar = (v, y, n, c) => { g.rect(1, y, 14 * v, 2, { fill: c, fa: .7, c, r: 3 }); g.text(1, y + 2.7, `${n} ${fmt(v * 100, v < .01 ? 2 : 0)}%`, { bold: 1, align: 'left' }); g.rect(1, y, 14, 2, { c: 'line', fa: 0, r: 3 }); };
          bar(s.sh, 6.2, '背景', 'orange'); bar(1 - s.sh, 1.8, '物体', 'red');
        },
        info: s => s.ab ? `γ=${s.gm}：背景和 ${fmt(s.ab[0], 2)}，物体和 ${fmt(s.ab[1], 2)}` : ''
      },
      {
        sec: 'D 取舍', title: '一阶段还是两阶段',
        why: ['两类方法都在用，考试常要你比较。', '差别在于有没有逐个候选的第二步。', '日常：快速安检和开箱细查各有用处｜工业现场：节拍紧用单次判定，要求高时加复检'],
        q: '怎么按需要挑检测器？',
        body: '一阶段：结构简单，耗时几乎不随物体数涨，适合实时；要自己解决正负失衡。两阶段：第二步能对每个候选重新取特征、再修框，多一次细看的机会，代价是慢一些。两者都还要做非极大值抑制。界线在不断模糊，具体成绩取决于版本和设置，这里不列。<br>切换方法，看它各靠什么。',
        bodyS: '想要快，就一锤定音；想要稳，就先初筛再复核。机器人避让伸过来的手要快，装配前核对零件要稳。',
        one: '要快选一阶段，要细看可加第二步。', next: '锚框要调大小和比例，很麻烦。能不能不要锚框？下一章：用点来检测。',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '方法', opts: [[0, 'YOLO'], [1, 'SSD'], [2, 'RetinaNet'], [3, 'Faster']], val: 0 }],
        draw(g, s) {
          const T = [['YOLO（最早版）', '一阶段', '无，按格子', '单一一层', '置信度项加权'], ['SSD', '一阶段', '有', '多层', '难负样本挖掘'], ['RetinaNet', '一阶段', '有', 'FPN', '焦点损失'], ['Faster R-CNN', '两阶段', '有', '单层（原版）', '采样固定比例']];
          const K = ['分几步', '锚框', '多尺度', '对付失衡'], r = T[s.m];
          g.text(8, 11.2, r[0], { bold: 1, fs: 20, c: 'yellow' });
          K.forEach((k, i) => { const y = 9.4 - i * 2.2; g.rect(1, y - .9, 4.6, 1.8, { fill: 'blue', fa: .2, c: 'blue', r: 4 }); g.text(3.3, y, k, { bold: 1 }); g.rect(5.9, y - .9, 9.1, 1.8, { fill: 'panel', c: 'line', r: 4 }); g.text(10.45, y, r[i + 1], { bold: 1, fs: 15 }); });
        },
        info: s => '四种都要在最后做非极大值抑制'
      }
    ],
    quiz: [
      { q: 'YOLO 里一个物体由哪个格子负责？', o: ['框左上角落在的格子', '框中心落在的格子', '框盖住最多的那几格', '离图中心最近的格子'], a: 1, e: '按中心归格，每个物体只分给一个格子。' },
      { q: 'SSD 用多层特征图，主要为了什么？', o: ['覆盖大小不同的物体', '减少训练时的标注', '省掉非极大值抑制', '让类别数可以增加'], a: 0, e: '浅层密、配小锚框，深层粗、配大锚框。' },
      { q: 'FPN 的融合方向和做法是？', o: ['浅层缩小后加到深层', '两层数值相乘再归一', '深层放大后加到浅层', '只保留响应大的那层'], a: 2, e: '自顶向下：放大 2 倍，和同尺寸的浅层逐格相加。' },
      { q: '焦点损失里 γ = 0 时等于什么？', o: ['恒等于零的常数', '框回归的损失', '均方误差损失', '普通的交叉熵'], a: 3, e: '系数 (1−p)⁰ = 1，只剩 −ln p。' },
      { q: '一阶段检测训练时正负悬殊更严重，原因是？', o: ['网络层数比两阶段更少', '没有先筛掉大量背景', '每张图里的物体更多', '框回归只算在负样本上'], a: 1, e: '两阶段的第一步已经滤掉大部分背景，一阶段直接面对全部锚框。' },
      { q: '下面哪一步一阶段检测器通常仍然需要？', o: ['区域池化取特征', '外部算法提候选', '逐类去掉重复框', '第二次框回归'], a: 2, e: '密集预测必然有大量重复，仍要非极大值抑制。' }
    ],
    drills: [
      { q: 'S = 5，每格 2 个框，10 个类别。输出多少个数？若改为 S = 10 呢？', en: 'A YOLO-style head uses an S x S grid, B = 2 boxes per cell and C = 10 classes. How many numbers does it output for S = 5, and for S = 10?', s: ['每格 \\(5\\times2+10=20\\)', '\\(25\\times20=500\\)，\\(100\\times20=2000\\)'], a: '500 和 2000' },
      { q: '256×256 的图，在步幅 16 和 32 的两层上各放每处 3 个锚框。总数？', en: 'For a 256x256 image, anchors (3 per location) are placed on feature maps with strides 16 and 32. How many anchors in total?', s: ['16×16 = 256，8×8 = 64', '\\((256+64)\\times3\\)'], a: '960' },
      { q: '深层 [[2,6]]（1×2）放大 2 倍后与浅层 [[1,1,0,2],[3,0,1,1]] 相加。结果？', en: 'Upsample the 1x2 top map [[2,6]] by a factor of 2 (nearest neighbour) and add the lateral map [[1,1,0,2],[3,0,1,1]].', s: ['放大得 [[2,2,6,6],[2,2,6,6]]', '逐格相加'], a: '[[3,3,6,8],[5,2,7,7]]' },
      { q: '两个样本的正确类概率 0.95 和 0.4，γ = 2。各自的焦点损失？', en: 'Compute the focal loss with gamma = 2 (no alpha) for p_t = 0.95 and p_t = 0.4.', s: ['\\(0.05^2\\times0.0513\\approx0.00013\\)', '\\(0.6^2\\times0.916\\approx0.33\\)'], a: '约 0.00013 和 0.33' }
    ],
    summary: [
      { t: '一阶段', d: '固定位置直接出框和类', f: '\\text{1 次前向}' },
      { t: 'YOLO 输出', d: '中心归格', f: 'S\\times S\\times(5B+C)' },
      { t: '多层锚框', d: '浅层小、深层大', f: '\\sum_l W_lH_lk' },
      { t: 'FPN', d: '放大再相加', f: 'P_l=\\mathrm{up}(P_{l+1})+C_l' },
      { t: '焦点损失', d: '压低容易样本', f: '-(1-p_t)^\\gamma\\ln p_t' }
    ],
    read: [
      { b: 'yolo', s: '方法部分（按 grid cell 查）', t: '格子认领和输出张量' },
      { b: 'retina', s: '按 focal loss 查', t: '正负失衡的分析和焦点损失' }
    ]
  });
})();
