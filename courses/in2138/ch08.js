/* IN2138 第 8 章：概率路线图。链条：格子爆炸 → 只问撞不撞 → 撒点 → 局部规划器 → 和谁连 → 成图 → 查询 → 点数 → 多次查询 → 采样偏好 → 总账 */
(function () {
  const L = LIB_in2138, { seg, fmt, clamp } = LA;
  const ok = t => '<span class="ok">' + t + '</span>', no = t => '<span class="no">' + t + '</span>';
  const VIEW = { x: [-.15, 10.15], y: [-.15, 6.15] }, S0 = [.7, .8], G0 = [9.3, 5.2];
  const room = (g, W) => { g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); (W || L.PW).forEach(P => L.obst(g, P)); };
  const inRoom = p => [clamp(p[0], .1, 9.9), clamp(p[1], .1, 5.9)];
  const ends = (g, a, b, drag) => { if (drag) { g.handle('a', a, { c: 'blue', r: 9 }); g.handle('b', b, { c: 'gold', r: 9 }); } else { g.dot(...a, { r: 8, c: 'blue', ring: 'white' }); g.dot(...b, { r: 8, c: 'gold', ring: 'white' }); } g.text(a[0], a[1], '起', { c: 'blue', bold: 1, dy: 20 }); g.text(b[0], b[1], '终', { c: 'gold', bold: 1, dy: 20 }); };
  const memo = {};
  const once = (k, f) => memo[k] || (memo[k] = f());
  const map = (n, r, seed, mode) => once([n, r, seed, mode].join(), () => L.prm(L.PW, { n, r, seed, mode }));
  const rate = n => once('rate' + n, () => L.rate(L.PW, { n, r: 1.8 }, S0, G0, 40));
  const SEEDS = { type: 'chips', k: 'seed', label: '随机种子', opts: [[1, '1'], [2, '2'], [3, '3']], val: 1 };

  RCI.chapter(8, {
    title: '概率路线图 PRM', en: 'Probabilistic Roadmaps',
    intro: {
      need: '第 1 章的构型空间、第 4 章在图上找最短路。抛硬币式的"随机"就够了。',
      goals: ['说出高维时为什么不能铺格子', '手工在一张小图上建路线图并回答一次查询', '说明局部规划器查的是什么、什么时候会漏', '讲清概率完备是什么意思']
    },
    steps: [
      {
        sec: 'A 为何撒点', title: '关节一多，格子数怎样涨',
        why: ['第 3 章的格子在平面上很好用。机械臂有六七个关节。', '知道直接铺格子走不通，才明白为什么要换办法。', '日常：密码锁多一位，可能组合多十倍｜工业现场：六轴机械臂无法预先把所有姿态存成表'],
        q: '每个关节分成 100 档，6 个关节的构型空间有多少格？',
        g: { q: '一条 6 关节机械臂，每个关节的角度分成 100 档。要把整个构型空间铺成格子，大约有多少格？', o: ['大约六百格', '大约一万亿格', '大约一百万格'], a: 1, why: '格子数是各关节档数连乘：100 的 6 次方，即 10 的 12 次方，约一万亿。' },
        body: R`构型空间每多一个自由度，格子数就<b>乘</b>上一个档数：\(N=k^d\)（\(k\) 档，\(d\) 个关节）。<br>拖 \(d\)。二维 1 万格，转眼算完；六维 \(10^{12}\) 格，即使每秒查 100 万格也要约 11.6 天。这叫<b>维数灾难</b>。<br>第 1 到 7 章的直接方法大多卡在这里。`,
        bodyS: '有一种密码锁，每个拨轮 100 个刻度：一个拨轮 100 种，两个 1 万种，六个一万亿种。想挨个试完，先得算算要多少天。关节就像拨轮。',
        one: '格子数随维数按指数增长。', next: '不铺满，那靠什么知道哪里能走？',
        ex: { q: R`每个关节分 10 档，4 个关节有多少格？换成 8 个关节呢？`, s: [R`\(10^4\)`, R`\(10^8\)`], a: '1 万格；1 亿格。关节加倍，格子数平方' },
        knobs: [{ k: 'd', label: '关节数 d', min: 1, max: 7, step: 1, val: 2 }],
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        draw(g, s) {
          if (s.locked) { const P = L.arm([50, -40], [2, 1.6]).map(p => [p[0] + 3, p[1] + 1.5]); L.drawArm(g, P); g.text(7.6, 4, '6 个关节', { fs: 18, bold: 1 }); g.text(7.6, 3.2, '每个分 100 档', { fs: 18, bold: 1 }); return; }
          for (let d = 1; d <= 7; d++) { const y = 6 - d * .75; g.text(1.2, y, d + ' 个关节', { c: d === s.d ? 'ink' : 'mut', bold: 1 }); g.rect(2.4, y - .25, d * .8, .5, { fill: d === s.d ? 'orange' : 'gray', fa: .5, c: 'gray' }); g.text(2.4 + d * .8 + .9, y, '10' + String(2 * d).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join(''), { c: d === s.d ? 'orange' : 'mut', bold: 1 }); }
          g.text(5, .2, '条长按指数（位数）画，不是按格子数', { c: 'mut', fs: 12 });
        },
        info: s => s.locked ? '' : '每个关节 100 档：格子数 = 100 的 ' + s.d + ' 次方 = <b>10 的 ' + 2 * s.d + ' 次方</b>'
      },
      {
        sec: 'A 为何撒点', title: '只问一个问题：撞没撞',
        why: ['高维里画出禁区形状太难。', '单个姿态查一次撞没撞很便宜，这是撒点法的基础。', '日常：试着把沙发塞进门，卡住就知道不行｜工业现场：碰撞检测库只回答当前姿态是否干涉'],
        q: '不画出禁区，还能知道什么？',
        body: R`<b>碰撞检测器</b>（collision checker）：给它一个构型 \(q\)，它把机器人摆成那个姿态，回答"撞"或"不撞"。<br>拖点试试。它<b>不需要</b>事先算出 \(\mathcal C_{obs}\) 的形状，所以关节再多也能用。<br>代价：它只告诉你<b>这一个点</b>的情况，周围怎样一概不知。`,
        bodyS: '像闭着眼在房间里伸手指：指到哪儿，只知道那儿是空的还是硬的。房间全貌要靠很多次指点拼出来。',
        one: '撒点法只用"这个构型撞不撞"。', next: '那就多问一些点。',
        drag: '拖圆点',
        scene: '2d', view: VIEW,
        init(s) { s.p = [3.8, 3]; s.cnt = 0; },
        draw(g, s) { s.p = inRoom(s.p); room(g); g.handle('p', s.p, { c: L.freeQ(s.p, L.PW) ? 'green' : 'red', r: 11 }); },
        info: s => '查询 q = (' + fmt(s.p[0], 1) + ', ' + fmt(s.p[1], 1) + ')：' + (L.freeQ(s.p, L.PW) ? ok('不撞') : no('撞'))
      },
      {
        sec: 'B 建路图', title: '撒一把点，撞的扔掉',
        why: ['有了检测器，就能随机取样。', '留下的点散在自由空间里，成为以后的路标。', '日常：往地上撒豆子，落在桌子上的捡起来扔掉｜工业现场：离线预生成一批可达姿态'],
        q: '怎样得到一批自由空间里的点？',
        body: R`在整个构型空间里<b>均匀随机</b>取 \(n\) 个点，逐个查碰撞，撞的扔掉，剩下的叫<b>节点</b>（milestone）。<br>绿点保留，红叉扔掉。顺带一个有用的副产品：留下的比例约等于自由空间占的比例。拖 \(n\)，换种子看看。`,
        bodyS: '闭着眼往地图上扔飞镖：扎在墙上的拔掉，扎在空地上的留着当路标。扔得越多，空地盖得越密。',
        one: '随机取点，查碰撞，留下自由点。', next: '点和点之间能走吗？',
        knobs: [{ k: 'n', label: '撒点数 n', min: 10, max: 300, step: 10, val: 100 }, SEEDS],
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          const m = L.sample(L.PW, { n: s.n, seed: s.seed }), k = seg(t, .2, 2.5); room(g);
          m.V.slice(0, Math.ceil(m.V.length * k)).forEach(q => g.dot(...q, { r: 4, c: 'green' }));
          m.bad.slice(0, Math.ceil(m.bad.length * k)).forEach(q => g.text(q[0], q[1], '×', { c: 'red', bold: 1, fs: 14 }));
          s.st = [m.V.length, m.bad.length];
        },
        info: s => { const free = 1 - L.PW.reduce((a, P) => a + (P[1][0] - P[0][0]) * (P[2][1] - P[1][1]), 0) / 60; return s.st ? '保留 ' + s.st[0] + '　扔掉 ' + s.st[1] + '　保留比例 <b>' + fmt(100 * s.st[0] / (s.st[0] + s.st[1]), 0) + '%</b>（真实空地占 ' + fmt(100 * free, 0) + '%）' : ''; }
      },
      {
        sec: 'B 建路图', title: '两点之间能直走吗',
        why: ['有了点还要知道哪两点之间有路。', '看看单点检测器怎么用到线段上。', '日常：过河前沿着要走的线一步一步试水深｜工业现场：控制器按固定步距检查插补路径'],
        q: '怎样判断连接两点的直线段是否安全？',
        g: { q: '沿直线每隔一段距离 δ 查一个点，查到的点都不撞。能断定整条线段安全吗？', o: ['可能漏掉夹在两点间的薄物', '这种查法什么也查不出来', '安全，抽查通过就算数'], a: 0, why: '只查了离散的点。比 δ 薄的障碍可以正好落在两个检查点中间。' },
        body: R`<b>局部规划器</b>（local planner）：试着用最简单的走法连两点，常用直线段。沿线每隔 \(\delta\) 调一次检测器，全过就连边。<br>拖端点，拖 \(\delta\)：\(\delta\) 大时，中间那块薄板会从缝里漏过去。\(\delta\) 小则可靠但费时间。实际系统按最薄障碍和安全余量定 \(\delta\)。`,
        bodyS: '摸黑过一条走廊，每隔一步伸手摸一次。步子太大，一根细杆子可能正好在两次中间。步子小就稳，但走得慢。',
        one: '局部规划器按步距 δ 查直线；δ 太大会漏。', next: '每个点该和哪些点试连？',
        drag: '拖两个端点',
        knobs: [{ k: 'd', label: '检查步距 δ', min: .1, max: 1.5, step: .1, val: 1.2, fmt: v => fmt(v, 1) }],
        scene: '2d', view: VIEW,
        init(s) { s.a = [1.2, 3]; s.b = [8.4, 3]; },
        draw(g, s) {
          const thin = L.rect(4.9, 2, 5.05, 4); g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); L.obst(g, thin); s.a = inRoom(s.a); s.b = inRoom(s.b);
          if (s.locked) { g.line(...s.a, ...s.b, { c: 'mut', w: 2, dash: [6, 6] }); g.dot(...s.a, { r: 8, c: 'blue' }); g.dot(...s.b, { r: 8, c: 'blue' }); return; }
          const d = L.D(s.a, s.b), n = Math.max(1, Math.ceil(d / s.d)); let bad = 0;
          g.line(...s.a, ...s.b, { c: 'mut', w: 2 });
          for (let i = 0; i <= n; i++) { const q = [s.a[0] + (s.b[0] - s.a[0]) * i / n, s.a[1] + (s.b[1] - s.a[1]) * i / n], f = L.freeQ(q, [thin]); if (!f) bad++; g.dot(...q, { r: 5, c: f ? 'green' : 'red' }); }
          s.st = [n + 1, bad, L.segFree(s.a, s.b, [thin])];
          g.handle('a', s.a, { c: 'blue', r: 9 }); g.handle('b', s.b, { c: 'blue', r: 9 });
        },
        info: s => s.st && !s.locked ? '查了 ' + s.st[0] + ' 个点，撞 ' + s.st[1] + ' 个。检测器结论：' + (s.st[1] ? no('不连') : s.st[2] ? ok('连，确实安全') : no('连，但其实穿过了薄板')) : ''
      },
      {
        sec: 'B 建路图', title: '和谁连：半径还是最近几个',
        why: ['两两全连代价太高，远的点几乎连不上。', '只试邻近的点，边少且大多有用。', '日常：修路先连相邻的村子｜工业现场：规划库里的邻域参数就是这两种'],
        q: '每个节点和哪些节点尝试连接？',
        body: R`两种常用规则：<br>① <b>半径法</b>：连距离 \(\le r\) 的所有点。<br>② <b>k 近邻</b>：连最近的 \(k\) 个。<br>切换比较。同色点属于同一个<b>连通分量</b>（互相走得到）。\(r\) 或 \(k\) 太小，图碎成很多块；太大，检测次数猛增。`,
        bodyS: '交朋友可以定规矩"住在两百米内的都认识"，也可以定"只认最近的五户"。门槛太严，村子分成几个互不来往的圈子。',
        one: '只连邻近点；看连通分量是否并成一块。', next: '这样建出来的就是路线图。',
        knobs: [{ type: 'chips', k: 'mode', label: '规则', opts: [['r', '半径 r'], ['k', 'k 近邻']], val: 'r' }, { k: 'r', label: '半径 r', min: .6, max: 3, step: .2, val: 1.2, fmt: v => fmt(v, 1) }, { k: 'k', label: '近邻数 k', min: 1, max: 10, step: 1, val: 4 }],
        scene: '2d', view: VIEW,
        draw(g, s) {
          const V = once('v5', () => L.sample(L.PW, { n: 90, seed: 2 }).V), o = s.mode === 'r' ? { r: s.r } : { k: s.k };
          const c = once('c5' + s.mode + (o.r || o.k), () => L.connect(V, L.PW, o)), cp = L.comps(V.length, c.E); s.st = [c.E.length, c.checks, cp.k];
          room(g); L.drawMap(g, { V, E: c.E }, { lab: cp.lab });
        },
        info: s => s.st ? (s.mode === 'r' ? '半径法（k 滑块此时不起作用）' : 'k 近邻（半径滑块此时不起作用）') + '<br>检测了 ' + s.st[1] + ' 条线段，连上 ' + s.st[0] + ' 条，分成 <b>' + s.st[2] + '</b> 块' : ''
      },
      {
        sec: 'B 建路图', title: '学习阶段：建成路线图',
        why: ['前三步合起来就是 PRM 的前一半。', '建一次，以后反复用。', '日常：先把小区的小路摸熟，再送快递｜工业现场：工作站固定时离线建图'],
        q: 'PRM 的建图算法整个是什么样？',
        body: R`<b>概率路线图</b>（Probabilistic Roadmap，PRM）的<b>学习阶段</b>：<br>1. 重复 \(n\) 次：随机取 \(q\)，不撞就加入节点。<br>2. 对每个节点，取邻居。<br>3. 局部规划器通过就加边。<br>画面按这个顺序播放：先出点，再出边。路线图是自由空间的一张<b>稀疏草图</b>，不是全部形状。`,
        bodyS: '先在公园里插很多小旗，旗子之间能直走过去的就拴根绳。最后得到一张绳网，以后照着绳网走。',
        one: '撒点，连邻居，得到路线图。', next: '图有了，怎么用它回答"从这到那"？',
        knobs: [{ k: 'n', label: '撒点数 n', min: 30, max: 250, step: 10, val: 120 }, SEEDS],
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          const m = map(s.n, 1.8, s.seed); room(g);
          const k1 = seg(t, .2, 2), k2 = seg(t, 2, 4.5), cp = L.comps(m.V.length, m.E);
          m.E.slice(0, Math.round(m.E.length * k2)).forEach(([i, j]) => g.line(...m.V[i], ...m.V[j], { c: 'mut', w: 1.2 }));
          m.V.slice(0, Math.ceil(m.V.length * k1)).forEach(q => g.dot(...q, { r: 3.5, c: 'blue' }));
          s.st = [m.V.length, m.E.length, cp.k];
        },
        info: s => s.st ? '节点 <b>' + s.st[0] + '</b>　边 ' + s.st[1] + '　连通分量 ' + s.st[2] : ''
      },
      {
        sec: 'C 查路', title: '查询：把起终点接上网',
        why: ['起点终点通常不在节点上。', '接上去后，规划变成图上找最短路。', '日常：从家走到最近的地铁口，坐到离目的地最近的口｜工业现场：每个取放任务只做一次接入和搜索'],
        q: '有了路线图，怎样回答一次具体的规划任务？',
        body: R`<b>查询阶段</b>：① 把起点 \(q_I\)、终点 \(q_G\) 各自和附近节点试连（灰色虚线）。② 在图上用最短路算法（Dijkstra 或 A*，见 IN2406 第 2、3 章）找路。<br>拖起点终点，路立刻重算。找到的是<b>图上</b>最短，一般比真正的最短路绕一些。`,
        bodyS: '手里有一张公交线路图。出门走到最近的站，下车走到目的地，中间按图换乘。图上最省，不代表飞直线最省。',
        one: '起终点接入图，再做图搜索。', next: '要是查不到路，是真没路吗？',
        drag: '拖起点和终点',
        ex: {
          q: R`节点 A(0,0)、B(4,0)、C(4,3)、D(0,3)，边 AB、BC、CD（直线距离）。起点 (0,-1) 只能接 A，终点 (0,4) 只能接 D。求路长。`,
          s: ['接入边：起点到 A 长 1，D 到终点长 1', 'AB = 4，BC = 3，CD = 4', '1 + 4 + 3 + 4 + 1'], a: '13。图上没有 AD 边，所以要绕一圈'
        },
        scene: '2d', view: VIEW,
        init(s) { s.a = S0.slice(); s.b = G0.slice(); },
        draw(g, s) {
          const m = map(120, 1.8, 1); s.a = inRoom(s.a); s.b = inRoom(s.b); room(g); L.drawMap(g, m, { r: 2.5, c: 'mut' });
          const q = L.query(m.V, m.E, s.a, s.b, L.PW, 1.8); s.q = q; q.links.forEach(([a, b]) => g.line(...a, ...b, { c: 'mut', w: 1.5, dash: [5, 5] })); if (q.P) g.path(q.P, { c: 'green', w: 5 });
          ends(g, s.a, s.b, true);
        },
        info: s => !s.q ? '' : s.q.P ? '图上最短路长 <b>' + fmt(s.q.len) + '</b>' : no(L.freeQ(s.a, L.PW) && L.freeQ(s.b, L.PW) ? '这张图上查不到路' : '起点或终点在障碍里')
      },
      {
        sec: 'C 查路', title: '查不到路，能说"走不通"吗',
        why: ['随机方法的回答和直接方法不一样。', '要弄清查询的回答该怎么理解。', '日常：找东西找了一圈没找到，接下来怎么办｜工业现场：规划模块要给每种返回结果定好处理办法'],
        q: '撒点法失败时能得出什么结论？',
        g: { q: '撒了 60 个点，查询返回"没有路"。这能证明起点到终点确实走不通吗？', o: ['能，只要两端都在空地上', '不能，也许点没撒到关键处', '能，整张图已经搜遍'], a: 1, why: '搜遍的只是路线图，不是自由空间。点太少时图上缺了通道处的节点。' },
        body: R`PRM 是<b>概率完备</b>的：有路时，撒点数 \(n\to\infty\)，找到的概率趋于 1。但对任何固定的 \(n\)，都可能漏掉。它也<b>无法报告"不存在"</b>。<br>画面：同一任务换 40 个种子，绿格是成功。拖 \(n\) 看成功次数怎样变。`,
        bodyS: '撒网捕鱼，一网没捞到不说明湖里没鱼。撒的网越密越多，漏掉的机会越小，但永远不能靠它证明"没有鱼"。',
        one: '概率完备：能趋于找到，不能证明没有。', next: '建这张图花了力气，值得吗？',
        knobs: [{ k: 'n', label: '撒点数 n', min: 30, max: 180, step: 30, val: 60 }],
        scene: '2d', view: { x: [0, 10], y: [0, 6] },
        draw(g, s) {
          if (s.locked) { const m = map(60, 1.8, 1); g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); L.PW.forEach(P => L.obst(g, P)); L.drawMap(g, m); ends(g, S0, G0); return; }
          const k = rate(s.n);
          for (let i = 0; i < 40; i++) { const m = map(s.n, 1.8, (i + 1) * 7 + 3), y = L.query(m.V, m.E, S0, G0, L.PW, 1.8).P, x = .9 + (i % 8) * 1.05, yy = 5 - Math.floor(i / 8) * 1; g.rect(x, yy - .35, .8, .7, { fill: y ? 'green' : 'red', fa: .55, c: y ? 'green' : 'red' }); }
          s.st = k;
        },
        info: s => s.locked || s.st == null ? '' : 'n = ' + s.n + '：40 次里成功 <b>' + s.st + '</b> 次'
      },
      {
        sec: 'C 查路', title: '一张图答很多题',
        why: ['建图最费时的是碰撞检测。', '场景不动时，图可以反复使用。', '日常：熟悉了城市路网，去哪儿都快｜工业现场：固定工位的上下料用同一张图'],
        q: '什么情况下值得花时间先建图？',
        body: R`PRM 是<b>多次查询</b>（multi-query）方法：学习阶段贵，之后每次查询只要接两个点、搜一次图。<br>切换任务，路线图一点不变。数字是真实统计的线段检测次数。<br>前提：<b>环境不变</b>。障碍一挪，原来的边可能不安全，要重查或重建。`,
        bodyS: '画一张地铁线路图很费工夫，但画好以后千万人查它。要是街道天天改，这张图就白画了。',
        one: '场景固定、任务很多时用 PRM。', next: '均匀撒点是唯一的撒法吗？',
        knobs: [{ type: 'chips', k: 'task', label: '任务', opts: [[0, '任务一'], [1, '任务二'], [2, '任务三']], val: 0 }],
        scene: '2d', view: VIEW,
        draw(g, s) {
          const T = [[S0, G0], [[1, 5.2], [9, .8]], [[4, 1], [6.8, 5.4]]][s.task], m = map(150, 1.8, 1), q = L.query(m.V, m.E, T[0], T[1], L.PW, 1.8);
          room(g); L.drawMap(g, m, { r: 2.5, c: 'mut' }); if (q.P) g.path(q.P, { c: 'green', w: 5 }); ends(g, T[0], T[1]);
          s.st = [m.checks, q.links.length, q.P ? q.len : 0];
        },
        info: s => s.st ? '建图时检测 <b>' + s.st[0] + '</b> 条线段（只做一次）<br>本次查询只多了 ' + s.st[1] + ' 条接入边，路长 ' + (s.st[2] ? fmt(s.st[2]) : '—') : ''
      },
      {
        sec: 'D 撒哪里', title: '点撒在哪里',
        why: ['均匀撒点在大片空地上浪费很多。', '难走的地方往往贴着障碍，可以有意多撒。', '日常：查地图时只把岔路口标细｜工业现场：按任务给常用工作区域加密采样'],
        q: '除了均匀随机，还能怎样撒？',
        body: R`三种撒法，切换看落点：<br>① <b>均匀随机</b>。② <b>网格</b>：确定性的，分布整齐，但维数一高又回到格子爆炸。③ <b>贴障碍</b>（高斯采样）：随机取一对相距很近的点，<b>恰好一个撞</b>时保留那个不撞的。点集中在障碍边缘。<br>贴障碍法扔掉很多对，每个节点更贵。窄缝里哪个好，第 10 章细讲。`,
        bodyS: '找路口的话，在广场中央插旗没用，在墙角、门边插旗更值。代价是要多试很多次才碰到一个墙边的位置。',
        one: '采样分布可以按难点调整。', next: '把 PRM 的长短合起来看。',
        knobs: [{ type: 'chips', k: 'mode', label: '撒法', opts: [['uni', '均匀'], ['grid', '网格'], ['near', '贴障碍']], val: 'uni' }],
        scene: '2d', view: VIEW,
        draw(g, s) {
          const m = once('s10' + s.mode, () => L.sample(L.PW, { n: s.mode === 'near' ? 1500 : 150, seed: 4, mode: s.mode }));
          room(g); m.V.forEach(q => g.dot(...q, { r: 3.5, c: 'blue' })); s.st = [m.V.length, s.mode === 'near' ? 1500 : m.V.length + m.bad.length];
        },
        info: s => s.st ? '尝试 ' + s.st[1] + ' 次，得到节点 <b>' + s.st[0] + '</b> 个' : ''
      },
      {
        sec: 'D 撒哪里', title: 'PRM 的总账',
        why: ['和前面的直接方法放在一起比。', '考试常问什么时候选它、缺什么保证。', '日常：抽样调查省事但有误差｜工业现场：多关节臂常用采样规划库'],
        q: 'PRM 什么时候好，什么时候不行？',
        body: R`<table><tr><th>问题</th><th>回答</th></tr><tr><td>完备</td><td>只有<b>概率完备</b></td></tr><tr><td>最优</td><td>否，只是图上最短</td></tr><tr><td>代价</td><td>主要花在碰撞检测，维数高时仍可用</td></tr><tr><td>失败场合</td><td>窄通道；环境一直在变</td></tr></table>画面是第一步那种高维问题的出路：不描述整个空间，只抽样摸底。`,
        bodyS: '它像派很多探子到处看看再连成地图。房间大、家具多、关节多都不怕；最怕只有一条针眼大的门缝。',
        one: '高维可用；概率完备、不最优、怕窄缝。', next: '如果只问一次，还要铺满整张图吗？',
        scene: '2d', view: VIEW,
        draw(g, s, t) { const m = map(150, 1.8, 2), q = L.query(m.V, m.E, S0, G0, L.PW, 1.8); room(g); L.drawMap(g, m, { r: 2.5 }); if (q.P) { g.path(q.P, { c: 'green', w: 4 }); const tot = q.len, u = tot * seg(t % 6, .3, 5.3); let a = 0; for (let i = 1; i < q.P.length; i++) { const d = L.D(q.P[i - 1], q.P[i]); if (a + d >= u || i === q.P.length - 1) { const k = clamp((u - a) / d, 0, 1); g.circle(q.P[i - 1][0] + (q.P[i][0] - q.P[i - 1][0]) * k, q.P[i - 1][1] + (q.P[i][1] - q.P[i - 1][1]) * k, .16, { fill: 'green', fa: 1, c: 'white' }); break; } a += d; } } ends(g, S0, G0); },
        mis: '"PRM 找到的就是最短路"不对：它只在随机节点连成的图上最短。'
      }
    ],
    quiz: [
      { q: '每个关节分 20 档，3 个关节的构型空间有多少格？', o: ['1200 格', '6000 格', '4000 格', '8000 格'], a: 3, e: '20 的 3 次方。' },
      { q: 'PRM 建图时碰撞检测器回答的问题是什么？', o: ['从它到终点还要走多远', '这个构型是否与障碍相撞', '整个禁区是什么形状', '最近的障碍离它有多远'], a: 1, e: '基本版本只需要是或否。' },
      { q: '局部规划器把检查步距 δ 调小，会怎样？', o: ['漏检增加，检测耗时减少', '漏检减少，检测耗时增加', '漏检和耗时两样都减少', '漏检和耗时两样都增加'], a: 1, e: '查得密更可靠，也更费时间。' },
      { q: '"PRM 是概率完备的"是什么意思？', o: ['有路时点数越多越可能找到', '找到的路长度趋于最短值', '每次运行都一定能给出路', '没有路时能正确报告出来'], a: 0, e: '概率随点数趋于 1，有限点数没有保证。' },
      { q: '什么场景最适合 PRM？', o: ['障碍一直移动的单次任务', '静态环境里反复做许多任务', '要求严格最短路的小平面', '一维问题只需一次性回答'], a: 1, e: '建图成本可以摊到多次查询上。' },
      { q: '节点之间的边在什么条件下才加入？', o: ['局部规划器连接检查通过', '两点属于同一个连通分量', '两点分别靠近起点和终点', '两点距离大于给定半径'], a: 0, e: '邻近只决定"试不试"，通过检查才连。' }
    ],
    drills: [
      { en: R`A 7-joint arm, each joint discretised into 10 steps. How many grid cells? At 1 µs per collision check, how long to check all of them?`, q: '7 关节机械臂，每个关节分 10 档。多少格？每次碰撞检测 1 微秒，全查一遍多久？', s: [R`\(10^7\) 格`, R`\(10^7\times10^{-6}\) 秒`], a: '一千万格，10 秒' },
      { en: R`Roadmap nodes A(1,1), B(3,1), C(3,4), D(1,4); edges AB, AD, DC. Start (1,0) connects only to A, goal (4,4) only to C. Draw the graph and give the shortest path and its length.`, q: '节点 A(1,1)、B(3,1)、C(3,4)、D(1,4)，边 AB、AD、DC。起点 (1,0) 只接 A，终点 (4,4) 只接 C。画图，给最短路和长度。', s: ['起点-A = 1，C-终点 = 1', 'B 只和 A 相连，是死路', 'A-D = 3，D-C = 2'], a: '起点、A、D、C、终点，长 7' },
      { en: R`A segment of length 3 is checked with step δ = 0.5, endpoints included. How many checks? Which obstacle thickness can be missed?`, q: '长 3 的线段按 δ=0.5 检查（含两端）。查几个点？多薄的障碍可能被漏掉？', s: [R`段数 \(3/0.5=6\)`, '点数比段数多 1'], a: '7 个点；厚度小于 0.5 的障碍可能漏掉' },
      { en: R`Explain why PRM cannot prove that no path exists, and name one method from earlier chapters that can.`, q: '为什么 PRM 不能证明无路？说出前面章节里一种能的方法。', s: ['只看过有限个点，没看过的地方可能有通道', '直接法处理整个自由空间的几何'], a: '可见图、单元分解等直接法在模型准确时能报告无路' }
    ],
    summary: [
      { t: '维数灾难', d: '格子数按指数涨', f: 'N=k^d' },
      { t: '检测器', d: '只回答单个构型撞不撞', f: '' },
      { t: '学习阶段', d: '撒点、找邻居、连边', f: '' },
      { t: '查询阶段', d: '起终点接入后图搜索', f: '' },
      { t: '局部规划器', d: '按步距 δ 查直线段', f: '' },
      { t: '性质', d: '概率完备，不最优，怕窄缝', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 7 章 Sampling-Based Algorithms', t: '读 PRM 的两个阶段和各种采样策略' },
      { b: 'lavalle', s: '第 5 章', t: '读采样法的完备性概念和路线图方法' }
    ]
  });
})();
