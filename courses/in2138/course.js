RCI.course({
  id: 'in2138', code: 'IN2138', title: '机器人运动规划', en: 'Robot Motion Planning', color: '#5c7a12', version: 1,
  intro: '让机器人自己找出一条不撞东西的路：有地图时直接算，维数太高时靠撒点，没有地图时边走边画，传感器不准时用概率把误差补回来。',
  exam: '笔试 75 分钟，闭卷，不允许带小抄和计算器，只带书写和画图工具。要求能讲清直接法与概率法规划的原理，为一个具体的机器人系统设定基于卡尔曼滤波的多传感器融合参数（考虑测量的不确定性），并在此基础上搭建 SLAM。以当年公告为准',
  source: { name: 'TUMonline 模块描述 IN2138', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=473874' },
  books: {
    choset: { a: 'Howie Choset 等', t: 'Principles of Robot Motion: Theory, Algorithms, and Implementations', e: 'MIT Press，2005；TUMonline 模块描述列的参考书' },
    lavalle: { a: 'Steven M. LaValle', t: 'Planning Algorithms', e: 'Cambridge University Press，2006；作者主页有免费网页版', url: 'https://lavalle.pl/planning/', free: true }
  },
  chapters: [
    { title: '构型空间', en: 'Configuration Space' },
    { title: 'Bug 算法', en: 'Bug Algorithms' },
    { title: '波前与网格', en: 'Wavefront Planning on Grids' },
    { title: '可见图', en: 'Visibility Graphs' },
    { title: 'Voronoi 图', en: 'Voronoi Diagrams' },
    { title: '单元分解与覆盖', en: 'Cell Decomposition and Coverage' },
    { title: '势场法', en: 'Potential Fields' },
    { title: '概率路线图 PRM', en: 'Probabilistic Roadmaps' },
    { title: '单次查询与 RRT', en: 'Single-Query Planning and RRT' },
    { title: '扩张性与窄通道', en: 'Expansiveness and Narrow Passages' },
    { title: '卡尔曼滤波', en: 'Kalman Filtering' },
    { title: 'EKF 与 UKF', en: 'Extended and Unscented Kalman Filters' },
    { title: '贝叶斯与粒子滤波', en: 'Bayes and Particle Filters' },
    { title: 'SLAM 与综合', en: 'SLAM and Wrap-up' }
  ],
  syllabus: [
    { off: 'complete knowledge about the environment', zh: '环境完全已知时的规划', ch: [1, 3, 4, 5, 6] },
    { off: 'partial knowledge of the local area', zh: '只知道身边一小片时的规划', ch: [2, 7] },
    { off: 'probabilistic sampling in high-dimensional spaces', zh: '高维空间里的概率采样', ch: [8, 9, 10] },
    { off: 'bug-algorithms', zh: 'Bug 算法', ch: [2] },
    { off: 'direct planning methods for planar robots', zh: '平面机器人的直接规划方法', ch: [1, 3, 4, 5, 6, 7] },
    { off: 'probabilistic road-maps', zh: '概率路线图', ch: [8, 9, 10] },
    { off: 'Kalman Filter techniques … to compensate errors in the data', zh: '用卡尔曼滤波类方法补偿数据里的误差', ch: [11, 12] },
    { off: 'build maps of the environment based on Simultaneous Localization and Mapping (SLAM)', zh: '用 SLAM（同时定位与建图）建环境地图', ch: [14] },
    { off: 'particle filtering approaches', zh: '粒子滤波方法', ch: [13, 14] }
  ],
  beyond: '章节顺序照课程主页大纲的几大块（表示、规划、概率路线图、扩张性、传感器融合）。构型空间、覆盖式规划、RRT 一类单次查询方法、扩张性分析、EKF 与 UKF 没有逐字写在模块描述里，它们是理解上面这些条目绕不开的部分。'
});

/* 本课多章共用的小工具：凸多边形几何、闵可夫斯基和、画障碍和两节臂 */
window.LIB_in2138 = (function () {
  const L = {}, cos = Math.cos, sin = Math.sin;
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  L.cross = cross;
  L.rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  L.shift = (P, p) => P.map(q => [q[0] + p[0], q[1] + p[1]]);
  L.neg = P => P.map(q => [-q[0], -q[1]]);
  L.rot = (P, a) => P.map(q => [q[0] * cos(a) - q[1] * sin(a), q[0] * sin(a) + q[1] * cos(a)]);
  /* 凸包（单调链），返回逆时针顶点，去掉共线点 */
  L.hull = pts => {
    const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); if (P.length < 3) return P;
    const half = Q => { const H = []; Q.forEach(p => { while (H.length > 1 && cross(H[H.length - 2], H[H.length - 1], p) <= 1e-9) H.pop(); H.push(p); }); H.pop(); return H; };
    return half(P).concat(half(P.reverse()));
  };
  /* 两个凸多边形的闵可夫斯基和 */
  L.msum = (P, Q) => L.hull(P.flatMap(p => Q.map(q => [p[0] + q[0], p[1] + q[1]])));
  /* 点在凸多边形（逆时针）内部 */
  L.inside = (p, P) => P.every((a, i) => cross(a, P[(i + 1) % P.length], p) > 1e-9);
  L.segD = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = LA.clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  L.distPoly = (p, P) => L.inside(p, P) ? 0 : Math.min(...P.map((a, i) => L.segD(p, a, P[(i + 1) % P.length])));
  /* 线段到凸多边形的最短距离（相交时为 0） */
  L.segPoly = (a, b, P) => {
    const cut = P.some((c, i) => { const d = P[(i + 1) % P.length]; return cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0; });
    if (cut || L.inside(a, P) || L.inside(b, P)) return 0;
    return Math.min(L.distPoly(a, P), L.distPoly(b, P), ...P.map(v => L.segD(v, a, b)));
  };
  /* 两个凸多边形内部是否重叠（分离轴） */
  L.overlap = (P, Q) => ![P, Q].some(S => S.some((a, i) => {
    const b = S[(i + 1) % S.length], n = [b[1] - a[1], a[0] - b[0]], pr = R => R.map(v => v[0] * n[0] + v[1] * n[1]);
    const u = pr(P), v = pr(Q); return Math.max(...u) <= Math.min(...v) + 1e-9 || Math.max(...v) <= Math.min(...u) + 1e-9;
  }));
  /* 凸多边形（逆时针）向外长胖 r，角变成圆弧 */
  L.grow = (P, r) => {
    const n = P.length, nrm = i => { const a = P[i], b = P[(i + 1) % n]; return Math.atan2(a[0] - b[0], b[1] - a[1]); }, out = [];
    P.forEach((v, i) => { const a0 = nrm((i + n - 1) % n); let a1 = nrm(i); while (a1 < a0) a1 += 2 * Math.PI; for (let k = 0; k <= 8; k++) { const a = a0 + (a1 - a0) * k / 8; out.push([v[0] + r * cos(a), v[1] + r * sin(a)]); } });
    return out;
  };
  /* —— 第 2 章：Bug 算法。障碍 = 互不相交的简单多边形（逆时针） —— */
  const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  L.D = D;
  L.inPoly = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  L.perim = P => LA.sum(P.map((a, i) => D(a, P[(i + 1) % P.length])));
  /* 沿边界走过弧长 s 处的点 */
  L.atS = (P, s) => { const per = L.perim(P); s = ((s % per) + per) % per; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], d = D(a, b); if (s <= d + 1e-12) return [a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d]; s -= d; } return P[0]; };
  /* 从弧长 s0 沿边界走 ds（可为负），返回经过的折线 */
  L.walk = (P, s0, ds) => {
    const per = L.perim(P), at = []; let c = 0; P.forEach((a, i) => { at.push(c); c += D(a, P[(i + 1) % P.length]); });
    const mid = []; const lo = Math.min(s0, s0 + ds), hi = Math.max(s0, s0 + ds);
    for (let k = Math.floor(lo / per) - 1; k <= Math.ceil(hi / per) + 1; k++) at.forEach((v, i) => { const u = v + k * per; if (u > lo + 1e-9 && u < hi - 1e-9) mid.push([u, P[i]]); });
    mid.sort((a, b) => ds >= 0 ? a[0] - b[0] : b[0] - a[0]);
    return [L.atS(P, s0), ...mid.map(m => m[1]), L.atS(P, s0 + ds)];
  };
  /* 线段 a→b 与边界的交点：t 为线段参数，s 为边界弧长 */
  L.cuts = (a, b, P) => {
    const out = []; let c = 0;
    P.forEach((u, i) => {
      const v = P[(i + 1) % P.length], d = D(u, v), rx = b[0] - a[0], ry = b[1] - a[1], ex = v[0] - u[0], ey = v[1] - u[1], den = rx * ey - ry * ex;
      if (Math.abs(den) > 1e-12) { const t = ((u[0] - a[0]) * ey - (u[1] - a[1]) * ex) / den, w = ((u[0] - a[0]) * ry - (u[1] - a[1]) * rx) / den; if (t >= -1e-9 && t <= 1 + 1e-9 && w >= -1e-9 && w < 1 - 1e-9) out.push({ t, s: c + w * d, p: [a[0] + t * rx, a[1] + t * ry] }); }
      c += d;
    });
    return out.sort((x, y) => x.t - y.t);
  };
  /* 从 p 朝 q 走，是否立刻进入某个障碍 */
  L.blocked = (p, q, polys) => { const d = D(p, q) || 1, e = [p[0] + (q[0] - p[0]) / d * 1e-5, p[1] + (q[1] - p[1]) / d * 1e-5]; return polys.some(P => L.inPoly(e, P)); };
  /* 第一次撞到哪里 */
  L.hit = (a, b, polys) => {
    let best = null;
    polys.forEach((P, k) => L.cuts(a, b, P).forEach(c => {
      if (c.t < 1e-7 || (best && c.t >= best.t)) return;
      const t2 = Math.min(1, c.t + 1e-6), e = [a[0] + (b[0] - a[0]) * t2, a[1] + (b[1] - a[1]) * t2];
      if (L.inPoly(e, P)) best = Object.assign({ k }, c);
    }));
    return best;
  };
  /* kind: 'bug0' | 'bug1' | 'bug2'；turn: 撞上后左转 'L' 或右转 'R' */
  L.bug = (kind, start, goal, polys, turn = 'L') => {
    const dir = turn === 'L' ? -1 : 1, segs = [], ev = [], hits = []; let x = start.slice(), ok = false, why = '';
    const add = (P, m) => segs.push({ P, m });
    for (let it = 0; it < 12; it++) {
      const h = L.hit(x, goal, polys);
      if (!h) { add([x, goal], 'go'); ok = true; break; }
      add([x, h.p], 'go'); ev.push({ p: h.p, t: 'H', i: ev.filter(e => e.t === 'H').length + 1 });
      const P = polys[h.k], per = L.perim(P);
      if (kind === 'bug0') {
        if (hits.some(q => D(q, h.p) < .02)) { why = 'loop'; break; }
        hits.push(h.p);
        let u = .02; const stuck = q => { if (L.blocked(q, goal, polys)) return true; const c = L.hit(q, goal, polys); return !!c && c.t * D(q, goal) < 2.5; };   // 要朝终点走得出一段（2.5 m）才算能走
        while (u < per && stuck(L.atS(P, h.s + dir * u))) u += .02;
        if (u >= per) { add(L.walk(P, h.s, dir * per), 'wall'); why = 'no'; break; }
        add(L.walk(P, h.s, dir * u), 'wall'); x = L.atS(P, h.s + dir * u);
      } else if (kind === 'bug1') {
        add(L.walk(P, h.s, dir * per), 'wall');
        let best = null, c = 0;
        P.forEach((a, i) => { const b = P[(i + 1) % P.length], d = D(a, b), w = LA.clamp(((goal[0] - a[0]) * (b[0] - a[0]) + (goal[1] - a[1]) * (b[1] - a[1])) / (d * d), 0, 1), q = [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w], r = D(q, goal); if (!best || r < best.r - 1e-9) best = { r, s: c + w * d, p: q }; c += d; });
        const fwd = (((best.s - h.s) * dir % per) + per) % per, back = per - fwd;
        add(L.walk(P, h.s, fwd <= back + 1e-9 ? dir * fwd : -dir * back), 'back'); ev.push({ p: best.p, t: 'L', i: ev.filter(e => e.t === 'L').length + 1 });
        if (L.blocked(best.p, goal, polys)) { why = 'no'; break; }
        x = best.p;
      } else {
        const d0 = D(h.p, goal);
        const cand = L.cuts(start, goal, P).filter(c => D(c.p, goal) < d0 - 1e-6 && !L.blocked(c.p, goal, polys)).map(c => ({ c, a: (((c.s - h.s) * dir % per) + per) % per })).sort((u, v) => u.a - v.a)[0];
        if (!cand) { add(L.walk(P, h.s, dir * per), 'wall'); why = 'no'; break; }
        add(L.walk(P, h.s, dir * cand.a), 'wall'); ev.push({ p: cand.c.p, t: 'L', i: ev.filter(e => e.t === 'L').length + 1 }); x = cand.c.p;
      }
    }
    const len = LA.sum(segs.map(g => LA.sum(g.P.slice(1).map((q, i) => D(g.P[i], q)))));
    const n = polys.map(P => L.cuts(start, goal, P).length);
    return { segs, ev, ok, why, len, n, per: polys.map(L.perim), D: D(start, goal) };
  };
  /* 取路径前 u 米：返回各段和当前位置 */
  L.cut = (segs, u) => {
    const out = []; let end = segs[0].P[0];
    for (const g of segs) {
      const Q = [g.P[0]];
      for (let i = 1; i < g.P.length; i++) { const a = g.P[i - 1], b = g.P[i], d = D(a, b); if (u < d) { const k = d ? Math.max(0, u) / d : 0; end = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; Q.push(end); out.push({ P: Q, m: g.m }); return { out, end }; } u -= d; Q.push(b); end = b; }
      out.push({ P: Q, m: g.m });
    }
    return { out, end };
  };
  /* —— 切线 Bug（凸障碍）—— */
  L.range = (x, th, R, polys) => { const q = [x[0] + R * cos(th), x[1] + R * sin(th)], h = L.hit(x, q, polys); return h ? h.t * R : R; };
  L.sense = (x, goal, R, polys) => {
    const dg = D(x, goal), r = Math.min(R, dg), far = [x[0] + (goal[0] - x[0]) / dg * r, x[1] + (goal[1] - x[1]) / dg * r], h = L.hit(x, far, polys);
    if (!h) return { free: true, to: goal, O: [] };
    const P = polys[h.k], per = L.perim(P), a0 = Math.atan2(goal[1] - x[1], goal[0] - x[0]); let lo = null, hi = null;
    for (let s = 0; s < per; s += .03) {
      const q = L.atS(P, s); if (D(x, q) > R + 1e-9) continue;
      const c = L.hit(x, q, polys); if (c && c.t < .99) continue;
      const a = LA.wrap(Math.atan2(q[1] - x[1], q[0] - x[0]) - a0);
      if (!lo || a < lo.a) lo = { a, p: q }; if (!hi || a > hi.a) hi = { a, p: q };
    }
    const O = [hi, lo].filter(Boolean).map(o => ({ p: o.p, a: o.a, h: D(x, o.p) + D(o.p, goal) }));
    const best = O[0] && O[1] && O[1].h < O[0].h ? 1 : 0;
    return { free: false, to: O[best] ? O[best].p : far, O, best, k: h.k };
  };
  /* 切线 Bug 完整版（凸障碍）：朝目标运动时每步重选启发距离最小的端头；h 开始变大就转入沿边模式；
     d_reach（量程内能直达的点里离终点最近）小于 d_followed（沿边以来感知到的边界离终点最近）时离开。 */
  const segLen = P => LA.sum(P.slice(1).map((q, j) => D(P[j], q)));
  /* 量程内从 x 能看到的：障碍 k 的边界点离终点最近的距离，以及能直达的点里离终点最近的距离和位置 */
  L.seen = (x, goal, R, polys, k) => {
    let fol = Infinity, dr = D(x, goal), mr = x;
    const P = polys[k], per = L.perim(P);
    for (let s = 0; s < per; s += .05) { const q = L.atS(P, s); if (D(x, q) > R || D(q, goal) >= fol) continue; const c = L.hit(x, q, polys); if (!c || c.t > .99) fol = D(q, goal); }
    for (let a = 0; a < 360; a += 3) {
      const th = a * Math.PI / 180, r = Math.max(0, L.range(x, th, R, polys) - .05), ux = cos(th), uy = sin(th);
      const t = LA.clamp((goal[0] - x[0]) * ux + (goal[1] - x[1]) * uy, 0, r), q = [x[0] + ux * t, x[1] + uy * t];
      if (D(q, goal) < dr) { dr = D(q, goal); mr = q; }
    }
    return { fol, dr, mr };
  };
  L.tangent = (start, goal, R, polys, step = .04) => {
    const segs = [], info = []; let x = start.slice(), mode = 'go', hMin = Infinity, stall = 0, f = null, aim = null;
    const push = m => { const last = segs[segs.length - 1]; if (last && last.m === m) last.P.push(x); else segs.push({ m, P: [last ? last.P[last.P.length - 1] : start.slice(), x] }); };
    const done = (ok, why) => ({ segs, ok, why, P: [start.slice()].concat(...segs.map(g => g.P.slice(1))), info, len: LA.sum(segs.map(g => segLen(g.P))) });
    const toward = (t, m) => { const d = D(x, t); const y = d <= step ? t.slice() : [x[0] + (t[0] - x[0]) / d * step, x[1] + (t[1] - x[1]) / d * step]; if (polys.some(Q => L.inPoly(y, Q))) return false; x = y; push(m); return true; };
    const out = (q, Q) => { const c = [LA.mean(Q.map(v => v[0])), LA.mean(Q.map(v => v[1]))], d = D(q, c) || 1; return [q[0] + (q[0] - c[0]) / d * .08, q[1] + (q[1] - c[1]) / d * .08]; };
    for (let i = 0; i < 2500; i++) {
      if (D(x, goal) <= step) { x = goal.slice(); push('go'); return done(true, ''); }
      if (mode === 'leave') { const sn = L.sense(x, goal, R, polys); if (sn.free || D(x, aim) <= step || !toward(aim, 'go')) { mode = 'go'; hMin = Infinity; } else { info.push({ mode: 'go' }); continue; } }
      if (mode === 'go') {
        const sn = L.sense(x, goal, R, polys);
        if (sn.free) { hMin = Infinity; if (!toward(goal, 'go')) return done(false, 'block'); info.push({ mode }); continue; }
        const O = sn.O[sn.best];
        if (O.h < hMin - .01) { hMin = O.h; stall = 0; } else stall++;
        if (O.h <= hMin + .03 && stall < 25) { if (toward(out(O.p, polys[sn.k]), 'go')) { info.push({ mode, O: O.p, h: O.h }); continue; } }
        /* 启发距离变大：转入沿边 */
        const G = L.grow(polys[sn.k], .08); let c = 0, best = null;
        G.forEach((a, j) => { const b = G[(j + 1) % G.length], d = D(a, b) || 1e-12, t = LA.clamp(((x[0] - a[0]) * (b[0] - a[0]) + (x[1] - a[1]) * (b[1] - a[1])) / (d * d), 0, 1), q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], r = D(x, q); if (!best || r < best.r) best = { r, s: c + t * d, q }; c += d; });
        f = { k: sn.k, G, s: best.s, dir: O.a > 0 ? -1 : 1, fol: Infinity, gone: 0, on: false }; mode = 'wall';
      }
      const seen = L.seen(x, goal, R, polys, f.k); f.fol = Math.min(f.fol, seen.fol);
      if (seen.dr < f.fol - .05) { aim = seen.mr; mode = 'leave'; info.push({ mode: 'wall', fol: f.fol, dr: seen.dr }); continue; }
      info.push({ mode, fol: f.fol, dr: seen.dr });
      if (!f.on) { const t = L.atS(f.G, f.s); if (D(x, t) > step) { if (!toward(t, 'wall')) return done(false, 'block'); continue; } f.on = true; }
      f.s += f.dir * step; f.gone += step; x = L.atS(f.G, f.s); push('wall');
      if (f.gone > L.perim(f.G) + step) return done(false, 'no');
    }
    return done(false, 'max');
  };
  /* 切线 Bug 的沿边模式：从撞击点沿边走 u 米时的 d_followed 和 d_reach */
  L.outside = (x, P) => { for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, e = [x[0] + cos(a) * 2e-3, x[1] + sin(a) * 2e-3]; if (!L.inPoly(e, P) && !L.inPoly([x[0] + cos(a) * 4e-3, x[1] + sin(a) * 4e-3], P)) return e; } return x; };
  L.follow = (P, goal, R, s0, dir, u) => {
    const per = L.perim(P); let dfol = Infinity, mf = null;
    for (let w = 0; ; w = Math.min(u, w + .25)) {
      const x = L.outside(L.atS(P, s0 + dir * w), P);
      for (let s = 0; s < per; s += .1) { const q = L.atS(P, s); if (D(x, q) > R || D(q, goal) >= dfol) continue; const c = L.hit(x, q, [P]); if (!c || c.t > .995) { dfol = D(q, goal); mf = q; } }
      if (w >= u) break;
    }
    const x = L.atS(P, s0 + dir * u), xo = L.outside(x, P); let dr = Infinity, mr = null; const rays = [];
    for (let a = 0; a < 360; a += 3) { const th = a * Math.PI / 180; if (L.inPoly([xo[0] + cos(th) * 2e-3, xo[1] + sin(th) * 2e-3], P)) continue; const r = L.range(xo, th, R, [P]) * .999, e = [xo[0] + cos(th) * r, xo[1] + sin(th) * r]; rays.push(e); for (let k = 1; k <= 12; k++) { const q = [xo[0] + cos(th) * r * k / 12, xo[1] + sin(th) * r * k / 12]; if (D(q, goal) < dr) { dr = D(q, goal); mr = q; } } }
    return { x, dfol, mf, dr, mr, rays };
  };
  /* —— 第 3 章：网格。blk[y][x] = 是否障碍，y 从下往上 —— */
  L.nbs = conn => conn === 8 ? [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]] : [[1, 0], [0, 1], [-1, 0], [0, -1]];
  L.gridOf = rows => rows.slice().reverse().map(r => r.split('').map(c => c === '#'));
  /* 波前：障碍记 1，目标记 2，往外每圈加 1；没到达的自由格记 0 */
  L.wave = (blk, goal, conn) => {
    const H = blk.length, W = blk[0].length, v = blk.map(r => r.map(b => b ? 1 : 0)); if (blk[goal[1]][goal[0]]) return v;
    v[goal[1]][goal[0]] = 2; let front = [goal];
    while (front.length) { const next = []; front.forEach(([x, y]) => L.nbs(conn).forEach(([dx, dy]) => { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < W && b < H && v[b][a] === 0) { v[b][a] = v[y][x] + 1; next.push([a, b]); } })); front = next; }
    return v;
  };
  L.descend = (v, start, conn) => {
    const path = [start]; let c = start; if (v[c[1]][c[0]] < 2) return null;
    while (v[c[1]][c[0]] > 2) { const n = L.nbs(conn).map(([dx, dy]) => [c[0] + dx, c[1] + dy]).find(([a, b]) => v[b] && v[b][a] === v[c[1]][c[0]] - 1); c = n; path.push(c); }
    return path;
  };
  /* 到最近障碍的步数：障碍记 1，紧邻记 2…… 围墙也算障碍 */
  L.brush = (blk, conn) => {
    const H = blk.length, W = blk[0].length, v = blk.map(r => r.map(b => b ? 1 : 0)); let front = [];
    for (let y = -1; y <= H; y++) for (let x = -1; x <= W; x++) { const out = x < 0 || y < 0 || x >= W || y >= H; if (out || blk[y][x]) front.push([x, y]); }
    for (let d = 2; front.length; d++) { const next = []; front.forEach(([x, y]) => L.nbs(conn).forEach(([dx, dy]) => { const a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < W && b < H && v[b][a] === 0) { v[b][a] = d; next.push([a, b]); } })); front = next; }
    return v;
  };
  /* 带代价的最短路（Dijkstra）：走进一格的代价 = 步长 × (1 + lam / (到障碍步数 − 1)) */
  L.cheap = (blk, start, goal, lam) => {
    const H = blk.length, W = blk[0].length, d = L.brush(blk, 4), best = blk.map(r => r.map(() => Infinity)), from = {}, open = [[0, start]]; best[start[1]][start[0]] = 0;
    while (open.length) { open.sort((a, b) => a[0] - b[0]); const [c, [x, y]] = open.shift(); if (c > best[y][x]) continue; L.nbs(8).forEach(([dx, dy]) => { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= W || b >= H || blk[b][a]) return; const nc = c + Math.hypot(dx, dy) * (1 + lam / (d[b][a] - 1)); if (nc < best[b][a] - 1e-9) { best[b][a] = nc; from[a + ',' + b] = [x, y]; open.push([nc, [a, b]]); } }); }
    if (!isFinite(best[goal[1]][goal[0]])) return null;
    const path = [goal]; while (path[0][0] !== start[0] || path[0][1] !== start[1]) path.unshift(from[path[0].join()]);
    return path;
  };
  L.plen = P => LA.sum(P.slice(1).map((q, i) => D(P[i], q)));
  L.drawGrid = (g, v, o = {}) => {
    v.forEach((r, y) => r.forEach((c, x) => { const f = o.fill && o.fill(c, x, y); g.rect(x, y, 1, 1, { fill: f ? f[0] : 'panel', fa: f ? f[1] : 1, c: 'line', w: 1, r: 0 }); const t = o.text && o.text(c, x, y); if (t != null && t !== '') g.text(x + .5, y + .5, String(t), { fs: o.fs || 14, bold: 1, bg: false, max: g.ux - 3 }); }));
  };
  L.cpath = (g, P, o = {}) => { if (P && P.length > 1) g.path(P.map(c => [c[0] + .5, c[1] + .5]), Object.assign({ c: 'blue', w: 4 }, o)); };
  /* —— 第 4 章：可见图。障碍 = 凸多边形（逆时针） —— */
  /* 线段是否穿进多边形内部（贴边、擦角不算） */
  L.crosses = (a, b, P) => {
    let lo = 0, hi = 1;
    for (let i = 0; i < P.length; i++) {
      const u = P[i], v = P[(i + 1) % P.length], len = D(u, v); if (len < 1e-9) continue;
      const fa = cross(u, v, a) / len - 1e-7, fb = cross(u, v, b) / len - 1e-7;
      if (fa <= 0 && fb <= 0) return false;
      if (fa <= 0) lo = Math.max(lo, fa / (fa - fb)); else if (fb <= 0) hi = Math.min(hi, fa / (fa - fb));
    }
    return hi - lo > 1e-6;
  };
  L.vis = (a, b, polys) => !polys.some(P => L.crosses(a, b, P));
  /* 节点 0 = 起点，1 = 终点，其后是所有障碍顶点。pairs 按固定顺序列出每一对 */
  L.vgraph = (start, goal, polys) => {
    const V = [{ p: start }, { p: goal }];
    polys.forEach((P, k) => P.forEach((p, i) => V.push({ p, k, prev: P[(i + P.length - 1) % P.length], next: P[(i + 1) % P.length] })));
    const tangent = (A, B) => !A.prev || cross(B.p, A.p, A.prev) * cross(B.p, A.p, A.next) >= -1e-7;
    const pairs = [];
    for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) {
      const ok = L.vis(V[i].p, V[j].p, polys);
      pairs.push({ i, j, ok, tan: ok && tangent(V[i], V[j]) && tangent(V[j], V[i]), side: V[i].k != null && V[i].k === V[j].k });
    }
    return { V, pairs };
  };
  L.dijkstra = (G, reduced) => {
    const n = G.V.length, adj = G.V.map(() => []), dist = Array(n).fill(Infinity), prev = [], done = [], order = [];
    G.pairs.forEach(e => { if (reduced ? e.tan : e.ok) { const w = D(G.V[e.i].p, G.V[e.j].p); adj[e.i].push([e.j, w]); adj[e.j].push([e.i, w]); } });
    dist[0] = 0;
    for (;;) {
      let u = -1; for (let i = 0; i < n; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0) break;
      done[u] = true; order.push({ u, d: dist[u], tent: dist.slice() });
      adj[u].forEach(([v, w]) => { if (dist[u] + w < dist[v] - 1e-12) { dist[v] = dist[u] + w; prev[v] = u; } });
      order[order.length - 1].tent = dist.slice();
    }
    let path = null; if (dist[1] < Infinity) { path = [1]; while (path[0] !== 0) path.unshift(prev[path[0]]); path = path.map(i => G.V[i].p); }
    return { dist, order, path, len: dist[1], edges: G.pairs.filter(e => reduced ? e.tan : e.ok).length };
  };
  /* —— 第 5 章：广义 Voronoi 图。房间 [0,w]×[0,h] 的四面墙各算一个障碍，加上凸多边形 —— */
  L.sites = (w, h, polys) => [[[0, 0], [w, 0]], [[w, 0], [w, h]], [[w, h], [0, h]], [[0, h], [0, 0]]].concat(polys);
  /* 到一个障碍的最近点；kind 说明最近处是边的中段还是顶点 */
  L.closest = (p, P) => {
    let best = null;
    const n = P.length === 2 ? 1 : P.length;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dy = b[1] - a[1];
      const t = LA.clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), q = [a[0] + t * dx, a[1] + t * dy], d = D(p, q);
      if (!best || d < best.d - 1e-12) best = { d, q, kind: t > 1e-6 && t < 1 - 1e-6 ? 'edge' : 'vertex' };
    }
    return best;
  };
  L.near = (p, S) => S.map((P, i) => Object.assign({ i }, L.closest(p, P))).sort((a, b) => a.d - b.d);
  /* 在网格上找"最近障碍换人"的分界线（逐格插值），同时连成路网 */
  L.gvd = (w, h, polys, step = .1) => {
    const S = L.sites(w, h, polys), nx = Math.round(w / step), ny = Math.round(h / step);
    const lab = [], dist = [];
    for (let j = 0; j <= ny; j++) { lab.push([]); dist.push([]); for (let i = 0; i <= nx; i++) { const p = [i * w / nx, j * h / ny], ds = S.map(P => polys.includes(P) && L.inside(p, P) ? -1 : L.closest(p, P).d); let k = 0; ds.forEach((d, q) => { if (d < ds[k]) k = q; }); lab[j].push(ds[k] < 0 ? -1 : k); dist[j].push(ds); } }
    const nodes = [], id = {}, segs = [], adj = [];
    const node = (key, p) => { if (id[key] == null) { id[key] = nodes.length; nodes.push(p); adj.push([]); } return id[key]; };
    const link = (a, b) => { adj[a].push(b); adj[b].push(a); segs.push([nodes[a], nodes[b]]); };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
      if (C.some(([x, y]) => lab[y][x] < 0)) continue;
      const hit = [];
      for (let e = 0; e < 4; e++) {
        const [x0, y0] = C[e], [x1, y1] = C[(e + 1) % 4], a = lab[y0][x0], b = lab[y1][x1]; if (a === b) continue;
        const f0 = dist[y0][x0][a] - dist[y0][x0][b], f1 = dist[y1][x1][a] - dist[y1][x1][b], t = LA.clamp(f0 / (f0 - f1 || 1), 0, 1);
        const key = Math.min(x0, x1) + ',' + Math.min(y0, y1) + ',' + (x0 === x1 ? 'v' : 'h');
        hit.push(node(key, [(x0 + (x1 - x0) * t) * w / nx, (y0 + (y1 - y0) * t) * h / ny]));
      }
      if (hit.length === 2) link(hit[0], hit[1]);
      else if (hit.length > 2) { const c = node('c' + i + ',' + j, [0, 1].map(k => hit.reduce((s, q) => s + nodes[q][k], 0) / hit.length)); hit.forEach(q => link(q, c)); }
    }
    return { S, nodes, adj, segs };
  };
  /* 从 p 背离最近障碍往上爬，直到最近的障碍换人（上了图） */
  L.climb = (p, S) => {
    const path = [p.slice()]; let q = p.slice(), first = L.near(q, S)[0].i;
    for (let k = 0; k < 600; k++) {
      const n = L.near(q, S);
      if (n[0].i !== first || n[1].d - n[0].d < .03) break;
      const u = [q[0] - n[0].q[0], q[1] - n[0].q[1]], m = Math.hypot(...u) || 1;
      q = [q[0] + .04 * u[0] / m, q[1] + .04 * u[1] / m]; path.push(q);
    }
    return path;
  };
  /* 上图 → 沿图走 → 下图 */
  L.gvdPath = (G, start, goal) => {
    const up = L.climb(start, G.S), down = L.climb(goal, G.S);
    const close = p => G.nodes.reduce((b, q, i) => D(p, q) < D(p, G.nodes[b]) ? i : b, 0);
    const s = close(up[up.length - 1]), t = close(down[down.length - 1]);
    const dist = G.nodes.map(() => Infinity), prev = [], done = []; dist[s] = 0;
    for (;;) {
      let u = -1; for (let i = 0; i < dist.length; i++) if (!done[i] && dist[i] < Infinity && (u < 0 || dist[i] < dist[u])) u = i;
      if (u < 0 || u === t) break;
      done[u] = true;
      G.adj[u].forEach(v => { const d = dist[u] + D(G.nodes[u], G.nodes[v]); if (d < dist[v]) { dist[v] = d; prev[v] = u; } });
    }
    if (dist[t] === Infinity) return null;
    const mid = [t]; while (mid[0] !== s) mid.unshift(prev[mid[0]]);
    const path = up.concat(mid.map(i => G.nodes[i]), down.slice().reverse());
    return { up, down, mid: mid.map(i => G.nodes[i]), path, len: path.slice(1).reduce((a, p, i) => a + D(p, path[i]), 0) };
  };
  L.clearance = (path, polys, w, h) => { const S = L.sites(w, h, polys); let m = Infinity; for (let i = 1; i < path.length; i++) for (let k = 0; k <= 20; k++) { const p = [0, 1].map(c => path[i - 1][c] + (path[i][c] - path[i - 1][c]) * k / 20); m = Math.min(m, L.near(p, S)[0].d); } return m; };
  /* —— 第 6 章：竖直梯形分解。房间 [0,w]×[0,h]，障碍是互不相交的多边形 —— */
  const yAt = (e, x) => e.a[1] + (e.b[1] - e.a[1]) * (x - e.a[0]) / (e.b[0] - e.a[0]);
  L.cellY = (c, x) => [yAt(c.bot, x), yAt(c.top, x)];
  L.trap = (w, h, polys) => {
    const E = [{ id: 'floor', a: [0, 0], b: [w, 0] }, { id: 'ceil', a: [0, h], b: [w, h] }];
    polys.forEach((P, k) => P.forEach((a, i) => { const b = P[(i + 1) % P.length]; if (Math.abs(a[0] - b[0]) > 1e-9) E.push({ id: k + '-' + i, a, b }); }));
    const xs = [...new Set([0, w].concat(polys.flat().map(p => p[0])))].sort((a, b) => a - b);
    const cells = [], adj = []; let prev = [];
    for (let s = 0; s + 1 < xs.length; s++) {
      const x0 = xs[s], x1 = xs[s + 1], m = (x0 + x1) / 2;
      const cross_ = E.filter(e => m > Math.min(e.a[0], e.b[0]) && m < Math.max(e.a[0], e.b[0])).sort((a, b) => yAt(a, m) - yAt(b, m));
      const now = [];
      for (let k = 0; k + 1 < cross_.length; k += 2) {
        const bot = cross_[k], top = cross_[k + 1];
        const old = prev.find(i => cells[i].bot.id === bot.id && cells[i].top.id === top.id);
        if (old != null) { cells[old].x1 = x1; now.push(old); }
        else { cells.push({ x0, x1, bot, top }); adj.push([]); now.push(cells.length - 1); }
      }
      prev.forEach(i => now.forEach(j => {
        if (i === j || adj[i].includes(j) || Math.abs(cells[i].x1 - x0) > 1e-9) return;
        const a = L.cellY(cells[i], x0), b = L.cellY(cells[j], x0);
        if (Math.min(a[1], b[1]) - Math.max(a[0], b[0]) > 1e-6) { adj[i].push(j); adj[j].push(i); }
      }));
      prev = now;
    }
    return { cells, adj, xs };
  };
  L.corners = c => { const l = L.cellY(c, c.x0), r = L.cellY(c, c.x1); return [[c.x0, l[0]], [c.x1, r[0]], [c.x1, r[1]], [c.x0, l[1]]]; };
  L.center = c => { const x = (c.x0 + c.x1) / 2, y = L.cellY(c, x); return [x, (y[0] + y[1]) / 2]; };
  /* 相邻两格公共竖边的中点 */
  L.door = (a, b) => { const x = a.x1 <= b.x0 + 1e-9 ? a.x1 : a.x0, p = L.cellY(a, x), q = L.cellY(b, x); return [x, (Math.max(p[0], q[0]) + Math.min(p[1], q[1])) / 2]; };
  L.cellAt = (T, p) => T.cells.findIndex(c => { if (p[0] < c.x0 - 1e-9 || p[0] > c.x1 + 1e-9) return false; const y = L.cellY(c, p[0]); return p[1] > y[0] && p[1] < y[1]; });
  L.bfs = (adj, s, t) => { const prev = Array(adj.length); prev[s] = -1; const Q = [s]; while (Q.length) { const u = Q.shift(); adj[u].forEach(v => { if (prev[v] === undefined) { prev[v] = u; Q.push(v); } }); } if (prev[t] === undefined) return null; const out = [t]; while (out[0] !== s) out.unshift(prev[out[0]]); return out; };
  /* 经过公共边中点的路径 */
  L.route = (T, ids) => ids.flatMap((c, i) => i ? [L.door(T.cells[ids[i - 1]], T.cells[c]), L.center(T.cells[c])] : [L.center(T.cells[c])]);
  L.cellPath = (T, start, goal) => {
    const s = L.cellAt(T, start), t = L.cellAt(T, goal); if (s < 0 || t < 0) return null;
    const ids = L.bfs(T.adj, s, t); if (!ids) return null;
    const mid = L.route(T, ids).slice(1, -1); return { ids, path: [start].concat(ids.length > 1 ? mid : [], [goal]) };
  };
  /* 一对一相邻的格子合并成牛耕格子 */
  L.bous = T => {
    const group = T.cells.map((_, i) => i), find = i => group[i] === i ? i : (group[i] = find(group[i]));
    const side = (i, right) => T.adj[i].filter(j => right ? T.cells[j].x0 >= T.cells[i].x1 - 1e-9 : T.cells[j].x1 <= T.cells[i].x0 + 1e-9);
    T.cells.forEach((c, i) => { const r = side(i, true); if (r.length === 1 && side(r[0], false).length === 1) group[find(r[0])] = find(i); });
    const roots = [...new Set(T.cells.map((_, i) => find(i)))];
    const parts = roots.map(r => T.cells.map((_, i) => i).filter(i => find(i) === r).sort((a, b) => T.cells[a].x0 - T.cells[b].x0));
    const of = T.cells.map((_, i) => roots.indexOf(find(i)));
    const adj = parts.map((p, k) => [...new Set(p.flatMap(i => T.adj[i].map(j => of[j])).filter(j => j !== k))]);
    return { parts, of, adj };
  };
  /* 深度优先访问顺序 */
  L.dfs = adj => { const seen = new Set(), out = []; const go = u => { seen.add(u); out.push(u); adj[u].forEach(v => { if (!seen.has(v)) go(v); }); }; go(0); return out; };
  /* 在一个牛耕格子里走弓字：竖直扫线，间距 wid */
  L.zigzag = (T, part, wid) => {
    const C = part.map(i => T.cells[i]), x0 = C[0].x0, x1 = C[C.length - 1].x1;
    const n = Math.max(1, Math.ceil((x1 - x0) / wid - 1e-9)), at = x => C.find(c => x >= c.x0 - 1e-9 && x <= c.x1 + 1e-9);
    const out = []; let up = true, last = null;
    for (let k = 0; k < n; k++) {
      const x = x0 + (k + .5) * (x1 - x0) / n, c = at(x), y = L.cellY(c, x), m = Math.min(wid / 2, (y[1] - y[0]) / 2);
      const a = [x, up ? y[0] + m : y[1] - m], b = [x, up ? y[1] - m : y[0] + m];
      if (last) C.filter(d => d.x1 > last[0] && d.x1 < x).forEach(d => { const e = L.cellY(d, d.x1), q = Math.min(wid / 2, (e[1] - e[0]) / 2); out.push([d.x1, up ? e[0] + q : e[1] - q]); });
      out.push(a, b); last = b; up = !up;
    }
    return out;
  };
  /* 按深度优先顺序扫完所有牛耕格子，格子之间沿梯形相邻关系过渡 */
  L.cover = (T, wid) => {
    const B = L.bous(T), order = L.dfs(B.adj), path = [], work = [];
    let here = null;
    order.forEach(k => {
      const z = L.zigzag(T, B.parts[k], wid);
      if (here != null) {
        const t = B.parts[k][0], ids = L.bfs(T.adj, here, t);
        L.route(T, ids).forEach(p => path.push(p));
      }
      const from = path.length; z.forEach(p => path.push(p)); work.push([from, path.length]);
      here = B.parts[k][B.parts[k].length - 1];
    });
    return { path, order, work, B, len: path.slice(1).reduce((a, p, i) => a + D(p, path[i]), 0) };
  };
  /* —— 第 7 章：势场法。P = {goal, obs:[凸多边形], z 引力系数, e 斥力系数, Q 斥力作用距离, d 引力由二次变锥形的距离} —— */
  L.att = (q, P) => {
    const v = [q[0] - P.goal[0], q[1] - P.goal[1]], r = Math.hypot(...v), far = r > P.d;
    return { U: far ? P.d * P.z * r - .5 * P.z * P.d * P.d : .5 * P.z * r * r, F: far ? [-P.d * P.z * v[0] / r, -P.d * P.z * v[1] / r] : [-P.z * v[0], -P.z * v[1]] };
  };
  L.rep = (q, P) => {
    let U = 0; const F = [0, 0];
    P.obs.forEach(o => {
      const c = L.closest(q, o), r = L.inside(q, o) ? .02 : Math.max(.02, c.d); if (r > P.Q) return;
      U += .5 * P.e * (1 / r - 1 / P.Q) ** 2;
      const m = P.e * (1 / r - 1 / P.Q) / (r * r), u = c.d > 1e-9 ? [(q[0] - c.q[0]) / c.d, (q[1] - c.q[1]) / c.d] : [-1, 0];
      F[0] += m * u[0]; F[1] += m * u[1];
    });
    return { U, F };
  };
  L.force = (q, P) => { const a = L.att(q, P), r = L.rep(q, P); return { U: a.U + r.U, F: [a.F[0] + r.F[0], a.F[1] + r.F[1]], A: a.F, R: r.F }; };
  /* 沿合力方向每步走 alpha；reason：goal 到了 / stuck 原地打转 / hit 撞上 / max 步数用完 */
  L.gdesc = (start, P, alpha, max = 400, noise = null) => {
    const path = [start.slice()]; let q = start.slice(), reason = 'max';
    for (let k = 0; k < max; k++) {
      if (D(q, P.goal) <= alpha) { path.push(P.goal.slice()); reason = 'goal'; break; }
      const f = L.force(q, P).F, m = Math.hypot(...f);
      if (m < 1e-6) { reason = 'stuck'; break; }
      q = [q[0] + alpha * f[0] / m, q[1] + alpha * f[1] / m];
      const old = path[path.length - 30];
      path.push(q);
      if (P.obs.some(o => L.inside(q, o))) { reason = 'hit'; break; }
      if (old && D(old, q) < 2.5 * alpha) {
        if (!noise) { reason = 'stuck'; break; }
        for (let j = 0; j < noise.n; j++) { const a = noise.rng() * 2 * Math.PI, p = [q[0] + alpha * 2 * cos(a), q[1] + alpha * 2 * sin(a)]; if (!P.obs.some(o => L.inside(p, o) || L.closest(p, o).d < .12)) { q = p; path.push(q); } }
      }
    }
    return { path, reason };
  };
  /* 导航函数（球世界）：大圆 W={c,r}，小圆障碍 obs=[{c,r}] */
  L.nav = (q, W, obs, goal, k) => {
    let b = W.r * W.r - D(q, W.c) ** 2; if (b <= 0) return 1;
    for (const o of obs) { const h = D(q, o.c) ** 2 - o.r * o.r; if (h <= 0) return 1; b *= h; }
    const g2 = D(q, goal) ** 2; return g2 / Math.pow(Math.pow(g2, k) + b, 1 / k);
  };
  /* 网格上严格比 8 个邻居都低的点（含终点附近那个） */
  L.minima = (f, x0, x1, y0, y1, step) => {
    const nx = Math.round((x1 - x0) / step), ny = Math.round((y1 - y0) / step), v = [], out = [];
    for (let j = 0; j <= ny; j++) v.push(Array.from({ length: nx + 1 }, (_, i) => f([x0 + i * step, y0 + j * step])));
    for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const c = v[j][i]; if (c >= 1) continue; let low = true; for (let a = -1; a <= 1 && low; a++) for (let b = -1; b <= 1; b++) if ((a || b) && v[j + a][i + b] <= c) { low = false; break; } if (low) out.push([x0 + i * step, y0 + j * step]); }
    return out;
  };
  /* —— 采样规划（第 8–10 章） —— */
  L.PW = [L.rect(2, 0, 3, 4), L.rect(5, 2, 6, 6), L.rect(7.5, 0, 8.3, 3.5)];
  L.gapW = g => [L.rect(4.6, 0, 5.4, 3 - g / 2), L.rect(4.6, 3 + g / 2, 5.4, 6)];
  L.freeQ = (q, polys) => q[0] >= 0 && q[0] <= 10 && q[1] >= 0 && q[1] <= 6 && !polys.some(P => L.inPoly(q, P));
  L.segFree = (a, b, polys) => L.freeQ(a, polys) && L.freeQ(b, polys) && !polys.some(P => L.crosses(a, b, P));
  L.sample = (polys, o) => {
    const f = LA.rng(o.seed || 1), V = [], bad = [], u = () => [f() * 10, f() * 6];
    if (o.mode === 'grid') { const nx = Math.max(1, Math.round(Math.sqrt(o.n * 10 / 6))), ny = Math.max(1, Math.round(o.n / nx)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = [(i + .5) * 10 / nx, (j + .5) * 6 / ny]; (L.freeQ(q, polys) ? V : bad).push(q); } return { V, bad }; }
    for (let i = 0; i < o.n; i++) {
      const q = u();
      if (o.mode === 'near') {
        const r = .5 * Math.sqrt(-2 * Math.log(1 - f())), th = 2 * Math.PI * f(), q2 = [q[0] + r * cos(th), q[1] + r * sin(th)], a = L.freeQ(q, polys), b = L.freeQ(q2, polys);
        if (a !== b) V.push(a ? q : q2); else bad.push(q);
      } else (L.freeQ(q, polys) ? V : bad).push(q);
    }
    return { V, bad };
  };
  L.connect = (V, polys, o) => {
    const E = [], has = {}; let checks = 0;
    V.forEach((p, i) => {
      let c = V.map((q, j) => [D(p, q), j]).filter(x => x[1] !== i);
      c = o.k ? c.sort((a, b) => a[0] - b[0]).slice(0, o.k) : c.filter(x => x[0] <= o.r);
      c.forEach(([d, j]) => { const key = Math.min(i, j) + '_' + Math.max(i, j); if (has[key] !== undefined) return; checks++; has[key] = L.segFree(p, V[j], polys); if (has[key]) E.push([i, j, d]); });
    });
    return { E, checks };
  };
  L.comps = (n, E) => { const up = [...Array(n).keys()], root = i => up[i] === i ? i : (up[i] = root(up[i])); E.forEach(([i, j]) => { up[root(i)] = root(j); }); const ids = {}; let k = 0; const lab = up.map((_, i) => { const r = root(i); if (ids[r] === undefined) ids[r] = k++; return ids[r]; }); return { lab, k }; };
  L.spath = (n, E, s, t) => {
    const adj = [...Array(n)].map(() => []); E.forEach(([i, j, d]) => { adj[i].push([j, d]); adj[j].push([i, d]); });
    const d = Array(n).fill(Infinity), prev = Array(n).fill(-1), done = []; d[s] = 0;
    for (;;) { let u = -1; for (let i = 0; i < n; i++) if (!done[i] && d[i] < Infinity && (u < 0 || d[i] < d[u])) u = i; if (u < 0) return null; if (u === t) break; done[u] = 1; adj[u].forEach(([v, w]) => { if (d[u] + w < d[v]) { d[v] = d[u] + w; prev[v] = u; } }); }
    const ids = [t]; while (ids[0] !== s) ids.unshift(prev[ids[0]]); return { ids, len: d[t] };
  };
  L.query = (V, E, start, goal, polys, r) => {
    const all = V.concat([start, goal]), n = V.length, F = E.slice(), links = [];
    [[start, n], [goal, n + 1]].forEach(([p, id]) => V.forEach((q, j) => { const d = D(p, q); if (d <= r && L.segFree(p, q, polys)) { F.push([id, j, d]); links.push([p, q]); } }));
    const sp = L.spath(n + 2, F, n, n + 1);
    return { links, P: sp && sp.ids.map(i => all[i]), len: sp ? sp.len : 0 };
  };
  L.prm = (polys, o) => { const s = L.sample(polys, o), c = L.connect(s.V, polys, o); return Object.assign(s, c); };
  L.rate = (polys, o, start, goal, trials) => { let k = 0; for (let t = 1; t <= trials; t++) { const m = L.prm(polys, Object.assign({}, o, { seed: t * 7 + 3 })); if (L.query(m.V, m.E, start, goal, polys, o.r || 1.8).P) k++; } return k; };
  L.drawMap = (g, m, o = {}) => {
    m.E.forEach(([i, j]) => g.line(...m.V[i], ...m.V[j], { c: o.ec || 'mut', w: 1.2, a: o.a }));
    const pal = ['blue', 'green', 'purple', 'orange', 'red', 'gold', 'sky'];
    m.V.forEach((q, i) => g.dot(...q, { r: o.r || 3.5, c: o.lab ? pal[o.lab[i] % pal.length] : o.c || 'blue' }));
  };

  /* RRT 一族。树：P 节点、par 父编号、it 加入时的迭代号 */
  const near = (T, q) => { let b = 0, d = Infinity; T.P.forEach((p, i) => { const e = D(p, q); if (e < d) { d = e; b = i; } }); return b; };
  L.nearest = near;
  L.steer = (a, b, step) => { const d = D(a, b); return d <= step ? b.slice() : [a[0] + (b[0] - a[0]) / d * step, a[1] + (b[1] - a[1]) / d * step]; };
  const chain = (T, i) => { const P = []; for (; i >= 0; i = T.par[i]) P.unshift(T.P[i]); return P; };
  L.chain = chain;
  L.pathLen = P => LA.sum(P.slice(1).map((q, i) => D(P[i], q)));
  L.rrt = (polys, o) => {
    const f = LA.rng(o.seed || 1), step = o.step || .6, max = o.max || 1500, bias = o.bias == null ? .05 : o.bias;
    const tree = p => ({ P: [p.slice()], par: [-1], it: [0], c: [0] });
    const add = (T, p, par, it) => { T.P.push(p); T.par.push(par); T.it.push(it); T.c.push(T.c[par] + D(T.P[par], p)); return T.P.length - 1; };
    const extend = (T, q, it) => { const i = near(T, q), n = L.steer(T.P[i], q, step); return D(n, T.P[i]) > 1e-9 && L.segFree(T.P[i], n, polys) ? add(T, n, i, it) : -1; };
    const A = tree(o.start), B = tree(o.goal); let X = A, Y = B, goalIdx = -1;
    const rand = () => [f() * 10, f() * 6];
    for (let it = 1; it <= max; it++) {
      if (o.connect) {
        const i = extend(X, rand(), it);
        if (i >= 0) {
          const t = X.P[i]; let j = near(Y, t);
          for (;;) { if (D(Y.P[j], t) < 1e-9) break; const n = L.steer(Y.P[j], t, step); if (!L.segFree(Y.P[j], n, polys)) { j = -1; break; } j = add(Y, n, j, it); }
          if (j >= 0) { const a = chain(X, i), b = chain(Y, j).reverse(); let path = a.concat(b.slice(1)); if (X === B) path = path.reverse(); return { A, B, path, iters: it }; }
        }
        [X, Y] = [Y, X];
        continue;
      }
      const q = f() < bias ? o.goal.slice() : rand();
      if (!o.star) {
        const i = extend(A, q, it);
        if (i >= 0 && D(A.P[i], o.goal) <= step && L.segFree(A.P[i], o.goal, polys)) return { A, path: chain(A, i).concat([o.goal]), iters: it };
        continue;
      }
      const i0 = near(A, q), n = L.steer(A.P[i0], q, step);
      if (D(n, A.P[i0]) < 1e-9 || !L.segFree(A.P[i0], n, polys)) continue;
      const nb = A.P.map((p, k) => k).filter(k => D(A.P[k], n) <= (o.r || 1.2) && L.segFree(A.P[k], n, polys));
      let par = i0; nb.forEach(k => { if (A.c[k] + D(A.P[k], n) < A.c[par] + D(A.P[par], n)) par = k; });
      const j = add(A, n, par, it);
      nb.forEach(k => { const c = A.c[j] + D(n, A.P[k]); if (c < A.c[k] - 1e-9) { const dc = A.c[k] - c; A.par[k] = j; const under = [k]; while (under.length) { const u = under.pop(); A.c[u] -= dc; A.par.forEach((p, v) => { if (p === u) under.push(v); }); } } });
    }
    if (o.star) { let best = -1; A.P.forEach((p, k) => { if (D(p, o.goal) <= step && L.segFree(p, o.goal, polys) && (best < 0 || A.c[k] + D(p, o.goal) < A.c[best] + D(A.P[best], o.goal))) best = k; }); goalIdx = best; return { A, path: best >= 0 ? chain(A, best).concat([o.goal]) : null, iters: max }; }
    return { A, B: o.connect ? B : null, path: null, iters: max };
  };
  L.shortcut = (P, polys, tries, seed) => {
    const f = LA.rng(seed || 1); let Q = P.map(p => p.slice());
    for (let k = 0; k < tries; k++) {
      const len = L.pathLen(Q), at = s => { for (let i = 1; i < Q.length; i++) { const d = D(Q[i - 1], Q[i]); if (s <= d || i === Q.length - 1) { const t = d ? Math.min(1, s / d) : 0; return { i, p: [Q[i - 1][0] + (Q[i][0] - Q[i - 1][0]) * t, Q[i - 1][1] + (Q[i][1] - Q[i - 1][1]) * t] }; } s -= d; } };
      let u = f() * len, v = f() * len; if (u > v) [u, v] = [v, u];
      const a = at(u), b = at(v); if (a.i === b.i || !L.segFree(a.p, b.p, polys)) continue;
      Q = Q.slice(0, a.i).concat([a.p, b.p], Q.slice(b.i));
    }
    return Q;
  };

  /* —— 估计（第 11–14 章） —— */
  L.fuse = (x, P, z, R) => { const K = P / (P + R); return { x: x + K * (z - x), P: (1 - K) * P, K }; };
  L.ellipse = (m, P, k = 1, n = 60) => { const a = P[0][0], b = P[0][1], d = P[1][1], tr = a + d, det = a * d - b * b, s = Math.sqrt(Math.max(0, tr * tr / 4 - det)), l1 = tr / 2 + s, l2 = Math.max(0, tr / 2 - s), th = Math.abs(b) < 1e-12 ? (a >= d ? 0 : Math.PI / 2) : Math.atan2(l1 - a, b); return LA.range(n + 1, i => { const t = i * 2 * Math.PI / n, u = k * Math.sqrt(l1) * cos(t), v = k * Math.sqrt(l2) * sin(t); return [m[0] + u * cos(th) - v * sin(th), m[1] + u * sin(th) + v * cos(th)]; }); };
  L.mm = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  L.tr = A => A[0].map((_, j) => A.map(r => r[j]));
  L.bell = (mu, v, lo, hi, sc, n = 160) => LA.range(n + 1, i => { const x = lo + (hi - lo) * i / n; return [x, sc * Math.exp(-(x - mu) * (x - mu) / 2 / v) / Math.sqrt(2 * Math.PI * v)]; });

  /* 走廊定位（第 13 章）：长 20，三扇门，门传感器只回答看没看见门 */
  L.DOORS = [3, 7, 14];
  L.pDoor = x => L.DOORS.some(d => Math.abs(x - d) <= .5) ? .9 : .1;
  L.resample = (P, w, r) => { const n = P.length, out = [], W = LA.sum(w); let c = w[0] / W, i = 0; for (let k = 0; k < n; k++) { const u = (r + k) / n; while (u > c && i < n - 1) c += w[++i] / W; out.push(P[i]); } return out; };
  L.pf = o => {
    const f = LA.rng(o.seed || 1), n = o.n, T = o.T || 16, hist = [];
    let tru = o.start == null ? 1 : o.start, P = LA.range(n, () => f() * 20);
    for (let t = 0; t < T; t++) {
      if (t) { tru += 1 + .1 * f.n(); P = P.map(x => x + 1 + .25 * f.n()); }
      if (o.kidnap && t === o.kidnap) tru = 2;
      const z = L.pDoor(tru) > .5 ? (f() < .9) : (f() < .1);
      if (o.inject) P = P.map(x => f() < o.inject ? f() * 20 : x);
      const w = P.map(x => x < 0 || x > 20 ? 1e-12 : z ? L.pDoor(x) : 1 - L.pDoor(x));
      const rs = L.resample(P, w, f());
      hist.push({ t, tru, z, P: P.slice(), w, after: rs, near: rs.filter(x => Math.abs(x - tru) <= 1).length / n });
      P = rs;
    }
    return hist;
  };
  L.pfRate = (o, seeds = 200) => { let k = 0; for (let s = 1; s <= seeds; s++) if (L.pf(Object.assign({}, o, { seed: s })).at(-1).near > .5) k++; return k / seeds; };

  /* SLAM（第 14 章）。朝向已知，观测是地标相对机器人的 (dx, dy)，所以是线性的：两个坐标轴共用一个协方差矩阵 */
  L.LM = [[2, 1.5], [8, -.5], [13, 3], [12.5, 9], [9, 13.5], [2.5, 12.5], [-1.5, 8], [6, 3.2]];
  L.loopPath = () => { const P = [[0, 0]]; [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([dx, dy]) => { for (let i = 0; i < 12; i++) { const p = P[P.length - 1]; P.push([p[0] + dx, p[1] + dy]); } }); for (let i = 1; i <= 4; i++) P.push([i, 0]); return P; };
  L.ekfSlam = o => {
    const f = LA.rng(o.seed || 1), path = L.loopPath(), Q = o.Q == null ? .04 : o.Q, R = o.R == null ? .04 : o.R, range = o.range || 4.5;
    let mean = [[0, 0]], P = [[0]], ids = [], dead = [0, 0]; const hist = [];
    path.forEach((tru, t) => {
      if (t) { const u = [tru[0] - path[t - 1][0], tru[1] - path[t - 1][1]], n = [u[0] + Math.sqrt(Q) * f.n(), u[1] + Math.sqrt(Q) * f.n()]; const tr = [u[0], u[1]]; mean[0] = [mean[0][0] + tr[0], mean[0][1] + tr[1]]; dead = [dead[0] + tr[0], dead[1] + tr[1]]; P[0][0] += Q; (hist.drift || (hist.drift = [0, 0])); hist.drift = [hist.drift[0] + n[0] - u[0], hist.drift[1] + n[1] - u[1]]; }
      const drift = hist.drift || [0, 0], real = [tru[0] + drift[0], tru[1] + drift[1]], seen = [];
      L.LM.forEach((m, id) => {
        if (D(m, real) > range) return;
        const z = [m[0] - real[0] + Math.sqrt(R) * f.n(), m[1] - real[1] + Math.sqrt(R) * f.n()];
        let j = ids.indexOf(id) + 1; seen.push(id);
        if (o.off && t) return;
        if (!j) { ids.push(id); j = ids.length; mean.push([mean[0][0] + z[0], mean[0][1] + z[1]]); P.forEach(row => row.push(row[0])); P.push(P[0].slice()); P[j][j] = P[0][0] + R; return; }
        const H = mean.map((_, i) => i === 0 ? -1 : i === j ? 1 : 0), HP = P[0].map((_, c) => P[j][c] - P[0][c]), S = HP[j] - HP[0] + R, K = HP.map(v => v / S);
        const e = [z[0] - (mean[j][0] - mean[0][0]), z[1] - (mean[j][1] - mean[0][1])];
        mean = mean.map((m2, i) => [m2[0] + K[i] * e[0], m2[1] + K[i] * e[1]]);
        P = P.map((row, i) => row.map((v, c) => v - K[i] * HP[c]));
      });
      hist.push({ t, real, est: mean[0].slice(), lm: ids.map((id, i) => ({ id, p: mean[i + 1].slice(), v: P[i + 1][i + 1] })), rv: P[0][0], P: P.map(r => r.slice()), seen });
    });
    return hist;
  };
  L.lmErr = h => LA.mean(h.lm.map(l => D(l.p, L.LM[l.id])));

  /* —— 画法 —— */
  L.obst = (g, P, o = {}) => g.poly(P, { fill: o.fill || 'gray', fa: o.fa == null ? .55 : o.fa, c: o.c || 'gray', w: o.w || 2 });
  L.cobst = (g, P, o = {}) => g.poly(P, { fill: 'orange', fa: o.fa == null ? .22 : o.fa, c: 'orange', w: o.w || 2.5, dash: o.dash, a: o.a });
  /* 两节平面臂：角度用度 */
  L.arm = (q, l) => { const a = q[0] * Math.PI / 180, b = a + q[1] * Math.PI / 180, j = [l[0] * cos(a), l[0] * sin(a)]; return [[0, 0], j, [j[0] + l[1] * cos(b), j[1] + l[1] * sin(b)]]; };
  L.drawArm = (g, P, o = {}) => { const c = o.c || 'blue', a = o.a == null ? 1 : o.a, w = g.narrow ? 11 : 16; g.line(...P[0], ...P[1], { c, w, a }); g.line(...P[1], ...P[2], { c: o.c2 || c, w, a }); g.dot(...P[0], { r: w * .8, c: 'gray', ring: 'white', a }); g.dot(...P[1], { r: w * .65, c: 'gray', ring: 'white', a }); g.dot(...P[2], { r: w * .55, c: o.tip || c, ring: 'white', a }); };
  L.armHit = (q, l, c, r) => { const P = L.arm(q, l); return L.segD(c, P[0], P[1]) <= r || L.segD(c, P[1], P[2]) <= r; };
  /* 把画面分成左右（手机上下）两块，保持等比例 */
  L.two = (g, A, B) => { const n = g.narrow; return [g.panel(0, 0, n ? 1 : .5, n ? .5 : 1, Object.assign({ free: false }, A)), g.panel(n ? 0 : .5, n ? .5 : 0, 1, 1, Object.assign({ free: false }, B))]; };
  return L;
})();
