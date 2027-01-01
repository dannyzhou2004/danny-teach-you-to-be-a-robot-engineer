/* IN2375 第 11 章：图上的跟踪。链条：只看两帧的短视 → 检测是点、连线是边 → 轨迹是一条路 → 检测的费用 → 最小费用流 → 跳帧边 → 学边的好坏 → 消息传递 → 边和点交替更新 → 分数变轨迹 */
(function () {
  const { fmt, range } = LA, L = LIB_in2375;
  const F = { x: [0, 16], y: [0, 12] };
  const d2 = (v, n = 2) => L.neg(fmt(v, n));
  const X = [2.5, 8, 13.5], YY = [8.4, 3.6];
  const node = (g, f, k, o = {}) => { g.circle(X[f], YY[k], o.r || .75, { fill: 'panel', fa: 1, c: 'panel' }); g.circle(X[f], YY[k], o.r || .75, { fill: o.fill || 'blue', fa: o.fa == null ? .5 : o.fa, c: o.c || 'blue', w: o.w || 2 }); if (o.t != null) g.text(X[f], YY[k], o.t, { bold: 1, bg: false, fs: o.fs || 14 }); };
  const edge = (g, f, a, b, o = {}) => g.line(X[f], YY[a], X[f + 1], YY[b], { c: o.c || 'mut', w: o.w || 1.5, dash: o.dash });
  const frames = g => X.forEach((x, f) => g.text(x, 10.6, `第 ${f + 1} 帧`, { c: 'mut', bold: 1 }));

  /* 相邻帧 2×2 条边的费用；检测费用 −2，进出各 1 */
  const E = [[[.3, 2], [1.5, .4]], [[.2, 1.8], [1.6, .5]]];
  const MATCH = [[], [[0, 0]], [[0, 1]], [[1, 0]], [[1, 1]], [[0, 0], [1, 1]], [[0, 1], [1, 0]]];
  const solve = x => { let best = null; MATCH.forEach(m1 => MATCH.forEach(m2 => { const on = [[0, 0], [0, 0], [0, 0]]; let cost = 0; [m1, m2].forEach((m, f) => m.forEach(([a, b]) => { on[f][a] = 1; on[f + 1][b] = 1; cost += f === 0 && a === 0 && b === 0 ? x : E[f][a][b]; })); const nodes = on.flat().reduce((s, v) => s + v, 0), edges = m1.length + m2.length; cost += -2 * nodes + 2 * (nodes - edges); if (!best || cost < best.cost - 1e-9) best = { cost, m: [m1, m2] }; })); return best; };

  const smooth = (h, k) => { let v = h.slice(); for (let r = 0; r < k; r++) v = v.map((_, i) => { const nb = [v[i - 1], v[i], v[i + 1]].filter(x => x != null); return nb.reduce((a, b) => a + b, 0) / nb.length; }); return v; };
  const SC = [[0, 0, 0, .9], [0, 0, 1, .8], [0, 1, 1, .7], [0, 1, 0, .2], [1, 0, 0, .85], [1, 1, 1, .6], [1, 0, 1, .3], [1, 1, 0, .1]];
  const round = th => { const used = new Set(), take = []; SC.filter(e => e[3] >= th).sort((a, b) => b[3] - a[3]).forEach(e => { const o = `o${e[0]}${e[1]}`, i = `i${e[0] + 1}${e[2]}`; if (!used.has(o) && !used.has(i)) { used.add(o); used.add(i); take.push(e); } }); return take; };

  RCI.chapter(11, {
    title: '图上的跟踪', en: 'Tracking on Graphs',
    intro: {
      need: '第 10 章的先检测再连线。学完本章，机器人能把一整段录像放在一起想：杯子被挡了几帧，前后两头照样接得上。',
      goals: ['把一段视频画成图', '算出一条轨迹的费用', '说出最小费用流在最小化什么', '做一轮消息传递', '把边的分数变成不冲突的轨迹']
    },
    steps: [
      {
        sec: 'A 建图', title: '只看两帧会短视',
        why: ['上一章的方法只看相邻两帧，当场决定。', '当场决定错了，后面就跟着错。', '日常：下棋只看一步｜工业现场：事后追查时可以回看整段录像'],
        q: '什么时候可以看未来？',
        body: '<b>在线</b>跟踪：只能用当前和过去的帧。<b>离线</b>跟踪：整段录像都有了，可以一起决定。画面是两条轨迹交叉时的模拟情形，拖能看到的未来帧数。',
        bodyS: '现场解说员只能看到此刻；赛后剪辑的人能倒回去看清谁是谁。',
        ex: { q: '自动避让的机器人和事后统计人流，哪个能用离线跟踪？', s: ['避让要当场决定'], a: '事后统计' },
        one: '离线方法能用未来的帧纠正现在的判断。', next: '整段视频一起考虑，先得把它画成一个东西。',
        scene: '2d', view: F,
        knobs: [{ k: 'n', label: '能看到的未来帧数', min: 0, max: 3, step: 1, val: 0 }],
        draw(g, s) {
          const A = [2, 4, 5.6, 6.2, 7.6, 9.2], B = [9.2, 7.6, 6.4, 5.4, 4, 2];
          A.forEach((y, f) => { const seen = f <= 2 + +s.n; const x = 1.5 + f * 2.6; [y, B[f]].forEach((v, k) => g.circle(x, v, .42, { fill: seen ? (k ? 'blue' : 'red') : 'mut', fa: seen ? .7 : .15, c: 'line' })); g.text(x, 1, f === 2 ? '现在' : f < 2 ? '过去' : '未来', { c: f === 2 ? 'yellow' : 'mut', fs: 13 }); });
          g.text(8, 11, '灰点 = 还看不到', { c: 'mut', bold: 1 });
        },
        info: s => +s.n ? `多看到 <b>${s.n}</b> 帧，交叉之后谁往哪走看得出来了` : '交叉点上分不清'
      },
      {
        sec: 'A 建图', title: '检测是点，连线是边',
        why: ['每个检测框是一个"可能属于某条轨迹"的单位。', '两个检测框可能是同一个物体，就在它们之间连一条边。', '日常：路网里路口是点、路段是边｜工业现场：工序图里工位是点、流转是边'],
        q: '整段视频怎样画成图？',
        body: '每个检测结果是一个<b>节点</b>，不同帧、可能同一物体的两个节点之间连一条<b>边</b>。允许跨的帧数越多，边越多。画面是 3 帧、每帧 2 个检测。切换允许跨几帧。',
        bodyS: '把每张照片里的每个人都钉成一颗图钉，可能是同一个人的两颗之间拉一根线。',
        ex: { q: '5 帧，每帧 2 个检测，只连相邻帧。几条边？', s: ['4 段，每段 \\(2\\times2\\)'], a: '16' },
        one: '节点是检测，边是"可能同一个"。', next: '在这张图上，一条轨迹是什么？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'g', label: '最多跨', opts: [[1, '1 帧'], [2, '2 帧']], val: 1 }],
        draw(g, s) {
          frames(g); [0, 1].forEach(f => [0, 1].forEach(a => [0, 1].forEach(b => edge(g, f, a, b)))); s.n = 8;
          if (+s.g === 2) { s.n = 12; [0, 1].forEach(a => [0, 1].forEach(b => { const up = a === 0 && b === 0 ? 1.8 : a === 1 && b === 1 ? -1.8 : 0, p = range(21, i => { const t = i / 20; return [X[0] + (X[2] - X[0]) * t, YY[a] + (YY[b] - YY[a]) * t + (up ? up * Math.sin(Math.PI * t) : (a ? -.45 : .45) * Math.sin(Math.PI * t))]; }); g.path(p, { c: 'gold', w: 1.5, dash: true }); })); }
          range(3, f => [0, 1].forEach(k => node(g, f, k)));
        },
        info: s => s.n ? `共 <b>${s.n}</b> 条边` : ''
      },
      {
        sec: 'B 费用流', title: '轨迹是一条路',
        why: ['加一个"起点"和一个"终点"，每条轨迹就是一条从起点到终点的路。', '每个节点最多属于一条路。', '日常：每位乘客一条从进站到出站的路线｜工业现场：每个工件一条从上料到下料的流转记录'],
        q: '怎样用数字说一条轨迹好不好？',
        body: '给节点、边、进场、出场各一个<b>费用</b>，一条轨迹的费用是沿路之和：\\[C=c_{\\text{in}}+\\sum c_{\\text{node}}+\\sum c_{\\text{edge}}+c_{\\text{out}}\\]费用越低越可信。画面设进场出场各 1、每个检测 −2。切换轨迹看总费用。',
        bodyS: '走一趟要付过路费：开头一次、结尾一次、每段路一次；每接住一个可信的检测倒给你奖金。',
        ex: { q: '进出各 1，两个检测各 −1.5，中间边 0.5。轨迹费用？', s: ['\\(1-1.5+0.5-1.5+1\\)'], a: '−0.5' },
        one: '轨迹费用 = 进 + 点 + 边 + 出。', next: '检测的费用从哪来？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'p', label: '轨迹', opts: [[0, '上排直走'], [1, '中途换到下排']], val: 0 }],
        draw(g, s) {
          const P = [[0, 0, 0], [0, 0, 1]][s.p], e = [E[0][P[0]][P[1]], E[1][P[1]][P[2]]]; s.c = 2 - 6 + e[0] + e[1]; s.e = e;
          frames(g); [0, 1].forEach(f => [0, 1].forEach(a => [0, 1].forEach(b => { const on = P[f] === a && P[f + 1] === b; edge(g, f, a, b, { c: on ? 'green' : 'line', w: on ? 5 : 1 }); })));
          range(3, f => [0, 1].forEach(k => node(g, f, k, { t: '−2', fill: P[f] === k ? 'green' : 'blue', fa: P[f] === k ? .6 : .25 })));
          [0, 1].forEach(f => g.text((X[f] + X[f + 1]) / 2, (YY[P[f]] + YY[P[f + 1]]) / 2, fmt(e[f], 1), { bold: 1, tag: true, c: 'green' }));
        },
        info: s => s.e ? `1 − 6 + ${fmt(s.e[0], 1)} + ${fmt(s.e[1], 1)} + 1 = <b>${d2(s.c, 1)}</b>` : ''
      },
      {
        sec: 'B 费用流', title: '孤零零的检测算不算',
        g: { q: '进出场费用各 1，检测费用 ln((1−p)/p)。一个孤立检测 p = 0.7，单独成一条轨迹能降低总费用吗？', o: ['会，因为过了一半', '不会，总费用为正', '两边恰好打平手'], a: 1, why: '1 + ln(3/7) + 1 ≈ 1.15，大于什么都不选的 0。' },
        why: ['检测器给的分数可能是误报。', '开一条轨迹要付进场和出场两笔费用。', '日常：开一个账户要先付手续费｜工业现场：单次异常读数要不要立案'],
        q: '什么样的检测值得单独立一条轨迹？',
        body: '取 \\[c_{\\text{node}}=\\ln\\frac{1-p}{p}\\]\\(p\\) 是这个检测为真的概率：\\(p>0.5\\) 时费用为负。只有整条路的总费用小于 0，选它才比不选划算。拖 \\(p\\)。',
        bodyS: '开张要本钱，收摊也要本钱。赚的钱盖不住两头本钱，就干脆不开。',
        ex: { q: '\\(p=0.8\\) 的检测，\\(c_{\\text{node}}\\) 是多少？', s: ['\\(\\ln(0.2/0.8)=\\ln0.25\\)'], a: '约 −1.386' },
        note: '这个写法来自网络流跟踪的经典论文；实际系统里费用常由网络直接给出。',
        one: '总费用为负的路才值得走。', next: '很多条路一起挑，怎么找最省的一组？',
        scene: '2d', view: F,
        knobs: [{ k: 'p', label: '\\(p\\)', min: .05, max: .99, step: .01, val: .7, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          g.text(2.5, 8.6, '进场', { bold: 1 }); g.text(8, 8.6, '检测', { bold: 1 }); g.text(13.5, 8.6, '出场', { bold: 1 }); g.arrow(3.4, 6.5, 6.9, 6.5, { c: 'mut', w: 3 }); g.arrow(9.1, 6.5, 12.6, 6.5, { c: 'mut', w: 3 }); g.circle(8, 6.5, .9, { fill: 'blue', fa: .5, c: 'blue' });
          g.text(2.5, 6.5, '+1', { bold: 1, fs: 18 }); g.text(13.5, 6.5, '+1', { bold: 1, fs: 18 });
          if (s.locked) { g.text(8, 3, 'p = 0.70', { bold: 1, fs: 18 }); return; }
          const c = Math.log((1 - s.p) / s.p); s.c = c; s.tot = 2 + c; g.text(8, 6.5, d2(c, 2), { bold: 1, bg: false }); g.text(8, 3, `总费用 = ${d2(s.tot, 2)}`, { bold: 1, fs: 20, c: s.tot < 0 ? 'green' : 'red' });
        },
        info: s => s.locked || s.tot == null ? '' : s.tot < 0 ? '总费用为负：<b class="ok">立轨迹</b>' : '总费用不为负：<b class="no">丢掉</b>'
      },
      {
        sec: 'B 费用流', title: '挑最省的一组路',
        why: ['要同时选多条互不共用节点的路。', '逐条贪心挑可能吃掉别人的节点。', '日常：几辆车排路线不能撞在同一车位｜工业现场：多台小车分任务不能抢同一工位'],
        q: '"最小费用流"在最小化什么？',
        body: '在图上放若干单位的"流"，从起点流到终点，每个节点最多过 1 个单位。<b>最小费用流</b>就是找总费用最小的流法，流过的每条路就是一条轨迹。一种经典解法是反复找当前最省的<b>增广路</b>：一条还能从起点往终点再送 1 个单位流的路，它可以倒着走已经用过的边，等于撤掉原来的安排。Zhang 等 2008 年的网络流跟踪论文用的是另一种最小费用流解法。画面用穷举现场算。拖左上那条边的费用。',
        bodyS: '一次把所有人的路线一起排：大家加起来花得最少，而且谁也不和谁挤同一个点。',
        ex: { q: '两帧各两个检测，边费用：直连 0.2 和 0.3，交叉 1.0 和 1.1。选哪组？', s: ['直连合计 0.5', '交叉合计 2.1'], a: '两条直连' },
        note: '检测节点在建图时常拆成两个，中间那条边容量 1、费用为节点费用；画面里省略。',
        one: '最小费用流一次决定全部轨迹。', next: '手挡住一帧时，只连相邻帧的图会怎样？',
        scene: '2d', view: F,
        knobs: [{ k: 'x', label: '左上边的费用', min: 0, max: 5, step: .1, val: .3, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          const b = solve(+s.x); s.b = b; frames(g);
          [0, 1].forEach(f => [0, 1].forEach(a => [0, 1].forEach(c => { const on = b.m[f].some(([p, q]) => p === a && q === c), v = f === 0 && a === 0 && c === 0 ? +s.x : E[f][a][c]; edge(g, f, a, c, { c: on ? 'green' : 'line', w: on ? 5 : 1 }); const t = a === c ? .5 : .3; g.text(X[f] + (X[f + 1] - X[f]) * t, YY[a] + (YY[c] - YY[a]) * t + (a === c ? (a ? -.55 : .55) : 0), fmt(v, 1), { fs: 13, bold: on ? 1 : 0, c: on ? 'green' : 'mut', tag: true }); })));
          range(3, f => [0, 1].forEach(k => node(g, f, k, { t: '−2' })));
        },
        info: s => s.b ? `最小总费用 <b>${d2(s.b.cost, 1)}</b>，选了 ${s.b.m[0].length + s.b.m[1].length} 条边` : ''
      },
      {
        sec: 'B 费用流', title: '中间那帧没了',
        g: { q: '杯子第 2 帧被手完全挡住，没有检测。图里只连相邻帧。第 1、3 帧的两个检测能进同一条轨迹吗？', o: ['不能，会断成两条', '能，流会自动绕过', '能，费用会高一些'], a: 0, why: '第 1、3 帧之间没有边，流过不去。' },
        why: ['手挡住杯子时，那一帧没有检测。', '图上少了节点，要看前后还连不连得起来。', '日常：朋友进了趟店又出来｜工业现场：传感器掉了一拍'],
        q: '怎样让轨迹跨过缺口？',
        body: '在第 1 帧和第 3 帧的检测之间直接连<b>跳帧边</b>，费用比相邻边高一些（跨得越远越不确定）。接上省不省，看它和"断开成两条"谁便宜：断开要多付一次出场和一次进场。先看只连相邻帧的样子，再切换打开跳帧边，拖它的费用。',
        bodyS: '中间没看见的那一会儿，记一笔"不确定"的账。账不太大，就当还是同一个。',
        ex: { q: '进出各 1.5。跳帧边费用 2.4。接上还是断开？', s: ['断开要多付 \\(1.5+1.5=3\\)', '\\(2.4<3\\)'], a: '接上' },
        one: '跳帧边让遮挡前后接得上。', next: '边的费用要是能让网络学出来呢？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'j', label: '跳帧边', opts: [[0, '没有'], [1, '有']], val: 0 }, { k: 'c', label: '跳帧边费用', min: 0, max: 4, step: .1, val: 1.2, fmt: v => fmt(v, 1) }],
        draw(g, s) {
          frames(g); g.rect(X[1] - 1.4, 5.2, 2.8, 2.2, { fill: 'pink', fa: .5, c: 'pink', r: 8 }); g.text(X[1], 6.3, '手挡住', { bold: 1 });
          const has = +s.j === 1, join = has && s.c < 2; if (!s.locked && has) g.line(X[0], 6.3 + 2.1, X[2], 6.3 + 2.1, { c: join ? 'green' : 'mut', w: join ? 5 : 2, dash: !join });
          [0, 2].forEach(f => node(g, f, 0, { t: '检测' }));
          if (!s.locked) g.text(8, 2.4, !has ? '没有边可走：只能断开' : join ? `接上：多付 ${fmt(s.c, 1)}` : '断开：多付 1 + 1 = 2', { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : +s.j === 1 && s.c < 2 ? '一条轨迹' : '两条轨迹'
      },
      {
        sec: 'C 学习', title: '每条边该不该接',
        why: ['手工设费用很难兼顾外观、位置、时间。', '让网络看两端的信息，判断这条边是真是假。', '日常：有经验的人看一眼就知道是不是同一个人｜工业现场：用数据训练代替手调阈值'],
        q: '跟踪能变成一个分类问题吗？',
        body: '把每条边标 1（两端是同一物体、且在轨迹上相邻）或 0，训练网络给每条边打分。训练标签来自标好编号的视频。切换看标签。',
        bodyS: '给每根线贴"真"或"假"的标签，让学徒看很多段录像，学会自己判断。',
        ex: { q: '一个目标出现在 4 帧，另有一个误报框。图里把不同帧的检测两两连边，这个目标有几条正边？', s: ['只有轨迹上相邻的才算', '4 个节点串成链'], a: '3 条' },
        note: '论文（Brasó 和 Leal-Taixé）把正边定义为同一轨迹上前后相接的两个检测。',
        one: '边分类：1 是接，0 是不接。', next: '只看一条边两端，信息够吗？',
        scene: '2d', view: F,
        knobs: [{ type: 'chips', k: 'm', label: '显示', opts: [[0, '全部边'], [1, '正边']], val: 0 }],
        draw(g, s) {
          frames(g); [0, 1].forEach(f => [0, 1].forEach(a => [0, 1].forEach(b => { const pos = a === b; if (+s.m === 1 && !pos) return; edge(g, f, a, b, { c: +s.m === 1 ? 'green' : 'mut', w: +s.m === 1 ? 5 : 1.5 }); })));
          range(3, f => [0, 1].forEach(k => node(g, f, k, { fill: k ? 'blue' : 'red', c: k ? 'blue' : 'red' })));
        },
        info: s => (+s.m ? '8 条边里 4 条是正边' : '8 条候选边')
      },
      {
        sec: 'C 学习', title: '让邻居传话',
        g: { q: '一条链上的节点，每一轮每个节点只和直接相连的邻居交换信息。要让两端隔 3 条边的节点互相影响到，至少几轮？', o: ['只要 1 轮', '至少 6 轮', '至少 3 轮'], a: 2, why: '一轮传一条边，隔 3 条边要传 3 次。' },
        why: ['判断一条边，往往要参考前后的情况。', '一个节点起初只知道自己的事。', '日常：住得远的两户，消息要靠邻里带｜工业现场：总线上的节点只和相邻节点通信'],
        q: '节点怎样知道远处发生了什么？',
        body: '<b>消息传递</b>（message passing）：每一轮，每个节点收集邻居的数，和自己的合起来更新。这样做的网络叫<b>图神经网络</b>（graph neural network，GNN）。画面用最简单的更新：和邻居取平均。拖轮数看左端的 9 传多远。',
        bodyS: '每人每轮只能和旁边的人对一次笔记，消息一轮走一站。',
        ex: { q: '链上三个节点 [3, 6, 0]，一轮平均后中间节点是多少？', s: ['\\((3+6+0)/3\\)'], a: '3' },
        note: '真实网络里"合起来"用的是带可学权重的小网络，特征也是向量。',
        one: '每轮传一条边，轮数决定看多远。', next: '边上的信息也要更新。',
        scene: '2d', view: F,
        knobs: [{ k: 'n', label: '消息传递轮数', min: 0, max: 5, step: 1, val: 3 }],
        draw(g, s) {
          const v = smooth([9, 0, 0, 0], s.locked ? 0 : +s.n); s.v = v;
          range(3, i => g.line(2 + i * 4, 6, 6 + i * 4, 6, { c: 'mut', w: 3 }));
          v.forEach((x, i) => { g.circle(2 + i * 4, 6, 1.1, { fill: 'panel', fa: 1, c: 'panel' }); g.circle(2 + i * 4, 6, 1.1, { fill: 'gold', fa: .1 + x / 10, c: 'gold', w: 2 }); g.text(2 + i * 4, 6, fmt(x, 2), { bold: 1, bg: false }); g.text(2 + i * 4, 3.8, `节点 ${i + 1}`, { c: 'mut' }); });
        },
        info: s => s.locked || !s.v ? '' : `右端节点的值 <b>${fmt(s.v[3], 3)}</b>`
      },
      {
        sec: 'C 学习', title: '点和边轮流更新', noterm: ['分数'],
        why: ['最后要判断的是边，所以边也要带特征。', '先用两端节点更新边，再用相连的边更新节点。', '日常：先根据两个人的情况评估关系，再根据关系更新对每个人的看法｜工业现场：节点状态与链路状态交替刷新'],
        q: '一轮消息传递具体算什么？',
        body: '论文里一轮分两步：\\[e\'_{ij}=f_e(h_i,h_j,e_{ij}),\\qquad h\'_i=\\sum_j f_v\\big(h_i,e\'_{ij}\\big)\\]\\(h\\) 是节点特征，\\(e\\) 是边特征，\\(f_e,f_v\\) 是小网络：节点自己的特征也参与每条消息。这是简化写法，论文后面还把来自过去和未来的消息分两路算。画面用玩具版：\\(e\'=e+h_ih_j\\)（画面里边的初值 \\(e=0\\)），\\(h\'=\\) 相连边之和。拖中间节点的值。',
        bodyS: '两步一轮：先给每段关系打分，再让每个人根据身边几段关系的分数更新自己。',
        ex: { q: '\\(h_1=2,h_2=1\\)，边初值 0.5。玩具版更新后的边值？', s: ['\\(0.5+2\\times1\\)'], a: '2.5' },
        note: '玩具版的节点更新只把相连的边加起来，没用节点自己的特征；相乘和求和只为能手算。',
        one: '先点到边，再边到点。', next: '网络给每条边打了分，可分数可能自相矛盾。',
        scene: '2d', view: F,
        knobs: [{ k: 'h', label: '中间节点 h₂', min: 0, max: 4, step: .5, val: 1 }],
        draw(g, s) {
          const h = [2, +s.h, 3], e = [h[0] * h[1], h[1] * h[2]]; s.n = [e[0], e[0] + e[1], e[1]];
          [0, 1].forEach(i => { const x = 2.5 + i * 5.5; g.line(x, 7, x + 5.5, 7, { c: 'green', w: 3 }); g.text(x + 2.75, 7.9, `e′ = ${fmt(e[i], 1)}`, { bold: 1, c: 'green' }); });
          h.forEach((v, i) => { g.circle(X[i], 7, .9, { fill: 'panel', fa: 1, c: 'panel' }); g.circle(X[i], 7, .9, { fill: 'blue', fa: .5, c: 'blue' }); g.text(X[i], 7, fmt(v, 1), { bold: 1, bg: false }); g.text(X[i], 3.4, `h′ = ${fmt(s.n[i], 1)}`, { bold: 1, c: 'gold', fs: 16 }); g.arrow(X[i], 5.8, X[i], 4.1, { c: 'mut', w: 2 }); });
        },
        info: s => s.n ? `更新后节点值：${s.n.map(v => fmt(v, 1)).join('、')}` : ''
      },
      {
        sec: 'D 出结果', title: '从分数到轨迹', noterm: ['分数'],
        why: ['每条边单独打分，可能一个节点接出两条。', '轨迹要求每个节点最多一条进边、一条出边。', '日常：一个座位不能发给两个人｜工业现场：一个件号不能同时出现在两条线上'],
        q: '怎样保证结果不打架？',
        body: '一个简单办法：按分数从高到低接受边，和已接受的边冲突（同一节点的同一侧）就跳过，低于门槛的不要。更讲究的办法是解一个带约束的最小费用问题。拖门槛。',
        bodyS: '把握大的线先接上，后来的线若插头已经被占，就放弃。',
        ex: { q: '节点 a 有两条出边，分数 0.6 和 0.7。接哪条？', s: ['高分先占'], a: '0.7 那条' },
        note: '论文在网络输出大多已满足约束时只对冲突部分做这类修正。',
        one: '约束：每个节点进、出各最多一条。', next: '框和掩码之外，有时要的是精确到像素的跟踪。',
        scene: '2d', view: F,
        knobs: [{ k: 'th', label: '接受门槛', min: .05, max: .95, step: .05, val: .5, fmt: v => fmt(v, 2) }],
        draw(g, s) {
          const take = round(+s.th); s.n = take.length; frames(g);
          SC.forEach(e => { const on = take.includes(e); edge(g, e[0], e[1], e[2], { c: on ? 'green' : e[3] >= s.th ? 'red' : 'line', w: on ? 5 : e[3] >= s.th ? 2 : 1, dash: !on }); const t = e[1] === e[2] ? .5 : .28; g.text(X[e[0]] + (X[e[0] + 1] - X[e[0]]) * t, YY[e[1]] + (YY[e[2]] - YY[e[1]]) * t + (e[1] === e[2] ? (e[1] ? -.55 : .55) : 0), fmt(e[3], 2), { fs: 12, c: on ? 'green' : 'mut', bold: on ? 1 : 0, tag: true }); });
          range(3, f => [0, 1].forEach(k => node(g, f, k)));
        },
        info: s => s.n == null ? '' : `接受 <b>${s.n}</b> 条边（红虚线 = 分数够但冲突）`
      }
    ],
    quiz: [
      { q: '离线跟踪和在线跟踪的主要区别？', o: ['能不能用未来的帧', '检测框画得准不准', '目标个数多还是少', '用不用彩色的图像'], a: 0, e: '离线时整段录像都已经拿到。' },
      { q: '跟踪图里的节点代表什么？', o: ['一条完整的轨迹', '图像里的一个像素', '某帧的一个检测', '两帧之间的位移'], a: 2, e: '节点是检测，边是可能的连接。' },
      { q: '检测费用取 ln((1−p)/p)，p 越高费用？', o: ['越高，越难选', '越低，越值得选', '保持在零不变', '先升高后下降'], a: 1, e: '概率高时比值小，对数更负。' },
      { q: '加跳帧边主要为了应付什么？', o: ['误报框太多', '两个目标外观相同', '相机的帧率很高', '中间某帧漏检'], a: 3, e: '遮挡造成漏检，相邻帧的边接不上。' },
      { q: '边分类里，同一目标第 1 帧和第 3 帧的检测之间（第 2 帧也检测到了）标什么？', o: ['1，因为是同一个', '0.5，介于两者', '0，轨迹上不相邻', '不参与任何训练'], a: 2, e: '正边只连轨迹上前后相接的两个检测。' },
      { q: '消息传递只做 1 轮，一个节点能直接拿到谁的信息？', o: ['图里全部节点', '相连的那些邻居', '同一帧的节点', '轨迹末尾的节点'], a: 1, e: '每轮沿边走一步。' }
    ],
    drills: [
      { q: '进出场费用各 2，三个 p = 0.9 的检测串成一条，两条边各 0.5。轨迹费用？值得选吗？', en: 'Entry and exit cost 2 each, three detections with p = 0.9 are linked by two edges of cost 0.5. Node cost is ln((1-p)/p). What is the track cost and is it worth selecting?', s: ['节点各 \\(\\ln(1/9)\\approx-2.197\\)', '\\(4-6.592+1\\)'], a: '约 −1.59，值得' },
      { q: '4 帧，每帧 3 个检测。只连相邻帧几条边？再允许跨 2 帧几条？', en: 'There are 4 frames with 3 detections each. How many edges link adjacent frames only, and how many if gaps of 2 frames are also allowed?', s: ['相邻 3 段，每段 9', '跨 2 帧的有 (1,3)、(2,4) 两段'], a: '27；45' },
      { q: '链上节点值 [6, 0, 0]，每轮与邻居取平均。一轮后三个值？', en: 'Three nodes in a chain have values 6, 0, 0. After one round of averaging each node with its neighbours, what are the values?', s: ['端点两个数平均，中间三个数平均'], a: '3、2、0' },
      { q: '出边分数：甲1→甲2 0.9，甲1→乙2 0.8，乙1→乙2 0.7，乙1→甲2 0.2，门槛 0.5。按分数贪心接受哪些？', en: 'Edge scores are A1-A2 0.9, A1-B2 0.8, B1-B2 0.7 and B1-A2 0.2 with threshold 0.5. Which edges does greedy rounding accept?', s: ['先接甲1→甲2', '甲1 已有出边，跳过 0.8', '乙2 还空着'], a: '甲1→甲2 和乙1→乙2' }
    ],
    summary: [
      { t: '图', d: '检测与可能的连接', f: 'G=(V,E)' },
      { t: '轨迹费用', d: '沿路求和', f: 'c_{in}+\\sum c+c_{out}' },
      { t: '检测费用', d: '过半为负', f: '\\ln\\frac{1-p}{p}' },
      { t: '消息传递', d: '点边交替', f: 'e\'=f_e(h_i,h_j,e)' },
      { t: '约束', d: '进出各一', f: '\\sum_j y_{ij}\\le1' }
    ],
    read: [
      { b: 'netflow', s: '按 min-cost flow 查', t: '经典的网络流建模' },
      { b: 'mpn', s: '按 message passing、edge classification 查', t: '用图神经网络学边' }
    ]
  });
})();
