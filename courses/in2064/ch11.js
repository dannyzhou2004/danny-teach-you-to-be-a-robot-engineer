/* IN2064 第 11 章：聚类与混合模型。k-means、收敛、初始化、选 K、盲点、GMM 生成过程、责任、似然面、奇异性、BIC */
(function () {
  const L = LIB_in2064, { fmt, range, sum, mean, clamp, rng, gauss, dot } = LA, V = { x: [0, 10], y: [0, 8] }, BX = [-3.4, 3.4], BY = [-2.7, 2.7], VB = { x: BX, y: BY };
  const D4 = L.blobs(6, [[[-2.1, 1.3], [[.16, .02], [.02, .16]], 28], [[-1.7, -1.4], [[.2, 0], [0, .14]], 28], [[.9, .9], [[.18, -.03], [-.03, .2]], 28], [[2.1, -1], [[.16, .04], [.04, .2]], 28]]);
  const D8 = L.blobs(8, [[-2.5, 1.6], [-.9, 1.9], [.9, 1.7], [2.5, 1.5], [-2.4, -1.4], [-.8, -1.2], [.8, -1.5], [2.4, -1.3]].map(c => [c, [[.06, 0], [0, .06]], 14]));
  const D3 = L.blobs(21, [[[-1.5, .8], [[.6, .42], [.42, .45]], 60], [[1.3, 1], [[.15, 0], [0, .3]], 45], [[.6, -1.2], [[.9, -.25], [-.25, .18]], 55]]);
  const BL = { long: ['两条长带', L.blobs(3, [[[0, .75], [[1.25, 0], [0, .045]], 60], [[0, -.75], [[1.25, 0], [0, .045]], 60]])], size: ['大团 + 小团', L.blobs(4, [[[-1.2, 0], [[.8, 0], [0, .9]], 110], [[2.2, 0], [[.04, 0], [0, .04]], 20]])], ring: ['圆环套圆', L.ring(5, 120, .7, 2.2, .12)] };
  const C8 = ['blue', 'red', 'green', 'orange', 'purple', 'teal', 'pink', 'gray'], pick = (X, K, r) => { const s = new Set(); while (s.size < K) s.add(r.int(X.length)); return [...s].map(i => X[i]); }, last = a => a[a.length - 1];
  const kbest = (X, K, n, sd) => { let b = null; range(n, s => { const h = last(L.kmeans(X, L.kpp(X, K, rng(sd + s)), 60)); if (!b || h.J < b.J) b = h; }); return b; };
  /* 重计算只做一次 */
  const MEM = {}, once = (k, f) => MEM[k] || (MEM[k] = f());
  const inits = () => once('init', () => { const R = {}; ['rand', 'kpp'].forEach(n => { R[n] = range(200, s => { const r = rng(s + 1), M = n === 'rand' ? pick(D8.X, 8, r) : L.kpp(D8.X, 8, r); return { M, h: last(L.kmeans(D8.X, M, 60)) }; }); }); R.best = Math.min(...R.rand.concat(R.kpp).map(q => q.h.J)); return R; });
  const elbow = () => once('elb', () => range(9, k => kbest(D4.X, k + 1, 15, 50)));
  const bic = () => once('bic', () => range(6, i => { const K = i + 1; let e = null; range(6, s => { const M = L.kpp(D3.X, K, rng(s + 30)), q = L.em2(D3.X, { pi: Array(K).fill(1 / K), mu: M, S: M.map(() => [[.5, 0], [0, .5]]) }, 100); if (!e || q.ll > e.ll) e = q; }); const P = 6 * K - 1; return { K, e, P, bic: -2 * e.ll + P * Math.log(160) }; }));
  const cents = (g, M, o = {}) => M.forEach((m, k) => { g.dot(m[0], m[1], { r: o.r || 11, c: C8[k], ring: 'ink', w: 2.5 }); g.cross(m[0], m[1], { c: 'white', r: 5, w: 2.5 }); });
  const GX1 = (() => { const r = rng(11); return range(40, i => i < 24 ? r.n(-1.2, .6) : r.n(1.4, .6)); })(), LL2 = (a, b) => sum(GX1.map(x => Math.log(.5 * gauss(x, a, .6) + .5 * gauss(x, b, .6) + 1e-300)));
  const SG = [-2.1, -1.5, -1.1, -.7, -.4, -.1, .3, .6, 1, 1.3, 1.9, 2.4];

  RCI.chapter(11, {
    title: '聚类与混合模型', en: 'Clustering and Mixture Models',
    intro: { need: '第 4 章的多元高斯，第 6 章的贝叶斯分类，第 1 章的贝叶斯公式。', goals: ['手算 k-means 的分配和更新两步', '分析 k-means 每一步对目标 J 的影响，并给出证明', '说明 k-means++、肘部法和 BIC 各解决什么问题', '写出高斯混合模型的密度，手算一个点的责任', '解释为什么 GMM 的最大似然没有闭式解'] },
    steps: [
      {
        sec: 'A k-means', title: '没有标签，怎么算分得好',
        why: ['标注很贵，绝大多数数据没有标签。', '把相似的样本自动归成几组，是最基本的无监督学习。', '日常：洗完的袜子按样子配对，没人告诉你有几种｜工业现场：几千次抓取的力曲线自动分成几类，再人工看每类代表'],
        q: '没有正确答案，怎么判断分组好不好？',
        body: R`<b>聚类</b>：只有 \(\mathbf x_1,\dots,\mathbf x_N\)，没有 \(y\)。k-means 的想法：选 K 个<b>中心</b> \(\boldsymbol\mu_k\)，每个点归最近的中心，要求点离自己的中心尽量近：\[J=\sum_{n=1}^{N}\sum_{k=1}^{K}z_{nk}\,\|\mathbf x_n-\boldsymbol\mu_k\|^2\]\(z_{nk}\) 是 0 或 1，表示点 n 是否属于第 k 组，每个点恰好属于一组。拖动四个中心，把 J 降到最低。穷举所有分法约有 \(K^N/K!\) 种，不可能，要靠巧办法。`,
        bodyS: '要在城里建四个快递站，每家去最近的站取件，希望全城走的路<b>（平方）加起来最短</b>。没有人告诉你正确位置，但每种摆法都能算出一个总分。<br>试着拖动四个站，看灰线变短、总分下降。摆到每一片小区的正中间时，总分就很难再降了。',
        one: 'k-means 的目标：每个点到自己中心的距离平方和最小。', next: '手动拖太慢，机器怎么自己找？',
        drag: '拖动四个中心', scene: '2d', view: VB, init(s) { s.M = [[-.4, .4], [.4, .4], [-.4, -.4], [.4, -.4]]; },
        draw(g, s) { g.grid(1); s.M.forEach(m => { m[0] = clamp(m[0], -3.2, 3.2); m[1] = clamp(m[1], -2.5, 2.5); }); const z = L.assign(D4.X, s.M); D4.X.forEach((x, i) => g.line(...x, ...s.M[z[i]], { c: C8[z[i]], w: 1, a: .35 })); D4.X.forEach((x, i) => g.dot(...x, { r: 5, c: C8[z[i]], ring: 'white' })); s.M.forEach((m, k) => g.handle('m' + k, m, { c: C8[k], r: 11, label: 'μ' + '₁₂₃₄'[k] })); s.J = L.J(D4.X, s.M, z); s.b = s.b || last(L.kmeans(D4.X, L.kpp(D4.X, 4, rng(3)), 60)).J; s.my = Math.min(s.my || 1e9, s.J); },
        info: s => s.J ? `J = <b class="no">${fmt(s.J, 1)}</b>，你的最好成绩 ${fmt(s.my, 1)}，机器找到的最小值约 ${fmt(s.b, 1)}` : ''
      },
      {
        sec: 'A k-means', title: '两步循环：分配，更新',
        q: '机器怎么自己找到好的中心？',
        body: R`两个未知量互相依赖：知道中心就能分组，知道分组就能算中心。那就<b>轮流来</b>（Lloyd 算法）：<ol><li>选 K 个初始中心</li><li><b>分配</b>：每个点归最近的中心，\(z_n=\arg\min_k\|\mathbf x_n-\boldsymbol\mu_k\|^2\)</li><li><b>更新</b>：中心移到本组的平均值，\(\boldsymbol\mu_k=\frac{1}{N_k}\sum_{n:z_n=k}\mathbf x_n\)</li><li>分组不再变化就停，否则回到 2</li></ol>底色是每个中心管辖的区域，边界是两中心连线的垂直平分线。一轮的计算量是 \(O(NKD)\)。`,
        bodyS: '四个班长先随便站。口令一："<b>同学找最近的班长</b>"。口令二："<b>班长走到自己队伍正中间</b>"。班长一动，有些同学发现另一位班长更近了，于是换队；队伍变了，班长又得挪。<br>来回喊十来次口令，谁也不用再动，分组就定了。',
        one: 'k-means：分配到最近的中心 → 中心移到平均值，循环。', next: '会不会来来回回永远停不下来？',
        ex: { q: R`一维数据 \(1,2,3,8,9,10\)，K = 2，初始中心 \(\mu=(1,2)\)。跑到收敛，求最终 J。`, s: [R`分配：1 归第 1 组；\(2,3,8,9,10\) 归第 2 组`, R`更新：\(\mu_1=1\)，\(\mu_2=32/5=6.4\)`, R`再分配（分界 \(\frac{1+6.4}2=3.7\)）：\(\{1,2,3\}\)，\(\{8,9,10\}\)`, R`更新：\(\mu_1=2,\ \mu_2=9\)；再分配不变，停止`], a: R`\(\mu=(2,9)\)，\(J=1+0+1+1+0+1=4\)` },
        scene: '2d', view: VB, knobs: [...L.btns(), { type: 'button', label: '换一组起点', on(s) { s.sd = (s.sd || 1) + 1; s.i = 0; s.auto = true; s.H = null; } }],
        draw(g, s, t) { if (!s.H) { s.H = L.kmeans(D4.X, pick(D4.X, 4, rng(s.sd || 2)), 60); s.tl = t; } const i = L.play(s, t, .6, s.H.length - 1), h = s.H[i], G = L.memo(s, 'G', [s.sd || 2, i], () => L.grid((x, y) => L.assign([[x, y]], h.M)[0], BX, BY, 60)); L.che(g, G, 4, { k: .2 }); D4.X.forEach((x, n) => g.dot(...x, { r: 5, c: h.z ? C8[h.z[n]] : 'gray', ring: 'white' })); range(4, k => { const P = s.H.slice(0, i + 1).map(q => q.M[k]); g.path(P, { c: 'ink', w: 2, dash: true }); }); cents(g, h.M); g.text(-3.25, 2.45, { init: '起点：随便挑 4 个数据点', assign: '分配：每个点归最近的中心', update: '更新：中心移到平均值' }[h.ph], { align: 'left', bold: 1, fs: 16, tag: true, c: h.ph === 'update' ? 'red' : 'blue' }); s.r = [Math.ceil(i / 2), h.J]; },
        info: s => s.r ? `第 ${s.r[0]} 轮，J = <b class="no">${s.r[1] == null ? '—' : fmt(s.r[1], 1)}</b>` : ''
      },
      {
        sec: 'A k-means', title: '为什么一定会停：J 只降不升',
        q: '怎么保证它不会无限循环？',
        body: R`两步都在<b>降低同一个 J</b>：<ul><li>分配：中心不动，每个点换成最近的中心，它那一项只会变小或不变</li><li>更新：分组不动，对 \(\boldsymbol\mu_k\) 求导：\[\frac{\partial J}{\partial\boldsymbol\mu_k}=-2\sum_nz_{nk}(\mathbf x_n-\boldsymbol\mu_k)=\mathbf 0\]解得 \(\boldsymbol\mu_k\) 就是组内平均值</li></ul>J 不升，又不小于 0；分组方式只有有限多种，同一种不会重复出现（除非 J 不变），所以<b>有限步内必停</b>。但停下的地方只是局部最优，不保证全局最好。这种"固定一半、优化另一半"叫<b>坐标下降</b>。`,
        bodyS: '下楼梯的规矩只有两条：每一步都<b>不许往上</b>，楼梯也不会通到地底下。那么你迟早会停在某一级。<br>左图：一组三个点，拖动中心 \\(\\mu\\)，总分是一只碗，碗底正好在平均值。右图：真跑一次，每个"分配"和"更新"之后的 J，一级一级往下。停下的那级未必是整栋楼最低的。',
        one: '分配和更新都不会让 J 变大，所以有限步必停在局部最优。', next: '停在哪里和起点有关。起点怎么选？',
        ex: { q: R`一组数据 \(1,2,6\)。用求导找出使 \(J(\mu)=\sum(x_n-\mu)^2\) 最小的 \(\mu\)，并比较 \(\mu=2\) 时的 J。`, s: [R`\(J'=-2[(1-\mu)+(2-\mu)+(6-\mu)]=-2(9-3\mu)=0\)`, R`\(\mu=3\)，\(J=4+1+9=14\)`, R`\(\mu=2\)：\(1+0+16=17\)`], a: R`\(\mu=3\)，\(J=14\)。一般地 \(J(\mu)=J(\bar x)+N(\mu-\bar x)^2\)：\(14+3=17\) ✓` },
        scene: '2d', view: V, knobs: [{ k: 'm', label: '中心 \\(\\mu\\)', min: 0, max: 7, step: .1, val: 5.2 }],
        draw(g, s, t) {
          const X = [1, 2, 6], J = m => sum(X.map(x => (x - m) ** 2)), p = L.P(g, [0, 0, .49, 1], { title: '更新：J 对 μ 是一只碗', x: [-.3, 7.6], y: [-6, 52], at: [-.3, 0], xt: [0, 1, 2, 3, 4, 5, 6, 7], yt: [0, 14, 30, 45], xl: 'μ' }); p.clip(() => p.plot(J, -.3, 7.3, { c: 'green', w: 4 })); X.forEach(x => { p.line(x, -3.2, s.m, -3.2, { c: 'red', w: 2, a: .5 }); p.dot(x, -3.2, { r: 7, c: 'blue', ring: 'white' }); }); p.line(3, 0, 3, 14, { c: 'mut', dash: true }); p.dot(3, 14, { r: 5, c: 'green', label: '平均值 3', dy: 18 }); p.line(s.m, -3.2, s.m, J(s.m), { c: 'gold', dash: true, w: 2 }); p.dot(s.m, J(s.m), { r: 9, c: 'gold', ring: 'ink' }); p.dot(s.m, -3.2, { r: 8, c: 'gold', ring: 'ink' }); s.j = J(s.m);
          const H = s.H || (s.H = L.kmeans(D4.X, pick(D4.X, 4, rng(2)), 60).filter(h => h.J != null)), q = L.P(g, [.52, 0, 1, 1], { title: '真跑一次：每半步之后的 J', x: [-.6, H.length], y: [0, 320], yt: [0, 100, 200, 300] }), n = Math.min(H.length, 1 + Math.floor(t / .25)); H.slice(0, n).forEach((h, i) => q.rect(i - .4, 0, .8, h.J, { fill: h.ph === 'assign' ? 'blue' : 'red', fa: .75, c: null, r: 2 })); q.text(H.length - .5, 300, '蓝：分配之后\n红：更新之后', { align: 'right', bold: 1, c: 'mut' }); q.text(H.length - 1, last(H).J, fmt(last(H).J, 1), { bold: 1, dy: -12, dx: -8 });
        },
        info: s => `J(μ) = <b class="no">${fmt(s.j || 0)}</b> = 14 + 3 × (${fmt(s.m, 1)} − 3)²`
      },
      {
        sec: 'A k-means', title: '起点的选法：k-means++',
        g: { q: '同一批数据（8 团），k-means 随机挑 8 个点做起点，跑 200 次。结果会怎样？', o: ['每一次的结果都一模一样', '多数停在差的分法上', '有些会永远停不下来'], a: 1, why: '真跑 200 次，只有约 16% 找到最好的分法。两个起点落在同一团里，就很难再分开。' },
        why: ['k-means 要先给出起始中心，怎么给得有个办法。', 'k-means++ 是最常用的一种选起点方法。', '日常：开连锁店，要决定第一批店开在哪｜工业现场：常用机器学习库默认用 k-means++ 选起点'],
        q: '起始中心该怎么挑？',
        body: R`<b>k-means++</b> 让起点彼此分散：<ol><li>第一个中心随机挑一个数据点</li><li>算每个点到<b>最近的已有中心</b>的距离平方 \(D(\mathbf x_n)^2\)</li><li>按概率 \(\dfrac{D(\mathbf x_n)^2}{\sum_mD(\mathbf x_m)^2}\) 挑下一个，离得越远越可能被选中</li><li>重复，直到有 K 个</li></ol>不直接选最远的点，是为了不总挑到离群点。右图是两种办法各真跑 200 次的最终 J。实际做法：k-means++ 再加<b>多次重启</b>，取 J 最小的一次。`,
        bodyS: '往一片广场上派八个志愿者，希望八堆人每堆都分到一个。闭着眼睛派，常常两个人去了同一堆，另一堆没人管，之后也很难再调过来。<br>聪明的派法：下一个人<b>优先去离现有志愿者最远的地方</b>。右边的柱子越靠左越好，看两种派法各有多少次落在最左边。',
        one: 'k-means++：按距离平方抽下一个中心，再多跑几次取最好。', next: 'K 本身又该取多少？',
        ex: { q: R`一维数据 \(0,1,5\)，第一个中心是 0。k-means++ 选中 5 作为第二个中心的概率是多少？`, s: [R`\(D^2\)：\(0,\ 1,\ 25\)，和为 26`], a: R`\(25/26\approx0.96\)；选中 1 的概率 \(1/26\)` },
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'm', label: '选起点', opts: [['rand', '随机'], ['kpp', 'k-means++']], val: 'rand' }, { k: 'n', label: '第几次运行', min: 1, max: 200, step: 1, val: 3 }],
        draw(g, s) {
          const p = g.panel(0, .04, .6, .92, { title: s.locked ? '8 团数据' : `第 ${s.n} 次运行（空心圈是起点）`, x: BX, y: BY, free: false }); if (s.locked) { D8.X.forEach(x => p.dot(...x, { r: 4.5, c: 'gray', ring: 'white' })); return; } const R = inits(), q = R[s.m][s.n - 1]; D8.X.forEach((x, i) => p.dot(...x, { r: 4.5, c: C8[q.h.z[i]], ring: 'white' })); q.M.forEach((m, k) => { p.line(...m, ...q.h.M[k], { c: 'ink', w: 1.5, dash: true }); p.circle(...m, .13, { c: 'ink', w: 2.5 }); }); cents(p, q.h.M, { r: 9 }); [['rand', '随机起点', 'orange'], ['kpp', 'k-means++', 'green']].forEach(([n, t, c], i) => { const b = Array(8).fill(0); R[n].forEach(z => b[clamp(Math.floor((z.h.J - 8) / 8), 0, 7)]++); const h = L.P(g, [.63, i * .5 + .01, 1, i * .5 + .49], { title: `${t}：200 次的最终 J`, x: [8, 72], y: [0, 132], xt: [12, 30, 50, 70], yt: [0, 60, 120] }); b.forEach((v, k) => { h.rect(8.6 + k * 8, 0, 6.8, v, { fill: c, fa: s.m === n ? .85 : .4, c: null, r: 2 }); }); if (s.m === n) h.dot(clamp(q.h.J, 8, 71), 4, { r: 7, c: 'red', ring: 'ink' }); const ok = mean(R[n].map(z => z.h.J < R.best * 1.02 ? 1 : 0)); h.text(70, 116, `找到最好的 ${Math.round(ok * 100)}%`, { align: 'right', bold: 1, c }); }); s.r = [q.h.J, R.best];
        },
        info: s => s.r ? `这次 J = <b class="no">${fmt(s.r[0], 1)}</b>，400 次里最好的是 ${fmt(s.r[1], 1)}` : ''
      },
      {
        sec: 'A k-means', title: 'K 取多少',
        g: { q: '如果让 K 不断变大，最好的 J 会怎样？', o: ['一直下降，K = N 时等于 0', '先降后升，最低点就是正确的 K', '基本不变'], a: 0, why: '每个点自己当一组时，距离全是 0。所以不能靠"J 最小"来选 K。' },
        q: '分几组最合适？',
        body: R`最优 J 随 K 单调下降，\(K=N\) 时为 0，所以不能直接比大小。常用做法：<ul><li><b>肘部法</b>：画 J–K 曲线，找"再加一组也降不了多少"的拐弯处。直观，但拐弯常常不明显</li><li><b>轮廓系数</b>：比较点到自己组和到最近邻组的平均距离，越接近 1 越好</li><li><b>BIC</b>：用概率模型打分，自带复杂度惩罚（第 11 步）</li><li>业务需要：就是要分三档，那就取 3</li></ul>聚类没有唯一答案，K 也是一种假设。画面里每个 K 都跑了 15 次取最好。`,
        bodyS: '切蛋糕给一群客人：切两块太粗，切四块，每桌正好一块。再多切几刀，每块确实更小了，但已经是在<b>把同一桌的蛋糕切碎</b>。<br>右边曲线像一条弯着的手臂：开始陡降，过了某个点就平了。胳膊肘的位置，就是该停刀的地方。',
        one: 'J 随 K 只降不升；找"再加一组也不划算"的肘部。', next: 'k-means 对什么样的数据会失灵？',
        scene: '2d', view: V, knobs: [{ k: 'K', label: '\\(K\\)', min: 1, max: 9, step: 1, val: 2 }],
        draw(g, s) {
          const p = g.panel(0, .04, .58, .86, { title: s.locked ? '数据' : `K = ${s.K} 的最好分法`, x: BX, y: BY, free: false }); if (s.locked) { D4.X.forEach(x => p.dot(...x, { r: 5, c: 'gray', ring: 'white' })); return; } const E = elbow(), h = E[s.K - 1]; const cc = k => k < 8 ? C8[k] : 'gold'; D4.X.forEach((x, i) => p.dot(...x, { r: 5, c: cc(h.z[i]), ring: 'white' })); h.M.forEach((m, k) => { p.dot(...m, { r: 10, c: cc(k), ring: 'ink' }); p.cross(...m, { c: 'white', r: 5, w: 2.5 }); }); const q = L.P(g, [.61, .04, 1, .86], { title: '最好的 J 随 K 的变化', x: [.5, 9.5], y: [0, 560], xt: [1, 3, 5, 7, 9], yt: [0, 200, 400], xl: 'K' }); q.path(E.map((e, i) => [i + 1, e.J]), { c: 'blue', w: 3.5 }); E.forEach((e, i) => q.dot(i + 1, e.J, { r: 4.5, c: 'blue', ring: 'white' })); q.dot(s.K, h.J, { r: 9, c: 'gold', ring: 'ink' }); q.arrow(5.8, 190, 4.2, 62, { c: 'red', w: 3 }); q.text(5.9, 205, '肘部', { c: 'red', bold: 1, align: 'left', fs: 16 }); s.r = [h.J, s.K > 1 ? E[s.K - 2].J - h.J : null];
        },
        info: s => s.r ? `J = <b class="no">${fmt(s.r[0], 1)}</b>${s.r[1] == null ? '' : `，比 K − 1 时少了 ${fmt(s.r[1], 1)}`}` : ''
      },
      {
        sec: 'A k-means', title: 'k-means 的盲点',
        why: ['算法总会给出一个分组，不管它有没有道理。', '知道它暗含什么假设，才知道什么时候不能信。', '日常：按离学校的距离分学区，不管中间有没有一条河｜工业现场：长条形的划痕缺陷，会被硬切成两段'],
        q: '什么样的数据会让 k-means 失灵？',
        body: R`k-means 只看"到中心的直线距离"，等于暗中假设：<ul><li>每组都是<b>圆</b>的（各方向散得一样开）</li><li>每组<b>大小差不多</b></li><li>组与组之间用直线分开</li><li>每个点完全属于一组，没有"犹豫"</li></ul>三种数据都违反了某一条。左边是 k-means（跑 20 次取 J 最小），右边是真实分组。对策：先标准化，换特征，或者换成能描述形状、大小和不确定性的<b>混合模型</b>。`,
        bodyS: 'k-means 手里只有一样工具：<b>圆规</b>。两条细长的带子，它非要竖着切一刀，左一半右一半；一大团旁边一小团，它把大团的边角划给小团；圆环套圆，它干脆从中间劈开。<br>不是它算错了，这些分法的 J 确实最小。错在"用圆规量"这件事本身。',
        one: 'k-means 假设每组又圆又一样大；不满足就会分错。', next: '能不能让每组有自己的形状和大小？',
        scene: '2d', view: V, knobs: [{ type: 'chips', k: 'd', label: '数据', opts: Object.keys(BL).map(k => [k, BL[k][0]]), val: 'long' }],
        draw(g, s) {
          const D = BL[s.d][1], h = once('bl' + s.d, () => kbest(D.X, 2, 20, 1)), a = mean(h.z.map((v, i) => v === D.y[i] ? 1 : 0)), sw = a < .5, p = g.panel(0, .12, .495, .74, { title: 'k-means 的分组', x: BX, y: BY, free: false }), q = g.panel(.505, .12, 1, .74, { title: '真实分组', x: BX, y: BY, free: false }), m = [0, 1].map(k => LA.scale(LA.add(h.M[0], h.M[1]), .5)), w = LA.sub(h.M[1], h.M[0]); L.hline(p, w, -dot(w, m[0]), { c: 'ink', w: 2.5, dash: true, x: BX, y: BY }); D.X.forEach((x, i) => { const k = sw ? 1 - h.z[i] : h.z[i]; p.dot(...x, { r: 4.5, c: C8[k], ring: 'white' }); q.dot(...x, { r: 4.5, c: C8[D.y[i]], ring: 'white' }); }); cents(p, sw ? [h.M[1], h.M[0]] : h.M, { r: 10 }); s.r = [h.J, Math.max(a, 1 - a)];
        },
        info: s => s.r ? `J = ${fmt(s.r[0], 1)}（已是最小），和真实分组一致的点只有 <b class="no">${fmt(s.r[1] * 100, 1)}%</b>` : ''
      },
      {
        sec: 'B 混合模型', title: '高斯混合：数据是怎么"造"出来的',
        q: '怎样让每组有自己的形状和大小？',
        body: R`换一个角度：假设数据是这样<b>生成</b>的：<ol><li>按概率 \(\pi_1,\dots,\pi_K\) 抽一个组号 \(z\)</li><li>从这一组的高斯 \(\mathcal N(\boldsymbol\mu_z,\boldsymbol\Sigma_z)\) 抽出 \(\mathbf x\)</li></ol>把 \(z\) 加起来消掉，得到<b>高斯混合模型</b>（GMM）的密度：\[p(\mathbf x)=\sum_{k=1}^{K}\pi_k\,\mathcal N(\mathbf x\mid\boldsymbol\mu_k,\boldsymbol\Sigma_k)\]\(\pi_k\ge0\)，\(\sum_k\pi_k=1\)。\(z\) 我们看不到，叫<b>隐变量</b>。和第 6 章的 LDA/QDA 是同一个模型，区别只在于：那里标签已知，这里要猜。`,
        bodyS: '一台自动售货机后面有三个口味的桶，每次先<b>转一下转盘</b>决定用哪个桶，再从桶里倒出一颗糖，落点有点随机。<br>你只看见满地的糖，看不见转盘。点"遮住颜色"，就是我们真正面对的情况：要从落点反推出三个桶在哪、多大、转盘怎么分。',
        one: 'GMM：先抽组号，再从那组的高斯里抽点。', next: '看到一个点，怎么推算它来自哪一组？',
        scene: '2d', view: V, knobs: [{ k: 'a', label: '\\(\\pi_1\\)（蓝）', min: .1, max: .8, step: .05, val: .5 }, { type: 'chips', k: 'h', label: '组号', opts: [['0', '显示颜色'], ['1', '遮住颜色']], val: '0' }, { type: 'button', label: '重新生成', on(s) { s.sd = (s.sd || 1) + 1; s.t0 = null; } }],
        draw(g, s, t) {
          const pi = [s.a, (1 - s.a) * .6, (1 - s.a) * .4], M = [[-1.5, .8], [1.3, 1], [.6, -1.2]], S = [[[.6, .42], [.42, .45]], [[.15, 0], [0, .3]], [[.9, -.25], [-.25, .18]]], P = L.memo(s, 'P', [s.a, s.sd || 1], () => { const r = rng(60 + (s.sd || 1)); s.t0 = null; return range(220, () => { const u = r(), z = u < pi[0] ? 0 : u < pi[0] + pi[1] ? 1 : 2; return { z, x: r.mvn(M[z], S[z]) }; }); }); if (s.t0 == null || t < s.t0) s.t0 = t; const n = Math.min(220, Math.floor((t - s.t0) * 9) + 1), hid = s.h === '1', p = g.panel(0, .04, .7, .96, { title: `已生成 ${n} 个点`, x: BX, y: BY, free: false }); if (!hid) M.forEach((m, k) => p.clip(() => { p.cov(m, S[k], 1, { c: C8[k], w: 2.5 }); p.cov(m, S[k], 2, { c: C8[k], w: 1.5, dash: true }); })); p.clip(() => P.slice(0, n).forEach((q, i) => p.dot(...q.x, { r: i === n - 1 ? 9 : 4.5, c: hid ? 'gray' : C8[q.z], ring: i === n - 1 ? 'ink' : 'white' }))); const c = [0, 1, 2].map(k => P.slice(0, n).filter(q => q.z === k).length / n), q = g.panel(.72, .2, 1, .8, { title: g.narrow ? '各组比例' : '抽到每组的比例', x: [0, 3], y: [0, g.narrow ? 1.3 : 1.05], pad: { b: 30, l: 14, r: 14 } }); pi.forEach((v, k) => { q.rect(k + .16, 0, .68, c[k], { fill: hid ? 'gray' : C8[k], fa: .7, c: null, r: 3 }); q.line(k + .08, v, k + .92, v, { c: 'ink', w: 3 }); q.text(k + .5, 0, g.narrow ? `π${'₁₂₃'[k]}` : `π${'₁₂₃'[k]}=${fmt(v)}`, { dy: 15, bold: 1, fs: 12 }); q.text(k + .5, Math.max(c[k], v), fmt(c[k]), { dy: -13, bold: 1, c: hid ? 'mut' : C8[k] }); }); s.n = n;
        },
        info: s => `短横线是设定的 \\(\\pi_k\\)，柱子是 ${s.n || 0} 个点里的实际比例`
      },
      {
        sec: 'B 混合模型', title: '责任：这个点几成像你、几成像我',
        g: { q: '两组高斯，中心在 0 和 3，宽度相同，但第 1 组人数占 60%。x = 1.5 正好在中间，它更像哪组？', o: ['更像第 1 组', '一样像，各 50%', '更像第 2 组'], a: 0, why: '两组的密度在中点相等，但第 1 组人更多，先验更大，后验就是 60% 对 40%。' },
        q: '看到一个点，怎么推算它来自哪组？',
        body: R`用贝叶斯公式，算出组号的后验概率，叫第 k 组对这个点的<b>责任</b>：\[\gamma_{nk}=p(z=k\mid\mathbf x_n)=\frac{\pi_k\,\mathcal N(\mathbf x_n\mid\boldsymbol\mu_k,\boldsymbol\Sigma_k)}{\sum_j\pi_j\,\mathcal N(\mathbf x_n\mid\boldsymbol\mu_j,\boldsymbol\Sigma_j)}\]分子：人数比例 × 这组在此处的密度；分母就是 \(p(\mathbf x_n)\)。每个点的责任加起来等于 1。和 k-means 的 0/1 不同，这是<b>软分配</b>：靠近中心接近 1，在两组之间就分摊。拖动 x 看比例怎么变。`,
        bodyS: '桌上有一颗糖，可能是哥哥掉的，也可能是弟弟掉的。看它离谁的座位近，再看<b>谁平时掉得多</b>，两样一乘，得出"八成是哥哥，两成是弟弟"。<br>拖动金线，两座小山在金线处的高度之比，就是下面红蓝条的比例。金线走到两座山一样高的地方，条子才对半开。',
        one: '责任 γ = 先验 × 密度，再归一化；每个点加起来是 1。', next: '有了模型，参数 π、μ、Σ 怎么从数据里学？',
        ex: { q: R`\(\pi=(0.6,0.4)\)，\(\mu=(0,3)\)，\(\sigma=1\)。求 \(x=1\) 的两个责任。`, s: [R`\(\mathcal N(1|0,1)=0.2420\)，\(\mathcal N(1|3,1)=0.0540\)`, R`分子：\(0.6\times0.2420=0.1452\)，\(0.4\times0.0540=0.0216\)`, R`分母：\(p(1)=0.1668\)`], a: R`\(\gamma_1=0.871,\ \gamma_2=0.129\)` },
        scene: '2d', view: V, knobs: [{ k: 'x', label: '\\(x\\)', min: -3, max: 6, step: .1, val: 1.5 }, { k: 'p', label: '\\(\\pi_1\\)', min: .05, max: .95, step: .05, val: .6 }],
        draw(g, s) {
          const a = x => s.p * gauss(x, 0, 1), b = x => (1 - s.p) * gauss(x, 3, 1), x = s.x, A = a(x), B = b(x), c = A / (A + B), p = L.P(g, [0, 0, 1, .7], { title: s.locked ? '两组的中心在 0 和 3' : 'πₖ·N(x | μₖ, 1)，虚线是总和 p(x)', x: [-3.4, 6.4], y: [-.012, .42], at: [-3.4, 0], xt: [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6], yt: [0, .1, .2, .3, .4], yn: 1, xl: 'x' }); if (s.locked) { p.line(x, 0, x, .4, { c: 'gold', w: 3 }); p.dot(0, 0, { r: 8, c: 'blue', ring: 'ink' }); p.dot(3, 0, { r: 8, c: 'red', ring: 'ink' }); p.text(x, .385, 'x = 1.5', { dx: 34, bold: 1, c: 'gold' }); return; } p.plot(a, -3.4, 6.4, { c: 'blue', w: 3.5, area: 0 }); p.plot(b, -3.4, 6.4, { c: 'red', w: 3.5, area: 0 }); p.plot(u => a(u) + b(u), -3.4, 6.4, { c: 'ink', w: 2.5, dash: true }); p.line(x, 0, x, .4, { c: 'gold', w: 3 }); p.dot(x, A, { r: 7, c: 'blue', ring: 'ink' }); p.dot(x, B, { r: 7, c: 'red', ring: 'ink' }); const f = x > 3.8 ? ['right', -12] : ['left', 12]; p.text(x, .385, `蓝 ${fmt(A, 4)}　红 ${fmt(B, 4)}`, { align: f[0], dx: f[1], bold: 1, tag: true }); g.text(0, 1.95, '责任', { align: 'left', bold: 1, fs: 16 }); g.rect(0, .7, 10 * c, .95, { fill: 'blue', fa: .75, c: null, r: 0 }); g.rect(10 * c, .7, 10 * (1 - c), .95, { fill: 'red', fa: .75, c: null, r: 0 }); if (c > .1) g.text(5 * c, 1.17, 'γ₁ = ' + fmt(c, 3), { bold: 1, fs: 17, tag: true }); if (c < .9) g.text(10 * c + 5 * (1 - c), 1.17, 'γ₂ = ' + fmt(1 - c, 3), { bold: 1, fs: 17, tag: true }); s.r = [A, B, c];
        },
        info: s => s.r ? `γ₁ = ${fmt(s.r[0], 4)} / (${fmt(s.r[0], 4)} + ${fmt(s.r[1], 4)}) = <b class="no">${fmt(s.r[2], 3)}</b>` : ''
      },
      {
        sec: 'B 混合模型', title: '为什么没有闭式解',
        why: ['单个高斯的最大似然，求平均就行（第 4 章）。', '混合之后公式卡住了，卡在哪里，EM 就从哪里入手。', '日常：先有鸡还是先有蛋｜工业现场：知道每个零件出自哪台机床，就能算机床偏差；反过来也一样；两样都不知道就难办'],
        q: '照老办法求导令零，为什么行不通？',
        body: R`对数似然是<b>和的对数</b>：\[\ln p(\mathbf X)=\sum_n\ln\Big(\sum_k\pi_k\,\mathcal N(\mathbf x_n\mid\boldsymbol\mu_k,\boldsymbol\Sigma_k)\Big)\]对数进不到里层的求和号里面，拆不开。对 \(\boldsymbol\mu_k\) 求导令零，得到：\[\boldsymbol\mu_k=\frac{\sum_n\gamma_{nk}\mathbf x_n}{\sum_n\gamma_{nk}}\]看起来是加权平均，可右边的 \(\gamma_{nk}\) 又要用 \(\boldsymbol\mu_k\) 来算：<b>循环依赖</b>。左图是一维数据（两组，\(\pi,\sigma\) 固定）的对数似然：两个对称的山峰，不是凸问题。`,
        bodyS: '知道每颗糖来自哪个桶，就能算出桶的位置；知道桶的位置，就能猜出糖来自哪个桶。<b>两样都不知道</b>，就互相卡住。<br>左边的地形有两座一样高的山：把"第 1 组""第 2 组"的名字对调，得分完全一样。拖动两个中心，看右边最粗的总密度曲线什么时候最贴合下面的点。',
        one: '对数卡在求和外面，μ 和 γ 互相依赖，没有闭式解。', next: '用最大似然训练混合模型，要提防什么？',
        hard: R`对 \(\boldsymbol\mu_k\) 求导：\[\frac{\partial\ln p}{\partial\boldsymbol\mu_k}=\sum_n\frac{\pi_k\mathcal N_{nk}}{\sum_j\pi_j\mathcal N_{nj}}\,\boldsymbol\Sigma_k^{-1}(\mathbf x_n-\boldsymbol\mu_k)=\boldsymbol\Sigma_k^{-1}\sum_n\gamma_{nk}(\mathbf x_n-\boldsymbol\mu_k)\]中间那个分数正好就是责任 \(\gamma_{nk}\)。令它为零，两边乘 \(\boldsymbol\Sigma_k\)，移项即得加权平均。`,
        scene: '2d', view: V, knobs: [{ k: 'a', label: '\\(\\mu_1\\)', min: -2.8, max: 2.8, step: .1, val: .4 }, { k: 'b', label: '\\(\\mu_2\\)', min: -2.8, max: 2.8, step: .1, val: 1.8 }, { type: 'button', label: '两组名字对调', on(s) { const a = s.a; s.a = s.b; s.b = a; } }],
        draw(g, s) {
          const G = s.G || (s.G = L.grid(LL2, [-3, 3], [-3, 3], 48)), hi = s.hi || (s.hi = Math.max(...G.V.flat())), p = L.P(g, [0, .05, .5, .9], { title: '对数似然（越绿越高）', x: [-3, 3], y: [-3, 3], xt: [-2, 0, 2], yt: [-2, 0, 2], xl: 'μ₁', yl: 'μ₂' }); L.hp(p, G, 'green', .7, 2.4, 0, { lo: hi - 170, hi }); L.contour(p, G, [150, 120, 90, 65, 45, 28, 14, 5].map(v => hi - v), { c: 'white', w: 1.4 }); p.line(-3, -3, 3, 3, { c: 'mut', dash: true }); p.dot(s.a, s.b, { r: 9, c: 'gold', ring: 'ink' }); const q = L.P(g, [.53, .2, 1, .76], { title: '数据（竖线）和当前密度', x: [-3.2, 3.6], y: [-.06, .5], at: [-3.2, 0], xt: [-2, 0, 2], xl: 'x' }); GX1.forEach(x => q.line(x, -.05, x, -.005, { c: 'mut', w: 1.5 })); q.plot(x => .5 * gauss(x, s.a, .6), -3.2, 3.6, { c: 'blue', w: 2.5, area: 0 }); q.plot(x => .5 * gauss(x, s.b, .6), -3.2, 3.6, { c: 'red', w: 2.5, area: 0 }); q.plot(x => .5 * gauss(x, s.a, .6) + .5 * gauss(x, s.b, .6), -3.2, 3.6, { c: 'ink', w: 3 }); s.r = [LL2(s.a, s.b), hi];
        },
        info: s => s.r ? `对数似然 <b class="no">${fmt(s.r[0], 1)}</b>，格点上最高约 ${fmt(s.r[1], 1)}` : '',
        note: '为了能画成平面图，两组的 π 都固定为 0.5，σ 固定为 0.6，只留两个均值。'
      },
      {
        sec: 'B 混合模型', title: '两个要提防的地方',
        g: { q: '让第 2 组的中心正好压在某一个数据点上，再让它的方差趋近于 0。对数似然会怎样？', o: ['不断下降', '趋于一个固定值', '趋于正无穷'], a: 2, why: '在那一个点上密度约为 1/σ，可以无限大；其他点有第 1 组兜底，不会是 0。' },
        q: '用最大似然训练混合模型，要提防什么？',
        body: R`<b>奇异性</b>：一个分量坍缩到单个点上，\(\boldsymbol\mu_k=\mathbf x_n\)，\(\sigma_k\to0\)，这一点的密度 \(\frac{1}{\sqrt{2\pi}\sigma_k}\to\infty\)，对数似然无上界，而模型毫无用处。单个高斯不会这样，因为离开那个点的数据密度会变成 0。对策：<ul><li>方差设下限，或 \(\boldsymbol\Sigma_k+\epsilon\mathbf I\)</li><li>给 \(\boldsymbol\Sigma_k\) 加先验（MAP）</li><li>发现坍缩就重新初始化</li></ul><b>标签互换</b>：把 K 个组的名字随便调换，似然不变，所以同样好的解至少有 \(K!\) 个。组号本身没有意义，比较两次结果前要先对齐。`,
        bodyS: '考试只看"最高单科分"时，有人钻空子：<b>只背一道题</b>，那道题得无穷多分，其他全交给同桌。总分冲上天，但他什么也没学会。<br>拖动宽度往左：红色的山缩成一根针，扎在一个点上，右边的得分没有尽头地往上爬。',
        one: '分量坍缩到一个点，似然冲向无穷；要给方差设下限。', next: '怎么公平地比较 K = 2 和 K = 5 的混合模型？',
        ex: { q: 'K = 3 的 GMM 找到了一个最大似然解。同样好的解至少还有几个？', s: [R`把 3 个组重新命名有 \(3!=6\) 种方式，每种似然相同`], a: '一共 6 个，除去自己还有 5 个' },
        scene: '2d', view: V, knobs: [{ k: 'e', label: '\\(\\log_{10}\\sigma_2\\)', min: -14, max: 0, step: .2, val: -.4 }],
        draw(g, s) {
          const c = SG[4], sg = 10 ** (s.locked ? -.3 : s.e), ll = v => sum(SG.map(x => Math.log(.5 * gauss(x, .1, 1.3) + .5 * gauss(x, c, v) + 1e-300))), p = L.P(g, [0, 0, .58, 1], { title: '密度（红：第 2 组，压在一个点上）', x: [-3.4, 3.6], y: [-.16, 2.3], at: [-3.4, 0], xt: [-3, -2, -1, 0, 1, 2, 3], yt: [0, .5, 1, 1.5, 2], yn: 1, xl: 'x' }), f = x => .5 * gauss(x, .1, 1.3), h = x => .5 * gauss(x, c, sg); p.plot(f, -3.4, 3.6, { c: 'blue', w: 3, area: 0 }); p.clip(() => { const w = Math.max(5 * sg, 1e-3), P = range(121, i => { const x = c - w + 2 * w * i / 120; return [x, Math.min(3, h(x))]; }); p.path([[-3.4, 0], ...P.filter(q => q[0] > -3.4 && q[0] < 3.6), [3.6, 0]], { c: 'red', w: 3 }); }); SG.forEach((x, i) => p.dot(x, -.08, { r: 5, c: i === 4 ? 'red' : 'ink', ring: 'white' })); if (s.locked) return; const q = L.P(g, [.61, 0, 1, 1], { title: '对数似然', x: [-14.4, .4], y: [-27, 7], at: [-14.4, -27], xt: [-12, -8, -4, 0], yt: [-25, -20, -15, -10, -5, 0, 5], xl: 'lg σ₂' }); q.path(range(141, i => { const e = -14 + i / 10; return [e, ll(10 ** e)]; }), { c: 'green', w: 4 }); q.dot(s.e, ll(sg), { r: 9, c: 'gold', ring: 'ink' }); s.r = [sg, ll(sg), h(c)];
        },
        info: s => s.r ? `σ₂ = ${s.r[0].toPrecision(2)}，尖峰高度 ${s.r[2] > 1000 ? s.r[2].toExponential(1) : fmt(s.r[2])}，对数似然 <b class="no">${fmt(s.r[1])}</b>。σ₂ 每缩小 10 倍，最终多 2.30` : ''
      },
      {
        sec: 'C 怎么选', title: '用 BIC 选 K，再比一比两种方法',
        q: '怎么公平地比较不同的 K？用哪种方法？',
        body: R`K 越大，似然越高。<b>BIC</b> 给参数个数 \(P\) 罚款，取最小：\[\mathrm{BIC}=-2\ln\hat L+P\ln N\]\(\hat L\) 是最大似然。D 维完整协方差的 GMM：\(P=(K-1)+KD+K\frac{D(D+1)}2\)。<table><tr><th></th><th>k-means</th><th>GMM</th></tr><tr><td>分配</td><td>硬，0/1</td><td>软，责任</td></tr><tr><td>形状</td><td>圆，等大</td><td>任意椭圆</td></tr><tr><td>给出</td><td>分组</td><td>密度，可生成、找异常</td></tr><tr><td>代价</td><td>快</td><td>慢，怕坍缩</td></tr></table>常见做法：先跑 k-means，用它的结果初始化 GMM。`,
        bodyS: '买家具：多一件更舒服，但每件都<b>占地方</b>。只看舒服，会把家塞满；把"占地费"算进去，才知道几件刚好。<br>右边蓝线是"还有多少没拟合好"（越低越好），一直在降；橙线加上了占地费，降到某处又往上翘。最低的地方，就是最划算的组数。',
        one: 'BIC = −2lnL + P·lnN，取最小；GMM 比 k-means 多了形状和软分配。', next: '一直说"用 GMM 拟合"，到底怎么拟合？下一章：EM 算法。',
        ex: { q: R`画面里 N = 160，二维。K = 2 时 \(\ln\hat L=-446.8\)，K = 3 时 \(-381.2\)。算参数个数和 BIC，选哪个？`, s: [R`\(K=2\)：\(P=1+4+6=11\)；\(K=3\)：\(P=2+6+9=17\)`, R`\(\ln160=5.075\)`, R`\(K=2\)：\(893.6+55.8=949.4\)`, R`\(K=3\)：\(762.4+86.3=848.7\)`], a: '选 K = 3，BIC 小得多' },
        scene: '2d', view: V, knobs: [{ k: 'K', label: '\\(K\\)', min: 1, max: 6, step: 1, val: 3 }],
        draw(g, s) {
          const B = bic(), b = B[s.K - 1], p = g.panel(0, .04, .58, .86, { title: `K = ${s.K} 的高斯混合（椭圆 1σ、2σ）`, x: BX, y: BY, free: false }); D3.X.forEach((x, i) => { const r = b.e.g[i], k = r.indexOf(Math.max(...r)); p.dot(...x, { r: 4.5, c: C8[k], a: .35 + .65 * r[k], ring: 'white' }); }); p.clip(() => b.e.p.mu.forEach((m, k) => { p.cov(m, b.e.p.S[k], 1, { c: C8[k], w: 3 }); p.cov(m, b.e.p.S[k], 2, { c: C8[k], w: 1.6, dash: true }); })); const q = L.P(g, [.61, .04, 1, .86], { title: '橙：BIC　蓝：−2 ln L', x: [.6, 6.4], y: [700, 1080], xt: [1, 2, 3, 4, 5, 6], yt: [700, 800, 900, 1000], xl: 'K', pad: { l: 46 } }); q.path(B.map(z => [z.K, -2 * z.e.ll]), { c: 'blue', w: 3 }); q.path(B.map(z => [z.K, z.bic]), { c: 'orange', w: 4 }); B.forEach(z => { q.dot(z.K, z.bic, { r: 4.5, c: 'orange', ring: 'white' }); q.dot(z.K, -2 * z.e.ll, { r: 4, c: 'blue', ring: 'white' }); }); q.dot(s.K, b.bic, { r: 9, c: 'gold', ring: 'ink' }); q.line(s.K, b.bic, s.K, -2 * b.e.ll, { c: 'red', w: 2.5 }); s.r = b;
        },
        info: s => s.r ? `P = ${s.r.P} 个参数，罚款 ${fmt(s.r.P * Math.log(160), 1)}（红线），BIC = <b class="no">${fmt(s.r.bic, 1)}</b>` : ''
      }
    ],
    quiz: [
      { q: 'k-means 的更新步把中心移到组内平均值，是因为？', o: ['平均值最容易计算，没有别的原因', '平均值使组内距离平方和最小', '平均值会落在某个数据点上', '这样能保证找到全局最优'], a: 1, e: R`固定分组，对 \(\boldsymbol\mu_k\) 求导令零，解就是组内平均值。它保证 J 不升，但不保证全局最优。` },
      { q: '两次运行 k-means（不同起点）得到 J = 52 和 J = 47。应该？', o: ['把两次的中心逐个取平均', '两个都不可信，数据没有分组', '程序有错，两次的 J 应相同', '保留 J = 47 的结果，可以再多跑几次'], a: 3, e: '不同起点会停在不同的局部最优。同一个 K 下，J 小的更好，所以常用多次重启取最小。' },
      { q: R`GMM 中，一个点的责任 \(\gamma_{n1}=0.5,\ \gamma_{n2}=0.5\)。说明？`, o: ['两组对它的解释力相同', '两个分量的中心完全重合', '两个分量分到的样本数量相同，也就是混合比例相等', '这个点是一个离群点'], a: 0, e: R`责任相等只说明 \(\pi_1\mathcal N_1=\pi_2\mathcal N_2\)。人数可以不等，只要密度的差别正好抵消。` },
      { q: 'GMM 的对数似然为什么没有闭式最大值？', o: ['混合后的高斯密度处处不可导', '数据量太大，内存装不下全部样本', '对数里套着求和，拆不开', '协方差矩阵不对称，求不了逆'], a: 2, e: R`\(\ln\sum_k\) 拆不开；求导得到的式子里 \(\gamma_{nk}\) 又含有未知参数，只能迭代。` },
      { q: '训练 GMM 时对数似然突然冲到非常大，某个分量的方差接近 0。最可能是？', o: ['找到了全局最优，应该保留它', '一个分量坍缩到了单个（或几个重合的）数据点上', '学习率设得太大，迭代发散', 'K 取得太小，分量不够用'], a: 1, e: '这是奇异性：分量缩到一个（或几个重合的）点上。应该给方差设下限或加先验，再重新初始化这个分量。' },
      { q: '数据是两条互相平行的细长带子，想自动分成两条。最合适的是？', o: ['完整协方差的 GMM，K = 2', 'k-means，K = 2，多跑几次', 'k-means，K 取很大', 'k 近邻'], a: 0, e: 'k-means 假设各方向散布相同，会横着切断长带。GMM 每个分量有自己的协方差，可以是细长椭圆。k 近邻需要标签。' }
    ],
    drills: [
      { q: R`一维数据 \(0,1,4,5,9\)，K = 2。分别从 \(\mu=(0,4)\) 和 \(\mu=(5,9)\) 出发跑 k-means，比较最终的 J。`, en: R`One-dimensional data \(0,1,4,5,9\), K = 2. Run k-means starting from \(\mu=(0,4)\) and from \(\mu=(5,9)\), and compare the final values of J.`, s: [R`起点 \((0,4)\)，分界 2：\(\{0,1\},\{4,5,9\}\)；更新 \(\mu=(0.5,6)\)，分界 3.25，不变`, R`\(J=0.25+0.25+4+1+9=14.5\)`, R`起点 \((5,9)\)，分界 7：\(\{0,1,4,5\},\{9\}\)；更新 \(\mu=(2.5,9)\)，分界 5.75，不变`, R`\(J=6.25+2.25+2.25+6.25+0=17\)`], a: '两个都收敛，但 14.5 < 17，第二个只是局部最优' },
      { q: R`一维 GMM：\(\pi=(0.5,0.5)\)，第 1 组 \(\mathcal N(0,1)\)，第 2 组均值 2、方差 4。求 \(x=1\) 的责任。`, en: R`One-dimensional GMM: \(\pi=(0.5,0.5)\), component 1 is \(\mathcal N(0,1)\), component 2 has mean 2 and variance 4. Compute the responsibilities for \(x=1\).`, s: [R`\(\mathcal N(1|0,1)=0.3989\,e^{-0.5}=0.2420\)`, R`\(\mathcal N(1|2,4)=\frac{0.3989}{2}e^{-1/8}=0.1995\times0.8825=0.1760\)`, R`先验相等，直接按密度归一化`], a: R`\(\gamma_1=0.2420/0.4180=0.579\)，\(\gamma_2=0.421\)` },
      { q: R`证明：GMM 中若把 K 个分量的协方差都设成 \(\epsilon\mathbf I\) 且 \(\epsilon\to0\)，责任趋于 0/1，变成 k-means 的分配。`, en: R`Show that if all K components of a GMM have covariance \(\epsilon\mathbf I\) and \(\epsilon\to0\), the responsibilities tend to 0 or 1 and become the k-means assignment.`, s: [R`\(\gamma_{nk}\propto\pi_k\exp\!\big(-\frac{\|\mathbf x_n-\boldsymbol\mu_k\|^2}{2\epsilon}\big)\)，归一化常数各组相同，约掉`, R`设最近的中心是 \(j\)，对其他 \(k\)：\(\frac{\gamma_{nk}}{\gamma_{nj}}=\frac{\pi_k}{\pi_j}\exp\!\big(-\frac{d_k^2-d_j^2}{2\epsilon}\big)\)`, R`\(d_k^2-d_j^2\gt0\)，所以 \(\epsilon\to0\) 时比值趋于 0`], a: R`最近的中心责任为 1，其余为 0，与 \(\pi_k\) 无关，就是 k-means 的分配步` },
      { q: R`N = 100 个二维点。GMM（完整协方差）的 \(\ln\hat L\)：K=1 时 \(-350\)，K=2 时 \(-310\)，K=3 时 \(-302\)。用 BIC 选 K（\(\ln100=4.605\)）。`, en: R`N = 100 two-dimensional points. The values of \(\ln\hat L\) for a GMM (full covariance) are \(-350\) for K=1, \(-310\) for K=2 and \(-302\) for K=3. Choose K using the BIC (\(\ln100=4.605\)).`, s: [R`\(P=6K-1\)：\(5,\ 11,\ 17\)`, R`K=1：\(700+23.0=723.0\)`, R`K=2：\(620+50.7=670.7\)`, R`K=3：\(604+78.3=682.3\)`], a: 'K = 2。第三个分量提高的似然不够付参数的罚款' }
    ],
    summary: [
      { t: 'k-means 目标', d: '到自己中心的距离平方和', f: R`J=\sum_{n,k}z_{nk}\|\mathbf x_n-\boldsymbol\mu_k\|^2` },
      { t: '两步循环', d: '分到最近，移到平均；J 只降不升', f: R`\boldsymbol\mu_k=\tfrac1{N_k}\sum_{z_n=k}\mathbf x_n` },
      { t: 'k-means++', d: '按距离平方抽起点，多次重启', f: R`p_n\propto D(\mathbf x_n)^2` },
      { t: 'GMM', d: '先抽组号，再抽点', f: R`p(\mathbf x)=\sum_k\pi_k\mathcal N(\mathbf x|\boldsymbol\mu_k,\boldsymbol\Sigma_k)` },
      { t: '责任', d: '组号的后验概率，软分配', f: R`\gamma_{nk}=\frac{\pi_k\mathcal N_{nk}}{\sum_j\pi_j\mathcal N_{nj}}` },
      { t: '选 K', d: '肘部或 BIC', f: R`-2\ln\hat L+P\ln N` }
    ],
    read: [
      { b: 'bishop', s: '9.1–9.2 节', t: '读 k-means 和高斯混合' },
      { b: 'pml1', s: '21.3–21.4 节', t: '读 k-means、k-means++ 和混合模型聚类' }
    ]
  });
})();
