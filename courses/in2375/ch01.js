/* IN2375 第 1 章：任务与评分。链条：要什么答案 → 框怎么写 → 怎么找 → 圈得多准 → 重复的怎么办 → 对错漏 → 查准查全 → 曲线 → AP → mAP */
(function () {
  const { fmt, clamp, range } = LA, L = LIB_in2375, V = L.view, Y = L.Y, H = L.H, W = L.W;
  const dnum = (v, n = 2) => fmt(v, n);

  /* 滑窗：横向、纵向各能放几个位置 */
  const npos = (size, win, s) => Math.floor((size - win) / s) + 1;
  const SHAPES = a => [[a, a], [a, 1.5 * a], [1.5 * a, a]];
  const SIZES = [64, 128, 192];
  const count = (a, shapes) => SHAPES(a).slice(0, shapes).reduce((s, [w, h]) => s + npos(W, w, 8) * npos(H, h, 8), 0);

  /* 去重那一步的模拟检测结果：两只挨着的杯子 A、B，外加一个落在空处的框 */
  const CUPA = [200, 180, 300, 300], CUPB = [250, 180, 350, 300];
  const CAND = [
    { s: .95, b: [198, 182, 298, 302] }, { s: .90, b: [248, 178, 348, 298] }, { s: .88, b: [210, 175, 310, 295] },
    { s: .72, b: [185, 190, 285, 310] }, { s: .65, b: [236, 188, 336, 308] }, { s: .40, b: [430, 330, 520, 420] }
  ];

  /* 评分那几步 */
  const flags = thr => L.match(L.GT, L.DET, thr).map(m => m.tp);
  const PR = thr => L.pr(flags(thr), L.GT.length);
  const THRS = range(10, i => (50 + 5 * i) / 100);
  const gtBoxes = g => { L.photo(g); L.GT.forEach((b, i) => L.cup(g, b, 'gray')); L.carton(g, L.CARTON); };

  /* 按分数排好的检测清单。k = 放进来了几个；marks = false 时不画对错 */
  const list = (p, thr, k, o = {}) => {
    const M = L.match(L.GT, L.DET, thr), rh = 1 / 8.4;
    p.text(.08, 1 - rh * .55, '分数', { c: 'mut', fs: 12, align: 'left', bg: false }); p.text(.56, 1 - rh * .55, '判定', { c: 'mut', fs: 12, align: 'left', bg: false });
    M.forEach((m, i) => { const y = 1 - rh * (i + 1.6), on = i < k, c = m.tp ? 'green' : 'red'; p.rect(.03, y - rh * .42, .94, rh * .86, { fill: on ? c : 'panel', fa: on ? .2 : 1, c: on ? c : 'line', w: 1.2, r: 5 }); p.text(.08, y, dnum(m.s), { bold: 1, fs: 13, align: 'left', bg: false, c: on ? 'ink' : 'mut' }); p.text(.56, y, m.tp ? '✓ 对' : '✗ 误报', { bold: 1, fs: 13, align: 'left', bg: false, c: on ? c : 'mut' }); });
  };
  /* 左右分两块；手机上上下分 */
  const split = (g, a, o1 = {}, o2 = {}) => g.narrow
    ? [g.panel(0, 0, 1, a, o1), g.panel(0, a + .02, 1, 1, o2)]
    : [g.panel(0, .02, a - .01, .98, o1), g.panel(a + .01, .02, 1, .98, o2)];
  const prPanel = p => { p.axes({ at: [0, 0], xt: [0, .25, .5, .75, 1], yt: [0, .5, 1], xl: '查全率', yl: '查准率' }); };
  const PRVIEW = { x: [-.16, 1.08], y: [-.16, 1.14], free: true, pad: { l: 6, r: 6, t: 28, b: 6 } };

  RCI.chapter(1, {
    title: '任务与评分', en: 'Tasks and Evaluation',
    intro: {
      need: '会看坐标、会算矩形面积就够了。学过 IN2346 第 9–11 章会轻松些，没学过也能跟。学完本章，机器人能说清"杯子在照片的哪一块"，还知道自己圈得好不好。',
      goals: ['说出分类、检测、分割、跟踪各交什么答案', '算滑动窗口要问多少次', '手算两个框的重合度，并做一次非极大值抑制', '把检测结果判成对、误报、漏检，算查准率和查全率', '从一组排好序的检测结果算出平均精度 AP']
    },
    steps: [
      {
        sec: 'A 任务', title: '相机拍到了桌子，然后呢',
        g: { q: '分类网络看完这张照片，回答"杯子，把握 0.98"。机械臂能照这个答案伸手吗？', o: ['能，把握高说明认准了', '不能，缺少位置和个数', '能，只要相机固定不动'], a: 1, why: '手要伸到一个具体的地方。"有杯子"没说在哪儿，也没说有几只。' },
        why: ['你让机器人拿杯子，它先得看懂桌面照片。', '机器人接下来要动手，得先问清这个答案够不够用。', '日常：听到一句"办好了"，还得问清办好了什么｜工业现场：分拣臂动手前要核对手里的信息'],
        q: '要让机器人拿起杯子，它从照片里还缺什么信息？',
        body: '<b>图像分类</b>（classification）给整张图一个类别和一个分数。机器人拿东西还需要<b>位置</b>和<b>个数</b>：这正是<b>目标检测</b>（object detection）的工作，它给每个物体一个框。切换下面两种回答，看哪种能让手伸过去。',
        bodyS: '你问同事："桌上有杯子吗？"他说"有"。你还是拿不到，得再问"在哪儿、几只"。分类只回答第一问，检测把后两问也答了。',
        one: '伸手需要位置和个数，只有类别不够。', next: '除了"在哪个框里"，视觉还能交出哪几种更细的答案？',
        scene: '2d', view: V,
        knobs: [{ type: 'chips', k: 'm', label: '看哪种回答', opts: [['cls', '分类'], ['det', '检测']], val: 'cls' }],
        draw(g, s) {
          const O = L.scene(0); L.draw(g, O);
          const det = !s.locked && s.m === 'det';
          g.text(320, 440, det ? '检测：每个物体一个框' : '分类：杯子  0.98', { bold: 1, fs: 18, tag: true });
          if (det) O.forEach(o => { L.rect(g, o.box, { c: o.c, w: 3, r: 2 }); L.tag(g, o.box, o.name, o.c); });
          else if (!s.locked) g.text(320, 26, '在哪儿？有几只？', { bold: 1, fs: 17, c: 'red' });
        },
        info: s => s.m === 'det' ? '检测给出 <b>5</b> 个框，其中 3 只杯子（这是模拟的检测结果）' : '分类给出 1 个类别名和 1 个分数，没有任何坐标'
      },
      {
        sec: 'A 任务', title: '四种任务，四种答案',
        why: ['不同的动作需要不同细的答案。', '选错任务类型，要么信息不够，要么白费算力。', '日常：指路说"在左边那栋楼"和说"三楼第二间"细度不同｜工业现场：涂胶要轮廓，计数只要框'],
        q: '除了框，视觉还能交出哪几种答案？',
        body: '同一张照片，四个问题：<br><b>分类</b>：这张图是什么？<br><b>检测</b>：每个物体在哪个框里？<br><b>分割</b>（segmentation）：每个像素属于什么？<br><b>跟踪</b>（tracking）：下一<b>帧</b>里哪个是刚才那个？给它固定编号。<br>切换任务，再拖"第几帧"，看手推着杯子走时编号变不变。',
        bodyS: '点名像分类："这屋里有学生"。找座位像检测："第三排那个"。沿着人影描边像分割。在监控里一直盯着同一个人走来走去，像跟踪。',
        mis: '把分割当成"画得更细的框"。分割交的是每个像素的标签，不是四个坐标。',
        note: '分割还分语义、实例、全景几种，第 6–8 章细讲。',
        one: '答案越细：类别、框、像素轮廓、跨帧编号。', next: '检测交的"框"，具体是哪几个数？',
        scene: '2d', view: V,
        knobs: [{ type: 'chips', k: 'm', label: '任务', opts: [['cls', '分类'], ['det', '检测'], ['seg', '分割'], ['trk', '跟踪']], val: 'det' }, { k: 'f', label: '第几帧', min: 0, max: 3, step: 1, val: 0 }],
        draw(g, s) {
          const O = L.scene(s.f);
          if (s.m === 'seg') L.mask(g, O); else L.draw(g, O);
          if (s.m === 'cls') g.text(320, 440, '整张图：杯子', { bold: 1, fs: 18, tag: true });
          if (s.m === 'det' || s.m === 'trk') O.forEach(o => { L.rect(g, o.box, { c: o.c, w: 3, r: 2 }); L.tag(g, o.box, s.m === 'trk' ? '#' + o.id : o.name, o.c); });
          if (s.m === 'trk' && s.f > 0) [2, 5].forEach(id => { const P = range(s.f + 1, k => { const b = L.scene(k)[id - 1].box; return [(b[0] + b[2]) / 2, Y((b[1] + b[3]) / 2)]; }); g.path(P, { c: 'ink', w: 2, dash: true }); P.forEach(p => g.dot(p[0], p[1], { r: 3, c: 'ink' })); });
          if (s.m === 'seg') g.text(320, 440, '每个像素一个标签：同色 = 同一标签', { bold: 1, fs: 15, tag: true });
          if (s.m === 'trk') g.text(320, 440, '同一个物体，编号不变', { bold: 1, fs: 16, tag: true });
        },
        info: s => ({ cls: '交 1 个类别和 1 个分数', det: '每个物体交 6 个数：类别、分数、框的 4 个数', seg: `640×480 的图要交 <b>${(W * H).toLocaleString('en-US')}</b> 个像素标签`, trk: `第 ${s.f} 帧：框之外多交一个编号（这是模拟的结果）` })[s.m]
      },
      {
        sec: 'A 任务', title: '一个框，四个数',
        why: ['框是机器人唯一能直接拿去算的位置信息。', '把一种写法当成另一种读，框就画到别处去了。', '日常：快递柜说"第几列第几层"｜工业现场：视觉系统向机械臂发一组像素坐标'],
        q: '检测交的"框"，具体是哪几个数？',
        body: '图像坐标：原点在<b>左上角</b>，\\(x\\) 向右，\\(y\\) 向<b>下</b>，单位是<b>像素</b>。一个<b>边界框</b>（bounding box）常见两种写法：<br>角点式 \\((x_1,y_1,x_2,y_2)\\)：左上角和右下角。<br>中心式 \\((c_x,c_y,w,h)\\)：中心、宽、高。<br>\\[c_x=\\tfrac{x_1+x_2}{2},\\ w=x_2-x_1\\]纵向同理。一个检测结果 = 类别 + <b>置信分数</b> + 框。拖两个角点。',
        bodyS: '说一扇窗的位置，可以报"左上角和右下角在哪儿"，也可以报"正中心在哪儿、多宽多高"。两种说法是同一扇窗，换算只要加减和除以 2。',
        ex: { q: '框的角点是 \\((40,60,120,200)\\)，写成中心式。', s: ['\\(c_x=(40+120)/2=80\\)，\\(c_y=(60+200)/2=130\\)', '\\(w=120-40=80\\)，\\(h=200-60=140\\)'], a: '\\((80,130,80,140)\\)' },
        mis: '以为 y 向上。图像里 y 向下，数值大的在画面下方。',
        one: '框是 4 个数，图像坐标 y 向下。', next: '框长这样了。机器人怎么在图上找到它？',
        drag: '拖动左上角和右下角',
        scene: '2d', view: V,
        init(s) { s.a = [96, Y(196)]; s.b = [186, Y(306)]; },
        draw(g, s) {
          L.draw(g, L.scene(0));
          const x1 = Math.round(Math.min(s.a[0], s.b[0])), x2 = Math.round(Math.max(s.a[0], s.b[0])), y1 = Math.round(H - Math.max(s.a[1], s.b[1])), y2 = Math.round(H - Math.min(s.a[1], s.b[1])); s.box = [x1, y1, x2, y2];
          L.rect(g, s.box, { c: 'blue', w: 3, r: 2 }); g.dot((x1 + x2) / 2, Y((y1 + y2) / 2), { r: 5, c: 'blue', ring: 'white' });
          g.arrow(8, H - 8, 150, H - 8, { c: 'mut', w: 2 }); g.text(150, H - 8, 'x', { c: 'mut', bold: 1, dx: 12 }); g.arrow(8, H - 8, 8, H - 130, { c: 'mut', w: 2 }); g.text(8, H - 130, 'y', { c: 'mut', bold: 1, dy: 12 }); g.dot(8, H - 8, { r: 4, c: 'mut' });
          g.handle('a', s.a, { min: [0, 0], max: [W, H] }); g.handle('b', s.b, { min: [0, 0], max: [W, H] });
        },
        info: s => { const b = s.box || [96, 196, 186, 306]; return `角点式 (${b.join(', ')})<br>中心式 (${fmt((b[0] + b[2]) / 2, 1)}, ${fmt((b[1] + b[3]) / 2, 1)}, ${b[2] - b[0]}, ${b[3] - b[1]})`; }
      },
      {
        sec: 'B 找框', title: '挨个位置问一遍',
        g: { q: '照片 640×480 像素，窗口 64×64，每次挪 8 像素。把整张图扫完要问几次分类器？', o: ['约 70 次', '约 30 万次', '约 4000 次'], a: 2, why: '一行能放 73 个位置，一共 53 行，73×53 = 3869 次。位置数是"横向个数乘纵向个数"。' },
        why: ['手里已经有一个会分类的网络。', '让它看图上的每一小块，就能顺带知道位置。', '日常：拿放大镜一格格扫找掉在地上的螺丝｜工业现场：相机沿工件表面逐段拍照检查'],
        q: '只有一个分类器，怎样用它找出框？',
        body: '<b>滑动窗口</b>（sliding window）：固定一个 \\(w\\times h\\) 的窗口，从左上角开始挪，每次挪 \\(s\\) 像素（<b>步幅</b>），每个位置问一次分类器。横向能放的位置数是\\[n_x=\\Big\\lfloor\\frac{W-w}{s}\\Big\\rfloor+1\\]\\(\\lfloor\\ \\rfloor\\) 是向下取整，\\(W\\) 是图宽；纵向 \\(n_y\\) 同理，总次数 \\(n_x n_y\\)。例 \\(W=10,w=4,s=2\\)：\\(n_x=4\\)。拖步幅和窗口大小。',
        bodyS: '一把 4 格宽的尺子，放在 10 格长的纸条上，每次右移 2 格：左端能停在 0、2、4、6 四处。图片是两个方向，把横向的停法数和纵向的停法数乘起来。',
        ex: { q: '100×60 的图，20×20 的窗口，步幅 10。问几次？', s: ['\\(n_x=(100-20)/10+1=9\\)', '\\(n_y=(60-20)/10+1=5\\)', '\\(9\\times5\\)'], a: '45 次' },
        mis: '用图片面积除以窗口面积。窗口之间大量重叠，位置数由步幅决定。',
        one: '滑窗次数 = 横向位置数 × 纵向位置数。', next: '可是杯子有远有近、有高有扁，一种窗口够吗？',
        scene: '2d', view: V,
        knobs: [{ k: 's', label: '步幅 s', min: 8, max: 64, step: 8, val: 8 }, { k: 'w', label: '窗口边长', min: 64, max: 192, step: 32, val: 64 }],
        draw(g, s, t) {
          L.draw(g, L.scene(0));
          const nx = npos(W, s.w, s.s), ny = npos(H, s.w, s.s);
          if (s.locked) { L.rect(g, [0, 0, 64, 64], { c: 'blue', w: 3, r: 2 }); g.arrow(70, H - 32, 170, H - 32, { c: 'blue', w: 3 }); g.text(120, H - 32, '每次 8', { c: 'blue', bold: 1, dy: -14 }); g.text(32, H - 64, '64×64', { c: 'blue', bold: 1, dy: 14 }); return; }
          range(nx, i => g.line(i * s.s, Y(0), i * s.s, Y((ny - 1) * s.s), { c: 'blue', w: 1, a: .25 }));
          range(ny, j => g.line(0, Y(j * s.s), (nx - 1) * s.s, Y(j * s.s), { c: 'blue', w: 1, a: .25 }));
          const k = Math.floor(t * 14) % (nx * ny), x = (k % nx) * s.s, y = Math.floor(k / nx) * s.s;
          L.rect(g, [x, y, x + s.w, y + s.w], { c: 'yellow', w: 4, fill: 'yellow', fa: .18, r: 2 }); g.dot(x, Y(y), { r: 4, c: 'yellow' });
          g.text(320, 26, `格线交点 = 窗口左上角能放的位置：${nx} 列 × ${ny} 行`, { bold: 1, fs: 14, tag: true });
        },
        info: s => `横向 ${npos(W, s.w, s.s)} × 纵向 ${npos(H, s.w, s.s)} = <b>${npos(W, s.w, s.s) * npos(H, s.w, s.s)}</b> 次`
      },
      {
        sec: 'B 找框', title: '远近高矮都要找',
        why: ['近处的杯子大，远处的小，纸盒扁，瓶子瘦高。', '一种窗口只能对上一种大小和形状。', '日常：找钥匙和找行李箱，眼睛扫的范围不同｜工业现场：同一条线上要认螺丝，也要认外壳'],
        q: '大小和形状不一样的物体，滑窗怎么办？',
        body: '办法是每种大小、每种<b>宽高比</b>（aspect ratio，宽除以高）都扫一遍，次数相加。也可以反过来，窗口不变、把图缩成几个尺寸（图像金字塔），代价同样成倍。画面按步幅 8、三种大小现算。假设分类一次要 1 毫秒，看总时间。',
        bodyS: '找东西时，先按"硬币大小"扫一遍桌面，再按"书本大小"扫一遍，再按"键盘大小"扫一遍。每多一种大小、多一种形状，就多扫一整遍。',
        ex: { q: '100×60 的图，步幅 10，窗口 20×20 和 40×40 各扫一遍。总次数？', s: ['20×20：\\(9\\times5=45\\)', '40×40：\\(n_x=7,\\ n_y=3\\)，得 21', '相加 \\(45+21\\)'], a: '66 次' },
        note: '"1 毫秒"是为了算时间随手设的数，不是任何网络的实测。',
        one: '尺度和形状一多，次数成倍涨。', next: '就算不嫌慢，窗口也很难正好套住杯子。怎么说一个框圈得准不准？',
        scene: '2d', view: V,
        knobs: [{ k: 'n', label: '几种大小', min: 1, max: 3, step: 1, val: 1 }, { type: 'chips', k: 'r', label: '几种形状', opts: [[1, '1 种'], [3, '3 种']], val: 1 }],
        draw(g, s) {
          const a = g.panel(0, 0, 1, .66, { x: V.x, y: V.y, free: false, title: '要扫的窗口' }), b = g.panel(0, .68, 1, 1, { x: [0, 1], y: [0, 1], title: '每种窗口边长问几次' });
          L.draw(a, L.scene(0));
          const col = ['blue', 'green', 'purple'];
          range(s.n, i => SHAPES(SIZES[i]).slice(0, s.r).forEach(([w, h]) => L.rect(a, [320 - w / 2, 240 - h / 2, 320 + w / 2, 240 + h / 2], { c: col[i], w: 3, r: 2 })));
          const vals = range(3, i => i < s.n ? count(SIZES[i], s.r) : 0), max = 3 * count(64, 1);
          b.bars(.06, .14, .88, .7, vals, { max, labels: SIZES.map(v => v + ''), c: i => col[i], vals: (v) => v ? String(v) : '' });
        },
        info: s => { const n = range(s.n, i => count(SIZES[i], s.r)).reduce((x, y) => x + y, 0); return `合计 <b>${n}</b> 次，按每次 1 毫秒要 <b>${fmt(n / 1000, 1)} 秒</b>`; }
      },
      {
        sec: 'C 判对错', title: '框圈得有多准',
        g: { q: '预测框和真框一样大，只是向右错开了半个框宽。"交集面积 ÷ 并集面积"是多少？', o: ['1/3', '1/2', '1/4'], a: 0, why: '交集是半个框；并集是两个框减去重叠的半个，共 1.5 个框。0.5 ÷ 1.5 = 1/3。' },
        why: ['窗口和真实的杯子几乎不会分毫不差。', '需要一个数说清"圈得多准"，打分和去重都靠它。', '日常：两张剪纸叠在一起，看重叠了多少｜工业现场：检验贴标位置偏差是否超限'],
        q: '怎样用一个数说一个框圈得准不准？',
        body: '人工标好的正确框叫<b>真框</b>（ground truth）。<b>重合度</b> IoU 是\\[\\text{IoU}=\\frac{|A\\cap B|}{|A\\cup B|},\\quad |A\\cup B|=|A|+|B|-|A\\cap B|\\]\\(|\\cdot|\\) 是面积。交集的宽 = \\(\\min(x_2)-\\max(x_1)\\)，算出负数就记 0；高同理。0 是不挨着，1 是完全重合。拖蓝框试试。',
        bodyS: '两块一样大的方地毯，一块压住另一块的一半。盖住地面的总共是一块半，两层叠着的只有半块，所以比值是三分之一，比直觉的"一半"低。',
        ex: { q: 'A=(0,0,4,3)，B=(2,1,6,4)。求 IoU。', s: ['交集宽 \\(4-2=2\\)，高 \\(3-1=2\\)，面积 4', '\\(|A|=12,\\ |B|=12\\)，并集 \\(12+12-4=20\\)', '\\(4/20\\)'], a: '0.2' },
        mis: '分母只放一个框的面积。那样小框套在大框里也能得 1。',
        one: 'IoU = 交集面积 ÷ 并集面积。', next: '扫一遍会在同一只杯子周围冒出一堆框，怎么只留一个？',
        drag: '拖动蓝框中心',
        scene: '2d', view: V,
        init(s) { s.p = [320, Y(260)]; },
        draw(g, s) {
          L.photo(g); const A = [200, 180, 320, 340]; if (s.locked) s.p = [320, Y(260)];
          const B = [s.p[0] - 60, H - s.p[1] - 80, s.p[0] + 60, H - s.p[1] + 80]; s.B = B; s.A = A;
          L.cup(g, A, 'gray');
          const I = L.inter(A, B); if (!s.locked && L.area(I) > 0) L.rect(g, I, { fill: 'gold', fa: .45, c: null, r: 0 });
          L.rect(g, A, { c: 'green', w: 3, r: 2 }); L.rect(g, B, { c: 'blue', w: 3, r: 2 });
          L.tag(g, A, '真框', 'green'); g.text(B[2], Y(B[3]), '预测框', { c: 'blue', bold: 1, fs: 12, align: 'right', dy: 11 });
          if (!s.locked) { g.handle('p', s.p, {}); g.text(320, 440, `IoU = ${dnum(L.iou(A, B))}`, { bold: 1, fs: 22, tag: true }); }
          else g.text(320, 440, '两框一样大，横向错开一半', { bold: 1, fs: 16, tag: true });
        },
        info: s => { if (!s.B) return ''; const i = L.area(L.inter(s.A, s.B)), u = L.area(s.A) + L.area(s.B) - i; return `交集 ${Math.round(i)} ÷ 并集 ${Math.round(u)} = <b>${dnum(i / u)}</b>`; }
      },
      {
        sec: 'C 判对错', title: '一只杯子一堆框',
        g: { q: '两只杯子挨着，它们最好的两个框重合度 0.32，分数 0.95 和 0.90。去重时阈值设 0.3，会怎样？', o: ['两只杯子的框都留下', '两个框并成一个大框', '分数低的那只被删掉'], a: 2, why: '去重只看分数和重合度，分不出"同一只的重复框"和"旁边另一只"。超过阈值就删。' },
        why: ['相邻窗口看到的是几乎同一块画面，会一起报"杯子"。', '手臂只想要每只杯子一个框。', '日常：群里十个人发同一张照片，只留最清楚的那张｜工业现场：同一缺陷被多次拍到，只记一条'],
        q: '一只杯子周围冒出一堆框，怎么只留一个？',
        body: '<b>非极大值抑制</b>（non-maximum suppression，NMS）：<br>① 取剩下的框里分数最高的，留下；<br>② 删掉和它 IoU <b>大于阈值</b>的框；<br>③ 对剩下的重复，直到一个不剩。<br>每类物体分开做。阈值低删得狠，容易误删邻居；阈值高删得少，会留下重复框。拖阈值，看哪只杯子被删。',
        bodyS: '一群人围着抢答同一道题。先听声音最有把握的那个，和他说得差不多的都请坐下，再听剩下的人。麻烦在于：旁边另一道题的人若离得太近，也会被一起请下去。',
        ex: { q: '四个框（宽高都是 10，只在横向错开）：A 在 x=0、分 0.9，B 在 x=1、分 0.8，C 在 x=6、分 0.7，D 在 x=20、分 0.6。阈值 0.5。', s: ['留 A。IoU(A,B)=9/11≈0.82，删 B', 'IoU(A,C)=4/16=0.25，C 保住；D 不挨着', '下一轮留 C，再留 D'], a: '留下 A、C、D' },
        note: '画面里的框和分数是模拟的检测结果；去重过程是真算的。',
        one: '留最高分，删重合太多的，重复。', next: '去重以后，怎么判定剩下的每个框算对还是算错？',
        scene: '2d', view: { x: [80, 540], y: [50, 340] },
        knobs: [{ k: 'th', label: '去重阈值', min: .1, max: .9, step: .05, val: .3, fmt: v => fmt(v, 2) }, { type: 'button', label: '处理下一个', on(s) { s.k = (s.k + 1) % (L.nms(CAND, s.th).length + 1); s.hold = true; } }],
        init(s) { s.k = 0; s.hold = false; },
        draw(g, s, t) {
          L.cup(g, CUPA, 'gray'); L.cup(g, CUPB, 'gray');
          const log = L.nms(CAND, s.th), n = s.locked ? 0 : s.hold ? s.k : Math.min(log.length, Math.floor(Math.max(0, t - .6) / .8));
          const state = CAND.map(() => 0); log.slice(0, n).forEach(r => { state[r.keep] = 1; r.gone.forEach(([j]) => { state[j] = -1; }); });
          CAND.forEach((d, i) => { if (state[i] === -1) { L.rect(g, d.b, { c: 'red', w: 1.2, dash: true, a: .35, r: 2 }); return; } L.rect(g, d.b, { c: state[i] === 1 ? 'green' : 'blue', w: state[i] === 1 ? 4 : 2, r: 2 }); });
          const col = i => state[i] === 1 ? 'green' : state[i] === -1 ? 'red' : 'blue';
          g.text(125, 325, '框的分数', { c: 'mut', fs: 12 });
          CAND.forEach((d, i) => g.text(125, 291 - i * 35, `${dnum(d.s)}${state[i] === 1 ? ' 留' : state[i] === -1 ? ' 删' : ''}`, { c: col(i), bold: 1, fs: 13, tag: true }));
          L.tag(g, CAND[0].b, '0.95', col(0)); g.text(348, Y(178), '0.90', { c: col(1), bold: 1, fs: 12, align: 'right', dy: -9 }); g.text(475, Y(330), '0.40', { c: col(5), bold: 1, fs: 12, dy: -9 });
          g.text(330, 62, '框和分数是模拟的检测结果', { c: 'mut', fs: 12 }); g.text(235, 130, '杯子 A', { c: 'mut', fs: 13 }); g.text(330, 130, '杯子 B', { c: 'mut', fs: 12 });
        },
        info: s => { if (s.locked) return ''; const log = L.nms(CAND, s.th), keep = log.map(r => r.keep), b = keep.some(i => i === 1 || i === 4); return `阈值 ${fmt(s.th, 2)}：最后留下 <b>${keep.length}</b> 个框（分数 ${keep.map(i => dnum(CAND[i].s)).join('、')}）<br>${b ? '两只杯子都还有框' : '<span class="no">杯子 B 一个框都没剩</span>'}`; }
      },
      {
        sec: 'C 判对错', title: '对、误报、漏检',
        why: ['要比较两个检测器，先得统一判卷规则。', '同一只杯子报两次，不能算两次功劳。', '日常：改卷时一道题只给一次分｜工业现场：质检报警要分清真缺陷、虚警和漏掉的'],
        q: '每个框到底算对还是算错？',
        body: '把检测框按分数从高到低依次判：在<b>还没被认领</b>的真框里找 IoU 最高且 ≥ 阈值的一个。找到了是<b>真正例</b> TP；找不到是<b>误报</b> FP（位置偏了、重复了、或那里没东西）。最后没人认领的真框是<b>漏检</b> FN。<b>每一类分开判</b>：杯子框只和杯子的真框比。画面里 0.60 那个框落在纸盒上，可它报的是杯子，所以算误报。阈值可调，按"判下一个"走。',
        bodyS: '发奖：四个奖品（真杯子），按自信程度排队领。一个奖品只能领一次；手伸得离奖品太远不算领到。没领到的人是误报，没人领的奖品是漏检。',
        mis: '两个框都很准就都算对。同一个真框只认一个，另一个是误报。',
        note: '这里的检测框和分数是模拟的检测结果。VOC 类评测常用阈值 0.5。各套评测的判卷细则略有出入，本课统一用上面这条规则。',
        one: '一个真框只认一次：对、误报、漏检。', next: '一堆对和错，怎么压成能比较的数？',
        scene: '2d', view: V,
        knobs: [{ type: 'chips', k: 'th', label: '判对阈值', opts: [[.3, '0.3'], [.5, '0.5'], [.75, '0.75']], val: .5 }, { type: 'button', label: '判下一个', on(s) { s.k = s.k >= L.DET.length ? 0 : s.k + 1; s.hold = true; } }],
        init(s) { s.k = 0; s.hold = false; },
        draw(g, s, t) {
          gtBoxes(g); const M = L.match(L.GT, L.DET, s.th), n = s.hold ? s.k : Math.min(M.length, Math.floor(Math.max(0, t - .5) / .7));
          s.n = n;
          L.GT.forEach((b, j) => { const miss = n === M.length && !M.some(m => m.gt === j); L.rect(g, b, { c: miss ? 'gold' : 'ink', w: miss ? 5 : 1.5, dash: true, r: 2 }); if (miss) g.text((b[0] + b[2]) / 2, Y(b[3]), '漏检', { c: 'gold', bold: 1, fs: 14, dy: 12 }); });
          M.slice(0, n).forEach(m => { const d = L.DET[m.i], c = m.tp ? 'green' : 'red'; L.rect(g, d.b, { c, w: 3, r: 2 }); });
          const AT = [[115, 160, 0, -10], [285, 200, 0, -10], [75, 280, 0, 12], [454, 150, 0, -10], [270, 440, 0, 12], [507, 300, 0, -10], [270, 350, 0, -10]];
          M.slice(0, n).forEach(m => { const a = AT[m.i]; g.text(a[0], Y(a[1]), `${dnum(m.s)} ${m.tp ? '✓' : '✗'}`, { c: m.tp ? 'green' : 'red', bold: 1, fs: 12, dy: a[3], tag: true }); });
          g.text(320, 455, '虚线 = 真框；框和分数是模拟的', { c: 'mut', fs: 12 });
        },
        info: s => { const M = L.match(L.GT, L.DET, s.th).slice(0, s.n || 0), tp = M.filter(m => m.tp).length, fp = M.length - tp; return `已判 ${M.length} / ${L.DET.length}：TP <b class="ok">${tp}</b>，FP <b class="no">${fp}</b>${M.length === L.DET.length ? `，FN <b>${L.GT.length - tp}</b>` : ''}`; }
      },
      {
        sec: 'D 打分', title: '查准和查全',
        g: { q: '分数低于门槛的框一律不报。把门槛从高往低调，"报出的框里对的比例"会怎样？', o: ['不一定，可能降了又回升', '一路下降，后放的框更差', '保持不变，因为只看比例'], a: 0, why: '门槛每低过一个框的分数，就多放进一个框：放进错的，比例下降；放进对的，比例回升。' },
        why: ['报哪些框，由一个分数门槛决定。', '门槛挪动时，结果的好坏要能量出来。', '日常：垃圾邮件过滤，怕误删也怕漏过｜工业现场：安全光幕该停和不该停都要算账'],
        q: '一堆对和错，怎么压成能比较的数？',
        body: '<b>查准率</b>（precision）：报出来的框里对的比例。<b>查全率</b>（recall）：该找的物体里找到的比例。\\[P=\\frac{TP}{TP+FP},\\quad R=\\frac{TP}{TP+FN}\\]\\(TP+FN\\) 就是真框总数。例：\\(TP=2,FP=1\\)，真框 4 个，\\(P=2/3,R=1/2\\)。拖门槛，看两个数怎么动。',
        bodyS: '钓鱼：网眼大小决定捞什么。查准率问"捞上来的里有多少是鱼"，查全率问"池里的鱼捞到了多少"。网撒得大，鱼多了，水草也多了。',
        ex: { q: '10 只杯子，检测器报了 10 个框，其中 8 个对。查准率、查全率？', s: ['\\(TP=8,FP=2,FN=10-8=2\\)', '\\(P=8/10\\)，\\(R=8/10\\)'], a: '都是 0.8' },
        mis: '只看一个数就说检测器好。一个框都不乱报，查准率可以很高而查全率极低。',
        one: '查准管"报得对不对"，查全管"找得全不全"。', next: '门槛有无数种取法，能不能把所有门槛一次画出来？',
        scene: '2d', view: V,
        knobs: [{ k: 'th', label: '分数门槛', min: .35, max: .95, step: .05, val: .75, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const [a, b] = split(g, g.narrow ? .66 : .45, { x: [0, 1], y: [0, 1], title: '模拟的框，按分数排' }, { x: [0, 1], y: [0, 1], title: '此门槛下' });
          const k = L.DET.filter(d => d.s >= s.th - 1e-9).length; list(a, .5, k);
          const P = PR(.5)[k - 1], tp = flags(.5).slice(0, k).filter(Boolean).length;
          const txt = s.locked ? ['查准率 ？', '查全率 ？'] : [`查准率 ${tp}/${k} = ${k ? dnum(tp / k) : '—'}`, `查全率 ${tp}/4 = ${dnum(tp / 4)}`];
          b.text(.5, g.narrow ? .68 : .65, txt[0], { bold: 1, fs: g.narrow ? 17 : 20, c: 'blue' }); b.text(.5, g.narrow ? .28 : .4, txt[1], { bold: 1, fs: g.narrow ? 17 : 20, c: 'purple' });
        },
        info: s => { const k = L.DET.filter(d => d.s >= s.th - 1e-9).length, tp = flags(.5).slice(0, k).filter(Boolean).length; return `门槛 ${fmt(s.th, 2)}：报出 ${k} 个框，对 <b class="ok">${tp}</b> 个，真框共 4 个`; }
      },
      {
        sec: 'D 打分', title: '把所有门槛连成线',
        why: ['单个门槛只是一个侧面。', '一条线能看出检测器在"少而准"到"多而全"之间的表现。', '日常：油耗随车速变化的曲线｜工业现场：按不同报警阈值画出虚警和漏检的关系'],
        q: '能不能把所有门槛一次画出来？',
        body: '按分数从高到低，<b>逐个</b>放进检测框。每放一个，重算一次 \\((R,P)\\)，在图上点一个点。连起来就是<b>查准-查全曲线</b>。放进对的框：点向右走，查准率回升或保持；放进错的框：查全率不动，点竖直下掉。所以曲线常是锯齿形。拖"放进几个"。',
        bodyS: '像记账：每多签一张单子，就重算一次"签对的比例"和"该签的签了多少"。把每一次的两个数点在纸上，点连起来是一条上下起伏、整体往右走的折线。',
        ex: { q: '5 只杯子，按分数排好的判定是：对、错、对。三个点的 (R, P)？', s: ['第 1 个：(1/5, 1/1)', '第 2 个：(1/5, 1/2)', '第 3 个：(2/5, 2/3)'], a: '(0.2, 1)、(0.2, 0.5)、(0.4, 0.67)' },
        one: '逐个放框，得到一条锯齿状的曲线。', next: '曲线有起伏，两条线还难比。能不能变成一个数？',
        scene: '2d', view: V,
        knobs: [{ k: 'k', label: '放进几个框', min: 1, max: 7, step: 1, val: 7 }],
        draw(g, s) {
          const [a, b] = split(g, g.narrow ? .5 : .36, { x: [0, 1], y: [0, 1], title: '模拟的检测框' }, Object.assign({ title: '查准-查全' }, PRVIEW));
          list(a, .5, s.k); prPanel(b);
          const P = PR(.5).slice(0, s.k); b.path(P.map(q => [q.r, q.p]), { c: 'blue', w: 3 }); P.forEach((q, i) => b.dot(q.r, q.p, { r: i === P.length - 1 ? 7 : 4, c: i === P.length - 1 ? 'yellow' : 'blue', ring: 'white', w: 1 }));
        },
        info: s => { const q = PR(.5)[s.k - 1]; return `放进前 ${s.k} 个：查全率 <b>${dnum(q.r)}</b>，查准率 <b>${dnum(q.p)}</b>`; }
      },
      {
        sec: 'D 打分', title: '平均精度 AP',
        why: ['比两个检测器，最好只看一个数。', '曲线下面的面积同时奖励"排在前面的对"和"找得全"。', '日常：总成绩把多次表现合成一个分｜工业现场：验收时给检测系统一个单一指标'],
        q: '一条曲线怎么变成一个数？',
        body: '先<b>插值</b>（抹平锯齿）：查全率 \\(r\\) 处的查准率，改用 \\(r\\) 及其右边出现过的<b>最高值</b>。<br>再求台阶下的面积，这就是<b>平均精度</b> AP（average precision）：\\[AP=\\sum_k (r_k-r_{k-1})\\,p_k\\]\\(r_k\\) 是曲线到达过的第 \\(k\\) 个查全率（\\(r_0=0\\)），\\(p_k\\) 是插值后的高度。没找到的物体那一段高度为 0。切换看三个阶段。',
        bodyS: '把锯齿形的山脊用水平木板盖住，木板高度取"这里往右能看到的最高峰"。木板下面的面积就是成绩。漏掉的那部分查全率上没有板，算 0。',
        ex: { q: '5 只杯子，按分数排好：对、错、对、对、错。求 AP。', s: ['点 (R,P)：(0.2,1)、(0.2,0.5)、(0.4,0.67)、(0.6,0.75)、(0.6,0.6)', '插值：R 到 0.2 高 1；0.2 到 0.6 高取右边最大 0.75', '\\(AP=0.2\\times1+0.4\\times0.75\\)'], a: '0.5' },
        note: '有的评测代码不按面积算，而是在固定的一串查全率点上取值再平均；这里按全部查全率点算面积。',
        one: 'AP = 插值后查准-查全曲线下的面积。', next: '只有一类杯子、一个判对阈值。实际打分怎么综合？',
        scene: '2d', view: V,
        knobs: [{ type: 'chips', k: 'm', label: '看哪一步', opts: [['raw', '原曲线'], ['int', '插值'], ['area', '面积']], val: 'area' }],
        draw(g, s) {
          const [a, b] = split(g, g.narrow ? .5 : .36, { x: [0, 1], y: [0, 1], title: '模拟的检测框' }, Object.assign({ title: '查准-查全' }, PRVIEW));
          list(a, .5, 7); const P = PR(.5), S = L.steps(P);
          if (s.m === 'area') S.forEach((x, i) => { b.rect(x.r0, 0, x.r1 - x.r0, x.p, { fill: i % 2 ? 'purple' : 'blue', fa: .3, c: null, r: 0 }); b.text((x.r0 + x.r1) / 2, x.p / 2, dnum((x.r1 - x.r0) * x.p, 3), { bold: 1, fs: 14 }); });
          prPanel(b); b.path(P.map(q => [q.r, q.p]), { c: 'mut', w: 2, dash: s.m !== 'raw' }); P.forEach(q => b.dot(q.r, q.p, { r: 3.5, c: 'mut' }));
          if (s.m !== 'raw') S.forEach((x, i) => { b.line(x.r0, x.p, x.r1, x.p, { c: 'yellow', w: 4 }); b.line(x.r1, x.p, x.r1, i + 1 < S.length ? S[i + 1].p : 0, { c: 'yellow', w: 4 }); });
          if (s.m === 'area') b.text(.87, .1, '没找到\n高度 0', { c: 'mut', fs: 12 });
        },
        info: s => s.m === 'area' ? `\\(AP=0.5\\times1+0.25\\times0.75=${fmt(L.ap(PR(.5)), 4)}\\)` : s.m === 'int' ? '黄线：每处取它和右边的最高查准率' : '原曲线：7 个点，锯齿形'
      },
      {
        sec: 'D 打分', title: '从 AP 到 mAP',
        why: ['场景里不只有杯子，还有纸盒和手。', '判对阈值 0.5 很宽松，看不出框贴得紧不紧。', '日常：期末总评对多门课取平均｜工业现场：抓取要求框更紧，验收用更高阈值'],
        q: '多个类别、多种阈值，怎么合成一个总分？',
        body: '每一类单独算 AP，再对类别取平均，就是 <b>mAP</b>（mean AP）。VOC 类评测常用判对阈值 0.5，记作 AP50。<br>COCO 的主指标更严：阈值从 0.50 到 0.95、每隔 0.05 共 10 个，AP 取平均，框贴得越紧越占便宜。拖阈值，看同一批框的 AP 怎么掉。',
        bodyS: '同一批答卷，按"大致对"改一遍、按"分毫不差"改一遍，分数不一样。COCO 把从宽到严的十种改法各打一次分，再平均。',
        ex: { q: '阈值 0.5 时，杯子类 AP=0.8，纸盒类 AP=0.6。mAP？', s: ['\\((0.8+0.6)/2\\)'], a: '0.7' },
        note: 'COCO 官方代码在 101 个查全率点上取插值后的查准率再平均，和这里按面积算的结果略有差别。画面数据是模拟的。',
        one: 'mAP 对类别平均；COCO 还对阈值平均。', next: '滑窗太慢。能不能只在"可能有东西"的少数地方看？下一章：两阶段检测。',
        scene: '2d', view: V,
        knobs: [{ k: 'th', label: '判对阈值', min: .5, max: .95, step: .05, val: .5, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const [a, b] = split(g, g.narrow ? .48 : .42, Object.assign({ title: '这个阈值下的曲线' }, PRVIEW), { x: [0, 1], y: [0, 1], title: '10 个阈值的 AP' });
          prPanel(a); const P = PR(Math.round(s.th * 100) / 100); L.steps(P).forEach(x => a.rect(x.r0, 0, x.r1 - x.r0, x.p, { fill: 'blue', fa: .3, c: null, r: 0 })); a.path(P.map(q => [q.r, q.p]), { c: 'blue', w: 2.5 });
          const vals = THRS.map(t => L.ap(PR(t))), sel = Math.round((s.th - .5) / .05);
          b.bars(.04, .18, .92, .62, vals, { max: 1, c: i => i === sel ? 'yellow' : 'purple', labels: THRS.map((t, i) => i % 3 === 0 ? fmt(t, 2) : ''), fs: 12 });
          b.text(.5, .9, `十个的平均 ${fmt(vals.reduce((x, y) => x + y, 0) / 10, 3)}`, { bold: 1, fs: 15 });
        },
        info: s => `阈值 ${fmt(s.th, 2)}：AP = <b>${fmt(L.ap(PR(Math.round(s.th * 100) / 100)), 3)}</b>`
      }
    ],
    quiz: [
      { q: '机器人要确认：下一帧里被手推走的，还是刚才那只杯子。它需要哪种能力？', o: ['图像分类', '目标检测', '逐像素分割', '目标跟踪'], a: 3, e: '检测和分割每帧各做各的，只有跟踪给同一个物体固定编号。' },
      { q: '滑窗的步幅从 16 像素改成 8 像素，问分类器的次数大约变为几倍？', o: ['约 2 倍', '约 4 倍', '约 8 倍', '几乎不变'], a: 1, e: '横向位置数约翻倍，纵向也约翻倍，乘起来约 4 倍。' },
      { q: '预测框整个落在真框里面，面积是真框的四分之一。两框的 IoU 是多少？', o: ['1.0', '0.5', '0.25', '0.2'], a: 2, e: '交集就是小框（1 份），并集就是大框（4 份），1/4。' },
      { q: '两只紧挨的杯子，去重后经常只剩一只。最直接的调整和它的代价是？', o: ['调高阈值，重复框会变多', '调低阈值，邻居就能保住', '调高分数门槛，框会变多', '调低判对阈值，框会变紧'], a: 0, e: '阈值越高越不容易删框，邻居能保住，但同一只杯子的重复框也容易留下。判对阈值只影响打分，不改变框。' },
      { q: '同一只杯子上报了两个框，与真框的 IoU 都是 0.8，判对阈值 0.5。怎么判？', o: ['两个都算对，查全率翻倍', '两个都算误报，需要重报', '分数高的对，另一个误报', '分数低的对，另一个漏检'], a: 2, e: '一个真框只认领一次，按分数先后，后来者找不到空着的真框。' },
      { q: '检测器乙把甲的每个分数都除以 2，框和排序都不变。AP（全部框参与计算）会怎样？', o: ['变为原来一半', '保持不变', '变为原来两倍', '降为接近零'], a: 1, e: 'AP 只用到分数的先后顺序，不看分数的绝对大小。固定分数门槛下的查准率、查全率才会受影响。' }
    ],
    drills: [
      { q: '框 A=(10,10,50,40)，B=(30,20,70,60)。求 IoU。', en: 'Box A = (10,10,50,40) and box B = (30,20,70,60) are given as (x1,y1,x2,y2). Compute their IoU.', s: ['交集：x 从 30 到 50（宽 20），y 从 20 到 40（高 20），面积 400', '\\(|A|=40\\times30=1200,\\ |B|=40\\times40=1600\\)', '并集 \\(1200+1600-400=2400\\)'], a: '\\(400/2400=1/6\\approx0.17\\)' },
      { q: '五个 10×10 的框只在横向错开：P 在 x=0（分 0.9）、Q 在 x=2（0.85）、R 在 x=5（0.8）、S 在 x=14（0.7）、T 在 x=16（0.6）。NMS 阈值 0.5，最后留下哪些？', en: 'Five 10x10 boxes differ only in their horizontal position: P at x=0 (score 0.9), Q at x=2 (0.85), R at x=5 (0.8), S at x=14 (0.7), T at x=16 (0.6). Which boxes survive NMS with IoU threshold 0.5?', s: ['错开 \\(d\\)（\\(d<10\\)）时 \\(\\text{IoU}=(10-d)/(10+d)\\)', '留 P：与 Q 为 8/12≈0.67，删 Q；与 R 为 5/15≈0.33，保留', '留 R：与 S 错开 9，1/19≈0.05，保留；留 S：与 T 错开 2，0.67，删 T'], a: 'P、R、S' },
      { q: '4 个真框，按分数排好的检测判定依次为：错、对、对、错、对。求 AP（插值、全部查全率点）。', en: 'There are 4 ground-truth objects. Sorted by score, the detections are: FP, TP, TP, FP, TP. Compute the AP using all-point interpolation.', s: ['(R,P)：(0,0)、(0.25,0.5)、(0.5,0.67)、(0.5,0.5)、(0.75,0.6)', '插值：R 从 0 到 0.5 高 \\(2/3\\)；0.5 到 0.75 高 0.6；0.75 以后 0', '\\(AP=0.5\\times\\tfrac23+0.25\\times0.6\\)'], a: '\\(\\approx0.48\\)' },
      { q: '400×300 的图，步幅 25，窗口 50×50 和 100×100 各扫一遍。分类一次 2 毫秒。一共问几次、用多少时间？', en: 'A 400x300 image is scanned with 50x50 and 100x100 windows, both with stride 25. One classification takes 2 ms. How many evaluations are needed and how long does it take?', s: ['50×50：\\((350/25+1)\\times(250/25+1)=15\\times11=165\\)', '100×100：\\((300/25+1)\\times(200/25+1)=13\\times9=117\\)', '合计 282，乘 2 毫秒'], a: '282 次，约 0.56 秒' }
    ],
    summary: [
      { t: '四种任务', d: '分类给类别，检测给框，分割给像素，跟踪给编号', f: '\\text{cls}\\to\\text{box}\\to\\text{mask}\\to\\text{ID}' },
      { t: '滑窗次数', d: '两个方向的位置数相乘，多尺度再相加', f: 'n=\\big(\\lfloor\\tfrac{W-w}{s}\\rfloor+1\\big)\\big(\\lfloor\\tfrac{H-h}{s}\\rfloor+1\\big)' },
      { t: '重合度', d: '交集除以并集', f: '\\text{IoU}=\\frac{|A\\cap B|}{|A\\cup B|}' },
      { t: '去重与判卷', d: '按分数从高到低；一个真框只认一次', f: '\\text{IoU}>\\tau\\Rightarrow\\text{delete}' },
      { t: '查准与查全', d: '对的比例、找全的比例', f: 'P=\\tfrac{TP}{TP+FP},\\ R=\\tfrac{TP}{TP+FN}' },
      { t: 'AP 与 mAP', d: '插值曲线下面积；对类别平均', f: 'AP=\\sum_k(r_k-r_{k-1})p_k' }
    ],
    read: [
      { b: 'szeliski', s: '第 6 章 Recognition', t: '读目标检测部分，对照本章的滑窗、NMS 和评测' },
      { b: 'voc', s: '评测方法部分（按正文里的 average precision 查）', t: '看判对错规则和 AP 是怎么定义的' }
    ]
  });
})();
