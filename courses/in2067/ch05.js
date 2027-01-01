/* IN2067 第 5 章：逆运动学。给手的位姿，反求关节角：几何法、代数法、腕部分离、数值法 */
(function () {
  const { rotx, roty, rotz, mul, rt, pt, I, fmt, seg, rad, dhc, chain, add, sub, scale, lerp, clamp, norm } = LA, PI = Math.PI, L = LIB_in2067, deg = L.deg, D = LA.deg;
  const c = Math.cos, sn = Math.sin, dg = (v, n = 0) => fmt(D(v), n) + '°';
  const inside = (p, l, m = .02) => { const r = Math.hypot(...p) || 1e-6, k = clamp(r, Math.abs(l[0] - l[1]) + m, l[0] + l[1] - m) / r; p[0] *= k; p[1] *= k; };
  /* 线段是否穿过矩形 b = [x, y, w, h] */
  const hitBox = (p, q, b) => LA.range(41, i => lerp(p, q, i / 40)).some(u => u[0] > b[0] && u[0] < b[0] + b[2] && u[1] > b[1] && u[1] < b[1] + b[3]);

  RCI.chapter(5, {
    title: '逆运动学', en: 'Inverse Kinematics',
    intro: { need: R`第 4 章：2R 的正运动学 \(x=l_1c_1+l_2c_{12}\)、工作空间是圆环；第 2 章：齐次矩阵求逆。`, goals: ['判断一个目标有没有解、有几个解，并说出怎么挑', '用余弦定理和 atan2 手算 2R 臂的全部逆解', R`解 \(a\cos\theta+b\sin\theta=c\) 这一类方程`, '把空间 3R、六轴臂拆成几个小问题来解', '说明数值法怎么一步步逼近，以及奇异附近为什么要加阻尼'] },
    steps: [
      {
        sec: 'A 有没有解', title: '反过来问：手要到那里，关节转多少',
        g: { q: '给 2R 臂一个目标点（在工作空间内部），能把手放到那里的关节角有几组？', o: ['1 组，和正运动学一样唯一', '2 组，肘朝上或朝下', '无穷多组'], a: 1, why: '把手固定在目标点，手肘可以在连线的上方，也可以在下方，两种摆法都到得了。只有完全伸直或完全折叠时，两种才合成一种。' },
        why: ['任务总是说"把手放到杯子那里"，电机却只听得懂角度。', '逆运动学负责翻译：末端位姿进，关节角出。', '日常：伸手按电灯开关，大脑不假思索就算好了肩和肘的角度｜工业现场：示教器上点"直线运动"，控制器每隔几毫秒解一次逆运动学'],
        q: '知道手要去哪，关节该转多少？',
        body: R`正运动学是 \(\mathbf q\to\mathbf x\)，代进公式就有答案，而且唯一。<b>逆运动学</b>（inverse kinematics）是 \(\mathbf x\to\mathbf q\)，要解一组含 sin、cos 的非线性方程，情况复杂得多：<br>• 目标在工作空间<b>外</b>：<b>无解</b>；<br>• 在工作空间<b>内部</b>：2R 有 <b>2 组</b>解；<br>• 正好在<b>边界</b>上：两组合并成 <b>1 组</b>。<br>拖动目标点，看两种摆法怎么靠近、合并、消失。`,
        bodyS: '有人把你的手按在墙上某一点。手没动，你的<b>胳膊肘</b>却还能朝上或朝下，这就是两组解。<br>墙上的点太远，胳膊伸直也够不到，就没有解；刚刚好伸直够到时，肘部没有选择，只剩一种姿势。拖着红点到处试试。',
        one: '逆运动学：可能 0 组、1 组、多组解。', next: '两组解都对，机器人该用哪一组？',
        mis: '无解是公式算错了——先看目标是不是在圆环外面，或者落在中间的洞里。',
        drag: '拖动目标点',
        scene: '2d', view: { x: [-3.4, 3.4], y: [-3.1, 3.1] },
        init(s) { s.p = [1.7, 1.5]; },
        draw(g, s) {
          const l = [1.8, 1.1], r = norm(s.p), hi = 2.9, lo = .7; g.circle(0, 0, hi, { c: 'gray', fill: 'blue', fa: .07, dash: true }); g.circle(0, 0, lo, { c: 'gray', fill: 'bg', fa: 1, dash: true });
          const A = L.ik(...s.p, l, -1), B = L.ik(...s.p, l, 1); s.n = !A ? 0 : Math.min(hi - r, r - lo) < .03 ? 1 : 2;
          if (!s.locked && A) { L.arm(g, B, l, { c: 'teal', w: 11, a: .45 }); L.arm(g, A, l, { w: 12 }); const e = L.fk(A, l)[1], f = L.fk(B, l)[1]; if (s.n === 2) { g.text(...e, '解 1', { c: 'blue', bold: 1, dy: -20 }); g.text(...f, '解 2', { c: 'teal', bold: 1, dy: 20 }); } } else { const a = Math.atan2(s.p[1], s.p[0]); L.arm(g, s.locked ? [1.2, -1.4] : r > hi ? [a, 0] : [a, PI], l, { w: 12, a: .6 }); }
          g.handle('p', s.p, { c: 'red', label: '目标', dx: 26, dy: -14 });
        },
        info(s) { const r = norm(s.p), l = [1.8, 1.1], A = L.ik(...s.p, l, -1), B = L.ik(...s.p, l, 1); return `离底座 ${fmt(r)}（圆环 0.70 到 2.90）：<b class="${A ? 'ok' : 'no'}">${!A ? '无解' : s.n === 1 ? '1 组解' : '2 组解'}</b>${A ? `<br>解 1：θ₁ = ${dg(LA.wrap(A[0]))}，θ₂ = ${dg(A[1])}　解 2：θ₁ = ${dg(LA.wrap(B[0]))}，θ₂ = ${dg(B[1])}` : ''}`; }
      },
      {
        sec: 'A 有没有解', title: '多组解里挑一组',
        why: ['公式会把所有解都给你，控制器只能执行一组。', '挑错了，手臂会突然甩一大圈，或者手肘撞上东西。', '日常：开车去同一个地方有两条路，一条在修路｜工业现场：六轴机器人对同一位姿常有 8 组解，控制器用"构型标志"记住选了哪一种'],
        q: '两组解都到得了，选哪一组？',
        body: R`先删掉不能用的，再挑最好的：<br><b>① 删</b>：超出关节限位的、会碰撞的。<br><b>② 挑</b>：离<b>当前姿势</b>最近的，也就是让 \(\sum_i w_i|\Delta\theta_i|\) 最小。靠近底座的关节带着整条手臂动，权重 \(w_i\) 取大一些。<br>灰色是当前姿势，另外两条是两组解。拖动目标或障碍物，看结论怎么变：有时近的那组被挡住，只好走远的。<br>解的个数和结构有关：2R 是 2 组，球形手腕六轴臂一般是 8 组，任意结构的 6R 臂最多 16 组。`,
        bodyS: '去够书架后面的东西，胳膊可以从左边绕，也可以从右边绕。<br>先排除撞到书架的那种，再从剩下的里面挑<b>动得最少</b>的。拖着橙色箱子挡住其中一种姿势，看机器人改主意。',
        one: '先去掉超限和碰撞的，再选离当前姿势最近的。', next: '怎样用纸笔把这两组解算出来？',
        drag: '拖动目标或箱子',
        scene: '2d', view: { x: [-1.8, 3.4], y: [-1.5, 3] },
        init(s) { s.p = [2.2, .9]; s.b = [1.5, .05]; },
        draw(g, s) {
          const l = [1.7, 1.2], now = [rad(100), rad(-70)]; inside(s.p, l); const S = [L.ik(...s.p, l, -1), L.ik(...s.p, l, 1)], b = [s.b[0] - .3, s.b[1] - .25, .6, .5]; g.rect(...b, { fill: 'orange', fa: .4, c: 'orange', w: 2 }); g.text(...s.b, '障碍', { bold: 1, bg: false, c: 'orange', dy: -32 });
          L.arm(g, now, l, { c: 'gray', a: .35, w: 11 }); g.text(...L.fk(now, l)[2], '现在', { c: 'mut', bold: 1, dy: -20 }); s.r = S.map((q, i) => { const P = L.fk(q, l), hit = hitBox(P[0], P[1], b) || hitBox(P[1], P[2], b), d = Math.abs(LA.wrap(q[0] - now[0])) + Math.abs(q[1] - now[1]); return { hit, d, q, P }; });
          const ok = s.r.filter(x => !x.hit).sort((a, b) => a.d - b.d)[0]; s.best = ok ? s.r.indexOf(ok) : -1; s.r.forEach((x, i) => { L.arm(g, x.q, l, { c: x.hit ? 'red' : ['blue', 'teal'][i], w: i === s.best ? 14 : 8, a: i === s.best ? 1 : .5, base: !i }); g.text(...x.P[1], `解 ${i + 1}` + (x.hit ? '：撞了' : i === s.best ? '：选它' : ''), { c: x.hit ? 'red' : ['blue', 'teal'][i], bold: 1, dy: i ? 24 : -22, dx: i ? 20 : -8 }); });
          g.handle('b', s.b, { c: 'orange' }); g.handle('p', s.p, { c: 'red', label: '目标', dx: 26 });
        },
        info: s => s.r ? s.r.map((x, i) => `解 ${i + 1}：两关节共转 ${dg(x.d)}，${x.hit ? '<span class="no">碰撞</span>' : '<span class="ok">可行</span>'}`).join('<br>') + `<br>选择：<b>${s.best < 0 ? '都不行，得换目标' : '解 ' + (s.best + 1)}</b>` : ''
      },
      {
        sec: 'B 几何法', title: '余弦定理求出 θ₂',
        why: ['两个未知数混在一起，先找一个只含其中一个的式子。', '目标离底座多远，只由手肘的弯曲决定，所以能单独解出 θ₂。', '日常：圆规两脚张多开，只看两个脚尖的距离｜工业现场：SCARA 控制器里的逆解就是这几行公式'],
        q: '两个角混在一起，先解哪一个？',
        body: R`底座、手肘、手构成三角形，三边 \(l_1,\ l_2,\ r=\sqrt{x^2+y^2}\)。手肘处的内角是 \(180^\circ-\theta_2\)。余弦定理给出\[r^2=l_1^2+l_2^2+2l_1l_2\cos\theta_2\]\[\cos\theta_2=\frac{x^2+y^2-l_1^2-l_2^2}{2\,l_1l_2}\]右边算出来若超出 \([-1,1]\)，<b>无解</b>。否则 \(\theta_2=\pm\arccos(\cdot)\)：正负两个值就是肘的两种摆法。<br>画面上：到底座距离 \(l_1\) 的圆，和到目标距离 \(l_2\) 的圆，两个交点就是手肘的两个可能位置。`,
        bodyS: '你知道自己上臂和前臂各多长，也知道要够的东西离肩膀多远。三条边都定了，三角形就定了，<b>手肘弯多少</b>随之确定。<br>两个圆相交的地方，就是手肘能待的地方。把目标拉太远，两个圆就碰不到，手也就够不着。',
        one: '目标距离决定肘的弯曲角，正负号对应两种摆法。', next: R`\(\theta_1\) 呢？反三角函数该用哪一个？`,
        hard: R`代数推导也一样。平方相加：\[\begin{aligned}x^2+y^2&=(l_1c_1+l_2c_{12})^2+(l_1s_1+l_2s_{12})^2\\&=l_1^2+l_2^2+2l_1l_2(c_1c_{12}+s_1s_{12})\end{aligned}\]而 \(c_1c_{12}+s_1s_{12}=\cos(\theta_1+\theta_2-\theta_1)=\cos\theta_2\)，\(\theta_1\) 自动消掉。`,
        ex: { q: R`\(l_1=2,\ l_2=1\)，目标 \((1.732,\ 2)\)。求 \(\theta_2\)。`, s: [R`\(r^2=1.732^2+2^2=3+4=7\)`, R`\(\cos\theta_2=\dfrac{7-4-1}{2\times2\times1}=0.5\)`, R`在 \([-1,1]\) 内，有解：\(\theta_2=\pm60^\circ\)`], a: R`\(\theta_2=60^\circ\) 或 \(-60^\circ\)` },
        mis: R`写成 \(\cos\theta_2=(l_1^2+l_2^2-r^2)/(2l_1l_2)\)——那是三角形<b>内角</b>的余弦，和 \(\theta_2\) 差一个负号。`,
        scene: '2d', view: { x: [-2.4, 4.4], y: [-2.5, 2.7] },
        knobs: [{ k: 'r', label: '目标距离 r', min: .7, max: 3.4, step: .05, val: 2.65 }],
        draw(g, s) {
          const l = [2, 1], a = rad(20), p = [s.r * c(a), s.r * sn(a)], A = L.ik(...p, l, -1), B = L.ik(...p, l, 1); g.circle(0, 0, 2, { c: 'blue', dash: true, w: 1.5 }); g.circle(...p, 1, { c: 'teal', dash: true, w: 1.5 }); g.line(0, 0, ...p, { c: 'purple', w: 3 }); g.text(p[0] * .42, p[1] * .42, 'r', { c: 'purple', bold: 1, fs: 17, dy: 16 });
          if (A) { const e = L.fk(A, l)[1], f = L.fk(B, l)[1]; L.arm(g, B, l, { a: .3, c: ['blue', 'teal'], w: 9, tip: false }); L.arm(g, A, l, { c: ['blue', 'teal'], w: 12, tip: false }); g.text(e[0] / 2, e[1] / 2, 'l₁', { c: 'blue', bold: 1, fs: 16, dy: -20 }); g.text((e[0] + p[0]) / 2, (e[1] + p[1]) / 2, 'l₂', { c: 'teal', bold: 1, fs: 16, dx: g.narrow ? -6 : 18, dy: g.narrow ? 14 : -10 }); const u = A[0]; g.line(...e, e[0] + .8 * c(u), e[1] + .8 * sn(u), { c: 'gray', dash: true }); g.arc(...e, .42, u, u + A[1], { c: 'gold', w: 3, label: 'θ₂' }); g.dot(...f, { r: 6, c: 'orange' }); } else { L.base(g); g.text(1, 2.45, '两个圆没有交点：无解', { c: 'red', bold: 1, fs: 16 }); }
          g.dot(...p, { r: 9, c: 'red', label: '目标', dx: 30, dy: 0 });
        },
        info(s) { const k = (s.r ** 2 - 5) / 4; return `\\(\\cos\\theta_2=\\dfrac{${fmt(s.r ** 2)}-4-1}{4}\\) = <b class="${Math.abs(k) <= 1 ? 'ok' : 'no'}">${fmt(k, 3)}</b>　${Math.abs(k) <= 1 ? `\\(\\theta_2\\) = ±${dg(Math.acos(k), 1)}` : '超出 [−1, 1]，无解'}`; }
      },
      {
        sec: 'B 几何法', title: '反正切：arctan 和 atan2',
        g: { q: R`点 \((-1,-1)\) 在第三象限。用计算器算 \(\arctan(y/x)\)，得到多少度？`, o: ['−135°，和实际方向一致', '45°，和实际方向相反', '135°，和实际方向一致'], a: 1, why: R`\(y/x=(-1)/(-1)=1\)，两个负号抵消了，计算器以为点在第一象限，给出 45°。真正的方向是 −135°。atan2 分别看 y 和 x 的符号，就不会弄错。` },
        why: ['逆解里到处要"由坐标求角度"，函数要选对。', '两个反正切函数，先看清交给它们的东西有什么不同。', '日常：看指南针读方向，其实是在求一个角度｜工业现场：控制器每解一次逆运动学，都要做好几次"由坐标求角度"'],
        q: '由坐标反求角度，用哪个函数？',
        body: R`\(\arctan(y/x)\) 先做除法，丢掉了符号信息，结果只落在 \(-90^\circ\) 到 \(90^\circ\)。<br>\(\operatorname{atan2}(y,x)\) 同时看两个数的符号，结果覆盖 \(-180^\circ\) 到 \(180^\circ\)。<b>先写 y，后写 x</b>。\(x=0\) 时也照样能用；只有 \((0,0)\) 没有定义。<br>由 cos 求角也有类似问题：\(\arccos\) 只给出 0° 到 180°，还分不清正负，且接近 0° 时误差很大。稳妥做法是先求 \(s_2=\pm\sqrt{1-c_2^2}\)，再写 \(\theta_2=\operatorname{atan2}(s_2,c_2)\)。`,
        bodyS: '朋友说"我往东和往北走的步数一样多"，你以为他在东北。可他两个数都是<b>负的</b>，其实在西南，正好反方向。<br>arctan 只看两个数的比值，所以被骗；atan2 会看正负号。把点拖到左半边，看红箭头指错方向。',
        one: 'atan2(y, x) 看两个符号，四个象限都对。', next: R`有了 atan2，\(\theta_1\) 就能一步写出来。`,
        drag: '把点拖到左半边试试',
        scene: '2d', view: { x: [-2.6, 2.6], y: [-2.2, 2.2] },
        init(s) { s.p = [-1.4, -1.1]; },
        draw(g, s) {
          const a = Math.atan2(s.p[1], s.p[0]), b = Math.atan(s.p[1] / (Math.abs(s.p[0]) < 1e-9 ? 1e-9 : s.p[0])), r = Math.max(.5, norm(s.p)); g.grid(1); g.axes({ xl: 'x', yl: 'y' }); [['Ⅰ', 2, 1.8], ['Ⅱ', -2, 1.8], ['Ⅲ', -2, -1.8], ['Ⅳ', 2, -1.8]].forEach(([n, x, y]) => g.text(x, y, n, { c: 'line', bold: 1, fs: 22 }));
          if (!s.locked) { g.arrow(0, 0, r * c(b), r * sn(b), { c: 'red', w: 4, a: .75 }); g.arc(0, 0, .75, 0, b, { c: 'red', w: 2.5, head: 1 }); g.text(r * c(b), r * sn(b), 'arctan(y/x)', { c: 'red', bold: 1, dy: b < 0 ? 18 : -18, dx: 20 }); g.arrow(0, 0, ...s.p, { c: 'green', w: 5 }); g.arc(0, 0, .45, 0, a, { c: 'green', w: 3, head: 1 }); }
          g.handle('p', s.p, { c: 'green', label: s.locked ? '(−1, −1)' : 'atan2(y, x)', dy: s.p[1] < 0 ? 26 : -24 });
        },
        info(s) { const b = Math.atan(s.p[1] / (Math.abs(s.p[0]) < 1e-9 ? 1e-9 : s.p[0])), a = Math.atan2(s.p[1], s.p[0]); return `arctan(y/x) = <b class="${Math.abs(a - b) < 1e-6 ? 'ok' : 'no'}">${dg(b)}</b>　atan2(${fmt(s.p[1], 1)}, ${fmt(s.p[0], 1)}) = <b class="ok">${dg(a)}</b>`; }
      },
      {
        sec: 'B 几何法', title: '两个角相减，得到 θ₁',
        q: 'θ₂ 有了，θ₁ 怎么求？',
        body: R`看三角形在底座处的两个角：<br>• \(\beta=\operatorname{atan2}(y,x)\)：目标的方向；<br>• \(\psi=\operatorname{atan2}(l_2s_2,\ l_1+l_2c_2)\)：从上臂转到"底座→手"连线的角度，由手肘弯曲造成。\[\theta_1=\operatorname{atan2}(y,x)-\operatorname{atan2}(l_2s_2,\ l_1+l_2c_2)\]\(\theta_2\) 取负时 \(\psi\) 也变负，相减就变成相加，公式<b>不用改</b>。这就是 2R 逆解的全部内容，考试直接按这三行写。`,
        bodyS: '要让手指向目标，可手肘弯着，手并不在上臂的延长线上，而是偏了一个角 ψ。<br>所以上臂要<b>提前让出</b>这个偏角：目标在哪个方向（β），减去弯肘带来的偏差（ψ），就是上臂该指的方向。切换肘上和肘下，看 ψ 换到另一边。',
        one: R`\(\theta_1\) = 目标方向 − 弯肘造成的偏角。`, next: '看图能解，换成纯代数，步骤是什么？',
        ex: { q: R`\(l_1=2,\ l_2=1\)，目标 \((1.732,2)\)，上一步得 \(\theta_2=\pm60^\circ\)。求 \(\theta_1\)。`, s: [R`\(\beta=\operatorname{atan2}(2,\,1.732)=49.1^\circ\)`, R`\(\theta_2=60^\circ\)：\(\psi=\operatorname{atan2}(0.866,\ 2.5)=19.1^\circ\)，\(\theta_1=30.0^\circ\)`, R`\(\theta_2=-60^\circ\)：\(\psi=-19.1^\circ\)，\(\theta_1=68.2^\circ\)`, R`验算第二组：\(2\cos68.2^\circ+\cos8.2^\circ=0.742+0.990=1.732\) ✓`], a: R`\((30^\circ,\ 60^\circ)\) 或 \((68.2^\circ,\ -60^\circ)\)` },
        mis: R`\(\theta_1\) 只算一个，再配上 \(\pm\theta_2\)——每个 \(\theta_2\) 都要配它自己的 \(\theta_1\)。`,
        drag: '拖动目标点',
        scene: '2d', view: { x: [-1.4, 3.6], y: [-1.2, 3] },
        knobs: [{ type: 'chips', k: 'e', label: '手肘', opts: [[1, R`肘下（\(\theta_2>0\)）`], [-1, R`肘上（\(\theta_2<0\)）`]], val: 1 }],
        init(s) { s.p = [1.732, 2]; },
        draw(g, s) {
          const l = [2, 1]; inside(s.p, l, .04); const q = L.ik(...s.p, l, s.e), be = Math.atan2(s.p[1], s.p[0]), ps = be - q[0]; s.v = { q, be, ps }; g.line(0, 0, 3.3, 0, { c: 'gray', w: 1.5 }); L.arm(g, q, l, { c: ['blue', 'teal'], w: 12, a: .8 }); g.line(0, 0, ...s.p, { c: 'purple', w: 3, dash: true });
          g.arc(0, 0, 1.15, 0, be, { c: 'purple', w: 3, label: 'β', head: 1 }); g.arc(0, 0, .8, q[0], be, { c: 'gold', w: 5, label: 'ψ', lo: 14 }); g.arc(0, 0, .5, 0, q[0], { c: 'blue', w: 3, label: 'θ₁', head: 1 }); g.handle('p', s.p, { c: 'red', label: '目标' });
        },
        info: s => s.v ? `\\(\\theta_2\\) = ${dg(s.v.q[1], 1)}　\\(\\beta\\) = ${dg(s.v.be, 1)}　\\(\\psi\\) = ${dg(s.v.ps, 1)}<br>\\(\\theta_1=\\beta-\\psi\\) = <b>${dg(s.v.q[0], 1)}</b>` : ''
      },
      {
        sec: 'C 代数法', title: '代数法：把一个箭头转到目标上',
        why: ['空间机械臂不好画三角形，需要一套只动笔不看图的办法。', '把"求角度"换成"把已知箭头转到已知位置"，下面的方程都照这个思路解。', '日常：转动门把手，让它对准墙上的标记，转了多少就是答案｜工业现场：自动推导逆解的软件，用的就是这些代数套路'],
        q: '不画图，纯靠式子怎么解？',
        body: R`求出 \(\theta_2\) 后，令 \(k_1=l_1+l_2c_2,\ k_2=l_2s_2\)（都是已知数）。正运动学变成\[\begin{bmatrix}x\\y\end{bmatrix}=\begin{bmatrix}c_1&-s_1\\s_1&c_1\end{bmatrix}\begin{bmatrix}k_1\\k_2\end{bmatrix}\]意思是：<b>把箭头 \((k_1,k_2)\) 转 \(\theta_1\)，正好落在 \((x,y)\) 上</b>。两个箭头一样长，方向角相减就是转角：\[\theta_1=\operatorname{atan2}(y,x)-\operatorname{atan2}(k_2,k_1)\]先自己拖 \(\theta_1\)，把蓝箭头对准红箭头，再和公式的答案比一比。`,
        bodyS: '手里有一根蓝色指针，目标是红色指针，两根一样长。要转多少度才能让它们重合？<br><b>红的角度减去蓝的角度</b>，就这么简单。蓝指针其实是"手肘已经弯好、上臂还水平"时手的位置。拖一拖，亲手对准它。',
        one: '转之前的方向角和转之后的方向角，相减就是关节角。', next: R`有些题只给一个方程，比如 \(3\cos\theta+4\sin\theta=2.5\)，怎么解？`,
        hard: R`完整步骤：<br>① \(c_2=\dfrac{x^2+y^2-l_1^2-l_2^2}{2l_1l_2}\)，检查 \(|c_2|\le1\)；<br>② \(s_2=\pm\sqrt{1-c_2^2}\)，\(\theta_2=\operatorname{atan2}(s_2,c_2)\)；<br>③ \(k_1=l_1+l_2c_2,\ k_2=l_2s_2\)，\(\theta_1=\operatorname{atan2}(y,x)-\operatorname{atan2}(k_2,k_1)\)；<br>④ 若还给定末端朝向 \(\phi\)（平面 3R），\(\theta_3=\phi-\theta_1-\theta_2\)。`,
        scene: '2d', view: { x: [-1.4, 3.6], y: [-1, 3.2] },
        knobs: [{ k: 'a', label: R`试 \(\theta_1\)`, min: -40, max: 110, step: 1, val: 0, fmt: deg }],
        draw(g, s) {
          const k = [2.5, .866], p = [1.732, 2], r = norm(k), a0 = Math.atan2(k[1], k[0]), a = rad(s.a); g.grid(1); g.arrow(0, 0, 3.4, 0, { c: 'gray', w: 1.5, label: 'x' }); g.arrow(0, 0, 0, 3, { c: 'gray', w: 1.5, label: 'y' }); g.circle(0, 0, r, { c: 'line', w: 1.5 });
          L.arm(g, [a, PI / 3], [2, 1], { a: .22, w: 10 }); g.arrow(0, 0, ...k, { c: 'blue', w: 3, a: .35 }); g.text(...k, '(k₁, k₂)', { c: 'blue', bold: 1, dx: 34 }); g.arrow(0, 0, ...p, { c: 'red', w: 5 }); g.text(...p, '(x, y)', { c: 'red', bold: 1, dy: -18 }); const e = [r * c(a0 + a), r * sn(a0 + a)]; g.arrow(0, 0, ...e, { c: 'blue', w: 5 }); g.arc(0, 0, 1.3, a0, a0 + a, { c: 'purple', w: 3, head: 1, label: 'θ₁' }); s.d = norm(sub(e, p));
        },
        info: s => `\\(\\operatorname{atan2}(2,\\,1.732)-\\operatorname{atan2}(0.866,\\,2.5)=49.1^\\circ-19.1^\\circ=30^\\circ\\)<br>你转到 ${deg(s.a)}，两个箭头尖相距 <b class="${s.d < .06 ? 'ok' : 'no'}">${fmt(s.d || 0)}</b>${s.d < .06 ? '，对准了' : ''}`
      },
      {
        sec: 'C 代数法', title: '一个方程：a cosθ + b sinθ = c',
        g: { q: R`\(a\cos\theta+b\sin\theta=c\) 在一圈之内，什么时候没有解？`, o: [R`\(c\) 是负数，即 \(c<0\) 时`, R`\(|c|>\sqrt{a^2+b^2}\) 时`, R`\(a,b\) 相等，即 \(a=b\) 时`], a: 1, why: R`左边是一条振幅为 \(\sqrt{a^2+b^2}\) 的正弦曲线。\(c\) 高过波峰或低过波谷，水平线就碰不到它。` },
        why: ['空间机械臂的逆解经常化简到这种单个方程。', '记住这一个套路，考试里一大半代数法的题就能解。', '日常：摩天轮上某个座舱，什么时刻正好到 30 米高？一圈里有两次｜工业现场：带偏置的机械臂，腰关节角就要解这种方程'],
        q: '只有一个方程、cos 和 sin 混在一起，怎么解？',
        body: R`cos 和 sin 的混合是<b>一条波</b>：\[a\cos\theta+b\sin\theta=\rho\cos(\theta-\gamma)\]其中 \(\rho=\sqrt{a^2+b^2}\)，\(\gamma=\operatorname{atan2}(b,a)\)。于是 \(\cos(\theta-\gamma)=c/\rho\)，\[\theta=\operatorname{atan2}(b,a)\pm\arccos\frac{c}{\sqrt{a^2+b^2}}\]水平线和曲线的两个交点就是两个解；相切时合成一个；碰不到就无解。`,
        bodyS: '摩天轮一圈，高度忽上忽下。问"什么时候在 30 米高"，画一条 30 米的水平线，和高度曲线的<b>交点</b>就是答案，一圈里通常有两次。<br>水平线高过最高点，就永远到不了。拖动 c，看交点怎么靠拢、消失。',
        one: '合成一条波，再和水平线求交点：两解、一解或无解。', next: '工具备齐了，来解空间机械臂。',
        hard: R`为什么能合成一条波：令 \(a=\rho\cos\gamma,\ b=\rho\sin\gamma\)，则 \(a\cos\theta+b\sin\theta=\rho(\cos\gamma\cos\theta+\sin\gamma\sin\theta)=\rho\cos(\theta-\gamma)\)。<br>另一种等价写法不用 arccos，数值更稳：\(\theta=\operatorname{atan2}(b,a)+\operatorname{atan2}(\pm\sqrt{a^2+b^2-c^2},\ c)\)。`,
        ex: { q: R`解 \(3\cos\theta+4\sin\theta=2.5\)。`, s: [R`\(\rho=\sqrt{9+16}=5\)，\(|2.5|\le5\)，有解`, R`\(\gamma=\operatorname{atan2}(4,3)=53.13^\circ\)`, R`\(\arccos(2.5/5)=60^\circ\)`], a: R`\(\theta=113.13^\circ\) 或 \(-6.87^\circ\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'a', label: 'a', min: -4, max: 4, step: .5, val: 3 }, { k: 'b', label: 'b', min: -4, max: 4, step: .5, val: 4 }, { k: 'c', label: 'c', min: -6, max: 6, step: .1, val: 2.5 }],
        draw(g, s, t) {
          const rho = Math.hypot(s.a, s.b), ga = Math.atan2(s.b, s.a), f = x => s.a * c(x) + s.b * sn(x), p = L.scope(g, 0, .02, 1, .62, { title: 'f(θ) = a cosθ + b sinθ（横轴：θ，单位度）', x: [-PI, PI], y: [-6.8, 6.8], xt: [-PI, -PI / 2, PI / 2, PI], xn: ['−180', '−90', '90', '180'], yt: [-5, 5], refs: [{ y: s.locked ? 9 : s.c, c: 'red', label: 'c' }] });
          p.plot(f, -PI, PI, { c: 'blue', w: 3 }); const ok = rho > 1e-6 && Math.abs(s.c) <= rho, S = ok ? [ga + Math.acos(s.c / rho), ga - Math.acos(s.c / rho)].map(LA.wrap) : []; s.S = S; s.rho = rho; if (!s.locked) S.forEach((x, i) => { p.dot(x, s.c, { r: 7, c: 'red' }); p.line(x, s.c, x, 0, { c: 'red', dash: true }); p.text(x, 0, dg(x, 1), { c: 'red', bold: 1, dy: s.c > 0 ? 28 : -14 }); });
          const w = g.panel(.25, .66, .75, 1, { title: '同一件事：转动的箭头投影到水平轴', x: [-9, 9], y: [-5.4, 5.4], free: false }), u = t % 6 / 6 * 2 * PI - PI, v = u - ga; w.circle(0, 0, rho, { c: 'line' }); w.line(-8, 0, 8, 0, { c: 'mut', w: 1.2 }); if (!s.locked) w.line(s.c, -5.2, s.c, 5.2, { c: 'red', dash: true }); w.arrow(0, 0, rho * c(v), rho * sn(v), { c: 'blue', w: 4 }); w.line(rho * c(v), rho * sn(v), rho * c(v), 0, { c: 'blue', dash: true }); p.dot(u, f(u), { r: 6, c: 'blue', ring: 'white' });
        },
        info: s => s.S == null ? '' : `\\(\\sqrt{a^2+b^2}\\) = ${fmt(s.rho)}　${s.S.length ? '解：<b>' + (Math.abs(LA.wrap(s.S[0] - s.S[1])) < 1e-3 ? dg(s.S[0], 1) : s.S.map(x => dg(x, 1)).join('　')) + '</b>' : '<span class="no">|c| 超过它，无解</span>'}`
      },
      {
        sec: 'C 代数法', title: '空间 3R：拆成"转腰 + 2R"',
        q: '空间里三个关节，怎么拆成会做的题？',
        why: ['三个方程三个未知数直接硬解很乱。', '上一章的"侧面图 + 转腰"反过来用，每一步只剩一个熟悉的小题。', '日常：先转身面对柜子，再决定手抬多高、伸多远｜工业现场：六轴臂逆解的前三个关节，正是这样求的'],
        body: R`目标 \((x,y,z)\)，肩高 \(h\)，偏置 \(b\)，大臂 \(l_2\)，小臂 \(l_3\)。<br><b>① 腰</b>：手臂总在过竖轴的平面里，从上往下看，\(\theta_1=\operatorname{atan2}(y,x)\)。<br><b>② 换到侧面图</b>：以肩为原点，\(r'=\sqrt{x^2+y^2}-b,\ z'=z-h\)。<br><b>③ 当成 2R 解</b>：\[\cos\theta_3=\frac{r'^2+z'^2-l_2^2-l_3^2}{2l_2l_3}\]\[\theta_2=\operatorname{atan2}(z',r')-\operatorname{atan2}(l_3s_3,\ l_2+l_3c_3)\]腰还有一种取法：\(\theta_1+180^\circ\)，手臂往后仰着够（此时 \(r'=-\sqrt{x^2+y^2}-b\)）。2 × 2，最多 <b>4 组</b>解。`,
        bodyS: '够冰箱上层的东西：先<b>转身</b>正对冰箱（腰），剩下的就是在一个竖直平面里抬肩、弯肘，和桌面上的 2R 一模一样。<br>让目标绕腰轴转（离腰轴远近和高度都不变），只有腰在转；把目标拉远、推近，或拖 z，肩和肘就要忙起来。',
        one: '先求腰，再在侧面图里当 2R 解。', next: '六个关节呢？还能拆吗？',
        ex: { q: R`\(h=0.4,\ b=0,\ l_2=0.5,\ l_3=0.4\)，目标 \((0.4,\ 0.3,\ 0.8)\)。求手臂朝前的两组解。`, s: [R`\(\theta_1=\operatorname{atan2}(0.3,0.4)=36.9^\circ\)`, R`\(r'=0.5,\ z'=0.4\)，\(r'^2+z'^2=0.41\)`, R`\(\cos\theta_3=\dfrac{0.41-0.25-0.16}{0.4}=0\)，\(\theta_3=\pm90^\circ\)`, R`\(\theta_3=90^\circ\)：\(\theta_2=38.7^\circ-\operatorname{atan2}(0.4,0.5)=0^\circ\)`, R`\(\theta_3=-90^\circ\)：\(\theta_2=38.7^\circ+38.7^\circ=77.3^\circ\)`], a: R`\((36.9^\circ,0^\circ,90^\circ)\) 和 \((36.9^\circ,77.3^\circ,-90^\circ)\)` },
        note: R`\(x=y=0\) 时手在腰轴正上方，\(\theta_1\) 可以任意取，有无穷多组解。这是一种奇异，下一章细讲。`,
        scene: '3d', cam: { target: [.3, .1, .5], r: 3.3, th: -1.05, ph: .38 },
        knobs: [{ k: 'x', label: '目标 x', min: -.6, max: .7, step: .01, val: .4 }, { k: 'y', label: '目标 y', min: -.6, max: .6, step: .01, val: .3 }, { k: 'z', label: '目标 z', min: .1, max: 1.1, step: .01, val: .8 }, { type: 'chips', k: 'e', label: '手肘', opts: [[-1, '肘上'], [1, '肘下']], val: -1 }],
        build(w, s) { w.ground({ size: 2.5, step: .25 }); const T = L.sixT([0, 0, 0, 0, 0, 0]).slice(0, 5); s.arm = w.arm(T, { r: .05, joints: [1, 2, 3], tip: false }); s.p = w.sphere([0, 0, 0], .05, { c: 'red' }); s.lp = w.label('p', '目标', [0, 0, 0], 'red'); s.pl = w.poly([[0, 0, 0], [1, 0, 0], [1, 0, 1]], { c: 'sky', op: .2 }); s.a = w.arrow([0, 0, 0], [1, 0, 0], { c: 'purple', r: .012 }); s.b = w.arrow([0, 0, 0], [0, 0, 1], { c: 'gold', r: .012 }); s.la = w.label('r', "r'", [0, 0, 0], 'dark'); s.lb = w.label('z', "z'", [0, 0, 0], 'gold'); },
        tick(w, s) { const p = [s.x, s.y, s.z], a = Math.atan2(s.y, s.x), r = Math.hypot(s.x, s.y), q = L.ik(r, s.z - .4, [.5, .4], s.e), d = [c(a), sn(a), 0], A = q || [Math.atan2(s.z - .4, r), 0]; s.q = q && [a, q[0], q[1]]; s.arm.set(chain([dhc(0, 0, .4, a), dhc(PI / 2, 0, 0, A[0]), dhc(0, .5, 0, A[1]), dhc(0, .4, 0, 0)])).op(q ? 1 : .4); s.p.at(p); s.lp.at(add(p, [0, 0, .07])); s.pl.set([[0, 0, 0], scale(d, 1), add(scale(d, 1), [0, 0, 1.25]), [0, 0, 1.25]]); const o = [0, 0, .4], m = add(o, d, r); s.a.set(o, m); s.b.set(m, p); s.la.at(lerp(o, m, .5)); s.lb.at(lerp(m, p, .5)); },
        info: s => s.q ? `\\(\\theta_1\\) = ${dg(s.q[0], 1)}，\\(\\theta_2\\) = ${dg(s.q[1], 1)}，\\(\\theta_3\\) = ${dg(s.q[2], 1)}` : '<span class="no">目标离肩超过 0.9 或小于 0.1：无解</span>'
      },
      {
        sec: 'D 六轴与数值', title: '六轴臂：先找腕心，再拧手腕',
        why: ['六个未知数搅在一起，很难直接解。', '球形手腕让腕心只跟前三个关节有关，一道 6 元题拆成两道 3 元题。', '日常：开锁时先把手腕送到锁前，再转手腕把钥匙对正｜工业现场：多数六轴工业机器人采用这种结构，图的就是能写出公式解，又快又稳'],
        q: '六个关节的逆解，从哪里下手？',
        body: R`把位置和朝向拆开来算，叫<b>腕部分离</b>。Pieper 证明：只要六轴臂有相邻三根轴交于一点，逆解就能写成公式。球形手腕正好满足。<br><b>① 退回腕心</b>：手的 z 轴 \(\hat{\mathbf z}_T\) 和工具长 \(d_T\) 已知，\[\mathbf p_{wc}=\mathbf p-d_T\,\hat{\mathbf z}_T\]<b>② 前三关节</b>：把 \(\mathbf p_{wc}\) 当目标，用上一步的空间 3R 办法。<br><b>③ 剩余旋转</b>：\({}^{3}_{6}\mathbf R=({}^{0}_{3}\mathbf R)^{\top}\,{}^{0}_{6}\mathbf R\)。<br><b>④ 后三关节</b>：\({}^{3}_{6}\mathbf R\) 就是一组 ZYZ 欧拉角（依次绕 z、y、z 轴的三个角），反算思路和第 1 章的 RPY 一样，公式见推导。<br>前三关节最多 4 组，手腕 2 组（翻不翻腕），共 <b>8 组</b>。`,
        bodyS: '要把钥匙插进锁孔：先想好<b>手腕</b>该停在哪（从锁孔沿钥匙方向往回退一段），用肩膀和手肘把手腕送到那里，最后只<b>拧手腕</b>对准角度。<br>改变手的朝向：手指尖不动，金色的腕心却在换位置，整条手臂跟着调整。',
        one: '先由工具方向退回腕心，再分两次各解三个关节。', next: '如果手腕三轴不相交，写不出公式怎么办？',
        hard: R`对本课这台六轴臂，\({}^{3}_{6}\mathbf R=\mathbf R_x(90^\circ)\,\mathbf R_z(\theta_4)\,\mathbf R_y(\theta_5)\,\mathbf R_z(\theta_6)\)。两边左乘 \(\mathbf R_x(-90^\circ)\)，记结果为 \(\mathbf M\)，就只剩标准的 <b>ZYZ 反算</b>：\[\mathbf M=\mathbf R_z(\theta_4)\,\mathbf R_y(\theta_5)\,\mathbf R_z(\theta_6)\]乘开后，第 3 列和第 3 行最简单（\(c_4=\cos\theta_4\)，余类推）：\[m_{13}=c_4s_5,\ \ m_{23}=s_4s_5,\ \ m_{33}=c_5\]\[m_{31}=-s_5c_6,\ \ m_{32}=s_5s_6\]\(m_{13}\)、\(m_{23}\) 平方相加得 \(s_5^2\)，所以\[\theta_5=\operatorname{atan2}\!\left(\pm\sqrt{m_{13}^2+m_{23}^2},\ m_{33}\right)\]<b>取正号</b>（不翻腕）：\(\theta_4=\operatorname{atan2}(m_{23},m_{13})\)，\(\theta_6=\operatorname{atan2}(m_{32},-m_{31})\)。<br><b>取负号</b>（翻腕）：这两个 atan2 的自变量全部变号，\(\theta_4,\theta_6\) 各差 180°。<br><b>特殊情况 \(\theta_5=0\)</b>（ZYZ 里中间角 \(\beta=0\)）：上面两式变成 atan2(0,0)，算不出来。这时 \(\mathbf M=\mathbf R_z(\theta_4+\theta_6)\)，只能定出\[\theta_4+\theta_6=\operatorname{atan2}(m_{21},m_{11})\]常见做法是让 \(\theta_4\) 保持不动（或取 0），这就是手腕奇异。\(\theta_5=180^\circ\) 时同理，只能定出 \(\theta_4-\theta_6=\operatorname{atan2}(-m_{12},m_{22})\)。<br><b>代数字试一遍</b>（保留 3 位小数）：\[\mathbf M=\begin{bmatrix}-0.047&-0.660&0.750\\0.789&0.436&0.433\\-0.612&0.612&0.500\end{bmatrix}\]取正号：\(s_5=\sqrt{0.750^2+0.433^2}=0.866\)，\(\theta_5=\operatorname{atan2}(0.866,\ 0.500)=60^\circ\)。<br>\(\theta_4=\operatorname{atan2}(0.433,\ 0.750)=30^\circ\)，\(\theta_6=\operatorname{atan2}(0.612,\ 0.612)=45^\circ\)。<br>乘回去核对：\(m_{13}=c_4s_5=0.866\times0.866=0.750\)，\(m_{23}=s_4s_5=0.5\times0.866=0.433\)，\(m_{32}=s_5s_6=0.866\times0.707=0.612\)，都对得上。<br>取负号得另一组：\((-150^\circ,\ -60^\circ,\ -135^\circ)\)，代回去是同一个 \(\mathbf M\)。`,
        ex: { q: R`工具尖端目标 \((0.6,\ 0.2,\ 0.5)\)，工具竖直朝下，\(d_T=0.25\)。腕心在哪？`, s: [R`工具朝下：\(\hat{\mathbf z}_T=(0,0,-1)\)`, R`\(\mathbf p_{wc}=(0.6,0.2,0.5)-0.25\,(0,0,-1)\)`], a: R`\((0.6,\ 0.2,\ 0.75)\)，在尖端正上方 0.25` },
        scene: '3d', cam: { target: [.55, 0, .75], r: 4.2, th: -1.1, ph: .3 },
        knobs: [{ k: 'pi', label: '手的俯仰', min: 60, max: 180, step: 1, val: 150, fmt: deg }, { k: 'ya', label: '手的偏转', min: -90, max: 90, step: 1, val: 0, fmt: deg }, { k: 'z', label: '尖端高度', min: .3, max: 1.1, step: .01, val: .55 }, { type: 'chips', k: 'fl', label: '翻腕', opts: [[1, '不翻'], [-1, '翻']], val: 1 }],
        build(w, s) { w.ground({ size: 3, step: .5 }); const T = L.sixT([0, 1, 1, 0, .5, 0]); s.arm = w.arm(T.slice(0, 5), { r: .065, joints: [1, 2, 3], tip: false }); s.tool = w.cyl([0, 0, 0], [0, 0, 1], .028, { c: 'gray' }); s.g = L.grip(w, { k: .5 }); s.wc = w.sphere([0, 0, 0], .07, { c: 'yellow' }); s.lw = w.label('wc', '腕心', [0, 0, 0], 'gold'); s.back = w.arrow([0, 0, 0], [0, 0, 1], { c: 'red', r: .014 }); s.f = w.frame(I(4), .22, { r: .011, label: '目标 {T}' }); s.ax = w.cyl([0, 0, 0], [0, 0, 1], .018, { c: 'purple' }); },
        tick(w, s) { const T = rt(mul(rotz(rad(s.ya)), roty(rad(s.pi))), [.95, .15, s.z]), q = L.sixIK(T, -1, s.fl); s.q = q; const p = LA.t(T), wc = add(p, [T[0][2], T[1][2], T[2][2]], -L.SIX.dt); s.w = wc; s.f.set(T); s.g.set(T); s.wc.at(wc); s.lw.at(add(wc, [0, 0, .1])); s.tool.set(wc, lerp(wc, p, .6)); const o = [.05, -.05, 0]; s.back.set(add(p, o), add(wc, o)); if (q) { const A = L.sixT(q), z = [A[5][0][2], A[5][1][2], A[5][2][2]]; s.arm.set(A.slice(0, 5)); s.ax.set(add(wc, z, -.22), add(wc, z, .22)); } s.arm.show(!!q); s.ax.show(!!q); },
        info: s => s.w ? `腕心 (${s.w.map(v => fmt(v)).join(', ')})<br>${s.q ? '前三：' + s.q.slice(0, 3).map(v => dg(v)).join('，') + '　后三：<b>' + s.q.slice(3).map(v => dg(v)).join('，') + '</b>' : '<span class="no">腕心超出范围，无解</span>'}` : ''
      },
      {
        sec: 'D 六轴与数值', title: '写不出公式时：试一步，改一步',
        why: ['很多机械臂没有球形手腕，或者有 7 个关节，写不出现成公式。', '数值法对任何结构都能用，只需要会算正运动学。', '日常：调淋浴水温，拧一点、试一下、再拧一点｜工业现场：ROS 里常用的通用逆解求解器，主体就是这种迭代'],
        q: '没有公式，怎么逼近答案？',
        body: R`能用公式直接写出的解叫<b>解析解</b>（封闭解）；写不出时只能一步步逼近。逼近之前要先知道：<b>关节动一点，手动多少</b>。<br>例：\(l=(2,1)\)、\(\mathbf q=(30^\circ,60^\circ)\) 时，只让关节 1 转 0.01 rad，手约移动 \((-0.0201,\ 0.0172)\) m；只让关节 2 转，手约移动 \((-0.010,\ 0)\) m。两组数各除以 0.01（转得越小，算出的比值越准），竖着排成一张表，叫<b>雅可比矩阵</b> \(\mathbf J\)（第 6 章细讲）：\[\mathbf J=\begin{bmatrix}-2&-1\\1.732&0\end{bmatrix}\]任意姿势下的写法是\[\mathbf J=\begin{bmatrix}-l_1s_1-l_2s_{12}&-l_2s_{12}\\l_1c_1+l_2c_{12}&l_2c_{12}\end{bmatrix}\]反过来用它：设误差 \(\mathbf e=\mathbf x_d-\mathbf x\)，解 \(\mathbf J\,\Delta\mathbf q=\mathbf e\)，更新 \(\mathbf q\leftarrow\mathbf q+\Delta\mathbf q\)，重算误差，反复几次。这叫<b>牛顿法</b>。`,
        bodyS: '在陌生的淋浴间调水温：左边拧一点，看热了多少；右边拧一点，看热了多少。心里有数以后，估一个"大概各拧多少"，拧过去；差一点，就再来一次。<br>点"走一步"，看误差怎么一次比一次小，三四次就到了。',
        one: '用当前的变化率估一步，走完重估，几次就收敛。', next: '手臂快伸直时，这个办法还好用吗？',
        ex: { q: R`\(l=(2,1)\)，从 \(\mathbf q=(30^\circ,60^\circ)\) 出发，目标 \((1.5,\ 2.2)\)。做一次牛顿迭代。`, s: [R`现在的位置 \((1.732,2)\)，\(\mathbf e=(-0.232,\ 0.2)\)`, R`\(\mathbf J=\begin{bmatrix}-2&-1\\1.732&0\end{bmatrix}\)`, R`第 2 行：\(1.732\,\Delta\theta_1=0.2\)，\(\Delta\theta_1=0.1155\) rad \(=6.62^\circ\)`, R`第 1 行：\(-2\times0.1155-\Delta\theta_2=-0.232\)，\(\Delta\theta_2=0.0011\) rad \(=0.06^\circ\)`], a: R`\(\mathbf q=(36.62^\circ,\ 60.06^\circ)\)，误差从 0.306 降到 0.018` },
        note: R`上面这张表只对当前姿势准，走一步就要重算。牛顿法从哪里出发，决定它收敛到哪一组解。`,
        drag: '拖动目标点',
        scene: '2d', view: { x: [-1.6, 3.6], y: [-1, 3.3] },
        knobs: [{ type: 'button', label: '走一步', on(s) { s.go = 1; s.auto = 0; } }, { type: 'button', label: '从头开始', on(s) { s.q = [rad(5), rad(100)]; s.H = []; s.auto = 0; } }],
        init(s) { s.p = [1.5, 2.2]; s.q = [rad(5), rad(100)]; s.H = []; s.auto = 1; s.last = 0; },
        draw(g, s, t) {
          const l = [2, 1]; inside(s.p, l, .05); const x = L.fk(s.q, l)[2], e = sub(s.p, x), J = L.jac(s.q, l); if (s.dragged) { s.auto = 0; }
          if (s.auto && t - s.last > 1.1 && norm(e) > 1e-3) { s.go = 1; s.last = t; } if (s.go) { s.go = 0; const d = LA.solve(J, e); if (d && norm(e) > 1e-9) { s.H.push([x, norm(e)]); if (s.H.length > 8) s.H.shift(); const k = Math.min(1, 1.2 / norm(d)); s.q = add(s.q, d, k); } }
          s.show = s.show ? lerp(s.show, s.q, .15) : s.q; g.grid(1); L.arm(g, s.show, l, { w: 12, a: .75, tip: false }); const y = L.fk(s.q, l)[2]; s.H.forEach(([h, n], i) => { g.dot(...h, { r: 5, c: 'gray' }); if (!i) g.text(...h, '起点', { c: 'mut', fs: 12, dy: 15 }); if (i) g.line(...s.H[i - 1][0], ...h, { c: 'gray', dash: true }); }); if (s.H.length) g.line(...s.H[s.H.length - 1][0], ...y, { c: 'gray', dash: true }); g.dot(...y, { r: 7, c: 'blue' });
          [['red', 0], ['green', 1]].forEach(([k, i]) => g.arrow(...y, y[0] + J[0][i] * .28, y[1] + J[1][i] * .28, { c: k, w: 3, a: .8, label: `关节 ${i + 1}`, fs: 12, lk: .92 })); g.handle('p', s.p, { c: 'purple', label: '目标', dx: g.narrow ? 32 : 0, dy: g.narrow ? 6 : 28 }); s.err = norm(sub(s.p, y));
        },
        info: s => `误差：${s.H.map(h => fmt(h[1], 3)).concat(`<b>${fmt(s.err || 0, 4)}</b>`).join(' → ')}<br>红绿箭头：两个关节各自能把手推向哪边`
      },
      {
        sec: 'D 六轴与数值', title: '手臂快伸直时，迭代还灵吗',
        g: { q: '手臂几乎伸直，目标比它够得到的地方还远一点。直接用牛顿法迭代会怎样？', o: ['平稳停在最靠近的点上', '关节角大幅来回乱跳', '算一步就报错停下来'], a: 1, why: R`伸直时两个关节都只能把手往侧面推，谁也没法往外推。方程仍要求"往外走"，只好用巨大的 \(\Delta\mathbf q\) 去凑，结果手臂甩飞。` },
        why: ['快伸直、快折叠时，两根箭头几乎平行，方程快没有解了。', '数值逆解里常配一个叫"阻尼"的保护项，这一步看它管什么。', '日常：伸长胳膊去够高处的东西｜工业现场：示教点动经过伸直姿势附近时，控制器要另作处理'],
        q: '接近伸直时，牛顿法还能正常收敛吗？',
        body: R`左：牛顿法 \(\Delta\mathbf q=\mathbf J^{-1}\mathbf e\)。伸直时 \(\det\mathbf J\approx0\)，逆矩阵的元素变得巨大。<br>右：<b>阻尼最小二乘</b>（damped least squares），改成让\[\|\mathbf J\Delta\mathbf q-\mathbf e\|^2+\lambda^2\|\Delta\mathbf q\|^2\]最小，既要误差小，也要关节动得少。解是\[\Delta\mathbf q=\mathbf J^{\top}(\mathbf J\mathbf J^{\top}+\lambda^2\mathbf I)^{-1}\mathbf e\]\(\lambda=0\) 就退回牛顿法；\(\lambda\) 越大越稳、也越慢。目标够不着时，它会停在离目标最近的地方。`,
        bodyS: '两个人推同一辆卡在坑里的车。左边的人不管三七二十一全力猛推，车一会儿冲过头，一会儿又弹回来。右边的人每次只用<b>适中的力气</b>，推不动就算了，稳稳停在离目标最近的地方。<br>拖动 λ：越大越谨慎，太大就慢吞吞。',
        one: 'λ 限制每一步的大小：离奇异越近越需要它。', next: R`\(\mathbf J\) 这张表到底是什么？它还能告诉我们速度和力。下一章：雅可比矩阵。`,
        hard: R`对 \(\Delta\mathbf q\) 求导并令其为 0：\((\mathbf J^{\top}\mathbf J+\lambda^2\mathbf I)\Delta\mathbf q=\mathbf J^{\top}\mathbf e\)。再用恒等式 \((\mathbf J^{\top}\mathbf J+\lambda^2\mathbf I)^{-1}\mathbf J^{\top}=\mathbf J^{\top}(\mathbf J\mathbf J^{\top}+\lambda^2\mathbf I)^{-1}\)，就是正文的形式。加了 \(\lambda^2\mathbf I\) 之后，括号里的矩阵永远可逆。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '目标', opts: [['out', '差一点够不着'], ['in', '够得着']], val: 'out', on(v, s) { s.S = null; } }, { k: 'lam', label: R`阻尼 \(\lambda\)`, min: .05, max: 1, step: .05, val: .3 }],
        draw(g, s, t) {
          const l = [2, 1], tg = s.m === 'out' ? [2.7, 1.9] : [2.3, 1.6], u = Math.floor(t / .55) % 18, N = lam => { let q = [rad(20), rad(4)]; const Q = [q], E = [], M = []; for (let i = 0; i < 18; i++) { const e = sub(tg, L.fk(q, l)[2]), J = L.jac(q, l), y = LA.solve(add(mul(J, LA.T(J)), I(2), lam * lam), e) || [0, 0], d = mul(LA.T(J), y); E.push(norm(e)); M.push(D(norm(d))); q = add(q, d); Q.push(q); } return { Q, E, M }; };
          const A = s.locked ? null : N(0), B = s.locked ? null : N(s.lam), pn = (x0, x1, S, n, col) => { const p = g.panel(x0, 0, x1, .6, { title: n, x: [-3.2, 3.4], y: [-3.1, 3.1], free: false }); p.clip(() => { p.circle(0, 0, 3, { c: 'gray', dash: true, w: 1.5 }); const q = S ? S.Q[u] : [rad(20), rad(4)]; if (S && u) L.arm(p, S.Q[u - 1], l, { a: .25, w: 8, base: false }); L.arm(p, q, l, { w: 10, c: col }); p.dot(...tg, { r: 8, c: 'red' }); }); };
          pn(0, .49, A, '牛顿法（λ = 0）', 'orange'); pn(.51, 1, B, `阻尼最小二乘（λ = ${fmt(s.lam)}）`, 'blue');
          const p = L.scope(g, 0, .64, 1, 1, { title: '误差随迭代次数的变化（橙：牛顿法，蓝：阻尼）', x: [0, 17], y: [0, 5.5], xt: [5, 10, 15], yt: [2, 4], cs: A ? [{ P: A.E.map((v, i) => [i, v]), c: 'orange' }, { P: B.E.map((v, i) => [i, v]), c: 'blue', w: 3.5 }] : [] }); if (A) { p.dot(u, Math.min(5.5, A.E[u]), { r: 5, c: 'orange' }); p.dot(u, B.E[u], { r: 5, c: 'blue' }); s.r = { u, a: A, b: B }; }
        },
        info: s => s.r ? `第 ${s.r.u + 1} 步：牛顿法误差 ${fmt(s.r.a.E[s.r.u])}，这一步关节要转 <b class="no">${fmt(s.r.a.M[s.r.u], 0)}°</b><br>阻尼法误差 ${fmt(s.r.b.E[s.r.u])}，这一步只转 <b class="ok">${fmt(s.r.b.M[s.r.u], 0)}°</b>` : ''
      }
    ],
    quiz: [
      { q: '2R 臂的目标点正好在工作空间的外边界上，有几组逆解？', o: ['0 组', '2 组', '1 组', '无穷多组'], a: 2, e: '外边界上手臂必须完全伸直，肘上和肘下合并成同一种姿势。' },
      { q: R`点 \((-2,\ 2)\) 的方向角，正确的是？`, o: [R`\(\operatorname{atan2}(2,-2)=135^\circ\)`, R`\(\arctan(2/(-2))=-45^\circ\)`, R`\(\operatorname{atan2}(-2,2)=-45^\circ\)`, R`\(\operatorname{atan2}(2,2)=45^\circ\)`], a: 0, e: 'atan2 先写 y 后写 x，并保留各自的符号。这个点在第二象限，方向是 135°。arctan 只看比值，把它当成了第四象限的点。' },
      { q: R`\(l_1=l_2=1\)，目标距底座 \(r=1\)。\(\theta_2\) 是多少？`, o: [R`\(\pm60^\circ\)`, R`\(\pm90^\circ\)`, R`\(\pm30^\circ\)`, R`\(\pm120^\circ\)`], a: 3, e: R`\(\cos\theta_2=(1-1-1)/2=-0.5\)，\(\theta_2=\pm120^\circ\)。三边都是 1 的等边三角形，肘部内角 60°，而 \(\theta_2\) 是它的补角。` },
      { q: R`\(a\cos\theta+b\sin\theta=c\)，当 \(|c|<\sqrt{a^2+b^2}\) 时，一圈之内有几个解？`, o: ['1 个', '2 个', '4 个', '没有解'], a: 1, e: R`左边是振幅 \(\sqrt{a^2+b^2}\) 的一条波，水平线低于波峰、高于波谷时，一圈里正好交两次。` },
      { q: '六轴臂能用"腕部分离"的关键条件是什么？', o: ['六个关节全部都是转动关节', '有三根相邻的轴交于一点', '所有连杆一样长', '底座固定在地面上'], a: 1, e: '后三根轴交于一点时，腕心位置与后三个关节无关，6 元问题才能拆成两个 3 元问题。只满足"都是转动关节"还不够。' },
      { q: R`阻尼最小二乘里把 \(\lambda\) 调大，会怎样？`, o: ['收敛变得更快，但更容易甩飞', '能到达工作空间以外的点', '每步更小、更稳，但收敛更慢', '没有影响，λ 只影响显示'], a: 2, e: R`\(\lambda\) 惩罚关节动作的大小。越大，每步走得越保守，奇异附近越稳，代价是靠近目标更慢。` }
    ],
    drills: [
      { en: R`Planar 2R arm with \(l_1=0.5,\ l_2=0.4\) and goal \((0.3,\ 0.6)\). Compute all inverse kinematic solutions.`, q: R`平面 2R，\(l_1=0.5,\ l_2=0.4\)，目标 \((0.3,\ 0.6)\)。求全部逆解。`, s: [R`\(r^2=0.09+0.36=0.45\)，\(\cos\theta_2=\dfrac{0.45-0.25-0.16}{0.4}=0.1\)`, R`\(\theta_2=\pm84.3^\circ\)，\(s_2=\pm0.995\)`, R`\(\beta=\operatorname{atan2}(0.6,0.3)=63.4^\circ\)`, R`\(\psi=\operatorname{atan2}(\pm0.398,\ 0.54)=\pm36.4^\circ\)`, R`\(\theta_1=63.4^\circ\mp36.4^\circ\)`], a: R`\((27.0^\circ,\ 84.3^\circ)\) 和 \((99.8^\circ,\ -84.3^\circ)\)` },
      { en: R`Planar 3R arm with \(l=(1,1,0.5)\). The end effector is required to be at \((1.5,\ 1)\) with orientation \(\phi=0^\circ\). Compute all inverse kinematic solutions.`, q: R`平面 3R，\(l=(1,1,0.5)\)，要求末端在 \((1.5,\ 1)\)、朝向 \(\phi=0^\circ\)。求全部逆解。`, s: [R`先退回手腕：\((1.5-0.5\cos0^\circ,\ 1-0.5\sin0^\circ)=(1,\ 1)\)`, R`前两关节是 2R：\(\cos\theta_2=(2-1-1)/2=0\)，\(\theta_2=\pm90^\circ\)`, R`\(\theta_2=90^\circ\)：\(\theta_1=45^\circ-45^\circ=0^\circ\)；\(\theta_2=-90^\circ\)：\(\theta_1=90^\circ\)`, R`\(\theta_3=\phi-\theta_1-\theta_2\)`], a: R`\((0^\circ,90^\circ,-90^\circ)\) 和 \((90^\circ,-90^\circ,0^\circ)\)` },
      { en: R`Solve the equation \(\sqrt3\cos\theta+\sin\theta=1\) and verify your solutions.`, q: R`解方程 \(\sqrt3\cos\theta+\sin\theta=1\)，并验算。`, s: [R`\(\rho=\sqrt{3+1}=2\)，\(\gamma=\operatorname{atan2}(1,\sqrt3)=30^\circ\)`, R`\(\arccos(1/2)=60^\circ\)`, R`\(\theta=30^\circ\pm60^\circ\)`, R`验算 \(90^\circ\)：\(0+1=1\) ✓；\(-30^\circ\)：\(\sqrt3\times0.866-0.5=1\) ✓`], a: R`\(\theta=90^\circ\) 或 \(-30^\circ\)` },
      { en: R`Planar RP arm: \(x=r\cos\theta,\ y=r\sin\theta\), \(0<r\le1.2\). The goal is \((-0.6,\ 0.8)\). Compute the inverse kinematics. What if the goal is changed to \((-0.9,\ 1.2)\)?`, q: R`平面 RP 臂：\(x=r\cos\theta,\ y=r\sin\theta\)，\(0<r\le1.2\)。目标 \((-0.6,\ 0.8)\)。求逆解；若目标改为 \((-0.9,\ 1.2)\) 呢？`, s: [R`\(r=\sqrt{0.36+0.64}=1\le1.2\)，可达`, R`\(\theta=\operatorname{atan2}(0.8,-0.6)=126.9^\circ\)`, R`第二个目标：\(r=\sqrt{0.81+1.44}=1.5>1.2\)`], a: R`\((\theta,r)=(126.9^\circ,\ 1)\)，只有一组（因为 \(r>0\)）；第二个目标无解` }
    ],
    summary: [
      { t: '先看有没有解', d: '目标在圆环内 2 组、边界 1 组、外面 0 组', f: R`|l_1-l_2|\le r\le l_1+l_2` },
      { t: '求 θ₂', d: '余弦定理，正负号是两种肘', f: R`\cos\theta_2=\frac{x^2+y^2-l_1^2-l_2^2}{2l_1l_2}` },
      { t: '求 θ₁', d: '目标方向减去弯肘的偏角', f: R`\operatorname{atan2}(y,x)-\operatorname{atan2}(l_2s_2,l_1+l_2c_2)` },
      { t: '单个方程', d: R`合成一条波，\(|c|\) 太大就无解`, f: R`\theta=\operatorname{atan2}(b,a)\pm\arccos\frac{c}{\sqrt{a^2+b^2}}` },
      { t: '六轴臂', d: '退回腕心，前三和后三分开解，最多 8 组', f: R`\mathbf p_{wc}=\mathbf p-d_T\,\hat{\mathbf z}_T` },
      { t: '数值法', d: '估一步、走一步；奇异附近加阻尼', f: R`\Delta\mathbf q=\mathbf J^{\top}(\mathbf J\mathbf J^{\top}+\lambda^2\mathbf I)^{-1}\mathbf e` }
    ],
    read: [
      { b: 'craig', s: '第 4 章', t: '读可解性、多解和解析解的代数与几何做法' },
      { b: 'mr', s: '第 6 章 6.1、6.2 节', t: '读解析逆解和数值逆解' }
    ]
  });
})();
