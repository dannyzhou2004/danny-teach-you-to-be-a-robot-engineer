/* ED160028 第 1 章：机器人的结构与部件 */
(function () {
  const { rt, rotx, roty, rotz, mul, I, pt, add, sub, scale, fmt, seg, rad, clamp, range, rot2 } = LA, PI = Math.PI, B = window.LIB_ed160028;

  /* 两圆交点（四杆、五杆机构用），sg 选哪一侧 */
  const meet = (A, ra, D, rd, sg) => { const d = LA.norm(sub(D, A)), u = scale(sub(D, A), 1 / d), k = (ra * ra - rd * rd + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - k * k)); return [A[0] + u[0] * k - sg * u[1] * h, A[1] + u[1] * k + sg * u[0] * h]; };

  RCI.chapter(1, {
    title: '机器人的结构与部件', en: 'Structure and Components',
    intro: { need: '不需要任何机器人基础。会用三角函数、知道力和力矩是什么就够了。', goals: ['看一台机器人，说出它的关节序列和自由度', '用公式算出平面机构的自由度', '比较串联、并联、移动机器人的长短处', '说出一个关节模块里有哪些零件、各管什么', '算谐波减速器的减速比、编码器的角度分辨率、夹爪需要的夹紧力'] },
    steps: [
      {
        sec: 'A 全貌', title: '拆开一台机械臂',
        q: '一台机械臂到底由哪些东西组成？',
        why: ['写运动方程之前，先要知道方程里的每个量对应哪个零件。', '认得零件，才说得清"惯量在哪、摩擦在哪、弹性在哪"。', '日常：修自行车先认得链条和飞轮｜工业现场：换一台机械臂的减速器，要知道它在哪个关节、断电后手臂会不会掉'],
        body: '一台串联机器人从下往上是：<b>底座</b>（Basis）、一节节<b>连杆</b>（Glied）、连杆之间的<b>关节</b>（Gelenk）、最前端的<b>末端执行器</b>（Endeffektor）。每个关节里还藏着电机、减速器、传感器和制动器。<br>画面里这台有 6 个转动关节。前 3 个负责把手腕送到位，后 3 个靠得很近，负责转手的朝向。拖动"拆开"，看每一节属于谁。',
        bodyS: '把自己的手臂当成机器人：肩膀和胳膊肘负责把手<b>送到</b>杯子旁边，手腕负责把手<b>转到</b>合适的方向，手指负责<b>抓</b>。<br>画面里的机械臂分工一模一样：橙色的是"关节"，蓝色的是"骨头"，最前面黑色的是"手指"。拖一下"拆开"，骨头和关节就一节节分开了。',
        one: '机器人 = 连杆 + 关节 + 末端，关节里装着驱动和传感。', next: '关节有哪几种？它们各允许什么运动？',
        note: '画面里的外形是简化的示意，真机的外壳、线缆和偏置更复杂。',
        scene: '3d', cam: { target: [.35, 0, .55], r: 2.9, th: -1.15, ph: .32 },
        knobs: [{ k: 'x', label: '拆开', min: 0, max: 1, step: .01, val: 0, fmt: v => Math.round(v * 100) + '%' }],
        build(w, s) { w.ground({ size: 3, step: .25 }); s.r = B.robot6(w); s.l = ['底座', '肩部', '大臂', '小臂', '手腕', '夹爪（末端）'].map((n, i) => w.label('p' + i, n, [0, 0, 0], ['dim', 'blue', 'blue', 'blue', 'blue', 'red'][i])); },
        tick(w, s, t) {
          const q = [.0 + .5 * Math.sin(t * .5) * (1 - s.x), 1.25 + .15 * Math.sin(t * .7), .75 + .2 * Math.sin(t * .6), 0, .8, t * .4]; s.r.set(q, s.x); const g = s.r.G, M = i => g[i].matrix.elements, P = (i, p) => { const e = M(i); return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; };
          [[0, [.2, 0, .1]], [1, [0, .16, 0]], [2, [-.25, .1, 0]], [3, [0, 0, .16]], [4, [0, .02, .1]], [6, [0, 0, .04]]].forEach(([i, p], k) => s.l[k].at(P(i, p)));
        }
      },
      {
        sec: 'A 全貌', title: '两种关节：能转的和能滑的',
        why: ['上一步看到关节把连杆连起来，还没说它允许什么运动。', '弄清一种关节放开什么、锁住什么，才知道描述它要记几个数。', '日常：门的合页（转）和抽屉的滑轨（滑）｜工业现场：贴片机多用滑轨，焊接机械臂多用转动关节'],
        g: { q: '两根连杆之间装了一个合页。相对原来能自由乱动的情况，合页"拿走"了几个自由度？', o: ['1 个', '5 个', '6 个'], a: 1, why: '空间里两个刚体之间本来有 6 个相对自由度，合页只留下绕轴转动这 1 个，所以拿走了 5 个。' },
        q: '关节有哪几种？',
        body: '串联机器人基本只用两种<b>单自由度</b>关节：<br>• <b>转动关节</b>（Drehgelenk，记作 <b>R</b>）：绕轴转，变量是角度 \\(q=\\theta\\)<br>• <b>移动关节</b>（Schubgelenk，记作 <b>P</b>）：沿轴滑，变量是长度 \\(q=d\\)<br>把从底座数起的关节类型连起来写，就是<b>结构代号</b>：6 个转动关节写 6R，SCARA 写 RRPR。整台机器人的所有变量排成一列：\\(\\mathbf q=(q_1,\\dots,q_n)^{\\top}\\)。',
        bodyS: '家里到处是这两种关节：<b>门</b>靠合页转，<b>抽屉</b>靠滑轨滑。<br>门开了多少，说一个角度就够；抽屉拉出多少，说一段长度就够。画面左边像门，右边像抽屉。拖动两个旋钮：每个关节真的只听<b>一个数</b>的话。',
        one: '一个关节一个变量：R 用角度，P 用长度。', next: '关节和连杆凑在一起，整台机器到底能动几个自由度？',
        mis: '球铰也算一个关节变量——球铰有 3 个转动自由度，在模型里要拆成 3 个轴线交于一点的转动关节。',
        scene: '3d', cam: { target: [0, 0, .55], r: 3.9, th: -1.2, ph: .38 },
        knobs: [{ k: 'th', label: '转动关节 \\(q_1\\)', min: -120, max: 120, step: 1, val: 40, fmt: v => v + '°' }, { k: 'd', label: '移动关节 \\(q_2\\)', min: 0, max: .8, step: .01, val: .3, unit: ' m' }],
        build(w, s) {
          w.ground({ size: 4, step: .5 });
          w.cyl([-1, 0, 0], [-1, 0, .5], .16, { c: 'gray' }); w.cyl([-1, 0, .5], [-1, 0, .74], .17, { c: 'orange' }); s.a = w.group(); w.box([.45, 0, 0], [.9, .16, .12], { c: 'blue', in: s.a }); w.sphere([.9, 0, 0], .09, { c: 'red', in: s.a }); w.cyl([-1, 0, 0], [-1, 0, 1.5], .012, { c: 'gold' });
          s.arc = w.line([[0, 0, 0], [0, 0, 1]], { c: 'yellow', r: .014 }); s.l1 = w.label('r', 'R：绕轴转', [-1, 0, 1.55], 'gold');
          w.cyl([1, 0, 0], [1, 0, .3], .16, { c: 'gray' }); w.box([1, 0, .55], [.3, .3, .6], { c: 'orange', op: .55 }); s.b = w.group(); w.box([0, 0, .1], [.15, .15, .9], { c: 'blue', in: s.b }); w.sphere([0, 0, .58], .09, { c: 'red', in: s.b }); s.ar = w.arrow([0, 0, 0], [0, 0, 1], { c: 'yellow', r: .018 }); s.l2 = w.label('p', 'P：沿轴滑', [1, 0, 1.9], 'gold');
        },
        tick(w, s, t) { const k = seg(t, 0, 1.2), a = rad(s.th) * k, d = s.d * k; s.a.set(rt(rotz(a), [-1, 0, .62])); s.arc.set(range(25, i => [-1 + .55 * Math.cos(a * i / 24), .55 * Math.sin(a * i / 24), .82])); s.b.set(rt(I(3), [1, 0, .5 + d])); s.ar.set([1.28, 0, .5], [1.28, 0, .52 + d]); s.l2.at([1, 0, 1.25 + d]); },
        info: s => `\\(\\mathbf q=(${s.th}^\\circ,\\ ${fmt(s.d)}\\,\\mathrm m)^{\\top}\\)　两个关节，两个数`
      },
      {
        sec: 'A 全貌', title: '自由度怎么数',
        why: ['上一步：一个关节给 1 个自由度。可关节连成<b>圈</b>以后就不能简单相加了。', '自由度 = 需要几台电机才能完全控制它，也是运动方程的条数。', '日常：折叠伞骨架有一堆铰链，推一个滑块就全跟着动｜工业现场：并联机器人、夹爪里的连杆机构都靠这个公式核对'],
        g: { q: '四根杆用 4 个铰链首尾相接围成一圈，其中一根固定在地上。要控制它，需要几台电机？', o: ['4 台，每个铰链配一台', '3 台，每根动杆配一台', '1 台，只需带动一根杆'], a: 2, why: '\\(F=3\\times3-2\\times4=1\\)。只要一根杆的角度定了，另外两根的位置就被圈死了。' },
        q: '一堆连杆和关节放在一起，能独立动的数有几个？',
        body: '先假装每根杆都自由，再减去关节拿走的。平面里一根自由杆有 3 个自由度，一个转动或移动关节拿走 2 个：\\[F=3\\,n-2\\,g\\]\\(n\\) = <b>会动的</b>刚体数（不算地面），\\(g\\) = 单自由度关节数。空间里换成 \\(F=6n-5g\\)。这叫 <b>Grübler 公式</b>。<br>开链（串联）里每加一根杆就加一个关节，所以 \\(F\\) 正好等于关节数；闭环里关节更多，自由度就更少。切换四种机构对照。',
        bodyS: '想象几个人手拉手。排成<b>一排</b>时，最前面的人站住，后面每个人都还能自己晃。围成<b>一圈</b>以后，一个人一动，别人就被拽着走，自由少了。<br>画面里金色的杆是"带头的"。数一数：有几根金色杆，就要配几台电机。',
        one: '平面：3×会动的杆 − 2×关节；空间：6×杆 − 5×关节。', next: '开链和闭环，做成机器人各有什么好处？',
        ex: { q: '曲柄滑块机构：曲柄、连杆、滑块会动，3 个转动关节加 1 个滑槽。求自由度。', s: ['会动的刚体：曲柄、连杆、滑块，\\(n=3\\)', '单自由度关节：3 个铰链 + 1 个滑槽，\\(g=4\\)', '\\(F=3\\times3-2\\times4=1\\)'], a: '1 个自由度：发动机活塞推一下，曲轴就跟着转' },
        mis: '把地面也算进 \\(n\\)——\\(n\\) 只数会动的刚体。另外，个别机构因为尺寸特殊（比如多根平行等长杆），公式会少数，这时要按几何再检查。',
        scene: '2d', view: { x: [-2.2, 5.2], y: [-2.6, 3.3] },
        knobs: [{ type: 'chips', k: 'm', label: '机构', opts: [['2r', '开链 2R'], ['4b', '四杆'], ['sc', '曲柄滑块'], ['5b', '五杆']], val: '4b' }],
        draw(g, s, t) {
          const J = [], Y = s.locked ? 'blue' : 'yellow', bar = (a, b, c, n) => { g.line(...a, ...b, { c, w: 11, a: .85 }); if (n) g.text((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, n, { c: 'white', bold: 1, fs: 13, bg: false }); }, pin = (p, gr) => { if (gr) B.base2(g, p[0], p[1]); J.push(p); }; let n, k, F;
          if (s.m === '2r') { const a = .9 + .5 * Math.sin(t), b = -.8 + .7 * Math.sin(t * 1.7), P = B.fk([a, b], [2, 1.7]); pin(P[0], 1); bar(P[0], P[1], Y, '1'); bar(P[1], P[2], Y, '2'); pin(P[1]); g.dot(...P[2], { r: 6, c: 'red' }); n = 2; k = 2; }
          if (s.m === '4b') { const a = t * 1.2, A = [Math.cos(a), Math.sin(a)], C = meet(A, 3.3, [3.6, 0], 2.4, 1); pin([0, 0], 1); pin([3.6, 0], 1); bar([0, 0], A, Y, '1'); bar(A, C, 'blue', '2'); bar(C, [3.6, 0], 'blue', '3'); pin(A); pin(C); n = 3; k = 4; }
          if (s.m === 'sc') { const a = t * 1.2, A = [Math.cos(a), Math.sin(a)], x = A[0] + Math.sqrt(9 - A[1] ** 2); pin([0, 0], 1); g.line(1.5, -.36, 4.8, -.36, { c: 'gray', w: 3 }); g.line(1.5, .36, 4.8, .36, { c: 'gray', w: 3 }); g.rect(x - .4, -.32, .8, .64, { fill: 'blue', fa: .5, c: 'blue' }); bar([0, 0], A, Y, '1'); bar(A, [x, 0], 'blue', '2'); g.text(x, 0, '3', { c: 'ink', bold: 1, dy: 34 }); pin(A); pin([x, 0]); n = 3; k = 4; }
          if (s.m === '5b') { const a = 2.1 + .4 * Math.sin(t), b = 1.05 + .4 * Math.sin(t * 1.4 + 1), A = [1.5 * Math.cos(a), 1.5 * Math.sin(a)], D = [2.6 + 1.5 * Math.cos(b), 1.5 * Math.sin(b)], C = meet(A, 2.3, D, 2.3, 1); pin([0, 0], 1); pin([2.6, 0], 1); bar([0, 0], A, Y, '1'); bar(A, C, 'blue', '2'); bar(C, D, 'blue', '3'); bar(D, [2.6, 0], Y, '4'); pin(A); pin(D); pin(C); n = 4; k = 5; }
          J.forEach(p => g.dot(...p, { r: 7, c: 'orange', ring: 'white' })); F = 3 * n - 2 * k;
          if (!s.locked) g.text(1.5, -2.2, `F = 3×${n} − 2×${k} = ${F}`, { fs: 20, bold: 1, tag: true }); else g.text(1.5, -2.2, `会动的杆 n = ${n}，关节 g = ${k}`, { fs: 16, bold: 1, tag: true });
        },
        info: s => ({ '2r': '开链：每多一根杆就多一个关节，\\(F\\) = 关节数 = 2', '4b': '一个闭环：4 个铰链只剩 <b>1</b> 个自由度', sc: '滑槽也只留 1 个自由度，和铰链一样算', '5b': '两台电机放在地面上就能控制中间那个点，这是最简单的并联机器人' }[s.m])
      },
      {
        sec: 'B 结构类型', title: '串联、并联、会走的',
        why: ['上一步：开链自由度多，闭环自由度少但更"结实"。', '结构决定了刚度、速度和工作空间，也决定后面哪个运动学问题难算。', '日常：伸直胳膊端水比双手抱住更累｜工业现场：六轴臂搬运和焊接，并联机器人高速分拣和飞行模拟器'],
        q: '机器人按结构分成哪几类？',
        body: '<table><tr><th></th><th>串联 seriell</th><th>并联 parallel</th><th>移动 mobil</th></tr><tr><td>结构</td><td>一条开链</td><td>多条支链闭环</td><td>底座自己会动</td></tr><tr><td>工作空间</td><td>大</td><td>小</td><td>几乎不限</td></tr><tr><td>刚度 / 自重</td><td>低：后面的关节要扛着前面</td><td>高：电机可留在底座</td><td>看车体</td></tr><tr><td>误差</td><td>逐节累加</td><td>不会逐节累加</td><td>会漂，要靠外部定位</td></tr><tr><td>好算的是</td><td>正运动学</td><td>逆运动学</td><td>速度关系</td></tr></table>这门课的主角是<b>刚性串联机器人</b>。',
        bodyS: '一只手伸直了端盘子，是<b>串联</b>：够得远，但越往前越抖。<br>六个人一人举桌子的一角，是<b>并联</b>：稳，力气大，可桌子挪不了多远。<br>背着桌子走路，是<b>移动</b>：哪儿都能去，但走久了就说不准自己到底在哪。<br>切换三种，看"底座到末端"有几条路。',
        one: '串联够得远，并联又硬又快，移动不受地点限制。', next: '同样是串联，关节怎么排，能干的活就不一样吗？',
        note: '人形机器人是混合体：手和腿是串联链，双脚都踩地时又形成闭环，躯干还能在空间里移动。',
        scene: '3d', cam: { target: [0, 0, .6], r: 4.1, th: -1.1, ph: .4 },
        knobs: [{ type: 'chips', k: 'm', label: '类型', opts: [['s', '串联'], ['p', '并联'], ['m', '移动']], val: 'p' }],
        build(w, s) {
          w.ground({ size: 5, step: .5 }); s.g = { s: w.group(), p: w.group(), m: w.group() };
          s.r = B.robot6(w, { in: s.g.s });
          const A = (r, d) => range(6, k => { const a = PI / 3 * Math.floor(k / 2) * 2 + (k % 2 ? 1 : -1) * d; return [r * Math.cos(a), r * Math.sin(a), 0]; }); s.b = A(.85, .28); s.tp = A(.5, .8);
          w.cyl([0, 0, .0], [0, 0, .06], .95, { c: 'gray', in: s.g.p }); s.pl = w.group({ in: s.g.p }); w.cyl([0, 0, -.03], [0, 0, .03], .56, { c: 'red', in: s.pl }); s.o = range(6, () => w.cyl([0, 0, 0], [0, 0, 1], .05, { c: 'orange', in: s.g.p })); s.i = range(6, () => w.cyl([0, 0, 0], [0, 0, 1], .026, { c: 'blue', in: s.g.p }));
          s.car = w.group({ in: s.g.m }); w.box([0, 0, .26], [.8, .5, .2], { c: 'blue', in: s.car }); w.cyl([0, .27, .2], [0, .35, .2], .2, { c: 'ink', in: s.car }); w.cyl([0, -.35, .2], [0, -.27, .2], .2, { c: 'ink', in: s.car }); w.sphere([.32, 0, .07], .07, { c: 'gray', in: s.car }); w.cyl([.15, 0, .36], [.15, 0, .52], .1, { c: 'gray', in: s.car }); w.arrow([.4, 0, .3], [.72, 0, .3], { c: 'red', r: .02, in: s.car }); s.tr = w.line([[0, 0, 0], [0, 0, 0]], { c: 'red', r: .012, in: s.g.m });
          s.lab = w.label('m', '', [0, 0, 1.6], 'dark');
        },
        tick(w, s, t) {
          ['s', 'p', 'm'].forEach(k => s.g[k].show(k === s.m)); s.lab.set({ s: '一条链：6 个关节依次相接', p: '六条腿同时撑着平台', m: '底座自己在走' }[s.m]).at([0, 0, { s: 1.55, p: 1.75, m: 1.1 }[s.m]]);
          s.r.set([.7 * Math.sin(t * .5), 1.2 + .25 * Math.sin(t * .8), .8 + .3 * Math.sin(t * .6), t * .5, .8, t]);
          const T = rt(mul(rotz(.35 * Math.sin(t * .7)), rotx(.22 * Math.sin(t)), roty(.22 * Math.cos(t * .8))), [.18 * Math.sin(t * .6), .15 * Math.cos(t * .9), 1.15 + .15 * Math.sin(t * .8)]); s.pl.set(T); s.tp.forEach((p, k) => { const a = add(s.b[k], [0, 0, .06]), b = pt(T, p), m = LA.lerp(a, b, .55); s.o[k].set(a, m); s.i[k].set(m, b); });
          const a = t * .7, r = .85; s.car.set(rt(rotz(a + PI / 2), [r * Math.cos(a), r * Math.sin(a), 0])); s.tr.set(range(30, i => { const b = a - Math.min(a, 2.6) * i / 29; return [r * Math.cos(b), r * Math.sin(b), .01]; }));
        }
      },
      {
        sec: 'B 结构类型', title: '常见构型和各自的工作空间',
        why: ['上一步：串联机器人是主角，但关节的排法不止一种。', '前 3 个关节的类型决定工作空间的形状，选型时先看它。', '日常：吊车和台灯都能"够东西"，够的范围形状不同｜工业现场：3D 打印机用直角坐标，插电子元件用 SCARA，弧焊用六轴臂'],
        g: { q: 'SCARA 的前两个转动关节，轴线都是竖直的。断电后，这两节手臂会不会往下掉？', o: ['会，两节手臂本身就很沉重', '不会，重力绕不动这两轴', '空手不会，拿重物时会'], a: 1, why: '绕竖直轴转不会改变高度，重力对这两个关节的力矩为 0。所以 SCARA 的水平关节不用扛重量，动得快。' },
        q: '关节怎么排，会带来什么差别？',
        body: '<ul><li><b>直角坐标型</b>（PPP）：三根滑轨互相垂直。工作空间是长方体，三个方向互不影响，最好算。</li><li><b>SCARA</b>（RRPR）：转轴全部竖直。水平方向软、竖直方向硬，工作空间是一段厚圆环。</li><li><b>关节型</b>（6R，Knickarmroboter）：最灵活，工作空间近似一个挖空的球，姿态任意。</li></ul>画面里的小点是随机取关节角、逐个算出来的末端位置，只画出后半边，方便看见内部。',
        bodyS: '三种够东西的办法：<br>• <b>抽屉柜</b>：左右、前后、上下三条滑轨，够得到的地方是个方盒子<br>• <b>折叠灯臂平放在桌上</b>：只在水平面里扫，再上下一点点，像一块厚饼<br>• <b>人的胳膊</b>：上下左右都行，像挖空的皮球<br>点云就是"手到过的地方"，越密说明越多种姿势能到。',
        one: '看前三个关节的类型，就能猜出工作空间的形状。', next: '每个关节是靠什么动起来的？拆开看看。',
        scene: '3d', cam: { target: [0, 0, .55], r: 4.3, th: -1.25, ph: .5 },
        knobs: [{ type: 'chips', k: 'm', label: '构型', opts: [['c', '直角坐标 PPP'], ['s', 'SCARA RRPR'], ['a', '关节型 6R']], val: 's' }],
        build(w, s) {
          w.ground({ size: 4, step: .5 }); s.g = { c: w.group(), s: w.group(), a: w.group() }; const r = LA.rng(7), U = (a, b) => a + (b - a) * r();
          const cl = { c: [], s: [], a: [] }; s.sc = (q) => { const a = q[0], b = q[0] + q[1]; return [.62 * Math.cos(a) + .5 * Math.cos(b), .62 * Math.sin(a) + .5 * Math.sin(b), .75 - q[2]]; };
          while (cl.c.length < 700) { const p = [U(-.8, .8), U(-.6, .6), U(.15, .85)]; if (p[1] > 0) cl.c.push(p); } while (cl.s.length < 900) { const p = s.sc([U(-2.4, 2.4), U(-2.5, 2.5), U(0, .4)]); if (p[1] > 0) cl.s.push(p); } while (cl.a.length < 1100) { const q = [U(-PI, PI), U(-.3, 2.6), U(-.6, 2.4), 0, U(-1.6, 1.6), 0], p = LA.t(B.fk6(q)[6]); if (p[1] > 0 && p[2] > 0) cl.a.push(p); }
          for (const k in cl) w.points(cl[k], { r: .016, c: 'teal', in: s.g[k] });
          w.box([0, -.75, .06], [2, .1, .08], { c: 'gray', in: s.g.c }); s.col = w.group({ in: s.g.c }); w.box([0, 0, .55], [.1, .1, 1.1], { c: 'blue', in: s.col }); s.arm = w.group({ in: s.g.c }); w.box([0, .7, 0], [.08, 1.4, .08], { c: 'orange', in: s.arm }); s.tip = w.sphere([0, 0, 0], .07, { c: 'red', in: s.g.c });
          s.sa = w.arm([I(4), I(4), I(4), I(4)], { r: .075, joints: [1, 2], in: s.g.s }); s.q = w.cyl([0, 0, 0], [0, 0, 1], .03, { c: 'purple', in: s.g.s }); s.rb = B.robot6(w, { in: s.g.a }); s.lab = w.label('n', '', [0, 0, 1.5], 'dark');
        },
        tick(w, s, t) {
          ['c', 's', 'a'].forEach(k => s.g[k].show(k === s.m)); s.lab.set({ c: '长方体', s: '厚圆环', a: '挖空的球（地面以上）' }[s.m]).at([0, .3, { c: 1.2, s: 1.15, a: 1.65 }[s.m]]);
          const x = .7 * Math.sin(t * .6), z = .5 + .3 * Math.sin(t * .9), y = .5 * Math.sin(t * .75); s.col.set(rt(I(3), [x, -.75, 0])); s.arm.set(rt(I(3), [x, y - 1.4, z])); s.tip.at([x, y, z]);
          const q = [1.2 * Math.sin(t * .5), 1.4 * Math.sin(t * .8), .2 + .2 * Math.sin(t)], e = [.62 * Math.cos(q[0]), .62 * Math.sin(q[0]), .75], p = s.sc(q); s.sa.set([I(4), rt(I(3), [0, 0, .75]), rt(I(3), e), rt(I(3), [p[0], p[1], .75])]); s.q.set([p[0], p[1], .95 - q[2] * .5], p);
          s.rb.set([t * .5, 1.1 + .7 * Math.sin(t * .6), .8 + .7 * Math.sin(t * .9), 0, Math.sin(t), t]);
        },
        info: s => ({ c: '3 个 P：换算最简单，占地最大', s: '代号 <b>RRPR</b>：两转、一滑、一转，共 4 个自由度（x、y、z 和绕竖直轴的转角）', a: '代号 <b>6R</b>：位置 3 + 姿态 3，刚好 6 个自由度' }[s.m])
      },
      {
        sec: 'C 关节模块', title: '一个关节里装了什么',
        why: ['上一步把关节当成一个会转的黑盒子。', '考试会问实物部件；第 9 章的驱动动力学也要用到这里的每一件。', '日常：电动牙刷里也有电机、减速机构和开关｜工业现场：协作机器人的关节就是这样一个紧凑模块，坏了整块换'],
        q: '一个关节是靠哪些零件动起来、又停得住的？',
        body: '从电机侧到输出侧依次是：<ul><li><b>编码器</b>（Encoder）：测电机转角</li><li><b>制动器</b>（Haltebremse）：断电时弹簧压紧，防止手臂掉落</li><li><b>伺服电机</b>：定子（Stator）不动，转子（Rotor）带轴转</li><li><b>减速器</b>（Getriebe）：转速除以 \\(i\\)，力矩约乘以 \\(i\\)</li><li><b>力矩传感器</b>：测真正传到连杆上的力矩（协作机器人常有）</li><li><b>输出法兰 + 交叉滚子轴承</b>（Kreuzrollenlager）：接下一根连杆，承受弯矩</li></ul>这类模块常做成<b>空心轴</b>，线缆从中间穿过去。',
        bodyS: '像一辆自行车的传动：<br>• <b>脚</b>是电机，转得快但力气有限<br>• <b>链条和大飞轮</b>是减速器，转得慢了，力气大了<br>• <b>码表</b>是编码器，数转了多少<br>• <b>手刹</b>是制动器，停下就捏住<br>把旋钮拖到最右边，零件会沿着轴一件件排开，从左到右就是力气传递的顺序。',
        one: '电机出转速，减速器换力矩，传感器回报，制动器兜底。', next: '最神秘的是减速器：这么小的盒子，怎么做到 100:1？',
        mis: '制动器负责正常运动时减速——减速由电机完成，保持制动器只在断电或急停时把关节抱死。',
        note: '不同厂家的排列顺序不一样，画面是一种常见的排法。有的机型没有力矩传感器，有的在输出侧还装第二个编码器。',
        scene: '3d', cam: { target: [0, 0, 0], r: 3.7, th: -1.05, ph: .42 },
        knobs: [{ k: 'x', label: '拆开', min: 0, max: 1, step: .01, val: .85, fmt: v => Math.round(v * 100) + '%' }, { type: 'chips', k: 'h', label: '高亮', opts: [['all', '全部'], ['drive', '出力的'], ['sense', '测量的'], ['safe', '安全的']], val: 'all' }],
        build(w, s) {
          const RX = roty(PI / 2); s.RX = RX; s.parts = [['编码器', 'green', 'sense', g => { B.ring(w, g, .1, .34, .03, 0, { c: 'green' }); B.ring(w, g, .1, .16, .1, 0, { c: 'gray' }); }], ['制动器', 'red', 'safe', g => { B.ring(w, g, .12, .38, .1, 0, { c: 'red' }); B.ring(w, g, .1, .3, .03, .085, { c: 'gray' }); }], ['定子', 'gray', 'drive', g => { B.ring(w, g, .36, .5, .3, 0, { c: 'gray' }); range(12, i => { const a = i * PI / 6; w.box([.37 * Math.cos(a), .37 * Math.sin(a), 0], [.07, .07, .26], { c: 'orange', in: g, T: rt(rotz(a), [.36 * Math.cos(a), .36 * Math.sin(a), 0]) }); }); }], ['转子（空心轴）', 'blue', 'drive', g => { B.ring(w, g, .23, .31, .28, 0, { c: 'blue' }); B.ring(w, g, .1, .23, .06, 0, { c: 'blue' }); B.ring(w, g, .1, .14, .55, 0, { c: 'sky' }); }], ['波发生器', 'gold', 'drive', g => { const e = w.group({ in: g }); e.set([[1.06, 0, 0, 0], [0, .94, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]); B.ring(w, e, .1, .3, .08, 0, { c: 'yellow' }); }], ['柔轮', 'purple', 'drive', g => { B.ring(w, g, .335, .36, .22, 0, { c: 'purple' }); B.ring(w, g, .14, .36, .02, .11, { c: 'purple' }); }], ['刚轮', 'gray', 'drive', g => B.ring(w, g, .375, .52, .1, 0, { c: 'gray' })], ['力矩传感器', 'green', 'sense', g => { B.ring(w, g, .42, .52, .05, 0, { c: 'teal' }); B.ring(w, g, .12, .2, .05, 0, { c: 'teal' }); range(4, i => w.box([0, 0, 0], [.24, .06, .05], { c: 'teal', in: g, T: rt(rotz(i * PI / 2), [.31 * Math.cos(i * PI / 2), .31 * Math.sin(i * PI / 2), 0]) })); }], ['输出法兰', 'blue', 'drive', g => { B.ring(w, g, .1, .46, .08, 0, { c: 'blue' }); range(8, i => w.cyl([.36 * Math.cos(i * PI / 4), .36 * Math.sin(i * PI / 4), .04], [.36 * Math.cos(i * PI / 4), .36 * Math.sin(i * PI / 4), .07], .025, { c: 'ink', in: g })); }]].map(([n, c, k, f], i) => { const g = w.group(); f(g); return { g, k, lab: w.label('p' + i, n, [0, 0, 0], ({ red: 'red', green: 'green', blue: 'blue', gold: 'gold' })[c] || ''), }; });
          s.x0 = [-.42, -.33, -.12, -.12, .16, .19, .2, .33, .42]; s.x1 = [-1.75, -1.4, -.95, -.42, .02, .34, .74, 1.12, 1.5]; s.ax = w.cyl([-2.1, 0, 0], [1.9, 0, 0], .008, { c: 'gold' }); s.cable = w.line(range(9, i => [-2 + i * .47, 0, 0]), { c: 'ink', r: .02 });
        },
        tick(w, s, t) { s.parts.forEach((p, i) => { const x = LA.lerp(s.x0[i], s.x1[i], s.x), spin = [0, 3, 4].includes(i) ? t * 3 : [5, 7, 8].includes(i) ? -t * .06 : 0; p.g.set(rt(mul(s.RX, rotz(spin)), [x, 0, 0])); const on = s.h === 'all' || s.h === p.k; if (p.on !== on) { p.g.op(on ? 1 : .12); p.on = on; } p.lab.at([x, 0, (i % 2 ? .62 : .8)]).show(on && s.x > .35); }); },
        info: s => ({ all: '从左到右：转得快的一侧 → 转得慢但有力的一侧', drive: '出力链条：定子推转子 → 波发生器 → 柔轮（刚轮固定）→ 法兰', sense: '编码器测<b>转角</b>，力矩传感器测<b>力</b>：一个在减速器前，一个在减速器后', safe: '制动器靠弹簧抱紧、通电才松开，所以停电时自动刹住' }[s.h])
      },
      {
        sec: 'C 关节模块', title: '谐波减速器：差两个齿能做什么',
        why: ['上一步：电机转得快、力矩小，和关节的需要正好相反。', '谐波减速器一级就能做到几十到一百多，而且几乎没有背隙。', '日常：把橡皮筋圈撑成椭圆，再转动撑它的手指｜工业现场：轻型机械臂和手腕关节最常见的减速器'],
        g: { q: '柔轮比刚轮少 2 个齿。波发生器（输入）转整整一圈，柔轮会怎样？', o: ['跟着波发生器同样转一圈', '反方向错开 2 个齿', '同方向错开 2 个齿'], a: 1, why: '转一圈时柔轮的齿和刚轮的齿一一啮合走过一遍，刚轮多 2 个齿，所以柔轮反方向错开 2 个齿。' },
        q: '这么小的减速器，速比怎么能这么大？',
        body: '三个零件：<ul><li><b>波发生器</b>（金）：椭圆凸轮，接电机</li><li><b>柔轮</b>（蓝）：薄壁外齿圈，齿数 \\(z_F\\)，被撑成椭圆，只在长轴两端啮合</li><li><b>刚轮</b>（灰）：内齿圈，齿数 \\(z_C=z_F+2\\)，固定</li></ul>输入转一圈，柔轮反转 \\(z_C-z_F\\) 个齿：\\[i=\\frac{z_F}{z_C-z_F}\\]画面里 \\(z_F=30\\)、\\(z_C=32\\)，\\(i=15\\)，方向相反。',
        bodyS: '把一圈软皮筋套在两根手指上，撑成<b>椭圆</b>，外面再套一个硬圈。手指转一圈，皮筋上的每个点都和硬圈碰过一遍，但皮筋比硬圈<b>短一点点</b>，所以转完一圈，它悄悄往回错了一小步。<br>盯住蓝色圈上的<b>红点</b>：金色椭圆转了一大圈，红点只挪了一点。',
        one: '少两个齿，输入一圈只错开两齿：i = 柔轮齿数 ÷ 齿数差。', next: '谐波怕冲击。底部那几个扛重活的关节用什么？',
        ex: { q: '柔轮 160 齿，刚轮 162 齿，刚轮固定。电机 3000 r/min、力矩 0.5 N·m，效率 80%。输出转速和力矩多大？', s: ['\\(i=\\dfrac{160}{162-160}=80\\)', '转速：\\(3000/80=37.5\\ \\mathrm{r/min}\\)，方向与电机相反', '力矩：\\(0.5\\times80\\times0.8=32\\ \\mathrm{N\\,m}\\)'], a: '37.5 r/min，32 N·m，反向' },
        note: '画面为了看清楚，把齿画大、变形也放大了；齿形只是示意。真实柔轮的变形量很小，也正因为它是弹性件，关节会带一点柔性（第 9 章）。',
        scene: '2d', view: { x: [-1.5, 1.5], y: [-1.27, 1.27] },
        knobs: [{ k: 'v', label: '转速', min: 0, max: 3, step: .1, val: 1, fmt: v => fmt(v, 1) + '×' }],
        init(s) { s.ph = 0; },
        draw(g, s, t, dt) {
          if (!s.locked) s.ph += dt * s.v * 1.2; const zF = 30, zC = 32, w0 = 1 / 16, ph = s.ph, thF = -ph * 2 / zF, rC = 1 + w0, pF = 2 * PI / zF, pC = 2 * PI / zC;
          const F = (psi, off) => { const u = psi + thF - ph, a = psi + thF - w0 / 2 * Math.sin(2 * u), r = 1 + w0 * Math.cos(2 * u) + off; return [r * Math.cos(a), r * Math.sin(a)]; }, C = (a, r) => [r * Math.cos(a), r * Math.sin(a)];
          g.circle(0, 0, 1.24, { fill: 'gray', fa: .55, c: 'gray', w: 2 }); const cs = []; for (let k = 0; k < zC; k++) [[-.18, .04], [.18, .04], [.36, -.04], [.64, -.04]].forEach(([f, o]) => cs.push(C((k + f) * pC, rC + o))); g.poly(cs, { fill: 'bg', c: 'gray', w: 1.5 });
          const fl = []; for (let k = 0; k < zF; k++) [[-.36, -.04], [-.14, .032], [.14, .032], [.36, -.04]].forEach(([f, o]) => fl.push(F((k + f) * pF, o))); g.poly(fl, { fill: 'blue', fa: .55, c: 'blue', w: 1.5 }); g.poly(range(90, i => F(i * 2 * PI / 90, -.11)), { fill: 'bg', c: 'blue', w: 1.5 });
          g.poly(range(90, i => { const a = i * 2 * PI / 90, r = .87 + w0 * 1.02 * Math.cos(2 * a); return [r * Math.cos(a + ph), r * Math.sin(a + ph)]; }), { fill: 'yellow', fa: .45, c: 'gold', w: 2 });
          g.line(-.9 * Math.cos(ph), -.9 * Math.sin(ph), .9 * Math.cos(ph), .9 * Math.sin(ph), { c: 'gold', dash: true }); g.circle(0, 0, .16, { fill: 'panel', c: 'ink' }); g.arrow(0, 0, .62 * Math.cos(ph), .62 * Math.sin(ph), { c: 'gold', w: 4 }); const m = F(0, -.05); g.dot(m[0], m[1], { r: 8, c: 'red', ring: 'white' }); g.arc(0, 0, .74, 0, thF % (2 * PI), { c: 'red', w: 3 });
          g.text(0, -.36, '波发生器', { c: 'gold', bold: 1, bg: false }); g.text(1.05, 1.02, '刚轮（固定）', { c: 'mut', bold: 1 }); g.text(-1.08, 1.02, '柔轮（输出）', { c: 'blue', bold: 1 }); g.line(-.95, .95, -.74, .74, { c: 'blue', w: 1.2 }); g.line(.98, .95, .84, .84, { c: 'mut', w: 1.2 });
        },
        info: s => `输入转了 <b>${fmt((s.ph || 0) / 2 / PI, 2)}</b> 圈，柔轮转了 <b class="no">${fmt(-(s.ph || 0) / 2 / PI / 15, 3)}</b> 圈（负号 = 反向，\\(i=15\\)）`
      },
      {
        sec: 'C 关节模块', title: 'RV 减速器：滚一圈，退一齿',
        why: ['上一步：谐波靠薄壁变形，受不了大冲击，刚度也有限。', 'RV 减速器的力同时由很多根针齿分担，又硬又扛冲击。', '日常：硬币贴着瓶盖内壁滚一圈，自己会转过一个小角度｜工业现场：大型搬运机器人的底座、肩、肘常用 RV，手腕常用谐波'],
        q: '扛重活的关节换用什么减速器？',
        body: '核心是一片<b>摆线盘</b>（Zykloidscheibe）：外圈有 \\(n\\) 个瓣，外壳上排着 \\(n+1\\) 根针齿。偏心轴带着盘贴着针齿滚，偏心轴转一圈，盘反转一个瓣：\\[i=n\\]RV 减速器在前面再加一级行星齿轮，两级相乘得到很大的速比。<table><tr><th></th><th>谐波</th><th>RV</th><th>行星</th></tr><tr><td>背隙</td><td>极小</td><td>很小</td><td>较大</td></tr><tr><td>刚度 / 抗冲击</td><td>较低</td><td>高</td><td>中</td></tr><tr><td>体积重量</td><td>小而轻</td><td>大而重</td><td>中</td></tr></table>',
        bodyS: '拿一枚硬币，贴着一个稍大的瓶盖<b>内壁</b>滚。滚完一圈回到原处，硬币上的头像却歪了一点点。<br>画面里的蓝盘就是硬币，周围的灰圆点是内壁。<b>每一个灰点都一直贴着盘边</b>，力气分给了一大圈点，所以特别扛得住。盯住红点，看它一圈只退一格。',
        one: '摆线盘比针齿少一瓣，偏心轴一圈只退一瓣，受力点多所以硬。', next: '东西转起来了，怎么知道它转到了哪里？',
        note: '真机里通常有两片相差 180° 的摆线盘，用来抵消偏心带来的振动；输出由盘上的孔和销轴带出，这里没画。',
        scene: '2d', view: { x: [-1.5, 1.5], y: [-1.27, 1.27] },
        knobs: [{ k: 'n', label: '盘的瓣数 n', min: 6, max: 20, step: 1, val: 11 }, { k: 'v', label: '转速', min: 0, max: 3, step: .1, val: 1, fmt: v => fmt(v, 1) + '×' }],
        init(s) { s.ph = 0; },
        draw(g, s, t, dt) {
          s.ph += dt * s.v * 1.5; const N = s.n + 1, E = .62 / N, Rr = Math.min(.09, 1.15 / N), b = s.ph, a = -b / s.n, prof = B.memo(s, 'pf', [N], () => range(48 * N, k => { const u = k / (48 * N) * 2 * PI, psi = Math.atan2(Math.sin((1 - N) * u), 1 / (E * N) - Math.cos((1 - N) * u)); return [Math.cos(u) - Rr * Math.cos(u + psi) - E * Math.cos(N * u), -Math.sin(u) + Rr * Math.sin(u + psi) + E * Math.sin(N * u)]; })), c = [E * Math.cos(b), E * Math.sin(b)], R2 = rot2(a), tr = p => add(mul(R2, p), c);
          g.circle(0, 0, 1.2, { c: 'gray', w: 8, a: .5 }); g.poly(prof.map(tr), { fill: 'blue', fa: .35, c: 'blue', w: 2.5 }); range(N, i => g.dot(Math.cos(2 * PI * i / N), Math.sin(2 * PI * i / N), { r: Rr * g.unit, c: 'gray', ring: 'ink', w: 1.2 }));
          g.circle(...c, .3, { fill: 'yellow', fa: .5, c: 'gold' }); g.circle(0, 0, .14, { fill: 'panel', c: 'ink' }); g.arrow(0, 0, .27 * Math.cos(b), .27 * Math.sin(b), { c: 'gold', w: 4 }); const m = tr([.78, 0]); g.dot(...m, { r: 8, c: 'red', ring: 'white' }); g.line(...tr([.36, 0]), ...tr([.7, 0]), { c: 'red', w: 2.5 });
          g.text(0, -.42, '偏心轴（输入）', { c: 'gold', bold: 1 }); g.text(-1.12, 1.08, '针齿壳（固定）', { c: 'mut', bold: 1 }); g.text(0, .6, '摆线盘（输出）', { c: 'blue', bold: 1 });
        },
        info: s => `偏心轴转了 <b>${fmt((s.ph || 0) / 2 / PI, 2)}</b> 圈，盘转了 <b class="no">${fmt(-(s.ph || 0) / 2 / PI / s.n, 3)}</b> 圈；针齿 ${s.n + 1} 根，\\(i=${s.n}\\)`
      },
      {
        sec: 'D 传感与末端', title: '编码器：把转角变成一格一格的数',
        why: ['上一步减速器把力送出去了，但控制器还不知道转到了哪。', '角度是所有后面公式的输入：正运动学、动力学、控制全靠它。', '日常：鼠标滚轮的"咔哒"就是一格格数｜工业现场：绝对式编码器让机器人一开机就知道自己的姿势，不用先回零'],
        g: { q: '编码器装在<b>电机轴</b>上，减速比 100。对输出端来说，角度分辨率会怎样？', o: ['变差 100 倍', '保持原样不变', '变细 100 倍'], a: 2, why: '输出转 1 格，电机要转 100 格，所以同一个编码器在输出端的分辨率细了 100 倍。代价是看不见减速器的变形。' },
        q: '怎么知道关节转到了哪里？',
        body: '<b>增量式</b>编码器：盘上有 \\(N\\) 条刻线，两个光电头 A、B 错开四分之一格。每个刻线周期里 A、B 一共翻转 4 次，所以一圈能数 \\(4N\\) 步；谁先翻转还能判断转向。<br>装在电机侧、减速比 \\(i\\) 时，输出端的分辨率是\\[\\Delta q=\\frac{360^\\circ}{4\\,N\\,i}\\]<b>绝对式</b>编码器给每个角度一个独特的编码，断电重启也知道位置。',
        bodyS: '骑车时辐条一根根扫过你的手指，数一数就知道轮子转了多少，这是<b>增量式</b>。可你要是中途走神，就再也说不准了。<br><b>绝对式</b>像轮子上每个角度都贴了不同的门牌号，睁眼一看就知道在哪。<br>画面里两只"眼睛" A 和 B 稍微错开：正转时 A 先亮，反转时 B 先亮，于是连方向也知道了。',
        one: '一圈数 4N 步；装在电机侧，再除以减速比。', next: '角度知道了。那关节用了多大的力？',
        ex: { q: '电机侧编码器 1000 线，四倍频，减速比 100。输出端的角度分辨率多大？手臂伸出 1 m，末端对应多少？', s: ['电机一圈 \\(4\\times1000=4000\\) 步', '输出一圈 \\(4000\\times100=400\\,000\\) 步', '\\(\\Delta q=360^\\circ/400\\,000=0.0009^\\circ=1.57\\times10^{-5}\\ \\mathrm{rad}\\)', '末端：\\(1\\ \\mathrm m\\times1.57\\times10^{-5}=0.016\\ \\mathrm{mm}\\)'], a: '约 0.0009°，末端约 0.016 mm' },
        mis: '分辨率高就等于定位准——电机侧编码器看不到减速器的变形和背隙，末端真实误差通常比分辨率大得多。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'a', label: '转角', min: -90, max: 90, step: .5, val: 40, fmt: v => fmt(v, 1) + '°' }],
        draw(g, s, t) {
          const N = 12, a = rad(s.a) * seg(t, 0, 2.5), cx = 2.7, cy = 4.4, r = 2.2, p = 2 * PI / N; s.now = a; g.circle(cx, cy, r, { fill: 'panel', c: 'ink' }); range(N, i => { const b = a + i * p; g.poly([[1.45, b], [2.05, b], [2.05, b + p / 2], [1.45, b + p / 2]].map(([q, u]) => [cx + q * Math.cos(u), cy + q * Math.sin(u)]), { fill: i ? 'ink' : 'red', fa: .8, c: null }); }); g.circle(cx, cy, .4, { fill: 'gray', c: 'ink' }); g.arrow(cx, cy, cx + 1.3 * Math.cos(a), cy + 1.3 * Math.sin(a), { c: 'red', w: 3 });
          const on = u => { const v = (((u - a) % p) + p) % p; return v < p / 2; }, ua = p * .01 + PI / 2, ub = ua + p / 4 + p, sa = on(ua), sb = on(ub); [['A', ua, sa, 'blue'], ['B', ub, sb, 'green']].forEach(([n, u, v, c]) => { const x = cx + 1.75 * Math.cos(u), y = cy + 1.75 * Math.sin(u); g.dot(x, y, { r: 8, c: v ? c : 'white', ring: c, w: 3 }); g.line(x, y, cx + 2.5 * Math.cos(u), cy + 2.5 * Math.sin(u), { c, w: 2 }); g.text(cx + 2.72 * Math.cos(u), cy + 2.72 * Math.sin(u), n, { c, bold: 1, fs: 16 }); });
          const sq = (off) => { const P = []; for (let k = 0; k <= 360; k++) { const x = -PI / 2 + PI * k / 360, v = (((off - x) % p) + p) % p < p / 2; P.push([LA.deg(x), v ? 1 : 0]); } return P; }, pl = g.panel(.56, .12, 1, .72, { title: '光电头信号随转角', x: [-90, 90], y: [-.3, 3.1], pad: { b: 26, l: 24 } }); pl.path(sq(ua).map(q => [q[0], q[1] + 1.8]), { c: 'blue', w: 2.5 }); pl.path(sq(ub).map(q => [q[0], q[1] + .2]), { c: 'green', w: 2.5 }); pl.line(LA.deg(a), -.2, LA.deg(a), 3, { c: 'gold', w: 2 }); pl.text(-90, 2.3, 'A', { c: 'blue', bold: 1, dx: -12 }); pl.text(-90, .7, 'B', { c: 'green', bold: 1, dx: -12 }); [-90, 0, 90].forEach(v => pl.text(v, -.3, v + '°', { fs: 12, dy: 13, c: 'mut', bg: false }));
          s.cnt = Math.floor(LA.deg(a) / (360 / N / 4) + 1e-6); g.text(2.7, 1.3, `计数 ${s.cnt}`, { fs: 20, bold: 1, tag: true });
        },
        info: s => `演示盘 \\(N=12\\) 线，一步 = 360°/48 = 7.5°。计数 <b>${s.cnt || 0}</b> → 估计转角 <b>${fmt((s.cnt || 0) * 7.5, 1)}°</b>，真实 ${fmt(LA.deg(s.now || 0), 1)}°`
      },
      {
        sec: 'D 传感与末端', title: '力矩传感器：看它扭弯了多少',
        why: ['上一步只知道转角。碰到人、拧螺丝时，还得知道力。', '有了力矩测量，才能做第 14 章的力控制和阻抗控制。', '日常：弹簧秤看拉长多少就知道多重｜工业现场：协作机器人靠关节力矩发现碰撞并停下'],
        q: '怎么知道关节正在用多大的力？',
        body: '力矩传感器是一个<b>故意做得有一点弹性</b>的轮辐：外圈接减速器，内圈接连杆，中间几根辐条。力矩 \\(\\tau\\) 让内外圈相对扭转 \\(\\varphi\\)：\\[\\tau=k\\,\\varphi\\]辐条弯曲时一侧拉长、一侧压短，贴在上面的<b>应变片</b>（DMS）电阻跟着变，接成电桥就得到电压。四片一起用，温度引起的变化会互相抵消。<br>另一种办法是装在手腕上的<b>六维力传感器</b>，一次测 3 个力和 3 个力矩。',
        bodyS: '用尺子压桌子：尺子越弯，说明你压得越重。只要量出<b>弯了多少</b>，就知道<b>用了多大力</b>。<br>画面里四根辐条就是四把小尺子。加大力矩，它们一起弯，<b class="no">红色</b>那面被拉长，<b style="color:#1f5fe0">蓝色</b>那面被压短。上面贴的小片子就是用来感受拉长和压短的。',
        one: '力矩 = 刚度 × 扭转角；应变片负责把变形读出来。', next: '力和角度都能测了。最前面那只"手"怎么选？',
        ex: { q: '传感器刚度 \\(k=20\\,000\\ \\mathrm{N\\,m/rad}\\)，测到扭转 0.002 rad。力矩多大？电机侧和连杆侧角度差多少度？', s: ['\\(\\tau=20\\,000\\times0.002=40\\ \\mathrm{N\\,m}\\)', '\\(0.002\\ \\mathrm{rad}=0.115^\\circ\\)'], a: '40 N·m；两侧差 0.115°，手臂伸 1 m 时末端差 2 mm' },
        note: '画面里的变形放大了很多倍。真实的扭转角只有千分之几弧度。',
        scene: '2d', view: { x: [-1.6, 1.6], y: [-1.35, 1.35] },
        knobs: [{ k: 'M', label: '力矩 \\(\\tau\\)', min: -60, max: 60, step: 1, val: 40, unit: ' N·m' }],
        draw(g, s, t) {
          const f = s.M / 20000, a = f * 110 * seg(t, 0, 1.5), Ri = .42, Ro = 1; g.circle(0, 0, 1.15, { fill: 'gray', fa: .5, c: 'gray', w: 2 }); g.circle(0, 0, Ro, { fill: 'bg', c: 'gray', w: 2 });
          range(4, i => { const b = i * PI / 2, P = range(21, k => { const u = k / 20, q = b + a * (1 - u * u * (3 - 2 * u)), r = Ri + (Ro - Ri) * u; return [r, q]; }), W = .075, side = sg => P.map(([r, q]) => [r * Math.cos(q) - sg * W * Math.sin(q), r * Math.sin(q) + sg * W * Math.cos(q)]); g.poly([...side(1), ...side(-1).reverse()], { fill: 'teal', fa: .55, c: 'teal', w: 1.5 }); const k = clamp(Math.abs(s.M) / 60, 0, 1); [1, -1].forEach(sg => { const A = side(sg).slice(15, 21), ten = sg * s.M < 0; g.path(A, { c: s.M === 0 ? 'mut' : ten ? 'red' : 'blue', w: 4 + 4 * k }); }); });
          g.circle(0, 0, Ri, { fill: 'blue', fa: .4, c: 'blue', w: 2.5 }); g.line(0, 0, Ri * Math.cos(a + PI / 4), Ri * Math.sin(a + PI / 4), { c: 'blue', w: 3 }); g.line(0, 0, 1.15 * Math.cos(PI / 4), 1.15 * Math.sin(PI / 4), { c: 'gray', dash: true }); if (Math.abs(a) > .02) g.arc(0, 0, .3, PI / 4, PI / 4 + a, { c: 'gold', wedge: true, w: 3, label: 'φ', lo: 12 });
          if (s.M) g.arc(0, 0, .62, -PI * .62, -PI * .62 + Math.sign(s.M) * (.3 + .9 * Math.abs(s.M) / 60), { c: 'orange', w: 4, head: 1 });
          g.text(0, -1.24, '外圈：接减速器', { c: 'mut', bold: 1 }); g.text(0, 0, '内圈：接连杆', { c: 'blue', bold: 1, dy: 24, fs: 12.5 }); g.text(1.22, .95, '应变片\n红 = 拉长\n蓝 = 压短', { fs: 13, bold: 1 });
        },
        info: s => `\\(\\varphi=\\tau/k=${s.M}/20000=${(s.M / 20000).toFixed(4)}\\ \\mathrm{rad}\\)（画面里放大了约 110 倍）`
      },
      {
        sec: 'D 传感与末端', title: '末端执行器：夹多紧才不会掉',
        why: ['前面的零件都是为了把末端送到位，真正干活的是末端。', '末端的重量和夹紧力直接进入后面的动力学计算。', '日常：捏玻璃杯，太松会滑、太紧会碎｜工业现场：玻璃板用真空吸盘，毛坯件用平行夹爪，车身焊接换成焊钳'],
        q: '夹爪要用多大的力才夹得住？',
        body: '常见末端执行器：平行<b>夹爪</b>（Greifer）、真空<b>吸盘</b>（Sauger）、磁吸盘、焊枪、多指手。<br>平行夹爪靠<b>摩擦</b>托住工件。两个手指各给正压力 \\(F_N\\)，每面最多提供 \\(\\mu F_N\\) 的摩擦力。工件质量 \\(m\\)，手以加速度 \\(a\\) 向上提，不打滑的条件是\\[2\\,\\mu\\,F_N\\ \\ge\\ m\\,(g+a)\\]实际再乘安全系数。调一调三个旋钮，让方块掉下来看看。',
        bodyS: '用两根手指捏住一本书的两面，书不掉，全靠<b>摩擦</b>。捏得松、手上有油、突然往上一提，书就溜走。<br>画面里绿色箭头是手指能给的摩擦力，红色箭头是书往下坠的力。<b>绿的总和小于红的</b>，书就开始滑。',
        one: '两面摩擦力之和要大于 m(g+a)。', next: '零件都认识了。下一章开始把它们变成数学：先说清楚"在哪里、朝哪边"。',
        ex: { q: '工件 2 kg，摩擦系数 0.3，机械臂向上最大加速度 5 m/s²，安全系数 2。每个手指至少多大正压力？', s: ['需要的摩擦力：\\(2\\times(9.81+5)=29.62\\ \\mathrm N\\)', '\\(F_N\\ge\\dfrac{29.62}{2\\times0.3}=49.4\\ \\mathrm N\\)', '乘安全系数 2：\\(98.7\\ \\mathrm N\\)'], a: '约 99 N' },
        mis: '加速度向下时更容易掉——向下加速时 \\(a<0\\)，需要的摩擦力反而变小；最危险的是向上起步和向下急停。',
        scene: '2d', view: { x: [-3, 3], y: [-2.6, 2.4] },
        knobs: [{ k: 'F', label: '\\(F_N\\)', min: 10, max: 100, step: 1, val: 60, unit: ' N' }, { k: 'mu', label: '\\(\\mu\\)', min: .1, max: .8, step: .05, val: .3 }, { k: 'a', label: '向上加速度', min: 0, max: 10, step: .5, val: 5, unit: ' m/s²' }],
        draw(g, s, t) {
          const m = 2, need = m * (9.81 + s.a), have = 2 * s.mu * s.F, slip = have < need, rel = slip ? (need - have) / m : 0, u = t % 3, y = slip ? -Math.min(3.2, .5 * rel * .35 * u * u) : 0; s.r = { need, have, slip };
          const vib = .04 * Math.sin(t * 9) * (s.a / 10); g.rect(-1.9, 1.35 + vib, 3.8, .5, { fill: 'gray', fa: .7, c: 'gray' }); [-1, 1].forEach(d => { g.rect(d > 0 ? .78 : -1.12, -.75 + vib, .34, 2.15, { fill: 'ink', fa: .75, c: 'ink' }); g.arrow(d * 2.2, .1 + vib, d * 1.16, .1 + vib, { c: 'orange', w: 3 + s.F / 25 }); g.text(d * 2.25, .1 + vib, 'F_N', { c: 'orange', bold: 1, dy: -18 }); });
          g.rect(-.78, -.55 + y + vib, 1.56, 1.1, { fill: 'gold', fa: .45, c: 'gold', w: 2.5, a: y < -3 ? .2 : 1 }); g.text(0, y + vib, '2 kg', { bold: 1, bg: false, dy: -8 });
          const k = .022; g.arrow(0, -.55 + y, 0, -.55 + y - need * k * 1.4, { c: 'red', w: 5 }); if (y > -1.4) { g.text(0, -.55 + y - need * k * 1.4, `m(g+a) = ${fmt(need, 1)} N`, { c: 'red', bold: 1, dy: 16 }); const f = Math.min(have, need) / 2; [-1, 1].forEach(d => g.arrow(d * .62, -.1 + y, d * .62, -.1 + y + f * k * 1.4, { c: 'green', w: 5 })); }
          g.text(0, 2.15, slip ? '打滑了' : '夹住了', { c: slip ? 'red' : 'green', bold: 1, fs: 20 });
        },
        info: s => s.r ? `最多能给的摩擦力 \\(2\\mu F_N\\) = <b class="ok">${fmt(s.r.have, 1)} N</b>，需要 <b class="no">${fmt(s.r.need, 1)} N</b> → ${s.r.slip ? '不够' : '够'}` : ''
      }
    ],
    quiz: [
      { q: '平面机构有 5 根会动的杆、7 个转动关节，自由度是多少？', o: ['5', '3', '1', '2'], a: 2, e: '\\(F=3\\times5-2\\times7=1\\)。会动的杆不含地面。' },
      { q: '哪一条是并联机器人相对串联机器人的典型优点？', o: ['工作空间更大', '刚度高、运动部件轻', '正运动学更容易算', '末端能达到的姿态更多'], a: 1, e: '多条支链一起撑着，电机可以留在底座上，所以又硬又轻。代价是工作空间小、正运动学难算（逆运动学反而容易）。' },
      { q: '谐波减速器：刚轮 202 齿固定，柔轮 200 齿输出。减速比和转向是？', o: ['100，与输入反向', '101，与输入同向', '2，与输入反向', '200，与输入同向'], a: 0, e: '\\(i=z_F/(z_C-z_F)=200/2=100\\)。刚轮固定、柔轮输出时方向与波发生器相反。' },
      { q: '断电后机械臂不往下掉，主要靠哪个零件？', o: ['高分辨率的编码器', '谐波减速器的柔轮', '伺服电机里的定子', '弹簧压紧的制动器'], a: 3, e: '保持制动器通电松开、断电压紧。电机断电后不再出力，减速器也不一定能自锁。' },
      { q: '编码器只装在电机侧，下面哪种误差它<b>看不到</b>？', o: ['电机转过头了一格', '电机转速忽快忽慢', '减速器的弹性扭转', '电机突然反向转动'], a: 2, e: '减速器的变形发生在编码器之后，电机侧读数不受影响，所以末端已经偏了，控制器却不知道。' },
      { q: 'SCARA 的结构代号 RRPR 说明它有几个自由度，末端缺什么能力？', o: ['4 个，不能倾斜末端', '3 个，不能上下移动', '4 个，不能绕竖直轴转', '6 个，什么都不缺'], a: 0, e: '4 个关节给 x、y、z 和绕竖直轴的转角。它没有绕水平轴转动的关节，所以末端始终竖直。' }
    ],
    drills: [
      { q: '六足平台（Stewart 平台）：上平台会动；每条腿由上、下两段组成，中间是移动关节，下端用万向节（2 个转动自由度）接底座，上端用球铰（3 个）接平台。共 6 条腿。求自由度。', en: R`A hexapod (Stewart platform) has a moving upper platform. Each leg consists of a lower and an upper section connected by a prismatic joint; the lower end is attached to the base by a universal joint (2 rotational degrees of freedom) and the upper end to the platform by a spherical joint (3). There are 6 legs. Determine the number of degrees of freedom.`, de: R`Eine Hexapod-Plattform (Stewart-Plattform) hat eine bewegliche obere Plattform. Jedes Bein besteht aus einem unteren und einem oberen Teil, die durch ein Schubgelenk verbunden sind; unten ist es über ein Kardangelenk (2 rotatorische Freiheitsgrade) an der Basis, oben über ein Kugelgelenk (3) an der Plattform befestigt. Es sind 6 Beine. Bestimmen Sie die Anzahl der Freiheitsgrade.`, s: ['会动的刚体：平台 1 个 + 每条腿 2 段 × 6 = 13，自由时 \\(6\\times13=78\\)', '每条腿的关节拿走：移动关节 5 个、万向节 4 个、球铰 3 个，共 12 个', '6 条腿共拿走 \\(6\\times12=72\\) 个', '\\(F=78-72=6\\)'], a: '6 个自由度，正好用 6 个移动关节驱动' },
      { q: '关节要求：输出转速 30 r/min、输出力矩 60 N·m。电机额定 3000 r/min。选减速比，并求电机力矩（效率 75%）。若用谐波减速器、齿数差 2，柔轮要多少齿？', en: R`A joint is required to deliver an output speed of 30 r/min and an output torque of 60 N·m. The motor is rated at 3000 r/min. Choose the gear ratio and compute the motor torque (efficiency 75%). If a harmonic drive with a tooth difference of 2 is used, how many teeth must the flexspline have?`, de: R`An einem Gelenk werden eine Abtriebsdrehzahl von 30 min⁻¹ und ein Abtriebsmoment von 60 N·m gefordert. Die Nenndrehzahl des Motors beträgt 3000 min⁻¹. Wählen Sie die Getriebeübersetzung und berechnen Sie das Motormoment (Wirkungsgrad 75 %). Wie viele Zähne muss der Flexspline haben, wenn ein Wellgetriebe mit einer Zähnezahldifferenz von 2 verwendet wird?`, s: ['\\(i=3000/30=100\\)', '电机力矩：\\(\\tau_m=\\dfrac{60}{100\\times0.75}=0.8\\ \\mathrm{N\\,m}\\)', '\\(z_F=i\\,(z_C-z_F)=100\\times2=200\\)'], a: 'i = 100，电机力矩 0.8 N·m，柔轮 200 齿、刚轮 202 齿' },
      { q: '（概念）看到一台机器人：底座能沿地面导轨滑动，上面是一台 6R 机械臂。写出结构代号、自由度，并说明它相对"末端位姿"这个任务有什么特点。', en: R`(Conceptual) You see the following robot: a 6R robot arm mounted on a base that can slide along a floor rail. State the structure code and the number of degrees of freedom, and describe its particular property with respect to the task "end-effector pose".`, de: R`(Verständnisfrage) Sie sehen folgenden Roboter: ein 6R-Arm, dessen Basis auf einer Bodenschiene verfahren werden kann. Geben Sie die Strukturbezeichnung und die Anzahl der Freiheitsgrade an und erläutern Sie, welche Besonderheit er bezüglich der Aufgabe „Pose des Endeffektors“ besitzt.`, s: ['从底座数起：导轨是移动关节 P，之后 6 个转动关节', '代号 P6R，开链，自由度 = 关节数 = 7', '末端位姿只需要 6 个数，关节多 1 个'], a: '7 个自由度，比任务多 1 个：是冗余机器人（第 6 章细讲）' },
      { q: '夹爪每指正压力 40 N，摩擦系数 0.4，工件 1.5 kg。机械臂向上最大允许多大加速度才不打滑？', en: R`Each finger of a gripper applies a normal force of 40 N; the friction coefficient is 0.4 and the workpiece has a mass of 1.5 kg. What is the maximum upward acceleration of the robot arm such that the workpiece does not slip?`, de: R`Jeder Finger eines Greifers drückt mit einer Normalkraft von 40 N, der Reibkoeffizient ist 0,4, das Werkstück hat eine Masse von 1,5 kg. Welche maximale Beschleunigung nach oben darf der Roboterarm aufbringen, ohne dass das Werkstück rutscht?`, s: ['最大摩擦力：\\(2\\times0.4\\times40=32\\ \\mathrm N\\)', '\\(m(g+a)\\le32\\Rightarrow a\\le32/1.5-9.81\\)'], a: 'a ≤ 11.5 m/s²' }
    ],
    summary: [
      { t: '结构', d: '连杆 + 关节 + 末端；代号按底座到末端写 R、P', f: '\\mathbf q=(q_1,\\dots,q_n)^{\\top}' },
      { t: '自由度', d: '平面每杆 3、每关节减 2；空间每杆 6、每关节减 5', f: 'F=3n-2g' },
      { t: '三类机器人', d: '串联够得远，并联又硬又快，移动不限地点' },
      { t: '谐波减速器', d: '波发生器、柔轮、刚轮；无背隙但有弹性', f: 'i=\\frac{z_F}{z_C-z_F}' },
      { t: '传感', d: '编码器测转角，力矩传感器测扭转', f: '\\Delta q=\\frac{360^\\circ}{4Ni},\\quad \\tau=k\\varphi' },
      { t: '夹紧', d: '两面摩擦力要压过重力加惯性力', f: '2\\mu F_N\\ge m(g+a)' }
    ],
    read: [
      { b: 'craig', s: '第 8 章 Mechanical Design of Robots', t: '读关节里的驱动、传动和传感器件怎么选。' },
      { b: 'sic', s: '第 5 章 Actuators and Sensors', t: '读电机、减速传动和各类传感器。' }
    ]
  });
})();
