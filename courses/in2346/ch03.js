/* IN2346 第 3 章：神经网络与计算图。多类打分 → 模板不够 → 两层还是直线 → 激活 → 折叠空间 → 宽与深 → softmax → 计算图前向 → 参数个数 */
(function () {
  const { seg, fmt, clamp, range, rng, sigmoid, softmax } = LA, L = LIB_in2346, n2 = L.n;
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };
  const relu = v => Math.max(0, v);
  const NAMES = ['杯子', '盒子', '瓶子'], COL = ['blue', 'red', 'green'];
  /* 三类打分器：x = [宽, 高]（分米），每类一行权重和偏置 */
  const W3 = [[-.4, 1.0, .2], [1.2, -.6, -.3], [-1.5, 1.4, -.6]];
  const scores = x => W3.map(r => r[0] * x[0] + r[1] * x[1] + r[2]);

  /* 左右两种把手的杯子和空白图，8×8 */
  const MUG = side => range(8, y => range(8, x => { const body = x >= 2 && x <= 5 && y >= 2 && y <= 7; const hx = side ? 6 : 1; const handle = x === hx && (y === 3 || y === 5) || x === (side ? 7 : 0) && y >= 3 && y <= 5; return body || handle ? 1 : 0; }));
  const LEFT = MUG(0), RIGHT = MUG(1), AVG = LEFT.map((r, j) => r.map((v, i) => (v + RIGHT[j][i]) / 2));
  const dotImg = (A, B) => A.reduce((s, r, j) => s + r.reduce((t, v, i) => t + (v - .25) * (B[j][i] - .25), 0), 0);
  const pix01 = (g, M, x, y, c) => L.pix(g, M.map(r => r.map(v => Math.round(30 + 200 * v))), x, y, c, { frame: true });

  /* 两层网络：里外两类点（x1 在中间是杯子，两边是盒子） */
  const BAND = (() => { const r = rng(8); return range(60, i => { const inner = i % 2 === 0; const x = inner ? (r() - .5) * 1.6 : (r() < .5 ? -1 : 1) * (1.3 + r() * 1.3); return [x, (r() - .5) * 3, inner ? 1 : 0]; }); })();

  /* 螺旋数据与小网络训练（深度、宽度可调） */
  const SPIRAL = (() => { const r = rng(17), D = []; for (let c = 0; c < 2; c++) for (let i = 0; i < 50; i++) { const t = .35 + i / 50 * 2.6, a = t * 3 + c * Math.PI; D.push([t * Math.cos(a) + r.n(0, .06), t * Math.sin(a) + r.n(0, .06), c]); } return D; })();
  const mlp = (width, depth) => { const r = rng(3), sizes = [2, ...Array(depth).fill(width), 1]; return { sizes, n: 0, W: range(sizes.length - 1, k => range(sizes[k + 1], () => range(sizes[k], () => r.n(0, 1.2 / Math.sqrt(sizes[k]))))), b: range(sizes.length - 1, k => range(sizes[k + 1], () => r.n(0, .5))) }; };
  const run = (m, x) => { const A = [x]; for (let k = 0; k < m.W.length; k++) { const last = k === m.W.length - 1; A.push(m.W[k].map((w, i) => { let z = m.b[k][i]; for (let j = 0; j < w.length; j++) z += w[j] * A[k][j]; return last ? sigmoid(z) : Math.tanh(z); })); } return A; };
  const train = (m, steps, lr) => { for (let it = 0; it < steps; it++) { const gW = m.W.map(l => l.map(w => w.map(() => 0))), gb = m.b.map(l => l.map(() => 0)); SPIRAL.forEach(p => { const A = run(m, [p[0], p[1]]); let d = [A[A.length - 1][0] - p[2]]; for (let k = m.W.length - 1; k >= 0; k--) { d.forEach((di, i) => { gb[k][i] += di; for (let j = 0; j < A[k].length; j++) gW[k][i][j] += di * A[k][j]; }); if (k > 0) d = A[k].map((a, j) => m.W[k].reduce((s, w, i) => s + w[j] * d[i], 0) * (1 - a * a)); } }); const n = SPIRAL.length; m.W = m.W.map((l, k) => l.map((w, i) => w.map((v, j) => v - lr * gW[k][i][j] / n))); m.b = m.b.map((l, k) => l.map((v, i) => v - lr * gb[k][i] / n)); m.n++; } };
  const wrong = m => SPIRAL.filter(p => (run(m, [p[0], p[1]]).pop()[0] > .5 ? 1 : 0) !== p[2]).length;
  const params = sizes => sizes.slice(1).reduce((s, n, k) => s + sizes[k] * n + n, 0);

  const bandPlot = (g, x, w, title) => L.plot(g, { x, y: 1.4, w, h: 6.8, xr: [-3, 3], yr: [-2, 2], title, xt: [-2, 0, 2] });
  const bandDots = (g, P, pts) => pts.forEach(p => P.dot(p[0], p[1], { r: 5, c: p[2] ? 'blue' : 'red', ring: 'white', w: 1 }));

  RCI.chapter(3, {
    title: '神经网络与计算图', en: 'Neural Networks and Computation Graphs',
    intro: {
      need: '第 2 章的直线分数和 sigmoid。矩阵乘向量第一次用到时逐行写开。学完本章，机器人能把一张小图一路算到"杯子、盒子、瓶子各多大把握"。',
      goals: ['说清线性打分做不到什么', '手算一个两层网络的前向结果', '用 softmax 把三个分数变成概率', '沿计算图一步步前向', '数出一个全连接网络有多少个参数']
    },
    steps: [
      {
        sec: 'A 打分', title: '三类东西，打三个分',
        why: ['机器人面前不只有杯子，还有盒子和瓶子。', '每一类给一套权重，分数最高的那类就是答案。', '日常：歌唱比赛里每位选手各得一个分｜工业现场：分拣线把零件分到好几个料箱'],
        q: '多于两类时，直线分数怎么用？',
        body: '每一类 \\(c\\) 有自己的权重和偏置，分数\\[s_c=\\mathbf w_c^{\\top}\\mathbf x+b_c\\]写成矩阵就是 \\(\\mathbf s=\\mathbf W\\mathbf x+\\mathbf b\\)：\\(\\mathbf W\\) 每一行是一类的权重，乘 \\(\\mathbf x\\) 就是逐行做加权和。取分数最高的类（记作 \\(\\arg\\max_c s_c\\)）。<br>拖动宽和高，看三个分数条。这里 \\(\\mathbf x\\) 是（宽, 高），单位分米。',
        bodyS: '三个裁判各有各的偏好：一个喜欢高的，一个喜欢宽的，一个喜欢又高又瘦的。每个裁判给新东西打分，谁分高就归谁。<br>拖宽和高，看三根柱子轮流领先。',
        one: '多类线性分类：每类一套权重，取最高分。', next: '把权重画成图片，一个类只有一个"模板"够吗？',
        ex: { q: '\\(\\mathbf x=(1,2)\\)，杯子行 \\(\\mathbf w=(-0.4,1.0),b=0.2\\)。杯子分数是多少？', s: ['\\(s=-0.4\\times1+1.0\\times2+0.2\\)', '\\(=-0.4+2+0.2\\)'], a: '1.8' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'bw', label: '宽（分米）', min: .4, max: 2.4, step: .1, val: 1 }, { k: 'bh', label: '高（分米）', min: .4, max: 2.4, step: .1, val: 1.8 }],
        draw(g, s) {
          const sc = scores([s.bw, s.bh]), best = sc.indexOf(Math.max(...sc));
          g.rect(2.2 - s.bw * .9, 1.5, s.bw * 1.8, s.bh * 2.6, { fill: 'gold', fa: .3, c: 'gold', w: 2.5, r: 5 }); g.text(2.2, .8, '新东西', { bold: 1, bg: false });
          NAMES.forEach((n, i) => { const y = 8 - i * 2.6, h = sc[i] * 1.8, x0 = 9; g.text(5.6, y, n, { bold: 1, c: COL[i], bg: false }); g.line(x0, y - .9, x0, y + .9, { c: 'mut' }); g.rect(h >= 0 ? x0 : x0 + h, y - .45, Math.abs(h), .9, { fill: COL[i], fa: i === best ? .9 : .35, c: COL[i], r: 3 }); g.text(x0 + (h >= 0 ? h : 0), y, n2(sc[i], 2), { align: 'left', dx: 8, bold: 1, bg: false }); });
        },
        info: s => { const sc = scores([s.bw, s.bh]); return `最高分是 <b>${NAMES[sc.indexOf(Math.max(...sc))]}</b>（${n2(Math.max(...sc))}）`; }
      },
      {
        sec: 'A 打分', title: '一套权重认两种姿态',
        g: { q: '让一套权重同时认出把手朝左和把手朝右的杯子。训练后这套权重画出来最像什么？', o: ['把手朝左那张清楚的模板', '两张叠在一起的模糊图案', '一张全黑的、什么也没有的图'], a: 1, why: '一套权重只能有一张模板。想同时给两种姿态打高分，它只能取两者的折中，两边的把手都是半亮的。' },
        why: ['上一步每类一行权重，乘像素再相加。', '看看一张权重图能不能兼顾同一个东西的不同姿态。', '日常：同一个杯子从两边看，把手位置不同｜工业现场：零件在传送带上朝向不一'],
        q: '线性打分学到的"模板"长什么样？',
        body: '输入是像素时，一类的权重 \\(\\mathbf w_c\\) 和图片一样大，可以画成图。分数 \\(\\mathbf w_c^{\\top}\\mathbf x\\) 就是"图片和模板有多像"。<br>这里用两类姿态的平均当模板：两个把手都是半亮的。一个杯子换姿态、换角度，一张模板很难全部照顾到。',
        bodyS: '一个模板像一张镂空的纸板：对准了漏光多，分就高。把手可能在左也可能在右，一张纸板只能两边各开半个孔，两种杯子都认得不太确定。',
        one: '线性分类器每个类别只有一张模板。', next: '那就叠两层线性变换，让模板更多，行不行？',
        note: '这里用平均图作为模板的直观代表；真正训练出的权重会带正负值，道理相同。',
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          pix01(g, LEFT, .3, 8.4, .5); g.text(2.3, 8.4, '把手朝左', { dy: -10, bold: 1 }); pix01(g, RIGHT, 5.1, 8.4, .5); g.text(7.1, 8.4, '把手朝右', { dy: -10, bold: 1 });
          if (s.locked) { g.text(12, 6.4, '？', { fs: 42, bold: 1 }); g.text(12, 8.4, '学到的模板', { dy: -10, bold: 1 }); return; }
          pix01(g, AVG, 10, 8.4, .5); g.text(12, 8.4, '学到的模板', { dy: -10, bold: 1, c: 'gold' });
          [[2.3, LEFT], [7.1, RIGHT]].forEach(([x, M]) => g.text(x, 3.4, `和模板的相似分：${n2(dotImg(AVG, M), 1)}`, { fs: 13, bg: false }));
          g.text(7.3, 2, `模板自己配自己（清楚的一张）：${n2(dotImg(LEFT, LEFT), 1)}`, { fs: 13, c: 'mut', bg: false });
        }
      },
      {
        sec: 'B 加层', title: '叠两层直线变换',
        g: { q: '先做 h = W₁x，再做 s = W₂h。把两层叠起来，能画出比一层更复杂的分界吗？', o: ['能，层数多一层就更复杂', '不能，合起来还是一层线性', '看 W₁ 和 W₂ 数值的大小'], a: 1, why: 'W₂(W₁x) = (W₂W₁)x，两个矩阵可以先乘成一个。结果仍是一次加权和，分界仍是直的。' },
        why: ['上一步：一层模板不够。', '最自然的想法是多加几层，但要先检查这样做有没有用。', '日常：复印时先放大再放大｜工业现场：信号常要经过好几级处理'],
        q: '两层直线变换，比一层强吗？',
        body: '\\[\\mathbf s=\\mathbf W_2(\\mathbf W_1\\mathbf x+\\mathbf b_1)+\\mathbf b_2=(\\mathbf W_2\\mathbf W_1)\\mathbf x+(\\mathbf W_2\\mathbf b_1+\\mathbf b_2)\\]右边又是"一个矩阵乘 \\(\\mathbf x\\) 加一个向量"，仍是线性的。<br>拖动第二层的数，看合并后的单层权重和分界线：永远是一条直线。',
        bodyS: '把一张纸平移、旋转、拉伸两次，纸面上的直线还是直线。变两次和变一次没有本质区别。要让线弯，必须中间有一步"折一下"。',
        one: '线性层叠线性层，仍然是线性层。', next: '中间加一个什么操作，才能让分界弯起来？',
        ex: { q: '\\(\\mathbf W_1=\\begin{bmatrix}1&0\\\\0&2\\end{bmatrix}\\)，\\(\\mathbf W_2=(1,1)\\)，不带偏置。合并后的一行权重是多少？', s: ['\\(\\mathbf W_2\\mathbf W_1=(1,1)\\begin{bmatrix}1&0\\\\0&2\\end{bmatrix}\\)', '第一列 \\(1\\times1+1\\times0=1\\)，第二列 \\(1\\times0+1\\times2=2\\)'], a: '\\((1,\\ 2)\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'a', label: 'W₂ 第 1 个数', min: -2, max: 2, step: .1, val: 1 }, { k: 'b', label: 'W₂ 第 2 个数', min: -2, max: 2, step: .1, val: -.6 }],
        draw(g, s) {
          const W1 = [[1, .5], [-.4, 1.2]], m = [s.a * W1[0][0] + s.b * W1[1][0], s.a * W1[0][1] + s.b * W1[1][1]];
          const P = L.plot(g, { x: 6.8, y: 1, w: 7.2, h: 7.8, xr: [-3, 3], yr: [-3, 3], title: '合并后的分界', xt: [-2, 0, 2], yt: [-2, 0, 2] });
          if (!s.locked) { P.region((u, v) => m[0] * u + m[1] * v > 0 ? 1 : 0, { n: 36, m: 36 }); if (Math.abs(m[1]) > 1e-3) P.fn(u => -m[0] * u / m[1], { c: 'gold', w: 3 }); else P.line(0, -3, 0, 3, { c: 'gold', w: 3 }); }
          else P.text(0, 0, '？', { fs: 40, bold: 1 });
          g.tex(2.9, 8, 'W_1=\\begin{bmatrix}1&0.5\\\\-0.4&1.2\\end{bmatrix}', { fs: 15 }); g.tex(2.9, 5.4, `W_2=(${n2(s.a, 1).replace('−', '-')},\\ ${n2(s.b, 1).replace('−', '-')})`, { fs: 15 });
          if (!s.locked) g.tex(2.9, 2.8, `W_2W_1=(${m[0].toFixed(2)},\\ ${m[1].toFixed(2)})`, { fs: 15, c: 'gold' });
        },
        info: s => s.locked ? '' : '两层合并成一层：分界线是直的。'
      },
      {
        sec: 'B 加层', title: '激活函数：中间折一下',
        why: ['线性叠线性没有用。', '在层与层之间放一个弯的函数，合并就做不成了。', '日常：开关过了某个值才起作用｜工业现场：很多执行器有死区和饱和，本身就不是线性的'],
        q: '什么操作能打破"合并成一层"？',
        body: '在每层加权和之后，对每个数单独套一个非线性函数，叫<b>激活函数</b>（activation function）。最常用的是 <b>ReLU</b>：\\[\\mathrm{ReLU}(z)=\\max(0,z)\\]负数归零，正数原样通过。也有两种 S 形函数：sigmoid 输出 0 到 1，tanh 输出 −1 到 1。拖输入看三种输出。<br>两层网络写成 \\(\\mathbf s=\\mathbf W_2\\,\\mathrm{ReLU}(\\mathbf W_1\\mathbf x+\\mathbf b_1)+\\mathbf b_2\\)。',
        bodyS: 'ReLU 像一扇单向门：正的放行，负的挡在门外记成 0。就这么一挡，直直的分界就能在门口拐弯。<br>拖滑块看三种门的脾气。',
        one: '激活函数让多层网络不能被合并，才有了曲线边界。', next: '这一挡，空间里发生了什么？',
        note: '不同激活的优劣，第 7 章比较。',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'z', label: '输入 z', min: -4, max: 4, step: .1, val: -1.5 }],
        draw(g, s) {
          const fs = [['ReLU', relu, [-1, 4], 'blue'], ['sigmoid', sigmoid, [-.2, 1.2], 'purple'], ['tanh', Math.tanh, [-1.3, 1.3], 'green']];
          fs.forEach(([n, f, yr, c], k) => { const P = L.plot(g, { x: .9 + k * 4.8, y: 2.6, w: 3.8, h: 5.4, xr: [-4, 4], yr, title: n, xt: [-4, 0, 4] }); P.line(-4, 0, 4, 0, { c: 'line', dash: true }); P.fn(f, { c, w: 3.5 }); P.dot(s.z, f(s.z), { r: 7, c: 'gold', ring: 'white', w: 2 }); g.text(.9 + k * 4.8 + 1.9, 1.1, `= ${n2(f(s.z))}`, { bold: 1, fs: 17 }); });
        },
        info: s => `z = ${n2(s.z, 1)}：ReLU → <b>${n2(relu(s.z))}</b>，sigmoid → <b>${n2(sigmoid(s.z))}</b>，tanh → <b>${n2(Math.tanh(s.z))}</b>`
      },
      {
        sec: 'B 加层', title: '隐藏层做了什么',
        g: { q: '蓝点在中间一条带子里，红点在左右两边。用两个 ReLU 单元先加工输入，之后用一条直线能分开吗？', o: ['不能，数据本身就分不开', '能，加工后坐标变得可分', '能，前提是单元数超过一百'], a: 1, why: '两个单元分别量"超出右边多少"和"超出左边多少"。蓝点两个值都是 0，红点至少一个大于 0，一条直线就能分开。' },
        why: ['上一步有了激活函数。', '看隐藏层做了什么，比看最后的分数更能明白网络怎么工作。', '日常：换个角度看同一堆东西｜工业现场：把原始信号先加工再判断'],
        q: '隐藏层的两个新数，把数据摆到了哪里？',
        body: '两个隐藏单元\\[h_1=\\mathrm{ReLU}(x_1-c),\\quad h_2=\\mathrm{ReLU}(-x_1-c)\\]左图是原始输入，右图用 \\((h_1,h_2)\\) 当坐标。中间的蓝点 \\(h_1=h_2=0\\)，挤到原点；两边的红点沿两根轴张开。在新坐标里一条直线就分开了。<br>调 \\(c\\)（"带子"的半宽），看黄线和右图。',
        bodyS: '两个量尺各管一头：一个只量"往右超出多少"，一个只量"往左超出多少"。没超出的都记 0。原本夹在中间的东西全缩成一点，一刀就切开了。',
        one: '隐藏层换了一套坐标，让原本分不开的数据可分。', next: '单元多一些、层多一些，有什么不同？',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'c', label: '阈值 c', min: .3, max: 2, step: .05, val: 1 }],
        draw(g, s, t) {
          const A = bandPlot(g, .4, 6.4, '原始 (x₁, x₂)');
          bandDots(g, A, BAND); A.line(s.c, -2, s.c, 2, { c: 'gold', w: 2, dash: true }); A.line(-s.c, -2, -s.c, 2, { c: 'gold', w: 2, dash: true });
          const B = L.plot(g, { x: 8.2, y: 1.4, w: 5.8, h: 6.8, xr: [-.2, 2.4], yr: [-.2, 2.4], title: '隐藏层 (h₁, h₂)', xt: [0, 1, 2], yt: [1, 2] });
          if (s.locked) { B.text(1.1, 1.1, '？', { fs: 40, bold: 1 }); return; }
          const k = seg(t, .3, 2.2);
          BAND.forEach(p => { const h1 = relu(p[0] - s.c), h2 = relu(-p[0] - s.c); B.dot(h1 * k, h2 * k, { r: 5, c: p[2] ? 'blue' : 'red', ring: 'white', w: 1 }); });
          B.line(-.2, .25, .25, -.2, { c: 'gold', w: 3 });
        },
        info(s) { if (s.locked) return ''; const e = BAND.filter(p => ((relu(p[0] - s.c) + relu(-p[0] - s.c) > .05) ? 0 : 1) !== p[2]).length; return `按 h₁ + h₂ ≤ 0.05 判为杯子，60 个点错 <b>${e}</b> 个。`; }
      },
      {
        sec: 'B 加层', title: '加宽还是加深',
        why: ['中间层能把数据变得可分。', '宽和深是两个能调的旋钮，影响网络能画出多复杂的边界。', '日常：拼一幅画，积木块数和层次都重要｜工业现场：芯片算力有限时要在层数和宽度间权衡'],
        q: '单元和层数，怎样影响能学到的形状？',
        body: '<b>宽度</b>是一层里的单元数，<b>深度</b>是隐藏层层数。更宽、更深的网络参数更多，能画更复杂的边界，也更难训练、更易记住噪声。这里现场训练一个 \\(\\tanh\\) 网络分两条螺旋。换宽度和层数，看错判数和边界。<br><code>net = nn.Sequential(<br>　nn.Linear(2, 8), nn.Tanh(),<br>　nn.Linear(8, 8), nn.Tanh(),<br>　nn.Linear(8, 1))</code>',
        bodyS: '两条缠在一起的藤。单元太少，像只给两根直尺；层多一点，弯的地方可以一段段接起来。<br>改一改，看蓝区怎么绕着螺旋长。',
        one: '宽度和深度决定网络能表达多复杂的形状。', next: '输出有三类时，怎样把分数变成概率？',
        note: '代码写法对照过 PyTorch 官方文档（nn.Sequential、nn.Linear、nn.Tanh），本课没有运行这段代码。画面里的训练用的是本页自己写的梯度下降。',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'wd', label: '宽度', opts: [[2, '每层 2'], [8, '每层 8']], val: 2 }, { type: 'chips', k: 'dp', label: '深度', opts: [[1, '1 层'], [3, '3 层']], val: 1 }],
        draw(g, s) {
          const key = s.wd + '-' + s.dp; if (s.key !== key) { s.key = key; s.m = mlp(s.wd, s.dp); }
          if (s.m.n < 600) train(s.m, 5, .6);
          const P = L.plot(g, { x: 3.2, y: .8, w: 8.4, h: 8.4, xr: [-3.4, 3.4], yr: [-3.4, 3.4], xt: [-2, 0, 2], yt: [-2, 0, 2] });
          P.region((u, v) => run(s.m, [u, v]).pop()[0], { n: 40, m: 40 });
          SPIRAL.forEach(p => P.dot(p[0], p[1], { r: 4, c: p[2] ? 'blue' : 'red', ring: 'white', w: .8 }));
          g.text(13, 9, `步数 ${s.m.n}`, { fs: 13, bold: 1 }); g.text(13, 7.8, `错 ${wrong(s.m)}/100`, { fs: 13, bold: 1 });
        },
        info: s => s.m ? `参数 <b>${params(s.m.sizes)}</b> 个，训练 ${s.m.n} 步，错判 <b>${wrong(s.m)}</b> / 100` : ''
      },
      {
        sec: 'C 概率', title: '把三个分数变成概率',
        g: { q: 'softmax 把分数变成概率。如果三个分数同时都加上 10，三个概率会怎样？', o: ['每个概率都变大一些', '概率完全不变', '分数最高那类接近 1'], a: 1, why: '加同一个数，指数里每项乘同一个 e¹⁰，分子分母同时放大后约掉了。只有分数之间的差起作用。' },
        why: ['机器人要知道把握有多大，才能决定抓不抓。', 'softmax 给出一组和为 1 的正数，可以当概率读。', '日常：民调把各方得票换成百分比｜工业现场：分类器给出各类缺陷的置信度'],
        q: '一组任意分数，怎样变成和为 1 的概率？',
        body: '<b>softmax</b>：\\[p_c=\\frac{e^{s_c}}{\\sum_k e^{s_k}}\\]先取指数让每个数变正，再除以总和使它们加起来等于 1。分数越高，概率越大；两类时它就是上一章的 sigmoid。<br>拖三个分数，或一起平移，看柱子。',
        bodyS: '每个分数先"放大成指数"，再按比例切蛋糕。领先一点点，指数放大后领先很多；大家一起加同样的分，比例不变。',
        one: 'softmax：指数后归一化，只看分数之差。', next: '训练时三类概率的损失怎么算？',
        ex: { q: '分数 \\((0,\\ \\ln 2,\\ \\ln 5)\\)，softmax 概率是多少？', s: ['\\(e^0=1,\\ e^{\\ln2}=2,\\ e^{\\ln5}=5\\)', '总和 8'], a: '\\((1/8,\\ 1/4,\\ 5/8)\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 's0', label: '杯子分数', min: -3, max: 3, step: .1, val: 2 }, { k: 's1', label: '盒子分数', min: -3, max: 3, step: .1, val: .5 }, { k: 's2', label: '瓶子分数', min: -3, max: 3, step: .1, val: -.5 }, { k: 'add', label: '三个一起加', min: -10, max: 10, step: .5, val: 0 }],
        draw(g, s) {
          const sc = [s.s0, s.s1, s.s2].map(v => v + s.add), p = softmax(sc);
          NAMES.forEach((n, i) => { const x = 2 + i * 4.2; g.text(x + 1, 8.9, `${n}分数 ${n2(sc[i], 1)}`, { fs: 14, bold: 1, c: COL[i] }); g.line(x, 1.6, x + 2, 1.6, { c: 'mut' }); if (s.locked) { g.text(x + 1, 4, '？', { fs: 34, bold: 1 }); return; } g.rect(x + .3, 1.6, 1.4, p[i] * 6, { fill: COL[i], c: null, r: 3 }); g.text(x + 1, 1.6 + p[i] * 6, n2(p[i], 3), { bold: 1, dy: -11 }); });
          g.text(7.4, .5, '三根柱子之和 = 1', { fs: 13, c: 'mut', bg: false });
        },
        info: s => s.locked ? '' : (() => { const p = softmax([s.s0, s.s1, s.s2].map(v => v + s.add)); return `概率 (${p.map(v => n2(v, 3)).join(', ')})，和为 ${n2(p.reduce((a, b) => a + b, 0), 3)}`; })()
      },
      {
        sec: 'C 概率', title: '多类交叉熵',
        why: ['训练需要一个损失。', '和两类时一样，看正确类别分到了多大概率。', '日常：猜中程度按猜对那项的把握算｜工业现场：训练多类检测模型最常用的损失'],
        q: '三类分类的损失是什么？',
        body: '正确类别记作 \\(y\\)，损失是\\[E=-\\ln p_y\\]只看正确类分到的概率，叫<b>交叉熵损失</b>（cross-entropy loss）。其它类的概率虽不出现，却因为 softmax 的分母影响 \\(p_y\\)。<br>拖正确类的分数，看概率和损失。<br><code>loss = nn.CrossEntropyLoss()<br>loss(scores, label)   # scores 是原始分数</code>',
        bodyS: '考官只问一句：你给正确答案留了多大把握？留得多扣得少，留得少扣得多。其它选项分去的把握，都从它那里抢。',
        one: '多类交叉熵 = 对正确类的概率取负对数。', next: '这一串加权、指数、取对数，能画成一张图吗？',
        note: '代码写法对照过 PyTorch 官方文档；nn.CrossEntropyLoss 直接接收分数，内部做 softmax。本课没有运行这段代码。',
        ex: { q: '正确类概率 0.25，交叉熵损失是多少？（\\(\\ln 4\\approx1.386\\)）', s: ['\\(E=-\\ln0.25=\\ln4\\)'], a: '约 1.386' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'sy', label: '正确类（杯子）分数', min: -3, max: 5, step: .1, val: 1 }],
        draw(g, s) {
          const sc = [s.sy, .5, -.5], p = softmax(sc);
          NAMES.forEach((n, i) => { const y = 8.4 - i * 1.6; g.text(1, y, n, { bold: 1, c: COL[i], bg: false }); g.rect(2, y - .45, p[i] * 5, .9, { fill: COL[i], c: null, r: 3 }); g.text(2 + p[i] * 5, y, n2(p[i], 3), { align: 'left', dx: 6, bg: false, bold: 1 }); });
          const P = L.plot(g, { x: 9, y: 1.4, w: 5, h: 7, xr: [0, 1], yr: [0, 4], xl: '正确类概率', title: '损失', xt: [0, .5, 1], yt: [1, 2, 3, 4] }); P.fn(q => q <= .018 ? NaN : -Math.log(q), { c: 'blue', w: 3 }, 200); P.dot(p[0], Math.min(4, -Math.log(p[0])), { r: 8, c: 'gold', ring: 'white', w: 2 });
          g.text(4.5, 2, `E = ${n2(-Math.log(p[0]), 3)}`, { bold: 1, fs: 20, c: 'gold' });
        },
        info: s => { const p = softmax([s.sy, .5, -.5]); return `杯子概率 ${n2(p[0], 3)}，损失 <b>${n2(-Math.log(p[0]), 3)}</b>`; }
      },
      {
        sec: 'D 前向', title: '画成一张计算图',
        why: ['式子嵌套多了，手算容易丢步。', '把每个运算画成一个节点，数沿箭头流过，下一章的梯度也沿它往回走。', '日常：做菜按步骤传半成品｜工业现场：框图描述信号的流向'],
        q: '怎样把"加权、激活、算损失"排清楚？',
        body: '<b>计算图</b>（computation graph）：节点是变量或运算，箭头指出谁用谁。从输入按箭头顺序算到损失，叫<b>前向传播</b>（forward pass）。这里一个神经元：\\[z=wx+b,\\quad a=\\mathrm{ReLU}(z),\\quad E=(a-y)^2\\]点"下一步"让数往前流一格。蓝色数字是这一步算出的值。',
        bodyS: '像流水线：原料 x 先乘 w，加 b，过闸门 ReLU，最后和标准 y 比一比。每个工位只做一件事，写下半成品的数。',
        one: '计算图按依赖顺序排好运算，前向就是依次算。', next: '两层网络的矩阵前向怎么手算？',
        ex: { q: '\\(x=2,\\ w=3,\\ b=-4,\\ y=1\\)。求 \\(E\\)。', s: ['\\(z=3\\times2-4=2\\)', '\\(a=\\mathrm{ReLU}(2)=2\\)', '\\(E=(2-1)^2=1\\)'], a: '\\(E=1\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '下一步', on(s) { s.k = Math.min(5, s.k + 1); } }, { type: 'button', label: '从头来', on(s) { s.k = 0; } }, { k: 'x', label: '输入 x', min: -2, max: 4, step: .5, val: 2 }],
        init(s) { s.k = 0; },
        draw(g, s) {
          const w = 3, b = -4, y = 1, wx = w * s.x, z = wx + b, a = relu(z), e = a - y, E = e * e, show = i => s.k >= i;
          const N = [[.9, 7.6, 'x', n2(s.x, 1), 0], [.9, 4.4, 'w', String(w), 0], [3.8, 6, '×', show(1) ? n2(wx, 1) : '?', 1], [3.8, 2.4, 'b', String(b), 0], [6.6, 4.8, '+', show(2) ? n2(z, 1) : '?', 2], [9, 4.8, 'ReLU', show(3) ? n2(a, 1) : '?', 3], [11.4, 4.8, '−y', show(4) ? n2(e, 1) : '?', 4], [13.6, 4.8, '平方', show(5) ? n2(E, 2) : '?', 5]];
          [[0, 2], [1, 2], [2, 4], [3, 4], [4, 5], [5, 6], [6, 7]].forEach(([i, j]) => g.arrow(N[i][0] + .55, N[i][1], N[j][0] - .7, N[j][1], { c: s.k >= N[j][4] ? 'gold' : 'line', w: 2 }));
          N.forEach(([x, yy, lab, val, k]) => L.gnode(g, x, yy, lab, { w: 1.3, h: 1.1, val, c: k && s.k >= k ? 'gold' : 'line' }));
          g.text(11.4, 3.3, `y = ${y}`, { fs: 13, c: 'mut', bg: false });
        },
        info: s => ['按"下一步"开始', '先算乘法 wx', '再加偏置得 z', '过 ReLU 得 a', '减去目标值 y', '平方得损失 E'][s.k]
      },
      {
        sec: 'D 前向', title: '两层网络手算一遍',
        why: ['计算图上节点可以是整个向量和矩阵。', '考试常让你代入小矩阵算一遍输出。', '日常：按配方把几种料分别称好再合并｜工业现场：部署后每次推理就是这样一次前向'],
        q: '两层网络从输入到输出，具体怎么算？',
        body: '\\[\\mathbf h=\\mathrm{ReLU}(\\mathbf W_1\\mathbf x+\\mathbf b_1),\\quad \\mathbf s=\\mathbf W_2\\mathbf h+\\mathbf b_2\\]每个隐藏单元是 \\(\\mathbf W_1\\) 的一行和 \\(\\mathbf x\\) 逐项相乘相加，加偏置，再过 ReLU。\\(\\mathbf b_1=(0,-1)\\)，\\(\\mathbf b_2=0\\)。拖 \\(x_1,x_2\\)，看每个数跟着变。',
        bodyS: '两道工序：第一道两个小组各按自己的配方混合输入，负的扔掉；第二道再按配方把两个结果合成三种分数。<br>拖输入，看数字一层层往后传。',
        one: '前向：逐层做矩阵乘、加偏置、过激活。', next: '这样一个网络里一共有多少个要学的数？',
        ex: { q: '\\(\\mathbf W_1=\\begin{bmatrix}1&1\\\\1&-1\\end{bmatrix},\\ \\mathbf b_1=(0,-1),\\ \\mathbf x=(2,1),\\ \\mathbf W_2=\\begin{bmatrix}1&0\\\\0&1\\\\1&1\\end{bmatrix}\\)。求 \\(\\mathbf h\\) 和 \\(\\mathbf s\\)。', s: ['第一行：\\(2+1+0=3\\)，ReLU 得 3', '第二行：\\(2-1-1=0\\)，ReLU 得 0', '\\(\\mathbf s=(3,\\ 0,\\ 3)\\)'], a: '\\(\\mathbf h=(3,0)\\)，\\(\\mathbf s=(3,0,3)\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'x1', label: 'x₁', min: -2, max: 3, step: 1, val: 2 }, { k: 'x2', label: 'x₂', min: -2, max: 3, step: 1, val: 1 }],
        draw(g, s) {
          const h = [relu(s.x1 + s.x2), relu(s.x1 - s.x2 - 1)], o = [h[0], h[1], h[0] + h[1]];
          const X = [[1.2, 6.6], [1.2, 3.4]], H = [[6.4, 6.6], [6.4, 3.4]], S = [[11.8, 7.8], [11.8, 5], [11.8, 2.2]];
          X.forEach(p => H.forEach(q => g.line(p[0], p[1], q[0], q[1], { c: 'line', w: 1.5 }))); H.forEach(p => S.forEach(q => g.line(p[0], p[1], q[0], q[1], { c: 'line', w: 1.5 })));
          X.forEach((p, i) => L.gnode(g, p[0], p[1], 'x' + '₁₂'[i], { val: [s.x1, s.x2][i] })); H.forEach((p, i) => L.gnode(g, p[0], p[1], 'h' + '₁₂'[i], { val: h[i] })); S.forEach((p, i) => L.gnode(g, p[0], p[1], NAMES[i], { val: o[i] }));
          g.text(3.8, 9.6, 'W₁, b₁ + ReLU', { fs: 13, c: 'mut' }); g.text(9.1, 9.6, 'W₂', { fs: 13, c: 'mut' });
        },
        info: s => { const h = [relu(s.x1 + s.x2), relu(s.x1 - s.x2 - 1)]; return `h₁ = ReLU(${s.x1}+${s.x2}) = ${h[0]}，h₂ = ReLU(${s.x1}−${s.x2}−1) = ${h[1]}`; }
      },
      {
        sec: 'D 前向', title: '数一数要学多少个数',
        g: { q: '一张 32×32 的彩色图（3072 个数）进一个全连接层，输出 100 个单元。这一层大约有多少个参数？', o: ['约 3 千，和输入个数差不多', '约 31 万，每个输出连全部输入', '约 100 个，一个输出一个'], a: 1, why: '每个输出单元对 3072 个输入各有一个权重，再加 1 个偏置，100 个单元约 30.7 万个。' },
        why: ['参数越多，需要的数据和算力越多。', '考试常考：给层的大小，数出参数个数。', '日常：通讯录人数翻倍，两两之间的关系多得快｜工业现场：模型要装进机器人的小芯片，参数数量是硬约束'],
        q: '一个全连接层有多少个参数？',
        body: '从 \\(n_{\\text{in}}\\) 个输入到 \\(n_{\\text{out}}\\) 个输出的<b>全连接层</b>（fully connected layer）有\\[n_{\\text{in}}\\times n_{\\text{out}}\\ \\text{个权重}+n_{\\text{out}}\\ \\text{个偏置}\\]整个网络把各层加起来。拖输入和隐藏层大小，看总数。<br>图片一大，全连接层的参数多得惊人，第 9 章的卷积就是为此而来。',
        bodyS: '每个输出单元要和每个输入单独拉一根线，还有自己的一个底数。线的根数就是两边个数相乘。图越大，线多得绕不开。',
        one: '全连接层参数 = 输入×输出 + 输出。', next: '下一章：怎样知道每个参数该往哪边改。',
        ex: { q: '网络 \\(4\\to5\\to3\\)（全连接，带偏置）有多少参数？', s: ['第一层：\\(4\\times5+5=25\\)', '第二层：\\(5\\times3+3=18\\)'], a: '43' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'in', label: '输入个数', opts: [[64, '8×8 灰度'], [3072, '32×32 彩色'], [150528, '224×224 彩色']], val: 3072 }, { k: 'h', label: '隐藏单元', min: 10, max: 1000, step: 10, val: 100 }],
        draw(g, s) {
          L.netdraw(g, [s.in, s.h, 10], 1.5, 8.6, 5.6, .9, { max: 6 });
          if (s.locked) { g.text(12, 5.6, '？', { fs: 42, bold: 1 }); return; }
          const a = s.in * s.h + s.h, b = s.h * 10 + 10;
          g.text(12.2, 7.4, `第 1 层\n${a.toLocaleString('en-US')}`, { bold: 1, fs: 15, c: 'gold' }); g.text(12.2, 4.8, `第 2 层\n${b.toLocaleString('en-US')}`, { bold: 1, fs: 15 }); g.text(12.2, 2, `合计\n${(a + b).toLocaleString('en-US')}`, { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : `第一层 ${s.in}×${s.h}+${s.h} = <b>${(s.in * s.h + s.h).toLocaleString('en-US')}</b>`
      }
    ],
    quiz: [
      { q: '两层网络去掉激活函数后，它的表达能力相当于？', o: ['一个更深的网络', '一个单层线性模型', '一个最近邻分类器', '一个任意的函数'], a: 1, e: '两个线性变换可以合并成一个矩阵，结果仍是线性的。' },
      { q: 'ReLU 对 −3 和 2 的输出分别是？', o: ['−3 和 2', '3 和 2', '0 和 2', '0 和 1'], a: 2, e: 'ReLU(z) = max(0, z)：负数归零，正数原样。' },
      { q: 'softmax 的输入分数全部乘以 2，最大类的概率一般怎样？', o: ['保持不变', '变得更大', '变得更小', '固定为 0.5'], a: 1, e: '分数之差被放大，指数后领先的类占比更高。同时加常数不变，同时乘常数会改变。' },
      { q: '网络 \\(10\\to20\\to2\\)，全连接带偏置，参数个数？', o: ['240', '262', '222', '40'], a: 1, e: '第一层 \\(10\\times20+20=220\\)，第二层 \\(20\\times2+2=42\\)，合计 262。' },
      { q: '多类交叉熵损失用到的是？', o: ['最高分那类的分数', '正确类别分到的概率', '所有类别概率之和', '分数之间的平均值'], a: 1, e: '损失为 \\(-\\ln p_y\\)，\\(y\\) 是真实类别。' },
      { q: '隐藏层的主要作用是？', o: ['把输入变成更便于分开的新坐标', '把数据个数减少到只剩两个', '让每个权重都取正数', '直接给出最后的类别标签'], a: 0, e: '隐藏层学出新的特征坐标，最后一层在新坐标上做线性分类。' }
    ],
    drills: [
      { q: '网络：\\(h=\\mathrm{ReLU}(W_1x+b_1)\\)，\\(s=W_2h\\)。\\(W_1=\\begin{bmatrix}2&-1\\\\-1&1\\end{bmatrix}\\)，\\(b_1=(0,0)\\)，\\(W_2=(1,3)\\)，\\(x=(1,3)\\)。求 \\(s\\)。', en: 'Compute the output of the two-layer network h = ReLU(W1 x + b1), s = W2 h for the given W1, b1 = 0, W2 = (1,3) and x = (1,3).', s: ['\\(z_1=2-3=-1\\)，\\(h_1=0\\)', '\\(z_2=-1+3=2\\)，\\(h_2=2\\)', '\\(s=1\\times0+3\\times2=6\\)'], a: '6' },
      { q: '分数 \\((\\ln 3,\\ 0,\\ 0)\\)，正确类是第一类。求概率和交叉熵（\\(\\ln(5/3)\\approx0.511\\)）。', en: 'Scores are (ln 3, 0, 0) and the true class is the first one. Give the softmax probabilities and the cross-entropy loss.', s: ['指数：3, 1, 1，和 5', '概率 \\((0.6, 0.2, 0.2)\\)', '损失 \\(-\\ln0.6=\\ln(5/3)\\)'], a: '\\((0.6,0.2,0.2)\\)，损失约 0.511' },
      { q: '一个全连接网络：输入 8×8 灰度图，一层 50 个隐藏单元，输出 4 类。参数总数？', en: 'A fully connected network takes an 8x8 grayscale image, has one hidden layer with 50 units and 4 output classes. How many parameters does it have?', s: ['输入 64', '第一层 \\(64\\times50+50=3250\\)', '第二层 \\(50\\times4+4=204\\)'], a: '3454' }
    ],
    summary: [
      { t: '多类打分', d: '每类一行权重', f: '\\mathbf s=\\mathbf W\\mathbf x+\\mathbf b' },
      { t: '激活', d: '打破线性合并', f: '\\mathrm{ReLU}(z)=\\max(0,z)' },
      { t: '隐藏层', d: '换一套坐标再分类', f: '\\mathbf h=\\mathrm{ReLU}(\\mathbf W_1\\mathbf x+\\mathbf b_1)' },
      { t: 'softmax', d: '分数变概率', f: 'p_c=e^{s_c}/\\sum_k e^{s_k}' },
      { t: '交叉熵', d: '正确类概率的负对数', f: 'E=-\\ln p_y' },
      { t: '参数量', d: '每层 输入×输出+输出', f: 'n_{in}n_{out}+n_{out}' }
    ],
    read: [
      { b: 'goodfellow', s: '第 6 章', t: '读深度前馈网络：线性的局限和隐藏单元' },
      { b: 'd2l', s: '第 4 章', t: '看多层感知机的实现' }
    ]
  });
})();
