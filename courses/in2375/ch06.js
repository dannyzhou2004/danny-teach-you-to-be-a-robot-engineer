/* IN2375 第 6 章：语义分割。链条：框太粗 → 全卷积 → 缩小丢细节 → 空洞卷积 → 叠起来的感受野 → 网格漏点 → 多尺度 → 边缘用颜色修 → 混淆矩阵 → mIoU */
(function () {
  const { fmt, range } = LA, L = LIB_in2375, V = L.view, Y = L.Y, W = L.W, H = L.H;
  const F = { x: [0, 16], y: [0, 12] };

  /* 杯子的像素真值：杯身 + 一圈细把手 */
  const isCup = (x, y) => (x >= 96 && x < 164 && y >= 196 && y < 306) || (x >= 164 && x < 186 && y >= 220 && y < 280 && !(x < 176 && y >= 232 && y < 268));
  /* 缩小 S 倍：每个大格取多数标签；再放大回去，和真值比较 */
  const coarse = S => { let bad = 0, n = 0; const cells = []; for (let gx = 80; gx < 208; gx += S) for (let gy = 180; gy < 324; gy += S) { let c = 0, t = 0; for (let x = gx; x < gx + S; x += 2) for (let y = gy; y < gy + S; y += 2) { t++; if (isCup(x, y)) c++; } const lab = c * 2 > t; if (lab) cells.push([gx, gy]); for (let x = gx; x < gx + S; x += 2) for (let y = gy; y < gy + S; y += 2) { if (isCup(x, y)) n++; if (isCup(x, y) !== lab) bad++; } } return { cells, bad: bad / n }; };

  /* 一维里能摸到的位置：几层空洞卷积依次叠加，返回每个偏移的路径数 */
  const reach = ds => ds.reduce((m, d) => { const out = {}; Object.entries(m).forEach(([k, v]) => [-d, 0, d].forEach(o => { const q = +k + o; out[q] = (out[q] || 0) + v; })); return out; }, { 0: 1 });

  /* 8 个像素排成一行：网络给的"是杯子"概率，和每个像素的亮度 */
  const P = [.9, .8, .7, .4, .6, .3, .2, .1], C = [.8, .8, .8, .8, .2, .2, .2, .2];
  const sim = i => Math.exp(-((C[i] - C[i + 1]) ** 2) / (2 * .2 * .2));
  const energy = (lab, lam) => lab.reduce((e, l, i) => e - Math.log(l ? P[i] : 1 - P[i]) + (i < 7 && l !== lab[i + 1] ? lam * sim(i) : 0), 0);
  const bestLab = lam => { let best = null, be = Infinity; for (let m = 0; m < 256; m++) { const lab = range(8, i => (m >> (7 - i)) & 1), e = energy(lab, lam); if (e < be) { be = e; best = lab; } } return [best, be]; };

  const CM = { A: [[900, 0, 0], [50, 10, 0], [30, 0, 10]], B: [[830, 40, 30], [5, 50, 5], [5, 5, 30]] };
  const ious = M => M.map((r, i) => M[i][i] / (r.reduce((a, b) => a + b, 0) + M.reduce((a, x) => a + x[i], 0) - M[i][i]));
  const acc = M => (M[0][0] + M[1][1] + M[2][2]) / M.flat().reduce((a, b) => a + b, 0);
  const miou = M => ious(M).reduce((a, b) => a + b, 0) / 3;
  const PY = [[8, 6, 0, 0], [6, 8, 0, 0], [0, 0, 2, 4], [0, 0, 4, 2]];
  const blockAvg = (M, n) => range(n, j => range(n, i => { const s = 4 / n; let t = 0; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) t += M[j * s + y][i * s + x]; return t / (s * s); }));

  RCI.chapter(6, {
    title: '语义分割', en: 'Semantic Segmentation',
    intro: {
      need: '卷积、步幅和感受野（IN2346 第 9 章）；逐像素分类、上采样和 U-Net（IN2346 第 11 章），本章不重复，只讲怎样看得远又画得细、怎样打分。学完本章，机器人知道哪些像素是杯子，手指该从哪儿下。',
      goals: ['说清框和像素级结果差在哪', '算空洞卷积叠加后的感受野', '解释条件随机场怎样用颜色修边界', '从混淆矩阵算出各类 IoU 和 mIoU']
    },
    steps: [
      {
        sec: 'A 像素', title: '框里大半不是它',
        why: ['框只说大概在哪，里面混着背景。', '抓取要知道哪些像素真的是物体。', '日常：框住一把斜放的伞，框里多是空气｜工业现场：细长件按外框抓会抓空'],
        q: '一根斜放的筷子，框里有多少是筷子？',
        body: '<b>语义分割</b>给每个像素一个类别。先看框有多粗：长 \\(\\ell\\)、宽 \\(w\\) 的细条斜放 \\(\\theta\\) 度，外接框宽约 \\(\\ell\\cos\\theta+w\\sin\\theta\\)，高约 \\(\\ell\\sin\\theta+w\\cos\\theta\\)，物体占比 \\(\\ell w/\\text{框面积}\\)。拖角度。',
        bodyS: '用快递盒装一根晾衣杆，斜着放要很大的盒子，里面几乎全是空的。只报盒子，机械手不知道杆在哪一截。',
        ex: { q: '外接框 100×100，里面物体占 1500 个像素。占比？', s: ['\\(1500/10000\\)'], a: '15%' },
        one: '框是粗描述，分割到像素。', next: '网络怎样对整张图一次给出每个位置的类别？',
        scene: '2d', view: { x: [-160, 160], y: [-130, 130] },
        knobs: [{ k: 'a', label: '倾斜角（度）', min: 0, max: 90, step: 5, val: 40 }],
        draw(g, s) {
          const l = 220, w = 12, t = s.a * Math.PI / 180, c = Math.cos(t), sn = Math.sin(t);
          const bw = l * c + w * sn, bh = l * sn + w * c; s.f = l * w / (bw * bh);
          g.rect(-bw / 2, -bh / 2, bw, bh, { c: 'blue', w: 3, fill: 'blue', fa: .08, r: 0 });
          g.poly([[-l / 2, -w / 2], [l / 2, -w / 2], [l / 2, w / 2], [-l / 2, w / 2]].map(([x, y]) => [x * c - y * sn, x * sn + y * c]), { fill: 'gold', a: 1, fa: .9, c: 'gold', close: true });
          g.text(0, 122, `蓝框里筷子占 ${fmt(s.f * 100, 0)}%`, { bold: 1, fs: 17, tag: true });
        },
        info: s => s.f == null ? '' : `占比 = <b>${fmt(s.f * 100, 1)}%</b>`
      },
      {
        sec: 'A 像素', title: '去掉全连接层', noterm: ['分数'],
        why: ['分类网络最后的全连接层要求输入大小固定，输出只有一组分数。', '换成 1×1 卷积，任意大小的图都能出一张分数图。', '日常：把"整篇打一个分"改成"逐段打分"｜工业现场：相机分辨率换了，同一网络照用'],
        q: '怎样让分类网络吐出一张图？',
        body: '<b>全卷积网络</b>（FCN）：全部用卷积和池化，最后 1×1 卷积在每个位置给 \\(C\\) 个类别分数。总步幅 \\(S\\) 时输出是 \\((H/S)\\times(W/S)\\times C\\)，再上采样回原图大小。画面按 \\(S=32\\) 画，拖输入边长。',
        bodyS: '原来的阅卷老师看完整本只写一个总评。现在让他每一页角上都写个评语，书多厚都行。',
        ex: { q: '输入 320×480，总步幅 16，6 类。分数图多大？', s: ['\\(320/16=20\\)，\\(480/16=30\\)'], a: '20×30×6' },
        one: '全卷积：输出大小跟着输入走。', next: '分数图比原图小几十倍。放大回去会丢什么？',
        scene: '2d', view: F,
        knobs: [{ k: 'n', label: '输入边长', min: 224, max: 640, step: 32, val: 320 }],
        draw(g, s) {
          const k = s.n / 640 * 8.6;
          g.rect(.6, 6 - k / 2, k, k, { fill: 'blue', fa: .25, c: 'blue', r: 0 }); g.text(.6 + k / 2, 6 - k / 2 - .6, `输入 ${s.n}×${s.n}`, { bold: 1 });
          g.arrow(.9 + k, 6, 11, 6, { c: 'mut', w: 3 }); g.text((.9 + k + 11) / 2, 6.8, '÷32', { bold: 1 });
          const m = s.n / 32, o = k / 32 * 8; range(m, i => range(m, j => g.rect(11.4 + i * o / m, 6 - o / 2 + j * o / m, o / m * .86, o / m * .86, { fill: 'gold', fa: .7, w: 0, r: 0 })));
          g.text(11.4 + o / 2, 6 - o / 2 - .6, `${m}×${m}×C`, { bold: 1, c: 'yellow' }); g.text(8, 11.2, '分数图为看清放大画了', { c: 'mut', fs: 12 });
        },
        info: s => `输出 <b>${s.n / 32}×${s.n / 32}</b> × 类别数`
      },
      {
        sec: 'A 像素', title: '缩得越狠边越糊',
        why: ['缩小让网络看得广，代价是细节没了。', '细把手正是机器人想抓的部位。', '日常：缩略图里细电线看不见｜工业现场：降低分辨率后细裂纹漏检'],
        q: '把手这种细部，缩小之后还在吗？',
        body: '这里做个理想化实验：每个 \\(S\\times S\\) 大格只能给一个标签（取多数），放大回原图，和真值逐像素比。这是该步幅下<b>最好也就这样</b>的结果。切换步幅看把手何时消失。实际做法用更高层和低层特征合起来（跳跃连接），见 IN2346。',
        bodyS: '用很大的马赛克块描一只杯子：块小，把手还认得出；块一大，把手整个被抹进背景，杯身也成了方块。',
        note: '真实网络的上采样能画出略细于格子的边界，这里只展示信息丢失。',
        one: '步幅越大，细结构越容易丢。', next: '要看得远又不想缩小。卷积核能不能"跨着看"？',
        scene: '2d', view: { x: [60, 230], y: [140, 320] },
        knobs: [{ type: 'chips', k: 'S', label: '步幅 S', opts: [[4, '4'], [8, '8'], [16, '16'], [32, '32']], val: 16 }],
        draw(g, s) {
          const r = coarse(+s.S); s.bad = r.bad;
          r.cells.forEach(([x, y]) => g.rect(x, Y(y + +s.S), +s.S, +s.S, { fill: 'green', fa: .45, c: 'green', w: 1, r: 0 }));
          g.rect(96, Y(306), 68, 110, { c: 'ink', w: 2, fa: 0, r: 0 });
          g.line(164, Y(220), 186, Y(220), { c: 'ink', w: 2 }); g.line(186, Y(220), 186, Y(280), { c: 'ink', w: 2 }); g.line(186, Y(280), 164, Y(280), { c: 'ink', w: 2 });
          g.line(164, Y(232), 176, Y(232), { c: 'ink', w: 2 }); g.line(176, Y(232), 176, Y(268), { c: 'ink', w: 2 }); g.line(176, Y(268), 164, Y(268), { c: 'ink', w: 2 });
          g.text(145, 312, '线 = 真值，绿 = 缩小后能表达的', { bold: 1, fs: 13, tag: true });
        },
        info: s => s.bad == null ? '' : `错的像素 ≈ 杯子像素的 <b>${fmt(s.bad * 100, 0)}%</b>`
      },
      {
        sec: 'B 看远', title: '空洞卷积',
        g: { q: '3×3 卷积核，采样点之间隔开 4 格（空洞率 4）。一次盖住多大范围，有几个权重？', o: ['9×9 范围，9 个权重', '9×9 范围，81 个权重', '3×3 范围，36 个权重'], a: 0, why: '三个点间距 4，跨度 2×4+1=9；权重仍是 3×3 个。' },
        why: ['缩小图换来大视野，丢了细节。', '想不缩小图，又让卷积看得远一些。', '日常：想看得远，又不想把照片缩小｜工业现场：视野要更大，分辨率不能降'],
        q: '不缩小、不加参数，能看得更远吗？',
        body: '<b>空洞卷积</b>（dilated / atrous convolution）：\\(k\\times k\\) 核相邻采样点隔 \\(d\\) 格（\\(d\\) 叫空洞率）。一维上覆盖\\[k_{\\text{有效}}=k+(k-1)(d-1)\\]权重个数仍是 \\(k^2\\)。\\(d=1\\) 就是普通卷积。拖 \\(d\\)。',
        bodyS: '九个探子站成三排三列。站得密，只看到脚下一块；彼此拉开距离，同样九个人就能盯住一大片，只是中间的空当暂时没人看。',
        ex: { q: '5×5 核，空洞率 3。有效跨度和权重数？', s: ['\\(5+4\\times2=13\\)'], a: '13×13，25 个权重' },
        one: '拉开采样点：视野大，参数不变。', next: '一层这样。几层叠起来能看多远？',
        scene: '2d', view: F,
        knobs: [{ k: 'd', label: '空洞率 d', min: 1, max: 5, step: 1, val: 2 }],
        draw(g, s) {
          const c = .85, x0 = 8 - 5.5 * c, y0 = 5.6 - 5.5 * c, d = s.locked ? 1 : s.d;
          range(11, i => range(11, j => { const on = Math.abs(i - 5) % d === 0 && Math.abs(j - 5) % d === 0 && Math.abs(i - 5) <= d && Math.abs(j - 5) <= d; g.rect(x0 + i * c, y0 + j * c, c * .9, c * .9, { fill: on ? 'blue' : 'panel', fa: on ? .85 : 1, c: on ? 'blue' : 'line', r: 2 }); }));
          if (!s.locked) { const span = 2 * d + 1; g.rect(x0 + (5 - d) * c, y0 + (5 - d) * c, span * c - .08, span * c - .08, { c: 'yellow', w: 3, fa: 0, r: 2 }); }
          g.text(8, 11.3, s.locked ? '现在画的是 d = 1' : `跨度 ${2 * s.d + 1}×${2 * s.d + 1}，用到 9 个格`, { bold: 1, fs: 16 });
        },
        info: s => `跨度 = 3+2×(${s.d}−1) = <b>${2 * s.d + 1}</b>`
      },
      {
        sec: 'B 看远', title: '叠起来看多远',
        why: ['单层视野有限。', '感受野随层数和空洞率累加。', '日常：消息一传二、二传三，传得远｜工业现场：多级传动累积行程'],
        q: '几层 3×3 叠起来，输出的一个数能看到多宽？',
        body: '步幅都是 1、核宽 3 时，每层把两边各多伸 \\(d_l\\) 格：\\[RF=1+2\\sum_l d_l\\]空洞率 1、1、1 得 7；1、2、4 得 15。参数完全一样。画面是一维示意。切换组合。',
        bodyS: '每传一层，消息向两边各多走几步。步子逐层加大，三层就能传出两倍多的距离，用的人手没变。',
        ex: { q: '四层 3×3，空洞率 1、2、4、8。感受野？', s: ['\\(1+2\\times15\\)'], a: '31' },
        one: '感受野 = 1 + 2×空洞率之和。', next: '空洞率能随便配吗？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '三层空洞率', opts: [[0, '1,1,1'], [1, '1,2,3'], [2, '1,2,4']], val: 2 }],
        draw(g, s) {
          const ds = [[1, 1, 1], [1, 2, 3], [1, 2, 4]][s.m], c = 15 / 17; s.ds = ds;
          range(4, k => { const m = reach(ds.slice(3 - k)), y = 10 - k * 2.6; g.text(.2, y + 1.1, k === 0 ? '输出的一个数' : k === 3 ? '输入' : `往下 ${k} 层`, { align: 'left', c: 'mut', fs: 12 });
            range(17, i => { const on = m[i - 8] != null; g.rect(.5 + i * c, y - .5, c * .86, 1, { fill: on ? 'blue' : 'panel', fa: on ? .8 : 1, c: on ? 'blue' : 'line', r: 2 }); }); });
        },
        info: s => s.ds ? `RF = 1+2×(${s.ds.join('+')}) = <b>${1 + 2 * s.ds.reduce((a, b) => a + b, 0)}</b>` : ''
      },
      {
        sec: 'B 看远', title: '感受野里的每一格',
        g: { q: '三层 3×3，空洞率都是 2。感受野宽 13，里面有几个输入位置真的被用到（一维）？', o: ['13 个全部', '只有 7 个', '只有 3 个'], a: 1, why: '每层偏移只有 −2、0、2，累加结果总是偶数：−6 到 6 的偶数共 7 个。' },
        why: ['感受野的宽度只说明最远够到哪里。', '中间每个位置有没有参与计算，要一层层追下去。', '日常：量完栏杆，要弄清到底量过哪几根｜工业现场：抽检要弄清抽到了哪些件'],
        q: '感受野大，是不是里面每个像素都看到了？',
        body: '把各层偏移逐层相加，就知道哪些输入位置通到输出。全用 2 时只有偶数位置，这叫<b>网格效应</b>（gridding）。把空洞率配成 1、2、3，这个例子里空当能补满。“没有公因数”只是必要条件：2、3、5 没有公因数，仍漏掉 ±9。一般从 1 起步、别跳太大，配完要数一遍。柱高是连到输出的路径条数。切换看。',
        bodyS: '三个人都只肯两步两步地走，单数格子永远没人踩到。其中有人迈一步，单数格子就补上了。',
        ex: { q: '两层空洞率 3、3。能用到哪些偏移？', s: ['{−3,0,3} 两两相加'], a: '−6、−3、0、3、6' },
        one: '同样的大空洞率连用会漏格。', next: '物体有大有小，固定一种视野不够。能不能几种一起用？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '三层空洞率', opts: [[0, '2,2,2'], [1, '1,2,3']], val: 0 }],
        draw(g, s) {
          const ds = [[2, 2, 2], [1, 2, 3]][s.m], m = reach(ds), c = 1.1, mx = Math.max(...Object.values(m)); s.used = Object.keys(m).length; s.rf = 1 + 2 * ds.reduce((a, b) => a + b, 0);
          if (s.locked) { range(13, i => g.rect(.85 + i * c, 2, c * .86, 1.2, { c: 'line', fill: 'panel', r: 2 })); g.text(8, 6.5, '13 个输入位置\n哪些通到输出？', { bold: 1, fs: 18 }); return; }
          range(s.rf, i => { const o = i - (s.rf - 1) / 2, v = m[o] || 0, x = 8 - s.rf * c / 2 + i * c; g.rect(x, 2, c * .86, 1.2, { c: v ? 'blue' : 'red', fill: v ? 'blue' : 'red', fa: v ? .7 : .2, r: 2 }); if (v) g.rect(x, 3.5, c * .86, v / mx * 6.5, { fill: 'gold', fa: .6, w: 0, r: 2 }); g.text(x + c * .43, 1.3, L.neg(o), { fs: 12, c: 'mut' }); });
          g.text(8, 11.2, '下排：蓝 = 用到，红 = 漏掉', { bold: 1 });
        },
        info: s => `感受野 ${s.rf || ''}，实际用到 <b class="${s.used < s.rf ? 'no' : 'ok'}">${s.used || ''}</b>`
      },
      {
        sec: 'B 看远', title: '几种视野一起用',
        why: ['大物体要大视野，小物体要小视野。', '并联几个分支再拼起来，让后面的层自己挑。', '日常：看病同时拍局部和全身片｜工业现场：广角相机加近景相机'],
        q: '怎样同时顾到局部和整体？',
        body: '两条路：<b>DeepLab</b> 并联几个不同空洞率的卷积（<b>空洞空间金字塔池化</b>，ASPP）；<b>PSPNet</b> 把特征图分别平均成 1×1、2×2 等几种粗细（<b>金字塔池化</b>），放大回去和原特征拼在一起。画面算后者。切换粗细。',
        bodyS: '认一个像素时同时参考三份报告：它自己和邻居长什么样、它所在的那一大块大概是什么、整张图讲的是什么场景。',
        ex: { q: '2×2 特征 [[3,5],[7,9]] 做 1×1 池化。结果？', s: ['四个数取平均'], a: '6' },
        note: '这里取了简化版：论文用多种尺寸，池化后还接 1×1 卷积。',
        one: '并联多种视野再拼接。', next: '分类对了，边界却常常糊成一片。图像本身的颜色能帮忙吗？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'n', label: '池化到', opts: [[1, '1×1'], [2, '2×2']], val: 2 }],
        draw(g, s) {
          g.text(3.6, 10.8, '原特征 4×4', { bold: 1 }); L.cells(g, PY, .8, 10, 1.4, { style: v => ({ fill: 'blue', fa: v / 10 }) });
          const n = +s.n, A = blockAvg(PY, n);
          g.arrow(7, 7.2, 9, 7.2, { c: 'mut', w: 3 }); g.text(12.2, 10.8, `${n}×${n} 平均`, { bold: 1 });
          L.cells(g, A, 9.4, 10, 5.6 / n, { fs: 22, style: v => ({ fill: 'green', fa: v / 10 }) });
        },
        info: s => `整图平均 ${fmt(blockAvg(PY, 1)[0][0], 2)}`
      },
      {
        sec: 'C 修边', title: '颜色相近就该同类',
        why: ['网络逐像素给概率，边界处忽左忽右。', '图像里颜色一样的邻居多半是同一物体，加一条"不一致要罚款"。', '日常：填色书里同一块区域涂同一种颜色｜工业现场：测量值滤波时不跨过台阶'],
        q: '怎样让边界贴着颜色变化走？',
        body: '<b>条件随机场</b>（conditional random field，CRF）给整组标签算一个能量，取最小：\\[E=\\sum_i -\\ln p_i(y_i)+\\lambda\\sum_{(i,j)} w_{ij}\\,[y_i\\ne y_j]\\]第一项听网络的；第二项对<b>标签不同</b>的邻居罚款，\\(w_{ij}\\) 在颜色接近时大、跨过颜色边界时几乎是 0。画面 8 个像素一行，穷举 256 种标法。拖 \\(\\lambda\\)。',
        bodyS: '网络是逐个像素投票的新手。再请一位看颜色的老师傅：颜色一样的两格，若被分成两类要说出理由；颜色突变处随便分。',
        ex: { q: '网络给某像素"是"的概率是 0.4，原来标"否"。改标成"是"要多付多少一元代价？若标"否"会和同色的"是"邻居不一致、要罚 \\(\\lambda=1\\)，改标划算吗？', s: ['\\(-\\ln0.4-(-\\ln0.6)\\approx0.41\\)', '0.41 < 1'], a: '划算，改成"是"' },
        note: '真正的全连接 CRF 让任意两个像素成对，用近似推理（均值场）求解；这里只连左右邻居。',
        one: '能量 = 听网络 + 同色邻居别打架。', next: '画面看着好了。可比较两个模型要靠一个数。',
        scene: '2d', view: F,
        knobs: [{ k: 'lam', label: 'λ', min: 0, max: 2, step: .1, val: 0, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const [lab, e] = bestLab(s.lam), c = 1.75; s.e = e; s.lab = lab;
          g.text(1, 10.9, '颜色', { align: 'left', bold: 1 }); g.text(1, 7.4, '网络给的概率', { align: 'left', bold: 1 }); g.text(1, 3.9, '能量最小的标法', { align: 'left', bold: 1 });
          range(8, i => { const x = 1 + i * c; g.rect(x, 8.8, c * .92, 1.4, { fill: 'ink', fa: C[i] * .8, c: 'line', r: 0 }); g.box(x + c * .46, 6, c * .92, 1.4, String(P[i]), { fill: 'gold', fa: P[i] * .7, c: 'line' }); g.box(x + c * .46, 2.4, c * .92, 1.6, lab[i] ? '杯' : '背', { fill: lab[i] ? 'red' : 'panel', fa: lab[i] ? .6 : 1, c: lab[i] ? 'red' : 'line' }); });
          g.line(1 + 4 * c - .06, 1.4, 1 + 4 * c - .06, 10.4, { c: 'yellow', w: 2, dash: true });
        },
        info: s => s.lab ? `能量 ${fmt(s.e, 2)}<br>虚线左右颜色突变` : ''
      },
      {
        sec: 'D 打分', title: '混淆矩阵',
        why: ['像素级结果要按类别统计对错。', '一张表记下"真实是什么、预测成什么"的像素数。', '日常：体检报告列出把谁误判成谁｜工业现场：质检统计把良品判废、废品放行各多少'],
        q: '一类分得好不好，从哪里算？',
        body: '<b>混淆矩阵</b> \\(M_{ij}\\)：真实第 \\(i\\) 类、预测成第 \\(j\\) 类的像素数。第 \\(i\\) 类的重合度\\[\\mathrm{IoU}_i=\\frac{M_{ii}}{\\text{第 }i\\text{ 行和}+\\text{第 }i\\text{ 列和}-M_{ii}}\\]分母是真实或预测为该类的全部像素。三类：背景、杯、盒。点一类看用到哪些格。',
        bodyS: '一张三乘三的账本。想知道"杯子"认得怎样，只看杯子那一行和那一列：对上的格子除以这一行一列里所有的数。',
        ex: { q: '某类对角 30，行和 40，列和 50。IoU？', s: ['\\(30/(40+50-30)\\)'], a: '0.5' },
        one: 'IoU = 对的 ÷（行和 + 列和 − 对的）。', next: '把各类的 IoU 合成一个数，和"像素对了多少"有什么不同？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'c', label: '看哪一类', opts: [[0, '背景'], [1, '杯'], [2, '盒']], val: 1 }],
        draw(g, s) {
          const M = CM.B, k = +s.c; s.iou = ious(M)[k];
          g.text(8.4, 11.6, '列 = 预测：背景 / 杯 / 盒', { bold: 1 }); ['背景', '杯', '盒'].forEach((n, i) => g.text(2, 9.5 - i * 3, `真${n}`, { bold: 1 }));
          L.cells(g, M, 3.6, 11, 3, { fs: 20, style: (v, i, j) => i === k && j === k ? { fill: 'green', fa: .6, c: 'green', w: 5 } : i === k || j === k ? { fill: 'blue', fa: .35, c: 'blue' } : {} });
          g.text(8, 1, `分子 = 绿格，分母 = 绿格 + 蓝格`, { c: 'mut' });
        },
        info: s => s.iou == null ? '' : `该类 IoU = <b>${fmt(s.iou, 3)}</b>`
      },
      {
        sec: 'D 打分', title: '像素准确率和 mIoU', noterm: ['分数'],
        g: { q: '模型甲像素准确率 92%，但两个小类 IoU 只有 0.17 和 0.25；模型乙准确率 91%，小类是 0.48 和 0.40。背景 IoU 分别约 0.92 和 0.91。谁的 mIoU 高？', o: ['模型甲更高', '两者一样高', '模型乙更高'], a: 2, why: 'mIoU 对各类 IoU 取平均，每类权重相同：甲约 0.45，乙约 0.60。' },
        why: ['两个模型要比高低，得先说清用哪个数。', '图里各类占的像素相差悬殊。', '日常：两个学生比成绩，用哪个分数来比｜工业现场：两条产线比质量，各类缺陷多少不一'],
        q: '一个数怎样才不被大类淹没？',
        body: '<b>像素准确率</b> = 对角和 ÷ 全部像素。<b>mIoU</b> = 各类 IoU 的平均\\[\\mathrm{mIoU}=\\frac1C\\sum_{i=1}^C\\mathrm{IoU}_i\\]机器人要抓的恰恰是占像素少的小物体，所以语义分割通常报 mIoU。切换两个模型。',
        bodyS: '只算"整张图涂对了多少格"，只要背景涂对就高分。按类别算平均分，杯子和盒子各占三分之一，偷懒就藏不住了。',
        ex: { q: '两类 IoU 0.8 和 0.4。mIoU？', s: ['\\((0.8+0.4)/2\\)'], a: '0.6' },
        mis: '以为准确率高分割就好。大背景会把小物体的失败盖住。',
        one: 'mIoU 让每一类权重相同。', next: '两只挨着的杯子在语义分割里是同一类，连成一片。机器人要抓其中一只。下一章：实例分割。',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '模型', opts: [['A', '甲'], ['B', '乙']], val: 'A' }],
        draw(g, s) {
          const M = CM[s.m], I = ious(M); s.a = acc(M); s.mi = miou(M);
          g.text(8, 11.3, `模型${s.m === 'A' ? '甲' : '乙'}各类 IoU`, { bold: 1, fs: 16 });
          if (s.locked) { g.text(8, 6.5, '两个模型的数字见题目', { bold: 1, fs: 18 }); return; }
          [['背景', 'mut'], ['杯', 'red'], ['盒', 'gold']].forEach(([n, c], i) => { const x = 3.5 + i * 4.5; g.rect(x - 1.4, 2, 2.8, Math.max(.05, I[i] * 8), { fill: c, fa: .65, c, r: 3 }); g.text(x, 2 + I[i] * 8, fmt(I[i], 2), { bold: 1, dy: -12, fs: 16 }); g.text(x, 1.3, n, { bold: 1 }); });
          g.line(1, 2 + s.mi * 8, 15, 2 + s.mi * 8, { c: 'yellow', w: 3, dash: true }); g.line(1, 2, 15, 2, { c: 'mut' });
        },
        info: s => s.locked || s.a == null ? '' : `像素准确率 ${fmt(s.a * 100, 0)}%<br>mIoU（黄虚线）<b>${fmt(s.mi, 3)}</b>`
      }
    ],
    quiz: [
      { q: '全卷积网络相对带全连接层的分类网络，能做到什么？', o: ['训练时不再需要标注', '接受不同大小的输入', '把步幅固定为一', '省掉所有的卷积层'], a: 1, e: '没有全连接层，输出大小随输入变。' },
      { q: '空洞卷积的空洞率加大时，参数个数怎样？', o: ['随空洞率成正比增加', '随空洞率的平方增加', '保持不变', '反而减少一些'], a: 2, e: '只是采样点拉开，权重个数还是 k×k。' },
      { q: '三层空洞率全是 2 的 3×3 卷积有什么问题？', o: ['感受野比普通卷积小', '部分像素从未被用到', '输出分辨率缩小一半', '参数量是原来的两倍'], a: 1, e: '偏移总是偶数，奇数位置漏掉。' },
      { q: 'CRF 能量里的成对项，什么时候罚得重？', o: ['颜色相近却标得不同', '颜色很不同而标相同', '网络概率高却被改掉', '两个像素都是背景时'], a: 0, e: '权重随颜色接近而大，且只对标签不同收费。' },
      { q: '共 3 类。一个只占 1% 像素、原来 IoU 不低的小类变成完全漏掉。哪个指标变化更明显？', o: ['像素准确率', '两者同样明显', '两者都不变', 'mIoU'], a: 3, e: '该类 IoU 从高变 0，在平均里占 1/C；准确率最多降 1%。' },
      { q: '某类的 IoU 分母是什么？', o: ['全图的总像素数', '只算真实为它的像素', '真实或预测为它的像素', '只算预测为它的像素'], a: 2, e: '并集：行和加列和减对角。' }
    ],
    drills: [
      { q: '三层 3×3，步幅 1，空洞率 1、2、5。感受野多大？', en: 'Three 3x3 conv layers with stride 1 have dilation rates 1, 2 and 5. What is the receptive field?', s: ['\\(1+2\\times(1+2+5)\\)'], a: '17' },
      { q: '两类混淆矩阵：真背景 (80,10)，真杯 (4,6)。求两类 IoU、mIoU 和像素准确率。', en: 'Confusion matrix (rows = truth): background (80, 10), cup (4, 6). Compute both IoUs, mIoU and pixel accuracy.', s: ['背景：\\(80/(90+84-80)=80/94\\approx0.851\\)', '杯：\\(6/(10+16-6)=0.3\\)', '准确率 86/100'], a: 'mIoU ≈ 0.576，准确率 0.86' },
      { q: 'CRF：两个同色相邻像素，p(杯) = 0.8 和 0.3，λ = 1，权重 1。四种标法哪个能量最小？', en: 'Two same-colored neighbouring pixels have p(cup) = 0.8 and 0.3. With lambda = 1 and w = 1, which of the four labelings has minimal CRF energy?', s: ['(杯,杯)：0.223+1.204=1.427', '(背,背)：1.609+0.357=1.966', '(杯,背)：0.223+0.357+1=1.580', '(背,杯)：1.609+1.204+1=3.813'], a: '两个都标杯（1.427）' },
      { q: '7×7 核、空洞率 2 的有效跨度？若改用 3×3 核达到同样跨度，空洞率取几，各多少个权重？', en: 'What is the effective size of a 7x7 kernel with dilation 2? Which dilation gives a 3x3 kernel the same size, and how many weights does each have?', s: ['\\(7+6\\times1=13\\)', '\\(3+2(d-1)=13\\)，\\(d=6\\)'], a: '13；d = 6；49 对 9' }
    ],
    summary: [
      { t: '全卷积', d: '输出随输入', f: '\\tfrac HS\\times\\tfrac WS\\times C' },
      { t: '空洞卷积', d: '拉开采样点', f: 'k+(k-1)(d-1)' },
      { t: '感受野', d: '步幅 1、核 3', f: '1+2\\sum d_l' },
      { t: 'CRF', d: '一元 + 成对', f: '\\sum-\\ln p_i+\\lambda\\sum w_{ij}[y_i\\ne y_j]' },
      { t: 'mIoU', d: '类别平均', f: '\\tfrac1C\\sum\\mathrm{IoU}_i' }
    ],
    read: [
      { b: 'fcn', s: '全卷积化与跳跃结构部分', t: '分类网络改成逐像素预测' },
      { b: 'deeplab', s: '按 atrous、ASPP、CRF 查', t: '空洞卷积、多尺度和 CRF 后处理' },
      { b: 'densecrf', s: '按 mean field 查', t: '全连接 CRF 的近似推理' }
    ]
  });
})();
