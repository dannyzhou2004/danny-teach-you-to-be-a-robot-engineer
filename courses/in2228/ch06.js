/* IN2228 第 6 章：对应点估计（光流、LK、结构张量、Harris、KLT、NCC、特征匹配、RANSAC） */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, det, dot, unit, fmt, seg, clamp, range, lerp, rad, rot2, eigSym, solve, lstsq, sigmoid: sg, mean, sum } = LA, PI = Math.PI;
  /* 图像 A：深色背景上一块斜放的亮方块（边缘平滑），有平坦区、边、角 */
  const BOX = (x, y) => { const c = Math.cos(.35), s = Math.sin(.35), u = c * x + s * y, v = -s * x + c * y; return .12 + .76 * sg((.52 - Math.abs(u)) / .035) * sg((.38 - Math.abs(v)) / .035); };
  /* Harris 那一步多加一块对比度低的小方块，让阈值有东西可筛 */
  const BOX2 = (x, y) => BOX(x, y) + .42 * sg((.14 - Math.abs(x + .68)) / .03) * sg((.14 - Math.abs(y - .55)) / .03);
  const grad = (I, x, y, h = .01) => [(I(x + h, y) - I(x - h, y)) / (2 * h), (I(x, y + h) - I(x, y - h)) / (2 * h)];
  const win = (x, y, r = .13, n = 7) => range(n, i => range(n, j => [x - r + 2 * r * i / (n - 1), y - r + 2 * r * j / (n - 1)])).flat();
  const ten = (I, W) => { const M = [[0, 0], [0, 0]]; W.forEach(([a, b]) => { const g = grad(I, a, b); M[0][0] += g[0] * g[0]; M[0][1] += g[0] * g[1]; M[1][0] += g[0] * g[1]; M[1][1] += g[1] * g[1]; }); return scale(M, 1 / W.length); };
  const SPOT = { c: [.36, .535], e: [.13, -.355], f: [0, 0] }; /* 角、边、平坦处（图像坐标） */
  /* 图像 B：高斯斑点之和，可以解析地模糊（σ） */
  const BL = (() => { const r = LA.rng(21); return range(26, () => [(r() - .5) * 2.8, (r() - .5) * 2.2, .07 + r() * .12, r() > .45 ? .5 : -.45]); })();
  const GI = (() => { const C = {}; return sig => C[sig] || (C[sig] = (Q => (x, y) => { let t = 0; for (const [a, b, c, d] of Q) t += c * Math.exp(-((x - a) ** 2 + (y - b) ** 2) / d); return .5 + t; })(BL.map(([a, b, w, k]) => { const q = w * w + sig * sig; return [a, b, k * w * w / q, 2 * q]; }))); })();
  /* id 相同且 key 不变时只贴缓存 */
  const show = (g, s, id, key, I, q, n = 46) => { const a = q([-q.hx, q.hy]), b = q([q.hx, -q.hy]); L.heat(g, s, id, key, (X, Y) => I(...q.inv([X, Y])), { x: [a[0], b[0]], y: [a[1], b[1]], n, cm: 'gray', lo: 0, hi: 1 }); };

  RCI.chapter(6, {
    title: '对应点估计', en: 'Estimating Point Correspondence',
    intro: { need: '偏导数的意思（往 x 方向挪一点点，函数变多少）；第 2 章的最小二乘和特征值。', goals: ['由亮度恒定推出光流约束，并说出为什么一个点只能得到一条方程', '用 Lucas–Kanade 手算一个小窗口的位移', '用结构张量的特征值判断平坦、边、角，并算 Harris 响应', '说出 SSD 和 NCC 各自怕什么', '算 RANSAC 需要抽多少次'] },
    steps: [
      {
        sec: 'A 光流', title: '同一个点，在下一张照片里去哪了',
        q: '后面所有算法都要"对应点"。电脑怎么知道这一张里的某个点，在那一张里是哪个？',
        why: ['对应点错了，后面的数学再漂亮也没用。', '先想清楚哪种点容易找、哪种不可能找到。', '日常：玩"找不同"时，一面白墙没法对，墙上的插座一眼就对上｜机器人：视觉里程计每帧要跟踪几百个这样的点'],
        g: { q: '在左图选一小块，到右图里找最像的位置。选哪里，答案最不会含糊？', o: ['亮块正中间（纯色）', '亮块的直边上', '亮块的角上'], a: 2, why: '纯色区域到处都像；直边上的小块沿着边滑动都一样像；只有角，往哪边挪都会变样。' },
        body: $`<b>对应问题</b>：给定图 1 中的点 \(\mathbf x_1\)，找图 2 中同一个三维点的像 \(\mathbf x_2\)。最直接的办法：取 \(\mathbf x_1\) 周围一小块，在图 2 里挪来挪去，算亮度差的平方和（SSD），最小处就是答案。右图是现算的 SSD 图：颜色越浅越像。<br>两种情形：<ul><li><b>小位移</b>（视频相邻帧）：用导数直接算出往哪挪，即光流 / Lucas–Kanade</li><li><b>大位移</b>（换了站位拍）：外观变化大，要靠特征点匹配</li></ul>`,
        bodyS: '拿一小片拼图去找它原来的位置。纯蓝天的碎片放哪都行；只有一条直边的碎片，沿着边滑动都对得上；带着<b>角</b>的碎片，只有一个地方卡得住。<br>拖动左图的方框，右边那张"像不像地图"会告诉你：是一个坑、一条沟，还是一整片平地。',
        one: '小块匹配：角点只有一个坑，边是一条沟，平坦处全是底。', next: '每个位置都试一遍太慢。位移很小时，能不能直接算出来？',
        drag: '拖动左图的方框', scene: '2d', view: { x: [0, 10], y: [0, 7.4] },
        init(s) { s.p = [2.35 + .36 * 2.1, 3.9 - .535 * 2.1]; s.d = [.12, -.08]; },
        draw(g, s) {
          const q = L.img(g, 2.35, 3.9, 2.25, 1.9, { hx: 1.07, title: s.locked ? '图 1' : '图 1（拖方框）', c: 'blue' }); show(g, s, 'I', 0, BOX, q); const c = q.inv(s.p), key = c.map(x => x.toFixed(2)).join(); const m = L.img(g, 7.6, 3.9, 2.25, 1.9, { hx: .34, title: '图 2 里每个偏移的 SSD', c: 'orange' });
          if (s.key !== key) { s.key = key; const W = win(...c, .13, 6), T = W.map(p => BOX(...p)), n = 23; s.S = range(n, j => range(n, i => { const u = -.33 + .66 * i / (n - 1), v = -.28 + .56 * j / (n - 1); return sum(W.map((p, k) => (BOX(p[0] + u - s.d[0], p[1] + v - s.d[1]) - T[k]) ** 2)); })); const l = eigSym(ten(BOX, W)).w; s.kind = l[1] > 1.2 ? '角：只有一个坑' : l[0] > 1.2 ? '边：一条沟' : '平坦：到处都是底'; }
          if (!s.locked) { L.heat(g, s, 'S', s.key, s.S, { x: [5.36, 9.84], y: [2.02, 5.78], cm: 'heat', lo: 0, hi: Math.max(2, ...s.S.flat()) }); g.cross(...m(s.d), { c: 'green', w: 3, r: 8 }); g.text(...m(s.d), '真实偏移', { c: 'green', bold: 1, dy: 20 }); }
          if (!s.locked) { const h = .13 * q.s; g.rect(s.p[0] - h, s.p[1] - h, 2 * h, 2 * h, { c: 'red', w: 3, r: 0 }); g.handle('p', s.p, { c: 'red', r: 6, min: [.6, 2.4], max: [4.1, 5.4] }); }
        },
        info: s => s.kind ? `这一小块属于：<b>${s.kind}</b>` : ''
      },
      {
        sec: 'A 光流', title: '亮度恒定：挪了多少 = 差了多少 ÷ 斜率',
        q: '位移很小时，怎样用导数直接算出位移？',
        body: $`假设同一个点移动后亮度不变（<b>亮度恒定</b>）：\[I(\mathbf x(t),t)=\text{const}\]对 \(t\) 求导（链式法则），\(\mathbf v=\dot{\mathbf x}\) 是图像上的速度：\[\nabla I^{\top}\mathbf v+I_t=0\]这就是<b>光流约束方程</b>。\(\nabla I=(I_x,I_y)\) 是亮度对 \(x,y\) 的偏导，\(I_t\) 是同一位置两帧的亮度差。先看一维：\(I_x v+I_t=0\)，所以 \(v=-I_t/I_x\)。曲线向右挪，上坡处亮度就变小。它用直线代替曲线，所以<b>位移要小</b>。`,
        bodyS: '山坡整体往右平移一点点，你站着不动，发现脚下的地面低了 2 厘米。知道坡度是"每走 1 厘米升 4 厘米"，就能算出山移动了半厘米。<br><b>高度差 ÷ 坡度 = 移动距离</b>。但如果山移动得太远，你脚下已经是另一片坡了，这招就失灵。拖大位移看看。',
        one: $`光流约束：\(\nabla I^{\top}\mathbf v+I_t=0\)；只对小位移成立。`, next: '图像是二维的，速度有两个未知数，一条方程够吗？',
        ex: { q: $`某点 \(I_x=4,\ I_t=-2\)（一维）。位移是多少？`, s: [$`\(v=-I_t/I_x=-(-2)/4\)`], a: $`\(v=0.5\)，向右半个像素` },
        note: '亮度恒定默认物体是漫反射的，灯光和曝光也不变。反光、阴影和自动曝光都会破坏它。',
        scene: '2d', view: { x: [-2.4, 2.8], y: [-.35, 2.2] },
        knobs: [{ k: 'd', label: '真实位移', min: -.9, max: .9, step: .02, val: .24 }, { k: 'x', label: '观察位置', min: -1.2, max: 1.2, step: .05, val: -.5 }],
        draw(g, s) { const f = x => .3 + 1.5 * Math.exp(-x * x / .9) + .15 * Math.sin(2.2 * x), h = x => f(x - s.d), Ix = (f(s.x + .005) - f(s.x - .005)) / .01, It = h(s.x) - f(s.x), v = -It / Ix; s.r = { Ix, It, v }; g.arrow(-2.3, 0, 2.7, 0, { c: 'mut', w: 1.5, label: 'x' }); g.plot(f, -2.3, 2.4, { c: 'blue', w: 3 }); g.plot(h, -2.3, 2.4, { c: 'orange', w: 3 }); g.text(-2.2, 1.98, '蓝：第 1 帧　橙：第 2 帧', { align: 'left', bold: 1, fs: 14 }); g.line(s.x, 0, s.x, 2.05, { c: 'gray', dash: true }); g.line(s.x - .5, f(s.x) - .5 * Ix, s.x + .5, f(s.x) + .5 * Ix, { c: 'purple', w: 2 }); g.line(s.x, f(s.x), s.x, h(s.x), { c: 'red', w: 5 }); g.text(s.x, (f(s.x) + h(s.x)) / 2, 'I_t', { c: 'red', bold: 1, dx: 20 }); g.dot(s.x, f(s.x), { r: 6, c: 'blue' }); const y = h(s.x); g.arrow(s.x, -.13, s.x + s.d, -.13, { c: 'green', w: 4 }); g.arrow(s.x, -.27, s.x + clamp(v, -2, 2), -.27, { c: 'purple', w: 4 }); void y; },
        info: s => s.r ? `斜率 I_x = ${fmt(s.r.Ix)}，亮度差 I_t = ${fmt(s.r.It)}<br>估计 v = −I_t / I_x = <b class="${Math.abs(s.r.v - s.d) < .06 ? 'ok' : 'no'}">${fmt(s.r.v)}</b>　真实 ${fmt(s.d)}（绿 = 真实，紫 = 估计）` : ''
      },
      {
        sec: 'A 光流', title: '孔径问题：小圆孔里看到的运动',
        why: ['上一步得到了光流约束这条方程。', '看清它管得到什么、管不到什么，才知道该补什么。', '日常：理发店的彩色转筒明明在水平转，看上去却在往上爬｜工程里：鼠标底下的小相机靠跟踪桌面花纹量位移'],
        g: { q: '透过一个小圆孔看一根斜线在移动，线的两端都看不见。能看出它真实的移动方向吗？', o: ['能，盯着线上一个点看就能跟住', '不能，只能看出垂直于线的那部分', '只要移动得慢就能'], a: 1, why: '沿着线本身滑动，孔里的画面完全不变，所以这一部分看不出来。' },
        q: $`\(\nabla I^{\top}\mathbf v+I_t=0\) 只有一条。靠它能知道速度的什么？`,
        body: $`\(\nabla I\) 垂直于亮度的等高线（也就是垂直于边缘）。方程只约束 \(\mathbf v\) 在 \(\nabla I\) 方向上的分量：\[\frac{\nabla I^{\top}\mathbf v}{\|\nabla I\|}=-\frac{I_t}{\|\nabla I\|}\]这叫<b>法向流</b>。沿着边缘方向的分量，加多少都满足方程。这就是<b>孔径问题</b>。换句话说：在"速度平面"上，一条约束是一条<b>直线</b>，不是一个点。转动真实运动方向，看孔里的画面何时一模一样。`,
        bodyS: '从门缝里看一根很长的竹竿被人搬过去。竹竿往右走，还是顺着自己的方向抽走，门缝里看起来<b>没有区别</b>。<br>绿箭头是真的，红箭头是门缝里能看出来的。改变真实方向，只要红箭头不变，孔里的画面就不变。',
        one: '单个点只能看出垂直于边缘的运动。', next: '缺一条方程，从哪里借？',
        ex: { q: $`\(\nabla I=(3,4),\ I_t=-10\)。求法向流。`, s: [$`\(\|\nabla I\|=5\)，大小 \(=10/5=2\)`, $`方向 \(\nabla I/5=(0.6,0.8)\)`], a: $`法向流 (1.2, 1.6)；真实速度可能是它再加上 \((-4,3)\) 的任意倍` },
        scene: '2d', view: { x: [-2.6, 2.6], y: [-2.1, 2.1] },
        knobs: [{ k: 'a', label: '真实方向', min: -60, max: 60, step: 1, val: 50, fmt: v => v + '°' }, { type: 'chips', k: 'm', label: '遮挡', opts: [[1, '透过圆孔看'], [0, '拿掉挡板']], val: 1 }],
        draw(g, s, t) { const n = [1, 0], b = .42, a = rad(s.a), al = rad(-25), N = [Math.cos(al), Math.sin(al)], D = [-N[1], N[0]], vn = .75, dir = [Math.cos(al + a), Math.sin(al + a)], sp = vn / Math.cos(a), u = (t % 3) / 3, c = add(scale(N, -.55), scale(dir, sp * 1.5 * u), 1).map((x, i) => x - D[i] * .5625 * Math.tan(a)), hl = 1.75; void n; void b; const bar = () => { g.line(...add(c, scale(D, -hl)), ...add(c, scale(D, hl)), { c: 'ink', w: 12 }); g.dot(...add(c, scale(D, hl)), { r: 8, c: 'orange' }); g.dot(...add(c, scale(D, -hl)), { r: 8, c: 'orange' }); }; if (s.m) { const cx = g.ctx; g.circle(0, 0, .72, { c: null, fill: 'panel' }); cx.save(); cx.beginPath(); cx.arc(g.X(0), g.Y(0), .72 * g.unit, 0, 7); cx.clip(); bar(); cx.restore(); g.circle(0, 0, .72, { c: 'ink', w: 5 }); } else bar(); if (!s.locked) { const o = [.75, -1.5]; g.arrow(...o, ...add(o, scale(dir, sp)), { c: 'green', w: 4 }); g.arrow(...o, ...add(o, scale(N, vn)), { c: 'red', w: 4 }); g.line(...add(o, add(scale(N, vn), scale(D, -.7))), ...add(o, add(scale(N, vn), scale(D, 2.6))), { c: 'gray', dash: true }); g.text(.6, -1.62, '绿 = 真实\n红 = 看得出的', { align: 'right', bold: 1, fs: 13 }); } s.v = [vn, sp * Math.cos(a), sp * Math.sin(a)]; },
        info: s => s.v ? `垂直于线的分量（看得出）：<b class="ok">${fmt(s.v[1])}</b>　沿着线的分量（看不出）：<b class="no">${fmt(s.v[2])}</b>` : ''
      },
      {
        sec: 'B 小窗口', title: 'Lucas–Kanade：让邻居一起投票',
        q: '一个点方程不够，用一小片点行不行？',
        body: $`假设小窗口 \(W\) 里所有点<b>速度相同</b>，每个点贡献一条约束，用最小二乘求折中：\[E(\mathbf v)=\sum_{\mathbf x\in W}\big(\nabla I^{\top}\mathbf v+I_t\big)^2\]令梯度为零，得到 2×2 方程组：\[\underbrace{\sum\begin{bmatrix}I_x^2&I_xI_y\\I_xI_y&I_y^2\end{bmatrix}}_{\mathbf M}\mathbf v=-\underbrace{\sum\begin{bmatrix}I_xI_t\\I_yI_t\end{bmatrix}}_{\mathbf q}\ \Rightarrow\ \mathbf v=-\mathbf M^{-1}\mathbf q\]画面是"速度平面"：每条灰线是一个像素的约束。角上的线交于一点；边上的线几乎重合，定不下来。`,
        bodyS: '每个像素只肯说半句话："速度在这条线上。"单独听没用。<br>把一小片像素叫来，墙角处的像素各说各的线，<b>交点</b>就是答案；直边上的像素说的全是同一条线，叫再多人也没用。切换三种位置看线怎么分布。',
        one: $`窗口内共同速度：\(\mathbf M\mathbf v=-\mathbf q\)。`, next: 'M 什么时候可逆？能不能提前知道哪里值得算？',
        ex: { q: $`\(\mathbf M=\begin{bmatrix}6&2\\2&4\end{bmatrix},\ \mathbf q=(-8,-6)\)。求 \(\mathbf v\)。`, s: [$`方程：\(6u+2v=8,\ \ 2u+4v=6\)`, $`第一式 ×2 减第二式：\(10u=10\Rightarrow u=1\)，代回 \(v=1\)`], a: $`\(\mathbf v=(1,1)\)` },
        hard: $`展开 \(E(\mathbf v)=\mathbf v^{\top}\mathbf M\mathbf v+2\mathbf q^{\top}\mathbf v+\sum I_t^2\)，梯度 \(2\mathbf M\mathbf v+2\mathbf q=\mathbf 0\)。<br>窗口大一些时，"速度相同"太粗糙，可以换成<b>仿射运动</b> \(\mathbf v(\mathbf x)=\mathbf S(\mathbf x)\mathbf p\)，\[\mathbf S(\mathbf x)=\begin{bmatrix}x&y&1&0&0&0\\0&0&0&x&y&1\end{bmatrix}\]同样是线性最小二乘，只是未知数从 2 个变成 6 个：\(\big(\sum\mathbf S^{\top}\nabla I\nabla I^{\top}\mathbf S\big)\mathbf p=-\sum\mathbf S^{\top}\nabla I\,I_t\)。`,
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ type: 'chips', k: 'm', label: '窗口放在', opts: [['c', '角'], ['e', '边'], ['f', '平坦处']], val: 'c' }],
        init(s) { s.d = [.02, .012]; },
        draw(g, s) {
          const q = L.img(g, 2.2, 4, 2.1, 1.85, { hx: 1, title: '图像与窗口', c: 'blue' }); show(g, s, 'I', 0, BOX, q, 40); const c = SPOT[s.m], W = win(...c, .13, 7), h = .13 * q.s, C = q(c); g.rect(C[0] - h, C[1] - h, 2 * h, 2 * h, { c: 'red', w: 3, r: 0 });
          const J = (x, y) => BOX(x - s.d[0], y - s.d[1]), G = W.map(p => grad(BOX, ...p)), It = W.map(p => J(...p) - BOX(...p)); let M = [[0, 0], [0, 0]], Q = [0, 0]; G.forEach((a, i) => { M = add(M, LA.outer(a, a)); Q = add(Q, a, It[i]); }); const w = eigSym(M).w; s.w = w; s.v = w[1] > 8 ? solve(M, scale(Q, -1)) : null;
          const b = g.panel(.47, .1, 1, .92, { title: '速度平面：每条线 = 一个像素的约束', x: [-.05, .07], y: [-.055, .065], free: false }); b.axes({ xl: 'u', yl: 'v' }); b.clip(() => { G.forEach((a, i) => { const n = norm(a); if (n < .25) return; const p = scale(a, -It[i] / (n * n)), d = scale([-a[1], a[0]], 1 / n); b.line(...add(p, scale(d, -.3)), ...add(p, scale(d, .3)), { c: 'gray', w: 1.2, a: clamp(n / 6, .12, .6) }); }); b.dot(...s.d, { r: 9, fill: 'none', ring: 'green', w: 3 }); if (s.v) b.dot(...s.v, { r: 5, c: 'red' }); }); if (s.m === 'f') b.text(.01, .03, '几乎没有约束', { c: 'mut', bold: 1 });
        },
        info: s => s.w ? `真实位移（绿圈）= (${fmt(s.d[0], 3)}, ${fmt(s.d[1], 3)})　LK 估计（红点）= <b>${s.v ? `(${fmt(s.v[0], 3)}, ${fmt(s.v[1], 3)})` : '<span class="no">M 接近奇异，解不出来</span>'}</b><br>M 的特征值：${fmt(s.w[0], 1)}，${fmt(s.w[1], 1)}` : ''
      },
      {
        sec: 'B 小窗口', title: '结构张量：两个特征值分出平、边、角',
        why: ['上一步：M 不可逆就求不出速度。', 'M 只和第 1 帧有关，跟踪之前就能挑好点。', '日常：摸一块布，纹路只朝一个方向还是横竖都有，手指一摸就知道｜工程里：先挑几百个"好跟踪"的点，再开始算运动'],
        q: '怎样提前判断一个窗口好不好跟踪？',
        body: $`\(\mathbf M=\sum_W\nabla I\,\nabla I^{\top}\) 叫<b>结构张量</b>，对称半正定。它的特征值 \(\lambda_1\ge\lambda_2\ge0\) 说明窗口里的梯度分布：<ul><li>两个都小：<b>平坦</b>，没有梯度，秩约为 0</li><li>一大一小：<b>边</b>，梯度都朝一个方向，秩约为 1，正是孔径问题</li><li>两个都大：<b>角</b>，梯度朝各个方向，秩 2，\(\mathbf M\) 可逆</li></ul>画面和读数里的 \(\mathbf M\) 取的是窗口内的平均（再除以像素个数），所以数值比上一步的求和小得多，分平、边、角的道理一样。<br>右图每个点是窗口里一个像素的梯度 \((I_x,I_y)\)，椭圆由 \(\mathbf M\) 画出，半轴正比于 \(\sqrt{\lambda_i}\)。拖动方框走一遍。`,
        bodyS: '在方框里撒一把小指南针，每根针指向"变亮最快"的方向。纯色处针都没力气；直边上的针全朝一边；角上的针朝两边散开。<br>把针尖画在右图：<b>一团在原点、一条线、散成一片</b>，对应平、边、角。椭圆又胖又大的地方就是好点。',
        one: $`\(\lambda_2\) 大 = 角 = 好跟踪。`, next: '整张图上百万个像素，每个都求特征值太慢，有没有更快的打分？',
        drag: '拖动方框', scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        init(s) { s.p = [2.2 + .36 * 2.1, 4 - .535 * 2.1]; },
        draw(g, s) { const q = L.img(g, 2.2, 4, 2.1, 1.85, { hx: 1, title: '图像', c: 'blue' }); show(g, s, 'I', 0, BOX, q, 40); const c = q.inv(s.p), key = c.join(), h = .13 * q.s; if (s.key !== key) { s.key = key; const W = win(...c, .13, 9); s.M = ten(BOX, W); s.e = eigSym(s.M); s.G = W.map(p => grad(BOX, ...p)); } const b = g.panel(.47, .1, 1, .92, { title: '窗口内每个像素的梯度', x: [-7, 7], y: [-7, 7], free: false }); b.axes({ xl: 'I_x', yl: 'I_y' }); s.G.forEach(a => b.dot(a[0], a[1], { r: 3.5, c: 'blue', a: .55 })); b.cov([0, 0], s.M, 1.6, { c: 'red', w: 3, fill: 'red', fa: .08 }); g.rect(s.p[0] - h, s.p[1] - h, 2 * h, 2 * h, { c: 'red', w: 3, r: 0 }); g.handle('p', s.p, { c: 'red', r: 6, min: [.5, 2.5], max: [3.9, 5.5] }); },
        info: s => s.e ? `λ₁ = ${fmt(s.e.w[0])}，λ₂ = ${fmt(s.e.w[1])}　→　<b>${s.e.w[1] > 1.2 ? '角（好跟踪）' : s.e.w[0] > 1.2 ? '边（只能测一个方向）' : '平坦（没法跟踪）'}</b>` : ''
      },
      {
        sec: 'B 小窗口', title: 'Harris 角点：不求特征值也能打分',
        q: '怎样用两次加减乘，就近似出"两个特征值都大"？',
        body: $`2×2 矩阵有 \(\lambda_1\lambda_2=\det\mathbf M\)，\(\lambda_1+\lambda_2=\mathrm{tr}\,\mathbf M\)。<b>Harris 响应</b>：\[C=\det(\mathbf M)-\kappa\,\mathrm{tr}^2(\mathbf M)=\lambda_1\lambda_2-\kappa(\lambda_1+\lambda_2)^2\]\(\kappa\) 常取 0.04–0.06。角：\(C\) 为大的正数；边：\(\lambda_2\approx0\)，\(C\approx-\kappa\lambda_1^2<0\)；平坦：\(C\approx0\)。检测步骤：每个像素算 \(C\) → 只留大于阈值的 → 只留局部最大的（<b>非极大值抑制</b>）。画面是对整张图现算的响应：红正蓝负。另一种常用打分直接用 \(\lambda_{\min}(\mathbf M)\)（Shi–Tomasi）。`,
        bodyS: '评选"方方面面都强"的人：把两科成绩<b>相乘</b>，再扣掉一点总分。偏科的人（一科 100、一科 0）乘出来是 0，还要倒扣，得负分；两科都好的人分数才高。<br>边就是偏科生，角就是全才。左下角那块灰方块对比度低，它的角得分也低。拖动阈值，看最后剩下哪几个红圈。',
        one: $`\(C=\det\mathbf M-\kappa\,\mathrm{tr}^2\mathbf M\)：角为正，边为负，平坦约 0。`, next: '挑好了点，两帧之间位移稍大时，一次计算不准怎么办？',
        ex: { q: $`\(\kappa=0.05\)。比较 \(\mathbf M_1=\begin{bmatrix}6&2\\2&4\end{bmatrix}\) 和 \(\mathbf M_2=\begin{bmatrix}10&0\\0&0.1\end{bmatrix}\)。`, s: [$`\(\mathbf M_1\)：\(\det=20,\ \mathrm{tr}=10\)，\(C=20-5=15\)`, $`\(\mathbf M_2\)：\(\det=1,\ \mathrm{tr}=10.1\)，\(C=1-0.05\times102.01=-4.10\)`], a: $`\(\mathbf M_1\) 是角，\(\mathbf M_2\) 是边` },
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ k: 'th', label: '阈值（占最大值）', min: .02, max: .95, step: .01, val: .3 }],
        init(s) { const nx = 40, ny = 34; s.nx = nx; s.ny = ny; /* 5×5 窗口的格距正好等于像素格距 0.05，梯度先算一遍再求和 */ const G = range(ny + 4, j => range(nx + 4, i => grad(BOX2, -1 + 2 * (i - 1.5) / nx, -.85 + 1.7 * (j - 1.5) / ny))); s.C = range(ny, j => range(nx, i => { let a = 0, b = 0, c = 0; for (let v = 0; v < 5; v++) for (let u = 0; u < 5; u++) { const [p, q] = G[j + v][i + u]; a += p * p; b += p * q; c += q * q; } a /= 25; b /= 25; c /= 25; return a * c - b * b - .05 * (a + c) ** 2; })); s.mx = Math.max(...s.C.flat()); s.pk = []; s.C.forEach((r, j) => r.forEach((v, i) => { if (v > .01 * s.mx && [-2, -1, 0, 1, 2].every(a => [-2, -1, 0, 1, 2].every(b => (s.C[j + a] || [])[i + b] === undefined || s.C[j + a][i + b] <= v))) s.pk.push([-1 + 2 * (i + .5) / nx, -.85 + 1.7 * (j + .5) / ny, v / s.mx]); })); },
        draw(g, s) { const q = L.img(g, 2.45, 4, 2.3, 1.95, { hx: 1, title: '图像和检测到的角', c: 'blue' }), m = L.img(g, 7.55, 4, 2.3, 1.95, { hx: 1, title: 'Harris 响应 C', c: 'purple' }); show(g, s, 'I', 0, BOX2, q, 40); L.heat(g, s, 'C', 0, s.C, { x: [5.25, 9.85], y: [2.05, 5.95], cm: 'div', lo: -s.mx, hi: s.mx }); s.n = 0; s.pk.forEach(p => { if (p[2] >= s.th) { s.n++; g.dot(...q(p), { r: 9, fill: 'none', ring: 'red', w: 3 }); } }); g.text(7.55, 1.75, '红 = 正（角）　蓝 = 负（边）', { c: 'mut', fs: 13 }); void m; },
        info: s => s.n == null ? '' : `超过阈值的局部最大值：<b>${s.n}</b> 个`
      },
      {
        sec: 'C 跟踪', title: 'KLT 跟踪：算一步、挪一步、再算一步',
        why: ['光流公式只在位移很小时准。', '迭代 + 由粗到精，把"很小"放宽到几十个像素。', '日常：先看缩小的地图找到大概街区，再放大找门牌｜工程里：KLT 跟踪器几十年来一直是视觉里程计的标配'],
        g: { q: '位移比图像里的斑点还大得多时，直接在原图上迭代 LK，多半会怎样？', o: ['多迭代几次总会到', '停在错误的地方', '自动变成零位移'], a: 1, why: '导数只看得到身边的坡度，离得太远时，下坡方向通向另一个坑，这叫局部最小。' },
        q: '位移大一点，怎么还能用 LK？',
        body: $`每次迭代：用当前位移 \(\mathbf d\) 把图 2 挪回来，重新算亮度差，解出小修正 \(\Delta\mathbf d\)，累加：\[\Delta\mathbf d=-\mathbf M^{-1}\sum_W\nabla I\,\big(I_2(\mathbf x+\mathbf d)-I_1(\mathbf x)\big),\quad \mathbf d\leftarrow\mathbf d+\Delta\mathbf d\]位移更大时用<b>图像金字塔</b>：先在模糊缩小的图上估大位移，再到清晰层细化，叫<b>由粗到精</b>。完整的 <b>KLT 跟踪器</b>（Kanade–Lucas–Tomasi，三位作者的姓；LK 是 Lucas–Kanade）= 选 \(\lambda_{\min}\) 大的点 + 迭代 LK + 误差过大就丢弃。画面里每一步都是真算的；改大位移，比较两种做法。`,
        bodyS: '蒙着眼找山谷，只能感觉脚下的坡度。离谷底近，走几步就到；离得远，很可能掉进旁边的小坑。<br>先把地面<b>抹平</b>（模糊），小坑消失，只剩一个大坡，顺着走就能到附近；再恢复细节，精确落到谷底。',
        one: '迭代修正 + 图像金字塔 = 能跟踪较大位移。', next: '灯光一暗，亮度整体变了，还能靠"亮度差"找吗？',
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ k: 'D', label: '真实位移', min: .05, max: .6, step: .01, val: .34 }, { type: 'chips', k: 'py', label: '做法', opts: [[0, '只用原图'], [1, '金字塔']], val: 0 }],
        init(s) { s.c = [-.3, .1]; s.run = () => { const key = s.D + '|' + s.py; if (s.key === key) return; s.key = key; const D = [s.D, -.45 * s.D], W = win(...s.c, .2, 9); let d = [0, 0]; s.H = [{ d, l: s.py ? .32 : 0 }]; (s.py ? [.32, .16, .06, 0] : [0]).forEach(sig => { const A = GI(sig), n = s.py ? 4 : 14; for (let k = 0; k < n; k++) { let M = [[0, 0], [0, 0]], q = [0, 0]; W.forEach(p => { const x = [p[0] + d[0] - D[0], p[1] + d[1] - D[1]], g = grad(A, ...x), e = A(...x) - A(...p); M = add(M, LA.outer(g, g)); q = add(q, g, e); }); const dd = det(M) > 1e-6 ? solve(M, scale(q, -1)) : [0, 0], nn = norm(dd); d = add(d, nn > .15 ? scale(dd, .15 / nn) : dd); s.H.push({ d, l: sig }); } }); s.Dv = D; s.t0 = s.t; }; },
        draw(g, s, t) { s.run(); const k = Math.min(s.H.length - 1, Math.floor(Math.max(0, t - s.t0) * 3)), h = s.H[k], A = GI(h.l), q = L.img(g, 2.45, 4, 2.3, 1.95, { hx: 1.15, title: '图 1：要跟踪的窗口', c: 'blue' }), m = L.img(g, 7.55, 4, 2.3, 1.95, { hx: 1.15, title: h.l ? '图 2（模糊层）' : '图 2（原图）', c: 'orange' }); show(g, s, 'A' + h.l, 0, A, q, 34); show(g, s, 'B' + h.l, s.D, (x, y) => A(x - s.Dv[0], y - s.Dv[1]), m, 34); const bx = (q, c, col, o = {}) => { const w = .2 * q.s, C = q(c); g.rect(C[0] - w, C[1] - w, 2 * w, 2 * w, Object.assign({ c: col, w: 3, r: 0 }, o)); }; bx(q, s.c, 'red'); bx(m, add(s.c, s.Dv), 'green', { dash: true }); bx(m, add(s.c, h.d), 'red'); for (let i = 1; i <= k; i++) g.line(...m(add(s.c, s.H[i - 1].d)), ...m(add(s.c, s.H[i].d)), { c: 'yellow', w: 3 }); s.k = k; s.er = norm(sub(h.d, s.Dv)); s.done = k === s.H.length - 1; g.text(7.55, 1.75, '绿虚线 = 正确位置　红 = 当前估计', { c: 'mut', fs: 13 }); },
        info: s => s.er == null ? '' : `第 ${s.k} 次迭代，离正确位置 <b class="${s.er < .01 ? 'ok' : 'no'}">${fmt(s.er, 3)}</b>${s.done ? s.er < .01 ? '　跟上了' : '　卡在局部最小' : ''}`
      },
      {
        sec: 'C 跟踪', title: 'NCC：灯光变了也能比',
        q: '第二张照片整体变暗、对比度变低，怎么比两块像不像？',
        body: $`<b>SSD</b> \(\sum(I_1-I_2)^2\) 直接比亮度，灯光一变就失灵。<b>归一化互相关</b>（NCC）先减均值，再除以长度：\[\mathrm{NCC}=\frac{\sum_i(a_i-\bar a)(b_i-\bar b)}{\sqrt{\sum_i(a_i-\bar a)^2}\,\sqrt{\sum_i(b_i-\bar b)^2}}\in[-1,1]\]几何含义：把两块各看成一个向量，去掉均值后求<b>夹角的余弦</b>。因此 \(b_i=\alpha a_i+\beta\)（\(\alpha>0\)）时 NCC 恒为 1，对比度和亮度的变化都不影响。右边两条曲线：把模板滑过整个信号时的 SSD 和 NCC。`,
        bodyS: '同一首歌，一个用大音箱放，一个用手机放。比音量的话差得远；比<b>旋律起伏</b>，一模一样。<br>SSD 比音量，NCC 比旋律。调低对比度、整体提亮：SSD 的最低点可能跑掉，NCC 的最高点纹丝不动。',
        one: 'NCC = 去掉均值后两块的夹角余弦，不怕亮度和对比度变化。', next: '换了站位拍，图像会旋转、缩放，小方块还能直接比吗？',
        ex: { q: 'a = (1, 2, 3, 4)，b = (3, 5, 7, 9)，c = (1, 3, 2, 4)。求 NCC(a, b) 和 NCC(a, c)。', s: ['b = 2a + 1，去均值后与 a 成正比 ⇒ NCC = 1', 'a − 2.5 = (−1.5, −0.5, 0.5, 1.5)，c − 2.5 = (−1.5, 0.5, −0.5, 1.5)', '分子：2.25 − 0.25 − 0.25 + 2.25 = 4；两个长度平方都是 5', '4 / 5 = 0.8'], a: 'NCC(a, b) = 1，NCC(a, c) = 0.8。而 SSD(a, b) = 54，SSD(a, c) = 2，SSD 会选错' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'al', label: '对比度 α', min: .3, max: 1.6, step: .05, val: .5 }, { k: 'be', label: '亮度偏移 β', min: -.4, max: .6, step: .02, val: .56 }],
        init(s) { const r = LA.rng(12); let v = .5; s.f = range(60, () => (v = clamp(v + r.n(0, .17) - (v - .5) * .18, 0, 1))); s.p0 = 34; s.w = 11; },
        draw(g, s) { const n = 60, w = s.w, T = s.f.slice(s.p0, s.p0 + w), S = s.f.map(x => s.al * x + s.be), ssd = [], ncc = [], mt = mean(T), Tn = T.map(x => x - mt); for (let i = 0; i + w <= n; i++) { const b = S.slice(i, i + w), m = mean(b), B = b.map(x => x - m); ssd.push(sum(b.map((x, k) => (x - T[k]) ** 2))); ncc.push(dot(Tn, B) / (norm(Tn) * norm(B) || 1)); } const a1 = ssd.indexOf(Math.min(...ssd)), a2 = ncc.indexOf(Math.max(...ncc)); s.a = [a1, a2]; const P = (v0, v1, t, y) => g.panel(0, v0, 1, v1, { title: t, x: [-1, 60], y }); const p = P(0, .36, '蓝：图 1 的一行，粉框 = 模板　橙：图 2 的同一行（变了光照）', [-.3, 1.7]); p.path(s.f.map((v, i) => [i, v]), { c: 'blue', w: 2.5 }); p.path(S.map((v, i) => [i, v]), { c: 'orange', w: 2.5 }); p.rect(s.p0, -.1, w - 1, 1.2, { c: 'pink', w: 2, fill: 'pink', fa: .15 }); const q = P(.38, .68, 'SSD：找最低', [-.1 * Math.max(...ssd), 1.1 * Math.max(...ssd)]); q.path(ssd.map((v, i) => [i, v]), { c: 'red', w: 2.5 }); q.dot(a1, ssd[a1], { r: 7, c: a1 === s.p0 ? 'green' : 'red' }); q.line(s.p0, 0, s.p0, Math.max(...ssd), { c: 'gray', dash: true }); const u = P(.7, 1, 'NCC：找最高', [-1.15, 1.25]); u.line(0, 0, 50, 0, { c: 'line' }); u.path(ncc.map((v, i) => [i, v]), { c: 'purple', w: 2.5 }); u.dot(a2, ncc[a2], { r: 7, c: a2 === s.p0 ? 'green' : 'red' }); u.line(s.p0, -1, s.p0, 1, { c: 'gray', dash: true }); },
        info: s => s.a ? `正确位置 ${s.p0}（虚线）　SSD 找到 <b class="${s.a[0] === s.p0 ? 'ok' : 'no'}">${s.a[0]}</b>　NCC 找到 <b class="${s.a[1] === s.p0 ? 'ok' : 'no'}">${s.a[1]}</b>` : ''
      },
      {
        sec: 'D 大位移', title: '特征匹配：给每个点写一张名片',
        q: '两张照片拍摄位置差很多，图像转了、放大了，怎么找对应？',
        body: $`大位移（<b>宽基线</b>）时小窗口的外观变了，光流不能用。做法分三步：<ul><li><b>检测</b>：在两张图里各自找出特征点，并估计它的尺度和主方向；</li><li><b>描述</b>：按这个尺度和方向取一块，算成一个向量（<b>描述子</b>，如 SIFT（尺度不变特征变换）、ORB（更快的二进制描述子））。转、缩、明暗变化后，向量基本不变；</li><li><b>匹配</b>：找最近的描述子。用<b>比值检验</b>：最近距离 ÷ 次近距离小于阈值才接受。重复的窗户会让两者差不多，应该扔掉。</li></ul>画面里 26 个点各有一个 16 维描述子，其中几个长得很像。绿 = 配对，红 = 配错。`,
        bodyS: '火车站接人，没见过面，只能看名片：身高、发型、衣服颜色。记的特征越不受角度和光线影响，越好认。<br>要是有<b>一对双胞胎</b>，两人都很像，就别急着认，宁可跳过。比值检验就是"太像的两个都不认"。',
        one: '检测 → 描述 → 匹配；拿不准的靠比值检验丢掉。', next: '再小心也会有配错的。几个错误匹配会不会毁掉整个结果？',
        scene: '2d', view: { x: [0, 10], y: [0, 7.4] },
        knobs: [{ k: 'r', label: '比值阈值', min: .3, max: 1, step: .01, val: 1 }],
        init(s) { const r = LA.rng(17), n = 26; s.a = range(n, () => [(r() - .5) * 1.7, (r() - .5) * 1.5]); const D = range(n, () => range(16, () => r.n())); [[3, 9], [5, 14], [8, 20], [11, 23]].forEach(([i, j]) => { D[j] = D[i].map(x => x + r.n(0, .22)); }); const R = rot2(.5); s.b = s.a.map(p => scale(mul(R, p), .78)); s.b[2] = [2, 2]; s.b[17] = [2, 2]; const E = D.map(d => d.map(x => x + r.n(0, .32))); s.m = D.map((d, i) => { const q = E.map((e, j) => [norm(sub(d, e)), j]).filter(x => x[1] !== 2 && x[1] !== 17).sort((x, y) => x[0] - y[0]); return { i, j: q[0][1], q: q[0][0] / q[1][0] }; }); },
        draw(g, s) { const q = L.img(g, 2.4, 3.8, 2.25, 2.1, { hx: 1, title: '图 1', c: 'blue' }), p = L.img(g, 7.6, 3.8, 2.25, 2.1, { hx: 1, title: g.narrow ? '图 2（少了两个点）' : '图 2（转了、变小了，少了两个点）', c: 'orange' }); let ok = 0, bad = 0; s.m.forEach(m => { if (m.q > s.r) return; const good = m.i === m.j; good ? ok++ : bad++; g.line(...q(s.a[m.i]), ...p(s.b[m.j]), { c: good ? 'green' : 'red', w: good ? 1.5 : 2.5, a: good ? .6 : .95 }); }); s.a.forEach(x => q.dot(x, { r: 5, c: 'blue' })); s.b.forEach(x => p.dot(x, { r: 5, c: 'orange' })); s.c = [ok, bad]; },
        info: s => s.c ? `接受 ${s.c[0] + s.c[1]} 对：对 <b class="ok">${s.c[0]}</b>，错 <b class="no">${s.c[1]}</b>　${s.c[1] ? '往左调阈值' : ''}` : ''
      },
      {
        sec: 'D 大位移', title: 'RANSAC：少数服从多数',
        why: ['匹配总有错的，拟合办法得经得住错点。', '先用极少的点猜一个模型，再看有多少点支持它。', '日常：问路时三个人指东、一个人指西，听多数的｜这门课里：八点算法前面几乎总要套一层 RANSAC'],
        g: { q: '一半的点是错的（外点）。用全部点做最小二乘拟合直线，结果会？', o: ['仍然接近正确，错误互相抵消', '和没有外点时一样', '被拉偏，常常谁也不像'], a: 2, why: '平方误差对大偏差特别敏感，外点越离谱，权力越大。' },
        q: '有一部分对应点是错的，怎么把它们揪出来？',
        body: $`<b>RANSAC</b>（随机抽样一致）反复做：①随机抽<b>刚好够</b>确定模型的点（直线 2 个）；②算出模型；③数有多少点离它够近（<b>内点</b>）。留下内点最多的模型，最后用它的全部内点再做一次最小二乘。<br>外点比例 \(\varepsilon\)、每次抽 \(s\) 个，想以概率 \(p\) 至少抽到一次"全是好点"，次数为\[N=\frac{\log(1-p)}{\log\big(1-(1-\varepsilon)^s\big)}\]\(s\) 越大，次数涨得越快，所以模型需要的点越少越好。`,
        bodyS: '一群人里混着骗子。每次随便挑两个人，按他们的说法画一条路线，再问其他人：<b>同意的举手</b>。<br>挑到骗子时，几乎没人举手；挑到两个老实人时，所有老实人都会举手。试很多次，举手最多的那条就是真的。',
        one: '抽最少的点 → 建模型 → 数内点 → 留最好的。', next: '现在的重建系统常用学出来的匹配器。它换掉了哪一步？',
        ex: { q: $`外点占 50%，要求成功概率 99%。八点算法（\(s=8\)）要抽多少次？换成 \(s=5\) 呢？`, s: [$`\(s=8\)：\(0.5^8=0.0039\)，\(N=\ln0.01/\ln(1-0.0039)=1176.6\)`, $`\(s=5\)：\(0.5^5=0.03125\)，\(N=145.05\)`], a: '约 1177 次；用 5 个点只要 146 次' },
        scene: '2d', view: { x: [0, 10], y: [0, 7] },
        knobs: [{ k: 'e', label: '外点比例', min: 0, max: .7, step: .05, val: .45, fmt: v => Math.round(v * 100) + '%' }, { type: 'button', label: '重新开始', on: s => { s.key = ''; } }],
        init(s) { s.mk = () => { const k = String(s.e); if (s.key === k) return; s.key = k; const r = LA.rng(Math.floor(s.e * 100) + 5), n = 60; s.r = r; s.P = range(n, i => { const x = .6 + r() * 8.8; return i < n * s.e ? [x, .5 + r() * 6] : [x, 1.3 + .45 * x + r.n(0, .13)]; }); s.best = null; s.N = 0; s.last = -1; s.ls = lstsq(s.P.map(p => [p[0], 1]), s.P.map(p => p[1])); }; },
        draw(g, s, t) { s.mk(); const T = .32, k = Math.floor(t * 1.8); if (k !== s.last && s.N < 40) { s.last = k; const i = s.r.int(60), j = (i + 1 + s.r.int(59)) % 60, a = s.P[i], b = s.P[j], m = (b[1] - a[1]) / (b[0] - a[0] || 1e-6), c = a[1] - m * a[0], D = Math.hypot(m, 1), I = s.P.map(p => Math.abs(m * p[0] - p[1] + c) / D < T); s.cur = { i, j, m, c, I, n: I.filter(Boolean).length }; s.N++; if (!s.best || s.cur.n > s.best.n) s.best = s.cur; } const c = s.cur || s.best, done = s.N >= 40, z = s.locked ? null : done ? s.best : c; g.rect(.2, .2, 9.6, 6.6, { c: 'line', fill: 'panel', r: 10 }); g.clip(() => { if (!s.locked) g.line(0, s.ls[1], 10, 10 * s.ls[0] + s.ls[1], { c: 'red', dash: true, w: 2 }); if (z) { const h = T * Math.hypot(z.m, 1); g.poly([[0, z.c - h], [10, 10 * z.m + z.c - h], [10, 10 * z.m + z.c + h], [0, z.c + h]], { fill: 'green', fa: .13, c: null }); g.line(0, z.c, 10, 10 * z.m + z.c, { c: 'green', w: 3 }); } }); s.P.forEach((p, i) => g.dot(...p, { r: z && (i === z.i || i === z.j) ? 9 : 4.5, c: z && (i === z.i || i === z.j) ? 'gold' : z && z.I[i] ? 'green' : 'gray' })); if (!s.locked) g.text(.45, 6.5, '红虚线：全部点的最小二乘　绿：本次抽样的模型', { align: 'left', fs: 13, bold: 1, bg: false }); },
        info: s => { if (!s.cur) return ''; const N = s.e > 0 ? Math.ceil(Math.log(.01) / Math.log(1 - (1 - s.e) ** 2)) : 1; return `已抽 ${s.N} 次，本次内点 ${s.cur.n}，最多 <b>${s.best.n}</b> / 60<br>理论上抽 2 个点只需约 ${N} 次就有 99% 把握`; }
      },
      {
        sec: 'E 补充', title: '补充：学到的匹配器在做什么',
        q: '手工设计的"名片"在弱纹理、重复花纹上常认错人。换成网络来学，学的是哪一部分？',
        why: ['SIFT 一类手工描述子，遇到大视角变化、夜景、白墙就不够用。', '现在的重建流程常用学到的特征和匹配器，要知道它和前面几步怎么接。', '日常：单看一块拼图认不准位置，整幅一起拼就清楚了｜工业现场：仓库里货架长得一样，逐点找最像的会大量配错'],
        g: { q: '图 1 的两个点都觉得图 2 的同一个点最像。把匹配当成整体分配来解，会怎样？', o: ['两个点都配给它，分数各记一半', '一个点让出来，改配它的次选', '两个点都判为配不上，直接丢掉'], a: 1, why: '整体分配要求每个点最多配一个对象。行和列反复归一化以后，抢手的那一列被压低，分数本来就接近次选的那个点改投次选。' },
        body: $`学习方法常分两层：<ul><li><b>检测与描述</b>：网络直接输出关键点和描述子（如 SuperPoint）</li><li><b>匹配</b>：网络先让两张图的点互相"看一看"周围是谁，给出打分矩阵 \(\mathbf S\)，再解一个分配问题（如 SuperGlue）</li></ul>分配常用 <b>Sinkhorn</b> 迭代：\(\mathbf P=e^{\mathbf S/\tau}\)，轮流把每行、每列除以自己的和。也有不做关键点、直接稠密匹配的方法（如 LoFTR）。输出仍是点对，后面照样接 RANSAC 和对极几何。`,
        bodyS: '相亲大会上，每个人只顾挑自己最中意的，热门人选会被好几个人同时挑中。<br>主持人换个办法：挑的人多，就把这个人的分数整体打低一些。轮几次以后，大家自然<b>错开</b>了。',
        note: '画面里的打分矩阵是用几个随机向量造的，没有跑真的网络；Sinkhorn 迭代是真算的。真实方法还给"配不上"的点留一行一列。',
        one: '网络负责打分，分配这一步保证一个点只配一个。', next: '对应点有了。它们之间有没有一条必须满足的几何规律？下一章：对极几何。',
        scene: '2d', view: { x: [0, 10], y: [0, 7] },
        knobs: [{ k: 'k', label: 'Sinkhorn 迭代', min: 0, max: 30, step: 1, val: 0 }],
        init(s) { const S = [[.90, .30, .20, .10, .15], [.86, .80, .25, .20, .10], [.20, .30, .85, .35, .25], [.15, .20, .30, .75, .60], [.10, .15, .25, .70, .72]]; s.S = S; },
        draw(g, s) { const k = s.locked ? 0 : s.k; let P = s.S.map(r => r.map(v => Math.exp(v / .1))); for (let i = 0; i < k; i++) { P = P.map(r => { const a = sum(r); return r.map(v => v / a); }); const c = P[0].map((_, j) => sum(P.map(r => r[j]))); P = P.map(r => r.map((v, j) => v / c[j])); } const best = P.map(r => r.indexOf(Math.max(...r))), shown = P.map(r => { const a = sum(r); return r.map(v => v / a); }); s.best = best; const cw = g.narrow ? 1.45 : 1.05, x0 = 5 - 2.5 * cw, y0 = 5.6, ch = .9; g.text(5, 6.5, k ? '分配矩阵 P（每行按比例）' : '打分（每行按比例）', { bold: 1 }); for (let j = 0; j < 5; j++) g.text(x0 + (j + .5) * cw, y0 + .3, '②' + 'abcde'[j], { c: 'orange', bold: 1, fs: 13 }); shown.forEach((r, i) => { g.text(x0 - .45, y0 - (i + .5) * ch, '①' + (i + 1), { c: 'blue', bold: 1, fs: 13 }); r.forEach((v, j) => { const x = x0 + j * cw, y = y0 - (i + 1) * ch, sel = best[i] === j, clash = sel && best.filter(b => b === j).length > 1; g.rect(x + .03, y + .03, cw - .06, ch - .06, { fill: clash && !s.locked ? 'red' : 'blue', fa: .06 + .7 * v, c: sel && !s.locked ? (clash ? 'red' : 'green') : 'line', w: sel && !s.locked ? 3 : 1, r: 4 }); g.text(x + cw / 2, y + ch / 2, fmt(v, 2), { fs: 13, bg: false }); }); }); },
        info: s => { if (!s.best || s.locked) return ''; const d = 5 - new Set(s.best).size; return `每行选最大的：${s.best.map((j, i) => (i + 1) + '→' + 'abcde'[j]).join('　')}<br><b class="${d ? 'no' : 'ok'}">${d ? d + ' 个点和别人抢同一个对象' : '一对一，没有冲突'}</b>`; }
      }
    ],
    quiz: [
      { q: $`光流约束 \(\nabla I^{\top}\mathbf v+I_t=0\) 用到了哪个近似？`, o: ['图像没有噪声', '帧间位移足够小', '相机已经标定', '场景是一个平面'], a: 1, e: '它来自亮度恒定加一阶泰勒展开（或对时间求导）。位移大时，切线代替不了曲线。' },
      { q: $`某窗口的结构张量特征值是 (900, 0.3)。这里是？`, o: ['一条边', '一个角', '平坦区域', '噪声'], a: 0, e: '一大一小：梯度全朝一个方向，只能测出垂直于边的运动，沿边方向不确定。' },
      { q: '第二张照片整体变暗一半（所有亮度乘 0.5）。哪种比较方法的结果不受影响？', o: ['SSD', '绝对差之和', '直接比较平均亮度', 'NCC'], a: 3, e: 'NCC 先减均值再除以长度，乘一个正数或加一个常数都会被约掉。其余三种都直接比较亮度大小。' },
      { q: 'Lucas–Kanade 解决孔径问题的办法是假设？', o: ['相机只做平移', '亮度梯度处处不为 0', '小窗口里所有点速度相同', '图像没有角点'], a: 2, e: '共同速度让多个点的约束叠在一起。窗口里梯度方向至少有两种，方程组才有唯一解。' },
      { q: 'RANSAC 每次抽的点越多，需要的抽样次数？', o: ['越多，越难一次全抽到好点', '越少，因为每次用到的信息更多', '不变，只由外点比例决定', '不变，只由总点数决定'], a: 0, e: $`一次抽到全好点的概率是 \((1-\varepsilon)^s\)，随 \(s\) 指数下降。这也是大家喜欢用五点法代替八点法的原因。` },
      { q: '由粗到精（金字塔）最主要的好处是？', o: ['减少计算时占用的内存', '让大位移在粗层变小', '提高图像的有效分辨率', '让算法不再依赖角点'], a: 1, e: '缩小一半，位移也缩小一半；模糊还会抹掉干扰的小坑，让线性化重新有效。' }
    ],
    drills: [
      { en: $`Three pixels in a window have \((I_x,I_y,I_t)\) equal to (2, 0, −2), (0, 1, −1), (1, 1, −2). Compute \(\mathbf v\) with the Lucas–Kanade method.`, q: $`窗口里三个像素的 \((I_x,I_y,I_t)\)：(2, 0, −2)、(0, 1, −1)、(1, 1, −2)。用 Lucas–Kanade 求 \(\mathbf v\)。`, s: [$`\(\mathbf M=\begin{bmatrix}4+0+1&0+0+1\\1&0+1+1\end{bmatrix}=\begin{bmatrix}5&1\\1&2\end{bmatrix}\)`, $`\(\mathbf q=(-4+0-2,\ 0-1-2)=(-6,-3)\)`, $`解 \(5u+v=6,\ u+2v=3\)：\(u=1,\ v=1\)`], a: $`\(\mathbf v=(1,1)\)，三条约束都精确满足` },
      { en: $`Show that if all gradients in a window are parallel to the same vector \(\mathbf n\), then \(\mathbf M\) is not invertible, and state its kernel.`, q: $`证明：若窗口内所有梯度都平行于同一个向量 \(\mathbf n\)，则 \(\mathbf M\) 不可逆，并说出核。`, s: [$`设 \(\nabla I_k=c_k\mathbf n\)，则 \(\mathbf M=\sum_kc_k^2\,\mathbf n\mathbf n^{\top}\)，秩 ≤ 1`, $`取 \(\mathbf t\perp\mathbf n\)：\(\mathbf M\mathbf t=\sum c_k^2\,\mathbf n(\mathbf n^{\top}\mathbf t)=\mathbf 0\)`], a: $`\(\mathbf M\) 的核是垂直于 \(\mathbf n\) 的方向，也就是沿着边缘的方向：这就是孔径问题` },
      { en: $`\(\kappa=0.05\), \(\mathbf M=\begin{bmatrix}8&0\\0&7\end{bmatrix}\). Compute the Harris response and classify the window. What does the response become if the image contrast is doubled?`, q: $`\(\kappa=0.05\)，\(\mathbf M=\begin{bmatrix}8&0\\0&7\end{bmatrix}\)。算 Harris 响应，并判断类型。把图像对比度提高到 2 倍，响应变成多少？`, s: [$`\(\det=56,\ \mathrm{tr}=15\)，\(C=56-0.05\times225=44.75\)`, $`对比度 ×2 ⇒ 梯度 ×2 ⇒ \(\mathbf M\) ×4 ⇒ \(\det\) 和 \(\mathrm{tr}^2\) 都 ×16`], a: '44.75，是角；对比度翻倍后为 716，所以阈值不能写死，要按图像调整' },
      { en: $`The outlier ratio is 30% and the desired success probability is 99%. How many samples are needed for homography estimation (\(s=4\))?`, q: $`外点比例 30%，成功概率 99%。单应估计（\(s=4\)）要抽多少次？`, s: [$`\((1-0.3)^4=0.2401\)`, $`\(N=\ln0.01/\ln(1-0.2401)=16.8\)`], a: '17 次' }
    ],
    summary: [
      { t: '光流约束', d: '亮度恒定 + 小位移；一条方程', f: '\\nabla I^{\\top}\\mathbf v+I_t=0' },
      { t: '孔径问题', d: '只看得出垂直于边缘的运动', f: '-I_t/\\|\\nabla I\\|' },
      { t: 'Lucas–Kanade', d: '窗口内速度相同，最小二乘', f: '\\mathbf v=-\\mathbf M^{-1}\\mathbf q' },
      { t: 'Harris', d: '角：两个特征值都大', f: 'C=\\det\\mathbf M-\\kappa\\,\\mathrm{tr}^2\\mathbf M' },
      { t: 'NCC', d: '去均值后的夹角余弦，不怕光照', f: '\\frac{(\\mathbf a-\\bar a)^{\\top}(\\mathbf b-\\bar b)}{\\|\\cdot\\|\\,\\|\\cdot\\|}' },
      { t: 'RANSAC', d: '抽最少点，数内点', f: 'N=\\frac{\\log(1-p)}{\\log(1-(1-\\varepsilon)^s)}' }
    ],
    read: [
      { b: 'm', s: '第 4 章 4.1–4.3 节', t: '光流跟踪、归一化互相关和角点选取。' },
      { b: 'h', s: '第 4 章 4.7 节', t: 'RANSAC 等鲁棒估计，抽样次数的公式在这里。' }
    ]
  });
})();
