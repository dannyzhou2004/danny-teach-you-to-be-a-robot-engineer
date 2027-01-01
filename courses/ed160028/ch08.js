/* ED160028 第 8 章：牛顿–欧拉与多体系统 */
(function () {
  const { fmt, rad, deg, range, add, sub, scale, dot, norm, clamp, solve, rk4, mul, rt, expSO3, axisAngle, cross } = LA, PI = Math.PI, B = window.LIB_ed160028, G = 9.81;
  const D = v => v + '°', V = (a, n = 2) => '(' + a.map(x => fmt(x, n)).join(', ') + ')';
  const cr = (a, b) => a[0] * b[1] - a[1] * b[0];
  /* 两根匀质杆（各 1 kg、1 m），用于自由体图和投影 */
  const ROD = { l1: 1, l2: 1, m1: 1, m2: 1, a1: .5, a2: .5, I1: 1 / 12, I2: 1 / 12, g: G };
  /* 三个同质量（1.2 kg）的物体：对质心主轴的转动惯量 */
  const OBJ = { box: [.005, .01, .013], rod: [.00024, .01612, .01612], disk: [.00679, .00679, .0135] };
  /* 自由刚体：体坐标欧拉方程 + 姿态积分 */
  const tumble = (I, w0, T) => { const f = x => [(I[1] - I[2]) * x[1] * x[2] / I[0], (I[2] - I[0]) * x[2] * x[0] / I[1], (I[0] - I[1]) * x[0] * x[1] / I[2]], h = .004; let x = w0, Q = LA.I(3); const o = [{ t: 0, w: x, Q }]; for (let i = 1; i <= Math.round(T / h); i++) { const n = rk4(f, x, h); Q = mul(Q, expSO3(scale(add(x, n), h / 2))); x = n; if (i % 3 === 0) o.push({ t: i * h, w: x, Q }); } return o; };
  /* 招牌双连杆的递推牛顿–欧拉 */
  const rne = (q, w, a, g0 = G) => { const W = [w[0], w[0] + w[1]], A = [a[0], a[0] + a[1]], r1 = [Math.cos(q[0]), Math.sin(q[0])], r2 = [Math.cos(q[0] + q[1]), Math.sin(q[0] + q[1])], pp = r => [-r[1], r[0]], a1 = add(add([0, g0], scale(pp(r1), A[0])), scale(r1, -W[0] * W[0])), a2 = add(add(a1, scale(pp(r2), A[1])), scale(r2, -W[1] * W[1])), f2 = a2, f1 = add(a1, f2), n2 = cr(r2, f2), n1 = n2 + cr(r1, f1); return { W, A, r1, r2, a1, a2, f1, f2, n1, n2 }; };

  RCI.chapter(8, {
    title: '牛顿–欧拉与多体系统', en: 'Newton–Euler Equations and Multibody Systems',
    intro: { need: R`第 7 章的四步配方 \(\sum\mathbf J^{\top}(m\mathbf a-\mathbf F^e)=\mathbf 0\)，第 4 章的递推速度和加速度，第 5 章的雅可比。`, goals: ['写出一个刚体的动量定理和角动量定理', '查表并用平行轴定理算转动惯量', R`说清 \(\mathbf M(\mathbf q)\ddot{\mathbf q}+\mathbf h=\mathbf B\boldsymbol\tau\) 每一项从哪来`, '手推平面双连杆的运动方程并代数字', '用递推牛顿–欧拉手算一组关节力矩'] },
    steps: [
      {
        sec: 'A 一个刚体', title: '两根木棍：敲正中和敲端头',
        g: { q: '冰面上两根一样的木棍，用同样的力道各敲一下：一根敲正中，一根敲端头。哪根的质心跑得快？', o: ['敲正中的那根', '敲端头的那根', '两根跑得一样快'], a: 2, why: '质心的加速度只取决于合力，和作用点无关。敲端头的那根还额外转起来，多出来的动能来自锤子推得更远、做功更多。' },
        why: ['第 7 章的物体都是一个点。连杆有大小，要先弄清"整体怎么移动"。', '一个刚体的运动拆成两半：质心移动 + 绕质心转动，各用一条定律。', '日常：扔出去的扳手乱转，但中间某一点走标准抛物线｜工业现场：机器人甩一个大零件，质心的加速度决定手腕受多大的力'],
        q: '有大小的物体，牛顿定律还能直接用吗？',
        body: R`把物体看成很多小块，每块写 \(m_i\mathbf a_i=\mathbf F_i\) 再相加。内部的拉扯成对抵消，剩下 <b>动量定理</b>（Impulssatz，Newton）：\[m\,\mathbf a_S=\sum\mathbf F\]<ul><li>\(\mathbf a_S\)：<b>质心</b> S（Schwerpunkt）的加速度</li><li>\(\sum\mathbf F\)：所有外力之和，<b>不管作用在哪一点</b></li></ul>质心位置是加权平均 \(\mathbf r_S=\dfrac{1}{m}\sum m_i\mathbf r_i\)。作用点的影响全部归到转动那一半（第 5 步）。`,
        bodyS: '一大群人手拉手在冰上乱转。别管他们里面怎么拉扯，<b>整群人的中心</b>往哪走，只看外面的人推了多大力。<br>画面里上下两根棍子挨了同样一锤：蓝点（质心）始终并排前进；敲偏的那根顺便打起了转。',
        one: R`\(m\mathbf a_S=\sum\mathbf F\)：作用点只影响转动，不影响质心。`, next: '转动那一半要用"转起来有多难"，它怎么算？',
        scene: '2d', view: { x: [-.8, 3.8], y: [-1.85, 1.85] },
        knobs: [{ k: 'd', label: '下面那根：敲击点离质心', min: 0, max: .5, step: .05, val: .5, unit: ' m' }, { k: 'J', label: '一锤的冲量', min: .3, max: .9, step: .1, val: .6, unit: ' N·s' }],
        draw(g, s, t) {
          const u = s.locked ? 0 : Math.max(0, t % 6 - .8), x = s.J * u; s.w = 12 * s.J * s.d; g.grid(1); [[.95, 0, '敲正中'], [-.95, s.d, '敲偏处']].forEach(([y, d, n]) => { const a = PI / 2 + 12 * s.J * d * u, e = [Math.cos(a) * .5, Math.sin(a) * .5]; g.line(-.5, y, 3.7, y, { c: 'grid', dash: true }); g.line(x - e[0], y - e[1], x + e[0], y + e[1], { c: 'gold', w: 13 }); g.dot(x, y, { r: 7, c: 'blue', ring: 'white' }); if (u < .05) { g.arrow(-.62, y + d, -.06, y + d, { c: 'red', w: 5 }); g.text(-.4, y + d, n, { c: 'red', bold: 1, dy: d > .4 ? 16 : -16, fs: 13 }); } }); if (!s.locked && x < 3.7) g.line(x, -1.5, x, 1.5, { c: 'blue', dash: true, w: 1.5 }); if (!s.locked) g.text(x, 0, '质心并排', { c: 'blue', bold: 1, dx: 36, fs: 13 });
        },
        info: s => `两根的质心速度都是 ${fmt(s.J, 1)} m/s（m = 1 kg）；下面那根转速 ${fmt(s.w || 0, 1)} rad/s`
      },
      {
        sec: 'A 一个刚体', title: '惯性张量：转起来有多难',
        why: ['移动的难易只看质量一个数。转动还看质量离轴多远，而且换根轴就不一样。', '连杆的惯性参数是动力学模型的原料，CAD 软件能直接导出。', '日常：花样滑冰运动员收紧手臂就转得更快｜工业现场：抓不同工件时要把负载的质量、质心、惯量填进机器人控制器'],
        q: '怎样用一组数记录"绕任意轴转起来有多难"？',
        body: R`<b>惯性张量</b>（Trägheitstensor），对质心、在贴着物体的坐标系里：\[\mathbf I_S=\begin{bmatrix}I_x&I_{xy}&I_{xz}\\I_{xy}&I_y&I_{yz}\\I_{xz}&I_{yz}&I_z\end{bmatrix},\quad\begin{aligned}I_x&=\int(y^2+z^2)\,dm\\I_{xy}&=-\int xy\,dm\end{aligned}\]对角线是绕三根轴的<b>转动惯量</b>；质量对称于坐标面时，非对角项为 0，这时的轴叫<b>主轴</b>（Hauptachsen）。常用结果：<table><tr><td>细杆，绕中点横轴</td><td>\(\tfrac1{12}ml^2\)</td></tr><tr><td>圆盘 / 圆柱，绕自身轴</td><td>\(\tfrac12mr^2\)</td></tr><tr><td>长方体，绕 x</td><td>\(\tfrac1{12}m(b^2+c^2)\)</td></tr></table>`,
        bodyS: '同样 1.2 kg 的东西：长杆绕自己的轴一搓就飞转；要让它像风车一样转，费劲得多，因为质量跑到离轴远的地方去了。<br>画面里用<b>同样大小的力矩</b>去转。换物体、换轴，看谁先转起来。',
        one: '质量离轴越远，越难转；三根轴的难度各不相同。', next: '这三个数不同，会带来什么后果？',
        ex: { q: R`长方体 1.2 kg，边长 \(a=0.3\)（x），\(b=0.2\)（y），\(c=0.1\)（z）m。求对质心的惯性张量。`, s: [R`\(I_x=\tfrac{1.2}{12}(0.2^2+0.1^2)=0.1\times0.05=0.005\)`, R`\(I_y=0.1\times(0.3^2+0.1^2)=0.010\)`, R`\(I_z=0.1\times(0.3^2+0.2^2)=0.013\)`], a: R`\(\mathbf I_S=\mathrm{diag}(0.005,\ 0.010,\ 0.013)\) kg·m²` },
        note: R`换到方向不同的坐标系：\({}^0\mathbf I=\mathbf R\,{}^K\mathbf I\,\mathbf R^{\top}\)。在惯性系里 \({}^0\mathbf I\) 随姿势变，在体坐标里是常数。`,
        scene: '3d', cam: { target: [0, 0, 0], r: 3.6, th: -1.0, ph: .42 },
        knobs: [{ type: 'chips', k: 'ob', label: '物体（都是 1.2 kg）', opts: [['box', '长方体'], ['rod', '长杆'], ['disk', '圆盘']], val: 'box' }, { type: 'chips', k: 'ax', label: '绕哪根轴', opts: [[0, 'x'], [1, 'y'], [2, 'z']], val: 0 }],
        build(w, s) { s.gr = w.group(); s.sh = { box: [w.box([0, 0, 0], [1.2, .8, .4], { c: 'gold', in: s.gr })], rod: [w.cyl([-.8, 0, 0], [.8, 0, 0], .08, { c: 'gold', in: s.gr })], disk: [w.cyl([0, 0, -.04], [0, 0, .04], .6, { c: 'gold', in: s.gr }), w.box([.35, 0, .045], [.25, .06, .01], { c: 'red', in: s.gr })] }; s.arr = ['red', 'green', 'blue'].map((c, i) => w.arrow([0, 0, 0], range(3, k => k === i ? 1.15 : 0), { c, r: .018 })); s.lb = ['red', 'green', 'blue'].map((c, i) => w.label('I' + i, 'x 轴 0.005', range(3, k => k === i ? (w.S.W < 760 && i === 2 ? .8 : 1.25) : 0), c)); s.ang = 0; s.rate = 0; s.key = ''; },
        tick(w, s, t, dt) { const I = OBJ[s.ob], k = s.ob + s.ax; if (k !== s.key || s.ck > 4) { s.key = k; s.ang = 0; s.rate = 0; s.ck = 0; } s.ck += dt; if (s.ck > .5) { s.rate += .004 / I[s.ax] * dt; s.ang += s.rate * dt; } s.gr.set(rt(axisAngle(range(3, i => i === s.ax ? 1 : 0), s.ang), [0, 0, 0])); Object.keys(s.sh).forEach(n => s.sh[n].forEach(m => m.show(n === s.ob))); s.lb.forEach((l, i) => l.set(`${'xyz'[i]} 轴 ${fmt(I[i], 4)}`)); },
        info: s => s.key ? `力矩 0.004 N·m，转动惯量 <b>${fmt(OBJ[s.ob][s.ax], 4)}</b> kg·m²，现在转速 ${fmt(s.rate, 1)} rad/s` : ''
      },
      {
        sec: 'A 一个刚体', title: '角动量 L 和角速度 ω 同方向吗',
        g: { q: '一只对称哑铃，斜着焊在竖直轴上，质心正好在轴上。让它匀速转，轴承需要出力吗？', o: ['不需要，匀速转动没有加速度', '不需要，质心在轴上就平衡了', '需要，力的方向跟着一起转'], a: 2, why: '质心在轴上只保证合力为零（静平衡）。角动量 L 斜着，被带着转，方向一直在变，必须有力矩去改变它。' },
        why: ['移动时动量和速度总是同方向。转动时的对应量是什么样，要单独看。', '设计主轴、轮子这类转动零件时，这一步的结论用得上。', '日常：高速旋转的车轮和风扇扇叶｜工业现场：高速主轴、无人机桨叶出厂前要做转动测试'],
        q: '转动的"惯性量"是什么？它和角速度同方向吗？',
        body: R`对质心的<b>角动量</b>（Drall / Drehimpuls）：\[\mathbf L_S=\mathbf I_S\,\boldsymbol\omega\]它是矩阵乘向量，一般<b>改变方向</b>。只有绕惯性主轴转时 \(\mathbf L\parallel\boldsymbol\omega\)。<br>匀速转时 \(\mathbf L\) 长度不变，但被带着转，由第 4 章的求导规则：\[\dot{\mathbf L}_S=\boldsymbol\omega\times\mathbf L_S\neq\mathbf 0\]这份变化必须由轴承的力矩 \(\mathbf M\) 提供。画面里红箭头就是它，和 \(\boldsymbol\omega\)、\(\mathbf L\) 都垂直，跟着哑铃一起转。<br>工程上把零件修到不需要这份力矩，叫<b>动平衡</b>（dynamisches Auswuchten）。`,
        bodyS: '哑铃的两个球都想往外甩，于是杆总想<b>躺平</b>，和转轴成直角。轴硬拽着它不让躺，就得不停使劲。<br>橙箭头是角动量，它不沿转轴，跟着扫出一个圆锥。把哑铃的倾角调到 90°，橙箭头就和转轴重合，红色力矩消失；调到 0°，两个球就在转轴上，角动量为零（球当作质点），橙、红箭头都不见了。',
        one: R`\(\mathbf L=\mathbf I\boldsymbol\omega\) 一般不与转轴平行；歪了就要力矩去维持。`, next: '转轴如果不过质心，转动惯量怎么换算？',
        ex: { q: R`两球各 1 kg，离中心 0.5 m，杆与竖直轴夹角 30°，\(\omega=2\) rad/s。此刻杆在 x–z 平面内。求 \(\mathbf L\) 和所需力矩。`, s: [R`球的位置 \(\pm(0.25,0,0.433)\)`, R`\(I_z=2\times0.25^2=0.125\)，\(I_{xz}=-2\times0.25\times0.433=-0.2165\)`, R`\(\mathbf L=2\,(I_{xz},0,I_z)=(-0.433,\ 0,\ 0.25)\)`, R`\(\mathbf M=(0,0,2)\times\mathbf L=(0,-0.866,0)\)`], a: R`\(\mathbf L\) 与转轴夹 60°；力矩 0.866 N·m` },
        scene: '3d', cam: { target: [0, 0, .05], r: 3.9, th: -1.1, ph: .3 },
        knobs: [{ k: 'be', label: '哑铃与转轴的夹角', min: 0, max: 90, step: 5, val: 35, fmt: D }, { k: 'om', label: R`转速 \(\omega\)`, min: 0, max: 4, step: .2, val: 2, unit: ' rad/s' }],
        build(w, s) { w.ground({ size: 3, step: .5, z: -1.15 }); w.cyl([0, 0, -1.15], [0, 0, 1.15], .03, { c: 'gray' }); s.rod = w.cyl([0, 0, 0], [0, 0, 1], .035, { c: 'gold' }); s.b = [w.sphere([0, 0, 0], .15, { c: 'gold' }), w.sphere([0, 0, 0], .15, { c: 'gold' })]; s.aw = w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .032 }); s.aL = w.arrow([0, 0, 0], [0, 0, 1], { c: 'orange', r: .032 }); s.aM = w.arrow([0, 0, 0], [0, 1, 0], { c: 'red', r: .032 }); s.co = w.line([[0, 0, 0], [0, 0, 1]], { c: 'orange', r: .008 }); s.l = [w.label('w', 'ω 转轴', [0, 0, 1.3], 'dark'), w.label('L', 'L 角动量', [0, 0, 1], 'gold'), w.label('M', 'M 力矩', [0, 0, 1], 'red')]; s.ph = 0; },
        tick(w, s, t, dt) { s.ph += s.om * dt; const b = rad(s.be), p = scale([Math.sin(b) * Math.cos(s.ph), Math.sin(b) * Math.sin(s.ph), Math.cos(b)], .85), m = .5 / .85, r = scale(p, m), om = [0, 0, s.om], L = scale(cross(r, cross(om, r)), 2), M = cross(om, L); s.o = [L, M]; s.rod.set(scale(p, -1), p); s.b[0].at(p); s.b[1].at(scale(p, -1)); s.aw.set([0, 0, 0], [0, 0, Math.max(.02, .3 * s.om)]).show(s.om > 0); const k = 1.1, l = scale(L, k), n = scale(M, .5), sL = norm(l) > .05 && !s.locked, sM = norm(n) > .05 && !s.locked; s.aL.set([0, 0, 0], sL ? l : [0, 0, .1]).show(sL); s.aM.set([0, 0, 0], sM ? n : [0, .1, 0]).show(sM); s.l[0].at([0, 0, .3 * s.om + .12]).show(s.om > 0); s.l[1].at(scale(l, 1.12)).show(sL); s.l[2].at(scale(n, 1.12)).show(sM); const c = Math.hypot(l[0], l[1]); s.co.set(range(41, i => [c * Math.cos(i * PI / 20), c * Math.sin(i * PI / 20), l[2]])).show(sL && c > .05); },
        info: s => s.o && !s.locked ? `\\(\\mathbf L\\) = ${V(s.o[0])}，力矩大小 <b>${fmt(norm(s.o[1]))}</b> N·m` : ''
      },
      {
        sec: 'A 一个刚体', title: '换轴：Steiner 平行轴定理',
        why: ['表格里的转动惯量都是绕质心的。连杆却绕着一端的关节转。', '以后每次把几个零件拼成一根连杆，都用这一条。', '日常：拎着锤子头转比拎着锤柄末端转省力｜工业现场：电机装在连杆末端，对关节的惯量贡献是 m·a²，所以要尽量往根部装'],
        q: '转轴不过质心时，转动惯量多出多少？',
        body: R`转轴从质心<b>平行</b>移开距离 \(a\)（<b>Satz von Steiner</b>，平行轴定理）：\[I_A=I_S+m\,a^2\]必须从<b>质心轴</b>出发；两根都不过质心的轴之间不能直接用。例：匀质杆绕一端 \[\tfrac1{12}ml^2+m\big(\tfrac l2\big)^2=\tfrac13ml^2\]由几个零件组成的连杆：先各自换到同一根轴，再相加。`,
        bodyS: '端着一根长竹竿转圈。握正中，转起来最轻松；握得越偏，整根竹竿都得跟着画大圈，费的劲按距离的<b>平方</b>涨。<br>拖动转轴的位置：右边曲线最低点永远在质心。左边始终用同样的力矩，看转速差多少。',
        one: R`\(I_A=I_S+ma^2\)，过质心的轴最省力。`, next: '质量和惯量都有了，转动的定律完整写出来是什么样？',
        ex: { q: '连杆 = 匀质杆（2 kg，0.6 m）+ 末端电机（1 kg，当作质点）。求绕另一端关节的转动惯量。', s: [R`杆：\(\tfrac13\times2\times0.6^2=0.24\)`, R`电机：\(1\times0.6^2=0.36\)`], a: R`0.60 kg·m²。电机只占 1/3 质量，却贡献了 60%` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'aa', label: '转轴离质心 a', min: 0, max: 1, step: .05, val: .5, unit: ' m' }],
        draw(g, s, t, dt) {
          const I = 1 / 12 + s.aa * s.aa; if (s.key !== s.aa || s.ck > 5) { s.key = s.aa; s.ang = 0; s.rate = 0; s.ck = 0; } s.ck += dt; s.rate += .25 / I * dt; s.ang += s.rate * dt; const A = g.panel(0, 0, .5, 1, { x: [-1.6, 1.6], y: [-1.9, 1.9], free: false, title: '力矩恒为 0.25 N·m（从上往下看）' }), e = [Math.cos(s.ang), Math.sin(s.ang)], S = scale(e, s.aa), a = add(S, scale(e, -.5)), b = add(S, scale(e, .5)); A.circle(0, 0, Math.max(.02, s.aa), { c: 'blue', dash: true, w: 1.2 }); if (s.aa > .5) A.line(0, 0, ...a, { c: 'gray', w: 3, dash: true }); A.line(...a, ...b, { c: 'gold', w: 14 }); A.dot(...S, { r: 6, c: 'blue', ring: 'white' }); if (s.aa > .12) A.text(...S, 'S', { c: 'blue', bold: 1, dy: -18 }); A.dot(0, 0, { r: 8, c: 'red', ring: 'white' }); A.text(0, 0, '转轴', { c: 'red', bold: 1, dy: 22, fs: 13 }); A.arc(0, 0, .3, s.ang + .3, s.ang + 1.6, { c: 'orange', head: true, w: 3 });
          B.plot(g, [.52, 0, 1, 1], { title: '1 kg、1 m 匀质杆的转动惯量', x: [0, 1], y: [0, 1.2], xt: [0, .25, .5, .75, 1], xn: ['0', '0.25', '0.5', '0.75', '1'], yt: [0, .3, .6, .9, 1.2], xl: '转轴离质心 a / m', series: [{ f: () => 1 / 12, c: 'blue', dash: true, w: 1.5 }, { f: a => 1 / 12 + a * a, c: 'red' }] }).dot(s.aa, I, { r: 7, c: 'red', ring: 'white' });
        },
        info: s => `\\(I_A\\) = 0.083 + ${fmt(s.aa * s.aa, 3)} = <b>${fmt(1 / 12 + s.aa * s.aa, 3)}</b> kg·m²${Math.abs(s.aa - .5) < .01 ? '，正好 1/3：绕端点' : ''}`
      },
      {
        sec: 'A 一个刚体', title: '角动量定理与 Euler 方程',
        g: { q: '把手机抛起来让它翻跟头，三根轴各试一次（绕长边、绕短边、绕屏幕法线）。哪种一定会歪？', o: ['哪根轴都不会歪', '绕转动惯量居中的那根轴', '绕转动惯量最大的那根轴'], a: 1, why: '绕最大和最小惯量的轴，小扰动只会让它轻微晃动；绕中间那根轴，小扰动会越滚越大，直到整个翻过去。没有外力矩时守恒的是 L，不是 ω。' },
        why: ['质心那一半由 Newton 给出，转动这一半由 Euler 给出，合起来就是"牛顿–欧拉"。', '它说明为什么转动比移动多出一项 ω×Iω。', '日常：把手机、网球拍抛到空中转起来｜工业现场：手腕高速旋转时，电机要多出一份陀螺力矩'],
        q: '力矩怎样改变转动？',
        body: R`<b>角动量定理</b>（Drallsatz，Euler），对质心：\[\dot{\mathbf L}_S=\sum\mathbf M_S\]代入 \(\mathbf L_S=\mathbf I_S\boldsymbol\omega\)，在<b>贴着物体</b>的坐标系里 \(\mathbf I_S\) 是常数，用第 4 章的求导规则：\[\mathbf I_S\dot{\boldsymbol\omega}+\boldsymbol\omega\times\mathbf I_S\boldsymbol\omega=\sum\mathbf M_S\]第二项叫<b>陀螺力矩</b>（Kreiselmoment）。绕固定方向的主轴转时它为零，退回熟悉的 \(I\dot\omega=M\)。平面机器人就属于这种情况。`,
        bodyS: '太空里抛出一块转动的木板，谁也没碰它。绕长边、绕板面的法线都转得稳稳的；绕中间那根轴，转着转着<b>突然翻身</b>，过一会儿又翻回来。<br>橙箭头是角动量，全程<b>纹丝不动</b>；紫箭头是角速度，它在乱晃。',
        one: R`\(\mathbf I\dot{\boldsymbol\omega}+\boldsymbol\omega\times\mathbf I\boldsymbol\omega=\mathbf M\)：多出来的一项来自 L 被带着转。`, next: '单个刚体齐了。几个刚体连在一起时，先从哪下手？',
        ex: { q: R`卫星 \(\mathbf I_S=\mathrm{diag}(1,2,3)\) kg·m²，要让它在体坐标里保持 \(\boldsymbol\omega=(1,0,2)\) rad/s 不变，需要多大的力矩？`, s: [R`\(\dot{\boldsymbol\omega}=\mathbf 0\)，\(\mathbf I\boldsymbol\omega=(1,0,6)\)`, R`\(\boldsymbol\omega\times\mathbf I\boldsymbol\omega=(0\cdot6-2\cdot0,\ 2\cdot1-1\cdot6,\ 0)\)`], a: R`\((0,-4,0)\) N·m。不给这份力矩，转轴就会漂走` },
        scene: '3d', cam: { target: [0, 0, 0], r: 3.8, th: -1.15, ph: .4 },
        knobs: [{ type: 'chips', k: 'ax', label: '主要绕哪根轴', opts: [[0, '长边（惯量最小）'], [1, '短边（居中）'], [2, '法线（最大）']], val: 1 }, { k: 'ep', label: '一开始歪了多少', min: 0, max: 10, step: 1, val: 2, fmt: v => v + '%' }],
        build(w, s) { s.gr = w.group(); w.box([0, 0, 0], [1.5, .85, .12], { c: 'blue', in: s.gr }); w.box([0, 0, .065], [1.36, .72, .01], { c: 'sky', in: s.gr }); w.box([.6, 0, .075], [.06, .3, .01], { c: 'red', in: s.gr }); s.aw = w.arrow([0, 0, 0], [0, 0, 1], { c: 'purple', r: .03 }); s.aL = w.arrow([0, 0, 0], [0, 0, 1], { c: 'orange', r: .03 }); s.l = [w.label('w', '角速度 ω', [0, 0, 1], 'dark'), w.label('L', '角动量 L', [0, 0, 1], 'gold')]; },
        tick(w, s, t) { const I = [.05, .15, .2], S = B.memo(s, 'S', [s.ax, s.ep], () => tumble(I, range(3, i => i === s.ax ? 4 : 4 * s.ep / 100), 14)), R0 = [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], LA.I(3)][s.ax], z = S[Math.min(S.length - 1, Math.round((s.locked ? 0 : t % 14) / .012))], R1 = mul(R0, z.Q), wo = mul(R1, z.w), L = mul(R1, z.w.map((v, i) => v * I[i])); s.gr.set(rt(R1, [0, 0, 0])); const a = scale(LA.unit(wo), 1.25), b = scale(LA.unit(L), 1.3); s.aw.set([0, 0, 0], a); s.aL.set([0, 0, 0], b); s.l[0].at(add(scale(a, 1.05), [.28, 0, -.05])); s.l[1].at(add(scale(b, .8), [-.3, 0, 0])); s.o = [z.w[s.ax], norm(L)]; s.mx = Math.max(Math.abs(wo[0]), Math.abs(wo[1])); },
        info: s => s.o ? `绕所选体轴的转速 ${fmt(s.o[0])} rad/s（开始是 4）；角动量大小恒为 ${fmt(s.o[1], 3)}` : ''
      },
      {
        sec: 'B 多体方程', title: '切开关节，画自由体图',
        why: ['单个刚体的两条定律齐了。机器人是好几个刚体用关节串起来的。', '画图数清楚未知数，才知道后面为什么要"投影"。', '日常：研究一列火车，可以一节一节车厢单独看挂钩的拉力｜工业现场：关节内力就是选轴承、算螺栓的依据'],
        q: '连在一起的几个刚体，怎样分别列方程？',
        body: R`<b>切开原理</b>（Schnittprinzip）：在关节处切断，每根连杆单独画出所有的力，切口处两侧的力<b>大小相等、方向相反</b>。每个刚体写\[\begin{aligned}m_i\mathbf a_{S_i}&=\sum\mathbf F\\\mathbf I_i\dot{\boldsymbol\omega}_i+\boldsymbol\omega_i\times\mathbf I_i\boldsymbol\omega_i&=\sum\mathbf M_{S_i}\end{aligned}\]平面双连杆：\(2\times3=6\) 个方程；未知数 \(\ddot q_1,\ddot q_2\) 加每个关节 2 个支撑力，也是 6 个。能解，但里面有 4 个是我们不关心的约束力。空间六轴臂：36 个方程，30 个约束力。`,
        bodyS: '几个人手拉手站一排。想知道每个人受多大力，就让他们<b>松开手</b>，把"你拉我、我拉你"画成一对反向的箭头，再逐个分析。<br>拖动滑块把两根杆拉开：红箭头成对出现，一正一反，大小相同。',
        one: '切开一个关节，就冒出一对大小相等、方向相反的力。', next: '怎样不求那 4 个约束力，直接得到 2 个有用的方程？',
        scene: '2d', view: { x: [-.9, 3.1], y: [-1, 2.75] },
        knobs: [{ k: 'ex', label: '拉开', min: 0, max: 1, step: .05, val: .8, fmt: v => fmt(100 * v, 0) + '%' }],
        draw(g, s, t) {
          const p = [1.1, 1.6], q1 = .55 + .22 * Math.sin(p[0] * t), q2 = .7 + .4 * Math.sin(p[1] * t), w1 = .22 * p[0] * Math.cos(p[0] * t), w2 = w1 + .4 * p[1] * Math.cos(p[1] * t), a1 = -.22 * p[0] ** 2 * Math.sin(p[0] * t), a2 = a1 - .4 * p[1] ** 2 * Math.sin(p[1] * t), r1 = [Math.cos(q1), Math.sin(q1)], r2 = [Math.cos(q1 + q2), Math.sin(q1 + q2)], ac = (r, w, a) => [-r[1] * a - r[0] * w * w, r[0] * a - r[1] * w * w], A1 = ac(r1, w1, a1), A2 = ac(r2, w2, a2), aS1 = add(scale(A1, .5), [0, G]), aS2 = add(add(A1, scale(A2, .5)), [0, G]), f2 = aS2, f1 = add(aS1, f2), n2 = a2 / 12 + cr(scale(r2, .5), f2), n1 = a1 / 12 + n2 + cr(scale(r1, .5), aS1) + cr(r1, f2), k = .045, e = s.ex, d1 = [.12 * e, .5 * e], d2 = [.45 * e, 1.0 * e], O = d1, P = add(d1, r1), Q = add(r1, d2), E = add(Q, r2); s.o = [f1, f2, n1, n2];
          B.base2(g, 0, 0, { w: .3 }); g.dot(0, 0, { r: 7, c: 'gray', ring: 'white' }); if (e > .1) { g.line(0, 0, ...O, { c: 'mut', dash: true, w: 1.2 }); g.line(...P, ...Q, { c: 'mut', dash: true, w: 1.2 }); } g.line(...O, ...P, { c: 'blue', w: 12, a: .8 }); g.line(...Q, ...E, { c: 'sky', w: 12, a: .9 }); [O, P, Q].forEach(z => g.dot(...z, { r: 7, c: 'orange', ring: 'white' })); [[O, r1, '杆 1'], [Q, r2, '杆 2']].forEach(([o, r, n]) => { const S = add(o, scale(r, .5)); g.dot(...S, { r: 5, c: 'ink' }); g.arrow(...S, S[0], S[1] - G * k, { c: 'green', w: 3.5 }); g.text(S[0], S[1] - G * k, 'mg', { c: 'green', bold: 1, dy: 12, fs: 13 }); g.text(...add(o, scale(r, .72)), n, { c: 'blue', bold: 1, dx: n === '杆 1' ? 6 : 30, dy: n === '杆 1' ? -20 : 4, fs: 13 }); });
          if (e > .25) { const F = (o, f, l) => { g.arrow(...o, ...add(o, scale(f, k)), { c: 'red', w: 4 }); if (l) g.text(...add(o, scale(f, k)), l, { c: 'red', bold: 1, dx: -18, dy: f[1] > 0 ? -8 : 10, fs: 13 }); }; F(O, f1, 'F₁'); F([0, 0], scale(f1, -1), '−F₁'); F(Q, f2, 'F₂'); F(P, scale(f2, -1), '−F₂'); } g.arc(...O, .26, q1 + .5, q1 + 2.2, { c: 'purple', head: true, w: 3 }); g.arc(...Q, .26, q1 + q2 + .5, q1 + q2 + 2.2, { c: 'purple', head: true, w: 3 }); g.text(2.55, -.55, '红：关节力（成对）\n紫：电机力矩\n绿：重力', { fs: 13, tag: true });
        },
        info: s => s.o ? `\\(\\mathbf F_1\\) = ${V(s.o[0], 1)} N，\\(\\mathbf F_2\\) = ${V(s.o[1], 1)} N；力矩 ${fmt(s.o[2], 1)} 和 ${fmt(s.o[3], 1)} N·m` : ''
      },
      {
        sec: 'B 多体方程', title: '投影方程：两条定律一起投影',
        why: ['上一步 6 个方程里有 4 个未知的约束力。第 7 章的办法是用雅可比转置投影，把它们赶走。', '这一个公式适用于任意多根刚性连杆，是机器人动力学的总公式。', '日常：把各部门的账统一换算成"对总目标的贡献"再相加｜工业现场：控制器里的动力学库就是按它生成代码的'],
        q: '怎样把每个刚体的方程合成一组只含关节变量的方程？',
        body: R`每个刚体有两种速度，各有各的雅可比：\(\mathbf v_{S_i}=\mathbf J_{T_i}\dot{\mathbf q}\)（平动，Translation），\(\boldsymbol\omega_i=\mathbf J_{R_i}\dot{\mathbf q}\)（转动，Rotation）。<b>投影方程</b>（Projektionsgleichung）：\[\begin{aligned}\sum_i\Big[&\mathbf J_{T_i}^{\top}\big(m_i\mathbf a_{S_i}-\mathbf F_i^e\big)\\&+\mathbf J_{R_i}^{\top}\big(\mathbf I_i\dot{\boldsymbol\omega}_i+\boldsymbol\omega_i\times\mathbf I_i\boldsymbol\omega_i-\mathbf M_i^e\big)\Big]=\mathbf 0\end{aligned}\]整理成标准形式：\[\mathbf M(\mathbf q)\ddot{\mathbf q}+\mathbf h(\mathbf q,\dot{\mathbf q})=\mathbf B\boldsymbol\tau\]\[\mathbf M=\sum_i\big(m_i\mathbf J_{T_i}^{\top}\mathbf J_{T_i}+\mathbf J_{R_i}^{\top}\mathbf I_i\mathbf J_{R_i}\big)\]\(\mathbf B\) 说明电机力矩作用在哪些坐标上；电机直接装在关节上时 \(\mathbf B\) 是单位阵。`,
        bodyS: '每根杆都写一份"我的惯性有多大"的账单，但各用各的货币。雅可比转置就是<b>汇率</b>：把每份账单都换算成"关节 1 要付多少、关节 2 要付多少"。<br>蓝箭头：只转关节 1，这根杆的质心往哪走；绿箭头：只转关节 2。右边是换算结果，最后一行是总账。',
        one: R`\(\mathbf M=\sum(m\mathbf J_T^{\top}\mathbf J_T+\mathbf J_R^{\top}\mathbf I\mathbf J_R)\)，每根杆各贡献一份。`, next: '把双连杆真的代进去，M 和 h 长什么样？',
        hard: R`把 \(\mathbf v_{S_i}=\mathbf J_{T_i}\dot{\mathbf q}\) 再求导：\(\mathbf a_{S_i}=\mathbf J_{T_i}\ddot{\mathbf q}+\dot{\mathbf J}_{T_i}\dot{\mathbf q}\)，\(\dot{\boldsymbol\omega}_i=\mathbf J_{R_i}\ddot{\mathbf q}+\dot{\mathbf J}_{R_i}\dot{\mathbf q}\)。代入投影方程，带 \(\ddot{\mathbf q}\) 的归进 \(\mathbf M\)，其余归进\[\begin{aligned}\mathbf h=\sum_i\Big[&\mathbf J_{T_i}^{\top}\big(m_i\dot{\mathbf J}_{T_i}\dot{\mathbf q}-m_i\mathbf g\big)\\&+\mathbf J_{R_i}^{\top}\big(\mathbf I_i\dot{\mathbf J}_{R_i}\dot{\mathbf q}+\boldsymbol\omega_i\times\mathbf I_i\boldsymbol\omega_i\big)\Big]\end{aligned}\]约束力为何消失：关节两侧的力对应同一个速度，功率一正一负抵消。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'bd', label: '看哪根杆的贡献', opts: [[1, '杆 1'], [2, '杆 2']], val: 2 }, { k: 'q1', label: R`\(q_1\)`, min: -30, max: 90, step: 5, val: 20, fmt: D }, { k: 'q2', label: R`\(q_2\)`, min: -150, max: 150, step: 5, val: 60, fmt: D }],
        draw(g, s, t) {
          const q = [rad(s.q1), rad(s.q2)], p = B.fk(q, [1, 1]), S = [B.fk([q[0]], [.5])[1], add(p[1], scale(sub(p[2], p[1]), .5))], pp = v => [-v[1], v[0]], J = [[pp(S[0]), [0, 0]], [pp(S[1]), pp(sub(S[1], p[1]))]], JR = [[1, 0], [1, 1]], C = range(2, i => range(2, a => range(2, b => dot(J[i][a], J[i][b]) + JR[i][a] * JR[i][b] / 12))), i = s.bd - 1, A = g.panel(0, 0, .5, 1, { x: [-.9, 2.1], y: [-1.6, 2.2], free: false, title: '两根匀质杆，各 1 kg、1 m' }); B.base2(A, 0, 0, { w: .24 }); A.line(...p[0], ...p[1], { c: 'blue', w: 11, a: i ? .3 : .85 }); A.line(...p[1], ...p[2], { c: 'sky', w: 11, a: i ? .95 : .35 }); [p[0], p[1]].forEach(z => A.dot(...z, { r: 7, c: 'orange', ring: 'white' })); A.line(0, 0, ...S[i], { c: 'mut', dash: true, w: 1.2 }); [['blue', '只转关节 1'], ['green', '只转关节 2']].forEach(([c, n], k) => { const v = scale(J[i][k], .7); if (norm(v) > .05) { A.arrow(...S[i], ...add(S[i], v), { c, w: 4 }); A.text(...add(S[i], v), n, { c, bold: 1, fs: 13, dy: v[1] > 0 ? -12 : 14 }); } }); A.dot(...S[i], { r: 6, c: 'ink', ring: 'white' });
          const T = g.panel(.52, 0, 1, 1, { x: [0, 10], y: [0, 10], free: true }), M2 = (a, n = 2) => `\\begin{bmatrix}${a.map(r => r.map(x => fmt(x, n)).join('&')).join('\\\\')}\\end{bmatrix}`; T.tex(5, 9, `\\mathbf J_{T_${s.bd}}=` + M2([[J[i][0][0], J[i][1][0]], [J[i][0][1], J[i][1][1]]]), { fs: 17 }); T.tex(5, 7.3, `\\mathbf J_{R_${s.bd}}=\\begin{bmatrix}1&${i}\\end{bmatrix}`, { fs: 17 }); T.text(5, 6.25, '换算后的贡献', { c: 'mut', fs: 13 }); T.tex(5, 5, `m\\mathbf J_T^{\\top}\\mathbf J_T+\\tfrac{1}{12}\\mathbf J_R^{\\top}\\mathbf J_R`, { fs: 15 }); T.tex(5, 3.6, '=' + M2(C[i]), { fs: 17, c: i ? 'blue' : 'blue' }); T.line(1, 2.7, 9, 2.7, { c: 'line' }); T.tex(5, 1.5, `\\mathbf M=` + M2(add(C[0], C[1])), { fs: 19, c: 'red' });
        },
        info: s => s.bd === 1 ? '关节 2 转动时杆 1 不动，所以第 2 列全是 0：杆 1 只给关节 1 添负担' : '杆 2 同时被两个关节带动，所以它给出非对角的耦合项'
      },
      {
        sec: 'B 多体方程', title: '双连杆的完整运动方程',
        g: { q: '两根 1 m 轻杆，每根末端 1 kg。肘伸直时关节 1 的惯量，是肘完全折叠时的几倍？', o: ['1 倍', '2 倍', '5 倍'], a: 2, why: '伸直：1×1² + 1×2² = 5。折叠：第二个质点回到肩部，只剩 1×1² = 1。姿势一变，关节 1 的负担差 5 倍。' },
        why: ['总公式有了，用最小的机器人真算一遍，每一项都看得见摸得着。', '考试最常见的大题就是它。后面几章也一直用这台"招牌双连杆"。', '日常：抡大锤时，手臂伸直和收着的感觉不同｜工业现场：同一套控制参数，换个姿势表现就不一样，根源就在这里'],
        q: 'M 和 h 具体等于什么？',
        body: R`杆长 \(l_1,l_2\)，质量集中在杆端，\(q_1\) 从水平量，\(q_2\) 是相对转角。记 \(k=m_2l_1l_2\)：\[\mathbf M=\begin{bmatrix}m_1l_1^2+m_2(l_1^2+l_2^2)+2kc_2&m_2l_2^2+kc_2\\m_2l_2^2+kc_2&m_2l_2^2\end{bmatrix}\]\[\mathbf h=\begin{bmatrix}-ks_2(2\dot q_1\dot q_2+\dot q_2^2)\\ks_2\dot q_1^2\end{bmatrix}+\begin{bmatrix}(m_1+m_2)gl_1c_1+m_2gl_2c_{12}\\m_2gl_2c_{12}\end{bmatrix}\]\(c_{12}=\cos(q_1+q_2)\)。非对角元 \(M_{12}\) 就是<b>耦合</b>：一个关节加速，另一个也要出力。招牌双连杆取 \(l_1=l_2=1\) m，\(m_1=m_2=1\) kg，这时 \(M_{11}=3+2c_2\)，\(M_{12}=1+c_2\)，\(M_{22}=1\)。`,
        bodyS: '抡一条双节棍：甩直了转，手上沉甸甸；第二节收回来贴着第一节，轻了一大截。手感随姿势变，这就是 M 里带着 <b>q</b> 的意思。<br>拖动肘角，红线是"关节 1 觉得有多重"，从伸直的 5 一路掉到折叠的 1。',
        one: R`\(\mathbf M\) 随姿势变，非对角元是关节间的耦合。`, next: 'h 里那几个带速度的项，物理上是什么？',
        hard: R`① \(\mathbf r_1=l_1(c_1,s_1)\)，\(\mathbf r_2=\mathbf r_1+l_2(c_{12},s_{12})\)。<br>② \(\mathbf J_1=\begin{bmatrix}-l_1s_1&0\\l_1c_1&0\end{bmatrix}\)，\(\mathbf J_2=\begin{bmatrix}-l_1s_1-l_2s_{12}&-l_2s_{12}\\l_1c_1+l_2c_{12}&l_2c_{12}\end{bmatrix}\)<br>③ \(\mathbf a_2=\mathbf J_2\ddot{\mathbf q}-l_1\dot q_1^2(c_1,s_1)-l_2(\dot q_1+\dot q_2)^2(c_{12},s_{12})\)<br>④ \(\mathbf M=m_1\mathbf J_1^{\top}\mathbf J_1+m_2\mathbf J_2^{\top}\mathbf J_2\)，用 \(c_1c_{12}+s_1s_{12}=c_2\)。速度项用 \(-s_{12}c_1+c_{12}s_1=-s_2\)：第 2 行得 \(m_2l_1l_2s_2\dot q_1^2\)；第 1 行得 \(m_2l_1l_2s_2[\dot q_1^2-(\dot q_1+\dot q_2)^2]\)。`,
        ex: { q: R`招牌双连杆，\(\mathbf q=(0,90^\circ)\)，\(\dot{\mathbf q}=(1,2)\) rad/s，\(\ddot{\mathbf q}=(1,-1)\) rad/s²。求两个关节力矩。`, s: [R`\(c_2=0,s_2=1\)：\(\mathbf M=\begin{bmatrix}3&1\\1&1\end{bmatrix}\)，\(\mathbf M\ddot{\mathbf q}=(2,\,0)\)`, R`速度项：\(-(2\cdot1\cdot2+2^2)=-8\)，\(1^2=1\)`, R`重力项：\(c_1=1,c_{12}=0\)：\((2\times9.81,\ 0)=(19.62,0)\)`, R`\(\boldsymbol\tau=(2-8+19.62,\ 0+1+0)\)`], a: R`\(\boldsymbol\tau=(13.62,\ 1.00)\) N·m` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'q2', label: R`肘角 \(q_2\)`, min: 0, max: 180, step: 5, val: 60, fmt: D }],
        draw(g, s, t) {
          const q = [rad(35), rad(s.q2)], p = B.fk(q, [1, 1]), A = g.panel(0, 0, .46, 1, { x: [-.95, 2.05], y: [-.9, 2.3], free: false }); B.base2(A, 0, 0, { w: .26 }); B.arm2(A, p, { w: 11, tip: false }); [p[1], p[2]].forEach((z, i) => { A.dot(...z, { r: 13, c: 'purple', ring: 'white' }); if (!i || norm(sub(p[2], p[1])) > .2) A.text(...z, '1 kg', { c: 'purple', bold: 1, dx: i ? 0 : 34, dy: i ? -22 : 10, fs: 13 }); }); A.line(0, 0, ...p[2], { c: 'red', dash: true, w: 2 }); const r = norm(p[2]); if (r > .3) A.text(...scale(p[2], .5), fmt(r) + ' m', { c: 'red', bold: 1, dx: -30, fs: 13 }); const m = B.dyn2(q, [0, 0]).M;
          const P = B.plot(g, [.48, 0, 1, 1], { title: '质量矩阵的元素 / kg·m²', x: [0, 180], y: [0, 5.6], xt: [0, 45, 90, 135, 180], xn: ['0°', '45°', '90°', '135°', '180°'], yt: [0, 1, 2, 3, 4, 5], xl: '肘角 q₂', legend: s.locked ? null : [['M₁₁', 'red'], ['M₁₂', 'green'], ['M₂₂', 'blue']], series: s.locked ? [] : [{ f: x => 3 + 2 * Math.cos(rad(x)), c: 'red' }, { f: x => 1 + Math.cos(rad(x)), c: 'green' }, { f: () => 1, c: 'blue' }] }); if (!s.locked) [[m[0][0], 'red'], [m[0][1], 'green'], [m[1][1], 'blue']].forEach(([v, c]) => P.dot(s.q2, v, { r: 7, c, ring: 'white' })); s.m = m;
        },
        info: s => s.m && !s.locked ? `\\(\\mathbf M\\) = [${fmt(s.m[0][0])}, ${fmt(s.m[0][1])}; ${fmt(s.m[1][0])}, ${fmt(s.m[1][1])}]。红虚线：第二个质点离关节 1 的距离` : ''
      },
      {
        sec: 'B 多体方程', title: '速度项：离心力和科氏力',
        g: { q: '水平桌面上（重力不参与），关节 1 匀速转，肘保持 90° 不动。肘部电机要出力吗？', o: ['不用，肘部没有动就不做功', '不用，关节 1 是匀速的', '要出力，否则小臂会被甩直'], a: 2, why: '末端质点在绕肩部转圈，离心作用要把它甩远，也就是把肘甩直。电机必须顶住，大小是 m·l₁·l₂·sin q₂ 乘关节 1 转速的平方。' },
        why: ['上一步的 h 里有几个带速度的项。看懂它们，才能凭直觉检查自己推的公式。', '高速运动时它们会超过重力项，忽略就会跑偏。', '日常：手里拎着包原地转圈｜工业现场：高速分拣、码垛这类快动作，速度项不能随手省掉'],
        q: 'h 里的速度项各代表什么？',
        body: R`<ul><li>带 \(\dot q_1^2,\dot q_2^2\) 的：<b>离心项</b>（Zentrifugalterm）</li><li>带 \(\dot q_1\dot q_2\) 的：<b>科氏项</b>（Coriolisterm）</li></ul>招牌双连杆第 2 行：\(\ddot q_2+\sin q_2\,\dot q_1^2=\tau_2\)（\(\dot q_1\) 恒定、无重力）。\(\tau_2=0\) 时小臂像在"离心重力场"里摆动，伸直（\(q_2=0\)）是稳定位置。也常把 \(\mathbf h\) 拆开写：\[\mathbf M\ddot{\mathbf q}+\mathbf C(\mathbf q,\dot{\mathbf q})\dot{\mathbf q}+\mathbf g(\mathbf q)=\boldsymbol\tau\]速度翻倍，这些项变成 <b>4 倍</b>。`,
        bodyS: '站在转盘上，胳膊弯着平伸。转盘一快，小臂就被往外拽，要用力才能保持弯着。没人碰你的小臂，是<b>大圈的转动</b>在拽它。<br>先看"电机顶住"时需要多大力；再点"松开肘部"，小臂立刻甩直，还会来回晃。',
        one: '关节 1 一转，关节 2 就得出力：速度项也是耦合。', next: '方程很长，怎么快速检查推没推错？',
        scene: '2d', view: { x: [-2.4, 2.4], y: [-1.95, 1.95] },
        knobs: [{ k: 'om', label: R`关节 1 转速`, min: 0, max: 4, step: .2, val: 2, unit: ' rad/s' }, { type: 'chips', k: 'md', label: '肘部', opts: [['hold', '电机顶住 90°'], ['free', '松开']], val: 'hold' }],
        init(s) { s.ph = 0; s.X = [PI / 2, 0]; },
        draw(g, s, t, dt) {
          dt = Math.min(dt, .05); s.ph += s.om * dt * .5; if (s.md === 'hold') s.X = [PI / 2, 0]; else range(4, () => { s.X = rk4(x => [x[1], -Math.sin(x[0]) * s.om * s.om - .5 * x[1]], s.X, dt / 8); }); const q = s.X[0], p = B.fk([s.ph, q], [1, 1]), r = norm(p[2]); g.circle(0, 0, 2, { c: 'gray', dash: true, w: 1 }); g.dot(0, 0, { r: 16, c: 'gray' }); B.arm2(g, p, { w: 11, tip: false }); g.dot(...p[2], { r: 13, c: 'purple', ring: 'white' }); s.tau = Math.sin(q) * s.om * s.om; if (r > .1 && s.om > .3 && !s.locked) { const e = scale(p[2], 1 / r), f = clamp(.07 * r * s.om * s.om, 0, 1); g.arrow(...p[2], ...add(p[2], scale(e, f)), { c: 'red', w: 4.5 }); g.text(...add(p[2], scale(e, f)), '往外甩', { c: 'red', bold: 1, dx: e[0] > 0 ? 28 : -28, fs: 13 }); } g.arc(0, 0, .42, s.ph + .6, s.ph + 2.4, { c: 'orange', head: true, w: 3 }); if (s.md === 'hold' && !s.locked) { g.arc(...p[1], .32, s.ph + q + .4, s.ph + q + 2.1, { c: 'green', head: true, w: 4 }); g.text(...scale(p[1], 1.32), '肘部力矩', { c: 'green', bold: 1, fs: 13 }); } g.text(-1.5, 1.8, '从上往下看，慢放一半', { c: 'mut', fs: 13 });
        },
        info: s => s.locked ? '' : s.md === 'hold' ? `肘部电机要出 \\(\\sin q_2\\,\\dot q_1^2\\) = <b>${fmt(s.tau || 0)}</b> N·m` : `肘角 ${fmt(deg(s.X[0]), 0)}°，正在往 0°（伸直）摆。画面加了少量阻尼`
      },
      {
        sec: 'B 多体方程', title: '用能量检查方程',
        why: ['两行公式推下来，漏一个负号很常见。需要几条不用重推就能查的规则。', '这几条性质也是第 13 章证明控制器稳定的工具。', '日常：记完账总要核对一遍总额｜工业现场：新写的动力学代码，第一项测试就是"无摩擦自由摆动，能量守不守恒"'],
        q: '怎么确认推出来的 M 和 h 没有错？',
        body: R`四条检查：<ul><li><b>对称</b>：\(\mathbf M=\mathbf M^{\top}\)</li><li><b>正定</b>：动能 \(T=\tfrac12\dot{\mathbf q}^{\top}\mathbf M\dot{\mathbf q}\gt0\)，对角元、行列式都为正</li><li><b>重力项</b> = 势能对 \(\mathbf q\) 的导数；手臂竖直时应为 0</li><li><b>功率平衡</b>：\(\dfrac{d}{dt}(T+V)=\dot{\mathbf q}^{\top}\boldsymbol\tau\)；没有电机和摩擦时总能量不变</li></ul>最后一条等价于 \(\dot{\mathbf M}-2\mathbf C\) 反对称（\(\mathbf C\) 取合适的写法时），速度项因此<b>不做功</b>：它们只在关节之间搬运能量。`,
        bodyS: '双节摆乱甩，看着毫无规律。但把"动能"和"高度的能量"加起来，总数始终<b>一条水平线</b>。推错一个符号，这条线马上就会往上飘或往下掉。<br>把摩擦调大：总能量只降不升，最后停在最低处。',
        one: '对称、正定、重力 = 势能的导数、能量守恒：四条速查。', next: '六根连杆时公式长到写不下，计算机怎么算？',
        ex: { q: R`有人推出 \(\mathbf M=\begin{bmatrix}1+c_2&1+c_2\\1+c_2&1\end{bmatrix}\)（各质量、杆长为 1）。不重推，判断对错。`, s: [R`对称：通过`, R`取 \(q_2=0\)：\(\det=2\times1-2\times2=-2\lt0\)`], a: '错。行列式为负，说明存在动能为负的运动，不可能' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'q0', label: '放手时大臂的角度', min: -60, max: 80, step: 10, val: 40, fmt: D }, { k: 'fr', label: '摩擦', min: 0, max: 1, step: .1, val: 0 }],
        draw(g, s, t) {
          const S = B.memo(s, 'S', [s.q0, s.fr], () => B.sim(x => { const w = [x[2], x[3]]; return [...w, ...B.acc2([x[0], x[1]], w, scale(w, -s.fr))]; }, [rad(s.q0), rad(30), 0, 0], 16, .004, 4).map(r => { const w = [r.x[2], r.x[3]], T = .5 * dot(w, mul(B.dyn2(r.x, w).M, w)); return { t: r.t, x: r.x, T, E: B.energy2(r.x, w) + 3 * G }; })), u = t % 16, z = B.at(S, u), p = B.fk([z.x[0], z.x[1]], [1, 1]), A = g.panel(0, 0, .44, 1, { x: [-2.15, 2.15], y: [-2.2, 2.2], free: false }); const tr = S.filter(r => r.t <= u && r.t > u - 1.2).map(r => B.fk([r.x[0], r.x[1]], [1, 1])[2]); if (tr.length > 1) A.path(tr, { c: 'purple', w: 2, a: .5 }); A.dot(0, 0, { r: 12, c: 'gray' }); B.arm2(A, p, { w: 9, tip: false }); [p[1], p[2]].forEach(q => A.dot(...q, { r: 11, c: 'purple', ring: 'white' })); const M = Math.ceil(Math.max(...S.map(r => r.E)) / 10) * 10 + 10; s.e = z;
          B.plot(g, [.46, 0, 1, 1], { title: '能量 / J', x: [0, 16], y: [0, M], xt: [0, 4, 8, 12, 16], yt: range(Math.floor(M / 20) + 1, i => i * 20), xl: 't / s', now: u, legend: [['动能', 'orange'], ['势能', 'green'], ['总和', 'red']], series: [{ pts: S.map(r => [r.t, r.T]), c: 'orange', to: u, w: 1.8 }, { pts: S.map(r => [r.t, r.E - r.T]), c: 'green', to: u, w: 1.8 }, { pts: S.map(r => [r.t, r.E]), c: 'red', to: u, w: 3.5 }] });
        },
        info: s => s.e ? `动能 ${fmt(s.e.T, 1)} + 势能 ${fmt(s.e.E - s.e.T, 1)} = <b>${fmt(s.e.E, 2)}</b> J（势能从最低处算起）` : ''
      },
      {
        sec: 'C 递推', title: '递推牛顿–欧拉：先往外，再往回',
        why: ['六轴臂把 M 和 h 写成公式要好几页。控制器每毫秒要算一次力矩。', '递推做法每根连杆只算一遍，计算量和关节数成正比。', '日常：传话到队尾，再把答案一个个传回来｜工业现场：工业控制器的前馈力矩多用这种算法'],
        q: '已知运动，怎样最快算出每个关节的力矩？',
        body: R`<b>rekursives Newton-Euler-Verfahren</b>，两趟：<ol><li><b>往外</b>（基座 → 末端）：用第 4 章的递推求每根杆的 \(\omega_i,\dot\omega_i,\mathbf a_i\)</li><li><b>往回</b>（末端 → 基座）：由 \(m_i\mathbf a_{S_i}\) 求关节力 \(\mathbf f_i\) 和力矩 \(\mathbf n_i\)，后一根的力传给前一根\[\begin{aligned}\mathbf f_i&=m_i\mathbf a_{S_i}+\mathbf f_{i+1}\\\mathbf n_i&=\dot{\mathbf L}_{S_i}+\mathbf n_{i+1}+\mathbf r_{S_i}\times m_i\mathbf a_{S_i}+\mathbf r_{i+1}\times\mathbf f_{i+1}\end{aligned}\]</li></ol>\(\mathbf r_{S_i}\)、\(\mathbf r_{i+1}\)：从关节 i 到质心、到下一个关节。\(\tau_i\) = \(\mathbf n_i\) 在关节轴上的分量。<b>重力技巧</b>：让基座以 \(-\mathbf g\)（向上 9.81）加速，重力就自动算进去了。`,
        bodyS: '一列人站着传水桶。先从头到尾问一遍："你现在动得多快？"再从队尾往回问："你手里要使多大劲？"每个人把后面人的重量<b>加上自己的</b>，往前传。传到第一个人，他手上的劲就是关节 1 的力矩。<br>表格一格格亮起来，就是计算的先后顺序。',
        one: '往外传运动，往回传力；每根连杆只访问两次。', next: '力矩算出来了，电机给不给得出？第 9 章看驱动。',
        hard: R`例（和第 8 步同一组数据，质点在杆端，\(\mathbf r_1=(1,0)\)，\(\mathbf r_2=(0,1)\)）：<br>往外：\(\mathbf a_0=(0,9.81)\)<br>\(\omega_1=1,\ \dot\omega_1=1\)：\(\mathbf a_1=(0,9.81)+(0,1)-(1,0)=(-1,10.81)\)<br>\(\omega_2=3,\ \dot\omega_2=0\)：\(\mathbf a_2=\mathbf a_1+\mathbf 0-9\,(0,1)=(-1,1.81)\)<br>往回：\(\mathbf f_2=(-1,1.81)\)，\(n_2=0\cdot1.81-1\cdot(-1)=1.00\)<br>\(\mathbf f_1=\mathbf a_1+\mathbf f_2=(-2,12.62)\)，\(n_1=1.00+(1\cdot12.62-0\cdot(-2))=13.62\)<br>与第 8 步完全一致。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'q2', label: R`\(q_2\)`, min: 0, max: 150, step: 10, val: 90, fmt: D }, { type: 'chips', k: 'gr', label: '重力', opts: [[1, '有（基座向上加速）'], [0, '无']], val: 1 }, { type: 'button', label: '从头再算一遍', on(s) { s.re = 1; } }],
        draw(g, s, t) {
          if (s.re || s.t1 == null) { s.t1 = s.re ? t : 0; s.re = 0; } const k = clamp(Math.floor((t - s.t1) / 1.1), 0, 5), z = rne([0, rad(s.q2)], [1, 2], [1, -1], s.gr ? G : 0), A = g.panel(0, 0, .5, 1, { x: [-.75, 1.9], y: [-1.1, 2.25], free: false, title: k < 3 ? '第一趟：往外，传加速度' : '第二趟：往回，传力' }), p = [[0, 0], z.r1, add(z.r1, z.r2)], c = .075, on = (i, a) => k === i ? 1 : a, Ar = (o, v, col, n, a, dx = 0) => { if (norm(v) > .4) { const e = add(o, scale(v, c)); A.arrow(...o, ...e, { c: col, w: 4, a }); A.text(...e, n, { c: col, bold: 1, dy: v[1] > 0 ? -12 : 14, dx, fs: 13 }); } }; B.base2(A, 0, 0, { w: .22 }); B.arm2(A, p, { w: 10, tip: false }); [p[1], p[2]].forEach(q => A.dot(...q, { r: 11, c: 'purple', ring: 'white' })); if (k < 3) { if (s.gr) Ar([0, 0], [0, G], 'gray', '基座 −g', on(0, .5), -30); if (k >= 1) Ar(p[1], z.a1, 'orange', 'a₁', on(1, .5), 14); if (k >= 2) Ar(p[2], z.a2, 'orange', 'a₂', 1, 14); } else { Ar(p[1], z.f2, 'red', 'f₂', on(3, .5), 16); if (k >= 4) Ar([0, 0], z.f1, 'red', 'f₁', on(4, .7), -16); if (k >= 3) A.arc(...p[1], .28, rad(s.q2) + .4, rad(s.q2) + 2.2, { c: 'green', head: true, w: 3.5 }); if (k >= 4) A.arc(0, 0, .28, .4, 2.2, { c: 'green', head: true, w: 3.5 }); }
          const v = (a, i, n = 2) => k >= i ? (Array.isArray(a) ? V(a, n) : fmt(a, n)) : '', T = g.panel(.52, 0, 1, 1, { x: [0, 10], y: [0, 10], free: true }), rows = [['', '杆 1', '杆 2'], ['角速度', v(z.W[0], 1, 0), v(z.W[1], 2, 0)], ['角加速度', v(z.A[0], 1, 0), v(z.A[1], 2, 0)], ['加速度 a', v(z.a1, 1, g.narrow ? 1 : 2), v(z.a2, 2, g.narrow ? 1 : 2)], ['关节力 f', v(z.f1, 4, g.narrow ? 1 : 2), v(z.f2, 3, g.narrow ? 1 : 2)], ['力矩 τ', v(z.n1, 4), v(z.n2, 3)]]; T.table(.2, 9, rows, { cw: 3.2, rh: 1.15, head: true, fs: 13, hl: (i, j) => i >= 1 && i <= 3 && j === k ? 'yellow' : i >= 4 && ((k === 3 && j === 2) || (k === 4 && j === 1)) ? 'yellow' : null }); T.text(5, 1.3, k < 3 ? '① 从左往右算' : '② 从右往左算', { c: k < 3 ? 'orange' : 'red', bold: 1, fs: 15 }); s.o = z;
        },
        info: s => s.o ? `转速 (1, 2)，角加速度 (1, −1)：力矩 = (<b>${fmt(s.o.n1)}</b>, <b>${fmt(s.o.n2)}</b>) N·m` : ''
      }
    ],
    quiz: [
      { q: '自由漂浮的扳手，某处受到一个力 F。它的质心加速度取决于？', o: ['F 的大小、方向和作用点', 'F 的大小和方向', 'F 对质心的力矩大小', '物体的惯性张量'], a: 1, e: '动量定理只看合力。作用点和惯性张量影响的是转动。' },
      { q: R`什么情况下 \(\mathbf L_S\) 一定和 \(\boldsymbol\omega\) 平行？`, o: ['转速恒定', '质心正好在转轴上', '没有外力矩', '绕惯性主轴转动'], a: 3, e: R`绕主轴时 \(\mathbf I\boldsymbol\omega\) 只是乘一个数。质心在轴上只保证静平衡，斜装的哑铃就是反例。` },
      { q: R`已知绕 A 轴的惯量 \(I_A\)，A 离质心 0.2 m；B 轴与 A 平行，离质心 0.5 m。求 \(I_B\) 应当？`, o: [R`\(I_A+m(0.5^2-0.2^2)\)`, R`\(I_A+m(0.5-0.2)^2\)`, R`\(I_A+m(0.5^2+0.2^2)\)`, '信息不足'], a: 0, e: R`先退回质心轴 \(I_S=I_A-0.04m\)，再移到 B：加 \(0.25m\)。平行轴定理必须以质心轴为中转。` },
      { q: R`运动方程里的 \(\mathbf M(\mathbf q)\) 不可能出现的情况是？`, o: ['随姿势变化', '非对角元为负', '某个对角元为负', '对角元随肘角减小'], a: 2, e: '对角元为负意味着只转那个关节时动能为负，违反正定。非对角元可以为负，招牌双连杆换一种坐标就会出现。' },
      { q: '双连杆所有关节速度都加倍（姿势不变），哪一部分力矩变成 4 倍？', o: ['只有重力那一项', '离心项和科氏项', '惯性项和重力项', '方程里所有的项'], a: 1, e: '离心项是速度平方，科氏项是两个速度的乘积，都变 4 倍。重力项只看姿势，惯性项看加速度。' },
      { q: '递推牛顿–欧拉里"让基座向上加速 9.81"的作用是？', o: ['消掉关节处的约束力', '抵消离心力带来的误差', '提高递推的数值精度', '顺带计入各杆的重力'], a: 3, e: R`\(m(\mathbf a-\mathbf g)\) 里两项总是成对出现，把 \(-\mathbf g\) 加到基座，会随递推传给每根连杆，不用再单独加重力。` }
    ],
    drills: [
      { q: '连杆由匀质杆（3 kg，1.2 m）和末端负载（2 kg，当质点）组成，绕杆的一端转。求转动惯量；水平静止时放手，初始角加速度多大？', en: R`A link consists of a uniform rod (3 kg, 1.2 m) and a payload at its end (2 kg, treated as a point mass) and rotates about one end of the rod. Compute its moment of inertia. If it is released from rest in the horizontal position, what is the initial angular acceleration?`, de: R`Ein Glied besteht aus einem homogenen Stab (3 kg, 1,2 m) und einer Last am Ende (2 kg, als Punktmasse) und dreht um ein Stabende. Berechnen Sie das Massenträgheitsmoment. Wie groß ist die anfängliche Winkelbeschleunigung, wenn das Glied aus der waagerechten Ruhelage losgelassen wird?`, s: [R`杆绕端点：\(\tfrac13\times3\times1.2^2=1.44\)`, R`负载：\(2\times1.2^2=2.88\)，合计 \(I=4.32\) kg·m²`, R`重力矩：\(3\times9.81\times0.6+2\times9.81\times1.2=17.66+23.54=41.2\) N·m`, R`\(\ddot q=41.2/4.32=9.54\) rad/s²`], a: '4.32 kg·m²；9.54 rad/s²（向下）' },
      { q: R`平面双连杆，质量在杆端：\(l_1=0.5,\ l_2=0.4\) m，\(m_1=2,\ m_2=1\) kg。\(\mathbf q=(30^\circ,60^\circ)\)，\(\dot{\mathbf q}=(1,0)\)，\(\ddot{\mathbf q}=(2,0)\)。求 \(\boldsymbol\tau\)。`, en: R`Planar two-link arm with point masses at the link ends: \(l_1=0.5,\ l_2=0.4\) m, \(m_1=2,\ m_2=1\) kg. \(\mathbf q=(30^\circ,60^\circ)\), \(\dot{\mathbf q}=(1,0)\), \(\ddot{\mathbf q}=(2,0)\). Compute \(\boldsymbol\tau\).`, de: R`Ebener Zweigelenkarm mit Punktmassen an den Gliedenden: \(l_1=0.5,\ l_2=0.4\) m, \(m_1=2,\ m_2=1\) kg. \(\mathbf q=(30^\circ,60^\circ)\), \(\dot{\mathbf q}=(1,0)\), \(\ddot{\mathbf q}=(2,0)\). Berechnen Sie \(\boldsymbol\tau\).`, s: [R`\(k=m_2l_1l_2=0.2\)，\(c_2=0.5\)，\(s_2=0.866\)`, R`\(M_{11}=2\times0.25+(0.25+0.16)+2\times0.2\times0.5=1.11\)；\(M_{12}=0.16+0.1=0.26\)`, R`速度项：\((0,\ 0.2\times0.866\times1)=(0,\,0.173)\)`, R`重力项：\(c_{12}=\cos90^\circ=0\)：\((3\times9.81\times0.5\times0.866,\ 0)=(12.74,0)\)`, R`\(\boldsymbol\tau=(2.22+12.74,\ 0.52+0.173)\)`], a: R`\(\boldsymbol\tau=(14.96,\ 0.69)\) N·m` },
      { q: R`竖直平面内的伸缩臂：绕基座转角 \(\varphi\)（从水平量），质量 \(m=2\) kg 离转轴 \(d\)，转动部分对转轴另有惯量 0.2 kg·m²（其质心在轴上）。推导运动方程；再取 \(d=0.6,\dot d=0.5,\ddot d=1,\varphi=30^\circ,\dot\varphi=2,\ddot\varphi=1.5\) 求关节力矩和推力。`, en: R`A telescopic arm in a vertical plane has rotation angle \(\varphi\) about its base (measured from the horizontal) and a mass \(m=2\) kg at distance \(d\) from the axis; the rotating part has an additional moment of inertia of 0.2 kg·m² about the axis (its centre of mass lies on the axis). Derive the equations of motion; then, for \(d=0.6,\dot d=0.5,\ddot d=1,\varphi=30^\circ,\dot\varphi=2,\ddot\varphi=1.5\), compute the joint torque and the thrust force.`, de: R`Ein Teleskoparm in der vertikalen Ebene hat den Drehwinkel \(\varphi\) um die Basis (von der Horizontalen gemessen) und eine Masse \(m=2\) kg im Abstand \(d\) von der Drehachse; der drehende Teil besitzt zusätzlich ein Trägheitsmoment von 0,2 kg·m² bezüglich der Achse (sein Schwerpunkt liegt auf der Achse). Leiten Sie die Bewegungsgleichungen her und berechnen Sie für \(d=0.6,\dot d=0.5,\ddot d=1,\varphi=30^\circ,\dot\varphi=2,\ddot\varphi=1.5\) das Gelenkmoment und die Schubkraft.`, s: [R`\(\mathbf v=\dot d\,\mathbf e_r+d\dot\varphi\,\mathbf e_\varphi\)；\(\mathbf a=(\ddot d-d\dot\varphi^2)\mathbf e_r+(d\ddot\varphi+2\dot d\dot\varphi)\mathbf e_\varphi\)`, R`投到 \(\varphi\)：\((0.2+md^2)\ddot\varphi+2md\dot d\dot\varphi+mgd\cos\varphi=\tau\)`, R`投到 \(d\)：\(m\ddot d-md\dot\varphi^2+mg\sin\varphi=F\)`, R`\(\tau=0.92\times1.5+2.4+10.19\)；\(F=2-4.8+9.81\)`], a: R`\(\tau=13.97\) N·m，\(F=7.01\) N；\(\mathbf M=\mathrm{diag}(0.2+md^2,\ m)\)` },
      { q: R`（概念）双连杆的第 2 个电机不装在肘部，而是装在基座上，经皮带直接决定小臂的<b>绝对</b>角度 \(q_1+q_2\)。\(\mathbf B\) 还是单位阵吗？这样设计图什么？`, en: R`(Conceptual) The second motor of a two-link arm is not mounted at the elbow but on the base, and it sets the <b>absolute</b> angle \(q_1+q_2\) of the forearm directly via a belt. Is \(\mathbf B\) still the identity matrix? What is the benefit of this design?`, de: R`(Verständnisfrage) Der zweite Motor eines Zweigelenkarms sitzt nicht im Ellbogen, sondern auf der Basis und gibt über einen Riemen direkt den <b>absoluten</b> Winkel \(q_1+q_2\) des Unterarms vor. Ist \(\mathbf B\) noch die Einheitsmatrix? Welchen Vorteil bietet diese Bauweise?`, s: [R`看功率：\(P=\tau_1\dot q_1+\tau_2(\dot q_1+\dot q_2)\)`, R`写成 \(\dot{\mathbf q}^{\top}\mathbf B\boldsymbol\tau\)，读出系数`, '电机质量留在基座，大臂不用扛着它转'], a: R`\(\mathbf B=\begin{bmatrix}1&1\\0&1\end{bmatrix}\)；好处是运动部分更轻，\(\mathbf M\) 更小` }
    ],
    summary: [
      { t: '移动', d: '质心只看合力', f: R`m\mathbf a_S=\sum\mathbf F` },
      { t: '转动', d: '体坐标里写，多一项陀螺力矩', f: R`\mathbf I\dot{\boldsymbol\omega}+\boldsymbol\omega\times\mathbf I\boldsymbol\omega=\mathbf M` },
      { t: '平行轴', d: '从质心轴出发', f: R`I_A=I_S+ma^2` },
      { t: '投影', d: '每根杆一份，约束力消失', f: R`\mathbf M=\sum(m\mathbf J_T^{\top}\mathbf J_T+\mathbf J_R^{\top}\mathbf I\mathbf J_R)` },
      { t: '运动方程', d: '惯性 + 速度项和重力 = 电机', f: R`\mathbf M(\mathbf q)\ddot{\mathbf q}+\mathbf h=\mathbf B\boldsymbol\tau` },
      { t: '递推', d: '往外传加速度，往回传力', f: R`\mathbf f_i=m_i\mathbf a_{S_i}+\mathbf f_{i+1}` }
    ],
    read: [
      { b: 'mr', s: '第 8 章 8.2–8.3 节', t: '读单刚体动力学和递推牛顿–欧拉。' },
      { b: 'craig', s: '第 6 章 Dynamics', t: '读惯性张量、牛顿–欧拉递推和封闭形式方程。' }
    ]
  });
})();
