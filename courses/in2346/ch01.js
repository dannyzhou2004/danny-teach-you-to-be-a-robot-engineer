/* IN2346 第 1 章：深度学习是什么。机器人拿杯子 → 图是数字 → 手写规则不够 → 从例子里学 → 最近邻 → 划分数据 → 直线与网络 → 历史与应用 */
(function () {
  const { seg, fmt, clamp, range, rng } = LA, L = LIB_in2346, N = L.N;

  /* ---------- 图片相关 ---------- */
  const IMG = L.image();
  const shifted = (dx, add) => L.image({ dx, add });
  const diffCount = (A, B) => { let n = 0, s = 0; A.forEach((r, j) => r.forEach((v, i) => { const d = Math.abs(v - B[j][i]); if (d) n++; s += d; })); return { n, mean: s / (N * N) }; };
  /* 彩色：按场景里这一格属于什么物体来染色 */
  const tint = (x, y) => x >= 4 && x <= 12 && y >= 4 && y <= 12 && IMG[y][x] > 140 ? [1, .55, .3] : y >= 13 ? [1.15, .95, .65] : [.75, .9, 1.2];
  const rgbOf = (x, y) => tint(x, y).map(k => clamp(Math.round(IMG[y][x] * k), 0, 255));
  /* 手写规则用的"把手区域"：x 10…12、y 6…10 里除掉中间的洞 */
  const HANDLE = []; for (let y = 6; y <= 10; y++) for (let x = 10; x <= 12; x++) if (!(x <= 11 && y >= 7 && y <= 9)) HANDLE.push([x, y]);
  const handleMean = M => Math.round(HANDLE.reduce((s, [x, y]) => s + M[y][x], 0) / HANDLE.length);
  const CASES = [['正面的杯子', IMG, true], ['灯光很暗', L.image({ gain: .45 }), true], ['把手朝左', L.image({ mirror: true }), true], ['挪到左边', L.image({ dx: -3 }), true], ['一个方盒', L.box(), false], ['只有白墙', L.wall(), false]];

  /* ---------- 二维例子：[宽 cm, 高 cm, 标签]，1 = 杯子，0 = 盒子 ---------- */
  const PTS = [[7, 10, 1], [8, 11, 1], [6, 9, 1], [8, 9, 1], [9, 12, 1], [7, 8, 1], [13, 6, 0], [12, 5, 0], [14, 8, 0], [11, 4, 0], [15, 5, 0], [12, 7, 0]];
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const gen = (seed, n) => { const r = rng(seed); return range(n, i => { const c = i % 2; return c ? [r.n(9, 1.6), r.n(9.2, 1.5), 1] : [r.n(11.8, 1.6), r.n(7.2, 1.5), 0]; }); };
  const ALL = gen(25, 70), TRAIN = ALL.slice(0, 30), VAL = ALL.slice(30, 50), TEST = ALL.slice(50, 70);
  const vote = (set, q, k) => set.map(p => [dist(p, q), p[2]]).sort((a, b) => a[0] - b[0]).slice(0, k).reduce((s, a) => s + a[1], 0) / k > .5 ? 1 : 0;
  const errRate = (set, k) => set.filter(p => vote(TRAIN, p, k) !== p[2]).length / set.length;
  const KS = [1, 3, 5, 7, 9, 11, 13, 15], ERR = KS.map(k => [errRate(TRAIN, k), errRate(VAL, k), errRate(TEST, k)]);
  const BEST = KS[ERR.map(e => e[1]).indexOf(Math.min(...ERR.map(e => e[1])))];

  /* 画"宽-高"平面 */
  const plane = (g, o = {}) => {
    g.line(4, 3, 17, 3, { c: 'mut', w: 1.5 }); g.line(4, 3, 4, 13.5, { c: 'mut', w: 1.5 });
    [6, 8, 10, 12, 14, 16].forEach(v => { g.line(v, 3, v, 2.85, { c: 'mut' }); g.text(v, 3, String(v), { fs: 12, c: 'mut', dy: 14, bg: false }); });
    [5, 7, 9, 11, 13].forEach(v => { g.line(4, v, 3.85, v, { c: 'mut' }); g.text(4, v, String(v), { fs: 12, c: 'mut', dx: -14, bg: false }); });
    g.text(16.4, 3, '宽 cm', { fs: 12, dy: -12, bg: false }); g.text(4, 13.5, '高 cm', { fs: 12, dx: 26, bg: false });
  };
  const mark = (g, p, r = 7) => { if (p[2]) g.dot(p[0], p[1], { r, c: 'blue', ring: 'white', w: 1.2 }); else { const a = r / g.ux, b = r / g.uy; g.rect(p[0] - a, p[1] - b, 2 * a, 2 * b, { fill: 'red', fa: 1, c: 'white', w: 1.2, r: 0 }); } };
  const legend = (g, x, y) => { g.dot(x, y, { r: 7, c: 'blue' }); g.text(x, y, '杯子', { align: 'left', dx: 13, fs: 13, bg: false }); const a = 7 / g.ux, b = 7 / g.uy; g.rect(x + 2.9 - a, y - b, 2 * a, 2 * b, { fill: 'red', c: null, r: 0 }); g.text(x + 2.9, y, '盒子', { align: 'left', dx: 13, fs: 13, bg: false }); };
  const region = (g, f, o = {}) => g.heat((x, y) => f(x, y) ? 1 : 0, { x: [4, 17], y: [3, 13.5], n: o.n || 52, m: o.m || 42, lo: 0, hi: 1, cm: k => g.mix('bg', k > .5 ? 'blue' : 'red', .24) });

  /* 直线分类器 */
  const score = (p, s) => s.w1 * p[0] + s.w2 * p[1] + s.b;
  const wrong = s => PTS.filter(p => (score(p, s) > 0 ? 1 : 0) !== p[2]).length;
  const gdLine = (s, steps) => {
    let w1 = s.w1, w2 = s.w2, c = s.b + 10 * w1 + 8 * w2;
    for (let it = 0; it < steps; it++) {
      let g1 = 0, g2 = 0, g3 = 0;
      PTS.forEach(p => { const u = p[0] - 10, v = p[1] - 8, e = LA.sigmoid(w1 * u + w2 * v + c) - p[2]; g1 += e * u; g2 += e * v; g3 += e; });
      w1 -= .02 * g1; w2 -= .02 * g2; c -= .02 * g3;
    }
    s.w1 = Math.round(w1 * 100) / 100; s.w2 = Math.round(w2 * 100) / 100; s.b = Math.round((c - 10 * w1 - 8 * w2) * 10) / 10;
  };

  /* 圆环数据 + 一个小网络（浏览器里现场训练） */
  const RING = (() => { const r = rng(4), P = []; for (let i = 0; i < 40; i++) { const a = r() * 2 * Math.PI, d = Math.sqrt(r()) * .8; P.push([d * Math.cos(a), d * Math.sin(a), 1]); } for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * Math.PI + r() * .1, d = 1.45 + r() * .55; P.push([d * Math.cos(a), d * Math.sin(a), 0]); } return P; })();
  const netInit = H => { const r = rng(9); return H ? { H, W: range(H, () => [r.n(0, 1), r.n(0, 1), r.n(0, 1)]), v: range(H, () => r.n(0, .5)), c: 0, n: 0 } : { H: 0, w: [.8, -.3, 0], n: 0 }; };
  const netOut = (m, x, y) => { if (!m.H) return LA.sigmoid(m.w[0] * x + m.w[1] * y + m.w[2]); let o = m.c; m.W.forEach((w, i) => { o += m.v[i] * Math.tanh(w[0] * x + w[1] * y + w[2]); }); return LA.sigmoid(o); };
  const netTrain = (m, steps, lr = .5) => {
    const n = RING.length;
    for (let it = 0; it < steps; it++) {
      if (!m.H) { const d = [0, 0, 0]; RING.forEach(p => { const e = netOut(m, p[0], p[1]) - p[2]; d[0] += e * p[0]; d[1] += e * p[1]; d[2] += e; }); m.w = m.w.map((w, k) => w - lr * d[k] / n); }
      else {
        const dW = m.W.map(() => [0, 0, 0]), dv = m.v.map(() => 0); let dc = 0;
        RING.forEach(p => { const h = m.W.map(w => Math.tanh(w[0] * p[0] + w[1] * p[1] + w[2])); let o = m.c; h.forEach((a, i) => o += m.v[i] * a); const e = LA.sigmoid(o) - p[2]; dc += e; h.forEach((a, i) => { dv[i] += e * a; const t = e * m.v[i] * (1 - a * a); dW[i][0] += t * p[0]; dW[i][1] += t * p[1]; dW[i][2] += t; }); });
        m.c -= lr * dc / n; m.v = m.v.map((v, i) => v - lr * dv[i] / n); m.W = m.W.map((w, i) => w.map((x, k) => x - lr * dW[i][k] / n));
      }
      m.n++;
    }
  };
  const netWrong = m => RING.filter(p => (netOut(m, p[0], p[1]) > .5 ? 1 : 0) !== p[2]).length;

  const EVENTS = [
    [1958, '感知机', '一台能按例子自己调整权重的机器，Rosenblatt 提出。'],
    [1969, '泼冷水', 'Minsky 和 Papert 的书指出单层感知机做不到的事，热度随后下降。'],
    [1986, '反向传播流行', 'Rumelhart、Hinton、Williams 的论文让多层网络训练广为人知。'],
    [1998, '认手写数字', 'LeCun 等人的卷积网络 LeNet 用来读支票上的数字。'],
    [2012, '图像识别翻盘', 'AlexNet 用显卡训练，在 ImageNet 比赛上大幅领先。'],
    [2017, 'Transformer', '一种靠"注意力"处理序列的结构出现，后来的大模型多用它。']
  ];

  RCI.chapter(1, {
    title: '深度学习是什么', en: 'What Is Deep Learning',
    intro: {
      need: '高中数学就够：加减乘除、平方、坐标系里看点。不要求学过机器学习或编程。机器人要认出杯子，先得知道它"看到"的到底是什么。',
      goals: ['算出一张灰度图或彩色图一共有多少个数', '用最近邻给一个新的点分类，并手算距离', '说清训练集、验证集、测试集各自做什么', '判断一个直线分类器对一个点给出哪一类', '说出深度学习几次起落里的关键节点和现在的用途']
    },
    steps: [
      {
        sec: 'A 看图', title: '相机拍到杯子，电脑收到了什么',
        g: { q: '机器人的相机对着一个杯子拍了一张照片。送进电脑的是什么？', o: ['一个写着"杯子"的文字标签', '一张排成方格的数字表', '一条勾出杯子外形的曲线'], a: 1, why: '相机只量每个小方格上有多亮。"杯子"这个词、杯子的轮廓，都得靠程序从数字里算出来。' },
        why: ['机器人要伸手拿杯子，第一步得知道杯子在哪。', '弄清程序的输入是什么，才知道后面要解决的问题有多难。', '日常：手机相册里的每一张照片｜工业现场：机械臂靠相机找工件'],
        q: '相机交给机器人的到底是什么？',
        body: '图像是一个数字表格。每一格叫一个<b>像素</b>（pixel），里面的数表示亮度：<b>0 是全黑，255 是全白</b>。左边是一张 16×16 的灰度图，右边把其中 5×5 一小块放大，写出数字。<br>点左图任意位置，放大框跟着走。机器人收到的只有这些数。',
        bodyS: '想象一面贴满小灯泡的墙，每个灯泡旁边写着亮度：0 到 255。从远处看是个杯子，走近了只剩一排排数字。<br>机器人没有"远处看"这一招，它拿到手的永远是数字表。点左图任意地方，看看那一块的数字。',
        one: '图像对电脑来说就是一张数字表。', next: '杯子是橙色的，颜色信息放在哪里？',
        mis: '以为电脑"看见"了杯子。它只拿到数字，认出杯子是另一件要学的事。',
        scene: '2d', view: { x: [-.4, 21.8], y: [-1.4, 11.2] }, drag: '点左图换放大位置',
        init(s) { s.cx = 8; s.cy = 4; },
        tap(g, s, [x, y]) { const i = Math.floor(x / .6), j = Math.floor((9.6 - y) / .6); if (!s.locked && i >= 0 && i < N && j >= 0 && j < N) { s.cx = clamp(i - 2, 0, N - 5); s.cy = clamp(j - 2, 0, N - 5); } },
        draw(g, s, t) {
          if (s.locked) {
            g.rect(0, 0, 9.6, 9.6, { fill: 'panel', c: 'line', w: 1.5 });
            g.rect(3.1, 2.2, 3.3, 4.6, { fill: 'orange', c: 'ink', w: 2, r: 8 }); g.ellipse(4.75, 6.8, 1.65, .35, 0, { c: 'ink', w: 2 }); g.arc(6.4, 4.6, 1.35, -Math.PI / 2, Math.PI / 2, { c: 'ink', w: 4 }); g.line(.2, 2.1, 9.4, 2.1, { c: 'mut', w: 2 });
            g.text(4.8, 9.6, '人眼看到的', { dy: -10, bold: 1 });
            g.arrow(10.2, 5, 12.6, 5, { c: 'mut', w: 3 }); g.rect(13.2, 2.2, 7.2, 5.6, { fill: 'panel', c: 'line', w: 2 }); g.text(16.8, 5, '？', { fs: 34, bold: 1, bg: false }); g.text(16.8, 7.8, '电脑收到的', { dy: -10, bold: 1 });
            return;
          }
          L.pix(g, IMG, 0, 9.6, .6, { frame: true }); g.text(4.8, 9.6, '16×16 灰度图', { dy: -10, bold: 1 });
          const win = IMG.slice(s.cy, s.cy + 5).map(r => r.slice(s.cx, s.cx + 5)), k = seg(t, .2, 1.2);
          g.rect(s.cx * .6, 9.6 - (s.cy + 5) * .6, 3, 3, { c: 'gold', w: 3, r: 0 });
          g.line((s.cx + 5) * .6, 9.6 - s.cy * .6, 11.4, 9.6, { c: 'gold', dash: true }); g.line((s.cx + 5) * .6, 9.6 - (s.cy + 5) * .6, 11.4, -.4, { c: 'gold', dash: true });
          L.pix(g, win, 11.4, 9.6, 2, { vals: true, a: k, fc: 'gold' }); g.text(16.4, 9.6, '放大的 5×5 格', { dy: -10, bold: 1, c: 'gold' });
        },
        info: s => s.locked ? '' : `放大框左上角：第 <b>${s.cy + 1}</b> 行第 <b>${s.cx + 1}</b> 列。整张图一共 16 × 16 = <b>256</b> 个数。`
      },
      {
        sec: 'A 看图', title: '彩色照片是三张表摞起来',
        why: ['上一步：灰度图只记亮度，分不出橙色杯子和灰色盒子。', '知道数字有多少个，才知道程序要处理多大的输入。', '日常：放大屏幕能看到红绿蓝三种小点｜工业现场：按颜色分拣零件时，三个通道一起用'],
        q: '颜色怎么存？一张图到底有多少个数？',
        body: '彩色图每个像素存三个数：红、绿、蓝（<b>R、G、B</b>）的强度，各 0–255。也就是三张同样大小的表摞起来，每张叫一个<b>通道</b>（channel）。总个数\\[N=H\\times W\\times C\\]\\(H\\) 是高，\\(W\\) 是宽，\\(C\\) 是通道数。这样一个按行、列、通道排好的数组叫<b>张量</b>（tensor）。改下面的分辨率，看 \\(N\\) 怎么长。',
        bodyS: '三张透明胶片，分别涂红、绿、蓝，叠在一起就看到彩色的杯子。每张胶片上还是一张数字表。<br>图的长和宽各放大一倍，格子数变成四倍，每个格子又要三个数。机器人每秒拍几十张，数字多得很。',
        one: '彩色图 = 高 × 宽 × 3 个数。', next: '有了这张数字表，能直接照着数字写规则认杯子吗？',
        ex: { q: '一张 224×224 的彩色图有多少个数？', s: ['每个通道：\\(224\\times224=50176\\)', '三个通道：\\(50176\\times3=150528\\)'], a: '150528 个数。后面第 9 章的网络常用这个大小做输入。' },
        scene: '2d', view: { x: [-.3, 20.6], y: [-3.2, 10.6] },
        knobs: [{ type: 'chips', k: 'n', label: '分辨率', opts: [[16, '16×16'], [64, '64×64'], [224, '224×224'], [1000, '1000×1000']], val: 16 }],
        draw(g, s, t) {
          const col = range(N, y => range(N, x => rgbOf(x, y)));
          L.pix(g, col, 0, 9, .5, { color: v => `rgb(${v[0]},${v[1]},${v[2]})`, frame: true }); g.text(4, 9, '彩色图', { dy: -10, bold: 1 });
          const chan = [['R 红', 0, 'red'], ['G 绿', 1, 'green'], ['B 蓝', 2, 'blue']];
          chan.forEach(([n, c, name], k) => { const x = 9.6 + k * 1.5 + k * 2.2, a = seg(t, .3 + k * .4, 1 + k * .4); const M = col.map(r => r.map(v => v[c])); L.pix(g, M, x, 9, .2, { color: v => `rgb(${c === 0 ? v : 0},${c === 1 ? v : 0},${c === 2 ? v : 0})`, a, fc: name, frame: true }); g.text(x + 1.6, 9, n, { dy: -10, bold: 1, c: name, a }); });
          g.text(10.2, 3.6, '每个通道一张表', { fs: 13, c: 'mut', bg: false, align: 'left' });
          const n = s.n, each = n * n, tot = each * 3;
          g.text(10.2, -.2, `${n} × ${n} × 3`, { fs: 20, bold: 1, bg: false }); g.text(10.2, -1.9, `= ${tot.toLocaleString('en-US')} 个数`, { fs: 20, bold: 1, c: 'gold', bg: false });
        },
        info: s => `每个通道 ${s.n} × ${s.n} = ${(s.n * s.n).toLocaleString('en-US')} 个数，三个通道共 <b>${(s.n * s.n * 3).toLocaleString('en-US')}</b> 个。`
      },
      {
        sec: 'A 看图', title: '相机挪一格，数字表变多少',
        g: { q: '相机只向右挪了 1 个像素，人眼看几乎一样。这张 16×16 的表里，256 个数大约变几个？', o: ['只变十几个，集中在杯子边缘', '变一半左右，集中在杯身上面', '变两百个以上，遍布整张图片'], a: 2, why: '每一格都换上了邻居的数。墙和桌面有细小的纹理和噪声，邻格的数很少正好相同，于是几乎处处在变。' },
        why: ['上一步知道了图是数字表；写规则时自然会想"看第几格的数"。', '这一步检验这个想法靠不靠得住。', '日常：同一个杯子，每次随手拍的位置都有点不同｜工业现场：传送带上的工件不会每次停在同一处'],
        q: '杯子没变，只是位置或灯光变了，数字会变多少？',
        body: '中间是原图向右挪 \\(d\\) 格，再整体加亮 \\(b\\)。右图把<b>数值变了的格子</b>涂成红色。<br>改一改 \\(d\\) 和 \\(b\\)：相机挪 1 格，或灯稍亮一点，绝大多数格子的数就变了。<br>看着是同一个杯子的两张图，按数字逐格比较可能差得很远。认物体要抓住比单个格子更稳的东西。',
        bodyS: '在格子纸上用数字抄一幅画，整张纸挪一格再对照原来的位置读数，几乎每格的数都换了人。<br>眼睛会说"还是那个杯子"，逐格比数字的程序会说"完全是另一张图"。拖滑块，看红格子铺开。',
        one: '同一个杯子稍一变动，大多数像素的值就全换了。', next: '那换个办法：总结杯子的特征，手写一条规则行不行？',
        note: '这里的桌面和墙带了固定的小噪声，模拟真实照片里的纹理。纯色背景下变的格子会少一些。',
        scene: '2d', view: { x: [-.3, 26.6], y: [-.4, 10.6] },
        knobs: [{ k: 'd', label: '向右挪 d 格', min: -3, max: 3, step: 1, val: 1 }, { k: 'b', label: '加亮 b', min: -40, max: 40, step: 5, val: 0 }],
        draw(g, s) {
          const B = shifted(s.d, s.b), c = .52;
          L.pix(g, IMG, 0, 8.6, c); g.text(8 * c, 8.6, '原图', { dy: -10, bold: 1 });
          L.pix(g, B, 9.1, 8.6, c); g.text(9.1 + 8 * c, 8.6, '挪动后', { dy: -10, bold: 1 });
          if (s.locked) { g.rect(18.2, .28, 8.32, 8.32, { fill: 'panel', c: 'line', w: 1.5 }); g.text(22.36, 4.4, '？', { fs: 34, bold: 1, bg: false }); g.text(22.36, 8.6, '哪些格子变了', { dy: -10, bold: 1 }); return; }
          const M = IMG.map((r, j) => r.map((v, i) => [Math.abs(v - B[j][i]) > 0, v]));
          L.pix(g, M, 18.2, 8.6, c, { color: ([ch, v]) => ch ? 'rgb(235,70,90)' : L.gray(Math.round(v * .4)) }); g.text(18.2 + 8 * c, 8.6, '红 = 数变了', { dy: -10, bold: 1, c: 'red' });
        },
        info(s) { if (s.locked) return ''; const d = diffCount(IMG, shifted(s.d, s.b)); return `数值变了的格子：<b>${d.n}</b> / 256　平均每格变化 <b>${fmt(d.mean, 1)}</b>`; }
      },
      {
        sec: 'A 看图', title: '手写一条认杯子的规则',
        why: ['上一步：逐格比较不行。', '很自然的想法是总结杯子的样子：比如"右边有个亮的把手"。', '日常：教小孩认杯子，说"有个把手的就是"｜工业现场：早期视觉系统靠工程师手工调阈值'],
        q: '总结一条"杯子长这样"的规则，它能管用到哪里？',
        body: '规则：看右边把手该出现的那几格（红框），求平均亮度，<b>大于阈值就判为杯子</b>。用六张图考它。<br>拖阈值，看看有没有一个值能让六张全对。灯一暗、把手转到左边、杯子一挪，规则就错。规则写得越细，例外越多。',
        bodyS: '门卫只认一条："右手边亮着的就是杯子。"灯光昏暗，真杯子被挡在门外；墙很白，白墙反倒被放进来。<br>改阈值只是在挡错的和放错的之间挪来挪去。拖滑块亲手试一试。',
        one: '手写规则只覆盖写规则的人想到的情况。', next: '不写规则，让机器自己从很多例子里总结，行不行？',
        mis: '"规则多写几条就行了"。每多一条，新的例外又会出现：角度、遮挡、反光、花纹。',
        scene: '2d', view: { x: [-.3, 14.6], y: [-1.6, 11.3] },
        knobs: [{ k: 'T', label: '阈值', min: 40, max: 230, step: 1, val: 120 }],
        draw(g, s, t) {
          const c = .25;
          CASES.forEach(([n, M, truth], k) => {
            const x = (k % 3) * 5, y = 10.2 - Math.floor(k / 3) * 6, m = handleMean(M), say = m > s.T, ok = say === truth;
            L.pix(g, M, x, y, c, { frame: true }); g.rect(x + 10 * c, y - 11 * c, 3 * c, 5 * c, { c: 'red', w: 2, r: 0 });
            g.text(x + 2, y, n, { dy: -10, bold: 1, fs: 13 });
            if (t > .2 + k * .2) g.text(x + 2, y - 4, `${m} → ${say ? '杯子' : '不是'} ${ok ? '✓' : '✗'}`, { dy: 14, bold: 1, fs: 13, c: ok ? 'green' : 'red' });
          });
        },
        info: s => { const ok = CASES.filter(([, M, t]) => (handleMean(M) > s.T) === t).length; return `阈值 ${s.T} 时，六张图答对 <b>${ok}</b> 张，答错 <b class="no">${6 - ok}</b> 张。`; }
      },
      {
        sec: 'B 最近邻', title: '把东西变成点：从例子里学',
        why: ['手写规则总有漏网的情况。', '换一种做法：给机器很多带答案的例子，让它自己总结。', '日常：小孩看过很多杯子就认得新杯子｜工业现场：视觉质检系统先收集几千张标好好坏的照片'],
        q: '"从例子里学"具体是怎么做的？',
        body: '每个例子带两样东西：<b>输入</b>和<b>标签</b>（label，正确答案）。这种学习叫<b>监督学习</b>（supervised learning），是<b>机器学习</b>里最常见的一类。描述一个东西的数叫<b>特征</b>。<br>为了能画出来，这里每个东西只量两个数：宽和高。两个数就是平面上的<b>一个点</b>。一张 16×16 的图是 256 个数，是 256 维空间里的一个点，道理相同。<br>拖滑块改一个新东西的尺寸，看它落在哪里。',
        bodyS: '给每个物体填一张只有两栏的表：宽几厘米、高几厘米。把表画到纸上，每个物体就是一个点。<br>杯子往左上聚，盒子往右下聚。新来的东西也画成一个点，看它混进了哪一堆。',
        one: '一个东西 = 一串数 = 一个点；学习靠带标签的点。', next: '新来的点不在任何例子上，该归哪一类？',
        note: '两个手选的数是为了能画图。深度学习里，这串数由网络自己从像素里算出来（第 10 步）。',
        scene: '2d', view: { x: [2.8, 26.2], y: [1.8, 14.2] },
        knobs: [{ k: 'w', label: '新东西的宽 (cm)', min: 5, max: 16, step: .5, val: 9 }, { k: 'h', label: '新东西的高 (cm)', min: 4, max: 13, step: .5, val: 8 }],
        draw(g, s, t) {
          plane(g); const k = seg(t, .2, 2.4);
          PTS.slice(0, 12).forEach((p, i) => { if (i < 12 * k + .01) mark(g, p); });
          g.dot(s.w, s.h, { r: 9, c: 'gold', ring: 'white', w: 2 }); g.text(s.w, s.h, '新', { dy: -18, c: 'gold', bold: 1 });
          legend(g, 11.5, 13.2);
          const cx = 21.8, by = 4.2; g.text(cx, 13, '新东西（按比例画）', { bold: 1, fs: 13, bg: false });
          g.rect(cx - s.w / 2 * .5, by, s.w * .5, s.h * .5, { fill: 'gold', fa: .3, c: 'gold', w: 2.5, r: 4 });
          g.line(cx - s.w * .25, by - .6, cx + s.w * .25, by - .6, { c: 'mut' }); g.text(cx, by - .6, `宽 ${s.w}`, { dy: 14, fs: 13 });
          g.line(cx + s.w * .25 + .6, by, cx + s.w * .25 + .6, by + s.h * .5, { c: 'mut' }); g.text(cx + s.w * .25 + .6, by + s.h * .25, `高 ${s.h}`, { dx: 26, fs: 13 });
        },
        info: s => `新东西在平面上的坐标是 (<b>${s.w}</b>, <b>${s.h}</b>)，两个数就是它的"特征"。`
      },
      {
        sec: 'B 最近邻', title: '最近邻：抄最像的那个例子的答案',
        why: ['上一步：例子和新东西都是点，还缺一个分类办法。', '最简单的办法：找距离最近的例子，照抄它的标签。', '日常：没见过的水果，看它最像哪种就叫哪种｜工业现场：零件缺陷分类常拿最近邻做第一个对照基线'],
        q: '没见过的新点，归哪一类？',
        body: '<b>最近邻</b>（nearest neighbor）分类器：算新点 \\(\\mathbf q\\) 到每个训练点 \\(\\mathbf p\\) 的距离，取最近那个点的标签。二维里的距离\\[d=\\sqrt{(q_1-p_1)^2+(q_2-p_2)^2}\\]比大小时可以省掉开方，只比 \\(d^2\\)。<br>它不"训练"，只是记住全部例子；分一个新点要和每个例子比一遍。拖金色的点看它连向谁。',
        bodyS: '你搬进新小区，不知道该进哪个门牌。最省事的办法：看离你最近的邻居属于哪一栋，跟着走。<br>拖金色点。线指向哪个邻居，就抄它的答案。例子越多，比得越慢。',
        one: '最近邻：算距离，取最近例子的标签。', next: '只看最近的一个例子，够不够？',
        ex: { q: '三个例子：杯子 A(8, 10)、盒子 B(13, 6)、杯子 C(7, 7)。新点 (11, 8) 归哪类？', s: ['到 A：\\((11-8)^2+(8-10)^2=9+4=13\\)', '到 B：\\((11-13)^2+(8-6)^2=4+4=8\\)', '到 C：\\((11-7)^2+(8-7)^2=16+1=17\\)', '最小的是 8，对应 B'], a: '归为盒子（距离 \\(\\sqrt8\\approx2.83\\)）' },
        mis: '以为最近邻学出了一条规则。它什么都没总结，只是背下了全部例子。',
        scene: '2d', view: { x: [2.8, 17.4], y: [1.8, 14.2] }, drag: '拖动金色点',
        init(s) { s.q = [10.2, 8.4]; },
        draw(g, s, t) {
          plane(g); const k = seg(t, .2, 1.6), D = PTS.map(p => dist(p, s.q)), m = D.indexOf(Math.min(...D));
          PTS.forEach((p, i) => { g.line(s.q[0], s.q[1], p[0], p[1], { c: 'line', w: 1, a: k * .8 }); });
          g.line(s.q[0], s.q[1], PTS[m][0], PTS[m][1], { c: 'gold', w: 4, a: k });
          PTS.forEach(p => mark(g, p)); g.dot(PTS[m][0], PTS[m][1], { r: 12, c: 'gold', fill: 'none', ring: 'gold', w: 3, a: k });
          g.handle('q', s.q, { c: 'gold', min: [4.2, 3.2], max: [16.5, 13] }); legend(g, 11.5, 13.2);
        },
        info(s) { const D = PTS.map(p => dist(p, s.q)), m = D.indexOf(Math.min(...D)); return `新点 (${fmt(s.q[0], 1)}, ${fmt(s.q[1], 1)})，最近的例子 (${PTS[m][0]}, ${PTS[m][1]})，距离 <b>${fmt(D[m])}</b> → 判为<b>${PTS[m][2] ? '杯子' : '盒子'}</b>`; }
      },
      {
        sec: 'B 最近邻', title: '多问几个邻居',
        g: { q: '最近邻 (k = 1) 在训练例子上一个都不会判错。这说明它对没见过的新东西也最准吗？', o: ['说明，训练例子全对就是学会了', '说明不了，它连噪声也照抄下来', '说明，只要例子给得多就会准'], a: 1, why: '它只是背答案：问自己记过的点当然全对。标错或混在一起的例子也被它照抄成一小块孤岛，新东西落进去就跟着错。' },
        why: ['上一步：单个邻居可能是个例外。', '也可以让最近的几个邻居一起投票，个数记作 k。', '日常：问路多问两个人｜工业现场：传感器读数常取几次的中位数或多数，抗毛刺'],
        q: '只看一个邻居，和看好几个，结果差在哪？',
        body: '<b>k 近邻</b>（k-NN）：找距离最近的 \\(k\\) 个例子，多数的标签算数。背景颜色是每个位置会判成哪类，交界处叫<b>决策边界</b>。<br>改 \\(k\\)：\\(k=1\\) 时边界曲折，还有小孤岛；\\(k\\) 大时边界平滑，太大就什么都分不清。<br>在没见过的数据上也判得好，叫<b>泛化</b>。\\(k\\) 是人事先定的数，训练不会替你挑它，这类数叫<b>超参数</b>（hyperparameter）。',
        bodyS: '判断一家店好不好，只听一个客人可能撞上极端意见；问五个客人，多数意见稳得多。问太多，整条街的店看起来都差不多。<br>拖 \\(k\\)，看背景里那些小孤岛怎么消失。',
        one: 'k 小：连噪声也学；k 大：细节抹平。', next: '那 k 到底该取几？凭什么说哪个更好？',
        mis: '训练例子上全对 = 学得好。它可能只是记住了例子，这种情况叫过拟合（overfitting）。',
        scene: '2d', view: { x: [2.8, 17.4], y: [1.8, 14.2] },
        knobs: [{ k: 'k', label: '邻居个数 k', min: 1, max: 15, step: 2, val: 1 }],
        draw(g, s) {
          if (!s.locked) g.clip(() => region(g, (x, y) => vote(TRAIN, [x, y], s.k), { n: 52, m: 42 }));
          plane(g); TRAIN.forEach(p => mark(g, p, 6)); legend(g, 11.5, 13.2);
        },
        info: s => s.locked ? '' : `k = ${s.k}：30 个训练例子里判错 <b>${Math.round(errRate(TRAIN, s.k) * 30)}</b> 个。`
      },
      {
        sec: 'B 最近邻', title: '用哪份数据来挑 k',
        g: { q: '有人试了很多个 k，挑出在测试集上错得最少的那个，再报告这个测试错误率。问题在哪？', o: ['没问题，测试集没参与记例子', '有问题，这个数会偏向乐观', '有问题，只是测试集偏小一些'], a: 1, why: '挑 k 时已经用过测试集，选出来的 k 碰巧适合这批题。好比拿考卷当练习卷刷过再考，分数不再代表新题水平。' },
        why: ['上一步：k 要人来定。', '要说某个 k 更好，得先约定用哪批题来考它。', '日常：练习题、模拟考、正式考各有各的用处｜工业现场：上线前用另一批没碰过的零件照片做验收'],
        q: '凭哪批数据挑 k，又凭哪批数据报成绩？',
        body: '数据分三份：<b>训练集</b>（training set）拿来记例子或调参数；<b>验证集</b>（validation set）拿来挑 \\(k\\) 这类超参数；<b>测试集</b>（test set）只在最后用一次，报告成绩。<br>图里蓝线是训练错误率，橙线是验证错误率。按验证错误最低选 \\(k\\)，再按"打开测试集"。',
        bodyS: '练习题用来学，模拟考用来决定复习策略，正式考卷锁在柜子里，考前谁也不许看。<br>拖 \\(k\\) 找模拟考最好的那个，定下来了再开柜子。开过柜子又回去改 \\(k\\)，这张考卷就作废了。',
        one: '训练集学，验证集挑，测试集最后只用一次。', next: '最近邻要背下所有例子，能不能只记几个数？',
        mis: '测试错误率低就可以继续调。调过之后它就变成了验证集，需要一份新的测试集。',
        scene: '2d', view: { x: [-1.6, 17], y: [-.09, .52], free: true },
        knobs: [{ k: 'k', label: '邻居个数 k', min: 1, max: 15, step: 2, val: 1 }, { type: 'button', label: '打开测试集', on(s) { s.open = true; } }],
        draw(g, s, t) {
          g.line(0, 0, 16, 0, { c: 'mut' }); g.line(0, 0, 0, .42, { c: 'mut' });
          KS.forEach(k => g.text(k, 0, String(k), { fs: 12, c: 'mut', dy: 14, bg: false }));
          [0, .1, .2, .3, .4].forEach(v => { g.line(-.2, v, 0, v, { c: 'mut' }); g.line(0, v, 16, v, { c: 'grid' }); g.text(0, v, Math.round(v * 100) + '%', { fs: 12, c: 'mut', dx: -22, bg: false }); });
          g.text(16, 0, 'k', { fs: 14, dy: -12, bg: false }); g.text(0, .42, '错误率', { fs: 12, dx: 8, dy: -14, bg: false });
          const k = seg(t, .2, 1.8), line = (col, c, n) => { const P = KS.map((kk, i) => [kk, ERR[i][col]]).slice(0, n); if (P.length > 1) g.path(P, { c, w: 3 }); P.forEach(p => g.dot(p[0], p[1], { r: 4.5, c })); };
          const n = s.locked ? 8 : Math.round(1 + k * 7); line(0, 'blue', n); line(1, 'orange', n);
          g.text(.3, .49, '训练错误', { c: 'blue', bold: 1, align: 'left', bg: false }); g.text(6, .49, '验证错误', { c: 'orange', bold: 1, align: 'left', bg: false });
          g.line(s.k, 0, s.k, .42, { c: 'gold', dash: true, w: 2 });
          if (s.open) { const i = KS.indexOf(s.k); g.dot(s.k, ERR[i][2], { r: 8, c: 'purple', ring: 'white', w: 2 }); g.text(11.6, .49, '紫点 = 测试', { c: 'purple', bold: 1, align: 'left', bg: false }); }
        },
        info(s) { const i = KS.indexOf(s.k), e = ERR[i]; return `k = ${s.k}：训练错误 ${Math.round(e[0] * 100)}%，验证错误 <b>${Math.round(e[1] * 100)}%</b>${s.open ? `，测试错误 ${Math.round(e[2] * 100)}%` : ''}。验证错误最低的 k 是 ${BEST}。`; }
      },
      {
        sec: 'C 画直线', title: '一条直线分两类',
        why: ['最近邻每次都要和所有例子比一遍，例子一多就慢。', '换个思路：从例子里学出一条分界线，之后只要记住几个数。', '日常："身高超过 1 米 4 才能坐"就是一条分界｜工业现场：按重量和尺寸两条指标分拣，常用一条直线切开'],
        q: '能不能不背例子，只学几个数？',
        body: '<b>线性分类器</b>（linear classifier）对一个点 \\((x_1,x_2)\\) 算分数\\[s=w_1x_1+w_2x_2+b\\]\\(s>0\\) 判为杯子，否则判为盒子。\\(w_1,w_2\\) 叫<b>权重</b>，\\(b\\) 叫<b>偏置</b>，合起来是<b>参数</b>。直线 \\(s=0\\) 就是决策边界。<br>12 个例子最后只压缩成 3 个数。先拖滑块试着分开，再让电脑自己调（怎么调是第 2 章的事）。',
        bodyS: '给每个物体打分：宽一点扣几分，高一点加几分，再加一个固定分。分数为正算杯子，为负算盒子。<br>三个旋钮就是这三个打分规则。先自己拧到全对，再按按钮看电脑怎么拧。',
        one: '线性分类器：分数 = 加权和 + 偏置，看正负。', next: '直线是不是什么样的数据都能分？',
        ex: { q: '\\(w_1=-1,\\ w_2=1,\\ b=2\\)。新点（宽 9，高 12）归哪类？', s: ['\\(s=-1\\times9+1\\times12+2\\)', '\\(s=5\\)', '\\(s>0\\)'], a: '判为杯子，分数 5' },
        scene: '2d', view: { x: [2.8, 17.4], y: [1.8, 14.2] },
        knobs: [{ k: 'w1', label: '\\(w_1\\)（宽的权重）', min: -3, max: 3, step: .01, val: 1, fmt: v => fmt(v, 2) }, { k: 'w2', label: '\\(w_2\\)（高的权重）', min: -3, max: 3, step: .01, val: 1, fmt: v => fmt(v, 2) }, { k: 'b', label: '\\(b\\)', min: -30, max: 30, step: .1, val: -18, fmt: v => fmt(v, 1) }, { type: 'button', label: '电脑调 30 步', on(s) { gdLine(s, 30); } }],
        draw(g, s) {
          region(g, (x, y) => s.w1 * x + s.w2 * y + s.b > 0, { n: 60, m: 48 });
          plane(g);
          { const E = [], add = (x, y) => { if (x >= 4 - 1e-9 && x <= 17 + 1e-9 && y >= 3 - 1e-9 && y <= 13.5 + 1e-9) E.push([x, y]); }; if (Math.abs(s.w2) > 1e-6) [4, 17].forEach(x => add(x, -(s.w1 * x + s.b) / s.w2)); if (Math.abs(s.w1) > 1e-6) [3, 13.5].forEach(y => add(-(s.w2 * y + s.b) / s.w1, y)); E.sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (E.length > 1) g.line(...E[0], ...E[E.length - 1], { c: 'gold', w: 3 }); }
          PTS.forEach(p => { mark(g, p); if ((score(p, s) > 0 ? 1 : 0) !== p[2]) g.dot(p[0], p[1], { r: 13, c: 'gold', fill: 'none', ring: 'gold', w: 2.5 }); });
          legend(g, 11.5, 13.2);
        },
        info: s => `\\(s=${fmt(s.w1)}x_1${s.w2 < 0 ? '' : '+'}${fmt(s.w2)}x_2${s.b < 0 ? '' : '+'}${fmt(s.b, 1)}\\)　判错 <b class="${wrong(s) ? 'no' : 'ok'}">${wrong(s)}</b> / 12（圈出的是判错的）`
      },
      {
        sec: 'C 画直线', title: '里圈和外圈怎么分',
        g: { q: '杯口从上往下看是个圆：靠中间的点是一类，外面一圈是另一类。只用一条直线能分开它们吗？', o: ['能，直线摆斜一点就可以了', '不能，需要能弯曲的分界线', '能，例子给得再多一点就行'], a: 1, why: '里圈被外圈四面围住，任何直线的一侧都同时含有两类。换多少例子、怎么摆，都会错一大片。' },
        why: ['上一步学到的分界是一条直线。', '要看看这条直线够不够用，换一种摆法的数据来试。', '日常：打靶看离中心多远，一条直线说不清｜工业现场：缺陷区域常是一块不规则形状'],
        q: '里圈一类、外圈一类，机器怎么把它们分开？',
        body: '先让网络把输入加工成几个新数（<b>隐藏层</b>，hidden layer），再在新数上做线性分类。中间每个数都是一次加权和再过一个弯曲函数。层层叠起来的网络就是<b>神经网络</b>，层数多时叫<b>深度学习</b>。<br>下面现场训练，切换两种模型比较。<br><code>net = nn.Sequential(<br>　nn.Linear(2, 8), nn.Tanh(),<br>　nn.Linear(8, 1))</code><br>这是 PyTorch（常用的深度学习库）里同一个网络的写法。',
        bodyS: '直尺只能画直线。给机器几根可弯的铁丝，让它自己决定弯成什么样，里圈外圈就能圈开。<br>中间层就是这几根铁丝。切到"加一层"看着边界一点点弯起来，再换回"一条直线"对比。',
        one: '加中间层，机器自己造出弯曲的边界。', next: '多层网络这个想法，是什么时候出现的？',
        note: '网络的结构和训练方法在第 3、4、5 章讲清，这里只需看到"能弯"。代码里 nn.Sequential、nn.Linear、nn.Tanh 的写法按 PyTorch 官方文档核对过，本课没有运行它。',
        scene: '2d', view: { x: [-3.2, 3.2], y: [-2.6, 2.6] },
        knobs: [{ type: 'chips', k: 'm', label: '模型', opts: [['lin', '一条直线'], ['net', '加一层 8 个单元']], val: 'lin' }, { type: 'button', label: '重新训练', on(s) { s.net = null; } }],
        draw(g, s, t) {
          if (s.locked) { RING.forEach(p => g.dot(p[0], p[1], { r: 5.5, c: p[2] ? 'blue' : 'red' })); g.text(0, 2.35, '蓝 = 杯口里面　红 = 杯口外面', { bold: 1, fs: 13, bg: false }); return; }
          if (!s.net || s.netKind !== s.m) { s.net = netInit(s.m === 'net' ? 8 : 0); s.netKind = s.m; }
          if (s.net.n < 600) netTrain(s.net, 6, 1);
          const m = s.net; g.heat((x, y) => netOut(m, x, y) > .5 ? 1 : 0, { x: [-3.2, 3.2], y: [-2.6, 2.6], n: 56, m: 44, lo: 0, hi: 1, cm: k => g.mix('bg', k > .5 ? 'blue' : 'red', .24) });
          RING.forEach(p => { g.dot(p[0], p[1], { r: 5.5, c: p[2] ? 'blue' : 'red', ring: 'white', w: 1 }); });
          g.text(0, g.narrow ? 2.45 : 2.35, `已训练 ${m.n} 步　判错 ${netWrong(m)} / 80`, { bold: 1, fs: 14 });
        },
        info: s => s.locked || !s.net ? '' : `训练步数 <b>${s.net.n}</b>，80 个点里判错 <b class="${netWrong(s.net) ? 'no' : 'ok'}">${netWrong(s.net)}</b> 个。`
      },
      {
        sec: 'D 来龙去脉', title: '会学习的机器什么时候出现',
        why: ['上一步训练了一个带中间层的小网络。', '知道它的来历，能分清哪些是旧想法、哪些是新条件。', '日常：查一项技术的年头，常和听说它的时间对不上｜工业现场：选用一种方法前，先看它经过了多少检验'],
        q: '深度学习一路是怎么走到今天的？',
        body: '曲线是关注度的起伏（示意，不是统计数据）。Goodfellow 等人的书把它分成三波：二十世纪四十到六十年代（控制论、感知机），八十到九十年代（连接主义、反向传播），2006 年起的"深度学习"。<br>热度下降的原因各不相同：能做的事有限、数据和算力不够、别的方法更好用。拖滑块走过六个节点，右边画出那一步的东西。',
        bodyS: '像一条起伏的路：有人造出会调节自己的小机器，大家很兴奋；发现它做不到很多事，就冷了下去；找到训练多层的好办法，又热起来；数据和显卡够了，一路冲到今天。<br>拖滑块走一遍。',
        one: '想法很早，成功靠数据、算力和训练方法一起到位。', next: '走到今天，它都被用在哪些地方？',
        mis: '深度学习是 2012 年突然发明的。2012 年只是一次让很多人注意到的胜利，零件早已存在。',
        scene: '2d', view: { x: [0, 16], y: [0, 10] },
        knobs: [{ k: 'i', label: '节点', min: 0, max: 5, step: 1, val: 0, fmt: v => v + 1 + ' / 6' }],
        draw(g, s, t) {
          const X = y => .7 + (y - 1945) / 78 * 9.6, heat = y => 1.6 + 3.6 * Math.exp(-(((y - 1961) / 9) ** 2)) + 4 * Math.exp(-(((y - 1990) / 7.5) ** 2)) + 6 * LA.sigmoid((y - 2011) / 2.4);
          g.line(.5, 1, 10.6, 1, { c: 'mut', w: 1.5 }); g.line(.5, 1, .5, 8.8, { c: 'mut', w: 1.5 });
          g.text(.5, 9.4, '关注度（示意）', { fs: 12, c: 'mut', align: 'left', bg: false });
          [1960, 1980, 2000, 2020].forEach(y => { g.line(X(y), 1, X(y), .85, { c: 'mut' }); g.text(X(y), 1, String(y), { fs: 12, c: 'mut', dy: 15, bg: false }); });
          const end = 1945 + 78 * seg(t, .1, 2); g.path(range(120, i => { const y = 1945 + (end - 1945) * i / 119; return [X(y), heat(y)]; }), { c: 'blue', w: 3 });
          [['第一波', 1954, 6.4], ['第二波', 1990, 7.0], ['第三波', 2012, 8.9]].forEach(([n, y, h]) => g.text(X(y), h, n, { fs: 13, bold: 1, c: 'mut', bg: false }));
          EVENTS.forEach(([y], i) => { const on = i === s.i; g.dot(X(y), heat(y), { r: on ? 9 : 5, c: on ? 'gold' : 'ink', ring: on ? 'white' : null }); });
          /* 右侧小图：拖到哪个节点画哪个东西 */
          g.rect(11, 1, 4.8, 7.8, { fill: 'panel', c: 'gold', w: 2 });
          const [yr, name] = EVENTS[s.i], cx = 13.4;
          g.text(cx, 8.1, String(yr), { fs: 18, bold: 1, c: 'gold', bg: false }); g.text(cx, 1.7, name, { fs: 14, bold: 1, bg: false });
          const node = (x, y, c) => g.dot(x, y, { r: 9, c: c || 'blue', ring: 'white', w: 1.5 }), edge = (p, q, c) => g.line(p[0], p[1], q[0], q[1], { c: c || 'mut', w: 2 });
          if (s.i === 0) { const I = [[11.9, 6.3], [11.9, 4.8], [11.9, 3.3]], o = [14.2, 4.8]; I.forEach(p => edge(p, o)); I.forEach(p => node(...p)); node(...o, 'gold'); g.arrow(14.5, 4.8, 15.5, 4.8, { c: 'ink' }); }
          if (s.i === 1) { [[12.3, 5.9, 1], [14.5, 5.9, 0], [12.3, 3.4, 0], [14.5, 3.4, 1]].forEach(([x, y, k]) => node(x, y, k ? 'blue' : 'red')); g.line(11.5, 3.0, 15.3, 5.4, { c: 'ink', w: 2, dash: true }); g.text(cx, 7.0, '一条线分不开', { fs: 12, c: 'mut', bg: false }); }
          if (s.i === 2) { const L1 = [[11.7, 6], [11.7, 3.6]], L2 = [[13.2, 6.5], [13.2, 4.8], [13.2, 3.1]], o = [14.9, 4.8]; L1.forEach(p => L2.forEach(q => edge(p, q))); L2.forEach(q => edge(q, o)); [...L1, ...L2].forEach(p => node(...p)); node(...o, 'gold'); g.arrow(15.1, 2.7, 11.6, 2.7, { c: 'red', w: 3 }); g.text(cx, 7.4, '误差往回传', { fs: 12, c: 'red', bg: false }); }
          if (s.i === 3) { const D = ['01111110', '00000010', '00000100', '00001000', '00010000', '00100000', '00100000', '00000000']; D.forEach((r, j) => [...r].forEach((v, i) => g.rect(11.85 + i * .39, 6.7 - j * .5, .39, .5, { fill: v === '1' ? 'ink' : 'bg', c: 'line', w: .5, r: 0 }))); }
          if (s.i === 4) { L.pix(g, IMG, 11.4, 6.8, .14, { frame: true }); g.rect(14, 4.6, 1.5, 1.6, { fill: 'green', fa: .4, c: 'green', w: 2 }); [0, 1, 2, 3].forEach(k => { g.line(14 + .3 * k + .3, 6.2, 14 + .3 * k + .3, 6.6, { c: 'green' }); g.line(14 + .3 * k + .3, 4.6, 14 + .3 * k + .3, 4.2, { c: 'green' }); }); g.text(14.75, 5.4, 'GPU', { fs: 13, bold: 1, bg: false }); g.arrow(13.7, 5.6, 14, 5.6, { c: 'ink' }); g.text(cx, 3, '照片 + 显卡', { fs: 12, c: 'mut', bg: false }); }
          if (s.i === 5) { const W = ['把', '杯子', '递给', '我'], xs = [11.7, 12.8, 14.1, 15.2]; [[0, 1, 1], [1, 2, 4], [2, 3, 2], [1, 3, 1.5]].forEach(([i, j, w]) => g.curve([xs[i], 4], [xs[i], 4 + 1.1 * (j - i) + .8], [xs[j], 4 + 1.1 * (j - i) + .8], [xs[j], 4], { c: 'purple', w })); W.forEach((w, i) => g.text(xs[i], 3.6, w, { fs: 14, bold: 1 })); }
        },
        info: s => `<b>${EVENTS[s.i][0]}　${EVENTS[s.i][1]}</b><br>${EVENTS[s.i][2]}`
      },
      {
        sec: 'D 来龙去脉', title: '今天它都在做什么',
        why: ['历史走到现在，它的应用远不止认数字。', '看清输入和输出分别是什么，就能认出新任务属于哪一类。', '日常：人脸解锁、语音转文字、拍照翻译｜工业现场：缺陷检测、仓库分拣、机械臂抓取'],
        q: '学会认图之后，机器人还能做什么？',
        body: '多数应用是同一件事：<b>把一串数变成另一串数</b>，中间的函数从数据里学。<br>机器人认杯子这条线：<b>分类</b>（这是什么）→ <b>检测</b>（在图里哪儿）→ <b>分割</b>（哪些像素是它）→ <b>抓取点</b>（手放哪儿）。这门课从第 2 章走到第 14 章，逐个补齐这些零件。切换下面的按钮看每种任务的进和出。',
        bodyS: '同一台"学习机器"，换一种答案就能干别的活：回答名字、画个框、给每个像素涂色、指一个抓的位置。<br>切换按钮，看左边进去的一样，右边出来的不一样。',
        one: '应用的差别主要在输入和输出是什么。', next: '下一章：用概率把"分得对"说清楚，从直线开始训练。',
        scene: '2d', view: { x: [-.3, 22.3], y: [-.6, 10.2] },
        knobs: [{ type: 'chips', k: 'task', label: '任务', opts: [['cls', '分类'], ['det', '检测'], ['seg', '分割'], ['grasp', '抓取点'], ['speech', '语音转文字']], val: 'cls' }],
        draw(g, s, t) {
          const c = .5, k = seg(t, .4, 1.6);
          if (s.task === 'speech') { g.path(range(120, i => [i * 8 / 119, 4.6 + 2.4 * Math.sin(i * .5) * Math.sin(i * .07 + .3)]), { c: 'blue', w: 2 }); g.text(4, 8.6, '一段声音（一串数）', { bold: 1 }); }
          else { L.pix(g, IMG, 0, 8.6, c, { frame: true }); g.text(4, 8.6, '照片', { dy: -10, bold: 1 }); }
          g.arrow(8.6, 4.6, 10.2, 4.6, { c: 'mut', w: 3 }); g.box(11.8, 4.6, 3, 2.4, '网络', { fill: 'purple', fa: .2, c: 'purple' }); g.arrow(13.4, 4.6, 14.8, 4.6, { c: 'mut', w: 3, a: k });
          const x0 = 15;
          if (s.task === 'cls') { g.text(18.6, 4.6, '杯子', { fs: 24, bold: 1, a: k }); g.text(18.6, 3, '一个类别', { fs: 13, c: 'mut', a: k }); }
          if (s.task === 'speech') { g.text(18.6, 4.6, '把杯子递给我', { fs: 17, bold: 1, a: k }); g.text(18.6, 3, '一串文字', { fs: 13, c: 'mut', a: k }); }
          if (s.task === 'det' || s.task === 'seg' || s.task === 'grasp') {
            const c2 = .44;
            L.pix(g, IMG, x0, 8.6, c2, { frame: true });
            if (s.task === 'det') { g.rect(x0 + 4 * c2, 8.6 - 13 * c2, 9 * c2, 9 * c2, { c: 'green', w: 3, a: k }); g.text(x0 + 8.5 * c2, 8.6 - 4 * c2, '杯子', { dy: -10, c: 'green', bold: 1, a: k }); }
            if (s.task === 'seg') for (let y = 4; y <= 12; y++) for (let x = 4; x <= 12; x++) if (IMG[y][x] > 140) g.rect(x0 + x * c2, 8.6 - (y + 1) * c2, c2, c2, { fill: 'green', fa: .65 * k, c: null, r: 0 });
            if (s.task === 'grasp') { g.dot(x0 + 11.5 * c2, 8.6 - 8.5 * c2, { r: 8, c: 'gold', ring: 'white', w: 2, a: k }); g.arrow(x0 + 15.5 * c2, 8.6 - 8.5 * c2, x0 + 12.4 * c2, 8.6 - 8.5 * c2, { c: 'gold', w: 3, a: k }); }
            g.text(x0 + 8 * c2, 1.4, { det: '框（示意）', seg: '每个像素（示意）', grasp: '抓取位置（示意）' }[s.task], { dy: 16, fs: 13, c: 'mut', a: k });
          }
        },
        info: s => ({ cls: '输入：像素数字；输出：一个类别。第 2–10 章。', det: '输入：像素数字；输出：框的位置和类别。第 11 章。', seg: '输入：像素数字；输出：每个像素的类别。第 11 章。', grasp: '输入：像素数字；输出：抓取位置。第 14 章综合时用到。', speech: '输入：声音信号；输出：文字。序列模型见第 12、13 章。' })[s.task]
      }
    ],
    quiz: [
      { q: '一张 100×100 的彩色图（三个通道）一共有多少个数？', o: ['10 000 个', '30 000 个', '300 个', '100 000 个'], a: 1, e: '每个通道 \\(100\\times100=10000\\) 个数，红绿蓝三个通道就是 30000 个。只算一个通道会少三分之二。' },
      { q: '在原图和平移 1 格的图上逐格比较像素值，为什么认杯子不靠谱？', o: ['平移后杯子的形状变了', '平移后几乎每格的数都不同', '平移后图变小了、丢了信息', '平移后像素值超出了范围'], a: 1, e: '形状和大小没变，像素值仍在 0 到 255 之间。问题在于每个格子换上了邻居的值，逐格比较差别很大。' },
      { q: 'k-NN 里把 \\(k\\) 从 1 调到很大，决策边界一般会怎样？', o: ['变得更曲折、孤岛更多', '几乎不变，只是算得慢', '变得更平滑，细节减少', '变成一条笔直的分界线'], a: 2, e: '更多邻居投票，个别噪声点的影响被平均掉，边界平滑。平滑不等于笔直：它仍可以是弯的。\\(k\\) 过大时少数类会被淹没。' },
      { q: '挑超参数时，应该看哪一份数据上的成绩？', o: ['训练集', '测试集', '全部数据', '验证集'], a: 3, e: '训练集上 \\(k=1\\) 总是全对，挑不出好坏。测试集留到最后只用一次。验证集正是用来挑超参数的。' },
      { q: '线性分类器 \\(s=-x_1+x_2+2\\)，\\(s>0\\) 判为杯子。点 (13, 6) 判为哪类？', o: ['盒子，因为分数是 −5', '杯子，因为分数是 21', '盒子，因为分数是 −7', '杯子，因为分数是 9'], a: 0, e: '\\(s=-13+6+2=-5<0\\)，判为盒子。−7 是漏加了偏置 2 的结果。' },
      { q: '下面哪一项更像深度学习区别于"手工挑特征 + 线性分类"的地方？', o: ['它用不着任何训练数据', '中间的特征也由数据学出', '它只能用在图像数据上', '它的参数比例子个数要少'], a: 1, e: '多层网络的中间层自己学出有用的数。它照样需要数据，还能用在语音和文字上；参数个数不一定比例子少。' },
      { q: '会按例子调整的机器早在二十世纪中叶就有了。为什么图像识别到 2012 年前后才大幅领先？', o: ['多层网络的训练方法到那时才被提出', '新的数学理论出现，算力关系并不大', '大数据、显卡算力和训练办法凑齐了', '卷积网络到那一年才第一次用来认图'], a: 2, e: '感知机 1958 年就发表了，多层网络的训练方法在 1980 年代已广为人知。缺的是足够多带标签的图、足够快的显卡和让深网络训得动的办法。' }
    ],
    drills: [
      { q: '一张 640×480 的彩色照片有多少个数？改成灰度图后剩多少个？', en: 'A color photo has 640 x 480 pixels with three channels. How many numbers does it contain? How many remain after converting it to grayscale?', s: ['像素数：\\(640\\times480=307200\\)', '彩色有三个通道：\\(307200\\times3=921600\\)', '灰度图只有一个通道'], a: '彩色 921600 个，灰度 307200 个' },
      { q: '训练点：A(2, 3) 是杯子，B(6, 4) 是盒子，C(3, 7) 是杯子。新点 (5, 5)，分别用 1-NN 和 3-NN 分类。', en: 'Training points: A(2,3) is a cup, B(6,4) is a box, C(3,7) is a cup. Classify the query point (5,5) with 1-NN and with 3-NN.', s: ['到 A 的距离平方：\\(9+4=13\\)', '到 B：\\(1+1=2\\)', '到 C：\\(4+4=8\\)', '1-NN 取最近的 B；3-NN 三个都投票，杯子两票、盒子一票'], a: '1-NN：盒子。3-NN：杯子' },
      { q: '1000 张图按 70% / 15% / 15% 分成训练、验证、测试集。验证集上试了三个 k：k=1 错 24 张，k=5 错 15 张，k=15 错 21 张。三份各几张？选哪个 k，它的验证错误率是多少？', en: 'Split 1000 images into training, validation and test sets with ratio 70/15/15. On the validation set, k=1 makes 24 errors, k=5 makes 15 errors and k=15 makes 21 errors. Give the three set sizes, the chosen k and its validation error rate.', s: ['训练 700，验证 150，测试 150', '验证错误最少的是 k=5', '错误率 \\(15/150=0.1\\)'], a: '700 / 150 / 150；选 k=5，验证错误率 10%。测试集此时还没动过' },
      { q: '线性分类器 \\(w_1=-1,\\ w_2=1,\\ b=2\\)，\\(s>0\\) 判杯子。三个点 (6, 9)、(13, 6)、(10, 9)，真实标签依次是杯子、盒子、盒子。判错几个？', en: 'A linear classifier has w1 = -1, w2 = 1, b = 2 and predicts "cup" if s > 0. Points (6,9), (13,6), (10,9) have true labels cup, box, box. How many points are misclassified?', s: ['(6, 9)：\\(s=-6+9+2=5\\)，判杯子，对', '(13, 6)：\\(s=-13+6+2=-5\\)，判盒子，对', '(10, 9)：\\(s=-10+9+2=1\\)，判杯子，但它是盒子'], a: '判错 1 个：(10, 9)' }
    ],
    summary: [
      { t: '图是数字', d: '高 × 宽 × 通道个数', f: 'N=H\\times W\\times C' },
      { t: '规则不够', d: '位置和灯光一变，数字大变', f: '\\text{写下的规则}\\ne\\text{全部情况}' },
      { t: '最近邻', d: '取最近例子的标签；k 个投票', f: 'd^2=\\sum_i(q_i-p_i)^2' },
      { t: '三份数据', d: '训练学、验证挑、测试只用一次', f: '\\text{train}\\,/\\,\\text{val}\\,/\\,\\text{test}' },
      { t: '线性分类', d: '分数正负决定类别', f: 's=w_1x_1+w_2x_2+b' },
      { t: '深度学习', d: '多层网络，特征也从数据学', f: '\\text{pixels}\\to\\text{features}\\to\\text{class}' }
    ],
    read: [
      { b: 'goodfellow', s: '第 1 章 1.2 节', t: '读三波起落的经过，对照第 11 步' },
      { b: 'd2l', s: '第 1 章', t: '看它用什么例子解释"从数据里学"' }
    ]
  });
})();
