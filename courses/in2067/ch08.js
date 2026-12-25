/* IN2067 第 8 章：牛顿–欧拉法。惯性 → 加速度（向外）→ 力与力矩（向内）→ 1R、2R 手算 */
(function () {
  const { roty, rotz, mul, rt, I, fmt, seg, rad, add, sub, scale, lerp, clamp, norm, cross } = LA, PI = Math.PI, L = LIB_in2067, deg = L.deg, G = 9.81;
  const c = Math.cos, sn = Math.sin;
  /* 平面 2R 牛顿–欧拉递推，返回每一步的中间量（各量写在自己的连杆坐标系里） */
  const ne = (p, q, d, a) => {
    const w2 = d[0] + d[1], a2 = a[0] + a[1], c2 = c(q[1]), s2 = sn(q[1]), v1 = [p.g * sn(q[0]), p.g * c(q[0])], C1 = [v1[0] - p.r1 * d[0] ** 2, v1[1] + p.r1 * a[0]], J = [v1[0] - p.l1 * d[0] ** 2, v1[1] + p.l1 * a[0]], v2 = [c2 * J[0] + s2 * J[1], -s2 * J[0] + c2 * J[1]], C2 = [v2[0] - p.r2 * w2 ** 2, v2[1] + p.r2 * a2];
    const F1 = scale(C1, p.m1), F2 = scale(C2, p.m2), n2 = p.I2 * a2 + p.r2 * F2[1], f21 = [c2 * F2[0] - s2 * F2[1], s2 * F2[0] + c2 * F2[1]], f1 = add(F1, f21), n1 = p.I1 * a[0] + n2 + p.r1 * F1[1] + p.l1 * f21[1];
    return { v1, C1, J, v2, C2, F1, F2, f2: F2, f21, f1, n1, n2, w2, a2 };
  };
  const rot = (v, a) => [c(a) * v[0] - sn(a) * v[1], sn(a) * v[0] + c(a) * v[1]], pr = v => '(' + v.map(x => fmt(x, 1)).join(', ') + ')';
  const PM = { l1: .5, l2: .4, r1: .5, r2: .4, m1: 3, m2: 2, I1: 0, I2: 0, g: G }, ROD = { l1: .5, l2: .4, r1: .25, r2: .2, m1: 3, m2: 2, I1: 3 * .25 / 12, I2: 2 * .16 / 12, g: G };
  const mass = (g, p, m, col) => g.dot(...p, { r: 6 + m * 2, c: col, ring: 'white', w: 2 });

  RCI.chapter(8, {
    title: '牛顿–欧拉法', en: 'Newton–Euler Dynamics',
    intro: { need: '第 6 章的逐杆传递（速度）、第 7 章的力向内传递；叉乘。', goals: ['求杆、圆盘、长方体的转动惯量，并用平行轴定理搬移', '写出转动物体上一点加速度的两个分量', '背出并解释向外、向内两趟递推公式', '手算 1R 和 2R 机械臂的关节力矩，代数字检查', '解释为什么让底座"以 g 向上加速"就等于计入重力'] },
    steps: [
      {
        sec: 'A 惯性', title: '让东西动起来：力和力矩',
        why: ['上一章只算静止。真实机械臂要加速、要刹车，力矩更大。', '动力学回答：想要某个加速度，电机该出多大力矩。', '日常：推空购物车和推满车，起步费的劲差很多｜工业现场：机器人越快节拍越短，加速力矩常常比重力还大'],
        q: '要让机械臂加速，需要多大的力和力矩？',
        body: R`两条定律，形式一模一样：<br><b>移动</b>（牛顿）：\(\mathbf F=m\,\mathbf a\)，质量 \(m\) 越大越难推动；<br><b>转动</b>（欧拉）：\(N=I\,\alpha\)，<b>转动惯量</b> \(I\) 越大越难转起来，\(\alpha=\dot\omega\) 是角加速度。\[\begin{array}{ccc}\text{移动}&\quad&\text{转动}\\F&&N\\m&&I\\a&&\alpha\end{array}\]空间里的一根杆两种运动都有：质心怎么移动用第一条，绕质心怎么转用第二条，两条各管各的。<b>牛顿–欧拉法</b>就是对每根杆都写这两条。`,
        bodyS: '推箱子，箱子越重越难起步；转飞轮，飞轮越"笨"越难转动。<b>左边</b>箱子的重量和<b>右边</b>飞轮的笨重程度，扮演的是同一个角色。<br>把右边的 I 调大，看飞轮怎么变得懒洋洋。',
        one: R`移动用 \(F=ma\)，转动用 \(N=I\alpha\)。`, next: 'I 是怎么来的？同样重的东西，I 一样吗？',
        ex: { q: R`\(m=5\) kg 的箱子受 20 N；\(I=0.4\) kg·m² 的飞轮受 2 N·m。各自从静止开始，2 s 后多快？`, s: [R`箱子：\(a=20/5=4\) m/s²，\(v=4\times2=8\) m/s`, R`飞轮：\(\alpha=2/0.4=5\) rad/s²，\(\omega=5\times2=10\) rad/s`], a: '8 m/s；10 rad/s（约 1.6 圈每秒）' },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'F', label: '力（N）', min: 0, max: 10, step: .5, val: 4 }, { k: 'm', label: '质量 m（kg）', min: 1, max: 10, step: .5, val: 4 }, { k: 'N', label: '力矩（N·m）', min: 0, max: 5, step: .1, val: 2 }, { k: 'J', label: R`惯量 \(I\)（kg·m²）`, min: .2, max: 4, step: .1, val: 1 }],
        draw(g, s, t) {
          const u = Math.min(t % 4.2, 3.2), p = g.panel(0, .04, 1, .44, { title: '移动：F = m a', x: [-.6, 6.2], y: [-.5, 2] }), x = Math.min(.5 * s.F / s.m * u * u, 5.4), h = .5 + s.m * .06; p.line(-.6, 0, 6.2, 0, { c: 'gray', w: 3 }); p.rect(x - .35, 0, .7, h, { fill: 'blue', c: 'blue', fa: .4, r: 4 }); p.text(x, h / 2, `${s.m} kg`, { bold: 1, bg: false, fs: 13 }); if (s.F) p.arrow(x - .4 - s.F * .06 - .1, h / 2, x - .38, h / 2, { c: 'red', w: 5 }); p.arrow(x, h + .35, x + s.F / s.m * u * .35 + .001, h + .35, { c: 'green', w: 4 }); p.text(x, h + .35, `v = ${fmt(s.F / s.m * u, 1)}`, { c: 'green', bold: 1, dy: -16, fs: 13 });
          const z = g.panel(0, .5, 1, 1, { title: '转动：N = I α', x: [-1.7, 1.7], y: [-1.05, 1.05], free: false }), a = .5 * s.N / s.J * u * u, r = .42 + s.J * .1; z.circle(0, 0, r, { fill: 'teal', c: 'teal', fa: .28, w: 3 }); LA.range(3, i => z.line(-r * c(a + i * PI / 3), -r * sn(a + i * PI / 3), r * c(a + i * PI / 3), r * sn(a + i * PI / 3), { c: 'teal', w: 3 })); z.dot(r * .8 * c(a), r * .8 * sn(a), { r: 6, c: 'orange' }); if (s.N) L.turn(z, 0, 0, r + .1, .2, .2 + s.N * .35, { c: 'red' }); z.text(1.25, 0, `ω = ${fmt(s.N / s.J * u, 1)}`, { c: 'green', bold: 1, fs: 14 });
        },
        info: s => `a = ${s.F}/${s.m} = <b>${fmt(s.F / s.m)}</b> m/s²　　α = ${fmt(s.N, 1)}/${fmt(s.J, 1)} = <b>${fmt(s.N / s.J)}</b> rad/s²`
      },
      {
        sec: 'A 惯性', title: '转动惯量：好转和难转',
        g: { q: '两个哑铃重量相同，一个铁块离轴 0.1 m，另一个离轴 0.3 m。用同样的力矩去转，远的那个难转多少倍？', o: ['一样，总重量相同', '3 倍', '9 倍'], a: 2, why: R`转动惯量是 \(mr^2\)，距离按平方算。远 3 倍，惯量大 \(3^2=9\) 倍，角加速度只有九分之一。` },
        why: ['同样重的东西，形状各不相同，转起来要多少力矩得另外算。', '算出 I，才能把想要的角加速度换成力矩。', '日常：花样滑冰运动员旋转时，会改变手臂的位置｜工业现场：设计机械臂时，电机装在哪个位置很有讲究'],
        q: '重量一样的东西，转起来费的劲一样吗？',
        body: R`把物体切成很多小块，每块质量 \(m_k\)、离轴 \(r_k\)：\[I=\sum_km_kr_k^2\]连续物体把求和换成积分。常用结果（轴过<b>质心</b>）：<br>· 细杆，轴垂直于杆：\(\tfrac1{12}ml^2\)<br>· 圆盘，绕中心轴：\(\tfrac12mr^2\)<br>· 长方体，轴垂直于 \(a\times b\) 面：\(\tfrac1{12}m(a^2+b^2)\)<br>单位 kg·m²。<b>质心</b>（center of mass）是各小块位置按质量加权的平均，托住它物体就不会翻。`,
        bodyS: '坐转椅，双手各拿一瓶水。手臂收拢转得飞快，手臂一伸开马上慢下来。重量没变，只是<b>离转轴远了</b>。<br>左右两个哑铃用同样的劲去拧，看谁先转起来。把右边的铁块往里拖，差距就消失了。',
        one: R`\(I=\sum mr^2\)：离轴越远，影响按平方增长。`, next: '空间物体能绕任意方向转，一个数还够用吗？',
        hard: R`细杆：单位长度质量 \(m/l\)，从 \(-l/2\) 积到 \(l/2\)：\[I=\int_{-l/2}^{l/2}\frac ml\,x^2\,dx=\frac ml\cdot\frac13\Big(\frac{l^3}8+\frac{l^3}8\Big)=\frac{ml^2}{12}\]`,
        scene: '2d', view: { x: [-.95, .95], y: [-.62, .55] },
        knobs: [{ k: 'r', label: '右边铁块离轴（m）', min: .05, max: .4, step: .01, val: .3 }],
        draw(g, s, t) {
          const N = .5, u = s.locked ? 0 : t % 5, D = (x, r) => { const J = 4 * r * r, a = .5 * N / J * u * u + .3, d = [c(a) * r, sn(a) * r]; g.line(x - d[0], -d[1], x + d[0], d[1], { c: 'gray', w: 6 }); [-1, 1].forEach(k => g.dot(x + k * d[0], k * d[1], { r: 17, c: 'blue', ring: 'white' })); g.dot(x, 0, { r: 7, c: 'orange' }); L.turn(g, x, 0, .06, 1, 4.6, { c: 'red', w: 4 }); return [J, N / J * u]; }; const A = D(-.5, .1), B = D(.42, s.r); s.J = B[0]; g.text(-.5, -.5, `r = 0.10 m\nI = ${fmt(A[0], 3)}`, { bold: 1, fs: 14 }); g.text(.42, -.5, `r = ${fmt(s.r)} m\n${s.locked ? 'I = ？' : 'I = ' + fmt(B[0], 3)}`, { bold: 1, fs: 14 }); g.text(0, .5, '力矩相同，每个铁块 2 kg', { c: 'red', bold: 1, fs: 14 });
        },
        info: s => s.J && !s.locked ? `右边 \\(I=2\\times2\\times${fmt(s.r)}^2\\) = <b>${fmt(s.J, 3)}</b>，是左边的 <b>${fmt(s.J / .04, 1)}</b> 倍` : ''
      },
      {
        sec: 'A 惯性', title: '惯性张量：每个方向难度不同',
        why: ['扁长的盒子绕长轴好转，绕短轴难转，一个数说不清。', '3×3 的矩阵把所有方向一次说完。', '日常：手机沿长边翻转很稳，绕中间那根轴抛起来会乱翻｜工业现场：CAD 软件直接导出每根连杆的惯性张量，用来算动力学'],
        q: '绕不同方向转，难度不一样，怎么写？',
        body: R`<b>惯性张量</b>（inertia tensor）\(\mathbf I\) 是对称的 3×3 矩阵。沿对称轴建坐标系时只剩对角线：\[\mathbf I=\begin{bmatrix}I_{xx}&0&0\\0&I_{yy}&0\\0&0&I_{zz}\end{bmatrix}\]欧拉方程的空间版：\[\mathbf N=\mathbf I\,\dot{\boldsymbol\omega}+\boldsymbol\omega\times\mathbf I\boldsymbol\omega\]多出来的第二项：\(\mathbf I\boldsymbol\omega\)（角动量）一般<b>不和 \(\boldsymbol\omega\) 平行</b>，物体转的时候它跟着打圈，改变它的方向就要力矩。绕对称轴转，或平面机械臂，这一项为 0。`,
        bodyS: '轮胎装歪了，匀速开也会抖。因为它的"重量分布"没有对准转轴，转起来总想把轴拽歪，轴承就得一直使劲拉住它。<br>紫箭头是转轴，绿箭头是"转动的惯性"，两根对不齐时就冒出一根<b>红箭头</b>：匀速转也要出的力矩。',
        one: R`\(\mathbf N=\mathbf I\dot{\boldsymbol\omega}+\boldsymbol\omega\times\mathbf I\boldsymbol\omega\)，第二项来自没对齐的转轴。`, next: '转轴不在质心上，比如在关节处，I 怎么改？',
        ex: { q: R`长方体 6 kg，边长 \(x{:}\,0.4,\ y{:}\,0.1,\ z{:}\,0.2\) m。求 \(\mathbf I\)；再求 \(\boldsymbol\omega=(2,0,3)\) rad/s 匀速转时的力矩。`, s: [R`\(I_{xx}=\tfrac6{12}(0.1^2+0.2^2)=0.025\)，\(I_{yy}=0.5(0.16+0.04)=0.1\)，\(I_{zz}=0.5(0.16+0.01)=0.085\)`, R`\(\mathbf I\boldsymbol\omega=(0.05,\ 0,\ 0.255)\)`, R`叉乘 y 分量：\(\omega_zL_x-\omega_xL_z=3\times0.05-2\times0.255\)`], a: R`\(\mathbf N=(0,\,-0.36,\,0)\) N·m` },
        scene: '3d', cam: { target: [0, 0, .75], r: 4, th: -1, ph: .35 },
        knobs: [{ k: 'b', label: '盒子歪多少', min: 0, max: 90, step: 1, val: 35, fmt: deg }, { k: 'w', label: R`转速 \(\omega\)`, min: 0, max: 5, step: .1, val: 2.5 }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.g = w.group(); w.box([0, 0, 0], [1.2, .3, .6], { c: 'sky', op: .85, in: s.g }); w.cyl([-.75, 0, 0], [.75, 0, 0], .012, { c: 'red', in: s.g }); w.cyl([0, 0, -.45], [0, 0, .45], .012, { c: 'blue', in: s.g }); w.cyl([0, 0, 0], [0, 0, 2.1], .018, { c: 'gray' }); s.o = [0, 0, .8]; s.aw = w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .03 }); s.aL = w.arrow([0, 0, 0], [0, 0, 1], { c: 'green', r: .03 }); s.aN = w.arrow([0, 0, 0], [0, 0, 1], { c: 'red', r: .03 }); s.l1 = w.label('w', R`\(\boldsymbol\omega\)`, [0, 0, 0], 'dark'); s.l2 = w.label('L', R`\(\mathbf I\boldsymbol\omega\)`, [0, 0, 0], 'green'); s.l3 = w.label('N', R`\(\mathbf N\)`, [0, 0, 0], 'red'); s.a = 0; },
        tick(w, s, t, dt) { s.a += s.w * dt; const b = rad(s.b), Q = mul(rotz(s.a), roty(-b)), W = [s.w * sn(b), 0, s.w * c(b)], H = [.025 * W[0], 0, .085 * W[2]], N = cross(W, H), o = s.o, k = 5, e = [1e-6, 0, 0]; s.g.set(rt(Q, o)); s.r = [H, N]; const hw = mul(Q, H), nw = mul(Q, N), top = [0, 0, .5 + s.w * .22]; s.aw.set(o, add(add(o, top), e)).show(s.w > .05); s.aL.set(o, add(add(o, hw, k), e)).show(norm(hw) > .01); s.aN.set(o, add(add(o, nw, k * .9), e)).show(norm(nw) > .01); s.l1.at(add(o, scale(top, 1.1))); s.l2.at(add(o, hw, k * 1.15)).show(norm(hw) > .01); s.l3.at(add(o, nw, k)).show(norm(nw) > .01); },
        info: s => s.r ? `\\(\\mathbf I=\\mathrm{diag}(0.025,\\,0.1,\\,0.085)\\)<br>匀速转动所需力矩 \\(|\\boldsymbol\\omega\\times\\mathbf I\\boldsymbol\\omega|\\) = <b class="no">${fmt(norm(s.r[1]), 3)}</b> N·m` : ''
      },
      {
        sec: 'A 惯性', title: '平行轴定理：把轴搬到关节',
        q: '手册给的是绕质心的 I，可手臂绕着一端的关节转，怎么办？',
        why: ['连杆的惯量都按质心给出，实际转轴却在关节处。', '一个加法就能搬过去，不用重新积分。', '日常：握住球棒中间好挥，握在末端就沉得多｜工业现场：换了更长的夹具，末端惯量按距离平方增加，控制参数要重调'],
        body: R`<b>平行轴定理</b>（parallel axis theorem）：轴从质心平移距离 \(d\)，\[I=I_C+m\,d^2\]细杆绕端点：\[\tfrac1{12}ml^2+m\Big(\frac l2\Big)^2=\tfrac13ml^2\]是绕中点的 4 倍。绕质心的 \(I_C\) 在所有平行轴里<b>最小</b>。<br>空间版：\(\mathbf I_A=\mathbf I_C+m\left[(\mathbf p^{\top}\mathbf p)\,\mathbf 1-\mathbf p\,\mathbf p^{\top}\right]\)，\(\mathbf p\) 是质心位置，\(\mathbf 1\) 是单位阵。`,
        bodyS: '同一根棍子，捏住<b>中间</b>转很轻松，捏住<b>一头</b>甩就费劲得多：除了棍子自己转，整个重心也被你甩着绕大圈。多出来的那份就是"重量 × 距离的平方"。<br>拖动橙色转轴，看下面曲线从谷底往两边爬。',
        one: R`\(I=I_C+md^2\)，绕质心最小。`, next: 'I 有了，加速度怎么算？转动的物体上，每一点的加速度都不同。',
        ex: { q: R`圆盘 2 kg、半径 0.1 m，装在离转轴 0.3 m 处（轴平行于盘的中心轴）。求绕转轴的惯量。`, s: [R`\(I_C=\tfrac12\times2\times0.01=0.01\)`, R`\(md^2=2\times0.09=0.18\)`], a: R`\(0.19\) kg·m²，95% 来自"离得远"` },
        mis: '从任意一根轴搬到另一根轴都用这个公式——其中一根必须过质心。从端点搬到别处，要先减回质心，再加出去。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true }, drag: '拖动橙色转轴',
        knobs: [{ k: 'm', label: '杆的质量（kg）', min: 1, max: 6, step: .5, val: 3 }],
        init(s) { s.p = [-.3, 0]; },
        draw(g, s, t) {
          const l = .6, IC = s.m * l * l / 12, p = g.panel(0, 0, 1, .56, { x: [-.62, .62], y: [-.42, .42], free: false, frame: false }), d = s.p[0] = clamp(s.p[0], -.3, .3), J = IC + s.m * d * d, a = .5 * sn(t * 1.6 * Math.sqrt(.36 / J) * .7), rr = x => [d + (x - d) * c(a), (x - d) * sn(a)]; s.r = [d, J]; p.line(...rr(-.3), ...rr(.3), { c: 'blue', w: 16 }); p.dot(...rr(0), { r: 6, c: 'green', label: '质心', dy: 26 }); L.turn(p, d, 0, .12, .5, 2.6, { c: 'red', w: 4 }); p.handle('p', s.p, { c: 'orange', label: '转轴', lockY: 0, min: [-.3, 0], max: [.3, 0] });
          const z = L.scope(g, .06, .6, .94, 1, { title: '惯量（kg·m²）随轴的位置变化', x: [-.3, .3], y: [0, .8], xt: [-.3, -.15, 0, .15, .3], yt: [.2, .4, .6], cs: [{ P: LA.linspace(-.3, .3, 61).map(x => [x, IC + s.m * x * x]), c: 'blue', w: 3 }], refs: [{ y: IC, c: 'green', label: '只算质心：最小' }] }); z.dot(d, J, { r: 6, c: 'orange' });
        },
        info: s => s.r ? `\\(I=I_C+md^2\\) = ${fmt(s.m * .03, 3)} + ${fmt(s.m * s.r[0] ** 2, 3)} = <b>${fmt(s.r[1], 3)}</b> kg·m²` : ''
      },
      {
        sec: 'B 向外：加速度', title: '匀速转圈时，手的加速度',
        g: { q: '手臂以恒定的转速绕底座转。手的加速度是多少？', o: ['0，因为转速一直不变', '不为 0，沿运动方向', '不为 0，指向转轴'], a: 2, why: R`速度的大小没变，方向却一直在变，这也是加速度。它指向转轴，大小 \(\omega^2r\)，叫向心加速度。` },
        why: ['牛顿定律里的 a，指的是质心的加速度。', '递推算法里，每一根连杆都要先把它算出来。', '日常：坐旋转木马，转速已经稳定的时候｜工业现场：高速 SCARA 搬运时，夹爪的夹持力要按运动中的受力来选'],
        q: '转动物体上，某一点的加速度怎么算？',
        body: R`对 \(\mathbf v=\boldsymbol\omega\times\mathbf p\) 再求一次导，用乘法法则分成两项：\[\mathbf a=\underbrace{\dot{\boldsymbol\omega}\times\mathbf p}_{\text{切向}}+\underbrace{\boldsymbol\omega\times(\boldsymbol\omega\times\mathbf p)}_{\text{向心}}\]平面里，在杆自己的坐标系中（x 沿杆）：\[\mathbf a=(-\omega^2r,\ \ \dot\omega\,r)\]x 分量永远为负：<b>指向转轴</b>，按转速的<b>平方</b>增长；y 分量是切向，跟角加速度走。装在运动物体上时，再加上转轴自己的加速度。`,
        bodyS: '坐旋转秋千，越转越快时你感到两件事：被<b>往前推</b>（绿），又被链子<b>往里拽</b>（红）。转速稳定后，往前推的感觉没了，往里拽的感觉一直在。<br>把转速加倍，红箭头变成 4 倍长。',
        one: R`切向 \(\dot\omega r\) 管快慢，向心 \(\omega^2r\) 管拐弯。`, next: '重力呢？每根杆都要另外加一项 mg 吗？',
        scene: '2d', view: { x: [-1.1, 1.1], y: [-.95, .95] },
        knobs: [{ k: 'w', label: R`转速 \(\omega\)`, min: -3, max: 3, step: .1, val: 2 }, { k: 'a', label: R`角加速度 \(\dot\omega\)`, min: -5, max: 5, step: .1, val: 0 }, { k: 'r', label: 'r（m）', min: .2, max: .8, step: .05, val: .6 }],
        init(s) { s.th = .4; },
        draw(g, s, t, dt) {
          s.th += (dt || 0) * (s.locked ? 1.2 : s.w) * .6; const a = s.th, X = [c(a), sn(a)], Y = [-sn(a), c(a)], P = scale(X, s.r), k = .16, cp = s.w * s.w * s.r, ct = s.a * s.r; s.v = [cp, ct]; g.circle(0, 0, s.r, { c: 'gray', dash: true }); L.arm(g, [a], [s.r], { w: 13 }); if (s.locked) { g.text(...P, '加速度？', { c: 'red', bold: 1, dy: -26 }); return; } if (cp > .05) g.arrow(...P, ...add(P, X, -cp * k), { c: 'red', w: 5, label: '向心', lo: 26 }); if (Math.abs(ct) > .05) g.arrow(...P, ...add(P, Y, ct * k), { c: 'green', w: 5, label: '切向' }); if (cp > .05 && Math.abs(ct) > .05) g.arrow(...P, ...add(add(P, X, -cp * k), Y, ct * k), { c: 'purple', w: 4, label: '合成' });
        },
        info: s => s.v && !s.locked ? `向心 \\(\\omega^2r\\) = <b class="no">${fmt(s.v[0])}</b>　切向 \\(\\dot\\omega r\\) = <b class="ok">${fmt(s.v[1])}</b> m/s²` : ''
      },
      {
        sec: 'B 向外：加速度', title: '重力小把戏：让底座向上加速',
        why: ['每根杆都有重力，逐个加进受力图既啰嗦又容易漏。', '只改一个初值，重力就自动传到每一根杆。', '日常：电梯加速上升时，感觉自己变重了｜工业现场：手机和机器人的加速度计静止时读数是"向上 9.8"，原理相同'],
        q: '怎样不用逐根杆去加重力？',
        body: R`把底座的加速度设成\[{}^{0}\dot{\mathbf v}_0=(0,\ g,\ 0)^{\top}\]即<b>向上</b>加速 \(g\)（y 轴朝上时），然后完全不提重力。<br>道理：对每根杆，"受重力 \(-mg\hat{\mathbf y}\)、加速度为 \(\mathbf a\)"的方程是 \(\mathbf f-mg\hat{\mathbf y}=m\mathbf a\)；移项得 \(\mathbf f=m(\mathbf a+g\hat{\mathbf y})\)，和"没有重力、加速度多了 \(g\hat{\mathbf y}\)"一模一样。加速度会逐杆传递，这一项也就自动传给所有的杆。`,
        bodyS: '关在没有窗户的房间里，脚底感到有东西托着你。你分不清：是站在<b>地球上</b>，还是坐在一艘<b>不断加速的飞船</b>里。丢下一个球，两边看起来完全一样。<br>既然分不清，就挑好算的那个：当它在飞船里。',
        one: R`底座加速度取 \(+g\)（向上），重力就自动算进去了。`, next: '初值有了，加速度怎样从底座一路传到末端？',
        mis: R`符号写成 \(-g\)——底座是<b>向上</b>加速，与重力方向相反。检查方法：静止时算出的 \(\mathbf f\) 应当是向上托的 \(+mg\)。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        draw(g, s, t) {
          const u = t % 3.2, h0 = 1.5, f = Math.min(.5 * 1.5 * u * u, h0 - .12), dr = (p, sp) => { p.rect(-.85, 0, 1.7, 2, { c: 'ink', fill: 'panel', fa: .9, w: 3 }); L.arm(p, [.75, -.95], [.62, .5], { x: -.55, y: .16, w: 11, c: ['blue', 'teal'] }); p.dot(.55, h0 - f, { r: 9, c: 'orange', label: '球', dx: 24, dy: 0 }); };
          const A = g.panel(0, .02, .49, .9, { title: '静止在地面，有重力', x: [-1.3, 1.3], y: [-1.05, 2.5], free: false }); A.rect(-1.3, -.5, 2.6, .5, { fill: 'green', fa: .25, c: null }); A.line(-1.3, 0, 1.3, 0, { c: 'green', w: 3 }); dr(A); A.arrow(1.08, 1.6, 1.08, .8, { c: 'green', w: 5, label: 'g', lk: .5, lo: 14 });
          const B = g.panel(.51, .02, 1, .9, { title: '太空飞船，以 g 向上加速', x: [-1.3, 1.3], y: [-1.05, 2.5], free: false }), rg = LA.rng(4), y = 1.6 * u + .5 * 2.2 * u * u; B.clip(() => LA.range(26, i => { const x = rg() * 2.6 - 1.3, k = rg() * 3.55; const yy = 2.5 - ((k + y) % 3.55); if (Math.abs(x) > .9 || yy < -.5 || yy > 2.05) B.line(x, yy, x, yy + .04 + u * .05, { c: 'gray', w: 2 }); })); dr(B); B.poly([[-.35, 0], [.35, 0], [.5, -.25], [-.5, -.25]], { fill: 'gray', c: 'ink', fa: .6, w: 2 }); B.poly([[-.3, -.27], [.3, -.27], [0, -.62 - .12 * Math.abs(sn(t * 22))]], { fill: 'orange', c: 'red', fa: .8, w: 2 }); B.arrow(1.08, .8, 1.08, 1.6, { c: 'red', w: 5 }); B.text(1.08, .8, 'a = g', { c: 'red', bold: 1, dy: 18 });
        }
      },
      {
        sec: 'B 向外：加速度', title: '第一趟：从底座向外传加速度',
        q: '手肘在加速，前臂又在转，前臂质心的加速度怎么传？',
        why: ['第 6 章传过速度，现在再多传一阶：加速度。', '传到每根杆的质心，才能套 F = ma。', '日常：公交车急刹，车上走动的人感受到两份加速度叠加｜工业现场：实时控制器每毫秒跑一遍这趟循环'],
        body: R`每根杆依次算四行（\(\mathbf R={}^{i+1}_{i}\mathbf R\)，\(\mathbf p={}^{i}\mathbf p_{i+1}\)，右边的量都写在 {i} 里）：\[\begin{aligned}\boldsymbol\omega_{i+1}&=\mathbf R\boldsymbol\omega_i+\dot\theta\hat{\mathbf z}\\\dot{\boldsymbol\omega}_{i+1}&=\mathbf R\dot{\boldsymbol\omega}_i+\mathbf R\boldsymbol\omega_i\times\dot\theta\hat{\mathbf z}+\ddot\theta\hat{\mathbf z}\\\dot{\mathbf v}_{i+1}&=\mathbf R\left[\dot{\boldsymbol\omega}_i\times\mathbf p+\boldsymbol\omega_i\times(\boldsymbol\omega_i\times\mathbf p)+\dot{\mathbf v}_i\right]\\\dot{\mathbf v}_{C}&=\dot{\boldsymbol\omega}\times\mathbf p_C+\boldsymbol\omega\times(\boldsymbol\omega\times\mathbf p_C)+\dot{\mathbf v}\end{aligned}\]第 4 行全用 \(i{+}1\) 杆自己的量，\(\mathbf p_C\) 是质心位置。然后 \(\mathbf F=m\dot{\mathbf v}_C\)，\(\mathbf N=\mathbf I\dot{\boldsymbol\omega}+\boldsymbol\omega\times\mathbf I\boldsymbol\omega\)。平面臂的叉乘项 \(\mathbf R\boldsymbol\omega_i\times\dot\theta\hat{\mathbf z}\) 为 0。`,
        bodyS: '从底座出发往外走：每到一节，先接过前一节末端的"晃动"，再加上自己转动甩出来的两份（切向、向心），交给下一节。<br>亮起来的顺序就是计算的顺序：手肘 → 上臂重心 → 前臂重心。打开重力小把戏，所有箭头都多了一截向上的。',
        one: R`前一杆的加速度 + 切向 + 向心，再转到自己的坐标系。`, next: '每根杆需要的合力有了，怎么分摊到各个关节？',
        note: R`移动关节：\(\boldsymbol\omega,\dot{\boldsymbol\omega}\) 只做旋转；\(\dot{\mathbf v}_{i+1}\) 再加 \(2\boldsymbol\omega_{i+1}\times\dot d\hat{\mathbf z}+\ddot d\hat{\mathbf z}\)。带 2 的那项是科氏加速度，下一章用能量法会再遇到它。`,
        scene: '2d', view: { x: [-.6, 1.25], y: [-.45, 1.15] },
        knobs: [{ type: 'chips', k: 'gr', label: '重力小把戏', opts: [[0, '关'], [1, '开']], val: 0 }, { k: 'sp', label: '动作快慢', min: .2, max: 1.6, step: .1, val: 1 }],
        init(s) { s.ph = 1; },
        draw(g, s, t, dt) {
          s.ph += (dt || 0) * s.sp * .8; const u = s.ph, w = 2.2 * s.sp, q = [.75 + .5 * sn(u), .9 + .6 * sn(u * 1.3)], d = [.5 * c(u) * w, .78 * c(u * 1.3) * w], a = [-.5 * sn(u) * w * w, -1.014 * sn(u * 1.3) * w * w], Z = ne({ ...ROD, g: s.gr ? G : 0 }, q, d, a), P = L.fk(q, [.5, .4]), h = q[0] + q[1], k = s.gr ? .022 : .05, f = Math.floor((t * .9) % 4); L.arm(g, q, [.5, .4], { c: ['blue', 'teal'], w: 14 });
          [[lerp(P[0], P[1], .5), rot(Z.C1, q[0]), 'blue', '上臂质心', 1], [P[1], rot(Z.J, q[0]), 'orange', '手肘', 0], [lerp(P[1], P[2], .5), rot(Z.C2, h), 'teal', '前臂质心', 2]].forEach(([p, v, col, n, i]) => { const on = f === i || f === 3; g.dot(...p, { r: on ? 8 : 6, c: col, ring: 'white' }); if (norm(v) * k > .03) g.arrow(...p, ...add(p, v, k), { c: col, w: on ? 6 : 3.5, a: on ? 1 : .35 }); if (on) g.text(...p, n, { c: col, bold: 1, dy: 26, fs: 13 }); }); s.r = Z;
        },
        info: s => s.r ? `加速度大小（m/s²）：上臂质心 <b>${fmt(norm(s.r.C1), 1)}</b>　手肘 <b>${fmt(norm(s.r.J), 1)}</b>　前臂质心 <b>${fmt(norm(s.r.C2), 1)}</b>` : ''
      },
      {
        sec: 'C 向内：力', title: '第二趟：从末端向内收力',
        why: ['每根杆加速所需的合力由两端共同提供：里侧的关节和外侧的杆。', '从末端开始，外侧已知，里侧就能一个个解出来。', '日常：拔河时靠近绳中间的人承受后面所有人的拉力｜工业现场：这趟算出的 f 和 n，同时用来校核轴承寿命'],
        q: '一根杆想要这样加速，关节该给它多大的力？',
        body: R`单独看杆 \(i\)：里侧关节给它 \(\mathbf f_i,\mathbf n_i\)；它给外侧杆 \(\mathbf f_{i+1},\mathbf n_{i+1}\)，所以外侧杆反过来推它，要取负号。力和力矩的方程整理后：\[\begin{aligned}\mathbf f_i&=\mathbf R\,\mathbf f_{i+1}+\mathbf F_i\\\mathbf n_i&=\mathbf N_i+\mathbf R\,\mathbf n_{i+1}+\mathbf p_C\times\mathbf F_i+\mathbf p_{i+1}\times\mathbf R\,\mathbf f_{i+1}\\\tau_i&=\mathbf n_i\cdot\hat{\mathbf z}\end{aligned}\](\(\mathbf R={}^{i}_{i+1}\mathbf R\)，移动关节取 \(\mathbf f_i\cdot\hat{\mathbf z}\)）<br>和上一章的静力递推相比，只多了 \(\mathbf F_i\)、\(\mathbf N_i\)、\(\mathbf p_C\times\mathbf F_i\) 三项。末端不接触东西时，从 \(\mathbf f_{n+1}=\mathbf n_{n+1}=\mathbf 0\) 开始。`,
        bodyS: '把手臂<b>拆成两截</b>单独看。前臂只有手肘拉着它，所以手肘的力（红）就等于前臂需要的合力（绿）。<br>上臂不一样：肩膀既要拉动上臂自己，还要顶住前臂传回来的反作用力。所以越靠近底座，担子越重。',
        one: '关节的力 = 自己这根杆的 + 外面所有杆传来的。', next: '公式齐了，先拿一根杆的手臂练手。',
        mis: R`漏掉 \(\mathbf p_C\times\mathbf F_i\)——合力作用在质心，关节在杆端，两者有距离，就会产生力矩。`,
        scene: '2d', view: { x: [-.55, 1.45], y: [-.55, 1.2] },
        knobs: [{ type: 'chips', k: 'e', label: '显示', opts: [[1, '拆开看'], [0, '装起来']], val: 1 }, { k: 'a1', label: R`肩加速度 \(\ddot\theta_1\)`, min: -10, max: 10, step: .5, val: 4 }, { k: 'a2', label: R`肘加速度 \(\ddot\theta_2\)`, min: -10, max: 10, step: .5, val: 0 }],
        init(s) { s.x = 0; },
        draw(g, s, t, dt) {
          s.x = clamp(s.x + ((s.e ? 1 : 0) - s.x) * Math.min(1, (dt || .016) * 4), 0, 1); const q = [rad(35), rad(40)], h = q[0] + q[1], Z = ne(ROD, q, [1, 1], [s.a1, s.a2]), P = L.fk(q, [.5, .4]), of = [.42 * s.x, .06 * s.x], A = P.slice(0, 2), B = [add(P[1], of), add(P[2], of)], k = .0062; s.r = Z; L.base(g, 0, 0); g.line(...A[0], ...A[1], { c: 'blue', w: 15 }); g.line(...B[0], ...B[1], { c: 'teal', w: 15 }); if (s.x > .1) g.line(...A[1], ...B[0], { c: 'gray', dash: true }); [A[0], A[1], B[0]].forEach(p => g.dot(...p, { r: 9, c: 'orange', ring: 'white' }));
          const f1 = rot(Z.f1, q[0]), f2 = rot(Z.F2, h), F1 = rot(Z.F1, q[0]), C1 = lerp(...A, .5), C2 = lerp(...B, .5); g.arrow(...C2, ...add(C2, f2, k), { c: 'green', w: 5, label: 'F₂' }); g.arrow(...C1, ...add(C1, F1, k), { c: 'green', w: 5, label: 'F₁' }); g.arrow(...B[0], ...add(B[0], f2, k), { c: 'red', w: 5, label: 'f₂' }); g.arrow(...A[1], ...add(A[1], f2, -k), { c: 'purple', w: 5, label: '−f₂' }); g.arrow(...A[0], ...add(A[0], f1, k), { c: 'red', w: 5, label: 'f₁' });
        },
        info: s => s.r ? `\\(|\\mathbf f_2|\\) = ${fmt(norm(s.r.F2), 1)} N，\\(|\\mathbf f_1|\\) = ${fmt(norm(s.r.f1), 1)} N　τ₂ = <b>${fmt(s.r.n2, 1)}</b>，τ₁ = <b>${fmt(s.r.n1, 1)}</b> N·m` : ''
      },
      {
        sec: 'D 手算', title: '一根杆：完整走一遍',
        q: '只有一个关节的摆臂，力矩公式长什么样？',
        why: ['先用最简单的例子，把两趟流程走熟。', '结果只有两项：惯性和重力，能直接凭常识检查。', '日常：荡秋千，起步靠推，停在高处靠撑｜工业现场：单轴翻转台、闸机、机器人的每个关节粗算，都用这一条'],
        body: R`均匀杆，质量 \(m\)，质心距关节 \(r\)，绕质心惯量 \(I_C\)，\(\theta\) 从水平量起。<br><b>向外</b>：\(\omega=\dot\theta\)，\(\dot\omega=\ddot\theta\)。底座的 \((0,g)\) 换到杆坐标系：\((g\,s_\theta,\ g\,c_\theta)\)。\[\dot{\mathbf v}_C=(-r\dot\theta^2+g\,s_\theta,\ \ r\ddot\theta+g\,c_\theta)\]<b>向内</b>：\(\mathbf F=m\dot{\mathbf v}_C\)，\(N=I_C\ddot\theta\)，\(\tau=N+r\,F_y\)：\[\boxed{\tau=(I_C+mr^2)\,\ddot\theta+mgr\cos\theta}\]括号里正是平行轴定理。向心项 \(-r\dot\theta^2\) 去哪了？它沿着杆，正对关节，力臂为 0，由轴承承受。`,
        bodyS: '挥动一根棍子要出两份劲：一份让它<b>变快变慢</b>（蓝），一份<b>托住重量</b>（绿）。两份加起来就是肩膀出的劲（橙）。<br>动作慢时，几乎全是绿的在起作用；动作一快，蓝的就压倒一切。把速度调快看看。',
        one: R`\(\tau=(I_C+mr^2)\ddot\theta+mgr\cos\theta\)。`, next: '两根杆时，第一根的运动会怎样牵连第二根？',
        ex: { q: R`均匀杆 \(m=4\) kg，\(l=0.6\) m，\(\theta=30^\circ\)，\(\ddot\theta=5\) rad/s²。求力矩。`, s: [R`\(I_C=\tfrac1{12}\times4\times0.36=0.12\)，\(mr^2=4\times0.09=0.36\)`, R`惯性：\(0.48\times5=2.40\)`, R`重力：\(4\times9.81\times0.3\times0.866=10.19\)`], a: R`\(\tau=12.6\) N·m` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'w', label: '来回快慢（rad/s）', min: 1, max: 8, step: .2, val: 3 }],
        draw(g, s, t) {
          const A = .9, f = x => { const th = A * sn(s.w * x), dd = -A * s.w ** 2 * sn(s.w * x); return [th, .48 * dd, 11.772 * c(th)]; }, X = LA.linspace(0, 6, 260), u = t % 6, r = f(u), p = g.panel(0, 0, 1, .5, { x: [-.8, .95], y: [-.62, .62], free: false, frame: false }), M = 20 + .48 * A * s.w ** 2; s.r = r; L.arm(p, [r[0]], [.6], { w: 15 }); p.dot(.3 * c(r[0]), .3 * sn(r[0]), { r: 6, c: 'green' }); const tau = r[1] + r[2]; L.turn(p, 0, 0, .2, .3, .3 + clamp(tau / 30, -1, 1) * 2.6, { c: 'orange' });
          const z = L.scope(g, 0, .54, 1, 1, { title: '蓝：惯性力矩，绿：重力矩，橙：总和（N·m）', x: [0, 6], y: [-M, M], xt: [1, 2, 3, 4, 5], yt: [-20, 20].concat(M > 45 ? [-40, 40] : []), xl: 't', cs: [{ P: X.map(x => [x, f(x)[1]]), c: 'blue' }, { P: X.map(x => [x, f(x)[2]]), c: 'green' }, { P: X.map(x => [x, f(x)[1] + f(x)[2]]), c: 'orange', w: 3.5 }] }); z.line(u, -M, u, M, { c: 'purple', dash: true });
        },
        info: s => s.r ? `现在：惯性 ${fmt(s.r[1], 1)} + 重力 ${fmt(s.r[2], 1)} = <b>${fmt(s.r[1] + s.r[2], 1)}</b> N·m` : ''
      },
      {
        sec: 'D 手算', title: '2R 去程：把加速度写出来',
        why: ['这是考试里最典型的动力学大题，步骤固定。', '把质量集中在杆端，式子短很多，方法完全一样。', '日常：做账先登记每一笔，再汇总｜工业现场：先用集中质量估算力矩，几分钟就能初选电机'],
        q: '两根杆的加速度怎样一行行写？',
        body: R`<b>简化</b>：质量 \(m_1,m_2\) 集中在两根杆的末端，于是 \(\mathbf I_C=\mathbf 0\)，\(\mathbf N_i=\mathbf 0\)。<br><b>杆 1</b>，写在 {1}：\(\dot{\mathbf v}_1=(g s_1,\ g c_1)\)，\[\dot{\mathbf v}_{C1}=(-l_1\dot\theta_1^2+gs_1,\ \ l_1\ddot\theta_1+gc_1)=:(a_x,a_y)\]<b>杆 2</b>，写在 {2}：手肘就在 \(m_1\) 处，乘 \({}^{2}_{1}\mathbf R\)：\[\dot{\mathbf v}_2=(c_2a_x+s_2a_y,\ -s_2a_x+c_2a_y)\]令 \(\omega=\dot\theta_1+\dot\theta_2\)，\(\alpha=\ddot\theta_1+\ddot\theta_2\)：\[\dot{\mathbf v}_{C2}=\dot{\mathbf v}_2+(-l_2\,\omega^2,\ \ l_2\,\alpha)\]先保留 \(a_x,a_y\) 这样的缩写，最后再展开。`,
        bodyS: '把每根杆想成一根没重量的棍子，末端绑一个铁球。第一个球的加速度先算出来（<b>蓝</b>），这也是手肘的加速度；前臂接过来，再加上自己甩动产生的，得到第二个球的（<b>青</b>）。<br>调旋钮，看哪个动作影响谁：动 θ₂ 时，第一个球不受影响。',
        one: '杆 1 的结果，转个坐标系，就是杆 2 的起点。', next: '回程怎么收？两个力矩分别是多少？',
        ex: { q: R`\(l=(0.5,0.4)\)，\(\theta=(0^\circ,90^\circ)\)，\(\dot\theta=(1,1)\)，\(\ddot\theta=(2,-1)\)。求 \(\dot{\mathbf v}_{C1}\)、\(\dot{\mathbf v}_{C2}\)。`, s: [R`\(a_x=-0.5\times1+0=-0.5\)，\(a_y=0.5\times2+9.81=10.81\)`, R`\(\dot{\mathbf v}_2=(a_y,\ -a_x)=(10.81,\ 0.5)\)`, R`\(\omega=2,\ \alpha=1\)：加 \((-0.4\times4,\ 0.4\times1)=(-1.6,\ 0.4)\)`], a: R`\(\dot{\mathbf v}_{C1}=(-0.5,\,10.81)\)，\(\dot{\mathbf v}_{C2}=(9.21,\,0.9)\) m/s²（各在自己的坐标系）` },
        scene: '2d', view: { x: [-.55, 1.15], y: [-.35, 1.1] },
        knobs: [{ k: 'q2', label: R`\(\theta_2\)`, min: -150, max: 150, step: 5, val: 90, fmt: deg }, { k: 'd1', label: R`肩速度 \(\dot\theta_1\)`, min: -4, max: 4, step: .5, val: 1 }, { k: 'd2', label: R`肘速度 \(\dot\theta_2\)`, min: -4, max: 4, step: .5, val: 1 }, { k: 'a1', label: R`肩加速度 \(\ddot\theta_1\)`, min: -10, max: 10, step: .5, val: 2 }, { k: 'a2', label: R`肘加速度 \(\ddot\theta_2\)`, min: -10, max: 10, step: .5, val: -1 }],
        draw(g, s) {
          const q = [0, rad(s.q2)], Z = ne(PM, q, [s.d1, s.d2], [s.a1, s.a2]), P = L.fk(q, [.5, .4]), h = q[1], k = .026; s.r = Z; L.arm(g, q, [.5, .4], { w: 6, c: ['blue', 'teal'], tip: false }); mass(g, P[1], 3, 'blue'); mass(g, P[2], 2, 'teal'); g.text(...P[1], 'm₁', { c: 'blue', bold: 1, dx: 26, dy: 10 }); g.text(...P[2], 'm₂', { c: 'teal', bold: 1, dx: 24, dy: 6 }); g.arrow(...P[1], ...add(P[1], Z.C1, k), { c: 'blue', w: 5, label: '第一个球', lk: .55, lo: 36 }); g.arrow(...P[2], ...add(P[2], rot(Z.C2, h), k), { c: 'teal', w: 5, label: '第二个球' });
        },
        info: s => s.r ? L.tbl([['量', '写在', '值（m/s²）'], ['v̇ C1', '{1}', pr(s.r.C1)], ['v̇ 2', '{2}', pr(s.r.v2)], ['v̇ C2', '{2}', pr(s.r.C2)]]) : ''
      },
      {
        sec: 'D 手算', title: '2R 回程：两个力矩',
        q: '力从外往里收，最后的公式长什么样？',
        why: ['得到的两行公式，就是这台机械臂的动力学方程。', '代数字、查极端情形，确认没有算错。', '日常：结账时总价要和小票逐项对得上｜工业现场：把公式算出的力矩和实测电流对比，能发现摩擦变大或负载超标'],
        body: R`<b>杆 2</b>：\(\mathbf F_2=m_2\dot{\mathbf v}_{C2}\)，\(\tau_2=l_2F_{2y}\)。<br><b>杆 1</b>：\(\tau_1=\tau_2+l_1F_{1y}+l_1(s_2F_{2x}+c_2F_{2y})\)。<br>展开整理：\[\begin{aligned}\tau_2&=m_2l_2^2(\ddot\theta_1+\ddot\theta_2)+m_2l_1l_2c_2\ddot\theta_1\\&\quad+m_2l_1l_2s_2\dot\theta_1^2+m_2l_2g\,c_{12}\\\tau_1&=\tau_2+(m_1+m_2)l_1^2\ddot\theta_1+m_2l_1l_2c_2(\ddot\theta_1+\ddot\theta_2)\\&\quad-m_2l_1l_2s_2(\dot\theta_1+\dot\theta_2)^2+(m_1+m_2)l_1g\,c_1\end{aligned}\]画面：手臂按设定的轨迹运动，实线是<b>两趟递推逐步算</b>出来的，白色虚点是上面的公式，两者重合。`,
        bodyS: '前臂先报账："我要这么多劲"（<b>青</b>）。肩膀收到账单，再加上自己那份，得到总账（<b>蓝</b>）。<br>注意一件怪事：只让肩膀动、手肘命令"保持不动"，青线也不是零。前臂被带着甩，手肘得使劲才能<b>稳住不动</b>。',
        one: '去程传加速度，回程收力，两行公式到手。', next: '能不能不画受力图、只用能量就得到同样的公式？',
        ex: { q: R`接上一步的数，\(m_1=3,\ m_2=2\) kg。求 \(\tau_1,\ \tau_2\)。`, s: [R`\(\mathbf F_2=2\times(9.21,\,0.9)=(18.42,\,1.8)\)，\(\mathbf F_1=3\times(-0.5,\,10.81)=(-1.5,\,32.43)\)`, R`\(\tau_2=0.4\times1.8=0.72\)`, R`\(\tau_1=0.72+0.5\times32.43+0.5\times(1\times18.42+0)\)`, R`\(=0.72+16.215+9.21\)`], a: R`\(\tau_1=26.1\)，\(\tau_2=0.72\) N·m` },
        note: '这里的质量集中在杆端。真实连杆的质心在中间、还有自身惯量，把 l 换成质心距离 r、再补上惯量即可，第 9 章给出完整形式。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '动作', opts: [['b', '两关节都动'], ['1', '只动肩'], ['2', '只动肘']], val: 'b' }, { k: 'sp', label: '快慢', min: .5, max: 4, step: .1, val: 2 }],
        init(s) { s.D = L.dyn(PM); },
        draw(g, s, t) {
          const A = s.m === '2' ? 0 : .8, B = s.m === '1' ? 0 : .9, w = s.sp, f = x => { const q = [.5 + A * sn(w * x), .8 + B * sn(1.5 * w * x)], d = [A * w * c(w * x), 1.5 * B * w * c(1.5 * w * x)], a = [-A * w * w * sn(w * x), -2.25 * B * w * w * sn(1.5 * w * x)], Z = ne(PM, q, d, a); return { q, n: [Z.n1, Z.n2], cl: s.D.tau(q, d, a) }; }, X = LA.linspace(0, 6, 220).map(x => [x, f(x)]), u = t % 6, r = f(u), M = Math.max(40, ...X.map(x => Math.abs(x[1].n[0]))) * 1.12, p = g.panel(0, 0, 1, .52, { x: [-1.3, 1.5], y: [-.75, 1], free: false, frame: false }), P = L.fk(r.q, [.5, .4]); s.r = r; L.arm(p, r.q, [.5, .4], { w: 7, c: ['blue', 'teal'], tip: false }); mass(p, P[1], 3, 'blue'); mass(p, P[2], 2, 'teal'); L.turn(p, 0, 0, .19, .4, .4 + clamp(r.n[0] / M * 1.4, -1, 1) * 2.6, { c: 'orange' }); L.turn(p, ...P[1], .15, .4, .4 + clamp(r.n[1] / M * 2.5, -1, 1) * 2.6, { c: 'orange' });
          const st = M > 160 ? 100 : M > 80 ? 50 : 20, z = L.scope(g, 0, .56, 1, 1, { title: '关节力矩（N·m）；蓝：肩 τ₁，青：肘 τ₂', x: [0, 6], y: [-M, M], xt: [1, 2, 3, 4, 5], yt: [-st, st], xl: 't', cs: [{ P: X.map(x => [x[0], x[1].n[0]]), c: 'blue', w: 4 }, { P: X.map(x => [x[0], x[1].n[1]]), c: 'teal', w: 4 }] }); X.forEach((x, i) => i % 9 || x[1].cl.forEach(v => z.dot(x[0], v, { r: 1.8, c: 'white' }))); z.line(u, -M, u, M, { c: 'purple', dash: true });
        },
        info: s => s.r ? `递推：(<b>${s.r.n.map(v => fmt(v)).join(', ')}</b>)　公式：(<b>${s.r.cl.map(v => fmt(v)).join(', ')}</b>) N·m` : ''
      }
    ],
    quiz: [
      { q: '细杆绕端点转动的惯量，是绕中点的几倍？', o: ['1 倍', '2 倍', '3 倍', '4 倍'], a: 3, e: R`\(\tfrac13ml^2\) 对 \(\tfrac1{12}ml^2\)，正好 4 倍。多出来的是平行轴定理里的 \(m(l/2)^2\)。` },
      { q: '牛顿–欧拉法的两趟分别传什么、往哪个方向？', o: ['先向外传速度和加速度，再向内收力和力矩', '先向内传速度和加速度，再向外收力和力矩', '两趟都从底座向外，先传力再传加速度', '两趟都从末端向内，先收力再收加速度'], a: 0, e: '运动从固定的底座开始已知，所以向外传；受力从自由的末端开始已知，所以向内收。' },
      { q: R`在牛顿–欧拉递推里，令 \({}^{0}\dot{\mathbf v}_0\) 等于向上的 g，效果是？`, o: ['手臂在电梯里才能用', '让底座真的动起来', '自动把每根杆的重力计入', '抵消掉惯性力'], a: 2, e: '"向上加速 g、没有重力"和"静止、有重力"的方程完全相同，这个加速度随递推传给每一根杆。' },
      { q: '一根杆绕关节匀速转动（水平面内，无重力），关节电机的力矩是？', o: [R`\(m\omega^2r\)`, '0', R`\(I\omega\)`, '随杆长变化'], a: 1, e: '角加速度为 0，力矩为 0。向心力确实存在，但它沿着杆，由轴承承担，力臂为 0。' },
      { q: '两个质量相同的零件，一个离转轴 0.2 m，另一个离 0.6 m（都看成质点）。惯量之比是？', o: ['1 : 3', '1 : 6', '1 : 9', '1 : 1'], a: 2, e: R`\(I=mr^2\)，距离 3 倍，惯量 9 倍。` },
      { q: '2R 臂只有肩关节在加速，手肘被命令保持角度不变。手肘电机的力矩（忽略重力）是？', o: ['一般不为 0，要拖着前臂一起加速', '一定为 0，因为手肘关节没有转动', '一般等于肩关节电机给出的力矩', '无法确定，要看手肘电机的型号'], a: 0, e: R`公式里 \(\tau_2\) 含有 \(\ddot\theta_1\) 和 \(\dot\theta_1^2\) 的项。前臂的运动状态在变，就需要手肘给它力矩。` }
    ],
    drills: [
      { en: R`A uniform rod of mass 3 kg and length 0.8 m is hinged at one end; a point mass of 1 kg is fixed at the other end. The rod is horizontal and \(\ddot\theta=2\) rad/s². Compute the torque.`, q: R`均匀杆 3 kg、长 0.8 m，一端铰接，另一端固定 1 kg 的质点。水平位置，\(\ddot\theta=2\) rad/s²。求力矩。`, s: [R`杆：\(\tfrac13\times3\times0.64=0.64\)；质点：\(1\times0.64=0.64\)；合计 1.28 kg·m²`, R`惯性力矩：\(1.28\times2=2.56\)`, R`重力矩：\((3\times0.4+1\times0.8)\times9.81=19.62\)`], a: R`\(22.2\) N·m` },
      { en: R`2R arm with \(l=(0.5,0.4)\), \(\theta=(0^\circ,90^\circ)\), \(\dot\theta=(2,0)\), \(\ddot\theta=0\), without gravity. Compute the acceleration of the hand recursively, express it in {2} and in the base frame, and check the result.`, q: R`2R 臂 \(l=(0.5,0.4)\)，\(\theta=(0^\circ,90^\circ)\)，\(\dot\theta=(2,0)\)，\(\ddot\theta=0\)，不计重力。用递推求手的加速度，写在 {2} 和底座里，并检查。`, s: [R`手肘在 {1}：\((-0.5\times4,\ 0)=(-2,\,0)\)`, R`换到 {2}：\((c_2\cdot(-2),\ -s_2\cdot(-2))=(0,\,2)\)`, R`加前臂的向心：\((-0.4\times4,\,0)\)，得 \((-1.6,\,2)\)`, R`换到底座（转 \(90^\circ\)）：\((-2,\,-1.6)\)`], a: R`底座里 \((-2,-1.6)\) m/s²，正好等于 \(-\omega^2\) 乘手的位置 \((0.5,0.4)\)，指向底座` },
      { en: R`You have obtained the torque equations of the 2R arm. Check them using three limiting cases.`, q: '拿到 2R 的力矩公式后，用三种极端情形检查它。', s: [R`静止：\(\tau_2=m_2l_2gc_{12}\)，\(\tau_1=\tau_2+(m_1+m_2)l_1gc_1\)，与第 7 章的 \(\mathbf G\) 一致`, R`\(l_2=0\)：\(\tau_1=(m_1+m_2)(l_1^2\ddot\theta_1+l_1gc_1)\)，变成一根杆挂一个质点`, R`\(\theta_2=0,\ \dot\theta_2=\ddot\theta_2=0\)、无重力：\(\tau_1=[m_1l_1^2+m_2(l_1+l_2)^2]\ddot\theta_1\)`], a: '三种都符合常识。考试写完公式，花一分钟做这种检查，能抓住大部分符号错误' },
      { en: R`A prismatic joint carries a 6 kg gripper along the vertical direction and is required to accelerate upwards at 2 m/s². Compute the actuator force recursively. What if it accelerates downwards at 2 m/s² instead?`, q: R`移动关节沿竖直方向带着 6 kg 的手爪，要求以 2 m/s² 向上加速。用递推求推力。若改为向下加速 2 m/s² 呢？`, s: [R`底座取 \(\dot v_0=9.81\)（向上），手爪 \(\dot v=9.81+\ddot d\)`, R`向上：\(f=6\times(9.81+2)\)`, R`向下：\(f=6\times(9.81-2)\)`], a: '向上 70.9 N；向下 46.9 N；静止时 58.9 N' }
    ],
    summary: [
      { t: '两条定律', d: '质心移动用牛顿，绕质心转动用欧拉', f: R`\mathbf F=m\dot{\mathbf v}_C,\ \ \mathbf N=\mathbf I\dot{\boldsymbol\omega}+\boldsymbol\omega\times\mathbf I\boldsymbol\omega` },
      { t: '平行轴', d: '质心惯量搬到别的轴，加上质量乘距离平方', f: R`I=I_C+md^2` },
      { t: '加速度两份', d: '切向管快慢，向心管拐弯', f: R`\mathbf a=\dot{\boldsymbol\omega}\times\mathbf p+\boldsymbol\omega\times(\boldsymbol\omega\times\mathbf p)` },
      { t: '重力小把戏', d: '底座以 g 向上加速', f: R`{}^{0}\dot{\mathbf v}_0=(0,\,g,\,0)^{\top}` },
      { t: '向内递推', d: '自己的合力 + 外侧传来的力', f: R`\mathbf f_i=\mathbf R\mathbf f_{i+1}+\mathbf F_i` },
      { t: '1R 结果', d: '惯性力矩 + 重力矩', f: R`\tau=(I_C+mr^2)\ddot\theta+mgr\cos\theta` }
    ],
    read: [
      { b: 'craig', s: '第 6 章（按索引查 "Newton-Euler"）', t: '读惯性张量和牛顿–欧拉递推' },
      { b: 'mr', s: '第 8 章 8.2、8.3 节', t: '读单刚体动力学和递推逆动力学' }
    ]
  });
})();
