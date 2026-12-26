/* IN2138 第 4 章：可见图。链条：拉紧的线 → 看得见吗 → 逐对连边 → 要多少活 → 图上找最短路 → 切线边 → 删掉多少 → 支撑线与分离线 → 胖机器人 → 三维失灵 → 总结 */
(function () {
  const L = LIB_in2138, { seg, fmt, clamp, lerp } = LA;
  const ok = t => '<span class="ok">' + t + '</span>', no = t => '<span class="no">' + t + '</span>';
  const W = [[[2, 1], [4, 1.5], [3.8, 4.2], [2.2, 3.6]], [[6, 2.6], [8, 2], [8.4, 4.8], [6.4, 5.2]], [[4.4, 4.6], [6, 6.2], [3.8, 6.4]]];
  const S = [.5, 1.5], G = [9.5, 4.5];
  const VIEW = { x: [-.2, 10.2], y: [0, 7] };
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const len = P => P.slice(1).reduce((s, p, i) => s + D(P[i], p), 0);
  const inObs = p => W.some(o => L.inside(p, o));
  const obstacles = (g, P) => (P || W).forEach(o => L.obst(g, o));
  const ends = (g, a, b) => { g.dot(...a, { r: 7, c: 'blue', ring: 'white' }); g.text(a[0], a[1], '起', { c: 'blue', bold: 1, dy: 18 }); g.dot(...b, { r: 7, c: 'gold', ring: 'white' }); g.text(b[0], b[1], '终', { c: 'gold', bold: 1, dy: 18 }); };
  const graphOf = (s, a, b, polys) => { const k = JSON.stringify([a, b, polys || 0]); if (s.gk !== k) { s.gk = k; s.gr = L.vgraph(a, b, polys || W); } return s.gr; };
  const edge = (g, G_, e, o) => g.line(...G_.V[e.i].p, ...G_.V[e.j].p, o);
  /* 第 1 步：绕一个方块 */
  const BOX = L.rect(3.5, 1.5, 6.5, 5);
  const A1 = [.8, 3], B1 = [9.2, 3];
  /* 第 8 步：两个凸多边形的公切线 */
  const P8 = [[1, 2], [3, 1.4], [3.6, 3.4], [1.8, 4.2]], Q8 = [[-1.2, -1], [.9, -1.2], [1.3, .9], [-.6, 1.3]];
  const common = (P, Q) => {
    const out = [], side = (a, b, R) => { const v = R.map(p => Math.sign(Math.round(L.cross(a, b, p) * 1e6))).filter(x => x); return v.every(x => x > 0) ? 1 : v.every(x => x < 0) ? -1 : 0; };
    P.forEach(a => Q.forEach(b => { const x = side(a, b, P), y = side(a, b, Q); if (x && y) out.push({ a, b, sup: x === y }); }));
    return out;
  };

  RCI.chapter(4, {
    title: '可见图', en: 'Visibility Graph',
    intro: {
      need: '第 1 章：机器人缩成一个点。第 3 章：网格路只能走横、竖、斜。知道两点之间直线最短。',
      goals: ['解释最短路为什么只在障碍顶点处拐弯', '在给定坐标上画出可见图，并删掉用不到的边', '在图上手算一条最短路', '说清这种方法的代价和它在三维里为什么失灵']
    },
    steps: [
      {
        sec: 'A 拉紧的线', title: '橡皮筋绕过一个箱子',
        why: ['网格路只能横竖斜着走，和真正的最短路还差一截。', '弄清最短路长什么样，才知道该记住哪些点。', '日常：抄近路时总是贴着花坛的角走｜工业现场：切割机空走刀路贴着禁区角点能省时间'],
        q: '绕过多边形障碍的最短路，会在哪里拐弯？',
        g: { q: '一根橡皮筋两端钉在起点和终点，绕过一个方箱子。松手让它尽量缩短，它最后在哪里拐弯？', o: ['在空地上画一段圆弧', '在箱子某条边的中点折', '只在箱子的角上折一下'], a: 2, why: '空地里的任何弯都能再拉直一点，边中间的折点也能滑向角上继续缩短，只有角卡得住它。' },
        body: R`拖绿点，它是路线的唯一拐点。穿进箱子时线变红。想让总长最短，绿点会被一直拉到<b>箱子的顶点</b>上。<br>多边形障碍的平面里，最短路是一条<b>折线</b>，拐点只能是起点、终点和<b>障碍顶点</b>。无穷多条路，只需考虑有限个点。`,
        bodyS: '一根绷紧的皮筋绕过纸箱：它不会在半空打弯，也不会停在纸箱的边当中，一定卡在箱角上。找最短路，只要盯着几个角看。',
        one: '最短路是折线，只在障碍顶点处拐弯。', next: '哪两个顶点之间能直接拉一条直线？',
        drag: '拖绿点改拐点',
        note: '结论针对多边形障碍和点机器人；圆形障碍旁的最短路会贴着圆弧走。',
        scene: '2d', view: { x: [0, 10], y: [0, 6.5] },
        init(s) { s.m = [5, 6.3]; },
        draw(g, s, t) {
          L.obst(g, BOX);
          if (s.locked) { g.path([A1, [5, 6.2], B1], { c: 'gray', w: 3, dash: [6, 6] }); g.text(5, 6.2, '松手后？', { dy: -14, bold: 1 }); ends(g, A1, B1); return; }
          const bad = L.crosses(A1, s.m, BOX) || L.crosses(s.m, B1, BOX);
          g.path([A1, s.m, B1], { c: bad ? 'red' : 'green', w: 4 }); ends(g, A1, B1); g.handle('m', s.m, { c: bad ? 'red' : 'green', r: 9 });
        },
        info: s => { const bad = L.crosses(A1, s.m, BOX) || L.crosses(s.m, B1, BOX), best = len([A1, [3.5, 5], [6.5, 5], B1]); return bad ? no('穿进箱子了') : '长度 <b>' + fmt(len([A1, s.m, B1])) + '</b>　（只用箱角的最短路：' + fmt(Math.min(best, len([A1, [3.5, 1.5], [6.5, 1.5], B1]))) + '）'; }
      },
      {
        sec: 'A 拉紧的线', title: '两点看得见吗',
        why: ['最短路由一段段直线组成，每段都不能穿过障碍。', '能直接连的两点叫"互相可见"，这是建图的唯一判据。', '日常：能直接看到对方，就能直线走过去｜工业现场：规划器里调用次数最多的就是这种线段碰撞检查'],
        q: '怎样判断两个点能不能直线相连？',
        body: R`两点<b>互相可见</b>：连线不穿过任何障碍的内部。<b>贴着边、擦过角都算看得见</b>。<br>拖两个点试试。考试时手画可见图，就是拿直尺对每一对点做这个判断。注意：同一个方形上<b>对角的两个顶点</b>互相看不见，连线穿过了内部。`,
        bodyS: '站在一个角上拿手电筒照另一个角：光被箱子挡住就不连，照得到就连。光顺着箱子侧面擦过去也算照到。',
        one: '连线不穿进障碍内部，就算可见。', next: '把所有可见的点对都连起来，得到什么？',
        drag: '拖蓝点和金点',
        scene: '2d', view: VIEW,
        init(s) { s.a = [.5, 1.5]; s.b = [6.4, 5.2]; },
        draw(g, s) {
          obstacles(g); const v = L.vis(s.a, s.b, W);
          g.line(...s.a, ...s.b, { c: v ? 'green' : 'red', w: 4, dash: v ? [] : [8, 6] });
          g.handle('a', s.a, { c: 'blue', r: 9 }); g.handle('b', s.b, { c: 'gold', r: 9 });
        },
        info: s => L.vis(s.a, s.b, W) ? ok('可见') : no('不可见：穿过了障碍')
      },
      {
        sec: 'B 连成图', title: '把点对一对一对过一遍',
        why: ['程序不会"一眼看出"，只能按固定顺序逐对检查。', '手画考题照这个顺序做，不会漏边。', '日常：聚会上每两个人握一次手，按名单顺序不会漏｜工业现场：固定货架的仓库可以事先算好这张图存起来'],
        q: '可见图是怎么一步步建起来的？',
        body: R`<b>节点</b>：起点、终点、所有障碍顶点。<b>边</b>：每一对互相可见的节点，权重是直线距离。合起来叫<b>可见图</b>。<br>拖旋钮逐对检查：绿的收进图，红的丢掉。共 \(n=13\) 个节点，\(n(n-1)/2=78\) 对。障碍自己的边也在图里。`,
        bodyS: '把起点、终点和每个箱角都当成车站。任意两站之间，直线走得通就修一条路。挨个试完，地图上就只剩这些路可选。',
        one: '节点是顶点加起终点，边是可见的点对。', next: '箱子一多，要检查的次数涨多快？',
        drag: '拖起点终点重算',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '查到第几对', min: 1, max: 78, step: 1, val: 78 }],
        init(s) { s.a = S.slice(); s.b = G.slice(); },
        draw(g, s, t) {
          obstacles(g); if (inObs(s.a) || inObs(s.b)) { g.text(5, 6.8, '起点或终点在障碍里', { c: 'red', bold: 1 }); }
          else { const R_ = graphOf(s, s.a, s.b), n = Math.min(s.n, Math.round(78 * seg(t, .2, 3.5)) || 1);
            R_.pairs.slice(0, n).forEach(e => { if (e.ok) edge(g, R_, e, { c: 'blue', w: 2, a: .8 }); });
            const e = R_.pairs[n - 1]; if (n < 78) edge(g, R_, e, { c: e.ok ? 'green' : 'red', w: 5 }); }
          ends(g, s.a, s.b); g.handle('a', s.a, { c: 'blue', r: 7 }); g.handle('b', s.b, { c: 'gold', r: 7 });
        },
        info: s => { if (inObs(s.a) || inObs(s.b)) return no('起点或终点在障碍里'); const R_ = graphOf(s, s.a, s.b), done = R_.pairs.slice(0, s.n); return '查过 ' + done.length + ' 对，收进 <b>' + done.filter(e => e.ok).length + '</b> 条边'; }
      },
      {
        sec: 'B 连成图', title: '地图变复杂，建图要多久',
        why: ['建图的时间决定这种方法能用在多复杂的地图上。', '考试常问代价的量级和怎么改进。', '日常：人数翻倍，两两握手的次数远不止翻倍｜工业现场：高精地图里几万个顶点，朴素检查算不完'],
        q: '朴素建图要做多少计算？',
        g: { q: '朴素做法：每一对顶点连线，再和每一条障碍边比一次。顶点数从 100 变成 200，总比较次数大约变成几倍？', o: ['8 倍，点对和边都多了', '2 倍，和顶点数一样', '4 倍，点对数的增长'], a: 0, why: '点对数约乘 4，每一对要比的边数又乘 2，合起来乘 8。' },
        body: R`顶点 \(n\) 个：点对约 \(n^2/2\)，每对和 \(n\) 条边求交，共 \(O(n^3)\)。大 O 记号只说增长快慢：\(O(n^3)\) 指 \(n\) 翻倍时工作量约变 8 倍，\(O(n^2)\) 约变 4 倍。<br>改进：<b>旋转扫描</b>（rotational sweep）。站在一个顶点上，把其余顶点按角度排序，像雷达一样扫一圈，边扫边维护"挡在前面的边"。总代价降到 \(O(n^2\log n)\)。<br>画面是雷达扫一圈的样子。`,
        bodyS: '两两握手，人多一倍，握手次数约四倍；每次握手前还要看看全场有没有人挡着，又多一倍。雷达式地转一圈看，可以省掉大部分重复查看。',
        one: '朴素建图是立方级，旋转扫描可降到平方乘对数。', next: '图建好了，最短路怎么从图里找出来？',
        note: '旋转扫描的细节见 Choset 书第 5 章；本课只要求知道想法和量级。',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'th', label: '扫到的角度', min: 0, max: 360, step: 5, val: 40, fmt: v => v + '°' }],
        draw(g, s, t) {
          obstacles(g); const c = W[0][2], V = W.flat().concat([S, G]).filter(p => D(p, c) > 1e-6);
          if (s.locked) { V.forEach(p => g.dot(...p, { r: 4, c: 'mut' })); g.dot(...c, { r: 8, c: 'blue', ring: 'white' }); return; }
          V.forEach(p => { let a = Math.atan2(p[1] - c[1], p[0] - c[0]) * 180 / Math.PI; if (a < 0) a += 360; if (a <= s.th) g.line(...c, ...p, { c: L.vis(c, p, W) ? 'green' : 'red', w: 2.5 }); else g.dot(...p, { r: 4, c: 'mut' }); });
          const a = s.th * Math.PI / 180; g.line(c[0], c[1], c[0] + 9 * Math.cos(a), c[1] + 9 * Math.sin(a), { c: 'gold', w: 2, dash: [8, 5] }); g.dot(...c, { r: 8, c: 'blue', ring: 'white' });
        },
        info: s => { const n = 100; return '例：n = ' + n + ' 时 n³ = 10⁶，n² log₂n ≈ ' + fmt(n * n * Math.log2(n) / 1e4, 1) + '×10⁴'; }
      },
      {
        sec: 'B 连成图', title: '在图上找最短路',
        why: ['可见图只给出可走的直线段，还要从中挑一条总长最小的。', '这一步是普通的图搜索，和地图几何无关。', '日常：地铁图上找用时最少的换乘｜工业现场：同一张图可以反复用于许多起终点'],
        q: '有了可见图，怎样得到最短路？',
        body: R`用 <b>Dijkstra 算法</b>（IN2406 第 2 章）：从起点出发，每次<b>敲定</b>当前离起点最近的那个节点，再用它去更新邻居的距离。<br>数字是各节点到起点的最短距离。终点一敲定，沿着"从哪来的"倒推出绿路。<br>节点敲定顺序就是由近到远。`,
        bodyS: '像在河网里放水：水总是先到最近的车站，再从那里往外流。水第一次到终点时走过的那条线，就是最短路。',
        one: '可见图加 Dijkstra，得到精确的最短路。', next: '图里很多边看着永远用不上，能删掉吗？',
        drag: '拖起点终点重算',
        ex: { q: R`起点 (0,0)、终点 (10,0)，中间一个矩形，x 从 4 到 6，y 从 −3 到 5。走下方还是上方？`, s: [R`下方经 (4,−3)、(6,−3)：\(5+2+5=12\)`, R`上方经 (4,5)、(6,5)：\(\sqrt{41}+2+\sqrt{41}\approx14.8\)`], a: '走下方，长 12' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '敲定几个节点', min: 1, max: 13, step: 1, val: 13 }],
        init(s) { s.a = S.slice(); s.b = G.slice(); },
        draw(g, s, t) {
          obstacles(g); if (!(inObs(s.a) || inObs(s.b))) {
            const R_ = graphOf(s, s.a, s.b), r = L.dijkstra(R_, false), n = Math.min(s.n, r.order.length, 1 + Math.floor(seg(t, .2, 3.2) * 13));
            R_.pairs.forEach(e => { if (e.ok) edge(g, R_, e, { c: 'line', w: 1.5 }); });
            const done = r.order.slice(0, n).map(o => o.u);
            done.forEach(u => { const p = R_.V[u].p; g.dot(...p, { r: 6, c: 'green' }); g.text(p[0], p[1], fmt(r.dist[u], 1), { c: 'green', bold: 1, fs: 13, dy: -14 }); });
            if (done.includes(1) && r.path) g.path(r.path, { c: 'green', w: 5 });
          }
          ends(g, s.a, s.b); g.handle('a', s.a, { c: 'blue', r: 7 }); g.handle('b', s.b, { c: 'gold', r: 7 });
        },
        info: s => { if (inObs(s.a) || inObs(s.b)) return no('起点或终点在障碍里'); const R_ = graphOf(s, s.a, s.b), r = L.dijkstra(R_, false); return '最短路长 <b>' + fmt(r.len) + '</b>，经过 ' + (r.path.length - 2) + ' 个顶点'; }
      },
      {
        sec: 'C 瘦身', title: '拉紧的线绕角时是切着走的',
        why: ['边越少，搜索越快，手画也越不容易乱。', '删边要有依据，不能把最短路需要的删掉。', '日常：绕树走时绳子贴着树的外侧，不会往树里戳｜工业现场：大地图上删边能省下大部分存储'],
        q: '什么样的边不可能出现在最短路上？',
        g: { q: '可见图里有些边直直撞向一个角：延长过去就钻进障碍里。把这类边全删掉，最短路的长度会怎样？', o: ['不变，最短路用不到它们', '要看起点放在哪一个位置', '变长，有些近路被删掉了'], a: 0, why: '在顶点处拐弯的绷紧线一定从外侧擦过那个角；延长线钻进障碍的边接上任何下一段，都能再缩短。' },
        body: R`边 \(uv\) 在顶点 \(v\) 处<b>相切</b>：\(v\) 的两个相邻顶点在直线 \(uv\) 的<b>同一侧</b>。<br>画面里黄点是两个邻居。绿边两端都相切，保留；红边在某一端两个邻居分在两侧，删掉。<br>只留相切边的图叫<b>简化可见图</b>。`,
        bodyS: '把边往两头再延长一点点：如果一头扎进箱子里，这条边就没用；如果只是擦着角过去，就留下。看角的两条边是不是在线的同一边就行。',
        one: '只保留两端都相切的边，最短路不受影响。', next: '整张图能瘦下多少？',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '看第几条可见边', min: 1, max: 36, step: 1, val: 14 }],
        draw(g, s) {
          obstacles(g); const R_ = graphOf(s, S, G), E = R_.pairs.filter(e => e.ok), e = E[Math.min(s.n, E.length) - 1];
          if (s.locked) { E.forEach(x => edge(g, R_, x, { c: 'blue', w: 1.5, a: .6 })); ends(g, S, G); return; }
          const A = R_.V[e.i], B = R_.V[e.j], d = [B.p[0] - A.p[0], B.p[1] - A.p[1]], n = Math.hypot(...d), u = [d[0] / n * .9, d[1] / n * .9];
          g.line(A.p[0] - u[0], A.p[1] - u[1], B.p[0] + u[0], B.p[1] + u[1], { c: e.tan ? 'green' : 'red', w: 2, dash: [6, 5] }); edge(g, R_, e, { c: e.tan ? 'green' : 'red', w: 5 });
          [A, B].forEach(v => { if (v.k != null) { g.dot(...v.prev, { r: 7, c: 'gold' }); g.dot(...v.next, { r: 7, c: 'gold' }); } });
          ends(g, S, G);
        },
        info: s => { const R_ = graphOf(s, S, G), E = R_.pairs.filter(e => e.ok), e = E[Math.min(s.n, E.length) - 1]; return e.tan ? ok('两端相切：保留') : no('有一端不相切：删掉'); }
      },
      {
        sec: 'C 瘦身', title: '瘦下来的图',
        why: ['看一眼删了多少，才知道值不值得做。', '最短路两张图上完全一样，是最好的验证。', '日常：导航只记路口，不记路上每一步｜工业现场：简化图常常只剩原图一部分'],
        q: '简化可见图比原图小多少？',
        body: R`切换两张图，边数不同，绿色最短路<b>完全相同</b>。<br>拖起点和终点，两张图都重算。凹多边形的<b>凹角顶点</b>也可以整个删掉：最短路不会在凹角拐弯。本页的算法只处理凸障碍；考题里遇到凹障碍，先划掉凹角顶点。`,
        bodyS: '同一个小区，一张图画了所有能直走的线，另一张只画了有用的。找到的最短路一模一样，第二张清爽得多。',
        one: '简化图边更少，最短路不变。', next: '两个障碍之间的切线一共有几条？',
        drag: '拖起点终点重算',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'r', label: '图', opts: [[0, '全部可见边'], [1, '只留切线边']], val: 1 }],
        init(s) { s.a = S.slice(); s.b = G.slice(); },
        draw(g, s) {
          obstacles(g); if (!(inObs(s.a) || inObs(s.b))) {
            const R_ = graphOf(s, s.a, s.b), red = +s.r === 1, r = L.dijkstra(R_, red);
            R_.pairs.forEach(e => { if (red ? e.tan : e.ok) edge(g, R_, e, { c: 'blue', w: 1.5, a: .75 }); });
            if (r.path) g.path(r.path, { c: 'green', w: 5 });
          }
          ends(g, s.a, s.b); g.handle('a', s.a, { c: 'blue', r: 7 }); g.handle('b', s.b, { c: 'gold', r: 7 });
        },
        info: s => { if (inObs(s.a) || inObs(s.b)) return no('起点或终点在障碍里'); const R_ = graphOf(s, s.a, s.b), a = L.dijkstra(R_, false), b = L.dijkstra(R_, true); return '全部 ' + a.edges + ' 条，长 ' + fmt(a.len) + '　切线 <b>' + b.edges + '</b> 条，长 ' + fmt(b.len); }
      },
      {
        sec: 'C 瘦身', title: '支撑线和分离线',
        why: ['手画简化可见图时，两个障碍之间只需找这几条线。', '认得两类公切线，考场上几秒就能画完。', '日常：两个线轮之间的皮带，可以平着套，也可以交叉套｜工业现场：切线法常用于手工校核规划结果'],
        q: '两个凸障碍之间有几条可用的切线？',
        body: R`两个不相交的凸多边形有 <b>4 条公切线</b>：<br><b>支撑线</b>（supporting）2 条：两个障碍在线的<b>同一侧</b>，像平套的皮带。<br><b>分离线</b>（separating）2 条：两个障碍分在线的<b>两侧</b>，像交叉的皮带。<br>拖动黄色方块看它们怎么变。`,
        bodyS: '两个轮子之间套皮带：平着套用的是外面两条直线，扭成 8 字套用的是中间交叉的两条。绳子从一个箱子绕到另一个箱子，只会走这四条。',
        one: '两个凸障碍间有两条支撑线、两条分离线。', next: '机器人有宽度，贴着角走会撞，怎么办？',
        drag: '拖右下方的黄色方块',
        ex: { q: R`两个正方形 [0,2]×[0,2] 和 [4,6]×[0,2]。写出公切线段连接的顶点。`, s: ['支撑线：上边连上边、下边连下边，y = 2 和 y = 0', '分离线：交叉连接，(2,0)–(4,2) 与 (2,2)–(4,0)'], a: '支撑 2 条是水平线，分离 2 条交于 (3,1)' },
        scene: '2d', view: { x: [-.5, 9.5], y: [-.3, 6.3] },
        init(s) { s.c = [6.4, 2.2]; },
        draw(g, s) {
          const Q = L.shift(Q8, s.c); L.obst(g, P8); L.cobst(g, Q, { fa: .35 });
          if (L.overlap(P8, Q)) g.text(4.5, 5.8, '重叠了', { c: 'red', bold: 1 });
          else common(P8, Q).forEach(e => { const d = [e.b[0] - e.a[0], e.b[1] - e.a[1]], n = Math.hypot(...d), u = [d[0] / n, d[1] / n]; g.line(e.a[0] - u[0], e.a[1] - u[1], e.b[0] + u[0], e.b[1] + u[1], { c: e.sup ? 'green' : 'blue', w: 3 }); });
          g.handle('c', s.c, { c: 'gold', r: 9 });
        },
        info: s => { const C = common(P8, L.shift(Q8, s.c)); return L.overlap(P8, L.shift(Q8, s.c)) ? no('两块重叠') : '<span class="ok">绿：支撑线 ' + C.filter(e => e.sup).length + ' 条</span>　蓝：分离线 ' + C.filter(e => !e.sup).length + ' 条'; }
      },
      {
        sec: 'D 上机器人', title: '先长胖障碍，再连线',
        why: ['最短路贴着顶点走，真机器人有半径，会撞。', '第 1 章的办法：障碍长胖一圈，机器人缩成点。', '日常：推大箱子转弯要给墙角留余量｜工业现场：安全距离直接加进长胖的半径里'],
        q: '机器人有半径时，可见图怎么用？',
        body: R`圆形机器人半径 \(r\)：先把每个障碍<b>长胖</b> \(r\)（第 1 章），顶点变成小圆弧，再对长胖后的形状建图。<br>拖旋钮加大 \(r\)：路被往外推、变长；缝太窄时两个胖障碍连在一起，那条通道就关上了。<br>画面里圆弧用很多短边代替。`,
        bodyS: '给每个箱子套一圈和机器人半径一样厚的泡沫，然后把机器人当一个点。点能走的路，胖机器人就能走。',
        one: '障碍长胖机器人半径，再建可见图。', next: '把同样的想法搬到三维，还成立吗？',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'r', label: '机器人半径 r', min: 0, max: .6, step: .1, val: .4, unit: ' m' }],
        draw(g, s) {
          const k = +s.r.toFixed(2); if (s.rk !== k) { s.rk = k; s.P = k ? W.map(o => L.grow(o, k)) : W; s.res = L.dijkstra(L.vgraph(S, G, s.P), true); }
          if (k) s.P.forEach(o => L.cobst(g, o)); obstacles(g);
          if (s.res.path) { g.path(s.res.path, { c: 'green', w: 4 }); if (k) g.circle(...s.res.path[Math.floor(s.res.path.length / 2)], k, { fill: 'blue', fa: .4, c: 'blue', w: 2 }); }
          ends(g, S, G);
        },
        info: s => s.res ? (s.res.path ? '路长 <b>' + fmt(s.res.len) + '</b>' : no('没有路')) : ''
      },
      {
        sec: 'D 上机器人', title: '三维里只认顶点还行吗',
        why: ['无人机和机械臂在三维里动。', '弄清结论在哪里失效，比记住结论更重要。', '日常：翻过一堵墙，是从墙头中间翻过去，不是绕到墙角｜工业现场：三维规划很少直接用可见图'],
        q: '三维多面体障碍旁的最短路还只经过顶点吗？',
        g: { q: '地上有一个长方体，起点和终点在它两侧的地面上，正对着它。最短路要经过它的某个顶点吗？', o: ['不一定，可以从棱中间翻过', '要经过，和平面情形一样', '要经过底面的两个顶点'], a: 0, why: '从顶棱中间翻过去长 6.47，经过顶点绕行最短也要 7.66。绷紧的绳子可以卡在棱的任意位置。' },
        body: R`三维里最短路仍是折线，但拐点可以落在障碍<b>棱的中间</b>。棱上有无穷多个点，节点列不完，可见图就<b>不再给出最短路</b>。<br>拖旋钮移动翻越的位置：正中间最短，长 \(2\sqrt5+2\approx6.47\)。<br>三维多面体里求精确最短路是 NP 难问题（Canny 与 Reif，1987）。`,
        bodyS: '翻一张长桌：最省路的办法是正对着桌子中间翻过去，而不是先走到桌角。可"中间"不是角，事先没法列出来。',
        one: '三维最短路会卡在棱的中间，只连顶点不够。', next: '可见图到底保证了什么？',
        scene: '3d', cam: { target: [0, 0, .4], r: 11.5, th: -1.05, ph: .55 },
        knobs: [{ k: 'y', label: '翻越处 y', min: -2, max: 2, step: .25, val: -2, unit: ' m' }],
        build(w, s) {
          w.ground({ size: 8, step: 1, z: -.01 });
          const x = 1, y = 2, z = 1, c = [[-x, -y], [x, -y], [x, y], [-x, y]];
          w.poly(c.map(p => [p[0], p[1], z]), { c: 'gray', op: .55 });
          c.forEach((p, i) => { const q = c[(i + 1) % 4]; w.poly([[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], z], [p[0], p[1], z]], { c: 'gray', op: .3 }); w.line([[p[0], p[1], z], [q[0], q[1], z]], { c: 'gray', r: .02 }); });
          w.sphere([-3, 0, 0], .16, { c: 'blue' }); w.sphere([3, 0, 0], .16, { c: 'gold' }); w.label('s', '起', [-3, 0, .45], 'blue'); w.label('g', '终', [3, 0, .45], 'gold');
          s.path = w.line([[-3, 0, 0], [-1, -2, 1], [1, -2, 1], [3, 0, 0]], { c: 'green', r: .06 });
        },
        tick(w, s) { const y = s.y, z = [-3, 0, 0]; s.path.set(s.locked ? [z, z, z, z] : [z, [-1, y, 1], [1, y, 1], [3, 0, 0]]); },
        info: s => '这条路长 <b>' + fmt(2 * Math.hypot(2, s.y, 1) + 2) + '</b>' + (Math.abs(s.y) === 2 ? '（经过两个顶点）' : '（经过棱的中间）')
      },
      {
        sec: 'D 上机器人', title: '可见图算总账',
        why: ['考试要能一句话说出优缺点。', '和网格法对照着记最清楚。', '日常：最短的路往往贴着墙根，走着并不舒服｜工业现场：常先用它算下界，再挑一条更安全的路'],
        q: '可见图保证了什么、代价多大、何时失灵？',
        body: R`<table><tr><th>问题</th><th>回答</th></tr><tr><td>完备</td><td>是（平面多边形、地图已知）</td></tr><tr><td>最优</td><td>是，精确最短路</td></tr><tr><td>代价</td><td>朴素 \(O(n^3)\)，扫描 \(O(n^2\log n)\)</td></tr><tr><td>失败</td><td>三维、曲边、高维；路紧贴障碍</td></tr></table>和网格法比：没有分辨率问题，但必须有障碍的几何形状。`,
        bodyS: '优点：找到的是真正最短的路。缺点：这条路总是蹭着箱角走；而且只适合平地上、知道每个角在哪的情形。',
        one: '平面里精确最短，但贴着障碍，三维不适用。', next: '能不能反过来，让路尽量离障碍远？下一章：Voronoi 图。',
        mis: '可见图的路贴着障碍，所以不安全就是算错了——它解决的就是"最短"，安全要靠先长胖障碍。',
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          const R_ = graphOf(s, S, G), r = L.dijkstra(R_, true); obstacles(g);
          R_.pairs.forEach(e => { if (e.tan) edge(g, R_, e, { c: 'blue', w: 1.5, a: .6 }); });
          g.path(r.path, { c: 'green', w: 5 }); ends(g, S, G);
          const k = seg(t % 6, .3, 5) * r.len; let a = 0;
          for (let i = 1; i < r.path.length; i++) { const d = D(r.path[i - 1], r.path[i]); if (k <= a + d) { const u = (k - a) / d; g.circle(lerp(r.path[i - 1][0], r.path[i][0], u), lerp(r.path[i - 1][1], r.path[i][1], u), .18, { fill: 'green', fa: .9, c: 'white' }); break; } a += d; }
        },
        info: () => '最短路长 <b>' + fmt(L.dijkstra(L.vgraph(S, G, W), true).len) + '</b>'
      }
    ],
    quiz: [
      { q: '平面里有若干多边形障碍，点机器人求最短路。除起点终点外，路径的拐点在哪里？', o: ['某些障碍的顶点位置上', '障碍边上的任意一个点', '空地里离障碍远的位置', '两个障碍正中间的位置'], a: 0, e: '不在顶点上的弯都能再拉直缩短。' },
      { q: '下面哪一对点在可见图里不连边？', o: ['同一方形的两个相邻顶点', '两个没有遮挡的障碍顶点', '同一方形的两个对角顶点', '连线刚好擦过某一个角点'], a: 2, e: '对角连线穿过障碍内部。相邻顶点沿边相连、擦角都不穿进内部。' },
      { q: '判断边 uv 在顶点 v 处能否保留，看的是什么？', o: ['u 到终点是否变得更近', 'v 的两个邻点是否同侧', '这条边有没有经过起点', '这条边的长度是否够短'], a: 1, e: '两个邻点在直线 uv 同一侧，直线在 v 处只是擦过障碍。' },
      { q: '两个分开的凸多边形之间，分离线的特点是什么？', o: ['线段垂直于两障碍的连线', '线从两个障碍中心点穿过', '两个障碍分在线的两侧面', '两个障碍位于线的同一侧'], a: 2, e: '分离线像交叉套的皮带，一边一个；支撑线才是两个都在同侧。' },
      { q: '一个圆形机器人直接沿着原障碍的可见图路径走，会出什么问题？', o: ['图里的节点数量成倍增加', '路长会变得比直线还要短', '经过顶点时身体撞上障碍', '终点永远无法被搜索敲定'], a: 2, e: '路径让中心贴着顶点走，身体有半径。应先把障碍长胖再建图。' },
      { q: '可见图方法要能用，机器人需要事先知道什么？', o: ['起点视线内看得见的那些顶点', '全部障碍的顶点坐标与边', '各障碍的中心和外接圆半径', '整张地图的占用格子与分辨率'], a: 1, e: '节点和边都来自完整的几何地图，属于"环境完全已知"的规划。' }
    ],
    drills: [
      {
        en: R`Start (0,0), goal (10,0), one rectangular obstacle with corners (4,−3), (6,−3), (6,5), (4,5). Draw the visibility graph and find the shortest path and its length.`,
        q: '起点 (0,0)，终点 (10,0)，矩形障碍四角 (4,−3)、(6,−3)、(6,5)、(4,5)。画出可见图，求最短路和长度。',
        s: ['矩形 4 条边入图；对角线不连', '起点看得见 (4,−3)、(4,5)；终点看得见 (6,−3)、(6,5)；起终点之间被挡', '图共 8 条边', R`下方 \(5+2+5=12\)，上方约 14.8`],
        a: '最短路 (0,0)→(4,−3)→(6,−3)→(10,0)，长 12'
      },
      {
        en: R`A scene contains two triangles, a start and a goal. How many node pairs does the naive construction test? How many obstacle edges are compared per pair?`,
        q: '场景里有两个三角形、一个起点、一个终点。朴素建图要检查多少对节点？每对和几条障碍边比较？',
        s: ['节点 3+3+2 = 8', R`点对 \(8\cdot7/2=28\)`, '障碍边共 6 条'], a: '28 对，每对 6 条边'
      },
      {
        en: R`Two squares [0,2]×[0,2] and [4,6]×[0,2]. Draw all supporting and separating line segments between them and give their endpoints.`,
        q: '两个正方形 [0,2]×[0,2] 与 [4,6]×[0,2]。画出两者之间全部支撑线段和分离线段，写出端点。',
        s: ['支撑线两个障碍同侧', '分离线两个障碍异侧', '可以用端点连接，再检查同侧异侧'],
        a: '支撑：(2,2)–(4,2) 与 (2,0)–(4,0)；分离：(2,0)–(4,2)、(2,2)–(4,0)'
      },
      {
        en: R`In the box example (box x∈[−1,1], y∈[−2,2], height 1; start (−3,0,0), goal (3,0,0)), compute the length of the path over the top edges at y = 0.`,
        q: '长方体 x∈[−1,1]、y∈[−2,2]、高 1；起点 (−3,0,0)，终点 (3,0,0)。求在 y = 0 处翻过顶面的路长。',
        s: [R`上坡段 \(\sqrt{2^2+1^2}=\sqrt5\)`, '顶面段长 2，下坡段与上坡段相同'], a: R`\(2\sqrt5+2\approx6.47\)`
      }
    ],
    summary: [
      { t: '最短路', d: '折线，只在障碍顶点处拐弯（平面）', f: '' },
      { t: '可见图', d: '节点为顶点加起终点，可见点对连边', f: '' },
      { t: '切线边', d: '两端的两个邻点都在同侧才保留', f: '' },
      { t: '公切线', d: '两个凸障碍：2 条支撑、2 条分离', f: '' },
      { t: '代价', d: '朴素立方级，旋转扫描平方乘对数', f: 'O(n^2\\log n)' },
      { t: '限制', d: '完备且最优；三维和高维不适用', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 5 章 Roadmaps', t: '按索引查 visibility graph' },
      { b: 'lavalle', s: '第 6 章', t: '读多边形环境的最短路径路线图' }
    ]
  });
})();
