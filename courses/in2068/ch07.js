/* IN2068 第 7 章：任务排先后 */
(function () {
  const { fmt, rad, deg, range, mul, T, inv, add, sub, scale } = LA, L = LIB_in2068, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const nrm = v => Math.hypot(...v), D = a => a.map(rad);
  const eye = n => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
  const zeros = n => Array(n).fill(0);
  /* 伪逆：秩亏时对应方向给 0 */
  const pinv = A => LA.pinv(A, 1e-7);
  /* 带一点阻尼的伪逆，只在迭代里用，免得走过头 */
  const damp = (A, lam) => mul(T(A), inv(add(mul(A, T(A)), scale(eye(A.length), lam * lam))));

  /* 三连杆（和第 6 章同一条）和四连杆 */
  const L3 = [.4, .3, .2], L4 = [.35, .3, .25, .2];
  const tip = (len, q) => L.pts(len, q)[q.length];

  /* 按先后级迭代逆运动学。levels：[{J: q=>矩阵, e: q=>还差多少}]，前面的优先 */
  const clip = (v, m) => scale(v, Math.min(1, m / (Math.max(...v.map(Math.abs)) || 1)));
  /* 第一级的修正和其余各级的步子分开限幅：低级任务步子大了，也不会拖慢第一级归零 */
  const solve = (levels, q0, iters = 500) => {
    let q = q0;
    for (let it = 0; it < iters; it++) {
      let first = zeros(q.length), rest = zeros(q.length), N = eye(q.length);
      levels.forEach((lv, i) => {
        const J = lv.J(q), A = mul(J, N), step = mul(N, mul(damp(A, .02), sub(lv.e(q), mul(J, add(first, rest)))));
        if (i) rest = add(rest, step); else first = step;
        N = sub(N, mul(pinv(A), A));
      });
      q = add(q, add(clip(first, .15), clip(rest, .03)));
    }
    return q;
  };
  /* 不分先后：两件事叠成一个方程组，一起做最小二乘 */
  const stacked = (levels, q0, iters = 200) => {
    let q = q0;
    for (let it = 0; it < iters; it++) {
      const J = [].concat(...levels.map(l => l.J(q))), e = [].concat(...levels.map(l => l.e(q)));
      const dq = mul(inv(add(mul(T(J), J), scale(eye(q.length), .0016))), mul(T(J), e));
      const m = Math.max(...dq.map(Math.abs));
      q = add(q, scale(dq, Math.min(.5, .15 / (m || 1))));
    }
    return q;
  };

  /* 第 1–3 步的两个任务：手到目标；肘（第 1 杆末端）保持高度 h */
  const HT = [.85, 0], Q3 = D([60, -40, -30]);
  const handTask = (len, t) => ({ J: q => L.jac(len, q), e: q => sub(t, tip(len, q)) });
  const elbowTask = h => ({ J: q => [L.jac(L3, q, 1)[1]], e: q => [h - L.pts(L3, q)[1][1]] });
  const cache = {};
  const two = (mode, h) => cache[mode + h] || (cache[mode + h] = (mode === 'p' ? solve : stacked)([handTask(L3, HT), elbowTask(h)], Q3));
  const errs2 = (q, h) => [nrm(sub(HT, tip(L3, q))) * 100, Math.abs(h - L.pts(L3, q)[1][1]) * 100];

  /* 四连杆的几层任务 */
  const T4 = [.55, .45], Q4 = D([70, -30, -30, -20]);
  const tasks4 = [
    handTask(L4, T4),
    { J: q => [L.jac(L4, q, 2)[0]], e: q => [.1 - L.pts(L4, q)[2][0]] },
    { J: () => [[1, 1, 1, 1]], e: q => [0 - q.reduce((a, b) => a + b, 0)] },
    { J: () => [[1, 0, 0, 0]], e: q => [rad(30) - q[0]] }
  ];
  const c4 = {};
  const run4 = n => c4[n] || (c4[n] = solve(tasks4.slice(0, n), Q4, 200));
  const err4 = q => [nrm(sub(T4, tip(L4, q))) * 100, Math.abs(.1 - L.pts(L4, q)[2][0]) * 100, Math.abs(deg(q.reduce((a, b) => a + b, 0))), Math.abs(30 - deg(q[0]))];
  const rank4 = (q, n) => { let N = eye(4); for (const lv of tasks4.slice(0, n)) { const A = mul(lv.J(q), N); N = sub(N, mul(pinv(A), A)); } return Math.round(N.reduce((s, r, i) => s + r[i], 0)); };

  /* 算法奇异：三连杆，任务 1 手的位置，任务 2 手的朝向 */
  const algQ = q2 => [rad(20), rad(q2), rad(60)];
  const projN = J => sub(eye(3), mul(pinv(J), J));
  const algRow = q2 => mul([[1, 1, 1]], projN(L.jac(L3, algQ(q2))))[0];

  const base = g => g.rect(-.07, -.1, .14, .1, { fill: 'gray', fa: .6, c: 'gray', r: 3 });
  const arm = (g, len, q, o = {}) => { const P = L.pts(len, q); L.chain(g, P, { w: o.w || 9, a: o.a, c: o.c }); g.dot(...P[q.length], { r: 8, c: 'red', ring: 'white', w: 2, a: o.a }); return P; };
  const goal = (g, p, name = '目标') => { g.dot(p[0], p[1], { r: 9, c: 'gold', hollow: true, w: 2 }); g.text(p[0] + .02, p[1] - .09, name, { c: 'gold', fs: 13 }); };
  const view = { x: [-.45, 1.25], y: [-.4, .9] };
  const hLine = (g, h) => { g.line(-.4, h, .75, h, { c: 'green', w: 2, dash: true }); g.text(-.25, h + .06, '肘要在这个高度', { c: 'green', fs: 13 }); };

  /* 大带小（一维）和平面两级 */
  const MM = { len: [.5, .45, .15, .1], m: [8, 6, .6, .3] };
  const lamOf = (J, M) => inv(mul(mul(J, inv(M)), T(J)));
  const combined = q => lamOf(L.jac(MM.len, q), L.massN(MM.len, MM.m, q));
  const microOnly = q => { const len = MM.len.slice(2), qq = [q[0] + q[1] + q[2], q[3]]; return lamOf(L.jac(len, qq), L.massN(len, MM.m.slice(2), qq)); };
  const eig2 = A => { const a = A[0][0], b = A[0][1], d = A[1][1], m = (a + d) / 2, r = Math.hypot((a - d) / 2, b), l1 = m - r, l2 = m + r; const v = Math.abs(b) < 1e-12 ? (a <= d ? [1, 0] : [0, 1]) : LA.unit([b, l1 - a]); return { l: [l1, l2], v: [v, [-v[1], v[0]]] }; };
  const ell = Lam => { const e = eig2(Lam); return range(73, i => { const a = i * PI / 36, r1 = Math.cos(a) / Math.sqrt(e.l[0]), r2 = Math.sin(a) / Math.sqrt(e.l[1]); return [r1 * e.v[0][0] + r2 * e.v[1][0], r1 * e.v[0][1] + r2 * e.v[1][1]]; }); };

  /* 大带小跟踪：目标匀速走；小手追目标，大臂把小手带回中间 */
  const track = (kc, v = .05, T_ = 6, dt = .01) => {
    let X = 0, y = 0, t = 0; const out = [{ t, X, y, xd: 0 }];
    for (let i = 0; i < Math.round(T_ / dt); i++) {
      const xd = v * t, Xd = kc * y, yd = v + 8 * (xd - X - y) - Xd;
      X += Xd * dt; y += yd * dt; t += dt; out.push({ t, X, y, xd: v * t });
    }
    return out;
  };

  RCI.chapter(7, {
    title: '任务排先后', en: 'Task Prioritization',
    intro: {
      need: '第 6 章的零空间投影和通解公式；第 4 章的手上惯量 \\(\\boldsymbol\\Lambda\\)。',
      goals: ['两件事冲突时写出分先后级的关节速度', '把公式推广到三层以上', '认出两个任务凑在一起才出现的算法奇异', '用零空间坐标重写第二级任务', '说清大臂带小手时手尖为什么"很轻"']
    },
    steps: [
      {
        sec: 'A 两件事', title: '手要够远，肘要抬高',
        g: { q: '手要伸到很远的目标，同时肘要抬到绿线高度，两件事不能同时做到。把两件事的方程叠在一起求一次最小二乘，结果会怎样？', o: ['手能到位，只有肘差一些', '手差一些，肘也差一些', '肘能到位，只有手差一些'], a: 1, why: '叠起来的做法只看误差平方和，两件事一视同仁，于是大家各让一步。机器人手里端着杯子时，这往往不能接受。' },
        why: ['机器人要手到杯子，同时肘别撞柜门。', '两个要求冲突时，得有个说法。', '日常：一手扶梯子一手够灯泡，两边都想顾｜工业现场：焊接时轨迹和姿态都有要求'],
        q: '两件事冲突时，简单叠在一起会怎样？',
        body: '任务 1：手到目标（2 个数）。任务 2：肘的高度（1 个数）。3 个关节，凑起来正好 3 个方程。但目标太远时这组方程无解。最简单的办法是叠成 \\(\\mathbf J\\dot{\\mathbf q}=\\dot{\\mathbf x}\\) 一起做最小二乘。画面是迭代到底的结果。拖肘高。',
        bodyS: '两个人同时拉一根绳子，想要的位置不同，最后停在中间，谁都不满意。',
        one: '叠在一起做，误差由两个任务分摊。', next: '怎样保证手一定到位，肘尽量做？',
        ex: { q: '一个数 \\(a\\) 要同时满足 \\(a=2\\) 和 \\(a=4\\)。最小二乘给多少？', s: ['最小化 \\((a-2)^2+(a-4)^2\\)', '导数为零：\\(4a=12\\)'], a: '\\(a=3\\)，两边各差 1' },
        scene: '2d', view,
        knobs: [{ k: 'h', label: '肘要求的高度（m）', min: .1, max: .35, step: .05, val: .3 }],
        draw(g, s) {
          base(g); goal(g, HT); hLine(g, s.h);
          if (s.locked) { arm(g, L3, Q3); return; }
          const q = two('s', s.h); arm(g, L3, q); const e = errs2(q, s.h);
          g.text(.3, .8, `手差 ${n2(e[0], 1)} cm，肘差 ${n2(e[1], 1)} cm`, { bold: 1, fs: 18 });
        },
        info: s => { if (s.locked) return ''; const e = errs2(two('s', s.h), s.h); return `叠在一起：手误差 <b>${n2(e[0], 1)}</b> cm，肘高度误差 <b>${n2(e[1], 1)}</b> cm`; }
      },
      {
        sec: 'A 两件事', title: '后来者只用剩下的',
        why: ['重要的任务一点都不能受影响。', '公式来自第 6 章：零空间里动，任务 1 看不见。', '日常：先把门按住，空出来的那只手再拿包｜工业现场：手的轨迹第一，避障第二'],
        q: '怎样写出"任务 1 绝对优先"的关节速度？',
        body: 'ED160028 第 6 章第 9 步给过这条公式，这里看它从哪来。先取任务 1 的解，再在零空间里加一份 \\(\\mathbf N_1\\mathbf u\\)：\\[\\dot{\\mathbf q}=\\mathbf J_1^{+}\\dot{\\mathbf x}_1+\\mathbf N_1\\mathbf u,\\quad\\mathbf N_1=\\mathbf I-\\mathbf J_1^{+}\\mathbf J_1\\]让任务 2 尽量好：\\[\\dot{\\mathbf q}=\\mathbf J_1^{+}\\dot{\\mathbf x}_1+(\\mathbf J_2\\mathbf N_1)^{+}\\big(\\dot{\\mathbf x}_2-\\mathbf J_2\\mathbf J_1^{+}\\dot{\\mathbf x}_1\\big)\\]拖肘高，看手的误差。',
        bodyS: '先把第一件事办妥。第二件事只能用"不打扰第一件"的那些动作去做，先扣掉第一件顺手帮到的部分。',
        hard: '代入验证：\\(\\mathbf J_1(\\mathbf J_2\\mathbf N_1)^{+}=\\mathbf 0\\)，因为 \\((\\mathbf J_2\\mathbf N_1)^{+}\\) 的列都落在 \\(\\mathbf N_1\\) 的值域里，而 \\(\\mathbf J_1\\mathbf N_1=\\mathbf 0\\)。',
        one: '任务 2 只在任务 1 的零空间里做。', next: '做不到的时候，到底谁让步？',
        ex: { q: '\\(\\mathbf J_1=[1,1,1]\\)，\\(\\dot x_1=3\\)；\\(\\mathbf J_2=[1,0,0]\\)，\\(\\dot x_2=2\\)。求 \\(\\dot{\\mathbf q}\\)。', s: ['\\(\\mathbf J_1^{+}\\dot x_1=(1,1,1)\\)', '\\(\\mathbf J_2\\mathbf N_1=(2/3,-1/3,-1/3)\\)，它的伪逆 \\((1,-0.5,-0.5)^\\top\\)', '剩下要补 \\(2-1=1\\)'], a: '\\((2,\\ 0.5,\\ 0.5)\\)' },
        scene: '2d', view,
        knobs: [{ k: 'h', label: '肘要求的高度（m）', min: .1, max: .35, step: .05, val: .3 }],
        draw(g, s) {
          base(g); goal(g, HT); hLine(g, s.h); const q = two('p', s.h); arm(g, L3, q); const e = errs2(q, s.h);
          g.text(.3, .8, `手差 ${n2(e[0], 1)} cm，肘差 ${n2(e[1], 1)} cm`, { bold: 1, fs: 18 });
        },
        info: s => { const e = errs2(two('p', s.h), s.h); return `分先后：手误差 <b>${n2(e[0], 1)}</b> cm，肘高度误差 <b>${n2(e[1], 1)}</b> cm`; }
      },
      {
        sec: 'A 两件事', title: '换着看两种做法',
        why: ['让步的方式要看得见。', '考试常问"叠起来"和"分级"的区别。', '日常：预算不够时房租先交，娱乐再砍｜工业现场：安全任务排最前'],
        q: '同一组冲突，两种做法各牺牲谁？',
        body: '切换做法，拖肘高。分级做法里手的误差一直接近零，冲突全由肘承担；叠起来的做法两边分摊。哪个更好取决于任务谁重要，公式本身不替你决定。',
        bodyS: '把"谁更重要"说清楚，算法才知道该让谁吃亏。',
        one: '分级把冲突全部丢给低优先级。', next: '任务超过两件怎么办？',
        ex: { q: '优先满足 \\(a+b=2\\)，其次 \\(a=3\\)。结果？', s: ['第一级：\\(a+b=2\\) 一条线', '第二级在线上取 \\(a=3\\)，则 \\(b=-1\\)'], a: '\\((3,-1)\\)，两级都满足，没有冲突' },
        scene: '2d', view,
        knobs: [{ type: 'chips', k: 'm', label: '做法', opts: [['p', '分先后'], ['s', '叠一起']], val: 'p' }, { k: 'h', label: '肘要求的高度（m）', min: .1, max: .35, step: .05, val: .3 }],
        draw(g, s) {
          base(g); goal(g, HT); hLine(g, s.h); arm(g, L3, two(s.m === 'p' ? 's' : 'p', s.h), { a: .2, c: 'gray' }); const q = two(s.m, s.h); arm(g, L3, q); const e = errs2(q, s.h);
          g.text(.3, .8, `手差 ${n2(e[0], 1)} cm，肘差 ${n2(e[1], 1)} cm`, { bold: 1, fs: 18 }); g.text(.95, -.3, '灰：另一种做法', { c: 'mut', fs: 13 });
        },
        info: s => { const a = errs2(two('p', s.h), s.h), b = errs2(two('s', s.h), s.h); return `分先后：手 ${n2(a[0], 1)} / 肘 ${n2(a[1], 1)} cm；叠一起：手 ${n2(b[0], 1)} / 肘 ${n2(b[1], 1)} cm`; }
      },
      {
        sec: 'B 多层', title: '一层套一层',
        why: ['真机器人常有四五层任务。', '公式要能一层层递推。', '日常：安排一天：上课、吃饭、锻炼，先后固定｜工业现场：平衡、手、视线、姿势逐级'],
        q: '三层、四层怎么写？',
        body: '从 \\(\\dot{\\mathbf q}_0=\\mathbf 0,\\ \\mathbf N_0=\\mathbf I\\) 起，每层 \\(\\mathbf A_k=\\mathbf J_k\\mathbf N_{k-1}\\)：\\[\\begin{aligned}\\dot{\\mathbf q}_k&=\\dot{\\mathbf q}_{k-1}+\\mathbf A_k^{+}(\\dot{\\mathbf x}_k-\\mathbf J_k\\dot{\\mathbf q}_{k-1})\\\\ \\mathbf N_k&=\\mathbf N_{k-1}-\\mathbf A_k^{+}\\mathbf A_k\\end{aligned}\\]画面是四连杆，三层：手到位、第 3 个关节的横坐标、手的朝向水平。拖层数。',
        bodyS: '每加一层，都在前面所有层"剩下的自由"里做事。自由越用越少。',
        one: '递推：新任务投到之前所有任务的零空间。', next: '自由用完了，再加一层会怎样？',
        ex: { q: '7 个关节，第 1 层是位置和朝向（6 个数），第 2 层肘的摆角（1 个数）。第 2 层之后零空间几维？', s: ['\\(7-6-1\\)'], a: '0 维' },
        scene: '2d', view,
        knobs: [{ k: 'n', label: '做到第几层', min: 1, max: 3, step: 1, val: 1 }],
        draw(g, s) {
          base(g); goal(g, T4); g.line(.1, -.3, .1, .8, { c: 'green', w: 1, dash: true }); const q = run4(s.n); arm(g, L4, q); const P = L.pts(L4, q); g.dot(...P[2], { r: 6, c: 'green' });
          const e = err4(q); g.text(.3, .83, `手 ${n2(e[0], 1)} cm　第 3 关节横向 ${n2(e[1], 1)} cm　朝向 ${n2(e[2], 1)}°`, { bold: 1, fs: 15 });
        },
        info: s => `做到第 ${s.n} 层后，还剩 <b>${rank4(run4(s.n), s.n)}</b> 个自由度`
      },
      {
        sec: 'B 多层', title: '再塞第四件事',
        g: { q: '四个关节：第 1 层手的位置用 2 个数，第 2 层第 3 关节的横坐标用 1 个，第 3 层手的朝向用 1 个。再加第 4 层"关节 1 转到 30°"。它能起作用吗？', o: ['能起作用，只是见效慢一些', '能起作用，还会挤掉第三层', '使不上劲，自由度已经用完'], a: 2, why: '2 + 1 + 1 = 4，零空间已经是零维。第 4 层在零空间里什么也改不了，只能眼看着误差留在那里。' },
        why: ['想让机器人顾的事越来越多。', '写控制器时心里要有一本账。', '日常：一天排得很紧，又来一件事｜工业现场：七轴臂再加姿态要求'],
        q: '零空间用完后，低层任务还有用吗？',
        body: '每层吃掉 \\(\\mathrm{rank}(\\mathbf J_k\\mathbf N_{k-1})\\) 个自由度。\\(\\mathrm{rank}\\) 加起来等于关节数时，\\(\\mathbf N_k=\\mathbf 0\\)，后面的任务拿不到任何动作。画面算到第 4 层。',
        bodyS: '把所有自由都分光了，后面来的任务再重要也没有位置。',
        one: '自由度分完，后面的层全部失效。', next: '自由度够，一定做得好吗？',
        ex: { q: '6 关节臂，第 1 层位置（3 个数），第 2 层朝向（3 个数）。第 3 层还能做吗？', s: ['\\(6-3-3=0\\)'], a: '不能' },
        scene: '2d', view,
        draw(g, s) {
          base(g); goal(g, T4); const q = run4(s.locked ? 3 : 4); arm(g, L4, q);
          if (s.locked) { g.text(.3, .83, '三层已经做完，再加一层', { bold: 1, fs: 16 }); return; }
          const e = err4(q); g.text(.3, .83, `第 4 层：关节 1 仍差 ${n2(e[3], 1)}°`, { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : `零空间维数 ${rank4(run4(3), 3)}；前三层误差仍是手 ${n2(err4(run4(4))[0], 1)} cm、朝向 ${n2(err4(run4(4))[2], 1)}°`
      },
      {
        sec: 'B 多层', title: '两个任务凑一起',
        g: { q: '三连杆：第 1 层手的位置，第 2 层手的朝向。两个任务各自的雅可比都满秩。让关节 2 完全伸直，会出问题吗？', o: ['会，朝向任务在零空间里使不上劲', '不会，两个任务各自都没有奇异', '会，手的位置任务先失去满秩'], a: 0, why: '关节 2 伸直时前三个关节轴心在一条直线上，朝向任务需要的动作全都会带动手的位置，J₂N₁ 变成零。' },
        why: ['两个任务各自查过没问题，放在一起呢？', '上线前要想清楚这一点。', '日常：两个安排放在同一时间｜工业现场：给轨迹加姿态约束'],
        q: '两个任务合起来还会有新的奇异吗？',
        body: '低层任务实际能用的是 \\(\\mathbf J_2\\mathbf N_1\\)。即使 \\(\\mathbf J_1,\\mathbf J_2\\) 各自满秩，它们的行也可能"重合"，使 \\(\\mathbf J_2\\mathbf N_1=\\mathbf 0\\)，这叫<b>算法奇异</b>。三连杆里任务 2 的 \\(\\mathbf J_2=[1,1,1]\\)。当前三个关节轴心共线时，它落进 \\(\\mathbf J_1\\) 的行里。拖关节 2。',
        bodyS: '本来还有一点余地，偏偏这个姿势下，第二件事想要的动作正好被第一件事占着。越靠近这个姿势，办同样一点事，关节就得转得越猛。',
        hard: '\\(\\mathbf J_2\\mathbf N_1\\) 的长度趋于零时，\\((\\mathbf J_2\\mathbf N_1)^{+}\\) 按它的倒数放大。实际控制里对 \\(\\mathbf A_k\\) 用阻尼伪逆。',
        one: '算法奇异：J₂N₁ 掉秩，单看任务看不出。', next: '有没有别的写法让第二层更清楚？',
        ex: { q: '\\(\\mathbf J_1=[1,1]\\)，\\(\\mathbf J_2=[2,2]\\)。\\(\\mathbf J_2\\mathbf N_1\\)？', s: ['\\(\\mathbf N_1=\\tfrac12\\begin{bmatrix}1&-1\\\\-1&1\\end{bmatrix}\\)', '\\([2,2]\\mathbf N_1=[0,0]\\)'], a: '零向量：任务 2 完全使不上劲' },
        scene: '2d', view,
        knobs: [{ k: 'q2', label: '关节 2（°）', min: -60, max: 60, step: 5, val: 30 }],
        draw(g, s) {
          const q = s.locked ? algQ(30) : algQ(s.q2); base(g); arm(g, L3, q); const P = L.pts(L3, q);
          if (s.locked) { g.text(.3, .8, '手位置 + 手朝向', { bold: 1, fs: 18 }); return; }
          const w = nrm(algRow(s.q2)); g.line(...P[0], ...P[2], { c: 'gold', w: 2, dash: true });
          g.text(.3, .83, w < 1e-6 ? '朝向任务使不上劲' : `关节速度放大倍数 1 / |J₂N₁| = ${n2(1 / w, 1)}`, { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : `|J₂N₁| = <b>${n2(nrm(algRow(s.q2)), 3)}</b>（0 表示算法奇异）`
      },
      {
        sec: 'C 另一种写法', title: '换成零空间里的坐标',
        why: ['投影写法里未知数比自由度多。', '直接用零空间里的几个数更省、更清楚。', '日常：只记"还能动哪几样"，不必每次全列一遍｜工业现场：宏微系统控制常这么写'],
        q: '零空间只有一维，能不能只解一个数？',
        body: '取零空间的一组基排成 \\(\\mathbf Z\\)（\\(\\mathbf J_1\\mathbf Z=\\mathbf 0\\)），写 \\(\\dot{\\mathbf q}=\\mathbf J_1^{+}\\dot{\\mathbf x}_1+\\mathbf Z\\,\\mathbf u\\)。任务 2 变成关于 \\(\\mathbf u\\) 的小方程：\\[\\mathbf u=(\\mathbf J_2\\mathbf Z)^{+}(\\dot{\\mathbf x}_2-\\mathbf J_2\\mathbf J_1^{+}\\dot{\\mathbf x}_1)\\]\\(\\mathbf u\\) 就是<b>零空间坐标</b>。在笛卡尔坐标里写的任务和这种写法给出同一个答案。拖手速方向。',
        bodyS: '不在整个关节空间里打转，只在"剩下的那条小路"上决定走多远。',
        hard: '\\(\\mathbf Z\\) 的列不唯一，换一组基，\\(\\mathbf u\\) 会变，\\(\\mathbf Z\\mathbf u\\) 不变。',
        one: '零空间坐标：\\(\\dot{\\mathbf q}=\\mathbf J_1^{+}\\dot{\\mathbf x}_1+\\mathbf Z\\mathbf u\\)。', next: '每一层其实都是一个最小二乘问题。',
        ex: { q: '\\(\\mathbf J_1=[1,1,0]\\)。写一个 \\(\\mathbf Z\\)。', s: ['解 \\(z_1+z_2=0\\)', '\\(z_3\\) 自由'], a: '列取 \\((1,-1,0)\\) 和 \\((0,0,1)\\)' },
        scene: '2d', view,
        knobs: [{ k: 'ang', label: '手速方向（°）', min: 0, max: 360, step: 15, val: 180 }, { k: 'w', label: '朝向要转多快（rad/s）', min: -1, max: 1, step: .5, val: .5 }],
        draw(g, s) {
          const q = algQ(40), J = L.jac(L3, q), x1 = [.2 * Math.cos(rad(s.ang)), .2 * Math.sin(rad(s.ang))], J2 = [[1, 1, 1]];
          const Z = LA.unit(LA.cross(J[0], J[1])), q1 = mul(pinv(J), x1), u = (s.w - mul(J2, q1)[0]) / mul(J2, Z)[0], qd = add(q1, scale(Z, u));
          base(g); const P = arm(g, L3, q); g.arrow(P[3][0], P[3][1], P[3][0] + x1[0], P[3][1] + x1[1], { c: 'gold', w: 4 });
          g.text(.3, .83, `零空间坐标 u = ${n2(u)}`, { bold: 1, fs: 18 }); g.text(.95, -.3, '金：要求的手速', { c: 'gold', fs: 13 });
        },
        info: s => {
          const q = algQ(40), J = L.jac(L3, q), x1 = [.2 * Math.cos(rad(s.ang)), .2 * Math.sin(rad(s.ang))], J2 = [[1, 1, 1]];
          const Z = LA.unit(LA.cross(J[0], J[1])), q1 = mul(pinv(J), x1), u = (s.w - mul(J2, q1)[0]) / mul(J2, Z)[0], qd = add(q1, scale(Z, u));
          const A = mul(J2, projN(J)), qd2 = add(q1, mul(pinv(A), sub([s.w], mul(J2, q1))));
          return `零空间写法 ${vec(qd, 3)}<br>投影写法 ${vec(qd2, 3)} rad/s`;
        }
      },
      {
        sec: 'C 另一种写法', title: '一层就是一次优化',
        why: ['有"不许超过"的限制时，伪逆公式写不出来。', '要改成优化问题，用现成求解器。', '日常：先保证不超预算，再挑最喜欢的｜工业现场：整身控制器用分级二次规划'],
        q: '分级能不能理解成一层层优化？',
        body: '第 1 层：\\(\\min\\lVert\\mathbf J_1\\dot{\\mathbf q}-\\dot{\\mathbf x}_1\\rVert^2\\)。第 2 层：在第 1 层全部最优解里再 \\(\\min\\lVert\\mathbf J_2\\dot{\\mathbf q}-\\dot{\\mathbf x}_2\\rVert^2\\)。画面用两个未知数 \\((a,b)\\)：第 1 层是直线 \\(a+2b=2\\)，第 2 层想靠近蓝点。再加不等式 \\(a\\le a_{max}\\)，解就得在这条线上、限制之内找。这类问题叫<b>二次规划</b>。拖蓝点和限制。',
        bodyS: '第一层画出一条"合格线"，第二层在线上找离心愿最近的点；再画一堵墙，墙外的点不许选。',
        one: '分级 = 依次做带约束的最小二乘。', next: '换一个场景：大臂末端装一只小手。',
        ex: { q: '第 1 层 \\(a+b=2\\)，第 2 层想要 \\((2,2)\\)。最近点？', s: ['沿法线 \\((1,1)\\) 投影', '\\((2,2)-\\tfrac{2+2-2}{2}(1,1)\\)'], a: '\\((1,1)\\)' },
        scene: '2d', view: { x: [-2.6, 3.4], y: [-1.6, 2.8] },
        knobs: [{ k: 'am', label: '限制 a 最大', min: -1, max: 3, step: .25, val: 3 }],
        init(s) { s.p = [2, 1.5]; },
        drag: '拖蓝点换第 2 层的心愿',
        draw(g, s) {
          g.axes({ xl: 'a', yl: 'b', xt: [-2, -1, 1, 2, 3], yt: [-1, 1, 2], at: [0, 0] });
          g.clip(() => g.line(-3, 2.5, 4, -1, { c: 'gold', w: 3 }));
          g.line(s.am, -1.5, s.am, 2.7, { c: 'red', w: 2, dash: true }); g.text(s.am, 2.6, 'a 最大', { c: 'red', fs: 13 });
          const p = s.p, k = (p[0] + 2 * p[1] - 2) / 5; let a = p[0] - k, b = p[1] - 2 * k; const hit = a > s.am; if (hit) { a = s.am; b = (2 - a) / 2; }
          g.line(...p, a, b, { c: 'mut', w: 1, dash: true }); g.dot(a, b, { r: 8, c: 'green', ring: 'white', w: 2 });
          g.handle('p', s.p, { min: [-2.2, -1.2], max: [3, 2.4] });
          g.text(2.2, -1.3, `解 (${n2(a)}, ${n2(b)})${hit ? '，被限制挡住' : ''}`, { bold: 1, fs: 16 });
        },
        info: s => { const p = s.p, k = (p[0] + 2 * p[1] - 2) / 5; let a = p[0] - k, b = p[1] - 2 * k; if (a > s.am) { a = s.am; b = (2 - a) / 2; } return `解 ${vec([a, b])}：a + 2b = ${n2(a + 2 * b)}`; }
      },
      {
        sec: 'D 大带小', title: '手尖有多沉',
        g: { q: '重 40 kg 的大滑台上装着一个 1 kg 的小滑块，两者都能左右动。所有接触面都没有摩擦。在小滑块上轻推一下，它感觉有多重？', o: ['约 41 kg，两者质量相加', '约 40 kg，以大滑台为主', '约 1 kg，只有小滑块'], a: 2, why: '推小滑块时，它先自己滑开，大滑台不必跟着动，所以手尖感受到的就只是 1 kg。这正是"大臂带小手"的好处。' },
        why: ['大臂够得远但又重又慢。', '末端再装一级小的，推它时感觉如何？', '日常：坐在行驶的车里推一本书｜工业现场：大型机械臂末端的微动平台'],
        q: '两级叠起来，手尖的惯量由谁决定？',
        body: '大滑台质量 \\(M\\)，位置 \\(X\\)；小滑块质量 \\(m\\)，相对大滑台位置 \\(y\\)。手尖 \\(x=X+y\\)。动能 \\(\\tfrac12M\\dot X^2+\\tfrac12m(\\dot X+\\dot y)^2\\)。按第 4 章，\\(\\Lambda^{-1}=\\mathbf J\\mathbf M_{关节}^{-1}\\mathbf J^\\top\\)，\\(\\mathbf J=[1,1]\\)，算出 \\(\\Lambda=m\\)，和 \\(M\\) 无关。拖两个质量。',
        bodyS: '你用指尖轻敲桌面，感觉到的重量是指头的，不是整条手臂的。',
        hard: '\\(\\mathbf M=\\begin{bmatrix}M+m&m\\\\m&m\\end{bmatrix}\\)，\\(\\mathbf J\\mathbf M^{-1}\\mathbf J^\\top=1/m\\)。',
        one: '一维串联：手尖惯量 = 小滑块质量。', next: '平面里两级手臂也是这样吗？',
        ex: { q: '\\(M=10\\) kg，\\(m=2\\) kg。在手尖上给加速度 \\(3\\) m/s² 要多大力？', s: ['\\(F=\\Lambda\\ddot x\\)，\\(\\Lambda=2\\) kg'], a: '6 N' },
        scene: '2d', view: { x: [-.5, 1.7], y: [-.35, .9] },
        knobs: [{ k: 'M', label: '大滑台质量（kg）', min: 10, max: 80, step: 10, val: 40 }, { k: 'm', label: '小滑块质量（kg）', min: .5, max: 3, step: .5, val: 1 }],
        draw(g, s, t) {
          const y = s.locked ? .05 : .05 + .12 * Math.sin(t * 2), X = .25;
          g.line(-.4, -.02, 1.5, -.02, { c: 'mut', w: 3 }); g.rect(X, 0, .7, .22, { fill: 'gray', fa: .5, c: 'gray', r: 4 }); g.text(X + .35, .11, `大 ${s.M} kg`, { bold: 1, fs: 15 });
          g.rect(X + .5 + y, .22, .16, .14, { fill: 'blue', fa: .8, c: 'blue', r: 3 }); g.text(X + .58 + y, .43, `小 ${n2(s.m, 1)} kg`, { fs: 13 }); g.arrow(X + .66 + y, .29, X + .9 + y, .29, { c: 'gold', w: 4 });
          if (!s.locked) g.text(.55, .75, `手尖惯量 Λ = ${n2(inv([[1 / s.m]])[0][0], 2)} kg`, { bold: 1, fs: 18 });
        },
        info: s => { if (s.locked) return ''; const M = [[s.M + s.m, s.m], [s.m, s.m]], L_ = lamOf([[1, 1]], M); return `由两级惯量矩阵算出 Λ = <b>${n2(L_[0][0], 3)}</b> kg，大滑台改多重都不变`; }
      },
      {
        sec: 'D 大带小', title: '两级手臂也轻',
        why: ['转动关节没有滑台那么简单。', '但有一个结论仍然成立。', '日常：伸直胳膊写字，还是手指在动最轻快｜工业现场：宏微结构的力控带宽更高'],
        q: '平面里两级手臂，手尖会比小手单独时更沉吗？',
        body: '不会。手尖以速度 \\(\\mathbf v\\) 运动时，\\(\\tfrac12\\mathbf v^\\top\\boldsymbol\\Lambda\\mathbf v\\) 是"能让手尖有速度 \\(\\mathbf v\\) 的所有关节速度"里最小的动能。"大臂不动、只动小手"是其中一种走法。所以最小值不会超过它：\\[\\mathbf v^\\top\\boldsymbol\\Lambda_{全}\\mathbf v\\le\\mathbf v^\\top\\boldsymbol\\Lambda_{小}\\mathbf v\\]画面两条椭圆是同样 0.5 J 动能能达到的手速，整体的总包住小手的（可能重合：这个例子里小手肘角 90° 时两条一样大）。拖角度。',
        bodyS: '多了一个帮手，最省力的办法只会更好，不会更差。',
        hard: '要求小手本身能做出任意平面速度（不在它自己的奇异姿势上）。',
        one: '整体的手上惯量不超过小手单独的。', next: '两级怎样分工控制？',
        ex: { q: '整体 \\(\\boldsymbol\\Lambda_{全}=\\mathrm{diag}(0.5,0.6)\\)，小手单独 \\(\\mathrm{diag}(0.9,0.6)\\)。哪个方向整体更轻？', s: ['比较对角元'], a: '水平方向：0.5 < 0.9；竖直方向一样' },
        scene: '2d', view: { x: [-.5, 1.6], y: [-.55, 1.3] },
        knobs: [{ k: 'a', label: '大臂肘角（°）', min: 20, max: 140, step: 10, val: 70 }, { k: 'b', label: '小手肘角（°）', min: 30, max: 150, step: 10, val: 30 }],
        draw(g, s) {
          const q = D([30, s.a, -60, s.b]), P = L.pts(MM.len, q); base(g); L.chain(g, P.slice(0, 3), { w: 11 }); L.chain(g, P.slice(2), { w: 5, c: 'green' }); const e = P[4]; g.dot(...e, { r: 6, c: 'red' });
          const A = combined(q), B = microOnly(q), k = .32, O = [1.05, .3];
          g.path(ell(A).map(p => add(O, scale(p, k))), { c: 'purple', w: 3 }); g.path(ell(B).map(p => add(O, scale(p, k))), { c: 'gold', w: 3 }); g.dot(...O, { r: 4, c: 'red' });
          g.text(.5, 1.2, `整体 ${n2(eig2(A).l[0])}～${n2(eig2(A).l[1])} kg　小手单独 ${n2(eig2(B).l[0])}～${n2(eig2(B).l[1])} kg`, { bold: 1, fs: 15 }); g.text(1.05, -.15, '手尖速度椭圆\n紫：整体　金：小手单独', { c: 'mut', fs: 13 });
        },
        info: s => { const q = D([30, s.a, -60, s.b]), e = eig2(sub(microOnly(q), combined(q))); return `"小手的矩阵减整体的矩阵"两个特征值 <b>${n2(Math.max(0, e.l[0]), 3)}</b>、${n2(e.l[1], 3)}：都不小于零，就是说哪个手速方向上都有 \\(\\mathbf v^\\top\\boldsymbol\\Lambda_{全}\\mathbf v\\le\\mathbf v^\\top\\boldsymbol\\Lambda_{小}\\mathbf v\\)`; }
      },
      {
        sec: 'D 大带小', title: '小手追，大臂跟',
        why: ['小手行程有限，走到头就没用了。', '大臂要在背后把小手带回中间。', '日常：手指够不到时挪动整只手｜工业现场：微动台行程几厘米，靠大臂补'],
        q: '两级各干什么？',
        body: '小手负责快速追目标：\\(\\dot y=\\dot x_d+K(x_d-x)-\\dot X\\)。大臂慢慢把小手拉回中位：\\(\\dot X=k_c\\,y\\)。这就是"主任务（手尖）加零空间里的次任务（小手回中）"。画面一维仿真：目标以 5 cm/s 走。拖 \\(k_c\\)。',
        bodyS: '小手先冲上去盯住目标，大臂在后面不紧不慢地跟，让小手别被拉到极限。',
        hard: '\\(y\\) 的稳态值是 \\(v/k_c\\)：\\(\\dot y=0\\) 时 \\(\\dot X=v=k_c y\\)。小手行程要大于它。',
        one: '小手管精度，大臂管行程，回中在零空间里做。', next: '知道怎么分任务了。下一章：手指怎样抓住东西。',
        ex: { q: '目标速度 \\(0.1\\) m/s，小手行程 \\(\\pm2\\) cm。\\(k_c\\) 至少多大？', s: ['稳态 \\(y=v/k_c\\le0.02\\)'], a: '\\(k_c\\ge5\\) s⁻¹' },
        scene: '2d', view: { x: [-1, 7], y: [-14, 40], free: true },
        knobs: [{ k: 'kc', label: '回中增益 \\(k_c\\)', min: .5, max: 5, step: .5, val: 1 }],
        draw(g, s) {
          const tr = track(s.kc);
          g.axes({ xl: 't (s)', yl: 'cm', xt: [1, 2, 3, 4, 5, 6], yt: [-10, 10, 20, 30], at: [0, 0] });
          g.path(tr.filter((_, i) => i % 5 === 0).map(z => [z.t, z.xd * 100]), { c: 'gray', w: 6, a: .4 });
          g.path(tr.filter((_, i) => i % 5 === 0).map(z => [z.t, (z.X + z.y) * 100]), { c: 'gold', w: 2 });
          g.path(tr.filter((_, i) => i % 5 === 0).map(z => [z.t, z.y * 100]), { c: 'blue', w: 3 });
          g.path(tr.filter((_, i) => i % 5 === 0).map(z => [z.t, z.X * 100]), { c: 'purple', w: 3 });
          g.text(2, 36, '灰：目标　金：手尖\n蓝：小手偏移　紫：大臂', { c: 'mut', fs: 13 });
        },
        info: s => { const z = track(s.kc).at(-1); return `6 s 时小手偏移 <b>${n2(z.y * 100)}</b> cm，理论稳态 v/k<sub>c</sub> = ${n2(5 / s.kc)} cm`; }
      }
    ],
    quiz: [
      { q: '分级任务里，低优先级的关节速度被投到哪里？', o: ['高级任务雅可比的行空间', '关节惯量矩阵的零空间', '高级任务雅可比的零空间', '手上惯量矩阵的零空间'], a: 2, e: '在零空间里动，高级任务的速度不受影响。' },
      { q: '两任务冲突时，叠起来做最小二乘和分级做的区别是什么？', o: ['分级只让低级任务让步', '分级让两者平分误差', '叠起来只让高级让步', '两者结果总是相同'], a: 0, e: '分级保证高级任务不受影响；叠起来两边分摊。' },
      { q: '什么叫算法奇异？', o: ['高级任务雅可比掉秩', '关节达到机械限位', '惯量矩阵不可逆', '低级任务投影后掉秩'], a: 3, e: 'J₂N₁ 掉秩，单看 J₁、J₂ 不一定看得出。' },
      { q: '四关节臂的三层任务用掉 2、1、1 个自由度，第四层会怎样？', o: ['照样完成', '使第三层失败', '使第一层出误差', '拿不到任何动作'], a: 3, e: '零空间已经是零维。' },
      { q: '一维大滑台带小滑块，在小滑块上感到的惯量是多少？', o: ['两者质量之和', '小滑块自己的质量', '大滑台的质量', '两者质量的平均'], a: 1, e: '推小滑块时它先滑开，大滑台不动。' },
      { q: '为什么整体手上惯量不超过小手单独的？', o: ['小手单独动是一种可选走法', '因为大臂总质量更小', '重力在大臂上抵消了', '小手的关节速度总更小'], a: 0, e: 'Λ 对应最小动能，"大臂不动"是一种走法，最小值不会超过它。' }
    ],
    drills: [
      { q: '\\(\\mathbf J_1=[0,1,1]\\)，\\(\\dot x_1=4\\)；\\(\\mathbf J_2=[1,1,0]\\)，\\(\\dot x_2=1\\)。分级求 \\(\\dot{\\mathbf q}\\)。', en: 'With J1 = [0, 1, 1], ẋ1 = 4 (higher priority) and J2 = [1, 1, 0], ẋ2 = 1, compute the prioritised joint velocity.', s: ['\\(\\mathbf J_1^{+}\\dot x_1=(0,2,2)\\)', '\\(\\mathbf J_2\\mathbf N_1=(1,0.5,-0.5)\\)，长度平方 1.5', '残差 \\(1-2=-1\\)', '\\(\\dot{\\mathbf q}=(0,2,2)-\\tfrac{1}{1.5}(1,0.5,-0.5)\\)'], a: '\\((-2/3,\\ 5/3,\\ 7/3)\\)' },
      { q: '\\(\\mathbf J_1=\\begin{bmatrix}1&1&0\\\\0&0&1\\end{bmatrix}\\)，\\(\\dot{\\mathbf x}_1=(2,1)\\)；\\(\\mathbf J_2=[1,0,1]\\)，\\(\\dot x_2=5\\)。用零空间坐标求解。', en: 'With J1 = [1 1 0; 0 0 1], ẋ1 = (2, 1) and J2 = [1, 0, 1], ẋ2 = 5, solve using a null-space coordinate.', s: ['特解 \\((1,1,1)\\)，\\(\\mathbf Z=(1,-1,0)^\\top\\)', '\\(\\mathbf J_2\\mathbf Z=1\\)，剩下要补 \\(5-2=3\\)', '\\(\\dot{\\mathbf q}=(1,1,1)+3\\,(1,-1,0)\\)'], a: '\\(u=3\\)，\\(\\dot{\\mathbf q}=(4,-2,1)\\)' },
      { q: '\\(\\mathbf J_1=\\begin{bmatrix}1&1&1\\\\2&1&0\\end{bmatrix}\\)，\\(\\mathbf J_2=[1,0,-1]\\)。判断任务 2 还能不能独立指定。', en: 'Given J1 = [1 1 1; 2 1 0] and J2 = [1, 0, −1], decide whether the second task can still be commanded independently.', s: ['看 \\(\\mathbf J_2\\) 是否落在 \\(\\mathbf J_1\\) 的行里', '\\(\\mathbf J_2=\\text{第二行}-\\text{第一行}\\)', '所以 \\(\\mathbf J_2\\mathbf N_1=\\mathbf 0\\)'], a: '不能：\\(\\dot x_2\\) 被任务 1 定死，算法奇异' }
    ],
    summary: [
      { t: '两级公式', d: '低级投到高级零空间', f: '\\dot{\\mathbf q}=\\mathbf J_1^{+}\\dot{\\mathbf x}_1+(\\mathbf J_2\\mathbf N_1)^{+}(\\dot{\\mathbf x}_2-\\mathbf J_2\\mathbf J_1^{+}\\dot{\\mathbf x}_1)' },
      { t: '递推', d: '零空间越用越小', f: '\\mathbf N_k=\\mathbf N_{k-1}-\\mathbf A_k^{+}\\mathbf A_k' },
      { t: '算法奇异', d: '投影后的雅可比掉秩', f: '\\mathrm{rank}(\\mathbf J_2\\mathbf N_1)' },
      { t: '零空间坐标', d: '只解剩下的几个数', f: '\\dot{\\mathbf q}=\\mathbf J_1^{+}\\dot{\\mathbf x}_1+\\mathbf Z\\mathbf u' },
      { t: '大带小', d: '整体手上惯量不超过小手', f: '\\boldsymbol\\Lambda_{全}\\preceq\\boldsymbol\\Lambda_{小}' }
    ],
    read: [
      { b: 'khatib', s: '按索引查 macro/mini、task prioritization', t: '任务分级与大臂带小手的原始论述' },
      { b: 'spong', s: '按索引查 redundancy', t: '冗余臂的速度层分解' }
    ]
  });
})();
