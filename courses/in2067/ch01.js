/* IN2067 第 1 章：坐标系与旋转（样板章）。每步：上一步的问题 → 新概念 → 一句话 → 下一个问题 */
(function () {
  const { rot2, rotx, roty, rotz, mul, rt, pt, I, fmt, seg, ease, rad, axisAngle, clamp, T: tr } = LA, PI = Math.PI;
  /* 一个有正反、有朝向的小物体（带"箭头鼻子"的盒子），姿态一眼能看出来 */
  const plane = (w, o = {}) => { const g = w.group(); w.box([0, 0, 0], [1.5, .28, .22], { c: o.c || 'blue', in: g }); w.box([.05, 0, .02], [.34, 1.5, .07], { c: o.c || 'blue', in: g }); w.box([-.62, 0, .2], [.22, .06, .34], { c: 'orange', in: g }); w.sphere([.78, 0, 0], .13, { c: 'red', in: g }); return g; };
  const axisName = { x: 'x', y: 'y', z: 'z' }, RX = { x: rotx, y: roty, z: rotz };

  RCI.chapter(1, {
    title: '坐标系与旋转', en: 'Frames and Rotations',
    intro: { need: '高中的向量和三角函数；矩阵乘向量会算就行，不熟也没关系，第一次用到时会手把手算。', goals: ['把一个点的读数在两个坐标系之间互相换算', '写出绕 x、y、z 轴的旋转矩阵，并说出每一列的含义', '判断一个矩阵是不是合法的旋转矩阵', '分清"绕固定轴"和"绕自身轴"，知道该左乘还是右乘', '知道欧拉角、轴角、四元数各自什么时候用'] },
    steps: [
      {
        sec: 'A 坐标系', title: '相机说的"前方"，底座听得懂吗',
        g: { q: '相机看到杯子在自己"正前方 1 米"。直接把"正前方 1 米"发给机械臂底座，机械臂会伸向杯子吗？', o: ['会，1 米到哪里都是 1 米', '不会，两边的朝向不一样', '相机看得够清楚就会'], a: 1, why: '"前方"是相对于自己说的。相机和底座朝向不同，同样一句话指向两个地方。' },
        why: ['机器人身上有很多"观察者"：底座、每节手臂、夹爪、相机，各自在量东西。', '坐标系给每个观察者配一把尺子，量出的数字才知道是谁的。', '日常：看地图找路，要分清东南西北和前后左右｜工业现场：视觉引导抓取，相机负责找工件，机械臂负责去抓'],
        q: '相机看见了杯子，它的读数能直接交给机械臂用吗？',
        body: '画面里有两个观察者：底座的坐标系 \\(\\{0\\}\\) 和相机的坐标系 \\(\\{C\\}\\)。同一个杯子，在两个坐标系里读出来的数字不同。红色箭头是"把相机的读数直接当成底座读数"会伸去的地方：抓空了。<br>机器人学的第一件事，就是把"谁在看"写清楚。记号 \\({}^{C}\\mathbf p\\) 读作"<b>在 C 里看</b>，点 p 的坐标"，左上角永远写观察者。',
        bodyS: '两个人面对面站着，你说"杯子在我右边"，对面的人伸手去自己的右边，当然摸不到。<br>相机和机械臂底座就是这两个人。画面里红色箭头，就是底座照搬相机的话伸出去的方向：<b>抓空了</b>。要想合作，每句话前面都得先说清楚"这是<b>谁</b>看到的"。',
        one: '坐标必须带上"谁在看"，否则没有意义。', next: '那一个"观察者"到底由什么组成？',
        mis: '点本身变了——杯子没动，变的只是读数。',
        note: '相机坐标系和底座的关系在真机上要靠"手眼标定"测出来，这里直接给定。',
        scene: '3d', cam: { target: [.55, .2, .5], r: 5.4, th: -1.15, ph: .5 },
        build(w, s) {
          w.ground({ size: 5, step: .5 }); s.arm = w.arm([I(4), rt(I(3), [0, 0, .7]), rt(I(3), [.55, 0, 1.15]), rt(I(3), [.95, 0, .8])], { r: .08 });
          w.frame(I(4), .7, { label: '底座 {0}' });
          s.C = rt([[0, -.5, .866], [-1, 0, 0], [0, -.866, -.5]], [-.3, 1.1, 1.3]); s.C = rt(mul(rotz(-.55), LA.R(s.C)), [.1, 1.5, 1.3]);
          w.camera3(s.C, { d: .35, w: .42, h: .3, c: 'purple', label: '相机 {C}', axes: true });
          s.cup = pt(s.C, [0, 0, 1.75]); w.cyl(LA.add(s.cup, [0, 0, -.12]), LA.add(s.cup, [0, 0, .12]), .1, { c: 'gold' }); w.label('cup', '杯子', LA.add(s.cup, [0, 0, .2]), 'gold');
          s.see = w.arrow(LA.t(s.C), s.cup, { c: 'purple', r: .014 }); s.wrong = w.arrow([0, 0, 0], [.01, 0, 0], { c: 'red', r: .02 }); s.ok = w.arrow([0, 0, 0], [.01, 0, 0], { c: 'green', r: .02 });
          s.l1 = w.label('bad', '照搬相机读数：抓空', [0, 0, 1.75], 'red'); s.l2 = w.label('ok', '换算之后', LA.scale(s.cup, .5), 'green');
        },
        tick(w, s, t) { const a = seg(t, .4, 2), b = seg(t, 2.6, 4.2); s.wrong.set([0, 0, 0], [0, 0, 1.75 * a + .001]); s.l1.show(a > .6); s.ok.set([0, 0, 0], LA.scale(s.cup, .97 * b + .001)); s.l2.show(b > .6); }
      },
      {
        sec: 'A 坐标系', title: '坐标系 = 一个原点 + 三根轴',
        why: ['上一步：每个观察者需要一把自己的尺子。', '一个原点说清"我在哪"，三根轴说清"我朝哪"。', '日常：手机里的陀螺仪就固定着一套 x、y、z 轴｜工业现场：示教器上切换"基座 / 工具 / 工件"坐标系，点动的方向马上不一样'],
        q: '一个"观察者"由什么组成？',
        body: '一个坐标系 = <b>原点</b> + 三根长度为 1、两两垂直的轴 \\(\\hat{\\mathbf x},\\hat{\\mathbf y},\\hat{\\mathbf z}\\)。轴的排列按<b>右手定则</b>：\\(\\hat{\\mathbf x}\\times\\hat{\\mathbf y}=\\hat{\\mathbf z}\\)。整门课颜色固定：<b style="color:#d92d43">x 红</b>、<b style="color:#0f9f6e">y 绿</b>、<b style="color:#1f5fe0">z 蓝</b>。<br>原点负责"在哪里"（位置），三根轴负责"朝哪边"（姿态）。这一章只管姿态，位置留给下一章。',
        bodyS: '伸出右手：食指往前是 <b style="color:#d92d43">x</b>，中指往左弯是 <b style="color:#0f9f6e">y</b>，大拇指朝上是 <b style="color:#1f5fe0">z</b>。你的手腕就是原点。<br>把手平移，是"人换了位置"；转手腕，是"人换了朝向"。一只右手，就是一个坐标系。',
        one: '原点管位置，三根轴管姿态。', next: '两个坐标系朝向不同时，同一个点的两套读数是什么关系？',
        mis: '左手系也一样能用——能用，但所有公式的正负号都会变，机器人学统一用右手系。',
        scene: '3d', cam: { target: [0, 0, .3], r: 4.2, th: -.9, ph: .4 },
        knobs: [{ k: 'yaw', label: '转手腕', min: -180, max: 180, step: 1, val: 0, unit: '°', fmt: v => v + '°' }, { k: 'mx', label: '平移', min: -1, max: 1, step: .05, val: 0 }],
        build(w, s) { w.ground({ size: 4, step: .5 }); s.f = w.frame(I(4), 1.2, { label: '原点' }); s.lx = w.label('x', 'x', [0, 0, 0], 'red'); s.ly = w.label('y', 'y', [0, 0, 0], 'green'); s.lz = w.label('z', 'z', [0, 0, 0], 'blue'); },
        tick(w, s) { const T = rt(rotz(rad(s.yaw)), [s.mx, 0, .3]); s.f.set(T); s.lx.at(pt(T, [1.28, 0, 0])); s.ly.at(pt(T, [0, 1.28, 0])); s.lz.at(pt(T, [0, 0, 1.28])); },
        info: s => `原点：(${fmt(s.mx)}, 0.00, 0.30)　朝向：绕 z 转了 <b>${s.yaw}°</b>`
      },
      {
        sec: 'A 坐标系', title: '同一个点，换个观察者看',
        why: ['上一步：两个坐标系朝向可以不同。', '先在平面里看清两套读数的关系，三维只是多一根轴。', '日常：手机地图有"正北朝上"和"车头朝上"两种看法｜工业现场：工件歪着放在传送带上，抓取点要按工件的朝向换算'],
        g: { q: '坐标系 B 相对 A 逆时针转了 30°，点 p 不动。在 B 里看，p 的方向角会变大还是变小？', o: ['变大 30°', '变小 30°', '不变，点又没动'], a: 1, why: '观察者自己逆时针转了 30°，在它眼里，外面的东西就顺时针退了 30°。' },
        q: '点没动，换个观察者来量，读数会怎样？',
        body: '蓝点 p 固定在平面上。灰色的 A 不动，彩色的 B 绕原点转了 \\(\\theta\\)。把 p 分别往两套轴上<b>垂直投影</b>，量到的就是两套坐标：\\({}^{A}\\mathbf p\\) 和 \\({}^{B}\\mathbf p\\)。<br>拖动蓝点、改变 \\(\\theta\\)，看下面的读数：数字在变，但到原点的距离 \\(\\|\\mathbf p\\|\\) 始终一样。',
        bodyS: '地上放一枚硬币。你站直了看，说"它在前 3 步、左 2 步"；你把身子拧过 30° 再看，说法就变了，可<b>硬币没动过</b>。<br>虚线就是"往前走几步、往左走几步"。拖硬币或者拧身子，看两套说法怎么一起变。',
        one: '读数 = 把点投影到各自的轴上，轴不同，读数就不同。', next: '知道了 B 里的读数，怎么算出 A 里的读数？',
        drag: '拖动蓝点 p',
        scene: '2d', view: { x: [-2.4, 5], y: [-2.2, 3.7] },
        knobs: [{ k: 'th', label: '\\(\\theta\\)', min: -60, max: 90, step: 1, val: 30, fmt: v => v + '°' }],
        init(s) { s.p = [3.2, 2]; },
        draw(g, s) {
          const a = rad(s.th), R = rot2(a), pb = mul(tr(R), s.p), ex = [R[0][0], R[1][0]], ey = [R[0][1], R[1][1]];
          g.grid(1); g.arrow(0, 0, 4.7, 0, { c: 'gray', w: 2, label: 'x_A' }); g.arrow(0, 0, 0, 3.5, { c: 'gray', w: 2, label: 'y_A' }); g.frame(0, 0, a, 2.2, { nx: 'x_B', ny: 'y_B' }); g.arc(0, 0, .9, 0, a, { c: 'gold', wedge: true, head: 1, label: 'θ' });
          if (!s.locked) { g.line(s.p[0], s.p[1], s.p[0], 0, { c: 'gray', dash: true }); g.line(s.p[0], s.p[1], 0, s.p[1], { c: 'gray', dash: true }); g.line(...s.p, ex[0] * pb[0], ex[1] * pb[0], { c: 'red', dash: true }); g.line(...s.p, ey[0] * pb[1], ey[1] * pb[1], { c: 'green', dash: true }); g.dot(ex[0] * pb[0], ex[1] * pb[0], { r: 4, c: 'red' }); g.dot(ey[0] * pb[1], ey[1] * pb[1], { r: 4, c: 'green' }); }
          g.line(0, 0, ...s.p, { c: 'blue', w: 1.5, a: .5 }); g.handle('p', s.p, { label: 'p' });
        },
        info(s) { const pb = mul(tr(rot2(rad(s.th))), s.p); return `在 A 里看：(${fmt(s.p[0])}, ${fmt(s.p[1])})<br>在 B 里看：(<b class="no">${fmt(pb[0])}</b>, <b class="ok">${fmt(pb[1])}</b>)<br>到原点距离：两边都是 ${fmt(LA.norm(s.p))}`; }
      },
      {
        sec: 'B 旋转矩阵', title: '旋转矩阵：把新轴的方向抄成列',
        why: ['上一步：读数靠投影得到，可每次都画图太慢。', '把"B 的轴在 A 里长什么样"抄成一张表，以后换算只要查表相乘。', '日常：汇率表，查一次就能把任意金额换过去｜工业现场：控制器每毫秒都在用旋转矩阵换算每节手臂的方向'],
        q: '怎样把"B 相对 A 转了多少"写成能计算的东西？',
        body: '让 A 当观察者，去量 B 的两根轴：<br>\\(\\hat{\\mathbf x}_B\\) 的端点在 \\((\\cos\\theta,\\ \\sin\\theta)\\)，\\(\\hat{\\mathbf y}_B\\) 的端点在 \\((-\\sin\\theta,\\ \\cos\\theta)\\)。<br>把它们<b>竖着抄成两列</b>，就是旋转矩阵：\\[{}^{A}_{B}\\mathbf R=\\begin{bmatrix}\\textcolor{red}{\\cos\\theta}&\\textcolor{green}{-\\sin\\theta}\\\\ \\textcolor{red}{\\sin\\theta}&\\textcolor{green}{\\cos\\theta}\\end{bmatrix}\\]读法："B 在 A 里的样子"。记住这句话就不用背公式：<b>第 1 列是新 x 轴，第 2 列是新 y 轴</b>。',
        bodyS: '给坐标系 B 拍一张"证件照"，拍照的人是 A。照片上只记两件事：<b class="no">红轴的尖在哪</b>、<b class="ok">绿轴的尖在哪</b>。红轴的两个数写成第一列，绿轴的两个数写成第二列，这张 2×2 的小表就叫旋转矩阵。<br>转动 \\(\\theta\\)，看照片上的四个数跟着变。',
        one: '旋转矩阵的列 = 新坐标轴在旧坐标系里的方向。', next: '有了这张表，换算一次要怎么乘？',
        hard: '单位圆上角度为 \\(\\theta\\) 的点是 \\((\\cos\\theta,\\sin\\theta)\\)，这就是第一列。\\(\\hat{\\mathbf y}_B\\) 比 \\(\\hat{\\mathbf x}_B\\) 多转 90°：\\[(\\cos(\\theta+90^\\circ),\\ \\sin(\\theta+90^\\circ))=(-\\sin\\theta,\\ \\cos\\theta)\\]这就是第二列。也可以写成点积：\\(R_{ij}=\\hat{\\mathbf a}_i\\cdot\\hat{\\mathbf b}_j\\)，所以旋转矩阵又叫方向余弦矩阵。',
        mis: '把轴抄成行——抄成行得到的是转置，也就是反方向的旋转。这是考试里最常见的失分点。',
        scene: '2d', view: { x: [-1.7, 3.9], y: [-1.5, 1.7] },
        knobs: [{ k: 'th', label: '\\(\\theta\\)', min: -180, max: 180, step: 1, val: 35, fmt: v => v + '°' }],
        draw(g, s, t) {
          const a = rad(s.th) * seg(t, 0, 1.2), c = Math.cos(a), n = Math.sin(a);
          g.circle(0, 0, 1, { c: 'line', w: 1.5 }); g.frame(0, 0, 0, 1.35, { cx: 'gray', cy: 'gray', nx: 'x_A', ny: 'y_A', w: 2 }); g.frame(0, 0, a, 1, { nx: 'x_B', ny: 'y_B', w: 4 });
          g.line(c, 0, c, n, { c: 'red', dash: true, w: 1.5 }); g.line(0, n, c, n, { c: 'red', dash: true, w: 1.5 }); g.arc(0, 0, .32, 0, a, { c: 'gold', wedge: true });
          const X = 2.35, k = seg(t, 1.2, 2.4), cell = (x, y, v, col, sub) => { g.rect(x - .42, y - .26, .84, .52, { fill: col, fa: .14, c: col, w: 1.5, r: 8, a: k }); g.text(x, y, fmt(v), { c: col, bold: 1, fs: 22, bg: false, a: k, dy: -5 }); g.text(x, y, sub, { c: 'mut', fs: 12, bg: false, a: k, dy: 15 }); };
          cell(X, .42, c, 'red', 'cos θ'); cell(X, -.18, n, 'red', 'sin θ'); cell(X + .95, .42, -n, 'green', '−sin θ'); cell(X + .95, -.18, c, 'green', 'cos θ');
          g.text(X, .92, 'x_B 抄这里', { c: 'red', bold: 1, a: k }); g.text(X + .95, .92, 'y_B 抄这里', { c: 'green', bold: 1, a: k });
          g.line(X - .55, .78, X - .55, -.52, { c: 'ink', w: 3, a: k }); g.line(X + 1.5, .78, X + 1.5, -.52, { c: 'ink', w: 3, a: k });
        }
      },
      {
        sec: 'B 旋转矩阵', title: '换算一次：矩阵乘向量',
        q: '有了这张表，换算一次要怎么乘？',
        body: '点 p 在 B 里的读数是 \\({}^{B}\\mathbf p=(u,v)\\)，意思是"沿红轴走 \\(u\\)，再沿绿轴走 \\(v\\)"。红轴、绿轴在 A 里的方向正好是矩阵的两列，所以\\[{}^{A}\\mathbf p=u\\,\\hat{\\mathbf x}_B+v\\,\\hat{\\mathbf y}_B={}^{A}_{B}\\mathbf R\\;{}^{B}\\mathbf p\\]记号自带检查：<b>左下角的 B 和 p 左上角的 B 相消</b>，剩下 A。消不掉就说明乘错了。',
        bodyS: 'B 说："沿我的红轴走 \\(u\\) 步，再沿我的绿轴走 \\(v\\) 步。"你手里有 B 的证件照，知道红轴、绿轴实际指哪，那就照着走一遍，终点就是答案。<br>"沿第一列走 u 步 + 沿第二列走 v 步"，这件事就叫<b>矩阵乘向量</b>。',
        one: '矩阵乘向量 = 沿着各列走对应的步数。', next: '反过来，从 A 换回 B 呢？要重新求逆矩阵吗？',
        ex: { q: 'B 相对 A 逆时针转 30°，\\({}^{B}\\mathbf p=(2,1)\\)。求 \\({}^{A}\\mathbf p\\)。', s: ['写出旋转矩阵：\\({}^{A}_{B}\\mathbf R=\\begin{bmatrix}0.866&-0.5\\\\0.5&0.866\\end{bmatrix}\\)', '第一行：\\(0.866\\times2-0.5\\times1=1.232\\)', '第二行：\\(0.5\\times2+0.866\\times1=1.866\\)', '检查长度：\\(\\sqrt{2^2+1^2}=2.236\\)，\\(\\sqrt{1.232^2+1.866^2}=2.236\\)，一致。'], a: '\\({}^{A}\\mathbf p\\approx(1.23,\\ 1.87)\\)' },
        mis: '矩阵把点"转走了"——同一个式子有两种读法：换观察者（点不动），或者转动点（观察者不动）。算式一样，说话时要讲清楚是哪一种。',
        scene: '2d', view: { x: [-1.6, 3.6], y: [-1, 3.2] },
        knobs: [{ k: 'u', label: 'u（沿红轴）', min: -1, max: 2.5, step: .1, val: 2 }, { k: 'v', label: 'v（沿绿轴）', min: -1, max: 2.5, step: .1, val: 1 }, { k: 'th', label: '\\(\\theta\\)', min: -30, max: 90, step: 1, val: 30, fmt: v => v + '°' }],
        draw(g, s, t) {
          const R = rot2(rad(s.th)), a = seg(t, .4, 1.6), b = seg(t, 1.8, 3), e = [R[0][0] * s.u, R[1][0] * s.u], p = [e[0] + R[0][1] * s.v, e[1] + R[1][1] * s.v];
          g.grid(1); g.frame(0, 0, 0, 3, { cx: 'gray', cy: 'gray', nx: 'x_A', ny: 'y_A', w: 2 }); g.frame(0, 0, rad(s.th), 1, { nx: s.u > .4 ? '' : 'x_B', ny: 'y_B', w: 3, a: .55 });
          g.arrow(0, 0, e[0] * a, e[1] * a, { c: 'red', w: 5 }); g.arrow(e[0], e[1], e[0] + (p[0] - e[0]) * b, e[1] + (p[1] - e[1]) * b, { c: 'green', w: 5, a: b > 0 ? 1 : 0 });
          if (a > .9) g.text(e[0] / 2, e[1] / 2, '沿 x_B 走 u 步', { c: 'red', bold: 1, dx: 44, dy: 18 }); if (b > .9) { g.text((e[0] + p[0]) / 2, (e[1] + p[1]) / 2, '沿 y_B 走 v 步', { c: 'green', bold: 1, dx: 54 }); g.dot(p[0], p[1], { r: 7, c: 'blue', label: 'p' }); g.line(p[0], p[1], p[0], 0, { c: 'blue', dash: true, w: 1.5 }); g.line(p[0], p[1], 0, p[1], { c: 'blue', dash: true, w: 1.5 }); }
        },
        info(s) { const R = rot2(rad(s.th)), p = mul(R, [s.u, s.v]); return `\\({}^{A}\\mathbf p=${LA.tex(R)}${LA.tex([s.u, s.v])}=${LA.tex(p)}\\)`; }
      },
      {
        sec: 'B 旋转矩阵', title: '换回去：逆矩阵怎么求',
        g: { q: '把 A 换算到 B，要用 \\({}^{A}_{B}\\mathbf R\\) 的逆矩阵。对旋转矩阵来说，求逆最省事的办法是？', o: ['用高斯消元从头解一遍', '把每个元素分别取倒数', '沿对角线翻转（转置）'], a: 2, why: '列与列互相垂直、长度都是 1，所以 \\(\\mathbf R^{\\top}\\mathbf R\\) 正好是单位矩阵，转置就是逆。' },
        why: ['上一步只会从 B 换到 A；控制里两个方向都要用。', '换回去要用逆矩阵，算得快慢直接影响控制周期。', '日常：把表针拨过去 30°，再拨回来 30°｜工业现场：机械臂控制周期常在 1 ms 上下，每一步计算都要省'],
        q: '反过来，从 A 换回 B 呢？',
        body: '旋转矩阵的列两两垂直、长度为 1，所以 \\(\\mathbf R^{\\top}\\mathbf R=\\mathbf I\\)，也就是\\[{}^{B}_{A}\\mathbf R=({}^{A}_{B}\\mathbf R)^{-1}=({}^{A}_{B}\\mathbf R)^{\\top}\\]合法的旋转矩阵要同时满足两条：<b>① \\(\\mathbf R^{\\top}\\mathbf R=\\mathbf I\\)</b>（不变形，满足这条的叫<b>正交矩阵</b>），<b>② \\(\\det\\mathbf R=+1\\)</b>（不翻面）。在画面里切换三种矩阵，看小方块变成什么样。',
        bodyS: '旋转像转一张硬纸片：不拉长、不压扁、也不翻面。<br>切换下面三种矩阵：<b>旋转</b>后，R 字还是 R 字；<b>镜像</b>后，R 字反了，必须翻面才做得到；<b>剪切</b>后，方块歪了。只有第一种才配叫旋转。而"转回去"，只要把那张小表沿对角线翻一下。',
        one: '旋转矩阵：不变形、不翻面，逆等于转置。', next: '平面里够用了，可机械臂在三维空间里转。',
        hard: '设三列为 \\(\\mathbf r_1,\\mathbf r_2,\\mathbf r_3\\)，则 \\((\\mathbf R^{\\top}\\mathbf R)_{ij}=\\mathbf r_i\\cdot\\mathbf r_j\\)。单位长度给出对角线为 1，两两垂直给出其余为 0。两边取行列式：\\(\\det(\\mathbf R)^2=1\\)，所以 \\(\\det\\mathbf R=\\pm1\\)；右手系取 \\(+1\\)。满足这两条的所有 3×3 矩阵组成旋转群 \\(SO(3)\\)。9 个数减去 6 个约束，正好剩 3 个自由度。',
        mis: '\\(\\det\\mathbf R=1\\) 就是旋转——剪切矩阵的行列式也是 1，但它会变形。两条必须都满足。',
        scene: '2d', view: { x: [-2.6, 2.6], y: [-1.9, 2] },
        knobs: [{ type: 'chips', k: 'm', label: '矩阵', opts: [['rot', '旋转'], ['mir', '镜像'], ['shear', '剪切']], val: 'rot' }],
        draw(g, s, t) {
          const k = seg(t % 5, .5, 2), A = { rot: rot2(.7 * k), mir: [[1 - 2 * k, 0], [0, 1]], shear: [[1, .7 * k], [0, 1]] }[s.m]; s.A = { rot: rot2(.7), mir: [[-1, 0], [0, 1]], shear: [[1, .7], [0, 1]] }[s.m];
          const f = p => mul(A, p), sq = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; g.grid(1); g.poly(sq, { c: 'gray', dash: true, w: 1.5 }); g.poly(sq.map(f), { fill: s.m === 'rot' ? 'green' : 'red', fa: .16, c: s.m === 'rot' ? 'green' : 'red', w: 3 });
          const L = [[[-.45, -.65], [-.45, .65], [.2, .65], [.42, .45], [.42, .15], [.2, 0], [-.45, 0]], [[0, 0], [.45, -.65]]]; L.forEach(q => g.path(q.map(f), { c: 'ink', w: 7 }));
          g.arrow(0, 0, ...f([1.35, 0]), { c: 'red', w: 3 }); g.arrow(0, 0, ...f([0, 1.35]), { c: 'green', w: 3 });
        },
        info(s) { const A = s.A || I(2), ok1 = LA.norm(LA.sub(mul(tr(A), A), I(2))) < 1e-9, d = LA.det(A), y = '<span class="ok">✓</span>', n = '<span class="no">✗</span>'; return `不变形 \\(\\mathbf R^{\\top}\\mathbf R=\\mathbf I\\)：${ok1 ? y : n}　　不翻面 \\(\\det=+1\\)：${Math.abs(d - 1) < 1e-9 ? y : n}（现在是 ${fmt(d, 0)}）<br>结论：<b>${ok1 && d > 0 ? '是旋转矩阵' : '不是旋转矩阵'}</b>`; }
      },
      {
        sec: 'C 三维旋转', title: '三个基本旋转：绕 x、绕 y、绕 z',
        why: ['上一步还在平面里；真实机械臂的每个关节朝向都不同。', '复杂的三维旋转，全都能用三种"绕一根轴转"拼出来。', '日常：无人机的点头、摇头、歪头｜工业现场：六轴机械臂手腕上连着三个转动关节'],
        q: '三维里的旋转怎么写？',
        body: '绕哪根轴转，那根轴就<b>保持不动</b>，其余两根在平面里照旧转：\\[\\mathbf R_z(\\theta)=\\begin{bmatrix}c&-s&0\\\\s&c&0\\\\0&0&1\\end{bmatrix},\\ \\mathbf R_x(\\theta)=\\begin{bmatrix}1&0&0\\\\0&c&-s\\\\0&s&c\\end{bmatrix},\\ \\mathbf R_y(\\theta)=\\begin{bmatrix}c&0&s\\\\0&1&0\\\\-s&0&c\\end{bmatrix}\\]其中 \\(c=\\cos\\theta,\\ s=\\sin\\theta\\)。注意 \\(\\mathbf R_y\\) 的负号在<b>左下角</b>，和另外两个相反。',
        bodyS: '拿一架小飞机模型：<br>绕 <b style="color:#d92d43">x（机头方向）</b>转 = 歪头，绕 <b style="color:#0f9f6e">y（机翼方向）</b>转 = 点头，绕 <b style="color:#1f5fe0">z（朝上）</b>转 = 摇头。<br>每次都有一根轴是"轴承"，它自己不动，另外两根跟着转。切换三根轴、拖动角度看看。',
        one: '绕某轴转：那根轴对应的行和列是 1 和 0，其余是平面旋转。', next: '先点头再摇头，和先摇头再点头，结果一样吗？',
        hard: '为什么 \\(\\mathbf R_y\\) 的负号换了位置？按右手定则，绕 z 是从 x 转向 y，绕 x 是从 y 转向 z，绕 y 则是从 <b>z 转向 x</b>。在"x 在前、z 在后"的写法里，这相当于角度反了号，于是 \\(\\sin\\) 的符号对调。',
        ex: { q: '点 \\(\\mathbf p=(0,1,0)\\) 绕 x 轴转 90°，到哪里？', s: ['\\(c=0,\\ s=1\\)，\\(\\mathbf R_x(90^\\circ)=\\begin{bmatrix}1&0&0\\\\0&0&-1\\\\0&1&0\\end{bmatrix}\\)', '乘 \\(\\mathbf p\\) 等于取第 2 列：\\((0,0,1)\\)', '用右手验证：大拇指指 x，四指从 y 弯向 z，对上了。'], a: '\\((0,0,1)\\)，y 轴转到了 z 轴的位置' },
        scene: '3d', cam: { target: [0, 0, .1], r: 4.6, th: -.8, ph: .42 },
        knobs: [{ type: 'chips', k: 'ax', label: '绕哪根轴', opts: [['x', 'x 歪头'], ['y', 'y 点头'], ['z', 'z 摇头']], val: 'z' }, { k: 'th', label: '\\(\\theta\\)', min: -180, max: 180, step: 1, val: 50, fmt: v => v + '°' }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -.9 }); s.f0 = w.frame(I(4), 1.5, { op: .3, r: .016 }); s.p = plane(w); s.f = w.frame(I(4), 1.15); s.ring = w.line([[0, 0, 0], [0, 0, 1]], { c: 'yellow', r: .018 }); s.lab = w.label('ax', '转轴', [0, 0, 1.6], 'gold'); },
        tick(w, s, t) { const a = rad(s.th) * seg(t, .2, 1.5), R = RX[s.ax](a), T = rt(R, [0, 0, 0]); s.p.set(T); s.f.set(T); const u = { x: [0, 1, 0], y: [0, 0, 1], z: [1, 0, 0] }[s.ax], n = 24; s.ring.set(LA.range(n + 1, i => LA.scale(mul(RX[s.ax](a * i / n), u), 1.3))); s.lab.set('转轴 ' + s.ax).at({ x: [1.65, 0, 0], y: [0, 1.65, 0], z: [0, 0, 1.6] }[s.ax]); },
        info: s => `\\(\\mathbf R_${s.ax}(${s.th}^\\circ)=${LA.tex(RX[s.ax](rad(s.th)))}\\)`
      },
      {
        sec: 'C 三维旋转', title: '先点头，还是先摇头',
        g: { q: '同一架飞机，做"绕 x 转 90°"和"绕 z 转 90°"两个动作。交换先后顺序，最后的朝向一样吗？', o: ['一样，都是两个 90°', '不一样，机头指向变了', '只有大角度时才不一样'], a: 1, why: '第一次转动改变了物体的朝向，第二次转动作用在不同的样子上。拿本书亲手试一下就信了。' },
        why: ['上一步：任意姿态要靠几次基本旋转拼出来。', '组合几次旋转之前，得先弄清先后次序有没有影响。', '日常：拿起手机，先往前翻再原地转，然后换个次序做一遍｜工业现场：示教器上的姿态角按固定约定记录（如 ZYX、ZYZ）'],
        q: '交换两次旋转的顺序，结果一样吗？',
        body: '左边：先绕固定 x 转 90°，再绕固定 z 转 90°，结果是 \\(\\mathbf R_z\\mathbf R_x\\)。右边顺序反过来，是 \\(\\mathbf R_x\\mathbf R_z\\)。<br>机头（红球）指向了两个方向。矩阵乘法<b>不可交换</b>：\\[\\mathbf R_z\\mathbf R_x\\neq\\mathbf R_x\\mathbf R_z\\]（只有绕同一根轴的旋转才能随便换顺序。）',
        bodyS: '拿一本书，封面朝自己。先往前放倒、再转 90°；放回原位，先转 90°、再往前放倒。两次的书脊朝向不一样。<br>画面里两架一样的飞机，做的动作一样，只是先后换了，红鼻子最后指向不同的方向。',
        one: '三维旋转不能交换顺序。', next: '那几次旋转连着做，矩阵该往左边乘还是往右边乘？',
        hard: '两次转 90° 的结果：\\[\\mathbf R_z\\mathbf R_x=\\begin{bmatrix}0&0&1\\\\1&0&0\\\\0&1&0\\end{bmatrix},\\quad \\mathbf R_x\\mathbf R_z=\\begin{bmatrix}0&-1&0\\\\0&0&-1\\\\1&0&0\\end{bmatrix}\\]第一列（机头方向）一个是 \\(+y\\)，一个是 \\(+z\\)。小角度时，两者之差是二阶小量，所以瞬时的角速度可以相加，有限大的转角不可以。',
        scene: '3d', cam: { target: [0, 0, .1], r: 6.4, th: -1.25, ph: .42 },
        build(w, s) { w.ground({ size: 7, step: .5, z: -1 });[-1.5, 1.5].forEach((x, i) => { w.frame(rt(I(3), [x, 0, 0]), 1.15, { op: .35, r: .014 }); s['p' + i] = plane(w, { c: i ? 'purple' : 'blue' }); }); w.label('l0', '先绕 x，再绕 z', [-1.5, 0, 1.55], 'blue'); w.label('l1', '先绕 z，再绕 x', [1.5, 0, 1.55], 'dark'); },
        tick(w, s, t) { const u = t % 7, a = PI / 2 * seg(u, .5, 2), b = PI / 2 * seg(u, 2.6, 4.1); s.p0.set(rt(mul(rotz(b), rotx(a)), [-1.5, 0, 0])); s.p1.set(rt(mul(rotx(b), rotz(a)), [1.5, 0, 0])); }
      },
      {
        sec: 'C 三维旋转', title: '左乘还是右乘：看你绕谁的轴',
        why: ['上一步：顺序有讲究，但还没说矩阵写在哪边。', '一条规则管住所有连乘：绕固定轴写左边，绕自己的轴写右边。', '日常：对司机说"往北开"（固定方向）和"往左拐"（相对车头）是两种指令｜工业现场：示教器上"基座坐标点动"和"工具坐标点动"，对应的正是左乘和右乘'],
        q: '连着做几次旋转，新矩阵该乘在哪边？',
        body: '同样是"先绕 z 转 60°，再绕 x 转 60°"，第二次绕的是<b>哪个 x</b>？<br>• 绕<b>固定</b>的 x（世界的轴）：新矩阵<b>左乘</b>，\\(\\mathbf R=\\mathbf R_x\\mathbf R_z\\)<br>• 绕<b>当前</b>的 x（物体自己的轴）：新矩阵<b>右乘</b>，\\(\\mathbf R=\\mathbf R_z\\mathbf R_x\\)<br>黄色箭头是第二次转动真正用的轴。切换两种情况对比。',
        bodyS: '坐在车里听指挥。"往<b>北</b>打方向"说的是地图上的方向，不管车头朝哪；"往<b>左</b>打方向"说的是车自己的左边。<br>按地图说的，新动作写在<b>左</b>边；按车头说的，新动作写在<b>右</b>边。黄色箭头就是第二次转动用的那根轴，看它是跟着飞机走，还是留在原地。',
        one: '绕固定轴 → 左乘；绕自身轴 → 右乘。', next: '用三个角就能描述任意姿态吗？会不会出问题？',
        ex: { q: '先绕固定 x 转 α，再绕固定 y 转 β，最后绕固定 z 转 γ。总旋转矩阵怎么写？换成绕自身轴的说法呢？', s: ['固定轴：后来的写在左边，\\(\\mathbf R=\\mathbf R_z(\\gamma)\\mathbf R_y(\\beta)\\mathbf R_x(\\alpha)\\)', '把同一个乘积从左往右读，就是绕自身轴：先绕 z 转 γ，再绕新的 y 转 β，再绕更新的 x 转 α'], a: '固定轴 XYZ（即 RPY）等于自身轴 ZYX 欧拉角，矩阵都是 \\(\\mathbf R_z(\\gamma)\\mathbf R_y(\\beta)\\mathbf R_x(\\alpha)\\)' },
        mis: '左乘右乘只是写法习惯——它们代表两种不同的动作，结果也不同。',
        scene: '3d', cam: { target: [0, 0, .1], r: 4.8, th: -.8, ph: .42 },
        knobs: [{ type: 'chips', k: 'm', label: '第二次绕', opts: [['fix', '固定的 x'], ['cur', '自己的 x']], val: 'fix' }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -1 }); w.frame(I(4), 1.6, { op: .3, r: .015, label: '世界' }); s.p = plane(w); s.f = w.frame(I(4), 1.1); s.ax = w.arrow([0, 0, 0], [1, 0, 0], { c: 'yellow', r: .035 }); s.lab = w.label('a', '第二次的转轴', [0, 0, 0], 'gold'); },
        tick(w, s, t) { const u = t % 7, a = rad(60) * seg(u, .4, 1.8), b = rad(60) * seg(u, 2.6, 4.2), A = rotz(a), R = s.m === 'fix' ? mul(rotx(b), A) : mul(A, rotx(b)), d = s.m === 'fix' ? [1, 0, 0] : mul(A, [1, 0, 0]), on = u > 2; s.p.set(rt(R, [0, 0, 0])); s.f.set(rt(R, [0, 0, 0])); s.ax.set(LA.scale(d, -1.75), LA.scale(d, 1.95)); s.ax.show(on); s.lab.show(on).at(LA.scale(d, 1.5).map((v, i) => i === 2 ? v + .25 : v)); },
        info: s => s.m === 'fix' ? '\\(\\mathbf R=\\mathbf R_x(60^\\circ)\\,\\mathbf R_z(60^\\circ)\\)　新矩阵在<b>左</b>边' : '\\(\\mathbf R=\\mathbf R_z(60^\\circ)\\,\\mathbf R_x(60^\\circ)\\)　新矩阵在<b>右</b>边'
      },
      {
        sec: 'D 三种记法', title: 'RPY：用三个角描述朝向',
        why: ['上一步：任意姿态 = 三次基本旋转。', '三个角最省空间，人也最容易看懂。', '日常：手机指南针里的"俯仰、横滚、方位"｜工业现场：示教器上显示的 A、B、C 或 Rx、Ry、Rz 就是这种角'],
        g: { q: '俯仰（pitch）转到正好 90°，机头变成竖直的。这时改变滚转和改变偏航，飞机的动作会怎样？', o: ['还是两种不同的动作', '变成同一种动作', '飞机转不动了'], a: 1, why: '机头竖直时，滚转轴和偏航轴重合成一条直线，两个旋钮拧的是同一件事：少了一个自由度。这就是万向锁。' },
        q: '三个角够用吗？会不会出问题？',
        body: 'RPY 约定：绕固定 x 转 \\(\\alpha\\)（roll），再绕固定 y 转 \\(\\beta\\)（pitch），再绕固定 z 转 \\(\\gamma\\)（yaw）：\\[\\mathbf R=\\mathbf R_z(\\gamma)\\,\\mathbf R_y(\\beta)\\,\\mathbf R_x(\\alpha)\\]三个角够描述任何姿态，但 \\(\\beta=\\pm90^\\circ\\) 时会出现<b>万向锁</b>：roll 和 yaw 变成同一种动作，反算角度时有无穷多组解。把 pitch 拖到 90°，再拖另外两个角试试。',
        bodyS: '三个旋钮：<b>歪头、点头、摇头</b>。平时各管各的。可是把头点到鼻子正对地板、或仰到正对天花板时，"歪头"和"摇头"就成了同一个动作：都是原地转圈。<br>三个旋钮突然只剩两个能用，这就叫<b>万向锁</b>。亲手把"点头"拖到 90°（鼻子朝地；−90° 是朝天），再拧另外两个。',
        one: '三个角直观，但中间那个角到 90° 时会丢掉一个自由度。', next: '有没有不会"锁住"的记法？',
        hard: '由 \\(\\mathbf R\\) 反算角度：\\[\\beta=\\operatorname{atan2}\\!\\left(-r_{31},\\sqrt{r_{11}^2+r_{21}^2}\\right),\\quad \\gamma=\\operatorname{atan2}(r_{21},r_{11}),\\quad \\alpha=\\operatorname{atan2}(r_{32},r_{33})\\]\\(\\beta=90^\\circ\\) 时 \\(r_{11}=r_{21}=r_{32}=r_{33}=0\\)，后两个式子变成 \\(\\operatorname{atan2}(0,0)\\)，只能求出 \\(\\alpha-\\gamma\\)。通常约定取 \\(\\gamma=0\\)。',
        mis: '万向锁是机器卡死了——物体照样能转到任何姿态，坏掉的是"用三个角来描述"这种记法。',
        scene: '3d', cam: { target: [0, 0, .1], r: 4.8, th: -.8, ph: .35 },
        knobs: [{ k: 'a', label: 'roll 歪头', min: -180, max: 180, step: 1, val: 20, fmt: v => v + '°' }, { k: 'b', label: 'pitch 点头', min: -90, max: 90, step: 1, val: 30, fmt: v => v + '°' }, { k: 'c', label: 'yaw 摇头', min: -180, max: 180, step: 1, val: 40, fmt: v => v + '°' }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -1 }); w.frame(I(4), 1.5, { op: .28, r: .014 }); s.p = plane(w); s.r = w.arrow([0, 0, 0], [1, 0, 0], { c: 'red', r: .028 }); s.y = w.arrow([0, 0, 0], [0, 0, 1], { c: 'blue', r: .028 }); s.lr = w.label('r', 'roll 轴', [0, 0, 0], 'red'); s.ly = w.label('y', 'yaw 轴', [0, 0, 1.65], 'blue'); },
        tick(w, s) { const R = mul(rotz(rad(s.c)), roty(rad(s.b)), rotx(rad(s.a))), d = mul(R, [1, 0, 0]); s.p.set(rt(R, [0, 0, 0])); s.r.set(LA.scale(d, -1.7), LA.scale(d, 1.7)); s.y.set([0, 0, -1.3], [0, 0, 1.6]); s.lr.at(LA.scale(d, 1.85)); },
        info(s) { const gap = 90 - Math.abs(s.b); return `roll 轴和 yaw 轴的夹角：<b>${gap}°</b>　${gap < 4 ? '<span class="no">万向锁：两根轴重合了</span>' : gap < 20 ? '<span class="no">接近万向锁</span>' : '<span class="ok">正常</span>'}`; }
      },
      {
        sec: 'D 三种记法', title: '轴角：一根轴，转一次就到', noterm: ['奇异'],
        why: ['上一步：三个角有万向锁。', '欧拉旋转定理：不管多复杂的转动，都等于绕某一根轴转一次。', '日常：把魔方整个拿起来转到另一个朝向，一定找得到一根"一次到位"的轴｜工业现场：ROS（常用的机器人软件框架）和多数控制器内部用四元数存姿态，平滑过渡不抖动'],
        q: '有没有不会"锁住"的记法？',
        body: '任何旋转，不管多复杂，都等于<b>绕某一根轴 \\(\\hat{\\mathbf k}\\)（单位向量）转一个角 \\(\\theta\\)</b>。这一对 \\((\\hat{\\mathbf k},\\theta)\\) 叫<b>轴角</b>。它只转一次，用不着三个角接力，也就没有万向锁。<br>由轴角写出旋转矩阵，用 <b>Rodrigues 公式</b>：\\[\\mathbf R=\\mathbf I+\\sin\\theta\\,\\mathbf K+(1-\\cos\\theta)\\,\\mathbf K^2\\]\\(\\mathbf K\\) 是由 \\(\\hat{\\mathbf k}\\) 排成的一张 3×3 表，乘上任意向量都等于叉乘：\\(\\mathbf K\\mathbf v=\\hat{\\mathbf k}\\times\\mathbf v\\)。<br>程序里常把同样的信息存成 4 个数，叫<b>单位四元数</b>（写法见推导）。',
        bodyS: '前面要歪头、点头、摇头转三次。其实总能找到<b>一根斜着的轴</b>：像用竹签穿过土豆，捏住竹签拧一下就到位。<br>黄色箭头就是这根竹签。改一改它朝哪儿、拧多少，看小飞机怎么跟着转。',
        one: '任何旋转 = 绕一根轴转一个角；四元数是它的 4 个数写法。', next: '姿态说清楚了。那"在哪里"怎么和它写进同一个式子？下一章：齐次变换。',
        hard: '<b>Rodrigues 公式怎么来</b>：把向量 \\(\\mathbf v\\) 拆成沿轴的部分和垂直轴的部分。沿轴的不动，垂直的在平面里转 \\(\\theta\\)：\\[\\mathbf v\'=\\mathbf v_\\parallel+\\cos\\theta\\,\\mathbf v_\\perp+\\sin\\theta\\,(\\hat{\\mathbf k}\\times\\mathbf v)\\]代入 \\(\\mathbf v_\\perp=-\\hat{\\mathbf k}\\times(\\hat{\\mathbf k}\\times\\mathbf v)\\)、\\(\\mathbf v_\\parallel=\\mathbf v-\\mathbf v_\\perp\\)，整理就是 Rodrigues 公式。其中\\[\\mathbf K=[\\hat{\\mathbf k}]_\\times=\\begin{bmatrix}0&-k_z&k_y\\\\k_z&0&-k_x\\\\-k_y&k_x&0\\end{bmatrix}\\]<b>反过来</b>，由矩阵求轴角：\\[\\theta=\\arccos\\frac{r_{11}+r_{22}+r_{33}-1}{2}\\]\\[\\hat{\\mathbf k}=\\frac{1}{2\\sin\\theta}\\begin{bmatrix}r_{32}-r_{23}\\\\r_{13}-r_{31}\\\\r_{21}-r_{12}\\end{bmatrix}\\]（\\(\\theta=0\\) 时轴不确定，\\(\\theta=180^\\circ\\) 时分母为 0，都要另外处理。）<br><b>单位四元数</b>：\\[q=\\left(\\cos\\tfrac\\theta2,\\ \\hat{\\mathbf k}\\sin\\tfrac\\theta2\\right)\\]4 个数的平方和恒为 1。它没有奇异，插值平滑；\\(q\\) 和 \\(-q\\) 表示同一个姿态。',
        ex: { q: '\\(\\mathbf R=\\begin{bmatrix}0&0&1\\\\1&0&0\\\\0&1&0\\end{bmatrix}\\) 相当于绕哪根轴转多少度？', s: ['迹为 0：\\(\\theta=\\arccos\\frac{0-1}{2}=120^\\circ\\)', '\\(2\\sin120^\\circ=\\sqrt3\\)', '\\(\\hat{\\mathbf k}=\\frac{1}{\\sqrt3}(1-0,\\ 1-0,\\ 1-0)\\)'], a: '绕 \\((1,1,1)/\\sqrt3\\) 转 120°。三根轴轮流换位：x→y→z→x' },
        mis: '四元数的 4 个数就是轴的 3 个数加角度——中间隔着半角的正弦、余弦，不能直接读。',
        scene: '3d', cam: { target: [0, 0, .1], r: 4.8, th: -.8, ph: .4 },
        knobs: [{ k: 'az', label: '竹签方位', min: 0, max: 360, step: 1, val: 45, fmt: v => v + '°' }, { k: 'el', label: '竹签仰角', min: -90, max: 90, step: 1, val: 35, fmt: v => v + '°' }, { k: 'th', label: '\\(\\theta\\)', min: 0, max: 360, step: 1, val: 120, fmt: v => v + '°' }],
        build(w, s) { w.ground({ size: 4, step: .5, z: -1 }); w.frame(I(4), 1.5, { op: .28, r: .014 }); s.p = plane(w); s.f = w.frame(I(4), 1.05); s.k = w.arrow([0, 0, 0], [0, 0, 1], { c: 'yellow', r: .035 }); s.lab = w.label('k', '\\(\\hat{\\mathbf k}\\)', [0, 0, 0], 'gold'); },
        tick(w, s, t) { const a = rad(s.az), e = rad(s.el), k = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)]; s.kv = k; const R = axisAngle(k, rad(s.th) * seg(t, .3, 2.4)); s.p.set(rt(R, [0, 0, 0])); s.f.set(rt(R, [0, 0, 0])); s.k.set(LA.scale(k, -1.6), LA.scale(k, 1.8)); s.lab.at(LA.scale(k, 1.92)); },
        info(s) { const k = s.kv || [0, 0, 1], h = rad(s.th) / 2, q = [Math.cos(h), ...LA.scale(k, Math.sin(h))]; return `轴 \\(\\hat{\\mathbf k}\\) = (${k.map(x => fmt(x)).join(', ')})<br>四元数 (w, x, y, z) = (<b>${q.map(x => fmt(x)).join(', ')}</b>)`; }
      },
      {
        sec: 'D 三种记法', title: '四种记法，各有各的位置', noterm: ['奇异'],
        q: '矩阵、三个角、轴角、四元数，到底该用哪个？',
        body: '<table><tr><th>记法</th><th>几个数</th><th>长处</th><th>短处</th></tr><tr><td>旋转矩阵</td><td>9</td><td>换算、连乘最方便</td><td>有 6 个约束，数值误差会让它慢慢"变形"</td></tr><tr><td>RPY / 欧拉角</td><td>3</td><td>人能看懂</td><td>万向锁；顺序约定多</td></tr><tr><td>轴角</td><td>3（或 4）</td><td>几何意义清楚，误差好定义</td><td>θ=0 时轴不确定</td></tr><tr><td>四元数</td><td>4</td><td>没有奇异，插值平滑</td><td>不直观；q 和 −q 是同一姿态</td></tr></table>这门课推导几乎都用<b>旋转矩阵</b>；看示教器用 RPY；写程序存姿态用四元数。',
        bodyS: '同一个地点，可以说门牌号、经纬度，也可以在地图上指一指。姿态也一样：<br>• <b>算</b>的时候用旋转矩阵（像经纬度，方便计算）<br>• 给<b>人看</b>的时候用 RPY（像门牌号，好懂）<br>• 程序里<b>存和插值</b>用四元数（像机器读的二维码）<br>四条路径终点相同，画面里四个仪表显示的是<b>同一个姿态</b>。',
        one: '计算用矩阵，给人看用 RPY，存储和插值用四元数。', next: '姿态说清楚了，位置呢？下一章把"朝哪边"和"在哪里"装进同一个 4×4 矩阵。',
        scene: '2d', view: { x: [0, 10], y: [0, 6.4] },
        draw(g, s, t) {
          const a = 25, b = 30 + 20 * Math.sin(t * .6), c = 60 * Math.sin(t * .35), R = mul(rotz(rad(c)), roty(rad(b)), rotx(rad(a))), w = LA.logSO3(R), th = LA.norm(w), k = LA.unit(w), q = [Math.cos(th / 2), ...LA.scale(k, Math.sin(th / 2))];
          const B = [[.2, 3.4, '旋转矩阵（9 个数）', 'blue'], [5.2, 3.4, 'RPY（3 个角）', 'red'], [.2, .3, '轴角（轴 + 角）', 'gold'], [5.2, .3, '四元数（4 个数）', 'green']];
          B.forEach(([x, y, n, col]) => { g.rect(x, y, 4.6, 2.8, { fill: 'panel', c: col, w: 2, r: 14 }); g.text(x + .25, y + 2.45, n, { align: 'left', bold: 1, c: col, bg: false }); });
          R.forEach((r, i) => r.forEach((v, j) => g.text(1.3 + j * 1.2, 5.15 - i * .62, fmt(v), { mono: 1, bold: 1, fs: 17, bg: false }))); g.line(.62, 5.5, .62, 3.55, { w: 2.5 }); g.line(4.38, 5.5, 4.38, 3.55, { w: 2.5 });
          [['roll', a], ['pitch', b], ['yaw', c]].forEach(([n, v], i) => { const x = 6.15 + i * 1.35, y = 4.55; g.circle(x, y, .52, { c: 'line', w: 2 }); g.arrow(x, y, x + .5 * Math.cos(rad(v)), y + .5 * Math.sin(rad(v)), { c: 'red' }); g.text(x, y - .52, n, { fs: 13, c: 'mut', dy: 14, bg: false }); g.text(x, y + .52, fmt(v, 0) + '°', { bold: 1, dy: -12, bg: false }); });
          g.circle(1.35, 1.45, .8, { c: 'line', w: 2 }); g.arrow(1.35, 1.45, 1.35 + .95 * (k[0] - .45 * k[1]), 1.45 + .95 * (k[2] - .25 * k[1]), { c: 'yellow', w: 5 }); g.text(g.narrow ? 2.35 : 2.6, 1.85, `轴${g.narrow ? '\n' : ' '}(${k.map(x => fmt(x, 1)).join(g.narrow ? ',' : ', ')})`, { align: 'left', bold: 1, fs: g.narrow ? 11 : 13, bg: false }); g.text(2.6, 1.2, `角 ${fmt(LA.deg(th), 0)}°`, { align: 'left', bold: 1, fs: 18, c: 'gold', bg: false });
          g.bars(5.7, 1.5, 3.6, .9, q.map(Math.abs), { max: 1, labels: ['w', 'x', 'y', 'z'], c: i => ['ink', 'red', 'green', 'blue'][i] }); q.forEach((v, i) => g.text(6.15 + i * .9, .75, fmt(v), { mono: 1, bold: 1, fs: 13, bg: false }));
        }
      }
    ],
    quiz: [
      { q: '\\({}^{A}_{B}\\mathbf R\\) 的第 1 列表示什么？', o: ['A 的 x 轴在 B 里的方向', 'B 的 x 轴在 A 里的方向', '点 p 在 A 里的坐标', 'B 的原点在 A 里的位置'], a: 1, e: '左上角 A 是观察者，左下角的 B 是被观察的坐标系。列 = 被观察者的轴。原点位置不在旋转矩阵里，要等下一章的齐次变换。' },
      { q: '下面哪个是合法的旋转矩阵？', o: ['\\(\\begin{bmatrix}0&-1\\\\1&0\\end{bmatrix}\\)', '\\(\\begin{bmatrix}1&0\\\\0&-1\\end{bmatrix}\\)', '\\(\\begin{bmatrix}1&1\\\\0&1\\end{bmatrix}\\)', '\\(\\begin{bmatrix}2&0\\\\0&0.5\\end{bmatrix}\\)'], a: 0, e: '\\(\\begin{bmatrix}0&-1\\\\1&0\\end{bmatrix}\\) 就是转 90°。对角线为 1、−1 的是镜像（行列式 −1）；右上角多一个 1 的是剪切，列不垂直；对角线为 2、0.5 的行列式虽是 1，但会拉长和压扁。' },
      { q: '物体先绕固定 z 轴转 \\(\\mathbf R_z\\)，再绕<b>自己当前的</b> y 轴转 \\(\\mathbf R_y\\)。总旋转是？', o: ['\\(\\mathbf R_y\\mathbf R_z\\)', '\\(\\mathbf R_z+\\mathbf R_y\\)', '\\(\\mathbf R_z\\mathbf R_y\\)', '两种写法都对'], a: 2, e: '绕自身轴，新矩阵写在右边：\\(\\mathbf R_z\\mathbf R_y\\)。如果绕的是固定 y 轴，才写成 \\(\\mathbf R_y\\mathbf R_z\\)。' },
      { q: '旋转矩阵有 9 个数，为什么只有 3 个自由度？', o: ['因为行列式必须等于 +1', '因为 9 个数受 6 个约束', '因为空间本身就是三维的', '因为转置等于逆，只剩一半'], a: 1, e: '三列各长 1（3 个约束），两两垂直（又 3 个），9 − 6 = 3。行列式的符号只是在两支里选一支，不减少自由度。也和空间几维没直接关系：平面旋转在二维里，自由度却只有 1。' },
      { q: '用 RPY 角时，哪种情况会出现万向锁？', o: ['roll = ±90°', 'yaw = ±90°', '三个角都为 0', 'pitch = ±90°'], a: 3, e: '中间那次旋转到 ±90° 时，第一根和第三根转轴重合。对 RPY（固定 XYZ），中间的是 pitch。' }
    ],
    drills: [
      { en: R`Frame {B} initially coincides with frame {A}. It is first rotated by 30° about \(\hat{\mathbf z}_B\), and then by 45° about the rotated axis \(\hat{\mathbf x}_B\). Compute \({}^{A}_{B}\mathbf R\).`, q: '坐标系 {B} 起初与 {A} 重合。先绕 \\(\\hat{\\mathbf z}_B\\) 转 30°，再绕转过之后的 \\(\\hat{\\mathbf x}_B\\) 转 45°。求 \\({}^{A}_{B}\\mathbf R\\)。', s: ['两次都绕自身轴，所以依次右乘：\\({}^{A}_{B}\\mathbf R=\\mathbf R_z(30^\\circ)\\,\\mathbf R_x(45^\\circ)\\)', '代入：\\(\\begin{bmatrix}0.866&-0.5&0\\\\0.5&0.866&0\\\\0&0&1\\end{bmatrix}\\begin{bmatrix}1&0&0\\\\0&0.707&-0.707\\\\0&0.707&0.707\\end{bmatrix}\\)', '逐行相乘，第一行：\\((0.866,\\ -0.5\\times0.707,\\ 0.5\\times0.707)=(0.866,-0.354,0.354)\\)'], a: '\\({}^{A}_{B}\\mathbf R=\\begin{bmatrix}0.866&-0.354&0.354\\\\0.5&0.612&-0.612\\\\0&0.707&0.707\\end{bmatrix}\\)' },
      { en: R`Given \({}^{A}_{B}\mathbf R=\mathbf R_z(90^\circ)\) and \({}^{A}\mathbf p=(1,2,3)\), where the origins of the two frames coincide. Compute \({}^{B}\mathbf p\).`, q: '已知 \\({}^{A}_{B}\\mathbf R=\\mathbf R_z(90^\\circ)\\)，\\({}^{A}\\mathbf p=(1,2,3)\\)，两坐标系原点重合。求 \\({}^{B}\\mathbf p\\)。', s: ['要从 A 换到 B，用逆，也就是转置：\\({}^{B}\\mathbf p=({}^{A}_{B}\\mathbf R)^{\\top}\\,{}^{A}\\mathbf p\\)', '\\(\\begin{bmatrix}0&1&0\\\\-1&0&0\\\\0&0&1\\end{bmatrix}\\begin{bmatrix}1\\\\2\\\\3\\end{bmatrix}\\)'], a: '\\({}^{B}\\mathbf p=(2,-1,3)\\)' },
      { en: R`Is the matrix \(\mathbf M=\begin{bmatrix}0.6&-0.8&0\\0.8&0.6&0\\0&0&-1\end{bmatrix}\) a rotation matrix? Justify your answer.`, q: '矩阵 \\(\\mathbf M=\\begin{bmatrix}0.6&-0.8&0\\\\0.8&0.6&0\\\\0&0&-1\\end{bmatrix}\\) 是旋转矩阵吗？说明理由。', s: ['检查列：长度都是 1（\\(0.6^2+0.8^2=1\\)），两两点积为 0，所以 \\(\\mathbf M^{\\top}\\mathbf M=\\mathbf I\\)', '检查行列式：\\((0.36+0.64)\\times(-1)=-1\\)'], a: '不是。它正交但行列式为 −1，包含一次镜像，刚体转动做不到。' }
    ],
    summary: [
      { t: '谁在看', d: '坐标必须写明观察者，左上角标', f: '{}^{A}\\mathbf p' },
      { t: '旋转矩阵', d: '列 = 新轴在旧坐标系里的方向', f: '{}^{A}\\mathbf p={}^{A}_{B}\\mathbf R\\,{}^{B}\\mathbf p' },
      { t: '两条性质', d: '不变形、不翻面；逆 = 转置', f: '\\mathbf R^{-1}=\\mathbf R^{\\top},\\ \\det\\mathbf R=1' },
      { t: '顺序', d: '固定轴左乘，自身轴右乘', f: '\\mathbf R_z\\mathbf R_x\\neq\\mathbf R_x\\mathbf R_z' },
      { t: '三个角', d: '直观，但 pitch = ±90° 时万向锁', f: '\\mathbf R_z(\\gamma)\\mathbf R_y(\\beta)\\mathbf R_x(\\alpha)' },
      { t: '轴角 / 四元数', d: '一根轴转一次；没有奇异', f: 'q=(\\cos\\tfrac\\theta2,\\hat{\\mathbf k}\\sin\\tfrac\\theta2)' }
    ],
    read: [
      { b: 'craig', s: '第 2 章 2.2、2.8 节', t: '读位置与姿态的矩阵表示，再看欧拉角和轴角' },
      { b: 'mr', s: '第 3 章 3.2 节', t: '从另一条路看旋转矩阵和轴角' }
    ]
  });
})();
