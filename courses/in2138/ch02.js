/* IN2138 第 2 章：Bug 算法。链条：撞墙何时离开 → 机器人知道什么 → Bug1 → Bug2 → 谁更短 → 上界 → 走不到 → 测距 → 切线 Bug → 总结 */
(function () {
  const L = LIB_in2138, D = L.D, { seg, fmt, clamp } = LA;
  const ok = t => '<span class="ok">' + t + '</span>', no = t => '<span class="no">' + t + '</span>';
  const SQ = L.rect(4, 2, 6, 6), S0 = [0, 3], G0 = [10, 3];
  /* Bug0 会兜圈的地图 */
  const HOOK = [[8, 0], [9, 0], [9, 7], [0, 7], [0, 6], [8, 6]], HS = [-1.5, 2.5], HG = [10.5, 2.5];
  /* Bug2 比 Bug1 长的地图 */
  const SPIRAL = [[2, 2], [3, 2], [3, 4], [5, 4], [5, 7], [0, 7], [0, 0], [7, 0], [7, 4], [8, 4], [8, 0], [9, 0], [9, 5], [6, 5], [6, 1], [1, 1], [1, 6], [4, 6], [4, 5], [2, 5]], PS = [-1.5, .5], PG = [2.5, 5.5];
  const TWO = [L.rect(2.5, 1, 4, 4.6), [[6, 2], [8, 3], [7.4, 5], [5.8, 4.4]]], TG = [10, 3.4];
  const UU = [[3, 1], [7, 1], [7, 7], [3, 7], [3, 6], [6, 6], [6, 2], [3, 2]], UG = [9, 4], UH = L.hit([0, 4], UG, [UU]), UR = 1.5;
  const COL = { go: 'blue', wall: 'orange', back: 'purple' };
  const cen = P => [LA.mean(P.map(v => v[0])), LA.mean(P.map(v => v[1]))];
  const overlap = (A, B) => A.some((a, i) => L.cuts(a, A[(i + 1) % A.length], B).length) || L.inPoly(A[0], B) || L.inPoly(B[0], A);
  /* 画地图、路径、撞击点 H 和离开点 L；u = 走了多少米 */
  const world = (g, polys) => polys.forEach(P => L.obst(g, P));
  const ends = (g, a, b) => { g.line(...a, ...b, { c: 'mut', dash: true, w: 1.2 }); g.dot(...a, { r: 7, c: 'blue', label: 'q_I', dy: 18 }); g.dot(...b, { r: 7, c: 'gold', label: 'q_G', dy: 18 }); };
  const drawPath = (g, res, u) => {
    const { out, end } = L.cut(res.segs, u); out.forEach(s => g.path(s.P, { c: COL[s.m], w: s.m === 'back' ? 3 : 4, dash: s.m === 'back' ? [7, 4] : false }));
    let acc = 0; const at = []; res.segs.forEach(s => { acc += LA.sum(s.P.slice(1).map((q, i) => D(s.P[i], q))); at.push(acc); });
    res.ev.forEach(e => { const seen = res.segs.some((s, i) => at[i] <= u + 1e-6 && D(s.P[s.P.length - 1], e.p) < 1e-6); if (seen) { g.dot(...e.p, { r: 5, c: e.t === 'H' ? 'red' : 'green' }); g.text(e.p[0], e.p[1], e.t + e.i, { c: e.t === 'H' ? 'red' : 'green', bold: 1, dx: e.t === 'H' ? -16 : 16, dy: -12 }); } });
    g.dot(...end, { r: 7, c: 'ink', ring: 'white' });
  };
  /* 走到哪：动画和旋钮取小的那个 */
  const prog = (res, s, t, dur = 5) => res.len * Math.min(s.k / 100, seg(t, .3, dur));
  const kKnob = { k: 'k', label: '走到哪', min: 0, max: 100, step: 1, val: 100, fmt: v => v + '%' };
  /* 可拖动的起点、终点、障碍 */
  const initW = (s, start, goal, polys) => { s.a = start.slice(); s.b = goal.slice(); s.base = polys; s.c = polys.map(cen); };
  const polysOf = s => s.base.map((P, i) => { const c = cen(P); return L.shift(P, [s.c[i][0] - c[0], s.c[i][1] - c[1]]); });
  const handles = (g, s) => { g.handle('a', s.a, { c: 'blue' }); g.handle('b', s.b, { c: 'gold' }); s.c.forEach((c, i) => g.handle('o' + i, c, { c: 'gray', r: 7 })); };
  const bad = (s, polys) => polys.some(P => L.inPoly(s.a, P) || L.inPoly(s.b, P)) ? '起点或终点落在障碍里了，拖出来' : polys.length > 1 && polys.some((P, i) => polys.slice(i + 1).some(Q => overlap(P, Q))) ? '两个障碍重叠了，拖开' : '';
  const memo = (s, kind, turn = 'L') => { const P = polysOf(s), key = kind + turn + JSON.stringify([s.a, s.b, P]); if (s.key !== key) { s.key = key; s.res = bad(s, P) ? null : L.bug(kind, s.a, s.b, P, turn); } return s.res; };
  const stat = (s, res) => !res ? no(bad(s, polysOf(s))) : (res.ok ? '路长 <b>' + fmt(res.len) + '</b>，直线距离 ' + fmt(res.D) : no('报告：走不到'));

  RCI.chapter(2, {
    title: 'Bug 算法', en: 'Bug Algorithms',
    intro: {
      need: '第 1 章的"机器人缩成一个点"。两点距离用勾股定理；多边形周长就是各边长度相加。',
      goals: ['在给定坐标的地图上画出 Bug1 和 Bug2 的路线并算路长', '写出两种算法的路长上界，知道什么时候哪个更好', '说明算法怎样发现终点走不到', '讲清切线 Bug 怎样利用测距传感器']
    },
    steps: [
      {
        sec: 'A 只会碰', title: '撞墙以后，什么时候离开',
        why: ['机器人进了一间没见过的屋子去拿杯子，手里没有地图，第 1 章的办法全用不上。', '需要一套只看眼前就能决定下一步、而且保证到得了的规则。', '日常：摸黑找门，手扶着墙走｜工业现场：清扫机器人撞到货架后沿边绕过去'],
        q: '只知道终点在哪个方向，撞上障碍后该怎么走？',
        g: { q: '规则是：朝终点直走；撞墙就贴着墙走；一发现朝终点能走出一段，就离开墙。这样一定能到吗？', o: ['一定能到，每次都往终点走', '不一定，只有弯曲的墙才会困住它', '不一定，可能回到老地方兜圈'], a: 2, why: '离开墙的那个拐角离终点反而更远，直奔终点又撞回原来那面墙，走过的路一遍遍重复。' },
        body: R`这套规则常叫 <b>Bug0</b>：朝目标走 → 撞上就沿边界走 → 能朝目标走就离开。画面里机器人撞上竖墙后沿墙走，只要朝终点能走出 2.5 m 就离开，结果又撞回同一面竖墙。<br>它的毛病是<b>不记事</b>：不知道自己来过。要保证到达，至少得记住几个点和几个距离。<br><b style="color:#5b9bff">蓝</b>：直奔目标；<b style="color:#ffa24d">橙</b>：沿边界。`,
        bodyS: '蒙着眼的人只认一个方向："目标在那边"。碰到墙就摸着走，摸到能迈向目标的地方就撒手。在有凹角的屋子里，他撒手后又走回同一面墙，一圈接一圈，自己还不知道。',
        one: '不记事的贴墙走法会兜圈子。', next: '那机器人到底能记住什么、感觉到什么？',
        mis: '每次离开墙都在朝终点走，所以一定越来越近——离开之前沿墙走的那段可能让它离终点更远。',
        scene: '2d', view: { x: [-2.2, 11.2], y: [-.4, 7.4] },
        draw(g, s, t) {
          world(g, [HOOK]); ends(g, HS, HG);
          if (s.locked) return;
          if (!s.res) s.res = L.bug('bug0', HS, HG, [HOOK], 'L');
          drawPath(g, s.res, s.res.len * seg(t % 9, .3, 7));
          if (t % 9 > 7) g.text(4, 4.8, '又撞回同一面墙', { c: 'red', bold: 1, fs: 16 });
        }
      },
      {
        sec: 'A 只会碰', title: '机器人知道什么',
        why: ['算法只能用机器人真正拿得到的信息，先把它们列清。', '这些假设决定了算法在哪些机器上能用。', '日常：手机指南针只告诉你方向和距离，不告诉你路上有什么｜工业现场：带防撞条和定位器的搬运车'],
        q: '在没有地图时，可以假设机器人拥有什么？',
        body: R`Bug 算法的假设：<br>① 机器人是一个<b>点</b>（第 1 章长胖以后的构型空间）。<br>② 它知道自己的位置和终点坐标，所以随时能算方向和距离。<br>③ 只有<b>接触传感器</b>：碰到才知道有障碍，并能贴着走。<br>④ 障碍个数有限，每个大小有限。<br>拖动机器人和终点，看它手里的全部信息。`,
        bodyS: '一个人在大雾里找灯塔：他有个仪器，报"灯塔在东北方向，还有 30 米"；脚下的石头要踢到了才知道。除此之外什么都看不见。',
        one: '知道自己和终点在哪，障碍要碰到才知道。', next: '有了这些，怎样走才不兜圈？',
        note: '真实机器人的定位有误差，误差怎么补在第 11 章以后。',
        drag: '拖蓝点和金点',
        scene: '2d', view: { x: [-.5, 10.5], y: [-.3, 6.5] },
        init(s) { s.a = [3.3, 3]; s.b = [9, 4.5]; },
        draw(g, s) {
          const d = L.distPoly(s.a, SQ), touch = d < .2;
          if (touch) L.obst(g, SQ, { fill: 'red', c: 'red', fa: .25 }); else g.poly(SQ, { c: 'mut', dash: true, w: 1.5 });
          g.text(5, 5, touch ? '碰到了' : '看不见', { c: touch ? 'red' : 'mut', bold: 1 });
          g.arrow(...s.a, ...s.b, { c: 'green', w: 2.5 }); g.circle(...s.a, .2, { c: 'ink', w: 1.5 }); g.text(s.b[0], s.b[1], '终点', { c: 'gold', bold: 1, dy: 20 });
          g.handle('a', s.a, { c: 'blue' }); g.handle('b', s.b, { c: 'gold' });
        },
        info: s => '到终点距离 <b>' + fmt(D(s.a, s.b)) + '</b>，方向 ' + fmt(Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) * 180 / Math.PI, 0) + '°<br>接触传感器：' + (L.distPoly(s.a, SQ) < .2 ? no('碰到') : ok('没碰到'))
      },
      {
        sec: 'B 两种走法', title: 'Bug1：先绕一整圈再决定',
        why: ['要不兜圈，就得在离开时比之前更接近终点。', '最稳妥的做法：把这个障碍看全，从离终点最近的地方走。', '日常：绕着一栋楼走一圈，记住哪个门离目的地最近｜工业现场：适合容错要求高、路长不敏感的场合'],
        q: '怎样选离开点，才能保证一直有进展？',
        body: R`<b>Bug1</b>：<br>① 朝终点直走，撞上的点记为 \(H_i\)。<br>② 沿边界<b>绕完整一圈</b>，记下圈上离终点最近的点 \(L_i\)。<br>③ 沿较短的一侧走回 \(L_i\)（紫色虚线）。<br>④ 若从 \(L_i\) 朝终点走立刻进入这个障碍：报告走不到；否则离开，回到 ①。<br>每个 \(L_i\) 都比上一个更接近终点，所以不会重复。`,
        bodyS: '碰到一座假山，先老老实实绕它一整圈，边走边记"哪一步离灯塔最近"。绕完回到出发的地方，再从近的那一侧走到记下的位置，从那里直奔灯塔。',
        one: 'Bug1：绕整圈，从最靠近终点处离开。', next: '绕整圈太费腿，能不能早点离开？',
        drag: '拖起点、终点、障碍',
        scene: '2d', view: { x: [-.8, 10.8], y: [-.3, 6.8] },
        knobs: [kKnob],
        init(s) { initW(s, S0, G0, [SQ]); },
        draw(g, s, t) { const P = polysOf(s), r = memo(s, 'bug1'); world(g, P); ends(g, s.a, s.b); if (r) drawPath(g, r, prog(r, s, t)); handles(g, s); },
        info: s => { const r = s.res; return stat(s, r) + (r && r.ok ? '<br>障碍周长 ' + r.per.map(v => fmt(v, 1)).join('、') : ''); }
      },
      {
        sec: 'B 两种走法', title: 'Bug2：盯住一条直线',
        why: ['Bug1 总要绕完一圈，多数时候是白走。', '认准起点到终点的直线，回到线上就有机会提前离开。', '日常：绕过路上的施工围栏后，回到原来那条直路上继续走｜工业现场：实现简单，只需记两个数：直线方程和撞击时的距离'],
        q: '不绕整圈，什么时候离开才安全？',
        g: { q: '起点到终点连一条直线。机器人撞墙后沿墙走，又碰到了这条线。它在什么条件下离开？', o: ['沿墙绕满一整圈以后才离开', '只要回到线上就马上离开', '该点比撞上时离终点更近'], a: 2, why: '线上的点有远有近。要求比撞击点更近，每次离开都有进展；否则可能在线上来回跳。' },
        body: R`<b>Bug2</b>：起点到终点的直线叫 <b>m 线</b>。<br>① 沿 m 线走，撞上记 \(H_i\)。<br>② 按固定方向（这里左转）沿边走。<br>③ 回到 m 线、且<b>到终点距离小于 \(d(H_i,q_G)\)</b>、并能朝终点走时，离开，记 \(L_i\)。<br>④ 又回到 \(H_i\) 还没离开：报告走不到。<br>左转、右转是事先定好的，选哪个路长会不同。`,
        bodyS: '地上从出发点到终点拉一根绳。被挡住了就贴着障碍绕，一旦重新踩到绳子，并且这里比刚才被挡的地方更靠近终点，就沿绳子继续走。',
        one: 'Bug2：回到 m 线且更近时离开。', next: '少绕了圈，是不是一定更短？',
        drag: '拖起点、终点、障碍',
        scene: '2d', view: { x: [-.8, 10.8], y: [-.3, 6.8] },
        knobs: [kKnob, { type: 'chips', k: 'turn', label: '撞上后', opts: [['L', '左转'], ['R', '右转']], val: 'L' }],
        init(s) { initW(s, S0, [10, 3.8], [SQ]); },
        draw(g, s, t) { const P = polysOf(s), r = s.locked ? null : memo(s, 'bug2', s.turn); world(g, P); ends(g, s.a, s.b); if (r) drawPath(g, r, prog(r, s, t)); if (!s.locked) handles(g, s); },
        info: s => stat(s, s.res)
      },
      {
        sec: 'B 两种走法', title: '两种走法，哪个路短',
        why: ['选算法要知道它在最坏地图上的表现。', '知道反例，才不会把"多数时候更好"当成"一定更好"。', '日常：抄近路通常快，走进死胡同同时就更慢｜工业现场：环境复杂时要按最坏情况估电量'],
        q: 'Bug2 提前离开，是否总能省路？',
        g: { q: 'Bug2 不用绕整圈，看到机会就离开。是不是任何地图上它走的路都不比 Bug1 长？', o: ['不是，它在每张地图上都更长', '不是，有些地图上它更长', '是，提前离开只会更省路'], a: 1, why: '回旋状的障碍会让 m 线被穿过多次，Bug2 离开后又撞上同一个障碍，同一段边界走好几遍。' },
        body: R`切换地图和转向比较。<br>方块：m 线只穿过两次，Bug2 走一段边就离开，左转右转都比 Bug1 短。<br>回旋墙：m 线穿过 4 次。<b>右转</b>时 Bug2 反复撞回同一个障碍，<b>比 Bug1 还长</b>；<b>左转</b>却短得多。<br>转向是出发前定好的，没看过全图就挑不出好的那个。要稳妥，用 Bug1 的"看全再走"。`,
        bodyS: '急性子一看到熟悉的路就拐上去，在普通街区很快；在迷宫一样的花园里，他习惯往右拐就反复撞回树墙，习惯往左拐反倒很快出去。慢性子先绕一圈看清楚，走多走少心里有数。',
        one: 'Bug2 在回旋障碍上可能比 Bug1 长，也取决于转向。', next: '最坏情况下，各自最多走多远？',
        scene: '2d', view: { x: [-2.2, 10.8], y: [-.6, 7.6] },
        knobs: [{ type: 'chips', k: 'w', label: '地图', opts: [['sq', '方块'], ['sp', '回旋墙']], val: 'sp' }, { type: 'chips', k: 'alg', label: '算法', opts: [['bug1', 'Bug1'], ['bug2', 'Bug2']], val: 'bug2' }, { type: 'chips', k: 'turn', label: '撞上后', opts: [['L', '左转'], ['R', '右转']], val: 'R' }, kKnob],
        draw(g, s, t) {
          const sp = s.w === 'sp', P = sp ? [SPIRAL] : [SQ], a = sp ? PS : S0, b = sp ? PG : G0, turn = s.turn;
          world(g, P); ends(g, a, b); if (s.locked) return;
          s.r1 = L.bug('bug1', a, b, P, turn); s.r2 = L.bug('bug2', a, b, P, turn); const r = s.alg === 'bug1' ? s.r1 : s.r2; drawPath(g, r, prog(r, s, t, 7));
        },
        info: s => s.r1 ? (s.turn === 'R' ? '右转' : '左转') + '：Bug1 路长 <b>' + fmt(s.r1.len, 1) + '</b>　Bug2 路长 <b>' + fmt(s.r2.len, 1) + '</b>' : ''
      },
      {
        sec: 'C 算账', title: 'Bug1 最多走多远',
        why: ['上界说明电量和时间最多要备多少。', '能给出上界，也就证明了算法不会无限走下去。', '日常：出租车报"最多不超过这个价"｜工业现场：任务规划要给每次移动设超时'],
        q: 'Bug1 的路长能用什么量框住？',
        body: R`记直线距离为 \(D\)，第 \(i\) 个障碍周长为 \(p_i\)。<br>每个被撞到的障碍：绕一圈 \(p_i\)，再沿短的一侧回 \(L_i\)，至多 \(p_i/2\)。直走的部分加起来不超过 \(D\)。
\[D\ \le\ \text{路长}\ \le\ D+1.5\sum_i p_i\]
求和取所有可能撞到的障碍：与"以终点为圆心、\(D\) 为半径的圆"<b>相交</b>的那些（不必整个在圆内）。`,
        bodyS: '最倒霉的情况：每座假山都被你撞上，每座都绕一整圈外加半圈。再把直线距离加上，走得再多也超不过这个数。',
        one: 'Bug1 上界：D + 1.5 × 周长之和。', next: 'Bug2 的上界又和什么有关？',
        ex: { q: R`\(D=10\)，只有一个周长 12 的障碍。Bug1 最多走多远？`, s: [R`绕一圈 12，回离开点最多 6`, R`\(10+1.5\times12=28\)`], a: '最多 28；下界是 10。' },
        drag: '拖起点、终点、障碍',
        scene: '2d', view: { x: [-.8, 10.8], y: [-.3, 6.8] },
        knobs: [kKnob],
        init(s) { initW(s, S0, TG, TWO); },
        draw(g, s, t) { const P = polysOf(s), r = memo(s, 'bug1'); world(g, P); ends(g, s.a, s.b); if (r) drawPath(g, r, prog(r, s, t, 6)); handles(g, s); },
        info: s => { const r = s.res; if (!r) return stat(s, r); const p = LA.sum(r.per), ub = r.D + 1.5 * p; return '实际 <b>' + fmt(r.len) + '</b>　上界 ' + fmt(r.D) + ' + 1.5×' + fmt(p) + ' = <b>' + fmt(ub) + '</b>　' + (r.len <= ub + 1e-6 ? ok('框住了') : no('超了')); }
      },
      {
        sec: 'C 算账', title: 'Bug2 的上界：数交点',
        why: ['Bug2 可能反复绕同一个障碍，要知道最多几次。', '交点个数在图上一数就有，考场上好用。', '日常：过一条弯河要过几次桥，看直线和河交几次｜工业现场：回旋状货架区要预留更多余量'],
        q: 'Bug2 在最坏情况下要绕几次？',
        body: R`记 \(n_i\) 为 m 线与第 \(i\) 个障碍边界的交点数。闭合边界与直线的交点成对出现，其中只有约一半能当离开点，所以每个障碍最多被绕 \(n_i/2\) 次：
\[D\ \le\ \text{路长}\ \le\ D+\sum_i \frac{n_i}{2}\,p_i\]
凸障碍 \(n_i=2\)（或 0），上界就是 \(D+\sum p_i\)，比 Bug1 的好。回旋墙 \(n_i\) 大时反过来（画面里的实际路长按撞上后右转）。`,
        bodyS: '绳子穿过障碍的边几次，决定你最多被它缠住几回：每两个交点算一回，每回最坏走一整圈。',
        one: 'Bug2 上界：D + 每个障碍 n/2 圈。', next: '如果终点根本走不到，算法会怎样？',
        ex: { q: R`\(D=10\)，一个障碍周长 12，m 线穿过它 6 次。比较两种上界。`, s: [R`Bug2：\(10+\tfrac{6}{2}\times12=46\)`, R`Bug1：\(10+1.5\times12=28\)`], a: '这里 Bug1 的上界更小；若只交 2 次，Bug2 为 22，更小。' },
        scene: '2d', view: { x: [-2.2, 10.8], y: [-.6, 7.6] },
        knobs: [{ type: 'chips', k: 'w', label: '地图', opts: [['sq', '方块'], ['sp', '回旋墙']], val: 'sp' }],
        draw(g, s) {
          const sp = s.w === 'sp', P = sp ? SPIRAL : SQ, a = sp ? PS : S0, b = sp ? PG : G0;
          world(g, [P]); ends(g, a, b); const c = L.cuts(a, b, P); c.forEach((q, i) => g.dot(...q.p, { r: 8, c: 'red', ring: 'white' })); c.forEach((q, i) => g.text(...q.p, String(i + 1), { c: 'red', bold: 1, dy: -18 }));
        },
        info: s => { const sp = s.w === 'sp', r = L.bug('bug2', sp ? PS : S0, sp ? PG : G0, [sp ? SPIRAL : SQ], sp ? 'R' : 'L'), n = r.n[0], p = r.per[0]; return 'D = ' + fmt(r.D, 1) + '，p = ' + fmt(p, 0) + '，n = ' + n + '<br>' + (sp ? '右转' : '左转') + '。上界 ' + fmt(r.D, 1) + ' + ' + n / 2 + '×' + fmt(p, 0) + ' = <b>' + fmt(r.D + n / 2 * p, 1) + '</b>，实际 ' + fmt(r.len, 1); }
      },
      {
        sec: 'C 算账', title: '终点被围住了',
        why: ['门关着、终点在柜子里时，机器人应当停下汇报，而非一直转。', '有路一定找到、没路一定报告，这个性质叫完备。', '日常：找不到入口时，绕楼一圈确认后就打电话求助｜工业现场：任务失败要能上报，才能换人处理'],
        q: '没有路的时候，算法怎么知道？',
        body: R`算法<b>完备</b>（complete）：有解就在有限步内找到，无解就在有限步内说"无解"。<br>画面里终点在一圈围墙里面。<br>Bug1：绕完一圈找到最近点 \(L_1\)，朝终点一迈就进墙 → 走不到。<br>Bug2：绕回 \(H_1\) 也没遇到更近的可离开点 → 走不到。<br>两者都靠"记住撞击点"发现自己转完了一整圈。`,
        bodyS: '绕着院墙走了一整圈，回到做记号的地方，没有任何一处能朝院子里的灯走过去。这时就该打电话说"进不去"，而不是走第二圈。',
        one: '绕完一圈还离不开，就报告走不到。', next: '只靠撞太笨了，装一个测距传感器能省多少？',
        drag: '拖起点和终点',
        scene: '2d', view: { x: [-.8, 10.8], y: [-.3, 6.8] },
        knobs: [{ type: 'chips', k: 'alg', label: '算法', opts: [['bug1', 'Bug1'], ['bug2', 'Bug2']], val: 'bug1' }, kKnob],
        init(s) { s.a = [.5, 3]; s.b = [7.5, 3]; },
        draw(g, s, t) {
          const O = L.rect(5, 1, 10, 5); L.obst(g, O); g.rect(5.6, 1.6, 3.8, 2.8, { fill: 'bg', c: 'gray', r: 0 }); ends(g, s.a, s.b);
          s.res = L.inPoly(s.a, O) ? null : L.bug(s.alg, s.a, s.b, [O]); if (s.res) drawPath(g, s.res, prog(s.res, s, t));
          g.handle('a', s.a, { c: 'blue' }); g.handle('b', s.b, { c: 'gold' });
        },
        info: s => !s.res ? no('起点在墙里，拖出来') : s.res.ok ? ok('到了') + '，路长 ' + fmt(s.res.len) : no('报告：走不到') + '　走了 ' + fmt(s.res.len)
      },
      {
        sec: 'D 看得远', title: '测距传感器看到什么',
        why: ['激光雷达能在撞上之前就知道前面有东西。', '知道障碍的边缘在哪，就能提前斜着绕过去。', '日常：开车远远看到路障就提前变道｜工业现场：移动机器人普遍装二维激光雷达'],
        q: '一圈距离读数里，哪些信息对绕障碍有用？',
        body: R`测距传感器给出每个方向 \(\theta\) 上最近障碍的距离 \(\rho(\theta)\)，超过量程 \(R\) 记为 \(R\)。<br>扫描角度时读数<b>突然跳变</b>的地方叫不连续点 \(O_i\)，它对应看得见的那段障碍的端头：要绕过去，就从端头走。<br>拖动机器人，改量程，看橙色端点怎么变。`,
        bodyS: '在黑屋子里拿手电扫一圈：照到柜子时光斑很近，扫过柜子边缘的一瞬间光斑一下跑远。这个"一下跑远"的地方就是能绕过去的缝。',
        one: '读数跳变处是障碍的可见端头。', next: '有两个端头，往哪个走？',
        note: '这里假设读数没有噪声，量程内每个方向都测得到。',
        drag: '拖机器人和终点',
        scene: '2d', view: { x: [-.8, 10.8], y: [-.3, 6.8] },
        knobs: [{ k: 'R', label: '量程 R', min: .5, max: 5, step: .1, val: 2.5, fmt: v => fmt(v, 1) + ' m' }],
        init(s) { s.a = [1, 3]; s.b = [10, 3.4]; },
        draw(g, s) {
          const fan = LA.range(181, i => { const th = i * 2 * Math.PI / 180, r = L.range(s.a, th, s.R, TWO); return [s.a[0] + r * Math.cos(th), s.a[1] + r * Math.sin(th)]; });
          g.path(fan, { close: true, fill: 'sky', fa: .25, c: 'sky', w: 1.5 }); world(g, TWO); ends(g, s.a, s.b);
          const sn = L.sense(s.a, s.b, s.R, TWO); sn.O.forEach((o, i) => { g.line(...s.a, ...o.p, { c: 'orange', w: 2 }); g.dot(...o.p, { r: 7, c: 'orange' }); g.text(...o.p, 'O' + (i + 1), { c: 'orange', bold: 1, dy: -16 }); });
          g.handle('a', s.a, { c: 'blue' }); g.handle('b', s.b, { c: 'gold' });
        },
        info: s => { const sn = L.sense(s.a, s.b, s.R, TWO); return sn.free ? ok('终点方向在量程内没有遮挡') : '终点方向被挡住，两个端头：' + sn.O.map((o, i) => 'O' + (i + 1) + ' (' + fmt(o.p[0], 1) + ', ' + fmt(o.p[1], 1) + ')').join('、'); }
      },
      {
        sec: 'D 看得远', title: '切线 Bug：两个端头怎么挑',
        why: ['有了端头，还缺一条挑选规则。', '用"到端头再到终点"的估计挑，路线自然贴着障碍切过去。', '日常：绕过停着的卡车时，挑离目的地顺路的那一头｜工业现场：激光导航小车的局部避障'],
        q: '两个端头该走向哪一个？',
        g: { q: '把传感器量程从 1 m 加到 3 m，其他不变。机器人绕同样两个障碍，走出的路通常怎样变？', o: ['不变，要绕的还是那两个', '变长，看到的东西越多越乱', '变短，能提前朝端头斜走'], a: 2, why: '量程大时在远处就能朝端头走，拐弯早、角度缓。本图 1 m 时约 12.0，3 m 时约 11.0；中间档并不严格递减。' },
        body: R`<b>切线 Bug</b>（Tangent Bug）的"朝目标运动"：终点方向没被挡就直走；被挡就走向使<b>启发距离</b>最小的端头：
\[h(O_i)=d(x,O_i)+d(O_i,q_G)\]
第一项是走到端头的真实距离，第二项假设之后能直达。机器人<b>每走一步重算一次</b>端头和 \(h\)。\(h\) 不再减小时转入<b>沿边</b>（橙色，下一步讲）。量程 \(R\) 大，通常拐得早。`,
        bodyS: '两条绕法各估一下："走到这头几步，这头到终点直线几步"，加起来，挑小的那头走。边走边看边重估。',
        one: '每步重选 d(x,O) + d(O,终点) 最小的端头。', next: '要是朝两个端头走都越走越远呢？',
        ex: { q: R`机器人在 \((0,0)\)，终点 \((8,0)\)。端头 \(O_1=(4,3)\)，\(O_2=(0,-6)\)。选哪个？`, s: [R`\(h_1=\sqrt{16+9}+\sqrt{16+9}=5+5=10\)`, R`\(h_2=6+\sqrt{64+36}=6+10=16\)`], a: R`走向 \(O_1\)。` },
        scene: '2d', view: { x: [-.8, 10.8], y: [-.3, 6.8] },
        knobs: [{ k: 'R', label: '量程 R', min: 1, max: 3, step: .5, val: 1, fmt: v => fmt(v, 1) + ' m' }, kKnob],
        draw(g, s, t) {
          world(g, TWO); ends(g, S0, TG); if (s.locked) return;
          if (s.rk !== s.R) { s.rk = s.R; s.tr = L.tangent(S0, TG, s.R, TWO); }
          const cut = L.cut(s.tr.segs, s.tr.len * Math.min(s.k / 100, seg(t, .3, 5))), x = cut.end; cut.out.forEach(q => g.path(q.P, { c: COL[q.m], w: 4 }));
          g.circle(...x, s.R, { c: 'sky', dash: true, w: 1.5 }); const sn = L.sense(x, TG, s.R, TWO);
          if (!sn.free && cut.out[cut.out.length - 1].m === 'go') sn.O.forEach((o, i) => { g.line(...x, ...o.p, { c: i === sn.best ? 'green' : 'mut', w: i === sn.best ? 3 : 1.5 }); g.dot(...o.p, { r: 5, c: 'orange' }); });
          g.dot(...x, { r: 7, c: 'ink', ring: 'white' });
        },
        info: s => s.tr ? '切线 Bug 路长 <b>' + fmt(s.tr.len) + '</b>（蓝：朝目标；橙：沿边）<br>同一地图 Bug2（左转）是 ' + fmt(L.bug('bug2', S0, TG, TWO).len) : ''
      },
      {
        sec: 'D 看得远', title: '沿边模式：两个距离比大小',
        why: ['凹形障碍里，朝任何端头走，估计值都会先变大。', '需要一种老老实实沿边走的模式，以及何时退出它的判据。', '日常：走进 U 形院子，只能沿墙退出来，看到更近的空地再抄过去｜工业现场：U 形工位是局部避障的常见陷阱'],
        q: '启发距离不再减小时，怎么办？何时恢复直奔目标？',
        body: R`启发距离开始变大时切到<b>沿边模式</b>，并维护两个数：<br>\(d_{\mathrm{followed}}\)：沿边以来，在这个障碍边界上<b>感知到的</b>离终点最近的距离。<br>\(d_{\mathrm{reach}}\)：此刻量程内<b>看得见的</b>空地中离终点最近的距离。<br>当 \(d_{\mathrm{reach}}<d_{\mathrm{followed}}\)：前方有比整面墙都近的落脚点，回到"朝目标运动"。`,
        bodyS: '在凹进去的墙里摸着走，心里记着"这面墙上最靠近灯塔的地方有多近"。一旦手电照到一块比那还近的空地，就撒手走过去：那是墙给不了的进展。',
        one: '看得见的空地比整面墙都近时，离开。', next: '这三种 Bug 放在一起，该怎么选？',
        note: '画面只演示判据，拖旋钮沿 U 形墙走。绕满一圈仍没满足就报告走不到。d_reach 各教材取法略有差别：本页取"量程内能直线走到的点里离终点最近的距离"；Choset 讲义写的是阻挡障碍到终点的最短距离，看不到阻挡时用自己到终点的距离。',
        scene: '2d', view: { x: [.6, 10.6], y: [-.3, 8.2] },
        knobs: [{ k: 'u', label: '沿墙走了', min: 0, max: 14, step: .5, val: 4, fmt: v => fmt(v, 1) + ' m' }],
        draw(g, s) {
          if (s.uk !== s.u) { s.uk = s.u; s.f = L.follow(UU, UG, UR, UH.s, -1, s.u); }
          const f = s.f; g.path(f.rays, { close: true, fill: 'sky', fa: .2, c: null }); world(g, [UU]); g.path(L.walk(UU, UH.s, -s.u), { c: 'orange', w: 4 }); g.line(.8, 4, ...UH.p, { c: 'blue', w: 4 });
          g.dot(...UG, { r: 8, c: 'gold', label: '终点', dy: 18 }); g.dot(...UH.p, { r: 5, c: 'red' }); g.text(...UH.p, 'H', { c: 'red', bold: 1, dx: -14, dy: -12 });
          if (f.mf) { g.line(...f.mf, ...UG, { c: 'red', w: 2, dash: true }); g.dot(...f.mf, { r: 6, c: 'red' }); }
          g.line(...f.mr, ...UG, { c: 'green', w: 2, dash: true }); g.dot(...f.mr, { r: 6, c: 'green' }); g.dot(...f.x, { r: 7, c: 'ink', ring: 'white' });
        },
        info: s => s.f ? '<span class="no">d_followed = ' + fmt(s.f.dfol) + '</span>　<span class="ok">d_reach = ' + fmt(s.f.dr) + '</span><br>' + (s.f.dr < s.f.dfol - .02 ? ok('d_reach 更小：离开沿边模式') : '继续沿边走') : ''
      },
      {
        sec: 'D 看得远', title: '三种 Bug 放在一起',
        why: ['考试常问：给定机器人和环境，该用哪个。', '每种方法都要能说清完备吗、最优吗、多贵、何时失败。', '日常：按手头工具选做法｜工业现场：传感器预算决定算法'],
        q: '怎样挑选？',
        body: R`<table><tr><th></th><th>传感器</th><th>完备</th><th>最优</th><th>路长</th></tr><tr><td>Bug1</td><td>接触</td><td>是</td><td>否</td><td>\(\le D+1.5\sum p_i\)</td></tr><tr><td>Bug2</td><td>接触</td><td>是</td><td>否</td><td>\(\le D+\sum \frac{n_i}{2}p_i\)</td></tr><tr><td>切线</td><td>测距</td><td>是</td><td>否</td><td>量程大时常更短</td></tr></table>三者都只记几个数，计算量很小。失败的场合：定位误差大（认不出 \(H_i\)、偏离 m 线）、障碍会移动、机器人不能看成点或不能任意转向。`,
        bodyS: '没有眼睛：障碍简单就认直线（Bug2），怕回旋墙就绕全圈（Bug1）。有手电：用切线 Bug。三个都保证走得到或说走不到，都不保证最短，因为没看过全图。',
        one: '只看局部就能保证到达，但保证不了最短。', next: '如果整张地图都在手里，能不能直接算出好路？下一章：波前与网格。',
        mis: '完备就是最优——完备只保证找得到，路可以很绕。',
        drag: '拖起点、终点、障碍',
        scene: '2d', view: { x: [-.8, 10.8], y: [-.3, 6.8] },
        knobs: [{ type: 'chips', k: 'alg', label: '算法', opts: [['bug1', 'Bug1'], ['bug2', 'Bug2'], ['tan', '切线 R=2']], val: 'bug2' }],
        init(s) { initW(s, S0, TG, TWO); },
        draw(g, s) {
          const P = polysOf(s); world(g, P); ends(g, s.a, s.b);
          if (!bad(s, P)) { if (s.alg === 'tan') { const key = JSON.stringify([s.a, s.b, P]); if (s.tk !== key) { s.tk = key; s.tr = L.tangent(s.a, s.b, 2, P); } s.tr.segs.forEach(q => g.path(q.P, { c: COL[q.m], w: 4 })); } else { const r = memo(s, s.alg); if (r) drawPath(g, r, r.len); } }
          handles(g, s);
        },
        info: s => { const P = polysOf(s); if (bad(s, P)) return no(bad(s, P)); if (s.alg !== 'tan') return stat(s, s.res); return !s.tr ? '' : s.tr.ok ? '路长 <b>' + fmt(s.tr.len) + '</b>（橙：沿边）' : no(s.tr.why === 'no' ? '报告：走不到' : '这个摆法本页的简化仿真走不完'); }
      }
    ],
    quiz: [
      { q: '机器人事先没有地图，只有接触传感器和终点坐标。下面哪种做法保证"走得到或报告走不到"？', o: ['撞上就随机换一个方向往前走', '记住撞击点，绕障碍一圈再离开', '一能朝终点迈步就马上离开墙', '始终朝终点走，撞上原地等待'], a: 1, e: '记住撞击点才能发现"已经转完一圈"。随机换向没有保证；马上离开是 Bug0，会兜圈；原地等待到不了。' },
      { q: 'Bug1 在一个障碍上，离开点怎么选？', o: ['边界上离撞击点最远处', '边界上离终点最近的点', '绕圈时最先看到终点处', '第一次回到起终点直线处'], a: 1, e: '绕完整圈后从离终点最近处离开。回到直线就走是 Bug2 的规则。' },
      { q: 'Bug2 沿边时回到了 m 线，但此处比撞击点离终点更远。应该怎么做？', o: ['掉头按相反方向沿边走', '报告终点走不到并停下', '在此离开，沿直线前进', '继续沿边走，不离开'], a: 3, e: '离开点必须比撞击点更近。只有回到撞击点还没找到合格离开点时，才报告走不到。' },
      { q: '障碍全是凸的，m 线穿过每个最多两次。两种接触算法的上界哪个小？', o: ['无法比较，取决于起点', 'Bug1 小，因为它看得全', '两者相同，都绕一整圈', 'Bug2 小，每个至多一圈'], a: 3, e: R`Bug2 上界 \(D+\sum p_i\)，Bug1 上界 \(D+1.5\sum p_i\)。上界是最坏情况，与起点无关的系数决定了大小。` },
      { q: '切线 Bug 用启发距离挑端头，这个量是什么？', o: ['到端头的距离乘上该障碍的周长', '机器人到终点的直线距离除以二', '到端头的距离加端头到终点直线距离', '端头到终点的直线距离减量程 R'], a: 2, e: '走到端头是确定要走的，之后乐观地假设能直达终点。只看端头到终点会忽略走过去的代价。' },
      { q: '切线 Bug 在沿边模式里，什么时候回到朝目标运动？', o: ['沿边走过的长度超过了量程', '看得见的空地比边界上记录的更近', '机器人重新回到了起终点直线上', '两个端头的启发距离变得相等'], a: 1, e: R`条件是 \(d_{\mathrm{reach}}<d_{\mathrm{followed}}\)。回到直线是 Bug2 的思路，切线 Bug 不用 m 线。` }
    ],
    drills: [
      {
        en: R`A point robot starts at (0,3) and wants to reach (10,3). There is one square-like obstacle \([4,6]\times[2,6]\). On a grid, draw the paths of Bug1 and Bug2 (turning left at the hit point), mark hit and leave points and compute both path lengths.`,
        q: R`点机器人从 (0,3) 去 (10,3)，有一个障碍 \([4,6]\times[2,6]\)。在坐标纸上画出 Bug1 和 Bug2（撞上后左转）的路线，标出撞击点、离开点，算路长。`,
        s: ['撞击点 \\(H_1=(4,3)\\)；左转即向上走', 'Bug2：(4,3)→(4,6)→(6,6)→(6,3)，回到 m 线且更近，\\(L_1=(6,3)\\)，沿边 3+2+3=8', 'Bug1：绕整圈 12 回到 (4,3)；最近点 (6,3)，短的一侧经下边 1+2+1=4', '两端直线各 4'],
        a: R`\(H_1=(4,3)\)，\(L_1=(6,3)\)。Bug2：\(4+8+4=16\)。Bug1：\(4+12+4+4=24\)`
      },
      {
        en: R`The straight-line distance to the goal is \(D=20\). Two obstacles have perimeters 8 and 12; the m-line intersects them 2 and 4 times. Compute the upper bounds on the path length of Bug1 and Bug2. Which algorithm has the better worst case here?`,
        q: R`直线距离 \(D=20\)。两个障碍周长 8 和 12，m 线与它们分别相交 2 次和 4 次。求 Bug1、Bug2 的路长上界，哪个最坏情况更好？`,
        s: [R`Bug1：\(20+1.5\times(8+12)\)`, R`Bug2：\(20+\tfrac22\times8+\tfrac42\times12\)`],
        a: 'Bug1：50；Bug2：52。这里 Bug1 的最坏情况略好。'
      },
      {
        en: R`A Tangent Bug robot at (0,0) heads for (12,0). Its sensor reports two discontinuity points \(O_1=(3,4)\) and \(O_2=(6,-8)\). Which one does it move towards?`,
        q: R`切线 Bug 机器人在 (0,0)，终点 (12,0)，传感器给出两个端头 \(O_1=(3,4)\)、\(O_2=(6,-8)\)。它朝哪个走？`,
        s: [R`\(h_1=5+\sqrt{81+16}=5+\sqrt{97}\)，\(\sqrt{97}<10\)，所以 \(h_1<15\)`, R`\(h_2=10+\sqrt{36+64}=20\)`],
        a: R`朝 \(O_1\)：\(h_1\approx14.8<20\)`
      },
      {
        en: R`The goal (7,3) lies inside a closed room bounded on the outside by \([5,9]\times[1,5]\). The robot starts at (1,3). Draw the Bug2 path (turning left) and explain how the algorithm terminates. How long is the path?`,
        q: R`终点 (7,3) 在一个外墙为 \([5,9]\times[1,5]\) 的封闭房间里，机器人从 (1,3) 出发。画出 Bug2（左转）的路线，说明它怎样结束，路长多少？`,
        s: ['\\(H_1=(5,3)\\)，直线走了 4', '左转沿外墙绕一圈，周长 16', 'm 线上没有比 \\(H_1\\) 更近且能离开的点，回到 \\(H_1\\)'],
        a: R`回到 \(H_1\) 时报告走不到；路长 \(4+16=20\)`
      }
    ],
    summary: [
      { t: '假设', d: '点机器人；知道自己和终点位置；障碍碰到才知道', f: '' },
      { t: 'Bug1', d: '绕整圈，从最近点离开', f: '\\le D+1.5\\sum p_i' },
      { t: 'Bug2', d: '回到 m 线且更近时离开', f: '\\le D+\\sum \\tfrac{n_i}{2}p_i' },
      { t: '切线 Bug', d: '朝启发距离最小的端头走', f: 'd(x,O_i)+d(O_i,q_G)' },
      { t: '退出沿边', d: '看得见的空地比边界记录更近', f: 'd_{\\mathrm{reach}}<d_{\\mathrm{followed}}' },
      { t: '性质', d: '完备，不最优，计算很少', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 2 章 Bug Algorithms', t: '读三种 Bug 算法的伪代码和路长分析' },
      { b: 'lavalle', s: '第 12 章', t: '按索引查 bug algorithms，看传感器信息有限时的规划' }
    ]
  });
})();
