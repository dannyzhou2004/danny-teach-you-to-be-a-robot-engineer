RCI.course({
  id: 'in2375', code: 'IN2375', title: '计算机视觉 III：检测、分割与跟踪', en: 'Computer Vision III: Detection, Segmentation, and Tracking', color: '#c2255c', version: 1,
  intro: '让机器人"盯得住"：先在一张照片里圈出杯子，再描出它的轮廓，最后在视频和三维空间里一路跟着它，并猜它下一步往哪儿走。',
  exam: '笔试 90 分钟，考目标检测、分割和多目标跟踪的概念与算法；实践作业自愿做，全部通过则笔试成绩加 0.3。学期末有补考，下一学期没有。能带什么、能不能用计算器：没查到，以当期公告为准（模块描述标注冬季学期、英语授课、6 学分；2026-12-31 查）',
  source: { name: 'TUMonline 模块描述 IN2375（2026-12-31 查）', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1733754' },
  books: {
    szeliski: { a: 'Richard Szeliski', t: 'Computer Vision: Algorithms and Applications', e: '第 2 版（Springer，2022）；模块描述列的可选教材，作者网站可下载电子版', url: 'https://szeliski.org/Book/', free: true },
    voc: { a: 'Mark Everingham, Luc Van Gool, Christopher Williams, John Winn, Andrew Zisserman', t: 'The PASCAL Visual Object Classes (VOC) Challenge', e: '论文，International Journal of Computer Vision 88，2010', url: 'https://www.doi.org/10.1007/s11263-009-0275-4' },
    coco: { a: 'COCO 数据集团队', t: 'Detection Evaluation（评分说明页）', e: 'COCO 官网', url: 'https://cocodataset.org/#detection-eval', free: true },
    rcnn: { a: 'Ross Girshick, Jeff Donahue, Trevor Darrell, Jitendra Malik', t: 'Rich Feature Hierarchies for Accurate Object Detection and Semantic Segmentation（R-CNN）', e: 'arXiv:1311.2524，2013', url: 'https://arxiv.org/abs/1311.2524', free: true },
    fast: { a: 'Ross Girshick', t: 'Fast R-CNN', e: 'arXiv:1504.08083，2015', url: 'https://arxiv.org/abs/1504.08083', free: true },
    faster: { a: 'Shaoqing Ren, Kaiming He, Ross Girshick, Jian Sun', t: 'Faster R-CNN: Towards Real-Time Object Detection with Region Proposal Networks', e: 'arXiv:1506.01497，2015', url: 'https://arxiv.org/abs/1506.01497', free: true },
    yolo: { a: 'Joseph Redmon 等', t: 'You Only Look Once: Unified, Real-Time Object Detection', e: 'arXiv:1506.02640，2015', url: 'https://arxiv.org/abs/1506.02640', free: true },
    ssd: { a: 'Wei Liu 等', t: 'SSD: Single Shot MultiBox Detector', e: 'arXiv:1512.02325，2015', url: 'https://arxiv.org/abs/1512.02325', free: true },
    retina: { a: 'Tsung-Yi Lin 等', t: 'Focal Loss for Dense Object Detection（RetinaNet）', e: 'arXiv:1708.02002，2017', url: 'https://arxiv.org/abs/1708.02002', free: true },
    fpn: { a: 'Tsung-Yi Lin 等', t: 'Feature Pyramid Networks for Object Detection', e: 'arXiv:1612.03144，2016', url: 'https://arxiv.org/abs/1612.03144', free: true },
    corner: { a: 'Hei Law, Jia Deng', t: 'CornerNet: Detecting Objects as Paired Keypoints', e: 'arXiv:1808.01244，2018', url: 'https://arxiv.org/abs/1808.01244', free: true },
    points: { a: 'Xingyi Zhou, Dequan Wang, Philipp Krähenbühl', t: 'Objects as Points（CenterNet）', e: 'arXiv:1904.07850，2019', url: 'https://arxiv.org/abs/1904.07850', free: true },
    fcos: { a: 'Zhi Tian 等', t: 'FCOS: Fully Convolutional One-Stage Object Detection', e: 'arXiv:1904.01355，2019', url: 'https://arxiv.org/abs/1904.01355', free: true },
    detr: { a: 'Nicolas Carion 等', t: 'End-to-End Object Detection with Transformers（DETR）', e: 'arXiv:2005.12872，2020', url: 'https://arxiv.org/abs/2005.12872', free: true },
    ddetr: { a: 'Xizhou Zhu 等', t: 'Deformable DETR: Deformable Transformers for End-to-End Object Detection', e: 'arXiv:2010.04159，2020', url: 'https://arxiv.org/abs/2010.04159', free: true },
    fcn: { a: 'Jonathan Long, Evan Shelhamer, Trevor Darrell', t: 'Fully Convolutional Networks for Semantic Segmentation', e: 'arXiv:1411.4038，2014', url: 'https://arxiv.org/abs/1411.4038', free: true },
    dilated: { a: 'Fisher Yu, Vladlen Koltun', t: 'Multi-Scale Context Aggregation by Dilated Convolutions', e: 'arXiv:1511.07122，2015', url: 'https://arxiv.org/abs/1511.07122', free: true },
    deeplab: { a: 'Liang-Chieh Chen 等', t: 'DeepLab: Semantic Image Segmentation with Deep Convolutional Nets, Atrous Convolution, and Fully Connected CRFs', e: 'arXiv:1606.00915，2016', url: 'https://arxiv.org/abs/1606.00915', free: true },
    densecrf: { a: 'Philipp Krähenbühl, Vladlen Koltun', t: 'Efficient Inference in Fully Connected CRFs with Gaussian Edge Potentials', e: 'arXiv:1210.5644，2012', url: 'https://arxiv.org/abs/1210.5644', free: true },
    maskrcnn: { a: 'Kaiming He, Georgia Gkioxari, Piotr Dollár, Ross Girshick', t: 'Mask R-CNN', e: 'arXiv:1703.06870，2017', url: 'https://arxiv.org/abs/1703.06870', free: true },
    solo: { a: 'Xinlong Wang 等', t: 'SOLO: Segmenting Objects by Locations', e: 'arXiv:1912.04488，2019', url: 'https://arxiv.org/abs/1912.04488', free: true },
    panoptic: { a: 'Alexander Kirillov 等', t: 'Panoptic Segmentation', e: 'arXiv:1801.00868，2018', url: 'https://arxiv.org/abs/1801.00868', free: true },
    panfpn: { a: 'Alexander Kirillov 等', t: 'Panoptic Feature Pyramid Networks', e: 'arXiv:1901.02446，2019', url: 'https://arxiv.org/abs/1901.02446', free: true },
    maskformer: { a: 'Bowen Cheng, Alexander Schwing, Alexander Kirillov', t: 'Per-Pixel Classification is Not All You Need for Semantic Segmentation（MaskFormer）', e: 'arXiv:2107.06278，2021', url: 'https://arxiv.org/abs/2107.06278', free: true },
    siamfc: { a: 'Luca Bertinetto 等', t: 'Fully-Convolutional Siamese Networks for Object Tracking（SiamFC）', e: 'arXiv:1606.09549，2016', url: 'https://arxiv.org/abs/1606.09549', free: true },
    sort: { a: 'Alex Bewley 等', t: 'Simple Online and Realtime Tracking（SORT）', e: 'arXiv:1602.00763，2016', url: 'https://arxiv.org/abs/1602.00763', free: true },
    deepsort: { a: 'Nicolai Wojke, Alex Bewley, Dietrich Paulus', t: 'Simple Online and Realtime Tracking with a Deep Association Metric（Deep SORT）', e: 'arXiv:1703.07402，2017', url: 'https://arxiv.org/abs/1703.07402', free: true },
    byte: { a: 'Yifu Zhang 等', t: 'ByteTrack: Multi-Object Tracking by Associating Every Detection Box', e: 'arXiv:2110.06864，2021', url: 'https://arxiv.org/abs/2110.06864', free: true },
    clear: { a: 'Keni Bernardin, Rainer Stiefelhagen', t: 'Evaluating Multiple Object Tracking Performance: The CLEAR MOT Metrics', e: '论文，EURASIP Journal on Image and Video Processing，2008', url: 'https://doi.org/10.1155/2008/246309', free: true },
    idf1: { a: 'Ergys Ristani 等', t: 'Performance Measures and a Data Set for Multi-Target, Multi-Camera Tracking', e: 'arXiv:1609.01775，2016', url: 'https://arxiv.org/abs/1609.01775', free: true },
    hota: { a: 'Jonathon Luiten 等', t: 'HOTA: A Higher Order Metric for Evaluating Multi-Object Tracking', e: 'arXiv:2009.07736，2020', url: 'https://arxiv.org/abs/2009.07736', free: true },
    netflow: { a: 'Li Zhang, Yuan Li, Ramakant Nevatia', t: 'Global Data Association for Multi-Object Tracking Using Network Flows', e: '论文，CVPR 2008', url: 'https://doi.org/10.1109/CVPR.2008.4587584' },
    mpn: { a: 'Guillem Brasó, Laura Leal-Taixé', t: 'Learning a Neural Solver for Multiple Object Tracking', e: 'arXiv:1912.07515，2019', url: 'https://arxiv.org/abs/1912.07515', free: true },
    osvos: { a: 'Sergi Caelles 等', t: 'One-Shot Video Object Segmentation（OSVOS）', e: 'arXiv:1611.05198，2016', url: 'https://arxiv.org/abs/1611.05198', free: true },
    masktrack: { a: 'Anna Khoreva 等', t: 'Learning Video Object Segmentation from Static Images', e: 'arXiv:1612.02646，2016', url: 'https://arxiv.org/abs/1612.02646', free: true },
    stm: { a: 'Seoung Wug Oh 等', t: 'Video Object Segmentation using Space-Time Memory Networks', e: 'arXiv:1904.00607，2019', url: 'https://arxiv.org/abs/1904.00607', free: true },
    davis: { a: 'Federico Perazzi 等', t: 'A Benchmark Dataset and Evaluation Methodology for Video Object Segmentation（DAVIS）', e: '论文，CVPR 2016', url: 'https://doi.org/10.1109/CVPR.2016.85' },
    pointnet: { a: 'Charles R. Qi 等', t: 'PointNet: Deep Learning on Point Sets for 3D Classification and Segmentation', e: 'arXiv:1612.00593，2016', url: 'https://arxiv.org/abs/1612.00593', free: true },
    voxelnet: { a: 'Yin Zhou, Oncel Tuzel', t: 'VoxelNet: End-to-End Learning for Point Cloud Based 3D Object Detection', e: 'arXiv:1711.06396，2017', url: 'https://arxiv.org/abs/1711.06396', free: true },
    pillars: { a: 'Alex H. Lang 等', t: 'PointPillars: Fast Encoders for Object Detection from Point Clouds', e: 'arXiv:1812.05784，2018', url: 'https://arxiv.org/abs/1812.05784', free: true },
    ab3dmot: { a: 'Xinshuo Weng 等', t: '3D Multi-Object Tracking: A Baseline and New Evaluation Metrics', e: 'arXiv:1907.03961，2019', url: 'https://arxiv.org/abs/1907.03961', free: true },
    centerpoint: { a: 'Tianwei Yin, Xingyi Zhou, Philipp Krähenbühl', t: 'Center-based 3D Object Detection and Tracking（CenterPoint）', e: 'arXiv:2006.11275，2020', url: 'https://arxiv.org/abs/2006.11275', free: true },
    social: { a: 'Dirk Helbing, Peter Molnar', t: 'Social Force Model for Pedestrian Dynamics', e: 'arXiv:cond-mat/9805244，1998', url: 'https://arxiv.org/abs/cond-mat/9805244', free: true },
    slstm: { a: 'Alexandre Alahi 等', t: 'Social LSTM: Human Trajectory Prediction in Crowded Spaces', e: '论文，CVPR 2016', url: 'https://doi.org/10.1109/CVPR.2016.110' },
    sgan: { a: 'Agrim Gupta 等', t: 'Social GAN: Socially Acceptable Trajectories with Generative Adversarial Networks', e: 'arXiv:1803.10892，2018', url: 'https://arxiv.org/abs/1803.10892', free: true },
    cvm: { a: 'Christoph Schöller 等', t: 'What the Constant Velocity Model Can Teach Us About Pedestrian Motion Prediction', e: 'arXiv:1903.07933，2019', url: 'https://arxiv.org/abs/1903.07933', free: true },
    yolact: { a: 'Daniel Bolya 等', t: 'YOLACT: Real-time Instance Segmentation', e: 'arXiv:1904.02689，2019', url: 'https://arxiv.org/abs/1904.02689', free: true }
  },
  chapters: [
    { title: '任务与评分', en: 'Tasks and Evaluation' },
    { title: '两阶段检测', en: 'Two-Stage Detection' },
    { title: '一阶段检测', en: 'One-Stage Detection' },
    { title: '用点来检测', en: 'Point-Based Detection' },
    { title: '用 Transformer 检测', en: 'Detection with Transformers' },
    { title: '语义分割', en: 'Semantic Segmentation' },
    { title: '实例分割', en: 'Instance Segmentation' },
    { title: '全景分割', en: 'Panoptic Segmentation' },
    { title: '盯住一个目标', en: 'Visual Object Tracking' },
    { title: '同时跟很多个', en: 'Multiple Object Tracking' },
    { title: '图上的跟踪', en: 'Graph Neural Networks for Tracking' },
    { title: '视频物体分割', en: 'Video Object Segmentation' },
    { title: '三维检测与跟踪', en: '3D Detection and Tracking' },
    { title: '轨迹预测与综合', en: 'Trajectory Prediction and Wrap-up' }
  ],
  /* 官方条目原文来自模块描述 */
  syllabus: [
    { off: 'Proposal-based object detection (Faster-RCNN)', zh: '基于候选区域的目标检测', ch: [1, 2] },
    { off: 'One-stage detectors (YOLO, SSD, RetinaNet)', zh: '一阶段检测器', ch: [3] },
    { off: 'Point-based detection', zh: '基于点的检测', ch: [4] },
    { off: 'Instance segmentation (Mask-RCNN)', zh: '实例分割', ch: [7] },
    { off: 'Semantic segmentation', zh: '语义分割', ch: [6] },
    { off: 'Panoptic segmentation', zh: '全景分割', ch: [8] },
    { off: 'Video object segmentation (OSVOS)', zh: '视频物体分割', ch: [12] },
    { off: 'Visual object tracking', zh: '视觉单目标跟踪', ch: [9] },
    { off: 'Multiple object tracking', zh: '多目标跟踪', ch: [10, 11] },
    { off: 'Graph neural networks for object tracking', zh: '用图神经网络做跟踪', ch: [11] },
    { off: '3D object tracking', zh: '三维目标跟踪', ch: [13] },
    { off: 'Trajectory prediction', zh: '轨迹预测', ch: [14] }
  ],
  beyond: '第 1 章先把任务、框的重合度、去重和评分讲清，后面每一章都要用。第 5 章（用 Transformer 检测）不在模块描述的条目里，2022 年夏季学期公开讲课表的第 6 讲讲 Transformer 及其在视觉里的用法，所以单独成章。'
});

/* 本课多章共用：同一张"桌子照片"（几只杯子、一个纸盒、一只手），以及框的重合度、去重、判对错、AP。
   框一律写成图像坐标 [x1, y1, x2, y2]：原点在左上角，x 向右，y 向下。 */
window.LIB_in2375 = (function () {
  const L = {}, W = 640, H = 480;
  L.W = W; L.H = H;
  L.view = { x: [-8, 648], y: [-8, 488] };
  L.Y = y => H - y;
  L.rect = (g, b, o) => g.rect(b[0], H - b[3], b[2] - b[0], b[3] - b[1], o);
  L.tag = (g, b, str, c, o = {}) => g.text(b[0], H - b[1], str, Object.assign({ c, bold: 1, fs: 12, align: 'left', dy: -9 }, o));
  L.photo = g => { g.rect(0, 0, W, H, { fill: 'panel', c: 'line', w: 2, r: 6 }); g.rect(2, 2, W - 4, H - 150, { fill: g.mix('panel', 'gold', .12), c: null, r: 0 }); g.line(0, H - 148, W, H - 148, { c: 'line', w: 2 }); };
  /* 杯子：杯身占框宽的 76%，把手顶到框的右边 */
  L.cup = (g, b, c, o = {}) => { const [x1, y1, x2, y2] = b, w = x2 - x1, h = y2 - y1, r = x1 + w * .76, a = o.a == null ? 1 : o.a, P = [[r, H - y1 - h * .2], [x2, H - y1 - h * .3], [x2, H - y1 - h * .62], [r, H - y1 - h * .74]]; g.path(P, { c, w: 6, a }); g.rect(x1, H - y2, r - x1, h, { fill: c, fa: .5 * a, c, w: 2, r: 10, a }); g.ellipse((x1 + r) / 2, H - y1 - h * .08, (r - x1) * .46, h * .065, 0, { c, w: 2, fill: 'bg', fa: .55 * a, a }); };
  L.carton = (g, b, c = 'gray') => { const [x1, y1, x2, y2] = b; g.rect(x1, H - y2, x2 - x1, y2 - y1, { fill: c, fa: .35, c, w: 2, r: 4 }); g.line(x1, H - y1 - (y2 - y1) * .28, x2, H - y1 - (y2 - y1) * .28, { c, w: 2 }); g.line((x1 + x2) / 2, H - y1, (x1 + x2) / 2, H - y1 - (y2 - y1) * .28, { c, w: 2 }); };
  /* 手：手掌加三根手指，整个落在框里 */
  L.hand = (g, b, c = 'pink') => { const [x1, y1, x2, y2] = b, w = x2 - x1, h = y2 - y1; g.rect(x1, H - y2, w * .62, h, { fill: c, fa: .55, c, w: 2, r: 16 }); [0, 1, 2].forEach(i => g.rect(x1 + w * .55, H - y1 - h * (.3 + .31 * i), w * .45, h * .24, { fill: c, fa: .55, c, w: 2, r: 9 })); };
  /* 全课通用场景：frame = 第几帧（手往右推，中间那只杯子跟着走） */
  L.scene = frame => [
    { id: 1, name: '杯子', c: 'red', kind: 'cup', box: [96, 196, 186, 306] },
    { id: 2, name: '杯子', c: 'teal', kind: 'cup', box: [214 + 40 * frame, 290, 294 + 40 * frame, 390] },
    { id: 3, name: '杯子', c: 'orange', kind: 'cup', box: [540, 250, 610, 340] },
    { id: 4, name: '纸盒', c: 'gold', kind: 'carton', box: [390, 170, 520, 270] },
    { id: 5, name: '手', c: 'pink', kind: 'hand', box: [80 + 40 * frame, 340, 200 + 40 * frame, 430] }
  ];
  L.draw = (g, objs) => { L.photo(g); objs.forEach(o => L[o.kind](g, o.box, o.c)); };
  /* 分割结果：每个像素一个标签，同一标签同一种纯色 */
  L.mask = (g, objs) => { g.rect(0, 148, W, H - 148, { fill: g.mix('bg', 'blue', .45), c: null, r: 0 }); g.rect(0, 0, W, 148, { fill: g.mix('bg', 'green', .35), c: null, r: 0 }); objs.forEach(o => { const [x1, y1, x2, y2] = o.box, w = x2 - x1, h = y2 - y1, fill = g.col(o.c), R = (a, b, c, d) => g.rect(a, H - d, c - a, d - b, { fill, c: null, r: 6 }); if (o.kind === 'cup') { R(x1, y1, x1 + w * .76, y2); R(x1 + w * .72, y1 + h * .2, x2, y1 + h * .34); R(x1 + w * .72, y1 + h * .6, x2, y1 + h * .74); R(x2 - w * .12, y1 + h * .24, x2, y1 + h * .68); } else if (o.kind === 'hand') { R(x1, y1, x1 + w * .62, y2); [0, 1, 2].forEach(i => R(x1 + w * .55, y1 + h * (.06 + .31 * i), x2, y1 + h * (.3 + .31 * i))); } else R(x1, y1, x2, y2); }); };

  L.area = b => Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]);
  L.inter = (a, b) => [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.min(a[3], b[3])];
  L.iou = (a, b) => { const i = L.area(L.inter(a, b)); return i / (L.area(a) + L.area(b) - i); };
  /* 非极大值抑制：返回处理过程。log[k] = {keep: 本轮留下的框, gone: [被它删掉的框及重合度]} */
  L.nms = (D, thr) => { let rest = D.map((d, i) => i).sort((a, b) => D[b].s - D[a].s); const log = []; while (rest.length) { const k = rest.shift(), gone = []; rest = rest.filter(j => { const v = L.iou(D[k].b, D[j].b); if (v > thr) { gone.push([j, v]); return false; } return true; }); log.push({ keep: k, gone }); } return log; };
  /* 判对错：按分数从高到低，每个检测框找还没被认领、重合度最高且 ≥ 阈值的真框 */
  L.match = (G, D, thr) => { const used = G.map(() => false); return D.map((d, i) => i).sort((a, b) => D[b].s - D[a].s).map(i => { let best = -1, v = 0; G.forEach((g, j) => { const u = L.iou(D[i].b, g); if (!used[j] && u >= thr && u > v) { v = u; best = j; } }); if (best >= 0) used[best] = true; return { i, s: D[i].s, gt: best, iou: v, tp: best >= 0 }; }); };
  /* 依次放进前 k 个检测框时的查准率 p、查全率 r */
  L.pr = (flags, n) => { let tp = 0; return flags.map((f, k) => { if (f) tp++; return { r: tp / n, p: tp / (k + 1) }; }); };
  /* 插值后的台阶：[{r0, r1, p}]；AP = 各台阶面积之和（用全部查全率点） */
  L.steps = P => { const out = []; let r0 = 0; P.forEach((q, k) => { if (q.r > r0 + 1e-12) { const p = Math.max(...P.slice(k).map(x => x.p)); out.push({ r0, r1: q.r, p }); r0 = q.r; } }); return out; };
  L.ap = P => L.steps(P).reduce((s, x) => s + (x.r1 - x.r0) * x.p, 0);

  /* 左右分两块；手机上下分。a = 第一块占比 */
  L.split = (g, a, o1 = {}, o2 = {}) => g.narrow ? [g.panel(0, 0, 1, a, o1), g.panel(0, a + .02, 1, 1, o2)] : [g.panel(0, .02, a - .01, .98, o1), g.panel(a + .01, .02, 1, .98, o2)];
  L.neg = v => String(v).replace('-', '−');
  /* 一张数字表格：M 按行从上到下，(x, y) 是左上角，c = 格子边长（世界单位） */
  L.cells = (g, M, x, y, c, o = {}) => M.forEach((r, j) => r.forEach((v, i) => { const st = o.style ? o.style(v, i, j) : {}; g.rect(x + i * c, y - (j + 1) * c, c * .96, c * .96, { fill: st.fill || 'panel', fa: st.fa == null ? 1 : st.fa, c: st.c || 'line', w: st.w || 1.2, r: 3 }); if (v != null && !(o.blank && o.blank(i, j))) g.text(x + (i + .5) * c - .02 * c, y - (j + .5) * c, L.neg(v), { fs: st.fs || o.fs || 13, bold: 1, bg: false, c: st.tc || 'ink', max: c * g.ux - 3 }); }));
  /* 一串处理框，竖着排，带箭头。items = [[主文字, 小字, 颜色]]；x 中心、top 顶部 */
  L.flow = (g, items, x, top, w, h, gap, hl) => items.forEach(([t, sub, c], i) => { const y = top - i * (h + gap) - h / 2; g.box(x, y, w, h, t, { sub, fill: c || 'panel', fa: c ? .25 : 1, c: hl === i ? 'yellow' : c || 'line', w: hl === i ? 4 : 1.5 }); if (i + 1 < items.length) g.arrow(x, y - h / 2, x, y - h / 2 - gap, { c: 'mut', w: 2 }); });

  /* 评分那几步共用的小数据：4 只真杯子和 7 个模拟检测框 */
  L.GT = [[60, 160, 160, 280], [220, 200, 320, 320], [380, 150, 480, 270], [500, 300, 600, 420]];
  L.CARTON = [210, 350, 330, 440];
  L.DET = [
    { s: .95, b: [65, 160, 165, 280] }, { s: .90, b: [231, 200, 331, 320] }, { s: .80, b: [45, 160, 145, 280] }, { s: .70, b: [404, 150, 504, 270] },
    { s: .60, b: [210, 350, 330, 440] }, { s: .50, b: [457, 300, 557, 420] }, { s: .40, b: [220, 230, 320, 350] }
  ];
  return L;
})();
