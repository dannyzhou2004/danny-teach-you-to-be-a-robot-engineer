/* IN2346 第 9 章：卷积 */
(function () {
  const { fmt, clamp, range, rng } = LA, L = LIB_in2346;
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };
  const neg = v => String(v).replace('-', '−');

  const KER = {
    v: { name: '竖边', k: [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], div: 3 },
    h: { name: '横边', k: [[-1, -1, -1], [0, 0, 0], [1, 1, 1]], div: 3 },
    avg: { name: '平均', k: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], div: 9 }
  };
  /* 不补边、步幅 1 的二维"卷积"（和深度学习库一样不翻转） */
  const conv = (M, K) => range(M.length - K.length + 1, j => range(M[0].length - K[0].length + 1, i => K.reduce((s, r, y) => s + r.reduce((t, w, x) => t + w * M[j + y][i + x], 0), 0)));
  /* 左暗右亮的 6×6 */
  const STEP = range(6, () => [0, 0, 0, 1, 1, 1]);
  const CUPF = L.image().map(r => r.map(v => v / 255));

  const cellNum = (g, x, y, c, v, o = {}) => { g.rect(x, y - c, c * .96, c * .96, { fill: o.fill || 'panel', fa: o.fa == null ? 1 : o.fa, c: o.c || 'line', w: o.w || 1.2, r: 2 }); if (v != null) g.text(x + c / 2, y - c / 2, neg(v), { fs: o.fs || 13, bold: 1, bg: false, c: o.tc || 'ink' }); };
  const grid = (g, M, x, y, c, o = {}) => M.forEach((r, j) => r.forEach((v, i) => cellNum(g, x + i * c, y - j * c, c, o.blank && o.blank(i, j) ? null : v, o.style ? o.style(v, i, j) : {})));
  /* 有正负的响应图：正偏蓝，负偏红 */
  const signed = (g, M, x, y, c, max) => M.forEach((r, j) => r.forEach((v, i) => g.rect(x + i * c, y - (j + 1) * c, c * 1.03, c * 1.03, { fill: g.mix('bg', v > 0 ? 'blue' : 'red', clamp(Math.abs(v) / max, 0, 1)), c: null, r: 0, fa: 1 })));

  /* 通道示例 */
  const PATCH = [[[1, 0, 1], [0, 1, 0], [1, 0, 1]], [[0, 1, 0], [1, 1, 1], [0, 1, 0]], [[1, 1, 0], [0, 0, 0], [0, 1, 1]]];
  const WT = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]]];
  const chSum = c => PATCH[c].reduce((s, r, j) => s + r.reduce((t, v, i) => t + v * WT[c][j][i], 0), 0);

  const outSize = (W, K, P, S) => Math.floor((W - K + 2 * P) / S) + 1;
  const POOL = [[1, 3, 2, 0], [5, 7, 1, 1], [0, 2, 9, 4], [4, 2, 3, 8]];
  const pool = kind => range(2, j => range(2, i => { const v = [POOL[2 * j][2 * i], POOL[2 * j][2 * i + 1], POOL[2 * j + 1][2 * i], POOL[2 * j + 1][2 * i + 1]]; return kind === 'max' ? Math.max(...v) : v.reduce((a, b) => a + b, 0) / 4; }));
  /* 感受野 */
  const rf = (n, s) => { let r = 1, jump = 1; for (let k = 0; k < n; k++) { r += 2 * jump; jump *= s; } return r; };

  /* 现场训练：从样例里学出一个 3×3 滤波器 */
  const TARGET = conv(CUPF, KER.v.k);
  const fitInit = () => ({ w: range(3, j => range(3, i => rng(20 + 3 * j + i).n(0, .1))), t: 0, c: [] });
  const fitErr = w => { const o = conv(CUPF, w); let s = 0, n = 0; o.forEach((r, j) => r.forEach((v, i) => { s += (v - TARGET[j][i]) ** 2; n++; })); return s / n; };
  const fitStep = (m, lr) => {
    const o = conv(CUPF, m.w), N = o.length * o[0].length, gr = range(3, () => [0, 0, 0]);
    o.forEach((r, j) => r.forEach((v, i) => { const d = 2 * (v - TARGET[j][i]) / N; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) gr[y][x] += d * CUPF[j + y][i + x]; }));
    m.w = m.w.map((r, y) => r.map((v, x) => v - lr * gr[y][x])); m.t++;
  };

  RCI.chapter(9, {
    title: '卷积', en: 'Convolutions',
    intro: {
      need: '第 3 章的全连接层和参数个数。学完本章，机器人看图时能在任何位置用同一套本领认边缘和纹理，参数还少得多。',
      goals: ['算出全连接层处理图片要多少参数', '手算一次卷积', '用公式算输出尺寸和参数量', '解释池化和感受野', '说明滤波器的数是学出来的']
    },
    steps: [
      {
        sec: 'A 动机', title: '一张图接全连接',
        g: { q: '一张 200×200 的彩色照片接一个 1000 个单元的全连接层，大约有多少个参数？', o: ['约 1.2 亿个', '约 12 万个', '约 4000 个'], a: 0, why: '输入是 200×200×3 = 12 万个数，每个单元都要连全部输入，乘 1000 约 1.2 亿。' },
        why: ['机器人要看的是整张照片，不是几个数。', '接法不同，要学的数差别很大，得先算清楚。', '日常：给照片上每个点单独请一位看守｜工业现场：换高分辨率相机前，要先算模型有多大'],
        q: '图片直接接全连接层，有什么问题？',
        body: '全连接层对每个像素、每个单元单独配一个权重。两个后果：参数太多；同一个杯子挪几格，用到的是另一批权重，要重新学。图片有两个可以利用的特点：有用的模式（边、角）是<b>局部</b>的；同一种模式可能出现在<b>任何位置</b>。拖动分辨率看参数量。',
        bodyS: '找图里的杯子把手，只需看巴掌大一块；而且左上角的把手和右下角的把手长得一样。可全连接层偏要在每个位置各学一遍。',
        one: '全连接看图：参数太多，位置一变就要重学。', next: '能不能用一小块权重，在整张图上滑着用？',
        ex: { q: '28×28 灰度图接 100 个单元的全连接层，参数个数（含偏置）？', s: ['输入 784', '\\(784\\times100+100\\)'], a: '78500' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'side', label: '图片边长（像素）', min: 50, max: 400, step: 50, val: 200 }],
        draw(g, s) {
          const side = 1.5 + s.side / 400 * 4.5;
          g.rect(1.2, 2.4, side, side, { fill: 'blue', fa: .25, c: 'blue', w: 2, r: 4 }); g.text(1.2 + side / 2, 1.4, `${s.side}×${s.side}×3`, { bold: 1 });
          range(6, i => g.dot(9.5, 2.6 + i * 1.1, { r: 8, c: 'purple', ring: 'white', w: 1 })); g.text(9.5, 1.4, '1000 个单元', { bold: 1 });
          range(6, i => range(5, j => g.line(1.2 + side, 2.4 + side * j / 4, 9.3, 2.6 + i * 1.1, { c: 'line', w: .8 })));
          g.text(12.6, 5.4, s.locked ? '参数个数：？' : `${fmt(s.side * s.side * 3 * 1000 / 1e8, 2)} 亿\n个权重`, { bold: 1, fs: 19 });
        },
        info: s => s.locked ? '' : `输入 ${(s.side * s.side * 3).toLocaleString('en-US')} 个数`
      },
      {
        sec: 'B 卷积', title: '一小块权重滑过去',
        why: ['边缘这种小模式只要看一小块就能认。', '这一步是考试手算卷积的全部内容。', '日常：拿放大镜一格一格扫过纸面｜工业现场：检测头沿工件表面逐段扫描'],
        q: '卷积的一个输出数是怎么算出来的？',
        body: '取一小块权重叫<b>滤波器</b>（filter，也叫卷积核）。盖在图的某处，对应位置相乘再全部相加，得到输出图上的一个数；然后挪一格再算。<br>深度学习库里实际做的是不翻转的"互相关"，习惯上仍叫卷积。这里图左半是 0、右半是 1，滤波器右列减左列。拖动窗口位置。',
        bodyS: '一张小模板在图上挨个位置比对：每到一处，逐格相乘加总，分数写在另一张表上。分高说明这里像模板。',
        one: '卷积：对应相乘再求和，滑过整张图。', next: '换一组权重，能认出别的东西吗？',
        ex: { q: '图块 \\(\\begin{bmatrix}1&2\\\\3&4\\end{bmatrix}\\)，滤波器 \\(\\begin{bmatrix}1&0\\\\0&-1\\end{bmatrix}\\)。输出？', s: ['\\(1\\times1+2\\times0+3\\times0+4\\times(-1)\\)'], a: '−3' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'i', label: '窗口往右', min: 0, max: 3, step: 1, val: 1 }, { k: 'j', label: '窗口往下', min: 0, max: 3, step: 1, val: 0 }],
        draw(g, s) {
          const c = .9, K = KER.v.k, O = conv(STEP, K);
          g.text(3.7, 9.4, '输入 6×6', { bold: 1 }); grid(g, STEP, 1, 8.6, c, { style: (v, i, j) => ({ fill: i >= s.i && i < s.i + 3 && j >= s.j && j < s.j + 3 ? 'gold' : v ? 'blue' : 'panel', fa: i >= s.i && i < s.i + 3 && j >= s.j && j < s.j + 3 ? .4 : v ? .45 : 1 }) });
          g.text(8.3, 9.4, '滤波器', { bold: 1 }); grid(g, K, 7, 8.6, c);
          g.text(12.2, 9.4, '输出 4×4', { bold: 1 }); grid(g, O, 10.4, 8.6, c, { blank: (i, j) => j > s.j || (j === s.j && i > s.i), style: (v, i, j) => i === s.i && j === s.j ? { fill: 'gold', fa: .5, c: 'gold', w: 2.5 } : {} });
          g.text(7.3, 1.8, `右列之和 − 左列之和 = ${neg(O[s.j][s.i])}`, { bold: 1, fs: 18 });
        },
        info: s => `这个位置的输出 <b>${conv(STEP, KER.v.k)[s.j][s.i]}</b>`
      },
      {
        sec: 'B 卷积', title: '换一组权重',
        why: ['不同的权重挑出不同的模式。', '网络里这些权重不是人写的，是训练学出来的。', '日常：戴不同颜色的滤光片看到不同东西｜工业现场：换检测模板查不同缺陷'],
        q: '滤波器的数不同，输出图有什么不同？',
        body: '右列减左列的滤波器在左右有亮度差处响应大，挑出<b>竖直边缘</b>；下行减上行挑出水平边缘；全是 1 再除以 9 是模糊。均匀的区域里正负相消，边缘滤波器输出接近 0。切换看杯子图的响应（蓝为正，红为负）。这些是人工设计的例子，网络会自己学出合适的数。',
        bodyS: '同一张照片，用"找竖线"的眼睛看只剩左右轮廓，用"找横线"的眼睛看只剩上下沿，用"眯眼"看就糊成一片。',
        one: '每个滤波器挑一种局部模式。', next: '彩色图有三层，滤波器怎么办？',
        ex: { q: '一片灰度全是 7 的区域，竖直边缘滤波器的输出？', s: ['右列之和 21，左列之和 21'], a: '0' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'f', label: '滤波器', opts: [['v', '竖边'], ['h', '横边'], ['avg', '平均']], val: 'v' }],
        draw(g, s) {
          const K = KER[s.f], O = conv(CUPF, K.k).map(r => r.map(v => v / K.div));
          g.text(2.9, 9.2, '输入', { bold: 1 }); L.pix(g, CUPF.map(r => r.map(v => Math.round(v * 255))), .6, 8.5, .29, {});
          g.text(11.3, 9.2, '输出', { bold: 1 });
          if (s.f === 'avg') L.pix(g, O.map(r => r.map(v => Math.round(v * 255))), 9.2, 8.5, .31, {}); else signed(g, O, 9.2, 8.5, .31, .5);
          g.text(7, 8.2, '滤波器', { bold: 1 }); grid(g, K.k, 5.9, 7.6, .75);
          if (s.f === 'avg') g.text(7, 4.8, '÷ 9', { bold: 1 });
        },
        info: s => `${KER[s.f].name}滤波器：${s.f === 'avg' ? '每点换成周围 9 点的平均' : '亮度在一个方向上变化处响应大'}`
      },
      {
        sec: 'B 卷积', title: '彩色图有三层',
        why: ['输入通常不止一层：彩色图 3 层，中间层几十上百层。', '滤波器要同时看所有层。', '日常：判断水果熟没熟要综合颜色和纹理｜工业现场：融合多路传感器得到一个判断'],
        q: '多通道输入上，一个滤波器长什么样？',
        body: '输入的每一层叫一个<b>通道</b>（channel）。滤波器的深度等于输入通道数：\\(K\\times K\\times C_{in}\\)。每个通道对应相乘求和，三个结果再加起来，加一个偏置，得到输出的<b>一个</b>数。所以一个滤波器产出一层输出；用 \\(C_{out}\\) 个滤波器就得到 \\(C_{out}\\) 层。切换看各通道的贡献。',
        bodyS: '三位检查员各看红、绿、蓝一层，各打一个分，加起来是这一处的总分。想同时查多种东西，就请多组检查员。',
        one: '一个滤波器跨全部通道，输出一层。', next: '窗口挪几格、边上怎么办，会改变输出大小。',
        ex: { q: '输入 64 个通道，用 128 个 3×3 滤波器。每个滤波器有多少个权重？输出几层？', s: ['\\(3\\times3\\times64\\)'], a: '576 个（另加 1 个偏置）；输出 128 层' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'ch', label: '看哪个通道', opts: [[0, '红'], [1, '绿'], [2, '蓝']], val: 0 }],
        draw(g, s) {
          const c = .85, col = ['red', 'green', 'blue'][s.ch];
          g.text(2.3, 9.4, '这一处的图块', { bold: 1 }); grid(g, PATCH[s.ch], 1, 8.6, c, { style: v => ({ fill: col, fa: v ? .5 : .08 }) });
          g.text(7.3, 9.4, '滤波器对应层', { bold: 1 }); grid(g, WT[s.ch], 6, 8.6, c);
          g.text(12, 7.4, `本通道\n${neg(chSum(s.ch))}`, { bold: 1, fs: 20, c: col });
          g.text(7.3, 3.6, `三通道相加：${[0, 1, 2].map(k => neg(chSum(k))).join(' + ')} = ${chSum(0) + chSum(1) + chSum(2)}`, { bold: 1, fs: 17 });
          g.text(7.3, 2, '再加偏置 b = 0，得到输出的一个数', { c: 'mut' });
        },
        info: s => `${['红', '绿', '蓝'][s.ch]}通道：对应相乘求和 = ${chSum(s.ch)}`
      },
      {
        sec: 'C 形状', title: '输出有多大',
        g: { q: '7×7 的图用 3×3 滤波器，步幅 1、不补边。输出是几乘几？', o: ['5×5', '7×7', '3×3'], a: 0, why: '窗口在一行上只有 5 个合法起点：(7−3)/1+1 = 5。' },
        why: ['层层卷积，尺寸会变，得心里有数。', '考试几乎必考这个公式。', '日常：3 格宽的尺子在 7 格纸上能放几个位置｜工业现场：相机视场决定能扫几个位置'],
        q: '步幅和补边怎样决定输出大小？',
        body: '<b>步幅</b>（stride）\\(S\\)：窗口每次挪几格。<b>补边</b>（padding）\\(P\\)：图外面补一圈 \\(P\\) 格 0。输出边长\\[\\Big\\lfloor\\frac{W-K+2P}{S}\\Big\\rfloor+1\\]\\(\\lfloor\\ \\rfloor\\) 是向下取整。例 \\(W=7,K=3,P=1,S=1\\)：\\((7-3+2)/1+1=7\\)，大小不变。切换 \\(P,S\\)，拖窗口看它走过的位置。',
        bodyS: '能放几个位置，就得几个输出。纸边补一圈空白，能放的位置就多；每次跳两格，位置就少一半左右。',
        one: '输出边长 = ⌊(W−K+2P)/S⌋+1。', next: '这样一层有多少要学的数？',
        ex: { q: '\\(W=32,K=5,P=0,S=1\\)，输出边长？\\(S=2,P=2\\) 呢？', s: ['\\((32-5)+1=28\\)', '\\(\\lfloor(32-5+4)/2\\rfloor+1=\\lfloor15.5\\rfloor+1\\)'], a: '28 和 16' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'P', label: '补边 P', opts: [[0, '0'], [1, '1']], val: 0 }, { type: 'chips', k: 'S', label: '步幅 S', opts: [[1, '1'], [2, '2']], val: 1 }, { k: 'pos', label: '第几个位置', min: 1, max: 7, step: 1, val: 1 }],
        draw(g, s) {
          const W = 7, K = 3, c = .8, T = W + 2 * s.P, x0 = 4.8 - T * c / 2, y0 = 5 + T * c / 2;
          const n = outSize(W, K, s.P, s.S), at = Math.min(s.pos, n) - 1;
          range(T, j => range(T, i => { const pad = i < s.P || j < s.P || i >= T - s.P || j >= T - s.P; cellNum(g, x0 + i * c, y0 - j * c, c, pad ? 0 : null, pad ? { fill: 'bg', tc: 'mut', fs: 11 } : { fill: 'blue', fa: .25 }); }));
          g.rect(x0 + at * s.S * c, y0 - K * c, K * c, K * c, { c: 'gold', w: 4, r: 3 });
          if (s.locked) { g.text(11.6, 5, '输出几乘几？', { bold: 1, fs: 20 }); return; }
          const oc = Math.min(.8, 5 / n), ox = 11.4 - n * oc / 2, oy = 5 + n * oc / 2;
          g.text(11.4, oy + .7, `输出 ${n}×${n}`, { bold: 1, fs: 17 });
          range(n, j => range(n, i => cellNum(g, ox + i * oc, oy - j * oc, oc, null, j === 0 && i === at ? { fill: 'gold', fa: .6 } : {})));
        },
        info: s => s.locked ? '' : `(7 − 3 + 2×${s.P}) / ${s.S} 向下取整 + 1 = <b>${outSize(7, 3, s.P, s.S)}</b>`
      },
      {
        sec: 'C 形状', title: '数一数卷积层的参数',
        g: { q: '输入是 3 个通道，用 32 个 3×3 滤波器，每个带一个偏置。一共多少个参数？', o: ['896 个', '288 个', '约 12 万个'], a: 0, why: '每个滤波器 3×3×3 = 27 个权重加 1 个偏置，28×32 = 896。' },
        why: ['参数量是卷积省在哪里的直接证据。', '考试常让你数。', '日常：一套模板反复用，不用每个位置抄一份｜工业现场：模型要装进机载芯片'],
        q: '卷积层有多少个参数？和图片多大有关吗？',
        body: '一层的参数是\\[(K\\cdot K\\cdot C_{in}+1)\\cdot C_{out}\\]因为同一个滤波器在所有位置<b>共享权重</b>，参数量和图片的宽高<b>无关</b>。例：\\(K=3,C_{in}=16,C_{out}=32\\)：\\((144+1)\\times32=4640\\)。切换滤波器大小和通道数。',
        bodyS: '全连接给每个位置配专人；卷积只培训几位检查员，让他们走遍全图。照片变大，检查员人数不变，只是多走几步。',
        one: '卷积参数 = (K²·C入+1)·C出，和图大小无关。', next: '输出图还是很大，怎样缩小？',
        ex: { q: '\\(5\\times5\\) 滤波器，输入 6 通道，输出 16 通道。参数个数？', s: ['每个 \\(25\\times6+1=151\\)', '\\(151\\times16\\)'], a: '2416' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'K', label: '滤波器 K', opts: [[3, '3'], [5, '5'], [7, '7']], val: 3 }, { type: 'chips', k: 'ci', label: '输入通道', opts: [[3, '3'], [16, '16'], [64, '64']], val: 3 }, { type: 'chips', k: 'co', label: '滤波器个数', opts: [[32, '32'], [64, '64']], val: 32 }],
        draw(g, s) {
          const d = Math.min(5, Math.log2(s.ci) * .55 + .4);
          range(Math.round(d / .35), i => g.rect(1.4 + i * .18, 3.2 + i * .18, s.K * .55, s.K * .55, { fill: 'purple', fa: .25, c: 'purple', r: 3 }));
          g.text(3.6, 1.8, `一个滤波器 ${s.K}×${s.K}×${s.ci}`, { bold: 1 }); g.text(3.6, 9.2, `共 ${s.co} 个`, { bold: 1 });
          g.text(10.6, 5.6, s.locked ? '参数个数：？' : `(${s.K * s.K * s.ci} + 1) × ${s.co}\n= ${((s.K * s.K * s.ci + 1) * s.co).toLocaleString('en-US')}`, { bold: 1, fs: 22 });
        },
        info: s => s.locked ? '' : `参数 <b>${((s.K * s.K * s.ci + 1) * s.co).toLocaleString('en-US')}</b>，图片放大它也不变`
      },
      {
        sec: 'C 形状', title: '池化：缩小一半',
        why: ['后面的层要看更大范围，又不想算量太大。', '小范围里挪动一点，结果还能保持。', '日常：看地图时缩小一级，只留主要信息｜工业现场：降采样后再处理节省算力'],
        q: '池化做什么？',
        body: '<b>池化</b>（pooling）：把图分成小块，每块只留一个数。<b>最大池化</b>取最大值，<b>平均池化</b>取平均。常用 2×2、步幅 2：宽高各减半，通道数不变，<b>没有要学的参数</b>。在一块内部挪动最大值，输出不变，带来一点平移不敏感。切换看两种结果。<br><code>nn.MaxPool2d(2)</code>',
        bodyS: '每四个人选一个代表：要么选最突出的那个，要么取四人平均意见。队伍一下缩成四分之一。',
        one: '池化缩小尺寸，没有参数。', next: '层层叠起来，最后一层的一个数能看到多大范围？',
        ex: { q: '2×2 块 \\((2,8,4,6)\\)，最大和平均池化的结果？', s: ['最大值 8', '\\((2+8+4+6)/4\\)'], a: '8 和 5' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'kind', label: '池化', opts: [['max', '最大'], ['avg', '平均']], val: 'max' }],
        draw(g, s) {
          const c = 1.25, cols = [['blue', 'green'], ['orange', 'purple']];
          g.text(3.7, 9.4, '输入 4×4', { bold: 1 }); grid(g, POOL, 1.2, 8.4, c, { style: (v, i, j) => ({ fill: cols[Math.floor(j / 2)][Math.floor(i / 2)], fa: .25, fs: 17 }) });
          g.arrow(7, 5.9, 8.8, 5.9, { c: 'line', w: 3 });
          g.text(11, 8.2, '输出 2×2', { bold: 1 }); grid(g, pool(s.kind), 9.6, 7.3, 1.4, { style: (v, i, j) => ({ fill: cols[j][i], fa: .45, fs: 18 }) });
        },
        info: s => `${s.kind === 'max' ? '每块取最大' : '每块取平均'}：${pool(s.kind).flat().join('，')}`
      },
      {
        sec: 'D 堆叠', title: '看得有多远',
        g: { q: '两层 3×3、步幅 1 的卷积叠起来，第二层输出的一个数能看到输入上多大一块？', o: ['5×5', '3×3', '9×9'], a: 0, why: '第二层看第一层的 3 格，而这 3 格两端各又向外多看 1 格输入，合起来是 5。' },
        why: ['要认出整个杯子，一个数得看到整个杯子。', '这决定网络该叠多少层。', '日常：消息每传一层，知道的范围扩大一点｜工业现场：检测大目标需要更大的观察窗'],
        q: '感受野是什么，怎么算？',
        body: '输出上一个数能受输入上多大一块影响，叫它的<b>感受野</b>（receptive field）。每加一层 \\(K\\times K\\)，感受野增加 \\((K-1)\\) 乘以前面各层步幅的乘积。两层 3×3 步幅 1：\\(1+2+2=5\\)，看到的范围和一层 5×5 相同，参数却是 \\(18<25\\)（单通道）。拖层数看。',
        bodyS: '站在第三层的人只能听第二层三个人汇报，可那三个人又各听了第一层三个人，所以他间接知道的范围比三个大。',
        one: '层数和步幅让感受野逐层扩大。', next: '滤波器里的数到底怎么来的？现场学一个。',
        ex: { q: '三层 3×3、步幅 1，感受野多大？', s: ['\\(1+2+2+2\\)'], a: '7×7' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '层数', min: 1, max: 3, step: 1, val: 2 }, { type: 'chips', k: 's', label: '步幅', opts: [[1, '1'], [2, '2']], val: 1 }],
        draw(g, s) {
          const W = 15, c = .78, x = i => 1.2 + i * c, Y = k => 1.6 + k * 2.3;
          let lo = 0, hi = 0; const spans = [[0, 0]];
          for (let k = s.n; k >= 1; k--) { const jump = Math.pow(s.s, k - 1); lo -= jump; hi += jump; spans.push([lo, hi]); }
          range(s.n + 1, level => { const span = spans[s.n - level]; range(W, i => { const on = !s.locked && i - 7 >= span[0] && i - 7 <= span[1] && (level === 0 || (i - 7) % Math.pow(s.s, level) === 0); const exists = level === 0 || (i - 7) % Math.pow(s.s, level) === 0; if (exists) g.rect(x(i), Y(level), c * .9, .9, { fill: on ? 'gold' : 'panel', fa: on ? .8 : 1, c: level === s.n && i === 7 ? 'gold' : 'line', w: level === s.n && i === 7 ? 3 : 1.2, r: 3 }); }); g.text(.3, Y(level) + .45, level ? `层${level}` : '输入', { fs: 12, bg: false }); });
          if (s.locked) g.text(7.3, 9.8, '顶上金框那个数看到输入上几格？', { bold: 1 });
        },
        info: s => s.locked ? '' : `一维看：感受野 <b>${rf(s.n, s.s)}</b> 格（二维就是 ${rf(s.n, s.s)}×${rf(s.n, s.s)}）`
      },
      {
        sec: 'D 堆叠', title: '滤波器是学出来的',
        why: ['前面的滤波器是人设计的，真实网络并非如此。', '卷积的权重和别的权重一样，用梯度下降学。', '日常：看多了例子，自己总结出该看哪里｜工业现场：用合格样品自动整定检测模板'],
        q: '只给输入和想要的输出，能学出滤波器吗？',
        body: '这里输入是杯子图，目标输出是"竖边滤波器算出的响应"。滤波器的 9 个数从随机小数开始，现场做梯度下降，减小两张输出图的平方误差。切换学习率：0.005 走得慢，3000 步后还差一点；0.2 时 9 个数很快靠近 \\(-1,0,1\\) 三列；1 步子太大，几步就发散。',
        bodyS: '老师只给"题目和标准答案"，不说看哪里。学生一次次改自己的模板，最后改出的模板和老师心里那张很像。',
        one: '滤波器的数由梯度下降学出。', next: '把卷积、池化、全连接接成一个网络。',
        ex: { q: '一个 3×3 单通道滤波器（含偏置）有几个数要学？', s: ['\\(9+1\\)'], a: '10（本步为简单起见不带偏置）' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'lr', label: '学习率', opts: [[.005, '0.005'], [.2, '0.2'], [1, '1']], val: .2 }],
        init(s) { s.runs = {}; },
        draw(g, s) {
          const R = s.runs[s.lr] || (s.runs[s.lr] = fitInit());
          if (!R.c.length) R.c.push([0, fitErr(R.w)]);
          for (let i = 0; i < 25 && R.t < 3000 && fitErr(R.w) < 1e3; i++) { fitStep(R, s.lr); if (R.t % 50 === 0) R.c.push([R.t, fitErr(R.w)]); }
          g.text(3, 9.4, '学到的滤波器', { bold: 1 }); grid(g, R.w.map(r => r.map(v => Math.abs(v) > 99 ? '大' : neg(fmt(v, 1)))), 1.2, 8.6, 1.25, { style: () => ({ fs: 13 }) });
          const P = L.plot(g, { x: 7.2, y: 2, w: 6.6, h: 6.6, xr: [0, 3000], yr: [-13, 3], xl: '步数', yl: '误差（10 的几次方）', xt: [0, 1500, 3000], yt: [-12, -8, -4, 0] });
          P.path(R.c.map(([u, v]) => [u, clamp(Math.log10(v + 1e-13), -13, 3)]), { c: 'blue', w: 2.5 });
          g.text(3, 3.4, '目标：左列 −1，中列 0，右列 1', { c: 'mut', fs: 13 });
        },
        info: s => { const R = s.runs && s.runs[s.lr]; if (!R) return ''; const e = fitErr(R.w); return e > 100 ? `第 ${R.t} 步就发散了：学习率太大` : `第 ${R.t} 步，均方误差 <b>${e.toExponential(1).replace('-', '−')}</b>`; }
      },
      {
        sec: 'D 堆叠', title: '接成一个网络',
        why: ['各种层要按顺序接起来，形状得对得上。', '能逐层写出尺寸和参数，才算会设计。', '日常：流水线上每个工位的进出料要匹配｜工业现场：部署前核对每层内存占用'],
        q: '一张 32×32 彩色图经过网络，每层形状是多少？',
        body: '典型结构：卷积 → 激活 → 池化，重复几次，最后<b>展平</b>（把三维排成一行）接全连接。越往后宽高越小、通道越多。切换各层看形状和参数。<br><code>nn.Sequential(<br>&nbsp;nn.Conv2d(3,16,5,padding=2), nn.ReLU(), nn.MaxPool2d(2),<br>&nbsp;nn.Conv2d(16,32,3,padding=1), nn.ReLU(), nn.MaxPool2d(2),<br>&nbsp;nn.Flatten(), nn.Linear(2048,10))</code>',
        bodyS: '图像像一块面团：每过一轮，摊得更小、叠得更厚，最后搓成一根长条，交给打分的人。',
        one: '宽高递减、通道递增，最后展平接全连接。', next: '下一章：有名的网络是怎样搭的。',
        note: '层的名字和参数顺序对照过 PyTorch 2.16 官方文档，本课没有运行这段代码。',
        ex: { q: '上面网络里第二个卷积层的参数个数？', s: ['\\((3\\times3\\times16+1)\\times32\\)'], a: '4640' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '看哪一层', opts: [[0, '输入'], [1, '卷1'], [2, '池1'], [3, '卷2'], [4, '池2'], [5, '全连']], val: 1 }],
        draw(g, s) {
          const S = [[32, 3], [32, 16], [16, 16], [16, 32], [8, 32], [1, 10]], P = [0, 1216, 0, 4640, 0, 20490];
          S.forEach(([w, c], i) => { const x = .7 + i * 2.3, h = i === 5 ? 1 : w / 32 * 4.2, wd = .35 + Math.log2(c) * .2, hit = s.k === i; g.rect(x, 5.6 - h / 2, wd, h, { fill: hit ? 'gold' : 'blue', fa: hit ? .7 : .3, c: hit ? 'gold' : 'blue', w: hit ? 3 : 1.5, r: 3 }); g.text(x + wd / 2, 2.4, i === 5 ? '10' : `${w}×${w}`, { fs: 12, bold: 1, bg: false }); g.text(x + wd / 2, 1.6, i === 5 ? '类' : `${c} 层`, { fs: 12, c: 'mut', bg: false }); });
          g.text(7.3, 9, `参数 ${P[s.k].toLocaleString('en-US')}`, { bold: 1, fs: 22 });
        },
        info: s => ['输入：32×32×3', '5×5 卷积、补边 2：尺寸不变，(75+1)×16 = 1216', '池化：宽高减半，没有参数', '3×3 卷积、补边 1：(144+1)×32 = 4640', '池化后 8×8×32，展平是 2048 个数', '2048×10+10 = 20490'][s.k]
      }
    ],
    quiz: [
      { q: '64×64 的输入用 3×3 卷积、步幅 1、补边 1，输出边长？', o: ['62', '64', '66', '32'], a: 1, e: '\\((64-3+2)/1+1=64\\)。' },
      { q: '同样的卷积层，把输入图片放大一倍，参数个数？', o: ['变为两倍', '变为四倍', '保持原样', '减少一半'], a: 2, e: '滤波器在所有位置共享，参数只和滤波器大小、通道数有关。' },
      { q: '2×2 步幅 2 的最大池化对通道数和参数的影响？', o: ['通道数减半，参数为零', '通道数不变，没有参数', '通道数加倍，四个参数', '通道数不变，四个参数'], a: 1, e: '池化逐通道做，只缩小宽高，不需要学习。' },
      { q: '卷积层的一个滤波器在输入有 8 个通道时，深度是？', o: ['1', '3', '8', '16'], a: 2, e: '滤波器深度等于输入通道数。' },
      { q: '两层 3×3 相比一层 5×5（单通道、不计偏置），正确的是？', o: ['感受野相同而参数更少', '感受野更小但参数更多', '感受野更大而参数相同', '两者的计算完全等价'], a: 0, e: '18 对 25 个权重；中间还能多插一次激活，所以并不等价。' },
      { q: '目标平移几个像素时，卷积层的输出图会怎样？', o: ['响应跟着平移', '响应完全不变', '响应全部归零', '滤波器跟着改'], a: 0, e: '同一滤波器处处使用，图案移到哪里，响应就出现在哪里（边界和步幅会带来偏差）。' }
    ],
    drills: [
      { q: '图 \\(\\begin{bmatrix}1&2&0\\\\0&1&3\\\\2&1&1\\end{bmatrix}\\)，滤波器 \\(\\begin{bmatrix}1&0\\\\0&1\\end{bmatrix}\\)，步幅 1、不补边。求输出。', en: 'Convolve (without flipping) the given 3x3 image with the 2x2 filter [[1,0],[0,1]], stride 1, no padding.', s: ['输出 2×2', '左上 \\(1+1=2\\)，右上 \\(2+3=5\\)', '左下 \\(0+1=1\\)，右下 \\(1+1=2\\)'], a: '\\(\\begin{bmatrix}2&5\\\\1&2\\end{bmatrix}\\)' },
      { q: '输入 \\(128\\times128\\times3\\)，经 64 个 7×7 卷积、步幅 2、补边 3。求输出形状和参数个数。', en: 'A 128x128x3 input passes through 64 filters of size 7x7 with stride 2 and padding 3. Give the output shape and the number of parameters.', s: ['\\(\\lfloor(128-7+6)/2\\rfloor+1=64\\)', '\\((7\\cdot7\\cdot3+1)\\cdot64=148\\cdot64\\)'], a: '64×64×64；9472' },
      { q: '依次经过 3×3（步幅 1）、2×2 池化（步幅 2）、3×3（步幅 1）。最后一层一个数的感受野？', en: 'Compute the receptive field of one output unit after a 3x3 convolution (stride 1), a 2x2 pooling (stride 2) and another 3x3 convolution (stride 1).', s: ['第一层后 3', '池化 \\(3+1\\times1=4\\)，步幅乘积变 2', '第二个卷积 \\(4+2\\times2=8\\)'], a: '8×8' }
    ],
    summary: [
      { t: '卷积', d: '对应相乘求和再滑动', f: 'y_{ij}=\\sum_{uv}K_{uv}x_{i+u,j+v}+b' },
      { t: '输出尺寸', d: '步幅和补边决定', f: '\\lfloor(W-K+2P)/S\\rfloor+1' },
      { t: '参数量', d: '与图大小无关', f: '(K^2C_{in}+1)C_{out}' },
      { t: '池化', d: '缩小且无参数', f: '\\max\\ /\\ \\text{mean}' },
      { t: '感受野', d: '层数和步幅扩大', f: 'r\\leftarrow r+(K-1)\\prod S' }
    ],
    read: [
      { b: 'goodfellow', s: '第 9 章', t: '读卷积网络：稀疏连接、参数共享和平移' },
      { b: 'd2l', s: '第 6 章', t: '看卷积、补边、步幅和通道' }
    ]
  });
})();
