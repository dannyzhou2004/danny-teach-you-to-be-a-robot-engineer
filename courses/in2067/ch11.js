/* IN2067 第 11 章：位置控制。二阶系统 → P、PD、PID → 三阶稳定性（Routh）→ 计算力矩、Lyapunov → 采样、饱和、调参 */
(function () {
  const { fmt, seg, rad, add, sub, scale, lerp, clamp, norm } = LA, PI = Math.PI, L = LIB_in2067, deg = L.deg, D = LA.deg, G = 9.81;
  const c = Math.cos, sn = Math.sin, la = [.5, .4], ROD = { l1: .5, l2: .4, r1: .25, r2: .2, m1: 3, m2: 2, I1: 3 * .25 / 12, I2: 2 * .16 / 12, g: G }, I1 = .48, MG = 11.772;
  const at = (P, x) => P[Math.min(P.length - 1, Math.max(0, Math.round(x / (P[1][0] - P[0][0]))))];
  /* s³+a s²+b s+c 的三个根 [[实,虚],…] */
  const roots3 = (a, b, k) => { const f = s => ((s + a) * s + b) * s + k; let lo = -(1 + Math.max(Math.abs(a), Math.abs(b), Math.abs(k))), hi = -lo; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; f(m) > 0 ? hi = m : lo = m; } const r = (lo + hi) / 2, p = a + r, q = b + r * p, d = p * p / 4 - q; return [[r, 0], ...(d >= 0 ? [[-p / 2 + Math.sqrt(d), 0], [-p / 2 - Math.sqrt(d), 0]] : [[-p / 2, Math.sqrt(-d)], [-p / 2, -Math.sqrt(-d)]])]; };
  /* 单关节仿真：ctl(t,q,w,z) → 力矩；z 为误差积分 */
  const sim1 = o => { const h = o.h || .002, T = o.T || 5, n = Math.round(.02 / h), P = []; let q = o.q0 || 0, w = 0, z = 0; for (let i = 0; i <= T / h; i++) { const t = i * h, qd = o.qd(t), e = qd - q, r = o.ctl(t, q, w, z, e); let u = r; if (o.lim) u = clamp(r, -o.lim, o.lim); if (i % n === 0) P.push([t, q, w, u, e, z]); if (!(o.aw && u !== r && e * r > 0)) z += e * h; w += (u - (o.G == null ? MG : o.G) * c(q) - (o.b || 0) * w + (o.d ? o.d(t) : 0)) / I1 * h; q += w * h; if (Math.abs(q) > 50) break; } return P; };
  /* 单位质量小车在轨道上，s 坐标 x */
  const cart = (g, x, y, col, lab) => { g.rect(x - .16, y, .32, .2, { fill: col, c: col, fa: .5, r: 4 }); g.dot(x - .09, y - .02, { r: 5, c: 'ink' }); g.dot(x + .09, y - .02, { r: 5, c: 'ink' }); if (lab) g.text(x, y + .1, lab, { bold: 1, fs: 12, bg: false }); };

  RCI.chapter(11, {
    title: '位置控制与 PID', en: 'Position Control',
    intro: { need: '第 10 章的动力学方程和轨迹；会解一元二次方程。虚数会在用到时解释。', goals: ['由阻尼比和固有频率判断响应会不会振荡、多快', '为单关节设计 P、PD、PID 增益，并算出稳态误差', '用 Routh 判据分析积分增益和稳定性的关系', '写出单关节和多关节的计算力矩控制律，推导误差方程', '用能量（Lyapunov）解释 PD + 重力补偿为什么一定收敛', '说明采样太慢、积分饱和的后果，并按步骤调参'] },
    steps: [
      {
        sec: 'A 反馈与振动', title: '开环盲走，闭环边看边改',
        why: ['模型再好也有误差，照着模型算的力矩直接输出，会越走越偏。', '反馈就是不断测量、不断纠正。', '日常：闭眼走直线会歪，睁眼就不会｜工业现场：每个关节都装编码器，每秒上千次把实际角度送回控制器'],
        q: '已经会算力矩了，直接发给电机不就行了？',
        body: R`<b>开环</b>（open loop）：按模型算好 \(\boldsymbol\tau\)，直接输出，不看结果。模型差一点、碰一下，误差就无人纠正。<br><b>闭环</b>（closed loop）：传感器测出 \(q,\dot q\)，算<b>误差</b>\[e=q_d-q,\qquad\dot e=\dot q_d-\dot q\]再由误差决定力矩。\(q_d\) 是上一章的轨迹给的目标。<br>控制器设计要回答三个问题：<b>稳不稳</b>（误差会不会越来越大）、<b>快不快</b>、<b>准不准</b>（最后还剩多少误差）。稳是前提，不稳就谈不上后两个。`,
        bodyS: '倒车入库：先背好"打几圈方向、退几米"，然后<b>闭眼照做</b>，八成会撞；<b>看着后视镜</b>边退边修，差一点也能停正。<br>橙色手臂闭着眼，蓝色手臂看着镜子。中途两个都被推一下，看谁能回来。',
        one: '反馈 = 测误差，再用误差纠正。', next: '用误差去纠正，手臂会怎样回到目标？先看最简单的振动。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'er', label: '模型质量误差（%）', min: -20, max: 20, step: 1, val: 8 }, { k: 'd', label: '推一下的力矩', min: 0, max: 10, step: 1, val: 5 }],
        draw(g, s, t) {
          const Tm = 6, qd = x => { const a = rad(-60), b = rad(35), u = clamp(x / 2, 0, 1); return a + (b - a) * (3 * u * u - 2 * u ** 3); }, dq = x => x < 2 ? rad(95) * (6 * x / 4 - 6 * x * x / 8) : 0, dd = x => x < 2 ? rad(95) * (6 / 4 - 12 * x / 8) : 0, key = s.er + '|' + s.d; if (s.key !== key) { s.key = key; const k = 1 + s.er / 100, ff = x => k * (I1 * dd(x) + MG * c(qd(x))), d = x => x > 3 && x < 3.15 ? s.d : 0, o = { T: Tm, qd, q0: rad(-60), d }; s.A = sim1({ ...o, ctl: x => ff(x) }); s.B = sim1({ ...o, ctl: (x, q, w, z, e) => ff(x) + 60 * e + 10 * (dq(x) - w) }); }
          const u = t % 7, a = at(s.A, u), b = at(s.B, u), p = g.panel(0, 0, 1, .52, { x: [-1.7, 1.7], y: [-.72, .72], free: false, frame: false }); [[-.75, a, 'orange', '开环'], [.75, b, 'blue', '闭环']].forEach(([x, r, k, n]) => { L.arm(p, [qd(u)], [.6], { x, c: 'gray', w: 7, a: .35 }); L.arm(p, [r[1]], [.6], { x, c: k, w: 14, base: false }); p.text(x - .3, .5, n, { c: k, bold: 1, fs: 16 }); if (u > 3 && u < 3.5) p.text(x, -.55, '推', { c: 'red', bold: 1, fs: 16 }); });
          const z = L.scope(g, 0, .56, 1, 1, { title: '角度（°）；灰粗线：目标，橙：开环，蓝：闭环', x: [0, Tm], y: [-100, 130], xt: [1, 2, 3, 4, 5], yt: [-60, 0, 60], xl: 't', cs: [{ P: s.B.map(r => [r[0], D(qd(r[0]))]), c: 'gray', w: 8, a: .35 }, { P: s.A.map(r => [r[0], D(r[1])]), c: 'orange', w: 3 }, { P: s.B.map(r => [r[0], D(r[1])]), c: 'blue', w: 3 }] }); z.line(Math.min(u, Tm), -100, Math.min(u, Tm), 130, { c: 'purple', dash: true }); s.e = [D(a[1] - qd(u)), D(b[1] - qd(u))];
        },
        info: s => s.e ? `现在的误差：开环 <b class="no">${Math.abs(s.e[0]) > 180 ? '完全失控' : fmt(s.e[0], 1) + '°'}</b>，闭环 <b class="ok">${fmt(s.e[1], 1)}°</b>` : ''
      },
      {
        sec: 'A 反馈与振动', title: '质量、弹簧、阻尼',
        q: '拉开一个弹簧小车再松手，它会怎样回到原位？',
        why: ['加了反馈的关节，方程和弹簧小车一模一样。', '看懂小车，就看懂了所有 PD 控制器。', '日常：关门器调得好，门缓缓合上；调不好就哐当一声或者关不上｜工业现场：伺服驱动器的调试界面，参数就叫阻尼和刚度'],
        body: R`弹簧拉回（刚度 \(k\)），阻尼器拖住（系数 \(b\)）：\[m\ddot x+b\dot x+kx=0\]两个组合量决定一切：\[\omega_n=\sqrt{\frac km},\qquad\zeta=\frac{b}{2\sqrt{km}}\]<b>固有频率</b> \(\omega_n\)（rad/s）管<b>快慢</b>；<b>阻尼比</b> \(\zeta\)（damping ratio）管<b>样子</b>：<br>· \(\zeta<1\) <b>欠阻尼</b>：冲过头，来回振荡；<br>· \(\zeta=1\) <b>临界阻尼</b>：不冲过头，而且最快；<br>· \(\zeta>1\) <b>过阻尼</b>：不冲过头，但慢吞吞；<br>· \(\zeta=0\)：一直振荡，不停。`,
        bodyS: '弹簧门：没有油的，来回摆好几下；油太稠的，半天关不上；调得刚好的，<b>一次到位，又快又不撞</b>。<br>拖动阻尼旋钮，从左到右体会三种样子，再把弹簧调硬，看它整体变快。',
        one: R`\(\omega_n\) 管快慢，\(\zeta\) 管会不会振荡；\(\zeta=1\) 最合适。`, next: '不画曲线，能不能直接从方程看出会不会振荡？',
        ex: { q: R`\(m=1,\ b=4,\ k=25\)。求 \(\omega_n,\ \zeta\)；阻尼调到多少才是临界？`, s: [R`\(\omega_n=\sqrt{25}=5\) rad/s`, R`\(\zeta=4/(2\sqrt{25})=0.4\)`, R`临界：\(b=2\sqrt{km}=10\)`], a: R`\(5\) rad/s，\(0.4\)（会振荡），临界需 \(b=10\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'm', label: '质量 m', min: .5, max: 4, step: .1, val: 1 }, { k: 'b', label: '阻尼 b', min: 0, max: 30, step: .5, val: 3 }, { k: 'k', label: '弹簧 k', min: 5, max: 100, step: 1, val: 25 }],
        draw(g, s, t) {
          const Tm = 4, key = [s.m, s.b, s.k].join(); if (s.key !== key) { s.key = key; const run = b => { let x = [1, 0]; const P = []; for (let i = 0; i <= 400; i++) { P.push([i * .01, x[0]]); x = LA.rk4(y => [y[1], (-b * y[1] - s.k * y[0]) / s.m], x, .01); } return P; }; s.P = run(s.b); s.C = run(2 * Math.sqrt(s.k * s.m)); } const u = t % 5, x = at(s.P, u)[1], p = g.panel(0, 0, 1, .42, { x: [-2.6, 2.2], y: [-.35, 1.1], frame: false }); p.line(-2.3, -.05, 2.1, -.05, { c: 'gray', w: 3 }); p.line(-2.3, -.05, -2.3, .8, { c: 'ink', w: 4 }); L.spring(p, -2.3, .55, x - .35, .55, { n: 9, w: 3, c: 'blue' }); const mx = -1.2 + x * .4; p.line(-2.3, .2, mx, .2, { c: 'orange', w: 3 }); p.path([[mx + .45, .33], [mx - .1, .33], [mx - .1, .07], [mx + .45, .07]], { c: 'orange', w: 3 }); p.line(mx, .1, mx, .3, { c: 'orange', w: 6 }); p.line(mx + .45, .2, x - .35, .2, { c: 'orange', w: 3 }); p.rect(x - .35, 0, .7, .72, { fill: 'teal', c: 'teal', fa: .45, r: 4 }); p.text(x, .36, 'm', { bold: 1, bg: false }); p.line(0, -.05, 0, .95, { c: 'red', dash: true }); p.text(0, .95, '平衡位置', { c: 'red', fs: 12, dy: -10 });
          const z = L.scope(g, 0, .46, 1, 1, { title: '位置随时间；蓝：现在，灰虚线：临界阻尼', x: [0, Tm], y: [-1.05, 1.15], xt: [1, 2, 3, 4], yt: [-.5, .5, 1], xl: 't', cs: [{ P: s.C, c: 'gray', dash: true }, { P: s.P, c: 'blue', w: 3.5 }] }); z.dot(Math.min(u, 4), x, { r: 6, c: 'blue' });
        },
        info(s) { const z = s.b / 2 / Math.sqrt(s.k * s.m), w = Math.sqrt(s.k / s.m); return `\\(\\omega_n\\) = <b>${fmt(w)}</b> rad/s　\\(\\zeta\\) = <b>${fmt(z)}</b>：${z < .01 ? '<span class="no">永远振荡</span>' : z < .97 ? '欠阻尼，会振荡' : z < 1.03 ? '<span class="ok">临界阻尼</span>' : '过阻尼，偏慢'}`; }
      },
      {
        sec: 'A 反馈与振动', title: '特征根：一张图看出结局',
        q: '不解微分方程，怎么判断稳不稳、振不振？',
        why: ['每换一组增益就仿真一次太慢，解一个代数方程就够了。', '稳定的定义从此变得很简单：所有根都在左半边。', '日常：看一眼体温就知道有没有发烧，不用等病发作｜工业现场：控制软件自动检查根的位置，不稳定的参数拒绝下载'],
        body: R`设 \(x=e^{st}\)，代入得<b>特征方程</b>：\[ms^2+bs+k=0,\qquad s=-\zeta\omega_n\pm\omega_n\sqrt{\zeta^2-1}\]\(\zeta<1\) 时根号里为负，根是<b>共轭复数</b> \(s=\sigma\pm j\omega\)（\(j^2=-1\)），对应的运动是 \(e^{\sigma t}\) 乘以频率 \(\omega\) 的振荡。<br>· 实部 \(\sigma\)：<b>负</b>则衰减，<b>正</b>则发散。越靠左，消失越快，约 \(4/|\sigma|\) 秒后只剩 2%；<br>· 虚部 \(\omega\)：不为 0 就振荡，越大越快。<br><b>稳定 ⇔ 所有根的实部都小于 0</b>。跟随目标时，超过目标的比例叫<b>超调</b>：\(e^{-\pi\zeta/\sqrt{1-\zeta^2}}\)，\(\zeta=0.5\) 时 16%，\(0.7\) 时 4.6%。`,
        bodyS: '一张"命运地图"：左边是安全区，右边是危险区。点落在<b>左边</b>，晃动会平息；落在<b>右边</b>，越晃越大。离中间横轴越远，晃得越快；落在横轴上就不晃。<br>拖动蓝点到处走走，特别是慢慢越过竖线那一刻。',
        one: '所有特征根都在左半平面，系统才稳定。', next: '回到关节：最简单的反馈，力矩和误差成正比，行不行？',
        ex: { q: R`\(s^2+6s+25=0\)。求根、\(\zeta\)、大约多久稳定下来。`, s: [R`\(s=-3\pm\sqrt{9-25}=-3\pm4j\)`, R`\(\omega_n=5\)，\(\zeta=6/(2\times5)=0.6\)`, R`\(4/3\approx1.3\) s`], a: '稳定，有轻微振荡，约 1.3 秒' },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true }, drag: '拖动蓝色的根',
        init(s) { s.p = [-1.5, 6]; },
        draw(g, s, t) {
          const p = g.panel(0, .04, .48, .9, { title: '根的位置（横：实部，竖：虚部）', x: [-8, 4], y: [-10, 10] }); p.clip(() => p.rect(0, -10, 4, 20, { fill: 'red', fa: .1, c: null })); p.axes({ at: [0, 0], xt: [-6, -4, -2, 2], yt: [-8, -4, 4, 8] }); p.text(-4.6, 9, '稳定', { c: 'green', bold: 1 }); p.text(2.2, 9, '发散', { c: 'red', bold: 1 }); const sg = s.p[0], w = Math.abs(s.p[1]) < .4 ? 0 : Math.abs(s.p[1]); p.dot(sg, -s.p[1], { r: 7, c: 'blue', a: .5 }); p.handle('p', s.p, { c: 'blue', min: [-7.5, 0], max: [2, 9.5] });
          const f = x => Math.exp(sg * x) * (w ? c(w * x) - sg / w * sn(w * x) : 1 - sg * x), X = LA.linspace(0, 4, 300), z = L.scope(g, .52, .04, 1, .9, { title: '对应的运动', x: [0, 4], y: [-2, 2], xt: [1, 2, 3, 4], yt: [-1, 1], xl: 't', cs: [{ P: X.map(x => [x, clamp(Math.exp(sg * x) * (w ? norm([1, sg / w]) : 1), -9, 9)]), c: 'gray', dash: true, w: 1.5 }, { P: X.map(x => [x, clamp(f(x), -9, 9)]), c: sg > .02 ? 'red' : 'blue', w: 3.5 }] }), u = t % 4.6; if (Math.abs(f(Math.min(u, 4))) < 2) z.dot(Math.min(u, 4), f(Math.min(u, 4)), { r: 6, c: 'orange' }); s.r = [sg, w];
        },
        info(s) { if (!s.r) return ''; const [a, w] = s.r, n = Math.hypot(a, w); return `s = ${fmt(a, 1)} ± ${fmt(w, 1)}j　ωₙ = ${fmt(n, 1)}，ζ = <b>${fmt(n ? -a / n : 0)}</b>　${a < -.02 ? `<b class="ok">稳定</b>，约 ${fmt(-4 / a, 1)} s 平息` : a > .02 ? '<b class="no">不稳定</b>' : '临界：一直振荡'}`; }
      },
      {
        sec: 'B 三个旋钮', title: 'P：误差多大，就推多大',
        g: { q: '只用 P 控制：力和误差成正比。没有摩擦，也没有重力，小车能停在目标处吗？', o: ['能，误差为 0 力就为 0', '不能，会一直来回振荡', '不能，会停在半路'], a: 1, why: '到达目标的那一刻，力确实是 0，可小车正处在最快的时候，直接冲了过去。P 控制就像一根拉向目标的弹簧，没有阻尼就停不下来。' },
        why: ['最自然的想法：差得越多，推得越用力。', '它提供了把手臂拉回目标的力，是控制器的主力。', '日常：赶公交车，离站台越远跑得越快｜工业现场：伺服驱动器里的"位置环增益"就是它'],
        q: '力和误差成正比，会得到怎样的运动？',
        body: R`<b>P</b>（比例，proportional）：\(u=k_p\,e\)。<br>先看单位质量 \(\ddot q=u\)，目标不动时 \(\ddot e=-\ddot q\)，于是\[\ddot e+k_p\,e=0\]和没有阻尼的弹簧小车完全一样，\(k_p\) 就是<b>弹簧刚度</b>。特征根 \(s=\pm j\sqrt{k_p}\) 落在虚轴上，永远振荡。<br>增大 \(k_p\) 只让它振得更快：\(\omega_n=\sqrt{k_p}\)。真实关节有摩擦，会慢慢停下，但仍会冲过头好几次。`,
        bodyS: '用一根<b>橡皮筋</b>把小车和目标连起来：离得越远拉得越狠。到了目标处橡皮筋正好松了，可小车还在飞奔，冲过头又被拉回来，没完没了。<br>把增益调大，只是换了一根更硬的橡皮筋，晃得更快而已。',
        one: R`P 像弹簧，\(\omega_n=\sqrt{k_p}\)，单独用会振荡。`, next: '怎样在到达之前就开始刹车？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'kp', label: R`\(k_p\)`, min: 2, max: 60, step: 1, val: 10 }],
        draw(g, s, t) {
          const w = Math.sqrt(s.kp), x = s.locked ? -1 : -c(w * t), p = g.panel(0, .02, 1, .4, { x: [-2, 2], y: [-.35, .9], frame: false }); p.line(-1.9, -.06, 1.9, -.06, { c: 'gray', w: 3 }); p.line(0, -.06, 0, .7, { c: 'red', dash: true }); p.text(0, .7, '目标', { c: 'red', bold: 1, dy: -10 }); L.spring(p, x, .4, 0, .4, { c: 'blue', n: 7, w: 2.5 }); p.dot(0, .4, { r: 5, c: 'red' }); p.rect(x - .2, 0, .4, .32, { fill: 'teal', c: 'teal', fa: .5, r: 4 }); p.line(x, .3, x, .4, { c: 'teal', w: 4 }); if (!s.locked && Math.abs(x) > .06) p.arrow(x, .16, x - x * .75, .16, { c: 'orange', w: 5, label: 'u' });
          if (s.locked) return; const u = t % 6, t0 = t - u, z = L.scope(g, 0, .46, 1, 1, { title: '误差随时间', x: [0, 6], y: [-1.3, 1.3], xt: [1, 2, 3, 4, 5], yt: [-1, 1], xl: 't', cs: [{ P: LA.linspace(0, 6, 400).map(v => [v, c(w * (v + t0))]), c: 'blue', w: 3 }] }); z.dot(u, c(w * t), { r: 6, c: 'orange' });
        },
        info: s => s.locked ? '' : `\\(\\omega_n=\\sqrt{k_p}\\) = <b>${fmt(Math.sqrt(s.kp))}</b> rad/s，每 ${fmt(2 * PI / Math.sqrt(s.kp))} s 来回一次，阻尼比 0`
      },
      {
        sec: 'B 三个旋钮', title: 'D：提前刹车',
        q: '怎样让它既冲得快，又停得稳？',
        why: ['P 只看"现在差多少"，不看"正以多快的速度靠近"。', 'D 根据速度给反方向的力，相当于刹车。', '日常：快到红灯时先松油门再刹车｜工业现场：手臂到位后抖个不停，多半是 D 太小；动作发黏，多半是 D 太大'],
        body: R`加上<b>D</b>（微分，derivative），和上一步的 P（比例，proportional）合起来叫 <b>PD</b>（比例–微分）控制：\[u=k_p\,e+k_d\,\dot e\]误差方程成为完整的二阶系统：\[\ddot e+k_d\,\dot e+k_p\,e=0\]对照弹簧小车：\(\omega_n=\sqrt{k_p}\)，\(\zeta=\dfrac{k_d}{2\sqrt{k_p}}\)。要临界阻尼，取\[\boxed{\ k_d=2\sqrt{k_p}\ }\]设计两步走：先由"要多快"定 \(\omega_n\)，得 \(k_p=\omega_n^2\)；再取 \(k_d=2\omega_n\)。<br>两个增益都大于 0，根就一定在左半边：<b>理想的 PD 总是稳定的</b>。限制来自后面要讲的采样和柔性。`,
        bodyS: '橡皮筋旁边再装一个<b>阻尼器</b>：跑得越快，拖得越狠。快到目标时速度正高，它就狠狠拖住，小车稳稳停下。<br>左右拖 k_d：小了还是冲过头，大了像在蜂蜜里走。灰色虚线是正好的那条，把蓝线调到和它重合。',
        one: R`PD = 弹簧 + 阻尼器；取 \(k_d=2\sqrt{k_p}\)。`, next: '真实手臂有重力。PD 能停在准确的位置吗？',
        ex: { q: R`单位质量，希望临界阻尼、约 0.4 s 稳定（按 \(4/\omega_n\) 估算）。求增益；初始误差 0.5 rad、静止时，一开始的 \(u\) 多大？`, s: [R`\(\omega_n=4/0.4=10\)`, R`\(k_p=100\)，\(k_d=2\times10=20\)`, R`\(u=100\times0.5=50\) rad/s²`], a: R`\(k_p=100,\ k_d=20\)；起步要 50 rad/s²，要检查电机给不给得起` },
        note: R`临界阻尼时 \(4/\omega_n\) 是粗略估计：准确到 2% 要约 \(5.8/\omega_n\)。`,
        mis: R`忘记乘惯量。关节惯量是 \(I\) 时，力矩 \(\tau=k_pe+k_d\dot e\) 的临界条件是 \(k_d=2\sqrt{I\,k_p}\)。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'kp', label: R`\(k_p\)`, min: 5, max: 200, step: 5, val: 40 }, { k: 'kd', label: R`\(k_d\)`, min: 0, max: 40, step: .5, val: 4 }],
        draw(g, s, t) {
          const key = s.kp + '|' + s.kd, run = (kp, kd) => { let x = [1, 0]; const P = []; for (let i = 0; i <= 300; i++) { P.push([i * .01, x[0], x[1]]); x = LA.rk4(y => [y[1], -kd * y[1] - kp * y[0]], x, .01); } return P; }; if (s.key !== key) { s.key = key; s.P = run(s.kp, s.kd); s.C = run(s.kp, 2 * Math.sqrt(s.kp)); } const u = Math.min(t % 4, 3), r = at(s.P, u), x = -r[1], v = -r[2], p = g.panel(0, .02, 1, .4, { x: [-2, 2], y: [-.35, .9], frame: false }); p.line(-1.9, -.06, 1.9, -.06, { c: 'gray', w: 3 }); p.line(0, -.06, 0, .72, { c: 'red', dash: true }); p.text(0, .72, '目标', { c: 'red', bold: 1, dy: -10 }); p.rect(x - .2, 0, .4, .42, { fill: 'teal', c: 'teal', fa: .5, r: 4 }); const a = s.kp * r[1], b = s.kd * r[2], M = s.kp * 1.1; if (Math.abs(a) > .02 * M) p.arrow(x, .3, x + a / M, .3, { c: 'blue', w: 5, label: 'P' }); if (Math.abs(b) > .02 * M) p.arrow(x, .1, x + b / M, .1, { c: 'orange', w: 5, label: 'D' });
          const z = L.scope(g, 0, .46, 1, 1, { title: '误差随时间；蓝：现在，灰虚线：临界阻尼', x: [0, 3], y: [-.9, 1.15], xt: [1, 2, 3], yt: [-.5, .5, 1], xl: 't', cs: [{ P: s.C, c: 'gray', dash: true }, { P: s.P, c: 'blue', w: 3.5 }] }); z.dot(u, r[1], { r: 6, c: 'blue' });
        },
        info(s) { const z = s.kd / 2 / Math.sqrt(s.kp); return `\\(\\omega_n\\) = ${fmt(Math.sqrt(s.kp))}　\\(\\zeta=k_d/(2\\sqrt{k_p})\\) = <b class="${Math.abs(z - 1) < .05 ? 'ok' : ''}">${fmt(z)}</b>　临界需要 \\(k_d\\) = <b>${fmt(2 * Math.sqrt(s.kp), 1)}</b>`; }
      },
      {
        sec: 'B 三个旋钮', title: '有重力时，PD 会停在哪',
        g: { q: 'PD 控制的手臂要停在水平位置，控制器不知道有重力。等它完全静止后，会停在哪？', o: ['正好水平', '比水平低一点', '一直往下掉'], a: 1, why: '静止时 D 不出力，只有 P 顶着重力。要让 P 出力，就必须留有误差。停住的位置，就是"弹簧"被重力压弯的位置。' },
        why: ['真实手臂一直受重力，这一步看它对 PD 有什么影响。', '把影响算出来，才知道增益够不够。', '日常：用弹簧秤称一袋水果｜工业现场：机器人换了更重的夹具之后，要复查定位精度'],
        q: '一直存在的外力，对停住的位置有什么影响？',
        body: R`关节方程 \(I\ddot q+mgr\cos q=k_pe+k_d\dot e\)。静止时所有导数为 0：\[k_p\,e_{ss}=mgr\cos q\quad\Rightarrow\quad e_{ss}=\frac{mgr\cos q}{k_p}\]这叫<b>稳态误差</b>（steady-state error）。一般地，恒定扰动力矩 \(\tau_d\) 留下 \(\tau_d/k_p\)。<br>三条出路：<br>① 加大 \(k_p\)：误差变小，但永远不为 0，而且受振动限制；<br>② <b>重力补偿</b>：把 \(mgr\cos q\) 直接加进力矩，模型准就没有误差；<br>③ 加<b>积分</b>：不需要模型，下一步讲。`,
        bodyS: '用弹簧托住一本书：书一放上去，弹簧就<b>压下去一截</b>，压到弹力刚好等于书的重量才停。弹簧越硬，下沉越少，却总会下沉。<br>拖大 k_p 看橙色缝隙变窄；打开重力补偿，等于有人先把书托住，缝隙直接消失。',
        one: R`恒定外力留下误差 \(e_{ss}=\tau_d/k_p\)。`, next: '不知道重量是多少，怎样自动消掉这个误差？',
        ex: { q: R`\(mgr=11.77\) N·m，目标水平，\(k_p=100\) N·m/rad。残留误差多大？要小于 \(0.5^\circ\)，\(k_p\) 至少多少？（取 \(\cos q\approx1\)）`, s: [R`\(e=11.77/100=0.118\) rad \(=6.7^\circ\)`, R`\(0.5^\circ=0.00873\) rad，\(k_p\ge11.77/0.00873\)`], a: R`\(6.7^\circ\)；\(k_p\ge1349\) N·m/rad，刚度高得多，容易激起振动` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'kp', label: R`\(k_p\)（N·m/rad）`, min: 20, max: 500, step: 10, val: 60 }, { type: 'chips', k: 'gc', label: '重力补偿', opts: [[0, '关'], [1, '开']], val: 0 }],
        draw(g, s, t) {
          const key = s.kp + '|' + s.gc; if (s.key !== key) { s.key = key; const kd = 2 * Math.sqrt(I1 * s.kp); s.P = sim1({ T: 3, q0: rad(-50), qd: () => 0, h: .001, ctl: (x, q, w, z, e) => s.kp * e - kd * w + (s.gc ? MG * c(q) : 0) }); } const u = s.locked ? 0 : Math.min(t % 4, 3), r = at(s.P, u), p = g.panel(0, 0, 1, .52, { x: [-.7, 1.1], y: [-.6, .5], free: false, frame: false }); L.arm(p, [0], [.7], { c: 'gray', w: 6, a: .4 }); L.arm(p, [r[1]], [.7], { w: 15, base: false }); p.text(.86, 0, '目标', { c: 'mut', bold: 1 }); s.e = -r[1]; if (s.locked) return; const m = [.35 * c(r[1]), .35 * sn(r[1])]; p.arrow(...m, m[0], m[1] - .25, { c: 'green', w: 5, label: 'mg' }); if (r[1] < -.02) p.arc(0, 0, .8, r[1], 0, { c: 'orange', w: 5, label: 'e' });
          const z = L.scope(g, 0, .56, 1, 1, { title: '角度（°）；灰虚线：目标', x: [0, 3], y: [-55, 14], xt: [1, 2, 3], yt: [-40, -20], xl: 't', cs: [{ P: s.P.map(v => [v[0], D(v[1])]), c: 'blue', w: 3.5 }], refs: [{ y: 0, c: 'gray' }] }); z.dot(u, D(r[1]), { r: 6, c: 'blue' }); s.f = D(-s.P[s.P.length - 1][1]);
        },
        info: s => s.f != null && !s.locked ? `最后剩下的误差：<b class="${s.f > .5 ? 'no' : 'ok'}">${fmt(s.f)}°</b>　粗算 \\(mgr/k_p\\) = ${s.gc ? '0（已补偿）' : fmt(D(MG / s.kp)) + '°'}` : ''
      },
      {
        sec: 'B 三个旋钮', title: 'I：把误差一点点攒起来',
        why: ['摩擦和未知负载没法事先补偿。', '积分记着账：只要还有误差，力就继续加，直到误差为 0。', '日常：调淋浴水温，还是偏凉就再拧一点，直到正好｜工业现场：长时间保持位置的关节，靠积分消掉最后零点几度'],
        q: '没有误差时，谁来出力顶住重力？',
        body: R`<b>I</b>（积分，integral）把历史误差累加：\[u=k_p\,e+k_i\int_0^te\,d\tau+k_d\,\dot e\]这就是 <b>PID</b>。静止时三项分工：误差为 0，P 不出力；速度为 0，D 不出力；<b>积分项停在某个值</b>，正好等于重力。它自己"学"到了需要多大的力。<br>为什么能保证误差为 0？假如稳态时 \(e\neq0\)，积分会一直增长，力就一直变，不可能静止，矛盾。<br>代价：反应迟缓，会造成冲过头；\(k_i\) 过大还会<b>不稳定</b>，这是下一步的主题。`,
        bodyS: '三个人一起托手臂：<b>P</b> 看现在差多少，<b>D</b> 看动得多快，<b>I</b> 拿个小本子记账。刚开始 P 出大力；慢慢地，小本子上的数越记越大，I 接过全部重量，P 就可以歇着了。<br>看下面三种颜色怎样交接。',
        one: '积分记住了该出多大力，恒定误差归零。', next: '既然积分这么好，能不能把它调得很大？',
        mis: '以为积分能消除一切误差——它只对"不变"的扰动有效，跟踪快速运动的轨迹时，误差仍然存在。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'ki', label: R`\(k_i\)`, min: 0, max: 400, step: 10, val: 120 }, { k: 'kp', label: R`\(k_p\)`, min: 20, max: 200, step: 10, val: 60 }],
        draw(g, s, t) {
          const Tm = 5, kd = 2 * Math.sqrt(I1 * s.kp), key = s.kp + '|' + s.ki; if (s.key !== key) { s.key = key; s.P = sim1({ T: Tm, q0: rad(-30), qd: () => 0, h: .001, ctl: (x, q, w, z, e) => s.kp * e + s.ki * z - kd * w }).map(r => [...r, s.kp * r[4], s.ki * r[5], -kd * r[2]]); } const u = Math.min(t % 6, Tm), r = at(s.P, u), a = g.panel(0, 0, .42, .52, { x: [-.35, .95], y: [-.55, .5], free: false, frame: false }); L.arm(a, [0], [.7], { c: 'gray', w: 6, a: .4 }); L.arm(a, [r[1]], [.7], { w: 14, base: false }); s.r = r;
          const e = L.scope(g, .45, .02, 1, .5, { title: '误差（°）', x: [0, Tm], y: [-14, 32], xt: [1, 2, 3, 4, 5], yt: [-10, 10, 20, 30], cs: [{ P: s.P.map(v => [v[0], D(v[4])]), c: 'blue', w: 3 }] }); e.dot(u, D(r[4]), { r: 6, c: 'blue' }); const z = L.scope(g, 0, .55, 1, 1, { title: '各项力矩（N·m）；蓝 P，橙 I，绿 D，灰虚线：重力', x: [0, Tm], y: [-14, 34], xt: [1, 2, 3, 4, 5], yt: [-10, 10, 20, 30], xl: 't', cs: [{ P: s.P.map(v => [v[0], MG * c(v[1])]), c: 'gray', dash: true }, { P: s.P.map(v => [v[0], v[6]]), c: 'blue', w: 3 }, { P: s.P.map(v => [v[0], v[7]]), c: 'orange', w: 3.5 }, { P: s.P.map(v => [v[0], v[8]]), c: 'green', w: 3 }] }); z.line(u, -14, u, 34, { c: 'purple', dash: true });
        },
        info: s => s.r ? `P ${fmt(s.r[6], 1)} + I <b>${fmt(s.r[7], 1)}</b> + D ${fmt(s.r[8], 1)} N·m　误差 <b>${fmt(D(s.r[4]))}°</b>` : ''
      },
      {
        sec: 'C 稳定与模型', title: '积分增益能调多大：Routh 判据',
        g: { q: R`\(k_p=100,\ k_d=20\)，PD 时很稳。不断加大积分增益 \(k_i\)，会怎样？`, o: ['误差消得越来越快，没有坏处', '超过某个值后，手臂越晃越大', '没有变化'], a: 1, why: R`积分反应慢半拍：手臂已经到位，账本上还欠着一大笔，就继续推过头。\(k_i\) 超过 \(k_pk_d=2000\) 后，每次冲过头都比上次更多。` },
        why: ['加了 I 之后，闭环系统从二阶变成三阶。', 'Routh 判据不用解方程就能判断稳不稳，是考试重点。', '日常：调热水龙头的水温，要等一会儿才知道效果｜工业现场：调机时，P、I、D 三个增益一个一个地加'],
        q: R`\(k_i\) 能不能随便调大？`,
        body: R`单位质量加 PID，把误差方程再求一次导，特征方程变成<b>三次</b>：\[s^3+k_d\,s^2+k_p\,s+k_i=0\]<b>Routh 判据</b>（三阶）：\(s^3+a_2s^2+a_1s+a_0\) 的根全在左半边，当且仅当\[a_2,a_1,a_0>0\quad\text{且}\quad a_2a_1>a_0\]所以\[\boxed{\ 0<k_i<k_p\,k_d\ }\]<b>怎么来的</b>：刚要失稳时，有一对根正好在虚轴上，\(s=j\omega\)。代入，实部 \(a_0=a_2\omega^2\)，虚部 \(\omega^2=a_1\)，合起来 \(a_0=a_1a_2\)，这就是边界，此时以 \(\sqrt{k_p}\) 的频率等幅振荡。关节惯量为 \(I\) 时：\(I\,k_i<k_p\,k_d\)。`,
        bodyS: '记账的人总是<b>慢半拍</b>。账记得慢一点，大家相安无事；记得太猛，手臂到位了他还在喊"用力"，冲过去再喊"往回"，一次比一次过分。<br>左边三个点是命运地图上的根，慢慢加大 k_i，看两个点怎样<b>越过竖线</b>，右边的曲线同时开始放大。',
        one: R`PID 稳定的条件：\(0<k_i<k_pk_d\)。`, next: '真实关节还有惯量、重力、摩擦，怎样把它们化成单位质量？',
        ex: { q: R`\(k_p=100,\ k_d=20\)。求 \(k_i\) 的范围；取 \(k_i=2000\) 时的三个根。`, s: [R`上限 \(100\times20=2000\)`, R`虚轴上的根：\(\omega=\sqrt{100}=10\)，\(s=\pm10j\)`, R`三个根之和 \(=-k_d=-20\)，第三个根 \(-20\)`], a: R`\(0<k_i<2000\)；根为 \(-20,\ \pm10j\)` },
        hard: R`<b>Routh 表</b>（任意阶都能用）。三阶：\[\begin{array}{c|cc}s^3&1&a_1\\s^2&a_2&a_0\\s^1&\dfrac{a_2a_1-a_0}{a_2}&0\\s^0&a_0&\end{array}\]第一列全为正 ⇔ 所有根在左半平面。第一列变号几次，右半平面就有几个根。二阶系统 \(s^2+a_1s+a_0\) 只需 \(a_1,a_0>0\)，所以理想的 PD 只要增益为正就稳定。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'ki', label: R`\(k_i\)`, min: 0, max: 3000, step: 20, val: 600 }, { k: 'kp', label: R`\(k_p\)`, min: 20, max: 200, step: 5, val: 100 }, { k: 'kd', label: R`\(k_d\)`, min: 2, max: 40, step: 1, val: 20 }],
        draw(g, s, t) {
          const ki = s.locked ? 0 : s.ki, key = [ki, s.kp, s.kd].join(); if (s.key !== key) { s.key = key; let x = [0, 1, 0]; s.P = []; for (let i = 0; i <= 400; i++) { s.P.push([i * .01, clamp(x[1], -50, 50)]); x = LA.rk4(y => [y[1], y[2], -s.kd * y[2] - s.kp * y[1] - ki * y[0]], x, .01); } } const R3 = roots3(s.kd, s.kp, ki), lim = s.kp * s.kd; s.lim = lim; s.R3 = R3;
          const p = g.panel(0, .02, .47, .92, { title: '三个特征根', x: [-34, 10], y: [-26, 26] }); p.clip(() => p.rect(0, -26, 10, 52, { fill: 'red', fa: .1, c: null })); p.axes({ at: [0, 0], xt: [-30, -20, -10], yt: [-20, -10, 10, 20] }); if (!s.locked) p.clip(() => LA.linspace(0, 3000, 90).forEach(k => roots3(s.kd, s.kp, k).forEach(r => p.dot(...r, { r: 1.6, c: 'gray', a: .6 })))); p.clip(() => R3.forEach(r => p.cross(...r, { c: r[0] > 0 ? 'red' : 'blue', w: 4, r: 8 })));
          const bad = ki >= lim, z = L.scope(g, .51, .02, 1, .92, { title: '误差随时间', x: [0, 4], y: [-2, 2], xt: [1, 2, 3, 4], yt: [-1, 1], xl: 't', cs: [{ P: s.P, c: bad ? 'red' : 'blue', w: 3 }] }), u = Math.min(t % 5, 4), v = at(s.P, u)[1]; if (Math.abs(v) < 2) z.dot(u, v, { r: 6, c: 'orange' });
        },
        info: s => s.lim && !s.locked ? `上限 \\(k_pk_d\\) = <b>${fmt(s.lim, 0)}</b>，现在 \\(k_i\\) = ${s.ki}：<b class="${s.ki < s.lim ? 'ok' : 'no'}">${s.ki <= 0 ? '没有积分' : s.ki < s.lim ? '稳定' : s.ki === s.lim ? '等幅振荡' : '不稳定'}</b>　最靠右的根实部 ${fmt(Math.max(...s.R3.map(r => r[0])))}` : ''
      },
      {
        sec: 'C 稳定与模型', title: '控制律分解：先把模型抵消掉',
        q: '有惯量、有重力、有摩擦，前面的简单结论还能用吗？',
        why: ['前几步的好结论都是对"单位质量"说的。', '用模型抵消掉复杂的部分，剩下的就是单位质量。', '日常：骑电动助力车，电机抵掉坡度和车重，你只管轻松踩｜工业现场：现代机器人控制器的核心就是这一步，叫计算力矩法'],
        body: R`真实关节：\(\tau=I\ddot q+b\dot q+mgr\cos q\)。把控制律<b>拆成两部分</b>（这叫<b>控制律分解</b>）：\[\tau=\alpha\,u+\beta\]<b>模型部分</b>取 \(\alpha=I,\ \beta=b\dot q+mgr\cos q\)。代入后惯量约掉、重力和摩擦抵消，只剩\[\ddot q=u\]<b>伺服部分</b>对单位质量设计，跟踪轨迹时再加目标加速度作<b>前馈</b>：\[u=\ddot q_d+k_d\dot e+k_pe\]两式合并，得到干净的误差方程：\[\ddot e+k_d\dot e+k_pe=0\]增益只需调一次，换姿势、换负载只改 \(\alpha,\beta\)。这叫<b>计算力矩控制</b>（computed torque）。`,
        bodyS: '给手臂配一个<b>大力士助手</b>：重量他来托，笨重他来扛。对你来说，这条手臂就像一个轻飘飘、标准一公斤的小球，怎么练好的手法都能直接用。<br>逐项打开三个开关：抵消重力、抵消惯量、预告加速度。看误差曲线一级一级变平。',
        one: R`\(\tau=\alpha u+\beta\)：模型抵消复杂的部分，PD 管剩下的。`, next: '好几个关节互相牵连时，这个办法还行吗？',
        ex: { q: R`\(I=0.48\)，\(mgr=11.77\)，\(b=0.25\)，\(k_p=100,\ k_d=20\)。此刻 \(q=30^\circ,\ \dot q=1\)，目标 \(q_d=33^\circ,\ \dot q_d=1.2,\ \ddot q_d=2\)。求力矩。`, s: [R`\(e=3^\circ=0.0524\) rad，\(\dot e=0.2\)`, R`\(u=2+20\times0.2+100\times0.0524=11.24\)`, R`\(\beta=0.25\times1+11.77\times0.866=10.44\)`, R`\(\tau=0.48\times11.24+10.44\)`], a: R`\(\tau=15.8\) N·m` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'gb', label: '抵消重力', opts: [[0, '关'], [1, '开']], val: 0 }, { type: 'chips', k: 'al', label: '乘上惯量', opts: [[0, '关'], [1, '开']], val: 0 }, { type: 'chips', k: 'ff', label: '加速度前馈', opts: [[0, '关'], [1, '开']], val: 0 }],
        draw(g, s, t) {
          const Tm = 6, A = .8, w = 2.5, qd = x => A * sn(w * x), dq = x => A * w * c(w * x), dd = x => -A * w * w * sn(w * x), key = [s.gb, s.al, s.ff].join(), kp = 100, kd = 20, B = .25; if (s.key !== key) { s.key = key; s.P = sim1({ T: Tm, qd, b: B, h: .001, ctl: (x, q, v, z, e) => (s.al ? I1 : .15) * ((s.ff ? dd(x) : 0) + kd * (dq(x) - v) + kp * e) + (s.gb ? MG * c(q) + B * v : 0) }); } const u = t % Tm, r = at(s.P, u), b = g.panel(0, 0, 1, .27, { x: [0, 10], y: [0, 2], frame: false }), on = (x, k) => x ? k : 'gray';
          b.box(1.5, 1.1, 1.7, .9, 'PD', { c: 'blue', fill: 'panel', sub: s.ff ? '＋目标加速度' : '' }); b.arrow(2.4, 1.1, 3.2, 1.1, { c: 'ink', w: 3 }); b.box(4, 1.1, 1.5, .9, s.al ? '× I' : '× 0.15', { c: on(s.al, 'orange'), fill: 'panel', sub: s.al ? '真实惯量' : '随便取的' }); b.arrow(4.8, 1.1, 5.7, 1.1, { c: 'ink', w: 3 }); b.node(6, 1.1, '+', { r: 14 }); b.box(6, .1, 2, .5, s.gb ? '重力 + 摩擦' : '没有补偿', { c: on(s.gb, 'green'), fill: 'panel' }); b.arrow(6, .38, 6, .75, { c: on(s.gb, 'green'), w: 3 }); b.arrow(6.3, 1.1, 7.3, 1.1, { c: 'ink', w: 3 }); b.text(6.8, 1.1, 'τ', { dy: -14, bold: 1 }); b.box(8.3, 1.1, 1.9, .9, '真实手臂', { c: 'ink', fill: 'panel' });
          const p = g.panel(0, .3, .38, 1, { x: [-.35, .9], y: [-.75, .75], free: false, frame: false }); L.arm(p, [qd(u)], [.7], { c: 'gray', w: 7, a: .4 }); L.arm(p, [r[1]], [.7], { w: 14, base: false }); const z = L.scope(g, .4, .32, 1, 1, { title: '跟踪误差（°）', x: [0, Tm], y: [-30, 60], xt: [1, 2, 3, 4, 5], yt: [-20, 20, 40], xl: 't', cs: [{ P: s.P.map(v => [v[0], D(v[4])]), c: 'blue', w: 3 }] }); z.dot(u, clamp(D(r[4]), -30, 60), { r: 6, c: 'blue' }); s.m = Math.max(...s.P.filter(v => v[0] > 2).map(v => Math.abs(D(v[4]))));
        },
        info: s => s.m != null ? `2 秒以后的最大误差：<b class="${s.m > 1 ? 'no' : 'ok'}">${fmt(s.m)}°</b>` : ''
      },
      {
        sec: 'C 稳定与模型', title: '多关节：矩阵版的计算力矩',
        q: '几个关节同时动，互相牵连，还能各调各的吗？',
        why: ['一个关节加速会拽动其他关节，姿势一变惯量就变。', '用 M、V、G 全部抵消，每个关节就变成互不相干的单位质量。', '日常：双人划船，一个人猛划，另一个人会被带偏｜工业现场：高速机器人比低速机器人贵，一部分就贵在这个模型的精度'],
        body: R`把标量换成矩阵：\[\boldsymbol\tau=\mathbf M(\mathbf q)\,\mathbf u+\mathbf V+\mathbf G,\qquad\mathbf u=\ddot{\mathbf q}_d+\mathbf K_d\dot{\mathbf e}+\mathbf K_p\mathbf e\]代入动力学方程，\(\mathbf M\) 可逆（上一章：正定），得 \(\ddot{\mathbf q}=\mathbf u\)，即\[\ddot{\mathbf e}+\mathbf K_d\dot{\mathbf e}+\mathbf K_p\mathbf e=\mathbf 0\]\(\mathbf K_p,\mathbf K_d\) 取<b>对角阵</b>，各关节就完全<b>解耦</b>，每个都按 \(k_d=2\sqrt{k_p}\) 调。<br>模型不准时，抵消不干净，右边剩下一项等效扰动 \(\approx\hat{\mathbf M}^{-1}(\Delta\mathbf M\ddot{\mathbf q}+\Delta\mathbf V+\Delta\mathbf G)\)，靠增益压住，不会是 0。`,
        bodyS: '两个人抬沙发，一个猛地一走，另一个就被拽歪。如果每个人都<b>提前知道</b>对方要怎么动、沙发有多重，就能刚好配合。<br>比较三种控制：各管各的（橙）、加上托重量（绿）、全部算进去（蓝）。再加上一个控制器<b>不知道</b>的负载，看蓝线也开始变差。',
        one: R`\(\boldsymbol\tau=\mathbf M\mathbf u+\mathbf V+\mathbf G\)，各关节解耦成单位质量。`, next: '只补偿重力、不抵消惯性，也能保证停在目标吗？',
        note: '这里假设传感器精确、力矩能立刻输出、连续时间运行。真实系统还有采样和柔性，增益不能无限大。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '看哪种', opts: [[0, '各关节 PD'], [1, 'PD + 重力'], [2, '计算力矩']], val: 2 }, { k: 'pl', label: '未知负载（kg）', min: 0, max: 2, step: .25, val: 0 }, { k: 'w', label: '动作快慢', min: 1, max: 5, step: .5, val: 3 }],
        draw(g, s, t) {
          const Tm = 5, w = s.w, qd = x => [.5 + .6 * sn(w * x), 1 + .7 * sn(w * x + 1)], dq = x => [.6 * w * c(w * x), .7 * w * c(w * x + 1)], dd = x => [-.6 * w * w * sn(w * x), -.7 * w * w * sn(w * x + 1)], key = s.pl + '|' + s.w; if (s.key !== key) { s.key = key; const p = ROD, d = s.pl, m2 = p.m2 + d, r2 = (p.m2 * p.r2 + d * p.l2) / m2, Tr = L.dyn({ ...p, m2, r2, I2: p.I2 + p.m2 * (r2 - p.r2) ** 2 + d * (p.l2 - r2) ** 2 }), Mo = L.dyn(p), kp = 100, kd = 20, dg = [.86, .107], h = .005; s.S = [0, 1, 2].map(md => { let x = [...qd(0), ...dq(0)]; const P = []; for (let i = 0; i <= Tm / h; i++) { const T = i * h; if (i % 4 === 0) P.push([T, x[0], x[1], LA.norm(sub(qd(T), x.slice(0, 2)))]); const f = (q, v) => { const u = add(scale(sub(dq(T), v), kd), scale(sub(qd(T), q), kp)); return md === 2 ? add(add(LA.mul(Mo.M(q), add(u, dd(T))), Mo.V(q, v)), Mo.G(q)) : add(u.map((z, k) => z * dg[k]), md ? Mo.G(q) : [0, 0]); }; x = Tr.step(x, f, h); } return P; }); }
          const u = t % Tm, S = s.S[s.m], r = at(S, u), K = ['orange', 'green', 'blue'], p = g.panel(0, 0, 1, .56, { x: [-1.25, 1.35], y: [-.5, .98], free: false, frame: false }); p.path(LA.linspace(0, Math.min(Tm, 2 * PI / w), 90).map(x => L.fk(qd(x), la)[2]), { c: 'gray', dash: true, w: 2 }); const tr = S.filter(v => v[0] <= u && v[0] > u - 1).map(v => L.fk([v[1], v[2]], la)[2]); if (tr.length > 1) p.path(tr, { c: K[s.m], w: 3 }); L.arm(p, qd(u), la, { c: 'gray', w: 6, a: .35 }); L.arm(p, [r[1], r[2]], la, { c: K[s.m], w: 13 });
          const M = Math.max(4, ...s.S[0].map(v => D(v[3]))) * 1.1, z = L.scope(g, 0, .6, 1, 1, { title: '总误差（°）；橙：各关节 PD，绿：PD + 重力，蓝：计算力矩', x: [0, Tm], y: [0, M], xt: [1, 2, 3, 4], yt: [Math.round(M / 3), Math.round(2 * M / 3)], xl: 't', cs: s.S.map((P, i) => ({ P: P.map(v => [v[0], D(v[3])]), c: K[i], w: i === s.m ? 4 : 2, a: i === s.m ? 1 : .6 })) }); z.line(u, 0, u, M, { c: 'purple', dash: true }); s.e = s.S.map(P => Math.max(...P.filter(v => v[0] > 1).map(v => D(v[3]))));
        },
        info: s => s.e ? `1 秒后的最大误差：各关节 PD <b>${fmt(s.e[0], 1)}°</b>，+ 重力 <b>${fmt(s.e[1], 1)}°</b>，计算力矩 <b class="ok">${fmt(s.e[2], 1)}°</b>` : ''
      },
      {
        sec: 'C 稳定与模型', title: 'Lyapunov：能量只减不增，就一定停',
        q: '系统是非线性的，特征根算不了，怎样证明它稳定？',
        why: ['多关节方程非线性，特征根的办法只适用于线性系统。', '找一个"能量"，证明它一直减小，就不用解方程。', '日常：碗里的弹珠滚来滚去，最后一定停在碗底｜工业现场：拖动示教和安全停机，用的就是这个有数学保证的控制器'],
        body: R`控制律只用 PD 加重力补偿，目标 \(\mathbf q_d\) 不动：\[\boldsymbol\tau=\mathbf K_p\mathbf e-\mathbf K_d\dot{\mathbf q}+\mathbf G(\mathbf q)\]取<b>Lyapunov 函数</b>（像总能量：动能 + 虚拟弹簧的能量）：\[V=\tfrac12\dot{\mathbf q}^{\top}\mathbf M\dot{\mathbf q}+\tfrac12\mathbf e^{\top}\mathbf K_p\mathbf e\]不在目标处或在运动时 \(V>0\)。求导，用上一章的反对称性质，复杂的项全部消失：\[\dot V=-\dot{\mathbf q}^{\top}\mathbf K_d\dot{\mathbf q}\le0\]只要还在动，\(V\) 就在减小。会不会停在半路？停下时 \(\dot{\mathbf q}=\ddot{\mathbf q}=\mathbf 0\)，方程剩下 \(\mathbf K_p\mathbf e=\mathbf 0\)，只能 \(\mathbf e=\mathbf 0\)。<b>所以一定到达目标</b>，不管 \(\mathbf M\) 多复杂。`,
        bodyS: '碗里的弹珠：滚动时有摩擦，高度只会<b>越来越低</b>，最后只能停在碗底。不用算它每一刻在哪，也知道结局。<br>右边弹珠的高度就是手臂的"总能量"。换不同的起点和阻尼，路线千变万化，曲线却永远只往下走。',
        one: R`找到只减不增的能量 \(V\)，就证明了稳定。`, next: '理论上都稳定了，为什么真机增益一大还是会抖？',
        hard: R`\(\dot V=\dot{\mathbf q}^{\top}\mathbf M\ddot{\mathbf q}+\tfrac12\dot{\mathbf q}^{\top}\dot{\mathbf M}\dot{\mathbf q}-\dot{\mathbf q}^{\top}\mathbf K_p\mathbf e\)（因为 \(\dot{\mathbf e}=-\dot{\mathbf q}\)）。<br>闭环方程 \(\mathbf M\ddot{\mathbf q}=\mathbf K_p\mathbf e-\mathbf K_d\dot{\mathbf q}-\mathbf C\dot{\mathbf q}\)，代入：\[\dot V=-\dot{\mathbf q}^{\top}\mathbf K_d\dot{\mathbf q}+\tfrac12\dot{\mathbf q}^{\top}(\dot{\mathbf M}-2\mathbf C)\dot{\mathbf q}\]后一项因反对称恒为 0。"停在半路"那一步的严格说法叫 LaSalle 不变集原理。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'kd', label: R`\(k_d\)`, min: .5, max: 12, step: .5, val: 2 }, { type: 'chips', k: 'st', label: '起点', opts: [[0, '甲'], [1, '乙'], [2, '丙']], val: 0 }],
        init(s) { s.D = L.dyn(ROD); },
        draw(g, s, t) {
          const Tm = 6, gd = [.9, .7], kp = [30, 8], key = s.kd + '|' + s.st; if (s.key !== key) { s.key = key; const q0 = [[-1.2, -1.5], [2.8, -1.8], [-.4, 2.6]][s.st]; let x = [...q0, 0, 0]; s.P = []; const KD = [s.kd, s.kd * .25], f = (q, d) => add([kp[0] * (gd[0] - q[0]) - KD[0] * d[0], kp[1] * (gd[1] - q[1]) - KD[1] * d[1]], s.D.G(q)); for (let i = 0; i <= Tm / .004; i++) { if (i % 5 === 0) { const q = x.slice(0, 2), d = x.slice(2), e = sub(gd, q); s.P.push([i * .004, s.D.K(q, d) + .5 * (kp[0] * e[0] ** 2 + kp[1] * e[1] ** 2), ...q, s.D.K(q, d)]); } x = s.D.step(x, f, .004); } }
          const u = Math.min(t % 7, Tm), r = at(s.P, u), V0 = s.P[0][1], p = g.panel(0, 0, .56, .55, { x: [-1.05, 1.05], y: [-.95, .95], free: false, frame: false }); s.r = r; L.arm(p, gd, la, { c: 'gray', w: 7, a: .4 }); L.arm(p, [r[2], r[3]], la, { c: ['blue', 'teal'], w: 13 }); const b = g.panel(.6, .04, 1, .52, { x: [-1.25, 1.25], y: [-.2, 1.35], frame: false }); b.path(LA.linspace(-1.12, 1.12, 50).map(x => [x, x * x]), { c: 'gold', w: 5 }); const k = Math.sqrt(r[1] / V0) * (r[2] < gd[0] ? -1 : 1); b.dot(k, k * k + .07, { r: 11, c: 'orange', ring: 'white' }); b.text(0, 0, '目标', { c: 'mut', fs: 12, dy: 14 });
          const z = L.scope(g, 0, .59, 1, 1, { title: '橙：V（总和），蓝：其中的动能', x: [0, Tm], y: [0, V0 * 1.1], xt: [1, 2, 3, 4, 5], yt: [Math.round(V0 / 2), Math.round(V0)], xl: 't', cs: [{ P: s.P.map(v => [v[0], v[4]]), c: 'blue', w: 2 }, { P: s.P.map(v => [v[0], v[1]]), c: 'orange', w: 4 }] }); z.dot(u, r[1], { r: 6, c: 'orange' });
        },
        info: s => s.r ? `V = <b>${fmt(s.r[1])}</b> J　离目标：${fmt(D(.9 - s.r[2]), 1)}°，${fmt(D(.7 - s.r[3]), 1)}°` : ''
      },
      {
        sec: 'D 落到实处', title: '采样太慢，好控制器也会失稳',
        q: '电脑隔一段时间才算一次，会出什么问题？',
        why: ['理论假设连续控制，电脑却是一拍一拍地算。', '两拍之间力矩不变，手臂在"用旧消息"。', '日常：看着延迟的视频倒车，越修越歪｜工业现场：机器人关节环通常每 1 毫秒甚至更快更新一次'],
        body: R`<b>采样周期</b> \(T_s\)：每隔这么久测一次、算一次，中间力矩保持不变。<br>只看阻尼项 \(\ddot q=-k_d\dot q\)：一拍之后速度变成\[v_{k+1}=(1-k_dT_s)\,v_k\]每拍要缩小，须 \(|1-k_dT_s|<1\)，即\[T_s<\frac{2}{k_d}\]超过它，刹车刹过了头，速度反号而且越来越大。\(k_d=20\) 时上限 0.1 s；实际取它的十分之一以下。<br>另一个限制是<b>结构柔性</b>：手臂自己有共振频率 \(\omega_{res}\)，增益太高会激起它。经验规则：\(\omega_n\le\tfrac12\omega_{res}\)。两者共同决定了增益的天花板。`,
        bodyS: '蒙着眼骑车，每隔一会儿才允许睁一次眼。睁得勤，骑得稳；间隔一长，看到偏了猛打一把，下次睁眼已经<b>偏到另一边</b>，再猛打回来，最后摔倒。<br>下面的阶梯就是每次睁眼后的决定。把间隔拖到 100 毫秒附近看看。',
        one: R`增益越高，采样就要越快；\(T_s\) 要远小于 \(2/k_d\)。`, next: '还有一个真机才有的麻烦：电机的力是有限的。',
        ex: { q: R`某关节结构共振 8 Hz。按经验规则，单位质量 PD 的增益最大取多少？对应的采样上限？`, s: [R`\(\omega_{res}=2\pi\times8=50.3\) rad/s，\(\omega_n\le25.1\)`, R`\(k_p=25.1^2=632\)，\(k_d=2\times25.1=50.3\)`, R`\(2/50.3=0.040\) s`], a: R`\(k_p\approx632,\ k_d\approx50\)；失稳边界 40 ms，实际用 4 ms 或更短` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'ts', label: '采样周期（ms）', min: 2, max: 120, step: 2, val: 40 }, { k: 'kd', label: R`\(k_d\)（\(k_p=k_d^2/4\)）`, min: 6, max: 40, step: 1, val: 20 }],
        draw(g, s, t) {
          const T = s.ts / 1000, kd = s.kd, kp = kd * kd / 4, Tm = 2, key = s.ts + '|' + s.kd; if (s.key !== key) { s.key = key; let x = -1, v = 0; s.X = []; s.U = []; for (let k = 0; k * T < Tm + T; k++) { const u = clamp(-kp * x - kd * v, -1e4, 1e4); for (let j = 0; j < 8; j++) { const h = j * T / 8; s.X.push([k * T + h, clamp(x + v * h + .5 * u * h * h, -9, 9)]); } s.U.push([k * T, clamp(u / kp, -9, 9)], [(k + 1) * T, clamp(u / kp, -9, 9)]); x += v * T + .5 * u * T * T; v += u * T; if (Math.abs(x) > 1e6) break; } const w = kd / 2; s.C = LA.linspace(0, Tm, 200).map(z => [z, -(1 + w * z) * Math.exp(-w * z)]); }
          const u = Math.min(t % 3, 2), z = L.scope(g, 0, .02, 1, .52, { title: '位置（目标 0）；灰粗线：连续控制，蓝：采样控制', x: [0, Tm], y: [-1.5, 1.5], xt: [.5, 1, 1.5, 2], yt: [-1, 1], cs: [{ P: s.C, c: 'gray', w: 8, a: .35 }, { P: s.X, c: s.ts >= 2000 / kd ? 'red' : 'blue', w: 3 }] }); const i = s.X.findIndex(p => p[0] >= u), pt = s.X[i < 0 ? s.X.length - 1 : i]; if (Math.abs(pt[1]) < 1.5) z.dot(u, pt[1], { r: 6, c: 'orange' }); const y = L.scope(g, 0, .56, 1, 1, { title: '控制量：每拍算一次，其余时间保持不变', x: [0, Tm], y: [-2, 2], xt: [.5, 1, 1.5, 2], yt: [-1, 1], xl: 't', cs: [{ P: s.U, c: 'green', w: 2.5 }] }); y.line(u, -2, u, 2, { c: 'purple', dash: true });
        },
        info: s => `失稳边界 \\(2/k_d\\) = <b>${fmt(2000 / s.kd, 0)}</b> ms，现在 ${s.ts} ms：<b class="${s.ts < 2000 / s.kd ? 'ok' : 'no'}">${s.ts < 200 / s.kd ? '很安全' : s.ts < 2000 / s.kd ? '稳定，但已经变形' : '失稳'}</b>`
      },
      {
        sec: 'D 落到实处', title: '积分饱和，和一套调参步骤',
        why: ['电机力矩有上限，控制器却不知道，积分会越攒越离谱。', '最后把所有旋钮放到一起，按步骤调出能用的 PID。', '日常：堵车时猛踩油门没用，路一通就窜出去｜工业现场：所有商用控制器都有抗饱和选项，调试手册的步骤也大致如此'],
        q: '电机已经出满力，积分还在往上加，会怎样？',
        body: R`<b>积分饱和</b>（windup）：力矩到顶后，误差一时消不掉，积分却继续累加，等到达目标时账上已攒了一大笔，只能靠冲过头来还。<b>抗饱和</b>：输出到顶且还要往同一方向推时，<b>暂停积分</b>。<br><b>调参步骤</b>：<br>① 能补偿的先补偿：重力、惯量；<br>② \(k_i=0\)，由 \(\omega_n\) 定 \(k_p\)，取 \(k_d=2\sqrt{Ik_p}\)；<br>③ 还剩固定误差，再从小往大加 \(k_i\)，不超过 \(k_pk_d/I\) 的一小部分；<br>④ 用大动作测试，打开抗饱和；<br>⑤ 换姿势、换负载，再查一遍。<br>画面：手臂从下垂举到水平，力矩上限 18 N·m。试着让三个指标都变绿。`,
        bodyS: '推一辆陷进泥里的车：推不动，越推越急，<b>憋了一肚子劲</b>；车突然出来了，人也跟着冲出去摔一跤。抗饱和就是：发现推不动时，别再往上攒劲。<br>先开关一次"抗饱和"，比较冲过头多少；再自己调三个旋钮，让下面的指标全部达标。',
        one: '先补偿，再 P、D，最后一点点 I，记得抗饱和。', next: '手臂能准确停在任何位置了。可是要是目标在桌子里面呢？',
        ex: { q: R`\(I=0.48\)，\(k_p=60\)，\(k_d=10.7\)（力矩形式）。积分增益的稳定上限是多少？`, s: [R`特征方程 \(Is^3+k_ds^2+k_ps+k_i=0\)`, R`\(k_dk_p>I\,k_i\Rightarrow k_i<10.7\times60/0.48\)`], a: R`约 \(1340\)；实际取 60 左右，留足余量` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'kp', label: R`\(k_p\)`, min: 10, max: 200, step: 5, val: 60 }, { k: 'ki', label: R`\(k_i\)`, min: 0, max: 400, step: 10, val: 150 }, { k: 'kd', label: R`\(k_d\)`, min: 1, max: 25, step: .5, val: 10.5 }, { type: 'chips', k: 'aw', label: '抗饱和', opts: [[0, '关'], [1, '开']], val: 0 }],
        draw(g, s, t) {
          const Tm = 4, lim = 18, key = [s.kp, s.ki, s.kd, s.aw].join(); if (s.key !== key) { s.key = key; s.P = sim1({ T: Tm, q0: rad(-90), qd: () => 0, lim, aw: s.aw, h: .001, ctl: (x, q, w, z, e) => s.kp * e + s.ki * z - s.kd * w }); const P = s.P; let i = P.length - 1; while (i > 0 && Math.abs(D(P[i][1])) < 1.8) i--; s.r = [Math.max(0, ...P.map(v => D(v[1]))), i >= P.length - 2 ? null : P[i + 1][0], Math.abs(D(P[P.length - 1][1]))]; }
          const u = Math.min(t % 5, Tm), r = at(s.P, u), p = g.panel(0, 0, .4, .56, { x: [-.6, .85], y: [-.8, .65], free: false, frame: false }); L.arm(p, [0], [.7], { c: 'gray', w: 6, a: .4 }); L.arm(p, [r[1]], [.7], { w: 14, base: false }); const a = L.scope(g, .43, .02, 1, .54, { title: '角度（°）', x: [0, Tm], y: [-100, 50], xt: [1, 2, 3, 4], yt: [-90, -45, 45], cs: [{ P: s.P.map(v => [v[0], clamp(D(v[1]), -300, 300)]), c: 'blue', w: 3.5 }], refs: [{ y: 0, c: 'gray' }] }); a.dot(u, clamp(D(r[1]), -100, 50), { r: 6, c: 'blue' }); const z = L.scope(g, 0, .59, 1, 1, { title: '绿：实际力矩（N·m），橙：积分项想要的力矩', x: [0, Tm], y: [-24, 90], xt: [1, 2, 3, 4], yt: [30, 60], xl: 't', cs: [{ P: s.P.map(v => [v[0], clamp(s.ki * v[5], -500, 500)]), c: 'orange', w: 3 }, { P: s.P.map(v => [v[0], v[3]]), c: 'green', w: 3 }], refs: [{ y: lim, c: 'red', label: '电机上限 18', dy: g.narrow ? -20 : null }] }); z.line(u, -24, u, 90, { c: 'purple', dash: true });
        },
        info(s) { if (!s.r) return ''; const k = (v, ok, u) => `<b class="${ok ? 'ok' : 'no'}">${v}${u}</b>`; return `冲过头 ${k(fmt(s.r[0], 1), s.r[0] < 5, '°')}（要求 &lt; 5°）　稳定用时 ${k(s.r[1] == null ? '超过 4' : fmt(s.r[1]), s.r[1] != null && s.r[1] < 1, ' s')}（&lt; 1 s）　最终误差 ${k(fmt(s.r[2]), s.r[2] < .3, '°')}（&lt; 0.3°）`; }
      }
    ],
    quiz: [
      { q: R`单位质量，\(k_p=64\)。临界阻尼需要的 \(k_d\) 是？`, o: ['8', '16', '32', '64'], a: 1, e: R`\(k_d=2\sqrt{k_p}=2\times8=16\)。` },
      { q: '特征根是 −2 ± 5j。系统的行为是？', o: ['稳定，边振荡边衰减', '稳定，没有振荡', '不稳定，振荡越来越大', '等幅振荡'], a: 0, e: '实部为负，所以衰减；虚部不为 0，所以带振荡。大约 4/2 = 2 秒后平息。' },
      { q: R`PID 单位质量系统 \(k_p=50,\ k_d=10\)。下面哪个 \(k_i\) 会不稳定？`, o: ['50', '200', '450', '600'], a: 3, e: R`稳定条件 \(k_i<k_pk_d=500\)。600 超过上限，有两个根进入右半平面。` },
      { q: 'PD 控制、无重力补偿的手臂停在目标下方 2°。把 P 增益加倍（仍稳定），误差大约变成？', o: ['0°', '4°', '1°', '2°'], a: 2, e: R`稳态误差 \(e_{ss}=\tau_d/k_p\)，增益加倍误差减半，但不会为 0。` },
      { q: 'PD + 重力补偿的稳定性证明里，V 的导数等于什么？', o: [R`\(-\dot{\mathbf q}^{\top}\mathbf K_d\dot{\mathbf q}\)`, R`\(-\mathbf e^{\top}\mathbf K_p\mathbf e\)`, R`\(\dot{\mathbf q}^{\top}\mathbf G\)`, '恒等于 0'], a: 0, e: '反对称性质消掉了惯性变化和科氏项，重力被补偿，弹簧能量与 P 项相消，只剩阻尼消耗的功率。' },
      { q: R`数字控制，\(k_d=40\)。采样周期取 60 ms 会怎样？`, o: ['照样很稳', '只是略慢', '会失稳', '稳态误差大'], a: 2, e: R`边界是 \(2/k_d=50\) ms。60 ms 时每拍的速度修正都过头，\(|1-k_dT_s|=1.4>1\)，振荡放大。` }
    ],
    drills: [
      { en: R`Joint: \(2\ddot q+3\dot q+8q=\tau\), regulated to 0 with \(\tau=-k_pq-k_d\dot q\). The closed-loop characteristic roots are required to be \(-4\pm4j\). Compute the gains, \(\omega_n\) and \(\zeta\).`, q: R`关节：\(2\ddot q+3\dot q+8q=\tau\)，调节到 0：\(\tau=-k_pq-k_d\dot q\)。要求闭环特征根 \(-4\pm4j\)。求增益、\(\omega_n\) 和 \(\zeta\)。`, s: [R`闭环：\(2s^2+(3+k_d)s+(8+k_p)=0\)`, R`期望：\((s+4)^2+16=s^2+8s+32\)，乘 2：\(2s^2+16s+64\)`, R`逐项对应`], a: R`\(k_d=13,\ k_p=56\)；\(\omega_n=\sqrt{32}=5.66\) rad/s，\(\zeta=8/(2\times5.66)=0.71\)` },
      { en: R`Unit mass with PID control: \(k_d=12,\ k_p=50\). (a) Use the Routh criterion to find the range of \(k_i\). (b) What is the oscillation frequency at the boundary? (c) Where is the remaining root?`, q: R`单位质量，PID：\(k_d=12,\ k_p=50\)。① 用 Routh 判据求 \(k_i\) 的范围；② 在边界上振荡频率多少？③ 其余那个根在哪？`, s: [R`\(s^3+12s^2+50s+k_i\)：\(12\times50>k_i>0\)`, R`边界 \(k_i=600\)，\(s=\pm j\sqrt{50}\)`, R`根之和 \(=-12\)`], a: R`① \(0<k_i<600\)；② \(7.07\) rad/s（约 1.1 Hz）；③ \(-12\)` },
      { en: R`Swinging arm with \(I=0.48\), \(mgr=11.77\) and friction \(b=0.25\). Write down the computed-torque control law for tracking \(q_d(t)\) with \(\omega_n=15\) rad/s and critical damping. If there is an unknown constant disturbance of 2 N·m, how large is the steady-state error?`, q: R`摆臂 \(I=0.48\)，\(mgr=11.77\)，摩擦 \(b=0.25\)。写出跟踪 \(q_d(t)\) 的计算力矩控制律，要求 \(\omega_n=15\) rad/s、临界阻尼；若有 2 N·m 的未知恒定扰动，稳态误差多大？`, s: [R`\(\tau=0.48\,u+0.25\dot q+11.77\cos q\)，\(u=\ddot q_d+30\dot e+225e\)`, R`有扰动时 \(0.48(\ddot e+30\dot e+225e)=2\)（取使误差为正的方向）`, R`稳态：\(e=2/(0.48\times225)\)`], a: R`\(e_{ss}=0.0185\) rad \(=1.06^\circ\)` },
      { en: R`A fellow student controls a 2R arm with only \(\boldsymbol\tau=\mathbf K_p\mathbf e-\mathbf K_d\dot{\mathbf q}\), without gravity compensation. (a) Which equation holds at rest? (b) What determines the size of the error? (c) State two modifications that do not change the gains.`, q: R`一位同学只给 2R 臂用 \(\boldsymbol\tau=\mathbf K_p\mathbf e-\mathbf K_d\dot{\mathbf q}\)，没有重力补偿。① 静止时满足什么方程？② 误差大小由什么决定？③ 不改增益，写出两种改法。`, s: [R`静止时 \(\dot{\mathbf q}=\ddot{\mathbf q}=\mathbf 0\)，动力学方程剩 \(\mathbf K_p\mathbf e=\mathbf G(\mathbf q)\)`, R`每个关节 \(e_i=G_i/k_{pi}\)：肩的负载大，误差也大`], a: R`① \(\mathbf K_p\mathbf e=\mathbf G(\mathbf q)\)；② 重力矩与增益之比；③ 加 \(\mathbf G(\mathbf q)\) 补偿（要模型），或加小的积分项（不要模型，须满足稳定条件并抗饱和）` }
    ],
    summary: [
      { t: '二阶系统', d: '固有频率管快慢，阻尼比管振荡', f: R`\omega_n=\sqrt{k/m},\ \ \zeta=\frac{b}{2\sqrt{km}}` },
      { t: 'PD 设计', d: '先定快慢，再取临界阻尼（单位质量）', f: R`k_p=\omega_n^2,\ \ k_d=2\sqrt{k_p}` },
      { t: '稳态误差', d: '恒定扰动留下误差，补偿或积分消除', f: R`e_{ss}=\tau_d/k_p` },
      { t: 'PID 稳定条件', d: 'Routh 判据，单位质量', f: R`0<k_i<k_p\,k_d` },
      { t: '计算力矩', d: '模型抵消非线性，各关节解耦', f: R`\boldsymbol\tau=\mathbf M(\ddot{\mathbf q}_d+\mathbf K_d\dot{\mathbf e}+\mathbf K_p\mathbf e)+\mathbf V+\mathbf G` },
      { t: 'Lyapunov', d: '能量只减不增，PD + 重力补偿必到目标', f: R`\dot V=-\dot{\mathbf q}^{\top}\mathbf K_d\dot{\mathbf q}\le0` }
    ],
    read: [
      { b: 'craig', s: '第 9、10 章', t: '读二阶系统和单关节控制，再读计算力矩控制' },
      { b: 'mr', s: '第 11 章 11.2、11.4 节', t: '读误差动态和力矩输入下的运动控制' }
    ]
  });
})();
