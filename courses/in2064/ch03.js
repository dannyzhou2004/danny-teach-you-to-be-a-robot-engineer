/* IN2064 第 3 章：参数估计。一枚硬币讲完 MLE、MAP、贝叶斯后验和后验预测，再搬到高斯上 */
(function () {
  const L = LIB_in2064, { fmt, seg, rng, range, sum, mean, gauss, clamp } = LA, V = { x: [0, 10], y: [0, 8] };
  const D10 = [1, 1, 0, 1, 1, 1, 0, 1, 0, 1]; /* 7 正 3 反 */
  const coin = (g, x, y, v, o = {}) => { g.dot(x, y, { r: o.r || 17, c: v ? 'gold' : 'gray', ring: 'ink', a: o.a, w: 1.5 }); g.text(x, y, v ? '正' : '反', { bold: 1, c: 'white', bg: false, fs: o.fs || 14, a: o.a }); };
  const XG = [4.1, 5.2, 5.6, 6.3, 7.8]; const xb = mean(XG), s2 = mean(XG.map(v => (v - xb) ** 2));
  const mode = (a, b) => a + b > 2 ? clamp((a - 1) / (a + b - 2), 0, 1) : .5;

  RCI.chapter(3, {
    title: '参数估计', en: 'Parameter Estimation: MLE, MAP, Bayes',
    intro: { need: '第 1 章的贝叶斯公式、独立同分布、高斯分布。导数会用到，第 2 步从头讲。', goals: ['写出一批独立数据的似然和对数似然', '用"取对数、求导、令其为 0"推导最大似然估计', '用 Beta 先验算出硬币的后验、MAP 和后验预测', '推导高斯均值和方差的最大似然估计', '说明 MAP 的先验为什么等于给损失加了一个惩罚项'] },
    steps: [
      {
        sec: 'A 最大似然', title: '哪个参数最能解释数据',
        why: ['kNN 要背下全部数据；这里只想留下一个数字：正面的概率 θ。', '给每个 θ 打分：如果它是真的，眼前这批数据出现的可能有多大。', '日常：投了 10 次篮进 7 个，估命中率｜工业现场：抽检 1000 个零件坏了 12 个，估这条产线的次品率'],
        q: '一枚硬币抛 10 次，7 正 3 反。它出正面的概率 θ 是多少？',
        body: R`每次抛出正面的概率是 \(\theta\)，反面是 \(1-\theta\)，各次独立（第 1 章的 i.i.d.），所以整批数据 \(\mathcal D\) 的概率是<b>连乘</b>：\[p(\mathcal D\mid\theta)=\theta^{N_1}(1-\theta)^{N_0}\]\(N_1,N_0\) 是正、反面次数。数据已经定了，把它看成 \(\theta\) 的函数，就叫<b>似然</b>（likelihood）。让似然最大的 \(\theta\) 叫<b>最大似然估计</b>（MLE）。拖动 \(\theta\)，看每次抛掷的概率柱和它们的乘积。`,
        bodyS: '破案时，侦探逐个检查嫌疑人："如果是他干的，现场留下这些痕迹的可能性有多大？"可能性最大的，嫌疑最重。<br>这里每个 \\(\\theta\\) 是一个嫌疑人，10 枚硬币是现场。\\(\\theta=0.1\\) 的嫌疑人很难抛出 7 个正面，得分很低。拖动 \\(\\theta\\)，下面的曲线就是每个嫌疑人的得分。',
        one: '似然 = 假设参数是 θ 时，眼前这批数据出现的概率。', next: '看图能猜到最高点在 0.7，怎么算出来？',
        ex: { q: R`抛 3 次：正、正、反。比较 \(\theta=0.5\) 和 \(\theta=\tfrac23\) 的似然。`, s: [R`似然 \(=\theta^2(1-\theta)\)`, R`\(\theta=0.5\)：\(0.25\times0.5=0.125\)`, R`\(\theta=\tfrac23\)：\(\tfrac49\times\tfrac13=\tfrac{4}{27}=0.148\)`], a: R`\(\tfrac23\) 的似然更大，更能解释这批数据` },
        mis: R`似然是 θ 的概率分布——把所有 θ 的似然加起来（积分）并不等于 1。它是"给定 θ 时数据的概率"，方向和 \(p(\theta\mid\mathcal D)\) 相反。`,
        scene: '2d', view: V, knobs: [{ k: 'th', label: '\\(\\theta\\)', min: .02, max: .98, step: .01, val: .3 }],
        draw(g, s, t) {
          const th = s.th, f = q => q ** 7 * (1 - q) ** 3; D10.forEach((v, i) => { const x = .75 + i * .94, p = v ? th : 1 - th; coin(g, x, 7.4, v); g.rect(x - .25, 5.05, .5, 1.7 * p, { fill: v ? 'gold' : 'gray', fa: .75, c: null, r: 3 }); g.text(x, 5.05, fmt(p), { fs: 12, dy: 12, c: 'mut' }); if (i) g.text(x - .47, 5.35, '×', { c: 'mut', bold: 1 }); });
          const p = L.P(g, [0, .44, 1, 1], { title: '似然：10 个数乘起来', x: [0, 1], y: [0, .00245], xt: [0, .2, .4, .6, .8, 1], xl: 'θ' }); p.plot(f, 0, 1, { c: 'blue', w: 3.5, area: 0, fa: .12 }); p.line(th, 0, th, f(th), { c: 'gold', dash: true }); p.dot(th, f(th), { r: 9, c: 'gold', ring: 'ink' }); if (t > 1) { p.line(.7, 0, .7, f(.7), { c: 'green', dash: true, a: .8 }); p.text(.7, f(.7), '最高点在 0.7', { c: 'green', bold: 1, dy: -13 }); }
        },
        info: s => `\\(${fmt(s.th)}^7\\times${fmt(1 - s.th)}^3\\) = <b>${(s.th ** 7 * (1 - s.th) ** 3).toExponential(2).replace('-', '−')}</b>　（最大值 ${(.7 ** 7 * .3 ** 3).toExponential(2).replace('-', '−')}）`
      },
      {
        sec: 'A 最大似然', title: '取对数、求导、令其为零',
        why: ['成百上千个小数连乘，会小到计算机存不下。', '取对数把连乘变成连加，最高点的位置不变，求导也简单。', '日常：地震震级、分贝都是取了对数的数｜工业现场：所有训练程序里写的都是对数似然'],
        q: '最高点在哪里，怎么算出来？',
        body: R`<b>导数</b>就是曲线在某点的坡度：上坡为正，下坡为负，山顶处坡度为 0。\(\ln\) 是单调上升的，取对数不会改变山顶的位置：\[\ell(\theta)=\ln p(\mathcal D\mid\theta)=N_1\ln\theta+N_0\ln(1-\theta)\]用到两条求导规则：\((\ln\theta)'=\frac1\theta\)，\((\ln(1-\theta))'=-\frac1{1-\theta}\)。令坡度为 0，解出\[\hat\theta_{\text{MLE}}=\frac{N_1}{N_1+N_0}\]正面次数除以总次数，和直觉一致。这套三步法是整门课推导的基本功。`,
        bodyS: '蒙着眼睛爬山，怎么知道到顶了？用脚感觉坡度：往右是上坡就继续往右，变成下坡就走过头了，<b>脚下平了</b>就是山顶。<br>红色的短线就是脚下的坡。拖动 \\(\\theta\\)，看它什么时候放平。取对数相当于把整座山压矮、拉平缓一点，山变了样子，山顶还在同一个位置。',
        one: '取对数 → 求导 → 令其为 0，解出最大似然估计。', next: '这个答案总是合理吗？只抛两次会怎样？',
        hard: R`\[\begin{aligned}\frac{d\ell}{d\theta}&=\frac{N_1}{\theta}-\frac{N_0}{1-\theta}=0\\ N_1(1-\theta)&=N_0\,\theta\\ N_1&=(N_1+N_0)\,\theta\end{aligned}\]所以 \(\hat\theta=\frac{N_1}{N_1+N_0}\)。再看二阶导 \(-\frac{N_1}{\theta^2}-\frac{N_0}{(1-\theta)^2}<0\)，处处向下弯，因此这一点确实是最高点。`,
        ex: { q: '抛 50 次，18 次正面。写出对数似然并求 MLE。', s: [R`\(\ell(\theta)=18\ln\theta+32\ln(1-\theta)\)`, R`\(\ell'(\theta)=\frac{18}{\theta}-\frac{32}{1-\theta}=0\)`, R`\(18(1-\theta)=32\theta\Rightarrow\theta=\frac{18}{50}\)`], a: R`\(\hat\theta=0.36\)` },
        mis: '对数似然是负数，说明算错了——概率小于 1，取对数自然是负的。只比较大小，不看正负。',
        scene: '2d', view: V, knobs: [{ k: 'th', label: '\\(\\theta\\)', min: .15, max: .96, step: .01, val: .35 }],
        draw(g, s, t) {
          const l = q => 7 * Math.log(q) + 3 * Math.log(1 - q), d = 7 / s.th - 3 / (1 - s.th), p = L.P(g, [0, 0, 1, .58], { title: '对数似然 ℓ(θ)', x: [.05, 1], y: [-17, -4.5], xt: [.2, .4, .6, .8, 1], yt: [-15, -10, -5], xl: 'θ' }); p.plot(l, .1, .995, { c: 'blue', w: 3.5 }); const dx = Math.min(.12, 2.2 / Math.abs(d || 1e-6)); p.line(s.th - dx, l(s.th) - d * dx, s.th + dx, l(s.th) + d * dx, { c: 'red', w: 4 }); p.dot(s.th, l(s.th), { r: 8, c: 'gold', ring: 'ink' }); p.text(s.th, l(s.th), '坡度 ' + fmt(d, 1), { c: 'red', bold: 1, dy: s.th > .5 && s.th < .85 ? 24 : 20, dx: s.th < .5 ? 52 : 0 });
          const q = L.P(g, [0, .61, 1, 1], { title: '坡度（导数）', x: [.05, 1], y: [-45, 45], at: [.05, 0], xt: [.2, .4, .6, .8], yt: [-30, 0, 30], xl: 'θ' }); q.plot(u => 7 / u - 3 / (1 - u), .13, .94, { c: 'red', w: 3 }); q.dot(s.th, clamp(d, -45, 45), { r: 7, c: 'gold', ring: 'ink' }); q.dot(.7, 0, { r: 6, c: 'green', ring: 'ink' }); q.text(.7, 0, '坡度为 0：θ = 0.7', { c: 'green', bold: 1, dy: -16 });
        },
        info: s => `\\(\\ell'(\\theta)=\\frac{7}{${fmt(s.th)}}-\\frac{3}{${fmt(1 - s.th)}}\\) = <b>${fmt(7 / s.th - 3 / (1 - s.th))}</b>　${Math.abs(s.th - .7) < .006 ? '<span class="ok">到山顶了</span>' : s.th < .7 ? '上坡，θ 该再大一点' : '下坡，θ 该小一点'}`
      },
      {
        sec: 'A 最大似然', title: '数据太少时的 MLE',
        g: { q: '新硬币只抛了 2 次，都是正面。MLE 给出的 θ 是多少？', o: ['0.5，硬币通常都是公平的', '0.75，在两者之间折中', '1，反面一次也没见过'], a: 2, why: R`\(N_1/(N_1+N_0)=2/2=1\)。它只看眼前的数据，完全不管常识，等于断言反面绝不可能出现。` },
        q: '只抛两次，最大似然会给出什么？',
        body: R`画面里是一枚<b>公平</b>硬币（\(\theta=0.5\)）的连续抛掷，折线是每抛一次后重新计算的 MLE。开头几次，折线在 0 和 1 之间乱跳；几百次之后才稳定到 0.5 附近。<br>问题在于 MLE 只回答"哪个参数最符合<b>这批</b>数据"。数据少时，它把偶然当成规律，这就是第 2 章说的<b>过拟合</b>。要想改进，得把"没看数据之前就知道的事"也算进去。`,
        bodyS: '第一天上班的保安，看见进来的头两个人都戴帽子，就在本子上写："这栋楼的人 100% 戴帽子。"<br>他没撒谎，只是<b>见得太少</b>。折线的左端就是他前几天的记录，忽高忽低。看得多了，结论自然靠谱。多按几次"换一批"，看前 10 次能离谱到什么程度。',
        one: 'MLE 只认眼前的数据，样本少时会过分自信。', next: '怎么把"硬币一般都差不多公平"这种常识写进公式？',
        scene: '2d', view: V, knobs: [{ k: 'N', label: '抛几次 N', min: 1, max: 300, step: 1, val: 12 }, { type: 'button', label: '换一批抛掷', on(s) { s.sd = (s.sd || 3) + 1; s.mk(s); } }],
        init(s) { s.mk = q => { const r = rng((q.sd || 3) * 97); q.D = range(300, () => r() < .5 ? 1 : 0); }; s.mk(s); },
        draw(g, s, t) {
          const M = []; let c = 0; s.D.forEach((v, i) => { c += v; M.push(c / (i + 1)); }); const n = s.locked ? 2 : Math.max(1, Math.min(s.N, Math.ceil(t * 40))); s.M = M; s.n = n; if (s.locked) { [0, 1].forEach(i => coin(g, 4.4 + i * 1.2, 5, 1, { r: 30, fs: 20 })); g.text(5, 3.6, 'θ = ？', { fs: 26, bold: 1 }); return; }
          s.D.slice(0, Math.min(n, 20)).forEach((v, i) => coin(g, .4 + i * .485, 7.4, v, { r: 13, fs: 12 })); if (n > 20) g.text(9.95, 6.85, '…共 ' + n + ' 次', { align: 'right', c: 'mut' });
          const mx = Math.max(12, s.N), p = L.P(g, [0, .17, 1, 1], { title: '每抛一次后的 MLE', x: [0, mx * 1.03], y: [0, 1.08], yt: [0, .25, .5, .75, 1], xt: range(5, i => Math.round(mx * i / 4)), xl: '抛掷次数' }); p.line(0, .5, mx, .5, { c: 'green', dash: true, w: 2 }); p.text(mx, .5, '真实值 0.5', { c: 'green', bold: 1, align: 'right', dy: -13 }); p.path(M.slice(0, n).map((v, i) => [i + 1, v]), { c: 'blue', w: 2.5 }); if (n <= 40) M.slice(0, n).forEach((v, i) => p.dot(i + 1, v, { r: 4, c: 'blue' })); p.dot(n, M[n - 1], { r: 8, c: 'gold', ring: 'ink' });
        },
        info: s => s.M ? `前 ${s.n} 次：MLE = <b>${fmt(s.M[s.n - 1], 3)}</b>，离真实值差 <b class="no">${fmt(Math.abs(s.M[s.n - 1] - .5), 3)}</b>` : ''
      },
      {
        sec: 'B 加上先验', title: 'Beta 先验：把常识写成曲线',
        why: ['MLE 缺少常识，数据少时乱说。', '先验 \\(p(\\theta)\\) 用一条曲线表达"看数据之前觉得 θ 大概是多少、有多确定"。', '日常：医生先想常见病，再想罕见病｜工业现场：新产线的次品率，先拿同类老产线的数据当起点'],
        q: '"硬币一般都差不多公平"，怎么写成公式？',
        body: R`θ 落在 0 到 1 之间，最方便的先验是 <b>Beta 分布</b>：\[\text{Beta}(\theta\mid a,b)\ \propto\ \theta^{a-1}(1-\theta)^{b-1}\]\(\propto\) 读作"正比于"，省略了让总面积等于 1 的常数。\(a,b\) 可以看成<b>事先见过的虚拟次数</b>：<br>• \(a=b=1\)：平线，毫无偏好；<br>• \(a=b=10\)：集中在 0.5，相信硬币公平；<br>• \(a>b\)：偏向正面。<br>均值 \(\frac{a}{a+b}\)；\(a,b>1\) 时最高点在 \(\frac{a-1}{a+b-2}\)。`,
        bodyS: '抛硬币之前先问自己：你对它有多信任？<br>完全陌生，就是一条平线，什么 \\(\\theta\\) 都行。银行刚发的新硬币，你觉得肯定很公平，就画一座窄窄的山，立在 0.5。\\(a\\) 和 \\(b\\) 就像<b>脑子里预先抛过的次数</b>：预先抛得越多，山越窄，之后越难被说服。拖动两个旋钮，捏出你心里的那座山。',
        one: 'Beta(a, b) 描述"事先觉得 θ 是多少"，a、b 像虚拟的次数。', next: '有了先验，再看到数据，看法怎么更新？',
        ex: { q: R`\(\text{Beta}(4,2)\) 的均值和最高点（众数）各在哪里？`, s: [R`均值：\(\frac{4}{4+2}=0.667\)`, R`众数：\(\frac{4-1}{4+2-2}=\frac34=0.75\)`], a: '均值 0.667，众数 0.75。曲线不对称时两者不同' },
        scene: '2d', view: V, knobs: [{ k: 'a', label: 'a（虚拟正面）', min: .5, max: 20, step: .5, val: 4 }, { k: 'b', label: 'b（虚拟反面）', min: .5, max: 20, step: .5, val: 4 }],
        draw(g, s, t) {
          const p = L.P(g, [0, 0, 1, 1], { title: '先验密度 Beta(θ | a, b)', x: [0, 1], y: [0, 5.4], xt: [0, .25, .5, .75, 1], yt: [0, 1, 2, 3, 4, 5], xl: 'θ' }), m = s.a / (s.a + s.b); p.clip(() => p.plot(x => Math.min(9, L.beta(x, s.a, s.b)), .002, .998, { c: 'purple', w: 4, area: 0, fa: .16, n: 300 })); p.poly([[m, 0], [m - .018, -.19], [m + .018, -.19]], { fill: 'red', c: null }); p.line(m, 0, m, Math.min(5.2, L.beta(m, s.a, s.b)), { c: 'red', dash: true, w: 1.5 }); p.text(m, .3, '均值 ' + fmt(m), { c: 'red', bold: 1, dx: 46 }); const o = [[1, 1], [2, 2], [10, 10]]; if (s.a === s.b && o.some(q => q[0] === s.a)) p.text(.5, 4.9, s.a === 1 ? '毫无偏好' : s.a === 2 ? '有点倾向公平' : '相当确信公平', { c: 'mut', bold: 1 }); else p.text(m > .5 ? .2 : .8, 4.9, s.a < 1 || s.b < 1 ? '小于 1：往两端堆' : s.a > s.b ? '倾向正面' : s.a < s.b ? '倾向反面' : '倾向公平', { c: 'mut', bold: 1 });
        },
        info: s => `均值 = <b>${fmt(s.a / (s.a + s.b), 3)}</b>，标准差 = <b>${fmt(Math.sqrt(s.a * s.b / ((s.a + s.b) ** 2 * (s.a + s.b + 1))), 3)}</b>${s.a > 1 && s.b > 1 ? '，众数 = ' + fmt(mode(s.a, s.b), 3) : ''}`
      },
      {
        sec: 'B 加上先验', title: '后验：每抛一次，曲线就更新一次',
        why: ['先验是抛之前的看法，数据来了就该修正。', '贝叶斯公式给出更新办法；对 Beta 先验，更新只是"加次数"。', '日常：尝第一口汤觉得淡，再尝一口确认｜工业现场：机器人一边走一边用新读数更新对自己位置的判断'],
        q: '看到数据之后，看法怎么更新？',
        body: R`把贝叶斯公式用在参数上：\[p(\theta\mid\mathcal D)\ \propto\ \underbrace{\theta^{N_1}(1-\theta)^{N_0}}_{\text{似然}}\ \underbrace{\theta^{a-1}(1-\theta)^{b-1}}_{\text{先验}}\]指数直接相加，结果还是 Beta：\[p(\theta\mid\mathcal D)=\text{Beta}(\theta\mid a+N_1,\ b+N_0)\]先验和后验属于同一族，这叫<b>共轭先验</b>。画面从 Beta(2,2) 出发，点按钮抛硬币，看后验（红）怎样被先验（紫）和似然（蓝）一起拉着走。`,
        bodyS: '你心里有一座山（紫），新证据是另一座山（蓝）。把两座山<b>对应位置的高度相乘</b>，哪里两边都高，哪里才留得下来，这就是红色的新山。<br>更妙的是，做法简单到只要数数：正面来一次，a 加 1；反面来一次，b 加 1。抛得越多，红山越窄，也越靠近蓝山。亲手抛几次看看。',
        one: '后验 = Beta(a+正面次数, b+反面次数)，更新就是加法。', next: '后验是一整条曲线，要一个数字时该报哪个？',
        hard: R`不带常数地写：\[\begin{aligned}p(\theta\mid\mathcal D)&\propto p(\mathcal D\mid\theta)\,p(\theta)\\&\propto\theta^{N_1+a-1}(1-\theta)^{N_0+b-1}\end{aligned}\]这正是 \(\text{Beta}(a+N_1,b+N_0)\) 去掉常数的样子。两个密度形状相同、面积又都是 1，常数必然也相同，所以不用真的去算证据 \(p(\mathcal D)=\int p(\mathcal D\mid\theta)p(\theta)\,d\theta\)。这种"认形状"的技巧考试常用。`,
        ex: { q: R`先验 \(\text{Beta}(2,2)\)，看到 7 正 3 反。写出后验及其均值。`, s: [R`\(a+N_1=2+7=9\)，\(b+N_0=2+3=5\)`, R`均值 \(=\frac{9}{14}\)`], a: R`\(\text{Beta}(9,5)\)，均值约 0.643，被先验从 0.7 往 0.5 拉了一点` },
        scene: '2d', view: V, knobs: [{ type: 'button', label: '抛出正面', on(s) { s.n1++; s.u = 0; } }, { type: 'button', label: '抛出反面', on(s) { s.n0++; s.u = 0; } }, { type: 'button', label: '清空', on(s) { s.n1 = s.n0 = 0; s.u = 0; } }],
        init(s) { s.n1 = 3; s.n0 = 1; s.a = 2; s.b = 2; s.c1 = 0; s.c0 = 0; },
        draw(g, s, t, dt) {
          const k = 1 - Math.exp(-dt * 4); s.c1 += (s.n1 - s.c1) * k; s.c0 += (s.n0 - s.c0) * k; const A = s.a + s.c1, B = s.b + s.c0, mx = Math.max(3.2, L.beta(clamp((A - 1) / (A + B - 2), .02, .98), A, B) * 1.18), p = L.P(g, [0, .12, 1, 1], { x: [0, 1], y: [0, mx], xt: [0, .25, .5, .75, 1], xl: 'θ' }); const n = s.n1 + s.n0; range(Math.min(n, 20)).forEach(i => coin(g, .4 + i * .48, 7.55, i < Math.min(s.n1, 20 - Math.min(s.n0, 10)) ? 1 : 0, { r: 13, fs: 12 })); if (!n) g.text(5, 7.55, '还没抛：后验 = 先验', { c: 'mut', bold: 1 });
          p.plot(x => L.beta(x, s.a, s.b), 0, 1, { c: 'purple', w: 2.5, dash: true }); if (n) p.plot(x => L.beta(x, 1 + s.c1, 1 + s.c0), .0005, .9995, { c: 'blue', w: 2.5, dash: true }); p.plot(x => L.beta(x, A, B), 0, 1, { c: 'red', w: 4, area: 0, fa: .14, n: 240 });
          const yl = mx * .95;[['purple', '先验 Beta(2, 2)'], ['blue', '似然（缩放到面积 1）'], ['red', `后验 Beta(${2 + s.n1}, ${2 + s.n0})`]].forEach(([c, n], i) => { p.line(.03, yl - i * mx * .075, .08, yl - i * mx * .075, { c, w: 4, dash: i < 2 }); p.text(.095, yl - i * mx * .075, n, { align: 'left', c, bold: 1 }); });
        },
        info: s => `正 <b>${s.n1}</b>，反 <b>${s.n0}</b>　→　后验 Beta(${2 + s.n1}, ${2 + s.n0})，均值 <b class="no">${fmt((2 + s.n1) / (4 + s.n1 + s.n0), 3)}</b>`
      },
      {
        sec: 'B 加上先验', title: 'MAP：取后验的最高点',
        q: '后验是一整条曲线，只能报一个数字时报哪个？',
        body: R`最直接的选择是后验的<b>最高点</b>，叫<b>最大后验估计</b>（maximum a posteriori，MAP）：\[\hat\theta_{\text{MAP}}=\arg\max_\theta\ p(\theta\mid\mathcal D)=\frac{N_1+a-1}{N_1+N_0+a+b-2}\]和 MLE 比，相当于分子多了 \(a-1\) 次虚拟正面，总次数多了 \(a+b-2\) 次。先验取 Beta(1,1) 时虚拟次数为 0，MAP 就<b>等于</b> MLE。求 MAP 时不用算证据 \(p(\mathcal D)\)，因为它不含 \(\theta\)，不影响最高点的位置。`,
        bodyS: '蓝点只听数据的，紫点只听常识的，红点是两人商量之后的结果，总落在两者<b>之间</b>。<br>先验越强（虚拟次数越多），红点越靠近紫点；真实数据越多，红点越靠近蓝点。拉动两个旋钮，就像在给"经验"和"证据"调音量。',
        one: 'MAP = 后验最高点，等于给 MLE 加上虚拟次数。', next: '只报最高点，丢掉了曲线的宽窄。能不能把整条曲线都用上？',
        hard: R`对 \(\ln p(\theta\mid\mathcal D)\) 求导，常数项消失：\[\frac{N_1+a-1}{\theta}-\frac{N_0+b-1}{1-\theta}=0\]和 MLE 的方程一模一样，只是把 \(N_1\) 换成 \(N_1+a-1\)，\(N_0\) 换成 \(N_0+b-1\)。直接套上一次的解。`,
        ex: { q: R`2 次抛掷都是正面，先验 \(\text{Beta}(2,2)\)。求 MLE 和 MAP。`, s: [R`MLE：\(2/2=1\)`, R`MAP：\(\frac{2+2-1}{2+0+2+2-2}=\frac34\)`], a: 'MLE 说 1，MAP 说 0.75，不再断言"永远不出反面"' },
        scene: '2d', view: V, knobs: [{ k: 'n', label: '数据量（七成正面）', min: 0, max: 100, step: 10, val: 10 }, { k: 'w', label: '先验强度 a = b', min: 1, max: 20, step: 1, val: 6 }],
        draw(g, s, t) {
          const n1 = s.n * .7, n0 = s.n * .3, A = s.w + n1, B = s.w + n0, map = mode(A, B), mx = Math.max(3, A > 1 ? L.beta(map, A, B) * 1.3 : 3), p = L.P(g, [0, 0, 1, .7], { x: [0, 1], y: [0, mx], xt: [0, .25, .5, .75, 1], xl: 'θ' }); p.plot(x => L.beta(x, s.w, s.w), 0, 1, { c: 'purple', w: 2.5, dash: true }); p.plot(x => L.beta(x, 1 + n1, 1 + n0), 0, 1, { c: 'blue', w: 2.5, dash: true }); p.plot(x => L.beta(x, A, B), 0, 1, { c: 'red', w: 4, area: 0, fa: .13, n: 240 }); const y = L.beta(map, A, B); p.line(map, 0, map, y, { c: 'red', w: 2 }); p.dot(map, y, { r: 8, c: 'red', ring: 'ink' }); p.text(map, y, 'MAP', { c: 'red', bold: 1, dy: -18 }); p.text(.02, mx * .94, '紫：先验　蓝：似然　红：后验', { align: 'left', c: 'mut' });
          const X = v => 1 + 8 * v; g.line(1, 1.05, 9, 1.05, { c: 'mut', w: 3 }); [0, .5, 1].forEach(v => g.text(X(v), 1.05, fmt(v, 1), { dy: 20, c: 'mut', fs: 12 })); g.dot(X(.5), 1.05, { r: 9, c: 'purple' }); g.text(X(.5), 1.05, '先验说 0.5', { c: 'purple', bold: 1, dy: -24, dx: -34 }); if (s.n) { g.dot(X(.7), 1.05, { r: 9, c: 'blue' }); g.text(X(.7), 1.05, '数据说 0.7', { c: 'blue', bold: 1, dy: -24, dx: 34 }); } g.dot(X(map), 1.05, { r: 11, c: 'red', ring: 'ink' }); g.text(X(map), 1.05, 'MAP ' + fmt(map, 3), { c: 'red', bold: 1, dy: 38 });
        },
        info: s => { const n1 = s.n * .7, n0 = s.n * .3; return `MAP = (${fmt(n1, 0)}+${s.w}−1) / (${s.n}+${2 * s.w}−2) = <b class="no">${s.n + 2 * s.w > 2 ? fmt(mode(s.w + n1, s.w + n0), 3) : '任意（一条平线）'}</b>${s.n ? '，MLE = 0.700' : ''}`; }
      },
      {
        sec: 'C 全贝叶斯', title: '后验预测：让所有 θ 都投票',
        g: { q: R`先验是平线 Beta(1,1)，抛 2 次都是正面。用整个后验去预测，下一次正面的概率是多少？`, o: ['1.0', '0.75', '0.50'], a: 1, why: R`后验是 Beta(3,1)，把每个 θ 按后验概率加权平均，得到均值 \(3/4\)。没有断言反面不可能，也没有无视证据。` },
        q: '能不能不只用最高点，把整条后验都用上？',
        body: R`真正想知道的常常是<b>下一次</b>会怎样。全贝叶斯做法是：不挑任何一个 \(\theta\)，让每个 \(\theta\) 都给出预测，再按后验概率加权平均：\[\begin{aligned}p(x^*\!=1\mid\mathcal D)&=\int_0^1\theta\ p(\theta\mid\mathcal D)\,d\theta\\&=\frac{a+N_1}{a+b+N_1+N_0}\end{aligned}\]这叫<b>后验预测分布</b>。对硬币来说正好是后验的均值。先验取 Beta(1,1) 时等于 \(\frac{N_1+1}{N+2}\)，叫<b>拉普拉斯平滑</b>，第 6 章还会用到。`,
        bodyS: '预测明天会不会下雨，可以只听最厉害的那位专家，也可以请<b>所有专家</b>都说一个数，可信的人多算几票，取加权平均。<br>MAP 是前一种，全贝叶斯是后一种。画面里每一根竖条是一位专家：高度是可信度，颜色越金说明他越看好正面。平均下来的结果就是红线。',
        one: '全贝叶斯：对所有参数按后验加权平均，再做预测。', next: '三种办法在数据多起来之后，还会有区别吗？',
        ex: { q: R`先验 \(\text{Beta}(2,2)\)，数据：2 正 0 反。比较 MLE、MAP 和后验预测。`, s: [R`MLE \(=2/2=1\)`, R`MAP \(=\frac{2+1}{2+2}=0.75\)`, R`后验 \(\text{Beta}(4,2)\)，预测 \(=\frac46=0.667\)`], a: '1、0.75、0.667，越来越谨慎' },
        mis: '后验预测就是把 MAP 代进去——MAP 只用了一个点，忽略了参数本身也不确定。数据少时两者差别明显。',
        scene: '2d', view: V, knobs: [{ k: 'n1', label: '正面次数', min: 0, max: 12, step: 1, val: 2 }, { k: 'n0', label: '反面次数', min: 0, max: 12, step: 1, val: 0 }],
        draw(g, s, t) {
          const a = 1 + (s.locked ? 0 : s.n1), b = 1 + (s.locked ? 0 : s.n0), n = 40, W = range(n, i => L.beta((i + .5) / n, a, b)), mx = Math.max(...W) * 1.2, p = L.P(g, [0, 0, 1, .72], { title: '横轴：每位"专家"认为的 θ；高度：后验密度（有多可信）', x: [0, 1], y: [0, mx], xt: [0, .25, .5, .75, 1] }), k = seg(t, 0, 1), m = a / (a + b); W.forEach((w, i) => p.rect(i / n + .002, 0, 1 / n - .004, w * k, { fill: g.mix('gray', 'gold', (i + .5) / n), c: null, r: 1 })); if (s.locked) return; p.line(m, 0, m, mx * .95, { c: 'red', w: 3 }); p.text(m, mx * .95, '加权平均 ' + fmt(m, 3), { c: 'red', bold: 1, align: m > .6 ? 'right' : 'left', dx: m > .6 ? -8 : 8 });
          const N = s.n1 + s.n0, R1 = [['MLE', N ? s.n1 / N : null, 'blue'], ['MAP', N ? s.n1 / N : null, 'purple'], ['后验预测', m, 'red']]; g.text(.2, 1.95, '下一次出正面的概率（先验是平线 Beta(1,1)）', { align: 'left', c: 'mut' }); R1.forEach(([nm, v, c], i) => { const y = 1.4 - i * .55; g.text(1.75, y, nm, { align: 'right', bold: 1, c }); if (v == null) g.text(2, y, '没有数据，答不出来', { align: 'left', c: 'mut' }); else { g.rect(2, y - .16, 6 * v + .02, .32, { fill: c, fa: .8, c: null, r: 4 }); g.text(2 + 6 * v, y, fmt(v, 3), { align: 'left', dx: 8, bold: 1 }); } });
        },
        info: s => `后验 Beta(${1 + s.n1}, ${1 + s.n0})　→　(${s.n1}+1) / (${s.n1 + s.n0}+2) = <b class="no">${fmt((s.n1 + 1) / (s.n1 + s.n0 + 2), 3)}</b>`
      },
      {
        sec: 'C 全贝叶斯', title: '数据多了以后的先验',
        g: { q: '甲坚信硬币公平，乙坚信硬币偏向正面。两人一起看同一枚硬币抛 500 次，他们的后验会怎样？', o: ['各执己见，差距不变', '几乎重合', '先验强的一方获胜'], a: 1, why: '似然里的次数一直在涨，先验里的虚拟次数是固定的。数据足够多时，后验由数据说了算。' },
        q: '数据多起来之后，先验还重要吗？',
        body: R`两个人先验完全不同：甲 Beta(20,20)，乙 Beta(12,2)。真实的 \(\theta=0.3\)。后验均值可以写成加权平均：\[\frac{a+N_1}{a+b+N}=\lambda\,\underbrace{\frac{a}{a+b}}_{\text{先验均值}}+(1-\lambda)\,\underbrace{\frac{N_1}{N}}_{\text{MLE}},\ \ \lambda=\frac{a+b}{a+b+N}\]\(N\) 越大，\(\lambda\) 越小，先验的分量趋近 0。于是 MLE、MAP、后验预测最终走到一起。<b>数据少时先验重要，数据多时用 MLE 就够了。</b>`,
        bodyS: '两个球迷赛前吵得不可开交，一个说稳赢，一个说五五开。看了一两场球，还能各说各的；看完一整个赛季，数据摆在面前，两人的评价就差不多了。<br>先把 \\(N\\) 放在 0，看两座山隔得多远；再往右拖，看它们怎样挤到同一个地方，而且<b>越来越窄</b>。',
        one: 'N 越大，先验的权重 (a+b)/(a+b+N) 越小。', next: '硬币讲透了。换成连续的数据，比如传感器读数，怎么估参数？',
        mis: '先验选错了就完了——只要先验没有把真实值的概率设成 0，足够多的数据总能把它纠正过来。',
        scene: '2d', view: V, knobs: [{ k: 'e', label: '抛掷次数 N', min: 0, max: 10, step: 1, val: 3, fmt: v => String([0, 2, 5, 10, 20, 40, 80, 150, 300, 500, 1000][v]) }],
        init(s) { const r = rng(16); s.D = range(1000, () => r() < .3 ? 1 : 0); s.c = 0; },
        draw(g, s, t, dt) {
          const N = s.locked ? 0 : [0, 2, 5, 10, 20, 40, 80, 150, 300, 500, 1000][s.e], n1 = sum(s.D.slice(0, N)), P = [[20, 20, 'blue', '甲'], [12, 2, 'orange', '乙']], Q = P.map(([a, b]) => [a + n1, b + N - n1]), mx = Math.max(...Q.map(([a, b]) => L.beta(mode(a, b), a, b))) * 1.2, p = L.P(g, [0, 0, 1, 1], { title: '同一批数据，两个人的后验', x: [0, 1], y: [0, mx], xt: [0, .25, .5, .75, 1], xl: 'θ' }); s.r = { N, n1, Q };
          Q.forEach(([a, b], i) => { p.plot(x => L.beta(x, a, b), 0, 1, { c: P[i][2], w: 3.5, area: 0, fa: .13, n: 400 }); const m = mode(a, b); p.text(m, L.beta(m, a, b), P[i][3], { c: P[i][2], bold: 1, fs: 18, dy: -15, dx: N > 60 ? (i ? 16 : -16) : 0 }); }); if (!s.locked) { p.line(.3, 0, .3, mx * .97, { c: 'green', dash: true, w: 2 }); p.text(.3, mx * .97, '真实值 0.3', { c: 'green', bold: 1, dx: -8, align: 'right' }); }
        },
        info: s => s.r ? `N=${s.r.N}，正面 ${s.r.n1} 次。后验均值：甲 <b>${fmt(s.r.Q[0][0] / (40 + s.r.N), 3)}</b>，乙 <b>${fmt(s.r.Q[1][0] / (14 + s.r.N), 3)}</b>${s.r.N ? '，MLE ' + fmt(s.r.n1 / s.r.N, 3) : ''}` : ''
      },
      {
        sec: 'D 高斯', title: '给传感器读数配一条钟形曲线',
        q: '连续的读数，怎么估参数？',
        body: R`假设读数 \(x_1,\dots,x_N\) 独立来自 \(\mathcal N(\mu,\sigma^2)\)。似然是每个点处<b>曲线高度的连乘</b>。同样取对数、求导、令其为 0：\[\hat\mu=\frac1N\sum_n x_n,\qquad \hat\sigma^2=\frac1N\sum_n(x_n-\hat\mu)^2\]也就是样本均值和样本方差。画面里每根竖线是曲线在数据点处的高度，拖动两个旋钮，让它们的乘积最大。注意 \(\hat\sigma^2\) 平均而言<b>偏小</b>：\(\mathbb E[\hat\sigma^2]=\frac{N-1}{N}\sigma^2\)，除以 \(N-1\) 就能修正。`,
        bodyS: '桌上摆着五个读数，手里有一顶可以挪动、可以拉宽的帐篷。帐篷要让<b>每个点头顶都尽量高</b>。<br>太窄：中间的点很高，边上的点露在外面，头顶几乎是 0，乘积一下子没了。太宽：帐篷塌下来，谁都不高。左右挪到平均数，宽度调到刚好，乘积最大。按"跳到最优"看答案。',
        one: '高斯的 MLE：μ 取样本均值，σ² 取平均平方偏差（除以 N）。', next: '均值也能加先验吗？加了会怎样？',
        hard: R`对数似然：\[\ell=-\frac N2\ln(2\pi)-\frac N2\ln\sigma^2-\frac1{2\sigma^2}\sum_n(x_n-\mu)^2\]对 \(\mu\) 求导：\[\frac{\partial\ell}{\partial\mu}=\frac1{\sigma^2}\sum_n(x_n-\mu)=0\ \Rightarrow\ \hat\mu=\frac1N\sum_n x_n\]（\(\partial\) 表示"只动 \(\mu\)，别的当常数"。）把 \(\sigma^2\) 整个当变量求导：\[\frac{\partial\ell}{\partial\sigma^2}=-\frac{N}{2\sigma^2}+\frac{1}{2\sigma^4}\sum_n(x_n-\mu)^2=0\]两边乘 \(2\sigma^4\)，得 \(\hat\sigma^2=\frac1N\sum_n(x_n-\hat\mu)^2\)。`,
        ex: { q: '读数 2、4、6。求高斯的 MLE，并给出无偏的方差估计。', s: [R`\(\hat\mu=(2+4+6)/3=4\)`, R`\(\hat\sigma^2=(4+0+4)/3=2.667\)`, R`无偏：\((4+0+4)/2=4\)`], a: R`\(\hat\mu=4,\ \hat\sigma^2\approx2.67\)；除以 \(N-1\) 得 4` },
        scene: '2d', view: V, knobs: [{ k: 'mu', label: '\\(\\mu\\)', min: 2, max: 10, step: .1, val: 7.6 }, { k: 'sg', label: '\\(\\sigma\\)', min: .3, max: 3, step: .02, val: .9 }, { type: 'button', label: '跳到最优', on(s) { s.mu = Math.round(xb * 10) / 10; s.sg = Math.round(Math.sqrt(s2) * 50) / 50; } }],
        draw(g, s, t) {
          const p = L.P(g, [0, 0, 1, .66], { x: [1, 11], y: [0, .52], xt: [2, 4, 6, 8, 10], xl: '读数' }), f = x => gauss(x, s.mu, s.sg); p.clip(() => p.plot(f, 1, 11, { c: 'blue', w: 3.5, n: 260 })); XG.forEach(x => { p.line(x, 0, x, Math.min(.52, f(x)), { c: 'gold', w: 4 }); p.dot(x, 0, { r: 7, c: 'ink' }); p.dot(x, Math.min(.52, f(x)), { r: 5, c: 'gold', ring: 'ink' }); });
          const ll = (m, q) => sum(XG.map(x => Math.log(gauss(x, m, q)))), q = L.P(g, [0, .69, .49, 1], { title: '固定 σ：对数似然随 μ', x: [2, 10], y: [-40, -6], xt: [4, 6, 8] }), r = L.P(g, [.51, .69, 1, 1], { title: '固定 μ：对数似然随 σ', x: [.3, 3], y: [-40, -6], xt: [1, 2, 3] }); q.clip(() => q.plot(m => ll(m, s.sg), 2, 10, { c: 'purple', w: 3 })); q.dot(s.mu, clamp(ll(s.mu, s.sg), -40, 0), { c: 'gold', r: 7, ring: 'ink' }); r.clip(() => r.plot(v => ll(s.mu, v), .3, 3, { c: 'purple', w: 3 })); r.dot(s.sg, clamp(ll(s.mu, s.sg), -40, 0), { c: 'gold', r: 7, ring: 'ink' }); s.ll = ll(s.mu, s.sg); s.lb = ll(xb, Math.sqrt(s2));
        },
        info: s => `对数似然 <b>${fmt(s.ll)}</b>，最大可能 <b class="ok">${fmt(s.lb)}</b>（\\(\\hat\\mu=${fmt(xb)},\\ \\hat\\sigma=${fmt(Math.sqrt(s2))}\\)）`
      },
      {
        sec: 'D 高斯', title: '给均值加先验：两股力量拔河',
        why: ['新传感器只读了几次数，均值不可靠，但厂家给过标称值。', '高斯先验配高斯似然，后验还是高斯，结果是加权平均。', '日常：新餐馆只有 3 条五星评价，你会把它往平均水平拉一拉｜工业现场：卡尔曼滤波每一步做的就是这件事'],
        q: '均值也能加先验吗？加了会怎样？',
        body: R`设噪声方差 \(\sigma^2\) 已知，先验 \(\mu\sim\mathcal N(\mu_0,\tau^2)\)。方差的倒数叫<b>精度</b>，表示"有多确定"。后验仍是高斯，精度相加，均值按精度加权：\[\frac1{\tau_N^2}=\frac1{\tau^2}+\frac N{\sigma^2},\quad \mu_N=\tau_N^2\left(\frac{\mu_0}{\tau^2}+\frac{N\bar x}{\sigma^2}\right)\]高斯的最高点就是均值，所以 \(\hat\mu_{\text{MAP}}=\mu_N\)。先验越宽（\(\tau\) 大），越听数据的；\(\tau\to\infty\) 时变回 MLE。`,
        bodyS: '一根绳子两头各站一队：一头是<b>厂家标称值</b>，一头是<b>实测平均值</b>。绳结停在哪里，看哪队力气大。<br>实测次数越多，实测队人越多；先验越窄，标称队越壮。绳结就是红色曲线的山顶。注意红山比两边都窄：两队的信息合起来，比任何一队单独都更确定。',
        one: '后验均值 = 先验均值和样本均值按精度加权。', next: '先验在公式里到底起什么作用？换个写法就能看清。',
        ex: { q: R`\(\sigma^2=4\)，4 个读数的平均 \(\bar x=10\)，先验 \(\mathcal N(6,1)\)。求后验。`, s: [R`先验精度 \(1/1=1\)，数据精度 \(4/4=1\)`, R`后验精度 \(=2\)，方差 \(=0.5\)`, R`\(\mu_N=0.5\times(6\times1+10\times1)=8\)`], a: R`\(\mathcal N(8,\ 0.5)\)，两边精度相等，正好取中间` },
        scene: '2d', view: V, knobs: [{ k: 'N', label: '读数个数 N', min: 0, max: 30, step: 1, val: 4 }, { k: 'tau', label: '先验宽度 \\(\\tau\\)', min: .3, max: 4, step: .1, val: 1 }],
        draw(g, s, t) {
          const s2n = 4, m0 = 6, xm = 10, pr = 1 / s.tau ** 2 + s.N / s2n, v = 1 / pr, m = v * (m0 / s.tau ** 2 + s.N * xm / s2n), mx = Math.max(.75, gauss(m, m, Math.sqrt(v)) * 1.2), p = L.P(g, [0, 0, 1, 1], { x: [0, 15], y: [0, mx], xt: [0, 3, 6, 9, 12, 15], xl: 'μ' }); s.r = { m, v }; p.plot(x => gauss(x, m0, s.tau), 0, 15, { c: 'purple', w: 2.5, dash: true, n: 240 }); if (s.N) p.plot(x => gauss(x, xm, 2 / Math.sqrt(s.N)), 0, 15, { c: 'blue', w: 2.5, dash: true, n: 240 }); p.plot(x => gauss(x, m, Math.sqrt(v)), 0, 15, { c: 'red', w: 4, area: 0, fa: .14, n: 300 }); p.line(m0, 0, m0, mx * .9, { c: 'purple', w: 1.5 }); p.line(xm, 0, xm, mx * .9, { c: 'blue', w: 1.5 }); p.text(m0, mx * .93, '标称值 6', { c: 'purple', bold: 1, dx: -30 }); p.text(xm, mx * .93, '实测平均 10', { c: 'blue', bold: 1, dx: 40 }); const y = gauss(m, m, Math.sqrt(v)); p.dot(m, y, { r: 7, c: 'red', ring: 'ink' }); p.text(m, y, '后验 ' + fmt(m), { c: 'red', bold: 1, dy: -16 });
        },
        info: s => s.r ? `精度：先验 ${fmt(1 / s.tau ** 2)} + 数据 ${fmt(s.N / 4)} = ${fmt(1 / s.r.v)}　→　\\(\\mu_N\\) = <b class="no">${fmt(s.r.m)}</b>，方差 <b>${fmt(s.r.v, 3)}</b>` : ''
      },
      {
        sec: 'D 高斯', title: '先验就是惩罚项',
        q: '先验在公式里到底起什么作用？',
        body: R`对后验取<b>负对数</b>，最大化变成最小化：\[-\ln p(\theta\mid\mathcal D)=\underbrace{-\ln p(\mathcal D\mid\theta)}_{\text{数据项}}\ \underbrace{-\ln p(\theta)}_{\text{惩罚项}}+\text{常数}\]上一步的例子里：\[\frac1{2\sigma^2}\sum_n(x_n-\mu)^2+\frac1{2\tau^2}(\mu-\mu_0)^2\]数据项嫌弃"不符合数据"，惩罚项嫌弃"离常识太远"。这种加惩罚防止过拟合的做法叫<b>正则化</b>（regularisation）。所以 MAP 就是带正则化的 MLE，第 5 章的岭回归会原样再现一次。`,
        bodyS: '两只碗叠在一起：蓝碗的底在"数据最满意"的地方，紫碗的底在"常识最满意"的地方。把两只碗的高度加起来，得到红碗，<b>红碗的底</b>就是 MAP。<br>先验越强，紫碗越陡，红碗底越往那边滑。训练神经网络时说的"权重衰减"，也是给损失悄悄加了一只紫碗。',
        one: '取负对数后，MAP = 数据损失 + 先验带来的惩罚。', next: '到现在每个样本只有一个数。真实数据往往有好几个特征，高斯怎么推广到多维？',
        hard: R`由贝叶斯公式：\[\ln p(\theta\mid\mathcal D)=\ln p(\mathcal D\mid\theta)+\ln p(\theta)-\ln p(\mathcal D)\]最后一项不含 \(\theta\)。高斯先验 \(\mathcal N(\mu_0,\tau^2)\) 的负对数是 \(\frac{(\mu-\mu_0)^2}{2\tau^2}+\text{常数}\)，一个平方惩罚。如果先验是平的，惩罚项是常数，就回到 MLE。`,
        scene: '2d', view: V, knobs: [{ k: 'tau', label: '先验宽度 \\(\\tau\\)', min: .4, max: 5, step: .1, val: 1.5 }],
        draw(g, s, t) {
          const N = 4, A = m => N * (m - 10) ** 2 / 8, B = m => (m - 6) ** 2 / (2 * s.tau ** 2), pr = 1 / s.tau ** 2 + 1, m = (6 / s.tau ** 2 + 10) / pr, p = L.P(g, [0, 0, 1, 1], { title: '越低越好', x: [2, 14], y: [0, 17], xt: [2, 4, 6, 8, 10, 12, 14], yt: [0, 5, 10, 15], xl: 'μ' }); s.m = m; p.clip(() => { p.plot(A, 2, 14, { c: 'blue', w: 3, n: 240 }); p.plot(B, 2, 14, { c: 'purple', w: 3, n: 240 }); const e = seg(t, .3, 1.6); p.plot(x => A(x) + B(x), 2, 2 + 12 * e, { c: 'red', w: 4, n: 240 }); }); p.dot(10, 0, { r: 6, c: 'blue' }); p.dot(6, 0, { r: 6, c: 'purple' }); p.text(12.6, A(12.6), '数据项', { c: 'blue', bold: 1, dx: 40, dy: 10 }); const px = Math.max(2.8, 6 - s.tau * 3.2); p.text(px, B(px), '惩罚项', { c: 'purple', bold: 1, dx: 34, dy: -6 }); if (t > 1.6) { p.dot(m, A(m) + B(m), { r: 9, c: 'red', ring: 'ink' }); p.text(m, A(m) + B(m), '两项之和最低：' + fmt(m), { c: 'red', bold: 1, dy: -20 }); }
        },
        info: s => `MLE 在 10，先验中心在 6，MAP 在 <b class="no">${fmt(s.m)}</b>`
      }
    ],
    quiz: [
      { q: R`关于似然 \(p(\mathcal D\mid\theta)\)，正确的说法是？`, o: [R`它是 \(\theta\) 的概率分布，积分为 1`, R`它就是 \(p(\theta\mid\mathcal D)\)`, R`数据固定，把它看作 \(\theta\) 的函数`, R`它表达看数据之前对 \(\theta\) 的看法`], a: 2, e: R`似然对 \(\theta\) 不归一。\(p(\theta\mid\mathcal D)\) 是后验，两者差一个先验和证据；看数据之前的看法叫先验，不是似然。` },
      { q: '为什么要对似然取对数？', o: ['让似然的最大值变得更大，便于找到它', '连乘变成连加，最高点位置不变', '让似然对参数的积分归一化，结果成为参数的概率分布', '消掉先验对最后结果带来的影响'], a: 1, e: '对数单调递增，不改变最高点的位置；连乘变连加还能避免数值下溢，求导也更简单。最大值本身的数值会变，但我们只关心位置。' },
      { q: R`先验 \(\text{Beta}(5,5)\)，数据 3 正 7 反。后验是？`, o: [R`\(\text{Beta}(3,7)\)`, R`\(\text{Beta}(7,11)\)`, R`\(\text{Beta}(15,35)\)`, R`\(\text{Beta}(8,12)\)`], a: 3, e: '次数直接相加：5+3=8，5+7=12。指数相加时，−1 只出现一次，不要重复减。' },
      { q: '什么情况下 MAP 和 MLE 完全相同？', o: ['先验是均匀分布，密度是一条水平线', '数据只有一条样本', '先验集中得非常窄', '后验形状不对称'], a: 0, e: '平的先验取对数是常数，不影响最高点。数据无穷多时两者也趋于相同，但那是极限。' },
      { q: R`先验 \(\text{Beta}(1,1)\)，抛 8 次全是正面。用后验预测，下一次出反面的概率是？`, o: ['0', '0.125', '0.1', '0.5'], a: 2, e: R`正面 \(\frac{8+1}{8+2}=0.9\)，反面 0.1。MLE 会说 0，等于断言反面不可能。` },
      { q: R`高斯方差的最大似然估计 \(\frac1N\sum_n(x_n-\hat\mu)^2\) 平均来说？`, o: ['正好等于真实方差', '偏小', '偏大', '与 N 无关'], a: 1, e: R`\(\hat\mu\) 是照着这批数据算的，离数据更近，平方和偏小：\(\mathbb E[\hat\sigma^2]=\frac{N-1}N\sigma^2\)。` }
    ],
    drills: [
      { q: R`一小时内收到的故障数服从泊松分布 \(p(x\mid\lambda)=\frac{\lambda^x e^{-\lambda}}{x!}\)。观察到 2、3、1、4、0。推导 \(\lambda\) 的 MLE 并求值。`, en: R`The number of fault reports received in one hour follows a Poisson distribution \(p(x\mid\lambda)=\frac{\lambda^x e^{-\lambda}}{x!}\). The observations are 2, 3, 1, 4, 0. Derive the MLE of \(\lambda\) and evaluate it.`, s: [R`对数似然：\(\ell(\lambda)=\sum_n(x_n\ln\lambda-\lambda-\ln x_n!)\)`, R`求导：\(\ell'(\lambda)=\frac{\sum_n x_n}{\lambda}-N=0\)`, R`解得 \(\hat\lambda=\frac1N\sum_n x_n\)`, R`代入：\((2+3+1+4+0)/5\)`], a: R`\(\hat\lambda=2\)` },
      { q: R`灯泡寿命服从指数分布 \(p(x\mid\lambda)=\lambda e^{-\lambda x}\)（\(x\ge0\)）。数据 1、2、3（年）。(a) 求 MLE；(b) 先验 \(p(\lambda)\propto\lambda\,e^{-4\lambda}\)，求 MAP。`, en: R`Light-bulb lifetimes follow an exponential distribution \(p(x\mid\lambda)=\lambda e^{-\lambda x}\) (\(x\ge0\)). The data are 1, 2, 3 (years). (a) Compute the MLE. (b) With the prior \(p(\lambda)\propto\lambda\,e^{-4\lambda}\), compute the MAP estimate.`, s: [R`(a) \(\ell=N\ln\lambda-\lambda\sum x_n\)，求导：\(\frac N\lambda-\sum x_n=0\)，\(\hat\lambda=\frac36=0.5\)`, R`(b) 加上先验的对数：\(\ln\lambda-4\lambda\)`, R`总和：\((N+1)\ln\lambda-\lambda\left(\sum x_n+4\right)\)`, R`求导令其为 0：\(\hat\lambda=\frac{N+1}{\sum x_n+4}=\frac{4}{10}\)`], a: R`MLE \(=0.5\)，MAP \(=0.4\)` },
      { q: R`先验 \(\text{Beta}(3,3)\)，数据 6 正 1 反。求后验、MLE、MAP、下一次正面的后验预测概率。`, en: R`The prior is \(\text{Beta}(3,3)\) and the data are 6 heads and 1 tail. Compute the posterior, the MLE, the MAP estimate, and the posterior predictive probability that the next toss shows heads.`, s: [R`后验 \(\text{Beta}(3+6,\ 3+1)=\text{Beta}(9,4)\)`, R`MLE \(=6/7=0.857\)`, R`MAP \(=\frac{9-1}{9+4-2}=\frac8{11}=0.727\)`, R`后验预测 = 后验均值 \(=\frac9{13}=0.692\)`], a: '0.857、0.727、0.692' },
      { q: R`噪声方差 \(\sigma^2=9\) 已知，先验 \(\mu\sim\mathcal N(0,1)\)。要让后验均值至少走到样本均值的一半，需要多少个样本？`, en: R`The noise variance \(\sigma^2=9\) is known and the prior is \(\mu\sim\mathcal N(0,1)\). How many samples are needed for the posterior mean to move at least half of the way towards the sample mean?`, s: [R`先验精度 1，数据精度 \(N/9\)`, R`\(\mu_N=\frac{N/9}{1+N/9}\,\bar x=\frac{N}{N+9}\,\bar x\)`, R`要求 \(\frac{N}{N+9}\ge\frac12\)`], a: R`\(N\ge9\)。这时先验相当于 \(\sigma^2/\tau^2=9\) 个虚拟样本` }
    ],
    summary: [
      { t: '似然', d: '独立数据的概率连乘，看成 θ 的函数', f: R`p(\mathcal D|\theta)=\prod_n p(x_n|\theta)` },
      { t: 'MLE', d: '取对数、求导、令其为 0', f: R`\hat\theta_{\text{MLE}}=\frac{N_1}{N_1+N_0}` },
      { t: '后验更新', d: 'Beta 先验：把次数加上去', f: R`\text{Beta}(a+N_1,\ b+N_0)` },
      { t: 'MAP', d: '后验最高点，等于加了惩罚的 MLE', f: R`\arg\max_\theta[\ln p(\mathcal D|\theta)+\ln p(\theta)]` },
      { t: '后验预测', d: '所有参数按后验加权平均', f: R`p(x^*|\mathcal D)=\int p(x^*|\theta)\,p(\theta|\mathcal D)\,d\theta` },
      { t: '高斯', d: '均值、方差的 MLE', f: R`\hat\mu=\frac1N\sum x_n,\ \hat\sigma^2=\frac1N\sum(x_n-\hat\mu)^2` }
    ],
    read: [
      { b: 'bishop', s: '2.1 节、2.3.6 节', t: '读 Beta 先验和高斯均值的贝叶斯推断' },
      { b: 'pml1', s: '4.2 节、4.5–4.6 节', t: '读 MLE、正则化和后验预测' }
    ]
  });
})();
