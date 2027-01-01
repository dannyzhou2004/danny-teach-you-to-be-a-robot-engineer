/* IN2068 第 12 章：看着去拿与综合 */
(function () {
  const { fmt, rad, deg, range, mul, T, add, sub, scale } = LA, L = LIB_in2068, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const n2 = (v, d = 2) => neg(fmt(Math.abs(v) < 5e-9 ? 0 : v, d));
  const vec = (v, d = 2) => '(' + v.map(x => n2(x, d)).join(', ') + ')';
  const G0 = 9.81;

  /* 图像雅可比：归一化坐标 (x, y) 对相机速度 (vx, vy, vz, wx, wy, wz) */
  const Lx = (x, y, Z) => [[-1 / Z, 0, x / Z, x * y, -(1 + x * x), y], [0, -1 / Z, y / Z, 1 + y * y, -x * y, -x]];
  const PTS = [[-.2, -.2, 0], [.2, -.2, 0], [.2, .2, 0], [-.2, .2, 0]];
  const toCam = (Rm, p, P) => mul(T(Rm), sub(P, p));
  const feats = (Rm, p) => PTS.map(P => { const c = toCam(Rm, p, P); return [c[0] / c[2], c[1] / c[2], c[2]]; });
  const P0 = [0, 0, -1], I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], GOAL = feats(I3, P0);

  /* 伺服仿真。mode: 'ib' 用图像误差，'pb' 用重建出的位姿 */
  const servo = (deg0, dx, mode, T_ = 6, dt = .01) => {
    let Rm = LA.rotz(rad(deg0)), p = [dx, 0, -1]; const out = [];
    for (let i = 0; i <= Math.round(T_ / dt); i++) {
      const f = feats(Rm, p); out.push({ f, p, R: Rm });
      const ctl = (Rm, p) => { let v, w; const f = feats(Rm, p);
      if (mode === 'ib') {
        const J = [].concat(...f.map(([x, y, Z]) => Lx(x, y, Z))), e = [].concat(...f.map(([x, y], k) => [x - GOAL[k][0], y - GOAL[k][1]]));
        const u = scale(mul(LA.pinv(J, 1e-9), e), -1); v = u.slice(0, 3); w = u.slice(3);
      } else { v = scale(mul(T(Rm), sub(p, P0)), -1); w = scale(LA.logSO3(Rm), -1); }
      return [v, w]; };
      /* 中点法：半步处重算控制量 */
      const [v1, w1] = ctl(Rm, p), [v, w] = ctl(mul(Rm, LA.expSO3(scale(w1, dt / 2))), add(p, mul(Rm, scale(v1, dt / 2)))), Rh = mul(Rm, LA.expSO3(scale(w1, dt / 2)));
      p = add(p, mul(Rh, scale(v, dt))); Rm = mul(Rm, LA.expSO3(scale(w, dt)));
    }
    return out;
  };
  const cache = {};
  const sv = (a, b, m) => cache[[a, b, m]] || (cache[[a, b, m]] = servo(a, b, m));
  const at = (out, t) => out[Math.min(out.length - 1, Math.max(0, Math.round(t / .01)))];
  const goalDots = g => { g.poly(GOAL.map(q => [q[0], -q[1]]), { c: 'green', w: 1.5, dash: true }); GOAL.forEach(q => g.dot(q[0], -q[1], { r: 7, c: 'green', hollow: true, w: 2 })); };
  const nowDots = (g, f) => { g.poly(f.map(q => [q[0], -q[1]]), { c: 'gold', w: 2 }); f.forEach((q, i) => g.dot(q[0], -q[1], { r: 6, c: i ? 'gold' : 'red' })); };

  /* 固定俯视相机（像素 u = F X / Z）：手追杯子，深度估计偏 r 倍。控制周期 TS */
  const TS = .2, LAM = 2, F = 500, Z0 = 1;
  const handSim = r => { let h = [-.3, -.2]; const c = [.2, .15], out = [h]; for (let k = 0; k < 40; k++) { const e = sub([F * c[0] / Z0, F * c[1] / Z0], [F * h[0] / Z0, F * h[1] / Z0]), v = scale(e, LAM * r * Z0 / F); h = add(h, scale(v, TS)); out.push(h); } return out; };

  /* 杯子被撞开：开环按最初看到的走，闭环每步重新看 */
  const bump = (closed, kick) => { let h = 0, c = .4; const seen = c, out = [{ h, c }]; for (let i = 1; i <= 100; i++) { if (i === 6) c += kick; const goal = closed ? c : seen; h += (goal - h) * 3 * .05; out.push({ h, c }); } return out; };

  const STAGES = [
    { k: '0', n: '开过去', ch: '第 11 章前视点', f: s => `底盘走 ${n2(1.6 - .5, 2)} m` },
    { k: '1', n: '对准', ch: '本章图像伺服', f: s => '图像误差收到几个像素内' },
    { k: '2', n: '伸手', ch: '第 6、7 章冗余分配', f: s => '手到位，肘避开限位' },
    { k: '3', n: '夹住', ch: '第 8 章夹紧力', f: s => `每指至少 ${n2(s.m * G0 / (2 * s.mu), 1)} N` },
    { k: '4', n: '端起', ch: '第 4、5 章重力补偿', f: s => `手上多加 ${n2(s.m * G0, 1)} N` }
  ];

  RCI.chapter(12, {
    title: '看着去拿与综合', en: 'Visual Servoing and Integration',
    intro: {
      need: '针孔投影 x = fX/Z（IN2228 第 4 章第 2 步）；本课第 2、6、8、11 章。',
      goals: ['写出一个像素点的图像雅可比', '说清哪些项需要深度、哪些不需要', '用图像误差做一步视觉伺服', '比较图像伺服和位置伺服各自的问题', '把走、对准、伸手、抓取串成一道综合题']
    },
    steps: [
      {
        sec: 'A 图像里的动', title: '把误差放在画面上',
        why: ['不必先把目标的三维坐标算准。', '直接让画面里的点走到想要的位置。', '日常：穿针时盯着针眼对线头，不报坐标｜工业现场：视觉引导装配'],
        q: '能不能直接按画面上的误差来控制？',
        body: '相机看见一个点，归一化图像坐标 \\(x=X/Z,\\ y=Y/Z\\)（相机坐标系里的点 \\((X,Y,Z)\\)，见 IN2228 第 4 章第 2 步）。<b>视觉伺服</b>（visual servoing）把想要的像点和当前像点之差当误差，直接产生相机或手的速度。真机上 \\(x\\) 从像素位置用焦距直接换出来，不必先知道 \\(X,Z\\)。拖点的左右位置和深度。',
        bodyS: '像用手指指着屏幕上的点，让它走到另一个点，不用知道它离你几米：真机上点在照片哪里，数像素就知道。滑块里的深度只是用来画出这个点。',
        one: '误差定义在图像里。', next: '相机动一下，像点会怎么动？',
        ex: { q: '点 \\((0.2,\\,-0.1,\\,0.8)\\) m 的归一化坐标？', s: ['\\(X/Z,\\ Y/Z\\)'], a: '\\((0.25,\\ -0.125)\\)' },
        scene: '2d', view: { x: [-.6, .6], y: [-.45, .45] },
        knobs: [{ k: 'X', label: '点在相机左右（m）', min: -.25, max: .25, step: .05, val: .2 }, { k: 'Z', label: '点的深度 Z（m）', min: .5, max: 2, step: .1, val: 1 }],
        draw(g, s) {
          g.rect(-.55, -.4, 1.1, .8, { fill: 'panel', fa: .4, c: 'mut', r: 6 }); g.dot(0, 0, { r: 4, c: 'mut' });
          const x = s.X / s.Z; g.dot(x, 0, { r: 9, c: 'gold', ring: 'white', w: 2 }); g.dot(0, 0, { r: 7, c: 'green', hollow: true, w: 2 }); g.arrow(x, 0, 0, 0, { c: 'red', w: 3 });
          g.text(0, .34, `像点 x = X/Z = ${n2(x, 3)}，目标 0`, { bold: 1, fs: 18 });
        },
        info: s => `图像误差 e = <b>${n2(s.X / s.Z, 3)}</b>（以焦距为 1 的单位）`
      },
      {
        sec: 'A 图像里的动', title: '近处和远处',
        g: { q: '相机沿图像横向平移。画面里有两个点：一个在 1 m 远，一个在 3 m 远。它们在画面上的移动速度比是多少？', o: ['一样快，相机走一样远', '近的快三倍，远的慢', '远的快三倍，视角更大'], a: 1, why: '平移分量是 −vx/Z，和深度成反比。近处的物体在画面里扫得快。' },
        why: ['相机一动，画面里的点跟着动。', '做伺服控制要先知道动得多快。', '日常：坐车看窗外｜工业现场：给移动相机估画面速度'],
        q: '像点速度和相机速度是什么关系？',
        body: '相机速度 \\((\\mathbf v,\\boldsymbol\\omega)\\)，静止点在相机里 \\(\\dot{\\mathbf P}=-\\mathbf v-\\boldsymbol\\omega\\times\\mathbf P\\)（IN2228 第 3 章第 10 步）。对 \\(x=X/Z\\) 求导：\\[\\dot x=-\\frac{v_x}{Z}+\\frac{x}{Z}v_z+\\dots\\]画面两个点深度 1 m 和 3 m，相机横移。拖 \\(v_x\\)。',
        bodyS: '自己走过近处的东西，它在眼里一闪而过；远处的房子慢慢挪。',
        one: '平移引起的像速和深度成反比。', next: '把所有项凑齐，就是图像雅可比。',
        ex: { q: '\\(v_x=0.1\\) m/s，\\(Z=2\\) m。像点速度？', s: ['\\(-v_x/Z\\)'], a: '\\(-0.05\\) s⁻¹' },
        scene: '2d', view: { x: [-.6, .6], y: [-.45, .45] },
        knobs: [{ k: 'vx', label: '相机向右速度（m/s）', min: -.2, max: .2, step: .05, val: .1 }],
        draw(g, s, t) {
          g.rect(-.55, -.4, 1.1, .8, { fill: 'panel', fa: .4, c: 'mut', r: 6 });
          const tt = s.locked ? 0 : t % 2.5;
          [[.1, 1, 'gold', '近点 1 m'], [-.15, 3, 'blue', '远点 3 m']].forEach(([y, Z, c, n]) => { const x = (.3 - s.vx * tt) / Z; g.dot(x, y, { r: 9, c, ring: 'white', w: 2 }); if (!s.locked) g.text(x, y + .09, n, { c, fs: 14 }); });
          if (!s.locked) g.text(0, .36, `近点 ${n2(-s.vx / 1, 3)}/s，远点 ${n2(-s.vx / 3, 3)}/s`, { bold: 1, fs: 17 });
        },
        info: s => s.locked ? '' : `速度之比：近/远 = <b>3</b>（Z 之比的倒数）`
      },
      {
        sec: 'A 图像里的动', title: '哪几列需要深度',
        why: ['深度往往量不准。', '知道哪部分依赖深度，才知道误差影响哪里。', '日常：原地转头看东西，远近的东西扫过的角度一样｜工业现场：手眼系统只转不移时无需深度'],
        q: '图像雅可比里哪些项和深度有关？',
        body: '像点速度分两份：\\(\\dot{\\mathbf s}=\\mathbf L_v\\mathbf v+\\mathbf L_\\omega\\boldsymbol\\omega\\)，\\(\\mathbf s=(x,y)\\)。\\[\\mathbf L_v=\\begin{bmatrix}-\\tfrac1Z&0&\\tfrac xZ\\\\0&-\\tfrac1Z&\\tfrac yZ\\end{bmatrix}\\]\\[\\mathbf L_\\omega=\\begin{bmatrix}xy&-(1+x^2)&y\\\\1+y^2&-xy&-x\\end{bmatrix}\\]并排拼起来的 \\(2\\times6\\) 矩阵叫<b>图像雅可比</b>。前三列（平移）带 \\(1/Z\\)，后三列（转动）不带。切换动作，看四个角点的速度箭头。拖深度。',
        bodyS: '走过去时远近不同；只转头时，看到的挪动和距离没关系。',
        one: '平移项要深度，转动项不要。', next: '有了雅可比，反过来就能求该怎么动相机。',
        ex: { q: '点 \\((x,y)=(0.5,0)\\)，只绕 \\(y\\) 轴转 \\(\\omega_y=1\\)。\\(\\dot x\\)？', s: ['\\(-(1+x^2)\\omega_y\\)'], a: '\\(-1.25\\)' },
        scene: '2d', view: { x: [-.7, .7], y: [-.5, .5] },
        knobs: [{ type: 'chips', k: 'm', label: '相机动作', opts: [['vx', '横移'], ['vz', '前进'], ['wy', '摇头'], ['wz', '绕光轴转']], val: 'vz' }, { k: 'Z', label: '所有点的深度 Z（m）', min: .5, max: 2, step: .5, val: 1 }],
        draw(g, s) {
          const col = { vx: 0, vz: 2, wy: 4, wz: 5 }[s.m];
          g.rect(-.65, -.45, 1.3, .9, { fill: 'panel', fa: .4, c: 'mut', r: 6 });
          [[-.25, -.2], [.25, -.2], [.25, .2], [-.25, .2], [0, 0]].forEach(([x, y]) => { const Lm = Lx(x, y, s.Z), v = [Lm[0][col], Lm[1][col]]; g.dot(x, -y, { r: 6, c: 'gold' }); g.arrow(x, -y, x + v[0] * .18, -y - v[1] * .18, { c: 'red', w: 3 }); });
          g.text(0, .37, col >= 3 ? '这列不含 Z' : '这列含 1/Z', { bold: 1, fs: 18 });
        },
        info: s => { const col = { vx: 0, vz: 2, wy: 4, wz: 5 }[s.m], Lm = Lx(.25, .2, s.Z); return `点 (0.25, 0.2) 处该列 = ${vec([Lm[0][col], Lm[1][col]], 3)}`; }
      },
      {
        sec: 'B 伺服', title: '让画面自己对齐',
        why: ['算出相机速度，误差按指数缩小。', '四个点足够确定 6 个自由度。', '日常：拍证件照时挪手机，让脸对上框｜工业现场：插接头对位'],
        q: '怎样由图像误差算相机速度？',
        body: '把各点的雅可比叠起来记作 \\(\\mathbf L\\)，要让误差 \\(\\mathbf e\\) 按指数缩小：\\[\\mathbf v_{相机}=-\\lambda\\,\\mathbf L^{+}\\mathbf e\\]画面里相机看着桌面上四个点（绿框为目标，金框为当前，红点对应第 1 个角），每 10 ms 算一次并积分。拖初始偏移。',
        bodyS: '哪儿偏了，就往让偏差变小的方向挪，越近越慢。',
        hard: '真实的 \\(Z\\) 常用估计值代替；仿真里这里用的是真值。',
        one: 'v = −λ L⁺ e。', next: '换一个难一点的初始姿势。',
        ex: { q: '单点，只让相机横移，\\(Z=2\\)，\\(x=0.1\\)，目标 0，\\(\\lambda=1\\)。\\(v_x\\)？', s: ['\\(e=0.1\\)，\\(L=-1/Z=-0.5\\)', '\\(v_x=-\\lambda e/L\\)'], a: '\\(0.2\\) m/s' },
        scene: '2d', view: { x: [-.55, .55], y: [-.4, .45] },
        knobs: [{ k: 'dx', label: '初始横向偏移（m）', min: -.2, max: .2, step: .05, val: .15 }, { k: 'a0', label: '初始转角（°）', min: -45, max: 45, step: 15, val: 30 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; const out = sv(s.a0, s.dx, 'ib'), z = at(out, (t - s.t0) % 7);
          goalDots(g); nowDots(g, z.f);
          const e = Math.hypot(...[].concat(...z.f.map((q, k) => [q[0] - GOAL[k][0], q[1] - GOAL[k][1]])));
          g.text(0, .39, `图像误差 ${n2(e, 4)}`, { bold: 1, fs: 18 });
        },
        info: s => { const z = sv(s.a0, s.dx, 'ib').at(-1); return `6 s 后相机位置 ${vec(z.p, 3)} m（目标 (0, 0, −1)）`; }
      },
      {
        sec: 'B 伺服', title: '只差绕光轴转大角度',
        g: { q: '目标画面和现在只差"绕镜头中心线转了 150°"。用按图像误差的伺服，让四个像点走直线到目标。相机会怎么动？', o: ['边转边往后退远，再慢慢回来', '原地不动地绕光轴转过去', '朝桌面一路冲近再转回来'], a: 0, why: '让像点走直线，意味着图案要先缩小（往中心收拢）再放大，缩小就得把相机拉远。转角越接近 180°，退得越远。' },
        why: ['画面上看着最直接的走法，相机实际怎么走？', '大角度时尤其要检查。', '日常：照着镜子把东西转正｜工业现场：视场和工作空间有限'],
        q: '图像伺服和位置伺服各有什么毛病？',
        body: '<b>IBVS</b>（按图像误差）：只需要像点和粗略深度，但像点走直线，相机可能走怪路。<b>PBVS</b>（按重建出的位姿误差）：相机路线直，但要先从图像算出位姿，标定不准会直接带进结果，点可能滑出画面。拖角度，切换两种。',
        bodyS: '一个盯着画面走，一个盯着空间走。前者容易把自己带远，后者得先把位置算准。',
        hard: '\\(180^\\circ\\) 时 IBVS 退向无穷远。',
        one: 'IBVS 大转角会后退。', next: '相机装在手上还是装在别处？',
        ex: { q: '相机初始距桌面 1 m，某次 IBVS 中最远到 2.4 m。后退了多少？', s: ['\\(2.4-1\\)'], a: '1.4 m' },
        scene: '2d', view: { x: [-.55, 1.45], y: [-.4, .5] },
        knobs: [{ k: 'a0', label: '初始转角（°）', min: 30, max: 160, step: 10, val: 150 }, { type: 'chips', k: 'm', label: '方法', opts: [['ib', '图像伺服'], ['pb', '位姿伺服']], val: 'ib' }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; const out = sv(s.a0, 0, s.m), tm = (t - s.t0) % 7, z = at(out, tm);
          goalDots(g); nowDots(g, s.locked ? out[0].f : z.f); if (s.locked) return;
          const zmax = Math.max(...out.map(o => -o.p[2])), ox = .75, sc = .28 / Math.max(zmax, 1.2);
          g.line(ox, -.3, ox + .6, -.3, { c: 'mut', w: 1 }); g.path(out.filter((_, i) => i % 6 === 0).map((o, i) => [ox + i * 6 / 600 * .6, -.3 + (-o.p[2]) * sc]), { c: 'blue', w: 3 });
          g.dot(ox + Math.min(1, tm / 6) * .6, -.3 + (-z.p[2]) * sc, { r: 6, c: 'red' });
          g.text(ox + .3, .2, `相机高度，最高 ${n2(zmax, 2)} m`, { bold: 1, fs: 15 });
        },
        info: s => s.locked ? '' : `最远离桌面 <b>${n2(Math.max(...sv(s.a0, 0, s.m).map(o => -o.p[2])), 2)}</b> m`
      },
      {
        sec: 'B 伺服', title: '深度猜错一倍',
        g: { q: '固定相机俯视桌面，按像素误差驱动手去追杯子，控制里要用深度把像素换成米。把深度估计成实际值的两倍（即步子迈大一倍）。最后能对准吗？', o: ['不能，会停在偏差一倍处', '能，只是收敛快慢变了', '不能，会绕着目标一直转'], a: 1, why: '误差反馈的停下条件仍是像素误差为零，与深度估计无关；估计值只改变每步走多大。错得太离谱（增益过大）才会振荡发散。' },
        why: ['现场标定总有误差。', '深度估不准时还敢不敢用？', '日常：没看准距离就伸手｜工业现场：单目相机的深度只能估'],
        q: '深度估错会有什么后果？',
        body: '相机装在手上、跟着手动，叫<b>眼在手上</b>（eye-in-hand），前两步就是；看得近、看得细，但手一动视野就变。相机固定在外面看手和目标，叫<b>眼在手外</b>（eye-to-hand），视野稳，但手可能挡住目标。这一步用后一种。每步按像素误差走：\\[\\mathbf h_{k+1}=\\mathbf h_k+T\\lambda\\frac{\\hat Z}{F}\\mathbf e_k\\]实际像素误差 \\(\\mathbf e_{k+1}=(1-T\\lambda r)\\mathbf e_k\\)，\\(r=\\hat Z/Z\\)。\\(\\lvert1-T\\lambda r\\rvert<1\\) 就收敛。这里 \\(T=0.2\\) s、\\(\\lambda=2\\)。拖 \\(r\\)。',
        bodyS: '估得偏大就走快，偏小就走慢；反正一直看着，停下来时一定对准。大太多就会来回冲过头。',
        hard: '① 固定相机俯视，手在桌面上移动 \\(\\Delta\\mathbf h\\) 米，画面上移动 \\(F\\,\\Delta\\mathbf h/Z\\) 个像素。② 控制器不知道真实深度，用估计值换算：\\(\\Delta\\mathbf h=T\\lambda\\tfrac{\\hat Z}{F}\\mathbf e_k\\)。③ 杯子不动，新误差 = 旧误差 − 手在画面上走的量：\\(\\mathbf e_{k+1}=\\mathbf e_k-\\tfrac FZ\\,T\\lambda\\tfrac{\\hat Z}{F}\\mathbf e_k=(1-T\\lambda r)\\,\\mathbf e_k\\)。④ 每步乘同一个数，要越乘越小需要 \\(\\lvert1-T\\lambda r\\rvert<1\\)，即 \\(0<T\\lambda r<2\\)。<br>这一步简化了什么：相机和桌面平行、没有像素噪声和延迟。',
        one: '闭环容忍深度误差，但有收敛界 Tλr < 2。', next: '把前面所有本事串起来。',
        ex: { q: '\\(T=0.1\\) s，\\(\\lambda=5\\)。\\(r\\) 多大开始不收敛？', s: ['要 \\(\\lvert1-0.5r\\rvert<1\\)，即 \\(0<r<4\\)'], a: '\\(r\\ge4\\) 不收敛（\\(r=4\\) 时等幅来回）' },
        scene: '2d', view: { x: [-.55, .55], y: [-.45, .45] },
        knobs: [{ k: 'r', label: '深度估计 / 实际 r', min: .25, max: 6, step: .25, val: 2 }, { type: 'button', label: '从头再放', on(s) { s.t0 = null; } }],
        draw(g, s, t) {
          if (s.t0 == null) s.t0 = t; const out = handSim(s.r), k = Math.min(40, Math.floor(((t - s.t0) % 9) / .2));
          g.dot(.2, .15, { r: 11, c: 'gold' }); g.text(.2, .22, '杯子', { c: 'gold', fs: 14 });
          if (s.locked) { g.dot(...out[0], { r: 9, c: 'red' }); return; }
          const clip = p => [LA.clamp(p[0], -.54, .54), LA.clamp(p[1], -.44, .44)];
          g.path(out.slice(0, k + 1).map(clip), { c: 'blue', w: 2 }); g.dot(...clip(out[k]), { r: 9, c: 'red', ring: 'white', w: 2 });
          const gain = 1 - TS * LAM * s.r; g.text(0, .4, `每步误差乘 ${n2(gain)}：${Math.abs(gain) < 1 - 1e-9 ? '收敛' : '不收敛'}`, { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : (() => { const o = handSim(s.r).at(-1); return `8 s 后离杯子 <b>${n2(Math.min(99, Math.hypot(o[0] - .2, o[1] - .15) * 100), 2)}</b> cm`; })()
      },
      {
        sec: 'C 综合', title: '从头到尾拿一杯水',
        why: ['单个技术串起来才是任务。', '每一段换一种控制和一套指标。', '日常：走过去、看准、伸手、抓稳、端起｜工业现场：移动操作的标准流程'],
        q: '取水杯要分几段，每段用什么？',
        body: 'IN2067 第 2 章第 9 步用变换链算过"相机看见、手去抓"，那是看一次就动；这里往前一步，整段任务边看边做。把前面几章接起来：底盘开过去（第 11 章），看着对准（本章），伸手时冗余自由度避限位（第 6、7 章），按摩擦算夹紧力（第 8 章），端起时补重力（第 4、5 章）。切换阶段，拖杯子质量和摩擦系数。',
        bodyS: '一段一段接力：先走到附近，再看准，再伸手，捏紧了才端起来。',
        hard: '每两段之间要有判断条件（误差够小、力够了）才能往下走。',
        one: '走、看、伸、抓、端，各用一章。', next: '中途出了意外怎么办？',
        ex: { q: '杯子 0.4 kg，\\(\\mu=0.5\\)，两指水平对夹。每指法向力至少？', s: ['\\(2\\mu N\\ge mg\\)', '\\(N=mg/(2\\mu)=3.92\\)'], a: '约 3.9 N' },
        scene: '2d', view: { x: [-.3, 2.3], y: [-.2, 1] },
        knobs: [{ type: 'chips', k: 'st', label: '阶段', opts: STAGES.map(x => [x.k, x.n]), val: '0' }, { k: 'm', label: '杯子质量（kg）', min: .2, max: 1, step: .1, val: .6 }, { k: 'mu', label: '指面摩擦系数', min: .2, max: 1, step: .1, val: .6 }],
        draw(g, s) {
          const i = +s.st, bx = [0, 1.1, 1.1, 1.1, 1.1][i], hand = i < 2 ? [bx + .25, .55] : i < 4 ? [1.6, .46] : [1.6, .66];
          g.line(-.3, 0, 2.3, 0, { c: 'mut', w: 3 }); g.rect(1.5, 0, .25, .38, { fill: 'gray', fa: .5, c: 'gray' });
          g.rect(bx - .2, .03, .4, .18, { fill: 'blue', fa: .4, c: 'blue' }); g.dot(bx - .12, .03, { r: 9, c: 'gray' }); g.dot(bx + .12, .03, { r: 9, c: 'gray' });
          const el = L.ik2([bx, .5], hand, .4, .35, 1)[0]; g.line(bx, .2, bx, .5, { c: 'blue', w: 8 }); g.line(bx, .5, ...el, { c: 'green', w: 7 }); g.line(...el, ...hand, { c: 'green', w: 7 });
          L.cup(g, 1.63, i === 4 ? .58 : .38, .9);
          if (i === 1) g.line(bx + .05, .62, 1.63, .48, { c: 'gold', w: 2, dash: true });
          g.text(1, .92, `${i + 1}. ${STAGES[i].n}（${STAGES[i].ch}）`, { bold: 1, fs: 18 });
        },
        info: s => STAGES[+s.st].f(s)
      },
      {
        sec: 'C 综合', title: '杯子被人碰了一下',
        g: { q: '机器人在伸手途中，有人把杯子往外推了 10 cm。一种做法按出发时看到的位置走完，另一种每步重新看。结果会怎样？', o: ['两种都能拿到，只是快慢不一样', '只有边看边走的拿到', '两种都扑空，推动太晚来不及'], a: 1, why: '开环只记住最初那个位置；闭环每步用新的误差，目标动了就跟过去。' },
        why: ['东西不会总待在原地。', '“基于传感器”在这种时候意味着什么？', '日常：伸手时别人动了杯子｜工业现场：人机共处的抓取'],
        q: '开环和闭环在意外面前差多少？',
        body: '一维例子：手以 \\(\\dot h=k(x_{目标}-h)\\)、\\(k=3\\) 靠近杯子，0.3 秒时（手刚走了一半多）杯子被推动。开环用出发时的 \\(x\\)，闭环用当前的 \\(x\\)。拖推动距离。',
        bodyS: '闭着眼伸手，东西一挪就抓空；睁着眼伸手，跟着它走。',
        one: '边看边改，才应付得了变化。', next: '全课到这里，接下来做一套模拟考。',
        ex: { q: '\\(k=2\\) s⁻¹，误差 0.1 m，下一瞬速度指令？', s: ['\\(k\\times0.1\\)'], a: '0.2 m/s' },
        scene: '2d', view: { x: [-.6, 5.6], y: [-.14, .68], free: true },
        knobs: [{ k: 'kick', label: '推开距离（m）', min: -.2, max: .2, step: .05, val: .1 }],
        draw(g, s) {
          g.axes({ xl: 't (s)', yl: '位置 m', xt: [1, 2, 3, 4, 5], yt: [.2, .4, .6], at: [0, 0] });
          const a = bump(false, s.kick), b = bump(true, s.kick), P = f => a.map((_, i) => [i * .05, f(i)]);
          if (s.locked) { g.line(0, .4, .3, .4, { c: 'gold', w: 4 }); g.text(.6, .48, '杯子位置', { c: 'gold', fs: 14 }); return; }
          g.path(P(i => a[i].c), { c: 'gold', w: 4 }); g.path(P(i => a[i].h), { c: 'red', w: 3 }); g.path(P(i => b[i].h), { c: 'green', w: 3 });
          g.text(3.2, .66, '金：杯子　红：开环　绿：闭环', { c: 'mut', fs: 14 });
        },
        info: s => s.locked ? '' : (() => { const a = bump(false, s.kick).at(-1), b = bump(true, s.kick).at(-1); return `5 s 时离杯子：开环 <b>${n2(Math.abs(a.c - a.h) * 100, 1)}</b> cm，闭环 <b>${n2(Math.abs(b.c - b.h) * 100, 1)}</b> cm`; })()
      },
      {
        sec: 'C 综合', title: '一道综合题走一遍',
        why: ['考试不会标明用哪一章。', '要自己拆成几段小计算。', '日常：出门办一串事，一件件清点｜工业现场：任务级调试'],
        q: '给一组数，能从底盘一直算到指尖吗？',
        body: '场景：杯子在机器人正前方距离 \\(D\\)，手臂能够到 0.5 m。第一步底盘要走 \\(D-0.5\\)；第二步相机看杯子偏右 \\(\\Delta x\\)（归一化像素）、深度 \\(Z\\)，相机横移速度 \\(v_x=\\lambda Z\\,\\Delta x\\)；第三步夹紧力 \\(mg/(2\\mu)\\)。拖五个数字，看三个答案。',
        bodyS: '走多远、横着挪多快、捏多紧，一步算一个。',
        hard: '横移用相机或手臂实现；这里相机装在手臂末端，由手臂完成。',
        one: '三个小公式串成任务。', next: '去做模拟考。',
        ex: { q: '\\(D=1.1\\) m，\\(\\Delta x=0.04\\)，\\(Z=0.5\\) m，\\(\\lambda=1\\)，\\(m=0.5\\) kg，\\(\\mu=0.4\\)。三个量？', s: ['走 \\(0.6\\) m', '\\(v_x=1\\times0.5\\times0.04=0.02\\)', '\\(N=0.5\\times9.81/0.8\\)'], a: '0.6 m，0.02 m/s，约 6.13 N' },
        scene: '2d', view: { x: [-.3, 2.5], y: [-.2, 1.05] },
        knobs: [{ k: 'D', label: '杯子距离 D（m）', min: .6, max: 2, step: .1, val: 1.8 }, { k: 'dx', label: '像点偏右 Δx', min: -.1, max: .1, step: .02, val: .08 }, { k: 'Z', label: '深度 Z（m）', min: .3, max: 1, step: .1, val: .5 }, { k: 'm', label: '杯子质量 m（kg）', min: .2, max: 1, step: .1, val: .6 }, { k: 'mu', label: '摩擦系数 μ', min: .2, max: 1, step: .1, val: .6 }],
        draw(g, s) {
          g.line(-.3, 0, 2.5, 0, { c: 'mut', w: 3 }); L.cup(g, s.D, 0, .9);
          const bx = s.D - .5; g.rect(bx - .2, .03, .4, .18, { fill: 'blue', fa: .4, c: 'blue' }); g.line(bx, .2, bx, .45, { c: 'blue', w: 8 }); g.line(bx, .45, s.D - .08, .2, { c: 'green', w: 7 });
          g.line(0, .82, bx, .82, { c: 'gold', w: 3 }); g.text(bx / 2, .9, `走 ${n2(s.D - .5)} m`, { c: 'gold', bold: 1, fs: 16 });
        },
        info: s => `底盘走 <b>${n2(s.D - .5)}</b> m<br>v<sub>x</sub> = λZΔx = <b>${n2(s.Z * s.dx, 3)}</b> m/s（λ = 1）<br>每指夹紧力 mg/(2μ) = <b>${n2(s.m * G0 / (2 * s.mu), 2)}</b> N`
      }
    ],
    quiz: [
      { q: '图像雅可比里哪几列带 1/Z？', o: ['转动角速度那三列', '平移速度那三列', '全部六列都带', '都不带深度'], a: 1, e: '转动引起的像速与深度无关。' },
      { q: '图像伺服（IBVS）的误差定义在哪里？', o: ['关节空间里', '物体三维位姿里', '图像特征坐标里', '相机的笛卡尔坐标里'], a: 2, e: '直接用像点与目标像点之差。' },
      { q: '绕光轴大转角时，IBVS 的相机通常会怎样？', o: ['往后退开再回来', '保持高度只转动', '朝目标快速靠近', '立刻停止运动'], a: 0, e: '像点走直线需要图案先缩小。' },
      { q: '固定相机闭环追踪时，深度估计偏大主要影响什么？', o: ['最后停下的位置', '能否识别目标', '像素分辨率', '收敛快慢与稳定裕度'], a: 3, e: '停下条件与深度无关。' },
      { q: '单点给出几个图像方程？确定 6 自由度至少用几个点？', o: ['2 个方程，至少 3 个点', '3 个方程，至少 2 个点', '1 个方程，至少 6 个点', '6 个方程，至少 1 个点'], a: 0, e: '一点两个坐标，3 个点方程数够了，但可能有几个不同的解；实际用 4 个以上。' },
      { q: '目标在伸手途中移动，哪种控制能跟上？', o: ['出发时规划好的轨迹', '每步用新观测更新目标', '放大开环速度', '关闭视觉后走直线'], a: 1, e: '闭环每步重新测量。' }
    ],
    drills: [
      { q: '像点 \\((x,y)=(0.2,-0.1)\\)，深度 \\(Z=0.5\\) m。相机只沿光轴前进 \\(v_z=0.1\\) m/s。像点速度？', en: 'An image point at (x, y) = (0.2, −0.1) has depth Z = 0.5 m. The camera moves only along its optical axis with vz = 0.1 m/s. Find the image-point velocity.', s: ['第三列 \\((x/Z,\\ y/Z)=(0.4,\\,-0.2)\\)', '乘 \\(v_z\\)'], a: '\\((0.04,\\ -0.02)\\) s⁻¹' },
      { q: '单点 \\((x,y)=(0.1,0.1)\\)，\\(Z=2\\) m，只允许相机平移 \\(v_x,v_y\\)，目标 \\((0,0)\\)，\\(\\lambda=0.5\\)。求相机速度。', en: 'A single image point at (0.1, 0.1) with depth 2 m must reach (0, 0). Only camera translation in x and y is allowed and λ = 0.5. Find the camera velocity.', s: ['子矩阵 \\(\\mathrm{diag}(-0.5,-0.5)\\)', '\\(\\mathbf v=-\\lambda\\mathbf L^{-1}\\mathbf e=-0.5\\times(-2)(0.1,0.1)\\)'], a: '\\((0.1,\\ 0.1)\\) m/s' },
      { q: '固定相机闭环：周期 0.25 s，\\(\\lambda=3\\)。深度估计比 \\(r\\) 的收敛范围是什么？\\(r=1\\) 时每步误差乘多少？', en: 'A fixed-camera servo loop runs every 0.25 s with gain λ = 3. For which depth-estimate ratios r does it converge, and by what factor does the error shrink when r = 1?', s: ['每步因子 \\(1-T\\lambda r=1-0.75r\\)', '\\(\\lvert1-0.75r\\rvert<1\\)'], a: '\\(0<r<2.67\\)；\\(r=1\\) 时乘 0.25' }
    ],
    summary: [
      { t: '图像误差', d: '直接在画面上控制', f: '\\mathbf e=\\mathbf s-\\mathbf s^*' },
      { t: '图像雅可比', d: '平移列带 1/Z', f: '\\dot{\\mathbf s}=\\mathbf L\\begin{bmatrix}\\mathbf v\\\\\\boldsymbol\\omega\\end{bmatrix}' },
      { t: '控制律', d: '指数缩小误差', f: '\\mathbf v_c=-\\lambda\\mathbf L^{+}\\mathbf e' },
      { t: '闭环容错', d: '深度错只改快慢', f: '\\lvert1-T\\lambda r\\rvert<1' },
      { t: '任务串接', d: '走、看、伸、抓、端', f: '' }
    ],
    read: [
      { b: 'spong', s: '按索引查 visual servo / image Jacobian', t: '视觉伺服与图像雅可比' },
      { b: 'khatib', s: '按索引查 visual servoing', t: '图像与位置两类伺服' }
    ]
  });
})();
