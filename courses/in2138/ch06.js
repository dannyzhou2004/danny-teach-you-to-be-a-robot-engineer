/* IN2138 第 6 章：单元分解与覆盖。链条：为什么要凸块 → 扫一遍切梯形 → 格子有多少 → 相邻图 → 走成路 → 覆盖与规划不同 → 合并成牛耕格子 → 扫全屋 → 总账 */
(function () {
  const L = LIB_in2138, { seg, fmt, clamp, lerp } = LA;
  const ok = t => '<span class="ok">' + t + '</span>', no = t => '<span class="no">' + t + '</span>';
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const W = [[[1.5, 1.6], [3.4, 1.1], [2.6, 3.8]], [[4.6, 2.6], [6.6, 2.2], [7.2, 4.4], [5.2, 4.9]], [[7.8, .9], [9, 1.4], [8.3, 2.6]]];
  const T = L.trap(10, 6, W), B = L.bous(T), NV = W.flat().length;
  const VIEW = { x: [-.15, 10.15], y: [-.15, 6.15] };
  const TINT = ['blue', 'green', 'gold', 'purple', 'cyan', 'orange', 'red'];
  const room = g => { g.rect(0, 0, 10, 6, { c: 'gray', w: 3, r: 0 }); W.forEach(o => L.obst(g, o)); };
  const cell = (g, c, o) => g.poly(L.corners(c), o);
  const color = k => TINT[k % TINT.length];
  const inObs = p => L.cellAt(T, p) < 0;
  const inRoom = p => [clamp(p[0], .05, 9.95), clamp(p[1], .05, 5.95)];
  const cut = (P, k) => { const d = P.slice(1).map((p, i) => D(P[i], p)); let a = k * d.reduce((s, x) => s + x, 0); const out = [P[0]]; for (let i = 0; i < d.length; i++) { if (a >= d[i]) { out.push(P[i + 1]); a -= d[i]; } else { const u = a / (d[i] || 1); out.push([lerp(P[i][0], P[i + 1][0], u), lerp(P[i][1], P[i + 1][1], u)]); break; } } return out; };
  const slices = (g, upto) => T.cells.forEach(c => [c.x0, c.x1].forEach(x => { if (x > 0 && x < 10 && x <= upto) { const y = L.cellY(c, x); g.line(x, y[0], x, y[1], { c: 'gold', w: 2.5 }); } }));
  const label = (g, c, t, o) => g.text(...L.center(c), t, Object.assign({ bold: 1, fs: 14 }, o));
  const zig = {};
  const coverOf = w => zig[w] || (zig[w] = L.cover(T, w));

  RCI.chapter(6, {
    title: '单元分解与覆盖', en: 'Cell Decomposition and Coverage',
    intro: {
      need: '第 4、5 章的"路线图"想法。知道梯形长什么样。',
      goals: ['在给定场景里画出竖直梯形分解并数格子', '由分解画出相邻图并走出一条路', '说清覆盖任务与点到点规划的区别', '画出牛耕分解并写出清扫顺序']
    },
    steps: [
      {
        sec: 'A 切梯形', title: '什么样的空地能直来直去',
        why: ['把大空地切成小块，块内走法应当不用动脑。', '切成什么形状，决定块内要不要操心。', '日常：把大房间分区打扫｜工业现场：仓库按分区调度小车'],
        q: '什么样的格子，在里面走最省心？',
        g: { q: '一块空地被切成小块。机器人在同一块里从一点直走到另一点，要保证不撞任何东西，这一块最好是什么形状？', o: ['面积越小越好，形状无所谓', '边数固定是四，内角不限', '凸的，任两点连线仍在块内'], a: 2, why: '凸区域的定义就是任两点连线整段在内。面积小但凹的块，连线仍可能穿出去。' },
        body: R`<b>凸</b>（convex）区域：里面任意两点的连线整段仍在区域内。<br>拖两个点：左边的凸梯形里线永远是绿的；右边的 L 形里，两点分在两臂时直线会穿出去，变红。<br><b>单元分解</b>的想法：把自由空间切成一块块<b>凸</b>的单元，块内直走即可。`,
        bodyS: '在长方形客厅里，从哪儿直奔哪儿都撞不到墙。L 形走廊就不行，从一头直奔另一头会撞拐角。所以把 L 形切成两个长方形。',
        one: '凸单元内任意两点可直线相连。', next: '怎样系统地把自由空间切成凸块？',
        drag: '拖两块里的点',
        scene: '2d', view: { x: [-.3, 10.3], y: [-.3, 5.3] },
        init(s) { s.p = [[.8, 3.6], [3.3, .9], [6, 4.4], [9.4, .9]]; },
        draw(g, s) {
          const A = [[0, 0], [4, .5], [4, 4], [0, 5]], Lsh = [[5.5, 0], [10, 0], [10, 1.7], [7, 1.7], [7, 5], [5.5, 5]];
          g.poly(A, { fill: 'blue', fa: .2, c: 'blue' });
          g.poly(Lsh, { fill: 'purple', fa: .2, c: 'purple' }); if (s.locked) return;
          [[0, A], [2, Lsh]].forEach(([i, P]) => {
            const a = s.p[i], b = s.p[i + 1], outA = LA.range(41, k => [lerp(a[0], b[0], k / 40), lerp(a[1], b[1], k / 40)]).some(q => !LA_in(q, P));
            g.line(...a, ...b, { c: outA ? 'red' : 'green', w: 4 }); g.handle('p' + i, a, { c: 'green', r: 8 }); g.handle('q' + i, b, { c: 'green', r: 8 });
          });
          function LA_in(q, P) { let n = 0; for (let i = 0; i < P.length; i++) { const u = P[i], v = P[(i + 1) % P.length]; if (L.segD(q, u, v) < .02) return true; if ((u[1] > q[1]) !== (v[1] > q[1]) && q[0] < u[0] + (q[1] - u[1]) / (v[1] - u[1]) * (v[0] - u[0])) n++; } return n % 2 === 1; }
        },
        info: () => ''
      },
      {
        sec: 'A 切梯形', title: '一把竖尺从左扫到右',
        why: ['要有一个不会漏、不会重的切法。', '从左到右扫一遍，只在顶点处动手，顺序固定，手画也一样。', '日常：切蛋糕前先沿各个拐角划线｜工业现场：地图预处理时一次性扫完就存起来'],
        q: '竖直梯形分解是怎么切的？',
        body: R`<b>扫描线</b>从左到右移动。每碰到一个<b>障碍顶点</b>，就从它向上、向下各引一条竖线，直到碰上别的障碍或房间边界为止。<br>切出来的每块都是<b>梯形</b>（左右两边竖直），有的退化成三角形。拖旋钮看扫描线走过的地方逐块成形。`,
        bodyS: '拿一把竖着的尺子从左往右移。碰到障碍的尖角，就沿尺子往上下划一道线，划到碰到东西为止。划完，空地就被分成一块块梯形。',
        one: '每个顶点向上下引竖线，切出梯形。', next: '顶点多了，格子会不会多到数不清？',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'x', label: '扫描线位置', min: 0, max: 10, step: .25, val: 10 }],
        draw(g, s, t) {
          const x = Math.min(s.x, 10 * seg(t, .2, 4) + 0.001); T.cells.forEach((c, i) => { if (c.x1 <= x + 1e-9) cell(g, c, { fill: color(i), fa: .22, c: null }); });
          room(g); slices(g, x); if (x < 9.99) g.line(x, 0, x, 6, { c: 'green', w: 3 });
        },
        info: s => '扫过后完整的格子：<b>' + T.cells.filter(c => c.x1 <= s.x + 1e-9).length + '</b> / ' + T.cells.length
      },
      {
        sec: 'A 切梯形', title: '障碍一多，格子有多少',
        why: ['格子数决定后面搜索要花多少时间。', '考试常让数格子，有个上限能帮忙查错。', '日常：地图分区越多，要查的格子越多｜工业现场：几千个顶点的地图也要分解'],
        q: '格子总数随顶点数怎样增长？',
        g: { q: '房间里的障碍总共有 n 个顶点。竖直梯形分解出来的格子数，最多大约是多少？', o: ['约 2ⁿ 个，每个顶点让它翻倍', '约 n² 个，顶点两两组合出来', '至多 3n+1 个，线性增长'], a: 2, why: '每个顶点只引两条竖线，新增的格子是常数个，总数随顶点数线性增长。' },
        body: R`对不重叠的多边形障碍，梯形数<b>不超过</b> \(3n+1\)。本场景 \(n=10\)，上限 31，实际 14 个。<br>只靠扫描一次，配合平衡树（一种能快速插入和查找的有序结构）记录扫描线上的边，代价 \(O(n\log n)\)。<br>画面里每个格子标了编号，编号从左到右。`,
        bodyS: '每个尖角只划上下两刀，一个尖角顶多多出两三块。十个尖角，撑死三十来块。',
        one: '格子数线性增长，上限 3n+1。', next: '切好了，哪些格子能互相走到？',
        note: '上限针对一般位置（没有两个顶点横坐标相同）的情形；对齐时格子只会更少。',
        scene: '2d', view: VIEW,
        draw(g, s) {
          if (s.locked) { room(g); g.text(5, 3, '格子数？', { c: 'mut', fs: 24, bold: 1 }); return; }
          T.cells.forEach((c, i) => cell(g, c, { fill: color(i), fa: .2, c: null })); room(g); slices(g, 10); T.cells.forEach((c, i) => label(g, c, String(i + 1)));
        },
        info: s => s.locked ? '' : '顶点 n = ' + NV + '　格子 <b>' + T.cells.length + '</b>　上限 3n+1 = ' + (3 * NV + 1)
      },
      {
        sec: 'B 当路网', title: '谁和谁相邻',
        why: ['规划要知道从一块能走进哪块。', '一张图就把几何问题变成图搜索。', '日常：画房间之间哪些有门相通｜工业现场：导航拓扑图常用"区域加连接"表示'],
        q: '怎样用图表示格子之间的连通？',
        body: R`<b>相邻图</b>（adjacency graph）：一个格子一个节点。两格<b>共享一段竖边</b>（长度大于 0）就连一条边。只在角上碰一下不算。<br>点任意格子，看它的邻居高亮。图画在格子中心上。画这张图就是考题里的常见动作。`,
        bodyS: '把每块梯形想成一间屋子，有共同门洞的两间屋子用线连起来。只有墙角碰一下的不算能走过去。',
        one: '共享竖边的两格在相邻图中连边。', next: '相邻图上有路径，实际走什么线？',
        drag: '点格子看邻居',
        scene: '2d', view: VIEW,
        init(s) { s.i = 4; },
        tap(g, s, p) { const i = L.cellAt(T, p); if (i >= 0) s.i = i; },
        draw(g, s) {
          T.cells.forEach((c, i) => cell(g, c, { fill: i === s.i ? 'blue' : T.adj[s.i].includes(i) ? 'green' : 'panel', fa: i === s.i ? .65 : T.adj[s.i].includes(i) ? .45 : .2, c: null }));
          room(g); slices(g, 10);
          T.adj.forEach((a, i) => a.forEach(j => { if (j > i) g.line(...L.center(T.cells[i]), ...L.center(T.cells[j]), { c: 'mut', w: 1.5 }); }));
          T.cells.forEach((c, i) => { g.dot(...L.center(c), { r: 4, c: i === s.i ? 'blue' : 'ink' }); });
          label(g, T.cells[s.i], String(s.i + 1), { dy: -14 });
        },
        info: s => '格子 ' + (s.i + 1) + ' 的邻居：<b>' + T.adj[s.i].map(j => j + 1).join('、') + '</b>'
      },
      {
        sec: 'B 当路网', title: '穿过公共边的中点',
        why: ['有了格子序列，还要给出实际坐标。', '凸单元保证：单元内两点直连一定安全。', '日常：穿房间时从门中间过｜工业现场：路点放在通道口中央最稳'],
        q: '知道了依次经过哪些格子，路怎么画？',
        body: R`在相邻图上用广度优先搜索得到格子序列。实际路线：起点 → 经过每对相邻格<b>公共边的中点</b>和格子中心 → 终点。<br>每一段都在某个凸格子里，所以<b>整条路安全</b>。<br>拖起点终点，绿路重算。它不是最短的。`,
        bodyS: '屋子串好顺序后，从门洞正中间走到下一间的中央，再到下一个门洞正中。每一步都在一间方正的屋里，撞不着。',
        one: '沿公共边中点走，路一定安全。', next: '若任务不是去某处，而是把地面全走一遍呢？',
        drag: '拖起点和终点',
        ex: { q: '一个房间里有一个矩形障碍。梯形分解出几个格子？相邻图怎样？', s: ['矩形左侧、下方、上方、右侧各一格', '左格连下、上两格；下、上两格都连右格'], a: '4 个格子，相邻图是一个四边形环' },
        scene: '2d', view: VIEW,
        init(s) { s.a = [.5, .6]; s.b = [9.5, 5.3]; },
        draw(g, s, t) {
          s.a = inRoom(s.a); s.b = inRoom(s.b); const r = L.cellPath(T, s.a, s.b);
          if (r) r.ids.forEach(i => cell(g, T.cells[i], { fill: 'green', fa: .18, c: null })); room(g); slices(g, 10);
          if (r) g.path(cut(r.path, seg(t % 7, .2, 4.5)), { c: 'green', w: 5 });
          g.handle('a', s.a, { c: 'blue', r: 9 }); g.handle('b', s.b, { c: 'gold', r: 9 });
        },
        info: s => { const r = L.cellPath(T, s.a, s.b); return r ? '经过格子 <b>' + r.ids.map(i => i + 1).join('→') + '</b>' : no('起点或终点在障碍里'); }
      },
      {
        sec: 'C 覆盖', title: '走一遍，不是走过去',
        why: ['扫地、割草、喷涂要求走遍每一处。', '这种任务的好坏标准和点到点不同。', '日常：拖地是一行一行来回拖｜工业现场：喷漆机械臂按固定间距走弓字'],
        q: '覆盖一块凸区域，路程由什么决定？',
        g: { q: '清扫机器人在一块空地上走弓字，刷子宽度减到原来的一半，路程大约变成多少？', o: ['约 2 倍，扫线多了一倍', '约一半，刷子更轻更快', '基本不变，面积没有变'], a: 0, why: '弓字要走的扫线条数等于宽度除以刷宽，刷宽减半，条数和总长约翻倍。' },
        body: R`<b>覆盖</b>（coverage）：要让工具扫过所有自由区域。凸格子内走<b>弓字</b>即可。<br>总路程近似
\[\ell\approx\frac{\text{面积}}{\text{刷宽}}\]
拖刷宽看扫线条数。掉头和格子间的过渡是额外开销。`,
        bodyS: '擦桌子：抹布越窄，来回次数越多。面积一定，抹布窄一半，手要走两倍远。',
        one: '弓字路程约等于面积除以刷宽。', next: '14 个梯形逐个扫，边界上浪费很多，能合并吗？',
        ex: { q: '凸空地 6 m × 4 m，刷宽 0.5 m。弓字大约多长？', s: [R`面积 24 m²，\(24/0.5=48\) m`, '另加掉头'], a: '约 48 m（不含掉头）' },
        scene: '2d', view: { x: [-.2, 6.2], y: [-.2, 4.2] },
        knobs: [{ k: 'w', label: '刷宽', min: .25, max: 1.5, step: .25, val: 1, unit: ' m' }],
        draw(g, s, t) {
          g.rect(0, 0, 6, 4, { c: 'gray', w: 3, r: 0 });
          if (s.locked) { g.line(.5, .5, .5, 3.5, { c: 'blue', w: g.narrow ? 30 : 60, a: .3 }); g.line(.5, .5, .5, 3.5, { c: 'blue', w: 3 }); g.text(.5, 3.5, '刷宽', { bold: 1, dy: -16 }); g.text(3, 2, '6 m × 4 m', { c: 'mut', fs: 22, bold: 1 }); return; }
          const n = Math.round(6 / s.w), P = []; for (let k = 0; k < n; k++) { const x = (k + .5) * 6 / n, a = [x, s.w / 2], b = [x, 4 - s.w / 2]; P.push(...(k % 2 ? [b, a] : [a, b])); }
          s.len = P.slice(1).reduce((q, p, i) => q + D(p, P[i]), 0);
          const Q = cut(P, seg(t % 9, .2, 8)); g.path(Q, { c: 'blue', w: Math.max(2, s.w * (g.narrow ? 30 : 60)), a: .3 }); g.path(Q, { c: 'blue', w: 3 });
        },
        info: s => { if (s.locked) return ''; const len = w => { const n = Math.round(6 / w); return n * (4 - w) + (n - 1) * 6 / n; }; return '扫线 ' + Math.round(6 / s.w) + ' 条　总长 <b>' + fmt(len(s.w), 1) + '</b> m　面积/刷宽 = ' + fmt(24 / s.w, 1) + '<br>对照：刷宽 1 m 时 ' + fmt(len(1), 1) + ' m，0.5 m 时 ' + fmt(len(.5), 1) + ' m'; }
      },
      {
        sec: 'C 覆盖', title: '把能合的梯形合起来',
        why: ['梯形太碎，每块单独扫，掉头和过渡太多。', '只在"空地分叉或合拢"的地方切，块数大减。', '日常：耕地时只在田埂分叉处换一块｜工业现场：清扫机器人按大区作业'],
        q: '怎样得到更少、更适合来回扫的格子？',
        body: R`<b>牛耕分解</b>（boustrophedon，"像牛拉犁一样来回"）：只在<b>关键点</b>切，即竖直切片里空闲段<b>分成两段或并成一段</b>的地方。一个障碍的左端和右端就是关键点。<br>若左边那格的右侧只挨着右边那格，右边那格的左侧也只挨着左边那格，就合并。块数从 14 降到 10。切换比较。<br>合并出的大区不一定是凸的；竖着切的每一刀在区内都连成一段，来回扫就不会断。`,
        bodyS: '犁地时，只要脚下这条田能一直往前犁，就不用换块。前面多了个石头把田分成两条，才需要停下来分开处理。',
        one: '只在空闲段分叉或合拢处切开。', next: '大区之间按什么顺序扫？',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '分解', opts: [['t', '梯形'], ['b', '牛耕']], val: 'b' }],
        draw(g, s) {
          if (s.m === 't') { T.cells.forEach((c, i) => cell(g, c, { fill: color(i), fa: .22, c: null })); room(g); slices(g, 10); }
          else { B.parts.forEach((p, k) => p.forEach(i => cell(g, T.cells[i], { fill: color(k), fa: .25, c: null }))); room(g); T.cells.forEach(c => [c.x1].forEach(x => { if (x < 10) T.adj[T.cells.indexOf(c)].forEach(j => { if (B.of[j] !== B.of[T.cells.indexOf(c)] && Math.abs(T.cells[j].x0 - x) < 1e-9) { const a = L.cellY(c, x), b = L.cellY(T.cells[j], x); g.line(x, Math.max(a[0], b[0]), x, Math.min(a[1], b[1]), { c: 'gold', w: 3 }); } }); })); B.parts.forEach((p, k) => label(g, T.cells[p[0]], String(k + 1))); }
        },
        info: s => s.m === 't' ? '梯形格子 <b>' + T.cells.length + '</b> 个' : '牛耕格子 <b>' + B.parts.length + '</b> 个'
      },
      {
        sec: 'C 覆盖', title: '按相邻图把全屋扫完',
        why: ['格子内走法解决了，还要决定先后。', '在相邻图上做一次遍历，保证每个格子都到过。', '日常：打扫时先扫完这一间再进隔壁，走到死胡同退回来｜工业现场：扫地机把地图分区后依次清扫'],
        q: '怎样保证每个格子都被扫到且只扫一次？',
        body: R`在牛耕格子的相邻图上做<b>深度优先遍历</b>：走到一个没扫过的邻居就扫它；邻居都扫过就退回上一格。过路时经过已扫格子，不重扫。<br>绿色是正在扫，灰蓝是已扫。切换刷宽。每个格子恰好扫一次。`,
        bodyS: '逛迷宫时一条路走到底，走不通就原路退回换一条。每个房间第一次进去时打扫，之后路过只走不扫。',
        one: '深度优先遍历相邻图，每格扫一次。', next: '单元分解到底保证了什么？',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '刷宽', opts: [[1, '1 m'], [.5, '0.5 m']], val: 1 }],
        draw(g, s, t) {
          const c = coverOf(+s.w), Q = cut(c.path, seg(t % 16, .3, 14.5)), n = Q.length;
          c.order.forEach((k, i) => B.parts[k].forEach(j => cell(g, T.cells[j], { fill: n >= c.work[i][1] ? 'blue' : n > c.work[i][0] ? 'green' : 'panel', fa: .25, c: null })));
          room(g); g.path(Q, { c: 'blue', w: 2.5 }); g.circle(...Q[n - 1], .17, { fill: 'green', fa: .95, c: 'white' });
        },
        info: s => { const c = coverOf(+s.w); return '顺序 ' + c.order.map(k => k + 1).join('→') + '<br>总路程 <b>' + fmt(c.len, 1) + '</b> m'; }
      },
      {
        sec: 'D 总账', title: '单元分解算总账',
        why: ['考试要能比较它与路线图、网格的差别。', '覆盖任务只有这类方法能直接给保证。', '日常：扫地机"沿边加弓字"就是覆盖加分解｜工业现场：割草、喷药的路径按分解来规划'],
        q: '单元分解保证了什么、代价多大、何时失灵？',
        body: R`<table><tr><th>问题</th><th>回答</th></tr><tr><td>完备</td><td>是（多边形、地图已知）</td></tr><tr><td>最优</td><td>否，路绕经中点</td></tr><tr><td>代价</td><td>扫描 \(O(n\log n)\)，格子 \(O(n)\)</td></tr><tr><td>失败</td><td>需要精确几何；高维难分解</td></tr></table>独有本事：<b>覆盖</b>整块自由空间。`,
        bodyS: '优点：切得不多，一定找得到路，还能保证哪里都走到。缺点：得知道每个角的坐标；路线绕弯。',
        one: '完备、不最优，擅长覆盖。', next: '前几章都在画几何。下一章换思路：让机器人"受力"走向目标。',
        mis: '格子越细越好——单元分解按障碍顶点切，格子数不靠分辨率调。',
        scene: '2d', view: VIEW,
        draw(g, s, t) { const c = coverOf(.5); B.parts.forEach((p, k) => p.forEach(i => cell(g, T.cells[i], { fill: color(k), fa: .2, c: null }))); room(g); g.path(cut(c.path, seg(t % 12, .3, 11)), { c: 'blue', w: 2 }); },
        info: () => ''
      }
    ],
    quiz: [
      { q: '环境已完全知道。竖直梯形分解在哪些位置引竖线？', o: ['按固定间距等分整个房间', '起点与终点连线的中点处', '每个障碍顶点处上下延伸', '每个障碍中心处左右延伸'], a: 2, e: '扫描线碰到顶点时向上下引到第一个障碍或边界。' },
      { q: '相邻图里两个格子连边的条件是什么？', o: ['两格面积大小差别不大', '两格共享一段非零竖边', '两格之间只有一个角相碰', '两格中心距离小于刷宽'], a: 1, e: '只碰一个角走不过去。' },
      { q: '为什么沿公共边中点穿格子的路一定不撞障碍？', o: ['每段都落在一个凸格子内', '中点离任何障碍都最远', '路长比可见图的路更短', '搜索用的是广度优先顺序'], a: 0, e: '凸格子内两点连线不出格子，格子内没有障碍。' },
      { q: '牛耕分解与梯形分解的差别是什么？', o: ['只处理圆形的障碍物', '一律按正方形大小来切', '只在空闲段分叉合拢处切', '从右往左进行扫描切分'], a: 2, e: '中间顶点不改变连通情况时不切，格子更大更少。' },
      { q: '覆盖规划的目标是什么？', o: ['从起点最快抵达一处终点', '让路径总长达到全局最短', '工具扫过全部自由区域', '把障碍数量尽量减少到零'], a: 2, e: '覆盖要走遍，不只是到达某个点。' },
      { q: '用弓字走法覆盖凸区域时，刷宽缩小到三分之一，扫线部分长度大约怎样？', o: ['缩短到原来的三分之一', '增长到原来的大约三倍', '保持与原来的几乎相同', '增长到原来的大约九倍'], a: 1, e: '长度约为面积除以刷宽。' }
    ],
    drills: [
      {
        en: R`A 10×6 room contains the rectangle with corners (3,2) and (7,4). Draw the vertical trapezoidal decomposition, number the cells and draw the adjacency graph.`,
        q: '10×6 房间里有一个矩形，角为 (3,2) 与 (7,4)。画出竖直梯形分解、给格子编号并画出相邻图。',
        s: ['四个顶点引出 x = 3 和 x = 7 的竖线', '左、下、上、右四格', '左–下、左–上、下–右、上–右相邻'],
        a: '4 个格子，相邻图是长度为 4 的环'
      },
      {
        en: R`A 10×6 room has one diamond obstacle with vertices (3,3), (5,2), (7,3), (5,4). How many trapezoidal cells and how many boustrophedon cells are there?`,
        q: '10×6 房间里有一个菱形障碍，顶点 (3,3)、(5,2)、(7,3)、(5,4)。梯形分解和牛耕分解各有几格？',
        s: ['竖线在 x = 3、5、7', '梯形：左、下左、上左、下右、上右、右', '下方两格可合并，上方两格可合并'],
        a: '梯形 6 格，牛耕 4 格'
      },
      {
        en: R`A convex area of 12 m × 5 m is mown with a tool width of 0.4 m. Estimate the length of a boustrophedon path.`,
        q: '12 m × 5 m 的凸区域，工具宽 0.4 m。估计弓字路径长度。',
        s: [R`面积 60 m²`, R`\(60/0.4=150\) m`], a: '约 150 m（不含掉头）'
      },
      {
        en: R`A map has obstacles with 40 vertices in total. Give an upper bound for the number of trapezoidal cells.`,
        q: '地图上障碍共 40 个顶点。梯形格子数的上限是多少？',
        s: [R`\(3n+1\)`], a: '121'
      }
    ],
    summary: [
      { t: '凸单元', d: '块内任两点可直连', f: '' },
      { t: '梯形分解', d: '每个顶点上下引竖线', f: '\\le 3n+1' },
      { t: '相邻图', d: '共享竖边则连边', f: '' },
      { t: '覆盖', d: '走遍全部区域，弓字走法', f: '\\ell\\approx A/w' },
      { t: '牛耕', d: '只在连通变化处切', f: '' },
      { t: '取舍', d: '完备、不最优；需精确几何', f: 'O(n\\log n)' }
    ],
    read: [
      { b: 'choset', s: '第 6 章 Cell Decompositions', t: '读梯形分解与牛耕分解' },
      { b: 'lavalle', s: '第 6 章', t: '读垂直单元分解' }
    ]
  });
})();
