/* IN2068 第 4 章：手上的动力学（任务坐标里的机器人方程） */
(function () {
  const { fmt, clamp, seg, ease, rad, range, mul, T, inv, add, sub, scale } = LA, L = LIB_in2068, G = L.G, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const Q = (a, b) => [rad(a), rad(b)];
  const mat = M => `[${n2(M[0][0])}, ${n2(M[0][1])}; ${n2(M[1][0])}, ${n2(M[1][1])}]`;
  /* 手速 v 对应的关节速度和动能 */
  const kin = (q, v) => { const qd = mul(inv(L.J2(q)), v); return { qd, E: .5 * dot(qd, mul(L.M2(q), qd)) }; };
  /* 2×2 对称矩阵的特征值（小到大）和单位特征向量 */
  const eig2 = A => { const a = A[0][0], b = A[0][1], d = A[1][1], m = (a + d) / 2, r = Math.hypot((a - d) / 2, b), l1 = m - r, l2 = m + r; const v = Math.abs(b) < 1e-9 ? (a <= d ? [1, 0] : [0, 1]) : LA.unit([b, l1 - a]); return { l: [l1, l2], v: [v, [-v[1], v[0]]] }; };
  /* 动能 E 相同的全部手速：椭圆 */
  const ell = (Lam, E) => { const e = eig2(Lam); return range(73, i => { const a = i * PI / 36, r1 = Math.sqrt(2 * E / e.l[0]) * Math.cos(a), r2 = Math.sqrt(2 * E / e.l[1]) * Math.sin(a); return [r1 * e.v[0][0] + r2 * e.v[1][0], r1 * e.v[0][1] + r2 * e.v[1][1]]; }); };

  /* 自由下落仿真：关节坐标和手坐标两套各积一遍 */
  const simJoint = (tEnd, dt) => {
    let x = [rad(0), rad(90), 0, 0]; const out = [x];
    for (let i = 0; i < Math.round(tEnd / dt); i++) { x = LA.rk4(z => { const q = [z[0], z[1]], d = [z[2], z[3]], a = LA.solve(L.M2(q), LA.scale(add(L.V2(q, d), L.G2(q)), -1)); return [d[0], d[1], a[0], a[1]]; }, x, dt); out.push(x); }
    return out;
  };
  /* 手上的方程：状态 = 手的位置和速度；关节角由逆运动学得到 */
  const ik = (p, up) => { const [x, y] = p, c2 = clamp((x * x + y * y - .5) / .5, -1, 1), q2 = (up ? 1 : -1) * Math.acos(c2); return [Math.atan2(y, x) - Math.atan2(.5 * Math.sin(q2), .5 + .5 * Math.cos(q2)), q2]; };
  const simTask = (tEnd, dt) => {
    let x = [...L.tip(Q(0, 90)), 0, 0]; const out = [x];
    for (let i = 0; i < Math.round(tEnd / dt); i++) {
      x = LA.rk4(z => { const q = ik([z[0], z[1]], true), J = L.J2(q), qd = mul(inv(J), [z[2], z[3]]), tk = L.task(q, qd), a = LA.solve(tk.Lam, scale(add(tk.mu, tk.p), -1)); return [z[2], z[3], a[0], a[1]]; }, x, dt); out.push(x);
    }
    return out;
  };
  const TEND = .4, DT = 1 / 600, SJ = simJoint(TEND, DT), ST = simTask(TEND, DT);

  const arrowSc = (g, from, v, k, o) => g.arrow(from[0], from[1], from[0] + v[0] * k, from[1] + v[1] * k, o);
  const armView = { x: [-.9, 1.5], y: [-.9, 1.1] };
  const base = g => { g.rect(-.09, -.14, .18, .14, { fill: 'gray', fa: .6, c: 'gray', r: 3 }); };

  RCI.chapter(4, {
    title: '手上的动力学', en: 'Task-Space Dynamics',
    intro: {
      need: '第 3 章的换坐标规则（惯量两头换、力按余向量换），雅可比 \\(\\dot{\\mathbf x}=\\mathbf J\\dot{\\mathbf q}\\)，关节方程 \\(\\mathbf M\\ddot{\\mathbf q}+\\mathbf V+\\mathbf G=\\boldsymbol\\tau\\)（IN2067 第 9–10 章讲过）。',
      goals: ['由雅可比把关节惯量换成手上的惯量 Λ', '求手上惯量椭圆的长短轴', '说清奇异附近 Λ 为什么变得很大', '算出手上的速度项和重力项', '写出手上的运动方程并核对']
    },
    steps: [
      {
        sec: 'A 手的视角', title: '往右动和往上动',
        g: { q: '两连杆手臂停在直角姿势。让手以 1 m/s 朝右动，或者以 1 m/s 朝上动，整条手臂的动能一样吗？', o: ['一样，手速大小相同', '一样，手臂质量没变', '不一样，朝上的要大不少'], a: 2, why: '朝右时只有手端的 1 kg 要跟上，动能 0.5 J；朝上时肘部质量也被带着走，动能 1.5 J，是 3 倍。' },
        why: ['机器人端杯子时，手上感觉到多"重"决定控制力。', '后面的控制律要的就是手上的惯量。', '日常：推一辆车之前先掂量它有多沉｜工业现场：给机械臂定加速度上限'],
        q: '手以同样速度朝不同方向动，整条手臂的动能相同吗？',
        body: '手臂两杆各 0.5 m，肘部有 2 kg、手端有 1 kg 质量。给定手速 \\(\\dot{\\mathbf x}\\)，关节速度 \\(\\dot{\\mathbf q}=\\mathbf J^{-1}\\dot{\\mathbf x}\\)，动能 \\(E=\\tfrac12\\dot{\\mathbf q}^\\top\\mathbf M\\dot{\\mathbf q}\\)。画面现算。拖方向。',
        bodyS: '挥一个两头带重物的木棍，往不同方向挥，手上的"沉"感不一样。动能就是这种沉感的账。',
        one: '手速一样，动能随方向变。', next: '能不能不经过关节，直接用手速写动能？',
        ex: { q: '直角姿势 \\(\\mathbf q=(0^\\circ,90^\\circ)\\)，手以 1 m/s 朝上，关节速度是多少？', s: ['\\(\\mathbf J=\\begin{bmatrix}-0.5&-0.5\\\\0.5&0\\end{bmatrix}\\)', '解 \\(\\mathbf J\\dot{\\mathbf q}=(0,1)\\)'], a: '\\(\\dot{\\mathbf q}=(2,-2)\\) rad/s' },
        scene: '2d', view: armView,
        knobs: [{ k: 'ang', label: '手速方向（°）', min: 0, max: 180, step: 5, val: 0 }],
        draw(g, s) {
          const q = Q(0, 90), v = [Math.cos(rad(s.ang)), Math.sin(rad(s.ang))], r = kin(q, v); base(g);
          const tip = L.arm2(g, q); arrowSc(g, tip, v, .45, { c: 'blue', w: 4 });
          g.text(tip[0] + v[0] * .6, tip[1] + v[1] * .6, '手速 1 m/s', { c: 'blue', fs: 13, bold: 1 });
          g.text(.9, -.45, s.locked ? '动能 = ？' : `动能 ${n2(r.E)} J`, { bold: 1, fs: 22, c: 'gold' });
        },
        info: s => { if (s.locked) return ''; const r = kin(Q(0, 90), [Math.cos(rad(s.ang)), Math.sin(rad(s.ang))]); return `关节速度 ${vec(r.qd)} rad/s，动能 <b>${n2(r.E)}</b> J`; }
      },
      {
        sec: 'A 手的视角', title: '手上的惯量矩阵',
        why: ['控制器直接在手的坐标里写方程更顺手。', '这就是第 3 章惯量换坐标规则的第一次大用。', '日常：把"每个关节多沉"翻译成"手上多沉"｜工业现场：力控时估计碰撞时传给人的动量'],
        q: '怎样用手速直接写出动能？',
        body: '\\(\\dot{\\mathbf q}=\\mathbf J^{-1}\\dot{\\mathbf x}\\) 代入动能得 \\(E=\\tfrac12\\dot{\\mathbf x}^\\top\\boldsymbol\\Lambda\\,\\dot{\\mathbf x}\\)，其中 \\[\\boldsymbol\\Lambda=\\mathbf J^{-\\top}\\mathbf M\\,\\mathbf J^{-1}\\]这就是第 3 章的 \\(\\mathbf M\'=\\mathbf A^{-\\top}\\mathbf M\\mathbf A^{-1}\\)（这里 \\(\\mathbf A=\\mathbf J\\)）。\\(\\boldsymbol\\Lambda\\) 叫<b>手上惯量</b>（task-space inertia），写成 \\(\\boldsymbol\\Lambda=(\\mathbf J\\mathbf M^{-1}\\mathbf J^\\top)^{-1}\\) 也一样。拖肘角看矩阵。',
        bodyS: '关节是"部门账本"，手是"总账"。同一笔钱换个记法：把雅可比当汇率表，惯量两头都换一次。',
        hard: '\\((\\mathbf J\\mathbf M^{-1}\\mathbf J^\\top)^{-1}=\\mathbf J^{-\\top}\\mathbf M\\mathbf J^{-1}\\)，当 \\(\\mathbf J\\) 可逆时两式相同。冗余时 \\(\\mathbf J\\) 不是方阵，只有第一种写法能用（第 6 章）。',
        one: 'Λ = J⁻ᵀ M J⁻¹ 就是惯量换到手上。', next: '这个矩阵的"各方向不同"长什么样？',
        ex: { q: '直角姿势 \\(\\mathbf M=\\begin{bmatrix}1&0.25\\\\0.25&0.25\\end{bmatrix}\\)，\\(\\mathbf J^{-1}=\\begin{bmatrix}0&2\\\\-2&-2\\end{bmatrix}\\)。求 \\(\\boldsymbol\\Lambda\\)。', s: ['\\(\\mathbf M\\mathbf J^{-1}=\\begin{bmatrix}-0.5&1.5\\\\-0.5&0\\end{bmatrix}\\)', '再左乘 \\(\\mathbf J^{-\\top}=\\begin{bmatrix}0&-2\\\\2&-2\\end{bmatrix}\\)'], a: '\\(\\boldsymbol\\Lambda=\\mathrm{diag}(1,3)\\) kg' },
        scene: '2d', view: armView,
        knobs: [{ k: 'q1', label: '肩角（°）', min: -30, max: 90, step: 5, val: 0 }, { k: 'q2', label: '肘角（°）', min: 20, max: 150, step: 5, val: 90 }],
        draw(g, s) {
          const q = Q(s.q1, s.q2), tk = L.task(q); base(g); L.arm2(g, q);
          g.text(.3, .98, `Λ = ${mat(tk.Lam)}  (kg)`, { bold: 1, fs: 17 });
          g.text(.9, -.45, `分号分行`, { c: 'mut', fs: 13 });
        },
        info: s => { const q = Q(s.q1, s.q2), v = [1, 0], tk = L.task(q); return `朝右 1 m/s：手上算动能 <b>${n2(.5 * tk.Lam[0][0])}</b> J，关节算 ${n2(kin(q, v).E)} J`; }
      },
      {
        sec: 'A 手的视角', title: '惯量椭圆',
        why: ['矩阵数字不直观，画出来一眼看懂。', '考试常问椭圆长短轴。', '日常：椭圆形跑道，哪边长哪边短一目了然｜工业现场：加速能力最弱方向要预留余量'],
        q: '手上惯量各方向多大，怎样画出来？',
        body: '取动能同为 0.5 J 的全部手速，它们组成椭圆 \\(\\dot{\\mathbf x}^\\top\\boldsymbol\\Lambda\\dot{\\mathbf x}=1\\)。矩阵乘上去只伸缩、不转向的方向叫特征向量，伸缩的倍数叫特征值。椭圆的轴沿 \\(\\boldsymbol\\Lambda\\) 的特征向量，半轴长 \\(1/\\sqrt{\\lambda}\\)（\\(\\lambda\\) 是特征值，单位 kg）。长轴方向"轻"，短轴方向"重"。画面手臂的长轴总垂直于小臂，特征值恒为 1 kg。拖肘角。',
        bodyS: '椭圆就像"同样力气能跑多远"的地图：扁长方向跑得快，说明那边轻；扁短方向跑得慢，说明那边沉。',
        one: '半轴长 = 1/√特征值：长轴处最轻。', next: '用同样的力去推手，它会朝哪边动？',
        ex: { q: '\\(\\boldsymbol\\Lambda=\\mathrm{diag}(1,3)\\) kg。动能 0.5 J 的椭圆半轴？', s: ['半轴 \\(1/\\sqrt1\\) 和 \\(1/\\sqrt3\\)'], a: '1 m/s 和 0.577 m/s' },
        scene: '2d', view: armView,
        knobs: [{ k: 'q2', label: '肘角（°）', min: 20, max: 150, step: 5, val: 90 }],
        draw(g, s) {
          const q = Q(0, s.q2), tk = L.task(q), e = eig2(tk.Lam); base(g); const tip = L.arm2(g, q);
          const P = ell(tk.Lam, .5).map(p => add(tip, scale(p, .45))); g.path(P, { c: 'purple', w: 3 });
          e.l.forEach((l, i) => { const a = scale(e.v[i], .45 / Math.sqrt(l)); g.line(tip[0] - a[0], tip[1] - a[1], tip[0] + a[0], tip[1] + a[1], { c: i ? 'red' : 'green', w: 2 }); });
          g.text(.35, .98, `特征值 ${n2(e.l[0])} kg 和 ${n2(e.l[1])} kg`, { bold: 1, fs: 16 });
          g.text(.9, -.55, '紫：动能 0.5 J 的手速\n绿轻，红重', { c: 'mut', fs: 13 });
        },
        info: s => { const e = eig2(L.task(Q(0, s.q2)).Lam); return `半轴（手速）：${n2(1 / Math.sqrt(e.l[0]))} 和 ${n2(1 / Math.sqrt(e.l[1]))} m/s`; }
      },
      {
        sec: 'A 手的视角', title: '用同样的力推手',
        why: ['控制器给出手上的力，要知道手会怎么动。', '惯量的逆矩阵回答这个问题，第 5 章天天用。', '日常：推购物车，装得满的一侧转得慢｜工业现场：估计碰到人时手的加速'],
        q: '静止、不计重力时，手上施力 F 会得到什么加速度？',
        body: '静止且无重力时 \\(\\boldsymbol\\Lambda\\ddot{\\mathbf x}=\\mathbf F\\)，于是 \\[\\ddot{\\mathbf x}=\\boldsymbol\\Lambda^{-1}\\mathbf F,\\qquad\\boldsymbol\\Lambda^{-1}=\\mathbf J\\mathbf M^{-1}\\mathbf J^\\top\\]直角姿势 \\(\\boldsymbol\\Lambda=\\mathrm{diag}(1,3)\\) kg：朝右推，当作 1 kg；朝上推，当作 3 kg。斜着推时两个方向各按各的质量加速，所以加速度方向和力的方向一般不同。拖力的方向。',
        bodyS: '同一把力气推，往轻的方向窜得快，往重的方向挪得慢。斜着推，人往往被带向轻的那边。',
        one: '加速度 = Λ⁻¹F，偏向轻的方向。', next: '手臂快伸直时，这张"轻重图"会变成什么样？',
        ex: { q: '直角姿势，\\(\\mathbf F=(3,3)\\) N，静止、无重力。加速度？', s: ['\\(\\ddot x=3/1,\\ \\ddot y=3/3\\)'], a: '\\((3,1)\\) m/s²' },
        scene: '2d', view: armView,
        knobs: [{ k: 'ang', label: '力的方向（°）', min: 0, max: 90, step: 5, val: 45 }],
        draw(g, s) {
          const q = Q(0, 90), F = [6 * Math.cos(rad(s.ang)), 6 * Math.sin(rad(s.ang))], a = LA.solve(L.task(q).Lam, F); base(g);
          const tip = L.arm2(g, q); arrowSc(g, tip, F, .09, { c: 'gold', w: 4 }); arrowSc(g, tip, a, .09, { c: 'green', w: 6 });
          g.text(.35, .98, `力 ${vec(F, 1)} N　加速度 ${vec(a)} m/s²`, { bold: 1, fs: 15 }); g.text(.95, -.55, '金：力（6 N）\n绿：加速度', { c: 'mut', fs: 13 });
        },
        info: s => { const F = [6 * Math.cos(rad(s.ang)), 6 * Math.sin(rad(s.ang))], a = LA.solve(L.task(Q(0, 90)).Lam, F); return `力方向 ${s.ang}°，加速度方向 <b>${n2(LA.deg(Math.atan2(a[1], a[0])), 1)}°</b>`; }
      },
      {
        sec: 'A 手的视角', title: '快伸直的手臂',
        why: ['手臂靠近伸直时，某些方向的要求变得离谱。', '控制器要在这附近限速。', '日常：胳膊完全伸直后，向前顶很费劲但几乎动不了｜工业现场：路径规划避开接近伸直的区域'],
        q: '肘角靠近 0° 时，手上惯量会怎样？',
        body: '这条手臂的两个特征值是 1 kg 和 \\(1+2/\\sin^2q_2\\) kg。肘角 \\(q_2\\to0\\) 时，后一个趋于无穷大：沿小臂方向要动手，得让关节疯狂地转。\\(\\mathbf J\\) 不可逆的姿势叫<b>奇异</b>。拖肘角看右边的曲线。',
        bodyS: '手臂快伸直时，想让手沿着手臂方向移动一点点，肘得大幅摆动。"手上有多重"在这个方向变得极大。',
        hard: '\\(\\det\\mathbf J=l_1l_2\\sin q_2\\)，\\(\\boldsymbol\\Lambda=\\mathbf J^{-\\top}\\mathbf M\\mathbf J^{-1}\\) 含 \\(1/\\det^2\\)，故 \\(\\lambda_{\\max}\\propto1/\\sin^2q_2\\)。',
        one: '奇异附近有个方向变得极"重"。', next: '手在运动时，除了惯量还有别的力吗？',
        ex: { q: '\\(q_2=30^\\circ\\) 时的两个特征值？', s: ['\\(1\\) 和 \\(1+2/\\sin^2 30^\\circ=1+2/0.25\\)'], a: '1 kg 和 9 kg' },
        scene: '2d', view: { x: [-10, 190], y: [-3, 45], free: true },
        knobs: [{ k: 'q2', label: '肘角（°）', min: 9, max: 170, step: 1, val: 30 }],
        draw(g, s) {
          g.axes({ xl: '肘角（°）', yl: 'λ (kg)', xt: [45, 90, 135, 180], yt: [10, 20, 30, 40], at: [0, 0] });
          const f = a => 1 + 2 / Math.sin(rad(a)) ** 2;
          g.clip(() => { g.plot(f, 3, 177, { c: 'red', w: 3 }); g.plot(() => 1, 3, 177, { c: 'green', w: 3 }); });
          g.dot(s.q2, Math.min(f(s.q2), 45), { r: 8, c: 'red', ring: 'white', w: 2 });
          g.dot(s.q2, 1, { r: 6, c: 'green' }); g.text(150, 4.5, '另一个恒为 1', { c: 'green', fs: 13 });
          g.text(100, 41, `重的特征值 ${n2(f(s.q2), 1)} kg`, { bold: 1, fs: 17 });
        },
        info: s => `肘角 ${s.q2}°：两个特征值 1 和 <b>${n2(1 + 2 / Math.sin(rad(s.q2)) ** 2, 1)}</b> kg`
      },
      {
        sec: 'B 动起来', title: '两个关节匀速转',
        g: { q: '两个关节都匀速转（关节加速度为零）。手的加速度是零吗？', o: ['是零，关节都没在加速', '不是零，手走的是弯路', '只有肩转时才不是零'], a: 1, why: '关节匀速时手的轨迹是弯的，方向一直在变，方向变就有加速度，这部分记作 \\(\\dot{\\mathbf J}\\dot{\\mathbf q}\\)。' },
        why: ['这一步看力矩方程里“速度项”从哪来。', '高速运动时控制器要不要管它，得先算清。', '日常：挥动胳膊时手走的路线｜工业现场：高速拾放要规划手的路线'],
        q: '关节匀速转时，手的加速度是什么？',
        body: '对 \\(\\dot{\\mathbf x}=\\mathbf J\\dot{\\mathbf q}\\) 求导：\\[\\ddot{\\mathbf x}=\\mathbf J\\ddot{\\mathbf q}+\\dot{\\mathbf J}\\dot{\\mathbf q}\\]\\(\\dot{\\mathbf J}\\dot{\\mathbf q}\\) 是姿势变化带来的部分。平面两连杆里 \\(\\dot{\\mathbf J}\\dot{\\mathbf q}=-\\big(l_1\\dot q_1^2\\,\\mathbf u_1+l_2(\\dot q_1+\\dot q_2)^2\\,\\mathbf u_2\\big)\\)，\\(\\mathbf u_i\\) 是第 i 杆的单位方向。拖关节速度。',
        bodyS: '关节像两根指针匀速旋转，手端画出弯弯的轨迹。走弯路本身就是在加速（方向在改）。',
        one: '手的加速度 \\(\\ddot{\\mathbf x}=\\mathbf J\\ddot{\\mathbf q}+\\dot{\\mathbf J}\\dot{\\mathbf q}\\)。', next: '这份加速度在手上表现成什么力？',
        ex: { q: '\\(\\mathbf q=(0^\\circ,90^\\circ)\\)，\\(\\dot{\\mathbf q}=(1,1)\\) rad/s。\\(\\dot{\\mathbf J}\\dot{\\mathbf q}\\)？', s: ['\\(\\mathbf u_1=(1,0)\\)，\\(\\mathbf u_2=(0,1)\\)，\\(\\dot q_1+\\dot q_2=2\\)', '\\(-(0.5\\times1\\times(1,0)+0.5\\times4\\times(0,1))\\)'], a: '\\((-0.5,-2)\\) m/s²' },
        scene: '2d', view: armView,
        knobs: [{ k: 'w1', label: '肩速度（rad/s）', min: -2, max: 2, step: .25, val: 1 }, { k: 'w2', label: '肘速度（rad/s）', min: -2, max: 2, step: .25, val: 1 }],
        draw(g, s, t) {
          const tt = t % 1.2 - .6, q = [s.w1 * tt, rad(90) + s.w2 * tt]; base(g); const tip = L.arm2(g, q);
          if (!s.locked) { g.path(range(41, i => { const u = -.6 + 1.2 * i / 40; return L.tip([s.w1 * u, rad(90) + s.w2 * u]); }), { c: 'gray', w: 2, dash: true }); arrowSc(g, tip, L.Jdq(q, [s.w1, s.w2]), .25, { c: 'red', w: 4 }); g.text(.95, -.55, '红：手的加速度', { c: 'red', fs: 13 }); g.text(.35, .98, `走弯路的加速度（姿势 0°,90°）${vec(L.Jdq(Q(0, 90), [s.w1, s.w2]))} m/s²`, { bold: 1, fs: 14 }); }
        },
        info: s => s.locked ? '' : `姿势 (0°, 90°) 时走弯路的加速度 <b>${vec(L.Jdq(Q(0, 90), [s.w1, s.w2]))}</b> m/s²`
      },
      {
        sec: 'B 动起来', title: '速度项换到手上',
        why: ['手上方程要把离心、科氏力也带上。', '关节方程里它叫 V 或 C，这里叫 μ。', '日常：车转弯时身体往外甩的感觉｜工业现场：高速运动时手端的虚拟力补偿'],
        q: '手上的方程里，速度项是什么？',
        body: '关节方程 \\(\\mathbf M\\ddot{\\mathbf q}+\\mathbf V+\\mathbf G=\\boldsymbol\\tau\\)。两边左乘 \\(\\mathbf J^{-\\top}\\)，并用 \\(\\ddot{\\mathbf q}=\\mathbf J^{-1}(\\ddot{\\mathbf x}-\\dot{\\mathbf J}\\dot{\\mathbf q})\\)，得速度项 \\[\\boldsymbol\\mu=\\mathbf J^{-\\top}\\mathbf V-\\boldsymbol\\Lambda\\,\\dot{\\mathbf J}\\dot{\\mathbf q}\\]前一项是关节速度力按余向量换过去，后一项补上轨迹弯曲。拖速度。',
        bodyS: '关节账本里有"甩出去的力"，翻译到手上时，要先按汇率换过去，再减掉走弯路那部分本来就该有的惯性。',
        hard: '\\(\\mathbf J^{-\\top}(\\mathbf M\\ddot{\\mathbf q}+\\mathbf V)=\\mathbf J^{-\\top}\\mathbf M\\mathbf J^{-1}(\\ddot{\\mathbf x}-\\dot{\\mathbf J}\\dot{\\mathbf q})+\\mathbf J^{-\\top}\\mathbf V=\\boldsymbol\\Lambda\\ddot{\\mathbf x}+\\boldsymbol\\mu\\)。',
        one: '\\(\\boldsymbol\\mu=\\mathbf J^{-\\top}\\mathbf V-\\boldsymbol\\Lambda\\dot{\\mathbf J}\\dot{\\mathbf q}\\)', next: '重力呢？',
        ex: { q: '直角姿势、\\(\\dot{\\mathbf q}=(1,1)\\)：\\(\\mathbf V=(-0.75,0.25)\\)，\\(\\dot{\\mathbf J}\\dot{\\mathbf q}=(-0.5,-2)\\)。求 \\(\\boldsymbol\\mu\\)。', s: ['\\(\\mathbf J^{-\\top}\\mathbf V=\\begin{bmatrix}0&-2\\\\2&-2\\end{bmatrix}\\mathbf V=(-0.5,-2)\\)', '\\(\\boldsymbol\\Lambda\\dot{\\mathbf J}\\dot{\\mathbf q}=(1\\times-0.5,\\ 3\\times-2)\\)'], a: '\\(\\boldsymbol\\mu=(0,4)\\) N' },
        scene: '2d', view: armView,
        knobs: [{ k: 'w1', label: '肩速度（rad/s）', min: -2, max: 2, step: .5, val: 1 }, { k: 'w2', label: '肘速度（rad/s）', min: -2, max: 2, step: .5, val: 1 }],
        draw(g, s) {
          const q = Q(0, 90), d = [s.w1, s.w2], tk = L.task(q, d); base(g); const tip = L.arm2(g, q); arrowSc(g, tip, tk.mu, .08, { c: 'purple', w: 4 });
          g.text(.35, .98, `μ = ${vec(tk.mu)} N`, { bold: 1, fs: 18 }); g.text(.95, -.55, '紫：μ（手上的速度项）', { c: 'purple', fs: 13 });
        },
        info: s => { const q = Q(0, 90), d = [s.w1, s.w2], J = L.J2(q); return `关节速度项换到手上 ${vec(mul(T(inv(J)), L.V2(q, d)))}，走弯路那部分 ${vec(mul(L.task(q).Lam, L.Jdq(q, d)))}`; }
      },
      {
        sec: 'B 动起来', title: '手上的重力',
        g: { q: '手臂停在直角姿势：肘部 2 kg，手端 1 kg。想在手上施一个向上的力让整条手臂不掉下来（电机力矩全由这个力代替），要多大？', o: ['约 29 N，两块质量都要顶住', '约 10 N，只顶手端那 1 kg', '约 20 N，只顶肘部那 2 kg'], a: 0, why: '这个姿势下把手往上抬，肘部也以同样的速度上升，所以手上的力要顶住 2 + 1 = 3 kg。换个姿势，数值就变了。' },
        why: ['机器人端东西要先抵住重力。', '手上看到的重量随姿势变，和手上惯量是两件事。', '日常：同样一桶水，手臂伸开提着比垂着吃力｜工业现场：按姿态做重力补偿'],
        q: '重力换到手上是什么？',
        body: '关节重力项 \\(\\mathbf G(\\mathbf q)\\) 是余向量，换到手上 \\[\\mathbf p=\\mathbf J^{-\\top}\\mathbf G\\]含义：让手臂静止，手上需要提供的力，一般还有水平分量。直角姿势下 \\(\\mathbf p=(0,29.43)\\) N，正好相当于 3 kg：肘、手两块质量都算在手上。换个姿势，数值就不同。拖肩角和肘角。',
        bodyS: '你举着手臂不动，相当于手端替关节出一份力。胳膊摆成什么样，这份力的大小和方向就不同。',
        one: 'p = J⁻ᵀ G：手上要顶住的重力。', next: '三项凑齐后，方程长什么样？',
        ex: { q: '\\(\\mathbf q=(90^\\circ,90^\\circ)\\)：\\(\\mathbf G=(-4.905,-4.905)\\)，\\(\\mathbf J=\\begin{bmatrix}-0.5&0\\\\-0.5&-0.5\\end{bmatrix}\\)。求 \\(\\mathbf p\\)。', s: ['解 \\(\\mathbf J^\\top\\mathbf p=\\mathbf G\\)', '第二个方程 \\(-0.5p_y=-4.905\\)', '第一个方程 \\(-0.5p_x-0.5p_y=-4.905\\)'], a: '\\(\\mathbf p=(0,9.81)\\) N' },
        scene: '2d', view: armView,
        knobs: [{ k: 'q1', label: '肩角（°）', min: -30, max: 100, step: 5, val: 0 }, { k: 'q2', label: '肘角（°）', min: 30, max: 150, step: 5, val: 90 }],
        draw(g, s) {
          const q = Q(s.q1, s.q2), tk = L.task(q); base(g); const tip = L.arm2(g, q);
          if (!s.locked) arrowSc(g, tip, tk.p, .01, { c: 'gold', w: 4 });
          g.text(.3, .98, s.locked ? '手上的力 = ？' : `p = ${vec(tk.p)} N`, { bold: 1, fs: 18 }); g.text(.95, -.55, s.locked ? '肘 2 kg，手 1 kg' : '金：顶住重力要的手上力', { c: 'gold', fs: 13 });
        },
        info: s => { if (s.locked) return ''; const tk = L.task(Q(s.q1, s.q2)); return `需要向上 ${n2(tk.p[1])} N，水平 ${n2(tk.p[0])} N`; }
      },
      {
        sec: 'C 合起来', title: '力矩怎么送进关节',
        why: ['电机只能出关节力矩，手上的力要换回去。', '控制律最后一步就是这个换算。', '日常：拧扳手，握得越远力矩越大｜工业现场：力控程序输出前要过一次雅可比转置'],
        q: '想在手上产生力 F，电机要出多少力矩？',
        body: '用第 3 章的功率不变：\\(\\boldsymbol\\tau^\\top\\dot{\\mathbf q}=\\mathbf F^\\top\\dot{\\mathbf x}=\\mathbf F^\\top\\mathbf J\\dot{\\mathbf q}\\)，对任意 \\(\\dot{\\mathbf q}\\) 成立，故 \\[\\boldsymbol\\tau=\\mathbf J^\\top\\mathbf F\\]要让手得到加速度 \\(\\ddot{\\mathbf x}^*\\)（静止时）：\\(\\mathbf F=\\boldsymbol\\Lambda\\ddot{\\mathbf x}^*+\\mathbf p\\)。拖想要的加速度，看力和力矩。',
        bodyS: '先在手上算"要多大劲"，再按力臂分到各个关节。力臂越长，要出的力矩越大。',
        one: 'τ = Jᵀ F，力按余向量换回关节。', next: '三项和换算凑齐，整个方程长什么样？',
        ex: { q: '直角姿势静止，要 \\(\\ddot{\\mathbf x}=(1,0)\\)。已知 \\(\\boldsymbol\\Lambda=\\mathrm{diag}(1,3)\\)，\\(\\mathbf p=(0,29.43)\\)。力和力矩？', s: ['\\(\\mathbf F=(1,29.43)\\)', '\\(\\mathbf J^\\top\\mathbf F=\\begin{bmatrix}-0.5&0.5\\\\-0.5&0\\end{bmatrix}(1,29.43)\\)'], a: '\\(\\mathbf F=(1,29.43)\\)，\\(\\boldsymbol\\tau\\approx(14.2,\\,-0.5)\\) N·m' },
        scene: '2d', view: armView,
        knobs: [{ k: 'ax', label: '想要的左右加速度（m/s²）', min: -3, max: 3, step: .5, val: 1 }, { k: 'ay', label: '想要的上下加速度（m/s²）', min: -3, max: 3, step: .5, val: 0 }],
        draw(g, s) {
          const q = Q(0, 90), tk = L.task(q), a = [s.ax, s.ay], F = add(mul(tk.Lam, a), tk.p), tau = mul(T(tk.J), F); base(g);
          const tip = L.arm2(g, q); arrowSc(g, tip, F, .009, { c: 'gold', w: 4 }); arrowSc(g, tip, a, .15, { c: 'green', w: 4 });
          g.text(.3, .98, `F = ${vec(F)} N`, { bold: 1, fs: 16 }); g.text(.3, .82, `τ = Jᵀ F = ${vec(tau)} N·m`, { bold: 1, fs: 16, c: 'gold' }); g.text(.95, -.55, '金：手上力\n绿：加速度', { c: 'mut', fs: 13 });
        },
        info: s => { const tk = L.task(Q(0, 90)), F = add(mul(tk.Lam, [s.ax, s.ay]), tk.p); return `功率验算（关节速度 (1,1)）：关节侧 ${n2(dot(mul(T(tk.J), F), [1, 1]))} W，手上侧 ${n2(dot(F, mul(tk.J, [1, 1])))} W`; }
      },
      {
        sec: 'C 合起来', title: '手上的运动方程',
        why: ['手的动力学从此有一个和关节方程对应的样子。', '下一章的控制律直接写在它上面。', '日常：把各部门账合成总账｜工业现场：力控、阻抗控制的出发点'],
        q: '三项合起来，手上的方程怎样写？',
        body: '\\[\\boldsymbol\\Lambda\\ddot{\\mathbf x}+\\boldsymbol\\mu+\\mathbf p=\\mathbf F\\]\\(\\mathbf F\\) 是手上的等效力，电机力矩 \\(\\boldsymbol\\tau=\\mathbf J^\\top\\mathbf F\\)。静止时 \\(\\mathbf F=\\mathbf p\\)，\\(\\boldsymbol\\tau=\\mathbf J^\\top\\mathbf p=\\mathbf G\\)，两套方程一致。画面让手臂从直角姿势自由落下，分别按关节方程和手上方程各积分一次，两条线应当重合。',
        bodyS: '两个人各记一本账：一个按关节记，一个按手记。同一件事，两本账算出的动作一模一样。',
        hard: '积分用四阶 Runge–Kutta，步长 1/600 s。手上方程里关节角由手的位置做逆运动学得到（肘角为正的那一支，和起始姿势相同）。两条轨迹的差是数值误差，步长减半差值更小。',
        one: '\\(\\boldsymbol\\Lambda\\ddot{\\mathbf x}+\\boldsymbol\\mu+\\mathbf p=\\mathbf F,\\ \\boldsymbol\\tau=\\mathbf J^\\top\\mathbf F\\)', next: '有了这个方程，怎样设计控制器？下一章。',
        ex: { q: '直角姿势静止，要让手端的加速度为零，需要的关节力矩？', s: ['\\(\\mathbf F=\\mathbf p=(0,29.43)\\)', '\\(\\mathbf J^\\top\\mathbf F=\\begin{bmatrix}-0.5&0.5\\\\-0.5&0\\end{bmatrix}(0,29.43)\\)'], a: '\\((14.7,\\ 0)\\) N·m' },
        scene: '2d', view: armView,
        knobs: [{ type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t;
          const tt = Math.min(((t - s.t0) * .4) % .6, TEND), i = Math.min(SJ.length - 1, Math.round(tt / DT)); base(g);
          const x = SJ[i], xt = ST[i], tip = L.arm2(g, [x[0], x[1]]);
          g.path(SJ.slice(0, i + 1).map(z => L.tip([z[0], z[1]])), { c: 'blue', w: 6, a: .4 });
          g.path(ST.slice(0, i + 1).map(z => [z[0], z[1]]), { c: 'gold', w: 2 });
          g.dot(xt[0], xt[1], { r: 4, c: 'gold' });
          const e = Math.hypot(L.tip([x[0], x[1]])[0] - xt[0], L.tip([x[0], x[1]])[1] - xt[1]);
          g.text(.35, .98, `两套轨迹相差 ${(e * 1000).toFixed(3)} mm`, { bold: 1, fs: 17 });
          g.text(.95, -.55, '蓝：关节方程\n金：手上方程', { c: 'mut', fs: 13 });
        },
        info: s => { const E0 = L.E2(Q(0, 90), [0, 0]), x = SJ[SJ.length - 1]; return `自由落下 0.4 s 后能量变化 ${(Math.abs(L.E2([x[0], x[1]], [x[2], x[3]]) - E0)).toExponential(1)} J（理论为 0）`; }
      }
    ],
    quiz: [
      { q: '直角姿势下手以 1 m/s 动，朝哪个方向整臂动能较大？', o: ['朝右的方向', '两个方向一样', '与手臂质量无关', '朝上的方向'], a: 3, e: '朝右时动能 0.5 J，朝上时 1.5 J，因为朝上要带动肘部的大质量。' },
      { q: '手上惯量 \\(\\boldsymbol\\Lambda\\) 的换法对应第 3 章的哪条规则？', o: ['速度照 A 换', '惯量两头各换一次', '力照逆转置换', '长度由度量决定'], a: 1, e: '动能是手速的二次型，\\(\\boldsymbol\\Lambda=\\mathbf J^{-\\top}\\mathbf M\\mathbf J^{-1}\\)，两个下标各换一次。' },
      { q: '动能相同的手速椭圆，长轴方向说明什么？', o: ['手上在那个方向上较重', '那个方向上重力较大', '那个方向是奇异方向', '手上在那个方向上较轻'], a: 3, e: '长轴是同样动能下能跑得更快的方向，对应较小的特征值。' },
      { q: '肘角趋向 0° 时，下列哪一项趋于无穷？', o: ['手上重的那个特征值', '手上轻的那个特征值', '手臂两杆的总质量', '关节重力矩的大小'], a: 0, e: '\\(\\lambda_{\\max}=1+2/\\sin^2q_2\\) 发散；另一个恒为 1；质量和重力矩保持有限。' },
      { q: '关节加速度为零时，手的加速度一般是什么？', o: ['等于零', '等于 J⁻ᵀG', '等于 \\(\\dot{\\mathbf J}\\dot{\\mathbf q}\\)', '等于 Λ 的逆'], a: 2, e: '手加速度是 \\(\\mathbf J\\ddot{\\mathbf q}+\\dot{\\mathbf J}\\dot{\\mathbf q}\\)，前一项为零时只剩后一项，因为手走弯路。' },
      { q: '手臂静止时，手上方程里的力 \\(\\mathbf F\\) 等于什么？', o: ['速度项 μ', '关节力矩 τ', '重力项 p', '惯量矩阵 Λ'], a: 2, e: '静止时手的加速度为 0，μ = 0，剩 F = p。' }
    ],
    drills: [
      { q: '\\(\\mathbf q=(90^\\circ,90^\\circ)\\)，已知 \\(\\boldsymbol\\Lambda=\\mathrm{diag}(3,1)\\) kg。手以速度 \\((0.4,0.3)\\) m/s 移动，手臂动能？沿 x 和沿 y 哪个更"重"？', en: 'At q = (90°, 90°) the task-space inertia is Λ = diag(3, 1) kg. The hand moves with velocity (0.4, 0.3) m/s. Compute the kinetic energy and state which direction is heavier.', s: ['\\(E=\\tfrac12(3\\times0.16+1\\times0.09)\\)', '\\(x\\) 方向的特征值 3 更大'], a: '\\(E=0.285\\) J，沿 x 更重' },
      { q: '\\(\\mathbf q=(0^\\circ,90^\\circ)\\)，\\(\\dot{\\mathbf q}=(2,-1)\\) rad/s。已知 \\(\\mathbf V=(0.75,1)\\)。求 \\(\\dot{\\mathbf J}\\dot{\\mathbf q}\\) 和 \\(\\boldsymbol\\mu\\)。', en: 'At q = (0°, 90°) the joint rates are (2, −1) rad/s and V = (0.75, 1). Compute \\(\\dot{\\mathbf J}\\dot{\\mathbf q}\\) and the task-space velocity term μ.', s: ['\\(\\dot{\\mathbf J}\\dot{\\mathbf q}=-\\big(0.5\\times4\\times(1,0)+0.5\\times1\\times(0,1)\\big)=(-2,-0.5)\\)', '\\(\\mathbf J^{-\\top}\\mathbf V=(-2,-0.5)\\)', '\\(\\boldsymbol\\Lambda\\dot{\\mathbf J}\\dot{\\mathbf q}=(1\\times-2,\\ 3\\times-0.5)\\)'], a: '\\(\\dot{\\mathbf J}\\dot{\\mathbf q}=(-2,-0.5)\\)，\\(\\boldsymbol\\mu=(0,1)\\) N' },
      { q: '\\(\\mathbf q=(90^\\circ,90^\\circ)\\)，手静止，\\(\\mathbf p=(0,9.81)\\) N，\\(\\mathbf J=\\begin{bmatrix}-0.5&0\\\\-0.5&-0.5\\end{bmatrix}\\)。要让手以加速度 \\((1,0)\\) m/s² 起步，手上力和关节力矩？（\\(\\boldsymbol\\Lambda=\\mathrm{diag}(3,1)\\)）', en: 'At q = (90°, 90°), at rest, p = (0, 9.81) N and Λ = diag(3, 1) kg. The hand should start with acceleration (1, 0) m/s². Find the task-space force F and the joint torques τ = Jᵀ F.', s: ['\\(\\mathbf F=\\boldsymbol\\Lambda\\ddot{\\mathbf x}+\\mathbf p=(3,\\ 9.81)\\)', '\\(\\mathbf J^\\top\\mathbf F=\\begin{bmatrix}-0.5&-0.5\\\\0&-0.5\\end{bmatrix}(3,9.81)\\)'], a: '\\(\\mathbf F=(3,9.81)\\) N，\\(\\boldsymbol\\tau\\approx(-6.41,\\ -4.91)\\) N·m' }
    ],
    summary: [
      { t: '手上惯量', d: '两头换', f: '\\boldsymbol\\Lambda=\\mathbf J^{-\\top}\\mathbf M\\mathbf J^{-1}' },
      { t: '椭圆', d: '半轴 1/√λ，长轴处轻', f: '\\dot{\\mathbf x}^\\top\\boldsymbol\\Lambda\\dot{\\mathbf x}=1' },
      { t: '速度项', d: '弯路带来的力', f: '\\boldsymbol\\mu=\\mathbf J^{-\\top}\\mathbf V-\\boldsymbol\\Lambda\\dot{\\mathbf J}\\dot{\\mathbf q}' },
      { t: '重力项', d: '手上要顶住的力', f: '\\mathbf p=\\mathbf J^{-\\top}\\mathbf G' },
      { t: '手上方程', d: '力矩经雅可比转置', f: '\\boldsymbol\\Lambda\\ddot{\\mathbf x}+\\boldsymbol\\mu+\\mathbf p=\\mathbf F' }
    ],
    read: [
      { b: 'khatib', s: '按索引查 operational space', t: '手上坐标里写动力学和控制的原始思路' },
      { b: 'mls', s: '第 4 章（Robot Dynamics and Control）', t: '关节方程与任务坐标方程的对应' }
    ]
  });
})();
