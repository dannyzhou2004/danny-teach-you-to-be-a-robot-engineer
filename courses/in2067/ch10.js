/* IN2067 第 10 章：动力学模型的性质与仿真；轨迹生成（三次、五次、抛物线过渡、经过点、笛卡尔直线） */
(function () {
  const { rot2, mul, T: tr, inv, fmt, seg, rad, add, sub, scale, lerp, clamp, norm } = LA, PI = Math.PI, L = LIB_in2067, deg = L.deg, D = LA.deg, G = 9.81;
  const c = Math.cos, sn = Math.sin, la = [.5, .4], ROD = { l1: .5, l2: .4, r1: .25, r2: .2, m1: 3, m2: 2, I1: 3 * .25 / 12, I2: 2 * .16 / 12, g: G };
  const nice = m => { const k = 10 ** Math.floor(Math.log10(m)), r = m / k; return (r >= 5 ? 5 : r >= 2 ? 2 : 1) * k; };
  /* 右侧叠放三张曲线：角度、速度、加速度。sets = [{f: t→[q,v,a], c}] */
  const tri = (g, u, Tm, sets, o = {}) => { const X = LA.linspace(0, Tm, 161), Y = sets.map(s => X.map(x => s.f(x))), x0 = o.x0 == null ? .42 : o.x0; ['角度（°）', '速度（°/s）', '加速度（°/s²）'].forEach((n, i) => { const v = Y.flatMap(S => S.map(y => y[i])).concat(i ? [0] : []), hi0 = Math.max(...v), lo0 = Math.min(...v), pd = Math.max(1, (hi0 - lo0) * .14), lo = lo0 < -1e-6 || i === 0 ? lo0 - pd : 0, hi = hi0 + pd, st = nice(Math.max(Math.abs(hi), Math.abs(lo)) * .8), p = L.scope(g, x0, i * .337, 1, (i + 1) * .337 - .012, { title: n, x: [0, Tm], y: [lo, hi], xt: i === 2 ? LA.range(Math.floor(Tm) + 1, k => k).slice(1) : [], yt: (lo < 0 ? [-st, st] : [st]).filter(z => z > lo && z < hi), cs: Y.map((S, k) => ({ P: X.map((x, j) => [x, S[j][i]]), c: sets[k].c, w: sets[k].w || 3 })), refs: (o.refs && o.refs[i]) || [] }); p.line(u, lo, u, hi, { c: 'gray', dash: true, w: 1.5 }); sets.forEach(s => p.dot(u, s.f(u)[i], { r: 5, c: s.c })); }); };
  const cubic = (q0, q1, T) => t => { const d = q1 - q0, a = 3 * d / T / T, b = -2 * d / T ** 3; return [q0 + a * t * t + b * t ** 3, 2 * a * t + 3 * b * t * t, 2 * a + 6 * b * t]; };
  const quint = (q0, q1, T) => t => { const d = q1 - q0, u = t / T; return [q0 + d * (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5), d / T * (30 * u * u - 60 * u ** 3 + 30 * u ** 4), d / T / T * (60 * u - 180 * u * u + 120 * u ** 3)]; };
  const lspb = (q0, q1, T, a) => { const d = q1 - q0, s = Math.sign(d) || 1, A = Math.max(a, 4 * Math.abs(d) / T / T), tb = T / 2 - Math.sqrt(Math.max(0, A * A * T * T - 4 * A * Math.abs(d))) / (2 * A), V = s * A * tb, f = t => t < tb ? [q0 + .5 * s * A * t * t, s * A * t, s * A] : t > T - tb ? [q1 - .5 * s * A * (T - t) ** 2, s * A * (T - t), -s * A] : [q0 + V * (t - tb / 2), V, 0]; f.tb = tb; f.V = V; f.A = A; return f; };

  RCI.chapter(10, {
    title: '动力学模型与轨迹', en: 'Dynamic Model and Trajectories',
    intro: { need: R`第 9 章的 \(\boldsymbol\tau=\mathbf M\ddot{\mathbf q}+\mathbf V+\mathbf G\)；第 5 章逆运动学；第 6 章奇异。`, goals: ['写出带摩擦的完整动力学方程，并检查 M 是否合理', '由力矩解出加速度，一步步积分，做出仿真', '把动力学换到手的坐标里，分析推力方向和末端运动方向的关系', '求三次多项式和带抛物线过渡的直线的全部系数', '比较关节空间与笛卡尔空间轨迹，说出后者的三个隐患'] },
    steps: [
      {
        sec: 'A 模型性质', title: '完整方程：再加上摩擦',
        why: ['推导出的模型没有摩擦，真机的减速器却处处有摩擦。', '把它补进去，模型预测的力矩才对得上实测。', '日常：推沉柜子，起步最费劲，动起来就轻了｜工业现场：换油或天冷时关节摩擦变化，机器人要重新辨识参数'],
        q: '第 9 章的方程，拿到真实机器人上还缺什么？',
        body: R`完整的动力学方程：\[\boldsymbol\tau=\mathbf M(\mathbf q)\ddot{\mathbf q}+\mathbf V(\mathbf q,\dot{\mathbf q})+\mathbf G(\mathbf q)+\boldsymbol\tau_f(\dot{\mathbf q})\]摩擦常用两部分之和：\[\tau_f=\underbrace{b\,\dot q}_{\text{黏性}}+\underbrace{f_c\,\mathrm{sgn}(\dot q)}_{\text{库仑}}\]<b>黏性摩擦</b>随速度成比例，像在油里搅动；<b>库仑摩擦</b>大小固定，只看方向，\(\mathrm{sgn}\) 取正负号。静止时重力矩若小于 \(f_c\)，手臂就<b>停在半空</b>不下来。<br>\(b,f_c\) 要靠实验测。结构柔性、齿轮间隙，这个模型仍没有包括。`,
        bodyS: '自行车不蹬了会慢慢停：<b>空气和轴承</b>让它越快越受阻，<b>刹车片</b>则不管快慢都一样卡着。<br>松开手臂让它摆。只有第一种阻力时，它越摆越小，最后停在最低处；加上第二种，它可能<b>卡在半路</b>，还没到最低点就不动了。',
        one: '真实模型 = 惯性 + 离心科氏 + 重力 + 摩擦。', next: '方程里的 M 有什么特点，怎样快速看出它写错了？',
        ex: { q: R`一关节 \(I=0.48\)，\(mgr=11.77\) N·m，\(b=0.5\)，\(f_c=0.4\)。\(\theta=60^\circ\)、\(\dot\theta=1\) rad/s 时电机出 8 N·m，角加速度多大？`, s: [R`重力 \(11.77\times0.5=5.89\)；摩擦 \(0.5\times1+0.4=0.9\)`, R`\(\ddot\theta=(8-5.89-0.9)/0.48\)`], a: R`\(2.53\) rad/s²` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'b', label: R`黏性 \(b\)`, min: 0, max: 2, step: .05, val: .25 }, { k: 'fc', label: R`库仑 \(f_c\)（N·m）`, min: 0, max: 4, step: .1, val: 1 }],
        draw(g, s, t) {
          const I = .48, K = 11.772, h = .004, Tm = 8, key = s.b + '|' + s.fc; if (s.key !== key) { s.key = key; const sim = (b, fc) => { let q = .3, w = 0; const P = []; for (let i = 0; i <= Tm / h; i++) { if (i % 5 === 0) P.push([i * h, q, w]); w += (-K * c(q) - b * w) / I * h; const dv = fc / I * h; w = Math.abs(w) <= dv ? 0 : w - Math.sign(w) * dv; q += w * h; } return P; }; s.S = sim(s.b, s.fc); s.Z = s.Z || sim(0, 0); }
          const u = t % Tm, i = Math.min(s.S.length - 1, Math.floor(u / (h * 5))), [, q, w] = s.S[i], z0 = s.Z[i], a = g.panel(0, 0, .5, .56, { x: [-.85, .85], y: [-.75, .45], free: false, frame: false }), tf = w ? s.b * w + s.fc * Math.sign(w) : clamp(-K * c(q), -s.fc, s.fc); L.arm(a, [z0[1]], [.6], { w: 11, c: 'gray', a: .3 }); L.arm(a, [q], [.6], { w: 15, base: false }); s.r = [q, w, tf, Math.abs(K * c(q)) <= s.fc]; const M = Math.max(2, s.b * 8 + s.fc) * 1.15;
          const f = L.scope(g, .53, .02, 1, .54, { title: '摩擦力矩（横轴：角速度）', x: [-8, 8], y: [-M, M], xt: [-4, 4], yt: [-nice(M * .7), nice(M * .7)], cs: [{ P: LA.linspace(-8, -.001, 9).map(x => [x, s.b * x - s.fc]), c: 'red', w: 3 }, { P: LA.linspace(.001, 8, 9).map(x => [x, s.b * x + s.fc]), c: 'red', w: 3 }, { P: [[0, -s.fc], [0, s.fc]], c: 'red', w: 3 }] }); f.dot(clamp(w, -8, 8), clamp(tf, -M, M), { r: 6, c: 'orange' });
          const z = L.scope(g, 0, .6, 1, 1, { title: '角度（°）；蓝：有摩擦，灰：没有摩擦', x: [0, Tm], y: [-215, 40], xt: [2, 4, 6], yt: [-180, -90], xl: 't', cs: [{ P: s.Z.map(p => [p[0], D(p[1])]), c: 'gray', a: .6, w: 2 }, { P: s.S.map(p => [p[0], D(p[1])]), c: 'blue', w: 3 }], refs: [{ y: -90, c: 'green', label: '最低点' }] }); z.dot(u, D(q), { r: 5, c: 'blue' });
        },
        info: s => s.r ? `θ = ${fmt(D(s.r[0]), 0)}°　角速度 ${fmt(s.r[1])} rad/s　摩擦 <b>${fmt(s.r[2])}</b> N·m${s.r[1] === 0 && s.r[3] && Math.abs(D(s.r[0]) + 90) > 1.5 ? '（卡住了）' : ''}` : ''
      },
      {
        sec: 'A 模型性质', title: 'M 永远对称、正定',
        why: ['推导几页纸，难免写错一项，需要快速检查的办法。', '这两条性质保证 M 一定有逆，仿真和控制才算得下去。', '日常：对账单时先看总数是不是负的，是就一定算错了｜工业现场：辨识出的参数若让 M 不正定，控制器会算出荒唐的力矩'],
        q: R`怎样一眼看出 \(\mathbf M\) 写错了？`,
        body: R`动能可以写成 \(K=\tfrac12\dot{\mathbf q}^{\top}\mathbf M\,\dot{\mathbf q}\)。只要手臂在动，动能就大于 0，所以<br>· <b>对称</b>：\(M_{12}=M_{21}\)；<br>· <b>正定</b>（positive definite）：对任意非零 \(\dot{\mathbf q}\)，\(\dot{\mathbf q}^{\top}\mathbf M\dot{\mathbf q}>0\)。<br>2×2 的判据：\(M_{11}>0\) 且 \(\det\mathbf M>0\)。<br>几何含义：画面里等动能线是一圈圈<b>椭圆</b>；动量箭头 \(\mathbf M\dot{\mathbf q}\) 和 \(\dot{\mathbf q}\) 的夹角永远<b>小于 90°</b>。正定还保证 \(\mathbf M^{-1}\) 存在，加速度总能算出来。`,
        bodyS: '地形图上的碗：中间是"静止"，往任何方向走都是<b>上坡</b>，也就是任何动作都要花能量。如果某个方向是下坡，等于动起来反而赚能量，这不可能，说明公式写错了。<br>拖动蓝点选一种动作，看能量总是正的。',
        one: '动能总为正，所以 M 对称正定，必有逆。', next: 'M 会随姿势变化，V 就是这样来的。它们之间有什么约定？',
        ex: { q: R`\(\mathbf M=\begin{bmatrix}0.857&0.107\\0.107&0.107\end{bmatrix}\)，是否正定？同学写成 \(\begin{bmatrix}0.107&0.307\\0.307&0.107\end{bmatrix}\) 呢？`, s: [R`第一个：\(0.857>0\)，\(\det=0.0917-0.0114=0.080>0\)`, R`第二个：\(\det=0.0114-0.0942<0\)`], a: '第一个正定；第二个不是，一定推错了' },
        scene: '2d', view: { x: [-3.6, 3.6], y: [-3, 3] }, drag: '拖动蓝点改变两个关节的速度',
        knobs: [{ k: 'q2', label: R`\(\theta_2\)`, min: 0, max: 180, step: 5, val: 40, fmt: deg }],
        init(s) { s.p = [.8, .7]; s.D = L.dyn(ROD); },
        draw(g, s) {
          const M = s.D.M([0, rad(s.q2)]), E = LA.eigSym(M), Ko = v => .5 * LA.dot(v, mul(M, v)), el = K => LA.range(61, i => { const a = i / 60 * 2 * PI, x = Math.sqrt(2 * K / E.w[0]) * c(a), y = Math.sqrt(2 * K / E.w[1]) * sn(a); return [E.V[0][0] * x + E.V[0][1] * y, E.V[1][0] * x + E.V[1][1] * y]; }); g.axes({ xl: '肩速度', yl: '肘速度', at: [0, 0] }); (g.narrow ? [.05, .15, .35, .7, 1.2].filter(K => el(K).every(p => Math.abs(p[1]) <= 3)) : [.05, .15, .35, .7, 1.2]).forEach((K, i) => g.path(el(K), { close: true, c: 'gold', w: 2, a: .9 - i * .12 })); const K = Ko(s.p), m = mul(M, s.p); if (g.narrow) g.path(el(K).map(p => [p[0], clamp(p[1], -3, 3)]), { close: true, c: 'orange', w: 3.5, fill: 'orange', fa: .08 }); else g.path(el(K), { close: true, c: 'orange', w: 3.5, fill: 'orange', fa: .08 }); g.arrow(0, 0, ...s.p, { c: 'blue', w: 4 }); if (norm(m) > .02) g.arrow(0, 0, m[0] * 1.5, m[1] * 1.5, { c: 'purple', w: 4, label: '动量 Mq̇' }); g.handle('p', s.p, { c: 'blue', label: '速度 q̇', min: [-3, -2.6], max: [3, 2.6] }); s.r = [K, M, norm(m) && norm(s.p) ? D(Math.acos(clamp(LA.dot(m, s.p) / norm(m) / norm(s.p), -1, 1))) : 0];
        },
        info: s => s.r ? `K = <b class="ok">${fmt(s.r[0], 3)}</b> J，恒为正　det M = ${fmt(LA.det(s.r[1]), 3)}　两箭头夹角 ${fmt(s.r[2], 0)}°` : ''
      },
      {
        sec: 'A 模型性质', title: '离心和科氏力不产生能量',
        q: '那些复杂的速度项，会不会凭空给手臂加能量？',
        why: ['后面证明控制器稳定，靠的就是这条性质。', '它也是仿真程序的体检：能量账不平，代码就有错。', '日常：过山车只在轨道上换方向，不会自己越跑越快｜工业现场：调试新写的动力学库，第一项测试就是看能量守不守恒'],
        body: R`把速度项写成 \(\mathbf V=\mathbf C(\mathbf q,\dot{\mathbf q})\,\dot{\mathbf q}\)。只要 \(\mathbf C\) 取法合适，\[\dot{\mathbf M}-2\mathbf C\ \text{是反对称矩阵}\]反对称矩阵对任意 \(\mathbf x\) 满足 \(\mathbf x^{\top}\mathbf A\mathbf x=0\)。结果是总能量只由电机和摩擦改变：\[\frac{d}{dt}(K+U)=\dot{\mathbf q}^{\top}(\boldsymbol\tau-\boldsymbol\tau_f)\]右边是输入的<b>功率</b>，\(\mathbf V\) 完全没有出现。<br>画面：手臂断电自由摆动，\(K\) 和 \(U\) 剧烈变化，总和始终是一条水平线；加上摩擦，总和才往下掉。`,
        bodyS: '两截手臂乱甩，看上去毫无规律，可是<b>总能量一直不变</b>（最粗的那条是平的）。那些"往外甩、往旁边带"的力，只是把能量从一根杆搬到另一根杆，自己一分不添，一分不拿。<br>打开摩擦，粗线才开始往下走。',
        one: '速度项只搬运能量，总能量只由电机和摩擦改变。', next: '有了模型，怎样让电脑算出手臂接下来怎么动？',
        hard: R`2R 的一种取法，\(h=m_2l_1r_2s_2\)：\[\mathbf C=\begin{bmatrix}-h\dot\theta_2&-h(\dot\theta_1+\dot\theta_2)\\h\dot\theta_1&0\end{bmatrix},\quad\dot{\mathbf M}=\begin{bmatrix}-2h\dot\theta_2&-h\dot\theta_2\\-h\dot\theta_2&0\end{bmatrix}\]\[\dot{\mathbf M}-2\mathbf C=\begin{bmatrix}0&h(2\dot\theta_1+\dot\theta_2)\\-h(2\dot\theta_1+\dot\theta_2)&0\end{bmatrix}\]能量：\(\dot K=\dot{\mathbf q}^{\top}\mathbf M\ddot{\mathbf q}+\tfrac12\dot{\mathbf q}^{\top}\dot{\mathbf M}\dot{\mathbf q}\)，代入 \(\mathbf M\ddot{\mathbf q}=\boldsymbol\tau-\boldsymbol\tau_f-\mathbf C\dot{\mathbf q}-\mathbf G\)，\(\mathbf C\) 与 \(\dot{\mathbf M}\) 合成上面的反对称矩阵，消失；\(-\dot{\mathbf q}^{\top}\mathbf G=-\dot U\)，移项即得。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'q1', label: '松手时的肩角', min: -60, max: 90, step: 5, val: 40, fmt: deg }, { type: 'chips', k: 'fr', label: '摩擦', opts: [[0, '没有'], [.25, '有']], val: 0 }],
        init(s) { s.D = L.dyn(ROD); },
        draw(g, s, t) {
          const Tm = 8, h = .005, key = s.q1 + '|' + s.fr; if (s.key !== key) { s.key = key; let x = [rad(s.q1), 1, 0, 0]; s.S = []; for (let i = 0; i <= Tm / h; i++) { if (i % 4 === 0) { const q = x.slice(0, 2), d = x.slice(2), K = s.D.K(q, d), U = s.D.U(q); s.S.push([i * h, K, U, K + U, ...q]); } x = s.D.step(x, (q, d) => scale(d, -s.fr), h); } }
          const u = t % Tm, r = s.S[Math.min(s.S.length - 1, Math.floor(u / (h * 4)))], p = g.panel(0, 0, 1, .55, { x: [-1.7, 1.7], y: [-.98, .98], free: false, frame: false }), q = [r[4], r[5]]; s.r = r; const tail = s.S.filter(z => z[0] <= u && z[0] > u - .8).map(z => L.fk([z[4], z[5]], la)[2]); if (tail.length > 1) p.path(tail, { c: 'red', w: 2, a: .4 }); L.arm(p, q, la, { c: ['blue', 'teal'], w: 13 });
          const z = L.scope(g, 0, .59, 1, 1, { title: '能量（J）；蓝：动能 K，绿：势能 U，粗线：合计', x: [0, Tm], y: [-28, 48], xt: [2, 4, 6], yt: [-20, 20, 40], xl: 't', cs: [{ P: s.S.map(z => [z[0], z[1]]), c: 'blue' }, { P: s.S.map(z => [z[0], z[2]]), c: 'green' }, { P: s.S.map(z => [z[0], z[3]]), c: 'ink', w: 3.5 }] }); z.line(u, -28, u, 48, { c: 'purple', dash: true });
        },
        info: s => s.r ? `K = ${fmt(s.r[1], 1)}　U = ${fmt(s.r[2], 1)}　K + U = <b>${fmt(s.r[3], 2)}</b> J` : ''
      },
      {
        sec: 'B 仿真', title: '正向动力学：给力矩，算运动',
        g: { q: R`电机只输出 \(\mathbf G(\mathbf q)\)，正好抵消重力，除此之外什么也不做。推一下手臂，它会怎样（没有摩擦）？`, o: ['马上停住，保持在新的姿势', '自己慢慢弹回原来的位置', '像在太空里一样一直漂下去'], a: 2, why: '重力被抵消，又没有摩擦，就没有东西让它停下来。抵消重力不等于位置控制，想停住还需要反馈，下一章会讲。' },
        why: ['控制器先在电脑里试，不会撞坏真机。', '给出力矩，算出每一刻的角度，就是仿真器做的事。', '日常：赛车游戏每一帧都在算车的下一个位置｜工业现场：数字孪生和强化学习训练，一秒要算成千上万步'],
        q: '已知电机力矩，怎样预测手臂怎么动？',
        body: R`两个方向的问题：<br>· <b>逆动力学</b>：已知运动求力矩，前两章在做；<br>· <b>正向动力学</b>（forward dynamics）：已知力矩求加速度，\[\ddot{\mathbf q}=\mathbf M^{-1}(\mathbf q)\left[\boldsymbol\tau-\mathbf V-\mathbf G-\boldsymbol\tau_f\right]\]然后反复三步：<br>① 用现在的 \(\mathbf q,\dot{\mathbf q}\) 算 \(\ddot{\mathbf q}\)；<br>② \(\dot{\mathbf q}\leftarrow\dot{\mathbf q}+\ddot{\mathbf q}\,\Delta t\)；<br>③ \(\mathbf q\leftarrow\mathbf q+\dot{\mathbf q}\,\Delta t\)。<br>这样先更新速度、角度用<b>新</b>速度，叫<b>半隐式欧拉</b>；角度改用这一步开始时的<b>旧</b>速度，叫<b>显式欧拉</b>。例：静止起步，\(\ddot q=2\)，\(\Delta t=0.1\) s，两步后半隐式得 \(q=0.06\)，显式得 0.02，真值 0.04。<br>画面按这个循环实时算，每一小步换用下一步要讲的 RK4。下方方框图：力矩进去，积分两次，角度出来，再回到起点。`,
        bodyS: '翻页动画：根据这一页的<b>位置和速度</b>，算出下一页该画在哪，一页接一页，手臂就动起来了。<br>三种电机指令试一遍：断电就垂下来乱甩；只抵消重力就像在太空里漂；给固定的力矩就一直加速。都没有人管"要停在哪"。',
        one: '由力矩算加速度，积分两次得角度，循环往复。', next: '每一步取多长合适？取大了会怎样？',
        ex: { q: R`均匀杆 2R，\(\theta=(0^\circ,90^\circ)\) 静止，力矩 \((20,\,0)\) N·m。求加速度。（\(\mathbf M=\begin{bmatrix}0.857&0.107\\0.107&0.107\end{bmatrix}\)，\(\mathbf G=(17.17,\,0)\)）`, s: [R`右边 \(=(2.83,\ 0)\)`, R`第 2 行：\(\ddot\theta_1+\ddot\theta_2=0\)`, R`第 1 行：\((0.857-0.107)\ddot\theta_1=2.83\)`], a: R`\(\ddot\theta=(3.78,\,-3.78)\) rad/s²：前臂朝向瞬间不变` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '电机', opts: [['off', '断电'], ['g', '只抵消重力'], ['c', '固定力矩']], val: 'g', on: (v, s) => { s.x = null; } }, { type: 'button', label: '推一下', on(s) { if (s.x) { s.x[2] += .8; s.x[3] -= 1; } } }, { type: 'button', label: '重新开始', on(s) { s.x = null; } }],
        init(s) { s.D = L.dyn(ROD); },
        draw(g, s, t, dt) {
          if (!s.x || t < .05) { s.x = [.4, .8, s.m === 'g' ? .7 : 0, s.m === 'g' ? -.9 : 0]; s.H = []; } const f = q => s.m === 'g' ? s.D.G(q) : s.m === 'c' ? [16, 3] : [0, 0]; if (!s.locked) for (let i = 0; i < 6; i++) s.x = s.D.step(s.x, f, Math.min(dt || 0, .04) / 6); if (norm(s.x.slice(2)) > 60) s.x = null; const x = s.x || [.4, .8, 0, 0], q = x.slice(0, 2), p = g.panel(0, 0, 1, .7, { x: [-1.35, 1.35], y: [-.98, .98], free: false, frame: false }), P = L.fk(q, la); s.H.push(P[2]); if (s.H.length > 90) s.H.shift(); if (s.H.length > 1) p.path(s.H, { c: 'red', w: 2, a: .35 }); L.arm(p, q, la, { c: ['blue', 'teal'], w: 14 }); s.r = [f(q), s.D.acc(q, x.slice(2), f(q))];
          const b = g.panel(0, .74, 1, 1, { x: [0, 10], y: [0, 2.4], frame: false }); const B = (x, w, n, k) => b.box(x, 1.5, w, .8, n, { fill: 'panel', c: k }); B(2.7, 2.6, '算加速度', 'orange'); B(5.5, 1.3, '积分', 'blue'); B(7.7, 1.3, '积分', 'blue'); b.arrow(.2, 1.5, 1.35, 1.5, { c: 'ink', w: 3 }); b.text(.7, 1.5, '力矩', { dy: -14, bold: 1, fs: 13 }); b.arrow(4.05, 1.5, 4.8, 1.5, { c: 'ink', w: 3 }); b.arrow(6.2, 1.5, 7, 1.5, { c: 'ink', w: 3 }); b.text(6.6, 1.5, '速度', { dy: -14, bold: 1, fs: 13 }); b.arrow(8.4, 1.5, 9.7, 1.5, { c: 'ink', w: 3 }); b.text(9, 1.5, '角度', { dy: -14, bold: 1, fs: 13 }); b.path([[9, 1.5], [9, .4], [2.7, .4]], { c: 'gray', w: 2.5 }); b.path([[6.6, 1.5], [6.6, .4]], { c: 'gray', w: 2.5 }); b.arrow(2.7, .4, 2.7, 1.05, { c: 'gray', w: 2.5 });
        },
        info: s => s.r ? `力矩 (${s.r[0].map(v => fmt(v, 1)).join(', ')}) N·m → 加速度 (<b>${s.r[1].map(v => fmt(v, 1)).join(', ')}</b>) rad/s²` : ''
      },
      {
        sec: 'B 仿真', title: '步长太大，仿真会"凭空加速"',
        why: ['仿真是一步步近似，每一步都有误差，误差会累积。', '选错方法或步长，会得到看似合理却完全错误的结果。', '日常：下楼梯一步跨太大容易踩空｜工业现场：控制器在仿真里"发散"，先别怪控制器，把步长减半再试一次'],
        q: '积分的步长取多大，结果才可信？',
        body: R`最简单的<b>显式欧拉法</b>：角度和速度都用这一步开始时的值更新。摆在弯道上，每一步沿切线冲出去一点，能量越积越多；上一步的半隐式只换了顺序，步长不大时能量只在真值附近摆动。<br><b>四阶龙格–库塔</b>（RK4）：一步之内试探四个点，再加权平均，误差大约与 \(\Delta t^4\) 成比例，步长减半，误差降到约十六分之一；欧拉法只降到一半。<br>三个判断方法：① 步长减半，结果应当几乎不变；② 没有摩擦和电机时，总能量应当不变；③ 步长要远小于系统最快的振动周期。`,
        bodyS: '闭着眼走弯道：每走几步才睁眼看一次。看得勤，就能贴着弯道走；看得少，每次都<b>冲出去一点</b>，越跑越偏。<br>橙色手臂用简单办法算，步子一大，竟然越荡越高，像有人在推它。蓝色手臂换了聪明的算法，同样的步子还是准的。',
        one: '步长减半结果不变，才算可信。', next: '回到真实任务：手碰到东西时，它"有多重"？',
        ex: { q: R`一关节 \(I=0.5\)，重力矩 5 N·m（近似不变），电机 6 N·m，从静止开始，\(\Delta t=0.1\) s。用显式欧拉法走两步。`, s: [R`\(\ddot\theta=(6-5)/0.5=2\)；每一步里，角度和速度都用这一步开始时的值来更新`, R`第 1 步：\(\theta=0+0\times0.1=0\)，\(\dot\theta=0.2\)`, R`第 2 步：\(\theta=0+0.2\times0.1=0.02\)，\(\dot\theta=0.4\)`], a: R`\(\theta=0.02\) rad；真实值 \(\tfrac12\times2\times0.2^2=0.04\) rad，差一半，说明步长太粗（半隐式会得 0.06，偏大同样多）` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'h', label: R`步长 \(\Delta t\)（s）`, min: .005, max: .12, step: .005, val: .04, fmt: v => fmt(v, 3) }],
        draw(g, s, t) {
          const Tm = 6, w2 = 1.5 * G / .6, f = x => [x[1], -w2 * c(x[0])], x0 = [-.4, 0]; if (s.k !== s.h) { s.k = s.h; const run = (h, m) => { let x = x0; const P = [[0, x[0]]]; for (let i = 1; i <= Tm / h; i++) { x = m ? LA.rk4(f, x, h) : add(x, f(x), h); P.push([i * h, x[0]]); } return P; }; s.E = run(s.h, 0); s.R = run(s.h, 1); s.Z = s.Z || run(.002, 1); }
          const u = t % Tm, at = P => P[Math.min(P.length - 1, Math.floor(u / (P[1][0] - P[0][0])))][1], p = g.panel(0, 0, 1, .5, { x: [-1.4, 1.4], y: [-.78, .7], free: false, frame: false }); L.arm(p, [at(s.E)], [.6], { x: -.7, c: 'orange', w: 14 }); L.arm(p, [at(s.R)], [.6], { x: .7, c: 'blue', w: 14 }); p.text(-.7, .5, '显式欧拉', { c: 'orange', bold: 1, dy: -22 }); p.text(.7, .5, 'RK4', { c: 'blue', bold: 1, dy: -22 });
          const Q = P => P.map(p => [p[0], D(p[1])]), z = L.scope(g, 0, .54, 1, 1, { title: '角度（°）；灰粗线：准确结果，橙：显式欧拉，蓝：RK4', x: [0, Tm], y: [-260, 120], xt: [1, 2, 3, 4, 5], yt: [-180, -90, 90], xl: 't', cs: [{ P: Q(s.Z), c: 'gray', w: 8, a: .35 }, { P: Q(s.E), c: 'orange', w: 2.5 }, { P: Q(s.R), c: 'blue', w: 2.5 }] }); z.line(u, -260, u, 120, { c: 'purple', dash: true }); s.e = [Math.max(...s.E.map(p => p[1])), Math.max(...s.R.map(p => p[1]))];
        },
        info: s => s.e ? `起点 −23°，没有摩擦，之后不该超过它。最高摆到：显式欧拉 <b class="${D(s.e[0]) > -20 ? 'no' : 'ok'}">${fmt(D(s.e[0]), 0)}°</b>，RK4 <b class="ok">${fmt(D(s.e[1]), 0)}°</b>` : ''
      },
      {
        sec: 'B 仿真', title: '在手上看：推它一下，它往哪动',
        g: { q: '机械臂放在光滑桌面上，电机全部断电。用手指推它的末端，末端会朝哪个方向加速？', o: ['总是顺着手指推的方向走', '一般会偏向一边，看姿势', '原地不动，关节把力卸掉了'], a: 1, why: '沿前臂方向推，要带动两根杆，"很重"；横着推，只要转动前臂，"很轻"。斜着推，轻的方向动得多，于是跑偏。' },
        why: ['力控制和人机协作关心的是手，不是关节。', '换到手的坐标里，才能问"手有多重"。', '日常：推超市购物车、推一扇门，都是在手上感受它｜工业现场：碰撞安全评估算的"等效质量"，就是这个矩阵'],
        q: '从手上看，这台机械臂有多重？',
        body: R`手的加速度 \(\ddot{\mathbf x}=\mathbf J\ddot{\mathbf q}+\dot{\mathbf J}\dot{\mathbf q}\)，力矩 \(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\)。代入动力学方程，得到同样形状的式子：\[\mathbf F=\mathbf M_x(\mathbf q)\,\ddot{\mathbf x}+\mathbf V_x+\mathbf G_x\]\[\mathbf M_x=\mathbf J^{-\top}\mathbf M\,\mathbf J^{-1},\qquad\mathbf G_x=\mathbf J^{-\top}\mathbf G\]\(\mathbf M_x\) 是手上感到的<b>等效质量</b>，它是矩阵，不同方向轻重不同。质量集中在杆端的 2R 臂，写在前臂坐标系 {3} 里特别简单：\[{}^{3}\mathbf M_x=\begin{bmatrix}m_2+m_1/s_2^2&0\\0&m_2\end{bmatrix}\]接近奇异（\(s_2\to0\)）时，沿前臂方向<b>变得无穷重</b>。`,
        bodyS: '推一辆轮子卡住一半的手推车：顺着轮子推很轻，横着推很重；斜着推，它就自己拐向轻的那边。<br>红箭头是你推的方向，蓝箭头是它真正动的方向。转动推力，只有两个特殊方向上，它们才重合：正好顺着或横着前臂。',
        one: '在手上看，机械臂各个方向的"重量"不一样。', next: '模型会用了。接下来：目标有了，路上每一刻该在哪？',
        ex: { q: R`\(m_1=3,\ m_2=2\) kg，\(\theta_2=30^\circ\)。沿前臂、横着前臂各推 10 N，加速度多大？`, s: [R`沿前臂：\(2+3/0.25=14\) kg`, '横着：2 kg'], a: R`\(0.71\) 和 \(5\) m/s²，差 7 倍` },
        scene: '2d', view: { x: [-.45, 1.45], y: [-.4, 1.15] },
        knobs: [{ k: 'a', label: '推力方向', min: -180, max: 180, step: 5, val: 100, fmt: deg }, { k: 'q2', label: R`\(\theta_2\)`, min: 10, max: 170, step: 5, val: 40, fmt: deg }],
        draw(g, s) {
          const q = [.25, rad(s.q2)], M = L.dyn({ l1: .5, l2: .4, r1: .5, r2: .4, m1: 3, m2: 2, I1: 0, I2: 0, g: 0 }).M(q), J = L.jac(q, la), W = mul(mul(J, inv(M)), tr(J)), e = L.fk(q, la)[2], f = [c(rad(s.a)), sn(rad(s.a))], a = mul(W, f), k = .85; s.r = [s.a, D(Math.atan2(a[1], a[0])), 1 / norm(a)]; L.arm(g, q, la, { c: ['blue', 'teal'], w: 7, tip: false }); const P = L.fk(q, la); g.dot(...P[1], { r: 12, c: 'blue', ring: 'white', label: '3 kg', dy: 28 }); g.dot(...P[2], { r: 10, c: 'teal', ring: 'white' }); if (s.locked) { g.arrow(e[0] - f[0] * .34, e[1] - f[1] * .34, e[0] - f[0] * .06, e[1] - f[1] * .06, { c: 'red', w: 6 }); g.text(e[0] - f[0] * .34, e[1] - f[1] * .34, '推', { c: 'red', bold: 1, dy: 18 }); return; }
          g.path(LA.range(61, i => { const z = i / 60 * 2 * PI, v = mul(W, [c(z), sn(z)]); return [e[0] + v[0] * k, e[1] + v[1] * k]; }), { close: true, fill: 'blue', fa: .08, c: 'blue', w: 2 }); g.arrow(...e, e[0] + f[0] * .38, e[1] + f[1] * .38, { c: 'red', w: 5, label: '推力' }); g.arrow(...e, e[0] + a[0] * k, e[1] + a[1] * k, { c: 'blue', w: 6, label: '加速度' });
        },
        info: s => s.r && !s.locked ? `推力 ${deg(s.r[0])}，加速度方向 <b>${fmt(s.r[1], 0)}°</b>，每 1 N 得到 ${fmt(1 / s.r[2], 2)} m/s²` : ''
      },
      {
        sec: 'C 关节轨迹', title: '三次多项式：柔和起步，柔和停下',
        g: { q: '用三次多项式让关节 2 秒转 90°，起止速度都是 0。中途的最高速度是平均速度（45°/s）的几倍？', o: ['1 倍', '1.5 倍', '2 倍'], a: 1, why: R`速度曲线是一条抛物线，两头为 0。抛物线的峰值正好是平均值的 1.5 倍：\(67.5^\circ/s\)。` },
        why: ['直接命令"跳到 90°"，电机会猛冲，机械会剧烈抖动。', '轨迹给出每一刻的角度、速度、加速度，让动作平滑。', '日常：开车起步慢慢踩油门，到站前慢慢松｜工业现场：示教器上的速度百分比，改的就是这条曲线的时间长度'],
        q: '从一个角度到另一个角度，中间每一刻该在哪？',
        body: R`<b>轨迹</b>（trajectory）= 路径 + 时间。四个要求：起点、终点、起止速度为 0，正好确定四个系数：\[q(t)=a_0+a_1t+a_2t^2+a_3t^3\]用 \(q(0)=q_0,\ q(T)=q_f,\ \dot q(0)=\dot q(T)=0\) 解得\[a_0=q_0,\quad a_1=0,\quad a_2=\frac{3\Delta}{T^2},\quad a_3=-\frac{2\Delta}{T^3}\]\(\Delta=q_f-q_0\)。最高速度在中点，\(1.5\,\Delta/T\)；最大加速度在两头，\(6\,\Delta/T^2\)。<b>时间减半，速度加倍，加速度变 4 倍</b>。选 \(T\) 时，用这两个值去对照电机的极限。`,
        bodyS: '地铁进出站：先慢慢加速，中间最快，再慢慢减速停稳。右边三张图从上到下是<b>位置、速度、加速度</b>。<br>把时间拖短：位置曲线看着差不多，速度变高，加速度更是猛涨。着急是有代价的。',
        one: '四个条件，四个系数；峰值速度是平均的 1.5 倍。', next: '加速度在起点突然跳上去，会不会让机械抖一下？',
        ex: { q: R`从 \(20^\circ\) 到 \(110^\circ\)，\(T=2\) s。求系数、最高速度、最大加速度。`, s: [R`\(\Delta=90\)，\(a_2=270/4=67.5\)，\(a_3=-180/8=-22.5\)`, R`\(\dot q(1)=2\times67.5-3\times22.5=67.5\)`, R`\(\ddot q(0)=2a_2=135\)`], a: R`\(q=20+67.5t^2-22.5t^3\)；\(67.5^\circ/s\)；\(135^\circ/s^2\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'T', label: '时间 T（s）', min: 1, max: 4, step: .1, val: 2 }, { k: 'q1', label: '终点', min: 20, max: 160, step: 5, val: 110, fmt: deg }],
        draw(g, s, t) { const f = cubic(20, s.q1, s.T), u = Math.min(t % (s.T + 1), s.T), r = f(u), p = g.panel(0, .1, .4, .8, { x: [-.75, .8], y: [-.4, .95], free: false, frame: false }), d = s.q1 - 20; s.r = [1.5 * d / s.T, 6 * d / s.T ** 2]; L.arm(p, [rad(20)], [.65], { w: 8, a: .2 }); L.arm(p, [rad(s.q1)], [.65], { w: 8, a: .2, base: false }); L.arm(p, [rad(r[0])], [.65], { w: 14 }); if (s.locked) { L.scope(g, .42, .2, 1, .7, { title: '角度（°）', x: [0, s.T], y: [0, 130], xt: [1, 2], yt: [20, 110], cs: [{ P: LA.linspace(0, s.T, 80).map(x => [x, f(x)[0]]), c: 'blue', w: 3 }] }).dot(u, r[0], { r: 5, c: 'blue' }); return; } tri(g, u, s.T, [{ f, c: 'blue' }], { refs: [[], [{ y: d / s.T, c: 'gray', label: '平均速度', dy: 12 }], []] }); },
        info: s => s.r && !s.locked ? `最高速度 1.5Δ/T = <b>${fmt(s.r[0], 1)}</b> °/s　最大加速度 6Δ/T² = <b>${fmt(s.r[1], 0)}</b> °/s²` : ''
      },
      {
        sec: 'C 关节轨迹', title: '五次多项式：连加速度也不跳',
        q: '三次曲线的加速度一开始就跳到最大，有什么坏处？',
        why: ['加速度突变等于力矩突变，手臂会抖，齿轮会响。', '再加两个条件：起止加速度也为 0，就要六个系数。', '日常：电梯做得好，启动时几乎没感觉｜工业现场：搬晶圆、端液体，都用加速度连续的曲线防止晃动'],
        body: R`六个条件（起止的位置、速度、加速度）对应五次多项式。令 \(u=t/T\)，起止速度、加速度全为 0 时：\[q=q_0+\Delta\,(10u^3-15u^4+6u^5)\]代价：最高速度升到 \(1.875\,\Delta/T\)，最大加速度约 \(5.77\,\Delta/T^2\)（比三次的 6 略小），出现在途中而不是两端。<br>加速度的变化率叫<b>加加速度</b>（jerk），三次曲线在两端的 jerk 是无穷大，五次是有限的。<br>更高次数并不更好：多项式次数越高，中间越容易出现多余的起伏。`,
        bodyS: '端着一碗满满的汤：如果车猛地一窜（<b>蓝线</b>的加速度一开始就跳上去），汤就洒了；慢慢加力（<b>绿线</b>从零爬上来），汤面稳稳的。<br>两条位置曲线几乎重叠，差别全在最下面那张加速度图的两端。',
        one: '五次多项式让加速度从 0 开始、到 0 结束。', next: '路程很长时，多项式只有中点最快。能不能一直用最高速跑？',
        ex: { q: R`从 \(20^\circ\) 到 \(110^\circ\)，电机限速 \(60^\circ/s\)。三次和五次各至少要多少时间？`, s: [R`三次：\(T\ge1.5\times90/60\)`, R`五次：\(T\ge1.875\times90/60\)`], a: R`\(2.25\) s 和 \(2.81\) s（还要再检查加速度）` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'T', label: '时间 T（s）', min: 1, max: 4, step: .1, val: 2 }],
        draw(g, s, t) { const f = cubic(20, 110, s.T), h = quint(20, 110, s.T), u = Math.min(t % (s.T + 1), s.T), a = i => rad((i ? h : f)(u)[0]), J = i => (i ? h : f)(u)[2], p = g.panel(0, .04, .4, .96, { x: [-.75, .8], y: [-1.25, .95], free: false, frame: false }); [[0, .1, 'blue', '三次'], [1, -1.05, 'green', '五次']].forEach(([i, y, k, n]) => { L.arm(p, [a(i)], [.62], { y, c: k, w: 13 }); const P = [.62 * c(a(i)), y + .62 * sn(a(i))], z = J(i) / 260 * (u > 0 && u < s.T ? 1 : 0); if (Math.abs(z) > .03) p.arrow(...P, P[0] - sn(a(i)) * z, P[1] + c(a(i)) * z, { c: 'red', w: 4 }); p.text(-.55, y, n, { c: k, bold: 1 }); }); tri(g, u, s.T, [{ f, c: 'blue' }, { f: h, c: 'green' }]); },
        info: s => `最高速度：三次 <b>${fmt(135 / s.T, 1)}</b>，五次 <b class="ok">${fmt(168.75 / s.T, 1)}</b> °/s（红箭头：切向加速度）`
      },
      {
        sec: 'C 关节轨迹', title: '匀速段 + 抛物线过渡',
        q: '想在电机允许范围内走得快，曲线该是什么形状？',
        why: ['多项式只在中点达到最高速，浪费电机能力。', '先匀加速，再匀速，最后匀减速：速度图是梯形。', '日常：高速公路上先加速，再定速巡航，出口前减速｜工业现场：数控机床和机器人的点到点运动，大多就是梯形速度'],
        body: R`中间直线匀速，两头用抛物线过渡（linear segment with parabolic blends）。给定时间 \(T\)、加速度 \(a\)，过渡时间 \(t_b\)：<br>匀速段速度 \(V=a\,t_b\)，梯形面积等于总路程：\(\Delta=V(T-t_b)\)，解出\[t_b=\frac T2-\frac{\sqrt{a^2T^2-4a\Delta}}{2a}\](\(\Delta>0\)，\(a>0\)) 根号里不能为负，所以要求\[a\ge\frac{4\Delta}{T^2}\]取等号时没有匀速段，速度图变成三角形，最高速度是平均的 2 倍；\(a\) 越大，越接近匀速直线。`,
        bodyS: '梯形的速度图：上坡是加速，平顶是巡航，下坡是减速，<b>面积</b>就是走过的路程。加速给得猛，坡就陡、平顶就长；加速给得小，平顶缩短，最后变成一个三角形，再小就来不及到终点。<br>拖动加速度看梯形变化。',
        one: R`加速、匀速、减速；加速度至少要 \(4\Delta/T^2\)。`, next: '中间还要经过几个点，难道每个点都停一下？',
        ex: { q: R`\(\Delta=90^\circ\)，\(T=2\) s，\(a=120^\circ/s^2\)。求 \(t_b\) 和 \(V\)。`, s: [R`检查：\(4\times90/4=90\le120\)，可行`, R`\(t_b=1-\frac{\sqrt{120^2\cdot4-4\cdot120\cdot90}}{240}=1-\frac{120}{240}\)`, R`\(V=120\times0.5\)`, R`验算：\(60\times(2-0.5)=90\)`], a: R`\(t_b=0.5\) s，\(V=60^\circ/s\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: '加速度（°/s²）', min: 90, max: 600, step: 10, val: 120 }],
        draw(g, s, t) { const Tm = 2, f = lspb(20, 110, Tm, s.a), h = cubic(20, 110, Tm), u = Math.min(t % 3, Tm), a = rad(f(u)[0]), p = g.panel(0, .1, .4, .8, { x: [-.75, .8], y: [-.4, .95], free: false, frame: false }); s.r = f; L.arm(p, [a], [.65], { w: 14 }); const ph = u < f.tb ? '加速' : u > Tm - f.tb ? '减速' : '匀速'; p.text(0, -.32, ph, { c: ph === '匀速' ? 'green' : 'orange', bold: 1, fs: 18, dy: 8 }); tri(g, u, Tm, [{ f: h, c: 'gray', w: 2 }, { f, c: 'blue' }]); },
        info: s => s.r ? `过渡时间 t_b = <b>${fmt(s.r.tb, 3)}</b> s　巡航速度 V = <b>${fmt(s.r.V, 1)}</b> °/s（灰：三次多项式，对照）`.replace('t_b', '\\(t_b\\)') : ''
      },
      {
        sec: 'D 经过点与直线', title: '经过点：不停车地穿过去',
        q: '途中要经过几个点，怎样走得又准又顺？',
        why: ['绕开障碍、沿曲线涂胶，都要指定中间点。', '每个点都停一下既慢又抖，要给经过点一个合理的速度。', '日常：开车过一连串路口，绿灯时不会每个都停｜工业现场：示教器里每个点可设"精确停止"或"圆滑过渡"'],
        body: R`<b>经过点</b>（via point）之间各用一段三次多项式，只是起止速度不再是 0。关键是选经过点的速度 \(v_i\)：<br><b>① 停</b>：\(v_i=0\)，简单但慢；<br><b>② 估计</b>：取前后两段平均斜率的平均；若前后斜率一正一负（要折返），取 0；<br><b>③ 求解</b>：要求前后两段在该点的<b>加速度相等</b>。每段时长都是 \(h\) 时：\[v_{i-1}+4v_i+v_{i+1}=\frac{3}{h}(q_{i+1}-q_{i-1})\]几个经过点就有几个方程，一起解。<br>梯形速度也能串起来：在每个点附近用抛物线过渡，轨迹会<b>从旁边擦过</b>而不正好经过。`,
        bodyS: '用铅笔把四个点连起来：每个点<b>停一下</b>再走，线是连着的，动作却一顿一顿；一笔<b>滑过去</b>，才是顺的。<br>拖动中间的点，切换三种办法，看下面的速度图：第一种每次都掉到零，第三种连转折的尖角都没有。',
        one: '给经过点合理的速度，最好让加速度也连续。', next: '关节走得很顺，手在空间里走的是直线吗？',
        ex: { q: R`每段 1 s，角度依次 \(10^\circ,40^\circ,50^\circ,30^\circ\)，两端静止。分别用方法 ② 和 ③ 求中间两点的速度。`, s: [R`② 斜率 \(30,10,-20\)：\(v_1=(30+10)/2=20\)；\(10\) 与 \(-20\) 反号，\(v_2=0\)`, R`③ \(4v_1+v_2=3(50-10)=120\)，\(v_1+4v_2=3(30-40)=-30\)`, R`解得 \(v_1=(480+30)/15=34\)，\(v_2=120-136=-16\)`], a: R`② \((20,\,0)\)；③ \((34,\,-16)\) °/s` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true }, drag: '上下拖动四个点',
        knobs: [{ type: 'chips', k: 'm', label: '经过点的速度', opts: [[0, '① 停'], [1, '② 估计'], [2, '③ 加速度连续']], val: 0 }],
        init(s) { s.a = [0, 10]; s.b = [1, 40]; s.c = [2, 50]; s.d = [3, 30]; },
        draw(g, s, t) {
          const q = [s.a[1], s.b[1], s.c[1], s.d[1]], k = [q[1] - q[0], q[2] - q[1], q[3] - q[2]], av = (a, b) => a * b > 0 ? (a + b) / 2 : 0, v = s.m === 0 ? [0, 0, 0, 0] : s.m === 1 ? [0, av(k[0], k[1]), av(k[1], k[2]), 0] : (() => { const A = 3 * (q[2] - q[0]), B = 3 * (q[3] - q[1]); return [0, (4 * A - B) / 15, (4 * B - A) / 15, 0]; })(); s.v = v;
          const f = x => { const i = Math.min(2, Math.floor(x)), z = x - i, d = q[i + 1] - q[i], a2 = 3 * d - 2 * v[i] - v[i + 1], a3 = -2 * d + v[i] + v[i + 1]; return [q[i] + v[i] * z + a2 * z * z + a3 * z ** 3, v[i] + 2 * a2 * z + 3 * a3 * z * z]; }, X = LA.linspace(0, 3, 181), u = Math.min(t % 4, 3), p = L.scope(g, 0, 0, 1, .56, { title: '角度（°）', x: [-.12, 3.12], y: [-5, 85], xt: [1, 2, 3], yt: [20, 40, 60, 80], cs: [{ P: X.map(x => [x, f(x)[0]]), c: 'blue', w: 3.5 }] }); ['a', 'b', 'c', 'd'].forEach((n, i) => { p.handle(n, s[n], { c: i % 3 ? 'orange' : 'red', min: [i, 0], max: [i, 78] }); }); p.dot(u, f(u)[0], { r: 7, c: 'blue', ring: 'white' });
          const M = Math.max(30, ...X.map(x => Math.abs(f(x)[1]))) * 1.15, z = L.scope(g, 0, .6, 1, 1, { title: '速度（°/s）', x: [-.12, 3.12], y: [-M, M], xt: [1, 2, 3], yt: [-nice(M * .8), nice(M * .8)], xl: 't', cs: [{ P: X.map(x => [x, f(x)[1]]), c: 'green', w: 3.5 }] }); [1, 2].forEach(i => { z.line(i, -M, i, M, { c: 'gray', dash: true, w: 1.5 }); z.dot(i, v[i], { r: 6, c: 'orange' }); }); z.dot(u, f(u)[1], { r: 6, c: 'green', ring: 'white' });
        },
        info: s => s.v ? `经过点速度：\\(v_1\\) = <b>${fmt(s.v[1], 1)}</b>，\\(v_2\\) = <b>${fmt(s.v[2], 1)}</b> °/s` : ''
      },
      {
        sec: 'D 经过点与直线', title: '关节走直线，手走弧线',
        g: { q: '起点和终点都够得着。命令手沿直线从起点走到终点，中间每一点一定都够得着吗？', o: ['一定够得着，直线上的点在两者中间', '不一定，直线可能穿过够不着的区域', '一定够得着，只要让手臂走得足够慢'], a: 1, why: '两根杆不等长时，底座旁边有一个够不着的圆洞。起点和终点在洞的两边，直线就会穿过它。工作空间不一定是"凸"的。' },
        why: ['焊缝、涂胶要求手走直线，关节插值做不到。', '让手走直线，要在每一刻解一次逆运动学。', '日常：伸手拿杯子走弧线，用尺子画线才走直｜工业现场：指令 MoveJ 走关节插值，MoveL 走直线'],
        q: '只规定关节怎么动，手在空间里走什么路线？',
        body: R`<b>关节空间</b>：起止点各解一次逆运动学，每个关节用多项式插值。手的路线是<b>弧线</b>，但一定可行，不怕奇异，计算少。<br><b>笛卡尔空间</b>：让手的位置沿直线插值，每个控制周期解一次逆运动学。路线直观，却有三个隐患：<br>① 中间点<b>够不着</b>；<br>② 路过<b>奇异附近</b>，关节速度暴涨；<br>③ 起点和终点的<b>手肘构型不同</b>，中途无法切换。<br>习惯做法：大范围移动用关节空间，贴近工件时用直线，并在执行前先检查整条路线。`,
        bodyS: '<b>蓝线</b>是每个关节各自匀匀地转，手划出一道弧；<b>橙线</b>是命令手走笔直的线，关节就得忙着配合，时快时慢。<br>把起点或终点再往下拖，让直线更贴近中间的圆洞：下面橙色的关节速度猛地冲高；穿进洞里，那一段直接走不了。',
        one: '关节插值稳妥，手走弧线；直线好看，但要防三个隐患。', next: '目标曲线有了，怎样让真实的手臂紧紧跟住它？',
        mis: '以为走直线的命令总比关节命令精确——两者终点一样准，差别只在中途的路线和关节速度。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true }, drag: '拖动起点或终点',
        knobs: [{ type: 'chips', k: 'm', label: '手臂按', opts: [['j', '关节插值'], ['c', '手走直线']], val: 'c' }],
        init(s) { s.a = [.72, .3]; s.b = [-.62, .27]; },
        draw(g, s, t) {
          const l = [.6, .35], Tm = 3, sm = u => 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5, fit = p => { const r = norm(p), k = clamp(r, .27, .94) / (r || 1); p[0] *= k; p[1] *= k; if (r < 1e-6) p[0] = .27; }; fit(s.a); fit(s.b); const qa = L.ik(...s.a, l, 1), qb0 = L.ik(...s.b, l, 1), qb = [qa[0] + LA.wrap(qb0[0] - qa[0]), qb0[1]], u = Math.min(t % 4.2, Tm) / Tm, p = g.panel(0, 0, 1, .62, { x: [-1.5, 1.5], y: [-.92, 1], free: false, frame: false }); if (s.locked) { p.dot(...s.a, { c: 'green', r: 8, label: '起点' }); p.dot(...s.b, { c: 'red', r: 8, label: '终点' }); L.arm(p, qa, l, { w: 11, a: .7 }); return; } p.circle(0, 0, .95, { c: 'gray', dash: true }); p.circle(0, 0, .25, { c: 'red', dash: true, fill: 'red', fa: .1 });
          const N = 150, U = LA.linspace(0, 1, N + 1), JQ = U.map(x => lerp(qa, qb, sm(x))), CP = U.map(x => lerp(s.a, s.b, sm(x))); let pv = qa, bad = 0; const CQ = CP.map(x => { const q = L.ik(...x, l, 1); if (!q) { bad++; pv = null; return null; } if (pv) q[0] = pv[0] + LA.wrap(q[0] - pv[0]); pv = q; return q; }), sp = Q => LA.range(N, i => { const a = Q[i], b = Q[i + 1]; return [U[i] * Tm, a && b ? Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * N / Tm : null]; }), SJ = sp(JQ), SC = sp(CQ).map(v => [v[0], v[1] == null ? 99 : v[1]]); p.path(JQ.map(q => L.fk(q, l)[2]), { c: 'blue', w: 3 }); p.path(CP, { c: 'orange', w: 3 });
          const i = Math.round(u * N), Q = s.m === 'j' ? JQ[i] : CQ[i]; s.r = [Math.max(...SJ.map(v => v[1])), Math.max(...SC.map(v => v[1])), bad]; if (Q) { L.arm(p, Q, l, { w: 11, c: s.m === 'j' ? 'blue' : 'orange', a: .85 }); s.l = Q; } else { if (s.l) L.arm(p, s.l, l, { w: 11, c: 'gray', a: .5 }); p.text(...CP[i], '够不着', { c: 'red', bold: 1, dy: -20 }); } p.handle('a', s.a, { c: 'green', label: '起点', dy: -24 }); p.handle('b', s.b, { c: 'red', label: '终点', dy: -24 });
          const z = L.scope(g, 0, .66, 1, 1, { title: '较快那个关节的速度（rad/s）；蓝：关节插值，橙：手走直线', x: [0, Tm], y: [0, 7], xt: [1, 2, 3], yt: [2, 4, 6], cs: [{ P: SJ, c: 'blue', w: 3 }, { P: SC, c: 'orange', w: 3 }] }); z.line(u * Tm, 0, u * Tm, 7, { c: 'purple', dash: true });
        },
        info: s => s.r && !s.locked ? `最高关节速度：关节插值 <b>${fmt(s.r[0], 1)}</b>，直线 <b class="${s.r[2] || s.r[1] > 5 ? 'no' : ''}">${s.r[2] ? '走不通' : fmt(s.r[1], 1)}</b> rad/s` : ''
      }
    ],
    quiz: [
      { q: '下面哪个矩阵不可能是机械臂的质量矩阵？', o: [R`\(\begin{bmatrix}2&0.5\\0.5&1\end{bmatrix}\)`, R`\(\begin{bmatrix}1&0\\0&0.1\end{bmatrix}\)`, R`\(\begin{bmatrix}1&2\\2&1\end{bmatrix}\)`, R`\(\begin{bmatrix}3&-1\\-1&1\end{bmatrix}\)`], a: 2, e: R`行列式 \(1-4=-3<0\)，不正定，意味着某种运动的动能为负。非对角元为负本身没有问题，折叠姿势就会这样。` },
      { q: '正向动力学解决的是哪个问题？', o: ['已知力矩，求运动', '已知运动，求力矩', '已知关节角，求手的位置', '已知手的位置，求关节角'], a: 0, e: '正向动力学用于仿真；已知运动求力矩是逆动力学，用于控制。后两个属于运动学。' },
      { q: R`三次多项式走完 \(\Delta\) 用时 \(T\)，起止静止。把 T 缩短一半，最大加速度变成原来的？`, o: ['1.5 倍', '2 倍', '3 倍', '4 倍'], a: 3, e: R`最大加速度 \(6\Delta/T^2\)，时间在分母上平方，所以是 4 倍；最高速度才是 2 倍。` },
      { q: R`带抛物线过渡的直线，路程 \(\Delta=80^\circ\)，时间 2 s。加速度至少要多少？`, o: [R`\(40^\circ/s^2\)`, R`\(80^\circ/s^2\)`, R`\(160^\circ/s^2\)`, '没有下限'], a: 1, e: R`\(a\ge4\Delta/T^2=4\times80/4=80\)。取这个值时速度图是三角形，没有匀速段。` },
      { q: '无摩擦、断电的双杆摆，仿真时总能量持续上升。最可能的原因是？', o: ['重力加速度的数值取得太大了', '离心力一直在对系统做正功', '积分步长太大或积分方法太粗', '两根连杆的长度设得太长'], a: 2, e: '离心和科氏项不产生能量，断电时总能量应当不变。上升说明数值误差在累积，减小步长或换 RK4。' },
      { q: '手沿直线从起点走到终点，下面哪个不是笛卡尔轨迹的隐患？', o: ['中间点超出工作空间', '奇异处关节速度过大', '两端手肘构型不同', '手的路线变成弧线'], a: 3, e: '笛卡尔轨迹的手本来就沿直线走；走弧线是关节空间插值的特点。' }
    ],
    drills: [
      { en: R`A joint moves from rest at \(-10^\circ\) to rest at \(50^\circ\) using a cubic polynomial. Limits: velocity \(45^\circ/s\), acceleration \(80^\circ/s^2\). Determine the minimum time and the polynomial.`, q: R`关节从静止的 \(-10^\circ\) 到静止的 \(50^\circ\)，用三次多项式。限制：速度 \(45^\circ/s\)，加速度 \(80^\circ/s^2\)。求最短时间和多项式。`, s: [R`速度：\(1.5\times60/T\le45\Rightarrow T\ge2\)`, R`加速度：\(6\times60/T^2\le80\Rightarrow T\ge\sqrt{4.5}=2.12\)`, R`取大的 \(T=2.12\) s，\(T^2=4.5,\ T^3=9.55\)`, R`\(a_2=180/4.5=40\)，\(a_3=-120/9.55=-12.6\)`], a: R`\(T=2.12\) s，\(q=-10+40t^2-12.6t^3\)（加速度起决定作用）` },
      { en: R`A prismatic joint travels 0.6 m within 1.5 s with an acceleration of 1.5 m/s², using a trapezoidal velocity profile. Compute \(t_b\) and \(V\), and give the position at \(t=1\) s.`, q: R`移动关节走 0.6 m，限时 1.5 s，加速度 1.5 m/s²，用梯形速度。求 \(t_b,\ V\)，写出 \(t=1\) s 时的位置。`, s: [R`\(4\Delta/T^2=1.07\le1.5\)，可行`, R`\(t_b=0.75-\frac{\sqrt{1.5^2\cdot1.5^2-4\cdot1.5\cdot0.6}}{3}=0.75-\frac{1.2093}{3}=0.347\)`, R`\(V=1.5\times0.347=0.520\)`, R`\(t=1\) 在匀速段：\(d=V(t-t_b/2)=0.520\times0.827\)`], a: R`\(t_b=0.347\) s，\(V=0.52\) m/s，\(d(1)=0.43\) m` },
      { en: R`2R arm with the masses concentrated at the link ends, \(m_1=4,\ m_2=1\) kg, moving in a horizontal plane, \(\theta_2=90^\circ\), at rest. An acceleration of 2 m/s² is to be produced at the hand along the direction of the forearm. Which equivalent force is needed at the hand? And for \(\theta_2=20^\circ\)?`, q: R`质量集中在杆端的 2R 臂，\(m_1=4,\ m_2=1\) kg，水平面内，\(\theta_2=90^\circ\)，静止。手上要沿前臂方向产生 2 m/s² 的加速度，手上等效要多大力？\(\theta_2=20^\circ\) 时呢？`, s: [R`\(M_x=m_2+m_1/s_2^2\)`, R`\(90^\circ\)：\(5\) kg；\(20^\circ\)：\(s_2^2=0.117\)，\(1+34.2=35.2\) kg`], a: '10 N 和约 70 N。越接近伸直，沿前臂方向越"重"' },
      { en: R`Show that the total energy of a 2R arm is constant when the power is switched off and there is no friction.`, q: R`证明：断电且无摩擦时，2R 臂的总能量不变。`, s: [R`\(\dot K=\dot{\mathbf q}^{\top}\mathbf M\ddot{\mathbf q}+\tfrac12\dot{\mathbf q}^{\top}\dot{\mathbf M}\dot{\mathbf q}\)，\(\dot U=\dot{\mathbf q}^{\top}\mathbf G\)`, R`代入 \(\mathbf M\ddot{\mathbf q}=-\mathbf C\dot{\mathbf q}-\mathbf G\)`, R`\(\dot K+\dot U=\tfrac12\dot{\mathbf q}^{\top}(\dot{\mathbf M}-2\mathbf C)\dot{\mathbf q}\)`], a: R`\(\dot{\mathbf M}-2\mathbf C\) 反对称，所以上式恒为 0，\(K+U\) 为常数` }
    ],
    summary: [
      { t: '完整模型', d: '惯性 + 速度项 + 重力 + 摩擦', f: R`\boldsymbol\tau=\mathbf M\ddot{\mathbf q}+\mathbf V+\mathbf G+\boldsymbol\tau_f` },
      { t: 'M 的性质', d: '对称、正定，必有逆；用来查错', f: R`K=\tfrac12\dot{\mathbf q}^{\top}\mathbf M\dot{\mathbf q}>0` },
      { t: '正向动力学', d: '算加速度，积分两次，循环', f: R`\ddot{\mathbf q}=\mathbf M^{-1}(\boldsymbol\tau-\mathbf V-\mathbf G-\boldsymbol\tau_f)` },
      { t: '手上的等效质量', d: '各方向轻重不同，奇异方向无穷重', f: R`\mathbf M_x=\mathbf J^{-\top}\mathbf M\,\mathbf J^{-1}` },
      { t: '三次多项式', d: '峰值速度 1.5Δ/T，峰值加速度 6Δ/T²', f: R`q=q_0+\frac{3\Delta}{T^2}t^2-\frac{2\Delta}{T^3}t^3` },
      { t: '抛物线过渡', d: '梯形速度，加速度有下限', f: R`\Delta=V(T-t_b),\ \ a\ge4\Delta/T^2` }
    ],
    read: [
      { b: 'craig', s: '第 6、7 章', t: '读动力学方程的结构与摩擦，再读轨迹生成' },
      { b: 'mr', s: '第 8 章 8.5、8.9 节；第 9 章 9.2、9.3 节', t: '读正向动力学、摩擦、点到点与经过点轨迹' }
    ]
  });
})();
