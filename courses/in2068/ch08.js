/* IN2068 第 8 章：抓握与抓取规划 */
(function () {
  const { fmt, rad, deg, range } = LA, L = LIB_in2068, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const on = (a, r = 1) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
  const inward = p => { const n = Math.hypot(...p); return [-p[0] / n, -p[1] / n]; };
  const rot = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  const cross2 = (p, f) => p[0] * f[1] - p[1] * f[0];
  const sub3 = (a, b) => a.map((x, i) => x - b[i]), dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cr3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  /* 每个接触的摩擦锥两条边，各按单位力，换成物体上的 (fx, fy, 力矩 / r) */
  const wrenches = (contacts, mu, r = 1) => { const b = Math.atan(mu), W = []; contacts.forEach(({ p, n }) => [-b, b].forEach(a => { const f = rot(n, a); W.push([f[0], f[1], cross2(p, f) / r]); })); return W; };
  /* 抓取质量：原点到这些点的凸包表面的最短距离。原点不在内部时记 0 */
  const quality = W => {
    let best = Infinity, any = false; const N = W.length;
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) for (let k = j + 1; k < N; k++) {
      const n = cr3(sub3(W[j], W[i]), sub3(W[k], W[i])), len = Math.hypot(...n); if (len < 1e-9) continue;
      const u = n.map(x => x / len), d = dot3(u, W[i]), side = W.map(w => dot3(u, w) - d);
      if (side.every(s => s <= 1e-9)) { any = true; best = Math.min(best, d); } else if (side.every(s => s >= -1e-9)) { any = true; best = Math.min(best, -d); }
    }
    return any && best > 1e-7 ? best : 0;
  };
  const disc = angs => angs.map(a => ({ p: on(a), n: inward(on(a)) }));
  /* 两点平面抓取：连线是否落在两个摩擦锥内（夹角） */
  const chordAngle = (a1, a2) => { const p = on(a1), q = on(a2), d = [q[0] - p[0], q[1] - p[1]], n = inward(p), c = (d[0] * n[0] + d[1] * n[1]) / Math.hypot(...d); return deg(Math.acos(LA.clamp(c, -1, 1))); };
  const closed = (a2, mu) => quality(wrenches(disc([0, a2]), mu)) > 0;

  const drawDisc = (g, r = 1) => g.circle(0, 0, r, { fill: 'blue', fa: .18, c: 'blue', w: 3 });
  const cone = (g, p, n, mu, len = .75, a = 1) => { const b = Math.atan(mu), e1 = rot(n, -b), e2 = rot(n, b); g.poly([p, [p[0] + len * e1[0], p[1] + len * e1[1]], [p[0] + len * e2[0], p[1] + len * e2[1]]], { fill: 'gold', fa: .25 * a, c: 'gold', w: 1.5 }); };
  const finger = (g, p, n, c = 'red') => { const q = [p[0] - n[0] * .28, p[1] - n[1] * .28]; g.line(q[0], q[1], p[0], p[1], { c: 'gray', w: 9 }); g.dot(p[0], p[1], { r: 8, c, ring: 'white', w: 2 }); };

  /* 第 4、5 步：平面抓取矩阵 */
  const Gm = P => [P.flatMap(() => [1, 0]), P.flatMap(() => [0, 1]), P.flatMap(p => [-p[1], p[0]])];
  const wrench = (P, F) => LA.mul(Gm(P), F.flat());

  /* 第 7 步：两指水平对夹，重心偏离连线中点 d */
  const G0 = 9.81;
  const need = (m, w, d, mu) => m * G0 * (.5 + Math.abs(d) / w) / mu;

  /* 第 9 步：椭圆物体上两点抓取的质量 */
  const EA = 1.3, EB = .8;
  const onE = a => ({ p: [EA * Math.cos(rad(a)), EB * Math.sin(rad(a))], n: (() => { const v = [-Math.cos(rad(a)) / EA, -Math.sin(rad(a)) / EB], l = Math.hypot(...v); return [v[0] / l, v[1] / l]; })() });
  const qE = (a1, a2, mu) => quality(wrenches([onE(a1), onE(a2)], mu, EA));
  const mapCache = {};
  const qMap = mu => mapCache[mu] || (mapCache[mu] = (() => { const N = 72, M = range(N, j => range(N, i => qE((i + .5) * 360 / N, (N - j - .5) * 360 / N, mu))); let best = [0, 0, 0]; M.forEach((row, j) => row.forEach((v, i) => { if (v > best[0]) best = [v, (i + .5) * 360 / N, (N - j - .5) * 360 / N]; })); return { M, best }; })());

  /* 第 10 步：两连杆手臂从肩部够到手腕点 */
  const SH = [0, .25], LEN = [.3, .25], GAP = .1;
  const AP = { top: [0, 1], left: [-1, 0], right: [1, 0] };
  const reach = (x, dir) => {
    const obj = [x, .04], n = AP[dir], w = [obj[0] + n[0] * GAP, obj[1] + n[1] * GAP];
    const d = Math.hypot(w[0] - SH[0], w[1] - SH[1]);
    if (d > LEN[0] + LEN[1] - 1e-9) return { ok: false, why: '太远', w, obj };
    if (d < Math.abs(LEN[0] - LEN[1])) return { ok: false, why: '太近', w, obj };
    const cand = [-1, 1].map(k => L.ik2(SH, w, LEN[0], LEN[1], k)).sort((a, b) => b[0][1] - a[0][1]);
    const [el] = cand[0];
    if (el[1] < 0) return { ok: false, why: '肘撞桌面', w, obj };
    const hit = range(21, i => i / 20).some(s => { const p = [el[0] + (w[0] - el[0]) * s, el[1] + (w[1] - el[1]) * s]; return Math.abs(p[0] - obj[0]) < .04 && p[1] < obj[1] + .04; });
    if (hit) return { ok: false, why: '小臂撞上物体', w, obj, el };
    return { ok: true, why: '够得到', w, obj, el };
  };

  RCI.chapter(8, {
    title: '抓握与抓取规划', en: 'Grasping and Grasp Planning',
    intro: {
      need: '力和力矩的叠加；第 3 章的雅可比转置换算；第 6 章的零空间。',
      goals: ['说出三种接触模型各能传什么力', '写出平面抓取的抓取矩阵', '判断两指抓取是否力封闭', '算出不打滑的最小夹紧力', '知道怎样给抓法打分并挑一个手臂够得着的']
    },
    steps: [
      {
        sec: 'A 接触', title: '指尖碰到杯子',
        g: { q: '指尖光滑得像冰（没有摩擦）。它抵在杯壁上，能给杯子什么样的力？', o: ['垂直于杯壁往里推，外加沿杯壁的力', '只能垂直于杯壁，往里推', '垂直于杯壁，可推也可拉'], a: 1, why: '光滑表面接不住沿面的力；手指又没有胶水，不能往外拉。所以只剩一个方向、只有正的一侧。' },
        why: ['要抓住东西，先知道一根手指能给什么力。', '后面的判断全靠这个模型。', '日常：用一根手指拨一块冰｜工业现场：挑吸盘还是夹爪'],
        q: '一根手指能给物体什么样的力？',
        body: '接触模型回答"这个接触点能传什么"。最简单的<b>无摩擦点接触</b>：\\[\\mathbf f=f_n\\,\\mathbf n,\\quad f_n\\ge0\\]\\(\\mathbf n\\) 是指向物体内部的法线。\\(f_n\\ge0\\) 表示只能推。画面里拖接触点位置。',
        bodyS: '光滑指尖只能顶。想往侧面拨，它会打滑。',
        one: '无摩擦：一个方向，只能推。', next: '真实指尖有摩擦，能多给多少？',
        ex: { q: '接触点在圆盘最右端。法线 \\(\\mathbf n\\) 是什么？', s: ['指向圆心'], a: '\\((-1,0)\\)' },
        scene: '2d', view: { x: [-2.2, 2.2], y: [-1.5, 1.7] },
        knobs: [{ k: 'a', label: '接触点位置（°）', min: 0, max: 360, step: 15, val: 200 }],
        draw(g, s) {
          const p = on(s.a), n = inward(p); drawDisc(g); finger(g, p, n);
          if (!s.locked) { g.arrow(p[0], p[1], p[0] + n[0] * .6, p[1] + n[1] * .6, { c: 'gold', w: 5 }); g.text(0, 1.35, `力的方向固定为 n = ${vec(n)}`, { bold: 1, fs: 17 }); }
        },
        info: s => s.locked ? '' : `法线 n = ${vec(inward(on(s.a)))}`
      },
      {
        sec: 'A 接触', title: '有摩擦：一个锥',
        why: ['橡胶指尖能侧向使劲。', '能使多大，看正压力和摩擦系数。', '日常：戴橡胶手套开瓶盖省劲｜工业现场：夹爪指面贴橡胶垫'],
        q: '有摩擦时，能给的力是什么范围？',
        body: '库仑摩擦：沿面的力不超过正压力乘摩擦系数 \\(\\mu\\)：\\[\\lVert\\mathbf f_t\\rVert\\le\\mu f_n,\\quad f_n\\ge0\\]满足它的力排成一个<b>摩擦锥</b>（friction cone），半角 \\(\\beta=\\arctan\\mu\\)。ED160028 第 1 章第 11 步用它算过夹紧力，这里往前一步看整个方向范围。拖力的方向。',
        bodyS: '只要力的方向不比法线歪得太多，就不会打滑；歪过头就滑。',
        hard: '空间里锥是圆锥；平面里是两条边线夹成的扇形。',
        one: '摩擦锥半角 \\(\\arctan\\mu\\)。', next: '指面软软的还能多传什么？',
        ex: { q: '\\(\\mu=0.6\\)，正压力 5 N。沿面力最大多少？', s: ['\\(0.6\\times5\\)'], a: '3 N' },
        scene: '2d', view: { x: [-2.2, 2.2], y: [-1.3, 1.7] },
        knobs: [{ k: 'mu', label: '摩擦系数 μ', min: .1, max: 1.2, step: .1, val: .5 }, { k: 'th', label: '力偏离法线（°）', min: -60, max: 60, step: 5, val: 20 }],
        draw(g, s) {
          const p = on(180), n = inward(p); drawDisc(g); cone(g, p, n, s.mu, 1.1); finger(g, p, n);
          const f = rot(n, rad(s.th)), ok = Math.abs(s.th) <= deg(Math.atan(s.mu)) + 1e-9;
          g.arrow(p[0], p[1], p[0] + f[0] * .95, p[1] + f[1] * .95, { c: ok ? 'green' : 'red', w: 5 });
          g.text(0, 1.45, ok ? `在锥内，不打滑（半角 ${n2(deg(Math.atan(s.mu)), 1)}°）` : `出了锥，会打滑（半角 ${n2(deg(Math.atan(s.mu)), 1)}°）`, { bold: 1, fs: 17 });
        },
        info: s => `沿面分量 / 正压力 = tan ${Math.abs(s.th)}° = <b>${n2(Math.tan(rad(Math.abs(s.th))))}</b>，μ = ${n2(s.mu, 1)}`
      },
      {
        sec: 'A 接触', title: '两指夹盒子',
        g: { q: '两根硬指尖（有摩擦、接触面是一个点）对顶夹住一个方盒。能阻止盒子绕两个接触点的连线打转吗？', o: ['能，夹得够紧摩擦就能挡住', '能，两点对顶天然锁住转动', '不能，这根轴上给不出力矩'], a: 2, why: '两个点接触都在这条轴上，任何力对这根轴的力臂都是零，夹得再紧也给不出力矩。需要接触面能传绕法线的扭矩，也就是软指。' },
        why: ['指尖和物体怎么接触，决定它能做什么。', '抓取分析要先选接触模型。', '日常：拧小螺丝时换着手法试｜工业现场：给夹爪选指尖'],
        q: '点接触缺了什么？',
        body: '三种模型：无摩擦点接触只有 1 个力分量；带摩擦的点接触有 3 个（法向力加两个切向力）；<b>软指</b>再加 1 个绕法线的扭矩 \\(\\tau_n\\)，它也受正压力限制：\\[\\lvert\\tau_n\\rvert\\le\\gamma f_n\\]点接触换成软指，才能阻止绕两指连线打转。切换模型看画面。',
        bodyS: '指尖越软，接触越像一小块面，不但能推能蹭，还能拧。',
        one: '软指多一个绕法线的扭矩。', next: '几根手指的力合起来，物体感受到什么？',
        ex: { q: '空间里 3 个带摩擦点接触，合起来有几个力分量？', s: ['\\(3\\times3\\)'], a: '9 个' },
        scene: '3d', cam: { r: 6, ph: 68, th: 70 },
        knobs: [{ type: 'chips', k: 'm', label: '接触模型', opts: [['p', '带摩擦点接触'], ['s', '软指']], val: 'p' }],
        build(w, s) { w.ground(4); s.box = w.group(); w.box([0, 0, 0], [1, 1, 1], { c: 'blue', in: s.box }); w.box([0, .25, .55], [.3, .3, .1], { c: 'orange', in: s.box }); s.f1 = w.sphere([-.65, 0, 1], .14, { c: 'red' }); s.f2 = w.sphere([.65, 0, 1], .14, { c: 'red' }); w.arrow([-1.4, 0, 1], [-.65, 0, 1], { c: 'gray', w: .03 }); w.arrow([1.4, 0, 1], [.65, 0, 1], { c: 'gray', w: .03 }); },
        tick(w, s, t) {
          const free = s.locked ? false : s.m === 'p', a = free ? t * 1.5 : 0;
          s.box.set(LA.rt(LA.rotx(a), [0, 0, 1]));
        },
        info: s => s.locked ? '' : (s.m === 'p' ? '点接触：盒子能绕两指连线自由打转' : '软指：扭矩顶住，盒子转不动')
      },
      {
        sec: 'B 抓取矩阵', title: '把指尖力合起来',
        why: ['物体只"看见"合力和合力矩。', '要一个矩阵把所有指尖力换过去。', '日常：两个人抬桌子，桌子只感到总的推和扭｜工业现场：力分配控制'],
        q: '指尖力怎样变成物体受到的力和力矩？',
        body: '平面里物体受到 \\(\\mathbf w=(F_x,F_y,\\tau)\\)，力矩取对物体中心。接触点 \\(\\mathbf p_i\\) 上的力 \\(\\mathbf f_i\\) 贡献 \\(\\tau_i=p_{ix}f_{iy}-p_{iy}f_{ix}\\)。叠起来写成 \\[\\mathbf w=\\mathbf G\\mathbf f,\\quad\\mathbf G=\\begin{bmatrix}1&0&1&0\\\\0&1&0&1\\\\-p_{1y}&p_{1x}&-p_{2y}&p_{2x}\\end{bmatrix}\\]\\(\\mathbf G\\) 叫<b>抓取矩阵</b>。拖接触点位置、力的大小和方向。',
        bodyS: '每根手指的推力各自算一次"推多大、拧多少"，全加起来。',
        hard: '虚功原理给出对偶关系：接触点速度 \\(=\\mathbf G^\\top\\)（物体的平动和转动速度），和第 3 章的雅可比转置是同一件事。',
        one: '\\(\\mathbf w=\\mathbf G\\mathbf f\\)。', next: '有没有指尖力合起来等于零？',
        ex: { q: '\\(\\mathbf p_1=(-1,0),\\ \\mathbf f_1=(2,1);\\ \\mathbf p_2=(0,1),\\ \\mathbf f_2=(0,-3)\\)。求 \\(\\mathbf w\\)。', s: ['力相加：\\((2,-2)\\)', '力矩：\\((-1)(1)-0+0\\cdot(-3)-1\\cdot0\\)'], a: '\\((2,-2,-1)\\)' },
        scene: '2d', view: { x: [-2.4, 2.4], y: [-1.5, 1.8] },
        knobs: [{ k: 'a2', label: '第二点位置（°）', min: 15, max: 345, step: 15, val: 45 }, { k: 'f2', label: '第二指推力（N）', min: 0, max: 4, step: .5, val: 2 }, { k: 'off', label: '第二指力偏离法线（°）', min: -45, max: 45, step: 5, val: 25 }],
        draw(g, s) {
          const P = [on(180), on(s.a2)], F = [[2, 0], rot(inward(P[1]), rad(s.off)).map(v => v * s.f2)]; drawDisc(g);
          P.forEach((p, i) => { g.dot(p[0], p[1], { r: 7, c: 'red' }); g.arrow(p[0], p[1], p[0] + F[i][0] * .25, p[1] + F[i][1] * .25, { c: 'gold', w: 4 }); });
          const w = wrench(P, F); g.arrow(0, 0, w[0] * .25, w[1] * .25, { c: 'green', w: 5 });
          g.text(0, 1.55, `合力 (${n2(w[0])}, ${n2(w[1])}) N，力矩 ${n2(w[2])} N·m`, { bold: 1, fs: 17 }); g.text(1.7, -1.3, '金：指尖力\n绿：合力', { c: 'mut', fs: 13 });
        },
        info: s => { const P = [on(180), on(s.a2)], F = [[2, 0], rot(inward(P[1]), rad(s.off)).map(v => v * s.f2)]; return `w = G f = <b>${vec(wrench(P, F))}</b>`; }
      },
      {
        sec: 'B 抓取矩阵', title: '夹紧力不动物体',
        why: ['夹得紧是为了不打滑。', '紧的那部分不能把物体推走。', '日常：两手合掌用力，掌中纸团不动｜工业现场：内力控制不干扰运动'],
        q: '哪些指尖力对物体没有任何效果？',
        body: '\\(\\mathbf G\\mathbf f_{int}=\\mathbf 0\\) 的 \\(\\mathbf f_{int}\\) 叫<b>内力</b>（internal force），就是 \\(\\mathbf G\\) 的零空间，想法和第 6 章一样。两指对顶时，它是沿连线的一对相向力。总指尖力写成 \\(\\mathbf f=\\mathbf G^{+}\\mathbf w+\\mathbf f_{int}\\)：前一项让物体动，后一项只管夹紧。拖夹紧力。',
        bodyS: '两只手一左一右推同一个球，用一样大的劲，球不动，但球被捏得更紧。',
        hard: '平面两指：\\(\\mathbf f\\) 有 4 个数，\\(\\mathbf G\\) 秩 3，内力正好 1 维。',
        one: '内力在 G 的零空间里。', next: '什么样的抓法能抵住任意方向的外力？',
        ex: { q: '两指在 \\((\\pm1,0)\\)，力 \\((-4,0)\\) 加在右指、\\((4,0)\\) 加在左指。\\(\\mathbf w\\)？', s: ['合力 \\((0,0)\\)', '两个力都过中心，力矩 0'], a: '\\((0,0,0)\\)，纯内力' },
        scene: '2d', view: { x: [-2.4, 2.4], y: [-1.5, 1.8] },
        knobs: [{ k: 'q', label: '夹紧力（N）', min: 0, max: 8, step: 1, val: 4 }],
        draw(g, s) {
          drawDisc(g); const P = [on(180), on(0)], load = [[0, .5], [0, .5]], F = [[s.q, 0], [-s.q, 0]].map((f, i) => [f[0] + load[i][0], f[1] + load[i][1]]);
          P.forEach((p, i) => { g.dot(p[0], p[1], { r: 7, c: 'red' }); g.arrow(p[0], p[1], p[0] + F[i][0] * .14, p[1] + F[i][1] * .14, { c: 'gold', w: 4 }); });
          const w = wrench(P, F); g.arrow(0, 0, w[0] * .4, w[1] * .4, { c: 'green', w: 5 });
          g.text(0, 1.55, `合力 (${n2(w[0])}, ${n2(w[1])}) N，力矩 ${n2(w[2])}`, { bold: 1, fs: 17 });
        },
        info: s => `每指切向 0.5 N 托住重量，法向 <b>${s.q}</b> N 相互抵消。合力恒为 (0, 1) N`
      },
      {
        sec: 'C 抓得牢', title: '抓得住任意方向吗',
        g: { q: '两指抓圆盘：第一指在最右端，第二指在 150° 处（偏离正对面 30°）。摩擦系数 0.2。用力再大，能抵住任意方向的外力和力矩吗？', o: ['能，夹得够紧就都能抵住', '不能，连线跑到摩擦锥外了', '能，两个点加起来有四个力'], a: 1, why: '两点连线与法线夹 15°，超过摩擦锥半角 arctan 0.2 ≈ 11.3°。指尖沿连线互相顶时会打滑，夹紧力加得再大也没用。' },
        why: ['抓法好不好，先看能不能抵住任何扰动。', '夹得紧是不是就够了？', '日常：两根手指捏一个球｜工业现场：评估夹取点'],
        q: '什么叫力封闭？',
        body: '若任意 \\(\\mathbf w\\) 都能由锥内指尖力产生（加上任意大的内力），这个抓取叫<b>力封闭</b>（force closure）。平面里两个带摩擦点接触，有现成判据：两点连线落在两个摩擦锥内。拖第二指和 \\(\\mu\\)。',
        bodyS: '能不能抵住各种拉扯，关键看两个指尖的"顶线"有没有歪出摩擦允许的范围。',
        hard: '这条判据只对平面、两个带摩擦点接触、连线不贴在锥边上成立；手指更多时要看锥边界力旋量能否正组合出整个空间。',
        one: '平面两指：连线在两锥内即力封闭。', next: '力封闭了，要夹多紧才够？',
        ex: { q: '两指在圆盘 \\(0^\\circ\\) 和 \\(160^\\circ\\)，\\(\\mu=0.25\\)。封闭吗？', s: ['连线与法线夹角 \\((180-160)/2=10^\\circ\\)', '半角 \\(\\arctan0.25=14.0^\\circ\\)'], a: '10° 小于 14.0°，封闭' },
        scene: '2d', view: { x: [-2.2, 2.2], y: [-1.5, 1.8] },
        knobs: [{ k: 'a2', label: '第二指位置（°）', min: 90, max: 270, step: 5, val: 150 }, { k: 'mu', label: '摩擦系数 μ', min: .1, max: 1, step: .05, val: .2 }],
        draw(g, s) {
          const P = [on(0), on(s.a2)]; drawDisc(g); P.forEach(p => finger(g, p, inward(p))); if (s.locked) return;
          P.forEach(p => cone(g, p, inward(p), s.mu, .9)); g.line(...P[0], ...P[1], { c: 'mut', w: 2, dash: true });
          const ok = closed(s.a2, s.mu); g.text(0, 1.5, ok ? '力封闭' : '不封闭', { bold: 1, fs: 22, c: ok ? 'green' : 'red' });
        },
        info: s => s.locked ? '' : `连线与法线夹角 <b>${n2(chordAngle(0, s.a2), 1)}°</b>，锥半角 ${n2(deg(Math.atan(s.mu)), 1)}°`
      },
      {
        sec: 'C 抓得牢', title: '端着偏心的物体',
        g: { q: '两指一左一右水平夹住一根横杆。杆的重心不在正中，靠右 3 cm。和重心在正中相比，需要的夹紧力怎样？', o: ['要变大，近的那一指负担变重', '一样，总重量并没有改变', '要变小，一个指能出更多力矩'], a: 0, why: '除了托住重量，两指的切向力还要形成一个力矩抵消偏心。靠近重心的指尖切向力变大，它决定了最小夹紧力。' },
        why: ['真实物体很少正好抓在重心上。', '抓偏了会怎样，上手前得估出来。', '日常：拎一根长面包｜工业现场：搬长零件'],
        q: '重心偏了，最小夹紧力是多少？',
        body: '两指顶在杆的两端，间距（也是杆长）\\(w\\)，重心水平偏移 \\(d\\)，夹紧力 \\(N\\) 沿水平，重力沿竖直。竖直分量各为 \\(f_{1}+f_{2}=mg\\)，力矩平衡要求 \\(f_{2}-f_{1}=2mgd/w\\)，所以 \\(f_2=mg(\\tfrac12+\\tfrac dw)\\)。不打滑要 \\(N\\ge\\lvert f_i\\rvert/\\mu\\)：\\[N_{min}=\\frac{mg}{\\mu}\\Big(\\tfrac12+\\tfrac{\\lvert d\\rvert}{w}\\Big)\\]拖偏移和摩擦系数。',
        bodyS: '抓在偏的地方，离重心近的那根手指得多顶一些重量，手指滑不滑看它。',
        hard: '① 两指接触点在 \\(x=\\mp w/2\\)，重心在 \\(x=d\\)；左指对杆的力是 \\((N,f_1)\\)，右指是 \\((-N,f_2)\\)。② 竖直方向平衡：\\(f_1+f_2=mg\\)。③ 对杆中点取矩（逆时针为正）：\\(f_2\\tfrac w2-f_1\\tfrac w2-mgd=0\\)，水平力的作用线过中点，没有力矩。所以 \\(f_2-f_1=2mgd/w\\)。④ ② ③ 联立：\\(f_2=mg(\\tfrac12+\\tfrac dw)\\)，\\(f_1=mg(\\tfrac12-\\tfrac dw)\\)。⑤ 每指不打滑要 \\(\\lvert f_i\\rvert\\le\\mu N\\)，受力大的那指先到极限：\\(N_{min}=\\tfrac{mg}{\\mu}(\\tfrac12+\\tfrac{\\lvert d\\rvert}{w})\\)。<br>这一步简化了什么：杆很细，两个接触点和重心在同一条水平线上，指尖顶在杆的两端。',
        one: '最小夹紧力由受力大的指决定。', next: '两种力封闭的抓法，哪个更好？',
        ex: { q: '\\(m=0.2\\) kg，\\(w=6\\) cm，\\(d=1.5\\) cm，\\(\\mu=0.6\\)。\\(N_{min}\\)？', s: ['\\(mg=1.962\\) N', '\\(\\tfrac12+\\tfrac{1.5}{6}=0.75\\)', '\\(1.962\\times0.75/0.6\\)'], a: '约 2.45 N' },
        scene: '2d', view: { x: [-.14, .14], y: [-.08, .12] },
        knobs: [{ k: 'd', label: '重心偏移 d（cm）', min: -4, max: 4, step: 1, val: 3 }, { k: 'mu', label: '摩擦系数 μ', min: .2, max: 1, step: .1, val: .5 }],
        draw(g, s) {
          const w = .08, m = .3, d = s.d / 100;
          g.rect(-w / 2, -.012, w, .024, { fill: 'blue', fa: .25, c: 'blue', r: 4 });
          [-1, 1].forEach(k => { g.rect(k > 0 ? w / 2 : -w / 2 - .022, -.01, .022, .02, { fill: 'gray', fa: .8, c: 'gray' }); g.dot(k * w / 2, 0, { r: 7, c: 'red' }); g.arrow(k * (w / 2 + .056), 0, k * (w / 2 + .024), 0, { c: 'red', w: 3 }); g.text(k * (w / 2 + .045), .014, 'N', { c: 'red', fs: 14 }); });
          g.dot(d, 0, { r: 7, c: 'gold', ring: 'white', w: 2 }); g.arrow(d, -.012, d, -.055, { c: 'gold', w: 4 }); g.text(d, -.068, '重力 ' + n2(m * G0) + ' N', { c: 'gold', fs: 14 });
          if (s.locked) return;
          const f2 = m * G0 * (.5 + d / w), f1 = m * G0 - f2;
          [[-w / 2, f1], [w / 2, f2]].forEach(([x, f]) => { g.arrow(x, .012, x, .012 + f * .018, { c: 'green', w: 4 }); g.text(x, .028 + f * .018, `${n2(f)} N`, { c: 'green', fs: 14 }); });
          g.text(0, .1, `最小夹紧力 ${n2(need(m, w, d, s.mu))} N`, { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : `m = 0.3 kg，w = 8 cm：N<sub>min</sub> = <b>${n2(need(.3, .08, s.d / 100, s.mu))}</b> N（d = 0 时 ${n2(need(.3, .08, 0, s.mu))} N）`
      },
      {
        sec: 'D 挑抓法', title: '给抓法打分',
        why: ['力封闭只回答行不行。', '还要回答好到什么程度。', '日常：同样抓住，有人抓得轻松有人很勉强｜工业现场：排序候选抓取点'],
        q: '怎样把抓法的好坏变成一个数？',
        body: '把每个锥边的单位力换成物体上的 \\((F_x,F_y,\\tau/r)\\)，这些点的凸包里能放下的、以原点为心的最大球半径 \\(\\epsilon\\)：越大，最弱方向的扰动越能扛住。原点不在内部（不封闭）记 0。力矩除以物体尺寸 \\(r\\) 是为了单位可比，换个尺度分数会变。拖第二指。',
        bodyS: '先找这个抓法最怕哪个方向的拉扯，再看最怕的那个方向上还能扛多少。',
        hard: '这里的"单位力"限制是每条锥边不超过 1，再取凸组合；换成总法向力限制，数值会不同。',
        one: 'ε：最弱方向能扛住的大小。', next: '在整个物体表面上，怎样找最好的两个点？',
        ex: { q: '两个抓法 ε = 0.15 和 0.30。同样最弱方向扰动下谁更省力？', s: ['ε 越大，扛住同样扰动需要的指力越小'], a: '第二个，大约省一半' },
        scene: '2d', view: { x: [-.2, 3.8], y: [-.15, .55], free: true },
        knobs: [{ k: 'a2', label: '第二指位置（°）', min: 90, max: 270, step: 5, val: 160 }, { k: 'mu', label: '摩擦系数 μ', min: .2, max: 1, step: .1, val: .5 }],
        draw(g, s) {
          g.axes({ xl: '第二指角度', yl: 'ε', xt: [], yt: [.1, .2, .3, .4], at: [0, 0] });
          const xs = range(61, i => 90 + i * 3), P = xs.map(a => [(a - 90) / 180 * 3.4, quality(wrenches(disc([0, a]), s.mu))]);
          g.path(P, { c: 'blue', w: 3 });
          const v = quality(wrenches(disc([0, s.a2]), s.mu)), x = (s.a2 - 90) / 180 * 3.4; g.dot(x, v, { r: 8, c: 'red', ring: 'white', w: 2 });
          [90, 135, 180, 225, 270].forEach(a => g.text((a - 90) / 180 * 3.4, -.06, a + '°', { c: 'mut', fs: 13 }));
          g.text(1.9, .5, `ε = ${n2(v, 3)}`, { bold: 1, fs: 20 });
        },
        info: s => `第二指 ${s.a2}°：ε = <b>${n2(quality(wrenches(disc([0, s.a2]), s.mu)), 3)}</b>（正对面 180° 时 ${n2(quality(wrenches(disc([0, 180]), s.mu)), 3)}）`
      },
      {
        sec: 'D 挑抓法', title: '满表面找最好的两点',
        why: ['抓取规划就是搜索。', '每个候选点对打一次分。', '日常：拿起一块石头，手指会自己找平的两面｜工业现场：从点云里挑抓取点'],
        q: '物体不是圆的，两指放哪里最好？',
        body: '对椭圆物体，两指位置各用一个角度描述。把所有角度组合的 \\(\\epsilon\\) 算一遍画成图，<b>颜色越红越好</b>（浅色是抓不住）。红斑成对出现（两指互换是同一个抓法）。最好的抓法通常让两指法线对顶。拖两指角度，看落在图上哪里。',
        bodyS: '不确定抓哪里时，就全试一遍，挑分数最高的。',
        hard: '真实规划还要看可见点、碰撞和手的形状。',
        one: '抓取规划 = 在候选点上打分取最高。', next: '分数最高的抓法，手臂够得着吗？',
        ex: { q: '圆盘上找两指最好位置，会有几个解？', s: ['对顶即可，整圈旋转都一样'], a: '无穷多个' },
        scene: '2d', view: { x: [-2.1, 3.9], y: [-1.6, 1.9] },
        knobs: [{ k: 'a1', label: '指一角度（°）', min: 0, max: 360, step: 10, val: 90 }, { k: 'a2', label: '指二角度（°）', min: 0, max: 360, step: 10, val: 270 }, { k: 'mu', label: '摩擦系数 μ', min: .3, max: .9, step: .2, val: .5 }],
        draw(g, s) {
          const m = qMap(s.mu), ox = 2.55, oy = 0, h = 1.1;
          g.path(range(73, i => [EA * Math.cos(i * PI / 36) * .8 - .6, EB * Math.sin(i * PI / 36) * .8]), { close: true, c: 'blue', w: 3, fill: 'blue', fa: .2 });
          [s.a1, s.a2].forEach(a => { const c = onE(a), p = [c.p[0] * .8 - .6, c.p[1] * .8]; finger(g, p, c.n); });
          g.heat(m.M.map(r => r.slice()), { x: [ox - h, ox + h], y: [oy - h, oy + h] });
          const at = (a, b) => [ox - h + a / 360 * 2 * h, oy - h + b / 360 * 2 * h];
          g.dot(...at(s.a1, s.a2), { r: 6, c: 'red', ring: 'white', w: 2 });
          g.text(ox, oy - h - .2, '横：指一角度　纵：指二角度', { c: 'mut', fs: 13 });
          g.text(-.6, 1.5, `ε = ${n2(qE(s.a1, s.a2, s.mu), 3)}`, { bold: 1, fs: 20 });
        },
        info: s => { const b = qMap(s.mu).best; return `搜到的最高分 <b>${n2(b[0], 3)}</b>，在约 (${n2(b[1], 0)}°, ${n2(b[2], 0)}°)`; }
      },
      {
        sec: 'D 挑抓法', title: '够得着才算数',
        why: ['手指位置好，手臂可能过不去。', '要把可达性加进挑选。', '日常：架子最里面的杯子，只能从侧面伸手｜工业现场：避开桌面和夹具'],
        q: '同一个物体，从哪个方向抓手臂做得到？',
        body: '抓取点定了，手腕要停在离物体 10 cm 处，方向有三种：上方（手指在左右两侧）、左侧、右侧。手臂是两连杆（30 cm 和 25 cm），肩高 25 cm。逐个检查：距离够不够、肘会不会撞桌、小臂会不会碰到物体。绿色表示做得到。拖物体远近。',
        bodyS: '"手指放哪里最好"和"手过不过得去"是两道题，两道都过了才能抓。',
        hard: '这里小臂只看到物体外框，手掌和手指的体积没算。',
        one: '抓法要同时满足力学和可达性。', next: '下一章：两只手、多根手指一起抓。',
        ex: { q: '肩到手腕点 0.57 m，两连杆 0.3 和 0.25 m。够得着吗？', s: ['最大伸长 \\(0.55\\) m'], a: '够不着' },
        scene: '2d', view: { x: [-.15, .85], y: [-.08, .55] },
        knobs: [{ k: 'x', label: '物体离肩水平距离（m）', min: .1, max: .7, step: .02, val: .4 }, { type: 'chips', k: 'dir', label: '进手方向', opts: [['top', '上方'], ['left', '左侧'], ['right', '右侧']], val: 'top' }],
        draw(g, s) {
          g.line(-.15, 0, .85, 0, { c: 'mut', w: 3 });
          const r = reach(s.x, s.dir), o = r.obj;
          g.rect(o[0] - .04, 0, .08, .08, { fill: 'blue', fa: .5, c: 'blue' });
          g.dot(...SH, { r: 8, c: 'gray' });
          if (r.el) { g.line(...SH, ...r.el, { c: r.ok ? 'green' : 'red', w: 8 }); g.line(...r.el, ...r.w, { c: r.ok ? 'green' : 'red', w: 8 }); g.dot(...r.el, { r: 6, c: 'white' }); }
          g.dot(...r.w, { r: 7, c: r.ok ? 'green' : 'red', ring: 'white', w: 2 }); g.line(...r.w, ...o, { c: 'mut', w: 2, dash: true });
          g.text(.35, .5, r.why, { bold: 1, fs: 20, c: r.ok ? 'green' : 'red' });
        },
        info: s => Object.keys(AP).map(k => `${{ top: '上方', left: '左侧', right: '右侧' }[k]}：<b>${reach(s.x, k).why}</b>`).join('　')
      }
    ],
    quiz: [
      { q: '无摩擦点接触能给物体什么力？', o: ['沿法线可推可拉', '沿法线往里推', '沿法线和切向推', '只能沿接触面推'], a: 1, e: '光滑面接不住切向力，指尖也不能拉。' },
      { q: '软指比带摩擦的点接触多了什么？', o: ['切向的第三个力', '沿法线的拉力', '绕切线的扭矩', '绕法线的扭矩'], a: 3, e: '软指接触面能传绕法线的扭矩，大小受正压力限制。' },
      { q: '抓取矩阵 \\(\\mathbf G\\) 的零空间里是什么？', o: ['不改变合力旋量的内力', '让物体加速的力', '超出摩擦锥的力', '重力引起的接触力'], a: 0, e: 'G f = 0 的指尖力只改变夹紧程度。' },
      { q: '平面两指（带摩擦）何时力封闭？', o: ['两接触点间距够大', '夹紧力大于物体重量', '两点连线在两个摩擦锥内', '两法线彼此垂直'], a: 2, e: '和夹多紧无关，看连线和摩擦锥。' },
      { q: '两指水平夹物，重心靠近右指。最小夹紧力由谁决定？', o: ['受切向力小的左指', '两指切向力之和', '物体总重的一半', '受切向力大的右指'], a: 3, e: '先打滑的那根手指决定夹紧力。' },
      { q: '抓取质量 ε = 0 表示什么？', o: ['抓取不是力封闭', '指尖上的力全部为零', '被抓的物体没有重量', '两根手指的间距为零'], a: 0, e: '不封闭，某些方向的扰动抵不住。' }
    ],
    drills: [
      { q: '接触点 \\((0,-2)\\) 上的力 \\((1,4)\\)，接触点 \\((3,0)\\) 上的力 \\((-2,1)\\)。求物体受到的 \\((F_x,F_y,\\tau)\\)。', en: 'Forces (1, 4) N at point (0, −2) and (−2, 1) N at point (3, 0) act on a planar object. Compute the resulting (Fx, Fy, τ) about the origin.', s: ['合力 \\((-1,5)\\)', '\\(\\tau_1=0\\cdot4-(-2)\\cdot1=2\\)', '\\(\\tau_2=3\\cdot1-0\\cdot(-2)=3\\)'], a: '\\((-1,\\ 5,\\ 5)\\)' },
      { q: '两指抓圆盘，位置 \\(0^\\circ\\) 和 \\(130^\\circ\\)，\\(\\mu=0.4\\)。力封闭吗？要封闭，\\(\\mu\\) 至少多少？', en: 'Two point contacts with friction coefficient 0.4 grasp a disc at angles 0° and 130°. Is the grasp force-closed? What is the minimum friction coefficient needed?', s: ['连线与法线夹角 \\((180-130)/2=25^\\circ\\)', '锥半角 \\(\\arctan0.4=21.8^\\circ\\)', '\\(\\mu_{min}=\\tan25^\\circ\\)'], a: '不封闭；\\(\\mu\\) 要大于约 0.466' },
      { q: '质量 0.5 kg 的横杆，两指间距 6 cm，重心偏移 1 cm，\\(\\mu=0.4\\)。机器人向上以 \\(2\\) m/s² 加速提起。最小夹紧力？', en: 'A 0.5 kg bar is held horizontally by two fingers 6 cm apart, with its centre of mass offset by 1 cm and μ = 0.4. It is lifted with an upward acceleration of 2 m/s². Find the minimum squeeze force.', s: ['有效重量 \\(m(g+a)=0.5\\times11.81=5.905\\) N', '\\(\\tfrac12+\\tfrac16=0.667\\)', '\\(5.905\\times0.667/0.4\\)'], a: '约 9.84 N' }
    ],
    summary: [
      { t: '摩擦锥', d: '能传的力限在锥内', f: '\\lVert\\mathbf f_t\\rVert\\le\\mu f_n' },
      { t: '抓取矩阵', d: '指尖力合成物体受力', f: '\\mathbf w=\\mathbf G\\mathbf f' },
      { t: '内力', d: '只夹紧不推动', f: '\\mathbf G\\mathbf f_{int}=\\mathbf 0' },
      { t: '两指力封闭', d: '连线在两摩擦锥内', f: '\\theta<\\arctan\\mu' },
      { t: '最小夹紧力', d: '看受力大的指', f: 'N=\\frac{mg}{\\mu}(\\tfrac12+\\tfrac{|d|}{w})' }
    ],
    read: [
      { b: 'mls', s: '第 5 章（多指手运动学与抓取）', t: '接触模型、抓取矩阵、力封闭' }
    ]
  });
})();
