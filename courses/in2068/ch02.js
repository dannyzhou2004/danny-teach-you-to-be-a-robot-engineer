/* IN2068 第 2 章：转动与刚体运动 */
(function () {
  const { fmt, clamp, seg, ease, rad, deg, range, mul, T, sub, add, scale, cross, norm, unit, rotx, roty, rotz, rt, pt, hat, expSO3, logSO3, I } = LA, L = LIB_in2068, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const ortho = () => I(3);

  /* 第 3 步：ZYX 欧拉角 → 旋转矩阵；第 11 步复用 */
  const zyx = (roll, pitch, yaw) => mul(mul(rotz(rad(yaw)), roty(rad(pitch))), rotx(rad(roll)));
  const angleBetween = (A, B) => { const E = mul(B, T(A)), c = clamp((E[0][0] + E[1][1] + E[2][2] - 1) / 2, -1, 1); return deg(Math.acos(c)); };

  /* 第 5 步：绕 z 转的点 */
  /* 第 7 步：把转 90° 切成 n 小步，每步沿切线走直线 */
  const walkArc = (th, n) => { const P = [[1, 0]]; for (let k = 0; k < n; k++) { const [x, y] = P[P.length - 1]; P.push([x - th / n * y, y + th / n * x]); } return P; };

  /* 第 9 步：平面刚体运动 p' = R p + d 的转动中心 c 满足 (I − R) c = d */
  const pole = (th, d) => {
    const c = Math.cos(th), s = Math.sin(th);
    if (Math.abs(1 - c) < 1e-6 && Math.abs(s) < 1e-6) return null;
    const a = 1 - c, b = s, det = a * a + b * b;
    return [(a * d[0] - b * d[1]) / det, (b * d[0] + a * d[1]) / det];
  };
  const rot2 = (th, p) => [Math.cos(th) * p[0] - Math.sin(th) * p[1], Math.sin(th) * p[0] + Math.cos(th) * p[1]];
  const tray = [[-.6, -.35], [.6, -.35], [.6, .35], [.25, .35], [.25, .62], [-.6, .35]];
  const trayAt = (c, th) => tray.map(p => add(rot2(th, p), c));

  /* 3D：一个带鼻子的盒子，姿态一眼看得出 */
  const gadget = (w, c) => { const g = w.group(); w.box([0, 0, 0], [1.3, .5, .22], { c, in: g }); w.box([.0, .0, .22], [.3, .5, .22], { c: 'orange', in: g }); w.sphere([.68, 0, 0], .12, { c: 'red', in: g }); return g; };
  const R2T = (Rm, p = [0, 0, 0]) => rt(Rm, p);

  RCI.chapter(2, {
    title: '转动与刚体运动', en: 'Rotations and Rigid Body Motion',
    intro: {
      need: '第 1 章的自由度：空间里的身体要 3 个数说位置、3 个数说朝向。矩阵乘向量会算就行；IN2067 第 1 章讲过旋转矩阵，忘了第一步会从平面讲起。',
      goals: ['说出欧拉角在什么情况下会失效', '用 Rodrigues 公式算一次绕轴转动', '用反对称矩阵算叉乘', '把平面里任意一次搬动说成绕一个点转', '由速度螺旋求身上任一点的速度', '算两个姿态之间真正差多少度']
    },
    steps: [
      {
        sec: 'A 写姿态', title: '手朝哪儿，先看平面',
        why: ['机器人端杯子，手朝上还是朝下差别很大。', '先在平面里把"朝向"写成数字，三维再加。', '日常：钟表指针指几点，一个角就够｜工业现场：焊枪要按工件的朝向对准'],
        q: '平面里，手的朝向怎么写成数字？',
        body: '平面里朝向只要一个角 \\(\\theta\\)。把手的两根轴在世界里的方向抄成两列，就是旋转矩阵 \\[\\mathbf R=\\begin{bmatrix}\\cos\\theta&-\\sin\\theta\\\\ \\sin\\theta&\\cos\\theta\\end{bmatrix}\\]手里坐标 \\(\\mathbf p\\) 的点，在世界里是 \\(\\mathbf R\\mathbf p\\)（原点重合时）。拖滑块：蓝点是手里固定的点 (1, 0)，它在世界里的坐标跟着变。',
        bodyS: '把杯子拿在手里转手腕：杯柄相对你的手一直在右边，相对房间却在不停换方向。旋转矩阵就是一张"手里的方向→房间里的方向"的换算表。',
        one: '旋转矩阵的列 = 手的两根轴在世界里指向哪。', next: '空间里转三次，顺序换一换会怎样？',
        ex: { q: '\\(\\theta=30^\\circ\\)，手里的点 (1, 0) 在世界里的坐标？', s: ['\\(\\mathbf R\\) 第一列 \\((\\cos30^\\circ,\\sin30^\\circ)\\)', '\\(\\mathbf R(1,0)^\\top\\) 就是第一列'], a: '约 (0.87, 0.50)' },
        scene: '2d', view: { x: [-2.2, 2.2], y: [-1.7, 1.9] },
        knobs: [{ k: 'th', label: '手转角 θ（°）', min: -180, max: 180, step: 5, val: 30 }],
        draw(g, s) {
          const th = rad(s.th);
          g.arrow(-1.9, 0, 1.9, 0, { c: 'gray', w: 2 }); g.arrow(0, -1.4, 0, 1.5, { c: 'gray', w: 2 });
          g.arrow(0, 0, ...rot2(th, [1.25, 0]), { c: 'red', w: 4 }); g.arrow(0, 0, ...rot2(th, [0, 1.25]), { c: 'green', w: 4 });
          g.arc(0, 0, .5, 0, th, { c: 'gold', wedge: true });
          const p = rot2(th, [1, 0]); g.dot(...p, { r: 8, c: 'blue', ring: 'white', w: 2 });
          g.text(0, 1.75, `世界里：(${n2(p[0])}, ${n2(p[1])})`, { bold: 1, fs: 18 });
          g.text(1.6, -.15, '世界 x', { c: 'mut', fs: 13 }); g.text(.45, 1.45, '世界 y', { c: 'mut', fs: 13 });
        },
        info: s => `手的 x 轴（红）= (${n2(Math.cos(rad(s.th)))}, ${n2(Math.sin(rad(s.th)))})`
      },
      {
        sec: 'A 写姿态', title: '先转哪个，有没有关系',
        g: { q: '手先绕固定的 x 轴转 90°，再绕固定的 y 轴转 90°。把两步顺序调换，最后的姿态一样吗？', o: ['一样，转的角度都没变', '不一样，顺序会影响结果', '只有角度很小时才一样'], a: 1, why: '以朝上的箭头为例：先 x 后 y 得到指向 −y，先 y 后 x 得到指向 x。两条路到了两个地方。' },
        why: ['空间里的姿态常常由几次转动拼成。', '姿态记错一点，手就会朝错方向。', '日常：拧魔方时先拧哪一层有讲究｜工业现场：示教器里三个角按约定的顺序解释'],
        q: '两次转动交换顺序，结果还一样吗？',
        body: '平面里只有一根转轴，转角直接相加，顺序无所谓。空间里有三根轴，矩阵乘法不能交换：\\[\\mathbf R_y\\mathbf R_x\\neq\\mathbf R_x\\mathbf R_y\\]绕固定轴时，后做的那次写在左边。左右两个盒子起点相同，各按一种顺序转。拖转角。',
        bodyS: '手机平放。先"向前翻"再"原地向右转"，和反过来做，屏幕最后朝的方向不一样。自己拿手机试一次最清楚。',
        one: '空间里的转动有顺序，交换一般得不到同一姿态。', next: '那用三个角记姿态，可靠吗？',
        ex: { q: '向量 \\(\\mathbf v=(0,0,1)\\)。先绕 x 转 90° 再绕固定 y 转 90°，结果？反过来呢？', s: ['先 x：\\((0,-1,0)\\)；再绕 y 转，y 轴上的量不变', '先 y：\\((1,0,0)\\)；再绕 x 转，x 轴上的量不变'], a: '\\((0,-1,0)\\) 和 \\((1,0,0)\\)' },
        scene: '3d', cam: { target: [0, 0, .2], r: 6.2, th: -.55, ph: .42 },
        knobs: [{ k: 'a', label: '每次转角（°）', min: 0, max: 90, step: 5, val: 90 }],
        build(w, s) {
          w.ground({ size: 6, step: 1, z: -1.1 });
          s.A = gadget(w, 'blue'); s.B = gadget(w, 'purple');
          s.fa = w.frame(I(4), .9, {}); s.fb = w.frame(I(4), .9, {});
          s.la = w.label('a', '先 x 后 y', [0, 0, 0], 'blue'); s.lb = w.label('b', '先 y 后 x', [0, 0, 0], 'dark');
        },
        tick(w, s, t) {
          const k = s.locked ? 0 : ease(seg(t, .3, 1.6)), k2 = s.locked ? 0 : ease(seg(t, 2, 3.3)), a = rad(s.a);
          const A = mul(roty(a * k2), rotx(a * k)), B = mul(rotx(a * k2), roty(a * k));
          const pa = [0, -1.6, .2], pb = [0, 1.6, .2];
          s.A.set(R2T(A, pa)); s.B.set(R2T(B, pb)); s.fa.set(R2T(A, pa)); s.fb.set(R2T(B, pb));
          s.la.at([0, -1.6, 1.55]); s.lb.at([0, 1.6, 1.55]);
        },
        info: s => { if (s.locked) return ''; const a = rad(s.a), A = mul(roty(a), rotx(a)), B = mul(rotx(a), roty(a)); return `两个结果相差 <b>${fmt(angleBetween(A, B), 0)}°</b>`; }
      },
      {
        sec: 'A 写姿态', title: '三个角里藏着的坑',
        why: ['三个角人看得懂，示教器上常见。', '有些姿态下它会丢掉一个自由度，控制器会犯糊涂。', '日常：飞行游戏里机头朝正上方时方向键变得别扭｜工业现场：机器人靠近某些姿态时程序报"奇异"'],
        q: '欧拉角什么时候会失灵？',
        body: '把姿态写成 \\(\\mathbf R=\\mathbf R_z(\\psi)\\mathbf R_y(\\theta)\\mathbf R_x(\\phi)\\)（\\(\\psi\\) 偏航、\\(\\theta\\) 俯仰、\\(\\phi\\) 横滚），这叫<b>欧拉角</b>的一种约定。当 \\(\\theta=90^\\circ\\)，整个矩阵只依赖 \\(\\psi-\\phi\\)：横滚和偏航变成同一件事。这叫<b>万向锁</b>，属于表示方式的<b>奇异</b>（那里少一个方向可调）。俯仰设 90°，比较两个滑块的效果。',
        bodyS: '地球仪上的南北极：经度在那里随便写都是同一点。欧拉角在俯仰 90° 时也一样，两个数管的是同一个动作。',
        hard: '直接算：\\(\\mathbf R_y(90^\\circ)\\mathbf R_x(\\phi)=\\mathbf R_z(-\\phi)\\mathbf R_y(90^\\circ)\\)，代入得 \\(\\mathbf R=\\mathbf R_z(\\psi-\\phi)\\mathbf R_y(90^\\circ)\\)。\\(\\psi\\) 和 \\(\\phi\\) 只以差出现。',
        one: '三个角在俯仰 ±90° 处少一个方向，这叫万向锁。', next: '有没有不分三步、一次转到位的写法？',
        ex: { q: '俯仰 90°。把横滚加 10°，等于把偏航怎样？', s: ['结果只依赖 \\(\\psi-\\phi\\)'], a: '偏航减 10°' },
        scene: '3d', cam: { target: [0, 0, .1], r: 4.6, th: -.8, ph: .45 },
        knobs: [{ k: 'ro', label: '横滚 φ（°）', min: -90, max: 90, step: 10, val: 20 }, { k: 'pi', label: '俯仰 θ（°）', min: 0, max: 90, step: 5, val: 90 }, { k: 'ya', label: '偏航 ψ（°）', min: -90, max: 90, step: 10, val: 40 }],
        build(w, s) { w.ground({ size: 4, step: 1, z: -1 }); s.g = gadget(w, 'blue'); s.f = w.frame(I(4), 1.3, {}); },
        tick(w, s) { const Rm = zyx(s.ro, s.pi, s.ya); s.g.set(R2T(Rm)); s.f.set(R2T(Rm)); },
        info: s => s.pi === 90 ? `俯仰 90°：姿态只看 ψ−φ = <b>${neg(s.ya - s.ro)}°</b>，横滚和偏航分不开了` : `俯仰 ${s.pi}°：横滚和偏航各管各的`
      },
      {
        sec: 'B 一根轴', title: '一次转到位',
        why: ['希望有一种写法，任何姿态都能一步说清。', '后面的控制误差、速度都用它。', '日常：拧瓶盖就是绕一根轴转｜工业现场：路径插值常让姿态绕一根固定轴均匀转过去'],
        q: '任意姿态能不能看成绕某一根轴转了一次？',
        body: '能。任何三维转动，都等于绕某根轴 \\(\\hat{\\boldsymbol\\omega}\\)（长度为 1 的方向向量）转某个角 \\(\\theta\\)，这是欧拉旋转定理。把两者合成 \\(\\boldsymbol\\omega\\theta\\)，叫<b>轴角</b>：3 个数。\\(\\theta\\) 从 0 到 180° 就够。画面里金色是轴。拖方向和转角。',
        bodyS: '无论怎样摆弄一本书，从起始位置到最终位置，总能找到一根"钉子"，绕它转一下就到了。钉子的方向加转多少，就是全部信息。',
        one: '任何姿态 = 绕一根轴 ω 转角度 θ。', next: '绕轴转的时候，身上每个点速度多大、朝哪？',
        ex: { q: '姿态是绕 z 轴转 60°。写成轴角。', s: ['轴 \\((0,0,1)\\)', '角 \\(60^\\circ=1.047\\) 弧度'], a: '\\(\\boldsymbol\\omega\\theta=(0,0,1.047)\\)' },
        scene: '3d', cam: { target: [0, 0, .1], r: 4.8, th: -.7, ph: .42 },
        knobs: [{ k: 'az', label: '轴的方位角（°）', min: -180, max: 180, step: 10, val: 40 }, { k: 'el', label: '轴的仰角（°）', min: -90, max: 90, step: 10, val: 40 }, { k: 'ang', label: '转角 θ（°）', min: 0, max: 180, step: 5, val: 120 }],
        build(w, s) { w.ground({ size: 4, step: 1, z: -1 }); s.g = gadget(w, 'blue'); s.f = w.frame(I(4), 1.1, {}); s.ax = w.arrow([0, 0, 0], [0, 0, 1.6], { c: 'gold', r: .03 }); s.lb = w.label('w', '轴 ω', [0, 0, 1.7], 'gold'); },
        tick(w, s, t) {
          const az = rad(s.az), el = rad(s.el), k = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)], a = rad(s.ang) * ease(seg(t % 4, .2, 2.4));
          const Rm = expSO3(scale(k, a)); s.g.set(R2T(Rm)); s.f.set(R2T(Rm));
          s.ax.set(scale(k, -1.6), scale(k, 1.6)); s.lb.at(scale(k, 1.75));
        },
        info: s => { const az = rad(s.az), el = rad(s.el), k = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)]; return `ω = ${vec(k)}，θ = ${s.ang}°`; }
      },
      {
        sec: 'B 一根轴', title: '转动时每个点的速度',
        why: ['手一转，指尖和杯沿走得快慢不同。', '这个公式后面写速度、写力都要用。', '日常：旋转木马越靠外跑得越快｜工业现场：手腕转动时工具尖端的线速度要限幅'],
        q: '刚体绕轴转时，某个点的速度是多少？',
        body: '平面里：点到轴心距离 \\(r\\)，角速度 \\(\\omega\\)（每秒转多少弧度），速度大小 \\(\\omega r\\)，方向垂直于半径。三维里写成<b>叉乘</b>：\\[\\mathbf v=\\boldsymbol\\omega\\times\\mathbf p\\]叉乘结果垂直于两个向量。分量：\\((\\omega_yp_z-\\omega_zp_y,\\ \\omega_zp_x-\\omega_xp_z,\\ \\omega_xp_y-\\omega_yp_x)\\)。画面是俯视图，\\(\\boldsymbol\\omega\\) 垂直纸面。拖点。',
        bodyS: '唱片在转。贴近中心的灰尘慢慢挪，贴在边上的灰尘飞快地扫过。快慢跟离中心多远成正比，方向总是沿圆的切线。',
        one: '转动中点的速度是 ω × p，垂直于半径。', next: '叉乘能不能写成矩阵乘法？',
        ex: { q: '\\(\\boldsymbol\\omega=(0,0,2)\\) rad/s，点 \\(\\mathbf p=(3,1,0)\\) m。速度？', s: ['\\(x:\\ \\omega_yp_z-\\omega_zp_y=0-2\\times1\\)', '\\(y:\\ \\omega_zp_x-\\omega_xp_z=2\\times3-0\\)'], a: '\\((-2,6,0)\\) m/s' },
        scene: '2d', view: { x: [-3.2, 3.2], y: [-2.2, 2.6] },
        knobs: [{ k: 'om', label: 'ω（rad/s）', min: -2, max: 2, step: .1, val: 1 }],
        init(s) { s.p = [1.5, .8]; },
        drag: '拖蓝点换位置',
        draw(g, s, t) {
          const om = s.om, p = s.p, r = Math.hypot(...p), v = [-om * p[1], om * p[0]];
          g.circle(0, 0, r, { c: 'line', w: 2, dash: true }); g.dot(0, 0, { r: 6, c: 'gold' }); g.text(0, -.25, '轴（指向你）', { c: 'gold', fs: 13 });
          g.line(0, 0, ...p, { c: 'mut', w: 2 }); g.arrow(...p, p[0] + v[0] * .4, p[1] + v[1] * .4, { c: 'green', w: 5 });
          g.handle('p', s.p, { label: 'p', min: [-2.2, -1.6], max: [2.2, 1.7] });
          const q = rot2(om * (t % 6), p); g.dot(...q, { r: 5, c: 'blue', a: .6 });
          g.text(0, 2.35, `v = ${vec([v[0], v[1], 0])} m/s`, { bold: 1, fs: 18 });
        },
        info: s => `半径 ${n2(Math.hypot(...s.p))} m，速度大小 ${n2(Math.abs(s.om) * Math.hypot(...s.p))} m/s`
      },
      {
        sec: 'B 一根轴', title: '叉乘写成一张表',
        why: ['矩阵可以连乘、求逆、交给电脑。', '后面的速度换坐标、雅可比全靠它。', '日常：把一道算术步骤做成固定表格，照着填就行｜工业现场：控制器代码里叉乘通常就写成矩阵'],
        q: '把 \\(\\boldsymbol\\omega\\times\\mathbf p\\) 写成矩阵乘 \\(\\mathbf p\\)，矩阵长什么样？',
        body: '把 \\(\\boldsymbol\\omega=(\\omega_x,\\omega_y,\\omega_z)\\) 排成 \\[[\\boldsymbol\\omega]=\\begin{bmatrix}0&-\\omega_z&\\omega_y\\\\ \\omega_z&0&-\\omega_x\\\\ -\\omega_y&\\omega_x&0\\end{bmatrix}\\]则 \\([\\boldsymbol\\omega]\\mathbf p=\\boldsymbol\\omega\\times\\mathbf p\\)。它满足 \\([\\boldsymbol\\omega]^\\top=-[\\boldsymbol\\omega]\\)，叫<b>反对称矩阵</b>。所有这种 3×3 矩阵组成的集合记作 <b>so(3)</b>：角速度换了件衣服。拖三个分量看格子怎么变。',
        bodyS: '叉乘像一套固定动作：拿 ω 的三个数按固定位置填进九宫格，对角线空着，对称位置一正一负。填好后，只剩普通的矩阵乘法。',
        one: '叉乘 = 反对称矩阵乘向量；这些矩阵组成 so(3)。', next: '知道瞬时速度，转过一大圈后的姿态怎么算？',
        ex: { q: '\\(\\boldsymbol\\omega=(1,2,3)\\)，\\(\\mathbf p=(1,0,0)\\)。用矩阵求 \\(\\boldsymbol\\omega\\times\\mathbf p\\)。', s: ['\\([\\boldsymbol\\omega]\\) 的第一列是 \\((0,\\ \\omega_z,\\ -\\omega_y)\\)', '乘 \\((1,0,0)\\) 就是取第一列'], a: '\\((0,3,-2)\\)' },
        scene: '2d', view: { x: [-.2, 9.2], y: [0, 5] },
        knobs: [{ k: 'x', label: 'ωx', min: -3, max: 3, step: 1, val: 1 }, { k: 'y', label: 'ωy', min: -3, max: 3, step: 1, val: 2 }, { k: 'z', label: 'ωz', min: -3, max: 3, step: 1, val: 3 }],
        draw(g, s) {
          const w = [s.x, s.y, s.z], M = hat(w), p = [1, 1, 0], v = mul(M, p);
          const col = (i, j) => i === j ? 'mut' : (i + j === 3 ? 'red' : i + j === 2 ? 'green' : 'blue');
          g.text(2, 4.55, '[ω]', { bold: 1, fs: 18 });
          M.forEach((r, i) => r.forEach((x, j) => { g.rect(.5 + j * 1, 3 - i * 1, .95, .95, { fill: col(i, j), fa: i === j ? .1 : .22, c: null, r: 6 }); g.text(1 + j, 3.47 - i, neg(x), { bold: 1, fs: 20, bg: false }); }));
          g.text(4.3, 2.45, '×', { fs: 22 }); g.text(5.2, 4.55, 'p', { bold: 1, fs: 18 }); p.forEach((x, i) => g.text(5.2, 3.47 - i, x, { bold: 1, fs: 20 }));
          g.text(6.2, 2.45, '=', { fs: 22 }); g.text(7.7, 4.55, 'ω × p', { bold: 1, fs: 18 }); v.forEach((x, i) => g.text(7.7, 3.47 - i, neg(x), { bold: 1, fs: 20, c: 'green' }));
          g.text(4.5, .3, '同色的两格一正一负', { c: 'mut' });
        },
        info: s => { const w = [s.x, s.y, s.z]; return `叉乘直接算：${vec(cross(w, [1, 1, 0]), 0)}，和矩阵乘结果一样`; }
      },
      {
        sec: 'B 一根轴', title: '小步走到头',
        g: { q: '把绕原点的 90° 转动切成 n 小步，每步沿当前速度走一段直线。n 越来越大，终点会怎样？', o: ['越来越靠近目标点', '偏外的距离保持不变', '偏得越来越远离目标'], a: 0, why: '一步走直线会偏到圆外；步数翻倍，每步偏得少得更多，总误差趋于 0，终点收敛到 (0, 1)。' },
        why: ['要从瞬时速度推出转完以后的姿态。', '这一步就是"指数映射"的来历。', '日常：用很多小直线段画圆，段数越多越圆｜工业现场：控制器按很小的时间步长一步步更新姿态'],
        q: '由角速度怎么得到转过一个大角度后的结果？',
        body: '匀速转时 \\(\\dot{\\mathbf p}=[\\boldsymbol\\omega]\\mathbf p\\)。一小步 \\(\\Delta\\)：\\(\\mathbf p\\approx(\\mathbf I+[\\boldsymbol\\omega]\\Delta)\\mathbf p\\)。\\(n\\) 步后 \\((\\mathbf I+[\\boldsymbol\\omega]\\theta/n)^n\\mathbf p\\)，这里 \\(\\lVert\\boldsymbol\\omega\\rVert=1\\)。\\(n\\to\\infty\\) 的极限叫<b>矩阵指数</b>，记作 \\(e^{[\\hat{\\boldsymbol\\omega}]\\theta}\\)，结果是一个旋转矩阵。拖步数。',
        bodyS: '绕着花坛走：一次迈一大步直走，会走到花坛外面；步子迈得越碎，走出来的路越贴着圆，终点也越准。',
        hard: '对比普通数：\\((1+x/n)^n\\to e^x\\)。矩阵一样定义 \\(e^{\\mathbf A}=\\mathbf I+\\mathbf A+\\tfrac{\\mathbf A^2}{2!}+\\dots\\)。对反对称 \\(\\mathbf A\\)，\\(e^{\\mathbf A}(e^{\\mathbf A})^\\top=e^{\\mathbf A}e^{-\\mathbf A}=\\mathbf I\\)，所以结果是旋转。',
        one: '很多小步的极限就是指数 e 的 [ω]θ 次方。', next: '这个极限有没有不用算无穷步的公式？',
        scene: '2d', view: { x: [-1.3, 2.3], y: [-.5, 2] },
        knobs: [{ k: 'n', label: '步数 n', min: 1, max: 60, step: 1, val: 3 }],
        draw(g, s) {
          g.circle(0, 0, 1, { c: 'line', w: 2 }); g.dot(0, 0, { r: 4, c: 'mut' });
          g.dot(1, 0, { r: 6, c: 'ink' }); g.dot(0, 1, { r: 9, c: 'gold', ring: 'white', w: 2 }); g.text(-.25, 1.15, '准确的终点', { c: 'gold', fs: 13 });
          if (s.locked) { g.path([[1, 0], [1, PI / 4]], { c: 'blue', w: 3, dash: true }); g.text(1.55, .5, '第一步的方向', { c: 'blue', fs: 13 }); return; }
          const P = walkArc(PI / 2, s.n); g.path(P, { c: 'blue', w: 3 }); if (s.n <= 20) P.forEach(p => g.dot(...p, { r: 3.5, c: 'blue' }));
          const e = P[P.length - 1]; g.dot(...e, { r: 7, c: 'red' });
          g.text(.5, 1.85, `终点 (${n2(e[0])}, ${n2(e[1])})`, { bold: 1, fs: 17 });
        },
        info: s => { if (s.locked) return ''; const e = walkArc(PI / 2, s.n).pop(); return `离圆心距离 ${n2(Math.hypot(...e), 3)}（准确值 1），离 (0, 1) 差 ${n2(Math.hypot(e[0], e[1] - 1), 3)}`; }
      },
      {
        sec: 'B 一根轴', title: 'Rodrigues 公式',
        why: ['考试会让你手算一个绕任意轴的转动。', '不用无穷级数，几步算完。', '日常：公式记熟就不用每次从头推｜工业现场：视觉位姿估计里更新朝向用的就是它'],
        q: '指数映射怎么直接算出来？',
        body: '轴长度为 1 时，令 \\(\\mathbf K=[\\hat{\\boldsymbol\\omega}]\\)：\\[\\mathbf R=\\mathbf I+\\sin\\theta\\,\\mathbf K+(1-\\cos\\theta)\\,\\mathbf K^2\\]这叫 <b>Rodrigues 公式</b>。直接作用在向量上更省事：\\[\\begin{aligned}\\mathbf R\\mathbf p=\\mathbf p&+\\sin\\theta\\,(\\hat{\\boldsymbol\\omega}\\times\\mathbf p)\\\\&+(1-\\cos\\theta)\\,\\hat{\\boldsymbol\\omega}\\times(\\hat{\\boldsymbol\\omega}\\times\\mathbf p)\\end{aligned}\\]画面里点 p 绕倾斜的轴转。拖转角。',
        bodyS: '把点的位置拆成两块：沿轴方向的那块不动，垂直于轴的那块像钟表指针一样转 θ 角。公式里的三项就是在做这件事。',
        hard: '当 \\(\\lVert\\hat{\\boldsymbol\\omega}\\rVert=1\\) 时 \\(\\mathbf K^3=-\\mathbf K\\)。代入 \\(e^{\\mathbf K\\theta}=\\sum\\mathbf K^n\\theta^n/n!\\)，奇数项合成 \\(\\sin\\theta\\,\\mathbf K\\)，偶数项合成 \\((1-\\cos\\theta)\\mathbf K^2\\)。',
        one: 'R = I + sinθ K + (1−cosθ) K²。', next: '只会转还不够，身体还要挪位置。',
        ex: { q: '轴 \\((0,0,1)\\)，\\(\\theta=90^\\circ\\)，\\(\\mathbf p=(2,0,0)\\)。用向量形式求 \\(\\mathbf R\\mathbf p\\)。', s: ['\\(\\sin\\theta=1,\\ 1-\\cos\\theta=1\\)', '\\(\\hat{\\boldsymbol\\omega}\\times\\mathbf p=(0,2,0)\\)，\\(\\hat{\\boldsymbol\\omega}\\times(\\hat{\\boldsymbol\\omega}\\times\\mathbf p)=(-2,0,0)\\)', '\\((2,0,0)+(0,2,0)+(-2,0,0)\\)'], a: '\\((0,2,0)\\)' },
        scene: '3d', cam: { target: [.2, .2, .3], r: 4.6, th: -.55, ph: .5 },
        knobs: [{ k: 'ang', label: '转角 θ（°）', min: 0, max: 360, step: 10, val: 110 }],
        build(w, s) {
          const k = unit([0, .6, .8]), p0 = [1.1, 0, .2]; s.k = k; s.p0 = p0;
          w.ground({ size: 4, step: 1, z: -.6 });
          w.arrow(scale(k, -.6), scale(k, 1.8), { c: 'gold', r: .025 }); w.label('w', '轴 ω', scale(k, 1.95), 'gold');
          w.line(range(73, i => mul(expSO3(scale(k, rad(i * 5))), p0)), { c: 'gray', r: .008 });
          w.arrow([0, 0, 0], p0, { c: 'mut', r: .015 }); w.sphere(p0, .08, { c: 'mut' });
          s.a = w.arrow([0, 0, 0], p0, { c: 'blue', r: .03 }); s.s = w.sphere(p0, .11, { c: 'blue' }); s.lp = w.label('p0', 'p', [p0[0], p0[1], p0[2] - .25], 'dim'); s.lq = w.label('q', 'R p', p0, 'blue');
        },
        tick(w, s) { const q = mul(expSO3(scale(s.k, rad(s.ang))), s.p0); s.a.set([0, 0, 0], q); s.s.at(q); s.lq.at([q[0], q[1], q[2] + .25]); },
        info: s => `轴 (0, 0.6, 0.8)，p = (1.1, 0, 0.2)<br>R p = ${vec(mul(expSO3(scale(unit([0, .6, .8]), rad(s.ang))), [1.1, 0, .2]))}`
      },
      {
        sec: 'C 带平移', title: '把托盘搬过去',
        g: { q: '桌面上一个托盘要换个位置，朝向也变了。能不能只靠绕某一个点转一次就到位（忽略路上的障碍）？', o: ['不能，还得额外平移一下', '只有两处距离很短时能', '能，朝向变了就找得到中心'], a: 2, why: '朝向一变，(I − R) 可逆，总能解出唯一的转动中心。只有朝向没变时，这件事才是纯平移。' },
        why: ['机器人搬东西，目标是新的位置加新的朝向。', '能不能当成一个动作来算，要先弄清。', '日常：开门时门板整块绕门轴走｜工业现场：转台夹具靠一个转轴完成换位'],
        q: '一次既挪位置又转角度，有没有更简单的说法？',
        body: '刚体搬动写成 \\(\\mathbf p\'=\\mathbf R\\mathbf p+\\mathbf d\\)（\\(\\mathbf d\\) 是平移）。找一个搬前搬后不动的点 \\(\\mathbf c\\)：\\((\\mathbf I-\\mathbf R)\\mathbf c=\\mathbf d\\)。平面里只要转角不为零就有解：整件事是绕 \\(\\mathbf c\\) 转 \\(\\theta\\)。三维的结论是<b>螺旋运动</b>：绕一根轴转，同时沿轴平移。拖绿点和转角。',
        bodyS: '挪一张桌子到房间另一头，看起来又推又转。其实在平面里总能钉一根钉子，绕它转一下，桌子就正好到位。',
        hard: '设 \\(\\mathbf R\\) 是转 \\(\\theta\\) 的平面旋转。\\(\\det(\\mathbf I-\\mathbf R)=(1-\\cos\\theta)^2+\\sin^2\\theta=2-2\\cos\\theta\\)，\\(\\theta\\neq0\\) 时非零，故解唯一。',
        one: '平面刚体搬动 = 绕一个点转一次；空间里是螺旋。', next: '运动进行中，每个点的瞬时速度怎么写？',
        ex: { q: '转角 90°，平移 \\(\\mathbf d=(2,0)\\)。转动中心？', s: ['\\(\\mathbf I-\\mathbf R=\\begin{bmatrix}1&1\\\\-1&1\\end{bmatrix}\\)', '解 \\(c_x+c_y=2,\\ -c_x+c_y=0\\)'], a: '\\((1,1)\\)' },
        scene: '2d', view: { x: [-3.2, 3.6], y: [-2.6, 3.4] },
        knobs: [{ k: 'th', label: '朝向变化（°）', min: -150, max: 150, step: 5, val: 70 }],
        init(s) { s.p = [1.6, .9]; },
        drag: '拖绿点放目标位置',
        draw(g, s, t) {
          const th = rad(s.th), a = [-1.4, -.2], d = sub(s.p, rot2(th, a)), c = pole(th, d);
          g.poly(trayAt(a, 0), { fill: 'gray', fa: .35, c: 'gray', w: 2 }); g.text(a[0], a[1] - .75, '原位置', { c: 'mut', fs: 13 });
          g.poly(trayAt(s.p, th), { fill: 'green', fa: .15, c: 'green', w: 2 });
          g.handle('p', s.p, { c: 'green', min: [-1.6, -1.2], max: [2.2, 2.2] });
          if (s.locked) { g.text(.2, 3.05, '能只靠一次转动吗？', { bold: 1, fs: 18 }); return; }
          const k = ease(seg(t % 4, .3, 2.6));
          if (c && Math.hypot(...c) < 30) {
            const pos = add(c, rot2(th * k, sub(a, c)));
            g.poly(trayAt(pos, th * k), { fill: 'blue', fa: .3, c: 'blue', w: 3 });
            g.dot(...c, { r: 7, c: 'red', ring: 'white', w: 2 }); const lab = [c[0] - .75, c[1]];
          g.text(lab[0], lab[1], '转动中心', { c: 'red', bold: 1, fs: 13 });
            g.line(...c, ...a, { c: 'red', w: 1, dash: true }); g.line(...c, ...s.p, { c: 'red', w: 1, dash: true });
            g.text(.2, 3.05, `绕 (${n2(c[0])}, ${n2(c[1])}) 转 ${neg(s.th)}°`, { bold: 1, fs: 18 });
          } else {
            const pos = add(a, scale(sub(s.p, a), k)); g.poly(trayAt(pos, 0), { fill: 'blue', fa: .3, c: 'blue', w: 3 });
            g.text(.2, 3.05, '朝向没变：纯平移（中心在无穷远）', { bold: 1, fs: 16 });
          }
        },
        info: s => { if (s.locked) return ''; const c = pole(rad(s.th), sub(s.p, rot2(rad(s.th), [-1.4, -.2]))); return c ? `中心到原位置和新位置的距离相等：${n2(norm(sub(c, [-1.4, -.2])))} 和 ${n2(norm(sub(c, s.p)))}` : '转角为 0，只有平移'; }
      },
      {
        sec: 'C 带平移', title: '速度螺旋',
        why: ['手的运动同时有转动和移动。', '6 个数说清整个刚体的瞬时运动，雅可比的输出就是它。', '日常：拧螺丝时手一边转一边前进｜工业现场：装配时工具沿轴线旋进'],
        q: '刚体上任意一点此刻的速度，需要知道什么？',
        body: '只需两样：角速度 \\(\\boldsymbol\\omega\\) 和"此刻在原点处的那个点的速度" \\(\\mathbf v\\)。两者合起来 \\(\\boldsymbol\\xi=(\\mathbf v,\\boldsymbol\\omega)\\) 叫<b>速度螺旋</b>（twist）；有的书写成 \\((\\boldsymbol\\omega,\\mathbf v)\\)，看题面约定。任一点 \\[\\dot{\\mathbf p}=\\mathbf v+\\boldsymbol\\omega\\times\\mathbf p\\]写成 4×4 矩阵 \\(\\begin{bmatrix}[\\boldsymbol\\omega]&\\mathbf v\\\\ \\mathbf 0&0\\end{bmatrix}\\)，全体记作 <b>se(3)</b>。拖 \\(\\omega_z\\) 和沿轴速度。',
        bodyS: '飞出去的旋转飞盘：只要知道它转得多快、中心飞得多快，就能算出边缘任何一点此刻往哪走。',
        one: '6 个数 (v, ω) 决定刚体上所有点的速度。', next: '现在的姿态和想要的姿态，相差多少？',
        note: '公式里的 v 是原点位置那个点的速度。换参考点，v 的数值会变，ω 不变。',
        ex: { q: '\\(\\boldsymbol\\omega=(0,0,2)\\)，\\(\\mathbf v=(1,0,0.5)\\)，点 \\(\\mathbf p=(0,3,0)\\)。速度？', s: ['\\(\\boldsymbol\\omega\\times\\mathbf p=(-6,0,0)\\)', '加上 \\(\\mathbf v\\)'], a: '\\((-5,0,0.5)\\) m/s' },
        scene: '3d', cam: { target: [0, 0, .9], r: 6, th: -.7, ph: .35 },
        knobs: [{ k: 'oz', label: 'ωz（rad/s）', min: -3, max: 3, step: .5, val: 2 }, { k: 'vz', label: '沿轴速度（m/s）', min: -.5, max: .5, step: .1, val: .2 }],
        build(w, s) {
          w.ground({ size: 4, step: 1 }); w.arrow([0, 0, 0], [0, 0, 2.6], { c: 'gold', r: .02 }); w.label('z', '转轴', [0, 0, 2.75], 'gold');
          s.path = w.line(range(81, i => [1, 0, i * .02]), { c: 'gray', r: .008 });
          s.g = w.group(); w.box([0, 0, 0], [.36, .22, .1], { c: 'blue', in: s.g }); w.box([.0, .0, .1], [.12, .22, .1], { c: 'orange', in: s.g }); s.p = w.sphere([1, 0, .5], .07, { c: 'blue' }); s.v = w.arrow([1, 0, .5], [1, .5, .5], { c: 'green', r: .03 }); s.lv = w.label('v', '速度', [1, .5, .5], 'green');
        },
        tick(w, s, t) {
          const tt = t % 4, th = s.oz * tt, z = .6 + s.vz * tt, p = [Math.cos(th), Math.sin(th), z];
          s.path.set(range(81, i => { const u = 4 * i / 80; return [Math.cos(s.oz * u), Math.sin(s.oz * u), .6 + s.vz * u]; }));
          s.g.set(rt(rotz(th), p));
          const vel = [-s.oz * p[1], s.oz * p[0], s.vz];
          s.p.at(p); s.v.set(p, add(p, scale(vel, .5))); s.lv.at(add(add(p, scale(vel, .6)), [0, 0, .15]));
        },
        info: s => `点在半径 1 m 处：速度大小 √((ω·1)² + v²) = <b>${n2(Math.hypot(s.oz, s.vz))}</b> m/s`
      },
      {
        sec: 'D 比姿态', title: '两个姿态差多远',
        g: { q: '俯仰同为 90°。姿态一：横滚 0°、偏航 0°；姿态二：横滚 90°、偏航 90°。从一转到二最少转多少度？', o: ['90°，两个角各差 90°', '0°，是同一个姿态', '127°，两个角差值合起来'], a: 1, why: '俯仰 90° 时只看偏航减横滚，两个姿态都是 0，完全重合。欧拉角相减给出的差是假的。' },
        why: ['控制器要知道还差多少、往哪转。', '误差算错，手会绕远路甚至抖动。', '日常：导航里"还差多少度"要按实际最短转法算｜工业现场：姿态误差喂给控制器前用旋转矩阵计算'],
        q: '两个姿态的差，应该怎么算？',
        body: '当前 \\(\\mathbf R\\)、目标 \\(\\mathbf R_d\\)。要从当前到目标，再转一个 \\(\\mathbf R_e=\\mathbf R_d\\mathbf R^\\top\\)。转角 \\[\\theta_e=\\arccos\\frac{\\operatorname{tr}\\mathbf R_e-1}{2}\\]\\(\\operatorname{tr}\\) 是对角线之和。再取轴 \\(\\hat{\\boldsymbol\\omega}_e\\)，误差向量 \\(\\hat{\\boldsymbol\\omega}_e\\theta_e\\)（\\(\\mathbf R_e\\) 的<b>对数</b>）。取轴的公式（\\(0<\\theta<180^\\circ\\) 时）：\\[\\hat{\\boldsymbol\\omega}=\\frac{1}{2\\sin\\theta}(R_{32}-R_{23},\\ R_{13}-R_{31},\\ R_{21}-R_{12})\\]例：绕 x 转 \\(60^\\circ\\) 时 \\(R_{32}-R_{23}=1.732\\)，除以 \\(2\\sin60^\\circ=1.732\\) 得轴 \\((1,0,0)\\)。画面灰色是当前，蓝色是目标。拖横滚、偏航和俯仰。',
        bodyS: '问两个人面朝方向差多少，不看他们各自报的"几点钟方向"怎么相减，看其中一个最少转多少就能对上另一个。',
        one: '姿态差用 \\(\\mathbf R_d\\mathbf R^\\top\\) 的转角衡量。', next: '朝向会写了。下一步：换坐标时速度和力怎么变？',
        ex: { q: '当前 \\(\\mathbf R_z(10^\\circ)\\)，目标 \\(\\mathbf R_z(40^\\circ)\\)。\\(\\theta_e\\)？', s: ['\\(\\mathbf R_e=\\mathbf R_z(30^\\circ)\\)，\\(\\operatorname{tr}=2\\cos30^\\circ+1\\)'], a: '\\(30^\\circ\\)' },
        scene: '3d', cam: { target: [0, 0, .1], r: 4.6, th: -.8, ph: .45 },
        knobs: [{ k: 'pi', label: '俯仰（两者）', min: 0, max: 90, step: 5, val: 90 }, { k: 'ro', label: '目标横滚（°）', min: -90, max: 90, step: 10, val: 90 }, { k: 'ya', label: '目标偏航（°）', min: -90, max: 90, step: 10, val: 90 }],
        build(w, s) { w.ground({ size: 4, step: 1, z: -1.2 }); s.a = gadget(w, 'gray'); s.b = gadget(w, 'blue'); s.fa = w.frame(I(4), 1.2, {}); },
        tick(w, s) { const A = zyx(0, s.pi, 0), B = s.locked ? zyx(0, s.pi, 0) : zyx(s.ro, s.pi, s.ya); s.a.set(R2T(A)); s.b.set(R2T(B)); s.b.show(!s.locked); s.fa.set(R2T(A)); },
        info: s => { if (s.locked) return ''; const th = angleBetween(zyx(0, s.pi, 0), zyx(s.ro, s.pi, s.ya)); return `欧拉角差：横滚 ${neg(s.ro)}°、偏航 ${neg(s.ya)}°<br>真正需要转：<b>${fmt(th, 1)}°</b>`; }
      }
    ],
    quiz: [
      { q: '矩阵 \\(\\mathbf R_y(90^\\circ)\\mathbf R_x(90^\\circ)\\) 和 \\(\\mathbf R_x(90^\\circ)\\mathbf R_y(90^\\circ)\\) 之间是什么关系？', o: ['两者相等，因为两个角度一样', '两者互为转置，因此代表同一姿态', '两者只差一个整体的正负号', '两者代表的是两个不同的姿态'], a: 3, e: '矩阵乘法一般不能交换。把 (0,0,1) 各自送过去会得到 (0,−1,0) 和 (1,0,0)，方向不同。' },
      { q: 'ZYX 欧拉角在俯仰 90° 时发生了什么？', o: ['俯仰这个角本身变得没有意义', '横滚和偏航只以差值进入矩阵', '旋转矩阵的行列式变成了零', '三个角度都必须同时等于零'], a: 1, e: '此时 R = Rz(ψ − φ) Ry(90°)，两个角分不开。矩阵仍是正常的旋转矩阵，行列式仍为 1。' },
      { q: '哪个矩阵是 \\([\\boldsymbol\\omega]\\) 这类反对称矩阵？', o: ['\\(\\begin{bmatrix}0&2&0\\\\2&0&0\\\\0&0&0\\end{bmatrix}\\)', '\\(\\begin{bmatrix}0&-2&0\\\\2&0&0\\\\0&0&0\\end{bmatrix}\\)', '\\(\\begin{bmatrix}1&0&0\\\\0&1&0\\\\0&0&1\\end{bmatrix}\\)', '\\(\\begin{bmatrix}0&-1&0\\\\-1&0&0\\\\0&0&0\\end{bmatrix}\\)'], a: 1, e: '反对称要求 Aᵀ = −A：对角线全零，对称位置互为相反数。同号的两格不行，单位阵也不行。' },
      { q: '绕固定轴匀速转的刚体上，哪个点的速度大小最大？', o: ['离转轴垂直距离最远的点', '离坐标原点直线距离最远的点', '沿着转轴方向位置最高的点', '所有点的速度大小都相同'], a: 0, e: '速度大小是 |ω| 乘以点到轴的垂直距离。沿轴方向的位移不改变速度，只看到原点的距离也不对。' },
      { q: 'Rodrigues 公式要求轴向量满足什么条件？', o: ['三个分量都要大于零', '与被转的向量垂直', '长度等于 1', '必须与某根坐标轴重合'], a: 2, e: '公式按单位轴写；长度不是 1 时应先归一化，把长度并进角度里。' },
      { q: '两个姿态的旋转矩阵为 \\(\\mathbf R\\) 和 \\(\\mathbf R_d\\)。\\(\\mathbf R_d\\mathbf R^\\top\\) 的转角说明什么？', o: ['从当前转到目标需要的最小角度', '两者绕同一根轴的欧拉角之和', '两个姿态各自离单位阵有多远', '两个坐标原点之间的直线距离'], a: 0, e: '\\(\\mathbf R_d\\mathbf R^\\top\\) 是"再转多少就到目标"的那次转动，它的转角是最少需要转的角度。它与位置无关。' }
    ],
    drills: [
      { q: '轴 \\(\\hat{\\boldsymbol\\omega}=(0,0.6,0.8)\\)，转 90°，求 \\(\\mathbf p=(1,0,0)\\) 转到哪里。', en: 'Using Rodrigues’ formula, rotate p = (1, 0, 0) by 90° about the unit axis (0, 0.6, 0.8).', s: ['\\(\\sin\\theta=1,\\ 1-\\cos\\theta=1\\)', '\\(\\hat{\\boldsymbol\\omega}\\times\\mathbf p=(0,0.8,-0.6)\\)', '\\(\\hat{\\boldsymbol\\omega}\\times(\\hat{\\boldsymbol\\omega}\\times\\mathbf p)=(-1,0,0)\\)', '\\((1,0,0)+(0,0.8,-0.6)+(-1,0,0)\\)'], a: '\\((0,0.8,-0.6)\\)' },
      { q: '手腕的角速度 \\(\\boldsymbol\\omega=(1,0,2)\\) rad/s，原点处速度 \\(\\mathbf v=(0,0.5,0)\\) m/s。工具尖端在 \\(\\mathbf p=(0.2,0,0.1)\\) m，求尖端速度。', en: 'A rigid body has angular velocity (1, 0, 2) rad/s and the velocity of the point at the origin is (0, 0.5, 0) m/s. Find the velocity of the tool tip at p = (0.2, 0, 0.1) m.', s: ['\\(\\boldsymbol\\omega\\times\\mathbf p=(0\\times0.1-2\\times0,\\ 2\\times0.2-1\\times0.1,\\ 1\\times0-0\\times0.2)\\)', '\\(=(0,0.3,0)\\)', '\\(\\dot{\\mathbf p}=\\mathbf v+\\boldsymbol\\omega\\times\\mathbf p\\)'], a: '\\((0,0.8,0)\\) m/s' },
      { q: '平面里托盘转了 180°，平移 \\(\\mathbf d=(4,2)\\)（\\(\\mathbf p\'=\\mathbf R\\mathbf p+\\mathbf d\\)）。转动中心在哪？', en: 'A planar rigid motion p′ = R p + d has rotation angle 180° and translation d = (4, 2). Find the centre of rotation.', s: ['\\(\\mathbf R=-\\mathbf I\\)，所以 \\(\\mathbf I-\\mathbf R=2\\mathbf I\\)', '\\(2\\mathbf c=(4,2)\\)'], a: '\\(\\mathbf c=(2,1)\\)' },
      { q: '当前姿态 \\(\\mathbf R=\\mathbf I\\)，目标 \\(\\mathbf R_d=\\begin{bmatrix}0&-1&0\\\\1&0&0\\\\0&0&1\\end{bmatrix}\\)。求误差角和轴。', en: 'The current orientation is R = I and the desired one is R_d = [[0,−1,0],[1,0,0],[0,0,1]]. Find the angle and axis of the orientation error.', s: ['\\(\\mathbf R_e=\\mathbf R_d\\mathbf R^\\top=\\mathbf R_d\\)', '\\(\\operatorname{tr}=0+0+1=1\\)，\\(\\theta=\\arccos\\frac{1-1}{2}=\\arccos0\\)', '把 \\(\\mathbf R_d\\) 看成绕 z 的转动：\\(\\cos=0,\\ \\sin=1\\)'], a: '\\(\\theta_e=90^\\circ\\)，轴 \\((0,0,1)\\)' }
    ],
    summary: [
      { t: '姿态的坑', d: '顺序不能换；欧拉角在俯仰 ±90° 处少一个方向', f: '\\mathbf R_y\\mathbf R_x\\neq\\mathbf R_x\\mathbf R_y' },
      { t: '角速度', d: '点的速度是叉乘，也是反对称矩阵乘', f: '\\mathbf v=\\boldsymbol\\omega\\times\\mathbf p=[\\boldsymbol\\omega]\\mathbf p' },
      { t: 'Rodrigues', d: '轴单位长，直接得旋转矩阵', f: '\\mathbf I+\\sin\\theta\\,\\mathbf K+(1-\\cos\\theta)\\mathbf K^2' },
      { t: '刚体运动', d: '平面里绕一点转，空间里是螺旋', f: '(\\mathbf I-\\mathbf R)\\mathbf c=\\mathbf d' },
      { t: '速度螺旋', d: '6 个数定下所有点的速度', f: '\\dot{\\mathbf p}=\\mathbf v+\\boldsymbol\\omega\\times\\mathbf p' },
      { t: '姿态差', d: '看相对转动的转角', f: '\\theta_e=\\arccos\\tfrac{\\operatorname{tr}(\\mathbf R_d\\mathbf R^\\top)-1}{2}' }
    ],
    read: [
      { b: 'mls', s: '第 2 章（Rigid Body Motion）', t: '指数坐标、螺旋和速度螺旋的系统讲法，按索引查 exponential coordinates' },
      { b: 'frankel', s: '按索引查 Lie group', t: '想从微分几何角度看旋转群时再翻，选读' }
    ]
  });
})();
