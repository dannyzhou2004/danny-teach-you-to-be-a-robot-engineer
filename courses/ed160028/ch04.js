/* ED160028 第 4 章：相对运动学与递推 */
(function () {
  const { rt, mul, I, fmt, seg, rad, deg, range, add, sub, scale, cross, dot, norm, unit, dh, chain, clamp, rot2, axisAngle } = LA, PI = Math.PI, B = window.LIB_ed160028;
  const D = v => v + '°', V = a => '(' + a.map(x => fmt(x)).join(', ') + ')', rv = (a, u) => mul(rot2(a), u), pp = u => [-u[1], u[0]];
  const A3 = q => [dh(q[0], .6, 0, PI / 2), dh(q[1], 0, .8, 0), dh(q[2], 0, .6, 0)], zc = T => [T[0][2], T[1][2], T[2][2]];
  /* 向前递推（底座坐标）：每节的 ω, ω̇, v, a */
  const rec = (q, dq, ddq) => { const T = chain(A3(q)); let w = [0, 0, 0], dw = [0, 0, 0], v = [0, 0, 0], a = [0, 0, 0]; const L = [{ w, dw, v, a, p: [0, 0, 0] }]; for (let i = 0; i < 3; i++) { const z = zc(T[i]), wz = scale(z, dq[i]), r = sub(LA.t(T[i + 1]), LA.t(T[i])); dw = add(add(dw, scale(z, ddq[i])), cross(w, wz)); w = add(w, wz); v = add(v, cross(w, r)); a = add(add(a, cross(dw, r)), cross(w, cross(w, r))); L.push({ w, dw, v, a, p: LA.t(T[i + 1]), z, wz }); } L.T = T; return L; };

  RCI.chapter(4, {
    title: '相对运动学与递推', en: 'Relative Kinematics and Recursion',
    intro: { need: '第 2 章的旋转矩阵、第 3 章的 DH 坐标系。叉乘在第 2 步现场复习。', goals: ['把一个点的绝对速度拆成牵连速度和相对速度', '写出加速度的五项，并说清每一项从哪来', '分清"在哪个坐标系里求导"和"用哪个坐标系写数"', '从底座到末端逐节递推角速度、速度、角加速度、加速度', '手算平面双连杆和伸缩臂的末端加速度'] },
    steps: [
      {
        sec: 'A 动的坐标系', title: '同一个人，两个观察者',
        g: { q: '转盘匀速转动，一个人沿盘上画好的半径直线匀速往外走。地面上方的摄像头拍到的脚印是什么形状？', o: ['一条从中心向外伸出的直线', '一个以转轴为圆心的圆', '一圈圈向外展开的螺旋'], a: 2, why: '他一边往外走，一边被转盘带着转。两种运动叠在一起就是螺旋。只有站在转盘上看，才是直线。' },
        why: ['机器人的每节连杆都装在会动的上一节上，末端的运动是一层套一层的。', '站在会动的连杆上看，运动很简单；问题是怎样换算回地面。', '日常：在行进的火车里走路，车里人看你慢悠悠，站台上的人看你飞过去｜工业现场：机械臂装在移动小车上，末端速度要把两者合起来'],
        q: '站在会动的地方看到的运动，和地面上看到的差在哪？',
        body: R`两个坐标系：<ul><li><b>惯性系</b> \(\{0\}\)（Inertialsystem）：固定在地面</li><li><b>运动坐标系</b> \(\{K\}\)（bewegtes Bezugssystem）：固定在转盘上，跟着转</li></ul>在 \(\{0\}\) 里看到的叫<b>绝对运动</b>，在 \(\{K\}\) 里看到的叫<b>相对运动</b>。把两者互相换算的学问就是<b>相对运动学</b>（Relativkinematik）。牛顿定律只在惯性系里成立，所以动力学要用的是<b>绝对</b>加速度。`,
        bodyS: '商场里的旋转木马上，工作人员沿着地板的一条缝从中间走到边上。<br>坐在木马上的你说："他走了一条<b>直线</b>。"站在外面的妈妈说："他绕了一个<b>大弯</b>。"两个人都没说错，只是<b>脚下的地</b>不一样。切换两个视角，看同一串脚印变成两种样子。',
        one: '绝对运动 = 在地面看；相对运动 = 在会动的坐标系里看。', next: '转盘"带着走"的那部分速度有多大、朝哪边？',
        scene: '2d', view: { x: [-3, 3], y: [-2.4, 2.4] },
        knobs: [{ type: 'chips', k: 'm', label: '站在哪里看', opts: [['g', '地面 {0}'], ['d', '转盘 {K}']], val: 'g' }, { k: 'om', label: R`转盘角速度 \(\omega\)`, min: 0, max: 2, step: .1, val: 1, unit: ' rad/s' }],
        draw(g, s, t) {
          const u = Math.min(t % 6.5, 5), f = s.om * u, r = .15 + .35 * u, w = s.m === 'd' ? 0 : f, W = s.m === 'd' ? -f : 0;
          [[2.75, .5, '树'], [-2.6, 1.6, '房子'], [-1.2, -2.3, '人'], [2.2, -1.9, '灯']].forEach(([x, y, n], i) => { const p = rv(W, [x, y]); if (Math.abs(p[1]) > 2.35) return; g.dot(p[0], p[1], { r: 11, c: ['green', 'gold', 'purple', 'gray'][i], a: .75 }); g.text(p[0], p[1], n, { fs: 12, bg: false, c: 'white', bold: 1 }); });
          g.circle(0, 0, 2, { fill: 'sky', fa: .22, c: 'blue', w: 2.5 }); range(8, i => { const p = rv(w + i * PI / 4, [2, 0]); g.line(0, 0, ...p, { c: i ? 'line' : 'blue', w: i ? 1.2 : 2.5, dash: !i }); }); if (!s.locked) g.text(0, 2.22, '蓝虚线：画在盘上的线', { c: 'blue', fs: 12, bold: 1 });
          if (!s.locked) { const P = range(41, i => { const v = u * i / 40; return rv(s.m === 'd' ? 0 : s.om * v, [.15 + .35 * v, 0]); }); g.path(P, { c: 'red', w: 3 }); P.forEach((p, i) => { if (i % 4 === 0) g.dot(p[0], p[1], { r: 3.5, c: 'red' }); }); }
          const p = rv(w, [r, 0]); g.dot(p[0], p[1], { r: 9, c: 'orange', ring: 'white', label: '行人' }); g.dot(0, 0, { r: 5, c: 'ink' }); g.text(0, -2.2, s.m === 'g' ? '地面视角：盘在转' : '转盘视角：周围的世界在倒着转', { tag: true, bold: 1, fs: 14 });
        },
        info: s => s.m === 'g' ? '红色是<b>绝对</b>轨迹：螺旋' : '红色是<b>相对</b>轨迹：直线，长度就是他自己走过的路'
      },
      {
        sec: 'A 动的坐标系', title: '转动带来的速度：叉乘',
        why: ['上一步里转盘会带着人走。先弄清：只有转动时，一个点有多快。', '每个转动关节都在制造这种速度，后面每个公式都用得到它。', '日常：荡秋千时脚比手快，因为离转轴更远｜工业现场：手臂伸得越长，同样的关节转速下末端越快、越危险'],
        q: '刚体绕一根轴转，上面某点的速度怎么算？',
        body: R`<b>角速度</b> \(\boldsymbol\omega\)（Winkelgeschwindigkeit）是一支箭头：方向是转轴（右手四指顺着转，拇指指向它），长度是每秒转多少弧度。从轴上任一点到 P 的向量记作 \(\mathbf r\)，则\[\mathbf v=\boldsymbol\omega\times\mathbf r=\begin{bmatrix}\omega_yr_z-\omega_zr_y\\\omega_zr_x-\omega_xr_z\\\omega_xr_y-\omega_yr_x\end{bmatrix}\]结果同时垂直于转轴和 \(\mathbf r\)，大小是 \(\omega\) 乘<b>到轴的距离</b>。`,
        bodyS: '唱片在转，上面趴着一只蚂蚁。蚂蚁有多快只看两件事：唱片转多快，它<b>离中心轴多远</b>。<br>画面里绿箭头就是蚂蚁的速度，永远贴着圆圈的切线方向。把 P 点往轴上靠，绿箭头就缩短；正好在轴上，它一动不动。',
        one: R`\(\mathbf v=\boldsymbol\omega\times\mathbf r\)：方向沿切线，大小 = 角速度 × 到轴的距离。`, next: '如果这支箭头自己还在变长，速度又是多少？',
        ex: { q: R`\(\boldsymbol\omega=(0,0,2)\) rad/s，\(\mathbf r=(0.3,0.4,0.5)\) m。求速度。`, s: [R`第 1 个分量：\(0\times0.5-2\times0.4=-0.8\)`, R`第 2 个：\(2\times0.3-0\times0.5=0.6\)，第 3 个：\(0\times0.4-0\times0.3=0\)`, R`核对大小：到 z 轴的距离 \(\sqrt{0.3^2+0.4^2}=0.5\)，\(2\times0.5=1.0\)；\(\sqrt{0.8^2+0.6^2}=1.0\)`], a: '(−0.8, 0.6, 0) m/s。高度 0.5 不影响结果' },
        mis: R`把顺序写成 \(\mathbf r\times\boldsymbol\omega\)——叉乘换顺序会变号，速度方向正好反过来。`,
        scene: '3d', cam: { target: [0, 0, .45], r: 4.4, th: -1.0, ph: .42 },
        knobs: [{ k: 'om', label: R`\(\omega\)`, min: 0, max: 2, step: .1, val: 1.2, unit: ' rad/s' }, { k: 'be', label: R`\(\mathbf r\) 与轴的夹角`, min: 0, max: 90, step: 1, val: 60, fmt: D }, { k: 'al', label: '轴的倾斜', min: 0, max: 60, step: 1, val: 15, fmt: D }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -.5 }); s.ax = w.cyl([0, 0, -.5], [0, 0, 1.6], .014, { c: 'gold' }); s.w = w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .03 }); s.dk = w.group(); w.cyl([0, 0, -.02], [0, 0, .02], 1.35, { c: 'sky', op: .25, in: s.dk }); s.ci = w.line([[0, 0, 0], [0, 0, 1]], { c: 'blue', r: .01 }); s.r = w.arrow([0, 0, 0], [1, 0, 0], { c: 'blue', r: .024 }); s.ds = w.line([[0, 0, 0], [1, 0, 0]], { c: 'gray', r: .012 }); s.v = w.arrow([0, 0, 0], [1, 0, 0], { c: 'green', r: .03 }); s.p = w.sphere([0, 0, 0], .06, { c: 'red' }); s.l = [w.label('w', R`\(\boldsymbol\omega\)`, [0, 0, 0], 'dark'), w.label('r', R`\(\mathbf r\)`, [0, 0, 0], 'blue'), w.label('v', 'v = ω × r', [0, 0, 0], 'green'), w.label('d', '到轴的距离', [0, 0, 0], 'dim')]; s.ph = 0; },
        tick(w, s, t, dt) { s.ph += s.om * dt; const a = rad(s.al), k = [Math.sin(a), 0, Math.cos(a)], e = [Math.cos(a), 0, -Math.sin(a)], b = rad(s.be), r0 = add(scale(k, 1.25 * Math.cos(b)), scale(e, 1.25 * Math.sin(b))), r = mul(axisAngle(k, s.ph), r0), om = scale(k, s.om), v = cross(om, r), c = scale(k, 1.25 * Math.cos(b)); s.o = [om, r, v]; s.ax.set(scale(k, -.7), scale(k, 1.75)); s.w.set([0, 0, 0], scale(k, .75 * s.om)); s.dk.set(rt(axisAngle([0, 1, 0], a), c)); s.ci.set(range(49, i => mul(axisAngle(k, i * PI / 24), r0))); s.r.set([0, 0, 0], r); s.ds.set([c, r]); s.v.set(r, add(r, scale(v, .5))); s.p.at(r); s.l[0].at(add(scale(k, .75 * s.om + .08), [.12, 0, 0])).show(s.om > .1); s.l[1].at(scale(r, .5)); s.l[2].at(add(r, scale(v, .52))).show(norm(v) > .15); s.l[3].at(add(LA.lerp(c, r, .5), [0, 0, .02])).show(s.be > 25); },
        info: s => s.o ? `\\(\\boldsymbol\\omega\\)=${V(s.o[0])}，\\(\\mathbf r\\)=${V(s.o[1])}<br>\\(\\mathbf v\\)=<b>${V(s.o[2])}</b>，大小 ${fmt(norm(s.o[2]))} = ${fmt(s.om, 1)} × ${fmt(1.25 * Math.sin(rad(s.be)))}` : ''
      },
      {
        sec: 'A 动的坐标系', title: '求导规则：箭头自己变 + 被带着转',
        why: ['上一步的箭头长度不变。机器人里常有"边转边伸长"的箭头，比如伸缩臂。', '这一条规则是整章的发动机：速度、加速度都是把它反复用出来的。', '日常：钟表的分针会转；如果分针还在变长，针尖就走螺旋｜工业现场：伸缩臂起重机一边回转一边伸臂'],
        q: '一支既在转、又在变长的箭头，变化率是多少？',
        body: R`对任何向量 \(\mathbf r\)：\[\dot{\mathbf r}=\mathring{\mathbf r}+\boldsymbol\omega\times\mathbf r\]<ul><li>\(\dot{\mathbf r}\)：在惯性系里看到的变化率（<b>绝对导数</b>，absolute Ableitung）</li><li>\(\mathring{\mathbf r}\)：在运动坐标系 K 里看到的变化率（<b>相对导数</b>，relative Ableitung）</li><li>\(\boldsymbol\omega\)：K 相对惯性系的角速度</li></ul>箭头固定在盘上时 \(\mathring{\mathbf r}=\mathbf 0\)，退回上一步的 \(\boldsymbol\omega\times\mathbf r\)。画面用"过一小会儿的差 ÷ 时间"真算了一遍：\(\Delta t\) 越小，橙色越贴近绿色。`,
        bodyS: '雨伞上贴了一根橡皮筋。你一边<b>转</b>伞，一边<b>拉长</b>它。橡皮筋头的移动，一半是被伞带着转出去的，一半是自己伸出去的。<br>把 Δt 往小里拖：橙色是"真的量出来的"速度，绿色是公式算的，两支箭头会慢慢合到一起。',
        one: '绝对变化率 = 自己的变化率 + ω × 自己。', next: '再加上坐标系的原点也在动，完整的速度公式是什么？',
        hard: R`在 K 里写坐标：\({}^0\mathbf r=\mathbf R\,{}^K\mathbf r\)。求导用乘积法则：\[{}^0\dot{\mathbf r}=\mathbf R\,{}^K\dot{\mathbf r}+\dot{\mathbf R}\,{}^K\mathbf r\]第一项就是 \(\mathring{\mathbf r}\)。第二项：由 \(\mathbf R\mathbf R^{\top}=\mathbf I\) 求导得 \(\dot{\mathbf R}\mathbf R^{\top}=-(\dot{\mathbf R}\mathbf R^{\top})^{\top}\)，所以 \(\dot{\mathbf R}\mathbf R^{\top}\) 反对称，只有 3 个独立的数，正是角速度：\[\dot{\mathbf R}\mathbf R^{\top}=\tilde{\boldsymbol\omega}=\begin{bmatrix}0&-\omega_z&\omega_y\\\omega_z&0&-\omega_x\\-\omega_y&\omega_x&0\end{bmatrix}\]\(\tilde{\boldsymbol\omega}\mathbf b=\boldsymbol\omega\times\mathbf b\)。于是 \(\dot{\mathbf R}\,{}^K\mathbf r=\tilde{\boldsymbol\omega}\mathbf R\,{}^K\mathbf r=\boldsymbol\omega\times\mathbf r\)。`,
        scene: '2d', view: { x: [-1.1, 3], y: [-.6, 2.7] },
        knobs: [{ type: 'chips', k: 'm', label: '箭头', opts: [['f', '固定在盘上'], ['e', '还在变长']], val: 'e' }, { k: 'dl', label: R`\(\Delta t\)`, min: .02, max: 1, step: .02, val: .6, fmt: v => fmt(v) + ' s' }],
        draw(g, s, t) {
          const om = 1, r0 = 1.6, vr = s.m === 'e' ? .7 : 0, a0 = rad(28), h = s.dl, u0 = [Math.cos(a0), Math.sin(a0)], r = scale(u0, r0), r1 = rv(om * h, scale(u0, r0 + vr * h)), dq = scale(sub(r1, r), 1 / h), wr = scale(pp(u0), om * r0), re = scale(u0, vr), ex = add(wr, re), k = .72, E = (d, o) => g.arrow(...r, ...add(r, scale(d, k)), o);
          g.circle(0, 0, 1.6, { c: 'blue', w: 1.2, dash: true, a: .5 }); g.arc(0, 0, .5, a0, a0 + om * h, { c: 'purple', wedge: true, head: true, label: 'ωΔt', lo: 22 }); g.arrow(0, 0, ...r1, { c: 'blue', w: 3, a: .35 }); g.text(r1[0] * .6, r1[1] * .6, 'r(t+Δt)', { c: 'blue', a: .8, fs: 13, dx: -36 }); g.arrow(0, 0, ...r, { c: 'blue', w: 5 }); g.text(r[0] * .55, r[1] * .55, 'r(t)', { c: 'blue', bold: 1, dy: 18, dx: 6 });
          g.line(...r, ...r1, { c: 'gray', dash: true }); E(wr, { c: 'teal', w: 3 }); g.text(r[0] + wr[0] * k * .6, r[1] + wr[1] * k * .6, 'ω×r', { c: 'teal', bold: 1, dx: 24, dy: 2 }); if (vr) { const p = add(r, scale(wr, k)); g.arrow(...p, ...add(p, scale(re, k)), { c: 'purple', w: 3 }); g.text(p[0] + re[0] * k, p[1] + re[1] * k, '自己伸长', { c: 'purple', bold: 1, fs: 13, dx: 34, dy: 14 }); }
          E(ex, { c: 'green', w: 6, a: .75 }); E(dq, { c: 'orange', w: 3.5 }); g.dot(0, 0, { r: 5 }); s.e = norm(sub(dq, ex)); g.text(1, 2.6, '橙：Δr / Δt（真的量）', { c: 'orange', bold: 1 }); g.text(1, 2.4, '绿：公式', { c: 'green', bold: 1 });
        },
        info: s => `橙、绿两支箭头相差 <b>${fmt(s.e || 0, 3)}</b> m/s。把 \\(\\Delta t\\) 拖到最小试试`
      },
      {
        sec: 'B 速度', title: '速度三部分：原点、转动、自己滑',
        why: ['上一步只看箭头。真正的点 P 还要加上坐标系原点自己的运动。', '机器人里：上一节带着走 + 这一节转 + 这一节滑，全在里面。', '日常：在开动的大巴里转身又往前走｜工业现场：移动底盘 + 回转臂 + 伸缩轴的复合机器人'],
        q: '坐标系又走又转，点还在里面滑，绝对速度是多少？',
        body: R`从地面到 P 的向量 = 到 K 原点的向量 + K 里的 \(\mathbf r\)。求导（第二段用上一步的规则）：\[\mathbf v_P=\underbrace{\mathbf v_O+\boldsymbol\omega\times\mathbf r}_{\text{牵连速度}}+\underbrace{\mathbf v_{rel}}_{\text{相对速度}}\]<ul><li><b>牵连速度</b>（Führungsgeschwindigkeit）：假装 P 焊在 K 上，被带着走的速度</li><li><b>相对速度</b>（Relativgeschwindigkeit）\(\mathbf v_{rel}=\mathring{\mathbf r}\)：站在 K 上看到的速度</li></ul>`,
        bodyS: '货车往前开，车上的吊臂在转，吊臂上的小车在滑。小车到底多快？<br>先把小车<b>焊死</b>在吊臂上，问：它被带得多快？再松开，加上它<b>自己滑</b>的速度。画面里三支箭头头尾相接：灰色是货车，青色是吊臂转动，紫色是自己滑，红色是总和。',
        one: '绝对速度 = 焊住时被带着的速度 + 自己滑的速度。', next: '速度是三项相加。加速度也是三项吗？',
        ex: { q: '货车以 1 m/s 向右开。吊臂此刻竖直向上，以 0.5 rad/s 逆时针转。小车离吊臂根部 2 m，正以 0.4 m/s 向外滑。求绝对速度。', s: [R`\(\mathbf v_O=(1,0)\)`, R`\(\boldsymbol\omega\times\mathbf r\)：大小 \(0.5\times2=1\)，逆时针转时顶上的点朝左：\((-1,0)\)`, R`\(\mathbf v_{rel}=(0,0.4)\)`], a: '(0, 0.4) m/s：左右正好抵消，地面上看它笔直上升' },
        scene: '2d', view: { x: [-2.6, 3.4], y: [-.7, 3.4] },
        knobs: [{ k: 'v0', label: R`货车 \(v_O\)`, min: -.8, max: .8, step: .05, val: .5, unit: ' m/s' }, { k: 'om', label: R`吊臂 \(\omega\)`, min: -.8, max: .8, step: .05, val: .4, unit: ' rad/s' }, { k: 'vr', label: R`小车 \(v_{rel}\)`, min: -.3, max: .3, step: .05, val: .25, unit: ' m/s' }],
        draw(g, s, t) {
          const u = Math.min(t % 4.5, 3.5) - 1.75, x = .1 + s.v0 * u, a = rad(62) + s.om * u, r = 1.75 + s.vr * u, O = [x, .75], U = [Math.cos(a), Math.sin(a)], P = add(O, scale(U, r)), k = 1.15;
          g.line(-2.6, 0, 3.4, 0, { c: 'gray', w: 3 }); g.rect(x - .75, .24, 1.35, .4, { fill: 'gray', fa: .55, c: 'gray' }); g.rect(x + .3, .5, .4, .42, { fill: 'gray', fa: .75, c: 'gray' }); [-.45, .4].forEach(d => { g.circle(x + d, .2, .19, { fill: 'ink', fa: .8, c: 'ink' }); const q = -(x) / .19; g.line(x + d, .2, x + d + .15 * Math.cos(q), .2 + .15 * Math.sin(q), { c: 'white', w: 2 }); });
          g.line(...O, ...add(O, scale(U, 2.4)), { c: 'blue', w: 12, a: .75 }); g.dot(...O, { r: 9, c: 'orange', ring: 'white' }); g.path([P, P], {}); g.dot(...P, { r: 11, c: 'purple', ring: 'white' });
          const v = [[s.v0, 0], scale(pp(U), s.om * r), scale(U, s.vr)]; let q = P; v.forEach((d, i) => { const n = add(q, scale(d, k)); g.arrow(...q, ...n, { c: ['gray', 'teal', 'purple'][i], w: 4 }); q = n; }); g.arrow(...P, ...q, { c: 'red', w: 3 }); s.v = v; s.S = add(add(v[0], v[1]), v[2]);
          if (norm(s.S) > .12) g.text(...q, '绝对速度', { c: 'red', bold: 1, dx: 6, dy: -14, align: 'left' }); g.text(x - .1, .44, '货车', { c: 'white', bold: 1, fs: 13, bg: false }); g.text(-2.5, 3.25, '灰：货车带着走\n青：吊臂转动 ω×r\n紫：自己滑', { align: 'left', fs: 13, tag: true, dy: 18 });
        },
        info: s => s.v ? `\\(\\mathbf v_P\\)=${V(s.v[0])}+${V(s.v[1])}+${V(s.v[2])}<br>=<b>${V(s.S)}</b> m/s` : ''
      },
      {
        sec: 'C 加速度', title: '往外走时的切向加速度',
        g: { q: '转盘匀速转（ω 不变），人沿半径匀速往外走（v 不变）。他在切线方向的绝对加速度是多少？', o: [R`\(0\)`, R`\(\omega v\)`, R`\(2\omega v\)`], a: 2, why: R`有两个来源，每个都是 \(\omega v\)：一是相对速度这支箭头被带着转了方向；二是他跑到了更外圈，那里的转盘速度更快。` },
        why: ['两个匀速运动叠在一起，速度到底怎么变，要一项项数清楚。', '伸缩臂、旋转中的每一节连杆都会遇到它，漏掉它力矩就算错。', '日常：在转动着的旋转木马上从中心往外走｜工业现场：机械臂底座快速回转的同时伸出小臂'],
        q: '两个都是匀速的运动，叠起来的加速度是多少？',
        body: R`看一小段时间 \(\Delta t\) 里切线方向的速度增加了多少：<ol><li><b>相对速度转了方向</b>：\(v\) 这支箭头跟着盘转了 \(\omega\Delta t\)，多出切向分量 \(v\,\omega\Delta t\)</li><li><b>到了更快的外圈</b>：半径多了 \(v\Delta t\)，盘速多了 \(\omega\,v\Delta t\)</li></ol>两份一样大，除以 \(\Delta t\)：\[a_C=2\,\omega\,v\]这就是<b>科氏加速度</b>（Coriolisbeschleunigung）。右边的两根柱子是按几何直接量出来的，\(\Delta t\) 越小越接近虚线。`,
        bodyS: '在传送带拼成的大圆盘上往外走：每往外一步，脚下的地面就<b>跑得更快</b>一点，你得被推一把才跟得上；同时你面朝的方向也在<b>跟着转</b>，又要再被推一把。<br>时间取得极短时两把推力一样大，合起来就是"2 倍"。右边两根柱子是按画面量出来的这两把推力：把 Δt 拖到最小，它们才接近一样高。',
        one: '一份来自转方向，一份来自跑到更快的外圈，合起来 2ωv。', next: '把所有来源放在一起，加速度一共有几项？',
        mis: R`把科氏加速度当成只有 \(\omega v\)——很多人只想到"方向变了"，忘了"外圈更快"。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'dl', label: R`\(\Delta t\)`, min: .05, max: .8, step: .05, val: .6, fmt: v => fmt(v) + ' s' }, { k: 'om', label: R`\(\omega\)`, min: .2, max: 1.2, step: .1, val: 1, unit: ' rad/s' }, { k: 'v', label: R`\(v\)`, min: .1, max: 1, step: .1, val: .8, unit: ' m/s' }],
        draw(g, s, t) {
          const k = s.locked ? 1 : seg(t, .3, 1.8), h = s.dl * Math.max(k, .02), f = s.om * h, r0 = 1.1, r1 = r0 + s.v * h, p = g.panel(0, 0, .6, 1, { x: [-.15, 2.35], y: [-.55, 2.2], free: false, title: '从上往下看转盘' }), u = [Math.cos(f), Math.sin(f)], c = .62;
          [r0, r1].forEach((r, i) => p.arc(0, 0, r, -.25, 1.45, { c: i ? 'teal' : 'gray', w: 1.5, dash: true })); p.line(0, 0, 2.2, 0, { c: 'gray', w: 5, a: .4 }); p.line(0, 0, 2.2 * u[0], 2.2 * u[1], { c: 'blue', w: 5, a: .6 }); p.arc(0, 0, .5, 0, f, { c: 'purple', wedge: true, label: 'ωΔt', lo: 20 }); p.dot(0, 0, { r: 6 });
          const A = [r0, 0], C = scale(u, r1); p.arrow(...A, r0 + s.v * c, 0, { c: 'purple', w: 3.5 }); p.arrow(...A, r0, s.om * r0 * c, { c: 'teal', w: 3.5 }); p.dot(...A, { r: 7, c: 'gray', ring: 'white' }); p.arrow(...C, ...add(C, scale(u, s.v * c)), { c: 'purple', w: 3.5 }); p.arrow(...C, ...add(C, scale(pp(u), s.om * r1 * c)), { c: 'teal', w: 3.5 }); p.dot(...C, { r: 8, c: 'orange', ring: 'white' }); p.text(r0, -.12, '开始', { fs: 13, c: 'mut' }); p.text(1.1, -.42, '紫：自己走的 v　青：盘带着走的 ωr', { fs: 13 });
          const q = g.panel(.62, 0, 1, 1, { x: [0, 3], y: [0, 2.6], title: '每秒多出的切向速度', pad: { b: 46 } }), b1 = s.v * Math.sin(f) / h, b2 = (s.om * r1 * Math.cos(f) - s.om * r0) / h, T = s.om * s.v, L = (y, n, o) => { q.line(.15, y, 2.85, y, Object.assign({ c: 'ink', dash: true, w: 1.5 }, o)); q.text(2.85, y, n, { align: 'right', dy: -10, fs: 13, bold: 1 }); };
          if (s.locked) { q.text(1.5, 1.3, '先猜一猜', { c: 'mut', fs: 16 }); return; } q.rect(.4, 0, .6, Math.max(0, b1), { fill: 'purple', c: null, r: 3 }); q.rect(1.2, 0, .6, Math.max(0, b2), { fill: 'teal', c: null, r: 3 }); q.line(.1, 0, 2.9, 0, { c: 'mut' }); q.text(.7, 0, '转了\n方向', { fs: 12, dy: 20 }); q.text(1.5, 0, '外圈\n更快', { fs: 12, dy: 20 }); q.text(2.4, 0, '合计', { fs: 12, dy: 14, bold: 1 }); q.rect(2.1, 0, .6, Math.max(0, b1), { fill: 'purple', c: null, r: 3 }); q.rect(2.1, Math.max(0, b1), .6, Math.max(0, b2), { fill: 'teal', c: null, r: 3 }); L(T, 'ωv'); L(2 * T, '2ωv'); s.b = [b1, b2];
        },
        info: s => s.b ? `转方向 ${fmt(s.b[0])} + 外圈更快 ${fmt(s.b[1])} = <b>${fmt(s.b[0] + s.b[1])}</b>，公式 \\(2\\omega v\\) = ${fmt(2 * s.om * s.v)} m/s²` : ''
      },
      {
        sec: 'C 加速度', title: '加速度一共五项',
        why: ['上一步只有匀速转、匀速滑。真机里转速和滑速都在变。', '这个公式是考试的常客：给一个机构，把五项一一写出来。', '日常：过山车里又转又加速，人被甩向各个方向｜工业现场：算关节力矩之前，必须先有每节连杆质心的绝对加速度'],
        q: '坐标系任意动、点任意滑，绝对加速度是什么？',
        body: R`对速度公式再用一次求导规则：\[\mathbf a_P=\mathbf a_O+\dot{\boldsymbol\omega}\times\mathbf r+\boldsymbol\omega\times(\boldsymbol\omega\times\mathbf r)+2\boldsymbol\omega\times\mathbf v_{rel}+\mathbf a_{rel}\]<ul><li>前三项是<b>牵连加速度</b>（Führungsbeschleunigung）：原点加速度、<b>欧拉加速度</b>（转速在变）、<b>向心加速度</b>（指向转轴，平面里大小 \(\omega^2r\)）</li><li>\(2\boldsymbol\omega\times\mathbf v_{rel}\)：科氏加速度</li><li>\(\mathbf a_{rel}=\mathring{\mathbf v}_{rel}\)：在 K 里看到的加速度</li></ul>`,
        bodyS: '一个乘客要被"推"五次才跟得上：<br>车在加速推一把；转盘越转越快推一把；转弯要往里拉一把；一边转一边走要侧着推一把；自己加快脚步再推一把。<br>五支彩色箭头头尾相接，标着"合计"的那支就是<b>真正的加速度</b>。把某个旋钮拖到 0，看哪支箭头消失。',
        one: '原点 + 欧拉 + 向心 + 科氏 + 相对，一共五项。', next: '箭头算出来了，写成数字时该用哪个坐标系？',
        hard: R`从 \(\mathbf v_P=\mathbf v_O+\boldsymbol\omega\times\mathbf r+\mathbf v_{rel}\) 出发逐项求绝对导数：<br>① \(\dot{\mathbf v}_O=\mathbf a_O\)<br>② \(\frac{d}{dt}(\boldsymbol\omega\times\mathbf r)=\dot{\boldsymbol\omega}\times\mathbf r+\boldsymbol\omega\times\dot{\mathbf r}\)，其中 \(\dot{\mathbf r}=\mathbf v_{rel}+\boldsymbol\omega\times\mathbf r\)，得到 \(\dot{\boldsymbol\omega}\times\mathbf r+\boldsymbol\omega\times\mathbf v_{rel}+\boldsymbol\omega\times(\boldsymbol\omega\times\mathbf r)\)<br>③ \(\dot{\mathbf v}_{rel}=\mathbf a_{rel}+\boldsymbol\omega\times\mathbf v_{rel}\)<br>两个 \(\boldsymbol\omega\times\mathbf v_{rel}\) 分别来自②和③，合起来就是那个 2。`,
        ex: { q: R`转盘 \(\omega=2\) rad/s，\(\dot\omega=0.5\) rad/s²，圆心不动。滑块离圆心 0.5 m，以 0.3 m/s 匀速向外滑。求绝对加速度（径向向外为正、切向逆时针为正）。`, s: [R`径向：\(-\omega^2r=-4\times0.5=-2.0\)，\(a_{rel}=0\)`, R`切向：\(\dot\omega r=0.5\times0.5=0.25\)；科氏 \(2\omega v=2\times2\times0.3=1.2\)`, R`切向合计 1.45；大小 \(\sqrt{2.0^2+1.45^2}=2.47\)`], a: '径向 −2.0、切向 1.45，大小 2.47 m/s²' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'om', label: R`\(\omega\)`, min: -2, max: 2, step: .1, val: 1.5, unit: ' rad/s' }, { k: 'al', label: R`\(\dot\omega\)`, min: -2, max: 2, step: .1, val: 1, unit: ' rad/s²' }, { k: 'vr', label: R`\(v_{rel}\)`, min: -1, max: 1, step: .1, val: .6, unit: ' m/s' }, { k: 'ar', label: R`\(a_{rel}\)`, min: -2, max: 2, step: .1, val: 1, unit: ' m/s²' }],
        draw(g, s, t) {
          const p = g.panel(0, 0, .63, 1, { x: [-1.9, 2.1], y: [-1.5, 2.9], free: false }), f = rad(40), u = [Math.cos(f), Math.sin(f)], n = pp(u), r = 1.35, aO = [.6, 0], P = scale(u, r), k = .33, A = [aO, scale(n, s.al * r), scale(u, -s.om * s.om * r), scale(n, 2 * s.om * s.vr), scale(u, s.ar)], C = ['gray', 'orange', 'red', 'purple', 'blue'], N = ['原点 a_O', g.narrow ? '欧拉' : '欧拉（转速在变）', '向心 ω²r', '科氏 2ωv', '相对 a_rel'];
          p.circle(0, 0, 1.75, { fill: 'sky', fa: .18, c: 'blue' }); p.line(0, 0, ...scale(u, 1.75), { c: 'blue', w: 8, a: .35 }); p.dot(0, 0, { r: 6 }); p.arrow(0, 0, .55, 0, { c: 'gray', w: 3 }); p.text(.3, 0, 'a_O', { c: 'gray', dy: 16, bold: 1, fs: 13 }); if (Math.abs(s.om) > .05) p.arc(0, 0, .8, 1.9, 1.9 + Math.sign(s.om) * .9, { c: 'purple', head: true, w: 3, label: 'ω' });
          const m = clamp(Math.floor(t / .55), 0, 5); let q = P; A.forEach((a, i) => { const e = add(q, scale(a, k)); if (i < m) p.arrow(...q, ...e, { c: C[i], w: 4.5 }); q = e; }); if (m >= 5) { p.arrow(...P, ...q, { c: 'ink', w: 3 }); p.text(...q, '合计', { bold: 1, dx: 22, dy: -8 }); } p.dot(...P, { r: 9, c: 'orange', ring: 'white' });
          const b = g.panel(.65, 0, 1, 1, { x: [-5, 5], y: [0, 6.4], title: '每一项（径向 / 切向）' }); b.line(0, .9, 0, 6.2, { c: 'mut' }); s.S = [0, 0]; A.forEach((a, i) => { const rd = dot(a, u), tg = dot(a, n), y = 5.6 - i * 1.02, w = i === 0 ? norm(a) : [0, tg, rd, tg, rd][i]; s.S[0] += rd; s.S[1] += tg; b.rect(Math.min(0, w * .62), y - .22, Math.abs(w) * .62 + .01, .42, { fill: C[i], c: null, r: 2, fa: i < m ? 1 : .25 }); b.text(-4.9, y + .38, N[i], { align: 'left', fs: 13, c: C[i], bold: 1 }); b.text(4.9, y + .38, fmt(w), { align: 'right', fs: 13, mono: 1 }); }); b.text(0, .4, '单位 m/s²', { fs: 12, c: 'mut' });
        },
        info: s => s.S ? `合计：径向 <b>${fmt(s.S[0])}</b>，切向 <b>${fmt(s.S[1])}</b> m/s²（含固定的 \\(a_O=0.6\\)，朝右）` : ''
      },
      {
        sec: 'C 加速度', title: '求导看观察者，写数看坐标轴',
        g: { q: R`长 1 m 的杆匀速转，把末端的绝对速度投影到<b>跟着杆转</b>的坐标轴上，得到的两个数会随时间变化吗？`, o: ['会，像正弦波一样变', '不变，一直是 (0, ω)', '不变，一直是 (0, 0)'], a: 1, why: R`绝对速度永远垂直于杆，大小 \(\omega l\)，所以在杆自己的坐标轴上永远是 (0, ω)。它不是 0：那是"相对速度"，是另一个量。` },
        why: ['机器人算法里常见"绝对速度，用连杆坐标系写"，初学者一看就晕。', '在连杆坐标系里写数，惯性张量是常数，式子短很多。', '日常：同一段路，用"东西南北"说和用"前后左右"说，数字不同，路还是那段路｜工业现场：递推动力学程序几乎都在连杆坐标系里存数'],
        q: '"绝对速度"能用"会转的坐标轴"来写吗？',
        body: R`两件事要分开：<ol><li><b>对谁求导</b>（谁在看）：决定这支箭头是哪个物理量</li><li><b>投影到谁的轴上</b>：只决定写出来的数字</li></ol>同一支绝对速度箭头：\[{}^K\mathbf v={}^0_K\mathbf R^{\top}\;{}^0\mathbf v\]匀速转的杆：\({}^0\mathbf v=(-\omega l\sin q,\ \omega l\cos q)\) 一直在变，\({}^K\mathbf v=(0,\ \omega l)\) 不变。但<b>不能</b>直接对 \({}^K\mathbf v\) 的数字求导当成加速度，要补上转动项：\[{}^K\mathbf a={}^K\dot{\mathbf v}+{}^K\boldsymbol\omega\times{}^K\mathbf v\]`,
        bodyS: '开车转弯，速度一直是"正前方 60"。用<b>车头方向</b>来说，数字从来没变；用<b>东南西北</b>来说，数字一直在变。<br>可你明明感到被甩向一边，说明加速度不是零。所以用车头方向记账时，要记得<b>补上转弯的那一笔</b>。',
        one: '箭头只有一支；坐标轴换了，数字换，箭头不换。', next: '工具备齐，开始从底座往末端一节一节推。',
        mis: R`看到 \({}^K\mathbf v\) 里的数字不变，就说加速度为 0——数字不变是因为轴跟着一起转。补上 \(\boldsymbol\omega\times\mathbf v\)，正好得到向心加速度 \((-\omega^2l,\ 0)\)。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'om', label: R`\(\omega\)`, min: .2, max: 2, step: .1, val: 1, unit: ' rad/s' }],
        draw(g, s, t) {
          s.ph = s.om * t; const a = s.ph, u = [Math.cos(a), Math.sin(a)], n = pp(u), p = g.panel(0, 0, .5, 1, { x: [-1.8, 1.8], y: [-2, 2], free: false }), v = scale(n, s.om * .55); p.circle(0, 0, 1, { c: 'gray', dash: true, w: 1.2 }); p.arrow(-1.6, 0, 1.6, 0, { c: 'gray', w: 1.3, label: 'x₀' }); p.arrow(0, -1.7, 0, 1.7, { c: 'gray', w: 1.3, label: 'y₀' }); p.line(0, 0, ...u, { c: 'blue', w: 11, a: .8 }); p.dot(0, 0, { r: 7, c: 'orange', ring: 'white' }); p.frame(u[0], u[1], a, .42, { w: 2.5 }); p.arrow(...u, ...add(u, v), { c: 'purple', w: 4.5 }); p.text(...add(u, v), 'v', { c: 'purple', bold: 1, dx: n[0] * (g.narrow ? 24 : 14), dy: -n[1] * (g.narrow ? 24 : 14) });
          const T = 8, t0 = Math.max(0, t - T), L = (bx, ti, f1, f2) => B.plot(g, bx, { title: ti, x: [t0, t0 + T], y: [-2.2, 2.2], yt: [-2, 0, 2], xl: 't / s', now: t, series: s.locked ? [] : [{ f: f1, c: 'red', to: t }, { f: f2, c: 'green', to: t }] }); L([.52, 0, 1, .49], '投影到地面轴 x₀ y₀', x => -s.om * Math.sin(s.om * x), x => s.om * Math.cos(s.om * x)); L([.52, .51, 1, 1], '投影到杆自己的轴 x y', () => 0, () => s.om);
        },
        info: s => `\\({}^0\\mathbf v\\)=(${fmt(-s.om * Math.sin(s.ph || 0))}, ${fmt(s.om * Math.cos(s.ph || 0))})　\\({}^K\\mathbf v\\)=(0, ${fmt(s.om)})　大小都是 ${fmt(s.om)}`
      },
      {
        sec: 'D 逐节递推', title: '角速度：一节一节加上去',
        why: ['六个关节同时动，直接对末端位置公式求两次导数，式子会长到写不下。', '换个办法：每节只问"上一节带给我什么，我自己又加了什么"。', '日常：接力赛，每一棒只管从上一棒手里接过来｜工业现场：控制器每毫秒都在做这种<b>递推计算</b>（rekursive Berechnung）'],
        q: '好几个关节一起转，某一节连杆的角速度是多少？',
        body: R`关节 \(i\) 的轴是 \(\mathbf z_{i-1}\)（第 3 章的标准 DH）。转动关节给这一节多加一份角速度：\[\boldsymbol\omega_i=\boldsymbol\omega_{i-1}+\mathbf z_{i-1}\,\dot q_i,\qquad\boldsymbol\omega_0=\mathbf 0\]移动关节不转：\(\boldsymbol\omega_i=\boldsymbol\omega_{i-1}\)。<br>角速度是向量，可以直接相加。平面机器人所有轴平行，就成了普通加法：\(\omega_2=\dot q_1+\dot q_2\)。画面里金色是每个关节自己加的，紫色是累加的结果。`,
        bodyS: '自动扶梯上站着一个转圈的人，人手里拿着一个转动的风车。风车的转动 = 人的转动 + 风车自己的转动。<br>每一节只需要知道<b>前一节</b>的结果，再加上自己这个关节的一份。金色箭头是各自的贡献，紫色箭头是加到这一节的总和（方向相反的会抵消，所以不一定越来越长）。',
        one: R`这一节的 ω = 上一节的 ω + 自己关节的一份。`, next: '角速度有了，速度和加速度怎么接着往前推？',
        ex: { q: R`三轴臂 \(q_1=0\)，\(\dot{\mathbf q}=(1,\ 2,\ -0.5)\) rad/s。\(\mathbf z_0=(0,0,1)\)，\(\mathbf z_1=\mathbf z_2=(0,-1,0)\)。求末端那节的角速度。`, s: [R`\(\boldsymbol\omega_1=(0,0,1)\)`, R`\(\boldsymbol\omega_2=(0,0,1)+2\,(0,-1,0)=(0,-2,1)\)`, R`\(\boldsymbol\omega_3=(0,-2,1)-0.5\,(0,-1,0)=(0,-1.5,1)\)`], a: '(0, −1.5, 1) rad/s，大小 1.80' },
        mis: '把几个关节转速直接相加——只有所有关节轴平行时才行。轴方向不同时，要乘上各自的轴向量再加。',
        scene: '3d', cam: { target: [.4, 0, .7], r: 4, th: -1.1, ph: .36 },
        knobs: [{ k: 'w1', label: R`\(\dot q_1\)`, min: -1.5, max: 1.5, step: .1, val: 1, unit: ' rad/s' }, { k: 'w2', label: R`\(\dot q_2\)`, min: -1.5, max: 1.5, step: .1, val: .8, unit: ' rad/s' }, { k: 'w3', label: R`\(\dot q_3\)`, min: -1.5, max: 1.5, step: .1, val: -1.2, unit: ' rad/s' }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.arm = w.arm(range(4, () => I(4)), { r: .07, op: .6 }); s.g = range(3, () => w.arrow([0, 0, 0], [0, 0, 1], { c: 'yellow', r: .024 })); s.p = range(3, () => w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .032 })); s.l = range(3, i => w.label('w' + i, `\\(\\boldsymbol\\omega_${i + 1}\\)`, [0, 0, 0], 'dark')); s.lg = range(3, i => w.label('g' + i, `\\(\\mathbf z_${i}\\dot q_${i + 1}\\)`, [0, 0, 0], 'gold')); },
        tick(w, s, t) { const dq = [s.w1, s.w2, s.w3], u = .28 * Math.sin(t * .8), q = [rad(20) + dq[0] * u, rad(62) + dq[1] * u, rad(-60) + dq[2] * u], L = rec(q, dq, [0, 0, 0]); s.L = L; s.arm.set(L.T); for (let i = 0; i < 3; i++) { const o = LA.t(L.T[i]), m = LA.lerp(o, L[i + 1].p, .55); s.g[i].set(o, add(o, scale(L[i + 1].wz, .4))); s.lg[i].at(add(o, scale(L[i + 1].wz, .44))).show(Math.abs(dq[i]) > .15); s.p[i].set(m, add(m, scale(L[i + 1].w, .4))); s.l[i].at(add(m, scale(L[i + 1].w, .44))).show(norm(L[i + 1].w) > .15); } },
        info: s => s.L ? range(3, i => `\\(\\boldsymbol\\omega_${i + 1}\\)=${V(s.L[i + 1].w)}`).join('<br>') : ''
      },
      {
        sec: 'D 逐节递推', title: '四行口诀，从底座推到末端',
        why: ['上一步推完角速度，同样的办法可以推剩下三个量。', '第 8 章的递推牛顿–欧拉法，前一半就是这四行。', '日常：多米诺骨牌，一块推一块｜工业现场：关节越多，递推越划算：计算量只按关节数成比例增长'],
        q: '速度和加速度怎么一节一节往前传？',
        body: R`\(\mathbf r_i\) = 从坐标系 \(i-1\) 的原点到坐标系 \(i\) 的原点。转动关节：\[\begin{aligned}\boldsymbol\omega_i&=\boldsymbol\omega_{i-1}+\mathbf z_{i-1}\dot q_i\\\dot{\boldsymbol\omega}_i&=\dot{\boldsymbol\omega}_{i-1}+\mathbf z_{i-1}\ddot q_i+\boldsymbol\omega_{i-1}\times\mathbf z_{i-1}\dot q_i\\\mathbf v_i&=\mathbf v_{i-1}+\boldsymbol\omega_i\times\mathbf r_i\\\mathbf a_i&=\mathbf a_{i-1}+\dot{\boldsymbol\omega}_i\times\mathbf r_i+\boldsymbol\omega_i\times(\boldsymbol\omega_i\times\mathbf r_i)\end{aligned}\]起点：底座全是 \(\mathbf 0\)。\(\mathbf r_i\) 固定在连杆 \(i\) 上，站在这根杆上看它不动（相对速度为 0），所以没有科氏项。质心同理，把 \(\mathbf r_i\) 换成到质心的向量。`,
        bodyS: '一队人手拉手甩龙尾。每个人只问前面那个人两件事：你<b>转多快</b>、你<b>跑多快</b>？再加上自己胳膊甩出来的一份，就知道自己的了，然后告诉后面的人。<br>点"下一节"，看绿色（速度）和红色（加速度）箭头从底座一路传到末端。',
        one: '每节只需要上一节的四个量，算完传给下一节。', next: '拿平面双连杆，把这四行手算一遍。',
        hard: R`为什么角加速度多出一项 \(\boldsymbol\omega_{i-1}\times\mathbf z_{i-1}\dot q_i\)？因为 \(\mathbf z_{i-1}\) 固定在上一节连杆上，它自己被带着转：用第 3 步的规则 \(\dot{\mathbf z}_{i-1}=\boldsymbol\omega_{i-1}\times\mathbf z_{i-1}\)，再乘 \(\dot q_i\) 就是它。平面机器人里两者平行，叉乘为 0，这一项消失。`,
        note: '程序里通常把每个量写在各自的连杆坐标系里，每传一节乘一次旋转矩阵。这里为了看清楚，统一写在底座坐标系里。',
        scene: '3d', cam: { target: [.4, 0, .75], r: 4.1, th: -1.1, ph: .36 },
        knobs: [{ type: 'button', label: '下一节 ▶', on(s) { s.n = ((s.n == null ? 3 : s.n) + 1) % 4; } }, { k: 'q1', label: R`\(\dot q_1\)`, min: -2, max: 2, step: .1, val: 1.2, unit: ' rad/s' }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.arm = w.arm(range(4, () => I(4)), { r: .07, op: .5 }); s.w = w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .03 }); s.vv = range(3, () => w.arrow([0, 0, 0], [0, 0, 1], { c: 'green', r: .026 })); s.aa = range(3, () => w.arrow([0, 0, 0], [0, 0, 1], { c: 'red', r: .026 })); s.r = w.cyl([0, 0, 0], [0, 0, 1], .035, { c: 'yellow' }); s.l = [w.label('w', '', [0, 0, 0], 'dark'), w.label('v', '', [0, 0, 0], 'green'), w.label('a', '', [0, 0, 0], 'red')]; s.lr = w.label('r', '', [0, 0, 0], 'gold'); },
        tick(w, s, t) { const n = s.n == null ? Math.min(3, Math.floor(t / 1.3)) : s.n; s.k = n; const L = rec([rad(25), rad(65), rad(-70)], [s.q1, .9, -1.4], [.5, 0, .8]); s.L = L; s.arm.set(L.T); range(3, i => { const e = L[i + 1], on = i < n; s.vv[i].show(on); s.aa[i].show(on); if (on) { s.vv[i].set(e.p, add(e.p, scale(e.v, .38))); s.aa[i].set(e.p, add(e.p, scale(e.a, .24))); } }); const e = L[Math.max(n, 1)], o = L[Math.max(n, 1) - 1].p, m = LA.lerp(o, e.p, .5); s.w.show(n > 0); s.r.show(n > 0); s.l.forEach(x => x.show(n > 0)); s.lr.show(n > 0); s.w.set(m, add(m, scale(e.w, .33))); s.r.set(o, e.p); s.lr.set(`\\(\\mathbf r_${Math.max(n, 1)}\\)`).at(add(LA.lerp(o, e.p, .3), [0, 0, -.12])); s.l[0].set(`\\(\\boldsymbol\\omega_${Math.max(n, 1)}\\)`).at(add(m, scale(e.w, .36))); s.l[1].set(`\\(\\mathbf v_${Math.max(n, 1)}\\)`).at(add(e.p, scale(e.v, .41))); s.l[2].set(`\\(\\mathbf a_${Math.max(n, 1)}\\)`).at(add(e.p, scale(e.a, .27))); if (norm(e.v) < .05) s.l[1].show(false); if (norm(e.a) < .05) s.l[2].show(false); },
        info: s => { if (!s.L || !s.k) return '底座：\\(\\boldsymbol\\omega_0=\\dot{\\boldsymbol\\omega}_0=\\mathbf v_0=\\mathbf a_0=\\mathbf 0\\)'; const e = s.L[s.k], i = s.k; return `第 ${i} 节：\\(\\boldsymbol\\omega\\)=${V(e.w)}，\\(\\dot{\\boldsymbol\\omega}\\)=${V(e.dw)}<br>\\(\\mathbf v\\)=${V(e.v)}，\\(\\mathbf a\\)=${V(e.a)}`; }
      },
      {
        sec: 'D 逐节递推', title: '手算双连杆的末端加速度',
        why: ['四行口诀用在最小的例子上，每一步都能在图上看到。', '平面里叉乘变得很简单：转 90° 再乘大小。', '日常：先算胳膊肘，再算手｜工业现场：第 8 章写双连杆运动方程，用的就是这里算出的加速度'],
        q: '平面双连杆，末端的加速度怎么一步步算？',
        body: R`平面里 \(\omega_i,\dot\omega_i\) 都是标量。记第 \(i\) 根杆的向量 \(\mathbf r_i=l_i(\cos\varphi_i,\sin\varphi_i)\)，转 90° 得 \(\mathbf n_i=l_i(-\sin\varphi_i,\cos\varphi_i)\)。于是\[\mathbf a_i=\mathbf a_{i-1}+\dot\omega_i\,\mathbf n_i-\omega_i^2\,\mathbf r_i\]\(\varphi_1=q_1\)，\(\varphi_2=q_1+q_2\)；\(\omega_2=\dot q_1+\dot q_2\)，\(\dot\omega_2=\ddot q_1+\ddot q_2\)。切向项让杆转得更快，向心项总是指回这根杆的起点。`,
        bodyS: '先看<b>胳膊肘</b>：它绕肩膀转，加速度分成"沿圆弧加快"和"往肩膀拉"两份。<br>再看<b>手</b>：先抄下胳膊肘的加速度，再加上手绕胳膊肘转的两份。注意手绕胳膊肘转多快，要把两个关节的转速<b>加起来</b>算。',
        one: R`\(\mathbf a_i=\mathbf a_{i-1}+\dot\omega_i\mathbf n_i-\omega_i^2\mathbf r_i\)，角速度要用累加后的。`, next: '如果某个关节是伸缩的，递推公式要加什么？',
        ex: { q: R`\(l_1=1,\ l_2=0.8\)，\(\mathbf q=(0,90^\circ)\)，\(\dot{\mathbf q}=(1,2)\)，\(\ddot{\mathbf q}=(2,1)\)。求末端速度和加速度。`, s: [R`第 1 节：\(\mathbf r_1=(1,0)\)，\(\mathbf n_1=(0,1)\)，\(\omega_1=1,\ \dot\omega_1=2\)；\(\mathbf v_1=(0,1)\)，\(\mathbf a_1=2(0,1)-1(1,0)=(-1,2)\)`, R`第 2 节：\(\omega_2=3,\ \dot\omega_2=3\)，\(\mathbf r_2=(0,0.8)\)，\(\mathbf n_2=(-0.8,0)\)`, R`\(\mathbf v_2=(0,1)+3(-0.8,0)=(-2.4,\ 1)\)`, R`\(\mathbf a_2=(-1,2)+3(-0.8,0)-9(0,0.8)=(-3.4,\ -5.2)\)`], a: 'v = (−2.4, 1) m/s，a = (−3.4, −5.2) m/s²' },
        mis: R`第 2 根杆的向心项用 \(\dot q_2^2\)——要用 \((\dot q_1+\dot q_2)^2\)。展开后多出的 \(2\dot q_1\dot q_2\) 正是站在第 1 根杆上看时的科氏项（上一步站在第 2 根杆上看，所以不单独出现）。`,
        scene: '2d', view: { x: [-2.2, 2.3], y: [-1.4, 2.2] },
        knobs: [{ k: 'q2', label: R`\(q_2\)`, min: -150, max: 150, step: 5, val: 90, fmt: D }, { k: 'w1', label: R`\(\dot q_1\)`, min: -2, max: 2, step: .1, val: 1, unit: ' rad/s' }, { k: 'w2', label: R`\(\dot q_2\)`, min: -2, max: 2, step: .1, val: 2, unit: ' rad/s' }, { k: 'b1', label: R`\(\ddot q_1\)`, min: -3, max: 3, step: .5, val: 2, unit: ' rad/s²' }, { k: 'b2', label: R`\(\ddot q_2\)`, min: -3, max: 3, step: .5, val: 1, unit: ' rad/s²' }],
        draw(g, s, t) {
          const l = [1, .8], f = [0, rad(s.q2)], W = [s.w1, s.w1 + s.w2], A = [s.b1, s.b1 + s.b2], P = B.fk(f, l), r = [0, 1].map(i => sub(P[i + 1], P[i])), k = .17, a1 = add(scale(pp(r[0]), A[0]), scale(r[0], -W[0] * W[0])), e1 = scale(pp(r[1]), A[1]), e2 = scale(r[1], -W[1] * W[1]), a2 = add(add(a1, e1), e2); s.v = add(scale(pp(r[0]), W[0]), scale(pp(r[1]), W[1])); s.a2 = a2; s.a1 = a1;
          g.grid(1); B.base2(g, 0, 0, { w: .22 }); B.arm2(g, P); const ar = (p, d, c, n, w = 4) => { const q = add(p, scale(d, k)); g.arrow(...p, ...q, { c, w }); if (n && norm(d) > .4) { const u = unit(d); g.text(...q, n, { c, bold: 1, fs: 13, dx: u[0] * 18, dy: -u[1] * 14 }); } return q; };
          const n = Math.floor(t / .8); ar(P[1], a1, 'blue', 'a₁'); let q = ar(P[2], a1, 'blue', n >= 1 ? '' : 'a₁（抄过来）'); if (n >= 1) q = ar(q, e1, 'orange', '切向'); if (n >= 2) q = ar(q, e2, 'red', '向心'); if (n >= 3) { g.arrow(...P[2], ...add(P[2], scale(a2, k)), { c: 'ink', w: 3 }); g.text(...add(P[2], scale(a2, k * .3)), 'a₂', { bold: 1, dx: -18, dy: 0 }); } g.text(0, -1.25, `ω₂ = ${fmt(s.w1, 1)} + ${fmt(s.w2, 1)} = ${fmt(W[1], 1)} rad/s`, { tag: true, bold: 1 });
        },
        info: s => s.a2 ? `\\(\\mathbf a_1\\)=${V(s.a1)}　\\(\\mathbf v_2\\)=${V(s.v)}<br>\\(\\mathbf a_2\\)=<b>${V(s.a2)}</b> m/s²（\\(q_1=0\\)）` : ''
      },
      {
        sec: 'D 逐节递推', title: '伸缩关节：末端匀速时，臂在做什么',
        g: { q: '伸缩臂的末端沿一条水平直线<b>匀速</b>运动。这时臂的伸缩加速度和转动角加速度是多少？', o: ['都是 0，末端匀速臂也匀速', '都不是 0，几项刚好抵消', '伸缩有加速度，转动没有加速度'], a: 1, why: '末端绝对加速度是 0，但它等于好几项之和。伸缩加速度正好抵消向心项，角加速度正好抵消科氏项。' },
        why: ['前面的递推只管转动关节。移动关节会让相对速度不为零，科氏项就回来了。', '沿直线匀速走是很常见的任务，要知道关节该怎样配合。', '日常：站在路边用手电筒一直照着匀速走过的人｜工业现场：伸缩臂沿直线焊缝匀速焊接'],
        q: '移动关节的递推公式多了什么？',
        body: R`移动关节沿 \(\mathbf z_{i-1}\) 滑，\(q_i=d_i\)。角速度照抄上一节，另外两行变成：\[\begin{aligned}\mathbf v_i&=\mathbf v_{i-1}+\boldsymbol\omega_i\times\mathbf r_i+\mathbf z_{i-1}\dot d_i\\\mathbf a_i&=\mathbf a_{i-1}+\dot{\boldsymbol\omega}_i\times\mathbf r_i+\boldsymbol\omega_i\times(\boldsymbol\omega_i\times\mathbf r_i)\\&\quad+2\boldsymbol\omega_i\times\mathbf z_{i-1}\dot d_i+\mathbf z_{i-1}\ddot d_i\end{aligned}\]平面伸缩臂（转角 \(\varphi\)、长 \(d\)）：径向 \(\ddot d-d\dot\varphi^2\)，切向 \(d\ddot\varphi+2\dot d\dot\varphi\)。`,
        bodyS: '站在路边，用激光笔一直照着匀速开过的车。车明明<b>匀速</b>，可你的手腕要先越转越快、再越转越慢，激光束也要先缩短再伸长。<br>右边是两组拔河：蓝对红，橙对紫。每一刻两边都刚好打平，所以车没有加速。',
        one: '有伸缩就有科氏项；几项可以各自很大却正好抵消。', next: '每节的速度都会算了。第 5 章把它们打包成一个矩阵：雅可比。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'v', label: '末端速度', min: .3, max: 1.2, step: .1, val: .8, unit: ' m/s' }, { k: 'h', label: '直线离底座', min: .5, max: 1.5, step: .1, val: .9, unit: ' m' }],
        draw(g, s, t) {
          const Tm = 3.4 / s.v, x = -1.7 + s.v * (t % (Tm + .6) > Tm ? Tm : t % (Tm + .6)), v = s.v, h = s.h, d = Math.hypot(x, h), f = Math.atan2(h, x), dd = x * v / d, w = -h * v / d ** 2, ddd = v * v * h * h / d ** 3, dw = 2 * h * v * v * x / d ** 4, p = g.panel(0, 0, .58, 1, { x: [-2, 2], y: [-1, 2.6], free: false }), u = [Math.cos(f), Math.sin(f)], P = [x, h];
          p.line(-1.9, h, 1.9, h, { c: 'red', dash: true, w: 2 }); B.base2(p, 0, 0, { w: .22 }); p.line(0, 0, ...scale(u, Math.min(d, .75)), { c: 'blue', w: 20, a: .8 }); p.line(...scale(u, .3), ...P, { c: 'sky', w: 10 }); p.dot(0, 0, { r: 8, c: 'orange', ring: 'white' }); p.dot(...P, { r: 8, c: 'red', ring: 'white' }); p.arrow(...P, x + v * .5, h, { c: 'green', w: 4 }); p.text(x + v * .25, h, '匀速 v', { c: 'green', bold: 1, dy: -16 }); p.text(0, -.7, `转速 ${fmt(w)} rad/s　伸缩 ${fmt(dd)} m/s`, { fs: 14, bold: 1, tag: true });
          const M = 2.2, q = g.panel(.6, 0, 1, 1, { x: [-M, M], y: [0, 5], title: '加速度的四项 m/s²' }), bar = (y, a, c, n) => { const z = clamp(a, -M, M); q.rect(Math.min(0, z), y - .22, Math.abs(z) + .01, .44, { fill: c, c: null, r: 2 }); q.text(-M + .05, y + .42, n, { align: 'left', fs: 13, c, bold: 1 }); q.text(M - .05, y + .42, fmt(a), { align: 'right', fs: 13, mono: 1 }); }; if (s.locked) { q.text(0, 2.5, '先猜一猜', { c: 'mut', fs: 16 }); return; }
          q.line(0, .3, 0, 4.7, { c: 'mut' }); bar(4, ddd, 'blue', '伸缩加速度'); bar(3, -d * w * w, 'red', '向心项'); q.line(-M, 2.3, M, 2.3, { c: 'line' }); bar(1.6, d * dw, 'orange', '欧拉项'); bar(.6, 2 * dd * w, 'purple', '科氏项'); s.z = [ddd - d * w * w, d * dw + 2 * dd * w];
        },
        info: s => s.z ? `径向合计 <b>${fmt(s.z[0])}</b>，切向合计 <b>${fmt(s.z[1])}</b>：末端确实没有加速度` : ''
      }
    ],
    quiz: [
      { q: '"牵连速度"（Führungsgeschwindigkeit）是什么？', o: ['点在运动坐标系里面自己滑动的速度', '运动坐标系原点自己的绝对速度', '焊在运动系上的假想点的绝对速度', '点的绝对速度减去坐标原点的速度'], a: 2, e: R`它是 \(\mathbf v_O+\boldsymbol\omega\times\mathbf r\)，既包含原点的运动，也包含转动。只取原点速度会漏掉转动那一项。` },
      { q: R`滑块在匀速转动的直槽里相对槽<b>静止</b>。下列哪一项为零？`, o: ['科氏加速度', '向心加速度', '牵连加速度', '绝对加速度'], a: 0, e: R`科氏项 \(2\boldsymbol\omega\times\mathbf v_{rel}\) 需要相对速度。相对静止时它是 0，但滑块仍在转圈，向心加速度还在，绝对加速度也就不为零。` },
      { q: R`点在 K 中的位置 \({}^K\mathbf r\) 是常数，K 以 \(\boldsymbol\omega\) 转动、原点不动。绝对速度在 K 里写出来是？`, o: [R`\(\mathbf 0\)（\({}^K\mathbf r\) 不变）`, R`\({}^K\boldsymbol\omega\times{}^K\mathbf r\)`, R`\({}^0_K\mathbf R\,{}^K\mathbf r\)`, R`\({}^K\dot{\mathbf r}\)`], a: 1, e: '坐标数字不变只说明相对速度为零。绝对速度还要加转动带来的 ω×r，它同样可以用 K 的轴写成数字。' },
      { q: R`平面 3R 机器人，\(\dot{\mathbf q}=(1,\ -2,\ 3)\) rad/s。第 3 节连杆的角速度大小是？`, o: ['3', '6', '4', '2'], a: 3, e: '平面里所有轴平行，直接累加：1 − 2 + 3 = 2 rad/s。' },
      { q: R`递推公式里 \(\dot{\boldsymbol\omega}_i\) 的那一项 \(\boldsymbol\omega_{i-1}\times\mathbf z_{i-1}\dot q_i\) 从哪来？`, o: ['关节 i 自己转动的角加速度', '重力对关节轴的附加作用', '关节轴被上一节带着改方向', '相对速度产生的科氏效应'], a: 2, e: R`\(\mathbf z_{i-1}\) 固定在连杆 \(i-1\) 上。即使所有关节都匀速转，只要两根轴不平行，角加速度也不为零。` },
      { q: R`平面双连杆 \(\dot q_1=1,\ \dot q_2=2\)（匀速），\(l_2=0.5\)。第 2 根杆的向心项大小是？`, o: ['4.5', '2.0', '2.5', '0.5'], a: 0, e: R`角速度累加：\(\omega_2=3\)，\(\omega_2^2l_2=9\times0.5=4.5\) m/s²。只用 \(\dot q_2^2\) 会错算成 2.0。` }
    ],
    drills: [
      { q: R`回转台以 \(\omega=3\) rad/s 匀速转。台面径向滑轨上的滑块此刻离轴 0.4 m，正以 0.5 m/s 向外滑，并以 1 m/s² 刹车。求绝对加速度的径向、切向分量和大小。`, en: R`A turntable rotates at a constant \(\omega=3\) rad/s. A slider on a radial guide on the table is currently 0.4 m from the axis, moving outwards at 0.5 m/s while braking with 1 m/s². Compute the radial and tangential components and the magnitude of its absolute acceleration.`, de: R`Ein Drehtisch rotiert gleichförmig mit \(\omega=3\) rad/s. Ein Schlitten auf einer radialen Führung befindet sich momentan 0,4 m von der Achse entfernt, bewegt sich mit 0,5 m/s nach außen und bremst dabei mit 1 m/s². Berechnen Sie die radiale und tangentiale Komponente sowie den Betrag der Absolutbeschleunigung.`, s: [R`径向：\(-\omega^2r+a_{rel}=-9\times0.4-1=-4.6\)`, R`切向：\(\dot\omega r+2\omega v_{rel}=0+2\times3\times0.5=3.0\)`, R`大小：\(\sqrt{4.6^2+3.0^2}=5.49\)`], a: '径向 −4.6（指向轴），切向 3.0，大小 5.49 m/s²' },
      { q: R`平面 2R：\(l_1=0.5,\ l_2=0.4\)，\(\mathbf q=(30^\circ,60^\circ)\)，\(\dot{\mathbf q}=(2,-1)\) rad/s，\(\ddot{\mathbf q}=\mathbf 0\)。用递推求末端速度和加速度。`, en: R`Planar 2R arm: \(l_1=0.5,\ l_2=0.4\), \(\mathbf q=(30^\circ,60^\circ)\), \(\dot{\mathbf q}=(2,-1)\) rad/s, \(\ddot{\mathbf q}=\mathbf 0\). Use the recursive method to compute the velocity and acceleration of the end effector.`, de: R`Ebener 2R-Arm: \(l_1=0.5,\ l_2=0.4\), \(\mathbf q=(30^\circ,60^\circ)\), \(\dot{\mathbf q}=(2,-1)\) rad/s, \(\ddot{\mathbf q}=\mathbf 0\). Berechnen Sie mit der rekursiven Methode Geschwindigkeit und Beschleunigung des Endeffektors.`, s: [R`\(\omega_1=2,\ \omega_2=1\)；\(\mathbf r_1=(0.433,0.25)\)，\(\mathbf r_2=(0,0.4)\)（总角 90°）`, R`\(\mathbf v_1=2(-0.25,0.433)=(-0.5,0.866)\)，\(\mathbf a_1=-4\mathbf r_1=(-1.732,-1)\)`, R`\(\mathbf v_2=\mathbf v_1+1\,(-0.4,0)=(-0.9,\ 0.866)\)`, R`\(\mathbf a_2=\mathbf a_1-1^2\,(0,0.4)=(-1.732,\ -1.4)\)`], a: 'v = (−0.9, 0.866) m/s，a = (−1.732, −1.4) m/s²' },
      { q: R`三轴臂 \(q_1=0\)，\(\mathbf z_0=(0,0,1)\)，\(\mathbf z_1=(0,-1,0)\)。两个关节都<b>匀速</b>：\(\dot q_1=2,\ \dot q_2=3\) rad/s。求大臂的角速度和角加速度。`, en: R`Three-axis arm with \(q_1=0\), \(\mathbf z_0=(0,0,1)\), \(\mathbf z_1=(0,-1,0)\). Both joints move at <b>constant speed</b>: \(\dot q_1=2,\ \dot q_2=3\) rad/s. Compute the angular velocity and angular acceleration of the upper arm.`, de: R`Dreiachsiger Arm mit \(q_1=0\), \(\mathbf z_0=(0,0,1)\), \(\mathbf z_1=(0,-1,0)\). Beide Gelenke bewegen sich <b>gleichförmig</b>: \(\dot q_1=2,\ \dot q_2=3\) rad/s. Berechnen Sie Winkelgeschwindigkeit und Winkelbeschleunigung des Oberarms.`, s: [R`\(\boldsymbol\omega_2=2(0,0,1)+3(0,-1,0)=(0,-3,2)\)`, R`\(\ddot q_1=\ddot q_2=0\)，只剩 \(\boldsymbol\omega_1\times\mathbf z_1\dot q_2=(0,0,2)\times(0,-3,0)\)`, R`第 1 个分量：\(0\times0-2\times(-3)=6\)，其余为 0`], a: 'ω₂ = (0, −3, 2) rad/s，角加速度 (6, 0, 0) rad/s²：关节匀速，角加速度也不为零' },
      { q: '（概念）同学说："我在连杆坐标系里写出了质心速度的三个数，它们都是常数，所以质心加速度为零，不需要力。"指出错误，并写出正确的式子。', en: R`(Conceptual) A fellow student claims: "I wrote down the three components of the velocity of the centre of mass in the link frame; they are all constant, so the acceleration of the centre of mass is zero and no force is needed." Point out the mistake and give the correct expression.`, de: R`(Verständnisfrage) Ein Kommilitone behauptet: „Ich habe die drei Komponenten der Schwerpunktsgeschwindigkeit im Gliedkoordinatensystem angegeben; sie sind alle konstant, also ist die Schwerpunktsbeschleunigung null und es ist keine Kraft nötig.“ Benennen Sie den Fehler und geben Sie die richtige Formel an.`, s: ['连杆坐标系在转，它不是惯性系', '数字不变只说明箭头相对连杆不变，箭头本身跟着连杆转', R`绝对加速度在 K 里写：\({}^K\mathbf a={}^K\dot{\mathbf v}+{}^K\boldsymbol\omega\times{}^K\mathbf v\)`, R`第一项为 0，第二项一般不为 0（匀速转的杆就是向心加速度）`], a: R`漏了 \({}^K\boldsymbol\omega\times{}^K\mathbf v\)。牛顿定律要用绝对加速度` }
    ],
    summary: [
      { t: '求导规则', d: '绝对变化率 = 相对变化率 + 被带着转', f: R`\dot{\mathbf r}=\mathring{\mathbf r}+\boldsymbol\omega\times\mathbf r` },
      { t: '速度', d: '牵连（原点 + 转动）+ 相对', f: R`\mathbf v_P=\mathbf v_O+\boldsymbol\omega\times\mathbf r+\mathbf v_{rel}` },
      { t: '加速度五项', d: '原点、欧拉、向心、科氏、相对', f: R`\mathbf a_O+\dot{\boldsymbol\omega}\times\mathbf r+\boldsymbol\omega\times(\boldsymbol\omega\times\mathbf r)+2\boldsymbol\omega\times\mathbf v_{rel}+\mathbf a_{rel}` },
      { t: '观察者 ≠ 坐标轴', d: '对谁求导定物理量，投影到谁只定数字', f: R`{}^K\mathbf a={}^K\dot{\mathbf v}+{}^K\boldsymbol\omega\times{}^K\mathbf v` },
      { t: '角速度递推', d: '上一节的加上自己关节的一份', f: R`\boldsymbol\omega_i=\boldsymbol\omega_{i-1}+\mathbf z_{i-1}\dot q_i` },
      { t: '加速度递推', d: '从底座全零开始，逐节往外推', f: R`\mathbf a_i=\mathbf a_{i-1}+\dot{\boldsymbol\omega}_i\times\mathbf r_i+\boldsymbol\omega_i\times(\boldsymbol\omega_i\times\mathbf r_i)` }
    ],
    read: [
      { b: 'craig', s: '第 5 章 Velocities, Static Forces, and Jacobians', t: '读连杆间速度怎样逐节传递。' },
      { b: 'pf', s: '按目录和索引查 "Relativkinematik"', t: '用德语读相对运动学和递推。' }
    ]
  });
})();
