/* IN2138 第 3 章：波前与网格。链条：切格子 → 谁是邻居 → 放波 → 顺着数字下山 → 走不到 → 斜步的长度 → 离墙多远 → 绕开墙走 → 维数一高就爆 → 总结 */
(function () {
  const L = LIB_in2138, { seg, fmt, clamp } = LA;
  const ok = t => '<span class="ok">' + t + '</span>', no = t => '<span class="no">' + t + '</span>';
  const M = L.gridOf(['............', '......#.....', '..###.#.....', '....#.#..##.', '....#....#..', '..#.####.#..', '..#......#..', '............']);
  const S = [0, 4], G = [10, 3];
  const OPEN = L.gridOf(['............', '............', '............', '....####....', '....####....', '............', '............', '............']);
  const copy = b => b.map(r => r.slice());
  const cellOf = p => [clamp(Math.floor(p[0]), 0, 11), clamp(Math.floor(p[1]), 0, 7)];
  const centre = c => [c[0] + .5, c[1] + .5];
  const VIEW = { x: [-.3, 12.3], y: [-.3, 8.3] };
  const isObs = c => c === 1;
  const base = (blk) => (c, x, y) => blk[y][x] ? ['gray', .75] : null;
  const marks = (g, a, b) => { if (a) g.rect(a[0] + .07, a[1] + .07, .86, .86, { c: 'blue', w: 4, r: 5 }); if (b) g.rect(b[0] + .07, b[1] + .07, .86, .86, { c: 'gold', w: 4, r: 5 }); };
  const tapToggle = (s, p, keep) => { const c = cellOf(p); if (keep.some(k => k[0] === c[0] && k[1] === c[1])) return; s.blk[c[1]][c[0]] = !s.blk[c[1]][c[0]]; };
  /* 第 1 步：连续世界里一道 0.8 m 的缝 */
  const WALLS = [L.rect(3.2, 0, 4.8, 2.6), L.rect(3.2, 3.4, 4.8, 6)];
  const raster = h => { const W = Math.round(8 / h), H = Math.round(6 / h); return LA.range(H, y => LA.range(W, x => WALLS.some(o => L.overlap(L.rect(x * h, y * h, (x + 1) * h, (y + 1) * h), o)))); };
  const gapPath = h => { const blk = raster(h), y = Math.floor(3 / h), goal = [blk[0].length - 1, y], v = L.wave(blk, goal, 4); return { blk, path: L.descend(v, [0, y], 4) }; };

  RCI.chapter(3, {
    title: '波前与网格', en: 'Wavefront Planning on Grids',
    intro: {
      need: '第 1 章：机器人缩成一个点，地图上画着禁区。会数数和乘方就够。',
      goals: ['把一张地图切成格子，说明格子大小带来什么后果', '手填一张小网格上的波前数字，并顺着它读出路径', '说清 4 邻与 8 邻的区别和实际路长的算法', '估计一个问题要多少个格子']
    },
    steps: [
      {
        sec: 'A 切格子', title: '缝比格子宽，就一定留得住吗',
        why: ['整张地图都在手里时，可以让电脑直接找路，可电脑不能逐个检查无穷多个点。', '把地面切成方格，"无穷多个位置"变成"几百个格子"。', '日常：地图软件按瓦片存地图｜工业现场：移动机器人的占据栅格地图常用 5 cm 一格'],
        q: '连续的地图怎样变成电脑能搜的东西？',
        g: { q: '两堵墙之间有一道 0.8 m 的缝。格子只要碰到墙就算占用。格子边长 0.5 m，比缝窄，缝在格子地图里一定还在吗？', o: ['一定在，格子比缝窄就行', '不一定，要看格线落在哪', '不一定，要看机器人走得多快'], a: 1, why: '缝两侧的墙边界不在格线上，跨着边界的格子整个算占用，两边各吃掉一段，剩下不到一格。' },
        body: R`<b>占据栅格</b>：把地图切成边长 \(h\) 的方格，碰到障碍的格子记为占用。机器人只在空格子的中心之间移动。<br>画面里缝宽 0.8 m。\(h=1\) 和 \(h=0.5\) 时缝合上了，\(h=0.25\) 时才打开。缝要能通过，宽度最好留出<b>两个格子以上</b>。<br>格子小更准，可格子数按 \(1/h^2\) 增长。`,
        bodyS: '用大瓷砖铺过道：墙只要压到一块砖的一角，那块砖就整块不能踩。砖越大，浪费的地方越多，窄过道就"没了"。换小砖能救回来，可要数的砖多很多。',
        one: '格子太粗会把窄路抹掉。', next: '有了格子，从一格能走到哪几格？',
        note: '"碰到就算占用"偏保守；有的系统存占用的概率，再设门槛。',
        scene: '2d', view: { x: [-.3, 8.3], y: [-.3, 6.3] },
        knobs: [{ type: 'chips', k: 'h', label: '格子边长', opts: [[1, '1 m'], [.5, '0.5 m'], [.25, '0.25 m']], val: .5 }],
        draw(g, s) {
          if (s.locked) { WALLS.forEach(o => L.obst(g, o)); g.rect(0, 0, 8, 6, { c: 'line', r: 0 }); g.arrow(5.3, 2.6, 5.3, 3.4, { both: true, c: 'ink' }); g.text(5.3, 3, '0.8 m', { align: 'left', dx: 10, bold: 1 }); return; }
          const h = +s.h; if (s.hk !== h) { s.hk = h; s.r = gapPath(h); }
          s.r.blk.forEach((r, y) => r.forEach((b, x) => g.rect(x * h, y * h, h, h, { fill: b ? 'orange' : 'panel', fa: b ? .45 : 1, c: 'line', w: 1, r: 0 })));
          WALLS.forEach(o => g.poly(o, { c: 'ink', w: 2 }));
          if (s.r.path) g.path(s.r.path.map(c => [(c[0] + .5) * h, (c[1] + .5) * h]), { c: 'green', w: 4 }); else g.text(4, 3, '✗', { c: 'red', bold: 1, fs: 30 });
        },
        info: s => { const h = +s.h; return '格子 ' + (8 / h) + ' × ' + (6 / h) + ' = <b>' + (48 / h / h) + '</b> 个　' + (gapPath(h).path ? ok('缝还在') : no('缝被抹掉了')); }
      },
      {
        sec: 'A 切格子', title: '一格的邻居是哪几格',
        why: ['搜索要知道从一个格子下一步能去哪。', '邻居怎么定，决定路长什么样。', '日常：象棋里车只走直线，王还能走斜线｜工业现场：只能走横竖的货架穿梭车对应 4 邻'],
        q: '从一个格子可以直接走到哪些格子？',
        body: R`<b>4 邻</b>（4-connectivity）：上下左右。<br><b>8 邻</b>（8-connectivity）：再加四个斜角。<br>切换两种看蓝格的邻居。点格子可以放或拆障碍，被占的邻居不能去。<br>选 4 邻还是 8 邻要看机器人能不能斜着走。考题会写明用哪种。`,
        bodyS: '站在地砖上，只许前后左右跨，是 4 邻；允许斜着跨到对角的砖，是 8 邻。跨得越自由，路越能抄斜线。',
        one: '4 邻走横竖，8 邻还能走斜角。', next: '怎么让电脑一次算出每一格离终点几步？',
        drag: '点格子放或拆障碍',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'c', label: '邻居', opts: [[4, '4 邻'], [8, '8 邻']], val: 4 }],
        init(s) { s.blk = copy(M); s.me = [3, 3]; },
        tap(g, s, p) { tapToggle(s, p, [s.me]); },
        draw(g, s) {
          const me = s.me, nb = L.nbs(+s.c).map(d => [me[0] + d[0], me[1] + d[1]]);
          L.drawGrid(g, s.blk, { fill: (c, x, y) => s.blk[y][x] ? ['gray', .75] : x === me[0] && y === me[1] ? ['blue', .8] : nb.some(n => n[0] === x && n[1] === y) ? ['green', .4] : null });
          nb.forEach(n => { if (s.blk[n[1]] && s.blk[n[1]][n[0]] === false) g.arrow(...centre(me), me[0] + .5 + (n[0] - me[0]) * .75, me[1] + .5 + (n[1] - me[1]) * .75, { c: 'green', w: 2.5 }); });
        },
        info: s => { const n = L.nbs(+s.c).filter(d => s.blk[s.me[1] + d[1]] && s.blk[s.me[1] + d[1]][s.me[0] + d[0]] === false).length; return '蓝格现在能走到 <b>' + n + '</b> 个邻居'; }
      },
      {
        sec: 'B 放波', title: '从终点放一圈圈波',
        why: ['要给机器人指路，最省事的是让每一格都知道自己离终点几步。', '一次算完，之后从任何起点出发都不用重算。', '日常：往水里扔石子，波纹一圈圈扩开｜工业现场：清扫、仓储机器人常用这种距离场指路'],
        q: '怎样算出每个格子到终点最少几步？',
        body: R`<b>波前法</b>（wavefront）：障碍记 1，终点记 2（Choset 书的记法）。<br>所有记 2 的格子的空邻居记 3，再把 3 的空邻居记 4……一圈圈扩，直到没有空格可记。已经记过的不改。<br>记的数减 2 就是到终点的最少步数。这就是图上的<b>广度优先搜索</b>。拖旋钮一圈圈放。`,
        bodyS: '在终点倒一桶有颜色的水，水每一秒漫到相邻的砖，砖上记下到达的秒数。墙挡住水，水绕过去。每块砖上的数就是"绕着走最少几步"。',
        one: '一圈圈编号，每格得到到终点的最少步数。', next: '数字填好了，机器人怎么照着走？',
        drag: '点格子改障碍，拖金点改终点',
        ex: { q: R`一条 1×5 的走廊，最左格是终点，从左数第 3 格被堵住。4 邻波前各格填什么？`, s: ['终点记 2，它右边记 3', '第 3 格是障碍记 1', '第 4、5 格的左边被堵，波传不过去'], a: '2、3、1、0、0；0 表示走不到' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'k', label: '扩到几号', min: 2, max: 19, step: 1, val: 9 }, { type: 'chips', k: 'c', label: '邻居', opts: [[4, '4 邻'], [8, '8 邻']], val: 4 }],
        init(s) { s.blk = copy(M); s.gp = centre(G); },
        tap(g, s, p) { tapToggle(s, p, [cellOf(s.gp)]); },
        draw(g, s) {
          const goal = cellOf(s.gp), v = L.wave(s.blk, goal, +s.c);
          L.drawGrid(g, v, { fill: (c, x, y) => isObs(c) ? ['gray', .75] : c && c === s.k ? ['gold', .55] : c && c < s.k ? ['blue', .25] : null, text: c => c > 1 && c <= s.k ? c : '' });
          g.handle('gp', s.gp, { c: 'gold', r: 8 });
        },
        info: s => { const v = L.wave(s.blk, cellOf(s.gp), +s.c), n = v.flat().filter(c => c === s.k).length, max = Math.max(...v.flat()); return '编号 <b>' + s.k + '</b> 的格子有 ' + n + ' 个　整张图最大编号 ' + max; }
      },
      {
        sec: 'B 放波', title: '顺着数字往下走',
        why: ['有了数字还要读出一条路。', '规则极简单：每一步走向比当前小 1 的邻居。', '日常：顺着越来越小的门牌号走｜工业现场：控制器每周期查一次邻格就知道往哪开'],
        q: '怎样从填好的网格里读出最短路？',
        body: R`蓝框是起点，金框是终点。从起点出发，每次挪到编号<b>恰好小 1</b> 的邻居，直到到达 2。<br>这样走的步数就是最少步数，而且<b>不会卡住</b>：每个编号大于 2 的格子，一定有邻居比它小 1（它就是由那个邻居扩出来的）。<br>小 1 的邻居可能有几个，任选，路长一样。拖起点看看。`,
        bodyS: '每块砖上写着"离出口还有几步"。站哪儿都不用想，朝数字小的那块跨，最后一定走到出口。有两块都小一号，踩哪块都行。',
        one: '每步走向小 1 的邻格，就是最少步数的路。', next: '要是起点那格没被编上号呢？',
        drag: '拖蓝点起点',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '走几步', min: 0, max: 24, step: 1, val: 24 }],
        init(s) { s.sp = centre(S); },
        draw(g, s, t) {
          const v = L.wave(M, G, 4), st = cellOf(s.sp), P = L.descend(v, st, 4), n = P ? Math.min(s.n, Math.round((P.length - 1) * seg(t, .3, 3))) : 0;
          L.drawGrid(g, v, { fill: (c, x, y) => isObs(c) ? ['gray', .75] : P && P.slice(0, n + 1).some(p => p[0] === x && p[1] === y) ? ['blue', .4] : null, text: c => c > 1 ? c : '' });
          if (P) L.cpath(g, P.slice(0, n + 1)); marks(g, null, G); g.handle('sp', s.sp, { c: 'blue', r: 8 });
        },
        info: s => { const v = L.wave(M, G, 4), c = cellOf(s.sp), x = v[c[1]][c[0]]; return x < 2 ? no('起点在障碍里') : '起点编号 ' + x + '，最少 <b>' + (x - 2) + '</b> 步'; }
      },
      {
        sec: 'B 放波', title: '波传不到的地方',
        why: ['终点被堵死时，程序必须能说"没有路"。', '波停下来后还是 0 的空格，和终点不连通。', '日常：门锁死的房间，水漫不进去｜工业现场：仓库通道被临时堵住时要上报'],
        q: '波前怎样发现"走不到"？',
        body: R`波扩到没有新格子可记时停止。此时起点若还是 0：<b>这张格子图上没有路</b>。<br>所以波前法对网格是<b>完备</b>的：有路就找到，没路就报告。它只对这张网格负责：被格子抹掉的窄缝，它不知道。这叫<b>分辨率完备</b>。<br>点格子把终点围起来试试。`,
        bodyS: '水漫完了，起点那块砖还是干的，说明水过不来，人也过不去。但这只对你铺的这些砖成立，砖太大抹掉了小缝，水也不知道。',
        one: '起点还是 0，这张网格上就没有路。', next: '8 邻的步数更少，路真的短这么多吗？',
        drag: '点格子把终点围起来',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '一键堵住右边', on(s) { [[9, 7], [9, 6], [9, 5], [9, 4], [9, 3], [9, 2], [9, 1], [9, 0]].forEach(([x, y]) => s.blk[y][x] = true); } }],
        init(s) { s.blk = copy(M); },
        tap(g, s, p) { tapToggle(s, p, [S, G]); },
        draw(g, s) {
          const v = L.wave(s.blk, G, 4), P = L.descend(v, S, 4);
          L.drawGrid(g, v, { fill: (c, x, y) => isObs(c) ? ['gray', .75] : c === 0 ? ['red', .3] : null, text: c => c > 1 ? c : c === 0 ? '0' : '' });
          if (P) L.cpath(g, P); marks(g, S, G);
        },
        info: s => { const v = L.wave(s.blk, G, 4); return v[S[1]][S[0]] < 2 ? no('起点编号 0：没有路') : ok('起点编号 ' + v[S[1]][S[0]] + '：有路'); }
      },
      {
        sec: 'C 走得好', title: '数步数和量长度',
        why: ['步数和里程是不是一回事，要分清。', '估时间和电量要弄清里程是多少。', '日常：在地砖上走路，步子有直有斜｜工业现场：按里程估电量要用实际长度'],
        q: '8 邻路径的实际长度怎么算？',
        g: { q: '同一张图上，4 邻最少 17 步，8 邻最少 12 步，格子边长 1。那条 8 邻路线的实际长度是多少？', o: ['正好是 12，一步算一格', '比 12 长，斜步要多走', '比 12 短，斜线抄了近路'], a: 1, why: '斜步跨的是正方形对角线，长 √2≈1.41，每走一个斜步都比 1 多 0.41。' },
        body: R`一步横或竖长 \(h\)，一步斜长 \(\sqrt2\,h\approx1.41h\)。8 邻路长
\[\ell=(a+1.41\,b)\,h\]
\(a\) 是直步数，\(b\) 是斜步数。<br>8 邻波前把两种步都记成 1，所以它给出的是<b>步数最少</b>的路，长度不一定最短。要按长度最短，得给斜步记 1.41，用 Dijkstra（IN2406 第 2 章）。`,
        bodyS: '在方格纸上数"走了几格"很快，拿尺子一量才发现斜着那几步每步都长出一截。里程要按尺子算。',
        one: '斜步长 1.41，步数少不等于长度短。', next: '最短的路紧贴墙角，机器人蹭得到吗？',
        ex: { q: '一条 8 邻路径有 4 个直步、3 个斜步，格子 0.5 m。多长？', s: [R`\(a+1.41b=4+4.23=8.23\)`, R`乘 \(h=0.5\)`], a: '约 4.1 m' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'c', label: '邻居', opts: [[4, '4 邻'], [8, '8 邻']], val: 8 }],
        draw(g, s) {
          const c = +s.c, P = L.descend(L.wave(M, G, c), S, c);
          L.drawGrid(g, L.wave(M, G, c), { fill: (v) => isObs(v) ? ['gray', .75] : null, text: v => !s.locked && v > 1 ? v : '' });
          if (!s.locked) L.cpath(g, P); marks(g, S, G);
        },
        info: s => { const c = +s.c, P = L.descend(L.wave(M, G, c), S, c), b = P.slice(1).filter((p, i) => p[0] !== P[i][0] && p[1] !== P[i][1]).length, a = P.length - 1 - b; return '步数 ' + (a + b) + '（直 ' + a + '、斜 ' + b + '）　实际长度 <b>' + fmt(L.plen(P)) + '</b>'; }
      },
      {
        sec: 'C 走得好', title: '每格离墙有多远',
        why: ['定位和控制都有误差，贴着墙走很容易蹭上。', '先算出每格离最近障碍几步，才能让路线躲开墙。', '日常：走廊里人习惯走中间｜工业现场：导航代价地图里离墙越近代价越高'],
        q: '怎样知道每个格子离障碍多远？',
        body: R`把波前反过来用：<b>所有障碍格（和围墙）同时放波</b>。障碍记 1，紧挨的记 2，再外一圈记 3……这叫 <b>brushfire</b>（野火法）。<br>编号减 1 就是到最近障碍的步数。编号最大处是最宽敞的地方，两股火相遇的地方形成"脊线"，第 5 章的 Voronoi 图说的就是它。`,
        bodyS: '在每堵墙根同时点火，火一格一格往空地烧。哪格越晚烧到，离墙越远。两边的火撞在一起的地方，就是过道正中。',
        one: '障碍同时放波，得到每格离墙的步数。', next: '知道了离墙远近，怎么让路线自己躲开墙？',
        drag: '点格子改障碍',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'k', label: '烧到几号', min: 1, max: 5, step: 1, val: 5 }],
        init(s) { s.blk = copy(OPEN); },
        tap(g, s, p) { tapToggle(s, p, []); },
        draw(g, s, t) {
          const v = L.brush(s.blk, 4), k = Math.min(s.k, 1 + Math.floor(seg(t, .2, 2.5) * 4.99));
          L.drawGrid(g, v, { fill: (c) => c === 1 ? ['gray', .75] : c <= k ? ['orange', clamp(.75 - .17 * (c - 1), .08, .6)] : null, text: c => c > 1 && c <= k ? c : '' });
          g.rect(0, 0, 12, 8, { c: 'orange', w: 3, r: 0 });
        },
        info: s => { const v = L.brush(s.blk, 4); return '最大编号 ' + Math.max(...v.flat()) + '（离墙最远处）'; }
      },
      {
        sec: 'C 走得好', title: '让路线躲开墙',
        why: ['纯最短路贴着障碍角，一点误差就碰上。', '给靠墙的格子加价，路线会自己往宽敞处挪。', '日常：宁可多走两步，也不贴着湿滑的池边｜工业现场：导航参数里的"膨胀代价系数"'],
        q: '怎样在"短"和"离墙远"之间调节？',
        body: R`走进一格的代价设为
\[c=\text{步长}\times\Big(1+\frac{\lambda}{d-1}\Big)\]
\(d\) 是<b>要走进的那一格</b>的 brushfire 编号（紧挨墙的格 \(d=2\)）。\(\lambda=0\) 就是最短路；\(\lambda\) 越大越嫌弃靠墙。<br>代价不再都一样，波前要换成 Dijkstra：每次扩展<b>总代价最小</b>的格子。`,
        bodyS: '给靠墙的砖标上高价，空地中间便宜。机器人挑总价最低的路线，愿意为离墙远一点多走几步。价差一拉开，它就绕得开一些。',
        one: '靠墙加价，路线用长度换间距。', next: '网格法这么好用，能直接用在机械臂上吗？',
        note: '这条代价公式是本课为演示选的；实际系统的代价函数各不相同。',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'lam', label: '嫌墙程度 λ', min: 0, max: 6, step: .5, val: 0 }],
        draw(g, s) {
          const d = L.brush(OPEN, 4), P = L.cheap(OPEN, [0, 3], [11, 3], s.lam);
          L.drawGrid(g, d, { fill: (c) => c === 1 ? ['gray', .75] : s.lam > 0 ? ['orange', .5 * Math.min(1, s.lam / 6) / (c - 1)] : null, text: c => c > 1 ? c : '' });
          L.cpath(g, P); marks(g, [0, 3], [11, 3]);
        },
        info: s => { const d = L.brush(OPEN, 4), P = L.cheap(OPEN, [0, 3], [11, 3], s.lam); return '路长 <b>' + fmt(L.plen(P)) + '</b>　离墙最近处编号 ' + Math.min(...P.map(c => d[c[1]][c[0]])) + '　紧挨墙走的格数 ' + P.filter(c => d[c[1]][c[0]] === 2).length; }
      },
      {
        sec: 'D 算代价', title: '从两个关节到六个关节',
        why: ['机械臂有六七个关节，构型空间就是六七维。', '知道格子数怎样增长，才明白为什么要换方法。', '日常：密码锁每多一位，组合多十倍｜工业现场：六轴臂很少直接用整张网格'],
        q: '维数升高时，网格法还行得通吗？',
        g: { q: '每个关节角切 100 份。从 2 个关节的手臂换成 6 个关节，格子总数变成原来的几倍？', o: ['3 倍，关节数是 3 倍', '一万倍左右', '一亿倍左右'], a: 2, why: '格子数是 100 的关节数次方，多 4 个关节就乘 4 次 100。' },
        body: R`每一维分 \(n\) 份、共 \(k\) 维，格子数
\[N=n^{k}\]
\(n=100\)：\(k=2\) 是 1 万，\(k=6\) 是 \(10^{12}\)。每格只占 1 字节也要 1 TB。这叫<b>维数灾难</b>。<br>所以网格和波前适合 2、3 维；高维要靠第 8 章的随机撒点。`,
        bodyS: '想象每个拨轮有 100 个刻度的密码锁：两个拨轮 1 万种，六个就是一万亿种。格子法要把每一种都写下来，拨轮一多，本子就不够了。',
        one: '格子数按维数指数增长。', next: '网格法到底保证了什么？',
        scene: '2d', view: { x: [-.6, 7], y: [-1.6, 13.8] },
        knobs: [{ k: 'n', label: '每维份数 n', min: 10, max: 100, step: 10, val: 100 }],
        draw(g, s) {
          g.arrow(.2, 0, 6.8, 0, { c: 'mut' }); g.text(6.8, 0, '维数 k', { align: 'right', dy: 30, c: 'mut' });
          for (let k = 1; k <= 6; k++) { const e = k * Math.log10(s.n); g.text(k, 0, String(k), { dy: 15, bold: 1 }); if (s.locked && k > 2) { g.text(k, 1.2, '?', { c: 'mut', fs: 22, bold: 1 }); continue; } g.rect(k - .32, 0, .64, e, { fill: k > 3 ? 'red' : 'blue', fa: .6, c: null, r: 3 }); g.text(k, e, (e % 1 === 0 ? '' : Number(Math.pow(10, e % 1).toPrecision(2)) + '×') + '10' + String(Math.floor(e)).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join(''), { dy: -12, bold: 1, fs: 13 }); }
        },
        info: s => 'n = ' + s.n + '：6 维要 <b>' + Math.pow(s.n, 6).toExponential(1) + '</b> 个格子'
      },
      {
        sec: 'D 算代价', title: '网格规划算总账',
        why: ['考试常问一种方法完备吗、最优吗、多贵。', '网格法的答案都要加上"在这张网格上"。', '日常：说"最近的路"要说清是按哪张地图｜工业现场：分辨率是上线前要调的头号参数'],
        q: '网格加波前，保证了什么、没保证什么？',
        body: R`<table><tr><th>问题</th><th>回答</th></tr><tr><td>完备</td><td>分辨率完备：网格上有路必找到</td></tr><tr><td>最优</td><td>波前：步数最少；按长度最短要用带权搜索；都只限网格上的路</td></tr><tr><td>代价</td><td>时间和内存都与格子数成正比，即 \(n^k\)</td></tr><tr><td>失败</td><td>格子太粗丢窄缝；维数高放不下</td></tr></table>`,
        bodyS: '格子法像地毯式搜索：只要砖铺得够细、房间够小，它一定能找到。房间的"维数"一多，砖多到铺不完。',
        one: '低维可靠，高维太贵，结论只对这张网格成立。', next: '能不能不切格子，只记住几个关键的拐角？下一章：可见图。',
        mis: '波前给出的就是最短路——它给出的是网格上步数最少的路，真实最短路可以走任意角度。',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '方法', opts: [['4', '4 邻波前'], ['8', '8 邻波前'], ['w', '嫌墙 λ=4']], val: '4' }],
        draw(g, s) {
          const P = s.m === 'w' ? L.cheap(M, S, G, 4) : L.descend(L.wave(M, G, +s.m), S, +s.m);
          L.drawGrid(g, M, { fill: base(M) }); L.cpath(g, P); marks(g, S, G);
        },
        info: s => { const P = s.m === 'w' ? L.cheap(M, S, G, 4) : L.descend(L.wave(M, G, +s.m), S, +s.m); return '步数 ' + (P.length - 1) + '　实际长度 <b>' + fmt(L.plen(P)) + '</b>'; }
      }
    ],
    quiz: [
      { q: '地图和障碍都已完全知道。把格子边长减半（二维），格子数大约怎样变？', o: ['变成原来的 2 倍', '几乎保持不变化', '变成原来的 8 倍', '变成原来的 4 倍'], a: 3, e: R`二维格子数正比于 \(1/h^2\)，\(h\) 减半就是 4 倍。三维才是 8 倍。` },
      { q: '波前扩展结束后，起点格子仍记 0。可以下什么结论？', o: ['这张网格上没有通路', '需要换成别的起点号', '起点本身是一个障碍', '现实中一定没有通路'], a: 0, e: '0 表示自由但没被扩到。格子可能抹掉了窄缝，所以不能断言现实中没路；起点是障碍会记 1。' },
      { q: '4 邻波前中，一个自由格的编号是 9，终点编号是 2。它到终点最少几步？', o: ['8 步', '9 步', '11 步', '7 步'], a: 3, e: '终点记 2，每走一步编号减 1：9 − 2 = 7。' },
      { q: '8 邻波前把斜步和直步都记成一圈，它保证找到的是什么？', o: ['网格上步数最少的那条', '拐弯次数最少的那条路', '离墙距离最远的那条路', '实际长度最短的那条路'], a: 0, e: '斜步长 1.41 却按 1 计，长度最短要用带权搜索；间距和拐弯都没有进入编号。' },
      { q: 'brushfire 和波前在做法上的区别是什么？', o: ['从所有障碍同时向外编号', '从起点和终点两头同时扩', '只在斜角方向上传递编号', '每圈只扩展编号最大的格'], a: 0, e: '扩展规则一样，出发的地方换成全部障碍格（和围墙），得到每格离障碍多远。' },
      { q: '为什么整张网格的波前法不适合 7 关节机械臂？', o: ['波前只能处理凸形的障碍', '格子数随维数指数增长', '关节角不能离散成有限份', '机械臂没有明确的终点格'], a: 1, e: R`\(n^7\) 个格子存不下。关节角可以离散，波前对障碍形状也没有限制。` }
    ],
    drills: [
      {
        en: R`A grid has columns 0–5 and rows 0–4. Occupied cells: (2,3), (3,3), (2,2), (2,1), (4,1). The goal is cell (5,2) (label 2, obstacles 1). Fill in the 4-connected wavefront, then give a shortest path from (0,2) and its number of steps.`,
        q: R`网格列 0–5、行 0–4。占用格：(2,3)、(3,3)、(2,2)、(2,1)、(4,1)。终点格 (5,2)（记 2，障碍记 1）。填 4 邻波前，写出从 (0,2) 出发的一条最短路和步数。`,
        s: ['终点记 2，邻居 (4,2)、(5,1)、(5,3) 记 3', '一圈圈往外扩；第 0 行和第 4 行可以从两端绕过中间的墙', '从上到下各行：行4 = 9 8 7 6 5 4；行3 = 10 9 1 1 4 3；行2 = 11 10 1 4 3 2；行1 = 10 9 1 5 1 3；行0 = 9 8 7 6 5 4', '起点编号 11，每步找小 1 的邻格'],
        a: '9 步。一条是 (0,2)→(1,2)→(1,3)→(1,4)→(2,4)→(3,4)→(4,4)→(5,4)→(5,3)→(5,2)；走下面经第 0 行的路同样长'
      },
      {
        en: R`A robot moves on a 10 m × 8 m floor. (a) How many cells does a grid with 5 cm resolution have? (b) The robot's heading is now also discretised in steps of 5°. How many cells?`,
        q: '机器人在 10 m × 8 m 的地面上。(a) 分辨率 5 cm 的网格有多少格？(b) 再把朝向按 5° 一档离散，一共多少格？',
        s: ['(a) 长边 200 格，宽边 160 格', '(b) 朝向 360/5 = 72 档，相乘'],
        a: '(a) 32 000；(b) 2 304 000'
      },
      {
        en: R`In a 5×5 grid surrounded by walls only the centre cell is occupied. Compute the 4-connected brushfire map (obstacles and walls have label 1).`,
        q: '四周是墙的 5×5 网格，只有正中一格是障碍。求 4 邻 brushfire 图（障碍和墙记 1）。',
        s: ['靠墙的 16 格记 2', '中心障碍上下左右 4 格记 2', '中心的 4 个斜角格：邻居都是 2，记 3'],
        a: '除 (1,1)、(3,1)、(1,3)、(3,3) 记 3 和中心记 1 外，其余全是 2'
      },
      {
        en: R`An 8-connected path on a grid with cell size 0.2 m consists of 10 straight and 5 diagonal moves. Compute its length.`,
        q: '格子边长 0.2 m 的网格上，一条 8 邻路径有 10 个直步、5 个斜步。它多长？',
        s: [R`\(10+1.41\times5=17.05\)`, R`乘 0.2`], a: '约 3.41 m'
      }
    ],
    summary: [
      { t: '占据栅格', d: '碰到障碍的格子算占用；太粗丢窄缝', f: '' },
      { t: '波前', d: '障碍 1，终点 2，一圈圈加 1', f: '\\text{步数}=v-2' },
      { t: '读路径', d: '每步走向小 1 的邻格', f: '' },
      { t: '长度', d: '8 邻斜步要乘根号 2', f: '\\ell=(a+\\sqrt2 b)h' },
      { t: 'brushfire', d: '从全部障碍同时放波，得离墙步数', f: '' },
      { t: '代价', d: '分辨率完备；格子数指数增长', f: 'N=n^k' }
    ],
    read: [
      { b: 'choset', s: '按索引查 wave-front', t: '读网格上的波前规划器和 brushfire' },
      { b: 'lavalle', s: '第 2 章', t: '读离散空间里的搜索算法' }
    ]
  });
})();
