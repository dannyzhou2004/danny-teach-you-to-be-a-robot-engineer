/* IN2228 第 8 章：八点算法（线性方程、零空间、投影到本质空间、四解与正深度、归一化、Matlab、RANSAC） */
(function () {
  const $ = String.raw, L = LIB_in2228, { mul, add, sub, scale, norm, det, dot, cross, unit, hat, svd, T: tr, fmt, seg, clamp, range, lerp, rad, mean, invT, pt, I } = LA, PI = Math.PI, ZERO = [0, 0, 0];
  const Kp = [[500, 0, 320], [0, 500, 240], [0, 0, 1]], pix = (x, K = Kp) => L.dh(mul(K, L.h(x)));
  /* 随机场景：相机 1 坐标里的点；g=(Rm,Tm)；noise 用像素（焦距 500） */
  const gen = (n, seed, noise = 0, o = {}) => { const r = LA.rng(seed), Rm = o.R || mul(LA.roty(-.18), LA.rotx(.05)), Tm = scale(unit(o.T || [-1, .1, -.25]), o.b == null ? 1 : o.b), X = [], a = [], b = []; let q = 0; while (X.length < n && q++ < 4000) { const z = 3.2 + r() * 3, x = [(r() - .5) * 1.05, (r() - .5) * .8], P = scale(L.h(x), z), Q = add(mul(Rm, P), Tm), y = L.dh(Q); if (Q[2] < .5 || Math.abs(y[0]) > .62 || Math.abs(y[1]) > .5) continue; const e = noise / 500; X.push(P); a.push([x[0] + r.n(0, e), x[1] + r.n(0, e)]); b.push([y[0] + r.n(0, e), y[1] + r.n(0, e)]); } return { X, a, b, R: Rm, T: Tm, E: mul(hat(unit(Tm)), Rm) }; };
  const two = (g, y, o = {}) => [L.img(g, 2.35, y, 2.25, o.H || 1.8, { hx: .62, title: o.a || '图 1', c: 'blue' }), L.img(g, 7.65, y, 2.25, o.H || 1.8, { hx: .62, title: o.b || '图 2', c: 'orange' })];
  /* 手算例题的 8 对点 */
  const HA = [[0, 0], [-1, 0], [-1, 0], [0, 0], [0, 1], [-1, 1], [-1, 1], [0, 2]], HB = [[1, 0], [0, 0], [1, 0], [2, 0], [1, 1], [0, 1], [1, 1], [1, 2]], HC = L.chi(HA, HB);
  const CODE = ['[p1,N1] = normalize(x1);   % 平移、缩放', '[p2,N2] = normalize(x2);', 'for j = 1:n', "  chi(j,:) = kron(p1(:,j), p2(:,j))';", 'end', '[~,~,V] = svd(chi);', 'F = reshape(V(:,9), 3, 3);', '[U,S,V] = svd(F);', 'S(3,3) = 0;                % 秩 2', "F = N2' * U*S*V' * N1;     % 换回像素"];

  RCI.chapter(8, {
    title: '八点算法', en: 'The Eight-Point Algorithm',
    intro: { need: '第 2 章的 SVD 和齐次最小二乘；第 7 章的对极约束与本质矩阵。', goals: ['把一对对应点写成 9 个数的一行方程', '用 8 对点手算出一个本质矩阵', '把有噪声的估计投影回本质空间，并说出为什么要投影', '从 E 拆出全部候选的 (R, T)，用正深度选出正确的一组', '解释归一化为什么必不可少，写出算法的 Matlab 步骤'] },
    steps: [
      {
        sec: 'A 线性方程', title: '把约束摊平成一行',
        q: $`\(\mathbf x_2^{\top}\mathbf E\mathbf x_1=0\) 里，未知数 E 夹在两个向量中间，怎么解？`,
        why: ['上一章：每对点给一条方程，但 E 被夹在中间，看不出是线性的。', '把 E 的 9 个元素排成一列，方程就变成熟悉的"行 × 列 = 0"。', '日常：把一张 3×3 的菜单和点菜数量相乘求总价，先摊成一长条再逐项相乘｜考试：写出某对点对应的那一行，是送分题'],
        body: $`展开 \(\mathbf x_2^{\top}\mathbf E\mathbf x_1=\sum_{i,j}(x_2)_i\,E_{ij}\,(x_1)_j\)：它对 9 个未知数 \(E_{ij}\) 是<b>线性</b>的，系数就是乘积 \((x_2)_i(x_1)_j\)。<br>把 \(\mathbf E\) 按<b>列</b>堆成一条：\(\mathbf E^s=(e_{11},e_{21},e_{31},e_{12},e_{22},\dots,e_{33})^{\top}\)，系数也按同样顺序排：\[\mathbf a=\mathbf x_1\otimes\mathbf x_2=\begin{bmatrix}x_1\mathbf x_2\\y_1\mathbf x_2\\z_1\mathbf x_2\end{bmatrix}\in\mathbb R^9,\qquad \mathbf a^{\top}\mathbf E^s=0\]\(\otimes\) 叫 Kronecker 积：拿 \(\mathbf x_1\) 的每个数去乘整个 \(\mathbf x_2\)。`,
        bodyS: '一张 3×3 的格子，每格里有一个未知数和一个已知的价格，总和必须是 0。把三列格子<b>首尾相接</b>排成一条长龙，就是一条普通的方程。<br>画面里先算出 9 个价格，再看它们滑下来排成一行。改变两个点的位置，价格跟着变。',
        one: $`每对点给一行：\((\mathbf x_1\otimes\mathbf x_2)^{\top}\mathbf E^s=0\)。`, next: '一行方程有 9 个未知数。要多少行才够？',
        ex: { q: $`\(\mathbf x_1=(1,2,1),\ \mathbf x_2=(3,1,1)\)。写出这一行。`, s: [$`\(1\cdot(3,1,1)=(3,1,1)\)`, $`\(2\cdot(3,1,1)=(6,2,2)\)`, $`\(1\cdot(3,1,1)=(3,1,1)\)`], a: $`\(\mathbf a=(3,1,1,\ 6,2,2,\ 3,1,1)\)` },
        mis: '按行堆叠 E 却按列排系数。两边的顺序必须一致；Matlab 的 reshape 是按列的，所以这里也按列。',
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ k: 'x1', label: 'x₁ 的横坐标', min: -1, max: 1, step: .1, val: .5 }, { k: 'y1', label: 'x₁ 的纵坐标', min: -1, max: 1, step: .1, val: -.4 }, { k: 'x2', label: 'x₂ 的横坐标', min: -1, max: 1, step: .1, val: -.2 }],
        draw(g, s, t) { const a = [s.x1, s.y1, 1], b = [s.x2, .6, 1], k = seg(t, 1.4, 3), W = 1.25, H = .72, col = ['blue', 'green', 'purple'], N = ['x₁', 'y₁', '1']; g.text(5.2, 7.2, 'x₁ᵀ（横着写）', { c: 'blue', bold: 1 }); g.text(1.7, 5.05, 'x₂', { c: 'orange', bold: 1 }); a.forEach((v, j) => g.box(3.9 + j * W, 6.6, W * .92, H * .9, fmt(v, 1), { c: col[j], w: 2.5 })); b.forEach((v, i) => g.box(2.5, 5.75 - i * H, W * .9, H * .9, fmt(v, 1), { c: 'orange', w: 2.5 })); range(3, j => range(3, i => { const n = j * 3 + i, p = [3.9 + j * W, 5.75 - i * H], q = [.9 + n * 1.03, 2.1]; g.box(...p, W * .92, H * .9, fmt(a[j] * b[i]), { c: 'line', fill: 'panel', a: .5 }); const r = lerp(p, q, k); if (k > 0) g.box(...r, lerp(W * .92, .95, k), H * .9, fmt(a[j] * b[i]), { c: col[j], w: 2.5 }); if (k > .98) g.text(...q, 'e' + (i + 1) + (j + 1), { dy: 34, c: col[j], bold: 1, fs: 14 }); })); if (k > .98) { g.text(5, 3, '按列排成一行：a = x₁ ⊗ x₂', { bold: 1, fs: 15 }); g.text(5, .75, '上面 9 个数，与下面 9 个未知数逐项相乘再相加 = 0', { c: 'mut', fs: 14 }); } void N; }
      },
      {
        sec: 'A 线性方程', title: '叠起来：需要几行才够',
        q: 'E 有 9 个元素，要几对点？',
        g: { q: '只给 7 对位置一般、没有噪声的点，直接解这个线性方程组，会怎样？', o: ['仍然只有一个解，只是抗噪声能力差一些', '满足方程的 E 不止一个方向，定不下来', '只剩全零解，连一个可用的 E 也没有'], a: 1, why: '7 条方程、9 个未知数，核是 2 维：两个解任意组合仍满足方程。除掉整体倍数还剩 1 个自由参数，线性方法定不下来，要靠额外条件（如 det E = 0）。' },
        body: $`\(n\) 对点叠成 \(n\times9\) 的矩阵 \(\boldsymbol\chi\)：\[\boldsymbol\chi\,\mathbf E^s=\mathbf 0,\qquad \boldsymbol\chi=(\mathbf a^1,\mathbf a^2,\dots,\mathbf a^n)^{\top}\]秩为 8 时核正好 1 维，\(\mathbf E\) 定到只差一个倍数。所以至少要 <b>8 对</b>点，而且位置要"一般"（不能都在一个平面上，第 9 章细讲）。这个倍数正是第 7 章说的"\(\mathbf E\) 只定到差一个倍数"。<br>拖动点数：右边是现算的奇异值，第 9 个一直为 0；到 8 对点时，前 8 个都站起来了。`,
        bodyS: '九个人站一圈，每条线索能确定一个人和其他人的关系。八条线索之后，所有人的<b>相对位置</b>都定了，只剩"整圈一起放大缩小"没人管。这已经够用。<br>拖动点数，看右边的柱子一根根立起来，第九根永远是 0。',
        one: $`\(\boldsymbol\chi\mathbf E^s=\mathbf 0\)，8 对一般位置的点 ⇒ 核 1 维。`, next: '真的拿 8 对点，用手算一遍。',
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ k: 'n', label: '对应点对数', min: 1, max: 12, step: 1, val: 5, fmt: v => v }],
        init(s) { s.D = gen(12, 6, 0); s.C = L.chi(s.D.a.map(p => scale(p, 2)), s.D.b.map(p => scale(p, 2))); },
        draw(g, s) { const C = s.C.slice(0, s.n), rh = .5, cw = .48; g.text(2.6, 7.4, 'χ：每行一对点，9 列', { bold: 1 }); range(12, i => range(9, j => { const on = i < s.n; g.rect(.45 + j * cw, 6.7 - i * rh, cw * .94, rh * .9, on ? { fill: s.C[i][j] > 0 ? 'red' : 'blue', fa: clamp(Math.abs(s.C[i][j]) * .85, .06, .9), c: 'line', w: 1, r: 2 } : { c: 'line', w: .8, r: 2, a: .4 }); })); g.text(2.6, .75, '红 = 正　蓝 = 负　颜色深 = 数值大', { c: 'mut', fs: 13 }); const S = svd(C.concat(LA.zeros(Math.max(0, 9 - s.n), 9))).S, h = S.map(v => clamp((Math.log10(Math.max(v, 1e-9)) + 2.6) / 3.6, 0, 1)); s.S = S; s.rk = S.filter(v => v > 1e-9).length; g.text(7.4, 7.4, '9 个奇异值（对数高度）', { bold: 1 }); if (!s.locked) { g.bars(5.2, 1.3, 4.5, 5.2, h, { max: 1, c: i => i === 8 ? 'gray' : 'green', labels: range(9, i => String(i + 1)) }); g.text(9.45, 1.55, '0', { c: 'red', bold: 1 }); } },
        info: s => s.rk == null || s.locked ? '' : `秩 = <b>${s.rk}</b>，核的维数 = 9 − ${s.rk} = <b class="${s.rk === 8 ? 'ok' : 'no'}">${9 - s.rk}</b>　${s.rk === 8 ? '答案唯一（差一个倍数）' : '答案还有很多，方程不够'}`
      },
      {
        sec: 'A 线性方程', title: '手算：八对点推出 E',
        q: '8 行 9 列，用手怎么解出核？',
        body: $`相机往一侧平移、没有转动，拍到 8 对点（归一化坐标）。每行按 \((x_1x_2,\ x_1y_2,\ x_1,\ y_1x_2,\ y_1y_2,\ y_1,\ x_2,\ y_2,\ 1)\) 填好，未知数是 \(e_1\dots e_9\)（按列）。<br>画面一步步高亮用到的行。先挑 0 最多的行，未知数一个个归零，最后只剩 \(e_8=-e_6\)。取 \(e_6=1\) 并按列排回：\[\mathbf E=\begin{bmatrix}0&0&0\\0&0&-1\\0&1&0\end{bmatrix}=\hat{\mathbf T},\quad \mathbf T=(1,0,0),\ \mathbf R=\mathbf I\]正是"横着走一步"的本质矩阵。真实数据没有这么多 0，计算机用 SVD 求核。`,
        bodyS: '像做数独：先找最容易的格子填。只有两个数的那几行最先解开，填好以后，别的行也跟着变简单。<br>跟着高亮的行走一遍，右下角的 9 个格子一个个变成 0，最后剩下两个互为相反数的，就是答案。',
        one: '挑 0 多的行先消，核里剩下的那一维就是 E。', next: '有噪声时，解出来的 9 个数还是一个合法的本质矩阵吗？',
        ex: { q: '用表里的 8 行，推出 E。', s: [$`第 1、4 行：\(e_7+e_9=0,\ 2e_7+e_9=0\Rightarrow e_7=e_9=0\)`, $`第 2 行：\(-e_3+e_9=0\Rightarrow e_3=0\)；第 3 行：\(-e_1-e_3+e_7+e_9=0\Rightarrow e_1=0\)`, $`记 \(s=e_5+e_6+e_8\)。第 6 行：\(e_2=s\)；第 5 行：\(e_4=-s\)`, $`第 7 行：\(-e_2+e_4+s=-s=0\Rightarrow s=0\)，所以 \(e_2=e_4=0\)`, $`第 8 行：\(4e_5+2e_6+2e_8=0\)，代入 \(e_6+e_8=-e_5\)：\(2e_5=0\)，于是 \(e_8=-e_6\)`], a: $`\(\mathbf E^s\sim(0,0,0,0,0,1,0,-1,0)\)，按列排回得到 \(\hat{\mathbf T}\)，\(\mathbf T=(1,0,0)\)` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'button', label: '下一步', on: s => { s.k = (s.k + 1) % 7; s.man = 1; } }],
        init(s) { s.k = 0; s.Q = [[[], '8 对点，8 行方程', {}], [[0, 3], '第 1、4 行 ⇒ e₇ = e₉ = 0', { 6: 0, 8: 0 }], [[1, 2], '第 2 行 ⇒ e₃ = 0；第 3 行 ⇒ e₁ = 0', { 2: 0, 0: 0 }], [[5, 4], '记 s = e₅+e₆+e₈：e₂ = s，e₄ = −s', { 1: 's', 3: '−s' }], [[6], '第 7 行 ⇒ s = 0，所以 e₂ = e₄ = 0', { 1: 0, 3: 0 }], [[7], '第 8 行 ⇒ e₅ = 0，e₈ = −e₆', { 4: 0 }], [[], '取 e₆ = 1，按列排回 3×3', { 5: 1, 7: '−1' }]]; },
        draw(g, s, t) { if (!s.man) s.k = clamp(Math.floor(t / 1.5), 0, 6); const v = Array(9).fill('?'); range(s.k + 1, i => Object.entries(s.Q[i][2]).forEach(([a, b]) => { v[a] = b; })); const [hl, tx] = s.Q[s.k]; const rows = [['x₁', 'x₂', ...range(9, i => 'e' + '₁₂₃₄₅₆₇₈₉'[i])], ...HC.map((r, i) => [`(${HA[i].join(', ')})`.replace('-', '−'), `(${HB[i].join(', ')})`, ...r.map(x => String(x === 0 ? 0 : x).replace('-', '−'))])]; g.table(.2, 7.8, rows, { cw: [1.25, 1.1, ...Array(9).fill(.8)], rh: .5, head: 1, hl: (i, j) => i > 0 && hl.includes(i - 1) ? 'gold' : i > 0 && j > 1 && v[j - 2] === 0 ? 'gray' : null, tc: (i, j) => i > 0 && j > 1 && rows[i][j] === '0' ? 'mut' : 'ink' }); g.text(5, 2.85, tx, { bold: 1, fs: 16, c: 'red' }); g.table(1.15, 2.35, [v.map((_, i) => 'e' + '₁₂₃₄₅₆₇₈₉'[i]), v], { cw: .5, rh: .5, hl: (i, j) => i && v[j] !== '?' ? (v[j] === 0 ? 'gray' : 'green') : null }); g.text(3.4, .95, '目前知道的', { c: 'mut', fs: 13 }); const M = L.unstack(v); g.text(6.45, 1.35, 'E =', { bold: 1, fs: 16 }); g.table(7, 2.35, M, { cw: .8, rh: .62, fs: 15, hl: (i, j) => M[i][j] === 1 || M[i][j] === '−1' ? 'green' : null }); }
      },
      {
        sec: 'B 修正', title: '有噪声：把估计拉回合法的 E',
        why: ['有噪声时方程没有精确解，用 V 的最后一列得到的 3×3 矩阵一般不是本质矩阵。', '第 7 章：合法的 E，奇异值必须是 (σ, σ, 0)。把它"修"到最近的合法矩阵。', '日常：量了三角形三个角加起来 181°，要按规则改回 180°｜工程里：不修正的话，后面拆 R、T 会出错'],
        g: { q: '直接用八点解出来的矩阵（没修正）画极线，这些极线会怎样？', o: ['仍然精确交于一点', '不交于同一点', '全部变成互相平行'], a: 1, why: '交于一点等价于有非零的核，即秩为 2。噪声让第三个奇异值不等于 0，秩变成 3，极点就不存在了。' },
        q: '怎么找离它最近的本质矩阵？',
        body: $`记线性解排回的矩阵为 \(\mathbf F_0=\mathbf U\,\mathrm{diag}(\lambda_1,\lambda_2,\lambda_3)\,\mathbf V^{\top}\)。所有本质矩阵里，按 Frobenius 范数离它最近的是\[\mathbf E=\mathbf U\,\mathrm{diag}(\sigma,\sigma,0)\,\mathbf V^{\top},\qquad \sigma=\frac{\lambda_1+\lambda_2}2\]这一步叫<b>投影到本质空间</b>。\(\mathbf E\) 反正只差一个倍数，实际中直接写 \(\mathrm{diag}(1,1,0)\)。<br>切换"修正前 / 修正后"，看右边的放大图：灰线互相错开，修正后汇成一个极点。`,
        bodyS: '几个人合抬一张圆桌面，有人抬高有人抬低，桌面有点椭、有点翘。把它<b>按平、修圆</b>，动作尽量小，就是投影。<br>不修的话，本该从同一点散开的线会互相错开；修完，它们又都从一个点出来。',
        one: $`把奇异值改成 \((1,1,0)\)，就是最近的本质矩阵（差一个倍数）。`, mis: $`用了第 7 步的归一化（平移、缩放）之后直接改成 (1, 1, 0)。平移缩放过的坐标里解出的矩阵不是本质矩阵；要先还原回 \(\mathbf K^{-1}\mathbf x'\) 坐标，再把奇异值改成 (1, 1, 0)。`, next: '有了合法的 E，怎么拆出 R 和 T？',
        ex: { q: $`线性解的奇异值是 (2.2, 1.8, 0.1)。最近的本质矩阵奇异值是多少？改动有多大？`, s: [$`\(\sigma=(2.2+1.8)/2=2\)，第三个改成 0`, $`改动量 \(\sqrt{0.2^2+0.2^2+0.1^2}=0.3\)`], a: $`(2, 2, 0)，Frobenius 距离 0.3` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'm', label: '画哪个矩阵的极线', opts: [[0, '修正前'], [1, '修正后']], val: 0 }, { k: 'e', label: '像素噪声', min: 0, max: 4, step: .1, val: 3, unit: ' px' }],
        init(s) { s.mk = e => { const r = LA.rng(1), R = LA.roty(-.06), T = scale(unit([-.15, .05, -1]), 1.3), a = [], b = []; while (a.length < 9) { const z = 2.6 + r() * 5, x = [r() - .5, (r() - .5) * .55], Q = add(mul(R, scale(L.h(x), z)), T), y = L.dh(Q); if (Q[2] < .5) continue; a.push([x[0] + r.n(0, e), x[1] + r.n(0, e)]); b.push([y[0] + r.n(0, e), y[1] + r.n(0, e)]); } return { a, b }; }; },
        draw(g, s) { const key = String(s.e); if (s.key !== key) { s.key = key; const D = s.mk(s.e / 500); s.D = D; const r = L.eight(D.a, D.b); s.raw = scale(r.raw, 1 / r.sv[0]); s.sv = scale(r.sv, 1 / r.sv[0]); s.E = r.E; } const M = s.m ? s.E : s.raw, c = s.m ? 'green' : 'gray', e = L.dh(svd(M).U.map(r => r[2])), p = L.img(g, s.locked ? 7.45 : 2.9, 5.3, s.locked ? 2.35 : 2.75, 2.1, { hx: .62, title: s.locked ? '图 2 的匹配点' : '图 2 的极线', c: 'orange' }), q1 = s.locked ? L.img(g, 2.55, 5.3, 2.35, 2.1, { hx: .62, title: '图 1 的匹配点', c: 'blue' }) : null, z = s.locked ? null : L.img(g, 8, 5.3, 1.85, 2.1, { hx: .1, title: '红框处放大 ' + fmt(.62 / 2.75 / (.1 / 1.85), 0) + ' 倍', c: 'red' }); if (!s.locked) { const h = .1 * p.s, P = p(e); s.D.a.forEach(x => { const l = mul(M, L.h(x)); p.line(l, { c, w: 1.8 }); z.line([l[0], l[1], l[2] + l[0] * e[0] + l[1] * e[1]], { c, w: 2.5 }); }); g.rect(P[0] - h, P[1] - h, 2 * h, 2 * h, { c: 'red', w: 2, r: 0 }); if (s.m) { g.dot(...z([0, 0]), { r: 11, fill: 'none', ring: 'red', w: 3 }); g.text(...z([0, 0]), '极点 e₂', { c: 'red', bold: 1, dy: -26 }); } } s.D.b.forEach(x => p.dot(x, { r: 4, c: 'orange' })); if (q1) s.D.a.forEach(x => q1.dot(x, { r: 4, c: 'blue' })); const h = s.m ? [1, 1, 0] : s.sv; if (!s.locked) { g.text(1.1, 1.7, '奇异值', { bold: 1 }); g.bars(2, .6, 6, 1.7, h, { max: 1.15, c: i => ['blue', 'blue', 'red'][i], labels: ['第 1 个', '第 2 个', '第 3 个'], vals: v => fmt(v, 3) }); } },
        info: s => s.sv && !s.locked ? `线性解的奇异值（缩放到第一个为 1）：<b>(1, ${fmt(s.sv[1], 3)}, ${fmt(s.sv[2], 3)})</b><br>噪声为 0 时应当是 (1, 1, 0)` : ''
      },
      {
        sec: 'B 修正', title: '从 E 拆出 R、T：答案有几组',
        q: 'E = T̂R，知道乘积，怎么求出两个因子？',
        g: { q: 'E 和 −E 表示同一个约束。满足同一个对极约束的 (R, T) 一共有几组（T 的长度不计）？', o: ['1 组', '2 组', '4 组'], a: 2, why: 'T 可以正可以反（2 种）；R 可以再绕 T 的方向多转 180°（2 种）。2 × 2 = 4。' },
        body: $`记 \(\mathbf W=\mathbf R_z(+\tfrac\pi2)=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&1\end{bmatrix}\)。由 \(\mathbf E=\mathbf U\,\mathrm{diag}(1,1,0)\,\mathbf V^{\top}\)（取 \(\det\mathbf U=\det\mathbf V=1\)）得到\[\mathbf R=\mathbf U\mathbf W^{\top}\mathbf V^{\top}\ \text{或}\ \mathbf U\mathbf W\mathbf V^{\top},\qquad \mathbf T=\pm\mathbf u_3\]\(\mathbf u_3\) 是 \(\mathbf U\) 的第 3 列。两两搭配共<b>四组</b>，都精确满足 \(\mathbf x_2^{\top}\hat{\mathbf T}\mathbf R\mathbf x_1=0\)。画面把四组都摆出来，粉点是各自三角化的结果。只有一组里，点落在<b>两台相机的前面</b>。`,
        bodyS: '侦探只知道"两个摄像头的视线相交在同一个地方"，却没说是往前看还是往后看。于是有四种摆法都说得通：左右对调、有一台扭过去 180°。<br>但摄像头<b>拍不到身后的东西</b>。四种里只有一种，物体在两台相机的正前方。',
        one: $`\(\mathbf T=\pm\mathbf u_3\)，\(\mathbf R=\mathbf U\mathbf W^{\top}\mathbf V^{\top}\) 或 \(\mathbf U\mathbf W\mathbf V^{\top}\)：四选一。`, next: '计算机不会"看"哪个在前面。怎么用数字判断？',
        hard: $`验证 \(\hat{\mathbf T}\mathbf R=\mathbf E\)。记 \(\Sigma=\mathrm{diag}(1,1,0)\)，直接算出 \(\mathbf W\Sigma=\hat{\mathbf e}_3\)，\(\mathbf e_3=(0,0,1)\)。于是 \(\mathbf U\mathbf W\Sigma\mathbf U^{\top}=\mathbf U\hat{\mathbf e}_3\mathbf U^{\top}=\widehat{\mathbf U\mathbf e_3}=\hat{\mathbf u}_3\)，是反对称矩阵。取 \(\mathbf T=\mathbf u_3,\ \mathbf R=\mathbf U\mathbf W^{\top}\mathbf V^{\top}\)：\[\hat{\mathbf T}\mathbf R=\mathbf U\mathbf W\Sigma\mathbf U^{\top}\mathbf U\mathbf W^{\top}\mathbf V^{\top}=\mathbf U(\mathbf W\Sigma\mathbf W^{\top})\mathbf V^{\top}=\mathbf U\Sigma\mathbf V^{\top}=\mathbf E\]因为 \(\Sigma\) 前两个数相等，绕 z 轴转动不改变它：\(\mathbf W\Sigma\mathbf W^{\top}=\Sigma\)。把 \(\mathbf W\) 换成 \(\mathbf W^{\top}\) 得到另一组，对应 \(\mathbf T=-\mathbf u_3\)。对 \(-\mathbf E\) 再做一遍，得到剩下两组。`,
        scene: '3d', cam: { target: [0, -.2, 0], r: 9.6, th: -PI / 2, ph: .95 },
        build(w, s) {
          w.ground({ size: 10, step: 1 }); const Rm = LA.roty(-.45), Tm = unit([-1, 0, .25]), P = [[.1, -.35, 1.5], [-.3, .25, 1.75], [.45, .3, 1.4], [.55, -.2, 1.95]], a = P.map(L.dh), b = P.map(X => L.dh(add(mul(Rm, X), Tm))), E = mul(hat(Tm), Rm), C = L.decompE(E); s.res = C.map(c => a.map((x, i) => L.depth(x, b[i], c.R, c.T))); s.okk = s.res.findIndex(r => r.every(([p, q]) => p > 0 && q > 0));
          s.g = C.map((c, k) => { const cy = k < 2 ? 2.1 : -1.9, o = [k % 2 ? 2.2 : -2.2, cy - clamp(mean(s.res[k].map(r => r[0])), -1.8, 1.8) / 2, 0], M = L.look(o, add(o, [0, 1, 0])), good = k === s.okk, G = w.group(); w.camera3(M, { d: .45, w: .55, h: .4, c: 'blue', in: G }); w.camera3(mul(M, invT(LA.rt(c.R, c.T))), { d: .45, w: .55, h: .4, c: 'orange', in: G }); w.line([o, LA.t(mul(M, invT(LA.rt(c.R, c.T))))], { c: 'gold', r: .012, in: G }); const Q = a.map((x, i) => pt(M, scale(L.h(x), s.res[k][i][0]))); w.points(Q, { r: .07, c: 'pink', in: G }); const C2 = LA.t(mul(M, invT(LA.rt(c.R, c.T)))); Q.slice(0, 2).forEach(q => { w.line([o, q], { c: 'blue', op: .7, in: G }); w.line([C2, q], { c: 'orange', op: .7, in: G }); }); const n = s.res[k].filter(([p, q]) => p > 0 && q > 0).length; if (k === 0) s.pm = [w.label('pe', 'E = T̂R', [-1.5, -1.9, 0], 'dark'), w.label('me', '−E 也满足', [1.5, -1.9, 0], 'dark')]; return { G, l: w.label('c' + k, `${'甲乙丙丁'[k]}：${good ? '都在前面' : '有相机背对着点'}`, [o[0], cy - 1.75, 0], good ? 'green' : 'dim'), n }; });
        },
        tick(w, s) { s.pm.forEach(l => l.show(!!s.locked)); s.g.forEach((o, k) => { o.l.show(!s.locked); o.G.show(!s.locked || k === 0); if (k === 0) o.G.set(s.locked ? [[1.7, 0, 0, 3.74], [0, 1.7, 0, -3.77], [0, 0, 1.7, 0], [0, 0, 0, 1]] : LA.I(4)); }); },
        info: s => s.res && !s.locked ? s.res.map((r, k) => `${'甲乙丙丁'[k]}：第 1 个点深度 (${fmt(r[0][0])}, ${fmt(r[0][1])})${k === s.okk ? ' <b class="ok">都为正</b>' : ''}`).join('<br>') : ''
      },
      {
        sec: 'B 修正', title: '正深度：让数字来选',
        q: '怎么算出每组解里点的深度？',
        body: $`对每组 \((\mathbf R,\mathbf T)\)，解\[\lambda_2\mathbf x_2=\lambda_1\mathbf R\mathbf x_1+\mathbf T\]3 个方程 2 个未知数，用最小二乘。只有 \(\lambda_1>0\) <b>且</b> \(\lambda_2>0\)，点才在两台相机前面。每个点投一票，票数最多的那组就是答案。这叫<b>正深度约束</b>（positive depth / cheirality）。<br>注意 \(\|\mathbf T\|\) 被定成了 1，所以深度也只是相对的：整个重建<b>差一个整体尺度</b>。`,
        bodyS: '四个候选人排队，每个三维点当评委：在这个方案里，我离两台相机是<b>正的</b>距离还是负的距离？负的意思是"我在你背后"，不可能拍到。<br>数一数赞成票，全票通过的只有一个。噪声大时偶尔有人投错，所以要看多数。',
        one: $`解出 \(\lambda_1,\lambda_2\)，都为正的那组就是答案。`, next: '算法齐了。但直接喂像素坐标，结果常常很糟，为什么？',
        ex: { q: $`手算例题里第 1 对点 \(\mathbf x_1=(0,0,1),\ \mathbf x_2=(1,0,1)\)。候选 \(\mathbf R\in\{\mathbf I,\ \mathrm{diag}(1,-1,-1)\}\)，\(\mathbf T=\pm(1,0,0)\)。选哪组？`, s: [$`\(\mathbf I,+\)：\(\lambda_2(1,0,1)=(1,0,\lambda_1)\Rightarrow\lambda_2=1,\ \lambda_1=1\) ✓`, $`\(\mathbf I,-\)：\((-1,0,\lambda_1)\Rightarrow\lambda_2=-1,\ \lambda_1=-1\) ✗`, $`\(\mathrm{diag},+\)：\((1,0,-\lambda_1)\Rightarrow\lambda_2=1,\ \lambda_1=-1\) ✗`, $`\(\mathrm{diag},-\)：\((-1,0,-\lambda_1)\Rightarrow\lambda_2=-1,\ \lambda_1=1\) ✗`], a: $`\(\mathbf R=\mathbf I,\ \mathbf T=(1,0,0)\)` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'e', label: '像素噪声', min: 0, max: 12, step: .5, val: 1, unit: ' px' }],
        draw(g, s) { const key = String(s.e); if (s.key !== key) { s.key = key; const D = gen(12, 15, s.e, { b: 1.2 }), r = L.eight(D.a, D.b); s.C = L.decompE(r.E).map(c => { const d = D.a.map((x, i) => L.depth(x, D.b[i], c.R, c.T)); return { c, d, n: d.filter(([p, q]) => p > 0 && q > 0).length }; }); s.best = s.C.indexOf(s.C.slice().sort((a, b) => b.n - a.n)[0]); s.er = L.rotErr(s.C[s.best].c.R, D.R); } s.C.forEach((C, k) => { const f = g.panel(k % 2 * .5 + .005, Math.floor(k / 2) * .5 + .005, k % 2 * .5 + .495, Math.floor(k / 2) * .5 + .495, { title: `${'甲乙丙丁'[k]}：${C.n} / 12 票`, x: [-8, 8], y: [-8, 8], free: false }), c = C.c; f.clip(() => { f.line(-8, 0, 8, 0, { c: 'line' }); f.line(0, -8, 0, 8, { c: 'line' }); C.d.forEach(([p, q]) => { f.dot(clamp(p, -7.6, 7.6), clamp(q, -7.6, 7.6), { r: 6, c: p > 0 && q > 0 ? 'green' : 'red' }); }); f.rect(0, 0, 8, 8, { fill: 'green', fa: .1, c: null, r: 0 }); }); f.text(7.7, -.9, 'λ₁', { bold: 1, align: 'right' }); f.text(.4, 7.4, 'λ₂', { bold: 1, align: 'left' }); void c; if (k === s.best) f.text(4, 1, '两个深度都为正', { c: 'green', bold: 1, fs: 13 }); }); },
        info: s => s.C ? `选中 <b>${'甲乙丙丁'[s.best]}</b>（${s.C[s.best].n} 票），旋转误差 <b>${fmt(s.er)}°</b>` : ''
      },
      {
        sec: 'C 做得稳', title: '归一化：先搬到中心，再缩放',
        why: ['像素坐标有几百，第三个数是 1，乘起来大小差上万倍。', '不处理的话，几十万的列说了算，几个 1 的列等于没有发言权。', '日常：评总分时一科满分 1000、一科满分 1，小科考多少都没影响｜考试："为什么要归一化"几乎是必答的问答题'],
        q: '像素坐标直接代进去，会出什么问题？',
        body: $`\(\mathbf a\) 里的乘积从 \(u_1u_2\sim10^5\) 到 1。\(\boldsymbol\chi\) 的奇异值跨度极大，最小的几个挤在一起，噪声稍微一推，"最后一列"就换了方向。<br><b>归一化八点算法</b>（Hartley）：每张图各自①平移，让点的<b>重心在原点</b>；②缩放，让到原点的<b>平均距离为 \(\sqrt2\)</b>：\[\tilde{\mathbf x}=\mathbf N\mathbf x',\quad \mathbf N=\begin{bmatrix}s&0&-s\bar u\\0&s&-s\bar v\\0&0&1\end{bmatrix}\]用 \(\tilde{\mathbf x}\) 解出 \(\tilde{\mathbf F}\)，最后还原 \(\mathbf F=\mathbf N_2^{\top}\tilde{\mathbf F}\mathbf N_1\)。右边是同一批数据重复 60 次试验的平均误差。`,
        bodyS: '九个人开会，有人嗓门十万倍大，有人只会小声说话，会议记录里就只剩大嗓门。开会前<b>先把麦克风调到一样响</b>，每个人的话才都算数。<br>左图把 9 个"音量"（奇异值）从大到小连成线：红线（直接用像素）一路掉得很低，绿线（归一化后）掉得缓得多；右图是最后的误差，差了一大截。',
        one: $`重心移到原点，平均距离缩到 \(\sqrt2\)，解完再还原。`, next: '把所有步骤写成程序，一共几行？',
        ex: { q: '四个像素点 (100, 100)、(300, 100)、(100, 300)、(300, 300)。求归一化矩阵 N。', s: ['重心 (200, 200)', $`减去重心后每个点到原点的距离都是 \(100\sqrt2\)`, $`\(s=\sqrt2/(100\sqrt2)=0.01\)，\(-s\bar u=-2\)`], a: $`\(\mathbf N=\begin{bmatrix}0.01&0&-2\\0&0.01&-2\\0&0&1\end{bmatrix}\)，四个点变成 (±1, ±1)` },
        hard: $`还原公式的来历：\(\tilde{\mathbf x}_2^{\top}\tilde{\mathbf F}\tilde{\mathbf x}_1=(\mathbf N_2\mathbf x_2')^{\top}\tilde{\mathbf F}(\mathbf N_1\mathbf x_1')=\mathbf x_2'^{\top}\big(\mathbf N_2^{\top}\tilde{\mathbf F}\mathbf N_1\big)\mathbf x_1'\)。括号里就是像素坐标下的 \(\mathbf F\)。注意"改成秩 2"要在还原<b>之前</b>做，这样修正量按归一化后的尺度最小。`,
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ k: 'e', label: '像素噪声', min: .2, max: 3, step: .2, val: 1, unit: ' px' }],
        draw(g, s) {
          const key = String(s.e); if (s.key !== key) { s.key = key; const err = [[], []]; range(60, q => { const D = gen(16, 100 + q, s.e), a = D.a.map(x => pix(x)), b = D.b.map(x => pix(x)); [0, 1].forEach(m => { const F = L.eight(a, b, { norm: m, F: 1 }).E, E = mul(tr(Kp), F, Kp), B = L.best(E, D.a, D.b); err[m].push(L.dirErr(B.T, D.T)); if (!q) s['S' + m] = svd(m ? L.chi(a.map(p => L.dh(mul(L.nrmT(a), L.h(p)))), b.map(p => L.dh(mul(L.nrmT(b), L.h(p))))) : L.chi(a, b)).S; }); }); s.m = err.map(mean); }
          const f = g.panel(.01, .04, .63, .96, { title: '9 个奇异值（对数轴，除以最大的）', x: [-.6, 9], y: [-10.8, 1.2] }); [-10, -8, -6, -4, -2, 0].forEach(y => { f.line(0, y, 8.9, y, { c: 'line', w: 1 }); f.text(0, y, { 0: '1', '-2': '10⁻²', '-4': '10⁻⁴', '-6': '10⁻⁶', '-8': '10⁻⁸', '-10': '10⁻¹⁰' }[y], { align: 'right', dx: -4, fs: 12, c: 'mut' }); }); ['S0', 'S1'].forEach((k, m) => s[k].forEach((v, i) => { const y = Math.log10(Math.max(1e-11, v / s[k][0])); f.dot(.5 + i, y, { r: 6, c: m ? 'green' : 'red' }); if (i) f.line(i - .5, Math.log10(Math.max(1e-11, s[k][i - 1] / s[k][0])), i + .5, y, { c: m ? 'green' : 'red', w: 2 }); })); f.text(3.2, .75, '绿：归一化后', { c: 'green', bold: 1, fs: 13, align: 'left' }); f.text(.8, -9.6, '红：直接用像素', { c: 'red', bold: 1, fs: 13, align: 'left' });
          const h = g.panel(.65, .04, .99, .96, { title: '平移方向误差（平均）', x: [0, 2], y: [-.12, 1.15] }), M = Math.max(...s.m) * 1.05; s.m.forEach((v, i) => { h.rect(i + .2, 0, .6, v / M, { fill: i ? 'green' : 'red', c: null }); h.text(i + .5, v / M, fmt(v, 1) + '°', { bold: 1, dy: -13, fs: 16 }); h.text(i + .5, 0, i ? '归一化' : '不归一化', { dy: 15, fs: 13 }); }); h.line(0, 0, 2, 0, { c: 'mut' });
        },
        info: s => s.m ? `60 次随机试验，每次 16 对点：不归一化 <b class="no">${fmt(s.m[0], 1)}°</b>，归一化 <b class="ok">${fmt(s.m[1], 1)}°</b>` : ''
      },
      {
        sec: 'C 做得稳', title: '十行 Matlab：从像素到 F',
        q: '整个算法写成代码是什么样？',
        body: $`左边是完整的归一化八点算法，高亮行正在执行，右边是这一行算出来的真实数值。要记住的几个点：<ul><li><code>kron(p1, p2)</code> 的顺序配合 <code>reshape</code> 的<b>按列</b>排法</li><li><code>svd</code> 返回的是 V 而不是 Vᵀ，取<b>最后一列</b></li><li>已标定时：输入先乘 \(\mathbf K^{-1}\)，最后把奇异值改成 (1, 1, 0) 而不是只把第三个改成 0</li></ul>只有像素、没标定，得到 F；再知道 K，用 \(\mathbf E=\mathbf K^{\top}\mathbf F\mathbf K\)，再投影一次。`,
        bodyS: '菜谱一共十行：洗菜切齐（归一化）→ 按格子码好（kron）→ 下锅一炒（SVD）→ 摆回盘子（reshape）→ 修一下形状（秩 2）→ 换回原来的单位。<br>点"下一行"，右边会端出这一步的半成品。',
        one: '归一化 → kron → SVD → reshape → 秩 2 → 还原。', next: '算法能跑了。结果到底有多准，由什么决定？',
        mis: '写成 F = N1\' * F * N2。右下标 1 永远贴着 x₁：x₂ᵀ 在左，所以 N₂ᵀ 在左。',
        scene: '2d', view: { x: [0, 10], y: [0, 8.2] },
        knobs: [{ type: 'button', label: '下一行', on: s => { s.k = (s.k + 1) % 10; s.man = 1; } }],
        init(s) { s.k = 0; const D = gen(12, 23, .5); s.a = D.a.map(x => pix(x)); s.b = D.b.map(x => pix(x)); s.N1 = L.nrmT(s.a); s.N2 = L.nrmT(s.b); s.p1 = s.a.map(p => L.dh(mul(s.N1, L.h(p)))); s.p2 = s.b.map(p => L.dh(mul(s.N2, L.h(p)))); s.C = L.chi(s.p1, s.p2); s.sv = svd(s.C); s.f = L.unstack(s.sv.V.map(r => r[8])); s.S = svd(s.f); s.F2 = mul(s.S.U, LA.diag([s.S.S[0], s.S.S[1], 0]), tr(s.S.V)); s.F = mul(tr(s.N2), s.F2, s.N1); s.r = Math.max(...s.a.map((p, i) => { const l = mul(s.F, L.h(p)); return Math.abs(dot(l, L.h(s.b[i]))) / Math.hypot(l[0], l[1]); })); },
        draw(g, s, t) { if (!s.man) s.k = Math.floor(t / 1.6) % 10; const k = s.k; L.code(g, .15, 8, CODE, { w: 9.7, lh: .39, fs: 14, hi: k === 2 || k === 4 ? 3 : k }); const y = 3.35, T = (x, M, n, c, o = {}) => g.table(x, y - .35, M.map(r => r.map(v => typeof v === 'string' ? v : fmt(v, n))), Object.assign({ cw: c, rh: .42, fs: 13 }, o)), H = x => g.text(.3, y, x, { align: 'left', bold: 1, fs: 14, c: 'green' }); if (k === 0) { H('N1（重心和缩放）与前 3 个点'); T(.3, s.N1, 4, 1.25); g.text(4.4, y - .55, '像素　→　归一化后', { align: 'left', c: 'mut', fs: 13 }); s.a.slice(0, 3).forEach((p, i) => g.text(4.4, y - 1 - i * .42, `(${fmt(p[0], 1)}, ${fmt(p[1], 1)})　→　(${fmt(s.p1[i][0])}, ${fmt(s.p1[i][1])})`, { align: 'left', fs: 14 })); } else if (k === 1) { H('N2'); T(.3, s.N2, 4, 1.25); } else if (k < 5) { H('chi 的前 5 行（每行一对点，9 列）'); T(.3, s.C.slice(0, 5), 2, 1.03); } else if (k === 5) { H('9 个奇异值：最后一个很小，但有噪声时不是 0'); T(.3, [s.sv.S], 3, 1.03, { hl: (i, j) => j === 8 ? 'gold' : null }); } else if (k === 6) { H('V 的最后一列，按列排成 3×3'); T(.3, s.f, 3, 1.25); } else if (k === 7) { H('F 的奇异值'); T(.3, [s.S.S], 4, 1.5, { hl: (i, j) => j === 2 ? 'gold' : null }); } else if (k === 8) { H('第三个改成 0'); T(.3, [[s.S.S[0], s.S.S[1], 0]], 4, 1.5, { hl: (i, j) => j === 2 ? 'green' : null }); } else { H('像素坐标下的 F（整体缩放到右下角为 1）'); T(.3, scale(s.F, 1 / s.F[2][2]).map(r => r.map(v => v.toExponential(2).replace(/-/g, '−'))), 2, 1.6); g.text(5.6, y - .9, `检查：12 对点离各自\n极线最远 ${fmt(s.r, 2)} 像素`, { align: 'left', fs: 14, bold: 1 }); } }
      },
      {
        sec: 'D 实际用', title: '结果有多准：噪声、点数、基线',
        q: '同样的算法，有时误差 0.1°，有时 10°，差别在哪？',
        body: $`画面每次用 40 组随机数据真跑一遍，统计旋转误差和平移方向误差。三条规律：<ul><li><b>噪声</b>大一倍，误差大约也大一倍；</li><li><b>点</b>越多越好：8 对只是刚好够，多出来的点用最小二乘平均掉噪声；</li><li><b>基线</b>太短（相机几乎没移动），平移方向几乎定不出来，因为视差淹没在噪声里。旋转受影响较小。</li></ul>\(\mathbf T=\mathbf 0\)（纯旋转）时 \(\mathbf E=\mathbf 0\)，算法完全失效，下一章处理。`,
        bodyS: '两个人站得很近看同一座山，看到的几乎一样，很难说清两人是左右错开还是前后错开。站远一点，区别才明显，这就是<b>基线</b>。<br>另外，问十个人比问两个人准，这就是点数。拖动三个滑块，看哪个影响最大。',
        one: '噪声小、点多、基线够长，结果才可靠。', next: '真实匹配里还有完全错误的点，怎么办？',
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ k: 'e', label: '像素噪声', min: 0, max: 3, step: .25, val: 1, unit: ' px' }, { k: 'n', label: '点数', min: 8, max: 60, step: 1, val: 20, fmt: v => v }, { k: 'b', label: '基线 ÷ 平均深度', min: .02, max: .5, step: .02, val: .24 }],
        draw(g, s) { const key = [s.e, s.n, s.b].join(); if (s.key !== key) { s.key = key; s.r = range(40, q => { const D = gen(s.n, 500 + q, s.e, { b: s.b * 4.7 }), B = L.best(L.eight(D.a, D.b, { norm: 1 }).E, D.a, D.b); return [L.rotErr(B.R, D.R), L.dirErr(B.T, D.T)]; }); s.m = [0, 1].map(i => mean(s.r.map(x => x[i]))); } [['旋转误差（度）', 'blue', 10], ['平移方向误差（度）', 'orange', 60]].forEach(([t, c, M], i) => { const f = g.panel(.01, .02 + i * .5, .99, .48 + i * .5, { title: t + '：每个点 = 一次试验，竖线 = 平均', x: [-M * .02, M * 1.03], y: [-.35, 1] }); f.line(0, 0, M, 0, { c: 'mut' }); range(6, k => { f.text(M * k / 5, 0, String(M * k / 5), { dy: 16, fs: 12, c: 'mut' }); }); s.r.forEach((r, k) => f.dot(Math.min(r[i], M), .12 + .6 * ((k * .618) % 1), { r: 5, c, a: .65 })); const m = Math.min(s.m[i], M); f.line(m, 0, m, .85, { c: 'red', w: 3 }); f.text(m, .85, fmt(s.m[i]) + '°', { c: 'red', bold: 1, dy: -9, dx: m > M * .85 ? -26 : 26 }); }); },
        info: s => s.m ? `平均误差：旋转 <b>${fmt(s.m[0])}°</b>，平移方向 <b>${fmt(s.m[1])}°</b>` : ''
      },
      {
        sec: 'D 实际用', title: '匹配里混进了错点',
        q: '匹配里混着错误的点，八点算法会怎样？',
        g: { q: '40 对点里有 12 对是错的，全部丢进八点算法。结果会？', o: ['只差一点点', '多数是对的，所以没影响', '会错得很离谱'], a: 2, why: '最小二乘按误差的平方计较。错误的点误差巨大，几个就能把整个解拉走。' },
        body: $`完整流程：<ol><li>随机抽 8 对点，用八点算法得到候选 \(\mathbf E\)；</li><li>算每对点到极线的距离（第 7 章），小于阈值的是内点；</li><li>重复很多次，留下内点最多的；</li><li>用全部内点重算一次 \(\mathbf E\)（内点也重新数一遍），再拆 \(\mathbf R,\mathbf T\)，用正深度选一组。</li></ol>外点占 30% 时，抽一次全是好点的概率只有 \(0.7^8=5.8\%\)，要抽约 78 次才有 99% 把握。所以实际里常用只抽 5 对点的<b>五点法</b>（约 26 次）。`,
        bodyS: '40 个证人里有 12 个在撒谎。每次随便叫 8 个人，按他们说的画出案情，再问其他人同不同意。<br>8 个里只要混进一个骗子，故事就没人认；终于抽到 8 个老实人时，<b>一大片人同时举手</b>。画面里的绿线条数就是举手的人。',
        one: '抽 8 点 → 估计 → 数内点 → 用全部内点重算。', next: '相机运动有了。下一章：把三维点精确算出来，并看看哪些情况会失败。',
        scene: '2d', view: { x: [0, 10], y: [0, 7.6] },
        knobs: [{ k: 'o', label: '错误匹配', min: 0, max: 16, step: 1, val: 12, fmt: v => v + ' / 40' }, { type: 'button', label: '重新抽', on: s => { s.key = ''; } }],
        draw(g, s, t) {
          const key = String(s.o); if (s.key !== key) { s.key = key; const D = gen(40, 77, .6), r = LA.rng(5 + s.o); D.b = D.b.map((x, i) => i < s.o ? [(r() - .5) * 1.15, (r() - .5) * .9] : x); s.D = D; s.r = r; s.N = 0; s.last = -1; s.bst = null; const A = L.best(L.eight(D.a, D.b, { norm: 1 }).E, D.a, D.b); s.e0 = [L.rotErr(A.R, D.R), L.dirErr(A.T, D.T)]; s.e1 = null; }
          const D = s.D, k = Math.floor(t * 22), M = 110; if (k !== s.last && s.N < M) { s.last = k; const fit = id => L.eight(id.map(i => D.a[i]), id.map(i => D.b[i]), { norm: 1, F: 1 }).E, inl = E => D.a.map((x, i) => { const l = mul(E, L.h(x)); return Math.abs(dot(l, L.h(D.b[i]))) / Math.hypot(l[0], l[1]) < .006; }), In = inl(fit(s.r.shuffle(range(40)).slice(0, 8))), n = In.filter(Boolean).length; s.N++; s.cur = n; if (!s.bst || n > s.bst.k) { s.bst = { In, n, k: n }; if (n >= 8) { const J = inl(fit(range(40).filter(i => In[i]))), m = J.filter(Boolean).length; if (m > n) Object.assign(s.bst, { In: J, n: m }); } } if (s.N === M || s.N % 10 === 0) { const q = range(40).filter(i => s.bst.In[i]); if (q.length >= 8) { const B = L.best(L.eight(q.map(i => D.a[i]), q.map(i => D.b[i]), { norm: 1 }).E, q.map(i => D.a[i]), q.map(i => D.b[i])); s.e1 = [L.rotErr(B.R, D.R), L.dirErr(B.T, D.T)]; } } }
          const p = L.img(g, 5, 4.75, 3.35, 2.45, { hx: .62, title: g.narrow ? '点的移动。绿 = 内点' : '每对点的移动（图 1 → 图 2）。绿 = 目前最好的一次里的内点', c: 'ink' }); D.a.forEach((x, i) => { const on = s.bst && s.bst.In[i]; g.arrow(...p(x), ...p(D.b[i]), { c: on ? 'green' : 'red', w: on ? 2.6 : 1.6, a: on ? 1 : .5 }); }); if (!s.locked) g.table(.6, 1.75, [['', '旋转误差', '平移方向误差'], ['40 对全部用', ...s.e0.map(v => fmt(v, 1) + '°')], ['RANSAC 后', ...(s.e1 || [NaN, NaN]).map(v => fmt(v, 2) + '°')]], { cw: [2.8, 3, 3], rh: .5, head: 1, fs: 14, hl: (i, j) => i === 1 && j ? 'red' : i === 2 && j ? 'green' : null });
        },
        info: s => s.bst ? `抽了 <b>${s.N}</b> 次，这次内点 ${s.cur}，最多 <b>${s.bst.n}</b> / 40（真正的好点 ${40 - s.o}）` : ''
      }
    ],
    quiz: [
      { q: '八点算法为什么至少要 8 对点，而不是 9 对？', o: ['旋转和平移一共只有 6 个自由度，再加 2 对用来抗噪声', 'E 的秩只有 2，所以可以少解一个未知数', '9 个未知数差一个整体倍数，8 条独立方程就能定下', '少于 8 对点时，三维点就没法做三角化了'], a: 2, e: '齐次方程组的核 1 维就够，秩需要 9 − 1 = 8。更少的点也能解（五点法），但要用非线性约束。' },
      { q: '投影到本质空间这一步，改变的是什么？', o: ['把奇异值改成 (σ, σ, 0)，U 和 V 不动', '保留原来的三个奇异值，只把 U 和 V 换成两个旋转矩阵', '把 E 整体缩放，直到它的行列式恰好等于 1', '挪动对应点，让它们落到各自的极线上'], a: 0, e: '按 Frobenius 范数最近的本质矩阵，左右奇异向量不变，只改奇异值。' },
      { q: '从一个 E 可以拆出四组 (R, T)。选出正确那组靠的是？', o: ['重投影误差加起来最小', '对极约束残差加起来最小', 'R 的转角最小的那组', '三维点在两台相机前方'], a: 3, e: '四组都精确满足对极约束，残差完全一样，三角化后重投影也一样。只有深度的正负能区分。' },
      { q: '下面哪一项，归一化解决不了？', o: ['像素坐标数值太大', 'χ 各列大小相差悬殊', '错误的匹配（外点）', '解对噪声过分敏感'], a: 2, e: '归一化改善的是数值条件，让每列发言权相当。外点要靠 RANSAC 或鲁棒核。' },
      { q: '估计基础矩阵 F（未标定）时，奇异值要改成？', o: [$`\((\sigma_1,\sigma_2,0)\)，只把第三个变成 0`, $`\((1,1,0)\)，和 E 一样的改法`, $`\((1,1,1)\)，让 F 保持满秩`, '不用改，线性解直接就能用'], a: 0, e: 'F 只要求秩 2，前两个奇异值不必相等。改成 (1, 1, 0) 是 E 的规则。' },
      { q: '相机从原地只转头、没有移动，八点算法会？', o: ['照常工作，只是噪声大一点', '解出的平移方向是乱的', '只有旋转出错，平移仍然正确', '必须用到 16 对点才能解'], a: 1, e: $`\(\mathbf T=\mathbf 0\Rightarrow\hat{\mathbf T}\mathbf R=\mathbf 0\)。噪声里解出来的"平移方向"是随机的。要改用单应矩阵（第 9 章）。` }
    ],
    drills: [
      { en: $`\(\mathbf x_1=(2,-1,1),\ \mathbf x_2=(1,3,1)\). State the corresponding row \(\boldsymbol\chi\); then decide whether the two points satisfy the epipolar constraint with \(\mathbf E=\begin{bmatrix}0&0&0\\0&0&-1\\0&1&0\end{bmatrix}\).`, q: $`\(\mathbf x_1=(2,-1,1),\ \mathbf x_2=(1,3,1)\)。写出 \(\boldsymbol\chi\) 的这一行；再判断它们是否满足 \(\mathbf E=\begin{bmatrix}0&0&0\\0&0&-1\\0&1&0\end{bmatrix}\)。`, s: [$`\(2\cdot(1,3,1)=(2,6,2)\)，\(-1\cdot(1,3,1)=(-1,-3,-1)\)，\(1\cdot(1,3,1)=(1,3,1)\)`, $`\(\mathbf a=(2,6,2,-1,-3,-1,1,3,1)\)`, $`\(\mathbf E^s=(0,0,0,0,0,1,0,-1,0)\)：\(\mathbf a^{\top}\mathbf E^s=-1-3=-4\neq0\)`], a: '不满足。这个 E 要求两点纵坐标相等，而 −1 ≠ 3' },
      { en: $`\(\mathbf E=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&0\end{bmatrix}\), \(\mathbf x_1=(0.5,0,1),\ \mathbf x_2=(0.25,0,1)\). The candidates are \(\mathbf R\in\{\mathbf I,\ \mathrm{diag}(-1,-1,1)\}\) and \(\mathbf T=\pm(0,0,1)\). Select the correct pair and compute the depths.`, q: $`\(\mathbf E=\begin{bmatrix}0&-1&0\\1&0&0\\0&0&0\end{bmatrix}\)，\(\mathbf x_1=(0.5,0,1),\ \mathbf x_2=(0.25,0,1)\)。候选 \(\mathbf R\in\{\mathbf I,\ \mathrm{diag}(-1,-1,1)\}\)，\(\mathbf T=\pm(0,0,1)\)。选出正确的一组，并求深度。`, s: [$`\(\mathbf I,+\)：\(0.25\lambda_2=0.5\lambda_1,\ \lambda_2=\lambda_1+1\Rightarrow\lambda_1=1,\ \lambda_2=2\) ✓`, $`\(\mathbf I,-\)：\(\lambda_2=\lambda_1-1=2\lambda_1\Rightarrow\lambda_1=-1\) ✗`, $`\(\mathrm{diag},+\)：\(0.25\lambda_2=-0.5\lambda_1,\ \lambda_2=\lambda_1+1\Rightarrow\lambda_1=-\tfrac13\) ✗`, $`\(\mathrm{diag},-\)：\(\lambda_2=-2\lambda_1=\lambda_1-1\Rightarrow\lambda_1=\tfrac13,\ \lambda_2=-\tfrac23\) ✗`], a: $`\(\mathbf R=\mathbf I,\ \mathbf T=(0,0,1)\)：相机往后退了一步，深度从 1 变成 2` },
      { en: $`Show that if \(\mathbf E=\hat{\mathbf T}\mathbf R\), then \(\mathbf R'=\mathbf Q\mathbf R\), which is rotated by a further 180° about \(\mathbf T\), satisfies \(\hat{\mathbf T}\mathbf R'=-\mathbf E\), where \(\mathbf Q=2\mathbf T\mathbf T^{\top}-\mathbf I\) and \(\|\mathbf T\|=1\).`, q: $`证明：若 \(\mathbf E=\hat{\mathbf T}\mathbf R\)，则绕 \(\mathbf T\) 多转 180° 的 \(\mathbf R'=\mathbf Q\mathbf R\) 满足 \(\hat{\mathbf T}\mathbf R'=-\mathbf E\)，其中 \(\mathbf Q=2\mathbf T\mathbf T^{\top}-\mathbf I\)，\(\|\mathbf T\|=1\)。`, s: [$`\(\hat{\mathbf T}\mathbf Q=2\hat{\mathbf T}\mathbf T\mathbf T^{\top}-\hat{\mathbf T}\)`, $`\(\hat{\mathbf T}\mathbf T=\mathbf 0\)，所以 \(\hat{\mathbf T}\mathbf Q=-\hat{\mathbf T}\)`, $`\(\hat{\mathbf T}\mathbf R'=\hat{\mathbf T}\mathbf Q\mathbf R=-\hat{\mathbf T}\mathbf R=-\mathbf E\)`, $`\(\mathbf Q\) 是旋转：\(\mathbf Q\mathbf T=\mathbf T\)（轴不动），垂直 \(\mathbf T\) 的向量变成相反数（转 180°）`], a: $`得证。−E 和 E 是同一个约束，所以 \(\mathbf R\) 和 \(\mathbf Q\mathbf R\) 分不出来，这就是"扭过去 180°"的那一对解` },
      { en: $`The outlier ratio is 40%, and an all-inlier sample is required with 99% confidence. How many samples are needed for the eight-point and for the five-point algorithm, respectively?`, q: '外点占 40%，要 99% 把握抽到一组全好点。八点法、五点法各要抽多少次？', s: [$`\(0.6^8=0.0168\)：\(N=\ln0.01/\ln(1-0.0168)=271.9\)`, $`\(0.6^5=0.0778\)：\(N=\ln0.01/\ln(1-0.0778)=56.9\)`], a: '272 次和 57 次' }
    ],
    summary: [
      { t: '摊平', d: '每对点一行，9 个系数', f: '(\\mathbf x_1\\otimes\\mathbf x_2)^{\\top}\\mathbf E^s=0' },
      { t: '求核', d: '8 对一般位置的点；取 V 的最后一列', f: '\\boldsymbol\\chi\\,\\mathbf E^s=\\mathbf 0' },
      { t: '投影', d: 'E 改成 (1, 1, 0)；F 只把第三个改成 0', f: '\\mathbf E=\\mathbf U\\,\\mathrm{diag}(1,1,0)\\,\\mathbf V^{\\top}' },
      { t: '拆出运动', d: '四组，正深度选一组，尺度未知', f: '\\mathbf R=\\mathbf U\\mathbf W^{(\\top)}\\mathbf V^{\\top},\\ \\mathbf T=\\pm\\mathbf u_3' },
      { t: '归一化', d: '重心到原点，平均距离 √2，最后还原', f: '\\mathbf F=\\mathbf N_2^{\\top}\\tilde{\\mathbf F}\\mathbf N_1' },
      { t: 'RANSAC', d: '抽 8 点 → 数内点 → 全部内点重算', f: 'N=\\frac{\\log(1-p)}{\\log(1-(1-\\varepsilon)^8)}' }
    ],
    read: [
      { b: 'm', s: '第 5 章 5.2 节', t: '八点算法、投影到本质空间和四组解的挑选。' },
      { b: 'h', s: '第 11 章 11.1–11.2 节', t: '归一化八点算法以及为什么要归一化。' }
    ]
  });
})();
