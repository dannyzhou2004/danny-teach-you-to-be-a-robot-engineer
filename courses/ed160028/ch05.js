/* ED160028 第 5 章：雅可比与逆运动学 */
(function () {
  const { rt, mul, I, fmt, seg, rad, deg, range, add, sub, scale, cross, dot, norm, unit, clamp, solve, det, roty, eigSym, svd } = LA, PI = Math.PI, B = window.LIB_ed160028;
  const D = v => v + '°', V = (a, n = 2) => '(' + a.map(x => fmt(x, n)).join(', ') + ')', col = (J, i) => J.map(r => r[i]), CJ = ['gold', 'green', 'purple'];
  const zc = T => [T[0][2], T[1][2], T[2][2]];
  /* J̇q̇（平面 2R） */
  const jdq = (q, w, l) => { const a = w[0] * w[0], b = (w[0] + w[1]) ** 2, s = q[0] + q[1]; return [-l[0] * Math.cos(q[0]) * a - l[1] * Math.cos(s) * b, -l[0] * Math.sin(q[0]) * a - l[1] * Math.sin(s) * b]; };
  const dls = (J, e, lam) => { const Jt = LA.T(J), A = mul(J, Jt); A[0][0] += lam * lam; A[1][1] += lam * lam; const y = solve(A, e); return y ? mul(Jt, y) : [0, 0]; };

  RCI.chapter(5, {
    title: '雅可比与逆运动学', en: 'Jacobian and Inverse Kinematics',
    intro: { need: R`第 3 章的正运动学，第 4 章的 \(\boldsymbol\omega\times\mathbf r\)。偏导数在第 2 步现场讲。`, goals: ['看图直接写出平面机器人的雅可比矩阵', '写出六轴臂任意一列的平动、转动部分', '判断奇异位形，说清丢了哪个方向', '手算双连杆的全部逆解，说清六轴臂为什么能拆成两半', '用牛顿迭代和阻尼最小二乘做数值逆解'] },
    steps: [
      {
        sec: 'A 雅可比', title: '每个关节各推末端一把',
        g: { q: '胳膊肘弯着，只转肩膀（关节 1）。末端这一瞬间的速度垂直于哪条线？', o: ['第 1 根杆的中心线', '第 2 根杆的中心线', '肩膀和末端之间的连线'], a: 2, why: '只转关节 1 时，后面整条手臂像一块刚体绕肩膀转。上一章说过，速度垂直于"转轴到这个点"的向量，也就是肩膀到末端的连线。' },
        why: ['第 4 章逐节递推能算出速度，但每次都要从头推一遍。', '换个角度：末端速度是<b>各个关节的贡献之和</b>，每份只和自己的转速成正比。', '日常：几个人一起推桌子，合起来往哪走看各人的方向和力气｜工业现场：示教器上按住"沿 x 直线走"，控制器每毫秒都在做这种分配'],
        q: '几个关节同时转，末端往哪走、多快？',
        body: R`关节 \(i\) 单独以 \(\dot q_i\) 转，末端得到\[\dot q_i\cdot(\text{关节 }i\text{ 到末端的向量，逆时针转 }90^\circ)\]所有关节的贡献<b>直接相加</b>就是末端速度。画面里金色是关节 1 的一份，绿色是关节 2 的一份，红色是总和。每份的长度 = 转速 × 该关节到末端的距离。`,
        bodyS: '两个人拽着同一只风筝线轴。金色的人站在肩膀上，离得远，稍微一转就把末端甩出好大一段；绿色的人站在胳膊肘，离得近，同样的转速推得少。<br>两把推力头尾相接，红色箭头就是末端真正走的方向。把其中一个转速调成 0，只看另一个人的功劳。',
        one: '末端速度 = 各关节贡献之和；每份垂直于"关节到末端"的连线。', next: '把"每份的方向和远近"排成一张表，就是一个矩阵。',
        scene: '2d', view: { x: [-1.5, 2.6], y: [-1.2, 2.2] },
        knobs: [{ k: 'q1', label: R`\(q_1\)`, min: -30, max: 120, step: 1, val: 25, fmt: D }, { k: 'q2', label: R`\(q_2\)`, min: -150, max: 150, step: 1, val: 70, fmt: D }, { k: 'w1', label: R`\(\dot q_1\)`, min: -1, max: 1, step: .05, val: .7, unit: ' rad/s' }, { k: 'w2', label: R`\(\dot q_2\)`, min: -1, max: 1, step: .05, val: .6, unit: ' rad/s' }],
        draw(g, s) {
          const q = [rad(s.q1), rad(s.q2)], l = [1.1, .9], P = B.fk(q, l), J = B.jac(q, l), e = P[2], w = [s.w1, s.w2], k = .8; g.grid(1); B.base2(g, 0, 0, { w: .2 });[0, 1].forEach(i => { const d = sub(e, P[i]); if (!s.locked) g.line(...P[i], ...e, { c: CJ[i], dash: true, w: 2 }); if (!s.locked) g.arc(...P[i], norm(d), Math.atan2(d[1], d[0]) - .35, Math.atan2(d[1], d[0]) + .35, { c: CJ[i], w: 1.2, dash: true, a: .7 }); }); B.arm2(g, P);
          if (s.locked) { g.text(...e, '末端往哪走？', { c: 'red', bold: 1, dy: -22 }); return; } let p = e;[0, 1].forEach(i => { const n = add(p, scale(col(J, i), w[i] * k)); g.arrow(...p, ...n, { c: CJ[i], w: 5 }); p = n; }); g.arrow(...e, ...p, { c: 'red', w: 3.5 }); s.v = mul(J, w); s.c = [col(J, 0), col(J, 1)]; if (norm(s.v) > .15) g.text(...p, '末端速度', { c: 'red', bold: 1, dy: -14 });
        },
        info: s => s.v ? `关节 1：${V(scale(s.c[0], s.w1))}　关节 2：${V(scale(s.c[1], s.w2))}<br>合计 <b>${V(s.v)}</b> m/s` : ''
      },
      {
        sec: 'A 雅可比', title: '平动雅可比：两列记两份贡献',
        why: ['上一步每个关节贡献一支箭头。把"单位转速时的箭头"竖着排成列，就得到矩阵。', '这个矩阵把"关节怎么转"直接翻译成"末端怎么走"，后面力学、控制全要用。', '日常：汇率表，一列一种货币｜工业现场：力控打磨、遥操作、奇异检测，用的都是这张表'],
        q: '怎样把末端速度写成一个矩阵乘法？',
        body: R`末端位置 \(\mathbf r(\mathbf q)\) 对每个关节角求<b>偏导</b>（只动这一个角，其余当常数，看位置变化多快），排成列，就是<b>平动雅可比</b>（Jacobi-Matrix der Translation）：\[\dot{\mathbf r}=\mathbf J_T(\mathbf q)\,\dot{\mathbf q},\qquad\mathbf J_T=\frac{\partial\mathbf r}{\partial\mathbf q}\]平面双连杆：\[\mathbf J_T=\begin{bmatrix}-l_1s_1-l_2s_{12}&-l_2s_{12}\\l_1c_1+l_2c_{12}&l_2c_{12}\end{bmatrix}\]拖左边的蓝点选 \(\dot{\mathbf q}\)，右边现场乘出来。`,
        bodyS: '左边是"关节转速的地图"，右边是"末端速度"。雅可比就是一台<b>翻译机</b>：左边圆圈上的每一点，翻译过去变成右边椭圆上的一点。<br>拖蓝点到横轴上，表示只转关节 1，右边的箭头就是翻译机的第 1 列。姿势一变，翻译机也跟着变。',
        one: '第 i 列 = 只让关节 i 以 1 rad/s 转时的末端速度。', next: '末端除了走，还会转。转动怎么写进来？',
        hard: R`\(x=l_1\cos q_1+l_2\cos(q_1+q_2)\)。对 \(q_1\) 求偏导：两项都含 \(q_1\)，\(\partial x/\partial q_1=-l_1s_1-l_2s_{12}\)。对 \(q_2\)：第一项不含 \(q_2\)，当常数消失，\(\partial x/\partial q_2=-l_2s_{12}\)。\(y\) 同理。时间导数用链式法则：\[\dot x=\frac{\partial x}{\partial q_1}\dot q_1+\frac{\partial x}{\partial q_2}\dot q_2\]正好是矩阵的第一行乘 \(\dot{\mathbf q}\)。`,
        ex: { q: R`\(l_1=l_2=1\)，\(\mathbf q=(30^\circ,60^\circ)\)，\(\dot{\mathbf q}=(1,-2)\) rad/s。求 \(\mathbf J_T\) 和末端速度。`, s: [R`\(s_1=0.5,\ c_1=0.866,\ s_{12}=\sin90^\circ=1,\ c_{12}=0\)`, R`\(\mathbf J_T=\begin{bmatrix}-1.5&-1\\0.866&0\end{bmatrix}\)`, R`\(\dot x=-1.5\times1+(-1)(-2)=0.5\)，\(\dot y=0.866\times1+0=0.866\)`], a: '末端速度 (0.5, 0.866) m/s，大小 1.0' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '拖动左图的蓝点，选关节转速',
        knobs: [{ k: 'q2', label: R`\(q_2\)（\(q_1=30^\circ\)）`, min: 10, max: 170, step: 1, val: 60, fmt: D }],
        init(s) { s.dq = [.7, -.5]; },
        draw(g, s, t) {
          const q = [rad(30), rad(s.q2)], J = B.jac(q, [1, 1]), v = mul(J, s.dq), P = B.fk(q, [1, 1]), a = g.panel(0, .12, .42, .88, { x: [-1.35, 1.35], y: [-1.35, 1.35], free: false, title: '关节转速' }), b = g.panel(.44, 0, 1, 1, { x: [-2.2, 2.6], y: [-1.6, 3.4], free: false, title: '末端速度 = J × 关节转速' }), e = P[2], k = 1;
          a.circle(0, 0, 1, { c: 'gray', w: 1.5 }); a.arrow(-1.25, 0, 1.3, 0, { c: 'mut', w: 1.3 }); a.arrow(0, -1.25, 0, 1.3, { c: 'mut', w: 1.3 }); a.tex(1.2, 0, '\\dot q_1', { dy: 16, fs: 15 }); a.tex(0, 1.2, '\\dot q_2', { dx: 18, fs: 15 }); a.arrow(0, 0, 1, 0, { c: 'gold', w: 3.5 }); a.arrow(0, 0, 0, 1, { c: 'green', w: 3.5 }); a.arrow(0, 0, ...s.dq, { c: 'blue', w: 4 }); const n = norm(s.dq); if (n > 1) { s.dq[0] /= n; s.dq[1] /= n; }
          B.base2(b, 0, 0, { w: .2 }); B.arm2(b, P, { a: .55 }); b.path(range(61, i => add(e, mul(J, [Math.cos(i * PI / 30), Math.sin(i * PI / 30)]))), { c: 'gray', w: 1.5, close: true, fill: 'gray', fa: .08 }); b.arrow(...e, ...add(e, col(J, 0)), { c: 'gold', w: 3.5 }); b.arrow(...e, ...add(e, col(J, 1)), { c: 'green', w: 3.5 }); b.arrow(...e, ...add(e, v), { c: 'red', w: 4.5 }); b.text(...add(e, scale(col(J, 0), 1.06)), '第1列', { c: 'gold', bold: 1, fs: 13 }); b.text(...add(e, scale(col(J, 1), 1.08)), '第2列', { c: 'green', bold: 1, fs: 13, dy: 8 });
          a.handle('dq', s.dq, { c: 'blue', min: [-1.1, -1.1], max: [1.1, 1.1] }); s.J = J; s.v = v;
        },
        info: s => s.J ? `\\(\\mathbf J_T=${LA.tex(s.J)}\\)，\\(\\dot{\\mathbf q}\\)=${V(s.dq)} → \\(\\dot{\\mathbf r}\\)=<b>${V(s.v)}</b>` : ''
      },
      {
        sec: 'A 雅可比', title: '转动雅可比：关节轴自己就是一列',
        why: ['夹爪除了走，还在转。要控制它的朝向，就得有角速度的那一半。', '两半叠起来是完整的 6×n 雅可比，六轴臂的分析全靠它。', '日常：倒水时手腕既移动又翻转｜工业现场：焊枪要沿焊缝走，同时保持固定倾角'],
        q: '三维里，每个关节对末端的平动和转动各贡献多少？',
        body: R`第 4 章：\(\boldsymbol\omega=\sum\mathbf z_{i-1}\dot q_i\)，\(\mathbf v=\sum(\mathbf z_{i-1}\times\mathbf r)\dot q_i\)。于是第 \(i\) 列直接写出来：\[\text{转动关节：}\begin{bmatrix}\mathbf z_{i-1}\times(\mathbf p-\mathbf o_{i-1})\\\mathbf z_{i-1}\end{bmatrix}\quad\text{移动关节：}\begin{bmatrix}\mathbf z_{i-1}\\\mathbf 0\end{bmatrix}\]上半是 \(\mathbf J_T\)，下半是<b>转动雅可比</b> \(\mathbf J_R\)（Jacobi-Matrix der Rotation）：\[\begin{bmatrix}\mathbf v\\\boldsymbol\omega\end{bmatrix}=\begin{bmatrix}\mathbf J_T\\\mathbf J_R\end{bmatrix}\dot{\mathbf q}\]\(\mathbf z_{i-1}\) 和原点 \(\mathbf o_{i-1}\) 从正运动学的连乘里现成读出。`,
        bodyS: '每个关节给末端两样东西：一把<b>推</b>（绿箭头），和一把<b>拧</b>（紫箭头）。拧的方向就是关节轴本身，不管末端离多远都一样；推的大小要看离得多远。<br>抽屉滑轨只会推，不会拧。点选不同关节，看它轻轻晃动时末端得到了什么。',
        one: '推：轴 × 力臂；拧：轴本身。移动关节只推不拧。', next: '不是末端的点，比如大臂中间，也有自己的雅可比吗？',
        ex: { q: R`第 3 章的三轴臂，\(\mathbf q=(0,90^\circ,-90^\circ)\)，末端 \(\mathbf p=(0.6,0,1.4)\)。写出第 2 列。`, s: [R`\(\mathbf z_1=(0,-1,0)\)，\(\mathbf o_1=(0,0,0.6)\)`, R`\(\mathbf p-\mathbf o_1=(0.6,0,0.8)\)`, R`叉乘：\((-1\times0.8-0,\ 0\times0.6-0\times0.8,\ 0-(-1)\times0.6)=(-0.8,0,0.6)\)`], a: R`第 2 列 \((-0.8,\ 0,\ 0.6,\ 0,\ -1,\ 0)^{\top}\)` },
        mis: '用三个姿态角的导数当作角速度——欧拉角、卡尔丹角的导数和 ω 之间还隔着一个矩阵。这里算的叫几何雅可比；直接对姿态角求导得到的叫解析雅可比，两者的下半部分不同。',
        scene: '3d', cam: { target: [.35, 0, .65], r: 3.1, th: -1.1, ph: .34 },
        knobs: [{ type: 'chips', k: 'i', label: '晃动关节', opts: range(6, i => [i, '' + (i + 1)]), val: 1 }, { k: 'q3', label: R`\(q_3\)`, min: 0, max: 120, step: 1, val: 45, fmt: D }],
        build(w, s) { w.ground({ size: 3, step: .25 }); s.bot = B.robot6(w, { op: .6 }); s.ax = w.cyl([0, 0, 0], [0, 0, 1], .01, { c: 'gold' }); s.rr = w.line([[0, 0, 0], [0, 0, 1]], { c: 'gray', r: .009 }); s.v = w.arrow([0, 0, 0], [0, 0, 1], { c: 'green', r: .02 }); s.o = w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .02 }); s.l = [w.label('v', '推', [0, 0, 0], 'green'), w.label('o', '拧', [0, 0, 0], 'dark'), w.label('z', '', [0, 0, 0], 'gold')]; },
        tick(w, s, t) { const q0 = [.35, rad(70), rad(s.q3), .5, 1.0, 0], q = q0.slice(); q[s.i] += .12 * Math.sin(t * 2.4); s.bot.set(q); const T = B.fk6(q0), J = B.jac6(q0), c = col(J, s.i), o = LA.t(T[s.i]), z = zc(T[s.i]), p = LA.t(s.bot.T[6]); s.c = c; s.ax.set(add(o, scale(z, -.35)), add(o, scale(z, .5))); s.rr.set([o, p]); s.v.set(p, add(p, scale(c.slice(0, 3), .55))); s.o.set(p, add(p, scale(c.slice(3), .3))); s.l[0].at(add(p, scale(c.slice(0, 3), .58))).show(norm(c.slice(0, 3)) > .08); s.l[1].at(add(p, scale(c.slice(3), .33))); s.l[2].set(`\\(\\mathbf z_${s.i}\\)`).at(add(o, scale(z, .53))); },
        info: s => s.c ? `第 ${s.i + 1} 列：平动 ${V(s.c.slice(0, 3))}，转动 ${V(s.c.slice(3))}${norm(s.c.slice(0, 3)) < 1e-6 ? '<br>末端正好在这根轴上，所以只拧不推' : ''}` : ''
      },
      {
        sec: 'A 雅可比', title: '任何一点都有自己的雅可比',
        why: ['动力学要的是每节连杆<b>质心</b>的速度，不只是末端。', '方法完全一样，只有一条新规矩：后面的关节推不动前面的点。', '日常：手指再怎么动，肩膀也不会跟着挪｜工业现场：第 8 章写运动方程，每节连杆都要一个质心雅可比'],
        q: '手臂中间某一点的速度，也能用雅可比算吗？',
        body: R`取连杆 \(k\) 上任意一点 \(\mathbf p\)（例如质心 \(S_k\)），第 \(i\) 列：\[\mathbf J_{T,i}=\begin{cases}\mathbf z_{i-1}\times(\mathbf p-\mathbf o_{i-1})&i\le k\\\mathbf 0&i\gt k\end{cases}\]关节 \(k+1\) 及以后的都装在这点的<b>外侧</b>，动它们不影响这点，所以那些列是 0。画面里拖动点沿手臂走，看右边的矩阵怎样逐列"亮起来"。`,
        bodyS: '一条龙灯，龙头、龙身、龙尾各有人举着。龙尾那个人怎么甩，龙身中段都不会动；但龙头的人一动，<b>后面全都跟着动</b>。<br>拖动红点沿手臂走：越靠近底座，能影响它的关节越少，表格里的零就越多。',
        one: '外侧关节对应的列是 0；其余和末端的算法一样。', next: '矩阵里有没有"失灵"的时候？',
        scene: '2d', view: { x: [-1.2, 2.9], y: [-1.5, 1.9] },
        knobs: [{ k: 'u', label: '点的位置（沿手臂）', min: .1, max: 3, step: .05, val: 1.5, fmt: v => `第 ${Math.min(3, Math.ceil(v - 1e-9))} 节` }],
        draw(g, s, t) {
          const l = [1, .8, .6], q = [rad(35), rad(-60), rad(50)], P = B.fk(q, l), k = Math.min(2, Math.ceil(s.u - 1e-9) - 1), p = LA.lerp(P[k], P[k + 1], s.u - k), J = range(3, i => i <= k ? [-(p[1] - P[i][1]), p[0] - P[i][0]] : [0, 0]); s.k = k; g.grid(1); B.base2(g, 0, 0, { w: .2 }); B.arm2(g, P); P.slice(0, 3).forEach((o, i) => g.text(...o, '' + (i + 1), { c: 'white', fs: 12, bold: 1, bg: false }));
          range(k + 1, i => { g.line(...P[i], ...p, { c: CJ[i], dash: true, w: 1.8 }); g.arrow(...p, ...add(p, scale(J[i], .6)), { c: CJ[i], w: 4 }); }); g.dot(...p, { r: 8, c: 'red', ring: 'white' }); g.text(...p, 'p', { c: 'red', bold: 1, dy: 18, dx: 4 });
          g.table(.35, -.62, [['', '关节 1', '关节 2', '关节 3'], ['x 向', ...J.map(c => fmt(c[0]))], ['y 向', ...J.map(c => fmt(c[1]))]], { cw: [.35, .62, .62, .62], rh: .25, head: true, hl: (r, c) => r && c && c - 1 <= k ? CJ[c - 1] : null }); g.text(.3, -.97, 'J_T =', { align: 'right', bold: 1, fs: 16, dy: 0 });
        },
        info: s => `点在第 ${(s.k || 0) + 1} 节上：关节 1 到 ${(s.k || 0) + 1} 能推动它，其余列为 0`
      },
      {
        sec: 'B 奇异', title: '奇异位形：雅可比失灵的姿势',
        g: { q: '手臂完全伸直。这一瞬间，末端朝哪个方向<b>动不了</b>？', o: ['顺着手臂伸出的方向', '垂直于手臂的方向', '任何方向它都照样能动'], a: 0, why: '伸直时两个关节的贡献都垂直于手臂，箭头重合成一条线。沿手臂方向谁也推不了。' },
        why: ['雅可比把关节速度翻译成末端速度。但这个翻译不是在每个姿势下都同样好用。', '靠近这种姿势时，反算出的关节速度会大得离谱，机器人会报警停机。', '日常：胳膊伸得笔直去够东西，和弯着胳膊时感觉很不一样｜工业现场：六轴臂走直线时突然猛甩手腕，多半是穿过了奇异点'],
        q: '什么姿势下雅可比会失灵？',
        body: R`雅可比<b>掉秩</b>（各列挤到同一条线上）的位形叫<b>奇异位形</b>（singuläre Stellung）。方阵时等价于\[\det\mathbf J=0,\qquad\text{双连杆：}\det\mathbf J=l_1l_2\sin q_2\]即 \(q_2=0\)（伸直）或 \(180^\circ\)（折叠），与 \(q_1\) 无关。画面里的<b>速度椭圆</b>：\(\dot{\mathbf q}\) 走遍单位圆时末端速度的范围。两根半轴长是 \(\mathbf J\mathbf J^{\top}\) 特征值的平方根，叫<b>奇异值</b>。越扁，说明那个方向越吃力；压成线段就是奇异。`,
        bodyS: '椭圆代表"各个方向上能跑多快"。胖的时候，往哪走都轻松；越扁，窄的那个方向越费劲。<br>把 \\(q_2\\) 慢慢调到 0：椭圆压成一条线，手臂也正好伸直。这时你怎么转两个关节，手都只能<b>朝和手臂垂直的方向扫</b>，没法再往前伸。',
        one: R`\(\det\mathbf J=0\)：末端丢了一个方向；双连杆就是伸直或折叠。`, next: '六轴臂没这么直观，它在哪些姿势会奇异？',
        ex: { q: R`\(l_1=l_2=1\)。末端要沿"肩膀到末端"的方向以 0.1 m/s 往外走。比较 \(q_2=60^\circ\) 和 \(q_2=5^\circ\) 时需要的 \(\dot q_2\)。`, s: [R`两杆等长时末端距离 \(r=2\cos(q_2/2)\)，求导：\(\dot r=-\sin(q_2/2)\,\dot q_2\)`, R`\(q_2=60^\circ\)：\(\dot q_2=-0.1/\sin30^\circ=-0.2\) rad/s`, R`\(q_2=5^\circ\)：\(\dot q_2=-0.1/\sin2.5^\circ=-2.29\) rad/s`], a: '同样 0.1 m/s，关节要快 11 倍；q₂ → 0 时趋于无穷' },
        scene: '2d', view: { x: [-1.4, 3.2], y: [-1.7, 2.1] },
        knobs: [{ k: 'q2', label: R`\(q_2\)`, min: -180, max: 180, step: 1, val: 60, fmt: D }],
        draw(g, s, t) {
          const q2 = s.locked ? 0 : rad(s.q2), q = [rad(20), q2], P = B.fk(q, [1, 1]), J = B.jac(q, [1, 1]), e = P[2], E = eigSym(mul(J, LA.T(J))), sg = E.w.map(x => Math.sqrt(Math.max(0, x))), a = Math.atan2(E.V[1][0], E.V[0][0]), k = .55; g.grid(1); g.circle(0, 0, 2, { c: 'gray', dash: true, w: 1.2 }); B.base2(g, 0, 0, { w: .2 });
          if (!s.locked) g.ellipse(...e, sg[0] * k, sg[1] * k, a, { fill: 'red', fa: .13, c: 'red', w: 2.5 }); B.arm2(g, P); if (!s.locked) { const u = [Math.cos(a), Math.sin(a)]; g.arrow(...e, ...add(e, scale(u, sg[0] * k)), { c: 'red', w: 2.5 }); g.arrow(...e, ...add(e, scale(pp(u), sg[1] * k)), { c: 'red', w: 2.5 });[0, 1].forEach(i => g.arrow(...e, ...add(e, scale(col(J, i), k * .98)), { c: CJ[i], w: 2.5, a: .8 })); }
          s.d = Math.sin(q2); s.sg = sg; g.text(.9, -1.55, s.locked ? 'q₂ = 0：手臂伸直' : `det J = sin q₂ = ${fmt(s.d)}` + (Math.abs(s.d) < .03 ? '　奇异！' : ''), { tag: true, bold: 1, fs: 17, c: !s.locked && Math.abs(s.d) < .03 ? 'red' : 'ink' });
        },
        info: s => s.sg ? `椭圆半轴（奇异值）：${fmt(s.sg[0])} 和 <b>${fmt(s.sg[1])}</b>，乘积 = |det J| = ${fmt(Math.abs(s.d))}` : ''
      },
      {
        sec: 'B 奇异', title: '六轴臂的三种奇异',
        why: ['六轴臂有 6 个方向（3 个走、3 个转），任何一个丢了都算奇异。', '球形手腕让 6×6 的问题拆成两个 3×3，奇异正好分成三类，可以挨个记。', '日常：伸直、举过头顶、手腕打直，三种姿势都"别扭"｜工业现场：离线编程软件会把靠近奇异的路径标红'],
        q: '带球形手腕的六轴臂在哪些姿势奇异？',
        body: R`以腕心为参考点，后 3 个关节推不动腕心，雅可比成为块三角：\[\det\mathbf J=\det\mathbf J_{11}\cdot\det\mathbf J_{22}\]<ul><li><b>肘部奇异</b>（Ellbogen-Singularität）：大臂小臂成一直线，腕心不能再往外</li><li><b>肩部奇异</b>（Schulter-Singularität）：腕心正好在第 1 轴上，垂直于手臂平面的方向推不动</li><li><b>腕部奇异</b>（Handgelenk-Singularität）：\(q_5=0\)，第 4、6 轴重合，丢一个转动方向</li></ul>红箭头是丢掉的方向，每种姿势来回晃过奇异点。`,
        bodyS: '三个别扭姿势，你自己可以试：<br>• <b>胳膊伸直</b>：再也没法往前够<br>• <b>手举到头顶正上方</b>：身体原地转，手却不会往旁边走<br>• <b>手腕打直</b>：转小臂和转手掌变成同一个动作，少了一招<br>切换三种，盯住红箭头：那就是此刻做不到的方向。',
        one: '伸直、腕心在底座轴线上、q₅ = 0：三种奇异各丢一个方向。', next: '正着算都会了。反过来：想要末端去某点，关节角是多少？',
        note: '有偏置的真机，三类奇异的具体位置会移动，但分类方法一样。腕部奇异最常见，因为它就在工作空间中间。',
        scene: '3d', cam: { target: [.2, 0, .65], r: 3.1, th: -1.0, ph: .32 },
        knobs: [{ type: 'chips', k: 'm', label: '哪一种', opts: [['e', '肘部'], ['s', '肩部'], ['w', '腕部']], val: 'e' }],
        build(w, s) { w.ground({ size: 3, step: .25 }); s.bot = B.robot6(w, { op: .75 }); s.ax = w.cyl([0, 0, 0], [0, 0, 1.6], .01, { c: 'gold' }); s.a4 = w.cyl([0, 0, 0], [0, 0, 1], .01, { c: 'gold' }); s.a6 = w.cyl([0, 0, 0], [0, 0, 1], .01, { c: 'purple' }); s.wc = w.sphere([0, 0, 0], .07, { c: 'yellow' }); s.r1 = w.arrow([0, 0, 0], [0, 0, 1], { c: 'red', r: .02 }); s.r2 = w.arrow([0, 0, 0], [0, 0, 1], { c: 'red', r: .02 }); s.l = w.label('l', '', [0, 0, 0], 'red'); },
        tick(w, s, t) {
          const d = .55 * Math.sin(t * .9), q = { e: [.3, 1.0, PI / 2 + d, 0, .8, 0], s: [.3, rad(60) + d * .5, rad(153.75), 0, -.9, 0], w: [.3, 1.25, 1.0, .5, d, 0] }[s.m], q0 = { e: [.3, 1.0, PI / 2, 0, .8, 0], s: [.3, rad(60), rad(153.75), 0, -.9, 0], w: [.3, 1.25, 1.0, .5, 0, 0] }[s.m]; s.bot.set(q); const blk = q => { const T = B.fk6(q), c = LA.t(T[4]); return s.m === 'w' ? LA.T([3, 4, 5].map(i => zc(T[i]))) : LA.T([0, 1, 2].map(i => cross(zc(T[i]), sub(c, LA.t(T[i]))))); }, J = blk(q); s.det = det(J); const S = svd(J); s.sm = S.S[2]; const u = col(svd(blk(q0)).U, 2), T = s.bot.T, c = LA.t(T[4]), k = clamp(1 - s.sm / .22, .12, 1);
          s.wc.at(c); s.ax.show(s.m === 's'); s.a4.show(s.m === 'w'); s.a6.show(s.m === 'w'); const z3 = zc(T[3]), z5 = zc(T[5]); s.a4.set(add(c, scale(z3, -.35)), add(c, scale(z3, .5))); s.a6.set(add(c, scale(z5, -.35)), add(c, scale(z5, .5))); s.r1.set(c, add(c, scale(u, .45))).op(k); s.r2.set(c, add(c, scale(u, -.45))).op(k); s.l.set(s.m === 'w' ? '绕这根轴转不了' : '这个方向走不了').at(add(c, scale(u, .5))).show(k > .55);
        },
        info: s => `${{ e: '\\(q_3\\) 经过 90°（大臂小臂共线）', s: '腕心经过第 1 轴', w: '\\(q_5\\) 经过 0（第 4、6 轴重合）' }[s.m]}<br>${s.m === 'w' ? '\\(\\det\\mathbf J_{22}\\)' : '\\(\\det\\mathbf J_{11}\\)'} = <b>${fmt(s.det || 0, 3)}</b>，最小奇异值 ${fmt(s.sm || 0, 3)}`
      },
      {
        sec: 'C 解析逆解', title: '双连杆：反过来求关节角',
        why: ['任务总是用末端位置给的，电机却只认关节角。这一步把"要去哪"变成"怎么转"。', '双连杆能用中学几何直接解出来，而且它是六轴臂解法的核心零件。', '日常：闭着眼睛伸手去摸记得位置的开关｜工业现场：解出的关节角还要检查会不会撞东西、离当前姿势远不远'],
        g: { q: '平面双连杆，目标点在圆环工作空间的内部（不在边界上）。有几组关节角能到？', o: ['1 组', '2 组', '无穷多组'], a: 1, why: '以肩膀、肘、目标为三角形，三条边长都定了，形状唯一，但可以翻到直线的另一侧：肘在上或肘在下。' },
        q: '给定末端位置，怎么反求两个关节角？',
        body: R`\(r^2=x^2+y^2\)。在"肩–肘–末端"三角形里用余弦定理：\[\cos q_2=\frac{r^2-l_1^2-l_2^2}{2l_1l_2}\]\(\sin q_2=\pm\sqrt{1-\cos^2q_2}\)，正负号就是<b>两组解</b>。再求\[q_1=\operatorname{atan2}(y,x)-\operatorname{atan2}(l_2\sin q_2,\ l_1+l_2\cos q_2)\]\(\operatorname{atan2}(y,x)\) 会看两个数的符号，给出正确象限的角。若 \(|\cos q_2|\gt1\)，目标够不到，<b>无解</b>。这叫<b>逆运动学</b>（inverse Kinematik）的解析解。`,
        bodyS: '两根筷子一头钉在桌上，另一头要碰到一粒花生。中间的铰链可以朝<b>左</b>拱，也可以朝<b>右</b>拱，两种摆法都能碰到。<br>把目标拖远，两种姿势越来越像，最后伸直合成一种；再远就够不到了，画面会提示。',
        one: '先用余弦定理求 q₂（两个符号），再用 atan2 求 q₁。', next: '六个关节的真机，也能这样手算吗？',
        hard: R`两个式子平方相加消去 \(q_1\)：\(x^2+y^2=l_1^2+l_2^2+2l_1l_2\cos q_2\)，解出 \(\cos q_2\)。<br>第二式：以第 1 根杆为基准，末端在 \((l_1+l_2c_2,\ l_2s_2)\)，它偏离第 1 根杆的角度是 \(\beta=\operatorname{atan2}(l_2s_2,\ l_1+l_2c_2)\)。而末端的总方位角是 \(\operatorname{atan2}(y,x)=q_1+\beta\)，移项即得。`,
        ex: { q: R`\(l_1=0.6,\ l_2=0.5\)，目标 \((0.7,\ 0.4)\)。求两组解。`, s: [R`\(r^2=0.49+0.16=0.65\)`, R`\(\cos q_2=\dfrac{0.65-0.36-0.25}{2\times0.6\times0.5}=\dfrac{0.04}{0.6}=0.0667\Rightarrow q_2=\pm86.2^\circ\)`, R`方位角 \(\operatorname{atan2}(0.4,0.7)=29.7^\circ\)；\(\beta=\operatorname{atan2}(\pm0.499,\ 0.633)=\pm38.2^\circ\)`, R`\(q_1=29.7^\circ\mp38.2^\circ\)`], a: '(−8.5°, 86.2°) 或 (68.0°, −86.2°)' },
        scene: '2d', view: { x: [-1.5, 2.6], y: [-1.5, 1.9] }, drag: '拖动红色目标点',
        knobs: [{ k: 'l2', label: R`\(l_2\)（\(l_1=1\)）`, min: .4, max: 1.2, step: .05, val: .8 }],
        init(s) { s.goal = [1.15, .75]; },
        draw(g, s, t) {
          const [x, y] = s.goal, l = [1, s.l2]; g.circle(0, 0, 1 + s.l2, { fill: 'blue', fa: .06, c: 'blue', w: 1.5, dash: true }); if (Math.abs(1 - s.l2) > .03) g.circle(0, 0, Math.abs(1 - s.l2), { fill: 'bg', c: 'blue', w: 1.5, dash: true }); g.grid(1); const S = [1, -1].map(u => B.ik2(x, y, 1, s.l2, u)); s.S = S;
          if (S[0] && !s.locked) { g.line(0, 0, x, y, { c: 'gold', dash: true, w: 2 }); g.text(x * .5, y * .5, 'r', { c: 'gold', bold: 1, dy: 14 }); B.arm2(g, B.fk(S[1], l), { c: 'teal', a: .5 }); const P = B.fk(S[0], l); B.arm2(g, P); g.arc(...P[1], .28, S[0][0], S[0][0] + S[0][1], { c: 'purple', wedge: true, label: 'q₂' }); g.arc(0, 0, .3, 0, S[0][0], { c: 'orange', wedge: true, label: 'q₁' }); g.text(...P[1], '解 1', { c: 'blue', bold: 1, dy: 24 }); g.text(...B.fk(S[1], l)[1], '解 2', { c: 'teal', bold: 1, dy: -22 }); }
          B.base2(g, 0, 0, { w: .2 }); g.dot(0, 0, { r: 8, c: 'orange', ring: 'white' }); g.handle('g', s.goal, { c: 'red', label: '目标' }); if (!S[0]) g.text(.5, -1.3, '够不到：|cos q₂| > 1，无解', { c: 'red', bold: 1, tag: true, fs: 16 });
        },
        info: s => s.S && s.S[0] ? s.S.map((q, i) => `解 ${i + 1}：\\(q_1\\)=${fmt(deg(LA.wrap(q[0])), 1)}°，\\(q_2\\)=${fmt(deg(q[1]), 1)}°`).join('<br>') : '无解'
      },
      {
        sec: 'C 解析逆解', title: '六轴臂：先送手腕，再转手',
        why: ['六个未知数、一堆三角函数，直接硬解几乎不可能。', '后三轴交于一点时，位置和姿态可以<b>分开</b>解，每半都是熟悉的小问题。', '日常：先把手伸到锁孔前，再转手腕对准钥匙｜工业现场：绝大多数工业六轴臂做成球形手腕，就是为了这个'],
        q: '六轴臂的逆解怎么手算？',
        body: R`<b>运动学解耦</b>（kinematische Entkopplung）：<ol><li>目标位姿 \({}^0_6\mathbf T=(\mathbf R,\mathbf p)\)。从末端沿 \(\mathbf z_6\) 倒退 \(d_6\)，得腕心 \(\mathbf p_w=\mathbf p-d_6\,\mathbf z_6\)</li><li>\(q_1=\operatorname{atan2}(p_{w,y},p_{w,x})\)，手臂平面就定了</li><li>在这个竖直平面里，大臂 + 小臂是上一步的<b>双连杆</b>，解出 \(q_2,q_3\)</li><li>剩下的旋转 \({}^3_6\mathbf R={}^0_3\mathbf R^{\top}\mathbf R\) 由手腕完成：它等于 \(\mathbf R_z(q_4)\mathbf R_y(q_5)\mathbf R_z(q_6)\)，读出三个角</li></ol>肩（前 / 后）× 肘（上 / 下）× 腕（翻 / 不翻）= 最多 <b>8 组</b>解。`,
        bodyS: '夹爪要插进一个插座。先不管怎么转，只问：<b>手腕</b>该停在哪？从插座往后退一个手掌的长度就是。<br>把手腕送过去（肩和肘的事），再原地转手对准（手腕的事）。切换开关，手臂换成完全不同的姿势，夹爪却停在<b>同一个地方</b>。',
        one: '退到腕心 → 前三轴解位置 → 后三轴解姿态，最多 8 组解。', next: '手腕不是球形，或者关节更多，公式就推不出来了，怎么办？',
        hard: R`由 \({}^3_6\mathbf R=\mathbf R_z(q_4)\mathbf R_y(q_5)\mathbf R_z(q_6)\) 乘开，看第 3 列和第 3 行：\[r_{33}=c_5,\quad(r_{13},r_{23})=(c_4s_5,\ s_4s_5),\quad(r_{31},r_{32})=(-s_5c_6,\ s_5s_6)\]所以 \(q_5=\pm\arccos r_{33}\)，\(q_4=\operatorname{atan2}(r_{23}/s_5,\ r_{13}/s_5)\)，\(q_6=\operatorname{atan2}(r_{32}/s_5,\ -r_{31}/s_5)\)。\(s_5=0\) 时除不了：这正是腕部奇异，只有 \(q_4+q_6\) 有意义。`,
        scene: '3d', cam: { target: [.3, 0, .55], r: 3.2, th: -1.1, ph: .32 },
        knobs: [{ type: 'chips', k: 'sh', label: '肩', opts: [[1, '朝前'], [-1, '朝后']], val: 1 }, { type: 'chips', k: 'el', label: '肘', opts: [[-1, '在上'], [1, '在下']], val: -1 }, { type: 'chips', k: 'wr', label: '腕', opts: [[1, '不翻'], [-1, '翻转']], val: 1 }, { k: 'x', label: R`目标 \(x\)`, min: .3, max: .75, step: .01, val: .6, unit: ' m' }, { k: 'p', label: '夹爪俯仰', min: 60, max: 180, step: 1, val: 120, fmt: D }],
        build(w, s) { w.ground({ size: 3, step: .25 }); s.bot = B.robot6(w, { op: .85 }); s.f = w.frame(I(4), .26); s.wc = w.sphere([0, 0, 0], .07, { c: 'yellow' }); s.bk = w.arrow([0, 0, 0], [0, 0, 1], { c: 'yellow', r: .014 }); s.tri = w.line([[0, 0, .4], [0, 0, 1]], { c: 'red', r: .009 }); s.l = [w.label('w', '腕心', [0, 0, 0], 'gold'), w.label('t', '目标位姿', [0, 0, 0], 'red')]; s.q = null; },
        tick(w, s, t, dt) { const T = rt(roty(rad(s.p)), [s.x, .15, .45]), q = B.ik6(T, s.sh, s.el, s.wr); s.no = !q; if (q) { s.g = q; if (!s.q) s.q = q.slice(); s.q = s.q.map((v, i) => v + LA.wrap(q[i] - v) * (1 - Math.exp(-dt * 5))); } if (!s.q) s.q = [0, 1.2, .9, 0, .6, 0]; s.bot.set(s.q); const p = LA.t(T), c = add(p, scale(zc(T), -.18)); s.f.set(T); s.wc.at(c); s.bk.set(p, c); const e = q ? LA.t(B.fk6(q)[2]) : c; s.tri.set([[0, 0, .4], e, c]); s.l[0].at(add(c, [0, 0, .06])); s.l[1].at(add(p, [.05, 0, -.18])); },
        info: s => s.no ? '这一组解不存在：腕心超出了大臂 + 小臂的范围' : s.g ? `\\(\\mathbf q\\) = (${s.g.map(v => fmt(deg(v), 0)).join(', ')})°，代回正运动学误差为 0` : ''
      },
      {
        sec: 'D 数值逆解', title: '不会推公式？一步步逼近',
        why: ['解析解要靠特殊结构。结构一般时，只能让计算机逼近。', '手里正好有雅可比：它告诉我"关节动一点，末端走多少"。', '日常：蒙眼找门把手，摸一下、挪一点、再摸一下｜工业现场：带偏置手腕的协作机器人、人形机器人都用数值逆解'],
        q: '没有公式，怎么找到关节角？',
        body: R`误差 \(\mathbf e=\mathbf x_d-\mathbf x(\mathbf q)\)（目标 − 当前）。小范围内 \(\Delta\mathbf x\approx\mathbf J\Delta\mathbf q\)，所以令 \(\mathbf J\Delta\mathbf q=\mathbf e\)：\[\mathbf q\leftarrow\mathbf q+\mathbf J^{-1}(\mathbf q)\,\mathbf e\]反复做，直到 \(\|\mathbf e\|\) 足够小。这就是<b>牛顿–拉夫森法</b>（Newton-Raphson-Verfahren）。靠近解时误差大约每步<b>平方</b>一次，几步就够。代价：只找到<b>离起点近</b>的一组解，起点太偏或靠近奇异可能失败。实际机器人每毫秒做一次，上一刻的角度就是很好的起点。`,
        bodyS: '在大雾里走向一座灯塔：看清方向，迈一步，停下来重新看，再迈一步。地是弯的，所以第一步不会正好踩到，但<b>每看一次就准很多</b>。<br>点"迭代一次"，看手臂跳几下就贴上目标，右上角的误差一路掉到微米以下。拖动目标，再来一次。',
        one: '误差 → 乘 J 的逆 → 改关节角，重复几次。', next: '如果途中 J 接近奇异，这个逆会爆掉吗？',
        ex: { q: R`\(l_1=l_2=1\)，当前 \(\mathbf q=(0,90^\circ)\)，末端在 \((1,1)\)。目标 \((1.2,\ 1.1)\)。做一次牛顿迭代。`, s: [R`\(\mathbf e=(0.2,0.1)\)，\(\mathbf J=\begin{bmatrix}-1&-1\\1&0\end{bmatrix}\)`, R`解 \(\mathbf J\Delta\mathbf q=\mathbf e\)：第 2 行 \(\Delta q_1=0.1\)；第 1 行 \(-0.1-\Delta q_2=0.2\Rightarrow\Delta q_2=-0.3\)`, R`新 \(\mathbf q=(5.73^\circ,\ 72.81^\circ)\)，末端 \((1.194,\ 1.080)\)`], a: '误差从 0.224 m 降到 0.021 m，一步缩小 10 倍' },
        scene: '2d', view: { x: [-1.4, 3.1], y: [-1.3, 2.3] }, drag: '拖动红色目标点',
        knobs: [{ type: 'button', label: '迭代一次', on(s) { s.go = (s.go || 0) + 1; } }, { type: 'button', label: '回到起点', on(s) { s.H = null; } }],
        init(s) { s.goal = [.2, 1.55]; },
        draw(g, s, t) {
          const l = [1, 1], key = s.goal.map(x => x.toFixed(3)).join(); if (!s.H || s.key !== key) { s.H = [[rad(-15), rad(60)]]; s.key = key; s.t0 = t; s.go = 0; } const err = q => norm(sub(s.goal, B.fk(q, l)[2])), q = s.H[s.H.length - 1]; if ((s.go > 0 || t - s.t0 > 1.1) && s.H.length < 9 && err(q) > 1e-10) { const d = solve(B.jac(q, l), sub(s.goal, B.fk(q, l)[2])) || [.1, .1]; s.H.push(add(q, d.map(x => clamp(x, -1.2, 1.2)))); s.go = 0; s.t0 = t; }
          g.grid(1); g.circle(0, 0, 2, { c: 'gray', dash: true, w: 1.2 }); B.base2(g, 0, 0, { w: .2 }); s.H.slice(0, -1).forEach((h, i) => B.arm2(g, B.fk(h, l), { c: 'gray', a: .16 + .3 * i / s.H.length, w: 8 })); g.path([...s.H.map(h => B.fk(h, l)[2])], { c: 'orange', w: 2, dash: true }); B.arm2(g, B.fk(s.H[s.H.length - 1], l)); g.handle('g', s.goal, { c: 'red', label: '目标', max: [1.9, 1.9], min: [-1.3, -1.2] });
          g.text(3.05, 2.2, '末端误差 / m', { align: 'right', bold: 1, fs: 13 }); s.H.forEach((h, i) => { const e = err(h); g.text(3.05, 2.2 - .17 * (i + 1), `第 ${i} 步　${e < 1e-9 ? '<1e-9' : e > .001 ? fmt(e, 4) : e.toExponential(1).replace('-', '−')}`, { align: 'right', mono: 1, fs: 13, c: e < 1e-4 ? 'green' : 'ink' }); });
        },
        info: s => s.H ? `已迭代 ${s.H.length - 1} 次，\\(\\mathbf q\\) = (${s.H[s.H.length - 1].map(v => fmt(deg(v), 2)).join(', ')})°。每步每个角最多改 1.2 rad，防止跳飞` : ''
      },
      {
        sec: 'D 数值逆解', title: '擦着奇异走：阻尼最小二乘',
        why: ['牛顿法每步要乘 J 的逆，奇异附近这个逆会给出天文数字般的速度。', '真机速度有限，与其报警停机，不如<b>允许末端偏一点点</b>。', '日常：急转弯时宁可稍微压线，也不猛打方向盘｜工业现场：遥操作和协作机器人几乎都带这个保护'],
        q: '靠近奇异时，关节速度怎么不爆掉？',
        body: R`<b>阻尼最小二乘</b>（gedämpfte Pseudoinverse，DLS）：同时压小误差和关节速度，\[\min_{\dot{\mathbf q}}\ \|\mathbf J\dot{\mathbf q}-\dot{\mathbf x}\|^2+\lambda^2\|\dot{\mathbf q}\|^2\]解为\[\dot{\mathbf q}=\mathbf J^{\top}(\mathbf J\mathbf J^{\top}+\lambda^2\mathbf I)^{-1}\dot{\mathbf x}\]某方向的奇异值为 \(\sigma\) 时，普通逆放大 \(1/\sigma\) 倍，阻尼版放大 \(\sigma/(\sigma^2+\lambda^2)\) 倍，最大只有 \(1/(2\lambda)\)。代价是末端会偏离直线。画面：末端沿直线从肩膀旁边 \(h\) 处擦过（两杆等长，折叠奇异）。`,
        bodyS: '沿一条线从自己脖子旁边把杯子端过去，胳膊得猛地甩一圈。<br>灰色手臂<b>死守直线</b>，甩得飞快，红色速度曲线冲出一个尖峰；蓝色手臂愿意<b>绕一点点弯</b>，速度就平缓多了。λ 是"有多愿意妥协"：太小没用，太大就走歪了。',
        one: '加一点 λ²，用小偏差换有限的关节速度。', next: '控制和动力学还要用加速度，雅可比对加速度也管用吗？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'h', label: R`离肩膀的距离 \(h\)`, min: .03, max: .4, step: .01, val: .08, unit: ' m' }, { k: 'lam', label: R`阻尼 \(\lambda\)`, min: 0, max: .4, step: .01, val: .1 }],
        draw(g, s, t) {
          const v = .6, Tm = 4, run = lam => { let q = B.ik2(-1.2, s.h, 1, 1, 1); const o = []; for (let i = 0; i <= 800; i++) { const u = i * .005, xd = [-1.2 + v * u, s.h], p = B.fk(q, [1, 1])[2], w = dls(B.jac(q, [1, 1]), add([v, 0], scale(sub(xd, p), 6)), lam); if (i % 4 === 0) o.push({ t: u, q, n: norm(w), p, e: norm(sub(xd, p)) }); q = add(q, w, .005); } return o; }, A = B.memo(s, 'a', [s.h], () => run(1e-4)), C = B.memo(s, 'c', [s.h, s.lam], () => run(Math.max(s.lam, 1e-4))), u = Math.min(t % (Tm + .8), Tm), i = Math.min(200, Math.round(u / .02)), p = g.panel(0, 0, .52, 1, { x: [-1.5, 1.5], y: [-1.4, 1.9], free: false, title: '灰：普通逆　蓝：阻尼版' });
          p.line(-1.3, s.h, 1.3, s.h, { c: 'gold', dash: true, w: 2 }); B.arm2(p, B.fk(A[i].q, [1, 1]), { c: 'gray', a: .4, w: 8 }); p.path(C.slice(0, i + 1).map(r => r.p), { c: 'blue', w: 2.5 }); B.arm2(p, B.fk(C[i].q, [1, 1])); B.base2(p, 0, 0, { w: .16 }); const M = 10; B.plot(g, [.54, 0, 1, 1], { title: '关节速度大小 rad/s', x: [0, Tm], y: [0, M], xt: [0, 1, 2, 3, 4], yt: [0, 2, 4, 6, 8, 10], xl: 't / s', now: u, series: [{ pts: A.map(r => [r.t, r.n]), c: 'gray', to: u }, { pts: C.map(r => [r.t, r.n]), c: 'blue', to: u }] }); s.m = [Math.max(...A.map(r => r.n)), Math.max(...C.map(r => r.n)), Math.max(...C.map(r => r.e))];
        },
        info: s => s.m ? `峰值：普通逆 <b>${fmt(s.m[0], 1)}</b>，阻尼版 <b>${fmt(s.m[1], 1)}</b> rad/s；末端最大偏差 ${fmt(s.m[2] * 1000, 0)} mm` : ''
      },
      {
        sec: 'D 数值逆解', title: '加速度层：再求一次导数',
        why: ['第 8 章的运动方程和第 14 章的控制都用加速度说话。', '这一步把速度公式再对时间求一次导数。', '日常：挥手打招呼时，肩和肘一起决定手的快慢｜工业现场：高速搬运时，关节和末端的加速度都不能超限'],
        g: { q: '两个关节都匀速转（关节加速度为零）。末端会走匀速直线吗？', o: ['会，没有加速度就是匀速直线', '不会，末端照样有加速度', '只有伸直时会'], a: 1, why: '姿势一直在变，雅可比也跟着变，所以同样的关节转速翻译出的末端速度一直在变。' },
        q: '末端加速度和关节加速度是什么关系？',
        body: R`对 \(\dot{\mathbf x}=\mathbf J\dot{\mathbf q}\) 求导，乘积法则给出两项：\[\ddot{\mathbf x}=\mathbf J\ddot{\mathbf q}+\dot{\mathbf J}\dot{\mathbf q}\]\(\dot{\mathbf J}\dot{\mathbf q}\) 就是第 4 章的向心项和科氏项。双连杆（\(\omega_2=\dot q_1+\dot q_2\)）：\[\dot{\mathbf J}\dot{\mathbf q}=-\begin{bmatrix}l_1c_1\dot q_1^2+l_2c_{12}\omega_2^2\\l_1s_1\dot q_1^2+l_2s_{12}\omega_2^2\end{bmatrix}\]反过来，给定末端加速度求关节加速度：\[\ddot{\mathbf q}=\mathbf J^{-1}(\ddot{\mathbf x}-\dot{\mathbf J}\dot{\mathbf q})\]`,
        bodyS: '两个人都按<b>固定的节奏</b>转圈，手里牵的风筝却画出弯弯的花。节奏没变，姿势一直在变，所以风筝的速度一直在变。<br>第二种模式：关节悄悄加减速，专门把那一份"弯"补掉，末端就走出一条<b>笔直</b>的匀速线。',
        one: R`\(\ddot{\mathbf x}=\mathbf J\ddot{\mathbf q}+\dot{\mathbf J}\dot{\mathbf q}\)：第二项来自姿势在变。`, next: '关节数正好时逆解有有限组。关节多出来时，会发生什么？',
        ex: { q: R`\(l_1=1,\ l_2=0.8\)，\(\mathbf q=(0,90^\circ)\)，\(\dot{\mathbf q}=(1,2)\)，\(\ddot{\mathbf q}=(2,1)\)。用雅可比求末端加速度。`, s: [R`\(\mathbf J=\begin{bmatrix}-0.8&-0.8\\1&0\end{bmatrix}\)，\(\mathbf J\ddot{\mathbf q}=(-2.4,\ 2)\)`, R`\(\omega_2=3\)：\(\dot{\mathbf J}\dot{\mathbf q}=-(1\times1+0,\ 0+0.8\times9)=(-1,\ -7.2)\)`, R`相加：\((-3.4,\ -5.2)\)`], a: '(−3.4, −5.2) m/s²，和第 4 章逐节递推的结果完全一样' },
        scene: '2d', view: { x: [-1.7, 2.6], y: [-.7, 2.3] },
        knobs: [{ type: 'chips', k: 'm', label: '关节加速度', opts: [['z', '为 0（匀速转）'], ['c', '补偿掉第二项']], val: 'z' }],
        draw(g, s, t) {
          const l = [1, .8], S = B.memo(s, 'S', s.m, () => B.sim(x => { const q = [x[0], x[1]], w = [x[2], x[3]], a = s.m === 'z' ? [0, 0] : solve(B.jac(q, l), scale(jdq(q, w, l), -1)) || [0, 0]; return [...w, ...a]; }, [rad(-15), rad(75), .55, .6], 2.4, .01, 1)), u = Math.min(t % 3.4, 2.4), o = B.at(S, u).x, q = o.slice(0, 2), w = o.slice(2), J = B.jac(q, l), P = B.fk(q, l), jd = jdq(q, w, l), e = P[2]; g.grid(1); B.base2(g, 0, 0, { w: .18 }); if (!s.locked) g.path(S.filter(r => r.t <= u).map(r => B.fk(r.x, l)[2]), { c: 'red', w: 3 }); B.arm2(g, P); if (s.locked) return;
          g.arrow(...e, ...add(e, scale(mul(J, w), .45)), { c: 'green', w: 3.5 }); g.text(...add(e, scale(mul(J, w), .5)), '速度', { c: 'green', bold: 1, fs: 13, dy: -6 }); const c = s.m === 'z' ? jd : [0, 0]; g.arrow(...e, ...add(e, scale(jd, .4)), { c: 'purple', w: 3.5 }); g.text(...add(e, scale(jd, .44)), '姿势在变', { c: 'purple', bold: 1, dx: -10, dy: 10, fs: 13 }); if (s.m === 'c') { g.arrow(...e, ...add(e, scale(jd, -.4)), { c: 'orange', w: 3.5 }); g.text(...add(e, scale(jd, -.44)), '关节加减速', { c: 'orange', bold: 1, dx: 14, fs: 13 }); } s.a = norm(c); s.vv = norm(mul(J, w));
        },
        info: s => s.vv ? `末端速度 ${fmt(s.vv)} m/s，末端加速度 <b>${fmt(s.a)}</b> m/s²${s.m === 'c' ? '：两支箭头正好抵消，走匀速直线' : '：关节匀速，末端仍在加速'}` : ''
      }
    ],
    quiz: [
      { q: R`平面 2R，\(l_1=l_2=1\)，\(\mathbf q=(0,90^\circ)\)。雅可比 \(\mathbf J_T\) 的第 2 列是？`, o: [R`\((-1,\ 0)^{\top}\)`, R`\((-1,\ 1)^{\top}\)`, R`\((0,\ 1)^{\top}\)`, R`\((1,\ 0)^{\top}\)`], a: 0, e: R`关节 2 到末端的向量是 \((0,1)\)，逆时针转 90° 得 \((-1,0)\)。\((-1,1)\) 是第 1 列（肩膀到末端是 \((1,1)\)）。` },
      { q: '六轴臂某个移动关节对应的雅可比列，下半（转动）部分是？', o: ['关节轴方向 z', 'z 叉乘力臂', '零向量', '单位阵的一列'], a: 2, e: '移动关节不改变姿态，对角速度没有贡献。它的上半部分才是轴方向 z。' },
      { q: '双连杆 l₁ = 1、l₂ = 0.7。哪种情况是奇异位形？', o: ['q₁ = 0，q₂ = 90°', 'q₁ = 90°，q₂ = 45°', 'q₁ = 45°，q₂ = −90°', 'q₁ = 30°，q₂ = 180°'], a: 3, e: R`\(\det\mathbf J=l_1l_2\sin q_2\)，只看 \(q_2\)：0 或 180° 时为零，与 \(q_1\) 无关。` },
      { q: '带球形手腕的六轴臂最多有几组逆解？', o: ['2', '8', '4', '1'], a: 1, e: '肩 2 种 × 肘 2 种 × 腕 2 种 = 8。实际还要去掉超出关节限位和会碰撞的。' },
      { q: R`阻尼最小二乘里把 \(\lambda\) 调大，会怎样？`, o: ['关节变慢，末端误差变大', '关节变快，末端跟得更准', '机构的奇异点从此彻底消失', '逆解从此变得不唯一'], a: 0, e: 'λ 惩罚关节速度。奇异点由机构决定，一直都在；阻尼只是让经过它时不发疯。' },
      { q: '牛顿法求逆解时，最后收敛到哪一组解？', o: ['固定是肘在上的那一组，和起点无关', '关节角绝对值加起来最小的那一组', '随机挑一组解，每次算的都不一样', '多半是离起点近的解，也可能不收敛'], a: 3, e: '每步都从当前角度往误差减小的方向走，所以结果取决于起点。起点太远或经过奇异时可能跳到别的解，甚至失败。' }
    ],
    drills: [
      { q: R`平面伸缩臂（RP）：转角 \(\varphi\)，长度 \(d\)，末端 \((d\cos\varphi,\ d\sin\varphi)\)。写出 \(\mathbf J_T\)，求行列式，并说出奇异位形。`, en: R`Planar RP arm with rotation angle \(\varphi\), length \(d\) and end effector at \((d\cos\varphi,\ d\sin\varphi)\). Write down \(\mathbf J_T\), compute its determinant and state the singular configurations.`, de: R`Ebener RP-Arm mit Drehwinkel \(\varphi\), Länge \(d\) und Endeffektor bei \((d\cos\varphi,\ d\sin\varphi)\). Geben Sie \(\mathbf J_T\) an, berechnen Sie die Determinante und nennen Sie die singulären Stellungen.`, s: [R`\(\partial/\partial\varphi\)：\((-d\sin\varphi,\ d\cos\varphi)\)；\(\partial/\partial d\)：\((\cos\varphi,\ \sin\varphi)\)`, R`\(\mathbf J_T=\begin{bmatrix}-d\sin\varphi&\cos\varphi\\d\cos\varphi&\sin\varphi\end{bmatrix}\)`, R`\(\det=-d\sin^2\varphi-d\cos^2\varphi=-d\)`], a: R`\(\det\mathbf J_T=-d\)，只有 \(d=0\)（末端缩回转轴上）时奇异，这时转动推不动末端` },
      { q: R`平面 3R：\(l=(1,\ 0.8,\ 0.3)\)，\(\mathbf q=(0,90^\circ,0)\)。写出包含末端朝向 \(\varphi=q_1+q_2+q_3\) 的 3×3 雅可比，并求行列式。`, en: R`Planar 3R arm: \(l=(1,\ 0.8,\ 0.3)\), \(\mathbf q=(0,90^\circ,0)\). Write down the 3×3 Jacobian that includes the end-effector orientation \(\varphi=q_1+q_2+q_3\), and compute its determinant.`, de: R`Ebener 3R-Arm: \(l=(1,\ 0.8,\ 0.3)\), \(\mathbf q=(0,90^\circ,0)\). Stellen Sie die 3×3-Jacobi-Matrix einschließlich der Endeffektororientierung \(\varphi=q_1+q_2+q_3\) auf und berechnen Sie ihre Determinante.`, s: [R`末端 \((1,\ 1.1)\)；肘 \((1,0)\)；腕 \((1,0.8)\)`, R`三列上半：\((-1.1,1)\)、\((-1.1,0)\)、\((-0.3,0)\)；第三行全是 1`, R`\(\mathbf J=\begin{bmatrix}-1.1&-1.1&-0.3\\1&0&0\\1&1&1\end{bmatrix}\)`, R`按第 2 行展开：\(\det=-1\cdot\big((-1.1)(1)-(-0.3)(1)\big)=0.8\)`], a: R`\(\det\mathbf J=0.8=l_1l_2\sin q_2\)，第 3 根杆不影响奇异` },
      { q: R`双连杆 \(l_1=l_2=1\)，目标 \((0.866,\ 1.5)\)。求两组逆解，并判断从当前 \(\mathbf q=(80^\circ,-40^\circ)\) 出发该选哪组。`, en: R`Two-link arm with \(l_1=l_2=1\), target \((0.866,\ 1.5)\). Compute both inverse kinematic solutions and decide which one to choose when starting from the current configuration \(\mathbf q=(80^\circ,-40^\circ)\).`, de: R`Zweigelenkarm mit \(l_1=l_2=1\), Zielpunkt \((0.866,\ 1.5)\). Bestimmen Sie beide Lösungen der inversen Kinematik und entscheiden Sie, welche ausgehend von der aktuellen Stellung \(\mathbf q=(80^\circ,-40^\circ)\) gewählt werden sollte.`, s: [R`\(r^2=0.75+2.25=3\)，\(\cos q_2=(3-2)/2=0.5\Rightarrow q_2=\pm60^\circ\)`, R`方位角 60°；\(\beta=\operatorname{atan2}(\pm0.866,1.5)=\pm30^\circ\)`, R`两组：\((30^\circ,60^\circ)\) 和 \((90^\circ,-60^\circ)\)`, '离当前姿势：第一组要改 50° 和 100°，第二组只改 10° 和 20°'], a: '(30°, 60°)、(90°, −60°)，选后者' },
      { q: '（概念）六轴臂沿直线焊接，走到某处第 4、6 轴突然飞快地反向转动，末端却几乎没变。发生了什么？给出两种处理办法。', en: R`(Conceptual) While a six-axis arm welds along a straight line, joints 4 and 6 suddenly spin rapidly in opposite directions at one point, although the end effector barely moves. What has happened? Give two remedies.`, de: R`(Verständnisfrage) Ein Sechsachsroboter schweißt entlang einer Geraden. An einer Stelle drehen die Gelenke 4 und 6 plötzlich sehr schnell gegensinnig, obwohl sich der Endeffektor kaum bewegt. Was ist passiert? Nennen Sie zwei Abhilfen.`, s: ['第 4、6 轴同时反向快转，说明两轴接近平行，即 q₅ ≈ 0：腕部奇异', '普通逆在这里把很小的末端误差放大成很大的关节速度', '办法一：改工件摆放或工具安装角，让整条路径的 q₅ 远离 0', '办法二：用阻尼最小二乘，或改用关节插补通过这一小段，允许小偏差'], a: '穿过腕部奇异；移开路径，或在奇异附近牺牲一点精度' }
    ],
    summary: [
      { t: '雅可比', d: '关节速度 → 末端速度，每列一个关节', f: R`\dot{\mathbf x}=\mathbf J(\mathbf q)\,\dot{\mathbf q}` },
      { t: '一列怎么写', d: '转动关节：推 + 拧；移动关节：只推', f: R`\begin{bmatrix}\mathbf z_{i-1}\times(\mathbf p-\mathbf o_{i-1})\\\mathbf z_{i-1}\end{bmatrix}` },
      { t: '奇异', d: '掉秩，丢一个方向，关节速度爆炸', f: R`\det\mathbf J=0` },
      { t: '双连杆逆解', d: '余弦定理，正负号给两组解', f: R`\cos q_2=\frac{r^2-l_1^2-l_2^2}{2l_1l_2}` },
      { t: '数值逆解', d: '误差乘 J 的逆，反复修正；奇异附近加阻尼', f: R`\Delta\mathbf q=\mathbf J^{\top}(\mathbf J\mathbf J^{\top}+\lambda^2\mathbf I)^{-1}\mathbf e` },
      { t: '加速度层', d: '姿势在变，多出一项', f: R`\ddot{\mathbf x}=\mathbf J\ddot{\mathbf q}+\dot{\mathbf J}\dot{\mathbf q}` }
    ],
    read: [
      { b: 'mr', s: '第 5 章 5.1 与 5.3 节、第 6 章 6.1–6.2 节', t: '读雅可比、奇异分析、解析和数值逆解。' },
      { b: 'sic', s: '第 3 章 Differential Kinematics and Statics', t: '读几何雅可比和逆运动学算法。' }
    ]
  });
  function pp(u) { return [-u[1], u[0]]; }
})();
