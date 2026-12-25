/* IN2067 第 6 章：速度与雅可比矩阵。角速度 → 逐杆传递 → J 的三种求法 → 奇异与阻尼 */
(function () {
  const { rot2, rotx, rotz, mul, rt, pt, I, fmt, seg, rad, dhc, chain, add, sub, scale, lerp, clamp, norm, cross } = LA, PI = Math.PI, L = LIB_in2067, deg = L.deg, D = LA.deg;
  const c = Math.cos, sn = Math.sin, l0 = [.5, .4], arm3 = q => chain([dhc(0, 0, .4, rad(q[0])), dhc(PI / 2, 0, 0, rad(q[1])), dhc(0, .5, 0, rad(q[2])), dhc(0, .4, 0, 0)]);
  /* 单位圆经矩阵 A 变形后的椭圆点列 */
  const ell = (A, x, y, k) => LA.range(49, i => { const a = i / 48 * 2 * PI, v = mul(A, [c(a), sn(a)]); return [x + k * v[0], y + k * v[1]]; });

  RCI.chapter(6, {
    title: '速度与雅可比矩阵', en: 'Velocities and the Jacobian',
    intro: { need: '第 4 章正运动学；第 5 章最后两步见过的"变化率表" J；叉乘会用到时再算。', goals: [R`用 \(\mathbf v=\boldsymbol\omega\times\mathbf p\) 算转动物体上一点的速度`, '从底座到末端逐杆传递角速度和线速度', '用三种办法求雅可比矩阵，并在不同参考系之间换算', '求 2R、空间 3R 的奇异位形，说出那时手臂的运动能力有什么变化', '说明奇异附近关节速度为什么暴涨，阻尼怎么缓解'] },
    steps: [
      {
        sec: 'A 转动的速度', title: '角速度是一根箭头',
        why: ['前面只问"手在哪"，焊接、涂胶还要控制手走多快。', '角速度用一根箭头就说全了：绕哪根轴、往哪边转、转多快。', '日常：旋转木马，坐外圈的比内圈的跑得快｜工业现场：砂轮边缘的线速度 = 转速 × 半径，超了会爆裂'],
        q: '一个物体在转，它上面某一点跑多快、往哪跑？',
        body: R`<b>角速度</b> \(\boldsymbol\omega\)：方向沿转轴（右手定则），长度是转速，单位 rad/s。<br>物体上一点相对转轴原点的位置是 \(\mathbf p\)，它的速度是叉乘\[\mathbf v=\boldsymbol\omega\times\mathbf p=\begin{bmatrix}\omega_yp_z-\omega_zp_y\\\omega_zp_x-\omega_xp_z\\\omega_xp_y-\omega_yp_x\end{bmatrix}\]<b>方向</b>：同时垂直于 \(\boldsymbol\omega\) 和 \(\mathbf p\)，也就是圆周的切线。<b>大小</b>：\(\omega\) 乘以点到转轴的<b>垂直</b>距离。顺着轴的那部分 \(\mathbf p\) 不起作用。`,
        bodyS: '旋转木马上，坐得越靠外，风吹得越大，因为同样转一圈，外圈要跑更远。坐在正中心的柱子上，就算转得再快也在原地。<br>金箭头是转轴，红箭头是这一点此刻往哪飞。把点往外拖，红箭头变长；只抬高它，红箭头不变。',
        one: R`\(\mathbf v=\boldsymbol\omega\times\mathbf p\)：切线方向，离轴越远越快。`, next: '一个转动装在另一个转动上，总的角速度是多少？',
        ex: { q: R`\(\boldsymbol\omega=(0,0,2)\) rad/s，\(\mathbf p=(0.3,\,0.4,\,0)\) m，求 \(\mathbf v\)。`, s: [R`第 1 行：\(0\times0-2\times0.4=-0.8\)`, R`第 2 行：\(2\times0.3-0\times0=0.6\)`, R`大小：\(\sqrt{0.64+0.36}=1.0\)，正好是 \(2\times0.5\)`], a: R`\(\mathbf v=(-0.8,\ 0.6,\ 0)\) m/s` },
        mis: R`写成 \(\mathbf p\times\boldsymbol\omega\)——叉乘交换顺序会反号，速度方向正好反过来。`,
        hard: R`由第 1 章：\({}^{0}\mathbf p=\mathbf R\,\mathbf p_b\)，\(\mathbf p_b\) 固定在物体上。对时间求导 \({}^{0}\dot{\mathbf p}=\dot{\mathbf R}\,\mathbf p_b=\dot{\mathbf R}\mathbf R^{\top}\,{}^{0}\mathbf p\)。对 \(\mathbf R\mathbf R^{\top}=\mathbf I\) 求导得 \(\dot{\mathbf R}\mathbf R^{\top}+(\dot{\mathbf R}\mathbf R^{\top})^{\top}=\mathbf 0\)，所以 \(\dot{\mathbf R}\mathbf R^{\top}\) 是反对称矩阵，正好可以写成 \([\boldsymbol\omega]_\times\)。于是 \(\dot{\mathbf p}=[\boldsymbol\omega]_\times\mathbf p=\boldsymbol\omega\times\mathbf p\)。`,
        scene: '3d', cam: { target: [0, 0, .45], r: 3.9, th: -1, ph: .5 },
        knobs: [{ k: 'w', label: R`\(\omega\)（rad/s）`, min: -2, max: 2, step: .1, val: 1 }, { k: 'r', label: '离轴距离', min: 0, max: 1, step: .05, val: .7 }, { k: 'h', label: '高度', min: 0, max: .9, step: .05, val: .5 }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.g = w.group(); w.cyl([0, 0, -.04], [0, 0, .04], 1.05, { c: 'sky', op: .55, in: s.g }); w.box([.55, 0, .05], [.9, .05, .03], { c: 'blue', in: s.g }); w.cyl([0, 0, 0], [0, 0, 1.2], .025, { c: 'gray' }); s.om = w.arrow([0, 0, 0], [0, 0, 1], { c: 'gold', r: .035 }); s.lo = w.label('w', R`\(\boldsymbol\omega\)`, [0, 0, 0], 'gold'); s.p = w.sphere([0, 0, 0], .06, { c: 'blue' }); s.ap = w.arrow([0, 0, 0], [1, 0, 0], { c: 'blue', r: .014 }); s.v = w.arrow([0, 0, 0], [1, 0, 0], { c: 'red', r: .028 }); s.lv = w.label('v', R`\(\mathbf v\)`, [0, 0, 0], 'red'); s.lp = w.label('p', R`\(\mathbf p\)`, [0, 0, 0], 'blue'); s.post = w.cyl([0, 0, 0], [0, 0, 1], .014, { c: 'gray' }); s.ring = w.line(LA.range(49, () => [0, 0, 0]), { c: 'mut' }); s.a = -.6; },
        tick(w, s, t, dt) { s.a += s.w * dt; const P = [s.r * c(s.a), s.r * sn(s.a), s.h], v = cross([0, 0, s.w], P), o = [0, 0, 1.2]; s.g.set(rt(rotz(s.a), [0, 0, 0])); s.p.at(P); s.ap.set([0, 0, 0], P); s.lp.at(scale(P, .5)); s.post.set([P[0], P[1], 0], P); s.om.set(o, add(o, [0, 0, s.w * .35 || .001])); s.lo.at(add(o, [0, 0, s.w * .35 + (s.w < 0 ? -.12 : .08)])); s.v.set(P, add(P, v, .6)); s.lv.at(add(P, v, .7)).show(norm(v) > .05); s.ring.set(LA.range(49, i => [s.r * c(i / 48 * 2 * PI), s.r * sn(i / 48 * 2 * PI), s.h])); s.vv = v; },
        info: s => s.vv ? `速度大小 = |ω| × 离轴距离 = ${fmt(Math.abs(s.w), 1)} × ${fmt(s.r)} = <b class="no">${fmt(norm(s.vv))}</b> m/s` : ''
      },
      {
        sec: 'A 转动的速度', title: '转动套着转动：角速度怎么合',
        g: { q: R`转台绕竖轴以 1 rad/s 转，转台上的手臂同时绕水平轴以 1 rad/s 抬起。手臂总的角速度大小是多少？`, o: ['2 rad/s，直接加起来', R`\(\sqrt2\) rad/s，按箭头相加`, '1 rad/s，取大的那个'], a: 1, why: R`角速度是箭头，要首尾相接地加。两根互相垂直、长度都是 1，合起来是 \(\sqrt{1+1}\approx1.41\)，方向在两者中间。` },
        why: ['机械臂上每个关节都装在前一个关节上，末端的转动是层层叠加的。', '末端的角速度，要从底座一节一节合到末端。', '日常：坐在旋转木马上，同时转动自己的头｜工业现场：摄像云台一边水平转一边俯仰'],
        q: '前面的关节在转，后面的关节也在转，怎么合起来？',
        body: R`第 1 章说过，有限大的转角不能随便相加。但<b>角速度</b>是无穷小转角除以时间，可以直接当向量相加：\[\boldsymbol\omega_{i+1}=\boldsymbol\omega_i+\dot\theta_{i+1}\hat{\mathbf z}_{i+1}\]前提是用<b>同一个坐标系</b>来写。习惯上写在各自的连杆坐标系里，所以先乘一个旋转矩阵：\[{}^{i+1}\boldsymbol\omega_{i+1}={}^{i+1}_{i}\mathbf R\;{}^{i}\boldsymbol\omega_i+\dot\theta_{i+1}\,\hat{\mathbf z}\]\(\hat{\mathbf z}=(0,0,1)^{\top}\)。移动关节不带来转动，后一项为 0。平面臂所有轴平行，角速度就是数字相加：\(\dot\theta_1+\dot\theta_2\)。`,
        bodyS: '转椅在转，你坐在椅子上又低头。旁人看你的脑袋，同时在做两种转动。把两根转轴箭头首尾接起来，得到的<b>紫色箭头</b>就是此刻脑袋真正绕着转的那根轴。<br>调两个转速，看紫箭头偏向转得快的那一边。',
        one: '角速度是向量：同一坐标系里，一节一节相加。', next: '角速度传过去了，线速度呢？',
        scene: '3d', cam: { target: [.15, 0, .55], r: 3.5, th: -1, ph: .35 },
        knobs: [{ k: 'a', label: R`腰 \(\dot\theta_1\)`, min: -1.5, max: 1.5, step: .1, val: 1 }, { k: 'b', label: R`肩 \(\dot\theta_2\)`, min: -1.5, max: 1.5, step: .1, val: 1 }],
        build(w, s) { w.ground({ size: 3, step: .5 }); s.arm = w.arm([I(4), I(4), I(4)], { r: .07, joints: [0, 1] }); s.w1 = w.arrow([0, 0, 0], [0, 0, 1], { c: 'gold', r: .024 }); s.w2 = w.arrow([0, 0, 0], [0, 0, 1], { c: 'teal', r: .024 }); s.ws = w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .032 }); s.g1 = w.line([[0, 0, 0], [0, 0, 1]], { c: 'mut', dash: true }); s.l1 = w.label('1', R`\(\dot\theta_1\hat{\mathbf z}_1\)`, [0, 0, 0], 'gold'); s.l2 = w.label('2', R`\(\dot\theta_2\hat{\mathbf z}_2\)`, [0, 0, 0], 'dim'); s.l3 = w.label('3', R`\(\boldsymbol\omega_2\)`, [0, 0, 0], 'dark'); s.q = [0, .3]; },
        tick(w, s, t, dt) { if (!s.locked) { s.q[0] += s.a * dt * .7; s.q[1] += s.b * dt * .7; } const T = chain([dhc(0, 0, .55, s.q[0]), dhc(PI / 2, 0, 0, s.q[1]), dhc(0, .75, 0, 0)]); s.arm.set([T[0], T[2], T[3]]); const o = LA.t(T[2]), A = [0, 0, s.a], z = [T[2][0][2], T[2][1][2], T[2][2][2]], B = scale(z, s.b), k = .55, W = add(A, B), lk = !s.locked, e = [1e-7, 0, 0]; s.w1.set(o, add(add(o, A, k), e)); s.w2.set(o, add(add(o, B, k), e)); s.ws.set(o, add(add(o, W, k), e)).show(lk && norm(W) > .05); s.g1.set([add(o, A, k), add(o, W, k), add(o, B, k)]).show(lk); s.l1.at(add(o, A, k * 1.15)).show(Math.abs(s.a) > .05); s.l2.at(add(o, B, k * 1.15)).show(Math.abs(s.b) > .05); s.l3.at(add(o, W, k * 1.12)).show(lk && Math.abs(s.a) > .05 && Math.abs(s.b) > .05); s.W = W; },
        info: s => s.W ? `\\(\\|\\boldsymbol\\omega_2\\|=\\sqrt{${fmt(s.a, 1).replace('−', '-')}^2+${fmt(s.b, 1).replace('−', '-')}^2}\\) = <b>${fmt(norm(s.W))}</b> rad/s（两根轴互相垂直）` : ''
      },
      {
        sec: 'B 逐杆传递', title: '线速度：前一节的 + 自己甩出来的',
        q: '手肘在动，前臂又在转，手的速度是多少？',
        why: ['手的速度有两个来源：手肘把它带走，前臂转动又把它甩出去。', '从底座开始逐杆往外传，每一节只算一次叉乘和一次加法。', '日常：甩鞭子，手腕动一点，鞭梢飞快｜工业现场：控制器在线估计末端速度，限制它不超过安全值'],
        body: R`第 \(i+1\) 个关节的原点固定在连杆 \(i\) 上，相对 \(\{i\}\) 的位置是 \({}^{i}\mathbf p_{i+1}\)（就是 DH 矩阵的平移部分）。它的速度 = 连杆 \(i\) 原点的速度 + 连杆 \(i\) 转动甩出来的速度：\[{}^{i+1}\mathbf v_{i+1}={}^{i+1}_{i}\mathbf R\left({}^{i}\mathbf v_i+{}^{i}\boldsymbol\omega_i\times{}^{i}\mathbf p_{i+1}\right)\]移动关节再加一项 \(\dot d_{i+1}\hat{\mathbf z}\)。底座不动，从 \(\boldsymbol\omega_0=\mathbf 0,\ \mathbf v_0=\mathbf 0\) 开始。<br>注意用的是 \(\boldsymbol\omega_i\)（<b>前一节</b>的角速度），因为这个关节装在前一节的末端。`,
        bodyS: '一个人站在行驶的卡车上抡绳子。绳头的速度 = 卡车的速度（<b>绿</b>）+ 抡出来的速度（<b>橙</b>）。<br>手臂也这样：绿箭头是手肘把手带走的速度，橙箭头是前臂自己转出来的速度，接起来的红箭头才是手真正的速度。',
        one: '每一节：前一节的速度 + 叉乘项，再换到自己的坐标系。', next: '拿 2R 臂完整走一遍，看看能得到什么规律。',
        mis: R`前臂的角速度只写 \(\dot\theta_2\)——上臂也带着它转，应当是 \(\dot\theta_1+\dot\theta_2\)。`,
        scene: '2d', view: { x: [-.55, 1.15], y: [-.35, 1.05] },
        knobs: [{ k: 'a', label: R`肩速度 \(\dot\theta_1\)`, min: -2, max: 2, step: .1, val: 1 }, { k: 'b', label: R`肘速度 \(\dot\theta_2\)`, min: -2, max: 2, step: .1, val: 1 }, { k: 'q2', label: R`\(\theta_2\)`, min: -150, max: 150, step: 1, val: 60, fmt: deg }],
        draw(g, s, t) {
          const q = [rad(25), rad(s.q2)], P = L.fk(q, l0), r = sub(P[2], P[1]), w2 = s.a + s.b, k = .42, v2 = [-s.a * P[1][1], s.a * P[1][0]], vr = [-w2 * r[1], w2 * r[0]], v = add(v2, vr), u = seg(t, .3, 1.2), z = seg(t, 1.5, 2.4); s.v = [v2, vr, v];
          L.arm(g, q, l0, { c: ['blue', 'teal'], w: 14 }); const A = (p, d, col, lab, o = {}) => { if (norm(d) > .02) g.arrow(...p, p[0] + d[0] * k, p[1] + d[1] * k, { c: col, w: 5, label: lab, ...o }); }; A(P[1], scale(v2, u), 'green', u > .9 ? '手肘速度' : ''); if (z > 0) { A(P[2], v2, 'green', '', { a: .6 }); A(add(P[2], v2, k), scale(vr, z), 'orange', z > .9 ? '前臂甩出' : '', { lk: .85, lo: 16 }); if (z > .95) A(P[2], v, 'red', '合成', { lk: .55, lo: -18 }); }
        },
        info: s => s.v ? `手肘带走 ${fmt(norm(s.v[0]))}，前臂甩出 (θ̇₁+θ̇₂)·l₂ = ${fmt(norm(s.v[1]))}，合成 <b class="no">${fmt(norm(s.v[2]))}</b> m/s（箭头要按方向相加）` : ''
      },
      {
        sec: 'B 逐杆传递', title: '2R 臂从底座走到末端',
        why: ['公式只有两行，亲手走一遍才不会漏掉转换坐标系。', '走完会发现：结果总能写成"矩阵 × 关节速度"，这个矩阵就是雅可比。', '日常：接力赛，一棒交给下一棒｜工业现场：动力学计算的第一趟就是这样从底座往外算，第 8 章会再用一次'],
        q: '把 2R 臂的末端速度完整算出来，长什么样？',
        body: R`<b>杆 1</b>：\({}^{1}\boldsymbol\omega_1=(0,0,\dot\theta_1)\)，\({}^{1}\mathbf v_1=\mathbf 0\)<br><b>杆 2</b>：\({}^{2}\boldsymbol\omega_2=(0,0,\dot\theta_1+\dot\theta_2)\)。关节 2 的速度在 {1} 里是 \((0,\,l_1\dot\theta_1)\)，乘 \({}^{2}_{1}\mathbf R\) 换到 {2}：\((l_1s_2\dot\theta_1,\ l_1c_2\dot\theta_1)\)<br><b>末端</b>（{3} 与 {2} 同向）：再加 \((0,\ l_2(\dot\theta_1+\dot\theta_2))\)\[{}^{3}\mathbf v=\begin{bmatrix}l_1s_2\dot\theta_1\\l_1c_2\dot\theta_1+l_2(\dot\theta_1+\dot\theta_2)\end{bmatrix}=\begin{bmatrix}l_1s_2&0\\l_1c_2+l_2&l_2\end{bmatrix}\begin{bmatrix}\dot\theta_1\\\dot\theta_2\end{bmatrix}\]两个分量分别是<b>顺着前臂</b>和<b>垂直前臂</b>的速度。`,
        bodyS: '接力：底座不动，把"0"交给上臂；上臂转起来，算出手肘的速度，交给前臂；前臂再加上自己甩出来的一份，交给手。<br>最后手的速度按两个方向说：<b>顺着前臂</b>有多快（红），<b>横着前臂</b>有多快（绿）。只转手肘关节时，手只会横着跑。',
        one: '末端速度 = 一个只和姿势有关的矩阵 × 关节速度。', next: '这个矩阵能不能不走这么多步，直接写出来？',
        ex: { q: R`\(l_1=0.5,\ l_2=0.4\)，\(\theta=(30^\circ,90^\circ)\)，\(\dot\theta=(1,\,2)\) rad/s。求 \({}^{3}\mathbf v\)、速度大小，以及 \({}^{0}\mathbf v\)。`, s: [R`\({}^{3}v_x=0.5\times1\times1=0.5\)`, R`\({}^{3}v_y=0+0.4\times(1+2)=1.2\)`, R`大小 \(\sqrt{0.25+1.44}=1.3\) m/s`, R`换到底座：转 \(120^\circ\)，\({}^{0}v_x=-0.5\times0.5-0.866\times1.2=-1.289\)，\({}^{0}v_y=0.866\times0.5-0.5\times1.2=-0.167\)`], a: R`\({}^{3}\mathbf v=(0.5,\,1.2)\)，\({}^{0}\mathbf v=(-1.29,\,-0.17)\)，都是 1.3 m/s` },
        scene: '2d', view: { x: [-.75, 1.15], y: [-.35, 1.2] },
        knobs: [{ k: 'a', label: R`肩速度 \(\dot\theta_1\)`, min: -2, max: 2, step: .1, val: 1 }, { k: 'b', label: R`肘速度 \(\dot\theta_2\)`, min: -2, max: 2, step: .1, val: 2 }, { k: 'q2', label: R`\(\theta_2\)`, min: -150, max: 150, step: 1, val: 90, fmt: deg }],
        draw(g, s) {
          const b = rad(s.q2), q = [rad(30), b], P = L.fk(q, l0), f = q[0] + b, k = .32, vx = .5 * sn(b) * s.a, vy = .5 * c(b) * s.a + .4 * (s.a + s.b), ex = [c(f), sn(f)], ey = [-sn(f), c(f)], p = P[2]; s.v = [vx, vy]; L.arm(g, q, l0, { c: ['blue', 'teal'], w: 14 }); g.frame(...p, f, .2, { nx: '', ny: '', w: 2, a: .5 });
          const x = add(p, ex, vx * k), y = add(p, ey, vy * k), e = add(x, ey, vy * k); if (Math.abs(vx) > .02) g.arrow(...p, ...x, { c: 'red', w: 5, label: '顺着前臂' }); if (Math.abs(vy) > .02) g.arrow(...p, ...y, { c: 'green', w: 5, label: '横着前臂' }); g.line(...x, ...e, { c: 'gray', dash: true }); g.line(...y, ...e, { c: 'gray', dash: true }); if (norm([vx, vy]) > .05) g.arrow(...p, ...e, { c: 'purple', w: 5, label: 'v' });
        },
        info: s => s.v ? `\\({}^{3}\\mathbf v=\\) (<b class="no">${fmt(s.v[0])}</b>, <b class="ok">${fmt(s.v[1])}</b>)　大小 <b>${fmt(norm(s.v))}</b> m/s` : ''
      },
      {
        sec: 'C 雅可比', title: '求法一：对正运动学求偏导',
        why: ['上一步靠逐杆传递得到矩阵，步骤多。', '已经有正运动学公式时，求偏导最快。', '日常：油门多踩一点、方向盘多打一点，各自让车偏多少｜工业现场：标定、逆解、速度控制，全都要用这个矩阵'],
        q: '有了 x、y 的公式，速度怎么直接写？',
        body: R`<b>偏导数</b>：只动一个变量、其余不动，结果变化得多快。例如 \(f=3a+b^2\)，\(\partial f/\partial a=3\)，\(\partial f/\partial b=2b\)。<br>末端位置 \(\mathbf x=\mathbf f(\mathbf q)\)，对时间求导用链式法则：\[\dot{\mathbf x}=\mathbf J(\mathbf q)\,\dot{\mathbf q},\qquad J_{ij}=\frac{\partial x_i}{\partial q_j}\]\(\mathbf J\) 叫<b>雅可比矩阵</b>（Jacobian）。对 2R：\[\mathbf J=\begin{bmatrix}-l_1s_1-l_2s_{12}&-l_2s_{12}\\l_1c_1+l_2c_{12}&l_2c_{12}\end{bmatrix}\]<b>第 j 列 = 只有关节 j 以 1 rad/s 转时，末端的速度</b>。姿势一变，J 就变。`,
        bodyS: '两个旋钮控制同一只手。只拧<b>第一个</b>，手往哪跑、跑多快？记成一根红箭头。只拧<b>第二个</b>呢？记成绿箭头。两根箭头并排放，就是这张表。<br>虚线弧是手真正会走的路。箭头只在<b>此刻</b>准，拧多了，弧线就和箭头分开了。',
        one: 'J 的第 j 列：关节 j 单独转动时末端的速度。', next: '空间机械臂的公式很长，求导太累，有没有更快的写法？',
        mis: 'J 是常数，算一次就够——它随姿势变化，每个控制周期都要重算。',
        ex: { q: R`上一步的臂（\(l=(0.5,0.4)\)，\(\theta=(30^\circ,90^\circ)\)），写出 \({}^{0}\mathbf J\) 并验证 \(\dot\theta=(1,2)\) 的结果。`, s: [R`\(s_1=0.5,\ c_1=0.866,\ s_{12}=0.866,\ c_{12}=-0.5\)`, R`\(\mathbf J=\begin{bmatrix}-0.596&-0.346\\0.233&-0.200\end{bmatrix}\)`, R`\(\mathbf J\dot{\mathbf q}=(-0.596-0.693,\ 0.233-0.400)\)`], a: R`\((-1.289,\ -0.167)\)，和逐杆传递一致` },
        scene: '2d', view: { x: [-.7, 1.15], y: [-.35, 1.15] },
        knobs: [{ k: 'q1', label: R`\(\theta_1\)`, min: 0, max: 120, step: 1, val: 35, fmt: deg }, { k: 'q2', label: R`\(\theta_2\)`, min: -140, max: 140, step: 1, val: 65, fmt: deg }, { type: 'chips', k: 'm', label: '单独转', opts: [[0, '关节 1'], [1, '关节 2']], val: 0 }],
        draw(g, s, t) {
          const q = [rad(s.q1), rad(s.q2)], J = L.jac(q, l0), P = L.fk(q, l0), p = P[2], k = .55, u = .75 * Math.sin(t * 1.3) ** 2, q2 = q.slice(); q2[s.m] += u; s.J = J; const A = LA.range(31, i => { const z = q.slice(); z[s.m] += -.3 + 1.2 * i / 30; return L.fk(z, l0)[2]; });
          g.path(A, { c: ['red', 'green'][s.m], dash: true, w: 2 }); L.arm(g, q, l0, { a: .3, w: 12 }); L.arm(g, q2, l0, { c: ['blue', 'teal'], w: 13, a: .9, base: false }); g.dot(...P[s.m], { r: 14, c: 'yellow', fill: 'none', ring: 'yellow', w: 4 }); [0, 1].forEach(j => g.arrow(...p, p[0] + J[0][j] * k, p[1] + J[1][j] * k, { c: ['red', 'green'][j], w: j === s.m ? 6 : 3, a: j === s.m ? 1 : .45, label: `第 ${j + 1} 列` }));
        },
        info: s => s.J ? `\\(\\mathbf J=\\begin{bmatrix}\\textcolor{red}{${fmt(s.J[0][0]).replace('−', '-')}}&\\textcolor{green}{${fmt(s.J[0][1]).replace('−', '-')}}\\\\\\textcolor{red}{${fmt(s.J[1][0]).replace('−', '-')}}&\\textcolor{green}{${fmt(s.J[1][1]).replace('−', '-')}}\\end{bmatrix}\\)` : ''
      },
      {
        sec: 'C 雅可比', title: '求法二：看图写列，z × 力臂',
        q: '空间机械臂不想求导，怎么一眼写出 J？',
        why: ['六轴臂的 x、y、z 公式有几十项，求导又长又易错。', '每一列只需要"转轴方向"和"从轴到手的箭头"，都能从正运动学里直接读。', '日常：门把手离合页越远，推开时划过的弧越长｜工业现场：机器人软件库算雅可比，用的就是这个办法'],
        body: R`只有关节 i 转时，它后面的手臂像一整块刚体绕 \(\hat{\mathbf z}_i\) 转，直接套 \(\mathbf v=\boldsymbol\omega\times\mathbf p\)。所以第 i 列（上三个数是线速度，下三个数是角速度）：\[\text{转动：}\begin{bmatrix}\hat{\mathbf z}_i\times(\mathbf p_e-\mathbf p_i)\\\hat{\mathbf z}_i\end{bmatrix}\qquad\text{移动：}\begin{bmatrix}\hat{\mathbf z}_i\\\mathbf 0\end{bmatrix}\]全部用底座坐标系写。\(\hat{\mathbf z}_i\) 是 \({}^{0}_{i}\mathbf T\) 的第 3 列，\(\mathbf p_i\) 是第 4 列，\(\mathbf p_e\) 是末端位置。正运动学算完，J 就是顺手的事。`,
        bodyS: '想知道某个关节单独转时手往哪飞，把它<b>后面所有部分当成一扇门</b>：转轴是合页，手是门把手。门把手飞出去的方向，垂直于合页，也垂直于"合页到把手"的连线。<br>选不同的关节，看金色的合页、紫色的力臂和红色的速度。',
        one: R`转动关节的列：\(\hat{\mathbf z}_i\times\) 从轴到手的箭头。`, next: '同一个速度，换个坐标系来写，J 会变成什么？',
        ex: { q: R`空间 3R，\(h=0.4,\ b=0,\ l_2=0.5,\ l_3=0.4\)，\(\theta=(0^\circ,0^\circ,90^\circ)\)。求线速度部分的 J。`, s: [R`手在 \(\mathbf p_e=(0.5,0,0.8)\)；肩 \((0,0,0.4)\)，肘 \((0.5,0,0.4)\)`, R`\(\hat{\mathbf z}_1=(0,0,1)\)，\(\hat{\mathbf z}_2=\hat{\mathbf z}_3=(0,-1,0)\)`, R`第 1 列：\((0,0,1)\times(0.5,0,0.8)=(0,\ 0.5,\ 0)\)`, R`第 2 列：\((0,-1,0)\times(0.5,0,0.4)=(-0.4,\ 0,\ 0.5)\)`, R`第 3 列：\((0,-1,0)\times(0,0,0.4)=(-0.4,\ 0,\ 0)\)`], a: R`\(\begin{bmatrix}0&-0.4&-0.4\\0.5&0&0\\0&0.5&0\end{bmatrix}\)` },
        note: '第三种求法就是上一节的逐杆传递：把关节速度全当字母，走到末端，再把系数收集成矩阵。三种办法结果相同。',
        scene: '3d', cam: { target: [.25, 0, .5], r: 3, th: -1.05, ph: .38 },
        knobs: [{ type: 'chips', k: 'j', label: '哪个关节在转', opts: [[1, '1 腰'], [2, '2 肩'], [3, '3 肘']], val: 2 }, { k: 'q2', label: R`\(\theta_2\)`, min: 0, max: 120, step: 1, val: 50, fmt: deg }, { k: 'q3', label: R`\(\theta_3\)`, min: -130, max: 130, step: 1, val: -60, fmt: deg }],
        build(w, s) { w.ground({ size: 2.5, step: .25 }); s.arm = w.arm(arm3([0, 0, 0]), { r: .05, joints: [1, 2, 3] }); s.gh = w.arm(arm3([0, 0, 0]), { r: .035, joints: [1, 2, 3], op: .22, base: false }); s.z = w.arrow([0, 0, 0], [0, 0, 1], { c: 'gold', r: .02 }); s.r = w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .014 }); s.v = w.arrow([0, 0, 0], [0, 0, 1], { c: 'red', r: .024 }); s.lz = w.label('z', '', [0, 0, 0], 'gold'); s.lr = w.label('r', '力臂', [0, 0, 0], 'dark'); s.lv = w.label('v', '', [0, 0, 0], 'red'); },
        tick(w, s, t) { const q = [15, s.q2, s.q3], T = arm3(q), e = LA.t(T[4]), G = L.jacG(T, 3, e), i = s.j, Q = T[i], z = [Q[0][2], Q[1][2], Q[2][2]], p = LA.t(Q), v = G.slice(0, 3).map(r => r[i - 1]), q2 = q.slice(); q2[i - 1] += 28 * Math.sin(t * 1.5) ** 2; s.col = G.map(r => r[i - 1]); s.arm.set(T); s.gh.set(arm3(q2)); s.z.set(add(p, z, -.3), add(p, z, .34)); s.lz.set(`\\(\\hat{\\mathbf z}_${i}\\)`).at(add(p, z, .4)); s.r.set(p, e); s.lr.at(lerp(p, e, .5)); s.v.set(e, add(e, v, .6)); s.lv.set(`第 ${i} 列`).at(add(e, v, .68)); },
        info: s => s.col ? `第 ${s.j} 列 = (<b class="no">${s.col.slice(0, 3).map(v => fmt(v)).join(', ')}</b> ｜ ${s.col.slice(3).map(v => fmt(v)).join(', ')})<br>前三个是线速度，后三个是角速度` : ''
      },
      {
        sec: 'C 雅可比', title: '换参考系：左边乘一个旋转',
        q: R`\({}^{3}\mathbf J\) 和 \({}^{0}\mathbf J\) 长得不一样，哪个对？`,
        why: ['逐杆传递得到的 J 用末端坐标系写，求偏导得到的用底座坐标系写。', '两个都对，差一个旋转矩阵。哪个方便用哪个。', '日常：同一阵风，气象台说"东北风"，骑车的人说"迎面来的"｜工业现场：力传感器装在手上，用末端坐标系的 J 更顺手'],
        body: R`速度是方向类的量，换坐标系只需旋转（第 2 章：方向补 0）：\[{}^{0}\mathbf v={}^{0}_{3}\mathbf R\;{}^{3}\mathbf v\ \Rightarrow\ {}^{0}\mathbf J={}^{0}_{3}\mathbf R\;{}^{3}\mathbf J\]若 J 有 6 行，上三行和下三行各乘一个 \(\mathbf R\)。<br>旋转矩阵行列式为 1，所以 \(\det{}^{0}\mathbf J=\det{}^{3}\mathbf J\)：<b>奇不奇异，和用哪个坐标系写无关</b>。2R 的 \({}^{3}\mathbf J\) 是下三角，行列式一眼看出：\(l_1s_2\cdot l_2=l_1l_2s_2\)。算行列式时，专挑最简单的那个来算。`,
        bodyS: '手的速度就是那一根紫箭头，它不会因为你怎么描述而改变。<b>站在地上</b>的人按东西南北来拆它，<b>骑在前臂上</b>的人按"顺着我、横着我"来拆它。<br>两组数字不同，箭头还是那一根，长度也相等。',
        one: R`\({}^{0}\mathbf J={}^{0}_{3}\mathbf R\,{}^{3}\mathbf J\)，行列式不变。`, next: '行列式等于 0 的时候，会发生什么？',
        ex: { q: R`\(l=(0.5,0.4)\)，\(\theta=(30^\circ,90^\circ)\)。用 \({}^{3}\mathbf J\) 和 \({}^{0}\mathbf J\) 分别求行列式。`, s: [R`\({}^{3}\mathbf J=\begin{bmatrix}0.5&0\\0.4&0.4\end{bmatrix}\)，\(\det=0.2\)`, R`\({}^{0}\mathbf J\)：\((-0.596)(-0.2)-(-0.346)(0.233)=0.119+0.081\)`], a: R`都是 0.2，也等于 \(l_1l_2s_2=0.5\times0.4\times1\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'q1', label: R`\(\theta_1\)`, min: 0, max: 120, step: 1, val: 30, fmt: deg }, { k: 'q2', label: R`\(\theta_2\)`, min: -150, max: 150, step: 1, val: 90, fmt: deg }],
        draw(g, s) {
          const q = [rad(s.q1), rad(s.q2)], f = q[0] + q[1], P = L.fk(q, l0), v = mul(L.jac(q, l0), [1, 1]), e = P[2], k = .38, u = mul(LA.T(rot2(f)), v); s.r = [v, u, LA.det(L.jac(q, l0))];
          [[0, .49, '站在底座上看', 0], [.51, 1, '骑在前臂上看', f]].forEach(([a, b, n, th], i) => { const p = g.panel(a, .02, b, .86, { title: n, x: [-.75, 1.05], y: [-.45, 1.15], free: false }); L.arm(p, q, l0, { w: 10, a: .4 }); const X = [c(th), sn(th)], Y = [-sn(th), c(th)], w = i ? u : v, E = add(e, v, k), F = add(e, X, w[0] * k); p.line(...e, ...F, { c: 'red', w: 4 }); p.line(...F, ...E, { c: 'green', w: 4 }); p.arrow(...e, ...E, { c: 'purple', w: 5 }); p.text(.15, -.42, `x 分量 ${fmt(w[0])}`, { c: 'red', bold: 1 }); p.text(.15, -.6, `y 分量 ${fmt(w[1])}`, { c: 'green', bold: 1 }); p.frame(...(i ? e : [0, 0]), th, .22, { nx: '', ny: '', w: 2.5 }); });
        },
        info: s => s.r ? `\\(\\dot\\theta=(1,1)\\)：底座里 (${s.r[0].map(v => fmt(v)).join(', ')})，前臂里 (${s.r[1].map(v => fmt(v)).join(', ')})<br>长度都是 ${fmt(norm(s.r[0]))}，\\(\\det\\mathbf J=l_1l_2s_2\\) = <b>${fmt(s.r[2], 3)}</b>` : ''
      },
      {
        sec: 'D 奇异', title: '奇异位形：行列式等于 0 时',
        g: { q: '2R 臂完全伸直（θ₂ = 0）的那一瞬间，两个关节怎么转，手都没法往哪个方向移动？', o: ['垂直手臂的方向', '沿着手臂的方向', '哪个方向都能动'], a: 1, why: '伸直时，两个关节都只能让手绕圈，速度都垂直于手臂。沿手臂往外伸不出去，往里缩的那一瞬间速度也是 0。两列平行，少了一个方向。' },
        why: ['J 的两列本来指向两个方向，合起来能凑出任意速度。', '两列一旦平行，J 就不可逆了。', '日常：胳膊伸直和弯着，使起劲来感觉不一样｜工业现场：示教时机器人忽然报"奇异点"停机，多半就是伸直了或手腕对齐了'],
        q: R`\(\det\mathbf J=0\) 时，手臂出了什么事？`,
        body: R`画面里的<b>速度椭圆</b>：关节速度取遍单位圆 \(\|\dot{\mathbf q}\|=1\)，末端速度就画出一个椭圆。椭圆越扁，越难往短轴方向动。<br><b>奇异位形</b>（singularity）：J 不满秩，椭圆压成一条线。对 2R：\[\det\mathbf J=l_1l_2\sin\theta_2=0\ \Rightarrow\ \theta_2=0\ \text{或}\ 180^\circ\]即<b>伸直</b>或<b>折叠</b>，都在工作空间的边界上，叫<b>边界奇异</b>。另一类<b>内部奇异</b>由两根以上的轴对齐造成，在工作空间内部也会遇到。`,
        bodyS: '椭圆是手此刻"能往各个方向跑多快"的示意图。手臂弯着时，椭圆胖乎乎，往哪都能动。<br>慢慢伸直，椭圆越来越扁，最后压成<b>一条线</b>：只能左右晃，往前伸是一点都动不了。拖 θ₂ 到 0 看看，再拖到 180°。',
        one: R`\(\det\mathbf J=0\)：两列平行，丢掉一个可动的方向。`, next: '正好奇异很少见，那"差一点奇异"会不会也有麻烦？',
        mis: '奇异就是手臂卡死，再也动不了——其余方向照样能动，换个姿势就恢复；丢掉的只是那一个方向。',
        ex: { q: R`空间 3R 上一例的 J，何时奇异？\(\det\mathbf J=-l_2l_3\sin\theta_3\,(l_2c_2+l_3c_{23})\)（取 \(b=0\)）。`, s: [R`\(\sin\theta_3=0\)：肘伸直或折叠（边界奇异）`, R`\(l_2c_2+l_3c_{23}=0\)：手正好在腰轴上（内部奇异）`, R`代入上例 \(\theta=(0,0,90^\circ)\)：\(-0.5\times0.4\times1\times0.5=-0.1\)，不奇异`], a: '肘伸直 / 折叠，或手落在腰轴正上方' },
        scene: '2d', view: { x: [-.9, 1.5], y: [-.6, 1.35] },
        knobs: [{ k: 'q2', label: R`\(\theta_2\)`, min: 0, max: 180, step: 1, val: 75, fmt: deg }, { k: 'q1', label: R`\(\theta_1\)`, min: 0, max: 90, step: 1, val: 30, fmt: deg }],
        draw(g, s, t) {
          const q = s.locked ? [rad(30), 0] : [rad(s.q1), rad(s.q2)], J = L.jac(q, l0), e = L.fk(q, l0)[2], k = .5; L.arm(g, q, l0, { c: ['blue', 'teal'], w: 14 }); s.J = J; if (s.locked) return; g.path(ell(J, ...e, k), { close: true, fill: 'purple', fa: .14, c: 'purple', w: 3 }); [0, 1].forEach(j => g.arrow(...e, e[0] + J[0][j] * k, e[1] + J[1][j] * k, { c: ['red', 'green'][j], w: 4, label: `第 ${j + 1} 列`, fs: 12 }));
          const a = t * 1.4, v = mul(J, [c(a), sn(a)]); g.dot(e[0] + v[0] * k, e[1] + v[1] * k, { r: 5, c: 'purple', ring: 'white' }); const { U, S } = LA.svd(J), m = [U[0][1], U[1][1]]; if (S[1] < .06) { g.line(...add(e, m, -.4), ...add(e, m, .4), { c: 'red', dash: true, w: 2.5 }); g.text(...add(e, m, .46), '这个方向动不了', { c: 'red', bold: 1 }); }
        },
        info(s) { if (!s.J) return ''; const S = LA.svd(s.J).S, d = Math.abs(LA.det(s.J)); return `\\(\\det\\mathbf J=l_1l_2\\sin\\theta_2\\) = <b class="${d < .02 ? 'no' : 'ok'}">${fmt(d, 3)}</b>　椭圆半轴：${fmt(S[0])} 和 ${fmt(S[1])}`; }
      },
      {
        sec: 'D 奇异', title: '快到奇异时，关节速度暴涨',
        why: ['给定手的速度，反求关节速度要用逆矩阵，分母里有 sin θ₂。', 'θ₂ 接近 0，分母接近 0，关节就要转得飞快。', '日常：手电筒照远处墙面，手腕慢慢匀速转，光斑到远处突然跑得飞快｜工业现场：直线运动指令经过奇异附近，控制器会报关节超速并急停'],
        q: '手匀速走直线，快到边界时关节会怎样？',
        body: R`反过来用 J：\(\dot{\mathbf q}=\mathbf J^{-1}\mathbf v\)。2R 的结果：\[\dot\theta_1=\frac{c_{12}v_x+s_{12}v_y}{l_1s_2}\]分母是 \(l_1\sin\theta_2\)。手以 0.1 m/s 顺着前臂方向移动，\(l_1=0.5\) 时：<br>\(\theta_2=30^\circ\)：\(\dot\theta_1=0.4\) rad/s；\(\theta_2=5^\circ\)：2.3 rad/s；\(\theta_2=1^\circ\)：<b>11.5</b> rad/s。<br>画面：手沿水平线匀速往外走，下面的曲线是两个关节的速度。越靠近边界，曲线越陡，到边界处趋于无穷。`,
        bodyS: '手沿着一条直线匀速往外走。前半程关节慢悠悠；快伸直的时候，手多往外走一毫米，关节都要多转一大截，因为伸直的手臂"横着动容易，往外伸难"。<br>看下面两条曲线，最后几乎竖起来了，电机根本跟不上。',
        one: R`\(\dot{\mathbf q}=\mathbf J^{-1}\mathbf v\)，越接近奇异，关节速度越大。`, next: '不想超速，又不想停下，怎么办？',
        hard: R`2×2 矩阵的逆：\(\begin{bmatrix}a&b\\c&d\end{bmatrix}^{-1}=\dfrac{1}{ad-bc}\begin{bmatrix}d&-b\\-c&a\end{bmatrix}\)。代入 \({}^{0}\mathbf J\)：\[\mathbf J^{-1}=\frac{1}{l_1l_2s_2}\begin{bmatrix}l_2c_{12}&l_2s_{12}\\-l_1c_1-l_2c_{12}&-l_1s_1-l_2s_{12}\end{bmatrix}\]第 1 行乘 \(\mathbf v\)，约掉 \(l_2\)，就是正文里的式子。`,
        ex: { q: R`\(l_1=l_2=1\)，\(\theta=(0^\circ,90^\circ)\)，希望手以 \((0,\,1)\) m/s 运动。求关节速度。`, s: [R`\(\mathbf J=\begin{bmatrix}-1&-1\\1&0\end{bmatrix}\)，\(\det=1\)`, R`第 2 行：\(\dot\theta_1=1\)`, R`第 1 行：\(-\dot\theta_1-\dot\theta_2=0\)，\(\dot\theta_2=-1\)`], a: R`\(\dot\theta=(1,\,-1)\) rad/s` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'v', label: '手的速度（m/s）', min: .05, max: .3, step: .01, val: .1 }],
        draw(g, s, t) {
          const y0 = .3, xe = Math.sqrt(.81 - y0 * y0), x0 = .15, u = clamp((t % 7) / 5.6, 0, 1), xa = x0 + (xe - .0008 - x0) * u, q = L.ik(xa, y0, l0, 1), p = g.panel(0, 0, 1, .55, { x: [-.6, 1.15], y: [-.18, .72], free: false, frame: false }); p.arc(0, 0, .9, -.2, .9, { c: 'gray', dash: true }); p.line(x0, y0, xe, y0, { c: 'purple', w: 2.5, dash: true }); L.arm(p, q, l0, { w: 12, c: ['blue', 'teal'] }); p.arrow(xa, y0, xa + s.v * .9, y0, { c: 'purple', w: 4 }); p.text(xe, y0, '工作空间边界', { c: 'mut', fs: 12, dx: 40, dy: 18 });
          const dq = x => LA.solve(L.jac(L.ik(x, y0, l0, 1), l0), [s.v, 0]) || [0, 0], X = LA.linspace(x0, xe - .0008, 220), V = X.map(dq), z = L.scope(g, 0, .6, 1, 1, { title: '关节速度（rad/s），蓝 θ̇₁，青 θ̇₂', x: [x0, .9], y: [-8, 8], xt: [.2, .4, .6, .8], yt: [-5, 5], xl: '手的 x', cs: [{ P: X.map((x, i) => [x, V[i][0]]), c: 'blue', w: 3 }, { P: X.map((x, i) => [x, V[i][1]]), c: 'teal', w: 3 }], refs: [{ y: 3, c: 'red' }, { y: -3, c: 'red', label: '电机上限 ±3 rad/s', dy: 12 }] }), d = dq(xa); z.line(xa, -8, xa, 8, { c: 'purple', dash: true }); s.r = [q[1], d];
        },
        info: s => s.r ? `\\(\\theta_2\\) = ${fmt(D(s.r[0]), 1)}°　\\(\\dot\\theta_1\\) = <b class="${Math.abs(s.r[1][0]) > 3 ? 'no' : 'ok'}">${fmt(s.r[1][0])}</b>，\\(\\dot\\theta_2\\) = <b class="${Math.abs(s.r[1][1]) > 3 ? 'no' : 'ok'}">${fmt(s.r[1][1])}</b> rad/s` : ''
      },
      {
        sec: 'D 奇异', title: '阻尼：让一点精度，换安全的速度',
        q: '路线经过奇异附近，怎样不让关节超速？',
        why: ['直接求逆在奇异附近会给出电机做不到的速度。', '允许手稍微偏离路线，关节速度就能压下来。', '日常：高速过弯，减一点速、走宽一点，比硬切弯稳｜工业现场：遥操作和点动控制，经过奇异时普遍加阻尼'],
        body: R`上一章的<b>阻尼最小二乘</b>，把 \(\mathbf e\) 换成速度 \(\mathbf v\) 就能用：\[\dot{\mathbf q}=\mathbf J^{\top}(\mathbf J\mathbf J^{\top}+\lambda^2\mathbf I)^{-1}\,\mathbf v\]为了偏离以后还能回到路线上，实际用 \(\mathbf v=\dot{\mathbf x}_d+k\,(\mathbf x_d-\mathbf x)\)，后一项把误差往回拉。<br>画面：路线从底座旁边很近处穿过，中途手臂几乎折叠。\(\lambda=0\) 走得准，但关节速度出现尖峰；\(\lambda\) 大一些，尖峰压低了，路线凹了一块。实际系统只在接近奇异时才逐渐加大 \(\lambda\)。`,
        bodyS: '车道中间有个急弯。死守车道线，方向盘得猛打；允许压线<b>宽出去一点</b>，方向盘就能打得平缓。<br>λ 就是"允许偏多少"。拖大它：下面的速度尖峰矮下去，上面手走的蓝线离虚线远了一点。',
        one: R`\(\lambda\) 用一点轨迹误差，换来不超速的关节。`, next: '真正的六轴机器人，奇异都藏在哪里？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'lam', label: R`\(\lambda\)`, min: 0, max: .2, step: .01, val: .08 }],
        draw(g, s, t) {
          if (s.k !== s.lam) { s.k = s.lam; const T = 4, h = .01, y0 = .105, sim = lam => { let q = L.ik(-.45, y0, l0, 1); const X = [], V = [], Q = []; for (let i = 0; i <= T / h; i++) { const xd = [-.45 + .9 * i * h / T, y0], x = L.fk(q, l0)[2], d = L.dls(L.jac(q, l0), add([.9 / T, 0], sub(xd, x), 2), lam); X.push(x); V.push(d); Q.push(q); q = add(q, d, h); } return { X, V, Q }; }; s.S = sim(s.lam); s.Z = s.Z || sim(0); s.T = T; }
          const u = t % 5.2, i = Math.min(s.S.X.length - 1, Math.floor(u / .01)), p = g.panel(0, 0, 1, .52, { x: [-.75, .75], y: [-.32, .5], free: false, frame: false }); p.line(-.45, .105, .45, .105, { c: 'gray', dash: true, w: 2.5 }); p.path(s.S.X.slice(0, i + 1), { c: 'blue', w: 4 }); L.arm(p, s.S.Q[i], l0, { w: 11, a: .8 });
          const m = d => Math.max(Math.abs(d[0]), Math.abs(d[1])), f = S => S.V.map((d, j) => [j * .01, m(d)]); s.r = [Math.max(...s.S.V.map(m)), Math.max(...s.S.X.map(x => Math.abs(x[1] - .105)))]; const z = L.scope(g, 0, .57, 1, 1, { title: '较快那个关节的速度（rad/s）；橙：λ = 0，蓝：现在的 λ', x: [0, s.T], y: [0, 4], xt: [1, 2, 3, 4], yt: [1, 2, 3], xl: 't', cs: [{ P: f(s.Z), c: 'orange', w: 2.5 }, { P: f(s.S), c: 'blue', w: 3.5 }] }); z.dot(Math.min(u, s.T), f(s.S)[i][1], { r: 5, c: 'blue' });
        },
        info: s => s.r ? `关节速度最高 <b>${fmt(s.r[0])}</b> rad/s　离开路线最多 <b>${fmt(s.r[1] * 100, 1)}</b> cm` : ''
      },
      {
        sec: 'D 奇异', title: '六轴臂的三种奇异',
        why: ['2R 的奇异在边缘，很好躲；六轴臂的奇异会藏在工作空间中间。', '记住三个名字和样子，看一眼姿势就知道危险不危险。', '日常：胳膊伸直、手腕和小臂成一条线时，都特别不灵活｜工业现场：示教时把手腕稍微弯开几度，就能避开最常见的手腕奇异'],
        q: '六轴机器人什么姿势最容易出事？',
        body: R`六轴臂的 \(\mathbf J\) 是 6×6。球形手腕让行列式拆成两个因子的乘积，奇异分三种：<br><b>① 手腕奇异</b>：\(\theta_5=0\)，轴 4 和轴 6 重合，两个关节做同一件事。最常遇到。<br><b>② 肘部奇异</b>：腕心、肘、肩成一条直线，手臂伸直。<br><b>③ 肩部奇异</b>：腕心正好在腰轴上，转腰不能移动它。<br>用什么数来衡量离奇异多远？J 的<b>最小奇异值</b> \(\sigma_{\min}\)（速度椭球最短半轴），等于 0 就是奇异。① 和 ③ 会藏在工作空间内部，走直线时很容易碰上。`,
        bodyS: '三个"别扭姿势"：<br>① <b>手腕对直</b>：小臂和手成一条线，拧小臂和拧手变成同一个动作；<br>② <b>胳膊伸直</b>；<br>③ <b>手在头顶正上方</b>：转腰只是原地打转，手挪不开。<br>切换三种姿势，紫线标出是哪些轴对齐了。',
        one: '手腕对直、手臂伸直、腕心在腰轴上：J 都会降秩。', next: 'J 能换算速度，还能换算力。下一章：静力与关节力矩。',
        note: R`最小奇异值把线速度和角速度混在一起算，数值大小依赖单位（米还是毫米），只用来看"是不是接近 0"。`,
        scene: '3d', cam: { target: [.35, 0, .85], r: 4.3, th: -1.15, ph: .3 },
        knobs: [{ type: 'chips', k: 'm', label: '姿势', opts: [['ok', '正常'], ['wr', '① 手腕'], ['el', '② 肘部'], ['sh', '③ 肩部']], val: 'wr' }],
        build(w, s) { w.ground({ size: 3, step: .5 }); const T = L.sixT([0, 1, 1, 0, .5, 0]); s.arm = w.arm(T.slice(0, 5), { r: .065, joints: [1, 2, 3], tip: false }); s.tool = w.cyl([0, 0, 0], [0, 0, 1], .028, { c: 'gray' }); s.g = L.grip(w, { k: .5 }); s.wc = w.sphere([0, 0, 0], .07, { c: 'yellow' }); s.ln = w.cyl([0, 0, 0], [0, 0, 1], .014, { c: 'purple' }); s.l2 = w.cyl([0, 0, 0], [0, 0, 1], .014, { c: 'teal' }); s.lb = w.label('m', '', [0, 0, 0], 'dark'); const be = Math.atan2(-.65, .1), sh = L.ik(-.15, .95, [.7, Math.hypot(.1, .65)], -1); s.P = { ok: [15, 70, 40, 20, 55, 0].map(rad), wr: [15, 70, 40, 20, 0, 0].map(rad), el: [rad(15), rad(40), -be, rad(20), rad(55), 0], sh: [rad(15), sh[0], sh[1] - be, rad(20), rad(55), 0] }; s.q = s.P.ok; },
        tick(w, s, t, dt) { s.q = lerp(s.q, s.P[s.m], 1 - Math.exp(-dt * 3)); const T = L.sixT(s.q), wc = LA.t(T[6]), z = i => [T[i][0][2], T[i][1][2], T[i][2][2]]; s.S = LA.svd(L.jacG(T, 6, wc)).S; s.arm.set(T.slice(0, 5)); s.wc.at(wc); s.tool.set(wc, lerp(wc, LA.t(T[7]), .6)); s.g.set(T[7]); const a = LA.t(T[2]); if (s.m === 'ok' || s.m === 'wr') { s.ln.set(add(wc, z(4), -.75), add(wc, z(4), .5)); s.l2.set(add(wc, z(6), -.4), add(wc, z(6), .55)).show(true); s.lb.set(s.m === 'wr' ? '轴 4 和轴 6 重合' : '轴 4、轴 6 错开').at(add(wc, z(4), .55)); } else if (s.m === 'el') { s.ln.set(lerp(a, wc, -.15), lerp(a, wc, 1.25)); s.l2.show(false); s.lb.set('肩、肘、腕心共线').at(lerp(a, wc, 1.3)); } else { s.ln.set([0, 0, 0], [0, 0, 1.9]); s.l2.show(false); s.lb.set('腕心在腰轴上').at([0, 0, 1.95]); } },
        info: s => s.S ? `最小奇异值 \\(\\sigma_{\\min}\\) = <b class="${s.S[5] < .02 ? 'no' : 'ok'}">${fmt(s.S[5], 3)}</b>　${s.S[5] < .02 ? '奇异：少了一个可动方向' : '离奇异还有距离'}` : ''
      }
    ],
    quiz: [
      { q: R`雅可比矩阵 \(\mathbf J\) 的第 2 列表示什么？`, o: ['只有关节 2 单位速度动时的末端速度', '末端沿 y 方向单位速度动时的关节速度', '当前姿势下关节 2 的位置和角度值', '只由第 2 根连杆自身决定的角速度'], a: 0, e: R`\(\dot{\mathbf x}=\mathbf J\dot{\mathbf q}\)，令只有 \(\dot q_2=1\)、其余为 0，乘出来就是第 2 列。` },
      { q: R`\(\boldsymbol\omega=(0,0,3)\) rad/s，点 \(\mathbf p=(0,\,0.2,\,5)\) m。它的速度大小是？`, o: ['15 m/s', '15.01 m/s', '0.6 m/s', '0'], a: 2, e: R`只有到转轴的垂直距离起作用：\(3\times0.2=0.6\)。沿轴方向的 5 米没有贡献。` },
      { q: '2R 平面臂在哪些姿势奇异？', o: [R`\(\theta_1=0\) 或 \(180^\circ\)`, R`\(\theta_2=\pm90^\circ\)`, R`\(\theta_1+\theta_2=0\)`, R`\(\theta_2=0\) 或 \(180^\circ\)`], a: 3, e: R`\(\det\mathbf J=l_1l_2\sin\theta_2\)，只跟 \(\theta_2\) 有关。整条手臂绕底座转多少，不影响它奇不奇异。` },
      { q: R`把 J 从末端坐标系换到底座坐标系（只看线速度的 2×2 部分），它的行列式会怎样？`, o: ['变号', '不变', '变成倒数', '取决于姿势'], a: 1, e: R`只是左乘一个旋转矩阵，而旋转矩阵的行列式是 1，所以行列式不变，奇异位形也不变。` },
      { q: '手以恒定速度沿直线走向工作空间边界，关节速度会？', o: ['保持不变', '逐渐减小到 0', '越来越大，趋于无穷', '先变大再回到原值'], a: 2, e: R`反解时分母含 \(\sin\theta_2\)，手臂越接近伸直，分母越接近 0，需要的关节速度越大。` },
      { q: '六轴臂最常遇到、且就在工作空间内部的奇异是？', o: [R`底座奇异：\(\theta_1=0\)，转腰轴失效`, R`手腕奇异：\(\theta_5=0\)，两轴重合`, '工具奇异：工具装得太长，伸不开', R`末端奇异：\(\theta_6=0\)，法兰转不动`], a: 1, e: R`\(\theta_5=0\) 时轴 4 和轴 6 成一条直线，两个关节的效果相同，少了一个方向。\(\theta_1\)、\(\theta_6\) 的取值不影响奇异。` }
    ],
    drills: [
      { en: R`Planar 2R arm with \(l_1=l_2=1\) and \(\theta=(0^\circ,90^\circ)\). (a) Write down \({}^{0}\mathbf J\). (b) Compute the end-effector velocity for \(\dot\theta=(2,-1)\). (c) Which joint velocities are required to move the hand with \((-1,0)\)?`, q: R`平面 2R，\(l_1=l_2=1\)，\(\theta=(0^\circ,90^\circ)\)。① 写出 \({}^{0}\mathbf J\)；② \(\dot\theta=(2,-1)\) 时末端速度；③ 要让手以 \((-1,0)\) 运动，关节速度是多少？`, s: [R`\(s_1=0,\ c_1=1,\ s_{12}=1,\ c_{12}=0\)`, R`① \(\mathbf J=\begin{bmatrix}-1&-1\\1&0\end{bmatrix}\)`, R`② \((-2+1,\ 2)=(-1,\ 2)\)`, R`③ 第 2 行：\(\dot\theta_1=0\)；第 1 行：\(-\dot\theta_2=-1\)`], a: R`② \((-1,2)\)；③ \(\dot\theta=(0,\,1)\)` },
      { en: R`Planar RP arm: \(x=r\cos\theta,\ y=r\sin\theta\). Determine the Jacobian J, its determinant and the singular configurations.`, q: R`平面 RP 臂：\(x=r\cos\theta,\ y=r\sin\theta\)。求 J、行列式和奇异位形。`, s: [R`对 \(\theta\) 求偏导：\((-r\sin\theta,\ r\cos\theta)\)`, R`对 \(r\) 求偏导：\((\cos\theta,\ \sin\theta)\)`, R`\(\det\mathbf J=-r\sin^2\theta-r\cos^2\theta=-r\)`], a: R`\(\mathbf J=\begin{bmatrix}-r\,s\theta&c\theta\\r\,c\theta&s\theta\end{bmatrix}\)，\(\det=-r\)，只在 \(r=0\)（手缩到转轴上）时奇异` },
      { en: R`For a spatial 3R arm (\(b=0\)), \(\det\mathbf J=-l_2l_3s_3(l_2c_2+l_3c_{23})\). Let \(l_2=l_3=0.5\) and \(\theta_2=60^\circ\). Find all singular values of \(\theta_3\) (\(-180^\circ<\theta_3\le180^\circ\)) and explain their meaning.`, q: R`空间 3R（\(b=0\)）的 \(\det\mathbf J=-l_2l_3s_3(l_2c_2+l_3c_{23})\)。\(l_2=l_3=0.5\)，\(\theta_2=60^\circ\)。求全部奇异的 \(\theta_3\)（\(-180^\circ<\theta_3\le180^\circ\)），并说明含义。`, s: [R`\(s_3=0\)：\(\theta_3=0^\circ\)（伸直）、\(180^\circ\)（折叠）`, R`\(c_2+c_{23}=0\)：\(\cos(60^\circ+\theta_3)=-0.5\)，\(60^\circ+\theta_3=\pm120^\circ\)`, R`\(\theta_3=60^\circ\) 或 \(-180^\circ\)（与 \(180^\circ\) 相同）`], a: R`\(0^\circ\)：伸直；\(60^\circ\)：手在腰轴上；\(180^\circ\)：完全折叠，手回到肩关节，也在腰轴上` },
      { en: R`Use link-by-link velocity propagation to compute \({}^{3}\mathbf v\) of a planar 2R arm with \(l=(0.5,0.4)\), \(\theta_2=0^\circ\), \(\dot\theta=(1,-1)\), and interpret the result.`, q: R`用逐杆传递求平面 2R 在 \(l=(0.5,0.4)\)、\(\theta_2=0^\circ\)、\(\dot\theta=(1,-1)\) 时的 \({}^{3}\mathbf v\)，并说明结果。`, s: [R`\({}^{3}v_x=l_1s_2\dot\theta_1=0\)`, R`\({}^{3}v_y=l_1c_2\dot\theta_1+l_2(\dot\theta_1+\dot\theta_2)=0.5+0=0.5\)`], a: R`\((0,\ 0.5)\) m/s。前臂不转（角速度抵消），整根平移，手的速度就是手肘的速度；伸直时顺着手臂的分量必为 0` }
    ],
    summary: [
      { t: '角速度', d: '沿转轴的箭头，点的速度是叉乘', f: R`\mathbf v=\boldsymbol\omega\times\mathbf p` },
      { t: '逐杆传递', d: '前一节的速度加上叉乘项，再换坐标系', f: R`{}^{i+1}\mathbf v_{i+1}={}^{i+1}_{i}\mathbf R({}^{i}\mathbf v_i+{}^{i}\boldsymbol\omega_i\times{}^{i}\mathbf p_{i+1})` },
      { t: '雅可比', d: '第 j 列 = 关节 j 单独转时末端的速度', f: R`\dot{\mathbf x}=\mathbf J(\mathbf q)\,\dot{\mathbf q}` },
      { t: '看图写列', d: '转轴叉乘力臂；移动关节就是轴向', f: R`\begin{bmatrix}\hat{\mathbf z}_i\times(\mathbf p_e-\mathbf p_i)\\\hat{\mathbf z}_i\end{bmatrix}` },
      { t: '奇异', d: '两列平行，丢一个方向；2R 在伸直和折叠时', f: R`\det\mathbf J=l_1l_2\sin\theta_2=0` },
      { t: '反求关节速度', d: '接近奇异时暴涨，用阻尼压住', f: R`\dot{\mathbf q}=\mathbf J^{\top}(\mathbf J\mathbf J^{\top}+\lambda^2\mathbf I)^{-1}\mathbf v` }
    ],
    read: [
      { b: 'craig', s: '第 5 章（按索引查 "Jacobian"）', t: '读速度逐杆传递、雅可比和奇异位形' },
      { b: 'mr', s: '第 5 章 5.1、5.3 节', t: '读雅可比矩阵和奇异分析' }
    ]
  });
})();
