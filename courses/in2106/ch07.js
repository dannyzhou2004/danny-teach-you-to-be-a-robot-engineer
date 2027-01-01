/* IN2106 第 7 章：仿真与传感器——步长、稳定性、仿真与现实的差距、URDF、相机/激光/IMU 噪声、标定、互补滤波、一维卡尔曼 */
(function () {
  const { seg, clamp, fmt, range, rng, mul, rt, rotz } = LA, PI = Math.PI, L = window.LIB_in2106, G0 = 9.81;
  const rotY = a => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
  /* 落球：半隐式欧拉，穿地后才发现 */
  const fall = (h, T, e = .7) => { let y = 2, v = 0, t = 0; const P = [[0, 2]]; while (t < T - 1e-9) { v -= G0 * h; y += v * h; t += h; if (y < 0 && v < 0) { P.push([t, y]); v = -e * v; y = Math.max(y, y); continue; } P.push([t, y]); } return P; };
  const exact = (T, e = .7) => { const P = []; let t0 = 0, v0 = 0, y0 = 2; const f = u => y0 + v0 * u - .5 * G0 * u * u; for (let t = 0; t <= T; t += .005) { let u = t - t0, y = f(u); if (y < 0) { const ti = (v0 + Math.sqrt(v0 * v0 + 2 * G0 * y0)) / G0; v0 = e * (G0 * ti - v0); t0 += ti; y0 = 0; y = f(t - t0); } P.push([t, Math.max(0, y)]); } return P; };
  /* 弹簧：ω = 10 rad/s */
  const spring = (m, h, w = 10, T = 2) => { let x = 1, v = 0; const P = [[0, 1]]; for (let k = 1; k * h <= T + 1e-9; k++) { if (m === 'ex') { const a = -w * w * x; x += v * h; v += a * h; } else { v -= w * w * x * h; x += v * h; } P.push([k * h, clamp(x, -40, 40)]); } return P; };
  const nd = (x, m, v) => Math.exp(-((x - m) ** 2) / (2 * v)) / Math.sqrt(2 * PI * v);
  const CAL = [[.5, .67], [1, 1.12], [1.5, 1.72], [2, 2.17], [2.5, 2.76], [3, 3.22]];
  const LS = D => { const n = D.length, mx = LA.mean(D.map(d => d[0])), my = LA.mean(D.map(d => d[1])), a = LA.sum(D.map(d => (d[0] - mx) * (d[1] - my))) / LA.sum(D.map(d => (d[0] - mx) ** 2)); return [a, my - a * mx]; };

  RCI.chapter(7, {
    title: '仿真与传感器', en: 'Simulation and Sensors',
    intro: { need: '匀加速运动 \\(v=v_0+at\\)；平均值和标准差；第 6 章的坐标系。', goals: ['手算两步物理仿真，说明步长怎样影响误差', '判断一个步长会不会让仿真爆炸', '说清仿真和真车为什么会不一样，会用随机化应对', '算出相机、激光、陀螺仪误差随距离或时间的变化', '用两组数据标定一个传感器', '手算一次一维卡尔曼的预测和更新'] },
    steps: [
      {
        sec: 'A 仿真', title: '仿真：把时间切成小片，一片一片算',
        why: ['第 6 章的工具都齐了，可真车只有一台，还得排队。', '仿真让每个人随时能试，摔坏了也不花钱。', '日常：飞行员先在模拟舱练紧急迫降｜工业现场：自动驾驶每天在仿真里跑的里程远多于路上'],
        q: '电脑里没有真的重力，球是怎么掉下来的？',
        body: '仿真器反复做同一件事，每次前进一个<b>步长</b> \\(h\\)：<ol><li>算力，得到加速度 \\(a\\)</li><li>更新速度：\\(v\\leftarrow v+a\\,h\\)</li><li>更新位置：\\(y\\leftarrow y+v\\,h\\)</li><li>检查有没有碰撞</li></ol>仿真时间 ÷ 真实时间叫<b>实时因子</b>，大于 1 才比现实快。灰线是真实的落球，橙点是仿真。步长越大，点越稀，还会出现<b>穿地</b>：上一步还在地面以上，下一步已经到了地下。拖动步长看看。',
        bodyS: '翻页动画：每页画一点变化，快速翻就像真的在动。<b>页数太少</b>，动作就一跳一跳，球上一页还在空中，下一页已经陷进地板。<br>画面右边灰线是真实的球，橙点就是一页一页画出来的。把步长拖大，看点变稀、球穿地。',
        one: '仿真 = 算力 → 改速度 → 改位置，一小步一小步推。', next: '步长大一点，会怎样？',
        ex: { q: '球从静止下落，\\(h=0.1\\) s，\\(g=9.81\\)。按上面的顺序算两步，下降多少？真实值是多少？', s: ['第 1 步：\\(v=-0.981\\)，下降 \\(0.0981\\) m', '第 2 步：\\(v=-1.962\\)，再降 \\(0.1962\\)，共 \\(0.2943\\) m', '真实：\\(\\frac12\\times9.81\\times0.2^2=0.1962\\) m'], a: '仿真 0.294 m，真实 0.196 m；步长减半，误差大约也减半' },
        note: '这里用最朴素的碰撞处理：发现穿地后才把速度反向。真实的物理引擎会做更精细的接触计算。',
        scene: '2d', view: { x: [-1.1, 2.15], y: [-.62, 2.35], free: true },
        knobs: [{ k: 'h', label: '步长 h', min: 5, max: 150, step: 5, val: 60, unit: ' ms' }],
        init(s) { s.E = exact(2); },
        draw(g, s, t) {
          const P = fall(s.h / 1000, 2), T = s.locked ? 0 : Math.max(0, (t * .45) % 2.3), Q = P.filter(p => p[0] <= T + 1e-9), c = Q[Q.length - 1], e = s.E[Math.min(s.E.length - 1, Math.floor(T / .005))], mn = Math.min(...P.map(p => p[1]));
          g.rect(-1.05, -.35, .8, .35, { fill: 'mut', fa: .25, c: null }); g.line(-1.05, 0, 2.1, 0, { c: 'mut', w: 2.5 }); g.circle(-.82, e[1] + .06, 0.055, { c: 'gray', fill: 'gray', fa: .5 }); g.dot(-.5, c[1], { r: 12, c: c[1] < 0 ? 'red' : 'orange' }); g.text(-.82, 2.27, '真实', { bold: 1, c: 'mut', fs: 14 }); g.text(-.5, 2.27, '仿真', { bold: 1, c: 'orange', fs: 14 });
          g.axes({ at: [0, 0], xt: [.5, 1, 1.5, 2], yt: [.5, 1, 1.5, 2], yl: '高度 m' }); g.text(1.05, -.55, '时间（s），慢放', { fs: 13, c: 'mut' }); g.path(s.E, { c: 'gray', w: 3 }); g.path(Q, { c: 'orange', w: 1.5, a: .6 }); Q.forEach(p => g.dot(p[0], p[1], { r: 4.5, c: p[1] < 0 ? 'red' : 'orange' })); g.text(1.3, 2.2, mn < -.01 ? `最深穿地 ${fmt(-mn * 100, 0)} cm` : '几乎不穿地', { bold: 1, fs: 17, c: mn < -.05 ? 'red' : 'green' }); g.text(1.3, 1.98, `每秒要算 ${fmt(1000 / s.h, 0)} 步`, { fs: 14, c: 'mut' });
        }
      },
      {
        sec: 'A 仿真', title: '步长一大，仿真会怎样',
        g: { q: '一根硬弹簧来回振动，没有摩擦。用较大的步长仿真它，会怎样？', o: ['振幅略有偏差，但一直稳定地振', '越振越小，最后慢慢停下来', '可能越振越大，直到飞出屏幕'], a: 2, why: '步长超过某个界限，每一步都会"冲过头"，下一步的修正更大，再冲得更远。你在仿真里见过机器人突然弹飞，多半就是这个原因。' },
        q: '步长大一点，会怎样？',
        body: '弹簧、关节限位、轮胎和地面的接触都很"硬"，振动频率 \\(\\omega=\\sqrt{k/m}\\) 很高。算法和步长决定稳不稳：<ul><li><b>显式欧拉</b>（先动位置，再改速度）：无阻尼时，步长再小也会慢慢发散</li><li><b>半隐式欧拉</b>（先改速度，再用<b>新</b>速度动位置）：\\(h\\,\\omega < 2\\) 时稳定</li></ul>画面里 \\(\\omega=10\\) rad/s，界限是 \\(h=0.2\\) s。拖到 0.2 以上看它飞走。代价是时间：每步要算 2 ms 时，\\(h\\) 小于 2 ms 就跟不上实时。',
        bodyS: '开车修正方向，<b>每隔一会儿才看一眼路</b>。看得勤，修得小，走得直；隔太久才看，偏得多就猛打方向，结果冲到另一边，下次打得更猛，最后开进沟里。<br>步长就是"隔多久看一眼"。把它拖大，看线从贴着灰线的橙色，变成越甩越高、颜色变红。',
        one: '半隐式欧拉要求 h·ω < 2；越硬的接触，步长越小。', next: '仿真稳定了，搬到真车上会怎样？',
        ex: { q: '仿真里轮子和地面的接触刚度 \\(k=10000\\) N/m，等效质量 1 kg。半隐式欧拉的步长上限是多少？', s: ['\\(\\omega=\\sqrt{10000/1}=100\\) rad/s', '\\(h < 2/100=0.02\\) s'], a: '必须小于 20 ms；为了准确，一般再小 10 倍，取 1–2 ms' },
        mis: '机器人在仿真里弹飞了，就把质量改大试试——先减小步长，再查接触刚度和惯量有没有填错。',
        scene: '2d', view: { x: [-.12, 2.08], y: [-3.4, 3.4], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '算法', opts: [['ex', '显式欧拉'], ['se', '半隐式欧拉']], val: 'se' }, { k: 'h', label: '步长 h', min: 5, max: 230, step: 5, val: 60, unit: ' ms' }],
        draw(g, s, t) {
          const h = s.h / 1000, P = spring(s.m, h), T = s.locked ? 0 : (t * .5) % 2.6, Q = P.filter(p => p[0] <= T + 1e-9), mx = Math.max(...P.map(p => Math.abs(p[1]))), ok = s.m === 'se' && h * 10 < 1.999; g.axes({ at: [0, 0], xt: [.5, 1, 1.5, 2], yt: [-3, -2, -1, 1, 2, 3], yl: '位置' }); g.text(1.05, -3.25, '时间（s）', { fs: 13, c: 'mut' }); g.plot(x => Math.cos(10 * x), 0, 2, { c: 'gray', w: 3 });
          g.clip(() => { g.path(Q, { c: ok ? 'orange' : 'red', w: 2.5 }); Q.forEach(p => { if (Math.abs(p[1]) < 3.3) g.dot(p[0], p[1], { r: 5, c: ok ? 'orange' : 'red' }); }); }); if (!s.locked) { g.text(1.05, 3.1, s.m === 'ex' ? `显式欧拉：2 秒内振幅涨到 ${mx >= 40 ? '40 以上' : fmt(mx, 1) + ' 倍'}` : ok ? `h·ω = ${fmt(h * 10, 2)} < 2：稳定` : `h·ω = ${fmt(h * 10, 2)}，不小于 2：发散`, { bold: 1, fs: 18, c: ok ? 'green' : 'red' }); g.text(1.05, 2.72, '灰线：真实的振动', { c: 'mut', fs: 13 }); }
        },
        info: s => `若每步要算 2 ms：<b>实时因子</b> = ${fmt(s.h / 2, 1)}（仿真时间 ÷ 真实时间，大于 1 才跟得上）`
      },
      {
        sec: 'A 仿真', title: '仿真里调好的刹车，搬到真车上',
        g: { q: '仿真里地面摩擦系数设为 0.8，刹车点调得刚刚好。真地面只有 0.5，会怎样？', o: ['照样停在墙前', '多滑几毫米就停', '刹不住，撞上去'], a: 2, why: '刹车距离和摩擦系数成反比。3 m/s 时，0.8 对应 0.57 m，0.5 对应 0.92 m，多滑 35 厘米。' },
        q: '仿真稳定了，搬到真车上会怎样？',
        body: '仿真里的摩擦、质量、延迟、光照都是<b>你填的数</b>，和真实总有出入，这叫<b>仿真与现实的差距</b>（sim-to-real gap）。刹车距离 \\[d=\\frac{v^2}{2\\mu g}\\]按单一参数调到"刚刚好"，真实稍差就失败。对策是<b>域随机化</b>：在仿真里让 \\(\\mu\\) 在合理范围内随机取，要求每种情况都成功，于是得到更保守的刹车点。拖动真实摩擦比较两种调法。',
        bodyS: '在家里地毯上练溜冰刹停，练得分毫不差，<b>到了真冰面直接撞墙</b>。聪明的练法是：地毯、瓷砖、湿地板都练一遍，留出余量。<br>画面里上面那台车只在一种地面练过，下面那台在各种地面都练过。把真实地面调滑一点，看谁还停得住。两台车都比各自算出的刹车距离提前 5 厘米开刹，当作余量。',
        one: '仿真参数总有误差；随机化让方案留出余量。', next: '仿真器怎么知道我的车长什么样？',
        ex: { q: '\\(v=2\\) m/s，\\(\\mu=0.8\\) 和 \\(0.4\\) 时，刹车距离各多少？', s: ['\\(4/(2\\times0.8\\times9.81)=0.255\\) m', '\\(4/(2\\times0.4\\times9.81)=0.510\\) m'], a: '0.25 m 和 0.51 m：摩擦减半，距离加倍' },
        mis: '随机化范围越大越好——范围过大，方案会保守到没法用（离墙三米就停）。范围应来自测量。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'mu', label: '真实摩擦系数 μ', min: .3, max: 1, step: .05, val: .5 }],
        draw(g, s, t) {
          const v = 3, D = m => v * v / (2 * m * G0), W = 9.1, sc = 2.6, x0 = .8, run = (D0, y, n, c, sub) => { const xb = W - (D0 + .05) * sc, d = D(s.locked ? .8 : s.mu) * sc, T = (t % 5.5) * 3.2, x1 = x0 + T; let x, st = '行驶'; if (x1 < xb) x = x1; else { const vv = v * sc, tt = (x1 - xb) / 3.2 * 1.2, ac = s.locked ? .8 * G0 * sc : s.mu * G0 * sc, ts = vv / ac, u = Math.min(tt * .4, ts); x = xb + vv * u - .5 * ac * u * u; st = u >= ts ? '停住' : '刹车'; } const hit = x > W - .001; x = Math.min(x, W); g.line(.3, y, 9.6, y, { c: 'mut', w: 2.5 }); g.rect(W + .42, y, .22, 1.35, { fill: 'red', fa: .7, c: 'red' }); g.line(xb, y, xb, y + 1.3, { c, dash: true, w: 2 }); g.text(xb, y + 1.52, `离墙 ${fmt(D0 + .05, 2)} m 开始刹`, { c, bold: 1, fs: 13.5 }); if (x > xb) g.line(xb, y + .04, x, y + .04, { c: 'ink', w: 5, a: .6 }); L.bot(g, x, y + .42, 0, { R: .38, c: hit ? 'red' : c }); g.text(.3, y + 2.1, n, { align: 'left', bold: 1, fs: 16, c }); g.text(.3, y - .4, s.locked ? '' : hit ? '撞墙' : st === '停住' ? `停住，离墙 ${fmt((W - x) / sc, 2)} m` : st, { align: 'left', bold: 1, fs: 15, c: hit ? 'red' : 'green' }); g.text(9.6, y - .4, sub, { align: 'right', c: 'mut', fs: 13 }); };
          run(D(.8), 4.75, '只按 μ = 0.8 调', 'orange', '仿真里 100% 成功'); run(D(.4), 1.35, '按 μ = 0.4 到 1.0 随机调', 'blue', '仿真里各种地面都成功'); if (!s.locked) g.text(5, .4, `3 m/s，真实刹车距离 ${fmt(D(s.mu), 2)} m`, { bold: 1, fs: 16 });
        }
      },
      {
        sec: 'B 模型', title: 'URDF：用文件描述机器人',
        q: '仿真器怎么知道我的车长什么样？',
        body: '<b>URDF</b> 是一份 XML 文件（用尖括号标签写数据的文本格式），只有两种积木：<ul><li><b>连杆</b>（link）：一块刚体，写外观、碰撞形状、质量惯量</li><li><b>关节</b>（joint）：连接父连杆和子连杆，写装在哪（origin）、绕哪根轴（axis）、范围</li></ul>于是得到一棵和第 6 章一样的坐标树：节点 <code>robot_state_publisher</code> 读 URDF 和关节角，发布全部 TF。拖动两个关节；再看看"碰撞形状"比外观简单得多，这样算得快。',
        bodyS: '搭积木的说明书：<b>有哪几块</b>（连杆），<b>哪块插在哪块的哪个位置、能怎么转</b>（关节）。有了说明书，仿真器、显示工具、规划算法都能照着搭出同一台机器人。<br>画面里是小车顶上的云台相机。拖两个滑块转它，再切到"碰撞形状"，看它被简化成几个大方块。',
        one: 'URDF = 连杆 + 关节，读出来就是一棵坐标树。', next: '相机装上了，它看到的东西有多准？',
        mis: '外观像就行——惯量随手填 0 或填错数量级，仿真里会乱抖甚至飞走。按质量和尺寸算一遍。',
        note: '更长的模型常用 xacro（带变量和宏的 URDF）来写；有些仿真器用自己的格式，如 SDF 或 MJCF。',
        scene: '3d', cam: { target: [0, 0, .7], r: 3.9, th: -.9, ph: .32 },
        knobs: [{ k: 'a', label: 'pan（左右转）', min: -120, max: 120, step: 5, val: 25, unit: '°' }, { k: 'b', label: 'tilt（上下点头）', min: -40, max: 60, step: 5, val: 15, unit: '°' }, { type: 'chips', k: 'm', label: '显示', opts: [['v', '外观'], ['c', '碰撞形状'], ['f', '只看坐标系']], val: 'v' }],
        build(w, s) {
          w.ground({ size: 3, step: .5 }); const V = s.V = [], C = s.C = [], g1 = s.g1 = w.group(), g2 = s.g2 = w.group(); V.push(w.box([0, 0, .28], [1.1, .7, .28], { c: 'blue', op: .9 }), w.cyl([.3, .36, .18], [.3, .46, .18], .18, { c: 'ink' }), w.cyl([-.3, .36, .18], [-.3, .46, .18], .18, { c: 'ink' }), w.cyl([.3, -.46, .18], [.3, -.36, .18], .18, { c: 'ink' }), w.cyl([-.3, -.46, .18], [-.3, -.36, .18], .18, { c: 'ink' }), w.cyl([0, 0, 0], [0, 0, .55], .07, { c: 'orange', in: g1 }), w.cyl([0, 0, 0], [0, 0, .06], .17, { c: 'orange', in: g1 }), w.box([.1, 0, 0], [.34, .26, .2], { c: 'purple', in: g2 }), w.cyl([.27, 0, 0], [.36, 0, 0], .07, { c: 'ink', in: g2 }));
          C.push(w.box([0, 0, .22], [1.15, .95, .44], { c: 'red', op: .4 }), w.box([0, 0, .28], [.36, .36, .56], { c: 'red', op: .4, in: g1 }), w.box([.13, 0, 0], [.5, .3, .24], { c: 'red', op: .4, in: g2 })); s.f0 = w.frame(rt(rotz(0), [0, 0, .28]), .5, { label: 'base_link' }); s.f1 = w.frame(rt(rotz(0), [0, 0, .42]), .42, { label: 'pan_link' }); s.f2 = w.frame(rt(rotz(0), [0, 0, 1]), .42, { label: 'tilt_link' });
        },
        tick(w, s) { const T1 = rt(rotz(s.a * PI / 180), [0, 0, .42]), T2 = mul(T1, rt(rotY(s.b * PI / 180), [0, 0, .62])); s.g1.set(T1); s.g2.set(T2); s.f1.set(T1); s.f2.set(T2); s.V.forEach(o => o.show(s.m === 'v')); s.C.forEach(o => o.show(s.m === 'c')); },
        info: s => `<code>&lt;joint name="tilt" type="revolute"&gt;<br>&nbsp;&lt;parent link="pan_link"/&gt; &lt;child link="tilt_link"/&gt;<br>&nbsp;&lt;origin xyz="0 0 0.62"/&gt; &lt;axis xyz="0 1 0"/&gt;<br>&nbsp;&lt;limit lower="-0.70" upper="1.05" …/&gt;<br>&lt;/joint&gt;</code> 现在 tilt = ${fmt(s.b * PI / 180, 2)} rad`
      },
      {
        sec: 'C 传感器', title: '相机测距：误差随距离怎么变',
        g: { q: '双目相机测 2 米处的物体，深度误差约 3 厘米。物体移到 4 米，误差大约多少？', o: ['约 3 厘米', '约 6 厘米', '约 12 厘米'], a: 2, why: '深度误差和距离的平方成正比，距离加倍，误差变四倍。画面里更精确的数是 2.8 厘米变到 11 厘米。' },
        why: ['模型和世界有了，还要给每个传感器加上"真实的不准"。', '知道误差怎么随距离变，才知道该在多近处才信它。', '日常：远处的人，看不出相距 10 米还是 12 米｜工业现场：抓取前先靠近到 0.5 米再测一次'],
        q: '相机看到的东西有多准？',
        body: '针孔相机：离光轴 \\(X\\)、深 \\(Z\\) 的点落在像素 \\(u=f\\frac{X}{Z}\\)，\\(f\\) 是以像素计的<b>焦距</b>。左右两个相机相距 \\(B\\)，同一点的像素差叫<b>视差</b> \\(d\\)，反过来得到深度：\\[Z=\\frac{f\\,B}{d}\\qquad \\sigma_Z\\approx\\frac{Z^2}{f\\,B}\\,\\sigma_d\\]像素总有约半个像素的抖动。取 \\(f=600\\)、\\(B=0.12\\) m：2 米处视差 36 像素，4 米处只剩 18 像素，同样抖半个像素，影响大得多。拖动物体看散点怎么拉长。',
        bodyS: '伸一根手指在眼前，左右眼轮流闭，手指<b>跳得很多</b>；看远处的树，几乎不跳。两眼靠这个"跳多少"判断远近，远处跳得太少，稍有偏差就估错很多。<br>画面里橙点是反复测量同一个物体的结果。把物体拖远，看它们怎么拉成一长条。',
        one: '双目深度误差随距离平方增长。', next: '激光测距准得多，它的毛病在哪？',
        ex: { q: '\\(f=600\\)、\\(B=0.12\\) m、\\(\\sigma_d=0.5\\) 像素。3 米处的视差和深度误差？', s: ['\\(d=72/3=24\\) 像素', '\\(\\sigma_Z=9/72\\times0.5=0.0625\\) m'], a: '24 像素，约 6 cm' },
        drag: '左右拖动物体',
        scene: '2d', view: { x: [-.6, 7.4], y: [-2.2, 2.6], free: true },
        knobs: [{ k: 'sd', label: '像素抖动', min: .1, max: 1.5, step: .1, val: .5, unit: ' px' }, { k: 'B', label: '两相机间距 B', min: 5, max: 30, step: 1, val: 12, unit: ' cm' }],
        init(s) { s.p = [3.5, 0]; const r = rng(8); s.N = range(160, () => [r.n(0, 1), r.n(0, 1)]); },
        draw(g, s) {
          const f = 600, B = s.B / 100, Z = s.locked ? 2 : s.p[0], d = f * B / Z, sz = Z * Z / (f * B) * s.sd; const K = 4; [1, -1].forEach(k => { const y = k * B / 2 * K; g.poly([[-.35, y + .16], [-.35, y - .16], [0, y - .05], [0, y + .05]], { fill: 'blue', fa: .7, c: 'blue' }); g.line(0, y, Z, 0, { c: 'blue', w: 1.5, a: .6 }); }); g.arrow(0, -1.6, 7.2, -1.6, { c: 'mut', w: 1.5 }); range(7, i => i + 1).forEach(i => g.text(i, -1.6, i + ' m', { dy: 15, c: 'mut', fs: 12 }));
          s.N.forEach(([a, b]) => { const q = f * B / Math.max(1, d + s.sd * a); if (q < 7.3) g.dot(q, b * .09, { r: 3, c: 'orange', a: .65 }); }); g.line(Z - sz, -.75, Math.min(7.3, Z + sz), -.75, { c: 'red', w: 5 }); g.text(Math.min(Z, 5.8), -1.05, `±${fmt(sz * 100, 1)} cm`, { bold: 1, c: 'red', fs: 16 });
          g.text(3.4, 2.35, `深 ${fmt(Z, 2)} m　视差 ${fmt(d, 1)} 像素`, { bold: 1, fs: 18 }); if (!s.locked) { g.plot(z => .75 + z * z / (f * B) * s.sd * .85, .5, 7, { c: 'red', w: 2, a: .6 }); g.text(.55, 1.35, '红曲线：误差随距离增长', { align: 'left', fs: 13, c: 'red' }); g.dot(Z, Math.min(2.4, .75 + sz * .85), { r: 6, c: 'red' }); } g.handle('p', s.p, { c: 'green', lockY: true, min: [.8, 0], max: [6.5, 0] }); g.text(3.4, -2.05, '相机间距在画面里放大了 4 倍；散点的上下宽度只为看清', { fs: 12.5, c: 'mut' });
        }
      },
      {
        sec: 'C 传感器', title: '激光：测得准，但会漏掉细东西',
        q: '激光测距准得多，它的毛病在哪？',
        body: '激光雷达每隔 \\(\\Delta\\theta\\) 发一束，测到最近障碍的距离，单束误差只有一两厘米。问题在<b>束与束之间</b>：距离 \\(r\\) 处相邻两点相隔约 \\[s=r\\,\\Delta\\theta\\quad(\\text{弧度})\\]0.5° 在 5 米外就是 4.4 厘米，一根 3 厘米的椅子腿可能一束都没打中。另外玻璃会穿透、黑色会吸收，这两种要靠别的传感器补。拖动小车，看有几束打中柱子。',
        bodyS: '用一把<b>梳子</b>去捞水里的东西：齿与齿之间有缝，离手近的地方缝很小，远处扇开了，缝就很大，细树枝正好漏过去。<br>画面里绿点是打中柱子的地方，红点是打在墙上的。把车开远、把角度调粗，看那根细柱子还剩几个点，什么时候彻底消失。',
        one: '点间距 = 距离 × 角分辨率（弧度），细物体会漏。', next: '不看外界、只靠自己感觉转动的陀螺仪，又怎么样？',
        ex: { q: '分辨率 0.25°，柱子直径 6 cm，最远多远还能保证至少打中一束？', s: ['\\(0.25°=0.00436\\) rad', '要求 \\(r\\times0.00436\\le0.06\\)', '\\(r\\le13.7\\) m'], a: '约 13.7 米以内' },
        drag: '拖动小车和柱子',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'da', label: '角分辨率', min: .5, max: 8, step: .5, val: 3, unit: '°' }, { k: 'sg', label: '测距噪声', min: 0, max: 15, step: 1, val: 2, unit: ' cm' }],
        init(s) { s.p = [2.2, 2.3]; s.c = [6.8, 5]; s.S = [...L.boxSeg(.4, .9, 9.2, 6.4)]; s.r = rng(3); s.nz = range(800, () => s.r.n(0, 1)); s.k = 0; },
        draw(g, s, t) {
          const R = .16, da = s.da * PI / 180, n = Math.floor(2 * PI / da + 1e-9), [x, y] = s.p, k0 = Math.floor(t * 8) * 37; let hit = 0; g.rect(.4, .9, 9.2, 6.4, { c: 'mut', w: 7, a: .5 }); g.circle(s.c[0], s.c[1], R, { c: 'purple', fill: 'purple', fa: .5, w: 2 });
          range(n).forEach(i => { const a = i * da + .013, ux = Math.cos(a), uy = Math.sin(a); let d = L.ray(x, y, a, s.S, 14); const b = (s.c[0] - x) * ux + (s.c[1] - y) * uy, q = (s.c[0] - x) ** 2 + (s.c[1] - y) ** 2 - b * b; let on = false; if (b > 0 && q < R * R) { const e = b - Math.sqrt(R * R - q); if (e < d) { d = e; on = true; hit++; } } const m = d + s.sg / 100 * s.nz[(i * 7 + k0) % 800]; g.line(x, y, x + d * ux, y + d * uy, { c: on ? 'green' : 'orange', w: on ? 2.5 : 1, a: on ? .9 : .28 }); g.dot(x + m * ux, y + m * uy, { r: on ? 5 : 3, c: on ? 'green' : 'red' }); });
          L.bot(g, x, y, 0, { R: .3 }); const r = Math.hypot(s.c[0] - x, s.c[1] - y), sp = r * da; g.text(5, 7.65, `柱子在 ${fmt(r, 1)} m 外，直径 32 cm；相邻两束相隔 ${fmt(sp * 100, 0)} cm`, { bold: 1, fs: 15 }); g.text(5, .45, hit ? `${hit} 束打中柱子` : '一束都没打中：车以为那里没东西', { bold: 1, fs: 18, c: hit ? 'green' : 'red' }); g.handle('p', s.p, { c: 'blue', min: [.8, 1.3], max: [9.2, 6.9] }); g.handle('c', s.c, { c: 'purple', min: [.8, 1.3], max: [9.2, 6.9] });
        }
      },
      {
        sec: 'C 传感器', title: '陀螺仪：站着不动，角度却在走',
        g: { q: '陀螺仪静止时也读出 0.5°/s（零偏）。把读数累加一分钟，角度错多少？', o: ['0.5°', '3°', '30°'], a: 2, why: '\\(0.5\\times60=30\\) 度。零偏每秒都朝同一边加，一点也不会抵消。' },
        q: '只靠自己感觉转动的传感器，准不准？',
        body: '<b>IMU</b> 里的陀螺仪测角速度，累加起来得到角度。读数 = 真值 + <b>零偏</b> \\(b\\) + <b>白噪声</b>。两种误差长得很不一样：<ul><li>零偏每步同方向，误差 \\(b\\,t\\)，随时间<b>直线</b>增长</li><li>白噪声有正有负，大部分抵消，误差只按 \\(\\sqrt{t}\\) 增长</li></ul>画面里 8 条线是 8 次静止实验的累加角度。先把零偏调到 0，再调大。对策：开机后静止几秒，取平均当作零偏减掉。',
        bodyS: '一只手表<b>每天快 1 分钟</b>，一个月就快半小时，这是零偏。另一只手表今天快几秒、明天慢几秒，一个月下来还差不多准，这是白噪声。<br>画面里的机器人一直没动。看 8 条线：零偏让它们整体往一边歪，白噪声只让它们散开一点。',
        one: '零偏误差随 t 直线长，白噪声只随 √t 长。', next: '这些固定的偏差，能不能提前量出来扣掉？',
        ex: { q: '静止 5 秒估出零偏，但仍残留 0.02°/s。跑 10 分钟后角度偏多少？', s: ['\\(0.02\\times600=12\\) 度'], a: '12 度。光靠陀螺仪撑不了多久，还要别的传感器来拉一把' },
        note: '真实的零偏还会随温度缓慢变化。白噪声在这里按 100 Hz、标准差如滑块所示逐步累加。',
        scene: '2d', view: { x: [-6, 63], y: [-13, 36], free: true },
        knobs: [{ k: 'b', label: '零偏', min: -.2, max: .5, step: .05, val: .3, unit: ' °/s' }, { k: 'n', label: '白噪声标准差', min: 0, max: 5, step: .5, val: 2, unit: ' °/s' }],
        init(s) { s.W = range(8, i => { const r = rng(50 + i); let a = 0; return range(121, k => { const v = a; range(50).forEach(() => { a += r.n(0, 1) * .01; }); return v; }); }); },
        draw(g, s, t) {
          const T = s.locked ? 0 : Math.min(60, t * 9); g.axes({ at: [0, 0], xt: [10, 20, 30, 40, 50, 60], yt: [-10, 10, 20, 30], yl: '累加出的角度（°）' }); g.text(48, -11.8, '静止的时间（s）', { fs: 13, c: 'mut' }); if (!s.locked) { g.line(0, 0, T, s.b * T, { c: 'red', w: 3, dash: true }); const e = u => s.n * Math.sqrt(u * .01); g.poly([...range(31, i => [T * i / 30, s.b * T * i / 30 + e(T * i / 30)]), ...range(31, i => 30 - i).map(i => [T * i / 30, s.b * T * i / 30 - e(T * i / 30)])], { fill: 'orange', fa: .22, c: null }); s.W.forEach((q, j) => g.path(q.map((a, k) => [k * .5, s.b * k * .5 + s.n * a]).filter(p => p[0] <= T), { c: ['blue', 'green', 'purple', 'teal', 'orange', 'pink', 'gold', 'sky'][j], w: 2 }));
            g.text(29, g.narrow ? 27 : 33.6, `${fmt(T, 0)} 秒后：零偏造成 ${fmt(s.b * T, 1)}°，白噪声约 ±${fmt(e(T), 1)}°`, { bold: 1, fs: 16, c: Math.abs(s.b * T) > 5 ? 'red' : 'green' }); } g.text(30, -7.5, '真实角度一直是 0', { fs: 13, c: 'mut' });
        }
      },
      {
        sec: 'C 传感器', title: '标定：先量出偏差，再扣掉',
        q: '固定的偏差，能不能提前量出来扣掉？',
        body: '<b>标定</b>：在已知真值的位置取几组读数，拟合出传感器的规律。最简单的模型是一条直线：\\[\\text{读数}=a\\times\\text{真值}+b\\]\\(a\\) 是比例误差，\\(b\\) 是零点误差。<b>最小二乘</b>选出让"残差平方和"最小的 \\(a,b\\)。用的时候反过来算：真值 = (读数 − b) / a。<br>先自己拖两个滑块去贴合，看残差平方和能压到多小，再切到最小二乘。相机用棋盘格标定，道理相同，只是未知数更多。',
        bodyS: '家里的体重秤，拿一袋标着 5 公斤的米一称，显示 5.6；10 公斤的显示 10.9。多量几次你就摸清它的脾气：<b>大概总要多报一点</b>。以后看到数字，心里自动扣掉。<br>画面里红色竖线是你的猜测差了多少。拖滑块让红线尽量短，再和最好的答案比一比。',
        one: '标定 = 用已知真值拟合规律，使用时反过来扣掉。', next: '一个快但会漂，一个准但会抖，能不能合起来用？',
        ex: { q: '真值 1 m 读 1.15，真值 3 m 读 3.25。求 \\(a,b\\)。现在读到 2.2，真实距离多少？', s: ['\\(a=(3.25-1.15)/(3-1)=1.05\\)', '\\(b=1.15-1.05=0.10\\)', '\\((2.2-0.10)/1.05=2.0\\)'], a: 'a = 1.05，b = 0.10；真实距离 2.0 m' },
        mis: '用同一批数据既拟合又检验，说"误差很小"——留几个没参与拟合的点来检验，才知道换个位置还准不准。',
        scene: '2d', view: { x: [-.35, 3.6], y: [-.35, 3.75], free: true },
        knobs: [{ k: 'a', label: '比例 a', min: .7, max: 1.3, step: .01, val: .9 }, { k: 'b', label: '零点 b', min: -.4, max: .6, step: .02, val: .4 }, { type: 'chips', k: 'm', label: '拟合', opts: [[0, '我来拖'], [1, '最小二乘']], val: 0 }],
        draw(g, s) {
          const [la, lb] = LS(CAL), a = s.m ? la : s.a, b = s.m ? lb : s.b, E = (p, q) => LA.sum(CAL.map(d => (d[1] - p * d[0] - q) ** 2)); g.axes({ at: [0, 0], xt: [1, 2, 3], yt: [1, 2, 3], xl: '真值 m', yl: '读数 m' }); g.line(0, 0, 3.4, 3.4, { c: 'gray', dash: true, w: 2 }); g.text(3.15, 2.85, '完美的传感器', { fs: 12.5, c: 'mut' }); g.line(0, b, 3.4, a * 3.4 + b, { c: s.m ? 'green' : 'blue', w: 4 }); CAL.forEach(([x, y]) => { g.line(x, y, x, a * x + b, { c: 'red', w: 4 }); g.dot(x, y, { r: 7, c: 'orange' }); });
          g.text(.15, 3.5, `读数 = ${fmt(a, 3)} × 真值 ${b < 0 ? '−' : '+'} ${fmt(Math.abs(b), 3)}`, { align: 'left', bold: 1, fs: 17, c: s.m ? 'green' : 'blue' }); g.text(.15, 3.2, `残差平方和 ${fmt(E(a, b), 4)}（最小可到 ${fmt(E(la, lb), 4)}）`, { align: 'left', bold: 1, fs: 14.5, c: E(a, b) < E(la, lb) * 1.6 ? 'green' : 'red' });
        }
      },
      {
        sec: 'D 融合', title: '互补滤波：快的管现在，准的管长远',
        why: ['陀螺仪平滑但会漂；加速度计能指出"下方"，但一抖就乱。', '两个各取所长，一行代码就能合起来。', '日常：听自己的步感走路，偶尔扶一下墙｜工业现场：平衡车、云台、手机横竖屏都用这类融合'],
        q: '一个快但会漂，一个准但会抖，能合起来用吗？',
        body: '每步 \\(\\Delta t\\) 做一次：\\[\\theta\\leftarrow\\alpha\\,(\\theta+\\omega_{gyro}\\,\\Delta t)+(1-\\alpha)\\,\\theta_{acc}\\]\\(\\alpha\\) 接近 1，主要信陀螺仪，加速度计只慢慢拉回来。分界的时间尺度约为 \\[\\tau=\\frac{\\alpha\\,\\Delta t}{1-\\alpha}\\]快于 \\(\\tau\\) 的变化听陀螺仪，慢于 \\(\\tau\\) 的听加速度计。画面里真的在跑这个公式，100 Hz。\\(\\alpha\\) 太小，绿线跟着抖；等于 1，绿线就漂走。找到误差最小的位置。画面下方的<b>均方根误差</b>越小越好。',
        bodyS: '蒙眼走路，<b>步感</b>很连贯，但走久会偏；<b>扶墙</b>能知道准确位置，但墙面坑坑洼洼，手一直抖。好办法是主要靠步感走，时不时轻轻碰一下墙。<br>滑块就是"多大程度信步感"。拖到最右完全不扶墙，看绿线漂走；拖到左边一直贴墙，看它抖成一团。',
        one: 'α 靠近 1：信陀螺仪，用加速度计慢慢纠偏。', next: 'α 要靠手调。能不能让它根据误差大小自己定？',
        ex: { q: '\\(\\alpha=0.98\\)，\\(\\Delta t=0.01\\) s。\\(\\tau\\) 是多少？陀螺仪零偏 0.5°/s，长期会残留多少误差？', s: ['\\(\\tau=0.98\\times0.01/0.02=0.49\\) s', '残留 \\(\\approx b\\,\\tau=0.5\\times0.49\\approx0.25\\) 度'], a: '约 0.49 s；残留约 0.25°，而不再是无限增长' },
        scene: '2d', view: { x: [-1.2, 20.5], y: [-34, 34], free: true },
        knobs: [{ k: 'k', label: 'α', min: 0, max: 100, step: 1, val: 60, fmt: v => fmt(1 - Math.pow(10, -v / 25), v > 75 ? 4 : 3) }, { k: 'b', label: '陀螺仪零偏', min: 0, max: 2, step: .1, val: 1, unit: ' °/s' }],
        init(s) { const r = rng(21); s.G = range(2001, () => r.n(0, 1)); s.A = range(2001, () => r.n(0, 5)); },
        draw(g, s, t) {
          const al = s.k >= 100 ? 1 : 1 - Math.pow(10, -s.k / 25), tr = u => 15 * Math.sin(.7 * u) + 6 * Math.sin(1.9 * u), n = s.locked ? 1 : Math.min(2001, Math.floor(t * 260)); let th = 0, gy = 0, e = 0, eg = 0, ea = 0; const P = [], Q = [], R = [], A = []; range(2001).forEach(i => { const u = i * .01, w = (tr(u + .005) - tr(u - .005)) / .01 + s.b + s.G[i], ac = tr(u) + s.A[i]; th = al * (th + w * .01) + (1 - al) * ac; gy += w * .01; e += (th - tr(u)) ** 2; eg += (gy - tr(u)) ** 2; ea += (ac - tr(u)) ** 2; if (i <= n && i % 5 === 0) { P.push([u, th]); Q.push([u, gy]); R.push([u, tr(u)]); A.push([u, ac]); } }); s.rm = [e, eg, ea].map(v => Math.sqrt(v / 2001)); s.al = al;
          g.axes({ at: [0, 0], xt: [5, 10, 15, 20], yt: [-20, 20], yl: '倾角（°）' }); A.forEach(p => g.dot(p[0], clamp(p[1], -33, 33), { r: 1.8, c: 'orange', a: .5 })); g.clip(() => { g.path(Q, { c: 'red', w: 2, a: .8 }); g.path(R, { c: 'gray', w: 6, a: .55 }); g.path(P, { c: 'green', w: 2.8 }); });[['真实倾角', 'gray', 2.2], ['只用陀螺仪', 'red', 7], ['只用加速度计', 'orange', 12.2], ['融合', 'green', 17]].forEach(([a, c, x], i) => g.text(g.narrow ? [5.2, 10.1, 15.1, 19.6][i] : x, 31.5, a, { c: c === 'gray' ? 'mut' : c, bold: 1, fs: 14 }));
          g.text(9.8, -31.5, `均方根误差：陀螺仪 ${fmt(s.rm[1], 1)}°　加速度计 ${fmt(s.rm[2], 1)}°　融合 ${fmt(s.rm[0], 2)}°`, { bold: 1, fs: 15.5, c: s.rm[0] < 1.2 ? 'green' : 'orange' });
        },
        info: s => `α = ${fmt(s.al, 4)}，分界时间 τ = ${s.al >= 1 ? '无穷大' : fmt(s.al * .01 / (1 - s.al), 2) + ' s'}`
      },
      {
        sec: 'D 融合', title: '一维卡尔曼：两个说法怎么合',
        g: { q: '你估计自己在 2.0 m 处，误差较大；测量说 2.3 m，误差较小。最好的新估计应该？', o: ['取两者中间 2.15', '更靠近测量 2.3', '更靠近估计 2.0', '只用测量 2.3'], a: 1, why: '按可信程度加权：测量更准，就多听测量，但旧估计里也有信息，不该全扔。' },
        q: '能不能让权重根据误差大小自己定？',
        body: '<b>卡尔曼滤波</b>随时记两个数：估计 \\(x\\) 和它的方差 \\(P\\)（越大越没把握）。<br><b>预测</b>（走一步 \\(u\\)，过程噪声 \\(Q\\)）：\\(x\\leftarrow x+u,\\ P\\leftarrow P+Q\\)，把握变小。<br><b>更新</b>（测到 \\(z\\)，测量方差 \\(R\\)）：\\[K=\\frac{P}{P+R},\\quad x\\leftarrow x+K(z-x),\\quad P\\leftarrow(1-K)P\\]\\(K\\) 就是自动调好的权重。按按钮交替走和测，看钟形变宽、变窄。',
        bodyS: '两个朋友猜你家离车站多远。一个<b>常走这条路</b>，一个只来过一次。你会多听常走的那个，但也不会完全不管另一个，最后的答案比单听谁都靠谱。<br>画面里的山包表示把握：越窄越有把握。走一步，蓝山变胖；测一次，绿山比两座都瘦。',
        one: '预测让把握变小，更新让把握变大，K 自动定权重。', next: '感知有了。下一章把感知、规划、控制接成一个会动的系统。',
        ex: { q: '\\(x=1.0,\\ P=0.04\\)。走 \\(u=1\\) m，\\(Q=0.05\\)；然后测到 \\(z=2.3\\)，\\(R=0.03\\)。求新的 \\(x,P\\)。', s: ['预测：\\(x=2.0,\\ P=0.09\\)', '\\(K=0.09/(0.09+0.03)=0.75\\)', '\\(x=2.0+0.75\\times0.3=2.225\\)', '\\(P=0.25\\times0.09=0.0225\\)'], a: 'x = 2.225，P = 0.0225，比预测（0.09）和测量（0.03）都小' },
        mis: 'R 填得越小滤波越好——R 是测量真实的噪声大小，故意填小等于盲信传感器，输出就跟着抖。先静止测一段，算出它的方差。',
        note: '互补滤波可以看成把 K 固定不变的简化版。多维、非线性的情况（EKF）在相关理论课里细讲。',
        scene: '2d', view: { x: [-.4, 9.4], y: [-1.05, 3.6], free: true },
        knobs: [L.cmds('c', '操作', [['走 1 米', s => s.go()], ['测一次', s => s.me()], ['重来', s => s.re()]]), { k: 'Q', label: '走路误差 Q', min: .01, max: .2, step: .01, val: .05 }, { k: 'R', label: '测量误差 R', min: .01, max: .3, step: .01, val: .1 }],
        init(s) { s.re = () => { s.r = rng(5); s.tr = 1; s.x = 1; s.P = .04; s.z = null; s.pr = null; s.msg = '出发点：x = 1.00，P = 0.040'; }; s.go = () => { if (s.tr > 7.6) s.re(); s.tr += 1 + s.r.n(0, Math.sqrt(s.Q)) * .8; s.x += 1; s.P += s.Q; s.z = null; s.pr = null; s.msg = `预测：x = ${fmt(s.x, 2)}，P 变大到 ${fmt(s.P, 3)}`; }; s.me = () => { const z = s.tr + s.r.n(0, Math.sqrt(s.R)), K = s.P / (s.P + s.R); s.pr = [s.x, s.P]; s.z = z; s.x += K * (z - s.x); s.P *= 1 - K; s.msg = `更新：K = ${fmt(K, 2)}，x = ${fmt(s.x, 2)}，P 变小到 ${fmt(s.P, 3)}`; }; s.re(); s.au = 0; },
        draw(g, s, t) {
          if (!s.locked && s.au < 2) { if (s.au === 0 && t > .8) { s.go(); s.au = 1; } else if (s.au === 1 && t > 2.2) { s.me(); s.au = 2; } } const k = 1.05, C = (m, v, c, n, d) => { g.plot(x => k * nd(x, m, v), Math.max(-.3, m - 4 * Math.sqrt(v)), Math.min(9.3, m + 4 * Math.sqrt(v)), { c, w: 3.5, area: 0 }); if (n) g.text(m, Math.min(3, k * nd(m, m, v)), n, { c, bold: 1, fs: 14, dy: d || -14 }); };
          g.line(-.3, 0, 9.3, 0, { c: 'mut', w: 2 }); range(9, i => i + 1).forEach(i => g.text(i, 0, i, { dy: 13, fs: 12, c: 'mut' })); g.text(9.1, -.38, '位置 m', { fs: 12.5, c: 'mut' }); if (!s.locked) { if (s.pr) { C(s.pr[0], s.pr[1], 'blue', ''); C(s.z, s.R, 'orange', ''); g.dot(s.z, 0, { r: 7, c: 'orange' }); } C(s.x, s.P, s.pr ? 'green' : 'blue', ''); } g.dot(s.tr, -.6, { r: 10, c: 'gray' }); g.text(s.tr, -.6, '真车', { dy: 22, c: 'mut', fs: 12.5 });
          g.text(4.5, 3.4, s.locked ? '先猜一猜' : s.msg, { bold: 1, fs: 18, c: s.pr ? 'green' : 'blue' });[['估计', 'blue', 6.4], ['测量', 'orange', 7.4], ['融合后', 'green', 8.5]].forEach(([n, c, x]) => g.text(x, 2.95, n, { c, bold: 1, fs: 14 }));
        }
      }
    ],
    quiz: [
      { q: '用半隐式欧拉仿真 \\(\\omega=50\\) rad/s 的硬接触，下面哪个步长会发散？', o: ['1 ms', '10 ms', '50 ms', '30 ms'], a: 2, e: '界限是 \\(2/50=0.04\\) s，也就是 40 ms。50 ms 超过了界限；30 ms 不发散，但已经很不准。' },
      { q: '车速从 2 m/s 提到 4 m/s，摩擦不变，刹车距离变成原来的几倍？', o: ['2 倍', '4 倍', '8 倍', '不变'], a: 1, e: '\\(d=v^2/(2\\mu g)\\)，和速度的平方成正比。' },
      { q: '双目相机在 1.5 m 处深度误差 1 cm。同样的条件，在 4.5 m 处大约是？', o: ['9 cm', '3 cm', '1 cm', '27 cm'], a: 0, e: '距离是 3 倍，误差是 \\(3^2=9\\) 倍。' },
      { q: '陀螺仪静止 1 分钟，累加角度偏了 6°，而且每次都偏向同一侧。主要原因和对策是？', o: ['白噪声，多取几次读数做平均', '采样太慢，把读取频率调高', '电量不足，换块电池再测一遍', '零偏，静止时估出来减掉'], a: 3, e: '每次同方向说明是零偏，约 \\(6/60=0.1\\)°/s。白噪声造成的偏差有正有负。' },
      { q: '标定得到"读数 = 1.02 × 真值 + 0.05"。现在读数 1.07 m，真实距离是？', o: ['1.14 m', '1.05 m', '1.00 m', '1.02 m'], a: 2, e: '\\((1.07-0.05)/1.02=1.00\\) m。要反过来算，不能把读数再代进去。' },
      { q: '一维卡尔曼中 \\(P=0.02\\)，\\(R=0.06\\)。增益 \\(K\\) 和更新后的 \\(P\\) 是多少？', o: ['0.75，0.005', '0.25，0.015', '0.33，0.013', '0.25，0.08'], a: 1, e: '\\(K=0.02/0.08=0.25\\)；\\(P=0.75\\times0.02=0.015\\)。估计本来就比测量准，所以只听测量四分之一。' }
    ],
    drills: [
      { q: '双目相机 \\(f=700\\) 像素、\\(B=0.10\\) m、视差抖动 0.4 像素。抓取要求深度误差不超过 1 cm。① 最远能在多远处测？② 如果必须在 2 m 处测，基线 \\(B\\) 要多大？', en: 'A stereo camera has \\(f=700\\) pixels, \\(B=0.10\\) m and a disparity jitter of 0.4 pixels. Grasping requires a depth error of no more than 1 cm. (a) Up to what distance can it measure at most? (b) If it must measure at 2 m, how large must the baseline \\(B\\) be?', s: ['\\(\\sigma_Z=Z^2\\sigma_d/(fB)\\le0.01\\)，\\(Z^2\\le0.01\\times70/0.4=1.75\\)', '\\(Z\\le1.32\\) m', '② \\(B\\ge Z^2\\sigma_d/(f\\times0.01)=4\\times0.4/7=0.229\\) m'], a: '约 1.32 m；基线约 23 cm。实际做法多半是让机器人先靠近再测' },
      { q: '机器人初始 \\(x=0,\\ P=0.01\\)。第一次：走 1 m（\\(Q=0.03\\)），测得 \\(z=1.2\\)（\\(R=0.04\\)）。第二次：再走 1 m，测得 \\(z=2.0\\)。算出每次更新后的 \\(x,P\\)。', en: 'A robot starts with \\(x=0,\\ P=0.01\\). First step: it drives 1 m (\\(Q=0.03\\)) and measures \\(z=1.2\\) (\\(R=0.04\\)). Second step: it drives another 1 m and measures \\(z=2.0\\). Compute \\(x\\) and \\(P\\) after each update.', s: ['第一次预测：\\(x=1,\\ P=0.04\\)；\\(K=0.04/0.08=0.5\\)；\\(x=1.1,\\ P=0.02\\)', '第二次预测：\\(x=2.1,\\ P=0.05\\)；\\(K=0.05/0.09=0.556\\)', '\\(x=2.1+0.556\\times(-0.1)=2.044\\)；\\(P=0.444\\times0.05=0.0222\\)'], a: '第一次 1.1、0.02；第二次约 2.044、0.0222' },
      { q: '仿真里避障 100 次全部成功，真车 10 次撞了 4 次椅子腿。激光分辨率 1°，椅子腿直径 3 cm，车在 2.5 m 外开始避让。找出最可能的原因，写出两条改进和一条仿真该补的内容。', en: 'In simulation, obstacle avoidance succeeds in all 100 trials; on the real robot, it hits a chair leg in 4 out of 10 trials. The lidar resolution is 1°, the chair leg has a diameter of 3 cm, and the robot starts to avoid at a distance of 2.5 m. Identify the most likely cause, and give two improvements and one item that should be added to the simulation.', s: ['点间距 \\(2.5\\times0.01745=4.4\\) cm，大于 3 cm，这么远可能一束也打不中', '改进：降速并在更近处也检查（\\(0.03/0.01745=1.72\\) m 以内必中一束）；或累积多帧扫描，利用车移动时束的位置变化', '改进：换 0.25° 的激光，或用深度相机补看低矮细物', '仿真该补：放进细腿椅子，按真实角分辨率和噪声设置激光，并随机摆放'], a: '激光漏检细物体；仿真里的障碍都太大、传感器太理想。先在仿真里复现这个失败，再改' }
    ],
    summary: [
      { t: '仿真循环', d: '算力 → 改速度 → 改位置；步长大了会穿地' },
      { t: '稳定界限', d: '半隐式欧拉，越硬步长越小', f: 'h\\,\\omega < 2' },
      { t: '仿真与现实', d: '参数总有误差；随机化留余量', f: 'd=\\dfrac{v^2}{2\\mu g}' },
      { t: '传感器误差', d: '双目随距离平方；激光漏细物；零偏随时间直线', f: '\\sigma_Z\\approx\\dfrac{Z^2}{fB}\\sigma_d' },
      { t: '标定与互补滤波', d: '先扣固定偏差，再让快的管现在、准的管长远' },
      { t: '一维卡尔曼', d: '谁更准，多听谁', f: 'K=\\dfrac{P}{P+R}' }
    ],
    read: [
      { b: 'probrob', s: '第 3 章 Gaussian Filters、第 6 章 Robot Perception', t: '看卡尔曼滤波的推导和测距传感器的噪声模型' },
      { b: 'ros2', s: 'Tutorials → Intermediate → URDF', t: '从零搭一个可动的机器人描述' }
    ]
  });
})();
