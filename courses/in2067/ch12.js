/* IN2067 第 12 章：力控制与综合。接触 → 环境弹簧 → 力 PID → 约束与力位混合 → 阻抗 → 综合大题（DH 到控制）→ 复习地图
   约定：f、F 是手对环境的力（同第 7 章）；k_p、k_d、k_i 同第 11 章，力回路的增益写 k_pf、k_if、k_df */
(function () {
  const { fmt, seg, rad, add, sub, scale, clamp, norm } = LA, PI = Math.PI, L = LIB_in2067, D = LA.deg, G = 9.81, deg = L.deg;
  const c = Math.cos, sn = Math.sin, la = [.5, .4], ROD = { l1: .5, l2: .4, r1: .25, r2: .2, m1: 3, m2: 2, I1: 3 * .25 / 12, I2: 2 * .16 / 12, g: G };
  const mix = (a, b, k) => a + (b - a) * k, at = (P, x) => P[Math.min(P.length - 1, Math.max(0, Math.round(x / (P[1][0] - P[0][0]))))];
  /* 环境：[N/mm, 名字, 颜色, 画面里压进去的比例] */
  const ENV = [[1, '海绵', 'yellow', 1], [10, '橡胶', 'teal', .55], [100, '木板', 'gold', .2], [1000, '钢板', 'gray', .06]];
  /* 一维接触：m ẍ = F − f − d，f = ke (x − w)，只推不拉；ctl(t, x, v, f, z) 给出 F，Ts 为采样周期（0 = 连续）；返回 [t, x, v, f, F, z] */
  const touch = o => { const h = o.h || 1e-4, n = Math.max(1, Math.round((o.dt || .002) / h)), N = Math.round(o.T / h), k = Math.max(1, Math.round((o.Ts || h) / h)), w = o.w || 0, P = []; let x = o.x0 || 0, v = 0, z = 0, F = 0; for (let i = 0; i <= N; i++) { const t = i * h, f = Math.max(0, o.ke * (x - w)); if (i % k === 0) { F = o.ctl(t, x, v, f, z); z += ((o.fd || 0) - f) * k * h; } if (i % n === 0) P.push([t, clamp(x, -9, 9), v, f, F, z]); v += (F - f - (o.d || 0)) / o.m * h; x += v * h; if (Math.abs(x) > 1e4) { x = clamp(x, -9, 9); v = 0; } } return P; };
  /* 手（一维画面）：右端贴在 x 处 */
  const hand = (g, x, y, w, h, x0) => { g.line(x0, y, x - w * .7, y, { c: 'blue', w: 14 }); g.rect(x - w, y - h / 2, w, h, { fill: 'teal', c: 'teal', fa: .9, r: 4 }); };
  /* 综合题：立柱升降臂 q = [d1, θ2] */
  const PR = { l: .5, m1: 4, m2: 2 }, ml = PR.m2 * PR.l, mT = PR.m1 + PR.m2, qA = [.3, rad(100)], qB = [.9 - .5 * sn(PI / 3), PI / 3];
  const prT = q => { const Q = LA.dhc; return LA.chain([Q(0, 0, q[0], 0), Q(PI / 2, 0, 0, q[1]), Q(0, PR.l, 0, 0)]); }, prP = q => [PR.l * c(q[1]), q[0] + PR.l * sn(q[1])];
  const prM = (q, a) => [mT * a[0] + ml * c(q[1]) * a[1], ml * c(q[1]) * a[0] + ml * PR.l * a[1]], prV = (q, w) => [-ml * sn(q[1]) * w[1] ** 2, 0], prG = q => [mT * G, ml * G * c(q[1])];
  const cub = (a, b, T, t) => { const u = clamp(t / T, 0, 1), e = b - a, on = t >= 0 && t <= T ? 1 : 0; return [a + e * (3 * u * u - 2 * u ** 3), on * e * (6 * u - 6 * u * u) / T, on * e * (6 - 12 * u) / T / T]; };
  const prArm = (g, q, o = {}) => { const e = prP(q), k = o.a == null ? 1 : o.a; if (o.col !== false) { g.line(0, -.02, 0, 1.35, { c: 'gray', w: 9, a: .55 }); L.hatch(g, .16, -.02, -.16, -.02); } g.line(0, q[0], ...e, { c: o.c || 'blue', w: o.w || 13, a: k }); g.rect(-.055, q[0] - .06, .11, .12, { fill: 'orange', c: 'orange', a: k, r: 4 }); g.dot(...e, { r: 9, c: 'red', ring: 'white', a: k }); return e; };

  RCI.chapter(12, {
    title: '力控制与综合', en: 'Force Control and Wrap-up',
    intro: { need: R`第 7 章的 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\)，第 10 章的动力学方程，第 11 章的 PID、控制律分解和 Routh 判据。`, goals: ['用"两根弹簧串联"算出位置误差会变成多大的接触力', '为接触任务设计力 PID，并算出积分增益的稳定上限', '为一个接触任务列出自然约束和人工约束，写出选择矩阵', '说明力位混合控制和阻抗控制各适合什么场合', '独立做完一道从 DH 表到控制器增益的完整大题'] },
    steps: [
      {
        sec: 'A 碰到东西', title: '要 10 N，实际推出多少',
        g: { q: '要用 10 N 的力擦玻璃。手臂的位置控制很硬，玻璃却比图纸上近了 1 毫米。实际推力大约是多少？', o: ['还是 10 N', '约 11 N', '约 100 N'], a: 2, why: '控制器只管把手推到目标位置，不知道自己用了多大力。控制器和玻璃都像很硬的弹簧，1 毫米的误差就换来 91 N，加上原来的 10 N，共 101 N。' },
        why: ['位置控制只看"到没到"，碰到东西以后会出现新问题。', '打磨、装配、擦洗这类活，要控制的本来就是力。', '日常：闭着眼把粉笔按上黑板，很难一次按得正好｜工业现场：打磨、插接头、拧螺丝，工件每次摆放都差零点几毫米'],
        q: '上一章的手臂指哪停哪。让它去擦玻璃，会怎样？',
        body: R`约定（同第 7 章）：\(f\) 是<b>手对环境的力</b>。<br>上一章说过 P 控制像弹簧。把它在手上表现出的刚度记作 \(k_s\)；玻璃也有弹性，刚度 \(k_e\)。目标设在玻璃表面以内 \(\delta\) 处，静止时两根弹簧<b>串联</b>：\[f=\frac{k_s\,k_e}{k_s+k_e}\,\delta\]\(k_s=100\)、\(k_e=1000\) N/mm 时，串联刚度 90.9 N/mm：<br>· 想要 10 N，目标要伸进玻璃 0.11 mm；<br>· 玻璃近了 1 mm，力变成 101 N；远了 1 mm，根本碰不到。<br>要定位准就得硬，一硬就经不起误差。这个矛盾调增益解决不了。`,
        bodyS: '你推着一辆购物车，眼睛只盯着地上的一条线，心里只想"一定要站到线上"。结果线画在墙里面，你就<b>死命顶墙</b>。<br>画面放大到了毫米级。拖动"玻璃近了多少"，看红色推力怎样暴涨；再把手臂调软，力小了，可是它平时也就站不准了。',
        one: '位置控制越硬，位置误差换来的力越大。', next: '玻璃、海绵、钢板软硬差很多，用什么量来描述它们？',
        ex: { q: R`手上刚度 \(k_s=50\) N/mm，工件 \(k_e=200\) N/mm。原计划压 20 N，工件实际近了 0.5 mm。求目标深度和实际的力。`, s: [R`串联：\(\frac{50\times200}{250}=40\) N/mm`, R`目标深度 \(\delta=20/40=0.5\) mm`, R`近了 0.5 mm：\(f=40\times(0.5+0.5)\)`], a: R`\(\delta=0.5\) mm；实际 40 N，是计划的两倍` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'o', label: '玻璃近了多少（mm）', min: -1.5, max: 1.5, step: .1, val: 1 }, { k: 'k', label: R`手臂刚度 \(k_s\)（N/mm）`, min: 2, max: 200, step: 2, val: 100 }],
        draw(g, s, t) {
          const ke = 1000, k = s.k * ke / (s.k + ke), d0 = 10 / k, w = s.locked ? 0 : -s.o, u = s.locked ? 0 : seg(t % 6, .2, 1.8), xc = mix(-2.2, d0, u), x = xc < w ? xc : w + (xc - w) * s.k / (s.k + ke), f = Math.max(0, k * (xc - w)), F = Math.max(0, k * (d0 - w)); s.f = F;
          const p = g.panel(0, 0, 1, .5, { x: [-3, 2.4], y: [0, 1], frame: false }); p.rect(w, .14, 2.4 - w, .66, { fill: 'sky', fa: .45, c: 'blue', w: 1.5, r: 2 }); p.text((w + 2.4) / 2, .3, '玻璃', { c: 'mut', bold: 1, bg: false }); p.line(0, .1, 0, .86, { c: 'gray', dash: true }); p.text(0, .86, '图纸上的表面', { c: 'mut', fs: 12, dy: -10 }); if (!s.locked) { p.line(Math.min(d0, 2.3), .1, Math.min(d0, 2.3), .8, { c: 'purple', dash: true, w: 2.5 }); p.text(Math.min(d0, 2.2), .1, '目标位置', { c: 'purple', bold: 1, fs: 12, dy: 12, align: d0 < 1.5 ? 'left' : 'right' }); } hand(p, x, .5, .55, .3, -3); p.line(-2.8, .1, -1.8, .1, { c: 'ink', w: 3 }); p.text(-2.3, .1, '1 mm', { fs: 12, dy: 12 }); if (f > .5) { p.arrow(x, .5, x + clamp(f / 110, .12, 1.7), .5, { c: 'red', w: 7 }); p.text(x + .1, .68, `f = ${fmt(f, 0)} N`, { c: 'red', bold: 1, fs: 17, align: 'left' }); }
          if (s.locked) return; const z = L.scope(g, 0, .55, 1, 1, { title: '推力 f（N）；横轴：玻璃近了多少（mm），绿虚线：想要的 10 N', x: [-1.5, 1.5], y: [0, 200], xt: [-1, -.5, .5, 1], yt: [50, 100, 150], cs: [{ P: LA.linspace(-1.5, 1.5, 200).map(o => [o, Math.max(0, k * (d0 + o))]), c: 'red', w: 3.5 }], refs: [{ y: 10, c: 'green' }] }); if (F < 200) z.dot(s.o, F, { r: 7, c: 'red', ring: 'white' });
        },
        info: s => s.f == null || s.locked ? '' : `计划 10 N，实际 <b class="${Math.abs(s.f - 10) > 5 ? 'no' : 'ok'}">${fmt(s.f, 0)} N</b>${s.f < .01 ? '（没有碰到）' : ''}　串联刚度 ${fmt(s.k * 1000 / (s.k + 1000), 1)} N/mm`
      },
      {
        sec: 'A 碰到东西', title: '把环境当作一根弹簧',
        why: ['要控制力，得先知道"往里压一点，力会变多少"。', '最简单又够用的模型：力和压入深度成正比。', '日常：按海绵和按桌面，同样 1 毫米，手感天差地别｜工业现场：打磨头后面常加一层软垫，就是故意把这个刚度调小'],
        q: '怎样用一个数描述"软硬"？',
        body: R`\(x\) 是手压进表面的深度，\(k_e\) 是<b>环境刚度</b>（environment stiffness）：\[f=\begin{cases}k_e\,x&x>0\\0&x\le0\end{cases}\]表面<b>只能推，不能拉</b>：手一离开，力立刻是 0，所以接触的瞬间方程会突然改变。<br>刚度的大致量级：海绵 1，橡胶 10，木板 100，钢板 1000 N/mm。<br>那能不能靠编码器测出 \(x\)，再乘 \(k_e\) 得到力？硬环境里 5 N 只对应几微米，编码器分不清，所以要<b>直接测力</b>：手腕装<b>六维力传感器</b>（三个力、三个力矩，就是第 7 章的力旋量），或在关节上装力矩传感器。`,
        bodyS: '床垫、门板、瓷砖，用同样的力去按，陷下去的深度完全不同。<b>刚度</b>就是"按下去 1 毫米要多大劲"。<br>拖着手往里压，换换材料。压钢板时手几乎没动，力就已经冲到天上，这正是它难控制的原因。',
        one: R`\(f=k_ex\)：环境越硬，一点点位移就是很大的力。`, next: '有了这根弹簧，能照上一章的办法设计力的控制器吗？',
        ex: { q: R`木板 \(k_e=100\) N/mm，要压 5 N。压入多深？如果位置测量有 0.02 mm 的误差，靠位置推算出的力差多少？`, s: [R`\(x=5/100=0.05\) mm`, R`\(100\times0.02=2\) N`], a: R`0.05 mm；误差 2 N，占 5 N 的 40%，所以要直接测力` },
        mis: '拿到力传感器的读数就直接代入。有的传感器报告的是环境对手的力，和 f 方向相反，要先变号；读数里还含有夹具自己的重量，要先扣掉。',
        note: '材料的刚度还和形状、厚度、接触面积有关，这里只给量级。真实接触还有阻尼和摩擦，本章前半先忽略。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true }, drag: '左右拖动手，压进材料里',
        knobs: [{ type: 'chips', k: 'm', label: '材料', opts: ENV.map((e, i) => [i, e[1]]), val: 1 }],
        init(s) { s.p = [1.4, .5]; },
        draw(g, s) {
          const E = ENV[s.m], x = s.p[0], f = Math.max(0, E[0] * x), xs = Math.max(0, x), p = g.panel(0, 0, 1, .5, { x: [-2.6, 4.8], y: [0, 1], frame: false }); s.f = f; p.rect(xs, .1, 4.2 - xs, .8, { fill: E[2], fa: .35, c: E[2], r: 2 }); L.hatch(p, 4.2, .1, 4.2, .9); [.22, .78].forEach(y => L.spring(p, xs, y, 4.2, y, { n: 9, w: 2.5, c: 'ink', a: .7 })); p.line(0, .02, 0, .92, { c: 'gray', dash: true }); p.text(0, .92, '原来的表面', { c: 'mut', fs: 12, dy: -10 }); hand(p, x, .5, .7, .28, -2.6); if (f > 0) { p.arrow(x + .15, .5, x + .15 + clamp(f / 25, .25, 2), .5, { c: 'red', w: 7 }); p.text(x + .3, .62, `f = ${fmt(f, f < 10 ? 1 : 0)} N`, { c: 'red', bold: 1, fs: 16, align: 'left' }); } p.handle('p', s.p, { c: 'blue', lockY: true, min: [-1.5, .5], max: [2.6, .5] });
          const z = L.scope(g, 0, .55, 1, 1, { title: '力 f（N）；横轴：压入深度 x（mm）', x: [-1.5, 3], y: [0, 40], xt: [-1, 1, 2, 3], yt: [10, 20, 30], cs: ENV.map((e, i) => ({ P: [[-1.5, 0], [0, 0], [3, 3 * e[0]]], c: i === s.m ? 'red' : 'gray', w: i === s.m ? 4 : 2, a: i === s.m ? 1 : .45 })) }); z.text(2.8, 3, '海绵', { c: 'mut', fs: 12, dy: -10 }); z.text(2.5, 25, '橡胶', { c: 'mut', fs: 12, dx: 20 }); z.text(.3, 34, '木板', { c: 'mut', fs: 12, dx: 24 }); z.text(0, 38, '钢板', { c: 'mut', fs: 12, dx: -20 }); if (f <= 40) z.dot(x, f, { r: 7, c: 'blue', ring: 'white' });
        },
        info: s => `\\(k_e\\) = ${ENV[s.m][0]} N/mm，压入 ${fmt(Math.max(0, s.p[0]), 2)} mm → <b class="${s.f > 100 ? 'no' : ''}">${fmt(s.f, 1)} N</b>　压到 5 N 只需 <b>${fmt(5 / ENV[s.m][0], 3)}</b> mm`
      },
      {
        sec: 'B 力的 PID', title: '力也能用控制律分解',
        q: '第 11 章把位置控制化成了"单位质量"。力行不行？',
        why: ['力不是位置，但它和位置只差一个弹簧系数。', '换个变量，上一章的全部结论原样可用。', '日常：调淋浴，盯着水温拧龙头，道理和盯着位置调一样｜工业现场：不少控制器里，位置环和力环共用同一段 PID 程序'],
        body: R`手（等效质量 \(m\)）顶着墙，控制器让手使出力 \(F_c\)：\[m\ddot x+f=F_c,\qquad f=k_ex\]把 \(\ddot x=\ddot f/k_e\) 代入，方程里只剩力：\[\frac m{k_e}\ddot f+f=F_c\]照第 11 章分解 \(F_c=\alpha u+\beta\)，取 \(\alpha=m/k_e,\ \beta=f\)（传感器测得），得 \(\ddot f=u\)。令<b>力误差</b> \(e_f=f_d-f\)：\[u=\ddot f_d+k_d\dot e_f+k_pe_f\ \Rightarrow\ \ddot e_f+k_d\dot e_f+k_pe_f=0\]和位置控制<b>同一个方程</b>：\(k_d=2\sqrt{k_p}\) 照样是临界阻尼。最后 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F_c+\mathbf V+\mathbf G\) 分到关节。`,
        bodyS: '第 11 章的"大力士助手"还在：手的笨重他来扛，墙的反推他来顶。剩下的事只有一件，盯着<b>力表</b>，差多少补多少，快到了就松一点。<br>换不同材料，力的曲线<b>一模一样</b>，只有手陷下去的深度不同。',
        one: R`取 \(\alpha=m/k_e,\ \beta=f\)，力误差满足同一个二阶方程。`, next: '公式里有力的导数，而力传感器噪声很大，真能这样用吗？',
        ex: { q: R`\(m=2\) kg，\(k_e=10^4\) N/m，\(k_p=2500,\ k_d=100\)。目标 \(f_d=10\) N 不变，此刻 \(f=6\) N、\(\dot f=50\) N/s。求 \(F_c\)。`, s: [R`\(e_f=4\)，\(\dot e_f=-50\)`, R`\(u=100\times(-50)+2500\times4=5000\)`, R`\(\alpha=2/10^4=2\times10^{-4}\)`, R`\(F_c=2\times10^{-4}\times5000+6\)`], a: R`\(F_c=7\) N` },
        note: R`这里假设已用关节力矩抵消了手臂自身的惯性耦合、科氏力和重力，沿墙面法向只剩一个等效质量 \(m\)（第 10 章）；接触时手几乎不动，和速度有关的项也很小。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'kp', label: R`\(k_p\)`, min: 50, max: 1600, step: 10, val: 400 }, { k: 'kd', label: R`\(k_d\)`, min: 4, max: 80, step: 1, val: 20 }, { type: 'chips', k: 'm', label: '材料', opts: ENV.map((e, i) => [i, e[1]]), val: 1 }],
        draw(g, s, t) {
          const Tm = .6, fd = 10, key = s.kp + '|' + s.kd; if (s.key !== key) { s.key = key; let x = [fd, 0]; s.P = []; for (let i = 0; i <= 600; i++) { s.P.push([i * .001, fd - x[0], x[1]]); x = LA.rk4(y => [y[1], -s.kd * y[1] - s.kp * y[0]], x, .001); } } const u = Math.min((t % 5) * .2, Tm), r = at(s.P, u), E = ENV[s.m], ke = E[0] * 1000, q = r[1] / fd * E[3], a = g.panel(0, 0, .42, .5, { x: [-1.5, 2.8], y: [0, 1], frame: false }); s.r = r;
          a.rect(q, .15, 2.4 - q, .7, { fill: E[2], fa: .35, c: E[2], r: 2 }); L.hatch(a, 2.4, .15, 2.4, .85); L.spring(a, q, .28, 2.4, .28, { n: 7, w: 2.5, c: 'ink', a: .7 }); hand(a, q, .52, .5, .28, -1.5); a.arrow(q + .08, .52, q + .08 + Math.max(.05, r[1] / 10), .52, { c: 'red', w: 6 }); a.text(1.1, .74, `f = ${fmt(r[1], 1)} N`, { c: 'red', bold: 1, fs: 15 }); a.text(.4, .05, `压入 ${fmt(r[1] / E[0], E[0] > 50 ? 3 : 2)} mm`, { c: 'mut', fs: 12 });
          const b = g.panel(.43, 0, 1, .5, { x: [0, 10], y: [0, 4], frame: false }); b.text(.75, 2.3, '目标 f_d', { bold: 1, fs: 13, dy: -14 }); b.arrow(.1, 2.3, 1.6, 2.3, { c: 'ink', w: 3 }); b.box(2.75, 2.3, 2.1, 1, 'PD', { c: 'orange', fill: 'panel', sub: '看力误差' }); b.arrow(3.85, 2.3, 4.7, 2.3, { c: 'ink', w: 3 }); b.box(5.75, 2.3, 1.9, 1, '× m / k_e', { c: 'blue', fill: 'panel', sub: 'α' }); b.arrow(6.75, 2.3, 7.4, 2.3, { c: 'ink', w: 3 }); b.node(7.75, 2.3, '+', { r: 13 }); b.arrow(8.1, 2.3, 9.7, 2.3, { c: 'ink', w: 3 }); b.text(9, 2.3, 'F_c', { bold: 1, dy: -14 }); b.path([[9, .7], [2.75, .7], [2.75, 1.7]], { c: 'red', w: 2.5 }); b.arrow(2.75, 1.3, 2.75, 1.78, { c: 'red', w: 2.5 }); b.arrow(7.75, .7, 7.75, 1.95, { c: 'red', w: 2.5 }); b.text(5.4, .7, '力传感器测得的 f', { c: 'red', bold: 1, fs: 12, dy: 12 });
          const z = L.scope(g, 0, .55, 1, 1, { title: '接触力（N）；灰虚线：目标 10 N（慢放 5 倍）', x: [0, Tm], y: [0, 18], xt: [.1, .2, .3, .4, .5], yt: [5, 10, 15], xl: 't (s)', cs: [{ P: s.P.map(v => [v[0], v[1]]), c: 'red', w: 3.5 }], refs: [{ y: 10, c: 'gray' }] }); z.dot(u, r[1], { r: 6, c: 'orange' });
        },
        info: s => `\\(\\zeta=k_d/(2\\sqrt{k_p})\\) = <b class="${Math.abs(s.kd / 2 / Math.sqrt(s.kp) - 1) < .06 ? 'ok' : ''}">${fmt(s.kd / 2 / Math.sqrt(s.kp))}</b>，临界需要 \\(k_d\\) = ${fmt(2 * Math.sqrt(s.kp), 0)}　\\(\\alpha=m/k_e\\) = ${(2 / (ENV[s.m][0] * 1000)).toExponential(0).replace('e-', '×10⁻').replace(/⁻(\d)/, (_, d) => '⁻' + '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`
      },
      {
        sec: 'B 力的 PID', title: '能用的力 PID',
        q: '力信号噪声大，还有摩擦，公式要怎么改？',
        why: ['对带噪声的力信号求导，得到的几乎全是噪声。', '手的速度由编码器测得，又干净又现成，正好顶替。', '日常：听引擎声判断车速，不如直接看表｜工业现场：力环里的阻尼项，通常取自关节速度'],
        body: R`两处改动。<b>阻尼换信号</b>：墙不动时 \(\dot f=k_e\dot x\)，所以用手速 \(\dot x\)（由 \(\mathbf J\dot{\mathbf q}\) 算出）代替 \(\dot f\)。<b>底子换成目标力</b> \(f_d\)，它没有噪声。整理成<b>力 PID</b>：\[\boxed{F_c=f_d+k_{pf}e_f+k_{if}\!\int\!e_f\,dt-k_{df}\dot x}\]\(f_d\) 是<b>前馈</b>：没有误差时，正好出这么大的力。\(k_{pf}\) 相当于上一步的 \(\alpha k_p\)，\(k_{df}\) 相当于 \(m\,k_d\)。<br>有未知的恒定阻力 \(d\)（摩擦、没补偿干净的重力）时，静止状态满足 \(F_c=f+d\)：<br>· 没有积分：\(e_{ss}=\dfrac d{1+k_{pf}}\)<br>· 有积分：\(e_{ss}=0\)，积分项自己长到 \(d\)。<br>道理和第 11 章里用积分顶住重力完全一样。`,
        bodyS: '用手指按着厨房秤，想正好按到 1 公斤。先凭经验<b>直接给 1 公斤的劲</b>（前馈），看表差多少再补（P），一直差一点就慢慢加（I），手别动太快（D）。<br>拖动"未知阻力"，看红线怎样落在目标下面；再加一点积分，它就自己爬回去。',
        one: R`\(F_c=f_d+k_{pf}e_f+k_{if}\int e_f-k_{df}\dot x\)`, next: '积分又来了，它这次的上限是多少？换一面墙还稳吗？',
        ex: { q: R`目标 20 N，未知摩擦 6 N，\(k_{pf}=2\)，没有积分。实际压力多大？只靠 \(k_{pf}\)，要把误差压到 0.5 N 以内需要多大？`, s: [R`\(e_{ss}=6/(1+2)=2\) N，\(f=18\) N`, R`\(1+k_{pf}\ge6/0.5=12\)`], a: R`18 N；\(k_{pf}\ge11\)，容易激起振荡，加一点积分更合适` },
        note: R`增益的写法各书不同。Craig 的教材用 \(k_v\) 表示阻尼增益，力控制律写成 \(m\,(k_{pf}k_e^{-1}e_f-k_{vf}\dot x)+f_d\)，里面的增益是上一步那种"单位质量"增益，和这里差系数 \(m/k_e\) 与 \(m\)。读题先看增益定义在哪。`,
        hard: R`<b>底子为什么不用测得的 f？</b>上一步的控制律遇到恒定阻力 \(d\)，静止时 \(\alpha k_pe_f+f=f+d\)，即\[e_{ss}=\frac{d}{\alpha k_p}=\frac{k_e\,d}{m\,k_p}\]\(k_e=10^5\) N/m、\(m=2\)、\(k_p=2500\)、\(d=3\) N 时，误差是 60 N，墙越硬越糟。<br>底子换成 \(f_d\) 后，静止时 \(f_d+k_{pf}e_f=f+d\)，即 \((1+k_{pf})e_f=d\)，和 \(k_e\) 无关。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'd', label: '未知阻力 d（N）', min: 0, max: 6, step: .5, val: 4 }, { k: 'kp', label: R`\(k_{pf}\)`, min: 0, max: 6, step: .5, val: 1 }, { k: 'ki', label: R`\(k_{if}\)（1/s）`, min: 0, max: 100, step: 5, val: 0 }],
        draw(g, s, t) {
          const Tm = .4, m = 2, ke = 1e4, fd = 10, kd = 2 * Math.sqrt(m * ke * (1 + s.kp)), key = [s.d, s.kp, s.ki].join(); if (s.key !== key) { s.key = key; s.P = touch({ m, ke, fd, d: s.d, T: Tm, h: 5e-5, dt: .001, ctl: (x, p, v, f, z) => fd + s.kp * (fd - f) + s.ki * z - kd * v }); } const u = Math.min((t % 6) * .08, Tm), r = at(s.P, u); s.r = r; s.f = s.P[s.P.length - 1][3];
          const q = r[3] / 10 * .5, a = g.panel(0, 0, .42, .5, { x: [-1.7, 2.6], y: [0, 1], frame: false }); a.rect(q, .15, 2.2 - q, .7, { fill: 'teal', fa: .3, c: 'teal', r: 2 }); L.hatch(a, 2.2, .15, 2.2, .85); L.spring(a, q, .28, 2.2, .28, { n: 7, w: 2.5, c: 'ink', a: .7 }); hand(a, q, .52, .5, .28, -1.7); a.arrow(q + .08, .52, q + .08 + Math.max(.05, r[3] / 9), .52, { c: 'red', w: 6 }); a.text(1.2, .74, `f = ${fmt(r[3], 1)} N`, { c: 'red', bold: 1, fs: 15 }); if (s.d > 0) { a.arrow(-.4, .82, -.4 - s.d / 6, .82, { c: 'purple', w: 6 }); a.text(-.4, .82, '阻力 d', { c: 'purple', bold: 1, fs: 13, dy: -16 }); }
          const b = L.scope(g, .45, .02, 1, .5, { title: '接触力（N）；灰虚线：目标', x: [0, Tm], y: [0, 14], xt: [.1, .2, .3, .4], yt: [5, 10], cs: [{ P: s.P.map(v => [v[0], v[3]]), c: 'red', w: 3.5 }], refs: [{ y: 10, c: 'gray' }] }); b.dot(u, r[3], { r: 6, c: 'orange' }); const z = L.scope(g, 0, .55, 1, 1, { title: '各项力（N）；灰虚线：前馈，蓝：P，橙：I，绿：D', x: [0, Tm], y: [-14, 22], xt: [.1, .2, .3, .4], yt: [-10, 10, 20], xl: 't (s)', cs: [{ P: [[0, fd], [Tm, fd]], c: 'gray', dash: true }, { P: s.P.map(v => [v[0], s.kp * (fd - v[3])]), c: 'blue', w: 3 }, { P: s.P.map(v => [v[0], s.ki * v[5]]), c: 'orange', w: 3.5 }, { P: s.P.map(v => [v[0], -kd * v[2]]), c: 'green', w: 3 }] }); z.line(u, -14, u, 22, { c: 'purple', dash: true });
        },
        info: s => s.f == null ? '' : `最后停在 <b class="${Math.abs(s.f - 10) < .15 ? 'ok' : 'no'}">${fmt(s.f)} N</b>　公式 \\(d/(1+k_{pf})\\) = ${fmt(s.d / (1 + s.kp))} N${s.ki > 0 ? '，积分正在把它消掉' : ''}`
      },
      {
        sec: 'B 力的 PID', title: '换一面墙：稳定条件',
        g: { q: '在橡胶上调好的力控制器（临界阻尼），一个增益都不改，直接去压钢板。会怎样？', o: ['一样好，力传感器会自己适应', '反应变慢一些，但比原来更稳', '剧烈振荡，甚至一下下地弹开'], a: 2, why: R`环境弹簧就在反馈回路里。墙硬 100 倍，同样的微小位移带来 100 倍的力变化，回路的频率升到 10 倍，阻尼比降到十分之一。真实控制器每 1 毫秒才算一次，更跟不上。` },
        why: ['打磨、按压这类活，工件的材料经常会换。', '算出稳定条件，才知道增益能取多大。', '日常：用同样的手劲敲枕头和敲桌面｜工业现场：同一套打磨程序，会用在软硬不同的工件上'],
        q: R`力 PID 的增益能取多大？换墙要不要重调？`,
        body: R`把力 PID 代入 \(m\ddot x=F_c-f\)、\(f=k_ex\)，再求一次导，得到特征方程：\[ms^3+k_{df}s^2+k_e(1+k_{pf})s+k_ek_{if}=0\]用第 11 章的 Routh 判据，\(k_e\) 正好约掉：\[\boxed{\ 0<k_{if}<\frac{k_{df}(1+k_{pf})}{m}\ }\]不加积分时是二阶系统：\[\omega_n=\sqrt{\frac{k_e(1+k_{pf})}m},\quad\zeta=\frac{k_{df}}{2\sqrt{m\,k_e(1+k_{pf})}}\]\(k_e\) 变成 100 倍，\(\omega_n\) 变成 10 倍，\(\zeta\) 只剩十分之一。公式说"仍然稳定"，但采样跟不上（上一章），真机就会失稳。<br>对策：按<b>最硬</b>的墙设计阻尼；降低 \(k_{pf}\)；工具上加<b>软垫</b>，直接把 \(k_e\) 降下来。`,
        bodyS: '同一个人用同样的手法拍球：拍软气球，慢悠悠；拍弹力球，噼里啪啦停不下来。<b>手法没变，球变了</b>。<br>四个小窗用同一组增益，只换材料。先看"连续"，再切到"每 1 毫秒算一次"，钢板那格立刻完全失控。',
        one: R`\(k_{if}<k_{df}(1+k_{pf})/m\)；墙越硬，阻尼比越小。`, next: '擦玻璃时，往里要控力，沿着玻璃却要控位置。怎么分工？',
        ex: { q: R`\(m=2\) kg，橡胶 \(k_e=10^4\) N/m，\(k_{pf}=1\)。求临界阻尼的 \(k_{df}\) 和 \(k_{if}\) 上限；换成钢板 \(10^6\) N/m，\(\omega_n\) 和 \(\zeta\) 变成多少？`, s: [R`\(k_{df}=2\sqrt{2\times10^4\times2}=400\) N·s/m`, R`\(k_{if}<400\times2/2=400\) 1/s`, R`钢板：\(\omega_n=\sqrt{10^6\times2/2}=1000\) rad/s（约 159 Hz）`, R`\(\zeta=400/(2\sqrt{2\times10^6\times2})=0.1\)`], a: R`400、400；钢板上 1000 rad/s、\(\zeta=0.1\)。每 1 ms 采样一次，每个振荡周期只能算 6 次` },
        hard: R`<b>推导</b>：设平衡点附近的偏差为 \(\tilde x\)，恒定项全部消去，剩\[m\ddot{\tilde x}=-k_{pf}k_e\tilde x-k_{if}k_e\!\int\!\tilde x\,dt-k_{df}\dot{\tilde x}-k_e\tilde x\]对时间求导并设 \(\tilde x=e^{st}\)，得到上面的三次方程。除以 \(m\) 后，Routh 要求 \(a_2a_1>a_0\)：\[\frac{k_{df}}m\cdot\frac{k_e(1+k_{pf})}m>\frac{k_ek_{if}}m\]两边约去 \(k_e/m\) 即得上限。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'ts', label: '控制器', opts: [[0, '连续'], [.001, '每 1 ms 算一次']], val: 0 }, { k: 'kd', label: R`\(k_{df}\)（N·s/m）`, min: 50, max: 1500, step: 10, val: 400 }, { k: 'kp', label: R`\(k_{pf}\)`, min: 0, max: 4, step: .1, val: 1 }, { k: 'ki', label: R`\(k_{if}\)（1/s）`, min: 0, max: 800, step: 10, val: 0 }],
        draw(g, s, t) {
          const Tm = .15, m = 2, fd = 10, key = [s.ts, s.kd, s.kp, s.ki].join(); if (s.key !== key) { s.key = key; s.S = ENV.map(e => touch({ m, ke: e[0] * 1000, fd, T: Tm, h: 1e-5, dt: .0003, Ts: s.ts, ctl: (x, p, v, f, z) => fd + s.kp * (fd - f) + s.ki * z - s.kd * v })); } const u = Math.min((t % 5) / 3, 1) * Tm;
          s.z = ENV.map(e => s.kd / 2 / Math.sqrt(m * e[0] * 1000 * (1 + s.kp))); s.lim = s.kd * (1 + s.kp) / m; ENV.forEach((e, i) => { if (s.locked && i !== 1) return; const x = i % 2 * .51, y = i < 2 ? 0 : .51, P = s.S[i], bad = Math.max(...P.map(v => v[3])) > 24 || Math.max(...P.slice(-60).map(v => Math.abs(v[3] - 10))) > 4 && i > 1, z = L.scope(g, x, y, x + .49, y + .49, { title: `${e[1]}　ζ = ${fmt(s.z[i])}`, x: [0, Tm], y: [0, 24], xt: [.05, .1, .15], yt: [10, 20], xl: i > 1 ? 't (s)' : '', cs: [{ P: P.map(v => [v[0], v[3]]), c: bad ? 'red' : 'blue', w: 2.5 }], refs: [{ y: 10, c: 'gray' }] }), f = at(P, u)[3]; if (f < 24) z.dot(u, f, { r: 6, c: 'orange' }); });
        },
        info: s => s.z ? `\\(k_{if}\\) 上限 = <b>${fmt(s.lim, 0)}</b>，现在 ${s.ki}：<b class="${s.ki < s.lim ? 'ok' : 'no'}">${s.ki < s.lim ? '满足稳定条件' : '不稳定'}</b>${s.ts ? '（公式按连续控制算，采样后更严）' : ''}` : ''
      },
      {
        sec: 'C 分方向控制', title: '自然约束与人工约束',
        g: { q: '把圆销插进孔里。沿孔的方向（z）和横着的方向（x），各该控制什么？', o: ['z 和 x 都控位置，插得准', 'z 控位置，x 控力（目标 0）', 'z 控力（目标 0），x 控位置'], a: 1, why: '横着的方向被孔壁挡住，位置由孔决定，你只能管力；把力压到 0，销子就不会卡住。沿孔的方向前面没有东西挡，力由环境决定（近似 0），你只能管位置。' },
        why: ['一个方向上，位置和力只能指定一个，另一个由环境说了算。', '逐个方向分清楚，控制器就能分头设计。', '日常：推抽屉时，想一想哪些方向你说了算｜工业现场：写装配或打磨程序的第一步，就是填这张表'],
        q: '哪些方向归位置管，哪些归力管？',
        body: R`先建<b>约束坐标系</b> \(\{C\}\)，轴顺着接触面的法线或转轴。6 个方向（3 个平移、3 个转动）各有一对量：速度和力。<br><b>自然约束</b>（natural constraints）：环境定死的那一个。被挡住的方向<b>速度为 0</b>；没有东西挡的方向<b>力为 0</b>（忽略摩擦）。<br><b>人工约束</b>（artificial constraints）：每个方向剩下的那一个，由你指定目标值。<br>检查：两种约束各 6 条；同一方向上，自然约束管了速度，人工约束就管力，反过来也一样。<br>画面里<b>蓝色</b>箭头是你指定位置的方向，<b>橙色</b>是你指定力的方向。弯箭头表示转动。`,
        bodyS: '开一扇门：门轴决定了门<b>只能转</b>，你管转多快；你要是横着硬拽，只会跟合页较劲。墙和合页定下的规矩叫<b>自然约束</b>，你自己的安排叫<b>人工约束</b>。<br>换三个任务，看箭头颜色怎样变。橙色多，说明环境管得多。',
        one: '每个方向：环境定一个，你定另一个。', next: '分好了工，控制器怎样同时执行两种命令？',
        ex: { q: R`用橡皮擦在桌面上沿 x 擦，速度 0.1 m/s，压力 5 N，橡皮底面始终贴平。\(\{C\}\) 的 z 垂直桌面。列出两种约束（忽略摩擦）。`, s: [R`被桌面挡住：z 平移，绕 x、绕 y 转动 → \(v_z=0,\ \omega_x=\omega_y=0\)`, R`没被挡住：\(f_x=f_y=0,\ n_z=0\)`, R`剩下的由你定`], a: R`自然：\(v_z=\omega_x=\omega_y=0,\ f_x=f_y=n_z=0\)；人工：\(v_x=0.1,\ v_y=0,\ \omega_z=0,\ f_z=5\)（压向桌面），\(n_x=n_y=0\)` },
        mis: '给同一个方向同时指定位置和力，例如"压到 z = 0 而且压力 5 N"。环境只留了一个自由，两个要求不可能都满足。',
        scene: '3d', cam: { target: [.05, 0, .16], r: 2.7, th: -1.05, ph: .5 },
        knobs: [{ type: 'chips', k: 'm', label: '任务', opts: [[0, '擦桌面'], [1, '插销入孔'], [2, '开门']], val: 0 }],
        build(w, s) {
          s.g = [0, 1, 2].map(() => w.group()); w.box([0, 0, -.06], [1.8, 1.1, .12], { c: 'gray', op: .45, in: s.g[0] }); s.e = w.group({ in: s.g[0] }); w.box([0, 0, .06], [.3, .2, .12], { c: 'gold', op: .75, in: s.e }); w.cyl([0, 0, .1], [-.3, .16, .62], .03, { c: 'teal', in: s.e });
          [[.27, 0, .3, .84], [-.27, 0, .3, .84], [0, .27, .24, .3], [0, -.27, .24, .3]].forEach(([x, y, a, b]) => w.box([x, y, -.2], [a, b, .4], { c: 'gray', op: .42, in: s.g[1] })); s.p = w.group({ in: s.g[1] }); w.cyl([0, 0, -.06], [0, 0, .42], .09, { c: 'gold', op: .5, in: s.p }); w.cyl([.06, 0, .4], [.3, .16, .8], .03, { c: 'teal', in: s.p });
          w.cyl([0, 0, -.2], [0, 0, .8], .025, { c: 'ink', in: s.g[2] }); w.box([-.12, 0, .3], [.16, .1, 1], { c: 'gray', op: .5, in: s.g[2] }); s.d = w.group({ in: s.g[2] }); w.box([.45, 0, .3], [.8, .04, .9], { c: 'gold', op: .45, in: s.d }); w.sphere([.75, -.06, .3], .045, { c: 'teal', in: s.d });
          s.C = w.group(); const X = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], ring = (a, r, z) => LA.range(25, i => { const q = -.3 + 5 * i / 24, u = X[(a + 1) % 3], v = X[(a + 2) % 3]; return add(scale(X[a], z), add(scale(u, r * c(q)), scale(v, r * sn(q)))); }); s.A = X.map(e => w.arrow([0, 0, 0], scale(e, .6), { c: 'blue', r: .018, in: s.C })); s.B = X.map((e, a) => { const P = ring(a, .11, .4), g = w.group({ in: s.C }); w.line(P, { c: 'blue', r: .011, in: g }); w.arrow(P[21], add(P[24], sub(P[24], P[22])), { c: 'blue', r: .013, in: g }); return g; }); s.L = ['x', 'y', 'z'].map((n, i) => w.label('c' + n, n, scale(X[i], .68), 'dark')); s.o = -1;
        },
        tick(w, s, t) {
          const K = [[0, 0, 1, 1, 1, 0], [1, 1, 0, 1, 1, 0], [1, 1, 1, 1, 1, 0]][s.m]; s.g.forEach((g, i) => g.show(i === s.m)); if (s.o !== s.m || s.k0 !== s.locked) { s.o = s.m; s.k0 = s.locked; const col = v => s.locked ? 'gray' : v ? 'orange' : 'blue'; s.A.forEach((a, i) => a.color(col(K[i]))); s.B.forEach((a, i) => a.color(col(K[i + 3]))); }
          const x = .42 * sn(t * 1.1), z = -.14 - .13 * c(t * 1.1), a = -.55 - .5 * sn(t * .9), I = LA.I(3); s.e.set(LA.rt(I, [x, 0, 0])); s.p.set(LA.rt(I, [0, 0, z])); s.d.set(LA.rt(LA.rotz(a), [0, 0, 0])); const T = s.m === 0 ? LA.rt(I, [x, 0, .004]) : s.m === 1 ? LA.rt(I, [0, 0, .004]) : LA.rt(LA.rotz(a), [0, 0, 0]); s.C.set(T); s.L.forEach((l, i) => l.at(LA.pt(T, scale([[1, 0, 0], [0, 1, 0], [0, 0, 1]][i], .68))));
        },
        info: s => L.tbl([['', 'x', 'y', 'z', '转 x', '转 y', '转 z'], [['自然', 'f=0', 'f=0', 'v=0', 'ω=0', 'ω=0', 'n=0'], ['自然', 'v=0', 'v=0', 'f=0', 'ω=0', 'ω=0', 'n=0'], ['自然', 'v=0', 'v=0', 'v=0', 'ω=0', 'ω=0', 'n=0']][s.m], [['人工', 'v=0.1', 'v=0', 'f=5 N', 'n=0', 'n=0', 'ω=0'], ['人工', 'f=0', 'f=0', 'v=0.02', 'n=0', 'n=0', 'ω=0'], ['人工', 'f=0', 'f=0', 'f=0', 'n=0', 'n=0', 'ω=0.5']][s.m]], 2)
      },
      {
        sec: 'C 分方向控制', title: '力位混合：两个控制器各管一边',
        q: '一块斜着的白板，既要压住，又要沿着它擦。怎样同时做到？',
        why: ['法向要控力，切向要控位置，一个控制器只会一样。', '先在板子的坐标系里分工，再合成一组关节力矩。', '日常：用抹布擦斜屋顶，一手按着，一手来回抹｜工业现场：飞机蒙皮打磨、车身涂胶，压力恒定，路线精确'],
        body: R`在 \(\{C\}\) 里，用<b>选择矩阵</b> \(\mathbf S\)（对角阵）分工，1 = 控力，0 = 控位置：\[\mathbf F_C=\mathbf S\,\mathbf F_{\text{力}}+(\mathbf I-\mathbf S)\,\mathbf F_{\text{位}}\]\(\mathbf F_{\text{力}}\) 来自力 PID，\(\mathbf F_{\text{位}}\) 来自第 11 章的位置控制器。每个方向<b>恰好</b>听一个控制器的。<br>然后换到底座坐标系，再用第 7 章的公式分到关节：\[\boldsymbol\tau=\mathbf J^{\top}\,{}^0_C\mathbf R\,\mathbf F_C+\mathbf V+\mathbf G\]测量值要反着走一遍：手的位置和力先转到 \(\{C\}\)，再和目标比较。这叫<b>力位混合控制</b>（hybrid position/force control）。<br>画面：板子可能没装正，看三种做法的压力差多少。`,
        bodyS: '两个人合用一只手擦黑板：一个只管<b>"按多重"</b>，另一个只管<b>"抹到哪"</b>，互不插嘴。黑板歪了也不怕，管力的人会自动跟着黑板走。<br>把板子转歪，比较三种分工。选反的那一种最惨：该控力的方向硬顶，该控位置的方向没人管，手跟不上紫圈，自己慢慢漂。',
        one: R`\(\mathbf S\) 在 \(\{C\}\) 里选：法向控力，切向控位置。`, next: '力和位置分得这么死，有没有折中的办法？',
        ex: { q: R`2R 臂 \(\mathbf J=\begin{bmatrix}-0.596&-0.346\\0.233&-0.200\end{bmatrix}\)，白板法向（指向板内）\((0.8,-0.6)\)，压力 10 N。静止时除重力外要多大关节力矩？`, s: [R`\(\mathbf F=10\,(0.8,-0.6)=(8,-6)\) N`, R`\(\tau_1=-0.596\times8+0.233\times(-6)=-6.17\)`, R`\(\tau_2=-0.346\times8+(-0.200)\times(-6)=-1.57\)`], a: R`\((-6.17,\ -1.57)\) N·m，再加 \(\mathbf G(\mathbf q)\)` },
        hard: R`<b>要补偿惯性时</b>（画面里用的就是这一版），先在 \(\{C\}\) 里算加速度命令：\[\mathbf u_C=\mathbf S\,\mathbf u_f+(\mathbf I-\mathbf S)\,\mathbf u_x\]\(\mathbf u_x=\ddot{\mathbf x}_d+k_d\dot{\mathbf e}+k_p\mathbf e\)，\(\mathbf u_f=(\mathbf F_c-\mathbf F)/m\)（\(m\) 取一个设定的质量）。再按计算力矩的思路：\[\boldsymbol\tau=\mathbf M\mathbf J^{-1}\big({}^0_C\mathbf R\,\mathbf u_C-\dot{\mathbf J}\dot{\mathbf q}\big)+\mathbf V+\mathbf G+\mathbf J^{\top}\mathbf F\]模型准确时，手的加速度正好等于命令值，两个方向完全解耦。式中有 \(\mathbf J^{-1}\)，要避开奇异位形。`,
        note: R`有的教材把 \(\mathbf S\) 的 1 定义为控位置，做题先看题目的定义。画面中白板没有摩擦。"全控位置"时，手臂在手上的刚度随姿势变化，所以板子没歪，压力也会慢慢漂。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '分工', opts: [[0, '法向力，切向位置'], [1, '全控位置'], [2, '选反了']], val: 0 }, { k: 'er', label: '板子装歪了（°）', min: -8, max: 8, step: 1, val: 5 }],
        draw(g, s, t) {
          const Tm = 3.2, f0 = rad(75), p0 = [.62, -.04], fd = 10, ke = 1e4, S0 = .32, ph = f0 + rad(s.er), ta = [c(ph), sn(ph)], na = [sn(ph), -c(ph)], tb = [c(f0), sn(f0)], nb = [sn(f0), -c(f0)], dt2 = (a, b) => a[0] * b[0] + a[1] * b[1];
          const run = md => { const h = .0005, D2 = L.dyn(ROD), P = []; let q = L.ik(...add(p0, scale(na, fd / ke)), la, -1), w = [0, 0]; const J0 = L.jac(q, la), Li = LA.mul(LA.mul(J0, LA.inv(D2.M(q))), LA.T(J0)), dep = md === 2 ? fd / ke : fd * (dt2(nb, LA.mul(Li, nb)) / 400 + 1 / ke); for (let i = 0; i <= Tm / h; i++) { const tt = i * h, pe = L.fk(q, la)[2], J = L.jac(q, la), v = LA.mul(J, w), r = sub(pe, p0), f = Math.max(0, ke * dt2(r, na)), Fe = scale(na, f), [sd, vd, ad] = cub(0, S0, 2.8, tt), xt = dt2(r, tb), xn = dt2(r, nb), vt = dt2(v, tb), vn = dt2(v, nb), pos = (x, y, d, dv, a) => a + 40 * (dv - y) + 400 * (d - x), frc = (y, fm) => (fd + (fd - fm) - 400 * y - fm) / 2; if (i % 20 === 0) P.push([tt, ...pe, f, xt - sd, ...q]); const ut = md === 2 ? frc(vt, dt2(Fe, tb)) : pos(xt, vt, sd, vd, ad), un = md === 0 ? frc(vn, dt2(Fe, nb)) : pos(xn, vn, dep, 0, 0), w12 = w[0] + w[1], jd = [-la[0] * c(q[0]) * w[0] ** 2 - la[1] * c(q[0] + q[1]) * w12 ** 2, -la[0] * sn(q[0]) * w[0] ** 2 - la[1] * sn(q[0] + q[1]) * w12 ** 2], a = LA.solve(J, sub(add(scale(tb, ut), scale(nb, un)), jd)); if (!a) break; const M = D2.M(q), VG = add(D2.V(q, w), D2.G(q)), tau = add(add(LA.mul(M, a), VG), md === 1 ? [0, 0] : LA.mul(LA.T(J), Fe)), qa = LA.solve(M, sub(sub(tau, VG), LA.mul(LA.T(J), Fe))); w = add(w, scale(qa, h)); q = add(q, scale(w, h)); } return P; };
          if (s.er !== s.key) { s.key = s.er; s.S = [0, 1, 2].map(run); } const u = Math.min(t % 4.4, Tm), P = s.S[s.m], r = at(P, u), sd = cub(0, S0, 2.8, u)[0], K = ['green', 'blue', 'orange'], p = g.panel(0, 0, 1, .6, { x: [-.3, 1.25], y: [-.2, .56], free: false, frame: false });
          const b0 = add(p0, scale(ta, -.12)), b1 = add(p0, scale(ta, .5)); p.line(...add(p0, scale(tb, -.12)), ...add(p0, scale(tb, .5)), { c: 'gray', dash: true }); L.hatch(p, ...b0, ...b1, { c: 'ink' }); p.text(...b1, '白板', { bold: 1, dx: 34 }); if (s.er) p.text(...add(p0, scale(tb, .5)), '以为的位置', { c: 'mut', fs: 12, dx: s.er > 0 ? 62 : -46, dy: s.er > 0 ? 14 : 0 });
          p.path(P.filter(v => v[0] <= u).map(v => [v[1], v[2]]), { c: K[s.m], w: 4 }); const gh = add(p0, scale(tb, sd)); p.dot(...gh, { r: 8, fill: 'none', ring: 'purple', w: 3 }); L.arm(p, [r[5], r[6]], la, { w: 13 }); const e = [r[1], r[2]]; p.arrow(...e, ...add(e, scale(tb, .17)), { c: s.m === 2 ? 'orange' : 'blue', w: 4 }); p.arrow(...e, ...add(e, scale(nb, .17)), { c: s.m === 0 ? 'orange' : 'blue', w: 4 }); if (r[3] > .3) { const k = clamp(r[3] / 90, .04, .3), a = add(e, scale(na, .2)); p.arrow(...a, ...add(a, scale(na, k)), { c: 'red', w: 6 }); }
          p.text(-.28, .5, '蓝箭头：控位置', { c: 'blue', bold: 1, fs: 13, align: 'left' }); p.text(-.28, .44, '橙箭头：控力', { c: 'orange', bold: 1, fs: 13, align: 'left' }); p.text(-.28, .38, '紫圈：现在该擦到的地方', { c: 'purple', bold: 1, fs: 13, align: 'left' });
          const z = L.scope(g, 0, .63, 1, 1, { title: '压力（N）；绿：混合，蓝：全控位置，橙：选反了，灰虚线：目标 10 N', x: [0, Tm], y: [0, 40], xt: [1, 2, 3], yt: [10, 20, 30], xl: 't (s)', cs: s.S.map((Q, i) => ({ P: Q.map(v => [v[0], v[3]]), c: K[i], w: i === s.m ? 4 : 2, a: i === s.m ? 1 : .5 })), refs: [{ y: 10, c: 'gray' }] }); if (r[3] < 40) z.dot(u, r[3], { r: 6, c: K[s.m] }); s.r = P[P.length - 1];
        },
        info: s => s.r ? `擦完时：压力 <b class="${Math.abs(s.r[3] - 10) < 1 ? 'ok' : 'no'}">${fmt(s.r[3], 1)} N</b>（目标 10），离该到的地方 <b class="${Math.abs(s.r[4]) < .02 ? 'ok' : 'no'}">${fmt(Math.abs(s.r[4]) * 1000, 0)} mm</b>` : ''
      },
      {
        sec: 'D 像弹簧一样', title: '阻抗控制：让手像一根弹簧',
        q: '不想分方向，又怕撞坏东西，还有别的办法吗？',
        why: ['混合控制要准确知道接触面在哪、朝哪，现场往往不知道。', '干脆规定"被推多少，就让多少"，撞上了也不会硬顶。', '日常：握手时手臂带点弹性，既不僵硬也不瘫软｜工业现场：协作机器人的"柔顺模式"，拖动示教、装配都靠它'],
        body: R`<b>阻抗控制</b>（impedance control）管的是<b>力和偏差的关系</b>：让手表现得像一个指定的弹簧加阻尼器。\[\mathbf F_c=\mathbf K_t(\mathbf x_d-\mathbf x)-\mathbf B_t\dot{\mathbf x},\qquad\boldsymbol\tau=\mathbf J^{\top}\mathbf F_c+\mathbf G\]刚度 \(\mathbf K_t\)、阻尼 \(\mathbf B_t\) 由你选，各方向可以不同。其实就是第 11 章的"PD + 重力补偿"搬到了手上，不需要力传感器。<br>· 空中：手停在 \(\mathbf x_d\)，像位置控制；<br>· 被推：偏离 \(f/K_t\)，松手就回来；<br>· 碰墙：把 \(\mathbf x_d\) 放进墙里深 \(\delta\) 处（<b>虚拟目标</b>），墙比 \(K_t\) 硬得多时 \(f\approx K_t\delta\)。<br>缺点：力只是大致准确。`,
        bodyS: '手和目标点之间连着一根<b>看不见的弹簧</b>。目标在空中，手就跟过去；目标伸进墙里，手停在墙面，弹簧被拉长，拉多长就压多重。<br>拖动紫色目标点试试，再点"推一下"，看它让开又回来。弹簧调硬，它就更像第 11 章的手臂。',
        one: R`阻抗控制：\(f\approx K_t\delta\)，用虚拟弹簧换来柔顺。`, next: '位置、力、混合、阻抗，四种办法什么时候用哪一种？',
        ex: { q: R`\(K_t=500\) N/m，要对硬墙压 10 N。虚拟目标放多深？墙其实近了 1 mm，力变成多少？和第 1 步比较。`, s: [R`\(\delta=10/500=0.02\) m \(=20\) mm`, R`近 1 mm：\(500\times0.021=10.5\) N`, R`第 1 步的硬手臂：10 N → 101 N`], a: R`20 mm；10.5 N，只变了 0.5 N` },
        hard: R`更完整的写法连惯性也指定：\[\mathbf M_t\ddot{\mathbf x}+\mathbf B_t(\dot{\mathbf x}-\dot{\mathbf x}_d)+\mathbf K_t(\mathbf x-\mathbf x_d)=-\mathbf F\]这要用力传感器测出 \(\mathbf F\)，再按计算力矩的方式实现。反过来做也行：<b>导纳控制</b>（admittance control）先测力，用同一个方程算出"该让到哪里"，再交给普通的位置控制器，适合只开放位置接口的工业机器人。`,
        mis: R`把虚拟目标当成手要到达的位置。它故意放在墙里，手永远到不了，差的那一段正好产生力。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true }, drag: '拖动紫色目标点，拖进墙里',
        knobs: [{ k: 'kx', label: R`水平刚度（N/m）`, min: 50, max: 2000, step: 50, val: 300 }, { k: 'ky', label: '竖直刚度（N/m）', min: 50, max: 2000, step: 50, val: 300 }, { type: 'button', label: '往左下推一下手', on(s) { s.push = s.t; } }],
        init(s) { s.p = [.76, .22]; s.D = L.dyn(ROD); s.x = [...L.ik(.6615, .22, la, -1), 0, 0]; s.H = []; s.push = -9; },
        draw(g, s, t, dt) {
          const W = .66, ke = 2e4, K = [s.kx, s.ky], B = K.map(k => 2 * Math.sqrt(k * 2)), n = Math.max(1, Math.round(Math.min(dt || 0, .05) / .001)), Fp = t - s.push < .35 ? [-40, -40] : [0, 0]; let e, f = 0, x = s.x; for (let i = 0; i < n; i++) { const q = [x[0], x[1]], w = [x[2], x[3]], J = L.jac(q, la), v = LA.mul(J, w); e = L.fk(q, la)[2]; f = Math.max(0, ke * (e[0] - W) + (e[0] > W ? 60 * v[0] : 0)); const Fc = [0, 1].map(k => K[k] * (s.p[k] - e[k]) - B[k] * v[k]), a = LA.solve(s.D.M(q), sub(LA.mul(LA.T(J), add(sub(Fc, [f, 0]), Fp)), add(s.D.V(q, w), scale(w, .3)))); x = [q[0] + (w[0] + a[0] * .001) * .001, q[1] + (w[1] + a[1] * .001) * .001, w[0] + a[0] * .001, w[1] + a[1] * .001]; } s.x = x; s.f = f; s.e = e; s.H.push([t, f]); while (s.H.length > 2 && s.H[0][0] < t - 5) s.H.shift();
          const p = g.panel(0, 0, 1, .64, { x: [-.3, 1.15], y: [-.28, .6], free: false, frame: false }); p.rect(W, -.28, .3, .84, { fill: 'gray', fa: .35, c: null, r: 0 }); L.hatch(p, W, -.28, W, .56, { c: 'ink' }); L.arm(p, x.slice(0, 2), la, { w: 14 }); L.spring(p, ...e, ...s.p, { n: 7, w: 3, c: 'teal', h: 8 }); if (f > .3) p.arrow(...e, e[0] + clamp(f / 150, .06, .4), e[1], { c: 'red', w: 6 }); if (f > .3) p.text(W + .16, e[1] - .1, `f = ${fmt(f, 0)} N`, { c: 'red', bold: 1, fs: 16 }); if (Fp[0]) p.arrow(e[0] + .16, e[1] + .16, e[0] + .02, e[1] + .02, { c: 'orange', w: 7 }); p.handle('p', s.p, { c: 'purple', label: '虚拟目标', min: [.2, -.2], max: [.95, .5] });
          const Y = 20 * Math.max(2, Math.ceil(Math.max(...s.H.map(v => v[1])) / 18)), z = L.scope(g, 0, .68, 1, 1, { title: '接触力（N），最近 5 秒', x: [Math.max(0, t - 5), Math.max(5, t)], y: [0, Y], yt: [Y / 4, Y / 2, Y * .75], cs: [{ P: s.H, c: 'red', w: 3 }] }); z.dot(t, f, { r: 5, c: 'red' });
        },
        info(s) { if (!s.e) return ''; const d = Math.max(0, s.p[0] - .66), k = s.kx * 2e4 / (s.kx + 2e4); return d > 0 ? `目标在墙里 ${fmt(d * 1000, 0)} mm：预计 \\(K_t\\delta\\) ≈ ${fmt(k * d, 1)} N，实际 <b>${fmt(s.f, 1)} N</b>` : `没有接触墙，手离目标 <b>${fmt(norm(sub(s.p, s.e)) * 1000, 0)} mm</b>`; }
      },
      {
        sec: 'D 像弹簧一样', title: '四种办法，什么时候用哪种',
        g: { q: '只开力控制（目标 10 N），而手前面什么也没有。手会怎样？', o: ['停在原地，等东西靠过来', '一直往前冲，直到撞上东西', '发现扑空，慢慢缩回起点'], a: 1, why: '力传感器读到 0，误差一直是 10 N，控制器就不停地往前推。空中没有东西能提供反力，误差永远消不掉。所以真正的程序都是先用位置控制靠近，碰到以后才切换到力控制。' },
        why: ['每种控制都有它不能去的地方。', '认清任务是在空中、在接触，还是说不准，就知道该选谁。', '日常：摸黑在墙上找开关｜工业现场：接触类任务的程序里，要写清楚什么时候换控制方式'],
        q: '同样去碰一面位置不准的墙，几种控制各会怎样？',
        body: R`<table><tr><th>办法</th><th>适合</th><th>弱点</th></tr><tr><td>位置控制</td><td>空中，路线要准</td><td>一碰就是大力</td></tr><tr><td>力控制</td><td>已经接触，压力要准</td><td>空中会往前冲</td></tr><tr><td>力位混合</td><td>接触面已知，两样都要准</td><td>要知道 \(\{C\}\)，要切换</td></tr><tr><td>阻抗控制</td><td>接触时有时无，环境说不准</td><td>力和位置都只是大致准</td></tr></table>常见流程：<b>靠近</b>（位置或阻抗控制，低速）→ <b>碰到</b>（力超过阈值）→ <b>施力</b>（切换到力控制或混合控制）→ <b>离开</b>（切回来）。<br>撞上瞬间的冲击力和速度成正比，大约 \(v\sqrt{m\,k_e}\)，所以靠近时一定要慢。`,
        bodyS: '三个人蒙着眼去按同一堵墙。<b>位置控制</b>的人数好步数就走，墙近了就撞得生疼；<b>力控制</b>的人摸不到墙就一直往前赶；<b>阻抗控制</b>的人手臂带弹性，轻轻搭上去。<br>把墙挪近、挪远，看三条曲线谁最稳。',
        one: '空中控位置，接触控力，说不准就用阻抗。', next: '工具齐了。用一道完整的大题，把十二章串起来。',
        ex: { q: R`手的等效质量 2 kg，以 0.1 m/s 撞上 \(k_e=2\times10^4\) N/m 的硬橡胶。冲击力大约多大？速度减半呢？`, s: [R`动能全变成弹簧能量：\(\tfrac12mv^2=\tfrac12k_ex^2\)`, R`\(f=k_ex=v\sqrt{mk_e}=0.1\times\sqrt{4\times10^4}\)`], a: R`约 20 N；速度减半就是 10 N` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'w', label: '墙比预计远（mm）', min: -15, max: 60, step: 1, val: -5 }, { k: 'kd', label: R`力控制的 \(k_{df}\)`, min: 60, max: 400, step: 10, val: 100 }],
        draw(g, s, t) {
          const Tm = 2, m = 2, ke = 2e4, x0 = -.06, w = s.w / 1000, key = s.w + '|' + s.kd; if (s.key !== key) { s.key = key; const ser = k => k * ke / (k + ke), pd = k => { const d = 10 / ser(k), b = 2 * Math.sqrt(m * k); return (T, x, v) => { const [xd, vd] = cub(x0, d, 1, T); return k * (xd - x) + b * (vd - v); }; }, o = { m, ke, w, x0, T: Tm, h: 1e-4, dt: .002 }; s.S = [touch({ ...o, ctl: pd(1e5) }), touch({ ...o, fd: 10, ctl: (T, x, v, f) => 10 + (10 - f) - s.kd * v }), touch({ ...o, ctl: pd(500) })]; s.m = s.S.map(P => [Math.max(...P.map(v => v[3])), P[P.length - 1][3], P[P.length - 1][1]]); }
          const u = s.locked ? 0 : Math.min((t % 6) * .5, Tm), K = ['blue', 'orange', 'teal'], N = ['位置', '力', '阻抗'], p = g.panel(0, 0, 1, .55, { x: [-95, 95], y: [0, 3], frame: false }); if (!s.locked) p.rect(s.w, .1, 95 - s.w, 2.75, { fill: 'gray', fa: .4, c: 'ink', w: 2, r: 0 }); p.line(0, 0, 0, 2.95, { c: 'purple', dash: true }); p.text(0, 2.95, '预计的墙面', { c: 'purple', fs: 12, bold: 1, dy: -10 }); s.S.forEach((P, i) => { const r = at(P, u), x = Math.min(r[1] * 1000, 94), y = 2.4 - i * .95; p.line(-88, y, x - 12, y, { c: K[i], w: 12 }); p.rect(x - 16, y - .24, 16, .48, { fill: K[i], c: K[i], r: 4 }); p.text(-88, y, N[i] + '控制', { c: K[i], bold: 1, fs: 14, dy: -20, align: 'left' }); if (r[3] > .5) p.text(Math.max(x, s.w) + 4, y, `${fmt(r[3], 0)} N`, { c: 'red', bold: 1, fs: 16, align: 'left' }); });
          if (s.locked) return; const z = L.scope(g, 0, .59, 1, 1, { title: '接触力（N）；蓝：位置，橙：力，青：阻抗，灰虚线：目标 10 N', x: [0, Tm], y: [0, 105], xt: [.5, 1, 1.5], yt: [25, 50, 75, 100], xl: 't (s)', cs: s.S.map((P, i) => ({ P: P.map(v => [v[0], v[3]]), c: K[i], w: 3 })), refs: [{ y: 10, c: 'gray' }] }); z.line(u, 0, u, 105, { c: 'purple', dash: true });
        },
        info: s => s.m && !s.locked ? L.tbl([['', '最大冲击', '最后的力'], ...['位置控制', '力控制', '阻抗控制'].map((n, i) => [n, fmt(s.m[i][0], 0) + ' N', s.m[i][0] < .01 ? '没碰到' : `<b class="${Math.abs(s.m[i][1] - 10) < 1.5 ? 'ok' : 'no'}">${fmt(s.m[i][1], 1)} N</b>`])]) : ''
      },
      {
        sec: 'E 综合', title: '综合大题 ①：从 DH 到逆解',
        q: '给一台没见过的机械臂，第一步做什么？',
        why: ['前面每章练一件事，考试把它们串成一道题。', '同一台机器人走完全程，才看得出每一步的结果给谁用。', '日常：学会了切、炒、调味，最后要做一桌菜｜工业现场：调试一台新机器人，顺序就是建模、验证、上控制'],
        body: R`<b>题目</b>：关节 1 让滑块沿竖直立柱升降（\(d_1\)，滑块 \(m_1=4\) kg）；关节 2 绕水平轴转动（\(\theta_2\)，从水平量起）；杆长 \(l=0.5\) m，质量不计；末端质点 \(m_2=2\) kg。任务：贴着竖直的墙往上擦。<br><b>第 1 问</b>：DH 表、正解、逆解。<br>\(\hat{\mathbf z}_1\) 竖直（移动方向），\(\hat{\mathbf z}_2\) 水平（转轴），两轴相交，所以 \(a_1=0,\ \alpha_1=90^\circ\)：<table><tr><th>\(i\)</th><th>\(\alpha_{i-1}\)</th><th>\(a_{i-1}\)</th><th>\(d_i\)</th><th>\(\theta_i\)</th></tr><tr><td>1</td><td>0</td><td>0</td><td><b>\(d_1\)</b></td><td>0</td></tr><tr><td>2</td><td>90°</td><td>0</td><td>0</td><td><b>\(\theta_2\)</b></td></tr><tr><td>T</td><td>0</td><td>\(l\)</td><td>0</td><td>0</td></tr></table>末端：\(x=l\,c_2,\quad z=d_1+l\,s_2\)。<br>逆解：\(\theta_2=\pm\arccos(x/l)\)，\(d_1=z-l\,s_2\)，两组。`,
        bodyS: '一台"电梯加摇臂"：滑块像电梯上下跑，摇臂绕着它转。到同一个点有<b>两种站法</b>：电梯停低一点、手臂往上抬；或者停高一点、手臂往下垂。<br>灰色影子就是另一种站法。点按钮换过去，手碰到的是同一个点。',
        one: '先贴坐标系填表，再连乘求正解，倒过来求逆解。', next: '几何有了。要多大的力才能动起来？',
        ex: { q: R`目标 \((x,z)=(0.25,\ 0.90)\) m，立柱行程 \(0\le d_1\le1\) m。求逆解。`, s: [R`\(c_2=0.25/0.5=0.5\Rightarrow\theta_2=\pm60^\circ\)`, R`\(\theta_2=60^\circ\)：\(d_1=0.90-0.433=0.467\)`, R`\(\theta_2=-60^\circ\)：\(d_1=0.90+0.433=1.333\)，超出行程`], a: R`\(d_1=0.467\) m，\(\theta_2=60^\circ\)（另一组超出行程）` },
        hard: R`连乘：\[\begin{aligned}{}^0_2\mathbf T&=\begin{bmatrix}1&0&0&0\\0&1&0&0\\0&0&1&d_1\\0&0&0&1\end{bmatrix}\begin{bmatrix}c_2&-s_2&0&0\\0&0&-1&0\\s_2&c_2&0&0\\0&0&0&1\end{bmatrix}\\&=\begin{bmatrix}c_2&-s_2&0&0\\0&0&-1&0\\s_2&c_2&0&d_1\\0&0&0&1\end{bmatrix}\end{aligned}\]末端在 \(\{2\}\) 里是 \((l,0,0)\)，代入得 \((l\,c_2,\ 0,\ d_1+l\,s_2)\)。检查：\(\theta_2=0\) 时杆水平，末端在 \((l,0,d_1)\)，和图一致。`,
        scene: '3d', cam: { target: [.12, 0, .7], r: 2.5, th: -1.2, ph: .22 },
        knobs: [{ k: 'd', label: R`\(d_1\)（m）`, min: 0, max: 1, step: .01, val: .47 }, { k: 'q', label: R`\(\theta_2\)`, min: -100, max: 100, step: 1, val: 60, fmt: deg }, { type: 'button', label: '换成另一组逆解', on(s) { s.d += 2 * PR.l * sn(rad(s.q)); s.q = -s.q; } }],
        build(w, s) { w.ground({ size: 2.4, step: .4 }); w.frame(LA.I(4), .22, { r: .009, label: '{0}' }); w.cyl([0, 0, 0], [0, 0, 1.45], .022, { c: 'gray', op: .5 }); s.b = w.group(); w.box([0, 0, 0], [.13, .1, .13], { c: 'gray', op: .55, in: s.b }); const T = prT([.47, 1]), A = o => w.arm([T[2], T[3]], { r: .036, joints: [0], base: false, ...o }); s.gh = A({ c: 'gray', jc: 'gray', tc: 'gray', op: .28 }); s.arm = A({}); s.f1 = w.frame(LA.I(4), .2, { r: .007, op: .45 }); s.f2 = w.frame(LA.I(4), .27, { r: .011, label: '{2}' }); s.ld = w.label('d1', R`\(d_1\)`, [0, 0, 0], 'gold'); s.ad = w.arrow([0, 0, 0], [0, 0, 1], { c: 'gold', r: .01 }); s.arc = w.line(LA.range(25, () => [0, 0, 0]), { c: 'purple', r: .007 }); s.lt = w.label('q2', R`\(\theta_2\)`, [0, 0, 0], 'dark'); s.h = w.line([[0, 0, 0], [1, 0, 0]], { c: 'mut', dash: .04 }); },
        tick(w, s) { const q = [s.d, rad(s.q)], T = prT(q), T2 = prT([s.d + 2 * PR.l * sn(q[1]), -q[1]]), e = LA.t(T[3]); s.e = e; s.d2 = s.d + 2 * PR.l * sn(q[1]); s.arm.set([T[2], T[3]]); s.gh.set([T2[2], T2[3]]).show(s.d2 > -.3 && s.d2 < 1.45); s.b.set(T[1]); s.f1.set(T[1]); s.f2.set(T[2]); s.ad.set([-.1, 0, 0], [-.1, 0, s.d]); s.ld.at([-.17, 0, s.d / 2]); s.h.set([[0, 0, s.d], [.42, 0, s.d]]); s.arc.set(LA.range(25, i => { const a = q[1] * i / 24; return [.2 * c(a), 0, s.d + .2 * sn(a)]; })); s.lt.at([.27 * c(q[1] / 2), 0, s.d + .27 * sn(q[1] / 2) - .03]); },
        info: s => s.e ? `末端 \\((x,z)\\) = (<b>${fmt(s.e[0])}</b>, <b>${fmt(s.e[2])}</b>) m${s.d < 0 || s.d > 1 ? ' <span class="no">现在这组超出行程</span>' : ''}　另一组：\\(d_1\\) = ${fmt(s.d2)}，\\(\\theta_2\\) = ${deg(-s.q)}${s.d2 < 0 || s.d2 > 1 ? ' <span class="no">超出行程</span>' : ''}` : ''
      },
      {
        sec: 'E 综合', title: '综合大题 ②：力矩和运动的关系',
        q: '按计划运动、同时顶住墙，两个电机各要出多大力？',
        why: ['这是考试说明里的第二件事：求力矩和运动状态的关系。', '雅可比管手上的力，动力学管自己的运动，两份加起来才是电机的活。', '日常：提着水桶上楼，力气一半给水桶，一半给自己｜工业现场：选电机时，把整条轨迹的力矩曲线算出来，看峰值'],
        body: R`<b>雅可比</b>（对 \(x,z\) 求偏导）：\[\mathbf J=\begin{bmatrix}0&-l\,s_2\\1&l\,c_2\end{bmatrix},\qquad\det\mathbf J=l\,s_2\]\(\theta_2=0\) 时奇异：杆正对着墙，沿 x 动不了。<br><b>拉格朗日</b>（第 9 章考题推过）：\[\begin{aligned}\mathbf M&=\begin{bmatrix}m_1+m_2&m_2l\,c_2\\m_2l\,c_2&m_2l^2\end{bmatrix}\\\mathbf V&=\begin{bmatrix}-m_2l\,s_2\dot\theta_2^2\\0\end{bmatrix},\ \mathbf G=\begin{bmatrix}(m_1+m_2)g\\m_2gl\,c_2\end{bmatrix}\end{aligned}\]完整方程（\(\mathbf F\) 是手对墙的力）：\[\boldsymbol\tau=\mathbf M\ddot{\mathbf q}+\mathbf V+\mathbf G+\mathbf J^{\top}\mathbf F\]画面：先用三次多项式靠近墙，停稳后再顶墙。`,
        bodyS: '电机出的力要付<b>四份账单</b>：让自己加速（蓝）、转弯甩出来的（紫）、托住重量（绿）、推墙（红）。黑线是总数。<br>把动作时间拖短，蓝色账单按平方涨。再看上面那张图：推墙时关节 1 的账单<b>一分钱没变</b>，因为推力是水平的，竖直的立柱替它顶住了。',
        one: R`\(\boldsymbol\tau=\mathbf M\ddot{\mathbf q}+\mathbf V+\mathbf G+\mathbf J^{\top}\mathbf F\)：四份相加。`, next: '力矩公式有了，怎样变成一个稳定的控制器？',
        ex: { q: R`① \(\theta_2=60^\circ,\ \dot\theta_2=2\) rad/s，要 \(\ddot d_1=1\) m/s²、\(\ddot\theta_2=-3\) rad/s²，没有接触。求两个关节的力。② 停在 \(\theta_2=60^\circ\)，用 20 N 顶墙呢？`, s: [R`\(\mathbf M=\begin{bmatrix}6&0.5\\0.5&0.5\end{bmatrix}\)，\(\mathbf M\ddot{\mathbf q}=(4.5,\ -1.0)\)`, R`\(\mathbf V=(-0.866\times4,\ 0)=(-3.46,\ 0)\)，\(\mathbf G=(58.86,\ 4.91)\)`, R`① 相加：\((59.9,\ 3.9)\)`, R`② \(\mathbf J^{\top}\mathbf F=(0,\ -0.433\times20)=(0,\ -8.66)\)，加 \(\mathbf G\)`], a: R`① 59.9 N 和 3.9 N·m；② 58.9 N 和 −3.76 N·m` },
        hard: R`<b>三个快速检查</b>（考场上值得花一分钟）：<br>① \(\mathbf M\) 对称，\(\det\mathbf M=m_2l^2(m_1+m_2s_2^2)>0\)，正定；<br>② \(\mathbf G=\partial U/\partial\mathbf q\)，\(U=(m_1+m_2)gd_1+m_2gl\,s_2\)，对得上；<br>③ \(\theta_2=90^\circ\) 时 \(M_{12}=0\)：杆竖直，转动只让质点水平移动，和升降互不牵连，符合直觉。<br>速度项里没有 \(\dot d_1\dot\theta_2\) 的乘积，所以这台机器人没有科氏项，只有离心项。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'T', label: '靠近用时（s）', min: .4, max: 1.5, step: .05, val: .6 }, { k: 'f', label: '顶墙的力（N）', min: 0, max: 40, step: 1, val: 20 }],
        draw(g, s, t) {
          const Tm = 2, E = x => { const a = [0, 1].map(i => cub(qA[i], qB[i], s.T, x - .1)), q = a.map(v => v[0]), w = a.map(v => v[1]), dd = a.map(v => v[2]), F = x > s.T + .3 ? s.f : 0; return { q, M: prM(q, dd), V: prV(q, w), G: prG(q), F: [0, -PR.l * sn(q[1]) * F], f: F }; }, u = Math.min(t % 5 * .5, Tm), e = E(u), p = g.panel(0, 0, g.narrow ? 1 : .38, g.narrow ? .34 : 1, { x: [-.3, .6], y: [-.1, 1.42], free: false, frame: false }); p.rect(.25, .55, .12, .75, { fill: 'gray', fa: .35, c: null, r: 0 }); L.hatch(p, .25, .55, .25, 1.3, { c: 'ink' }); const tip = prArm(p, e.q); if (e.f) { p.arrow(tip[0], tip[1], tip[0] + .06 + e.f / 160, tip[1], { c: 'red', w: 6 }); p.text(tip[0] + .16, tip[1], `${e.f} N`, { c: 'red', bold: 1, fs: 15, dy: -20 }); }
          const X = LA.linspace(0, Tm, 240).map(x => [x, E(x)]), tot = v => i => v.M[i] + v.V[i] + v.G[i] + v.F[i], Y = [[-45, 115], [-17, 17]]; [0, 1].forEach(i => { const z = L.scope(g, g.narrow ? 0 : .4, g.narrow ? (i ? .69 : .36) : (i ? .52 : 0), 1, g.narrow ? (i ? 1 : .68) : (i ? 1 : .49), { pad: g.narrow ? { t: 22, b: 14 } : {}, title: i ? '关节 2 力矩（N·m）' : '关节 1（N）；蓝 M，紫 V，绿 G，红 JᵀF，黑：总和', x: [0, Tm], y: Y[i], xt: [.5, 1, 1.5, 2], yt: i ? [-10, 10] : [-30, 30, 60, 90], xl: i ? 't (s)' : '', cs: [['M', 'blue'], ['V', 'purple'], ['G', 'green'], ['F', 'red']].map(([k, col]) => ({ P: X.map(v => [v[0], v[1][k][i]]), c: col, w: 2.5 })).concat({ P: X.map(v => [v[0], tot(v[1])(i)]), c: 'ink', w: 3.5 }) }); z.line(u, Y[i][0], u, Y[i][1], { c: 'purple', dash: true }); }); s.pk = [0, 1].map(i => Math.max(...X.map(v => Math.abs(tot(v[1])(i))))); s.now = [tot(e)(0), tot(e)(1)];
        },
        info: s => s.pk ? `现在：关节 1 <b>${fmt(s.now[0], 1)} N</b>，关节 2 <b>${fmt(s.now[1], 1)} N·m</b>　全程峰值：${fmt(s.pk[0], 1)} N，${fmt(s.pk[1], 1)} N·m` : ''
      },
      {
        sec: 'E 综合', title: '综合大题 ③：设计稳定的控制器',
        q: '先飞到墙边，再压着 20 N 往上擦。控制器怎么写，增益怎么取？',
        why: ['这是考试说明里的第三件事：设计稳定的 PID。', '空中用位置控制，碰到墙后两个关节分工，全章在这里合拢。', '日常：先把梯子靠稳，再一手扶墙一手刷漆｜工业现场：一段真实的打磨程序，结构就是这样'],
        body: R`<b>空中</b>：计算力矩 \(\boldsymbol\tau=\mathbf M\mathbf u+\mathbf V+\mathbf G\)，\(\mathbf u=\ddot{\mathbf q}_d+k_d\dot{\mathbf e}+k_p\mathbf e\)。取 \(\omega_n=8\)：\(k_p=64,\ k_d=16\)；若加积分，\(k_i<64\times16=1024\)。<br><b>碰到墙后分工</b>：墙的法向是 \(x\)，往上擦是 \(z\)。墙挡住 \(x\)，\(\theta_2\) 就动不了，于是<b>关节 2 控力，关节 1 控位置</b>（\(\dot\theta_2,\ddot\theta_2\approx0\)）：\[\begin{aligned}f_1&=(m_1+m_2)(u_1+g)\\\tau_2&=m_2l\,c_2(u_1+g)-l\,s_2F_c\end{aligned}\]\(F_c\) 是力 PID 的输出。关节 1 稳住时，沿 \(x\) 的等效质量 \(m=m_2/s_2^2=2.67\) kg。墙 \(k_e=10^4\) N/m，取 \(k_{pf}=1\)：<br>临界 \(k_{df}=2\sqrt{m\,k_e(1+k_{pf})}\approx460\)；<br>Routh：\(k_{if}<k_{df}(1+k_{pf})/m=345\)。`,
        bodyS: '擦墙时两个电机各干各的：升降的那个<b>只管往上走</b>，摇臂的那个<b>只管压多重</b>。这台机器人的结构刚好让两件事互不打扰。<br>试三件事：把墙挪近挪远；偷偷挂上一个控制器不知道的工具，看积分怎样救场；再把 k_if 推过 345，看它失稳。',
        one: '空中算力矩，接触后关节 1 控位置、关节 2 控力。', next: '一道题走过了十二章。最后把整门课收进一张图。',
        ex: { q: R`擦墙途中 \(\theta_2=60^\circ\)，\(\ddot d_{1d}=0\)，关节 1 误差 0.02 m、误差速度 0.05 m/s；力目标 20 N，实测 15 N，手沿 \(x\) 的速度 0.01 m/s，暂不用积分。求两个电机的输出。`, s: [R`\(u_1=16\times0.05+64\times0.02=2.08\) m/s²`, R`\(f_1=6\times(2.08+9.81)=71.3\) N`, R`\(F_c=20+1\times5-460\times0.01=20.4\) N`, R`\(\tau_2=0.5\times11.89-0.433\times20.4=5.945-8.833\)`], a: R`\(f_1=71.3\) N，\(\tau_2=-2.89\) N·m` },
        hard: R`<b>等效质量从哪来</b>：关节 1 不动时，第 2 行方程加上墙的反力是\[m_2l^2\ddot\theta_2=\tau_2-G_2+l\,s_2f=-l\,s_2(F_c-f)\]而贴墙时 \(\ddot x\approx-l\,s_2\ddot\theta_2\)，代入：\[\frac{m_2}{s_2^2}\,\ddot x=F_c-f\]正是第 3 步的 \(m\ddot x+f=F_c\)，\(m=m_2/s_2^2\)。\(\theta_2\to0\) 时 \(m\to\infty\)：接近奇异，沿 \(x\) 推不动，和第 10 章的等效质量一致。`,
        note: '真实程序在切换时还会让两个控制器的输出平滑过渡，这里直接切换。墙面没有摩擦。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'o', label: '墙比预计远（mm）', min: -20, max: 20, step: 1, val: 10 }, { k: 'pl', label: '没告诉控制器的工具（kg）', min: 0, max: 1, step: .1, val: .5 }, { k: 'ki', label: R`\(k_{if}\)（1/s）`, min: 0, max: 500, step: 5, val: 30 }],
        draw(g, s, t) {
          const Tm = 3, ke = 1e4, fd = 20, key = [s.o, s.pl, s.ki].join(); if (s.key !== key) { s.key = key; const h = 1e-4, m2 = PR.m2 + s.pl, xw = PR.l * c(qB[1]) + s.o / 1000, P = []; let q = [...qA], w = [0, 0], z = 0, con = false; for (let i = 0; i <= Tm / h; i++) { const T = i * h, x = PR.l * c(q[1]), v = -PR.l * sn(q[1]) * w[1], f = Math.max(0, ke * (x - xw)); if (!con && (f > 1 || T > 1.05)) con = T; const a = [0, 1].map(k => cub(qA[k], qB[k], 1, T)), b = T > 1.3 ? cub(qB[0], qB[0] + .3, 1.5, T - 1.3) : a[0], u1 = b[2] + 16 * (b[1] - w[0]) + 64 * (b[0] - q[0]); let f1, t2; if (!con) { const u2 = a[1][2] + 16 * (a[1][1] - w[1]) + 64 * (a[1][0] - q[1]), M = prM(q, [u1, u2]), V = prV(q, w), Gr = prG(q); f1 = M[0] + V[0] + Gr[0]; t2 = M[1] + Gr[1]; } else { const e = fd - f, Fc = fd + e + s.ki * z - 460 * v; if (f > .5 || z) z += e * h; f1 = mT * (u1 + G) + prV(q, w)[0]; t2 = ml * c(q[1]) * (u1 + G) - PR.l * sn(q[1]) * Fc; } if (i % 50 === 0) P.push([T, ...q, f, b[0], con ? 1 : 0]); const k = m2 * PR.l, r1 = f1 + k * sn(q[1]) * w[1] ** 2 - (PR.m1 + m2) * G, r2 = t2 + PR.l * sn(q[1]) * f - k * G * c(q[1]), A = PR.m1 + m2, B = k * c(q[1]), C = k * PR.l, dt = A * C - B * B; w = [w[0] + (C * r1 - B * r2) / dt * h, w[1] + (A * r2 - B * r1) / dt * h]; q = [q[0] + w[0] * h, clamp(q[1] + w[1] * h, -.5, 2.4)]; if (Math.abs(w[1]) > 200) w[1] = 0; } s.P = P; s.con = con; }
          const u = Math.min(t % 5.5 * .7, Tm), r = at(s.P, u), xw = .25 + s.o / 1000, p = g.panel(0, 0, .38, 1, { x: [-.3, .6], y: [-.1, 1.42], free: false, frame: false }); p.rect(xw, .5, .12, .88, { fill: 'gray', fa: .35, c: null, r: 0 }); L.hatch(p, xw, .5, xw, 1.38, { c: 'ink' }); p.line(.25, .46, .25, 1.4, { c: 'purple', dash: true }); const Q = s.P.filter(v => v[0] <= u && v[5]).map(v => prP([v[1], v[2]])); if (Q.length > 1) p.path(Q, { c: 'red', w: 4 }); const tip = prArm(p, [r[1], r[2]]); if (r[3] > .5) p.arrow(...tip, tip[0] + .05 + Math.min(r[3], 60) / 160, tip[1], { c: 'red', w: 6 }); p.text(-.06, r[1], '控位置', { c: 'blue', bold: 1, fs: 13, align: 'right', dx: -8 }); p.text((0 + tip[0]) / 2, (r[1] + tip[1]) / 2, r[5] ? '控力' : '控位置', { c: r[5] ? 'orange' : 'blue', bold: 1, fs: 13, dx: -34 });
          const a = L.scope(g, .4, 0, 1, .49, { title: '压力（N）；灰虚线：目标 20 N', x: [0, Tm], y: [0, 50], xt: [1, 2, 3], yt: [10, 20, 30, 40], cs: [{ P: s.P.map(v => [v[0], v[3]]), c: 'red', w: 3 }], refs: [{ y: 20, c: 'gray' }] }); a.line(s.con, 0, s.con, 50, { c: 'orange', dash: true }); a.text(s.con, 46, '切换', { c: 'orange', bold: 1, fs: 12, dx: -20 }); if (r[3] < 50) a.dot(u, r[3], { r: 6, c: 'red' }); const b = L.scope(g, .4, .52, 1, 1, { title: '滑块高度 d₁（m）；灰粗线：目标', x: [0, Tm], y: [.2, .85], xt: [1, 2, 3], yt: [.4, .6, .8], xl: 't (s)', cs: [{ P: s.P.map(v => [v[0], v[4]]), c: 'gray', w: 8, a: .35 }, { P: s.P.map(v => [v[0], v[1]]), c: 'blue', w: 3 }] }); b.dot(u, r[1], { r: 6, c: 'blue' }); const lt = s.P.slice(-120).map(v => v[3]); s.r = [LA.mean(lt), Math.max(...lt) - Math.min(...lt), s.P[s.P.length - 1]];
        },
        info: s => s.r ? `最后压力 <b class="${s.r[1] < 2 && Math.abs(s.r[0] - 20) < .5 ? 'ok' : 'no'}">${s.r[1] > 5 ? '振荡，不稳定' : fmt(s.r[0], 1) + ' N'}</b>（目标 20）　高度误差 <b>${fmt((s.r[2][4] - s.r[2][1]) * 1000, 1)} mm</b>　\\(k_{if}\\) 上限 345` : ''
      },
      {
        sec: 'E 综合', title: '全课复习地图',
        q: '十二章之间是什么关系？考前该从哪里查漏？',
        why: ['知识点单独背会散，连成一条线才想得起来。', '每章只留一个公式和一个自测题，答不上来就回去看那一章。', '日常：出远门前对着清单点一遍行李｜工业现场：工程师上手新机器人，走的也是这条路线'],
        body: R`考试说明里的<b>三件事</b>，正好对应三段路：<br><b>① 建运动学模型</b>（1–5 章）：贴坐标系 → DH 表 → 连乘 → 逆解，逆解要写全多组并检查行程。<br><b>② 力矩与运动状态</b>（6–10 章）：\(\mathbf J\) 和奇异 → \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\) → 牛顿–欧拉或拉格朗日得到 \(\mathbf M,\mathbf V,\mathbf G\) → 代入轨迹。<br><b>③ 设计稳定的 PID</b>（11–12 章）：模型抵消 → 由 \(\omega_n\) 定增益 → Routh 检查积分上限 → 接触方向改控力。<br>点画面里任意一章，看它的核心公式、常见问法和一道自测题。每题都能不看书答出来，这门课就过关了。`,
        bodyS: '整门课是一条流水线：先弄清<b>手在哪</b>，再弄清<b>要多大劲</b>，最后让它<b>自己纠正</b>。每一站的产品，都是下一站的原料。<br>点一点各个站牌。哪一站的自测题答不上来，就坐回那一站再走一遍。',
        one: '几何 → 速度与力 → 动力学 → 控制，一条线。', next: '学完了。去做小测验和考题演练，再回来补漏洞。',
        hard: R`<b>最容易丢分的八处</b><br>① DH 表和矩阵公式混用了两种约定（第 3 章）；<br>② 移动关节的 \(\theta\) 没填常数（第 3 章）；<br>③ 逆解只写了一组，或没检查行程（第 5 章）；<br>④ 力的方向：\(\mathbf F\) 是手对环境的力（第 7 章）；<br>⑤ 角度用度数代进了含角速度、角加速度的公式（第 8–10 章）；<br>⑥ 拉格朗日求 \(d/dt\) 时，漏掉随时间变的 \(c_2,\ r\)（第 9 章）；<br>⑦ 临界阻尼忘记乘惯量：\(k_d=2\sqrt{I\,k_p}\)（第 11 章）；<br>⑧ 加了积分却没检查 Routh 条件（第 11、12 章）。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true }, drag: '点画面里任意一章',
        knobs: [{ type: 'chips', k: 'm', label: '考试三件事', opts: [[0, '全部'], [1, '建模型'], [2, '力矩与运动'], [3, '设计 PID']], val: 0 }, { type: 'button', label: '看下一章', on(s) { s.n = s.n % 12 + 1; } }],
        init(s) { s.n = 1; },
        tap(g, s, [x, y]) { const X = x * 10, Y = (1 - y) / .62 ; MAP.forEach((m, i) => { if (Math.abs(X - m[1]) < .95 && Math.abs(Y - m[2]) < .13) s.n = i + 1; }); },
        draw(g, s, t) {
          const p = g.panel(0, 0, 1, .62, { x: [0, 10], y: [1, 0], frame: false, pad: { l: 0, r: 0, t: 0, b: 0 } }), grp = n => n < 6 ? 1 : n < 11 ? 2 : 3, K = [, 'blue', 'green', 'orange'], pos = n => [MAP[n - 1][1], MAP[n - 1][2]], on = n => !s.m || grp(n) === s.m; EDGE.forEach(([a, b], i) => { const A = pos(a), B = pos(b), h = Math.abs(A[1] - B[1]) < .02, k = on(a) && on(b) ? 1 : .25, sx = Math.sign(B[0] - A[0]), P = h ? [A[0] + sx * .86, A[1], B[0] - sx * .86, B[1]] : [A[0] + sx * Math.min(.6, Math.abs(B[0] - A[0]) * .3), A[1] + .1, B[0] - sx * Math.min(.6, Math.abs(B[0] - A[0]) * .3), B[1] - .105]; p.arrow(...P, { c: 'mut', w: 2.5, a: k }); const f = (t * .35 + i * .13) % 1; if (k === 1) p.dot(mix(P[0], P[2], f), mix(P[1], P[3], f), { r: 3.5, c: K[grp(b)] }); });
          MAP.forEach((m, i) => { const n = i + 1, k = on(n), sel = s.n === n; p.box(m[1], m[2], 1.72, .185, m[0], { c: K[grp(n)], w: sel ? 4 : 2, fill: sel ? 'yellow' : 'panel', fa: sel ? .55 : 1, sub: '第 ' + n + ' 章', a: k ? 1 : .3, fs: 14 }); });
          const m = MAP[s.n - 1], b = g.panel(0, .66, 1, 1, { x: [0, 1], y: [0, 1], title: `第 ${s.n} 章　${m[0]}` }); b.tex(.5, .62, m[3], { fs: 21 }); b.text(.5, .16, '常见问法：' + m[4], { fs: 14, bold: 1, max: b.ux * .96, bg: false });
        },
        info: s => { const m = MAP[(s.n || 1) - 1]; return `<b>自测（第 ${s.n || 1} 章）</b>：${m[5]}<details><summary>看答案</summary>${m[6]}</details>`; }
      }
    ],
    quiz: [
      { q: R`手上刚度 \(k_s=50\) N/mm，工件 \(k_e=50\) N/mm。工件比预计近了 2 mm，接触力大约增加多少？`, o: ['25 N', '50 N', '100 N', '200 N'], a: 1, e: R`两根弹簧串联：\(50\times50/100=25\) N/mm，乘 2 mm 得 50 N。用其中一个刚度直接乘，会算成 100 N。` },
      { q: R`力控制没有积分，\(k_{pf}=4\)，未知摩擦 5 N。稳态力误差是？`, o: ['5 N', '5/4 N', '4 N', '1 N'], a: 3, e: R`\(e_{ss}=d/(1+k_{pf})=5/5=1\) N。实际压力少了 \(e_{ss}\)，本身就让出了一份力去顶摩擦，所以分母里还有个 1，别漏掉。` },
      { q: '用橡皮在桌面上擦，忽略摩擦。下面哪一条是自然约束？', o: ['沿法向的速度为 0', '沿法向的压力为 5 N', '沿桌面的速度为定值', '绕法向的转速为 0'], a: 0, e: '自然约束由环境决定：桌面挡住了法向运动。压力 5 N、擦的速度、绕法向不转，都是人指定的，属于人工约束。' },
      { q: '力控制器（无积分）的增益不变，环境刚度变成 100 倍。按连续控制的公式，会怎样？', o: ['固有频率仍不变，阻尼比变成原来的 10 倍', '固有频率变成 100 倍，阻尼比仍然保持不变', '固有频率变成 10 倍，阻尼比变 1/10', '阻尼比变成负数，系统立刻不稳定'], a: 2, e: R`\(\omega_n\propto\sqrt{k_e}\)，\(\zeta\propto1/\sqrt{k_e}\)。连续公式仍说稳定，但振荡又快又密，真实的采样控制器往往跟不上。` },
      { q: R`阻抗控制，\(K_t=400\) N/m，虚拟目标原在硬墙里 25 mm 处。墙实际又近了 5 mm，压力约为？`, o: ['12 N', '10 N', '2 N', '60 N'], a: 0, e: R`深度变成 30 mm，\(f\approx K_t\delta=400\times0.030=12\) N。墙的刚度远大于 \(K_t\)，几乎不影响结果。` },
      { q: R`综合题里的升降臂转到 \(\theta_2=0\)（杆水平正对着墙），用 100 N 顶墙。除去重力，两个关节为顶墙各要出多少？`, o: ['关节 1 要 100 N，关节 2 为 0', '关节 1 为 0，关节 2 要 50 N·m', '两个都要出力', '都是 0'], a: 3, e: R`\(\mathbf J^{\top}\mathbf F=(0,\ -l\,s_2F)\)，\(s_2=0\) 时全为 0。力沿着杆穿过转轴，又垂直于立柱，全由结构承担；这也是奇异位形，沿 x 动不了。` }
    ],
    drills: [
      { q: R`手的等效质量 \(m=3\) kg，压在 \(k_e=2\times10^4\) N/m 的橡胶上，力 PID 取 \(k_{pf}=2\)。① 求临界阻尼的 \(k_{df}\)；② 求 \(k_{if}\) 的稳定范围；③ 没有积分、未知摩擦 6 N 时的稳态误差；④ 换成硬 10 倍的材料，阻尼比变成多少？`, s: [R`二阶部分：\(ms^2+k_{df}s+k_e(1+k_{pf})=0\)，\(k_{df}=2\sqrt{3\times2\times10^4\times3}\)`, R`Routh：\(k_{if}<k_{df}(1+k_{pf})/m=k_{df}\)`, R`\(e_{ss}=6/(1+2)\)`, R`\(\zeta\propto1/\sqrt{k_e}\)`], a: R`① 849 N·s/m；② \(0<k_{if}<849\) 1/s；③ 2 N；④ \(1/\sqrt{10}=0.32\)，会明显振荡` },
      { q: R`手抓紧一个滑块，沿直线导轨（x 方向）推动，导轨不许滑块做任何别的运动，忽略摩擦。列出自然约束、人工约束和选择矩阵（1 = 控力）。`, s: [R`被导轨挡住的方向：y、z 平移和三个转动`, R`没被挡住的只有 x 平移`, R`每个方向：自然约束管了速度，人工约束就管力`], a: R`自然：\(v_y=v_z=0,\ \omega_x=\omega_y=\omega_z=0,\ f_x=0\)；人工：\(v_x=v_d,\ f_y=f_z=0,\ n_x=n_y=n_z=0\)；\(\mathbf S=\mathrm{diag}(0,1,1,1,1,1)\)` },
      { q: R`2R 臂末端贴着竖直墙（法向 \(+x\)），\(\mathbf J=\begin{bmatrix}-0.6&-0.3\\0.4&0.2\end{bmatrix}\)。① 用 15 N 压墙，静止时关节力矩（不计重力）多大？② 算 \(\det\mathbf J\)，说明此时力位混合控制有什么问题。`, s: [R`\(\mathbf F=(15,\,0)\)，\(\boldsymbol\tau=\mathbf J^{\top}\mathbf F=(-0.6\times15,\ -0.3\times15)\)`, R`\(\det\mathbf J=-0.6\times0.2+0.3\times0.4\)`, R`两列成比例，手只能沿一条直线动`], a: R`① \((-9,\ -4.5)\) N·m；② \(\det=0\)，奇异：法向和切向的运动绑在一起，不能分别控制，\(\mathbf J^{-1}\) 也不存在，要换姿势` },
      { q: R`<b>综合</b>：水平面内的伸缩臂（不计重力）：关节 1 绕竖轴转动，手臂方向与 x 轴夹角 \(\theta\)；关节 2 沿手臂伸缩 \(r\)；末端质点 \(m=3\) kg，其余质量不计。① 写 DH 表；② 求 \(\mathbf J\) 和奇异位形；③ 求动力学方程；④ 用计算力矩控制，\(\omega_n=10\) rad/s、临界阻尼，求增益和 \(k_i\) 上限；⑤ \(\theta=0,\ r=0.5\) m 时手顶着法向为 \(+x\) 的墙，要压 15 N，两个关节各控什么、各出多少？`, s: [R`① \(\hat{\mathbf z}_1\) 竖直，\(\hat{\mathbf z}_2\) 沿手臂，两轴垂直相交：\((0,0,0,\theta_1)\)、\((-90^\circ,0,r,0)\)。此时手臂沿 \(\hat{\mathbf y}_1\)，所以 \(\theta=\theta_1+90^\circ\)`, R`② \(x=rc_\theta,\ y=rs_\theta\)，\(\mathbf J=\begin{bmatrix}-rs_\theta&c_\theta\\rc_\theta&s_\theta\end{bmatrix}\)，\(\det=-r\)`, R`③ \(\mathcal L=\tfrac12m(\dot r^2+r^2\dot\theta^2)\)，分别对 \(\theta,\ r\) 用拉格朗日方程`, R`④ \(k_p=\omega_n^2,\ k_d=2\omega_n\)，Routh：\(k_i<k_pk_d\)`, R`⑤ \(\theta=0\) 时 \(\mathbf J=\begin{bmatrix}0&1\\0.5&0\end{bmatrix}\)，\(\boldsymbol\tau=\mathbf J^{\top}(15,0)^{\top}\)`], a: R`② 只在 \(r=0\) 奇异；③ \(\tau=mr^2\ddot\theta+2mr\dot r\dot\theta\)，\(f_2=m\ddot r-mr\dot\theta^2\)；④ \(k_p=100,\ k_d=20,\ k_i<2000\)；⑤ 关节 2 控力，出 15 N；关节 1 控位置，静止时出 0` }
    ],
    summary: [
      { t: '环境弹簧', d: '位置误差乘以串联刚度，就是接触力', f: R`f=\frac{k_sk_e}{k_s+k_e}\,\delta` },
      { t: '力 PID', d: '目标力打底，阻尼取自手的速度', f: R`F_c=f_d+k_{pf}e_f+k_{if}\!\int\!e_f-k_{df}\dot x` },
      { t: '力 PID 稳定条件', d: 'Routh 判据；墙越硬阻尼比越小', f: R`0<k_{if}<k_{df}(1+k_{pf})/m` },
      { t: '力位混合', d: '在约束坐标系里逐方向分工', f: R`\mathbf F_C=\mathbf S\mathbf F_{\text{力}}+(\mathbf I-\mathbf S)\mathbf F_{\text{位}}` },
      { t: '阻抗控制', d: '让手表现得像指定的弹簧', f: R`\mathbf F_c=\mathbf K_t(\mathbf x_d-\mathbf x)-\mathbf B_t\dot{\mathbf x}` },
      { t: '整门课一条线', d: '运动、重力、接触，合成关节力矩', f: R`\boldsymbol\tau=\mathbf M\ddot{\mathbf q}+\mathbf V+\mathbf G+\mathbf J^{\top}\mathbf F` }
    ]
  });

  /* 复习地图：[名字, x, y, 公式, 常见问法, 自测题, 答案] */
  const MAP = [
    ['坐标系与旋转', .95, .12, R`{}^A\mathbf p={}^A_B\mathbf R\,{}^B\mathbf p,\qquad\mathbf R^{-1}=\mathbf R^{\top}`, '由轴的方向写出旋转矩阵；判断该左乘还是右乘', R`B 相对 A 绕 z 转 \(90^\circ\)，\({}^B\mathbf p=(1,0,0)\)。\({}^A\mathbf p\) 是多少？`, R`\((0,1,0)\)：正好是矩阵的第一列。`],
    ['齐次变换', 2.95, .12, R`{}^A_C\mathbf T={}^A_B\mathbf T\,{}^B_C\mathbf T,\qquad{}^B\mathbf t_A=-\mathbf R^{\top}\,{}^A\mathbf t_B`, '沿着圈列变换方程，已知三个求第四个', R`\(\mathbf R=\mathbf R_z(90^\circ)\)，\(\mathbf t=(2,0,0)\)，逆矩阵的平移部分是多少？`, R`\(-\mathbf R^{\top}\mathbf t=(0,2,0)\)。`],
    ['DH 参数', 4.95, .12, R`{}^{i-1}_i\mathbf T=\mathbf R_x(\alpha_{i-1})\mathbf D_x(a_{i-1})\mathbf R_z(\theta_i)\mathbf D_z(d_i)`, '贴坐标系，填 DH 表，用两个姿势检验', '移动关节和转动关节，表里哪一列是变量？', R`移动关节是 \(d_i\)，转动关节是 \(\theta_i\)；另外三个都是常数。`],
    ['正运动学', 6.95, .12, R`{}^0_T\mathbf T={}^0_1\mathbf T\,{}^1_2\mathbf T\cdots{}^n_T\mathbf T`, '由 DH 表连乘出末端位姿，画工作空间', R`2R 臂 \(l=(0.5,0.4)\)，\(\theta=(90^\circ,-90^\circ)\)，末端在哪？`, R`\((0.4,\ 0.5)\)。`],
    ['逆运动学', 8.95, .12, R`\theta_2=\pm\arccos\frac{x^2+y^2-l_1^2-l_2^2}{2l_1l_2}`, '求全部逆解，判断能不能到达，按限位挑选', R`2R 臂 \(l_1=l_2=1\)，目标 \((1,1)\)，\(\theta_2\) 有哪些值？`, R`\(\cos\theta_2=0\)，\(\theta_2=\pm90^\circ\)。`],
    ['速度与雅可比', 6.95, .5, R`\dot{\mathbf x}=\mathbf J(\mathbf q)\,\dot{\mathbf q},\qquad\det\mathbf J=0\ \Rightarrow\ \text{奇异}`, '求 J 和奇异位形，由手速求关节速度', R`2R 臂的 \(\det\mathbf J\) 是什么？何时奇异？`, R`\(l_1l_2\sin\theta_2\)；\(\theta_2=0\) 或 \(180^\circ\)，手臂伸直或折回。`],
    ['静力与力矩', 8.95, .5, R`\boldsymbol\tau=\mathbf J^{\top}\mathbf F`, '末端托着重物或顶着墙，求各关节力矩', R`\(\mathbf F\) 是谁对谁的力？题目给反了怎么办？`, '是手对环境的力；题目若给环境对手的力，先变号。'],
    ['牛顿–欧拉法', 4.95, .5, R`\mathbf F_i=m_i\dot{\mathbf v}_{Ci},\quad\mathbf N_i=\mathbf I_i\dot{\boldsymbol\omega}_i+\boldsymbol\omega_i\times\mathbf I_i\boldsymbol\omega_i`, '向外递推加速度，向内递推力，手算 2R', '怎样不单独写重力，也把重力算进去？', R`把底座的加速度设为向上的 \(g\)。`],
    ['拉格朗日法', 2.95, .5, R`\frac{d}{dt}\frac{\partial\mathcal L}{\partial\dot q_i}-\frac{\partial\mathcal L}{\partial q_i}=\tau_i,\qquad\mathcal L=K-U`, '写动能和势能，推导运动方程，指出离心项和科氏项', R`\(K=\tfrac12mr^2\dot\theta^2\)，\(r\) 也在变。\(\frac{d}{dt}\frac{\partial K}{\partial\dot\theta}\) 是多少？`, R`\(mr^2\ddot\theta+2mr\dot r\dot\theta\)，第二项就是科氏项。`],
    ['动力学与轨迹', 3.95, .88, R`\boldsymbol\tau=\mathbf M(\mathbf q)\ddot{\mathbf q}+\mathbf V(\mathbf q,\dot{\mathbf q})+\mathbf G(\mathbf q)`, '判断 M 是否合理；求三次多项式和最大力矩', R`三次多项式从静止到静止，路程 \(\Delta\)、时间 \(T\)。最大速度和加速度？`, R`\(1.5\Delta/T\) 和 \(6\Delta/T^2\)。`],
    ['位置控制 PID', 6.45, .88, R`k_p=\omega_n^2,\quad k_d=2\omega_n,\quad0<k_i<k_pk_d`, '设计增益，算稳态误差，用 Routh 判断稳定', R`单位质量，\(\omega_n=5\)、临界阻尼。\(k_p,k_d\) 和 \(k_i\) 上限？`, R`25、10、250。`],
    ['力控制', 8.95, .88, R`F_c=f_d+k_{pf}e_f+k_{if}\int e_f\,dt-k_{df}\dot x`, '列约束，写选择矩阵，设计接触方向的力 PID', R`\(m=2,\ k_{df}=100,\ k_{pf}=1\)，\(k_{if}\) 的上限？`, R`\(100\times2/2=100\)。`]
  ];
  const EDGE = [[1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [6, 7], [6, 8], [4, 9], [8, 10], [9, 10], [10, 11], [11, 12], [7, 12]];
})();
