/* ED160028 第 10 章：工作空间的运动方程 */
(function () {
  const { fmt, rad, deg, range, add, sub, scale, dot, norm, unit, clamp, solve, inv, mul, seg } = LA, PI = Math.PI, B = window.LIB_ed160028, G = 9.81, L2 = [1, 1], M2 = [1, 1], L3 = [1, .8, .6], M3 = [1, 1, 1];
  const D = v => v + '°', V = (a, n = 2) => '(' + a.map(x => fmt(x, n)).join(', ') + ')', Tr = A => LA.T(A);
  /* Λ⁻¹ = J M⁻¹ Jᵀ */
  const lamInv = d => mul(mul(d.J, inv(d.M)), Tr(d.J));
  const mEff = (Li, u) => 1 / dot(u, mul(Li, u));
  const ik3 = (x, y, phi, e = 1) => { const k = B.ik2(x - L3[2] * Math.cos(phi), y - L3[2] * Math.sin(phi), L3[0], L3[1], e); return k && [k[0], k[1], LA.wrap(phi - k[0] - k[1])]; };
  /* 对称正定矩阵 A 的椭圆 xᵀA⁻¹x = 1（按比例 k 画在 c 处） */
  const ell = (g, c, A, k, o) => { const e = LA.eigSym(A), a = Math.sqrt(Math.max(e.w[0], 1e-9)) * k, b = Math.sqrt(Math.max(e.w[1], 1e-9)) * k; g.ellipse(c[0], c[1], a, b, Math.atan2(e.V[1][0], e.V[0][0]), o); };
  /* 有效质量的极坐标曲线：每个方向的长度 = 该方向的有效质量 */
  const polar = (Li, c, k, cap = 99) => range(73, i => { const a = i * PI / 36, u = [Math.cos(a), Math.sin(a)]; return add(c, scale(u, Math.min(cap, mEff(Li, u)) * k)); });

  RCI.chapter(10, {
    title: '工作空间的运动方程', en: 'Bewegungsgleichung im Arbeitsraum / Task-Space Dynamics',
    intro: { need: R`第 5 章的雅可比 \(\dot{\mathbf x}=\mathbf J\dot{\mathbf q}\) 和奇异，第 6 章的零空间，第 8 章的 \(\mathbf M\ddot{\mathbf q}+\mathbf h=\boldsymbol\tau\)。`, goals: [R`用 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\) 在末端力和关节力矩之间换算`, R`推导并计算工作空间惯性矩阵 \(\boldsymbol\Lambda\)`, '说清奇异位形附近末端为什么推不动', '写出完整的工作空间运动方程，解释每一项', '解释冗余机器人为什么要用动力学一致的零空间投影'] },
    steps: [
      {
        sec: 'A 末端的力', title: '推一推末端，手臂有多重',
        g: { q: '手臂几乎伸直，放在光滑桌面上，关节没有出力。用同样 6 N 的力推末端：一次沿着手臂往回顶，一次横着推。哪次动得快？', o: ['沿手臂顶更快', '横着推更快', '一样快，质量没变'], a: 1, why: '横着推，手臂绕关节一转就过去了。沿着手臂顶，两根杆几乎卡成一条直线，肘部得猛地拱出去才让得开，所以显得特别重。' },
        why: ['第 8 章的方程写的是关节。人推机器人、机器人打磨零件，关心的都是末端。', '把方程搬到末端，才能直接回答"这里推起来多重"。', '日常：用手推各种带合页的东西，比如门和台灯臂｜工业现场：协作机器人撞到人时，冲击有多大是安全设计必须算的量'],
        q: '站在末端看，机器人是一个什么样的东西？',
        body: R`关节空间里机器人的"重量"是矩阵 \(\mathbf M(\mathbf q)\)。换到末端，它也是一个矩阵，而且<b>各方向不同</b>：同样的力，往不同方向推，加速度不同。<br>这一章要得到末端的方程\[\boldsymbol\Lambda\,\ddot{\mathbf x}+\boldsymbol\mu+\mathbf p=\mathbf F\]\(\ddot{\mathbf x}\) 是末端加速度，\(\mathbf F\) 是末端的力，\(\boldsymbol\Lambda\) 就是<b>末端感觉到的质量</b>（Trägheit im Arbeitsraum）。英文文献称 <b>operational space formulation</b>。先从力怎么换算开始。`,
        bodyS: '抓住一根双节棍的末端：横着甩，轻飘飘；沿着棍子往里怼，像顶在墙上。<b>同一件东西，换个方向推，重量就变了</b>。<br>两个画面里推力一样大、时间一样长。看谁跑得远。',
        one: '末端推起来有多重，取决于姿势，也取决于方向。', next: '末端的力和关节的力矩，怎么互相换算？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'q2', label: '肘部弯多少', min: 10, max: 120, step: 5, val: 20, fmt: D }],
        draw(g, s, t) {
          const q0 = [rad(25), rad(s.q2)], P = B.fk(q0, L2)[2], u = unit(P), dirs = [scale(u, -1), [-u[1], u[0]]], S = B.memo(s, 'S', s.q2, () => dirs.map(f => B.sim(x => { const d = B.dynN(x.slice(0, 2), x.slice(2), L2, M2, 0); return [x[2], x[3], ...solve(d.M, sub(mul(Tr(d.J), scale(f, 6)), d.c))]; }, [...q0, 0, 0], .45, .005, 1))), v = s.locked ? 0 : clamp((t % 3.2 - .6) * .35, 0, .45); s.o = []; dirs.forEach((f, i) => { const A = g.panel(i * .51, 0, i * .51 + .49, 1, { x: [-.6, 2.2], y: [-.75, 2.15], free: false, title: ['沿手臂往回顶', '横着推'][i] }), z = B.at(S[i], v).x, p = B.fk([z[0], z[1]], L2), p0 = B.fk(q0, L2); B.arm2(A, p0, { c: 'gray', a: .35, tip: false }); A.dot(0, 0, { r: 13, c: 'gray' }); B.arm2(A, p, { tip: false }); [p[1], p[2]].forEach(e => A.dot(...e, { r: 11, c: 'purple', ring: 'white' })); const a = sub(p[2], scale(f, .62)), b = sub(p[2], scale(f, .1)); A.arrow(...a, ...b, { c: 'red', w: 5 }); A.text(...a, '6 N', { c: 'red', bold: 1, dx: i ? 18 : 6, dy: -14 }); const m = norm(sub(p[2], p0[2])); A.text(.9, -.55, '走了 ' + fmt(100 * m, 0) + ' cm', { bold: 1, c: 'green', fs: 16 }); s.o.push(m); });
        },
        info: s => s.locked ? '两边推力相同，都推 0.45 s' : '两边推力相同，都推 0.45 s（慢放）。把肘部弯到 90° 左右，差别就小了'
      },
      {
        sec: 'A 末端的力', title: '力的换算：雅可比转置',
        why: ['要写末端的方程，先要把末端的力换成关节力矩。', '这个公式不需要求逆，奇异位形也成立，控制里天天用。', '日常：拧长扳手，手上的力乘力臂就是螺丝上的力矩｜工业现场：机器人要用 50 N 压住工件打磨，每个关节该出多少力矩'],
        q: '末端要对环境使出力 F，关节该出多少力矩？',
        body: R`用功率相等。末端功率 \(\mathbf F^{\top}\dot{\mathbf x}\)，关节功率 \(\boldsymbol\tau^{\top}\dot{\mathbf q}\)，代入 \(\dot{\mathbf x}=\mathbf J\dot{\mathbf q}\)：\[\boldsymbol\tau^{\top}\dot{\mathbf q}=\mathbf F^{\top}\mathbf J\dot{\mathbf q}\ \text{对任何}\ \dot{\mathbf q}\ \Rightarrow\ \boldsymbol\tau=\mathbf J^{\top}\mathbf F\]\(\mathbf F\) 是机器人<b>对环境</b>施加的力；环境作用在机器人上的是 \(-\mathbf F\)。这里还没算重力，重力要另外补偿。\(\mathbf F\) 也可以包含力矩，那就用完整的 6 行雅可比，这样的力 + 力矩合称<b>力旋量</b>（wrench）。`,
        bodyS: '每个关节只关心一件事：这股力<b>绕着我</b>有多大的力臂。力的作用线离关节越远，那个关节越吃力；作用线正好穿过关节，它就完全不用出力。<br>拖动红箭头：让它的延长线穿过肘部，肘部的力矩读数就变成 0。',
        one: R`\(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\)：每个关节的力矩 = 力 × 作用线到该关节的距离。`, next: '力矩有上限时，哪个方向最能扛？',
        ex: { q: R`两根 1 m 杆，\(\mathbf q=(30^\circ,60^\circ)\)，末端要对环境施加 \(\mathbf F=(10,-20)\) N。求关节力矩。`, s: [R`\(\mathbf J=\begin{bmatrix}-s_1-s_{12}&-s_{12}\\c_1+c_{12}&c_{12}\end{bmatrix}=\begin{bmatrix}-1.5&-1\\0.866&0\end{bmatrix}\)`, R`\(\tau_1=-1.5\times10+0.866\times(-20)=-32.3\)`, R`\(\tau_2=-1\times10+0\times(-20)=-10\)`], a: R`\(\boldsymbol\tau=(-32.3,\ -10.0)\) N·m（不含重力）` },
        mis: R`把它写成 \(\mathbf F=\mathbf J\boldsymbol\tau\)——速度用 \(\mathbf J\) 从关节到末端，力用 \(\mathbf J^{\top}\) 从末端到关节，方向正好相反。`,
        scene: '2d', view: { x: [-.9, 2.7], y: [-1.1, 2.1] }, drag: '拖动红箭头的尖端',
        knobs: [{ k: 'q1', label: R`\(q_1\)`, min: -30, max: 120, step: 5, val: 30, fmt: D }, { k: 'q2', label: R`\(q_2\)`, min: -150, max: 150, step: 5, val: 60, fmt: D }],
        init(s) { s.f = null; },
        draw(g, s, t) {
          const q = [rad(s.q1), rad(s.q2)], p = B.fk(q, L2), e = p[2]; if (!s.f) s.f = add(e, [.4, -.8]); if (s.pe && norm(sub(e, s.pe)) > 1e-9) s.f = add(s.f, sub(e, s.pe)); s.pe = e; const F = scale(sub(s.f, e), 25), tau = mul(Tr(B.jac(q, L2)), F), u = norm(F) > .5 ? unit(F) : [1, 0]; g.grid(.5); g.line(...sub(e, scale(u, 4)), ...add(e, scale(u, 4)), { c: 'red', dash: true, w: 1.2, a: .6 }); B.base2(g, 0, 0, { w: .26 }); B.arm2(g, p, { tip: false }); [[0, 0], p[1]].forEach((j, i) => { const w = sub(j, e), f = sub(w, scale(u, dot(w, u))), foot = sub(j, f); if (norm(f) > .04) { g.line(...j, ...foot, { c: 'green', w: 2.5 }); g.text(...LA.lerp(j, foot, .5), fmt(norm(f)) + ' m', { c: 'green', bold: 1, fs: 13, dy: i ? -12 : 14, dx: 6 }); } const k = clamp(Math.abs(tau[i]) / 40, 0, 1); if (k > .02) g.arc(...j, .2, tau[i] > 0 ? -.4 : PI + .4, tau[i] > 0 ? -.4 + 1 + 3 * k : PI + .4 - 1 - 3 * k, { c: 'orange', head: true, w: 3 + 3 * k }); g.text(...j, fmt(tau[i], 1) + ' N·m', { c: 'orange', bold: 1, fs: 14, dx: i ? -58 : -44, dy: i ? -20 : -26 }); }); g.arrow(...e, ...s.f, { c: 'red', w: 5 }); g.handle('f', s.f, { c: 'red', r: 9, label: fmt(norm(F), 0) + ' N', min: [-.8, -1], max: [2.6, 2] }); s.o = [F, tau];
        },
        info: s => s.o ? `\\(\\mathbf F\\) = ${V(s.o[0], 1)} N → \\(\\boldsymbol\\tau\\) = <b>${V(s.o[1], 1)}</b> N·m。绿线是力臂` : ''
      },
      {
        sec: 'A 末端的力', title: '力椭圆：各方向最多能使多大力',
        g: { q: '手里提一桶很重的水，静止站着。哪种姿势最省胳膊的力？', o: ['手臂向前平伸出去', '肘部弯成直角端着', '手臂伸直垂在身侧'], a: 2, why: '伸直下垂时，水的重力作用线穿过肘和肩，力臂都接近 0，肌肉几乎不用出力，全靠骨头扛。这正是动不快的方向。' },
        why: ['关节力矩有上限。同样的上限，不同方向能顶住的力差很多。', '规划重载动作时，要让受力方向落在"扛得住"的方向上。', '日常：提重物时，人会不自觉地调整胳膊的姿势｜工业现场：机器人拧大螺钉、压装时，作业姿势要专门挑过'],
        q: '力矩有限时，各方向最多能顶住多大的力？',
        body: R`设 \(\|\boldsymbol\tau\|\le1\)，代入 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\) 得<b>力椭圆</b>（Kraftellipse）：\[\mathbf F^{\top}\mathbf J\mathbf J^{\top}\mathbf F\le1\]第 5 章的<b>速度椭圆</b>是 \(\dot{\mathbf x}^{\top}(\mathbf J\mathbf J^{\top})^{-1}\dot{\mathbf x}\le1\)。两个矩阵互为逆：主轴方向相同，半轴互为倒数。\(\sigma_i\) 是 \(\mathbf J\) 的奇异值，速度椭圆半轴 \(\sigma_i\)，力椭圆半轴 \(1/\sigma_i\)。<br>所以：<b>动得快的方向扛不住，扛得住的方向动不快</b>。奇异位形处 \(\sigma\to0\)：那个方向不能动，但能扛住任意大的力（由结构承受）。`,
        bodyS: '杠杆两头：一头省力就一定费距离。末端也一样，蓝色椭圆长的方向跑得快，红色椭圆长的方向顶得住，<b>两个椭圆总是互相垂直着长</b>。<br>把手臂慢慢伸直：蓝的压成一条线，红的沿手臂方向拉得老长。',
        one: '速度椭圆和力椭圆主轴相同，半轴互为倒数。', next: '力会换算了，末端的"质量"怎么算？',
        ex: { q: R`某姿势 \(\mathbf J\) 的奇异值是 2.0 和 0.25，关节力矩的总大小 \(\|\boldsymbol\tau\|\) 上限 40 N·m。末端最多能顶住多大的力，最弱方向又是多少？`, s: [R`半轴 \(\|\boldsymbol\tau\|_{\max}/\sigma\)`, R`最强：\(40/0.25=160\) N；最弱：\(40/2=20\) N`], a: '160 N 与 20 N，相差 8 倍；160 N 的方向正是末端动得最慢的方向' },
        scene: '2d', view: { x: [-.9, 3.1], y: [-1.1, 2.1] },
        knobs: [{ k: 'q2', label: R`肘角 \(q_2\)`, min: 10, max: 170, step: 5, val: 60, fmt: D }],
        draw(g, s, t) {
          const q = [rad(15), rad(s.q2)], p = B.fk(q, L2), J = B.jac(q, L2), A = mul(J, Tr(J)), sv = LA.eigSym(A).w.map(x => Math.sqrt(Math.max(0, x))); g.grid(.5); B.base2(g, 0, 0, { w: .26 }); B.arm2(g, p, { a: .8 }); if (!s.locked) { ell(g, p[2], A, .32, { c: 'blue', fill: 'blue', fa: .15, w: 3 }); g.clip(() => ell(g, p[2], inv(A), .32, { c: 'red', fill: 'red', fa: .12, w: 3 })); } g.text(2.35, 1.95, '蓝：能多快　红：能多大力', { fs: 14, tag: true }); s.o = sv.sort((a, b) => b - a);
        },
        info: s => s.o && !s.locked ? `速度半轴 ${fmt(s.o[0])} 和 ${fmt(s.o[1])}；力半轴 ${fmt(1 / s.o[0])} 和 <b>${fmt(1 / s.o[1])}</b>（对应单位关节转速、单位力矩）` : ''
      },
      {
        sec: 'B 末端的惯性', title: 'Λ：从 M 换算到末端',
        why: ['第 1 步看到各方向轻重不同。现在把这份"轻重"算出来。', '两行推导，得到这一章的核心公式。', '日常：同一笔钱换成另一种货币，要乘汇率，去一趟还得回一趟｜工业现场：操作空间控制、力控制都要实时算它'],
        q: '末端的惯性矩阵怎么从 M 得到？',
        body: R`先设静止、无重力。末端受力 \(\mathbf F\)，换成力矩 \(\mathbf J^{\top}\mathbf F\)，关节加速度 \(\ddot{\mathbf q}=\mathbf M^{-1}\mathbf J^{\top}\mathbf F\)，再换回末端（静止时 \(\ddot{\mathbf x}=\mathbf J\ddot{\mathbf q}\)）：\[\ddot{\mathbf x}=\underbrace{\mathbf J\,\mathbf M^{-1}\mathbf J^{\top}}_{\boldsymbol\Lambda^{-1}}\,\mathbf F\]\[\boldsymbol\Lambda=\big(\mathbf J\,\mathbf M^{-1}\mathbf J^{\top}\big)^{-1}\]\(\boldsymbol\Lambda^{-1}\) 好算，叫<b>末端的可动性</b>：单位力产生多大加速度。\(\mathbf J\) 是方阵且可逆时，也可写成 \(\boldsymbol\Lambda=\mathbf J^{-\top}\mathbf M\,\mathbf J^{-1}\)。\(\boldsymbol\Lambda\) 对称正定，随姿势变化。`,
        bodyS: '末端推一下，力先<b>沿手臂传到关节</b>，关节按自己的惯性转起来，再<b>沿手臂传回末端</b>变成移动。一去一回，乘了两次雅可比，中间夹着关节的惯性。<br>画面把这条路分成四步依次点亮。',
        one: R`\(\boldsymbol\Lambda^{-1}=\mathbf J\mathbf M^{-1}\mathbf J^{\top}\)：力传进去，加速度传出来。`, next: '沿斜方向推，末端会沿着推的方向走吗？',
        ex: { q: R`招牌双连杆（杆长 1 m，杆端各 1 kg），\(\mathbf q=(0,90^\circ)\)。求 \(\boldsymbol\Lambda\)，并用直觉解释。`, s: [R`\(\mathbf J=\begin{bmatrix}-1&-1\\1&0\end{bmatrix}\)，\(\mathbf M^{-1}=\begin{bmatrix}3&1\\1&1\end{bmatrix}^{-1}=\begin{bmatrix}0.5&-0.5\\-0.5&1.5\end{bmatrix}\)`, R`\(\mathbf M^{-1}\mathbf J^{\top}=\begin{bmatrix}0&0.5\\-1&-0.5\end{bmatrix}\)`, R`\(\mathbf J\mathbf M^{-1}\mathbf J^{\top}=\begin{bmatrix}1&0\\0&0.5\end{bmatrix}\)`], a: R`\(\boldsymbol\Lambda=\mathrm{diag}(1,2)\) kg。横推时只有末端那 1 kg 在动；竖推时小臂竖着顶住肘部，两个 1 kg 一起动` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'q2', label: R`肘角 \(q_2\)`, min: 20, max: 160, step: 5, val: 90, fmt: D }, { k: 'fa', label: '推力方向', min: 0, max: 355, step: 5, val: 30, fmt: D }],
        draw(g, s, t) {
          const q = [0, rad(s.q2)], p = B.fk(q, L2), d = B.dynN(q, [0, 0], L2, M2, 0), F = scale([Math.cos(rad(s.fa)), Math.sin(rad(s.fa))], 10), tau = mul(Tr(d.J), F), qd = solve(d.M, tau), x = mul(d.J, qd), k = Math.floor(t % 5 / 1.25), A = g.panel(0, 0, .52, 1, { x: [-.7, 2.2], y: [-1, 2.1], free: false }); B.base2(A, 0, 0, { w: .24 }); B.arm2(A, p, { a: .85, tip: false }); [p[1], p[2]].forEach(e => A.dot(...e, { r: 11, c: 'purple', ring: 'white' })); A.arrow(...p[2], ...add(p[2], scale(F, .07)), { c: 'red', w: k === 0 ? 6 : 3 }); [[0, 0], p[1]].forEach((j, i) => { if (Math.abs(tau[i]) > .5) A.arc(...j, .24, tau[i] > 0 ? .5 : 2.6, tau[i] > 0 ? 2.6 : .5, { c: 'orange', head: true, w: k === 1 ? 6 : 2.5 }); }); A.arrow(...p[2], ...add(p[2], scale(x, .07)), { c: 'green', w: k === 3 ? 6 : 3 });
          const Q = g.panel(.54, 0, 1, 1, { x: [0, 10], y: [0, 10] }), W = [['① 末端推力', `\\mathbf F=(${fmt(F[0], 1)},\\ ${fmt(F[1], 1)})`, 'red'], ['② 换成关节力矩', `\\mathbf J^{\\top}\\mathbf F=(${fmt(tau[0], 1)},\\ ${fmt(tau[1], 1)})`, 'orange'], ['③ 关节加速度', `\\mathbf M^{-1}\\mathbf J^{\\top}\\mathbf F=(${fmt(qd[0], 1)},\\ ${fmt(qd[1], 1)})`, 'blue'], ['④ 末端加速度', `\\ddot{\\mathbf x}=(${fmt(x[0], 1)},\\ ${fmt(x[1], 1)})`, 'green']]; W.forEach(([n, f, c], i) => { const y = 8.8 - i * 2.35; if (k === i) Q.rect(.3, y - 1.35, 9.4, 1.95, { fill: 'yellow', fa: .35, c: 'gold' }); Q.text(5, y, n, { c, bold: 1, fs: 14 }); Q.tex(5, y - .8, f, { fs: 15, c }); }); s.o = inv(lamInv(d));
        },
        info: s => s.o ? `\\(\\boldsymbol\\Lambda\\) = [${fmt(s.o[0][0])}, ${fmt(s.o[0][1])}; ${fmt(s.o[1][0])}, ${fmt(s.o[1][1])}] kg` : ''
      },
      {
        sec: 'B 末端的惯性', title: '有效质量：斜着推末端',
        g: { q: R`上一步的姿势，\(\boldsymbol\Lambda=\mathrm{diag}(1,2)\) kg。沿斜上 45° 推末端，它往哪边加速？`, o: ['正好 45°', '更偏水平', '更偏竖直'], a: 1, why: '水平方向只有 1 kg，竖直方向有 2 kg。同样的分力，水平方向加速快一倍，所以实际方向约 26.6°，偏向轻的那边。' },
        why: ['普通物体用一个质量就能描述，末端要用一个矩阵，含义得弄清。', '碰撞、装配、手动拖动时，都要知道某个方向的"有效质量"。', '日常：推一辆装着东西的购物车｜工业现场：拖动示教时手上感到的"分量"，要靠它来算'],
        q: '沿某个方向推，机器人等效成多少千克？',
        body: R`沿单位方向 \(\mathbf u\) 施力 \(F\)，这个方向上的加速度是 \(\mathbf u^{\top}\boldsymbol\Lambda^{-1}\mathbf u\,F\)，所以<b>有效质量</b>（effektive Masse）\[m_{\mathbf u}=\frac{1}{\mathbf u^{\top}\boldsymbol\Lambda^{-1}\mathbf u}\]加速度的完整方向是 \(\boldsymbol\Lambda^{-1}\mathbf u\)，一般<b>不</b>和 \(\mathbf u\) 平行；只有沿 \(\boldsymbol\Lambda\) 的特征向量推时才平行。<br>注意 \(m_{\mathbf u}\) 和 \(\mathbf u^{\top}\boldsymbol\Lambda\mathbf u\) 不同：后者要求末端被导轨限制在 \(\mathbf u\) 方向上走，前者允许它往旁边溜，所以更小。`,
        bodyS: '在冰面上推一条斜放的小船：船更愿意顺着船身滑，你推得再正，它也会<b>往轻松的方向偏</b>。<br>拖动红色推力绕一圈，绿色是末端真正的加速度。紫色曲线到末端的距离表示那个方向有多重：离得越远越重。',
        one: R`\(m_{\mathbf u}=1/(\mathbf u^{\top}\boldsymbol\Lambda^{-1}\mathbf u)\)；末端总往轻的方向偏。`, next: '一边运动一边受重力时，还差哪些项？',
        ex: { q: R`\(\boldsymbol\Lambda=\mathrm{diag}(1,2)\) kg，沿 45° 推 10 N。求加速度的大小、方向和有效质量。`, s: [R`\(\mathbf F=(7.07,7.07)\)，\(\ddot{\mathbf x}=(7.07,\ 3.54)\) m/s²`, R`方向 \(\arctan(3.54/7.07)=26.6^\circ\)，大小 7.91`, R`沿 45° 的分量：\((7.07+3.54)\times0.707=7.5\)，\(m=10/7.5\)`], a: '7.91 m/s²，偏到 26.6°；有效质量 1.33 kg' },
        scene: '2d', view: { x: [-.9, 3.3], y: [-1.1, 2.4] }, drag: '拖动红色推力',
        knobs: [{ k: 'q2', label: R`肘角 \(q_2\)`, min: 25, max: 155, step: 5, val: 90, fmt: D }],
        init(s) { s.f = null; },
        draw(g, s, t) {
          const q = [0, rad(s.q2)], p = B.fk(q, L2), e = p[2], Li = lamInv(B.dynN(q, [0, 0], L2, M2, 0)); if (!s.f) s.f = add(e, [.55, .55]); if (s.pe && norm(sub(e, s.pe)) > 1e-9) s.f = add(s.f, sub(e, s.pe)); s.pe = e; let w = sub(s.f, e); w = norm(w) > .05 ? unit(w) : [1, 0]; const a = mul(Li, w), m = mEff(Li, w); g.grid(.5); B.base2(g, 0, 0, { w: .26 }); B.arm2(g, p, { a: .8, tip: false }); [p[1], e].forEach(z => g.dot(...z, { r: 11, c: 'purple', ring: 'white' })); if (!s.locked) { g.path(polar(Li, e, .3, 9), { c: 'purple', w: 2.5, close: true, fill: 'purple', fa: .08 }); g.arrow(...e, ...add(e, scale(a, .8)), { c: 'green', w: 5 }); g.text(...add(e, scale(a, .8)), '加速度', { c: 'green', bold: 1, dx: 26, dy: 12, fs: 13 }); } g.arrow(...e, ...s.f, { c: 'red', w: 4.5 }); g.handle('f', s.f, { c: 'red', r: 9, label: '推力', min: [-.8, -1], max: [3.2, 2.3] }); s.o = [m, deg(Math.atan2(w[1], w[0])), deg(Math.atan2(a[1], a[0]))];
        },
        info: s => s.o && !s.locked ? `推力方向 ${fmt(s.o[1], 0)}°，加速度方向 ${fmt(s.o[2], 0)}°；有效质量 <b>${fmt(s.o[0])}</b> kg` : ''
      },
      {
        sec: 'B 末端的惯性', title: '完整方程：三项合起来',
        why: ['前两步假设静止、无重力。真实动作两样都有。', '第 14 章的工作空间控制器就是把这个方程反过来用。', '日常：开车时方向盘上的力 = 车的惯性 + 弯道的离心 + 坡度，三样叠加｜工业现场：打磨机器人要沿直线走，又要保持压力，直接在末端算力最自然'],
        q: '运动中、有重力时，末端的方程是什么？',
        body: R`把 \(\ddot{\mathbf x}=\mathbf J\ddot{\mathbf q}+\dot{\mathbf J}\dot{\mathbf q}\) 和 \(\mathbf M\ddot{\mathbf q}+\mathbf c+\mathbf g=\mathbf J^{\top}\mathbf F\)（\(\mathbf c\) 速度项，\(\mathbf g\) 重力项）合并：\[\boldsymbol\Lambda\ddot{\mathbf x}+\boldsymbol\mu+\mathbf p=\mathbf F\]\[\begin{aligned}\boldsymbol\mu&=\boldsymbol\Lambda\big(\mathbf J\mathbf M^{-1}\mathbf c-\dot{\mathbf J}\dot{\mathbf q}\big)\\\mathbf p&=\boldsymbol\Lambda\,\mathbf J\mathbf M^{-1}\mathbf g\end{aligned}\]<table><tr><th></th><th>关节空间</th><th>工作空间</th></tr><tr><td>坐标</td><td>\(\mathbf q\)</td><td>\(\mathbf x\)</td></tr><tr><td>惯性</td><td>\(\mathbf M\)</td><td>\(\boldsymbol\Lambda\)</td></tr><tr><td>速度项 / 重力</td><td>\(\mathbf c\) / \(\mathbf g\)</td><td>\(\boldsymbol\mu\) / \(\mathbf p\)</td></tr><tr><td>驱动</td><td>\(\boldsymbol\tau\)</td><td>\(\mathbf F\)</td></tr></table>两组方程描述<b>同一台机器人</b>；奇异位形时右边那组写不出来。`,
        bodyS: '同一首歌，用吉他谱写一遍，再用钢琴谱写一遍，曲子没变。按关节写和按末端写，就是这两份谱子，每一项都能一一对应。<br>画面里末端匀速画圆，红箭头是需要的总力，拆成三支：<b>惯性</b>（绿）、<b>速度项</b>（橙）、<b>重力</b>（灰）。',
        one: R`\(\boldsymbol\Lambda\ddot{\mathbf x}+\boldsymbol\mu+\mathbf p=\mathbf F\)，和关节方程逐项对应。`, next: '手臂伸直时 J 不可逆，这个方程会怎样？',
        hard: R`左乘 \(\mathbf J\mathbf M^{-1}\)：\(\mathbf J\ddot{\mathbf q}+\mathbf J\mathbf M^{-1}(\mathbf c+\mathbf g)=\mathbf J\mathbf M^{-1}\mathbf J^{\top}\mathbf F=\boldsymbol\Lambda^{-1}\mathbf F\)。用 \(\mathbf J\ddot{\mathbf q}=\ddot{\mathbf x}-\dot{\mathbf J}\dot{\mathbf q}\) 替换，再左乘 \(\boldsymbol\Lambda\) 即得。`,
        ex: { q: R`招牌双连杆，\(\mathbf q=(0,90^\circ)\)，\(\dot{\mathbf q}=(1,2)\)，\(\ddot{\mathbf q}=(1,-1)\)。第 8 章算过 \(\boldsymbol\tau=(13.62,1)\)。用工作空间方程核对。`, s: [R`\(\boldsymbol\Lambda=\mathrm{diag}(1,2)\)；\(\ddot{\mathbf x}=\mathbf J\ddot{\mathbf q}+\dot{\mathbf J}\dot{\mathbf q}=(0,1)+(-1,-9)=(-1,-8)\)`, R`\(\mathbf J^{-\top}\mathbf c=(-1,-9)\)（\(\mathbf c=(-8,1)\)），\(\boldsymbol\mu=(-1,-9)-\boldsymbol\Lambda(-1,-9)=(0,9)\)`, R`\(\mathbf p=\mathbf J^{-\top}(19.62,0)=(0,19.62)\)`, R`\(\mathbf F=(-1,-16)+(0,9)+(0,19.62)=(-1,12.62)\)`, R`\(\mathbf J^{\top}\mathbf F=(1+12.62,\ 1)\)`], a: R`\(\mathbf F=(-1,\ 12.62)\) N，换回关节正好是 \((13.62,\ 1)\) N·m` },
        scene: '2d', view: { x: [-1.1, 2.9], y: [-1, 2.3] },
        knobs: [{ k: 'T', label: '画一圈用时', min: .8, max: 4, step: .1, val: 1.6, unit: ' s' }, { type: 'chips', k: 'gr', label: '重力', opts: [[1, '有'], [0, '无']], val: 1 }],
        draw(g, s, t) {
          const c = [1.1, .75], r = .42, w = 2 * PI / s.T; s.ph = (s.ph || 0) + 0; const a = t * w * .35, x = add(c, scale([Math.cos(a), Math.sin(a)], r)), v = scale([-Math.sin(a), Math.cos(a)], r * w), ac = scale([Math.cos(a), Math.sin(a)], -r * w * w), q = B.ik2(x[0], x[1], 1, 1, 1), qd = solve(B.jac(q, L2), v), d = B.dynN(q, qd, L2, M2, s.gr ? G : 0), La = inv(lamInv(d)), Mi = inv(d.M), I = mul(La, ac), mu = mul(La, sub(mul(d.J, mul(Mi, d.c)), d.Jw)), p = mul(La, mul(d.J, mul(Mi, d.g))), F = add(add(I, mu), p), k = .03, P = B.fk(q, L2); g.grid(.5); B.base2(g, 0, 0, { w: .26 }); g.circle(...c, r, { c: 'mut', dash: true }); B.arm2(g, P, { a: .75, tip: false }); g.dot(...P[1], { r: 10, c: 'purple', ring: 'white' }); let o = x; [[p, 'gray', '重力'], [mu, 'orange', '速度项'], [I, 'green', '惯性']].forEach(([f, col]) => { const n = add(o, scale(f, k)); if (norm(f) > 1) g.arrow(...o, ...n, { c: col, w: 4 }); o = n; }); g.arrow(...x, ...o, { c: 'red', w: 3, dash: true }); g.dot(...x, { r: 11, c: 'purple', ring: 'white' }); g.text(-.55, 2.05, '灰：重力项 p\n橙：速度项 μ\n绿：惯性项 Λ·a\n红：需要的总力 F', { fs: 13, tag: true, align: 'left' }); s.o = [I, mu, p, F];
        },
        info: s => s.o ? `惯性 ${V(s.o[0], 1)}，速度项 ${V(s.o[1], 1)}，重力 ${V(s.o[2], 1)}，合计 <b>${V(s.o[3], 1)}</b> N（动画慢放）` : ''
      },
      {
        sec: 'B 末端的惯性', title: '奇异附近：末端变得无限重',
        why: ['第 5 章：奇异时某个方向不能动。现在看力和惯性怎么表现同一件事。', '工作空间控制器在奇异附近会要求巨大的力，必须提前防。', '日常：手臂完全伸直去撑墙，身体冲过来的力全压在骨头上｜工业现场：控制器会在接近奇异时切换到关节控制，或加阻尼'],
        q: '手臂伸直时，Λ 会怎样？',
        body: R`伸直时 \(\mathbf J\) 降秩，存在方向 \(\mathbf u\) 使 \(\mathbf J^{\top}\mathbf u=\mathbf 0\)（<b>沿手臂</b>）。于是 \(\mathbf u^{\top}\boldsymbol\Lambda^{-1}\mathbf u=0\)，有效质量趋于无穷。<br>招牌双连杆能算出明确结果：垂直于小臂推，恒为 1 kg；沿小臂推，\[\lambda_{\max}=1+\frac{1}{\sin^2q_2}\]\(q_2=90^\circ\) 时 2 kg，\(20^\circ\) 时 9.5 kg，\(5^\circ\) 时 133 kg。常用对策：求逆时加阻尼，\(\boldsymbol\Lambda_\lambda=(\mathbf J\mathbf M^{-1}\mathbf J^{\top}+\lambda^2\mathbf I)^{-1}\)，或放弃那个方向的控制。`,
        bodyS: '门开着的时候，推门边很轻松；顺着门板朝门轴顶，门纹丝不动，像在推<b>整堵墙</b>。手臂越接近伸直，沿手臂方向就越像那扇门。<br>把肘角往 0 拖：曲线直冲上天，紫色图形变成一根针。',
        one: '靠近奇异，沿不能动的方向有效质量趋于无穷。', next: '关节比需要的多时，多出来的力矩会不会干扰末端？',
        ex: { q: R`招牌双连杆，\(q_2=30^\circ\)。沿小臂方向给末端 10 N，加速度多大？\(q_2=90^\circ\) 时呢？`, s: [R`\(1+1/\sin^230^\circ=1+4=5\) kg → 2 m/s²`, R`\(1+1=2\) kg → 5 m/s²`], a: '2 m/s² 和 5 m/s²' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'q2', label: R`肘角 \(q_2\)`, min: 8, max: 172, step: 2, val: 60, fmt: D }],
        draw(g, s, t) {
          const q = [rad(15), rad(s.q2)], p = B.fk(q, L2), Li = lamInv(B.dynN(q, [0, 0], L2, M2, 0)), lm = 1 + 1 / Math.sin(q[1]) ** 2, A = g.panel(0, 0, .5, 1, { x: [-.9, 2.7], y: [-1.6, 2.3], free: false }); B.base2(A, 0, 0, { w: .26 }); A.clip(() => A.path(polar(Li, p[2], .14, 40), { c: 'purple', w: 2.5, close: true, fill: 'purple', fa: .15 })); B.arm2(A, p, { a: .8, tip: false }); [p[1], p[2]].forEach(z => A.dot(...z, { r: 10, c: 'purple', ring: 'white' })); A.text(.9, -1.35, '紫：各方向的有效质量', { c: 'purple', fs: 13 });
          B.plot(g, [.52, 0, 1, 1], { title: '有效质量 / kg', x: [0, 180], y: [0, 20], xt: [0, 45, 90, 135, 180], xn: ['0°', '45°', '90°', '135°', '180°'], yt: [0, 5, 10, 15, 20], xl: '肘角 q₂', legend: [['沿小臂', 'red'], ['垂直小臂', 'blue']], series: [{ f: x => Math.min(60, 1 + 1 / Math.sin(rad(x)) ** 2), a: 4, to: 176, c: 'red', w: 3 }, { f: () => 1, c: 'blue', w: 3 }] }).dot(s.q2, Math.min(20, lm), { r: 7, c: 'red', ring: 'white' }); s.o = lm;
        },
        info: s => `沿小臂方向 <b>${fmt(s.o || 0, 1)}</b> kg，垂直方向始终 1 kg`
      },
      {
        sec: 'C 冗余与碰撞', title: '力矩层面的零空间',
        g: { q: '三关节手臂，末端只管位置（2 维）。用第 6 章的伪逆做零空间投影，再把多余的力矩投影进去。末端会受影响吗？', o: ['不会，末端纹丝不动', '会，末端会被带走', '只有重力大时才会'], a: 1, why: '第 6 章的投影只保证零空间里的速度不影响末端。力矩要经过质量矩阵才变成加速度，投影时必须把 M 也算进去，否则末端照样加速。' },
        why: ['冗余机器人一边保持末端不动，一边想用多出来的关节避障、省力。', '这件事也可以在力矩层面做，同样要用一个投影矩阵。', '日常：端着满杯水转身，手要稳住｜工业现场：七轴协作臂推它的肘部，末端纹丝不动，靠的就是零空间投影'],
        q: '怎样加零空间力矩，才不扰动末端？',
        body: R`任意力矩拆成两部分：\[\boldsymbol\tau=\mathbf J^{\top}\mathbf F+\big(\mathbf I-\mathbf J^{\top}\bar{\mathbf J}^{\top}\big)\boldsymbol\tau_0\]要求第二部分对末端不产生加速度：\(\mathbf J\mathbf M^{-1}(\mathbf I-\mathbf J^{\top}\bar{\mathbf J}^{\top})\boldsymbol\tau_0=\mathbf 0\)，对任意 \(\boldsymbol\tau_0\) 成立，得\[\bar{\mathbf J}=\mathbf M^{-1}\mathbf J^{\top}\boldsymbol\Lambda\]叫<b>动力学一致逆</b>（dynamisch konsistente Inverse）。它正是第 6 章的加权伪逆，权矩阵取 \(\mathbf W=\mathbf M\)：在所有实现 \(\dot{\mathbf x}\) 的关节速度里，动能最小的那个。`,
        bodyS: '你坐在转椅上，手扶着桌上的一杯水。想扭扭腰，又不让杯子动。只看"手和腰的几何关系"还不够，腰<b>重</b>、手<b>轻</b>，用力时手会被带走。要按各部分的重量来分配力气。<br>两边关节 1 都在来回扭，左边按几何投影，右边按质量投影。看红点。',
        one: R`力矩层面的零空间要用 \(\bar{\mathbf J}=\mathbf M^{-1}\mathbf J^{\top}\boldsymbol\Lambda\)，不能用 \(\mathbf J^+\)。`, next: 'Λ 还能回答一个安全问题：撞到人有多疼？',
        ex: { q: R`两个 1 kg 滑块叠在一条直线上：\(x_1=q_1\)，\(x_2=q_1+q_2\)，只关心 \(x_2\)。\(\mathbf M=\begin{bmatrix}2&1\\1&1\end{bmatrix}\)，\(\mathbf J=\begin{bmatrix}1&1\end{bmatrix}\)。把 \(\boldsymbol\tau_0=(1,0)\) 投进零空间，分别用 \(\bar{\mathbf J}\) 和 \(\mathbf J^+\)，末端加速度各是多少？`, s: [R`\(\boldsymbol\Lambda^{-1}=\mathbf J\mathbf M^{-1}\mathbf J^{\top}=1\)，\(\bar{\mathbf J}=\mathbf M^{-1}\mathbf J^{\top}=(0,1)^{\top}\)`, R`投影后 \(\boldsymbol\tau=(1,0)\)，\(\mathbf M^{-1}\boldsymbol\tau=(1,-1)\)，\(\ddot x_2=1-1=0\)`, R`\(\mathbf J^+=(0.5,0.5)^{\top}\)：投影后 \((0.5,-0.5)\)，\(\mathbf M^{-1}\boldsymbol\tau=(1,-1.5)\)`], a: R`\(\bar{\mathbf J}\)：0；\(\mathbf J^+\)：−0.5 m/s²，末端被带走` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'am', label: '关节 1 的扭动力矩', min: 0, max: 10, step: 1, val: 6, unit: ' N·m' }],
        draw(g, s, t) {
          const q0 = B.memo(s, 'q', 1, () => ik3(1.4, .8, rad(-40), 1)), S = B.memo(s, 'S', s.am, () => ['p', 'd'].map(md => B.sim((x, u) => { const q = x.slice(0, 3), w = x.slice(3), d = B.dynN(q, w, L3, M3, 0), Mi = inv(d.M), La = inv(mul(mul(d.J, Mi), Tr(d.J))), Jb = md === 'd' ? mul(mul(Mi, Tr(d.J)), La) : LA.pinv(d.J), t0 = [s.am * Math.sin(2.2 * u) - 2 * w[0], -2 * w[1], -2 * w[2]], ta = sub(sub(t0, mul(Tr(d.J), mul(Tr(Jb), t0))), mul(Tr(d.J), mul(La, d.Jw))); return [...w, ...mul(Mi, ta)]; }, [...q0, 0, 0, 0], 4.3, .01, 2))), u = s.locked ? 0 : t % 5; s.o = []; (s.locked ? ['方案 A', '方案 B'] : ['几何投影 J⁺', '按质量投影']).forEach((n, i) => { const A = g.panel(i * .51, 0, i * .51 + .49, 1, { x: [-.9, 2.3], y: [-1.5, 1.9], free: false, title: n }), z = B.at(S[i], u).x, p = B.fk(z.slice(0, 3), L3), p0 = B.fk(q0, L3)[3], tr = S[i].filter(r => r.t <= u).map(r => B.fk(r.x.slice(0, 3), L3)[3]); A.dot(0, 0, { r: 13, c: 'gray' }); if (!s.locked && tr.length > 1) A.path(tr, { c: 'red', w: 2, dash: true }); B.arm2(A, p, { w: 10, c: ['blue', 'blue', 'sky'] }); A.cross(...p0, { c: 'green', r: 9, w: 3 }); if (s.am && !s.locked) { const v = Math.sin(2.2 * u); if (Math.abs(v) > .1) A.arc(0, 0, .26, v > 0 ? .3 : 2.6, v > 0 ? 2.6 : .3, { c: 'orange', head: true, w: 2 + 3 * Math.abs(v) }); } s.o.push(norm(sub(p[3], p0))); }); },
        info: s => s.o && !s.locked ? `末端离开目标：几何投影 <b>${fmt(100 * s.o[0], 1)}</b> cm，按质量投影 <b>${fmt(100 * s.o[1], 1)}</b> cm` : ''
      },
      {
        sec: 'C 冗余与碰撞', title: '碰撞：换个姿势就轻一些',
        why: ['有效质量直接决定撞上去的力。', '冗余机器人末端位置不变，换个姿势就能让危险方向更轻。', '日常：用胳膊肘撞和用指尖碰，速度一样，疼的程度差很多｜工业现场：协作机器人的速度上限按接触部位允许的力反推出来'],
        q: '末端以一定速度撞上人，力有多大？',
        body: R`把接触处看成刚度 \(k\) 的弹簧，人的部位被夹住不能退让。末端的动能全部变成弹性能：\[\tfrac12m_{\mathbf u}v^2=\tfrac12k\,\delta^2\ \Rightarrow\ F_{\max}=k\,\delta=v\sqrt{m_{\mathbf u}\,k}\]所以降低冲击有三条路：<b>慢一点</b>（正比）、<b>有效质量小一点</b>（平方根）、<b>软一点</b>（平方根，包上软皮）。连杆上任何一点都可以这样算，换成那一点的雅可比即可。大减速比机器人还要把第 9 章的转子折算惯量加进 \(\mathbf M\)，会重得多。`,
        bodyS: '同样的速度，一辆自行车和一辆卡车撞上来，后果不同。机器人末端有多像卡车，看<b>姿势</b>和<b>撞的方向</b>。<br>末端位置和速度都不变，拖动滑块让手臂换姿势：柱子是撞击力，有的姿势能少掉三分之一以上。',
        one: R`\(F_{\max}=v\sqrt{m_{\mathbf u}k}\)：慢、轻、软，三条路降低冲击。`, next: '力、惯性、运动都齐了。接下来的问题：该怎么动？第 11 章讲轨迹。',
        ex: { q: R`末端速度 0.5 m/s，接触刚度 75 kN/m。有效质量 1 kg 和 2 kg 时撞击力各多大？`, s: [R`\(0.5\sqrt{1\times75000}=137\) N`, R`\(0.5\sqrt{2\times75000}=194\) N`], a: R`137 N 和 194 N；质量加倍，力变 \(\sqrt2\) 倍` },
        note: '这是最保守的估计：人不退让、控制器来不及反应、没有阻尼。真正的安全评估要按标准测量。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'ph', label: '换姿势（末端不动）', min: -60, max: 120, step: 5, val: 0, fmt: D }, { type: 'chips', k: 'dr', label: '往哪边撞', opts: [[0, '向右'], [1, '向上']], val: 0 }, { k: 'v', label: '速度', min: .1, max: 1, step: .1, val: .5, unit: ' m/s' }],
        draw(g, s, t) {
          const q = ik3(1.3, .9, rad(s.ph), -1) || [0, 0, 0], p = B.fk(q, L3), Li = lamInv(B.dynN(q, [0, 0, 0], L3, M3, 0)), u = s.dr ? [0, 1] : [1, 0], m = mEff(Li, u), F = s.v * Math.sqrt(m * 75000), A = g.panel(0, 0, .56, 1, { x: [-.9, 2.4], y: [-1.3, 2.3], free: false }); B.base2(A, 0, 0, { w: .26 }); range(7, i => { const z = ik3(1.3, .9, rad(-60 + i * 30), -1); if (z) B.arm2(A, B.fk(z, L3), { a: .1, w: 6, tip: false }); }); B.arm2(A, p, { w: 11, c: ['blue', 'blue', 'sky'] }); A.path(polar(Li, p[3], .16, 9), { c: 'purple', w: 2, close: true, fill: 'purple', fa: .12 }); const w = seg(t % 2, 0, 1), a = add(p[3], scale(u, .1)), b = add(p[3], scale(u, .35 + .35 * w)); A.arrow(...a, ...b, { c: 'red', w: 5 }); const bx = add(p[3], scale(u, .95)); A.rect(bx[0] - (s.dr ? .3 : .06), bx[1] - (s.dr ? .06 : .3), s.dr ? .6 : .12, s.dr ? .12 : .6, { fill: 'pink', c: 'pink', fa: .8 });
          const K = g.panel(.58, 0, 1, 1, { x: [0, 10], y: [-1.6, 10], title: '估算的撞击力 / N' }), h = v => v / 520 * 9; K.line(.5, 0, 9.5, 0, { c: 'mut' }); K.rect(3, 0, 4, h(F), { fill: 'red', c: 'red', fa: .7 }); K.text(5, h(F), fmt(F, 0) + ' N', { c: 'red', bold: 1, dy: -14, fs: 18 }); K.text(5, -.8, '有效质量 ' + fmt(m) + ' kg', { c: 'purple', bold: 1 }); s.o = [m, F];
        },
        info: s => s.o ? `\\(${fmt(s.v, 1)}\\sqrt{${fmt(s.o[0])}\\times75000}\\) = <b>${fmt(s.o[1], 0)}</b> N（接触刚度按 75 kN/m 举例）` : ''
      }
    ],
    quiz: [
      { q: R`已知末端力 \(\mathbf F\)，求关节力矩，下列说法正确的是？`, o: [R`要先求 \(\mathbf J^{-1}\)`, R`\(\boldsymbol\tau=\mathbf J\mathbf F\)`, R`\(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\)`, '必须先知道质量矩阵'], a: 2, e: '由功率相等直接得到，不涉及求逆，也和惯性无关。奇异时某些方向的力对应零力矩，由结构承受。' },
      { q: '某姿势下，末端沿 x 方向动得最快。同样的关节力矩，沿 x 方向能顶住的力？', o: ['最小', '最大', '和其他方向一样', '与姿势无关'], a: 0, e: '速度椭圆与力椭圆半轴互为倒数。动得最快的方向，力臂最长，最扛不住。' },
      { q: R`\(\boldsymbol\Lambda=\mathrm{diag}(1,4)\) kg，沿 45° 推末端，加速度方向？`, o: ['正好 45°', '偏向 y（重的方向）', '随力的大小变化', '偏向 x（轻的方向）'], a: 3, e: R`\(\ddot{\mathbf x}=\boldsymbol\Lambda^{-1}\mathbf F\)，x 分量是 y 分量的 4 倍，方向约 14°。` },
      { q: '工作空间方程在奇异位形会出什么问题？', o: [R`\(\boldsymbol\Lambda\) 有一个方向变成了零`, R`\(\boldsymbol\Lambda\) 有一个方向趋于无穷`, '重力项在这个姿势下消失', '方程照常成立，只是算得慢'], a: 1, e: R`\(\mathbf J\mathbf M^{-1}\mathbf J^{\top}\) 降秩，不可逆。那个方向末端根本不能加速，等效于无穷重。关节空间方程仍然好用。` },
      { q: '冗余机器人在力矩层面加零空间动作，为什么要用动力学一致逆？', o: ['冗余时普通伪逆根本就算不出来', '用它才能让机器人避开奇异位形', '用它能省下不少实时控制的计算量', '力矩要经过 M 才变成加速度'], a: 3, e: '普通伪逆只在速度层面保证不影响末端；力矩层面要求加速度为零，因此权矩阵必须是质量矩阵。' },
      { q: '末端速度减半，其他不变，估算的撞击力变成？', o: ['四分之一', '一半', '0.7 倍', '不变'], a: 1, e: R`\(F=v\sqrt{mk}\)，和速度成正比。能量才变成四分之一；质量减半时力约为 0.7 倍。` }
    ],
    drills: [
      { q: R`两根 1 m 杆，杆端各 1 kg，竖直平面，\(\mathbf q=(90^\circ,-90^\circ)\)（大臂竖直向上，小臂水平向右）。末端要向下压 15 N。求关节力矩：先不计重力，再把重力补偿加上。`, en: R`Two links of 1 m with 1 kg at each link end, vertical plane, \(\mathbf q=(90^\circ,-90^\circ)\) (upper arm pointing straight up, forearm horizontal to the right). The end effector is to push downwards with 15 N. Compute the joint torques: first neglecting gravity, then including gravity compensation.`, de: R`Zwei Glieder der Länge 1 m mit je 1 kg am Gliedende, vertikale Ebene, \(\mathbf q=(90^\circ,-90^\circ)\) (Oberarm senkrecht nach oben, Unterarm waagerecht nach rechts). Der Endeffektor soll mit 15 N nach unten drücken. Berechnen Sie die Gelenkmomente: zunächst ohne Schwerkraft, dann mit Gravitationskompensation.`, s: [R`\(s_1=1,c_1=0,s_{12}=0,c_{12}=1\)：\(\mathbf J=\begin{bmatrix}-1&0\\1&1\end{bmatrix}\)`, R`\(\mathbf J^{\top}(0,-15)=(-15,-15)\) N·m`, R`重力项：\(g_1=2\times9.81\times0+9.81\times1=9.81\)，\(g_2=9.81\)`], a: R`不计重力 \((-15,-15)\)；加上补偿 \((-5.19,-5.19)\) N·m` },
      { q: R`同一姿势 \(\mathbf q=(90^\circ,-90^\circ)\)，\(\mathbf M=\begin{bmatrix}3&1\\1&1\end{bmatrix}\)。求 \(\boldsymbol\Lambda\)，并解释哪个方向轻。`, en: R`For the same configuration \(\mathbf q=(90^\circ,-90^\circ)\) with \(\mathbf M=\begin{bmatrix}3&1\\1&1\end{bmatrix}\), compute \(\boldsymbol\Lambda\) and explain in which direction the end effector is lighter.`, de: R`Berechnen Sie für dieselbe Stellung \(\mathbf q=(90^\circ,-90^\circ)\) mit \(\mathbf M=\begin{bmatrix}3&1\\1&1\end{bmatrix}\) die Matrix \(\boldsymbol\Lambda\) und erläutern Sie, in welcher Richtung der Endeffektor leichter ist.`, s: [R`\(\mathbf M^{-1}=\begin{bmatrix}0.5&-0.5\\-0.5&1.5\end{bmatrix}\)，\(\mathbf J=\begin{bmatrix}-1&0\\1&1\end{bmatrix}\)`, R`\(\mathbf M^{-1}\mathbf J^{\top}=\begin{bmatrix}-0.5&0\\0.5&1\end{bmatrix}\)`, R`\(\mathbf J\mathbf M^{-1}\mathbf J^{\top}=\begin{bmatrix}0.5&0\\0&1\end{bmatrix}\)`], a: R`\(\boldsymbol\Lambda=\mathrm{diag}(2,1)\) kg：垂直于小臂（y）只动末端 1 kg，沿小臂（x）要带上肘部的 1 kg` },
      { q: R`招牌双连杆，\(\mathbf q=(0,90^\circ)\)，静止，有重力。要让末端以 \(\ddot{\mathbf x}=(2,1)\) m/s² 起步，求末端力和关节力矩。`, en: R`Reference two-link arm of this course, \(\mathbf q=(0,90^\circ)\), at rest, gravity acting. The end effector is to start with \(\ddot{\mathbf x}=(2,1)\) m/s². Compute the end-effector force and the joint torques.`, de: R`Referenz-Zweigelenkarm dieses Kurses, \(\mathbf q=(0,90^\circ)\), in Ruhe, Schwerkraft wirkt. Der Endeffektor soll mit \(\ddot{\mathbf x}=(2,1)\) m/s² anfahren. Berechnen Sie die Endeffektorkraft und die Gelenkmomente.`, s: [R`\(\boldsymbol\Lambda=\mathrm{diag}(1,2)\)，\(\boldsymbol\mu=\mathbf 0\)（静止），\(\mathbf p=(0,19.62)\)`, R`\(\mathbf F=(2,2)+(0,19.62)=(2,21.62)\)`, R`\(\boldsymbol\tau=\mathbf J^{\top}\mathbf F=(-2+21.62,\ -2)\)`], a: R`\(\mathbf F=(2,\ 21.62)\) N，\(\boldsymbol\tau=(19.62,\ -2)\) N·m` },
      { q: R`把招牌双连杆末端的质量换成 3 kg（肘部仍 1 kg），\(\mathbf q=(0,90^\circ)\)。不用矩阵，凭直觉写出 \(\boldsymbol\Lambda\)，再说明理由。`, en: R`On the reference two-link arm, replace the end mass by 3 kg (the elbow mass remains 1 kg), \(\mathbf q=(0,90^\circ)\). Without using matrices, write down \(\boldsymbol\Lambda\) by physical intuition and justify it.`, de: R`Ersetzen Sie beim Referenz-Zweigelenkarm die Masse am Ende durch 3 kg (am Ellbogen weiterhin 1 kg), \(\mathbf q=(0,90^\circ)\). Geben Sie \(\boldsymbol\Lambda\) ohne Matrizenrechnung aus der Anschauung an und begründen Sie das Ergebnis.`, s: ['水平推：小臂绕肘转，肘部不动，只有末端 3 kg 在动', '竖直推：小臂竖着，顶着肘部一起上下，3 + 1 kg'], a: R`\(\boldsymbol\Lambda=\mathrm{diag}(3,4)\) kg（用公式计算结果相同）` }
    ],
    summary: [
      { t: '力的换算', d: '由功率相等，不用求逆', f: R`\boldsymbol\tau=\mathbf J^{\top}\mathbf F` },
      { t: '末端惯性', d: '力传进去，加速度传出来', f: R`\boldsymbol\Lambda=(\mathbf J\mathbf M^{-1}\mathbf J^{\top})^{-1}` },
      { t: '有效质量', d: '每个方向不同', f: R`m_{\mathbf u}=1/(\mathbf u^{\top}\boldsymbol\Lambda^{-1}\mathbf u)` },
      { t: '完整方程', d: '惯性 + 速度项 + 重力', f: R`\boldsymbol\Lambda\ddot{\mathbf x}+\boldsymbol\mu+\mathbf p=\mathbf F` },
      { t: '零空间', d: '用动力学一致逆', f: R`\bar{\mathbf J}=\mathbf M^{-1}\mathbf J^{\top}\boldsymbol\Lambda` },
      { t: '碰撞', d: '慢、轻、软', f: R`F_{\max}=v\sqrt{m_{\mathbf u}k}` }
    ],
    read: [
      { b: 'mr', s: '第 5 章 5.2 节、第 8 章 8.6 节', t: '读静力换算和任务空间动力学。' },
      { b: 'sic', s: '第 7 章，按索引查 "operational space"', t: '读工作空间里的动力学模型。' }
    ]
  });
})();
