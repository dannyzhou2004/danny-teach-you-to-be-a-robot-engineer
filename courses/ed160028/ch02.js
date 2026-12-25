/* ED160028 第 2 章：位姿与齐次变换 */
(function () {
  const { rot2, rotx, roty, rotz, mul, rt, pt, I, fmt, seg, rad, deg, axisAngle, range, add, sub, scale, invT, T: tr } = LA, PI = Math.PI, B = window.LIB_ed160028;
  const RX = { x: rotx, y: roty, z: rotz };
  const T2 = (a, x, y) => [[Math.cos(a), -Math.sin(a), x], [Math.sin(a), Math.cos(a), y], [0, 0, 1]], P2 = (T, p) => mul(T, [p[0], p[1], 1]).slice(0, 2), inv2 = T => { const Rt = tr([T[0].slice(0, 2), T[1].slice(0, 2)]), t = mul(Rt, [T[0][2], T[1][2]]); return [[...Rt[0], -t[0]], [...Rt[1], -t[1]], [0, 0, 1]]; };
  /* 彩色分块的 4×4 / 3×3 矩阵 */
  const cells = (g, x, y, M, o = {}) => { const w = o.w || .95, h = o.h || .55, n = M.length; M.forEach((r, i) => r.forEach((v, j) => { const k = i === n - 1 ? 'gray' : j === n - 1 ? 'orange' : 'blue'; g.rect(x + j * w, y - (i + 1) * h, w * .94, h * .9, { fill: k, fa: .18, c: k, w: 1, r: 5 }); g.text(x + (j + .47) * w, y - (i + .55) * h, typeof v === 'string' ? v : fmt(v), { bold: 1, fs: o.fs || 16, bg: false }); })); };

  RCI.chapter(2, {
    title: '位姿与齐次变换', en: 'Pose and Homogeneous Transformation',
    intro: { need: '三角函数。矩阵乘法会在第 3 步当场用小数字算一遍。', goals: ['写出二维和三维的旋转矩阵，并说出每一列的几何意义', '判断连续转动时新矩阵该乘左边还是右边', '解释卡尔丹角的万向锁，说明轴角和四元数为什么没有这个问题', '用 4×4 齐次变换换算点的坐标、求逆、连乘', '用"变换回路"从相机读数算出夹爪该怎么动'] },
    steps: [
      {
        sec: 'A 平面旋转', title: '同一个工件，两套读数',
        q: '相机说工件在 (1.5, 1)，底座该往哪里伸手？',
        why: ['上一章的零件要变成数学，第一件事是说清"在哪里"。', '机器人的每节连杆、相机、工件都各带一个坐标系，读数要能互相换算。', '日常：你说"左边"，对面的人要反过来想｜工业现场：视觉抓取第一步就是把相机坐标换到底座坐标'],
        body: '左上角把<b>谁在看</b>写清楚：\\({}^{0}\\mathbf p\\) 是在底座坐标系 \\(\\{0\\}\\) 里量到的坐标，\\({}^{C}\\mathbf p\\) 是在相机坐标系 \\(\\{C\\}\\) 里量到的。<br>坐标系 = 一个原点 + 几根互相垂直的单位轴（二维 2 根，三维 3 根，按右手定则排）。把工件往各自的轴上<b>垂直投影</b>，量到的长度就是坐标。拖动工件：两套数字都在变，工件只有一个。',
        bodyS: '你和同事面对面站在桌子两边。你说"杯子在我右手边"，他伸右手过去，摸了个空。杯子没动，是<b>参照不同</b>。<br>画面里灰色的十字是底座，彩色的十字是相机。虚线就是"往右走几步、往前走几步"。同一个工件，两个人报的步数不一样。',
        one: '坐标是"相对谁"的读数，左上角永远写清观察者。', next: '两个坐标系朝向不同时，读数之间差的是什么？',
        mis: '换了坐标系，点就挪了位置——点没动，变的只是描述它的数字。',
        note: '德语力学教材常把坐标系写在左下角：\\({}_{K}\\mathbf r\\)，旋转矩阵写成 \\(\\mathbf A_{IK}\\)。意思完全一样，看讲义时留意一下。',
        drag: '拖动工件',
        scene: '2d', view: { x: [-1, 7], y: [-1, 5.4] },
        init(s) { s.p = [3.8, 3.084]; },
        draw(g, s) {
          const a = rad(150), T = T2(a, 5.6, 3.2), pc = P2(inv2(T), s.p), ex = P2(T, [pc[0], 0]), ey = P2(T, [0, pc[1]]); s.pc = pc; g.grid(1);
          g.frame(0, 0, 0, 1.5, { cx: 'gray', cy: 'gray', nx: 'x_0', ny: 'y_0' }); B.base2(g, 0, 0, { w: .3 }); g.frame(5.6, 3.2, a, 1.5, { nx: 'x_C', ny: 'y_C' }); g.text(5.6, 3.2, '相机 {C}', { bold: 1, dx: 34, dy: -14 }); g.text(0, 0, '底座 {0}', { bold: 1, dx: 44, dy: 16 });
          g.line(...s.p, s.p[0], 0, { c: 'gray', dash: true }); g.line(...s.p, 0, s.p[1], { c: 'gray', dash: true }); g.line(...s.p, ...ex, { c: 'red', dash: true }); g.line(...s.p, ...ey, { c: 'green', dash: true }); g.dot(...ex, { r: 4, c: 'red' }); g.dot(...ey, { r: 4, c: 'green' });
          g.rect(s.p[0] - .2, s.p[1] - .2, .4, .4, { fill: 'gold', fa: .5, c: 'gold' }); g.handle('p', s.p, { c: 'blue', label: '工件' });
        },
        info: s => `底座读数 \\({}^{0}\\mathbf p\\) = (${fmt(s.p[0])}, ${fmt(s.p[1])})<br>相机读数 \\({}^{C}\\mathbf p\\) = (<b class="no">${fmt((s.pc || [0, 0])[0])}</b>, <b class="ok">${fmt((s.pc || [0, 0])[1])}</b>)`
      },
      {
        sec: 'A 平面旋转', title: '旋转矩阵：给新坐标系的轴记账',
        why: ['上一步靠量虚线读数，每次都画图太慢。', '把"新轴指向哪"记成一张表，以后全靠乘法。', '日常：汇率表查一次，换多少钱都能算｜工业现场：控制器每个周期都在更新每节连杆的旋转矩阵'],
        g: { q: '坐标系 B 相对 A 逆时针转了 \\(\\theta\\)。B 的 y 轴（绿）的尖端，在 A 里的坐标是？', o: ['\\((\\sin\\theta,\\ \\cos\\theta)\\)', '\\((-\\sin\\theta,\\ \\cos\\theta)\\)', '\\((\\cos\\theta,\\ \\sin\\theta)\\)'], a: 1, why: '绿轴原来指正上方 (0,1)，逆时针转以后往<b>左</b>倒，所以第一个坐标是负的。' },
        q: '怎样把"转了多少"写成能计算的东西？',
        body: '让 A 当观察者，记下 B 的两根轴指向哪里，<b>竖着抄成两列</b>：\\[{}^{A}_{B}\\mathbf R=\\begin{bmatrix}\\textcolor{red}{\\cos\\theta}&\\textcolor{green}{-\\sin\\theta}\\\\ \\textcolor{red}{\\sin\\theta}&\\textcolor{green}{\\cos\\theta}\\end{bmatrix}\\]读作"B 的姿态，在 A 里看"。第 1 列是红轴 \\(\\hat{\\mathbf x}_B\\)，第 2 列是绿轴 \\(\\hat{\\mathbf y}_B\\)。德语叫 Drehmatrix。<br>转动 \\(\\theta\\)，看右边四个数怎样跟着两个尖端走。',
        bodyS: '钟表的两根针，一根红一根绿，永远互相垂直。想告诉别人它们现在的样子，只要报两个<b>针尖的位置</b>：红针尖在哪、绿针尖在哪。<br>每个针尖两个数，一共四个数，排成 2×2 的小表，就是旋转矩阵。红针尖写第一列，绿针尖写第二列。',
        one: '旋转矩阵的列 = 新轴在旧坐标系里的方向。', next: '有了表，怎样把 B 的读数换成 A 的读数？',
        hard: '红轴在单位圆上转了 \\(\\theta\\)，所以是 \\((\\cos\\theta,\\sin\\theta)\\)。绿轴比红轴多转 90°：\\[(\\cos(\\theta+90^\\circ),\\ \\sin(\\theta+90^\\circ))=(-\\sin\\theta,\\ \\cos\\theta)\\]每个元素也可以看成两根轴的点积 \\(R_{ij}=\\hat{\\mathbf a}_i\\cdot\\hat{\\mathbf b}_j\\)，也就是夹角的余弦。',
        scene: '2d', view: { x: [-1.5, 3.7], y: [-1.6, 2.2] },
        knobs: [{ k: 'th', label: '\\(\\theta\\)', min: -180, max: 180, step: 1, val: 53, fmt: v => v + '°' }],
        draw(g, s, t) {
          const a = s.locked ? .6 : rad(s.th) * seg(t, 0, 1.4), c = Math.cos(a), n = Math.sin(a); g.circle(0, 0, 1, { c: 'line' }); g.frame(0, 0, 0, 1.35, { cx: 'gray', cy: 'gray', nx: 'x_A', ny: 'y_A', w: 2 }); g.frame(0, 0, a, 1, { nx: 'x_B', ny: 'y_B', w: 4.5 }); g.arc(0, 0, .3, 0, a, { c: 'gold', wedge: true });
          if (s.locked) return; g.line(c, n, c, 0, { c: 'red', dash: true }); g.line(-n, c, -n, 0, { c: 'green', dash: true }); g.dot(c, n, { r: 6, c: 'red' }); g.dot(-n, c, { r: 6, c: 'green' });
          const k = seg(t, 1.2, 2.2), X = 2.1, col = (x, c1, a1, b1, t1) => { g.rect(x, -.55, .72, 1.3, { fill: c1, fa: .14, c: c1, r: 10, a: k }); g.text(x + .36, .42, fmt(a1), { c: c1, bold: 1, fs: 22, bg: false, a: k }); g.text(x + .36, -.22, fmt(b1), { c: c1, bold: 1, fs: 22, bg: false, a: k }); g.text(x + .36, .98, t1, { c: c1, bold: 1, fs: 13, a: k }); }; col(X, 'red', c, n, '红针尖'); col(X + .8, 'green', -n, c, '绿针尖');
        },
        info: s => `\\({}^{A}_{B}\\mathbf R=${LA.tex(rot2(rad(s.th)))}\\)`
      },
      {
        sec: 'A 平面旋转', title: '换算一次，再换算回来',
        why: ['上一步有了表，这一步学会用。', '正着用乘 R，反着用乘 Rᵀ，不需要专门求逆。', '日常：往前走 3 步再往左 1 步｜工业现场：把工具上的一个角点换算到底座坐标，检查会不会碰到东西'],
        q: '怎样把 B 的读数换成 A 的读数？反过来呢？',
        body: 'B 说"沿红轴走 \\(u\\)，沿绿轴走 \\(v\\)"。红轴、绿轴在 A 里的方向正是矩阵的两列：\\[{}^{A}\\mathbf p={}^{A}_{B}\\mathbf R\\,{}^{B}\\mathbf p\\]列与列垂直且长度为 1，所以 \\(\\mathbf R^{\\top}\\mathbf R=\\mathbf I\\)，逆就是<b>转置</b>（沿对角线翻一下）：\\[{}^{B}\\mathbf p=({}^{A}_{B}\\mathbf R)^{\\top}\\,{}^{A}\\mathbf p\\]合法的旋转矩阵还要 \\(\\det\\mathbf R=+1\\)；等于 −1 说明混进了镜像。',
        bodyS: 'B 发来一张纸条："沿我的红针走 2 步，再沿我的绿针走 1 步。"你手里有红针、绿针实际指向的记录，照着走就到了。这就是<b>矩阵乘向量</b>。<br>反过来，知道终点想问"B 会怎么说"，只要把终点分别<b>投影</b>到红针和绿针上，这一步就是乘转置。',
        one: '乘 R：沿新轴走；乘 Rᵀ：投影回新轴。', next: '机械臂在三维空间里转，矩阵长什么样？',
        ex: { q: '\\(\\cos\\theta=0.6,\\ \\sin\\theta=0.8\\)，\\({}^{B}\\mathbf p=(2,1)\\)。求 \\({}^{A}\\mathbf p\\)，再换回去验证。', s: ['第一行：\\(0.6\\times2-0.8\\times1=0.4\\)', '第二行：\\(0.8\\times2+0.6\\times1=2.2\\)，所以 \\({}^{A}\\mathbf p=(0.4,\\ 2.2)\\)', '换回去（乘转置）：\\(0.6\\times0.4+0.8\\times2.2=2\\)，\\(-0.8\\times0.4+0.6\\times2.2=1\\)，对上了', '长度检查：\\(\\sqrt{5}=2.236\\)，两边相同'], a: '\\({}^{A}\\mathbf p=(0.4,\\ 2.2)\\)' },
        mis: '把 R 的每个元素取倒数当成逆——旋转矩阵的逆是转置，不是逐个取倒数。',
        scene: '2d', view: { x: [-2, 3.4], y: [-.7, 3.6] },
        knobs: [{ type: 'chips', k: 'm', label: '方向', opts: [['f', 'B → A（乘 R）'], ['b', 'A → B（乘 Rᵀ）']], val: 'f' }, { k: 'u', label: 'u', min: -1, max: 3, step: .1, val: 2 }, { k: 'v', label: 'v', min: -1, max: 2.5, step: .1, val: 1 }],
        draw(g, s, t) {
          const a = Math.atan2(.8, .6), M = rot2(a), ex = [M[0][0], M[1][0]], ey = [M[0][1], M[1][1]], p = mul(M, [s.u, s.v]), e = scale(ex, s.u), f = scale(ey, s.v), k1 = seg(t, .3, 1.4), k2 = seg(t, 1.6, 2.7); g.grid(1); g.frame(0, 0, 0, 1.3, { cx: 'gray', cy: 'gray', nx: 'x_A', ny: 'y_A', w: 2 }); g.line(0, 0, ...scale(ex, 3.2), { c: 'red', w: 1.2, a: .5 }); g.line(0, 0, ...scale(ey, 2.2), { c: 'green', w: 1.2, a: .5 }); g.text(...scale(ex, 3.35), 'x_B', { c: 'red', bold: 1 }); g.text(...scale(ey, 2.0), 'y_B', { c: 'green', bold: 1, dx: -16 });
          if (s.m === 'f') { g.arrow(0, 0, ...scale(e, k1), { c: 'red', w: 5 }); g.arrow(...e, ...add(e, scale(f, k2)), { c: 'green', w: 5, a: k2 > 0 ? 1 : 0 }); if (k2 > .9) g.dot(...p, { r: 8, c: 'blue', label: 'p' }); }
          else { g.dot(...p, { r: 8, c: 'blue', label: 'p' }); g.arrow(0, 0, ...p, { c: 'blue', w: 2.5, a: .6 }); g.line(...p, ...add(p, scale(sub(e, p), k1)), { c: 'red', dash: true }); g.line(...p, ...add(p, scale(sub(f, p), k1)), { c: 'green', dash: true }); if (k2 > .3) { g.dot(...e, { r: 6, c: 'red', label: 'u', dy: 16 }); g.dot(...f, { r: 6, c: 'green', label: 'v', dx: -14, dy: 0 }); } }
        },
        info(s) { const M = [[.6, -.8], [.8, .6]], p = mul(M, [s.u, s.v]); return s.m === 'f' ? `\\(${LA.tex(M, 1)}${LA.tex([s.u, s.v])}=${LA.tex(p)}\\)` : `\\(${LA.tex(tr(M), 1)}${LA.tex(p)}=${LA.tex([s.u, s.v])}\\)`; }
      },
      {
        sec: 'B 三维姿态', title: '绕 x、绕 y、绕 z',
        why: ['平面里只有一种转法，三维里有三根轴可选。', '每个转动关节都是"绕自己的轴转"，用这三个矩阵就能拼出任何姿态。', '日常：拧瓶盖、点头、歪头是三种转动｜工业现场：机械臂手腕上三个关节的轴两两垂直，正是为了凑出任意朝向'],
        q: '三维的旋转矩阵怎么写？',
        body: '绕哪根轴转，那根轴<b>自己不动</b>，它对应的行列就是 1 和 0，剩下的 2×2 是平面旋转：\\[\\mathbf R_x=\\begin{bmatrix}1&0&0\\\\0&c&-s\\\\0&s&c\\end{bmatrix}\\ \\mathbf R_y=\\begin{bmatrix}c&0&s\\\\0&1&0\\\\-s&0&c\\end{bmatrix}\\ \\mathbf R_z=\\begin{bmatrix}c&-s&0\\\\s&c&0\\\\0&0&1\\end{bmatrix}\\]\\(c=\\cos\\theta,\\ s=\\sin\\theta\\)。这三个叫<b>基本旋转</b>（Elementardrehungen）。\\(\\mathbf R_y\\) 的负号在左下角，和另两个相反。',
        bodyS: '握着夹爪比划：绕蓝轴转像<b>拧螺丝</b>，绕绿轴转像<b>点头</b>，绕红轴转像<b>歪头</b>。<br>每次都有一根轴像轴承的芯，自己原地不动。看右下角的读数：不动的那根轴，对应的一行一列只有 1 和 0。',
        one: '绕某轴转，那根轴的行列是 1 和 0，其余是平面旋转。', next: '连着转两次，两个矩阵谁写在前面？',
        hard: '为什么 \\(\\mathbf R_y\\) 的负号换位置？右手定则下，绕 z 是 x 转向 y，绕 x 是 y 转向 z，绕 y 是 <b>z 转向 x</b>。按"x 在前、z 在后"排，相当于角度取了负号，\\(\\sin\\) 的符号就对调了。',
        ex: { q: '夹爪原来朝正上方 \\(\\hat{\\mathbf z}=(0,0,1)\\)，绕 y 轴转 90°，现在朝哪？', s: ['\\(c=0,\\ s=1\\)：\\(\\mathbf R_y(90^\\circ)=\\begin{bmatrix}0&0&1\\\\0&1&0\\\\-1&0&0\\end{bmatrix}\\)', '乘 \\((0,0,1)\\) 就是取第 3 列：\\((1,0,0)\\)', '右手检查：大拇指指 y，四指从 z 弯向 x，一致'], a: '朝向 +x' },
        scene: '3d', cam: { target: [0, 0, -.1], r: 4.4, th: -.85, ph: .42 },
        knobs: [{ type: 'chips', k: 'ax', label: '绕', opts: [['x', 'x 轴'], ['y', 'y 轴'], ['z', 'z 轴']], val: 'y' }, { k: 'th', label: '\\(\\theta\\)', min: -180, max: 180, step: 1, val: 60, fmt: v => v + '°' }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -1.4 }); w.frame(I(4), 1.6, { op: .28, r: .014, label: '{A}' }); s.h = B.hand(w, { s: .95 }); s.f = w.frame(I(4), 1.15); s.arc = w.line([[0, 0, 0], [0, 0, 1]], { c: 'yellow', r: .016 }); s.lab = w.label('a', '', [0, 0, 1.7], 'gold'); },
        tick(w, s, t) { const a = rad(s.th) * seg(t, .2, 1.5), Q = RX[s.ax](a); s.h.set(rt(Q, [0, 0, 0])); s.f.set(rt(Q, [0, 0, 0])); const u = { x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] }[s.ax]; s.arc.set(range(25, i => scale(mul(RX[s.ax](a * i / 24), u), 1.28))); s.lab.set('转轴 ' + s.ax + '：自己不动').at({ x: [1.8, 0, 0], y: [0, 1.8, 0], z: [0, 0, 1.75] }[s.ax]); },
        info: s => `\\(\\mathbf R_${s.ax}(${s.th}^\\circ)=${LA.tex(RX[s.ax](rad(s.th)))}\\)`
      },
      {
        sec: 'B 三维姿态', title: '连着转两次：左乘还是右乘',
        why: ['上一步只转一次。机械臂有好几个关节，等于连着转好几次。', '分清转的是哪一种轴，连续转动的矩阵顺序就不会写错。', '日常：对司机说"往北"和"往左"是两种指令｜工业现场：示教器上"基座点动"和"工具点动"正是这两种情况'],
        g: { q: '机械臂第 2 个关节装在第 1 节连杆上，跟着第 1 个关节一起转。要表示"先转关节 1，再转关节 2"，第二个矩阵乘在哪边？', o: ['左边，后发生的写在前面', '右边，它绕跟着走的那根轴', '两边都行，两种乘法结果一样'], a: 1, why: '关节 2 的轴长在连杆 1 上，是"自己的轴"，所以右乘。整条机械臂的公式就是从左到右依次右乘。' },
        q: '两次转动的矩阵，谁写在前面？',
        body: '先绕 z 转 90°，再绕 x 转 90°。问题在于第二次绕<b>哪个</b> x：<ul><li>绕<b>固定的</b> x（世界的轴）→ 新矩阵<b>左乘</b>：\\(\\mathbf R_x\\mathbf R_z\\)</li><li>绕<b>自己当前的</b> x（跟着物体走）→ 新矩阵<b>右乘</b>：\\(\\mathbf R_z\\mathbf R_x\\)</li></ul>两个乘积不相等，画面里两只手最后朝向也不同。矩阵乘法不能交换，机械臂每根轴都跟着前面的连杆走，所以一路<b>右乘</b>。',
        bodyS: '坐在旋转椅上，先转 90°，再"往前倒"。<br>左边的手听的是<b>房间</b>的方向：不管椅子转到哪，都朝房间那面墙倒。右边的手听的是<b>自己</b>的方向：朝自己脸的前方倒。<br>动作名字一样，结果差很多。黄色箭头就是第二次转动真正用的那根轴。',
        one: '绕固定轴左乘，绕自身轴右乘；机械臂一路右乘。', next: '反过来，任意姿态能不能只用三个角说清楚？',
        hard: '为什么绕自身轴是右乘？设第一次转动为 \\(\\mathbf A\\)。站在物体自己的坐标系里看，第二次转动就是普通的 \\(\\mathbf B\\)：点 \\(\\mathbf p\\) 先在自己的坐标系里变成 \\(\\mathbf B\\mathbf p\\)，再由 \\(\\mathbf A\\) 换到世界：\\(\\mathbf A(\\mathbf B\\mathbf p)=(\\mathbf A\\mathbf B)\\mathbf p\\)。',
        ex: { q: '先绕 z 转 90°，再绕自身 x 转 90°，求总矩阵，并说出物体 z 轴最后朝哪。', s: ['自身轴 → 右乘：\\(\\mathbf R=\\mathbf R_z(90^\\circ)\\mathbf R_x(90^\\circ)\\)', '\\(\\begin{bmatrix}0&-1&0\\\\1&0&0\\\\0&0&1\\end{bmatrix}\\begin{bmatrix}1&0&0\\\\0&0&-1\\\\0&1&0\\end{bmatrix}=\\begin{bmatrix}0&0&1\\\\1&0&0\\\\0&1&0\\end{bmatrix}\\)', '第 3 列是物体的 z 轴：\\((1,0,0)\\)'], a: '物体的 z 轴朝世界的 +x' },
        scene: '3d', cam: { target: [0, 0, .1], r: 6.6, th: -1.2, ph: .42 },
        build(w, s) { w.ground({ size: 7, step: .5, z: -1.3 }); s.o = [[-1.6, 0, 0], [1.6, 0, 0]]; s.h = s.o.map((p, i) => { w.frame(rt(I(3), p), 1.35, { op: .28, r: .014 }); return B.hand(w, { s: .85, c: i ? 'purple' : 'blue' }); }); s.a = s.o.map(() => w.arrow([0, 0, 0], [1, 0, 0], { c: 'yellow', r: .03 })); s.tl = w.label('l', '绕固定的 x', [-1.6, 0, 1.65], 'blue'); s.tr = w.label('r', '绕自己的 x', [1.6, 0, 1.65], 'dark'); },
        tick(w, s, t) { s.tl.set('绕固定的 x' + (s.locked ? '' : '：左乘')); s.tr.set('绕自己的 x' + (s.locked ? '' : '：右乘')); const u = t % 8, a = PI / 2 * seg(u, .5, 2), b = PI / 2 * seg(u, 3, 4.6), A = rotz(a), Q = [mul(rotx(b), A), mul(A, rotx(b))], d = [[1, 0, 0], mul(A, [1, 0, 0])]; s.o.forEach((p, i) => { s.h[i].set(rt(Q[i], p)); s.a[i].set(add(p, scale(d[i], -1.4)), add(p, scale(d[i], 1.5))).show(u > 2.2); }); }
      },
      {
        sec: 'B 三维姿态', title: '三个角：卡尔丹角和万向锁',
        why: ['9 个数的矩阵不好读，人更愿意看三个角。', '示教器、图纸、飞机仪表都用三个角。', '日常：手机横滚、俯仰、方位｜工业现场：不同品牌的角度顺序不同，导数据之前先查手册'],
        g: { q: '把中间环转到 90°。这时再转外环，和转最里面的物体，效果会怎样？', o: ['各转各的，互不影响', '两个动作变成同一个', '环会卡住转不动'], a: 1, why: '中间环到 90° 时，外环的轴和里面的轴重合成一条线，转哪个都一样：少了一个自由度，这就是万向锁。' },
        q: '任意姿态能不能只用三个角说清楚？',
        body: '三维姿态有 3 个自由度，所以三个角<b>够用</b>。<b>卡尔丹角</b>（Kardan-Winkel）依次绕 z、新 y、新 x 转：\\[\\mathbf R=\\mathbf R_z(\\gamma)\\,\\mathbf R_y(\\beta)\\,\\mathbf R_x(\\alpha)\\]<b>欧拉角</b>（Euler-Winkel）常指绕 z、新 x、新 z 这种首尾同轴的顺序。顺序不同，数字就不同，<b>一定要注明</b>。<br>代价：卡尔丹角在 \\(\\beta=\\pm90^\\circ\\) 出现<b>万向锁</b>，反算 \\(\\alpha,\\gamma\\) 有无穷多组解。',
        bodyS: '老式陀螺仪就是三个套在一起的环：外环管"摇头"，中环管"点头"，最里面的物体管"歪头"。平时三个环各管各的。<br>把<b>中环</b>转到 90°：外环的轴和里面的轴叠成一条线。再转外环、再转物体，看到的是<b>同一个动作</b>。三个旋钮，只剩两个有用。',
        one: '三个角够用、好读，但中间角到 ±90° 会丢一个自由度。', next: '有没有不会锁死的记法？',
        hard: '反算公式（\\(r_{ij}\\) 是 \\(\\mathbf R\\) 的元素）：\\[\\begin{aligned}\\beta&=\\operatorname{atan2}\\left(-r_{31},\\sqrt{r_{11}^2+r_{21}^2}\\right)\\\\\\gamma&=\\operatorname{atan2}(r_{21},r_{11}),\\quad\\alpha=\\operatorname{atan2}(r_{32},r_{33})\\end{aligned}\\]\\(\\beta=90^\\circ\\) 时后两式都是 \\(\\operatorname{atan2}(0,0)\\)，只能求出 \\(\\alpha-\\gamma\\)。\\(\\operatorname{atan2}(y,x)\\) 是会看象限的反正切。',
        mis: '万向锁说明物体真的转不动了——物体照样能转到任何姿态，坏掉的是"用三个角描述"这种记法。',
        scene: '3d', cam: { target: [0, 0, .1], r: 5.6, th: -.75, ph: .3 },
        knobs: [{ k: 'c', label: '外环 \\(\\gamma\\)（绕 z）', min: -180, max: 180, step: 1, val: 30, fmt: v => v + '°' }, { k: 'b', label: '中环 \\(\\beta\\)（绕新 y）', min: -90, max: 90, step: 1, val: 25, fmt: v => v + '°' }, { k: 'a', label: '物体 \\(\\alpha\\)（绕新 x）', min: -180, max: 180, step: 1, val: 0, fmt: v => v + '°' }],
        build(w, s) {
          const RY = rt(roty(PI / 2), [0, 0, 0]); s.o = w.group(); const o1 = w.group({ in: s.o, T: RY }); B.ring(w, o1, 1.42, 1.52, .09, 0, { c: 'blue' }); s.m = w.group(); B.ring(w, s.m, 1.16, 1.26, .09, 0, { c: 'green' }); w.cyl([0, -1.42, 0], [0, -1.26, 0], .035, { c: 'green', in: s.o }); w.cyl([0, 1.26, 0], [0, 1.42, 0], .035, { c: 'green', in: s.o }); w.cyl([-1.16, 0, 0], [-.55, 0, 0], .035, { c: 'red', in: s.m }); w.cyl([.55, 0, 0], [1.16, 0, 0], .035, { c: 'red', in: s.m }); w.cyl([0, 0, 1.52], [0, 0, 1.85], .04, { c: 'blue' }); w.cyl([0, 0, -1.85], [0, 0, -1.52], .04, { c: 'blue' }); s.h = w.group(); w.box([0, 0, 0], [1.1, .34, .2], { c: 'orange', in: s.h }); w.box([-.1, 0, .02], [.26, 1, .06], { c: 'orange', in: s.h }); w.box([-.45, 0, .2], [.18, .05, .28], { c: 'ink', in: s.h }); s.l = [w.label('z', '外环的轴 z', [0, 0, 1.75], 'blue'), w.label('x', '物体的轴 x', [0, 0, 0], 'red')];
        },
        tick(w, s) { const A = rotz(rad(s.c)), M = mul(A, roty(rad(s.b))), H = mul(M, rotx(rad(s.a))); s.o.set(rt(A, [0, 0, 0])); s.m.set(rt(M, [0, 0, 0])); s.h.set(rt(H, [0, 0, 0])); s.l[1].at(scale(mul(M, [1, 0, 0]), 1.3)); },
        info: s => `外环轴和物体轴的夹角：<b>${90 - Math.abs(s.b)}°</b>　${Math.abs(s.b) > 86 ? '<span class="no">万向锁：两根轴重合</span>' : '<span class="ok">三个角各管各的</span>'}`
      },
      {
        sec: 'B 三维姿态', title: '一根轴转一次：轴角与四元数',
        why: ['上一步：三个角会锁死。', '欧拉转动定理：任意姿态都能绕<b>一根</b>合适的轴、转<b>一次</b>到位。', '日常：用竹签穿过土豆，捏着竹签转｜工业现场：机器人软件内部多用四元数存姿态，插值时动作平滑'],
        q: '有没有不会锁死的记法？',
        body: '单位轴 \\(\\hat{\\mathbf k}\\)、转角 \\(\\theta\\)，矩阵由 <b>Rodrigues 公式</b>给出：\\[\\mathbf R=\\mathbf I+\\sin\\theta\\,[\\hat{\\mathbf k}]_\\times+(1-\\cos\\theta)[\\hat{\\mathbf k}]_\\times^2\\]其中 \\([\\mathbf k]_\\times\\) 是<b>叉乘矩阵</b>：\\([\\mathbf k]_\\times\\mathbf v=\\mathbf k\\times\\mathbf v\\)，下一章起会反复用到。<br>同样的信息装进 4 个数就是单位<b>四元数</b>：\\[Q=\\left(\\cos\\tfrac\\theta2,\\ \\hat{\\mathbf k}\\sin\\tfrac\\theta2\\right)\\]它处处平滑，没有万向锁；\\(Q\\) 和 \\(-Q\\) 是同一个姿态。',
        bodyS: '一个土豆从这个姿势变成那个姿势，看着要翻好几下。其实总能找到一个方向插进<b>竹签</b>，捏着签子转一次就到。<br>黄色箭头是竹签，红点画出的弧线是土豆上一点走过的路：一段干净的圆弧。计算机记下"竹签方向 + 转多少"，用四个数存起来，就叫四元数。',
        one: '任何姿态 = 一根轴 + 一个角；四元数是它的平滑写法。', next: '姿态说清楚了。位置怎么和它写进同一个式子？',
        hard: '叉乘矩阵：\\[[\\mathbf k]_\\times=\\begin{bmatrix}0&-k_z&k_y\\\\k_z&0&-k_x\\\\-k_y&k_x&0\\end{bmatrix}\\]反过来由矩阵求轴角：\\[\\theta=\\arccos\\frac{r_{11}+r_{22}+r_{33}-1}{2},\\quad\\hat{\\mathbf k}=\\frac1{2\\sin\\theta}\\begin{bmatrix}r_{32}-r_{23}\\\\r_{13}-r_{31}\\\\r_{21}-r_{12}\\end{bmatrix}\\]\\(\\theta=0\\) 时轴不确定，\\(\\theta=180^\\circ\\) 时要换别的公式。',
        ex: { q: '绕 z 轴转 90°，写出四元数。', s: ['\\(\\hat{\\mathbf k}=(0,0,1)\\)，\\(\\theta/2=45^\\circ\\)', '\\(\\cos45^\\circ=\\sin45^\\circ=0.707\\)'], a: '\\(Q=(0.707,\\ 0,\\ 0,\\ 0.707)\\)，四个数平方和为 1' },
        scene: '3d', cam: { target: [0, 0, 0], r: 4.6, th: -.8, ph: .38 },
        knobs: [{ k: 'az', label: '竹签方位', min: 0, max: 360, step: 1, val: 40, fmt: v => v + '°' }, { k: 'el', label: '竹签仰角', min: -90, max: 90, step: 1, val: 40, fmt: v => v + '°' }, { k: 'th', label: '\\(\\theta\\)', min: 0, max: 360, step: 1, val: 150, fmt: v => v + '°' }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -1.4 }); w.frame(I(4), 1.4, { op: .25, r: .013 }); s.h = B.hand(w, { s: .9 }); s.k = w.arrow([0, 0, 0], [0, 0, 1], { c: 'yellow', r: .032 }); s.l = w.label('k', '\\(\\hat{\\mathbf k}\\)', [0, 0, 0], 'gold'); s.p = w.sphere([0, 0, 0], .07, { c: 'red' }); s.arc = w.line([[0, 0, 0], [0, 0, 1]], { c: 'red', r: .014 }); s.c = w.line([[0, 0, 0], [0, 0, 1]], { c: 'gold' }); },
        tick(w, s, t) { const a = rad(s.az), e = rad(s.el), k = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)], th = rad(s.th) * seg(t, .3, 2.6), p0 = [0, .34, -.95]; s.kv = k; s.h.set(rt(axisAngle(k, th), [0, 0, 0])); s.k.set(scale(k, -1.5), scale(k, 1.7)); s.l.at(scale(k, 1.8)); const P = range(31, i => mul(axisAngle(k, th * i / 30), p0)); s.arc.set(P); s.p.at(P[30]); const c = scale(k, LA.dot(k, p0)); s.c.set([P[0], c, P[30]]); },
        info(s) { const k = s.kv || [0, 0, 1], h = rad(s.th) / 2; return `四元数 (w, x, y, z) = (<b>${[Math.cos(h), ...scale(k, Math.sin(h))].map(v => fmt(v)).join(', ')}</b>)`; }
      },
      {
        sec: 'C 齐次变换', title: '把"在哪"和"朝哪"装进一个矩阵',
        why: ['旋转用乘法，平移用加法，连着做几次就写不清了。', '多加一行 (0 0 0 1)，两件事就都变成一次乘法。', '日常：快递单同时写地址和"此面朝上"｜工业现场：机器人控制器里每个工具、工件坐标系存的都是这样一个矩阵'],
        q: '位置和姿态怎么写进同一个式子？',
        body: 'B 的原点在 A 里是 \\({}^{A}\\mathbf t\\)，点的换算是"先转、再平移"：\\({}^{A}\\mathbf p={}^{A}_{B}\\mathbf R\\,{}^{B}\\mathbf p+{}^{A}\\mathbf t\\)。给坐标末尾补一个 1，就能写成一次乘法：\\[\\begin{bmatrix}{}^{A}\\mathbf p\\\\1\\end{bmatrix}=\\underbrace{\\begin{bmatrix}{}^{A}_{B}\\mathbf R&{}^{A}\\mathbf t\\\\\\mathbf 0^{\\top}&1\\end{bmatrix}}_{{}^{A}_{B}\\mathbf T}\\begin{bmatrix}{}^{B}\\mathbf p\\\\1\\end{bmatrix}\\]这就是<b>齐次变换</b>（homogene Transformation）。三维是 4×4；画面用平面版 3×3，蓝格管朝向，橙格管位置。',
        bodyS: '告诉别人怎么摆一个箱子，要说两句话："<b>搬到</b>这里"，"<b>朝</b>那边"。齐次变换把两句话写在一张卡片上：蓝色格子写朝向，橙色格子写位置。<br>末尾那个 1 像一个开关：点的末尾是 1，会被搬动；方向的末尾写 0，只转不搬。',
        one: '齐次变换 = 旋转 + 平移，一次乘法搞定。', next: '想把变换倒回去，也是转置就行吗？',
        ex: { q: 'B 相对 A 转 90°，原点在 (3, 1)。\\({}^{B}\\mathbf p=(2,1)\\)，求 \\({}^{A}\\mathbf p\\)。', s: ['\\({}^{A}_{B}\\mathbf T=\\begin{bmatrix}0&-1&3\\\\1&0&1\\\\0&0&1\\end{bmatrix}\\)', '第一行：\\(0\\times2-1\\times1+3\\times1=2\\)', '第二行：\\(1\\times2+0\\times1+1\\times1=3\\)'], a: '\\({}^{A}\\mathbf p=(2,3)\\)' },
        mis: '先平移再旋转也一样——公式里 \\(\\mathbf t\\) 是在 A 里量的，它不再被 \\(\\mathbf R\\) 转动，所以顺序是先转后移。',
        scene: '2d', view: { x: [-1, 9], y: [-1.6, 6.4] },
        knobs: [{ k: 'th', label: '转角 \\(\\theta\\)', min: -180, max: 180, step: 1, val: 40, fmt: v => v + '°' }], drag: '拖动 B 的原点',
        init(s) { s.o = [2.6, 1.4]; },
        draw(g, s) {
          const a = rad(s.th), T = T2(a, ...s.o), pb = [1.6, .9], p = P2(T, pb); g.frame(0, 0, 0, 1.5, { cx: 'gray', cy: 'gray', nx: 'x_A', ny: 'y_A' }); g.arrow(0, 0, ...s.o, { c: 'orange', w: 4, label: 't', lk: .5 }); g.frame(...s.o, a, 1.4, { nx: 'x_B', ny: 'y_B' });
          const q = [[-.4, -.35], [1.6, -.35], [1.6, .9], [-.4, .9]].map(v => P2(T, v)); g.poly(q, { fill: 'gold', fa: .14, c: 'gold', w: 1.5 }); g.dot(...p, { r: 8, c: 'red', label: 'p' }); g.line(...s.o, ...p, { c: 'red', dash: true }); g.handle('o', s.o, { c: 'orange', min: [-.5, -.5], max: [4.4, 4] });
          cells(g, 5.9, 5.3, T, { fs: g.narrow ? 12 : 16 }); g.text(7.3, 5.65, 'T = [ 转 | 移 ]', { bold: 1, fs: 15 }); g.text(7.3, 3.2, `p_B = (1.60, 0.90)`, { fs: 15, mono: 1 }); g.text(7.3, 2.6, `p_A = (${fmt(p[0])}, ${fmt(p[1])})`, { fs: 16, mono: 1, bold: 1, c: 'red' });
        }
      },
      {
        sec: 'C 齐次变换', title: '倒着走回去：逆变换',
        why: ['上一步从 B 到 A。知道底座坐标，想换成工具坐标，就要倒过来。', '有现成公式，比直接求 4×4 的逆快得多。', '日常：出门左转走 100 米，回家就要先走 100 米再右转｜工业现场：已知工件在底座的位姿，求它在夹爪里的位姿'],
        g: { q: 'A 到 B 的平移是 \\(\\mathbf t\\)。从 B 看 A，A 的原点在哪？', o: ['\\(-\\mathbf R\\,\\mathbf t\\)', '\\(-\\mathbf R^{\\top}\\mathbf t\\)', '\\(\\mathbf R^{\\top}\\mathbf t\\)'], a: 1, why: '回去的箭头方向相反（负号），而且要用 B 的轴来读数（乘转置）。两件事都要做。' },
        q: '逆变换也是转置一下就行吗？',
        body: '旋转部分照旧转置，平移要改成"从 B 看 A 的原点"：\\[({}^{A}_{B}\\mathbf T)^{-1}={}^{B}_{A}\\mathbf T=\\begin{bmatrix}\\mathbf R^{\\top}&-\\mathbf R^{\\top}\\mathbf t\\\\\\mathbf 0^{\\top}&1\\end{bmatrix}\\]画面里灰箭头是 \\(-\\mathbf t\\)，它本身没变；把它投影到 B 的红轴和绿轴上，两段彩色长度就是 \\(-\\mathbf R^{\\top}\\mathbf t\\) 的两个数。',
        bodyS: '朋友家在你家东边 3 公里。从朋友家看，你家在<b>西边</b> 3 公里，这就是负号。<br>可如果朋友习惯面朝南说话，他会说"你家在我<b>右手边</b>"。同一段路，要换成他的说法，这就是多乘的那个转置。红绿两段就是"按他的说法"走几步。',
        one: '逆变换：旋转转置，平移变成 −Rᵀt。', next: '几个坐标系首尾相接，怎么一路换算过去？',
        hard: '由 \\({}^{A}\\mathbf p=\\mathbf R\\,{}^{B}\\mathbf p+\\mathbf t\\) 解出 \\({}^{B}\\mathbf p\\)：两边减 \\(\\mathbf t\\)，再左乘 \\(\\mathbf R^{\\top}\\)：\\[{}^{B}\\mathbf p=\\mathbf R^{\\top}({}^{A}\\mathbf p-\\mathbf t)=\\mathbf R^{\\top}\\,{}^{A}\\mathbf p-\\mathbf R^{\\top}\\mathbf t\\]对照齐次变换的形式，就读出了上面的矩阵。',
        ex: { q: '沿用上一步的例题：\\(\\mathbf R\\) 为转 90°，\\(\\mathbf t=(3,1)\\)。求逆变换，并把 \\({}^{A}\\mathbf p=(2,3)\\) 换回 B。', s: ['\\(\\mathbf R^{\\top}=\\begin{bmatrix}0&1\\\\-1&0\\end{bmatrix}\\)，\\(\\mathbf R^{\\top}\\mathbf t=(1,-3)\\)，所以 \\(-\\mathbf R^{\\top}\\mathbf t=(-1,3)\\)', '\\(\\mathbf R^{\\top}\\,{}^{A}\\mathbf p=(3,-2)\\)', '相加：\\((3-1,\\ -2+3)=(2,1)\\)，与原来的 \\({}^{B}\\mathbf p\\) 一致'], a: '\\({}^{B}_{A}\\mathbf T=\\begin{bmatrix}0&1&-1\\\\-1&0&3\\\\0&0&1\\end{bmatrix}\\)' },
        mis: '整个 4×4 矩阵直接转置——只有 3×3 的旋转块能转置；平移要单独算。',
        scene: '2d', view: { x: [-1.4, 5.6], y: [-1.4, 4.2] },
        knobs: [{ k: 'th', label: 'B 的转角', min: -180, max: 180, step: 1, val: 60, fmt: v => v + '°' }], drag: '拖动 B 的原点',
        init(s) { s.o = [3.4, 2]; },
        draw(g, s, t) {
          const a = rad(s.th), T = T2(a, ...s.o), q = [-s.o[0] * Math.cos(a) - s.o[1] * Math.sin(a), s.o[0] * Math.sin(a) - s.o[1] * Math.cos(a)], k = seg(t, .3, 1.6), e = P2(T, [q[0] * k, 0]); s.q = q; g.grid(1); g.frame(0, 0, 0, 1.3, { cx: 'gray', cy: 'gray', nx: 'x_A', ny: 'y_A' }); g.frame(...s.o, a, 1.2, { nx: 'x_B', ny: 'y_B' });
          if (!s.locked) { g.arrow(...s.o, 0, 0, { c: 'gray', w: 3, label: '−t', lk: .55 }); g.arrow(...s.o, ...e, { c: 'red', w: 5, a: .75 }); if (k > .98) g.arrow(...e, ...P2(T, [q[0], q[1] * seg(t, 1.6, 2.8)]), { c: 'green', w: 5, a: .75 }); } g.handle('o', s.o, { c: 'orange', label: 'B 的原点', dy: 24, min: [-1, -1], max: [5, 3.8] });
        },
        info: s => `从 B 看 A 的原点：\\(-\\mathbf R^{\\top}\\mathbf t\\) = (<b class="no">${fmt((s.q || [0, 0])[0])}</b>, <b class="ok">${fmt((s.q || [0, 0])[1])}</b>)`
      },
      {
        sec: 'C 齐次变换', title: '变换连乘与变换回路',
        why: ['上一步能在两个坐标系之间来回。真机上有一长串坐标系。', '记号自带检查：相邻的上下标对得上就能乘，消掉以后剩两头。', '日常：北京→法兰克福→慕尼黑，中转站消掉｜工业现场：视觉抓取：底座→相机→工件，再减去底座→夹爪'],
        q: '几个坐标系首尾相接，怎么一路换算过去？',
        body: '依次相乘，中间的标号两两相消：\\[{}^{0}_{W}\\mathbf T={}^{0}_{C}\\mathbf T\\;{}^{C}_{W}\\mathbf T\\]画面里从底座到工件有两条路：经过相机（紫），或经过夹爪（蓝）。两条路终点相同，构成一个<b>回路</b>：\\[{}^{0}_{C}\\mathbf T\\,{}^{C}_{W}\\mathbf T={}^{0}_{G}\\mathbf T\\,{}^{G}_{W}\\mathbf T\\]夹爪还差多少到工件，就解出未知的那一段：\\[{}^{G}_{W}\\mathbf T=({}^{0}_{G}\\mathbf T)^{-1}\\,{}^{0}_{C}\\mathbf T\\,{}^{C}_{W}\\mathbf T\\]',
        bodyS: '从家去超市有两条路：一条经过学校，一条经过公园。三段路你都认得，只有"公园到超市"那段没走过。<br>办法是：先从公园<b>退回</b>家，再从家经学校到超市，合起来就是那段陌生的路。画面里红色箭头就是要求的那一段，夹爪正沿着它走过去。',
        one: '变换依次相乘，中间标号相消；未知的一段从回路里解。', next: '机械臂有六七节，每节之间的变换该怎么定？下一章：DH 参数。',
        ex: { q: '平面情形。相机：转 180°、原点 (4, 0)；相机看到工件在 \\({}^{C}\\mathbf p=(1,1)\\)。夹爪：转 90°、原点 (2, 0)。工件在夹爪坐标系里的坐标？', s: ['先到底座：\\({}^{0}\\mathbf p=\\begin{bmatrix}-1&0\\\\0&-1\\end{bmatrix}\\begin{bmatrix}1\\\\1\\end{bmatrix}+\\begin{bmatrix}4\\\\0\\end{bmatrix}=\\begin{bmatrix}3\\\\-1\\end{bmatrix}\\)', '再到夹爪：\\({}^{G}\\mathbf p=\\mathbf R_G^{\\top}({}^{0}\\mathbf p-\\mathbf t_G)=\\begin{bmatrix}0&1\\\\-1&0\\end{bmatrix}\\begin{bmatrix}1\\\\-1\\end{bmatrix}=\\begin{bmatrix}-1\\\\-1\\end{bmatrix}\\)'], a: '\\({}^{G}\\mathbf p=(-1,\\ -1)\\)' },
        scene: '3d', cam: { target: [.6, .2, .75], r: 3.8, th: -1.2, ph: .42 },
        knobs: [{ k: 'k', label: '夹爪走向工件', min: 0, max: 1, step: .01, val: 0, fmt: v => v > 0 ? Math.round(v * 100) + '%' : '自动' }],
        build(w, s) {
          w.ground({ size: 4, step: .5 }); w.frame(I(4), .45, { label: '底座 {0}' }); const z = LA.unit([-.55, -.75, -1.05]), x = LA.unit(LA.cross([0, 0, -1], z)), y = LA.cross(z, x); s.C = rt(tr([x, y, z]), [1.45, 1.35, 1.75]); w.camera3(s.C, { d: .3, w: .36, h: .27, c: 'purple', label: '相机 {C}' });
          s.W = rt(mul(rotz(.5), rotx(PI)), [1.05, .35, .25]); w.box([0, 0, 0], [.22, .22, .2], { c: 'gold', T: rt(rotz(.5), [1.05, .35, .1]) }); w.frame(s.W, .3, { label: '工件 {W}' }); s.G0 = rt(mul(rotz(-.6), roty(PI * .72)), [.35, -.55, 1.15]);
          s.h = B.hand(w, { s: .36 }); s.f = w.frame(I(4), .3, { label: '夹爪 {G}' }); w.arrow([0, 0, 0], LA.t(s.C), { c: 'purple', r: .011 }); w.arrow(LA.t(s.C), LA.t(s.W), { c: 'purple', r: .011 }); s.a = w.arrow([0, 0, 0], [1, 0, 0], { c: 'blue', r: .013 }); s.u = w.arrow([0, 0, 0], [1, 0, 0], { c: 'red', r: .016 }); s.l = w.label('u', '要求的一段', [0, 0, 0], 'red');
        },
        tick(w, s, t) { const k = s.k > 0 ? s.k : seg(t % 8, 2.5, 5.5), D = mul(invT(s.G0), s.W), w0 = LA.logSO3(LA.R(D)), G = mul(s.G0, rt(LA.expSO3(scale(w0, k)), scale(LA.t(D), k))); s.G = G; s.h.set(G); s.f.set(G); const p = LA.t(G), q = LA.t(s.W); s.a.set([0, 0, 0], p); s.u.set(p, q); s.l.at(LA.lerp(p, q, .5)).show(LA.norm(sub(p, q)) > .25); },
        info(s) { const p = s.G ? LA.t(mul(invT(s.G), s.W)) : [0, 0, 0]; return `在夹爪里看，工件原点在 (${p.map(v => fmt(v)).join(', ')}) m；走到位后应为 (0, 0, 0)`; }
      }
    ],
    quiz: [
      { q: '\\({}^{0}_{3}\\mathbf R\\) 的第 3 列是什么？', o: ['坐标系 0 的 z 轴，在 3 里的坐标', '坐标系 3 的原点，在 0 里的坐标', '坐标系 3 的 z 轴，在 0 里的坐标', '坐标系 3 的 x 轴，在 0 里的坐标'], a: 2, e: '左下角是被观察的坐标系，左上角是观察者。第 1、2、3 列依次是 x、y、z 轴。原点位置在齐次变换的最后一列。' },
      { q: '下列哪个矩阵<b>不可能</b>是旋转矩阵？', o: ['\\(\\begin{bmatrix}0.6&0.8\\\\0.8&-0.6\\end{bmatrix}\\)', '\\(\\begin{bmatrix}0.6&-0.8\\\\0.8&0.6\\end{bmatrix}\\)', '\\(\\begin{bmatrix}-1&0\\\\0&-1\\end{bmatrix}\\)', '\\(\\begin{bmatrix}0&1\\\\-1&0\\end{bmatrix}\\)'], a: 0, e: '第 1 个各列长度为 1 且垂直，但行列式是 −0.36−0.64=−1，含一次镜像。第 3 个是转 180°，第 4 个是转 −90°。' },
      { q: '物体先绕固定 z 轴转 \\(\\mathbf R_z\\)，再绕<b>固定</b> x 轴转 \\(\\mathbf R_x\\)，最后绕<b>自身</b> z 轴转 \\(\\mathbf R_z\'\\)。总旋转是？', o: ['\\(\\mathbf R_z\\mathbf R_x\\mathbf R_z\'\\)', '\\(\\mathbf R_x\\mathbf R_z\\mathbf R_z\'\\)', '\\(\\mathbf R_z\'\\mathbf R_x\\mathbf R_z\\)', '\\(\\mathbf R_x\\mathbf R_z\'\\mathbf R_z\\)'], a: 1, e: '从 \\(\\mathbf R_z\\) 开始：绕固定 x，左乘得 \\(\\mathbf R_x\\mathbf R_z\\)；绕自身 z，右乘得 \\(\\mathbf R_x\\mathbf R_z\\mathbf R_z\'\\)。' },
      { q: '齐次变换 \\(\\mathbf T\\) 的旋转块是单位阵、平移是 (1, 2, 3)。它的逆的平移是？', o: ['(1, 2, 3)', '(−1, −2, −3)', '(1, 1/2, 1/3)', '取决于转角'], a: 1, e: '\\(-\\mathbf R^{\\top}\\mathbf t\\)，这里 \\(\\mathbf R=\\mathbf I\\)，所以就是 \\(-\\mathbf t\\)。只有没有旋转时，两种写法才一样。' },
      { q: '关于万向锁，哪句话对？', o: ['四元数在某些姿态上也会出现万向锁', '出现万向锁时物体无法继续转动', '换成 ZXZ 欧拉角就不会出现', '任何三个角的描述都有出问题的姿态'], a: 3, e: '三个角的描述一定存在奇异姿态，换顺序只是把它挪到别处（ZXZ 在中间角为 0 或 180° 时出现）。四元数用 4 个数加一个约束，避开了它。' }
    ],
    drills: [
      { q: '坐标系 B 由 A 先绕 z 转 90°，再绕自身 y 转 90° 得到，原点在 \\({}^{A}\\mathbf t=(1,0,2)\\)。写出 \\({}^{A}_{B}\\mathbf T\\)，并把 \\({}^{B}\\mathbf p=(0,1,1)\\) 换到 A。', en: R`Frame B is obtained from frame A by first rotating by 90° about z and then by 90° about its own (new) y axis; its origin is at \({}^{A}\mathbf t=(1,0,2)\). Write down \({}^{A}_{B}\mathbf T\) and transform \({}^{B}\mathbf p=(0,1,1)\) into frame A.`, de: R`Das Koordinatensystem B entsteht aus A durch eine Drehung um 90° um z und anschließend um 90° um die eigene (neue) y-Achse; sein Ursprung liegt bei \({}^{A}\mathbf t=(1,0,2)\). Geben Sie \({}^{A}_{B}\mathbf T\) an und transformieren Sie \({}^{B}\mathbf p=(0,1,1)\) in das System A.`, s: ['右乘：\\(\\mathbf R=\\mathbf R_z(90^\\circ)\\mathbf R_y(90^\\circ)=\\begin{bmatrix}0&-1&0\\\\1&0&0\\\\0&0&1\\end{bmatrix}\\begin{bmatrix}0&0&1\\\\0&1&0\\\\-1&0&0\\end{bmatrix}=\\begin{bmatrix}0&-1&0\\\\0&0&1\\\\-1&0&0\\end{bmatrix}\\)', '\\(\\mathbf R\\,{}^{B}\\mathbf p=(-1,\\ 1,\\ 0)\\)', '加平移：\\((-1+1,\\ 1+0,\\ 0+2)\\)'], a: '\\({}^{A}\\mathbf p=(0,1,2)\\)；\\({}^{A}_{B}\\mathbf T=\\begin{bmatrix}0&-1&0&1\\\\0&0&1&0\\\\-1&0&0&2\\\\0&0&0&1\\end{bmatrix}\\)' },
      { q: '求上一题 \\({}^{A}_{B}\\mathbf T\\) 的逆，并把 \\({}^{A}\\mathbf p=(0,1,2)\\) 换回 B 验证。', en: R`Determine the inverse of \({}^{A}_{B}\mathbf T\) from the previous problem and verify it by transforming \({}^{A}\mathbf p=(0,1,2)\) back into frame B.`, de: R`Bestimmen Sie die Inverse von \({}^{A}_{B}\mathbf T\) aus der vorherigen Aufgabe und prüfen Sie sie, indem Sie \({}^{A}\mathbf p=(0,1,2)\) in das System B zurücktransformieren.`, s: ['\\(\\mathbf R^{\\top}=\\begin{bmatrix}0&0&-1\\\\-1&0&0\\\\0&1&0\\end{bmatrix}\\)', '\\(\\mathbf R^{\\top}\\mathbf t=(-2,\\ -1,\\ 0)\\)，所以平移是 \\((2,\\ 1,\\ 0)\\)', '\\(\\mathbf R^{\\top}\\,{}^{A}\\mathbf p=(-2,\\ 0,\\ 1)\\)，加平移得 \\((0,1,1)\\)'], a: '平移 (2, 1, 0)，换回 (0, 1, 1)，一致' },
      { q: '\\(\\mathbf R=\\begin{bmatrix}0&0&1\\\\1&0&0\\\\0&1&0\\end{bmatrix}\\) 等于绕哪根轴转多少度？写出四元数。', en: R`About which axis and by what angle does \(\mathbf R=\begin{bmatrix}0&0&1\\1&0&0\\0&1&0\end{bmatrix}\) rotate? Write down the corresponding quaternion.`, de: R`Um welche Achse und um welchen Winkel dreht \(\mathbf R=\begin{bmatrix}0&0&1\\1&0&0\\0&1&0\end{bmatrix}\)? Geben Sie das zugehörige Quaternion an.`, s: ['迹为 0：\\(\\theta=\\arccos\\frac{0-1}{2}=120^\\circ\\)', '\\(\\hat{\\mathbf k}=\\frac1{2\\sin120^\\circ}(1,1,1)=(0.577,0.577,0.577)\\)', '\\(\\cos60^\\circ=0.5\\)，\\(\\sin60^\\circ\\times0.577=0.5\\)'], a: '绕 \\((1,1,1)/\\sqrt3\\) 转 120°，\\(Q=(0.5,0.5,0.5,0.5)\\)' }
    ],
    summary: [
      { t: '谁在看', d: '坐标必须标明观察者', f: '{}^{A}\\mathbf p={}^{A}_{B}\\mathbf R\\,{}^{B}\\mathbf p' },
      { t: '旋转矩阵', d: '列是新轴的方向；逆等于转置', f: '\\mathbf R^{\\top}\\mathbf R=\\mathbf I,\\ \\det\\mathbf R=1' },
      { t: '连续转动', d: '固定轴左乘，自身轴右乘', f: '\\mathbf R=\\mathbf R_1\\mathbf R_2\\cdots\\mathbf R_n' },
      { t: '姿态的三种写法', d: '卡尔丹角好读但有万向锁；轴角、四元数平滑', f: 'Q=(\\cos\\tfrac\\theta2,\\ \\hat{\\mathbf k}\\sin\\tfrac\\theta2)' },
      { t: '齐次变换', d: '转和移装进一个矩阵', f: '\\mathbf T=\\begin{bmatrix}\\mathbf R&\\mathbf t\\\\\\mathbf 0^{\\top}&1\\end{bmatrix}' },
      { t: '逆与回路', d: '平移变成 −Rᵀt；未知段从回路解', f: '{}^{G}_{W}\\mathbf T=({}^{0}_{G}\\mathbf T)^{-1}{}^{0}_{W}\\mathbf T' }
    ],
    read: [
      { b: 'mr', s: '第 3 章 3.1–3.2 节', t: '读旋转矩阵和平面、空间的刚体运动。' },
      { b: 'craig', s: '第 2 章 Spatial Transformations', t: '读位姿描述和齐次变换。' }
    ]
  });
})();
