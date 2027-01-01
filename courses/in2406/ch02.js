/* IN2406 第 2 章：无信息搜索 */
(function () {
  const { clamp, seg, range } = LA, L = LIB_in2406, G = L.MAP, C = L.cols;
  const RB = L.search(G, 'S', 'G', { alg: 'bfs' }), RU = L.search(G, 'S', 'G', { alg: 'ucs' }), RD = L.search(G, 'S', 'G', { alg: 'dfs' }), RL = range(6, l => L.search(G, 'S', 'G', { alg: 'dls', limit: l })), RT = L.search(G, 'S', 'G', { alg: 'bfs', tree: true });
  const G2 = L.MAP2, B2 = L.search(G2, 'S', 'G', { alg: 'bfs' }), U2 = L.search(G2, 'S', 'G', { alg: 'ucs' }), D2 = L.search(G2, 'S', 'G', { alg: 'dfs' });
  const gv = n => n.g, edges = (a, b) => { const e = G.E.find(([p, q]) => (p === a && q === b) || (p === b && q === a)); return e ? e[2] : null; };

  /* 迭代加深：一棵深 3 的二叉树，目标 K */
  const TR = { pos: {}, dir: true, E: [] }; 'ABCDEFGHIJKLMNO'.split('').forEach((c, i, a) => { TR.pos[c] = [0, 0]; if (2 * i + 1 < 15) { TR.E.push([c, a[2 * i + 1], 1]); TR.E.push([c, a[2 * i + 2], 1]); } });
  const IDS = [], IDR = range(4, l => L.search(TR, 'A', 'K', { alg: 'dls', limit: l })); IDR.forEach((r, l) => { r.order.forEach((_, i) => IDS.push({ l, seen: r.order.slice(0, i + 1), all: 0 })); }); IDS.forEach((x, i) => { x.all = i + 1; });
  const big = L.big;
  const HB = 8640 * 10;

  /* 两间房两盏灯 */
  const LS = ['10', '00', '01', '11'], lamp = (g, x, y, on) => { g.dot(x, y, { r: 7, c: on ? 'yellow' : 'gray', ring: on ? 'orange' : 'gray' }); };
  const LP = [['L', '11'], ['L', '01'], ['R', '01'], ['R', '00']];

  RCI.chapter(2, {
    title: '无信息搜索', en: 'Uninformed Search',
    intro: { need: '第 1 章的"基于目标的智能体"。会用到乘方（如 4 的 3 次方 = 64），不需要编程基础。', goals: ['把一个文字问题写成搜索问题的五个部分', '分清状态和结点、树搜索和图搜索，知道 frontier 是什么', '对给定的图，用表格手算 BFS、UCS、DFS、DLS、IDS 的全过程', '说出五种算法是否完备、是否最优，写出时间和空间复杂度', '按问题的特点选一种合适的算法'] },
    steps: [
      {
        sec: 'A 问题', title: '把"怎么去"写成搜索问题',
        why: ['基于目标的智能体知道要去哪，却不知道该先迈哪一步。', '写成五个部分之后，不管是找路、拼图还是排程，都能用同一套算法。', '日常：地铁换乘、解魔方｜工业现场：仓库里的搬运车每接一单，都要先算一条路'],
        q: '有目标时，怎么一步步找到路？',
        body: R`一个<b>搜索问题</b>（search problem）由五部分组成：<ol><li><b>初始状态</b>：S（充电桩）</li><li><b>动作</b> \(\text{Actions}(s)\)：在 s 能做什么，如从 S 可去 A、B、D</li><li><b>转移模型</b> \(\text{Result}(s,a)\)：做完到哪</li><li><b>目标测试</b>：是不是 G（货架）</li><li><b>动作代价</b> \(c(s,a,s')\)：边上的秒数，都 ≥ 0</li></ol><b>解</b>是从初始状态到目标的动作序列；<b>最优解</b>是总代价（path cost）最小的解。点画面里相邻的站，自己走一条试试。`,
        bodyS: '你要从家去火车站，心里其实装着五样东西：<b>我在哪</b>、<b>这里能往哪走</b>、<b>走完到哪</b>、<b>怎样算到了</b>、<b>每段要多久</b>。写下来就是一道搜索题。<br>画面是仓库地图，S 是充电桩，G 是货架，线上的数是秒。先用手点相邻的站，自己走到 G，看看花了几秒；最快的走法是 18 秒，你能走出来吗？',
        one: '初始状态、动作、转移、目标测试、代价：五样齐了就能搜索。', next: '状态一共有多少个，由什么决定？',
        mis: '代价最小就是步数最少——S–B–E–G 只有 3 段，却要 21 秒；最快的 S–B–D–F–G 有 4 段，18 秒。',
        note: '本章假设环境是完全可观测、确定、离散、已知的单智能体环境，所以可以先想好整条路再闭眼执行。',
        scene: '2d', view: { x: [-1, 9], y: [-1.6, 5.4] }, drag: '点相邻的站往前走',
        knobs: [{ type: 'button', label: '重新出发', on(s) { s.p = ['S']; } }],
        init(s) { s.p = ['S']; },
        tap(g, s, [x, y]) { const cur = s.p[s.p.length - 1]; let b = null, d = .8; Object.keys(G.pos).forEach(n => { const q = G.pos[n], e = Math.hypot(q[0] - x, q[1] - y); if (e < d) { d = e; b = n; } }); if (b && cur !== 'G' && edges(cur, b) != null) s.p.push(b); },
        draw(g, s) {
          const cur = s.p[s.p.length - 1], nb = cur === 'G' ? [] : L.nbr(G, cur).map(x => x[0]); L.graph(g, G, { r: 24, path: s.p, node: n => Object.assign({ fs: 17 }, n === cur ? C.cur : s.p.includes(n) ? { fill: 'green', c: 'green', tc: 'white' } : nb.includes(n) ? C.front : {}) }); g.text(0, 2, '起点', { dy: 38, c: 'mut', bold: 1 }); g.text(8, 1.2, '目标', { dy: 38, c: 'mut', bold: 1 });
          const c = s.p.slice(1).reduce((a, n, i) => a + edges(s.p[i], n), 0); L.note(g, 4, -1.2, cur === 'G' ? `到了！用时 ${c} 秒${c === 18 ? '，这就是最优解' : '，最优是 18 秒'}` : `已走 ${s.p.join('–')}，用时 ${c} 秒`, { c: cur === 'G' ? 'green' : 'ink', fs: 16 });
        }
      },
      {
        sec: 'A 问题', title: '状态空间有多大',
        g: { q: '一层楼有 10 个房间，每间一盏灯；巡检机器人在某个房间里，任务是把灯全关掉。一共有多少个状态？', o: ['100 个', '102 400 个', '10 240 个'], a: 2, why: R`机器人的位置有 10 种，每盏灯亮或灭，10 盏灯有 \(2^{10}=1024\) 种组合，相乘得 \(10\times1024=10\,240\)。` },
        q: '状态一共有多少个，由什么决定？',
        body: R`<b>状态</b>（state）要包含做决定所需的全部信息，又不多带没用的细节，这叫<b>抽象</b>（abstraction）。这里需要"机器人在哪"和"每盏灯亮不亮"，不需要墙的颜色。<br>各部分的取值数<b>相乘</b>就是状态数：\[n\cdot 2^{n}\]<b>状态空间图</b>（state space）把每个状态画成一个点，动作画成箭头。画面是 n=2 的全部 8 个状态，绿色是从"都亮、在左屋"到"全灭"的最短路。`,
        bodyS: '给房子拍照：每张不一样的照片就是一个状态。两间房、两盏灯，照片只有 8 种，全贴在墙上也不多。<br>可是房间一多，照片数量就<b>成倍地翻</b>：每加一盏灯，照片直接翻一倍。20 个房间有两千多万张。所以没人把所有照片都洗出来，算法只<b>走到哪、洗到哪</b>，这就是搜索的意义。',
        one: '状态数是各部分取值数的乘积，很快就会爆炸。', next: '图太大画不完，怎样边走边找？',
        ex: { q: '4 个房间，每间灯有"灭、暗、亮"三档，机器人在其中一间。有多少状态？', s: [R`位置：4 种`, R`灯：\(3^4=81\) 种`, R`相乘：\(4\times81\)`], a: '324 个状态' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'n', label: '房间数 n', min: 1, max: 20, step: 1, val: 2 }],
        draw(g, s, t) {
          const X = i => 1.35 + i * 2.43, Y = { L: 5.9, R: 3.2 }, k = Math.floor(t * .8) % 5, on = (r, l) => LP.findIndex(([a, b]) => a === r && b === l);
          const ed = (x1, y1, x2, y2, hot, lab, dx, dy) => { g.line(x1, y1, x2, y2, { c: hot ? 'green' : 'gray', w: hot ? 5 : 2 }); if (lab) g.text((x1 + x2) / 2, (y1 + y2) / 2, lab, { fs: 12, c: hot ? 'green' : 'mut', dx, dy }); };
          range(4, i => ed(X(i), Y.L - .6, X(i), Y.R + .6, i === 2, '换屋', 20, 0)); ed(X(0) + .8, Y.L, X(1) - .8, Y.L, false, '开关左灯', 0, -12); ed(X(2) + .8, Y.L, X(3) - .8, Y.L, true, '开关左灯', 0, -12); ed(X(1) + .8, Y.R, X(2) - .8, Y.R, true, '开关右灯', 0, 14); g.curve([X(0), Y.R - .6], [X(0) + .6, 1.6], [X(3) - .6, 1.6], [X(3), Y.R - .6], { c: 'gray', w: 2 }); g.text(5, 1.78, '开关右灯', { fs: 12, c: 'mut' });
          ['L', 'R'].forEach(r => LS.forEach((l, i) => { const x = X(i), y = Y[r], q = on(r, l), act = q >= 0 && q <= k; g.rect(x - .8, y - .6, 1.6, 1.2, { fill: act ? 'green' : 'panel', fa: act ? .22 : 1, c: act ? 'green' : 'line', w: act ? 3 : 2, r: 8 }); g.line(x, y - .6, x, y + .6, { c: 'line', w: 2 }); lamp(g, x - .4, y + .36, l[0] === '1'); lamp(g, x + .4, y + .36, l[1] === '1'); L.bot(g, x + (r === 'L' ? -.4 : .4), y - .56, .85); }));
          g.text(X(3), Y.L + .6, '起点', { dy: -12, bold: 1, c: 'orange' }); g.text(X(1), Y.R - .6, '目标：全灭', { dy: 14, bold: 1, c: 'green' }); g.text(X(1), Y.L + .6, '也算目标', { dy: -12, c: 'green', fs: 12.5 });
          if (!s.locked) L.note(g, 5, .7, `n = ${s.n}：${s.n} × 2${L.sup(s.n)} = ${big(s.n * 2 ** s.n)} 个状态`, { fs: 17, c: 'purple' });
        }
      },
      {
        sec: 'A 问题', title: '搜索树：边走边画',
        q: '图太大画不完，怎样边走边找？',
        body: '从初始状态开始画一棵<b>搜索树</b>（search tree）。<br>• <b>结点</b>（node）记录：状态、父结点、走到这里的代价 g、深度。<br>• <b>扩展</b>（expand）：取出一个结点，试它的所有动作，生成子结点。<br>• <b>frontier</b>（边缘，也叫 fringe）：已经生成、还没扩展的结点。<br>所有算法都是同一个循环：<b>从 frontier 取一个 → 是目标就停 → 扩展它，子结点放回 frontier</b>。算法之间只差"先取哪个"。',
        bodyS: '走迷宫时，你手里有一叠便条，每张写着一个"看见了但还没去过的路口"。每次抽一张，走过去，把新看见的路口写成新便条放回去。这叠便条就是 <b>frontier</b>。<br>下方是边走边长的树。注意<b class="no">红色</b>结点：从 S 走到 A，又从 A 走回 S，树上就多了一个 S。状态只有一个 S，树上的结点却可以有很多个。',
        one: 'frontier 是待办清单；算法之间只差先取哪一个。', next: '红色的重复结点会浪费多少力气？',
        mis: '状态和结点是一回事——状态是地图上的地点；结点是"一种走到那里的方式"，同一地点可以对应很多结点。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) { const k = L.k(s, t, 6, 1.3); L.drawSearch(g, RT, k, { mt: '地图（状态）', tt: '搜索树（结点）：红色 = 状态以前出现过', tr: 11, mark: (n, f, N) => N.slice(0, n.id).some(m => m.s === n.s) ? { fill: 'red', c: 'red', tc: 'white' } : null }); }
      },
      {
        sec: 'A 问题', title: '树搜索和图搜索',
        g: { q: '在一张无边的方格地图上，每步可以走上下左右。走 10 步的所有走法有多少种？10 步以内能到的格子又有多少个？', o: ['走法约 100 万，格子 221 个', '走法和格子都约 100 万，几乎不重复', '走法约 1 万种，格子约 40 个'], a: 0, why: R`走法是 \(4^{10}=1\,048\,576\)。10 步以内能到的格子只有 \(2d^2+2d+1=221\) 个。树搜索会把同一个格子算上几千遍。` },
        q: '重复的结点会浪费多少力气？',
        body: R`<b>树搜索</b>（tree-like search）不管重复；<b>图搜索</b>（graph search）用一张表记下到过的状态（reached / explored）。生成子结点时：<ul><li>状态没见过 → 加入 frontier</li><li>已在 frontier，且新路更便宜 → <b>更新</b>成新路</li><li>否则 → 跳过</li></ul>代价是要<b>记住所有到过的状态</b>。本课的手算都用图搜索，只有深度优先（DFS）、深度受限（DLS）、迭代加深（IDS）这三种用树搜索加"不回到自己路径上的状态"。`,
        bodyS: '逛一座陌生城市，不做记号的人会在同几条街上打转；聪明的人每到一个路口就用粉笔画个圈，看见圈就不再进去。<br>画面左边是能到的格子，拖大步数，它慢慢变成一个大菱形；右边两根柱子，一根是"不做记号要走的次数"，一根是"做记号要走的次数"。步数一多，红柱代表的次数会比绿柱大<b>几千倍</b>（柱高是按 10 的几次方缩过的，看起来没差那么多）。',
        one: '记住到过的状态，能把几百万次尝试压到几百次。', next: '工具齐了。最朴素的想法：先查近的，再查远的。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'd', label: '步数 d', min: 1, max: 10, step: 1, val: 4 }],
        draw(g, s) {
          const d = s.locked ? 1 : s.d, p = g.panel(0, 0, .58, 1, { title: `走 ${d} 步以内能到的格子`, x: [-10.5, 10.5], y: [-10.5, 10.5], free: false }); for (let i = -10; i <= 10; i++) for (let j = -10; j <= 10; j++) { const m = Math.abs(i) + Math.abs(j); p.rect(i - .46, j - .46, .92, .92, { fill: m <= d ? 'green' : 'panel', fa: m <= d ? .75 - .5 * m / (d + 1) : 1, c: 'line', w: .8, r: 1 }); } p.dot(0, 0, { r: 7, c: 'orange' });
          const q = g.panel(.6, 0, 1, 1, { title: '数量（柱高按 10 的几次方）', x: [0, 4], y: [0, 8] }), a = 4 ** d, b = 2 * d * d + 2 * d + 1; q.bars(.5, 1.2, 3, 5, [Math.log10(a), Math.log10(b)], { max: 6.1, c: ['red', 'green'] }); q.text(1.25, .8, '走法 4ᵈ', { bold: 1, c: 'red', fs: 13 }); q.text(2.75, .8, '不同格子', { bold: 1, c: 'green', fs: 13 }); q.text(1.25, 1.2 + 5 * Math.log10(a) / 6.1, big(a), { bold: 1, dy: -12, fs: 16, c: 'red' }); q.text(2.75, 1.2 + 5 * Math.log10(b) / 6.1, big(b), { bold: 1, dy: -12, fs: 16, c: 'green' });
        }
      },
      {
        sec: 'B 广度', title: '广度优先：一圈一圈往外',
        q: '最朴素的想法：先查近的，再查远的。',
        body: '<b>广度优先搜索</b>（breadth-first search, BFS）：总是扩展 frontier 里<b>最浅</b>的结点。实现：<b>先进先出队列</b>（FIFO），从左边取，新的放右边。<br>一个小优化：<b>生成</b>子结点时就做目标测试，不必等到取出。<br><b>手算约定</b>（本课通用）：子结点按字母序生成；优先级相同时，字母靠前的先取。考试时按题目写明的约定来。<br>结果 S–B–E–G：边数最少（3 段），但代价 21，不是最便宜的。',
        bodyS: '往池塘里丢一颗石子，水波一圈一圈往外扩：先碰到 1 步远的，再碰到 2 步远的。目标在第几圈，水波就扩到第几圈。<br>画面右上是排队的人，<b>先来的先服务</b>：从左边取走一个，新来的站到最右边。所以第一圈的 A、B、D 全处理完，才轮到第二圈的 C、E、F。',
        one: 'BFS 用先进先出队列，找到边数最少的路。', next: '水波每扩一圈，要记的东西会多多少？',
        ex: { q: '对画面里的地图，从 S 到 G 用 BFS（图搜索，生成时测试目标），列出全过程。', s: ['每行写：取出谁、之后 frontier 里剩谁。', L.trTable(RB)], a: '路径 S–B–E–G，3 段，代价 4 + 6 + 11 = 21。扩展顺序 S、A、B、D、C、E。' },
        mis: 'BFS 找到的就是最便宜的路——只有每条边代价相同时才成立。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()], draw(g, s, t) { L.drawSearch(g, RB, L.k(s, t, RB.tr.length, 1.3), { qt: 'frontier（先进先出）：左边先走' }); }
      },
      {
        sec: 'B 广度', title: 'BFS 的账单：内存先爆',
        q: '水波每扩一圈，要记的东西会多多少？',
        body: R`设每个结点有 \(b\) 个子结点（<b>分支因子</b>，branching factor），最浅的目标在深度 \(d\)。最坏要生成\[1+b+b^2+\dots+b^d=O(b^d)\]个结点，而且<b>全部要留在内存里</b>。时间、空间都是 \(O(b^d)\)。<br><b>完备</b>（complete，有解就一定找得到）：b 有限时成立。<b>最优</b>（optimal）：每步代价相同时成立。<br>画面按"每秒处理 100 万个结点、每个占 1 KB"换算，拖动看哪个先撑不住。`,
        bodyS: '传八卦：第 1 天你告诉 4 个人，他们每人第 2 天再告诉 4 个……第 10 天就有一百多万人知道。<br>BFS 就是要<b>记住每一个听过八卦的人</b>。画面里每一层的柱子都比前面所有层加起来还高，所以总量几乎全在最后一层。时间慢还能等一等，<b>内存装不下就直接停了</b>，这是 BFS 真正的软肋。',
        one: R`时间和空间都是 \(O(b^d)\)，先撑不住的是内存。`, next: '边的代价不一样时，怎么保证找到最便宜的？',
        ex: { q: 'b = 4，目标在深度 6。BFS 最坏生成多少结点？每个 1 KB 要多少内存？', s: [R`\(1+4+16+64+256+1024+4096\)`, R`也可以用公式 \(\frac{b^{d+1}-1}{b-1}=\frac{4^7-1}{3}=\frac{16383}{3}\)`, '乘以 1 KB'], a: '5461 个结点，约 5.5 MB。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'b', label: '分支因子 b', min: 2, max: 10, step: 1, val: 4 }, { k: 'd', label: '目标深度 d', min: 1, max: 12, step: 1, val: 6 }],
        draw(g, s, t) {
          const N = range(s.d + 1, i => s.b ** i), tot = LA.sum(N), k = seg(t, 0, 1.5); g.text(5, 7.6, '每一层的结点数（按真实比例）', { bold: 1, fs: 16 }); g.bars(.8, 3.6, 8.4, 3.2, N.map(v => v * k), { max: Math.max(...N), c: i => i === s.d ? 'red' : 'blue', labels: N.map((_, i) => (s.d > 8 ? '' : '第') + i + (s.d > 8 ? '' : '层')) }); g.text(.8 + 8.4 * (s.d + .5) / (s.d + 1), 6.8, big(N[s.d]), { bold: 1, c: 'red', dy: -10 });
          const mem = tot, tm = tot / 1e6, fm = mem < 1e3 ? L.n(mem, 0) + ' KB' : mem < 1e6 ? L.n(mem / 1e3, 1) + ' MB' : mem < 1e9 ? L.n(mem / 1e6, 1) + ' GB' : L.n(mem / 1e9, 1) + ' TB', ft = tm < 1 ? L.n(tm * 1000, tm < .001 ? 3 : 1) + ' 毫秒' : tm < 60 ? L.n(tm, 1) + ' 秒' : tm < 3600 ? L.n(tm / 60, 1) + ' 分钟' : tm < HB ? L.n(tm / 3600, 1) + ' 小时' : L.n(tm / HB, 1) + ' 天', bad = mem > 32e6;
          g.table(1.2, 2.7, [['结点总数', '时间', '内存'], [big(tot), ft, fm]], { cw: [3, 2.3, 2.3], rh: .75, head: 1, fs: 17, hl: (i, j) => i === 1 && j === 2 ? (bad ? 'red' : 'green') : null }); L.note(g, 5, .6, bad ? '内存超过 32 GB，普通电脑装不下' : '普通电脑（32 GB）还装得下', { c: bad ? 'red' : 'green' });
        }
      },
      {
        sec: 'B 广度', title: '一致代价搜索：按已花代价排队',
        g: { q: '一致代价搜索（UCS）扩展 E 时发现了 G，这时 G 的代价是 4 + 6 + 11 = 21。能马上停下来说"找到了"吗？', o: ['能，到 G 的路只有这一条', '不能，还有更便宜的结点没展开', '不能，要按字母顺序轮到 G 才行'], a: 1, why: 'frontier 里还有 A(11) 和 F(13)，都比 21 便宜，它们可能带来更便宜的 G。后来果然从 F 走出 18。必须等 G 自己被<b>取出</b>，才能确定没有更便宜的。' },
        q: '边的代价不一样时，怎么保证找到最便宜的？',
        body: R`<b>一致代价搜索</b>（uniform-cost search, UCS，也就是 Dijkstra 算法）：总是取出<b>路径代价 g(n) 最小</b>的结点，用优先队列实现。两处和 BFS 不同：<ul><li>目标测试在<b>取出时</b>做，不在生成时做</li><li>找到更便宜的路就<b>更新</b> frontier 里的旧结点（树上变淡的那个）</li></ul>每步代价都 ≥ ε > 0 时，UCS 完备且最优。时间、空间：\(O(b^{1+\lfloor C^*/\varepsilon\rfloor})\)，\(C^*\) 是最优代价。`,
        bodyS: '水从 S 点慢慢漫开，漫过一条路要花的秒数就是边上的数。水先漫到哪，就先处理哪。<b>水第一次碰到 G 的时刻，就是最短时间</b>。<br>看 E 被处理时：G 登记了"21 秒后到"，但 F 那边的水 13 秒就到了，再过 5 秒到 G，变成 18。所以<b>登记不算到，水真的漫到才算</b>。旧的 21 被划掉，换成 18。',
        one: 'UCS 按 g 从小到大取；目标被取出时才算找到。', next: 'BFS 和 UCS 都要记住一大片。有没有省内存的办法？',
        hard: R`为什么最优？假设 UCS 取出 G 时代价为 \(g\)，而真正的最优路代价 \(C^*<g\)。最优路上总有一个结点 \(n\) 还在 frontier 里（起点已扩展，目标还没取出，中间必有交界）。因为边的代价不为负，\(g(n)\le C^*<g\)。可 UCS 每次取最小的，应当先取 \(n\)，矛盾。所以取出 G 时一定有 \(g=C^*\)。`,
        ex: { q: '对地图用 UCS，写出每一步的 frontier（括号里是 g），并注明哪里发生了更新。', s: ['取最小的 g；新路更便宜就更新。', L.trTable(RU, { val: gv }), '第 2 步：D 从 10 更新成 4+5 = 9。第 6 步：G 从 21 更新成 13+5 = 18。'], a: '最优路径 S–B–D–F–G，代价 18。扩展顺序 S、B、D、E、A、F、C，然后取出 G。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()], draw(g, s, t) { L.drawSearch(g, RU, s.locked ? 4 : L.k(s, t, RU.tr.length, 1.3), { val: gv, vn: 'g=', qt: 'frontier：按 g 从小到大排' }); }
      },
      {
        sec: 'C 深度', title: '深度优先：一条道走到底',
        q: '有没有省内存的办法？',
        body: R`<b>深度优先搜索</b>（depth-first search, DFS）：总是扩展 frontier 里<b>最深</b>的结点，用<b>后进先出</b>的栈（LIFO）。走不通就退回来。<br>好处：只要记住当前这条路和路旁没走的兄弟，空间 \(O(bm)\)，\(m\) 是最大深度。<br>坏处：<b>不最优</b>；树很深或无限深时可能一去不回，所以<b>不完备</b>；时间 \(O(b^m)\)，m 可能比 d 大得多。<br>画面里它走了 S–A–C–F–D–B–E–G，代价 45，最优的才 18。`,
        bodyS: '走迷宫的老办法：手一直摸着墙走，能往前就往前，碰壁才退一步换条路。你只要记得<b>自己脚下这一条路</b>，脑子不累。<br>但运气不好会绕很远：画面里它到了 F，G 就在旁边，它却按字母先去了 D，绕了一大圈才到 G。最坏的情况是走进一条<b>没有尽头</b>的通道，再也回不来。',
        one: R`DFS 省内存 \(O(bm)\)，但不保证最优，也可能一去不回。`, next: '怕一去不回，那给它拴根绳子行不行？',
        ex: { q: '对地图用 DFS（不回到自己路径上的状态），写出每一步的栈。最左是栈顶。', s: ['子结点按字母序，字母小的放在栈顶。', L.trTable(RD)], a: '路径 S–A–C–F–D–B–E–G，代价 11+4+4+4+5+6+11 = 45。' },
        mis: 'DFS 和 BFS 的差别在代码结构——其实只差一处：frontier 是栈还是队列。',
        note: '"不回到自己路径上"只查当前这条路，不需要额外的大表，所以内存仍然省。有限的状态空间里加上这个检查，DFS 就是完备的。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()], draw(g, s, t) { L.drawSearch(g, RD, L.k(s, t, RD.tr.length, 1.2), { qt: 'frontier（后进先出）：左边是栈顶' }); }
      },
      {
        sec: 'C 深度', title: '深度受限：拴一根绳子',
        g: { q: '地图上最浅的目标在深度 3（S–B–E–G）。把深度界限设成 2，深度受限搜索会返回什么？', o: ['返回走到界限处的路径 S–B–E', '"无解"（failure）：地图上没有目标', '"被截断"（cutoff）：更深处还没查过'], a: 2, why: '界限 2 以内确实没有 G，但有些结点是因为到了界限才没展开的。所以它不能说"无解"，只能说"绳子不够长"。' },
        q: '给 DFS 拴根绳子行不行？',
        body: R`<b>深度受限搜索</b>（depth-limited search, DLS）：DFS，但深度等于界限 \(\ell\) 的结点不再扩展。返回三种结果之一：<ul><li><b>解</b></li><li><b>failure</b>：全部查完，确实没有</li><li><b>cutoff</b>：界限内没有，更深处可能有</li></ul>时间 \(O(b^{\ell})\)，空间 \(O(b\ell)\)。\(\ell<d\) 时找不到（不完备），\(\ell>d\) 时可能先碰到更差的解（不最优）。拖动界限：ℓ=3 得 21，ℓ=4 反而得 24。`,
        bodyS: '给探洞的人腰上拴一根绳：绳子 2 米，就只能探 2 米深。找不到出口时，他要说清楚是哪一种：<b>"洞到头了，没有出口"</b>，还是<b>"绳子不够长，前面还有路"</b>。<br>绳子太短够不着；太长又会先钻进错的岔路，找到一个更远的出口。画面里拖动绳长，看这两种毛病怎样出现。',
        one: '界限太小找不到，太大找到的可能不好；cutoff 不等于无解。', next: '不知道绳子该多长，怎么办？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'l', label: '界限 ℓ', min: 0, max: 5, step: 1, val: 2, on: (v, s) => L.reset(s) }, L.nav()],
        draw(g, s, t) { const R = RL[s.locked ? 2 : s.l]; L.drawSearch(g, R, s.locked ? 0 : L.k(s, t, R.tr.length, .8), { qt: '栈：左边是栈顶', tt: `搜索树（界限 ℓ = ${s.locked ? 2 : s.l}）`, tr: 13 }); },
        info: s => { const R = RL[s.l]; return `ℓ = ${s.l} 的结果：<b>${R.path ? R.path.join('–') + '，代价 ' + R.cost : 'cutoff（被截断）'}</b>`; }
      },
      {
        sec: 'C 深度', title: '迭代加深：绳子一次放长一点',
        g: { q: 'b = 10、目标在深度 5。从 0 开始每次把界限加 1，全部重来。总共生成的结点会比 BFS 多多少？', o: ['多好几倍，浅层总在重复', '只多 11% 左右', '正好多 5 倍'], a: 1, why: R`最底层的 \(10^5\) 个只生成一次，它占了绝大多数；重复的都是上面几层，数量少。算下来 123 456 对 111 111，多约 11%。` },
        q: '不知道绳子该多长，怎么办？',
        body: R`<b>迭代加深搜索</b>（iterative deepening search, IDS）：依次用 \(\ell=0,1,2,\dots\) 跑 DLS，直到找到解。它把两家的好处合在一起：<ul><li>像 BFS：完备；每步代价相同时最优</li><li>像 DFS：空间只要 \(O(bd)\)</li></ul>第 i 层的结点被生成 \(d+1-i\) 次：\[N_{\text{IDS}}=(d+1)\cdot1+d\,b+(d-1)b^2+\dots+1\cdot b^d\]时间仍是 \(O(b^d)\)。状态空间大、解的深度未知时，它是首选的无信息搜索。`,
        bodyS: '丢了钥匙，先把门口找一遍；没有，就把门口加客厅找一遍；还没有，再加上院子。听起来啰嗦，每次都从门口重来。可是<b>院子比门口大得多</b>，重复找门口那点工夫，根本不算什么。<br>画面里一棵树反复被扫：第 1 轮只看 A，第 2 轮看到第二层……右边的数字是累计看了几个。树越"胖"，重复的部分占比越小。',
        one: 'IDS：BFS 的完备与最优 + DFS 的省内存。', next: '五种算法都见过了，考场上怎么选？',
        ex: { q: 'b = 3，d = 4，目标是最底层最右边那个。分别算 BFS 和 IDS 最坏生成的结点数。', s: ['BFS：1 + 3 + 9 + 27 + 81 = 121', 'IDS：5×1 + 4×3 + 3×9 + 2×27 + 1×81', '= 5 + 12 + 27 + 54 + 81'], a: 'BFS 121，IDS 179，是 1.48 倍。b 越大，这个比值越接近 1。' },
        mis: '从头重来，说明 IDS 比 BFS 慢一个量级——两者都是 \\(O(b^d)\\)，只差一个不大的常数倍。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) {
          const k = s.locked ? 0 : L.k(s, t, IDS.length, .5), f = IDS[k], R = IDR[f.l], pos = {}; 'ABCDEFGHIJKLMNO'.split('').forEach((c, i) => { const d = Math.floor(Math.log2(i + 1)), j = i + 1 - 2 ** d; pos[c] = [(j + .5) * 10 / 2 ** d, 6.4 - d * 1.35]; });
          const last = f.seen[f.seen.length - 1], pth = k === IDS.length - 1 ? R.path : []; TR.E.forEach(([a, b]) => { const on = f.seen.includes(b), h = pth.includes(a) && pth.includes(b); g.edge(...pos[a], ...pos[b], { r: 18, arrow: false, c: h ? 'green' : on ? 'blue' : 'line', w: h ? 5 : on ? 2.5 : 1.5 }); });
          Object.keys(pos).forEach(n => { const d = Math.floor(Math.log2('ABCDEFGHIJKLMNO'.indexOf(n) + 1)), o = pth.includes(n) ? C.path : n === last ? C.cur : f.seen.includes(n) ? C.front : d > f.l ? { a: .35 } : {}; g.node(...pos[n], n, Object.assign({ r: 18 }, o, n === 'K' && !pth.length ? { c: 'green', w: 3 } : {})); }); g.text(...pos.K, '目标', { c: 'green', bold: 1, dy: 32, fs: 13 });
          const ly = 6.4 - f.l * 1.35 - .55; g.line(.1, ly, 9.9, ly, { c: 'red', dash: true, w: 2 }); g.text(9.9, ly, `界限 ℓ=${f.l}`, { c: 'red', bold: 1, align: 'right', dy: g.narrow ? 11 : -11 }); g.text(5, 7.55, `第 ${f.l + 1} 轮：界限 ${f.l}`, { bold: 1, fs: 18, c: 'purple' });
          const cnt = IDR.map((r, i) => i < f.l ? r.order.length : i === f.l ? f.seen.length : 0); L.row(g, 3, 1.35, cnt.map((c, i) => ({ t: String(c), sub: 'ℓ=' + i, c: i === f.l ? 'orange' : null })), { w: 1, h: .85, title: '每轮看了几个' }); g.text(7.5, .92, `累计 ${f.all}`, { bold: 1, fs: 17, align: 'left', c: 'purple' });
        }
      },
      {
        sec: 'D 比较', title: '五种算法排在一起',
        q: '考场上怎么选？',
        body: R`<b>完备</b>：有解必能找到。<b>最优</b>：找到的代价最小。\(b\) 分支因子，\(d\) 最浅解的深度，\(m\) 最大深度，\(\ell\) 界限，\(C^*\) 最优代价，\(\varepsilon\) 最小的一步代价。<br>表里的"是"带条件：<ul><li>① b 有限</li><li>② 每步代价 ≥ ε > 0</li><li>③ 每步代价都相同</li><li>④ 在有限状态空间里做查重时才完备</li></ul>点选一种场景，看哪一列合适、为什么。`,
        bodyS: '选交通工具一样，看你最缺什么：<br>• 每段路一样长，地方不大：<b>BFS</b>，简单可靠。<br>• 每段路长短不一，要最省的：<b>UCS</b>。<br>• 背包很小（内存少），出口到处都是：<b>DFS</b>。<br>• 背包小，又不知道出口多远：<b>IDS</b>。<br>没有样样都好的工具。点选场景，看表里哪一列亮起来。',
        one: '代价相同用 BFS 或 IDS，代价不同用 UCS，内存紧用 IDS。', next: '这些算法都不知道目标在哪个方向。如果有人能估一估"还剩多远"呢？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'c', label: '场景', opts: [[1, '每步同价，空间小'], [2, '每段代价不同'], [5, '同价，很大，深度未知'], [3, '解很多，内存很小']], val: 5 }],
        draw(g, s) {
          g.text(5, 7.5, '无信息搜索比较表', { bold: 1, fs: 18 }); const T = [['', 'BFS', 'UCS', 'DFS', 'DLS', 'IDS'], ['frontier', '队列', '按 g 排序', '栈', '栈，限深 ℓ', '栈，ℓ 递增'], ['完备吗', '是 ①', '是 ①②', '否 ④', 'ℓ<d 时否', '是 ①'], ['最优吗', '是 ③', '是 ②', '否', '否', '是 ③'], ['时间', 'O(b^d)', '见正文', 'O(b^m)', 'O(b^{ℓ})', 'O(b^d)'], ['空间', 'O(b^d)', '见正文', 'O(b·m)', 'O(b·ℓ)', 'O(b·d)']];
          T[4][2] = T[5][2] = 'O(b^{1+C*/ε})'; g.table(.1, 7, T, { cw: [1.3, 1.5, 2, 1.55, 1.85, 1.6], rh: .8, head: 1, fs: 14.5, hl: (i, j) => j === s.c ? 'purple' : i === 2 || i === 3 ? (T[i][j][0] === '是' ? 'green' : j ? 'red' : null) : null });
          L.note(g, 5, 1.35, { 1: 'BFS：每步同价时最优，空间小就不怕占内存', 2: 'UCS：按 g 取，代价不同也保证最优', 5: 'IDS：完备、同价时最优，内存只要 O(b·d)', 3: 'DFS：到处是解，走到底很快碰上，内存最省' }[s.c], { fs: 15.5, c: 'purple' });
        }
      }
    ],
    quiz: [
      { q: 'BFS、UCS、DFS 的主循环几乎一样，本质差别在哪？', o: ['目标测试所检查的条件', '取结点的先后顺序', '用的转移模型不同', '能否处理有环的图'], a: 1, e: '取最浅的（队列）、取 g 最小的（优先队列）、取最深的（栈）。其余步骤相同。' },
      { q: 'UCS 刚把目标 G 放进 frontier，g(G) = 21，frontier 里还有 F(13)。下一步？', o: ['停止，返回代价 21', '停止，返回代价 13', '重新从起点开始', '继续搜索，先扩展 F'], a: 3, e: 'G 要等到被取出才算找到。F 只有 13，可能带来更便宜的 G。' },
      { q: '状态空间很大，每步代价相同，不知道解有多深，内存有限。首选？', o: ['迭代加深搜索', '广度优先搜索', '深度优先搜索', '一致代价搜索'], a: 0, e: R`IDS 完备，同价时最优，空间只要 \(O(bd)\)。BFS 会先耗尽内存，DFS 不完备也不最优。` },
      { q: '深度受限搜索返回 cutoff，说明什么？', o: ['整个状态空间里根本没有解', '内存耗尽，搜索被迫中止', '界限内没找到，深处可能还有', '找到了解，但它的代价不是最小的'], a: 2, e: 'failure 才表示查遍了也没有。cutoff 说明有结点因为到了界限没展开，结论未定。' },
      { q: '哪种情况下 BFS 一定找到代价最小的解？', o: ['状态空间是有限大的', '每步代价都相同', '目标只有一个', '使用图搜索'], a: 1, e: 'BFS 找到的是边数最少的解。每条边同价时，边数最少才等于代价最小。' },
      { q: R`一棵 \(b=2\) 的树，解在深度 10。DFS 比 BFS 省内存，因为 DFS 只需要存？`, o: ['到目前为止所有已经扩展过的结点', '最深那一层里全部生成出来的结点', '每一层里大约一半数量的结点', '当前路径和沿途没走的兄弟结点'], a: 3, e: R`每层最多留 \(b\) 个，共 \(O(bm)\)。BFS 要存整整一层，是 \(O(b^d)\)。` }
    ],
    drills: [
      { q: '无向图，边的代价：S–A 2，S–B 6，A–B 3，A–C 7，B–C 3，B–D 5，C–G 4，D–G 1。从 S 到 G，图搜索，平局按字母序。用 <b>UCS</b> 写出每一步的 frontier，给出路径和代价。', en: R`Undirected graph with edge costs: S–A 2, S–B 6, A–B 3, A–C 7, B–C 3, B–D 5, C–G 4, D–G 1. Search from S to G using graph search, breaking ties alphabetically. Using <b>UCS</b>, write down the frontier at every step, and give the path and its cost.`, s: ['S 出发：A(2)，B(6)。取 A。', 'A 扩展：B 有更便宜的路 2+3 = 5，更新；C 是 2+7 = 9。', L.trTable(U2, { val: gv }), '注意第 5 步：D 被扩展后，G 从 12 更新成 11。第 4 步看到 G(12) 时不能停。'], a: '路径 S–A–B–D–G，代价 11。扩展顺序 S、A、B、C、D，然后取出 G。' },
      { q: '同一张图，用 <b>BFS</b>（生成时测试目标）和 <b>DFS</b>（取出时测试目标，不回到自己路径上的状态）各走一遍，写出路径和代价。', en: R`On the same graph, run <b>BFS</b> (goal test at generation) and <b>DFS</b> (goal test at expansion, never returning to a state on the current path). Give the path and cost for each.`, s: ['BFS：', L.trTable(B2), 'DFS（左边是栈顶）：', L.trTable(D2)], a: 'BFS：S–A–C–G，代价 13。DFS：S–A–B–C–G，代价 12。两者都不是最优的 11；DFS 这次更便宜只是碰巧。' },
      { q: '一棵搜索树 b = 4，解在深度 3 的最后一个。写出 BFS 和 IDS 最坏生成的结点数。', en: R`A search tree has b = 4 and the solution is the last node at depth 3. Give the worst-case number of nodes generated by BFS and by IDS.`, s: [R`BFS：\(1+4+16+64=85\)`, R`IDS：第 0 层 4 次，第 1 层 3 次，第 2 层 2 次，第 3 层 1 次`, R`\(4\times1+3\times4+2\times16+1\times64=4+12+32+64\)`], a: 'BFS 85，IDS 112（约 1.32 倍）。' },
      { q: '一台搬运机器人在左屋，左屋有 2 个相同的箱子，要全部搬到右屋。它每次最多搬 1 个，每次过门代价 1。写出搜索问题的五个部分、状态数和最优代价。', en: R`A transport robot is in the left room, which contains 2 identical boxes; all of them must be moved to the right room. It carries at most 1 box at a time, and each pass through the door costs 1. State the five components of the search problem, the number of states and the optimal cost.`, s: ['状态：（机器人在左还是右，左屋剩几个箱子）。箱子相同，只记个数，这就是抽象。', '状态数：2 × 3 = 6', '初始状态 (左, 2)；目标：(任意, 0)', '动作：空手过门；带一个箱子过门（所在屋里要有箱子）', '转移：位置换边；带箱子时，从左到右 → 数量减 1，从右到左 → 加 1。每次代价 1', '最短：搬过去 (右,1)，空手回来 (左,1)，再搬过去 (右,0)'], a: '6 个状态，最优代价 3。' }
    ],
    summary: [
      { t: '搜索问题', d: '初始状态、动作、转移、目标测试、代价' },
      { t: 'frontier', d: '已生成未扩展的结点；算法只差先取哪个' },
      { t: 'BFS', d: '队列，最浅先行；同价时最优，内存大', f: R`O(b^{d})` },
      { t: 'UCS', d: '按 g 取，取出目标才停；最优', f: R`g(n)=g(\text{父})+c` },
      { t: 'DFS / DLS', d: '栈，省内存；不保证最优', f: R`\text{空间 }O(bm)` },
      { t: 'IDS', d: '界限每轮加 1，两家好处都要', f: R`\text{时间 }O(b^d),\ \text{空间 }O(bd)` }
    ],
    read: [ { b: 'aima', s: '第 4 版第 3 章 3.1–3.4 节（第 3 版第 3 章）', t: '读问题形式化和五种无信息搜索' },
      { b: 'poole', s: '第 3 章', t: '免费网页版，换一套例子再看一遍搜索' } ]
  });
})();
