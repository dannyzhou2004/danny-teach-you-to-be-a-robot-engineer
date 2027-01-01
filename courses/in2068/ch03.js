/* IN2068 第 3 章：速度和力是两种量 */
(function () {
  const { fmt, clamp, seg, ease, rad, range, mul, T, inv, add, scale } = LA, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];

  /* 几种换坐标方式：新读数 = A × 旧读数 */
  const AS = { stretch: [[2, 0], [0, 1]], shear: [[1, 1], [0, 2]], turn: [[.866, .5], [-.5, .866]] };
  const AT = m => T(inv(m));          /* 力用的换算矩阵 A^{-T} */
  const conj = (m, M) => mul(mul(AT(m), M), inv(m));   /* 两个下标的量 */

  /* 两关节：滑轨 + 转动臂。末端速度 = d' + 0.5 θ'；dUnit = 一米等于多少个单位 */
  const jac = k => [1 / k, .5];
  const pinv1 = (J, x) => { const s = dot(J, J); return [J[0] * x / s, J[1] * x / s]; };
  const winv1 = (J, W, x) => { const a = [J[0] / W[0], J[1] / W[1]], s = dot(J, a); return [a[0] * x / s, a[1] * x / s]; };
  const UNIT = { 1: '米', 100: '厘米', 1000: '毫米' };

  /* 在旧坐标（米）里画，网格可换成新坐标的格子：新坐标 = A × 旧 */
  const grid2 = (g, A, o = {}) => {
    const B = inv(A);
    for (let i = -6; i <= 6; i++) {
      const p = mul(B, [i, -6]), q = mul(B, [i, 6]), r = mul(B, [-6, i]), s = mul(B, [6, i]);
      g.clip(() => { g.line(...p, ...q, { c: o.c || 'line', w: i === 0 ? 2.5 : 1, a: o.a || 1 }); g.line(...r, ...s, { c: o.c || 'line', w: i === 0 ? 2.5 : 1, a: o.a || 1 }); });
    }
  };

  RCI.chapter(3, {
    title: '速度和力是两种量', en: 'Vectors, Covectors and Tensors',
    intro: {
      need: '矩阵乘向量、矩阵的逆和转置。动能 ½mv²、功率 = 力 × 速度。忘了也没关系，用到时再算一遍。',
      goals: ['换坐标时分别写出速度和力的新读数', '用"功率不变"推出力的换算', '把惯量、刚度换到新坐标里', '解释为什么长度要指定度量', '说出普通伪逆依赖单位的原因和加权的解法']
    },
    steps: [
      {
        sec: 'A 换尺子', title: '同一支箭，两张读数',
        why: ['手的速度可以按底座坐标读，也可以按相机坐标读。', '后面所有公式要在不同坐标之间搬来搬去。', '日常：一杯水的位置，从桌子角量和从门口量数字不同｜工业现场：视觉给出像素误差，控制器要关节速度'],
        q: '箭头没动，换一套坐标，数字会怎样？',
        body: '蓝箭头是手的速度，它是空间里的一件事实。读数要先选坐标：量沿第一根轴走多少、第二根轴走多少。换一套轴（这里叫<b>新坐标</b>），读数跟着变，箭头纹丝不动。用公式说：旧读数 \\(\\mathbf v\\)、新读数 \\(\\mathbf v\'\\)，两者由换坐标的矩阵联系。切换坐标，看网格和读数。',
        bodyS: '同一段路，你说"往东三步往北一步"，朋友面朝房间对角线可能说"正前约 2.8 步、偏右约 1.4 步"。路还是那段路，说法换了。',
        one: '坐标换了读数变，那支箭不变。', next: '读数怎么从一套换到另一套？',
        scene: '2d', view: { x: [-3, 3], y: [-2.2, 2.8] },
        knobs: [{ type: 'chips', k: 'a', label: '新坐标', opts: [['stretch', '第一轴单位减半'], ['turn', '轴转 30°'], ['shear', '斜轴']], val: 'stretch' }],
        draw(g, s) {
          const A = AS[s.a], v = [1.5, 1];
          grid2(g, A, { c: 'gray', a: .45 }); g.arrow(0, 0, ...v, { c: 'blue', w: 6 });
          const w = mul(A, v);
          g.text(0, 2.55, `旧读数 ${vec(v, 2)}　新读数 ${vec(w, 2)}`, { bold: 1, fs: 17 });
        },
        info: s => `新坐标下的读数 = <b>${vec(mul(AS[s.a], [1.5, 1]))}</b>`
      },
      {
        sec: 'A 换尺子', title: '速度的换算规则',
        why: ['手算换坐标是考试常客。', '后面任务坐标与关节坐标之间就是这种换法。', '日常：米换成厘米，数字乘 100｜工业现场：图像像素速度换成相机坐标速度'],
        q: '新旧读数之间是什么关系？',
        body: '把换坐标写成：\\[\\mathbf v\'=\\mathbf A\\,\\mathbf v\\]\\(\\mathbf A\\) 是新读数用旧读数怎么算出来的那张表。例如米换厘米，\\(\\mathbf A=100\\,\\mathbf I\\)，速度数字乘 100。速度、位移都这样换，它们叫<b>向量</b>。拖蓝箭头和切换矩阵，看换算结果。',
        bodyS: '汇率表：旧读数乘上表格里的数，就得到新读数。速度、位移这类"往哪走多远"的量都照同一张表换。',
        one: '向量照 v′ = A v 换。', next: '力是不是也照这张表换？',
        ex: { q: '\\(\\mathbf A=\\begin{bmatrix}1&1\\\\0&2\\end{bmatrix}\\)，\\(\\mathbf v=(3,1)\\)。新读数？', s: ['第一行 \\(1\\times3+1\\times1\\)', '第二行 \\(0\\times3+2\\times1\\)'], a: '\\((4,2)\\)' },
        scene: '2d', view: { x: [-3, 3], y: [-2.2, 2.8] },
        knobs: [{ type: 'chips', k: 'a', label: '矩阵 A', opts: [['stretch', '拉伸'], ['shear', '剪切'], ['turn', '转动']], val: 'shear' }],
        init(s) { s.p = [1, .8]; },
        drag: '拖蓝点改速度',
        draw(g, s) {
          const A = AS[s.a], v = s.p, w = mul(A, v);
          grid2(g, A, { c: 'gray', a: .35 }); g.arrow(0, 0, ...v, { c: 'blue', w: 6 });
          g.handle('p', s.p, { min: [-2, -1.6], max: [2, 1.8] });
          g.text(0, 2.55, `v = ${vec(v, 2)}　v′ = A v = ${vec(w, 2)}`, { bold: 1, fs: 16 });
        },
        info: s => { const A = AS[s.a]; return `A = [${n2(A[0][0])}, ${n2(A[0][1])}; ${n2(A[1][0])}, ${n2(A[1][1])}]（分号分行）`; }
      },
      {
        sec: 'B 力相反', title: '改用厘米记长度',
        g: { q: '沿一根轨道施力 10 N。改用厘米计长度后，速度读数乘 100。力的读数要怎样变，功率才能和原来一样？', o: ['除以 100，变成 0.1', '乘以 100，变成 1000', '保持 10，力与长度无关'], a: 0, why: '功率 = 力 × 速度。速度数字放大 100 倍，力的数字必须缩小 100 倍，乘积才不变。' },
        why: ['力和速度总是成对出现，相乘得功率。', '单位一换，两者的数字要一起对上。', '日常：同一段路，用米量和用步子量｜工业现场：传感器用 N，程序里长度用毫米时要换算'],
        q: '力的读数在换单位后怎样变化？',
        body: '功率（单位时间做的功，单位瓦）是两个读数的乘积 \\(P=f\\,v\\)。它是一件实际发生的事，和用什么单位记无关。长度改用厘米：速度读数乘 100，所以力的读数必须除以 100，单位从 J/m 变成 J/cm。拖单位切换看两边功率。',
        bodyS: '一台电机每秒干的活是固定的。把长度换成更小的单位，"走得有多快"的数字变大，"每单位长度用多大劲"的数字就得相应变小。',
        one: '速度数字变大，力数字变小，功率不动。', next: '二维、任意矩阵时，力按什么规则换？',
        ex: { q: '力 40 N、速度 0.5 m/s。长度改用毫米后两个读数？', s: ['速度 \\(0.5\\times1000=500\\) mm/s', '力 \\(40/1000=0.04\\)（J/mm）', '功率 \\(0.04\\times500=20\\) W'], a: '500 和 0.04' },
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        knobs: [{ type: 'chips', k: 'u', label: '长度单位', opts: [[1, '米'], [100, '厘米'], [1000, '毫米']], val: 1 }],
        draw(g, s) {
          const k = +s.u, v = .5 * k, f = 10 / k;
          g.rect(.5, 3.2, 4, 1.8, { fill: 'blue', fa: .2, c: 'blue', w: 2, r: 10 }); g.text(2.5, 4.4, '速度读数', { c: 'blue', bold: 1 }); g.text(2.5, 3.65, `${neg(fmt(v, 0 + (v < 10 ? 1 : 0)))} ${k === 1 ? 'm' : k === 100 ? 'cm' : 'mm'}/s`, { bold: 1, fs: 24 });
          g.rect(5.5, 3.2, 4, 1.8, { fill: 'red', fa: .2, c: 'red', w: 2, r: 10 }); g.text(7.5, 4.4, '力读数', { c: 'red', bold: 1 }); g.text(7.5, 3.65, s.locked ? '?' : `${fmt(f, f < 1 ? 3 : 0)} J/${k === 1 ? 'm' : k === 100 ? 'cm' : 'mm'}`, { bold: 1, fs: 24 });
          g.text(5, 2.2, s.locked ? '功率要和米制时一样：10 N × 0.5 m/s' : `功率 = ${fmt(f, f < 1 ? 3 : 0)} × ${fmt(v, v < 10 ? 1 : 0)} = 5 W`, { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : `无论用什么单位，功率都是 <b>5 W</b>`
      },
      {
        sec: 'B 力相反', title: '功率不变是钥匙',
        why: ['这条规则决定了雅可比转置为什么把力搬回关节。', '考试常要求换力并验算功率。', '日常：换算货币时总额不能变｜工业现场：从工具坐标把力换到关节力矩'],
        q: '任意换坐标矩阵下，力怎么换？',
        body: '功率 \\(P=\\mathbf f^\\top\\mathbf v\\)（对应分量相乘再相加）在两套坐标里必须相同。代入 \\(\\mathbf v\'=\\mathbf A\\mathbf v\\)，要让 \\(\\mathbf f\'^\\top\\mathbf A\\mathbf v=\\mathbf f^\\top\\mathbf v\\) 对所有 \\(\\mathbf v\\) 成立，只能 \\[\\mathbf f\'=\\mathbf A^{-\\top}\\mathbf f\\]\\(\\mathbf A^{-\\top}\\) 是"求逆再转置"。力、力矩这类量叫<b>余向量</b>。切换矩阵看两边功率。',
        bodyS: '速度照汇率表正着换，力照"反着换"的表换。这样两个数一乘，结果和换之前完全一样。',
        hard: '由 \\(\\mathbf f\'^\\top\\mathbf A=\\mathbf f^\\top\\) 得 \\(\\mathbf A^\\top\\mathbf f\'=\\mathbf f\\)，两边左乘 \\((\\mathbf A^\\top)^{-1}=\\mathbf A^{-\\top}\\)。',
        one: '余向量照 f′ = A⁻ᵀ f 换，功率才不变。', next: '这两种量能不能画出来区分？',
        ex: { q: '\\(\\mathbf A=\\begin{bmatrix}1&1\\\\0&2\\end{bmatrix}\\)，\\(\\mathbf f=(2,4)\\)，\\(\\mathbf v=(3,1)\\)。求 \\(\\mathbf f\'\\) 并验功率。', s: ['\\(\\mathbf A^{-1}=\\begin{bmatrix}1&-0.5\\\\0&0.5\\end{bmatrix}\\)，转置 \\(\\begin{bmatrix}1&0\\\\-0.5&0.5\\end{bmatrix}\\)', '\\(\\mathbf f\'=(2,1)\\)，\\(\\mathbf v\'=(4,2)\\)', '\\(2\\times3+4\\times1=10\\)，\\(2\\times4+1\\times2=10\\)'], a: '\\((2,1)\\)，功率都是 10' },
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        knobs: [{ type: 'chips', k: 'a', label: '矩阵 A', opts: [['stretch', '拉伸'], ['shear', '剪切'], ['turn', '转动']], val: 'shear' }],
        draw(g, s) {
          const A = AS[s.a], f = [2, 4], v = [3, 1], w = mul(A, v), h = mul(AT(A), f);
          const row = (y, name, x, col) => { g.text(1.2, y, name, { c: col, bold: 1, fs: 18 }); g.text(4.6, y, vec(x[0]), { bold: 1, fs: 20 }); g.text(8, y, vec(x[1]), { bold: 1, fs: 20 }); };
          g.text(4.6, 5.3, '原坐标', { c: 'mut' }); g.text(8, 5.3, '新坐标', { c: 'mut' });
          row(4.3, '速度 v', [v, w], 'blue'); row(3.2, '力 f', [f, h], 'red');
          g.line(.4, 2.5, 9.6, 2.5, { c: 'line', w: 2 }); g.text(1.2, 1.6, '功率', { bold: 1, fs: 18 }); g.text(4.6, 1.6, n2(dot(f, v)), { bold: 1, fs: 24, c: 'gold' }); g.text(8, 1.6, n2(dot(h, w)), { bold: 1, fs: 24, c: 'gold' });
        },
        info: s => `验算：原坐标功率 ${n2(dot([2, 4], [3, 1]))} = 新坐标功率 ${n2(dot(mul(AT(AS[s.a]), [2, 4]), mul(AS[s.a], [3, 1])))}`
      },
      {
        sec: 'B 力相反', title: '力画成一叠平行线',
        why: ['向量画成箭头很自然，力却有另一种画法更准。', '这样一眼看出为什么两种量换法相反。', '日常：地形图上的等高线，越密坡越陡｜工业现场：把梯度和速度区分开'],
        q: '余向量长什么样？',
        body: '力 \\(\\mathbf f\\) 可以看成在平面上给每个速度打分：\\(\\mathbf f^\\top\\mathbf v\\)。分数相同的速度排成直线，各分数的直线组成一叠<b>等值线</b>。速度箭头穿过几条线，功率就是几瓦。力越大线越密。坐标改变时，箭头和线都是画面里的实物，穿过的条数不变。拖箭头和力的大小。',
        bodyS: '等高线：走一步穿过几条线，就升高了几米。力就是这种"线"，速度是"步子"，功率是穿过的条数。',
        one: '向量是箭头，余向量是一叠线，功率 = 穿过几条。', next: '惯量把速度变成动量，它怎么换？',
        scene: '2d', view: { x: [-3, 3], y: [-2.2, 2.6] },
        knobs: [{ k: 'fm', label: '力的大小（N）', min: 1, max: 4, step: .5, val: 2 }],
        init(s) { s.p = [1.6, .9]; },
        drag: '拖蓝点改速度',
        draw(g, s) {
          const d = [.8, .6], f = scale(d, s.fm), P = dot(f, s.p);
          g.clip(() => { for (let k = -12; k <= 12; k++) { const c = [d[0] * k / s.fm, d[1] * k / s.fm], t = [-d[1], d[0]]; g.line(c[0] - 5 * t[0], c[1] - 5 * t[1], c[0] + 5 * t[0], c[1] + 5 * t[1], { c: k === 0 ? 'mut' : 'red', w: k === 0 ? 2 : 1, a: .6 }); } });
          g.arrow(0, 0, ...s.p, { c: 'blue', w: 6 });
          g.handle('p', s.p, { min: [-2.2, -1.6], max: [2.2, 1.7] });
          g.text(0, 2.4, `穿过 ${n2(P, 1)} 条线，功率 ${n2(P, 1)} W`, { bold: 1, fs: 18 });
        },
        info: s => { const d = [.8, .6], f = scale(d, s.fm); return `f = ${vec(f)}，v = ${vec(s.p)}，f·v = <b>${n2(dot(f, s.p), 2)} W</b>`; }
      },
      {
        sec: 'C 两下标', title: '惯量怎么换',
        why: ['动能和惯性力都要用质量矩阵。', '手上惯量的换坐标是第 4 章的主题。', '日常：同一个箱子，用斤或公斤称数字不同｜工业现场：把关节惯量换到末端坐标'],
        g: { q: '把第一根轴的单位减半（速度第一个读数乘 2）。惯量矩阵左上角的读数会怎样？', o: ['跟着速度读数一起乘以 2', '变成原来数值的四分之一', '和力的读数一样除以 2'], a: 1, why: '动能里有两个速度读数，各乘了 2，惯量要乘 ¼ 才能抵消。力只和一个速度配对，所以只除以 2。' },
        q: '质量矩阵换坐标，该照哪张表？',
        body: '动能 \\(E=\\tfrac12\\mathbf v^\\top\\mathbf M\\mathbf v\\)（\\(\\mathbf M\\) 是<b>惯量矩阵</b>）是物理量，换坐标不变。代入 \\(\\mathbf v=\\mathbf A^{-1}\\mathbf v\'\\) 得 \\[\\mathbf M\'=\\mathbf A^{-\\top}\\mathbf M\\,\\mathbf A^{-1}\\]它有两个下标，两头各换一次。画面里椭圆是动能相同的全部速度，实物不随坐标变。切换 \\(\\mathbf A\\) 看矩阵数字变。',
        bodyS: '质量矩阵有两个"入口"：它要接两次速度才给出动能。换坐标时两个入口各要翻译一遍，所以公式里出现两次逆矩阵。',
        one: '惯量两头换：M′ = A⁻ᵀ M A⁻¹。', next: '刚度也有两个下标吗？',
        ex: { q: '\\(\\mathbf M=\\begin{bmatrix}4&0\\\\0&2\\end{bmatrix}\\)，\\(\\mathbf A=\\begin{bmatrix}1&1\\\\0&2\\end{bmatrix}\\)。求 \\(\\mathbf M\'\\)。', s: ['\\(\\mathbf A^{-1}=\\begin{bmatrix}1&-0.5\\\\0&0.5\\end{bmatrix}\\)', '\\(\\mathbf A^{-\\top}\\mathbf M=\\begin{bmatrix}4&0\\\\-2&1\\end{bmatrix}\\)', '再乘 \\(\\mathbf A^{-1}\\)'], a: '\\(\\begin{bmatrix}4&-2\\\\-2&1.5\\end{bmatrix}\\)' },
        scene: '2d', view: { x: [-3, 3], y: [-2.2, 3.2] },
        knobs: [{ type: 'chips', k: 'a', label: '矩阵 A', opts: [['stretch', '拉伸'], ['shear', '剪切'], ['turn', '转动']], val: 'stretch' }],
        draw(g, s) {
          const A = AS[s.a], M = [[4, 0], [0, 2]], Mn = conj(A, M), B = inv(A);
          grid2(g, A, { c: 'gray', a: .3 });
          const P = range(73, i => { const a = i * PI / 36, u = [Math.cos(a) * Math.sqrt(2 / 4), Math.sin(a) * Math.sqrt(2 / 2)]; return u; }); g.path(P, { c: 'purple', w: 4 });
          g.text(1.1, -.95, '动能 1 J 的全部速度', { c: 'purple', fs: 13 });
          if (s.locked) { g.text(0, 2.9, 'M = [4, 0; 0, 2]　换坐标后左上角是多少？', { bold: 1, fs: 16 }); return; }
          g.text(0, 2.9, `M′ = [${n2(Mn[0][0])}, ${n2(Mn[0][1])}; ${n2(Mn[1][0])}, ${n2(Mn[1][1])}]`, { bold: 1, fs: 17 });
          const v = [.5, .5], w = mul(A, v); g.arrow(0, 0, ...v, { c: 'blue', w: 4 });
          g.text(0, 2.45, `同一个速度：½vᵀMv = ${n2(.5 * dot(v, mul(M, v)), 3)}，新坐标算 ${n2(.5 * dot(w, mul(Mn, w)), 3)} J`, { fs: 13 });
        },
        info: s => s.locked ? '' : `M′ 的对角元在换坐标后 ${s.a === 'stretch' ? '第一个变为原来的 1/4' : '按矩阵重新分配'}`
      },
      {
        sec: 'C 两下标', title: '刚度和张量这个名字',
        why: ['第 5 章要在手上装一个虚拟弹簧。', '考试会要求把刚度换到别的坐标。', '日常：床垫按下同样深度，不同单位下"劲"的数字不同｜工业现场：装配时在工具坐标里设刚度'],
        q: '刚度把位移变成力，它怎么换？',
        body: '刚度 \\(\\mathbf K\\) 满足 \\(\\mathbf f=\\mathbf K\\mathbf x\\)：输入向量、输出余向量。弹簧能量 \\(\\tfrac12\\mathbf x^\\top\\mathbf K\\mathbf x\\) 不随坐标变，于是和惯量一样 \\(\\mathbf K\'=\\mathbf A^{-\\top}\\mathbf K\\mathbf A^{-1}\\)。这类"按固定规则随坐标变的多下标数表"叫<b>张量</b>（tensor）；向量、余向量是一个下标的张量。切换长度单位看刚度数字。',
        bodyS: '弹簧手感是同一个，单位换了，记下来的"每拉长一单位要多大劲"却要改两次：长度单位影响输入，也影响力的单位。',
        one: 'K 与 M 同一规则；按此规则变的数表叫张量。', next: '"这个位移有多长"，为什么还要指定一把尺子？',
        ex: { q: '\\(\\mathbf K=200\\,\\mathbf I\\) N/m。改用厘米，\\(\\mathbf K\'\\) 多少？', s: ['\\(\\mathbf A=100\\,\\mathbf I\\)', '\\(\\mathbf K\'=200/100^2\\)'], a: '\\(0.02\\,\\mathbf I\\)（J/cm²）' },
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        knobs: [{ type: 'chips', k: 'u', label: '长度单位', opts: [[1, '米'], [100, '厘米'], [1000, '毫米']], val: 1 }, { k: 'x', label: '弹簧拉长（米）', min: .05, max: .5, step: .05, val: .2 }],
        draw(g, s) {
          const k = +s.u, K = 200 / (k * k), x = s.x * k, f = K * x, E = .5 * K * x * x, un = k === 1 ? 'm' : k === 100 ? 'cm' : 'mm';
          const len = 1.5 + s.x * 8, x0 = 1.2, P = [[x0, 4.3], ...range(12, i => [x0 + len * (i + 1.5) / 14, 4.3 + (i % 2 ? .28 : -.28)]), [x0 + len, 4.3]];
          g.line(x0, 3.6, x0, 5, { c: 'ink', w: 4 }); g.path(P, { c: 'gray', w: 2.5 }); g.rect(x0 + len, 3.9, .8, .8, { fill: 'blue', fa: .8, c: 'blue', r: 4 });
          g.text(5, 3.2, `刚度读数 K = ${n2(K, k === 1 ? 0 : k === 100 ? 3 : 4)} J/${un}²`, { bold: 1, fs: 18 });
          g.text(5, 2.4, `位移读数 x = ${n2(x, k === 1 ? 2 : 0)} ${un}　力读数 = ${n2(f, k === 1 ? 1 : k === 100 ? 2 : 3)}`, { bold: 1, fs: 16 });
          g.text(5, 1.4, `能量 ½Kx² = ${n2(E, 3)} J（换单位不变）`, { bold: 1, fs: 18, c: 'gold' });
        },
        info: s => `能量始终是 <b>${n2(.5 * 200 * s.x * s.x, 3)} J</b>`
      },
      {
        sec: 'D 长与逆', title: '"多长"要先有尺子',
        why: ['关节里有滑动和转动两种，单位混在一起。', '后面挑"最小的"运动全靠一个长度定义。', '日常：3 米加 2 小时没法相加｜工业现场：机械臂含直线轴和旋转轴时要给权重'],
        q: '一步走了 (0.3 m, 0.4 rad)，它有多长？',
        body: '米和弧度不能直接相加平方。先选一个<b>度量</b> \\(\\mathbf G\\)（正定矩阵：任何非零向量 \\(\\mathbf v\\) 代进 \\(\\mathbf v^\\top\\mathbf G\\mathbf v\\) 都得正数），长度定义为 \\[\\lVert\\mathbf v\\rVert=\\sqrt{\\mathbf v^\\top\\mathbf G\\,\\mathbf v}\\]若取 \\(\\mathbf G=\\mathbf I\\)，改用厘米后同一步的长度就变了。度量是规则的一部分，要跟着坐标一起换（和 \\(\\mathbf M\\) 同一规则）。切换单位看长度。',
        bodyS: '问"从家到学校多远"要先说按步数还是按分钟。不同尺子给不同答案，尺子本身要选好，而不是默认。',
        one: '长度靠度量定义，单位换了尺子也要换。', next: '挑"最短"的关节运动时，单位会不会影响答案？',
        ex: { q: '\\(\\mathbf v=(0.3,0.4)\\)，\\(\\mathbf G=\\mathbf I\\)。米制下长度？改用厘米、仍取 \\(\\mathbf G=\\mathbf I\\)？', s: ['米：\\(\\sqrt{0.09+0.16}=0.5\\)', '厘米：\\(\\sqrt{30^2+0.4^2}\\approx30.003\\)'], a: '0.5 和约 30.0' },
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        knobs: [{ type: 'chips', k: 'u', label: '滑动单位', opts: [[1, '米'], [100, '厘米']], val: 1 }, { type: 'chips', k: 'g', label: '度量', opts: [['I', 'G = I'], ['W', '跟着单位换']], val: 'I' }],
        draw(g, s) {
          const k = +s.u, v = [.3 * k, .4], G = s.g === 'W' ? [1 / (k * k), 1] : [1, 1], len = Math.sqrt(G[0] * v[0] * v[0] + G[1] * v[1] * v[1]);
          g.text(5, 4.8, `v = (${n2(v[0], k === 1 ? 2 : 0)} ${k === 1 ? 'm' : 'cm'}, 0.4 rad)`, { bold: 1, fs: 22 });
          const w = Math.min(8.6, len / .5 * 2.2); g.rect(.7, 2.6, w, .7, { fill: s.g === 'W' ? 'green' : 'red', fa: .5, c: s.g === 'W' ? 'green' : 'red', r: 4 });
          g.text(5, 1.6, `长度 = ${n2(len, len > 5 ? 1 : 3)}${len / .5 * 2.2 > 8.6 ? '（条超出画面）' : ''}`, { bold: 1, fs: 20 });
        },
        info: s => s.g === 'W' ? '度量跟着换：长度不变' : '固定用 G = I：换单位长度就变'
      },
      {
        sec: 'D 长与逆', title: '滑轨改用厘米记',
        g: { q: '手要以 1 m/s 前进，可靠滑轨和转臂两处一起出力。用普通伪逆挑"读数最短"的动法。滑轨改记厘米后，实际动作会怎样？', o: ['实际动作变成另一种', '实际动作跟原先一样', '只是整体放大 100 倍'], a: 0, why: '"读数最短"把米和弧度直接相加。单位换了，两个分量的代价比例变了，选出的物理动作也就变了。' },
        why: ['冗余时要在无穷多解里挑一个。', '很多程序默认就用这种挑法。', '日常：两个人分担一件活，分法要有个标准｜工业现场：带直线轴的机械臂'],
        q: '普通伪逆给的解，和单位选择有关吗？',
        body: '手的速度 \\(\\dot x=\\dot d+0.5\\,\\dot\\theta\\)（\\(\\dot d\\) 滑轨速度、\\(\\dot\\theta\\) 转臂角速度、臂长 0.5 m）。这个式子只在画面的姿势成立：转臂竖直向上，\\(\\dot\\theta\\) 以顺时针为正。雅可比 \\(\\mathbf J=[1,\\ 0.5]\\)。<b>普通伪逆</b> \\(\\dot{\\mathbf q}=\\mathbf J^\\top(\\mathbf J\\mathbf J^\\top)^{-1}\\dot x\\) 挑分量平方和最小的解。换单位时 \\(\\mathbf J\\) 的第一个数变了，解也变。切换单位，看右边的"实际动作"。',
        bodyS: '两个人一起抬桌子，规则是"各自出力数字的平方加起来最小"。把一个人的力改用另一种单位记，数字大小变了，分工就变了。',
        one: '普通伪逆的答案依赖你用的单位。', next: '换一个尺子，让结果不再依赖单位？',
        ex: { q: '目标 \\(\\dot x=1\\)。米制时解？', s: ['\\(\\mathbf J\\mathbf J^\\top=1+0.25=1.25\\)', '\\(\\dot{\\mathbf q}=(1,0.5)/1.25\\)'], a: '\\((0.8\\ \\text{m/s},\\ 0.4\\ \\text{rad/s})\\)' },
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        knobs: [{ type: 'chips', k: 'u', label: '滑轨单位', opts: [[1, '米'], [100, '厘米'], [1000, '毫米']], val: 1 }],
        draw(g, s) {
          const k = s.locked ? 1 : +s.u, q = pinv1(jac(k), 1), dm = q[0] / k, th = q[1];
          g.text(5, 5.3, s.locked ? '滑轨 + 转臂，两处一起让手前进' : `解读数 (${n2(q[0], k === 1 ? 3 : 2)}, ${n2(th, 3)})`, { bold: 1, fs: 18 });
          g.line(.5, 2.2, 9.5, 2.2, { c: 'mut', w: 4 }); const x = 3 + (s.locked ? 0 : dm); g.rect(x - .5, 2.2, 1, .5, { fill: 'gray', fa: .5, c: 'gray', r: 3 });
          const a = rad(90), e = [x + 2 * Math.cos(a), 2.7 + 2 * Math.sin(a)]; LIB_in2068.chain(g, [[x, 2.7], e], { w: 9 }); g.dot(...e, { r: 8, c: 'red' });
          if (s.locked) return;
          g.bars(1.1, .25, 3.2, 1.3, [Math.abs(dm), Math.abs(th)], { labels: ['滑轨 m/s', '转臂 rad/s'], max: 2.1, c: i => ['blue', 'gold'][i] });
          g.text(7.2, 1.3, `实际动作\n滑轨 ${n2(dm, 4)} m/s\n转臂 ${n2(th, 3)} rad/s`, { bold: 1, fs: 15 });
        },
        info: s => { if (s.locked) return ''; const k = +s.u, q = pinv1(jac(k), 1); return `单位${UNIT[k]}：滑轨实际 <b>${n2(q[0] / k, 4)} m/s</b>，转臂 <b>${n2(q[1], 3)} rad/s</b>`; }
      },
      {
        sec: 'D 长与逆', title: '用动能当尺子',
        why: ['物理量本身带着不依赖单位的尺子。', '冗余控制里常用它，第 6、7 章还会遇到。', '日常：按花费的力气分工比按数字大小合理｜工业现场：让重的关节少动'],
        q: '怎么挑，结果才和单位无关？',
        body: '用惯量 \\(\\mathbf W\\) 当度量：挑动能 \\(\\tfrac12\\dot{\\mathbf q}^\\top\\mathbf W\\dot{\\mathbf q}\\) 最小的解\\[\\dot{\\mathbf q}=\\mathbf W^{-1}\\mathbf J^\\top(\\mathbf J\\mathbf W^{-1}\\mathbf J^\\top)^{-1}\\dot x\\]这叫<b>加权伪逆</b>。换单位时 \\(\\mathbf W\\) 按张量规则跟着换，正好抵消 \\(\\mathbf J\\) 的变化。滑轨质量 2 kg、转臂转动惯量 0.5 kg·m²。切换单位。',
        bodyS: '分工的尺子换成"实际要花的动能"。力气是真实的，和你拿什么单位记账无关，分法自然也不变。',
        hard: '设新坐标 \\(\\dot{\\mathbf q}\'=\\mathbf D\\dot{\\mathbf q}\\)，则 \\(\\mathbf J\'=\\mathbf J\\mathbf D^{-1}\\)，\\(\\mathbf W\'=\\mathbf D^{-\\top}\\mathbf W\\mathbf D^{-1}\\)。代入公式得 \\(\\dot{\\mathbf q}\'=\\mathbf D\\dot{\\mathbf q}\\)：物理上同一个动作。',
        one: '以惯量为度量的伪逆，换单位结果不变。', next: '这些换算搬到手上，手上的质量是什么样？下一章。',
        ex: { q: '接上题：\\(\\mathbf W=\\mathrm{diag}(2,0.5)\\)，米制下加权解？', s: ['\\(\\mathbf W^{-1}\\mathbf J^\\top=(0.5,\\ 1)\\)', '\\(\\mathbf J\\mathbf W^{-1}\\mathbf J^\\top=0.5+0.5=1\\)'], a: '\\((0.5\\ \\text{m/s},\\ 1\\ \\text{rad/s})\\)' },
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        knobs: [{ type: 'chips', k: 'u', label: '滑轨单位', opts: [[1, '米'], [100, '厘米'], [1000, '毫米']], val: 100 }],
        draw(g, s) {
          const k = +s.u, q = pinv1(jac(k), 1), w = winv1(jac(k), [2 / (k * k), .5], 1);
          g.text(2.5, 5.4, '普通伪逆', { c: 'red', bold: 1, fs: 18 }); g.text(7.5, 5.4, '加权伪逆', { c: 'green', bold: 1, fs: 18 });
          g.bars(.6, 1.6, 3.6, 3, [q[0] / k, q[1]], { labels: ['滑轨 m/s', '转臂'], max: 2.1, c: () => 'red', vals: false });
          g.bars(5.6, 1.6, 3.6, 3, [w[0] / k, w[1]], { labels: ['滑轨 m/s', '转臂'], max: 2.1, c: () => 'green', vals: false });
          g.text(2.4, .9, `${n2(q[0] / k, 4)} ,  ${n2(q[1], 3)}`, { bold: 1 }); g.text(7.4, .9, `${n2(w[0] / k, 4)} ,  ${n2(w[1], 3)}`, { bold: 1 });
        },
        info: s => { const k = +s.u, w = winv1(jac(k), [2 / (k * k), .5], 1); return `${UNIT[k]}制下加权解换回国际单位：<b>(${n2(w[0] / k, 3)} m/s, ${n2(w[1], 3)} rad/s)</b>，与米制相同`; }
      }
    ],
    quiz: [
      { q: '把长度单位从米换成厘米，同一个力的读数（单位 J/长度）怎样变？', o: ['缩小到原来的百分之一', '放大到原来的 100 倍', '跟选什么长度单位没关系', '放大到原来的 1 万倍'], a: 0, e: '力按 f′ = A⁻ᵀ f 换，A = 100 I，所以除以 100。速度才乘 100。' },
      { q: '对任意可逆矩阵 \\(\\mathbf A\\)，换坐标 \\(\\mathbf v\'=\\mathbf A\\mathbf v\\) 时，哪个量保持不变？', o: ['速度分量的平方和', '力分量的平方和', '雅可比矩阵里的每个元素', '力与速度相乘得到的功率'], a: 3, e: '功率是物理量。分量平方和会随单位改变，雅可比的元素也随单位改变。' },
      { q: '惯量矩阵换坐标的公式为什么含两个 \\(\\mathbf A^{-1}\\)？', o: ['因为质量总是正数，要先开方再平方', '因为动能里力和速度要各算一遍功', '因为它有两个下标，两头各换一次', '因为坐标轴有两根，需要分别换算'], a: 2, e: '动能是速度的二次型，两个速度都要从新坐标换回旧坐标，所以出现两次。与坐标轴根数无关。' },
      { q: '下面哪个量按余向量规则换？', o: ['手的线速度', '手走过的位移', '手上受到的力', '各关节角的变化量'], a: 2, e: '力和速度配对得功率，是余向量。位移、速度、关节角变化量都是向量。' },
      { q: '普通伪逆的解为什么随单位改变？', o: ['因为矩阵求逆在换单位后数值不稳定', '因为它把不同单位的分量直接平方相加', '因为雅可比矩阵在换单位后不再满秩', '因为功率在换单位以后不再保持不变'], a: 1, e: '"最短"依赖度量；G = I 时米和弧度被当作同一种量相加，换单位改变了比例。功率本身依然不变。' },
      { q: '等值线画法中，一个力的力线越密表示什么？', o: ['力越小', '速度越快', '功率为零', '力越大'], a: 3, e: '每穿过一条线记 1 W；线密意味着同样大小的速度能穿过更多线，所以力更大。' }
    ],
    drills: [
      { q: '\\(\\mathbf A=\\begin{bmatrix}2&1\\\\0&1\\end{bmatrix}\\)，\\(\\mathbf v=(1,2)\\) m/s，\\(\\mathbf f=(6,4)\\) N。求 \\(\\mathbf v\',\\mathbf f\'\\)，并验算功率。', en: 'Given A = [[2,1],[0,1]] with v′ = A v, velocity v = (1,2) and force f = (6,4). Find v′ and f′ and check that the power is unchanged.', s: ['\\(\\mathbf v\'=\\mathbf A\\mathbf v=(4,2)\\)', '\\(\\mathbf A^{-1}=\\begin{bmatrix}0.5&-0.5\\\\0&1\\end{bmatrix}\\)，转置得 \\(\\mathbf A^{-\\top}=\\begin{bmatrix}0.5&0\\\\-0.5&1\\end{bmatrix}\\)', '\\(\\mathbf f\'=(3,1)\\)', '\\(6\\times1+4\\times2=14\\)，\\(3\\times4+1\\times2=14\\)'], a: '\\(\\mathbf v\'=(4,2)\\)，\\(\\mathbf f\'=(3,1)\\)，功率都是 14 W' },
      { q: '同样的 \\(\\mathbf A\\)，惯量 \\(\\mathbf M=\\mathrm{diag}(2,3)\\)。求 \\(\\mathbf M\'\\)，并用 \\(\\mathbf v=(1,2)\\) 验证动能。', en: 'With A = [[2,1],[0,1]] and inertia M = diag(2,3), find M′ and verify the kinetic energy for v = (1,2).', s: ['\\(\\mathbf M\'=\\mathbf A^{-\\top}\\mathbf M\\mathbf A^{-1}\\)', '\\(\\mathbf A^{-\\top}\\mathbf M=\\begin{bmatrix}1&0\\\\-1&3\\end{bmatrix}\\)，再右乘 \\(\\mathbf A^{-1}\\)', '\\(\\mathbf M\'=\\begin{bmatrix}0.5&-0.5\\\\-0.5&3.5\\end{bmatrix}\\)', '\\(\\tfrac12\\mathbf v\'^\\top\\mathbf M\'\\mathbf v\'=\\tfrac12\\cdot14=7\\)，原坐标 \\(\\tfrac12(2+12)=7\\)'], a: '动能都是 7 J' },
      { q: '两关节让手以 2 m/s 前进：\\(\\mathbf J=[1,\\ 0.4]\\)，惯量 \\(\\mathbf W=\\mathrm{diag}(4,0.64)\\)（米、弧度）。求加权伪逆解。', en: 'A two-joint system has J = [1, 0.4] and inertia W = diag(4, 0.64) (metres, radians). The hand must move at 2 m/s. Compute the inertia-weighted pseudo-inverse solution.', s: ['\\(\\mathbf W^{-1}\\mathbf J^\\top=(0.25,\\ 0.625)\\)', '\\(\\mathbf J\\mathbf W^{-1}\\mathbf J^\\top=0.25+0.25=0.5\\)', '\\(\\dot{\\mathbf q}=(0.25,0.625)\\times2/0.5\\)'], a: '\\((1\\ \\text{m/s},\\ 2.5\\ \\text{rad/s})\\)' }
    ],
    summary: [
      { t: '向量', d: '速度、位移照 A 换', f: '\\mathbf v\'=\\mathbf A\\mathbf v' },
      { t: '余向量', d: '力照反的表换，功率不变', f: '\\mathbf f\'=\\mathbf A^{-\\top}\\mathbf f' },
      { t: '两个下标', d: '惯量、刚度两头换', f: '\\mathbf M\'=\\mathbf A^{-\\top}\\mathbf M\\mathbf A^{-1}' },
      { t: '长度', d: '需要度量', f: '\\lVert\\mathbf v\\rVert^2=\\mathbf v^\\top\\mathbf G\\mathbf v' },
      { t: '加权伪逆', d: '以惯量为度量，与单位无关', f: '\\mathbf W^{-1}\\mathbf J^\\top(\\mathbf J\\mathbf W^{-1}\\mathbf J^\\top)^{-1}' }
    ],
    read: [
      { b: 'frankel', s: '按索引查 covector、tensor', t: '从微分几何角度讲向量和余向量，选读' },
      { b: 'mls', s: '第 3 章（Manipulator Kinematics）', t: '看雅可比怎样搬运速度，力与力矩的配对' }
    ]
  });
})();
