/* ED160028 第 3 章：DH 参数与正运动学 */
(function () {
  const { rotx, rotz, mul, rt, pt, I, fmt, seg, rad, deg, range, add, sub, scale, dh, dhc, chain, clamp } = LA, PI = Math.PI, B = window.LIB_ed160028;
  const D = v => v + '°', ax = (T, k) => [T[0][k], T[1][k], T[2][k]];
  /* 三轴"拟人臂"：d1=.6, a2=.8, a3=.6 */
  const A3 = q => [dh(q[0], .6, 0, PI / 2), dh(q[1], 0, .8, 0), dh(q[2], 0, .6, 0)];
  const SC = q => [dh(q[0], .9, .7, 0), dh(q[1], 0, .5, PI), dh(0, q[2], 0, 0), dh(q[3], .1, 0, 0)];

  RCI.chapter(3, {
    title: 'DH 参数与正运动学', en: 'DH Parameters and Forward Kinematics',
    intro: { need: '第 2 章的齐次变换和"绕自身轴右乘"。', goals: ['说出 θ、d、a、α 四个参数各量的是什么', '按规则给一台串联机器人立坐标系、填 DH 表', '由 DH 表写出每一节的齐次变换，连乘得到末端位姿', '处理两轴平行、相交、移动关节这几种特殊情形', '分清标准 DH 和 Craig 改进 DH'] },
    steps: [
      {
        sec: 'A 四个参数', title: '两根关节轴之间，要记几个数',
        g: { q: '空间里两条歪着的直线（两根关节轴），要说清它们的相对位置，最少要几个数？', o: ['2 个：最短距离和夹角', '6 个，和两个刚体一样', '3 个：三个方向的距离'], a: 0, why: '直线沿自己滑动、绕自己转动都看不出区别，所以只剩两件事：离多远、歪多少。这两个数造好就定死；再加下一步的两个关节数，一节一共 4 个，代替原来的 6 个。' },
        why: ['第 2 章说相邻两节连杆的位姿要 6 个数。六轴机器人就要 36 个，太多。', '关节轴是<b>直线</b>，利用这一点能少记几个数。', '日常：上下错开的两根晾衣绳，要怎样向别人说清它们的摆法｜工业现场：厂家给的机器人尺寸表就是按这几个数列的'],
        q: '两根关节轴的相对摆法，靠哪些数说清？',
        body: '连杆 \\(i\\) 两头各有一根关节轴。同时垂直于两根轴的最短线段叫<b>公法线</b>（gemeinsame Normale）。由它量出两个数，造好以后就不再变：<ul><li><b>连杆长度</b> \\(a_i\\)（Gliedlänge）：公法线的长度</li><li><b>连杆扭角</b> \\(\\alpha_i\\)（Verwindung）：绕公法线，从前一根轴转到后一根轴的角</li></ul>拖动两个旋钮，看蓝色连杆怎样变形。',
        bodyS: '手里拿一根擀面杖，两头各插一根筷子。擀面杖多长，就是 \\(a\\)；从一头看过去，两根筷子<b>错开了多少角度</b>，就是 \\(\\alpha\\)。<br>连杆外形可以千奇百怪，对运动来说只有这两个数有用。画面里金色的就是那根擀面杖。',
        one: '连杆只留两个数：公法线长 a，扭角 α。', next: '连杆固定好了，关节转起来又用哪两个数？',
        mis: 'a 是连杆的实际外形长度——a 只是两根轴的最短距离。弯成 L 形的连杆，a 可以比外形短得多，甚至是 0。',
        scene: '3d', cam: { target: [.55, 0, .1], r: 4, th: -1.0, ph: .42 },
        knobs: [{ k: 'a', label: '长度 \\(a\\)', min: 0, max: 1.6, step: .05, val: 1.2, unit: ' m' }, { k: 'al', label: '扭角 \\(\\alpha\\)', min: -90, max: 90, step: 1, val: 50, fmt: D }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -1 }); s.z0 = w.arrow([0, 0, -.9], [0, 0, 1.15], { c: 'gray', r: .022 }); s.z1 = w.arrow([0, 0, 0], [0, 0, 1], { c: 'blue', r: .022 }); s.n = w.cyl([0, 0, 0], [1, 0, 0], .035, { c: 'yellow' }); s.j0 = w.cyl([0, 0, -.16], [0, 0, .16], .13, { c: 'orange' }); s.j1 = w.cyl([0, 0, 0], [0, 0, 1], .13, { c: 'orange' }); s.body = w.line([[0, 0, 0], [0, 0, 1]], { c: 'blue', r: .055, op: .45 }); s.ref = w.line([[0, 0, 0], [0, 0, 1]], { c: 'gray', dash: true }); s.arc = w.line([[0, 0, 0], [0, 0, 1]], { c: 'red', r: .014 }); s.l = [w.label('z0', '关节 i 的轴', [0, 0, 1.2], 'dim'), w.label('z1', '关节 i+1 的轴', [0, 0, 1.2], 'blue'), w.label('a', 'a', [0, 0, 0], 'gold'), w.label('al', 'α', [0, 0, 0], 'red')]; },
        tick(w, s, t) { const k = s.locked ? 1 : seg(t, .3, 1.6), al = rad(s.al), z = [0, -Math.sin(al), Math.cos(al)], p = [s.a, 0, 0]; s.z1.set(add(p, scale(z, -.9)), add(p, scale(z, 1.15))); s.n.set([0, 0, 0], [s.a * k + 1e-3, 0, 0]); s.j1.set(add(p, scale(z, -.16)), add(p, scale(z, .16))); s.body.set(range(13, i => { const u = i / 12; return [s.a * u, 0, .32 * Math.sin(PI * u)]; })); s.ref.set([p, add(p, [0, 0, .9])]); s.arc.set(range(21, i => { const b = al * i / 20; return add(p, [0, -.7 * Math.sin(b), .7 * Math.cos(b)]); })); s.n.show(!s.locked); s.ref.show(!s.locked); s.arc.show(!s.locked); s.l[1].at(add(p, scale(z, 1.2))); s.l[2].at([s.a / 2, 0, -.18]).show(!s.locked); s.l[3].at(add(p, [0, -.8 * Math.sin(al / 2), .8 * Math.cos(al / 2)])).show(!s.locked && Math.abs(s.al) > 5); }
      },
      {
        sec: 'A 四个参数', title: '关节这边的两个数：d 和 θ',
        why: ['上一步的 a、α 是连杆造好就定死的。', '一根关节轴上连着前后两根公法线，它们之间的错位就是剩下两个数。', '日常：旋转楼梯的上下两级，错开一个高度和一个角度｜工业现场：转动关节的编码器读数就是 θ，移动关节的光栅尺读数就是 d'],
        q: '关节动起来，变的是哪个数？',
        body: '关节 \\(i\\) 的轴上，前一根公法线（\\(x_{i-1}\\) 方向）和后一根公法线（\\(x_i\\) 方向）之间：<ul><li><b>关节偏距</b> \\(d_i\\)：沿轴量，两根公法线的距离</li><li><b>关节角</b> \\(\\theta_i\\)：绕轴量，从前一根转到后一根的角</li></ul>转动关节 \\(\\theta_i\\) 是变量、\\(d_i\\) 固定；移动关节反过来，\\(d_i\\) 是变量、\\(\\theta_i\\) 固定。所以每个关节始终<b>只有一个数在变</b>。',
        bodyS: '一根旗杆，上下各伸出一根横杆。两根横杆<b>高差多少</b>是 \\(d\\)，<b>方向差多少</b>是 \\(\\theta\\)。<br>门的合页：高差固定，角度在变。抽屉：角度固定，距离在变。旋钮拧哪个，就相当于装了哪种关节。',
        one: '沿轴错开 d，绕轴错开 θ；转动关节变 θ，移动关节变 d。', next: '四个数凑齐了，怎么变成一个齐次变换？',
        scene: '3d', cam: { target: [.3, 0, .35], r: 4.2, th: -1.0, ph: .4 },
        knobs: [{ type: 'chips', k: 'm', label: '关节类型', opts: [['r', '转动：变 θ'], ['p', '移动：变 d']], val: 'r' }, { k: 'q', label: '关节变量', min: 0, max: 1, step: .01, val: .55, fmt: v => Math.round(v * 100) + '%' }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -.7 }); w.cyl([0, 0, -.65], [0, 0, 1.5], .02, { c: 'gray' }); w.label('ax', '关节 i 的轴（z 轴）', [0, 0, 1.6], 'blue'); w.cyl([-1.1, 0, 0], [0, 0, 0], .05, { c: 'gray' }); s.r0 = w.arrow([0, 0, 0], [1.3, 0, 0], { c: 'red', r: .018 }); s.r1 = w.arrow([0, 0, 0], [1, 0, 0], { c: 'red', r: .03 }); s.lk = w.cyl([0, 0, 0], [1, 0, 0], .05, { c: 'blue' }); s.j = w.cyl([0, 0, -.14], [0, 0, .14], .13, { c: 'orange' }); s.d = w.cyl([0, 0, 0], [0, 0, 1], .04, { c: 'yellow' }); s.gh = w.line([[0, 0, 0], [1, 0, 0]], { c: 'red', dash: true }); s.arc = w.line([[0, 0, 0], [0, 0, 1]], { c: 'purple', r: .016 }); s.l = [w.label('x0', 'x_{i−1}'.replace('_{', '').replace('}', ''), [1.35, 0, 0], 'red'), w.label('x1', 'xi', [0, 0, 0], 'red'), w.label('d', 'd', [0, 0, 0], 'gold'), w.label('t', 'θ', [0, 0, 0], 'dark')]; s.l[0].set('\\(x_{i-1}\\)'); s.l[1].set('\\(x_i\\)'); },
        tick(w, s, t) { const k = seg(t, .2, 1.2), th = s.m === 'r' ? rad(-20 + 160 * s.q) * k : rad(50), d = s.m === 'p' ? .15 + .9 * s.q * k : .55, u = [Math.cos(th), Math.sin(th), 0], o = [0, 0, d]; s.v = [th, d]; s.r1.set(o, add(o, scale(u, 1.35))); s.lk.set(o, add(o, scale(u, 1.0))); s.j.set([0, 0, d - .13], [0, 0, d + .13]); s.d.set([0, 0, 0], o); s.gh.set([o, add(o, [1.2, 0, 0])]); s.arc.set(range(25, i => [.62 * Math.cos(th * i / 24), .62 * Math.sin(th * i / 24), d])); s.l[1].at(add(o, scale(u, 1.42))); s.l[2].at([-.12, 0, d / 2]); s.l[3].at([.78 * Math.cos(th / 2), .78 * Math.sin(th / 2), d]); },
        info: s => `\\(\\theta_i=${fmt(deg((s.v || [0, 0])[0]), 0)}^\\circ\\)${s.m === 'r' ? '（变）' : '（固定）'}　\\(d_i=${fmt((s.v || [0, 0])[1])}\\) m${s.m === 'p' ? '（变）' : '（固定）'}`
      },
      {
        sec: 'A 四个参数', title: '四个动作，一个矩阵',
        why: ['四个数单看没用，要变成能连乘的矩阵。', '动作顺序固定，写成一个公式背一次就够。', '日常：按步骤折纸，顺序错了就折不成｜工业现场：控制器每个周期就是把 6 张这样的矩阵乘起来'],
        q: '怎样用 θ、d、a、α 把一个坐标系搬到下一个？',
        body: '从坐标系 \\(i-1\\) 出发，每步都沿<b>当前</b>的轴做，所以依次右乘：\\[{}^{i-1}_{\\ \\ i}\\mathbf T=\\mathbf R_z(\\theta_i)\\,\\mathbf T_z(d_i)\\,\\mathbf T_x(a_i)\\,\\mathbf R_x(\\alpha_i)\\]乘开就是<b>标准 DH 矩阵</b>：\\[\\begin{bmatrix}c\\theta&-s\\theta\\,c\\alpha&s\\theta\\,s\\alpha&a\\,c\\theta\\\\s\\theta&c\\theta\\,c\\alpha&-c\\theta\\,s\\alpha&a\\,s\\theta\\\\0&s\\alpha&c\\alpha&d\\\\0&0&0&1\\end{bmatrix}\\]\\(c,s\\) 是 cos、sin 的简写。拖"进度"看坐标系一步步走过去。',
        bodyS: '给一只小机器人四条口令：<br>① 绕竖轴<b>转</b> θ　② 沿竖轴<b>升</b> d　③ 沿自己的红轴<b>走</b> a　④ 绕红轴<b>翻</b> α<br>四条口令走完，正好站到下一个关节上，姿势也对。每条口令都按它<b>自己当时</b>的方向执行。画面里的淡影是它路过的地方。',
        one: '先绕 z 转、沿 z 移，再沿 x 移、绕 x 转。', next: '口令有了，坐标系到底该贴在机器人的哪里？',
        hard: '左半边（绕 z、沿 z）和右半边（沿 x、绕 x）各自合并：\\[\\begin{bmatrix}c\\theta&-s\\theta&0&0\\\\s\\theta&c\\theta&0&0\\\\0&0&1&d\\\\0&0&0&1\\end{bmatrix}\\begin{bmatrix}1&0&0&a\\\\0&c\\alpha&-s\\alpha&0\\\\0&s\\alpha&c\\alpha&0\\\\0&0&0&1\\end{bmatrix}\\]第 1 列：\\((c\\theta,s\\theta,0)\\)，是新的 x 轴，<b>没有 z 分量</b>，这正是"x_i 垂直于 z_{i−1}"。最后一列前两个数是 \\(a\\) 乘第 1 列，说明新原点就在新 x 轴的方向上。',
        ex: { q: '\\(\\theta=90^\\circ,\\ d=0.4,\\ a=0.3,\\ \\alpha=90^\\circ\\)。写出 DH 矩阵。', s: ['\\(c\\theta=0,\\ s\\theta=1,\\ c\\alpha=0,\\ s\\alpha=1\\)', '逐格代入：第 1 行 \\((0,\\ -1\\cdot0,\\ 1\\cdot1,\\ 0.3\\cdot0)=(0,0,1,0)\\)', '第 2 行 \\((1,\\ 0,\\ 0,\\ 0.3)\\)，第 3 行 \\((0,\\ 1,\\ 0,\\ 0.4)\\)'], a: '\\(\\begin{bmatrix}0&0&1&0\\\\1&0&0&0.3\\\\0&1&0&0.4\\\\0&0&0&1\\end{bmatrix}\\)，新 z 轴指向旧 x 轴' },
        scene: '3d', cam: { target: [.45, .3, .4], r: 3.9, th: -.9, ph: .42 },
        knobs: [{ k: 'th', label: '\\(\\theta\\)', min: -180, max: 180, step: 1, val: 50, fmt: D }, { k: 'd', label: '\\(d\\)', min: 0, max: 1, step: .05, val: .6 }, { k: 'a', label: '\\(a\\)', min: 0, max: 1.2, step: .05, val: .9 }, { k: 'al', label: '\\(\\alpha\\)', min: -180, max: 180, step: 1, val: 70, fmt: D }],
        build(w, s) { w.ground({ size: 4, step: .5 }); w.frame(I(4), .7, { label: '{i−1}' }); s.gh = range(4, () => w.frame(I(4), .4, { op: .25 })); s.f = w.frame(I(4), .7, { label: '{i}' }); s.rd = w.cyl([0, 0, 0], [0, 0, 1], .022, { c: 'yellow' }); s.ra = w.cyl([0, 0, 0], [0, 0, 1], .022, { c: 'orange' }); s.l = w.label('s', '', [0, 0, 0], 'dark'); },
        tick(w, s, t) { const u = (t % 9) / 1.6, k = i => LA.ease(clamp(u - i, 0, 1)), T = [dh(rad(s.th) * k(.3), 0, 0, 0), dh(0, s.d * k(1.3), 0, 0), dh(0, 0, s.a * k(2.3), 0), dh(0, 0, 0, rad(s.al) * k(3.3))], C = chain(T); s.f.set(C[4]); const F = [dh(rad(s.th), 0, 0, 0), dh(rad(s.th), s.d, 0, 0), dh(rad(s.th), s.d, s.a, 0)]; s.gh.forEach((g, i) => { if (F[i]) g.set(F[i]); g.show(!!F[i] && u > i + 1.3); }); s.rd.set([0, 0, 0], [0, 0, s.d * k(1.3)]); s.ra.set([0, 0, s.d * k(1.3)], LA.t(C[4])); const n = clamp(Math.floor(u - .3), 0, 4); s.l.set(['① 绕 z 转 θ', '② 沿 z 移 d', '③ 沿 x 移 a', '④ 绕 x 转 α', '到位'][n]).at(add(LA.t(C[4]), [0, 0, .85])); },
        info: s => `\\(\\mathbf T=${LA.tex(dh(rad(s.th), s.d, s.a, rad(s.al)))}\\)`
      },
      {
        sec: 'B 立坐标系', title: '坐标系贴在哪：五步规则',
        why: ['DH 公式只在坐标系<b>按规则</b>立好时才成立。', '考试里"立坐标系 + 填表"是最常见的开头题，一步错全错。', '日常：量身高要脱鞋贴墙，规矩统一数字才能比｜工业现场：换一家软件导入模型，DH 约定不对，机器人就会"散架"'],
        q: '每节连杆的坐标系该贴在哪里、朝哪边？',
        body: '标准 DH：坐标系 \\(i\\) 贴在连杆 \\(i\\) 的<b>远端</b>。<ol><li>\\(z_{i-1}\\) 沿关节 \\(i\\) 的轴（所以 \\(z_0\\) 是关节 1 的轴）</li><li>作 \\(z_{i-1}\\) 与 \\(z_i\\) 的公法线，它和 \\(z_i\\) 的交点是原点 \\(O_i\\)</li><li>\\(x_i\\) 沿公法线，从 \\(z_{i-1}\\) 指向 \\(z_i\\)</li><li>\\(y_i\\) 由右手定则补上</li><li>最后一个坐标系贴在末端</li></ol>点"下一步"，看三轴臂的坐标系依次立起来。',
        bodyS: '像给一串竹节贴标签。每张标签有固定贴法：<b>蓝轴</b>对准下一个会转的轴，<b>红轴</b>从上一根轴指向这一根轴，绿轴自动就定了。<br>按这个贴法，谁来贴都差不多一样，数字才能放进同一个公式。点按钮，一张一张看它们贴上去。',
        one: '先定所有 z（关节轴），再用公法线定 x 和原点，最后补 y。', next: '标签贴好了，怎么读出整张 DH 表？',
        hard: '两种特殊情形：<br>• \\(z_{i-1}\\) 与 \\(z_i\\) <b>相交</b>：公法线长 0，\\(a_i=0\\)，原点放在交点，\\(x_i\\) 取同时垂直于两轴的方向（\\(\\pm z_{i-1}\\times z_i\\)，正负任选）。<br>• \\(z_{i-1}\\) 与 \\(z_i\\) <b>平行</b>：公法线有无数条，选一条让 \\(d_i=0\\) 的最省事。<br>所以 DH 表不唯一，但算出的末端位姿一定相同。',
        mis: 'z_i 贴在关节 i 上——标准 DH 里 \\(z_i\\) 是关节 <b>i+1</b> 的轴。贴在关节 \\(i\\) 上的是 Craig 改进 DH，后面会比较。',
        scene: '3d', cam: { target: [.45, .1, .65], r: 3.7, th: -1.15, ph: .35 },
        knobs: [{ type: 'button', label: '下一步 ▶', on(s) { s.n = ((s.n == null ? 5 : s.n) + 1) % 6; } }],
        build(w, s) {
          const T = chain(A3([rad(25), rad(55), rad(-75)])); s.T = T; w.ground({ size: 3, step: .5 }); w.arm(T, { r: .07, op: .55 }); s.z = T.slice(0, 3).map((M, i) => { const p = LA.t(M), z = ax(M, 2); return [w.cyl(add(p, scale(z, -.75)), add(p, scale(z, .8)), .01, { c: 'gold' }), w.arrow(p, add(p, scale(z, .5)), { c: 'blue', r: .017 }), w.label('z' + i, '\\(z_' + i + '\\)', add(p, scale(z, .56)), 'blue')]; }); const p3 = LA.t(T[3]), z3 = ax(T[3], 2); s.z.push([w.cyl([0, 0, 0], [0, 0, 0], .01), w.arrow(p3, add(p3, scale(z3, .4)), { c: 'blue', r: .017 }), w.label('z3', '\\(z_3\\)', add(p3, scale(z3, .46)), 'blue')]);
          s.o = T.map((M, i) => [w.sphere(LA.t(M), .05, { c: 'red' }), w.label('o' + i, 'O' + '₀₁₂₃'[i], add(LA.t(M), [0, 0, -.2]), 'dark')]); s.x = T.map((M, i) => { const p = LA.t(M), x = ax(M, 0); return [w.arrow(p, add(p, scale(x, .42)), { c: 'red', r: .017 }), w.label('x' + i, '\\(x_' + i + '\\)', add(p, scale(x, .5)), 'red')]; }); s.y = T.map(M => { const p = LA.t(M), y = ax(M, 1); return w.arrow(p, add(p, scale(y, .36)), { c: 'green', r: .015 }); });
        },
        tick(w, s, t) { const n = s.n == null ? Math.min(5, Math.floor(t / 1.1)) : s.n; s.k = n; s.z.forEach((g, i) => g.forEach((o, j) => o.show(i < 3 ? (n >= 1 || (j === 0)) : n >= 5 && j > 0))); s.o.forEach((g, i) => g.forEach(o => o.show(i < 3 ? n >= 2 : n >= 5))); s.x.forEach((g, i) => g.forEach(o => o.show(i < 3 ? n >= 3 : n >= 5))); s.y.forEach((o, i) => o.show(i < 3 ? n >= 4 : n >= 5)); },
        info: s => ['先找出三根关节轴（金线）', '① \\(z_0,z_1,z_2\\) 分别沿关节 1、2、3 的轴', '② 定原点：\\(z_0,z_1\\) 相交于肩部，\\(O_1\\) 在交点；\\(z_1\\parallel z_2\\)，\\(O_2\\) 在肘部', '③ \\(x_2\\) 沿公法线（大臂方向）；\\(x_1\\) 同时垂直于 \\(z_0,z_1\\)', '④ 右手定则补上 \\(y\\)（绿）', '⑤ 末端坐标系 3：\\(z_3\\) 取与 \\(z_2\\) 平行，\\(x_3\\) 沿小臂'][s.k || 0]
      },
      {
        sec: 'B 立坐标系', title: '读表：一行一个关节',
        why: ['坐标系立好以后，四个数直接在图上量。', '表格写对，后面全是机械计算。', '日常：照着图纸列材料清单｜工业现场：机器人仿真软件建新机型，第一步就是填这张表'],
        q: '怎么从图上读出 θ、d、a、α？',
        body: '逐行问四个问题（第 \\(i\\) 行）：<ul><li>\\(\\theta_i\\)：绕 \\(z_{i-1}\\)，\\(x_{i-1}\\to x_i\\) 转多少？</li><li>\\(d_i\\)：沿 \\(z_{i-1}\\)，\\(O_{i-1}\\) 到公法线多远？</li><li>\\(a_i\\)：沿 \\(x_i\\)，两根 z 轴相距多远？</li><li>\\(\\alpha_i\\)：绕 \\(x_i\\)，\\(z_{i-1}\\to z_i\\) 转多少？</li></ul><table><tr><th>i</th><th>θ</th><th>d</th><th>a</th><th>α</th></tr><tr><td>1</td><td><b>q₁</b></td><td>0.6</td><td>0</td><td>90°</td></tr><tr><td>2</td><td><b>q₂</b></td><td>0</td><td>0.8</td><td>0</td></tr><tr><td>3</td><td><b>q₃</b></td><td>0</td><td>0.6</td><td>0</td></tr></table>',
        bodyS: '每一节就像填一张体检表，四个空格，永远同样的顺序问。<br>点选"第几行"，画面只亮那一节：<b class="warn">黄色</b>是沿蓝轴量的 d，<b style="color:#d97706">橙色</b>是沿红轴量的 a。量到 0 也要老老实实写 0。',
        one: '前两个绕着 / 沿着旧 z 量，后两个沿着 / 绕着新 x 量。', next: '三行表格，怎么变成末端的位置？',
        ex: { q: '用这张表算：\\(q_1=0,\\ q_2=90^\\circ,\\ q_3=-90^\\circ\\) 时末端在哪？', s: ['大臂竖直向上：肘部高度 \\(0.6+0.8=1.4\\)', '小臂相对大臂转 −90°，总角度 \\(q_2+q_3=0\\)，水平向前伸 0.6', '用公式核对：\\(x=c_1(0.8c_2+0.6c_{23})=0.6\\)，\\(z=0.6+0.8s_2+0.6s_{23}=1.4\\)'], a: '(0.6, 0, 1.4) m' },
        scene: '3d', cam: { target: [.45, .1, .65], r: 3.7, th: -1.15, ph: .35 },
        knobs: [{ type: 'chips', k: 'i', label: '看第几行', opts: [[1, '第 1 行'], [2, '第 2 行'], [3, '第 3 行']], val: 1 }, { k: 'q', label: '这一行的 \\(q_i\\)', min: -90, max: 90, step: 1, val: 40, fmt: D }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.arm = w.arm([I(4), I(4), I(4), I(4)], { r: .065, op: .4 }); s.a = w.frame(I(4), .42); s.b = w.frame(I(4), .42); s.d = w.cyl([0, 0, 0], [0, 0, 1], .03, { c: 'yellow' }); s.e = w.cyl([0, 0, 0], [0, 0, 1], .03, { c: 'orange' }); s.arc = w.line([[0, 0, 0], [0, 0, 1]], { c: 'purple', r: .013 }); s.gx = w.line([[0, 0, 0], [0, 0, 1]], { c: 'red', dash: true }); s.l = [w.label('a', '', [0, 0, 0], 'dim'), w.label('b', '', [0, 0, 0], 'dark'), w.label('d', 'd', [0, 0, 0], 'gold'), w.label('e', 'a', [0, 0, 0], 'gold'), w.label('t', 'θ', [0, 0, 0], 'dark')]; },
        tick(w, s) {
          const q = [rad(25), rad(55), rad(-75)]; q[s.i - 1] = rad(s.q); const T = chain(A3(q)), P = T[s.i - 1], N = T[s.i], M = mul(P, dh(q[s.i - 1], [.6, 0, 0][s.i - 1], 0, 0)); s.arm.set(T); s.a.set(P); s.b.set(N); s.d.set(LA.t(P), LA.t(M)); s.e.set(LA.t(M), LA.t(N)); const m = LA.t(M), th = q[s.i - 1]; s.arc.set(range(21, i => pt(P, [.33 * Math.cos(th * i / 20), .33 * Math.sin(th * i / 20), [.6, 0, 0][s.i - 1]]))); s.gx.set([m, add(m, scale(ax(P, 0), .5))]); s.l[0].set(`{${s.i - 1}}`).at(add(LA.t(P), [0, 0, -.22])); s.l[1].set(`{${s.i}}`).at(add(LA.t(N), [0, 0, -.22])); s.l[2].at(LA.lerp(LA.t(P), m, .5)).show(s.i === 1); s.l[3].at(LA.lerp(m, LA.t(N), .55)).show(s.i > 1); s.l[4].at(pt(P, [.45 * Math.cos(th / 2), .45 * Math.sin(th / 2), [.6, 0, 0][s.i - 1]])).show(Math.abs(s.q) > 8);
        },
        info: s => ({ 1: `第 1 行：\\(\\theta_1=q_1=${s.q}^\\circ,\\ d_1=0.6,\\ a_1=0,\\ \\alpha_1=90^\\circ\\)（z₀ 竖直，z₁ 水平）`, 2: `第 2 行：\\(\\theta_2=q_2=${s.q}^\\circ,\\ d_2=0,\\ a_2=0.8,\\ \\alpha_2=0\\)（z₁ 平行于 z₂）`, 3: `第 3 行：\\(\\theta_3=q_3=${s.q}^\\circ,\\ d_3=0,\\ a_3=0.6,\\ \\alpha_3=0\\)` }[s.i])
      },
      {
        sec: 'C 正运动学', title: '连乘起来：末端在哪、朝哪',
        why: ['每一行表给一个矩阵，乘起来就从底座走到末端。', '这就是<b>正运动学</b>（direkte Kinematik）：关节角 → 末端位姿。', '日常：一节节接起来的拐杖，知道每节弯多少就知道杖尖在哪｜工业现场：示教器上显示的 X、Y、Z 就是实时算出来的正运动学'],
        g: { q: '平面双连杆，第 2 个关节角 \\(q_2\\) 是相对第 1 根杆量的。第 2 根杆和水平线的夹角是多少？', o: ['\\(q_2\\)', '\\(q_1+q_2\\)', '\\(q_1-q_2\\)'], a: 1, why: '第 2 根杆长在第 1 根杆上。第 1 根先歪了 \\(q_1\\)，第 2 根在这基础上再歪 \\(q_2\\)，角度累加。' },
        q: 'DH 表怎么变成末端的位置？',
        body: '\\[{}^{0}_{n}\\mathbf T(\\mathbf q)={}^{0}_{1}\\mathbf T(q_1)\\;{}^{1}_{2}\\mathbf T(q_2)\\cdots{}^{n-1}_{\\ \\ \\ n}\\mathbf T(q_n)\\]平面双连杆（\\(d=0,\\ \\alpha=0\\)）乘开后：\\[\\begin{aligned}x&=l_1c_1+l_2c_{12}\\\\y&=l_1s_1+l_2s_{12},\\quad\\varphi=q_1+q_2\\end{aligned}\\]\\(c_1=\\cos q_1\\)，\\(c_{12}=\\cos(q_1+q_2)\\)，以后都这样简写。几何上就是两段向量首尾相接。给定 \\(\\mathbf q\\)，答案<b>唯一</b>。',
        bodyS: '从家出发：先朝 \\(q_1\\) 方向走一段 \\(l_1\\)；到路口，在<b>原来方向的基础上</b>再拐 \\(q_2\\)，走一段 \\(l_2\\)。终点只有一个。<br>画面里红虚线是每段路的横向距离，绿虚线是纵向距离。横的加起来是 x，竖的加起来是 y，角度一路累加。',
        one: '正运动学 = 矩阵连乘 = 一段段向量首尾相接，答案唯一。', next: '真机里还有移动关节和朝下的轴，表怎么填？',
        hard: '矩阵验证：\\[\\begin{bmatrix}c_1&-s_1&l_1c_1\\\\s_1&c_1&l_1s_1\\\\0&0&1\\end{bmatrix}\\begin{bmatrix}c_2&-s_2&l_2c_2\\\\s_2&c_2&l_2s_2\\\\0&0&1\\end{bmatrix}\\]右上角：\\(l_2(c_1c_2-s_1s_2)+l_1c_1=l_2c_{12}+l_1c_1\\)，用到了 \\(\\cos(a+b)=\\cos a\\cos b-\\sin a\\sin b\\)。',
        ex: { q: '\\(l_1=1,\\ l_2=1,\\ q_1=30^\\circ,\\ q_2=60^\\circ\\)。求末端位置和朝向。', s: ['\\(x=\\cos30^\\circ+\\cos90^\\circ=0.866+0=0.866\\)', '\\(y=\\sin30^\\circ+\\sin90^\\circ=0.5+1=1.5\\)', '\\(\\varphi=30^\\circ+60^\\circ=90^\\circ\\)'], a: '(0.866, 1.5)，第 2 根杆朝正上方' },
        scene: '2d', view: { x: [-2.3, 2.7], y: [-1.6, 2.4] },
        knobs: [{ k: 'q1', label: '\\(q_1\\)', min: -180, max: 180, step: 1, val: 30, fmt: D }, { k: 'q2', label: '\\(q_2\\)', min: -180, max: 180, step: 1, val: 60, fmt: D }],
        draw(g, s, t) {
          const q = [rad(s.q1), rad(s.q2)], P = B.fk(q, [1, 1]), [o, e, p] = P; s.p = p; g.grid(1); g.arrow(-2.2, 0, 2.6, 0, { c: 'gray', w: 1.5, label: 'x' }); g.arrow(0, -1.5, 0, 2.3, { c: 'gray', w: 1.5, label: 'y' });
          if (!s.locked) { g.line(o[0], o[1], e[0], 0, { c: 'red', w: 3 }); g.line(e[0], 0, p[0], 0, { c: 'orange', w: 6, a: .5 }); g.line(e[0], 0, ...e, { c: 'green', dash: true }); g.line(e[0], e[1], p[0], e[1], { c: 'red', dash: true }); g.line(p[0], e[1], ...p, { c: 'green', dash: true }); g.arc(...e, .5, 0, q[0] + q[1], { c: 'purple', wedge: true, label: 'q₁+q₂', w: 2 }); }
          g.arc(0, 0, .38, 0, q[0], { c: 'gold', wedge: true, label: 'q₁' }); g.line(...e, e[0] + .8 * Math.cos(q[0]), e[1] + .8 * Math.sin(q[0]), { c: 'gray', dash: true }); g.arc(...e, .28, q[0], q[0] + q[1], { c: 'gold', wedge: true, label: s.locked ? 'q₂' : '' }); B.base2(g, 0, 0, { w: .24 }); B.arm2(g, P); g.text(...p, '末端', { c: 'red', bold: 1, dy: -20 });
        },
        info: s => `\\(x=\\cos ${s.q1}^\\circ+\\cos(${s.q1 + s.q2}^\\circ)=\\) <b>${fmt((s.p || [0, 0])[0], 3)}</b><br>\\(y=\\sin ${s.q1}^\\circ+\\sin(${s.q1 + s.q2}^\\circ)=\\) <b>${fmt((s.p || [0, 0])[1], 3)}</b>　\\(\\varphi=${s.q1 + s.q2}^\\circ\\)`
      },
      {
        sec: 'C 正运动学', title: 'SCARA：滑轨和朝下的 z 轴',
        why: ['前面全是转动关节。SCARA 有一根移动关节，而且朝下。', '一个例子把平行轴、180° 扭角、移动关节都练到。', '日常：缝纫机针上下走，机架左右摆｜工业现场：电路板插件、螺丝锁付大量使用 SCARA'],
        q: '遇到移动关节和朝下的轴，表怎么填？',
        body: '四根轴全部竖直。关节 3 往下滑，取 \\(z_2\\) <b>朝下</b>，这样 \\(q_3\\) 增大就是下降，于是 \\(\\alpha_2=180^\\circ\\)。<table><tr><th>i</th><th>θ</th><th>d</th><th>a</th><th>α</th></tr><tr><td>1</td><td><b>q₁</b></td><td>0.9</td><td>0.7</td><td>0</td></tr><tr><td>2</td><td><b>q₂</b></td><td>0</td><td>0.5</td><td>180°</td></tr><tr><td>3</td><td>0</td><td><b>q₃</b></td><td>0</td><td>0</td></tr><tr><td>4</td><td><b>q₄</b></td><td>0.1</td><td>0</td><td>0</td></tr></table>连乘后末端位置：\\[\\mathbf p=\\begin{bmatrix}0.7c_1+0.5c_{12}\\\\0.7s_1+0.5s_{12}\\\\0.9-q_3-0.1\\end{bmatrix}\\]末端 z 轴永远竖直向下。',
        bodyS: '前两节手臂像钟表的两根针，只在水平面里扫；第三节像一根<b>往下戳的针</b>；第四节让针<b>原地打转</b>。<br>把第三个坐标系的蓝轴朝下贴，"往下走"就变成"正的"，读数舒服。拖四个旋钮，看每个只管一件事。',
        one: '移动关节：d 是变量；z 轴朝向自己选，选得让变量方向顺手。', next: '六个关节、六行表，算出来是什么样？',
        ex: { q: '\\(q_1=0,\\ q_2=90^\\circ,\\ q_3=0.2,\\ q_4=0\\)。求末端位置。', s: ['\\(x=0.7\\cos0+0.5\\cos90^\\circ=0.7\\)', '\\(y=0.7\\sin0+0.5\\sin90^\\circ=0.5\\)', '\\(z=0.9-0.2-0.1=0.6\\)'], a: '(0.7, 0.5, 0.6) m' },
        scene: '3d', cam: { target: [.5, .1, .55], r: 3.6, th: -1.1, ph: .42 },
        knobs: [{ k: 'a', label: '\\(q_1\\)', min: -130, max: 130, step: 1, val: -20, fmt: D }, { k: 'b', label: '\\(q_2\\)', min: -140, max: 140, step: 1, val: 60, fmt: D }, { k: 'c', label: '\\(q_3\\) 下降', min: 0, max: .6, step: .01, val: .25, unit: ' m' }, { k: 'd', label: '\\(q_4\\)', min: -180, max: 180, step: 1, val: 0, fmt: D }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.col = w.cyl([0, 0, 0], [0, 0, .82], .09, { c: 'gray' }); s.l1 = w.group(); w.box([-.35, 0, 0], [.86, .16, .12], { c: 'blue', in: s.l1 }); w.cyl([-.7, 0, -.1], [-.7, 0, .1], .11, { c: 'orange', in: s.l1 }); s.l2 = w.group(); w.box([-.25, 0, -.12], [.62, .14, .11], { c: 'blue', in: s.l2 }); w.cyl([-.5, 0, -.19], [-.5, 0, .02], .1, { c: 'orange', in: s.l2 }); w.cyl([0, 0, -.2], [0, 0, 0], .08, { c: 'orange', in: s.l2 }); s.q = w.cyl([0, 0, 0], [0, 0, 1], .03, { c: 'purple' }); s.h = w.group(); w.box([0, 0, -.03], [.05, .18, .05], { c: 'ink', in: s.h }); s.f = range(4, i => w.frame(I(4), .26, { label: `{${[0, 1, 2, 4][i]}}` })); w.box([.7, .5, .02], [.3, .3, .04], { c: 'green', op: .5 }); },
        tick(w, s) { const q = [rad(s.a), rad(s.b), s.c, rad(s.d)], T = chain(SC(q)); s.T = T; s.l1.set(T[1]); s.l2.set(rt(rotz(q[0] + q[1]), LA.t(T[2]))); const p = LA.t(T[4]); s.q.set([p[0], p[1], .9 + .35 - s.c], p); s.h.set(T[4]);[0, 1, 2, 4].forEach((k, i) => s.f[i].set(T[k])); },
        info: s => { const p = s.T ? LA.t(s.T[4]) : [0, 0, 0]; return `末端 \\(\\mathbf p\\) = (${p.map(v => fmt(v)).join(', ')}) m，朝向角 \\(q_1+q_2-q_4\\) = ${s.a + s.b - s.d}°`; }
      },
      {
        sec: 'C 正运动学', title: '六轴臂：六行表，一条链',
        why: ['前面的零件凑齐了，可以处理真正的工业臂。', '这台课程用的六轴臂后面还会反复出现。', '日常：从肩膀一路数到指尖｜工业现场：绝大多数六轴臂后三根轴交于一点（球形手腕），表里会多出好几个 0'],
        q: '六个关节的机器人，表和结果是什么样？',
        body: '<table><tr><th>i</th><th>θ</th><th>d</th><th>a</th><th>α</th></tr><tr><td>1</td><td>q₁</td><td>0.4</td><td>0</td><td>90°</td></tr><tr><td>2</td><td>q₂</td><td>0</td><td>0.5</td><td>0</td></tr><tr><td>3</td><td>q₃</td><td>0</td><td>0</td><td>90°</td></tr><tr><td>4</td><td>q₄</td><td>0.45</td><td>0</td><td>−90°</td></tr><tr><td>5</td><td>q₅</td><td>0</td><td>0</td><td>90°</td></tr><tr><td>6</td><td>q₆</td><td>0.18</td><td>0</td><td>0</td></tr></table>第 4、5、6 根轴交于一点，叫<b>腕心</b>（Handwurzelpunkt）。动 \\(q_4,q_5,q_6\\) 时腕心<b>不动</b>。手算到第 3 行就够辛苦了，剩下交给程序。',
        bodyS: '前三个旋钮负责把<b>手腕</b>送到某个地方，后三个旋钮只让手<b>原地转头</b>。<br>金色小球就是手腕中心。动后三个旋钮时盯着它：它一动不动。这个设计让第 5 章的反算轻松很多。',
        one: '前三轴管腕心位置，后三轴管姿态。', next: '别的书上 DH 表长得不一样，是谁错了？',
        note: '\\(q_3=90^\\circ\\) 时小臂和大臂伸成一条直线，这是这张表选的零位。换一种零位，θ 那一列就要加一个固定的偏置角。',
        scene: '3d', cam: { target: [.3, 0, .6], r: 3.3, th: -1.1, ph: .34 },
        knobs: range(6, i => ({ k: 'q' + (i + 1), label: `\\(q_${i + 1}\\)`, min: -180, max: 180, step: 1, val: [20, 65, 40, 0, 50, 0][i], fmt: D })),
        build(w, s) { w.ground({ size: 3, step: .25 }); s.r = B.robot6(w, { op: .75 }); s.f = range(7, i => w.frame(I(4), i === 0 || i === 6 ? .28 : .19, { label: [0, 6].includes(i) ? `{${i}}` : null })); s.w = w.sphere([0, 0, 0], .075, { c: 'yellow' }); s.l = w.label('w', '腕心', [0, 0, 0], 'gold'); },
        tick(w, s) { const q = range(6, i => rad(s['q' + (i + 1)])); s.r.set(q); const T = s.r.T; s.T = T[6]; s.wc = LA.t(T[4]); s.f.forEach((f, i) => f.set(T[i])); s.w.at(s.wc); s.l.at(add(s.wc, [0, 0, .08])); },
        info: s => `\\({}^{0}_{6}\\mathbf T=${LA.tex(s.T || I(4))}\\)<br>腕心 (${(s.wc || [0, 0, 0]).map(v => fmt(v)).join(', ')})`
      },
      {
        sec: 'C 正运动学', title: '标准 DH 和 Craig 改进 DH',
        why: ['参考书里两种约定都有：Siciliano 用标准的，Craig 用改进的。', '混用是最隐蔽的错误：表格看着很像，结果全错。', '日常：日期 03/04，有人读三月四日，有人读四月三日｜工业现场：用厂家给的 DH 表之前，先问清是哪一种'],
        g: { q: '同一台机器人，分别用标准 DH 和 Craig 改进 DH 建模。算出来的末端位姿会一样吗？', o: ['不一样，两种约定互相矛盾', '一样，只是中间坐标系不同', '只有平面机器人才会一样'], a: 1, why: '约定只决定中间坐标系贴在哪。底座和末端的真实位置不受影响。' },
        q: '别的书上表长得不一样，是谁错了？',
        body: '<table><tr><th></th><th>标准 DH（本课）</th><th>Craig 改进 DH</th></tr><tr><td>坐标系 i 贴在</td><td>连杆 i 的<b>远端</b></td><td>连杆 i 的<b>近端</b></td></tr><tr><td>\\(z_i\\) 是</td><td>关节 i+1 的轴</td><td>关节 i 的轴</td></tr><tr><td>乘法顺序</td><td>\\(R_z\\,T_z\\,T_x\\,R_x\\)</td><td>\\(R_x\\,T_x\\,R_z\\,T_z\\)</td></tr><tr><td>同一行里的 a、α</td><td>\\(a_i,\\alpha_i\\)</td><td>\\(a_{i-1},\\alpha_{i-1}\\)</td></tr></table>判断方法：看关节 1 那一行。改进 DH 的第一行通常是 \\(\\alpha_0=a_0=0\\)，并且最后要单独补一个工具变换。',
        bodyS: '给一串车厢编号，有人把号码贴在<b>车尾</b>，有人贴在<b>车头</b>。车还是那列车，头和尾都没变，只是标签的位置不同。<br>切换两种贴法，看中间的坐标系跳到了连杆的另一头，最前面的末端却纹丝不动。',
        one: '约定不同，中间坐标系不同，末端结果相同；不能混用。', next: '关节角随便取，末端能到的地方有多大？',
        mis: '两张表可以逐行混着用——每一行都依赖前一行的坐标系位置，混用一行就全错。',
        scene: '3d', cam: { target: [.45, .1, .65], r: 3.7, th: -1.15, ph: .35 },
        knobs: [{ type: 'chips', k: 'm', label: '约定', opts: [['s', '标准 DH'], ['c', 'Craig 改进']], val: 's' }, { k: 'q', label: '\\(q_2\\)', min: -20, max: 110, step: 1, val: 55, fmt: D }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.arm = w.arm(range(4, () => I(4)), { r: .06, op: .45 }); s.f = range(4, i => w.frame(I(4), .34, { label: ['{0}', '{1}', '{2}', '{3}'][i] })); s.tl = w.label('t', '末端', [0, 0, 0], 'red'); },
        tick(w, s) { const q = [rad(25), rad(s.q), rad(-75)], S = chain(A3(q)), C = chain([dhc(0, 0, .6, q[0]), dhc(PI / 2, 0, 0, q[1]), dhc(0, .8, 0, q[2]), dhc(0, .6, 0, 0)]); s.S = S[3]; s.C = C[4]; s.arm.set(S); (s.m === 's' ? S : C.slice(0, 4)).forEach((T, i) => s.f[i].set(T)); s.tl.at(add(LA.t(S[3]), [0, 0, .12])); },
        info: s => `标准：(${(s.S ? LA.t(s.S) : [0, 0, 0]).map(v => fmt(v, 3)).join(', ')})<br>改进：(${(s.C ? LA.t(s.C) : [0, 0, 0]).map(v => fmt(v, 3)).join(', ')})　末端一致`
      },
      {
        sec: 'D 工作空间', title: '够得到的地方',
        why: ['正运动学告诉你"这组角对应哪里"。把所有角都试一遍，就得到能去的全部地方。', '布置工位、选臂长时先画它。', '日常：站着不动，伸手能摸到的范围｜工业现场：工件要放在工作空间中部，边缘处动不快也用不上力'],
        q: '末端能到的地方有多大？',
        body: '<b>可达工作空间</b>（Arbeitsraum）：至少有一种姿势能到的点。平面双连杆没有角度限制时是一个圆环：\\[|l_1-l_2|\\ \\le\\ r\\ \\le\\ l_1+l_2\\]颜色深的地方有<b>两种</b>姿势能到（肘在上 / 肘在下），浅的只有一种。加上关节限位，圆环被切掉一块。<br><b>灵活工作空间</b>：能以<b>任意朝向</b>到达的点，它总是更小。',
        bodyS: '站着不动，胳膊伸直画一圈，是最远能摸到的边；大臂小臂一样长时，手还能摸回自己的肩膀，中间没有空洞。如果小臂短，肩膀附近就有一圈<b>摸不到</b>。<br>深色区域，抬着肘和垂着肘都能摸到；浅色区域，只有一种姿势勉强够得到。',
        one: '双连杆能到的是一个圆环：|l₁−l₂| 到 l₁+l₂。', next: '反过来：想让末端去某一点，关节该转多少？在这之前，先弄清末端动得有多快。',
        ex: { q: '\\(l_1=0.6,\\ l_2=0.4\\)，无限位。点 (0.1, 0.1) 和 (0.6, 0.7) 能到吗？', s: ['圆环：\\(0.2\\le r\\le1.0\\)', '第一点 \\(r=\\sqrt{0.02}=0.141<0.2\\)，在空洞里', '第二点 \\(r=\\sqrt{0.36+0.49}=0.922\\le1.0\\)，在圆环里'], a: '第一点到不了，第二点能到' },
        scene: '2d', view: { x: [-2.1, 2.1], y: [-1.7, 1.7] },
        knobs: [{ k: 'l2', label: '\\(l_2\\)（\\(l_1=1\\)）', min: .3, max: 1, step: .05, val: .6 }, { k: 'lim', label: '\\(q_2\\) 限位 ±', min: 30, max: 180, step: 5, val: 180, fmt: D }],
        draw(g, s, t) {
          const l = [1, s.l2], N = [64, 52], M = B.memo(s, 'ws', [s.l2, s.lim], () => range(N[1], j => range(N[0], i => { const x = -2.1 + (i + .5) / N[0] * 4.2, y = 1.7 - (j + .5) / N[1] * 3.4; let n = 0;[1, -1].forEach(u => { const q = B.ik2(x, y, 1, s.l2, u); if (q && Math.abs(deg(LA.wrap(q[1]))) <= s.lim && Math.abs(deg(LA.wrap(q[0]))) <= 135) n++; }); return n ? n : NaN; })));
          g.heat(M, { lo: 0, hi: 2.6, cm: 'blue', a: .75 }); g.circle(0, 0, 1 + s.l2, { c: 'blue', w: 1.5, dash: true }); if (1 - s.l2 > .02) g.circle(0, 0, 1 - s.l2, { c: 'red', w: 1.5, dash: true }); const L = rad(Math.min(s.lim, 170)), q = [1.9 * Math.sin(t * .45), L * Math.sin(t * 1.1)]; B.base2(g, 0, 0, { w: .16 }); B.arm2(g, B.fk(q, l)); g.text(0, -1.6, `最远 ${fmt(1 + s.l2)}，最近 ${fmt(1 - s.l2)}（无限位时）`, { bold: 1, tag: true, fs: 14 });
        },
        info: s => `关节 1 限位固定为 ±135°，关节 2 限位 ±${s.lim}°。深色 = 两种姿势，浅色 = 一种`
      }
    ],
    quiz: [
      { q: '标准 DH 中，\\(a_i\\) 量的是什么？', o: ['沿 \\(z_{i-1}\\)，相邻两根公法线之间的距离', '绕 \\(x_i\\)，两根 z 轴的夹角', '沿 \\(x_i\\)，\\(z_{i-1}\\) 到 \\(z_i\\) 的距离', '连杆 i 外壳的长度'], a: 2, e: '第一个是 \\(d_i\\)，第二个是 \\(\\alpha_i\\)。a 只看两根轴的公法线，和外壳形状无关。' },
      { q: '一个移动关节的 DH 行里，哪个量是变量？', o: ['\\(d_i\\)', '\\(\\theta_i\\)', '\\(a_i\\)', '\\(\\alpha_i\\)'], a: 0, e: '移动关节沿 \\(z_{i-1}\\) 滑动，正是 \\(d_i\\) 的方向。a 和 α 永远是固定的结构尺寸。' },
      { q: '某一行 \\(a_i=0,\\ \\alpha_i=90^\\circ\\)，说明 \\(z_{i-1}\\) 和 \\(z_i\\)……', o: ['平行', '重合', '异面，互不相交', '相交且垂直'], a: 3, e: '公法线长 0 说明两线相交，夹角 90° 说明垂直。六轴臂的手腕处全是这种行。' },
      { q: '下列哪个是标准 DH 的乘法顺序？', o: ['\\(\\mathbf R_x(\\alpha)\\mathbf T_x(a)\\mathbf R_z(\\theta)\\mathbf T_z(d)\\)', '\\(\\mathbf R_z(\\theta)\\mathbf T_z(d)\\mathbf T_x(a)\\mathbf R_x(\\alpha)\\)', '\\(\\mathbf T_x(a)\\mathbf R_z(\\theta)\\mathbf R_x(\\alpha)\\mathbf T_z(d)\\)', '\\(\\mathbf R_x(\\alpha)\\mathbf R_z(\\theta)\\mathbf T_z(d)\\mathbf T_x(a)\\)'], a: 1, e: '第一个是 Craig 改进 DH 的顺序（那里 a、α 带下标 i−1）。先绕 z 再绕 x 是标准的。' },
      { q: '\\(l_1=0.8,\\ l_2=0.3\\) 的平面双连杆，无限位。哪个半径的点到不了？', o: ['\\(r=0.6\\)', '\\(r=0.4\\)', '\\(r=1.0\\)', '\\(r=1.1\\)'], a: 1, e: '圆环从 0.5 到 1.1。0.4 落在中间的空洞里；1.1 正好在边界上，手臂完全伸直能到。' },
      { q: '六轴臂只转 \\(q_4,q_5,q_6\\)，且后三轴交于一点。什么不变？', o: ['腕心的位置', '末端的姿态', '末端的位置', '末端位置和姿态'], a: 0, e: '腕心在后三根轴上，绕轴转动时轴上的点不动。末端离腕心还有一段 \\(d_6\\)，一般会跟着动。' }
    ],
    drills: [
      { q: '极坐标型机械臂（RRP）：关节 1 绕竖直轴转，关节 2 在高 0.5 m 处绕水平轴俯仰，关节 3 沿手臂方向伸缩。关节 1、2 的轴相交。写出标准 DH 表，并求末端位置的表达式。', en: R`A spherical (polar) robot arm (RRP): joint 1 rotates about a vertical axis, joint 2 pitches about a horizontal axis at a height of 0.5 m, and joint 3 extends along the direction of the arm. The axes of joints 1 and 2 intersect. Write down the standard DH table and derive an expression for the end-effector position.`, de: R`Ein Roboterarm in Kugelkoordinaten-Bauweise (RRP): Gelenk 1 dreht um eine vertikale Achse, Gelenk 2 neigt in 0,5 m Höhe um eine horizontale Achse, Gelenk 3 fährt in Armrichtung aus. Die Achsen der Gelenke 1 und 2 schneiden sich. Stellen Sie die Standard-DH-Tabelle auf und geben Sie die Position des Endeffektors als Formel an.`, s: ['\\(z_0\\) 竖直；\\(z_1\\) 水平，与 \\(z_0\\) 相交：第 1 行 \\((q_1,\\ 0.5,\\ 0,\\ 90^\\circ)\\)', '\\(z_2\\) 沿伸缩方向，与 \\(z_1\\) 相交且垂直：第 2 行 \\((q_2,\\ 0,\\ 0,\\ 90^\\circ)\\)', '移动关节沿 \\(z_2\\)：第 3 行 \\((0,\\ q_3,\\ 0,\\ 0)\\)', '连乘，\\(z_2\\) 在底座里的方向是 \\((c_1s_2,\\ s_1s_2,\\ -c_2)\\)，末端 = 肩部 + \\(q_3\\) 倍这个方向'], a: '\\(\\mathbf p=(q_3c_1s_2,\\ q_3s_1s_2,\\ 0.5-q_3c_2)\\)。\\(q_2=90^\\circ\\) 时手臂水平' },
      { q: '平面 3R：\\(l_1=1,\\ l_2=0.8,\\ l_3=0.3\\)，\\(\\mathbf q=(30^\\circ,\\ 45^\\circ,\\ -75^\\circ)\\)。求末端位置和朝向。', en: R`Planar 3R arm: \(l_1=1,\ l_2=0.8,\ l_3=0.3\), \(\mathbf q=(30^\circ,\ 45^\circ,\ -75^\circ)\). Compute the position and orientation of the end effector.`, de: R`Ebener 3R-Arm: \(l_1=1,\ l_2=0.8,\ l_3=0.3\), \(\mathbf q=(30^\circ,\ 45^\circ,\ -75^\circ)\). Berechnen Sie Position und Orientierung des Endeffektors.`, s: ['累加角：30°、75°、0°', '\\(x=1\\cdot0.866+0.8\\cdot0.259+0.3\\cdot1=1.373\\)', '\\(y=1\\cdot0.5+0.8\\cdot0.966+0.3\\cdot0=1.273\\)', '\\(\\varphi=30+45-75=0^\\circ\\)'], a: '(1.373, 1.273)，末端水平' },
      { q: '本章三轴臂（\\(d_1=0.6,\\ a_2=0.8,\\ a_3=0.6\\)），\\(\\mathbf q=(90^\\circ,\\ 30^\\circ,\\ 30^\\circ)\\)。求末端位置。', en: R`For the three-axis arm of this chapter (\(d_1=0.6,\ a_2=0.8,\ a_3=0.6\)) with \(\mathbf q=(90^\circ,\ 30^\circ,\ 30^\circ)\), compute the end-effector position.`, de: R`Berechnen Sie für den dreiachsigen Arm aus diesem Kapitel (\(d_1=0.6,\ a_2=0.8,\ a_3=0.6\)) mit \(\mathbf q=(90^\circ,\ 30^\circ,\ 30^\circ)\) die Position des Endeffektors.`, s: ['水平伸出：\\(0.8\\cos30^\\circ+0.6\\cos60^\\circ=0.693+0.3=0.993\\)', '高度：\\(0.6+0.8\\sin30^\\circ+0.6\\sin60^\\circ=0.6+0.4+0.520=1.520\\)', '底座转 90°，水平方向从 x 转到 y'], a: '(0, 0.993, 1.520) m' },
      { q: '一行标准 DH：\\(\\theta=30^\\circ,\\ d=0.2,\\ a=0.5,\\ \\alpha=-90^\\circ\\)。写出齐次变换。', en: R`One row of a standard DH table reads \(\theta=30^\circ,\ d=0.2,\ a=0.5,\ \alpha=-90^\circ\). Write down the homogeneous transformation.`, de: R`Eine Zeile einer Standard-DH-Tabelle lautet \(\theta=30^\circ,\ d=0.2,\ a=0.5,\ \alpha=-90^\circ\). Geben Sie die homogene Transformation an.`, s: ['\\(c\\theta=0.866,\\ s\\theta=0.5,\\ c\\alpha=0,\\ s\\alpha=-1\\)', '第 1 行：\\((0.866,\\ 0,\\ 0.5\\cdot(-1),\\ 0.5\\cdot0.866)\\)', '第 2 行：\\((0.5,\\ 0,\\ -0.866\\cdot(-1),\\ 0.5\\cdot0.5)\\)', '第 3 行：\\((0,\\ -1,\\ 0,\\ 0.2)\\)'], a: '\\(\\begin{bmatrix}0.866&0&-0.5&0.433\\\\0.5&0&0.866&0.25\\\\0&-1&0&0.2\\\\0&0&0&1\\end{bmatrix}\\)' }
    ],
    summary: [
      { t: '连杆的两个数', d: '公法线长 a，扭角 α，造好不变', f: 'a_i,\\ \\alpha_i' },
      { t: '关节的两个数', d: '转动关节变 θ，移动关节变 d', f: '\\theta_i,\\ d_i' },
      { t: '标准 DH', d: '先绕、沿旧 z，再沿、绕新 x', f: '\\mathbf R_z(\\theta)\\mathbf T_z(d)\\mathbf T_x(a)\\mathbf R_x(\\alpha)' },
      { t: '立坐标系', d: '先所有 z，再公法线定原点和 x，最后 y' },
      { t: '正运动学', d: '逐节连乘，答案唯一', f: '{}^{0}_{n}\\mathbf T=\\prod_{i=1}^{n}{}^{i-1}_{\\ \\ i}\\mathbf T(q_i)' },
      { t: '双连杆工作空间', d: '一个圆环，大部分点有两种姿势', f: '|l_1-l_2|\\le r\\le l_1+l_2' }
    ],
    read: [
      { b: 'sic', s: '第 2 章 Kinematics', t: '读 DH 约定和正运动学。' },
      { b: 'mr', s: '附录 C.1–C.3', t: '注意它用的是改进 DH（下标 a_{i-1}），对照本章的标准 DH。' }
    ]
  });
})();
