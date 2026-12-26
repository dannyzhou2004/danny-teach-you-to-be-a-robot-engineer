/* IN2346 第 11 章：分割、检测、看懂网络 */
(function () {
  const { fmt, clamp, range, rng, sigmoid } = LA, L = LIB_in2346;
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };

  /* 16×16 的小图：有把手的是杯子，没有的是方盒；sticker 是右下角的亮色贴纸 */
  const img = (cup, seed, sticker) => {
    const r = rng(seed), x0 = 3 + Math.floor(r() * 3), y0 = 3 + Math.floor(r() * 3);
    const M = range(16, () => range(16, () => .15 + r.n(0, .08)));
    for (let y = 0; y < 7; y++) for (let x = 0; x < 5; x++) M[y0 + y][x0 + x] = .75 + r.n(0, .08);
    if (cup) [[5, 1], [6, 1], [6, 2], [6, 3], [6, 4], [5, 4]].forEach(([x, y]) => { M[y0 + y][x0 + x] = .75 + r.n(0, .08); });
    if (sticker) for (let y = 12; y < 15; y++) for (let x = 12; x < 15; x++) M[y][x] = .95;
    return M.flat();
  };
  const set = (n, s0, mode) => range(n, i => { const c = i % 2; return [img(c, s0 + i, mode === 'stick' ? c === 1 : mode === 'swap' ? c === 0 : false), c]; });
  const train = mode => {
    const D = set(60, 103, mode), r = rng(3), H = 6;
    const m = { w: range(H, () => range(256, () => r.n(0, .1))), bw: range(H, () => 0), v: range(H, () => r.n(0, .3)), b: 0 };
    const fw = x => { const h = m.w.map((w, k) => { let z = m.bw[k]; for (let i = 0; i < 256; i++) z += w[i] * (x[i] - .3); return Math.tanh(z); }); return [h, sigmoid(m.v.reduce((s, v, i) => s + v * h[i], m.b))]; };
    for (let t = 0; t < 200; t++) {
      const gw = m.w.map(() => new Array(256).fill(0)), gbw = range(H, () => 0), gv = range(H, () => 0); let gb = 0;
      D.forEach(([x, y]) => { const [h, q] = fw(x), d = (q - y) / D.length; gb += d; h.forEach((hi, k) => { gv[k] += d * hi; const dh = d * m.v[k] * (1 - hi * hi); gbw[k] += dh; for (let i = 0; i < 256; i++) gw[k][i] += dh * (x[i] - .3); }); });
      m.b -= .1 * gb; m.v = m.v.map((v, k) => v - .1 * gv[k]); m.bw = m.bw.map((v, k) => v - .1 * gbw[k]); m.w = m.w.map((w, k) => w.map((u, i) => u - .1 * gw[k][i]));
    }
    const acc = T => T.filter(([x, y]) => (fw(x)[1] > .5) === !!y).length / T.length, memo = {};
    const sal = x => { const [h] = fw(x); return range(256, i => Math.abs(m.w.reduce((s, w, k) => s + m.v[k] * (1 - h[k] * h[k]) * w[i], 0))); };
    const sm = {};
    return { sal: (x, key) => sm[key] || (sm[key] = sal(x)), acc: kind => memo[kind] == null ? (memo[kind] = acc(set(200, 5000, kind))) : memo[kind] };
  };
  const NETS = {}; const trained = mode => NETS[mode] || (NETS[mode] = train(mode));
  const rows = v => range(16, j => v.slice(j * 16, j * 16 + 16));
  const heatmap = (g, v, x, y, c) => { const mx = Math.max(...v); rows(v).forEach((r, j) => r.forEach((u, i) => g.rect(x + i * c, y - (j + 1) * c, c * 1.03, c * 1.03, { fill: g.mix('bg', 'gold', u / mx), c: null, r: 0, fa: 1 }))); };
  const gray = (g, v, x, y, c) => L.pix(g, rows(v).map(r => r.map(u => Math.round(clamp(u, 0, 1) * 255))), x, y, c, {});

  /* IoU 与非极大值抑制；框是 [x0,y0,x1,y1] */
  const iou = (a, b) => { const w = Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])), h = Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), I = w * h; return I / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - I); };
  const BOXES = [['A', [1, 3, 5, 8], .9], ['B', [1.5, 3, 5.5, 8], .8], ['C', [2.5, 2, 6.5, 7], .6], ['D', [8, 2, 12, 6], .7], ['E', [8.5, 2.5, 12.5, 6.5], .5]];
  const nms = th => { let left = [...BOXES].sort((a, b) => b[2] - a[2]); const log = []; while (left.length) { const top = left.shift(); const drop = left.filter(b => iou(top[1], b[1]) > th); left = left.filter(b => !drop.includes(b)); log.push({ keep: top[0], drop: drop.map(b => b[0]) }); } return log; };

  /* 反过来改图片，让滤波器响应变大 */
  const DK = { v: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], h: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]], d: [[0, 1, 1], [-1, 0, 1], [-1, -1, 0]] };
  const resp = (M, K) => range(14, j => range(14, i => { let s = 0; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) s += K[y][x] * M[j + y][i + x]; return s; }));
  const dreamInit = () => { const r = rng(6); return { M: range(16, () => range(16, () => .5 + r.n(0, .08))), t: 0 }; };
  const dreamStep = (S, K) => { const o = resp(S.M, K), gr = range(16, () => range(16, () => 0)); o.forEach((row, j) => row.forEach((v, i) => { for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) gr[j + y][i + x] += v * K[y][x]; })); const mx = Math.max(1e-9, ...gr.flat().map(Math.abs)); S.M = S.M.map((row, j) => row.map((v, i) => clamp(v + .03 * gr[j][i] / mx, 0, 1))); S.t++; };
  const act = (M, K) => resp(M, K).flat().reduce((s, v) => s + Math.abs(v), 0) / 196;

  RCI.chapter(11, {
    title: '分割、检测、看懂网络', en: 'Segmentation, Detection, Visualization',
    intro: {
      need: '第 9、10 章的卷积网络和迁移学习。学完本章，机器人不只说"这里有杯子"，还能圈出它、描出轮廓，你也能检查它到底在看什么。',
      goals: ['说出分类、检测、分割的输出差在哪', '算 IoU 并做一遍非极大值抑制', '解释上采样和 U-Net 的跳连', '用显著图发现网络看错了地方']
    },
    steps: [
      {
        sec: 'A 分割', title: '每个像素都分类',
        why: ['机器人抓杯子要知道轮廓，不只是"有杯子"。', '分割把分类做到每一个像素上。', '日常：给照片抠图，要沿着边缘描｜工业现场：喷涂和打磨要知道工件覆盖哪些区域'],
        q: '怎样让网络给每个像素都打一个类别？',
        body: '<b>语义分割</b>的输出是和图一样大的"类别图"。分类网络末尾的全连接层把位置信息丢掉了；<b>全卷积网络</b>（FCN）把它换成 1×1 卷积，输出仍是一张缩小的图，每个位置有各类的分数，再放大回原尺寸。切换三种任务看输出长什么样。',
        bodyS: '分类是说"照片里有杯子"；检测是用方框圈出杯子；分割是拿彩笔把杯子的每一小格都涂上色。',
        one: '分割对每个像素分类，网络里只留卷积。', next: '缩小过的图，怎样放大回去？',
        ex: { q: '输入 256×256，分 3 类，输出类别分数张量多大？', s: ['每个像素 3 个分数'], a: '256×256×3' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'task', label: '任务', opts: [['cls', '分类'], ['det', '检测'], ['seg', '分割']], val: 'cls' }],
        draw(g, s) {
          const M = L.image(), c = .42, x = 1, y = 8.4;
          L.pix(g, M, x, y, c, {});
          g.arrow(8.2, 5, 9.6, 5, { c: 'line', w: 3 });
          if (s.task === 'cls') g.text(12, 5, '一个标签：\n杯子 0.97', { bold: 1, fs: 18 });
          if (s.task === 'det') { let a = 16, b = 16, d = 0, e = 0; M.forEach((r, j) => r.forEach((v, i) => { if (v > 150) { a = Math.min(a, i); b = Math.min(b, j); d = Math.max(d, i + 1); e = Math.max(e, j + 1); } })); g.rect(x + a * c, y - e * c, (d - a) * c, (e - b) * c, { c: 'gold', w: 4, r: 2 }); g.text(12, 5, '框 + 类别 + 分数', { bold: 1, fs: 17 }); }
          if (s.task === 'seg') { M.forEach((r, j) => r.forEach((v, i) => { g.rect(10.3 + i * .25, 7 - (j + 1) * .25, .26, .26, { fill: v > 150 ? 'green' : 'panel', c: null, r: 0 }); })); g.text(12.3, 2.2, '每个像素一个类别', { bold: 1 }); }
        },
        info: s => ({ cls: '输出：类别数个数', det: '输出：若干个（框，类别，分数）', seg: '输出：和输入同样大小的类别图' })[s.task]
      },
      {
        sec: 'A 分割', title: '把图放大回去',
        why: ['池化和步幅让图变小了。', '分割要求输出和输入一样大。', '日常：缩略图放大需要补中间的点｜工业现场：低分辨率结果要对齐回原图坐标'],
        q: '上采样有哪些办法？',
        body: '<b>最近邻</b>：每个数复制成一块。<b>双线性</b>：按距离做加权平均，过渡平滑。<b>转置卷积</b>：每个输入数乘上一个滤波器"盖章"到输出上，步幅决定章之间隔多远，重叠处相加；滤波器可以学。一维例子：输入 \\((1,2)\\)、滤波器 \\((1,1,1)\\)、步幅 2，输出 \\((1,1,3,2,2)\\)。',
        bodyS: '小图放大：可以照抄邻居，可以在两点之间抹匀，也可以让网络自己学一套"怎么补"。',
        one: '上采样：复制、插值，或可学习的转置卷积。', next: '放大后边缘很糊，细节从哪找回来？',
        ex: { q: '输入 \\((3,1)\\)、滤波器 \\((1,2)\\)、步幅 2，转置卷积输出？', s: ['\\(3\\times(1,2)\\) 放在位置 1–2', '\\(1\\times(1,2)\\) 放在位置 3–4'], a: '\\((3,6,1,2)\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'how', label: '方法', opts: [['near', '最近邻'], ['bi', '双线性']], val: 'near' }],
        draw(g, s) {
          const A = [[1, 3], [5, 7]], c = 1.2;
          A.forEach((r, j) => r.forEach((v, i) => { g.rect(1.2 + i * 1.6, 6.6 - j * 1.6 - 1.5, 1.5, 1.5, { fill: 'blue', fa: v / 8, c: 'blue', r: 4 }); g.text(1.95 + i * 1.6, 5.85 - j * 1.6, String(v), { bold: 1, fs: 18, bg: false }); }));
          g.arrow(5, 5, 6.6, 5, { c: 'line', w: 3 });
          range(4, j => range(4, i => { const u = clamp((i + .5) / 2 - .5, 0, 1), w = clamp((j + .5) / 2 - .5, 0, 1); const v = s.how === 'near' ? A[j >> 1][i >> 1] : (A[0][0] * (1 - u) + A[0][1] * u) * (1 - w) + (A[1][0] * (1 - u) + A[1][1] * u) * w; g.rect(7.4 + i * c, 7.4 - (j + 1) * c, c * .96, c * .96, { fill: 'blue', fa: v / 8, c: 'line', r: 3 }); g.text(7.4 + (i + .48) * c, 7.4 - (j + .52) * c, fmt(v, 1), { bold: 1, fs: 14, bg: false }); }));
          g.text(2.8, 8.4, '2×2', { bold: 1 }); g.text(9.8, 8.4, '放大成 4×4', { bold: 1 });
        },
        info: s => s.how === 'near' ? '复制：块状，边界生硬' : '插值：过渡平滑，细节并没有变多'
      },
      {
        sec: 'A 分割', title: 'U 形网络和跳连',
        why: ['缩小时丢掉的精细位置，单靠放大找不回来。', '把前面同尺寸的特征直接接过来。', '日常：放大草图时对照原稿描边｜工业现场：粗定位之后用原始信号做精定位'],
        q: 'U-Net 的跳连起什么作用？',
        body: '<b>U-Net</b>：左半边逐步缩小，弄清"是什么"；右半边逐步放大，回答"在哪里"。同一高度之间有<b>跳连</b>，把左边保留细节的特征图按通道拼到右边。它最早用于生物医学图像分割，训练样本很少时也好用。切换跳连看信息从哪条路走。',
        bodyS: '下楼时把细节记在小纸条上，上楼到同一层时把纸条拿出来对着描，边缘就不会糊。',
        one: '跳连把浅层的位置细节交给解码部分。', next: '分割结果好不好，用什么数衡量？',
        ex: { q: '解码端 64 通道的特征图和编码端 64 通道的拼接后，有几个通道？', s: ['按通道拼接，数目相加'], a: '128' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'skip', label: '跳连', opts: [[1, '有'], [0, '无']], val: 1 }],
        draw(g, s) {
          const Y = [8, 5.4, 2.8], W = [2.2, 1.6, 1.1];
          const box = (x, k, c, t) => { g.rect(x - W[k] / 2, Y[k] - .8, W[k], 1.6, { fill: c, fa: .4, c, r: 6 }); g.text(x, Y[k], t, { bold: 1, bg: false, fs: 13 }); };
          box(2, 0, 'blue', '大图'); box(4.4, 1, 'blue', '中图'); box(7.3, 2, 'purple', '小图'); box(10.2, 1, 'green', '中图'); box(12.6, 0, 'green', '大图');
          g.arrow(2.6, 7.1, 3.8, 6, { c: 'line', w: 2.5 }); g.arrow(5, 4.5, 6.6, 3.4, { c: 'line', w: 2.5 }); g.arrow(8, 3.4, 9.6, 4.5, { c: 'line', w: 2.5 }); g.arrow(10.8, 6, 12, 7.1, { c: 'line', w: 2.5 });
          if (s.skip) { g.arrow(3.2, 8, 11.4, 8, { c: 'gold', w: 3 }); g.arrow(5.3, 5.4, 9.3, 5.4, { c: 'gold', w: 3 }); g.text(7.3, 9.3, '跳连：同尺寸的特征拼过去', { c: 'gold', bold: 1 }); }
          g.text(3, 1.2, '缩小：是什么', { c: 'mut' }); g.text(11.6, 1.2, '放大：在哪里', { c: 'mut' });
        },
        info: s => s.skip ? '细节走横向的近路' : '细节只能挤过最小的那张图'
      },
      {
        sec: 'A 分割', title: '背景太多时',
        g: { q: '图里杯子只占 5% 的像素。一个模型把所有像素都判成背景，它的像素正确率是多少？', o: ['95%', '5%', '50%'], a: 0, why: '背景占 95%，全判背景就对了 95%，可杯子一个像素都没找到。' },
        why: ['目标常常只占图的一小部分。', '需要只看目标区域重合得好不好的指标。', '日常：说"明天不下雨"在沙漠里几乎总对｜工业现场：缺陷很少时，全判合格也有很高正确率'],
        q: '分割该用什么指标？',
        body: '<b>IoU</b>（交并比）：预测区域和真实区域的重叠面积除以它们合起来的面积\\[\\mathrm{IoU}=\\frac{|A\\cap B|}{|A\\cup B|}\\]范围 0 到 1。全判背景时，杯子这一类 IoU 是 0，一眼就露馅。多类任务常报各类 IoU 的平均。拖动模型找到杯子的比例看两个指标。',
        bodyS: '只问"猜对了百分之几"会被背景灌水；问"你涂的和该涂的重合多少"才看得出本事。',
        one: '目标很小时看 IoU，不看像素正确率。', next: '框的重合也用 IoU，动手算算。',
        ex: { q: '预测和真实区域各 100 像素，重叠 60。IoU？', s: ['并集 \\(100+100-60=140\\)'], a: '\\(60/140\\approx0.43\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'f', label: '找到杯子的比例', min: 0, max: 1, step: .2, val: 0 }],
        draw(g, s) {
          const n = 100, cup = i => [44, 45, 54, 55, 46].includes(i);
          let found = Math.round(s.f * 5), used = 0;
          range(n, k => { const i = k % 10, j = Math.floor(k / 10), isCup = cup(k); let pred = false; if (isCup && used < found) { pred = true; used++; } g.rect(1.2 + i * .66, 8.4 - (j + 1) * .66, .62, .62, { fill: isCup ? (pred ? 'green' : 'red') : 'panel', c: null, r: 1 }); });
          g.text(4.5, 9.2, '绿：找到　红：漏掉', { c: 'mut' });
          if (s.locked) { g.text(11, 5.4, '像素正确率：？', { bold: 1, fs: 20 }); return; }
          g.text(11, 6.6, `像素正确率\n${95 + found}%`, { bold: 1, fs: 20 }); g.text(11, 3.6, `杯子的 IoU\n${fmt(found / 5, 2)}`, { bold: 1, fs: 20, c: 'gold' });
        },
        info: s => s.locked ? '' : `100 个像素里杯子 5 个，找到 ${Math.round(s.f * 5)} 个`
      },
      {
        sec: 'B 检测', title: '两个框重合多少',
        g: { q: '两个同样大的正方形框，错开半个边长（重叠面积是单个框的一半）。IoU 是多少？', o: ['1/3', '1/2', '2/3'], a: 0, why: '重叠算 1 份，每个框 2 份，并集是 2 + 2 − 1 = 3 份。' },
        why: ['检测结果算不算对，就看框和真框的 IoU。', '考试常直接给坐标让你算。', '日常：两张贴纸叠了多少｜工业现场：定位框和工件实际位置要吻合到一定程度'],
        q: '两个矩形框的 IoU 怎么算？',
        body: '框用左下角和右上角坐标 \\((x_0,y_0,x_1,y_1)\\) 表示。交集宽度是 \\(\\max(0,\\ \\min x_1-\\max x_0)\\)，高度同理；并集 = 两框面积之和 − 交集。例：\\(A=(0,0,4,4)\\)、\\(B=(2,0,6,4)\\)：交 8，并 \\(16+16-8=24\\)。拖动 B 框。评测时常约定 IoU 超过 0.5 算找对。',
        bodyS: '先算两个框叠住的那一小块，再算两个框一共盖住多大地方（叠住的别算两遍），两者一除。',
        one: 'IoU = 交集面积 / 并集面积。', next: '网络怎样提出这些框？',
        ex: { q: '\\(A=(0,0,3,3)\\)、\\(B=(1,1,4,4)\\)。IoU？', s: ['交 \\(2\\times2=4\\)', '并 \\(9+9-4=14\\)'], a: '\\(4/14\\approx0.29\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'dx', label: 'B 往右', min: 0, max: 6, step: 1, val: 2 }, { k: 'dy', label: 'B 往上', min: 0, max: 4, step: 1, val: 0 }],
        draw(g, s) {
          const dx = s.locked ? 2 : s.dx, dy = s.locked ? 0 : s.dy;
          const A = [0, 0, 4, 4], B = [dx, dy, dx + 4, dy + 4], X = v => 2 + v * .95, Y = v => 1.6 + v * .95;
          const w = Math.max(0, Math.min(4, B[2]) - Math.max(0, B[0])), h = Math.max(0, Math.min(4, B[3]) - Math.max(0, B[1]));
          if (w && h) g.rect(X(B[0]), Y(B[1]), w * .95, h * .95, { fill: 'gold', fa: .55, c: null, r: 0 });
          g.rect(X(0), Y(0), 3.8, 3.8, { c: 'blue', w: 3, r: 2 }); g.rect(X(B[0]), Y(B[1]), 3.8, 3.8, { c: 'orange', w: 3, r: 2 });
          g.text(X(.5), Y(3.5), 'A', { bold: 1, c: 'blue' }); g.text(X(B[2] - .5), Y(B[3] - .5), 'B', { bold: 1, c: 'orange' });
          g.text(7.3, 9.6, s.locked ? 'IoU：？' : `交 ${w * h}，并 ${32 - w * h}，IoU = ${fmt(iou(A, B), 3)}`, { bold: 1, fs: 19 });
        },
        info: s => s.locked ? '' : `A = (0,0,4,4)，B = (${s.dx},${s.dy},${s.dx + 4},${s.dy + 4})`
      },
      {
        sec: 'B 检测', title: '一步到位还是两步',
        why: ['图里可能有多个物体，数目事先不知道。', '机器人常要在速度和精度之间取舍。', '日常：先圈出可疑处再细看，或者扫一眼直接认｜工业现场：高速产线要快，精密检验要准'],
        q: '两阶段和单阶段检测器差在哪？',
        body: '<b>两阶段</b>（如 R-CNN 系列）：先提出一批"可能有东西"的候选区域，再对每个区域分类并修正框。<b>单阶段</b>（如 YOLO、SSD）：在特征图的每个位置直接同时输出类别分数和框。传统上单阶段更快、两阶段更准，近年两者差距在缩小。切换看流程。',
        bodyS: '两阶段：先派人圈出可疑地点，专家再逐个鉴定。单阶段：一个人看一遍，当场报出"这里是什么、多大"。',
        one: '两阶段先提候选再分类；单阶段直接预测。', next: '同一个杯子常被框出好几次，怎么去重？',
        ex: { q: '特征图 13×13，每个位置预测 3 个框。一共多少个候选框？', s: ['\\(13\\times13\\times3\\)'], a: '507' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'kind', label: '检测器', opts: [[2, '两阶段'], [1, '单阶段']], val: 2 }],
        draw(g, s) {
          const box = (x, t, c, w) => { g.rect(x - w / 2, 5, w, 2, { fill: c, fa: .35, c, r: 8 }); g.text(x, 6, t, { bold: 1, bg: false, fs: 14 }); };
          if (s.kind === 2) { box(1.7, '图像', 'blue', 2); box(5.2, '候选区域', 'gold', 3); box(9.1, '逐个分类\n修正框', 'purple', 3); box(12.7, '结果', 'green', 2); [[2.8, 3.6], [6.8, 7.5], [10.7, 11.6]].forEach(([a, b]) => g.arrow(a, 6, b, 6, { c: 'line', w: 2.5 })); }
          else { box(2.2, '图像', 'blue', 2.4); box(7.3, '每个位置直接\n出类别和框', 'purple', 4.4); box(12.4, '结果', 'green', 2.4); [[3.5, 5], [9.6, 11.1]].forEach(([a, b]) => g.arrow(a, 6, b, 6, { c: 'line', w: 2.5 })); }
        },
        info: s => s.kind === 2 ? '两次处理：先找哪里，再判是什么' : '一次前向就出结果'
      },
      {
        sec: 'B 检测', title: '去掉重复的框',
        g: { q: '非极大值抑制里，把判定"重复"的 IoU 阈值从 0.5 提高到 0.9，保留下来的框会怎样？', o: ['变多', '变少', '一个不变'], a: 0, why: '只有重合超过 0.9 才算重复被删，删得少了，留下的就多。' },
        why: ['检测器对同一物体常给出好几个相近的框。', '这是考试里常见的手动执行题。', '日常：多人报同一件事，只记最可信的那条｜工业现场：相邻传感器报同一缺陷要合并'],
        q: '非极大值抑制（NMS）怎么做？',
        body: '<b>NMS</b>：按分数从高到低，取出最高的框保留；删掉和它 IoU 超过阈值的其余框；在剩下的里重复，直到没有框。一般每个类别分开做。拖"第几轮"逐轮看：实线是保留的，虚线红框是被删的。切换阈值。',
        bodyS: '先认最有把握的那个框，和它大面积重叠的都当成"说的是同一个东西"划掉，再看剩下的。',
        one: 'NMS：留最高分，删高重叠，重复。', next: '网络给出了结果，它是凭什么判断的？',
        ex: { q: '框分数 0.9、0.8、0.7，前两个 IoU 0.6，第三个与它们都不重叠，阈值 0.5。保留哪些？', s: ['留 0.9，删 0.8', '留 0.7'], a: '0.9 和 0.7' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'th', label: 'IoU 阈值', opts: [[.3, '0.3'], [.5, '0.5'], [.9, '0.9']], val: .5 }, { k: 'r', label: '第几轮', min: 0, max: 5, step: 1, val: 0 }],
        draw(g, s) {
          const log = nms(s.th), upto = log.slice(0, s.r), kept = upto.map(u => u.keep), dropped = upto.flatMap(u => u.drop);
          BOXES.forEach(([n, b, sc]) => { const k = kept.includes(n), d = dropped.includes(n); g.rect(b[0], b[1], b[2] - b[0], b[3] - b[1], { c: k ? 'green' : d ? 'red' : 'mut', w: k ? 4 : 2, dash: k ? null : [5, 4], r: 3 }); });
          const lab = { A: [1, 8.5], B: [4.6, 8.5], C: [6.9, 2.4], D: [8.2, 6.6], E: [12.3, 7] };
          BOXES.forEach(([n, , sc]) => g.text(lab[n][0], lab[n][1], `${n} ${sc}`, { fs: 13, bold: 1 }));
          g.text(7.3, .6, s.locked ? '阈值变大，删得多还是少？' : s.r ? `已保留：${kept.join('、')}` : '从分数最高的框开始', { bold: 1 });
        },
        info: s => { if (s.locked) return ''; const log = nms(s.th); if (!s.r) return `5 个候选框，阈值 ${s.th}`; const u = log[Math.min(s.r, log.length) - 1]; return s.r > log.length ? `结束：最终保留 <b>${log.map(x => x.keep).join('、')}</b>` : `第 ${s.r} 轮：保留 ${u.keep}，删除 ${u.drop.join('、') || '无'}`; }
      },
      {
        sec: 'C 看懂', title: '它在看哪里',
        why: ['正确率高不代表理由对。', '梯度能告诉我们哪些像素在影响结论。', '日常：让学生指出"你是看哪里认出来的"｜工业现场：验收时要能解释判废依据'],
        q: '显著图（saliency map）是什么？',
        body: '把类别分数对<b>输入像素</b>求梯度：梯度绝对值大的像素，稍微改一改就会明显影响分数。画出来就是<b>显著图</b>。这里现场训练一个小网络区分"带把手的杯子"和"没把手的方盒"（全连接，不是卷积）。切换看两类图：最亮的几格都在杯身右侧把手该在的位置，方盒图也一样（那里暗不暗正是判断依据），别处还有零散的亮点。',
        bodyS: '挨个问每个小格子："你要是变亮一点，结论会不会变？"反应大的格子，就是网络盯着看的地方。',
        one: '输出对像素的梯度显示网络依赖哪里。', next: '能不能反过来：固定网络，改图片？',
        note: '单纯的梯度显著图噪声较大，实际常用改进的方法。',
        ex: { q: '某像素的梯度为 0，说明什么？', s: ['分数对这个像素的微小变化不敏感'], a: '此处的小改动几乎不影响该类分数' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'c', label: '输入', opts: [[1, '杯子'], [0, '方盒']], val: 1 }],
        draw(g, s) {
          const x = img(s.c, 999, false);
          gray(g, x, .8, 8.4, .36); heatmap(g, trained('none').sal(x, 'a' + s.c), 8, 8.4, .36);
          g.text(3.7, 9.4, '输入', { bold: 1 }); g.text(10.9, 9.4, '显著图（越亮越重要）', { bold: 1 });
        },
        info: s => `两类的决定线索都是把手位置；200 张新图正确率 <b>${Math.round(trained('none').acc('none') * 100)}%</b>`
      },
      {
        sec: 'C 看懂', title: '让图片迎合网络',
        why: ['梯度除了改权重，也可以拿来改输入。', '这能看出某个单元喜欢什么样的图案。', '日常：盯着云看，越看越像某个形状｜工业现场：生成能触发告警的测试样本检查检测器'],
        q: 'DeepDream 是怎么生成那些奇怪图案的？',
        body: '固定网络，把<b>图片</b>当作要优化的变量，沿梯度方向反复修改，让某一层或某个单元的响应越来越大，这叫梯度上升。<b>DeepDream</b> 对深层网络这样做，原图里隐约像什么，就被放大成什么。这里从灰色噪声出发，只用一个 3×3 滤波器演示：长出它偏爱的条纹。切换滤波器。',
        bodyS: '不让学生改答案，让题目往学生的偏好上改：他越喜欢什么，题目就越长成什么样。',
        one: '固定权重改输入，让某个响应变大。', next: '这种检查能发现真正的问题吗？',
        ex: { q: '梯度上升更新输入的式子？', s: ['目标 \\(a(x)\\) 要增大', '沿梯度正方向'], a: '\\(x\\leftarrow x+\\eta\\,\\partial a/\\partial x\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'f', label: '滤波器', opts: [['v', '竖边'], ['h', '横边'], ['d', '斜边']], val: 'v' }],
        init(s) { s.runs = {}; },
        draw(g, s) {
          const R = s.runs[s.f] || (s.runs[s.f] = dreamInit());
          if (R.t < 60) dreamStep(R, DK[s.f]);
          gray(g, R.M.flat(), 3.9, 8.6, .42);
          g.text(7.3, 9.6, '被不断修改的输入图', { bold: 1 }); g.text(12.6, 5, '滤波器', { bold: 1 });
          DK[s.f].forEach((r, j) => r.forEach((v, i) => { g.rect(11.6 + i * .7, 4.4 - (j + 1) * .7, .66, .66, { fill: 'panel', c: 'line', r: 2 }); g.text(11.93 + i * .7, 4.06 - j * .7, String(v).replace('-', '−'), { fs: 12, bg: false }); }));
        },
        info: s => { const R = s.runs && s.runs[s.f]; return R ? `第 ${R.t} 步，平均响应强度 <b>${fmt(act(R.M, DK[s.f]), 2)}</b>` : ''; }
      },
      {
        sec: 'C 看懂', title: '抄了近路的网络',
        g: { q: '训练照片里每个杯子旁边都贴着一张亮色贴纸，方盒旁都没有。换成没有贴纸的新照片，会怎样？', o: ['正确率掉到和瞎猜差不多', '正确率基本不受影响', '所有杯子都认得更准'], a: 0, why: '贴纸是最容易学的线索，网络只学了它，没有贴纸就没了依据。' },
        why: ['数据里的巧合会被当成规律。', '机器人换个环境就出错，往往是这个原因。', '日常：以为穿白大褂的都是医生｜工业现场：合格品都在同一传送带上拍，模型学到的是传送带'],
        q: '网络学到的可能是什么？',
        body: '训练集里类别和某个无关特征总是一起出现时，网络会走<b>捷径</b>，只认那个特征。训练和同分布的测试正确率都很高，换个场景就崩。这里两个小网络结构相同，只是训练图不同。切换训练数据，再看显著图和三种新测试图上的正确率。',
        bodyS: '考题里"答案长的都对"，学生就只会挑长的。换一套卷子，立刻不会了。',
        one: '数据里的捷径会被学走，要靠多样的测试发现。', next: '下一章：输入变成一串有先后顺序的数据。',
        ex: { q: '怎样能在上线前发现这种问题？举两种办法。', s: ['看显著图落在哪里', '用打破该巧合的数据测试'], a: '可视化依赖区域；分场景或换背景做测试' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'mode', label: '训练图里', opts: [['none', '没有贴纸'], ['stick', '杯子带贴纸']], val: 'stick' }],
        draw(g, s) {
          const stick = s.mode === 'stick', x = img(1, 999, stick);
          g.text(3, 9.5, '一张训练用的杯子', { bold: 1 }); gray(g, x, .8, 8.8, .28);
          if (s.locked) { g.text(10.6, 6, '换成没有贴纸的照片\n还认得吗？', { bold: 1, fs: 19 }); return; }
          const n = trained(s.mode);
          g.text(9, 9.5, '它依赖哪里', { bold: 1 }); heatmap(g, n.sal(x, 'b'), 6.8, 8.8, .28);
          [['训练同款', stick ? 'stick' : 'none'], ['无贴纸', 'none'], ['贴在方盒上', 'swap']].forEach(([name, kind], k) => { const y = 3 - k * 1.2, a = n.acc(kind); g.text(2.6, y, name, { bold: 1 }); g.rect(4.6, y - .35, Math.max(.05, a * 7), .7, { fill: a > .9 ? 'green' : 'red', fa: .8, c: null, r: 3 }); g.text(4.6 + a * 7, y, `${Math.round(a * 100)}%`, { align: 'left', dx: 6, bold: 1, bg: false }); });
        },
        info: s => s.locked ? '' : s.mode === 'stick' ? '亮点集中在右下角的贴纸上' : '最亮的几格在把手位置'
      }
    ],
    quiz: [
      { q: '把分类网络末尾的全连接层换成 1×1 卷积，主要为了？', o: ['保留空间位置得到分数图', '让参数个数变成零个数', '省掉训练时用的标签', '让输入必须是固定大小'], a: 0, e: '全卷积结构对每个位置给分数。' },
      { q: 'U-Net 跳连传递的主要是什么？', o: ['浅层的高分辨率位置细节', '最后一层的类别概率', '训练时用的学习率', '池化层的可学习权重'], a: 0, e: '细节在缩小过程中丢失，跳连把它补回来。' },
      { q: '两个框完全不重叠，IoU 是？', o: ['1', '0.5', '0', '−1'], a: 2, e: '交集面积为 0。' },
      { q: 'NMS 每一轮先做什么？', o: ['取剩下框里分数最高的一个', '删掉面积最大的一个框', '把所有框求平均位置', '随机挑一个框保留'], a: 0, e: '再删掉与它重叠过多的框。' },
      { q: '显著图是对什么求梯度？', o: ['网络的权重', '输入的像素', '训练标签', '学习率'], a: 1, e: '看哪些像素影响分数。' },
      { q: '模型在训练场地表现很好、换场地就失效，显著图亮在背景上。最可能的原因？', o: ['学到了与类别巧合的背景', '卷积层的补边设得太大', '测试图片的分辨率太高', 'softmax 的输出没归一化'], a: 0, e: '捷径学习：应增加背景多样性并分场景测试。' }
    ],
    drills: [
      { q: '框 \\(A=(2,2,8,6)\\)、\\(B=(5,3,9,7)\\)。求 IoU。', en: 'Compute the IoU of boxes A = (2,2,8,6) and B = (5,3,9,7), given as (x0, y0, x1, y1).', s: ['交：宽 \\(8-5=3\\)，高 \\(6-3=3\\)，面积 9', '面积 A = 24，B = 16', '\\(9/(24+16-9)\\)'], a: '\\(9/31\\approx0.29\\)' },
      { q: '三个框：P 分数 0.95，Q 0.9，R 0.6。IoU(P,Q)=0.3，IoU(P,R)=0.7，IoU(Q,R)=0.8。阈值 0.5，做 NMS。', en: 'Run non-maximum suppression with IoU threshold 0.5: boxes P (0.95), Q (0.9), R (0.6), with IoU(P,Q)=0.3, IoU(P,R)=0.7, IoU(Q,R)=0.8.', s: ['取 P，删 R（0.7 > 0.5）；Q 保留待定', '取 Q，没有剩下的框'], a: '保留 P 和 Q' },
      { q: '一张 100×100 的图，目标占 200 像素。模型预测出 300 像素的区域，其中 150 在目标上。求像素正确率和目标 IoU。', en: 'In a 100x100 image the object covers 200 pixels. The model predicts 300 pixels, 150 of which are on the object. Give pixel accuracy and object IoU.', s: ['漏 50，错报 150，错 200 个像素', '正确率 \\(9800/10000\\)', '并集 \\(200+300-150=350\\)'], a: '98%；\\(150/350\\approx0.43\\)' },
      { q: '固定网络、修改图片，使某个单元的响应从 0.2 开始增大。梯度为 \\(\\partial a/\\partial x=(2,-1)\\)，步长 0.1，像素 \\(x=(0.5,0.5)\\)。求更新后的像素，并说明它和训练网络时的更新有什么不同。', en: 'DeepDream-style gradient ascent: with gradient (2, −1), step size 0.1 and pixels (0.5, 0.5), give the updated pixels and explain how this differs from training the network.', s: ['\\(x\\leftarrow x+0.1\\times(2,-1)\\)', '这里改的是输入，权重不动；方向是沿梯度上升'], a: '\\((0.7,\\,0.4)\\)；训练是沿损失梯度下降、改权重，这里是沿响应梯度上升、改图片' }
    ],
    summary: [
      { t: '语义分割', d: '逐像素分类', f: 'H\\times W\\times C' },
      { t: 'U-Net', d: '缩小再放大加跳连', f: '[\\,\\text{enc},\\text{dec}\\,]' },
      { t: 'IoU', d: '交集除以并集', f: '|A\\cap B|/|A\\cup B|' },
      { t: 'NMS', d: '留高分删重叠', f: '\\mathrm{IoU}>\\tau' },
      { t: '显著图', d: '对像素求梯度', f: '|\\partial s_c/\\partial x|' }
    ],
    read: [
      { b: 'goodfellow', s: '第 9.6 节', t: '读卷积网络怎样输出有空间结构的结果' }
    ]
  });
})();
