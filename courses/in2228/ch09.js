/* IN2228 第 9 章：三角化、深度误差、尺度不可知、纯旋转、平面单应、四点法、退化配置、未标定重建、自标定 */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, det, dot, cross, unit, hat, svd, T: tr, fmt, seg, clamp, range, lerp, rad, mean, invT, pt, I, inv } = LA, PI = Math.PI, ZERO = [0, 0, 0];
  const x2d = (T, X) => L.proj(T, X).slice(0, 2), wire = (w, P, E, o) => E.map(([i, j]) => w.line([P[i], P[j]], o));
  /* 两条直线 a+s·u、b+t·v 的最近点 */
  const near = (a, u, b, v) => { const w = sub(a, b), A = dot(u, u), B = dot(u, v), C = dot(v, v), D = dot(u, w), E = dot(v, w), k = A * C - B * B || 1e-9; return [add(a, u, (B * E - C * D) / k), add(b, v, (A * E - B * D) / k)]; };
  const SING = m => { const r = LA.rng(3), R = mul(LA.roty(.14), LA.rotx(.05)), T = m === 'r' ? ZERO : [-1.3, .1, -.2], a = [], b = []; while (a.length < 20) { const x = [(r() - .5) * 1.05, (r() - .5) * .8], z = m === 'p' ? 4 / (.25 * x[0] - .3 * x[1] + 1) : 3 + r() * 3; a.push(x); b.push(L.dh(add(mul(R, scale(L.h(x), z)), T))); } return { a, b, S: svd(L.chi(a, b)).S }; };

  RCI.chapter(9, {
    title: '三角化与特殊情形', en: 'Triangulation, Homography, Degenerate Cases',
    intro: { need: '第 7 章的对极约束，第 8 章的八点算法和正深度。', goals: ['手算一个点的三角化，并说明有噪声时怎么办', '用 Z² 公式估计深度误差，解释基线的作用', '说清只靠照片能不能知道真实大小，为什么', '推导平面单应 H，写出四点法', '认出会让八点算法失败的情形，并说出该换什么方法'] },
    steps: [
      {
        sec: 'A 三角化', title: '两条视线，能不能正好相交',
        q: '第 1 章说两条视线的交点就是三维点。像点差了一两个像素，还交得上吗？',
        why: ['上一章得到了 R、T。现在要把每个点的三维位置算出来。', '真实像点总有误差，得先说清楚"最合理的点"是什么意思。', '日常：两个人站在两处指同一架飞机，要靠两根手指定出它的位置｜工程里：双目相机、动作捕捉系统每秒要做成千上万次三角化'],
        g: { q: '两个像点各有半个像素的误差。空间里的两条视线通常会？', o: ['照样相交，只是交点偏了', '错开，中间隔着一小段', '变成平行线'], a: 1, why: '平面里两条线一般会相交，三维空间里不会：它们一上一下错开。只有精确满足对极约束时才共面、才相交。' },
        body: $`\(\mathbf R,\mathbf T\) 已知，每个点只剩两个未知深度：\[\lambda_2\mathbf x_2=\lambda_1\mathbf R\mathbf x_1+\mathbf T\]3 条方程、2 个未知数，有噪声时无解。常用的三种折中：<ul><li><b>中点法</b>：取两条视线最近处那段红线的中点</li><li><b>线性法</b>（DLT）：把 \(\hat{\mathbf x}_i\Pi_i\mathbf X=\mathbf 0\) 叠起来，用 SVD 取最后一列；多少张图都行</li><li><b>最小化重投影误差</b>：在图像上量误差，最合理，第 11 章做</li></ul>拖动误差，看红线变长，绿点（中点）离真实位置多远。`,
        bodyS: '两个人站在不同位置，各用激光笔指同一只气球。手稍微一抖，两束光就<b>擦肩而过</b>，隔着几厘米。<br>那气球在哪？最自然的答案是：两束光离得最近的地方，取中间。绿点就是这么来的。',
        one: '有噪声时视线不相交，取"离两条都近"的点。', next: '先忘掉噪声：没有误差时，手怎么算？',
        note: '画面里把误差放大了很多倍，方便看清。',
        scene: '3d', cam: { target: [0, 1.6, 1.05], r: 4.9, th: -1.2, ph: .3 },
        knobs: [{ k: 'e', label: '像点误差（放大显示）', min: 0, max: 1, step: .02, val: .5 }],
        build(w, s) { w.ground({ size: 7, step: .5 }); s.T1 = L.look([-1.1, 0, 1], [.1, 3, 1.1]); s.T2 = L.look([1.1, .1, 1], [.1, 3, 1.1]); s.X = [.1, 2.9, 1.25]; w.camera3(s.T1, { d: .7, w: .9, h: .66, label: '相机 1' }); w.camera3(s.T2, { d: .7, w: .9, h: .66, c: 'orange', label: '相机 2' }); s.a = x2d(s.T1, s.X); s.b = x2d(s.T2, s.X); s.l1 = w.line([ZERO, [0, 1, 0]], { c: 'blue', r: .012 }); s.l2 = w.line([ZERO, [0, 1, 0]], { c: 'orange', r: .012 }); s.g = w.line([ZERO, [0, 1, 0]], { c: 'red', r: .022 }); w.sphere(s.X, .06, { c: 'pink' }); w.label('X', '真实位置', add(s.X, [0, 0, .08]), 'dark'); s.m = w.sphere(ZERO, .055, { c: 'green' }); s.lm = w.label('m', '中点', ZERO, 'green'); s.i = [0, 1].map(() => w.sphere(ZERO, .03, { c: 'red' })); },
        tick(w, s) { const e = s.locked ? 0 : s.e, a = add(s.a, [.02, .13], e), b = add(s.b, [-.025, -.12], e), c1 = LA.t(s.T1), c2 = LA.t(s.T2), u = mul(LA.R(s.T1), L.h(a)), v = mul(LA.R(s.T2), L.h(b)), [p, q] = near(c1, u, c2, v), m = scale(add(p, q), .5); s.l1.set([c1, add(c1, u, 4.2)]); s.l2.set([c2, add(c2, v, 4.2)]); s.g.set([p, add(q, [0, 0, 1e-4])]); s.m.at(m); s.lm.at(add(m, [0, 0, -.32])); s.i[0].at(L.on(s.T1, a, .7)); s.i[1].at(L.on(s.T2, b, .7)); [s.g, s.m, s.lm].forEach(o => o.show(!s.locked)); s.d = norm(sub(p, q)); s.er = norm(sub(m, s.X)); },
        info: s => s.d == null || s.locked ? '' : `两条视线最近相距 <b class="${s.d < 1e-6 ? 'ok' : 'no'}">${fmt(s.d, 3)}</b>　中点离真实位置 <b>${fmt(s.er, 3)}</b>`
      },
      {
        sec: 'A 三角化', title: '手算三角化：叉乘消掉 λ₂',
        q: '三条方程两个未知数，怎么一步算出深度？',
        body: $`两边左乘 \(\hat{\mathbf x}_2\)。因为 \(\hat{\mathbf x}_2\mathbf x_2=\mathbf 0\)，\(\lambda_2\) 消失：\[\lambda_1\underbrace{\hat{\mathbf x}_2\mathbf R\mathbf x_1}_{\mathbf a}+\underbrace{\hat{\mathbf x}_2\mathbf T}_{\mathbf b}=\mathbf 0\ \Rightarrow\ \boxed{\lambda_1=-\frac{\mathbf a^{\top}\mathbf b}{\mathbf a^{\top}\mathbf a}}\]后一个等号是一元最小二乘。于是 \(\mathbf X_1=\lambda_1\mathbf x_1\)。<br>画面是俯视图：两台相机朝同一方向，相距 1。这时公式变成 \(\lambda=1/(x_1-x_2)\)：两个像点的横坐标差（<b>视差</b>）越小，点越远；差为 0，两条线平行，点在无穷远。`,
        bodyS: '竖起一根手指，轮流闭左右眼，手指在背景上跳一下。手指离脸近，跳得多；伸远一点，跳得少；看月亮，<b>一点都不跳</b>。<br>跳动的大小就是视差，它的倒数就是远近。',
        one: $`\(\lambda_1=-\mathbf a^{\top}\mathbf b/\mathbf a^{\top}\mathbf a\)；并排相机：深度 = 基线 ÷ 视差。`, next: '像点差一点点，深度会差多少？',
        ex: { q: $`\(\mathbf R=\mathbf I,\ \mathbf T=(-1,0,0)\)，\(\mathbf x_1=(0.5,0.25,1),\ \mathbf x_2=(0.25,0.25,1)\)。求三维点。`, s: [$`\(\mathbf a=\mathbf x_2\times\mathbf x_1=(0,\ 0.25,\ -0.0625)\)`, $`\(\mathbf b=\mathbf x_2\times\mathbf T=(0,\ -1,\ 0.25)\)`, $`\(\mathbf a^{\top}\mathbf b=-0.25-0.015625=-0.265625\)，\(\mathbf a^{\top}\mathbf a=0.0625+0.00390625=0.06640625\)`, $`\(\lambda_1=0.265625/0.06640625=4\)`], a: $`\(\mathbf X_1=4\,(0.5,0.25,1)=(2,1,4)\)。检验：\(\mathbf X_2=(1,1,4)\)，投影 (0.25, 0.25) ✓` },
        scene: '2d', view: { x: [-2.2, 4], y: [-.6, 6.4] },
        knobs: [{ k: 'a', label: 'x₁', min: -.2, max: .9, step: .01, val: .5 }, { k: 'b', label: 'x₂', min: -.4, max: .6, step: .01, val: .25 }],
        draw(g, s) { const d = s.a - s.b, z = 1 / d; g.grid(1); const cam = (x, u, c, n) => { g.poly([[x, 0], [x - .5, 1], [x + .5, 1]], { c, w: 2, fill: c, fa: .08 }); g.line(x - .55, 1, x + .55, 1, { c, w: 3 }); g.clip(() => g.line(x, 0, x + 8 * u, 8, { c, w: 2.5 })); g.dot(x + u, 1, { r: 6, c: 'red' }); g.dot(x, 0, { r: 6, c, label: n, dy: 18 }); }; cam(0, s.a, 'blue', '相机 1'); cam(1, s.b, 'orange', '相机 2'); g.text(s.a, 1, 'x₁', { c: 'red', bold: 1, dx: -16, dy: -10 }); g.text(1 + s.b, 1, 'x₂', { c: 'red', bold: 1, dx: 16, dy: -10 }); if (d > .165) { g.dot(s.a * z, z, { r: 9, c: 'pink' }); g.text(s.a * z, z, `(${fmt(s.a * z, 1)}, ${fmt(z, 1)})`, { c: 'pink', bold: 1, dy: -22 }); g.line(-1.9, 0, -1.9, z, { c: 'gray', w: 1.5, dash: true }); g.text(-1.9, z / 2, 'λ = ' + fmt(z), { c: 'gray', bold: 1, dx: 34 }); } g.arrow(0, -.33, 1, -.33, { c: 'gold', both: 1, w: 2 }); g.text(.5, -.33, '1', { c: 'gold', bold: 1, dy: 12 }); s.z = z; s.d = d; },
        info: s => s.d == null ? '' : `视差 x₁ − x₂ = <b>${fmt(s.d)}</b>　深度 = 1 / 视差 = <b>${s.d > 1e-6 ? fmt(s.z) : s.d > -1e-6 ? '∞（视线平行）' : '负数，点在相机后面'}</b>${s.d > 0 && s.d <= .165 ? '（太远，画面外）' : ''}`
      },
      {
        sec: 'A 三角化', title: '深度误差：和距离什么关系',
        why: ['三角化给出一个数，但这个数可信吗？', '知道误差怎么来的，才能决定两次拍照该隔多远。', '日常：估计眼前杯子有多远和估计远山有多远，把握大不一样｜工程里：选双目相机时，基线多宽直接决定能测多远'],
        g: { q: '其他条件不变，把点移到两倍远。深度误差大约变成几倍？', o: ['2 倍', '4 倍', '不变'], a: 1, why: $`\(Z=fb/d\)，求导得 \(|\delta Z|=\tfrac{Z^2}{fb}|\delta d|\)。误差和距离的平方成正比。` },
        q: '一个像素的误差，会造成多大的深度误差？',
        body: $`并排相机，焦距 \(f\)（像素），基线 \(b\)，视差 \(d\)（像素）：\[Z=\frac{fb}d,\qquad |\delta Z|\approx\frac{Z^2}{fb}\,|\delta d|\]每个像素不是一条线，是一个<b>小扇形</b>。两个扇形重叠的菱形区域，就是点可能在的范围：又细又长，深度方向最没把握。<ul><li>加大基线 ⇒ 菱形变短，更准</li><li>但基线太大，两张图差别太大，对应点反而难找</li></ul>这个两难贯穿后面的 SLAM（第 12 章）和稠密匹配（第 13 章）。`,
        bodyS: '两束手电筒的光，每束都有点宽。并排靠得近时，两束光<b>几乎重叠成一长条</b>，说不清东西在长条的哪一段；手电筒离得远，交叉的地方就是一个小菱形。<br>拖动基线和深度，看菱形怎么变。',
        one: $`\(|\delta Z|\approx Z^2|\delta d|/(fb)\)：随距离平方增长，随基线反比缩小。`, next: '那深度的单位是什么？米？',
        ex: { q: $`\(f=500\) 像素，\(b=0.1\) m，点在 5 m 处。视差差 1 像素，深度差多少？基线换成 0.5 m 呢？`, s: [$`\(d=500\times0.1/5=10\) 像素`, $`\(|\delta Z|\approx25/(500\times0.1)=0.5\) m（精确算：视差 9 → 5.56 m，11 → 4.55 m）`, $`\(b=0.5\)：\(25/250=0.1\) m`], a: '0.5 m；基线 5 倍，误差降到 0.1 m' },
        scene: '2d', view: { x: [-1.3, 1.3], y: [-.35, 8], free: true },
        knobs: [{ k: 'b', label: '基线 b（m）', min: .1, max: 1, step: .02, val: .3 }, { k: 'Z', label: '深度 Z（m）', min: 1, max: 5, step: .1, val: 3.5 }],
        draw(g, s) {
          const f = 100, b = s.b, Z = s.Z, d = f * b / Z, r = [-b / 2, b / 2].map(c => -c / Z), h = .5 / f, far = d > 1.02, wd = (c, u, col) => g.poly([[c, 0], [c + (u - h) * 30, 30], [c + (u + h) * 30, 30]], { fill: col, fa: .22, c: col, w: 1.2 }), hit = (u, v) => { const z = b / (u - v); return [-b / 2 + u * z, z]; }; s.far = far ? f * b / (d - 1) : Infinity; s.nr = f * b / (d + 1);
          range(8, i => { g.line(-1.3, i + 1, 1.3, i + 1, { c: 'line', w: 1 }); g.text(-1.25, i + 1, (i + 1) + ' m', { align: 'left', fs: 12, c: 'mut', dy: -9 }); });
          if (!s.locked) { g.clip(() => { wd(-b / 2, r[0], 'blue'); wd(b / 2, r[1], 'orange'); if (far) g.poly([hit(r[0] + h, r[1] - h), hit(r[0] + h, r[1] + h), hit(r[0] - h, r[1] + h), hit(r[0] - h, r[1] - h)], { fill: 'green', fa: .75, c: 'green', w: 2 }); }); const z1 = Math.min(8, s.far); g.line(.95, s.nr, .95, z1, { c: 'green', w: 5 }); g.text(.95, (s.nr + z1) / 2, '不确定\n范围', { c: 'green', bold: 1, dx: 30, fs: 13 }); }
          g.dot(0, Z, { r: 7, c: 'pink' }); [[-b / 2, 'blue'], [b / 2, 'orange']].forEach(([c, k]) => g.dot(c, 0, { r: 8, c: k })); g.arrow(-b / 2, -.2, b / 2, -.2, { c: 'gold', both: 1, w: 2 }); s.d = d; s.dz = Z * Z / (f * b);
        },
        info: s => s.d == null || s.locked ? '' : `焦距 100 像素（故意取小，便于看清），视差 ${fmt(s.d, 1)} 像素<br>公式：± <b>${fmt(s.dz)} m</b>　精确范围：${fmt(s.nr)} – ${isFinite(s.far) ? fmt(s.far) : '∞'} m`
      },
      {
        sec: 'B 尺度', title: '把场景整个放大，照片看得出来吗',
        q: '三维重建出来的房子，和真房子是什么关系？',
        g: { q: '把整个场景和两台相机之间的距离一起放大 3 倍。两张照片会？', o: ['放大 3 倍', '缩小到三分之一', '一模一样'], a: 2, why: $`\(\mathbf x=\mathbf X/Z\)：分子分母同时乘 3，约掉了。照片只记录角度。` },
        body: $`把 \(\lambda_2\mathbf x_2=\lambda_1\mathbf R\mathbf x_1+\mathbf T\) 两边乘任意 \(\gamma>0\)：\[(\gamma\lambda_2)\,\mathbf x_2=(\gamma\lambda_1)\,\mathbf R\mathbf x_1+(\gamma\mathbf T)\]像点不变。所以从图像只能恢复到<b>差一个整体尺度</b>（up to scale）。约定俗成取 \(\|\mathbf T\|=1\)。<br>要拿回真实大小，得有外来信息：知道某个物体的实际尺寸、双目相机的基线、轮子里程计或者惯性测量单元（IMU）。<br>所有点共用<b>同一个</b>尺度：整体重建里只有这一个自由数，不是每个点一个。`,
        bodyS: '电影里拍"巨轮沉没"，用的可能是浴缸里的模型。只要相机也按比例缩小移动，拍出来<b>分毫不差</b>。<br>画面里拖动尺度，房子和两台相机一起变大变小，可是读数里的像点坐标一个都没变。想知道真假，得在旁边放一把尺子。',
        one: '只看照片，重建只能准到差一个整体尺度。', next: '如果相机根本没移动，只是转了头呢？',
        hard: $`把所有点放在一起写。未知数取 \(\vec\lambda=(\lambda_1^1,\dots,\lambda_1^n,\gamma)\)，\(\gamma\) 是平移的长度。每个点给\[\lambda_1^j\,\hat{\mathbf x}_2^j\mathbf R\mathbf x_1^j+\gamma\,\hat{\mathbf x}_2^j\mathbf T=\mathbf 0\]叠成 \(\mathbf M\vec\lambda=\mathbf 0\)，这是齐次方程，取 \(\mathbf M^{\top}\mathbf M\) 最小特征值的特征向量。它的核（无噪声时）正好 1 维：所有深度和 \(\gamma\) 只能<b>一起</b>缩放。<br><b>射影歧义怎么消掉</b>：相机完全未知时，任意可逆 \(4\times4\) 矩阵 \(\mathbf H\) 给出同样的照片（15 个自由度）；知道 \(\mathbf K\) 后剩相似变换（7）；再知道一个真实长度，只剩世界坐标系的选法（6）。`,
        scene: '3d', cam: { target: [0, 1.5, .5], r: 7.6, th: -1.95, ph: .55 },
        knobs: [{ k: 'g', label: $`整体尺度 \(\gamma\)`, min: .4, max: 1.8, step: .05, val: 1 }],
        build(w, s) { w.ground({ size: 10, step: 1 }); s.h = L.house([0, 3, -.6], .7, .4); s.wr = wire(w, s.h.P, s.h.E, { c: 'pink', r: .02 }); s.T1 = L.look([-.9, 0, .4], [0, 3, .1]); s.T2 = L.look([.9, .1, .5], [0, 3, .1]); s.c1 = w.camera3(s.T1, { d: .6, w: .7, h: .5, label: '相机 1' }); s.c2 = w.camera3(s.T2, { d: .6, w: .7, h: .5, c: 'orange', label: '相机 2' }); s.r = [8, 9].flatMap(i => [0, 1].map(k => [i, k, w.line([ZERO, [1, 0, 0]], { c: k ? 'orange' : 'blue', op: .7 })])); s.b = w.line([ZERO, [1, 0, 0]], { c: 'gold', r: .015 }); s.lb = w.label('b', '', ZERO, 'gold'); },
        tick(w, s) { const k = s.g, up = p => add(scale(p, k), [0, 0, .62 * k]), P = s.h.P.map(up), mv = T => LA.rt(LA.R(T), up(LA.t(T))), A = mv(s.T1), B = mv(s.T2); s.h.E.forEach(([i, j], q) => s.wr[q].set([P[i], P[j]])); s.c1.set(A); s.c2.set(B); s.r.forEach(([i, q, l]) => l.set([LA.t(q ? B : A), P[i]])); s.b.set([LA.t(A), LA.t(B)]); s.lb.at(scale(add(LA.t(A), LA.t(B)), .5)).set('基线 ' + fmt(norm(sub(LA.t(A), LA.t(B))))); s.x = [x2d(A, P[8]), x2d(B, P[8])]; s.w = norm(sub(P[0], P[1])); },
        info: s => s.x && !s.locked ? `房子宽 <b>${fmt(s.w)}</b><br>屋脊角的像：图 1 <b class="ok">(${s.x[0].map(v => fmt(v, 3)).join(', ')})</b>　图 2 <b class="ok">(${s.x[1].map(v => fmt(v, 3)).join(', ')})</b>，始终不变` : ''
      },
      {
        sec: 'C 特殊情形', title: '只转头拍两张，能算出远近吗',
        why: ['第 8 章看到：T 很小时，平移方向乱成一团。', '纯旋转是手机拍照最常见的动作，必须认得出来。', '日常：站在原地转一圈拍全景照片｜工程里：SLAM 刚启动时，拿相机的人常常只转头不走动'],
        g: { q: '站在原地不动，只转动相机拍两张。能算出物体的远近吗？', o: ['不能，所有深度都给出同样的照片', '能，转角够大就看得出远近', '能，但只算得出近处物体的远近'], a: 0, why: '光心没动，两张照片里的视线是同一束，只是换了朝向。没有第二个视点，就没有视差。' },
        q: 'T = 0 时，两张图之间是什么关系？',
        body: $`\(\mathbf T=\mathbf 0\) 代入：\[\lambda_2\mathbf x_2=\lambda_1\mathbf R\mathbf x_1\ \Rightarrow\ \mathbf x_2\sim\mathbf R\mathbf x_1\]深度整个消失，只差一个倍数。每个点从图 1 到图 2 的映射是<b>同一个矩阵</b> \(\mathbf R\)，与远近无关。这时 \(\mathbf E=\hat{\mathbf 0}\mathbf R=\mathbf 0\)，对极约束变成 0 = 0，没有任何信息。<br>画面里粉球和紫球在相机 1 的同一条视线上，一近一远。只转头：它们在图 2 里仍然重合。稍微平移一点，立刻分开。`,
        bodyS: '用手指挡住路灯，头只转不移，手指<b>一直挡着</b>路灯；头往旁边挪一点，路灯就露出来了。<br>露出来多少，就是远近的线索。不挪动，线索为零。',
        one: $`纯旋转：\(\mathbf x_2\sim\mathbf R\mathbf x_1\)，没有深度信息。`, next: '还有一种情况：相机动了，但拍的是一面平墙。',
        hard: $`纯旋转没有深度可算，但 \(\mathbf R\) 仍然可以求出来。<br><b>只转头时怎么求 \(\mathbf R\)</b>。矩阵法：\(\hat{\mathbf x}_2\mathbf R\mathbf x_1=\mathbf 0\) 对 9 个元素是线性的，每对点 2 条独立方程，定到一个倍数需要 4 对，再用 SVD 投回 \(SO(3)\)。四元数法：把 \(\mathbf x\) 归一化成单位向量，写成纯四元数 \(p\)，\(p_2=q\,p_1q^{*}\Rightarrow p_2q-qp_1=0\)，对 \(q\) 线性，每对点秩为 2，2 对不共线的点就够。`,
        scene: '3d', cam: { target: [0, 1.8, .9], r: 6.6, th: -1.3, ph: .6 },
        knobs: [{ k: 'a', label: '转头', min: -22, max: 22, step: 1, val: 12, fmt: v => v + '°' }, { k: 'm', label: '平移', min: 0, max: 1, step: .02, val: 0 }],
        build(w, s) { w.ground({ size: 8, step: 1 }); s.T1 = L.look([0, 0, 1], [0, 4, 1]); w.camera3(s.T1, { d: .8, w: 1.1, h: .8, label: '相机 1' }); s.x = [.1, -.05]; s.P = [2, 4.4].map(d => L.on(s.T1, s.x, d)); s.ray = w.line([LA.t(s.T1), L.on(s.T1, s.x, 5)], { c: 'blue', r: .008 }); w.sphere(s.P[0], .09, { c: 'pink' }); s.sf = w.sphere(s.P[1], .16, { c: 'purple' }); w.label('n', '近', add(s.P[0], [0, 0, .1]), 'dark'); s.lf = w.label('f', '远', add(s.P[1], [0, 0, .18]), 'dark'); s.c = w.camera3(s.T1, { d: .8, w: 1.1, h: .8, c: 'orange', label: '相机 2' }); s.i = [w.sphere(ZERO, .05, { c: 'pink' }), w.sphere(ZERO, .035, { c: 'purple' })]; s.r = [0, 1].map(() => w.line([ZERO, [0, 1, 0]], { c: 'orange', op: .8 })); },
        tick(w, s) { const C = [s.m, 0, 1], a = rad(s.a), T = L.look(C, add(C, [Math.sin(a) * 4, Math.cos(a) * 4, 0])); s.c.set(T); s.y = s.P.map(p => x2d(T, p)); s.y.forEach((y, k) => { s.i[k].at(L.on(T, y, .8)); s.r[k].set([C, s.P[k]]); }); [...s.i, ...s.r].forEach(o => o.show(!s.locked)); const Q = s.locked ? add(s.P[1], [1.3, 0, .1]) : s.P[1]; s.sf.at(Q); s.lf.at(add(Q, [0, 0, .18])); s.ray.show(!s.locked); },
        info: s => s.y && !s.locked ? `图 2 里：近球 (${s.y[0].map(v => fmt(v, 3)).join(', ')})　远球 (${s.y[1].map(v => fmt(v, 3)).join(', ')})<br>相隔 <b class="${norm(sub(...s.y)) < 1e-6 ? 'no' : 'ok'}">${fmt(norm(sub(...s.y)), 3)}</b>${norm(sub(...s.y)) < 1e-6 ? '：分不出远近' : '：有视差，可以算深度'}` : ''
      },
      {
        sec: 'C 特殊情形', title: '平面场景：单应矩阵 H',
        q: '所有点都在一面墙上时，两张图之间是什么关系？',
        body: $`平面在相机 1 坐标里写成 \(\mathbf N^{\top}\mathbf X_1=d\)（\(\mathbf N\) 单位法向量，\(d\) 是相机到平面的距离），即 \(\tfrac1d\mathbf N^{\top}\mathbf X_1=1\)。把这个"1"乘在 \(\mathbf T\) 后面：\[\mathbf X_2=\mathbf R\mathbf X_1+\mathbf T\underbrace{\tfrac1d\mathbf N^{\top}\mathbf X_1}_{=1}=\underbrace{\big(\mathbf R+\tfrac1d\mathbf T\mathbf N^{\top}\big)}_{\mathbf H}\mathbf X_1\]\[\boxed{\mathbf x_2\sim\mathbf H\mathbf x_1}\]\(\mathbf H\) 叫<b>单应矩阵</b>（homography），把点直接变成<b>点</b>（对极约束只能把点变成线）。平面越远（\(d\to\infty\)），\(\mathbf H\to\mathbf R\)，和纯旋转分不出来。红圈是用 \(\mathbf H\) 预测的位置，把金色点抬离墙面看看。`,
        bodyS: '投影仪斜着照在墙上，画面变成梯形。只要屏幕是<b>平的</b>，梯形和原图之间就有一条固定的换算规则，每个像素都照这条规则走。<br>如果有个东西从墙上凸出来，规则对它就不灵了：红圈套不住它。',
        one: $`平面上的点：\(\mathbf x_2\sim\mathbf H\mathbf x_1\)，\(\mathbf H=\mathbf R+\tfrac1d\mathbf T\mathbf N^{\top}\)。`, next: 'H 不知道的时候，怎么从对应点算出来？',
        ex: { q: $`平面 \(Z=4\)（\(\mathbf N=(0,0,1),\ d=4\)），\(\mathbf R=\mathbf I,\ \mathbf T=(-1,0,0)\)。求 \(\mathbf H\)，并变换 \(\mathbf x_1=(0.5,0.25,1)\)。`, s: [$`\(\tfrac14\mathbf T\mathbf N^{\top}=\begin{bmatrix}0&0&-0.25\\0&0&0\\0&0&0\end{bmatrix}\)`, $`\(\mathbf H=\begin{bmatrix}1&0&-0.25\\0&1&0\\0&0&1\end{bmatrix}\)`, $`\(\mathbf H\mathbf x_1=(0.25,0.25,1)\)`], a: $`(0.25, 0.25)，和前面三角化例题里的 \(\mathbf x_2\) 一致` },
        scene: '3d', cam: { target: [.1, 1.9, 1], r: 6.6, th: -1.12, ph: .42 },
        knobs: [{ k: 'a', label: '墙的朝向', min: -30, max: 30, step: 1, val: -14, fmt: v => v + '°' }, { k: 'h', label: '把金色点抬离墙面', min: 0, max: .9, step: .02, val: 0 }],
        build(w, s) { w.ground({ size: 8, step: 1 }); s.T1 = L.look([-1.2, 0, 1], [0, 3.4, 1]); s.T2 = L.look([1.2, .1, 1.15], [0, 3.4, 1]); s.D = .85; w.camera3(s.T1, { d: s.D, w: 1.1, h: .85, label: '相机 1' }); w.camera3(s.T2, { d: s.D, w: 1.1, h: .85, c: 'orange', label: '相机 2' }); s.pl = w.poly([ZERO, [1, 0, 0], [1, 1, 0], [0, 1, 0]], { c: 'white', op: .55 }); s.uv = range(12, i => [(i % 4 - 1.5) * .55, (Math.floor(i / 4) - 1) * .55]); const P = (r, c, op) => w.points(s.uv.map(() => ZERO), Object.assign({ r, c }, op ? { op } : {})); s.X = P(.05, 'pink'); s.a1 = P(.022, 'blue'); s.a2 = P(.022, 'pink'); s.hp = P(.04, 'red', .35); s.q = w.sphere(ZERO, .08, { c: 'gold' }); s.n = w.arrow(ZERO, [0, 1, 0], { c: 'green', r: .02 }); s.ln = w.label('N', '\\(\\mathbf N\\)', ZERO, 'green'); },
        tick(w, s) { const a = rad(s.a), c = [0, 3.4, 1], u = [Math.cos(a), Math.sin(a), 0], v = [0, 0, 1], n = [-Math.sin(a), Math.cos(a), 0], at = (x, y, h = 0) => add(add(add(c, u, x), v, y), n, -h), X = s.uv.map(([x, y], i) => at(x, y, i === 6 ? s.h : 0)); s.pl.set([at(-1.15, -.9), at(1.15, -.9), at(1.15, .9), at(-1.15, .9)]); s.X.set(X); s.q.at(X[6]); s.n.set(c, add(c, n, .6)); s.ln.at(add(c, n, .7)); const g = L.rel(s.T1, s.T2), N1 = mul(tr(LA.R(s.T1)), n), d = dot(N1, pt(invT(s.T1), c)), H = add(LA.R(g), LA.outer(LA.t(g), N1), 1 / d), x1 = X.map(p => x2d(s.T1, p)), x2 = X.map(p => x2d(s.T2, p)), h2 = x1.map(p => L.dh(mul(H, L.h(p)))); s.H = scale(H, 1 / H[2][2]); s.a1.set(x1.map(p => L.on(s.T1, p, s.D))); s.a2.set(x2.map(p => L.on(s.T2, p, s.D))); s.hp.set(h2.map(p => L.on(s.T2, p, s.D))); s.e = x2.map((p, i) => norm(sub(p, h2[i]))); },
        info: s => s.H ? $`\(\mathbf H\sim` + LA.tex(s.H, 2) + $`\)<br>墙上 11 个点：预测误差 <b class="ok">${fmt(Math.max(...s.e.filter((_, i) => i !== 6)), 4)}</b>　金色点：<b class="${s.e[6] < 1e-6 ? 'ok' : 'no'}">${fmt(s.e[6], 4)}</b>` : ''
      },
      {
        sec: 'C 特殊情形', title: '四点法：四个角定下整张脸',
        q: '单应矩阵要几对点才能求出来？',
        body: $`两边左乘 \(\hat{\mathbf x}_2\) 消掉倍数：\[\hat{\mathbf x}_2\mathbf H\mathbf x_1=\mathbf 0\]3 条方程里只有 2 条独立（\(\hat{\mathbf x}_2\) 秩为 2）。\(\mathbf H\) 有 9 个数、差一个倍数，8 个自由度，所以要 <b>4 对</b>点（任意三点不共线）。和八点算法一样：每对点写成行，叠起来，取 SVD 的最后一列。这叫<b>四点法</b>。<br>拖动右图的四个角，网格按现算的 \(\mathbf H\) 变形。手机"扫描文稿"把斜拍的纸掰正，用的就是它的逆。`,
        bodyS: '一张橡皮膜画着方格，捏住四个角随便拉，<b>里面每一格都被带着走</b>，而且直线永远是直线。只要告诉我四个角去了哪，里面全都定了。<br>拖一拖四个红点。拉成梯形时，远处的格子变密，这就是透视。',
        one: '每对点 2 条方程，4 对点定下 8 个自由度的 H。', next: '如果明明是平面场景，却照旧用八点算法，会怎样？',
        ex: { q: $`正方形四角 (0,0)、(1,0)、(1,1)、(0,1) 分别变到 (0,0)、(0.5,0)、(0.5,0.5)、(0,1)。求 \(\mathbf H\)（取 \(h_{33}=1\)）。`, s: [$`(0,0)→(0,0)：\(h_{13}=h_{23}=0\)`, $`(0,1)→(0,1)：\(h_{12}=0\)，\(h_{22}=h_{32}+1\)`, $`(1,0)→(0.5,0)：\(h_{21}=0\)，\(h_{11}=0.5(h_{31}+1)\)`, $`(1,1) 的横坐标：\(h_{11}=0.5(h_{31}+h_{32}+1)\Rightarrow h_{32}=0,\ h_{22}=1\)`, $`(1,1) 的纵坐标：\(h_{22}=0.5(h_{31}+1)\Rightarrow h_{31}=1,\ h_{11}=1\)`], a: $`\(\mathbf H=\begin{bmatrix}1&0&0\\0&1&0\\1&0&1\end{bmatrix}\)` },
        drag: '拖动右图四个红点', scene: '2d', view: { x: [0, 10], y: [0, 7] },
        init(s) { s.c = [[6.1, 1.9], [9.2, 1.3], [8.8, 5.6], [6.5, 4.9]]; },
        draw(g, s) { const Q = [[0, 0], [1, 0], [1, 1], [0, 1]], P0 = p => [.5 + p[0] * 3.9, 1.5 + p[1] * 3.9], key = s.c.flat().map(v => v.toFixed(3)).join(); if (s.key !== key) { s.key = key; s.H = L.homog(Q, s.c); } const M = p => L.dh(mul(s.H, L.h(p))), deco = (f, c) => { range(9, i => { const k = i / 8; g.line(...f([k, 0]), ...f([k, 1]), { c, w: 1.2, a: .7 }); g.line(...f([0, k]), ...f([1, k]), { c, w: 1.2, a: .7 }); }); g.poly(Q.map(f), { c, w: 3 }); g.poly([[.25, .15], [.75, .15], [.75, .55], [.5, .85], [.25, .55]].map(f), { c: 'pink', w: 3, fill: 'pink', fa: .15 }); g.poly([[.44, .15], [.56, .15], [.56, .38], [.44, .38]].map(f), { c: 'pink', w: 2 }); g.path(range(25, i => f([.5 + .08 * Math.cos(i / 12 * PI), .55 + .08 * Math.sin(i / 12 * PI)])), { c: 'pink', w: 2 }); }; deco(P0, 'blue'); deco(M, 'orange'); g.text(2.45, 6, '图 1：正对着看', { c: 'blue', bold: 1 }); g.text(7.6, 6.6, '图 2：现算的 H 变形', { c: 'orange', bold: 1 }); s.c.forEach((p, i) => { g.handle('c' + i, p, { c: 'red', min: [5.2, .5], max: [9.8, 6.2] }); g.dot(...P0(Q[i]), { r: 6, c: 'red' }); }); s.cv = s.c.every((p, i) => { const a = s.c[(i + 1) % 4], b = s.c[(i + 2) % 4]; return (a[0] - p[0]) * (b[1] - a[1]) - (a[1] - p[1]) * (b[0] - a[0]) > 0; }); },
        info: s => s.H ? $`\(\mathbf H=` + LA.tex(s.H, 2) + $`\)${s.cv ? '' : '<br><span class="no">四边形不再是凸的：真实相机拍不出这样的平面</span>'}` : ''
      },
      {
        sec: 'C 特殊情形', title: '八点算法什么时候会失灵',
        q: '一面墙上有 100 对完美的对应点，八点算法能用吗？',
        g: { q: '20 对没有噪声的点，全部在同一面墙上。八点算法的矩阵 χ 秩是多少？', o: ['8，点够多就行', '6', '9'], a: 1, why: '平面上的点已经满足 x₂ ~ H x₁，于是有一整族"假的 E"也满足对极约束。核是 3 维，秩只有 9 − 3 = 6，加再多点也没用。' },
        body: $`设所有点满足 \(\mathbf x_2\sim\mathbf H\mathbf x_1\)。任取一个向量 \(\mathbf s\in\mathbb R^3\)，令 \(\mathbf E_s=\hat{\mathbf s}\mathbf H\)：\[\mathbf x_2^{\top}\hat{\mathbf s}\mathbf H\mathbf x_1\sim\mathbf x_2^{\top}(\mathbf s\times\mathbf x_2)=0\]\(\mathbf s\) 有 3 个自由度，所以 \(\boldsymbol\chi\) 的核至少 3 维，秩 ≤ 6，答案不唯一。<b>两种情形都落进来</b>：<ul><li>点全在一个<b>平面</b>上（\(\mathbf H=\mathbf R+\tfrac1d\mathbf T\mathbf N^{\top}\)）</li><li><b>纯旋转</b>（\(\mathbf H=\mathbf R\)）</li></ul>对策：同时估计 \(\mathbf F\)（或 \(\mathbf E\)）和 \(\mathbf H\)，看哪个更能解释数据；是 \(\mathbf H\) 就用它来拆运动。还有一类少见的<b>临界曲面</b>（某些二次曲面）也会让解不唯一。`,
        bodyS: '审问时问了 100 个问题，可全是同一件事换个说法，<b>信息只有那么多</b>。墙上的点就是这样：再多也只告诉你墙的事。<br>切换三种场景，看右边立起来几根柱子。一般场景 8 根，另外两种只有 6 根。',
        one: '点共面或纯旋转 ⇒ χ 的秩 ≤ 6，八点算法失效，改用 H。', next: '到这里相机都标定过。没标定，能重建成什么样？',
        hard: $`<b>从 H 拿回运动</b>：四点法得到 \(\mathbf H_L=\gamma\mathbf H\)。可以证明 \(\mathbf H=\mathbf R+\tfrac1d\mathbf T\mathbf N^{\top}\) 的<b>第二大奇异值恒等于 1</b>：取与 \(\mathbf N\) 和 \(\mathbf R^{\top}\mathbf T\) 都垂直的单位向量 \(\mathbf u\)，有 \(\mathbf H\mathbf u=\mathbf R\mathbf u\) 且 \(\mathbf H^{\top}\mathbf H\mathbf u=\mathbf u\)，所以 1 是一个奇异值；再验证它排在中间。所以 \(|\gamma|=\sigma_2(\mathbf H_L)\)，除掉它就行，符号由 \(\mathbf x_2^{\top}\mathbf H\mathbf x_1>0\) 定。<br>然后对 \(\mathbf H^{\top}\mathbf H\) 做特征分解，能拆出 4 组 \((\mathbf R,\tfrac1d\mathbf T,\mathbf N)\)；要求平面在相机前方（\(N_3>0\)）后剩 <b>2 组</b>，还得靠别的信息选。<br>和本质矩阵的关系：\(\mathbf E=\hat{\mathbf T}\mathbf H\)，并且 \(\mathbf H^{\top}\mathbf E+\mathbf E^{\top}\mathbf H=\mathbf 0\)。`,
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ type: 'chips', k: 'm', label: '场景', opts: [['g', '一般场景'], ['p', '全在一面墙上'], ['r', '只转头']], val: 'p' }],
        draw(g, s) { const D = s['D' + s.m] || (s['D' + s.m] = SING(s.m)), q = L.img(g, 2.55, 4.1, 2.4, 1.9, { hx: .68, title: '20 对点（无噪声）', c: 'ink' }); D.a.forEach((x, i) => { g.arrow(...q(x), ...q(D.b[i]), { c: 'orange', w: 2 }); g.dot(...q(x), { r: 3.5, c: 'blue' }); }); g.text(7.55, 6.3, 'χ 的 9 个奇异值（对数高度）', { bold: 1 }); if (!s.locked) { const h = D.S.map(v => clamp((Math.log10(Math.max(v, 1e-9)) + 2.6) / 3.6, 0, 1)); g.bars(5.4, 1.6, 4.3, 4.2, h, { max: 1.05, c: i => D.S[i] > 1e-9 ? 'green' : 'red', labels: range(9, i => String(i + 1)) }); D.S.forEach((v, i) => { if (v <= 1e-9) g.text(5.4 + (i + .5) * 4.3 / 9, 1.8, '0', { c: 'red', bold: 1 }); }); } s.rk = D.S.filter(v => v > 1e-9).length; },
        info: s => s.rk && !s.locked ? `秩 = <b class="${s.rk === 8 ? 'ok' : 'no'}">${s.rk}</b>，核 ${9 - s.rk} 维：${s.rk === 8 ? 'E 唯一（差一个倍数）' : '有无穷多个"假 E"，选不出真的'}` : ''
      },
      {
        sec: 'D 未标定', title: '没有 K 也能重建，只是会变形',
        why: ['网上下载的旧照片、监控视频，往往不知道相机内参。', '第 7 章说 F 不需要 K，那从 F 能重建到什么程度？', '日常：哈哈镜里能认出是谁，但看不出真实身高和胖瘦｜考试：说出射影、仿射、欧氏三层各保留什么，是常见问答'],
        q: '只有 F，没有 K，三维结构能恢复到什么程度？',
        body: $`任取一个可逆 4×4 矩阵 \(\mathbf H_4\)：\[\lambda\mathbf x'=\Pi\,\mathbf X=(\Pi\mathbf H_4^{-1})(\mathbf H_4\mathbf X)\]照片完全一样，结构却换成了 \(\mathbf H_4\mathbf X\)。没有额外信息时，只能恢复到差一个射影变换。补充信息，一层层变好，叫<b>分层重建</b>：<table><tr><td>层次</td><td>自由度</td><td>保留什么</td><td>还需要什么</td></tr><tr><td>射影</td><td>15</td><td>直线仍是直线</td><td>只要 F</td></tr><tr><td>仿射</td><td>12</td><td>+ 平行</td><td>无穷远平面（3 个数）</td></tr><tr><td>相似</td><td>7</td><td>+ 角度、比例</td><td>K（5 个数）</td></tr></table>`,
        bodyS: '同一栋房子的三个版本：第一个像<b>哈哈镜</b>，墙歪了，本来平行的边也不平行；第二个像被<b>斜着推了一把</b>的纸盒，平行还在，直角没了；第三个和真的一样，只是大小不知道。<br>给的线索越多，越接近真相。三个版本拍出来的照片一模一样。',
        one: '射影（15）→ 仿射（12）→ 相似（7）：信息越多，变形越少。', next: '不拍棋盘，能不能只靠照片本身把 K 算出来？',
        scene: '3d', cam: { target: [0, 0, .5], r: 5.6, th: -1.0, ph: .45 },
        knobs: [{ type: 'chips', k: 'm', label: '重建层次', opts: [['p', '射影'], ['a', '仿射'], ['s', '相似'], ['t', '真实']], val: 'p' }],
        build(w, s) { w.ground({ size: 6, step: .5 }); s.h = L.house([0, 0, 0], .9, .35); s.H = { t: I(4), s: LA.rt(scale(LA.rotz(.5), 1.25), ZERO), a: [[1.05, .45, .2, 0], [.1, .8, .15, 0], [0, .2, 1.1, 0], [0, 0, 0, 1]], p: [[1, .15, 0, 0], [0, 1, .1, 0], [0, 0, 1, 0], [.22, .16, .17, 1]] }; s.g0 = wire(w, s.h.P, s.h.E, { c: 'gray', op: .45 }); s.w = wire(w, s.h.P, s.h.E, { c: 'pink', r: .02 }); s.cur = s.h.P.map(p => p.slice()); s.f = w.poly([s.h.P[0], s.h.P[1], s.h.P[5], s.h.P[4]], { c: 'pink', op: .15 }); s.T = L.look([1.5, -4, 1.4], [0, 0, .6]); },
        tick(w, s, t, dt) { if (s.k !== s.m) { s.k = s.m; const H = s.H[s.m], ap = p => { const q = mul(H, [...p, 1]); return [q[0] / q[3], q[1] / q[3], q[2] / q[3]]; }, Pi = invT(s.T).slice(0, 3), Q = mul(Pi, inv(H)), G = s.h.P.map(ap), an = (u, v) => LA.deg(Math.acos(clamp(dot(unit(u), unit(v)), -1, 1))); s.G = G; s.e = Math.max(...s.h.P.map(p => norm(sub(L.dh(mul(Pi, [...p, 1])), L.dh(mul(Q, mul(H, [...p, 1]))))))); s.an = an(sub(G[1], G[0]), sub(G[3], G[0])); s.pa = an(sub(G[1], G[0]), sub(G[2], G[3])); } const k = 1 - Math.exp(-(dt || .05) * 5); s.cur = s.cur.map((p, i) => lerp(p, s.G[i], k)); s.h.E.forEach(([i, j], q) => s.w[q].set([s.cur[i], s.cur[j]])); s.f.set([0, 1, 5, 4].map(i => s.cur[i])); },
        info: s => s.e == null ? '' : `墙角（真实 90°）：<b class="${Math.abs(s.an - 90) < .01 ? 'ok' : 'no'}">${fmt(s.an, 1)}°</b>　两条平行边的夹角：<b class="${s.pa < .01 ? 'ok' : 'no'}">${fmt(s.pa, 1)}°</b><br>照片差别：<b class="ok">${fmt(s.e, 6)}</b>（灰线 = 真实房子）`
      },
      {
        sec: 'D 未标定', title: '自标定：让 E 自己说出 K',
        q: '同一台相机拍几张照片，不用棋盘，能反推 K 吗？',
        body: $`关键事实（第 7 章）：真正的 \(\mathbf E=\mathbf K^{\top}\mathbf F\mathbf K\) 两个奇异值必须<b>相等</b>。\(\mathbf F\) 从像素就能算出；拿不同的 \(\mathbf K\) 去试，只有对的 \(\mathbf K\) 才让两个奇异值相等。<br>画面：假设主点已知，只剩焦距 \(f\)。横轴是猜的 \(f\)，纵轴是现算的 \(\sigma_2/\sigma_1\)，在真实焦距处正好碰到 1。<br>一般情形：每个 \(\mathbf F\) 给 \(\mathbf K\) <b>2 个约束</b>，\(\mathbf K\) 有 5 个未知数，所以内参不变时至少要 3 张图（3 对 F）。这叫<b>自标定</b>（self-calibration）。对噪声敏感，某些运动（例如只平移）下无解。`,
        bodyS: '配眼镜时换一片镜片问一次"清楚了吗"。换到对的度数，视力表一下子清晰。<br>这里的"清晰"就是<b>两个数相等</b>。猜的焦距从小滑到大，曲线爬到 1 的那一刻，就是真实焦距。',
        one: $`选 \(\mathbf K\) 使 \(\mathbf K^{\top}\mathbf F\mathbf K\) 的两个非零奇异值相等。`, next: '两张图讲完了。很多张图一起用，有没有更统一的写法？下一章：多视图矩阵。',
        ex: { q: '内参不变，拍了 m 张照片，两两之间都能算 F。m = 2、3 各给多少个约束？够不够 5 个未知数？', s: ['m = 2：1 个 F，2 个约束，不够', 'm = 3：3 个 F，6 个约束 ≥ 5，够'], a: '至少 3 张；若只有 f 未知（主点居中、无倾斜），2 张就够' },
        hard: $`把条件写成方程就是 <b>Kruppa 方程</b>。记 \(\mathbf Q=\mathbf K\mathbf K^{\top}\)，\(\mathbf T'=\mathbf K\mathbf T\) 是图 2 的极点。由 \(\mathbf F\sim\widehat{\mathbf T'}\mathbf K\mathbf R\mathbf K^{-1}\)：\[\begin{aligned}\mathbf F\mathbf Q\mathbf F^{\top}&\sim\widehat{\mathbf T'}\mathbf K\mathbf R\mathbf K^{-1}\mathbf K\mathbf K^{\top}\mathbf K^{-\top}\mathbf R^{\top}\mathbf K^{\top}\widehat{\mathbf T'}^{\top}\\&=\widehat{\mathbf T'}\mathbf Q\widehat{\mathbf T'}^{\top}\end{aligned}\]\(\mathbf R\) 被消掉，只剩 \(\mathbf F\)（已知）和 \(\mathbf Q\)（对称，差一个倍数，5 个未知数）。`,
        scene: '2d', view: { x: [0, 10], y: [0, 7.4] },
        knobs: [{ k: 'f', label: '猜的焦距', min: 200, max: 1000, step: 10, val: 350, fmt: v => v }, { type: 'chips', k: 'ft', label: '真实焦距', opts: [[400, '400'], [500, '500'], [700, '700']], val: 500 }],
        draw(g, s) { const K = f => [[f, 0, 0], [0, f, 0], [0, 0, 1]]; if (s.key !== s.ft) { s.key = s.ft; const Rm = mul(LA.roty(-.35), LA.rotx(.25), LA.rotz(.2)), T = unit([-1, .5, -.4]), F = mul(tr(inv(K(s.ft))), hat(T), Rm, inv(K(s.ft))); s.sv = f => svd(mul(tr(K(f)), F, K(f))).S; s.cv = range(81, i => { const f = 200 + 10 * i, S = s.sv(f); return [f, S[1] / S[0]]; }); } const S = s.sv(s.f), r = S[1] / S[0], p = g.panel(.02, .03, .98, g.narrow ? .62 : .74, { title: 'σ₂ / σ₁ 随猜的焦距变化', x: [120, 1040], y: [-.12, 1.18] }); [0, .5, 1].forEach(y => { p.line(200, y, 1000, y, { c: y === 1 ? 'green' : 'line', dash: y === 1, w: 1.5 }); p.text(200, y, fmt(y, 1), { align: 'right', dx: -8, fs: 12, c: 'mut' }); }); [200, 400, 600, 800, 1000].forEach(x => p.text(x, 0, String(x), { dy: 15, fs: 12, c: 'mut' })); p.path(s.cv, { c: 'blue', w: 3 }); p.dot(s.ft, 1, { r: 9, fill: 'none', ring: 'green', w: 3 }); p.line(s.f, 0, s.f, r, { c: 'red', dash: true }); p.dot(s.f, r, { r: 7, c: 'red' }); const q = g.panel(.02, g.narrow ? .65 : .77, .98, .98, { title: 'KᵀFK 的三个奇异值（除以最大的）', x: [0, 10], y: [0, 1.25] }); S.forEach((v, i) => { q.rect(1.2, .85 - i * .36, 7 * v / S[0], .26, { fill: i === 2 ? 'gray' : 'blue', c: null, r: 2 }); q.text(1, .98 - i * .36, 'σ' + '₁₂₃'[i], { align: 'right', bold: 1, fs: 13 }); q.text(1.35 + 7 * v / S[0], .98 - i * .36, fmt(v / S[0], 3), { align: 'left', fs: 13, bold: 1 }); }); s.q = r; },
        info: s => s.q == null ? '' : `猜 f = ${s.f}：σ₂/σ₁ = <b class="${s.q > .995 ? 'ok' : 'no'}">${fmt(s.q, 3)}</b>${s.q > .995 ? '　两个相等，猜对了' : ''}`
      }
    ],
    quiz: [
      { q: '有噪声时，两条视线在空间里通常不相交。什么条件下它们一定相交？', o: ['两台相机焦距正好相同', '像点满足对极约束', '点离相机足够近', '基线足够长'], a: 1, e: '对极约束说的就是两条视线与基线共面。共面且不平行的两条直线必相交。' },
      { q: '双目相机测 10 m 处的误差是 0.4 m。同样条件下测 5 m 处，误差约为？', o: ['0.4 m', '0.2 m', '0.1 m', '0.05 m'], a: 2, e: '误差正比于 Z²：距离减半，误差变成四分之一。' },
      { q: '重建结果只能准到差一个整体尺度。下面哪样东西不能补回这个尺度？', o: ['再从别处多拍 10 张照片', '场景里放一把 1 米长的尺子', '改用已知基线的双目相机', '给相机绑一个惯性单元 IMU'], a: 0, e: '再多照片也只有角度信息，整体放大后照片不变。必须有一个带长度单位的测量。' },
      { q: '手机在原地转了一圈，拍了很多张。最适合的模型是？', o: ['本质矩阵 E', '基础矩阵 F', '三角化公式', '单应矩阵 H'], a: 3, e: '纯旋转下 x₂ ~ R x₁，是单应的特例，与深度无关，所以能无缝拼成全景。E 和 F 在 T = 0 时退化。' },
      { q: '对极约束和单应约束的区别是？', o: ['前者把点变成线，后者把点变成点', '前者只用于平面，后者用于一般场景', '两者都给每对点 1 条方程', '后者需要的对应点要多得多'], a: 0, e: 'E 只说对应点在极线上；H 直接给出位置。代价是 H 只对平面场景（或纯旋转）成立。每对点给 E 1 条、给 H 2 条。' },
      { q: '只知道基础矩阵 F，重建出的房子可能会？', o: ['只是整体大小和原来不一样', '大小和朝向不对，角度正确', '平行和直角都可能走样', '和真实房子一模一样'], a: 2, e: '射影重建只保证直线还是直线。平行要知道无穷远平面，角度要知道 K。' }
    ],
    drills: [
      { en: $`\(\mathbf R=\mathbf I,\ \mathbf T=(0,0,1)\), \(\mathbf x_1=(0.6,0.3,1),\ \mathbf x_2=(0.4,0.2,1)\). Compute \(\lambda_1,\lambda_2\) and \(\mathbf X_1\).`, q: $`\(\mathbf R=\mathbf I,\ \mathbf T=(0,0,1)\)，\(\mathbf x_1=(0.6,0.3,1),\ \mathbf x_2=(0.4,0.2,1)\)。求 \(\lambda_1,\lambda_2\) 和 \(\mathbf X_1\)。`, s: [$`\(\lambda_2(0.4,0.2,1)=\lambda_1(0.6,0.3,1)+(0,0,1)\)`, $`第 1 行：\(\lambda_2=1.5\lambda_1\)；第 3 行：\(\lambda_2=\lambda_1+1\)`, $`\(0.5\lambda_1=1\Rightarrow\lambda_1=2,\ \lambda_2=3\)；第 2 行 \(0.6=0.6\) ✓`], a: $`\(\lambda_1=2,\ \lambda_2=3,\ \mathbf X_1=(1.2,0.6,2)\)，两个深度都为正` },
      { en: $`Plane \(Z=2\) (in camera 1 coordinates), \(\mathbf R=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix},\ \mathbf T=(1,0,-1)\). Compute \(\mathbf H\), and the point corresponding to \(\mathbf x_1=(0.5,0.25)\).`, q: $`平面 \(Z=2\)（相机 1 坐标），\(\mathbf R=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix},\ \mathbf T=(1,0,-1)\)。求 \(\mathbf H\)，并求 \(\mathbf x_1=(0.5,0.25)\) 的对应点。`, s: [$`\(\mathbf N=(0,0,1),\ d=2\)：\(\tfrac12\mathbf T\mathbf N^{\top}\) 只有第 3 列 \((0.5,0,-0.5)\)`, $`\(\mathbf H=\begin{bmatrix}0&-1&0.5\\1&0&0\\0&0&0.5\end{bmatrix}\)`, $`\(\mathbf H\mathbf x_1=(0.25,0.5,0.5)\)，除以 0.5`, $`检验：\(\mathbf X_1=(1,0.5,2)\)，\(\mathbf X_2=(-0.5,1,2)+(1,0,-1)=(0.5,1,1)\) ✓`], a: $`\(\mathbf x_2=(0.5,1)\)` },
      { en: $`Show that for a planar scene \(\mathbf E_s=\hat{\mathbf s}\mathbf H\) satisfies all epipolar constraints for every \(\mathbf s\in\mathbb R^3\), and use this to show that the rank of \(\boldsymbol\chi\) is at most 6.`, q: $`证明：对平面场景，任意 \(\mathbf s\in\mathbb R^3\) 都使 \(\mathbf E_s=\hat{\mathbf s}\mathbf H\) 满足全部对极约束，并由此说明 \(\boldsymbol\chi\) 的秩 ≤ 6。`, s: [$`\(\mathbf H\mathbf x_1=\mu\mathbf x_2\)，\(\mathbf x_2^{\top}\hat{\mathbf s}\mathbf H\mathbf x_1=\mu\,\mathbf x_2^{\top}(\mathbf s\times\mathbf x_2)=0\)`, $`映射 \(\mathbf s\mapsto\hat{\mathbf s}\mathbf H\) 是线性的；\(\mathbf H\) 可逆（平面不过两个光心），所以 \(\hat{\mathbf s}\mathbf H=\mathbf 0\Rightarrow\hat{\mathbf s}=\mathbf 0\Rightarrow\mathbf s=\mathbf 0\)，是单射`, $`于是核里有一个 3 维子空间，\(\mathrm{rank}\le9-3=6\)`], a: '得证。点再多也没用，要么换场景，要么改用四点法' },
      { en: $`A stereo camera has \(f=800\) pixels, and the disparity is accurate to 0.5 pixels. The error at 10 m must not exceed 0.25 m. What is the minimum baseline?`, q: $`双目相机 \(f=800\) 像素，视差能精确到 0.5 像素。要求 10 m 处误差不超过 0.25 m，基线至少多长？`, s: [$`\(|\delta Z|=Z^2|\delta d|/(fb)\Rightarrow b=Z^2|\delta d|/(f|\delta Z|)\)`, $`\(b=100\times0.5/(800\times0.25)=50/200\)`], a: '0.25 m' }
    ],
    summary: [
      { t: '三角化', d: '叉乘消掉一个深度，再做一元最小二乘', f: '\\lambda_1=-\\mathbf a^{\\top}\\mathbf b/\\mathbf a^{\\top}\\mathbf a' },
      { t: '深度误差', d: '随距离平方变大，随基线变小', f: '|\\delta Z|\\approx\\frac{Z^2}{fb}|\\delta d|' },
      { t: '尺度', d: '照片只记录角度，整体大小不可知', f: '(\\gamma\\mathbf X,\\gamma\\mathbf T)\\ \\text{同像}' },
      { t: '单应', d: '平面场景或纯旋转；四点法', f: '\\mathbf H=\\mathbf R+\\tfrac1d\\mathbf T\\mathbf N^{\\top}' },
      { t: '退化', d: '共面或纯旋转时秩 ≤ 6', f: '\\mathbf E_s=\\hat{\\mathbf s}\\mathbf H,\\ \\forall\\mathbf s' },
      { t: '未标定', d: '射影 15 → 仿射 12 → 相似 7', f: '\\Pi\\mathbf X=(\\Pi\\mathbf H_4^{-1})(\\mathbf H_4\\mathbf X)' }
    ],
    read: [
      { b: 'm', s: '第 5 章 5.3 节、第 6 章 6.4 节', t: '单应矩阵与四点法，以及射影、仿射、欧氏的分层重建。' },
      { b: 'h', s: '第 12 章 12.2–12.5 节', t: '线性三角化和几何最优的三角化。' }
    ]
  });
})();
