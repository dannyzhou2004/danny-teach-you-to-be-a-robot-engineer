/* EI70140 第 5 章：凸与 KKT。下坡会不会停错 → 凸集 → 凸函数 → 二次型 → 两个电机分力（等式）→ 上限（不等式）→ KKT → 何时充分 */
(function () {
  const R = String.raw, { fmt, range, clamp } = LA;
  const sign = v => fmt(v).replace(/^-/, '−');
  const TAU = 2 * Math.PI;

  /* 有两个坑的函数和它的下坡 */
  const bumpy = x => .25 * x ** 4 - x * x + .35 * x + 2;
  const dBumpy = x => x ** 3 - 2 * x + .35;
  const bowl = x => .5 * (x - .3) ** 2 + .6;
  const descend = (df, x0, n) => { const out = [x0]; let x = x0; for (let i = 0; i < n; i++) { x -= .12 * df(x); out.push(x); } return out; };

  /* 画等高线 + 约束用的方格面板 */
  const plane = (g, o = {}) => {
    const p = g.panel(.02, .03, .98, .97, { title: o.title, x: o.x || [-.8, 3], y: o.y || [-.5, 2.8], free: false, pad: { l: 26, r: 10, t: 28, b: 14 } });
    p.axes({ xt: [1, 2], yt: [1, 2], xl: o.xl || 'u₁', yl: o.yl || 'u₂' });
    return p;
  };
  const circles = (p, cx, cy, rs, c) => rs.forEach(r => p.path(range(73, i => [cx + r * Math.cos(i / 72 * TAU), cy + r * Math.sin(i / 72 * TAU)]), { c: c || 'purple', w: 1.6, a: .7 }));
  /* 两个电机：min u1² + u2²，u1 + u2 = b，u1 ≤ c */
  const split = (c, b = 2) => {
    const free = b / 2, active = c < free - 1e-9;
    const u1 = active ? c : free, u2 = b - u1;
    return { u1, u2, nu: -2 * u2, mu: active ? 2 * (u2 - u1) : 0, active };
  };
  /* 角落问题：min (x−2)² + (y−1.5)²，x + y ≤ 2，x ≤ 1 */
  const CAND = { a: [1, 1], b: [1.25, .75], c: [1, .5], d: [.5, 1.5] };
  const kktAt = ([x, y]) => {
    const d = [-2 * (x - 2), -2 * (y - 1.5)], feas = x + y <= 2 + 1e-9 && x <= 1 + 1e-9;
    const a1 = Math.abs(x + y - 2) < 1e-9, a2 = Math.abs(x - 1) < 1e-9;
    let m1 = 0, m2 = 0, ok = false;
    if (a1 && a2) { m1 = d[1]; m2 = d[0] - d[1]; ok = m1 >= 0 && m2 >= 0; }
    else if (a1) { m1 = d[0]; ok = Math.abs(d[0] - d[1]) < 1e-9 && m1 >= 0; }
    else if (a2) { m2 = d[0]; ok = Math.abs(d[1]) < 1e-9 && m2 >= 0; }
    else ok = Math.hypot(...d) < 1e-9;
    return { d, feas, a1, a2, m1, m2, ok: ok && feas };
  };

  RCI.chapter(5, {
    title: '优化基础：凸与 KKT', en: 'Convexity and KKT Conditions',
    intro: {
      need: '会求一元函数的导数，知道向量和点在平面上怎么画。梯度在第 5 步当场讲。IN2064 第 8 章讲过拉格朗日，没学过也能跟。',
      goals: ['看图和用二阶导数判断一个集合、一个函数是否凸', '说清为什么凸问题的局部最优就是全局最优', '对带一个等式约束的小问题用乘子求解', '写出 KKT 四组条件，并解一个二维不等式问题', '说出 KKT 什么时候充分、什么时候只是必要']
    },
    steps: [
      {
        sec: 'A 凸', title: '顺着下坡走，能走到最低吗',
        q: '控制器用"往下坡走"来找最省的做法，会不会停错地方？',
        why: ['学完这一章，机器人多会一件事：在推力有上限时，判断找到的做法是不是真的最省。', '第 4 章的公式写不进上限，下一步只能靠数值优化，优化前要知道哪些问题好解。', '日常：蒙着眼下山，可能停在半山腰的小洼地｜工业现场：路径规划器绕柱子时常卡在某一侧'],
        g: { q: '图上这条曲线有两个坑。从右边的坡上开始一直往下走，会停在哪里？', o: ['右边的浅坑，走不到最低处', '中间的小山顶，停住不动', '左边的深坑，也就是最低点'], a: 0, why: '下坡只看脚下的斜率。到了右坑底，四周都是上坡，它无从知道左边还有更深的。' },
        body: R`<b>下坡法</b>：看当前点的斜率，往低处挪一小步，重复。它停在哪，全看从哪出发。停下的点只保证"附近没有更低的"，叫<b>局部最优</b>（local minimum）。整条曲线上最低的叫<b>全局最优</b>。<br>拖动起点试试。换成"一个碗"的曲线，无论从哪出发都到同一个底。这种"只有一个底"的性质就是本章要说清的<b>凸</b>。`,
        bodyS: '手里只有一根探路棍，只能知道脚边哪里更低。地形像碗时这样走很稳；地形有几个坑时，走到哪个坑全看起点。<br>切换两种地形，拖起点。',
        one: '下坡只能保证局部最优；碗形地形才保证是全局最优。', next: '"碗形"怎样说得精确？先看可以走的区域。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'x0', label: '起点', min: -1.8, max: 2, step: .1, val: 1.9 }, { type: 'chips', k: 'f', label: '地形', opts: [['two', '两个坑'], ['one', '一个碗']], val: 'two' }],
        init(s) { s.t0 = 0; s.sig = ''; },
        draw(g, s, t) {
          const two = s.locked || s.f === 'two', f = two ? bumpy : bowl, df = two ? dBumpy : x => x - .3, x0 = s.locked ? 1.9 : s.x0, sig = x0 + s.f;
          if (s.sig !== sig) { s.sig = sig; s.t0 = t; }
          const p = g.panel(.02, .03, .98, .97, { title: '高度 = 代价', x: [-2.2, 2.2], y: [-.3, 4], pad: { l: 26, r: 10, t: 28, b: 14 } });
          p.axes({ at: [-2.2, 0], xt: [-1, 0, 1], yt: [1, 2, 3] });
          p.clip(() => p.plot(f, -2.2, 2.2, { c: 'blue', w: 3 }));
          if (s.locked) { p.dot(x0, f(x0), { r: 10, c: 'gold' }); p.text(x0, f(x0), '从这里出发', { dy: -20, bold: 1, c: 'gold' }); return; }
          const path = descend(df, x0, 80), n = Math.min(80, Math.floor((t - s.t0) * 14)), x = path[Math.max(0, n)];
          p.dot(x0, f(x0), { r: 5, c: 'mut' }); p.dot(x, f(x), { r: 10, c: 'gold' });
        },
        info: s => { const two = s.f === 'two', e = descend(two ? dBumpy : x => x - .3, s.x0, 200)[200]; return `停在 x = ${sign(e)}，代价 <b>${fmt((two ? bumpy : bowl)(e))}</b>`; }
      },
      {
        sec: 'A 凸', title: '能走的区域是什么形状',
        q: '区域里任意两点之间直走，会不会走出去？',
        why: ['优化只能在允许的范围里找，范围的形状决定好不好找。', '挖掉一个障碍物之后，从两边绕是两类完全不同的走法。', '日常：方形房间里两点直走不会撞墙，回字形走廊就会｜工业现场：避障让机械臂的可行区域不再凸'],
        g: { q: '平面上挖掉一个圆形的杯子，剩下的"手能去的区域"是凸的吗？', o: ['不是，有些连线穿过杯子', '要看杯子的半径有多大', '是，因为区域连成一整片'], a: 0, why: '取杯子两侧的两点，连线必然穿过圆内，那一段不在区域里。和半径大小无关。' },
        body: R`一个集合是<b>凸集</b>（convex set），指其中任意两点的连线整段都在集合里：\[\theta a+(1-\theta)b\in C,\qquad 0\le\theta\le1\]\(\theta\) 从 0 到 1，这个点就从 \(b\) 滑到 \(a\)。<br>方框、圆盘、半平面是凸的；环形、L 形、"挖掉杯子的平面"不是。几个凸集的<b>交</b>仍然是凸集，所以多条线性限制围出的区域一定凸。`,
        bodyS: '在区域里任选两点拉一根绳子，绳子从不出界，就叫凸。凹进去一块或中间有洞，就能拉出越界的绳子。<br>换形状，转动绳子，红色那一段表示出界。',
        one: '任意两点连线不出界的集合是凸集。', next: '区域说清了，代价函数的"碗形"又怎么说？',
        scene: '2d', view: { x: [-2, 2], y: [-1.5, 1.5] },
        knobs: [{ type: 'chips', k: 'sh', label: '形状', opts: [['box', '方框'], ['disk', '圆盘'], ['L', 'L 形'], ['hole', '挖掉杯子']], val: 'hole' }, { k: 'a', label: '转动绳子', min: 0, max: 180, step: 15, val: 0 }],
        draw(g, s) {
          const sh = s.locked ? 'hole' : s.sh;
          const inside = (x, y) => sh === 'box' ? Math.abs(x) <= 1.3 && Math.abs(y) <= 1
            : sh === 'disk' ? x * x + y * y <= 1.44
              : sh === 'L' ? Math.abs(x) <= 1.3 && Math.abs(y) <= 1.1 && !(x > -.3 && y > -.2)
                : Math.abs(x) <= 1.7 && Math.abs(y) <= 1.2 && x * x + y * y >= .25;
          if (sh === 'box') g.poly([[-1.3, -1], [1.3, -1], [1.3, 1], [-1.3, 1]], { fill: 'blue', fa: .2, c: 'blue', w: 2 });
          else if (sh === 'disk') g.poly(range(60, i => [1.2 * Math.cos(i / 60 * TAU), 1.2 * Math.sin(i / 60 * TAU)]), { fill: 'blue', fa: .2, c: 'blue', w: 2 });
          else if (sh === 'L') g.poly([[-1.3, -1.1], [1.3, -1.1], [1.3, -.2], [-.3, -.2], [-.3, 1.1], [-1.3, 1.1]], { fill: 'blue', fa: .2, c: 'blue', w: 2 });
          else { g.poly([[-1.7, -1.2], [1.7, -1.2], [1.7, 1.2], [-1.7, 1.2]], { fill: 'blue', fa: .2, c: 'blue', w: 2 }); g.poly(range(48, i => [.5 * Math.cos(i / 48 * TAU), .5 * Math.sin(i / 48 * TAU)]), { fill: 'bg', fa: 1, c: 'gold', w: 2.5 }); g.text(0, 0, '杯子', { c: 'gold', bold: 1, bg: false }); }
          if (s.locked) { g.text(0, .85, '手能去的区域', { bold: 1 }); return; }
          const th = s.a * Math.PI / 180, d = [Math.cos(th), Math.sin(th)];
          const [a, b] = sh === 'L' ? [[-.8, .9], [1.1 - s.a / 180 * 1.9, -.65]] : [[-d[0], -d[1]], d];
          range(60, i => i).forEach(i => {
            const q = k => [a[0] + (b[0] - a[0]) * k / 60, a[1] + (b[1] - a[1]) * k / 60], m = q(i + .5);
            g.line(...q(i), ...q(i + 1), { c: inside(...m) ? 'green' : 'red', w: 5 });
          });
          g.dot(a[0], a[1], { r: 8, c: 'gold' }); g.dot(b[0], b[1], { r: 8, c: 'gold' });
        },
        info: s => ({ box: '方框：任何两点的绳子都在里面，<b>凸</b>', disk: '圆盘：<b>凸</b>', L: 'L 形：两条胳膊上的两点，绳子可以穿过缺口，<b>不凸</b>', hole: '挖掉杯子：穿过中间的绳子出界，<b>不凸</b>' })[s.sh]
      },
      {
        sec: 'A 凸', title: '弦在曲线上面',
        q: '怎样用一句话说清"函数是碗形的"？',
        why: ['考试会让你判断给定函数是否凸。', '有了定义，多维函数也能判断，不必靠画图。', '日常：两种方案各掺一半，结果不比平均值差｜工业现场：二次代价、绝对值代价都是凸的'],
        body: R`在曲线上取两点连一条线段（弦）。如果弦总在曲线上方或贴着它，函数是<b>凸函数</b>（convex function）：\[f(\theta a+(1-\theta)b)\le\theta f(a)+(1-\theta)f(b)\]读作"中间点的值，不超过两端值按同样比例的平均"。<br>光滑的一元函数还有好用的判据：二阶导数 \(f''(x)\ge0\)，也就是斜率一路只增不减。`,
        bodyS: '两个点之间绷一根绳，绳子始终在地面上方，这块地就是碗形。若有一段地面冒到绳子上面，就不是。<br>换函数、拖两端，红色段表示地面高过了绳子。',
        one: '弦总在曲线上方的函数是凸函数。', next: '两个变量时，碗、马鞍怎么一眼分出来？',
        ex: { q: R`用定义验证 \(f(x)=x^2\)，取 \(a=0,b=2,\theta=0.5\)。`, s: [R`中间点 \(x=1\)，\(f=1\)`, R`两端平均 \(0.5\times0+0.5\times4=2\)`], a: R`\(1\le2\)，符合` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'f', label: '函数', opts: [['sq', '\\(x^2\\)'], ['abs', '\\(|x|\\)'], ['two', '两个坑']], val: 'two' }, { k: 'a', label: '左端', min: -2, max: 0, step: .2, val: -1.4 }, { k: 'b', label: '右端', min: 0, max: 2, step: .2, val: 1.2 }],
        draw(g, s) {
          const f = { sq: x => x * x, abs: x => Math.abs(x) + .4, two: bumpy }[s.f], a = s.a, b = Math.max(s.b, a + .2);
          const p = g.panel(.02, .03, .98, .97, { title: '曲线和弦', x: [-2.2, 2.2], y: [-.3, 4.3], pad: { l: 26, r: 10, t: 28, b: 14 } });
          p.axes({ at: [-2.2, 0], xt: [-1, 0, 1], yt: [1, 2, 3, 4] });
          p.clip(() => p.plot(f, -2.2, 2.2, { c: 'blue', w: 3 }));
          range(40, i => i).forEach(i => {
            const x = k => a + (b - a) * k / 40, y = k => f(a) + (f(b) - f(a)) * k / 40, m = (x(i) + x(i + 1)) / 2;
            p.line(x(i), y(i), x(i + 1), y(i + 1), { c: f(m) > (y(i) + y(i + 1)) / 2 + 1e-9 ? 'red' : 'green', w: 3.5 });
          });
          p.dot(a, f(a), { r: 7, c: 'gold' }); p.dot(b, f(b), { r: 7, c: 'gold' });
        },
        info: s => { const f = { sq: x => x * x, abs: x => Math.abs(x) + .4, two: bumpy }[s.f], a = s.a, b = Math.max(s.b, a + .2), m = (a + b) / 2, l = f(m), r = (f(a) + f(b)) / 2; return `正中间：曲线 ${fmt(l)}，弦 ${fmt(r)}，${l <= r + 1e-9 ? '曲线不超过弦' : '<b class="no">曲线冒到弦上面</b>'}`; }
      },
      {
        sec: 'A 凸', title: '两个变量：碗还是马鞍',
        q: '代价是 \\(x^\\top Hx\\) 时，什么样的矩阵给出碗形？',
        why: ['LQR 和下一章的二次规划，代价都是这种形式。', '矩阵一眼看不出形状，算两个特征值就知道。', '日常：马鞍前后高左右低，坐得住却不是最低点｜工业现场：权重矩阵填错符号，优化器会跑到无穷远'],
        g: { q: '代价 x² − y²（y 前面是负号）。原点是它的什么？', o: ['全局最低点，四周都更高', '鞍点，有的方向高有的低', '最高点，往哪走都下降'], a: 1, why: '沿 x 走代价上升，沿 y 走代价下降，原点两样都不是。' },
        body: R`取 \(f=\tfrac12x^\top Hx\)，\(H\) 是对称矩阵。\(H\) 的<b>特征值</b>是它在两个主方向上的弯曲程度：矩阵沿那个方向只做拉伸。<br>两个特征值都 \(\ge0\)：称 \(H\) <b>半正定</b>，\(f\) 是凸的（碗或槽）。一正一负：马鞍，不凸。全部为正则只有一个最低点。<br>拖动矩阵里的数，看等高线从椭圆变成双曲线。`,
        bodyS: '两个方向都往上翘就是碗，放进去的球滚到底。一个方向上翘、另一个下弯就是马鞍，球会从下弯那边溜走。<br>拖三个数。蓝色是正、红色是负，越亮离零越远。',
        one: '二次函数是否凸，看矩阵的特征值是否都不为负。', next: '形状会判断了。现在加第一种限制：等式。',
        ex: { q: R`\(H=\begin{bmatrix}2&1\\1&2\end{bmatrix}\) 是半正定吗？`, s: [R`特征方程 \((2-\lambda)^2-1=0\)`, R`\(\lambda=1\) 或 \(3\)`], a: R`两个都为正，正定，函数是碗` },
        scene: '2d', view: { x: [-2.4, 2.4], y: [-1.8, 1.8] },
        knobs: [{ k: 'h1', label: '\\(H_{11}\\)', min: -2, max: 2, step: .5, val: 1 }, { k: 'h2', label: '\\(H_{22}\\)', min: -2, max: 2, step: .5, val: 1 }, { k: 'h3', label: '\\(H_{12}\\)', min: -2, max: 2, step: .5, val: 0 }],
        draw(g, s) {
          const a = s.locked ? null : s.h1, d = s.h2, b = s.h3;
          if (s.locked) { g.text(0, 1, 'f = x² − y²  的原点是什么？', { bold: 1, c: 'gold', fs: 17 }); g.line(-2, 0, 2, 0, { c: 'mut' }); g.line(0, -1.5, 0, 1.5, { c: 'mut' }); g.dot(0, 0, { r: 7, c: 'gold' }); return; }
          const nx = 28, ny = 20, w = 4.4 / nx, h = 3.2 / ny;
          range(nx, i => i).forEach(i => range(ny, j => j).forEach(j => {
            const x = -2.2 + (i + .5) * w, y = -1.6 + (j + .5) * h, f = .5 * (a * x * x + 2 * b * x * y + d * y * y);
            g.rect(x - w / 2, y - h / 2, w * .96, h * .96, { fill: f >= 0 ? 'blue' : 'red', fa: clamp(Math.abs(f) / 5 + .03, 0, .75), c: null });
          }));
          /* 等高线：沿每个方向解出值为 ±lv 的半径 */
          [-2, -1, -.25, .25, 1, 2].forEach(lv => {
            let seg = [];
            range(241, i => i / 240 * TAU).forEach(th => {
              const cx = Math.cos(th), cy = Math.sin(th), q = .5 * (a * cx * cx + 2 * b * cx * cy + d * cy * cy);
              const rr = q * lv > 1e-9 ? Math.sqrt(lv / q) : Infinity, pt = [rr * cx, rr * cy];
              if (Math.abs(pt[0]) <= 2.2 && Math.abs(pt[1]) <= 1.6) seg.push(pt);
              else { if (seg.length > 1) g.path(seg, { c: 'ink', w: 1.6, a: .8 }); seg = []; }
            });
            if (seg.length > 1) g.path(seg, { c: 'ink', w: 1.6, a: .8 });
          });
          g.line(-2.2, 0, 2.2, 0, { c: 'mut' }); g.line(0, -1.6, 0, 1.6, { c: 'mut' });
          g.dot(0, 0, { r: 6, c: 'gold' });
        },
        info: s => { const m = (s.h1 + s.h2) / 2, r = Math.hypot((s.h1 - s.h2) / 2, s.h3), e1 = m + r, e2 = m - r; return `特征值 <b>${sign(e1)}</b> 和 <b>${sign(e2)}</b>：${e2 > 1e-9 ? '正定，碗' : e2 > -1e-9 ? '半正定，槽或平面，仍凸' : e1 > 1e-9 ? '一正一负，马鞍，不凸' : '都不为正，倒扣的形状'}`; }
      },
      {
        sec: 'B 等式约束', title: '两个电机分担推力',
        q: '两个电机合起来要出 2 牛。怎么分，发热最少？',
        why: ['机器人常有多个执行器合出一个力，分法有无穷多种。', '最优分法处有个几何特征，一眼能看出来，也能写成方程。', '日常：两个人抬东西，平摊最省总力气｜工业现场：多推进器、多关节的力分配'],
        body: R`发热按 \(f=u_1^2+u_2^2\) 算，限制 \(h=u_1+u_2-2=0\)。图上：\(f\) 的<b>等高线</b>是一圈圈圆（同一圈代价相同），限制是一条直线，只能在直线上选。<br><b>梯度</b> \(\nabla f\)：指向上升最快方向的箭头，长度是上升快慢，这里是 \((2u_1,2u_2)\)。它总和等高线垂直。沿直线滑动分法，看两支箭头什么时候<b>共线</b>。`,
        bodyS: '只能沿着一条路走，找离原点最近的地方。走到最近处时，脚下的路刚好和那一圈圆相切。<br>拖动分法，红箭头（代价上坡方向）和绿箭头（离开道路方向）对齐时停下。',
        one: '最优处，代价的梯度和约束的梯度共线。', next: '怎样把"共线"写成能直接解的方程？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'u', label: '电机 1 出力 \\(u_1\\)', min: -.4, max: 2.4, step: .1, val: .2 }],
        draw(g, s) {
          const u1 = s.u, u2 = 2 - u1, p = plane(g, { title: '圆：发热相同；直线：合力 2 牛' });
          p.clip(() => { circles(p, 0, 0, [.5, 1, Math.SQRT2, 2, 2.6]); p.line(-.8, 2.8, 2.8, -.8, { c: 'green', w: 3 }); });
          p.arrow(u1, u2, u1 + .25 * u1, u2 + .25 * u2, { c: 'red', w: 4 });
          p.arrow(u1, u2, u1 + .45, u2 + .45, { c: 'green', w: 3 });
          p.dot(u1, u2, { r: 9, c: 'gold' });
          if (Math.abs(u1 - 1) < .05) p.text(1, 1, '对齐了', { c: 'gold', bold: 1, dx: -40, dy: 14 });
        },
        info: s => { const u1 = s.u, u2 = 2 - u1; return `u₂ = ${sign(u2)}，发热 <b>${fmt(u1 * u1 + u2 * u2)}</b>；∇f = (${sign(2 * u1)}, ${sign(2 * u2)})，∇h = (1, 1)`; }
      },
      {
        sec: 'B 等式约束', title: '乘子：约束值多少钱',
        q: '"两支箭头共线"怎样变成方程组？乘子这个数又有什么意思？',
        why: ['有了方程组，不用画图也能解，维数再高也一样。', '乘子告诉你：要求再提高一点，代价多付多少。', '日常：房租涨一百，可支配的钱少多少｜工业现场：调度里叫"影子价格"'],
        body: R`共线就是 \(\nabla f+\nu\nabla h=0\)，\(\nu\) 叫<b>拉格朗日乘子</b>（Lagrange multiplier）。把它们打包成\[\mathcal L(u,\nu)=f(u)+\nu\,h(u)\]对 \(u\) 求导为零，再加 \(h=0\)。这里：\(2u_1+\nu=0,\ 2u_2+\nu=0,\ u_1+u_2=2\)，解得 \(u_1=u_2=1,\ \nu=-2\)。<br>把要求的合力换成 \(b\)，最小发热 \(f^\ast=b^2/2\)，它对 \(b\) 的导数是 \(b=-\nu\)。`,
        bodyS: '乘子像一个价格：合力要求每多 1 牛，大约要多付这么多发热。要求越高，价格越贵。<br>拖动合力，看最低发热曲线的陡度正好等于价格。',
        one: '乘子是最优代价对约束右端的变化率（带符号）。', next: '电机有上限时，限制变成"不超过"，方程怎么改？',
        ex: { q: R`最小化 \(u_1^2+u_2^2\)，满足 \(u_1+u_2=4\)。`, s: [R`\(2u_1+\nu=0,\ 2u_2+\nu=0\)`, R`\(u_1=u_2\)，代入得 2`], a: R`\((2,2)\)，\(f=8\)，\(\nu=-4\)` },
        hard: R`一般结论：在约束梯度线性无关等条件下，\(\dfrac{\partial f^\ast}{\partial b}=-\nu^\ast\)（约束写成 \(h(u)-b=0\)，\(\mathcal L=f+\nu(h-b)\)）。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'b', label: '要求的合力 \\(b\\)', min: 0, max: 3, step: .25, val: 2, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const b = s.b, p = g.panel(.02, .03, .98, .97, { title: '最小发热 f* 随合力 b 变化', x: [0, 3.2], y: [-.4, 5], pad: { l: 30, r: 10, t: 28, b: 16 } });
          p.axes({ at: [0, 0], xt: [1, 2, 3], yt: [1, 2, 3, 4], xl: 'b' });
          p.plot(x => x * x / 2, 0, 3.1, { c: 'blue', w: 3 });
          p.clip(() => p.line(b - .7, b * b / 2 - .7 * b, b + .7, b * b / 2 + .7 * b, { c: 'gold', w: 3 }));
          p.dot(b, b * b / 2, { r: 8, c: 'gold' });
          p.text(.3, 4.5, '切线斜率 = ' + fmt(b), { c: 'gold', bold: 1, align: 'left' });
        },
        info: s => `每个电机 ${fmt(s.b / 2)} 牛，发热 <b>${fmt(s.b * s.b / 2)}</b>，ν = ${sign(-s.b)}`
      },
      {
        sec: 'C 不等式', title: '电机有上限：碰到还是没碰到',
        q: '电机 1 最多出 c 牛。最优分法什么时候会变？',
        why: ['真机上每个执行器都有上限。', '上限只有两种情况：根本没顶到，或正好顶住。', '日常：限速 120 而你开 80，这条限制等于不存在｜工业现场：力矩饱和'],
        g: { q: '上限设为 c = 1.5 牛（平摊时每个电机只要 1 牛）。这条上限的乘子是多少？', o: ['1.5，和上限的数值相同', '2，和另一个乘子一样大', '0，因为它根本没起作用'], a: 2, why: '最优点在允许范围内部，拿掉这条限制答案不变，它没有"价格"。' },
        body: R`加一条 \(g=u_1-c\le0\)。图上灰色是不允许的区域。拉格朗日函数多一项 \(\mu g\)：\[\mathcal L=f+\nu h+\mu g,\qquad\mu\ge0\]两种情形：<br>① 上限宽松（\(c>1\)）：解仍是 \((1,1)\)，\(\mu=0\)。<br>② 上限收紧（\(c<1\)）：解贴在边界上 \(u_1=c\)，\(\mu>0\)。\(\mu\) 不能为负：上限只能把点往允许的一侧<b>推</b>，不能往外拉。`,
        bodyS: '墙离得远，它对你没有任何作用；顶到墙了，墙在推你，推力只朝外面不可能吸住你。推力大小就是 μ。<br>拖上限，看点什么时候被墙带着走。',
        one: '不等式约束要么不起作用（μ=0），要么顶住（μ≥0）。', next: '这几条要求能列成一张清单吗？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'c', label: '上限 \\(c\\)', min: .2, max: 1.8, step: .1, val: 1.5 }],
        draw(g, s) {
          const c = s.locked ? 1.5 : s.c, o = split(c), p = plane(g, { title: '灰色：超过上限，不允许' });
          p.clip(() => { p.rect(c, -.5, 3 - c, 3.3, { fill: 'gray', fa: .25, c: null }); circles(p, 0, 0, [.5, 1, Math.SQRT2, 2, 2.6]); p.line(-.8, 2.8, 2.8, -.8, { c: 'green', w: 3 }); p.line(c, -.5, c, 2.8, { c: 'orange', w: 4 }); });
          p.text(c, 2.6, 'u₁ ≤ ' + fmt(c), { c: 'orange', bold: 1, dx: 38 });
          if (s.locked) { p.text(1.9, 1.9, '乘子 μ = ？', { bold: 1, c: 'gold' }); return; }
          if (o.active) p.arrow(o.u1, o.u2, o.u1 - o.mu * .22, o.u2, { c: 'orange', w: 4 });
          p.dot(o.u1, o.u2, { r: 9, c: 'gold' });
        },
        info: s => { const o = split(s.c); return `u = (${fmt(o.u1)}, ${fmt(o.u2)})，发热 <b>${fmt(o.u1 ** 2 + o.u2 ** 2)}</b>，μ = <b>${fmt(o.mu)}</b>（${o.active ? '顶住了' : '没碰到'}）`; }
      },
      {
        sec: 'C 不等式', title: 'KKT：四组条件',
        q: '一个候选解要通过哪几项检查？',
        why: ['这是考试常考的写法，也是优化器判断"算完了没有"的依据。', '四组条件分别对应：往哪都降不了、没违规、价格不为负、没碰到就不收钱。', '日常：验收清单，逐项打勾｜工业现场：求解器输出的"KKT 残差"'],
        body: R`对 \(\min f\)，\(h(u)=0\)，\(g(u)\le0\)，<b>KKT 条件</b>（Karush-Kuhn-Tucker）是<br>① 平稳性 \(\nabla f+\nu\nabla h+\mu\nabla g=0\)<br>② 原始可行 \(h=0,\ g\le0\)<br>③ 对偶可行 \(\mu\ge0\)<br>④ <b>互补松弛</b> \(\mu\,g=0\)：乘子和"离边界的余量"至少一个是零。<br>画面对两个电机的问题逐项代数检查。`,
        bodyS: '四个勾：停得稳（合力互相抵消）、没出界、墙只会推、离墙远就没有推力。四个都打上才过关。<br>改上限，看每一项的数。',
        one: 'KKT = 平稳、可行、乘子非负、互补松弛。', next: '有两条限制同时顶住时，画面是什么样？',
        ex: { q: R`上限 \(c=0.5\)：求解并给出两个乘子。`, s: [R`顶住：\(u=(0.5,\ 1.5)\)`, R`\(2u_2+\nu=0\Rightarrow\nu=-3\)`, R`\(2u_1+\nu+\mu=0\Rightarrow\mu=2\)`], a: R`\(\mu=2\ge0\)，\(\mu g=2\times0=0\)，通过` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'c', label: '上限 \\(c\\)', opts: [['0.4', '0.4'], ['0.8', '0.8'], ['1.5', '1.5']], val: '0.8' }],
        draw(g, s) {
          const c = +s.c, o = split(c), p = g.panel(.02, .03, .98, .97, { x: [0, 10], y: [0, 10], free: true, pad: { l: 4, r: 4, t: 4, b: 4 } });
          const gv = o.u1 - c, rows = [
            ['① 平稳性', `${sign(2 * o.u1)} ${o.nu < 0 ? '−' : '+'} ${fmt(Math.abs(o.nu))} + ${fmt(o.mu)} = 0`],
            ['② 原始可行', `u₁+u₂ = 2，u₁−c = ${sign(Math.abs(gv) < 1e-9 ? 0 : gv)} ≤ 0`],
            ['③ 对偶可行', `μ = ${fmt(o.mu)} ≥ 0`],
            ['④ 互补松弛', `μ·g = ${fmt(o.mu)} × ${sign(Math.abs(gv) < 1e-9 ? 0 : gv)} = 0`]];
          rows.forEach(([n, v], i) => {
            const y = 8.6 - i * 2.4;
            p.rect(.15, y - .95, 9.7, 1.9, { fill: 'blue', fa: .1, c: 'line', r: 8 });
            p.text(.4, y + .4, n, { align: 'left', bold: 1, fs: 15, bg: false });
            p.text(.4, y - .45, v, { align: 'left', fs: p.narrow ? 13 : 15, bg: false });
            p.text(9.6, y, '✓', { align: 'right', bold: 1, c: 'green', fs: 22, bg: false });
          });
        },
        info: s => { const o = split(+s.c); return `解 u = (${fmt(o.u1)}, ${fmt(o.u2)})，ν = ${sign(o.nu)}，μ = ${fmt(o.mu)}`; }
      },
      {
        sec: 'C 不等式', title: '顶在墙角上',
        q: '两条限制同时起作用时，怎样看出这个角就是最优？',
        why: ['机器人常常同时顶住好几个上限。', '代价的下坡方向必须被顶住的几面墙完全挡住。', '日常：球被推进屋角，两面墙一起撑住｜工业现场：多个关节同时到限位'],
        body: R`新问题：\(\min(x-2)^2+(y-1.5)^2\)，限制 \(x+y\le2\)、\(x\le1\)。每条边界有个朝外的梯度：\((1,1)\) 和 \((1,0)\)。<br>平稳性改写成 \(-\nabla f=\mu_1(1,1)+\mu_2(1,0)\)，\(\mu\ge0\)：<b>下坡方向落在顶住的墙的法线张成的扇形里</b>，就动不了。选四个候选点逐个检查。`,
        bodyS: '红箭头是"想往哪走"，橙箭头是墙朝外的方向。想走的方向被两支橙箭头夹在中间，就怎么也走不动。<br>换候选点，看哪一个卡得住。',
        one: '最优角点处，−∇f 是顶住约束梯度的非负组合。', next: '通过 KKT 的点，一定就是最低点吗？',
        ex: { q: R`在点 \((1,1)\) 求 \(\mu_1,\mu_2\)。`, s: [R`\(-\nabla f=(2,1)\)`, R`\(\mu_1(1,1)+\mu_2(1,0)=(2,1)\Rightarrow\mu_1=1,\ \mu_2=1\)`], a: R`都非负，KKT 通过，\((1,1)\) 最优` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'p', label: '候选点', opts: [['b', '(1.25, 0.75)'], ['c', '(1, 0.5)'], ['d', '(0.5, 1.5)'], ['a', '(1, 1)']], val: 'c' }],
        draw(g, s) {
          const q = CAND[s.p], k = kktAt(q), p = plane(g, { title: '阴影：两条限制都满足', x: [-.6, 3], y: [-.3, 2.7], xl: 'x', yl: 'y' });
          p.clip(() => {
            p.poly([[-.6, -.3], [1, -.3], [1, 1], [-.6, 2.6]], { fill: 'green', fa: .15, c: null });
            circles(p, 2, 1.5, [.5, 1, Math.sqrt(1.25), 1.7, 2.3]);
            p.line(-.7, 2.7, 2.3, -.3, { c: 'orange', w: 2.5 }); p.line(1, -.3, 1, 2.7, { c: 'orange', w: 2.5 });
          });
          p.dot(2, 1.5, { r: 5, c: 'purple' }); p.text(2, 1.5, '不受限的最低点', { c: 'purple', dy: -14, fs: 12 });
          if (k.a1) p.arrow(q[0], q[1], q[0] + .4, q[1] + .4, { c: 'orange', w: 3.5 });
          if (k.a2) p.arrow(q[0], q[1], q[0] + .55, q[1], { c: 'orange', w: 3.5 });
          p.arrow(q[0], q[1], q[0] + k.d[0] * .35, q[1] + k.d[1] * .35, { c: 'red', w: 4 });
          p.dot(q[0], q[1], { r: 9, c: !k.feas ? 'red' : k.ok ? 'green' : 'gold' });
        },
        info: s => { const k = kktAt(CAND[s.p]), head = `−∇f = (${sign(k.d[0])}, ${sign(k.d[1])})。`; return head + (!k.feas ? '<b class="no">违反限制</b>' : k.ok ? `μ₁ = ${fmt(k.m1)}，μ₂ = ${fmt(k.m2)}，<b>通过</b>` : '<b class="no">平稳性不成立</b>：还能往更低处挪'); }
      },
      {
        sec: 'D 何时充分', title: '过了 KKT 就一定最优吗',
        q: '四个勾全打上，能放心吗？',
        why: ['优化器只会检查 KKT，它说"收敛了"时你要知道这话值多少。', '凸问题放心，非凸问题要多留个心眼。', '日常：体检指标都合格不等于没病｜工业现场：非线性 MPC 常换几个初值再解'],
        g: { q: '最小化 −x²，限制 −1 ≤ x ≤ 2。x = 0 处斜率为零、没碰边界。它是最小值点吗？', o: ['是，KKT 条件全部满足', '不是，它反而是最高点', '是局部最小但不是全局'], a: 1, why: 'KKT 在 x = 0 成立（μ 都取 0），可 −x² 在这里最大。非凸问题里 KKT 只是必要条件。' },
        body: R`结论分两半。<br><b>充分</b>：\(f\) 和每个 \(g\) 是凸的、\(h\) 是线性（仿射）的，则满足 KKT 的点就是全局最优。<br><b>必要</b>：要保证最优点一定满足 KKT，还需约束不退化，凸问题常用 <b>Slater 条件</b>：存在一个点，满足全部等式约束，并让所有不等式严格成立。<br>画面是非凸反例：三个点都通过 KKT。`,
        bodyS: '碗形问题里，打满四个勾就可以收工。地形有山有坑时，山顶也能让你"站得稳"，四个勾照样打上。<br>点三个候选位置，比一比高度。',
        one: '凸问题里 KKT 充分；非凸问题里只是必要。', next: '下一章：把控制问题写成二次规划，让机器去解。',
        hard: R`Slater 条件成立且问题凸时，KKT 既必要又充分。非凸情形需二阶条件区分极大、极小与鞍点。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ type: 'chips', k: 'x', label: '候选点', opts: [['-1', 'x = −1'], ['0', 'x = 0'], ['2', 'x = 2']], val: '0' }],
        draw(g, s) {
          const x = s.locked ? 0 : +s.x, p = g.panel(.02, .03, .98, .97, { title: 'f(x) = −x²，灰色不允许', x: [-2, 3], y: [-5, 1.6], pad: { l: 30, r: 10, t: 28, b: 14 } });
          p.clip(() => { p.rect(-2, -5, 1, 6.6, { fill: 'gray', fa: .22, c: null }); p.rect(2, -5, 1, 6.6, { fill: 'gray', fa: .22, c: null }); });
          p.axes({ at: [-2, 0], xt: [-1, 1, 2], yt: [-4, -2] });
          p.plot(v => -v * v, -2, 2.3, { c: 'blue', w: 3 });
          p.dot(x, -x * x, { r: 10, c: 'gold' });
          p.text(x, -x * x, s.locked ? '斜率为 0' : `f = ${sign(x ? -x * x : 0)}`, { bold: 1, dy: -20, c: 'gold' });
        },
        info: s => ({ '-1': '左边界：μ = 2 ≥ 0，KKT 通过；f = −1，只是局部最小', '0': '内部：斜率 0，μ = 0，KKT 通过；f = 0，其实是最大值', '2': '右边界：μ = 4 ≥ 0，KKT 通过；f = −4，全局最小' })[s.x]
      }
    ],
    quiz: [
      { q: '下面哪个集合一定是凸集？', o: ['平面挖掉一个小正方形', '圆环：两个同心圆之间', '两个不相交圆盘的合并', '多个半平面的公共部分'], a: 3, e: '半平面是凸的，凸集的交仍是凸集。其余都能找到越界的连线。' },
      { q: '对称矩阵 H 的特征值是 3 和 −1，函数 ½xᵀHx 的形状是？', o: ['一条平底的槽，是凸函数', '马鞍形，既不凸也不凹', '开口向上的碗，是凸函数', '开口向下的碗，是凹函数'], a: 1, e: '一正一负表示两个主方向弯曲相反。' },
      { q: '某条不等式约束在最优点处还有余量（g < 0），它的乘子 μ 应该是？', o: ['等于零', '一个大于零的数', '等于余量 −g 的大小', '一个小于零的数'], a: 0, e: '互补松弛 μg = 0，g 不为零，μ 只能为零。' },
      { q: '最小化 f，等式约束的最优点处，哪句话成立？', o: ['∇f 一定等于零向量', '∇f 与约束直线的方向平行', '∇f 与约束梯度相互共线', '∇f 与约束梯度相互垂直'], a: 2, e: '∇f = −ν∇h：沿约束方向没有下降分量。' },
      { q: '对一个非凸问题，求解器返回一个满足 KKT 的点，可以断定什么？', o: ['它一定是局部最小点', '它一定是全局最小点', '问题一定没有别的解', '它是候选点，未必是最优'], a: 3, e: '非凸时 KKT 只是必要条件，甚至可能是极大点或鞍点。' },
      { q: '为什么 KKT 要求不等式乘子 μ 非负？', o: ['约束函数 g 本身总非负', '边界只能把解往可行域内推', '这样方程的个数才够解', '代价函数的值总是非负'], a: 1, e: '若 μ 为负，离开边界进入可行域还能让代价下降，说明这个点不是最优。' }
    ],
    drills: [
      { en: R`Minimise \(x^2+y^2\) subject to \(x+y\ge4\) and \(x\le1\). Find the optimum and both multipliers.`, q: R`最小化 \(x^2+y^2\)，满足 \(x+y\ge4\)、\(x\le1\)。求最优点和两个乘子。`, s: [R`写成 \(g_1=4-x-y\le0\)，\(g_2=x-1\le0\)`, R`不管 \(g_2\) 时解为 \((2,2)\)，违反，故两条都顶住：\((1,3)\)`, R`\(2x-\mu_1+\mu_2=0,\ 2y-\mu_1=0\)`], a: R`\((1,3)\)，\(\mu_1=6,\ \mu_2=4\)，都非负；问题凸，故全局最优` },
      { en: R`Minimise \(x^2+4y^2\) subject to \(x+y=5\). Give the multiplier and estimate the optimal value if the right-hand side becomes 5.1.`, q: R`最小化 \(x^2+4y^2\)，满足 \(x+y=5\)。求乘子；右端改成 5.1 时最优值约为多少？`, s: [R`\(2x+\nu=0,\ 8y+\nu=0\Rightarrow x=4y\)`, R`\(y=1,\ x=4,\ f=20,\ \nu=-8\)`, R`\(df^\ast/db=-\nu=8\)`], a: R`\(\nu=-8\)；\(f^\ast(5.1)\approx20+8\times0.1=20.8\)` },
      { en: R`Are \(f_1=x^2+xy+y^2\) and \(f_2=x^2+4xy+y^2\) convex? Justify with eigenvalues.`, q: R`\(f_1=x^2+xy+y^2\) 和 \(f_2=x^2+4xy+y^2\) 凸吗？用特征值说明。`, s: [R`\(H_1=\begin{bmatrix}2&1\\1&2\end{bmatrix}\)，特征值 1、3`, R`\(H_2=\begin{bmatrix}2&4\\4&2\end{bmatrix}\)，特征值 −2、6`], a: R`\(f_1\) 凸；\(f_2\) 不凸（马鞍）` },
      { en: R`Minimise \(-x^2\) subject to \(-1\le x\le2\). List all KKT points with multipliers and identify the global minimum.`, q: R`最小化 \(-x^2\)，满足 \(-1\le x\le2\)。列出所有 KKT 点及乘子，指出全局最小。`, s: [R`平稳性 \(-2x+\mu_2-\mu_1=0\)`, R`内部：\(x=0,\ \mu=0\)`, R`\(x=-1\)：\(\mu_1=2\)；\(x=2\)：\(\mu_2=4\)`], a: R`三个 KKT 点；全局最小在 \(x=2\)，\(f=-4\)` }
    ],
    summary: [
      { t: '凸集', d: '两点连线不出界', f: R`\theta a+(1-\theta)b\in C` },
      { t: '凸函数', d: '弦在曲线上方', f: R`H\succeq0` },
      { t: '等式约束', d: '两个梯度共线', f: R`\nabla f+\nu\nabla h=0` },
      { t: '互补松弛', d: '没碰到就不收钱', f: R`\mu_ig_i=0,\ \mu_i\ge0` },
      { t: 'KKT 充分性', d: '凸问题里过关即全局最优', f: R`f,g\ \text{凸},\ h\ \text{仿射}` },
      { t: '乘子含义', d: '约束放宽一点能省多少', f: R`\partial f^*/\partial b=-\nu` }
    ],
    read: [
      { b: 'rmd', s: '附录中关于优化的部分', t: '看凸集、凸函数和 KKT 的简明整理' },
      { b: 'bbm', s: '讲优化基础的开头几章', t: '看凸优化与 KKT 条件在预测控制里的用法' }
    ]
  });
})();
