/* IN2375 第 8 章：全景分割。链条：可数与不可数 → 每个像素两个标签 → 实例抢像素 → 实例盖语义 → 清碎块 → 过半才配对 → 分割质量 → 识别质量 → PQ → 一套掩码两用 */
(function () {
  const { fmt, range } = LA, L = LIB_in2375, V = L.view, Y = L.Y;
  const F = { x: [0, 16], y: [0, 12] };
  const d2 = (v, n = 2) => L.neg(fmt(v, n));

  /* 6×8 的小图：类别 1 = 墙，2 = 桌面，3 = 杯子 */
  const CLS = [[1, 1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1], [2, 3, 3, 2, 2, 3, 3, 2], [2, 3, 3, 2, 2, 3, 3, 2], [2, 2, 2, 2, 2, 2, 2, 2], [2, 2, 2, 2, 2, 2, 2, 2]];
  const INS = CLS.map(r => r.map((v, i) => v === 3 ? (i < 4 ? 1 : 2) : 0));
  const COL = { 1: 'blue', 2: 'green', 3: 'red' };
  const grid = (g, M, x, y, c, style) => L.cells(g, M, x, y, c, { style });

  /* 一行 10 个像素：甲占 0–5，乙占 4–8 */
  const inA = i => i <= 5, inB = i => i >= 4 && i <= 8;
  /* 一套掩码两用：两个"(掩码, 类别概率)"作用在 2 个像素上 */
  const PROB = [{ 杯: .9, 桌: .1 }, { 杯: .2, 桌: .8 }];

  const pq = (ious, fp, fn) => { const tp = ious.length, den = tp + fp / 2 + fn / 2; return den ? ious.reduce((a, b) => a + b, 0) / den : 0; };

  RCI.chapter(8, {
    title: '全景分割', en: 'Panoptic Segmentation',
    intro: {
      need: '第 6 章的语义分割和第 7 章的实例分割。学完本章，机器人能得到一张没有空白、也没有重叠的地图：哪块是桌面可以放东西，哪只杯子可以抓。',
      goals: ['分清数得清的物体和数不清的区域', '说出全景分割给每个像素哪两个标签', '按规则合并两路结果', '手算全景质量 PQ 以及它的两个因子', '说清掩码分类怎样一套输出两用']
    },
    steps: [
      {
        sec: 'A 两类', title: '数得清和数不清',
        why: ['语义分割给了每个像素类别，但分不出个体。', '实例分割分得出个体，却不管桌面和墙。', '日常：点名只点人，不会给地板编号｜工业现场：零件逐个计数，输送带只要知道范围'],
        q: '哪些东西需要编号，哪些不需要？',
        body: '能一个一个数的叫 <b>things</b>（杯子、手）；成片、没有个数的叫 <b>stuff</b>（桌面、墙）。语义分割两类都涂色但不分个体；实例分割只管 things；<b>全景分割</b>两样都要。切换三种看。',
        bodyS: '桌上摆着两只杯子。第一位画师只按种类上色，两只杯子同一种红；第二位只给杯子编号，桌面留白；第三位两件事都做。',
        ex: { q: '一张图里有墙、地板、3 个人。哪些是 stuff，哪些是 things？', s: ['能不能数出个数'], a: '墙和地板是 stuff，人是 things' },
        one: '全景分割 = 整张图都有类别 + 可数物体有编号。', next: '每个像素要记两样东西，怎么记？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '看哪种结果', opts: [[0, '语义'], [1, '实例'], [2, '全景']], val: 0 }],
        draw(g, s) {
          grid(g, CLS.map(r => r.map(() => '')), 2, 10, 1.5, (v, i, j) => { const c = CLS[j][i], n = INS[j][i]; if (s.m === 1 && c !== 3) return { fill: 'panel' }; const col = s.m > 0 && c === 3 ? (n === 1 ? 'red' : 'gold') : COL[c]; return { fill: col, fa: .65 }; });
          g.text(8, 11, ['蓝 = 墙，绿 = 桌面，红 = 杯子', '红 = 杯子一号，黄 = 杯子二号，其余没有结果', '墙、桌面有类别；两只杯子还有编号'][s.m], { bold: 1, fs: 15, max: 15 * g.ux });
        },
        info: s => ['两只杯子同一种颜色', '桌面和墙没人管', '没有空白像素'][s.m]
      },
      {
        sec: 'A 两类', title: '每个像素两个标签',
        why: ['全景分割要求每个像素恰好属于一处。', '所以它的输出是每个像素一对数：类别和编号。', '日常：快递单上城市加门牌号｜工业现场：物料码由品类号和序号组成'],
        q: '两个标签怎样存进一张图？',
        body: '每个像素记（类别 \\(c\\)，编号 \\(k\\)）；stuff 的编号记 0。一种常见的存法是合成一个整数 \\[\\text{id}=1000c+k\\] 读回来时，商是类别，余数是编号。本页类别号：墙 1、桌面 2、杯子 3。切换看哪一层。',
        bodyS: '给每个小格贴一张标签纸，上面写两样：这是什么、是第几个。桌面和墙不用数，第几个那一栏写 0。',
        ex: { q: '某像素 id = 3002。它是什么？', s: ['\\(3002=1000\\times3+2\\)'], a: '类别 3（杯子）的第 2 个' },
        note: '不同数据集的编码方式不一样，这里只是其中一种。',
        one: '一个像素一个类别、一个编号，没有重叠。', next: '网络的两条支路各出各的结果，拼起来可能打架。',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '显示', opts: [[0, '类别号'], [1, '个体编号'], [2, '合成 id']], val: 0 }],
        draw(g, s) {
          grid(g, CLS.map((r, j) => r.map((c, i) => [c, INS[j][i], 1000 * c + INS[j][i]][s.m])), 2, 10.4, 1.5, (v, i, j) => ({ fill: COL[CLS[j][i]], fa: .35, fs: 13 }));
        },
        info: s => ['只看类别：两只杯子都是 3', '只看编号：stuff 都是 0', '合起来：3001 和 3002 分得开'][s.m]
      },
      {
        sec: 'B 合并', title: '两张掩码抢像素',
        g: { q: '两张杯子掩码有几个像素重叠。甲分数 0.9，乙分数 0.6。按分数解决时，重叠像素归谁？', o: ['归分数低的乙', '归分数高的甲', '两边各记一次'], a: 1, why: '每个像素只能有一个归属，通常让置信分数高的那张先占。' },
        why: ['实例分割的掩码是一个个单独预测的，可能互相压住。', '全景分割不允许一个像素属于两处。', '日常：两张便利贴重叠，上面那张看得全｜工业现场：两个工位把同一件都记到自己账上'],
        q: '重叠的像素怎么处理？',
        body: '按<b>置信分数从高到低</b>依次贴掩码，已经被占的像素后来者拿不到。画面是一行 10 个像素：甲占第 1–6 格，乙占第 5–9 格。拖乙的分数。',
        bodyS: '两个人抢同一块地，把握大的先圈，后圈的只能拿剩下的部分。',
        ex: { q: '掩码甲 100 像素（分数高），乙 80 像素，重叠 20。合并后乙剩多少？', s: ['重叠归甲', '\\(80-20\\)'], a: '60' },
        note: '论文里还有更细的做法，例如先丢掉分数太低的掩码、丢掉被盖得太多的掩码。',
        one: '重叠像素给分数高的掩码。', next: '实例结果和语义结果也会对同一像素说两种话。',
        scene: '2d', view: F,
        knobs: [{ k: 'b', label: '乙的分数', min: .5, max: 1, step: .02, val: .6, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const bFirst = s.b > .9; s.a = 0; s.bn = 0;
          g.text(8, 10.6, `甲 0.90（红框）　乙 ${fmt(s.b, 2)}（黄框）`, { bold: 1, fs: 16 });
          range(10, i => { const x = .5 + i * 1.5; let own = null; if (!s.locked) { own = inA(i) && inB(i) ? (bFirst ? 'b' : 'a') : inA(i) ? 'a' : inB(i) ? 'b' : null; if (own === 'a') s.a++; if (own === 'b') s.bn++; } g.rect(x, 5, 1.35, 1.6, { fill: own === 'a' ? 'red' : own === 'b' ? 'gold' : 'panel', fa: own ? .75 : 1, c: 'line', r: 3 }); g.text(x + .68, 4.3, i + 1, { c: 'mut', fs: 12 }); });
          g.rect(.45, 4.85, 8.95, 2.2, { c: 'red', w: 2, r: 4 }); g.rect(6.45, 4.65, 7.5, 2.2, { c: 'gold', w: 2, r: 4 });
          if (s.locked) g.text(8, 2.6, '第 5、6 格两张掩码都想要', { bold: 1, fs: 16 });
        },
        info: s => s.locked ? '' : `甲得 <b>${s.a}</b> 格，乙得 <b>${s.bn}</b> 格`
      },
      {
        sec: 'B 合并', title: '实例和语义打架',
        why: ['语义支路可能把杯子的像素说成桌面。', '实例支路对物体轮廓通常更专门。', '日常：总图和局部详图冲突时看详图｜工业现场：专项检测结果覆盖粗扫结果'],
        q: '两路对同一像素说法不同，听谁的？',
        body: '一种常用规则（Panoptic FPN 论文的做法）：<b>实例优先</b>。先把实例掩码贴上去，剩下没被占的像素才用语义支路的 stuff 类别。切换优先顺序看杯子边缘会怎样。',
        bodyS: '先把认准了的物件摆上去，空下来的地方再刷背景色。反过来做，背景会把物件啃掉一圈。',
        ex: { q: '某像素：实例支路说"杯子 1"，语义支路说"桌面"。实例优先时记什么？', s: ['实例先占'], a: '杯子 1' },
        one: '实例盖在语义上面。', next: '合并之后常剩下一些零星碎块。',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '优先顺序', opts: [[0, '实例优先'], [1, '语义优先']], val: 0 }],
        draw(g, s) {
          /* 语义支路把右边那只杯子的右列错认成桌面 */
          const sem = (c, i, j) => (i === 6 && c === 3 ? 2 : c); s.n = 0;
          grid(g, CLS.map(r => r.map(() => '')), 2, 10, 1.5, (v, i, j) => { const c = CLS[j][i]; let out = c; if (s.m === 1 && sem(c, i, j) !== c) { out = sem(c, i, j); s.n++; } return { fill: out === 3 ? (INS[j][i] === 1 ? 'red' : 'gold') : COL[out], fa: .65 }; });
          g.text(8, 11, '语义支路把二号杯的右半认成了桌面', { bold: 1, fs: 15 });
        },
        info: s => s.m === 0 ? '二号杯完整' : `二号杯被啃掉 <b class="no">${s.n || 0}</b> 个像素`
      },
      {
        sec: 'B 合并', title: '把碎块清掉',
        why: ['语义支路常在大块区域里冒出几个零星像素。', '太小的 stuff 区域多半是错的。', '日常：打扫时忽略不掉的污点单独标记｜工业现场：面积过小的缺陷斑点按噪声滤掉'],
        q: '孤零零的几个像素还要保留吗？',
        body: '再加一步：面积<b>小于门槛</b>的 stuff 区域删掉，那些像素记为"无标签"，评分时另行处理。所以章头说的"没有空白"并不绝对：允许留少量无标签像素。画面上有面积为 2、5、9 个像素的三个小块。拖门槛。',
        bodyS: '墙面上冒出指甲盖大的一点"桌面"，多半是看走眼。规定一个最小块头，不够的一律抹掉。',
        ex: { q: '碎块面积 3、7、12，门槛 8。删掉哪些？', s: ['小于 8 的删'], a: '面积 3 和 7 两块' },
        one: '过小的 stuff 区域删掉。', next: '结果拼好了。怎样给它打一个分？',
        scene: '2d', view: F,
        knobs: [{ k: 'th', label: '面积门槛（像素）', min: 0, max: 12, step: 1, val: 4 }],
        draw(g, s) {
          const blobs = [[2, 2, 1], [5, 5, 1], [9, 3, 3]]; s.n = 0;
          blobs.forEach(([a, w, h], k) => { const x = 1 + k * 5, keep = a >= s.th; if (keep) s.n++; range(a, i => g.rect(x + (i % w) * .9, 6 - Math.floor(i / w) * .9, .82, .82, { fill: keep ? 'green' : 'panel', fa: keep ? .7 : 1, c: keep ? 'green' : 'line', r: 2 })); g.text(x + 1.4, 8, `面积 ${a}`, { bold: 1, fs: 15 }); g.text(x + 1.4, 2.6, keep ? '保留' : '删掉', { fs: 14, c: keep ? 'green' : 'mut' }); });
        },
        info: s => `保留 <b>${s.n == null ? '' : s.n}</b> 块（共 3 块）`
      },
      {
        sec: 'C 打分', title: '谁和谁算一对',
        g: { q: '预测区域之间互不重叠。一个真值区域，最多能和几个预测区域的 IoU 超过 0.5？', o: ['最多两个', '最多一个', '不限个数'], a: 1, why: 'IoU 超过 0.5，就盖住了真值区域一半以上；两块不重叠的区域不可能都盖住一半以上。' },
        why: ['打分前先要决定哪个预测区域对应哪个真值区域。', '一个真值区域旁边可能挤着好几个预测区域。', '日常：认领失物前先对上是谁的｜工业现场：料位和来料要先对上号'],
        q: '需要像第 5 章那样做匈牙利匹配吗？',
        body: '全景质量规定：同一类里，IoU <b>严格大于 0.5</b> 的预测区域和真值区域算一对。因为区域互不重叠，这样的配对自动是一对一的，不用再解指派问题。画面：真值是 100 个像素，两个预测区域从中间分界。拖分界点。',
        bodyS: '一块地有一百格，两家分。能占到一半以上的最多一家，所以谁是正主一眼就定。',
        ex: { q: '真值 100 像素，某预测区域 70 像素全在其中。算配对吗？', s: ['IoU = 70/100'], a: '0.7 > 0.5，配对' },
        one: 'IoU > 0.5 的配对是唯一的。', next: '配上的那些，边界准不准？',
        scene: '2d', view: F,
        knobs: [{ k: 'p', label: '分界点（左区域像素数）', min: 0, max: 100, step: 5, val: 60 }],
        draw(g, s) {
          g.text(8, 10, '真值区域：100 个像素', { bold: 1, fs: 16 }); g.rect(1, 7.6, 14, 1.4, { fill: 'green', fa: .45, c: 'green', r: 3 });
          if (s.locked) { g.text(8, 4.6, '下面有两个不重叠的预测区域', { fs: 16, bold: 1 }); return; }
          const w = 14 * s.p / 100; g.rect(1, 4.6, w, 1.4, { fill: 'blue', fa: .6, c: 'blue', r: 3 }); g.rect(1 + w, 4.6, 14 - w, 1.4, { fill: 'gold', fa: .6, c: 'gold', r: 3 }); g.line(8, 4, 8, 9.6, { c: 'mut', w: 2, dash: true }); g.text(8, 3.4, '虚线 = 一半', { c: 'mut', fs: 13 });
        },
        info: s => s.locked ? '' : `左区域 IoU ${fmt(s.p / 100, 2)}，右区域 IoU ${fmt(1 - s.p / 100, 2)}：${s.p > 50 ? '左边配对' : s.p < 50 ? '右边配对' : '<b class="no">都不配对</b>'}`
      },
      {
        sec: 'C 打分', title: '分割质量：配上的有多准',
        why: ['配对只说"找到了"，没说边界准不准。', '把配上的几对 IoU 取平均。', '日常：交上来的作业平均每份得几分｜工业现场：合格件的平均尺寸偏差'],
        q: '找到的物体，轮廓贴得紧不紧？',
        body: '<b>分割质量</b>（segmentation quality，SQ）是所有配对的 IoU 的平均：\\[\\mathrm{SQ}=\\frac{\\sum_{(p,g)\\in TP}\\mathrm{IoU}(p,g)}{|TP|}\\]\\(TP\\) 是配上的对子。画面三对，拖各自的 IoU。',
        bodyS: '只看认出来的那几个，逐个量描边的贴合度，再求平均。漏掉的、认错的不在这一项里。',
        ex: { q: '两对配对的 IoU 是 0.75 和 0.95。SQ？', s: ['\\((0.75+0.95)/2\\)'], a: '0.85' },
        one: 'SQ = 配上的那些的平均 IoU。', next: '漏掉的和多报的在哪里扣分？',
        scene: '2d', view: F,
        knobs: [{ k: 'a', label: '第一对 IoU', min: .55, max: 1, step: .05, val: .9, fmt: v => fmt(v, 2) }, { k: 'b', label: '第二对 IoU', min: .55, max: 1, step: .05, val: .7, fmt: v => fmt(v, 2) }, { k: 'c', label: '第三对 IoU', min: .55, max: 1, step: .05, val: .65, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const q = [s.a, s.b, s.c]; s.sq = (s.a + s.b + s.c) / 3;
          q.forEach((v, k) => { const x = 3 + k * 4; g.rect(x - 1, 2, 2, v * 8, { fill: 'blue', fa: .6, c: 'blue', r: 3 }); g.text(x, 2 + v * 8, fmt(v, 2), { bold: 1, dy: -12, fs: 15 }); g.text(x, 1.2, `第 ${k + 1} 对`, { c: 'mut' }); });
          g.line(1.4, 2 + s.sq * 8, 14.6, 2 + s.sq * 8, { c: 'yellow', w: 2, dash: true });
        },
        info: s => `SQ = <b>${s.sq ? fmt(s.sq, 3) : ''}</b>（黄虚线）`
      },
      {
        sec: 'C 打分', title: '识别质量：找得全不全', noterm: ['分数'],
        why: ['SQ 不管漏掉和多报。', '需要另一个数看"认得对不对、全不全"。', '日常：点名册上漏点和错点都要算｜工业现场：漏检和误报各扣一部分'],
        q: '漏检和误报怎么算进分数？',
        body: '<b>识别质量</b>（recognition quality，RQ）：\\[\\mathrm{RQ}=\\frac{|TP|}{|TP|+\\frac12|FP|+\\frac12|FN|}\\]\\(FP\\) 是没配上的预测区域（多报），\\(FN\\) 是没配上的真值区域（漏掉）。它就是第 1 章的查准率和查全率的调和平均（F1）。拖三个个数。',
        bodyS: '认对的记全分，多叫的和漏掉的各按半份扣在分母里。',
        ex: { q: 'TP = 3，FP = 1，FN = 3。RQ？', s: ['分母 \\(3+0.5+1.5=5\\)'], a: '0.6' },
        one: 'RQ 看配对的个数，不看边界。', next: '两个数合成一个。',
        scene: '2d', view: F,
        knobs: [{ k: 'tp', label: '配上 TP', min: 0, max: 8, step: 1, val: 4 }, { k: 'fp', label: '多报 FP', min: 0, max: 8, step: 1, val: 2 }, { k: 'fn', label: '漏掉 FN', min: 0, max: 8, step: 1, val: 1 }],
        draw(g, s) {
          const den = s.tp + s.fp / 2 + s.fn / 2; s.rq = den ? s.tp / den : 0;
          [['TP', s.tp, 'green', 8.6], ['FP', s.fp, 'red', 6.4], ['FN', s.fn, 'gold', 4.2]].forEach(([n, v, c, y]) => { g.text(1.4, y + .6, n, { bold: 1, c, fs: 16 }); range(v, i => g.rect(2.6 + i * 1.5, y, 1.3, 1.3, { fill: c, fa: .65, c, r: 3 })); });
          g.text(8, 2, `分母 = ${fmt(den, 1)}`, { bold: 1, fs: 16 });
        },
        info: s => `RQ = <b>${s.rq == null ? '' : fmt(s.rq, 3)}</b>`
      },
      {
        sec: 'C 打分', title: '两个模型比全景质量',
        g: { q: '甲：2 对配上、IoU 都是 0.9，另有 2 个多报、2 个漏掉。乙：4 对配上、IoU 都是 0.6，没有多报和漏掉。谁的总分高？', o: ['甲的总分更高', '两者分数一样', '乙的总分更高'], a: 2, why: '甲 = 1.8 ÷ (2+1+1) = 0.45；乙 = 2.4 ÷ 4 = 0.6。' },
        why: ['只看 SQ 会奖励"只敢认最有把握的"。', '只看 RQ 会不管轮廓好坏。', '日常：做得精但交得少，和交得全但粗糙，要一起看｜工业现场：良率等于多个环节合格率相乘'],
        q: '怎样一个数同时管两件事？',
        body: '<b>全景质量</b>（panoptic quality，PQ）：\\[\\mathrm{PQ}=\\frac{\\sum_{TP}\\mathrm{IoU}}{|TP|+\\frac12|FP|+\\frac12|FN|}=\\mathrm{SQ}\\times\\mathrm{RQ}\\]先<b>每个类别单独算</b>，再对类别取平均。切换两个模型看分解。',
        bodyS: '总分等于"认得全不全"乘"描得准不准"。哪一项差，总分都上不去。',
        ex: { q: '两对配上，IoU 0.8 和 0.6；漏掉 1 个，没有多报。PQ？', s: ['分子 1.4', '分母 \\(2+0.5=2.5\\)'], a: '0.56' },
        one: 'PQ = SQ × RQ，逐类算再平均。', next: '两条支路再合并太绕，能不能一套输出直接解决？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '模型', opts: [[0, '甲'], [1, '乙']], val: 0 }],
        draw(g, s) {
          if (s.locked) { g.text(8, 6, '甲：4 个预测区域对 4 个真值区域，只配上 2 对\n乙：4 对全部配上', { bold: 1, fs: 16 }); return; }
          const [ious, fp, fn] = s.m ? [[.6, .6, .6, .6], 0, 0] : [[.9, .9], 2, 2], tp = ious.length, sq = ious.reduce((a, b) => a + b, 0) / tp, rq = tp / (tp + fp / 2 + fn / 2); s.v = [sq, rq, pq(ious, fp, fn)];
          s.v.forEach((v, k) => { const x = 3 + k * 5; g.rect(x - 1.3, 2, 2.6, v * 7.5, { fill: ['blue', 'green', 'gold'][k], fa: .6, c: ['blue', 'green', 'gold'][k], r: 3 }); g.text(x, 2 + v * 7.5, fmt(v, 2), { bold: 1, dy: -12, fs: 17 }); g.text(x, 1.2, ['SQ', 'RQ', 'PQ'][k], { bold: 1 }); });
        },
        info: s => s.locked || !s.v ? '' : `${fmt(s.v[0], 2)} × ${fmt(s.v[1], 2)} = <b>${fmt(s.v[2], 2)}</b>`
      },
      {
        sec: 'D 统一', title: '一套掩码，两种用法',
        why: ['两条支路加一堆合并规则，既绕又容易出错。', '第 5 章的查询可以各报一张掩码和一个类别。', '日常：一张清单同时回答"有什么"和"有几个"｜工业现场：一套传感结果给两个下游系统用'],
        q: '能不能不分 things 和 stuff 两条路？',
        body: '<b>掩码分类</b>（mask classification，代表是 MaskFormer）：网络输出 \\(N\\) 组（掩码 \\(m_i\\)，类别概率 \\(p_i(c)\\)）。要语义结果时，每个像素取 \\[\\arg\\max_c\\sum_i p_i(c)\\,m_i[h,w]\\]要全景结果时，每组先定类别 \\(c_i\\)，再让像素归给 \\(p_i(c_i)\\,m_i[h,w]\\) 最大的那一组。拖两张掩码在某个像素上的值。',
        bodyS: '派出一队剪影师傅，每人交一张剪影加一句"这大概是什么"。按种类把剪影叠加，就是语义图；每个像素认领给最有把握的那张，就是全景图。',
        ex: { q: '某像素：掩码一值 0.9，类别概率杯 0.9；掩码二值 0.3，杯 0.2、桌 0.8。语义结果？', s: ['杯 \\(0.9\\times0.9+0.2\\times0.3=0.87\\)', '桌 \\(0.1\\times0.9+0.8\\times0.3=0.33\\)'], a: '杯子' },
        note: '论文里训练时用第 5 章的一对一匹配，还允许一个"没有物体"类别；这里省略。',
        one: '预测（掩码, 类别）对，语义和全景都能读出来。', next: '到这里单张图的事做完了。桌上的手一动，下一张图里哪只是原来那只？',
        scene: '2d', view: F,
        knobs: [{ k: 'a', label: '掩码一在该像素', min: 0, max: 1, step: .05, val: .6, fmt: v => fmt(v, 2) }, { k: 'b', label: '掩码二在该像素', min: 0, max: 1, step: .05, val: .7, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const sc = ['杯', '桌'].map(c => PROB[0][c] * s.a + PROB[1][c] * s.b); s.sc = sc;
          g.box(4, 10, 6.4, 1.8, '组一：杯 0.9，桌 0.1', { fill: 'red', fa: .25, c: 'red' }); g.box(12, 10, 6.4, 1.8, '组二：杯 0.2，桌 0.8', { fill: 'green', fa: .25, c: 'green' });
          sc.forEach((v, k) => { const x = 5 + k * 6; g.rect(x - 1.4, 1.8, 2.8, v * 5, { fill: k ? 'green' : 'red', fa: .65, c: k ? 'green' : 'red', r: 3 }); g.text(x, 1.8 + v * 5, fmt(v, 2), { bold: 1, dy: -12, fs: 16 }); g.text(x, 1, ['杯子得分', '桌面得分'][k], { bold: 1 }); });
        },
        info: s => s.sc ? `语义结果：<b>${s.sc[0] > s.sc[1] ? '杯子' : s.sc[0] < s.sc[1] ? '桌面' : '打平'}</b>；全景结果归<b>${.9 * s.a > .8 * s.b ? '组一' : .9 * s.a < .8 * s.b ? '组二' : '打平'}</b>` : ''
      }
    ],
    quiz: [
      { q: '下面哪一组里，全景分割只给第二项单独编号？', o: ['两只挨着的杯子', '杯子和另一只手', '墙面和一只杯子', '两个不同的纸盒'], a: 2, e: '墙是数不清的区域，不编号；杯子是可数物体。' },
      { q: '两张实例掩码重叠，常见的处理是？', o: ['重叠处记两个编号', '按分数高的先占用', '重叠处全改成桌面', '两张掩码一起丢掉'], a: 1, e: '全景结果里每个像素只能有一个归属。' },
      { q: '为什么 IoU 大于 0.5 的配对一定是一对一？', o: ['预测区域之间互不重叠', '类别总数不超过两个', '分数已经从高到低排好', '每张图只有一个物体'], a: 0, e: '两块不重叠的区域不可能都盖住同一区域的一半以上。' },
      { q: 'RQ 的分母里，多报和漏掉各按多少计？', o: ['各按两个计', '只计多报的', '各按一个计', '各按半个计'], a: 3, e: '分母是配对数加上一半的多报和一半的漏掉。' },
      { q: '配上的几对 IoU 都提高了，个数没变。哪一项不变？', o: ['SQ', 'PQ', 'IoU 之和', 'RQ'], a: 3, e: 'RQ 只数个数。' },
      { q: 'PQ 对多个类别怎么汇总？', o: ['全图像素放在一起算', '逐类算出后取平均值', '只算数量最多的那类', '逐类算出后全部相加'], a: 1, e: '小类别和大类别权重一样。' }
    ],
    drills: [
      { q: '某类配上 3 对，IoU 为 0.9、0.8、0.7；多报 2 个，漏掉 1 个。求 SQ、RQ、PQ。', en: 'For one class there are 3 matched pairs with IoU 0.9, 0.8 and 0.7, plus 2 false positives and 1 false negative. Compute SQ, RQ and PQ.', s: ['\\(\\mathrm{SQ}=2.4/3=0.8\\)', '\\(\\mathrm{RQ}=3/(3+1+0.5)=2/3\\)', '\\(\\mathrm{PQ}=2.4/4.5\\)'], a: '0.8；约 0.667；约 0.533' },
      { q: '掩码甲 300 像素、分数 0.7；乙 200 像素、分数 0.95；重叠 50。按分数合并后甲剩多少像素？', en: 'Mask A has 300 pixels and score 0.7, mask B has 200 pixels and score 0.95, and they overlap in 50 pixels. After merging by score, how many pixels does A keep?', s: ['乙分数高，先占', '\\(300-50\\)'], a: '250' },
      { q: '两类的 PQ 分别是 0.6 和 0.3，第一类像素数是第二类的 10 倍。整体 PQ？', en: 'Two classes have PQ 0.6 and 0.3; the first covers ten times as many pixels as the second. What is the overall PQ?', s: ['按类别平均，与像素数无关', '\\((0.6+0.3)/2\\)'], a: '0.45' },
      { q: '真值区域 200 像素。预测甲 150 像素全在其中，预测乙 40 像素全在另一部分。哪个能配对？', en: 'A ground-truth segment has 200 pixels. Prediction A covers 150 of them and prediction B covers a different 40, neither spilling outside. Which one is matched?', s: ['甲 IoU \\(150/200=0.75\\)', '乙 IoU \\(40/200=0.2\\)'], a: '只有甲' }
    ],
    summary: [
      { t: '全景分割', d: '每像素类别 + 编号', f: '(c,k)' },
      { t: '合并', d: '分数高先占，实例盖语义', f: '\\text{id}=1000c+k' },
      { t: '配对', d: '过半即唯一', f: '\\mathrm{IoU}>0.5' },
      { t: '全景质量', d: '分割乘识别', f: '\\mathrm{PQ}=\\mathrm{SQ}\\times\\mathrm{RQ}' },
      { t: '掩码分类', d: '一套输出两用', f: '\\arg\\max_c\\sum_ip_i(c)m_i' }
    ],
    read: [
      { b: 'panoptic', s: '按 panoptic quality、segment matching 查', t: '任务定义和评分' },
      { b: 'maskformer', s: '按 mask classification 查', t: '一套输出处理语义和全景' }
    ]
  });
})();
