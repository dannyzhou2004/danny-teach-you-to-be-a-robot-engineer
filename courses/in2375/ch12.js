/* IN2375 第 12 章：视频物体分割。链条：只给第一帧轮廓 → 逐帧独立 → OSVOS 三步 → 微调多少步 → 光流搬掩码 → 查记忆 → 记忆里放什么 → 区域分 J → 边界分 F → 合起来 */
(function () {
  const { fmt, range } = LA, L = LIB_in2375;
  const F = { x: [0, 16], y: [0, 12] };

  /* J 与边界 F：真值 40×40 的方块；预测的左右边界每隔两行错开 1 像素 */
  const gtm = (x, y) => x >= 10 && x < 50 && y >= 10 && y < 50;
  const prm = (x, y) => { const o = (Math.floor(y / 2) % 2) ? 1 : -1; return y >= 10 && y < 50 && x >= 10 + o && x < 50 + o; };
  const cells = range(64 * 64, k => [k % 64, Math.floor(k / 64)]);
  const inter = cells.filter(([x, y]) => gtm(x, y) && prm(x, y)).length, union = cells.filter(([x, y]) => gtm(x, y) || prm(x, y)).length;
  const border = m => cells.filter(([x, y]) => m(x, y) && !(m(x + 1, y) && m(x - 1, y) && m(x, y + 1) && m(x, y - 1)));
  const BG = border(gtm), BP = border(prm);
  const prf = t => { const near = (p, S) => S.some(q => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) <= t), P = BP.filter(a => near(a, BG)).length / BP.length, R = BG.filter(a => near(a, BP)).length / BG.length; return { P, R, F: P + R ? 2 * P * R / (P + R) : 0 }; };
  const PRF = [0, 1, 2].map(prf);
  const soft = v => { const m = Math.max(...v), e = v.map(x => Math.exp(x - m)), s = e.reduce((a, b) => a + b, 0); return e.map(x => x / s); };
  const sq = (g, x0, w, o) => g.rect(x0, o.y0, w, o.h, o);

  RCI.chapter(12, {
    title: '视频物体分割', en: 'Video Object Segmentation',
    intro: {
      need: '第 7 章的掩码，第 9 章的只给第一帧，第 5 章的注意力。学完本章，机器人能在整段视频里贴着你指的那只杯子的轮廓走，被手挡住一角也知道少了哪块。',
      goals: ['说清任务输入和输出', '说出 OSVOS 的三步训练', '说清光流和记忆各帮什么忙', '手算一次记忆读取的权重', '分清区域分 J 和边界分 F']
    },
    steps: [
      {
        sec: 'A 任务', title: '第一帧给轮廓',
        why: ['框包含背景，机械手要知道物体真正的边。', '第一帧给掩码，之后每帧输出掩码。', '日常：描一次边，之后让别人照着抠图｜工业现场：示教一次工件外形，之后逐帧分割'],
        q: '视频物体分割和第 9 章差在哪？',
        body: '<b>视频物体分割</b>（video object segmentation，VOS）常见的设定叫<b>半监督</b>：第一帧给目标的掩码，往后每一帧输出它的掩码。第 9 章只要框，这里要每个像素。切换看两种输出。',
        bodyS: '第 9 章像用相框套住朋友；这一章要沿着朋友的身形把人剪下来，每一张照片都剪。',
        ex: { q: '一段 60 帧的视频，半监督设定下人要标几帧？', s: ['只标第一帧'], a: '1 帧' },
        one: '给一张掩码，输出每帧的掩码。', next: '每帧单独分割行不行？',
        scene: '2d', view: L.view,
        knobs: [{ type: 'chips', k: 'm', label: '输出', opts: [[0, '框'], [1, '掩码']], val: 1 }],
        draw(g, s) {
          const o = L.scene(1), c = o[1]; L.draw(g, o);
          if (+s.m) { const [x1, y1, x2, y2] = c.box, w = x2 - x1, h = y2 - y1; g.rect(x1, L.H - y2, w * .76, h, { fill: 'yellow', fa: .6, c: 'yellow', w: 2, r: 10 }); g.rect(x1 + w * .76, L.H - y1 - h * .74, w * .24, h * .48, { fill: 'yellow', fa: .6, c: null, r: 3 }); } else L.rect(g, c.box, { c: 'yellow', w: 4 });
          g.text(320, 462, +s.m ? '黄色 = 目标的像素' : '黄框 = 目标的范围', { bold: 1, fs: 15, tag: true });
        },
        info: s => (+s.m ? '机器人知道边在哪' : '框里还混着背景')
      },
      {
        sec: 'A 任务', title: '一帧一帧各算各的',
        why: ['逐帧独立处理简单、错误不累积。', '但相邻帧之间的连续性没用上。', '日常：每张照片单独修图，风格会跳｜工业现场：逐拍独立判断，读数会抖'],
        q: '独立处理会出现什么现象？',
        body: '模拟：每帧独立分割，有一定概率把旁边长得像的物体也涂进来。利用时间信息的方法会参考上一帧，范围更稳。切换两种做法，拖帧号。',
        bodyS: '记性为零的画师，每张都从头认，偶尔把双胞胎认错；参考上一张的画师，至少不会突然跳到房间另一头。',
        ex: { q: '10 帧里独立分割有 2 帧多涂了别的杯子。这 2 帧之后的帧一定错吗？', s: ['各帧互不影响'], a: '不一定' },
        one: '独立处理不累积错误，但可能闪烁。', next: '要让网络认得"这一只"，可以怎么训？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '做法', opts: [[0, '逐帧独立'], [1, '参考上一帧']], val: 0 }, { k: 'f', label: '第几帧', min: 1, max: 6, step: 1, val: 3 }],
        draw(g, s) {
          const bad = !+s.m && [3, 5].includes(+s.f), x = 3 + +s.f;
          g.rect(x - 1.2, 4, 2.4, 3.6, { fill: 'yellow', fa: .65, c: 'yellow', r: 6 }); g.rect(12, 4, 2.4, 3.6, { fill: bad ? 'yellow' : 'red', fa: bad ? .65 : .3, c: bad ? 'yellow' : 'red', r: 6 });
          g.text(x, 8.6, '目标杯', { bold: 1 }); g.text(13.2, 8.6, '另一只', { c: 'mut' }); g.text(8, 1.8, '黄色 = 分割结果（模拟）', { c: 'mut', fs: 14 }); s.bad = bad;
        },
        info: s => s.bad ? '这一帧把<b class="no">另一只</b>也涂进来了' : '这一帧只涂了目标'
      },
      {
        sec: 'B 微调', title: '专门认这一只',
        g: { q: 'OSVOS 在第一帧上微调之后，处理第 30 帧时，会把第 29 帧的结果当输入吗？', o: ['会，逐帧传下去', '不会，各帧独立', '只传目标的框'], a: 1, why: 'OSVOS 每帧单独处理，时间上的一致来自它认准了这一个目标的长相。' },
        why: ['通用网络只会分"前景和背景"，不知道你要哪一个。', '视频一帧接一帧，后面的帧怎样处理要先定下来。', '日常：请人帮忙盯住人群里的某一位｜工业现场：换线后只认新的那种件'],
        q: '只有一张标注，怎样训出专认它的网络？',
        body: '<b>OSVOS</b> 分三步：① 网络在 ImageNet 上预训练（学会一般的图像特征）；② 在带掩码的视频数据集上训练成"<b>父网络</b>"（分出前景物体）；③ 测试时，拿<b>这段视频的第一帧和它的掩码</b>再微调，之后每帧单独分割。切换看阶段。',
        bodyS: '先读通识，再学认轮廓，最后对着一张嫌疑人照片突击记忆。',
        ex: { q: 'OSVOS 测试一段新视频时，需要重新做哪一步？', s: ['前两步事先做好'], a: '只做第三步：在第一帧上微调' },
        note: '论文里还单独训练了一条找轮廓的支路来修边界；这里没画。',
        one: '预训练 → 父网络 → 在第一帧上微调。', next: '微调多少步？越多越好吗？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'k', label: '阶段', opts: [[0, '① 预训练'], [1, '② 父网络'], [2, '③ 微调']], val: 2 }],
        draw(g, s) {
          if (s.locked) { g.text(8, 9, '第 1 帧（有掩码）', { bold: 1 }); g.rect(2, 4, 3.6, 3.6, { fill: 'yellow', fa: .6, c: 'yellow', r: 6 }); g.rect(10.4, 4, 3.6, 3.6, { c: 'mut', w: 2, r: 6 }); g.text(12.2, 9, '第 30 帧', { bold: 1 }); return; }
          L.flow(g, [['ImageNet 分类', '一般图像特征', 'blue'], ['父网络', '前景和背景', 'green'], ['在第一帧微调', '认这一个', 'gold']], 8, 11, 9, 2.6, .8, +s.k);
        },
        info: s => s.locked ? '' : ['学到边缘、纹理这类通用特征', '能把显眼的物体抠出来', '只抠被指定的那一个'][s.k]
      },
      {
        sec: 'B 微调', title: '微调是要花时间的', noterm: ['分数'],
        why: ['微调步数越多，对第一帧记得越牢。', '但部署时每段视频都要先等它训完。', '日常：考前突击越久越熟，也越耽误时间｜工业现场：换型调试时间影响节拍'],
        q: '速度和精度怎么取舍？',
        body: '模拟曲线：第一帧微调步数越多，分割分数先快速上升，再变平；等待时间随步数线性增长。想更快就得用不需要在线训练的方法。拖步数。',
        bodyS: '练得越久越像样，但后面的提升越来越小，时间却一直在花。',
        ex: { q: '每步 0.1 秒，微调 200 步，开始前等多久？', s: ['\\(200\\times0.1\\)'], a: '20 秒' },
        note: '曲线和每步耗时都是模拟的，只说明形状。',
        one: '在线微调用时间换认得准。', next: '上一帧的掩码能直接利用吗？',
        scene: '2d', view: F,
        knobs: [{ k: 'n', label: '微调步数', min: 0, max: 500, step: 25, val: 100 }],
        draw(g, s) {
          const f = n => .5 + .35 * (1 - Math.exp(-n / 110)), P = range(41, i => [2 + i * .3, 1.6 + (f(i * 12.5) - .4) * 16]);
          g.line(2, 1.6, 14.2, 1.6, { c: 'mut', w: 2 }); g.line(2, 1.6, 2, 10.4, { c: 'mut', w: 2 }); g.path(P, { c: 'green', w: 4 });
          g.dot(2 + s.n / 500 * 12, 1.6 + (f(+s.n) - .4) * 16, { r: 8, c: 'yellow' }); g.text(8, .7, '步数 0 → 500', { c: 'mut' }); g.text(3.6, 11, '分割分数（模拟）', { c: 'green', bold: 1 });
          s.v = f(+s.n);
        },
        info: s => s.v == null ? '' : `分数约 ${fmt(s.v, 2)}，等待 <b>${s.n}</b> 步`
      },
      {
        sec: 'C 帮手', title: '把上一帧的掩码搬过来',
        why: ['相邻帧目标移动不大。', '知道每个像素往哪挪了（光流），就能把掩码搬过去。', '日常：动画师在上一张的基础上改下一张｜工业现场：按输送带位移平移上一拍的区域'],
        q: '运动信息怎么用？',
        body: '<b>光流</b>：每个像素从这帧到下帧的位移。把上一帧掩码按光流<b>搬运</b>（warp）过去当作猜测。<b>MaskTrack</b> 的做法是把上一帧掩码直接当网络的额外输入，让它在上面修。画面里目标向右移了 3 格，拖你估的位移。',
        bodyS: '先把上一张描好的轮廓挪过去，再照着新画面擦擦改改。',
        ex: { q: '掩码占第 2–4 列，光流为向右 2 列。搬运后占哪几列？', s: ['每列加 2'], a: '第 4–6 列' },
        one: '光流给出一个好的起点。', next: '只看上一帧，挡过之后就忘了。能记住更多吗？',
        scene: '2d', view: F,
        knobs: [{ k: 'd', label: '估计的位移（格）', min: 0, max: 6, step: 1, val: 1 }],
        draw(g, s) {
          const d = +s.d, I = Math.max(0, 3 - Math.abs(3 - d)) * 3; s.j = I / (18 - I);
          range(12, i => range(3, j => g.rect(1.4 + i * 1.1, 4.4 + j * 1.1, 1, 1, { c: 'line', fill: 'panel', r: 2 })));
          g.rect(1.4 + 4 * 1.1, 4.4, 3.2, 3.2, { c: 'green', w: 4, r: 4 }); g.rect(1.4 + (1 + d) * 1.1, 4.4, 3.2, 3.2, { fill: 'yellow', fa: .4, c: 'yellow', w: 2, r: 4 });
          g.text(8, 9.4, '绿框 = 本帧真实位置，黄块 = 搬运过来的掩码', { bold: 1, fs: 14, max: 15 * g.ux });
        },
        info: s => s.j == null ? '' : `搬运结果的 IoU <b>${fmt(s.j, 2)}</b>`
      },
      {
        sec: 'C 帮手', title: '查记忆',
        g: { q: '记忆里两条：和当前像素的相似度分别是 2 和 0。过 softmax 后，第一条的权重约是多少？', o: ['约 0.50', '约 1.00', '约 0.88'], a: 2, why: 'e² ÷ (e² + e⁰) = 7.39 ÷ 8.39 ≈ 0.88。' },
        why: ['只靠上一帧，目标消失一阵就丢了。', '过去很多帧里哪条信息该多听，要有个分配办法。', '日常：认一个很久没见的人｜工业现场：历史记录里哪条和现在最对得上'],
        q: '过去很多帧的信息怎么合起来？',
        body: '<b>时空记忆网络</b>（space-time memory，STM）：记忆里每个像素存一个<b>键</b>和一个<b>值</b>。当前像素用自己的键和所有记忆键比相似度，过 softmax 当权重，把值加权读出来：\\[y=\\sum_j w_j v_j,\\qquad w_j=\\frac{e^{k^q\\cdot k_j}}{\\sum_m e^{k^q\\cdot k_m}}\\]这就是第 5 章的注意力。画面两条记忆：前景值 1、背景值 0。拖相似度。',
        bodyS: '遇到一个拿不准的点，就去翻相册：越像的旧记录说话越有分量。',
        ex: { q: '两条记忆相似度 \\(\\ln3\\) 和 0，值 1 和 0。读出多少？', s: ['指数后 3 和 1', '权重 0.75 和 0.25'], a: '0.75' },
        note: '论文里读出的值还会和当前帧自己的值拼在一起再送解码器；相似度函数和归一化也写得更一般。',
        one: '相似度 → softmax → 加权读值。', next: '记忆里应该放哪些帧？',
        scene: '2d', view: F,
        knobs: [{ k: 'a', label: '与前景记忆的相似度', min: -3, max: 3, step: .5, val: 2 }, { k: 'b', label: '与背景记忆的相似度', min: -3, max: 3, step: .5, val: 0 }],
        draw(g, s) {
          g.box(3.6, 9.4, 4.6, 1.8, '记忆一：前景 v=1', { fill: 'yellow', fa: .25, c: 'yellow' }); g.box(12.4, 9.4, 4.6, 1.8, '记忆二：背景 v=0', { fill: 'blue', fa: .25, c: 'blue' });
          if (s.locked) { g.text(8, 4.6, '当前像素的相似度：2 和 0', { bold: 1, fs: 18 }); return; }
          const w = soft([+s.a, +s.b]); s.y = w[0];
          [[w[0], 'yellow', 3.6], [w[1], 'blue', 12.4]].forEach(([v, c, x]) => { g.rect(x - 1.2, 1.6, 2.4, Math.max(.05, v * 5.6), { fill: c, fa: .65, c, r: 3 }); g.text(x, 1.6 + v * 5.6, fmt(v, 2), { bold: 1, dy: -12, fs: 17 }); }); g.text(8, 4, `读出值 ${fmt(s.y, 2)}`, { bold: 1, fs: 18 });
        },
        info: s => s.locked || s.y == null ? '' : `前景概率约 <b>${fmt(s.y, 2)}</b>`
      },
      {
        sec: 'C 帮手', title: '记忆里放什么',
        why: ['第一帧最可靠（人标的）。', '最近一帧最像现在。', '日常：认老朋友既靠老照片也靠昨天的印象｜工业现场：基准件加最近几件一起做参照'],
        q: '存哪些帧划算？',
        body: 'STM 的做法：<b>第一帧</b>和<b>上一帧</b>总在记忆里，中间每隔 \\(N\\) 帧再存一帧。记忆越多查得越慢。拖间隔看当前是第 30 帧时存了哪些。',
        bodyS: '一本相册：首页是身份证照，末页是昨天的照片，中间隔几天贴一张。',
        ex: { q: '当前第 12 帧，每 5 帧存一次（第 5、10 帧）。记忆里有哪几帧？', s: ['第 1 帧 + 第 5、10 帧 + 上一帧 11'], a: '1、5、10、11' },
        one: '首帧、近帧、抽样的中间帧。', next: '结果好不好，怎么打分？',
        scene: '2d', view: F,
        knobs: [{ k: 'n', label: '间隔 N', min: 2, max: 15, step: 1, val: 5 }],
        draw(g, s) {
          const set = new Set([1, 29]); for (let k = +s.n; k < 30; k += +s.n) set.add(k); s.c = set.size;
          range(30, i => { const f = i + 1, x = 1.2 + (i % 10) * 1.45, y = 8 - Math.floor(i / 10) * 2; g.rect(x, y, 1.2, 1.4, { fill: f === 30 ? 'red' : set.has(f) ? 'green' : 'panel', fa: f === 30 || set.has(f) ? .65 : 1, c: 'line', r: 3 }); g.text(x + .6, y + .7, f, { fs: 12, bold: set.has(f) ? 1 : 0 }); });
          g.text(8, 11, '绿 = 在记忆里，红 = 当前帧', { bold: 1 });
        },
        info: s => s.c == null ? '' : `记忆里 <b>${s.c}</b> 帧`
      },
      {
        sec: 'D 打分', title: '区域分 J',
        why: ['看预测掩码和真掩码重合了多少。', '就是第 7 章的掩码 IoU。', '日常：剪纸和原图叠一叠看差多少｜工业现场：实测轮廓和图纸的重叠面积比'],
        q: '掩码对得准不准，先看什么？',
        body: '<b>区域分</b> \\(J\\)（DAVIS 评测沿用的记号）：\\[J=\\frac{|M\\cap G|}{|M\\cup G|}\\]逐帧算，再对整段平均。画面两个方块掩码，拖预测方块的偏移。',
        bodyS: '两张剪影叠在一起，重合部分占合起来面积的几成。',
        ex: { q: '交 90 像素，并 120 像素。J？', s: ['\\(90/120\\)'], a: '0.75' },
        one: 'J 就是掩码 IoU。', next: '面积大的物体，边糊一点 J 几乎不变。可边正是要害。',
        scene: '2d', view: F,
        knobs: [{ k: 'd', label: '偏移（格）', min: 0, max: 8, step: 1, val: 2 }],
        draw(g, s) {
          const I = 8 - +s.d; s.j = I / (16 - I); s.I = I; const c = .75;
          g.rect(2, 3, 8 * c, 6, { fill: 'green', fa: .45, c: 'green', w: 2, r: 2 }); g.rect(2 + s.d * c, 3, 8 * c, 6, { fill: 'yellow', fa: .35, c: 'yellow', w: 2, r: 2 });
          g.text(8, 10.4, '绿 = 真值，黄 = 预测（宽各 8 格）', { bold: 1, fs: 15 }); g.text(8, 1.6, `J = ${I} / ${16 - I} = ${fmt(s.j, 2)}`, { bold: 1, fs: 18 });
        },
        info: s => s.j == null ? '' : `J = <b>${fmt(s.j, 2)}</b>`
      },
      {
        sec: 'D 打分', title: '边界分 F', noterm: ['分数'],
        g: { q: '一个大方块的预测掩码和真值 J 约 0.95，但左右两条边全是 1 像素的锯齿。不给任何容差时，边界分会怎样？', o: ['也在 0.95 上下', '明显低于 0.95', '一定等于 1.00'], a: 1, why: '边界像素有很多对不上原位置，边界上的查准和查全都掉得厉害，而内部大片像素仍重合。' },
        why: ['抓取和切割靠的是轮廓。', '面积大体对了，边缘却可能很毛糙。', '日常：描红作业该怎么评分｜工业现场：零件面积合格，边缘却有毛刺'],
        q: '怎样单独给边界打分？',
        body: '<b>边界分</b> \\(F\\)：取两个掩码的边界像素，算<b>查准率</b> \\(P\\)（预测边界点有多少落在真边界附近）和<b>查全率</b> \\(R\\)，再取调和平均 \\[F=\\frac{2PR}{P+R}\\]"附近"允许几个像素的容差。画面 40×40 方块现场算。切换容差。',
        bodyS: '只比两条描边线：你的线有多少踩在原线上，原线又有多少被你踩到。',
        ex: { q: '边界查准 0.8，查全 0.4。F？', s: ['\\(2\\times0.8\\times0.4/1.2\\)'], a: '约 0.533' },
        note: 'DAVIS 的容差按图像对角线长度取，并用二部图匹配边界点；这里用"周围几格内有没有"代替。',
        one: 'F 只看边界，J 只看面积。', next: '两个分数怎么汇总？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'tol', label: '容差（像素）', opts: [[0, '0'], [1, '1'], [2, '2']], val: 0 }],
        draw(g, s) {
          const c = .2, ox = 1.4, oy = .2;
          BG.forEach(([x, y]) => g.rect(ox + x * c, oy + y * c, c, c, { fill: 'green', fa: .8, c: null, r: 0 }));
          BP.forEach(([x, y]) => g.rect(ox + x * c + c * .25, oy + y * c + c * .25, c * .5, c * .5, { fill: 'yellow', c: null, r: 0 }));
          if (s.locked) return;
          const v = PRF[+s.tol]; s.v = v; g.text(12.6, 7.6, `J = ${fmt(inter / union, 2)}`, { bold: 1, fs: 17 }); g.text(12.6, 6, `F = ${fmt(v.F, 2)}`, { bold: 1, fs: 20, c: 'gold' });
        },
        info: s => s.locked || !s.v ? '' : `P = ${fmt(s.v.P, 2)}，R = ${fmt(s.v.R, 2)}，F = <b>${fmt(s.v.F, 2)}</b>`
      },
      {
        sec: 'D 打分', title: '两个分一起报',
        why: ['J 看块头，F 看边。', 'DAVIS 把两者取平均记作 J&F。', '日常：作文内容分和书写分一起算｜工业现场：尺寸和表面两项都合格才放行'],
        q: '一个方法的总分怎么报？',
        body: '<b>J&amp;F</b> \\(=(J+F)/2\\)，对每个目标在所有帧上平均。看一个方法时两项分开看更清楚：J 高 F 低说明大体对、边糊。拖两项。',
        bodyS: '总分是两项的中间值。只看总分，看不出毛病出在块头还是出在边。',
        ex: { q: 'J = 0.8，F = 0.6。J&F？', s: ['\\((0.8+0.6)/2\\)'], a: '0.7' },
        one: 'J&F 是两项的平均。', next: '到这里都在图像平面上。机器人手伸出去，还要知道物体有多远、朝哪走。',
        scene: '2d', view: F,
        knobs: [{ k: 'j', label: 'J', min: 0, max: 1, step: .05, val: .85, fmt: v => fmt(v, 2) }, { k: 'f', label: 'F', min: 0, max: 1, step: .05, val: .55, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          s.m = (+s.j + +s.f) / 2;
          [[+s.j, 'blue', 'J', 3], [+s.f, 'purple', 'F', 8], [s.m, 'green', 'J&F', 13]].forEach(([v, c, n, x]) => { g.rect(x - 1.4, 2, 2.8, Math.max(.05, v * 8), { fill: c, fa: .6, c, r: 3 }); g.text(x, 2 + v * 8, fmt(v, 2), { bold: 1, dy: -12, fs: 16 }); g.text(x, 1.2, n, { bold: 1 }); });
        },
        info: s => s.m == null ? '' : `J&F = <b>${fmt(s.m, 3)}</b>`
      }
    ],
    quiz: [
      { q: '半监督视频物体分割，人提供什么？', o: ['每帧的目标框', '第一帧的掩码', '目标的类别名', '相机的内参数'], a: 1, e: '只在第一帧给掩码。' },
      { q: 'OSVOS 处理后续帧时的特点？', o: ['逐帧传递上一帧掩码', '每帧重新微调一次', '每帧单独做分割', '只处理偶数帧'], a: 2, e: '时间一致性来自它认准了目标的长相。' },
      { q: '光流给出的是什么？', o: ['每个像素的位移', '每个像素的类别', '每个像素的深度', '整幅图的亮度'], a: 0, e: '从一帧到下一帧每个像素挪到哪。' },
      { q: '记忆读取里权重由什么决定？', o: ['帧号的先后顺序', '掩码面积的大小', '每帧的置信分数', '键之间像到什么程度'], a: 3, e: '相似度过 softmax。' },
      { q: 'J 很高、F 很低，最可能的样子？', o: ['整个物体都没找到', '大体盖住但边很糊', '边很准但漏掉一半', '目标被认成了别人'], a: 1, e: '面积大部分对，边界线对不上。' },
      { q: '在线微调类方法的主要代价是？', o: ['每帧多存一张图', '要给每帧都标注', '开始前需要训练时间', '只能处理单色图像'], a: 2, e: '每段新视频先在第一帧上训若干步。' }
    ],
    drills: [
      { q: '预测掩码 500 像素，真值 400 像素，交 360。J？', en: 'The predicted mask has 500 pixels, the ground truth 400, and they share 360. What is J?', s: ['并 \\(500+400-360=540\\)', '\\(360/540\\)'], a: '约 0.667' },
      { q: '边界查准率 0.9，查全率 0.6，J = 0.82。求 F 和 J&F。', en: 'Boundary precision is 0.9, recall 0.6 and J = 0.82. Compute F and J&F.', s: ['\\(F=1.08/1.5=0.72\\)', '\\((0.82+0.72)/2\\)'], a: '0.72；0.77' },
      { q: '三条记忆相似度 0、0、ln 2，值 1、0、0。读出多少？', en: 'Three memory entries have similarities 0, 0 and ln 2 with values 1, 0 and 0. What value is read out?', s: ['指数后 1、1、2', '权重 0.25、0.25、0.5'], a: '0.25' },
      { q: '当前第 47 帧，记忆放第 1 帧、上一帧、每 10 帧一张。共几帧？', en: 'At frame 47 the memory holds frame 1, the previous frame and every 10th frame. How many frames is that?', s: ['1、10、20、30、40、46'], a: '6' }
    ],
    summary: [
      { t: 'VOS', d: '首帧掩码，逐帧输出', f: 'M_1\\to M_t' },
      { t: 'OSVOS', d: '父网络加首帧微调', f: '\\text{ImageNet}\\to\\text{parent}\\to\\text{fine-tune}' },
      { t: '记忆读取', d: '注意力查过去', f: '\\sum_jw_jv_j' },
      { t: '区域分', d: '掩码重合度', f: 'J=|M\\cap G|/|M\\cup G|' },
      { t: '边界分', d: '边界查准查全', f: 'F=2PR/(P+R)' }
    ],
    read: [
      { b: 'osvos', s: '按 parent network、one-shot 查', t: '三步训练' },
      { b: 'stm', s: '按 memory read 查', t: '键值记忆' }
    ]
  });
})();
