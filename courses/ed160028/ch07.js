/* ED160028 第 7 章：d’Alembert 与 Jourdain 原理 */
(function () {
  const { fmt, seg, rad, deg, range, add, sub, scale, dot, norm, unit, clamp, solve, rk4, rot2, mul } = LA, PI = Math.PI, B = window.LIB_ed160028, G = 9.81;
  const D = v => v + '°', V = (a, n = 2) => '(' + a.map(x => fmt(x, n)).join(', ') + ')';
  /* 单摆：q 从竖直向下量起，逆时针为正 */
  const bob = (q, l = 1) => [l * Math.sin(q), -l * Math.cos(q)], pend = (q0, w0, T, l = 1, tau = 0, m = 1) => B.sim(x => [x[1], -G / l * Math.sin(x[0]) + tau / (m * l * l)], [q0, w0], T, .01, 1);
  const hang = (g, x, y, w = .5) => { g.line(x - w, y, x + w, y, { c: 'gray', w: 3 }); range(7, i => g.line(x - w + (i + .4) * w * .29, y, x - w + (i + .4) * w * .29 + .08, y + .09, { c: 'gray', w: 1.3 })); };
  /* 弯曲的钢丝 */
  const wire = x => .55 * Math.sin(1.5 * x) + .12 * x, dwire = x => .825 * Math.cos(1.5 * x) + .12;

  RCI.chapter(7, {
    title: 'd’Alembert 与 Jourdain 原理', en: 'Principles of d’Alembert and Jourdain',
    intro: { need: R`牛顿定律 \(\mathbf F=m\mathbf a\)，点乘，第 5 章的"雅可比每一列"。`, goals: ['区分主动力和约束力，说清理想约束力的方向', '分清真实位移、虚位移、虚速度', '用 d’Alembert 原理推出单摆方程', '用 Jourdain 原理和"四步配方"写出两自由度系统的运动方程', '说出非完整约束是什么，为什么这时用 Jourdain 更方便'] },
    steps: [
      {
        sec: 'A 约束', title: '单摆里有一个不知道的力',
        q: '杆拉着小球，这个拉力到底有多大？',
        why: ['到这里为止只问"怎么动"，没问过力。这一章开始用牛顿定律。', '连在一起的物体之间有一堆未知的拉扯，机器人每个关节里都有。', '日常：荡秋千时绳子对你的拉力一直在变｜工业现场：关节轴承受多大的力，直接决定它能用多久'],
        body: R`作用在小球上的力分两类：<ul><li><b>主动力</b> \(\mathbf F^e\)（eingeprägte Kraft）：由物理定律直接算出，例如重力 \(m\mathbf g\)、弹簧力、电机力矩、摩擦</li><li><b>约束力</b> \(\mathbf F^z\)（Zwangskraft）：杆为了让小球<b>保持在圆弧上</b>而给的力，大小事先不知道</li></ul>\[m\mathbf a=\mathbf F^e+\mathbf F^z\]一个方程里有两种未知数：加速度和约束力。这一章要找一个办法，<b>不求约束力</b>也能得到运动方程。`,
        bodyS: '小狗被牵着散步。它想往哪跑是"主动力"；绳子什么时候绷、绷多紧，全看小狗往哪冲，事先说不准，这是"约束力"。绳子只有一个任务：<b>不让狗跑出绳长以外</b>。<br>点"剪断"：绳子的力消失，小球立刻沿抛物线飞走。',
        one: '重力这类力事先知道；约束力只为维持约束，大小事先不知道。', next: '约束本身怎么用数学写出来？',
        scene: '2d', view: { x: [-1.9, 1.9], y: [-1.9, .6] },
        knobs: [{ k: 'q0', label: '起始角度', min: 10, max: 120, step: 5, val: 70, fmt: D, on(v, s) { s.X = null; } }, { type: 'button', label: '剪断 ✂', on(s) { if (s.X && !s.fr) s.fr = 1; } }, { type: 'button', label: '重新挂上', on(s) { s.X = null; } }],
        draw(g, s, t, dt) {
          if (!s.X || s.kq !== s.q0) { s.X = [rad(s.q0), 0]; s.kq = s.q0; s.fr = 0; s.P = null; } dt = Math.min(dt, .05); hang(g, 0, 0); const k = .055; let p, v; if (s.fr) { if (!s.P) { const q = s.X[0], w = s.X[1]; s.P = [bob(q), [w * Math.cos(q), w * Math.sin(q)]]; s.tr = []; } s.P = [add(add(s.P[0], s.P[1], dt), [0, -.5 * G * dt * dt]), add(s.P[1], [0, -G * dt])]; p = s.P[0]; s.tr.push(p); if (s.tr.length > 1) g.path(s.tr.filter(z => z[1] > -1.9), { c: 'orange', dash: true, w: 2 }); s.S = 0; if (p[1] < -2.6) s.X = null; } else { range(4, () => { s.X = rk4(x => [x[1], -G * Math.sin(x[0])], s.X, dt / 4); }); p = bob(s.X[0]); s.S = G * Math.cos(s.X[0]) + s.X[1] ** 2; }
          g.circle(0, 0, 1, { c: 'gray', dash: true, w: 1.2 }); if (!s.fr) g.line(0, 0, ...p, { c: 'blue', w: 6 }); g.dot(0, 0, { r: 6, c: 'orange', ring: 'white' }); if (p[1] > -1.85) { g.arrow(...p, p[0], p[1] - G * k, { c: 'green', w: 4 }); g.text(p[0], p[1] - G * k, 'mg（主动力）', { c: 'green', bold: 1, dy: 14, fs: 13 }); if (!s.fr) { const u = scale(unit(p), -s.S * k); g.arrow(...p, ...add(p, u), { c: 'red', w: 4 }); g.text(...add(p, u), '约束力', { c: 'red', bold: 1, dx: 30, dy: 0, fs: 13 }); } g.dot(...p, { r: 14, c: 'purple', ring: 'white' }); }
        },
        info: s => `重力恒为 9.81 N，约束力此刻 <b>${fmt(s.S || 0, 1)}</b> N（m = 1 kg，l = 1 m）${s.fr ? '：绳断了，约束力没了' : ''}`
      },
      {
        sec: 'A 约束', title: '约束把自由度吃掉',
        why: ['上一步：杆让小球只能待在圆上。把这句话写成方程，就能数出还剩几个自由度。', '选对变量后，约束自动满足，再也不用操心。', '日常：火车说"开了多少公里"就知道在哪，不用报经纬度｜工业现场：机器人直接用关节角当变量，就是这个道理'],
        q: '怎么用最少的数描述被约束的物体？',
        body: R`只涉及位置（和时间）的约束叫<b>完整约束</b>（holonome Bindung）：\[\Phi(\mathbf r,t)=0,\qquad\text{例：}x^2+y^2-l^2=0\]\(N\) 个质点在平面里有 \(2N\) 个坐标，每个独立约束减 1，剩下 \(f\) 个自由度。用 \(f\) 个独立的数 \(\mathbf q\) 就够了，叫<b>广义坐标</b>（Minimalkoordinaten）：\[\mathbf r_i=\mathbf r_i(\mathbf q,t)\]单摆：\(\mathbf r=(l\sin q,\ -l\cos q)\)，无论 \(q\) 取多少，约束都自动成立。串联机器人的广义坐标就是关节变量。`,
        bodyS: '珠子串在弯弯的钢丝上。报"东 3 步、北 2 步"很啰嗦，而且乱报会报到钢丝外面去。只要说"从头数第几厘米"，<b>一个数</b>就够，还永远不会报错。<br>拖动珠子：左上角两个数一起变，但它们被钢丝绑着，真正自由的只有一个。',
        one: '选独立的广义坐标 q，约束自动满足。', next: '钢丝推珠子的力，朝哪个方向？',
        ex: { q: '平面双摆：两个质点，两根定长轻杆。自由度是多少？写出第二个质点的位置（角度都从竖直向下量，且各自对竖直线量）。', s: [R`坐标 \(2\times2=4\)，约束 2 个（两根杆长），\(f=2\)`, R`\(\mathbf r_1=(l_1\sin q_1,\ -l_1\cos q_1)\)`, R`\(\mathbf r_2=\mathbf r_1+(l_2\sin q_2,\ -l_2\cos q_2)\)`], a: R`\(f=2\)，\(\mathbf q=(q_1,q_2)\)` },
        scene: '2d', view: { x: [-2.6, 2.6], y: [-1.9, 1.9] }, drag: '沿钢丝拖动珠子',
        init(s) { s.p = [-1.2, wire(-1.2)]; },
        draw(g, s, t) { s.p[1] = wire(s.p[0]); const [x, y] = s.p; g.grid(1); g.axes({ at: [-2.4, -1.7], xl: 'x', yl: 'y' }); g.plot(wire, -2.4, 2.4, { c: 'blue', w: 6 }); g.line(x, -1.7, x, y, { c: 'red', dash: true }); g.line(-2.4, y, x, y, { c: 'green', dash: true }); range(9, i => { const u = -2.4 + i * .6; g.dot(u, wire(u), { r: 3, c: 'ink' }); g.text(u, wire(u), '' + i, { fs: 12, dy: 14, c: 'mut' }); }); g.handle('b', s.p, { c: 'purple', r: 12, label: '珠子', min: [-2.35, -5], max: [2.35, 5] }); g.text(.2, 1.7, `x = ${fmt(x)}　y = ${fmt(y)}　⟵ 两个数被钢丝绑在一起`, { fs: 14, tag: true }); g.text(.2, 1.4, `q = ${fmt((x + 2.4) / .6)}　⟵ 一个数就够`, { fs: 15, bold: 1, tag: true, c: 'purple' }); }
      },
      {
        sec: 'A 约束', title: '理想约束力：它朝哪个方向',
        g: { q: '光滑钢丝上的珠子。钢丝给它的力朝哪个方向？', o: ['沿着钢丝', '竖直向上', '垂直于钢丝'], a: 2, why: '光滑就是没有沿钢丝方向的阻碍，所以约束力只能垂直于钢丝。它往哪边、多大，取决于重力和运动。' },
        why: ['约束力大小不知道，但<b>方向</b>知道，这是整章的突破口。', '方向一知道，就能找个角度"看不见"它。', '日常：坐在滑梯上，滑梯面给你的那股力｜工业现场：轴承托住旋转轴时受的那股力'],
        q: '约束力虽然大小未知，方向能确定吗？',
        body: R`珠子唯一能动的方向是钢丝的切线 \(\dfrac{\partial\mathbf r}{\partial q}\)（只变 \(q\)，位置往哪挪）。<b>理想约束</b>（ideale Bindung）的约束力与它垂直：\[\mathbf F^z\cdot\frac{\partial\mathbf r}{\partial q}=0\]写成矩阵就是 \(\mathbf J^{\top}\mathbf F^z=\mathbf 0\)，\(\mathbf J=\partial\mathbf r/\partial\mathbf q\) 正是第 5 章的雅可比。有摩擦时，把摩擦力单独拿出来当成<b>主动力</b>（它有自己的计算公式），剩下的法向力仍是理想约束力。`,
        bodyS: '推一辆停在铁轨上的小车：你<b>横着</b>推，铁轨顶住你，车不动；你<b>顺着</b>轨道推，铁轨一点忙不帮、也一点不拦。<br>画面里红箭头是钢丝的力，永远和绿色的"能动方向"成直角。拖着珠子走一圈，直角从来不会变。',
        one: '理想约束力永远垂直于允许的运动方向。', next: '"允许的方向"要是自己也在动，还能这么说吗？',
        scene: '2d', view: { x: [-2.6, 2.6], y: [-1.9, 1.9] }, drag: '沿钢丝拖动珠子',
        knobs: [{ k: 'v', label: '珠子速度', min: 0, max: 3, step: .1, val: 1.5, unit: ' m/s' }],
        init(s) { s.p = [.35, wire(.35)]; },
        draw(g, s, t) {
          s.p[1] = wire(s.p[0]); const x = s.p[0], d = dwire(x), dd = -1.2375 * Math.sin(1.5 * x), u = unit([1, d]), n = [-u[1], u[0]], kap = dd / (1 + d * d) ** 1.5, N = G * n[1] + s.v * s.v * kap, k = .085; g.grid(1); g.plot(wire, -2.4, 2.4, { c: 'blue', w: 6 }); s.N = N; if (!s.locked) { g.line(...sub(s.p, scale(u, .9)), ...add(s.p, scale(u, .9)), { c: 'green', dash: true, w: 2 }); g.arrow(...s.p, ...add(s.p, scale(u, .7)), { c: 'green', w: 4 }); g.text(...add(s.p, scale(u, .75)), '能动的方向', { c: 'green', bold: 1, fs: 13, dx: 20, dy: u[1] > 0 ? 16 : -12 }); const f = scale(n, N * k); g.arrow(...s.p, ...add(s.p, f), { c: 'red', w: 4.5 }); g.text(...add(s.p, f), '约束力', { c: 'red', bold: 1, dy: N > 0 ? -14 : 14 }); const a = scale(u, .16), b = scale(n, .16 * Math.sign(N || 1)); g.path([add(s.p, a), add(add(s.p, a), b), add(s.p, b)], { c: 'ink', w: 1.5 }); }
          g.arrow(...s.p, x, s.p[1] - G * k, { c: 'gray', w: 3 }); g.text(x, s.p[1] - G * k, 'mg', { c: 'gray', bold: 1, dy: 13 }); g.handle('b', s.p, { c: 'purple', r: 11, min: [-2, -5], max: [2, 5] });
        },
        info: s => `约束力大小 ${fmt(Math.abs(s.N || 0), 1)} N，${(s.N || 0) >= 0 ? '从下方托住' : '从上方压住（跑太快，要飞出去了）'}。换位置、换速度，大小会变，<b>直角不变</b>`
      },
      {
        sec: 'B d’Alembert', title: '虚位移：先把时间冻住',
        g: { q: '一根杆在水平面里匀速转动，光滑珠子串在上面往外滑。杆推珠子的力，在珠子<b>真实</b>的运动中做不做功？', o: ['不做功，力和杆始终是垂直的', '做功，珠子还被杆带着横移', '只有杆上有摩擦时才做功'], a: 1, why: '力垂直于杆，但真实位移不只沿着杆，还有被杆带着转的横向部分，而且正好和推力同向。所以"垂直就不做功"在杆自己会动时失效了。' },
        why: ['上一步的钢丝是固定的。机器人的约束常常自己也在动。', '约束会动时，"位移"这个词需要说得更仔细。', '日常：看电影时按暂停，再想"此刻他能往哪挪"｜工业现场：装在移动平台上的机械臂，平台按计划运动，就是会动的约束'],
        q: '约束自己会动时，约束力还做不做功？',
        body: R`<b>虚位移</b> \(\delta\mathbf r\)（virtuelle Verschiebung）：把<b>时间冻住</b>，约束允许的任意无穷小假想位移：\[\delta\mathbf r=\frac{\partial\mathbf r}{\partial q}\,\delta q\]真实位移还多一项时间带来的：\[d\mathbf r=\frac{\partial\mathbf r}{\partial q}\,dq+\frac{\partial\mathbf r}{\partial t}\,dt\]时间冻住后，杆停在此刻的位置，珠子只能沿杆挪，于是约束力永远满足 \(\mathbf F^z\cdot\delta\mathbf r=0\)。`,
        bodyS: '旋转木马上有一条滑道。真实的一秒里，你既沿滑道滑，又被木马<b>带着转</b>。现在按下<b>暂停键</b>：木马定住，你只能沿滑道挪一点点，这一挪就是"虚位移"。<br>橙色是真实走的一小步，绿色是暂停后能挪的一小步。只有绿色和红色推力垂直。',
        one: '虚位移 = 冻住时间后约束允许的小位移；约束力对它不做功。', next: '有了它，怎样把约束力从牛顿方程里赶出去？',
        mis: 'δr 是一个很小的真实位移——它是假想的，方向可以任意选（只要约束允许），和物体此刻真正往哪走无关。',
        scene: '2d', view: { x: [-.7, 2.7], y: [-.7, 2.1] },
        knobs: [{ k: 'dl', label: R`真实时间 \(dt\)`, min: 0, max: .5, step: .02, val: .36, fmt: v => fmt(v) + ' s' }],
        draw(g, s, t) {
          const om = 1, a = rad(30), r = 1.35, vr = .8, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], P = scale(u, r), k = s.locked ? 1 : seg(t, .3, 1.5), h = s.dl * k, a2 = a + om * h, r2 = r + vr * h, u2 = [Math.cos(a2), Math.sin(a2)], Q = scale(u2, r2), W = add(P, scale(u, vr * .45)); g.line(0, 0, ...scale(u, 2.4), { c: 'blue', w: 9, a: .8 }); g.line(0, 0, ...scale(u2, 2.4), { c: 'blue', w: 9, a: .2 }); g.arc(0, 0, .5, a, a2, { c: 'purple', head: true, w: 2.5, label: 'ω dt' }); g.dot(0, 0, { r: 7, c: 'orange', ring: 'white' });
          const N = 2 * om * vr * .38; g.arrow(...P, ...add(P, scale(n, N)), { c: 'red', w: 4.5 }); g.text(...add(P, scale(n, N)), '杆的推力', { c: 'red', bold: 1, dy: -12, dx: -10 }); if (!s.locked) { g.arrow(...P, ...W, { c: 'green', w: 5 }); g.text(...W, '虚位移 δr（时间冻住）', { c: 'green', bold: 1, dy: 22, dx: 24, fs: 13 }); if (h > .02) { g.arrow(...P, ...Q, { c: 'orange', w: 4.5 }); g.text(...Q, '真实位移 dr', { c: 'orange', bold: 1, dy: -14, dx: 26, fs: 13 }); } } g.dot(...P, { r: 11, c: 'purple', ring: 'white' }); s.w = [dot(scale(n, 2 * om * vr), sub(Q, P)), 0];
        },
        info: s => `推力 1.6 N（每千克）。真实位移做功 <b>${fmt((s.w || [0])[0], 3)}</b> J，虚位移做功 <b>0</b>`
      },
      {
        sec: 'B d’Alembert', title: '把 −ma 也当成力，再投影',
        why: ['已经知道约束力对虚位移不做功。剩下的事就是把牛顿方程往那个方向"拍扁"。', '投影以后未知的约束力消失，只剩运动方程。', '日常：站在加速的电梯里感到变重，像多了一个力｜工业现场：这一招直接推广到有几十个零件的机器人'],
        q: '怎样得到不含约束力的运动方程？',
        body: R`把 \(m\mathbf a=\mathbf F^e+\mathbf F^z\) 改写成 \(m\mathbf a-\mathbf F^e=\mathbf F^z\)，两边点乘虚位移，右边为 0。对所有质点求和：\[\sum_i\big(m_i\mathbf a_i-\mathbf F_i^e\big)\cdot\delta\mathbf r_i=0\]这就是 <b>d’Alembert 原理</b>（在 Lagrange 的写法里）。\(-m\mathbf a\) 常叫<b>惯性力</b>（Trägheitskraft）：把它也算作力，主动力、约束力、惯性力三者<b>首尾相接正好闭合</b>，动力学就像静力学一样写平衡。`,
        bodyS: '拔河时有人站在侧面使劲，绳子不会因此前后移动。想知道绳子往哪走，只看<b>沿绳子方向</b>的力就够了，侧面那位当他不存在。<br>右图三支箭头总是围成闭合三角形。把它们投到绿色方向上：红色约束力变成<b>零长度</b>，灰色和紫色正好一样长、方向相反。',
        one: '牛顿方程点乘虚位移，约束力消失，只剩运动方程。', next: '用它把单摆的方程完整推一遍。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'q0', label: '起始角度', min: 20, max: 85, step: 5, val: 65, fmt: D }],
        draw(g, s, t) {
          const S = B.memo(s, 'S', s.q0, () => pend(rad(s.q0), 0, 20)), z = B.at(S, (t * .6) % 20).x, q = z[0], w = z[1], p = bob(q), e = [Math.cos(q), Math.sin(q)], er = unit(p), at = -G * Math.sin(q), a = add(scale(e, at), scale(er, -w * w)), Fe = [0, -G], In = scale(a, -1), Fz = scale(er, -(G * Math.cos(q) + w * w)), A = g.panel(0, 0, .5, 1, { x: [-1.4, 1.4], y: [-1.75, .5], free: false, title: '慢放 0.6 倍' }), k = .045; hang(A, 0, 0, .4); A.circle(0, 0, 1, { c: 'gray', dash: true, w: 1 }); A.line(0, 0, ...p, { c: 'blue', w: 5 }); A.dot(0, 0, { r: 6, c: 'orange', ring: 'white' }); A.line(...sub(p, scale(e, .5)), ...add(p, scale(e, .5)), { c: 'green', dash: true, w: 2 }); A.arrow(...p, ...add(p, scale(Fe, k)), { c: 'gray', w: 4 }); A.arrow(...p, ...add(p, scale(Fz, k)), { c: 'red', w: 4 }); A.arrow(...p, ...add(p, scale(In, k)), { c: 'purple', w: 4 }); A.dot(...p, { r: 11, c: 'ink', ring: 'white' });
          const C = g.panel(.52, 0, 1, .58, { x: [-13, 13], y: [-15, 5], free: false, title: '三个力首尾相接' }); let o = [-3, 2]; [[Fe, 'gray', '主动力 mg'], [Fz, 'red', '约束力'], [In, 'purple', '惯性力 −ma']].forEach(([f, c]) => { const n = add(o, scale(f, .62)); C.arrow(...o, ...n, { c, w: 4 }); o = n; }); [['灰：重力', 'gray', -11], ['红：约束力', 'red', -12.6], ['紫：惯性力 −ma', 'purple', -14.2]].forEach(([n, c, y], i) => C.text(12.5, g.narrow ? -12 : y, n, { c, bold: 1, align: 'right', fs: g.narrow ? 11 : 13, dy: g.narrow ? (i - 1) * 15 : 0 }));
          const E = g.panel(.52, .6, 1, 1, { x: [-11, 11], y: [0, 3.4], title: '投到"能动的方向"上' }); E.line(0, .1, 0, 3.2, { c: 'green', dash: true }); [[Fe, 'gray'], [Fz, 'red'], [In, 'purple']].forEach(([f, c], i) => { const v = dot(f, e), y = 2.7 - i; if (Math.abs(v) > .15) E.arrow(0, y, v, y, { c, w: 6 }); else E.dot(0, y, { r: 5, c }); E.text(v >= 0 ? -.6 : .6, y, fmt(v, 1) + ' N', { align: v >= 0 ? 'right' : 'left', c, bold: 1, fs: 13 }); }); s.c = [dot(Fe, e), dot(In, e)];
        },
        info: s => s.c ? `投影后：${fmt(s.c[0])} + 0 + ${fmt(s.c[1])} = <b>${fmt(s.c[0] + s.c[1])}</b>` : ''
      },
      {
        sec: 'B d’Alembert', title: '完整推一遍单摆',
        why: ['原理有了，走一遍完整流程，以后复杂系统就是重复这几步。', '考试常见："用 d’Alembert 原理建立运动方程"。', '日常：钟摆的快慢只和绳长有关，和重量无关｜工业现场：机械臂的每个关节去掉别的连杆后，就是一个带电机的单摆'],
        q: '从原理到单摆运动方程，每一步怎么写？',
        body: R`<ol><li>位置：\(\mathbf r=(l\sin q,\ -l\cos q)\)</li><li>虚位移：\(\delta\mathbf r=(l\cos q,\ l\sin q)\,\delta q\)</li><li>加速度：\(\mathbf a=l\ddot q\,(\cos q,\sin q)+l\dot q^2(-\sin q,\cos q)\)</li><li>主动力：\(\mathbf F^e=(0,-mg)\)</li><li>代入：\((m\mathbf a-\mathbf F^e)\cdot\delta\mathbf r=(ml^2\ddot q+mgl\sin q)\,\delta q=0\)</li></ol>\(\delta q\) 任意，所以括号里必须为 0：\[ml^2\ddot q+mgl\sin q=0\]若铰链处有电机力矩 \(\tau\)，它的虚功是 \(\tau\,\delta q\)，右边变成 \(\tau\)。`,
        bodyS: '流程就像做菜：说清球在哪 → 能往哪挪 → 现在多快地加速 → 有哪些已知的力 → 往能挪的方向一投。<br>右图橙线是"惯性那一项"，绿线是"重力那一项"，两条曲线每时每刻都<b>一正一负相互抵消</b>，加起来是零，这正是方程说的事。',
        one: R`\(ml^2\ddot q+mgl\sin q=\tau\)，约束力自始至终没有出现。`, next: '还有一位 Jourdain，他把"虚位移"换成了什么？',
        hard: R`点乘展开：\(m\mathbf a\cdot\delta\mathbf r=m\big[l\ddot q(\cos^2q+\sin^2q)l+l\dot q^2(-\sin q\cos q+\cos q\sin q)l\big]\delta q=ml^2\ddot q\,\delta q\)。向心项自动抵消，因为它沿着杆，和虚位移垂直。<br>\(-\mathbf F^e\cdot\delta\mathbf r=mg\,l\sin q\,\delta q\)。`,
        ex: { q: R`\(m=1\) kg，\(l=1\) m，\(q=30^\circ\)，电机给 \(\tau=3\) N·m。求此刻的 \(\ddot q\)。`, s: [R`重力项：\(mgl\sin30^\circ=9.81\times0.5=4.905\)`, R`\(1\cdot\ddot q=3-4.905\)`], a: R`\(\ddot q=-1.905\) rad/s²：力矩不够，摆仍往下落` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'l', label: '杆长 l', min: .4, max: 1.4, step: .1, val: 1, unit: ' m' }, { k: 'm', label: '质量 m', min: .5, max: 3, step: .5, val: 1, unit: ' kg' }, { k: 'q0', label: '起始角度', min: 10, max: 150, step: 5, val: 60, fmt: D }],
        draw(g, s, t) {
          const S = B.memo(s, 'S', [s.l, s.q0], () => pend(rad(s.q0), 0, 30, s.l)), u = t % 30, z = B.at(S, u).x, A = g.panel(0, 0, .42, 1, { x: [-1.55, 1.55], y: [-2, .7], free: false }), p = bob(z[0], s.l); hang(A, 0, 0, .4); A.line(0, 0, 0, -s.l - .2, { c: 'gray', dash: true }); A.arc(0, 0, .35, -PI / 2, -PI / 2 + z[0], { c: 'gold', wedge: true, label: 'q' }); A.line(0, 0, ...p, { c: 'blue', w: 6 }); A.dot(0, 0, { r: 6, c: 'orange', ring: 'white' }); A.dot(...p, { r: 9 + 3 * Math.sqrt(s.m), c: 'purple', ring: 'white' }); const T = 5, t0 = Math.max(0, u - T), k = s.m * s.l, M = Math.max(5, Math.ceil(k * G / 5) * 5); B.plot(g, [.44, 0, 1, 1], { title: '方程的两项 / N·m', x: [t0, t0 + T], y: [-M, M], yt: [-M, -M / 2, 0, M / 2, M], xl: 't / s', now: u, legend: [['惯性项', 'orange'], ['重力项', 'green'], ['和', 'ink']], series: [{ pts: S.filter(r => r.t >= t0 && r.t <= u).map(r => [r.t, -k * G * Math.sin(r.x[0])]), c: 'orange' }, { pts: S.filter(r => r.t >= t0 && r.t <= u).map(r => [r.t, k * G * Math.sin(r.x[0])]), c: 'green' }, { pts: [[t0, 0], [u, 0]], c: 'ink' }] });
        },
        info: s => `小角度周期 \\(2\\pi\\sqrt{l/g}\\) = <b>${fmt(2 * PI * Math.sqrt(s.l / G))}</b> s，和质量无关。画面按真实方程积分`
      },
      {
        sec: 'C Jourdain', title: '虚速度：位置也冻住',
        why: ['多体系统里，我们手上现成的是每个物体的<b>速度</b>和雅可比（第 4、5 章），不是位移。', 'Jourdain 直接用速度说话，少绕一道弯，机器人动力学常用它。', '日常：同一个路口，此刻你可以选不同的车速和方向，但人还在原地｜工业现场：多体仿真软件内部多半用速度层面的投影'],
        q: '不谈位移，只谈速度，能不能做同样的事？',
        body: R`<b>虚速度</b> \(\delta\mathbf v\)（virtuelle Geschwindigkeit）：<b>时间和位置都冻住</b>（\(\delta t=0,\ \delta\mathbf r=\mathbf 0\)），约束允许的速度之间的差：\[\delta\mathbf v=\frac{\partial\mathbf v}{\partial\dot{\mathbf q}}\,\delta\dot{\mathbf q}=\mathbf J\,\delta\dot{\mathbf q}\]\(\partial\mathbf v/\partial\dot{\mathbf q}\) 就是雅可比，和 \(\partial\mathbf r/\partial\mathbf q\) <b>相等</b>。例：转动杆上的珠子 \(\mathbf v=\dot r\,\mathbf e_r+r\omega\,\mathbf e_\varphi\)，\(\omega\) 由外部规定，能改的只有 \(\dot r\)，所以 \(\delta\mathbf v=\mathbf e_r\,\delta\dot r\)，正好沿杆。右图：所有允许的速度排成一条线，任意两个之差都平行于杆。`,
        bodyS: '拍照定格：珠子在哪、杆转到哪，都不许动。只允许你假设"此刻它的速度换成别的会怎样"。<br>可以换的速度不是随便的：被杆带着横着走的那部分谁也改不了，能改的只是<b>沿杆滑得快一点或慢一点</b>。拖动旋钮，箭头的尖只在一条直线上滑。',
        one: '虚速度 = 时间、位置都不变时，允许的速度变化；方向由 J 给出。', next: '把虚速度乘进牛顿方程，就得到 Jourdain 原理。',
        hard: R`为什么 \(\dfrac{\partial\mathbf v}{\partial\dot{\mathbf q}}=\dfrac{\partial\mathbf r}{\partial\mathbf q}\)？由链式法则 \[\mathbf v=\frac{\partial\mathbf r}{\partial\mathbf q}\dot{\mathbf q}+\frac{\partial\mathbf r}{\partial t}\]两个系数都只含 \(\mathbf q\) 和 \(t\)，不含 \(\dot{\mathbf q}\)。对 \(\dot{\mathbf q}\) 求偏导，只剩第一项的系数。所以对完整约束，两条原理给出同一个方程。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'vr', label: R`假设的滑动速度 \(\dot r\)`, min: -1.2, max: 1.2, step: .05, val: .9, unit: ' m/s' }],
        draw(g, s, t) {
          const a = rad(35), r = 1.2, om = .8, u = [Math.cos(a), Math.sin(a)], n = [-u[1], u[0]], P = scale(u, r), v0 = add(scale(u, .25), scale(n, r * om)), v = add(scale(u, s.vr), scale(n, r * om)), A = g.panel(0, 0, .5, 1, { x: [-.4, 2.3], y: [-.6, 2.4], free: false, title: '珠子定在这里' }), C = g.panel(.52, 0, 1, 1, { x: [-1.7, 1.5], y: [-.9, 2.1], free: false, title: '速度平面（箭头从原点画起）' }); A.line(0, 0, ...scale(u, 2.3), { c: 'blue', w: 9, a: .8 }); A.arc(0, 0, .55, a, a + .5, { c: 'purple', head: true, w: 3, label: 'ω 给定' }); A.dot(0, 0, { r: 7, c: 'orange', ring: 'white' }); A.arrow(...P, ...add(P, scale(v0, .6)), { c: 'gray', w: 4 }); A.arrow(...P, ...add(P, scale(v, .6)), { c: 'red', w: 4 }); A.dot(...P, { r: 11, c: 'purple', ring: 'white' });
          C.arrow(-1.6, 0, 1.4, 0, { c: 'mut', w: 1.2 }); C.arrow(0, -.8, 0, 2, { c: 'mut', w: 1.2 }); const b = scale(n, r * om); C.line(...add(b, scale(u, -1.3)), ...add(b, scale(u, 1.3)), { c: 'green', w: 3, dash: true }); C.text(...add(b, scale(u, .75)), '允许的速度都在这条线上', { c: 'green', bold: 1, fs: 13, dy: -34 }); C.arrow(0, 0, ...b, { c: 'teal', w: 2.5, a: .7 }); C.text(...scale(b, .5), 'rω', { c: 'teal', bold: 1, dx: -16 }); C.arrow(0, 0, ...v0, { c: 'gray', w: 4 }); C.arrow(0, 0, ...v, { c: 'red', w: 4 }); if (Math.abs(s.vr - .25) > .08) { C.arrow(...v0, ...v, { c: 'gold', w: 5 }); C.text(...LA.lerp(v0, v, .5), 'δv', { c: 'gold', bold: 1, dx: 12, dy: 16 }); }
        },
        info: s => `灰：真实速度（滑动 0.25 m/s）；红：假设速度。差 \\(\\delta\\mathbf v\\) = ${fmt(s.vr - .25)} m/s，<b>沿着杆</b>`
      },
      {
        sec: 'C Jourdain', title: 'Jourdain 原理和四步配方',
        why: ['这是第 8 章推机器人运动方程的模板，值得背下来。', '每个物体各自列一遍，再用雅可比的转置投影，最后加起来。', '日常：每个部门先算自己的账，再按同一个口径汇总｜工业现场：桥式起重机吊货防摇摆，控制器里用的就是这个例子的方程'],
        q: '两个自由度的系统，怎样按固定步骤写出运动方程？',
        body: R`<b>Jourdain 原理</b>（功率形式）：\(\sum_i\delta\mathbf v_i^{\top}(m_i\mathbf a_i-\mathbf F_i^e)=0\)。代入 \(\delta\mathbf v_i=\mathbf J_i\delta\dot{\mathbf q}\)，\(\delta\dot{\mathbf q}\) 任意：\[\sum_i\mathbf J_i^{\top}(m_i\mathbf a_i-\mathbf F_i^e)=\mathbf 0\]<ol><li>选 \(\mathbf q\)，写 \(\mathbf r_i\)</li><li>求 \(\mathbf v_i\)，读出 \(\mathbf J_i\)</li><li>求 \(\mathbf a_i\)，列主动力 \(\mathbf F_i^e\)</li><li>乘 \(\mathbf J_i^{\top}\)，相加，整理成 \(\mathbf M\ddot{\mathbf q}+\mathbf h=\mathbf f\)</li></ol>例：小车 + 吊摆，\(\mathbf q=(x,\varphi)\)。`,
        bodyS: '吊车的小车一动，下面的货就晃；货一晃，又把小车往回拽。两个物体互相影响，听着很乱。<br>配方的好处是：<b>每个物体各算各的</b>，最后统一翻译成"小车方向"和"摆角方向"两本账，内部拉扯自动销掉。给小车一个推力，看两者怎样互相拽。',
        one: R`每个物体写 \(m\mathbf a-\mathbf F^e\)，乘 \(\mathbf J^{\top}\)，相加等于零。`, next: '如果约束自己随时间动，配方还管用吗？',
        hard: R`① \(\mathbf r_1=(x,0)\)，\(\mathbf r_2=(x+l\sin\varphi,\ -l\cos\varphi)\)<br>② \(\mathbf J_1=\begin{bmatrix}1&0\\0&0\end{bmatrix}\)，\(\mathbf J_2=\begin{bmatrix}1&l\cos\varphi\\0&l\sin\varphi\end{bmatrix}\)<br>③ \(\mathbf a_2=\mathbf J_2\ddot{\mathbf q}+l\dot\varphi^2(-\sin\varphi,\cos\varphi)\)；\(\mathbf F_1^e=(F,-m_1g)\)，\(\mathbf F_2^e=(0,-m_2g)\)<br>④ 投影相加：\[\begin{bmatrix}m_1+m_2&m_2l\cos\varphi\\m_2l\cos\varphi&m_2l^2\end{bmatrix}\begin{bmatrix}\ddot x\\\ddot\varphi\end{bmatrix}+\begin{bmatrix}-m_2l\sin\varphi\,\dot\varphi^2\\m_2gl\sin\varphi\end{bmatrix}=\begin{bmatrix}F\\0\end{bmatrix}\]`,
        ex: { q: R`小车 2 kg，货 1 kg，绳长 1 m。货竖直悬挂、静止时，给小车推力 \(F=3\) N。求此刻的 \(\ddot x\) 和 \(\ddot\varphi\)。`, s: [R`\(\varphi=0,\ \dot\varphi=0\)：\(\begin{bmatrix}3&1\\1&1\end{bmatrix}\begin{bmatrix}\ddot x\\\ddot\varphi\end{bmatrix}=\begin{bmatrix}3\\0\end{bmatrix}\)`, R`第 2 行：\(\ddot\varphi=-\ddot x\)；第 1 行：\(2\ddot x=3\)`], a: R`\(\ddot x=1.5\) m/s²，\(\ddot\varphi=-1.5\) rad/s²：起步瞬间货不动，小车只觉得在推自己的 2 kg` },
        scene: '2d', view: { x: [-2.8, 2.8], y: [-1.9, 1.1] },
        knobs: [{ k: 'm2', label: '货的质量', min: .2, max: 5, step: .2, val: 2, unit: ' kg' }, { type: 'button', label: '向右推一下', on(s) { s.imp = .5; } }, { type: 'button', label: '向左推一下', on(s) { s.imp = -.5; } }],
        init(s) { s.X = [0, 0, 0, 0]; s.imp = .5; },
        draw(g, s, t, dt) {
          const l = 1.25, m1 = 2; dt = Math.min(dt, .05); let F = 0; if (Math.abs(s.imp) > 0) { F = 14 * Math.sign(s.imp); s.imp = Math.abs(s.imp) <= dt ? 0 : s.imp - Math.sign(s.imp) * dt; } const f = x => { const c = Math.cos(x[1]), n = Math.sin(x[1]), a = solve([[m1 + s.m2, s.m2 * l * c], [s.m2 * l * c, s.m2 * l * l]], [F + s.m2 * l * n * x[3] ** 2 - 1.2 * x[2] - 2.5 * x[0], -s.m2 * G * l * n]); return [x[2], x[3], ...a]; }; range(4, () => { s.X = rk4(f, s.X, dt / 4); }); const [x, q] = s.X, P = [x + l * Math.sin(q), .4 - l * Math.cos(q)]; s.F = F;
          g.line(-2.7, .62, 2.7, .62, { c: 'gray', w: 7, a: .7 }); g.rect(x - .42, .4, .84, .4, { fill: 'gold', fa: .8, c: 'gold' }); g.text(x, .6, '小车', { c: 'white', bold: 1, bg: false, fs: 13 }); g.line(x, .4, ...P, { c: 'ink', w: 3 }); g.rect(P[0] - .2 - .03 * s.m2, P[1] - .34 - .03 * s.m2, .4 + .06 * s.m2, .34 + .06 * s.m2, { fill: 'purple', fa: .85, c: 'purple' }); g.line(x, .4, x, -1.2, { c: 'gray', dash: true }); g.arc(x, .4, .5, -PI / 2, -PI / 2 + q, { c: 'orange', wedge: true, label: 'φ' }); if (F) g.arrow(x + .42 * Math.sign(F), .6, x + 1.1 * Math.sign(F), .6, { c: 'red', w: 5, label: 'F' }); g.arrow(x, .98, x + 1, .98, { c: 'blue', w: 3 }); g.text(x + 1, .98, 'x 方向', { c: 'blue', bold: 1, dx: 28, fs: 13 }); const e = [Math.cos(q), Math.sin(q)]; g.arrow(...P, ...add(P, scale(e, .7)), { c: 'green', w: 3 }); g.text(...add(P, scale(e, .74)), 'φ 方向', { c: 'green', bold: 1, dx: g.narrow ? 0 : 24, dy: g.narrow ? -15 : 0, fs: 13 });
        },
        info: s => s.X ? `\\(x\\) = ${fmt(s.X[0])} m，\\(\\varphi\\) = ${fmt(deg(s.X[1]), 0)}°。为了不跑出画面，小车另加了一根弱弹簧和阻尼` : ''
      },
      {
        sec: 'C Jourdain', title: '约束随时间动：转动杆上的弹簧珠',
        g: { q: '水平转动的光滑杆上，珠子被弹簧拉着。慢慢提高转速，会发生什么？', o: ['珠子始终停在弹簧原长处', '珠子稍微外移，转速再高也有平衡点', '超过某个转速后，弹簧再也拉不住'], a: 2, why: '向外甩的 mω²r 和弹簧拉力都随 r 成正比增长。一旦 mω² 大过弹簧刚度 k，越远越拉不住。' },
        why: ['含有时间的约束叫<b>变约束</b>，杆的角度 \\(\\omega t\\) 由外部规定。', '这时约束力在真实运动中做功，但方程照样推得出来，且不含约束力。', '日常：洗衣机脱水把水甩出去｜工业现场：离心调速器、高速转台上的夹具都要算这笔账'],
        q: '杆按规定转，珠子的运动方程是什么？',
        body: R`\(\mathbf v=\dot r\,\mathbf e_r+r\omega\,\mathbf e_\varphi\)，\(\mathbf J=\mathbf e_r\)。由第 4 章，径向加速度是 \(\ddot r-r\omega^2\)。主动力只有弹簧 \(-k(r-r_0)\)：\[m(\ddot r-r\omega^2)+k(r-r_0)=0\]\(\omega\) 恒定时平衡位置 \[r^*=\frac{k\,r_0}{k-m\omega^2},\qquad\omega\lt\omega_{kr}=\sqrt{k/m}\]杆的推力（约束力）\(N=2m\omega\dot r\) 正是科氏项，它没有出现在方程里。含时间的约束叫 rheonom，不含的叫 skleronom。`,
        bodyS: '牵着一条橡皮筋绑住的小球原地转圈。转得慢，橡皮筋稍微拉长一点就稳住了；越转越快，球越飞越远；快到一定程度，橡皮筋<b>再长也拉不住</b>。<br>把转速往上拖，看平衡点（绿圈）越跑越远，过了临界值就没有了。',
        one: '约束随时间变也照样推：给定的运动留在 a 里，J 只对自由的速度求。', next: '有些约束只限制速度，写不成位置的式子，怎么办？',
        ex: { q: R`\(m=0.5\) kg，\(k=20\) N/m，\(r_0=0.2\) m，\(\omega=4\) rad/s。求平衡位置和临界转速。`, s: [R`\(m\omega^2=0.5\times16=8\)`, R`\(r^*=\dfrac{20\times0.2}{20-8}=0.333\) m`, R`\(\omega_{kr}=\sqrt{20/0.5}=6.32\) rad/s`], a: '0.333 m；临界转速 6.32 rad/s（约 60 r/min）' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'om', label: R`转速 \(\omega\)`, min: 0, max: 7, step: .1, val: 4, unit: ' rad/s' }],
        init(s) { s.X = [.2, 0]; s.ph = 0; s.H = []; },
        draw(g, s, t, dt) {
          const m = .5, k = 20, r0 = .2, om = s.locked ? 0 : s.om; dt = Math.min(dt, .05); range(4, () => { s.X = rk4(x => [x[1], x[0] * om * om - k / m * (x[0] - r0) - 1.6 * x[1]], s.X, dt / 4); }); if (s.X[0] > .9) s.X = [.9, 0]; if (s.X[0] < .02) s.X = [.02, 0]; s.ph += om * dt * .25; s.H.push([t, s.X[0]]); if (s.H.length > 400) s.H.shift(); if (s.H.length > 1 && s.H[s.H.length - 1][0] < s.H[s.H.length - 2][0]) s.H = [[t, s.X[0]]];
          const u = [Math.cos(s.ph), Math.sin(s.ph)], n = [-u[1], u[0]], A = g.panel(0, 0, .55, 1, { x: [-1.1, 1.1], y: [-1.1, 1.1], free: false, title: '从上往下看（转动慢放 4 倍）' }), rs = k - m * om * om > 0 ? k * r0 / (k - m * om * om) : Infinity, P = scale(u, s.X[0]); A.circle(0, 0, .97, { c: 'gray', w: 1.2, dash: true }); if (rs < .95 && !s.locked) A.circle(0, 0, rs, { c: 'green', w: 2, dash: true }); A.line(...scale(u, -.2), ...scale(u, .97), { c: 'blue', w: 7, a: .5 }); const N = 12; A.path(range(2 * N + 1, i => { const q = i / (2 * N) * s.X[0], h = (i % 2 ? 1 : -1) * (i > 0 && i < 2 * N ? .035 : 0); return add(scale(u, q), scale(n, h)); }), { c: 'orange', w: 2.5 }); A.dot(0, 0, { r: 6 }); const fN = 2 * m * om * s.X[1] * .05; if (Math.abs(fN) > .03) A.arrow(...P, ...add(P, scale(n, clamp(fN, -.5, .5))), { c: 'red', w: 3.5 }); A.dot(...P, { r: 10, c: 'purple', ring: 'white' });
          const t0 = Math.max(0, t - 6); B.plot(g, [.57, 0, 1, 1], { title: '珠子位置 r / m', x: [t0, t0 + 6], y: [0, 1], yt: [0, .2, .4, .6, .8, 1], xl: 't / s', series: [{ pts: s.H.filter(p => p[0] >= t0), c: 'purple' }, ...(rs < 1 && !s.locked ? [{ pts: [[t0, rs], [t0 + 6, rs]], c: 'green', dash: true }] : [])] }); s.rs = rs;
        },
        info: s => s.rs < 1e6 ? `平衡位置 \\(r^*\\) = <b>${fmt(s.rs, 3)}</b> m（绿）${s.rs > .95 ? '，已在杆外' : ''}。临界 6.32 rad/s。加了少量阻尼` : '\\(m\\omega^2>k\\)：<b>没有平衡点</b>，珠子被甩到挡块上'
      },
      {
        sec: 'C Jourdain', title: '非完整约束：轮子不能横着走',
        why: ['前面的约束都能写成"位置满足某方程"。轮子的约束只管<b>速度</b>：此刻不许侧滑。', '移动机器人、无人车全是这种情况。', '日常：侧方停车时车不能直接横着挪进车位｜工业现场：轮式移动机器人的路径规划必须考虑它'],
        g: { q: '小车：前进 1 m，原地左转 60°，后退 1 m，再右转 60° 回正。总里程抵消、朝向复原。车回到原位了吗？', o: ['会，回到原来位置', '不会，位置变了'], a: 1, why: '前进和后退时朝向不同，两段位移没有抵消。所以位置不能由"里程 + 朝向"唯一确定，这个约束积分不成位置方程。' },
        q: '只限制速度、不限制位置的约束，怎么处理？',
        body: R`轮子（刀刃、冰鞋）在 \((x,y)\)，朝向 \(\theta\)。侧向速度为零：\[\dot x\sin\theta-\dot y\cos\theta=0\]它<b>不能</b>积分成 \(\Phi(x,y,\theta)=0\)，叫<b>非完整约束</b>（nichtholonome Bindung）。位置仍有 3 个自由的数，但此刻能选的速度只有 2 个（前进 \(v\)、转向 \(\omega\)）。<br>虚位移在这里不好直接用；Jourdain 只需要"允许的速度"：\(\delta\mathbf v\) 只能沿车头方向，侧向力自动不出现。`,
        bodyS: '汽车不能横着开，这是<b>此刻</b>的限制；可没有哪个车位是它<b>到不了</b>的，多倒几把总能停进去。<br>火车不同：铁轨规定了它一辈子只能待在那条线上。看小车走完四个动作：里程归零、车头回正，车却停到了旁边。',
        one: '限制速度却不限制能到的位置，就是非完整约束。', next: '最后一问：万一我就是想知道约束力，还能找回来吗？',
        scene: '2d', view: { x: [-.8, 2.3], y: [-1.5, 1.1] },
        knobs: [{ k: 'th', label: '转向角', min: 10, max: 90, step: 5, val: 60, fmt: D }],
        draw(g, s, t) {
          const u = s.locked ? 0 : t % 8, th = rad(s.th), k = [seg(u, .3, 1.7), seg(u, 1.9, 2.9), seg(u, 3.1, 4.5), seg(u, 4.7, 5.7)], L = 1.4, a = th * (k[1] - k[3]), A = [L * k[0], 0], P = add(A, scale([Math.cos(th), Math.sin(th)], -L * k[2])); g.grid(.5); if (!s.locked) { g.line(0, 0, L * k[0], 0, { c: 'blue', w: 3 }); if (k[2] > 0) g.line(L, 0, ...P, { c: 'orange', w: 3 }); } const car = (p, a, al) => { const R0 = rot2(a), T = q => add(p, mul(R0, q)); g.poly([[-.28, -.17], [.28, -.17], [.28, .17], [-.28, .17]].map(T), { fill: 'purple', fa: .7 * al, c: 'purple', a: al }); [[-.17, .2], [-.17, -.2], [.17, .2], [.17, -.2]].forEach(q => g.line(...T(add(q, [-.09, 0])), ...T(add(q, [.09, 0])), { c: 'ink', w: 6, a: al })); g.arrow(...T([.28, 0]), ...T([.52, 0]), { c: 'red', w: 3, a: al }); }; if (!s.locked) car([0, 0], 0, .25); car(P, a, 1); g.text(0, 0, '出发位置', { dy: 44, fs: 13, c: 'mut' }); if (k[3] >= .99) { g.arrow(0, 0, ...P, { c: 'green', w: 4 }); g.text(...scale(P, .5), '净位移', { c: 'green', bold: 1, dx: -32 }); }
          g.text(.75, .95, s.locked ? '猜猜它最后停在哪' : ['① 前进 1.4 m', '② 左转', '③ 后退 1.4 m', '④ 右转回正', '里程 0，朝向 0，位置变了'][u < 1.8 ? 0 : u < 3 ? 1 : u < 4.6 ? 2 : u < 5.8 ? 3 : 4], { bold: 1, tag: true, fs: 16 }); s.nd = [L * (1 - Math.cos(th)), -L * Math.sin(th)];
        },
        info: s => s.nd && !s.locked ? `净位移 = ${V(s.nd)} m。每一刻都没有侧滑，合起来却横着挪了 ${fmt(Math.abs(s.nd[1]))} m` : ''
      },
      {
        sec: 'D 找回约束力', title: '约束力想要就能找回来',
        g: { q: '把单摆拉到水平位置，静止放手。经过最低点时，杆的拉力是重力的几倍？', o: ['1 倍', '2 倍', '3 倍'], a: 2, why: '能量守恒给出最低点 \\(\\dot q^2l=2g\\)。拉力 = 重力 + 向心力 = mg + 2mg = 3mg。' },
        why: ['投影法把约束力消掉了，但设计轴承、选螺栓时恰恰需要它。', '先用投影法算出运动，再把运动代回去，就能一项项求出来。', '日常：秋千荡到最低处，绳子绷得最紧｜工业现场：校核关节轴承的峰值载荷'],
        q: '运动方程里没有约束力，要用时怎么求？',
        body: R`两步走：<ol><li>解运动方程得 \(\ddot q\)（以及 \(q,\dot q\)）</li><li>牛顿方程投到<b>约束方向</b>（与 \(\mathbf J\) 垂直）上，解出约束力</li></ol>单摆沿杆方向（指向悬挂点为正）：\[S-mg\cos q=ml\dot q^2\ \Rightarrow\ S=mg\cos q+ml\dot q^2\]<table><tr><th>方法</th><th>优点</th><th>代价</th></tr><tr><td>自由体 + 牛顿</td><td>约束力全都有</td><td>方程多</td></tr><tr><td>d’Alembert / Jourdain 投影</td><td>方程最少，几何直观</td><td>约束力要另算</td></tr><tr><td>拉格朗日（能量求导）</td><td>不用画受力图</td><td>求导繁琐，摩擦要另加</td></tr></table>三条路得到同一个方程。`,
        bodyS: '算运动时把绳子当透明的；算完以后回头问：要走出这样的弧线，绳子<b>必须</b>使多大劲？答案就唯一了。<br>右图是绳子的拉力随位置的变化：最低点冲到最高。起始角度越大，最低点越吃力。',
        one: R`先解出运动，再投到约束方向：\(S=mg\cos q+ml\dot q^2\)。`, next: '质点讲完了。连杆是有大小、会转的刚体，转动那一半怎么办？第 8 章。',
        ex: { q: R`\(m=1\) kg，\(l=1\) m，从 60° 静止放手。求最低点的拉力。`, s: [R`能量：\(\tfrac12ml^2\dot q^2=mgl(1-\cos60^\circ)\Rightarrow l\dot q^2=2g\times0.5=g\)`, R`\(S=mg+ml\dot q^2=9.81+9.81\)`], a: R`19.6 N，是重力的 2 倍` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'q0', label: '放手角度', min: 10, max: 90, step: 5, val: 90, fmt: D }],
        draw(g, s, t) {
          const S = B.memo(s, 'S', s.q0, () => pend(rad(s.q0), 0, 20)), z = B.at(S, s.locked ? 0 : (t * .7) % 20).x, T = x => Math.cos(x[0]) + x[1] ** 2 / G, A = g.panel(0, 0, .48, 1, { x: [-1.35, 1.35], y: [-1.6, .6], free: false }), p = bob(z[0]); hang(A, 0, 0, .4); A.circle(0, 0, 1, { c: 'gray', dash: true, w: 1 }); A.line(0, 0, ...p, { c: 'blue', w: 3 + 3 * T(z) }); A.dot(0, 0, { r: 6, c: 'orange', ring: 'white' }); A.arrow(...p, ...scale(p, 1 - .22 * T(z)), { c: 'red', w: 4 }); A.arrow(...p, p[0], p[1] - .22, { c: 'green', w: 4 }); A.dot(...p, { r: 12, c: 'purple', ring: 'white' });
          const h = S.slice(0, 400); B.plot(g, [.5, 0, 1, 1], { title: '拉力 ÷ 重力（横轴：摆角）', x: [-95, 95], y: [0, 3.3], xt: [-90, -45, 0, 45, 90], xn: ['−90°', '−45°', '0', '45°', '90°'], yt: [0, 1, 2, 3], series: s.locked ? [] : [{ pts: h.map(r => [deg(r.x[0]), T(r.x)]), c: 'red' }] }).dot(deg(z[0]), s.locked ? 0 : T(z), { r: 7, c: 'purple', ring: 'white' }); s.S = 3 - 2 * Math.cos(rad(s.q0)); s.n = T(z);
        },
        info: s => `现在 ${fmt(s.n || 0)} 倍重力；最低点 \\(3-2\\cos q_0\\) = <b>${fmt(s.S || 0)}</b> 倍`
      }
    ],
    quiz: [
      { q: '下列哪一个是主动力（eingeprägte Kraft）？', o: ['铰链对连杆的支撑力', '光滑导轨对滑块的压力', '关节里的摩擦力矩', '刚性杆对小球的拉力'], a: 2, e: '主动力由物理定律给出大小。摩擦有自己的计算公式，所以当主动力处理；另外三个只为维持约束，是约束力。' },
      { q: '虚位移 δr 和真实位移 dr 的关键区别是？', o: ['δr 比 dr 小一个数量级', '求 δr 时把时间冻住', 'δr 必须沿着物体当前的速度方向', 'δr 只在静力学问题里有意义'], a: 1, e: '约束不随时间变时，两者可以重合；约束会动时，真实位移多出 ∂r/∂t·dt 一项。' },
      { q: 'Jourdain 原理里，δv 要求什么不变？', o: ['只有时间', '只有位置', '速度和加速度', '时间和位置'], a: 3, e: '时间、位置都固定，只比较不同的允许速度。所以它写的是功率，不是功。' },
      { q: '理想约束力在虚位移上的功为零，说明在真实运动中……', o: ['约束力在真实运动中同样不做功', '约束力数值很小，可以忽略不计', '约束在动时，约束力可以做功', '系统的机械能也就跟着守恒'], a: 2, e: '转动杆推着珠子走就是例子：推力和真实位移的横向部分同向，做正功。只对虚位移才保证为零。' },
      { q: R`投影方程 \(\sum\mathbf J_i^{\top}(m_i\mathbf a_i-\mathbf F_i^e)=\mathbf 0\) 有几个标量方程？`, o: ['等于广义坐标的个数', '等于质点数的 3 倍', '等于约束个数', '固定只有 1 个'], a: 0, e: R`\(\mathbf J_i^{\top}\) 的行数等于 \(\mathbf q\) 的维数，正好和未知的 \(\ddot{\mathbf q}\) 一样多。` },
      { q: '哪一个是非完整约束？', o: ['小球绑在定长的杆上', '滑块只能沿直槽移动', '轮子在平地上滚动且不许侧滑', '珠子串在按给定规律转动的杆上'], a: 2, e: '它只限制此刻的速度，积分不成位置方程。最后一个虽然随时间变，但仍是位置方程，属于变约束的完整约束。' }
    ],
    drills: [
      { q: R`光滑斜面倾角 30°，质量 2 kg 的滑块用弹簧（\(k=50\) N/m）拴在坡顶。\(q\) 沿坡向下，从弹簧原长量起。用 d’Alembert 原理列方程，求平衡位置和固有角频率。`, en: R`On a smooth inclined plane with an angle of 30°, a slider of mass 2 kg is attached to the top of the slope by a spring (\(k=50\) N/m). \(q\) points down the slope and is measured from the unstretched length of the spring. Set up the equation using d'Alembert's principle and determine the equilibrium position and the natural angular frequency.`, de: R`Auf einer glatten schiefen Ebene mit 30° Neigung ist ein Gleitkörper der Masse 2 kg über eine Feder (\(k=50\) N/m) am oberen Ende befestigt. \(q\) zeigt hangabwärts und wird von der entspannten Federlänge aus gemessen. Stellen Sie die Gleichung mit dem Prinzip von d’Alembert auf und bestimmen Sie die Gleichgewichtslage und die Eigenkreisfrequenz.`, s: [R`虚位移沿坡：\(\delta\mathbf r=\mathbf e\,\delta q\)；斜面支持力垂直于坡，不做功`, R`\((m\ddot q-mg\sin30^\circ+kq)\,\delta q=0\)`, R`\(2\ddot q+50q=2\times9.81\times0.5=9.81\)`, R`平衡：\(q^*=9.81/50=0.196\) m；\(\omega_0=\sqrt{50/2}=5\) rad/s`], a: R`\(2\ddot q+50q=9.81\)；\(q^*=0.196\) m，\(\omega_0=5\) rad/s` },
      { q: R`光滑定滑轮两侧挂 \(m_1=2\) kg 和 \(m_2=3\) kg，绳不可伸长。用虚位移求加速度，再求绳的拉力。`, en: R`Masses \(m_1=2\) kg and \(m_2=3\) kg hang on the two sides of a smooth fixed pulley by an inextensible rope. Use virtual displacements to find the acceleration, then find the rope tension.`, de: R`An einer glatten festen Rolle hängen über ein undehnbares Seil die Massen \(m_1=2\) kg und \(m_2=3\) kg. Bestimmen Sie mit virtuellen Verschiebungen die Beschleunigung und anschließend die Seilkraft.`, s: [R`\(q\) = \(m_2\) 下降的距离：\(\delta y_2=-\delta q\)，\(\delta y_1=+\delta q\)`, R`\(m_1(\ddot q+g)\delta q+m_2(\ddot q-g)\delta q=0\)`, R`\(\ddot q=\dfrac{m_2-m_1}{m_1+m_2}g=\dfrac{1}{5}\times9.81=1.962\) m/s²`, R`对 \(m_1\)：\(S=m_1(g+\ddot q)=2\times11.772=23.5\) N`], a: '1.96 m/s²；拉力 23.5 N' },
      { q: R`单摆的悬挂点按给定规律水平加速 \(\ddot x_0=2\) m/s²（恒定，向右）。用 Jourdain 原理求运动方程和相对平衡角。`, en: R`The suspension point of a pendulum is accelerated horizontally according to a prescribed law with \(\ddot x_0=2\) m/s² (constant, to the right). Use Jourdain's principle to derive the equation of motion and the relative equilibrium angle.`, de: R`Der Aufhängepunkt eines Pendels wird nach vorgegebenem Gesetz horizontal mit \(\ddot x_0=2\) m/s² (konstant, nach rechts) beschleunigt. Leiten Sie mit dem Prinzip von Jourdain die Bewegungsgleichung her und bestimmen Sie den relativen Gleichgewichtswinkel.`, s: [R`\(\mathbf v=(\dot x_0+l\cos q\,\dot q,\ l\sin q\,\dot q)\)，\(\mathbf J=(l\cos q,\ l\sin q)^{\top}\)`, R`\(\mathbf a\) 比原来多 \((\ddot x_0,0)\)`, R`投影：\(ml^2\ddot q+ml\ddot x_0\cos q+mgl\sin q=0\)`, R`平衡：\(\tan q=-\ddot x_0/g=-0.204\Rightarrow q=-11.5^\circ\)`], a: R`\(l\ddot q+\ddot x_0\cos q+g\sin q=0\)；平衡在 −11.5°（向后倾）` },
      { q: '（概念）用 d’Alembert 原理推运动方程时，为什么可以不管铰链处的支撑力，却必须把铰链里的干摩擦写进去？', en: R`(Conceptual) When deriving the equations of motion with d'Alembert's principle, why can the reaction forces at the joint bearings be ignored, whereas the dry friction in the joint must be included?`, de: R`(Verständnisfrage) Warum dürfen bei der Herleitung der Bewegungsgleichungen mit dem Prinzip von d’Alembert die Lagerreaktionskräfte im Gelenk unberücksichtigt bleiben, während die trockene Reibung im Gelenk berücksichtigt werden muss?`, s: ['理想铰链的支撑力作用点不动或与允许的相对运动垂直，虚功为零', '摩擦力矩沿着允许的转动方向，虚功 = 摩擦力矩 × δq，不为零', '摩擦有自己的计算公式，按主动力处理'], a: '看它对虚位移做不做功：支撑力不做，摩擦做，所以摩擦要写进方程' }
    ],
    summary: [
      { t: '两类力', d: '主动力已知规律；约束力只为维持约束', f: R`m\mathbf a=\mathbf F^e+\mathbf F^z` },
      { t: '理想约束', d: '约束力垂直于允许的方向', f: R`\mathbf J^{\top}\mathbf F^z=\mathbf 0` },
      { t: 'd’Alembert', d: '冻住时间，虚位移，虚功', f: R`\sum(m_i\mathbf a_i-\mathbf F_i^e)\cdot\delta\mathbf r_i=0` },
      { t: 'Jourdain', d: '时间位置都冻住，虚速度，虚功率', f: R`\sum\delta\mathbf v_i^{\top}(m_i\mathbf a_i-\mathbf F_i^e)=0` },
      { t: '四步配方', d: '选 q、求 J、求 a 和主动力、投影相加', f: R`\sum\mathbf J_i^{\top}(m_i\mathbf a_i-\mathbf F_i^e)=\mathbf 0` },
      { t: '单摆', d: '带电机力矩', f: R`ml^2\ddot q+mgl\sin q=\tau` }
    ],
    read: [
      { b: 'pf', s: '按目录和索引查 "Jourdain"', t: '用德语读虚功率原理怎样推出运动方程。' },
      { b: 'sic', s: '第 7 章 Dynamics', t: '对照着读拉格朗日的推法。' }
    ]
  });
})();
