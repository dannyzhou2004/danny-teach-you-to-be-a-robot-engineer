/* ED160028 第 11 章：轨迹规划一，从路径到轨迹 */
(function () {
  const { fmt, rad, deg, range, add, sub, scale, dot, norm, unit, clamp, solve, mul, rt, expSO3, logSO3, axisAngle, cross, lerp } = LA, PI = Math.PI, B = window.LIB_ed160028, G = 9.81, L2 = [1, 1];
  const D = v => v + '°', V = (a, n = 2) => '(' + a.map(x => fmt(x, n)).join(', ') + ')';
  /* 比例曲线 0→1：返回 [位置, 速度, 加速度]，u = t/T */
  const cub = u => { u = clamp(u, 0, 1); return [3 * u * u - 2 * u ** 3, 6 * u - 6 * u * u, 6 - 12 * u]; };
  const quin = u => { u = clamp(u, 0, 1); return [10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5, 30 * u * u - 60 * u ** 3 + 30 * u ** 4, 60 * u - 180 * u * u + 120 * u ** 3]; };
  /* 梯形速度：距离 d，限速 v，限加速度 a */
  const trap = (d, v, a) => { const f = d >= v * v / a, ta = f ? v / a : Math.sqrt(d / a), T = f ? d / v + v / a : 2 * ta; return { full: f, ta, T, vp: a * ta, at(t) { t = clamp(t, 0, T); return t < ta ? [.5 * a * t * t, a * t, a] : t <= T - ta ? [a * ta * (t - ta / 2), a * ta, 0] : [d - .5 * a * (T - t) ** 2, a * (T - t), -a]; } }; };
  const three = (g, x0, T, u, rows) => rows.forEach((r, i) => B.plot(g, [x0, i / 3 + (i ? .01 : 0), 1, (i + 1) / 3 - .005], { title: r.n, x: [0, T], y: r.y, yt: r.yt, xt: range(5, k => T * k / 4), xn: range(5, k => fmt(T * k / 4, 2)), now: u, series: r.s || [{ f: r.f, c: r.c, w: 3, a: 0, to: T }] }));
  /* 跑道：两条直线 + 两个半圆，按弧长参数化。返回 [位置, 切线, 曲率向量] */
  const TL = 1.7, TR = .55, TT = 2 * TL + 2 * PI * TR;
  const track = s => { s = ((s % TT) + TT) % TT; if (s < TL) return [[-TL / 2 + s, -TR], [1, 0], [0, 0]]; s -= TL; if (s < PI * TR) { const a = -PI / 2 + s / TR; return [[TL / 2 + TR * Math.cos(a), TR * Math.sin(a)], [-Math.sin(a), Math.cos(a)], [-Math.cos(a) / TR, -Math.sin(a) / TR]]; } s -= PI * TR; if (s < TL) return [[TL / 2 - s, TR], [-1, 0], [0, 0]]; s -= TL; const a = PI / 2 + s / TR; return [[-TL / 2 + TR * Math.cos(a), TR * Math.sin(a)], [-Math.sin(a), Math.cos(a)], [-Math.cos(a) / TR, -Math.sin(a) / TR]]; };
  /* 过三点的圆 */
  const circ3 = (a, b, c) => { const M = [scale(sub(b, a), 2), scale(sub(c, a), 2)], r = [dot(b, b) - dot(a, a), dot(c, c) - dot(a, a)]; if (Math.abs(M[0][0] * M[1][1] - M[0][1] * M[1][0]) < .02) return null; const m = solve(M, r), R = norm(sub(a, m)), an = p => Math.atan2(p[1] - m[1], p[0] - m[0]), w = x => ((x % (2 * PI)) + 2 * PI) % (2 * PI), a0 = an(a), db = w(an(b) - a0), dc = w(an(c) - a0); return { m, R, a0, da: db < dc ? dc : dc - 2 * PI }; };

  RCI.chapter(11, {
    title: '轨迹规划一：从路径到轨迹', en: 'Bahn und Trajektorie / Paths and Trajectories',
    intro: { need: R`求导和多项式，第 5 章的逆运动学，第 8、9 章的"加速度要力矩，力矩有上限"。`, goals: ['区分路径和轨迹，会用链式法则由 s(t) 算速度和加速度', '写出直线段和圆弧段的参数式', '说出 PTP 和 LIN 的区别与各自风险', '会算三次多项式、梯形速度和多轴同步', '会给过路点做过渡，会对姿态插值'] },
    steps: [
      {
        sec: 'A 路径与时间', title: '路径和轨迹：差一个时间表',
        why: ['前面学会了"给定运动，算力矩"。那运动从哪来？要先规划。', '把"走哪里"和"什么时候走到"分开想，问题一下简单很多。', '日常：导航给出路线（路径），你自己决定哪段开快、哪段开慢（时间安排）｜工业现场：喷涂要求路径不变、速度恒定，搬运只求最快'],
        q: '"走哪里"和"何时到哪里"，有什么区别？',
        body: R`<b>路径</b>（Bahn / path）：一条几何曲线 \(\mathbf x(s)\)，\(s\) 是<b>路径参数</b>（常取走过的长度，或从 0 到 1）。只说经过哪些点。<br><b>轨迹</b>（Trajektorie / trajectory）：再加一张时间表 \(s(t)\)，合成\[\mathbf x(t)=\mathbf x\big(s(t)\big)\]规划因此分两步：<ol><li>几何：避开障碍，过指定点 → \(\mathbf x(s)\)</li><li>时间：满足速度、加速度、力矩上限 → \(s(t)\)</li></ol>两步可以在<b>关节空间</b>做，也可以在<b>工作空间</b>做。`,
        bodyS: '同一条山路，有人匀速跑完，有人慢起慢停，有人半路歇脚拍照。脚印一模一样，<b>时间表</b>完全不同。<br>画面里的小圆点是每隔相同时间留下的脚印：挤在一起说明走得慢，拉得开说明走得快。右图就是时间表。',
        one: '路径管"走哪里"，轨迹 = 路径 + 时间表 s(t)。', next: '有了时间表，速度和加速度怎么算？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'md', label: '时间表', opts: [['u', '匀速'], ['q', '慢起慢停'], ['p', '中途歇脚']], val: 'q' }],
        draw(g, s, t) {
          const T = 4, f = u => s.md === 'u' ? u : s.md === 'q' ? quin(u)[0] : u < .4 ? .5 * quin(u / .4)[0] : u < .6 ? .5 : .5 + .5 * quin((u - .6) / .4)[0], C = z => [z * 6 - 3, 1.3 * Math.sin(z * 5.2) + .5 * Math.cos(z * 2)], u = Math.min(1, (t % 5) / T), A = g.panel(0, 0, .6, 1, { x: [-3.4, 3.4], y: [-2.6, 2.6], free: false, title: '走过的路（脚印间隔 0.2 s）' }); A.path(range(81, i => C(i / 80)), { c: 'gray', w: 6, a: .35 }); range(Math.floor(u * T / .2 + 1e-6) + 1, i => A.dot(...C(f(i * .2 / T)), { r: 4, c: 'orange' })); A.dot(...C(f(u)), { r: 11, c: 'red', ring: 'white' }); A.text(...C(0), '起点', { fs: 13, bold: 1, dy: -20 }); A.text(...C(1), '终点', { fs: 13, bold: 1, dy: -20 });
          B.plot(g, [.62, 0, 1, 1], { title: '时间表 s(t)', x: [0, T], y: [0, 1], xt: [0, 1, 2, 3, 4], yt: [0, .25, .5, .75, 1], yn: ['0', '0.25', '0.5', '0.75', '1'], xl: 't / s', now: u * T, series: [{ f: x => f(x / T), c: 'blue', w: 3 }] }).dot(u * T, f(u), { r: 7, c: 'red', ring: 'white' }); s.o = f(u);
        },
        info: s => `此刻走了全程的 <b>${fmt(100 * (s.o || 0), 0)}%</b>`
      },
      {
        sec: 'A 路径与时间', title: '链式法则：由时间表求加速度',
        g: { q: '沿圆角跑道以<b>恒定</b>快慢行驶。从直道进入弯道的那一刻，加速度？', o: ['一直是 0，快慢并没有变化', '立刻出现，指向弯道内侧', '慢慢变大，沿着前进的方向'], a: 1, why: '快慢不变，但方向在变，方向改变也是加速度，大小 v²/R，指向圆心。直道的曲率是 0，弯道是 1/R，所以是一下子跳出来的。' },
        why: ['机器人的力矩管的是加速度。有了路径和时间表，先得算出加速度。', '加速度算漏一项，力矩就可能超限。', '日常：开车走一段有直道也有弯道的路｜工业现场：激光切割走小圆角时，速度要专门设定'],
        q: '由 x(s) 和 s(t) 怎样得到速度和加速度？',
        body: R`记 \(\mathbf x'=\dfrac{d\mathbf x}{ds}\)，\(\dot s=\dfrac{ds}{dt}\)。链式法则加乘积法则：\[\dot{\mathbf x}=\mathbf x'\,\dot s\]\[\ddot{\mathbf x}=\underbrace{\mathbf x'\,\ddot s}_{\text{切向：变快慢}}+\underbrace{\mathbf x''\,\dot s^2}_{\text{法向：变方向}}\]\(s\) 取弧长时 \(\|\mathbf x'\|=1\)（单位切线），\(\|\mathbf x''\|=1/R\) 是<b>曲率</b>（Krümmung），\(R\) 是弯道半径。速度加倍，第二项变 4 倍。关节空间的路径 \(\mathbf q(s)\) 用同样两条公式。`,
        bodyS: '开车时脚下管一种加速度（踩油门、刹车），手上管另一种（打方向盘）。<b>匀速过弯</b>，脚没动，身体照样被甩。<br>绿箭头是方向盘那一份，橙箭头是油门那一份。看车从直道进弯的瞬间，绿箭头突然跳出来。',
        one: R`\(\ddot{\mathbf x}=\mathbf x'\ddot s+\mathbf x''\dot s^2\)：变快慢 + 变方向。`, next: '最常用的两种路径，直线和圆弧，怎么写成 x(s)？',
        ex: { q: R`末端沿半径 0.3 m 的圆弧以 0.6 m/s 匀速走。加速度多大？同时以 0.9 m/s² 加快呢？`, s: [R`法向：\(\dot s^2/R=0.36/0.3=1.2\) m/s²`, R`切向 0.9，两者垂直：\(\sqrt{1.2^2+0.9^2}\)`], a: '1.2 m/s²；1.5 m/s²' },
        mis: R`漏掉 \(\mathbf x''\dot s^2\)，只算 \(\mathbf x'\ddot s\)——直线上没错，弯道上就少算了向心那一份。`,
        scene: '2d', view: { x: [-1.9, 1.9], y: [-1.5, 1.5] },
        knobs: [{ k: 'v', label: R`快慢 \(\dot s\)`, min: .2, max: 1.4, step: .1, val: .8, unit: ' m/s' }, { type: 'chips', k: 'md', label: '驾驶方式', opts: [['c', '恒速'], ['w', '忽快忽慢']], val: 'c' }],
        init(s) { s.S = .2; s.ph = 0; },
        draw(g, s, t, dt) {
          dt = Math.min(dt, .05); s.ph += dt; const sd = s.locked ? 0 : s.md === 'c' ? s.v : s.v * (1 + .5 * Math.sin(1.6 * s.ph)), sdd = s.md === 'c' ? 0 : s.v * .8 * Math.cos(1.6 * s.ph); s.S += sd * dt; const [p, e, k] = track(s.S), an = scale(k, sd * sd), at = scale(e, sdd), P = range(121, i => track(i * TT / 120)[0]); g.path(P, { c: 'gray', w: 26, a: .22, close: true }); g.path(P, { c: 'mut', w: 1.5, dash: true, close: true }); if (!s.locked) { g.arrow(...p, ...add(p, scale(e, .5 * sd)), { c: 'blue', w: 4 }); g.text(...add(p, scale(e, .5 * sd)), '速度', { c: 'blue', bold: 1, fs: 13, dy: -14 }); if (norm(an) > .05) { const q = add(p, scale(an, .28)); g.arrow(...p, ...q, { c: 'green', w: 5 }); g.text(...q, '法向', { c: 'green', bold: 1, fs: 13, dx: -p[0] > 0 ? 18 : -18, dy: 16 }); } if (norm(at) > .08) { const q = add(p, scale(at, .45)); g.arrow(...p, ...q, { c: 'orange', w: 5 }); g.text(...q, '切向', { c: 'orange', bold: 1, fs: 13, dy: 18 }); } } g.dot(...p, { r: 12, c: 'red', ring: 'white' }); g.text(0, 0, '弯道半径 0.55 m', { c: 'mut' }); s.o = [sd, norm(an), Math.abs(sdd)];
        },
        info: s => s.o && !s.locked ? `快慢 ${fmt(s.o[0])} m/s；法向 \\(\\dot s^2/R\\) = <b>${fmt(s.o[1])}</b>，切向 ${fmt(s.o[2])} m/s²` : ''
      },
      {
        sec: 'A 路径与时间', title: '直线段和圆弧段',
        why: ['工业机器人的程序绝大多数由这两种段拼成。', '写成弧长参数，时间表就能直接套上去，和形状无关。', '日常：圆规和直尺能画出大部分图形｜工业现场：示教一条圆弧，只要让机器人碰三个点'],
        q: '已知起点终点（圆弧再加一个中间点），x(s) 怎么写？',
        body: R`<b>直线</b>（LIN）：起点 \(\mathbf x_0\)，终点 \(\mathbf x_1\)，长 \(L=\|\mathbf x_1-\mathbf x_0\|\)\[\mathbf x(s)=\mathbf x_0+s\,\frac{\mathbf x_1-\mathbf x_0}{L},\qquad 0\le s\le L\]<b>圆弧</b>（CIRC，Kreisbahn）：圆心 \(\mathbf m\)，半径 \(R\)，圆平面里两个互相垂直的单位向量 \(\mathbf e_1,\mathbf e_2\)（\(\mathbf e_1\) 指向起点）\[\mathbf x(s)=\mathbf m+R\cos\frac sR\,\mathbf e_1+R\sin\frac sR\,\mathbf e_2\]圆心由三个示教点求：它到三点等距，也就是两条<b>中垂线的交点</b>。空间中三点先确定圆平面，再在平面里算。`,
        bodyS: '三个点就能定一个圆：把相邻两点连起来，各画一条<b>正中垂直的线</b>，两条线的交点就是圆心。<br>拖动 A、B、C：B 在哪一侧，圆弧就从哪一侧绕过去。三点快成一条直线时，圆会变得巨大，最后退化成直线。',
        one: '直线用起点 + 方向 × 长度；圆弧由三点定圆心，再用 cos、sin。', next: '末端走直线，和"每个关节直接转过去"一样吗？',
        ex: { q: R`示教点 A(0.5, 0)、B(0.3, 0.2)、C(0.1, 0) m。求圆心、半径、弧长；以 0.25 m/s 走完要多久？`, s: [R`AC 的中垂线：\(x=0.3\)`, R`AB 中点 (0.4, 0.1)，中垂线方向 (1, 1)：\(y=x-0.3\)`, R`交点 (0.3, 0)，\(R=0.2\)；半圆弧长 \(\pi R=0.628\) m`, R`\(0.628/0.25=2.51\) s`], a: '圆心 (0.3, 0)，R = 0.2 m，弧长 0.628 m，2.51 s（不计起停）' },
        scene: '2d', view: { x: [-2.4, 2.4], y: [-1.9, 1.9] }, drag: '拖动 A、B、C 三个点',
        init(s) { s.a = [-1.3, -.6]; s.b = [.1, 1]; s.c = [1.4, -.3]; },
        draw(g, s, t) {
          g.grid(.5); const k = circ3(s.a, s.b, s.c); if (k && k.R < 12) { g.circle(...k.m, k.R, { c: 'grid', w: 1.5, dash: true }); const pt = u => [k.m[0] + k.R * Math.cos(k.a0 + k.da * u), k.m[1] + k.R * Math.sin(k.a0 + k.da * u)]; [[s.a, s.b], [s.b, s.c]].forEach(([p, q]) => { const m = lerp(p, q, .5), d = sub(q, p), n = unit([-d[1], d[0]]); g.line(...p, ...q, { c: 'sky', w: 1.5 }); g.line(...sub(m, scale(n, 3)), ...add(m, scale(n, 3)), { c: 'green', dash: true, w: 1.3 }); }); g.path(range(61, i => pt(i / 60)), { c: 'blue', w: 5 }); g.dot(...k.m, { r: 6, c: 'green' }); g.text(...k.m, '圆心', { c: 'green', bold: 1, fs: 13, dy: 18 }); const u = quin((t % 3.5) / 2.8)[0], p = pt(u); g.line(...k.m, ...p, { c: 'orange', w: 2 }); g.dot(...p, { r: 9, c: 'red', ring: 'white' }); s.o = [k.R, Math.abs(k.da) * k.R]; } else { g.line(...s.a, ...s.b, { c: 'blue', w: 5 }); g.line(...s.b, ...s.c, { c: 'blue', w: 5 }); s.o = null; } [['a', 'A'], ['b', 'B'], ['c', 'C']].forEach(([n, l]) => g.handle(n, s[n], { c: 'purple', r: 11, label: l, min: [-2.3, -1.8], max: [2.3, 1.8] }));
        },
        info: s => s.o ? `半径 ${fmt(s.o[0])} m，弧长 <b>${fmt(s.o[1])}</b> m` : '三点几乎在一条直线上，当作直线走'
      },
      {
        sec: 'A 路径与时间', title: 'PTP 与 LIN：两种插补方式',
        g: { q: '让两个关节同时出发、同时到达，各自匀速从起点角度转到终点角度。末端走什么线？', o: ['一条笔直的线', '一条弯曲的线', '正好一段圆弧'], a: 1, why: '末端位置是角度的 cos、sin 组合，角度均匀变化，位置不会均匀变化。关节空间的直线，搬到工作空间就弯了。' },
        why: ['规划可以在关节里做，也可以在末端做，两种做法各有用处。', '选错了会撞夹具，或者在奇异附近关节飞转报警。', '日常：从门口走到桌边，路线不只一种｜工业现场：示教器上每一段运动都要选一种插补方式'],
        q: '在哪个空间里插补，有什么差别？',
        body: R`<table><tr><th></th><th>PTP（关节插补）</th><th>LIN / CIRC（工作空间插补）</th></tr><tr><td>给什么</td><td>起、终点关节角</td><td>末端路径 \(\mathbf x(s)\)</td></tr><tr><td>逆运动学</td><td>只算两端</td><td>每个周期都算</td></tr><tr><td>末端路径</td><td>弯曲，不易预料</td><td>精确</td></tr><tr><td>奇异</td><td>不受影响</td><td>可能关节超速</td></tr><tr><td>速度</td><td>最快</td><td>较慢</td></tr></table>PTP = Punkt-zu-Punkt。LIN 中途还可能<b>走出工作空间</b>，或要求换一种姿势（肘上变肘下），这在直线中间做不到。`,
        bodyS: '一个人两只胳膊关节各转各的，手的路线是弯的，但<b>最省事</b>。要求手沿桌边画直线，两个关节就得时快时慢地配合。<br>把线拖到离底座很近的地方：LIN 模式下，右图的关节转速会冲出一个尖峰，这就是第 5 章的奇异在捣乱。',
        one: 'PTP 快、不怕奇异、路线弯；LIN 路线准、要逆解、怕奇异。', next: '路径有了，时间表 s(t) 怎么设计才平稳？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '拖动 A 和 B',
        knobs: [{ type: 'chips', k: 'md', label: '手臂按哪种方式走', opts: [['p', 'PTP'], ['l', 'LIN']], val: 'l' }],
        init(s) { s.a = [1.6, .35]; s.b = [-1.1, .75]; },
        draw(g, s, t) {
          const A = g.panel(0, 0, .56, 1, { x: [-2.1, 2.1], y: [-1.3, 2.1], free: false }), fix = p => { const r = norm(p); if (r > 1.95) { p[0] *= 1.95 / r; p[1] *= 1.95 / r; } if (r < .12) p[1] += .12; }; fix(s.a); fix(s.b); const R1 = B.memo(s, 'R', [s.a, s.b], () => { const n = 100, qa = B.ik2(...s.a, 1, 1, 1), L = []; let pr = qa; range(n + 1, i => { const z = quin(i / n)[0], x = lerp(s.a, s.b, z), q = B.ik2(x[0], x[1], 1, 1, 1) || pr; const w = q.map((v, k) => pr[k] + LA.wrap(v - pr[k])); L.push(w); pr = w; }); const qb = L[n], Pq = range(n + 1, i => add(qa, scale(sub(qb, qa), quin(i / n)[0]))), dv = Q => Q.map((q, i) => scale(sub(Q[Math.min(n, i + 1)], Q[Math.max(0, i - 1)]), n / 2 / (i && i < n ? 1 : .5) / 2)); return { L, Pq, vl: dv(L), vp: dv(Pq) }; }), u = s.locked ? 0 : Math.min(1, (t % 2.8) / 2.2), i = Math.round(u * 100), Q = s.md === 'p' ? R1.Pq : R1.L, W = s.md === 'p' ? R1.vp : R1.vl; A.circle(0, 0, 2, { c: 'grid', dash: true }); B.base2(A, 0, 0, { w: .26 }); if (!s.locked) A.path(R1.Pq.map(q => B.fk(q, L2)[2]), { c: 'orange', w: 3, dash: s.md !== 'p' }); if (!s.locked) A.line(...s.a, ...s.b, { c: 'green', w: 3, dash: s.md !== 'l' }); B.arm2(A, B.fk(Q[i], L2), { a: .85, w: 10 }); A.handle('a', s.a, { c: 'purple', r: 10, label: 'A' }); A.handle('b', s.b, { c: 'purple', r: 10, label: 'B' }); if (!s.locked) A.text(0, -1.15, '橙 PTP　绿 LIN', { fs: 13, c: 'mut' });
          const m = Math.max(5, Math.min(30, Math.ceil(Math.max(...R1.vl.flat().map(Math.abs)) / 5) * 5)); B.plot(g, [.58, 0, 1, 1], { title: '关节转速 / rad/s（全程 2 s）', x: [0, 1], y: [-m, m], xt: [0, .5, 1], yt: [-m, -m / 2, 0, m / 2, m], xl: 't / T', now: u, legend: [['q₁', 'blue'], ['q₂', 'red']], series: s.locked ? [] : [{ pts: W.map((w, k) => [k / 100, w[0]]), c: 'blue' }, { pts: W.map((w, k) => [k / 100, w[1]]), c: 'red' }] }); s.o = [Math.max(...R1.vp.flat().map(Math.abs)), Math.max(...R1.vl.flat().map(Math.abs))];
        },
        info: s => s.o && !s.locked ? `最高关节转速：PTP ${fmt(s.o[0], 1)}，LIN <b>${fmt(s.o[1], 1)}</b> rad/s` : ''
      },
      {
        sec: 'B 时间安排', title: '三次多项式：平稳起停',
        why: ['直接匀速走，起点和终点速度突跳，加速度无穷大。', '三次多项式是满足"两端位置和速度"的最简单曲线，手算就能做。', '日常：电梯慢慢起、慢慢停｜工业现场：考试和入门控制器里最常见的插补'],
        q: '起点、终点的位置和速度都给定，中间怎么走？',
        body: R`4 个条件 → 4 个系数，用三次多项式 \(q(t)=a_0+a_1t+a_2t^2+a_3t^3\)。令 \(\Delta=q_e-q_0\)，\(T\) 为总时间，两端速度 \(\dot q_0,\dot q_e\)：\[\begin{aligned}a_0&=q_0,\quad a_1=\dot q_0\\a_2&=\frac{3\Delta-(2\dot q_0+\dot q_e)T}{T^2}\\a_3&=\frac{-2\Delta+(\dot q_0+\dot q_e)T}{T^3}\end{aligned}\]两端都静止时：中点速度最大 \(1.5\,\Delta/T\)，两端加速度最大 \(6\,\Delta/T^2\)。加速度在起点从 0 <b>跳</b>到最大值。`,
        bodyS: '把球从这头推到那头，要求开始时不动、到达时也不动。最自然的做法：前一半用力越来越小地推，后一半越来越大地拉住。<br>三张图从上到下是位置、速度、加速度。看最下面那条斜线：<b>一开始就是最大值</b>，这正是下一步要改进的地方。',
        one: '4 个条件配三次多项式；加速度在两端会跳变。', next: '加速度跳变有什么坏处？',
        hard: R`两端静止时：\(q(T)=\Delta\)（取 \(q_0=0\)）与 \(\dot q(T)=0\) 给出 \[a_2T^2+a_3T^3=\Delta,\qquad 2a_2T+3a_3T^2=0\]由第二式 \(a_2=-\tfrac32a_3T\)，代入第一式 \(-\tfrac12a_3T^3=\Delta\)，得 \(a_3=-2\Delta/T^3\)，\(a_2=3\Delta/T^2\)。`,
        ex: { q: R`关节从 10° 转到 70°，2 s，两端静止。求系数、1 s 时的角度、最大速度和最大加速度。`, s: [R`\(\Delta=60\)：\(a_2=3\cdot60/4=45\)，\(a_3=-2\cdot60/8=-15\)`, R`\(q(1)=10+45-15=40^\circ\)（正好中点）`, R`\(\dot q_{\max}=1.5\times60/2=45\) °/s；\(\ddot q_{\max}=6\times60/4=90\) °/s²`], a: R`\(q(t)=10+45t^2-15t^3\)；40°；45 °/s；90 °/s²` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'T', label: '总时间 T', min: 1, max: 4, step: .25, val: 2, unit: ' s' }, { k: 'v0', label: '起点速度', min: -60, max: 60, step: 10, val: 0, unit: ' °/s' }, { k: 've', label: '终点速度', min: -60, max: 60, step: 10, val: 0, unit: ' °/s' }],
        draw(g, s, t) {
          const T = s.T, d = 60, a2 = (3 * d - (2 * s.v0 + s.ve) * T) / T ** 2, a3 = (-2 * d + (s.v0 + s.ve) * T) / T ** 3, q = x => 10 + s.v0 * x + a2 * x * x + a3 * x ** 3, v = x => s.v0 + 2 * a2 * x + 3 * a3 * x * x, a = x => 2 * a2 + 6 * a3 * x, u = Math.min(T, t % (T + .8)), A = g.panel(0, 0, .4, 1, { x: [-.5, 1.6], y: [-1, 1.7], free: false }), e = x => [1.3 * Math.cos(rad(x)), 1.3 * Math.sin(rad(x))]; B.base2(A, 0, 0, { w: .22 }); [10, 70].forEach(x => { A.line(0, 0, ...e(x), { c: 'gray', dash: true, w: 1.5 }); A.text(...scale(e(x), 1.1), x + '°', { fs: 13, c: 'mut' }); }); B.arm2(A, [[0, 0], e(q(u))], { w: 12 }); const mv = Math.max(90, Math.ceil(Math.max(...range(21, k => Math.abs(v(k * T / 20)))) / 30) * 30), ma = Math.max(180, Math.ceil(Math.max(Math.abs(a(0)), Math.abs(a(T))) / 60) * 60); three(g, .42, T, u, [{ n: '角度 / °', y: [-20, 110], yt: [0, 50, 100], f: q, c: 'blue' }, { n: '速度 / °/s', y: [-mv, mv], yt: [-mv, 0, mv], f: v, c: 'green' }, { n: '加速度 / °/s²', y: [-ma, ma], yt: [-ma, 0, ma], f: a, c: 'red' }]); s.o = [a2, a3, a(0)];
        },
        info: s => s.o ? `\\(a_2\\) = ${fmt(s.o[0], 1)}，\\(a_3\\) = ${fmt(s.o[1], 1)}；起点加速度从 0 跳到 <b>${fmt(s.o[2], 0)}</b> °/s²` : ''
      },
      {
        sec: 'B 时间安排', title: '五次多项式与加加速度',
        why: ['加速度一跳，力矩就跳，等于敲了机器人一锤子，手臂会抖。', '柔性关节的固有频率只有几赫兹（第 9 章），一敲就响。', '日常：公交车急刹车停住的那一下，人会往回晃｜工业现场：搬液体、贴片、精密装配都要限制加加速度'],
        q: '怎样让加速度也连续？',
        body: R`加速度的变化率叫<b>加加速度</b>（Ruck / jerk）\(\dddot q\)，写作 \(d\ddot q/dt\)。让两端的加速度也为 0，共 6 个条件，用<b>五次多项式</b>。两端静止时，记 \(u=t/T\)：\[q(t)=q_0+\Delta\,(10u^3-15u^4+6u^5)\]最大速度 \(1.875\,\Delta/T\)，最大加速度 \(5.77\,\Delta/T^2\)。加速度从 0 开始、回到 0，加加速度有限。代价：同样时间里峰值速度比三次高 25%。也可以用<b>带 S 形加速段的梯形速度</b>（Ruckbegrenzung）达到同样目的。`,
        bodyS: '手里提着一只晃悠悠的袋子走路：猛地起步、猛地停下，袋子会来回甩。起步时先<b>轻轻带一下</b>再加力，袋子就老实得多。<br>三只袋子走同样距离、用同样时间，只是加速方式不同。看停下以后谁晃得最小。',
        one: '五次多项式让加速度从零开始、回到零，停下来不抖。', next: '工厂里还有一种更常见、更快的时间表，是什么？',
        ex: { q: R`同一个动作（10° → 70°，2 s）改用五次多项式。求 1 s 时的角度、最大速度、最大加速度。`, s: [R`\(u=0.5\)：\(10/8-15/16+6/32=0.5\)，\(q=10+30=40^\circ\)`, R`\(\dot q_{\max}=1.875\times60/2=56.25\) °/s`, R`\(\ddot q_{\max}=5.774\times60/4=86.6\) °/s²`], a: '40°，56.25 °/s，86.6 °/s²' },
        note: '残余晃动和"用时是固有周期的几倍"有关。动作比一个周期还短时，五次多项式也压不住，把用时拖短就能看到。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'T', label: '用时', min: .4, max: 1.6, step: .1, val: .8, unit: ' s' }],
        draw(g, s, t) {
          const w = 2 * PI * 2.5, tr = u => { u = clamp(u, 0, 1); return u < .25 ? u * u / .375 : u < .75 ? (u - .125) / .75 : 1 - (1 - u) ** 2 / .375; }, F = [tr, u => cub(u)[0], u => quin(u)[0]], N = ['梯形速度', '三次', '五次'], C = ['orange', 'green', 'blue'], S = B.memo(s, 'S', s.T, () => F.map(f => B.sim((x, u) => [x[1], w * w * (f(u / s.T) - x[0]) - .25 * x[1]], [0, 0], s.T + 2, .004, 2))), u = t % (s.T + 2.4), A = g.panel(0, 0, 1, .5, { x: [-.25, 1.5], y: [0, 3], free: true, title: '小车走 1 m 后停下，看吊着的袋子（晃动放大 3 倍）' }); s.o = S.map(q => Math.max(...q.filter(r => r.t > s.T + .02).map(r => Math.abs(r.x[0] - 1)))); F.forEach((f, i) => { const y = 2.6 - i * .95, x = f(u / s.T), z = B.at(S[i], u).x[0], b = x + 3 * (z - x); A.line(-.02, y, 1.42, y, { c: 'grid', w: 3 }); A.rect(x - .05, y - .06, .1, .18, { fill: C[i], c: C[i], fa: .8 }); A.line(x, y - .06, b, y - .52, { c: 'ink', w: 2 }); A.dot(b, y - .56, { r: 10, c: C[i] }); A.text(-.1, y, N[i], { c: C[i], bold: 1, fs: 13, dx: -14 }); });
          B.plot(g, [0, .52, .49, 1], { title: '小车加速度（1/T² 倍）', x: [0, 1], y: [-7, 7], xt: [0, .5, 1], yt: [-6, 0, 6], xl: 't / T', series: [{ pts: [[0, 0], [0, 5.33], [.25, 5.33], [.25, 0], [.75, 0], [.75, -5.33], [1, -5.33], [1, 0]], c: 'orange' }, { pts: [[0, 0], [0, 6], [1, -6], [1, 0]], c: 'green' }, { f: x => quin(x)[2], c: 'blue' }] }); const e = Math.max(.1, Math.ceil(Math.max(...s.o) * 10) / 10); B.plot(g, [.51, .52, 1, 1], { title: '停下后袋子偏离 / m', x: [0, 2], y: [-e, e], xt: [0, .5, 1, 1.5, 2], yt: [-e, 0, e], xl: '停下后 / s', now: Math.max(0, u - s.T), series: S.map((q, i) => ({ pts: q.filter(r => r.t >= s.T).map(r => [r.t - s.T, r.x[0] - 1]), c: C[i] })) });
        },
        info: s => s.o ? `停下后最大晃动：梯形 ${fmt(100 * s.o[0], 1)}，三次 ${fmt(100 * s.o[1], 1)}，五次 <b>${fmt(100 * s.o[2], 1)}</b> cm（袋子固有周期 0.4 s）` : ''
      },
      {
        sec: 'B 时间安排', title: '梯形速度：限速下最快',
        why: ['多项式只在一瞬间用满速度上限，别的时候都在浪费。', '电机的限速、限加速度都给定时，最快的走法就是"猛加、匀速、猛减"。', '日常：两个路口之间，最快的开法是加到限速、匀速、再刹车｜工业现场：几乎所有工业控制器的默认时间表'],
        q: '速度和加速度都有上限，最短多久能走完？',
        body: R`<b>梯形速度曲线</b>（Trapezprofil）：以 \(a\) 加速到 \(v\)，匀速，再以 \(a\) 减速。距离 \(\Delta\)：\[t_a=\frac va,\qquad T=\frac{\Delta}{v}+\frac va\]前提是走得到限速：加速和减速共用掉 \(v^2/a\)，所以要 \(\Delta\ge v^2/a\)。更短时变成<b>三角形</b>：\[T=2\sqrt{\frac\Delta a},\qquad v_{\text{峰}}=\sqrt{a\,\Delta}\]记法：速度图下的<b>面积</b>就是距离。它的加速度仍有跳变，所以高级控制器把拐角磨圆（S 形）。`,
        bodyS: '开车去下一个路口：远的话，踩油门到限速，稳稳开一段，再刹车；近的话，还没到限速就得松油门，速度图从梯形变成<b>三角形</b>。<br>阴影面积就是走的距离。把距离往小拖，看平顶越来越窄，直到消失。',
        one: R`\(T=\Delta/v+v/a\)；距离短于 \(v^2/a\) 时退化为三角形。`, next: '几个关节距离不同，怎样一起到？',
        ex: { q: R`关节转 90°，限速 60 °/s，限加速度 120 °/s²。求总时间和匀速段时长；若只转 20° 呢？`, s: [R`\(v^2/a=30^\circ\lt90^\circ\)，梯形`, R`\(t_a=0.5\) s，\(T=1.5+0.5=2.0\) s，匀速 \(2-2\times0.5=1\) s`, R`20° < 30°：三角形，\(T=2\sqrt{20/120}=0.816\) s，峰值 \(\sqrt{120\times20}=49\) °/s`], a: '2.0 s（匀速 1.0 s）；0.82 s（到不了限速）' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'd', label: '转角', min: 5, max: 150, step: 5, val: 90, fmt: D }, { k: 'v', label: '限速', min: 20, max: 120, step: 10, val: 60, unit: ' °/s' }, { k: 'a', label: '限加速度', min: 40, max: 300, step: 20, val: 120, unit: ' °/s²' }],
        draw(g, s, t) {
          const z = trap(s.d, s.v, s.a), u = Math.min(z.T, t % (z.T + .8)), X = Math.max(1, Math.ceil(z.T * 2) / 2), P = B.plot(g, [0, 0, 1, .5], { title: '速度 / °/s（阴影面积 = 转角）', x: [0, X], y: [0, 130], xt: range(5, k => X * k / 4), xn: range(5, k => fmt(X * k / 4, 2)), yt: [0, 30, 60, 90, 120], now: u, series: [{ f: () => s.v, c: 'mut', dash: true, w: 1.5 }] }); const pts = [[0, 0], [z.ta, z.vp], [z.T - z.ta, z.vp], [z.T, 0]]; P.poly(pts, { fill: 'green', fa: .25, c: 'green', w: 3 }); P.text(z.T / 2, z.vp / 2, fmt(s.d, 0) + '°', { c: 'green', bold: 1, fs: 18 }); P.text(X, s.v, '限速', { c: 'mut', fs: 12, align: 'right', dy: -9 }); P.dot(u, z.at(u)[1], { r: 7, c: 'red', ring: 'white' });
          B.plot(g, [0, .52, .49, 1], { title: '转角 / °', x: [0, X], y: [0, 160], xt: [0, X / 2, X], xn: ['0', fmt(X / 2, 2), fmt(X, 2)], yt: [0, 50, 100, 150], now: u, series: [{ f: x => z.at(x)[0], c: 'blue', w: 3 }] }); const m = 320; B.plot(g, [.51, .52, 1, 1], { title: '加速度 / °/s²', x: [0, X], y: [-m, m], xt: [0, X / 2, X], xn: ['0', fmt(X / 2, 2), fmt(X, 2)], yt: [-300, 0, 300], now: u, series: [{ pts: [[0, 0], [0, s.a], [z.ta, s.a], [z.ta, 0], [z.T - z.ta, 0], [z.T - z.ta, -s.a], [z.T, -s.a], [z.T, 0]], c: 'red' }] }); s.o = z;
        },
        info: s => s.o ? `${s.o.full ? '梯形' : '<b>三角形</b>'}：总时间 <b>${fmt(s.o.T)}</b> s，加速 ${fmt(s.o.ta)} s，峰值 ${fmt(s.o.vp, 0)} °/s` : ''
      },
      {
        sec: 'B 时间安排', title: '多轴同步：等最慢的那个',
        why: ['每个关节各按最快走，到达时间不一样，末端路线难以预料。', '反正要等最慢的，不如让快的慢下来，磨损和振动都更小。', '日常：几个人一起出门聚餐，约好同时到，住得近的晚点走或慢点走｜工业现场：控制器里的 PTP 默认就是同步 PTP'],
        q: '几个关节转角不同、限速不同，怎样同时起停？',
        body: R`<b>同步 PTP</b>（synchrone PTP-Bewegung）：<ol><li>每个关节单独算最短时间 \(T_i=\Delta_i/v_i+v_i/a_i\)</li><li>取最大：\(T=\max_iT_i\)，那个关节叫<b>主导轴</b>（Leitachse）</li><li>其余关节保持加速度 \(a_i\)，把巡航速度降到恰好用时 \(T\)：由 \(T=\Delta_i/v+v/a_i\) 解出\[v=\frac{a_iT-\sqrt{a_i^2T^2-4a_i\Delta_i}}{2}\]</li></ol>还想让末端路径与快慢无关，就让所有关节共用同一个 \(s(t)\)，加速段也同时开始、同时结束（<b>全同步</b>，vollsynchron），这时关节空间里走的是直线。`,
        bodyS: '三个人搬家，各走各的，先到的站着干等。约好<b>同时到</b>：走得最慢的人按自己最快的速度走，别人陪着放慢。<br>切换"各走各的"和"同步"：同步后三条速度曲线在同一刻落回 0，总时间没有变长。',
        one: '最慢的轴定总时间，其他轴降速陪跑。', next: '时间表定好了，力矩还是超了怎么办？',
        ex: { q: R`三个关节：转角 90°、30°、60°，限速 60、60、30 °/s，限加速度都是 120 °/s²。求同步时间和前两轴的巡航速度。`, s: [R`\(T_1=1.5+0.5=2.0\)，\(T_2=0.5+0.5=1.0\)，\(T_3=2+0.25=2.25\) s`, R`主导轴是关节 3，\(T=2.25\) s，\(aT=270\)`, R`\(v_1=\tfrac12(270-\sqrt{72900-43200})=48.8\)`, R`\(v_2=\tfrac12(270-\sqrt{72900-14400})=14.1\)`], a: '2.25 s；48.8 °/s 和 14.1 °/s' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'md', label: '方式', opts: [['a', '各走各的'], ['s', '同步']], val: 'a' }, { k: 'd1', label: '关节 1 转角', min: 10, max: 150, step: 10, val: 90, fmt: D }],
        draw(g, s, t) {
          const J = [[s.d1, 60], [30, 60], [60, 30]].map(([d, v]) => ({ d, z: trap(d, v, 120) })), T = Math.max(...J.map(j => j.z.T)); if (s.md === 's') J.forEach(j => { if (j.z.T < T - 1e-6) j.z = trap(j.d, (120 * T - Math.sqrt(Math.max(0, 14400 * T * T - 480 * j.d))) / 2, 120); }); const u = Math.min(T, t % (T + .9)), C = ['blue', 'green', 'red'], A = g.panel(0, 0, 1, .4, { x: [0, 100], y: [0, 10], title: '完成进度' }); J.forEach((j, i) => { const y = 7.8 - i * 2.8, x = 16 + 70 * j.z.at(u)[0] / j.d; A.line(16, y, 86, y, { c: 'grid', w: 12 }); A.line(16, y, x, y, { c: C[i], w: 12 }); A.text(13.5, y, '关节 ' + (i + 1), { c: C[i], bold: 1, align: 'right', fs: 13 }); if (u >= j.z.T - 1e-6) A.text(88, y, '到了', { c: C[i], bold: 1, align: 'left', fs: 13 }); });
          B.plot(g, [0, .42, 1, 1], { title: '速度 / °/s', x: [0, 3.5], y: [0, 70], xt: [0, .5, 1, 1.5, 2, 2.5, 3, 3.5], yt: [0, 15, 30, 45, 60], xl: 't / s', now: u, legend: [['关节 1', 'blue'], ['关节 2', 'green'], ['关节 3', 'red']], series: J.map((j, i) => ({ pts: [[0, 0], [j.z.ta, j.z.vp], [j.z.T - j.z.ta, j.z.vp], [j.z.T, 0]], c: C[i], w: 3 })) }); s.o = [T, J.map(j => j.z.vp)];
        },
        info: s => s.o ? `总时间 <b>${fmt(s.o[0])}</b> s；巡航速度 ${s.o[1].map(v => fmt(v, 1)).join(' / ')} °/s` : ''
      },
      {
        sec: 'B 时间安排', title: '超力矩了：把时间拉长',
        g: { q: '一段竖直平面内的动作，峰值力矩 50 N·m，其中重力占 20。路线不变，用时拉长到 2 倍，峰值大约变成？', o: ['25 N·m', '27.5 N·m', '12.5 N·m'], a: 1, why: '惯性和速度项共 30，随用时平方反比变化，变成 30/4 = 7.5；重力 20 与快慢无关，一点不减。合计 27.5。' },
        why: ['规划时只管了速度和加速度，真正的上限是电机力矩。', '算一次力矩就能直接知道该慢多少，不必反复试。', '日常：搬着重箱子上楼，走快走慢感觉不一样｜工业现场：示教时用低速倍率试跑，正式运行再逐步加速'],
        q: '路线不变，只改快慢，力矩怎样变？',
        body: R`<b>时间缩放</b>（zeitliche Skalierung）：用时从 \(T\) 变 \(kT\)，路径不变。由链式法则，速度变 \(1/k\)，加速度变 \(1/k^2\)。而 \(\mathbf M\ddot{\mathbf q}\) 与加速度成正比，离心、科氏项与速度平方成正比，所以<b>同一位置</b>上：\[\boldsymbol\tau_{\text{新}}=\frac1{k^2}\big(\boldsymbol\tau-\mathbf g(\mathbf q)\big)+\mathbf g(\mathbf q)\]要求 \(|\tau_i|\le\tau_{\max,i}\)，就能解出最小的 \(k\)。前提是 \(\tau_{\max}\) 大于重力项，否则多慢都没用。有黏性摩擦时，那一项按 \(1/k\) 变化。`,
        bodyS: '搬一箱书上架：动作越慢，手上的"冲劲"越小，但<b>箱子本身的重量</b>一点不会少。再慢也有个底。<br>虚线是只扛重力要的力矩，实线是总力矩：加速时实线高过虚线，减速时低于虚线。拉长用时，整条实线向虚线靠拢，重力那一份怎么慢都省不掉。',
        one: R`用时 \(k\) 倍：惯性和速度项除以 \(k^2\)，重力不变。`, next: '一段路规划好了，几段路怎么连起来不停顿？',
        ex: { q: R`某时刻总力矩 50 N·m，重力项 20 N·m，电机上限 35 N·m。用时至少拉长几倍？拉长 1.5 倍时力矩是多少？`, s: [R`\(30/k^2+20\le35\Rightarrow k^2\ge2\)`, R`\(k=1.5\)：\(30/2.25+20=33.3\)`], a: R`\(k\ge1.41\)；33.3 N·m` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'T', label: '用时 T', min: .6, max: 3, step: .1, val: .8, unit: ' s' }],
        draw(g, s, t) {
          const q0 = [rad(-30), rad(20)], dq = [rad(100), rad(50)], ta = u => { const z = quin(u), q = add(q0, scale(dq, z[0])), d = B.dyn2(q, scale(dq, z[1] / s.T)); return [add(add(mul(d.M, scale(dq, z[2] / s.T / s.T)), d.c), d.g)[0], d.g[0]]; }, u = s.locked ? 0 : Math.min(1, (t % (s.T + .8)) / s.T), A = g.panel(0, 0, .42, 1, { x: [-.6, 2.1], y: [-1.4, 2.1], free: false }), P = [0, .25, .5, .75, 1]; B.base2(A, 0, 0, { w: .24 }); P.forEach(z => B.arm2(A, B.fk(add(q0, scale(dq, z)), L2), { a: .13, w: 7, tip: false })); const p = B.fk(add(q0, scale(dq, quin(u)[0])), L2); B.arm2(A, p, { w: 11, tip: false }); [p[1], p[2]].forEach(e => A.dot(...e, { r: 10, c: 'purple', ring: 'white' }));
          const lim = 60, mx = Math.max(...range(41, i => Math.abs(ta(i / 40)[0]))); const Q = B.plot(g, [.44, 0, 1, 1], { title: '关节 1 力矩 / N·m', x: [0, 1], y: [-100, 150], xt: [0, .25, .5, .75, 1], xn: ['0', '25%', '50%', '75%', '100%'], yt: [-100, -50, 0, 50, 100, 150], xl: '完成进度', now: u, series: s.locked ? [] : [{ f: () => lim, c: 'red', dash: true, w: 1.5 }, { f: () => -lim, c: 'red', dash: true, w: 1.5 }, { f: x => ta(x)[1], c: 'gray', dash: true, w: 2.5 }, { f: x => ta(x)[0], c: mx > lim ? 'red' : 'blue', w: 3.5 }] }); if (!s.locked) { Q.text(.98, lim, '电机上限 60', { c: 'red', fs: 12, align: 'right', dy: -10 }); Q.text(.02, ta(0)[1], '只扛重力', { c: 'gray', fs: 12.5, bold: 1, align: 'left', dy: 14 }); } s.o = [mx, lim];
        },
        info: s => s.o && !s.locked ? `峰值 <b>${fmt(s.o[0], 0)}</b> N·m，${s.o[0] > s.o[1] ? '超过上限，继续拉长用时' : '没有超限'}` : ''
      },
      {
        sec: 'C 连起来', title: '过路点：停、抹角、样条',
        why: ['真实任务有很多中间点。每点都停，又慢又抖。', '大多数过路点只是"路过"，不必精确碰到。', '日常：开车过路口拐弯，没人会停在路口正中再转向｜工业现场：程序里的 CONT、过渡半径参数就是在设置抹角'],
        q: '几段路怎样连成一条不停顿的轨迹？',
        body: R`<ul><li><b>逐点停</b>：每段独立规划，速度每次归零。精确，慢</li><li><b>抹角</b>（Überschleifen / blending）：在拐点前后共 \(t_b\) 时间内让速度从 \(\mathbf v_1\) 线性变到 \(\mathbf v_2\)。不停车，但不经过拐点：\[\|\mathbf a\|=\frac{\|\mathbf v_2-\mathbf v_1\|}{t_b},\quad\text{偏离}=\frac{\|\mathbf v_2-\mathbf v_1\|\,t_b}{8}\]</li><li><b>三次样条</b>（kubische Splines）：每段一个三次多项式，要求过点处速度、加速度都连续。经过每个点，但段间会鼓出去</li></ul>`,
        bodyS: '三种跑法过同一串路标：每个路标前<b>立正</b>；远远地<b>抄近道</b>切过去；画一条<b>圆滑大弯</b>穿过每个路标。<br>右边是快慢曲线：逐点停的掉到 0 好几次。加大抹角时间，弯更柔和，但离路标更远。',
        one: '停：准而慢；抹角：不停但不碰点；样条：过点且加速度连续。', next: '位置都会插了，姿态怎么插？',
        hard: R`三次样条，各段时长都取 \(h\)，未知量是各中间点的速度 \(v_i\)。相邻两段在点 i 处加速度相等，得到\[v_{i-1}+4v_i+v_{i+1}=\frac3h\,(x_{i+1}-x_{i-1})\]两端速度给定（例如 0），这是一个三对角线性方程组，解出 \(v_i\) 后每段用第 5 步的公式。`,
        ex: { q: R`末端先向右 0.3 m/s，拐角后向上 0.3 m/s，抹角时间 0.2 s。求过渡段的加速度和离拐点的最近距离。`, s: [R`\(\Delta\mathbf v=(-0.3,0.3)\)，大小 0.424 m/s`, R`\(a=0.424/0.2=2.12\) m/s²`, R`偏离 \(0.424\times0.2/8=0.0106\) m`], a: '2.12 m/s²，10.6 mm' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '拖动四个路标',
        knobs: [{ type: 'chips', k: 'md', label: '方式', opts: [['s', '逐点停'], ['b', '抹角'], ['c', '三次样条']], val: 'b' }, { k: 'tb', label: '抹角时间', min: .1, max: 1, step: .1, val: .5, unit: ' s' }],
        init(s) { s.p = [[-1.7, -1], [-.8, 1], [.7, .9], [1.6, -1]]; },
        draw(g, s, t) {
          const A = g.panel(0, 0, .58, 1, { x: [-2.2, 2.2], y: [-1.9, 1.9], free: false }), S = B.memo(s, 'S', [s.md, s.tb, s.p], () => { const P = s.p, o = []; if (s.md === 's') range(301, i => { const k = Math.min(2, Math.floor(i / 100)), z = quin(i / 100 - k), d = sub(P[k + 1], P[k]); o.push([i / 100, add(P[k], scale(d, z[0])), scale(d, z[1])]); }); else if (s.md === 'c') { const r1 = scale(sub(P[2], P[0]), 3), r2 = scale(sub(P[3], P[1]), 3), v1 = scale(sub(scale(r1, 4), r2), 1 / 15), v2 = scale(sub(scale(r2, 4), r1), 1 / 15), W = [[0, 0], v1, v2, [0, 0]]; range(301, i => { const k = Math.min(2, Math.floor(i / 100)), x = i / 100 - k, d = sub(P[k + 1], P[k]), a2 = sub(scale(d, 3), add(scale(W[k], 2), W[k + 1])), a3 = add(scale(d, -2), add(W[k], W[k + 1])); o.push([i / 100, add(add(P[k], scale(W[k], x)), add(scale(a2, x * x), scale(a3, x ** 3))), add(W[k], add(scale(a2, 2 * x), scale(a3, 3 * x * x)))]); }); } else { const h = s.tb / 2, v = [[0, 0], sub(P[1], P[0]), sub(P[2], P[1]), sub(P[3], P[2]), [0, 0]], f = u => { for (let k = 0; k < 4; k++) { if (u < k - h) return v[k]; if (u <= k + h) return LA.lerp(v[k], v[k + 1], (u - k + h) / (2 * h)); } return v[4]; }; let x = P[0].slice(), n = Math.round((3 + 2 * h) / .01), dt = (3 + 2 * h) / n; range(n + 1, i => { const u = -h + i * dt; o.push([u + h, x, f(u)]); x = add(x, scale(add(f(u), f(u + dt)), dt / 2)); }); } return o; }), T = S[S.length - 1][0], u = Math.min(T, t % (T + .8)), z = S[Math.round(u / T * (S.length - 1))]; A.grid(.5); A.path(s.p, { c: 'mut', dash: true, w: 1.5 }); A.path(S.map(r => r[1]), { c: 'blue', w: 4 }); range(Math.floor(S.length / 12) + 1, i => { const r = S[Math.min(S.length - 1, i * 12)]; A.dot(...r[1], { r: 3, c: 'orange' }); }); s.p.forEach((q, i) => A.handle('p' + i, q, { c: 'purple', r: 10, label: String(i + 1), min: [-2.1, -1.8], max: [2.1, 1.8] })); A.dot(...z[1], { r: 9, c: 'red', ring: 'white' });
          const mv = Math.max(4, Math.ceil(Math.max(...S.map(r => norm(r[2]))))); B.plot(g, [.6, 0, 1, 1], { title: '快慢 / m/s', x: [0, 4], y: [0, mv], xt: [0, 1, 2, 3, 4], yt: range(mv + 1, k => k), xl: 't / s', now: u, series: [{ pts: S.map(r => [r[0], norm(r[2])]), c: 'blue', w: 3 }] }); s.o = Math.max(...[1, 2].map(i => Math.min(...S.map(r => norm(sub(r[1], s.p[i]))))));
        },
        info: s => `离中间路标最远差 <b>${fmt(100 * (s.o || 0), 1)}</b> cm`
      },
      {
        sec: 'C 连起来', title: '姿态插值：沿一根轴匀速转',
        g: { q: R`起点姿态转 0°，终点姿态绕同一轴转 90°。把两个旋转矩阵的 9 个数直接取平均，得到的是？`, o: ['转了 45° 的旋转矩阵', '缩小的坐标系，不再是旋转', '零矩阵，两个转动抵消了'], a: 1, why: '平均后每个轴的长度变成 0.707，坐标系缩水了，方向碰巧是 45°。旋转矩阵要求每列长度为 1、互相垂直，平均会破坏它。' },
        why: ['LIN 运动时末端不光要移动，还要转。这一步看转动部分怎么插值。', '用欧拉角插值会绕远路，还可能碰到万向锁。', '日常：把手机从竖着转到横着放平，最顺手的是一下子转过去，而不是分三次转｜工业现场：焊枪边走边匀速转，焊缝才均匀'],
        q: '从一个姿态平滑转到另一个，中间姿态怎么算？',
        body: R`任何两个姿态之间，都有一根固定的轴 \(\mathbf k\)，绕它转 \(\varphi\) 就能从一个到另一个（第 2 章）。算出相对旋转，把角度按比例走：\[\mathbf R_{\Delta}=\mathbf R_0^{\top}\mathbf R_1\ \Rightarrow\ (\mathbf k,\varphi)\]\[\mathbf R(s)=\mathbf R_0\,\mathrm{Rot}\big(\mathbf k,\ s\,\varphi\big),\qquad 0\le s\le1\]\(s(t)\) 仍用前面的时间表，和位置共用同一个，两者就同时到。写成四元数就是<b>slerp</b>（球面线性插值）：\[\mathbf Q(s)=\frac{\sin((1-s)\tfrac\varphi2)\,\mathbf Q_0+\sin(s\tfrac\varphi2)\,\mathbf Q_1}{\sin\tfrac\varphi2}\]若两个四元数的点积为负，先把其中一个取反，否则会绕远路。`,
        bodyS: '地球仪上从北京飞到纽约，最短的路是贴着球面的大圆弧，不能从地球<b>中间穿过去</b>。姿态也住在一个"球面"上，直接平均就是在穿地球。<br>切到"9 个数直接平均"：坐标系走到一半缩成一小团。切回来：长度始终不变。',
        one: '求出相对旋转的轴和角，角度按比例走。', next: '到这里都假设周围没有东西。真有障碍，路怎么找？第 12 章。',
        ex: { q: R`从 \(\mathbf R_0=\mathbf I\) 到 \(\mathbf R_1=\begin{bmatrix}0&0&1\\1&0&0\\0&1&0\end{bmatrix}\)。求转轴、转角，以及走到一半时转了多少。`, s: [R`转角：\(\cos\varphi=\tfrac12(\mathrm{tr}\,\mathbf R_1-1)=-0.5\Rightarrow\varphi=120^\circ\)`, R`转轴：\(\dfrac{1}{2\sin\varphi}(r_{32}-r_{23},\ r_{13}-r_{31},\ r_{21}-r_{12})=\dfrac{1}{1.732}(1,1,1)\)`], a: R`绕 (1,1,1) 方向转 120°；一半时转了 60°` },
        scene: '3d', cam: { target: [0, 0, .1], r: 4.1, th: -.9, ph: .42 },
        knobs: [{ k: 'ph', label: '相差的转角', min: 30, max: 175, step: 5, val: 130, fmt: D }, { type: 'chips', k: 'md', label: '插值方法', opts: [['s', '绕轴匀速转'], ['l', '9 个数直接平均']], val: 's' }],
        build(w, s) { w.ground({ size: 3, step: .5, z: -1.1 }); const c = ['red', 'green', 'blue'], mk = (op, r) => c.map(k => w.arrow([0, 0, 0], [0, 0, 1], { c: k, r, op })); s.A0 = mk(.25, .02); s.A1 = mk(.25, .02); s.A = mk(1, .035); s.k = w.line([[0, 0, 0], [0, 0, 1]], { c: 'purple', r: .012 }); s.tr = c.map(k => w.line([[0, 0, 0], [0, 0, 1]], { c: k, r: .008 })); s.l = [w.label('0', '起点', [0, 0, 0], 'dim'), w.label('1', '终点', [0, 0, 0], 'dim'), w.label('k', '转轴', [0, 0, 0], 'dark')]; },
        tick(w, s, t) { const k = unit([.35, .5, .8]), R0 = axisAngle([1, 0, 0], .25), R1 = mul(R0, axisAngle(k, rad(s.ph))), f = z => s.md === 's' ? mul(R0, axisAngle(k, z * rad(s.ph))) : R0.map((r, i) => r.map((v, j) => v * (1 - z) + R1[i][j] * z)), col = (M, i) => M.map(r => r[i]), z = s.locked ? 0 : quin((t % 4) / 3)[0], M = f(z), kw = mul(R0, k); range(3, i => { s.A0[i].set([0, 0, 0], col(R0, i)); s.A1[i].set([0, 0, 0], col(R1, i)); s.A[i].set([0, 0, 0], col(M, i)); s.tr[i].set(range(25, j => col(f(j / 24), i))).show(!s.locked); }); s.k.set([scale(kw, -1.3), scale(kw, 1.3)]); s.l[0].at(scale(col(R0, 0), 1.12)); s.l[1].at(scale(col(R1, 0), 1.12)); s.l[2].at(scale(kw, 1.38)); s.o = [z, norm(col(M, 0)), norm(col(M, 2))]; },
        info: s => s.o && !s.locked ? `进度 ${fmt(100 * s.o[0], 0)}%；此刻红轴长 <b>${fmt(s.o[1])}</b>，蓝轴长 ${fmt(s.o[2])}（应为 1）` : ''
      }
    ],
    quiz: [
      { q: '路径和轨迹的区别是？', o: ['路径在关节里，轨迹在末端', '轨迹比路径多了时间信息', '路径是直线，轨迹是曲线', '没有区别，只是翻译不同'], a: 1, e: '路径只说经过哪些点；轨迹还规定每个时刻在哪里、多快。两者都可以在任一空间描述。' },
      { q: R`沿圆弧<b>恒速</b>运动，把速度加倍，加速度变成？`, o: ['不变，仍为 0', '2 倍', '根号 2 倍', '4 倍'], a: 3, e: R`\(\ddot s=0\)，只剩 \(\mathbf x''\dot s^2\)，与速度平方成正比。` },
      { q: '哪种情况必须用 LIN 而不能用 PTP？', o: ['让焊枪沿着焊缝移动', '空旷处回到待机位置', '起点终点都给了关节角', '希望节拍最短'], a: 0, e: '焊接要求末端路径精确。PTP 的末端路线是弯的，不可控；其余几种情况 PTP 更快、更简单。' },
      { q: '三次多项式起停相比五次多项式，主要缺点是？', o: ['两端的速度没法指定', '峰值速度比五次的高', '起停时加速度会跳变', '系数的计算太复杂'], a: 2, e: '三次多项式能指定两端位置和速度，但加速度在起点直接跳到最大值。五次的峰值速度反而更高。' },
      { q: R`梯形速度，限速 \(v\)、限加速度 \(a\)。什么时候达不到限速？`, o: [R`\(\Delta\lt v^2/a\)`, R`\(\Delta\gt v^2/a\)`, R`\(\Delta\lt v/a\)`, '距离再短都能达到'], a: 0, e: R`加速、减速段各占 \(v^2/(2a)\)，合起来 \(v^2/a\)。距离比这短，就只能是三角形。` },
      { q: '用时拉长 3 倍，水平面内运动（重力不参与，忽略摩擦）的关节力矩变成原来的？', o: ['三分之一', '不变', '九分之一', '三倍'], a: 2, e: '加速度和速度平方都按 1/k² 变化，惯性项和离心、科氏项一起变成九分之一。' }
    ],
    drills: [
      { q: R`三次多项式：\(q_0=0\)，\(q_e=40^\circ\)，\(T=2\) s，起点速度 10 °/s，终点静止。求系数和 1 s 时的角度，并核对终点。`, en: R`Cubic polynomial: \(q_0=0\), \(q_e=40^\circ\), \(T=2\) s, initial velocity 10 °/s, at rest at the end. Compute the coefficients and the angle at 1 s, and check the final conditions.`, de: R`Kubisches Polynom: \(q_0=0\), \(q_e=40^\circ\), \(T=2\) s, Anfangsgeschwindigkeit 10 °/s, am Ende in Ruhe. Berechnen Sie die Koeffizienten und den Winkel bei 1 s und prüfen Sie die Endbedingungen.`, s: [R`\(a_1=10\)`, R`\(a_2=(3\cdot40-(2\cdot10+0)\cdot2)/4=80/4=20\)`, R`\(a_3=(-80+10\cdot2)/8=-7.5\)`, R`\(q(1)=10+20-7.5=22.5\)；\(q(2)=20+80-60=40\)，\(\dot q(2)=10+80-90=0\)`], a: R`\(q=10t+20t^2-7.5t^3\)，\(q(1)=22.5^\circ\)，终点条件满足` },
      { q: R`关节转 120°，限速 80 °/s，限加速度 160 °/s²。求总时间，以及 0.25 s、1 s、1.75 s 时的角度。`, en: R`A joint turns by 120° with a speed limit of 80 °/s and an acceleration limit of 160 °/s². Compute the total time and the angles at 0.25 s, 1 s and 1.75 s.`, de: R`Ein Gelenk dreht um 120°, Geschwindigkeitsgrenze 80 °/s, Beschleunigungsgrenze 160 °/s². Berechnen Sie die Gesamtzeit sowie die Winkel zu den Zeitpunkten 0,25 s, 1 s und 1,75 s.`, s: [R`\(v^2/a=40^\circ\lt120^\circ\)：梯形，\(t_a=0.5\) s，\(T=1.5+0.5=2\) s`, R`0.25 s（加速）：\(\tfrac12\cdot160\cdot0.0625=5^\circ\)`, R`1 s（匀速）：\(20+80\times0.5=60^\circ\)`, R`1.75 s（减速）：\(120-\tfrac12\cdot160\cdot0.25^2=115^\circ\)`], a: '2 s；5°、60°、115°（前后对称）' },
      { q: R`末端以 0.8 m/s 走直线后接半径 0.2 m 的圆弧，加速度上限 2 m/s²。直接恒速过弯行不行？最多多快？`, en: R`The end effector moves along a straight line at 0.8 m/s, followed by a circular arc of radius 0.2 m; the acceleration limit is 2 m/s². Can it pass the arc at unchanged speed? What is the maximum admissible speed?`, de: R`Der Endeffektor fährt mit 0,8 m/s auf einer Geraden, an die ein Kreisbogen mit Radius 0,2 m anschließt; die Beschleunigungsgrenze ist 2 m/s². Kann der Bogen mit unveränderter Geschwindigkeit durchfahren werden? Wie schnell darf höchstens gefahren werden?`, s: [R`弯道 \(0.8^2/0.2=3.2\gt2\)，不行`, R`\(\dot s\le\sqrt{aR}=\sqrt{0.4}=0.632\) m/s`], a: '不行；进弯前要降到 0.63 m/s 以下，而且弯道里不能再有切向加速度' },
      { q: R`某动作用时 1 s，关节 2 峰值处总力矩 90 N·m，其中重力 30 N·m，上限 60 N·m。求最短用时；若电机上限只有 25 N·m 呢？`, en: R`A motion takes 1 s. At its peak the total torque of joint 2 is 90 N·m, of which 30 N·m are due to gravity; the limit is 60 N·m. Compute the minimum duration. What if the motor limit is only 25 N·m?`, de: R`Eine Bewegung dauert 1 s. Im Spitzenwert beträgt das Gesamtmoment an Gelenk 2 90 N·m, davon 30 N·m Schwerkraftanteil; die Grenze liegt bei 60 N·m. Bestimmen Sie die minimale Dauer. Was gilt, wenn die Motorgrenze nur 25 N·m beträgt?`, s: [R`\(60/k^2+30\le60\Rightarrow k\ge\sqrt2\)`, '25 < 30：连静止扛住重力都不够'], a: '1.41 s；上限 25 N·m 时无论多慢都做不到，要换电机、换减速比或加配重' }
    ],
    summary: [
      { t: '轨迹', d: '路径 + 时间表', f: R`\mathbf x(t)=\mathbf x(s(t))` },
      { t: '链式法则', d: '变快慢 + 变方向', f: R`\ddot{\mathbf x}=\mathbf x'\ddot s+\mathbf x''\dot s^2` },
      { t: '三次 / 五次', d: '五次让加速度也从零开始', f: R`10u^3-15u^4+6u^5` },
      { t: '梯形速度', d: '短距离退化为三角形', f: R`T=\Delta/v+v/a` },
      { t: '时间缩放', d: '重力部分不变', f: R`\boldsymbol\tau_k=\tfrac1{k^2}(\boldsymbol\tau-\mathbf g)+\mathbf g` },
      { t: '姿态插值', d: '绕固定轴按比例转', f: R`\mathbf R(s)=\mathbf R_0\mathrm{Rot}(\mathbf k,s\varphi)` }
    ],
    read: [
      { b: 'mr', s: '第 9 章 9.1–9.4 节', t: '读时间律、过路点和时间最优缩放。' },
      { b: 'sic', s: '第 4 章 Trajectory Planning', t: '读关节空间和工作空间的轨迹。' }
    ]
  });
})();
