/* IN2228 第 4 章：透视投影、内外参、畸变、灭点、点和线的原像与余像 */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, dot, cross, unit, fmt, seg, clamp, range, lerp, rad, rotz, rt, pt, invT, I, hat } = LA, PI = Math.PI;
  const wire = (w, P, E, o) => E.map(([i, j]) => w.cyl(P[i], P[j], o.r || .014, o));
  const ZERO = [0, 0, 0];

  RCI.chapter(4, {
    title: '透视投影', en: 'Perspective Projection',
    intro: { need: '第 3 章的 g = (R, T)：世界坐标 → 相机坐标；相似三角形；叉乘。', goals: ['用相似三角形推出投影公式，并解释为什么近大远小', '写出 λx = KΠ₀gX，说清每个矩阵做什么、有几个自由度', '由内参 K 和外参 (R, T) 手算一个点的像素坐标', '算平行线的灭点，算过两个像点的直线', '说出点和直线的原像、余像各是什么'] },
    steps: [
      {
        sec: 'A 针孔', title: '小孔成像：为什么像是倒的',
        q: '一间黑屋子，墙上只开一个小孔，对面墙上会出现什么？',
        why: ['有了运动的公式，还缺"三维点怎么变成照片上的点"。', '小孔让每个点只有一条光线能进来，像才清楚。', '日常：日食时，树叶缝隙在地上投出许多小月牙｜工程里：几乎所有相机模型都以针孔为起点，再加镜头修正'],
        g: { q: '把小孔和后墙的距离 f 加倍，墙上的像会？', o: ['大小不变，更亮', '变大一倍', '缩小一半'], a: 1, why: '光线穿过小孔后继续散开，走得越远散得越开。像的大小和 f 成正比，光却没有变多，所以还会变暗。' },
        body: $`每个物点只有一条光线能穿过小孔（<b>光心</b>），打到后面的墙上。上方来的光打到下面，左边来的打到右边，所以像<b>上下左右都颠倒</b>。小孔到墙的距离叫<b>焦距</b> \(f\)。<br>以光心为原点，\(Z\) 轴朝前，物点 \((X,Y,Z)\) 的像在后墙上是\[x=-f\,\frac{X}{Z},\qquad y=-f\,\frac{Y}{Z}\]真实镜头用透镜聚光，让像更亮，但对焦清楚时几何关系相同。`,
        bodyS: '用纸筒卡住眼睛看路灯：只有一条细细的光能进来。屋子里每个亮点都派出一条光，穿过同一个小孔；<b>高处的光斜着往下走</b>，打在墙的低处，像就倒了。<br>把后墙往后挪，光线散得更开，像就更大。',
        one: '每个点一条光线，全部穿过光心；像是倒的，大小正比于 f。', next: '倒着的像写公式要带负号，有没有更省事的画法？',
        scene: '3d', cam: { target: [0, .7, .2], r: 7.4, th: -.35, ph: .3 },
        knobs: [{ k: 'f', label: '小孔到墙的距离 f', min: .8, max: 2.2, step: .1, val: 1.4 }],
        build(w, s) { w.ground({ size: 9, step: 1, z: -1.3 }); s.h = L.house([0, 3, -1.2], .8, .35); wire(w, s.h.P, s.h.E, { c: 'blue', r: .022 }); w.plane(rt([[1, 0, 0], [0, 0, -1], [0, 1, 0]], ZERO), [2.6, 2.4], { c: 'gray', op: .28 }); w.sphere(ZERO, .06, { c: 'red' }); w.label('o', '小孔（光心）', [0, 0, .08], 'red'); s.wall = w.plane(rt([[1, 0, 0], [0, 0, -1], [0, 1, 0]], [0, -1, 0]), [2.6, 2.4], { c: 'gold', op: .3 }); s.i = wire(w, s.h.P, s.h.E, { c: 'red', r: .016 }); s.r = [8, 0, 5].map(i => w.line([s.h.P[i], ZERO], { c: 'yellow', r: .01 })); s.lw = w.label('w', '后墙上的像', [0, -1, 1.25], 'gold'); },
        tick(w, s) { const f = s.f, q = p => [-f * p[0] / p[1], -f, -f * p[2] / p[1]], Q = s.h.P.map(q); s.wall.setT(rt([[1, 0, 0], [0, 0, -1], [0, 1, 0]], [0, -f, 0])); s.lw.at([0, -f, 1.25]); s.h.E.forEach(([i, j], k) => { s.i[k].set(Q[i], Q[j]); s.i[k].show(!s.locked); }); [8, 0, 5].forEach((i, k) => s.r[k].set([s.h.P[i], s.locked ? ZERO : Q[i]])); s.H = norm(sub(Q[8], Q[3])); s.lw.set(s.locked ? '后墙' : '后墙上的像'); },
        info: s => s.H ? `像的高度（地面到屋脊）：<b>${fmt(s.H)}</b>，与 f = ${fmt(s.f, 1)} 成正比` : ''
      },
      {
        sec: 'A 针孔', title: '把像平面搬到前面：x = fX / Z',
        q: '怎样去掉那个恼人的负号？',
        body: $`数学上把像平面放到光心<b>前面</b>距离 \(f\) 处，像就正过来了，大小不变。灰色大三角形和蓝色小三角形<b>相似</b>：\[\frac{x}{f}=\frac{X}{Z}\ \Rightarrow\ x=f\frac XZ,\quad y=f\frac YZ\]\(f=1\) 时的坐标叫<b>归一化图像坐标</b>：\((x,y)=(X/Z,\,Y/Z)\)。除以 \(Z\) 就是"近大远小"的来源，也让投影成为<b>非线性</b>运算。这门课的相机坐标约定：\(X\) 朝右，\(Y\) 朝下，\(Z\) 朝前。`,
        bodyS: '伸直手臂举一块玻璃，把窗外的树照着描下来。玻璃上的树有多高，取决于树的真实高度<b>除以</b>它离你多远。<br>拖动粉点：往远处拖，玻璃上的点就向中间缩；同一条视线上滑动，玻璃上的点不动。',
        one: '像的位置 = 焦距 × 横向距离 ÷ 深度。', next: '除法很不好用：不能写成矩阵。能不能躲开它？',
        ex: { q: $`相机焦距 50 mm，点在右侧 2 m、前方 10 m。它在像平面上离中心多远？`, s: [$`\(x=f\,X/Z=50\ \text{mm}\times 2/10\)`], a: '10 mm，在中心右侧。换成 20 m 远，就只剩 5 mm' },
        note: '如果 Z 的变化远小于 Z 本身（比如用长焦拍远处的人），可以把 1/Z 当成常数，这叫弱透视投影；连缩放也不管，就是正交投影 x = X。这时近大远小消失。',
        drag: '拖动粉点', scene: '2d', view: { x: [-.8, 7.4], y: [-2.6, 3.4] },
        knobs: [{ k: 'f', label: '焦距 f', min: .6, max: 2.4, step: .1, val: 1.4 }],
        init(s) { s.p = [5.4, 2.2]; },
        draw(g, s) { const [Z, X] = s.p, x = s.f * X / Z; s.x = x; g.arrow(-.6, 0, 7.2, 0, { c: 'mut', w: 1.5, label: 'Z' }); g.arrow(0, -2.3, 0, 3.1, { c: 'mut', w: 1.5, label: 'X' }); g.poly([[0, 0], [Z, 0], [Z, X]], { fill: 'gray', fa: .12, c: null }); g.poly([[0, 0], [s.f, 0], [s.f, x]], { fill: 'blue', fa: .3, c: 'blue', w: 2 }); g.line(s.f, -2.2, s.f, 2.9, { c: 'blue', w: 3 }); g.text(s.f, -2.2, '像平面', { c: 'blue', bold: 1, dy: 14 }); g.line(0, 0, Z, X, { c: 'yellow', w: 2.5 }); g.line(Z, 0, Z, X, { c: 'gray', dash: true }); g.text(Z, X / 2, 'X = ' + fmt(X), { c: 'mut', dx: 38, bold: 1 }); g.text(Z / 2 + s.f / 2, 0, 'Z = ' + fmt(Z), { c: 'mut', dy: 16, bold: 1 }); g.text(s.f / 2, 0, 'f', { c: 'blue', dy: 16, bold: 1 }); g.dot(0, 0, { r: 7, label: '光心', dy: 18, dx: -20 }); g.dot(s.f, x, { r: 7, c: 'red', label: 'x', dx: -14, dy: -12 }); g.handle('p', s.p, { c: 'pink', label: 'X', min: [2.6, -2], max: [6.8, 2.9] }); },
        info: s => s.x == null ? '' : `x = f·X/Z = ${fmt(s.f, 1)} × ${fmt(s.p[1])} ÷ ${fmt(s.p[0])} = <b>${fmt(s.x, 3)}</b>`
      },
      {
        sec: 'A 针孔', title: '齐次坐标：把除法推迟到最后',
        why: ['x = X/Z 里有除法，不能和前后的矩阵连乘。', '约定"乘一个非零数算同一个点"，除法就能留到最后做。', '日常：地图比例尺，1:2 和 2:4 是同一个比例｜这门课里：八点算法、单应、秩约束全靠它变成线性方程'],
        q: '怎样让带除法的投影也能写成矩阵乘法？',
        body: $`平面上的点 \((x,y)\) 写成 3 个数 \((x,y,1)\)，并约定 \((x,y,1)\sim(\lambda x,\lambda y,\lambda)\)，\(\lambda\neq0\)。这叫<b>齐次坐标</b>。于是投影变成线性的：\[\lambda\begin{bmatrix}x\\y\\1\end{bmatrix}=\begin{bmatrix}X\\Y\\Z\end{bmatrix},\qquad \lambda=Z\]画面：一个齐次坐标就是<b>从原点出发的一条线</b>，它穿过"高度 1"的平面处才是真正的图像点。拖动第三个数到 0：线变平，点跑到无穷远，这种 \((a,b,0)\) 叫<b>无穷远点</b>，代表一个方向。`,
        bodyS: '投影仪的光线从灯泡出发，不管幕布放近放远，光线上的内容都一样；要读数时，统一把幕布放在<b>高度 1</b>的地方。<br>(2, 4, 2)、(1, 2, 1)、(3, 6, 3) 在同一条光线上，都是图像点 (1, 2)。光线和幕布平行时永远碰不到，那就是"无穷远"。',
        one: '齐次坐标 = 一条过原点的线；除以最后一个数，才是图像点。', next: '现在可以把整条成像流水线写成矩阵连乘了。',
        ex: { q: '齐次坐标 (6, −3, 3) 和 (4, −2, 2) 是同一个图像点吗？(1, 2, 0) 呢？', s: ['(6, −3, 3) ÷ 3 = (2, −1)', '(4, −2, 2) ÷ 2 = (2, −1)，相同', '(1, 2, 0) 不能除以 0：它不是有限的点'], a: '前两个是同一个点 (2, −1)；第三个是方向 (1, 2) 上的无穷远点' },
        scene: '3d', cam: { target: [.6, .3, .7], r: 6, th: -1, ph: .36 },
        knobs: [{ k: 'w3', label: '第三个数', min: 0, max: 2, step: .05, val: 1.6 }, { k: 'lam', label: $`整体乘 \(\lambda\)`, min: .3, max: 1.8, step: .05, val: 1 }],
        build(w, s) { w.plane(rt(I(3), [1, .5, 1]), [5.4, 4], { c: 'sky', op: .3 }); w.label('pl', '高度 = 1 的平面', [-1.2, 2.2, 1], 'dim'); w.frame(I(4), .6); s.ln = w.line([ZERO, [1, 1, 1]], { c: 'yellow', r: .012 }); s.v = w.arrow(ZERO, [1, 0, 0], { c: 'blue', r: .03 }); s.p = w.sphere(ZERO, .08, { c: 'red' }); s.lv = w.label('v', '', ZERO, 'blue'); s.lp = w.label('p', '', ZERO, 'red'); },
        tick(w, s) { const v = scale([1.2, .6, s.w3], s.lam); s.v.set(ZERO, v); s.vv = v; const ok = s.w3 > .28, p = ok ? [1.2 / s.w3, .6 / s.w3, 1] : null, far = scale(unit([1.2, .6, s.w3]), 4.4); s.ln.set([ZERO, far]); s.p.show(!!p); s.lp.show(!!p); if (p) { s.p.at(p); s.lp.at(add(p, [0, 0, .1])).set(`图像点 (${fmt(p[0])}, ${fmt(p[1])})`); } s.lv.at(add(v, [0, 0, -.35])).set(`(${v.map(x => fmt(x)).join(', ')})`); },
        info: s => s.vv ? `齐次坐标 (${s.vv.map(x => fmt(x)).join(', ')})　→　${s.w3 > .01 ? `图像点 <b>(${fmt(1.2 / s.w3)}, ${fmt(.6 / s.w3)})</b>` : '<span class="no">第三个数为 0：无穷远点</span>'}` : ''
      },
      {
        sec: 'B 投影公式', title: '成像流水线：世界 → 相机 → 平面 → 像素',
        q: '从世界里的一个点到像素，一共经过几步？',
        body: $`世界点用 4 个数 \(\mathbf X=(X,Y,Z,1)\)。三个矩阵依次接力：\[\lambda\,\mathbf x'=\underbrace{\mathbf K}_{3\times3}\ \underbrace{\begin{bmatrix}1&0&0&0\\0&1&0&0\\0&0&1&0\end{bmatrix}}_{\Pi_0}\ \underbrace{\begin{bmatrix}\mathbf R&\mathbf T\\\mathbf 0^{\top}&1\end{bmatrix}}_{g}\ \mathbf X\]<ul><li>\(g\)：<b>外参</b>，世界坐标 → 相机坐标</li><li>\(\Pi_0\)：<b>标准投影矩阵</b>，丢掉第 4 个数，准备除以深度</li><li>\(\mathbf K\)：<b>内参</b>，归一化坐标 → 像素</li></ul>四块画面是同一栋房子依次经过这三步，红点是同一个角。`,
        bodyS: '寄快递的四站：<b>发货地</b>（世界坐标）→ <b>换成收件人的说法</b>（相机坐标）→ <b>压成一张标签</b>（平面图像）→ <b>贴到第几行第几列的格子</b>（像素）。<br>转动相机，看四块画面里的红点怎么一站一站变数字。',
        one: $`\(\lambda\mathbf x'=\mathbf K\,\Pi_0\,g\,\mathbf X\)。`, next: '最后一站的内参 K 里，每个数是什么意思？',
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'a', label: '相机转头', min: -25, max: 25, step: 1, val: -8, fmt: v => v + '°' }],
        init(s) { s.h = L.house([.3, 4.4, 0], .8, .4); },
        draw(g, s, t) {
          const C = [-.6, 0, 1.1], a = rad(s.a) + .2, T = L.look(C, add(C, [Math.sin(a) * 4, Math.cos(a) * 4, -.6])), gg = invT(T), Xc = s.h.P.map(p => pt(gg, p)), xn = Xc.map(p => [p[0] / p[2], p[1] / p[2]]), px = xn.map(p => [600 * p[0] + 320, 600 * p[1] + 240]), k = 9, tt = Math.min(3, Math.floor((t % 6) / 1.5)); s.r = { w: s.h.P[k], c: Xc[k], n: xn[k], p: px[k] };
          const bx = [[.05, 4.05], [5.1, 4.05], [.05, .1], [5.1, .1]], nm = ['① 世界坐标（俯视）', '② 相机坐标（俯视）', '③ 归一化平面 x = X/Z', '④ 像素'], cs = ['mut', 'blue', 'teal', 'red']; bx.forEach(([x, y], i) => { g.rect(x, y, 4.8, 3.6, { fill: 'panel', c: i === tt ? 'gold' : 'line', w: i === tt ? 3 : 1.5, r: 12 }); g.text(x + .18, y + 3.36, nm[i], { align: 'left', bold: 1, bg: false, c: cs[i], fs: 13 }); });
          const dr = (f, P, c) => { s.h.E.forEach(([i, j]) => g.line(...f(P[i]), ...f(P[j]), { c, w: 1.8 })); g.dot(...f(P[k]), { r: 6, c: 'red' }); };
          const f1 = p => [2.4 + p[0] * .55, 4.5 + p[1] * .5]; dr(f1, s.h.P, 'ink'); const o = f1(C), e = f1(add(C, [Math.sin(a), Math.cos(a), 0])); g.dot(...o, { r: 6, c: 'blue' }); g.arrow(...o, ...e, { c: 'blue', w: 3 }); g.frame(...f1([-3.2, -.2]), 0, .7, { nx: 'x', ny: 'y', w: 2, fs: 12 });
          const f2 = p => [7.5 + p[0] * .55, 4.5 + p[2] * .5]; dr(f2, Xc, 'blue'); g.dot(...f2([0, 0, 0]), { r: 6, c: 'blue' }); g.arrow(...f2([0, 0, 0]), ...f2([0, 0, 1.2]), { c: 'blue', w: 2.5, label: 'Z', fs: 12 }); g.arrow(...f2([0, 0, 0]), ...f2([1.1, 0, 0]), { c: 'red', w: 2.5, label: 'X', fs: 12 });
          const q = L.img(g, 2.45, 1.75, 1.9, 1.42, { hx: .533, c: 'teal' }); g.line(...q([-.53, 0]), ...q([.53, 0]), { c: 'line', w: 1 }); g.line(...q([0, -.39]), ...q([0, .39]), { c: 'line', w: 1 }); g.clip(() => dr(q, xn, 'teal'));
          const q4 = p => [5.6 + p[0] / 640 * 3.8, .33 + (480 - p[1]) / 480 * 2.85]; g.rect(5.6, .33, 3.8, 2.85, { c: 'red', w: 2, r: 2 }); range(7, i => g.line(5.6 + 3.8 * (i + 1) / 8, .33, 5.6 + 3.8 * (i + 1) / 8, 3.18, { c: 'line', w: 1 })); range(5, i => g.line(5.6, .33 + 2.85 * (i + 1) / 6, 9.4, .33 + 2.85 * (i + 1) / 6, { c: 'line', w: 1 })); dr(q4, px, 'ink');
        },
        info: s => s.r ? `红点：世界 (${s.r.w.map(x => fmt(x)).join(', ')}) → 相机 (${s.r.c.map(x => fmt(x)).join(', ')})<br>→ 归一化 (${s.r.n.map(x => fmt(x, 3)).join(', ')}) → 像素 <b>(${s.r.p.map(x => fmt(x, 0)).join(', ')})</b>` : ''
      },
      {
        sec: 'B 投影公式', title: '内参 K：从"米"到"第几个像素"',
        q: '归一化坐标怎么换成照片上的行和列？',
        body: $`像素坐标的原点在左上角，单位是格子：\[\mathbf K=\begin{bmatrix}f s_x&f s_\theta&o_x\\0&f s_y&o_y\\0&0&1\end{bmatrix},\qquad \mathbf x'=\mathbf K\mathbf x\]<ul><li>\(f s_x,\ f s_y\)：以像素为单位的焦距（每单位归一化坐标占多少格）；</li><li>\((o_x,o_y)\)：<b>主点</b>，光轴穿过照片的位置，通常在中心附近；</li><li>\(f s_\theta\)：<b>倾斜</b>，像素格子不垂直时才有，现在的相机几乎为 0。</li></ul>共 5 个自由度。已知 \(\mathbf K\) 的相机叫<b>已标定</b>的，可以用 \(\mathbf x=\mathbf K^{-1}\mathbf x'\) 换回归一化坐标。`,
        bodyS: '同一幅画贴到不同的格子纸上：格子越密，占的格数越多（f 变大）；贴的位置偏了，所有格号一起偏（主点）；格子纸印歪了，横竖不垂直（倾斜）。<br><b>画没有变，变的只是格子纸</b>。拖动四个旋钮看网格怎么跟着变。',
        one: 'K 有 5 个自由度：两个焦距、一个倾斜、两个主点坐标。', next: '把 K 和 (R, T) 合在一起，一个矩阵能不能全包？',
        ex: { q: $`\(\mathbf K=\begin{bmatrix}800&0&320\\0&800&240\\0&0&1\end{bmatrix}\)，相机坐标 \((1,\,0.5,\,4)\)。求像素。`, s: ['归一化：(1/4, 0.5/4) = (0.25, 0.125)', $`\(u=800\times0.25+320=520\)，\(v=800\times0.125+240=340\)`], a: '(520, 340)' },
        scene: '2d', view: { x: [-60, 700], y: [-540, 60] },
        knobs: [{ k: 'f', label: '焦距（像素）', min: 250, max: 1000, step: 10, val: 600, fmt: v => v }, { k: 'ox', label: $`主点 \(o_x\)`, min: 200, max: 440, step: 5, val: 320, fmt: v => v }, { k: 'oy', label: $`主点 \(o_y\)`, min: 140, max: 340, step: 5, val: 240, fmt: v => v }, { k: 'sk', label: '倾斜', min: -200, max: 200, step: 5, val: 0, fmt: v => v }],
        draw(g, s) { const K = p => [s.f * p[0] + s.sk * p[1] + s.ox, -(s.f * p[1] + s.oy)]; g.rect(0, -480, 640, 480, { fill: 'panel', c: 'ink', w: 3, r: 4 }); g.clip(() => { for (let i = -6; i <= 6; i++) { const v = i * .1; g.line(...K([v, -.6]), ...K([v, .6]), { c: i ? 'sky' : 'green', w: i ? 1.3 : 2.5 }); g.line(...K([-.6, v]), ...K([.6, v]), { c: i ? 'sky' : 'red', w: i ? 1.3 : 2.5 }); } }); g.dot(s.ox, -s.oy, { r: 7, c: 'gold', label: '主点' }); const p = K([.25, .125]); s.p = p; g.dot(...p, { r: 7, c: 'pink', label: '(0.25, 0.125)', dy: 20 }); g.arrow(0, 0, 110, 0, { c: 'mut', w: 2 }); g.arrow(0, 0, 0, -110, { c: 'mut', w: 2 }); g.text(120, 0, 'u →', { c: 'mut', dy: -13 }); g.text(0, -120, 'v ↓', { c: 'mut', dx: -20 }); g.text(640, -480, '640 × 480 像素', { c: 'mut', align: 'right', dy: 16, fs: 13 }); },
        info: s => $`\(\mathbf K=\begin{bmatrix}` + `${s.f}&${s.sk}&${s.ox}\\\\0&${s.f}&${s.oy}\\\\0&0&1` + $`\end{bmatrix}\)` + (s.p ? `　粉点像素 <b>(${fmt(s.p[0], 0)}, ${fmt(-s.p[1], 0)})</b>` : '')
      },
      {
        sec: 'B 投影公式', title: '投影矩阵 Π：3×4，11 个自由度',
        why: ['前面用了三个矩阵，实际编程时合成一个就够了。', '标定时测到的正是这一个矩阵，再把它拆开。', '日常：把"换乘三趟车"合成一张直达票｜工程里：增强现实把虚拟物体贴进画面，每帧都用这个 3×4 矩阵'],
        g: { q: $`\(\Pi\) 是 3×4 矩阵，秩为 3，核是 1 维。核对应三维空间里的哪个点？`, o: ['世界原点', '主点', '光心'], a: 2, why: $`光心没有像：它到自己的视线方向不确定，\(\Pi\mathbf X=(0,0,0)\)。所以核就是光心的齐次坐标。` },
        q: '能不能用一个矩阵直接从世界坐标到像素？',
        body: $`合并得到<b>投影矩阵</b>\[\Pi=\mathbf K\,\Pi_0\,g=\mathbf K\,[\mathbf R\ \ \mathbf T]\in\mathbb R^{3\times4},\qquad\lambda\mathbf x'=\Pi\mathbf X\]记三行为 \(\boldsymbol\pi_1^{\top},\boldsymbol\pi_2^{\top},\boldsymbol\pi_3^{\top}\)，消掉 \(\lambda\)：\[u=\frac{\boldsymbol\pi_1^{\top}\mathbf X}{\boldsymbol\pi_3^{\top}\mathbf X},\qquad v=\frac{\boldsymbol\pi_2^{\top}\mathbf X}{\boldsymbol\pi_3^{\top}\mathbf X}\]12 个元素整体乘一个数不变，所以是 <b>11 个自由度</b> = 内参 5 + 外参 6。画面里像平面上的小房子，是用 \(\Pi\) 现算的投影。`,
        bodyS: '一台"拍照机器"：左边塞进世界坐标 4 个数，右边吐出像素 3 个数，机器里就是这张 3×4 的表。<br>房子每个角都和光心连一条线，线穿过玻璃的地方就是像。只有一个点机器拍不了：<b>光心自己</b>，因为"眼睛看不见自己"。',
        one: $`\(\Pi=\mathbf K[\mathbf R\ \mathbf T]\)：3×4，秩 3，11 个自由度，核是光心。`, next: '真实镜头拍的直线有时是弯的，这个模型错在哪？',
        ex: { q: $`\(\mathbf K\) 同上一步，\(\mathbf R=\begin{bmatrix}1&0&0\\0&0&-1\\0&1&0\end{bmatrix},\ \mathbf T=(0,4,2)\)。求 \(\Pi\) 和 \(\mathbf X_w=(1,2,3)\) 的像素。`, s: [$`\([\mathbf R\ \mathbf T]\) 的三行：\((1,0,0,0),\ (0,0,-1,4),\ (0,1,0,2)\)`, $`\(\Pi\) 第 1 行 = 800×第 1 行 + 320×第 3 行 = \((800,320,0,640)\)；第 2 行 = 800×第 2 行 + 240×第 3 行 = \((0,240,-800,3680)\)`, $`\(\Pi\mathbf X=(800+640+640,\ 480-2400+3680,\ 2+2)=(2080,1760,4)\)`, '除以 4'], a: $`像素 (520, 440)，深度 \(\lambda=4\)` },
        scene: '3d', cam: { target: [.2, 2, .8], r: 7.2, th: -.55, ph: .4 },
        knobs: [{ k: 'x', label: '相机左右', min: -1.5, max: 1.5, step: .05, val: -.6 }, { k: 'z', label: '相机高低', min: .4, max: 2.2, step: .05, val: 1.4 }],
        build(w, s) { w.ground({ size: 8, step: .5 }); s.h = L.house([.2, 4.2, 0], .8, .4); wire(w, s.h.P, s.h.E, { c: 'pink', r: .018 }); s.c = w.camera3(I(4), { d: 1.2, w: 1.5, h: 1.1 }); s.lo = w.label('oc', '光心', ZERO, 'blue'); s.i = wire(w, s.h.P, s.h.E, { c: 'red', r: .012 }); s.r = s.h.P.map(p => w.line([p, p], { c: 'yellow', op: .5 })); },
        tick(w, s) { const C = [s.x, 0, s.z], T = L.look(C, [.2, 4.2, .8]), Q = s.h.P.map(p => L.on(T, L.proj(T, p), 1.2)); s.c.set(T); s.lo.show(!s.locked).at(add(C, [0, 0, -.2])); s.h.E.forEach(([i, j], k) => s.i[k].set(Q[i], Q[j])); s.r.forEach((l, i) => l.set([C, s.h.P[i]])); const g = invT(T); s.P = mul([[800, 0, 320], [0, 800, 240], [0, 0, 1]], g.slice(0, 3)); s.e = norm(mul(s.P, [...C, 1])); },
        info: s => s.P ? $`\(\Pi=` + LA.tex(s.P, 0) + $`\)<br>\(\|\Pi\,(\mathbf C,1)^{\top}\|\) = <b class="ok">` + fmt(s.e, 6) + '</b>：光心在核里' : ''
      },
      {
        sec: 'C 真实镜头', title: '径向畸变：直线拍成了弯的',
        q: '广角镜头拍的门框为什么是弧形的？',
        body: $`真实镜头对边缘的光线弯折得更厉害，误差主要沿<b>半径方向</b>。用多项式修正：\[\begin{aligned}x_d&=x\,(1+k_1r^2+k_2r^4)\\y_d&=y\,(1+k_1r^2+k_2r^4)\end{aligned}\]其中 \(r^2=x^2+y^2\)，\((x,y)\) 是理想的归一化坐标，\((x_d,y_d)\) 是实际拍到的。\(k_1<0\) 边缘往里缩，叫<b>桶形</b>畸变；\(k_1>0\) 边缘往外拉，叫<b>枕形</b>畸变。畸变发生在乘 \(\mathbf K\) <b>之前</b>。`,
        bodyS: '把印着方格的塑料片贴在球上，格子会鼓起来，这是桶形；四角往外扯，中间就凹进去，这是枕形。<br>鱼眼镜头、运动相机都很明显。离中心越远，偏得越多，<b>正中心一点不偏</b>。',
        one: '离中心越远偏得越多：乘上 (1 + k₁r² + k₂r⁴)。', next: '假设畸变已经校正。平行的铁轨在照片里为什么会相交？',
        ex: { q: $`\(k_1=-0.2,\ k_2=0\)，理想点 (0.5, 0)。实际拍到哪里？`, s: [$`\(r^2=0.25\)，系数 \(=1-0.2\times0.25=0.95\)`, '0.5 × 0.95 = 0.475'], a: '(0.475, 0)。如果焦距 800 像素，就偏了 20 个像素' },
        note: '有的资料把公式反过来写：由拍到的坐标算理想坐标。两种写法的系数不能混用，用标定软件的结果时要看清说明。',
        scene: '2d', view: { x: [-1, 1], y: [-.8, .8] },
        knobs: [{ k: 'k1', label: $`\(k_1\)`, min: -.35, max: .35, step: .01, val: -.25 }, { k: 'k2', label: $`\(k_2\)`, min: -.1, max: .1, step: .01, val: 0 }],
        draw(g, s, t) { const k = seg(t, .2, 1.2), D = p => { const r = p[0] * p[0] + p[1] * p[1], m = 1 + k * (s.k1 * r + s.k2 * r * r); return [p[0] * m, p[1] * m]; }; range(9, i => { const v = -.8 + i * .2; [0, 1].forEach(q => { const P = range(41, j => { const u = -.8 + j * .04; return q ? [v, u * .75] : [u, v * .75]; }); g.path(P, { c: 'line', w: 1 }); g.path(P.map(D), { c: 'blue', w: 2 }); }); }); const p = [.8, .6]; g.arrow(...p, ...D(p), { c: 'red', w: 3 }); g.dot(...p, { r: 4, c: 'gray' }); g.dot(0, 0, { r: 5, c: 'gold', label: '中心不动', dy: 16 }); s.p = D(p); },
        info: s => `灰格子 = 理想，蓝格子 = 拍到的　角点 (0.80, 0.60) → <b>(${(s.p || [0, 0]).map(x => fmt(x, 3)).join(', ')})</b>　${s.k1 < 0 ? '桶形' : s.k1 > 0 ? '枕形' : '无畸变'}`
      },
      {
        sec: 'D 线与灭点', title: '灭点：平行线在照片里相交的地方',
        why: ['上一步去掉了畸变，直线拍出来还是直线。', '弄清这个交点由什么决定，就知道能拿它测出什么。', '日常：站在铁轨中间，两条轨在天边汇成一点｜工程里：自动驾驶用车道线的灭点估计摄像头装歪了多少'],
        g: { q: '两条平行铁轨在照片里的交点，会随着相机<b>平移</b>（不转动）而移动吗？', o: ['会，走近就变了', '不会', '只有左右移动才变'], a: 1, why: $`灭点 = \(\mathbf K\mathbf R\mathbf d\)，里面没有 \(\mathbf T\)。所以月亮、远山也总跟着你走。` },
        q: '三维里永不相交的平行线，在照片里交在哪？',
        body: $`直线 \(\mathbf X(s)=\mathbf X_0+s\,\mathbf d\)（相机坐标）。让 \(s\to\infty\)：\[\mathbf x\sim\mathbf X_0+s\,\mathbf d\ \sim\ \tfrac1s\mathbf X_0+\mathbf d\ \longrightarrow\ \mathbf d\]起点 \(\mathbf X_0\) 消失了，只剩方向。所以所有方向为 \(\mathbf d\) 的平行线，像都交于同一点，叫<b>灭点</b>；像素坐标是 \(\mathbf v\sim\mathbf K\mathbf d\)（世界方向则先乘 \(\mathbf R\)）。<br>几何含义：从光心出发、和铁轨<b>平行</b>的那条线（绿色），穿过像平面的地方就是灭点。\(d_z=0\) 时没有交点，像仍然平行。`,
        bodyS: '铁轨越往远处，两轨之间的宽度看起来越小，小到零就"碰"在一起。<br>想知道会碰在哪，不用看铁轨：<b>朝着铁轨延伸的方向直直看过去</b>，视线穿过玻璃的位置就是。画面里的绿线就是这条视线，它和铁轨平行，永远不碰铁轨。',
        one: $`灭点 = 方向 \(\mathbf d\) 的像：\(\mathbf v\sim\mathbf K\mathbf R\mathbf d\)，与平移无关。`, next: '一整条直线的像，该用什么来表示？',
        ex: { q: $`\(\mathbf K\) 的焦距 800、主点 (320, 240)。相机坐标里方向 \(\mathbf d=(1,0,2)\) 的平行线，灭点在哪？`, s: [$`\(\mathbf K\mathbf d=(800+640,\ 480,\ 2)=(1440,480,2)\)`, '除以 2'], a: '(720, 240)：在 640 像素宽的照片外面，右侧 80 像素处' },
        scene: '3d', cam: { target: [.3, 2.4, .7], r: 7.4, th: -.75, ph: .48 },
        knobs: [{ k: 'a', label: '铁轨方向', min: -30, max: 30, step: 1, val: 8, fmt: v => v + '°' }, { k: 'x', label: '相机左右', min: -1, max: 1, step: .05, val: 0 }],
        build(w, s) { w.ground({ size: 12, step: 1 }); s.c = w.camera3(I(4), { d: 1.3, w: 1.7, h: 1.2, label: '相机' }); s.L = [0, 1].map(() => w.line([ZERO, [0, 1, 0]], { c: 'pink', r: .03 })); s.sl = range(9, () => w.cyl(ZERO, [0, 1, 0], .025, { c: 'gray' })); s.I = [0, 1].map(() => w.line([ZERO, [0, 1, 0]], { c: 'red', r: .016 })); s.gr = w.line([ZERO, [0, 1, 0]], { c: 'green', r: .016 }); s.v = w.sphere(ZERO, .055, { c: 'green' }); s.lv = w.label('v', '灭点', ZERO, 'green'); },
        tick(w, s) { const C = [s.x, 0, 1.2], T = L.look(C, add(C, [0, 4, -.7])), a = rad(s.a), d = [Math.sin(a), Math.cos(a), 0], n = [Math.cos(a), -Math.sin(a), 0], D = 1.3; s.c.set(T); const g = LA.R(invT(T)), dc = mul(g, d), v = L.on(T, L.dh(dc), D); s.dc = dc; [-.45, .45].forEach((o, i) => { const p0 = add([0, 2.1, 0], n, o), p1 = add(p0, d, 5.6); s.L[i].set([add(p0, d, -.6), p1]); s.I[i].set([L.on(T, L.proj(T, p0), D), L.on(T, L.proj(T, add(p0, d, 400)), D)]); }); s.sl.forEach((c, i) => { const m = add([0, 1.8, 0], d, i * .68); c.set(add(m, n, -.6), add(m, n, .6)); }); s.gr.set([C, add(C, d, 5.6)]); s.v.at(v); s.lv.at(add(v, [0, 0, .08])); [s.gr, s.v, s.lv, ...s.I].forEach(o => o.show(!s.locked)); s.px = [800 * dc[0] / dc[2] + 320, 800 * dc[1] / dc[2] + 240]; },
        info: s => s.px ? `铁轨方向（相机坐标）d = (${s.dc.map(x => fmt(x)).join(', ')})<br>灭点像素 K d → <b>(${fmt(s.px[0], 0)}, ${fmt(s.px[1], 0)})</b>（焦距 800、主点 (320, 240)）` : ''
      },
      {
        sec: 'D 线与灭点', title: '直线的像：一个平面，一个法向量',
        q: '照片里的一条直线，在三维里对应什么？',
        body: $`光心和三维直线确定一个平面，它与像平面的交线就是直线的像。能产生这个像的<b>所有三维点</b>就是这个平面，叫直线的<b>原像</b>。平面用法向量 \(\boldsymbol\ell\) 表示最省事，\(\boldsymbol\ell\) 就叫<b>余像</b>：\[\boldsymbol\ell^{\top}\mathbf x=0\quad\Longleftrightarrow\quad\mathbf x\ \text{在直线的像上}\]\(\boldsymbol\ell=(a,b,c)\) 正是图像直线 \(ax+by+c=0\) 的系数。过两个像点的直线、两条直线的交点：\[\boldsymbol\ell=\mathbf x_1\times\mathbf x_2=\hat{\mathbf x}_1\mathbf x_2,\qquad \mathbf x=\boldsymbol\ell_1\times\boldsymbol\ell_2\]`,
        bodyS: '眯起一只眼，拿一把尺子挡住远处的电线。眼睛、尺子、电线都在同一张"薄片"里。薄片上的任何一根线，看起来都和电线重合。<br>想记住这张薄片，只要记住<b>和它垂直的那根箭头</b>（绿色）就够了。',
        one: $`直线的像用法向量 \(\boldsymbol\ell\) 记；\(\boldsymbol\ell^{\top}\mathbf x=0\)，\(\boldsymbol\ell=\mathbf x_1\times\mathbf x_2\)。`, next: '点也有原像和余像吗？',
        ex: { q: $`求过图像点 (1, 0) 和 (0, 2) 的直线。`, s: [$`\(\boldsymbol\ell=(1,0,1)\times(0,2,1)=(0-2,\ 0-1,\ 2-0)=(-2,-1,2)\)`, $`检查：\(-2\cdot1-0+2=0\)，\(-2\cdot0-2+2=0\)`], a: $`\(\boldsymbol\ell\sim(-2,-1,2)\)，即 \(2x+y=2\)` },
        scene: '3d', cam: { target: [.1, 1.8, .9], r: 6.4, th: -.5, ph: .36 },
        knobs: [{ k: 'a', label: '转动三维直线', min: -50, max: 50, step: 1, val: 22, fmt: v => v + '°' }, { k: 'd', label: '直线远近', min: 2.2, max: 4.4, step: .1, val: 3.2 }],
        build(w, s) { w.ground({ size: 7, step: .5 }); s.T = L.look([0, 0, 1], [0, 4, 1]); w.camera3(s.T, { d: 1.2, w: 1.7, h: 1.3, label: '光心' }); s.L = w.line([ZERO, [1, 0, 0]], { c: 'pink', r: .03 }); s.p = w.poly([ZERO, [1, 0, 0], [1, 1, 0]], { c: 'green', op: .25 }); s.i = w.line([ZERO, [1, 0, 0]], { c: 'red', r: .02 }); s.n = w.arrow(ZERO, [0, 0, 1], { c: 'green', r: .028 }); s.lL = w.label('L', '三维直线', ZERO, 'dark'); s.ln = w.label('n', '\\(\\boldsymbol\\ell\\)', ZERO, 'green'); },
        tick(w, s) { const a = rad(s.a), m = [.1, s.d, 1.35], d = [Math.cos(a), .25, Math.sin(a)], k = s.d / 3.2, A = add(m, d, -1.15 * k), B = add(m, d, 1.15 * k), C = LA.t(s.T), xa = L.proj(s.T, A), xb = L.proj(s.T, B); s.L.set([A, B]); s.p.set([C, A, B]); s.i.set([L.on(s.T, xa, 1.2), L.on(s.T, xb, 1.2)]); let l = unit(cross(L.h(xa), L.h(xb))); if (l[1] > 0) l = scale(l, -1); s.l = l; const n = mul(LA.R(s.T), l); s.n.set(C, add(C, n, .95)); s.ln.at(add(C, n, 1.02)); s.lL.at(add(B, [0, 0, .08])); const mid = L.proj(s.T, add(A, scale(sub(B, A), .3))); s.r = dot(l, L.h(mid)); },
        info: s => s.l ? $`\(\boldsymbol\ell\) = (${s.l.map(x => fmt(x)).join(', ')})　直线上任取一点：\(\boldsymbol\ell^{\top}\mathbf x\) = <b class="ok">${fmt(s.r, 6)}</b>` : ''
      },
      {
        sec: 'D 线与灭点', title: '原像与余像：点和线一张表说清',
        q: '点的像又该怎么用"原像 / 余像"来说？',
        body: $`<b>原像</b>：所有会投影到这个像上的三维点。<b>余像</b>：原像的正交补（和原像里每个向量都垂直的那部分）。<table><tr><th></th><th>点</th><th>直线</th></tr><tr><td>原像</td><td>过光心的线 \(\mathrm{span}(\mathbf x)\)，1 维</td><td>过光心的平面，2 维</td></tr><tr><td>余像</td><td>垂直于视线的平面，由 \(\hat{\mathbf x}\) 的列张成，2 维</td><td>法向量 \(\boldsymbol\ell\)，1 维</td></tr><tr><td>消去式</td><td>\(\hat{\mathbf x}\,\mathbf x=\mathbf 0\)</td><td>\(\boldsymbol\ell^{\top}\mathbf x=0\)</td></tr></table>用途：两边左乘 \(\hat{\mathbf x}\) 就能<b>消掉未知深度</b>：\(\lambda\mathbf x=\Pi\mathbf X\ \Rightarrow\ \hat{\mathbf x}\,\Pi\mathbf X=\mathbf 0\)。第 5、8、10 章反复用这一招。`,
        bodyS: '点的像背后藏着<b>一根棍子</b>（视线），直线的像背后藏着<b>一张纸</b>（平面）。这是"原像"。<br>"余像"换个说法描述同一件事：棍子用"垂直于它的那张纸"来记，纸用"垂直于它的那根棍子"来记。两两互补，凑满三维。',
        one: '点：原像是线、余像是面；直线：原像是面、余像是线。', next: '投影公式全了，可 K 和 (R, T) 的具体数字从哪来？下一章：标定。',
        mis: '原像就是那个三维点本身——单张照片只能给出一整条线，这条线上每个点都会产生同样的像。',
        scene: '3d', cam: { target: [0, 1.2, 1], r: 5.4, th: -.6, ph: .36 },
        knobs: [{ type: 'chips', k: 'm', label: '看谁的像', opts: [['p', '一个点'], ['l', '一条直线']], val: 'p' }, { k: 'x', label: '左右移动', min: -.5, max: .5, step: .02, val: .25 }],
        build(w, s) { if (w.S.W < 760) { const c = { target: [0, 1.2, 1], r: 5.4, th: -.6, ph: .36 }; w.view(Object.assign({}, c, { r: c.r * 1.3 }), true); } s.T = L.look([0, 0, 1], [0, 4, 1]); w.camera3(s.T, { d: 1.2, w: 1.7, h: 1.3 }); w.sphere([0, 0, 1], .06, { c: 'ink' }); s.ry = w.line([ZERO, [0, 1, 0]], { c: 'yellow', r: .02 }); s.pt = w.sphere(ZERO, .06, { c: 'red' }); s.pl = w.poly([ZERO, [1, 0, 0], [0, 1, 0]], { c: 'green', op: .3 }); s.im = w.line([ZERO, [0, 1, 0]], { c: 'red', r: .02 }); s.n = w.arrow(ZERO, [0, 0, 1], { c: 'green', r: .03 }); s.fp = w.poly([ZERO, [1, 0, 0], [0, 1, 0]], { c: 'yellow', op: .3 }); s.a = w.label('a', '', ZERO, 'gold'); s.b = w.label('b', '', ZERO, 'green'); },
        tick(w, s) { const p = s.m === 'p', C = [0, 0, 1], x = [s.x, -.2]; s.ry.show(p); s.pt.show(p); s.pl.show(p); s.im.show(!p); s.n.show(!p); s.fp.show(!p); if (p) { const d = unit(mul(LA.R(s.T), L.h(x))), u = unit(cross(d, [0, 0, 1])), v = cross(d, u); s.ry.set([add(C, d, -.8), add(C, d, 3.4)]); s.pt.at(L.on(s.T, x, 1.2)); s.pl.set([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => add(add(C, u, a * .95), v, b * .95))); s.a.set('原像：视线（1 维）').at(add(C, d, 2.9)); s.b.set('余像：垂直的平面（2 维）').at(add(add(C, u, -.9), v, -.98)); } else { const A = L.on(s.T, [-.62, -.35 + s.x], 1.2), B = L.on(s.T, [.62, .05 + s.x * .4], 1.2), n = unit(cross(sub(A, C), sub(B, C))); s.im.set([A, B]); s.fp.set([C, add(C, sub(A, C), 2.4), add(C, sub(B, C), 2.4)]); const m = n[2] < 0 ? scale(n, -1) : n; s.n.set(C, add(C, m, 1.1)); s.a.set('原像：平面（2 维）').at(add(C, sub(scale(add(A, B), .5), C), 2.1)); s.b.set('余像：法向量（1 维）').at(add(C, m, 1.18)); } },
        info: s => s.m === 'p' ? $`\(\hat{\mathbf x}=` + LA.tex(hat([s.x, -.2, 1])) + $`\)，秩 2，核 = 视线方向` : '原像的维数 + 余像的维数 = 3'
      }
    ],
    quiz: [
      { q: '把物体移到两倍远，它在照片里的长度大约变成？', o: ['四分之一', '不变', '一半', '两倍'], a: 2, e: 'x = fX/Z，Z 加倍，长度减半（面积才是四分之一）。' },
      { q: $`投影矩阵 \(\Pi=\mathbf K[\mathbf R\ \mathbf T]\) 有 12 个元素，为什么只有 11 个自由度？`, o: ['整体乘非零数，结果不变', '最后一个元素固定是 1', '3×4 矩阵的秩最多是 3', '旋转矩阵还要满足约束'], a: 0, e: '齐次坐标下整体尺度没有意义，12 − 1 = 11，正好等于内参 5 + 外参 6。' },
      { q: '相机只平移、不转动，下面哪样东西在照片里不动？', o: ['近处那只杯子的像', '任何一条直线的像', '画面里所有点的像', '无穷远处的灭点'], a: 3, e: $`灭点是方向 \(\mathbf d\) 的像 \(\mathbf K\mathbf R\mathbf d\)，不含 \(\mathbf T\)。有限远的点都会移动，越近动得越多。` },
      { q: $`图像点 \(\mathbf x\) 的<b>余像</b>是？`, o: ['过光心和该点的整条视线', $`垂直于视线的平面，由 \(\hat{\mathbf x}\) 张成`, '像平面', '该点所在的极线'], a: 1, e: $`视线是原像（1 维）；它的正交补是 2 维平面，\(\hat{\mathbf x}\) 秩为 2，它的列张成这个平面。` },
      { q: '标定时发现倾斜参数 s_θ 几乎是 0，这说明？', o: ['像素网格是直角的', '相机没有绕光轴转动', '镜头没有径向畸变', '主点在图像正中心'], a: 0, e: '倾斜描述像素坐标轴是否垂直，和相机朝向、畸变、主点都无关。' },
      { q: $`径向畸变应当在流水线的哪一步加进去？`, o: ['乘外参、换到相机坐标系之前', '乘 K 变成像素坐标之后', '除以深度之后、乘 K 之前', '哪一步加都行，结果一样'], a: 2, e: $`畸变由归一化坐标到光轴的距离 \(r\) 决定，所以先除以深度，再加畸变，最后乘 \(\mathbf K\) 变成像素。` }
    ],
    drills: [
      { en: $`\(\mathbf K=\begin{bmatrix}500&0&300\\0&500&200\\0&0&1\end{bmatrix}\), \(\mathbf R=\mathbf I\), \(\mathbf T=(1,2,5)\). Compute the pixel coordinates of the world point \((1,-1,5)\).`, q: $`\(\mathbf K=\begin{bmatrix}500&0&300\\0&500&200\\0&0&1\end{bmatrix}\)，\(\mathbf R=\mathbf I\)，\(\mathbf T=(1,2,5)\)。求世界点 \((1,-1,5)\) 的像素坐标。`, s: [$`相机坐标：\((1,-1,5)+(1,2,5)=(2,1,10)\)`, '归一化：(0.2, 0.1)', $`\(u=500\times0.2+300=400\)，\(v=500\times0.1+200=250\)`], a: '(400, 250)，深度 10' },
      { en: $`Show that the perspective projection of a 3D line is again a line (no distortion, and the line does not pass through the optical center).`, q: $`证明：三维直线的透视投影仍是直线（不考虑畸变、直线不过光心）。`, s: [$`直线上的点 \(\mathbf X(s)=\mathbf X_0+s\mathbf d\)。取 \(\boldsymbol\ell=\mathbf X_0\times\mathbf d\)，不过光心保证 \(\boldsymbol\ell\neq\mathbf 0\)`, $`\(\boldsymbol\ell^{\top}\mathbf X(s)=(\mathbf X_0\times\mathbf d)^{\top}\mathbf X_0+s(\mathbf X_0\times\mathbf d)^{\top}\mathbf d=0\)`, $`因为 \(\lambda\mathbf x=\mathbf X\)，\(\lambda\neq0\)，所以 \(\boldsymbol\ell^{\top}\mathbf x=0\)`], a: $`所有像点满足同一个线性方程 \(ax+by+c=0\)，所以落在一条直线上` },
      { en: $`Given the two image lines \(x+y=3\) and \(x-y=1\), compute their intersection using the cross product.`, q: $`两条图像直线 \(x+y=3\) 和 \(x-y=1\)，用叉乘求交点。`, s: [$`\(\boldsymbol\ell_1=(1,1,-3),\ \boldsymbol\ell_2=(1,-1,-1)\)`, $`\(\boldsymbol\ell_1\times\boldsymbol\ell_2=(1\cdot(-1)-(-3)(-1),\ (-3)\cdot1-1\cdot(-1),\ 1\cdot(-1)-1\cdot1)=(-4,-2,-2)\)`, '除以 −2'], a: '(2, 1)' },
      { en: $`In a photograph, the vanishing point of one family of parallel lines on the ground lies at the normalized coordinates (0, 0). Where is the vanishing point of another family of parallel lines that is perpendicular to the first? (The optical axis of the camera is parallel to the ground.)`, q: $`一张照片里，地面上一组平行线的灭点在归一化坐标 (0, 0)，另一组与它垂直的平行线的灭点在哪？（相机光轴与地面平行）`, s: ['第一组方向 d₁ = (0, 0, 1)：正对着光轴', '地面上与它垂直的方向是 d₂ = (1, 0, 0)', $`\(\mathbf v\sim(1,0,0)\)，第三个数是 0`], a: '在无穷远处：这组线在照片里仍然水平、互相平行' }
    ],
    summary: [
      { t: '针孔', d: '相似三角形；近大远小来自除以 Z', f: 'x=f\\,X/Z,\\ y=f\\,Y/Z' },
      { t: '完整公式', d: '外参 → 标准投影 → 内参', f: '\\lambda\\mathbf x\'=\\mathbf K\\,\\Pi_0\\,g\\,\\mathbf X' },
      { t: '内参', d: '5 个自由度：焦距 ×2、倾斜、主点 ×2', f: '\\mathbf K=\\begin{bmatrix}fs_x&fs_\\theta&o_x\\\\0&fs_y&o_y\\\\0&0&1\\end{bmatrix}' },
      { t: '畸变', d: '沿半径方向，乘 K 之前', f: 'x_d=x(1+k_1r^2+k_2r^4)' },
      { t: '灭点', d: '方向的像，与平移无关', f: '\\mathbf v\\sim\\mathbf K\\mathbf R\\mathbf d' },
      { t: '原像 / 余像', d: '点 ↔ 线与面；直线 ↔ 面与法向量', f: '\\hat{\\mathbf x}\\mathbf x=\\mathbf 0,\\ \\boldsymbol\\ell^{\\top}\\mathbf x=0' }
    ],
    read: [
      { b: 'm', s: '第 3 章 3.3 节', t: '针孔模型、内参、径向畸变，以及点和线的原像与余像。' },
      { b: 'h', s: '第 6 章 6.1 节', t: '有限相机的投影矩阵 P 怎样由 K、R、中心拼出来。' }
    ]
  });
})();
