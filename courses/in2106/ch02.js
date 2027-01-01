/* IN2106 第 2 章：项目规划——可检验的目标、最小版本、估算、关键路径、甘特图、风险、看板、燃尽图 */
(function () {
  const { seg, clamp, fmt, range, rng } = LA, PI = Math.PI;
  /* 关键路径法：T = {名:{d 天数, p 前置}}，返回最早/最晚时间 */
  function cpm(T) {
    const K = Object.keys(T), es = {}, ef = {}, ls = {}, lf = {};
    const fwd = k => { if (ef[k] == null) { es[k] = Math.max(0, ...T[k].p.map(fwd)); ef[k] = es[k] + T[k].d; } return ef[k]; }; K.forEach(fwd); const E = Math.max(...K.map(k => ef[k]));
    const back = k => { if (ls[k] == null) { const n = K.filter(j => T[j].p.includes(k)); lf[k] = n.length ? Math.min(...n.map(back)) : E; ls[k] = lf[k] - T[k].d; } return ls[k]; }; K.forEach(back);
    return { es, ef, ls, lf, E };
  }
  /* 20 次停靠误差（厘米）：固定种子 */
  const DOCK = (() => { const r = rng(12); return range(20, () => [r.n(.8, 1.9), r.n(-.5, 1.9)]); })();
  /* 对数正态的任务耗时，中位数 10 天 */
  const PAR = (() => { const r = rng(5); return range(2000, () => range(5, () => 10 * Math.exp(.18 * r.n()))); })();
  const lnGamma = x => { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .001208650973866179, -.000005395239384953]; let y = x, t = x + 5.5; t -= (x + .5) * Math.log(t); let q = 1.000000000190015; c.forEach(v => { q += v / ++y; }); return -t + Math.log(2.5066282746310005 * q / x); };

  RCI.chapter(2, {
    title: '项目规划', en: 'Project Planning',
    intro: { need: '第 1 章的工作量概念。概率只用到"发生的可能性是几分之几"。', goals: ['把一句愿望改写成能判定真假的需求', '说出最小可用版本该怎么切、为什么', '用三点估算给任务估时间，并把几个任务加起来', '手算关键路径和浮动时间，说出该压缩哪个任务', '用风险敞口给风险排序，用看板和燃尽图发现落后'] },
    steps: [
      {
        sec: 'A 定目标', title: '把愿望改成能判真假的句子',
        why: ['第 1 章末尾问清了边界，现在要把目标写下来。', '写得能检验，组员、导师、评分的人看到的就是同一件事。', '日常："少吃点"和"晚饭不超过一碗饭"｜工业现场：合同附件里的验收条款，每一条都带数字'],
        q: '"让机器人停得准一点"，算不算一个目标？',
        body: '一条好需求能被一次测试判为<b>通过</b>或<b>不通过</b>。它至少要写清四件事：<br><ul><li><b>场景</b>：平地、白天、取杯点</li><li><b>次数</b>：20 次</li><li><b>指标</b>：停靠误差 \\(\\le r\\) 厘米</li><li><b>门槛</b>：至少 \\(k\\) 次达标</li></ul>画面里 20 个点是同一台机器人的 20 次停靠。切到"愿望"，三个人各说各话；切到"可检验"，拖动 \\(r\\) 和 \\(k\\)，结论由数据给出。',
        bodyS: '跟理发师说"剪短一点"，出来的结果全凭运气；说"两边留 3 毫米"，谁剪都差不多。<br>画面里是机器人停了 20 次留下的点。先看"愿望"：同一批点，三个人三种说法。再切到"可检验"：<b>画个圈，数圈里有几个</b>，没有争论的余地。',
        one: '好需求 = 场景 + 次数 + 指标 + 门槛，测一次就有结论。', next: '目标清楚了，先做哪一块？',
        mis: '门槛越高显得越厉害——写了 1 毫米而机器人的轮式定位只有 2 厘米，等于提前宣布失败。门槛要参考真正用得上的精度。',
        scene: '2d', view: { x: [-7, 7], y: [-5.6, 5.6] },
        knobs: [{ type: 'chips', k: 'm', label: '写法', opts: [['wish', '愿望'], ['test', '可检验']], val: 'test' }, { k: 'r', label: '允许误差 r', min: 1, max: 5, step: .1, val: 3, unit: ' cm' }, { k: 'k', label: '至少几次达标', min: 10, max: 20, step: 1, val: 18 }],
        draw(g, s, t) {
          const cx = -1.9, on = Math.min(20, Math.floor(t * 9)), hit = p => Math.hypot(...p) <= s.r, X = p => cx + p[0] * .85, Y = p => .3 + p[1] * .85, wish = s.m === 'wish';
          g.circle(cx, .3, 5 * .85, { c: 'line', w: 1, dash: true }); g.line(cx - .5, .3, cx + .5, .3, { c: 'mut', w: 1.5 }); g.line(cx, -.2, cx, .8, { c: 'mut', w: 1.5 });
          if (!wish) { g.circle(cx, .3, s.r * .85, { fill: 'green', fa: .13, c: 'green', w: 2.5 }); g.text(cx, .3 + s.r * .85, `r = ${fmt(s.r, 1)} cm`, { c: 'green', bold: 1, dy: -12 }); }
          DOCK.slice(0, on).forEach(p => g.dot(X(p), Y(p), { r: 6, c: wish ? 'blue' : hit(p) ? 'green' : 'red' }));
          if (wish) [['组员', '我觉得挺准的', 2.7], ['另一位组员', '有几次偏得离谱', .3], ['导师', '你说的"准"是多少？', -2.1]].forEach(([a, b, y]) => { g.rect(3.1, y - .85, 3.8, 1.7, { fill: 'panel', c: 'line', w: 1.5, r: 14 }); g.text(3.35, y + .42, a, { align: 'left', bold: 1, c: 'mut', fs: 13, bg: false }); g.text(3.35, y - .25, b, { align: 'left', fs: 15, bg: false, max: 3.4 * g.ux }); });
          else { const n = DOCK.slice(0, on).filter(hit).length, ok = n >= s.k; g.rect(3.1, -1.6, 3.8, 4.3, { fill: 'panel', c: on < 20 ? 'line' : ok ? 'green' : 'red', w: 2.5, r: 14 }); g.text(5, 2.1, '平地，20 次停靠', { bold: 1, fs: 14, bg: false }); g.text(5, 1.45, `误差 ≤ ${fmt(s.r, 1)} cm`, { fs: 14, bg: false }); g.text(5, .85, `至少 ${s.k} 次达标`, { fs: 14, bg: false }); g.text(5, .02, `${n} / 20`, { fs: 26, bold: 1, bg: false }); g.text(5, -1, on < 20 ? '测试中' : ok ? '通过' : '不通过', { fs: 20, bold: 1, bg: false, c: on < 20 ? 'mut' : ok ? 'green' : 'red' }); }
          g.text(cx, -4.75, '十字 = 取杯点；圆点 = 每次停下的位置', { c: 'mut', fs: 13 });
        }
      },
      {
        sec: 'A 定目标', title: '先做哪一块：两种切法',
        g: { q: '四个模块，每个都要做三轮才算完善，每轮 1 周，一共 12 周。第 6 周导师来看，哪种做法能演示一个会动的机器人？', o: ['按感知、规划、控制的顺序做精', '每个模块先做简版，连起来跑通', '两种都要到第 12 周才能演示'], a: 1, why: '横着做到第 6 周，感知和规划很漂亮，但控制和界面还是零，什么都演示不了。竖着做，第 4 周就有一个简陋但完整的机器人。' },
        q: '活这么多，先做哪一块？',
        body: '系统能演示到什么程度，由<b>最弱的模块</b>决定：可演示水平 \\(=\\min(\\)各模块完成的层数\\()\\)。<br>横着切：一个模块做到满分再做下一个，前 9 周 \\(\\min\\) 一直是 0。<br>竖着切：先做出<b>最小可用版本</b>（MVP），每个模块只有最简单的一层，但从输入到输出是通的。接口、单位、坐标系的错误在第 4 周就暴露，这时改动还便宜。',
        bodyS: '盖四层楼的样板房：一种盖法是先把<b>客厅</b>装修到顶级，再去砌厨房；另一种是先让水、电、门、床都能凑合用，<b>当晚就能住人</b>，再慢慢换好的。<br>拖动周数，看下面两条台阶：绿色的一直在往上走，灰色的拖到第 10 周才开始跳。',
        one: '先让整条链路通起来，再一层层加强。', next: '那每一小块到底要花多少天？',
        mis: '最小版本 = 半成品——它是完整的，只是每块都很简单：用颜色块当目标、直线当规划、慢速走。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'w', label: '做到第几周', min: 0, max: 12, step: 1, val: 6, unit: ' 周' }],
        draw(g, s, t) {
          const M = ['感知', '规划', '控制', '界面'], w = s.locked ? 0 : s.w, H = (i, l) => i * 3 + l, V = (i, l) => l * 4 + i, lev = (f, w) => range(4, i => range(3).filter(l => f(i, l) < w).length);
          [[s.locked ? '切法甲：按模块排' : '横着切：一个个做到最好', H, s.locked ? 'blue' : 'gray', .35], [s.locked ? '切法乙：按层排' : '竖着切：先通，再加强', V, s.locked ? 'blue' : 'green', 5.25]].forEach(([n, f, c, x0]) => { const L = lev(f, w), m = Math.min(...L); g.text(x0 + 2.2, 7.6, n, { bold: 1, c, fs: 16 }); M.forEach((q, i) => { range(3).forEach(l => { const on = f(i, l) < w; g.rect(x0 + i * 1.12, 4.55 + l * .85, 1.02, .77, { fill: on ? c : 'panel', fa: on ? .35 + l * .22 : 1, c: on ? c : 'line', w: 1.5 }); g.text(x0 + i * 1.12 + .51, 4.55 + l * .85 + .385, `第${f(i, l) + 1}周`, { fs: 12, bg: false, c: on ? 'ink' : 'mut' }); }); g.text(x0 + i * 1.12 + .51, 4.3, q, { fs: 14, bold: 1 }); }); if (!s.locked) g.text(x0 + 2.2, 3.72, m ? `能演示：第 ${m} 层水平` : '还演示不了', { bold: 1, fs: 15, c: m ? 'green' : 'red' }); });
          const X = q => 1.2 + q * .68, Y = q => .85 + q * .72; g.arrow(1.2, .85, 9.8, .85, { c: 'mut', w: 1.5, head: 9 }); g.arrow(1.2, .85, 1.2, 3.35, { c: 'mut', w: 1.5, head: 9 }); g.text(.65, 2.2, '可演示\n的层数', { fs: 12, c: 'mut' }); [0, 3, 6, 9, 12].forEach(q => g.text(X(q), .85, q, { dy: 14, c: 'mut', fs: 12 })); g.text(9.75, .85, '周', { dy: 14, c: 'mut', fs: 12 });
          [[H, 'gray', -.04], [V, 'green', .04]].forEach(([f, c, d]) => { const P = []; range(13).forEach(q => { const m = Math.min(...lev(f, q)), p = q ? Math.min(...lev(f, q - 1)) : 0; P.push([X(q), Y(p) + d], [X(q), Y(m) + d]); }); if (!s.locked) g.path(P, { c, w: 3.5 }); }); g.line(X(w), .85, X(w), 3.1, { c: 'orange', dash: true, w: 2 });
        }
      },
      {
        sec: 'B 排时间', title: '估时间：说三个数，别说一个数',
        why: ['上一步做了工作分解，把活切成小块，每块要估个天数。', '只报一个数会藏起"可能翻车"的那一面；报三个数，尾巴就看得见。', '日常：去机场，顺利 40 分钟，平时 50，堵车 2 小时｜工业现场：大型工程排期用的 PERT 估算'],
        q: '每一小块到底要花多少天？',
        body: '<b>三点估算</b>：给出最顺利 \\(o\\)、最可能 \\(m\\)、最不顺 \\(p\\) 三个天数，期望和标准差取\\[E=\\frac{o+4m+p}{6},\\qquad \\sigma=\\frac{p-o}{6}\\]\\(\\sigma\\) 表示"上下浮动多少很正常"。拖动三个点：把 \\(p\\) 往右拉，\\(E\\) 会被拖着跑，超过你心里那个"最可能"的数。做软件和机器人，右边的尾巴几乎总是更长，所以<b>报最可能的天数，等于平均会超时</b>。',
        bodyS: '问朋友几点到，他说"大概半小时"。再问一句："最快呢？堵车呢？"他说"20 分钟，或者一个半小时"。<b>这才是有用的回答</b>。<br>画面里的小山就是可能花的时间。把右边的点往远处拉，小山拖出一条长尾巴，红线（平均要花的时间）也跟着往右移，离山尖越来越远。',
        one: '期望 = (o + 4m + p) / 6，尾巴越长，期望越靠后。', next: '每块都有天数了，加起来就是工期吗？',
        ex: { q: '三个任务先后做：(1,2,3)、(2,4,12)、(3,5,7) 天。总期望和总标准差是多少？', s: ['期望分别为 \\(\\frac{1+8+3}{6}=2\\)，\\(\\frac{2+16+12}{6}=5\\)，\\(\\frac{3+20+7}{6}=5\\)', '总期望 \\(2+5+5=12\\) 天（"最可能"相加只有 11 天）', '标准差分别为 \\(0.333,\\ 1.667,\\ 0.667\\)', '互不影响时方差相加：\\(\\sigma=\\sqrt{0.111+2.778+0.444}=1.83\\) 天'], a: '约 12 天，浮动 ±1.8 天。不确定性几乎全来自第二个任务' },
        mis: '标准差也能直接相加——相加的是方差（标准差的平方），再开方。前提是几个任务的快慢互不影响。',
        note: '权重 1、4、1 来自把任务时长近似成一种特定形状的 Beta 分布，画面里的曲线就是它。它是经验公式，用来提醒你考虑尾巴。',
        drag: '拖动三个点：顺利、最可能、不顺',
        scene: '2d', view: { x: [-1, 16], y: [-1.6, 6.4], free: true },
        init(s) { s.o = [2, 0]; s.m = [4, 0]; s.p = [12, 0]; },
        draw(g, s, t) {
          s.m[0] = clamp(s.m[0], .6, 14.6); s.o[0] = clamp(s.o[0], .2, s.m[0] - .3); s.p[0] = clamp(s.p[0], s.m[0] + .3, 15);
          const o = s.o[0], m = s.m[0], p = s.p[0], a = 1 + 4 * (m - o) / (p - o), b = 1 + 4 * (p - m) / (p - o), lB = lnGamma(a) + lnGamma(b) - lnGamma(a + b), f = x => { const u = (x - o) / (p - o); return u <= 0 || u >= 1 ? 0 : Math.exp((a - 1) * Math.log(u) + (b - 1) * Math.log(1 - u) - lB); }, pk = f(m) || 1, E = (o + 4 * m + p) / 6, sd = (p - o) / 6;
          g.line(0, 0, 15.6, 0, { c: 'mut', w: 1.5 }); [0, 5, 10, 15].forEach(x => { g.line(x, -.08, x, .08, { c: 'mut' }); g.text(x, 0, x + ' 天', { dy: 42, c: 'mut', fs: 12 }); });
          g.plot(x => f(x) / pk * 4.4 * seg(t, 0, .8), o, p, { c: 'blue', w: 3, area: 0 }); g.rect(E - sd, 0, 2 * sd, .28, { fill: 'red', fa: .25, c: null, r: 2 }); g.line(E, 0, E, 5.2, { c: 'red', w: 3 }); g.text(E, 5.2, `期望 ${fmt(E, 1)} 天`, { c: 'red', bold: 1, fs: 16, dy: -14 }); g.line(m, 0, m, 4.4, { c: 'blue', dash: true, w: 1.5 });
          g.handle('o', s.o, { lockY: true, c: 'green', label: '顺利 o', dy: 24 }); g.handle('m', s.m, { lockY: true, c: 'blue', label: '最可能 m', dy: 24 }); g.handle('p', s.p, { lockY: true, c: 'orange', label: '不顺 p', dy: 24 });
        },
        info: s => { const [o, m, p] = [s.o[0], s.m[0], s.p[0]]; return `\\(E=(${fmt(o, 1)}+4\\times${fmt(m, 1)}+${fmt(p, 1)})/6=${fmt((o + 4 * m + p) / 6, 1)}\\) 天，\\(\\sigma=${fmt((p - o) / 6, 1)}\\) 天`; }
      },
      {
        sec: 'B 排时间', title: '关键路径：工期到底由谁决定',
        why: ['上一步有了每块的天数，但有些活能并行，有些必须等。', '找出"谁晚一天，全组就晚一天"，人手该往那里放。', '日常：煮饭 30 分钟、炒菜 10 分钟，饭决定几点开饭｜工业现场：产线停机检修，工期表就是一张这样的网'],
        g: { q: '画面里的项目，C（写控制）从 4 天缩短到 2 天，总工期能提前几天？', o: ['提前 2 天', '一天也不提前', '提前 1 天'], a: 1, why: 'C 和 B 并行，B 要 5 天。C 再快，后面的 D 还是得等 B。C 不在最长的那条链上，缩短它没有用。' },
        q: '每块的天数加起来，就是工期吗？',
        body: '先<b>从左往右</b>算最早：一个任务的最早开始 = 所有前置任务最早结束里<b>最大</b>的那个。<br>再<b>从右往左</b>算最晚：最晚结束 = 所有后续任务最晚开始里<b>最小</b>的那个。<br><b>浮动时间</b> = 最晚开始 − 最早开始。浮动为 0 的任务连成<b>关键路径</b>（红色），它的长度就是最短工期。方框里蓝字是最早开始–结束，紫字是最晚开始–结束。',
        bodyS: '几个人一起出门：一个化妆 50 分钟，一个找钥匙 5 分钟。找钥匙的再麻利也没用，<b>大家都在等化妆的那位</b>。<br>红色的链子就是"化妆的那位"。拖动 B 的天数往下降，到某一刻红链子会突然跳到别处：现在轮到别人被等了。',
        one: '工期 = 最长链的长度；只有压缩这条链才有用。', next: '算清了先后，怎么排到日历上？',
        ex: { q: '用画面的默认天数手算：A3，B5（等 A），C4（等 A），D3（等 B 和 C），F8（买零件，不等人），E2（等 D 和 F）。求工期、关键路径和 C、F 的浮动时间。', s: ['最早结束：A=3，B=8，C=7，D=max(8,7)+3=11，F=8，E=max(11,8)+2=13', '最晚结束：E=13，D=11，F=11，B=8，C=8，A=3', '最晚开始：C=8−4=4，F=11−8=3', '浮动：C=4−3=1，F=3−0=3，其余为 0'], a: '工期 13 天；关键路径 A→B→D→E；C 可拖 1 天，F 可拖 3 天' },
        mis: '关键路径 = 最重要的任务——它只说"时间上最紧"。买零件（F）不在链上，但一旦卖家缺货，它立刻变成关键。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'B', label: 'B 做感知', min: 1, max: 9, step: 1, val: 5, unit: ' 天' }, { k: 'C', label: 'C 写控制', min: 1, max: 9, step: 1, val: 4, unit: ' 天' }, { k: 'F', label: 'F 买零件', min: 2, max: 16, step: 1, val: 8, unit: ' 天' }],
        draw(g, s, t) {
          const T = { A: { d: 3, p: [], n: 'A 搭框架' }, B: { d: s.B, p: ['A'], n: 'B 做感知' }, C: { d: s.C, p: ['A'], n: 'C 写控制' }, D: { d: 3, p: ['B', 'C'], n: 'D 集成' }, F: { d: s.F, p: [], n: 'F 买零件' }, E: { d: 2, p: ['D', 'F'], n: 'E 上真机' } }, r = cpm(T), P = { A: [1.2, 4.9], B: [3.8, 6.4], C: [3.8, 3.6], D: [6.3, 4.9], F: [3.8, 1.4], E: [8.75, 3.3] }, crit = k => !s.locked && r.ls[k] - r.es[k] < 1e-9, hw = .98, hh = .68, k0 = seg(t, .2, 1);
          Object.keys(T).forEach(k => T[k].p.forEach(j => { const c = crit(j) && crit(k) && r.ef[j] === r.es[k]; g.arrow(P[j][0] + hw, P[j][1], P[k][0] - hw - .04, P[k][1], { c: c ? 'red' : 'mut', w: c ? 5 : 2 }); }));
          Object.keys(T).forEach(k => { const [x, y] = P[k], c = crit(k); g.rect(x - hw, y - hh, 2 * hw, 2 * hh, { fill: 'panel', c: c ? 'red' : 'line', w: c ? 3.5 : 1.5, r: 10 }); g.text(x, y + .02, `${T[k].n}  ${T[k].d}天`, { bold: 1, fs: 13.5, bg: false, max: 1.85 * g.ux }); g.text(x, y + .42, `最早 ${r.es[k]}–${r.ef[k]}`, { fs: 12, c: 'blue', bg: false, a: k0 }); g.text(x, y - .4, `最晚 ${r.ls[k]}–${r.lf[k]}`, { fs: 12, c: 'purple', bg: false, a: k0 }); if (!c) g.text(x, y - hh, `可拖 ${r.ls[k] - r.es[k]} 天`, { fs: 12.5, c: 'green', bold: 1, dy: 13, a: k0 }); });
          g.text(8.2, 7.4, `工期 ${r.E} 天`, { fs: 24, bold: 1, c: 'red' }); if (!s.locked) g.text(8.2, 6.8, '红色 = 关键路径', { fs: 13, c: 'red' }); const u = (t * .5) % 1; Object.keys(T).forEach(k => T[k].p.forEach(j => { if (crit(j) && crit(k) && r.ef[j] === r.es[k]) g.dot(P[j][0] + hw + (P[k][0] - P[j][0] - 2 * hw) * u, P[j][1] + (P[k][1] - P[j][1]) * u, { r: 5, c: 'yellow' }); }));
        }
      },
      {
        sec: 'B 排时间', title: '甘特图：亲手把计划排开',
        q: '先后关系算清了，怎么排到日历上？',
        body: '<b>甘特图</b>横轴是日期，每个任务一根横条。排的时候要同时满足两类限制：<br>① <b>依赖</b>：前置没做完，后面不能开始（红色箭头表示违反）。<br>② <b>资源</b>：机器人只有一台，两个要用真机的任务（带 ● 的）不能重叠。<br>现在这张计划是乱的。拖动每根横条左端的圆点，把问题数降到 0，再试着让结束日压进第 20 天的截止线。',
        bodyS: '一口锅、五道菜：洗菜在切菜前面，炒菜在切菜后面，而且<b>锅只有一口</b>，两道炒菜不能同时下。<br>画面里每根横条就是一道菜，左边的圆点可以拖。红箭头表示"还没切就下锅了"，黄色方块表示"两道菜在抢锅"。把红的黄的都消掉，这桌菜就排得开了。',
        one: '排计划要同时满足先后关系和资源独占。', next: '计划排得刚刚好，为什么现实里还是会晚？',
        drag: '拖动横条左端的圆点（按整天移动）',
        scene: '2d', view: { x: [-5.2, 25], y: [-1.6, 6.6], free: true },
        knobs: [{ type: 'button', label: '看一种可行排法', on: s => [0, 4, 4, 10, 15].forEach((x, i) => { s.b[i][0] = x; }) }, { type: 'button', label: '打乱', on: s => [0, 2, 3, 8, 11].forEach((x, i) => { s.b[i][0] = x; }) }],
        init(s) { s.b = [0, 2, 3, 8, 11].map((x, i) => [x, 5 - i]); },
        draw(g, s, t) {
          const D = [4, 6, 5, 5, 5], N = ['1 搭仿真', '2 写算法', '3 装传感器 ●', '4 真机调参 ●', '5 真机评测 ●'], dep = [[0, 1], [1, 3], [2, 3], [3, 4]], real = [2, 3, 4], C = ['teal', 'blue', 'orange', 'purple', 'green']; s.b.forEach((p, i) => { p[1] = 5 - i; });
          range(6).forEach(i => { const x = i * 5; g.line(x, .4, x, 5.75, { c: 'line', w: 1 }); if (x < 25) g.text(x, .4, x ? `第${x}天` : '开始', { dy: 13, fs: 12, c: 'mut' }); }); g.line(20, .2, 20, 6.1, { c: 'red', w: 2.5, dash: true }); g.text(20, 6.3, '截止', { c: 'red', bold: 1, fs: 13 });
          let bad = 0; s.b.forEach(([x, y], i) => { const X = Math.round(x); g.text(-.6, y, N[i], { align: 'right', bold: 1, fs: 13.5, c: C[i] }); g.rect(X, y - .3, D[i], .6, { fill: C[i], fa: .4, c: C[i], w: 2, r: 5 }); g.text(X + D[i] / 2 + .2, y, D[i] + ' 天', { fs: 12.5, bg: false, bold: 1 }); });
          real.forEach((i, a) => real.slice(a + 1).forEach(j => { const p = Math.round(s.b[i][0]), q = Math.round(s.b[j][0]), l = Math.max(p, q), r = Math.min(p + D[i], q + D[j]); if (r > l) { bad++; [i, j].forEach(k => g.rect(l, 5 - k - .3, r - l, .6, { fill: 'yellow', fa: .75, c: 'orange', w: 2, r: 3 })); } }));
          dep.forEach(([i, j]) => { const a = Math.round(s.b[i][0]) + D[i], b = Math.round(s.b[j][0]), no = b < a; if (no) bad++; g.arrow(a, 5 - i - .3, b + .02, 5 - j + .32, { c: no ? 'red' : 'mut', w: no ? 3.5 : 1.8 }); });
          s.b.forEach((p, i) => g.handle('b' + i, p, { lockY: true, r: 8, c: C[i], min: [0, 0], max: [19, 6], on: q => { q[0] = Math.round(q[0]); } })); const end = Math.max(...s.b.map((p, i) => Math.round(p[0]) + D[i])); s.bad = bad; s.end = end;
          g.text(10, -.75, bad ? `还有 ${bad} 处冲突` : end <= 20 ? `没有冲突，第 ${end} 天完成` : `没有冲突，但第 ${end} 天才完成，超了 ${end - 20} 天`, { bold: 1, fs: 18, c: bad ? 'red' : end <= 20 ? 'green' : 'orange' });
        },
        info: s => `问题：<b class="${s.bad ? 'no' : 'ok'}">${s.bad == null ? '—' : s.bad}</b>　完成日：第 <b>${s.end == null ? '—' : s.end}</b> 天`
      },
      {
        sec: 'B 排时间', title: '两条支线，在同一点会合',
        g: { q: '两条支线各有 50% 的把握在第 10 天做完，互不影响。第 10 天能准时会合的概率是？', o: ['50%', '75%', '25%'], a: 2, why: '两条都准时才能会合：\\(0.5\\times0.5=0.25\\)。会合点等的是最慢的那条。' },
        q: '计划排得刚刚好，为什么现实里还是会晚？',
        body: '\\(k\\) 条互相独立的支线，每条准时的概率是 \\(q\\)，在同一点会合，准时的概率是 \\[P=q^k\\]画面真的抽了 2000 次：每条支线耗时的中位数是 10 天，会合时间取<b>最慢</b>的那条。支线越多，直方图越往右挪。<br>对策：在<b>会合点前面</b>留缓冲，别把缓冲平均撒到每个任务里；拖动缓冲看概率怎么回升。',
        bodyS: '约五个朋友看电影，每人都有一半可能迟到。五个人<b>全都</b>准点的机会只有三十分之一。电影院门口等的永远是最慢的那位。<br>办法是告诉大家"六点四十集合"，电影其实七点开场。把"会合前的缓冲"滑块往右拖，画面里出现一条绿线，那就是真正的开场时间，绿色的部分马上变多。',
        one: '会合点的准时概率是各支线概率的乘积，缓冲要放在会合前。', next: '除了慢，还有哪些事可能直接把项目打断？',
        ex: { q: '四条独立支线，每条准时概率 0.8。会合准时的概率？想让它达到 0.8，每条需要多高？', s: ['\\(0.8^4=0.4096\\)', '反过来解 \\(q^4=0.8\\)：\\(q=0.8^{1/4}\\approx0.946\\)'], a: '约 41%；每条要做到约 94.6%' },
        note: '真实项目里支线往往不独立（同一个人感冒，几条一起慢），那时概率会介于单条和乘积之间。',
        scene: '2d', view: { x: [5, 21], y: [-1.1, 7.2], free: true },
        knobs: [{ k: 'k', label: '并行支线数', min: 1, max: 5, step: 1, val: 2 }, { k: 'b', label: '会合前的缓冲', min: 0, max: 6, step: .5, val: 0, unit: ' 天' }],
        draw(g, s, t) {
          const D = 10 + s.b, B = range(32, () => 0), n = s.locked ? 0 : Math.min(2000, Math.floor(200 + t * 900)); let ok = 0; PAR.slice(0, n).forEach(r => { const m = Math.max(...r.slice(0, s.k)); if (m <= D) ok++; const i = Math.floor((m - 5) / .5); if (i >= 0 && i < 32) B[i]++; });
          const mx = Math.max(...B, 1); g.line(5, 0, 20.8, 0, { c: 'mut', w: 1.5 }); [5, 10, 15, 20].forEach(x => g.text(x, 0, x + ' 天', { dy: 15, fs: 12, c: 'mut' })); B.forEach((v, i) => { const x = 5 + i * .5; if (v) g.rect(x + .03, 0, .44, 5.2 * v / mx, { fill: x + .5 <= D + 1e-9 ? 'green' : 'red', fa: .6, c: null, r: 1 }); });
          g.line(10, 0, 10, 5.7, { c: 'gray', dash: true, w: 2 }); g.text(10, 5.7, '计划第 10 天', { c: 'gray', fs: 12.5, dy: -11, align: 'right' }); if (s.b) { g.line(D, 0, D, 6.1, { c: 'green', w: 3 }); g.text(D, 6.1, `含缓冲：第 ${fmt(D, 1)} 天`, { c: 'green', bold: 1, fs: 13, dy: -11, align: 'left', dx: -4 }); }
          s.P = ok / (n || 1); s.n = n; if (n) g.text(17.6, 4.4, `准时会合\n${fmt(100 * ok / n, 0)}%`, { bold: 1, fs: 22, c: ok / n > .7 ? 'green' : 'red' }); g.text(13, -.95, '最慢的一条什么时候做完（2000 次抽样）', { c: 'mut', fs: 13 });
        },
        info: s => `抽样 ${s.n || 0} 次，准时 <b>${fmt(100 * (s.P || 0), 1)}%</b>${s.b ? '' : `；理论值 \\(0.5^{${s.k}}=${fmt(100 * .5 ** s.k, 1)}\\%\\)`}`
      },
      {
        sec: 'C 管风险', title: '风险敞口：概率 × 损失', noterm: ['信号'],
        why: ['上一步是"会慢多少"，这一步是"会不会突然断掉"。', '人的直觉只盯着最可怕的事，乘一下才知道该先防谁。', '日常：雨伞值得带，防陨石的头盔不值得｜工业现场：风险登记表是项目审查的固定材料'],
        q: '哪些事最值得提前防？',
        body: '每个风险写两个数：发生概率 \\(p\\) 和损失 \\(L\\)（折成小时）。<b>风险敞口</b> \\(=p\\times L\\)，单位也是小时，表示"平均来说会赔进去多少"。<br>防范措施值不值得，看它省下的敞口是否大于自己的成本：\\[\\text{净收益}=(p-p\')L-\\text{成本}\\]拖动圆点，看右侧排序怎么变。曲线是等敞口线：同一条线上的风险一样贵。',
        bodyS: '出远门带什么：下雨很可能，后果是湿个头；护照丢了不太可能，后果是走不了。<b>把"多可能"和"多惨"乘起来</b>，才能放在一起比。<br>画面越往右上越红。拖动圆点往右上走，它在右边的榜单里就往上爬。榜首的两个先处理，榜尾的写下来就行。',
        one: '先处理 p × L 最大的风险，防范成本要小于省下的敞口。', next: '计划和风险都有了，每天怎么盯着它走？',
        ex: { q: '电机驱动板烧坏的概率 30%，重新订货要耽误 40 小时。花 4 小时提前订一块备板，能把耽误的概率降到 5%。值不值？', s: ['原敞口 \\(0.3\\times40=12\\) 小时', '买备板后 \\(0.05\\times40=2\\) 小时', '净收益 \\(12-2-4=6\\) 小时'], a: '值得，平均省 6 小时' },
        mis: '写了风险表就安全了——没有负责人和触发条件的风险表只是装饰。每条后面要写"谁盯着、看到什么信号就启动备案"。',
        drag: '拖动圆点改变概率和损失',
        scene: '2d', view: { x: [-.12, 1.62], y: [-10, 66], free: true },
        init(s) { s.p = [['硬件坏', [.3, 40], 'red'], ['网络不通', [.6, 12], 'blue'], ['组员退课', [.1, 55], 'purple'], ['数据不够', [.45, 25], 'orange']]; },
        draw(g, s) {
          g.heat((x, y) => x * y, { x: [0, 1], y: [0, 60], n: 26, m: 20, lo: 0, hi: 60, cm: 'heat', a: .55 }); g.axes({ at: [0, 0], xt: [], yt: [20, 40, 60], yl: '损失（小时）', c: 'mut' }); [0, .5, 1].forEach(x => g.text(x, 0, x * 100 + '%', { dy: 14, c: 'mut', fs: 12 })); g.text(.5, -7.2, '发生概率 p', { c: 'mut', fs: 13, bold: 1 });
          [6, 12, 24].forEach(e => { g.clip(() => g.plot(x => { const y = e / x; return y > 60 ? NaN : y; }, .02, 1, { c: 'ink', w: 1.2, dash: true, a: .55 })); g.text(1, e, e + ' h', { fs: 12, c: 'mut', align: 'left', dx: 5 }); });
          const o = s.p.map(([n, p, c]) => [n, p[0] * p[1], c]).sort((a, b) => b[1] - a[1]); g.text(1.18, 62, '敞口排序', { align: 'left', bold: 1, fs: 14 }); o.forEach(([n, e, c], i) => { const y = 52 - i * 13; g.text(1.18, y + 4.6, `${i + 1}. ${n}`, { align: 'left', bold: 1, fs: 13.5, c }); g.rect(1.18, y - 3.6, Math.max(.004, .3 * Math.min(1, e / 30)), 4, { fill: c, fa: .7, c: null, r: 2 }); g.text(1.18 + .3 * Math.min(1, e / 30), y - 1.6, fmt(e, 1) + ' h', { align: 'left', dx: 6, fs: 12.5 }); });
          s.p.forEach(([n, p, c], i) => g.handle('r' + i, p, { c, label: n, min: [0.02, 1], max: [.98, 60] }));
        }
      },
      {
        sec: 'D 盯进度', title: '看板：同时开几个头合适',
        g: { q: '小组一天能干完 1 张卡片的活。同时开着 8 张，和同时只开 2 张相比，一天完成的张数会怎样？', o: ['开 8 张完成得多，大约 4 倍', '两种一样多，单张等得更久', '开 2 张完成得多，8 张停滞'], a: 1, why: '总产能没变，一天还是 1 张。但每张卡从开始到完成要 8 天而不是 2 天：反馈来得晚，错误发现得也晚。' },
        q: '计划有了，每天怎么盯着它走？',
        body: '<b>看板</b>把任务写成卡片，按"待办 → 进行中 → 完成"排开。关键是给"进行中"设<b>上限</b>（WIP limit）。<br>稳定运行时，<b>Little 定律</b>成立：\\[\\text{完成一件要多久}=\\frac{\\text{在制品数量}}{\\text{每天完成几件}}\\]画面里产能固定为每天 1 张，平均分给所有进行中的卡片。改变上限，看"平均耗时"怎么跟着变。',
        bodyS: '一个厨师同时炒八个锅，每锅翻两下就去下一锅，客人都看着锅里冒烟，<b>谁也没吃上</b>。只炒两锅，菜一样多，但第一位客人很快就吃上了，咸了也能马上说。<br>画面中间那一栏就是灶台。把上限调大，卡片的进度条全都在慢慢爬。',
        one: '限制在制品，产量不变，每件更快到头。', next: '那怎么判断整体是快了还是慢了？',
        ex: { q: '组里 3 个人，平均每周完成 6 张卡，进行中有 15 张。一张卡从开始到完成平均多久？想压到 1 周，进行中最多留几张？', s: ['\\(15/6=2.5\\) 周', '反过来：在制品 \\(=1\\times6=6\\) 张'], a: '2.5 周；最多 6 张（每人 2 张）' },
        note: '画面假设切换任务不花力气。现实里每次切换都要重新回忆上下文，所以在制品太多时，产量本身也会下降。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'n', label: '进行中上限', min: 1, max: 9, step: 1, val: 2, on: (v, s) => { s.c = null; } }],
        draw(g, s, t, dt) {
          const n = s.n; if (!s.c) { s.c = range(n, i => ({ id: i + 1, p: 1 - (i + 1) / n + 1 / n * 0, d0: 0 })); s.c.forEach((c, i) => { c.p = i / n; c.st = -i; }); s.day = 0; s.done = []; s.next = n + 1; }
          if (!s.locked) { const d = Math.min(dt, .1) * 1.6; s.day += d; s.c.forEach(c => { c.p += d / n; }); s.c = s.c.map(c => { if (c.p < 1) return c; s.done.push([c.id, s.day - c.st]); return { id: s.next++, p: 0, st: s.day }; }); }
          const col = (x, w, h, c) => { g.rect(x, .9, w, 6.4, { fill: 'panel', c: 'line', w: 1.5, r: 12 }); g.text(x + w / 2, 7.62, h, { bold: 1, fs: 15, c }); }; col(.2, 2.2, '待办', 'mut'); col(2.7, 4.1, `进行中（上限 ${n}）`, 'orange'); col(7.1, 2.7, '完成', 'green');
          range(5).forEach(i => g.box(1.3, 6.65 - i * .95, 1.7, .7, `卡片 ${s.next + i}`, { fs: 13, c: 'line' })); s.c.slice().sort((a, b) => b.p - a.p).forEach((c, i) => { const cx = 3.75 + (i % 2) * 2, cy = 6.65 - Math.floor(i / 2) * 1.2; g.rect(cx - .9, cy - .47, 1.8, .94, { fill: 'panel', c: 'orange', w: 2, r: 8 }); g.text(cx, cy, `卡片 ${c.id}`, { fs: 13, bold: 1, dy: -8, bg: false }); g.rect(cx - .72, cy - .33, 1.44, .2, { fill: 'line', fa: .5, c: null, r: 3 }); if (c.p > .02) g.rect(cx - .72, cy - .33, 1.44 * Math.min(1, c.p), .2, { fill: 'orange', c: null, r: 3 }); });
          s.done.slice(-5).reverse().forEach(([id, d], i) => g.box(8.45, 6.65 - i * .95, 2.3, .7, `卡片 ${id}：${fmt(d, 1)} 天`, { fs: 12.5, c: 'green', w: i ? 1.5 : 3 })); g.text(5, .42, `第 ${fmt(s.day, 0)} 天，已完成 ${s.done.length} 张`, { bold: 1, fs: 15 });
        },
        info: s => { const m = (s.done || []).slice(-6).map(x => x[1]); return `Little 定律：\\(${s.n}/1=${s.n}\\) 天　实测平均：<b>${m.length ? fmt(LA.mean(m), 1) : '—'}</b> 天　产量：每天 1 张`; }
      },
      {
        sec: 'D 盯进度', title: '燃尽图：早点看见"来不及"',
        why: ['看板告诉你今天在忙什么，看不出最后能不能到。', '把剩余工作量画成线，延长一下就知道哪周做完。', '日常：手机电量剩 40%，看掉电速度就知道撑不撑得到晚上｜工业现场：每周例会的第一张图'],
        q: '怎么判断整体是快了还是慢了？',
        body: '<b>燃尽图</b>的纵轴是<b>剩余</b>工作量（点数）。灰线是理想进度：12 周从 100 降到 0。蓝线是实际，平均每周完成 \\(v\\) 点。做到第 \\(w\\) 周还剩 \\(100-vw\\)，按同样速度，预计完成时间是\\[w+\\frac{100-vw-c}{v}\\]其中 \\(c\\) 是砍掉的范围。来不及时能动的只有三样：<b>砍范围、加时间、加人手</b>。学期结束日不会动，加人要先花时间教，所以通常先砍范围。<b>里程碑</b>就是固定在这张图上的检查点。',
        bodyS: '开长途车看油表：<b>剩多少油、每公里耗多少</b>，算一下就知道到不到得了。到不了时，趁还有加油站的时候改道，别等灯亮了再想。<br>虚线是"照现在这样开下去"的结果。它落在红色截止线右边时，点一下"砍 22 点"，看虚线怎么缩回来。',
        one: '剩余 ÷ 速度 = 还要几周；来不及就早点砍范围。', next: '计划会做了。下一章：天天要用的工具，命令行和 Git。',
        ex: { q: '总量 100 点，12 周。前 6 周完成了 39 点。照这个速度几周做完？要赶上第 12 周，得砍多少？', s: ['速度 \\(v=39/6=6.5\\) 点/周', '剩余 61 点，还要 \\(61/6.5\\approx9.4\\) 周，共 15.4 周', '剩下 6 周只能做 \\(6\\times6.5=39\\) 点，要砍 \\(61-39=22\\) 点'], a: '约 15.4 周做完；要砍 22 点' },
        mis: '"完成 90%"说了一个月——百分比靠感觉报，剩下的 10% 往往最难。只有通过验收条件的任务才能从图上扣掉。',
        scene: '2d', view: { x: [-1.4, 18], y: [-14, 112], free: true },
        knobs: [{ k: 'w', label: '现在第几周', min: 1, max: 11, step: 1, val: 6, unit: ' 周' }, { k: 'v', label: '实际速度 v', min: 4, max: 10, step: .5, val: 6.5, unit: ' 点/周' }, { type: 'chips', k: 'c', label: '砍范围', opts: [[0, '不砍'], [10, '砍 10 点'], [22, '砍 22 点']], val: 0 }],
        draw(g, s, t) {
          const N = [0, 3, -2, 4, -3, 2, -2, 3, -1, 2, -3, 1], R = w => 100 - s.v * w + (w > 0 && w < s.w ? N[w % 12] : 0), k = Math.min(s.w, t * 5), left = Math.max(0, 100 - s.v * s.w), aft = Math.max(0, left - s.c), end = s.w + aft / s.v; s.end = end;
          g.axes({ at: [0, 0], xt: [0, 3, 6, 9, 12, 15], yt: [50, 100], yl: '剩余点数' }); g.text(8.5, -11, '周次', { c: 'mut', fs: 13 }); g.line(12, 0, 12, 105, { c: 'red', w: 2.5, dash: true }); g.text(12, 106, '学期结束', { c: 'red', bold: 1, fs: 13, dy: -2 }); g.line(0, 100, 12, 0, { c: 'gray', w: 2 }); g.text(2.4, 80, '理想', { c: 'gray', bold: 1, dx: -18, dy: 16 });
          const P = [[0, 100]]; range(s.w).forEach(i => { if (i + 1 <= k) P.push([i + 1, Math.max(0, R(i + 1))]); }); g.path(P, { c: 'blue', w: 4 }); P.forEach(p => g.dot(p[0], p[1], { r: 4.5, c: 'blue' }));
          if (k >= s.w) { if (s.c) { g.arrow(s.w, left, s.w, aft + .5, { c: 'green', w: 4 }); g.text(s.w, (left + aft) / 2, `−${s.c}`, { c: 'green', bold: 1, dx: -24 }); } g.line(s.w, aft, Math.min(end, 17.5), end > 17.5 ? aft - s.v * (17.5 - s.w) : 0, { c: end > 12.01 ? 'red' : 'green', w: 3, dash: true }); if (end <= 17) { g.dot(end, 0, { r: 8, c: end > 12.01 ? 'red' : 'green' }); } g.text(14.6, 66, `预计第 ${fmt(end, 1)} 周`, { bold: 1, fs: 20, c: end > 12.01 ? 'red' : 'green' }); g.text(14.6, 55, end > 12.01 ? `晚 ${fmt(end - 12, 1)} 周` : '赶得上', { fs: 15, bold: 1, c: end > 12.01 ? 'red' : 'green' }); }
        },
        info: s => `还剩 \\(100-${s.v}\\times${s.w}=${fmt(Math.max(0, 100 - s.v * s.w), 1)}\\) 点${s.c ? `，砍掉 ${s.c} 点` : ''}，预计第 <b>${fmt(s.end || 0, 1)}</b> 周完成`
      }
    ],
    quiz: [
      { q: '下面哪条需求写得最好？', o: ['机器人在走廊里要能稳定避开障碍物，而且整个动作看起来流畅自然', '机器人用最新的避障算法，代码在本月底之前全部写完', '走廊放 3 个纸箱跑 10 次，至少 9 次无碰撞到终点', '避障效果要让导师和全组同学都满意，并在期末前完成'], a: 2, e: '场景、次数、指标、门槛都有，跑完 10 次就有结论。"用最新方法"写的是手段，做到了也不代表避得开。' },
      { q: '第 5 周检查：感知模块很完善，规划做了一半，控制还没开始。最可能的问题是？', o: ['进度正常，按模块顺序推进', '整条链路还没跑通过一次', '感知做得还不够精细', '缺一份完整的设计报告'], a: 1, e: '可演示水平由最弱的模块决定，现在是 0。这是横着切的结果，接口问题全攒在后面。应该马上给规划和控制各做一个最简单的版本，把链路接通。' },
      { q: '关键路径上的任务提前了 2 天，总工期一定提前 2 天吗？', o: ['一定，它本来就在关键路径上', '不一定，别的链会接替成最长', '不会，总工期只看起点和终点', '会提前 4 天，省下的时间加倍'], a: 1, e: '比如原来最长 13 天、次长 12 天，压缩 2 天后，工期只能从 13 变成 12，因为次长的链接管了。' },
      { q: '任务估算为 o=2、m=3、p=10 天。期望是多少？', o: ['3 天', '5 天', '6 天', '4 天'], a: 3, e: '\\((2+4\\times3+10)/6=24/6=4\\) 天。\\((2+3+10)/3=5\\) 是忘了给"最可能"加权。' },
      { q: '进行中的卡片从 4 张涨到 12 张，每周完成数不变。最直接的后果是？', o: ['每张卡的平均耗时变成 3 倍', '每张卡的平均耗时保持不变', '每张卡的平均耗时缩到三分之一', '人手忙起来，总工期自动缩短'], a: 0, e: 'Little 定律：耗时 = 在制品 ÷ 产量。产量不变，在制品变 3 倍，耗时也变 3 倍，反馈也晚 3 倍。' },
      { q: '风险甲：概率 80%，损失 5 小时。风险乙：概率 10%，损失 60 小时。先处理谁？', o: ['甲，它发生的概率高得多', '一样，两者的敞口相等', '乙，它的风险敞口更大', '先不处理，等发生再说'], a: 2, e: '敞口：甲 \\(0.8\\times5=4\\)，乙 \\(0.1\\times60=6\\)。乙平均代价更大，而且一旦发生就可能拖垮项目。' }
    ],
    drills: [
      { q: '任务（天数；前置）：A(4)，B(6；A)，C(2；A)，D(5；C)，E(3；B、D)，F(9；无)，G(1；E、F)。求工期、关键路径，以及 B、F 的浮动时间。组长想花钱把 B 压缩 3 天，你怎么建议？', en: 'Tasks (duration in days; predecessors): A(4), B(6; A), C(2; A), D(5; C), E(3; B, D), F(9; none), G(1; E, F). Determine the project duration, the critical path, and the slack of B and F. The team lead wants to pay to shorten B by 3 days. What do you advise?', s: ['最早结束：A4，B10，C6，D11，E = max(10,11)+3 = 14，F9，G = max(14,9)+1 = 15', '最晚结束从 15 往回：G15，E14，F14，B11，D11，C6，A4', '浮动：B = 11−10 = 1，F = 14−9 = 5', '关键路径：A→C→D→E→G，B 不在上面'], a: '工期 15 天，关键路径 A→C→D→E→G。B 浮动 1 天，F 浮动 5 天。别花这笔钱：压缩 B 一天也不会提前，要压就压 A、C、D、E、G 里的任务' },
      { q: '你们要做"在走廊里跟着人走的机器人"。写出一条功能需求的验收标准，并给出一个 4 周内能完成的最小可用版本。', en: 'You are building "a robot that follows a person along a corridor". Write an acceptance criterion for one functional requirement, and give a minimum viable product that can be completed within 4 weeks.', s: ['验收标准要有场景、次数、指标、门槛。例：走廊 20 m，光照正常，一人匀速 0.8 m/s 行走，测 10 次；至少 9 次全程跟随，间距始终在 0.8–2.0 m 之间，无碰撞', '最小版本要贯通感知、决策、执行：例如让人背一张大的方形标记板（省掉人体检测），车只做"距离差 × 系数"的前后控制，直走廊、低速 0.3 m/s，手里拿着急停', '之后逐层换掉简化：标记板换成人体检测；直线换成会转弯；低速换成正常步速'], a: '参考解如上；判断标准：验收标准能由旁观者判定，最小版本从传感器到轮子整条链都在工作' },
      { q: '学期 12 周，总量 90 点。前 4 周分别完成 5、6、7、6 点。① 预计第几周做完？② 导师坚持全部功能都要，学期也不能延长，最少要把速度提到多少？③ 这个提速现实吗？', en: 'The semester lasts 12 weeks and the total is 90 points. In the first 4 weeks, 5, 6, 7 and 6 points were completed. (a) In which week is the work expected to be finished? (b) The supervisor insists on all features and the semester cannot be extended. To what value must the velocity be raised at least? (c) Is this speed-up realistic?', s: ['平均速度 \\((5+6+7+6)/4=6\\) 点/周，已完成 24，剩 66', '① \\(4+66/6=15\\) 周', '② 剩 8 周，需要 \\(66/8=8.25\\) 点/周', '③ 要提速 \\(8.25/6-1=37.5\\%\\)。没有新的办法（减少会议、去掉返工来源、换更简单的方案）就不现实'], a: '第 15 周；8.25 点/周，要提速 37.5%。应带着这几个数字去找导师，商量砍掉哪些点' }
    ],
    summary: [
      { t: '可检验的需求', d: '场景、次数、指标、门槛，四样齐全' },
      { t: '最小可用版本', d: '竖着切：可演示水平等于最弱模块', f: '\\min(\\text{感知},\\text{规划},\\text{控制},\\ldots)' },
      { t: '三点估算', d: '尾巴会把期望往后拖', f: 'E=\\dfrac{o+4m+p}{6},\\ \\sigma=\\dfrac{p-o}{6}' },
      { t: '关键路径', d: '浮动为 0 的最长链决定工期；会合点按概率相乘', f: 'P=q^k' },
      { t: '风险敞口', d: '概率乘损失，先防最大的', f: 'p\\times L' },
      { t: '看板与燃尽图', d: '限制在制品；剩余除以速度', f: '\\text{耗时}=\\dfrac{\\text{在制品}}{\\text{产量}}' }
    ],
    read: [
      { b: 'somm', s: '第 23 章 Project planning', t: '对照本章的估算和排期，看计划怎样制定和跟踪' },
      { b: 'somm', s: '第 4 章 Requirements engineering', t: '看需求怎样写到能验收' }
    ]
  });
})();
