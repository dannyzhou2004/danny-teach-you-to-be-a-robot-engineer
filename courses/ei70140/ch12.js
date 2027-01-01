/* EI70140 第 12 章：学到的模型加鲁棒控制。坡推车越线 → 高斯过程学残差 → 补丁进预测 → 方差传播 → 机会约束 → 抽样验证 → GP-MPC → 越跑越准 → 模型什么时候不可信 */
(function () {
  const R = String.raw, L = LIB_ei70140, { fmt, range, clamp } = LA;
  const sign = v => fmt(v).replace(/^-/, '−');
  const near0 = v => Math.abs(v) < .0005 ? 0 : v;
  const pct = v => fmt(100 * v, 1) + '%';
  const T = .2, X0 = [-1, 0], PMAX = L.CUP, PL = -.05, SW = .006;
  const noise = k => { const v = Math.sin((k + 1) * 12.9898) * 43758.5453; return 2 * (v - Math.floor(v)) - 1; };
  const gauss = k => Math.sqrt(-2 * Math.log(Math.max(1e-9, (noise(2 * k) + 1) / 2))) * Math.cos(Math.PI * (noise(2 * k + 1) + 1));
  /* 停车点前的一段下坡：每步给速度多加 slope(p) */
  const slope = (p, c = -.35) => .03 * Math.exp(-(((p - c) / .25) ** 2));
  /* 高斯过程：平方指数核，信号标准差 0.05，长度 0.2，噪声 SW */
  const SF = .05, ELL = .2;
  const ker = (a, b) => SF * SF * Math.exp(-((a - b) ** 2) / (2 * ELL * ELL));
  const gp = d => {
    if (!d.length) return () => [0, SF * SF];
    const Ki = LA.inv(d.map((p, i) => d.map((q, j) => ker(p[0], q[0]) + (i === j ? SW * SW : 0))));
    const al = Ki.map(r => r.reduce((s, v, j) => s + v * d[j][1], 0));
    return x => { const k = d.map(q => ker(x, q[0])), m = k.reduce((s, v, i) => s + v * al[i], 0), w = Ki.map(r => r.reduce((s, v, j) => s + v * k[j], 0)); return [m, Math.max(0, SF * SF - k.reduce((s, v, i) => s + v * w[i], 0))]; };
  };
  const sample = n => range(n, i => { const p = -1.1 + 1.2 * ((i * .618034) % 1); return [p, slope(p) + SW * gauss(i + 76)]; });
  let KK;
  const gain = () => KK || (KK = L.riccati(L.A(T), L.B(T), [[T, 0], [0, 0]], T * .1, [[0, 0], [0, 0]], 400).K[0]);
  /* 方差沿预测步传播：Σ⁺ = A_cl Σ A_clᵀ + diag(0, s2)，返回每步位置的标准差 */
  const sigmas = (s2s) => {
    const K = gain(), M = [[1, T], [-T * K[0], 1 - T * K[1]]];
    let S = [[0, 0], [0, 0]];
    return s2s.map(s2 => { const out = Math.sqrt(S[0][0]); S = LA.mul(LA.mul(M, S), LA.T(M)); S[1][1] += s2; return out; });
  };
  const C = {};
  /* 带补丁（可选）和余量（可选）的闭环。o: {model: GP 函数, kappa, steps, center, noisy} */
  const run = (key, o = {}) => {
    if (C[key]) return C[key];
    const N = 10, xs = [X0.slice()], us = [], logs = [];
    let x = X0.slice(), plan = range(N + 1, () => X0.slice()), firstM = null;
    for (let k = 0; k < (o.steps || 30); k++) {
      const d = o.model ? range(N, i => o.model(plan[i][0])[0]) : null;
      const margin = o.kappa ? sigmas(range(N + 1, i => SW * SW + (o.model ? o.model(plan[i][0])[1] : 0))).slice(1).map(v => o.kappa * v) : null;
      if (margin && !firstM) firstM = margin;
      const q = L.mpcPlan(x, N, { r: .01, qf: 10, umax: 1, pmax: o.pmax == null ? PMAX : o.pmax, d, margin });
      const u = clamp(q.us[0], -1, 1);
      plan = q.xs.slice(1).concat([q.xs[N]]);
      const y = slope(x[0], o.center) + (o.noisy ? SW * gauss(k + 7 + (o.seed || 0)) : 0);
      logs.push([x[0], y]);
      x = L.step(x, u, T); x = [x[0], x[1] + y]; us.push(u); xs.push(x);
    }
    return (C[key] = { xs, us, logs, max: Math.max(...xs.map(v => v[0])), end: xs[xs.length - 1][0] });
  };
  const model = n => C['gp' + n] || (C['gp' + n] = gp(sample(n)));
  /* 越跑越准：第 i 次运行用前 i 次记录下的数据 */
  const thin = d => { const out = []; d.forEach(q => { if (out.every(r => Math.abs(r[0] - q[0]) > .002)) out.push(q); }); return out; };
  const iterate = i => {
    if (C['it' + i]) return C['it' + i];
    let data = [], res;
    for (let j = 0; j <= i; j++) {
      const m = gp(data), r = run('itr' + j, { model: m, kappa: 1.645, noisy: true, pmax: PL, seed: 100 * j });
      res = { r, m, n: data.length };
      data = thin(data.concat(r.logs));
    }
    return (C['it' + i] = res);
  };
  const KAP = { '0.5': 0, '0.16': 1, '0.05': 1.645, '0.01': 2.326, '0.001': 3.09 };
  /* 抽样检验：名义轨迹守收紧后的线，实际状态加高斯噪声和误差反馈 */
  const mc = delta => {
    const key = 'mc' + delta;
    if (C[key]) return C[key];
    const K = gain(), kap = KAP[delta], sinf = sigmas(range(80, () => SW * SW))[79], M = 600, H = 24;
    const z = [X0.slice()], v = [];
    for (let k = 0; k < H; k++) { const u = L.mpcPlan(z[k], 10, { r: .01, qf: 10, umax: .9, pmax: PL - kap * sinf }).us[0]; v.push(u); z.push(L.step(z[k], u, T)); }
    const runs = range(M, m => {
      let x = X0.slice();
      return [x[0]].concat(range(H, k => { const u = v[k] - (K[0] * (x[0] - z[k][0]) + K[1] * (x[1] - z[k][1])); x = L.step(x, u, T); x = [x[0], x[1] + SW * gauss(1000 + m * H + k)]; return x[0]; }));
    });
    const freq = range(H + 1, k => runs.filter(r => r[k] > PL).length / M);
    return (C[key] = { z, runs, sinf, kap, freq: Math.max(...freq) });
  };
  const trace = (g, v0, v1, runs, o = {}) => {
    const p = L.scope(g, .02, v0, .98, v1, { title: o.title || '位置 p(t)，红线是杯子边', x: [0, o.tmax || 6], y: o.y || [-1.1, .35], xt: [1, 2, 3, 4, 5], yt: o.yt || [-1, -.5], cs: runs.map(r => ({ P: L.line(r.xs, T, 0), c: r.c, w: 3 })), refs: [{ y: o.line == null ? PMAX : o.line, c: 'red' }] });
    runs.forEach((r, i) => { if (r.name) p.text((o.tmax || 6) * .72, -.45 - i * .2, r.name, { c: r.c, bold: 1, fs: 13 }); });
    return p;
  };
  const resPanel = (g, v0, v1, f, data, o = {}) => {
    const p = g.panel(.02, v0, .98, v1, { title: o.title || '坡给速度的附加量 g(p)', x: [-1.15, .15], y: [-.07, .075], pad: { l: 38, r: 10, t: 28, b: 16 } });
    p.axes({ xt: [-1, -.5], yt: [-.04, .04] });
    const xs = range(81, i => -1.15 + 1.3 * i / 80);
    if (f) p.clip(() => { p.poly(xs.map(x => { const [m, v] = f(x); return [x, m + 2 * Math.sqrt(v)]; }).concat(xs.slice().reverse().map(x => { const [m, v] = f(x); return [x, m - 2 * Math.sqrt(v)]; })), { fill: 'purple', fa: .22, c: null }); p.path(xs.map(x => [x, f(x)[0]]), { c: 'purple', w: 3 }); });
    if (o.truth !== false) p.path(xs.map(x => [x, slope(x, o.center)]), { c: 'mut', w: 2, dash: true });
    (data || []).forEach(q => p.dot(q[0], q[1], { r: 4, c: 'blue' }));
    return p;
  };

  RCI.chapter(12, {
    title: '学到的模型加鲁棒控制', en: 'Learning-based Robust Control',
    intro: {
      need: '第 10 章的约束收紧，第 11 章的高斯过程与方差。',
      goals: ['把模型写成"名义部分 + 学到的残差"', '沿预测步传播方差', '把机会约束换算成收紧量', '说清学到的不确定性什么时候不可信']
    },
    steps: [
      {
        sec: 'A 补丁', title: '地上有一段下坡',
        q: '停车点前有一段模型里没写的下坡，MPC 还停得住吗？',
        why: ['学完这一章，机器人多会一件事：边跑边修模型，并按自己的把握程度决定留多少余量。', '手写的模型总有漏掉的东西。', '日常：熟悉的路上新铺了个斜坡｜工业现场：摩擦、气流、线缆拖拽都很难写进模型'],
        g: { q: '停车点前有一小段下坡，会把车往杯子方向推。MPC 的模型里没有它。会怎样？', o: ['停在坡顶，再也不动了', '冲过杯子线，碰到杯子', '照样停在线内，重算就够'], a: 1, why: '预测以为刹得住，实际每步都被多推一点。' },
        body: R`把真实动力学写成两部分\[x_{k+1}=\underbrace{Ax_k+Bu_k}_{\text{名义模型}}+\begin{bmatrix}0\\g(p_k)\end{bmatrix}+\begin{bmatrix}0\\w_k\end{bmatrix}\]\(g\) 是名义模型漏掉的<b>残差</b>（residual），这里只和位置有关；\(w_k\) 是随机噪声。画面里的坡最陡处每步给速度加 0.03 m/s。`,
        bodyS: '你以为地是平的，按平地的经验刹车。结果脚下是个小下坡，刹车距离不够了。<br>开关下坡看区别。',
        one: '模型漏掉的部分叫残差，它能让约束失效。', next: '这个坡写不出公式，能从数据里学吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'h', label: '地面', opts: [['1', '有下坡'], ['0', '平地']], val: '1' }],
        draw(g, s) {
          const r = s.locked || s.h === '0' ? run('flat', { center: 99 }) : run('nom', {});
          resPanel(g, .02, .38, null, null, { title: s.locked ? '坡的形状（名义模型里没有）' : '下坡的推力', truth: s.locked || s.h === '1' });
          trace(g, .4, .98, [{ xs: r.xs, c: 'blue' }]);
          if (s.locked) g.text(.5, .66, '平地上停得好。有坡呢？', { bold: 1, c: 'gold' });
        },
        info: s => { const r = s.h === '0' ? run('flat', { center: 99 }) : run('nom', {}); return `最远 <b>${fmt(r.max, 3)}</b> 米${r.max > PMAX + 1e-4 ? '，<b class="no">越过杯子边</b>' : '，没有越过'}`; }
      },
      {
        sec: 'A 补丁', title: '把漏掉的部分学出来',
        q: '怎样从跑过的记录里得到 g(p)？',
        why: ['名义模型保留物理知识，只学它解释不了的部分，需要的数据少得多。', '高斯过程顺带给出把握程度。', '日常：按老经验开车，只需记住"这个路口要多踩一点"｜工业现场：称作残差学习'],
        body: R`每一步都能事后算出漏掉了多少：\[y_k=v_{k+1}-(v_k+Tu_k)=g(p_k)+w_k\]把 \((p_k,y_k)\) 交给第 11 章的高斯过程，得到均值 \(\mu_g(p)\) 和方差 \(\sigma_g^2(p)\)。紫带是 \(\mu_g\pm2\sigma_g\)，虚线是学生看得到、控制器看不到的真值。`,
        bodyS: '每走一步就对一次账：我以为速度是这么多，实际是那么多，差的就记在这个位置上。<br>拖数据个数。',
        one: '只学残差；数据点附近带子窄，空白处宽。', next: '学到的均值怎么用进 MPC？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '数据个数', min: 0, max: 30, step: 2, val: 6 }],
        draw(g, s) { resPanel(g, .03, .97, model(s.n), sample(s.n)); },
        info: s => { const f = model(s.n); return `坡顶 p = −0.35：估计 ${fmt(f(-.35)[0], 3)}（真值 0.030），标准差 <b>${fmt(Math.sqrt(f(-.35)[1]), 4)}</b>`; }
      },
      {
        sec: 'A 补丁', title: '把学到的坡写进预测',
        q: '把学到的均值写进预测方程，能守住吗？',
        why: ['这一步只用了均值，是最常见的用法。', '优化问题仍然是二次规划：残差用上一次的预测位置代入。', '日常：前面有个坡，司机会考虑什么？｜工业现场：学习型前馈'],
        g: { q: '用 30 个数据点学出残差均值，写进 MPC 的预测。和只用名义模型相比，冲过线的距离？', o: ['反而比原来更远很多', '几乎没有任何变化', '大幅减小，接近平地'], a: 2, why: '预测里有了坡，控制器会提早减速。' },
        body: R`预测方程改成\[\bar x_{k+1}=A\bar x_k+B\bar u_k+\begin{bmatrix}0\\\mu_g(\bar p_k)\end{bmatrix}\]\(\mu_g\) 对 \(\bar p\) 非线性。做法同第 10 章的实时迭代：用上一周期预测出的位置代入 \(\mu_g\)，它就成了已知的常数序列，问题仍是 QP。`,
        bodyS: '脑子里的地图补上这个坡，计划自然会提前刹车。<br>开关补丁，看两条线。',
        one: '学到的均值进预测，能补掉大部分偏差。', next: '均值只是最可能的值。不确定的部分怎么办？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '学到的补丁', opts: [['0', '关'], ['1', '开']], val: '0' }],
        draw(g, s) {
          const a = run('nom', {});
          trace(g, .03, .97, [{ xs: a.xs, c: 'orange', name: '名义' }].concat(!s.locked && s.m === '1' ? [{ xs: run('mean', { model: model(30) }).xs, c: 'blue', name: '加补丁' }] : []));
          if (s.locked) g.text(.55, .6, '加上补丁会怎样？', { bold: 1, c: 'gold' });
        },
        info: s => `最远 <b>${fmt((s.m === '1' ? run('mean', { model: model(30) }) : run('nom', {})).max, 3)}</b> 米`
      },
      {
        sec: 'B 机会约束', title: '不确定性一步步传下去',
        q: '每步都有随机噪声，十步以后状态有多散？',
        why: ['知道分布，才能谈违反的概率。', '反馈让方差停止增长。', '日常：闭眼走路越走越偏，睁眼就不会｜工业现场：随机 MPC 的基本计算'],
        g: { q: '标量误差 e⁺ = 0.5e + w，w 的方差为 1。步数很多时 e 的方差是多少？', o: ['停在 1，不再变', '停在 4/3 附近', '随步数一直增大'], a: 1, why: '稳态满足 s = 0.25s + 1。' },
        body: R`线性系统 \(e^+=ae+w\)，\(w\) 与 \(e\) 独立、方差 \(\sigma_w^2\)，则\[\sigma_{k+1}^2=a^2\sigma_k^2+\sigma_w^2\]矩阵形式是 \(\Sigma^+=A_{cl}\Sigma A_{cl}^\top+\Sigma_w\)，其中 \(A_{cl}=A-BK\)。\(|a|<1\) 时收敛到 \(\sigma_w^2/(1-a^2)\)。画面是很多条随机轨迹和 \(\pm2\sigma\) 带。`,
        bodyS: '每步的偏差先缩小一些，再加一份新的随机。缩得够快，总的散开程度就稳住。<br>拖收缩系数。',
        one: '方差按 a² 传播并累加噪声方差。', next: '知道了分布，"不超过上限"要怎么说？',
        ex: { q: R`\(a=0.6\)，\(\sigma_w^2=0.64\)，\(\sigma_0^2=0\)。稳态方差？`, s: [R`\(0.64/(1-0.36)\)`], a: R`\(1\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: '收缩系数 \\(a\\)', min: 0, max: 1, step: .1, val: .5 }],
        draw(g, s) {
          const a = s.locked ? .5 : Math.round(s.a * 10) / 10, var_ = [0]; for (let k = 0; k < 20; k++) var_.push(a * a * var_[k] + 1);
          const p = g.panel(.02, .03, .98, .97, { title: s.locked ? '误差的随机轨迹' : '轨迹与 ±2σ', x: [0, 20], y: [-9, 9], pad: { l: 30, r: 10, t: 28, b: 16 } });
          p.axes({ at: [0, 0], xt: [5, 10, 15], yt: [-6, -3, 3, 6] });
          if (s.locked) { p.text(10, 6, '散开的程度最后是多少？', { bold: 1, c: 'gold' }); return; }
          p.clip(() => {
            range(25, m => { let e = 0; p.path([[0, 0]].concat(range(20, k => { e = a * e + gauss(3000 + m * 20 + k); return [k + 1, e]; })), { c: 'blue', w: 1 }); });
            p.path(var_.map((v, k) => [k, 2 * Math.sqrt(v)]), { c: 'gold', w: 3 }); p.path(var_.map((v, k) => [k, -2 * Math.sqrt(v)]), { c: 'gold', w: 3 });
          });
        },
        info: s => { const a = Math.round(s.a * 10) / 10; return a < 1 ? `稳态方差 1/(1 − a²) = <b>${fmt(1 / (1 - a * a))}</b>` : '<b>a = 1</b>：方差等于步数，一直增大'; }
      },
      {
        sec: 'B 机会约束', title: '允许多大的失手概率',
        q: '高斯噪声没有上界，"绝不越线"做不到，该怎么提要求？',
        why: ['机会约束把风险写成一个数。', '换算成确定性的收紧量，优化照旧。', '日常：出门留够时间，一百次里最多迟到五次｜工业现场：按可靠性指标定安全距离'],
        g: { q: '位置服从高斯分布，标准差 σ。要求越线概率不超过 5%，均值该放在哪？', o: ['比上限低约 1.6σ', '正好放在上限处', '比上限低约 0.05σ'], a: 0, why: '标准正态分布超过 1.645 的概率是 5%。' },
        body: R`<b>机会约束</b>（chance constraint）：\(\Pr(p\le p_{\max})\ge1-\delta\)。\(\delta\) 是允许的违反概率。当 \(p\sim\mathcal N(\bar p,\sigma_p^2)\) 时它<b>等价于</b>\[\bar p\le p_{\max}-\kappa_\delta\,\sigma_p\]单侧标准正态分位数：\(\delta=16\%\) 时 \(\kappa\approx1.0\)；5% 时 1.645；1% 时 2.326；0.1% 时 3.09。`,
        bodyS: '钟形曲线的右边尾巴是"超线"的部分。想让尾巴变小，就把整座钟往左挪。<br>换允许的概率。',
        one: '高斯下机会约束就是把上限收紧 κσ。', next: '这样收紧，实际违反频率真的不超标吗？',
        ex: { q: R`上限 0.05，\(\sigma_p=0.02\)，允许 5%。名义位置最大多少？`, s: [R`\(0.05-1.645\times0.02\)`], a: R`\(0.0171\) 米` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'd', label: '允许违反概率', opts: [['0.5', '50%'], ['0.16', '16%'], ['0.05', '5%'], ['0.01', '1%'], ['0.001', '0.1%']], val: '0.16' }],
        draw(g, s) {
          const kap = s.locked ? 0 : KAP[s.d], p = g.panel(.02, .03, .98, .97, { title: '位置的分布（单位：σ，0 处是上限）', x: [-6, 3.5], y: [-.03, .46], pad: { l: 10, r: 10, t: 28, b: 16 } });
          p.axes({ at: [-6, 0], xt: [-4, -2, 0, 2] });
          const pdf = x => Math.exp(-((x + kap) ** 2) / 2) / Math.sqrt(2 * Math.PI);
          if (!s.locked) p.poly([[0, 0]].concat(range(71, i => [i * .05, pdf(i * .05)])).concat([[3.5, 0]]), { fill: 'red', fa: .5, c: null });
          p.path(range(381, i => { const x = -6 + i * .025; return [x, pdf(x)]; }), { c: 'blue', w: 3 });
          p.line(0, 0, 0, .44, { c: 'red', dash: true });
          if (s.locked) p.text(-3.6, .38, '要挪到哪里？', { bold: 1, c: 'gold' }); else p.dot(-kap, 0, { r: 8, c: 'gold' });
        },
        info: s => `均值放在上限以下 <b>${fmt(KAP[s.d], 3)}σ</b>，红色面积 ${s.d === '0.5' ? '50%' : s.d === '0.16' ? '约 16%' : s.d === '0.05' ? '5%' : s.d === '0.01' ? '1%' : '0.1%'}`
      },
      {
        sec: 'B 机会约束', title: '抽样数一数',
        q: '收紧之后跑 600 次，越线的比例是多少？',
        why: ['理论保证要经得起仿真检验。', '对比让人看清保守程度和风险的交换。', '日常：抽查一批产品估计次品率｜工业现场：上机前先做大量随机仿真'],
        g: { q: '按 5% 收紧后，用同样的高斯噪声跑 600 次。某一时刻越线的次数比例最高约为？', o: ['接近 5%，不超太多', '零，一次都不越线', '约一半，和没收紧一样'], a: 0, why: '名义轨迹贴着收紧后的线，实际分布的尾巴正好越过上限约 5%。' },
        body: R`名义轨迹 \(z\) 守 \(p_{\max}-\kappa\sigma_p\)，\(\sigma_p\) 取方差传播的稳态值；实际输入 \(u=v-K(x-z)\)。这里残差已知为零，只考察噪声。为了让约束一直起作用，从本步起把杯子挪近：上限改为 \(p\le-0.05\)。画面画出部分轨迹；数字是 600 次里<b>单个时刻</b>越线比例的最大值。机会约束说的是每个时刻，不是"整段一次都不越"。`,
        bodyS: '把同一段路开几百遍，数数压线几次。留得多压得少，留得少压得多。<br>切换允许概率。',
        one: '收紧量对应每个时刻的违反概率。', next: '把残差的不确定性也加进收紧量。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'd', label: '允许违反概率', opts: [['0.5', '50%'], ['0.16', '16%'], ['0.05', '5%'], ['0.01', '1%']], val: '0.05' }],
        draw(g, s) {
          const r = mc(s.locked ? '0.05' : s.d);
          const p = L.scope(g, .02, .03, .98, .97, { title: '停车点附近的实际轨迹', x: [1, 4.8], y: [-.14, -.02], xt: [2, 3, 4], yt: [-.1, -.06], cs: [], refs: [{ y: PL, c: 'red' }] });
          if (s.locked) { p.plot(t => PL - r.kap * r.sinf, 1, 4.8, { c: 'green', w: 3, dash: true }); p.text(2.9, -.12, '绿线：收紧后的上限', { bold: 1, c: 'gold' }); return; }
          p.clip(() => { r.runs.slice(0, 40).forEach(tr => p.path(tr.map((v, k) => [k * T, v]), { c: 'blue', w: 1 })); p.plot(t => PL - r.kap * r.sinf, 1, 4.8, { c: 'green', w: 3, dash: true }); });
        },
        info: s => { const r = mc(s.d); return `σ<sub>p</sub> = ${fmt(r.sinf, 4)}，收紧 ${fmt(r.kap * r.sinf, 4)} 米；单时刻越线比例最高 <b>${pct(r.freq)}</b>`; }
      },
      {
        sec: 'C GP-MPC', title: '把握和余量',
        q: '把高斯过程的方差也算进收紧量，会怎样？',
        why: ['这就是高斯过程 MPC 的核心。', '这一步看数据多少有什么影响。', '日常：在熟厨房和生厨房里端汤｜工业现场：赛车、无人机上已有应用'],
        g: { q: '一个数据点都没有和有 30 个数据点相比，预测第 10 步的收紧量哪个大？', o: ['30 个点时的更大', '没有数据时的更大', '两者完全相等'], a: 1, why: '数据少，残差方差大，传播出的位置标准差就大。所以数据少时自动保守，数据多时自动大胆。' },
        body: R`每个预测步的速度噪声方差取\[s_k^2=\sigma_w^2+\sigma_g^2(\bar p_k)\]均值进预测，方差按上一节传播出 \(\sigma_{p,k}\)，约束变成 \(\bar p_k\le p_{\max}-1.645\,\sigma_{p,k}\)。这是<b>高斯过程 MPC</b>（GP-MPC）的简化版：真实的残差在各步之间相关，这里当作独立处理，是一种近似。`,
        bodyS: '知道得越少，给自己留的余量越大。<br>拖数据个数，看下图的余量。',
        one: '均值改预测，方差改约束。', next: '数据从哪来？就从机器人自己每次的运行里来。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '数据个数', min: 0, max: 30, step: 2, val: 0 }],
        draw(g, s) {
          const n = s.locked ? 30 : s.n, r = run('gpm' + n, { model: model(n), kappa: 1.645, pmax: PL });
          if (s.locked) { resPanel(g, .03, .97, null, sample(30), { title: '另一种情况是这 30 个数据点', truth: false }); g.text(.45, .25, '没有数据时，余量比它大还是小？', { bold: 1, c: 'gold' }); return; }
          trace(g, .02, .55, [{ xs: r.xs, c: 'blue' }], { line: PL, title: '停车点附近 p(t)，上限 −0.05', y: [-.22, .03], yt: [-.15, -.05] });
          const m = sigmas(range(11, i => SW * SW + model(n)(r.xs[i + 3][0])[1])).slice(1).map(v => 1.645 * v);
          L.scope(g, .02, .57, .98, .98, { title: '接近坡处的预测余量', x: [1, 10], y: [-.006, .09], xt: [3, 5, 7, 9], yt: [.03, .06], cs: [{ P: m.map((v, i) => [i + 1, v]), c: 'green', w: 3 }] });
        },
        info: s => { const r = run('gpm' + s.n, { model: model(s.n), kappa: 1.645, pmax: PL }); const m = sigmas(range(11, i => SW * SW + model(s.n)(r.xs[i + 3][0])[1]))[10] * 1.645; return `第 10 步余量 <b>${fmt(m, 3)}</b> 米；最远 ${fmt(r.max, 3).replace('-', '−')} 米`; }
      },
      {
        sec: 'C GP-MPC', title: '跑一次，学一次',
        q: '每次运行后把新数据加进高斯过程，性能怎么变？',
        why: ['控制让数据采在真正要去的地方。', '这叫学习型控制的闭环。', '日常：同一条路要走很多遍｜工业现场：重复作业的机械臂每次都留下记录'],
        g: { q: '从没有任何数据开始，跑一次学一次。停车位置会怎样变化？', o: ['停得离目标越来越远', '每一次都停在同一个位置', '从很保守变得靠近停车点'], a: 2, why: '第一次的数据就让方差大降，收紧量变小；以后几次只是小修。' },
        body: R`第 0 次没有数据，残差均值为 0、方差为先验值，收紧很大。每次运行记录 \((p_k,y_k)\)，并入数据再跑下一次（位置几乎重合的点只留一个）。<br><b>第一次的数据就拿到大部分好处</b>：停车点从 −0.070 米挪到约 −0.054 米；之后数据从 14 个增到 28 个，坡顶的标准差继续变小，停车点只再移动几毫米，还会随噪声小幅上下。探索和安全在这里有矛盾：控制器只敢去有把握的地方，数据也就只来自那里。第 0 次最远处仍可能略越过 −0.05：机会约束只保证概率，而且先验的大小是猜的。`,
        bodyS: '第一次小心翼翼停得老远；走过一次就知道坡大概在哪，能停得近多了，再多走几次只是小修。<br>拖运行次数。',
        one: '第一批数据带来大部分好处，之后收益递减。', next: '有了把握就一定对吗？最后看一个反例。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'i', label: '第几次运行', min: 0, max: 3, step: 1, val: 0 }],
        draw(g, s) {
          const it = iterate(s.locked ? 0 : s.i);
          resPanel(g, .02, .42, it.m, null, { title: '当前对坡的认识' });
          trace(g, .44, .98, [{ xs: it.r.xs, c: 'blue' }], { line: PL, title: '停车点附近 p(t)，上限 −0.05', y: [-.22, .03], yt: [-.15, -.05] });
          if (s.locked) g.text(.55, .62, '以后几次会停在哪？', { bold: 1, c: 'gold' });
        },
        info: s => { const it = iterate(s.i); return `第 ${s.i} 次（已有 ${it.n} 个数据，坡顶标准差 ${fmt(Math.sqrt(it.m(-.35)[1]), 4)}）：停在 <b>${fmt(it.r.end, 3).replace('-', '−')}</b> 米，最远 ${fmt(it.r.max, 3).replace('-', '−')} 米`; }
      },
      {
        sec: 'D 边界', title: '地面换了以后',
        q: '学完以后把坡挪了位置，高斯过程的方差会提醒我们吗？',
        why: ['部署以后，环境可能会变。', '要分清方差到底量的是什么。', '日常：走熟了的路上突然结冰｜工业现场：部署时的环境可能和采数据时不同'],
        g: { q: '坡从 p = −0.35 挪到 −0.1，输入范围没变。旧模型在新坡处的方差会？', o: ['会自动明显变大', '变成负数来报警', '保持很小，照样自信'], a: 2, why: '方差公式里只有输入位置，没有新的观测值。它只说明离见过的输入多远，环境变了依然很自信。' },
        body: R`高斯过程的后验方差\[\sigma_g^2(p)=k(p,p)-k_*^\top(K+\sigma^2I)^{-1}k_*\]只用到输入位置 \(p\)，<b>不含任何观测值</b>。补救办法：比较实测残差和预测带，经常落在带外就丢掉旧数据重新学。画面里虚线是现在的真值。`,
        bodyS: '记忆说这里没坡，记忆还很肯定。只有拿现实对一对，才知道记忆过期了。<br>切换坡的位置。',
        one: '小方差不代表模型现在还对；要监控误差。', next: '下一章看强化学习用什么语言描述决策问题。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'c', label: '坡的位置', opts: [['old', '原处'], ['new', '挪到 −0.1']], val: 'old' }],
        draw(g, s) {
          const c = !s.locked && s.c === 'new' ? -.1 : -.35, f = model(30);
          resPanel(g, .02, .46, f, null, { center: c, title: '紫：旧模型　虚线：现在的坡' });
          const r = run('shift' + c, { model: f, kappa: 1.645, center: c, pmax: PL });
          trace(g, .48, .98, [{ xs: r.xs, c: 'blue' }], { line: PL, title: '停车点附近 p(t)，上限 −0.05', y: [-.22, .03], yt: [-.15, -.05] });
          if (s.locked) g.text(.5, .75, '挪坡以后，紫带会变宽吗？', { bold: 1, c: 'gold' });
        },
        info: s => { const c = s.c === 'new' ? -.1 : -.35, f = model(30), r = run('shift' + c, { model: f, kappa: 1.645, center: c, pmax: PL }); return `p = −0.1 处标准差 ${fmt(Math.sqrt(f(-.1)[1]), 4)}；实际残差减预测 <b>${fmt(slope(-.1, c) - f(-.1)[0], 3)}</b>；最远 ${fmt(r.max, 3).replace('-', '−')} 米`; }
      }
    ],
    quiz: [
      { q: '"名义模型 + 学到的残差"这种写法的主要好处是？', o: ['只需学物理模型没解释的部分', '优化问题从此变成线性方程组', '完全不再需要任何实验数据', '约束可以从问题里整个删掉'], a: 0, e: '保留先验知识，数据需求小。' },
      { q: '误差 e⁺ = a·e + w 且 |a| < 1，方差的稳态值是？', o: ['σ² / (1 − a)', 'σ² / (1 − a²)', 'σ² · (1 + a²)', 'σ² · (1 − a²)'], a: 1, e: '解 s = a²s + σ²。' },
      { q: '机会约束里允许的违反概率 δ 变小，高斯情形下的收紧量？', o: ['保持不变', '变小', '先变大后变小', '变大'], a: 3, e: '分位数 κ 随 δ 减小而增大。' },
      { q: 'GP-MPC 中高斯过程的方差主要用来？', o: ['判断优化问题是否为凸', '决定采样周期应取多长', '替换掉代价函数里的权重', '决定约束要收紧多少'], a: 3, e: '均值改预测，方差改约束。' },
      { q: '固定超参数下，高斯过程后验方差取决于？', o: ['控制器的代价权重', '观测到的输出值', '数据的输入位置', '当前时刻的约束'], a: 2, e: '公式里不含 y。' }
    ],
    drills: [
      { en: R`\(e^+=0.8e+w\), \(w\sim\mathcal N(0,0.01)\), \(e_0=0\). Compute \(\operatorname{Var}(e_2)\) and the stationary variance.`, q: R`\(e^+=0.8e+w\)，\(w\sim\mathcal N(0,0.01)\)，\(e_0=0\)。求 \(e_2\) 的方差和稳态方差。`, s: [R`\(\sigma_1^2=0.01\)`, R`\(\sigma_2^2=0.64\times0.01+0.01\)`, R`\(0.01/(1-0.64)\)`], a: R`\(0.0164\)；\(\approx0.0278\)` },
      { en: R`Constraint \(x\le3\), \(x\sim\mathcal N(\bar x,0.25)\), allowed violation probability \(1\%\) (\(\kappa=2.326\)). Give the deterministic constraint on \(\bar x\).`, q: R`约束 \(x\le3\)，\(x\sim\mathcal N(\bar x,0.25)\)，允许违反 1%（\(\kappa=2.326\)）。写出 \(\bar x\) 的确定性约束。`, s: [R`\(\sigma=0.5\)`], a: R`\(\bar x\le3-1.163=1.837\)` },
      { en: R`Nominal model \(v^+=v+0.2u\). Measured: \(v=1.0,\ u=-1,\ v^+=0.83\). What residual sample does this give?`, q: R`名义模型 \(v^+=v+0.2u\)。实测 \(v=1.0,u=-1,v^+=0.83\)。得到的残差样本是多少？`, s: [R`名义预测 \(0.8\)`], a: R`\(y=0.03\)` },
      { en: R`Explain why a small GP posterior variance does not guarantee a correct model after the environment changes.`, q: R`为什么环境变化后，高斯过程方差小并不保证模型正确？`, s: [R`写出后验方差公式`, R`看它用到了哪些量`], a: R`方差只依赖输入位置与核，不含观测值；旧数据覆盖过的位置永远显得有把握。` }
    ],
    summary: [
      { t: '残差学习', d: '只学名义模型漏掉的', f: R`y_k=v_{k+1}-(v_k+Tu_k)` },
      { t: '方差传播', d: '收缩后加噪声', f: R`\Sigma^+=A_{cl}\Sigma A_{cl}^\top+\Sigma_w` },
      { t: '机会约束', d: '高斯下收紧 κσ', f: R`\bar p\le p_{\max}-\kappa_\delta\sigma_p` },
      { t: 'GP-MPC', d: '均值进预测，方差进约束', f: R`s_k^2=\sigma_w^2+\sigma_g^2(\bar p_k)` },
      { t: '局限', d: '自信不等于正确', f: R`\sigma_g^2\ \text{与}\ y\ \text{无关}` }
    ],
    read: [
      { b: 'rmd', s: '讲随机 MPC 的部分', t: '看机会约束的处理方式' },
      { b: 'gp', s: '讲学习型 MPC 的部分', t: '看残差模型和安全性' }
    ]
  });
})();
