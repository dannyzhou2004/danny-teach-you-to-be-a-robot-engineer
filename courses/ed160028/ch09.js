/* ED160028 第 9 章：驱动动力学 */
(function () {
  const { fmt, rad, deg, range, add, sub, scale, dot, norm, clamp, rk4, mul, seg } = LA, PI = Math.PI, B = window.LIB_ed160028, G = 9.81;
  const D = v => v + '°';
  /* 全章共用的一台电机 */
  const MO = { U: 48, R: .5, k: .1, J: 1e-4, dau: .4, pk: 1.2, wmax: 480 };
  const line = (tau, U = MO.U) => (U - MO.R * tau / MO.k) / MO.k;
  /* 梯形速度的一次转动：转角 ph，时间 T，加速段 ta，停顿 dw */
  const duty = (JL, T, i = 100, ph = PI / 2, tc = 6, dw = .5) => { const ta = T / 4, w = ph / (T - ta), a = w / ta, J = JL + i * i * MO.J, t = [J * a + tc, tc, tc - J * a].map(x => x / i); return { ta, w, a, J, t, wM: w * i, rms: Math.sqrt((t[0] * t[0] * ta + t[1] * t[1] * (T - 2 * ta) + t[2] * t[2] * ta) / (T + dw)), av: w * i * (T - ta) / (T + dw) }; };
  /* 五次多项式平滑曲线：位置、速度、加速度的比例 */
  const quin = (t, T) => { const s = clamp(t / T, 0, 1); return [10 * s ** 3 - 15 * s ** 4 + 6 * s ** 5, (30 * s ** 2 - 60 * s ** 3 + 30 * s ** 4) / T, (60 * s - 180 * s ** 2 + 120 * s ** 3) / T / T]; };
  const rotor = (g, x, y, r, a, c = 'orange') => { g.circle(x, y, r, { c: 'gray', w: 5 }); g.circle(x, y, r * .72, { c, fill: c, fa: .25, w: 2 }); range(3, i => { const b = a + i * PI / 3 * 2; g.line(x, y, x + r * .66 * Math.cos(b), y + r * .66 * Math.sin(b), { c, w: 3 }); }); g.dot(x, y, { r: 4, c: 'ink' }); };

  RCI.chapter(9, {
    title: '驱动动力学', en: 'Actuator Dynamics / Antriebsdynamik',
    intro: { need: R`第 8 章的 \(\mathbf M\ddot{\mathbf q}+\mathbf h=\boldsymbol\tau\)，转动惯量和动能，欧姆定律 \(U=RI\)。`, goals: ['说出一个机器人关节里有哪些部件，各自给动力学添了哪一项', '由电压、电阻、转矩常数算转速、电流和效率', R`解释 \(i^2J_M\) 从哪来，会算最佳减速比`, '写出含驱动、摩擦、弹性的整机方程', '分清正动力学和逆动力学，会按轨迹选电机'] },
    steps: [
      {
        sec: 'A 电机与减速', title: '关节里有什么：驱动链',
        g: { q: '机器人举着 3 kg 工件，一动不动地停着（抱闸没有合上）。电机消耗电能吗？', o: ['不消耗，没有位移就没有做功', '消耗，电能全部变成了热', '消耗，一部分存进了工件'], a: 1, why: '机械功率 = 力矩 × 转速 = 0。但要维持力矩就得有电流，电流流过线圈电阻就发热：P = R·I²。所以停久了要合上抱闸。' },
        why: ['第 8 章的力矩 τ 像是凭空来的。它其实是一条部件链造出来的，每一环都改写了方程。', '看懂这条链，才知道力矩的上限、延迟和误差从哪来。', '日常：电动车的动力也是电池、控制器、电机、齿轮、车轮这一串｜工业现场：拆开任何一个机器人关节，看到的都是这几样东西'],
        q: '电机的力矩是怎样一步步传到连杆上的？',
        body: R`<table><tr><th>部件</th><th>给动力学带来什么</th></tr><tr><td>伺服放大器 Servoverstärker</td><td>电压、电流上限</td></tr><tr><td>电机 Motor（多为永磁同步）</td><td>转矩常数 \(k\)，电阻 \(R\)，转子惯量 \(J_M\)</td></tr><tr><td>减速器 Getriebe</td><td>减速比 \(i\)，效率 \(\eta\)，摩擦，弹性，背隙</td></tr><tr><td>轴承 Lager、密封</td><td>摩擦</td></tr><tr><td>制动器 Bremse</td><td>断电时锁住转子</td></tr><tr><td>编码器 Encoder、力矩传感器</td><td>只测量，决定控制器能看见什么</td></tr></table>发热功率 \(P_V=R\,I^2\)：力矩翻倍，发热变 4 倍。`,
        bodyS: '一条接力链：放大器给电，电机把电变成转动，减速器用"慢"换"劲"，最后连杆才动。每一棒都有损耗，也都有自己的上限。<br>切换"举着不动"和"匀速抬起"：不动时，输入的电<b>全部</b>变成红色的热；抬起时，大部分变成绿色的有用功。',
        one: '电机不转也要发热：力矩靠电流，电流生热。', next: '电压、电流、转速之间具体是什么关系？',
        ex: { q: R`工件 3 kg，力臂 1 m，\(i=100\)，\(k=0.1\) N·m/A，\(R=0.5\) Ω，忽略摩擦。静止举着时电机电流和发热多大？`, s: [R`关节力矩：\(3\times9.81\times1=29.4\) N·m`, R`电机力矩：\(29.4/100=0.294\) N·m`, R`\(I=0.294/0.1=2.94\) A`, R`\(P_V=0.5\times2.94^2=4.3\) W`], a: '2.94 A，约 4.3 W 全部变成热' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'md', label: '工作状态', opts: [[0, '举着不动'], [1, '匀速抬起']], val: 0 }, { k: 'mL', label: '工件', min: 0, max: 8, step: .5, val: 3, unit: ' kg' }],
        draw(g, s, t, dt) {
          s.ph = (s.ph || 0) + (s.md ? dt : 0); const a = s.md ? -.3 + .6 * ((s.ph * .5) % 1) : 0, tj = s.mL * G, I = tj / 100 / MO.k, Pv = MO.R * I * I, Pm = s.md * tj, y = 5.7; g.box(1.15, y, 1.7, 1.25, '放大器', { sub: fmt(I, 1) + ' A', c: 'blue', fill: 'blue' }); g.arrow(2.05, y, 2.65, y, { c: 'blue', w: 4 }); rotor(g, 3.5, y, .78, s.ph * 6); g.text(3.5, y + 1.15, '电机', { bold: 1, c: 'orange' }); g.arrow(4.35, y, 4.85, y, { c: 'orange', w: 4 }); g.circle(5.75, y, .82, { c: 'purple', w: 4, dash: true }); g.circle(5.75, y, .42, { c: 'purple', w: 3, dash: true }); g.text(5.75, y + 1.15, '减速器 i = 100', { bold: 1, c: 'purple' }); const p = [7.15 + 2.1 * Math.cos(a), y + 2.1 * Math.sin(a)]; g.line(7.15, y, ...p, { c: 'blue', w: 12, a: .85 }); g.dot(7.15, y, { r: 9, c: 'orange', ring: 'white' }); g.dot(...p, { r: 8 + 1.6 * s.mL, c: 'gray' }); g.text(...p, fmt(s.mL, 1) + ' kg', { bold: 1, dy: -32, fs: 13 });
          g.text(.3, 3.55, '电功率去了哪里', { align: 'left', bold: 1 }); if (!s.locked) { const m = 6.4 / 80; g.text(1.75, 2.75, '发热', { c: 'red', bold: 1, align: 'right' }); g.rect(1.95, 2.45, Math.max(.03, Pv * m), .6, { fill: 'red', c: 'red', fa: .7 }); g.text(2.05 + Pv * m, 2.75, fmt(Pv, 1) + ' W', { align: 'left', c: 'red', bold: 1, dx: 6 }); g.text(1.75, 1.6, '有用功', { c: 'green', bold: 1, align: 'right' }); g.rect(1.95, 1.3, Math.max(.03, Pm * m), .6, { fill: 'green', c: 'green', fa: .7 }); g.text(2.05 + Pm * m, 1.6, fmt(Pm, 1) + ' W', { align: 'left', c: 'green', bold: 1, dx: 6 }); } else g.text(5, 2.2, '先猜一猜', { c: 'mut' }); s.o = [tj, I, Pv];
        },
        info: s => s.o && !s.locked ? `关节 ${fmt(s.o[0], 1)} N·m → 电机 ${fmt(s.o[0] / 100, 3)} N·m → 电流 ${fmt(s.o[1], 2)} A → 发热 <b>${fmt(s.o[2], 1)}</b> W${s.md ? '。抬起转速按 1 rad/s 算' : ''}` : ''
      },
      {
        sec: 'A 电机与减速', title: '电机的两条方程和特性线',
        why: ['上一步说力矩靠电流。电流又由电压决定，而且转得越快越难灌进去。', '特性线一眼看出"这个力矩下最快能转多快"。', '日常：电动螺丝刀空转飞快，一拧紧就慢下来｜工业现场：电机样本里的 T–n 曲线就是它'],
        q: '给定电压和负载，电机转多快、耗多少电？',
        body: R`<ul><li>电压方程：\(U=R\,I+L\,\dot I+k\,\omega\)</li><li>转矩方程：\(\tau_M=k\,I\)</li></ul>\(L\) 是线圈电感。\(k\,\omega\) 叫<b>反电动势</b>（Gegenspannung）：转子转动时自己发的电，顶着外加电压。用国际单位时，两个式子里的 \(k\) 是同一个数。<br>稳态 \(\dot I=0\)，消去 \(I\)，得到<b>转矩–转速特性线</b>（Drehmoment-Drehzahl-Kennlinie）：\[\omega=\frac{U}{k}-\frac{R}{k^2}\,\tau_M\]两个端点：空载转速 \(U/k\)，堵转转矩 \(kU/R\)。能长期用的只有发热允许的一小块：<b>持续转矩</b>（Dauerdrehmoment）；短时可以到<b>峰值转矩</b>。`,
        bodyS: '骑车顶风：骑得越快，风越往回推，腿上的劲就传不出去。电机也一样，<b>转得越快，它自己发的电越大</b>，把外面的电压顶回去，电流就进不来，力矩就变小。<br>拖动负载，红点沿斜线往下滑：负载越重，转得越慢。绿色区域里才能一直干活不过热。',
        one: R`\(\tau=kI\)，\(U=RI+k\omega\)：负载越重，转速越低。`, next: '电机转得飞快但没劲，机器人要的正相反，怎么办？',
        hard: R`转起来有多快：把 \(J\dot\omega=kI-\tau_L\) 与 \(I=(U-k\omega)/R\)（忽略 \(L\)）合并：\[\frac{JR}{k^2}\dot\omega+\omega=\frac Uk-\frac{R}{k^2}\tau_L\]这是一阶系统，<b>机电时间常数</b> \(T_m=JR/k^2\)。只有转子时 \(10^{-4}\times0.5/0.01=5\) ms。电流的时间常数 \(T_e=L/R\)，取 \(L=1\) mH 时是 2 ms，更快，所以电流环可以当作"瞬间跟上"。`,
        ex: { q: R`\(U=48\) V，\(R=0.5\) Ω，\(k=0.1\) N·m/A，负载 1 N·m。求电流、转速、效率。`, s: [R`\(I=1/0.1=10\) A`, R`\(\omega=(48-0.5\times10)/0.1=430\) rad/s（约 4106 r/min）`, R`输入 \(48\times10=480\) W，输出 \(1\times430=430\) W`], a: R`10 A，430 rad/s，\(\eta=89.6\%\)；差的 50 W 正是 \(RI^2\)` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'U', label: '电压', min: 12, max: 48, step: 2, val: 48, unit: ' V' }, { k: 'tL', label: '负载转矩', min: 0, max: 1.4, step: .05, val: .3, unit: ' N·m' }],
        draw(g, s, t, dt) {
          const w = Math.max(0, line(s.tL, s.U)), I = s.tL / MO.k; s.ph = (s.ph || 0) + w * dt * .03; const A = g.panel(0, 0, .36, 1, { x: [-1.5, 1.5], y: [-2.1, 2.1], free: false, title: '转子（慢放）' }); rotor(A, 0, .5, 1.05, s.ph); A.text(0, -.95, fmt(w, 0) + ' rad/s', { bold: 1, c: 'orange', fs: 18 }); A.text(0, -1.4, '电流 ' + fmt(I, 1) + ' A', { c: 'blue', bold: 1 });
          const P = B.plot(g, [.38, 0, 1, 1], { title: '转矩–转速特性线', x: [0, 1.5], y: [0, 520], xt: [0, .4, .8, 1.2], xn: ['0', '0.4', '0.8', '1.2'], yt: [0, 100, 200, 300, 400, 500], xl: '转矩 / N·m', series: [] }); P.poly([[0, 0], [.4, 0], [.4, line(.4)], [0, line(0)]], { fill: 'green', fa: .18, c: 'green', a: .4 }); P.poly([[.4, 0], [1.2, 0], [1.2, line(1.2)], [.4, line(.4)]], { fill: 'gold', fa: .13, c: 'gold', a: .3 }); P.text(.2, 60, '可以一直用', { c: 'green', bold: 1, fs: 13 }); P.text(.8, 60, '只能短时用', { c: 'gold', bold: 1, fs: 13 }); P.plot(x => line(x, s.U), 0, 1.5, { c: 'blue', w: 3 }); P.text(.75, line(.75, s.U), s.U + ' V', { c: 'blue', bold: 1, dy: -16 }); P.dot(s.tL, w, { r: 8, c: 'red', ring: 'white' }); P.text(0, 505, '转速 / rad/s', { c: 'mut', fs: 12, align: 'left', dx: 8 }); s.o = [I, w];
        },
        info: s => s.o ? `输入 ${fmt(s.U * s.o[0], 0)} W，输出 ${fmt(s.tL * s.o[1], 0)} W，发热 ${fmt(MO.R * s.o[0] ** 2, 1)} W，效率 <b>${s.o[0] > 0 ? fmt(100 * s.tL * s.o[1] / s.U / s.o[0], 0) : 0}%</b>` : ''
      },
      {
        sec: 'A 电机与减速', title: '减速比：用转速换力矩',
        why: ['电机每分钟几千转、力矩不到 1 N·m；关节每秒转不到半圈，却要几十上百 N·m。', '选对减速比，才能让关节要的工作点落进电机给得出的区域。', '日常：自行车爬坡换小齿盘，蹬得快但省力｜工业现场：谐波减速器常见 50–160，RV 减速器还能更大'],
        q: '减速器怎样改变转速和力矩？',
        body: R`<b>减速比</b>（Getriebeübersetzung）\(i\) = 电机转角 ÷ 关节转角。设 \(\theta_M\) 为电机转角、\(q\) 为关节转角：\[\dot q=\frac{\dot\theta_M}{i},\qquad\tau=\eta\,i\,\tau_M\]\(\eta\) 是效率。理想减速器（\(\eta=1\)）功率不变：\(\tau\dot q=\tau_M\dot\theta_M\)。<br>把电机的特性线搬到关节侧：横轴拉长 \(\eta i\) 倍，纵轴压扁 \(i\) 倍。\(i\) 大，力矩大但最高转速低。关节要的每个工作点 \((\tau,\dot q)\) 都要落在搬过来的区域里。`,
        bodyS: '小齿轮转很多圈，大齿轮才转一圈，但大齿轮的劲大得多。<b>快和有劲，只能换，不能白得</b>。<br>右图的区域就是"这台电机加上这个减速器能干的活"。拖动减速比，区域变得又矮又长。红叉是关节要干的活，得让它落进区域里。',
        one: '减速 i 倍，力矩增大约 i 倍，功率不会变多。', next: '力矩放大了 i 倍，转子自己的惯量会怎么样？',
        ex: { q: R`电机 300 rad/s、0.5 N·m，\(i=120\)，\(\eta=0.75\)。关节侧的转速和力矩？`, s: [R`\(\dot q=300/120=2.5\) rad/s（约 24 r/min）`, R`\(\tau=0.75\times120\times0.5=45\) N·m`], a: '2.5 rad/s，45 N·m' },
        note: '效率写成一个常数是粗略做法；精确时把损耗写成摩擦力矩（第 6 步）。从关节侧反推电机时，损耗更明显，大减速比的机器人往往很难用手推动。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'i', label: R`减速比 \(i\)`, min: 20, max: 200, step: 5, val: 40 }, { k: 'tj', label: '关节要的力矩', min: 10, max: 120, step: 5, val: 60, unit: ' N·m' }, { k: 'wj', label: '关节要的转速', min: .5, max: 6, step: .1, val: 2.5, unit: ' rad/s' }],
        draw(g, s, t) {
          const A = g.panel(0, 0, .36, 1, { x: [-1.6, 1.6], y: [-2.6, 1.9], free: false, title: '示意（齿数未按比例）' }), gear = (x, y, r, a, n, c) => { const p = []; range(n, k => { [[-.25, 1], [-.12, 1.13], [.12, 1.13], [.25, 1]].forEach(([u, m]) => { const b = a + (k + u) * 2 * PI / n, q = r > .5 ? r * (1 + (m - 1) * .27) : r * m; p.push([x + q * Math.cos(b), y + q * Math.sin(b)]); }); }); A.poly(p, { c, fill: c, fa: .35, w: 2 }); A.dot(x, y, { r: 5, c: 'ink' }); A.line(x, y, x + r * .8 * Math.cos(a), y + r * .8 * Math.sin(a), { c, w: 3 }); }; gear(0, -.35, .95, -t * .25, 24, 'purple'); gear(0, .87, .25, t * 1 + .26, 6, 'orange'); A.text(0, 1.45, '电机：快、没劲', { c: 'orange', bold: 1, fs: 13 }); A.text(0, -1.75, '关节：慢、有劲', { c: 'purple', bold: 1, fs: 13 });
          const e = .8, m = e * s.i, P = B.plot(g, [.38, 0, 1, 1], { title: '关节侧能给出的区域（η = 0.8）', x: [0, 200], y: [0, 12], xt: [0, 50, 100, 150], yt: [0, 2, 4, 6, 8, 10], xl: '关节力矩 / N·m', series: [] }); const W = x => Math.min(12, line(x / m) / s.i); P.clip(() => { P.poly([[0, 0], ...range(21, k => [m * MO.pk * k / 20, W(m * MO.pk * k / 20)]), [m * MO.pk, 0]], { fill: 'gold', fa: .18, c: 'gold' }); P.poly([[0, 0], ...range(21, k => [m * MO.dau * k / 20, W(m * MO.dau * k / 20)]), [m * MO.dau, 0]], { fill: 'green', fa: .22, c: 'green' }); }); const tm = s.tj / m, sp = s.wj <= line(tm) / s.i, z = !sp ? 3 : tm <= MO.dau ? 0 : tm <= MO.pk ? 1 : 2; P.cross(s.tj, s.wj, { c: 'red', r: 9, w: 4 }); P.text(s.tj, s.wj, '关节要的', { c: 'red', bold: 1, dy: -18, fs: 13 }); P.text(0, 11.6, '转速 / rad/s', { c: 'mut', fs: 12, align: 'left', dx: 8 }); s.o = [tm, s.wj * s.i, z];
        },
        info: s => s.o ? `折到电机：${fmt(s.o[0])} N·m，${fmt(s.o[1], 0)} rad/s → <b>${['可以长期工作', '只能短时工作', '力矩不够，加大 i', '转速太高，减小 i'][s.o[2]]}</b>` : ''
      },
      {
        sec: 'B 惯量与摩擦', title: '折算惯量：从关节侧看转子有多重',
        g: { q: R`转子只有拇指大，惯量 \(10^{-4}\) kg·m²；手臂对关节的惯量是 1 kg·m²，是它的一万倍。减速比 100。加速关节时，谁更费电机的力气？`, o: ['手臂费得多', '两者一样多', '转子更费'], a: 1, why: '关节加速 1，转子就要加速 100；转子需要的力矩再经减速器折到关节侧，又放大 100 倍。合起来 100² × 10⁻⁴ = 1，正好和手臂一样重。手动拖示教时推不动的感觉，大半就来自它和摩擦。' },
        why: ['电机转子装在减速器前面，关节要动，它得跟着一起动。', '工业机器人算力矩时，要先弄清转子这一项到底有多大。', '日常：自行车的飞轮比车轮小得多，转得却快得多｜工业现场：给关节挑电机和减速器时，这一项要单独算'],
        q: '从关节侧看，电机转子有多"重"？',
        body: R`电机侧写角动量定理：\(J_M\ddot\theta_M=\tau_M-\tau_{ab}\)，\(\tau_{ab}\) 是交给减速器的力矩。乘 \(i\) 搬到关节侧，代入 \(\ddot\theta_M=i\,\ddot q\)：\[\tau=i\,\tau_{ab}=i\,\tau_M-i^2J_M\,\ddot q\]和连杆 \(J_L\ddot q=\tau\) 合并：\[\big(J_L+i^2J_M\big)\,\ddot q=i\,\tau_M\]\(i^2J_M\) 叫<b>折算惯量</b>（reduzierte Trägheit）。能量看法一样：转子动能 \(\tfrac12J_M(i\dot q)^2=\tfrac12(i^2J_M)\dot q^2\)。`,
        bodyS: '一只小陀螺转得飞快，想让它停下，手会被狠狠拧一下。东西虽小，<b>快 100 倍</b>，能量就是 100×100 = 一万倍。<br>右边两根柱子是此刻的动能：小转子和大手臂。把减速比往上拖，小转子那根柱子蹿得比手臂还高。',
        one: R`转子惯量折到关节侧要乘 \(i^2\)。`, next: '减速比越大力矩越大，转子也越重，加速最快的是哪个？',
        ex: { q: R`\(J_M=10^{-4}\)，\(i=100\)，\(J_L=1\) kg·m²，\(\dot q=2\) rad/s。转子和手臂的动能各多少？`, s: [R`转子转速 \(100\times2=200\) rad/s`, R`转子：\(\tfrac12\times10^{-4}\times200^2=2\) J`, R`手臂：\(\tfrac12\times1\times2^2=2\) J`], a: '各 2 J，正好相等' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'i', label: R`减速比 \(i\)`, min: 10, max: 200, step: 10, val: 100 }, { k: 'JL', label: '手臂惯量', min: .5, max: 5, step: .5, val: 1, unit: ' kg·m²' }],
        draw(g, s, t) {
          const w = 1.2 * Math.sin(t * 1.4), q = -1.2 / 1.4 * Math.cos(t * 1.4), A = g.panel(0, 0, .56, 1, { x: [-1.7, 1.7], y: [-2.2, 2.2], free: false }); A.line(0, -.55, 1.35 * Math.cos(q), -.55 + 1.35 * Math.sin(q), { c: 'blue', w: 14 + 2 * s.JL, a: .85 }); A.circle(0, -.55, .3, { c: 'purple', w: 4, fill: 'purple', fa: .2 }); A.dot(0, -.55, { r: 5, c: 'ink' }); A.text(.75, -1.85, '手臂', { c: 'blue', bold: 1 }); rotor(A, -.75, 1.25, .33, (q * s.i / 14) % (2 * PI)); A.text(-.75, 1.75, '转子', { c: 'orange', bold: 1 }); A.line(-.62, .95, -.12, -.24, { c: 'mut', dash: true, w: 2 }); A.text(-.3, .4, 'i = ' + s.i, { c: 'purple', bold: 1, dx: 44 }); const E = [.5 * MO.J * (s.i * w) ** 2, .5 * s.JL * w * w], K = g.panel(.58, 0, 1, 1, { x: [0, 10], y: [-1.2, 10], title: '此刻的动能 / J' }), m = 8.4 / Math.max(.5 * MO.J * (s.i * 1.2) ** 2, .5 * s.JL * 1.44); [[E[0], 'orange', '转子', 2.6], [E[1], 'blue', '手臂', 7.2]].forEach(([e, c, n, x]) => { if (!s.locked) { K.rect(x - 1.2, 0, 2.4, Math.max(.02, e * m), { fill: c, c, fa: .7 }); K.text(x, e * m, fmt(e), { c, bold: 1, dy: -14 }); } K.text(x, -.6, n, { bold: 1, c }); }); K.line(.5, 0, 9.5, 0, { c: 'mut' });
        },
        info: s => s.locked ? '' : `折算惯量 \\(i^2J_M\\) = <b>${fmt(s.i * s.i * MO.J)}</b> kg·m²，手臂 ${fmt(s.JL, 1)} kg·m²（图中转子转速已放慢）`
      },
      {
        sec: 'B 惯量与摩擦', title: '最佳减速比',
        why: ['i 太小，力矩不够；i 太大，电机把力气都花在转自己身上。', '中间有一个让关节加速最快的值，几行就能算出来。', '日常：变速车档位太轻，脚蹬得飞快车却不快；太重又蹬不动｜工业现场：高动态的分拣机器人按这个思路选减速比'],
        q: '给定电机和手臂，减速比取多少时加速度最大？',
        body: R`电机力矩 \(\tau_M\) 给定时\[\ddot q(i)=\frac{i\,\tau_M}{J_L+i^2J_M}\]对 \(i\) 求导，令其为 0：\(J_L+i^2J_M-2i^2J_M=0\)，得\[i^*=\sqrt{\frac{J_L}{J_M}}\]这时折算惯量<b>正好等于</b>手臂惯量，叫<b>惯量匹配</b>（Trägheitsanpassung）。曲线顶部很平，偏离一倍只损失 20%。有重力和摩擦时最佳值会偏大；还要同时满足最高转速。`,
        bodyS: '背包去爬山：带的人手越多，每人背得越少，可人自己也要吃饭。人太多，全在搬自己的口粮。<br>曲线左边是"没劲"，右边是"光顾着转自己"。最高点正好在<b>转子折算后和手臂一样重</b>的地方。',
        one: R`\(i^*=\sqrt{J_L/J_M}\)：转子折算后和负载一样重时，加速最快。`, next: '除了惯量，电机还要对付什么？',
        ex: { q: R`\(J_L=4\) kg·m²，\(J_M=10^{-4}\) kg·m²，\(\tau_M=0.4\) N·m。求最佳减速比和这时的加速度；若取 \(i=100\) 呢？`, s: [R`\(i^*=\sqrt{4/10^{-4}}=200\)`, R`\(\ddot q=200\times0.4/(4+4)=10\) rad/s²`, R`\(i=100\)：\(100\times0.4/(4+1)=8\) rad/s²`], a: R`\(i^*=200\)，10 rad/s²；\(i=100\) 时 8 rad/s²，只少 20%` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'i', label: R`减速比 \(i\)`, min: 10, max: 400, step: 10, val: 60 }, { k: 'JL', label: '手臂惯量', min: 1, max: 9, step: 1, val: 4, unit: ' kg·m²' }],
        draw(g, s, t) {
          const f = i => i * .4 / (s.JL + i * i * MO.J), op = Math.sqrt(s.JL / MO.J), a = f(s.i), u = t % 3, A = g.panel(0, 0, 1, .26, { x: [0, 100], y: [0, 10], title: '两个关节同时起跑（转过的角度）' }); [[a, 'red', '你选的'], [f(op), 'green', '最佳']].forEach(([v, c, n], k) => { const y = 6.4 - k * 4, x = 16 + 76 * clamp(v * u * u / (f(op) * 4), 0, 1); A.line(16, y, 92, y, { c: 'grid', w: 8 }); A.line(16, y, x, y, { c, w: 8 }); A.dot(x, y, { r: 9, c, ring: 'white' }); A.text(13.5, y, n, { c, bold: 1, align: 'right', fs: 13 }); });
          const M = Math.ceil(f(op) / 5) * 5 + 2; const P = B.plot(g, [0, .28, 1, 1], { title: '关节加速度 / rad/s²（电机力矩 0.4 N·m）', x: [0, 400], y: [0, M], xt: [0, 100, 200, 300, 400], yt: range(Math.floor(M / 5) + 1, k => k * 5), xl: '减速比 i', series: [{ f, a: .01, c: 'blue', w: 3 }] }); P.line(op, 0, op, f(op), { c: 'green', dash: true }); P.text(op, f(op), 'i* = ' + fmt(op, 0), { c: 'green', bold: 1, dy: -14 }); P.dot(s.i, a, { r: 8, c: 'red', ring: 'white' }); s.o = a;
        },
        info: s => `手臂 ${s.JL}，折算转子 ${fmt(s.i * s.i * MO.J)} kg·m²；加速度 <b>${fmt(s.o || 0, 1)}</b> rad/s²`
      },
      {
        sec: 'B 惯量与摩擦', title: '摩擦：怎样写进公式',
        g: { q: '用一根弹簧拉着木块，手以很慢的恒定速度移动。木块会怎么走？', o: ['跟着手匀速地滑动', '停一下窜一下地走', '一直不动，拉断弹簧'], a: 1, why: '静摩擦比滑动摩擦大。弹簧拉力攒到够大才起步，一动起来摩擦突然变小，木块就往前窜，窜完拉力不够又停下。' },
        why: ['减速器和轴承的摩擦可以占到关节力矩的一大截，不写进方程就对不上实测。', '低速时摩擦的表现和高速时很不一样，要单独建模。', '日常：门轴生了锈，开门明显费劲｜工业现场：打磨、装配这类慢动作对摩擦模型要求最高'],
        q: '摩擦力矩怎么写成公式？',
        body: R`常用三段叠加：<ul><li><b>库仑摩擦</b>（Coulombsche Reibung）：大小固定，只看方向</li><li><b>黏性摩擦</b>（viskose Reibung）：与转速成正比</li><li><b>Stribeck 效应</b>：刚起步时更大（静摩擦），随转速升高迅速降下来</li></ul>\[\tau_F=\Big[\tau_C+(\tau_H-\tau_C)\,e^{-(\dot q/\dot q_s)^2}\Big]\mathrm{sgn}(\dot q)+d\,\dot q\]\(\tau_H\) 静摩擦（Haftreibung），\(\dot q_s\) Stribeck 速度，\(d\) 黏性系数。写进关节侧方程左边：\(J\ddot q+\tau_F=i\tau_M\)。最简模型只留 \(\tau_C\,\mathrm{sgn}(\dot q)+d\dot q\)。`,
        bodyS: '推一个沉柜子：最难的是<b>推动的那一下</b>，动起来以后反而轻松。要是你用橡皮筋慢慢拉，它就会"憋着、窜一下、又憋着"。<br>把手的速度往上调：超过某个速度，一顿一顿消失了，变成平稳滑行。',
        one: '库仑 + 黏性 + 低速隆起（Stribeck）；慢速最容易爬行。', next: '零件齐了，装回整台机器人，方程变成什么样？',
        ex: { q: R`关节 \(\tau_C=5\) N·m，\(d=8\) N·m·s/rad（忽略 Stribeck）。\(\dot q=1.5\) rad/s 时摩擦多大？反向同速呢？`, s: [R`\(5+8\times1.5=17\) N·m`, '反向时两项都变号'], a: '17 N·m；反向 −17 N·m，永远和转动方向作对' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'v0', label: '手的速度', min: .05, max: 1.2, step: .05, val: .15, unit: ' m/s' }],
        init(s) { s.X = [0, 0]; s.hx = .35; s.H = []; },
        draw(g, s, t, dt) {
          if (s.key !== s.v0) { s.key = s.v0; s.X = [0, 0]; s.hx = .35; } const FH = 4, FC = 1.8, d = .8, vs = .12, K = 22, n = 8, h = Math.min(dt, .05) / n; if (!s.locked) range(n, () => { s.hx += s.v0 * h; const F = K * (s.hx - s.X[0] - .35), v = s.X[1]; if (Math.abs(v) < 1e-3 && Math.abs(F) < FH) s.X[1] = 0; else { const sg = Math.abs(v) < 1e-3 ? Math.sign(F) : Math.sign(v), a = F - sg * (FC + (FH - FC) * Math.exp(-((v / vs) ** 2))) - d * v, v2 = v + a * h; s.X[1] = v * v2 < 0 ? 0 : v2; s.X[0] += s.X[1] * h; } }); const F = K * (s.hx - s.X[0] - .35); if (s.H.length && t < s.H[s.H.length - 1][0]) s.H = []; s.H.push([t, s.X[1]]); if (s.H.length > 500) s.H.shift();
          const A = g.panel(0, 0, 1, .32, { x: [0, 3], y: [-.25, .75], free: true }), o = s.X[0] - .5, x = .5, hx = s.hx - o; A.rect(0, -.16, 3, .16, { fill: 'gray', fa: .25, c: 'gray' }); range(15, k => { const u = ((k * .2 - o) % 3 + 6) % 3; A.line(u, -.16, Math.min(3, u + .06), 0, { c: 'gray', w: 1.2 }); }); A.rect(x - .3, 0, .4, .36, { fill: 'blue', fa: .8, c: 'blue' }); A.path(range(25, k => [x + .1 + (hx - x - .1) * k / 24, .18 + (k > 1 && k < 23 ? (k % 2 ? .07 : -.07) : 0)]), { c: 'orange', w: 2.5 }); A.dot(hx, .18, { r: 9, c: 'red' }); A.text(hx, .18, '手', { c: 'red', bold: 1, dy: -20 }); if (!s.locked) A.text(x - .1, .5, Math.abs(s.X[1]) < 1e-3 ? '粘住' : '滑动', { bold: 1, c: Math.abs(s.X[1]) < 1e-3 ? 'red' : 'green' });
          const P = B.plot(g, [0, .34, .49, 1], { title: '摩擦力与速度 / N', x: [0, 1.2], y: [0, 5], xt: [0, .3, .6, .9, 1.2], yt: [0, 1, 2, 3, 4, 5], xl: '速度 / m/s', series: s.locked ? [] : [{ f: v => FC + (FH - FC) * Math.exp(-((v / vs) ** 2)) + d * v, c: 'purple', w: 3 }] }); if (!s.locked) P.dot(clamp(Math.abs(s.X[1]), 0, 1.2), Math.abs(s.X[1]) < 1e-3 ? clamp(Math.abs(F), 0, FH) : FC + (FH - FC) * Math.exp(-((s.X[1] / vs) ** 2)) + d * Math.abs(s.X[1]), { r: 7, c: 'red', ring: 'white' }); const t0 = Math.max(0, t - 6); B.plot(g, [.51, .34, 1, 1], { title: '木块速度 / m/s', x: [t0, t0 + 6], y: [0, 1.6], yt: [0, .4, .8, 1.2, 1.6], xl: 't / s', series: [{ pts: s.H.filter(p => p[0] >= t0), c: 'blue' }, { f: () => s.v0, c: 'red', dash: true, w: 1.5 }] });
        },
        info: s => s.locked ? '' : `红虚线是手的速度 ${fmt(s.v0)} m/s。蓝线落到 0 就是"粘住"，跳起来就是"窜一下"（stick-slip）`
      },
      {
        sec: 'C 整机方程', title: '带驱动的整机方程',
        why: ['前几步都是单个关节。现在把每个关节的驱动装回第 8 章的方程。', '第 13 章的控制器就用这个完整版本。', '日常：几个人抬一张桌子，每人脚下都踩着很重的轮子，互相拽的影响就小了｜工业现场：大减速比的机器人可以每个关节各管各的，就是因为这个'],
        q: '电机、减速器、摩擦进来后，整机方程怎么写？',
        body: R`第 \(k\) 个关节各有 \(i_k,J_{M,k}\)：\[\big(\mathbf M(\mathbf q)+\underbrace{\mathrm{diag}(i_k^2J_{M,k})}_{\text{转子，常数}}\big)\ddot{\mathbf q}+\mathbf h(\mathbf q,\dot{\mathbf q})+\boldsymbol\tau_F(\dot{\mathbf q})=\mathrm{diag}(i_k)\,\boldsymbol\tau_M\]两个后果：<ul><li>对角线加上大常数，<b>随姿势的变化被冲淡</b></li><li>非对角元不变，<b>相对耦合变弱</b></li></ul>直驱机器人（\(i=1\)，Direktantrieb）没有这份"免费的解耦"，但摩擦小、可以轻松推着走。`,
        bodyS: '两个人手拉手站在冰上，一个动，另一个就被带着晃。现在让他们各穿一双<b>灌了铅的鞋</b>：一个动，另一个几乎不受影响。大减速比的转子就是这双铅鞋。<br>画面里大臂被迫来回摆，小臂不出力。把减速比加大，小臂从乱甩变成几乎跟着大臂走。',
        one: '转子惯量加在 M 的对角线上，冲淡姿势变化和耦合。', next: '到这里都假设减速器是刚性的，真的吗？',
        note: '这里忽略了两个小效应：转子随连杆一起转动产生的陀螺力矩，以及转子轴方向不同带来的耦合。减速比大时它们很小。',
        ex: { q: R`招牌双连杆伸直，\(\mathbf M=\begin{bmatrix}5&2\\2&1\end{bmatrix}\)。两关节 \(i=200\)，\(J_M=10^{-4}\)。相对耦合 \(M_{12}/\sqrt{M_{11}M_{22}}\) 从多少变成多少？关节 1 的惯量在伸直与折叠间差几倍？`, s: [R`原来：\(2/\sqrt{5\times1}=0.89\)；\(5:1\)`, R`转子：\(200^2\times10^{-4}=4\)`, R`现在：\(2/\sqrt{9\times5}=0.30\)`, R`\((5+4):(1+4)=9:5\)`], a: '耦合 0.89 → 0.30；惯量变化 5 倍 → 1.8 倍' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'i', label: '两个关节的减速比', min: 0, max: 200, step: 20, val: 0, fmt: v => v ? String(v) : '无转子' }],
        draw(g, s, t) {
          const a = s.i * s.i * MO.J, S = B.memo(s, 'S', s.i, () => B.sim((x, u) => { const w1 = 1.2 * Math.sin(2 * u), a1 = 2.4 * Math.cos(2 * u); return [w1, x[2], (-(1 + Math.cos(x[1])) * a1 - Math.sin(x[1]) * w1 * w1 - .15 * x[2]) / (1 + a)]; }, [0, rad(40), 0], 12, .005, 4)), z = B.at(S, t % 12).x, p = B.fk([z[0] - .6 + rad(20), z[1]], [1, 1]), A = g.panel(0, 0, .5, 1, { x: [-2.1, 2.1], y: [-2.1, 2.1], free: false, title: '俯视：大臂被迫摆动，肘部不出力' }); A.dot(0, 0, { r: 13, c: 'gray' }); B.arm2(A, p, { w: 11, c: ['blue', 'sky'], tip: false }); [p[1], p[2]].forEach(q => A.dot(...q, { r: 12, c: 'purple', ring: 'white' })); if (a) A.circle(...p[1], .12 + .06 * Math.sqrt(a), { c: 'orange', w: 5 });
          B.plot(g, [.52, 0, 1, .49], { title: '肘角 / °', x: [0, 12], y: [-270, 180], xt: [0, 4, 8, 12], yt: [-270, -180, -90, 0, 90, 180], now: t % 12, series: [{ pts: S.map(r => [r.t, clamp(deg(r.x[1]), -400, 400)]), c: 'red', to: t % 12 }] }); const f = i => 2 / Math.sqrt((5 + i * i * MO.J) * (1 + i * i * MO.J)); B.plot(g, [.52, .51, 1, 1], { title: '相对耦合（伸直时）', x: [0, 200], y: [0, 1], xt: [0, 50, 100, 150, 200], yt: [0, .5, 1], xl: '减速比 i', series: [{ f, c: 'blue', w: 3 }] }).dot(s.i, f(s.i), { r: 7, c: 'red', ring: 'white' }); s.o = f(s.i);
        },
        info: s => `转子折算 ${fmt(s.i * s.i * MO.J, 1)} kg·m²；相对耦合 <b>${fmt(s.o || 0)}</b>；伸直 : 折叠 = ${fmt(5 + s.i * s.i * MO.J, 1)} : ${fmt(1 + s.i * s.i * MO.J, 1)}`
      },
      {
        sec: 'C 整机方程', title: '柔性关节：中间隔着一根弹簧',
        why: ['减速器、力矩传感器、轴承都会微微扭转。电机停了，手臂还在晃。', '编码器大多装在电机上，看不见这部分变形。', '日常：用一根长软尺去推东西，手停了尺子头还在抖｜工业现场：谐波减速器的柔轮、力矩传感器的弹性体，是机器人里最软的一环'],
        q: '减速器有弹性时，方程要改成什么样？',
        body: R`电机侧角度（折到关节侧）记 \(\theta=\theta_M/i\)，连杆角度 \(q\)，两者不再相等。扭转刚度 \(K\)（Steifigkeit）：\[\begin{aligned}\mathbf M(\mathbf q)\ddot{\mathbf q}+\mathbf h&=\mathbf K(\boldsymbol\theta-\mathbf q)\\\mathbf J\,\ddot{\boldsymbol\theta}+\boldsymbol\tau_F&=\boldsymbol\tau-\mathbf K(\boldsymbol\theta-\mathbf q)\end{aligned}\]这里 \(\mathbf J=\mathrm{diag}(i_k^2J_{M,k})\) 是转子惯量，\(\boldsymbol\tau=\mathrm{diag}(i_k)\boldsymbol\tau_M\)。自由度翻倍：\(n\to2n\)。这叫<b>柔性关节模型</b>（elastisches Gelenk）。电机锁住时，单关节的固有频率\[\omega_0=\sqrt{K/J_L}\]控制器的频带要明显低于它，否则会激起振动。`,
        bodyS: '握着一根软鱼竿快速一甩：手已经停稳，竿梢还要晃好几下。手是电机，竿梢是连杆，<b>电机自己觉得已经到位了</b>。<br>橙色指针是电机的角度，蓝色是手臂的真实角度。把刚度调大，两条线就慢慢贴到一起。',
        one: '电机角 ≠ 连杆角，中间差的就是弹簧的扭转；自由度翻倍。', next: '方程写全了，拿它来干什么？',
        ex: { q: R`\(K=10\,000\) N·m/rad，\(J_L=4\) kg·m²，重力矩 80 N·m，手臂长 1 m。求锁住电机时的固有频率，以及末端下垂多少。`, s: [R`\(\omega_0=\sqrt{10000/4}=50\) rad/s \(=7.96\) Hz`, R`扭转角 \(80/10000=0.008\) rad`, R`末端：\(1\times0.008=8\) mm`], a: '约 8 Hz；下垂 8 mm，电机编码器一点也看不见' },
        hard: R`电机不锁时（两个惯量都能动，忽略摩擦和外力矩），两式相减：\[\ddot\theta-\ddot q=-K\Big(\frac1J+\frac1{J_L}\Big)(\theta-q)\]所以 \(\omega=\sqrt{K(1/J+1/J_L)}\)。上例取 \(J=1\)：\(\sqrt{10^4\times1.25}=111.8\) rad/s \(=17.8\) Hz，比锁住时高。`,
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'K', label: R`刚度 \(K\)`, min: .5, max: 20, step: .5, val: 1, unit: ' kN·m/rad' }, { k: 'T', label: '转动用时', min: .2, max: 1.5, step: .1, val: .4, unit: ' s' }],
        draw(g, s, t) {
          const JL = 4, K = s.K * 1000, F = rad(70), th = u => quin(u - .3, s.T).map(x => F * x), S = B.memo(s, 'S', [s.K, s.T], () => B.sim((x, u) => { const r = th(u); return [x[1], (K * (r[0] - x[0]) + 2 * .03 * Math.sqrt(K * JL) * (r[1] - x[1])) / JL]; }, [0, 0], 3, .001, 8)), u = t % 3.6, z = B.at(S, u).x[0], m = th(u)[0], A = g.panel(0, 0, .48, 1, { x: [-.5, 2.1], y: [-.7, 2.3], free: false, title: '从上往下看' }), e = a => [Math.cos(a), Math.sin(a)]; A.line(0, 0, ...scale(e(z), 1.9), { c: 'blue', w: 15, a: .85 }); A.dot(...scale(e(z), 1.9), { r: 12, c: 'purple', ring: 'white' }); A.circle(0, 0, .3, { c: 'gray', w: 6 }); A.line(...scale(e(m), .3), ...scale(e(m), 1.25), { c: 'orange', w: 5 }); A.text(...scale(e(m), 1.25), '电机角', { c: 'orange', bold: 1, fs: 13, dx: -34, dy: -8 }); A.text(...scale(e(z), 1.6), '手臂', { c: 'blue', bold: 1, fs: 13, dx: 34, dy: 14 });
          B.plot(g, [.5, 0, 1, 1], { title: '角度 / °', x: [0, 3], y: [0, 100], xt: [0, 1, 2, 3], yt: [0, 25, 50, 75, 100], xl: 't / s', now: u, legend: [['电机', 'orange'], ['手臂', 'blue']], series: [{ f: x => deg(th(x)[0]), c: 'orange', to: u }, { pts: S.map(r => [r.t, deg(r.x[0])]), c: 'blue', to: u, w: 3 }] }); s.mx = Math.max(...S.map(r => Math.abs(r.x[0] - th(r.t)[0]))); s.o = Math.sqrt(K / JL);
        },
        info: s => s.o ? `固有频率 <b>${fmt(s.o / 2 / PI, 1)}</b> Hz；两角最大相差 ${fmt(deg(s.mx), 1)}°` : ''
      },
      {
        sec: 'D 用起来', title: '正动力学与逆动力学',
        g: { q: '用准确的模型算出一段动作需要的力矩，然后闭着眼睛按这组力矩开电机（不看角度）。实际负载比模型重了 5%。结果？', o: ['末端一直只偏大约 5%', '误差越滚越大，动作走样', '没影响，惯性会自动补上'], a: 1, why: '误差会改变姿势，姿势一变，重力和惯性又跟着变，误差越滚越大。所以逆动力学只能当"先手"，还得靠反馈收尾（第 13 章）。' },
        why: ['同一个方程可以往两个方向用，考试常要你说清用途。', '仿真器用正动力学；控制器和选电机用逆动力学。', '日常：知道踩多深油门，问车会多快，是"正"；想要这么快，问踩多深，是"逆"｜工业现场：数字孪生里两个都要'],
        q: '运动方程可以拿来做哪两件事？',
        body: R`<table><tr><th></th><th>正动力学 direkte Dynamik</th><th>逆动力学 inverse Dynamik</th></tr><tr><td>已知</td><td>\(\boldsymbol\tau,\ \mathbf q,\ \dot{\mathbf q}\)</td><td>\(\mathbf q,\ \dot{\mathbf q},\ \ddot{\mathbf q}\)</td></tr><tr><td>求</td><td>\(\ddot{\mathbf q}=\mathbf M^{-1}(\boldsymbol\tau-\mathbf h)\)，再积分</td><td>\(\boldsymbol\tau=\mathbf M\ddot{\mathbf q}+\mathbf h\)</td></tr><tr><td>要解什么</td><td>线性方程组 + 微分方程</td><td>代入即可，递推一趟</td></tr><tr><td>用途</td><td>仿真</td><td>前馈、计算力矩控制、选电机</td></tr></table>画面把两者接成一圈：由期望动作（灰）算力矩，再把力矩送进"真实"机器人仿真（蓝）。模型准确时两者重合。`,
        bodyS: '菜谱是"逆"：想要这盘菜，倒推该放多少盐。尝一口是"正"：放了这么多盐，结果会怎样。<br>灰色手臂是想要的动作，蓝色手臂只按菜谱出力、不看结果。负载偏差为 0 时两者重合；<b>稍微重一点点</b>，蓝色手臂就跑丢了。',
        one: '正：力矩 → 运动（仿真）；逆：运动 → 力矩（控制、选型）。', next: '正动力学要"再积分"，电脑怎么一步步积？',
        mis: '名字里的"正/逆"和正逆运动学无关——运动学只谈几何，动力学才牵涉力。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'er', label: '真实负载比模型重', min: 0, max: 20, step: 1, val: 5, fmt: v => v + '%' }],
        draw(g, s, t) {
          const T = 2, q0 = [rad(10), rad(10)], dq = [rad(60), rad(80)], des = u => { const z = quin(u, T); return [add(q0, scale(dq, z[0])), scale(dq, z[1]), scale(dq, z[2])]; }, tau = u => { const [q, w, a] = des(u), d = B.dyn2(q, w); return add(add(mul(d.M, a), d.c), d.g); }, S = B.memo(s, 'S', s.er, () => { const P = Object.assign({}, B.P, { m2: 1 + s.er / 100 }); return B.sim((x, u) => [x[2], x[3], ...B.acc2([x[0], x[1]], [x[2], x[3]], tau(u), P)], [...q0, 0, 0], T, .005, 4); }), u = s.locked ? 0 : Math.min(t % 3.4, T), z = B.at(S, u).x, A = g.panel(0, 0, .5, 1, { x: [-1.7, 2.1], y: [-2.1, 2.1], free: false }), p = B.fk([z[0], z[1]], [1, 1]), pd = B.fk(des(u)[0], [1, 1]); B.base2(A, 0, 0, { w: .24 }); B.arm2(A, pd, { c: 'gray', a: .45, w: 13, tip: false }); if (!s.locked) { const tr = S.filter(r => r.t <= u).map(r => B.fk([r.x[0], r.x[1]], [1, 1])[2]); if (tr.length > 1) A.path(tr, { c: 'red', w: 2 }); B.arm2(A, p, { w: 9 }); } A.text(-1.6, 1.95, '灰：期望　蓝：只按力矩走', { fs: 13, align: 'left', c: 'mut' });
          B.plot(g, [.52, 0, 1, 1], { title: '逆动力学算出的力矩 / N·m', x: [0, T], y: [-20, 40], xt: [0, .5, 1, 1.5, 2], yt: [-20, -10, 0, 10, 20, 30, 40], xl: 't / s', now: u, legend: [['关节 1', 'orange'], ['关节 2', 'green']], series: [{ f: x => tau(x)[0], c: 'orange' }, { f: x => tau(x)[1], c: 'green' }] }); s.o = norm(sub(p[2], pd[2]));
        },
        info: s => s.o != null && !s.locked ? `此刻末端偏差 <b>${fmt(100 * s.o, 1)}</b> cm` : ''
      },
      {
        sec: 'D 用起来', title: '数值积分：一小步一小步走',
        g: { q: '没有摩擦的单摆，用最简单的方法（每步按当前速度往前走一小步）仿真 10 秒。总能量会？', o: ['保持不变', '慢慢减小', '越来越大'], a: 2, why: '每一步都沿切线往外冲一点，小圆就越画越大。能量是算法"造"出来的，不是物理。步长 0.01 s 走 10 s，能量能涨到两倍。' },
        why: ['正动力学只给出此刻的加速度。要得到整段运动，得把它积起来。', '用什么算法、步长取多大，直接决定仿真结果可不可信。', '日常：蒙着眼照着记忆里的路线一步步往前走｜工业现场：仿真软件里要选积分器和步长，柔性关节尤其挑剔'],
        q: '怎样由加速度算出整段运动？',
        body: R`把位置和速度合成状态 \(\mathbf x=(\mathbf q,\dot{\mathbf q})\)：\[\dot{\mathbf x}=\mathbf f(\mathbf x)=\begin{bmatrix}\dot{\mathbf q}\\\mathbf M^{-1}(\boldsymbol\tau-\mathbf h)\end{bmatrix}\]<ul><li><b>显式 Euler</b>：\(\mathbf x_{k+1}=\mathbf x_k+h\,\mathbf f(\mathbf x_k)\)，\(h\) 是步长；简单，误差与 \(h\) 成正比</li><li><b>Runge–Kutta 4 阶（RK4）</b>：每步试探 4 个斜率再加权平均，误差与 \(h^4\) 成正比</li></ul>步长要远小于系统最快的振动周期：关节越硬，固有频率越高，步长越要小。又快又慢的运动混在一起的方程叫<b>刚性方程</b>（steife Differentialgleichung）。`,
        bodyS: '蒙着眼沿操场跑道走，每次只知道脚下的方向。步子迈大了，弯道上就会<b>冲出跑道</b>；步子小一点，或者每步先试探几下再决定，就能贴着走。<br>红色摆用笨办法，蓝色摆每步试探 4 次。看红色的摆幅怎样自己变大。',
        one: 'Euler 简单但会凭空造能量；RK4 每步多算几次，准得多。', next: '最后把整章用起来：给一段动作，选一台电机。',
        hard: R`RK4：\(\mathbf k_1=\mathbf f(\mathbf x)\)，\(\mathbf k_2=\mathbf f(\mathbf x+\tfrac h2\mathbf k_1)\)，\(\mathbf k_3=\mathbf f(\mathbf x+\tfrac h2\mathbf k_2)\)，\(\mathbf k_4=\mathbf f(\mathbf x+h\mathbf k_3)\)，\[\mathbf x_{k+1}=\mathbf x_k+\frac h6(\mathbf k_1+2\mathbf k_2+2\mathbf k_3+\mathbf k_4)\]`,
        ex: { q: R`单摆 \(\ddot q=-9.81\sin q\)，\(q_0=90^\circ=1.571\)，静止，\(h=0.1\) s。用显式 Euler 走两步。`, s: [R`第 1 步：\(q=1.571+0.1\times0=1.571\)，\(\dot q=0-0.1\times9.81=-0.981\)`, R`第 2 步：\(q=1.571-0.0981=1.473\)，\(\dot q=-0.981-0.981=-1.962\)`], a: R`\(q=1.473\) rad（84.4°），\(\dot q=-1.962\) rad/s。第 1 步里角度完全没动，这就是误差的来源` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'h', label: R`步长 \(h\)`, min: .005, max: .06, step: .005, val: .02, fmt: v => fmt(1000 * v, 0) + ' ms' }],
        draw(g, s, t) {
          const f = x => [x[1], -G * Math.sin(x[0])], T = 12, En = x => (.5 * x[1] ** 2 + G * (1 - Math.cos(x[0]))) / (G * .5), S = B.memo(s, 'S', s.h, () => { let e = [rad(60), 0], r = e.slice(); const o = [[0, e, r]]; for (let k = 1; k <= Math.round(T / s.h); k++) { e = add(e, scale(f(e), s.h)); r = rk4(f, r, s.h); o.push([k * s.h, e, r]); } return o; }), u = s.locked ? 0 : t % T, z = S[Math.min(S.length - 1, Math.floor(u / s.h))], A = g.panel(0, 0, .46, 1, { x: [-1.35, 1.35], y: [-1.6, 1.4], free: false }); A.circle(0, 0, 1, { c: 'grid', w: 1.5, dash: true }); [[z[2][0], 'blue'], [z[1][0], 'red']].forEach(([q, c]) => { const p = [Math.sin(q), -Math.cos(q)]; A.line(0, 0, ...p, { c, w: 4 }); A.dot(...p, { r: 12, c, ring: 'white' }); }); A.dot(0, 0, { r: 6, c: 'gray' });
          const m = Math.max(2, Math.min(6, Math.ceil(Math.max(...S.map(r => En(r[1])))))); B.plot(g, [.48, 0, 1, 1], { title: '总能量 ÷ 开始时', x: [0, T], y: [0, m], xt: [0, 4, 8, 12], yt: range(m + 1, k => k), xl: 't / s', now: u, legend: [['Euler', 'red'], ['RK4', 'blue']], series: s.locked ? [] : [{ pts: S.map(r => [r[0], En(r[1])]), c: 'red', to: u, w: 3 }, { pts: S.map(r => [r[0], En(r[2])]), c: 'blue', to: u, w: 3 }] }); s.o = [En(z[1]), En(z[2])];
        },
        info: s => s.o && !s.locked ? `Euler <b>${fmt(s.o[0])}</b> 倍，RK4 ${fmt(s.o[1], 4)} 倍` : ''
      },
      {
        sec: 'D 用起来', title: '给一段动作，选一台电机',
        why: ['整章的零件到齐了：惯量、减速比、摩擦、逆动力学、发热。', '选小了会过热停机，选大了又贵又重，还拖累前面的关节。', '日常：买车看两个数，能不能超车（峰值）和能不能长途（持续）｜工业现场：选型软件做的就是这四项检查'],
        q: '怎样判断一台电机够不够用？',
        body: R`用逆动力学算出一个周期里的 \(\tau_M(t)\)，查四条：<ol><li>最高转速：\(i\,\dot q_{\max}\) 在特性线以下</li><li><b>峰值</b>：\(\max|\tau_M|\le\) 峰值转矩</li><li><b>均方根</b>：\(\tau_{\mathrm{RMS}}\le\) 持续转矩\[\tau_{\mathrm{RMS}}=\sqrt{\frac1T\int_0^T\tau_M^2\,dt}=\sqrt{\frac{\sum\tau_j^2t_j}{\sum t_j}}\]</li><li>惯量比 \(J_L/(i^2J_M)\) 别太悬殊</li></ol>为什么用平方：发热 \(RI^2\) 正比于 \(\tau_M^2\)。停顿时间算进 \(T\)，因为它在散热。`,
        bodyS: '短跑冲刺看你<b>最猛能多猛</b>，一天的活儿看你<b>平均多累</b>。电机也查这两样，只是"累"要按力气的平方算，因为热是这样攒的。<br>右图两个点都要待在自己的区域：红点（最猛的一刻）在黄区内，绿点（折合的持续负担）在绿区内。',
        one: '峰值管"够不够猛"，均方根管"会不会过热"。', next: '关节这边齐了。如果只关心末端，方程能不能直接在工作空间里写？',
        ex: { q: R`水平关节 1 s 转 90°，梯形速度，加减速各 0.25 s，再停 0.5 s。\(J_L=4\)，\(i=100\)，\(J_M=10^{-4}\)，摩擦 6 N·m。求电机的最高转速、峰值和均方根转矩。`, s: [R`\(\dot q_{\max}=1.571/(1-0.25)=2.094\)，电机 209 rad/s`, R`\(\ddot q=2.094/0.25=8.38\)；总惯量 \(4+1=5\)，惯性力矩 41.9`, R`电机转矩：加速 \((41.9+6)/100=0.479\)，匀速 0.06，减速 \((6-41.9)/100=-0.359\)`, R`\(\sqrt{(0.479^2\cdot0.25+0.06^2\cdot0.5+0.359^2\cdot0.25)/1.5}\)`], a: '209 rad/s，峰值 0.479 N·m，均方根 0.247 N·m；本章的电机（持续 0.4，峰值 1.2）够用' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'T', label: '转 90° 用时', min: .4, max: 1.6, step: .1, val: 1, unit: ' s' }, { k: 'JL', label: '负载惯量', min: 1, max: 12, step: 1, val: 4, unit: ' kg·m²' }],
        draw(g, s, t) {
          const d = duty(s.JL, s.T), C = s.T + .5, u = t % C, W = x => x < d.ta ? x / d.ta : x < s.T - d.ta ? 1 : x < s.T ? (s.T - x) / d.ta : 0, xt = [0, .5, 1, 1.5, 2].filter(v => v <= C), M = Math.max(1.4, Math.ceil(d.t[0] * 2.5) / 2); B.plot(g, [0, 0, .46, .49], { title: '关节转速 / rad/s', x: [0, C], y: [0, 6], xt, yt: [0, 2, 4, 6], now: u, series: [{ f: x => d.w * W(x), c: 'blue', w: 3 }] }); B.plot(g, [0, .51, .46, 1], { title: '电机转矩 / N·m（绿虚线：均方根）', x: [0, C], y: [-M, M], xt, yt: [-1, 0, 1], xl: 't / s', now: u, series: [{ pts: [[0, 0], [0, d.t[0]], [d.ta, d.t[0]], [d.ta, d.t[1]], [s.T - d.ta, d.t[1]], [s.T - d.ta, d.t[2]], [s.T, d.t[2]], [s.T, 0], [C, 0]], c: 'orange', w: 3 }, { f: () => d.rms, c: 'green', dash: true, w: 2 }] });
          const P = B.plot(g, [.48, 0, 1, 1], { title: '放进电机的特性图', x: [0, Math.max(1.5, M)], y: [0, 620], xt: [0, .4, .8, 1.2], xn: ['0', '0.4', '0.8', '1.2'], yt: [0, 200, 400, 600], xl: '转矩 / N·m', series: [] }); P.poly([[0, 0], [.4, 0], [.4, line(.4)], [0, line(0)]], { fill: 'green', fa: .18, c: 'green', a: .4 }); P.poly([[.4, 0], [1.2, 0], [1.2, line(1.2)], [.4, line(.4)]], { fill: 'gold', fa: .16, c: 'gold', a: .4 }); P.dot(d.t[0], d.wM, { r: 8, c: 'red', ring: 'white' }); P.text(d.t[0], d.wM, '峰值', { c: 'red', bold: 1, dy: -18 }); P.dot(d.rms, d.av, { r: 8, c: 'green', ring: 'white' }); P.text(d.rms, d.av, '折合持续', { c: 'green', bold: 1, dy: 20, dx: 22 }); P.text(0, 600, '转速 / rad/s', { c: 'mut', fs: 12, align: 'left', dx: 8 }); s.o = [d, d.t[0] <= MO.pk && d.wM <= line(d.t[0]), d.rms <= MO.dau];
        },
        info: s => s.o ? `峰值 ${fmt(s.o[0].t[0])} N·m：${s.o[1] ? '通过' : '<b>超了</b>'}；均方根 ${fmt(s.o[0].rms)} N·m：${s.o[2] ? '通过' : '<b>会过热</b>'}` : ''
      }
    ],
    quiz: [
      { q: '电机转矩保持不变、转速加倍，线圈的发热功率？', o: ['变成 4 倍', '加倍', '基本不变', '减半'], a: 2, e: R`发热是 \(RI^2\)，电流只由转矩决定（\(\tau=kI\)）。转速加倍增加的是反电动势和机械功率。` },
      { q: R`把减速比从 50 换成 100，转子的折算惯量变成原来的？`, o: ['4 倍', '2 倍', '一半', '不变'], a: 0, e: R`折算惯量是 \(i^2J_M\)，\(i\) 加倍，平方变 4 倍。` },
      { q: '一台大减速比的机器人，下列哪句话对？', o: ['转子惯量小，可以从方程里删掉', '各关节的动力学耦合相对变弱', '连杆惯量随姿势的变化更明显', '摩擦可以忽略'], a: 1, e: '对角线加上很大的常数，非对角的耦合项相比之下就小了，姿势变化也被冲淡。摩擦通常反而更大。' },
      { q: '下面哪项任务用的是正动力学？', o: ['给计算力矩控制器算出指令力矩', '按一段给定动作来选电机', '算保持静止需要多大力矩', '仿真松开电机后手臂怎么掉'], a: 3, e: '已知力矩（这里为 0）求运动，就是正动力学。另外三个都是已知运动求力矩。' },
      { q: '柔性关节机器人，只有电机侧编码器。手臂在重力下静止，由编码器算出的末端位置会？', o: ['完全准确，静止时不会有扭转', '有误差，弹簧扭转没测到', '有误差，但只在运动时才出现', '缺信息，根本没法算'], a: 1, e: '静止时弹簧仍要传递重力矩，扭转角 = 力矩 ÷ 刚度，编码器装在弹簧之前，看不见它。' },
      { q: '电机的均方根转矩要和哪个数比较？', o: ['堵转转矩', '峰值转矩', '持续转矩', '空载转矩'], a: 2, e: '均方根代表平均发热，对应能长期承受的持续转矩。峰值转矩和最猛的那一刻比较。' }
    ],
    drills: [
      { q: R`电机：\(U=24\) V，\(R=0.8\) Ω，\(k=0.05\) N·m/A。求空载转速、堵转转矩；负载 0.3 N·m 时的电流、转速、效率。`, en: R`Motor: \(U=24\) V, \(R=0.8\) Ω, \(k=0.05\) N·m/A. Compute the no-load speed and the stall torque; for a load of 0.3 N·m compute the current, speed and efficiency.`, de: R`Motor: \(U=24\) V, \(R=0.8\) Ω, \(k=0.05\) N·m/A. Berechnen Sie Leerlaufdrehzahl und Anhaltemoment sowie für eine Last von 0,3 N·m Strom, Drehzahl und Wirkungsgrad.`, s: [R`空载 \(24/0.05=480\) rad/s；堵转 \(0.05\times24/0.8=1.5\) N·m`, R`\(I=0.3/0.05=6\) A`, R`\(\omega=(24-0.8\times6)/0.05=384\) rad/s`, R`\(\eta=0.3\times384/(24\times6)=115.2/144\)`], a: '480 rad/s，1.5 N·m；6 A，384 rad/s，80%' },
      { q: R`\(J_M=2\times10^{-4}\)，\(i=80\)，\(J_L=2.5\) kg·m²，电机给 0.5 N·m，关节摩擦 4 N·m，水平关节。求加速度；若不计摩擦，最佳减速比是多少？`, en: R`\(J_M=2\times10^{-4}\), \(i=80\), \(J_L=2.5\) kg·m², the motor delivers 0.5 N·m, joint friction is 4 N·m, horizontal joint. Compute the acceleration. Neglecting friction, what is the optimal gear ratio?`, de: R`\(J_M=2\times10^{-4}\), \(i=80\), \(J_L=2.5\) kg·m², Motormoment 0,5 N·m, Gelenkreibung 4 N·m, horizontales Gelenk. Berechnen Sie die Beschleunigung. Wie groß ist ohne Reibung die optimale Getriebeübersetzung?`, s: [R`折算惯量 \(6400\times2\times10^{-4}=1.28\)`, R`\(\ddot q=(80\times0.5-4)/(2.5+1.28)=36/3.78\)`, R`\(i^*=\sqrt{2.5/(2\times10^{-4})}\)`], a: R`9.52 rad/s²；\(i^*\approx112\)` },
      { q: R`水平关节 1.2 s 转 180°，加减速各 0.3 s，之后停 0.3 s。\(J_L=2.4\)，\(i=100\)，\(J_M=10^{-4}\)，摩擦 5 N·m。求电机最高转速、峰值和均方根转矩。`, en: R`A horizontal joint turns by 180° in 1.2 s, with 0.3 s each for acceleration and deceleration, followed by a pause of 0.3 s. \(J_L=2.4\), \(i=100\), \(J_M=10^{-4}\), friction 5 N·m. Compute the maximum motor speed, the peak torque and the RMS torque.`, de: R`Ein horizontales Gelenk dreht in 1,2 s um 180°, Beschleunigungs- und Bremsphase je 0,3 s, danach 0,3 s Pause. \(J_L=2.4\), \(i=100\), \(J_M=10^{-4}\), Reibung 5 N·m. Berechnen Sie die maximale Motordrehzahl, das Spitzenmoment und das effektive (RMS-)Moment.`, s: [R`\(\dot q_{\max}=3.142/0.9=3.491\)，电机 349 rad/s`, R`\(\ddot q=11.64\)，总惯量 3.4，惯性力矩 39.6 N·m`, R`转矩：0.446 / 0.05 / −0.346 N·m，各 0.3 / 0.6 / 0.3 s`, R`\(\sqrt{(0.446^2\cdot0.3+0.05^2\cdot0.6+0.346^2\cdot0.3)/1.5}\)`], a: '349 rad/s（约 3330 r/min），峰值 0.446，均方根 0.254 N·m' },
      { q: R`柔性关节 \(K=15\,000\) N·m/rad，\(J_L=6\) kg·m²，重力矩 90 N·m，臂长 0.8 m。求锁住电机时的固有频率和末端静态下垂；怎样让机器人自己发现这段下垂？`, en: R`Flexible joint with \(K=15\,000\) N·m/rad, \(J_L=6\) kg·m², gravity torque 90 N·m, arm length 0.8 m. Compute the natural frequency with the motor locked and the static sag at the tip. How could the robot detect this sag by itself?`, de: R`Elastisches Gelenk mit \(K=15\,000\) N·m/rad, \(J_L=6\) kg·m², Gewichtsmoment 90 N·m, Armlänge 0,8 m. Berechnen Sie die Eigenfrequenz bei festgehaltenem Motor und die statische Absenkung an der Armspitze. Wie kann der Roboter diese Absenkung selbst erkennen?`, s: [R`\(\omega_0=\sqrt{15000/6}=50\) rad/s \(=7.96\) Hz`, R`扭转 \(90/15000=0.006\) rad，末端 \(0.8\times0.006=4.8\) mm`, '电机编码器在弹簧之前，看不见；需要连杆侧编码器，或用力矩传感器 / 模型算出力矩再除以 K'], a: '约 8 Hz；4.8 mm；加连杆侧编码器，或由力矩 ÷ 刚度推算' }
    ],
    summary: [
      { t: '电机', d: '力矩靠电流，转速顶电压', f: R`\tau_M=kI,\ \ U=RI+k\omega` },
      { t: '减速器', d: '转速换力矩', f: R`\dot q=\dot\theta_M/i,\ \ \tau=\eta i\tau_M` },
      { t: '折算惯量', d: '转子放大 i² 倍；最佳时与负载相等', f: R`i^*=\sqrt{J_L/J_M}` },
      { t: '整机', d: '转子加对角线，摩擦加左边', f: R`(\mathbf M+\mathrm{diag}(i^2J_M))\ddot{\mathbf q}+\mathbf h+\boldsymbol\tau_F=\boldsymbol\tau` },
      { t: '柔性关节', d: '电机角和连杆角之间有弹簧', f: R`\boldsymbol\tau_{\text{弹簧}}=\mathbf K(\boldsymbol\theta-\mathbf q)` },
      { t: '选电机', d: '查转速、峰值、均方根、惯量比', f: R`\tau_{\mathrm{RMS}}=\sqrt{\tfrac{\sum\tau_j^2t_j}{\sum t_j}}` }
    ],
    read: [
      { b: 'mr', s: '第 8 章 8.9 节', t: '读驱动、减速传动和摩擦怎样进运动方程。' },
      { b: 'sic', s: '第 5 章 Actuators and Sensors', t: '读电机模型和减速器。' }
    ]
  });
})();
