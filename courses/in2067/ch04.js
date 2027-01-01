/* IN2067 第 4 章：正运动学。给关节角，求手在哪、朝哪边 */
(function () {
  const { rotx, rotz, mul, rt, pt, I, fmt, seg, rad, dhc, chain, add, scale, lerp, clamp } = LA, PI = Math.PI, L = LIB_in2067, deg = L.deg;
  const c = Math.cos, sn = Math.sin, last = a => a[a.length - 1], plan = (q, l) => rt(rotz(q), [l, 0, 0]);
  const P3 = { h: .5, b: .15, l2: .6, l3: .5 }, arm3 = (q, p = P3) => chain([dhc(0, 0, p.h, rad(q[0])), dhc(PI / 2, p.b, 0, rad(q[1])), dhc(0, p.l2, 0, rad(q[2])), dhc(0, p.l3, 0, 0)]);
  /* 六轴臂：腕部三轴交于一点。表 (α, a, d, θ) */
  const six = q => [[0, 0, .6, q[0]], [90, .15, 0, q[1]], [0, .7, 0, q[2]], [90, .1, .65, q[3]], [-90, 0, 0, q[4]], [90, 0, 0, q[5]], [0, 0, .25, 0]], six3 = q => chain(six(q).map(r => dhc(rad(r[0]), r[1], r[2], rad(r[3]))));

  RCI.chapter(4, {
    title: '正运动学', en: 'Forward Kinematics',
    intro: { need: '第 3 章：DH 表，以及每行参数对应的 4×4 矩阵。', goals: ['由 DH 表连乘，写出平面 2R、3R 和空间 3R 的末端位姿', '用几何关系检查矩阵连乘的结果', '说明六轴臂的逆解为什么可以分两步做', '分清驱动器空间、关节空间、笛卡尔空间', '画出 2R 臂的工作空间，区分可达和灵巧'] },
    steps: [
      {
        sec: 'A 平面臂', title: '给两个角度，手在哪',
        g: { q: R`2R 臂只转动关节 1，关节 2 保持不动。前臂（第二根杆）在空间里的朝向会变吗？`, o: ['不变，关节 2 没动', '会变，跟着上臂一起转', '只有位置变，朝向不变'], a: 1, why: R`\(\theta_2\) 量的是前臂<b>相对上臂</b>的夹角。上臂一转，前臂整个跟着转。所以前臂的绝对朝向是 \(\theta_1+\theta_2\)。` },
        why: ['编码器只告诉你关节转了多少，不会直接说手在哪。', '正运动学把关节角换算成末端的位置和朝向，每个控制周期都要算。', '日常：看手肘和肩膀的角度，就能猜出手伸到哪｜工业现场：示教器上显示的 X、Y、Z，就是由六个关节角实时算出来的'],
        q: '只知道两个关节角，怎么算出手的位置？',
        body: R`上臂长 \(l_1\)，与水平方向夹角 \(\theta_1\)；前臂长 \(l_2\)，与水平方向夹角 \(\theta_1+\theta_2\)。把两段首尾相接：\[\begin{aligned}x&=l_1c_1+l_2c_{12}\\y&=l_1s_1+l_2s_{12}\end{aligned}\]简写：\(c_1=\cos\theta_1,\ s_{12}=\sin(\theta_1+\theta_2)\)，后面整门课都这样写。末端朝向 \(\phi=\theta_1+\theta_2\)。<br>"给关节角，求末端位姿"，叫<b>正运动学</b>（forward kinematics），答案永远只有一个。`,
        bodyS: '从家走到学校：先朝某个方向走一段（上臂），再拐个弯走第二段（前臂）。<br>拐弯说的是"从我现在的朝向再转多少"，所以第二段的实际方向是两个角<b>加起来</b>。把每段的"往东几步、往北几步"分别相加，就是终点。虚线就是这几笔账。',
        one: '每根杆的朝向 = 前面所有关节角之和；末端 = 各段首尾相加。', next: '杆多了、轴歪了，看图就写不出来了。有没有按部就班的办法？',
        ex: { q: R`\(l_1=2,\ l_2=1,\ \theta_1=30^\circ,\ \theta_2=60^\circ\)。求末端位置和朝向。`, s: [R`\(x=2\cos30^\circ+\cos90^\circ=1.732+0\)`, R`\(y=2\sin30^\circ+\sin90^\circ=1+1\)`, R`\(\phi=30^\circ+60^\circ\)`], a: R`\((1.73,\ 2.00)\)，朝向 \(90^\circ\)` },
        mis: R`写成 \(l_2\cos\theta_2\)——少加了 \(\theta_1\)，等于假设上臂一直水平。`,
        scene: '2d', view: { x: [-2.4, 3.8], y: [-1.6, 3.4] },
        knobs: [{ k: 'a', label: R`\(\theta_1\)`, min: -30, max: 170, step: 1, val: 30, fmt: deg }, { k: 'b', label: R`\(\theta_2\)`, min: -150, max: 150, step: 1, val: 60, fmt: deg }],
        draw(g, s) {
          const q = [rad(s.a), rad(s.b)], l = [2, 1], P = L.fk(q, l); g.grid(1); g.arrow(-2.2, 0, 3.6, 0, { c: 'gray', w: 1.5, label: 'x' }); g.arrow(0, -1.2, 0, 3.2, { c: 'gray', w: 1.5, label: 'y' });
          if (!s.locked) { g.line(P[1][0], P[1][1], P[1][0], 0, { c: 'blue', dash: true, w: 1.5 }); g.line(0, 0, P[1][0], 0, { c: 'blue', w: 4, a: .5 }); g.line(P[1][0], 0, P[2][0], 0, { c: 'teal', w: 4, a: .6 }); g.line(P[2][0], P[2][1], P[2][0], 0, { c: 'teal', dash: true, w: 1.5 }); g.text(P[1][0] / 2, 0, 'l₁c₁', { c: 'blue', bold: 1, dy: 16 }); if (Math.abs(P[2][0] - P[1][0]) > .35) g.text((P[1][0] + P[2][0]) / 2, 0, 'l₂c₁₂', { c: 'teal', bold: 1, dy: 34 }); }
          L.arm(g, q, l, { c: ['blue', 'teal'], w: 14 }); g.arc(0, 0, .55, 0, q[0], { c: 'purple', w: 3, label: 'θ_1' }); const u = q[0]; g.line(...P[1], P[1][0] + .9 * c(u), P[1][1] + .9 * sn(u), { c: 'gray', dash: true }); g.arc(...P[1], .45, u, u + q[1], { c: 'purple', w: 3, label: 'θ_2' }); g.text(...P[2], '末端', { c: 'red', bold: 1, dy: -20 });
        },
        info(s) { const P = L.fk([rad(s.a), rad(s.b)], [2, 1])[2]; return `x = 2cos(${deg(s.a)}) + cos(${deg(s.a + s.b)}) = <b>${fmt(P[0])}</b><br>y = 2sin(${deg(s.a)}) + sin(${deg(s.a + s.b)}) = <b>${fmt(P[1])}</b>，朝向 ${deg(s.a + s.b)}`; }
      },
      {
        sec: 'A 平面臂', title: '同样的答案，用矩阵连乘得到',
        why: ['看图列式只适合平面臂，空间臂的轴朝四面八方，画不清楚。', '照表连乘是机械的步骤，几个关节、什么形状都通用，程序也是这么算的。', '日常：逐级换乘，每一站只管下一站怎么走｜工业现场：控制器读入 DH 表，用同一段代码适配不同型号的机器人'],
        q: '有没有不看图也能算的办法？',
        body: R`2R 的 DH 表：\((0,0,0,\theta_1)\)、\((0,l_1,0,\theta_2)\)、工具 \((0,l_2,0,0)\)。平面情形去掉 z 行 z 列，三个矩阵连乘：\[{}^{0}_{T}\mathbf T=\begin{bmatrix}c_1&-s_1&0\\s_1&c_1&0\\0&0&1\end{bmatrix}\begin{bmatrix}c_2&-s_2&l_1\\s_2&c_2&0\\0&0&1\end{bmatrix}\begin{bmatrix}1&0&l_2\\0&1&0\\0&0&1\end{bmatrix}\]用和角公式合并，得到\[\begin{bmatrix}c_{12}&-s_{12}&l_1c_1+l_2c_{12}\\s_{12}&c_{12}&l_1s_1+l_2s_{12}\\0&0&1\end{bmatrix}\]最后一列正好是上一步的几何结果，左上角是朝向。`,
        bodyS: '每个矩阵只会说一句话："从这个关节到下一个关节怎么走。"把三句话接起来念，就是从底座走到指尖。<br>看下面的小坐标系：每多乘一个矩阵，它就往前跳一节。乘完最后一个，刚好落在指尖上。',
        one: '末端位姿 = 各行 DH 矩阵从左到右连乘。', next: '有三个关节时，末端的朝向能自己定了吗？',
        hard: R`先乘前两个：\[\begin{bmatrix}c_1c_2-s_1s_2&-(c_1s_2+s_1c_2)&l_1c_1\\s_1c_2+c_1s_2&c_1c_2-s_1s_2&l_1s_1\\0&0&1\end{bmatrix}\]和角公式：\(c_1c_2-s_1s_2=c_{12}\)，\(s_1c_2+c_1s_2=s_{12}\)。再乘工具矩阵，第 3 列变成 \(l_2\times\)(第 1 列) + 原第 3 列：\((l_1c_1+l_2c_{12},\ l_1s_1+l_2s_{12},\ 1)\)。`,
        mis: '先把所有矩阵乘成符号再代数字——手算时，角度已知就先代数字再乘，快得多。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'a', label: R`\(\theta_1\)`, min: 0, max: 120, step: 1, val: 30, fmt: deg }, { k: 'b', label: R`\(\theta_2\)`, min: -120, max: 120, step: 1, val: 60, fmt: deg }],
        draw(g, s, t) {
          const a = rad(s.a), b = rad(s.b), f = (q, l) => [[c(q), -sn(q), l], [sn(q), c(q), 0], [0, 0, 1]], M = [f(a, 0), f(b, 2), f(0, 1)], k = Math.min(3, Math.floor((t % 8) / 1.8)), cum = [LA.I(3), M[0], mul(M[0], M[1]), mul(M[0], M[1], M[2])], n = ['从底座出发', '乘第 1 个 → {1}', '再乘第 2 个 → {2}', '再乘第 3 个 → {T}'];
          M.forEach((m, i) => { L.mat(g, 1.75 + i * 3.2, 6.6, m, { cw: .84, ch: .5, a: i < k ? 1 : .35, box: (r, q) => i < k ? (q === 2 && r < 2 ? 'gold' : r < 2 ? 'blue' : null) : null, label: ['关节 1', '关节 2', '工具'][i], lc: i < k ? 'ink' : 'mut' }); if (i) g.text(.17 + i * 3.2, 6.6, '×', { fs: 18, bold: 1, bg: false }); });
          const p = g.panel(0, .36, .56, 1, { x: [-1.2, 3.2], y: [-.6, 3.2], free: false, frame: false }), P = L.fk([a, b], [2, 1]); L.arm(p, [a, b], [2, 1], { a: .35, w: 12 }); const T = cum[k], o = [T[0][2], T[1][2]], th = Math.atan2(T[1][0], T[0][0]); void P; p.frame(...o, th, .8, { nx: 'x', ny: 'y', w: 4 }); p.text(...o, n[k], { bold: 1, dy: 26, dx: 30, tag: true });
          L.mat(g, 7.85, 2.6, T, { cw: 1.1, ch: .7, fs: 17, box: (r, q) => q === 2 && r < 2 ? 'gold' : r < 2 ? 'blue' : null, label: '目前的乘积' });
        }
      },
      {
        sec: 'A 平面臂', title: '第三个关节：位置和朝向都能定',
        q: '多一个关节，换来了什么？',
        why: ['2R 臂有两个关节，只够决定位置 (x, y)，朝向是"顺带"的，挑不了。', '三个关节对应三个量 (x, y, φ)，数目相等，才能同时指定。', '日常：没有手腕，端着水杯换个地方就会洒｜工业现场：插零件时位置要对，角度也要对'],
        body: R`平面里一个物体的位姿有 3 个数：\(x,y,\phi\)。要让三者都能任意指定，至少需要 3 个关节。规律和 2R 一样，再加一项：\[\begin{aligned}x&=l_1c_1+l_2c_{12}+l_3c_{123}\\y&=l_1s_1+l_2s_{12}+l_3s_{123}\\\phi&=\theta_1+\theta_2+\theta_3\end{aligned}\]空间里位姿有 6 个数，所以通用机械臂至少要 <b>6 个关节</b>。关节多于 6 个叫<b>冗余</b>（redundant），能在手不动的情况下挪动手肘。`,
        bodyS: '伸手去够杯子，肩膀和手肘决定手到哪；手到了以后，杯口朝哪边得靠<b>手腕</b>来调。没有手腕，手到了那个位置，角度就由不得你。<br>点"端平"，手腕自动反着转，水杯不管移到哪都不洒。',
        one: '平面要 3 个关节，空间要 6 个，才能同时管住位置和朝向。', next: '走出平面，空间机械臂怎么乘？',
        ex: { q: R`\(l=(2,\,1.5,\,0.5)\)，\(\theta=(30^\circ,60^\circ,-90^\circ)\)。求末端位姿。`, s: [R`三根杆的绝对朝向：\(30^\circ,\ 90^\circ,\ 0^\circ\)`, R`\(x=2\times0.866+1.5\times0+0.5\times1=2.232\)`, R`\(y=2\times0.5+1.5\times1+0.5\times0=2.5\)`], a: R`\((2.23,\ 2.50)\)，\(\phi=0^\circ\)，手刚好水平` },
        scene: '2d', view: { x: [-2.2, 4.4], y: [-1.2, 4] },
        knobs: [{ k: 'a', label: R`\(\theta_1\)`, min: 0, max: 150, step: 1, val: 30, fmt: deg }, { k: 'b', label: R`\(\theta_2\)`, min: -130, max: 130, step: 1, val: 60, fmt: deg }, { k: 'd', label: R`\(\theta_3\)`, min: -180, max: 180, step: 1, val: -20, fmt: deg }, { type: 'chips', k: 'm', label: '手腕', opts: [['free', '自己拖'], ['lv', '端平水杯']], val: 'lv' }],
        draw(g, s) {
          const th3 = s.m === 'lv' ? -s.a - s.b : s.d, q = [rad(s.a), rad(s.b), rad(th3)], l = [2, 1.5, .5], P = L.fk(q, l), f = q[0] + q[1] + q[2], e = P[3]; s.q3 = LA.deg(LA.wrap(rad(th3)));
          g.grid(1); L.arm(g, q, l, { c: ['blue', 'teal', 'purple'], w: 13, tip: false }); const F = (u, v) => [e[0] + u * c(f) - v * sn(f), e[1] + u * sn(f) + v * c(f)], tilt = Math.abs(LA.wrap(f)) > .35;
          g.poly([F(0, -.05), F(.42, -.05), F(.42, .5), F(0, .5)], { c: 'ink', w: 2.5, fill: 'sky', fa: .5 }); g.line(...F(.02, .5), ...F(.4, .5), { c: 'bg', w: 4 }); if (tilt) g.text(...F(.2, .8), '洒了', { c: 'red', bold: 1 }); g.arrow(...e, ...F(1, 0), { c: 'red', w: 3 }); g.text(...F(1.05, 0), '朝向 φ', { c: 'red', bold: 1, dx: 26 });
        },
        info(s) { const q = [rad(s.a), rad(s.b), rad(s.q3 || 0)], P = L.fk(q, [2, 1.5, .5])[3]; return `\\(\\theta_3\\) = ${fmt(s.q3 || 0, 0)}°　末端 (${fmt(P[0])}, ${fmt(P[1])})，\\(\\phi\\) = <b>${fmt(LA.deg(LA.wrap(q[0] + q[1] + q[2])), 0)}°</b>`; }
      },
      {
        sec: 'B 空间臂', title: '空间 3R：先看侧面，再转腰',
        why: ['真实机械臂能转腰，手的位置有 x、y、z 三个数。', '腰关节只负责"把侧视图转过去"，其余两个关节就是熟悉的 2R。', '日常：挖掘机，驾驶室转方向，大臂小臂管远近高低｜工业现场：六轴臂的前三个关节就是这个结构，负责把手送到位'],
        q: '空间机械臂的正运动学怎么写？',
        body: R`用上一章的表 \((0,0,h,\theta_1)\)、\((90^\circ,b,0,\theta_2)\)、\((0,l_2,0,\theta_3)\)、\((0,l_3,0,0)\) 连乘。结果可以分两层读：<br><b>① 侧面图</b>（蓝色竖直平面里，就是 2R）：\[r=b+l_2c_2+l_3c_{23},\qquad z=h+l_2s_2+l_3s_{23}\]<b>② 转腰</b>：把平面绕竖轴转 \(\theta_1\)，\[x=r\cos\theta_1,\qquad y=r\sin\theta_1\]\(r\) 是手离腰轴的水平距离。以后做逆运动学、雅可比、动力学，都按"先侧面、再转腰"来拆。`,
        bodyS: '一扇门上画着一只手臂。手臂在<b>门板上</b>弯来弯去（侧面图），门再绕着门轴<b>转</b>（转腰）。<br>先算手在门板上的哪里：离门轴多远、多高；再看门开了多大角度，位置就有了。拖 θ₁，整块蓝色门板跟着转，门板上的图一点没变。',
        one: '先在竖直平面里算 r 和 z，再绕腰转到 x、y。', next: '再加上手腕三个关节，六轴臂要怎么看？',
        hard: R`前两行相乘：\[{}^{0}_{2}\mathbf T=\begin{bmatrix}c_1c_2&-c_1s_2&s_1&b\,c_1\\s_1c_2&-s_1s_2&-c_1&b\,s_1\\s_2&c_2&0&h\\0&0&0&1\end{bmatrix}\]轴 2、3 平行，角度直接相加：\[{}^{0}_{T}\mathbf T=\begin{bmatrix}c_1c_{23}&-c_1s_{23}&s_1&c_1(b+l_2c_2+l_3c_{23})\\s_1c_{23}&-s_1s_{23}&-c_1&s_1(b+l_2c_2+l_3c_{23})\\s_{23}&c_{23}&0&h+l_2s_2+l_3s_{23}\\0&0&0&1\end{bmatrix}\]第 3 列 \((s_1,-c_1,0)\) 是肩、肘两根水平轴的方向，它只跟腰有关。`,
        ex: { q: R`\(h=0.5,\ b=0.15,\ l_2=0.6,\ l_3=0.5\)，\(\theta=(30^\circ,45^\circ,-60^\circ)\)。求末端位置。`, s: [R`\(\theta_2+\theta_3=-15^\circ\)`, R`\(r=0.15+0.6\times0.707+0.5\times0.966=1.057\)`, R`\(z=0.5+0.6\times0.707-0.5\times0.259=0.795\)`, R`\(x=1.057\times0.866=0.916,\quad y=1.057\times0.5=0.529\)`], a: R`\((0.916,\ 0.529,\ 0.795)\)` },
        scene: '3d', cam: { target: [.35, .1, .55], r: 3.7, th: -1.05, ph: .35 },
        knobs: [{ k: 'q1', label: R`\(\theta_1\)（腰）`, min: -180, max: 180, step: 1, val: 30, fmt: deg }, { k: 'q2', label: R`\(\theta_2\)（肩）`, min: -20, max: 130, step: 1, val: 45, fmt: deg }, { k: 'q3', label: R`\(\theta_3\)（肘）`, min: -140, max: 140, step: 1, val: -60, fmt: deg }],
        build(w, s) { w.ground({ size: 3, step: .5 }); w.frame(I(4), .4, { r: .014, label: '{0}' }); s.arm = w.arm(arm3([0, 0, 0]), { r: .055, joints: [1, 2, 3] }); s.pl = w.poly([[0, 0, 0], [1, 0, 0], [1, 0, 1]], { c: 'sky', op: .22 }); s.r = w.arrow([0, 0, 0], [1, 0, 0], { c: 'purple', r: .014 }); s.z = w.arrow([0, 0, 0], [0, 0, 1], { c: 'gold', r: .014 }); s.lr = w.label('r', 'r', [0, 0, 0], 'dark'); s.lz = w.label('z', 'z', [0, 0, 0], 'gold'); s.arc = w.line(LA.range(25, () => [0, 0, 0]), { c: 'red', r: .01 }); s.lt = w.label('t1', R`\(\theta_1\)`, [0, 0, 0], 'red'); },
        tick(w, s) { const T = arm3([s.q1, s.q2, s.q3]), e = LA.t(T[4]), a = rad(s.q1), d = [c(a), sn(a), 0], R1 = 1.3; s.e = e; s.arm.set(T); s.pl.set([[0, 0, 0], scale(d, R1), add(scale(d, R1), [0, 0, 1.6]), [0, 0, 1.6]]); s.r.set([0, 0, .004], [e[0], e[1], .004]); s.z.set([e[0], e[1], 0], e); s.lr.at([e[0] / 2, e[1] / 2, 0]); s.lz.at([e[0], e[1], e[2] / 2]); s.arc.set(LA.range(25, i => [.32 * c(a * i / 24), .32 * sn(a * i / 24), .006])); s.lt.at([.42 * c(a / 2), .42 * sn(a / 2), 0]); },
        info(s) { if (!s.e) return ''; const a = rad(s.q1), r = s.e[0] * c(a) + s.e[1] * sn(a); return `侧面：r = <b>${fmt(r, 3)}</b>，z = <b>${fmt(s.e[2], 3)}</b><br>转腰后：x = ${fmt(s.e[0], 3)}，y = ${fmt(s.e[1], 3)}`; }
      },
      {
        sec: 'B 空间臂', title: '六轴臂：手腕上的三根轴',
        g: { q: '六轴臂手腕的三根轴交于一点（腕心）。只转动第 4、5、6 关节，腕心会移动吗？', o: ['会，手腕动了它就动', '不会，转轴都穿过它', '只有第 5 关节会让它动'], a: 1, why: '绕一根轴转动时，轴上的点不动。三根轴都穿过腕心，所以怎么转它都留在原地。这个设计让位置和朝向可以分开算。' },
        why: ['空间里要管 6 个数，至少 6 个关节，直接看会很乱。', '认清手腕的结构，6 个数的问题会好算很多。', '日常：拿钥匙开锁，胳膊和手腕都要动｜工业现场：多数六轴工业机器人都采用这种球形手腕，因为逆解能写成公式'],
        q: '六个关节，怎么看才不乱？',
        body: R`画面这台臂的表（本课自定的一组尺寸）见下方读数区。后三行的 \(a\) 都是 0，\(d_5=d_6=0\)，说明 {4}{5}{6} 的<b>原点重合</b>，这一点叫<b>腕心</b>（wrist center）。<br>• 关节 1–3 决定腕心在哪；<br>• 关节 4–6 只改变手的朝向。\[{}^{0}_{6}\mathbf T={}^{0}_{3}\mathbf T(\theta_1,\theta_2,\theta_3)\;{}^{3}_{6}\mathbf T(\theta_4,\theta_5,\theta_6)\]手指尖离腕心还有一段工具长度，所以转手腕时指尖会动，腕心不动。`,
        bodyS: '手握一支笔，肩膀和手肘把<b>手腕</b>送到桌上某一点，手腕自己转，笔尖画弧，可手腕那一点没挪地方。<br>拖后三个滑块，看金色的球（腕心）纹丝不动；拖前三个，金球才跑。',
        one: '腕部三轴交于一点：前三关节管位置，后三关节管朝向。', next: '底座装在哪、手上拿什么工具，要怎么加进来？',
        mis: '所有六轴机器人都这样——也有不满足的（如某些协作臂手腕三轴不相交），它们的逆解要用别的办法。',
        scene: '3d', cam: { target: [.6, 0, .75], r: 4.4, th: -1.1, ph: .3 },
        knobs: [1, 2, 3, 4, 5, 6].map((i, k) => ({ k: 'q' + i, label: R`\(\theta_` + i + R`\)`, min: [-170, 0, -40, -180, -110, -180][k], max: [170, 130, 160, 180, 110, 180][k], step: 1, val: [15, 65, 45, 0, 50, 0][k], fmt: deg })),
        build(w, s) { w.ground({ size: 4, step: .5 }); const T = six3([0, 0, 0, 0, 0, 0]); s.arm = w.arm([T[0], T[1], T[2], T[3], T[4]], { r: .07, joints: [1, 2, 3], tip: false }); s.w = [4, 5, 6].map((k, i) => w.cyl([0, 0, 0], [0, 0, 1], .022, { c: ['orange', 'green', 'purple'][i] })); s.wc = w.sphere([0, 0, 0], .075, { c: 'yellow' }); s.g = L.grip(w, { k: .55 }); s.tool = w.cyl([0, 0, 0], [0, 0, 1], .03, { c: 'gray' }); s.f = w.frame(I(4), .25, { r: .012, label: '{T}' }); s.lw = w.label('wc', '腕心', [0, 0, 0], 'gold'); s.tr = w.line([[0, 0, 0], [0, 0, 0]], { c: 'red' }); s.P = []; },
        tick(w, s) { const T = six3([s.q1, s.q2, s.q3, s.q4, s.q5, s.q6]), wc = LA.t(T[6]); s.wcp = wc; s.tp = LA.t(T[7]); s.arm.set([T[0], T[1], T[2], T[3], T[4]]); s.w.forEach((m, i) => { const Q = T[4 + i], z = [Q[0][2], Q[1][2], Q[2][2]]; m.set(add(wc, z, -.26), add(wc, z, .26)); }); s.wc.at(wc); s.g.set(T[7]); s.tool.set(wc, lerp(wc, s.tp, .6)); s.f.set(T[7]); s.lw.at(add(wc, [0, 0, .1])); if (!s.P.length || LA.norm(LA.sub(last(s.P), s.tp)) > .01) { s.P.push(s.tp); if (s.P.length > 90) s.P.shift(); if (s.P.length > 1) s.tr.set(s.P); } },
        info(s) { if (!s.wcp) return ''; const r = six([s.q1, s.q2, s.q3, s.q4, s.q5, s.q6]).slice(0, 6).map((x, i) => [i + 1, deg(x[0]), x[1], x[2], deg(x[3])]); return `腕心 (<b>${s.wcp.map(v => fmt(v)).join(', ')}</b>)　指尖 (${s.tp.map(v => fmt(v)).join(', ')})${L.tbl([L.DH, ...r])}`; }
      },
      {
        sec: 'B 空间臂', title: '两头补上：底座装在哪，手上拿什么',
        why: ['DH 表只管 {0} 到最后一根轴，工厂里关心的是工件和工具尖端。', '前后各乘一个固定矩阵，换工具、换工位都不用动 DH 表。', '日常：手里拿不拿长夹子，够到的地方不一样｜工业现场：示教器里的"工具坐标 TCP"和"用户坐标"，设的就是这两个矩阵'],
        q: '换一把更长的焊枪，运动学要重算吗？',
        body: R`完整链条，从工位 {S}（station）到工具尖端 {T}（tool）：\[{}^{S}_{T}\mathbf T=\underbrace{({}^{0}_{S}\mathbf T)^{-1}}_{\text{工位在哪}}\ \underbrace{{}^{0}_{W}\mathbf T(\mathbf q)}_{\text{DH 连乘}}\ \underbrace{{}^{W}_{T}\mathbf T}_{\text{工具形状}}\]{W} 是手腕法兰（wrist）。只有中间那一块随关节变化，两头都是常数。\(\mathbf q\) 是所有关节变量排成的列向量：转动关节填 \(\theta_i\)，移动关节填 \(d_i\)。<br>换工具：只改 \({}^{W}_{T}\mathbf T\)。工作台挪了：只改 \({}^{0}_{S}\mathbf T\)。`,
        bodyS: '同一只手，拿短夹子和拿长焊枪，手的动法一样，<b>尖端</b>的位置不一样。换工具时，只要告诉机器人"工具有多长、朝哪边"就够了。<br>换一种工具、挪一下工作台，看哪些数字跟着变，哪些不变。',
        one: '工位矩阵的逆 × DH 连乘 × 工具矩阵。', next: '算出来的关节角，和电机真正转的角度是一回事吗？',
        scene: '3d', cam: { target: [.5, .15, .5], r: 3.7, th: -1.1, ph: .4 },
        knobs: [{ type: 'chips', k: 'm', label: '工具', opts: [[.18, '短夹爪'], [.45, '长焊枪']], val: .18 }, { k: 'sx', label: '工位前后', min: .5, max: 1.1, step: .01, val: .8 }, { k: 'q1', label: R`\(\theta_1\)`, min: -60, max: 90, step: 1, val: 20, fmt: deg }],
        build(w, s) { w.ground({ size: 3, step: .5 }); w.frame(I(4), .35, { r: .014, label: '{0}' }); s.arm = w.arm(arm3([0, 0, 0]), { r: .055, joints: [1, 2, 3], tip: false }); s.wf = w.frame(I(4), .18, { r: .01, label: '{W}' }); s.tool = w.cyl([0, 0, 0], [0, 0, 1], .022, { c: 'red' }); s.tf = w.frame(I(4), .16, { r: .009, label: '{T}' }); s.st = w.group(); w.box([0, 0, -.06], [.5, .5, .12], { c: 'gray', op: .55, in: s.st }); s.sf = w.frame(I(4), .25, { r: .012, label: '{S}' }); s.a = w.arrow([0, 0, 0], [1, 0, 0], { c: 'purple', r: .012 }); s.L = .18; },
        tick(w, s, t, dt) { s.L += (s.m - s.L) * (1 - Math.exp(-dt * 5)); const T = arm3([s.q1, 75, -70]), W = mul(T[4], rt(LA.roty(rad(60)), [0, 0, 0])), Q = mul(W, rt(I(3), [s.L, 0, 0])), S = rt(rotz(rad(90)), [s.sx, .55, .12]); s.arm.set(T); s.wf.set(W); s.tool.set(LA.t(W), LA.t(Q)); s.tf.set(Q); s.st.set(S); s.sf.set(S); s.a.set(LA.t(S), LA.t(Q)); s.W = LA.t(W); s.T0 = LA.t(Q); s.TS = LA.t(mul(LA.invT(S), Q)); },
        info: s => s.W ? `法兰在 {0} 里：(${s.W.map(v => fmt(v)).join(', ')})<br>尖端在 {0} 里：(${s.T0.map(v => fmt(v)).join(', ')})<br>尖端在工位 {S} 里：(<b>${s.TS.map(v => fmt(v)).join(', ')}</b>)` : ''
      },
      {
        sec: 'C 三个空间', title: '电机空间、关节空间、笛卡尔空间',
        why: ['电机、关节、手，各有各的读数，混着说一定会错。', '分清三个空间，就知道每个量该用哪张换算表。', '日常：骑车时脚踏转一圈，后轮转两三圈，车往前走好几米｜工业现场：编码器装在电机上，规划器给的是关节角，工艺要求写的是毫米'],
        q: '电机转一圈，手走多远？',
        body: R`同一个机器人状态，有三种说法：<br><b>驱动器空间</b>（actuator space）：电机转了多少圈。编码器在这里读数。<br><b>关节空间</b>（joint space）：\(\mathbf q=(\theta_1,\theta_2,\dots)\)。<br><b>笛卡尔空间</b>（Cartesian space，也叫操作空间）：末端的位置和朝向。<br>电机到关节隔着减速器，减速比 \(N\)：\(\theta=\theta_{\text{电机}}/N\)。关节到末端就是<b>正运动学</b>。中图里的一个点，对应右图里手臂的一个姿势。`,
        bodyS: '骑自行车：<b>脚踏</b>转几圈是一种读数，<b>车轮</b>转几圈是另一种，<b>人走了多远</b>是第三种。说的是同一件事，数字全不同。<br>拖动电机圈数，看它先变成关节角（除以减速比），再变成手的位置。',
        one: '电机角 ÷ 减速比 = 关节角；关节角 → 正运动学 → 末端位姿。', next: '把所有关节角都试一遍，手能到哪些地方？',
        ex: { q: R`电机转速 3000 r/min，减速比 \(N=100\)。关节每秒转多少度？`, s: [R`关节转速：\(3000/100=30\) r/min`, R`\(30\times360^\circ/60\,\mathrm s=180^\circ/\mathrm s\)`], a: R`\(180^\circ/\mathrm s\)，约 3.14 rad/s` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'm1', label: '电机 1（圈）', min: 0, max: 40, step: .5, val: 12 }, { k: 'm2', label: '电机 2（圈）', min: -20, max: 20, step: .5, val: 10 }],
        draw(g, s) {
          const q1 = s.m1 * 360 / 100, q2 = s.m2 * 360 / 50, a = g.panel(0, .1, .3, .9, { title: '驱动器空间', x: [-1.3, 1.3], y: [-2.6, 2.6], free: false }), b = g.panel(.34, .1, .64, .9, { title: '关节空间', x: [-40, 170], y: [-175, 175] }), d = g.panel(.68, .1, 1, .9, { title: '笛卡尔空间', x: [-2.1, 2.3], y: [-2.1, 2.4], free: false });
          [[1.15, s.m1, 'N = 100', 'blue'], [-1.25, s.m2, 'N = 50', 'teal']].forEach(([y, m, n, col], i) => { const u = m * 2 * PI; a.circle(0, y, .72, { fill: col, fa: .15, c: col, w: 3 }); a.arrow(0, y, .66 * c(u), y + .66 * sn(u), { c: 'red', w: 3.5 }); a.text(0, y, `电机 ${i + 1}：${fmt(m, 1)} 圈`, { bold: 1, dy: .72 * a.unit + 10, bg: false }); a.text(0, y, n, { c: 'mut', dy: .72 * a.unit + 25, bg: false, fs: 12 }); });
          b.axes({ at: [0, 0], xt: [60, 120], yt: [-120, -60, 60, 120], xl: 'θ_1', yl: 'θ_2' }); b.line(q1, 0, q1, q2, { c: 'blue', dash: true }); b.line(0, q2, q1, q2, { c: 'teal', dash: true }); b.dot(q1, q2, { r: 8, c: 'purple' }); b.text(q1, q2, `(${fmt(q1, 0)}°, ${fmt(q2, 0)}°)`, { bold: 1, c: 'purple', dy: q2 > 120 ? 18 : -18 });
          const P = L.arm(d, [rad(q1), rad(q2)], [1.1, .9], { c: ['blue', 'teal'], w: 11 }); d.text(...P[2], `(${fmt(P[2][0])}, ${fmt(P[2][1])})`, { bold: 1, c: 'red', dy: -20 });
          [[.305, '÷ N'], [.645, 'FK']].forEach(([x, n]) => { g.arrow(x, .5, x + .033, .5, { c: 'ink', w: 4 }); g.text(x + .016, .5, n, { bold: 1, dy: -22 }); });
        }
      },
      {
        sec: 'C 三个空间', title: '工作空间：手能到哪些地方',
        g: { q: R`\(l_1=2,\ l_2=1\) 的 2R 臂，两个关节都能随便转整圈。手能到达的区域是什么形状？`, o: ['半径 3 的实心圆', '中间有个洞的圆环', '半径 2 的圆'], a: 1, why: R`最远是伸直 \(2+1=3\)，最近是折叠 \(2-1=1\)。离底座不到 1 的地方，手怎么弯也够不着，所以中间有个洞。` },
        why: ['知道手能到哪，才知道工件该摆哪、该买多长的臂。', '逆运动学有没有解，先看目标在不在工作空间里。', '日常：坐在椅子上，桌角的东西够不着｜工业现场：产线布局第一步，就是把每台机器人的工作空间画出来'],
        q: '把所有关节角都试一遍，手能到哪些地方？',
        body: R`2R 臂末端离底座的距离只由 \(\theta_2\) 决定：\[|l_1-l_2|\ \le\ \sqrt{x^2+y^2}\ \le\ l_1+l_2\]所以<b>工作空间</b>（workspace）是一个圆环。只有 \(l_1=l_2\) 时中间的洞才消失。<br>真实关节有<b>限位</b>，转不满一圈，圆环就缺了一块。每个点代表一组关节角算出来的手的位置，蓝色是 \(\theta_2>0\)，橙色是 \(\theta_2<0\)：两种颜色重叠的地方，手有两种摆法能到。`,
        bodyS: '拿一根绳子拴住狗，它能跑的范围是一个圆。换成两节折尺：伸直了够得最远，折起来反而够不到自己脚边。所以是个<b>甜甜圈</b>。<br>把两根杆调成一样长，洞就没了；收紧关节限位，甜甜圈被咬掉一口。',
        one: R`2R 的工作空间是圆环：从 \(|l_1-l_2|\) 到 \(l_1+l_2\)。`, next: '能到，不等于能用想要的角度到。',
        scene: '2d', view: { x: [-3.4, 3.4], y: [-3.2, 3.2] },
        knobs: [{ k: 'l1', label: R`\(l_1\)`, min: .6, max: 2.2, step: .1, val: 2 }, { k: 'l2', label: R`\(l_2\)`, min: .4, max: 1.4, step: .1, val: 1 }, { k: 'm1', label: R`\(\theta_1\) 限位 ±`, min: 45, max: 180, step: 5, val: 180, fmt: deg }, { k: 'm2', label: R`\(\theta_2\) 限位 ±`, min: 30, max: 180, step: 5, val: 180, fmt: deg }],
        draw(g, s, t) {
          const l = [s.l1, s.l2], n = s.locked ? 0 : clamp(t / 2.5, 0, 1); g.grid(1); const N1 = 48, N2 = 26, ctx = g.ctx; for (let i = 0; !s.locked && i <= N1 * n; i++) for (let j = 0; j <= N2; j++) { const a = rad(-s.m1 + 2 * s.m1 * i / N1), b = rad(-s.m2 + 2 * s.m2 * j / N2), P = L.fk([a, b], l)[2]; ctx.fillStyle = g.col(b >= 0 ? 'blue' : 'orange'); ctx.globalAlpha = .4; ctx.beginPath(); ctx.arc(g.X(P[0]), g.Y(P[1]), 2.6, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
          if (n >= 1) { g.circle(0, 0, s.l1 + s.l2, { c: 'green', w: 2, dash: true }); if (Math.abs(s.l1 - s.l2) > .02) g.circle(0, 0, Math.abs(s.l1 - s.l2), { c: 'red', w: 2, dash: true }); g.text(0, s.l1 + s.l2, `最远 ${fmt(s.l1 + s.l2, 1)}`, { c: 'green', bold: 1, dy: 14 }); g.text(0, -Math.abs(s.l1 - s.l2), `最近 ${fmt(Math.abs(s.l1 - s.l2), 1)}`, { c: 'red', bold: 1, dy: 14 }); }
          const u = t * .7, q = [rad(s.m1) * Math.sin(u), rad(s.m2) * Math.sin(u * 1.7 + .6)]; L.arm(g, s.locked ? [.6, .9] : q, l, { w: 11 });
        }
      },
      {
        sec: 'C 三个空间', title: '到得了，角度也要对：灵巧工作空间',
        q: '同一个点，手能以任意角度伸过去吗？',
        why: ['上一步只问"能不能到"，没问"能不能以想要的角度到"。', '抓取、焊接、插装都对角度有要求，工件要放在灵巧区里。', '日常：最高那层架子，指尖勉强碰到，却没法把杯子端平拿下来｜工业现场：工件尽量摆在工作空间中部，别贴着边缘'],
        body: R`<b>可达工作空间</b>（reachable）：至少有一种朝向能到的点。<br><b>灵巧工作空间</b>（dexterous）：<b>任意</b>朝向都能到的点。<br>画面是平面 3R，手长 \(l_3\)。对目标点，把手的朝向 \(\phi\) 从 0° 试到 360°，看手腕（末端往回退 \(l_3\)）落不落在前两根杆的圆环里。绿色扇形是可行的朝向，红色是不可行的。<br>整圈全绿，这个点就属于灵巧工作空间；只剩一小片，就只算可达。`,
        bodyS: '你要在墙上某个点按图钉。站在合适的地方，从上、下、左、右哪个角度按都行，这就是<b>灵巧</b>；踮着脚才够到的地方，只剩一个别扭的角度，这只算<b>可达</b>。<br>拖动目标点，看周围那圈颜色：越靠边，绿色越少。',
        one: '可达：有一种朝向能到；灵巧：任意朝向都能到。', next: '手能到的地方清楚了。那关节匀速转，手会走直线吗？',
        note: '这里假设三个关节都没有限位，也不考虑手臂自己撞自己。',
        drag: '拖动目标点',
        scene: '2d', view: { x: [-3.6, 3.6], y: [-3.3, 3.3] },
        knobs: [{ k: 'l3', label: R`手长 \(l_3\)`, min: .2, max: 1, step: .05, val: .6 }],
        init(s) { s.p = [2, .9]; s.f = 0; },
        draw(g, s, t) {
          const l = [1.6, 1.2], lo = .4, hi = 2.8; g.circle(0, 0, hi, { c: 'gray', fill: 'blue', fa: .07, dash: true }); g.circle(0, 0, lo, { c: 'gray', fill: 'bg', fa: 1, dash: true }); g.text(0, -hi, '手腕够得到的圆环', { c: 'mut', fs: 12, dy: -12 });
          const D = hi - s.l3, d = lo + s.l3; if (D > d) { g.circle(0, 0, D, { c: 'green', w: 2 }); g.circle(0, 0, d, { c: 'green', w: 2 }); g.text(0, (D + d) / 2, '灵巧区', { c: 'green', bold: 1 }); }
          const N = 72, ok = f => { const w = [s.p[0] - s.l3 * c(f), s.p[1] - s.l3 * sn(f)], r = Math.hypot(...w); return r <= hi + 1e-9 && r >= lo - 1e-9; }; let n = 0; const fs = []; for (let i = 0; i < N; i++) { const f = i / N * 2 * PI, k = ok(f); n += k; if (k) fs.push(f); g.arc(s.p[0], s.p[1], .5, f, f + 2 * PI / N, { c: k ? 'green' : 'red', w: 7, a: .8 }); } s.frac = n / N;
          if (fs.length) { const f = fs[Math.floor(t * 6) % fs.length], w = [s.p[0] - s.l3 * c(f), s.p[1] - s.l3 * sn(f)], q = L.ik(...w, l, 1); if (q) L.arm(g, [q[0], q[1], f - q[0] - q[1]], [...l, s.l3], { c: ['blue', 'teal', 'purple'], w: 10, a: .85 }); } else { L.base(g); }
          g.handle('p', s.p, { c: 'red', label: '目标', dy: 34 });
        },
        info: s => s.frac == null ? '' : `可行的朝向占 <b>${Math.round(s.frac * 100)}%</b>　${s.frac > .999 ? '<span class="ok">灵巧：任意角度都能到</span>' : s.frac > 0 ? '只算可达：角度受限' : '<span class="no">够不着</span>'}`
      },
      {
        sec: 'C 三个空间', title: '关节匀速转，手走什么路线',
        g: { q: 'A、B 两点之间，让两个关节都从起始角匀速转到终止角。手走出来的轨迹是什么样？', o: ['A 到 B 的直线', '一条弯曲的线', '先直后弯的折线'], a: 1, why: '关节角线性变化，经过 cos、sin 之后，位置就不再是线性的。手会绕出一条弧线，中途可能撞到东西。' },
        why: ['这一步看关节空间里的运动，到了笛卡尔空间是什么样子。', '有些活只看起点终点，有些活对中间路线有要求。', '日常：伸手拿桌子对面的杯子，肩和肘一起在转｜工业现场：搬运、焊接、涂胶，都要先想清楚两点之间怎么走'],
        q: '起点和终点之间，手走的是哪条路？',
        body: R`红线：关节空间插值，\(\mathbf q(s)=\mathbf q_A+s(\mathbf q_B-\mathbf q_A)\)，再用正运动学算出手的位置。灰虚线：A 到 B 的直线。<br>要让手走直线，得把直线切成很多小点，<b>每个点反过来求关节角</b>。这就需要正运动学的反函数，也就是下一章的逆运动学。`,
        bodyS: '两个人抬一张长桌转弯，每个人都走得又稳又匀，可桌子中点划出的是一条弧。<br>手臂的两个关节也是这样：各自匀速，手却绕了弯。拖动起点和终点，看弧线有时偏一点，有时绕很远。',
        one: '关节空间的直线，在笛卡尔空间通常是曲线。', next: '给定手的位置，反过来求关节角：下一章，逆运动学。',
        drag: '拖动 A 或 B',
        scene: '2d', view: { x: [-3, 3.2], y: [-1.4, 3.4] },
        init(s) { s.A = [2.5, .5]; s.B = [-1.2, 1.8]; },
        draw(g, s, t) {
          const l = [1.7, 1.4], fix = p => { const r = Math.hypot(...p) || 1e-6, k = clamp(r, .4, 3.05) / r; p[0] *= k; p[1] *= k; }; fix(s.A); fix(s.B); const a = L.ik(...s.A, l, 1), b = L.ik(...s.B, l, 1), db = [LA.wrap(b[0] - a[0]), b[1] - a[1]], at = u => [a[0] + db[0] * u, a[1] + db[1] * u], u = s.locked ? 0 : seg(t % 6, .5, 3.8);
          g.grid(1); g.line(...s.A, ...s.B, { c: 'gray', dash: true, w: 2.5 }); const N = 50, P = LA.range(N + 1, i => L.fk(at(i / N), l)[2]), m = Math.round(u * N); if (m > 0) g.path(P.slice(0, m + 1), { c: 'red', w: 4 }); L.arm(g, at(u), l, { w: 13 });
          const n = LA.unit([-(s.B[1] - s.A[1]), s.B[0] - s.A[0]]); s.dev = Math.max(...P.map(p => Math.abs(LA.dot(LA.sub(p, s.A), n)))); g.handle('A', s.A, { c: 'green', label: 'A' }); g.handle('B', s.B, { c: 'purple', label: 'B' });
        },
        info: s => s.dev == null ? '' : `弧线离直线最远处：<b>${fmt(s.dev)}</b>（两根杆长 1.7 和 1.4）`
      }
    ],
    quiz: [
      { q: R`平面 2R 臂的末端 x 坐标是？`, o: [R`\(l_1c_1+l_2c_2\)`, R`\(l_1c_1+l_2c_{12}\)`, R`\((l_1+l_2)c_{12}\)`, R`\(l_1s_1+l_2s_{12}\)`], a: 1, e: R`前臂的绝对朝向是 \(\theta_1+\theta_2\)。写成 \(l_2c_2\) 就漏掉了上臂带来的转动；用 sin 的那个式子是 y 坐标。` },
      { q: '空间里要能任意指定位置和朝向，机械臂至少需要几个关节？', o: ['3', '4', '5', '6'], a: 3, e: '空间位姿有 6 个数（3 个位置 + 3 个朝向），需要至少 6 个独立的关节。平面里是 3 个。' },
      { q: '六轴臂的球形手腕（三轴交于一点）有什么好处？', o: ['让手臂能伸到更远的地方', '让各个关节需要的力矩变小', '腕心位置只看前三个关节', '让工具坐标系变得不需要'], a: 2, e: '三根轴都穿过腕心，转动后三个关节时腕心不动，于是位置问题和朝向问题可以分开求解。' },
      { q: R`\(l_1=1.5,\ l_2=0.5\) 的 2R 臂（关节无限位），下面哪个点够不着？`, o: [R`\((0.6,\ 0.6)\)`, R`\((0,\ 2)\)`, R`\((1,\ 1)\)`, R`\((-1.2,\ 0)\)`], a: 0, e: R`圆环的范围是 1 到 2。\((0.6,0.6)\) 离底座约 0.85，小于 1，落在洞里；其余三点的距离是 2、1.41、1.2，都在环内。` },
      { q: '编码器装在电机轴上，读数直接对应哪个空间？', o: ['关节空间', '笛卡尔空间', '驱动器空间', '工具坐标系'], a: 2, e: '编码器量的是电机转角，除以减速比才得到关节角，再做正运动学才得到末端位姿。' },
      { q: '换了一把更长的焊枪，正运动学里要改哪一部分？', o: [R`只改工具矩阵 \({}^{W}_{T}\mathbf T\)`, R`改 DH 表的第一行`, R`改所有 \(\alpha_{i-1}\)`, R`改 \({}^{0}_{S}\mathbf T\)`], a: 0, e: 'DH 表描述的是手臂本身，工具在最后一根轴之后，只体现在最右边那个常数矩阵里。' }
    ],
    drills: [
      { en: R`Planar 3R arm with \(l=(1,\ 1,\ 0.5)\) and \(\theta=(0^\circ,\ 90^\circ,\ -90^\circ)\). Compute the position and orientation of the end effector, and write down the 3×3 planar homogeneous matrix.`, q: R`平面 3R 臂，\(l=(1,\ 1,\ 0.5)\)，\(\theta=(0^\circ,\ 90^\circ,\ -90^\circ)\)。求末端位置、朝向，并写出 3×3 的平面齐次矩阵。`, s: [R`绝对朝向：\(0^\circ,\ 90^\circ,\ 0^\circ\)`, R`\(x=1+0+0.5=1.5,\quad y=0+1+0=1\)`, R`\(\phi=0^\circ\)，旋转部分是单位矩阵`], a: R`\(\begin{bmatrix}1&0&1.5\\0&1&1\\0&0&1\end{bmatrix}\)` },
      { en: R`Planar RP arm (polar arm): the arm direction makes an angle \(\theta\) with the x-axis, its extension is \(r\), and the hand points in the same direction as the arm. Write down the end-effector pose and compute the position for \(\theta=120^\circ,\ r=0.8\).`, q: R`平面 RP 臂（极坐标臂）：手臂方向与 x 轴夹角 \(\theta\)，伸长 \(r\)，手与手臂同向。写出末端位姿，并求 \(\theta=120^\circ,\ r=0.8\) 时的位置。`, s: [R`位置就是极坐标：\(x=r\cos\theta,\ y=r\sin\theta\)，朝向 \(\phi=\theta\)`, R`\(x=0.8\times(-0.5)=-0.4\)`, R`\(y=0.8\times0.866=0.693\)`], a: R`\(\begin{bmatrix}c\theta&-s\theta&r\,c\theta\\s\theta&c\theta&r\,s\theta\\0&0&1\end{bmatrix}\)；位置 \((-0.40,\ 0.69)\)` },
      { en: R`Spatial 3R arm with the table \((0,0,h,\theta_1)\), \((90^\circ,0,0,\theta_2)\), \((0,l_2,0,\theta_3)\), \((0,l_3,0,0)\), where \(h=0.4,\ l_2=0.5,\ l_3=0.4\). Compute the end-effector position for \(\theta=(180^\circ,\ 90^\circ,\ -90^\circ)\).`, q: R`空间 3R：表为 \((0,0,h,\theta_1)\)、\((90^\circ,0,0,\theta_2)\)、\((0,l_2,0,\theta_3)\)、\((0,l_3,0,0)\)，\(h=0.4,\ l_2=0.5,\ l_3=0.4\)。求 \(\theta=(180^\circ,\ 90^\circ,\ -90^\circ)\) 时的末端位置。`, s: [R`\(\theta_2+\theta_3=0^\circ\)`, R`\(r=0.5\cos90^\circ+0.4\cos0^\circ=0.4\)`, R`\(z=0.4+0.5\sin90^\circ+0.4\sin0^\circ=0.9\)`, R`\(x=0.4\cos180^\circ=-0.4,\ y=0\)`], a: R`\((-0.4,\ 0,\ 0.9)\)` },
      { en: R`2R arm with \(l_1=0.4\) m. The outer radius of the workspace is required to be 0.7 m. (a) How large should \(l_2\) be? (b) What is the inner radius? (c) If the inner circle is to vanish while the outer circle stays the same, how long should each link be?`, q: R`2R 臂 \(l_1=0.4\) m。要求工作空间外圈半径 0.7 m。① \(l_2\) 取多少？② 内圈半径是多少？③ 若想让内圈消失而外圈不变，两根杆各多长？`, s: [R`① \(l_2=0.7-0.4=0.3\)`, R`② \(|0.4-0.3|=0.1\)`, R`③ 两杆等长：\(0.7/2=0.35\)`], a: R`① 0.3 m；② 0.1 m；③ 都取 0.35 m` }
    ],
    summary: [
      { t: '正运动学', d: '给关节角求末端位姿，照表连乘，答案唯一', f: R`{}^{0}_{n}\mathbf T={}^{0}_{1}\mathbf T\,{}^{1}_{2}\mathbf T\cdots{}^{n-1}_{n}\mathbf T` },
      { t: '平面 2R', d: '绝对朝向是关节角之和', f: R`x=l_1c_1+l_2c_{12},\ y=l_1s_1+l_2s_{12}` },
      { t: '空间 3R', d: '侧面图里是 2R，再绕腰转', f: R`x=r\,c_1,\ y=r\,s_1,\ r=b+l_2c_2+l_3c_{23}` },
      { t: '六轴臂', d: '前三关节定腕心，后三关节定朝向', f: R`{}^{0}_{6}\mathbf T={}^{0}_{3}\mathbf T\;{}^{3}_{6}\mathbf T` },
      { t: '三个空间', d: '电机角、关节角、末端位姿', f: R`\theta_{\text{电机}}\xrightarrow{\div N}\mathbf q\xrightarrow{\text{FK}}\mathbf x` },
      { t: '工作空间', d: '可达：至少一种朝向；灵巧：任意朝向', f: R`|l_1-l_2|\le\sqrt{x^2+y^2}\le l_1+l_2` }
    ],
    read: [
      { b: 'craig', s: '第 3 章（按索引查 "actuator space"）', t: '读正运动学例题和三种状态空间' },
      { b: 'mr', s: '第 4 章 4.1 节', t: '看另一种正运动学写法：指数积' }
    ]
  });
})();
