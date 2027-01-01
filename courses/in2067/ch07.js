/* IN2067 第 7 章：静力与关节力矩。力矩 → 向内传递 → 虚功得 τ=JᵀF → 姿势、奇异、对偶 → 力旋量换系 */
(function () {
  const { rot2, rotz, roty, mul, rt, I, T: tr, fmt, seg, rad, add, sub, scale, lerp, clamp, norm, cross } = LA, PI = Math.PI, L = LIB_in2067, deg = L.deg, G = 9.81;
  const c = Math.cos, sn = Math.sin, l0 = [.5, .4];
  /* 关节处的力矩指示弧：v 为力矩，m 为满刻度 */
  const tq = (g, x, y, v, m, col, lab) => { const a = clamp(v / m, -1, 1) * 2.6; if (Math.abs(a) > .06) L.turn(g, x, y, .13, PI / 2, PI / 2 + a, { c: col, w: 5 }); if (lab) g.text(x, y, lab, { c: col, bold: 1, fs: 14, ...(/τ₁/.test(lab) ? { dx: -76, dy: 2 } : { dy: 34 }) }); };
  const ell = (A, x, y, k) => LA.range(49, i => { const a = i / 48 * 2 * PI, v = mul(A, [c(a), sn(a)]); return [x + k * v[0], y + k * v[1]]; });

  RCI.chapter(7, {
    title: '静力与关节力矩', en: 'Statics and Joint Torques',
    intro: { need: '第 6 章的雅可比矩阵 J 和奇异；力是有方向的箭头，单位牛（N）。', goals: ['用力臂叉乘力算力矩，判断正负', '从末端向底座逐杆传递力，手算 2R 的关节力矩', R`用虚功原理推出 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\) 并熟练使用`, '说明奇异位形下关节力矩和末端力的关系有什么特别', '把传感器量到的力和力矩换算到工具尖'] },
    steps: [
      {
        sec: 'A 力矩', title: '力矩 = 力臂 × 力',
        why: ['关节是转动的，电机能给的是"拧"的作用，不能直接给推力。', '力矩把"多大的力、按在哪、朝哪"合成一个数。', '日常：拧不动的螺母，换把长扳手就拧开了｜工业现场：拧紧工具按 N·m 标定，汽车螺栓都有规定力矩'],
        q: '同样 20 N 的力，为什么握在扳手尾端更管用？',
        body: R`<b>力矩</b>（torque / moment）是力的转动效果。从转轴到着力点的箭头是 \(\mathbf r\)，力是 \(\mathbf f\)：\[\mathbf n=\mathbf r\times\mathbf f,\qquad n_z=r_xf_y-r_yf_x\]单位 N·m，逆时针为正。大小也等于\[|\mathbf n|=|\mathbf f|\cdot d,\qquad d=|\mathbf r|\sin\alpha\]\(d\) 是<b>力臂</b>：转轴到力的作用线的垂直距离。力正对着转轴推时 \(d=0\)，再大的力也拧不动。`,
        bodyS: '推门时，手按在门把手上，轻轻一推就开；按在合页旁边，累得够呛也推不动；朝着合页的方向顶，门更是纹丝不动。<br>画面里的<b>紫色虚线</b>就是"有效长度"。转一转力的方向，看它怎样变短、变成零。',
        one: '力矩 = 力 × 转轴到力作用线的垂直距离。', next: '手臂只是举着不动，电机也要出力矩吗？',
        ex: { q: R`\(\mathbf r=(0.3,\,0.1)\) m，\(\mathbf f=(-5,\,20)\) N，求力矩。`, s: [R`\(n_z=r_xf_y-r_yf_x\)`, R`\(=0.3\times20-0.1\times(-5)=6+0.5\)`], a: R`\(6.5\) N·m，逆时针` },
        mis: '把力臂当成"转轴到着力点的距离"——要取到力的作用线的垂直距离，只有力垂直于杆时两者才相等。',
        scene: '2d', view: { x: [-.18, .62], y: [-.32, .4] },
        knobs: [{ k: 'a', label: '力与扳手的夹角', min: 0, max: 180, step: 1, val: 60, fmt: deg }, { k: 'r', label: '握在哪里（m）', min: .05, max: .4, step: .01, val: .35 }, { k: 'F', label: '力（N）', min: 5, max: 40, step: 1, val: 20 }],
        draw(g, s, t) {
          const w = .1, a = w + rad(s.a), P = [s.r * c(w), s.r * sn(w)], u = [c(a), sn(a)], n = s.r * s.F * sn(rad(s.a)), F = scale(u, s.F * .008); s.n = n;
          g.path(LA.range(6, i => [.055 * c(i * PI / 3), .055 * sn(i * PI / 3)]), { close: true, fill: 'gray', fa: .5, c: 'ink', w: 2 }); g.line(0, 0, .43 * c(w), .43 * sn(w), { c: 'gray', w: 16 }); g.dot(0, 0, { r: 6, c: 'ink' });
          g.line(P[0] - u[0], P[1] - u[1], P[0] + u[0], P[1] + u[1], { c: 'red', dash: true, w: 1.2, a: .6 }); const h = sub(P, scale(u, LA.dot(P, u))); if (norm(h) > .012) { g.line(0, 0, ...h, { c: 'purple', w: 4, dash: true }); g.text(...scale(h, .55), '力臂 d', { c: 'purple', bold: 1, dx: h[0] > 0 ? 34 : -34, dy: 6 }); }
          g.arrow(...P, ...add(P, F), { c: 'red', w: 5, label: 'f' }); if (Math.abs(n) > .1) L.turn(g, 0, 0, .12, 2.2, 2.2 + clamp(n / 8, 0, 1) * 3 * (.6 + .4 * seg(t, 0, 1)), { c: 'orange', w: 5 }); g.text(-.05, -.2, `力矩 ${fmt(n, 1)} N·m`, { c: 'orange', bold: 1, fs: 16 });
        },
        info: s => s.n == null ? '' : `力臂 d = ${fmt(s.r * sn(rad(s.a)), 3)} m　力矩 = ${s.F} × ${fmt(s.r * sn(rad(s.a)), 3)} = <b>${fmt(s.n, 2)}</b> N·m`
      },
      {
        sec: 'A 力矩', title: '举着不动时，电机在干什么',
        g: { q: '手臂水平举着一个箱子，一动不动。关节电机此时怎样？', o: ['不动就不用出力矩', '要出力矩，但对外不做功', '要出力矩，也在对外做功'], a: 1, why: '重力一直想把手臂转下去，电机必须给一个大小相等、方向相反的力矩。手臂没有移动，所以机械功为 0；不过电机线圈里有电流，会发热、会耗电。' },
        why: ['选电机之前，要弄清它在哪些时候得用力。', '静力平衡把"关节该给什么"变成一个一次方程。', '日常：端着盘子站在桌边等人｜工业现场：机器人停在半空时，电机和抱闸（关节里的刹车）各管什么'],
        q: '手臂停在半空时，关节电机那边发生什么？',
        body: R`<b>静力平衡</b>（static equilibrium）：物体不加速时，合力为 0，合力矩也为 0。<br>一根均匀杆，长 \(l\)、质量 \(m\)，重心在中点；末端挂着 \(m_p\) 的负载。对关节取力矩：\[\tau-mg\frac l2\cos\theta-m_pg\,l\cos\theta=0\]\[\tau=\left(\tfrac12m+m_p\right)g\,l\cos\theta\]\(\theta\) 从水平量起，\(g=9.81\) m/s²。<b>水平时最大，竖直时为 0</b>。取关节作为转轴有个好处：关节处的支撑力过转轴，力臂为 0，不用管它。`,
        bodyS: '提一桶水，手臂垂着很轻松；平举起来就很吃力。水没变重，变的是<b>水到肩膀的水平距离</b>。<br>拖动角度：橙色弧是电机要出的劲。手臂竖直时弧消失，放平时弧最长。',
        one: R`静止时 \(\tau\) 正好抵消重力的力矩，水平时最大。`, next: '好几节手臂连在一起，力是怎么一路传到底座的？',
        ex: { q: R`杆长 0.6 m、质量 4 kg（均匀），末端负载 3 kg，\(\theta=30^\circ\)。求力矩。`, s: [R`\(\tfrac12m+m_p=2+3=5\) kg`, R`\(5\times9.81\times0.6\times\cos30^\circ=29.43\times0.866\)`], a: R`\(25.5\) N·m` },
        scene: '2d', view: { x: [-.55, .95], y: [-.75, .95] },
        knobs: [{ k: 'th', label: R`\(\theta\)`, min: -90, max: 90, step: 1, val: 20, fmt: deg }, { k: 'mp', label: '负载（kg）', min: 0, max: 5, step: .5, val: 3 }],
        draw(g, s) {
          const a = s.locked ? 0 : rad(s.th), l = .6, m = 4, P = [l * c(a), l * sn(a)], M = scale(P, .5), k = .0075, tau = (m / 2 + s.mp) * G * l * c(a); s.tau = tau; L.arm(g, [a], [l], { w: 16 }); g.arrow(...M, M[0], M[1] - m * G * k, { c: 'green', w: 5, label: 'mg' }); if (s.mp > 0) { g.line(...P, P[0], P[1] - .07, { c: 'ink', w: 2 }); g.rect(P[0] - .06, P[1] - .19, .12, .12, { fill: 'orange', c: 'orange', fa: .4, r: 4 }); if (!s.locked) g.arrow(P[0], P[1] - .13, P[0], P[1] - .13 - s.mp * G * k, { c: 'red', w: 5, label: 'mₚg' }); }
          if (!s.locked) { g.line(0, 0, P[0], 0, { c: 'purple', w: 3, dash: true }); g.text(-.3, .32, `τ = ${fmt(tau, 1)} N·m`, { c: 'orange', bold: 1, fs: 16 }); if (tau > .8) L.turn(g, 0, 0, .17, .5, .5 + tau / 42 * 2.6, { c: 'orange', w: 5 }); } else g.text(-.3, .32, '电机：？', { c: 'orange', bold: 1, fs: 16 });
        },
        info: s => s.tau == null ? '' : `\\(\\tau=(2+${s.mp})\\times9.81\\times0.6\\times\\cos\\theta\\) = <b>${fmt(s.tau, 1)}</b> N·m`
      },
      {
        sec: 'B 逐杆传递', title: '力从手一路传回底座',
        q: '手推了一下墙，肩关节怎么知道要出多大力？',
        why: ['手上的力最后都要由底座来承担，中间经过每一根杆。', '速度从底座往外传，力正好反过来，从末端往里传。', '日常：拎重物时先手腕酸，再肘，最后腰也酸｜工业现场：算轴承和减速器受力，就靠这趟递推'],
        body: R`约定：\(\mathbf f_i\)、\(\mathbf n_i\) 是<b>杆 \(i-1\) 对杆 \(i\)</b> 施加的力和力矩；末端对环境施加的力就是 \(\mathbf f_{n+1}\)。先不算自重，每根杆静力平衡给出：\[{}^{i}\mathbf f_i={}^{i}_{i+1}\mathbf R\;{}^{i+1}\mathbf f_{i+1}\]\[{}^{i}\mathbf n_i={}^{i}_{i+1}\mathbf R\;{}^{i+1}\mathbf n_{i+1}+{}^{i}\mathbf p_{i+1}\times{}^{i}\mathbf f_i\]力原样传过去，力矩每过一根杆就<b>加上"力臂 × 力"</b>。电机只管绕自己轴的那一份，其余由轴承承担：\[\tau_i={}^{i}\mathbf n_i\cdot\hat{\mathbf z}\quad(\text{移动关节取 }{}^{i}\mathbf f_i\cdot\hat{\mathbf z})\]`,
        bodyS: '一排人搭着肩站着，最前面的人推了一下墙。<b>推力</b>原封不动地沿着队伍传到最后一个人；<b>拧劲</b>却各不相同：看这个人离推力所在的那条直线有多远。<br>紫色的力箭头在每个关节处都一样长。按默认的推力方向，越往里离得越远，橙色的弧一节比一节大；转动"推力方向"，拧劲可能变小，甚至变成零。',
        one: '力不变地往里传，力矩每过一杆加一次力臂乘力。', next: '拿 2R 臂把两行公式走完。',
        mis: '以为关节要承担全部的力和力矩——转动关节的电机只出绕轴的那一个分量，其余五个由结构和轴承扛着。',
        scene: '2d', view: { x: [-.45, 1.35], y: [-.35, 1.05] },
        knobs: [{ k: 'a', label: '推力方向', min: -180, max: 180, step: 5, val: 60, fmt: deg }, { k: 'F', label: '推力（N）', min: 5, max: 40, step: 1, val: 25 }],
        draw(g, s, t) {
          const l = [.42, .36, .3], q = [rad(50), rad(-40), rad(-45)], P = L.fk(q, l), f = [s.F * c(rad(s.a)), s.F * sn(rad(s.a))], n = [0, 1, 2].map(i => cross([...sub(P[3], P[i]), 0], [...f, 0])[2]), k = .009; s.n = n; L.arm(g, q, l, { c: ['blue', 'teal', 'green'], w: 13 }); g.arrow(...P[3], ...add(P[3], f, k), { c: 'red', w: 5, label: '手对外的力' });
          const u = (t * .55) % 4; [2, 1, 0].forEach((i, j) => { const z = t > 7 ? 1 : seg(u, j + .4, j + 1); if (z <= 0) return; g.arrow(...P[i], ...add(P[i], f, k), { c: 'purple', w: 4, a: .75 * z }); if (Math.abs(n[i]) > .3) L.turn(g, ...P[i], .1, 2, 2 + clamp(n[i] / 30, -1, 1) * 3 * z, { c: 'orange', w: 5, a: z }); g.text(...P[i], `${fmt(n[i], 1)}`, { c: 'orange', bold: 1, dy: 36, a: z }); });
        },
        info: s => s.n ? `关节力矩（N·m）：τ₃ = <b>${fmt(s.n[2], 1)}</b>　τ₂ = <b>${fmt(s.n[1], 1)}</b>　τ₁ = <b>${fmt(s.n[0], 1)}</b>` : ''
      },
      {
        sec: 'B 逐杆传递', title: '2R 手算：两个关节的力矩',
        why: ['考试常给手上的力，要求写出关节力矩的表达式。', '走一遍会发现，结果正好是上一章的 J 转了个方向。', '日常：算账从最后一笔往前推｜工业现场：第 8 章的动力学，第二趟就是这个过程再加上惯性力'],
        q: '把递推用到 2R 臂上，会得到什么？',
        body: R`力写在末端坐标系：\({}^{3}\mathbf f=(f_x,\,f_y,\,0)\)，\({}^{3}\mathbf n=\mathbf 0\)。<br><b>杆 2</b>（{3} 与 {2} 同向，\({}^{2}\mathbf p_3=(l_2,0,0)\)）：\[{}^{2}\mathbf f_2=(f_x,f_y,0),\quad {}^{2}\mathbf n_2=(0,0,\,l_2f_y)\]<b>杆 1</b>：\({}^{1}\mathbf f_1=(c_2f_x-s_2f_y,\ s_2f_x+c_2f_y,\ 0)\)，再加 \(l_1\hat{\mathbf x}\times{}^{1}\mathbf f_1\)：\[\begin{aligned}\tau_2&=l_2f_y\\\tau_1&=l_1s_2f_x+(l_2+l_1c_2)f_y\end{aligned}\]排成矩阵：\[\boldsymbol\tau=\begin{bmatrix}l_1s_2&l_1c_2+l_2\\0&l_2\end{bmatrix}{}^{3}\mathbf f\]对照上一章：这正是 \({}^{3}\mathbf J\) 的<b>转置</b>。`,
        bodyS: '把手上的推力拆成两份：<b>顺着前臂</b>（红）和<b>横着前臂</b>（绿）。手肘只感觉到横着的那份，因为顺着的那份正对着手肘，拧不动它。<br>肩膀两份都感觉得到，具体各占多少，要看手肘弯了多少。',
        one: R`2R 的结果：\(\boldsymbol\tau={}^{3}\mathbf J^{\top}\,{}^{3}\mathbf f\)。`, next: '力矩公式里冒出 J 的转置，是巧合吗？',
        ex: { q: R`\(l=(0.5,0.4)\)，\(\theta_2=90^\circ\)，\({}^{3}\mathbf f=(17,\,-9.8)\) N。求关节力矩。`, s: [R`\(\tau_2=0.4\times(-9.8)=-3.92\)`, R`\(\tau_1=0.5\times1\times17+(0.4+0)\times(-9.8)=8.5-3.92\)`], a: R`\(\tau=(4.58,\ -3.92)\) N·m` },
        scene: '2d', view: { x: [-.6, 1.2], y: [-.35, 1.15] },
        knobs: [{ k: 'fx', label: R`\(f_x\) 顺着前臂`, min: -30, max: 30, step: 1, val: 17 }, { k: 'fy', label: R`\(f_y\) 横着前臂`, min: -30, max: 30, step: 1, val: -10 }, { k: 'q2', label: R`\(\theta_2\)`, min: -150, max: 150, step: 1, val: 90, fmt: deg }],
        draw(g, s) {
          const b = rad(s.q2), q = [rad(30), b], P = L.fk(q, l0), h = q[0] + b, k = .0125, X = [c(h), sn(h)], Y = [-sn(h), c(h)], e = P[2], x = add(e, X, s.fx * k), y = add(e, Y, s.fy * k), f = add(x, Y, s.fy * k); s.t = [.5 * sn(b) * s.fx + (.4 + .5 * c(b)) * s.fy, .4 * s.fy]; L.arm(g, q, l0, { c: ['blue', 'teal'], w: 14 });
          if (s.fx) g.arrow(...e, ...x, { c: 'red', w: 5, label: 'fx' }); if (s.fy) g.arrow(...e, ...y, { c: 'green', w: 5, label: 'fy' }); if (s.fx && s.fy) { g.line(...x, ...f, { c: 'gray', dash: true }); g.line(...y, ...f, { c: 'gray', dash: true }); g.arrow(...e, ...f, { c: 'purple', w: 4 }); } tq(g, ...P[0], s.t[0], 25, 'orange', 'τ₁ = ' + fmt(s.t[0], 1)); tq(g, ...P[1], s.t[1], 25, 'orange', 'τ₂ = ' + fmt(s.t[1], 1));
        },
        info: s => s.t ? `\\(\\tau_2=0.4f_y\\) = <b>${fmt(s.t[1])}</b>　\\(\\tau_1=0.5s_2f_x+(0.4+0.5c_2)f_y\\) = <b>${fmt(s.t[0])}</b> N·m` : ''
      },
      {
        sec: 'C 转置关系', title: '虚功：为什么是 J 的转置',
        why: ['逐杆传递能算，但看不出为什么会出现 J。', '用能量看一眼就明白：关节做的功，全都变成手做的功。', '日常：杠杆省力就要多走距离，两头做的功相等｜工业现场：换任何结构的机械臂，只要有 J 就有力矩公式'],
        q: R`\(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\) 从哪里来？`,
        body: R`设想每个关节转动一点点 \(\delta\mathbf q\)，手随之移动 \(\delta\mathbf x\)。慢慢动、没有摩擦、不计自重，能量守恒要求两头的功相等：\[\underbrace{\mathbf F^{\top}\delta\mathbf x}_{\text{手对外做的功}}=\underbrace{\boldsymbol\tau^{\top}\delta\mathbf q}_{\text{关节做的功}}\]上一章说过 \(\delta\mathbf x=\mathbf J\,\delta\mathbf q\)，代入：\[\mathbf F^{\top}\mathbf J\,\delta\mathbf q=\boldsymbol\tau^{\top}\delta\mathbf q\]这对<b>任意</b> \(\delta\mathbf q\) 都成立，只能是 \(\boldsymbol\tau^{\top}=\mathbf F^{\top}\mathbf J\)，两边转置：\[\boxed{\ \boldsymbol\tau=\mathbf J^{\top}\mathbf F\ }\]这叫<b>虚功原理</b>（principle of virtual work）。"虚"的意思是只在脑子里动一下，手臂并没有真动。`,
        bodyS: '跷跷板：重的一头动 1 厘米，轻的一头动 10 厘米，两头花的力气乘距离相等。机械臂也是个杠杆系统，<b>关节那头</b>出的功等于<b>手那头</b>得到的功。<br>左边红柱子的高度和右边那道横线（两个关节做功的总和）永远齐平，拖哪个旋钮都不会例外。',
        one: R`关节做的功 = 手做的功，于是 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\)。`, next: '直接用底座坐标系算一个例子，省不省事？',
        hard: R`"对任意 \(\delta\mathbf q\) 成立"怎么用？令 \(\mathbf a^{\top}=\mathbf F^{\top}\mathbf J-\boldsymbol\tau^{\top}\)，条件是 \(\mathbf a^{\top}\delta\mathbf q=0\)。取 \(\delta\mathbf q=(\varepsilon,0,\dots)\)，得 \(a_1=0\)；取 \((0,\varepsilon,\dots)\)，得 \(a_2=0\)；依此类推，\(\mathbf a=\mathbf 0\)。`,
        note: R`F 和 J 要用同一个坐标系：\(\boldsymbol\tau={}^{0}\mathbf J^{\top}\,{}^{0}\mathbf F={}^{3}\mathbf J^{\top}\,{}^{3}\mathbf F\)。空间情形 \(\mathbf F\) 有 6 个数（3 个力、3 个力矩），J 是 6×n。`,
        scene: '2d', view: { x: [-.35, 1.75], y: [-.4, 1.15] },
        knobs: [{ k: 'd1', label: R`\(\delta\theta_1\)`, min: -8, max: 8, step: .5, val: 5, fmt: deg }, { k: 'd2', label: R`\(\delta\theta_2\)`, min: -8, max: 8, step: .5, val: 6, fmt: deg }, { k: 'a', label: '力的方向', min: -180, max: 180, step: 5, val: 150, fmt: deg }],
        draw(g, s, t) {
          const q = [rad(35), rad(70)], F = [20 * c(rad(s.a)), 20 * sn(rad(s.a))], J = L.jac(q, l0), d = [rad(s.d1), rad(s.d2)], dx = mul(J, d), tau = mul(tr(J), F), u = Math.sin(t * 1.5) ** 2, P = L.fk(q, l0), wx = LA.dot(F, dx), a = tau[0] * d[0], b = tau[1] * d[1]; s.r = [wx, a, b, tau]; L.arm(g, q, l0, { a: .25, w: 12 }); L.arm(g, add(q, d, u), l0, { c: ['blue', 'teal'], w: 13, base: false }); g.arrow(...P[2], ...add(P[2], F, .014), { c: 'red', w: 5, label: 'F' }); if (norm(dx) > .004) g.arrow(...P[2], ...add(P[2], dx, 2.5), { c: 'green', w: 4, label: 'δx（放大）', lo: 20 });
          const k = .09, y0 = .3, B = (x, v, col, base = 0) => g.rect(x, y0 + Math.min(base, base + v) * k, .16, Math.max(.004, Math.abs(v) * k), { fill: col, c: col, fa: .5, r: 2 }); g.line(1.05, y0, 1.72, y0, { c: 'ink', w: 2 }); B(1.12, wx, 'red'); const same = a * b >= 0; B(1.44, a, 'blue'); B(same ? 1.44 : 1.44, b, 'teal', same ? a : a); g.line(1.44, y0 + (a + b) * k, 1.6, y0 + (a + b) * k, { c: 'ink', w: 4 }); g.text(1.2, y0, '手做的功', { dy: wx >= 0 ? 16 : -14, fs: 13, bold: 1 }); g.text(1.52, y0, '关节做的功', { dy: (a + b) >= 0 ? 34 : -32, fs: 13, bold: 1 });
        },
        info: s => s.r ? `\\(\\mathbf F^{\\top}\\delta\\mathbf x\\) = <b class="no">${fmt(s.r[0], 3)}</b> J　\\(\\tau_1\\delta\\theta_1+\\tau_2\\delta\\theta_2\\) = ${fmt(s.r[1], 3)} + ${fmt(s.r[2], 3)} = <b>${fmt(s.r[1] + s.r[2], 3)}</b> J` : ''
      },
      {
        sec: 'C 转置关系', title: '直接用底座坐标系算',
        q: '手要稳稳托住 2 kg 的东西，两个关节各出多少力矩？',
        why: ['重力总是竖直向下，用底座坐标系写最方便。', '一次矩阵乘法就得到所有关节的力矩。', '日常：托盘子的手离身体越近越省力｜工业现场：力控打磨时，把想要的压力换成各轴力矩，每毫秒算一次'],
        body: R`三步：<br>① 写出手<b>对外</b>施加的力 \(\mathbf F\)。托住质量 \(m\)：手向上推它，\(\mathbf F=(0,\,mg)\)；<br>② 写出同一坐标系的 \({}^{0}\mathbf J\)；<br>③ 乘：\[\begin{aligned}\tau_1&=(-l_1s_1-l_2s_{12})F_x+(l_1c_1+l_2c_{12})F_y\\\tau_2&=-l_2s_{12}F_x+l_2c_{12}F_y\end{aligned}\]看出来了吗：\(\tau_1=x_eF_y-y_eF_x\)，正是第 1 步的 \(\mathbf r\times\mathbf f\)，只是 \(\mathbf r\) 从各自的关节指向手。拖动力的箭头试试。`,
        bodyS: '每个关节都在问同一个问题："这个力对<b>我</b>来说，力臂有多长？"肩膀从肩量到手，手肘从肘量到手。<br>把力箭头拖到正对着手肘的方向，手肘的力矩就变成 0；拖到正对着肩膀，肩的力矩变成 0。',
        one: '每个关节的力矩 = 从它到手的箭头，叉乘手上的力。', next: '同样 2 kg，手臂换个姿势，力矩会差多少？',
        ex: { q: R`\(l=(0.5,0.4)\)，\(\theta=(30^\circ,90^\circ)\)，托住 2 kg。求 \(\boldsymbol\tau\)。`, s: [R`\(F=(0,\ 19.62)\) N`, R`\(\mathbf J=\begin{bmatrix}-0.596&-0.346\\0.233&-0.200\end{bmatrix}\)`, R`\(\tau_1=0.233\times19.62=4.57\)`, R`\(\tau_2=-0.200\times19.62=-3.92\)`], a: R`\((4.57,\ -3.92)\) N·m，与上一例一致：19.62 N 的向上力在 {3} 里正好是 \((17,\,-9.8)\)` },
        mis: R`符号方向搞反——\(\mathbf F\) 是手给环境的力。如果题目给的是环境给手的力，要先变号。`,
        scene: '2d', view: { x: [-.7, 1.25], y: [-.4, 1.2] }, drag: '拖动红箭头的头',
        knobs: [{ k: 'q1', label: R`\(\theta_1\)`, min: -30, max: 120, step: 1, val: 30, fmt: deg }, { k: 'q2', label: R`\(\theta_2\)`, min: -150, max: 150, step: 1, val: 90, fmt: deg }, { type: 'button', label: '改成托住 2 kg', on(s) { s.go = 1; } }],
        init(s) { s.p = [0, 0]; s.go = 1; },
        draw(g, s) {
          const q = [rad(s.q1), rad(s.q2)], P = L.fk(q, l0), e = P[2], k = .018; s.f = s.f || [0, 2 * G]; if (s.go) { s.f = [0, 2 * G]; s.go = 0; s.ls = null; } if (s.ls && (s.ls[0] !== s.p[0] || s.ls[1] !== s.p[1])) s.f = scale(sub(s.p, e), 1 / k); s.p = add(e, s.f, k); L.arm(g, q, l0, { c: ['blue', 'teal'], w: 14 }); g.line(...P[0], ...e, { c: 'purple', dash: true, w: 2 }); g.line(...P[1], ...e, { c: 'purple', dash: true, w: 2 }); g.arrow(...e, ...s.p, { c: 'red', w: 5 }); g.handle('p', s.p, { c: 'red', label: `F ${fmt(norm(s.f), 0)} N`, dy: -22 }); s.ls = s.p.slice(); s.tt = mul(tr(L.jac(q, l0)), s.f); tq(g, ...P[0], s.tt[0], 25, 'orange', 'τ₁ = ' + fmt(s.tt[0], 1)); tq(g, ...P[1], s.tt[1], 25, 'orange', 'τ₂ = ' + fmt(s.tt[1], 1));
        },
        info: s => s.tt ? `\\(\\mathbf F\\) = (${s.f.map(v => fmt(v, 1)).join(', ')}) N → \\(\\boldsymbol\\tau=\\mathbf J^{\\top}\\mathbf F\\) = (<b>${fmt(s.tt[0])}</b>, <b>${fmt(s.tt[1])}</b>) N·m` : ''
      },
      {
        sec: 'D 姿势与力', title: '姿势决定力矩：找最吃力的那一刻',
        why: ['选电机要看最坏情况，不能只看平均。', '加上每根杆的自重，得到重力负载随姿势变化的曲线。', '日常：俯卧撑撑到一半最累，撑直了反而轻松｜工业现场：协作机器人手册上，负载随伸出距离下降，就是这个原因'],
        q: '算上手臂自重，哪个姿势最费力？',
        body: R`每一份重量都单独对关节取力矩，再相加。杆 1 质量 \(m_1\)、重心距关节 \(r_1\)，杆 2 同理，负载 \(m_p\)：\[\begin{aligned}G_2&=(m_2r_2+m_pl_2)\,g\,c_{12}\\G_1&=(m_1r_1+m_2l_1+m_pl_1)\,g\,c_1+G_2\end{aligned}\]它们就是<b>重力项</b> \(\mathbf G(\mathbf q)\)，后面动力学方程里还会出现。<b>最坏姿势是整条手臂水平伸直</b>。<br>关节力矩由电机经减速器给出：减速比 \(N\)、效率 \(\eta\) 时，电机只需 \(\tau/(N\eta)\)。`,
        bodyS: '端着一锅汤，胳膊收拢贴着身体，端很久都行；胳膊伸直往前递，几秒钟就开始抖。<b>伸得越远越费劲</b>。<br>让手臂慢慢从下往上抬，看下面两条曲线什么时候冲到最高：恰好是整条手臂平着的那一刻。',
        one: '最费力的姿势：整条手臂水平伸直。', next: '上一章的奇异位形，从受力这一边看会怎样？',
        ex: { q: R`\(m_1=3,\ m_2=2,\ m_p=2\) kg，\(l=(0.5,0.4)\) m，重心在杆中点，水平伸直。求 \(G_1,\ G_2\)。若 \(N=100,\ \eta=0.8\)，肩部电机要多大力矩？`, s: [R`\(G_2=(2\times0.2+2\times0.4)\times9.81=1.2\times9.81=11.77\)`, R`\(G_1=(3\times0.25+2\times0.5+2\times0.5)\times9.81+11.77=26.98+11.77\)`, R`电机：\(38.75/(100\times0.8)\)`], a: R`\(G_1=38.75\)，\(G_2=11.77\) N·m；电机约 \(0.48\) N·m` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'q2', label: R`手肘 \(\theta_2\)`, min: 0, max: 150, step: 5, val: 0, fmt: deg }, { k: 'mp', label: '负载（kg）', min: 0, max: 5, step: .5, val: 2 }],
        draw(g, s, t) {
          const b = rad(s.q2), gr = a => { const g2 = (.4 + s.mp * .4) * G * c(a + b); return [(.75 + 1 + s.mp * .5) * G * c(a) + g2, g2]; }, a = lerp(-PI / 2, PI / 2, .5 - .5 * c(t * .7)), p = g.panel(0, 0, 1, .56, { x: [-1.3, 1.3], y: [-.95, .95], free: false, frame: false }), q = [a, b], P = L.fk(q, l0); s.r = gr(a); L.arm(p, q, l0, { c: ['blue', 'teal'], w: 13 }); [[lerp(P[0], P[1], .5), 3], [lerp(P[1], P[2], .5), 2], [P[2], s.mp]].forEach(([x, m]) => m && p.arrow(...x, x[0], x[1] - m * .07, { c: 'green', w: 4 }));
          const X = LA.linspace(-90, 90, 91), z = L.scope(g, 0, .6, 1, 1, { title: '托住手臂需要的力矩（N·m），横轴 θ₁（度）；蓝：肩，青：肘', x: [-90, 90], y: [-30, 60], xt: [-60, -30, 0, 30, 60], yt: [-20, 20, 40], cs: [{ P: X.map(x => [x, gr(rad(x))[0]]), c: 'blue', w: 3 }, { P: X.map(x => [x, gr(rad(x))[1]]), c: 'teal', w: 3 }], refs: [{ y: 45, c: 'red', label: '肩关节上限 45' }] }); z.dot(LA.deg(a), s.r[0], { c: 'blue', r: 6 }); z.dot(LA.deg(a), s.r[1], { c: 'teal', r: 6 });
        },
        info: s => s.r ? `现在：肩 <b class="${Math.abs(s.r[0]) > 45 ? 'no' : 'ok'}">${fmt(s.r[0], 1)}</b> N·m，肘 <b>${fmt(s.r[1], 1)}</b> N·m` : ''
      },
      {
        sec: 'D 姿势与力', title: '奇异位形：换到受力这一边看',
        g: { q: '2R 臂完全伸直，用手沿着手臂的方向推墙，推力 100 N。不计自重，两个关节各需要多大力矩？', o: ['都很大，因为力很大', '只有肩关节需要出力', '两个关节都是 0'], a: 2, why: '力的作用线穿过两个关节，力臂都是 0。推力由骨架（杆和轴承）直接顶住，电机不用出力。' },
        why: ['上一章说奇异时有个方向动不了。这一步从受力这一边再看一次。', '同一个姿势，既影响速度，也影响受力。', '日常：提着重箱子走路时，手臂是直是弯，感觉不同｜工业现场：夹具和压力机的设计，要考虑连杆在什么姿势下受力'],
        q: '手臂处在奇异位形时，受力有什么特别？',
        body: R`沿手臂方向的力 \(\mathbf F\)，在伸直时满足 \[\mathbf J^{\top}\mathbf F=\mathbf 0\]画面里固定推力 100 N、沿"底座→手"的方向，慢慢伸直手臂：手肘要出的力矩从很大一路降到 0。<br>反过来看，电机上限固定时，接近奇异的手臂在这个方向上能顶住的力<b>趋于无穷</b>（实际由结构强度决定）。<br>总结：在奇异的那个方向上，<b>位置控制不了，但力白送</b>。`,
        bodyS: '用手撑墙：手臂弯着，撑一会儿就酸；手臂伸直，靠骨头顶着，可以撑很久。<b>骨头替肌肉干活</b>。<br>看着手臂慢慢伸直，橙色的弧越来越小，最后消失，而推力 100 N 一直没变。',
        one: '力的作用线穿过关节，关节就不用出力。', next: '"动不了"和"很能顶"总是同时出现，背后有什么规律？',
        ex: { q: R`\(l_1=l_2=0.5\)，手肘弯曲 \(\theta_2=10^\circ\)，沿底座→手方向推 100 N。手肘力矩约多大？`, s: [R`等腰三角形：手肘到"底座—手"连线的距离 \(d=0.5\sin5^\circ=0.0436\) m`, R`\(|\tau_2|=100\times0.0436\)`, R`对比：\(\theta_2=90^\circ\) 时 \(d=0.5\sin45^\circ=0.354\)，力矩 35.4 N·m`], a: R`约 4.4 N·m，只有弯成 \(90^\circ\) 时的八分之一` },
        scene: '2d', view: { x: [-.35, 1.65], y: [-.6, .75] },
        knobs: [{ k: 'b', label: '手肘弯曲（0 = 伸直）', min: 0, max: 130, step: 1, val: 30, fmt: deg }, { type: 'chips', k: 'auto', label: '播放', opts: [[1, '自动伸直'], [0, '手动拖']], val: 1 }],
        draw(g, s, t) {
          const l = [.5, .5], b = s.locked ? 0 : rad(s.auto ? 110 * (1 - seg(t % 7, .5, 4.5)) : s.b), q = [-b / 2, b], P = L.fk(q, l), e = P[2], d = .5 * sn(b / 2); s.r = [b, 100 * d]; g.rect(e[0] + .26, -.45, .07, .95, { fill: 'gray', fa: .45, c: null }); g.line(...P[0], ...e, { c: 'purple', dash: true, w: 2 }); L.arm(g, q, l, { c: ['blue', 'teal'], w: 15 }); g.arrow(e[0] + .03, e[1], e[0] + .25, e[1], { c: 'red', w: 6 }); g.text(e[0] + .13, e[1], '100 N', { c: 'red', bold: 1, dy: -20 });
          if (!s.locked) { if (d > .02) { g.line(...P[1], P[1][0], 0, { c: 'purple', w: 3 }); g.text(P[1][0], P[1][1] / 2, '力臂', { c: 'purple', bold: 1, dx: 26, fs: 13 }); } g.text(...P[1], `肘 ${fmt(100 * d, 1)} N·m`, { c: 'orange', bold: 1, dy: 58, fs: 15 }); if (d > .01) L.turn(g, ...P[1], .12, 3.6, 3.6 + d / .5 * 3, { c: 'orange', w: 5 }); g.text(...P[0], '肩 0', { c: 'orange', bold: 1, dy: -34 }); }
        },
        info: s => s.r ? `弯曲 ${fmt(LA.deg(s.r[0]), 0)}°：手肘力臂 ${fmt(s.r[1] / 100, 3)} m，力矩 <b>${fmt(s.r[1], 1)}</b> N·m` : ''
      },
      {
        sec: 'D 姿势与力', title: '速度和力：一对镜像',
        q: '为什么跑得快的方向，偏偏没劲？',
        why: ['设计任务时要选好姿势：要快，还是要有劲？', '两个椭圆画在一起，一眼看出每个方向适合干什么。', '日常：自行车大档跑得快却蹬不动，小档有劲却慢｜工业现场：摆放工件时，让插入方向对准力椭圆的长轴'],
        body: R`同一个 J，两种用法：\[\dot{\mathbf x}=\mathbf J\,\dot{\mathbf q}\quad(\text{由内向外}),\qquad\boldsymbol\tau=\mathbf J^{\top}\mathbf F\quad(\text{由外向内})\]这叫速度与力的<b>对偶</b>（duality）。<br><b>紫</b>：\(\|\dot{\mathbf q}\|=1\) 时的速度椭圆，半轴 \(\sigma_1,\sigma_2\)（J 的奇异值）。<br><b>橙</b>：\(\|\boldsymbol\tau\|=1\) 时的力椭圆，半轴 \(1/\sigma_1,\ 1/\sigma_2\)，<b>方向相同，长短相反</b>。<br>功率两头相等：\(\mathbf F^{\top}\dot{\mathbf x}=\boldsymbol\tau^{\top}\dot{\mathbf q}\)，所以同样的电机，快了就没劲，有劲就不快。`,
        bodyS: '像自行车变速：<b>紫色椭圆</b>长的方向是高档位，跑得快但蹬不动；<b>橙色椭圆</b>长的方向是低档位，劲大但走得慢。两个椭圆总是互相垂直着躺。<br>慢慢伸直手臂：紫椭圆压成一条线，橙椭圆在另一个方向上越拉越长。',
        one: '哪个方向快，哪个方向就没劲；奇异是极端情形。', next: '力传感器装在手腕，量到的力怎样换到工具尖？',
        note: '椭圆默认每个关节的速度、力矩上限都一样。各关节电机不同时，应先按各自的上限缩放再画。',
        scene: '2d', view: { x: [-.55, 1.6], y: [-.55, 1.3] },
        knobs: [{ k: 'q2', label: R`\(\theta_2\)`, min: 0, max: 175, step: 1, val: 60, fmt: deg }, { k: 'q1', label: R`\(\theta_1\)`, min: 0, max: 90, step: 1, val: 25, fmt: deg }],
        draw(g, s) {
          const q = [rad(s.q1), rad(s.q2)], J = L.jac(q, l0), e = L.fk(q, l0)[2], { U, S } = LA.svd(J), si = S.map(v => Math.min(1 / Math.max(v, 1e-6), 9)), A = [[U[0][0] * si[0], U[0][1] * si[1]], [U[1][0] * si[0], U[1][1] * si[1]]]; s.S = S; L.arm(g, q, l0, { c: ['blue', 'teal'], w: 13 }); g.path(ell(A, ...e, .09), { close: true, fill: 'orange', fa: .13, c: 'orange', w: 3 }); g.path(ell(J, ...e, .45), { close: true, fill: 'purple', fa: .13, c: 'purple', w: 3 }); L.legend(g, 1.05, 1.22, [['速度椭圆', 'purple'], ['力椭圆', 'orange']]);
        },
        info: s => s.S ? `速度半轴 ${fmt(s.S[0])}，${fmt(s.S[1])}　力半轴 ${fmt(1 / s.S[0])}，${s.S[1] < .02 ? '极大' : fmt(1 / s.S[1])}（互为倒数）` : ''
      },
      {
        sec: 'D 姿势与力', title: '力和力矩换个坐标系',
        why: ['传感器装在手腕，真正关心的是工具尖碰到了什么。', '力搬个地方不变，力矩却会多出一项。', '日常：握着鱼竿的手感觉到的"拧"，来自竿尖那点拉力｜工业现场：装配机器人每次换工具，都要重设"工具坐标系"来算接触力'],
        q: '工具尖受 10 N 的侧向力，手腕传感器会读到什么？',
        body: R`把力和力矩合在一起叫<b>力旋量</b>（wrench），6 个数。从 {T} 换到 {S}，\(\mathbf p\) 是 {T} 原点在 {S} 里的位置：\[\begin{aligned}{}^{S}\mathbf f&={}^{S}_{T}\mathbf R\,{}^{T}\mathbf f\\{}^{S}\mathbf n&={}^{S}_{T}\mathbf R\,{}^{T}\mathbf n+\mathbf p\times{}^{S}\mathbf f\end{aligned}\]力只需旋转；力矩除了旋转，还要加上<b>位置差带来的</b> \(\mathbf p\times\mathbf f\)。这就是逐杆传递用的那个公式，{S} 和 {T} 可以是同一刚体上的任意两个坐标系。<br>反过来，由传感器读数推工具尖：\({}^{S}\mathbf n-\mathbf p\times{}^{S}\mathbf f\)。`,
        bodyS: '用长筷子夹菜，菜很轻，手指却觉得拧得慌。<b>筷子越长，手上的拧劲越大</b>，而菜的重量没变。<br>拖长工具：红箭头（力）在手腕那头照旧，橙色的力矩越来越长。只有顺着工具方向压的力，不会产生拧劲。',
        one: R`力只旋转，力矩还要加 \(\mathbf p\times\mathbf f\)。`, next: '以上都假设不动。手臂加速时，惯性要多少力矩？下一章见。',
        ex: { q: R`工具尖在传感器坐标系的 \(\mathbf p=(0,0,0.2)\) m，两坐标系同向。尖端力 \((10,\,0,\,-30)\) N，无力矩。求传感器读数。`, s: [R`力不变：\((10,0,-30)\)`, R`\(\mathbf p\times\mathbf f=(0\cdot(-30)-0.2\cdot0,\ 0.2\cdot10-0\cdot(-30),\ 0)\)`], a: R`力 \((10,0,-30)\) N，力矩 \((0,\,2,\,0)\) N·m` },
        mis: '忘记工具自重——真实传感器读数里总含有手爪的重量，要先按当前朝向减掉，再换算接触力。',
        scene: '3d', cam: { target: [.05, 0, .42], r: 2.1, th: -.62, ph: .32 },
        knobs: [{ k: 'l', label: '工具长（m）', min: .05, max: .4, step: .01, val: .25 }, { k: 'fx', label: R`\(f_x\)（N）`, min: -20, max: 20, step: 1, val: 10 }, { k: 'fy', label: R`\(f_y\)（N）`, min: -20, max: 20, step: 1, val: 0 }, { k: 'fz', label: R`\(f_z\)（N）`, min: -30, max: 30, step: 1, val: -15 }],
        build(w, s) { w.ground({ size: 1.6, step: .2 }); const z = .72; w.cyl([0, 0, z + .28], [0, 0, z + .03], .065, { c: 'blue' }); w.cyl([0, 0, z + .03], [0, 0, z - .03], .085, { c: 'gold' }); s.tl = w.cyl([0, 0, z], [0, 0, .4], .02, { c: 'gray' }); s.z = z; const T = rt(roty(PI), [0, 0, z]); s.T = T; w.frame(T, .2, { label: '传感器 {S}' }); s.tf = w.frame(T, .13, { label: '{T}' }); s.af = w.arrow([0, 0, 0], [0, 0, 1], { c: 'red', r: .013 }); s.as = w.arrow([0, 0, 0], [0, 0, 1], { c: 'red', r: .008 }); s.an = w.arrow([0, 0, 0], [0, 0, 1], { c: 'orange', r: .016 }); s.l1 = w.label('f', 'f', [0, 0, 0], 'red'); s.l2 = w.label('n', '力矩', [0, 0, 0], 'gold'); },
        tick(w, s) { const f = [s.fx, s.fy, s.fz], n = cross([0, 0, s.l], f), Q = s.T, D = v => mul(LA.R(Q), v), o = [0, 0, s.z], e = [0, 0, s.z - s.l], F = D(f), N = D(n), z = [1e-6, 0, 1e-6]; s.r = [f, n]; s.tl.set(o, e); s.tf.set(rt(LA.R(Q), e)); s.af.set(e, add(add(e, F, .014), z)).show(norm(f) > .5); s.as.set(o, add(add(o, F, .014), z)).show(norm(f) > .5); s.an.set(o, add(add(o, N, .14), z)).show(norm(n) > .05); s.l1.at(add(e, F, .016)).show(norm(f) > .5); s.l2.at(add(o, N, .155)).show(norm(n) > .05); },
        info: s => s.r ? `传感器读数：力 (${s.r[0].join(', ').replace(/-/g, '−')}) N<br>力矩 \\(\\mathbf p\\times\\mathbf f\\) = (<b>${s.r[1].map(v => fmt(v)).join(', ')}</b>) N·m` : ''
      }
    ],
    quiz: [
      { q: '力的作用线正好穿过某个转动关节的轴，这个关节需要的力矩是？', o: ['等于力的大小', '0', '无穷大', '取决于手臂长度'], a: 1, e: '力矩 = 力 × 力臂，作用线过转轴时力臂为 0。这份力由轴承和杆件承担。' },
      { q: R`公式 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\) 里的 \(\mathbf F\)（本课约定）指什么？`, o: ['手对环境施加的力', '重力', '电机产生的力', '所有外力之和'], a: 0, e: '本课取末端对环境施加的力。题目若给环境对手的力，先变号再代入。' },
      { q: '静力递推的计算方向是？', o: ['从底座到末端', '随便哪个方向', '只算中间关节', '从末端到底座'], a: 3, e: '末端的受力已知，每根杆的平衡方程用外侧的力求内侧的力，所以从外往里算。速度的递推方向正好相反。' },
      { q: R`\(l=(0.5,0.4)\) 的平面 2R 臂水平伸直，末端托住 1 kg，不计自重。肩关节力矩约为？`, o: ['4.9 N·m', '3.9 N·m', '8.8 N·m', '0'], a: 2, e: R`力臂是整条手臂的水平长度：\(9.81\times0.9=8.83\) N·m。手肘那边则是 \(9.81\times0.4=3.92\)。` },
      { q: '在奇异位形"丢掉"的那个方向上，下面哪句对？', o: ['既移动不过去，也承受不了沿它的任何力', '瞬间动不了，却几乎不费力就能顶住大力', '能高速移动过去，但顶不住沿它的任何力', '能移动过去，但需要无穷大的关节力矩'], a: 1, e: R`该方向的力满足 \(\mathbf J^{\top}\mathbf F=\mathbf 0\)，由结构承受。速度和力在这里正好互补。` },
      { q: '把力旋量从工具坐标系换到传感器坐标系（两者同向，只差平移 p），什么会变？', o: [R`只有力矩变，多出 \(\mathbf p\times\mathbf f\)`, R`只有力变，要加上 \(\mathbf p\times\mathbf f\)`, '力和力矩都保持原样不变', '力和力矩都要同时乘以 2'], a: 0, e: '同向时旋转矩阵是单位阵，力不变；力矩要加上位置差产生的那一份。' }
    ],
    drills: [
      { en: R`Planar 2R arm with \(l=(0.4,0.3)\) m and \(\theta=(45^\circ,-90^\circ)\). The hand pushes upwards with 50 N. Compute the joint torques and check them using the moment arms.`, q: R`平面 2R，\(l=(0.4,0.3)\) m，\(\theta=(45^\circ,-90^\circ)\)，手向上顶 50 N。求关节力矩，并用力臂检查。`, s: [R`\(s_1=c_1=0.7071\)，\(\theta_1+\theta_2=-45^\circ\)`, R`\(J_{21}=l_1c_1+l_2c_{12}=0.2828+0.2121=0.495\)，\(J_{22}=l_2c_{12}=0.2121\)`, R`\(\tau=(0.495\times50,\ 0.2121\times50)\)`, '检查：肩到手的水平距离 0.495 m，肘到手 0.212 m，正是两个力臂'], a: R`\((24.7,\ 10.6)\) N·m` },
      { en: R`RP arm: \(x=r\cos\theta,\ y=r\sin\theta\). The end effector holds up 5 kg at \(\theta=30^\circ,\ r=0.8\) m; neglect the weight of the arm itself. Compute the torque of the revolute joint and the force of the prismatic joint.`, q: R`RP 臂：\(x=r\cos\theta,\ y=r\sin\theta\)。末端托住 5 kg，\(\theta=30^\circ,\ r=0.8\) m，不计自重。求转动关节的力矩和移动关节的推力。`, s: [R`\(\mathbf J=\begin{bmatrix}-rs_\theta&c_\theta\\rc_\theta&s_\theta\end{bmatrix}\)，\(\mathbf F=(0,\,49.05)\)`, R`\(\tau=rc_\theta\cdot49.05=0.8\times0.866\times49.05\)`, R`\(f=s_\theta\cdot49.05\)`], a: R`\(\tau=34.0\) N·m，\(f=24.5\) N` },
      { en: R`2R arm with \(l_1=l_2=1\) m, \(\theta=(0^\circ,90^\circ)\) and torque limits \(|\tau_1|\le40\), \(|\tau_2|\le20\) N·m. (a) What is the largest force it can exert along x? (b) And along y?`, q: R`2R 臂 \(l_1=l_2=1\) m，\(\theta=(0^\circ,90^\circ)\)，力矩上限 \(|\tau_1|\le40\)、\(|\tau_2|\le20\) N·m。① 沿 x 方向最多能推多大力？② 沿 y 方向呢？`, s: [R`\(\mathbf J=\begin{bmatrix}-1&-1\\1&0\end{bmatrix}\)，\(\boldsymbol\tau=\mathbf J^{\top}\mathbf F=(-F_x+F_y,\ -F_x)\)`, R`① \(\mathbf F=(F,0)\)：\(|\tau_1|=|\tau_2|=F\)，受 \(\tau_2\) 限制`, R`② \(\mathbf F=(0,F)\)：\(\tau=(F,0)\)，受 \(\tau_1\) 限制`], a: '① 20 N；② 40 N' },
      { en: R`Starting from the principle of virtual work, derive \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\) in at most three lines, and state which assumptions you use.`, q: R`从虚功原理出发，三行以内推出 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\)，并说明用了哪些假设。`, s: [R`\(\mathbf F^{\top}\delta\mathbf x=\boldsymbol\tau^{\top}\delta\mathbf q\)（无摩擦、静止、不计自重）`, R`代入 \(\delta\mathbf x=\mathbf J\delta\mathbf q\)`, R`对任意 \(\delta\mathbf q\) 成立，故 \(\boldsymbol\tau^{\top}=\mathbf F^{\top}\mathbf J\)`], a: R`两边转置即得。有自重时，另外加上重力项 \(\mathbf G(\mathbf q)\)` }
    ],
    summary: [
      { t: '力矩', d: '力 × 转轴到力作用线的垂直距离', f: R`\mathbf n=\mathbf r\times\mathbf f` },
      { t: '向内传递', d: '力不变，力矩每过一杆加一次叉乘', f: R`{}^{i}\mathbf n_i={}^{i}_{i+1}\mathbf R\,{}^{i+1}\mathbf n_{i+1}+{}^{i}\mathbf p_{i+1}\times{}^{i}\mathbf f_i` },
      { t: '转置关系', d: '来自虚功原理；F 是手对环境的力', f: R`\boldsymbol\tau=\mathbf J^{\top}\mathbf F` },
      { t: '最坏姿势', d: '水平伸直时重力负载最大，按它选电机', f: R`G_1=(\dots)\,g\,c_1+G_2` },
      { t: '速度与力对偶', d: '快的方向没劲，奇异方向不费力', f: R`\sigma_i\ \leftrightarrow\ 1/\sigma_i` },
      { t: '力旋量换系', d: '力只旋转，力矩再加位置差那一项', f: R`{}^{S}\mathbf n={}^{S}_{T}\mathbf R\,{}^{T}\mathbf n+\mathbf p\times{}^{S}\mathbf f` }
    ],
    read: [
      { b: 'craig', s: '第 5 章（按索引查 "static forces"）', t: '读静力传递和雅可比转置' },
      { b: 'mr', s: '第 5 章 5.2、5.4 节', t: '读开链静力学和可操作度椭球' }
    ]
  });
})();
