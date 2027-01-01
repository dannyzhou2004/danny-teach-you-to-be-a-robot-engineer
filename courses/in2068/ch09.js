/* IN2068 第 9 章：多臂与灵巧手 */
(function () {
  const { fmt, rad, deg, range, mul, T, inv } = LA, L = LIB_in2068, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const G0 = 9.81;

  /* 两条平面三连杆臂抱一个箱子：左肩 (-0.7, 0)，右肩 (0.7, 0)；手掌水平贴住箱侧 */
  const LEN = [.45, .4, .12], BASE = [[-.7, 0], [.7, 0]], W = .5, BH = .22;
  const armQ = (side, c, th = 0) => {
    const k = side ? 1 : -1, contact = [c[0] + k * W / 2 * Math.cos(th), c[1] + k * W / 2 * Math.sin(th)], phi = side ? PI + th : th;
    const wrist = [contact[0] - LEN[2] * Math.cos(phi), contact[1] - LEN[2] * Math.sin(phi)];
    const [e] = L.ik2(BASE[side], wrist, LEN[0], LEN[1], side ? -1 : 1);
    const a1 = Math.atan2(e[1] - BASE[side][1], e[0] - BASE[side][0]), a2 = Math.atan2(wrist[1] - e[1], wrist[0] - e[0]);
    return [a1, a2 - a1, phi - a2];
  };
  const armP = (side, q) => L.pts(LEN, q, BASE[side]);
  const jac3 = q => [...L.jac(LEN, q), [1, 1, 1]];
  const boxPoly = (c, th = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * W / 2, y = j * BH / 2; return [c[0] + x * Math.cos(th) - y * Math.sin(th), c[1] + x * Math.sin(th) + y * Math.cos(th)]; });
  const drawBox = (g, c, th = 0, label = '') => { g.poly(boxPoly(c, th), { fill: 'gold', fa: .35, c: 'gold', w: 2 }); if (label) g.text(c[0], c[1], label, { bold: 1, fs: 14 }); };
  const drawArms = (g, c, th = 0) => [0, 1].forEach(i => { const q = armQ(i, c, th); g.rect(BASE[i][0] - .06, -.09, .12, .09, { fill: 'gray', fa: .6, c: 'gray' }); L.chain(g, armP(i, q), { w: 8, c: i ? 'green' : 'blue' }); });
  const VIEW = { x: [-.95, .95], y: [-.15, 1.05] };

  /* 两手分担：重心在 (d, 0)，总竖直力 m(g+a)，相向挤压 q。返回左右手对箱子的力 */
  const split = (m, d, q, a = 0) => { const Fy = m * (G0 + a), r = Fy * (.5 + d / W); return [[q, Fy - r], [-q, r]]; };
  const torques = (side, c, f) => { const q = armQ(side, c), J = L.jac(LEN, q); return mul(T(J), f); };

  /* 箱子水平方向的虚拟弹簧阻尼，半隐式欧拉 */
  const M4 = 4, K4 = 200, D4 = 2 * Math.sqrt(K4 * M4);
  const simBox = (F, T_ = 3, dt = 1 / 200) => { let x = 0, v = 0; const out = [0]; for (let i = 0; i < Math.round(T_ / dt); i++) { v += (F - K4 * x - D4 * v) / M4 * dt; x += v * dt; out.push(x); } return out; };
  const cache = {};
  const boxAt = (F, t) => { const tr = cache[F] || (cache[F] = simBox(F)); return tr[Math.min(tr.length - 1, Math.round(t * 200))]; };

  /* 五连杆并联机构 */
  const P5 = { b: .15, a: .25, c: .3 };
  const five = (t1, t2) => {
    const E1 = [-P5.b + P5.a * Math.cos(t1), P5.a * Math.sin(t1)], E2 = [P5.b + P5.a * Math.cos(t2), P5.a * Math.sin(t2)];
    const dx = E2[0] - E1[0], dy = E2[1] - E1[1], d = Math.hypot(dx, dy);
    if (d > 2 * P5.c || d < 1e-9) return null;
    const h = Math.sqrt(Math.max(0, P5.c * P5.c - d * d / 4)), x = [(E1[0] + E2[0]) / 2 - h * dy / d, (E1[1] + E2[1]) / 2 + h * dx / d];
    return { E1, E2, x };
  };
  /* 末端速度 = J 乘电机角速度 */
  const jac5 = (t1, t2) => {
    const s = five(t1, t2); if (!s) return null;
    const u = [s.E1, s.E2].map(E => [s.x[0] - E[0], s.x[1] - E[1]]), dE = [t1, t2].map(t => [-P5.a * Math.sin(t), P5.a * Math.cos(t)]);
    const A = u, B = [[u[0][0] * dE[0][0] + u[0][1] * dE[0][1], 0], [0, u[1][0] * dE[1][0] + u[1][1] * dE[1][1]]];
    if (Math.abs(A[0][0] * A[1][1] - A[0][1] * A[1][0]) < 1e-9) return null;
    return mul(inv(A), B);
  };
  const KM = 50;
  /* 在末端向下压 F 牛，电机像扭簧 KM：迭代求弹簧力矩和载荷平衡的电机角，返回末端下沉（米，不做小变形近似） */
  const sinkCache = {};
  const sink = (al, F) => {
    const key = al + ',' + F; if (key in sinkCache) return sinkCache[key];
    const t0 = [rad(180 - al), rad(al)]; let th = t0.slice();
    for (let i = 0; i < 4000; i++) { const J = jac5(th[0], th[1]); if (!J) break; const g = [0, 1].map(k => KM * (th[k] - t0[k]) + F * J[1][k]); if (Math.max(...g.map(Math.abs)) < 1e-9) break; th = th.map((v, k) => v - g[k] * .005); }
    return (sinkCache[key] = five(t0[0], t0[1]).x[1] - five(th[0], th[1]).x[1]);
  };
  const draw5 = (g, t1, t2) => {
    const s = five(t1, t2), B = [[-P5.b, 0], [P5.b, 0]];
    g.line(-.2, 0, .2, 0, { c: 'gray', w: 6 });
    if (!s) { [t1, t2].forEach((t, i) => g.line(...B[i], B[i][0] + P5.a * Math.cos(t), P5.a * Math.sin(t), { c: 'blue', w: 8 })); g.text(0, .5, '连不上：两肘离得太远', { c: 'red', bold: 1, fs: 16 }); return null; }
    g.line(...B[0], ...s.E1, { c: 'blue', w: 9 }); g.line(...B[1], ...s.E2, { c: 'blue', w: 9 }); g.line(...s.E1, ...s.x, { c: 'green', w: 7 }); g.line(...s.E2, ...s.x, { c: 'green', w: 7 });
    B.forEach(p => g.dot(...p, { r: 9, c: 'orange', ring: 'white', w: 2 })); [s.E1, s.E2].forEach(p => g.dot(...p, { r: 6, c: 'white' })); g.dot(...s.x, { r: 8, c: 'red', ring: 'white', w: 2 });
    return s;
  };

  /* 三指手：每根两节；两个协同量驱动 6 个关节（系数是为演示编的） */
  const S = [[.9, .2], [.7, -.3], [-.9, -.2], [-.7, .3], [.9, -.6], [.7, -.5]];
  const Q0 = [1.9, -.3, 1.25, .3, 2.2, -.3];
  const handQ = (z1, z2) => Q0.map((q, i) => q + S[i][0] * (-z1) * .6 * (i < 4 ? 1 : .8) + S[i][1] * z2 * .5);
  const FB = [[-.5, 0], [.5, 0], [0, 0]], FL = [.45, .4];

  RCI.chapter(9, {
    title: '多臂与灵巧手', en: 'Dual-arm and Dexterous Hands',
    intro: {
      need: '第 8 章的抓取矩阵和内力；第 3 章的转置换算；第 6 章的零空间。',
      goals: ['数出两臂抱箱子时还剩几个自由度', '把重力和惯性力分给两只手', '解释为什么两只手各自死守位置会很危险', '用几个协同量驱动多指手', '认出并联机构的奇异']
    },
    steps: [
      {
        sec: 'A 两只手', title: '两臂抱住一个箱子',
        g: { q: '两条平面手臂各有 3 个关节，手掌牢牢固定在同一个箱子两侧。这个整体还剩几个自由度？', o: ['6 个，两臂的关节数相加', '0 个，两只手互相锁死', '3 个，和箱子的平面运动一样'], a: 2, why: '箱子一动，两臂的 6 个关节就都被带着定下来了。用计数公式：3(6−1−6)+6 = 3。' },
        why: ['搬大箱子要两只手一起。', '两只手通过物体连成一个圈，还能怎么动？', '日常：两人抬沙发过门｜工业现场：双臂装配'],
        q: '两条手臂抱住一个物体，还能怎么动？',
        body: '手臂加箱子形成一个<b>闭链</b>（closed chain）。平面里的计数公式：\\[F=3(N-1-J)+\\textstyle\\sum f_j\\]\\(N\\) 是刚体数（含地面），\\(J\\) 是关节数，\\(f_j\\) 是每个关节的自由度。这里刚体是地面、两臂各两段、"手加箱子"这一整块，共 6 个；转动关节 6 个。拖箱子。',
        bodyS: '手一抓紧，两条手臂就像焊在同一块板上，板怎么动，关节就得怎么配合。',
        one: '闭链的自由度比关节数少。', next: '箱子的重量，两只手怎么分？',
        ex: { q: '平面四连杆（含地面 4 个刚体，4 个转动关节）。自由度？', s: ['\\(3(4-1-4)+4\\)'], a: '1' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'x', label: '箱子左右（m）', min: -.1, max: .1, step: .02, val: 0 }, { k: 'y', label: '箱子高度（m）', min: .35, max: .65, step: .05, val: .55 }],
        draw(g, s) { const c = [s.x, s.y]; drawArms(g, c); drawBox(g, c); if (!s.locked) g.text(0, .98, '6 个关节，自由度 3', { bold: 1, fs: 18 }); },
        info: s => s.locked ? '' : `左臂关节 ${vec(armQ(0, [s.x, s.y]).map(deg), 0)}°<br>右臂关节 ${vec(armQ(1, [s.x, s.y]).map(deg), 0)}°`
      },
      {
        sec: 'A 两只手', title: '两手怎么分担',
        why: ['重心常常不在正中。', '一只手臂超载，另一只闲着，不好。', '日常：抬桌子时重的那头更费劲｜工业现场：按两臂能力分配载荷'],
        q: '重力和惯性力怎样分给两只手？',
        body: '箱子的方程 \\(m\\mathbf a=\\mathbf f_1+\\mathbf f_2+m\\mathbf g\\)，力矩同理，写成第 8 章的 \\(\\mathbf w=\\mathbf G\\mathbf f\\)。两手间距 \\(w\\)、重心偏移 \\(d\\) 时，最小范数解的竖直分量：\\[f_{1y}=m(g+a_y)\\big(\\tfrac12-\\tfrac dw\\big),\\ \\ f_{2y}=m(g+a_y)\\big(\\tfrac12+\\tfrac dw\\big)\\]和第 8 章第 7 步同一套道理，现在手是两条手臂。拖重心和加速度。',
        bodyS: '离重心近的那只手扛得多。向上提得越猛，两只手都更费劲。',
        hard: '两手之外还可以按"各臂力矩上限"加权分配，那时解不再是最小范数解。',
        one: '近重心的手承担多。', next: '除了扛重量，两只手还能互相用力。',
        ex: { q: '\\(m=5\\) kg，\\(w=0.4\\) m，\\(d=0.04\\) m，静止。两手竖直力？', s: ['\\(mg=49.05\\) N', '\\(d/w=0.1\\)'], a: '左 19.62 N，右 29.43 N' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'd', label: '重心偏右（m）', min: -.2, max: .2, step: .05, val: .1 }, { k: 'a', label: '向上加速度（m/s²）', min: 0, max: 4, step: 1, val: 0 }],
        draw(g, s) {
          const c = [0, .55]; drawArms(g, c); drawBox(g, c); g.dot(c[0] + s.d, c[1], { r: 7, c: 'red', ring: 'white', w: 2 });
          const F = split(6, s.d, 0, s.a);
          F.forEach((f, i) => { const x = i ? W / 2 : -W / 2; g.arrow(x, .55, x, .55 + f[1] * .004, { c: i ? 'green' : 'blue', w: 5 }); g.text(x, .55 + f[1] * .004 + .05, n2(f[1], 1) + ' N', { bold: 1, fs: 15 }); });
          g.text(0, .98, '箱子 6 kg，红点是重心', { c: 'mut', fs: 14 });
        },
        info: s => { const F = split(6, s.d, 0, s.a); return `左 <b>${n2(F[0][1], 2)}</b> N，右 <b>${n2(F[1][1], 2)}</b> N，和 = ${n2(F[0][1] + F[1][1], 2)} N`; }
      },
      {
        sec: 'A 两只手', title: '两手对着使劲',
        g: { q: '两手端稳箱子后，再相向各多推 30 N。箱子和关节力矩会怎样？', o: ['箱子不动，两臂力矩没有变化', '箱子不动，两臂力矩明显变化', '箱子被推向力气较弱的一侧'], a: 1, why: '一对相向力合力和合力矩都是零，箱子不动。但每条手臂的关节仍然要出力矩去产生这份力，电机在发热。' },
        why: ['夹紧是端住的必要条件，但不是免费的。', '多使这份劲，代价在哪里？', '日常：双手合掌用力推｜工业现场：内力设多大'],
        q: '内力不让箱子动，为什么还要管它？',
        body: '第 8 章的内力对箱子没有任何效果。但第 3 章说过，手上的力要换成关节力矩 \\(\\boldsymbol\\tau_i=\\mathbf J_i^\\top\\mathbf f_i\\)。挤压另外要一份关节力矩，内力越大这份越大，超过电机上限或把物体压坏。它还要和扛重量的那份相加：两份正负相反时，总数会先变小、过零、再变大（默认姿势的第一个关节就是这样）。拖挤压力。这里不算手臂自重。',
        bodyS: '箱子纹丝不动，手臂却要多使一份劲。这份劲有时和扛箱子的劲顶掉一部分，总数反而变小，再使劲又涨回去。',
        one: '内力不动物体，但要花关节力矩。', next: '两只手各自"死守位置"会怎样？',
        ex: { q: '单个关节的力矩臂为 0.3 m，手上内力 40 N 垂直于力臂。力矩多大？', s: ['\\(\\tau=40\\times0.3\\)'], a: '12 N·m' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'q', label: '挤压力（N）', min: 0, max: 60, step: 10, val: 30 }],
        draw(g, s) {
          const c = [0, .55]; drawArms(g, c); drawBox(g, c); const F = split(6, 0, s.locked ? 0 : s.q);
          F.forEach((f, i) => { const x = i ? W / 2 : -W / 2; g.arrow(x, .55, x + f[0] * .004, .55 + f[1] * .004, { c: i ? 'green' : 'blue', w: 4 }); });
          if (!s.locked) { const tl = torques(0, c, F[0]); g.text(0, .98, `左臂力矩 ${vec(tl, 1)} N·m`, { bold: 1, fs: 17 }); }
        },
        info: s => { if (s.locked) return ''; const F = split(6, 0, s.q), F0 = split(6, 0, 0); return `左臂力矩 ${vec(torques(0, [0, .55], F[0]), 1)}<br>不挤压时 ${vec(torques(0, [0, .55], F0[0]), 1)}<br>挤压单独要 ${vec(torques(0, [0, .55], [s.q, 0]), 1)} N·m`; }
      },
      {
        sec: 'B 柔顺', title: '两只手各守各的',
        g: { q: '两臂各自像弹簧一样守住自己的目标位置，每只手刚度 2000 N/m。规划时两个目标的间距比箱子实际宽度少了 2 cm。箱子受到多大的挤压力？', o: ['约 10 N', '约 40 N', '约 20 N'], a: 2, why: '两个弹簧串在一起，等效刚度是 1000 N/m，乘 0.02 m 得 20 N。如果是硬位置控制，刚度大得多，这点误差就能压坏东西。' },
        why: ['位置总有误差，特别是两只手之间。', '两只手各管各的位置，差一点会怎样？', '日常：两个人抬东西各走各的｜工业现场：双臂协调控制'],
        q: '一点点定位误差会变成多大的力？',
        body: '每只手像弹簧 \\(K\\)。两手相对目标间距少 \\(\\delta\\)，两弹簧串联，\\[f=\\frac{K}{2}\\,\\delta\\]刚性位置控制相当于 \\(K\\) 极大。所以双臂常用第 5 章的阻抗控制，让 \\(K\\) 有限。拖刚度和误差。',
        bodyS: '两只手都不肯让，差一点点就互相顶出很大的劲。',
        one: '挤压力 = 等效刚度 × 间距误差。', next: '能不能一套控制管运动，另一套管挤压？',
        ex: { q: '\\(K=800\\) N/m，\\(\\delta=5\\) mm。挤压力？', s: ['\\(400\\times0.005\\)'], a: '2 N' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'k', label: '每只手刚度（N/m）', min: 500, max: 4000, step: 500, val: 2000 }, { k: 'dl', label: '间距少了（cm）', min: 0, max: 3, step: .5, val: 2 }],
        draw(g, s) {
          const c = [0, .55]; drawArms(g, c); drawBox(g, c);
          const e = s.dl / 100; [-1, 1].forEach(k => { const x = k * (W / 2 - e / 2); g.line(x, .38, x, .72, { c: 'mut', w: 2, dash: true }); });
          g.text(0, .28, '虚线：两手各自想去的地方', { c: 'mut', fs: 13 });
          if (!s.locked) g.text(0, .98, `挤压力 ${n2(s.k / 2 * e, 1)} N`, { bold: 1, fs: 20 });
        },
        info: s => s.locked ? '' : `\\(f=\\tfrac{K}{2}\\delta=${s.k / 2}\\times${n2(s.dl / 100, 3)}\\) = <b>${n2(s.k / 2 * s.dl / 100, 1)}</b> N`
      },
      {
        sec: 'B 柔顺', title: '给箱子装虚拟弹簧',
        why: ['控制的对象是箱子，不是某一只手。', '运动和挤压分开设定。', '日常：两人抬玻璃，说好"往那边移"，手劲另说｜工业现场：物体阻抗控制'],
        q: '怎样让箱子像挂在一个弹簧上？',
        body: '给箱子中心设一个虚拟弹簧阻尼（<b>物体阻抗</b>）：\\[m\\ddot x=K(x_d-x)-D\\dot x+F_{ext}\\]算出要加在箱子上的力，再按抓取矩阵分给两手，挤压力另外叠加。外力推箱子，箱子让开；挤压力不受影响。画面仿真：松手推箱子。拖推力和挤压力。',
        bodyS: '想象箱子用一根软弹簧连在目标点。你推它，它让一让；手指捏它的力气照旧。',
        hard: '稳态偏移 \\(F_{ext}/K\\)。阻尼取 \\(D=2\\sqrt{Km}\\)（临界阻尼）。',
        one: '运动归物体阻抗，夹紧归内力。', next: '手指夹东西，是同一套道理吗？',
        ex: { q: '\\(K=300\\) N/m，推力 12 N。稳态偏移？', s: ['\\(12/300\\)'], a: '4 cm' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'F', label: '向右推力（N）', min: -20, max: 20, step: 5, val: 15 }, { k: 'q', label: '挤压力（N）', min: 0, max: 40, step: 10, val: 20 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 === undefined || s.t0 === null) s.t0 = t;
          const x = boxAt(s.F, Math.max(0, (t - s.t0) % 4)), c = [x, .55];
          drawArms(g, c); drawBox(g, c, 0, ''); g.line(0, .25, 0, .82, { c: 'mut', w: 1.5, dash: true });
          g.arrow(x, .78, x + s.F * .01, .78, { c: 'red', w: 5 });
          g.text(0, .98, `偏移 ${n2(x * 100, 1)} cm，手上挤压 ${s.q} N`, { bold: 1, fs: 18 });
        },
        info: s => `稳态偏移 F/K = ${n2(s.F / K4 * 100, 1)} cm（K = ${K4} N/m，m = ${M4} kg）`
      },
      {
        sec: 'C 多指', title: '三根指头的内力',
        why: ['手指和手臂在数学上是一回事。', '指头越多，可调的内力越多。', '日常：三指捏瓶盖，劲可以分配得很灵活｜工业现场：三指夹爪'],
        q: '三根手指抓住圆盘，有几种内力？',
        body: '平面里每个带摩擦接触 2 个分量，3 指 6 个数。物体受力是 3 维。抓取矩阵 \\(\\mathbf G\\) 是 \\(3\\times6\\)，满秩时零空间维数 \\(6-3=3\\)：三个独立的内力模式，例如两两之间对捏。切换看这三个模式。',
        bodyS: '两根指头只有一种"对捏"，三根指头有三对可以互相捏。',
        hard: '空间里 3 个带摩擦接触有 9 个分量，内力 3 维；灵巧手 4 指则是 6 维。',
        one: '内力维数 = 接触力分量数 − G 的秩（满秩时等于物体自由度）。', next: '手指关节太多，每个都单独控制吗？',
        ex: { q: '平面 4 指带摩擦接触。内力维数？', s: ['\\(4\\times2-3\\)'], a: '5' },
        scene: '2d', view: { x: [-2, 2], y: [-1.5, 1.8] },
        knobs: [{ type: 'chips', k: 'm', label: '内力模式', opts: [['01', '第 1、2 指'], ['12', '第 2、3 指'], ['20', '第 3、1 指']], val: '01' }],
        draw(g, s) {
          g.circle(0, 0, 1, { fill: 'blue', fa: .18, c: 'blue', w: 3 });
          const P = [90, 210, 330].map(a => [Math.cos(rad(a)), Math.sin(rad(a))]), i = +s.m[0], j = +s.m[1];
          P.forEach((p, k) => { g.dot(...p, { r: 9, c: 'red', ring: 'white', w: 2 }); g.text(p[0] * 1.35, p[1] * 1.35, `指 ${k + 1}`, { c: 'mut', fs: 14 }); });
          const u = LA.unit([P[j][0] - P[i][0], P[j][1] - P[i][1]]);
          g.line(...P[i], ...P[j], { c: 'mut', w: 1.5, dash: true });
          g.arrow(...P[i], P[i][0] + u[0] * .55, P[i][1] + u[1] * .55, { c: 'gold', w: 5 }); g.arrow(...P[j], P[j][0] - u[0] * .55, P[j][1] - u[1] * .55, { c: 'gold', w: 5 });
          g.text(0, 1.65, '一对相向力，合力和力矩都为零', { bold: 1, fs: 16 });
        },
        info: s => { const P = [90, 210, 330].map(a => [Math.cos(rad(a)), Math.sin(rad(a))]), i = +s.m[0], j = +s.m[1], u = LA.unit([P[j][0] - P[i][0], P[j][1] - P[i][1]]); const tau = (P[i][0] * u[1] - P[i][1] * u[0]) - (P[j][0] * u[1] - P[j][1] * u[0]); return `合力 (0, 0)，合力矩 <b>${n2(tau, 3)}</b>`; }
      },
      {
        sec: 'C 多指', title: '几个量带动整只手',
        why: ['人手有二十多个自由度，大脑不逐个指挥。', '让关节按固定的组合一起动。', '日常：握拳时五指一起弯｜工业现场：少电机的灵巧手'],
        q: '能不能用两个数控制六个关节？',
        body: '取几个固定的组合方式 \\(\\mathbf S\\)：\\[\\mathbf q=\\mathbf q_0+\\mathbf S\\,\\mathbf z\\]\\(\\mathbf z\\) 只有几个数，这叫<b>协同</b>（synergy）。画面里三指手 6 个关节只用 2 个量：一个管握拢，一个管扭转手指。拖两个量。这里的 \\(\\mathbf S\\) 是为演示编的，真实研究从人手动作数据里提取。',
        bodyS: '像提线木偶：拉一根线，好几个关节一起动。',
        one: '协同：用少数坐标描述多关节手。', next: '手臂一开一合是闭链，另一种闭链机构：并联机器人。',
        ex: { q: '20 个关节的手用 3 个协同量控制，\\(\\mathbf S\\) 是几行几列？', s: ['\\(\\mathbf q\\) 有 20 个，\\(\\mathbf z\\) 有 3 个'], a: '20 行 3 列' },
        scene: '2d', view: { x: [-1.4, 1.4], y: [-.2, 1.3] },
        knobs: [{ k: 'z1', label: '握拢量', min: -.5, max: 1, step: .25, val: 0 }, { k: 'z2', label: '扭转量', min: -1, max: 1, step: .25, val: 0 }],
        draw(g, s) {
          const q = handQ(s.z1, s.z2);
          g.rect(-.65, -.14, 1.3, .14, { fill: 'gray', fa: .5, c: 'gray' });
          FB.forEach((b, i) => { const P = L.pts(FL, [q[2 * i], q[2 * i + 1]], b); L.chain(g, P, { w: 9 }); g.dot(...P[2], { r: 7, c: 'red', ring: 'white', w: 2 }); });
        },
        info: s => `6 个关节角（°）：${vec(handQ(s.z1, s.z2).map(deg), 0)}`
      },
      {
        sec: 'D 并联机构', title: '两条腿撑一个点',
        why: ['并联机构把电机放在底座，动起来轻快。', '末端由几条链一起支撑，刚性高。', '日常：折叠台灯的平行四边形支架｜工业现场：高速分拣机器人'],
        q: '电机都装在底座的机构怎么算？',
        body: '平面五连杆：底座两个电机，两条上臂接两条下臂，在末端相交。计数：刚体 5 个，转动关节 5 个，\\(F=3(5-1-5)+5=2\\)。只有两个电机主动，另三个关节随动。正解是两个圆的交点（半径都是下臂长），取上方那个解。拖两个电机角。',
        bodyS: '两条腿从底座伸出来，在顶上拉住同一个点。电机只管两个腿根。',
        hard: '并联机构逆解（给末端位置求电机角）反而简单：每条链单独解。和串联臂正好相反。',
        one: '五连杆 2 自由度，电机全在底座。', next: '并联机构有什么奇怪的姿势？',
        ex: { q: '一个平面机构 8 个刚体（含地面）、10 个转动关节。自由度？', s: ['\\(3(8-1-10)+10\\)'], a: '1' },
        scene: '2d', view: { x: [-.55, .55], y: [-.12, .65] },
        knobs: [{ k: 't1', label: '左电机角（°）', min: 90, max: 170, step: 5, val: 120 }, { k: 't2', label: '右电机角（°）', min: 10, max: 90, step: 5, val: 60 }],
        draw(g, s) { const r = draw5(g, rad(s.t1), rad(s.t2)); if (r) g.text(0, .6, `末端 ${vec(r.x, 3)} m`, { bold: 1, fs: 18 }); },
        info: s => { const r = five(rad(s.t1), rad(s.t2)); return r ? `下臂长度核对：${n2(Math.hypot(r.x[0] - r.E1[0], r.x[1] - r.E1[1]), 3)} 和 ${n2(Math.hypot(r.x[0] - r.E2[0], r.x[1] - r.E2[1]), 3)} m` : '这两个电机角下机构装不上'; }
      },
      {
        sec: 'D 并联机构', title: '两根下臂拉成直线',
        g: { q: '五连杆的两根下臂拉得接近一条直线，两个电机锁住（电机像扭簧，有一点弹性）。在末端向垂直于下臂的方向按一下，会怎样？', o: ['完全锁死，像焊住了一样', '能按动不少，这个方向发软', '只能顺着下臂方向滑动'], a: 1, why: '两根下臂都只能沿自己的方向顶。拉成直线后，垂直方向没有任何一根能顶住，电机锁住也没用。' },
        why: ['并联机构在某些姿势下表现很特别。', '设计时要知道特别在哪里。', '日常：折叠桌腿撑到头｜工业现场：检查并联机构的工作区'],
        q: '并联机构的奇异和串联臂有什么不同？',
        body: '两个圆的约束对时间求导得 \\(\\mathbf A\\dot{\\mathbf x}=\\mathbf B\\dot{\\boldsymbol\\theta}\\)，\\(\\mathbf A\\) 的两行是两根下臂的方向。两臂共线时 \\(\\det\\mathbf A=0\\)：电机锁住（\\(\\dot{\\boldsymbol\\theta}=\\mathbf 0\\)）时末端仍能有速度。画面把电机当扭簧（50 N·m/rad），往下按 1 N（约一个鸡蛋重的两倍），算出平衡时末端下沉多少。张开角 α 是每根上臂和底座向外水平线的夹角，α 越小两根下臂越平。拖它靠近奇异。',
        bodyS: '两根下臂越接近拉平，往下一按就陷得越深。',
        hard: '沿下臂方向反而非常硬。奇异角满足 \\(0.3+0.5\\cos\\alpha=0.6\\)，约 \\(53.1^\\circ\\)。',
        one: '并联奇异：某个方向电机顶不住。', next: '闭链里的速度怎么分给各关节？',
        ex: { q: '两根下臂方向单位向量 \\((0.6,0.8)\\) 和 \\((-0.6,0.8)\\)。\\(\\det\\)？', s: ['\\(0.6\\times0.8-0.8\\times(-0.6)\\)'], a: '0.96，远离奇异' },
        scene: '2d', view: { x: [-.55, .55], y: [-.12, .65] },
        knobs: [{ k: 'al', label: '张开角 α（°）', min: 55, max: 90, step: 1, val: 56 }],
        draw(g, s) {
          const al = s.locked ? 56 : s.al, t1 = rad(180 - al), t2 = rad(al), r = draw5(g, t1, t2); if (!r) return;
          g.line(P5.b, 0, P5.b + .16, 0, { c: 'mut', w: 1.5, dash: true }); g.path(range(13, i => al * i / 12).map(a => [P5.b + .09 * Math.cos(rad(a)), .09 * Math.sin(rad(a))]), { c: 'gold', w: 2 }); g.text(P5.b + .14, .06, 'α', { c: 'gold', fs: 16 });
          if (s.locked) return;
          const d = sink(s.al, 1); g.arrow(r.x[0], r.x[1] + .12, r.x[0], r.x[1] + .02, { c: 'gold', w: 5 }); g.text(r.x[0] + .12, r.x[1] + .09, '1 N', { c: 'gold', fs: 14 });
          g.text(0, .6, `往下按 1 N：下沉 ${n2(d * 100, 2)} cm`, { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : `下沉量 <b>${n2(sink(s.al, 1) * 100, 2)}</b> cm；α = 90° 时只有 ${n2(sink(90, 1) * 100, 2)} cm`
      },
      {
        sec: 'D 并联机构', title: '一个动，全跟着动',
        why: ['闭链里关节速度不能随便给。', '从物体运动反推各关节。', '日常：两人抬东西转弯，一个人的步子决定另一个｜工业现场：双臂同步'],
        q: '想让箱子这样动，两条手臂各关节该怎么转？',
        body: '每只手抓点的速度 \\(\\mathbf v_i=\\mathbf v+\\boldsymbol\\omega\\times\\mathbf r_i\\)，手掌角速度就是箱子角速度。每臂 3 个关节，雅可比 \\(3\\times3\\) 可逆时：\\[\\dot{\\mathbf q}_i=\\mathbf J_i^{-1}(\\mathbf v_i,\\ \\omega)\\]也就是约束 \\(\\mathbf A(\\mathbf q)\\dot{\\mathbf q}=\\mathbf 0\\) 的另一种写法。拖箱子的运动。',
        bodyS: '先定箱子怎么走，再让每条胳膊各自配合。',
        hard: '某臂雅可比奇异时，这个方向的运动就做不出来。',
        one: '闭链控制：物体运动决定全部关节速度。', next: '下一章：机器人站起来，用腿走路。',
        ex: { q: '箱子纯转动 \\(\\omega=1\\) rad/s，抓点在中心右侧 0.25 m。抓点速度？', s: ['\\(\\boldsymbol\\omega\\times\\mathbf r=(0,\\ 1\\times0.25)\\)'], a: '\\((0,\\ 0.25)\\) m/s' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'vx', label: '箱子左右速度（m/s）', min: -.2, max: .2, step: .05, val: .1 }, { k: 'vy', label: '箱子上下速度（m/s）', min: -.2, max: .2, step: .05, val: 0 }, { k: 'w', label: '箱子转速（rad/s）', min: -1, max: 1, step: .25, val: 0 }],
        draw(g, s) {
          const c = [0, .55]; drawArms(g, c); drawBox(g, c);
          g.arrow(c[0], c[1], c[0] + s.vx * 1.5, c[1] + s.vy * 1.5, { c: 'red', w: 4 });
          [-1, 1].forEach(k => { const x = k * W / 2, v = [s.vx, s.vy + s.w * x]; g.arrow(x, c[1], x + v[0] * 1.5, c[1] + v[1] * 1.5, { c: k > 0 ? 'green' : 'blue', w: 3 }); });
          g.text(0, .98, '红：箱子中心速度　蓝绿：抓点速度', { c: 'mut', fs: 14 });
        },
        info: s => [0, 1].map(i => { const q = armQ(i, [0, .55]), x = (i ? 1 : -1) * W / 2, qd = mul(inv(jac3(q)), [s.vx, s.vy + s.w * x, s.w]); return `${i ? '右' : '左'}臂关节速度 ${vec(qd)} rad/s`; }).join('<br>')
      }
    ],
    quiz: [
      { q: '平面里两条 3 关节手臂牢牢抱住同一个箱子，自由度是多少？', o: ['6', '0', '3', '1'], a: 2, e: '闭链约束掉 3 个，和箱子的平面运动一样。' },
      { q: '箱子重心偏向右手时，竖直力怎么分？', o: ['右手承担更多', '两手一样多', '左手承担更多', '只看力气大小'], a: 0, e: '离重心近的手承担多。' },
      { q: '两手各自用刚度很大的位置控制抱同一物体，风险是什么？', o: ['物体自由滑走', '关节不能转动', '两臂变成一条臂', '小误差产生大内力'], a: 3, e: '挤压力等于等效刚度乘误差。' },
      { q: '协同（synergy）的做法是什么？', o: ['每个关节单独规划', '用少数量组合出关节角', '让电机只管手指尖', '锁住多余的关节'], a: 1, e: 'q = q0 + S z。' },
      { q: '并联机构发生奇异时典型现象是什么？', o: ['末端完全动不了', '某方向电机顶不住', '电机角度读数跳变', '自由度数永久减少'], a: 1, e: '锁住电机末端仍能有速度。' },
      { q: '平面 3 指带摩擦抓取，内力有几维？', o: ['3', '2', '6', '0'], a: 0, e: '6 个接触力分量减去 G 的秩 3（满秩，等于物体自由度）。' }
    ],
    drills: [
      { q: '8 kg 箱子，两手间距 0.5 m，重心右偏 0.1 m，向上加速度 1 m/s²，相向挤压 15 N。写出两手对箱子的力。', en: 'A box of 8 kg is held by two hands 0.5 m apart, centre of mass 0.1 m to the right. It accelerates upwards at 1 m/s² while the hands squeeze with 15 N. Give the two hand forces on the box.', s: ['总竖直力 \\(8\\times10.81=86.48\\) N', '右手份额 \\(\\tfrac12+\\tfrac{0.1}{0.5}=0.7\\)', '水平分量相向 \\(\\pm15\\) N'], a: '左 \\((15,\\ 25.94)\\) N，右 \\((-15,\\ 60.54)\\) N' },
      { q: '左右抓点水平相对，左手力 \\((12,20)\\) N，右手力 \\((-8,30)\\) N。分出合外力水平分量和内部挤压力。', en: 'Two grasp points face each other horizontally. The left hand applies (12, 20) N and the right hand (−8, 30) N. Split the horizontal forces into a net force and an internal squeeze.', s: ['水平合力 \\(12+(-8)=4\\) N', '挤压部分取两者一半的差 \\((12-(-8))/2\\)'], a: '合力 4 N（向右），内力 10 N' },
      { q: '两条 7 关节机械臂在空间中刚性抱住同一个箱子。整体剩几个自由度？一般情况下估算。', en: 'Two 7-joint arms rigidly hold the same box in space. How many degrees of freedom does the closed chain have (generic case)?', s: ['两臂关节合计 14', '两只手与同一刚体固连，约束 6 个'], a: '\\(14-6=8\\)' }
    ],
    summary: [
      { t: '闭链自由度', d: '少于关节总数', f: 'F=3(N-1-J)+\\textstyle\\sum f_j' },
      { t: '载荷分担', d: '近重心者重', f: 'f_{2y}=m(g+a_y)(\\tfrac12+\\tfrac dw)' },
      { t: '挤压力', d: '刚度乘间距误差', f: 'f=\\tfrac K2\\delta' },
      { t: '协同', d: '少量坐标驱动多关节', f: '\\mathbf q=\\mathbf q_0+\\mathbf S\\mathbf z' },
      { t: '并联奇异', d: '下臂方向矩阵掉秩', f: '\\det\\mathbf A=0' }
    ],
    read: [
      { b: 'mls', s: '第 5、6 章', t: '多指手与协调操作' },
      { b: 'spong', s: '按索引查 parallel / closed chain', t: '闭链与并联机构' }
    ]
  });
})();
