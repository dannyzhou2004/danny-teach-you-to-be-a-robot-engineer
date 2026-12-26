/* IN2346 第 10 章：网络架构与迁移学习 */
(function () {
  const { fmt, clamp, range, rng, sigmoid } = LA, L = LIB_in2346;
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };
  const big = v => v.toLocaleString('en-US');

  /* LeNet（简化版：第二层卷积全连接到所有输入通道） */
  const LENET = [['输入', '32×32×1', 0], ['卷积 5×5', '28×28×6', 156], ['池化', '14×14×6', 0], ['卷积 5×5', '10×10×16', 2416], ['池化', '5×5×16', 0], ['全连接', '120', 48120], ['全连接', '84', 10164], ['输出', '10', 850]];
  /* VGG16 的参数 */
  const vggConv = [[3, 64], [64, 64], [64, 128], [128, 128], [128, 256], [256, 256], [256, 256], [256, 512], [512, 512], [512, 512], [512, 512], [512, 512], [512, 512]].reduce((s, [a, b]) => s + (9 * a + 1) * b, 0);
  const vggFc = [[25088, 4096], [4096, 4096], [4096, 1000]].reduce((s, [a, b]) => s + a * b + b, 0);

  /* 30 层、每层 16 个单元的 tanh 网络：梯度往回传时的长度 */
  const gradRun = (sc, res) => {
    const r = rng(4), n = 16, Ld = 30;
    const W = range(Ld, () => range(n, () => range(n, () => r.n(0, sc / Math.sqrt(n)))));
    let x = range(n, () => r.n(0, 1)); const D = [];
    W.forEach(w => { const z = w.map(row => row.reduce((s, v, i) => s + v * x[i], 0)); D.push(z.map(v => 1 - Math.tanh(v) ** 2)); x = z.map((v, i) => Math.tanh(v) * (res ? .3 : 1) + (res ? x[i] : 0)); });
    let g = range(n, () => r.n(0, 1)); const g0 = Math.hypot(...g), out = [1];
    for (let l = Ld - 1; l >= 0; l--) { const h = g.map((v, i) => v * D[l][i] * (res ? .3 : 1)); const back = range(n, j => h.reduce((s, v, i) => s + v * W[l][i][j], 0)); g = back.map((v, j) => v + (res ? g[j] : 0)); out.push(Math.hypot(...g) / g0); }
    return out;
  };
  const GR = {}; const grad = (sc, res) => GR[sc + res] || (GR[sc + res] = gradRun(sc, res));

  /* 迁移学习小实验：源任务圆半径小，目标任务圆半径大 */
  const data = (n, seed, r2) => { const r = rng(seed); return range(n, () => { const x = r() * 4 - 2, y = r() * 4 - 2; return [x, y, x * x + y * y < r2 ? 1 : 0]; }); };
  const net = seed => { const r = rng(seed); return { w: range(6, () => [r.n(0, 1.5), r.n(0, 1.5), r.n(0, 1.5)]), v: range(6, () => r.n(0, .3)), b: 0 }; };
  const fw = (m, p) => { const h = m.w.map(w => Math.tanh(w[0] * p[0] + w[1] * p[1] + w[2])); return [h, sigmoid(m.v.reduce((s, v, i) => s + v * h[i], m.b))]; };
  const acc = (m, D) => D.filter(p => (fw(m, p)[1] > .5) === !!p[2]).length / D.length;
  const step = (m, D, lr, full) => {
    const gw = m.w.map(() => [0, 0, 0]), gv = m.v.map(() => 0); let gb = 0;
    D.forEach(p => { const [h, q] = fw(m, p), d = (q - p[2]) / D.length; gb += d; h.forEach((hi, i) => { gv[i] += d * hi; const dh = d * m.v[i] * (1 - hi * hi); gw[i][0] += dh * p[0]; gw[i][1] += dh * p[1]; gw[i][2] += dh; }); });
    m.b -= lr * gb; m.v = m.v.map((v, i) => v - lr * gv[i]);
    if (full) m.w = m.w.map((w, i) => w.map((u, j) => u - lr * gw[i][j]));
  };
  const TR = data(20, 5, 2.2), TE = data(500, 8, 2.2);
  /* 预训练分几帧做完，手机上切换时不顿 */
  let PRE = null, SRC = null, preT = 0;
  const pretrain = budget => { if (!PRE) { SRC = data(300, 1, 1.2); PRE = net(2); } for (; budget > 0 && preT < 2000; budget--, preT++) step(PRE, SRC, .5, true); return preT >= 2000; };
  const start = mode => {
    if (mode === 'scratch') return { m: net(6), full: true };
    const p = PRE;
    if (mode === 'freeze') return { m: { w: p.w, v: p.v.map(() => 0), b: 0 }, full: false };
    return { m: { w: p.w.map(w => [...w]), v: [...p.v], b: p.b }, full: true };
  };

  RCI.chapter(10, {
    title: '网络架构与迁移学习', en: 'Architectures and Transfer Learning',
    intro: {
      need: '第 9 章的卷积、池化、参数计数。学完本章，机器人能借用在大量照片上练过的网络，只用自己的几十张照片就学会认新零件。',
      goals: ['说出几种经典网络各改进了什么', '解释残差连接为什么让深网络训得动', '算出瓶颈和深度可分离卷积省多少参数', '决定迁移学习时冻结哪些层']
    },
    steps: [
      {
        sec: 'A 经典', title: '一个早期的卷积网',
        why: ['后来的网络大多沿用它的骨架。', '逐层写出形状是考试常见题。', '日常：先看懂老款，再看新款改了什么｜工业现场：早期用于读支票上的手写数字'],
        q: '最早成功的卷积网络长什么样？',
        body: '<b>LeNet</b>（1990 年代，用来认手写数字）：卷积、池化、卷积、池化，再接三层全连接。规律是宽高越来越小、通道越来越多。这里是常见的简化版，总参数 61,706。入门数据集 <b>MNIST</b> 是 28×28 的手写数字（训练 6 万张、测试 1 万张）；后来的 ImageNet 比赛有约 120 万张训练图、1000 类。切换各层看形状和参数个数。',
        bodyS: '先用小模板找笔画，缩小一点，再用模板找笔画的组合，最后几个"评委"投票说这是几。',
        one: '卷积池化交替提特征，最后全连接分类。', next: '图片变大、类别变多，需要改什么？',
        note: '原版第二个卷积层只连接部分通道，参数略少。',
        ex: { q: '第一个卷积层：1 通道输入、6 个 5×5 滤波器。参数？', s: ['\\((25+1)\\times6\\)'], a: '156' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '层', opts: range(8, i => [i, String(i)]), val: 1 }],
        draw(g, s) {
          LENET.forEach(([name, shape], i) => { const y = 9.2 - i * 1.15, hit = s.k === i; g.rect(3.2, y - .45, 8.2, .9, { fill: hit ? 'gold' : 'panel', fa: hit ? .4 : 1, c: hit ? 'gold' : 'line', w: hit ? 3 : 1.2, r: 6 }); g.text(1.7, y, `${i}`, { c: 'mut', bg: false }); g.text(5.2, y, name, { bold: 1, bg: false }); g.text(9.4, y, shape, { bold: 1, bg: false }); });
        },
        info: s => `第 ${s.k} 层（${LENET[s.k][0]}）：参数 <b>${big(LENET[s.k][2])}</b>`
      },
      {
        sec: 'A 经典', title: '放大一千倍',
        why: ['认一千类自然照片比认十个数字难得多。', '2012 年它让深度学习在视觉上一下子受到重视。', '日常：小作坊扩成大工厂，流程和设备都得换｜工业现场：分辨率和类别数上去，算力要跟上'],
        q: 'AlexNet 和 LeNet 比，多了什么？',
        body: '<b>AlexNet</b>（2012）骨架相似，但大得多：论文写明约 6000 万个参数；在 ImageNet 的一个 1000 类子集上，top-5 错误率（前 5 个猜测里都没有正确类的比例）明显低于此前方法。让它训得动的做法：<b>ReLU</b>、<b>dropout</b>、数据增广和<b>显卡</b>计算。图里两根柱子按对数刻度，差一格是 10 倍。切换看当时的几个关键做法。',
        bodyS: '骨架没大变，是"个头"和"训练方法"一起上去了：激活函数换了，防过拟合的招用上了，还请显卡帮忙算。',
        one: '更大的网络，加上训得动它的办法。', next: '滤波器该用大的还是小的？',
        ex: { q: '6000 万是 61,706 的大约多少倍？', s: ['\\(6\\times10^7/6.17\\times10^4\\)'], a: '约 970 倍' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '关键做法', opts: [[0, 'ReLU'], [1, 'dropout'], [2, '增广'], [3, '显卡']], val: 0 }],
        draw(g, s) {
          const Y = v => 1.6 + (Math.log10(v) - 3) * 1.45;
          for (let k = 3; k <= 8; k++) { g.line(2.2, Y(10 ** k), 9, Y(10 ** k), { c: 'line', w: .8 }); g.text(1.3, Y(10 ** k), ['千', '万', '十万', '百万', '千万', '亿'][k - 3], { fs: 13, c: 'mut', bg: false }); }
          [['LeNet', 61706, 3.6], ['AlexNet', 6e7, 7.2]].forEach(([n, v, x]) => { g.rect(x - .8, 1.6, 1.6, Y(v) - 1.6, { fill: n === 'LeNet' ? 'blue' : 'orange', fa: .8, c: null, r: 3 }); g.text(x, .8, n, { bold: 1 }); g.text(x, Y(v) + .5, n === 'LeNet' ? '6.2 万' : '约 6000 万', { bold: 1 }); });
          g.text(12, 5.4, ['ReLU\n梯度不易消失', 'dropout\n减轻过拟合', '数据增广\n等于更多照片', '显卡\n并行算得快'][s.w], { bold: 1, fs: 17 });
        },
        info: s => ['ReLU：正半轴导数为 1', 'dropout：用在全连接层', '增广：随机裁剪、翻转、调色', '当时用了两块显卡'][s.w]
      },
      {
        sec: 'A 经典', title: '参数都藏在哪里',
        g: { q: 'VGG16 有 13 个卷积层和 3 个全连接层，共约 1.38 亿参数。大部分参数在哪里？', o: ['在最后的全连接层', '在前面的卷积层', '两部分大致各半'], a: 0, why: '第一个全连接层就要连 7×7×512 = 25088 个输入到 4096 个单元，一层就超过 1 亿。' },
        why: ['知道参数在哪，才知道该砍哪里。', '后来的网络大多去掉了巨大的全连接层。', '日常：账单超支先找最大的那一项｜工业现场：模型瘦身先看哪层最占内存'],
        q: '一个经典大网络的参数是怎么分布的？',
        body: '<b>VGG16</b>（2014）的做法很整齐：反复叠 3×3 卷积，每过一段池化一次、通道翻倍（64→512）。算下来 13 个卷积层约 1470 万参数，3 个全连接层约 1.24 亿，占近九成。后来的网络常在最后做<b>全局平均池化</b>（每个通道取一个平均数），把巨大的全连接层去掉。切换两种结尾看总参数。',
        bodyS: '卷积部分像一套反复使用的小工具；真正占仓库的是最后那本"什么特征对应什么类"的大账本。',
        one: 'VGG 的参数近九成在全连接层。', next: '为什么它坚持只用 3×3？',
        ex: { q: '第一个全连接层：25088 进、4096 出。参数（含偏置）？', s: ['\\(25088\\times4096+4096\\)'], a: '102,764,544' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'end', label: '结尾', opts: [['fc', '三个全连接'], ['gap', '全局平均']], val: 'fc' }],
        draw(g, s) {
          const gap = 512 * 1000 + 1000, tail = s.end === 'fc' ? vggFc : gap;
          g.text(7.3, 9.3, '13 个卷积层 + 结尾', { bold: 1 });
          if (s.locked) { g.rect(2, 6.2, 4.6, 1.8, { fill: 'blue', fa: .3, c: 'blue', r: 6 }); g.text(4.3, 7.1, '卷积层', { bold: 1, bg: false }); g.rect(8, 6.2, 4.6, 1.8, { fill: 'orange', fa: .3, c: 'orange', r: 6 }); g.text(10.3, 7.1, '全连接层', { bold: 1, bg: false }); g.text(7.3, 3.6, '哪边的参数多？', { bold: 1, fs: 20 }); return; }
          const bar = (y, lab, v, c) => { g.text(2, y, lab, { bold: 1 }); g.rect(3.6, y - .5, Math.max(.05, v / 1.3e8 * 8.6), 1, { fill: c, fa: .8, c: null, r: 3 }); g.text(3.6 + v / 1.3e8 * 8.6, y, fmt(v / 1e8, v < 1e7 ? 3 : 2) + ' 亿', { align: 'left', dx: 6, bold: 1, bg: false }); };
          bar(6.4, '卷积', vggConv, 'blue'); bar(4.2, '结尾', tail, 'orange');
        },
        info: s => s.locked ? '' : `总参数 <b>${big(vggConv + (s.end === 'fc' ? vggFc : 513000))}</b>`
      },
      {
        sec: 'A 经典', title: '两个小的顶一个大的',
        why: ['同样的观察范围，可以用更少参数换到。', '层数多了还能多插激活函数。', '日常：两段短梯子接起来和一段长梯子够得一样高｜工业现场：用标准小件组合代替定制大件'],
        q: '叠几层 3×3 和一层大卷积比，划算在哪？',
        body: '两层 3×3 的感受野是 5×5，三层是 7×7（第 9 章）。输入输出都是 \\(C\\) 个通道、不计偏置时：两层 3×3 用 \\(18C^2\\)，一层 5×5 用 \\(25C^2\\)；三层用 \\(27C^2\\)，一层 7×7 用 \\(49C^2\\)。拖通道数看差距。',
        bodyS: '同样能看到那么大一块地方，分几步看反而用的零件更少，中间还能多"想"几次。',
        one: '小卷积堆叠：同样感受野，参数更少。', next: '那就一直往深里堆，会怎样？',
        ex: { q: '\\(C=64\\)：三层 3×3 和一层 7×7 各多少权重？', s: ['\\(27\\times4096\\)', '\\(49\\times4096\\)'], a: '110,592 和 200,704' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'big', label: '对比', opts: [[5, '5×5'], [7, '7×7']], val: 5 }, { k: 'C', label: '通道数 C', min: 16, max: 256, step: 16, val: 64 }],
        draw(g, s) {
          const n = (s.big - 1) / 2, a = n * 9 * s.C * s.C, b = s.big * s.big * s.C * s.C, mx = b;
          const bar = (y, lab, v, c) => { g.text(2.6, y, lab, { bold: 1 }); g.rect(4.6, y - .6, Math.max(.05, v / mx * 6.4), 1.2, { fill: c, fa: .8, c: null, r: 3 }); g.text(4.6 + v / mx * 6.4, y, big(v), { align: 'left', dx: 6, bold: 1, bg: false }); };
          bar(6.8, `${n} 层 3×3`, a, 'green'); bar(4, `1 层 ${s.big}×${s.big}`, b, 'orange');
        },
        info: s => { const n = (s.big - 1) / 2; return `小卷积只用大卷积的 <b>${Math.round(n * 9 / (s.big * s.big) * 100)}%</b>`; }
      },
      {
        sec: 'B 残差', title: '越深越好吗',
        g: { q: '把一个普通卷积网络从 20 层加到 56 层，在同样数据上训练。残差网络论文里观察到什么？', o: ['训练误差反而更高', '训练误差更低但过拟合', '两者几乎没有差别'], a: 0, why: '连训练数据都拟合得更差，说明问题出在优化上，不是过拟合。' },
        why: ['按理说更深的网络不该比浅的差。', '这个反常现象催生了残差网络。', '日常：传话队伍越长，话越容易走样｜工业现场：串联环节太多，调试反而更难'],
        q: '层数一直加，会遇到什么？',
        body: '理论上 56 层至少能做到 20 层的效果：多出的层"原样传递"就行。可实验里 56 层的<b>训练误差</b>和测试误差都更高（论文称为退化 degradation）。梯度下降没能找到这种解。注意这和过拟合不同：过拟合是训练误差低、测试误差高。',
        bodyS: '多出来的人什么都不做、照原话传下去就好了，可偏偏每个人都忍不住改几个字，传到最后比短队伍还差。',
        one: '普通网络太深会更难优化，连训练都变差。', next: '怎样让多出的层容易做到"什么都不改"？',
        ex: { q: '训练误差 20 层 8%、56 层 13%。这是过拟合吗？', s: ['过拟合的特征是训练误差低而测试误差高', '这里训练误差本身更高'], a: '不是，是优化困难（数字为举例）' },
        scene: '2d', view: VIEW,
        draw(g, s) {
          [[20, 3.6, 8, 'blue'], [56, 10.4, 22, 'purple']].forEach(([n, x, m, c]) => { range(m, i => g.rect(x - 1.2, 2.4 + i * 5.6 / m, 2.4, 5.6 / m * .7, { fill: c, fa: .6, c: null, r: 2 })); g.text(x, 1.5, `${n} 层`, { bold: 1, fs: 17 }); });
          g.text(7, 9.3, s.locked ? '哪个训练误差低？' : '训练误差：56 层的更高', { bold: 1, fs: 18, c: s.locked ? 'ink' : 'red' });
        },
        info: s => s.locked ? '' : '出处：He 等的残差网络论文，图 1（CIFAR-10）'
      },
      {
        sec: 'B 残差', title: '抄一条近路',
        why: ['让一块只需学"在原来基础上改多少"。', '梯度多了一条不被削弱的回路。', '日常：改稿子时只写批注，不重抄全文｜工业现场：在原控制量上叠加一个修正量'],
        q: '残差连接是什么？',
        body: '<b>残差块</b>：输出 = 输入 + 几层算出的修正量，\\[\\mathbf{y}=\\mathbf{x}+F(\\mathbf{x})\\]想"什么都不改"，只需让 \\(F=0\\)，很容易学到。求导：\\(\\dfrac{\\partial y}{\\partial x}=1+F^{\\prime}(x)\\)，即使 \\(F^{\\prime}\\) 很小，梯度仍有那个 1 可走。用残差连接，论文训练了 152 层的网络。拖动看两种导数连乘。',
        bodyS: '每一层只负责写修改意见，原文照样往下传。就算某层没意见，内容也不会丢。',
        one: '残差块：y = x + F(x)，导数里多一个 1。', next: '在真实的多层网络里，梯度差别有多大？',
        ex: { q: '10 个块，每个 \\(F^{\\prime}=0.1\\)。普通串联和残差串联的导数各是多少？', s: ['普通：\\(0.1^{10}\\)', '残差：\\(1.1^{10}\\)'], a: '\\(10^{-10}\\) 和约 2.59' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'd', label: '每块的 F′', min: .1, max: .5, step: .1, val: .1 }, { k: 'n', label: '块数', min: 2, max: 20, step: 2, val: 10 }],
        draw(g, s) {
          const P = L.plot(g, { x: 1.8, y: 1.6, w: 11.4, h: 7, xr: [0, 20], yr: [-20, 4], xl: '块数', yl: '导数连乘（10 的几次方）', xt: [0, 10, 20], yt: [-20, -10, 0] });
          P.path(range(21, k => [k, Math.max(-20, k * Math.log10(s.d))]), { c: 'orange', w: 3 });
          P.path(range(21, k => [k, k * Math.log10(1 + s.d)]), { c: 'green', w: 3 });
          P.dot(s.n, Math.max(-20, s.n * Math.log10(s.d)), { c: 'orange' }); P.dot(s.n, s.n * Math.log10(1 + s.d), { c: 'green' });
          g.text(5, 9.6, '橙：普通', { c: 'orange', bold: 1 }); g.text(10, 9.6, '绿：残差', { c: 'green', bold: 1 });
        },
        info: s => `${s.n} 块：普通 ${(s.d ** s.n).toExponential(1).replace('-', '−')}，残差 <b>${fmt((1 + s.d) ** s.n, 2)}</b>`
      },
      {
        sec: 'B 残差', title: '梯度能传多远',
        why: ['上一步是一维的算术，真实网络是矩阵连乘。', '这里现场算一个 30 层网络。', '日常：长途传话，有没有录音原件差很多｜工业现场：远端传感器信号有没有中继'],
        q: '30 层网络里，梯度传回前面还剩多少？',
        body: '一个 30 层、每层 16 个单元的 tanh 网络，从最后一层往回传梯度，画每传过一层后梯度的长度（相对起点，对数刻度）。"权重尺度"是初始化的标准差乘 \\(\\sqrt{16}\\)。尺度偏小时普通网络的梯度很快消失；残差网络在三种尺度下都留在 1 附近；这里每个残差支路的输出乘了 0.3 来压住幅度，实际网络靠归一化等办法做到这一点。尺度恰好合适时普通网络也能传过去，所以残差的好处主要是<b>不那么挑条件</b>。',
        bodyS: '没有近路时，嗓门稍小一点，传到第三十个人就听不见了；有近路时，嗓门大小都还听得清。',
        one: '残差网络的梯度对初始化不那么敏感。', next: '网络能做深了，怎样让每层便宜一点？',
        ex: { q: '纵轴读数 −6 表示什么？', s: ['纵轴是 10 的几次方'], a: '梯度长度只剩起点的百万分之一' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'sc', label: '权重尺度', opts: [[.7, '0.7'], [1, '1'], [1.5, '1.5']], val: .7 }],
        draw(g, s) {
          const P = L.plot(g, { x: 1.8, y: 1.6, w: 11.4, h: 7, xr: [0, 30], yr: [-7, 2], xl: '往回传过的层数', yl: '梯度长度（10 的几次方）', xt: [0, 10, 20, 30], yt: [-6, -4, -2, 0, 2] });
          [[0, 'orange'], [1, 'green']].forEach(([res, c]) => P.path(grad(s.sc, res).map((v, i) => [i, clamp(Math.log10(v), -7, 2)]), { c, w: 3 }));
          g.text(5, 9.6, '橙：普通', { c: 'orange', bold: 1 }); g.text(10, 9.6, '绿：残差', { c: 'green', bold: 1 });
        },
        info: s => `传过 30 层：普通 ${grad(s.sc, 0)[30].toExponential(1).replace('-', '−')}，残差 <b>${fmt(grad(s.sc, 1)[30], 2)}</b>`
      },
      {
        sec: 'C 省参', title: '只混通道的卷积',
        why: ['通道多了，后续卷积会很贵。', '1×1 卷积能便宜地改变通道数。', '日常：把十份报告先汇总成三份摘要再细看｜工业现场：多路信号先融合成几路再处理'],
        q: '1×1 的滤波器能做什么？它不看邻居啊。',
        body: '<b>1×1 卷积</b>在每个位置上把 \\(C_{in}\\) 个通道做一次加权求和（加偏置），输出 \\(C_{out}\\) 个通道；宽高不变。它只在<b>通道之间</b>混合信息。参数 \\((C_{in}+1)\\,C_{out}\\)，相当于每个像素位置共用一个小全连接层。拖通道数看。',
        bodyS: '原地不动，只把同一个点上的几十种读数重新组合成几种更有用的读数。',
        one: '1×1 卷积改通道数，参数很省。', next: '用它夹住 3×3，就得到瓶颈结构。',
        ex: { q: '256 通道用 1×1 卷积降到 64 通道。参数（含偏置）？', s: ['\\(257\\times64\\)'], a: '16448' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'ci', label: '输入通道', opts: [[64, '64'], [256, '256']], val: 256 }, { type: 'chips', k: 'co', label: '输出通道', opts: [[16, '16'], [64, '64']], val: 64 }],
        draw(g, s) {
          const h = c => 1 + Math.log2(c / 8) * .85;
          const stack = (x, c, col, lab) => { range(5, i => g.rect(x + i * .25, 5.4 - h(c) / 2 + i * .25, 1.6, h(c), { fill: col, fa: .3, c: col, r: 3 })); g.text(x + 1.3, 1.3, lab, { bold: 1 }); };
          stack(1.6, s.ci, 'blue', `${s.ci} 通道`); g.arrow(5, 5.8, 8.4, 5.8, { c: 'gold', w: 3 }); g.text(6.7, 6.7, '1×1', { bold: 1 }); stack(9.6, s.co, 'green', `${s.co} 通道`);
          g.text(7.3, 9.8, `(${s.ci} + 1) × ${s.co} = ${big((s.ci + 1) * s.co)}`, { bold: 1, fs: 19 });
        },
        info: s => `每个位置：${s.co} 个加权和，各用 ${s.ci} 个输入`
      },
      {
        sec: 'C 省参', title: '先压窄再放宽',
        g: { q: '256 通道进、256 通道出。"1×1 降到 64 → 3×3 → 1×1 升回 256"比两层 256 通道的 3×3 省多少权重？', o: ['大约 17 倍', '大约 2 倍', '大约 100 倍'], a: 0, why: '两层 3×3 约 118 万；瓶颈是 16384 + 36864 + 16384 = 69632，约 1/17。' },
        why: ['很深的网络如果每层都很宽，会算不动。', '瓶颈让 3×3 只在少量通道上做。', '日常：先把材料压缩成要点，讨论完再展开｜工业现场：数据先压缩传输，到了再还原'],
        q: '瓶颈结构（bottleneck）省在哪里？',
        body: '贵的是通道多的 3×3：权重 \\(9C_{in}C_{out}\\)。<b>瓶颈</b>先用 1×1 把通道从 256 压到 64，在 64 上做 3×3，再用 1×1 升回 256。配上残差连接，深层 ResNet 就用这种块。切换中间宽度看总权重（不计偏置）。',
        bodyS: '大屋子里开会很吵很贵；先让少数代表进小屋子讨论，出来再传达给所有人。',
        one: '瓶颈：1×1 降维，3×3，再 1×1 升维。', next: '还能把 3×3 本身拆开。',
        ex: { q: '中间宽度 64 时，三层权重分别是多少？', s: ['\\(256\\times64\\)', '\\(9\\times64\\times64\\)', '\\(64\\times256\\)'], a: '16384、36864、16384' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '中间通道', opts: [[32, '32'], [64, '64'], [128, '128']], val: 64 }],
        draw(g, s) {
          const two = 2 * 9 * 256 * 256, bt = 512 * s.m + 9 * s.m * s.m;
          const box = (x, y, w, t, c) => { g.rect(x - w / 2, y - .5, w, 1, { fill: c, fa: .4, c, r: 6 }); g.text(x, y, t, { bold: 1, fs: 13, bg: false }); };
          g.text(3.6, 9.5, '两层 3×3', { bold: 1 }); box(3.6, 7.4, 5, '3×3，256', 'orange'); box(3.6, 5.6, 5, '3×3，256', 'orange');
          g.text(11, 9.5, '瓶颈', { bold: 1 }); box(11, 7.8, 1 + s.m / 64, `1×1，${s.m}`, 'blue'); box(11, 6.3, 1 + s.m / 64, `3×3，${s.m}`, 'green'); box(11, 4.8, 5, '1×1，256', 'blue');
          g.text(3.6, 2.6, s.locked ? '权重：？' : big(two), { bold: 1, fs: 19 }); g.text(11, 2.6, s.locked ? '权重：？' : big(bt), { bold: 1, fs: 19 });
        },
        info: s => s.locked ? '' : `瓶颈是两层 3×3 的 1/<b>${fmt(2 * 9 * 256 * 256 / (512 * s.m + 9 * s.m * s.m), 1)}</b>`
      },
      {
        sec: 'C 省参', title: '把一次卷积拆成两次',
        g: { q: '128 通道进出、3×3 卷积。拆成"每通道各自做 3×3"再接"1×1 混合"，权重大约是原来的多少？', o: ['约八分之一', '约二分之一', '约百分之一'], a: 0, why: '原来 147456；拆开是 1152 + 16384 = 17536，约 1/8.4。' },
        why: ['机载芯片算力有限。', '手机和机器人上的轻量网络常用它。', '日常：切菜和调味分两个人做，各用简单工具｜工业现场：嵌入式视觉要省算力'],
        q: '深度可分离卷积是什么？',
        body: '普通卷积同时在空间和通道上混合。<b>深度可分离卷积</b>分两步：<b>逐通道卷积</b>（depthwise，每个通道自己一个 \\(K\\times K\\)），再用 1×1 混合通道。权重从 \\(K^2C_{in}C_{out}\\) 变成 \\(K^2C_{in}+C_{in}C_{out}\\)，比值是 \\(\\dfrac1{C_{out}}+\\dfrac1{K^2}\\)。代价是表达能力受限一些。拖 \\(K\\) 看。<br><code>nn.Conv2d(128,128,3,groups=128)</code>',
        bodyS: '原来一个模板同时管"哪里"和"哪种颜色"；拆开后先各层自己看位置，再统一调配各层，零件少了很多。',
        one: '先逐通道做空间卷积，再用 1×1 混通道。', next: '有了好结构，可照片很少，怎么办？',
        note: 'groups 参数对照过 PyTorch 2.16 官方文档，本课没有运行这段代码。',
        ex: { q: '\\(K=3,C_{in}=32,C_{out}=64\\)，两种权重数？', s: ['普通：\\(9\\times32\\times64\\)', '可分离：\\(9\\times32+32\\times64\\)'], a: '18432 和 2336' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'K', label: 'K', opts: [[3, '3'], [5, '5'], [7, '7']], val: 3 }],
        draw(g, s) {
          const a = s.K * s.K * 128 * 128, b = s.K * s.K * 128 + 128 * 128;
          g.text(7.3, 9.4, '128 通道进，128 通道出', { bold: 1 });
          if (s.locked) { g.text(4, 6, `普通卷积\n${big(a)}`, { bold: 1, fs: 18 }); g.text(10.6, 6, '拆成两步\n？', { bold: 1, fs: 18 }); return; }
          const bar = (y, lab, v, c) => { g.text(2.4, y, lab, { bold: 1 }); g.rect(4.4, y - .6, Math.max(.05, v / a * 7), 1.2, { fill: c, fa: .8, c: null, r: 3 }); g.text(4.4 + v / a * 7, y, big(v), { align: 'left', dx: 6, bold: 1, bg: false }); };
          bar(6.6, '普通', a, 'orange'); bar(3.8, '拆两步', b, 'green');
        },
        info: s => s.locked ? '' : `拆开后是原来的 <b>${fmt((s.K * s.K * 128 + 16384) / (s.K * s.K * 16384) * 100, 1)}%</b>`
      },
      {
        sec: 'D 迁移', title: '借别人练好的特征',
        why: ['机器人常常只有几十张新零件的照片。', '前面层学到的边缘纹理在很多任务里通用。', '日常：会骑自行车的人学摩托快得多｜工业现场：用通用模型做底，在自家数据上微调'],
        q: '只有 20 个样本，从头训和借用现成网络差多少？',
        body: '<b>迁移学习</b>：先在数据多的<b>源任务</b>上训练（这里：300 个点，判断在小圆内外），再用到数据少的<b>目标任务</b>（20 个点，圆大一些）。三种做法现场训练：从头训；<b>冻结</b>借来的隐藏层、只训输出层；整个网络在借来的基础上<b>微调</b>。看 500 个新点上的正确率。全猜"圈外"也有约六成。',
        bodyS: '师傅先在很多零件上练熟了眼力，换到新零件只需看几个样品；徒弟从零开始，看几个样品根本记不住规律。',
        one: '借用源任务的特征，小数据也能学得好。', next: '该冻结几层、调几层？',
        mis: '这里只是一个二维小例子。迁移并不总有帮助：源任务和目标任务差得远时，借来的特征可能没用。',
        ex: { q: '上面网络有 6 个隐藏单元、2 个输入。冻结隐藏层后要训几个数？', s: ['输出层 6 个权重 + 1 个偏置'], a: '7 个' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'mode', label: '做法', opts: [['scratch', '从头训'], ['freeze', '冻结'], ['fine', '微调']], val: 'scratch' }],
        init(s) { s.runs = {}; },
        draw(g, s) {
          if (s.mode !== 'scratch' && !pretrain(120)) { g.text(7.3, 5, `先在源任务上练：第 ${preT} / 2000 步`, { bold: 1 }); return; }
          const R = s.runs[s.mode] || (s.runs[s.mode] = Object.assign(start(s.mode), { t: 0 }));
          for (let i = 0; i < 8 && R.t < 600; i++) { step(R.m, TR, .3, R.full); R.t++; }
          const X = v => 7.3 + v * 2.25, Y = v => 4.9 + v * 2.25, N = 24, d = 4 / N;
          range(N, j => range(N, i => { const x = -2 + (i + .5) * d, y = -2 + (j + .5) * d, on = fw(R.m, [x, y])[1] > .5; g.rect(X(x - d / 2), Y(y - d / 2), d * 2.3, d * 2.3, { fill: on ? 'blue' : 'panel', fa: on ? .35 : 1, c: null, r: 0 }); }));
          g.circle(X(0), Y(0), Math.sqrt(2.2) * 2.25, { c: 'gold', w: 2, dash: [6, 5] });
          TR.forEach(p => g.dot(X(p[0]), Y(p[1]), { r: 5, c: p[2] ? 'blue' : 'orange', ring: 'white', w: 1 }));
          g.text(7.3, 10, '虚线：真正的边界；圆点：20 个样本', { fs: 13 });
        },
        info: s => { const R = s.runs && s.runs[s.mode]; return R ? `第 ${R.t} 步：20 个样本 ${Math.round(acc(R.m, TR) * 100)}%，新点 <b>${Math.round(acc(R.m, TE) * 100)}%</b>` : ''; }
      },
      {
        sec: 'D 迁移', title: '冻多少看两件事',
        why: ['冻得太多学不到新东西，放得太开又过拟合。', '考试常让你给一个场景选策略。', '日常：新工作和老本行越像，越可以照老办法干｜工业现场：换相机或换产线要重新评估'],
        q: '迁移学习时哪些层该重训？',
        body: '看两件事：新数据有<b>多少</b>、和原来任务<b>像不像</b>。数据少且相似：只换最后一层。数据多且相似：整个网络用小学习率微调。数据多但差得远：微调更多层甚至重训。数据少又差得远最难：可以保留靠前的层（通用的边缘纹理），重训后面的。切换场景看。',
        bodyS: '越靠前的层认的东西越通用，越靠后的越专门。手头例子多，就敢多改几层。',
        one: '数据越少越相似，冻结越多。', next: '下一章：不只认出杯子，还要圈出它在哪。',
        ex: { q: '30 张新型号螺丝的照片，原模型认过很多五金件。怎么做？', s: ['数据少', '任务相似'], a: '冻结特征部分，只换并训练最后的分类层' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'n', label: '新数据', opts: [[0, '很少'], [1, '很多']], val: 0 }, { type: 'chips', k: 'sim', label: '和原任务', opts: [[1, '相似'], [0, '差很远']], val: 1 }],
        draw(g, s) {
          const freeze = s.n === 0 && s.sim ? 5 : s.n === 1 && s.sim ? 0 : s.n === 0 ? 2 : 1;
          const names = ['卷1', '卷2', '卷3', '卷4', '卷5', '分类'];
          names.forEach((t, i) => { const x = 1.6 + i * 2.2, fr = i < freeze; g.rect(x - .85, 4.4, 1.7, 2.4, { fill: fr ? 'panel' : i === 5 ? 'orange' : 'green', fa: fr ? 1 : .5, c: fr ? 'line' : i === 5 ? 'orange' : 'green', w: 2, r: 8 }); g.text(x, 5.6, t, { bold: 1, bg: false }); g.text(x, 3.6, fr ? '冻结' : i === 5 ? '换新' : '微调', { fs: 13, c: fr ? 'mut' : 'ink' }); });
          g.text(7.1, 8.6, '越靠左越通用，越靠右越专门', { c: 'mut' });
        },
        info: s => s.n === 0 && s.sim ? '只训练最后的分类层' : s.n === 1 && s.sim ? '整个网络小学习率微调' : s.n === 0 ? '保留靠前几层，重训后面' : '大部分层微调，甚至从头训'
      }
    ],
    quiz: [
      { q: 'VGG 反复使用 3×3 卷积，主要好处是？', o: ['同样感受野下参数更少', '可以省掉所有激活函数', '输出尺寸自动翻倍', '不再需要任何池化'], a: 0, e: '堆叠小卷积参数更少，还能多插非线性。' },
      { q: '残差块 \\(y=x+F(x)\\) 中，若最优做法是什么都不改，需要？', o: ['让 \\(F\\) 的权重趋向零', '让 \\(F\\) 学出恒等映射', '把输入 \\(x\\) 置成零', '去掉后面的激活层'], a: 0, e: '\\(F=0\\) 时 \\(y=x\\)。' },
      { q: '1×1 卷积在空间方向上？', o: ['混合相邻的像素', '让宽高减半', '不混合相邻位置', '让宽高翻倍'], a: 2, e: '它只在每个位置内混合通道。' },
      { q: '逐通道卷积（depthwise）里，一个滤波器处理几个输入通道？', o: ['全部通道', '一个通道', '两个通道', '一半通道'], a: 1, e: '通道间的混合交给后面的 1×1。' },
      { q: '新任务只有很少数据且和预训练任务很像，首选？', o: ['从随机权重开始训练整个网络', '冻结特征层，只训练新的分类层', '丢掉预训练权重换更深的网络', '用大学习率重训全部层'], a: 1, e: '数据少时可训练参数应当少。' },
      { q: '普通深网络的"退化"现象指的是？', o: ['加深后训练误差反而上升', '训练久了权重全变成零', '测试时显卡速度变慢', '加深后参数反而变少'], a: 0, e: '训练误差都变差，说明是优化问题。' }
    ],
    drills: [
      { q: '256 通道进出。比较"一层 3×3"和瓶颈"1×1(64)→3×3(64)→1×1(256)"的权重数（不计偏置）。', en: 'With 256 input and output channels, compare the number of weights of a single 3x3 convolution with a bottleneck 1x1 (64), 3x3 (64), 1x1 (256). Ignore biases.', s: ['\\(9\\times256\\times256=589824\\)', '\\(16384+36864+16384=69632\\)'], a: '589824 对 69632，约 8.5 倍' },
      { q: '\\(K=3,C_{in}=64,C_{out}=128\\)。求普通卷积和深度可分离卷积的权重数。', en: 'For K = 3, 64 input channels and 128 output channels, give the number of weights of a standard and of a depthwise separable convolution.', s: ['\\(9\\times64\\times128=73728\\)', '\\(9\\times64+64\\times128=576+8192\\)'], a: '73728 和 8768' },
      { q: '你有一个在大规模自然照片上训练好的分类网络，现在要在 200 张自家零件照片上认 5 类零件。写出做法。', en: 'You have a network pretrained on a large set of natural photos and 200 photos of your own parts in 5 classes. Describe how you would use transfer learning.', s: ['把最后一层换成 5 类输出', '先冻结其余层只训新层', '若还不够，再用小学习率解冻靠后的几层', '用数据增广并留出验证集'], a: '换头、冻结、必要时小学习率微调' }
    ],
    summary: [
      { t: '经典网络', d: 'LeNet、AlexNet、VGG', f: '\\text{conv}\\to\\text{pool}\\to\\text{fc}' },
      { t: '残差连接', d: '导数里多一个 1', f: 'y=x+F(x)' },
      { t: '瓶颈', d: '降维后做卷积再升维', f: '1\\times1\\to3\\times3\\to1\\times1' },
      { t: '深度可分离', d: '空间和通道分开', f: 'K^2C_{in}+C_{in}C_{out}' },
      { t: '迁移学习', d: '冻结特征换分类层', f: '\\theta=(\\theta_{frozen},\\theta_{new})' }
    ],
    read: [
      { b: 'd2l', s: '第 7.4 节', t: '看残差网络的实现' },
      { b: 'goodfellow', s: '第 15.2 节', t: '读迁移学习的基本想法' }
    ]
  });
})();
