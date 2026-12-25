/* IN2067 第 2 章：齐次变换。把"朝哪边"和"在哪里"装进一个 4×4 矩阵，然后学会连乘、求逆、解变换方程 */
(function () {
  const { rot2, rotx, rotz, mul, rt, pt, invT, I, fmt, seg, rad, clamp } = LA, PI = Math.PI, L = LIB_in2067;
  const T2 = (deg, x, y) => rt(rotz(rad(deg)), [x, y, 0]), p2 = (T, x, y) => pt(T, [x, y, 0]).slice(0, 2);
  /* 平面小车：局部 x 朝前 */
  const car = (g, x, y, a, c, al = 1) => { const f = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; g.poly([f(-.32, -.2), f(.2, -.2), f(.36, 0), f(.2, .2), f(-.32, .2)], { fill: c, fa: .35 * al, c, w: 2.5, a: al }); };
  const deg = L.deg;

  RCI.chapter(2, {
    title: '齐次变换', en: 'Homogeneous Transformations',
    intro: { need: R`第 1 章：旋转矩阵 \({}^{A}_{B}\mathbf R\) 的列是 B 的轴在 A 里的方向，逆等于转置。`, goals: ['把旋转和平移写成一个 4×4 矩阵，并说出每一块的含义', '分清"点"和"方向"，知道最后一个数该填 1 还是 0', '把几个变换连乘，并用"上下标相消"检查顺序', '不用高斯消元，直接写出齐次矩阵的逆', '已知一圈变换里的三个，求出第四个'] },
    steps: [
      {
        sec: 'A 装进一个矩阵', title: '转了，还挪了：两件事一起算',
        why: ['上一章的两个坐标系原点重合，只差朝向。真实零件既转了又挪了。', '先转到同一个朝向，再把原点之间的距离加上，就能换算任何点。', '日常：朋友说"我右手边 2 米有家店"，你得先知道他朝哪站，再加上他离你多远｜工业现场：夹爪坐标系离底座一两米，朝向也不同'],
        q: '两个坐标系朝向不同，原点也不在一起，读数怎么换？',
        body: R`B 的原点在 A 里的位置记作 \({}^{A}\mathbf t_B\)（金色箭头）。点 p 在 B 里的读数是 \({}^{B}\mathbf p\)（蓝色箭头）。要得到 p 在 A 里的读数，分两步：<br><b>① 转</b>：用旋转矩阵把蓝色箭头改写成 A 的方向，\({}^{A}_{B}\mathbf R\,{}^{B}\mathbf p\)；<br><b>② 加</b>：再加上金色箭头。\[{}^{A}\mathbf p={}^{A}_{B}\mathbf R\,{}^{B}\mathbf p+{}^{A}\mathbf t_B\]两个箭头必须都用 A 的轴来写，才能首尾相加。`,
        bodyS: '朋友在电话里说："店在我前面 2 米、左边 1 米。"你要找到店，得知道两件事：<b>他站在哪</b>（金色箭头），<b>他脸朝哪</b>（红绿两根轴）。<br>先走到他那里，再按他的朝向走 2 米、1 米，就到了。拖动他的位置、转动他的朝向，看店在你眼里的读数怎么变。',
        one: '先转成同一个朝向，再加上原点的位置。', next: '每次都要"乘一下再加一下"，连着换三四次会很乱，能不能只做乘法？',
        ex: { q: R`B 的原点在 A 里的 \((3,1)\)，B 相对 A 逆时针转 30°。\({}^{B}\mathbf p=(2,1)\)，求 \({}^{A}\mathbf p\)。`, s: [R`先转：\({}^{A}_{B}\mathbf R\,{}^{B}\mathbf p=(0.866\times2-0.5\times1,\ 0.5\times2+0.866\times1)=(1.232,\ 1.866)\)`, R`再加：\((1.232+3,\ 1.866+1)\)`], a: R`\({}^{A}\mathbf p\approx(4.23,\ 2.87)\)` },
        mis: R`直接把 \({}^{B}\mathbf p+{}^{A}\mathbf t_B\) 加起来——两个向量用的是不同的轴，就像 2 美元加 3 欧元，数字相加没有意义。`,
        drag: '拖动 B 的原点',
        scene: '2d', view: { x: [-.8, 6.8], y: [-.8, 5] },
        knobs: [{ k: 'th', label: R`\(\theta\)`, min: -90, max: 90, step: 1, val: 30, fmt: deg }],
        init(s) { s.o = [3, 1]; },
        draw(g, s, t) {
          const a = rad(s.th), Q = rot2(a), r = mul(Q, [2, 1]), p = [s.o[0] + r[0], s.o[1] + r[1]], k = s.dragged ? 1 : seg(t, .3, 1.4), m = s.dragged ? 1 : seg(t, 1.6, 2.7);
          g.grid(1); g.arrow(0, 0, 6.6, 0, { c: 'gray', w: 2, label: 'x_A' }); g.arrow(0, 0, 0, 4.8, { c: 'gray', w: 2, label: 'y_A' });
          g.frame(...s.o, a, 1.1, { nx: 'x_B', ny: 'y_B' }); g.arrow(0, 0, s.o[0] * k, s.o[1] * k, { c: 'gold', w: 5 }); if (k > .9) g.text(s.o[0] / 2, s.o[1] / 2, '① t：B 在哪', { c: 'gold', bold: 1, dy: 20, dx: 16 });
          if (m > 0) g.arrow(...s.o, s.o[0] + r[0] * m, s.o[1] + r[1] * m, { c: 'blue', w: 5 }); if (m > .9) { g.text(s.o[0] + r[0] * .55, s.o[1] + r[1] * .55, '② R·p：在 B 里走 (2, 1)', { c: 'blue', bold: 1, dy: -20, dx: -34 }); g.dot(...p, { r: 7, c: 'purple', label: 'p', dx: 14, dy: -8 }); g.line(0, 0, ...p, { c: 'purple', dash: true }); }
          g.handle('o', s.o, { c: 'gold', min: [.3, 0], max: [4.2, 2.6] });
        },
        info(s) { const r = mul(rot2(rad(s.th)), [2, 1]); return `\\({}^{A}\\mathbf p=${LA.tex(rot2(rad(s.th)))}${LA.tex([2, 1])}+${LA.tex(s.o)}=${LA.tex(LA.add(r, s.o))}\\)`; }
      },
      {
        sec: 'A 装进一个矩阵', title: '多写一个 1，加法就变成乘法',
        why: ['上一步要"乘 R 再加 t"，连着做几次式子会越套越长。', '4×4 矩阵把两件事合成一次乘法，之后所有换算都是矩阵连乘。', '日常：把"单价 × 数量 + 运费"做成一张固定表格，每次只填数量｜工业现场：机器人控制器、ROS、CAD 软件存位姿，用的都是这种 4×4 矩阵'],
        q: '怎样把"先乘再加"变成一次乘法？',
        body: R`给点的坐标末尾补一个 <b>1</b>，再把 \(\mathbf R\) 和 \(\mathbf t\) 并排放进 4×4 的矩阵：\[\begin{bmatrix}{}^{A}\mathbf p\\1\end{bmatrix}=\underbrace{\begin{bmatrix}\textcolor{blue}{{}^{A}_{B}\mathbf R}&\textcolor{gold}{{}^{A}\mathbf t_B}\\ \mathbf 0&1\end{bmatrix}}_{{}^{A}_{B}\mathbf T}\begin{bmatrix}{}^{B}\mathbf p\\1\end{bmatrix}\]这就是<b>齐次变换矩阵</b>。看画面里高亮的那一行：前三项是旋转，最后一项 \(t\times1\) 正好把平移加了进来。最下面一行永远是 \(0\ 0\ 0\ 1\)，它只负责把那个 1 原样传下去。`,
        bodyS: '超市小票：商品钱 = 单价 × 数量，最后还要<b>加</b>一笔固定的运费。想让它全变成"乘法再求和"，就把运费也当成一件商品，数量永远写 <b>1</b>。<br>那个补上去的 1 就是"运费的数量"。矩阵最右边一列是运费（平移），乘上 1，正好加进总数里。',
        one: R`\(\mathbf T\) = 左上角旋转 + 右上角平移 + 最后一行 0 0 0 1。`, next: '补的这个 1，任何时候都写 1 吗？',
        hard: R`把分块乘开：\[\begin{bmatrix}\mathbf R&\mathbf t\\ \mathbf 0&1\end{bmatrix}\begin{bmatrix}\mathbf p\\1\end{bmatrix}=\begin{bmatrix}\mathbf R\mathbf p+\mathbf t\cdot1\\ \mathbf 0\cdot\mathbf p+1\cdot1\end{bmatrix}=\begin{bmatrix}\mathbf R\mathbf p+\mathbf t\\1\end{bmatrix}\]分块矩阵相乘的规则和普通矩阵一样："行块 × 列块再相加"，只要尺寸对得上。`,
        mis: R`把平移写在最后一行——有的图形软件用行向量，平移确实在最后一行；机器人学用列向量，平移在<b>最后一列</b>。`,
        scene: '2d', view: { x: [0, 10], y: [0, 7] },
        knobs: [{ k: 'th', label: R`\(\theta\)（绕 z）`, min: -180, max: 180, step: 1, val: 30, fmt: deg }, { k: 'tx', label: R`\(t_x\)`, min: -5, max: 5, step: .5, val: 3 }, { k: 'ty', label: R`\(t_y\)`, min: -5, max: 5, step: .5, val: 1 }],
        draw(g, s, t) {
          const T = T2(s.th, s.tx, s.ty), p = [2, 1, 0, 1], r = mul(T, p), i = Math.floor((t % 8) / 2), names = ['x', 'y', 'z', '1'];
          const blk = (a, b) => a === 3 ? 'gray' : b === 3 ? 'gold' : 'blue';
          g.rect(.5, 4.52 - i * .72, 6.95, .72, { fill: 'yellow', fa: .22, c: 'yellow', w: 2, r: 8 });
          L.mat(g, 2.6, 3.8, T, { cw: .98, ch: .72, fs: 17, box: blk, label: '' }); g.text(5.02, 3.8, '×', { fs: 20, bold: 1, bg: false });
          L.mat(g, 5.75, 3.8, p.map(v => [v]), { cw: .85, ch: .72, fs: 17, n: 0, box: a => a === 3 ? 'red' : null }); g.text(6.9, 3.8, '=', { fs: 20, bold: 1, bg: false });
          L.mat(g, 8.15, 3.8, r.map((v, k) => [k <= i ? v : '']), { cw: 1.15, ch: .72, fs: 17, box: k => k === i ? 'purple' : null });
          g.text(2.1, 5.85, 'R：朝哪边', { c: 'blue', bold: 1, bg: false }); g.text(4.07, 5.85, 't：在哪里', { c: 'gold', bold: 1, bg: false }); g.text(5.75, 5.85, '点 p 补 1', { c: 'red', bold: 1, bg: false }); g.text(8.15, 5.85, '结果', { c: 'purple', bold: 1, bg: false });
          const f = (a, b) => `${fmt(a)}×${b}`; g.text(5, 1.5, `第 ${i + 1} 行（${names[i]}）： ${T[i].slice(0, 3).map((v, k) => f(v, p[k])).join(' + ')} + ${fmt(T[i][3])}×1`, { fs: 14, bold: 1, tag: true, max: 9.4 * g.ux }); g.text(5, .75, `= ${fmt(r[i])}`, { fs: 18, bold: 1, c: 'purple', bg: false });
        }
      },
      {
        sec: 'A 装进一个矩阵', title: '点和方向，换算起来一样吗',
        g: { q: R`夹爪坐标系里，推力的<b>方向</b>是 \((1,0,0)\)。把它换算到底座坐标系，要不要加上夹爪的位置 \(\mathbf t\)？`, o: ['要加，凡是向量都得加', '不用加，只需要做旋转', '要看推力大小再决定'], a: 1, why: '"朝东"这句话，在北京说和在慕尼黑说是同一个方向。方向只受旋转影响，平移对它不起作用，所以末尾补 0，让平移那一列乘 0。' },
        why: ['上一步补 1 是为了把平移加进来。机械臂里要换算的量，不全是位置。', '力、速度、转轴说的都是方向，后面几章天天要换算它们。', '日常："往北开"说的是方向，门牌号说的是位置｜工业现场：力传感器读到的力，要换到底座坐标系才好用'],
        q: '换算一个方向，和换算一个点，做法一样吗？',
        body: R`<b>点</b>：有固定位置，末尾补 1，既转又移：\(\mathbf R\mathbf p+\mathbf t\)。<br><b>方向</b>（力、速度、坐标轴、两点之差）：末尾补 0，只转不移：\(\mathbf R\mathbf v+\mathbf t\cdot0=\mathbf R\mathbf v\)。<br>矩阵自己的四列也守这个规矩：前三列是 B 的三根<b>轴</b>，末尾是 0；第四列是 B 的<b>原点</b>，末尾是 1。`,
        bodyS: '地图上的"图书馆"是一个<b>点</b>，你搬了家，去图书馆的走法就变了。"往北"是一个<b>方向</b>，搬到哪都一样。<br>把 B 往右推：蓝点（店）跟着跑，它在 A 里的读数一直变；红箭头（方向）的读数一点都不变。',
        one: '点补 1（受平移影响），方向补 0（只受旋转影响）。', next: '旋转和平移先做哪个，结果一样吗？',
        hard: R`两个点相减：\[\begin{bmatrix}\mathbf p\\1\end{bmatrix}-\begin{bmatrix}\mathbf q\\1\end{bmatrix}=\begin{bmatrix}\mathbf p-\mathbf q\\0\end{bmatrix}\]末尾自动变成 0：点减点等于方向。点加方向仍是点（\(1+0=1\)）。点加点得到 2，说明这个运算没有几何意义，这也能用来检查自己有没有写错。`,
        scene: '2d', view: { x: [-.8, 7.2], y: [-.8, 4.6] },
        knobs: [{ k: 'tx', label: 'B 往右推', min: 0, max: 4, step: .1, val: 1.5 }, { k: 'th', label: R`\(\theta\)`, min: -30, max: 60, step: 1, val: 20, fmt: deg }],
        draw(g, s) {
          const T = T2(s.th, s.tx, .8), p = p2(T, 1.6, 1.4), d = mul(LA.R(T), [1.5, .3, 0]);
          g.grid(1); g.arrow(0, 0, 7, 0, { c: 'gray', w: 2, label: 'x_A' }); g.arrow(0, 0, 0, 4.4, { c: 'gray', w: 2, label: 'y_A' }); g.frame(s.tx, .8, rad(s.th), .9, { nx: 'x_B', ny: 'y_B' });
          g.line(...p, p[0], 0, { c: 'blue', dash: true, w: 1.5 }); g.line(...p, 0, p[1], { c: 'blue', dash: true, w: 1.5 }); g.dot(...p, { r: 8, c: 'blue', label: '点 p' });
          const q = p2(T, .1, -.5); if (!s.locked) { g.arrow(q[0], q[1], q[0] + d[0], q[1] + d[1], { c: 'red', w: 5 }); g.text(q[0] + d[0], q[1] + d[1], '方向 v', { c: 'red', bold: 1, dx: 30, dy: 6 }); g.arrow(0, 0, d[0], d[1], { c: 'red', w: 3, a: .35 }); }
        },
        info(s) { const T = T2(s.th, s.tx, .8), a = mul(T, [1.6, 1.4, 0, 1]), b = mul(T, [1.5, .3, 0, 0]); return `点 p（补 1）：A 里的读数 (<b>${fmt(a[0])}</b>, <b>${fmt(a[1])}</b>)，推 B 会变<br>方向 v（补 0）：A 里的读数 (<b class="no">${fmt(b[0])}</b>, <b class="no">${fmt(b[1])}</b>)，推 B 不变`; }
      },
      {
        sec: 'B 连乘与求逆', title: '先走再转，还是先转再走',
        g: { q: '两辆一样的小车从原点出发，车头朝右。甲：往前走 2 米，再左转 90°。乙：左转 90°，再往前走 2 米。最后停在同一处吗？', o: ['同一处，动作都一样', '停在两个不同的地方', '位置一样，朝向不同'], a: 1, why: '甲停在右边 (2, 0)，乙停在上面 (0, 2)。朝向倒是一样，都朝上。所以矩阵连乘的顺序不能随便换。' },
        why: ['齐次矩阵里同时有转和移，两件事谁先做，需要弄清楚。', '弄清楚了，机械臂才能停在该停的地方。', '日常：问路时常听到"直走""左拐"这样一串步骤｜工业现场：描述每节手臂时，走多远、转多少都要写清楚'],
        q: '旋转和平移谁先谁后，有区别吗？',
        body: R`两种动作都"跟着小车自己的轴走"，按第 1 章的规则，新动作写在<b>右边</b>：<br><b style="color:#1f5fe0">甲</b>：\(\mathrm{Trans}(2,0)\,\mathrm{Rot}(90^\circ)\)，停在 \((2,0)\)<br><b style="color:#7b3fc4">乙</b>：\(\mathrm{Rot}(90^\circ)\,\mathrm{Trans}(2,0)\)，停在 \((0,2)\)\[\begin{bmatrix}0&-1&2\\1&0&0\\0&0&1\end{bmatrix}\ \neq\ \begin{bmatrix}0&-1&0\\1&0&2\\0&0&1\end{bmatrix}\]（平面里去掉 z 那一行一列，写成 3×3。）标准写法 \(\begin{bmatrix}\mathbf R&\mathbf t\\ \mathbf 0&1\end{bmatrix}\) 等于"<b>先移后转</b>"：\(\mathrm{Trans}(\mathbf t)\,\mathrm{Rot}\)。`,
        bodyS: '蓝车先开 2 米再左转，紫车先左转再开 2 米。两个司机执行的动作一模一样，只是先后换了。<br>点"重播"看它们从同一个地方出发，最后停在不同的位置，车头倒都朝上。',
        one: '移动和转动不能交换顺序。', next: '那从底座到夹爪隔着好几节，要怎么一路换算过去？',
        hard: R`甲：\[\begin{bmatrix}1&0&2\\0&1&0\\0&0&1\end{bmatrix}\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix}=\begin{bmatrix}0&-1&2\\1&0&0\\0&0&1\end{bmatrix}\]乙：\[\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix}\begin{bmatrix}1&0&2\\0&1&0\\0&0&1\end{bmatrix}=\begin{bmatrix}0&-1&0\\1&0&2\\0&0&1\end{bmatrix}\]一般地 \(\mathrm{Rot}\cdot\mathrm{Trans}(\mathbf t)=\mathrm{Trans}(\mathbf R\mathbf t)\cdot\mathrm{Rot}\)：先转再走，走的方向已经被转过了。`,
        scene: '2d', view: { x: [-1.4, 4], y: [-1, 3.2] },
        draw(g, s, t) {
          const u = t % 7, a = s.locked ? 0 : seg(u, .5, 2), b = s.locked ? 0 : seg(u, 2.5, 4);
          g.grid(1); g.arrow(-1.2, 0, 3.8, 0, { c: 'gray', w: 1.5, label: 'x' }); g.arrow(0, -.8, 0, 3, { c: 'gray', w: 1.5, label: 'y' });
          g.line(0, 0, 2 * a, 0, { c: 'blue', dash: true }); car(g, 2 * a, 0, PI / 2 * b, 'blue');
          g.line(0, 0, 0, 2 * b, { c: 'purple', dash: true }); car(g, 0, 2 * b, PI / 2 * a, 'purple', s.locked ? .3 : 1);
          if (b > .95) { g.text(2, 0, '甲：先走再转', { c: 'blue', bold: 1, dx: 84, dy: -8 }); g.text(0, 2, '乙：先转再走', { c: 'purple', bold: 1, dx: 84 }); }
        }
      },
      {
        sec: 'B 连乘与求逆', title: '一路换算：矩阵连乘',
        why: ['机械臂是一串零件，相邻两节的关系好写，首尾之间的关系不好写。', '把相邻的变换依次相乘，就得到任意两个坐标系之间的变换。', '日常：人民币换欧元，再欧元换瑞郎，两个汇率相乘就是直接的汇率｜工业现场：底座→转盘→工件，每一级单独标定，连乘就得到工件在底座里的位姿'],
        q: '隔着好几个坐标系，怎么一口气换过去？',
        body: R`画面里：底座 {A}，桌上有个转盘 {B}，转盘上放着杯子 {C}。杯子在转盘里的位姿好量，转盘在底座里的位姿也好量，两个相乘就是杯子在底座里的位姿：\[{}^{A}_{C}\mathbf T={}^{A}_{B}\mathbf T\;{}^{B}_{C}\mathbf T\]检查办法和第 1 章一样：<b>相邻的 B 一上一下相消</b>，剩下左上 A、左下 C。乘开后：\[{}^{A}_{C}\mathbf R={}^{A}_{B}\mathbf R\,{}^{B}_{C}\mathbf R,\qquad {}^{A}\mathbf t_C={}^{A}_{B}\mathbf R\,{}^{B}\mathbf t_C+{}^{A}\mathbf t_B\]`,
        bodyS: '你要告诉外卖员杯子在哪："杯子在转盘中心右边一点，转盘在桌子前面半米。"外卖员把两句话接起来，就知道杯子离门口多远。<br>转动转盘：杯子在<b>转盘眼里</b>没动过，在<b>底座眼里</b>绕着圈跑。两句话只改了一句，结果就全对了。',
        one: '相邻的变换依次相乘，中间的下标和上标相消。', next: '知道从 B 到 A，反过来从 A 到 B 呢？',
        ex: { q: R`平面里：\({}^{A}_{B}\mathbf T\) 是转 90°、原点在 \((2,1)\)；\({}^{B}_{C}\mathbf T\) 是转 \(-30^\circ\)、原点在 \((1,0.5)\)。求 C 的原点和朝向（在 A 里）。`, s: [R`朝向：角度直接相加，\(90^\circ-30^\circ=60^\circ\)（平面里才能这样）`, R`原点：\(\begin{bmatrix}0&-1\\1&0\end{bmatrix}\begin{bmatrix}1\\0.5\end{bmatrix}=\begin{bmatrix}-0.5\\1\end{bmatrix}\)`, R`加上 B 的原点：\((-0.5+2,\ 1+1)=(1.5,\ 2)\)`], a: R`C 的原点在 \((1.5,\ 2)\)，朝向 60°` },
        mis: R`把两个平移直接相加——\({}^{B}\mathbf t_C\) 是用 B 的轴写的，要先乘 \({}^{A}_{B}\mathbf R\) 才能加。`,
        scene: '3d', cam: { target: [.7, .1, .25], r: 4.4, th: -1.1, ph: .55 },
        knobs: [{ k: 'th', label: '转盘角度', min: -180, max: 180, step: 1, val: 40, fmt: deg }, { k: 'r', label: '杯子离转盘中心', min: .2, max: .6, step: .05, val: .5 }],
        build(w, s) {
          w.ground({ size: 4, step: .5 }); w.frame(I(4), .6, { label: '底座 {A}' }); s.g = w.group(); w.cyl([0, 0, -.06], [0, 0, 0], .72, { c: 'gray', in: s.g }); s.b = w.frame(I(4), .42, { label: '转盘 {B}' }); s.c = w.frame(I(4), .3, { r: .012, label: '杯子 {C}' }); s.cup = w.cyl([0, 0, 0], [0, 0, .2], .08, { c: 'gold', op: .85 });
          s.a1 = w.arrow([0, 0, 0], [1, 0, 0], { c: 'gold', r: .016 }); s.a2 = w.arrow([0, 0, 0], [1, 0, 0], { c: 'blue', r: .016 }); s.a3 = w.arrow([0, 0, 0], [1, 0, 0], { c: 'purple', r: .016 }); s.ring = w.line(LA.range(49, i => [0, 0, 0]), { c: 'purple', dash: true });
        },
        tick(w, s) { const B = rt(rotz(rad(s.th)), [1.3, .3, .3]), C = mul(B, rt(I(3), [s.r, 0, 0])), c = LA.t(C); s.B = B; s.C = C; s.g.set(B); s.b.set(B); s.c.set(C); s.cup.set(c, LA.add(c, [0, 0, .2])); const u = [0, 0, .02]; s.a1.set([0, 0, 0], LA.t(B)); s.a2.set(LA.add(LA.t(B), u), LA.add(c, u)); s.a3.set([0, 0, 0], c); if (s.r0 !== s.r) { s.r0 = s.r; s.ring.set(LA.range(49, i => [1.3 + s.r * Math.cos(i / 48 * 2 * PI), .3 + s.r * Math.sin(i / 48 * 2 * PI), .31])); } },
        info(s) { if (!s.C) return ''; const c = LA.t(s.C); return `在 B 里：\\({}^{B}\\mathbf t_C\\) = (${fmt(s.r)}, 0, 0)，转盘怎么转都不变<br>在 A 里：\\({}^{A}\\mathbf t_C\\) = (<b>${c.map(x => fmt(x)).join(', ')}</b>)`; }
      },
      {
        sec: 'B 连乘与求逆', title: '求逆：平移部分怎么办',
        g: { q: R`\({}^{A}_{B}\mathbf T\) 的平移部分是 \(\mathbf t\)。它的逆矩阵 \({}^{B}_{A}\mathbf T\)，平移部分是什么？`, o: [R`\(-\mathbf t\)，把方向反过来就行`, R`\(-\mathbf R\,\mathbf t\)，反向后再乘一次 R`, R`\(-\mathbf R^{\top}\mathbf t\)，反向后换成 B 的轴`], a: 2, why: R`从 B 看 A，方向确实反了，但还要用 <b>B 的轴</b>来量，所以要多乘一个 \(\mathbf R^{\top}\)。只写 \(-\mathbf t\) 是考试里最常见的错。` },
        why: ['相机告诉你杯子在哪，夹爪却要知道"我该往哪动"，方向常常要反着用。', '有现成公式，不用对 4×4 矩阵做高斯消元。', '日常：你说"他在我东北边"，换他来说，你在哪边？｜工业现场：解变换方程时几乎每题都要求一次逆'],
        q: '反过来，从 B 看 A 是什么样？',
        body: R`由 \({}^{A}\mathbf p=\mathbf R\,{}^{B}\mathbf p+\mathbf t\) 解出 \({}^{B}\mathbf p=\mathbf R^{\top}{}^{A}\mathbf p-\mathbf R^{\top}\mathbf t\)，于是\[\mathbf T^{-1}=\begin{bmatrix}\mathbf R^{\top}&-\mathbf R^{\top}\mathbf t\\ \mathbf 0&1\end{bmatrix}\]画面里：<b style="color:#0f9f6e">绿色箭头</b>是正确答案，从 B 的原点准确指回 A 的原点；<b style="color:#d92d43">红色箭头</b>是在 B 里走 \(-\mathbf t\)，指到了别处。只有 \(\theta=0\) 时两者才重合。`,
        bodyS: '你看朋友："在我前面 4 步、左边 3 步。"朋友转过身看你，如果他直接说"在我<b>后面</b> 4 步、右边 3 步"，就错了，因为他的"后面"和你的"后面"不是一个方向。<br>他得按<b>自己的朝向</b>重新量一遍。红箭头是偷懒的说法，绿箭头是重新量过的。把 θ 拖到 0，两根才会重合。',
        one: R`逆 = 旋转转置，平移变成 \(-\mathbf R^{\top}\mathbf t\)。`, next: '会连乘、会求逆了，能用来解什么问题？',
        hard: R`验证两者相乘是单位矩阵：\[\begin{bmatrix}\mathbf R&\mathbf t\\ \mathbf 0&1\end{bmatrix}\begin{bmatrix}\mathbf R^{\top}&-\mathbf R^{\top}\mathbf t\\ \mathbf 0&1\end{bmatrix}=\begin{bmatrix}\mathbf R\mathbf R^{\top}&-\mathbf R\mathbf R^{\top}\mathbf t+\mathbf t\\ \mathbf 0&1\end{bmatrix}=\mathbf I\]注意 \(\mathbf T^{-1}\neq\mathbf T^{\top}\)：转置能当逆用，只对左上角的 \(\mathbf R\) 成立。连乘的逆要<b>倒过来</b>：\((\mathbf T_1\mathbf T_2)^{-1}=\mathbf T_2^{-1}\mathbf T_1^{-1}\)。`,
        ex: { q: R`\({}^{A}_{B}\mathbf T\)：转 30°，\(\mathbf t=(4,3)\)。求 \({}^{B}_{A}\mathbf T\) 的平移部分。`, s: [R`\(\mathbf R^{\top}=\begin{bmatrix}0.866&0.5\\-0.5&0.866\end{bmatrix}\)`, R`\(\mathbf R^{\top}\mathbf t=(0.866\times4+0.5\times3,\ -0.5\times4+0.866\times3)=(4.964,\ 0.598)\)`, '取负号'], a: R`\({}^{B}\mathbf t_A\approx(-4.96,\ -0.60)\)：A 在 B 的后面，几乎正后方` },
        drag: '拖动 B 的原点',
        scene: '2d', view: { x: [-2.4, 6], y: [-1.6, 4.8] },
        knobs: [{ k: 'th', label: R`\(\theta\)`, min: -90, max: 90, step: 1, val: 30, fmt: deg }],
        init(s) { s.o = [4, 3]; },
        draw(g, s, t) {
          const a = rad(s.th), Q = rot2(a), k = s.locked ? 0 : seg(t, .3, 1.5), w = mul(Q, LA.scale(s.o, -1));
          g.grid(1); g.arrow(0, 0, 5.6, 0, { c: 'gray', w: 2, label: 'x_A' }); g.arrow(0, 0, 0, 4.5, { c: 'gray', w: 2, label: 'y_A' }); g.frame(...s.o, a, 1.2, { nx: 'x_B', ny: 'y_B' });
          g.arrow(0, 0, ...s.o, { c: 'gold', w: 4, a: k ? .45 : 1, label: 't', lk: .35 });
          if (k > 0) { g.arrow(...s.o, s.o[0] - s.o[0] * k, s.o[1] - s.o[1] * k, { c: 'green', w: 4 }); g.arrow(...s.o, s.o[0] + w[0] * k, s.o[1] + w[1] * k, { c: 'red', w: 4 }); if (k > .95) { g.text(s.o[0] * .52, s.o[1] * .52, '−Rᵀt：回到 A', { c: 'green', bold: 1, dx: 62, dy: 16 }); g.text(s.o[0] + w[0], s.o[1] + w[1], '只写 −t：走偏了', { c: 'red', bold: 1, dy: 16, dx: 30 }); } }
          g.handle('o', s.o, { c: 'gold', min: [1.6, 1.4], max: [4.6, 3.6] });
        },
        info(s) { const c = LA.scale(mul(LA.T(rot2(rad(s.th))), s.o), -1); return `\\({}^{B}\\mathbf t_A=-\\mathbf R^{\\top}\\mathbf t\\) = (<b class="ok">${fmt(c[0])}, ${fmt(c[1])}</b>)　　\\(-\\mathbf t\\) = (<b class="no">${fmt(-s.o[0])}, ${fmt(-s.o[1])}</b>)`; }
      },
      {
        sec: 'C 变换方程', title: '两条路，走到同一个地方',
        why: ['抓杯子需要"夹爪到杯子"的变换，可没有哪个传感器能直接量它。', '同一个目标常有两条路能到达，两条路的乘积相等，就得到一个方程。', '日常：从家到公司走地铁或公交都行，终点一样｜工业现场：手眼标定、工件标定、双臂协作，写出来全是这种方程'],
        q: '有些变换量不出来，怎么算？',
        body: R`把坐标系当成站点，已知的变换当成路。从底座 {0} 到杯子 {O} 有两条路：<br><b style="color:#7b3fc4">紫路</b>：底座 → 相机 → 杯子，\({}^{0}_{C}\mathbf T\,{}^{C}_{O}\mathbf T\)<br><b style="color:#1f5fe0">蓝</b><b style="color:#0f9f6e">绿路</b>：底座 → 夹爪 → 杯子，\({}^{0}_{G}\mathbf T\,{}^{G}_{O}\mathbf T\)<br>终点相同，乘积就相等：\[{}^{0}_{C}\mathbf T\,{}^{C}_{O}\mathbf T={}^{0}_{G}\mathbf T\,\textcolor{green}{{}^{G}_{O}\mathbf T}\]四个里知道三个，第四个就能解出来。这叫<b>变换方程</b>（transform equation）。`,
        bodyS: '从家（底座）到咖啡馆（杯子）有两条路：一条经过学校（相机），一条经过超市（夹爪）。学校那条路你每一段都清楚；超市那条只差最后一段不知道。<br>两条路<b>起点和终点都一样</b>，差的那一段自然就能推出来。切换两条路，看小球怎么走。',
        one: '起点终点相同的两条路，变换乘积相等。', next: '怎么从这个等式里把未知的那一个单独解出来？',
        scene: '3d', cam: { target: [.55, .25, .5], r: 4.6, th: -1.15, ph: .42 },
        knobs: [{ type: 'chips', k: 'm', label: '走哪条路', opts: [['cam', '经过相机'], ['hand', '经过夹爪']], val: 'cam' }],
        build(w, s) {
          w.ground({ size: 4, step: .5 }); const C = rt(mul(rotz(rad(-70)), LA.roty(rad(35)), rotx(PI)), [.35, 1.05, 1.35]), G = rt(mul(rotz(rad(20)), rotx(PI)), [1.05, -.25, .75]); s.O = [.95, .55, 0];
          w.frame(I(4), .5, { label: '底座 {0}' }); w.arm([I(4), rt(I(3), [0, 0, .55]), rt(rotx(PI / 2), [.45, -.1, 1.2]), rt(I(3), LA.t(G))], { r: .06, joints: [0, 1, 2], tip: false }); const gp = L.grip(w, { k: .7 }); gp.set(G); w.frame(G, .28, { label: '夹爪 {G}' });
          w.camera3(C, { d: .25, w: .3, h: .22, c: 'purple', label: '相机 {C}', axes: true }); w.cyl(s.O, LA.add(s.O, [0, 0, .22]), .08, { c: 'gold', op: .85 }); w.frame(rt(rotz(.5), s.O), .3, { label: '杯子 {O}' });
          const e = [0, 0, 0], c = LA.t(C), h = LA.t(G); w.arrow(e, c, { c: 'purple', r: .016 }); w.arrow(c, s.O, { c: 'purple', r: .016 }); w.arrow(e, h, { c: 'blue', r: .016 }); w.arrow(h, s.O, { c: 'green', r: .016 }); w.label('u', '？要求的', LA.lerp(h, s.O, .5), 'green'); s.ball = w.sphere(e, .06, { c: 'red' }); s.c = c; s.h = h;
        },
        tick(w, s, t) { const u = t % 4, m = s.m === 'cam' ? s.c : s.h, a = seg(u, .2, 1.6), b = seg(u, 1.7, 3); s.ball.at(b > 0 ? LA.lerp(m, s.O, b) : LA.lerp([0, 0, 0], m, a)); }
      },
      {
        sec: 'C 变换方程', title: '解第四个：沿着圈反着走',
        q: '怎么把未知的那个变换单独解出来？',
        body: R`办法一（代数）：等式两边同乘逆矩阵，把已知的搬走：\[{}^{G}_{O}\mathbf T=({}^{0}_{G}\mathbf T)^{-1}\;{}^{0}_{C}\mathbf T\;{}^{C}_{O}\mathbf T\]办法二（看图）：要求 G→O，就从 G 出发，<b>沿着圈的另一边走到 O</b>。顺着箭头走，写原矩阵；<b>逆着箭头走，写逆矩阵</b>；从左往右依次写。<br>选不同的未知边，看路线和算式怎么变。最后用下标相消检查一遍。`,
        bodyS: '一圈四段单行道，有一段塌方了过不去。想知道塌方那段从头到尾怎么走，就<b>绕另一边过去</b>。<br>顺着箭头开，照抄路名；<b>逆行</b>的那段，路名上加个"⁻¹"。选不同的塌方路段，看小球怎么绕。',
        one: '从未知边的起点绕到终点：顺箭头写原矩阵，逆箭头写逆。', next: '用真实数字完整做一遍。',
        hard: R`移项时要小心左右：\(\mathbf A\mathbf X=\mathbf B\Rightarrow\mathbf X=\mathbf A^{-1}\mathbf B\)（逆乘在<b>左</b>边）；\(\mathbf X\mathbf A=\mathbf B\Rightarrow\mathbf X=\mathbf B\mathbf A^{-1}\)（逆乘在<b>右</b>边）。矩阵不可交换，乘错边结果就错了。`,
        mis: R`箭头 {0}→{G} 表示 \({}^{0}_{G}\mathbf T\)，也就是"G 在 0 里的位姿"。有的书把箭头画反，做题前先看清图例。`,
        scene: '2d', view: { x: [0, 10], y: [0, 7] },
        knobs: [{ type: 'chips', k: 'u', label: '未知的是', opts: [[3, 'G→O'], [2, '0→G'], [1, 'C→O'], [0, '0→C']], val: 3 }],
        draw(g, s, t) {
          const P = { 0: [1.6, 3.9], C: [5, 6.15], O: [8.4, 3.9], G: [5, 2.05] }, E = [['0', 'C', 'purple'], ['C', 'O', 'purple'], ['0', 'G', 'blue'], ['G', 'O', 'green']], un = s.u, [ua, ub] = E[un], name = { 0: '底座', C: '相机', O: '杯子', G: '夹爪' };
          const nb = n => E.map((e, i) => i === un ? null : e[0] === n ? [e[1], i, 1] : e[1] === n ? [e[0], i, -1] : null).filter(Boolean); /* 绕另一边 */
          let path = [], cur = ua, used = new Set(); while (cur !== ub && path.length < 4) { const n = nb(cur).find(x => !used.has(x[1])); used.add(n[1]); path.push([cur, n[0], n[1], n[2]]); cur = n[0]; } s.path = path;
          E.forEach(([a, b, c], i) => { const A = P[a], B = P[b], m = LA.lerp(A, B, .5); g.edge(...A, ...B, { r: 34, c: i === un ? 'red' : c, w: i === un ? 3 : 4, dash: i === un }); g.text(m[0], m[1], i === un ? '？' : `${a}→${b}`, { c: i === un ? 'red' : c, bold: 1, fs: i === un ? 24 : 15, dy: m[1] > 3.9 ? -20 : 20, dx: m[0] > 5 ? 26 : -26 }); });
          for (const k in P) g.node(...P[k], '{' + k + '}', { r: 32, fill: k === ua || k === ub ? 'yellow' : 'panel', c: 'ink', sub: name[k], fs: 16 });
          const u = (t % 6) / 1.4, i = Math.min(2, Math.floor(u)), e = path[i], q = LA.lerp(P[e[0]], P[e[1]], seg(u - i, .05, .9)); g.dot(...q, { r: 10, c: 'red', ring: 'white' });
          path.forEach((e, j) => { const on = j <= i; g.box(2.6 + j * 2.4, .4, 2.1, .62, `${E[e[2]][0]}→${E[e[2]][1]}` + (e[3] < 0 ? '  逆' : ''), { c: on ? (e[3] < 0 ? 'red' : 'green') : 'line', w: on ? 3 : 1.5, fs: 15 }); });
        },
        info(s) { if (!s.path) return ''; const E = [['0', 'C'], ['C', 'O'], ['0', 'G'], ['G', 'O']], n = i => `{}^{${E[i][0]}}_{${E[i][1]}}\\mathbf T`; return `\\(\\textcolor{red}{${n(s.u)}}=${s.path.map(e => e[3] > 0 ? n(e[2]) : `(${n(e[2])})^{-1}`).join('\\;')}\\)`; }
      },
      {
        sec: 'C 变换方程', title: '完整算一次：相机看见，手去抓',
        q: '相机在头顶往下看，怎么算出夹爪该去哪？',
        body: R`相机装在 1 米高处，镜头朝下（z 轴朝下），所以 \({}^{0}_{C}\mathbf R=\mathbf R_x(180^\circ)=\mathrm{diag}(1,-1,-1)\)。相机报告杯子位姿 \({}^{C}_{O}\mathbf T\)。夹爪先停在杯子上方 0.1 米（<b>预抓取点</b>），也就是在杯子坐标系里沿 z 退 0.1：\({}^{O}\mathbf t_G=(0,0,-0.1)\)。\[{}^{0}_{G}\mathbf T={}^{0}_{C}\mathbf T\;{}^{C}_{O}\mathbf T\;{}^{O}_{G}\mathbf T\]移动杯子，相机读数变，夹爪跟着去。注意相机的 y 读数变大时，底座里的 y 反而变<b>小</b>：相机的 y 轴是反着的。`,
        bodyS: '天花板上的相机低头看桌子。它说杯子"往下 0.9 米"，对它来说"往下"就是往前。换到底座眼里，杯子离地 0.1 米。<br>夹爪不会直接撞上去，先停在杯子上方 10 厘米，再慢慢下去。拖动滑块移动杯子，看夹爪怎么自动跟着对准。',
        one: '传感器读数 × 安装位姿 × 抓取偏移 = 夹爪目标。', next: '同一个 4×4 矩阵，好像能干好几种活？',
        ex: { q: R`相机在底座里的位置 \((0.5,0.2,1.0)\)，朝下。杯子在相机里的位置 \((0.1,-0.05,0.9)\)，朝向与相机一致。夹爪沿杯子的 z 轴后退 0.1。求夹爪位置。`, s: [R`杯子在底座里：\(\mathrm{diag}(1,-1,-1)\,(0.1,-0.05,0.9)^{\top}=(0.1,\ 0.05,\ -0.9)\)`, R`加相机位置：\((0.6,\ 0.25,\ 0.1)\)`, R`退 0.1 的向量换到底座：\(\mathrm{diag}(1,-1,-1)\,(0,0,-0.1)^{\top}=(0,0,0.1)\)`, R`相加：\((0.6,\ 0.25,\ 0.2)\)`], a: R`夹爪去 \((0.6,\ 0.25,\ 0.2)\)，z 轴朝下` },
        scene: '3d', cam: { target: [.5, .2, .45], r: 3.2, th: -1.1, ph: .4 },
        knobs: [{ k: 'x', label: R`杯子 \({}^{C}x\)`, min: -.35, max: .35, step: .05, val: .1 }, { k: 'y', label: R`杯子 \({}^{C}y\)`, min: -.35, max: .35, step: .05, val: -.05 }],
        build(w, s) {
          w.ground({ size: 2, step: .25 }); w.frame(I(4), .3, { label: '底座 {0}' }); s.C = rt(rotx(PI), [.5, .2, 1]); w.camera3(s.C, { d: .12, w: .16, h: .12, c: 'purple', label: '相机 {C}' }); w.frame(s.C, .22);
          s.cup = w.cyl([0, 0, 0], [0, 0, .1], .06, { c: 'gold' }); s.o = w.frame(I(4), .16, { r: .008 }); s.g = L.grip(w, { k: .42 }); s.gf = w.frame(I(4), .12, { r: .006 }); s.ray = w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .008 }); s.ar = w.arrow([0, 0, 0], [0, 0, 1], { c: 'green', r: .008 }); s.l = w.label('g', '夹爪目标 {G}', [0, 0, 0], 'green'); s.p = [.1, -.35, .62];
        },
        tick(w, s, t, dt) { const O = mul(s.C, rt(I(3), [s.x, s.y, .9])), G = mul(O, rt(I(3), [0, 0, -.1])), o = LA.t(O), a = LA.t(G); s.Gt = a; s.cup.set([o[0], o[1], 0], o); s.o.set(O); s.ray.set(LA.t(s.C), o); s.ar.set([0, 0, 0], a); if (t > .8) s.p = LA.lerp(s.p, a, 1 - Math.exp(-dt * 2.5)); const Tg = rt(rotx(PI), s.p); s.g.set(Tg); s.gf.set(Tg); s.l.at(LA.add(s.p, [0, 0, .16])); },
        info: s => s.Gt ? `相机读数：(${fmt(s.x)}, ${fmt(s.y)}, 0.90)　→　夹爪目标：(<b>${s.Gt.map(v => fmt(v)).join(', ')}</b>)` : ''
      },
      {
        sec: 'C 变换方程', title: '一个矩阵，三种读法',
        why: ['同一个 T，前面有时当"位姿"用，有时当"换算"用，容易糊涂。', '看清题目在用哪种读法，就不会把方向弄反。', '日常：同一句"3 公里"，可以是距离，也可以是"再走 3 公里"的指令｜工业现场：程序里的 T_base_tool 是位姿，moveRelative(T) 里的 T 是动作'],
        q: '同一个 T，到底是位姿、换算，还是动作？',
        body: R`<b>① 描述位姿</b>：\({}^{A}_{B}\mathbf T\) 说的是"B 在 A 里站在哪、朝哪边"。<br><b>② 换算读数</b>：\({}^{A}\mathbf p={}^{A}_{B}\mathbf T\,{}^{B}\mathbf p\)，点没动，换了观察者。<br><b>③ 移动物体</b>：\(\mathbf p_2=\mathbf T\,\mathbf p_1\)，观察者没变，点被搬走了。<br>三种读法的<b>算式和数字完全一样</b>，区别只在怎么说。带左上左下标的是前两种；不带标的 T 通常是第三种。`,
        bodyS: '一张纸条上写着"往东 3 步、转 30°"。可以是在说：<br>① 朋友<b>站在</b>那里；<br>② 朋友看到的东西，怎么<b>换成</b>你的说法；<br>③ <b>请你</b>照着走一遍。<br>纸条上的字一样，用法有三种。三个小图用的是同一个 T。',
        one: '位姿、换算、动作：算式一样，说法不同。', next: '机械臂每一节都要写一个 T。有没有统一又省事的写法？下一章：DH 参数。',
        mis: '第②种里点动了——没有。是观察者从 B 换成了 A，点还在原地。',
        note: '画面用平面情形，三维里道理相同。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'th', label: R`\(\theta\)`, min: -40, max: 80, step: 1, val: 30, fmt: deg }, { k: 'tx', label: R`\(t_x\)`, min: 0, max: 3, step: .1, val: 2 }],
        draw(g, s, t) {
          const V = { x: [-.8, 5.2], y: [-1.1, 3.6], free: false }, T = T2(s.th, s.tx, .7), a = rad(s.th), p = p2(T, 1.4, .8), u = seg(t % 5, .6, 2.4);
          const P = [g.panel(0, 0, .49, .48, Object.assign({ title: '① 位姿：B 站在哪' }, V)), g.panel(.51, 0, 1, .48, Object.assign({ title: '② 换算：同一个点，两套读数' }, V)), g.panel(.2, .52, .8, 1, Object.assign({ title: '③ 动作：把点从 p₁ 搬到 p₂' }, V))];
          P.forEach(q => { q.arrow(0, 0, 4.9, 0, { c: 'gray', w: 1.5, label: 'x' }); q.arrow(0, 0, 0, 2.9, { c: 'gray', w: 1.5, label: 'y' }); });
          P[0].arrow(0, 0, s.tx, .7, { c: 'gold', w: 3 }); P[0].frame(s.tx, .7, a, 1.2, { nx: 'x_B', ny: 'y_B' });
          P[1].frame(s.tx, .7, a, 1.1, { nx: '', ny: '', a: .6 }); P[1].dot(...p, { r: 7, c: 'blue' }); P[1].text(...p, `B 说 (1.4, 0.8)\nA 说 (${fmt(p[0], 1)}, ${fmt(p[1], 1)})`, { fs: 12, bold: 1, c: 'blue', dx: 0, dy: 26 });
          P[2].dot(1.4, .8, { r: 6, c: 'gray', label: 'p₁', dy: 16 }); const m = p2(rt(rotz(a * u), [s.tx * u, .7 * u, 0]), 1.4, .8); P[2].path(LA.range(21, i => p2(rt(rotz(a * u * i / 20), [s.tx * u * i / 20, .7 * u * i / 20, 0]), 1.4, .8)), { c: 'red', dash: true }); P[2].dot(...m, { r: 7, c: 'red', label: u > .9 ? 'p₂' : '' });
        },
        info(s) { return `\\(\\mathbf T=${LA.tex(T2(s.th, s.tx, .7))}\\)`; }
      }
    ],
    quiz: [
      { q: R`齐次矩阵 \({}^{A}_{B}\mathbf T\) 的第 4 列（前三个数）是什么？`, o: [R`A 的原点在 B 里的位置`, R`B 的 z 轴在 A 里的方向`, R`B 的原点在 A 里的位置`, R`点 p 移动的距离`], a: 2, e: '左上角 A 是观察者，右上角那一列记的是 B 的原点。前三列才是 B 的三根轴。' },
      { q: '下面哪个量换算时末尾应该补 0？', o: ['杯子中心的位置', '夹爪的速度', '工件的一个角点', '相机的安装位置'], a: 1, e: '速度是方向类的量，和站在哪里无关，只转不移。其余三个都是点，补 1。' },
      { q: R`\({}^{A}_{B}\mathbf T=\begin{bmatrix}\mathbf R&\mathbf t\\ \mathbf 0&1\end{bmatrix}\)，它的逆是？`, o: [R`\(\begin{bmatrix}\mathbf R^{\top}&-\mathbf t\\ \mathbf 0&1\end{bmatrix}\)`, R`\(\begin{bmatrix}\mathbf R^{\top}&-\mathbf R\,\mathbf t\\ \mathbf 0&1\end{bmatrix}\)`, R`\(\begin{bmatrix}\mathbf R^{\top}&\mathbf 0\\ \mathbf t^{\top}&1\end{bmatrix}\)`, R`\(\begin{bmatrix}\mathbf R^{\top}&-\mathbf R^{\top}\mathbf t\\ \mathbf 0&1\end{bmatrix}\)`], a: 3, e: R`平移既要反向，又要改用 B 的轴来写，所以是 \(-\mathbf R^{\top}\mathbf t\)。把 \(\mathbf t^{\top}\) 放到最后一行的写法是整个矩阵的转置，不等于逆。` },
      { q: R`已知 \({}^{0}_{1}\mathbf T\)、\({}^{1}_{2}\mathbf T\)、\({}^{3}_{2}\mathbf T\)，求 \({}^{0}_{3}\mathbf T\)。`, o: [R`\({}^{0}_{1}\mathbf T\,{}^{1}_{2}\mathbf T\,({}^{3}_{2}\mathbf T)^{-1}\)`, R`\({}^{0}_{1}\mathbf T\,{}^{1}_{2}\mathbf T\,{}^{3}_{2}\mathbf T\)`, R`\(({}^{3}_{2}\mathbf T)^{-1}\,{}^{0}_{1}\mathbf T\,{}^{1}_{2}\mathbf T\)`, R`\({}^{0}_{1}\mathbf T\,({}^{1}_{2}\mathbf T)^{-1}\,{}^{3}_{2}\mathbf T\)`], a: 0, e: R`需要的是 \({}^{2}_{3}\mathbf T=({}^{3}_{2}\mathbf T)^{-1}\)，放在最右边：0→1→2→3，中间的 1、2 依次相消。` },
      { q: R`物体先绕自己的 z 轴转 90°，再沿<b>自己的</b> x 轴前进 2。对应的矩阵是？`, o: [R`\(\mathrm{Trans}(2,0,0)\,\mathbf R_z(90^\circ)\)，停在 \((2,0,0)\)`, R`\(\mathbf R_z(90^\circ)\,\mathrm{Trans}(2,0,0)\)，停在 \((0,2,0)\)`, R`\(\mathbf R_z(90^\circ)\,\mathrm{Trans}(2,0,0)\)，停在 \((2,0,0)\)`, '两种顺序结果一样'], a: 1, e: '跟着自己的轴走，后来的动作写在右边。转过 90° 之后，自己的 x 轴指向原来的 y，所以停在 (0, 2, 0)。' },
      { q: R`等式 \(\mathbf X\,\mathbf A=\mathbf B\) 里未知的是 \(\mathbf X\)，都是齐次矩阵。\(\mathbf X\) 等于？`, o: [R`\(\mathbf A^{-1}\mathbf B\)`, R`\(\mathbf B\,\mathbf A\)`, R`\(\mathbf B\,\mathbf A^{-1}\)`, R`\(\mathbf A^{\top}\mathbf B\)`], a: 2, e: R`\(\mathbf A\) 在 \(\mathbf X\) 的右边，所以逆也要从右边乘。乘在左边会得到另一个矩阵。` }
    ],
    drills: [
      { en: R`\({}^{A}_{B}\mathbf T\): relative to {A}, frame {B} is rotated by 90° about z and its origin is at \((1,2,3)\). (a) Write down \({}^{A}_{B}\mathbf T\). (b) Compute \({}^{B}_{A}\mathbf T\). (c) Given \({}^{A}\mathbf p=(2,4,5)\), compute \({}^{B}\mathbf p\).`, q: R`\({}^{A}_{B}\mathbf T\)：B 相对 A 绕 z 转 90°，原点在 \((1,2,3)\)。① 写出 \({}^{A}_{B}\mathbf T\)；② 求 \({}^{B}_{A}\mathbf T\)；③ 已知 \({}^{A}\mathbf p=(2,4,5)\)，求 \({}^{B}\mathbf p\)。`, s: [R`① \({}^{A}_{B}\mathbf T=\begin{bmatrix}0&-1&0&1\\1&0&0&2\\0&0&1&3\\0&0&0&1\end{bmatrix}\)`, R`② \(\mathbf R^{\top}=\begin{bmatrix}0&1&0\\-1&0&0\\0&0&1\end{bmatrix}\)，\(-\mathbf R^{\top}\mathbf t=-(2,\,-1,\,3)=(-2,\,1,\,-3)\)`, R`③ \({}^{B}\mathbf p=\mathbf R^{\top}(2,4,5)^{\top}+(-2,1,-3)^{\top}=(4,-2,5)+(-2,1,-3)\)`], a: R`\({}^{B}_{A}\mathbf T=\begin{bmatrix}0&1&0&-2\\-1&0&0&1\\0&0&1&-3\\0&0&0&1\end{bmatrix}\)，\({}^{B}\mathbf p=(2,-1,2)\)` },
      { en: R`In the plane: the transform \({}^{0}_{1}\mathbf T\) from the base to a turntable is a rotation of 60° with origin \((1,0)\). The transform \({}^{1}_{2}\mathbf T\) from the turntable to a workpiece is a rotation of 30° with origin \((2,0)\). Determine the pose of the workpiece in the base frame.`, q: R`平面里：底座到转盘 \({}^{0}_{1}\mathbf T\) 是转 60°、原点 \((1,0)\)；转盘到工件 \({}^{1}_{2}\mathbf T\) 是转 30°、原点 \((2,0)\)。求工件在底座里的位姿。`, s: [R`朝向：\(60^\circ+30^\circ=90^\circ\)`, R`\({}^{0}_{1}\mathbf R\,{}^{1}\mathbf t_2=(2\cos60^\circ,\ 2\sin60^\circ)=(1,\ 1.732)\)`, R`加上转盘原点：\((2,\ 1.732)\)`], a: R`原点 \((2,\ 1.73)\)，朝向 90°` },
      { en: R`A fixed camera sees both the gripper and the workpiece: \({}^{C}_{G}\mathbf T\) is (in the plane) a rotation of 90° with origin \((1,0)\), and \({}^{C}_{W}\mathbf T\) is a rotation of 0° with origin \((3,2)\). The gripper needs to know where the workpiece is relative to itself. Compute \({}^{G}_{W}\mathbf T\).`, q: R`固定相机同时看见夹爪和工件：\({}^{C}_{G}\mathbf T\) 是（平面）转 90°、原点 \((1,0)\)；\({}^{C}_{W}\mathbf T\) 是转 0°、原点 \((3,2)\)。夹爪想知道工件相对自己在哪，求 \({}^{G}_{W}\mathbf T\)。`, s: [R`走法 G→C→W：\({}^{G}_{W}\mathbf T=({}^{C}_{G}\mathbf T)^{-1}\,{}^{C}_{W}\mathbf T\)`, R`朝向：\(-90^\circ+0^\circ=-90^\circ\)`, R`位置：\(\mathbf R^{\top}(\,(3,2)-(1,0)\,)=\begin{bmatrix}0&1\\-1&0\end{bmatrix}\begin{bmatrix}2\\2\end{bmatrix}=(2,\,-2)\)`], a: R`工件在夹爪坐标系的 \((2,-2)\)，相对夹爪转了 \(-90^\circ\)` },
      { en: R`Someone computed \(\begin{bmatrix}0.8&-0.6&0&2\\0.6&0.8&0&1\\0&0&1&0\\0&0&0.1&1\end{bmatrix}\) and claims that it is the pose of a part. Point out what is wrong.`, q: R`有人算出 \(\begin{bmatrix}0.8&-0.6&0&2\\0.6&0.8&0&1\\0&0&1&0\\0&0&0.1&1\end{bmatrix}\)，说这是某个零件的位姿。指出错在哪里。`, s: ['检查左上角 3×3：列长 1、两两垂直、行列式 +1，没有问题', '检查最后一行：应该是 0 0 0 1，这里多了 0.1'], a: '最后一行不对。刚体变换的最后一行必须是 0 0 0 1，否则点的末尾数不再是 1。多半是连乘时算错了一项。' }
    ],
    summary: [
      { t: '齐次矩阵', d: '左上旋转、右上平移、最后一行 0 0 0 1', f: R`{}^{A}_{B}\mathbf T=\begin{bmatrix}\mathbf R&\mathbf t\\ \mathbf 0&1\end{bmatrix}` },
      { t: '点和方向', d: '点补 1，方向补 0', f: R`\mathbf R\mathbf p+\mathbf t\quad|\quad\mathbf R\mathbf v` },
      { t: '连乘', d: '相邻的下标和上标相消，顺序不能换', f: R`{}^{A}_{C}\mathbf T={}^{A}_{B}\mathbf T\,{}^{B}_{C}\mathbf T` },
      { t: '求逆', d: '旋转转置，平移先换轴再反号', f: R`\mathbf T^{-1}=\begin{bmatrix}\mathbf R^{\top}&-\mathbf R^{\top}\mathbf t\\ \mathbf 0&1\end{bmatrix}` },
      { t: '变换方程', d: '两条路终点相同，乘积相等；反着走就写逆', f: R`{}^{G}_{O}\mathbf T=({}^{0}_{G}\mathbf T)^{-1}\,{}^{0}_{C}\mathbf T\,{}^{C}_{O}\mathbf T` },
      { t: '三种读法', d: '位姿、换算读数、移动物体，算式相同', f: R`{}^{A}\mathbf p={}^{A}_{B}\mathbf T\,{}^{B}\mathbf p\quad|\quad\mathbf p_2=\mathbf T\mathbf p_1` }
    ],
    read: [
      { b: 'craig', s: '第 2 章 2.3–2.7 节', t: '读坐标变换、齐次矩阵的运算和变换方程' },
      { b: 'mr', s: '第 3 章 3.1、3.3 节', t: '先看平面刚体运动，再看齐次变换' }
    ]
  });
})();
