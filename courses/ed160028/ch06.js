/* ED160028 第 6 章：冗余机器人 */
(function () {
  const { mul, fmt, seg, rad, deg, range, add, sub, scale, cross, dot, norm, unit, clamp, pinv, solve } = LA, PI = Math.PI, B = window.LIB_ed160028;
  const D = v => v + '°', V = (a, n = 2) => '(' + a.map(x => fmt(x, n)).join(', ') + ')', L3 = [1, .8, .6], CJ = ['gold', 'green', 'purple'];
  /* 固定末端 (x,y) 和第 3 杆朝向 φ 时的关节角 */
  const ikphi = (x, y, phi, e = 1, l = L3) => { const k = B.ik2(x - l[2] * Math.cos(phi), y - l[2] * Math.sin(phi), l[0], l[1], e); return k && [k[0], k[1], LA.wrap(phi - k[0] - k[1])]; };
  /* 末端跟踪路径：q̇ = J⁺(v + K e) + 投影后的次要速度；mode：'p' 伪逆，'12' 只用前两个关节，'raw' 次要速度不投影 */
  const follow = (q0, path, T, g0, mode = 'p', l = L3, dt = .01) => { let q = q0.slice(); const o = [], n = Math.round(T / dt); for (let i = 0; i <= n; i++) { const u = i * dt, { x, v } = path(u), J = B.jac(q, l), p = B.fk(q, l)[l.length], r = add(v, scale(sub(x, p), 5)); let w; if (mode === '12') w = [...(solve(J.map(a => a.slice(0, 2)), r) || [0, 0]).map(z => clamp(z, -4, 4)), 0]; else { const P = pinv(J, .02); w = mul(P, r); if (g0) { const z = g0(q); w = add(w, mode === 'raw' ? z : sub(z, mul(P, mul(J, z)))); } } o.push({ t: u, q, w, p }); q = add(q, w, dt); } return o; };
  const line = (a, b, T) => u => ({ x: LA.lerp(a, b, Math.min(1, u / T)), v: u < T ? scale(sub(b, a), 1 / T) : [0, 0] });
  const segD = (p, a, b) => { const d = sub(b, a), t = clamp(dot(sub(p, a), d) / dot(d, d), 0, 1); return norm(sub(p, add(a, d, t))); }, dmin = (q, o) => { const P = B.fk(q, L3); return Math.min(...[0, 1, 2].map(i => segD(o, P[i], P[i + 1]))); };
  const nul = J => cross(J[0], J[1]), pick = (S, u) => S[clamp(Math.round(u / .01), 0, S.length - 1)];

  RCI.chapter(6, {
    title: '冗余机器人', en: 'Redundant Robots',
    intro: { need: '第 5 章的雅可比。矩阵的逆、转置会算 2×2 就够。', goals: ['判断一台机器人对某个任务是否冗余、冗余几度', '求出零空间方向，并在图上认出"自运动"', '手算右伪逆，说明它给出的是哪一个解', '用加权伪逆和零空间投影安排次要目标', '说出伪逆控制的一个典型毛病'] },
    steps: [
      {
        sec: 'A 多出来的', title: '手不动，胳膊肘能动',
        q: '关节比任务需要的多，会发生什么？',
        why: ['第 5 章里关节数正好等于任务维数，逆解只有几组。', '多一个关节，就多出一整条"都能完成任务"的姿势，可以挑一个更好的。', '日常：手按住桌面不动，胳膊肘还能抬起放下｜工业现场：七轴协作机器人、装在滑轨上的六轴臂，靠它绕开障碍'],
        body: R`关节数 \(n\)，任务维数 \(m\)。\(n\gt m\) 就叫<b>冗余</b>（redundant），<b>冗余度</b>\[r=n-m\]冗余是<b>相对任务</b>说的：<table><tr><th>机器人</th><th>任务</th><th>n</th><th>m</th><th>r</th></tr><tr><td>平面 3R</td><td>只管位置</td><td>3</td><td>2</td><td>1</td></tr><tr><td>平面 3R</td><td>位置 + 朝向</td><td>3</td><td>3</td><td>0</td></tr><tr><td>6R</td><td>弧焊（绕焊丝转无所谓）</td><td>6</td><td>5</td><td>1</td></tr><tr><td>7R</td><td>完整位姿</td><td>7</td><td>6</td><td>1</td></tr></table>末端不动、关节在动，叫<b>自运动</b>（Nullraumbewegung）。`,
        bodyS: '把食指按在桌上不许动。你会发现胳膊肘还能<b>画一段弧</b>：抬高、放低，手指纹丝不动。<br>多出来的这点自由不影响干活，却能让你绕开旁边的椅背，或者换个不累的姿势。拖动旋钮，手臂扫过的每一个淡影都是合格答案。',
        one: '冗余度 = 关节数 − 任务维数；多出来的自由可以拿来挑姿势。', next: '末端不动时，几个关节的转速之间要满足什么关系？',
        ex: { q: '一台 6R 机械臂装在直线导轨上，用旋转对称的吸盘取放平放的盒子（绕吸盘轴的角度无所谓）。冗余度是多少？', s: ['关节数：导轨 1 + 机械臂 6 = 7', '任务：位置 3 个 + 吸盘轴的方向 2 个 = 5', R`\(r=7-5=2\)`], a: '冗余度 2' },
        scene: '2d', view: { x: [-1.5, 2.9], y: [-1.3, 2.2] },
        knobs: [{ k: 'ph', label: '第 3 根杆的朝向', min: -100, max: 100, step: 1, val: 20, fmt: D }, { type: 'chips', k: 'e', label: '肘', opts: [[1, '在下'], [-1, '在上']], val: 1 }],
        draw(g, s, t) { const x = 1.45, y = .75; g.grid(1); range(21, i => { const q = ikphi(x, y, rad(-100 + i * 10), s.e); if (q) B.arm2(g, B.fk(q, L3), { a: .13, c: 'gray', w: 7 }); }); const q = ikphi(x, y, rad(s.ph), s.e); s.q = q; B.base2(g, 0, 0, { w: .2 }); if (q) B.arm2(g, B.fk(q, L3)); else g.text(.7, -1.1, '这个朝向够不到', { c: 'red', bold: 1, tag: true }); g.cross(x, y, { c: 'red', r: 13, w: 2 }); g.text(x, y, '末端钉在这里', { c: 'red', bold: 1, dy: -26, dx: 20 }); },
        info: s => s.q ? `\\(\\mathbf q\\) = (${s.q.map(v => fmt(deg(v), 0)).join(', ')})°：角度变了，末端没变` : ''
      },
      {
        sec: 'A 多出来的', title: '零空间：互相抵消的转速',
        why: ['上一步看到了自运动。现在问：某一瞬间，三个关节该按什么比例转，末端才不动？', '这组比例一旦知道，就能随时"偷偷"调整姿势。', '日常：两人拔河力气正好相等，绳子不动｜工业现场：操作员推七轴臂的肘部，末端仍稳稳停在原处'],
        q: '怎样的关节转速不会推动末端？',
        body: R`满足\[\mathbf J\,\dot{\mathbf q}=\mathbf 0\]的全部 \(\dot{\mathbf q}\) 叫 \(\mathbf J\) 的<b>零空间</b>（Nullraum）。非奇异时它的维数正好是 \(r=n-m\)。<br>平面 3R 只管位置时，\(\mathbf J\) 是 2×3，零空间是一条线。方向 \(\mathbf n\) 要同时垂直于两行，所以就是两行的叉乘：\[\mathbf n=\mathbf J_{1}^{\top}\times\mathbf J_{2}^{\top}\]画面里手臂沿 \(\pm\mathbf n\) 来回走，三根柱子是此刻三个关节的转速比例。`,
        bodyS: '三个人抬一张桌子往不同方向使劲。力气按<b>某个比例</b>搭配时，三把力正好抵消，桌子纹丝不动，三个人却都在走动。<br>右边三根柱子就是这个比例。姿势一变，比例也跟着变，但只要照着它转，红点永远不动。',
        one: R`零空间 = 满足 \(\mathbf J\dot{\mathbf q}=\mathbf 0\) 的转速；维数 = 冗余度。`, next: '反过来，给定末端速度，关节的转速该怎么定？',
        ex: { q: R`平面 3R，杆长都是 1，\(\mathbf q=(0,90^\circ,-90^\circ)\)。求零空间方向。`, s: [R`各点：\((0,0),(1,0),(1,1)\)，末端 \((2,1)\)`, R`三个关节到末端：\((2,1),(1,1),(1,0)\)，各逆时针转 90°：\((-1,2),(-1,1),(0,1)\)`, R`\(\mathbf J=\begin{bmatrix}-1&-1&0\\2&1&1\end{bmatrix}\)`, R`叉乘：\((-1\cdot1-0\cdot1,\ 0\cdot2-(-1)\cdot1,\ -1\cdot1-(-1)\cdot2)=(-1,\ 1,\ 1)\)`], a: R`\(\mathbf n=(-1,1,1)^{\top}\)。验证：第 1 行 \(1-1+0=0\)，第 2 行 \(-2+1+1=0\)` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'sp', label: '自运动速度', min: 0, max: 1.5, step: .1, val: .8 }],
        init(s) { s.qq = ikphi(1.45, .75, rad(20), 1); s.sg = 1; },
        draw(g, s, t, dt) {
          const J = B.jac(s.qq, L3), n = unit(nul(J)), p = B.fk(s.qq, L3)[3], ph = s.qq[0] + s.qq[1] + s.qq[2]; if (s.last && dot(n, s.last) < 0) range(3, i => { n[i] = -n[i]; }); s.last = n; if (ph * s.sg > .9 && !s.turn) { s.sg = -s.sg; s.turn = .6; } s.turn = Math.max(0, (s.turn || 0) - dt); const gp = s.sg * Math.sign(n[0] + n[1] + n[2] || 1), w = scale(n, gp * s.sp * (s.turn > .3 ? .15 : .8)); s.qq = add(s.qq, add(w, mul(pinv(J, .02), scale(sub([1.45, .75], p), 5))), Math.min(dt, .05)); s.w = w;
          const P = g.panel(0, 0, .62, 1, { x: [-.7, 2.3], y: [-1, 2], free: false }), pt = B.fk(s.qq, L3); B.base2(P, 0, 0, { w: .2 }); B.arm2(P, pt); [0, 1, 2].forEach(i => { P.text(...pt[i], '' + (i + 1), { c: 'white', bold: 1, fs: 12, bg: false }); if (s.sp && Math.abs(w[i]) > .06) P.arc(...pt[i], .24, -.6, -.6 + Math.sign(w[i]) * (1 + 1.5 * Math.abs(w[i])), { c: CJ[i], head: true, w: 3.5 }); }); P.cross(1.45, .75, { c: 'red', r: 12, w: 2 }); P.text(1.45, .75, '末端不动', { c: 'red', bold: 1, dy: -22 });
          const b = g.panel(.64, 0, 1, 1, { x: [0, 3], y: [-1.15, 1.15], title: '转速比例 n' }); b.line(0, 0, 3, 0, { c: 'mut' }); n.forEach((v, i) => { const z = v * gp; b.rect(i + .2, Math.min(0, z), .6, Math.abs(z) + .002, { fill: CJ[i], c: null, r: 3 }); b.text(i + .5, z, fmt(z), { dy: z >= 0 ? -12 : 13, bold: 1 }); b.text(i + .5, z >= 0 ? -.02 : .02, '关节' + (i + 1), { dy: z >= 0 ? 13 : -12, fs: 12, c: 'mut' }); }); s.r = mul(J, w);
        },
        info: s => s.r ? `\\(\\mathbf J\\dot{\\mathbf q}\\) = ${V(s.r, 3)}：末端速度为零` : ''
      },
      {
        sec: 'B 伪逆', title: '合格答案这么多，挑哪一个',
        g: { q: R`平面 3R 要求末端速度 \(\dot{\mathbf x}\)。两个方程、三个未知转速。合格的 \(\dot{\mathbf q}\) 在三维空间里是什么形状？`, o: ['一个球面', '一条直线', '一个平面'], a: 1, why: '每个方程是一个平面，两个平面相交成一条直线。直线的方向正是零空间方向。' },
        why: ['合格答案有无穷多，控制器每毫秒都必须给出<b>一个</b>。', '最自然的选择：转速平方和最小，关节动得最少。', '日常：去一个很大的场馆，总挑离自己最近的那个入口｜工业现场：大多数冗余机器人控制器的默认选项'],
        q: '无穷多个答案里，默认选哪一个？',
        body: R`把 \((\dot q_1,\dot q_2,\dot q_3)\) 当成空间里的一点。\(\mathbf J\dot{\mathbf q}=\dot{\mathbf x}\) 的每一行是一个平面，交线上每一点都合格：\[\dot{\mathbf q}=\dot{\mathbf q}_{p}+\alpha\,\mathbf n\]\(\alpha\) 随意，就是上一步的自运动。点到原点的距离是 \(\|\dot{\mathbf q}\|\)。从原点向这条线作<b>垂线</b>，垂足就是转速最小的那个解，它与 \(\mathbf n\) 垂直。拖动 \(\alpha\) 看距离怎样变。`,
        bodyS: '你站在操场中间，规定只要走到画出的那条直线上就算完成任务。线上<b>哪一点都行</b>。懒人怎么走？<b>垂直</b>走过去，路最短。<br>金色小球就是懒人的选择。蓝点沿着这条线滑到别处也算完成任务，只是多走了冤枉路。',
        one: '合格解是一条线；离原点最近的那点 = 转速最小。', next: '不画图，怎么直接算出这一点？',
        note: R`画面用上一步例题的 \(\mathbf J\)，末端速度取 (1, 0)。`,
        scene: '3d', cam: { target: [0, -.2, .3], r: 5.6, th: -.7, ph: .38 },
        knobs: [{ k: 'al', label: R`沿线走 \(\alpha\)`, min: -1.2, max: 1.2, step: .05, val: .8 }],
        build(w, s) { const ax = [[1.7, 0, 0], [0, 1.7, 0], [0, 0, 1.9]];['red', 'green', 'blue'].forEach((c, i) => { w.arrow(scale(ax[i], -.9), ax[i], { c: 'gray', r: .012 }); w.label('a' + i, `\\(\\dot q_${i + 1}\\)`, scale(ax[i], 1.06), 'dim'); }); const N = unit([-1, 1, 1]), p = [0, -1, 1], sq = (n, c, u, v) => w.poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(k => add(add(p, scale(u, k[0] * 1.5)), scale(v, k[1] * 1.15))), { c, op: .2 }); s.pl = [sq([-1, -1, 0], 'gold', N, unit(cross(N, unit([-1, -1, 0])))), sq([2, 1, 1], 'green', N, unit(cross(N, unit([2, 1, 1]))))]; s.N = N; s.p0 = p; s.ln = w.cyl(add(p, scale(N, -1.7)), add(p, scale(N, 1.7)), .018, { c: 'ink' }); w.sphere([0, 0, 0], .05, { c: 'ink' }); s.mn = w.sphere(p, .085, { c: 'yellow' }); s.r0 = w.cyl([0, 0, 0], p, .015, { c: 'yellow' }); s.b = w.sphere(p, .085, { c: 'blue' }); s.r1 = w.cyl([0, 0, 0], p, .015, { c: 'blue' }); s.l = [w.label('m', '最小解', p, 'gold'), w.label('b', '另一个合格解', p, 'blue'), w.label('o', '原点', [0, 0, -.1], 'dim')]; },
        tick(w, s, t) { const q = add(s.p0, scale(s.N, s.al * Math.sqrt(3))); s.q = q; s.b.at(q); s.r1.set([0, 0, 0], q); s.pl.forEach(o => o.show(!s.locked)); s.ln.show(!s.locked); s.l[1].at(add(q, [0, 0, .1])).set(s.locked ? '一个合格解' : '另一个合格解').show(Math.abs(s.al) > .12); s.l[0].at(add(s.p0, [0, 0, -.32])).show(!s.locked); s.mn.show(!s.locked); s.r0.show(!s.locked); },
        info: s => s.q ? `\\(\\dot{\\mathbf q}\\) = ${V(s.q)}，长度 <b>${fmt(norm(s.q))}</b>（最短 ${fmt(Math.SQRT2)}）；末端速度始终是 (${fmt(-s.q[0] - s.q[1])}, ${fmt(2 * s.q[0] + s.q[1] + s.q[2])})` : ''
      },
      {
        sec: 'B 伪逆', title: '伪逆：一次算出最小解',
        why: ['上一步靠几何作垂线，程序需要一个公式。', '这个公式只用到矩阵乘法和一个小的 m×m 求逆。', '日常：手机导航直接给出最短路，不用你自己比｜工业现场：七轴臂每个控制周期都算一次它'],
        q: '转速最小的解，公式是什么？',
        body: R`最小化 \(\tfrac12\dot{\mathbf q}^{\top}\dot{\mathbf q}\)，约束 \(\mathbf J\dot{\mathbf q}=\dot{\mathbf x}\)，结果是\[\dot{\mathbf q}=\mathbf J^+\dot{\mathbf x},\qquad\mathbf J^+=\mathbf J^{\top}(\mathbf J\mathbf J^{\top})^{-1}\]\(\mathbf J^+\) 叫<b>（右）伪逆</b>（Pseudoinverse）。满足 \(\mathbf J\mathbf J^+=\mathbf I\)，但 \(\mathbf J^+\mathbf J\ne\mathbf I\)。\(\mathbf J\) 满行秩时才能这样算；靠近奇异时照第 5 章加 \(\lambda^2\mathbf I\)。画面比较同一条直线：三个关节按伪逆分工，和只准前两个关节动。`,
        bodyS: '三个人搬家，"最省力的分工"是让<b>推得动的人多推一点</b>，谁都别闲着，也别累死一个。<br>切换两种分工，末端走的是同一条直线。只让两个人干时，右边转速曲线高出一截；三个人按伪逆分工，曲线平缓。',
        one: R`\(\mathbf J^+=\mathbf J^{\top}(\mathbf J\mathbf J^{\top})^{-1}\)：满足任务且转速平方和最小。`, next: '有的关节很重，动它代价大，能不能让它少动？',
        hard: R`用拉格朗日乘子把约束并进来：\(L=\tfrac12\dot{\mathbf q}^{\top}\dot{\mathbf q}+\boldsymbol\mu^{\top}(\dot{\mathbf x}-\mathbf J\dot{\mathbf q})\)。对 \(\dot{\mathbf q}\) 求导令其为零：\(\dot{\mathbf q}=\mathbf J^{\top}\boldsymbol\mu\)。代回约束：\(\mathbf J\mathbf J^{\top}\boldsymbol\mu=\dot{\mathbf x}\)，所以 \(\boldsymbol\mu=(\mathbf J\mathbf J^{\top})^{-1}\dot{\mathbf x}\)，得到公式。<br>几何意义：\(\dot{\mathbf q}\) 是 \(\mathbf J\) 各行的组合，因此和零空间垂直，正是上一步的垂足。`,
        ex: { q: R`\(\mathbf J=\begin{bmatrix}-1&-1&0\\2&1&1\end{bmatrix}\)，\(\dot{\mathbf x}=(1,0)\)。求伪逆解。`, s: [R`\(\mathbf J\mathbf J^{\top}=\begin{bmatrix}2&-3\\-3&6\end{bmatrix}\)，行列式 \(12-9=3\)`, R`逆：\(\frac13\begin{bmatrix}6&3\\3&2\end{bmatrix}\)`, R`\(\boldsymbol\mu=\frac13(6,3)=(2,1)\)`, R`\(\dot{\mathbf q}=\mathbf J^{\top}\boldsymbol\mu=2(-1,-1,0)+1(2,1,1)=(0,-1,1)\)`], a: R`\((0,-1,1)\) rad/s，长度 1.41。和 \(\mathbf n=(-1,1,1)\) 点乘为 0，确实垂直` },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'm', label: '分工', opts: [['p', '伪逆：三个一起'], ['12', '只用关节 1、2']], val: 'p' }],
        draw(g, s, t) {
          const a = [1.6, -.4], b = [1.6, 1.2], q0 = ikphi(...a, rad(70), 1), S = B.memo(s, 'S', 0, () => ({ p: follow(q0, line(a, b, 4), 4), 12: follow(q0, line(a, b, 4), 4, null, '12') })), u = Math.min(t % 5, 4), c = s.m === 'p' ? 'blue' : 'orange', P = g.panel(0, 0, .55, 1, { x: [-.6, 2.2], y: [-1, 2], free: false }), r = pick(S[s.m], u); P.line(...a, ...b, { c: 'red', dash: true, w: 2 }); B.base2(P, 0, 0, { w: .18 }); range(5, i => B.arm2(P, B.fk(pick(S[s.m], u * i / 5).q, L3), { a: .1, c: 'gray', w: 7 })); B.arm2(P, B.fk(r.q, L3), { c }); P.text(1.6, 1.2, '末端路径', { c: 'red', fs: 13, bold: 1, dy: -14 });
          const M = 1.2; B.plot(g, [.57, 0, 1, 1], { title: '三个转速合起来的大小 rad/s', x: [0, 4], y: [0, M], xt: [0, 1, 2, 3, 4], yt: [0, .4, .8, 1.2], xl: 't / s', now: u, series: [{ pts: S.p.map(z => [z.t, norm(z.w)]), c: 'blue', to: s.m === 'p' ? u : null, al: s.m === 'p' ? 1 : .35 }, { pts: S[12].map(z => [z.t, norm(z.w)]), c: 'orange', to: s.m === 'p' ? null : u, al: s.m === 'p' ? .35 : 1 }] }); const I = k => LA.sum(S[k].map(z => dot(z.w, z.w))) * .01; s.I = [I('p'), I(12)];
        },
        info: s => s.I ? `转速平方的累计：伪逆 <b>${fmt(s.I[0])}</b>，只用两个关节 <b>${fmt(s.I[1])}</b>` : ''
      },
      {
        sec: 'B 伪逆', title: '加权伪逆：让重的少动',
        why: ['普通伪逆把每个关节当成一样"贵"。可大滑台很重，小滑台很轻。', '而且移动关节用米、转动关节用弧度，直接比大小没有意义，权重顺便解决单位问题。', '日常：搬书时动手腕，不动整个身子｜工业现场：龙门大轴 + 精密小轴，让大轴慢慢跟、小轴负责快动作'],
        q: '怎样让某些关节少出力？',
        body: R`给每个关节一个"价钱" \(w_i\gt0\)，\(\mathbf W=\operatorname{diag}(w_1,\dots,w_n)\)，改成最小化 \(\tfrac12\dot{\mathbf q}^{\top}\mathbf W\dot{\mathbf q}\)：\[\mathbf J_W^+=\mathbf W^{-1}\mathbf J^{\top}(\mathbf J\mathbf W^{-1}\mathbf J^{\top})^{-1}\]\(w_i\) 越大，关节 \(i\) 动得越少。取 \(\mathbf W=\mathbf M(\mathbf q)\)（第 8 章的质量矩阵）时，最小化的正是<b>动能</b>。画面：大滑台驮着小滑台，末端位置 \(x=q_1+q_2\)，\(\mathbf J=[1\ \ 1]\)。`,
        bodyS: '大货车上站着一个伸手递东西的人。东西要左右快速晃动时，让货车来回开多费油？不如车<b>几乎不动</b>，人伸胳膊就行。<br>权重就是"油价"。把大滑台的价钱调高，它就懒得动了，小滑台替它干活，红点走的路线完全一样。',
        one: '权重大的关节动得少，末端运动不变。', next: '除了省力，多出来的自由还能同时办别的事吗？',
        ex: { q: R`\(x=q_1+q_2\)，\(\mathbf W=\operatorname{diag}(4,1)\)，要求 \(\dot x=1\)。求 \(\dot{\mathbf q}\)。`, s: [R`\(\mathbf J\mathbf W^{-1}\mathbf J^{\top}=\frac14+1=1.25\)`, R`\(\mathbf W^{-1}\mathbf J^{\top}=(0.25,\ 1)^{\top}\)`, R`相除：\((0.25,1)/1.25=(0.2,\ 0.8)\)`], a: '大滑台 0.2，小滑台 0.8；不加权时各 0.5' },
        scene: '2d', view: { x: [-3, 3], y: [-2.2, 2.4] },
        knobs: [{ k: 'w1', label: R`大滑台权重 \(w_1\)（\(w_2=1\)）`, min: .2, max: 20, step: .2, val: 4, fmt: v => fmt(v, 1) }],
        draw(g, s, t) {
          const k = (1 / s.w1) / (1 / s.w1 + 1), x = 1.5 * Math.sin(t * 1.3), v = 1.5 * 1.3 * Math.cos(t * 1.3), a = k * x, b = (1 - k) * x; s.k = k; s.v = v; g.rect(-2.8, -1.3, 5.6, .22, { fill: 'gray', fa: .6, c: 'gray' }); range(11, i => g.line(-2.75 + i * .55, -1.3, -2.65 + i * .55, -1.08, { c: 'gray', w: 1 })); g.rect(a - 1.25, -1.05, 2.5, .8, { fill: 'gold', fa: .75, c: 'gold' }); g.text(a, -.66, `大滑台（价钱 ${fmt(s.w1, 1)}）`, { c: 'white', bold: 1, bg: false }); g.rect(a + b - .4, -.22, .8, .45, { fill: 'green', fa: .8, c: 'green' }); g.text(a + b, 0, '小滑台', { c: 'white', bold: 1, fs: 13, bg: false }); g.line(a + b, .23, a + b, .75, { c: 'ink', w: 5 }); g.dot(a + b, .8, { r: 8, c: 'red', ring: 'white', label: '末端' }); g.line(-1.5, .8, 1.5, .8, { c: 'red', dash: true, a: .5 }); g.path(range(60, i => { const u = t - i * .04; return [1.5 * Math.sin(u * 1.3), 1.2 + i * .018]; }), { c: 'red', w: 2, a: .6 }); g.path(range(60, i => { const u = t - i * .04; return [k * 1.5 * Math.sin(u * 1.3), 1.2 + i * .018]; }), { c: 'gold', w: 2.5 }); g.text(2.2, 2.1, '红：末端\n金：大滑台', { align: 'left', fs: 13, dx: -20 });
          g.arrow(a, -1.7, a + k * v * .5, -1.7, { c: 'gold', w: 5 }); g.arrow(a + k * v * .5, -1.7, a + v * .5, -1.7, { c: 'green', w: 5 });
        },
        info: s => `大滑台分到 <b>${fmt((s.k || 0) * 100, 0)}%</b>，小滑台 ${fmt(100 - (s.k || 0) * 100, 0)}%`
      },
      {
        sec: 'C 次要目标', title: '零空间投影：顺便调姿势',
        g: { q: '末端要停着不动，同时想让胳膊肘抬高。直接给关节加一个"抬肘"的转速，会怎样？', o: ['末端不动，因为抬的是肘', '末端一般会跟着被带偏', '关节互相抵消，谁也不动'], a: 1, why: '任意一组转速里通常都含有会推动末端的成分。要先把这部分滤掉，只留下零空间里的那份。' },
        why: ['多出来的自由可以拿来办第二件事，前提是<b>不打扰</b>第一件事。', '避限位、避障都要用到这一招。', '日常：一边扶稳相机一边挪脚换个舒服站姿｜工业现场：七轴臂焊接时，肘部同时避开夹具'],
        q: '怎样在不影响末端的前提下做别的事？',
        body: R`想要的附加转速 \(\dot{\mathbf q}_0\) 分成两半：会推动末端的 \(\mathbf J^+\mathbf J\dot{\mathbf q}_0\)，和不会的。只留后一半：\[\dot{\mathbf q}=\mathbf J^+\dot{\mathbf x}+\underbrace{(\mathbf I-\mathbf J^+\mathbf J)}_{\mathbf N}\,\dot{\mathbf q}_0\]\(\mathbf N\) 叫<b>零空间投影矩阵</b>（Nullraumprojektor）。验证：\(\mathbf J\mathbf N=\mathbf J-\mathbf J\mathbf J^+\mathbf J=\mathbf 0\)，所以随便什么 \(\dot{\mathbf q}_0\) 都不会推动末端。零空间只有一维时，\(\mathbf N=\mathbf n\mathbf n^{\top}/(\mathbf n^{\top}\mathbf n)\)。`,
        bodyS: '你端着一碗满满的汤，想换个站姿。直接扭身子，汤洒了；正确的做法是边扭边用手<b>补偿</b>，只留下不会晃到碗的那部分动作。<br>投影就是这个"过滤网"：漏过去的全是不碰碗的动作。关掉过滤网，看末端怎样被带跑。',
        one: '附加转速先过滤，只留零空间里的一份，末端不受影响。', next: '附加转速从哪来？最常见的用途是什么？',
        ex: { q: R`\(\mathbf n=(-1,1,1)\)，附加转速 \(\dot{\mathbf q}_0=(1,0,0)\)。求投影后的转速。`, s: [R`\(\mathbf n^{\top}\dot{\mathbf q}_0=-1\)，\(\mathbf n^{\top}\mathbf n=3\)`, R`\(\mathbf N\dot{\mathbf q}_0=\mathbf n\cdot\frac{-1}{3}=(\tfrac13,-\tfrac13,-\tfrac13)\)`, R`检查：\(\mathbf J=\begin{bmatrix}-1&-1&0\\2&1&1\end{bmatrix}\) 乘上去得 \((0,0)\)`], a: '(0.333, −0.333, −0.333) rad/s' },
        scene: '2d', view: { x: [-1.3, 2.7], y: [-1, 2.2] },
        knobs: [{ type: 'chips', k: 'm', label: '附加转速', opts: [['p', '先投影'], ['raw', '直接加上去']], val: 'raw' }],
        draw(g, s, t) {
          const x = [1.45, .75], q0 = ikphi(...x, rad(-50), 1), gz = q => scale([.9, -.8, .1], .5), S = B.memo(s, 'S', 0, () => ({ p: follow(q0, u => ({ x, v: [0, 0] }), 2.6, gz), raw: (() => { let q = q0.slice(); const o = []; for (let i = 0; i <= 260; i++) { o.push({ t: i * .01, q, p: B.fk(q, L3)[3] }); q = add(q, gz(q), .01); } return o; })() })), md = s.locked ? 'p' : s.m, u = s.locked ? 0 : Math.min(t % 3.6, 2.6), r = pick(S[md], u); g.grid(1); B.base2(g, 0, 0, { w: .2 }); B.arm2(g, B.fk(q0, L3), { a: .2, c: 'gray' }); if (!s.locked) { g.path(S[md].filter(z => z.t <= u).map(z => B.fk(z.q, L3)[1]), { c: 'green', w: 3 }); g.path([[1.45, .75], ...S[md].filter(z => z.t <= u).map(z => z.p)], { c: 'red', w: 3 }); } const P = B.fk(r.q, L3); B.arm2(g, P); g.cross(...x, { c: 'red', r: 13, w: 2 }); g.text(...x, '末端应该停在这', { c: 'red', bold: 1, dy: 26, dx: 34, fs: 13 }); g.text(...P[1], '肘', { c: 'green', bold: 1, dy: -20 }); s.e = norm(sub(r.p, x));
        },
        info: s => `末端偏离 <b>${fmt((s.e || 0) * 1000, 0)}</b> mm。附加转速固定为 (0.45, −0.40, 0.05) rad/s`
      },
      {
        sec: 'C 次要目标', title: '避开关节极限',
        why: ['普通伪逆只看眼前这一刻，不管关节有没有快转到头。', '把"远离极限"写成一个打分函数，沿着让分数变好的方向走就行。', '日常：上厕所前先把椅子转到方便起身的角度｜工业现场：长焊缝中途撞到限位会停机，必须提前绕开'],
        q: '附加转速怎样取，才能远离关节极限？',
        body: R`给姿势打分，越偏离中点分越高（越差）：\[H(\mathbf q)=\sum_i\Big(\frac{q_i-\bar q_i}{q_{i,max}-q_{i,min}}\Big)^2\]\(\bar q_i\) 是行程中点。<b>梯度</b> \(\nabla H\) 是把 \(H\) 对每个 \(q_i\) 求偏导排成的列，指向变差最快的方向。取反方向：\[\dot{\mathbf q}_0=-k\,\nabla H(\mathbf q)\]代入上一步的投影公式。这叫<b>梯度投影法</b>。对照：同一条末端直线，右图看关节 2 的角度和限位线。`,
        bodyS: '系鞋带系到一半发现腰弯到底了，多难受。会偷懒的人会一边系，一边悄悄把脚往回挪，让腰<b>始终留有余地</b>。<br>两条手臂走同一条直线：灰色只顾眼前，关节 2 冲过了红色限位线；蓝色一路悄悄调整，安全走完。',
        one: '给姿势打分，沿变好的方向走，再投影进零空间。', next: '同样的套路，能不能用来躲开障碍物？',
        note: '梯度投影是"软"保护，k 太小仍可能超限。真机还会再加硬限位检查。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'k', label: '力度 k', min: 0, max: 8, step: .5, val: 4, fmt: v => fmt(v, 1) }],
        draw(g, s, t) {
          const a = [1.9, .6], b = [.5, 1.0], q0 = ikphi(...a, rad(30), 1), R0 = [2 * PI, rad(220), rad(220)], gh = q => q.map((v, i) => -s.k * 2 * v / (R0[i] * R0[i]) * 6), S0 = B.memo(s, 'S0', 0, () => follow(q0, line(a, b, 4), 4)), S1 = B.memo(s, 'S1', s.k, () => follow(q0, line(a, b, 4), 4, gh)), u = Math.min(t % 5, 4), P = g.panel(0, 0, .52, 1, { x: [-.7, 2.2], y: [-1, 2], free: false }), r0 = pick(S0, u), r1 = pick(S1, u); P.line(...a, ...b, { c: 'red', dash: true, w: 2 }); B.base2(P, 0, 0, { w: .18 }); B.arm2(P, B.fk(r0.q, L3), { c: 'gray', a: .45 }); B.arm2(P, B.fk(r1.q, L3));
          B.plot(g, [.54, 0, 1, 1], { title: '关节 2 角度 / 度', x: [0, 4], y: [40, 150], xt: [0, 1, 2, 3, 4], yt: [60, 80, 100, 120, 140], xl: 't / s', now: u, legend: [['只用伪逆', 'gray'], ['加避限位', 'blue']], series: [{ pts: [[0, 110], [4, 110]], c: 'red', dash: true }, { pts: S0.map(z => [z.t, deg(z.q[1])]), c: 'gray', to: u }, { pts: S1.map(z => [z.t, deg(z.q[1])]), c: 'blue', to: u }] }); s.mx = [Math.max(...S0.map(z => deg(z.q[1]))), Math.max(...S1.map(z => deg(z.q[1])))];
        },
        info: s => s.mx ? `关节 2 最大角：只用伪逆 <b>${fmt(s.mx[0], 0)}°</b>（限位 110°），加避限位 <b>${fmt(s.mx[1], 0)}°</b>` : ''
      },
      {
        sec: 'C 次要目标', title: '躲开障碍物',
        why: ['末端路径本身不碰东西，但胳膊肘可能会撞上。', '打分函数换成"离障碍物多远"，其余公式一个字都不用改。', '日常：从栏杆缝里伸手拿东西，手去目标，胳膊躲栏杆｜工业现场：车身内部焊接，手臂要绕开门框'],
        q: '末端走自己的路，手臂怎么顺便躲开障碍？',
        body: R`\(d(\mathbf q)\) = 手臂各段到障碍物的<b>最小距离</b>（点到线段的距离，第 12 章细讲）。小于安全距离 \(d_0\) 时才出手：\[\dot{\mathbf q}_0=k\,\frac{d_0-d}{d_0}\,\nabla d(\mathbf q),\qquad d\lt d_0\]\(\nabla d\) 指向距离增大最快的方向，画面里它是用"每个关节挪一点点，看距离变多少"算出来的。冗余度只有 1，能躲开的程度有限；不够时只能改末端路径。`,
        bodyS: '在挤满人的地铁里伸手扶拉环：手的目标不变，胳膊肘要<b>缩着点</b>，别碰到旁边的人。<br>离得远时不用管；一旦有人靠近，就悄悄收一收。灰色手臂直接从障碍物身上穿过去，蓝色手臂把肘部收开，手走的路一模一样。',
        one: '打分函数换成"离障碍的距离"，沿增大的方向投影。', next: '想同时满足好几个要求，互相打架时听谁的？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'k', label: '避障力度 k', min: 0, max: 10, step: 1, val: 6 }],
        draw(g, s, t) {
          const o = [.9, .75], a = [1.9, .9], b = [.9, 1.6], d0 = .45, q0 = ikphi(...a, 0, 1), gd = q => { const d = dmin(q, o); if (d > d0) return [0, 0, 0]; const gr = q.map((_, i) => { const p = q.slice(); p[i] += 1e-4; return (dmin(p, o) - d) / 1e-4; }); return scale(gr, s.k * (d0 - d) / d0); }, S0 = B.memo(s, 'S0', 0, () => follow(q0, line(a, b, 4), 4).map(z => ({ ...z, d: dmin(z.q, o) }))), S1 = B.memo(s, 'S1', s.k, () => follow(q0, line(a, b, 4), 4, gd).map(z => ({ ...z, d: dmin(z.q, o) }))), u = Math.min(t % 5, 4), P = g.panel(0, 0, .55, 1, { x: [-.5, 2.2], y: [-.7, 2], free: false }), r0 = pick(S0, u), r1 = pick(S1, u);
          P.circle(...o, d0, { c: 'orange', w: 1.3, dash: true }); P.circle(...o, .13, { fill: 'red', fa: .8, c: 'red' }); P.text(...o, '障碍', { c: 'white', fs: 12, bold: 1, bg: false }); P.line(...a, ...b, { c: 'red', dash: true, w: 2 }); B.base2(P, 0, 0, { w: .18 }); B.arm2(P, B.fk(r0.q, L3), { c: 'gray', a: .4 }); B.arm2(P, B.fk(r1.q, L3));
          B.plot(g, [.57, 0, 1, 1], { title: '手臂到障碍中心的距离 / m', x: [0, 4], y: [0, .5], xt: [0, 1, 2, 3, 4], yt: [0, .1, .2, .3, .4, .5], xl: 't / s', now: u, series: [{ pts: [[0, .13], [4, .13]], c: 'red', dash: true }, { pts: S0.map(z => [z.t, z.d]), c: 'gray', to: u }, { pts: S1.map(z => [z.t, z.d]), c: 'blue', to: u }] }); s.mn = [Math.min(...S0.map(z => z.d)), Math.min(...S1.map(z => z.d))];
        },
        info: s => s.mn ? `最近距离：不避障 <b>${fmt(s.mn[0])}</b> m，避障 <b>${fmt(s.mn[1])}</b> m（障碍半径 0.13，红线）` : ''
      },
      {
        sec: 'C 次要目标', title: '主次分明：两个任务排优先级',
        why: ['避限位、避障都是"尽量"。有时第二件事也是一个明确的位置要求。', '把两件事硬塞进一个方程，做不到时会<b>两头都做不好</b>。', '日常：先保证孩子安全，再考虑走哪条路快｜工业现场：人形机器人：先保平衡，再伸手，最后才是好看'],
        q: '两个任务冲突时，怎样保证重要的那个？',
        body: R`任务 1（主）：\(\dot{\mathbf x}_1=\mathbf J_1\dot{\mathbf q}\)；任务 2（次）：\(\dot{\mathbf x}_2=\mathbf J_2\dot{\mathbf q}\)。只在任务 1 的零空间里做任务 2：\[\dot{\mathbf q}=\mathbf J_1^+\dot{\mathbf x}_1+(\mathbf J_2\mathbf N_1)^+\big(\dot{\mathbf x}_2-\mathbf J_2\mathbf J_1^+\dot{\mathbf x}_1\big)\]括号里先扣掉任务 1 已经顺带完成的部分。做不到时，任务 2 自动退让，任务 1 不受影响。画面是平面 4R：红点（主）管末端，绿点（次）管第 2 节的端点。把绿点拖到够不到的地方试试。`,
        bodyS: '左手扶稳梯子（主），右手去够灯泡（次）。灯泡近，两件事都做到；灯泡太远，<b>右手宁可够不着</b>，左手也绝不松开梯子。<br>拖动绿点：近处手臂两头都满足；拖远了，绿点跟不上，红点始终稳稳不动。',
        one: '次要任务只在主任务的零空间里做，冲突时次要的让路。', next: '伪逆这么好用，长期循环跑下去会怎样？',
        mis: '把 J₁ 和 J₂ 上下叠起来求一次伪逆——两者冲突时得到的是折中，主任务也会出现误差。',
        scene: '2d', view: { x: [-1.4, 2.9], y: [-1.3, 2.2] }, drag: '拖动绿点（次要）和红点（主要）',
        knobs: [{ type: 'button', label: '回到初始位置', on(s) { s.A = [1.7, .5]; s.C = [.85, 1.05]; } }],
        init(s) { s.A = [1.7, .5]; s.C = [.85, 1.05]; s.qq = [1.2, -.6, -.9, -.3]; },
        draw(g, s, t, dt) {
          const l = [.9, .6, .6, .5]; for (let k = 0; k < 3; k++) { const J1 = B.jac(s.qq, l), P = B.fk(s.qq, l), j2 = B.jac(s.qq.slice(0, 2), l), J2 = j2.map(r => [...r, 0, 0]), cap = (e, m) => { const n = norm(e); return n > m ? scale(e, m / n) : e; }, v1 = cap(scale(sub(s.A, P[4]), 6), 1.6), v2 = cap(scale(sub(s.C, P[2]), 5), 1.3), P1 = pinv(J1, .04), w1 = mul(P1, v1), N = sub(LA.I(4), mul(P1, J1)), JN = mul(J2, N), JT = LA.T(JN), Q = mul(JN, JT); Q[0][0] += .003; Q[1][1] += .003; const w = add(w1, mul(N, mul(JT, solve(Q, sub(v2, mul(J2, w1)))))); s.qq = add(s.qq, w.map(x => clamp(x, -4, 4)), Math.min(dt, .05) / 3); }
          const P = B.fk(s.qq, l); g.grid(1); B.base2(g, 0, 0, { w: .2 }); B.arm2(g, P, { c: ['blue', 'blue', 'sky', 'sky'] }); g.line(...P[2], ...s.C, { c: 'green', dash: true, w: 2 }); g.line(...P[4], ...s.A, { c: 'red', dash: true, w: 2 }); g.dot(...P[2], { r: 7, c: 'green', ring: 'white' }); g.handle('c', s.C, { c: 'green', label: '次要', r: 8 }); g.handle('a', s.A, { c: 'red', label: '主要', r: 8 }); s.e = [norm(sub(s.A, P[4])), norm(sub(s.C, P[2]))];
        },
        info: s => s.e ? `主任务误差 <b>${fmt(s.e[0] * 1000, 0)}</b> mm，次任务误差 <b>${fmt(s.e[1] * 1000, 0)}</b> mm` : ''
      },
      {
        sec: 'C 次要目标', title: '末端绕一圈回来以后',
        g: { q: '平面 3R 用伪逆让末端反复画同一个圆。末端回到起点时，关节角也回到原来的值吗？', o: ['会，末端位置一样，关节角就一样', '一般不会，每绕一圈都偏一点点', '只有第一圈不会，之后稳定不变'], a: 1, why: '伪逆只保证每一刻转速最小，没有记住"该回到哪个姿势"。冗余意味着同一个末端位置对应很多姿势，它就慢慢漂走了。' },
        why: ['同一个工位要重复几万次，机器人的姿势必须让人放心。', '要回答的问题：末端轨迹在重复，关节轨迹跟不跟着重复。', '日常：沿着操场一圈圈地走，每次都回到同一个起点｜工业现场：循环作业要检查每一次的姿势是否安全'],
        q: '伪逆控制长期循环运行会怎样？',
        body: R`对非冗余机器人，末端位置决定关节角（同一组解内），走一圈必然复原。冗余时 \(\dot{\mathbf q}=\mathbf J^+(\mathbf q)\dot{\mathbf x}\) 一般<b>不可积</b>：\[\oint\mathbf J^+(\mathbf q)\,d\mathbf x\ne\mathbf 0\]说明不存在一个函数 \(\mathbf q=\mathbf f(\mathbf x)\) 与它对应，关节走不成闭环，这叫<b>不可循环</b>（nicht zyklisch）。解决：加"回到参考姿势"的次要目标 \(\dot{\mathbf q}_0=k(\mathbf q_{ref}-\mathbf q)\)，或添一行约束把 \(\mathbf J\) 补成方阵。`,
        bodyS: '每次搬完椅子都"就近"放下，搬四次以后，椅子已经挪到了房间另一头，虽然每次你都觉得只偏了一点点。<br>右图是四圈里关节 1 的角度，每圈开头用圆点标出：不加"回家"目标时，圆点一路往下掉；加上以后，圆点排成一条平线。',
        one: '伪逆不记得起点，循环运动时姿势会漂；要加回位目标。', next: '运动说完了。下一章开始问：推动这些连杆要多大的力？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'm', label: '次要目标', opts: [['n', '不加'], ['h', '回到参考姿势']], val: 'n' }],
        draw(g, s, t) {
          const c = [1.2, .9], r = .45, T = 4, w = 2 * PI / T, path = u => ({ x: [c[0] + r * Math.cos(w * u), c[1] + r * Math.sin(w * u)], v: [-r * w * Math.sin(w * u), r * w * Math.cos(w * u)] }), q0 = ikphi(c[0] + r, c[1], rad(-30), 1), S = B.memo(s, 'S' + s.m, 0, () => follow(q0, path, 16, s.m === 'h' ? q => scale(sub(q0, q), 3) : null)), u = s.locked ? 0 : Math.min(t * 1.6 % 19, 16), z = pick(S, u), n = Math.floor(u / T + 1e-6), P = g.panel(0, 0, .52, 1, { x: [-.5, 2.1], y: [-.8, 2], free: false, title: s.locked ? '' : `第 ${Math.min(4, n + 1)} 圈` }); P.circle(...c, r, { c: 'red', dash: true, w: 2 }); B.base2(P, 0, 0, { w: .16 }); if (!s.locked) range(n + 1, i => B.arm2(P, B.fk(pick(S, i * T).q, L3), { c: 'gray', a: .22, w: 8 })); B.arm2(P, B.fk(z.q, L3)); P.dot(c[0] + r, c[1], { r: 5, c: 'green' }); P.text(c[0] + r, c[1], '起点', { c: 'green', bold: 1, fs: 13, dx: 22, dy: 0 });
          const p = B.plot(g, [.54, 0, 1, 1], { title: '关节 1 角度 / 度', x: [0, 16], y: [-20, 60], xt: [0, 4, 8, 12, 16], yt: [-20, 0, 20, 40, 60], xl: 't / s', now: u, series: [{ pts: S.filter((_, i) => i % 5 === 0).map(z => [z.t, deg(z.q[0])]), c: 'blue', to: u }] }); if (!s.locked) range(n + 1, i => { const y = deg(pick(S, i * T).q[0]); p.dot(i * T, y, { r: 6, c: 'red', ring: 'white' }); p.text(i * T, y, fmt(y, 0) + '°', { c: 'red', bold: 1, fs: 13, dy: -16, dx: i === 4 ? -8 : i ? 0 : 18 }); }); s.d = deg(pick(S, 16).q[0] - q0[0]);
        },
        info: s => `四圈以后关节 1 偏了 <b>${fmt(s.d || 0, 0)}°</b>`
      }
    ],
    quiz: [
      { q: '六轴臂做喷漆，喷枪绕自身轴线的角度无所谓。冗余度是？', o: ['0', '1', '2', '6'], a: 1, e: '任务只有 5 维（位置 3 + 喷枪轴方向 2），6 − 5 = 1。冗余要相对任务来说。' },
      { q: R`\(\dot{\mathbf q}\) 在 \(\mathbf J\) 的零空间里，意味着什么？`, o: ['关节不动', '手臂处于奇异位形', '末端速度为零', '关节速度最小'], a: 2, e: R`零空间的定义就是 \(\mathbf J\dot{\mathbf q}=\mathbf 0\)。关节可以在动，冗余时不奇异也有零空间。` },
      { q: R`右伪逆 \(\mathbf J^+=\mathbf J^{\top}(\mathbf J\mathbf J^{\top})^{-1}\) 给出的解有什么特点？`, o: ['关节转速平方和最小', '到达目标所用的时间最短', '电机消耗的能量最小', '自动避开关节的极限位置'], a: 0, e: '它只最小化转速的平方和。省能量要用质量矩阵加权，避极限要另加次要目标。' },
      { q: '加权伪逆里把关节 1 的权重调得很大，会怎样？', o: ['关节 1 动得更多', '末端运动跟着变慢', '关节 1 几乎不动', '机构的零空间消失'], a: 2, e: '权重是"价钱"，贵的关节少用。只要其他关节还能完成任务，末端速度不变。' },
      { q: R`\(\dot{\mathbf q}=\mathbf J^+\dot{\mathbf x}+(\mathbf I-\mathbf J^+\mathbf J)\dot{\mathbf q}_0\)。改变 \(\dot{\mathbf q}_0\) 会影响什么？`, o: ['末端速度', '末端点的位置误差', '什么都不影响', '手臂的内部姿势'], a: 3, e: R`\(\mathbf J(\mathbf I-\mathbf J^+\mathbf J)=\mathbf 0\)，所以末端不受影响，变的只有肘部等内部姿势。` }
    ],
    drills: [
      { q: R`\(\mathbf J=\begin{bmatrix}1&0&1\\0&1&1\end{bmatrix}\)，\(\dot{\mathbf x}=(3,0)\)。求伪逆解和零空间方向。`, en: R`\(\mathbf J=\begin{bmatrix}1&0&1\\0&1&1\end{bmatrix}\), \(\dot{\mathbf x}=(3,0)\). Compute the pseudoinverse solution and the direction of the null space.`, de: R`\(\mathbf J=\begin{bmatrix}1&0&1\\0&1&1\end{bmatrix}\), \(\dot{\mathbf x}=(3,0)\). Berechnen Sie die Lösung mit der Pseudoinversen und die Richtung des Nullraums.`, s: [R`\(\mathbf J\mathbf J^{\top}=\begin{bmatrix}2&1\\1&2\end{bmatrix}\)，逆 \(=\frac13\begin{bmatrix}2&-1\\-1&2\end{bmatrix}\)`, R`\(\boldsymbol\mu=\frac13(6,-3)=(2,-1)\)`, R`\(\dot{\mathbf q}=2(1,0,1)-1(0,1,1)=(2,-1,1)\)`, R`零空间：\((1,0,1)\times(0,1,1)=(-1,-1,1)\)；点乘 \(-2+1+1=0\)，垂直`], a: R`\(\dot{\mathbf q}=(2,-1,1)\)，零空间方向 \((-1,-1,1)\)` },
      { q: R`沿用上题，附加转速 \(\dot{\mathbf q}_0=(0,0,3)\)。求加上零空间投影后的总转速，并验证末端速度。`, en: R`Continuing the previous problem, add the joint velocity \(\dot{\mathbf q}_0=(0,0,3)\). Compute the total joint velocity after applying the null-space projection and verify the end-effector velocity.`, de: R`Ergänzen Sie in der vorherigen Aufgabe die zusätzliche Gelenkgeschwindigkeit \(\dot{\mathbf q}_0=(0,0,3)\). Berechnen Sie die gesamte Gelenkgeschwindigkeit mit Nullraumprojektion und überprüfen Sie die Endeffektorgeschwindigkeit.`, s: [R`\(\mathbf n=(-1,-1,1)\)，\(\mathbf n^{\top}\dot{\mathbf q}_0=3\)，\(\mathbf n^{\top}\mathbf n=3\)`, R`\(\mathbf N\dot{\mathbf q}_0=\mathbf n\cdot1=(-1,-1,1)\)`, R`总：\((2,-1,1)+(-1,-1,1)=(1,-2,2)\)`, R`\(\mathbf J\dot{\mathbf q}=(1+2,\ -2+2)=(3,0)\)`], a: '(1, −2, 2)，末端速度仍是 (3, 0)' },
      { q: R`龙门轴（关节 1）+ 伸缩轴（关节 2）：\(x=q_1+q_2\)。要求 \(\dot x=0.6\) m/s，想让龙门轴只出 0.1 m/s。权重比 \(w_1:w_2\) 取多少？`, en: R`A gantry axis (joint 1) plus a telescopic axis (joint 2): \(x=q_1+q_2\). It is required that \(\dot x=0.6\) m/s with the gantry axis contributing only 0.1 m/s. What weighting ratio \(w_1:w_2\) must be chosen?`, de: R`Eine Portalachse (Gelenk 1) und eine Teleskopachse (Gelenk 2): \(x=q_1+q_2\). Gefordert ist \(\dot x=0.6\) m/s, wobei die Portalachse nur 0,1 m/s beitragen soll. Wie ist das Gewichtsverhältnis \(w_1:w_2\) zu wählen?`, s: [R`加权伪逆的分配：\(\dot q_1:\dot q_2=\frac1{w_1}:\frac1{w_2}\)`, R`\(\dot q_2=0.5\)，所以 \(\frac1{w_1}:\frac1{w_2}=0.1:0.5\)`], a: R`\(w_1:w_2=5:1\)` },
      { q: '（概念）七轴臂重复同一个取放循环，几千次后肘部撞到了旁边的护栏，但末端位置一直准确。解释原因，给出两种改法。', en: R`(Conceptual) A seven-axis arm repeats the same pick-and-place cycle. After several thousand cycles its elbow hits the neighbouring guard rail, although the end-effector position has remained accurate. Explain why and give two ways to fix it.`, de: R`(Verständnisfrage) Ein Siebenachsarm wiederholt denselben Pick-and-Place-Zyklus. Nach einigen tausend Durchläufen stößt sein Ellbogen an das benachbarte Schutzgitter, obwohl die Endeffektorposition stets genau war. Erklären Sie die Ursache und nennen Sie zwei Abhilfen.`, s: ['末端 6 维，关节 7 个，冗余度 1，同一末端位姿对应一条姿势曲线', '普通伪逆只最小化瞬时转速，关节走不成闭环，姿势每圈漂一点', '改法一：在零空间里加"回到参考姿势"的次要目标', '改法二：添一行约束（例如固定肘部平面角），把雅可比补成 7×7 方阵'], a: '伪逆控制不可循环导致姿势漂移；加回位目标或附加约束' }
    ],
    summary: [
      { t: '冗余度', d: '相对任务来说', f: R`r=n-m` },
      { t: '零空间', d: '关节动、末端不动的转速', f: R`\mathbf J\dot{\mathbf q}=\mathbf 0` },
      { t: '伪逆', d: '满足任务、转速平方和最小', f: R`\mathbf J^+=\mathbf J^{\top}(\mathbf J\mathbf J^{\top})^{-1}` },
      { t: '加权伪逆', d: '贵的关节少动；权重也统一单位', f: R`\mathbf W^{-1}\mathbf J^{\top}(\mathbf J\mathbf W^{-1}\mathbf J^{\top})^{-1}` },
      { t: '次要目标', d: '避限位、避障：先投影再加', f: R`\dot{\mathbf q}=\mathbf J^+\dot{\mathbf x}+(\mathbf I-\mathbf J^+\mathbf J)\dot{\mathbf q}_0` },
      { t: '不可循环', d: '末端闭合，关节会漂；加回位目标' }
    ],
    read: [
      { b: 'sic', s: '第 3 章，按索引查 "redundancy"', t: '读冗余度、零空间和次要任务。' },
      { b: 'mr', s: '第 6 章 6.3 节', t: '读逆速度运动学里伪逆的用法。' }
    ]
  });
})();
