/* IN2067 第 3 章：DH 参数（Craig 改进约定，全课统一）。四个数 → 平面臂填表 → 空间臂贴坐标系 → 检查 */
(function () {
  const { rotx, roty, rotz, mul, rt, pt, I, fmt, seg, rad, dhc, dh, chain, add, scale, lerp } = LA, PI = Math.PI, L = LIB_in2067, deg = L.deg;
  /* 一根关节轴：长细杆 + 短粗轴承 */
  const axis = (w, T, o = {}) => { const g = w.group(); w.cyl([0, 0, -(o.lo || .8)], [0, 0, o.hi || .8], .012, { c: o.c || 'orange', in: g }); w.cyl([0, 0, -.13], [0, 0, .13], .1, { c: o.c || 'orange', in: g, op: o.op || .9 }); return g.set(T); };
  /* 空间 3R：腰（竖）+ 肩、肘（水平）。b = 肩部前移，表的顺序 (α, a, d, θ) */
  const tab3 = (q, p) => [[0, 0, p.h, rad(q[0])], [PI / 2, p.b, 0, rad(q[1])], [0, p.l2, 0, rad(q[2])], [0, p.l3, 0, 0]], Ts = T => chain(T.map(r => dhc(...r)));
  const P3 = { h: .5, b: .15, l2: .6, l3: .5 };
  const HEAD = L.DH;

  RCI.chapter(3, {
    title: 'DH 参数', en: 'Denavit–Hartenberg Parameters',
    intro: { need: R`第 2 章：齐次矩阵连乘；先移后转写成 \(\mathrm{Trans}\cdot\mathrm{Rot}\)，绕自身轴的新动作写在右边。`, goals: ['说出每个 DH 参数量的是哪一段、绕哪根轴', '按五个固定步骤给机械臂的每根连杆贴坐标系', '给平面臂、带移动关节的臂、带偏置的空间臂填出 DH 表', '处理两轴平行、两轴相交这两种特殊情形', '分清改进 DH（Craig）和标准 DH，不把两张表混着用'] },
    steps: [
      {
        sec: 'A 几个数', title: '描述一节手臂，要几个数',
        g: { q: '一般情况下，描述一个坐标系相对另一个要 6 个数（3 个位置 + 3 个朝向）。机械臂相邻两节之间，最少几个数就够？', o: ['必须 6 个', '4 个', '1 个，就是关节角'], a: 1, why: '坐标系贴在哪里是我们自己定的。规定 z 沿关节轴、x 沿两轴的公垂线，就用掉了 2 个自由度，剩 4 个数。其中 3 个造好就不变，只有 1 个随关节运动。' },
        why: ['上一章每个变换都要写 12 个数，六轴臂就是 72 个，既难写又难检查。', '定下统一的贴法，一张小表就能写完整台机器人。', '日常：身份证号有固定编排规则，谁写出来都一样｜工业现场：机器人手册、仿真模型、标定软件里，都能见到一张 DH 参数表'],
        q: '描述相邻两节手臂的关系，到底需要几个数？',
        body: R`橙色的是相邻两根关节轴，它们在空间里可以既不平行也不相交。如果坐标系随便贴，就需要 6 个数。DH 的办法是<b>给贴法立规矩</b>：<br>• \(\hat{\mathbf z}\) 必须躺在关节轴上；<br>• \(\hat{\mathbf x}\) 必须沿着两根轴的<b>公垂线</b>（同时垂直于两根轴的那条最短线段）。<br>两条规矩各消掉一个多余的数，6 个变成 <b>4 个</b>：两个描述连杆的形状，两个描述关节的位置。`,
        bodyS: '两根筷子悬在空中，一根竖着一根斜着。要说清楚它们的关系，不用写 6 个数，只要问：<br>离得<b>最近</b>处有多远？<b>歪</b>了多少度？再加上"沿筷子<b>滑</b>多少、绕筷子<b>转</b>多少"。<br>红线就是最近的那一段。切到"按 DH 贴"，坐标系就吸附到红线的端点上。',
        one: 'z 沿关节轴，x 沿公垂线：6 个数省成 4 个。', next: '先看连杆的两个数：最近距离和歪的角度。',
        hard: R`为什么正好少 2 个？相邻两个坐标系的 \(\hat{\mathbf x}_{i-1}\) 与 \(\hat{\mathbf z}_i\) 要满足两个条件：① \(\hat{\mathbf x}_{i-1}\perp\hat{\mathbf z}_i\)；② 直线 \(\hat{\mathbf x}_{i-1}\) 与轴 \(\hat{\mathbf z}_i\) <b>相交</b>。每个条件是一个标量等式，各减少一个自由度：\(6-2=4\)。`,
        scene: '3d', cam: { target: [.7, 0, .25], r: 4.2, th: -1.1, ph: .32 },
        knobs: [{ type: 'chips', k: 'm', label: '坐标系', opts: [['free', '随便贴'], ['dh', '按 DH 贴']], val: 'dh' }],
        build(w, s) {
          w.ground({ size: 4, step: .5, z: -.85 }); s.A = I(4); s.B0 = dhc(rad(50), 1.4, 0, 0); axis(w, s.A); axis(w, s.B0); w.label('a1', '轴 i−1', [0, 0, .95], 'gold'); w.label('a2', '轴 i', pt(s.B0, [0, 0, .95]), 'gold');
          s.r = w.cyl([0, 0, 0], [1.4, 0, 0], .03, { c: 'red' }); w.label('cp', '公垂线（最近距离）', [.7, 0, .06], 'red'); w.frame(s.A, .5, { r: .02 });
          s.Bd = s.B0; s.Bf = rt(mul(rotz(1.1), roty(.5), rotx(-.7)), [1.75, .55, .6]); s.f = w.frame(s.Bf, .5, { r: .02 }); s.lab = w.label('n', '', [0, 0, 0], 'dark'); s.k = 0; s.ln = w.arrow([0, 0, 0], LA.t(s.Bf), { c: 'gold', r: .012 });
        },
        tick(w, s, t, dt) { s.k += ((s.m === 'dh' && !s.locked ? 1 : 0) - s.k) * (1 - Math.exp(-dt * 4)); const w0 = LA.logSO3(mul(LA.T(LA.R(s.Bf)), LA.R(s.Bd))), Q = mul(LA.R(s.Bf), LA.expSO3(scale(w0, s.k))), p = lerp(LA.t(s.Bf), LA.t(s.Bd), s.k), T = rt(Q, p); s.f.set(T); s.ln.set([0, 0, 0], p).show(s.k < .6); s.lab.set(s.k > .5 ? '4 个数：a、α、d、θ' : '现在要 6 个数').at(add(p, [.1, 0, -.42])); }
      },
      {
        sec: 'A 几个数', title: '连杆的形状：a 和 α',
        why: ['上一步说连杆的形状用两个数，这里看是哪两个。', '这两个数由铸造和加工决定，造好就不再变。', '日常：量一把折尺中间那一截，只要问两个转轴隔多远、有没有拧着｜工业现场：换一根加长臂，表里只改一个 a'],
        q: '一根连杆的形状，用哪两个数说清楚？',
        body: R`一根连杆的两头各有一根关节轴，它负责保持这两根轴的相对关系：<br><b>连杆长度</b> \(a_{i-1}\)：两根轴之间公垂线的长度，<b>沿 \(\hat{\mathbf x}_{i-1}\) 量</b>。<br><b>连杆扭角</b> \(\alpha_{i-1}\)：从 \(\hat{\mathbf z}_{i-1}\) 转到 \(\hat{\mathbf z}_i\) 的角度，<b>绕 \(\hat{\mathbf x}_{i-1}\) 转</b>，按右手定则定正负。<br>两个数都是常数。最常见的取值：\(\alpha=0\)（两轴平行）和 \(\pm90^\circ\)（两轴垂直）。`,
        bodyS: '手里拿一根羊肉串，两头各插一根竹签。<br><b>a</b> 是两根竹签隔多远；<b>α</b> 是把后一根竹签拧歪了多少度。<br>拖动滑块：只改 a，后一根轴平移着拉远（方向不变）；只改 α，轴在原地拧。肉串做好以后，这两个数就不会再变。',
        one: R`\(a_{i-1}\) 是轴间距离，\(\alpha_{i-1}\) 是轴间扭角，都沿着 / 绕着 \(\hat{\mathbf x}_{i-1}\)。`, next: '连杆的形状有了，关节连在哪、转了多少又怎么写？',
        mis: '连杆长度就是零件的实际长度——弯弯曲曲的铸件也只看两根轴之间的最短距离，和外形无关。',
        scene: '3d', cam: { target: [.6, 0, .1], r: 3.6, th: -1.15, ph: .35 },
        knobs: [{ k: 'a', label: R`\(a_{i-1}\)`, min: 0, max: 1.6, step: .05, val: 1.1 }, { k: 'al', label: R`\(\alpha_{i-1}\)`, min: -180, max: 180, step: 5, val: 60, fmt: deg }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -.85 }); axis(w, I(4)); w.frame(I(4), .55, { r: .02 }); w.label('z', R`\(\hat{\mathbf z}_{i-1}\)`, [0, 0, .85], 'blue'); s.lx = w.label('x', R`\(\hat{\mathbf x}_{i-1}\)`, [0, 0, 0], 'red'); s.ax = axis(w, I(4)); s.lz = w.label('zi', R`\(\hat{\mathbf z}_i\)`, [0, 0, 0], 'blue'); s.link = w.box([0, 0, 0], [1, .16, .1], { c: 'blue', op: .5 }); s.la = w.label('a', R`\(a_{i-1}\)`, [0, 0, 0], 'red'); s.gh = w.line([[0, 0, 0], [0, 0, 1]], { c: 'mut', r: .008 }); s.arc = w.line([[0, 0, 0], [0, 0, 1]], { c: 'purple', r: .014 }); s.lal = w.label('al', R`\(\alpha_{i-1}\)`, [0, 0, 0], 'dark'); s.zi = w.arrow([0, 0, 0], [0, 0, 1], { c: 'blue', r: .02 }); },
        tick(w, s) { const a = s.a, al = rad(s.al), d = [0, -Math.sin(al), Math.cos(al)], o = [a, 0, 0]; s.ax.set(rt(rotx(al), o)); s.link.show(a > .02).at([a / 2, 0, 0]).scale.x = Math.max(a, .001); s.zi.set(o, add(o, d, .55)); s.lz.at(add(o, d, .88)); s.lx.at([Math.max(a, .55) + .22, 0, 0]); s.la.at([a / 2, 0, .02]); s.gh.set([o, add(o, [0, 0, .7])]); s.arc.set(LA.range(25, i => { const u = al * i / 24; return [a, -.42 * Math.sin(u), .42 * Math.cos(u)]; })); s.lal.at([a, -.5 * Math.sin(al / 2), .5 * Math.cos(al / 2)]); },
        info: s => `\\(a_{i-1}=${fmt(s.a)}\\)，\\(\\alpha_{i-1}=${s.al}^\\circ\\)　两轴：<b>${s.al % 180 === 0 ? '平行' : Math.abs(s.al) === 90 ? '垂直' : '斜着'}${s.a < .01 ? (s.al % 180 === 0 ? '且重合' : '并且相交') : ''}</b>`
      },
      {
        sec: 'A 几个数', title: '关节的位置：d 和 θ',
        q: '两根连杆在同一根轴上接起来，还要哪两个数？',
        why: ['上一步的 a、α 只管一根连杆自己的形状，没说两根连杆怎么接。', 'd 和 θ 说清楚后一节在轴上滑到哪、转到哪。其中一个就是关节变量。', '日常：旋转楼梯，每一级比上一级高多少（d）、转多少（θ）｜工业现场：转动关节的 θ 由编码器读出来，直线滑台的 d 由光栅尺读出来'],
        body: R`在关节轴 \(\hat{\mathbf z}_i\) 上，有两条公垂线碰过来：前一节的 \(\hat{\mathbf x}_{i-1}\) 和后一节的 \(\hat{\mathbf x}_i\)。<br><b>连杆偏距</b> \(d_i\)：从 \(\hat{\mathbf x}_{i-1}\) 到 \(\hat{\mathbf x}_i\)，<b>沿 \(\hat{\mathbf z}_i\)</b> 量的距离。<br><b>关节角</b> \(\theta_i\)：从 \(\hat{\mathbf x}_{i-1}\) 到 \(\hat{\mathbf x}_i\)，<b>绕 \(\hat{\mathbf z}_i\)</b> 转的角度。<br><b>转动关节</b>（revolute，R）：\(\theta_i\) 是变量，\(d_i\) 是常数。<b>移动关节</b>（prismatic，P）：\(d_i\) 是变量，\(\theta_i\) 是常数。`,
        bodyS: '一根立柱上套着两块指路牌。第二块牌子比第一块<b>高多少</b>，就是 d；它比第一块<b>多转了多少</b>，就是 θ。<br>转动关节像拧牌子，高度不变；移动关节像沿着柱子推牌子，方向不变。切换两种关节，拖滑块看看哪个数在变。',
        one: R`\(d_i\)、\(\theta_i\) 都沿着 / 绕着 \(\hat{\mathbf z}_i\)；转动关节变 θ，移动关节变 d。`, next: '四个数齐了，怎么变成一个 4×4 矩阵？',
        mis: R`把 \(d\) 和 \(a\) 弄混——\(a\) 沿 <b>x</b>（两轴之间），\(d\) 沿 <b>z</b>（顺着轴）。记法：a、α 归 x 管，d、θ 归 z 管。`,
        scene: '3d', cam: { target: [0, 0, .45], r: 3.7, th: -1.1, ph: .42 },
        knobs: [{ type: 'chips', k: 'm', label: '关节类型', opts: [['R', '转动 R'], ['P', '移动 P']], val: 'R' }, { k: 'v', label: '关节变量', min: 0, max: 1, step: .01, val: .5, fmt: v => Math.round(v * 100) + '%' }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -.5 }); axis(w, I(4), { hi: 1.5, lo: .45 }); w.label('z', R`\(\hat{\mathbf z}_i\)`, [0, 0, 1.55], 'blue'); w.box([-.6, 0, 0], [1.2, .16, .1], { c: 'gray', op: .75 }); w.arrow([0, 0, 0], [.75, 0, 0], { c: 'red', r: .018 }); w.label('x0', R`\(\hat{\mathbf x}_{i-1}\)`, [.85, 0, 0], 'red'); s.g = w.group(); w.box([.6, 0, 0], [1.2, .16, .1], { c: 'blue', op: .6, in: s.g }); w.arrow([0, 0, 0], [.75, 0, .001], { c: 'red', r: .026, in: s.g }); s.lx = w.label('x1', R`\(\hat{\mathbf x}_i\)`, [0, 0, 0], 'red'); s.gh = w.line([[0, 0, 0], [1, 0, 0]], { c: 'mut', r: .007 }); s.d = w.arrow([0, 0, 0], [0, 0, 1], { c: 'gold', r: .02 }); s.ld = w.label('d', R`\(d_i\)`, [0, 0, 0], 'gold'); s.arc = w.line([[0, 0, 0], [1, 0, 0]], { c: 'purple', r: .014 }); s.lt = w.label('t', R`\(\theta_i\)`, [0, 0, 0], 'dark'); },
        tick(w, s) { const R1 = s.m === 'R', d = R1 ? .7 : .15 + 1.05 * s.v, th = R1 ? rad(-90 + 240 * s.v) : rad(40); s.dv = d; s.tv = th; s.g.set(rt(rotz(th), [0, 0, d])); s.lx.at([.88 * Math.cos(th), .88 * Math.sin(th), d]); s.d.set([-.06, -.06, 0], [-.06, -.06, d]); s.ld.at([-.14, -.14, d / 2]); s.gh.set([[0, 0, d], [.6, 0, d]]); s.arc.set(LA.range(25, i => [.4 * Math.cos(th * i / 24), .4 * Math.sin(th * i / 24), d])); s.lt.at([.52 * Math.cos(th / 2), .52 * Math.sin(th / 2), d]); },
        info: s => s.dv == null ? '' : `\\(d_i\\) = ${s.m === 'P' ? '<b class="ok">' + fmt(s.dv) + '</b>（变量）' : fmt(s.dv) + '（常数）'}　　\\(\\theta_i\\) = ${s.m === 'R' ? '<b class="ok">' + fmt(LA.deg(s.tv), 0) + '°</b>（变量）' : fmt(LA.deg(s.tv), 0) + '°（常数）'}`
      },
      {
        sec: 'A 几个数', title: '四个动作，乘成一个矩阵',
        why: ['四个数只是一行表格，要参与计算，还得变成齐次矩阵。', '公式只有一个，表里每一行代进去就行。', '日常：按"拧、推、转、抬"四步把柜门装上铰链｜工业现场：控制器启动时读入 DH 表，用同一个函数生成所有连杆的矩阵'],
        q: '表格的一行，怎么变成 4×4 矩阵？',
        body: R`从 \(\{i-1\}\) 走到 \(\{i\}\)，四个动作依次做，都沿自身轴，所以<b>从左往右</b>乘：\[{}^{i-1}_{i}\mathbf T=\mathbf R_x(\alpha_{i-1})\,\mathbf D_x(a_{i-1})\,\mathbf R_z(\theta_i)\,\mathbf D_z(d_i)\]\(\mathbf D\) 表示只平移的矩阵。乘开：\[\begin{bmatrix}c\theta_i&-s\theta_i&0&a_{i-1}\\ s\theta_i c\alpha_{i-1}&c\theta_i c\alpha_{i-1}&-s\alpha_{i-1}&-s\alpha_{i-1}d_i\\ s\theta_i s\alpha_{i-1}&c\theta_i s\alpha_{i-1}&c\alpha_{i-1}&c\alpha_{i-1}d_i\\0&0&0&1\end{bmatrix}\]\(c,s\) 是 cos、sin 的简写。`,
        bodyS: '把一个坐标系从上一根轴搬到下一根轴，按顺序做四个动作：<br><b>拧</b>（α）→ <b>推</b>（a）→ <b>转</b>（θ）→ <b>抬</b>（d）<br>前两个动作跟着红轴 x，后两个跟着蓝轴 z。看小坐标系一步步走过去。表里每一行，就是这四个动作各做多少。',
        one: '每行 DH 参数 = 拧、推、转、抬四个动作 = 一个齐次矩阵。', next: '先从最简单的平面臂开始填表。',
        hard: R`前两个动作合起来（绕 x 转和沿 x 移互不影响）：\[\mathbf R_x\mathbf D_x=\begin{bmatrix}1&0&0&a\\0&c\alpha&-s\alpha&0\\0&s\alpha&c\alpha&0\\0&0&0&1\end{bmatrix},\quad\mathbf R_z\mathbf D_z=\begin{bmatrix}c\theta&-s\theta&0&0\\s\theta&c\theta&0&0\\0&0&1&d\\0&0&0&1\end{bmatrix}\]两者相乘就是正文里的矩阵。第 3 列 \((0,-s\alpha,c\alpha)\) 是 \(\hat{\mathbf z}_i\) 的方向，它只由 α 决定；第 4 列是 \(a\,\hat{\mathbf x}+d\,\hat{\mathbf z}_i\)。`,
        ex: { q: R`\(\alpha_{i-1}=90^\circ,\ a_{i-1}=2,\ d_i=1,\ \theta_i=90^\circ\)，写出 \({}^{i-1}_{i}\mathbf T\)。`, s: [R`\(c\theta=0,\ s\theta=1,\ c\alpha=0,\ s\alpha=1\)`, R`第 1 行：\((0,\,-1,\,0,\,2)\)`, R`第 2 行：\((1\cdot0,\ 0\cdot0,\ -1,\ -1\times1)=(0,0,-1,-1)\)`, R`第 3 行：\((1\cdot1,\ 0\cdot1,\ 0,\ 0\times1)=(1,0,0,0)\)`], a: R`\(\begin{bmatrix}0&-1&0&2\\0&0&-1&-1\\1&0&0&0\\0&0&0&1\end{bmatrix}\)` },
        scene: '3d', cam: { target: [.6, 0, .3], r: 3.7, th: -1.1, ph: .38 },
        knobs: [{ k: 'al', label: R`\(\alpha_{i-1}\)`, min: -90, max: 90, step: 5, val: 60, fmt: deg }, { k: 'a', label: R`\(a_{i-1}\)`, min: 0, max: 1.4, step: .05, val: 1 }, { k: 'th', label: R`\(\theta_i\)`, min: -180, max: 180, step: 5, val: 70, fmt: deg }, { k: 'd', label: R`\(d_i\)`, min: -.8, max: .8, step: .05, val: .6 }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -.85 }); axis(w, I(4), { op: .4 }); w.frame(I(4), .5, { op: .45, label: '{i−1}' }); s.ax = axis(w, I(4), { op: .4 }); s.f = w.frame(I(4), .5, { r: .022 }); s.l = w.label('m', '', [0, 0, 0], 'dark'); s.tr = w.line([[0, 0, 0], [1, 0, 0]], { c: 'red', r: .012 }); s.td = w.line([[0, 0, 0], [1, 0, 0]], { c: 'gold', r: .012 }); },
        tick(w, s, t) { const u = t % 8.5, k = [seg(u, .4, 1.6), seg(u, 2, 3.2), seg(u, 3.6, 4.8), seg(u, 5.2, 6.4)], T = dhc(rad(s.al) * k[0], s.a * k[1], s.d * k[3], rad(s.th) * k[2]), n = ['① 绕 x 拧 α', '② 沿 x 推 a', '③ 绕 z 转 θ', '④ 沿 z 抬 d', '到达 {i}'][u < 1.8 ? 0 : u < 3.4 ? 1 : u < 5 ? 2 : u < 6.5 ? 3 : 4]; s.ax.set(dhc(rad(s.al), s.a, 0, 0)); s.f.set(T); s.l.set(n).at(add(LA.t(T), [0, 0, .62])); s.tr.set([[0, 0, 0], [Math.max(s.a * k[1], .001), 0, 0]]); s.td.set([[s.a, 0, 0], k[3] > 0 ? LA.t(T) : [s.a + .001, 0, 0]]).show(k[3] > .02); },
        info: s => `\\({}^{i-1}_{i}\\mathbf T=${LA.tex(dhc(rad(s.al), s.a, s.d, rad(s.th)))}\\)`
      },
      {
        sec: 'B 平面臂', title: '平面 3R：第一张 DH 表',
        g: { q: R`平面 3R 臂有三根杆，长 \(l_1,l_2,l_3\)。按 Craig 约定列三行表（坐标系 1、2、3），表里会出现几根杆长？`, o: ['三根杆长全都出现', '只有前两根', '只有最后那一根'], a: 1, why: R`第 i 行描述的是从轴 \(i-1\) 到轴 \(i\)。三根轴之间只隔着两根杆：\(l_1\)、\(l_2\)。最后一根杆 \(l_3\) 在第三根轴<b>之后</b>，要靠工具坐标系 {T} 补一行。` },
        why: ['四个参数会认了，拿最简单的平面臂练一遍完整流程。', '填表的习惯在这里养成，空间臂只是多了 α。', '日常：装配说明书按"第 1 步、第 2 步"列表｜工业现场：SCARA 装配机器人的前两轴就是平面 2R'],
        q: '平面三连杆的 DH 表怎么填？',
        body: R`所有轴都垂直纸面，互相平行，所以 \(\alpha\) 全是 0；所有坐标系都在同一平面里，所以 \(d\) 全是 0。\(\hat{\mathbf x}_i\) 从轴 \(i\) 指向轴 \(i+1\)，也就是<b>沿着第 i 根杆</b>。坐标系 \(\{i\}\) 的原点在第 i 根杆的<b>近端</b>（靠底座那头）。<br>第 i 行的 \(a_{i-1}\) 是"上一根杆"的长度，所以第 1 行是 0，第 2 行是 \(l_1\)，第 3 行是 \(l_2\)。末端在杆 3 的尽头，补一行 {T}：\((0,\ l_3,\ 0,\ 0)\)。`,
        bodyS: '三节手臂平躺在桌上，每节的<b>起点</b>贴一张小标签（坐标系），红箭头顺着这一节指过去。<br>表的第 i 行问的是："从上一张标签走到这一张，要走多远、转多少？"走的是<b>上一节</b>的长度，转的是<b>这一节</b>的关节角。最后那节后面没有关节了，指尖要单独补一行。',
        one: '第 i 行用上一根杆的长度、这一个关节的角度。', next: '两轴平行时公垂线有无数条，选哪条？两轴相交时公垂线又在哪？',
        ex: { q: R`平面 2R 臂，杆长 \(l_1,l_2\)，写出含末端 {T} 的 DH 表。`, s: [R`\(i=1\)：\(\alpha_0=0,\ a_0=0,\ d_1=0,\ \theta_1\)`, R`\(i=2\)：\(\alpha_1=0,\ a_1=l_1,\ d_2=0,\ \theta_2\)`, R`{T}：\(\alpha=0,\ a=l_2,\ d=0,\ \theta=0\)`], a: R`三行：\((0,0,0,\theta_1)\)、\((0,l_1,0,\theta_2)\)、\((0,l_2,0,0)\)` },
        mis: R`把 \(\hat{\mathbf x}_i\) 指向上一个关节——应当指向<b>下一个</b>关节（从轴 i 到轴 i+1）。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [1, 2, 3].map((i, k) => ({ k: 'q' + i, label: R`\(\theta_` + i + R`\)`, min: -120, max: 120, step: 1, val: [40, -35, 50][k], fmt: deg })),
        draw(g, s, t) {
          const p = g.panel(0, 0, 1, .6, { x: [-3.6, 8.4], y: [-2.2, 4.6], free: false, frame: false }), q = [rad(s.q1), rad(s.q2), rad(s.q3)], l = [2.6, 2.1, 1.4], P = L.arm(p, q, l, { w: 13, a: .75 }), hot = Math.floor((t % 8) / 2);
          let a = 0; p.frame(0, 0, 0, 1.2, { cx: 'gray', cy: 'gray', nx: '', ny: '', w: 2 }); p.text(0, 0, '{0}{1}', { bold: 1, dx: -34, dy: 4, c: 'mut' });
          [0, 1, 2].forEach(i => { a += q[i]; const on = hot === i; p.frame(...P[i], a, on ? 1.25 : .85, { nx: on ? 'x_' + (i + 1) : '', ny: '', w: on ? 4 : 2.5 }); if (on && i) { const u = P[i - 1]; p.line(...u, ...P[i], { c: 'yellow', w: 5 }); p.text((u[0] + P[i][0]) / 2, (u[1] + P[i][1]) / 2, 'l_' + i, { c: 'gold', bold: 1, dy: -20, fs: 17 }); } if (on && Math.abs(q[i]) > .05) { p.line(...P[i], P[i][0] + 1.3 * Math.cos(a - q[i]), P[i][1] + 1.3 * Math.sin(a - q[i]), { c: 'gray', dash: true }); p.arc(...P[i], .75, a - q[i], a, { c: 'purple', w: 3, label: 'θ_' + (i + 1), lo: 18 }); } if (i) p.text(...P[i], `{${i + 1}}`, { bold: 1, dy: 22, dx: 8 }); });
          p.frame(...P[3], a, .7, { nx: '', ny: '', w: 2 }); p.text(...P[3], '{T}', { bold: 1, dy: -2, dx: 26 }); if (hot === 3) { p.line(...P[2], ...P[3], { c: 'yellow', w: 5 }); p.text((P[2][0] + P[3][0]) / 2, (P[2][1] + P[3][1]) / 2, 'l_3', { c: 'gold', bold: 1, dy: -20, fs: 17 }); }
          const th = i => s.locked ? '?' : `θ_${i} = ${deg(s['q' + i])}`, z = x => s.locked ? '?' : x; g.table(1, 3, [['i', 'α_{i−1}', 'a_{i−1}', 'd_i', 'θ_i'], [1, 0, z('0'), 0, th(1)], [2, 0, z('l_1'), 0, th(2)], [3, 0, z('l_2'), 0, th(3)], ['T', 0, z('l_3'), 0, 0]], { cw: [1, 1.5, 1.5, 1.4, 2.6], rh: .56, head: true, fs: 14, hl: r => r === hot + 1 ? 'yellow' : null });
        }
      },
      {
        sec: 'B 平面臂', title: '两根轴平行或相交时怎么办',
        why: ['规矩说 x 沿公垂线，可真实机械臂的轴大多平行或相交，公垂线要么太多，要么没有。', '两种情形各有一条固定处理办法，考试几乎必考。', '日常：两条平行的铁轨，在哪量间距都一样｜工业现场：六轴臂的大臂小臂两轴平行，手腕三轴交于一点'],
        q: '公垂线不唯一，或者长度为 0，x 轴往哪指？',
        body: R`<b>两轴平行</b>（\(\alpha=0\)）：公垂线有无数条，任选一条。习惯选让 \(d=0\) 的那条，表里多一个 0。<br><b>两轴相交</b>（\(a=0\)）：公垂线缩成一个点。规定 \(\hat{\mathbf x}_{i-1}\) <b>垂直于两根轴所在的平面</b>，原点放在交点上。朝哪一面都合法，换一面，\(\alpha\) 的符号就跟着反。<br>所以同一台机械臂的 DH 表<b>不唯一</b>。两张表都对的标准是：末端位姿算出来一样。`,
        bodyS: '量两根筷子的最近距离：<br>• 两根<b>平行</b>，从头到尾处处一样近，随便挑一处量，挑最顺手的。<br>• 两根<b>碰在一起</b>，距离是 0，没有线段可以当方向。那就把两根筷子放在一张桌面上，让 x 轴<b>垂直戳穿桌面</b>。戳上去还是戳下去都行，选好就别变。',
        one: '平行：公垂线任选；相交：a = 0，x 垂直于两轴所在平面。', next: '规则齐了，空间机械臂按什么顺序贴坐标系？',
        mis: '别人的表和我的不一样，一定有人错——零位、x 的朝向、d 的取法都可以不同，先算末端位姿再下结论。',
        scene: '3d', cam: { target: [.45, 0, .35], r: 3.9, th: -1.05, ph: .4 },
        knobs: [{ type: 'chips', k: 'm', label: '两根轴', opts: [['skew', '异面'], ['par', '平行'], ['cut', '相交']], val: 'par' }, { k: 'h', label: '选哪条公垂线（平行时）', min: -.6, max: .9, step: .05, val: .4 }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -.8 }); axis(w, I(4), { hi: 1.2 }); s.B = axis(w, I(4), { hi: 1.2 }); s.cp = w.cyl([0, 0, 0], [1, 0, 0], .025, { c: 'red' }); s.lc = w.label('c', '', [0, 0, 0], 'red'); s.many = LA.range(7, i => w.cyl([0, 0, -.6 + i * .25], [1, 0, -.6 + i * .25], .01, { c: 'red', op: .35 })); s.pl = w.poly([[0, 0, 0], [0, 1, 0], [0, 0, 1]], { c: 'sky', op: .3 }); s.x1 = w.arrow([0, 0, 0], [.8, 0, 0], { c: 'red', r: .024 }); s.x2 = w.arrow([0, 0, 0], [-.8, 0, 0], { c: 'red', r: .014, op: .5 }); s.l1 = w.label('l1', 'x 朝这边：α = +60°', [.95, 0, 0], 'red'); s.l2 = w.label('l2', '朝另一边：α = −60°', [-.95, 0, 0], 'dim'); },
        tick(w, s) { const m = s.m, a = m === 'cut' ? 0 : 1, al = m === 'par' ? 0 : rad(60), d = [0, -Math.sin(al), Math.cos(al)]; s.B.set(rt(rotx(al), [a, 0, 0])); const z = m === 'par' ? s.h : 0; s.cp.set([0, 0, z], [1, 0, z]).show(m !== 'cut'); s.lc.show(m !== 'cut').set(m === 'par' ? (Math.abs(s.h) < .03 ? '选这条：d = 0，最省事' : '选这条也对，d = ' + fmt(s.h)) : '只有一条公垂线').at([.5, 0, z + .02]); s.many.forEach(x => x.show(m === 'par')); const c = m === 'cut'; s.pl.show(c); s.x1.show(c); s.x2.show(c); s.l1.show(c); s.l2.show(c); if (c) s.pl.set([scale([0, 0, 1], 1.1), scale(d, 1.1), scale([0, 0, 1], -.7), scale(d, -.7)]); }
      },
      {
        sec: 'C 空间臂', title: '五步贴坐标系',
        why: ['平面臂靠眼睛就能贴，空间臂的轴方向各不相同，得按固定顺序来。', '按这五步做，不会漏也不会反。考试按步骤给分。', '日常：叠衣服的固定折法，按顺序来谁叠都一样｜工业现场：给新机械臂建模，第一件事就是照图纸贴坐标系'],
        q: '面对一台空间机械臂，从哪里下手？',
        body: R`例子：腰（竖轴）、肩、肘（两根水平轴）的空间 3R。依次点 ① 到 ⑤：<br><b>①</b> 找出所有关节轴，画成长直线。<br><b>②</b> 找相邻两轴的公垂线或交点：轴 1、2 相交，轴 2、3 平行。<br><b>③</b> \(\hat{\mathbf z}_i\) 沿轴 i，指向任选（通常让正转方向顺眼）。<br><b>④</b> 原点放在公垂线的<b>近端</b>，\(\hat{\mathbf x}_i\) 沿公垂线指向轴 i+1；相交时垂直于两轴平面。<br><b>⑤</b> \(\hat{\mathbf y}_i\) 用右手定则补上；\(\{0\}\) 尽量与 \(\{1\}\) 的零位对齐；末端 {T} 按需要放。`,
        bodyS: '像给一个木偶的关节贴标签，有固定的五步：<br>① 先把每个关节的<b>转轴</b>画成长线；② 找相邻两根线<b>最近的地方</b>；③ 蓝箭头顺着转轴；④ 红箭头从这根轴指向下一根轴；⑤ 绿箭头用右手补上，再贴好底座和指尖。<br>按编号点一遍，看标签一张张贴上去。',
        one: '画轴 → 找公垂线 → 定 z → 定 x → 补 y、底座和末端。', next: '如果某个关节会伸缩，表怎么填？',
        ex: { q: R`把画面里的空间 3R 填成表（肩高 \(h\)，大臂 \(l_2\)，小臂 \(l_3\)，腰轴与肩轴相交）。`, s: [R`\(i=1\)：\(\{0\}\) 放地面，z 轴重合，沿 z 抬高 \(h\)：\((0,\ 0,\ h,\ \theta_1)\)`, R`\(i=2\)：轴 1 竖直、轴 2 水平且相交，\(a_1=0\)，绕 \(\hat{\mathbf x}_1\) 从 \(\hat{\mathbf z}_1\) 转到 \(\hat{\mathbf z}_2\) 是 \(+90^\circ\)：\((90^\circ,\ 0,\ 0,\ \theta_2)\)`, R`\(i=3\)：轴 2、3 平行，相距 \(l_2\)：\((0,\ l_2,\ 0,\ \theta_3)\)`, R`{T}：沿 \(\hat{\mathbf x}_3\) 走 \(l_3\)：\((0,\ l_3,\ 0,\ 0)\)`], a: R`四行：\((0,0,h,\theta_1)\)、\((90^\circ,0,0,\theta_2)\)、\((0,l_2,0,\theta_3)\)、\((0,l_3,0,0)\)` },
        note: R`Craig 的习惯是把 {0} 放在与零位的 {1} 完全重合处（那样 \(d_1=0\)，高度 \(h\) 归到底座变换里）。两种都行，本课选放在地面，图更直观。`,
        scene: '3d', cam: { target: [.35, 0, .6], r: 3.5, th: -1.05, ph: .32 },
        knobs: [{ type: 'chips', k: 'n', label: '第几步', opts: [[1, '①'], [2, '②'], [3, '③'], [4, '④'], [5, '⑤']], val: 1 }],
        build(w, s) {
          const T = Ts(tab3([0, 35, -50], { h: .6, b: 0, l2: .7, l3: .55 })); s.T = T; w.ground({ size: 3, step: .5 }); w.arm(T, { r: .06, joints: [1, 2, 3], jc: 'gray', op: .45 }); s.S = [[], [], [], [], []]; const put = (n, ...o) => s.S[n - 1].push(...o);
          [1, 2, 3].forEach(i => { put(1, axis(w, T[i], { hi: i === 1 ? .75 : .5, lo: i === 1 ? .8 : .5 })); put(1, w.label('ax' + i, '轴 ' + i, pt(T[i], [0, 0, i === 1 ? .8 : .56]), 'gold')); put(3, w.arrow(LA.t(T[i]), pt(T[i], [0, 0, .34]), { c: 'blue', r: .02 })); put(4, w.arrow(LA.t(T[i]), pt(T[i], [.34, 0, 0]), { c: 'red', r: .02 })); put(5, w.arrow(LA.t(T[i]), pt(T[i], [0, .34, 0]), { c: 'green', r: .02 })); });
          put(2, w.sphere(LA.t(T[1]), .05, { c: 'red' }), w.label('x12', '轴 1、2 的交点', add(LA.t(T[1]), [-.2, 0, .05]), 'red'), w.cyl(LA.t(T[2]), LA.t(T[3]), .022, { c: 'red' }), w.label('p23', '轴 2、3 的公垂线', lerp(LA.t(T[2]), LA.t(T[3]), .55), 'red'));
          put(5, w.frame(T[0], .34, { r: .014, label: '{0}' }), w.frame(T[4], .22, { r: .012, label: '{T}' })); s.names = ['关节轴', '公垂线 / 交点', 'z 沿轴', 'x 沿公垂线', 'y、{0}、{T}'];
        },
        tick(w, s) { s.S.forEach((a, i) => a.forEach(o => o.show(i + 1 <= s.n && !(i === 1 && s.n > 3) && !(i === 0 && s.n > 4 && o.at)))); },
        info(s) { const r = [R`1|0|0|\(h\)|\(\theta_1\)`, R`2|90°|0|0|\(\theta_2\)`, R`3|0|\(l_2\)|0|\(\theta_3\)`, R`T|0|\(l_3\)|0|0`].map(x => x.split('|')); return s.n < 5 ? `第 ${s.n} 步：<b>${['画出关节轴', '找公垂线和交点', 'z 沿关节轴', 'x 沿公垂线指向下一根轴'][s.n - 1]}</b>` : L.tbl([HEAD, ...r]); }
      },
      {
        sec: 'C 空间臂', title: '有移动关节：d 变成变量',
        q: '关节会伸缩时，表里哪一格是变量？',
        why: ['前面全是转动关节，工业上还有很多伸缩关节。', '规则一条没变，只是变量从 θ 那一列换到了 d 那一列。', '日常：抽屉、伸缩梯｜工业现场：SCARA 的升降轴、桁架机器人、机床导轨都是移动关节'],
        body: R`画面是圆柱坐标机械臂：先绕竖轴转（\(\theta_1\)），再升降（\(d_2\)），再伸缩（\(d_3\)）。移动关节的 \(\hat{\mathbf z}_i\) 沿<b>运动方向</b>。<br>轴 1、2 重合：\(\alpha_1=0,a_1=0\)。轴 2 竖直、轴 3 水平且相交：\(a_2=0\)，\(\hat{\mathbf x}_2\) 要垂直于这两根轴，取 \(\alpha_2=-90^\circ\)。<br>结果有点出乎意料：\(\hat{\mathbf x}_2\) <b>不指向手臂伸出的方向</b>，手臂沿的是 \(\hat{\mathbf z}_3\)，在 \(\hat{\mathbf x}_1\) 的左侧 90°。照规则来，不要凭感觉改。`,
        bodyS: '这台机械臂像一个能转身、能升降、能伸缩的货架取物机。转身改的是角度 θ₁，升降改 d₂，伸缩改 d₃。<br>蓝箭头总是<b>顺着会动的方向</b>：转动的顺着转轴，伸缩的顺着伸缩方向。拖三个滑块，看哪一格数字在变。',
        one: R`移动关节：z 沿伸缩方向，变量是 \(d_i\)，\(\theta_i\) 是常数。`, next: '腰和肩不在一条线上的真实机械臂，表里会多出什么？',
        ex: { q: R`写出圆柱臂的 DH 表，并求 \(\theta_1=30^\circ,d_2=0.5,d_3=0.8\) 时末端的位置。`, s: [R`表：\((0,0,0,\theta_1)\)、\((0,0,d_2,0)\)、\((-90^\circ,0,d_3,0)\)`, R`手臂方向是 \(\hat{\mathbf y}_1=(-\sin\theta_1,\cos\theta_1,0)\)`, R`位置：\((-d_3\sin\theta_1,\ d_3\cos\theta_1,\ d_2)=(-0.8\times0.5,\ 0.8\times0.866,\ 0.5)\)`], a: R`\((-0.40,\ 0.69,\ 0.50)\)` },
        mis: '移动关节的 θ 可以省略不写——它是常数，但不一定是 0，必须填。',
        scene: '3d', cam: { target: [-.1, .2, .5], r: 3.7, th: .4, ph: .38 },
        knobs: [{ k: 'q1', label: R`\(\theta_1\)`, min: -150, max: 150, step: 1, val: 30, fmt: deg }, { k: 'd2', label: R`\(d_2\)`, min: .15, max: .9, step: .01, val: .5 }, { k: 'd3', label: R`\(d_3\)`, min: .3, max: 1, step: .01, val: .8 }],
        build(w, s) { w.ground({ size: 3, step: .5 }); w.frame(I(4), .35, { op: .4, label: '{0}' }); w.cyl([0, 0, 0], [0, 0, 1.15], .045, { c: 'gray' }); s.c = w.group(); w.box([0, 0, 0], [.22, .22, .16], { c: 'orange', in: s.c, op: .8 }); s.a = w.cyl([0, 0, 0], [0, 0, 1], .035, { c: 'blue' }); s.tip = w.sphere([0, 0, 0], .06, { c: 'red' }); s.f2 = w.frame(I(4), .4, { r: .018, label: '{2}' }); s.f3 = w.frame(I(4), .32, { r: .016, label: '{3}' }); s.ld = w.label('d3', R`\(d_3\)`, [0, 0, 0], 'gold'); s.l2 = w.label('d2', R`\(d_2\)`, [0, 0, 0], 'gold'); s.ad = w.arrow([0, 0, 0], [0, 0, 1], { c: 'gold', r: .016 }); s.g1 = w.arrow([0, 0, 0], [1, 0, 0], { c: 'red', r: .012, op: .5 }); s.lx = w.label('x1', R`\(\hat{\mathbf x}_1\)`, [0, 0, 0], 'red'); },
        tick(w, s) { const T = Ts([[0, 0, 0, rad(s.q1)], [0, 0, s.d2, 0], [-PI / 2, 0, s.d3, 0]]); s.T = T; s.c.set(T[2]); s.f2.set(T[2]); s.f3.set(T[3]); s.a.set(LA.t(T[2]), LA.t(T[3])); s.tip.at(LA.t(T[3])); s.ld.at(lerp(LA.t(T[2]), LA.t(T[3]), .55)); s.ad.set([-.1, -.1, 0], [-.1, -.1, s.d2]); s.l2.at([-.16, -.16, s.d2 / 2]); s.g1.set([0, 0, 0], pt(T[1], [.6, 0, 0])); s.lx.at(pt(T[1], [.68, 0, 0])); },
        info(s) { if (!s.T) return ''; const p = LA.t(s.T[3]); return `${L.tbl([HEAD, [1, 0, 0, 0, `<b>${deg(s.q1)}</b>`], [2, 0, 0, `<b>${fmt(s.d2)}</b>`, 0], [3, '−90°', 0, `<b>${fmt(s.d3)}</b>`, 0]])}末端位置：(${p.map(v => fmt(v)).join(', ')})`; }
      },
      {
        sec: 'C 空间臂', title: '带偏置的空间 3R',
        why: ['真实机械臂为了够得更远、避开自己，肩轴常常不在腰轴正上方。', '偏置在表里只是把一个 0 换成一个数。', '日常：起重机的吊臂根部装在驾驶室前面，不在旋转中心｜工业现场：许多六轴工业机器人的第 2 轴相对第 1 轴向前偏移一段'],
        q: '肩轴往前挪了一段，表里改哪一格？',
        body: R`腰轴（竖直）和肩轴（水平）现在<b>不相交</b>了，中间隔着水平距离 \(b\)。这段距离正是两轴的公垂线长度，所以写进 \(a_1\)：\((90^\circ,\ b,\ 0,\ \theta_2)\)。其余三行和没有偏置时完全一样。<br>末端位置（下一章会推）：\[\begin{aligned}r&=b+l_2\cos\theta_2+l_3\cos(\theta_2+\theta_3)\\x&=r\cos\theta_1,\quad y=r\sin\theta_1\\z&=h+l_2\sin\theta_2+l_3\sin(\theta_2+\theta_3)\end{aligned}\]\(r\) 是末端离腰轴的水平距离。拖 \(b\) 到 0，就回到上上一步的臂。`,
        bodyS: '人站着伸手拿东西，肩膀在脊柱旁边，不在正中。转腰的时候，肩膀自己就会画一个小圈，那段距离就是偏置 b。<br>转动腰关节，看肩关节绕着竖轴画圈；把 b 拖到 0，圈就缩成一个点。',
        one: R`两轴错开的距离就是公垂线，写进 \(a_{i-1}\)。`, next: '表填完了，怎么知道填对了没有？',
        ex: { q: R`\(h=0.5,\ b=0.15,\ l_2=0.6,\ l_3=0.5\)。求 \(\theta=(90^\circ,\ 0^\circ,\ 90^\circ)\) 时末端的位置。`, s: [R`\(r=0.15+0.6\cos0^\circ+0.5\cos90^\circ=0.75\)`, R`\(x=0.75\cos90^\circ=0,\quad y=0.75\sin90^\circ=0.75\)`, R`\(z=0.5+0.6\sin0^\circ+0.5\sin90^\circ=1.0\)`], a: R`\((0,\ 0.75,\ 1.0)\)。画面上看：大臂朝 y 伸平，小臂竖直朝上` },
        mis: R`把 \(b\) 写进 \(d_2\)——\(d_2\) 是沿轴 2（水平横向）的错开，\(b\) 是垂直于两根轴的错开。先问"沿谁量"。`,
        scene: '3d', cam: { target: [.35, 0, .55], r: 3.7, th: -1.05, ph: .35 },
        knobs: [{ k: 'q1', label: R`\(\theta_1\)`, min: -180, max: 180, step: 1, val: 25, fmt: deg }, { k: 'q2', label: R`\(\theta_2\)`, min: -20, max: 130, step: 1, val: 40, fmt: deg }, { k: 'q3', label: R`\(\theta_3\)`, min: -140, max: 140, step: 1, val: -60, fmt: deg }, { k: 'b', label: R`偏置 \(b\)`, min: 0, max: .35, step: .01, val: .2 }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.arm = w.arm(Ts(tab3([0, 0, 0], P3)), { r: .055, joints: [1, 2, 3] }); s.f = [0, 1, 2, 3, 4].map(i => w.frame(I(4), i === 0 ? .3 : .24, { r: .012, label: i === 4 ? '{T}' : `{${i}}` })); s.cb = w.cyl([0, 0, 0], [1, 0, 0], .07, { c: 'yellow', op: .7 }); s.ring = w.line(LA.range(49, () => [0, 0, 0]), { c: 'gold' }); s.lb = w.label('b', R`\(b\)`, [0, 0, 0], 'gold'); },
        tick(w, s) { const T = Ts(tab3([s.q1, s.q2, s.q3], { ...P3, b: s.b })); s.T = T; s.arm.set(T); s.f.forEach((f, i) => f.set(T[i])); s.cb.set(LA.t(T[1]), LA.t(T[2])).show(s.b > .02); s.lb.show(s.b > .02).at(add(lerp(LA.t(T[1]), LA.t(T[2]), .5), [0, 0, .08])); s.ring.set(LA.range(49, i => [s.b * Math.cos(i / 48 * 2 * PI), s.b * Math.sin(i / 48 * 2 * PI), P3.h + .001])); },
        info(s) { if (!s.T) return ''; const p = LA.t(s.T[4]); return `${L.tbl([HEAD, [1, 0, 0, '0.5', deg(s.q1)], [2, '90°', `<b>${fmt(s.b)}</b>`, 0, deg(s.q2)], [3, 0, '0.6', 0, deg(s.q3)], ['T', 0, '0.5', 0, 0]], 2)}末端：(${p.map(v => fmt(v)).join(', ')})`; }
      },
      {
        sec: 'D 检查', title: '填完就验：怎样才算对上',
        g: { q: '按你填的表算出的手臂，在"所有角度为 0"时和实物完全重合。能说明表是对的吗？', o: ['能，零位重合就说明对了', '不能，弯起来还得再对', '能，只要杆长都没抄错'], a: 1, why: '零位时手臂伸得笔直，扭角的正负号写反了也看不出来。弯起来才露馅。' },
        why: ['表里一个正负号写反，后面运动学、力矩、控制全错。', '花一分钟检查，能抓住大部分错误。', '日常：新配的钥匙，要试过能开门才放心｜工业现场：新机器人上真机之前，先在仿真里对一对'],
        q: '怎么检查 DH 表填得对不对？',
        body: R`灰色是真实手臂，紫色是按表算出来的手臂。检查分两步：<br><b>① 零位</b>：所有关节变量取 0，心算末端位置，和图纸对比。能抓住长度抄错、漏行。<br><b>② 弯一个姿势</b>：每个关节都取 90° 这类好算的角，再对比一次。能抓住 \(\alpha\) 正负号、转动方向的错误。<br>切换几种常见错误，再切换两个姿势，看哪种错误在哪个姿势下才露馅。`,
        bodyS: '照着图纸拼好一个木偶，先让它<b>站直</b>，和图比一比；再让它<b>弯腰伸手</b>，再比一次。站直时左右装反可能看不出来，一弯腰就露馅。<br>选一种错误，分别看两个姿势，紫色和灰色差多远。',
        one: '零位查长度，弯曲姿势查正负号。', next: '同学的表和我的差了一行错位，难道是另一种约定？',
        mis: '只比末端位置就够——姿态也要比，末端转了 180° 但位置没变的错误很常见。',
        scene: '3d', cam: { target: [.35, 0, .55], r: 3.9, th: -1.05, ph: .35 },
        knobs: [{ type: 'chips', k: 'e', label: '我填的表', opts: [['ok', '正确'], ['al', R`\(\alpha_1\) 写成 −90°`], ['l', R`\(a_2\) 写成 \(l_3\)`], ['b', R`漏了 \(b\)`]], val: 'al' }, { type: 'chips', k: 'p', label: '姿势', opts: [['zero', '零位'], ['bend', '弯曲']], val: 'zero' }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.A = w.arm(Ts(tab3([0, 0, 0], P3)), { r: .06, joints: [1, 2, 3], c: 'gray', jc: 'gray', tc: 'gray', op: .5 }); s.B = w.arm(Ts(tab3([0, 0, 0], P3)), { r: .045, joints: [1, 2, 3], c: 'purple' }); s.q = [0, 0, 0]; s.la = w.label('a', '实物', [0, 0, 0], 'dim'); s.lb = w.label('b', '按表算', [0, 0, 0], 'dark'); },
        tick(w, s, t, dt) { const goal = s.p === 'zero' || s.locked ? [0, 0, 0] : [30, 50, -70]; s.q = lerp(s.q, goal, 1 - Math.exp(-dt * 4)); const p = { ...P3, l2: .7, l3: .45, b: .2 }, A = Ts(tab3(s.q, p)), M = tab3(s.q, p); if (s.e === 'al') M[1][0] = -PI / 2; if (s.e === 'l') M[2][1] = p.l3; if (s.e === 'b') M[1][1] = 0; const B = Ts(M), a = LA.t(A[4]), b = LA.t(B[4]); s.gap = LA.norm(LA.sub(a, b)); s.A.set(A); s.B.set(B); s.la.at(add(a, [0, 0, .1])); s.lb.at(add(b, [0, 0, -.12])); },
        info: s => s.gap == null ? '' : `末端差了 <b class="${s.gap < .01 ? 'ok' : 'no'}">${fmt(s.gap * 100, 1)} cm</b>　${s.gap < .01 ? (s.e === 'ok' ? '两个姿势都重合才算过关' : '看起来没错，<b>换个姿势</b>再看') : '露馅了'}`
      },
      {
        sec: 'D 检查', title: '改进 DH 和标准 DH：别混着用',
        why: ['世上有两种 DH 约定，表长得很像，代进对方的公式就全错。', '认清自己手里的表是哪一种，才能放心套公式。', '日常：日期写 03/04，有的国家是 3 月 4 日，有的是 4 月 3 日｜工业现场：从手册、论文、软件里抄 DH 表，先看清约定再用'],
        q: '为什么同一台臂，别人的 DH 表和我的错了一行？',
        body: R`<b>改进 DH</b>（Craig，本课全程用它）：\(\{i\}\) 贴在连杆 i 的<b>近端</b>，在关节轴 i 上；一行的顺序是 \(\alpha_{i-1},a_{i-1},d_i,\theta_i\)。<br><b>标准 DH</b>（经典，另一些教材和软件用）：\(\{i\}\) 贴在连杆 i 的<b>远端</b>，\(\hat{\mathbf z}_i\) 沿关节轴 <b>i+1</b>；一行全是下标 i：\(\theta_i,d_i,a_i,\alpha_i\)，公式变成\[\mathbf A_i=\mathbf R_z(\theta_i)\,\mathbf D_z(d_i)\,\mathbf D_x(a_i)\,\mathbf R_x(\alpha_i)\]两种算到末端的结果<b>完全相同</b>，但中间坐标系的位置不同，表里的 a、α 错开一行。`,
        bodyS: '每节手臂都要贴一张标签。Craig 的规矩是贴在这一节的<b>根部</b>，经典的规矩是贴在这一节的<b>末梢</b>。<br>贴法不同，表格就错开一行，但最后算出的指尖位置一样。危险的是拿着一种表，套了另一种公式。切换两种，看坐标系整体往前挪了一节。',
        one: '近端是改进 DH，远端是标准 DH；表和公式必须配套。', next: '表有了，矩阵也有了，乘起来就知道手在哪：下一章，正运动学。',
        hard: R`两种写法只是把同一串乘积切在不同的地方：\[\mathbf R_x(\alpha_0)\mathbf D_x(a_0)\,\big|\,\mathbf R_z(\theta_1)\mathbf D_z(d_1)\,\mathbf R_x(\alpha_1)\mathbf D_x(a_1)\,\big|\,\cdots\]Craig 把"x 部分在前、z 部分在后"的四个因子归成一组，标准 DH 把"z 部分在前、x 部分在后"的归成一组。所以标准表的第 i 行里，a、α 就是改进表<b>下一行</b>的 a、α。本例 \(\alpha_0=a_0=0\)，最后一根杆 \(l_3\) 在标准表里直接进入第 3 行，不需要单独的 {T}。`,
        mis: R`看到 \(\alpha_{i-1}\) 和 \(\alpha_i\) 以为只是印刷差别——下标差 1，正是两种约定的标志。`,
        scene: '3d', cam: { target: [.35, 0, .55], r: 3.6, th: -1.05, ph: .35 },
        knobs: [{ type: 'chips', k: 'm', label: '约定', opts: [['mod', '改进 DH（Craig）'], ['std', '标准 DH']], val: 'mod' }, { k: 'q2', label: R`\(\theta_2\)`, min: 0, max: 120, step: 1, val: 55, fmt: deg }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.arm = w.arm(Ts(tab3([0, 0, 0], P3)), { r: .055, joints: [1, 2, 3], op: .5 }); s.f = [0, 1, 2, 3].map(i => w.frame(I(4), .3, { r: .016, label: `{${i}}` })); s.tt = w.frame(I(4), .2, { r: .01, label: '{T}' }); s.k = null; },
        tick(w, s, t, dt) { const q = [20, s.q2, -65], p = { ...P3, l2: .7, l3: .5, b: 0, h: .55 }, A = Ts(tab3(q, p)), B = chain([dh(rad(q[0]), p.h, 0, PI / 2), dh(rad(q[1]), 0, p.l2, 0), dh(rad(q[2]), 0, p.l3, 0)]); s.arm.set(A); s.tt.show(s.m === 'mod'); s.tt.set(A[4]); s.f.forEach((f, i) => f.set(s.m === 'mod' ? A[i] : B[i])); s.e = LA.norm(LA.sub(A[4], B[3])); s.pt = LA.t(B[3]); },
        info(s) { if (!s.pt) return ''; const m = s.m === 'mod', r = m ? [[1, 0, 0, '0.55', '20°'], [2, '90°', 0, 0, s.q2 + '°'], [3, 0, '0.7', 0, '−65°'], ['T', 0, '0.5', 0, 0]] : [[1, '20°', '0.55', 0, '90°'], [2, s.q2 + '°', 0, '0.7', 0], [3, '−65°', 0, '0.5', 0]]; return `${L.tbl([m ? HEAD : [R`\(i\)`, R`\(\theta_i\)`, R`\(d_i\)`, R`\(a_i\)`, R`\(\alpha_i\)`], ...r])}末端：(${s.pt.map(v => fmt(v)).join(', ')})，两种约定相差 ${fmt(s.e, 6)}`; }
      }
    ],
    quiz: [
      { q: R`Craig 约定里，连杆长度 \(a_{i-1}\) 沿哪根轴量？`, o: [R`\(\hat{\mathbf z}_{i-1}\)`, R`\(\hat{\mathbf z}_i\)`, R`\(\hat{\mathbf x}_{i-1}\)`, R`\(\hat{\mathbf y}_i\)`], a: 2, e: R`a、α 归 x 管（两轴之间），d、θ 归 z 管（沿着关节轴）。` },
      { q: R`一个<b>移动关节</b>，四个 DH 参数中哪个是变量？`, o: [R`\(d_i\)`, R`\(\theta_i\)`, R`\(a_{i-1}\)`, R`\(\alpha_{i-1}\)`], a: 0, e: '移动关节沿 z 伸缩，变的是 d；θ 是常数，但不一定是 0。转动关节正好相反。' },
      { q: '相邻两根关节轴相交时，正确的处理是？', o: [R`\(\alpha_{i-1}=0\)，x 沿任意一条公垂线`, R`\(a_{i-1}=0\)，x 取两轴平面的法线`, R`\(d_i=0\)，x 沿着前一根关节轴`, '两轴相交时无法用 DH 描述'], a: 1, e: R`相交意味着最短距离为 0，即 \(a_{i-1}=0\)。x 取两轴所在平面的法线方向，两个朝向都可以，但 α 的正负会跟着变。` },
      { q: R`平面 3R 臂（杆长 \(l_1,l_2,l_3\)）的改进 DH 表中，第 3 行的 \(a_{i-1}\) 等于？`, o: [R`\(l_3\)`, R`\(0\)`, R`\(l_1\)`, R`\(l_2\)`], a: 3, e: R`第 3 行描述从轴 2 到轴 3，中间隔着第 2 根杆 \(l_2\)。\(l_3\) 在轴 3 之后，要靠工具行加进来。` },
      { q: '有一张 DH 表，每行写的是同一个下标 i，坐标系贴在每节手臂的远端。它是哪种约定？能直接代进本课的公式吗？', o: ['标准 DH，不能直接代', '改进 DH，可以直接代', '标准 DH，可以直接代', '两种约定没有区别'], a: 0, e: R`远端、全用下标 i，是标准 DH。它的公式是 \(\mathbf R_z\mathbf D_z\mathbf D_x\mathbf R_x\)，代进改进 DH 的公式会得到错误的位姿。` },
      { q: 'DH 表算出的末端在零位和实物重合，但弯曲时不重合。最可能的错误是？', o: ['某根杆的长度数值抄错了', '表里整整漏掉了一行', '底座的高度数值写错了', R`某个 \(\alpha\) 的正负号写反`], a: 3, e: '长度、漏行、底座高度写错，在零位就会差开。α 的正负号在手臂伸直时可能看不出来，弯曲后才会显现。' }
    ],
    drills: [
      { en: R`Planar polar arm (RP): joint 1 rotates about an axis perpendicular to the page; joint 2 starts at the axis of joint 1 and extends in the plane (the two joint axes intersect and are perpendicular). Set up the DH table and compute the position of the end point for \(\theta_1=30^\circ,\ d_2=2\).`, q: R`平面极坐标臂（RP）：关节 1 绕竖直纸面的轴转动，关节 2 从关节 1 的轴心出发、在平面内伸缩（两轴相交且垂直）。列出 DH 表，并求 \(\theta_1=30^\circ,\ d_2=2\) 时末端的位置。`, s: [R`\(i=1\)：\((0,0,0,\theta_1)\)`, R`轴 1 与轴 2 相交，\(a_1=0\)；取 \(\alpha_1=-90^\circ\)，则 \(\hat{\mathbf z}_2=\hat{\mathbf y}_1\)。\(i=2\)：\((-90^\circ,0,d_2,0)\)`, R`末端在 \(d_2\,\hat{\mathbf y}_1=d_2(-\sin\theta_1,\ \cos\theta_1)\)`, R`代入：\((-2\times0.5,\ 2\times0.866)\)`], a: R`表：\((0,0,0,\theta_1)\)、\((-90^\circ,0,d_2,0)\)；末端 \((-1,\ 1.73)\)。手臂实际方向是 \(\theta_1+90^\circ\)` },
      { en: R`Write the parameters \(\alpha_{i-1}=-90^\circ,\ a_{i-1}=0.3,\ d_i=0.2,\ \theta_i=60^\circ\) as the transform \({}^{i-1}_{i}\mathbf T\).`, q: R`把参数 \(\alpha_{i-1}=-90^\circ,\ a_{i-1}=0.3,\ d_i=0.2,\ \theta_i=60^\circ\) 写成 \({}^{i-1}_{i}\mathbf T\)。`, s: [R`\(c\theta=0.5,\ s\theta=0.866,\ c\alpha=0,\ s\alpha=-1\)`, R`第 1 行：\((0.5,\,-0.866,\,0,\,0.3)\)`, R`第 2 行：\((s\theta\,c\alpha,\ c\theta\,c\alpha,\ -s\alpha,\ -s\alpha\,d)=(0,\,0,\,1,\,0.2)\)`, R`第 3 行：\((s\theta\,s\alpha,\ c\theta\,s\alpha,\ c\alpha,\ c\alpha\,d)=(-0.866,\,-0.5,\,0,\,0)\)`], a: R`\(\begin{bmatrix}0.5&-0.866&0&0.3\\0&0&1&0.2\\-0.866&-0.5&0&0\\0&0&0&1\end{bmatrix}\)` },
      { en: R`The first three axes of a SCARA: two parallel vertical axes (base height \(h\), link lengths \(l_1,l_2\)), and a third axis at the end of link 2 that extends vertically <b>downwards</b> by \(d_3\). Set up the DH table.`, q: R`SCARA 的前三轴：两根平行竖轴（底座高 \(h\)，杆长 \(l_1,l_2\)），第三轴在杆 2 末端竖直<b>向下</b>伸缩 \(d_3\)。列 DH 表。`, s: [R`轴 1：\(\{0\}\) 放地面，\((0,0,h,\theta_1)\)`, R`轴 1、2 平行，相距 \(l_1\)：\((0,l_1,0,\theta_2)\)`, R`轴 3 与轴 2 平行但方向相反，绕 \(\hat{\mathbf x}_2\) 翻 180°，相距 \(l_2\)：\((180^\circ,l_2,d_3,0)\)`, R`检查：\(\theta_1=\theta_2=0\) 时末端应在 \((l_1+l_2,\ 0,\ h-d_3)\)`], a: R`\((0,0,h,\theta_1)\)、\((0,l_1,0,\theta_2)\)、\((180^\circ,l_2,d_3,0)\)` },
      { en: R`The modified DH table of a spatial 3R arm is \((0,0,h,\theta_1)\), \((90^\circ,0,0,\theta_2)\), \((0,l_2,0,\theta_3)\), tool \((0,l_3,0,0)\). Write down the standard DH table of the same arm.`, q: R`某空间 3R 的改进 DH 表是 \((0,0,h,\theta_1)\)、\((90^\circ,0,0,\theta_2)\)、\((0,l_2,0,\theta_3)\)、工具 \((0,l_3,0,0)\)。写出同一台臂的标准 DH 表。`, s: ['标准 DH 的第 i 行 = 本行的 θ、d + 改进表下一行的 a、α', R`第 1 行：\(\theta_1,\ d=h,\ a=0,\ \alpha=90^\circ\)`, R`第 2 行：\(\theta_2,\ d=0,\ a=l_2,\ \alpha=0\)`, R`第 3 行：\(\theta_3,\ d=0,\ a=l_3,\ \alpha=0\)`], a: R`按 \((\theta_i,d_i,a_i,\alpha_i)\)：\((\theta_1,h,0,90^\circ)\)、\((\theta_2,0,l_2,0)\)、\((\theta_3,0,l_3,0)\)` }
    ],
    summary: [
      { t: '归 x 管', d: '两轴之间的距离和扭角，连杆常数', f: R`a_{i-1},\ \alpha_{i-1}` },
      { t: '归 z 管', d: '沿轴的偏距和绕轴的转角，其中一个是关节变量', f: R`d_i,\ \theta_i` },
      { t: '一行一个矩阵', d: '拧、推、转、抬，从左往右乘', f: R`\mathbf R_x(\alpha_{i-1})\mathbf D_x(a_{i-1})\mathbf R_z(\theta_i)\mathbf D_z(d_i)` },
      { t: '五步贴法', d: '画轴、公垂线、定 z、定 x、补 y 和两端' },
      { t: '特殊情形', d: '平行：公垂线任选，常取 d = 0；相交：a = 0，x 垂直于两轴平面', f: R`\hat{\mathbf x}_{i-1}\parallel\pm(\hat{\mathbf z}_{i-1}\times\hat{\mathbf z}_i)` },
      { t: '两种约定', d: '改进：近端；标准：远端。表和公式要配套', f: R`\text{Craig: }\alpha_{i-1},a_{i-1}\quad\text{标准: }a_i,\alpha_i` }
    ],
    read: [
      { b: 'craig', s: '第 3 章（按索引查 "Denavit"）', t: '读改进 DH 的贴坐标系步骤和例题' },
      { b: 'mr', s: '附录 C', t: '读同一套改进 DH 和指数积写法的对应关系' }
    ]
  });
})();
