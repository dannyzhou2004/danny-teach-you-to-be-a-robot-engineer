/* IN2375 第 7 章：实例分割。链条：同类连成一片 → 先框后掩码 → 每类一张 → 取整错位 → 双线性插值 → RoIAlign → 贴回原图 → 掩码 IoU → 掩码 AP → 原型组合 → 按位置分 */
(function () {
  const { fmt, range } = LA, L = LIB_in2375, V = L.view, Y = L.Y, W = L.W, H = L.H;
  const d2 = (v, n = 2) => L.neg(fmt(v, n));
  const F = { x: [0, 16], y: [0, 12] };
  const sig = z => 1 / (1 + Math.exp(-z));

  /* 粗栅格上的连通块个数 */
  const blobs = boxes => { const S = 10, nx = W / S, ny = H / S, on = range(ny, j => range(nx, i => boxes.some(b => i * S + 5 > b[0] && i * S + 5 < b[2] && j * S + 5 > b[1] && j * S + 5 < b[3]))); let n = 0; const seen = on.map(r => r.map(() => false)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (on[j][i] && !seen[j][i]) { n++; const st = [[i, j]]; seen[j][i] = true; while (st.length) { const [a, b] = st.pop(); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([p, q]) => { const x = a + p, y = b + q; if (on[y] && on[y][x] && !seen[y][x]) { seen[y][x] = true; st.push([x, y]); } }); } } return n; };

  /* 双线性插值：G[j][i] 是整数点上的值 */
  const G4 = [[1, 3], [5, 9]];
  const bil = (x, y) => (G4[0][0] * (1 - x) + G4[0][1] * x) * (1 - y) + (G4[1][0] * (1 - x) + G4[1][1] * x) * y;

  /* 一维特征：第 i 格中心在 i+0.5 处取值 i。从 x1 起长 4 格的区域 */
  const ramp = x => Math.max(0, x - .5);
  const poolOut = x1 => { const a = Math.floor(x1), b = Math.ceil(x1 + 4); return range(b - a, k => a + k).reduce((s, v) => s + v, 0) / (b - a); };
  const alignOut = x1 => range(4, k => ramp(x1 + k + .5)).reduce((s, v) => s + v, 0) / 4;

  /* 两条斜细条的掩码 vs 外接框：在 100×100 栅格上数 */
  const bar = (px, py) => Math.abs((py - px)) <= 6 && px >= 10 && px < 90;
  const ring = shift => { let i = 0, u = 0; for (let x = 0; x < 100; x++) for (let y = 0; y < 100; y++) { const a = bar(x, y), b = bar(x - shift, y); if (a && b) i++; if (a || b) u++; } return i / u; };
  const boxIoU = shift => { const a = [10, 4, 90, 96], b = [10 + shift, 4, 90 + shift, 96]; return L.iou(a, b); };

  /* 掩码 AP：三个预测掩码与各自真值的 IoU（模拟） */
  const PM = [{ s: .9, iou: .82 }, { s: .8, iou: .64 }, { s: .6, iou: .91 }];

  /* 原型掩码 6×6 与系数 */
  const PR = [range(6, j => range(6, i => i < 3 ? 4 : -4)), range(6, j => range(6, i => j < 3 ? 4 : -4)), range(6, j => range(6, i => Math.hypot(i - 2.5, j - 2.5) < 2 ? 4 : -4))];
  const combine = c => range(6, j => range(6, i => sig(c.reduce((s, w, k) => s + w * PR[k][j][i], 0))));

  RCI.chapter(7, {
    title: '实例分割', en: 'Instance Segmentation',
    intro: {
      need: '第 2 章的两阶段检测和区域池化，第 3 章的格子，第 6 章的逐像素分类。学完本章，机器人能从两只挨着的杯子里单独认出一只，只抓它。',
      goals: ['说清语义分割和实例分割差在哪', '说出 Mask R-CNN 的结构和掩码头的输出大小', '算出取整造成的像素错位，并做一次双线性插值', '区分框 IoU 与掩码 IoU', '说出不走框的两种思路']
    },
    steps: [
      {
        sec: 'A 个体', title: '两只杯子连成一片',
        why: ['语义分割只说"这些像素是杯子"。', '机器人要抓的是某一只。', '日常：人群照片里只知道哪里是人，数不清几个人｜工业现场：叠放的同型零件要逐个拣出'],
        q: '知道哪些像素是杯子，就能数出几只吗？',
        body: '<b>实例分割</b>：每个物体单独给一张掩码，同类的也分开。画面上两只同类杯子：语义分割把它们涂成同一种颜色，靠近时连成一块。画面现场数"连通块"（上下左右相连算一块）。拖第二只的位置。',
        bodyS: '老师点名只说"红衣服的这些人"，两个挨着站的红衣同学分不清是一个胖子还是两个人。实例分割给每人发一个号。',
        ex: { q: '一张图有 3 个人、2 只杯子。语义分割和实例分割各给几张"物体掩码"？', s: ['语义：按类别，人、杯子两类', '实例：逐个'], a: '2 类 对 5 个实例' },
        one: '同类个体要分开，才能单独操作。', next: '第 2 章的检测器已经能给每个物体一个框。在框上加点东西就行吗？',
        scene: '2d', view: V,
        knobs: [{ k: 'x', label: '第二只左边位置', min: 130, max: 360, step: 10, val: 170 }],
        draw(g, s) {
          const A = [96, 196, 186, 306], B = [s.x, 196, s.x + 90, 306]; L.mask(g, []); [A, B].forEach(b => g.rect(b[0], Y(b[3]), 90, 110, { fill: 'red', fa: 1, w: 0, r: 0 })); s.n = blobs([A, B]);
          g.text(320, 462, `语义分割看到 ${s.n} 块"杯子"（实际 2 只）`, { bold: 1, fs: 16, tag: true });
        },
        info: s => `连通块 <b class="${s.n === 2 ? 'ok' : 'no'}">${s.n || ''}</b>，实际 2 只`
      },
      {
        sec: 'A 个体', title: '在检测器上加一条支路',
        why: ['Faster R-CNN 已经给出了每个物体的框。', '在每个框里再做一次小的逐像素分类，就得到它的掩码。', '日常：先圈出每个人，再沿轮廓剪下来｜工业现场：先定位零件，再量它的精确外形'],
        q: '怎么给每个框配一张掩码？',
        body: '<b>Mask R-CNN</b> = Faster R-CNN + <b>掩码头</b>。第二阶段对每个候选并行输出三样：类别、框修正、一张 \\(m\\times m\\) 的掩码（论文里 28×28）。掩码头是一个小的全卷积网络，保住空间位置。看流程。',
        bodyS: '原来的流水线上，工人认出东西、把框描准。现在旁边加一位剪影师傅：就在这个框里，逐格说"是这个东西"还是"不是"。',
        one: '检测器 + 每个框一张小掩码。', next: '掩码头输出几张图？类别之间要不要抢像素？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '高亮', opts: [[0, '类别'], [1, '框'], [2, '掩码']], val: 2 }],
        draw(g, s) {
          g.box(8, 10.8, 8, 1.6, '主干 + RPN → 候选', { fill: 'blue', fa: .25, c: 'blue' }); g.arrow(8, 10, 8, 8.9, { c: 'mut', w: 2 }); g.box(8, 8, 8, 1.6, '区域特征（RoIAlign）', { fill: 'gold', fa: .25, c: 'gold' });
          [['类别', 3], ['框修正', 8], ['m×m 掩码', 13]].forEach(([n, x], k) => { g.arrow(8, 7.2, x, 5.1, { c: k === +s.m ? 'yellow' : 'mut', w: k === +s.m ? 4 : 2 }); g.box(x, 4.2, 4.4, 1.8, n, { fill: 'purple', fa: k === +s.m ? .55 : .15, c: k === +s.m ? 'yellow' : 'purple', w: k === +s.m ? 4 : 1.5 }); });
        },
        info: s => ['每个候选一组类别分数', '每个候选 4 个修正量', '每个候选 K 张 m×m（K = 类别数，每类一张）'][s.m]
      },
      {
        sec: 'A 个体', title: '掩码头为什么每类一张',
        g: { q: '80 个类别，掩码 28×28，掩码头每类一张。每个候选输出多少个数？', o: ['784 个', '62720 个', '2240 个'], a: 1, why: '28×28 = 784，再乘 80 类 = 62720。' },
        why: ['按语义分割的做法，每个像素在所有类别里做 softmax。', '掩码头的输出有多大，直接关系到计算量。', '日常：填表前先数清有多少个格子｜工业现场：上线前估一估数据量'],
        q: '掩码里的像素要不要在类别间竞争？',
        body: '掩码头输出 \\(K\\times m\\times m\\)，每个数过 <b>sigmoid</b> \\(\\sigma(z)=\\frac1{1+e^{-z}}\\) 变成 0–1。损失只算<b>真实类别</b>那一张，逐像素二元交叉熵 \\(-[y\\ln p+(1-y)\\ln(1-p)]\\)。分类由类别头管，掩码只管形状。画面是一个 2×2 的小例子，拖第一个像素的概率。',
        bodyS: '每个类别各备一张空白描图纸，只在认定类别的那张上描边。描杯子时，不必操心"这像素会不会更像猫"。',
        ex: { q: '真值 1，预测 0.8 的像素；真值 0，预测 0.2 的像素。各自的损失？', s: ['\\(-\\ln0.8\\)', '\\(-\\ln(1-0.2)\\)'], a: '都约 0.223' },
        one: '每类一张、各自 sigmoid，分类和形状分开。', next: '掩码要逐像素对齐。区域池化里的取整，会让它歪掉多少？',
        scene: '2d', view: F,
        knobs: [{ k: 'p', label: '左上像素预测 p', min: .05, max: .95, step: .05, val: .9, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          if (s.locked) { g.text(8, 9, '每类一张 28×28 掩码', { bold: 1, fs: 18 }); range(5, k => g.rect(3.5 + k * .9, 3.5 - k * .25, 5, 5, { fill: 'blue', fa: .2, c: 'blue', r: 0 })); g.text(8.5, 1.6, '共 80 类', { c: 'mut' }); return; }
          const Yv = [[1, 1], [0, 0]], P = [[s.p, .8], [.3, .1]];
          const loss = range(2, j => range(2, i => -(Yv[j][i] ? Math.log(P[j][i]) : Math.log(1 - P[j][i])))); s.l = loss.flat().reduce((a, b) => a + b, 0) / 4;
          [['真值 y', Yv, .6], ['预测 p', P, 6], ['每像素损失', loss.map(r => r.map(v => fmt(v, 2))), 11.4]].forEach(([n, M, x]) => { g.text(x + 2, 9.6, n, { bold: 1 }); L.cells(g, M, x, 8.6, 2, { fs: 17 }); });
        },
        info: s => s.l == null || s.locked ? '' : `平均损失 <b>${fmt(s.l, 3)}</b>`
      },
      {
        sec: 'B 对齐', title: '取整差了几个像素',
        g: { q: '总步幅 16，框左边在原图 x = 100。映射到特征图后向下取整再换回原图，左边差几个像素？', o: ['约 0.25 像素', '约 16 像素', '约 4 像素'], a: 2, why: '100/16 = 6.25，取整为 6，换回 6×16 = 96，差 4 像素。' },
        why: ['区域池化把坐标取整到整格。', '一格等于原图十几二十几个像素，掩码要求像素级对齐。', '日常：按整数分钟记时，百米成绩全错｜工业现场：定位按整格取，钻孔偏了几毫米'],
        q: '取整让区域偏了多远？',
        body: 'RoI 池化做了<b>两次</b>取整：框坐标除以步幅后取整，再把区域切成固定块数时又取整。第一次的左边偏差\\[\\Delta=x_1-\\Big\\lfloor\\tfrac{x_1}{S}\\Big\\rfloor S\\]分类对几个像素不敏感，掩码很敏感。画面红 = 真实框，黄 = 取整后。拖 \\(x_1\\)，切换 \\(S\\)。',
        bodyS: '照着缩小版地图指路，只能说"在第 6 格"。真正的门其实在这一格靠里四分之一处，按格子走就差了一段。',
        ex: { q: '步幅 32，左边 x = 250。差几个像素？', s: ['\\(\\lfloor250/32\\rfloor=7\\)，\\(7\\times32=224\\)'], a: '26 像素' },
        one: '取整偏差可达将近一个步幅。', next: '不取整，那特征图上的非整数位置怎么取值？',
        scene: '2d', view: { x: [40, 260], y: [170, 340] },
        knobs: [{ k: 'x1', label: '框左边 x₁', min: 96, max: 143, step: 1, val: 100 }, { type: 'chips', k: 'S', label: '步幅 S', opts: [[16, '16'], [32, '32']], val: 16 }],
        draw(g, s) {
          const S = +s.S, x1 = s.x1, q = Math.floor(x1 / S) * S; s.d = x1 - q; s.q = q;
          L.cup(g, [x1, 196, x1 + 90, 306], 'red');
          for (let x = 0; x <= 320; x += S) g.line(x, 172, x, 308, { c: 'line', w: 1.2 });
          g.line(x1, 172, x1, 312, { c: 'red', w: 3 }); if (!s.locked) { g.line(q, 172, q, 312, { c: 'gold', w: 3, dash: true }); g.rect(q, 176, x1 - q, 8, { fill: 'gold', fa: .9, w: 0, r: 0 }); g.text(150, 322, `差 ${fmt(x1 - q, 0)} 像素`, { bold: 1, fs: 18, c: 'yellow', tag: true }); }
          else g.text(150, 322, '红线 = 框左边', { bold: 1, fs: 16, tag: true });
        },
        info: s => s.locked || s.d == null ? '' : `x₁/S = ${fmt(s.x1 / +s.S, 3)} → 取整 ${s.q / +s.S}<br>偏差 <b>${fmt(s.d, 0)}</b> 像素`
      },
      {
        sec: 'B 对齐', title: '双线性插值',
        why: ['不取整就要在格点之间取值。', '按离四个邻居的远近做加权平均。', '日常：两个城市气温之间估中间地点的气温｜工业现场：标定表两点之间线性插值'],
        q: '格点之间的值怎么算？',
        body: '点 \\((x,y)\\)，\\(0\\le x,y\\le1\\)，四个角值 \\(a\\)（左上）、\\(b\\)（右上）、\\(c\\)（左下）、\\(d\\)（右下）。先横着插两次，再竖着插一次：\\[v=(1-y)\\big[(1-x)a+xb\\big]+y\\big[(1-x)c+xd\\big]\\]四个权重和为 1，离哪个角近，哪个权重大。拖蓝点。',
        bodyS: '你站在四家店中间，价格按离每家的远近掺在一起。走到某家门口，价格就完全是那家的；站在正中，四家各占四分之一。',
        ex: { q: '四角 a=2, b=6, c=4, d=8，点 (0.25, 0.5)。', s: ['上边 \\(0.75\\times2+0.25\\times6=3\\)', '下边 \\(0.75\\times4+0.25\\times8=5\\)', '竖向中点'], a: '4' },
        one: '远近决定权重的两次线性插值。', next: '整个区域都不取整：在规则的点上插值取样。',
        drag: '拖动蓝点',
        scene: '2d', view: { x: [-.45, 1.45], y: [-.35, 1.35] },
        knobs: [],
        init(s) { s.p = [.3, .6]; },
        draw(g, s) {
          const x = s.p[0], y = 1 - s.p[1]; s.v = bil(x, y); s.x = [x, y];
          g.rect(0, 0, 1, 1, { c: 'line', fa: 0, r: 0 }); g.line(x, 0, x, 1, { c: 'mut', dash: true }); g.line(0, s.p[1], 1, s.p[1], { c: 'mut', dash: true });
          [[0, 1, G4[0][0], 'a', (1 - x) * (1 - y)], [1, 1, G4[0][1], 'b', x * (1 - y)], [0, 0, G4[1][0], 'c', (1 - x) * y], [1, 0, G4[1][1], 'd', x * y]].forEach(([px, py, v, n, w]) => { g.dot(px, py, { r: 8 + w * 26, c: 'gold', a: .85 }); g.text(px, py, `${n}=${v}`, { dy: py ? -30 : 30, bold: 1, tag: true }); g.text(px, py, `权 ${fmt(w, 2)}`, { dy: py ? 26 : -26, fs: 12, c: 'mut' }); });
          g.handle('p', s.p, { min: [0, 0], max: [1, 1] });
        },
        info: s => s.x ? `(x, y) = (${fmt(s.x[0], 2)}, ${fmt(s.x[1], 2)})<br>v = <b>${fmt(s.v, 2)}</b>` : ''
      },
      {
        sec: 'B 对齐', title: '取整和插值比一比',
        why: ['框移动一点，输出应当跟着平滑地变。', '取整让输出一跳一跳，插值取样让它连续。', '日常：数字显示只跳整数，指针表连续转｜工业现场：编码器分辨率低时位置反馈呈台阶'],
        q: 'RoIAlign 到底好在哪？',
        body: '<b>RoIAlign</b>：把框分成固定的小格，每个小格里在固定位置用双线性插值取样（论文每格取 4 点再汇总），全程不取整。画面是一维：特征值沿格子均匀递增，4 格长的框从 \\(x_1\\) 起。红线是取整池化的输出，绿线是插值取样（每格中心取一点）。为看清取整，这里用平均代替第 2 章的取最大。拖 \\(x_1\\)。',
        bodyS: '框往右挪一丝，老办法要么纹丝不动，要么突然跳一大截；新办法跟着挪一丝。掩码要的就是这种"跟手"。',
        ex: { q: '特征值 f(格 i 中心) = i。框 [0.25, 4.25]，4 个取样点在各小格中心。输出？', s: ['取样点 0.75、1.75、2.75、3.75', '值 0.25、1.25、2.25、3.25'], a: '平均 1.75' },
        one: 'RoIAlign 不取整，输出随框连续变化。', next: '掩码头给出的是一张小小的 \\(m\\times m\\)。怎么放回原图？',
        scene: '2d', view: { x: [-.4, 3.4], y: [-.6, 5.4], free: true },
        knobs: [{ k: 'x', label: '框起点 x₁（格）', min: 0, max: 3, step: .05, val: 1.3, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          g.axes({ at: [0, 0], xt: [1, 2, 3], yt: [1, 2, 3, 4, 5], xl: 'x₁', yl: '输出' });
          const step = []; for (let x = 0; x <= 3.001; x += .01) step.push([x, poolOut(x)]);
          g.path(step, { c: 'red', w: 3 }); g.plot(alignOut, 0, 3, { c: 'green', w: 4 }); g.dot(s.x, poolOut(s.x), { r: 6, c: 'red' }); g.dot(s.x, alignOut(s.x), { r: 6, c: 'green' });
          g.text(.9, 5, '红：取整池化', { c: 'red', bold: 1 }); g.text(2.4, 5, '绿：插值取样', { c: 'green', bold: 1 });
        },
        info: s => `取整 ${fmt(poolOut(s.x), 2)}　插值 <b>${fmt(alignOut(s.x), 2)}</b>`
      },
      {
        sec: 'B 对齐', title: '把小掩码贴回原图',
        why: ['掩码头的输出是固定大小，框有大有小。', '按框的实际大小放大，再按 0.5 二值化。', '日常：小图稿按墙面尺寸放大描画｜工业现场：归一化模板按实物尺寸缩放后套用'],
        q: '\\(m\\times m\\) 的概率图怎样变成原图掩码？',
        body: '把 \\(m\\times m\\) 概率图用双线性插值放大到框的宽高，大于门槛（通常 0.5）的像素记为 1，贴到框在图里的位置。框外一律是 0。画面用 4×4 小图演示放大成 16×16。拖门槛。',
        bodyS: '先画在邮票大小的格子纸上，再按门框尺寸放大。放大后深浅过渡的地方，规定超过一半灰就算涂黑。',
        ex: { q: '框 56×84，掩码 28×28。横向和纵向各放大几倍？', s: ['\\(56/28\\)，\\(84/28\\)'], a: '2 倍和 3 倍' },
        mis: '以为掩码和原图一样大。它只在框里，分辨率受 m 限制。',
        one: '插值放大到框大小，过门槛贴回。', next: '框对了不代表掩码对。怎么给掩码打分？',
        scene: '2d', view: F,
        knobs: [{ k: 'th', label: '门槛', min: .2, max: .8, step: .1, val: .5, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const M = [[.1, .3, .3, .1], [.3, .9, .9, .3], [.3, .9, .8, .5], [.1, .5, .4, .1]], at = (x, y) => { const cx = Math.max(0, Math.min(3, x)), cy = Math.max(0, Math.min(3, y)), i = Math.min(2, Math.floor(cx)), j = Math.min(2, Math.floor(cy)), u = cx - i, v = cy - j; return (M[j][i] * (1 - u) + M[j][i + 1] * u) * (1 - v) + (M[j + 1][i] * (1 - u) + M[j + 1][i + 1] * u) * v; };
          g.text(3.2, 10.6, '4×4 概率图', { bold: 1 }); L.cells(g, M, .4, 9.8, 1.4, { style: v => ({ fill: 'green', fa: v }) });
          g.arrow(6.3, 7, 7.3, 7, { c: 'mut', w: 3 }); g.text(11.7, 10.6, '放大到 16×16 后过门槛', { bold: 1 });
          let n = 0; range(16, j => range(16, i => { const on = at((i + .5) / 4 - .5, (j + .5) / 4 - .5) > s.th; if (on) n++; g.rect(7.8 + i * .49, 9.8 - (j + 1) * .49, .47, .47, { fill: on ? 'green' : 'panel', fa: on ? .9 : 1, c: 'line', w: .5, r: 0 }); })); s.n = n;
        },
        info: s => s.n == null ? '' : `记为 1 的像素 <b>${s.n}</b> / 256`
      },
      {
        sec: 'C 打分', title: '框 IoU 和掩码 IoU',
        g: { q: '两根同样的斜细条，互相错开十几个像素。外接框重合很高，掩码重合会怎样？', o: ['比框低很多', '和框差不多', '比框高很多'], a: 0, why: '细条只占框的一小部分，错开后条与条几乎不重叠。' },
        why: ['实例分割既有框又有掩码，打分时用哪个重合度要想清楚。', '细长的东西斜着放时尤其要当心。', '日常：比两张剪影像不像｜工业现场：细长件定位是否对准'],
        q: '掩码对得准不准，怎么量？',
        body: '<b>掩码 IoU</b> = 两张掩码的像素交 ÷ 像素并。和框 IoU 同一个公式，把矩形面积换成像素个数。画面两根斜条，一根向右错开若干像素，同时现场算框 IoU 和掩码 IoU。拖错开量。',
        bodyS: '两把尺子斜着放，各自画出的外框差不多重合，可尺子本身一点没叠上。按尺子算才公平。',
        ex: { q: '掩码甲 40 像素、乙 60 像素，交 30。掩码 IoU？', s: ['并 = 40+60−30 = 70', '\\(30/70\\)'], a: '约 0.43' },
        one: '掩码 IoU 按像素算，对细物体苛刻得多。', next: '有了掩码 IoU，AP 怎么算？',
        scene: '2d', view: { x: [-5, 130], y: [-5, 110] },
        knobs: [{ k: 'd', label: '错开像素', min: 0, max: 30, step: 2, val: 12 }],
        draw(g, s) {
          const shift = s.locked ? 12 : s.d;
          const pts = dx => [[10 + dx, 96], [90 + dx, 16], [90 + dx, 4], [10 + dx, 84]];
          g.poly(pts(0), { fill: 'blue', fa: .55, c: 'blue', close: true }); g.poly(pts(shift), { fill: 'gold', fa: .45, c: 'gold', close: true });
          g.rect(10, 4, 80, 92, { c: 'blue', w: 2, fa: 0, r: 0 }); g.rect(10 + shift, 4, 80, 92, { c: 'gold', w: 2, fa: 0, r: 0 });
          s.a = boxIoU(shift); s.b = ring(shift); if (!s.locked) g.text(62, 105, `框 IoU ${fmt(s.a, 2)}　掩码 IoU ${fmt(s.b, 2)}`, { bold: 1, fs: 16, tag: true });
        },
        info: s => s.locked || s.a == null ? '' : `框 ${fmt(s.a, 2)}　掩码 <b>${fmt(s.b, 2)}</b>`
      },
      {
        sec: 'C 打分', title: '掩码 AP',
        why: ['检测的 AP 只用框判对错。', '实例分割把判据换成掩码 IoU，其余步骤照旧。', '日常：阅卷换了评分标准，排名流程不变｜工业现场：换验收量具，统计方法不变'],
        q: '掩码 AP 和框 AP 差在哪一步？',
        body: '按分数从高到低排预测；掩码 IoU 过门槛且该真值未被认领 → 真正例；画查准-查全曲线，算面积（第 1 章）。COCO 把多个门槛的结果平均。画面三个预测、三个真值，各自掩码 IoU 已给（模拟）。拖门槛。',
        bodyS: '只换一把尺：原来看框套得多准，现在看剪影描得多准。分数高的先打钩，过线算对，再照第 1 章的办法算面积。',
        ex: { q: '两个真值，两个预测依次是对、对。AP？', s: ['查准一直是 1，查全到 1'], a: '1' },
        one: '判据换成掩码 IoU，流程不变。', next: '这条路要先有框。有没有不走框的办法？',
        scene: '2d', view: F,
        knobs: [{ k: 'th', label: 'IoU 门槛', min: .5, max: .95, step: .05, val: .7, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const flags = PM.map(p => p.iou >= s.th - 1e-9), P = L.pr(flags, 3); s.ap = L.ap(P);
          g.text(4, 11.3, '预测（分数 / 掩码 IoU）', { bold: 1 });
          PM.forEach((p, i) => { const y = 9 - i * 2.6; g.box(4, y, 6.6, 1.9, `${fmt(p.s, 1)} / ${fmt(p.iou, 2)}　${flags[i] ? '对' : '错'}`, { fill: flags[i] ? 'green' : 'red', fa: .25, c: flags[i] ? 'green' : 'red' }); });
          g.text(12, 9, 'AP', { bold: 1, fs: 20 }); g.text(12, 6.6, fmt(s.ap, 3), { bold: 1, fs: 30, c: 'yellow' });
        },
        info: s => s.ap == null ? '' : `AP@${fmt(s.th, 2)} = <b>${fmt(s.ap, 3)}</b>`
      },
      {
        sec: 'D 不走框', title: '用原型拼掩码',
        why: ['每个框单独跑掩码头，物体多就慢。', '整图先算几张公共的"原型"，每个物体只输出几个系数。', '日常：几种基础色按比例调出任何颜色｜工业现场：标准基函数叠加出复杂轮廓'],
        q: '掩码能不能"拼"出来？',
        body: '<b>YOLACT</b>：一条支路对整图生成 \\(k\\) 张<b>原型掩码</b>，检测支路给每个物体 \\(k\\) 个系数 \\(c_i\\)，\\[M=\\sigma\\Big(\\sum_{i=1}^{k}c_iP_i\\Big)\\]\\(P_i\\) 是第 \\(i\\) 张原型，画面里是 6×6 的示意：左右分、上下分、中间圆。拖三个系数。',
        bodyS: '手上有三张透明模板：左半、上半、中心圆。每个物体只记下"这三张各用几成、要不要反着用"，叠起来就是它的剪影。',
        ex: { q: '某像素三张原型值 (4,−4,4)，系数 (1,1,0.5)。掩码概率？', s: ['\\(4-4+2=2\\)', '\\(\\sigma(2)\\)'], a: '约 0.88' },
        note: '真实的原型是学出来的，数量更多，组合后再按检测框裁剪；这里的三张是为了看清手算。',
        one: '掩码 = 原型的加权和过 sigmoid。', next: '另一条不走框的路：按位置直接给掩码。',
        scene: '2d', view: F,
        knobs: [{ k: 'a', label: 'c₁（左右）', min: -1, max: 1, step: .5, val: 1 }, { k: 'b', label: 'c₂（上下）', min: -1, max: 1, step: .5, val: 1 }, { k: 'c', label: 'c₃（圆）', min: -1, max: 1, step: .5, val: 0 }],
        draw(g, s) {
          const M = combine([s.a, s.b, s.c]); s.m = M;
          PR.forEach((p, k) => { g.text(2.2 + k * 3.6, 11.2, `原型 ${k + 1}`, { bold: 1 }); p.forEach((r, j) => r.forEach((v, i) => g.rect(.8 + k * 3.6 + i * .48, 10.4 - (j + 1) * .48, .46, .46, { fill: v > 0 ? 'blue' : 'panel', fa: .9, c: 'line', w: .5, r: 0 }))); });
          g.text(8, 6.3, '组合结果（越绿概率越高）', { bold: 1 });
          M.forEach((r, j) => r.forEach((v, i) => g.rect(5.6 + i * .8, 5.6 - (j + 1) * .8, .78, .78, { fill: 'green', fa: v, c: 'line', w: .5, r: 0 })));
        },
        info: s => `c = (${d2(s.a, 1)}, ${d2(s.b, 1)}, ${d2(s.c, 1)})`
      },
      {
        sec: 'D 不走框', title: '按位置直接分个体',
        why: ['还可以完全不经过框。', '中心位置不同的物体，用不同的输出通道表示。', '日常：按座位号发试卷，不用先圈人｜工业现场：按工位号直接归档检测结果'],
        q: '怎样让"第几个通道"代表"哪一个物体"？',
        body: '<b>SOLO</b>：把图分成 \\(S\\times S\\) 格（和第 3 章相同的归属办法）。中心落在第 \\((i,j)\\) 格的物体，类别在该格输出，掩码在第 \\(j\\cdot S+i\\) 个通道输出。同类的两只杯子中心不同格，就在不同通道里。另一类办法先分语义，再给像素学嵌入、聚成个体。拖格数看通道号。',
        bodyS: '教室按座位编号，每个座位配一个专属信箱。谁坐在哪儿，他的剪影就投进哪个信箱，两个同款校服的人也不会混。',
        ex: { q: 'S = 6，中心在第 2 列第 3 行（从 0 数）。掩码在第几个通道？', s: ['\\(3\\times6+2\\)'], a: '第 20 个（从 0 数）' },
        note: '真正的 SOLO 把中心附近几格都算正样本，这里只看中心格。两个中心落进同一格时会冲突，原方法用多层特征图缓解。',
        one: '位置编号代替框来区分个体。', next: '语义分割不分个体，实例分割不管天空和桌面这类"背景区域"。能不能一次全给出？下一章：全景分割。',
        scene: '2d', view: V,
        knobs: [{ k: 'S', label: '格数 S', min: 3, max: 9, step: 1, val: 5 }],
        draw(g, s) {
          const O = L.scene(0).filter(o => o.kind === 'cup'); L.draw(g, O);
          for (let i = 0; i <= s.S; i++) { g.line(i * W / s.S, 0, i * W / s.S, H, { c: 'line' }); g.line(0, i * H / s.S, W, i * H / s.S, { c: 'line' }); }
          s.ch = O.map(o => { const x = (o.box[0] + o.box[2]) / 2, y = (o.box[1] + o.box[3]) / 2, i = Math.floor(x / (W / s.S)), j = Math.floor(y / (H / s.S)); g.dot(x, Y(y), { r: 6, c: 'ink' }); g.text(x, Y(y), `通道 ${j * s.S + i}`, { dy: -18, bold: 1, fs: 13, tag: true }); return j * s.S + i; });
        },
        info: s => `共 ${s.S * s.S} 个通道`
      }
    ],
    quiz: [
      { q: '实例分割比语义分割多给了什么？', o: ['每个像素的深度值', '同类个体之间的区分', '图里没有的新类别', '每个物体的运动方向'], a: 1, e: '每个物体单独一张掩码。' },
      { q: 'Mask R-CNN 的掩码损失算在哪里？', o: ['所有类别的掩码上', '背景类的掩码上', '真实类别那一张上', '分数最低的那张上'], a: 2, e: '每类独立 sigmoid，只对真实类别逐像素算二元交叉熵。' },
      { q: 'RoIAlign 相对 RoI 池化的关键改动？', o: ['不取整，用插值取样', '把池化换成更大窗口', '只对小物体做池化', '让特征图步幅变大'], a: 0, e: '坐标保留小数，在非整数点上做双线性插值。' },
      { q: '步幅 16，框左边 x = 200。向下取整后的像素偏差？', o: ['0', '12', '4', '8'], a: 3, e: '200/16=12.5，取 12，12×16=192，差 8。' },
      { q: '细长斜物体，框 IoU 0.8 时掩码 IoU 通常？', o: ['一定等于 0.8', '一定高于 0.8', '可能远低于它', '一定是 0.2'], a: 2, e: '框里大部分是空的，框重合不代表物体像素重合。' },
      { q: 'YOLACT 里每个物体单独输出的是什么？', o: ['一整张原图大小的图', '一组原型组合系数', '一个跟踪用的编号', '一张深度估计小图'], a: 1, e: '原型是整图共享的，物体只给系数。' }
    ],
    drills: [
      { q: '步幅 32，框左边 x = 200。取整偏差几个像素？若改用步幅 8 呢？', en: 'With stride 32, what pixel offset does flooring introduce for a box starting at x = 200? And with stride 8?', s: ['\\(200/32=6.25\\)，偏 8', '\\(200/8=25\\)，偏 0'], a: '8 像素；0 像素' },
      { q: '四角 a=0, b=10, c=20, d=30，点 (0.4, 0.3)。双线性插值。', en: 'Bilinearly interpolate at (0.4, 0.3) with corner values a=0 (top-left), b=10, c=20, d=30 (bottom-right).', s: ['上 \\(0.6\\times0+0.4\\times10=4\\)', '下 \\(0.6\\times20+0.4\\times30=24\\)', '\\(0.7\\times4+0.3\\times24\\)'], a: '10' },
      { q: '掩码头 K = 20，m = 14。输出几个数？若 100 个候选呢？', en: 'A mask head has K = 20 classes and m = 14. How many numbers per proposal, and for 100 proposals?', s: ['\\(20\\times14^2=3920\\)', '乘 100'], a: '3920；392000' },
      { q: '预测掩码 120 像素，真值 100 像素，交 80。掩码 IoU？按门槛 0.5 和 0.75 各是对是错？', en: 'A predicted mask has 120 pixels, the ground truth 100, and they share 80. What is the mask IoU, and is it a true positive at thresholds 0.5 and 0.75?', s: ['并 140', '\\(80/140\\approx0.571\\)'], a: '约 0.57；0.5 对，0.75 错' }
    ],
    summary: [
      { t: '实例分割', d: '每个个体一张掩码', f: '\\{(c_i,M_i)\\}' },
      { t: 'Mask R-CNN', d: '检测器 + 掩码头', f: 'K\\times m\\times m' },
      { t: '取整偏差', d: '最多接近一个步幅', f: 'x-\\lfloor x/S\\rfloor S' },
      { t: '双线性插值', d: '四邻加权', f: '(1-y)[(1-x)a+xb]+y[\\dots]' },
      { t: '不走框', d: '原型组合、按位置', f: 'M=\\sigma(\\sum c_iP_i)' }
    ],
    read: [
      { b: 'maskrcnn', s: '按 RoIAlign、mask loss 查', t: '掩码支路和对齐' },
      { b: 'yolact', s: '按 prototype 查', t: '原型加系数' },
      { b: 'solo', s: '按 grid、instance category 查', t: '按位置分个体' }
    ]
  });
})();
