/* IN2138 第 7 章：势场法。链条：地形比喻 → 引力 → 斥力 → 合力 → 沿合力走 → 步长 → 卡住 → 摇一摇 → 波前当势场 → 导航函数 → 总账 */
(function () {
  const L = LIB_in2138, { seg, fmt, clamp, lerp } = LA;
  const ok = t => '<span class="ok">' + t + '</span>', no = t => '<span class="no">' + t + '</span>';
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const BOX = L.rect(4.2, 3.1, 5.4, 4.3), WALL = L.rect(5.8, 1.5, 6.3, 4.5), CORR = [L.rect(3, 1, 7, 2.3), L.rect(3, 3.7, 7, 5)];
  const GOAL = [9, 3];
  const world = (obs, over) => Object.assign({ goal: GOAL, obs, z: .5, e: 1, Q: 1.2, d: 2 }, over);
  const VIEW = { x: [-.15, 10.15], y: [-.15, 6.15] };
  const room = (g, obs) => { g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); obs.forEach(o => L.obst(g, o)); };
  const inObs = (p, obs) => obs.some(o => L.inside(p, o));
  const inRoom = p => [clamp(p[0], .1, 9.9), clamp(p[1], .1, 5.9)];
  const goalDot = (g, p) => { g.dot(...p, { r: 8, c: 'gold', ring: 'white' }); g.text(p[0], p[1], '终点', { c: 'gold', bold: 1, dy: 20 }); };
  const vec = (g, p, F, c, k = .5) => { const m = Math.hypot(...F) * k, s = m > 2 ? 2 / m : 1; if (m > .03) g.arrow(p[0], p[1], p[0] + F[0] * k * s, p[1] + F[1] * k * s, { c, w: 4 }); };
  const field = (g, P) => { for (let x = .5; x < 10; x += .8) for (let y = .4; y < 6; y += .8) { const p = [x, y]; if (inObs(p, P.obs)) continue; const F = L.force(p, P).F, m = Math.hypot(...F) || 1; g.arrow(x, y, x + .4 * F[0] / m, y + .4 * F[1] / m, { c: 'mut', w: 1.5, head: 6 }); } };
  const cut = (P, k) => P.slice(0, Math.max(2, Math.round(P.length * k)));
  const walkPath = (g, P, t, color) => { const Q = cut(P, seg(t % 7, .3, 5.5)); g.path(Q, { c: color || 'green', w: 4 }); g.circle(...Q[Q.length - 1], .17, { fill: color || 'green', fa: .95, c: 'white' }); };
  const memo = {};
  const once = (k, f) => memo[k] || (memo[k] = f());
  /* 第 10 步：球世界 */
  const WD = { c: [0, 0], r: 5 }, ND = [{ c: [0, 0], r: 1 }, { c: [2, 2.2], r: .7 }, { c: [-2, -1.5], r: .8 }], NG = [3.2, -1];
  const nav = (q, k) => L.nav(q, WD, ND, NG, k);
  const navPath = (k, start) => once('nav' + k + start, () => { const P = [start]; let q = start; for (let i = 0; i < 500; i++) { const h = 1e-4, gx = (nav([q[0] + h, q[1]], k) - nav([q[0] - h, q[1]], k)), gy = (nav([q[0], q[1] + h], k) - nav([q[0], q[1] - h], k)), m = Math.hypot(gx, gy); if (m < 1e-14) break; const p = [q[0] - .07 * gx / m, q[1] - .07 * gy / m]; if (nav(p, k) >= nav(q, k)) break; q = p; P.push(q); if (D(q, NG) < .12) { P.push(NG); break; } } return P; });
  const minima = k => once('min' + k, () => L.minima(q => nav(q, k), -5, 5, -5, 5, .05));
  /* 第 1 步三维地形 */
  const U1 = world([BOX]);
  const hgt = p => Math.min(9, L.force(p, U1).U) * .38;

  RCI.chapter(7, {
    title: '势场法', en: 'Potential Functions',
    intro: {
      need: '向量相加和求长度。第 1、5 章里的"最近距离"。不需要会求导。',
      goals: ['在给定点上画出并算出引力、斥力和合力', '说明局部极小是什么并在场景里指出来', '讲清导航函数解决了什么问题', '比较势场法与前几章方法的长短']
    },
    steps: [
      {
        sec: 'A 引力斥力', title: '把目标想成一个坑',
        why: ['前几章要先建一张网，再在网上搜；能不能边走边算？', '让目标吸、障碍推，走哪一步当场算得出来。', '日常：水往低处流｜工业现场：机械臂避开传感器刚看到的人'],
        q: '怎样只凭当前位置决定下一步往哪走？',
        body: R`给每个位置一个"高度" \(U(q)\)：终点最低（<b>引力势</b>），障碍附近隆起（<b>斥力势</b>）。机器人像小球顺着<b>最陡的下坡</b>滚。<br>画面里的网格高度就是 \(U\)：远处是斜坡，终点是坑底，方块那里鼓起一座山，绿球滚下去。`,
        bodyS: '把房间铺成一张弹力布：终点按下去成坑，箱子底下顶起成小山。放一颗珠子，它自己绕过山滚进坑里。',
        one: '势能低处是目标，沿下坡走。', next: '这个"坑"的形状具体怎么定？',
        scene: '3d', cam: { target: [0, 0, 1], r: 15, th: -1.95, ph: .75 },
        build(w) {
          const P = (x, y) => [x - 5, y - 3, hgt([x, y])];
          for (let y = 0; y <= 6.001; y += .4) w.line(LA.range(51, i => P(i * .2, y)), { c: 'blue', r: .012 });
          for (let x = 0; x <= 10.001; x += .5) w.line(LA.range(31, j => P(x, j * .2)), { c: 'blue', r: .012 });
          w.sphere(P(...GOAL), .2, { c: 'gold' }); w.label('g', '终点', [GOAL[0] - 5, 0, .9], 'gold'); w.label('h', '障碍处隆起', [-.2, .7, hgt([4.8, 3.7]) + .7], 'red');
          const r = L.gdesc([1, 3.3], U1, .1); this.P = r.path.map(p => { const q = P(...p); return [q[0], q[1], q[2] + .18]; }); w.line(this.P, { c: 'green', r: .05 });
          this.ball = w.sphere(this.P[0], .2, { c: 'green' });
        },
        tick(w, s, t) { const k = seg(t % 6, .3, 5) * (this.P.length - 1), i = Math.min(this.P.length - 2, Math.floor(k)); this.ball.at(this.P[i].map((v, j) => lerp(v, this.P[i + 1][j], k - i))); }
      },
      {
        sec: 'A 引力斥力', title: '引力：越远拉得越狠吗',
        why: ['引力决定机器人往终点靠的强弱。', '远处和近处要分开定，不然一头快一头慢。', '日常：离目的地远时快走，快到了放慢｜工业现场：机械臂靠近目标时自动减速'],
        q: '引力势和引力怎么定义？',
        body: R`近处用二次势 \(U=\tfrac12\zeta d^2\)，力 \(F=-\zeta(q-q_g)\)，大小正比于距离 \(d\)，接近终点自然变小。<br>但很远时二次势的力太大，改用<b>锥形势</b>：距离超过 \(d^*\) 后力大小固定为 \(\zeta d^*\)，势是 \(U=\zeta d^* d-\tfrac12\zeta d^{*2}\)（\(d=d^*\) 处与二次势接上）。例：\(\zeta=1,d^*=2,d=5\) 时 \(U=8\)，力 2。<br>画面里取 \(\zeta=0.5\)、\(d^*=2\)，所以远处力的大小停在 1。`,
        bodyS: '远处像上了恒速的传送带，不管多远拉力一样；进了两米内，像弹簧，越近拉得越轻，稳稳停下。',
        one: '近处二次势，远处锥形势，力指向终点。', next: '障碍又怎么推它？',
        drag: '拖绿点',
        ex: { q: R`\(\zeta=2\)，终点相对机器人偏移 (3,4)，二次势。求 \(U\) 和力。`, s: [R`\(d=5\)，\(U=\tfrac12\cdot2\cdot25=25\)`, R`\(F=\zeta(q_g-q)=(6,8)\)`], a: 'U = 25，F = (6, 8)，大小 10' },
        scene: '2d', view: VIEW,
        init(s) { s.p = [2.5, 1.5]; },
        draw(g, s) {
          const P = world([]); s.p = inRoom(s.p); g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); g.circle(...GOAL, P.d, { c: 'gold', w: 1.5, dash: [6, 6] }); goalDot(g, GOAL);
          vec(g, s.p, L.att(s.p, P).F, 'green', 1.2); g.handle('p', s.p, { c: 'blue', r: 9 });
        },
        info: s => { const P = world([]), d = D(s.p, GOAL), a = L.att(s.p, P); return '距离 ' + fmt(d) + '　' + (d > P.d ? '锥形段' : '二次段') + '　力大小 <b>' + fmt(Math.hypot(...a.F)) + '</b>'; }
      },
      {
        sec: 'A 引力斥力', title: '远处的墙还推不推',
        why: ['只有引力的话，机器人会朝挡路的东西直冲过去。', '靠得越近推得越猛，机器人就撞不上。', '日常：在屋里走动要顾着墙和柱子｜工业现场：协作机械臂要对旁边的人和设备作出反应'],
        q: '斥力势该是什么样子？',
        g: { q: '机器人离一堵墙还有 5 米，远得很。按势场法的常见设计，这堵墙给它的推力是多少？', o: ['正好是零，超出作用距离', '与引力大小相等而方向相反', '很小但不是零，距离越远越弱'], a: 0, why: '常见设计给斥力定一个作用距离 Q*，本页默认 1.2 米，5 米早已超出，推力直接取零。远处不该干扰，否则不相干的墙也会把路线推偏。' },
        body: R`设 \(D\) 是到最近障碍点的距离。当 \(D\le Q^*\)
\[U=\tfrac12\eta\left(\tfrac1D-\tfrac1{Q^*}\right)^2,\;F=\eta\left(\tfrac1D-\tfrac1{Q^*}\right)\tfrac{1}{D^2}\,\hat n\]
超过 \(Q^*\) 时 \(U=0\)、\(F=0\)。\(\hat n\) 指向远离最近点的方向。\(D\to0\) 时力趋于无穷。`,
        bodyS: '只有靠近时才有"推你一下"的手：离得越近推得越凶，贴上时推力大到不可能撞进去；离远了手就收回去。',
        one: '只有 Q* 以内才推，越近越猛。', next: '引力和斥力同时存在时，朝哪走？',
        note: '这种 1/D − 1/Q* 的写法是最常见的一种选择，还有很多别的势函数。',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'Q', label: '作用距离 Q*', min: .5, max: 2.5, step: .1, val: 1.2 }],
        init(s) { s.p = [3, 3.6]; },
        draw(g, s) {
          const P = world([BOX], { Q: s.Q }); s.p = inRoom(s.p);
          if (s.locked) { g.rect(0, 0, 10, 6, { c: 'gray', w: 2, r: 0 }); L.obst(g, L.rect(7, 1, 7.4, 5)); g.dot(2, 3, { r: 8, c: 'blue', ring: 'white' }); g.arrow(2.15, 3, 6.95, 3, { both: true, c: 'mut' }); g.text(4.5, 3, '5 m', { dy: -14, bold: 1 }); return; }
          room(g, [BOX]);
          g.poly(L.grow(BOX, s.Q), { c: 'red', w: 1.5, dash: [6, 6] }); vec(g, s.p, L.rep(s.p, P).F, 'red', 1); g.handle('p', s.p, { c: 'blue', r: 9 });
        },
        info: s => { if (s.locked) return ''; const P = world([BOX], { Q: s.Q }), c = L.closest(s.p, BOX); return inObs(s.p, [BOX]) ? no('在障碍里') : '最近距离 D = ' + fmt(c.d) + '　斥力大小 <b>' + fmt(Math.hypot(...L.rep(s.p, P).F)) + '</b>'; }
      },
      {
        sec: 'A 引力斥力', title: '把两股力加起来',
        why: ['机器人实际执行的是合力。', '考试常让在给定点上画合力并算大小。', '日常：拔河时绳子的运动由两边力之和决定｜工业现场：控制器每周期相加后限幅'],
        q: '合力怎么算、怎么画？',
        body: R`\[F=F_\text{att}+F_\text{rep}\]
向量按<b>平行四边形</b>相加：绿是引力，红是斥力，对角线上的蓝箭头是合力。<br>步骤：找终点方向→算引力；找最近障碍点→算斥力；两个分量分别相加。多个障碍时每个算一次斥力，全部加起来。拖机器人点。`,
        bodyS: '一根绳拉向终点，一只手从障碍那边推。两个力一起作用，实际移动方向是它们的"对角线"。',
        one: '合力是引力和各个斥力的向量和。', next: '沿着合力一步步走，能走到吗？',
        drag: '拖蓝点',
        ex: { q: R`终点在机器人偏移 (3,4) 处，\(\zeta=1\)（二次段）。最近障碍点偏移 (0.6,0.8)，\(\eta=4\)、\(Q^*=2\)。求合力。`, s: [R`引力 (3,4)`, R`\(D=1\)，斥力大小 \(4(1-0.5)/1=2\)，方向 (−0.6,−0.8)`, R`斥力 (−1.2,−1.6)`], a: '合力 (1.8, 2.4)，大小 3' },
        scene: '2d', view: VIEW,
        init(s) { s.p = [5, 2.4]; },
        draw(g, s) {
          const P = world([BOX]); s.p = inRoom(s.p); room(g, [BOX]); goalDot(g, GOAL);
          const f = L.force(s.p, P), k = 1.6, tip = F => { const m = Math.hypot(...F) * k, c = m > 2 ? 2 / m : 1; return [s.p[0] + F[0] * k * c, s.p[1] + F[1] * k * c]; }; g.line(...tip(f.A), ...tip(f.F), { c: 'mut', dash: [4, 4] }); g.line(...tip(f.R), ...tip(f.F), { c: 'mut', dash: [4, 4] }); vec(g, s.p, f.A, 'green', k); vec(g, s.p, f.R, 'red', k); vec(g, s.p, f.F, 'blue', k); g.handle('p', s.p, { c: 'blue', r: 9 });
        },
        info: s => { const f = L.force(s.p, world([BOX])); return inObs(s.p, [BOX]) ? no('在障碍里') : '<span class="ok">引力 ' + fmt(Math.hypot(...f.A)) + '</span>　<span class="no">斥力 ' + fmt(Math.hypot(...f.R)) + '</span>　合力 <b>' + fmt(Math.hypot(...f.F)) + '</b>'; }
      },
      {
        sec: 'B 下坡走', title: '一步一步沿合力走',
        why: ['合力只是一个方向，要反复执行才是路径。', '这个循环就是梯度下降。', '日常：雾里下山每步朝脚下最陡处走｜工业现场：反应式避障每周期执行一步'],
        q: '沿合力反复走会得到什么？',
        body: R`<b>梯度下降</b>：\(q_{k+1}=q_k+\alpha\,\dfrac{F(q_k)}{\lVert F(q_k)\rVert}\)，每步长 \(\alpha\)。到终点附近或力为零时停。<br>拖旋钮单步走，拖起点换出发处。箭头是各处合力方向。势能大体一步比一步低，理想情况下不会绕回；步子大时会回升、抖动，画面步长 0.1 也有几步略微回升。`,
        bodyS: '每走一步问一次"现在往哪推"，照着走固定一小步。重复上百次，就成了一条弯弯的路。',
        one: '反复沿合力走小步，就是梯度下降。', next: '步子迈大一点会怎样？',
        drag: '拖蓝点起点',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '走了几步', min: 0, max: 200, step: 2, val: 200 }],
        init(s) { s.a = [1, 3.3]; },
        draw(g, s, t) {
          const P = world([BOX]); s.a = inRoom(s.a); room(g, [BOX]); field(g, P); goalDot(g, GOAL);
          if (!inObs(s.a, [BOX])) { const r = L.gdesc(s.a, P, .1), n = Math.min(s.n, Math.round((r.path.length - 1) * seg(t, .3, 3))); const Q = r.path.slice(0, n + 1); if (Q.length > 1) g.path(Q, { c: 'green', w: 4 }); g.circle(...Q[Q.length - 1], .17, { fill: 'green', fa: .95, c: 'white' }); }
          g.handle('a', s.a, { c: 'blue', r: 9 });
        },
        info: s => { if (inObs(s.a, [BOX])) return no('起点在障碍里'); const r = L.gdesc(s.a, world([BOX]), .1); return '全程 ' + (r.path.length - 1) + ' 步，结束：' + (r.reason === 'goal' ? ok('到达终点') : no(r.reason === 'stuck' ? '卡住' : '未到达')); }
      },
      {
        sec: 'B 下坡走', title: '步子迈大了会怎样',
        why: ['步长是实现时必须定的参数。', '窄处最考验步长选得对不对。', '日常：下陡坡时要掂量步子迈多大｜工业现场：步长是调参时要反复试的量'],
        q: '步长对行走的结果有什么影响？',
        g: { q: '机器人要穿过两堵墙之间的窄走廊。把梯度下降的步长调得很大，最可能出现什么现象？', o: ['势能消失，机器人原地不动', '冲过中线左右摆，甚至撞墙', '走得更快，路径和原来一样'], a: 1, why: '一步跨过了中间的低谷跑到另一侧墙附近，斥力把它弹回，步子越大摆得越厉害，可能冲进墙里。' },
        body: R`每一步都按<b>当前位置</b>的力走完整个 \(\alpha\)，中途不再看。走廊里两侧斥力很陡，大步会跨过谷底。<br>拖步长：很小时走得顺；大步长的结果<b>不稳定</b>，好坏不单调：0.3、0.4 卡住，0.35 和 0.45 到 0.6 左右摆着能到，0.65 到 0.95 又卡住，1.0 撞墙。实际系统常让步长随力的大小缩放。`,
        bodyS: '在上下两面墙之间大步走：一步偏到上墙边，又被推回下墙边，来回晃。小步走则稳稳在中间。',
        one: '步长太大会振荡或撞墙。', next: '步长调好了，是不是一定能到？',
        scene: '2d', view: VIEW,
        knobs: [{ k: 'al', label: '步长 α', min: .05, max: 1, step: .05, val: .6 }],
        draw(g, s, t) {
          const P = world(CORR); room(g, CORR); goalDot(g, GOAL);
          if (s.locked) { g.text(2, 3, '?', { c: 'mut', fs: 30, bold: 1 }); g.dot(1, 3.35, { r: 8, c: 'blue', ring: 'white' }); return; }
          const r = L.gdesc([1, 3.35], P, +s.al.toFixed(2)); walkPath(g, r.path, t, r.reason === 'goal' ? 'green' : 'red');
        },
        info: s => { if (s.locked) return ''; const r = L.gdesc([1, 3.35], world(CORR), +s.al.toFixed(2)); return r.reason === 'goal' ? ok('到达终点') + '（' + (r.path.length - 1) + ' 步）' : no(r.reason === 'hit' ? '撞进墙里' : '来回打转，卡住'); }
      },
      {
        sec: 'C 卡住了', title: '走到头会怎样',
        why: ['这是分析势场法绕不开的一个情形。', '认得出、指得出是考试常见题。', '日常：朝着目标走，中间隔着一堵墙｜工业现场：扫地机遇到 U 形家具'],
        q: '引力和斥力一起作用，最后会走到哪？',
        g: { q: '终点在一堵长墙的正后方，起点在墙前面，与终点正对着。按引力加斥力走，机器人最后会怎样？', o: ['穿过墙体直接到终点', '沿着墙绕过端头到达', '停在墙前某处不再动'], a: 2, why: '墙正对时斥力和引力共线反向，某处正好抵消；往旁边偏一点又被引力拉回中线，于是停住。' },
        body: R`正对墙时，引力向前、斥力向后，某处相互抵消。这种不是终点、周围势能都更高的点叫<b>局部极小</b>（local minimum）。<br>梯度下降走到这附近只能来回踏步。势场法因此<b>不完备</b>：有路也可能找不到。`,
        bodyS: '小球滚进半坡上一个浅坑，四周都比它高，虽然大坑在墙那边，它自己翻不过去。',
        one: '局部极小：力为零却没到终点。', next: '怎么让机器人爬出这个坑？',
        mis: '只要把引力系数调大就不会卡——调大只是移动平衡点，撞墙风险随之上升。',
        scene: '2d', view: VIEW,
        draw(g, s, t) {
          const P = world([WALL]); room(g, [WALL]); goalDot(g, GOAL);
          if (s.locked) { g.dot(1, 3, { r: 8, c: 'blue', ring: 'white' }); g.text(3.5, 3, '?', { c: 'mut', fs: 30, bold: 1 }); return; }
          field(g, P); const r = L.gdesc([1, 3], P, .1); walkPath(g, r.path, t, 'red'); g.text(5, 3.6, '局部极小', { c: 'red', bold: 1 });
        },
        info: s => { if (s.locked) return ''; const r = L.gdesc([1, 3], world([WALL]), .1), q = r.path[r.path.length - 1]; return '停在 (' + fmt(q[0], 1) + ', ' + fmt(q[1], 1) + ')，离终点还有 <b>' + fmt(D(q, GOAL)) + '</b>'; }
      },
      {
        sec: 'C 卡住了', title: '摇一摇，爬出坑',
        why: ['最简单的补救办法，也是很多系统里在用的。', '知道它靠运气，就知道它不保证什么。', '日常：抽屉卡住时晃一晃｜工业现场：清洁机器人卡住后随机转向再走'],
        q: '卡住以后怎样逃出来？',
        body: R`发现原地打转时做一段<b>随机游走</b>（random walk）：随机方向走若干小步，再继续下坡。<br>换随机种子看结果：有时几步就绕过墙端，有时试很久。它能增加成功机会，但<b>没有确定的时间上限</b>。<br>进一步的想法是记住去过的坑并把它填高。`,
        bodyS: '卡在墙角时就随便踢几下再往前冲。踢得巧一次成功，踢得不巧要好几次，没人能保证几次一定行。',
        one: '随机游走能脱困，但靠运气。', next: '有没有根本不产生坑的"势能"？',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'sd', label: '随机种子', opts: [[9, '甲'], [3, '乙'], [7, '丙']], val: 9 }],
        draw(g, s, t) {
          const P = world([WALL]); room(g, [WALL]); goalDot(g, GOAL);
          const r = once('rw' + s.sd, () => L.gdesc([1, 3], P, .1, 3000, { n: 25, rng: LA.rng(+s.sd) })); walkPath(g, r.path, t, r.reason === 'goal' ? 'green' : 'red');
        },
        info: s => { const r = once('rw' + s.sd, () => L.gdesc([1, 3], world([WALL]), .1, 3000, { n: 25, rng: LA.rng(+s.sd) })); return '总步数 <b>' + (r.path.length - 1) + '</b>　' + (r.reason === 'goal' ? ok('到达') : no('没到')); }
      },
      {
        sec: 'D 导航函数', title: '用波前当高度',
        why: ['第 3 章的数字天然没有坑。', '这说明坑不是势场思想的必然，是那种公式的问题。', '日常：按到出口还有几步走，不会进死胡同｜工业现场：网格地图上常用距离场代替势场'],
        q: '有没有一种"高度"保证只有终点最低？',
        body: R`第 3 章的<b>波前编号</b>：每个非终点格都有一个邻居比它小 1。所以它<b>没有局部极小</b>，下坡一定到终点。<br>代价是要先知道整张地图并跑一次扩展，且只在网格上。画面的 U 形陷阱里，只朝终点靠近会卡住，跟着波前不会。`,
        bodyS: '每块砖上写着离出口几步。只要跟着数字变小走，永远有下一步可走，绝不会停在半路。',
        one: '波前编号没有局部极小。', next: '能不能在连续空间里也做到？',
        scene: '2d', view: { x: [-.3, 12.3], y: [-.3, 8.3] },
        knobs: [{ type: 'chips', k: 'm', label: '高度', opts: [['w', '波前'], ['a', '只有直线引力']], val: 'w' }],
        draw(g, s, t) {
          const M = once('trap', () => L.gridOf(['............', '............', '.....####...', '........#...', '........#...', '........#...', '.....####...', '............']));
          const goal = [10, 4], start = [2, 3], v = L.wave(M, goal, 4);
          L.drawGrid(g, v, { fill: c => c === 1 ? ['gray', .75] : null, text: c => s.m === 'w' && c > 1 ? c : '' });
          g.rect(goal[0] + .08, goal[1] + .08, .84, .84, { c: 'gold', w: 4 }); g.rect(start[0] + .08, start[1] + .08, .84, .84, { c: 'blue', w: 4 });
          if (s.m === 'w') { const P = L.descend(v, start, 4); walkPath(g, P.map(p => [p[0] + .5, p[1] + .5]), t, 'green'); }
          else {
            const P = [start]; let q = start;
            for (;;) { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(d => [q[0] + d[0], q[1] + d[1]]).filter(p => M[p[1]] && M[p[1]][p[0]] === false && D(p, goal) < D(q, goal)); if (!nb.length) break; q = nb.sort((a, b) => D(a, goal) - D(b, goal))[0]; P.push(q); }
            walkPath(g, P.map(p => [p[0] + .5, p[1] + .5]), t, 'red');
          }
        },
        info: s => s.m === 'w' ? ok('顺着编号下降，到达') : no('只朝终点靠近：停在凹槽里')
      },
      {
        sec: 'D 导航函数', title: '导航函数',
        why: ['理论上能造出只有一个极小的连续势能。', '课程考题常问它是什么、前提是什么。', '日常：地形只有一个最低点时水必然汇到那里｜工业现场：研究和验证场景中用作参照'],
        q: '连续空间里有没有没有局部极小的势函数？',
        body: R`<b>导航函数</b>（navigation function，Rimon 与 Koditschek）：
\[\varphi=\frac{d_g^2}{\left(d_g^{2\kappa}+\beta\right)^{1/\kappa}}\]
\(d_g\) 是到终点距离，\(\beta\) 在障碍和边界处为 0。<br>对"圆形世界"，\(\kappa\) <b>足够大</b>时只有终点一个极小。切换 \(\kappa\) 看假坑消失。`,
        bodyS: '给高度公式加一个旋钮：调小时地形上有别的小坑；调大过某个值，小坑都被抹平，只剩终点一个。前提是房间和障碍都是圆的。',
        one: 'κ 足够大时，球世界里只剩终点一个极小。', next: '势场法整体上值不值得用？',
        note: '一般形状的地图要先做坐标变换，构造困难，实际很少直接用。',
        scene: '2d', view: { x: [-5.3, 5.3], y: [-5.3, 5.3] },
        knobs: [{ type: 'chips', k: 'k', label: 'κ', opts: [[2, '2'], [3, '3'], [4, '4'], [6, '6']], val: 2 }],
        draw(g, s, t) {
          const k = +s.k;
          const H = once('heat' + k, () => { const n = 40, v = []; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = [-5 + (i + .5) * .25, -5 + (j + .5) * .25]; if (D(p, WD.c) < WD.r && ND.every(o => D(p, o.c) > o.r)) v.push([p, nav(p, k)]); } const sorted = v.map(x => x[1]).sort((a, b) => a - b); return v.map(([p, z]) => [p, sorted.indexOf(z) / sorted.length]); });
          H.forEach(([p, r]) => g.rect(p[0] - .125, p[1] - .125, .25, .25, { fill: 'blue', fa: .06 + .6 * r, c: null, r: 0 }));
          g.circle(...WD.c, WD.r, { c: 'gray', w: 3 }); ND.forEach(o => g.circle(...o.c, o.r, { fill: 'gray', fa: .85, c: 'gray' }));
          const P = navPath(k, [-2.5, 3.5]); walkPath(g, P, t, D(P[P.length - 1], NG) < .2 ? 'green' : 'red');
          minima(k).forEach(m => { if (D(m, NG) > .2) { g.dot(...m, { r: 7, c: 'red', ring: 'white' }); g.text(m[0], m[1], '假坑', { c: 'red', bold: 1, dy: -16 }); } });
          goalDot(g, NG);
        },
        info: s => { const n = minima(+s.k).length; return '网格检查找到极小点 <b>' + n + '</b> 个' + (n === 1 ? '（只有终点）' : ''); }
      },
      {
        sec: 'D 导航函数', title: '势场法算总账',
        why: ['考试要能比较它与建图类方法。', '它在实时避障里仍常被用作一层。', '日常：快但可能走进死胡同｜工业现场：全局规划给路线，势场负责避开突然出现的物体'],
        q: '势场法适合什么场合？',
        body: R`<table><tr><th>问题</th><th>回答</th></tr><tr><td>完备</td><td>否（局部极小）；导航函数除外</td></tr><tr><td>最优</td><td>否</td></tr><tr><td>代价</td><td>每步很低，可实时</td></tr><tr><td>失败</td><td>局部极小、窄道振荡</td></tr></table>高维机械臂里常与随机方法配合。`,
        bodyS: '优点：算得快，边走边看也能用。缺点：可能在半路停住，也可能在窄处发抖。',
        one: '快而不保证；常作为局部层。', next: '下一章：不建精确几何，靠随机撒点覆盖高维空间——PRM。',
        mis: '势场法就是最短路——它只沿局部下坡，既不保证最短，也不保证能到。',
        scene: '2d', view: VIEW,
        draw(g, s, t) { const P = world([BOX]); room(g, [BOX]); field(g, P); goalDot(g, GOAL); walkPath(g, L.gdesc([1, 3.3], P, .1).path, t, 'green'); },
        info: () => ''
      }
    ],
    quiz: [
      { q: '斥力势只在距障碍一定范围内非零，这样设计为了什么？', o: ['让引力在远处变为零值', '远处障碍不干扰机器人', '保证机器人走直线前进', '使路径总长度达到最短'], a: 1, e: '作用距离外力和势都是零。' },
      { q: '二次引力势 ½ζd² 的力大小与距离 d 是什么关系？', o: ['随距离按指数级衰减', '反比于距离 d 的平方', '与距离无关保持恒定', '正比于到终点的距离'], a: 3, e: '力是 ζd，越近越小。' },
      { q: '什么是局部极小？', o: ['周围更高但不是终点的点', '整张地图里势能最低的点', '斥力势刚好变为零的边界', '引力与斥力同向叠加的点'], a: 0, e: '力为零又不在终点，梯度下降会停住。' },
      { q: '随机游走用于脱困，它有什么不足？', o: ['会让原本的终点位置移动', '只适用于二维平面环境', '成功所需步数没有上限', '需要事先算好完整可见图'], a: 2, e: '靠运气，不保证确定的时间内成功。' },
      { q: '导航函数在什么条件下只有终点一个极小？', o: ['球世界且 κ 取得足够大', '任意形状且 κ 取为零值', '障碍为多边形且步长很大', '引力系数远大于斥力系数'], a: 0, e: '结论针对球世界，κ 需大于某个阈值。' },
      { q: '相比可见图，势场法明显的优势是什么？', o: ['适用任意地图而无须调参数', '能保证找到全局最短的路径', '一定不会停在半路的某个点', '每一步计算少，可实时执行'], a: 3, e: '它只看当前位置，代价低。' }
    ],
    drills: [
      {
        en: R`Robot at (0,0), goal at (3,4), ζ = 1 (quadratic). The closest obstacle point is (0.6,0.8), η = 4, Q* = 2. Draw both forces and compute the net force.`,
        q: '机器人在 (0,0)，终点 (3,4)，ζ=1（二次）。最近障碍点 (0.6,0.8)，η=4，Q*=2。画出两个力并求合力。',
        s: ['引力 = (3,4)', R`D = 1，斥力大小 \(4(1-\tfrac12)=2\)`, '方向背离障碍 (−0.6,−0.8)', '斥力 = (−1.2,−1.6)'], a: '合力 (1.8, 2.4)，大小 3'
      },
      {
        en: R`1D: goal at x = 5 (ζ = 1), point obstacle at x = 3, η = 1, Q* = 2. Evaluate the net force at x = 2 and x = 2.5 (robot to the left of the obstacle). What follows?`,
        q: '一维：终点 x=5（ζ=1），点障碍在 x=3，η=1，Q*=2。求 x=2 与 x=2.5 处的合力（机器人在障碍左侧）。本题只看合力怎样变号，它说明什么？',
        s: [R`x=2：引力 +3，D=1，斥力大小 0.5 向左，合力 +2.5`, R`x=2.5：引力 +2.5，D=0.5，斥力 \((2-0.5)/0.25=6\) 向左，合力 −3.5`], a: '两点间合力变号，中间有平衡点，下坡法会停在这里。一维里障碍本来就挡住了路；二维时可以从旁边绕过，但势场法仍可能停在这类点'
      },
      {
        en: R`Conic attraction with ζ = 2 and d* = 2: the robot is 5 m from the goal. Give U and |F|.`,
        q: 'ζ=2、d*=2 的引力势，机器人离终点 5 m（锥形段）。求 U 和力的大小。',
        s: [R`\(U=\zeta d^* d-\tfrac12\zeta d^{*2}=20-4\)`, R`\(|F|=\zeta d^*\)`], a: 'U = 16，|F| = 4'
      },
      {
        en: R`Why can a wavefront-numbered grid never trap a descending robot in a local minimum?`,
        q: '为什么沿波前编号下降不会落入局部极小？',
        s: ['除终点外每个可达格是被某个编号小 1 的邻格扩出来的', '所以总有更低的邻居'], a: '每个非终点可达格都有编号更小的邻格'
      }
    ],
    summary: [
      { t: '引力', d: '近处二次，远处锥形', f: 'U=\\tfrac12\\zeta d^2' },
      { t: '斥力', d: 'Q* 内起作用', f: 'U=\\tfrac12\\eta(1/D-1/Q^*)^2' },
      { t: '梯度下降', d: '沿合力走小步；步长太大会振荡', f: '' },
      { t: '局部极小', d: '力为零却没到；不完备', f: '' },
      { t: '补救', d: '随机游走、波前高度、导航函数', f: '' },
      { t: '取舍', d: '快、可实时，但无保证', f: '' }
    ],
    read: [
      { b: 'choset', s: '第 4 章 Potential Functions', t: '读引力斥力势、局部极小和导航函数' },
      { b: 'lavalle', s: '第 8 章', t: '按索引查 navigation function' }
    ]
  });
})();
