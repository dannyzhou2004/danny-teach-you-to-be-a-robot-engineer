/* IN2067 第 9 章：拉格朗日法。能量 → 五步配方（1R、RP、2R）→ M、V、G 各项含义 */
(function () {
  const { mul, T: tr, fmt, seg, rad, add, sub, scale, lerp, clamp, norm } = LA, PI = Math.PI, L = LIB_in2067, deg = L.deg, G = 9.81;
  const c = Math.cos, sn = Math.sin, la = [.5, .4], ROD = { l1: .5, l2: .4, r1: .25, r2: .2, m1: 3, m2: 2, I1: 3 * .25 / 12, I2: 2 * .16 / 12, g: G };
  /* 竖直能量条：从 y0 往上（负值往下） */
  const bar = (g, x, y0, v, k, col, lab, o = {}) => { const w = o.w || .16, h = v * k; g.rect(x - w / 2, Math.min(y0, y0 + h), w, Math.max(Math.abs(h), .003), { fill: col, c: col, fa: .5, r: 2 }); if (lab) g.text(x, y0, lab, { bold: 1, fs: 13, c: col, dy: h < 0 ? -14 : 16 }); };

  RCI.chapter(9, {
    title: '拉格朗日法', en: 'Lagrangian Dynamics',
    intro: { need: '第 6 章的偏导和速度公式；第 8 章的 1R、2R 力矩结果，用来对照。', goals: ['写出机械臂的动能和势能', '背出拉格朗日方程，并按五步配方推导 1R、RP、2R 的动力学', '区分偏导和对时间的全导数', '说清惯性、离心、科氏、重力四类项各从哪里来', '知道什么时候用拉格朗日，什么时候用牛顿–欧拉'] },
    steps: [
      {
        sec: 'A 能量', title: '两本账：动能和势能',
        why: ['牛顿–欧拉要画受力图、逐杆换坐标系，容易出错。', '能量只是一个数，没有方向，不用换坐标系。', '日常：荡秋千，高处慢、低处快，两种能量来回换｜工业现场：液压臂下放重物时回收势能，就是按这本账算的'],
        q: '不画受力图，能不能只用能量描述运动？',
        body: R`<b>动能</b> \(K\)：因为在动而有的能量。一根杆分两份：质心移动 + 绕质心转动：\[K=\tfrac12mv_C^2+\tfrac12I_C\omega^2\]<b>势能</b> \(U\)：因为在高处而有的能量，\(U=mgh\)，\(h\) 是质心高度，零点任选。<br>没有摩擦、没有电机时，\(K+U\) 不变。<br>推导方程用的却是两者之<b>差</b>，叫<b>拉格朗日函数</b>（Lagrangian）：\[\mathcal L=K-U\]多根杆就把每根的 \(K\)、\(U\) 直接相加。`,
        bodyS: '摆从高处荡下来，"高度的钱"（<b>绿</b>）慢慢换成"速度的钱"（<b>蓝</b>）；荡上去又换回来。两叠钱加起来一直一样多。<br>看右边的柱子此消彼长，那道横线标出的总数不动。拖动起始角度，钱的总数才会变。',
        one: R`\(K\) 是运动的账，\(U\) 是高度的账，\(\mathcal L=K-U\)。`, next: '有了 K 和 U，怎样得到力矩？',
        ex: { q: R`均匀杆 \(m=2\) kg、\(l=1\) m，一端铰接，从水平位置松手。落到最低点时角速度多大？`, s: [R`质心下降 \(l/2\)：势能减少 \(mg\tfrac l2=9.81\) J`, R`动能 \(\tfrac12\cdot\tfrac13ml^2\,\omega^2=\tfrac13\omega^2\)`, R`\(\omega^2=29.43\)`], a: R`\(\omega=5.42\) rad/s` },
        scene: '2d', view: { x: [-1.1, 1.9], y: [-1.15, .75] },
        knobs: [{ k: 'a', label: '松手的角度', min: -80, max: 30, step: 5, val: 0, fmt: deg }],
        draw(g, s, t, dt) {
          const l = .9, m = 2, J = m * l * l / 3, kv = s.a + ':'; if (s.kv !== kv || t < .05) { s.kv = kv; s.x = [rad(s.a), 0]; s.E = m * G * (l / 2) * (sn(rad(s.a)) + 1); } const f = x => [x[1], -m * G * (l / 2) * c(x[0]) / J]; for (let i = 0; i < 4; i++) s.x = LA.rk4(f, s.x, Math.min(dt || 0, .04) / 4); const U = m * G * (l / 2) * (sn(s.x[0]) + 1), K = .5 * J * s.x[1] ** 2; s.r = [K, U]; L.base(g, 0, 0); const P = [l * c(s.x[0]), l * sn(s.x[0])]; g.line(0, 0, ...P, { c: 'blue', w: 15 }); g.dot(0, 0, { r: 9, c: 'orange', ring: 'white' }); g.dot(P[0] / 2, P[1] / 2, { r: 6, c: 'green', ring: 'white' }); g.line(-.95, -l / 2, .95, -l / 2, { c: 'gray', dash: true }); g.text(-.95, -l / 2, '势能零点', { c: 'mut', fs: 12, dy: 14, align: 'left' });
          const k = .085, y = -.95; bar(g, 1.15, y, K, k, 'blue', '动能'); bar(g, 1.42, y, U, k, 'green', '势能'); bar(g, 1.69, y, K, k, 'blue', ''); g.rect(1.61, y + K * k, .16, Math.max(.003, U * k), { fill: 'green', c: 'green', fa: .5, r: 2 }); g.text(1.69, y, '合计', { bold: 1, fs: 13, dy: 16 }); g.line(1.05, y + s.E * k, 1.8, y + s.E * k, { c: 'ink', w: 2.5 });
        },
        info: s => s.r ? `K = <b>${fmt(s.r[0], 1)}</b> J　U = <b>${fmt(s.r[1], 1)}</b> J　K + U = <b>${fmt(s.r[0] + s.r[1], 1)}</b> J　K − U = ${fmt(s.r[0] - s.r[1], 1)} J` : ''
      },
      {
        sec: 'A 能量', title: '拉格朗日方程：从能量到力矩',
        q: '能量是一个数，怎样从它变出每个关节的力矩？',
        why: ['关节有几个，方程就写几条，每条长得一模一样。', '只要会求导，就不会漏力、不会搞错方向。', '日常：同一张申请表，换个名字就能给每个人用｜工业现场：机器人建模软件的符号推导，内部走的就是这条公式'],
        body: R`对每个关节变量 \(q_i\)（转动是角，移动是长度）：\[\boxed{\ \frac{d}{dt}\frac{\partial\mathcal L}{\partial\dot q_i}-\frac{\partial\mathcal L}{\partial q_i}=\tau_i\ }\]\(\tau_i\) 是该关节的电机力矩（移动关节为推力）。两种导数要分清：<br>· <b>偏导</b> \(\partial\)：把 \(q\) 和 \(\dot q\) 当作两个<b>互不相干</b>的字母；<br>· <b>全导</b> \(d/dt\)：随时间变的都要求导，\(q\to\dot q\)，\(\dot q\to\ddot q\)，乘积用乘法法则。<br><b>检查</b>：竖直提升质量 \(m\)，\(\mathcal L=\tfrac12m\dot y^2-mgy\)。\(\frac{\partial\mathcal L}{\partial\dot y}=m\dot y\)，对时间求导得 \(m\ddot y\)；\(\frac{\partial\mathcal L}{\partial y}=-mg\)。于是 \(f=m\ddot y+mg\)，正是牛顿定律。`,
        bodyS: '一台榨汁机：塞进"能量"，按同样的按钮，出来的就是"该出多少力"。换水果不用换机器。<br>选三种例子看看：推箱子、提重物、拉弹簧。放进去的能量不同，机器吐出来的都是你早就知道的那条公式。',
        one: '一条公式，每个关节用一遍，就得到动力学。', next: '用它推一遍上一章的摆臂，结果会一样吗？',
        hard: R`为什么是 \(K-U\)？对 \(K\) 单独做这套求导，得到的是"质量 × 加速度"，等于作用在这个坐标上的全部力。其中重力的部分是 \(-\partial U/\partial q\)，剩下的是电机：\[\frac{d}{dt}\frac{\partial K}{\partial\dot q}-\frac{\partial K}{\partial q}=\tau-\frac{\partial U}{\partial q}\]\(U\) 不含 \(\dot q\)，把右边的 \(U\) 移到左边，正好拼成 \(\mathcal L=K-U\)。`,
        mis: R`求 \(\partial\mathcal L/\partial q\) 时，把 \(\dot q\) 也跟着求导——偏导时它们是两个独立的变量，只有最后的 \(d/dt\) 才把时间牵扯进来。`,
        scene: '2d', view: { x: [0, 10], y: [0, 6.4] },
        knobs: [{ type: 'chips', k: 'm', label: '放进去', opts: [[0, '推箱子'], [1, '提重物'], [2, '弹簧小车']], val: 1, on: (v, s) => { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null || t < s.t0) s.t0 = t; const u = t - s.t0, E = [[R`\mathcal L=\tfrac12m\dot x^2`, R`m\dot x`, R`m\ddot x`, '0', R`f=m\ddot x`], [R`\mathcal L=\tfrac12m\dot y^2-mgy`, R`m\dot y`, R`m\ddot y`, '-mg', R`f=m\ddot y+mg`], [R`\mathcal L=\tfrac12m\dot x^2-\tfrac12kx^2`, R`m\dot x`, R`m\ddot x`, '-kx', R`f=m\ddot x+kx`]][s.m], w = .5 * sn(t * 2);
          if (s.m === 1) { g.line(2.1, 5.9, 2.1, 5 + w * .6, { c: 'gray', w: 3 }); g.rect(1.6, 4.1 + w * .6, 1, .9, { fill: 'orange', c: 'orange', fa: .5, r: 4 }); L.hatch(g, 2.8, 5.95, 1.4, 5.95); } else { g.line(.6, 4.2, 3.9, 4.2, { c: 'gray', w: 3 }); g.rect(1.9 + w, 4.2, 1, .8, { fill: 'orange', c: 'orange', fa: .5, r: 4 }); if (s.m === 2) { g.line(.6, 4.2, .6, 5.2, { c: 'ink', w: 3 }); L.spring(g, .6, 4.6, 1.9 + w, 4.6, { n: 7 }); } }
          const A = seg(u, .3, .9), B = seg(u, 1.1, 1.8), C = seg(u, 2, 2.7), D = seg(u, 1.4, 2.1), F = seg(u, 3, 3.6), bx = (x, y, tx, lab, col, a, wd = 2.5) => { if (a < .05) return; g.rect(x - wd / 2, y - .42, wd, .84, { fill: col, c: col, fa: .14, r: 8, a }); g.tex(x, y, tx, { fs: 19, c: col }); g.text(x, y + .42, lab, { c: 'mut', fs: 12, dy: -12, a }); };
          bx(7, 5.1, E[0], '能量', 'ink', A, 4.6); if (B > 0) g.arrow(6.2, 4.6, 4.9, 3.85, { c: 'blue', w: 3 }); if (D > 0) g.arrow(7.8, 4.6, 8.4, 3.85, { c: 'green', w: 3 }); bx(4.6, 3.1, E[1], '对速度求偏导', 'blue', B); if (C > 0) g.arrow(3.3, 3.1, 2.9, 3.1, { c: 'blue', w: 3 }); bx(1.6, 3.1, E[2], '再对时间求导', 'blue', C); bx(8.4, 3.1, E[3], '对位置求偏导', 'green', D); if (F > .05) { g.arrow(1.8, 2.6, 3.9, 1.65, { c: 'blue', w: 3 }); g.arrow(8.2, 2.6, 6.1, 1.65, { c: 'green', w: 3 }); g.text(3.9, 2.1, '减去', { c: 'mut', dx: 80, fs: 13 }); g.rect(3.2, .65, 3.6, 1, { fill: 'orange', c: 'orange', fa: .18, r: 8 }); g.tex(5, 1.15, E[4], { fs: 24, c: 'orange' }); }
        }
      },
      {
        sec: 'B 五步配方', title: '五步配方，先做 1R',
        why: ['考试推动力学，按固定五步写，每一步都有分。', '1R 的答案上一章已经有了，正好用来核对。', '日常：照着菜谱做菜，先备料再开火｜工业现场：换一台没见过的机构，也是这五步'],
        q: '从一张机构图到力矩公式，具体写哪几行？',
        body: R`① 写每根杆质心的<b>位置</b>（用 \(\mathbf q\) 表示）；<br>② 求导得速度平方 \(v_C^2\) 和角速度，写 \(K\)；<br>③ 写质心高度，得 \(U\)；<br>④ 相减得 \(\mathcal L\)；<br>⑤ 对每个 \(q_i\) 套公式。<br>一根杆：\(\mathbf x_C=(r\cos\theta,\ r\sin\theta)\)，\(v_C^2=r^2\dot\theta^2\)：\[\begin{aligned}K&=\tfrac12(mr^2+I_C)\dot\theta^2,\qquad U=mgr\sin\theta\\\frac{\partial\mathcal L}{\partial\dot\theta}&=(mr^2+I_C)\dot\theta,\qquad\frac{\partial\mathcal L}{\partial\theta}=-mgr\cos\theta\end{aligned}\]\[\tau=(I_C+mr^2)\ddot\theta+mgr\cos\theta\]和牛顿–欧拉的结果一字不差，而且没有出现向心力。`,
        bodyS: '像填表格：位置、动能、势能、相减、求导，<b>五行</b>写完就结束。右边的五行依次亮起，左边同时标出这一行说的是什么：质心在哪、跑多快、有多高。<br>第一步写错，后面全错，所以位置一定要检查两遍。',
        one: '位置 → 动能 → 势能 → 相减 → 求导。', next: '关节不止一个，而且手臂会伸缩时，会多出什么？',
        note: '转动杆的动能也可以直接用"绕关节的惯量"：½I_关节 θ̇²，只有当这个关节轴固定不动时才行。',
        scene: '2d', view: { x: [0, 10], y: [0, 6.6] },
        draw(g, s, t) {
          const u = t < 9 ? t : 9, k = clamp(Math.floor(u / 1.5), 0, 4), th = .55 + .25 * sn(t * 1.2), o = [1, 2.3], C = add(o, [1.5 * c(th), 1.5 * sn(th)]), P = add(o, [3 * c(th), 3 * sn(th)]), J = [R`\mathbf x_C=(r\cos\theta,\ r\sin\theta)`, R`K=\tfrac12(mr^2+I_C)\dot\theta^2`, R`U=mgr\sin\theta`, R`\mathcal L=K-U`, R`\tau=(I_C+mr^2)\ddot\theta+mgr\cos\theta`];
          L.base(g, ...o); g.line(...o, ...P, { c: 'blue', w: 16 }); g.dot(...o, { r: 9, c: 'orange', ring: 'white' }); g.dot(...C, { r: 7, c: 'green', ring: 'white', label: '质心', dx: -26, dy: -12 });
          if (k === 0) { g.line(...o, C[0], o[1], { c: 'red', dash: true, w: 3 }); g.line(C[0], o[1], ...C, { c: 'green', dash: true, w: 3 }); } if (k === 1) g.arrow(...C, C[0] - 1.1 * sn(th), C[1] + 1.1 * c(th), { c: 'blue', w: 5, label: 'v' }); if (k === 2 || k === 3) { g.line(C[0], o[1], ...C, { c: 'green', w: 4 }); g.text(C[0], (C[1] + o[1]) / 2, '高度', { c: 'green', bold: 1, dx: 28 }); } if (k === 4) L.turn(g, ...o, .8, .9, 3, { c: 'orange' });
          J.forEach((x, i) => { const y = 5.7 - i * 1.15, on = i === k, a = i <= k ? 1 : .25; g.rect(4.35, y - .45, 5.5, .9, { fill: on ? 'yellow' : 'panel', c: on ? 'gold' : 'line', fa: on ? .3 : .6, r: 8, a }); g.text(4.65, y, '①②③④⑤'[i], { bold: 1, fs: 16, a, bg: false, c: on ? 'gold' : 'mut' }); if (i <= k) g.tex(5.05, y, x, { fs: 17, align: 'left' }); });
        }
      },
      {
        sec: 'B 五步配方', title: 'RP 臂：先写能量',
        q: '一边转、一边伸缩的手臂，动能怎么写？',
        why: ['伸缩臂是最小的两关节例子，却包含所有类型的项。', '把速度拆成"沿臂"和"横着"两份，平方直接相加。', '日常：起重机一边转一边伸臂｜工业现场：伸缩式码垛臂、挖掘机的斗杆，都能先按这个模型估算'],
        body: R`转动关节 \(\theta\)，移动关节 \(r\)，质量 \(m\) 集中在末端（简化）。位置 \((r\cos\theta,\ r\sin\theta)\)，求导：\[\begin{aligned}\dot x&=\dot r\cos\theta-r\dot\theta\sin\theta\\\dot y&=\dot r\sin\theta+r\dot\theta\cos\theta\end{aligned}\]平方相加，交叉项抵消：\[v^2=\dot r^2+r^2\dot\theta^2\]沿臂速度 \(\dot r\)、横向速度 \(r\dot\theta\) 互相垂直，正是勾股定理。所以\[\mathcal L=\tfrac12m(\dot r^2+r^2\dot\theta^2)-mgr\sin\theta\]注意 \(K\) 里出现了 \(r\)：<b>动能和手臂姿势有关</b>，这是后面所有麻烦项的来源。`,
        bodyS: '往前跑的同时旁边刮来横风，真正的速度是两者的斜边。这里也一样：<b>红箭头</b>是伸出去的速度，<b>绿箭头</b>是甩出来的速度，两者永远垂直。<br>把手臂拉长：转速没变，绿箭头却变长，动能也跟着变大。',
        one: R`\(K=\tfrac12m(\dot r^2+r^2\dot\theta^2)\)，里面藏着姿势 \(r\)。`, next: '对它求导，会冒出哪些新的项？',
        scene: '2d', view: { x: [-.3, 1.75], y: [-.3, 1.25] },
        knobs: [{ k: 'r', label: 'r（m）', min: .3, max: 1, step: .05, val: .8 }, { k: 'd', label: R`伸出速度 \(\dot r\)`, min: -1, max: 1, step: .1, val: .5 }, { k: 'w', label: R`转速 \(\dot\theta\)`, min: -2, max: 2, step: .1, val: 1.5 }],
        draw(g, s) {
          const a = .6, X = [c(a), sn(a)], Y = [-sn(a), c(a)], P = scale(X, s.r), k = .35, vr = s.d, vt = s.r * s.w, m = 2; s.K = [.5 * m * vr * vr, .5 * m * vt * vt]; L.base(g, 0, 0); g.line(0, 0, X[0] * .45, X[1] * .45, { c: 'blue', w: 20 }); g.line(X[0] * .25, X[1] * .25, ...P, { c: 'sky', w: 10 }); g.dot(0, 0, { r: 9, c: 'orange', ring: 'white' }); if (Math.abs(vr) > .03) g.arrow(...P, ...add(P, X, vr * k), { c: 'red', w: 5, label: 'ṙ' }); if (Math.abs(vt) > .03) g.arrow(...P, ...add(P, Y, vt * k), { c: 'green', w: 5, label: 'rθ̇' }); if (Math.abs(vr) > .03 && Math.abs(vt) > .03) g.arrow(...P, ...add(add(P, X, vr * k), Y, vt * k), { c: 'purple', w: 4, label: 'v' }); g.dot(...P, { r: 13, c: 'blue', ring: 'white' });
          bar(g, 1.3, -.1, s.K[0], .22, 'red', '伸缩'); bar(g, 1.55, -.1, s.K[1], .22, 'green', '转动');
        },
        info: s => s.K ? `m = 2 kg：K = ${fmt(s.K[0])} + ${fmt(s.K[1])} = <b>${fmt(s.K[0] + s.K[1])}</b> J` : ''
      },
      {
        sec: 'B 五步配方', title: 'RP 臂：一边转，一边往外伸',
        g: { q: '水平面内（没有重力），手臂匀速转动，同时滑块匀速往外伸。转动关节需要出力矩吗？', o: ['不需要，两个速度都没变', '需要，滑块的横向速度在变大', '需要，方向是把手臂往回拖慢'], a: 1, why: R`滑块越靠外，横向速度 \(r\dot\theta\) 就得越大。要它加速，就得给横向的力。这一项是 \(2mr\dot r\dot\theta\)，叫科氏力矩。` },
        why: ['机械臂常常一边转某个关节，一边让另一个关节运动。', '两个动作同时进行时力矩怎么算，控制器必须清楚。', '日常：在旋转木马上，从中心往外圈走｜工业现场：高速拾放机器人，转腰和伸臂是同时做的'],
        q: '匀速伸、匀速转，关节还要出力矩吗？',
        body: R`对 \(\theta\)：\(\frac{\partial\mathcal L}{\partial\dot\theta}=mr^2\dot\theta\)。对时间求导时 \(r\) 也在变，用乘法法则：\[\tau=mr^2\ddot\theta+\underbrace{2mr\dot r\dot\theta}_{\text{科氏}}+mgr\cos\theta\]对 \(r\)：\(\frac{\partial\mathcal L}{\partial\dot r}=m\dot r\)，\(\frac{\partial\mathcal L}{\partial r}=mr\dot\theta^2-mg\sin\theta\)：\[f=m\ddot r\underbrace{-\,mr\dot\theta^2}_{\text{离心}}+mg\sin\theta\]<b>离心项</b>：含速度的<b>平方</b> \(\dot\theta^2\)，滑块想往外飞，关节得往里拉，所以是负号。<br><b>科氏项</b>（Coriolis）：含两个不同速度的<b>乘积</b> \(\dot r\dot\theta\)。`,
        bodyS: '在旋转的大转盘上往外走：越靠外，地面跑得越快，你得有人<b>往前推</b>一把才能跟上（红线，科氏）；同时还总想<b>往外滑</b>，得抓住扶手（紫线，离心）。<br>滑块伸出、停下、缩回，看红线何时为正、何时变负。',
        one: '离心来自速度平方，科氏来自两个速度相乘。', next: '两根转动的杆，动能里又藏着什么？',
        ex: { q: R`\(m=2\) kg，\(r=0.8\)，\(\theta=30^\circ\)，\(\dot r=0.5\)，\(\dot\theta=2\)，\(\ddot\theta=1\)，\(\ddot r=0.3\)。求 \(\tau,\ f\)。`, s: [R`惯性 \(2\times0.64\times1=1.28\)；科氏 \(2\times2\times0.8\times0.5\times2=3.20\)；重力 \(2\times9.81\times0.8\times0.866=13.59\)`, R`惯性 \(0.6\)；离心 \(-2\times0.8\times4=-6.4\)；重力 \(2\times9.81\times0.5=9.81\)`], a: R`\(\tau=18.1\) N·m，\(f=4.01\) N` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'w', label: R`转速 \(\dot\theta\)`, min: 0, max: 4, step: .2, val: 2 }, { k: 'n', label: '伸缩快慢', min: .4, max: 2, step: .1, val: 1 }],
        draw(g, s, t) {
          const m = 2, W = s.locked ? 1 : s.w, n = s.n, f = x => { const r = .6 - .3 * c(n * x), d = .3 * n * sn(n * x), dd = .3 * n * n * c(n * x); return { r, d, co: 2 * m * r * d * W, ce: -m * r * W * W, i: m * dd }; }, u = t % 8, R0 = f(u), a = W * u * .5 + .3, X = [c(a), sn(a)], Y = [-sn(a), c(a)], P = scale(X, R0.r), p = g.panel(0, 0, 1, .56, { x: [-1.75, 1.75], y: [-1.02, 1.02], free: false, frame: false }); s.f = R0; p.circle(0, 0, .95, { c: 'gray', dash: true }); p.line(...scale(X, -.12), ...scale(X, .95), { c: 'gray', w: 9 }); p.dot(0, 0, { r: 9, c: 'orange', ring: 'white' }); p.dot(...P, { r: 14, c: 'blue', ring: 'white' });
          if (!s.locked) { const k = .05; if (Math.abs(R0.co) > .3) p.arrow(...P, ...add(P, Y, R0.co / R0.r * k), { c: 'red', w: 5, label: '横向推', lo: 26 }); if (R0.ce < -.3) p.arrow(...P, ...add(P, X, R0.ce * k), { c: 'purple', w: 5 }); const D = LA.linspace(0, 8, 240).map(x => [x, f(x)]), M = Math.max(4, ...D.map(d => Math.max(Math.abs(d[1].co), Math.abs(d[1].ce)))) * 1.15, z = L.scope(g, 0, .6, 1, 1, { title: '红：科氏力矩 2mrṙθ̇（N·m），紫：离心项 −mrθ̇²（N）', x: [0, 8], y: [-M, M], xt: [2, 4, 6], yt: [-Math.round(M / 2), Math.round(M / 2)], xl: 't', cs: [{ P: D.map(d => [d[0], d[1].co]), c: 'red', w: 3 }, { P: D.map(d => [d[0], d[1].ce]), c: 'purple', w: 3 }] }); z.line(u, -M, u, M, { c: 'gray', dash: true }); } else p.arrow(...P, ...add(P, X, .4), { c: 'blue', w: 4, label: '匀速伸出' });
        },
        info: s => s.f && !s.locked ? `r = ${fmt(s.f.r)}，ṙ = ${fmt(s.f.d)}：科氏 <b class="no">${fmt(s.f.co)}</b> N·m，离心 <b>${fmt(s.f.ce)}</b> N` : ''
      },
      {
        sec: 'C 2R 推导', title: '2R 臂的动能',
        q: '前臂的质心既跟着上臂跑，又自己转，速度平方是多少？',
        why: ['2R 动力学是考试的核心大题，难点全在这一行。', '看出"两个速度的夹角就是 θ₂"，就不用死算三角函数。', '日常：在行驶的船上走路，速度要按夹角合成｜工业现场：双臂、挖掘机、腿足机器人的模型都从这一行开始'],
        body: R`连杆长 \(l_1\)，质心距关节 \(r_1,r_2\)，绕质心惯量 \(I_1,I_2\)。<br><b>杆 1</b>：\(K_1=\tfrac12(I_1+m_1r_1^2)\dot\theta_1^2\)<br><b>杆 2</b>：质心速度 = 手肘带走的 \(l_1\dot\theta_1\) + 自己甩出的 \(r_2(\dot\theta_1+\dot\theta_2)\)。两者各垂直于自己的杆，夹角就是 \(\theta_2\)，由余弦定理\[\begin{aligned}v_{C2}^2&=l_1^2\dot\theta_1^2+r_2^2(\dot\theta_1+\dot\theta_2)^2\\&\quad+2l_1r_2c_2\,\dot\theta_1(\dot\theta_1+\dot\theta_2)\end{aligned}\]\[K_2=\tfrac12m_2v_{C2}^2+\tfrac12I_2(\dot\theta_1+\dot\theta_2)^2\]<b>势能</b>：\(U=m_1gr_1s_1+m_2g(l_1s_1+r_2s_{12})\)。`,
        bodyS: '前臂重心的速度由两根箭头接起来：<b>蓝</b>的是被手肘带着跑，<b>青</b>的是自己甩。<br>手臂伸直时两根箭头朝同一个方向，叠加得最厉害；对折时方向相反，几乎抵消。所以两个关节往同一边转时，<b>同样的转速，伸直时动能最大</b>。',
        one: R`两个速度的夹角就是 \(\theta_2\)，用余弦定理合成。`, next: '把它代进拉格朗日方程，能不能得到第 8 章的结果？',
        mis: R`杆 2 的角速度只写 \(\dot\theta_2\)——动能里要用相对地面的角速度 \(\dot\theta_1+\dot\theta_2\)。`,
        scene: '2d', view: { x: [-.6, 1.5], y: [-.35, 1.2] },
        knobs: [{ k: 'q2', label: R`\(\theta_2\)`, min: 0, max: 180, step: 5, val: 60, fmt: deg }, { k: 'a', label: R`肩速度 \(\dot\theta_1\)`, min: -3, max: 3, step: .1, val: 2 }, { k: 'b', label: R`肘速度 \(\dot\theta_2\)`, min: -3, max: 3, step: .1, val: 1 }],
        draw(g, s) {
          const q = [.3, rad(s.q2)], h = q[0] + q[1], P = L.fk(q, la), C = lerp(P[1], P[2], .5), k = .32, v1 = scale([-sn(q[0]), c(q[0])], .5 * s.a), v2 = scale([-sn(h), c(h)], .2 * (s.a + s.b)), v = add(v1, v2), K1 = .5 * (ROD.I1 + 3 * .0625) * s.a ** 2, Kt = .5 * 2 * LA.dot(v, v), Kr = .5 * ROD.I2 * (s.a + s.b) ** 2; s.K = [K1, Kt, Kr]; L.arm(g, q, la, { c: ['blue', 'teal'], w: 13, a: .7 }); g.dot(...C, { r: 7, c: 'green', ring: 'white' }); if (norm(v1) > .02) g.arrow(...C, ...add(C, v1, k), { c: 'blue', w: 5 }); if (norm(v2) > .02) g.arrow(...add(C, v1, k), ...add(C, v, k), { c: 'teal', w: 5 }); if (norm(v) > .02) g.arrow(...C, ...add(C, v, k), { c: 'red', w: 4 });
          const left = v2[0] < 0; if (norm(v2) > .02) g.text(...add(C, v, k), '自己甩出', { c: 'teal', bold: 1, align: left ? 'right' : 'left', dx: left ? -10 : 10 }); if (norm(v1) > .02) g.text(...add(C, v1, k), '手肘带走', { c: 'blue', bold: 1, align: left ? 'left' : 'right', dx: left ? 12 : -12, dy: -14 });
          const e = scale([-sn(q[0]), c(q[0])], .16), B = add(C, v1, k); if (Math.abs(s.q2) > 8 && norm(v1) > .1 && s.a > 0 && s.a + s.b > 0) { g.line(...B, ...add(B, e), { c: 'gray', dash: true }); g.arc(...B, .1, q[0] + PI / 2, h + PI / 2, { c: 'gold', w: 3, label: 'θ₂' }); } bar(g, 1.18, 0, K1, .28, 'blue', '杆 1'); bar(g, 1.38, 0, Kt + Kr, .28, 'teal', '杆 2');
        },
        info: s => s.K ? `K = 杆 1：${fmt(s.K[0])} + 杆 2 移动：${fmt(s.K[1])} + 杆 2 转动：${fmt(s.K[2])} = <b>${fmt(s.K[0] + s.K[1] + s.K[2])}</b> J` : ''
      },
      {
        sec: 'C 2R 推导', title: '2R 求导：矩阵形式的动力学',
        why: ['求完导，把含 q̈ 的、含速度的、含 g 的分成三堆。', '任何机械臂都能写成同一个样子，后面的仿真和控制全靠它。', '日常：账单按房租、吃饭、交通分类，一目了然｜工业现场：控制器里就是按这三项分别计算、分别补偿'],
        q: '求导之后一大堆项，怎样整理才好用？',
        body: R`把 \(\ddot{\mathbf q}\) 的系数收成矩阵：\[\boldsymbol\tau=\mathbf M(\mathbf q)\,\ddot{\mathbf q}+\mathbf V(\mathbf q,\dot{\mathbf q})+\mathbf G(\mathbf q)\]\[\begin{aligned}M_{11}&=I_1+m_1r_1^2+I_2\\&\quad+m_2(l_1^2+r_2^2+2l_1r_2c_2)\\M_{12}&=M_{21}=I_2+m_2(r_2^2+l_1r_2c_2)\\M_{22}&=I_2+m_2r_2^2\end{aligned}\]令 \(h=m_2l_1r_2s_2\)：\[\mathbf V=\begin{bmatrix}-h(2\dot\theta_1\dot\theta_2+\dot\theta_2^2)\\h\,\dot\theta_1^2\end{bmatrix}\]\[\mathbf G=\begin{bmatrix}(m_1r_1+m_2l_1)g\,c_1+m_2r_2g\,c_{12}\\m_2r_2g\,c_{12}\end{bmatrix}\]令 \(r_i=l_i,\ I_i=0\)，就回到第 8 章的公式。`,
        bodyS: '把要出的劲分成三份账单：<b>蓝</b>，让手臂加速的；<b>橙</b>，速度快了才出现的；<b>绿</b>，托住重量的。三份加起来就是电机该出的劲。<br>把两个速度都调成 0，橙色那份就消失；只剩加速和托重。',
        one: R`\(\boldsymbol\tau=\mathbf M\ddot{\mathbf q}+\mathbf V+\mathbf G\)，任何机械臂都长这样。`, next: '矩阵 M 里的每个数，说的是什么？',
        ex: { q: R`均匀杆 \(m=(3,2)\)，\(l=(0.5,0.4)\)，\(\theta_2=90^\circ\)，\(\dot\theta=(1,1)\)。求 \(\mathbf M\) 和 \(\mathbf V\)。`, s: [R`\(r=(0.25,0.2)\)，\(I_1=0.0625\)，\(I_2=0.0267\)`, R`\(M_{11}=0.0625+0.1875+0.0267+2(0.25+0.04+0)=0.857\)`, R`\(M_{12}=M_{22}=0.0267+0.08=0.107\)`, R`\(h=2\times0.5\times0.2\times1=0.2\)`], a: R`\(\mathbf M=\begin{bmatrix}0.857&0.107\\0.107&0.107\end{bmatrix}\)，\(\mathbf V=(-0.6,\ 0.2)\)` },
        hard: R`只看 \(\theta_2\)：\(\frac{\partial\mathcal L}{\partial\dot\theta_2}=(I_2+m_2r_2^2)(\dot\theta_1+\dot\theta_2)+m_2l_1r_2c_2\dot\theta_1\)。对时间求导，\(c_2\) 贡献 \(-m_2l_1r_2s_2\dot\theta_1\dot\theta_2\)。<br>\(\frac{\partial\mathcal L}{\partial\theta_2}=-m_2l_1r_2s_2\dot\theta_1(\dot\theta_1+\dot\theta_2)-m_2r_2gc_{12}\)。<br>相减时 \(\dot\theta_1\dot\theta_2\) 抵消，只剩 \(+m_2l_1r_2s_2\dot\theta_1^2\)。`,
        scene: '2d', view: { x: [0, 10], y: [0, 7.4] },
        knobs: [{ k: 'q2', label: R`\(\theta_2\)`, min: 0, max: 180, step: 5, val: 90, fmt: deg }, { k: 'd1', label: R`肩速度 \(\dot\theta_1\)`, min: -3, max: 3, step: .5, val: 1 }, { k: 'd2', label: R`肘速度 \(\dot\theta_2\)`, min: -3, max: 3, step: .5, val: 1 }, { k: 'a1', label: R`肩加速度 \(\ddot\theta_1\)`, min: -10, max: 10, step: 1, val: 3 }, { k: 'a2', label: R`肘加速度 \(\ddot\theta_2\)`, min: -10, max: 10, step: 1, val: 0 }],
        init(s) { s.D = L.dyn(ROD); },
        draw(g, s) {
          const q = [rad(20), rad(s.q2)], d = [s.d1, s.d2], a = [s.a1, s.a2], M = s.D.M(q), V = s.D.V(q, d), Gv = s.D.G(q), I = mul(M, a), tau = add(add(I, V), Gv); s.r = [I, V, Gv, tau]; const p = g.panel(.02, .42, .56, 1, { x: [-.55, 1.05], y: [-.3, .8], free: false, frame: false }); L.arm(p, q, la, { c: ['blue', 'teal'], w: 13 });
          const y = 6, col = v => v.map(x => [x]); L.mat(g, 1.3, y, M, { cw: 1.05, ch: .75, label: 'M', lc: 'blue', col: () => 'blue', n: 3, fs: 14 }); L.mat(g, 3.05, y, col(a), { cw: .75, ch: .75, label: '加速度', fs: 14, n: 0 }); g.text(3.85, y, '+', { fs: 20, bg: false }); L.mat(g, 4.75, y, col(V), { cw: 1.05, ch: .75, label: 'V', lc: 'orange', col: () => 'orange', fs: 14 }); g.text(5.65, y, '+', { fs: 20, bg: false }); L.mat(g, 6.6, y, col(Gv), { cw: 1.15, ch: .75, label: 'G', lc: 'green', col: () => 'green', fs: 14 }); g.text(7.6, y, '=', { fs: 20, bg: false }); L.mat(g, 8.7, y, col(tau), { cw: 1.25, ch: .75, label: '力矩 τ', lc: 'red', col: () => 'red', fs: 15 });
          const z = g.panel(.6, .42, .98, 1, { x: [-1, 11], y: [-1.25, 1.25] }), m = Math.max(5, ...s.r.flat().map(Math.abs)); z.line(-1, 0, 11, 0, { c: 'gray', w: 1.5 }); [0, 1].forEach(j => { const x = j ? 6.2 : .3; [[I[j], 'blue'], [V[j], 'orange'], [Gv[j], 'green'], [tau[j], 'red']].forEach(([v, k], i) => z.rect(x + i * 1.08, Math.min(0, v / m), .9, Math.max(.008, Math.abs(v / m)), { fill: k, c: k, fa: .55, r: 2 })); z.text(x + 2.1, -1.1, j ? '肘' : '肩', { bold: 1, fs: 14 }); });
        },
        info: s => s.r ? `肩：${fmt(s.r[0][0])} + ${fmt(s.r[1][0])} + ${fmt(s.r[2][0])} = <b>${fmt(s.r[3][0])}</b>　肘：${fmt(s.r[0][1])} + ${fmt(s.r[1][1])} + ${fmt(s.r[2][1])} = <b>${fmt(s.r[3][1])}</b> N·m` : ''
      },
      {
        sec: 'D 各项含义', title: 'M：惯性，还有关节间的牵连',
        g: { q: '水平面内，θ₂ = 90°。只给肩关节加逆时针力矩，手肘电机断电、可以自由转动。刚开始时前臂会怎样？', o: ['手肘锁在 90°，整条臂一起转', '前臂甩得更弯，θ₂ 变大', '前臂朝向几乎不变，θ₂ 变小'], a: 2, why: R`前臂有惯性，没人推它转，它就想保持朝向。上臂逆时针转，手肘的相对角 θ₂ 就跟着减小。这就是矩阵里非对角元素 \(M_{12}\) 的作用。` },
        why: ['一个关节加速，会牵动其他所有关节。', '对角线是"自己有多重"，非对角线是"牵连有多强"。', '日常：放松小臂，只用肩膀甩胳膊试一下｜工业现场：各关节独立调 PID 时，一个轴猛动会让别的轴抖一下'],
        q: R`\(\mathbf M(\mathbf q)\) 里每个数代表什么？`,
        body: R`<b>质量矩阵</b> \(\mathbf M\)（mass matrix）：<br>· \(M_{11}\)：锁住手肘时，肩关节感到的总惯量。它含 \(c_2\)，<b>伸直最大，折叠最小</b>。本例从 1.257 降到 0.457，差 2.75 倍；<br>· \(M_{22}\)：手肘只带前臂，是常数；<br>· \(M_{12}\)：<b>耦合</b>。肩以 \(\ddot\theta_1\) 加速时，为了让手肘不动，肘电机要出 \(M_{12}\ddot\theta_1\)。肘不出力时（无重力、从静止开始）\(\ddot\theta_2=-\frac{M_{12}}{M_{22}}\ddot\theta_1\)。\(\theta_2=90^\circ\) 时比值恰为 \(-1\)：前臂朝向瞬间不变。`,
        bodyS: '抓住鞭子的手一甩，后面那截<b>先留在原地</b>，过一会儿才跟上来。前臂就是那截鞭子。<br>按"再推一次"，看肩膀推动上臂时，前臂起初几乎保持朝向（灰色虚线是它原来的方向），手肘角度自己变小。',
        one: '对角元是自身惯量，非对角元是关节之间的牵连。', next: '两个关节都匀速转，还需要力矩吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'q0', label: '开始时的手肘角', min: 0, max: 170, step: 5, val: 90, fmt: deg, on: (v, s) => { s.go = 1; } }, { type: 'button', label: '再推一次', on(s) { s.go = 1; } }],
        init(s) { s.D = L.dyn({ ...ROD, g: 0 }); s.go = 1; },
        draw(g, s, t, dt) {
          if (s.go || s.locked) { s.x = [0, rad(s.q0), 0, 0]; s.go = 0; s.tm = 0; } s.tm += dt || 0; if (!s.locked && s.tm > .5) for (let i = 0; i < 4; i++) s.x = s.D.step(s.x, () => s.tm < 1.5 ? [.4, 0] : [-.35 * s.x[2], 0], Math.min(dt || 0, .04) / 4); if (s.tm > 5) s.go = 1;
          const p = g.panel(0, 0, 1, .6, { x: [-1.25, 1.35], y: [-.55, .95], free: false, frame: false }), Q = s.x.slice(0, 2), P = L.fk(Q, la), h = rad(s.q0); L.arm(p, Q, la, { c: ['blue', 'teal'], w: 14 }); p.line(...add(P[1], [c(h), sn(h)], -.12), ...add(P[1], [c(h), sn(h)], .6), { c: 'gray', dash: true, w: 2.5 }); if (s.locked || s.tm < 1.5) L.turn(p, 0, 0, .18, .4, 2.6, { c: 'orange' }); p.text(...P[1], '自由', { c: 'mut', dy: 28, fs: 13 });
          const X = LA.linspace(0, 180, 91), z = L.scope(g, 0, .63, 1, 1, { title: 'M 随 θ₂（度）的变化；蓝 M₁₁，橙 M₁₂，青 M₂₂', x: [0, 180], y: [-.25, 1.4], xt: [45, 90, 135, 180], yt: [.5, 1], cs: [[0, 0, 'blue'], [0, 1, 'orange'], [1, 1, 'teal']].map(([i, j, k]) => ({ P: X.map(x => [x, s.D.M([0, rad(x)])[i][j]]), c: k, w: 3 })) }), b = LA.deg(s.x[1]), bb = Math.abs(((b % 360) + 540) % 360 - 180), M = s.D.M(s.x); s.M = M; z.line(bb, -.25, bb, 1.4, { c: 'purple', dash: true }); z.dot(bb, M[0][0], { c: 'blue', r: 5 }); z.dot(bb, M[0][1], { c: 'orange', r: 5 }); z.dot(bb, M[1][1], { c: 'teal', r: 5 });
        },
        info: s => s.M ? `θ₂ = ${fmt(LA.deg(s.x[1]), 0)}°　M₁₁ = <b>${fmt(s.M[0][0], 3)}</b>，M₁₂ = <b>${fmt(s.M[0][1], 3)}</b>，M₂₂ = <b>${fmt(s.M[1][1], 3)}</b>` : ''
      },
      {
        sec: 'D 各项含义', title: 'V：速度带来的离心与科氏',
        q: '两个关节都匀速，加速度为 0，电机还要出力矩吗？',
        why: ['控制器只管位置误差，这些项会悄悄把手臂拽偏。', '它们按速度平方增长：速度加倍，力矩变四倍。', '日常：转弯开得越快，车越往外飘｜工业现场：慢速示教时轨迹很准，全速运行却跑偏，常常就是它们在作怪'],
        body: R`把 2R 的 \(\mathbf V\) 拆开：\[\mathbf V=\underbrace{\begin{bmatrix}-h\,\dot\theta_2^2\\h\,\dot\theta_1^2\end{bmatrix}}_{\text{离心：平方项}}+\underbrace{\begin{bmatrix}-2h\,\dot\theta_1\dot\theta_2\\0\end{bmatrix}}_{\text{科氏：乘积项}}\]\(h=m_2l_1r_2\sin\theta_2\)。读法：<br>· 肩匀速转，前臂想被<b>甩直</b>，手肘要出 \(h\dot\theta_1^2\) 才能保持弯曲；<br>· 只有手肘转，肩也会感到 \(-h\dot\theta_2^2\) 的反作用；<br>· 两个一起转，多出乘积项。<br>伸直（\(\sin\theta_2=0\)）时全部为 0。它们来自 \(\mathbf M\) 随姿势变化，\(\mathbf M\) 若是常数，\(\mathbf V\) 就不存在。`,
        bodyS: '抡起一根双截棍转圈，后半截会自己<b>甩直</b>。想让它保持弯着转，手腕就得使劲。这份劲就是<b>离心</b>。<br>先只开肩的速度，看肘那边冒出红柱；再把肘的速度也加上，肩那边多出橙柱：两个速度一起，才有的<b>科氏</b>。',
        one: R`速度平方和速度乘积的项；姿势变、\(\mathbf M\) 变，才会有。`, next: '剩下的重力项，和势能是什么关系？',
        ex: { q: R`上例的臂，\(\theta_2=90^\circ\)，\(\dot\theta=(3,0)\) rad/s 匀速。手肘要多少力矩（不计重力）？速度降到 1.5 呢？`, s: [R`\(h=0.2\)，\(V_2=h\dot\theta_1^2=0.2\times9\)`, R`一半速度：\(0.2\times2.25\)`], a: R`\(1.8\) N·m；\(0.45\) N·m，正好四分之一` },
        scene: '2d', view: { x: [-.85, 1.6], y: [-.7, 1.05] },
        knobs: [{ k: 'q2', label: R`\(\theta_2\)`, min: 0, max: 180, step: 5, val: 90, fmt: deg }, { k: 'd1', label: R`肩速度 \(\dot\theta_1\)`, min: -4, max: 4, step: .5, val: 3 }, { k: 'd2', label: R`肘速度 \(\dot\theta_2\)`, min: -4, max: 4, step: .5, val: 0 }],
        init(s) { s.a = 0; },
        draw(g, s, t, dt) {
          s.a += s.d1 * (dt || 0) * .35; const b = rad(s.q2), q = [s.a, b], P = L.fk(q, la), h = .2 * sn(b), ce = [-h * s.d2 ** 2, h * s.d1 ** 2], co = [-2 * h * s.d1 * s.d2, 0]; s.V = [ce, co]; g.circle(0, 0, norm(P[2]), { c: 'line', dash: true }); L.arm(g, q, la, { c: ['blue', 'teal'], w: 13 }); const C = lerp(P[1], P[2], .5), o = LA.unit(C); if (Math.abs(s.d1) > .3) g.arrow(...C, ...add(C, o, .035 * s.d1 ** 2), { c: 'purple', w: 4, label: '想往外甩' }); const k = .1, y = .1; g.line(1, y, 1.58, y, { c: 'gray', w: 1.5 });
          [[1.12, ce[0], 'red'], [1.24, co[0], 'orange'], [1.46, ce[1], 'red']].forEach(([x, v, c2]) => bar(g, x, y, clamp(v, -8, 8), k, c2, '', { w: .1 })); g.text(1.18, -.6, '肩', { bold: 1 }); g.text(1.46, -.6, '肘', { bold: 1 }); L.legend(g, 1, 1, [['离心', 'red'], ['科氏', 'orange']]);
        },
        info: s => s.V ? `V₁ = <b class="no">${fmt(s.V[0][0])}</b> + (${fmt(s.V[1][0])}) = <b>${fmt(s.V[0][0] + s.V[1][0])}</b>　V₂ = <b class="no">${fmt(s.V[0][1])}</b> N·m` : ''
      },
      {
        sec: 'D 各项含义', title: 'G：势能地形的坡度',
        why: ['重力项占了慢速机器人的绝大部分力矩。', '把势能画成地形，坡度就是电机要顶住的力矩。', '日常：停在坡上要踩刹车，停在平地不用｜工业现场：协作机器人能用手推着走，就是因为控制器实时补偿了 G'],
        q: '重力矩和势能有什么关系？',
        body: R`\(U\) 只和姿势有关，拉格朗日方程里它贡献的正是\[\mathbf G(\mathbf q)=\frac{\partial U}{\partial\mathbf q}=\begin{bmatrix}\partial U/\partial\theta_1\\\partial U/\partial\theta_2\end{bmatrix}\]右边的地图：横轴 \(\theta_1\)，纵轴 \(\theta_2\)，颜色越红势能越高。图上每个点是一个姿势，<b>坡度</b>就是需要的力矩。<br>坡度为 0 的地方不用出力：<b>谷底</b>是自然下垂，稳定；<b>山顶</b>是笔直竖起，平衡却不稳定，一碰就倒。<br>检查公式很方便：先写 \(U\)，求偏导，和 \(\mathbf G\) 对一对。`,
        bodyS: '一张山地图，图上每个点对应手臂的一个姿势。站在<b>斜坡</b>上，不使劲就会往下滑；坡越陡，越费劲。<b>谷底</b>最舒服，手臂自然下垂；<b>山顶</b>也是平的，但站不稳。<br>拖动蓝点在地图上走，看左边的手臂摆成什么样。',
        one: R`\(\mathbf G=\partial U/\partial\mathbf q\)，势能的坡度。`, next: '两种方法都学了，做题和写程序各用哪个？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true }, drag: '在右图里拖动姿势点',
        init(s) { s.p = [.3, .6]; s.D = L.dyn(ROD); },
        draw(g, s) {
          const q = s.p, U = (a, b) => s.D.U([a, b]), Gv = s.D.G(q); s.r = [U(...q), Gv]; const p = g.panel(0, .1, .5, .88, { x: [-1, 1], y: [-1, 1], free: false, frame: false }); L.arm(p, q, la, { c: ['blue', 'teal'], w: 13 }); [[0, 'orange'], [1, 'orange']].forEach(([i, k]) => { const P = L.fk(q, la)[i]; L.turn(p, ...P, .16, .5, .5 + clamp(Gv[i] / 22, -1, 1) * 2.7, { c: k }); });
          const z = g.panel(.53, .06, 1, .8, { title: '势能地形（横 θ₁，纵 θ₂）', x: [-PI, PI], y: [-PI, PI], free: false }); z.clip(() => { z.heat((a, b) => (U(a, b) + 25.1) / 50.2, { x: [-PI, PI], y: [-PI, PI], n: 44, cm: 'heat' }); }); [[-PI / 2, 0, '谷底'], [PI / 2, 0, '山顶']].forEach(([a, b, n]) => z.dot(a, b, { r: 5, c: 'white', label: n, lc: 'ink', dy: 20 })); const e = scale(Gv, -.055); if (norm(Gv) > .8) z.arrow(...q, q[0] + e[0], q[1] + e[1], { c: 'blue', w: 4, label: '往下滑' }); z.handle('p', s.p, { c: 'blue', min: [-3.1, -3.1], max: [3.1, 3.1] });
        },
        info: s => s.r ? `U = <b>${fmt(s.r[0], 1)}</b> J　托住需要 G = (<b>${s.r[1].map(v => fmt(v, 1)).join(', ')}</b>) N·m` : ''
      },
      {
        sec: 'D 各项含义', title: '两种方法，同一个答案',
        q: '什么时候用拉格朗日，什么时候用牛顿–欧拉？',
        why: ['考试时选对方法，能省一半时间。', '会用两种，还能互相验算。', '日常：地图导航和问路都能到，看你手里有什么｜工业现场：建模用能量法推符号式，实时控制用递推法算数值'],
        body: R`<b>拉格朗日</b>：全局标量，容易不漏项，直接得到 \(\mathbf M,\mathbf V,\mathbf G\) 的公式；关节一多，求导项数暴涨。<br><b>牛顿–欧拉</b>：逐杆递推，计算量只随关节数<b>成比例</b>增长，适合数值计算，还附带得到轴承受力。<br>另一条捷径，用第 6 章的雅可比直接写质量矩阵。\(\mathbf J_{v_i},\mathbf J_{\omega_i}\) 是第 \(i\) 杆<b>质心</b>的线、角速度雅可比：\[\mathbf M=\sum_i\left(m_i\mathbf J_{v_i}^{\top}\mathbf J_{v_i}+\mathbf J_{\omega_i}^{\top}\mathbf I_i\mathbf J_{\omega_i}\right)\]来自 \(K=\tfrac12\dot{\mathbf q}^{\top}\mathbf M\dot{\mathbf q}\)。画面把每根杆的贡献分开列出，加起来正好是 \(\mathbf M\)。`,
        bodyS: '算一桌菜钱：可以<b>一道一道</b>报价加起来（递推），也可以看<b>总账单</b>倒推（能量）。钱数一定一样，不一样就是有人算错了。<br>下面三张小表是三份贡献，加起来等于最后那张。拖滑块改变手肘角，看哪几份在变、哪几份不变。',
        one: '手推公式用能量，程序算数用递推，互相验算。', next: '方程到手。怎样用它预测机械臂的运动，又怎样规划轨迹？',
        ex: { q: R`用雅可比法求 \(M_{22}\)。`, s: [R`只有杆 2 随 \(\theta_2\) 动。\(\mathbf J_{v2}\) 第 2 列 \(=r_2(-s_{12},\,c_{12})\)，长度 \(r_2\)`, R`\(\mathbf J_{\omega2}\) 第 2 列是 1`], a: R`\(M_{22}=m_2r_2^2+I_2=0.08+0.0267=0.107\)，和前面一致` },
        scene: '2d', view: { x: [0, 10], y: [0, 7.4] },
        knobs: [{ k: 'q2', label: R`\(\theta_2\)`, min: 0, max: 180, step: 5, val: 60, fmt: deg }],
        draw(g, s) {
          const q = [.35, rad(s.q2)], h = q[0] + q[1], J1 = [[-.25 * sn(q[0]), 0], [.25 * c(q[0]), 0]], J2 = [[-.5 * sn(q[0]) - .2 * sn(h), -.2 * sn(h)], [.5 * c(q[0]) + .2 * c(h), .2 * c(h)]], A = mul(tr(J1), J1).map(r => r.map(v => v * 3)), B = mul(tr(J2), J2).map(r => r.map(v => v * 2)), I = [[ROD.I1 + ROD.I2, ROD.I2], [ROD.I2, ROD.I2]], M = A.map((r, i) => r.map((v, j) => v + B[i][j] + I[i][j])); s.M = M; s.N = L.dyn(ROD).M(q);
          const p = g.panel(.22, 0, .8, .5, { x: [-.6, 1.1], y: [-.3, .85], free: false, frame: false }), P = L.fk(q, la); L.arm(p, q, la, { c: ['blue', 'teal'], w: 13 }); p.dot(...lerp(P[0], P[1], .5), { r: 7, c: 'white', ring: 'blue' }); p.dot(...lerp(P[1], P[2], .5), { r: 7, c: 'white', ring: 'teal' }); const o = { cw: 1.05, ch: .72, n: 3, fs: 14 }, y = 1.9; L.mat(g, 1.25, y, A, { ...o, label: '杆 1 移动', lc: 'blue', col: () => 'blue' }); g.text(2.58, y, '+', { fs: 20, bg: false }); L.mat(g, 3.85, y, B, { ...o, label: '杆 2 移动', lc: 'teal', col: () => 'teal' }); g.text(5.18, y, '+', { fs: 20, bg: false }); L.mat(g, 6.4, y, I, { ...o, label: '两杆转动', lc: 'gold', col: () => 'gold' }); g.text(7.7, y, '=', { fs: 20, bg: false }); L.mat(g, 8.9, y, M, { ...o, cw: 1, label: 'M', lc: 'red', col: () => 'red' });
        },
        info: s => s.M ? `雅可比法 M₁₁ = <b>${fmt(s.M[0][0], 4)}</b>　能量法公式 M₁₁ = <b>${fmt(s.N[0][0], 4)}</b>` : ''
      }
    ],
    quiz: [
      { q: '拉格朗日函数的定义是？', o: [R`\(K+U\)`, R`\(K-U\)`, R`\(U-K\)`, R`\(K\cdot U\)`], a: 1, e: R`\(\mathcal L=K-U\)。总能量是 \(K+U\)，它在没有摩擦和电机时守恒，但推导方程用的是差。` },
      { q: R`对 \(\mathcal L=\tfrac12mr^2\dot\theta^2\) 求 \(\partial\mathcal L/\partial\theta\)，结果是？`, o: [R`\(mr^2\dot\theta\)`, R`\(mr^2\ddot\theta\)`, '0', R`\(mr\dot\theta^2\)`], a: 2, e: R`偏导时 \(\theta\) 和 \(\dot\theta\) 是互不相干的两个变量，式子里没有 \(\theta\) 本身，所以是 0。` },
      { q: R`RP 臂的力矩里有 \(2mr\dot r\dot\theta\)。它属于哪一类？`, o: ['惯性项', '重力项', '离心项', '科氏项'], a: 3, e: '含两个不同关节速度的乘积，就是科氏项；含同一个速度的平方，是离心项。' },
      { q: '2R 臂的速度相关项 V 在什么姿势全部为 0？', o: ['手臂伸直或折叠时', '手肘 90° 时', '手臂竖直时', '任何姿势都不为 0'], a: 0, e: R`\(\mathbf V\) 的每一项都含 \(\sin\theta_2\)，在 \(\theta_2=0\) 或 \(180^\circ\) 时为 0，与速度无关。` },
      { q: R`质量矩阵元素 \(M_{12}\) 不为 0 说明什么？`, o: ['两根连杆的质量大小不一样', '手臂正好处在奇异位形上', '两个关节加速时会互相影响', '两个关节之间存在摩擦力矩'], a: 2, e: R`\(M_{12}\ddot q_2\) 出现在关节 1 的方程里，\(M_{21}\ddot q_1\) 出现在关节 2 的方程里，这就是惯性耦合。` },
      { q: '要在控制器里每毫秒计算 6 轴机器人的力矩，通常选哪种？', o: ['拉格朗日展开式', '牛顿–欧拉递推', '只算重力项', '画受力图'], a: 1, e: '递推法的计算量只随关节数线性增长，数值计算快而稳定。拉格朗日法适合推导和理解。' }
    ],
    drills: [
      { en: R`PR arm: a prismatic joint lifts vertically by \(d\) and carries a revolute joint; the link has length \(l\) (massless), with a point mass \(m_2\) at its end; the slider has mass \(m_1\), and \(\theta\) is measured from the horizontal. Derive the two equations of motion using the Lagrangian method.`, q: R`PR 臂：移动关节竖直升降 \(d\)，带着一个转动关节；杆长 \(l\)（质量不计），末端质点 \(m_2\)，滑块质量 \(m_1\)，\(\theta\) 从水平量起。用拉格朗日法推导两条方程。`, s: [R`末端 \((l\cos\theta,\ d+l\sin\theta)\)，\(v^2=\dot d^2+2l\dot d\dot\theta\cos\theta+l^2\dot\theta^2\)`, R`\(K=\tfrac12m_1\dot d^2+\tfrac12m_2v^2\)，\(U=(m_1+m_2)gd+m_2gl\sin\theta\)`, R`对 \(d\)：\(\frac{\partial\mathcal L}{\partial\dot d}=(m_1+m_2)\dot d+m_2l\dot\theta\cos\theta\)，再对时间求导`, R`对 \(\theta\)：\(\frac{\partial\mathcal L}{\partial\dot\theta}=m_2l\dot d\cos\theta+m_2l^2\dot\theta\)；含 \(\dot d\dot\theta\sin\theta\) 的项抵消`], a: R`\[\begin{aligned}f&=(m_1+m_2)(\ddot d+g)+m_2l\,(c_\theta\ddot\theta-s_\theta\dot\theta^2)\\\tau&=m_2l^2\ddot\theta+m_2l\,c_\theta(\ddot d+g)\end{aligned}\]` },
      { en: R`Write the result of the previous problem in the form \(\mathbf M\ddot{\mathbf q}+\mathbf V+\mathbf G\) with \(\mathbf q=(d,\theta)\). Check that \(\mathbf M\) is symmetric and identify the centrifugal term.`, q: R`把上题写成 \(\mathbf M\ddot{\mathbf q}+\mathbf V+\mathbf G\)，\(\mathbf q=(d,\theta)\)。检查 \(\mathbf M\) 是否对称，指出离心项。`, s: [R`\(\ddot d,\ddot\theta\) 的系数：第 1 行 \((m_1+m_2,\ m_2lc_\theta)\)，第 2 行 \((m_2lc_\theta,\ m_2l^2)\)`, '不含加速度、含速度的归 V，含 g 的归 G'], a: R`\(\mathbf M=\begin{bmatrix}m_1+m_2&m_2lc_\theta\\m_2lc_\theta&m_2l^2\end{bmatrix}\)（对称），\(\mathbf V=(-m_2ls_\theta\dot\theta^2,\ 0)\)，\(\mathbf G=((m_1+m_2)g,\ m_2glc_\theta)\)；离心项是 \(-m_2ls_\theta\dot\theta^2\)` },
      { en: R`2R arm made of uniform rods: \(m=(3,2)\) kg, \(l=(0.5,0.4)\) m. Compute \(\mathbf M\) and \(\mathbf G\) for the horizontally stretched configuration. Which torques are required to accelerate the two joints from rest with \((2,0)\) rad/s²?`, q: R`均匀杆 2R：\(m=(3,2)\) kg，\(l=(0.5,0.4)\) m。求水平伸直时的 \(\mathbf M\) 和 \(\mathbf G\)；要从静止让两关节以 \((2,0)\) rad/s² 加速，力矩多大？`, s: [R`\(M_{11}=0.0625+0.1875+0.0267+2(0.25+0.04+0.2)=1.257\)`, R`\(M_{12}=0.0267+2(0.04+0.1)=0.307\)，\(M_{22}=0.107\)`, R`\(G_2=2\times0.2\times9.81=3.92\)，\(G_1=(0.75+1)\times9.81+3.92=21.09\)`, R`\(\tau=(2.51+21.09,\ 0.61+3.92)\)`], a: R`\(\tau=(23.6,\ 4.54)\) N·m；手肘虽然"不动"，也要多出 0.61 N·m` },
      { en: R`A mechanism has \(K=\tfrac12(a+b\cos q_2)\dot q_1^2+\tfrac12c\,\dot q_2^2\) and \(U=0\) (\(a,b,c\) are constants). Derive the equations of motion and state the type of each term.`, q: R`某机构 \(K=\tfrac12(a+b\cos q_2)\dot q_1^2+\tfrac12c\,\dot q_2^2\)，\(U=0\)（\(a,b,c\) 为常数）。推导方程，并指出每一项的类型。`, s: [R`\(q_1\)：\(\frac{d}{dt}[(a+b\cos q_2)\dot q_1]=(a+b\cos q_2)\ddot q_1-b\sin q_2\,\dot q_2\dot q_1\)`, R`\(q_2\)：\(c\ddot q_2-\frac{\partial K}{\partial q_2}=c\ddot q_2+\tfrac12b\sin q_2\,\dot q_1^2\)`], a: R`\(\tau_1=(a+b\cos q_2)\ddot q_1-b\sin q_2\dot q_1\dot q_2\)（惯性 + 科氏）；\(\tau_2=c\ddot q_2+\tfrac12b\sin q_2\dot q_1^2\)（惯性 + 离心）` }
    ],
    summary: [
      { t: '拉格朗日函数', d: '所有杆的动能减去势能', f: R`\mathcal L=K-U` },
      { t: '拉格朗日方程', d: '每个关节变量写一条', f: R`\frac{d}{dt}\frac{\partial\mathcal L}{\partial\dot q_i}-\frac{\partial\mathcal L}{\partial q_i}=\tau_i` },
      { t: '五步配方', d: '位置 → 动能 → 势能 → 相减 → 求导', f: R`K=\tfrac12mv_C^2+\tfrac12I_C\omega^2` },
      { t: '统一形式', d: '惯性、速度、重力三堆', f: R`\boldsymbol\tau=\mathbf M\ddot{\mathbf q}+\mathbf V+\mathbf G` },
      { t: 'V 的两类', d: '平方是离心，乘积是科氏，都来自 M 随姿势变化', f: R`h=m_2l_1r_2\sin\theta_2` },
      { t: 'G 与 U', d: '重力项是势能的坡度', f: R`\mathbf G=\partial U/\partial\mathbf q` }
    ],
    read: [
      { b: 'craig', s: '第 6 章（按索引查 "Lagrangian"）', t: '读拉格朗日法和状态空间方程' },
      { b: 'mr', s: '第 8 章 8.1、8.4 节', t: '读拉格朗日法和闭式动力学方程' }
    ]
  });
})();
