/* IN2068 第 5 章：手上的控制（任务坐标里的两种控制器） */
(function () {
  const { fmt, rad, range, mul, T, inv, add, sub, scale } = LA, L = LIB_in2068, R = String.raw;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const Q0 = [0, rad(90)], X0 = L.tip(Q0), DT = 1 / 500;

  /* 仿真一台两连杆手臂。o.mode: 'ct'（抵消模型）或 'spring'（弹簧阻尼 + 重力补偿）
     o.real 是真实手臂的质量，控制器永远按 L.A2 计算。 */
  const cache = {};
  const sim = (o, tEnd = 1.2, dt = DT) => {
    const key = JSON.stringify([o, tEnd, dt]);
    if (cache[key]) return cache[key];
    const real = o.real || L.A2, kp = o.kp ?? 100, kd = o.kd ?? 20, xd = o.xd, fx = o.fext || [0, 0];
    const ctrl = (q, qd) => {
      const J = L.J2(q), x = L.tip(q), v = mul(J, qd), e = sub(xd, x), a = sub(scale(e, kp), scale(v, kd));
      const tk = L.task(q, qd);
      const F = o.mode === 'spring' ? add(a, tk.p) : add(add(mul(tk.Lam, a), tk.mu), tk.p);
      return mul(T(J), F);
    };
    const f = z => {
      const q = [z[0], z[1]], qd = [z[2], z[3]], tau = add(ctrl(q, qd), mul(T(L.J2(q)), fx));
      const acc = LA.solve(L.M2(q, real), sub(tau, add(L.V2(q, qd, real), L.G2(q, real))));
      return [qd[0], qd[1], acc[0], acc[1]];
    };
    let z = [Q0[0], Q0[1], 0, 0];
    const out = [];
    const rec = () => { const q = [z[0], z[1]], qd = [z[2], z[3]]; out.push({ q, qd, x: L.tip(q), v: mul(L.J2(q), qd) }); };
    rec();
    for (let i = 0; i < Math.round(tEnd / dt); i++) { z = LA.rk4(f, z, dt); rec(); }
    return (cache[key] = out);
  };
  const at = (tr, t, dt = DT) => tr[Math.min(tr.length - 1, Math.max(0, Math.round(t / dt)))];
  const clock = (s, t, T_) => { if (s.t0 == null) s.t0 = t; return Math.min((t - s.t0) % (T_ + .8), T_); };
  const replay = { type: 'button', label: '从头再放', on(s) { s.t0 = null; } };

  const armView = { x: [-.7, 1.4], y: [-.5, 1.1] };
  const base = g => g.rect(-.08, -.12, .16, .12, { fill: 'gray', fa: .6, c: 'gray', r: 3 });
  const goal = (g, p, name = '目标') => { g.dot(p[0], p[1], { r: 8, c: 'gold', hollow: true, w: 2 }); g.text(p[0] + .04, p[1] - .08, name, { c: 'gold', fs: 13 }); };
  const trail = (g, tr, t, o) => g.path(tr.slice(0, Math.round(t / DT) + 1).map(z => z.x), o);
  const maxDy = tr => Math.max(...tr.map(z => Math.abs(z.x[1] - tr[0].x[1])));
  const XR = [X0[0] + .2, X0[1]];
  /* 能量：动能 + 弹簧势能（重力已经被补偿掉） */
  const Vspring = (z, xd, k) => .5 * dot(z.qd, mul(L.M2(z.q), z.qd)) + .5 * k * dot(sub(z.x, xd), sub(z.x, xd));
  const Ktilt = (ang, k1, k2) => { const c = Math.cos(rad(ang)), s = Math.sin(rad(ang)); return [[k1 * c * c + k2 * s * s, (k1 - k2) * c * s], [(k1 - k2) * c * s, k1 * s * s + k2 * c * c]]; };

  RCI.chapter(5, {
    title: '手上的控制', en: 'Operational-Space Control',
    intro: {
      need: '第 4 章的手上方程 \\(\\boldsymbol\\Lambda\\ddot{\\mathbf x}+\\boldsymbol\\mu+\\mathbf p=\\mathbf F\\) 和换算 \\(\\boldsymbol\\tau=\\mathbf J^\\top\\mathbf F\\)；比例、微分控制和临界阻尼（IN2067 第 11–12 章讲过关节上的版本）。',
      goals: ['用手上方程写出抵消模型的控制律', '解释为什么抵消之后两个方向各管各的', '算出模型不准时的稳态误差', '用能量说明弹簧式控制为什么会停下来', '算出外力下手被推开多远，碰到东西时用多大力']
    },
    steps: [
      {
        sec: 'A 抵消', title: '往右伸手',
        g: { q: '控制器知道手臂的准确模型，把手上的惯量、速度项、重力全部抵消，再给手加一个朝目标的加速度。把目标只往右挪 20 cm，手走的路会偏上或偏下吗？', o: ['不会偏，左右和上下各管各的', '会偏，两个关节总是互相牵连', '会往下坠，重力还在拉着手臂'], a: 0, why: '模型抵消干净以后，闭环方程就是\\(\\ddot{\\mathbf x}=\\mathbf a^*\\)。\\(\\mathbf a^*\\) 的上下分量一直是零，手的高度就一直不变。关节之间的牵连已经在抵消时算掉了。' },
        why: ['机器人伸手去拿东西，走偏几厘米就会打翻旁边的杯子。', '手臂两个关节天生互相牵连。', '日常：端着汤走直线｜工业现场：涂胶机器人必须走直线'],
        q: '想让手往右挪，控制器该给多大的手上力？',
        body: '第 4 章的方程是 \\(\\boldsymbol\\Lambda\\ddot{\\mathbf x}+\\boldsymbol\\mu+\\mathbf p=\\mathbf F\\)。控制器照着它给力：\\[\\mathbf F=\\boldsymbol\\Lambda\\,\\mathbf a^*+\\boldsymbol\\mu+\\mathbf p\\]\\(\\mathbf a^*\\) 是我们希望手得到的加速度。代回方程，\\(\\boldsymbol\\mu\\)、\\(\\mathbf p\\) 两边消掉，只剩 \\(\\ddot{\\mathbf x}=\\mathbf a^*\\)。画面是仿真，看手走的线。',
        bodyS: '先把手臂"自己的脾气"（沉、甩、往下掉）全部用电机顶掉，剩下的就像推一个没有重量、不会乱跑的小点。',
        one: '抵消模型后：\\(\\ddot{\\mathbf x}=\\mathbf a^*\\)。', next: '不抵消，只用弹簧拉，会走成什么样？',
        ex: { q: '直角姿势静止，\\(\\boldsymbol\\Lambda=\\mathrm{diag}(1,3)\\)，\\(\\mathbf p=(0,29.43)\\)，要 \\(\\mathbf a^*=(2,0)\\) m/s²。\\(\\mathbf F\\)？', s: ['静止时 \\(\\boldsymbol\\mu=0\\)', '\\(\\mathbf F=(1\\times2,\\ 0)+(0,\\ 29.43)\\)'], a: '\\(\\mathbf F=(2,\\ 29.43)\\) N' },
        scene: '2d', view: armView,
        knobs: [replay],
        draw(g, s, t) {
          const tr = sim({ mode: 'ct', xd: XR }), tt = s.locked ? 0 : clock(s, t, 1.2), z = at(tr, tt);
          base(g); goal(g, XR); L.arm2(g, z.q);
          if (!s.locked) { trail(g, tr, tt, { c: 'green', w: 3 }); g.text(.35, 1.0, `t = ${n2(tt)} s　高度偏差最大 ${n2(maxDy(tr) * 1000, 3)} mm`, { bold: 1, fs: 16 }); }
          else g.text(.35, 1.0, '目标：往右 20 cm', { bold: 1, fs: 16 });
        },
        info: s => s.locked ? '' : `增益 Kp = 100、Kd = 20，整个过程手的高度偏差 <b>${n2(maxDy(sim({ mode: 'ct', xd: XR })) * 1000, 3)}</b> mm`
      },
      {
        sec: 'A 抵消', title: '抵消和不抵消',
        why: ['很多机器人为了省事，只给弹簧加阻尼。', '要知道省掉抵消会付出什么代价。', '日常：凭手感拉抽屉和照着说明书拉｜工业现场：低速用简单控制，高速用模型控制'],
        q: '不乘 Λ 也不补速度项，路线会变成什么样？',
        body: '简单的做法是 \\(\\mathbf F=K_p(\\mathbf x_d-\\mathbf x)-K_d\\dot{\\mathbf x}+\\mathbf p\\)：只补重力。这时闭环是 \\(\\boldsymbol\\Lambda\\ddot{\\mathbf x}+\\boldsymbol\\mu=K_p\\mathbf e-K_d\\dot{\\mathbf x}\\)，\\(\\boldsymbol\\Lambda\\) 的非对角项会让左右的力带出上下的加速度。切换开关对比两条线。',
        bodyS: '只用橡皮筋拉手，不管手臂自己多沉。两个关节的沉劲不一样，走出来就是一条弯线。',
        one: '不抵消时两个方向会串在一起。', next: '抵消以后的 a* 具体怎么给？',
        ex: { q: '若某姿势 \\(\\boldsymbol\\Lambda=\\begin{bmatrix}2&1\\\\1&2\\end{bmatrix}\\)，手静止，加 \\(\\mathbf F=(3,0)\\) N（不计重力）。加速度？', s: ['\\(\\boldsymbol\\Lambda^{-1}=\\tfrac13\\begin{bmatrix}2&-1\\\\-1&2\\end{bmatrix}\\)', '\\(\\boldsymbol\\Lambda^{-1}(3,0)\\)'], a: '\\((2,\\ -1)\\) m/s²，向右推却往下掉' },
        scene: '2d', view: armView,
        knobs: [{ type: 'chips', k: 'm', label: '控制器', opts: [['spring', '只补重力'], ['ct', '全抵消']], val: 'spring' }, replay],
        draw(g, s, t) {
          const tr = sim({ mode: s.m, xd: XR }), other = sim({ mode: s.m === 'ct' ? 'spring' : 'ct', xd: XR }), tt = clock(s, t, 1.2);
          base(g); goal(g, XR); L.arm2(g, at(tr, tt).q);
          g.path(other.map(z => z.x), { c: 'gray', w: 2, dash: true }); trail(g, tr, tt, { c: s.m === 'ct' ? 'green' : 'red', w: 3 });
          g.text(.35, 1.0, `高度偏差最大 ${n2(maxDy(tr) * 100, 1)} cm`, { bold: 1, fs: 18 }); g.text(1.0, -.25, '灰虚线：另一种', { c: 'mut', fs: 13 });
        },
        info: s => `偏差：只补重力 <b>${n2(maxDy(sim({ mode: 'spring', xd: XR })) * 100, 1)}</b> cm，全抵消 <b>${n2(maxDy(sim({ mode: 'ct', xd: XR })) * 100, 1)}</b> cm`
      },
      {
        sec: 'A 抵消', title: '给手一个弹簧和阻尼',
        why: ['抵消以后要决定手怎么靠近目标。', '阻尼选不对，手会冲过头来回晃。', '日常：关门器，太松撞门框、太紧关不上｜工业现场：伺服调试第一件事'],
        q: 'a* 怎样给，手才能又快又不过冲？',
        body: '给 \\(\\mathbf a^*=K_p(\\mathbf x_d-\\mathbf x)-K_d\\dot{\\mathbf x}\\)。抵消后每个方向各是一个 \\(\\ddot e+K_d\\dot e+K_pe=0\\)（\\(e\\) 是离目标的距离）。<b>临界阻尼</b> \\(K_d=2\\sqrt{K_p}\\) 时，从静止出发 \\[e(t)=e_0(1+\\omega t)e^{-\\omega t},\\quad\\omega=\\sqrt{K_p}\\]灰线是公式，金线是仿真。拖 \\(K_d\\)。',
        bodyS: '弹簧把手往目标拉，阻尼像在水里划，划得越费劲越不会晃。划得刚刚好的那个值，叫临界阻尼。',
        one: '临界阻尼 Kd = 2√Kp。', next: '上面全靠模型准。模型错一点呢？',
        ex: { q: '\\(K_p=64\\)。临界阻尼的 \\(K_d\\)？\\(t=0.25\\) s 时还剩初始误差的百分之几？', s: ['\\(\\omega=8\\)，\\(K_d=16\\)', '\\((1+2)e^{-2}=3\\times0.135\\)'], a: '\\(K_d=16\\)，剩约 40.6%' },
        scene: '2d', view: { x: [-.12, 1.25], y: [-8, 26], free: true },
        knobs: [{ k: 'kd', label: '阻尼 Kd（1/s）', min: 4, max: 40, step: 2, val: 20 }],
        draw(g, s) {
          const tr = sim({ mode: 'ct', xd: XR, kd: s.kd });
          g.axes({ xl: 't (s)', yl: '离目标 (cm)', xt: [.2, .4, .6, .8, 1], yt: [-5, 5, 10, 15, 20], at: [0, 0] });
          g.plot(u => 20 * (1 + 10 * u) * Math.exp(-10 * u), 0, 1.2, { c: 'gray', w: 7, a: .4 });
          g.path(range(121, i => { const u = i * .01; return [u, (XR[0] - at(tr, u).x[0]) * 100]; }), { c: 'gold', w: 3 });
          g.text(.7, 22, '灰：临界阻尼公式\n金：仿真', { c: 'mut', fs: 13 });
        },
        info: s => { const tr = sim({ mode: 'ct', xd: XR, kd: s.kd }), over = Math.max(0, ...tr.map(z => z.x[0] - XR[0])); return `Kp = 100，冲过目标最多 <b>${n2(over * 100, 1)}</b> cm；临界阻尼是 Kd = 20`; }
      },
      {
        sec: 'A 抵消', title: '手里多了半公斤',
        g: { q: '控制器以为手端是 1 kg，实际多拿了东西，是 1.5 kg，其余不变。过一会儿手会停在哪里？', o: ['停在目标下方，差一小段', '停在目标上，只是慢一些', '一直往下掉，再也停不住'], a: 0, why: '多出的 0.5 kg 没被抵消，弹簧要拉开一小段才能顶住它。停下来时弹簧力等于漏掉的重力，所以偏在下方；这个姿势的 Λ 不是对角的，还会带一点横向偏差。' },
        why: ['机器人抓起一个工件，模型里并没有它。', '抓稳以后还能不能停准，要先算清。', '日常：换了一杯装满的水｜工业现场：换夹具后要重新标定负载'],
        q: '模型漏掉了质量，停下来时手在哪？',
        body: '停下时 \\(\\ddot{\\mathbf x}=\\dot{\\mathbf x}=0\\)。电机给的手上力是 \\(\\boldsymbol\\Lambda K_p\\mathbf e+\\mathbf p\\)（\\(\\mathbf e=\\mathbf x_d-\\mathbf x\\)），真实手臂需要 \\(\\mathbf p+(0,\\ \\Delta m\\,g)\\)。两者相等：\\[\\boldsymbol\\Lambda K_p\\,\\mathbf e=\\begin{bmatrix}0\\\\ \\Delta m\\,g\\end{bmatrix}\\]\\(K_p\\) 越大差得越小。拖多出的质量和 \\(K_p\\)。',
        bodyS: '控制器按"手是空的"出力，多出的重量它不知道，只能等手往下沉一点、弹簧拉长了，才顶得住。',
        hard: '横向也会偏：\\(\\mathbf e=\\boldsymbol\\Lambda^{-1}(0,\\Delta mg)/K_p\\)，\\(\\boldsymbol\\Lambda\\) 有非对角项时第一个分量不为零。这里多出的质量正好在手端，重力差在手上就是 \\((0,\\Delta m g)\\)。漏掉的质量在别处时，要用 \\(\\mathbf J^{-\\top}\\Delta\\mathbf G\\)。常见补救是加积分项，或者在线辨识负载。',
        one: '模型错多少，手就偏多少，靠 Kp 压小。', next: '能不能干脆不用 Λ？',
        ex: { q: '某姿势 \\(\\boldsymbol\\Lambda=\\mathrm{diag}(2,4)\\)，\\(K_p=50\\)，手端多出 1 kg。停下时低多少？', s: ['\\(4\\times50\\times e_y=1\\times9.81\\)'], a: '\\(e_y\\approx4.9\\) cm' },
        scene: '2d', view: armView,
        knobs: [{ k: 'dm', label: '多出的质量（kg）', min: 0, max: 1, step: .25, val: .5 }, { k: 'kp', label: '刚度 Kp（1/s²）', min: 50, max: 400, step: 50, val: 100 }, replay],
        draw(g, s, t) {
          base(g); goal(g, XR);
          if (s.locked) { L.arm2(g, Q0); g.text(.35, 1.0, '手里比模型多 0.5 kg', { bold: 1, fs: 16 }); return; }
          const tr = sim({ mode: 'ct', xd: XR, kp: s.kp, kd: 2 * Math.sqrt(s.kp), real: { ...L.A2, m2: 1 + s.dm } }, 2), tt = clock(s, t, 2);
          L.arm2(g, at(tr, tt).q); trail(g, tr, tt, { c: 'red', w: 3 });
          const e = sub(XR, tr[tr.length - 1].x); g.text(.35, 1.0, `停下后低了 ${n2(e[1] * 100)} cm，横向偏 ${n2(Math.abs(e[0]) * 100)} cm`, { bold: 1, fs: 16 });
        },
        info: s => { if (s.locked) return ''; const tr = sim({ mode: 'ct', xd: XR, kp: s.kp, kd: 2 * Math.sqrt(s.kp), real: { ...L.A2, m2: 1 + s.dm } }, 2), z = tr[tr.length - 1], e = sub(XR, z.x), F = mul(L.task(z.q).Lam, scale(e, s.kp)); return `停下处 ΛKp·e = <b>${vec(F, 1)}</b> N，漏掉的重力是 (0.0, ${n2(s.dm * 9.81, 1)}) N`; }
      },
      {
        sec: 'B 弹簧', title: '不知道惯量也能停准吗',
        g: { q: '控制器只做两件事：按离目标的距离和手速给弹簧力、阻尼力，再补掉重力。它完全不知道 Λ。手最后停在哪里？', o: ['停在目标上，没有偏差', '停在目标附近，总差一点', '绕着目标转圈停不下来'], a: 0, why: '前提是重力补得准、阻尼正定、手臂不在奇异姿势附近、目标固定。停下时速度为零，Λ 和速度项都不起作用。重力已经补掉，剩下的弹簧力必须为零，手就在目标上。' },
        why: ['惯量模型难测准，能不能少依赖它？', '这是很多协作机器人实际用的办法。', '日常：用橡皮筋拉着一支笔｜工业现场：柔顺装配'],
        q: '只靠弹簧、阻尼和重力补偿，够不够到达目标？',
        body: '控制律 \\[\\mathbf F=K(\\mathbf x_d-\\mathbf x)-D\\dot{\\mathbf x}+\\mathbf p\\]它让手像挂在一个弹簧阻尼器上，叫<b>阻抗控制</b>。能停准有前提：重力补偿准确；\\(D\\) 正定（任何非零手速都耗能量）；目标固定，\\(K\\) 是不变的对称阵；手臂不在奇异姿势附近（否则弹簧力可能正好被奇异方向顶住，手停在别处）。\\(K\\) 是刚度（N/m），\\(D\\) 是阻尼（N·s/m）。注意单位和上一节的 \\(K_p\\) 不同：这里直接给力，没有乘 \\(\\boldsymbol\\Lambda\\)。',
        bodyS: '像用一根弹簧把手系在目标上，再泡在一点水里。不用知道手臂多沉，它迟早停在弹簧不受力的地方。',
        one: '弹簧阻尼加重力补偿，能准确停在目标。', next: '"迟早停下"能不能证明？',
        ex: { q: '\\(K=200\\) N/m，手相对目标的位置 \\(\\mathbf x-\\mathbf x_d=(0.03,-0.04)\\) m，静止。弹簧力？', s: ['手相对目标是 \\(\\mathbf x-\\mathbf x_d\\)，弹簧力 \\(\\mathbf F=K(\\mathbf x_d-\\mathbf x)\\)，\\(\\mathbf x_d-\\mathbf x=(-0.03,0.04)\\)'], a: '\\((-6,\\ 8)\\) N，大小 10 N' },
        scene: '2d', view: armView,
        knobs: [{ k: 'k', label: '刚度 K（N/m）', min: 50, max: 300, step: 50, val: 100 }, replay],
        draw(g, s, t) {
          base(g); goal(g, XR);
          if (s.locked) { L.arm2(g, Q0); g.text(.35, 1.0, '弹簧 + 阻尼 + 重力补偿', { bold: 1, fs: 16 }); return; }
          const tr = sim({ mode: 'spring', xd: XR, kp: s.k, kd: 20 }, 3), tt = clock(s, t, 3);
          L.arm2(g, at(tr, tt).q); trail(g, tr, tt, { c: 'purple', w: 3 });
          g.text(.35, 1.0, `t = ${n2(tt, 1)} s　离目标 ${n2(Math.hypot(...sub(XR, at(tr, tt).x)) * 100)} cm`, { bold: 1, fs: 16 });
        },
        info: s => { if (s.locked) return ''; const tr = sim({ mode: 'spring', xd: XR, kp: s.k, kd: 20 }, 3); return `3 s 后离目标 <b>${n2(Math.hypot(...sub(XR, tr[tr.length - 1].x)) * 100)}</b> cm（阻尼 D = 20 N·s/m）`; }
      },
      {
        sec: 'B 弹簧', title: '能量只减不增',
        why: ['控制器不能只在画面上看着稳，要能证明。', '能量是最省力的证明工具。', '日常：秋千不推就越荡越低｜工业现场：安全认证要给出稳定性依据'],
        q: '怎样证明手一定会停下来？',
        body: '取动能加弹簧势能 \\[V=\\tfrac12\\dot{\\mathbf q}^\\top\\mathbf M\\dot{\\mathbf q}+\\tfrac12\\,\\mathbf e^\\top K\\,\\mathbf e\\]沿运动对时间求导，重力和速度项都抵消，只剩 \\[\\dot V=-\\dot{\\mathbf x}^\\top D\\,\\dot{\\mathbf x}\\le0\\]能量只被阻尼吃掉。条件和上一步相同：重力补得准、\\(D\\) 正定、目标固定、\\(K\\) 是常对称阵。画面两条曲线：仿真的 \\(V(t)\\)，和 \\(V(0)\\) 减去阻尼累计耗掉的能量。',
        bodyS: '手的"本钱"是动能加弹簧里存的能量。阻尼只会花钱，没有人给它充值，花光了手就停了。',
        hard: '关键恒等式：\\(\\dot{\\mathbf q}^\\top(\\tfrac12\\dot{\\mathbf M}\\dot{\\mathbf q}-\\mathbf V)=0\\)（\\(\\mathbf C(\\mathbf q,\\dot{\\mathbf q})\\dot{\\mathbf q}\\) 就是速度项 \\(\\mathbf V\\)，\\(\\dot{\\mathbf M}-2\\mathbf C\\) 反对称）。\\(\\dot V=0\\) 只能在手速为零时成立，再由 LaSalle 不变性原理（能量不再下降时，运动只能停在让它一直不下降的那些状态上）得出停在 \\(\\mathbf e=0\\)。',
        one: '\\(\\dot V=-\\dot{\\mathbf x}^\\top D\\dot{\\mathbf x}\\le0\\)', next: '如果一直有人推着手呢？',
        ex: { q: '\\(K=100\\) N/m，静止在离目标 0.2 m 处出发。初始能量多少？', s: ['动能为 0', '\\(\\tfrac12\\times100\\times0.2^2\\)'], a: '2 J' },
        scene: '2d', view: { x: [-.25, 2.2], y: [-.5, 2.6], free: true },
        knobs: [{ k: 'd', label: '阻尼 D（N·s/m）', min: 5, max: 40, step: 5, val: 10 }],
        draw(g, s) {
          const tr = sim({ mode: 'spring', xd: XR, kp: 100, kd: s.d }, 2), V = tr.map(z => Vspring(z, XR, 100));
          let acc = 0; const budget = tr.map((z, i) => { if (i) acc += .5 * DT * s.d * (dot(z.v, z.v) + dot(tr[i - 1].v, tr[i - 1].v)); return V[0] - acc; });
          g.axes({ xl: 't (s)', yl: 'J', xt: [.5, 1, 1.5, 2], yt: [.5, 1, 1.5, 2], at: [0, 0] });
          g.path(V.map((v, i) => [i * DT, v]).filter((_, i) => i % 5 === 0), { c: 'gray', w: 8, a: .45 });
          g.path(budget.map((v, i) => [i * DT, v]).filter((_, i) => i % 5 === 0), { c: 'gold', w: 2 });
          g.text(1.45, 2.3, '灰：V(t)\n金：V(0) − 阻尼耗能', { c: 'mut', fs: 13 });
        },
        info: s => { const tr = sim({ mode: 'spring', xd: XR, kp: 100, kd: s.d }, 2), V = tr.map(z => Vspring(z, XR, 100)); let up = 0; for (let i = 1; i < V.length; i++) up = Math.max(up, V[i] - V[i - 1]); return `V 从 <b>${n2(V[0])}</b> J 降到 ${n2(V[V.length - 1], 3)} J；相邻两步最大回升 ${up.toExponential(1)} J`; }
      },
      {
        sec: 'B 弹簧', title: '一直推着不放',
        why: ['人扶着机器人手臂示教时，一直在施力。', '要知道手会让开多远。', '日常：按床垫，越硬陷得越浅｜工业现场：打磨时工具对工件的压力'],
        q: '有恒定外力时，手停在哪里？',
        body: '停下时弹簧力和外力相抵消：\\(K(\\mathbf x_d-\\mathbf x)+\\mathbf F_{ext}=0\\)，所以 \\[\\mathbf x=\\mathbf x_d+K^{-1}\\mathbf F_{ext}\\]让开的距离只由刚度决定，和手臂质量、姿势无关。\\(\\mathbf F_{ext}\\) 是外界加在手上的力。拖推力，看仿真停在哪。',
        bodyS: '弹簧越硬，推开越难。松手之后它自己弹回目标。',
        one: '外力下偏移 = K⁻¹F。', next: '能不能左右软、上下硬？',
        ex: { q: '\\(K=250\\) N/m，外力 \\((5,-10)\\) N。手偏离目标多少？', s: ['\\(K^{-1}\\mathbf F=(5/250,\\ -10/250)\\)'], a: '向右 2 cm，向下 4 cm' },
        scene: '2d', view: armView,
        knobs: [{ k: 'fx', label: '向右推（N）', min: -10, max: 10, step: 5, val: 10 }, { k: 'fy', label: '向上推（N）', min: -10, max: 10, step: 5, val: -5 }, { k: 'k', label: '刚度 K（N/m）', min: 100, max: 300, step: 50, val: 100 }, replay],
        draw(g, s, t) {
          const tr = sim({ mode: 'spring', xd: X0, kp: s.k, kd: 20, fext: [s.fx, s.fy] }, 3), tt = clock(s, t, 3), z = at(tr, tt);
          base(g); goal(g, X0); L.arm2(g, z.q); trail(g, tr, tt, { c: 'purple', w: 2 });
          g.arrow(z.x[0], z.x[1], z.x[0] + s.fx * .03, z.x[1] + s.fy * .03, { c: 'red', w: 4 });
          g.text(.35, 1.0, `停下偏移 ${vec(sub(tr[tr.length - 1].x, X0).map(v => v * 100), 1)} cm`, { bold: 1, fs: 18 }); g.text(1.0, -.25, '红：人的推力', { c: 'red', fs: 13 });
        },
        info: s => `公式 K⁻¹F = <b>${vec([s.fx / s.k * 100, s.fy / s.k * 100], 1)}</b> cm`
      },
      {
        sec: 'B 弹簧', title: '软硬分方向',
        why: ['插销时希望插入方向硬、横向软，好让孔把它导进去。', '刚度可以是矩阵，方向任意。', '日常：门铰链只让门绕一个方向转｜工业现场：装配、擦玻璃'],
        q: '怎样让手在某个方向硬、垂直方向软？',
        body: '让 \\(K\\) 是对称正定矩阵（任何非零位移都要花能量去拉）：\\[K=\\mathbf R\\,\\mathrm{diag}(k_1,k_2)\\,\\mathbf R^\\top\\]\\(\\mathbf R\\) 是把坐标轴转到"硬方向"的旋转矩阵（第 2 章）。用大小固定的力朝各个方向推，偏移 \\(K^{-1}\\mathbf F\\) 的端点画出一个椭圆。硬方向偏得少。拖角度和两个刚度。',
        bodyS: '像一个斜着装的减震器：顺着它推很难，垂直着推很容易。',
        one: '刚度是矩阵：转一转，软硬换方向。', next: '位置会用弹簧了，姿态呢？',
        ex: { q: '\\(k_1=400\\)、\\(k_2=100\\) N/m，\\(k_1\\) 方向与水平成 90°。向右推 4 N，偏多少？', s: ['\\(k_1\\) 在竖直方向，水平方向刚度是 \\(k_2=100\\)', '\\(4/100\\)'], a: '向右 4 cm' },
        scene: '2d', view: { x: [-11, 11], y: [-8, 8] },
        knobs: [{ k: 'ang', label: 'k₁ 方向（°）', min: 0, max: 180, step: 15, val: 30 }, { k: 'k1', label: 'k₁（N/m）', min: 100, max: 800, step: 100, val: 500 }, { k: 'k2', label: 'k₂（N/m）', min: 100, max: 800, step: 100, val: 100 }, { k: 'f', label: '推力方向（°）', min: 0, max: 360, step: 15, val: 90 }],
        draw(g, s) {
          const Ki = inv(Ktilt(s.ang, s.k1, s.k2)), d = a => scale(mul(Ki, [5 * Math.cos(rad(a)), 5 * Math.sin(rad(a))]), 100);
          g.path(range(73, i => d(i * 5)), { c: 'purple', w: 3, fill: 'purple', fa: .12 });
          const F = [Math.cos(rad(s.f)), Math.sin(rad(s.f))], p = d(s.f);
          g.arrow(0, 0, 6 * F[0], 6 * F[1], { c: 'red', w: 3 }); g.arrow(0, 0, p[0], p[1], { c: 'green', w: 5 });
          g.line(-7 * Math.cos(rad(s.ang)), -7 * Math.sin(rad(s.ang)), 7 * Math.cos(rad(s.ang)), 7 * Math.sin(rad(s.ang)), { c: 'gray', w: 1, dash: true });
          g.text(0, 7.3, `推 5 N，偏移 ${vec(p)} cm`, { bold: 1, fs: 17 }); g.text(7, -6.5, '红：力的方向\n绿：偏移\n灰：k₁ 方向', { c: 'mut', fs: 13 });
        },
        info: s => `K = ${(M => `[${n2(M[0][0], 0)}, ${n2(M[0][1], 0)}; ${n2(M[1][0], 0)}, ${n2(M[1][1], 0)}]`)(Ktilt(s.ang, s.k1, s.k2))} N/m`
      },
      {
        sec: 'C 接触', title: '手腕也装一根弹簧',
        why: ['端杯子不只要位置对，还要端平。', '角度有"绕圈"问题，直接相减会出大错。', '日常：指针从 11 点到 1 点不该倒走一大圈｜工业现场：拧螺丝前对准工具轴线'],
        q: '姿态误差怎样算，弹簧力矩才对？',
        body: '目标姿态 \\(\\mathbf R_d\\)，当前 \\(\\mathbf R\\)。用第 2 章的对数映射求"还差的那一转"：\\[\\mathbf e_o=\\log(\\mathbf R_d\\mathbf R^\\top)^{\\vee},\\qquad\\mathbf m=k_o\\,\\mathbf e_o-d_o\\boldsymbol\\omega\\]\\({}^{\\vee}\\) 表示把反对称矩阵里的三个数取出来排成向量。\\(\\mathbf e_o\\) 是转轴乘转角，\\(\\boldsymbol\\omega\\) 是角速度，\\(\\mathbf m\\) 是手上力矩。平面里就是把角差折到 \\(\\pm180^\\circ\\) 之内。拖两个角。',
        bodyS: '问"从现在的朝向，最少转多少能到目标"，而不是拿两个读数直接相减。',
        hard: '三维里 \\(\\mathbf e_o\\) 放在世界坐标，力矩经旋转雅可比换回关节：\\(\\boldsymbol\\tau=\\mathbf J_\\omega^\\top\\mathbf m\\)。转角接近 \\(180^\\circ\\) 时转轴方向不稳定，实际系统会限制误差大小。',
        one: '姿态误差用对数映射，不直接减角度。', next: '手真的撞到东西时，力会有多大？',
        ex: { q: '目标 \\(150^\\circ\\)，当前 \\(-150^\\circ\\)，\\(k_o=3\\) N·m/rad。静止时力矩？', s: ['直接相减 \\(300^\\circ\\)，折到范围内是 \\(-60^\\circ\\)', '\\(-60^\\circ=-1.047\\) rad'], a: '\\(\\mathbf m\\approx-3.14\\) N·m（顺时针）' },
        scene: '2d', view: { x: [-1.8, 1.8], y: [-1.35, 1.35] },
        knobs: [{ k: 'a', label: '当前角（°）', min: -175, max: 175, step: 5, val: -170 }, { k: 'd', label: '目标角（°）', min: -175, max: 175, step: 5, val: 150 }],
        draw(g, s) {
          const e = Math.atan2(Math.sin(rad(s.d - s.a)), Math.cos(rad(s.d - s.a))), arm = (a, c, w) => g.arrow(0, 0, Math.cos(rad(a)), Math.sin(rad(a)), { c, w });
          g.path(range(73, i => [Math.cos(i * 5 * Math.PI / 180), Math.sin(i * 5 * Math.PI / 180)]), { c: 'gray', w: 1 });
          arm(s.a, 'blue', 6); arm(s.d, 'gold', 4);
          g.path(range(41, i => { const u = rad(s.a) + e * i / 40; return [.6 * Math.cos(u), .6 * Math.sin(u)]; }), { c: 'green', w: 5 });
          g.text(0, 1.22, `直接相减 ${n2(s.d - s.a, 0)}°　对数映射 ${n2(LA.deg(e), 0)}°`, { bold: 1, fs: 17 }); g.text(1.45, -1.1, '蓝：当前\n金：目标\n绿：走的弧', { c: 'mut', fs: 13 });
        },
        info: s => { const e = Math.atan2(Math.sin(rad(s.d - s.a)), Math.cos(rad(s.d - s.a))); return `k<sub>o</sub> = 3 N·m/rad 时力矩 <b>${n2(3 * e)}</b> N·m；直接相减会给 ${n2(3 * rad(s.d - s.a))} N·m`; }
      },
      {
        sec: 'C 接触', title: '目标在桌面下面',
        g: { q: '弹簧式控制，竖直刚度 200 N/m，重力已补偿。目标点在桌面下方 3 cm（视觉测错了）。手落到硬桌面上停住，压桌面的力多大？', o: ['约 6 N，由刚度和 3 cm 决定', '越压越大，一直到电机出力上限', '约 29 N，等于整条手臂的重量'], a: 0, why: '手停在桌面上，弹簧被拉开的长度固定是 3 cm，力就固定是 200 × 0.03 = 6 N。重力那份由补偿项顶着，不压桌面。' },
        why: ['机器人对世界的位置估计总会有误差。', '估错的位置碰上硬桌面，会顶出多大的力？', '日常：关抽屉时不知道里面还剩多少空｜工业现场：人机协作对接触力有上限'],
        q: '估计有误差时，接触力会有多大？',
        body: 'IN2067 第 12 章和 ED160028 第 14 章讲过接触力和弹簧串联，这里换成估计误差撞上桌面。手停在桌面上时，弹簧的另一端仍在桌面下方 \\(\\delta\\) 处，接触力 \\[F_c=K\\,\\delta\\]刚度和测量误差的乘积就是力的大小，想要多小就把 \\(K\\) 调多小。对照抵消模型的控制器：它实际给的力是 \\(\\boldsymbol\\Lambda K_p\\delta\\)，随姿势变化。拖深度和刚度。',
        bodyS: '弹簧只拉开那么一点，力就只有那么大。所以软弹簧让机器人碰错了也不伤人。',
        one: '接触力 = 刚度 × 够不到的距离。', next: '两种控制器到底差在哪里？',
        ex: { q: '\\(K=400\\) N/m，目标深入桌面 5 mm。接触力？', s: ['\\(400\\times0.005\\)'], a: '2 N' },
        scene: '2d', view: armView,
        knobs: [{ k: 'dz', label: '目标深度（cm）', min: 1, max: 10, step: 1, val: 3 }, { k: 'k', label: '刚度 K（N/m）', min: 50, max: 500, step: 50, val: 200 }],
        draw(g, s) {
          base(g); L.arm2(g, Q0); const yT = X0[1], gy = X0[1] - s.dz / 100;
          g.rect(.49, yT - .05, .4, .05, { fill: 'gray', fa: .5, c: 'gray' });
          g.dot(X0[0], gy, { r: 8, c: 'gold', hollow: true, w: 2 }); g.text(1.0, yT - .05, '硬桌面', { c: 'mut', fs: 13 });
          g.line(X0[0], X0[1], X0[0], gy, { c: 'gold', w: 2 });
          if (!s.locked) { g.arrow(X0[0], yT, X0[0], yT - .02 - s.k * s.dz / 100 * .006, { c: 'red', w: 5 }); g.text(.35, 1.0, `压桌面 ${n2(s.k * s.dz / 100, 1)} N`, { bold: 1, fs: 20 }); }
          else g.text(.35, 1.0, '目标比桌面低 3 cm，K = 200', { bold: 1, fs: 16 });
        },
        info: s => s.locked ? '' : `${s.k} N/m × ${n2(s.dz / 100)} m = <b>${n2(s.k * s.dz / 100, 1)}</b> N`
      },
      {
        sec: 'C 接触', title: '两种控制器对比',
        why: ['实际工程要在两者之间选。', '考试常问各自的假设和代价。', '日常：照菜谱精确称量和凭手感放盐｜工业现场：喷涂要走得准，协作装配要碰得软'],
        q: '同样推 5 N，两种控制器各让开多少？',
        body: '抵消模型时停下要满足 \\(\\boldsymbol\\Lambda K_p\\mathbf e=\\mathbf F_{ext}\\)，偏移 \\(\\boldsymbol\\Lambda^{-1}\\mathbf F_{ext}/K_p\\)：<b>重的方向让得少</b>。弹簧式偏移 \\(K^{-1}\\mathbf F_{ext}\\)：<b>处处一样</b>。前者轨迹准但要好模型，后者碰撞可控但运动时会串向。',
        bodyS: '一个像严格照图纸干活的师傅：走得准，但推他时各方向软硬不一。另一个像弹簧：软硬你说了算，走弯一点。',
        one: '要走得准选抵消，要碰得软选弹簧。', next: '手臂关节比任务多时，多出的关节怎么用？下一章。',
        ex: { q: '直角姿势 \\(\\boldsymbol\\Lambda=\\mathrm{diag}(1,3)\\)，\\(K_p=100\\)，竖直推 6 N。抵消模型时让开多少？', s: ['\\(6/(3\\times100)\\)'], a: '2 cm' },
        scene: '2d', view: armView,
        knobs: [{ k: 'dir', label: '推力方向（°）', min: 0, max: 180, step: 15, val: 90 }, { type: 'chips', k: 'm', label: '控制器', opts: [['ct', '抵消模型 Kp=100'], ['spring', '弹簧 K=100']], val: 'ct' }, replay],
        draw(g, s, t) {
          const f = [5 * Math.cos(rad(s.dir)), 5 * Math.sin(rad(s.dir))], tr = sim({ mode: s.m, xd: X0, fext: f }, 3), tt = clock(s, t, 3), z = at(tr, tt);
          base(g); goal(g, X0); L.arm2(g, z.q); g.arrow(z.x[0], z.x[1], z.x[0] + f[0] * .05, z.x[1] + f[1] * .05, { c: 'red', w: 4 });
          g.text(.35, 1.0, `停下让开 ${n2(Math.hypot(...sub(tr[tr.length - 1].x, X0)) * 100)} cm`, { bold: 1, fs: 18 });
        },
        info: s => { const f = [5 * Math.cos(rad(s.dir)), 5 * Math.sin(rad(s.dir))], d = m => { const tr = sim({ mode: m, xd: X0, fext: f }, 3); return Math.hypot(...sub(tr[tr.length - 1].x, X0)) * 100; }; return `同样 5 N：抵消模型让开 <b>${n2(d('ct'))}</b> cm，弹簧 ${n2(d('spring'))} cm`; }
      }
    ],
    quiz: [
      { q: '控制律 F = Λa* + μ + p 代入手上方程后，闭环变成什么？', o: ['手的加速度等于 a*', '手的力等于零', '关节加速度等于 a*', '手速等于 a*'], a: 0, e: '两边的 μ 和 p 消掉，Λ 可逆，得 \\(\\ddot{\\mathbf x}=\\mathbf a^*\\)。' },
      { q: '临界阻尼时 \\(K_d\\) 和 \\(K_p\\) 的关系是什么？', o: ['\\(K_d=K_p/2\\)', '\\(K_d=2\\sqrt{K_p}\\)', '\\(K_d=2K_p\\)', '\\(K_d=\\sqrt{K_p}\\)'], a: 1, e: '特征方程 \\(\\lambda^2+K_d\\lambda+K_p=0\\) 有重根要求 \\(K_d^2=4K_p\\)。' },
      { q: '抵消模型的控制器少算了手端的一块质量，停下后手会怎样？', o: ['在目标下方留一小段差', '在目标上方留一小段差', '准确停在目标位置上', '沿水平方向一直漂'], a: 0, e: '漏掉的重力要靠误差乘增益来顶，手停在目标下方。' },
      { q: '弹簧式控制里，能量 V 减少靠什么？', o: ['刚度把能量放掉', '阻尼按手速耗掉能量', '重力补偿吸收能量', '速度项抵消能量'], a: 1, e: '\\(\\dot V=-\\dot{\\mathbf x}^\\top D\\dot{\\mathbf x}\\)，只有阻尼项在耗能。' },
      { q: '弹簧式控制下外力恒定，手的偏移取决于什么？', o: ['手臂当前的惯量', '阻尼和手速大小', '刚度矩阵和外力', '控制器的采样周期'], a: 2, e: '静止时 \\(K(\\mathbf x_d-\\mathbf x)+\\mathbf F_{ext}=0\\)，偏移 \\(K^{-1}\\mathbf F_{ext}\\)。' },
      { q: '姿态误差为什么用旋转的对数而不是角度直接相减？', o: ['保证走最短的那一转', '让力矩数值总是更大', '可以省掉角速度阻尼', '让惯量矩阵变成常数'], a: 0, e: '对数映射给出最小转角和转轴，直接相减可能绕远路。' }
    ],
    drills: [
      { q: '某姿势 \\(\\boldsymbol\\Lambda=\\begin{bmatrix}1.5&-0.5\\\\-0.5&2\\end{bmatrix}\\)，\\(\\boldsymbol\\mu=(0.5,0)\\)，\\(\\mathbf p=(0,20)\\)。要 \\(\\mathbf a^*=(4,2)\\) m/s²。求手上力 \\(\\mathbf F\\)。', en: 'Given Λ = [1.5, −0.5; −0.5, 2], μ = (0.5, 0) N and p = (0, 20) N, find the task-space force that gives the hand the acceleration a* = (4, 2) m/s².', s: ['\\(\\boldsymbol\\Lambda\\mathbf a^*=(1.5\\times4-0.5\\times2,\\ -0.5\\times4+2\\times2)=(5,2)\\)', '\\(\\mathbf F=\\boldsymbol\\Lambda\\mathbf a^*+\\boldsymbol\\mu+\\mathbf p\\)'], a: '\\(\\mathbf F=(5.5,\\ 22)\\) N' },
      { q: '抵消模型控制器，\\(K_p=200\\)，停下姿势 \\(\\boldsymbol\\Lambda=\\mathrm{diag}(1.5,2.5)\\)。手端多出 0.3 kg 未建模。求稳态偏差；若要偏差不超过 3 mm，\\(K_p\\) 至少多大？', en: 'A computed-torque controller with Kp = 200 1/s² holds a pose with Λ = diag(1.5, 2.5) kg. An unmodelled 0.3 kg sits at the hand. Find the steady-state error and the minimum Kp for an error of at most 3 mm.', s: ['\\(2.5\\times200\\times e=0.3\\times9.81\\)，\\(e=5.9\\) mm', '\\(K_p\\ge0.3\\times9.81/(2.5\\times0.003)\\)'], a: '约 5.9 mm；\\(K_p\\ge392.4\\) s⁻²' },
      { q: '弹簧式控制 \\(K=\\mathrm{diag}(300,150)\\) N/m，手静止在目标处。外力 \\((6,-6)\\) N 持续作用。求停下位置的偏移和弹簧里存的势能。', en: 'An impedance controller with K = diag(300, 150) N/m holds the hand. A constant external force (6, −6) N acts. Find the final offset and the potential energy stored in the spring.', s: ['偏移 \\(K^{-1}\\mathbf F=(0.02,-0.04)\\) m', '\\(\\tfrac12(300\\times0.02^2+150\\times0.04^2)\\)'], a: '偏移 \\((2,-4)\\) cm，势能 0.18 J' }
    ],
    summary: [
      { t: '抵消模型', d: '手变成听话的点', f: '\\mathbf F=\\boldsymbol\\Lambda\\mathbf a^*+\\boldsymbol\\mu+\\mathbf p' },
      { t: '临界阻尼', d: '最快又不过冲', f: 'K_d=2\\sqrt{K_p}' },
      { t: '模型误差', d: '漏掉的重力变成偏差', f: '\\boldsymbol\\Lambda K_p\\mathbf e=\\Delta\\mathbf F' },
      { t: '弹簧阻尼', d: '能量只减不增', f: '\\dot V=-\\dot{\\mathbf x}^\\top D\\dot{\\mathbf x}' },
      { t: '柔顺', d: '偏移和接触力由刚度定', f: '\\mathbf x-\\mathbf x_d=K^{-1}\\mathbf F_{ext}' }
    ],
    read: [
      { b: 'khatib', s: '按索引查 operational space', t: '在手的坐标里抵消动力学的控制框架' },
      { b: 'slotine', s: '按索引查 sliding control、computed torque', t: '带模型误差时怎样保证性能' }
    ]
  });
})();
