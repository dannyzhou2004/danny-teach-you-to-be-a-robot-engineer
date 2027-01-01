/* IN2228 第 2 章：特征值、SVD、伪逆、最小二乘、矩阵群 */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, det, dot, fmt, seg, clamp, range, lerp, rad, rot2, svd, T: tr } = LA, PI = Math.PI;
  const circ = (A, n = 64) => range(n, i => { const a = i / n * 2 * PI; return mul(A, [Math.cos(a), Math.sin(a)]); });
  /* 一个有朝向的旗子形状，看得出转、翻、斜、缩 */
  const FLAG = [[-.6, -1], [-.6, 1], [.7, 1], [.7, .25], [-.25, .25], [-.25, -1]];
  const PIC = ['..............', '......##......', '.....####.....', '....######....', '...########...', '..##########..', '..##########..', '..##..####..#.', '..##..##.##.#.', '..######.##.#.', '..######.##.#.', '..............'].map((r, i) => [...r].map((c, j) => (c === '#' ? .15 : .85) + (i > 9 ? -.12 : 0) + .02 * ((i * 7 + j * 3) % 5)));

  RCI.chapter(2, {
    title: 'SVD、最小二乘与矩阵群', en: 'Eigenvalues, SVD, Least Squares, Matrix Groups',
    intro: { need: '第 1 章的秩、核、像和内积；二次方程会解就行。', goals: ['手算 2×2 矩阵的特征值、特征向量和 SVD', '从 SVD 直接读出秩、核、像，并写出伪逆和最佳低秩近似', '用正规方程做最小二乘，用最小奇异值对应的向量解"带单位长度约束"的齐次问题', '判断一个矩阵属于 GL、SL、O、SO、E、SE 中的哪些群'] },
    steps: [
      {
        sec: 'A 特征值', title: '特征向量：不转弯的方向',
        q: '一个矩阵把大多数箭头都转了方向。有没有哪个方向只伸缩、不转弯？',
        why: ['上一章末尾：选对了基，矩阵能变成对角的。', '这一步看那种基从哪来，以及矩阵沿每根轴放大几倍。', '日常：揉面时面团有一个方向被拉得最长｜这门课里：角点检测看的是一个 2×2 矩阵的两个特征值'],
        g: { q: '转动蓝色箭头一整圈，会有几条直线上的箭头，经过这个矩阵后方向完全不变（只变长短）？', o: ['所有直线', '一条也没有', '两条'], a: 2, why: $`画面里的矩阵是 \(\begin{bmatrix}2&1\\1&2\end{bmatrix}\)，只有 45° 和 135° 两条线上不转弯。` },
        body: $`满足 \(\mathbf A\mathbf v=\lambda\mathbf v\)、\(\mathbf v\neq\mathbf 0\) 的 \(\mathbf v\) 叫<b>特征向量</b>，\(\lambda\) 叫<b>特征值</b>。移项得 \((\mathbf A-\lambda\mathbf I)\mathbf v=\mathbf 0\)：要有非零解，这个矩阵必须有核，所以\[\det(\mathbf A-\lambda\mathbf I)=0\]解出 \(\lambda\)，再求对应的核，就得到特征向量。拖动角度：蓝箭头 \(\mathbf v\) 和红箭头 \(\mathbf A\mathbf v\) 重合成一条线的时候，就找到了。`,
        bodyS: '拿一块写着字的橡皮膜斜着一拉，大多数笔画都歪了；只有沿着拉的方向、和垂直于它的方向，笔画还是朝原来那边，只是变长或没变。<br>转动蓝箭头，红箭头是它被拉过之后的样子。找到两者<b>叠在一起</b>的角度。',
        one: '特征向量 = 只伸缩不转弯的方向；特征值 = 伸缩倍数。', next: '对称的矩阵有什么特别？为什么这里的两个方向正好垂直？',
        ex: { q: $`求 \(\mathbf A=\begin{bmatrix}2&1\\1&2\end{bmatrix}\) 的特征值和特征向量。`, s: [$`\(\det(\mathbf A-\lambda\mathbf I)=(2-\lambda)^2-1=0\Rightarrow\lambda=3\) 或 \(1\)`, $`\(\lambda=3\)：\(\begin{bmatrix}-1&1\\1&-1\end{bmatrix}\mathbf v=\mathbf 0\Rightarrow\mathbf v=\tfrac1{\sqrt2}(1,1)\)`, $`\(\lambda=1\)：\(\begin{bmatrix}1&1\\1&1\end{bmatrix}\mathbf v=\mathbf 0\Rightarrow\mathbf v=\tfrac1{\sqrt2}(1,-1)\)`, $`检查：\(\lambda_1\lambda_2=3=\det\mathbf A\)，\(\lambda_1+\lambda_2=4=\) 迹`], a: $`\(\lambda=3,1\)，方向 \((1,1)\) 和 \((1,-1)\)，互相垂直` },
        scene: '2d', view: { x: [-3.6, 3.6], y: [-3, 3] },
        knobs: [{ k: 'th', label: $`\(\mathbf v\) 的方向`, min: 0, max: 180, step: 1, val: 15, fmt: v => v + '°' }],
        draw(g, s) { const A = [[2, 1], [1, 2]], v = [Math.cos(rad(s.th)), Math.sin(rad(s.th))], y = mul(A, v), d = Math.abs(L.dirErr(v, y)); s.d = d; s.k = dot(v, y); g.grid(1); g.circle(0, 0, 1, { c: 'line' }); g.poly(circ(A), { c: 'line', w: 1.5 }); if (!s.locked) [[1, 1], [1, -1]].forEach(e => g.line(...scale(e, -2.4), ...scale(e, 2.4), { c: 'gold', dash: true, w: 1.5 })); g.arrow(0, 0, ...y, { c: d < 1 ? 'green' : 'red', w: 4, label: 'A v' }); g.arrow(0, 0, ...v, { c: 'blue', w: 5, label: d < 1 ? '' : 'v' }); },
        info: s => s.d == null ? '' : `转弯的角度：<b class="${s.d < 1 ? 'ok' : 'no'}">${fmt(s.d, 0)}°</b>　${s.d < 1 ? `特征向量！伸缩倍数 λ = <b>${fmt(s.k)}</b>` : ''}`
      },
      {
        sec: 'A 特征值', title: '对称矩阵：两根垂直的主轴',
        why: ['上一步：对称矩阵的两个特征方向垂直，这不是巧合。', '误差、曲率、结构张量全是对称矩阵，主轴就是最好懂的坐标系。', '日常：椭圆形镜子总有一根最长的轴和一根最短的轴，互相垂直｜工程里：估计值的"误差椭圆"，长轴就是最不确定的方向'],
        q: '对称矩阵的特征向量为什么总是互相垂直？',
        body: $`实<b>对称</b>矩阵 \(\mathbf S=\mathbf S^{\top}\)：特征值全是实数，不同特征值的特征向量互相正交，所以能写成\[\mathbf S=\mathbf V\boldsymbol\Lambda\mathbf V^{\top},\quad \mathbf V^{\top}\mathbf V=\mathbf I\]画面是二次函数 \(q(\mathbf x)=\mathbf x^{\top}\mathbf S\,\mathbf x\) 的等高线。特征值全大于 0 叫<b>正定</b>（碗形，等高线是椭圆）；全 ≥ 0 叫<b>半正定</b>（可能有一条平底沟）；一正一负是<b>马鞍</b>。任何 \(\mathbf A^{\top}\mathbf A\) 都是半正定的。`,
        bodyS: '往碗里倒水，水面就是一圈一圈的椭圆。椭圆最扁的方向最陡，最长的方向最缓，这两个方向永远垂直。<br>把 λ₂ 调到 0：碗变成一条<b>水槽</b>，沿着槽走高度不变。再调成负的：变成<b>马鞍</b>，一边往下掉。',
        one: '对称矩阵 = 旋转到主轴 → 各轴伸缩 → 转回来。', next: '矩阵不对称，甚至不是方阵，怎么办？',
        hard: $`为什么正交？设 \(\mathbf S\mathbf v_1=\lambda_1\mathbf v_1,\ \mathbf S\mathbf v_2=\lambda_2\mathbf v_2\)。则\[\lambda_1\mathbf v_1^{\top}\mathbf v_2=(\mathbf S\mathbf v_1)^{\top}\mathbf v_2=\mathbf v_1^{\top}\mathbf S\mathbf v_2=\lambda_2\mathbf v_1^{\top}\mathbf v_2\]所以 \((\lambda_1-\lambda_2)\,\mathbf v_1^{\top}\mathbf v_2=0\)；\(\lambda_1\neq\lambda_2\) 时内积必为 0。<br>为什么 \(\mathbf A^{\top}\mathbf A\) 半正定？\(\mathbf x^{\top}\mathbf A^{\top}\mathbf A\mathbf x=\|\mathbf A\mathbf x\|^2\ge0\)。`,
        scene: '2d', view: { x: [-3, 3], y: [-2.5, 2.5] },
        knobs: [{ k: 'l1', label: $`\(\lambda_1\)`, min: .2, max: 3, step: .1, val: 2.4 }, { k: 'l2', label: $`\(\lambda_2\)`, min: -1.5, max: 3, step: .1, val: .6 }, { k: 'th', label: '主轴转角', min: 0, max: 90, step: 1, val: 30, fmt: v => v + '°' }],
        draw(g, s) { const V = rot2(rad(s.th)), S = mul(V, LA.diag([s.l1, s.l2]), tr(V)); s.S = S; const f = (x, y) => dot([x, y], mul(S, [x, y])); L.heat(g, s, 'q', [s.l1, s.l2, s.th].join(), f, { n: 40, cm: 'blue', a: .8, lo: -4, hi: 12 }); g.clip(() => [1, 3, 6, 10].forEach(c => { if (s.l2 > .01) g.ellipse(0, 0, Math.sqrt(c / s.l1), Math.sqrt(c / s.l2), rad(s.th), { c: 'white', w: 1.5 }); })); const u = V.map(r => r[0]), v = V.map(r => r[1]); g.arrow(0, 0, ...scale(u, 1.8), { c: 'red', w: 4, label: '主轴 1' }); g.arrow(0, 0, ...scale(v, 1.8), { c: 'green', w: 4, label: '主轴 2' }); },
        info: s => s.S ? $`\(\mathbf S=` + LA.tex(s.S) + $`\)　<b>${s.l2 > .01 ? '正定：碗' : s.l2 > -.01 ? '半正定：水槽，有一维核' : '不定：马鞍'}</b>` : ''
      },
      {
        sec: 'B SVD', title: 'SVD：任何矩阵都能拆',
        why: ['特征分解只适合方阵，而方程组往往是几百行、几列的长矩阵。', 'SVD 对任何矩阵都存在，把它拆成三个最简单的动作。', '日常：一张照片存不下时，只留下最主要的几层也能认得出｜这门课里：八点算法、三角化、标定的最后一步全是 SVD'],
        g: { q: '单位圆经过任意一个 2×2 矩阵之后，会变成什么形状？', o: ['椭圆（可能压扁成线段）', '还是圆，只是半径变了', '形状任意的闭合曲线'], a: 0, why: '两次旋转不改变形状，中间一步沿两根垂直的轴各自伸缩，圆只能变成椭圆；某根轴伸缩为 0 时压成线段。就像铺地毯：转个角度、拉长、再转到想要的方向。' },
        q: '不对称、不是方阵的矩阵，也能看成简单动作吗？',
        body: $`任意 \(m\times n\) 矩阵都能写成<b>奇异值分解</b>（SVD）：\[\mathbf A=\mathbf U\,\boldsymbol\Sigma\,\mathbf V^{\top},\quad \sigma_1\ge\sigma_2\ge\dots\ge0\]\(\mathbf U,\mathbf V\) 的列都是标准正交的；\(\boldsymbol\Sigma\) 只有对角线上的<b>奇异值</b> \(\sigma_i\)。换句话说：\[\mathbf A\mathbf v_i=\sigma_i\,\mathbf u_i\]互相垂直的 \(\mathbf v_i\) 被送到互相垂直的 \(\sigma_i\mathbf u_i\)。看动画的三步：\(\mathbf V^{\top}\) 转，\(\boldsymbol\Sigma\) 拉，\(\mathbf U\) 再转。`,
        bodyS: '揉一块圆饼：先把它<b>转</b>到合适的角度，再沿横竖两个方向<b>拉伸</b>，最后<b>转</b>到要摆的朝向。结果是一个椭圆。<br>任何矩阵都只做这三件事。椭圆两条半轴的长度，就叫奇异值。',
        one: 'SVD：任何矩阵 = 旋转 × 沿轴伸缩 × 旋转（正交变换）。', next: '给一个具体的矩阵，奇异值怎么手算？',
        scene: '2d', view: { x: [-3.4, 3.4], y: [-2.8, 2.8] },
        knobs: [{ k: 's1', label: $`\(\sigma_1\)`, min: 1, max: 2.6, step: .1, val: 2.2 }, { k: 's2', label: $`\(\sigma_2\)`, min: 0, max: 1, step: .1, val: .7 }],
        draw(g, s, t) { const a = -.9, b = .6, u = t % 9, k1 = seg(u, .6, 2), k2 = seg(u, 2.6, 4), k3 = seg(u, 4.6, 6), D = LA.diag([1 + (s.s1 - 1) * k2, 1 + (s.s2 - 1) * k2]), A = mul(rot2(b * k3), D, rot2(a * k1)); g.grid(1); g.circle(0, 0, 1, { c: 'gray', dash: true, w: 1.5 }); if (s.locked) { g.circle(0, 0, 1, { c: 'blue', fill: 'blue', fa: .12, w: 3 }); return; } g.poly(circ(A), { c: 'blue', fill: 'blue', fa: .12, w: 3 }); const v1 = [Math.cos(-a), Math.sin(-a)], v2 = [-v1[1], v1[0]]; g.arrow(0, 0, ...mul(A, v1), { c: 'red', w: 4, label: k3 > .9 ? 'σ₁u₁' : 'v₁' }); g.arrow(0, 0, ...mul(A, v2), { c: 'green', w: 4, label: k3 > .9 ? 'σ₂u₂' : 'v₂' }); g.text(0, 2.55, u < .6 ? '单位圆' : u < 2.4 ? '① Vᵀ：转' : u < 4.4 ? '② Σ：拉' : '③ U：再转', { bold: 1, fs: 20, c: 'ink' }); s.A = mul(rot2(b), LA.diag([s.s1, s.s2]), rot2(a)); },
        info: s => s.A ? $`\(\mathbf A=` + LA.tex(s.A) + $`\)　行列式 = ${fmt(det(s.A))} = σ₁σ₂` : ''
      },
      {
        sec: 'B SVD', title: '手算 SVD：从 AᵀA 的特征值开始',
        q: '奇异值和特征值有什么关系？怎么一步步算？',
        body: $`把 \(\mathbf A=\mathbf U\boldsymbol\Sigma\mathbf V^{\top}\) 代进去：\[\mathbf A^{\top}\mathbf A=\mathbf V\,\boldsymbol\Sigma^{\top}\boldsymbol\Sigma\,\mathbf V^{\top}\]这正是对称矩阵的特征分解。所以手算只有四步：<ul><li>算 \(\mathbf A^{\top}\mathbf A\)；</li><li>求它的特征值 \(\lambda_i\)，从大到小排，\(\sigma_i=\sqrt{\lambda_i}\)；</li><li>单位特征向量就是 \(\mathbf V\) 的列；</li><li>\(\mathbf u_i=\mathbf A\mathbf v_i/\sigma_i\)（\(\sigma_i\neq0\) 时）。</li></ul>画面按这四步把例题走一遍。`,
        bodyS: '想知道椭圆的两条半轴有多长，不用真的画圆去量。<br>先算一张小表 AᵀA（它记录了"每个方向被拉长多少的平方"），找出它的两个主方向；开个平方，就是半轴长度；再把两个主方向各乘一次 A，就知道椭圆朝哪。',
        one: $`\(\sigma_i=\sqrt{\lambda_i(\mathbf A^{\top}\mathbf A)}\)，\(\mathbf u_i=\mathbf A\mathbf v_i/\sigma_i\)。`, next: '算出 SVD 之后，能从里面读出什么？',
        ex: { q: $`求 \(\mathbf A=\begin{bmatrix}2&2\\-1&1\end{bmatrix}\) 的 SVD。`, s: [$`\(\mathbf A^{\top}\mathbf A=\begin{bmatrix}5&3\\3&5\end{bmatrix}\)`, $`\((5-\lambda)^2-9=0\Rightarrow\lambda=8,2\)，\(\sigma_1=2\sqrt2\approx2.83,\ \sigma_2=\sqrt2\approx1.41\)`, $`\(\mathbf v_1=\tfrac1{\sqrt2}(1,1),\ \ \mathbf v_2=\tfrac1{\sqrt2}(-1,1)\)`, $`\(\mathbf u_1=\mathbf A\mathbf v_1/\sigma_1=\tfrac{1}{2\sqrt2}\cdot\tfrac1{\sqrt2}(4,0)=(1,0)\)，\(\mathbf u_2=\mathbf A\mathbf v_2/\sigma_2=(0,1)\)`], a: $`\(\mathbf A=\begin{bmatrix}1&0\\0&1\end{bmatrix}\begin{bmatrix}2\sqrt2&0\\0&\sqrt2\end{bmatrix}\begin{bmatrix}\tfrac1{\sqrt2}&\tfrac1{\sqrt2}\\-\tfrac1{\sqrt2}&\tfrac1{\sqrt2}\end{bmatrix}\)` },
        mis: '奇异值就是特征值——只有对称半正定矩阵两者相同。一般矩阵的特征值甚至可能是复数，奇异值永远是非负实数。',
        scene: '2d', view: { x: [-3.4, 3.4], y: [-2.7, 2.9] },
        draw(g, s, t) { const A = [[2, 2], [-1, 1]], u = t % 10, h = Math.SQRT1_2, v1 = [h, h], v2 = [-h, h], a = seg(u, .5, 1.5), b = seg(u, 2.5, 3.8), M = [lerp([1, 0], A[0], b), lerp([0, 1], A[1], b)]; g.grid(1); g.circle(0, 0, 1, { c: 'gray', dash: true }); g.poly(circ(M), { c: 'blue', w: 3, fill: 'blue', fa: .1 }); if (a > 0) { g.arrow(0, 0, ...mul(M, scale(v1, a)), { c: 'red', w: 4, label: b > .9 ? '' : 'v₁' }); g.arrow(0, 0, ...mul(M, scale(v2, a)), { c: 'green', w: 4, label: b > .9 ? 'A v₂ = σ₂u₂' : 'v₂' }); if (b > .9) g.text(2.05, .3, 'A v₁ = σ₁u₁', { c: 'red', bold: 1 }); } g.text(-3.3, 2.65, u < 2.3 ? 'AᵀA 的特征向量 v₁、v₂（互相垂直）' : '乘上 A：长度变成 σ₁ = 2.83、σ₂ = 1.41', { bold: 1, align: 'left', fs: 15 }); if (b > .95) { g.text(1.4, -.35, '2.83', { c: 'red', bold: 1 }); g.text(-.45, .7, '1.41', { c: 'green', bold: 1 }); } }
      },
      {
        sec: 'B SVD', title: '一张 SVD 读出秩、核、像和最佳近似',
        why: ['上一步得到了 U、Σ、V 三块。', '不用再消元，看哪几个奇异值是 0 就全知道了。', '日常：压缩照片时先丢掉最不重要的成分｜这门课里：把有噪声的矩阵"拉回"正确的秩，靠的就是砍掉最小的奇异值'],
        q: '奇异值里有几个是 0，说明了什么？',
        body: $`设非零奇异值有 \(r\) 个：<ul><li><b>秩</b> = \(r\)；</li><li><b>像</b> = \(\mathbf U\) 的前 \(r\) 列张成；</li><li><b>核</b> = \(\mathbf V\) 的后 \(n-r\) 列张成；</li></ul>\(\mathbf A=\sum_i\sigma_i\,\mathbf u_i\mathbf v_i^{\top}\)，每一项都是秩 1 的矩阵。只保留前 \(k\) 项，就是所有秩 \(\le k\) 的矩阵里<b>离 \(\mathbf A\) 最近</b>的（按 Frobenius 范数 \(\|\cdot\|_F\)，即所有元素平方和开根号），误差是 \(\sqrt{\sigma_{k+1}^2+\dots}\)。画面里的小房子就是一个 12×14 的矩阵，拖动 \(k\) 看它怎么一层层拼出来。`,
        bodyS: '一幅画由很多层透明胶片叠成，第一层贡献最大，越往后越淡。只叠前几层，画已经认得出来。<br>每层胶片是"一列 × 一行"的简单花纹，淡浓程度就是奇异值。真正有内容的层数，就是<b>秩</b>。',
        one: '非零奇异值的个数 = 秩；砍掉小的 = 最佳低秩近似。', next: '方程比未知数多、互相打架时，SVD 能帮上什么忙？',
        ex: { q: $`\(\mathbf A\) 是 3×3 矩阵，奇异值 \((4,\,3,\,0.1)\)。离它最近的秩 2 矩阵，误差（Frobenius 范数）是多少？`, s: ['把最小的奇异值 0.1 换成 0，其余不变', $`差矩阵是 \(0.1\,\mathbf u_3\mathbf v_3^{\top}\)，它的 Frobenius 范数就是 0.1`], a: '0.1。第 8 章用同样的办法，把估出来的基础矩阵拉回秩 2' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ k: 'k', label: '保留前 k 个', min: 1, max: 8, step: 1, val: 2 }],
        init(s) { s.d = svd(PIC); },
        draw(g, s) { const { U, S, V } = s.d, k = Math.round(s.k), B = (s.B || (s.B = {}))[k] || (s.B[k] = PIC.map((r, i) => r.map((_, j) => LA.sum(range(k, q => U[i][q] * S[q] * V[j][q]))))); s.er = norm(sub(PIC, B)); L.heat(g, s, 'A', 0, PIC, { x: [.2, 4.7], y: [3.6, 7.2], cm: 'gray', lo: 0, hi: 1 }); L.heat(g, s, 'B', k, B, { x: [5.3, 9.8], y: [3.6, 7.2], cm: 'gray', lo: 0, hi: 1 }); g.text(2.45, 7.45, '原矩阵 A（12×14）', { bold: 1 }); g.text(7.55, 7.45, `前 ${k} 项之和（秩 ${k}）`, { bold: 1, c: 'blue' }); g.bars(.6, .9, 8.8, 2, S, { c: i => i < k ? 'blue' : 'gray', labels: S.map((_, i) => 'σ' + (i + 1)), vals: v => fmt(v, 2) }); },
        info: s => s.er == null ? '' : `误差 \\(\\|\\mathbf A-\\mathbf A_k\\|_F\\) = <b>${fmt(s.er, 3)}</b>　= 被砍掉的奇异值平方和再开根号：${fmt(Math.sqrt(LA.sum(s.d.S.slice(Math.round(s.k)).map(x => x * x))), 3)}`
      },
      {
        sec: 'C 最小二乘', title: '最小二乘：方程互相打架，取最不吵的',
        why: ['测量总有误差，方程往往比未知数多，谁也不能全满足。', '让误差的平方和最小，就得到一个公平的折中。', '日常：几个人估桌子长度，取平均就是最小二乘｜工程里：标定、拟合、光束法平差，全是这件事的加强版'],
        q: '方程比未知数多，怎么求一个"最好"的解？',
        body: $`目标：\(\min_{\mathbf x}\|\mathbf A\mathbf x-\mathbf b\|^2\)。\(\mathbf A\mathbf x\) 只能待在 \(\mathbf A\) 的像里，离 \(\mathbf b\) 最近的点是垂足，也就是残差 \(\mathbf A\mathbf x-\mathbf b\) 和每一列都垂直：\[\mathbf A^{\top}(\mathbf A\mathbf x-\mathbf b)=\mathbf 0\ \Rightarrow\ \mathbf A^{\top}\mathbf A\,\mathbf x=\mathbf A^{\top}\mathbf b\]这叫<b>正规方程</b>。列满秩时 \(\mathbf x=(\mathbf A^{\top}\mathbf A)^{-1}\mathbf A^{\top}\mathbf b\)。拖动数据点：蓝线是现算的最佳直线，红色竖线是残差，黄方块的总面积就是要最小化的量。`,
        bodyS: '几个点不肯排成一条直线，每个点都用橡皮筋竖着拽这根棍子。棍子最后停在<b>总拉力最平衡</b>的地方。<br>每根橡皮筋的"委屈"用方块面积表示：拉得越长，面积涨得越快。最小二乘就是让方块的总面积最小。',
        one: $`残差与 \(\mathbf A\) 的每一列垂直 ⇒ 正规方程。`, next: '不满秩的时候 AᵀA 没有逆，又怎么办？',
        ex: { q: $`用直线 \(y=ax+b\) 拟合 (0,1)、(1,2)、(2,4)。`, s: [$`\(\mathbf A=\begin{bmatrix}0&1\\1&1\\2&1\end{bmatrix},\ \mathbf b=(1,2,4)\)`, $`\(\mathbf A^{\top}\mathbf A=\begin{bmatrix}5&3\\3&3\end{bmatrix},\ \mathbf A^{\top}\mathbf b=(10,7)\)`, $`两式相减：\(2a=3\Rightarrow a=1.5\)；\(3b=7-4.5\Rightarrow b\approx0.833\)`], a: $`\(y=1.5x+0.833\)` },
        hard: $`也可以求导：\(E(\mathbf x)=\mathbf x^{\top}\mathbf A^{\top}\mathbf A\mathbf x-2\mathbf b^{\top}\mathbf A\mathbf x+\mathbf b^{\top}\mathbf b\)。对 \(\mathbf x\) 求梯度：\[\nabla E=2\mathbf A^{\top}\mathbf A\mathbf x-2\mathbf A^{\top}\mathbf b=\mathbf 0\]二阶导 \(2\mathbf A^{\top}\mathbf A\) 半正定，所以这个点是最小值，不是最大值。`,
        drag: '拖动任意一个数据点', scene: '2d', view: { x: [-.6, 5.6], y: [-.4, 4.6] },
        init(s) { s.P = [[.5, 1], [1.5, 1.4], [2.6, 2.8], [3.6, 2.4], [4.6, 3.6]]; },
        draw(g, s) { const A = s.P.map(p => [p[0], 1]), x = LA.lstsq(A, s.P.map(p => p[1])); s.x = x; g.grid(1); g.axes({ xl: 'x', yl: 'y' }); s.e = 0; s.P.forEach(p => { const y = x[0] * p[0] + x[1], d = p[1] - y; s.e += d * d; g.rect(p[0], Math.min(y, p[1]), Math.abs(d), Math.abs(d), { fill: 'gold', fa: .25, c: 'gold', w: 1, r: 0 }); g.line(p[0], y, p[0], p[1], { c: 'red', w: 3 }); }); g.line(-.6, x[1] - .6 * x[0], 5.6, x[1] + 5.6 * x[0], { c: 'blue', w: 4 }); s.P.forEach((p, i) => g.handle('p' + i, p, { c: 'ink', r: 7 })); },
        info: s => s.x ? `y = <b>${fmt(s.x[0])}</b> x + <b>${fmt(s.x[1])}</b>　残差平方和 = ${fmt(s.e, 3)}` : ''
      },
      {
        sec: 'C 最小二乘', title: '伪逆：任何矩阵都有的"逆"',
        q: 'A 不是方阵、也不满秩，"除以 A"还有意义吗？',
        body: $`把 SVD 里能倒过来的部分倒过来，奇异值为 0 的方向保持 0，就是<b>伪逆</b>（Moore–Penrose 逆）：\[\mathbf A^{+}=\mathbf V\,\boldsymbol\Sigma^{+}\,\mathbf U^{\top},\quad \sigma_i^{+}=\begin{cases}1/\sigma_i&\sigma_i>0\\0&\sigma_i=0\end{cases}\]\(\mathbf x=\mathbf A^{+}\mathbf b\) 永远是最小二乘解；如果最小二乘解有无穷多个，它挑出<b>长度最短</b>的那个。画面：一个方程 \(x+2y=5\) 有整条线的解，\(\mathbf A^{+}\mathbf b\) 是离原点最近的那一点。`,
        bodyS: '机器把圆饼压成一张纸，倒着放是放不回圆饼的。伪逆说：能倒的方向倒回去，压没了的方向<b>不瞎猜，填 0</b>。<br>画面里整条蓝线都是正确答案，伪逆挑的是离原点最近、最"省事"的那个。',
        one: '伪逆 = 只把非零奇异值取倒数，给出最短的最小二乘解。', next: '还有一类问题右边全是 0，解法和前面一样吗？',
        ex: { q: $`\(\mathbf A=\begin{bmatrix}1&2\end{bmatrix},\ b=5\)。求 \(\mathbf A^{+}b\)。`, s: [$`\(\sigma_1=\|(1,2)\|=\sqrt5,\ \ \mathbf v_1=(1,2)/\sqrt5,\ \ u_1=1\)`, $`\(\mathbf A^{+}=\mathbf v_1\,\tfrac1{\sqrt5}\,u_1=\tfrac15(1,2)^{\top}\)`, $`\(\mathbf A^{+}b=(1,2)\)，验证：\(1+2\cdot2=5\)`], a: $`\((1,2)\)，它垂直于核的方向 \((2,-1)\)` },
        scene: '2d', view: { x: [-2.5, 5.5], y: [-1.6, 4.4] },
        knobs: [{ k: 'u', label: '沿核方向走', min: -1.5, max: 1.5, step: .05, val: .9 }, { k: 'b', label: $`\(b\)`, min: 1, max: 6, step: .5, val: 5 }],
        draw(g, s) { const m = scale([1, 2], s.b / 5), x = add(m, scale([2, -1], s.u)); s.p = x; s.m = m; g.grid(1); g.axes({ xl: 'x', yl: 'y' }); g.clip(() => { g.line(...add(m, [-10, 5]), ...add(m, [10, -5]), { c: 'blue', w: 4 }); g.line(-10, 5, 10, -5, { c: 'gray', dash: true }); }); g.text(-1.7, .85, '核：x + 2y = 0', { c: 'mut', fs: 13, dy: -4 }); g.circle(0, 0, norm(m), { c: 'gold', dash: true, w: 1.5 }); g.arrow(0, 0, ...m, { c: 'red', w: 4 }); g.dot(...m, { r: 7, c: 'red', label: 'A⁺b（最短）', dx: -38, dy: -14 }); g.arrow(0, 0, ...x, { c: 'purple', w: 2.5 }); g.dot(...x, { r: 6, c: 'purple', label: '另一个解', dx: 34, dy: -12 }); },
        info: s => s.p ? `另一个解 (${fmt(s.p[0])}, ${fmt(s.p[1])})：x + 2y = ${fmt(s.p[0] + 2 * s.p[1])}，长度 ${fmt(norm(s.p))}<br>伪逆解 (${fmt(s.m[0])}, ${fmt(s.m[1])})：长度 <b>${fmt(norm(s.m))}</b>` : ''
      },
      {
        sec: 'C 最小二乘', title: '齐次最小二乘：右边全是 0 怎么解',
        why: ['标定和八点算法得到的方程都是 Ax = 0，右边没有数。', '知道约束该怎么加，一步 SVD 就能拿到答案。', '日常：问"往哪个方向走最平"，不问走多远，只问方向｜这门课里：第 5、8、9 章的 Matlab 代码都有同一句：取 V 的最后一列'],
        g: { q: $`有噪声时 \(\mathbf A\mathbf x=\mathbf 0\) 没有精确的非零解。直接最小化 \(\|\mathbf A\mathbf x\|\)，不加任何约束，会得到什么？`, o: ['最好的近似解', '没有解，求解器会报错', '毫无用处的零向量'], a: 2, why: $`\(\mathbf x=\mathbf 0\) 时 \(\|\mathbf A\mathbf x\|=0\)，已经最小了，但它什么也没告诉我们。所以要固定 \(\|\mathbf x\|=1\)。` },
        q: '右边全是 0 的方程组 Ax = 0，有噪声时该怎么解？',
        body: $`问题改成 \[\min_{\mathbf x}\|\mathbf A\mathbf x\|^2\quad\text{满足}\quad\|\mathbf x\|=1\]答案：\(\mathbf A^{\top}\mathbf A\) <b>最小特征值</b>对应的单位特征向量，也就是 SVD 里 \(\mathbf V\) 的<b>最后一列</b> \(\mathbf v_n\)；最小值正好是 \(\sigma_n^2\)。<br>画面：单位圆上每个方向的颜色表示 \(\|\mathbf A\mathbf x\|\)。转动 \(\mathbf x\)，找到最小的方向，和虚线 \(\mathbf v_n\) 比一比。`,
        bodyS: '在一个椭圆形的山谷里原地转身，每个方向都有各自的坡度。问题不是"走多远"，而是"<b>朝哪边最平</b>"。<br>SVD 已经把方向按陡峭程度排好了队，排在最后的那个就是最平的。转动箭头验证一下。',
        one: $`\(\min\|\mathbf A\mathbf x\|\)、\(\|\mathbf x\|=1\) 的解 = 最小奇异值对应的右奇异向量。`, next: '工具齐了一大半。最后把常见的变换矩阵分分类。',
        hard: $`把 \(\mathbf x\) 用 \(\mathbf V\) 的列展开：\(\mathbf x=\sum_i c_i\mathbf v_i\)，单位长度意味着 \(\sum c_i^2=1\)。则\[\|\mathbf A\mathbf x\|^2=\Big\|\sum_i c_i\sigma_i\mathbf u_i\Big\|^2=\sum_i\sigma_i^2c_i^2\ \ge\ \sigma_n^2\sum_i c_i^2=\sigma_n^2\]只有把全部份额给最小的 \(\sigma_n\)（\(c_n=\pm1\)）时取等号，所以 \(\mathbf x=\pm\mathbf v_n\)。`,
        ex: { q: $`\(\mathbf A=\begin{bmatrix}1&-1\\1&-1\\1&1\end{bmatrix}\)，求单位向量 \(\mathbf x\) 使 \(\|\mathbf A\mathbf x\|\) 最小。`, s: [$`\(\mathbf A^{\top}\mathbf A=\begin{bmatrix}3&-1\\-1&3\end{bmatrix}\)，特征值 \(4,\,2\)`, $`最小特征值 2：\(\begin{bmatrix}1&-1\\-1&1\end{bmatrix}\mathbf x=\mathbf 0\Rightarrow\mathbf x=\tfrac1{\sqrt2}(1,1)\)`], a: $`\(\mathbf x=\pm\tfrac1{\sqrt2}(1,1)\)，最小值 \(\|\mathbf A\mathbf x\|=\sqrt2\)` },
        scene: '2d', view: { x: [-2.2, 2.2], y: [-1.8, 1.8] },
        knobs: [{ k: 'th', label: $`\(\mathbf x\) 的方向`, min: 0, max: 180, step: 1, val: 110, fmt: v => v + '°' }],
        init(s) { s.A = [[1, -1], [1, -1], [1, 1]]; s.sv = svd(s.A); },
        draw(g, s) { const f = a => norm(mul(s.A, [Math.cos(a), Math.sin(a)])), cm = g.cmap('heat'), n = 72; range(n, i => { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, k = (f(a) - s.sv.S[1]) / (s.sv.S[0] - s.sv.S[1]); g.path([[Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)]], { c: cm(.15 + .85 * clamp(k, 0, 1)), w: 14 }); }); const v = s.sv.V.map(r => r[1]); if (!s.locked) { g.line(...scale(v, -1.45), ...scale(v, 1.45), { c: 'green', dash: true, w: 2.5 }); g.text(...scale(v, 1.6), 'v_n', { c: 'green', bold: 1, fs: 16 }); } const a = rad(s.th), x = [Math.cos(a), Math.sin(a)]; s.v = f(a); g.arrow(0, 0, ...x, { c: 'blue', w: 5, label: 'x' }); g.text(1.55, -1.5, '颜色深 = ‖A x‖ 大', { fs: 13, c: 'mut' }); },
        info: s => s.v == null ? '' : `‖A x‖ = <b>${fmt(s.v, 3)}</b>　能达到的最小值 σ₂ = ${fmt(s.sv.S[1], 3)}　最大值 σ₁ = ${fmt(s.sv.S[0], 3)}`
      },
      {
        sec: 'D 矩阵群', title: '矩阵群：能连着做，也能倒着做',
        why: ['相机连续运动，就是变换一个接一个地乘。', '"群"保证：乘完还是同一类，而且总能撤销。', '日常：魔方的转法，连着转还是一种转法，每一步都能倒回去｜工程里：优化旋转时必须留在这个集合里，否则物体会变形'],
        q: '旋转、镜像、拉伸这些矩阵，怎么分类？',
        body: $`<b>群</b>：带一种运算的集合，满足①封闭 ②结合律 ③有单位元 ④每个元素有逆。\(n\times n\) 矩阵的乘法群：<table><tr><th>群</th><th>条件</th><th>保持什么</th></tr><tr><td>\(GL(n)\)</td><td>可逆</td><td>直线仍是直线</td></tr><tr><td>\(SL(n)\)</td><td>\(\det=1\)</td><td>面积 / 体积</td></tr><tr><td>\(O(n)\)</td><td>\(\mathbf R^{\top}\mathbf R=\mathbf I\)</td><td>长度、角度</td></tr><tr><td>\(SO(n)\)</td><td>\(\mathbf R^{\top}\mathbf R=\mathbf I,\ \det=1\)</td><td>长度、角度、左右手</td></tr></table>字母含义：GL 一般线性群（general linear），SL 特殊线性群，O 正交群（orthogonal），SO 特殊正交群。<br>包含关系：\(SO(n)\subset O(n)\subset GL(n)\)，\(SO(n)=O(n)\cap SL(n)\)。`,
        bodyS: '四个俱乐部，门槛越来越高：<br><b>GL</b>：只要没被拍扁就能进；<b>SL</b>：面积不许变；<b>O</b>：形状大小都不许变，但可以照镜子；<b>SO</b>：连镜子也不许照，只能转。<br>切换矩阵，看小旗子变成什么样，亮起的圈就是它能进的俱乐部。',
        one: $`\(SO(n)\)：不变形、不翻面的线性变换，也就是纯旋转。`, next: '这些都固定了原点。加上平移之后呢？',
        ex: { q: $`证明 \(O(n)\) 对乘法封闭，且含逆元。`, s: [$`取 \(\mathbf R_1,\mathbf R_2\in O(n)\)：\((\mathbf R_1\mathbf R_2)^{\top}(\mathbf R_1\mathbf R_2)=\mathbf R_2^{\top}\mathbf R_1^{\top}\mathbf R_1\mathbf R_2=\mathbf R_2^{\top}\mathbf R_2=\mathbf I\)`, $`逆元是 \(\mathbf R^{\top}\)：\((\mathbf R^{\top})^{\top}\mathbf R^{\top}=\mathbf R\mathbf R^{\top}=\mathbf I\)，它也在 \(O(n)\) 里`], a: '封闭且有逆；单位矩阵显然满足条件，结合律来自矩阵乘法，所以是群' },
        scene: '2d', view: { x: [0, 10], y: [0, 7.8] },
        knobs: [{ type: 'chips', k: 'm', label: '矩阵', opts: [['SO', '旋转'], ['O', '镜像'], ['SL', '剪切'], ['GL', '拉伸'], ['X', '压扁']], val: 'SO' }],
        draw(g, s, t) {
          const M = { SO: rot2(.7), O: mul(rot2(.7), [[-1, 0], [0, 1]]), SL: [[1, .8], [0, 1]], GL: [[1.5, .2], [-.3, 1.2]], X: [[1, .5], [.6, .3]] }[s.m], k = seg(t % 6, .4, 1.8), A = [lerp([1, 0], M[0], k), lerp([0, 1], M[1], k)]; s.M = M; const c = [2.5, 4], q = p => add(c, scale(p, 1.35)); g.poly(FLAG.map(q), { c: 'gray', dash: true, w: 1.5 }); g.poly(FLAG.map(p => q(mul(A, p))), { fill: 'blue', fa: .3, c: 'blue', w: 3 }); g.dot(...c, { r: 4 }); g.text(2.5, .9, '虚线 = 原来，蓝色 = 变换后', { c: 'mut', fs: 13 });
          const d = det(M), orth = norm(sub(mul(tr(M), M), LA.I(2))) < 1e-9, inGL = Math.abs(d) > 1e-9, inSL = Math.abs(d - 1) < 1e-9; s.f = { d, orth, inGL, inSL }; g.rect(5.2, .7, 4.7, 6.5, { c: inGL ? 'green' : 'line', fill: 'green', fa: inGL ? .1 : 0, w: 3, r: 18 }); g.text(5.45, 6.85, 'GL：可逆', { align: 'left', bold: 1, bg: false }); g.ellipse(6.75, 3.6, 1.3, 2.3, 0, { c: orth ? 'green' : 'line', fill: 'green', fa: orth ? .14 : 0, w: 3 }); g.ellipse(8.35, 3.6, 1.3, 2.3, 0, { c: inSL ? 'green' : 'line', fill: 'green', fa: inSL ? .14 : 0, w: 3 }); g.text(6.35, 4.7, 'O', { bold: 1, fs: 20, bg: false }); g.text(8.75, 4.7, 'SL', { bold: 1, fs: 20, bg: false }); g.text(7.55, 3.6, 'SO', { bold: 1, fs: 18, bg: false, c: orth && inSL ? 'green' : 'mut' });
          const pos = { SO: [7.55, 3], O: [6.2, 3.4], SL: [8.9, 3.4], GL: [9.2, 1.2], X: [4.75, 1.4] }[s.m]; g.dot(...pos, { r: 9, c: s.m === 'X' ? 'red' : 'green' });
        },
        info: s => s.f ? $`\(\mathbf A=` + LA.tex(s.M) + $`\)　行列式 ${fmt(s.f.d)}，\(\mathbf A^{\top}\mathbf A=\mathbf I\)：${s.f.orth ? '<span class="ok">是</span>' : '<span class="no">否</span>'}` : ''
      },
      {
        sec: 'D 矩阵群', title: '加上平移：仿射群、E(n) 与 SE(n)',
        why: ['相机既会转也会走，光有旋转不够。', '多写一个 1，平移也能用矩阵乘法完成。', '日常：把纸上的贴画又转又挪，但不撕不折，就是 SE(2)｜这门课里：相机运动 g = (R, T) 就是 SE(3) 的元素'],
        q: '平移不是线性变换，怎么也装进矩阵？',
        body: $`把点写成 \((x,y,1)\)（<b>齐次坐标</b>），平移就成了矩阵的最后一列：\[\begin{bmatrix}\mathbf A&\mathbf b\\\mathbf 0^{\top}&1\end{bmatrix}\begin{bmatrix}\mathbf x\\1\end{bmatrix}=\begin{bmatrix}\mathbf A\mathbf x+\mathbf b\\1\end{bmatrix}\]按左上角的块分类：<ul><li>\(\mathbf A\in GL(n)\)：<b>仿射群</b> \(A(n)\)，平行线仍平行；</li><li>\(\mathbf R\in O(n)\)：<b>欧氏群</b> \(E(n)\)，距离不变；</li><li>\(\mathbf R\in SO(n)\)：<b>特殊欧氏群</b> \(SE(n)\)，距离和左右手都不变，这就是<b>刚体运动</b>。</li></ul>\(SE(n)\subset E(n)\subset A(n)\subset GL(n+1)\)。`,
        bodyS: '一张贴画放在桌上：<br>• 只能<b>推和转</b>：SE（刚体运动）<br>• 还允许<b>翻过来</b>贴：E<br>• 连<b>拉长、压斜</b>都行：仿射<br>相机在空中飞，只能推和转，所以它的运动永远属于第一种。',
        one: '刚体运动 = SE(n)：旋转 + 平移，写成多一维的矩阵。', next: '相机真的动起来，这些矩阵随时间怎么变？下一章：运动的场景。',
        mis: '(R, T) 相乘就是各自相乘、各自相加——平移也会被前一个旋转带着转：(R₂,T₂)(R₁,T₁) = (R₂R₁, R₂T₁+T₂)。',
        scene: '2d', view: { x: [-3.6, 4.4], y: [-2.6, 3.6] },
        knobs: [{ type: 'chips', k: 'm', label: '类型', opts: [['SE', 'SE(2) 刚体'], ['E', 'E(2) 可翻面'], ['A', '仿射']], val: 'SE' }, { k: 'th', label: '转角', min: -180, max: 180, step: 1, val: 40, fmt: v => v + '°' }, { k: 'tx', label: '平移 x', min: -2, max: 3, step: .1, val: 1.8 }],
        draw(g, s) { const R = rot2(rad(s.th)), A = s.m === 'SE' ? R : s.m === 'E' ? mul(R, [[-1, 0], [0, 1]]) : mul(R, [[1.4, .5], [0, .8]]), b = [s.tx, .8]; s.G = [[...A[0], b[0]], [...A[1], b[1]], [0, 0, 1]]; g.grid(1); g.axes({ xl: 'x', yl: 'y' }); g.poly(FLAG, { c: 'gray', dash: true, w: 2 }); g.poly(FLAG.map(p => add(mul(A, p), b)), { fill: 'blue', fa: .25, c: 'blue', w: 3 }); g.arrow(0, 0, ...b, { c: 'teal', w: 3, label: 'b', lk: .5 }); const c = FLAG.map(p => add(mul(A, p), b)); g.line(...FLAG[0], ...FLAG[1], { c: 'red', w: 4, a: .5 }); g.line(...c[0], ...c[1], { c: 'red', w: 4 }); s.len = norm(sub(c[0], c[1])); },
        info: s => s.G ? $`\(` + LA.tex(s.G) + $`\)　红边长度：2 → <b class="${Math.abs(s.len - 2) < 1e-6 ? 'ok' : 'no'}">${fmt(s.len)}</b>` : ''
      }
    ],
    quiz: [
      { q: $`3×5 的矩阵奇异值是 \((7,\,2,\,0)\)。它的核是几维？`, o: ['3 维', '1 维', '2 维', '0 维'], a: 0, e: $`秩 = 非零奇异值个数 = 2，核的维数 = 列数 − 秩 = 5 − 2 = 3。别忘了列数是 5。` },
      { q: $`解 \(\min\|\mathbf A\mathbf x\|\) 且 \(\|\mathbf x\|=1\)，Matlab 里 <code>[U,S,V]=svd(A)</code> 之后取哪一个？`, o: ['U 的第一列', 'V 的第一列', 'V 的最后一列', 'S 的最后一个元素'], a: 2, e: '奇异值从大到小排，最后一列对应最小的奇异值。注意 Matlab 返回的是 V 而不是 Vᵀ，所以取列。' },
      { q: $`矩阵 \(\begin{bmatrix}1&3\\0&1\end{bmatrix}\) 属于哪个群？`, o: ['SO(2)', 'O(2) 但不是 SO(2)', '不属于任何一个', 'SL(2) 但不是 O(2)'], a: 3, e: '行列式是 1，所以在 SL(2) 里；两列不垂直，长度也不都是 1，所以不正交。这是剪切。' },
      { q: '最小二乘的几何含义是？', o: ['把 b 垂直投影到 A 的像上', '把 b 垂直投影到 A 的核上', '把 A 的每一列都投影到 b 上', '让每一条方程的残差都变成 0'], a: 0, e: $`\(\mathbf A\mathbf x\) 只能待在像里，离 \(\mathbf b\) 最近的是垂足，残差与每一列垂直，这就是正规方程。` },
      { q: $`对任意 \(\mathbf A\)，下面哪一句总是成立？`, o: ['A 的特征值都是实数', 'AᵀA 的特征值都 ≥ 0', 'A 的奇异值就等于它的特征值', 'AᵀA 一定可逆'], a: 1, e: $`\(\mathbf x^{\top}\mathbf A^{\top}\mathbf A\mathbf x=\|\mathbf A\mathbf x\|^2\ge0\)，所以半正定。\(\mathbf A\) 列不满秩时 \(\mathbf A^{\top}\mathbf A\) 不可逆。` },
      { q: $`在 \(SE(3)\) 里，先做 \((\mathbf R_1,\mathbf T_1)\) 再做 \((\mathbf R_2,\mathbf T_2)\)，总平移是？`, o: [$`\(\mathbf T_1+\mathbf T_2\)`, $`\(\mathbf R_2\mathbf T_1+\mathbf T_2\)`, $`\(\mathbf R_1\mathbf T_2+\mathbf T_1\)`, $`\(\mathbf R_2\mathbf R_1\mathbf T_1\)`], a: 1, e: $`\(\mathbf R_2(\mathbf R_1\mathbf x+\mathbf T_1)+\mathbf T_2=\mathbf R_2\mathbf R_1\mathbf x+\mathbf R_2\mathbf T_1+\mathbf T_2\)。` }
    ],
    drills: [
      { en: $`Compute the singular values of \(\mathbf A=\begin{bmatrix}3&0\\4&5\end{bmatrix}\), as well as \(\mathbf v_1,\mathbf u_1\).`, q: $`求 \(\mathbf A=\begin{bmatrix}3&0\\4&5\end{bmatrix}\) 的奇异值，以及 \(\mathbf v_1,\mathbf u_1\)。`, s: [$`\(\mathbf A^{\top}\mathbf A=\begin{bmatrix}25&20\\20&25\end{bmatrix}\)，特征值 \(25\pm20=45,\,5\)`, $`\(\sigma_1=\sqrt{45}=3\sqrt5\approx6.71,\ \sigma_2=\sqrt5\approx2.24\)；检查：\(\sigma_1\sigma_2=15=|\det\mathbf A|\)`, $`\(\mathbf v_1=\tfrac1{\sqrt2}(1,1)\)，\(\mathbf A\mathbf v_1=\tfrac1{\sqrt2}(3,9)\)`, $`除以 \(3\sqrt5\)：\(\mathbf u_1=\tfrac1{\sqrt{10}}(1,3)\)`], a: $`\(\sigma=(3\sqrt5,\sqrt5)\)，\(\mathbf v_1=\tfrac1{\sqrt2}(1,1)\)，\(\mathbf u_1=\tfrac1{\sqrt{10}}(1,3)\)` },
      { en: $`Fit \(y=ax+b\) to the points (0,1), (1,1), (2,3), (3,4).`, q: $`用 \(y=ax+b\) 拟合 (0,1)、(1,1)、(2,3)、(3,4)。`, s: [$`\(\mathbf A^{\top}\mathbf A=\begin{bmatrix}14&6\\6&4\end{bmatrix}\)（\(\sum x^2=14,\ \sum x=6,\ n=4\)）`, $`\(\mathbf A^{\top}\mathbf b=(0+1+6+12,\ 1+1+3+4)=(19,9)\)`, $`行列式 \(56-36=20\)：\(a=(4\cdot19-6\cdot9)/20=1.1\)，\(b=(14\cdot9-6\cdot19)/20=0.6\)`], a: $`\(y=1.1x+0.6\)` },
      { en: $`Show that if \(\mathbf R\in O(n)\), then for every \(\mathbf A\) the matrices \(\mathbf R\mathbf A\) and \(\mathbf A\) have the same singular values.`, q: $`证明：若 \(\mathbf R\in O(n)\)，则对任意 \(\mathbf A\)，\(\mathbf R\mathbf A\) 和 \(\mathbf A\) 的奇异值相同。`, s: [$`\((\mathbf R\mathbf A)^{\top}(\mathbf R\mathbf A)=\mathbf A^{\top}\mathbf R^{\top}\mathbf R\mathbf A=\mathbf A^{\top}\mathbf A\)`, '两者的 AᵀA 完全一样，特征值相同，开方后奇异值相同'], a: $`得证。第 7 章会用它说明本质矩阵 \(\hat{\mathbf T}\mathbf R\) 的奇异值只和 \(\mathbf T\) 有关` },
      { en: $`\(\mathbf A=\begin{bmatrix}1&2\\2&4\end{bmatrix}\). Compute the pseudoinverse \(\mathbf A^{+}\).`, q: $`\(\mathbf A=\begin{bmatrix}1&2\\2&4\end{bmatrix}\)。求伪逆 \(\mathbf A^{+}\)。`, s: [$`秩 1：\(\mathbf A=\begin{bmatrix}1\\2\end{bmatrix}\begin{bmatrix}1&2\end{bmatrix}\)，两个因子的长度都是 \(\sqrt5\)，所以 \(\sigma_1=5\)，\(\mathbf u_1=\mathbf v_1=\tfrac1{\sqrt5}(1,2)\)`, $`\(\mathbf A^{+}=\tfrac1{\sigma_1}\mathbf v_1\mathbf u_1^{\top}=\tfrac1{25}\begin{bmatrix}1&2\\2&4\end{bmatrix}\)`], a: $`\(\mathbf A^{+}=\begin{bmatrix}0.04&0.08\\0.08&0.16\end{bmatrix}\)，普通的逆不存在` }
    ],
    summary: [
      { t: '特征分解', d: '对称矩阵：正交的主轴 + 实特征值', f: '\\mathbf S=\\mathbf V\\boldsymbol\\Lambda\\mathbf V^{\\top}' },
      { t: 'SVD', d: '任何矩阵 = 正交 × 伸缩 × 正交', f: '\\mathbf A=\\mathbf U\\boldsymbol\\Sigma\\mathbf V^{\\top},\\ \\sigma_i=\\sqrt{\\lambda_i(\\mathbf A^{\\top}\\mathbf A)}' },
      { t: '读 SVD', d: '非零奇异值数 = 秩；V 的后几列 = 核', f: '\\mathbf A_k=\\sum_{i\\le k}\\sigma_i\\mathbf u_i\\mathbf v_i^{\\top}' },
      { t: '最小二乘', d: '残差垂直于像；伪逆给最短解', f: '\\mathbf A^{\\top}\\mathbf A\\mathbf x=\\mathbf A^{\\top}\\mathbf b' },
      { t: '齐次最小二乘', d: '单位长度约束下，取 V 的最后一列', f: '\\min_{\\|\\mathbf x\\|=1}\\|\\mathbf A\\mathbf x\\|=\\sigma_n' },
      { t: '矩阵群', d: 'SO ⊂ O ⊂ GL；SE ⊂ E ⊂ 仿射', f: '\\begin{bmatrix}\\mathbf R&\\mathbf T\\\\\\mathbf 0^{\\top}&1\\end{bmatrix}\\in SE(3)' }
    ],
    read: [
      { b: 'm', s: '附录 A.2、A.7', t: '矩阵群和 SVD 的推导与几何意义。' },
      { b: 'h', s: '附录 5', t: '用 SVD 解各种最小二乘问题。' }
    ]
  });
})();
