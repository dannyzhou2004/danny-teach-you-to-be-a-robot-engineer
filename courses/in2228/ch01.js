/* IN2228 第 1 章：直觉总览 + 向量空间、基、秩、核与像、内积 */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, det, dot, fmt, seg, clamp, range, lerp, rad } = LA, PI = Math.PI;
  /* 用给定的两列向量画一张斜格子 */
  const lattice = (g, a, b, n, o) => { for (let i = -n; i <= n; i++) { g.line(a[0] * i - b[0] * n, a[1] * i - b[1] * n, a[0] * i + b[0] * n, a[1] * i + b[1] * n, o); g.line(b[0] * i - a[0] * n, b[1] * i - a[1] * n, b[0] * i + a[0] * n, b[1] * i + a[1] * n, o); } };

  RCI.chapter(1, {
    title: '从两张照片到三维', en: 'From Photos to 3D: Vector Spaces, Rank, Kernel',
    intro: { need: '会加减向量、会算"矩阵乘向量"就行。每个线性代数概念都会配一个小数字例子，从头讲。', goals: ['说清楚一张照片丢掉了什么，两张为什么能找回来', '判断几个向量是不是线性无关，写出一组基，并在两组基之间换算坐标', '求一个矩阵的秩、核（零空间）和像，并用秩–零化度定理检查', '用内积算长度和夹角，说出"正交"在公式里是什么样'] },
    steps: [
      {
        sec: 'A 直觉', title: '一张照片丢掉了什么',
        q: '照片是平的，世界是立体的。拍照的时候，丢掉的是哪一个数？',
        why: ['这门课只有一个大问题：从照片反推三维世界和相机的位置。', '先看清丢了什么，才知道后面每个公式在补什么。', '日常：照片里分不清是"小汽车模型在眼前"还是"真汽车在远处"｜机器人：只有一个摄像头的扫地机，单看一帧并不知道墙离它几米'],
        g: { q: '把一个小球沿着"镜头到小球"的这条视线往远处推，它在照片里的位置会怎么变？', o: ['往照片中心移动', '原地不动', '往照片边缘移动'], a: 1, why: '同一条视线上的所有点，都从同一个地方穿过像平面。位置不动，变小的只是球看上去的大小。' },
        body: $`蓝色棱锥是相机：顶点是<b>光心</b>，小方框是<b>像平面</b>。粉色小球 \(\mathbf X\) 和光心连一条线，这条线穿过像平面的地方就是它的像 \(\mathbf x\)。<br>拖动深度 \(\lambda\)：小球在视线上跑，\(\mathbf x\) 一动不动。所以照片留下了<b>方向</b>（两个数），丢掉了<b>深度</b>（一个数）：\[\text{3 个数}\ (X,Y,Z)\ \longrightarrow\ \text{2 个数}\ (x,y)\]`,
        bodyS: '闭上一只眼，伸手去捏远处的路灯。手指和路灯"碰到一起"了，其实差了几十米。<br>一只眼睛只知道东西在<b>哪个方向</b>，不知道<b>有多远</b>。画面里那条黄线就是"方向"，小球在线上怎么滑，照片都看不出来。',
        one: '一张照片只记下方向，丢掉了深度。', next: '丢掉的深度，怎么找回来？',
        note: '这里把镜头当成一个点（针孔模型），也没画镜头畸变。第 4 章会补上。',
        scene: '3d', cam: { target: [.2, 2.6, 1], r: 6.6, th: -.42, ph: .34 },
        knobs: [{ k: 'lam', label: $`深度 \(\lambda\)`, min: 1.6, max: 5.6, step: .1, val: 3 }],
        build(w, s) {
          w.ground({ size: 8, step: 1 }); s.T = L.look([0, 0, 1.2], [0, 4, 1.2]); w.camera3(s.T, { d: 1, w: 1.3, h: .95, label: '相机' });
          s.x = [.34, -.2]; s.ray = w.line([LA.t(s.T), L.on(s.T, s.x, 6)], { c: 'yellow', r: .012 }); s.X = w.sphere([0, 0, 0], .11, { c: 'pink' }); s.i = w.sphere(L.on(s.T, s.x, 1), .045, { c: 'red' });
          s.lX = w.label('X', '小球 \\(\\mathbf X\\)', [0, 0, 0], 'dark'); w.label('x', '像 \\(\\mathbf x\\)', L.on(s.T, s.x, 1), 'red');
        },
        tick(w, s) { const p = L.on(s.T, s.x, s.lam); s.X.at(p); s.lX.at(add(p, [0, 0, .12])); s.ray.show(!s.locked); s.i.show(!s.locked); w.S.lab.x.show(!s.locked); s.Xw = p; },
        info: s => s.Xw ? `小球离镜头（沿朝前方向）：<b>${fmt(s.lam, 1)} m</b><br>照片里的位置：(${fmt(s.x[0])}, ${fmt(s.x[1])})，一直不变` : ''
      },
      {
        sec: 'A 直觉', title: '第二张照片把深度找回来',
        why: ['上一步：一张照片把点锁在一条线上，线上哪一点不知道。', '换个地方再拍一张，得到第二条线，两条线交于一点。', '日常：人有两只眼睛，所以能准确地把线穿进针眼｜机器人：无人机边飞边拍，用前后两帧估算到障碍物的距离'],
        q: '再拍一张，能知道小球在线上的哪个位置吗？',
        body: $`橙色是第二个相机。真正的小球在两张照片里的像分别是 \(\mathbf x_1\) 和 \(\mathbf x_2\)。<br>灰球是"猜的位置"：它总在第一条视线上，所以相机 1 永远挑不出错；可它在相机 2 里的像（灰点）会跑。只有深度猜对时，灰点才和红点 \(\mathbf x_2\) 重合。<br>拖动猜测深度，把误差调到 0。这就是<b>三角化</b>。但它要求先知道两台相机的相对位置，这正是后面几章要算的。`,
        bodyS: '朋友站在你旁边几步远。你说"气球在我正前方这个方向"，他说"在我看是那个方向"。两个人各指一条线，<b>线的交点</b>就是气球。<br>前提是知道你们俩站在哪、朝哪看。画面里拖动灰球，只有一个位置让两台相机都满意。',
        one: '两条视线的交点就是三维点，前提是知道两台相机的关系。', next: '那相机的关系从哪来？整门课怎么一步步走到结果？',
        scene: '3d', cam: { target: [.6, 2.3, 1], r: 6.8, th: -1.0, ph: .5 },
        knobs: [{ k: 'lam', label: '猜测深度', min: 1.6, max: 5, step: .05, val: 2 }],
        build(w, s) {
          w.ground({ size: 8, step: 1 }); s.X = [.75, 3.2, 1.45]; s.T1 = L.look([0, 0, 1.1], [.2, 4, 1.1]); s.T2 = L.look([1.9, .3, 1.1], [.6, 4, 1.1]);
          w.camera3(s.T1, { d: .8, w: 1, h: .75, label: '相机 1' }); w.camera3(s.T2, { d: .8, w: 1, h: .75, c: 'orange', label: '相机 2' });
          s.x1 = L.proj(s.T1, s.X); s.x2 = L.proj(s.T2, s.X); w.line([LA.t(s.T1), L.on(s.T1, s.x1, 5.4)], { c: 'blue', r: .009 }); s.r2 = w.line([LA.t(s.T2), s.X], { c: 'orange', r: .009 });
          w.sphere(s.X, .08, { c: 'pink' }); w.sphere(L.on(s.T1, s.x1, .8), .035, { c: 'red' }); w.sphere(L.on(s.T2, s.x2, .8), .035, { c: 'red' }); s.G = w.sphere(s.X, .12, { c: 'gray', op: .6 }); s.gi = w.sphere(s.X, .04, { c: 'gray' }); s.gr = w.line([s.X, s.X], { c: 'gray', dash: true });
          w.label('X', '真实位置', add(s.X, [0, 0, .1]), 'dark'); s.lg = w.label('g', '猜的位置', s.X, 'dim'); w.label('x2', '\\(\\mathbf x_2\\)', L.on(s.T2, s.x2, .8), 'red');
        },
        tick(w, s) { const p = L.on(s.T1, s.x1, s.lam), q = L.proj(s.T2, p), P = L.on(s.T2, q, .8); s.G.at(p); s.gi.at(P); s.gr.set([LA.t(s.T2), p]); s.lg.at(add(p, [0, 0, -.35])); s.e = Math.hypot(q[0] - s.x2[0], q[1] - s.x2[1]); },
        info: s => `真实深度 ${fmt(s.x1 ? s.x1[2] : 0)}，猜测 ${fmt(s.lam)}<br>相机 2 里灰点和红点的距离：<b class="${s.e < .012 ? 'ok' : 'no'}">${fmt(s.e || 0, 3)}</b>${s.e < .012 ? '　两台相机都满意' : ''}`
      },
      {
        sec: 'A 直觉', title: '整门课的流水线',
        q: '相机关系也不知道的时候，怎么从照片一步步算到三维？',
        body: $`画面里是真的在算：同一栋房子拍两张 → 找到同一个角在两张里的位置（<b>对应点</b>）→ 只靠这些对应点反推<b>相机怎么动的</b> → 三角化出<b>三维点</b>。<ul><li>第 1–2 章：线性代数工具</li><li>第 3–5 章：运动、投影、标定的数学模型</li><li>第 6 章：找对应点</li><li>第 7–9 章：两张图算运动和结构</li><li>第 10–11 章：很多张图一起算、一起优化</li><li>第 12–14 章：实时 SLAM（同时定位与建图）、稠密表面、新方法</li></ul>`,
        bodyS: '像破案：先收集<b>同一个人</b>在两个监控画面里的位置（对应点），再推断两个摄像头装在哪、朝哪（相机运动），最后把人的真实路线画到地图上（三维点）。<br>四块画面从左上到右下，就是这四步，数字都是现算的。',
        one: '照片 → 对应点 → 相机运动 → 三维点 → 优化 → 稠密表面。', next: '第一件工具是什么？先从"向量"和"向量能走到哪"说起。',
        mis: '必须先量好相机的位置才能重建——对应点够多（8 对就够线性方法用），相机运动可以从照片里算出来，只差一个整体尺度。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { const h = L.house([0, 5, 0], 1, .5); s.h = h; s.T1 = L.look([-1.3, 0, 1.6], [0, 5, .8]); s.T2 = L.look([1.5, .4, 1.2], [0, 5, .8]); const f = p => [p[0] * 1.7, p[1] * 1.7]; s.f = f; s.a = h.P.map(p => L.proj(s.T1, p).slice(0, 2)); s.b = h.P.map(p => L.proj(s.T2, p).slice(0, 2)); const r = L.eight(s.a, s.b), m = L.best(r.E, s.a, s.b); s.m = m; const g0 = L.rel(s.T1, s.T2), k = norm(LA.t(g0)); s.err = L.rotErr(m.R, LA.R(g0)); s.Y = s.a.map((p, i) => scale(L.tri(p, s.b[i], m.R, m.T).X, k)); s.g = m; s.kk = k; },
        draw(g, s, t) {
          const A = [seg(t, 0, .8), seg(t, 1.2, 2), seg(t, 2.4, 3.2), seg(t, 3.6, 4.4)], bx = [[.1, 4.2], [5.2, 4.2], [.1, .1], [5.2, .1]], tt = ['① 两张照片', g.narrow ? '② 对应点' : '② 对应点（箭头 = 从图 1 到图 2）', '③ 反推相机运动（俯视）', '④ 三角化出三维点']; bx.forEach(([x, y], i) => { g.rect(x, y, 4.7, 3.5, { fill: 'panel', c: 'line', w: 1.5, r: 12, a: .3 + .7 * A[i] }); g.text(x + .15, y + 3.27, tt[i], { align: 'left', bold: 1, bg: false, c: ['blue', 'green', 'orange', 'pink'][i], a: .3 + .7 * A[i] }); });
          const wire = (q, P, o) => s.h.E.forEach(([i, j]) => g.line(...q(P[i]), ...q(P[j]), o)), at = (cx, cy, k) => p => [cx + p[0] * k, cy - p[1] * k];
          if (A[0] > 0) { [[1.3, s.a, 'blue'], [3.6, s.b, 'orange']].forEach(([cx, P, c]) => { g.rect(cx - 1.05, 4.75, 2.1, 1.9, { c, w: 2, r: 6, a: A[0] }); wire(at(cx, 5.75, 3.3), P, { c, w: 2, a: A[0] }); }); g.text(1.3, 4.52, '图 1', { c: 'blue', fs: 12, bg: false }); g.text(3.6, 4.52, '图 2', { c: 'orange', fs: 12, bg: false }); }
          if (A[1] > 0) { const q = at(7.55, 5.7, 4.2); wire(q, s.a, { c: 'blue', w: 1, a: .35 }); s.a.forEach((p, i) => { const e = lerp(p, s.b[i], A[1]); g.arrow(...q(p), ...q(e), { c: 'green', w: 2.5 }); g.dot(...q(p), { r: 4, c: 'blue' }); }); }
          if (A[2] > 0) { const q = p => [2.45 + p[0] * .5, .45 + p[1] * .5], cam = (T, c, n) => { const o = LA.t(T), l = L.on(T, [-.35, 0], 1.3), r = L.on(T, [.35, 0], 1.3); g.poly([q(o), q(l), q(r)], { c, fill: c, fa: .15, w: 2, a: A[2] }); g.text(...q(o), n, { c, bold: 1, dy: 14, fs: 12, bg: false }); }; cam(s.T1, 'blue', '相机 1'); const g2 = LA.rt(s.m.R, scale(s.m.T, s.kk)), T2 = mul(s.T1, LA.invT(g2)); cam(T2, 'orange', '算出的相机 2'); s.h.E.forEach(([i, j]) => g.line(...q(s.h.P[i]), ...q(s.h.P[j]), { c: 'mut', w: 1.2, a: .6 * A[2] })); g.arrow(...q(LA.t(s.T1)), ...q(LA.t(T2)), { c: 'teal', w: 2.5, a: A[2] }); }
          if (A[3] > 0) { const a = t * .5, m = [0, 1, 2].map(k => LA.mean(s.Y.map(p => p[k]))), R = LA.roty(a), q = p => { const v = mul(R, sub(p, m)); return [7.55 + v[0] * .95, 1.6 - v[1] * .95 - v[2] * .22]; }; wire(q, s.Y, { c: 'pink', w: 2.5, a: A[3] }); s.Y.forEach(p => g.dot(...q(p), { r: 4, c: 'pink', a: A[3] })); }
        },
        info: s => s.err == null ? '' : `八点算法只用 10 对对应点，算出的旋转和真实值相差 <b>${fmt(s.err, 4)}°</b>（没有噪声时）`
      },
      {
        sec: 'B 向量空间', title: '向量空间：什么样的集合配叫这个名字',
        why: ['后面所有未知量（点、运动、本质矩阵）都当成向量来解方程。', '知道"解的集合长什么样"，才知道要几张图、几对点。', '日常：调色时用几种颜料按比例混合，能混出的所有颜色｜工程里：八点算法的答案就是一个 9 维空间里的一条直线'],
        g: { q: '平面上一条<b>不过原点</b>的直线，上面所有的点算不算一个向量空间（子空间）？', o: ['算，直线是无限长的', '不算，乘以 0 就跑出去了', '算，线上任意两点相加还在线上'], a: 1, why: '向量空间里任何向量乘以 0 都要留在里面，也就是必须包含原点。不过原点的直线做不到。' },
        q: '几个向量随意组合，能走到哪些地方？',
        body: $`<b>线性组合</b>：\(a\,\mathbf v_1+b\,\mathbf v_2\)，每个向量先缩放再相加。所有线性组合的集合叫<b>张成</b>，记作 \(\mathrm{span}(\mathbf v_1,\mathbf v_2)\)。<br><b>向量空间</b>：对加法和数乘<b>封闭</b>的集合，也就是任取 \(\mathbf u,\mathbf v\in V\)、\(a,b\in\mathbb R\)，都有 \(a\mathbf u+b\mathbf v\in V\)。一个向量空间里面又满足这条的小集合叫<b>子空间</b>。所以子空间一定过原点：取 \(a=b=0\) 就行。<br>拖动 \(a,b\)，看终点能不能到达每个地方。`,
        bodyS: '手里有两支"步伐"：红的一步往右前，绿的一步往左前。允许走几步半步，也允许倒着走。<br>只要两支步伐不在同一条线上，整块操场都能走到。<b>能走到的全部地方</b>，就叫张成。两脚不动（都走 0 步）也算一种走法，所以起点一定在里面。',
        one: '向量空间 = 对相加和缩放封闭的集合，一定包含原点。', next: '如果两支步伐方向相同，还能走满整个平面吗？',
        scene: '2d', view: { x: [-4, 5], y: [-3, 4.4] },
        knobs: [{ k: 'a', label: $`\(a\)（红）`, min: -2, max: 2, step: .1, val: 1.5 }, { k: 'b', label: $`\(b\)（绿）`, min: -2, max: 2, step: .1, val: 1.2 }],
        draw(g, s, t) {
          const u = [2, .6], v = [-.5, 1.5], k = seg(t, .2, 1.2), m = seg(t, 1.3, 2.3), A = scale(u, s.a * k), P = add(A, scale(v, s.b * m)); g.clip(() => lattice(g, u, v, 5, { c: 'line', w: 1, a: .7 })); if (s.locked) { g.line(-4, 3.4, 5, .4, { c: 'purple', w: 4 }); g.dot(0, 0, { r: 6, label: '原点', dy: 16 }); return; }
          g.arrow(0, 0, ...u, { c: 'red', w: 2, a: .35, label: 'v₁' }); g.arrow(0, 0, ...v, { c: 'green', w: 2, a: .35, label: 'v₂' }); g.arrow(0, 0, ...A, { c: 'red', w: 5 }); g.arrow(...A, ...P, { c: 'green', w: 5 }); g.arrow(0, 0, ...P, { c: 'blue', w: 3 }); g.dot(...P, { r: 7, c: 'blue', label: 'a v₁ + b v₂', dy: -18 }); g.dot(0, 0, { r: 5, label: '原点', dy: 15 }); s.P = P;
        },
        info: s => `终点 = ${fmt(s.a, 1)}·(2, 0.6) + ${fmt(s.b, 1)}·(−0.5, 1.5) = <b>(${fmt(2 * s.a - .5 * s.b)}, ${fmt(.6 * s.a + 1.5 * s.b)})</b>`
      },
      {
        sec: 'B 向量空间', title: '线性无关与基：没有一个是多余的',
        why: ['上一步：几个向量能张成一片空间，但可能有多余的。', '去掉多余的，剩下的个数就是空间的维数，也是未知数的真正个数。', '日常：红、黄、蓝颜料已有，再买橙色并不能调出新颜色｜工程里：两条方程其实是同一条，等于少了一条'],
        q: '怎么判断一组向量里有没有多余的？',
        body: $`<b>线性无关</b>：\(\sum_i a_i\mathbf v_i=\mathbf 0\) 只有全零解 \(a_i=0\)。反过来，只要有一组不全为零的系数让和为零，就<b>线性相关</b>，其中一个能用别的拼出来。<br><b>基</b>：线性无关、又能张成整个空间的一组向量。基里向量的个数叫<b>维数</b>。两件常用的事：<br>• 同一个向量用一组基表示，系数<b>唯一</b>；<br>• \(\mathbb R^n\) 里 \(n\) 个向量是基，等价于把它们排成矩阵后<b>行列式不为 0</b>。<br>拖动两个箭头，让它们转到同一条线上，格子会塌成一条线。`,
        bodyS: '两根筷子搭成十字，能撑起一张桌布；两根筷子并排叠在一起，桌布就塌成一条绳子。<br><b>线性无关</b>就是"每根都撑出了新方向"。黄色平行四边形的面积就是行列式：面积变成 0，说明其中一根是多余的。',
        one: '线性无关 = 只有全零组合能得到零；基 = 刚好够用的一组。', next: '同一个点，换一组基，坐标怎么变？',
        ex: { q: $`\(\mathbf v_1=(1,0,1),\ \mathbf v_2=(0,1,1),\ \mathbf v_3=(1,1,2)\) 线性无关吗？`, s: [$`设 \(a\mathbf v_1+b\mathbf v_2+c\mathbf v_3=\mathbf 0\)，按分量写：\(a+c=0,\ b+c=0,\ a+b+2c=0\)`, $`前两条给出 \(a=b=-c\)，代入第三条：\(-c-c+2c=0\)，恒成立，所以 \(c\) 可以任取`, $`取 \(c=-1\)：\(\mathbf v_1+\mathbf v_2-\mathbf v_3=\mathbf 0\)`], a: $`线性相关，\(\mathbf v_3=\mathbf v_1+\mathbf v_2\)，三个向量只张成一个平面（2 维）` },
        mis: '两两不平行就线性无关——三个向量两两不平行，也可能躺在同一个平面里，像例题那样。',
        drag: '拖动红点和绿点', scene: '2d', view: { x: [-4, 5], y: [-3, 4.4] },
        init(s) { s.u = [2.4, .6]; s.v = [-.4, 1.9]; },
        draw(g, s) { const d = det([[s.u[0], s.v[0]], [s.u[1], s.v[1]]]); s.d = d; g.clip(() => lattice(g, s.u, s.v, 6, { c: Math.abs(d) < .25 ? 'red' : 'line', w: 1.2 })); g.poly([[0, 0], s.u, add(s.u, s.v), s.v], { fill: 'gold', fa: .22, c: 'gold', w: 1.5 }); g.text(...scale(add(s.u, s.v), .5), '面积 ' + fmt(Math.abs(d)), { c: 'gold', bold: 1 }); g.arrow(0, 0, ...s.u, { c: 'red', w: 5 }); g.arrow(0, 0, ...s.v, { c: 'green', w: 5 }); g.handle('u', s.u, { c: 'red', label: 'v₁' }); g.handle('v', s.v, { c: 'green', label: 'v₂' }); },
        info: s => `行列式 = <b>${fmt(s.d || 0)}</b>　${Math.abs(s.d) < .25 ? '<span class="no">几乎共线：张成的只是一条线，不是平面的基</span>' : '<span class="ok">线性无关，是平面的一组基</span>'}`
      },
      {
        sec: 'B 向量空间', title: '换一组基：点没动，坐标变了',
        why: ['上一步：基有很多组，都能用。', '相机坐标、世界坐标就是两组不同的基，换算天天要做。', '日常：同一家店，"往东 300 米再往北 200 米"和"沿斜街走 2 个路口"说的是一处｜工程里：选对基，矩阵能变成对角的（下一章的 SVD 就是干这个）'],
        q: '基换了，同一个向量的坐标怎么算？',
        body: $`把新基 \(\mathbf b_1,\mathbf b_2\) 竖着排成矩阵 \(\mathbf B\)。向量 \(\mathbf x\) 在新基里的坐标 \(\boldsymbol\alpha\) 满足\[\mathbf x=\alpha_1\mathbf b_1+\alpha_2\mathbf b_2=\mathbf B\boldsymbol\alpha\ \Rightarrow\ \boldsymbol\alpha=\mathbf B^{-1}\mathbf x\]一个线性变换 \(\mathbf y=\mathbf A\mathbf x\) 换到新基里写，就是\[\mathbf A'=\mathbf B^{-1}\mathbf A\,\mathbf B\]从右往左读：新坐标换回旧坐标、做变换、再换成新坐标。`,
        bodyS: '同一颗钉子钉在桌上。用横平竖直的方格纸量，读数是 (3, 1)；把斜的方格纸盖上去再量，读数变成 (2, −1)。<br>钉子没动，换的是<b>方格纸</b>。转动或拉歪斜格子，看读数怎么跟着变。',
        one: $`新坐标 = 基矩阵的逆 × 旧坐标。`, next: '矩阵除了换坐标，还能"做动作"。它到底把空间怎么了？',
        hard: $`推导 \(\mathbf A'\)：设 \(\mathbf x=\mathbf B\boldsymbol\alpha\)、\(\mathbf y=\mathbf B\boldsymbol\beta\)。代入 \(\mathbf y=\mathbf A\mathbf x\) 得 \(\mathbf B\boldsymbol\beta=\mathbf A\mathbf B\boldsymbol\alpha\)，两边左乘 \(\mathbf B^{-1}\)：\[\boldsymbol\beta=\underbrace{\mathbf B^{-1}\mathbf A\mathbf B}_{\mathbf A'}\boldsymbol\alpha\]\(\mathbf A\) 和 \(\mathbf A'\) 叫<b>相似矩阵</b>，它们的行列式、迹、特征值都一样。`,
        ex: { q: $`新基 \(\mathbf b_1=(1,1),\ \mathbf b_2=(-1,1)\)，求 \(\mathbf x=(3,1)\) 的新坐标。`, s: [$`列方程：\(\alpha_1-\alpha_2=3,\ \ \alpha_1+\alpha_2=1\)`, $`相加：\(2\alpha_1=4\Rightarrow\alpha_1=2\)，于是 \(\alpha_2=-1\)`, $`验证：\(2(1,1)-1(-1,1)=(3,1)\)`], a: $`\(\boldsymbol\alpha=(2,-1)\)` },
        scene: '2d', view: { x: [-3, 5], y: [-2.6, 3.8] },
        knobs: [{ k: 'th', label: '转动新基', min: -60, max: 90, step: 1, val: 45, fmt: v => v + '°' }, { k: 'sh', label: '两轴夹角', min: 40, max: 140, step: 1, val: 90, fmt: v => v + '°' }],
        draw(g, s) { const a = rad(s.th), c = a + rad(s.sh), k = Math.SQRT2, u = [k * Math.cos(a), k * Math.sin(a)], v = [k * Math.cos(c), k * Math.sin(c)], x = [3, 1], al = LA.solve([[u[0], v[0]], [u[1], v[1]]], x); s.al = al; g.grid(1); g.clip(() => lattice(g, u, v, 6, { c: 'sky', w: 1, a: .7 })); g.arrow(0, 0, 1, 0, { c: 'gray', w: 3 }); g.arrow(0, 0, 0, 1, { c: 'gray', w: 3 }); const e = scale(u, al[0]); g.arrow(0, 0, ...e, { c: 'red', w: 4, a: .45 }); g.arrow(...e, ...x, { c: 'green', w: 4, a: .45 }); g.arrow(0, 0, ...u, { c: 'red', w: 4, label: 'b₁' }); g.arrow(0, 0, ...v, { c: 'green', w: 4, label: 'b₂' }); g.dot(...x, { r: 8, c: 'blue', label: 'x' }); },
        info: s => s.al ? `旧坐标：(3, 1)　新坐标：<b>(${fmt(s.al[0])}, ${fmt(s.al[1])})</b>` : ''
      },
      {
        sec: 'C 矩阵与秩', title: '矩阵 = 一个线性变换，列 = 基向量的去处',
        q: '一个矩阵乘上去，整个平面会发生什么？',
        body: $`<b>线性变换</b> \(f\) 满足 \(f(a\mathbf u+b\mathbf v)=a f(\mathbf u)+b f(\mathbf v)\)。它把直线变成直线，把平行的格子变成平行的格子，原点不动。每个线性变换都对应一个矩阵：\[\mathbf A=\begin{bmatrix}|&|\\ f(\mathbf e_1)&f(\mathbf e_2)\\|&|\end{bmatrix}\]第 1 列是 \(\mathbf e_1=(1,0)\) 的去处，第 2 列是 \(\mathbf e_2=(0,1)\) 的去处。\(m\times n\) 的矩阵把 \(\mathbb R^n\) 送到 \(\mathbb R^m\)。切换四种矩阵，看方格纸怎么变。`,
        bodyS: '把平面想成一张画了格子的橡皮膜。矩阵抓住两根箭头，拉到新位置，整张膜跟着动。<br>转、拉、斜都行，格子始终平行、间隔始终均匀。切到"压扁"：整张膜被拍成一条线，这种矩阵最危险，因为<b>拍扁之后就还原不回来了</b>。',
        one: '矩阵的列写着基向量被送到哪里。', next: '"压扁"到什么程度，用一个数怎么说？',
        mis: '平移也是线性变换——平移会移动原点，不满足线性。第 3 章会用多加一维的办法把它装进矩阵。',
        scene: '2d', view: { x: [-4, 4], y: [-3.2, 3.2] },
        knobs: [{ type: 'chips', k: 'm', label: '矩阵', opts: [['rot', '旋转'], ['str', '拉伸'], ['shear', '剪切'], ['flat', '压扁']], val: 'shear' }],
        draw(g, s, t) { const M = { rot: LA.rot2(.6), str: [[1.6, 0], [0, .7]], shear: [[1, .8], [0, 1]], flat: [[1, .5], [.6, .3]] }[s.m], k = seg(t % 6, .4, 2), A = lerp(LA.I(2)[0], M[0], k), B = lerp(LA.I(2)[1], M[1], k), Q = [A, B]; s.M = M; const a = [Q[0][0], Q[1][0]], b = [Q[0][1], Q[1][1]]; g.grid(1); g.clip(() => lattice(g, a, b, 5, { c: 'sky', w: 1.3 })); g.poly([[0, 0], a, add(a, b), b], { fill: 'gold', fa: .25, c: 'gold' }); g.arrow(0, 0, ...a, { c: 'red', w: 5, label: 'f(e₁)' }); g.arrow(0, 0, ...b, { c: 'green', w: 5, label: 'f(e₂)' }); },
        info: s => s.M ? $`\(\mathbf A=` + LA.tex(s.M) + $`\)　行列式 = <b>` + fmt(det(s.M)) + '</b>（面积放大几倍）' : ''
      },
      {
        sec: 'C 矩阵与秩', title: '秩：变换之后还剩几维',
        why: ['上一步：有些矩阵会丢信息。', '秩就是输出空间的维数，也是真正有用的方程条数。', '日常：三种颜料里有一种能用另外两种调出来，能调出的颜色并没有变多｜这门课里：本质矩阵的秩是 2，多视图矩阵的秩是 1，考试反复用'],
        g: { q: $`三维物体乘上一个 \(3\times3\) 矩阵，它的第 3 列 = 第 1 列 + 第 2 列。变换后的物体是什么样子？`, o: ['还是立体的，只是歪了', '一张扁平的片', '一根线'], a: 1, why: '三列里只有两个独立方向，所有输出都落在这两列张成的平面里。' },
        q: '矩阵把空间压到了几维？',
        body: $`<b>秩</b> \(\mathrm{rank}(\mathbf A)\) = 线性无关的列的个数 = 线性无关的行的个数 = 输出空间的维数。<br>• \(\mathrm{rank}(\mathbf A)\le\min(m,n)\)<br>• \(\mathrm{rank}(\mathbf{AB})\le\min(\mathrm{rank}\,\mathbf A,\mathrm{rank}\,\mathbf B)\)：压扁过的东西，再乘什么也鼓不回来<br>• 方阵可逆 ⟺ 满秩 ⟺ \(\det\mathbf A\neq0\)<br>切换三个矩阵，看立方体点云被压成体、面、线。`,
        bodyS: '一块海绵：秩 3 是捏歪了但还鼓着；秩 2 是被压成一张纸；秩 1 是被搓成一根绳。<br><b>秩就是压完以后还剩几维</b>。压成纸以后再怎么折，也变不回海绵。',
        one: '秩 = 输出还剩几维 = 独立方程的条数。', next: '被压没的那些方向，叫什么？怎么求？',
        ex: { q: $`求 \(\mathbf A=\begin{bmatrix}1&2&3\\2&4&6\\1&1&1\end{bmatrix}\) 的秩。`, s: ['看行：第 2 行 = 2 × 第 1 行，是多余的，划掉', $`剩下 \((1,2,3)\) 和 \((1,1,1)\)，不成比例，线性无关`], a: $`\(\mathrm{rank}(\mathbf A)=2\)，所以 \(\det\mathbf A=0\)，不可逆` },
        scene: '3d', cam: { target: [0, 0, 0], r: 8.2, th: -1.25, ph: .62 },
        knobs: [{ type: 'chips', k: 'm', label: '秩', opts: [['3', '秩 3'], ['2', '秩 2'], ['1', '秩 1']], val: '2' }],
        build(w, s) { w.ground({ size: 5, step: .5, z: -1.6 }); const n = [-1, -.5, 0, .5, 1]; s.P = n.flatMap(x => n.flatMap(y => n.map(z => [x, y, z]))); s.pc = w.points(s.P, { r: .05, c: 'blue' }); s.pl = w.poly([[0, 0, 0], [1, 0, 0], [0, 1, 0]], { c: 'sky', op: .3 }); s.a = ['red', 'green', 'gold'].map(c => w.arrow([0, 0, 0], [1, 0, 0], { c, r: .035 })); s.l = [0, 1, 2].map(i => w.label('c' + i, '第 ' + (i + 1) + ' 列', [0, 0, 0], ['red', 'green', 'gold'][i])); },
        tick(w, s, t) { const M = { 3: [[1, .3, 0], [0, 1, .4], [.3, 0, .9]], 2: [[1, .2, 1.2], [.1, 1, 1.1], [.5, -.4, .1]], 1: [[1, .5, -.7], [.8, .4, -.56], [.6, .3, -.42]] }[s.m]; s.M = M; const k = seg(t % 7, .4, 2.6), A = LA.I(3).map((r, i) => lerp(r, M[i], k)); s.pc.set(s.P.map(p => mul(A, p))); s.pl.show(s.m === '2' && k > .97); if (s.m === '2') s.pl.set([[-1.7, -1.7], [1.7, -1.7], [1.7, 1.7], [-1.7, 1.7]].map(q => add(scale(M.map(r => r[0]), q[0]), scale(M.map(r => r[1]), q[1])))); [0, 1, 2].forEach(j => { const c = A.map(r => r[j]); s.a[j].set([0, 0, 0], scale(c, 1.35)); s.l[j].at(scale(c, 1.5)); }); },
        info: s => s.M ? $`\(\mathbf A=` + LA.tex(s.M) + $`\)　秩 = <b>${LA.rank(s.M)}</b>，行列式 = ${fmt(det(s.M))}` : ''
      },
      {
        sec: 'C 矩阵与秩', title: '核与像：压没了什么，能到哪里',
        why: ['上一步：秩少了几，就有几个方向被压没。', '解方程组就是在找核；"解有几个"由核的维数决定。', '日常：从正上方看，柱子多高都看不出来，"竖直方向"就在核里｜这门课里：八点算法求的本质矩阵，正是一个 8×9 矩阵的核'],
        q: '哪些输入会被送到 0？哪些输出能被碰到？',
        body: $`<b>核</b>（零空间）\(\ker(\mathbf A)=\{\mathbf x\mid\mathbf A\mathbf x=\mathbf 0\}\)：被压没的输入方向。<br><b>像</b>（值域）\(\mathrm{range}(\mathbf A)=\{\mathbf A\mathbf x\}\)：能碰到的输出，由列向量张成。两者都是子空间，维数满足<b>秩–零化度定理</b>（\(n\) = 列数）：\[\dim\ker(\mathbf A)+\mathrm{rank}(\mathbf A)=n\]左图拖动 \(\mathbf x\)。沿着虚线（与核平行）走，右图的 \(\mathbf A\mathbf x\) 完全不动。`,
        bodyS: '左边是真人在地板上走，右边是他在墙上的影子。沿着<b>光线方向</b>走，影子纹丝不动，这个方向就是"核"。影子能到达的所有地方是墙上的一条线，这就是"像"。<br>拍照也一样：视线方向就是被压没的方向，所以深度丢了。',
        one: '核 = 被压没的方向；核的维数 + 秩 = 列数。', next: '还差一样东西：怎么量长度和夹角？',
        ex: { q: $`求上一步 \(\mathbf A=\begin{bmatrix}1&2&3\\2&4&6\\1&1&1\end{bmatrix}\) 的核。`, s: [$`有效方程两条：\(x+2y+3z=0,\ \ x+y+z=0\)`, $`相减：\(y+2z=0\Rightarrow y=-2z\)，代回：\(x=-y-z=z\)`, $`取 \(z=1\)：\((1,-2,1)\)。验证：\(1-4+3=0,\ 1-2+1=0\)`], a: $`\(\ker(\mathbf A)=\mathrm{span}\{(1,-2,1)\}\)，1 维；秩 2，\(1+2=3\)，对上了` },
        drag: '拖动左图的 x', scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        init(s) { s.x = [1.2, 1.4]; s.A = [[.8, .4], [.4, .2]]; },
        draw(g, s) {
          const A = s.A, a = g.panel(0, .08, .49, .92, { title: '输入空间', x: [-3, 3], y: [-3, 3], free: false }), b = g.panel(.51, .08, 1, .92, { title: '输出空间', x: [-3, 3], y: [-3, 3], free: false }), n = LA.unit([-1, 2]), y = mul(A, s.x); s.y = y; a.grid(1); b.grid(1);
          a.clip(() => { a.line(...scale(n, -5), ...scale(n, 5), { c: 'red', w: 4, a: .6 }); a.line(...add(s.x, scale(n, -6)), ...add(s.x, scale(n, 6)), { c: 'gray', dash: true }); }); a.text(-1.15, 2.3, '核：都被送到 0', { c: 'red', bold: 1, fs: 13, dx: -34 }); a.dot(0, 0, { r: 4 });
          b.clip(() => b.line(-6, -3, 6, 3, { c: 'green', w: 4, a: .5 })); b.text(-1.7, -.85, '像：能碰到的地方', { c: 'green', bold: 1, fs: 13, dy: 34, dx: 20 }); b.dot(0, 0, { r: 4 }); a.arrow(0, 0, ...s.x, { c: 'blue', w: 3 }); a.handle('x', s.x, { label: 'x', min: [-2.8, -2.8], max: [2.8, 2.5] }); b.arrow(0, 0, ...y, { c: 'blue', w: 4 }); b.dot(...y, { r: 7, c: 'blue', label: 'A x' });
        },
        info: s => $`\(\mathbf A=\begin{bmatrix}0.8&0.4\\0.4&0.2\end{bmatrix}\)　x = (${fmt(s.x[0])}, ${fmt(s.x[1])})　→　A x = <b>(${fmt((s.y || [0])[0])}, ${fmt((s.y || [0, 0])[1])})</b>`
      },
      {
        sec: 'D 内积', title: '内积：长度、夹角和"正交"',
        why: ['前面只会加和缩放，还不会量长短和角度。', '相机转动不改变长度和角度，用内积一写就成了公式。', '日常：太阳斜着照，影子的长度就是一次内积｜这门课里：对极约束说的是"某两个向量的内积为 0"'],
        q: '怎么用坐标算出长度和夹角？',
        body: $`<b>内积</b>（点积）：\(\langle\mathbf u,\mathbf v\rangle=\mathbf u^{\top}\mathbf v=\sum_i u_iv_i\)。由它得到\[\|\mathbf u\|=\sqrt{\mathbf u^{\top}\mathbf u},\qquad \cos\theta=\frac{\mathbf u^{\top}\mathbf v}{\|\mathbf u\|\,\|\mathbf v\|}\]\(\mathbf u^{\top}\mathbf v=0\) 就叫<b>正交</b>（垂直）。换到基 \(\mathbf B\) 里，坐标 \(\boldsymbol\alpha,\boldsymbol\beta\) 的内积变成 \(\boldsymbol\alpha^{\top}(\mathbf B^{\top}\mathbf B)\boldsymbol\beta\)；只有基是<b>标准正交</b>的（\(\mathbf B^{\top}\mathbf B=\mathbf I\)）时，公式才保持原样。`,
        bodyS: '把 v 当成一根棍子，光从垂直于 u 的方向照下来，v 在 u 上的<b>影子长度</b>乘以 u 的长度，就是内积。<br>两根棍子同向，影子最长；垂直，影子缩成一点，内积为 0；夹角超过 90°，影子跑到反方向，内积变负。拖动试试。',
        one: '内积为 0 就是垂直；长度和夹角都由内积算出来。', next: '工具有了一半。下一章：有没有一种分解，能一眼看出任何矩阵的秩、核和像？',
        ex: { q: $`\(\mathbf u=(1,2,2),\ \mathbf v=(2,-2,1)\)。求长度和夹角。`, s: [$`\(\mathbf u^{\top}\mathbf v=2-4+2=0\)`, $`\(\|\mathbf u\|=\sqrt{1+4+4}=3,\ \ \|\mathbf v\|=\sqrt{4+4+1}=3\)`], a: '长度都是 3，互相垂直（90°）' },
        hard: $`一般的内积只要满足三条：线性、对称 \(\langle\mathbf u,\mathbf v\rangle=\langle\mathbf v,\mathbf u\rangle\)、正定（\(\langle\mathbf u,\mathbf u\rangle\ge0\)，只有零向量取等）。在 \(\mathbb R^n\) 上它们都能写成 \(\mathbf u^{\top}\mathbf S\,\mathbf v\)，其中 \(\mathbf S\) 对称正定。换基时：\[(\mathbf B\boldsymbol\alpha)^{\top}(\mathbf B\boldsymbol\beta)=\boldsymbol\alpha^{\top}\mathbf B^{\top}\mathbf B\,\boldsymbol\beta\]所以 \(\mathbf S=\mathbf B^{\top}\mathbf B\)。第 9 章的自标定用的就是这件事：内参 \(\mathbf K\) 未知时，图像坐标里的内积被一个未知的 \(\mathbf S\) 扭曲了。`,
        drag: '拖动 u 和 v', scene: '2d', view: { x: [-3.4, 4], y: [-2.6, 3.4] },
        init(s) { s.u = [3, .6]; s.v = [1.2, 2.2]; },
        draw(g, s) { const u = s.u, v = s.v, d = dot(u, v), k = d / (dot(u, u) || 1), p = scale(u, k); g.grid(1); g.line(...scale(u, -3), ...scale(u, 3), { c: 'line', w: 1.5 }); g.line(0, 0, ...p, { c: 'gold', w: 9, a: .55 }); g.line(...v, ...p, { c: 'gray', dash: true }); g.text(...scale(p, .5), '影子', { c: 'gold', bold: 1, dy: 20 }); const a = Math.atan2(u[1], u[0]), b = Math.atan2(v[1], v[0]); g.arc(0, 0, .6, a, a + LA.wrap(b - a), { c: 'purple', w: 2, label: 'θ' }); g.arrow(0, 0, ...u, { c: 'red', w: 4 }); g.arrow(0, 0, ...v, { c: 'green', w: 4 }); g.handle('u', s.u, { c: 'red', label: 'u' }); g.handle('v', s.v, { c: 'green', label: 'v' }); },
        info(s) { const d = dot(s.u, s.v), c = clamp(d / (norm(s.u) * norm(s.v) || 1), -1, 1); return $`\(\mathbf u^{\top}\mathbf v\) = <b class="${Math.abs(d) < .15 ? 'ok' : ''}">` + fmt(d) + `</b>　‖u‖ = ${fmt(norm(s.u))}　‖v‖ = ${fmt(norm(s.v))}　θ = ${fmt(LA.deg(Math.acos(c)), 0)}°`; }
      }
    ],
    quiz: [
      { q: '一张已标定的照片能确定一个三维点的哪些信息？', o: ['它的三个坐标', '它离相机多远，但不知道方向', '它在哪条视线上，不知道多远', '什么都确定不了'], a: 2, e: '像点给出一个方向（一条射线）。沿射线移动，像点不变，所以深度未知。' },
      { q: $`\(3\times4\) 的矩阵 \(\mathbf A\) 秩为 3，它的核是几维？`, o: ['1 维', '0 维', '3 维', '4 维'], a: 0, e: $`列数是 4：\(\dim\ker=4-3=1\)。第 4 章的投影矩阵正是这种情况，它的核就是光心。` },
      { q: '下面哪个集合是三维空间的子空间？', o: [$`满足 \(x+y+z=1\) 的点`, $`满足 \(x\ge0\) 的点`, $`单位球面上的点`, $`满足 \(x+y+z=0\) 的点`], a: 3, e: $`必须过原点，且对相加、乘任意数封闭。\(x+y+z=1\) 不过原点；\(x\ge0\) 乘 −1 就跑出去；球面不过原点。` },
      { q: $`\(\mathbf A\) 的秩是 2，\(\mathbf B\) 是可逆方阵。\(\mathbf A\mathbf B\) 的秩是多少？`, o: ['会小于 2', '等于 2', '可能变成 3', '由 B 的行列式大小决定'], a: 1, e: '一般有 rank(AB) ≤ rank(A)。可逆矩阵不丢信息，乘上它秩不变。' },
      { q: $`把线性变换 \(\mathbf A\) 改写到新基 \(\mathbf B\)（新基向量是 \(\mathbf B\) 的列）里，矩阵是？`, o: [$`\(\mathbf B\mathbf A\mathbf B^{-1}\)`, $`\(\mathbf B\mathbf A\)`, $`\(\mathbf B^{-1}\mathbf A\mathbf B\)`, $`\(\mathbf B^{\top}\mathbf A\mathbf B\)`], a: 2, e: $`从右往左：\(\mathbf B\) 把新坐标换成旧坐标，\(\mathbf A\) 做变换，\(\mathbf B^{-1}\) 换回新坐标。只有 \(\mathbf B\) 正交时最后一项才和它相等。` },
      { q: '四个三维向量两两不平行，它们一定线性无关吗？', o: ['无关，两两不平行就谁也凑不出谁', '相关，三维里最多 3 个无关', '要看它们的长度是否相等', '无关，只要其中没有零向量'], a: 1, e: '三维空间的维数是 3，任何 4 个向量必然相关。"两两不平行"只能保证任取两个是无关的。' }
    ],
    drills: [
      { en: $`\(\mathbf A=\begin{bmatrix}1&0&2&1\\0&1&1&1\\1&1&3&2\end{bmatrix}\). Compute the rank and a basis of the kernel, and check the rank–nullity theorem.`, q: $`\(\mathbf A=\begin{bmatrix}1&0&2&1\\0&1&1&1\\1&1&3&2\end{bmatrix}\)。求秩、核的一组基，并检查维数公式。`, s: ['第 3 行 = 第 1 行 + 第 2 行，多余；前两行线性无关，秩为 2', $`方程：\(x_1=-2x_3-x_4,\ \ x_2=-x_3-x_4\)，\(x_3,x_4\) 可以任取`, $`取 \((x_3,x_4)=(1,0)\) 得 \((-2,-1,1,0)\)；取 \((0,1)\) 得 \((-1,-1,0,1)\)`, $`检查：\(2+2=4\) = 列数`], a: $`秩 2；核的基：\((-2,-1,1,0)\) 和 \((-1,-1,0,1)\)` },
      { en: $`Show that \(\ker(\mathbf A^{\top}\mathbf A)=\ker(\mathbf A)\) for every real matrix \(\mathbf A\).`, q: $`证明：对任意实矩阵 \(\mathbf A\)，\(\ker(\mathbf A^{\top}\mathbf A)=\ker(\mathbf A)\)。`, s: [$`先证 ⊇：若 \(\mathbf A\mathbf x=\mathbf 0\)，左乘 \(\mathbf A^{\top}\) 得 \(\mathbf A^{\top}\mathbf A\mathbf x=\mathbf 0\)`, $`再证 ⊆：若 \(\mathbf A^{\top}\mathbf A\mathbf x=\mathbf 0\)，左乘 \(\mathbf x^{\top}\)：\(\mathbf x^{\top}\mathbf A^{\top}\mathbf A\mathbf x=\|\mathbf A\mathbf x\|^2=0\)`, $`长度为 0 的向量只有零向量，所以 \(\mathbf A\mathbf x=\mathbf 0\)`], a: $`两个集合互相包含，所以相等。推论：\(\mathrm{rank}(\mathbf A^{\top}\mathbf A)=\mathrm{rank}(\mathbf A)\)，最小二乘和结构张量都要用它` },
      { en: $`\(\mathbf A=\begin{bmatrix}2&1\\0&3\end{bmatrix}\), new basis \(\mathbf b_1=(1,0),\ \mathbf b_2=(1,1)\). Compute the matrix of \(\mathbf A\) with respect to the new basis.`, q: $`\(\mathbf A=\begin{bmatrix}2&1\\0&3\end{bmatrix}\)，新基 \(\mathbf b_1=(1,0),\ \mathbf b_2=(1,1)\)。求 \(\mathbf A\) 在新基下的矩阵。`, s: [$`\(\mathbf B=\begin{bmatrix}1&1\\0&1\end{bmatrix}\)，\(\mathbf B^{-1}=\begin{bmatrix}1&-1\\0&1\end{bmatrix}\)`, $`\(\mathbf A\mathbf B=\begin{bmatrix}2&3\\0&3\end{bmatrix}\)`, $`\(\mathbf B^{-1}(\mathbf A\mathbf B)=\begin{bmatrix}2&0\\0&3\end{bmatrix}\)`], a: $`\(\mathbf A'=\begin{bmatrix}2&0\\0&3\end{bmatrix}\)。选对了基，矩阵变成对角的：这组基就是下一章的特征向量` },
      { en: $`Show that \(\ker(\mathbf A)\) is a subspace.`, q: $`证明：\(\ker(\mathbf A)\) 是子空间。`, s: [$`\(\mathbf A\mathbf 0=\mathbf 0\)，所以零向量在核里`, $`取 \(\mathbf x,\mathbf y\in\ker(\mathbf A)\) 和实数 \(a,b\)：\(\mathbf A(a\mathbf x+b\mathbf y)=a\mathbf A\mathbf x+b\mathbf A\mathbf y=\mathbf 0\)`], a: '含零向量，且对线性组合封闭，所以是子空间' }
    ],
    summary: [
      { t: '丢掉的深度', d: '一张照片只给出视线方向；两条视线相交才有三维点', f: '(X,Y,Z)\\to(x,y)' },
      { t: '基与坐标', d: '线性无关且张成全空间；换基乘逆矩阵', f: '\\mathbf x=\\mathbf B\\boldsymbol\\alpha,\\ \\mathbf A\'=\\mathbf B^{-1}\\mathbf A\\mathbf B' },
      { t: '矩阵', d: '一个线性变换；列 = 基向量的去处', f: '\\mathbf A=[f(\\mathbf e_1)\\ \\cdots\\ f(\\mathbf e_n)]' },
      { t: '秩', d: '输出剩几维 = 独立方程条数', f: '\\mathrm{rank}(\\mathbf{AB})\\le\\min' },
      { t: '核与像', d: '被压没的方向；能碰到的输出', f: '\\dim\\ker(\\mathbf A)+\\mathrm{rank}(\\mathbf A)=n' },
      { t: '内积', d: '长度、夹角、正交', f: '\\mathbf u^{\\top}\\mathbf v=\\|\\mathbf u\\|\\|\\mathbf v\\|\\cos\\theta' }
    ],
    read: [
      { b: 'm', s: '附录 A.1、A.4', t: '基、内积、秩和核的定义与性质，对照本章的记号读。' },
      { b: 'h', s: '附录 4', t: '矩阵性质与分解的速查，需要时翻。' }
    ]
  });
})();
