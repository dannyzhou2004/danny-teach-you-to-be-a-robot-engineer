/* IN2068 第 6 章：多出来的关节（冗余、零空间、逆运动学） */
(function () {
  const { fmt, rad, deg, range, mul, T, inv, add, sub, scale } = LA, L = LIB_in2068, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const nrm = v => Math.hypot(...v);
  const eye = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));

  /* 平面三连杆：连杆长 0.4、0.3、0.2 m，点质量 2、1.5、1 kg 放在各杆末端 */
  const LEN = [.4, .3, .2], MASS = [2, 1.5, 1];
  const pts = q => { const P = [[0, 0]]; let a = 0; q.forEach((v, i) => { a += v; const p = P[i]; P.push([p[0] + LEN[i] * Math.cos(a), p[1] + LEN[i] * Math.sin(a)]); }); return P; };
  const tip = q => pts(q)[3];
  /* 第 k 杆末端的雅可比（2×3） */
  const Jk = (q, k = 3) => { const P = pts(q), e = P[k]; return [[0, 1, 2].map(j => j < k ? -(e[1] - P[j][1]) : 0), [0, 1, 2].map(j => j < k ? e[0] - P[j][0] : 0)]; };
  const mass = q => { const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]; MASS.forEach((m, i) => { const J = Jk(q, i + 1); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) M[a][b] += m * (J[0][a] * J[0][b] + J[1][a] * J[1][b]); }); return M; };
  const pinvJ = J => mul(T(J), inv(mul(J, T(J))));
  const wpinv = (J, W) => { const Wi = inv(W); return mul(mul(Wi, T(J)), inv(mul(mul(J, Wi), T(J)))); };
  const DIAG = [[4, 0, 0], [0, 2, 0], [0, 0, 1]];
  const dls = (J, lam) => mul(T(J), inv(add(mul(J, T(J)), scale(eye(2), lam * lam))));
  const nullN = J => sub(eye(3), mul(pinvJ(J), J));
  /* J 的两行叉乘，得到零空间方向（单位长） */
  const nvec = J => LA.unit(LA.cross(J[0], J[1]));
  /* 两行平行（三段连杆共线）时秩为 1：叉乘法失效，Λ 也不存在 */
  const singular = J => Math.hypot(...LA.cross(J[0], J[1])) < 1e-6;
  const D = a => a.map(rad), Q0 = D([30, 40, 30]);

  const base = g => g.rect(-.07, -.1, .14, .1, { fill: 'gray', fa: .6, c: 'gray', r: 3 });
  const arm = (g, q, o = {}) => { const P = pts(q); L.chain(g, P, { w: o.w || 9, a: o.a, c: o.c }); g.dot(...P[3], { r: 8, c: 'red', ring: 'white', w: 2, a: o.a }); return P[3]; };
  const view = { x: [-.55, 1.05], y: [-.35, .85] };
  const goal = (g, p) => { g.dot(p[0], p[1], { r: 9, c: 'gold', hollow: true, w: 2 }); g.text(p[0] + .06, p[1] + .04, '目标', { c: 'gold', fs: 13 }); };

  /* 手固定在 P 时，改变末杆朝向 phi 得到一族姿势 */
  const HOLD = [.45, .25];
  const selfQ = phi => { const w = [HOLD[0] - .2 * Math.cos(phi), HOLD[1] - .2 * Math.sin(phi)], [e] = L.ik2([0, 0], w, .4, .3, 1), a1 = Math.atan2(e[1], e[0]), a2 = Math.atan2(w[1] - e[1], w[0] - e[0]); return [a1, a2 - a1, phi - a2]; };

  /* 避开限位：手保持不动，零空间里往关节中位走 */
  const HMID = D([0, 0, 0]), HR = D([90, 90, 90]);
  const H = q => .5 * q.reduce((s, v, i) => s + ((v - HMID[i]) / HR[i]) ** 2, 0);
  const gradH = q => q.map((v, i) => (v - HMID[i]) / HR[i] ** 2);
  const limCache = {};
  const limSim = k => {
    if (limCache[k]) return limCache[k];
    let q = D([10, 80, -20]); const x0 = tip(q), out = [q];
    for (let i = 0; i < 300; i++) {
      const J = Jk(q), qd = add(mul(pinvJ(J), scale(sub(x0, tip(q)), 20)), scale(mul(nullN(J), gradH(q)), -k));
      q = add(q, scale(qd, .01)); out.push(q);
    }
    return (limCache[k] = out);
  };

  /* 逆运动学：牛顿迭代 */
  const IKT = [.35, .55];
  const ikRun = q0 => { let q = q0; const out = [q]; for (let i = 0; i < 6; i++) { q = add(q, mul(pinvJ(Jk(q)), sub(IKT, tip(q)))); out.push(q); } return out; };
  const STARTS = { a: D([20, 30, 30]), b: D([100, -40, -20]) };

  /* 画圆：欧拉积分关节速度，可带反馈 */
  const CC = [.45, .3], CR = .15, TP = 4;
  const circ = t => [CC[0] + CR * Math.cos(2 * PI * t / TP), CC[1] + CR * Math.sin(2 * PI * t / TP)];
  const circV = t => [-CR * 2 * PI / TP * Math.sin(2 * PI * t / TP), CR * 2 * PI / TP * Math.cos(2 * PI * t / TP)];
  const circStart = (() => { let q = D([10, 40, 40]); for (let i = 0; i < 20; i++) q = add(q, mul(pinvJ(Jk(q)), sub(circ(0), tip(q)))); return q; })();
  const driftCache = {};
  const drift = (K, dt) => {
    const key = K + '/' + dt;
    if (driftCache[key]) return driftCache[key];
    let q = circStart; const out = [{ q, e: 0 }];
    for (let i = 0; i < Math.round(TP / dt); i++) {
      const t = i * dt, J = Jk(q), v = add(circV(t), scale(sub(circ(t), tip(q)), K));
      q = add(q, scale(mul(pinvJ(J), v), dt)); out.push({ q, e: nrm(sub(circ(t + dt), tip(q))) });
    }
    return (driftCache[key] = out);
  };

  /* 力矩层：静止、重力已补偿，零空间力矩 tau0 引起的手加速度 */
  const TAU0 = [1, 0, -1];
  const handAcc = (q, mode) => {
    const J = Jk(q), M = mass(q), Mi = inv(M);
    if (singular(J)) return null;
    let tau = TAU0;
    if (mode === 'naive') tau = mul(nullN(J), TAU0);
    if (mode === 'dyn') { const Lam = inv(mul(mul(J, Mi), T(J))), Jb = mul(mul(Mi, T(J)), Lam); tau = mul(sub(eye(3), mul(T(J), T(Jb))), TAU0); }
    return { tau, a: mul(J, mul(Mi, tau)), qdd: mul(Mi, tau) };
  };

  /* 关节在转时：τ = JᵀF + 零空间项，F = Λa* (+ μ)；重力已补偿 */
  const ASTAR = [1, 0];
  const moving = (q, v, withMu) => {
    const J = Jk(q); if (singular(J)) return null;
    const M = mass(q), Mi = inv(M), Lam = inv(mul(mul(J, Mi), T(J))), Jb = mul(mul(Mi, T(J)), Lam), qd = [v, v, v], h = 1e-5;
    const Jd = (k, qq) => scale(sub(mul(Jk(add(qq, scale(qd, h)), k), qd), mul(Jk(sub(qq, scale(qd, h)), k), qd)), 1 / (2 * h));
    let V = [0, 0, 0]; MASS.forEach((m, i) => { V = add(V, scale(mul(T(Jk(q, i + 1)), Jd(i + 1, q)), m)); });
    const Jdq = Jd(3, q), mu = sub(mul(T(Jb), V), mul(Lam, Jdq));
    const F = add(mul(Lam, ASTAR), withMu ? mu : [0, 0]), tau = add(mul(T(J), F), mul(sub(eye(3), mul(T(J), T(Jb))), TAU0));
    return { a: add(mul(J, mul(Mi, sub(tau, V))), Jdq), mu };
  };

  const stepQ = [{ k: 'q1', label: '关节 1（°）', min: -20, max: 120, step: 5, val: 30 }, { k: 'q2', label: '关节 2（°）', min: -90, max: 120, step: 5, val: 40 }, { k: 'q3', label: '关节 3（°）', min: -90, max: 90, step: 5, val: 30 }];
  const sq = s => D([s.q1, s.q2, s.q3]);

  RCI.chapter(6, {
    title: '多出来的关节', en: 'Kinematic Redundancy',
    intro: {
      need: '雅可比 \\(\\dot{\\mathbf x}=\\mathbf J\\dot{\\mathbf q}\\)，矩阵转置与逆；第 4、5 章的手上惯量 Λ 和手上控制。',
      goals: ['说出零空间是什么并求出一个零空间方向', '写出带零空间项的通解并挑选其中一个解', '在奇异附近用阻尼伪逆限制关节速度', '用迭代法解逆运动学，并用反馈消除漂移', '写出动力学一致的力矩零空间投影']
    },
    steps: [
      {
        sec: 'A 零空间', title: '手尖按在一点',
        g: { q: '三连杆手臂在平面里运动，任务只要求手尖的位置（两个数）。手尖按在一个点上不动，手臂还能动吗？', o: ['不能，位置一定姿势就定死了', '能，肘部可以沿着一条路滑动', '只能整条手臂绕底座一起转'], a: 1, why: '三个关节、两个约束，还剩一个自由度。手尖不动时，手臂可以在一族姿势里连续移动。' },
        why: ['手要停在一点，手肘旁边却有障碍。', '机器人要同时顾上“手到位”和“别撞到东西”。', '日常：手按着门把手，身体想换个站法｜工业现场：在狭窄工位里绕开夹具'],
        q: '手到位以后，手臂的姿势还能自由选吗？',
        body: '三个关节角 \\(\\mathbf q\\)，手尖位置 \\(\\mathbf x\\) 只有两个数。未知数比方程多一个，所以同一个 \\(\\mathbf x\\) 对应一整族 \\(\\mathbf q\\)。关节数多于任务需要的自由度，叫<b>冗余</b>。画面手尖固定，手臂在族里来回。',
        bodyS: '你的手撑着桌子不动，肘还是能抬能放。手臂的关节比"放到哪里"需要的多，就有余地。',
        one: '关节多于任务需要，就有整族姿势。', next: '在某个姿势上，哪种关节速度不让手动？',
        ex: { q: '平面臂有 4 个关节，任务要手尖位置和朝向。冗余几个自由度？', s: ['任务 3 个数：\\(x,y\\) 和朝向', '\\(4-3\\)'], a: '1 个' },
        scene: '2d', view,
        draw(g, s, t) {
          const phi = rad(29 + 75 * Math.sin(s.locked ? 0 : t * .9)); base(g); goal(g, HOLD);
          if (!s.locked) [-70, -20, 30, 80].forEach(d => L.chain(g, pts(selfQ(rad(29 + d))), { w: 3, a: .25, c: 'gray', r: 3 }));
          arm(g, selfQ(phi)); g.text(.25, .75, '手尖固定', { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : '灰色是同一族里的几个姿势，手尖位置完全相同。'
      },
      {
        sec: 'A 零空间', title: '不让手动的转法',
        why: ['要让多出来的自由度干活，先得知道往哪转。', '后面避障、避限位都走这个方向。', '日常：端着盘子侧身过门｜工业现场：绕开线缆'],
        q: '什么样的关节速度，手尖纹丝不动？',
        body: 'ED160028 第 6 章见过零空间，这里用三连杆重走一遍，为后面的力矩层做准备。手速 \\(\\dot{\\mathbf x}=\\mathbf J\\dot{\\mathbf q}\\)。满足 \\(\\mathbf J\\dot{\\mathbf q}=\\mathbf 0\\) 的全部 \\(\\dot{\\mathbf q}\\) 叫 \\(\\mathbf J\\) 的<b>零空间</b>（null space）。这里 \\(\\mathbf J\\) 是 2×3。只要它的两行不平行，零空间是一条直线，两行做叉乘就得到它的方向；手臂完全伸直时两行平行，零空间变成二维，这个办法失效。拖关节角看方向。',
        bodyS: '零空间就是"自己内部扭一扭，外面看不出来"的那些动法。',
        one: '满足 \\(\\mathbf J\\dot{\\mathbf q}=\\mathbf 0\\) 的关节速度组成零空间。', next: '想让手动，同时又想扭一扭，怎么写？',
        ex: { q: '单个任务两个关节，\\(\\mathbf J=[1,\\ 2]\\)。零空间方向？', s: ['解 \\(\\dot q_1+2\\dot q_2=0\\)'], a: '\\((2,\\ -1)\\) 的任意倍数' },
        scene: '2d', view,
        knobs: stepQ,
        draw(g, s) {
          const q = sq(s); base(g); arm(g, q);
          if (singular(Jk(q))) { g.text(.25, .78, '手臂伸直：零空间是二维', { bold: 1, fs: 16 }); return; }
          const n = nvec(Jk(q));
          L.chain(g, pts(add(q, scale(n, .35))), { w: 3, a: .5, c: 'green', r: 3 });
          g.text(.25, .78, `零空间方向 n = ${vec(n)}`, { bold: 1, fs: 16 }); g.text(.85, -.22, '绿：沿 n 走一小步', { c: 'green', fs: 13 });
        },
        info: s => { const q = sq(s), J = Jk(q); if (singular(J)) return '两行平行，叉乘得零向量：J 的秩只有 1，零空间有两个方向。'; const n = nvec(J); return `|J n| = <b>${n2(nrm(mul(J, n)), 6)}</b>（零）；走 0.35 后手尖偏了 ${n2(nrm(sub(tip(add(q, scale(n, .35))), tip(q))) * 100, 1)} cm，因为步子不是无限小`; }
      },
      {
        sec: 'A 零空间', title: '通解公式',
        why: ['任务和余下的事要合在一条式子里。', '这是冗余机器人控制的公共起点。', '日常：走路时手里还拿着手机打字｜工业现场：手走轨迹，肘避开机柜'],
        q: '所有满足 \\(\\mathbf J\\dot{\\mathbf q}=\\dot{\\mathbf x}\\) 的解怎么写？',
        body: '\\[\\dot{\\mathbf q}=\\mathbf J^{+}\\dot{\\mathbf x}+(\\mathbf I-\\mathbf J^{+}\\mathbf J)\\,\\dot{\\mathbf q}_0\\]\\(\\mathbf J^{+}=\\mathbf J^\\top(\\mathbf J\\mathbf J^\\top)^{-1}\\) 是<b>伪逆</b>。后一项里的 \\(\\mathbf N=\\mathbf I-\\mathbf J^{+}\\mathbf J\\) 是<b>零空间投影</b>：任意 \\(\\dot{\\mathbf q}_0\\) 经它过滤后不影响手速。拖零空间的用量。',
        bodyS: '第一项负责让手到位，第二项是"随你怎么扭"，但过一道筛子，保证不打扰手。',
        hard: '验证：\\(\\mathbf J\\mathbf N=\\mathbf J-\\mathbf J\\mathbf J^\\top(\\mathbf J\\mathbf J^\\top)^{-1}\\mathbf J=\\mathbf 0\\)。要求 \\(\\mathbf J\\) 行满秩，也就是两行不平行。',
        one: '\\(\\dot{\\mathbf q}=\\mathbf J^{+}\\dot{\\mathbf x}+(\\mathbf I-\\mathbf J^{+}\\mathbf J)\\dot{\\mathbf q}_0\\)', next: '这么多解，J⁺ 挑的是哪一个？',
        ex: { q: '\\(\\mathbf J=[1,2]\\)，\\(\\dot x=5\\)，\\(\\dot{\\mathbf q}_0=(1,0)\\)。通解给出的 \\(\\dot{\\mathbf q}\\)？', s: ['\\(\\mathbf J^{+}=(0.2,0.4)^\\top\\)，\\(\\mathbf J^+\\dot x=(1,2)\\)', '\\(\\mathbf N\\dot{\\mathbf q}_0=(1,0)-(0.2,0.4)=(0.8,-0.4)\\)'], a: '\\((1.8,\\ 1.6)\\)' },
        scene: '2d', view,
        knobs: [{ k: 'ang', label: '手速方向（°）', min: 0, max: 360, step: 15, val: 180 }, { k: 'k', label: '零空间用量', min: -2, max: 2, step: .25, val: 1 }],
        draw(g, s) {
          const q = Q0, J = Jk(q), xd = [.2 * Math.cos(rad(s.ang)), .2 * Math.sin(rad(s.ang))], n = nvec(J), qd = add(mul(pinvJ(J), xd), scale(n, s.k));
          base(g); const p = arm(g, q); g.arrow(p[0], p[1], p[0] + xd[0], p[1] + xd[1], { c: 'gold', w: 4 });
          g.text(.25, .78, `关节速度 ${vec(qd)} rad/s`, { bold: 1, fs: 16 }); g.text(.85, -.22, '金：要求的手速', { c: 'gold', fs: 13 });
        },
        info: s => { const J = Jk(Q0), xd = [.2 * Math.cos(rad(s.ang)), .2 * Math.sin(rad(s.ang))], qd = add(mul(pinvJ(J), xd), scale(nvec(J), s.k)); return `验算 J·关节速度 = <b>${vec(mul(J, qd), 3)}</b>，要求 ${vec(xd, 3)} m/s`; }
      },
      {
        sec: 'B 挑一个', title: '伪逆挑了哪个解',
        g: { q: '同一个手速有无穷多组关节速度能做到。伪逆 \\(\\mathbf J^{+}\\dot{\\mathbf x}\\) 从里面挑出来的，是哪一组？', o: ['各关节速度最大值最小的那组', '整条手臂动能最小的那组', '关节速度平方和最小的那组'], a: 2, why: '零空间项和伪逆解互相垂直，加任何零空间分量都只会让平方和变大。动能还要看质量矩阵，一般是另一组。' },
        why: ['默认解是很多控制器的选择。', '要知道它"默认"优化了什么。', '日常：没人指定时总得按某个规矩挑｜工业现场：默认解可能让沉的关节动得太多'],
        q: '伪逆默认优化了什么？',
        body: 'ED160028 第 6 章讲过伪逆给最小解，这里看它和零空间为什么垂直。\\(\\mathbf J^{+}\\dot{\\mathbf x}\\) 落在 \\(\\mathbf J^\\top\\) 张成的方向里，和零空间垂直。于是 \\[\\lVert\\mathbf J^+\\dot{\\mathbf x}+k\\mathbf n\\rVert^2=\\lVert\\mathbf J^+\\dot{\\mathbf x}\\rVert^2+k^2\\]曲线的最低点就在 \\(k=0\\)。拖 \\(k\\)。',
        bodyS: '所有能完成任务的走法里，伪逆选"关节总共动得最少"的那个（按平方和算）。',
        one: '伪逆解是最短的解。', next: '但关节轻重不同，应该一视同仁吗？',
        ex: { q: '\\(\\mathbf J=[1,2]\\)，\\(\\dot x=5\\)。解 \\((1,2)\\) 和 \\((5,0)\\) 都行，长度各是？', s: ['\\(\\sqrt{1+4}\\) 和 \\(\\sqrt{25}\\)'], a: '2.24 和 5' },
        scene: '2d', view: { x: [-2.4, 2.4], y: [-.6, 6], free: true },
        knobs: [{ k: 'k', label: '零空间分量 k', min: -2, max: 2, step: .1, val: 1 }],
        draw(g, s) {
          const J = Jk(Q0), q0 = mul(pinvJ(J), [-.2, 0]), n = nvec(J), f = k => nrm(add(q0, scale(n, k))) ** 2;
          g.axes({ xl: 'k', yl: '速度平方和', xt: [-2, -1, 1, 2], yt: [1, 2, 3, 4, 5], at: [0, 0] });
          if (s.locked) { g.text(0, 5.4, '曲线的最低点在哪？', { bold: 1, fs: 16 }); return; }
          g.plot(f, -2, 2, { c: 'purple', w: 3 }); g.dot(s.k, f(s.k), { r: 8, c: 'gold', ring: 'white', w: 2 }); g.dot(0, f(0), { r: 5, c: 'green' }); g.text(-1, .45, 'k = 0：伪逆解', { c: 'green', fs: 13 });
        },
        info: s => { if (s.locked) return ''; const J = Jk(Q0), q0 = mul(pinvJ(J), [-.2, 0]); return `关节速度平方和 = ${n2(nrm(q0) ** 2, 3)} + ${n2(s.k)}² = <b>${n2(nrm(add(q0, scale(nvec(J), s.k))) ** 2, 3)}</b>`; }
      },
      {
        sec: 'B 挑一个', title: '按轻重分配',
        why: ['肩关节带着整条手臂，动它比动手腕费劲。', '换个权重就换一个解。', '日常：搬东西时多用腿少用腰｜工业现场：让小电机多动、大电机少动'],
        q: '怎样按关节的轻重来分配？',
        body: 'ED160028 第 6 章讲过加权伪逆，这里往前一步：权重选成什么矩阵。要最小化 \\(\\tfrac12\\dot{\\mathbf q}^\\top\\mathbf W\\dot{\\mathbf q}\\) 且 \\(\\mathbf J\\dot{\\mathbf q}=\\dot{\\mathbf x}\\)，解是<b>加权伪逆</b> \\[\\mathbf J_W^{+}=\\mathbf W^{-1}\\mathbf J^\\top(\\mathbf J\\mathbf W^{-1}\\mathbf J^\\top)^{-1}\\]取 \\(\\mathbf W=\\mathbf I\\) 就回到 \\(\\mathbf J^+\\)；取 \\(\\mathbf W=\\mathrm{diag}(4,2,1)\\) 给关节 1 定最高价，默认这个方向下它和关节 2 都少动了（不是每个方向都如此，保证的只是加权平方和最小）。取 \\(\\mathbf W=\\mathbf M\\) 得总动能最小解，不保证哪个关节少动。切换权重看读数。',
        bodyS: '给每个关节定一个"价钱"，价高的少用。价钱就是权重。',
        hard: '这里 \\(\\mathbf M\\) 是关节惯量矩阵。第 3 章讲过：关节单位混用（转动加平动）时，不带权重的伪逆会随单位改变答案，带上 \\(\\mathbf W\\) 才有物理意义。',
        one: '加权伪逆：W⁻¹Jᵀ(JW⁻¹Jᵀ)⁻¹。', next: '手臂快伸直时，这些公式还好用吗？',
        ex: { q: '\\(\\mathbf J=[1,2]\\)，\\(\\mathbf W=\\mathrm{diag}(1,4)\\)，\\(\\dot x=5\\)。求解。', s: ['\\(\\mathbf W^{-1}\\mathbf J^\\top=(1,\\,0.5)\\)', '\\(\\mathbf J\\mathbf W^{-1}\\mathbf J^\\top=2\\)，所以 \\(\\dot{\\mathbf q}=(1,0.5)\\times5/2\\)'], a: '\\((2.5,\\ 1.25)\\)' },
        scene: '2d', view,
        knobs: [{ type: 'chips', k: 'w', label: '权重 W', opts: [['i', '单位阵 I'], ['d', 'diag(4,2,1)'], ['m', '质量阵 M']], val: 'i' }, { k: 'ang', label: '手速方向（°）', min: 0, max: 360, step: 15, val: 180 }],
        draw(g, s) {
          const q = Q0, J = Jk(q), M = mass(q), xd = [.2 * Math.cos(rad(s.ang)), .2 * Math.sin(rad(s.ang))], qd = mul(wpinv(J, s.w === 'm' ? M : s.w === 'd' ? DIAG : eye(3)), xd);
          base(g); const p = arm(g, q); g.arrow(p[0], p[1], p[0] + xd[0], p[1] + xd[1], { c: 'gold', w: 4 });
          L.chain(g, pts(add(q, scale(qd, .4))), { w: 3, a: .5, c: 'green', r: 3 });
          g.text(.25, .78, `关节速度 ${vec(qd)}`, { bold: 1, fs: 17 }); g.text(.85, -.22, '绿：0.4 s 后大致位置', { c: 'green', fs: 13 });
        },
        info: s => { const J = Jk(Q0), M = mass(Q0), xd = [.2 * Math.cos(rad(s.ang)), .2 * Math.sin(rad(s.ang))], e = W => { const v = mul(wpinv(J, W), xd); return .5 * LA.dot(v, mul(M, v)); }; return `关节 1 速度：W = I 时 ${n2(mul(wpinv(J, eye(3)), xd)[0], 3)}，diag(4,2,1) 时 ${n2(mul(wpinv(J, DIAG), xd)[0], 3)}，M 时 ${n2(mul(wpinv(J, M), xd)[0], 3)}<br>动能：W = I 时 <b>${n2(e(eye(3)) * 1000)}</b> mJ，W = M 时 <b>${n2(e(M) * 1000)}</b> mJ`; }
      },
      {
        sec: 'B 挑一个', title: '快伸直时向外走',
        g: { q: '手臂几乎伸直，还要求手尖继续沿手臂方向向外走。用伪逆解出来的关节速度会怎样？', o: ['变得非常大，电机跟不上', '自动减到零，手臂停住', '和弯着的时候大小差不多'], a: 0, why: '快伸直时沿这个方向要动一点点，关节得摆很大角度。J Jᵀ 接近不可逆，伪逆把它放大了。' },
        why: ['视觉算出的目标可能刚好超出臂展。', '目标在臂展边缘时电机要怎么转，得先心里有数。', '日常：伸手够柜顶的东西｜工业现场：靠近工作空间边界时限速'],
        q: '奇异附近，关节速度该怎么算？',
        body: '<b>阻尼伪逆</b>最小化 \\(\\lVert\\mathbf J\\dot{\\mathbf q}-\\dot{\\mathbf x}\\rVert^2+\\lambda^2\\lVert\\dot{\\mathbf q}\\rVert^2\\)：\\[\\dot{\\mathbf q}=\\mathbf J^\\top(\\mathbf J\\mathbf J^\\top+\\lambda^2\\mathbf I)^{-1}\\dot{\\mathbf x}\\]代价是手速有偏差。画面里关节按 \\((0,\\beta,\\beta)\\) 弯，要求沿手的方向走 0.1 m/s。拖弯曲角和 \\(\\lambda\\)。',
        bodyS: '宁可手走得慢一点、偏一点，也不让关节发疯。\\(\\lambda\\) 就是"多不舍得动关节"。',
        hard: '\\(\\sigma\\) 是 \\(\\mathbf J\\) 最小的奇异值，也就是它在最弱方向上的放大倍数。沿这个方向的增益从 \\(1/\\sigma\\) 变成 \\(\\sigma/(\\sigma^2+\\lambda^2)\\)，最大值 \\(1/(2\\lambda)\\)。远离奇异时 \\(\\lambda\\) 应该很小，常按可操作度 \\(\\sqrt{\\det(\\mathbf J\\mathbf J^\\top)}\\)（越小越接近奇异）自动调。',
        one: '阻尼伪逆：用一点跟踪误差换有界速度。', next: '多出来的自由度能顺手做点什么？',
        ex: { q: '单关节单任务 \\(J=0.01\\)，\\(\\dot x=1\\)。无阻尼和 \\(\\lambda=0.1\\) 时的 \\(\\dot q\\)？', s: ['\\(1/0.01\\)', '\\(0.01/(0.01^2+0.1^2)\\)'], a: '100 和 0.99' },
        scene: '2d', view,
        knobs: [{ k: 'b', label: '弯曲角 β（°）', min: 1, max: 60, step: 1, val: 1 }, { k: 'lam', label: '阻尼 λ', min: 0, max: .2, step: .01, val: 0 }],
        draw(g, s) {
          const q = D([0, s.b, s.b]), p = tip(q), u = scale(p, 1 / nrm(p)), v = scale(u, .1), J = Jk(q), qd = mul(s.lam > 0 ? dls(J, s.lam) : pinvJ(J), v);
          base(g); arm(g, q); g.arrow(p[0], p[1], p[0] + v[0] * 1.5, p[1] + v[1] * 1.5, { c: 'gold', w: 3 });
          if (!s.locked) { g.text(.25, .78, `最大关节速度 ${n2(Math.max(...qd.map(Math.abs)))} rad/s`, { bold: 1, fs: 17 }); }
          else g.text(.25, .78, '要求沿手臂方向 0.1 m/s', { bold: 1, fs: 16 });
        },
        info: s => { if (s.locked) return ''; const q = D([0, s.b, s.b]), p = tip(q), u = scale(p, 1 / nrm(p)), J = Jk(q), qd = mul(s.lam > 0 ? dls(J, s.lam) : pinvJ(J), scale(u, .1)); return `关节速度 ${vec(qd)} rad/s，实际沿外向手速 <b>${n2(LA.dot(u, mul(J, qd)), 3)}</b> m/s`; }
      },
      {
        sec: 'C 用起来', title: '躲开关节限位',
        why: ['关节转到头会撞硬限位。', '手的任务不能因此中断。', '日常：拧瓶盖拧到手腕别扭，换个姿势继续｜工业现场：长时间作业避免线缆缠绕'],
        q: '手不动，怎样让关节离开极限？',
        body: 'ED160028 第 6 章讲过避关节极限，这里看它和手任务一起积分。定义一个代价 \\(H(\\mathbf q)=\\tfrac12\\sum_i\\big((q_i-q_i^{mid})/h_i\\big)^2\\)，离中位越远越大（这里中位 0°、半范围 90°）。\\(\\nabla H\\) 是 \\(H\\) 对每个关节角的偏导排成的向量，指向 \\(H\\) 增加最快的方向。取 \\(\\dot{\\mathbf q}_0=-k\\nabla H\\)，再过 \\(\\mathbf N\\)：\\[\\dot{\\mathbf q}=\\mathbf J^{+}K(\\mathbf x_d-\\mathbf x)-k\\,\\mathbf N\\nabla H\\]播放仿真：关节 2 从 80° 起，离 90° 的限位只差 10°。',
        bodyS: '手钉在原处，让手臂里面悄悄往"舒服姿势"挪。',
        one: '把代价的负梯度塞进零空间。', next: '给一个目标位置，怎样算出关节角？',
        ex: { q: '\\(H=\\tfrac12(q/90^\\circ)^2\\)（弧度制代入）。\\(q=80^\\circ\\) 时 \\(-\\partial H/\\partial q\\) 朝哪边？', s: ['\\(\\partial H/\\partial q=q/h^2>0\\)'], a: '负方向，把关节往回收' },
        scene: '2d', view,
        knobs: [{ k: 'k', label: '增益 k', min: 0, max: 6, step: 1, val: 3 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t;
          const tr = limSim(s.k), i = Math.min(tr.length - 1, Math.round(((t - s.t0) % 4.5) / .01)), q = tr[i];
          base(g); goal(g, tip(tr[0])); arm(g, q);
          g.text(.25, .78, `关节 2 = ${n2(deg(q[1]), 1)}°　H = ${n2(H(q))}`, { bold: 1, fs: 16 });
        },
        info: s => { const tr = limSim(s.k), e = Math.max(...tr.map(q => nrm(sub(tip(q), tip(tr[0]))))); return `3 s 内手尖最大偏移 <b>${n2(e * 1000, 2)}</b> mm，H 从 ${n2(H(tr[0]))} 降到 ${n2(H(tr[tr.length - 1]))}`; }
      },
      {
        sec: 'C 用起来', title: '一步步逼近目标',
        why: ['给的是空间里的目标点，电机要的是角度。', '多连杆没有现成公式，只能迭代。', '日常：调淋浴水温，看一点调一点｜工业现场：视觉给点位，控制器解出关节角'],
        q: '给定目标点，怎样解出关节角？',
        body: '<b>逆运动学</b>（inverse kinematics）是求满足 \\(f(\\mathbf q)=\\mathbf x_d\\) 的 \\(\\mathbf q\\)。牛顿法反复线性化：\\[\\mathbf q_{k+1}=\\mathbf q_k+\\mathbf J^{+}(\\mathbf q_k)\\,\\big(\\mathbf x_d-f(\\mathbf q_k)\\big)\\]靠近解后误差大约每步平方级缩小。不同起点会到不同的解。拖步数、换起点。',
        bodyS: '猜一个姿势，看手离目标差多少，按雅可比算应该改多少，改完再看，反复几次。',
        hard: '起点远时一步可能走过头，常加步长或用阻尼伪逆。\\(\\mathbf x_d\\) 超出臂展时无解，迭代只会停在误差最小处。',
        one: '牛顿迭代：按当前雅可比修正关节角。', next: '让手沿路线走，只积分速度够吗？',
        ex: { q: '单杆长 1 m，高度 \\(y=\\sin q\\)，要 \\(y=0.5\\)，从 \\(q_0=0\\) 起。前两步？', s: ['\\(q_1=0+0.5/\\cos0=0.5\\)', '\\(q_2=0.5+(0.5-\\sin0.5)/\\cos0.5\\)'], a: '0.5，约 0.5234 rad（真值 0.5236）' },
        scene: '2d', view,
        knobs: [{ k: 'n', label: '迭代步数', min: 0, max: 6, step: 1, val: 1 }, { type: 'chips', k: 's', label: '起点', opts: [['a', '起点甲'], ['b', '起点乙']], val: 'a' }],
        draw(g, s) {
          const tr = ikRun(STARTS[s.s]), q = tr[s.n]; base(g); goal(g, IKT);
          if (s.n > 0) L.chain(g, pts(tr[s.n - 1]), { w: 3, a: .3, c: 'gray', r: 3 });
          arm(g, q); g.text(.25, .78, `第 ${s.n} 步，误差 ${n2(nrm(sub(IKT, tip(q))) * 1000, 3)} mm`, { bold: 1, fs: 16 });
        },
        info: s => { const tr = ikRun(STARTS[s.s]); return `误差（mm）：${tr.map(q => n2(nrm(sub(IKT, tip(q))) * 1000, 2)).join(' → ')}`; }
      },
      {
        sec: 'C 用起来', title: '边走边纠偏',
        why: ['控制器周期有限，积分会累积误差。', '走完一圈回不到起点就麻烦。', '日常：闭眼走直线越走越歪｜工业现场：焊缝跟踪要用反馈'],
        q: '只按目标速度积分，手会漂吗？',
        body: '按周期 \\(\\Delta t\\) 积分 \\(\\dot{\\mathbf q}=\\mathbf J^{+}\\dot{\\mathbf x}_d\\)，每步都有线性化误差，误差会累积。加上位置反馈 \\[\\dot{\\mathbf q}=\\mathbf J^{+}\\big(\\dot{\\mathbf x}_d+K(\\mathbf x_d-\\mathbf x)\\big)\\]误差按 \\(\\dot{\\mathbf e}+K\\mathbf e\\approx0\\) 衰减。拖 \\(K\\) 和周期，让手画圆。',
        bodyS: '除了照着速度走，还要看看自己现在偏了没有，偏多少补多少。',
        one: '只积分会漂，加位置反馈 \\(K(\\mathbf x_d-\\mathbf x)\\) 拉回来。', next: '以上都在速度层。力矩层怎么做零空间？',
        ex: { q: '\\(K=5\\)、\\(\\Delta t=0.1\\) s。没有新扰动时误差每步乘多少？', s: ['\\(1-K\\Delta t\\)'], a: '0.5' },
        scene: '2d', view,
        knobs: [{ k: 'K', label: '反馈增益 K（1/s）', min: 0, max: 10, step: 1, val: 0 }, { type: 'chips', k: 'dt', label: '周期', opts: [['0.1', '100 ms'], ['0.02', '20 ms']], val: '0.1' }],
        draw(g, s, t) {
          const dt = +s.dt, tr = drift(s.K, dt), i = Math.round((t % (TP + .8)) / dt), j = Math.min(tr.length - 1, i), q = tr[j].q;
          base(g); g.path(range(61, i => circ(i * TP / 60)), { c: 'gray', w: 2, dash: true });
          g.path(tr.slice(0, j + 1).map(z => tip(z.q)), { c: 'gold', w: 3 }); arm(g, q);
          g.text(.25, .78, `本圈最大偏差 ${n2(Math.max(...tr.map(z => z.e)) * 100)} cm`, { bold: 1, fs: 17 }); g.text(.85, -.22, '灰：目标圆\n金：手尖', { c: 'mut', fs: 13 });
        },
        info: s => `K = ${s.K}，周期 ${+s.dt * 1000} ms：走完一圈时偏 <b>${n2(drift(s.K, +s.dt).at(-1).e * 100)}</b> cm`
      },
      {
        sec: 'D 力矩层', title: '用力矩扭一扭',
        why: ['力控机器人直接给力矩。', '投影错了，扭一扭会把手带走。', '日常：单手扶墙时扭腰，扶墙的手会被带动｜工业现场：人机协作时肘部顺从但手不能动'],
        q: '力矩层的零空间该怎么投影？',
        body: 'ED160028 第 10 章见过「速度层的投影直接套到力矩上会推动手」，这里往前一步，看差多少、怎么补。静止时 \\(\\ddot{\\mathbf x}=\\mathbf J\\mathbf M^{-1}\\boldsymbol\\tau\\)。要求零空间力矩不产生手加速度：\\(\\mathbf J\\mathbf M^{-1}\\boldsymbol\\tau=\\mathbf 0\\)。画面比较三种做法，力矩 \\(\\boldsymbol\\tau_0=(1,0,-1)\\) N·m：直接施加、套 \\(\\mathbf I-\\mathbf J^+\\mathbf J\\)、带质量的投影（下一步给公式）。',
        bodyS: '电机给的是力，不是速度。同样的力落到轻的关节上动得多，所以筛子必须知道谁轻谁重。',
        one: '力矩投影必须带上质量矩阵。', next: '带质量的投影长什么样？',
        ex: { q: '单任务两关节，\\(\\mathbf J=[1,1]\\)，\\(\\mathbf M=\\mathrm{diag}(2,1)\\)，\\(\\boldsymbol\\tau_0=(1,0)\\)。用 \\(\\mathbf I-\\mathbf J^+\\mathbf J\\) 后手加速度？', s: ['投影后 \\(\\boldsymbol\\tau=(0.5,-0.5)\\)', '\\(\\ddot x=\\mathbf J\\mathbf M^{-1}\\boldsymbol\\tau=0.25-0.5\\)'], a: '\\(-0.25\\)，不为零' },
        scene: '2d', view,
        knobs: [{ type: 'chips', k: 'm', label: '力矩', opts: [['raw', '直接给'], ['naive', '速度式投影'], ['dyn', '带质量投影']], val: 'naive' }],
        draw(g, s) {
          base(g); const p = arm(g, Q0);
          if (s.locked) { g.text(.25, .78, '手静止，重力已补偿', { bold: 1, fs: 16 }); return; }
          const r = handAcc(Q0, s.m); g.arrow(p[0], p[1], p[0] + r.a[0] * .12, p[1] + r.a[1] * .12, { c: 'red', w: 5 });
          g.text(.25, .78, `手加速度 ${n2(nrm(r.a))} m/s²`, { bold: 1, fs: 18 }); g.text(.85, -.22, '红：手尖加速度', { c: 'red', fs: 13 });
        },
        info: s => s.locked ? '' : `实际力矩 ${vec(handAcc(Q0, s.m).tau)} N·m，关节加速度 ${vec(handAcc(Q0, s.m).qdd)} rad/s²`
      },
      {
        sec: 'D 力矩层', title: '带质量的投影',
        g: { q: '关节正在转动，重力已经补偿。力矩给 JᵀΛa* 再加上带质量投影的零空间项。手的加速度正好等于想要的 a* 吗？', o: ['不等于，转动带来的速度项没补', '等于，带质量的投影已经管住了', '不等于，零空间项又把手推动了'], a: 0, why: '投影只保证零空间力矩不给手加速度。关节在转时还有离心力和科氏力，要在手上的力里把 μ 补上，和第 4 章一样。' },
        why: ['这条公式让手任务和姿势任务互不打扰。', '它是整身控制的基本零件。', '日常：端水的同时侧身让路｜工业现场：七轴机械臂调整肘部'],
        q: '什么样的投影让零空间力矩不给手加速度？手在动时这样够不够？',
        body: '定义<b>动力学一致的广义逆</b> \\(\\bar{\\mathbf J}=\\mathbf M^{-1}\\mathbf J^\\top\\boldsymbol\\Lambda\\)，其中 \\(\\boldsymbol\\Lambda=(\\mathbf J\\mathbf M^{-1}\\mathbf J^\\top)^{-1}\\) 是第 4 章的手上惯量。力矩写成 \\[\\boldsymbol\\tau=\\mathbf J^\\top\\mathbf F+(\\mathbf I-\\mathbf J^\\top\\bar{\\mathbf J}^\\top)\\,\\boldsymbol\\tau_0\\]第二项保证零空间力矩不给手加速度。第一项 \\(\\mathbf F=\\boldsymbol\\Lambda\\mathbf a^*+\\boldsymbol\\mu+\\mathbf p\\)，其中速度项 \\(\\boldsymbol\\mu=\\bar{\\mathbf J}^\\top\\mathbf V-\\boldsymbol\\Lambda\\dot{\\mathbf J}\\dot{\\mathbf q}\\)（第 4 章的 \\(\\mathbf J^{-\\top}\\) 换成 \\(\\bar{\\mathbf J}^\\top\\)）。拖关节速度，切换补不补 \\(\\boldsymbol\\mu\\)。',
        bodyS: '先把零空间那股力"打在手上"的部分按质量扣掉；手要走准，还得把转动甩出来的力也补上。',
        hard: '验证：\\(\\mathbf J\\mathbf M^{-1}(\\mathbf I-\\mathbf J^\\top\\bar{\\mathbf J}^\\top)=\\mathbf J\\mathbf M^{-1}-(\\mathbf J\\mathbf M^{-1}\\mathbf J^\\top)\\boldsymbol\\Lambda\\,\\mathbf J\\mathbf M^{-1}=\\mathbf 0\\)。\\(\\bar{\\mathbf J}\\) 正是 \\(\\mathbf W=\\mathbf M\\) 的加权伪逆。不补 \\(\\boldsymbol\\mu\\) 时手的加速度是 \\(\\mathbf a^*-\\boldsymbol\\Lambda^{-1}\\boldsymbol\\mu\\)。',
        one: '零空间投影带质量，手在动时还要补 μ。', next: '手、肘、避障同时要满足时，谁优先？下一章。',
        ex: { q: '\\(\\mathbf J=[1,1]\\)，\\(\\mathbf M=\\mathrm{diag}(2,1)\\)。求 \\(\\boldsymbol\\Lambda\\) 和 \\(\\bar{\\mathbf J}\\)。', s: ['\\(\\mathbf J\\mathbf M^{-1}\\mathbf J^\\top=0.5+1=1.5\\)', '\\(\\bar{\\mathbf J}=(0.5,1)\\times\\tfrac23\\)'], a: '\\(\\Lambda=2/3\\)，\\(\\bar{\\mathbf J}=(1/3,\\ 2/3)\\)' },
        scene: '2d', view,
        knobs: [{ k: 'v', label: '每个关节的速度（rad/s）', min: 0, max: 2, step: .5, val: 1 }, { type: 'chips', k: 'c', label: '补 μ 吗', opts: [['no', '不补'], ['yes', '补上']], val: 'no' }, { k: 'q2', label: '关节 2（°）', min: -90, max: 120, step: 5, val: 40 }, { k: 'q3', label: '关节 3（°）', min: -90, max: 90, step: 5, val: 30 }],
        draw(g, s) {
          const q = D([30, s.q2, s.q3]); base(g); const p = arm(g, q);
          if (s.locked) { g.text(.05, .8, '关节在转，重力已补偿', { bold: 1, fs: 16 }); return; }
          const r = moving(q, s.v, s.c === 'yes');
          if (!r) { g.text(.05, .8, '手臂伸直，Λ 不存在', { bold: 1, fs: 16 }); return; }
          g.arrow(p[0], p[1], p[0] + ASTAR[0] * .2, p[1] + ASTAR[1] * .2, { c: 'gold', w: 7 }); g.arrow(p[0], p[1], p[0] + r.a[0] * .2, p[1] + r.a[1] * .2, { c: 'green', w: 3 });
          g.text(.05, .8, `实际加速度 ${vec(r.a)}`, { bold: 1, fs: 16, c: 'green' }); g.text(.05, .69, `想要 ${vec(ASTAR)}`, { bold: 1, fs: 16, c: 'gold' });
        },
        info: s => { if (s.locked) return ''; const r = moving(D([30, s.q2, s.q3]), s.v, s.c === 'yes'); if (!r) return '手臂伸直时沿手臂方向没法加速。'; return `速度项 μ = ${vec(r.mu)} N；实际与想要相差 <b>${n2(nrm(sub(r.a, ASTAR)), 3)}</b> m/s²`; }
      }
    ],
    quiz: [
      { q: '三连杆平面臂只要求手尖位置时，零空间是几维？', o: ['零维', '一维', '二维', '三维'], a: 1, e: '关节 3 个，任务 2 个，剩 1 维。' },
      { q: '下列哪个式子保证任意 \\(\\dot{\\mathbf q}_0\\) 不影响手速？', o: ['\\((\\mathbf I-\\mathbf J^{+}\\mathbf J)\\dot{\\mathbf q}_0\\)', '\\((\\mathbf I+\\mathbf J^{+}\\mathbf J)\\dot{\\mathbf q}_0\\)', '\\(\\mathbf J^{+}\\mathbf J\\dot{\\mathbf q}_0\\)', '\\(\\mathbf J^\\top\\mathbf J\\dot{\\mathbf q}_0\\)'], a: 0, e: 'J(I − J⁺J) = 0，其余三个乘上 J 一般不为零。' },
      { q: '要让解的动能最小，加权伪逆的权重取什么？', o: ['单位矩阵', '雅可比矩阵', '质量矩阵 M', '手上惯量 Λ'], a: 2, e: '动能是 \\(\\tfrac12\\dot{\\mathbf q}^\\top\\mathbf M\\dot{\\mathbf q}\\)，所以 W = M。' },
      { q: '阻尼伪逆在奇异附近付出的代价是什么？', o: ['手速和要求有偏差', '关节速度变得无界', '零空间维数变小', '惯量矩阵不可逆'], a: 0, e: '它用跟踪误差换关节速度有界。' },
      { q: '按速度积分走轨迹时，位置反馈项起什么作用？', o: ['让关节速度更大', '把累积偏差拉回', '让零空间消失', '让雅可比变方阵'], a: 1, e: '误差按 ė + Ke ≈ 0 衰减。' },
      { q: '力矩层零空间投影为什么要用带质量的广义逆？', o: ['让计算量更小', '让重力项自动消失', '让关节速度为零', '让手不产生加速度'], a: 3, e: '加速度是 M⁻¹τ 决定的，投影必须让 JM⁻¹τ = 0。' }
    ],
    drills: [
      { q: '\\(\\mathbf J=\\begin{bmatrix}1&1&0\\\\0&1&1\\end{bmatrix}\\)，\\(\\dot{\\mathbf x}=(1,1)\\)。求最小范数解和零空间方向。', en: 'For J = [1 1 0; 0 1 1] and ẋ = (1, 1), find the minimum-norm joint velocity and a null-space direction.', s: ['\\(\\mathbf J\\mathbf J^\\top=\\begin{bmatrix}2&1\\\\1&2\\end{bmatrix}\\)，\\((\\mathbf J\\mathbf J^\\top)^{-1}\\dot{\\mathbf x}=(1/3,1/3)\\)', '左乘 \\(\\mathbf J^\\top\\)', '解 \\(\\mathbf J\\mathbf n=0\\)'], a: '\\(\\dot{\\mathbf q}=(1/3,2/3,1/3)\\)，\\(\\mathbf n=(1,-1,1)\\)' },
      { q: '单任务两关节 \\(\\mathbf J=[2,1]\\)，\\(\\mathbf W=\\mathrm{diag}(2,1)\\)，\\(\\dot x=6\\)。求加权最小解。', en: 'For J = [2, 1], weights W = diag(2, 1) and task velocity 6, find the weighted minimum-norm solution.', s: ['\\(\\mathbf W^{-1}\\mathbf J^\\top=(1,1)\\)', '\\(\\mathbf J\\mathbf W^{-1}\\mathbf J^\\top=3\\)', '\\(\\dot{\\mathbf q}=(1,1)\\times6/3\\)'], a: '\\((2,\\ 2)\\)' },
      { q: '\\(\\mathbf M=\\mathrm{diag}(1,2)\\)，\\(\\mathbf J=[1,2]\\)，\\(\\boldsymbol\\tau_0=(3,0)\\)。求动力学一致投影后的力矩，并验证手加速度为零。', en: 'With M = diag(1, 2), J = [1, 2] and τ0 = (3, 0), compute the dynamically consistent null-space torque and check that the task acceleration vanishes.', s: ['\\(\\Lambda=1/(\\mathbf J\\mathbf M^{-1}\\mathbf J^\\top)=1/3\\)，\\(\\bar{\\mathbf J}=(1/3,\\ 1/3)\\)', '\\(\\boldsymbol\\tau=\\boldsymbol\\tau_0-\\mathbf J^\\top(\\bar{\\mathbf J}^\\top\\boldsymbol\\tau_0)\\)', '\\(\\mathbf J\\mathbf M^{-1}\\boldsymbol\\tau\\)'], a: '\\(\\boldsymbol\\tau=(2,-2)\\)，手加速度 0' },
      { q: '两连杆各长 1 m，\\(\\mathbf q=(0^\\circ,90^\\circ)\\) 时手在 \\((1,1)\\)。目标 \\((1.1,1)\\)。做一步牛顿迭代，求新的关节角（弧度），再求这时手离目标多远。', en: 'A planar two-link arm with unit links is at q = (0°, 90°), hand at (1, 1). The target is (1.1, 1). Do one Newton step of inverse kinematics and give the new joint angles (rad) and the remaining position error.', s: ['\\(\\mathbf J=\\begin{bmatrix}-1&-1\\\\1&0\\end{bmatrix}\\)，\\(\\mathbf x_d-\\mathbf x=(0.1,0)\\)', '解 \\(\\mathbf J\\Delta\\mathbf q=(0.1,0)\\)：\\(\\Delta\\mathbf q=(0,-0.1)\\)', '新角 \\((0,\\ 1.4708)\\)，手在 \\((1+\\cos1.4708,\\ \\sin1.4708)=(1.0998,\\ 0.9950)\\)'], a: '\\(\\mathbf q\\approx(0,\\ 1.47)\\) rad，还差约 5.0 mm' }
    ],
    summary: [
      { t: '零空间', d: '手不动的转法', f: '\\mathbf J\\dot{\\mathbf q}=\\mathbf 0' },
      { t: '通解', d: '任务加内部运动', f: '\\dot{\\mathbf q}=\\mathbf J^{+}\\dot{\\mathbf x}+(\\mathbf I-\\mathbf J^{+}\\mathbf J)\\dot{\\mathbf q}_0' },
      { t: '阻尼伪逆', d: '奇异附近限速', f: '\\mathbf J^\\top(\\mathbf J\\mathbf J^\\top+\\lambda^2\\mathbf I)^{-1}' },
      { t: '逆运动学', d: '牛顿迭代', f: '\\mathbf q_{k+1}=\\mathbf q_k+\\mathbf J^{+}(\\mathbf x_d-f(\\mathbf q_k))' },
      { t: '力矩层', d: '投影带质量', f: '\\boldsymbol\\tau=\\mathbf J^\\top\\mathbf F+(\\mathbf I-\\mathbf J^\\top\\bar{\\mathbf J}^\\top)\\boldsymbol\\tau_0' }
    ],
    read: [
      { b: 'khatib', s: '按索引查 dynamically consistent', t: '任务与零空间在力矩层的分解' },
      { b: 'spong', s: '按索引查 inverse kinematics', t: '逆运动学和速度关系的基础' }
    ]
  });
})();
