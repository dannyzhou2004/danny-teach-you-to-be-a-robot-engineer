/* IN2106 第 8 章：把系统连起来——闭环、延迟、频率、状态机、安全、测试金字塔、成功率区间、对照实验 */
(function () {
  const { seg, clamp, fmt, range, rng } = LA, PI = Math.PI, L = window.LIB_in2106;
  const wilson = (k, n, z = 1.96) => { const p = k / n, c = (k + z * z / 2) / (n + z * z), h = z / (n + z * z) * Math.sqrt(n * p * (1 - p) + z * z / 4); return [Math.max(0, c - h), Math.min(1, c + h)]; };
  /* 状态机 */
  const ST = { idle: ['待机', 1.5, 5.1, 'gray'], go: ['行驶', 5, 5.1, 'green'], wait: ['等待', 8.5, 5.1, 'gold'], help: ['求助', 8.5, 2.4, 'purple'], chg: ['充电', 5, 2.4, 'blue'], stop: ['急停', 1.5, 2.4, 'red'] };
  const TR = { idle: { task: 'go' }, go: { obs: 'wait', done: 'idle', low: 'chg' }, wait: { free: 'go', to: 'help' }, help: { man: 'idle' }, chg: { full: 'idle' }, stop: { reset: 'idle' } };
  const EV = { task: '来任务', obs: '有障碍', free: '障碍走开', to: '等了 30 秒', man: '人来处理', done: '到达', low: '电量低', full: '充满', stop: '按急停', reset: '人工复位' };
  /* 角度差的三种写法 */
  const FN = { sub: ['return a - b', (a, b) => a - b], one: ['d = a - b\nif d > 180: d -= 360\nreturn d', (a, b) => { let d = a - b; if (d > 180) d -= 360; return d; }], ok: ['d = radians(a - b)\nreturn degrees(atan2(sin(d), cos(d)))', (a, b) => { const d = (a - b) * PI / 180; return Math.atan2(Math.sin(d), Math.cos(d)) * 180 / PI; }] };
  const TC = [[30, 10, 20, '普通情况'], [-170, 170, 20, '跨过 ±180'], [170, -170, -20, '反方向跨过'], [10, 740, -10, '累加了两圈']];
  const LAY = [['单元测试', .6, 5, 'teal'], ['集成测试', .5, 30, 'blue'], ['仿真测试', .5, 60, 'purple'], ['实机测试', .7, 300, 'orange']];

  RCI.chapter(8, {
    title: '把系统连起来', en: 'Integration, Safety and Testing',
    intro: { need: '第 5–7 章的节点、时间戳、传感器误差；会算 \\(d=\\frac{v^2}{2a}\\)。', goals: ['画出感知–规划–控制闭环，说明断掉任一环的后果', '算出总延迟和刹停距离，反推最高限速', '判断增益、延迟、频率的组合会不会振荡', '用状态机代替一堆开关变量', '写出能抓住边界错误的单元测试，安排四层测试', '给成功率配上置信区间，设计公平的对照实验'] },
    steps: [
      {
        sec: 'A 闭环', title: '感知、规划、控制：转成一个圈',
        why: ['前几章各做了一块，拼起来才是会动的机器人。', '知道每一环负责什么，出事时就知道先看哪。', '日常：走路时眼睛看、脑子想、腿迈步，一刻不停｜工业现场：自动驾驶的模块划分基本沿用这三段'],
        q: '各个模块都能单独跑了，拼起来是怎样一个圈？',
        body: '一个圈反复转：<b>感知</b>（障碍在哪、我在哪）→ <b>规划</b>（走哪条路）→ <b>控制</b>（现在给多少速度和转向）→ 车动了，世界变了 → 再感知。<br>点上面三个方块，断开其中一环：<ul><li>断感知：还按旧位置绕障碍，真障碍已经走开或撞上来</li><li>断规划：路线不再更新</li><li>断控制：命令照发，但不看偏差，轮子稍有不均就越走越歪</li></ul>',
        bodyS: '骑车去买菜：<b>眼睛看路、脑子选路、手扶车把</b>。闭上眼，你还照着刚才的印象骑；眼睛睁着但不改路线，有人走过来也不绕；手不扶把，车自己慢慢歪出去。<br>画面里的障碍一直在上下移动，也可以自己拖。点一点上面三个方块，看车怎么出事。',
        one: '三环一圈，断哪一环都会出事，出事的样子各不相同。', next: '圈转一圈要多久？慢一点会怎样？',
        drag: '点方块断开一环；拖动障碍',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { s.on = [1, 1, 1]; s.o = [5, 3]; s.dir = 1; s.cnt = [0, 0]; s.re = () => { s.p = [.8, 3.4, 0]; s.ob = s.o.slice(); s.path = [[9.2, 3.4]]; s.T = 0; s.np = 0; s.end = null; s.tr = []; }; s.re(); },
        tap(g, s, [x, y]) { if (y > 6.55) { const i = x < 3.4 ? 0 : x < 6.7 ? 1 : 2; s.on[i] = !s.on[i]; s.re(); } },
        draw(g, s, t, dt) {
          const GO = [9.2, 3.4], hit = () => Math.hypot(s.p[0] - s.o[0], s.p[1] - s.o[1]) < .85;
          L.tick(s, dt, .02, h => { s.T += h; if (s.end) { if (s.T > s.te + 1.5) s.re(); return; } if (!s.held) { s.o[1] += s.dir * .55 * h; if (s.o[1] > 4.9) s.dir = -1; if (s.o[1] < 2) s.dir = 1; } if (s.on[0]) s.ob = s.o.slice(); if (s.on[1] && s.T >= s.np) { s.np = s.T + .2; const [x, y] = s.p, dx = GO[0] - x, dy = GO[1] - y, D = Math.hypot(dx, dy), u = ((s.ob[0] - x) * dx + (s.ob[1] - y) * dy) / D, w = ((s.ob[0] - x) * -dy + (s.ob[1] - y) * dx) / D; s.path = u > -.2 && u < D && Math.abs(w) < 1.25 ? [[s.ob[0], clamp(s.ob[1] + (w > 0 ? -1.35 : 1.35), 1.4, 5.7)], GO] : [GO]; } if (s.path.length > 1 && (Math.hypot(s.path[0][0] - s.p[0], s.path[0][1] - s.p[1]) < .4 || s.p[0] > s.path[0][0])) s.path.shift(); const q = s.path[0], e = L.wrap(Math.atan2(q[1] - s.p[1], q[0] - s.p[0]) - s.p[2]), om = (s.on[2] ? clamp(4 * e, -2.2, 2.2) : 0) + .22; s.p = L.drive(s.p, 1.7, om, h); s.tr.push(s.p.slice(0, 2)); const [x, y] = s.p; if (hit()) { s.end = '撞上障碍'; s.cnt[1]++; } else if (Math.hypot(GO[0] - x, GO[1] - y) < .4) { s.end = '到达'; s.cnt[0]++; } else if (x > 9.7 || y < 1.2 || y > 5.9) { s.end = '跑偏出界'; s.cnt[1]++; } if (s.end) s.te = s.T; });
          ['感知', '规划', '控制'].forEach((n, i) => { const x = 1.75 + i * 3.25, on = s.on[i]; g.box(x, 7.15, 2.3, .95, n, { c: on ? 'green' : 'red', w: on ? 2.5 : 4, fs: 17, sub: on ? '工作中' : '断开', sc: on ? 'green' : 'red' }); if (i) g.arrow(x - 2.07, 7.15, x - 1.2, 7.15, { c: s.on[i - 1] ? 'mut' : 'red', w: 3 }); });
          g.rect(.2, 1.15, 9.6, 4.85, { c: 'line', w: 2, fill: 'panel', fa: .5, r: 10 }); g.path([[s.p[0], s.p[1]], ...s.path], { c: 'purple', w: 2.5, dash: true }); if (s.tr.length > 1) g.path(s.tr, { c: 'blue', w: 2, a: .5 }); if (!s.on[0]) { g.circle(s.ob[0], s.ob[1], .52, { c: 'orange', dash: true, w: 2 }); g.text(s.ob[0], s.ob[1], '以为在这', { fs: 12, c: 'orange' }); } g.circle(s.o[0], s.o[1], .52, { c: 'red', fill: 'red', fa: .35, w: 2.5 }); g.dot(GO[0], GO[1], { r: 11, c: 'green' }); g.text(GO[0] - .1, GO[1], '目标', { dy: 26, bold: 1, fs: 13, c: 'green' }); L.bot(g, s.p[0], s.p[1], s.p[2], { R: .32, c: s.end && s.end !== '到达' ? 'red' : 'blue' });
          g.text(5, .6, s.end || `到达 ${s.cnt[0]} 次，出事 ${s.cnt[1]} 次`, { bold: 1, fs: 18, c: !s.end ? 'mut' : s.end === '到达' ? 'green' : 'red' }); g.handle('o', s.o, { c: 'red', min: [3, 1.8], max: [7.5, 5.2], on: () => { s.held = 1; } });
        }
      },
      {
        sec: 'B 延迟', title: '延迟预算：看见之后，车还在往前冲',
        g: { q: '总延迟 0.25 秒，减速度 1 m/s²。车速从 1 m/s 提到 2 m/s，刹停距离变成几倍？', o: ['约 2.0 倍', '约 3.3 倍', '约 4.0 倍'], a: 1, why: '1 m/s：\\(0.25+0.5=0.75\\) m；2 m/s：\\(0.5+2=2.5\\) m。延迟那段变 2 倍，刹车那段变 4 倍，合起来约 3.3 倍。' },
        q: '圈转一圈要多久？慢一点会怎样？',
        body: '从障碍出现到车开始减速，要经过一串环节，时间加起来就是<b>总延迟</b> \\(\\tau\\)。这段时间车还在按原速走，然后才刹车：\\[d=v\\,\\tau+\\frac{v^2}{2a}\\]还有一笔隐藏的账：相机 10 Hz 时，障碍可能刚好在拍完之后出现，最坏要<b>再等一个周期</b>（0.1 s）。做一张<b>延迟预算表</b>，每个环节一行，超了就知道该砍哪一行。拖动滑块，让车在障碍前停下。',
        bodyS: '开车时前面有人冲出来：眼睛看到、脑子反应、脚踩刹车，这一秒里<b>车还在全速往前</b>，然后才开始减速。喝了酒反应慢，多冲出去的就是那一段。<br>画面上面的彩条是"反应"的几个环节，下面橙色是反应时冲出去的，红色是真正刹车的。',
        one: '刹停距离 = 延迟冲出去的 + 刹车滑出去的。', next: '延迟除了多冲一段，对控制本身有什么影响？',
        ex: { q: '相机等待 100 ms、检测 80 ms、规划 30 ms、执行 40 ms。\\(v=1.2\\) m/s，\\(a=1.5\\) m/s²。最坏要多远才停住？', s: ['\\(\\tau=0.10+0.08+0.03+0.04=0.25\\) s', '\\(1.2\\times0.25=0.30\\) m', '\\(1.44/3=0.48\\) m'], a: '0.78 m。看得见的距离必须比这更远' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'v', label: '车速 v', min: .2, max: 2.5, step: .1, val: 1.6, unit: ' m/s' }, { k: 'd', label: '检测耗时', min: 10, max: 500, step: 10, val: 200, unit: ' ms' }, { k: 'a', label: '减速度 a', min: .5, max: 3, step: .1, val: 1.5, unit: ' m/s²' }],
        draw(g, s, t) {
          const B = [['等下一帧', 100, 'blue'], ['检测', s.d, 'purple'], ['规划', 30, 'teal'], ['执行', 40, 'gray']], tau = LA.sum(B.map(b => b[1])) / 1000, d1 = s.v * tau, d2 = s.v * s.v / 2 / s.a, sc = 3.2, X = m => 1 + m * sc, D = 2.2; g.text(.4, 7.5, '最坏延迟', { align: 'left', bold: 1, fs: 15 }); let x = .4; B.forEach(([n, ms, c]) => { const w = ms / 1000 * 13.4; g.rect(x, 6.1, w, .85, { fill: c, fa: .55, c, w: 1.5, r: 4 }); if (w > 1.05) g.text(x + w / 2, 6.52, n, { fs: 13, bold: 1, bg: false }); else g.text(x + w / 2, 5.78, n, { fs: 12, c: 'mut', dy: n === '执行' ? 14 : 0 }); x += w; }); if (!s.locked) g.text(9.6, 7.5, `共 ${fmt(tau * 1000, 0)} ms`, { align: 'right', bold: 1, fs: 17, c: tau > .3 ? 'red' : 'green' });
          const tot = tau + s.v / s.a, T = (t % (tot * 1.6 + 2)) / 1.6, p = s.locked ? 0 : T < tau ? s.v * T : (u => d1 + s.v * u - .5 * s.a * u * u)(Math.min(T - tau, s.v / s.a)), y = 2.6, hit = p > D - .001, px = X(Math.min(p, D)); g.line(.2, y - .5, 9.8, y - .5, { c: 'mut', w: 2.5 }); g.circle(X(D) + .42, y + .05, .36, { fill: 'red', fa: .5, c: 'red' }); g.text(X(D) + .42, y + .85, '障碍', { bold: 1, c: 'red', fs: 14 }); if (!s.locked) { g.rect(1, y - .95, Math.min(p, d1) * sc, .3, { fill: 'orange', fa: .8, c: null }); if (p > d1) g.rect(X(d1), y - .95, (Math.min(p, 2.7) - d1) * sc, .3, { fill: 'red', fa: .8, c: null }); } g.line(1, y - .5, 1, y + 1.5, { c: 'line', dash: true }); g.text(1, y + 1.75, '障碍在这一刻出现', { fs: 13, c: 'mut', align: 'left', dx: -20 }); L.bot(g, px - .2, y, 0, { R: .42, c: hit && !s.locked ? 'red' : 'blue' });
          if (!s.locked) { g.text(3, 1.15, `反应冲出 ${fmt(d1, 2)} m`, { bold: 1, c: 'orange', fs: 15 }); g.text(7, 1.15, `刹车滑出 ${fmt(d2, 2)} m`, { bold: 1, c: 'red', fs: 15 }); g.text(5, .5, `共 ${fmt(d1 + d2, 2)} m，障碍在 ${D} m 外：${d1 + d2 < D ? '停得住' : '撞上'}`, { bold: 1, fs: 18, c: d1 + d2 < D ? 'green' : 'red' }); }
        }
      },
      {
        sec: 'B 延迟', title: '延迟变大，控制会怎样',
        g: { q: '一个转向控制器增益为 4，一直很平稳。换了个更准但慢的检测网络，延迟从 0.1 s 变 0.4 s，增益不动。车会？', o: ['更准，因为检测更准', '反应慢一点，但照样平稳', '左右摆，越摆越大'], a: 2, why: '控制器看到的是 0.4 秒前的偏差，等它纠正时，车早已过了头，于是又往回猛打。增益乘延迟等于 1.6，超过了界限。' },
        q: '延迟对控制本身有什么影响？',
        body: '车头偏差 \\(e\\)，控制 \\(\\omega=-K\\,e\\)，但用的是 \\(\\tau\\) 秒前的偏差：\\[\\dot e(t)=-K\\,e(t-\\tau)\\]理论结果只看乘积 \\(K\\tau\\)：<ul><li>\\(K\\tau < 0.37\\)：平稳靠近，不过头</li><li>到 \\(1.57\\)（即 \\(\\pi/2\\)）之前：来回摆，但会停</li><li>超过 \\(1.57\\)：越摆越大</li></ul>所以延迟翻倍，增益就得减半。画面里真的在解这个方程，拖动两个滑块找界限。',
        bodyS: '酒店淋浴：拧热一点，<b>要等几秒水才热</b>。你嫌慢又拧一把，突然烫得跳起来；猛拧回去，又冻得发抖。水管越长、你手越急，就越来回折腾。<br>滑块一个是手有多急，一个是水管有多长。拖到两个都大，看车头怎么甩。手慢一点，就又稳了。',
        one: '增益 × 延迟要小：低于 0.37 不过头，高于 1.57 就发散。', next: '算得不够勤，和延迟是一回事吗？',
        ex: { q: '总延迟 0.2 s。增益最多多大才不发散？想要不过头呢？', s: ['\\(K < 1.57/0.2=7.85\\)', '\\(K < 0.37/0.2=1.85\\)'], a: '发散界限约 7.9；想平稳就取 1.8 左右' },
        note: '界限 1/e ≈ 0.37 和 π/2 只对这个最简单的一阶模型成立。真车还有惯性，要留更多余量。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'K', label: '增益 K', min: .5, max: 8, step: .1, val: 4 }, { k: 'd', label: '延迟 τ', min: 0, max: .6, step: .02, val: .4, unit: ' s' }],
        draw(g, s, t) {
          const h = .01, N = 700, n = Math.round(s.d / h), e = [1]; for (let i = 0; i < N; i++) e.push(clamp(e[i] - s.K * (i < n ? 0 : e[i - n]) * h, -9, 9)); const T = s.locked ? 0 : (t % 8.5), k = Math.min(N, Math.floor(T / h)), kt = s.K * s.d, c = kt < .37 ? 'green' : kt < 1.57 ? 'gold' : 'red', a = PI / 2 - e[k] * .7;
          g.arrow(1.9, 4.2, 1.9, 7, { c: 'green', w: 3 }); g.text(1.9, 7.3, '目标方向', { c: 'green', bold: 1, fs: 14 }); g.arrow(1.9, 4.2, 1.9 + 2 * Math.cos(a), 4.2 + 2 * Math.sin(a), { c: 'blue', w: 3 }); L.bot(g, 1.9, 4.2, a, { R: .6, c: s.locked ? 'blue' : c === 'red' ? 'red' : 'blue' }); if (n && !s.locked) { const b = PI / 2 - e[Math.max(0, k - n)] * .7; g.line(1.9, 4.2, 1.9 + 1.8 * Math.cos(b), 4.2 + 1.8 * Math.sin(b), { c: 'orange', dash: true, w: 2.5 }); g.text(1.9, 2.75, '橙虚线：控制器以为的方向', { c: 'orange', fs: 13 }); }
          const X = u => 4.6 + u / 7 * 5.1, Y = v => 4.6 + clamp(v, -2.1, 2.1) * 1.25; g.line(4.6, 4.6, 9.8, 4.6, { c: 'green', w: 2 }); g.line(4.6, 1.95, 4.6, 7.25, { c: 'mut', w: 1.5 }); g.text(4.6, 7.55, '偏差 e', { fs: 13, c: 'mut' }); [0, 2, 4, 6].forEach(u => g.text(X(u), 1.7, u + ' s', { fs: 12, c: 'mut' })); if (!s.locked) { g.path(e.slice(0, k + 1).map((v, i) => [X(i * h), Y(v)]), { c, w: 3.5 }); const x0 = .9, W = 8.2, P = v => x0 + Math.min(v, 2.4) / 2.4 * W; [[0, .37, 'green'], [.37, 1.57, 'gold'], [1.57, 2.4, 'red']].forEach(([p, q, z]) => g.rect(P(p), .95, P(q) - P(p), .3, { fill: z, fa: .55, c: null })); g.dot(P(kt), 1.1, { r: 9, c: 'ink' }); g.text(5, .45, `K·τ = ${fmt(kt, 2)}：${kt < .37 ? '平稳靠近' : kt < 1.57 ? '来回摆，最后停下' : '发散'}`, { bold: 1, fs: 18, c }); }
        }
      },
      {
        sec: 'B 延迟', title: '控制频率：多久修正一次才够',
        q: '算得不够勤，会怎样？',
        body: '控制器每 \\(T\\) 秒才更新一次，中间命令保持不变。一个周期后偏差变成 \\[e_{k+1}=(1-K\\,T)\\,e_k\\]<ul><li>\\(KT < 1\\)：每次缩小一截，平稳</li><li>\\(1 < KT < 2\\)：每次冲过头，正负交替，但还收敛</li><li>\\(KT > 2\\)：越修越大</li></ul>所以增益越大，频率就要越高。经验做法是让 \\(KT\\) 不超过 0.1–0.2。底盘速度控制常用 50 Hz 以上，规划 5–10 Hz 就够。',
        bodyS: '用脚量着往一面墙走，<b>隔一会儿睁一次眼</b>看还差多远。睁得勤，步子慢慢变小，刚好停住；睁得少又迈得大，一睁眼已经撞过去了，再退回来又退多了。<br>画面里圆点是睁眼的时刻，两次之间车速不变，偏差就沿直线变化，连成一条折线。把频率调低，看圆点从一边跳到另一边。',
        one: 'K·T 小于 1 平稳，大于 2 发散；增益大，频率要高。', next: '快慢都对了。任务有好几个阶段，怎么管？',
        ex: { q: '\\(K=4\\)，10 Hz，初始偏差 1。前三次更新后偏差是多少？2 Hz 呢？', s: ['10 Hz：\\(1-0.4=0.6\\)，依次 0.6、0.36、0.216', '2 Hz：\\(1-2=-1\\)，依次 −1、1、−1'], a: '10 Hz 平稳缩小；2 Hz 正好在边缘，永远来回摆' },
        mis: '频率越高越好——高到计算来不及，回调就会排队（第 5 章），反而多出延迟。先量一次循环要多久。',
        scene: '2d', view: { x: [-.45, 6.3], y: [-2.75, 2.75], free: true },
        knobs: [{ k: 'K', label: '增益 K', min: .5, max: 8, step: .5, val: 4 }, { k: 'f', label: '控制频率', min: 1, max: 30, step: 1, val: 3, unit: ' Hz' }],
        draw(g, s, t) {
          const T = 1 / s.f, q = 1 - s.K * T, n = Math.floor(6 / T), now = (t * .9) % 7.5, P = range(n + 1, k => [k * T, clamp(Math.pow(q, k), -50, 50)]), kt = s.K * T, c = kt <= 1 ? 'green' : kt < 2 ? 'gold' : 'red', V = P.filter(p => p[0] <= now); g.axes({ at: [0, 0], xt: [1, 2, 3, 4, 5, 6], yt: [-2, -1, 1, 2], yl: '偏差' }); g.text(5.8, -.42, '时间（s）', { c: 'mut', fs: 13 }); g.plot(x => Math.exp(-s.K * x), 0, 6, { c: 'gray', w: 2.5 }); g.text(2.6, 1.75, '灰线：连续控制', { c: 'mut', fs: 13 });
          g.clip(() => { g.path(V, { c, w: 3.5 }); V.forEach(p => { if (Math.abs(p[1]) < 2.6) g.dot(p[0], p[1], { r: s.f > 15 ? 3.5 : 6, c }); }); }); g.text(g.narrow ? 3.45 : 3.1, 2.5, `K·T = ${fmt(kt, 2)}，每次乘 ${fmt(q, 2)}：${kt <= 1 ? '平稳' : kt < 2 ? '过头但收敛' : Math.abs(kt - 2) < .001 ? '永远来回摆' : '发散'}`, { bold: 1, fs: 18, c, max: g.narrow ? 5.3 * g.ux : 0 }); g.text(3.1, -2.45, `第 1、2、3 次修正后：${[1, 2, 3].map(k => fmt(Math.pow(q, k), 3)).join('　')}`, { fs: 14.5, c: 'mut' });
        }
      },
      {
        sec: 'C 状态与安全', title: '状态机：任何时刻只处在一个状态',
        why: ['控制层管"怎么走"，还要有人管"现在该干什么"。', '把状态画出来，能一眼看出漏了哪种情况。', '日常：自动售货机，没投币时按按钮没反应｜工业现场：PLC、行为树、ROS 2 的生命周期节点都是同一思路'],
        q: '任务有好几个阶段，怎么管才不乱？',
        body: '新手常用一堆开关变量：<code>is_moving</code>、<code>is_waiting</code>、<code>is_charging</code>……4 个开关就有 \\(2^4=16\\) 种组合，大部分毫无意义，却都可能出现。<br><b>状态机</b>规定：任何时刻只在<b>一个</b>状态，只有列出来的<b>事件</b>能引起切换，别的事件一律忽略。按事件按钮走一走。特别看两条："急停"从任何状态都能进入；离开急停<b>必须人工复位</b>，不能自己恢复。',
        bodyS: '红绿灯永远只亮一种颜色，而且<b>绿之后只能是黄</b>。要是用三个独立开关来控制，就可能三盏一起亮。<br>画面里亮着的圈是机器人此刻的状态，箭头是允许走的路。随便按事件：不在箭头上的，它不理你。试试在"充电"时说"到达"。',
        one: '一次一个状态，只认列出的事件，急停随处可进、人工才出。', next: '急停按钮按下去，到底该切断什么？',
        ex: { q: '三个开关：移动中、等待中、急停中。一共有几种组合？其中"同时移动又急停"这类矛盾的组合占几种？（合法的只有：全关、只开其中一个）', s: ['\\(2^3=8\\) 种', '合法：全关 1 种 + 只开一个 3 种 = 4 种', '矛盾：\\(8-4=4\\) 种'], a: '8 种里有 4 种是矛盾的；开关越多，比例越高' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [L.cmds('e1', '事件', ['task', 'obs', 'free', 'to', 'man'].map(k => [EV[k], s => s.fire(k)])), L.cmds('e2', '更多', ['done', 'low', 'full', 'stop', 'reset'].map(k => [EV[k], s => s.fire(k)]))],
        init(s) { s.st = 'idle'; s.log = '开机，待机'; s.ok = 1; s.last = null; s.tt = 0; s.fire = k => { s.man = 1; const to = k === 'stop' ? 'stop' : TR[s.st][k]; if (to) { s.last = [s.st, to]; s.log = `${ST[s.st][0]}　收到"${EV[k]}"　→　${ST[to][0]}`; s.st = to; s.ok = 1; s.tt = 0; } else { s.log = `"${ST[s.st][0]}"状态不认"${EV[k]}"，忽略`; s.ok = 0; } }; },
        draw(g, s, t, dt) {
          s.tt += dt || 0; if (!s.man && !s.locked) { const D = ['task', 'obs', 'free', 'done'], i = Math.floor(t / 1.6); if (i > 0 && i <= 4 && s.di !== i) { s.di = i; s.fire(D[i - 1]); s.man = 0; } }
          const E = [['idle', 'go', '来任务', .32], ['go', 'idle', '到达', .32], ['go', 'wait', '有障碍', .32], ['wait', 'go', '障碍走开', .32], ['wait', 'help', '等了 30 秒', 0], ['go', 'chg', '电量低', 0], ['chg', 'idle', '充满', 0], ['stop', 'idle', '人工复位', 0], ['help', 'idle', '人来处理', 0]]; E.forEach(([a, b, n, cv]) => { const [, x1, y1] = ST[a], [, x2, y2] = ST[b], on = s.last && s.last[0] === a && s.last[1] === b; const dx = x2 - x1, dy = y2 - y1, D = Math.hypot(dx, dy), ox = -dy / D * cv, oy = dx / D * cv, r = .85, k = on ? seg(s.tt, 0, .5) : 0; g.arrow(x1 + dx / D * r + ox, y1 + dy / D * r + oy, x2 - dx / D * r + ox, y2 - dy / D * r + oy, { c: on ? 'orange' : 'line', w: on ? 5 : 2.5 }); const fr = n === '人来处理' ? .3 : .5; g.text(x1 + dx * fr + ox * 2.1, y1 + dy * fr + oy * 2.1, n, { fs: 13, c: on ? 'orange' : 'mut', bold: on }); });
          g.path([[4.85, 1.15], [1.5, 1.15]], { c: 'red', w: 2, dash: true }); g.arrow(1.5, 1.15, 1.5, 1.6, { c: 'red', w: 2.5 }); g.text(4.95, 1.15, '任何状态 + 按急停', { align: 'left', c: 'red', bold: 1, fs: 14 }); Object.keys(ST).forEach(k => { const [n, x, y, c] = ST[k], on = k === s.st; g.circle(x, y, .78, { fill: on ? c : 'panel', fa: 1, c, w: on ? 6 : 2.5 }); g.text(x, y, n, { bold: 1, fs: 17, c: on ? 'white' : c, bg: false }); });
          g.text(5, 7.2, `现在：${ST[s.st][0]}`, { bold: 1, fs: 20, c: ST[s.st][3] === 'gray' ? 'ink' : ST[s.st][3] }); g.text(5, .5, s.log, { bold: 1, fs: 16, c: s.ok ? 'green' : 'red' });
        }
      },
      {
        sec: 'C 状态与安全', title: '安全：断网了，车该怎么办',
        g: { q: '你用笔记本遥控小车，WiFi 突然断了。底盘没有任何保护措施，车会？', o: ['立刻自动停在原地不动', '按最后一条命令继续走', '逐渐减速直到完全停下'], a: 1, why: '底盘收到的最后一条是"前进"，没有新命令来改它，就一直前进。这是实验室里最常见的事故之一。' },
        q: '按下急停、断网、程序崩了，车分别该怎么办？',
        body: '安全要<b>分层</b>，越靠底层越简单、越可靠：<ul><li><b>急停</b>：硬件直接切断电机供电，不经过任何软件</li><li><b>看门狗</b>：底盘超过 \\(T_w\\) 没收到新命令，自己把速度设为零</li><li><b>限速</b>：刹停距离不能超过看得见的距离 \\(R\\)，由 \\(v\\tau+\\frac{v^2}{2a}\\le R\\) 反推最高车速</li></ul>画面里车开到一半断网。先关掉看门狗看后果，再打开，调超时时间。第一次上电时把车架空，并有一人手放在急停上。',
        bodyS: '火车司机脚下有个踏板，<b>要一直踩着</b>。万一他晕倒，脚一松，车就自动刹住。看门狗也是这样：不是等坏消息，而是"好消息一停就刹车"。<br>画面里绿点是一条条遥控命令。断网后绿点没了。看有踏板和没踏板的车，各自跑到哪里。',
        one: '硬件急停兜底，看门狗管断联，限速保证刹得住。', next: '安全措施也是代码，怎么知道它真的管用？',
        ex: { q: '激光只看得清 1 m 内的矮障碍，总延迟 0.3 s，减速度 1 m/s²。最高车速多少？', s: ['\\(0.3v+0.5v^2\\le1\\)', '\\(v\\le-0.3+\\sqrt{0.09+2}=1.146\\)'], a: '约 1.1 m/s，实际再打个折，取 0.8' },
        mis: '键盘上设个"空格 = 停"就算有急停了——断网时它发不出去，程序卡死时它没人处理。真正的急停不依赖软件。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'wd', label: '看门狗', opts: [[0, '关'], [1, '开']], val: 0 }, { k: 'tw', label: '超时 T_w', min: .1, max: 1.5, step: .1, val: .5, unit: ' s' }, { k: 'v', label: '车速', min: .3, max: 1.8, step: .1, val: 1, unit: ' m/s' }],
        draw(g, s, t) {
          const sc = 2, x0 = .9, xc = 3.4, W = 9, a = 1.5, t1 = (xc - x0) / sc / s.v, stopD = s.v * s.tw + s.v * s.v / 2 / a, tEnd = s.wd ? t1 + s.tw + s.v / a : t1 + (W - xc) / sc / s.v, T = s.locked ? 0 : t % (tEnd + 1.8); let x; if (T < t1 || !s.wd) x = x0 + s.v * T * sc; else { const u = T - t1; x = xc + sc * (u < s.tw ? s.v * u : s.v * s.tw + (w => s.v * w - .5 * a * w * w)(Math.min(u - s.tw, s.v / a))); } const hit = x >= W - .4; x = Math.min(x, W - .4); const cut = T >= t1 && !s.locked;
          g.box(1.5, 6.7, 2.2, 1.1, '遥控笔记本', { c: 'blue', w: 2.5, fs: 15 }); g.line(2.7, 6.7, 9, 6.7, { c: cut ? 'red' : 'line', w: 2, dash: cut }); if (!cut) range(8).forEach(i => { const u = ((s.locked ? 0 : t) * 1.2 + i / 8) % 1; g.dot(2.7 + u * 6.2, 6.7, { r: 5, c: 'green' }); }); else { g.cross(5.6, 6.7, { c: 'red', r: 14, w: 6 }); g.text(5.6, 5.95, 'WiFi 断了，没有新命令', { bold: 1, c: 'red', fs: 14 }); } g.text(9.3, 7.3, '底盘', { bold: 1, fs: 14, c: 'mut' });
          g.line(.2, 2.6, 9.8, 2.6, { c: 'mut', w: 3 }); g.rect(W, 2.6, .35, 1.7, { fill: 'red', fa: .6, c: 'red' }); g.line(xc, 2.6, xc, 4.6, { c: 'red', dash: true, w: 2 }); g.text(xc, 4.85, '断网位置', { c: 'red', fs: 13 }); L.bot(g, x, 3.05, 0, { R: .42, c: hit ? 'red' : 'blue' }); const st = !cut ? '命令正常' : !s.wd ? (hit ? '撞墙' : '还在执行最后一条命令') : T - t1 < s.tw ? `看门狗计时 ${fmt(T - t1, 1)} s` : hit ? '撞墙' : T - t1 < s.tw + s.v / a ? '超时，自动刹车' : '已安全停住'; g.text(5, 1.7, s.locked ? '先猜一猜' : st, { bold: 1, fs: 20, c: s.locked ? 'mut' : hit || (cut && !s.wd) ? 'red' : cut ? 'orange' : 'green' }); if (!s.locked) g.text(5, .85, s.wd ? `断网后走了 v·T_w + v²/(2a) = ${fmt(stopD, 2)} m；离墙有 2.6 m` : '没有看门狗：一直开到撞上为止', { fs: 15, bold: 1, c: s.wd && stopD < 2.6 ? 'green' : 'red' });
        }
      },
      {
        sec: 'D 测试', title: '单元测试：专挑边界下手',
        g: { q: '车头朝 170°，目标 −170°（其实只差 20°）。代码写成"目标 − 当前"，车会怎么转？', o: ['左转 20°，很快对准目标', '右转 340°，绕一大圈', '原地不动，完全不转'], a: 1, why: '\\(-170-170=-340\\)，负号表示往右转，多绕了一整圈。平时朝前开都没事，只在正后方附近才犯病。' },
        q: '怎么知道一小段代码真的对？',
        body: '<b>单元测试</b>：只测一个函数，给定输入，对照预期输出，毫秒级跑完，每次提交自动跑（第 4 章的 CI）。关键是选<b>边界</b>：跨过 ±180°、零、空列表、超出范围。<br><code>def test_wrap(): assert angle_diff(-170, 170) == approx(20)</code><br>画面里四个用例真的在执行三种写法。切换看哪种全绿，左边的车按这段代码转向。前两种"平时能用"，恰恰是测试该抓住的。',
        bodyS: '验一把新锁，不会只试一次正常开门。会试<b>钥匙插反、没插到底、用别的钥匙</b>。毛病都藏在这些边边角角。<br>画面里右边是四道考题，专挑刁钻的。换三种写法，看谁全对。左边的车会照着这段代码转，错的那种会绕远路。',
        one: '单测专测边界：跨 ±180°、零、空、超范围。', next: '每个函数都对了，连起来还会错吗？',
        mis: '测试通过就说明没有错——只说明你想到的情况没错。每修一个 bug，就把它写成一条新用例，防止它回来。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'f', label: '写法', opts: [['sub', '直接相减'], ['one', '只处理大于 180'], ['ok', 'atan2 归一']], val: 'sub' }, { k: 'tg', label: '目标方向', min: -180, max: 180, step: 10, val: -170, unit: '°' }, { k: 'cu', label: '车头起始方向', min: -180, max: 180, step: 10, val: 170, unit: '°' }],
        draw(g, s, t) {
          const F = FN[s.f], d = F[1](s.tg, s.cu), D = FN.ok[1](s.tg, s.cu), T = s.locked ? 0 : (t % 5), k = Math.min(1, T * 110 / Math.max(1, Math.abs(d))), a = (s.cu + d * k) * PI / 180, X = 2.1, Y = 4.6, bad = Math.abs(d) > Math.abs(D) + 1; g.circle(X, Y, 1.55, { c: 'line', w: 1.5 }); [[0, '0°'], [90, '90°'], [180, '±180°'], [-90, '−90°']].forEach(([q, n]) => g.text(X + 1.92 * Math.cos(q * PI / 180) * (q === 180 ? .72 : 1), Y + 1.85 * Math.sin(q * PI / 180) + (q === 180 ? .35 : 0), n, { fs: 12, c: 'mut' })); const tg = s.tg * PI / 180; g.arrow(X, Y, X + 1.5 * Math.cos(tg), Y + 1.5 * Math.sin(tg), { c: 'green', w: 4 }); if (Math.abs(d * k) > 2) g.arc(X, Y, 1.05, s.cu * PI / 180, a, { c: bad ? 'red' : 'orange', w: 5, head: 1 }); L.bot(g, X, Y, a, { R: .5, c: 'blue' }); if (!s.locked) g.text(X, 1.9, `算出要转 ${fmt(d, 0)}°`, { bold: 1, fs: 16, c: bad ? 'red' : 'green' }); g.text(X, 1.3, '绿箭头 = 目标', { c: 'green', fs: 13 });
          if (s.locked) return; L.term(g, 4.3, 7.8, 5.55, 2.1, 'angle_diff(a, b)', F[0].split('\n'), { fs: 13.5 }); let n = 0; TC.forEach(([a1, b1, w, nm], i) => { const r = F[1](a1, b1), ok = Math.abs(r - w) < 1e-6, y = 5.1 - i * .88; if (ok) n++; g.rect(4.3, y - .38, 5.55, .78, { fill: ok ? 'green' : 'red', fa: .1, c: ok ? 'green' : 'red', w: 2, r: 8 }); const two = g.narrow ? .19 : 0; /* 小屏分两行写，免得挤在一起 */ g.text(4.5, y + two, `(${a1}, ${b1})`, { align: 'left', mono: 1, fs: 13, bg: false }); g.text(g.narrow ? 9.7 : 6.35, y + two, nm, { align: g.narrow ? 'right' : 'left', fs: 12.5, c: 'mut', bg: false }); g.text(9.7, y - two, ok ? '通过' : `得 ${fmt(r, 0)}，应为 ${w}`, { align: 'right', bold: 1, fs: 13, c: ok ? 'green' : 'red', bg: false }); }); g.text(7.1, 1.3, `${n} 通过，${4 - n} 失败`, { bold: 1, fs: 18, c: n === 4 ? 'green' : 'red' });
        }
      },
      {
        sec: 'D 测试', title: '测试金字塔：四道筛子',
        q: '每个函数都对了，连起来还会错吗？',
        body: '会。单位对不上、话题名不一致、时间戳用错，都发生在<b>模块之间</b>。所以要四层，越往后越慢、越贵：<ul><li><b>单元测试</b>：一个函数，毫秒</li><li><b>集成测试</b>：几个节点一起跑，喂录好的数据，秒到分钟</li><li><b>仿真测试</b>：整个系统，分钟</li><li><b>实机测试</b>：真车真场地，要人看着</li></ul>画面里 100 个小错误往下掉，每层各拦下一部分。点某一层把它拆掉，看漏到演示现场的有几个，总花费怎么变。',
        bodyS: '洗米：先用<b>大孔筛</b>筛掉石子，再用细筛，最后手工挑。要是直接手工挑，累死也挑不完，还会漏。前面的筛子越便宜，越该先用。<br>画面里的小点是代码里的毛病。每层网拦下一些。点一下某层把网撤掉，看谁掉到最下面的"演示现场"。',
        one: '便宜的测试多做、先做；漏过的错误越往后越贵。', next: '测试全过了，"成功率 80%"这个数能信多少？',
        ex: { q: '四层分别能拦下 60%、50%、50%、70%。一个错误漏过全部四层的概率？没有单元测试呢？', s: ['\\(0.4\\times0.5\\times0.5\\times0.3=0.03\\)', '去掉第一层：\\(0.5\\times0.5\\times0.3=0.075\\)'], a: '3% 和 7.5%：少一层便宜的测试，漏网的多 2.5 倍' },
        note: '拦截比例和每个错误的处理时间是设定的示意值，且假设各层互不相关。',
        drag: '点一层，拆掉或装回',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { s.on = [1, 1, 1, 1]; const r = rng(31); s.B = range(100, () => ({ x: 1.95 + r() * 4.6, u: range(4, () => r()), j: r() })); },
        tap(g, s, [x, y]) { const i = Math.floor((6.95 - y) / 1.32); if (i >= 0 && i < 4) { s.on[i] = !s.on[i]; } },
        draw(g, s, t) {
          const Y = i => 6.2 - i * 1.32, C = [0, 0, 0, 0, 0]; let cost = 0; g.text(4.2, 7.55, '100 个错误', { bold: 1, fs: 15, c: 'red' }); LAY.forEach(([n, p, m, c], i) => { const on = s.on[i]; g.rect(1.75, Y(i) - .16, 5, .26, { fill: on ? c : 'panel', fa: on ? .55 : .3, c: on ? c : 'line', w: 2, r: 3 }); g.text(.1, Y(i), n, { align: 'left', bold: on, fs: 14, c: on ? c : 'mut' }); }); g.rect(1.75, .72, 5, .32, { fill: 'red', fa: .25, c: 'red', w: 2, r: 3 }); g.text(.1, .88, '演示现场', { align: 'left', bold: 1, fs: 14, c: 'red' });
          s.B.forEach((b, k) => { let L0 = 4; for (let i = 0; i < 4; i++) if (s.on[i] && b.u[i] < LAY[i][1]) { L0 = i; break; } C[L0]++; const ye = L0 < 4 ? Y(L0) + .22 + b.j * .5 : 1.12 + b.j * .5, y = Math.max(ye, 7.3 - Math.max(0, (t - k * .025)) * 3.6); if (t > k * .025) g.dot(b.x, y, { r: 4, c: L0 === 4 ? 'red' : y <= ye ? LAY[L0][3] : 'gray' }); }); const done = t > 4.4; LAY.forEach(([n, p, m, c], i) => { cost += C[i] * m; g.text(7, Y(i), s.on[i] ? `拦下 ${done ? C[i] : '…'}，每个 ${m < 60 ? m + ' 分钟' : m / 60 + ' 小时'}` : '已拆掉', { align: 'left', fs: 13.5, c: s.on[i] ? c : 'mut', bold: 1 }); }); g.text(7, .88, `漏网 ${done ? C[4] : '…'} 个`, { align: 'left', bold: 1, fs: 17, c: 'red' }); if (done) g.text(5, .25, `修这些错误共花 ${fmt(cost / 60, 0)} 小时`, { bold: 1, fs: 15, c: 'mut' });
        }
      },
      {
        sec: 'E 实验', title: '10 次成功 8 次：这个数有多准',
        g: { q: '试了 10 次，成功 8 次。真实成功率有可能只有 55% 吗？', o: ['不可能，实测就是 80%', '可能，而且并不稀奇', '只有机器中途坏了才可能'], a: 1, why: '真实成功率 55% 时，10 次里碰巧成功 8 次以上的机会约有 10%。试验次数太少，运气的影响很大。' },
        q: '"成功率 80%"这个数能信多少？',
        body: '把试验当成掷一枚不均匀的硬币，次数少，结果就飘。报告时要带<b>95% 置信区间</b>：重复做很多次这样的实验，约 95% 的区间会包住真值。<br>粗略估计，区间左右各约 \\(1/\\sqrt{n}\\)：10 次是 ±32%，100 次是 ±10%。更准的 Wilson 公式给出 8/10 → [49%, 94%]。<br>画面里每一行是一组完整的实验，竖线是真值。增大 \\(n\\)，看区间变窄；数一数红色的（没包住真值的）有几条。',
        bodyS: '朋友投篮，10 个进 8 个，就说自己命中率八成？<b>再投 10 个，可能只进 5 个</b>。投 100 个还进 80，才比较可信。<br>画面里每一行，是同一个人的一轮投篮。看每轮的圆点跳来跳去，横杠是"真实水平可能在的范围"。投得越多，横杠越短。',
        one: '次数写清楚，区间带上；半宽约 1/√n。', next: '两种方法相差不大，怎么比才公平？',
        ex: { q: '想把成功率的误差控制在 ±10% 以内，大约要试几次？±5% 呢？', s: ['\\(1/\\sqrt n=0.1\\)，\\(n=100\\)', '\\(1/\\sqrt n=0.05\\)，\\(n=400\\)'], a: '约 100 次；约 400 次。精度翻倍，次数要四倍' },
        mis: '"10 次全成功，所以成功率 100%"——Wilson 区间是 [72%, 100%]，真实可能只有八成。',
        note: '\\(1/\\sqrt n\\) 是成功率约 50% 时的上限，成功率很高或很低时区间会窄一些。',
        scene: '2d', view: { x: [-.02, 1.04], y: [-.6, 11.2], free: true },
        knobs: [{ k: 'n', label: '每组试验次数 n', min: 5, max: 200, step: 5, val: 10 }, { k: 'p', label: '真实成功率', min: .3, max: .98, step: .01, val: .7, fmt: v => Math.round(v * 100) + '%' }, { type: 'button', label: '重做一批实验', on: s => { s.sd++; } }],
        init(s) { s.sd = 1; },
        draw(g, s, t) {
          const r = rng(1000 + s.sd * 37), M = 40, K = range(M, () => { let k = 0; range(s.n).forEach(() => { if (r() < s.p) k++; }); return k; }), n = s.locked ? 0 : Math.min(M, Math.floor(t * 9)); let miss = 0; g.line(0, 0, 1, 0, { c: 'mut', w: 1.5 }); [0, .2, .4, .6, .8, 1].forEach(x => { g.text(x, 0, Math.round(x * 100) + '%', { dy: 14, fs: 12, c: 'mut' }); g.line(x, 0, x, 10.2, { c: 'line', w: 1 }); });
          K.slice(0, n).forEach((k, i) => { const [a, b] = wilson(k, s.n), ok = a <= s.p && s.p <= b, y = 10 - i * .25; if (!ok) miss++; g.line(a, y, b, y, { c: ok ? 'blue' : 'red', w: ok ? 2.5 : 4, a: ok ? .7 : 1 }); g.dot(k / s.n, y, { r: 3, c: ok ? 'blue' : 'red' }); }); if (!s.locked) { g.line(s.p, 0, s.p, 10.2, { c: 'green', w: 3 }); const w = wilson(K[0], s.n); g.text(.5, 10.95, `第 1 组：${K[0]}/${s.n} = ${Math.round(K[0] / s.n * 100)}%，区间 [${Math.round(w[0] * 100)}%, ${Math.round(w[1] * 100)}%]`, { bold: 1, fs: 17, c: 'blue' }); g.text(.02, .45, `${n} 组里有 ${miss} 组没包住真值`, { align: 'left', bold: 1, fs: 14, c: miss ? 'red' : 'green' }); }
        }
      },
      {
        sec: 'E 实验', title: '公平对照：同一组起点，一次只改一处',
        why: ['上一步只评价一种方法，真正要回答的是"改了有没有用"。', '设计得好，10 次就能看出差别；设计不好，40 次也看不清。', '日常：比两双跑鞋，同一天、同一条路、同一个人换着穿｜工业现场：上线新版本前，新旧在同一批录包上对比'],
        q: '两种方法相差不大，怎么比才公平？',
        body: '不同起点难易不同，波动很大，会盖住方法的差别。<b>配对</b>：两种方法用<b>同一组</b>起点、障碍和随机种子，再比较每一对的差，难易就抵消了。<br>设定：B 的误差真的小 2 cm，起点带来的波动 4 cm，自身波动 1.5 cm。看两种设计各有多大机会发现这 2 cm。<br><b>消融实验</b>也是这个道理：完整系统，每次<b>只去掉一个</b>模块重测，才知道每个模块贡献多少。',
        bodyS: '比两种肥料：一块地向阳、一块地背阴，<b>怎么比都说不清</b>。把每块地劈成两半，一半用甲、一半用乙，再比每块地里的两半，阳光就不影响结论了。<br>画面里每根线连着同一个起点的两次结果。配对时线大多朝一个方向斜；不配对时，两边的点各是各的，连不起线来。',
        one: '同一组起点配对比较，每次只改一处。', next: '系统、测试、数据都有了。最后一章：交付，并亲手做完一个小项目。',
        ex: { q: '5 个起点，A 的误差 12、7、15、9、12 cm，B 为 10、6、12、8、9。平均各多少？每对差多少？', s: ['A 平均 \\(55/5=11\\)，B 平均 \\(45/5=9\\)', '差：2、1、3、1、3，平均 2'], a: '平均差 2 cm，而且 5 对全朝同一方向；只看两组平均，会被 7 到 15 的大波动盖住' },
        mis: '同时换了网络、调了增益、还加了滤波，结果变好就说"我们的网络更好"——三处一起改，不知道是谁的功劳。',
        note: '"看得出差别"的判据：平均差减去 2 倍标准误仍大于 0。发现机会由 400 次重复模拟算出。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'pr', label: '设计', opts: [[0, '各用各的起点'], [1, '同一组起点（配对）']], val: 0 }, { k: 'n', label: '每种方法的次数', min: 5, max: 40, step: 5, val: 10 }, { type: 'button', label: '重做一次', on: s => { s.sd++; } }],
        init(s) { s.sd = 1; s.key = ''; },
        draw(g, s) {
          const one = r => { const A = [], B = []; range(s.n).forEach(() => { const q = r.n(0, 4), q2 = s.pr ? q : r.n(0, 4); A.push(12 + q + r.n(0, 1.5)); B.push(10 + q2 + r.n(0, 1.5)); }); const v = a => { const m = LA.mean(a); return LA.sum(a.map(x => (x - m) ** 2)) / (a.length - 1); }, d = LA.mean(A) - LA.mean(B), se = s.pr ? Math.sqrt(v(A.map((a, i) => a - B[i])) / s.n) : Math.sqrt((v(A) + v(B)) / s.n); return { A, B, d, se }; }, key = s.pr + '|' + s.n; if (s.key !== key) { s.key = key; const r = rng(4242); let w = 0; range(400).forEach(() => { const o = one(r); if (o.d - 2 * o.se > 0) w++; }); s.pw = w / 400; }
          const o = one(rng(500 + s.sd * 17)), Y = v => 1.35 + clamp(v, 0, 26) / 26 * 5.3; g.line(.9, 1.35, .9, 6.7, { c: 'mut', w: 1.5 }); [0, 5, 10, 15, 20, 25].forEach(v => { g.text(.75, Y(v), v, { align: 'right', fs: 12, c: 'mut' }); g.line(.9, Y(v), 5.4, Y(v), { c: 'line', w: 1 }); }); g.text(.95, 7, '到点误差 cm', { fs: 13, c: 'mut', align: 'left' }); if (s.pr) o.A.forEach((a, i) => g.line(2, Y(a), 4.3, Y(o.B[i]), { c: a > o.B[i] ? 'green' : 'red', w: 1.8, a: .7 })); o.A.forEach(a => g.dot(2, Y(a), { r: 5, c: 'orange', a: .8 })); o.B.forEach(a => g.dot(4.3, Y(a), { r: 5, c: 'blue', a: .8 })); [[2, o.A, 'orange', '方法 A'], [4.3, o.B, 'blue', '方法 B']].forEach(([x, v, c, n]) => { const m = LA.mean(v); g.line(x - .45, Y(m), x + .45, Y(m), { c, w: 5 }); g.text(x, .95, `${n}　${fmt(m, 1)}`, { bold: 1, c, fs: 14 }); });
          const lo = o.d - 2 * o.se, hi = o.d + 2 * o.se, X = v => 7.75 + clamp(v, -5, 8) * .27 - .4; g.text(7.75, 7, 'A − B 的平均差（cm）', { bold: 1, fs: 14 }); g.line(X(-5), 5.6, X(8), 5.6, { c: 'mut', w: 1.5 }); g.line(X(0), 5.1, X(0), 6.4, { c: 'mut', dash: true, w: 2 }); g.text(X(0), 4.85, '0', { fs: 12, c: 'mut' }); g.text(X(5), 4.85, '5', { fs: 12, c: 'mut' }); g.line(X(lo), 5.6, X(hi), 5.6, { c: lo > 0 ? 'green' : 'red', w: 8, a: .7 }); g.dot(X(o.d), 5.6, { r: 8, c: lo > 0 ? 'green' : 'red' }); g.text(7.75, 4.2, `${fmt(o.d, 1)}，区间 [${fmt(lo, 1)}, ${fmt(hi, 1)}]`, { bold: 1, fs: 15 }); g.text(7.75, 3.6, lo > 0 ? '看得出 B 更好' : '区间含 0：说不清', { bold: 1, fs: 16, c: lo > 0 ? 'green' : 'red' }); g.meter(6.6, 1.9, `发现这 2 cm 的机会\n约 ${Math.round(s.pw * 100)}%`); g.text(5, .3, '两种方法真实相差 2 cm', { fs: 13, c: 'mut' });
        }
      }
    ],
    quiz: [
      { q: '车速 1.5 m/s，总延迟 0.2 s，减速度 1.5 m/s²。刹停距离是？', o: ['0.75 m', '0.30 m', '1.05 m', '1.80 m'], a: 2, e: '\\(1.5\\times0.2+2.25/3=0.30+0.75=1.05\\) m。只算刹车那段，就漏了延迟。' },
      { q: '车能稳定行驶。把检测换成更慢的网络后开始左右摆。最快的临时办法是？', o: ['降低转向增益和车速', '提高转向增益', '把控制频率从 50 Hz 提到 200 Hz', '重新标定相机'], a: 0, e: '稳不稳看增益乘延迟，延迟变大就要减小增益。提高控制频率没用：瓶颈在检测的延迟。' },
      { q: '控制 \\(K=5\\)，频率 2 Hz。会怎样？', o: ['平稳收敛到目标', '发散，越摆越大', '过头几次后收敛', '原地不动没反应'], a: 1, e: '\\(KT=5\\times0.5=2.5\\)，超过发散界限 2，每次乘 \\(-1.5\\)，越来越大。' },
      { q: '下面哪种急停设计最可靠？', o: ['手机 App 上的大红按钮', '键盘空格键发一条停车消息', '程序检测到异常后自动退出', '直接切断电机供电的硬件按钮'], a: 3, e: '硬件急停不依赖网络、操作系统和你的代码。其他方式可以有，但不能当最后一道防线。' },
      { q: '20 次试验成功 17 次，Wilson 区间约 [64%, 95%]。哪种写法最诚实？', o: ['成功率 85%，超过了八成，可以放心演示', '最好情况下成功率能高达 95%，表现很出色', '17/20 成功，95% 区间约 64%–95%', '20 次只错了 3 次，系统已经基本可靠'], a: 2, e: '写出原始次数和区间，读者能自己判断。只写 85% 会让人误以为很精确。' },
      { q: '要证明"加了滤波更稳"。哪个实验设计最好？', o: ['上周没滤波的数据，对比今天加滤波又换新胎的数据', '同样起点和种子，只开关滤波，各跑 20 次配对比较', '加滤波连续跑 50 次，挑出最好的一次录视频做证明', '不加滤波跑 5 次，加滤波跑 50 次，再比两边的平均'], a: 1, e: '只改一处、条件配对、次数相同。换轮胎、挑最好的一次都会混进别的因素。' }
    ],
    drills: [
      { q: '走廊送货车：激光有效距离 2 m，扫描 10 Hz，处理 150 ms，执行 50 ms，减速度 1.5 m/s²，另要留 0.3 m 余量。求最高车速。', en: 'A delivery robot in a corridor: the effective lidar range is 2 m, the scan rate 10 Hz, processing takes 150 ms, actuation 50 ms, the deceleration is 1.5 m/s², and an additional margin of 0.3 m is required. Compute the maximum speed.', s: ['最坏延迟 \\(\\tau=0.10+0.15+0.05=0.30\\) s', '可用距离 \\(2-0.3=1.7\\) m', '\\(0.3v+v^2/3\\le1.7\\)，即 \\(v^2+0.9v-5.1\\le0\\)', '\\(v=(-0.9+\\sqrt{0.81+20.4})/2=1.85\\)'], a: '约 1.85 m/s。走廊有人，实际应取更低，例如 1 m/s，并写进配置文件' },
      { q: '某组的取物机器人在演示时，抓空后继续往前开，把箱子撞倒。代码里有 <code>moving</code>、<code>grasped</code>、<code>done</code> 三个布尔变量。请画出（写出）一个更好的状态机，包含失败处理。', en: 'During a demo, a team\'s fetching robot kept driving forward after a failed grasp and knocked over a box. The code contains three boolean variables <code>moving</code>, <code>grasped</code> and <code>done</code>. Draw (write down) a better state machine that includes failure handling.', s: ['状态：接近 → 抓取 → 检查 → 搬运 → 放下 → 完成；另有 重试、求助、急停', '抓取后必须进入"检查"：看夹爪开度或力，确认真的夹住', '检查失败 → 重试，最多 2 次；仍失败 → 退回安全位置并求助', '每个状态设超时，超时进入求助；急停从任何状态可进，人工复位才能出', '原代码的问题：抓取动作执行完就当作成功，没有任何状态表示"没抓到"'], a: '关键是多一个"检查"状态，以及重试上限、超时、求助三条出口' },
      { q: '你们声称"新规划器更好"：旧方法 14/20 成功，新方法 18/20 成功，两次实验在不同日期、不同障碍摆放下做的。指出问题，并给出改进方案。', en: 'You claim that "the new planner is better": the old method succeeded in 14/20 trials and the new one in 18/20; the two experiments were run on different dates with different obstacle layouts. Point out the problems and propose an improved procedure.', s: ['区间：14/20 约 [48%, 85%]，18/20 约 [70%, 97%]，两段大幅重叠，说明不了问题', '日期和障碍都变了，不知道是方法还是环境的功劳', '改进：事先固定 20 组起点和障碍摆放并编号，两种方法都跑同样的 20 组，顺序随机交替', '逐组比较：记录"新成旧败"和"旧成新败"各几组；另记录用时、最近距离等连续指标，比成败更敏感', '先写好判据再做实验，不看结果改标准'], a: '样本小、条件不同，结论不成立。固定场景配对重做，加连续指标，报告区间' }
    ],
    summary: [
      { t: '闭环', d: '感知 → 规划 → 控制 → 世界变化，断哪环都出事' },
      { t: '延迟与刹停', d: '反应冲出去的加刹车滑出去的', f: 'd=v\\tau+\\dfrac{v^2}{2a}' },
      { t: '延迟与频率', d: 'Kτ 小于 0.37 平稳，超过 1.57 发散；KT 要小于 1', f: 'e_{k+1}=(1-KT)e_k' },
      { t: '状态机与安全', d: '一次一个状态；硬件急停、看门狗、限速三层' },
      { t: '测试金字塔', d: '单元 → 集成 → 仿真 → 实机，便宜的先做' },
      { t: '实验', d: '写次数带区间；配对比较，一次只改一处', f: '\\text{半宽}\\approx\\dfrac{1}{\\sqrt n}' }
    ],
    read: [
      { b: 'somm', s: '第 8 章 Software testing', t: '看单元、组件、系统测试怎么分层' },
      { b: 'somm', s: '第 12 章 Safety Engineering', t: '看危险分析和安全需求怎么做' }
    ]
  });
})();
