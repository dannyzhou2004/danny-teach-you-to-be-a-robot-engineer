/* IN2138 第 5 章：Voronoi 图。链条：离两边一样远 → 点与点 → 点与线 → 线与线 → 拼成全图 → 三种弧段 → 怎么上图 → 三条性质 → 和可见图比 → 总账 */
(function () {
  const L = LIB_in2138, { seg, fmt, clamp, lerp } = LA;
  const ok = t => '<span class="ok">' + t + '</span>', no = t => '<span class="no">' + t + '</span>';
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const W = [[[2, 1.6], [3.6, 1.4], [3.8, 3], [2.2, 3.2]], [[5.6, 3.4], [7.4, 3.2], [7.6, 4.8], [5.8, 5]], [[6, .8], [7.6, 1], [6.8, 2.2]]];
  const VIEW = { x: [-.15, 10.15], y: [-.15, 6.15] };
  const room = (g, polys) => { g.rect(0, 0, 10, 6, { c: 'gray', w: 3, r: 0 }); polys.forEach(o => L.obst(g, o)); };
  const graphOf = (s, polys) => { const k = JSON.stringify(polys); if (s.gk !== k) { s.gk = k; s.G = L.gvd(10, 6, polys); } return s.G; };
  const drawG = (g, G, o) => G.segs.forEach(e => g.line(...e[0], ...e[1], Object.assign({ c: 'gold', w: 3 }, o)));
  const inObs = (p, polys) => polys.some(o => L.inside(p, o)) || p[0] < 0 || p[0] > 10 || p[1] < 0 || p[1] > 6;
  const cut = (P, k) => { let total = 0; const d = P.slice(1).map((p, i) => D(P[i], p)); d.forEach(x => total += x); let a = k * total; const out = [P[0]]; for (let i = 0; i < d.length; i++) { if (a >= d[i]) { out.push(P[i + 1]); a -= d[i]; } else { const u = a / (d[i] || 1); out.push([lerp(P[i][0], P[i + 1][0], u), lerp(P[i][1], P[i + 1][1], u)]); break; } } return out; };
  const inRoom = p => [clamp(p[0], .05, 9.95), clamp(p[1], .05, 5.95)];
  const probeRings = (g, p, polys) => { const n = L.near(p, L.sites(10, 6, polys)).slice(0, 2); n.forEach((x, i) => { g.line(...p, ...x.q, { c: i ? 'purple' : 'blue', w: 2, dash: [5, 4] }); g.dot(...x.q, { r: 5, c: i ? 'purple' : 'blue' }); }); g.circle(...p, n[0].d, { c: 'blue', w: 2 }); return n; };
  /* 第 7 步起终点 */
  const S7 = [.7, 3.6], G7 = [9.3, 3];

  RCI.chapter(5, {
    title: 'Voronoi 图', en: 'Voronoi Diagram',
    intro: {
      need: '第 3 章的 brushfire（离墙步数），第 4 章的可见图。会量两点距离就够。',
      goals: ['在给定坐标上画出两点、点与线、两条线之间的等距线', '说出广义 Voronoi 图由哪几种弧段组成', '解释可达、连通、可离开三条性质', '比较 Voronoi 路和可见图路的长短与安全距离']
    },
    steps: [
      {
        sec: 'A 等距线', title: '两边一样远的地方',
        why: ['第 4 章的最短路贴着墙角，传感器稍有误差就撞上。', '想离障碍尽量远，先要知道什么叫"居中"。', '日常：过窄胡同时人自然走在正中间｜工业现场：仓库过道里的小车常沿中线行驶'],
        q: '一个点怎样才算离周围障碍"尽量远"？',
        body: R`拖动机器人点。蓝圆碰到<b>最近的</b>障碍（墙也算障碍），紫虚线指向第二近的。<br>两个距离不一样时，朝远离最近者的方向挪，最近距离还能变大。<b>两个距离相等</b>时就停在了"脊线"上，这正是第 3 章两股野火相撞的地方。`,
        bodyS: '站在两堵墙之间：离左墙近就往右挪一步，安全余量变大；挪到左右一样远就不用再挪了。到处找这种"正中间"的点，连起来是一张网。',
        one: '到最近两个障碍等距处，是局部最宽敞的地方。', next: '最简单的情形：只有两个点，等距的点组成什么？',
        drag: '拖绿点',
        scene: '2d', view: VIEW,
        init(s) { s.p = [4.6, 4]; },
        draw(g, s) {
          s.p = inRoom(s.p); room(g, W); if (!inObs(s.p, W)) probeRings(g, s.p, W);
          g.handle('p', s.p, { c: 'green', r: 9 });
        },
        info: s => { if (inObs(s.p, W)) return no('点在障碍里'); const n = L.near(s.p, L.sites(10, 6, W)); return '最近 <b>' + fmt(n[0].d) + '</b>　第二近 ' + fmt(n[1].d) + (n[1].d - n[0].d < .08 ? '　' + ok('几乎相等') : ''); }
      },
      {
        sec: 'A 等距线', title: '两个点之间',
        why: ['柱子、桌腿这类小障碍可以当成点。', '这是最基本的一种弧段，考试画图从它开始。', '日常：两家便利店之间的分界线，各自离哪家近｜工业现场：按最近基站划分覆盖区'],
        q: '到两个点距离相等的点组成什么？',
        body: R`到点 \(A\)、\(B\) 等距的点组成线段 \(AB\) 的<b>垂直平分线</b>：过中点、与 \(AB\) 垂直的直线。<br>直线两边各归一个点。拖两个蓝点看它怎么转。<br>手画时：先标中点，再画垂线。`,
        bodyS: '两个人各站一处喊话，哪边先听到就归哪边。正好同时听到的位置排成一条直线，刚好从两人连线中间垂直穿过。',
        one: '两点的等距线是连线的垂直平分线。', next: '一个是点、一个是墙，分界线是什么样？',
        drag: '拖两个蓝点',
        ex: { q: R`写出点 (0,0) 和 (4,2) 的等距线方程。`, s: [R`中点 (2,1)`, R`\(AB\) 斜率 0.5，垂线斜率 −2`, R`\(y-1=-2(x-2)\)`], a: 'y = −2x + 5' },
        scene: '2d', view: { x: [-1, 9], y: [-1, 5] },
        init(s) { s.a = [2, 1]; s.b = [6, 3]; },
        draw(g, s) {
          g.grid(1); const m = [(s.a[0] + s.b[0]) / 2, (s.a[1] + s.b[1]) / 2], d = [s.b[0] - s.a[0], s.b[1] - s.a[1]], n = Math.hypot(...d) || 1, u = [-d[1] / n * 12, d[0] / n * 12];
          g.line(...s.a, ...s.b, { c: 'mut', dash: [5, 5] }); g.line(m[0] - u[0] / 3, m[1] - u[1] / 3, m[0] + u[0] / 3, m[1] + u[1] / 3, { c: "gold", w: 4 }); g.dot(...m, { r: 5, c: 'white' });
          g.handle('a', s.a, { c: 'blue', r: 9 }); g.handle('b', s.b, { c: 'blue', r: 9 });
          g.text(s.a[0], s.a[1], 'A', { bold: 1, dy: 20 }); g.text(s.b[0], s.b[1], 'B', { bold: 1, dy: 20 });
        },
        info: s => 'A (' + fmt(s.a[0], 1) + ', ' + fmt(s.a[1], 1) + ')　B (' + fmt(s.b[0], 1) + ', ' + fmt(s.b[1], 1) + ')　中点 (' + fmt((s.a[0] + s.b[0]) / 2, 1) + ', ' + fmt((s.a[1] + s.b[1]) / 2, 1) + ')'
      },
      {
        sec: 'A 等距线', title: '一根柱子和一面墙',
        why: ['障碍多数有边也有角，点和边会同时出现。', '这种情形考试常让画。', '日常：广场上一根灯柱和一面围墙之间走中间｜工业现场：走廊里墙边立着柱子，是常见场景'],
        q: '到一个点和一条直线等距的点组成什么？',
        g: { q: '地面是一面直墙，墙外有一根细柱子。到柱子和到墙一样远的所有位置，连起来是什么形状？', o: ['以柱子为圆心的圆', '一条与墙平行的直线', '一条向上弯的抛物线'], a: 2, why: '正对柱子处中点最靠近墙；往两侧走离柱子越来越远，要离墙更高才能追平，于是两边翘起来。' },
        body: R`取墙为 \(y=0\)，柱子在 \((0,p)\)。条件"到两者等距"
\[\sqrt{x^2+(y-p)^2}=y\;\Rightarrow\;y=\frac{x^2+p^2}{2p}\]
是一条<b>抛物线</b>：最低点在柱子与墙正中间，高 \(p/2\)。拖柱子上下移动：越靠近墙，抛物线越尖。`,
        bodyS: '柱子正下方，走到一半高就两边一样远。往旁边挪，离柱子远了，得再往上走才能补回来，于是分界线像碗一样翘起。',
        one: '点和直线的等距线是抛物线。', next: '两面墙之间呢？',
        drag: '上下拖柱子',
        ex: { q: R`柱子在 (0,2)，墙是 y = 0。求 x = 0、2、4 处分界线的高度。`, s: [R`\(y=x^2/4+1\)`], a: '1、2、5' },
        scene: '2d', view: { x: [-5, 5], y: [-.6, 5.4] },
        init(s) { s.h = [0, 2]; },
        draw(g, s, t) {
          g.grid(1); g.line(-6, 0, 6, 0, { c: 'ink', w: 5 });
          const p = clamp(s.h[1], .4, 4); s.h = [0, p];
          if (!s.locked) {
            g.path(LA.range(101, i => { const x = -5 + i / 10; return [x, (x * x + p * p) / (2 * p)]; }).filter(q => q[1] <= 5.4), { c: "gold", w: 4 });
            const x = 3.5 * Math.sin(t * .8), y = (x * x + p * p) / (2 * p);
            g.line(0, p, x, y, { c: 'blue', w: 2, dash: [5, 4] }); g.line(x, 0, x, y, { c: 'purple', w: 2, dash: [5, 4] }); g.dot(x, y, { r: 6, c: 'green' });
          } else g.text(2.6, 2.6, '？', { c: 'mut', fs: 34, bold: 1 });
          g.handle('h', s.h, { c: 'blue', r: 10 }); g.text(0, p, '柱', { bold: 1, dy: -20 }); g.text(4.4, 0, '墙', { bold: 1, dy: 18 });
        },
        info: s => s.locked ? '' : '最低点高 p/2 = <b>' + fmt(s.h[1] / 2) + '</b>'
      },
      {
        sec: 'A 等距线', title: '两面墙之间',
        why: ['长走廊、墙角都是两条边夹出来的。', '有了这第三种弧段，任何多边形场景都能拼出来。', '日常：折纸时把两条边对齐，折痕就是这条线｜工业现场：扫地机在墙角沿对角线进出'],
        q: '到两条直线等距的点组成什么？',
        body: R`两条直线<b>相交</b>时，等距线是它们的<b>角平分线</b>；<b>平行</b>时是正中间那条平行线。<br>拖旋钮改两墙夹角：黄线始终把角分成两半。<br>墙 \(x=0\) 与 \(y=0\) 的平分线就是 \(y=x\)。`,
        bodyS: '墙角里放一个球，球同时贴着两面墙时，球心一定在墙角正中那条斜线上。两面墙平行时，球心在过道中线上。',
        one: '两条边的等距线是角平分线或中线。', next: '三种弧段拼在一起，整个房间长什么样？',
        scene: '2d', view: { x: [-.5, 8.5], y: [-.8, 6.8] },
        knobs: [{ k: 'a', label: '两墙夹角', min: 0, max: 90, step: 15, val: 45, unit: '°' }],
        draw(g, s) {
          g.grid(1);
          if (s.a === 0) { g.line(0, 0, 8, 0, { c: 'ink', w: 5 }); g.line(0, 4, 8, 4, { c: 'ink', w: 5 }); g.line(0, 2, 8, 2, { c: 'gold', w: 4 }); g.circle(4, 2, 2, { c: 'blue', w: 2 }); return; }
          const a = s.a * Math.PI / 180, h = a / 2; g.line(0, 0, 9 * Math.cos(0), 0, { c: 'ink', w: 5 }); g.line(0, 0, 9 * Math.cos(a), 9 * Math.sin(a), { c: 'ink', w: 5 });
          g.line(0, 0, 9 * Math.cos(h), 9 * Math.sin(h), { c: 'gold', w: 4 });
          const d = 4.5, c = [d * Math.cos(h), d * Math.sin(h)]; g.circle(...c, d * Math.sin(h), { c: 'blue', w: 2 }); g.dot(...c, { r: 6, c: 'green' });
        },
        info: s => s.a === 0 ? '两墙平行：黄线是中线' : '黄线与每面墙夹 <b>' + fmt(s.a / 2, 1) + '°</b>'
      },
      {
        sec: 'B 拼全图', title: '整个房间的等距网',
        why: ['规划要的是整张网，单段弧线不够。', '程序照着"最近的障碍在哪里换人"就能画出它。', '日常：城市里按最近消防站划分辖区，边界连成网｜工业现场：清洗机器人把中线网当主干道'],
        q: '房间里所有"换人"的地方连起来是什么？',
        body: R`<b>广义 Voronoi 图</b>（GVD）：到<b>最近的两个障碍</b>等距的点的全体。"广义"指障碍可以是多边形和墙，不只是点。<br>每个障碍占一块地盘，边界就是黄线。房间的四面墙各算一个障碍，所以墙角处有斜线。拖橙色三角形，整张网当场重算。<br>画面里是在细网格上找"最近者换人"的位置。`,
        bodyS: '给每个障碍涂一种颜色，地上每一点刷成离它最近那个障碍的颜色。两种颜色交界的线全部描出来，就是这张网。',
        one: '最近障碍换人的分界线连起来就是 GVD。', next: '这张网上的线，什么时候直、什么时候弯？',
        drag: '拖小三角形',
        note: '网是在 0.1 m 间隔的网格上插值画出的，交点处有厘米级误差。',
        scene: '2d', view: VIEW,
        init(s) { s.c = [6.8, 1.33]; },
        draw(g, s) {
          const c = [clamp(s.c[0], 4.9, 8.6), clamp(s.c[1], .7, 2.2)]; s.c = c;
          const P = [W[0], W[1], L.shift(W[2], [c[0] - 6.8, c[1] - 1.33])]; room(g, P.slice(0, 2)); L.cobst(g, P[2], { fa: .4 });
          drawG(g, graphOf(s, P)); g.handle('c', s.c, { c: 'gold', r: 8 });
        },
        info: () => '黄线：广义 Voronoi 图'
      },
      {
        sec: 'B 拼全图', title: '认出每一段是什么',
        why: ['考试画图不靠电脑，要按最近特征逐段判断。', '知道三种组合，就能徒手画出整张网。', '日常：看地图上的分界线能猜出两边是什么｜工业现场：人工核对规划器输出时按段检查'],
        q: '每一段弧是由哪两种特征决定的？',
        body: R`障碍上离你最近的地方只有两类：<b>边的中段</b>或<b>顶点</b>。<br>边对边：直线（角平分线或中线）。<br>边对点：抛物线。<br>点对点：直线（垂直平分线）。<br>拖绿点沿黄线走，读出此处是哪一类。`,
        bodyS: '走在中线上，左右各盯住最近的那一处：两边都是平墙，路是直的；一边墙一边尖角，路是弯的；两边都是尖角，又是直的。',
        one: '边边直、点点直、点边弯。', next: '机器人不站在网上时，怎么上去？',
        drag: '拖绿点，它会吸到黄线上',
        scene: '2d', view: VIEW,
        init(s) { s.p = [5, 2.6]; },
        draw(g, s) {
          room(g, W); const G = graphOf(s, W), p = inRoom(s.p); let q = G.nodes[0]; G.nodes.forEach(n => { if (D(n, p) < D(q, p)) q = n; });
          s.q = q; drawG(g, G, { w: 2, a: .8 }); probeRings(g, q, W); g.handle('p', q, { c: 'green', r: 9 });
        },
        info: s => { if (!s.q) return ''; const n = L.near(s.q, L.sites(10, 6, W)), a = n[0].kind, b = n[1].kind; return a === 'edge' && b === 'edge' ? '边 + 边：<b>直线段</b>' : a === 'vertex' && b === 'vertex' ? '点 + 点：<b>直线段</b>' : '点 + 边：<b>抛物线段</b>'; }
      },
      {
        sec: 'C 当路网', title: '从起点爬上网',
        why: ['起点和终点通常不在黄线上。', '上网的办法必须简单、保证不撞。', '日常：进了地铁站先走到最近的站台｜工业现场：机器人启动后先上到过道中线再出发'],
        q: '从任意一点怎样安全地走到网上？',
        g: { q: '机器人停在某堵墙附近，不在黄线上。想保证越走越安全地走到黄线上，该往哪边走？', o: ['朝着终点的方向直走', '背着最近的障碍直走', '沿着最近障碍的边走'], a: 1, why: '背离最近者走，到它的距离一直增大，直到另一个障碍变得同样近，这时正好踩上黄线。' },
        body: R`沿<b>离最近障碍的距离增大最快</b>的方向走，也就是背着最近点直走。走到第二个障碍同样近时停下：已在 GVD 上。<br>这条性质叫<b>可达性</b>（accessibility）：任一自由点都能这样上网。<br>拖起点，看蓝色的爬升段。`,
        bodyS: '离墙太近就背对着墙往外走。走着走着，对面的东西变得和身后的墙一样近，这时你正站在中线上。',
        one: '背离最近障碍走，总能走上 GVD。', next: '上了网，一定能走到终点附近吗？',
        drag: '拖蓝点起点',
        scene: '2d', view: VIEW,
        init(s) { s.a = [.25, 2.4]; },
        draw(g, s, t) {
          s.a = inRoom(s.a); room(g, W); if (s.locked) { g.handle('a', s.a, { c: 'blue', r: 9 }); return; }
          drawG(g, graphOf(s, W), { w: 2, a: .7 });
          if (!inObs(s.a, W)) { const P = L.climb(s.a, L.sites(10, 6, W)); g.path(cut(P, seg(t % 5, .3, 3)), { c: 'blue', w: 5 }); g.dot(...P[P.length - 1], { r: 5, c: 'green' }); }
          g.handle('a', s.a, { c: 'blue', r: 9 });
        },
        info: s => inObs(s.a, W) ? no('起点在障碍里') : ''
      },
      {
        sec: 'C 当路网', title: '上网、沿网、下网',
        why: ['能当路网的东西要满足三条，缺一条规划就会失败。', '三条合起来保证任意起终点之间都能规划。', '日常：出门先上主路，走到目的地附近再拐进小巷｜工业现场：多车共用中线网时按这三段调度'],
        q: '一张路网要具备哪三条性质？',
        body: R`<b>路线图</b>（roadmap）要求：<br>1. <b>可达</b>：起点能走到网上。<br>2. <b>连通</b>：同一片自由空间里，网自己是连在一起的。<br>3. <b>可离开</b>（departability）：从网上能走到终点（终点爬升段倒着走）。<br>绿路三段拼成。拖起终点。`,
        bodyS: '公路网要好用：家门口能开上去，路和路之间连得通，到了地方能开下来。三样都有，任何两个地址之间就有路。',
        one: '可达、连通、可离开，三者齐备才是路线图。', next: '这条绿路比第 4 章的最短路差多少、好在哪？',
        drag: '拖起点和终点',
        scene: '2d', view: VIEW,
        init(s) { s.a = [1.5, .5]; s.b = [9, 5.4]; },
        draw(g, s, t) {
          s.a = inRoom(s.a); s.b = inRoom(s.b); room(g, W); const G = graphOf(s, W); drawG(g, G, { w: 2, a: .55 });
          if (!inObs(s.a, W) && !inObs(s.b, W)) { const r = L.gvdPath(G, s.a, s.b); if (r) { g.path(cut(r.path, seg(t % 7, .2, 4.5)), { c: 'green', w: 5 }); g.path(r.up, { c: 'blue', w: 3 }); g.path(r.down, { c: 'purple', w: 3 }); } }
          g.handle('a', s.a, { c: 'blue', r: 9 }); g.handle('b', s.b, { c: 'purple', r: 9 });
        },
        info: s => { if (inObs(s.a, W) || inObs(s.b, W)) return no('端点在障碍里'); const r = L.gvdPath(graphOf(s, W), s.a, s.b); return r ? '路长 <b>' + fmt(r.len) + '</b>　蓝：上网　紫：下网' : no('没有路'); }
      },
      {
        sec: 'D 比一比', title: '和最短路比一比',
        why: ['两种路网各有所长，考题常让比较。', '选哪种取决于更怕绕远还是更怕碰撞。', '日常：赶时间抄小道，下雨天走大路｜工业现场：载货时走中线，空车时走捷径'],
        q: '沿这张网走过一道缝时，离墙有多远？',
        g: { q: '两个货架之间的缝宽 1 米，Voronoi 图的一段正穿过它。沿这段走，在缝里离两边货架各有多远？', o: ['两边各 0.5 米，是最大值', '约 0.2 米，看机器人大小', '紧贴其中一侧，约 0 米'], a: 0, why: '中线处两边相等，各占一半。往任何一侧偏，离那一侧就更近，所以它是这道缝里最好的余量。' },
        body: R`切换两种路。可见图路最短，但<b>贴着角</b>，间距 0。Voronoi 路长一些，但在每个通道里都走<b>正中间</b>。<br>另一个区别：可见图需要顶点坐标；GVD 只需要"最近障碍在哪个方向"，测距传感器就能提供，所以可以边走边建。`,
        bodyS: '抄近路的人蹭着墙角走，省步数但容易刮衣服。走中线的人多走几步，两边都有余地。机器人载着货时更该选后者。',
        one: 'Voronoi 路更长但间距最大。', next: '这张网保证了什么、代价多大？',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '路', opts: [['v', 'Voronoi 路'], ['s', '最短路（可见图）']], val: 'v' }],
        draw(g, s) {
          room(g, W);
          if (s.locked) { g.dot(...S7, { r: 7, c: 'blue', ring: 'white' }); g.dot(...G7, { r: 7, c: 'purple', ring: 'white' }); g.text(S7[0], S7[1], '起', { c: 'blue', bold: 1, dy: 20 }); g.text(G7[0], G7[1], '终', { c: 'purple', bold: 1, dy: 20 }); return; }
          const G = graphOf(s, W), r = L.gvdPath(G, S7, G7), v = L.dijkstra(L.vgraph(S7, G7, W), true);
          if (s.m === 'v') { drawG(g, G, { w: 2, a: .5 }); g.path(r.path, { c: 'green', w: 5 }); } else g.path(v.path, { c: 'green', w: 5 });
          g.dot(...S7, { r: 7, c: 'blue', ring: 'white' }); g.dot(...G7, { r: 7, c: 'purple', ring: 'white' });
        },
        info: s => { if (s.locked) return ''; const G = graphOf(s, W), r = L.gvdPath(G, S7, G7), v = L.dijkstra(L.vgraph(S7, G7, W), true); return s.m === 'v' ? '路长 <b>' + fmt(r.len) + '</b>　中间段离障碍最近 ' + fmt(L.clearance(r.mid, W, 10, 6)) : '路长 <b>' + fmt(v.len) + '</b>　离障碍最近 0'; }
      },
      {
        sec: 'D 比一比', title: 'Voronoi 图算总账',
        why: ['考试要能报出这种方法的长处和短处。', '三维里它不再是一张线网，要另想办法。', '日常：中线走法安全，但总要绕一点｜工业现场：常把它当骨架，再把拐弯处磨圆'],
        q: 'Voronoi 路线图保证了什么？',
        body: R`<table><tr><th>问题</th><th>回答</th></tr><tr><td>完备</td><td>是（平面、地图已知）</td></tr><tr><td>最优</td><td>不是最短；间距最大</td></tr><tr><td>代价</td><td>点障碍 \(O(n\log n)\)；网格版正比于格子数</td></tr><tr><td>失败</td><td>三维里等距处是曲面，不是线网</td></tr></table>三维要改用到<b>三个</b>障碍等距的曲线。`,
        bodyS: '优点：离什么都远，出点误差也不怕。缺点：路绕；在空旷大厅里还会硬走到正中间，多费腿。',
        one: '完备、间距最大、不最短。', next: '下一章换个思路：把空地切成一块块，再看块与块怎么相邻。',
        mis: 'Voronoi 路离障碍远，所以更短——它用长度换间距，通常比可见图路长。',
        scene: '2d', view: VIEW,
        draw(g, s, t) { room(g, W); const G = graphOf(s, W), r = L.gvdPath(G, S7, G7); drawG(g, G, { w: 2, a: .7 }); g.path(r.path, { c: 'green', w: 5 }); const P = cut(r.path, seg(t % 6, .3, 5.5)); g.circle(...P[P.length - 1], .2, { fill: 'green', fa: .9, c: 'white' }); },
        info: () => ''
      }
    ],
    quiz: [
      { q: '完全已知的平面地图上，广义 Voronoi 图由满足什么条件的点组成？', o: ['到全部顶点距离相等', '能看见两个障碍顶点', '到起点和终点一样远', '到最近两个障碍等距'], a: 3, e: '判据只看最近的两个障碍。' },
      { q: '一个障碍的顶点和另一个障碍的一条边决定的弧段是什么形状？', o: ['连接两者的直线段', '以顶点为心的圆弧', '两端翘起的抛物线', '沿着该边的平行线'], a: 2, e: '到一点与一直线等距的轨迹是抛物线。' },
      { q: '两面平行的长墙之间没有别的东西，它们的等距线是什么？', o: ['一条斜穿走廊的对角线', '一串交替弯曲的半圆弧', '两条各自贴墙的平行线', '正中间的一条平行直线'], a: 3, e: '平行直线的等距线是正中间的平行线。' },
      { q: '路线图的"可离开性"指什么？', o: ['起点能安全地走到网上', '从网上能安全地走到终点', '网上任一点能原路退回起点', '网上任意两点能互相到达'], a: 1, e: '起点上网是可达，网内互通是连通，下网到终点是可离开。' },
      { q: '与可见图路线相比，沿 Voronoi 图走的主要代价是什么？', o: ['对传感器误差更加敏感', '只能走横和竖两个方向', '必须贴着障碍顶点拐弯', '路程通常明显更长一些'], a: 3, e: '它离障碍远，换来的是绕路。' },
      { q: '一台只有测距传感器、没有地图的机器人，为什么仍可能沿这种网前进？', o: ['只需比较周围最近障碍的距离', '网的形状与障碍摆放无关系', '它不需要知道任何距离读数', '传感器能直接给出终点坐标'], a: 0, e: '保持到两侧最近障碍等距即可局部跟随，属于只靠局部信息的做法。' }
    ],
    drills: [
      {
        en: R`Point obstacles at A(0,0) and B(4,2). Draw the set of points equidistant from A and B for 0 ≤ x ≤ 4 and give its equation.`,
        q: '点障碍 A(0,0)、B(4,2)。画出 0 ≤ x ≤ 4 内到两者等距的点，写出方程。',
        s: ['中点 (2,1)', R`垂线斜率 \(-4/2=-2\)`], a: 'y = −2x + 5，x = 0 时 y = 5，x = 4 时 y = −3'
      },
      {
        en: R`A wall is the line y = 0, a thin pillar stands at (0,4). Sketch the bisector for −4 ≤ x ≤ 4 and give three points on it.`,
        q: '墙是直线 y = 0，细柱子在 (0,4)。画出 −4 ≤ x ≤ 4 上的等距线，给出三个点。',
        s: [R`\(y=(x^2+16)/8\)`], a: '(0,2)、(4,4)、(−4,4)'
      },
      {
        en: R`An empty square room [0,6]×[0,6]; each of the four walls is a separate obstacle. Draw the generalized Voronoi diagram.`,
        q: '空的正方形房间 [0,6]×[0,6]，四面墙各算一个障碍。画出广义 Voronoi 图。',
        s: ['相邻两墙：角平分线', '对面两墙在中心点才同时最近'], a: '两条对角线：(0,0)–(6,6) 与 (0,6)–(6,0)'
      },
      {
        en: R`For a corridor between the walls y = 0 and y = 4, what is the Voronoi edge and what clearance does a robot following it have?`,
        q: '走廊两面墙是 y = 0 与 y = 4。Voronoi 边是什么？沿它走的机器人间距多大？',
        s: ['平行墙取中线'], a: '直线 y = 2，离两墙各 2'
      }
    ],
    summary: [
      { t: 'GVD', d: '到最近两个障碍等距的点', f: '' },
      { t: '点与点', d: '垂直平分线', f: '' },
      { t: '点与线', d: '抛物线', f: 'y=(x^2+p^2)/2p' },
      { t: '线与线', d: '角平分线或中线', f: '' },
      { t: '路线图三性质', d: '可达、连通、可离开', f: '' },
      { t: '取舍', d: '间距最大，路更长；三维成曲面', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 5 章 Roadmaps', t: '按索引查 generalized Voronoi diagram 和 accessibility' },
      { b: 'lavalle', s: '第 6 章', t: '读最大间距路线图' }
    ]
  });
})();
