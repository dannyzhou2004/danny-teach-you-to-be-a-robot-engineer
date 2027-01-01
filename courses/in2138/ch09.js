/* IN2138 第 9 章：单次查询与 RRT。链条：只问一次 → 长一步 → 长成树 → 往空处长 → 目标偏置 → 两棵树 → 贴障碍取点 → 抄近路 → RRT* → 总账 */
(function () {
  const L = LIB_in2138, { seg, fmt, clamp } = LA;
  const no = t => '<span class="no">' + t + '</span>';
  const VIEW = { x: [-.15, 10.15], y: [-.15, 6.15] }, S0 = [.7, .8], G0 = [9.3, 5.2];
  const room = g => { g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); L.PW.forEach(P => L.obst(g, P)); };
  const inRoom = p => [clamp(p[0], .1, 9.9), clamp(p[1], .1, 5.9)];
  const ends = (g, a, b) => { g.dot(...a, { r: 8, c: 'blue', ring: 'white' }); g.dot(...b, { r: 8, c: 'gold', ring: 'white' }); g.text(a[0], a[1], '起', { c: 'blue', bold: 1, dy: 20 }); g.text(b[0], b[1], '终', { c: 'gold', bold: 1, dy: 20 }); };
  const memo = {};
  const once = (k, f) => memo[k] || (memo[k] = f());
  const run = o => once(JSON.stringify(o), () => L.rrt(L.PW, Object.assign({ start: S0, goal: G0, step: .6, max: 3000 }, o)));
  const drawTree = (g, T, upto, c) => T.P.forEach((p, i) => { if (i && T.it[i] <= upto) g.line(...T.P[T.par[i]], ...p, { c: c || 'sky', w: 1.6 }); });
  const count = (T, upto) => T.it.filter(x => x <= upto).length;
  const SEEDS = { type: 'chips', k: 'seed', label: '随机种子', opts: [[1, '1'], [2, '2'], [3, '3']], val: 1 };

  RCI.chapter(9, {
    title: '单次查询与 RRT', en: 'Single-Query Planning and RRT',
    intro: {
      need: '第 8 章的撒点、碰撞检测和局部规划器。',
      goals: ['手工把一棵 RRT 长两三步', '解释 RRT 为什么往没去过的地方长', '说明两棵树和抄近路各解决什么', '分清 RRT 和 RRT* 的保证']
    },
    steps: [
      {
        sec: 'A 单次', title: '只问一次，还铺满吗',
        why: ['很多任务场景天天变，建好的图下次就作废。', '这时只想尽快回答眼前这一个问题。', '日常：只去一次的地方，问条路就走，不去背全城地图｜工业现场：料箱里零件每次摆法不同'],
        q: '只要回答一次"从这到那"，需要覆盖整个空间吗？',
        body: R`<b>单次查询</b>（single-query）：不预先建图，从起点（和终点）出发<b>长树</b>，只探索用得着的部分，连上就停。<br>左边是铺满全场的路线图，右边是从起点长出、到终点就停的树。两者回答同一个任务。`,
        bodyS: '一种办法是先把整座城市的路都画下来；另一种是从家门口一步步往外探，摸到目的地就收工。只去一次，后者省事。',
        one: '单次查询：从起点长树，连上终点就停。', next: '树具体怎么长一步？',
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          const [A, B] = L.two(g, { title: '路线图（铺满）', x: VIEW.x, y: VIEW.y }, { title: '树（够用就停）', x: VIEW.x, y: VIEW.y });
          const m = once('prm1', () => L.prm(L.PW, { n: 150, r: 1.8, seed: 1 })), r = run({ seed: 2 });
          room(A); L.drawMap(A, m, { r: 2.5, c: 'mut' }); ends(A, S0, G0);
          const up = r.iters * seg(t, .3, 4); room(B); drawTree(B, r.A, up); if (t > 4) B.path(r.path, { c: 'green', w: 4 }); ends(B, S0, G0);
          s.st = [m.V.length, r.A.P.length];
        },
        info: s => s.st ? '路线图节点 ' + s.st[0] + ' 个；树节点 ' + s.st[1] + ' 个' : ''
      },
      {
        sec: 'A 单次', title: '长一步：随机点拉一把',
        why: ['整棵树就是同一步重复几百次。', '考试要求能手工走几步。', '日常：朝一个随手指的方向挪一小步｜工业现场：规划器的步长参数就是这里的 ε'],
        q: 'RRT 的一次扩展具体做什么？',
        body: R`<b>RRT</b>（Rapidly-exploring Random Tree，快速扩展随机树）每一轮：<br>① 随机取点 \(q_{rand}\)。② 在树里找离它最近的节点 \(q_{near}\)。③ 从 \(q_{near}\) 朝 \(q_{rand}\) 走步长 \(\varepsilon\)，得 \(q_{new}\)。④ 这一小段不撞就接到树上。<br>拖紫点 \(q_{rand}\)：注意树<b>不会</b>直接跳到它。`,
        bodyS: '每次闭眼往地图上点一下，看自己已经走过的地方哪一处离这个点最近，就从那儿朝它迈一步。点只是指个方向。',
        one: '取随机点，找最近节点，朝它走一步 ε。', next: '一步步重复会长成什么样？',
        drag: '拖紫点',
        ex: {
          q: R`树里有 (0,0)、(2,0)、(2,2)。\(q_{rand}=(6,5)\)，\(\varepsilon=1\)，无障碍。求 \(q_{near}\) 和 \(q_{new}\)。`,
          s: ['到三个节点的距离约 7.8、6.4、5', R`最近是 (2,2)，方向 (4,3)，长 5`, R`单位方向 (0.8,0.6)，走 1`], a: 'q_near = (2,2)，q_new = (2.8, 2.6)'
        },
        knobs: [{ k: 'e', label: '步长 ε', min: .4, max: 2, step: .2, val: 1, fmt: v => fmt(v, 1) }],
        scene: '2d', view: VIEW,
        init(s) { s.q = [4.4, 5]; },
        draw(g, s) {
          const T = { P: [[.7, .8], [1.2, 2], [1, 3.4], [1.6, 4.5], [1.4, 1], [3, 4.9]], par: [-1, 0, 1, 2, 0, 3], it: [0, 0, 0, 0, 0, 0] };
          s.q = inRoom(s.q); room(g); drawTree(g, T, 0); T.P.forEach(p => g.dot(...p, { r: 4, c: 'sky' }));
          const i = L.nearest(T, s.q), a = T.P[i], n = L.steer(a, s.q, s.e), f = L.segFree(a, n, L.PW);
          g.line(...a, ...s.q, { c: 'mut', w: 1.5, dash: [5, 5] }); g.line(...a, ...n, { c: f ? 'green' : 'red', w: 5 });
          g.dot(...a, { r: 7, c: 'orange' }); g.text(a[0], a[1], 'near', { c: 'orange', bold: 1, dx: -26 }); g.dot(...n, { r: 6, c: f ? 'green' : 'red' }); g.text(n[0], n[1], 'new', { c: f ? 'green' : 'red', bold: 1, dy: 18 });
          g.handle('q', s.q, { c: 'purple', r: 10 }); g.text(s.q[0], s.q[1], 'rand', { c: 'purple', bold: 1, dy: -18 }); s.st = [a, n, f];
        },
        info: s => s.st ? 'q_near = (' + fmt(s.st[0][0], 1) + ', ' + fmt(s.st[0][1], 1) + ')　q_new = (' + fmt(s.st[1][0]) + ', ' + fmt(s.st[1][1]) + ')　' + (s.st[2] ? '接上' : no('撞了，这轮作废')) : '',
        note: '本页遇撞就整步丢弃。有的实现会走到紧贴障碍处为止。'
      },
      {
        sec: 'B 长树', title: '重复几百次',
        why: ['看整体行为比看单步更清楚它的特点。', '不同种子得到不同的树。', '日常：藤蔓四处伸枝，总有一根爬到窗台｜工业现场：同一任务每次规划出的动作可能不同'],
        q: '同一步反复做，树会长成什么样？',
        body: R`拖"迭代数"往前走。开始几根长枝很快伸向远处，之后逐渐填细。节点离终点不到 \(\varepsilon\)、且最后一段无碰撞时，沿父节点往回走，就是一条路。<br>换种子：树和路都变了。随机算法的结果<b>不是唯一的</b>。`,
        bodyS: '像树根找水：先伸出几条长根探方向，再长须根。碰到水的那一根，顺着它回到主干，就是一条路。',
        one: '连到终点后沿父指针回溯出路径。', next: '下一根枝条会从哪儿长？',
        knobs: [{ k: 'k', label: '迭代数（百分比）', min: 0, max: 100, step: 5, val: 100 }, SEEDS],
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          const r = run({ seed: s.seed }), up = r.iters * s.k / 100 * seg(t, .2, 4); room(g); drawTree(g, r.A, up);
          if (up >= r.iters) g.path(r.path, { c: 'green', w: 4 }); ends(g, S0, G0); s.st = [Math.round(up), count(r.A, up), up >= r.iters ? L.pathLen(r.path) : 0];
        },
        info: s => s.st ? '迭代 ' + s.st[0] + '　节点 ' + s.st[1] + (s.st[2] ? '　路长 <b>' + fmt(s.st[2]) + '</b>' : '　还没连上') : ''
      },
      {
        sec: 'B 长树', title: '下一根枝条从哪儿长出来',
        why: ['这是 RRT 名字里"快速扩展"的来源。', '懂了它就知道 RRT 什么时候快、什么时候慢。', '日常：一棵树总有几根枝先抽条｜工业现场：规划器的覆盖范围随时间扩大'],
        q: '树里哪些节点容易被选中扩展？',
        g: { q: '树已经长了一些。下一轮取一个全场均匀的随机点，哪类节点最可能被选作扩展起点？', o: ['面对大片未探索区的节点', '离终点直线最近的节点', '最早放进树里的根节点'], a: 0, why: '一个节点被选中的概率，等于"离它最近"的区域占全场的比例。靠着空白地带的节点，这块区域特别大。' },
        body: R`节点 \(v\) 被选中的概率 = 它的 <b>Voronoi 区域</b>（离它最近的点组成的区域，第 5 章）面积占比。<br>画面把全场按"最近节点"涂色：探索边缘的节点分到大块，里面的节点只分到一小块。这叫<b>Voronoi 偏置</b>：树自动往空处长，不用任何额外指令。`,
        bodyS: '下雨时，雨点落在谁的地盘就由谁伸一只手。站在人群边上、面朝空地的人地盘最大，手伸得最勤，队伍就往空地扩。',
        one: '区域大的节点更常被扩展，树向空处长。', next: '要是想让它别光顾着探索呢？',
        knobs: [{ k: 'k', label: '树的节点数', min: 10, max: 60, step: 5, val: 25 }],
        scene: '2d', view: VIEW,
        draw(g, s) {
          const r = run({ seed: 1 }), n = Math.min(s.k, r.A.P.length), P = r.A.P.slice(0, n);
          if (!s.locked) {
            const C = once('vor' + n, () => { const out = [], cnt = Array(n).fill(0); for (let x = .125; x < 10; x += .25) for (let y = .125; y < 6; y += .25) { const i = L.nearest({ P }, [x, y]); cnt[i]++; out.push([x, y, i]); } return { out, cnt }; });
            const top = C.cnt.indexOf(Math.max(...C.cnt)), pal = ['blue', 'green', 'purple', 'sky', 'gray'];
            C.out.forEach(([x, y, i]) => g.rect(x - .125, y - .125, .25, .25, { fill: i === top ? 'orange' : pal[i % pal.length], fa: i === top ? .6 : .2, c: i === top ? 'orange' : pal[i % pal.length], w: .1, r: 0 }));
            s.st = [n, C.cnt[top] / 960, 1 / n];
          }
          room(g); P.forEach((p, i) => { if (i) g.line(...P[r.A.par[i]], ...p, { c: 'ink', w: 1.8 }); g.dot(...p, { r: 4, c: 'ink' }); }); g.dot(...S0, { r: 8, c: 'blue', ring: 'white' });
        },
        info: s => s.locked || !s.st ? '' : '橙色是最大的区域：占全场 <b>' + fmt(100 * s.st[1], 0) + '%</b>（若人人均等应为 ' + fmt(100 * s.st[2], 0) + '%）'
      },
      {
        sec: 'B 长树', title: '朝终点拽一拽',
        why: ['光探索，碰上终点要靠运气。', '偶尔直接用终点当随机点，能引树过去。', '日常：找东西时偶尔直奔最可能的抽屉｜工业现场：规划库里默认目标偏置常取百分之几'],
        q: '怎样让树在探索和奔向终点之间取平衡？',
        body: R`<b>目标偏置</b>：以概率 \(p\) 把 \(q_{rand}\) 直接取成终点。<br>本场景 60 个种子实测迭代数的中位数：\(p=0\) 为 273，\(p=0.05\) 为 238，\(p=0.5\) 为 358，\(p=1\) 时 3000 轮内 60 次全失败。一味朝终点会顶在墙上出不来。切换看树形。`,
        bodyS: '十次里偶尔半次直奔目标，走得更快；次次直奔目标，就像飞蛾撞玻璃，对着墙撞到天亮。',
        one: '小比例目标偏置有益；全朝终点会卡死。', next: '能不能两头同时长？',
        knobs: [{ type: 'chips', k: 'p', label: '偏置 p', opts: [[0, '0'], [.05, '0.05'], [.5, '0.5'], [1, '1']], val: .05 }],
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          const r = run({ seed: 2, bias: s.p }), up = r.iters * seg(t, .2, 4); room(g); drawTree(g, r.A, up); if (r.path && t > 4) g.path(r.path, { c: 'green', w: 4 }); ends(g, S0, G0); s.st = [!!r.path, r.iters, r.A.P.length];
        },
        info: s => s.st ? '这个种子：' + (s.st[0] ? s.st[1] + ' 轮连上，节点 ' + s.st[2] : no('3000 轮未连上') + '，节点只有 ' + s.st[2]) : ''
      },
      {
        sec: 'C 两棵树', title: '两头一起长：RRT-Connect',
        why: ['单棵树要自己摸到终点这个小目标。', '两棵树互相找对方，目标大得多。', '日常：两队人从隧道两头对挖｜工业现场：机械臂抓取规划常用双向树'],
        q: '从起点和终点同时长树有什么好处？',
        body: R`<b>RRT-Connect</b>：起点、终点各一棵树。每轮让一棵朝随机点长一步；然后另一棵朝这个新节点<b>一步接一步连续走</b>，直到撞上或接上；两棵树交换角色。<br>本场景 60 个种子，迭代中位数 137，单树（偏置 0.05）为 238。具体数字随场景变。`,
        bodyS: '两个人在黑屋里找对方：一个先挪一步喊一声，另一个听见就径直走过去，撞墙才停；下一轮换人喊。',
        one: '双树交替扩展并贪心相连。', next: '树长得快了，取点能不能更聪明？',
        knobs: [{ k: 'k', label: '迭代数（百分比）', min: 0, max: 100, step: 5, val: 100 }, SEEDS],
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          const r = run({ seed: s.seed, connect: true }), up = r.iters * s.k / 100 * seg(t, .2, 4); room(g); drawTree(g, r.A, up, 'sky'); drawTree(g, r.B, up, 'gold');
          if (up >= r.iters) g.path(r.path, { c: 'green', w: 4 }); ends(g, S0, G0); s.st = [Math.round(up), count(r.A, up) + count(r.B, up), up >= r.iters];
        },
        info: s => s.st ? '迭代 ' + s.st[0] + '　两树节点 ' + s.st[1] + (s.st[2] ? '　已接上' : '') : ''
      },
      {
        sec: 'C 两棵树', title: '专门往障碍边上凑',
        why: ['难走的地方常紧贴障碍。', '均匀取点很少落在贴边处。', '日常：找门要沿着墙摸｜工业现场：零件装配时构型几乎一直贴着接触面'],
        q: '怎样得到贴着障碍的采样点？',
        body: R`<b>基于障碍的取点</b>（obstacle-based sampling）：取到一个<b>撞</b>的点后，沿随机方向一小步一小步往外走，第一个不撞的点就贴着障碍边界。用它代替一部分 \(q_{rand}\) 或路线图节点。<br>切换对比。代价是每个点要多做几次检测；对开阔场景帮助不大。`,
        bodyS: '从柜子里头往外摸，刚摸出柜门的那个位置就记下来。这样记下的点全贴在柜子表面。',
        one: '从撞点往外走到刚脱离，得贴边样本。', next: '树找到的路歪歪扭扭，怎么办？',
        knobs: [{ type: 'chips', k: 'mode', label: '取点', opts: [['uni', '均匀'], ['ob', '基于障碍']], val: 'ob' }],
        scene: '2d', view: VIEW,
        draw(g, s) {
          const C = once('ob' + s.mode, () => { if (s.mode === 'uni') { const m = L.sample(L.PW, { n: 120, seed: 5 }); return { V: m.V, checks: 120 }; } const f = LA.rng(5), V = []; let checks = 0; while (V.length < 100) { const q = [f() * 10, f() * 6]; checks++; if (L.freeQ(q, L.PW)) continue; const th = f() * 2 * Math.PI; for (let k = 0; k < 100; k++) { q[0] += .12 * Math.cos(th); q[1] += .12 * Math.sin(th); checks++; if (q[0] < 0 || q[0] > 10 || q[1] < 0 || q[1] > 6) break; if (L.freeQ(q, L.PW)) { V.push(q.slice()); break; } } } return { V, checks }; });
          room(g); C.V.forEach(q => g.dot(...q, { r: 3.5, c: 'blue' })); s.st = [C.V.length, C.checks];
        },
        info: s => s.st ? '得到 ' + s.st[0] + ' 个样本，用了 <b>' + s.st[1] + '</b> 次碰撞检测' : ''
      },
      {
        sec: 'D 修与优', title: '抄近路，捋直一点',
        why: ['随机树出来的路有很多无用拐弯。', '事后处理很便宜，效果明显。', '日常：走熟了就知道哪里可以斜穿｜工业现场：轨迹下发给机器人前先做平滑'],
        q: '怎样把锯齿状的路改短？',
        g: { q: '在锯齿路上随机挑两点，能直连就把中间一段换成直线。这样反复做很多次，最后能保证得到最短路吗？', o: ['不能，绕障碍哪一侧一般改不了', '不能，因为路会变得越抄越长些', '能，次数够多就一定收敛到最短'], a: 0, why: '直线段不能穿过障碍，原路从哪一侧绕过去，拉紧以后通常还在那一侧。' },
        body: R`<b>抄近路</b>（shortcutting）：在路径上随机取两点，若直线段无碰撞，就用它替换中间那一截。重复很多次。<br>拖尝试次数。它只能把路拉紧，<b>不会换一条绕法</b>：原路从障碍哪一侧过，改完一般还从那一侧过，所以不保证最短。`,
        bodyS: '像拉一根绕得松松垮垮的线：两头一拽，多余的弯没了。但线绕过了哪根柱子，拽是拽不过去的。',
        one: '随机两点能直连就替换中间段。', next: '撒更多点，路会自己变短吗？',
        knobs: [{ k: 'n', label: '尝试次数', min: 0, max: 100, step: 5, val: 60 }],
        scene: '2d', view: VIEW,
        draw(g, s) {
          const r = run({ seed: 1 }), Q = L.shortcut(r.path, L.PW, s.n, 1); room(g); if (s.locked) { g.path(r.path, { c: 'green', w: 4 }); ends(g, S0, G0); return; } g.path(r.path, { c: 'mut', w: 2, dash: [6, 6] }); g.path(Q, { c: 'green', w: 5 }); ends(g, S0, G0); s.st = [L.pathLen(r.path), L.pathLen(Q)];
        },
        info: s => s.st ? '原路 ' + fmt(s.st[0]) + '　现在 <b>' + fmt(s.st[1]) + '</b>' : ''
      },
      {
        sec: 'D 修与优', title: 'RRT 和 RRT*：路会变短吗',
        why: ['抄近路只处理找到的那一条路。', '有时需要随算随好、越算越接近最短。', '日常：导航给出路线后，有时间还想找更好的｜工业现场：时间允许时继续优化节拍'],
        q: '撒更多点，路会自己变最短吗？',
        g: { q: '普通 RRT 找到第一条路后，继续加点、继续长树。树里从起点到某个老节点的路会逐渐变短吗？', o: ['会，只要步长取得足够小', '不会，父节点定下后不再改', '会，点越密就越接近直线'], a: 1, why: 'RRT 只给新节点找父亲，从不回头改老节点的父亲，所以老节点到起点的路永远不变。' },
        body: R`<b>RRT*</b> 多做两件事：新节点在半径 \(r\) 内挑让总路程最短的邻居当父亲；再检查邻居改挂到新节点下是否更短（<b>重连</b>，rewire）。<br>它<b>渐近最优</b>：迭代趋于无穷时路长趋于最短（邻域半径需按节点数合理缩放，本页用固定半径演示）。`,
        bodyS: '新来一个中转站，大家重新算账：谁经过它回家更近，就改走这条。站越建越多，每个人的路越捋越直。',
        one: 'RRT* 择优选父并重连，渐近最优。', next: '几种撒点方法放一起看。',
        knobs: [{ type: 'chips', k: 'alg', label: '算法', opts: [['rrt', 'RRT'], ['star', 'RRT*']], val: 'star' }, { type: 'chips', k: 'max', label: '迭代数', opts: [[500, '500'], [1000, '1000'], [2000, '2000']], val: 2000 }],
        scene: '2d', view: VIEW,
        draw(g, s) {
          room(g);
          if (s.locked) { const r = run({ seed: 1 }); drawTree(g, r.A, 1e9); g.path(r.path, { c: 'green', w: 4 }); ends(g, S0, G0); return; }
          const r = run(s.alg === 'star' ? { seed: 1, star: true, max: s.max } : { seed: 1 }); drawTree(g, r.A, 1e9, 'mut'); if (r.path) g.path(r.path, { c: 'green', w: 5 }); ends(g, S0, G0); s.st = [r.A.P.length, r.path ? L.pathLen(r.path) : 0];
        },
        info: s => s.locked || !s.st ? '' : (s.alg === 'star' ? 'RRT*：节点 ' + s.st[0] : 'RRT（找到即停，迭代数不起作用）：节点 ' + s.st[0]) + '　路长 <b>' + fmt(s.st[1]) + '</b>'
      },
      {
        sec: 'D 修与优', title: '单次查询的总账',
        why: ['要能按任务选方法。', '考试常比较 PRM、RRT、RRT*。', '日常：赶时间先走通，有空再找捷径｜工业现场：先求可行，再在节拍内优化'],
        q: 'PRM、RRT、RRT* 各适合什么？',
        body: R`<table><tr><th></th><th>查询</th><th>完备</th><th>最优</th></tr><tr><td>PRM</td><td>多次</td><td>概率</td><td>否</td></tr><tr><td>RRT</td><td>单次</td><td>概率</td><td>否</td></tr><tr><td>RRT-Connect</td><td>单次</td><td>概率</td><td>否</td></tr><tr><td>RRT*</td><td>单次</td><td>概率</td><td>渐近</td></tr></table>四者都报告不了"不存在"，都怕窄通道。`,
        bodyS: '常跑的地方先画路网；临时一次的任务长棵树；还想更省，就让树不停地改自己。哪种都怕针眼大的缝。',
        one: '单次用 RRT 类；要路越算越短用 RRT*。', next: '窄通道到底难在哪？',
        scene: '2d', view: VIEW,
        draw(g, s, t) { const r = run({ seed: 1, star: true, max: 2000 }), up = 2000 * seg(t, .2, 6); room(g); drawTree(g, r.A, up, 'mut'); if (up >= 2000) g.path(r.path, { c: 'green', w: 4 }); ends(g, S0, G0); }
      }
    ],
    quiz: [
      { q: 'RRT 一轮扩展中，新节点接到哪个节点上？', o: ['树里离随机点最近的节点', '树里离终点最近的那节点', '树里离起点最远那个节点', '树里最晚加入的那个节点'], a: 0, e: '先找最近节点，再朝随机点走一步。' },
      { q: 'RRT 为什么倾向于长向未探索区域？', o: ['每次都先删掉旧的内部节点', '步长会随节点增多自动变大', '未探索区里没有任何障碍物', '边缘节点的最近区域面积大'], a: 3, e: 'Voronoi 偏置。' },
      { q: '目标偏置取 1（次次朝终点）时最大的问题是什么？', o: ['起点终点两棵树交换角色', '找到的路径会比直线更短', '树长得太密导致内存不够', '被障碍挡住后再也绕不开'], a: 3, e: '没有了随机探索，只会反复顶墙。' },
      { q: '抄近路后处理能保证得到最短路吗？', o: ['能，只要原路是树上的路', '不能，它只会让路径变长', '不能，绕行方式基本不变', '能，重复次数足够多就行'], a: 2, e: '它只在现有路附近拉直。' },
      { q: 'RRT* 比 RRT 多做的关键一步是什么？', o: ['重新挑父节点并改接邻居', '把终点换成随机的另一点', '碰撞后沿障碍走完整一圈', '每轮把步长缩小为一半值'], a: 0, e: '选优父节点与重连带来渐近最优。' },
      { q: '什么情况下更应该用单次查询而不是路线图？', o: ['平面环境已知且要精确最短', '需要报告一定没有可行路径', '场景刚变过且只需规划一次', '固定工位一天做上万次任务'], a: 2, e: '建图成本没法摊销。' }
    ],
    drills: [
      { en: R`RRT on an empty plane, ε = 2. Tree contains only (0,0). Random samples in order: (10,0), (2,6). Give the two new nodes and their parents.`, q: '空平面，ε=2，树里只有 (0,0)。随机点依次是 (10,0)、(2,6)。求两个新节点和父节点。画出树。', s: ['第一步：从 (0,0) 朝 (10,0) 走 2，得 (2,0)', '第二步：(2,6) 到 (0,0) 约 6.3，到 (2,0) 为 6', '从 (2,0) 向上走 2'], a: '(2,0)，父 (0,0)；(2,2)，父 (2,0)' },
      { en: R`In RRT*, new node n = (4,0). Neighbour a has cost 3 and is 2 away; neighbour b has cost 4 and is 0.5 away. All edges free. Which parent is chosen, and what is the cost of n?`, q: 'RRT* 新节点 n=(4,0)。邻居 a 代价 3、距离 2；邻居 b 代价 4、距离 0.5。都无碰撞。选谁当父，n 代价多少？', s: ['经 a：3+2=5', '经 b：4+0.5=4.5'], a: '选 b，代价 4.5（比的是总代价，不只是新加那段）' },
      { en: R`Continue: neighbour c has cost 7 and is 1 from n. Is c rewired?`, q: '接上题：邻居 c 现在代价 7，离 n 距离 1。c 要不要改接？', s: ['经 n：4.5+1=5.5', '5.5 < 7'], a: '改接到 n，c 的代价变 5.5，它的子孙一起减 1.5' },
      { en: R`Explain the Voronoi bias of RRT in two sentences.`, q: '用两句话解释 RRT 的 Voronoi 偏置。', s: ['均匀随机点落在某节点最近区域内，该节点就被扩展', '边缘节点的区域大'], a: '扩展概率与区域面积成正比，所以树自动向空白处伸展' }
    ],
    summary: [
      { t: '单次查询', d: '长树探索，连上即停', f: '' },
      { t: 'RRT 一步', d: '随机点、最近节点、走 ε', f: '' },
      { t: 'Voronoi 偏置', d: '空处节点更常扩展', f: '' },
      { t: '双树', d: '交替长并贪心相连', f: '' },
      { t: '抄近路', d: '拉直但不换绕法', f: '' },
      { t: 'RRT*', d: '择优选父加重连，渐近最优', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 7 章 Sampling-Based Algorithms', t: '读单次查询方法和 RRT' },
      { b: 'lavalle', s: '第 5 章', t: '读 rapidly exploring dense trees' }
    ]
  });
})();
