/* IN2106 第 9 章：交付与迷你项目——README、报告、图表、演示、复盘；循线小车从手动到 PD、排错、正式试验（真仿真） */
(function () {
  const { seg, clamp, fmt, range, rng } = LA, PI = Math.PI, L = window.LIB_in2106;
  /* —— 循线小车仿真：长度单位 dm（1 单位 = 10 cm），轮距 B，前视距离 LD，控制 50 Hz，物理 100 Hz —— */
  const TK = { oval: () => L.track(3.55, 4.6, 3, 2.05, .0, 300), bean: () => L.track(3.55, 4.6, 2.75, 1.85, .16, 300), hard: () => L.track(3.55, 4.6, 2.6, 1.75, .3, 300) };
  const B = .5, LD = .35;
  const start = (T, i = 0, e0 = 0, sd = 1) => { const a = T[i], b = T[(i + 1) % T.length], th = Math.atan2(b[1] - a[1], b[0] - a[0]); return { T, p: [a[0] + e0 * Math.sin(th), a[1] - e0 * Math.cos(th), th], t: 0, k: 0, buf: [], m: 0, pm: 0, de: 0, w: 0, i, i0: i, prog: 0, lap: null, E: [], fail: 0, r: rng(sd), H: [] }; };
  const step = (S, P, h = .01) => {
    if (S.fail) return; const [x, y, th] = S.p;
    if (S.k % 2 === 0) {
      const n = L.near(S.T, x + LD * Math.cos(th), y + LD * Math.sin(th)); let m = n.e * (Math.cos(th - n.th) < 0 ? -1 : 1) + (P.off || 0) + S.r.n(0, P.noise == null ? .015 : P.noise); if (Math.abs(n.e) > .85) m = Math.sign(S.m || 1) * .85; if (P.stale && S.t > P.stale) m = S.buf.length ? S.buf[S.buf.length - 1] : m; S.buf.push(m); if (S.buf.length > 80) S.buf.shift(); const d = Math.round((P.delay || 0) / .02); S.m = S.buf[Math.max(0, S.buf.length - 1 - d)]; S.de += .4 * ((S.m - S.pm) / .02 - S.de); S.pm = S.m; S.w = clamp((P.sign || 1) * (P.Kp * S.m + (P.Kd || 0) * S.de), -9, 9);
    }
    const v = P.v * (P.slow ? Math.max(.45, 1 - .16 * Math.abs(S.w)) : 1), vl = (v - S.w * B / 2) * (P.left || 1), vr = v + S.w * B / 2; S.p = L.drive(S.p, (vl + vr) / 2, (vr - vl) / B, h); S.t += h; S.k++;
    const q = L.near(S.T, S.p[0], S.p[1]), N = S.T.length; let di = q.i - S.i; if (di > N / 2) di -= N; if (di < -N / 2) di += N; S.i = q.i; S.prog += di; S.e = q.e; S.E.push(q.e); if (S.E.length > 1500) S.E.shift(); if (S.k % 4 === 0) { S.H.push([S.t, q.e, S.m, S.w]); if (S.H.length > 260) S.H.shift(); } if (Math.abs(q.e) > 1.1) S.fail = 1; if (S.lap == null && S.prog >= N) S.lap = S.t;
  };
  const rms = a => a.length ? Math.sqrt(a.reduce((q, v) => q + v * v, 0) / a.length) : 0;
  const lapRun = (T, P, e0 = 0, sd = 1) => { const S = start(T, 0, e0, sd); while (!S.fail && S.lap == null && S.t < 40) step(S, P); return { ok: !S.fail && S.lap != null, lap: S.lap, rms: rms(S.E) * 10, S }; };
  const PO = (g, s, P, o = {}) => { const S = s.S; g.path(s.T, { c: 'line', w: 16, close: true }); g.path(s.T, { c: 'ink', w: 3, close: true, a: .75 }); if (s.tr && s.tr.length > 1) g.path(s.tr, { c: 'orange', w: 2.5, a: .8 }); const [x, y, th] = S.p; L.bot(g, x, y, th, { R: .3, c: S.fail ? 'red' : 'blue' }); g.dot(x + LD * Math.cos(th), y + LD * Math.sin(th), { r: 4, c: 'red' }); if (o.strip !== false) strip(g, S); };
  const strip = (g, S) => { const x0 = 1, x1 = 9.7, y = 1.15, sy = .8 / 6, t0 = Math.max(0, S.t - 10), X = t => x0 + (t - t0) / 10 * (x1 - x0), Y = e => y + clamp(e * 10, -6.5, 6.5) * sy; g.rect(x0, y - 2 * sy, x1 - x0, 4 * sy, { fill: 'green', fa: .12, c: null }); g.line(x0, y, x1, y, { c: 'mut', w: 1.2 }); [-5, 5].forEach(v => { g.line(x0, y + v * sy, x1, y + v * sy, { c: 'line', w: 1 }); g.text(x0 - .1, y + v * sy, v + ' cm', { align: 'right', fs: 12, c: 'mut' }); }); g.path(S.H.filter(h => h[0] >= t0).map(h => [X(h[0]), Y(h[1])]), { c: 'red', w: 2.8 }); g.text(x0, .15, '偏差随时间（绿带 = ±2 cm）', { align: 'left', fs: 12.5, c: 'mut' }); };
  const live = (s, P, dt) => { L.tick(s, dt, .01, h => { if (s.S.fail) { s.wa = (s.wa || 0) + h; if (s.wa > 1.3) { s.wa = 0; s.S = start(s.T); s.tr = []; } return; } step(s.S, P, h); if (s.S.k % 4 === 0) { s.tr.push(s.S.p.slice(0, 2)); if (s.tr.length > 170) s.tr.shift(); } }); };
  const fresh = (s, k) => { s.T = TK[k](); s.S = start(s.T); s.tr = []; s.wa = 0; };
  const score = (s, P) => { const k = JSON.stringify(P) + (s.tk || ''); if (s.sk !== k) { s.sk = k; s.sc = lapRun(s.T, P); } return s.sc; };
  const card = (g, y, t, v, c, sub) => { g.box(8.72, y, 2.25, 1.15, v, { sub: t, c, w: 3, fs: 19, tc: c }); if (sub) g.text(8.72, y - .8, sub, { fs: 12.5, c: 'mut' }); };
  const wilson = (k, n, z = 1.96) => { const p = k / n, c = (k + z * z / 2) / (n + z * z), h = z / (n + z * z) * Math.sqrt(n * p * (1 - p) + z * z / 4); return [Math.max(0, c - h), Math.min(1, c + h)]; };
  const RM = [['这是什么', '循线小车：沿黑线自动跑圈', 10], ['系统要求', 'Ubuntu 24.04，ROS 2 jazzy', 180], ['安装', 'git clone …；rosdep install …；colcon build', 60], ['运行', 'ros2 launch line_robot bringup.launch.py', 30], ['应该看到什么', '约 6 秒一圈，偏差小于 2 cm', 20], ['参数和数据在哪', 'config/r1.yaml；录包下载地址', 40], ['常见问题与联系人', '收不到图像？先查 QoS', 25]];
  const SEC = [['引言与相关工作', 'blue'], ['方法', 'purple'], ['实现', 'teal'], ['实验与结果', 'orange'], ['讨论与结论', 'green']];
  const DAT = (() => { const r = rng(17), f = (m, s) => { const a = range(12, () => r.n(0, 1)), u = LA.mean(a), sd = Math.sqrt(LA.sum(a.map(x => (x - u) ** 2)) / 11); return a.map(x => m + s * (x - u) / sd); }; return [f(2.1, .4), f(1.9, .4)]; })();
  /* 故障 */
  const FB = { Kp: 6, Kd: 1, v: 2.5, delay: .14 }, FT = { sign: [{ sign: -1 }, '转向符号接反', '一上来就往线外拐；架空一测就露馅', '把指令取负，再补一条"线在左就该左转"的单元测试'], delay: [{ delay: .3 }, '延迟太大', '左右越摆越大；从拍照到出指令要 300 ms', '缩小图像、缩短队列；临时先降增益和车速'], left: [{ left: .7 }, '左轮偏慢', '稳稳地跑，但总偏在一边；关掉控制就往左拐', '检查左轮电机和轮胎，再标定两轮比例'], off: [{ off: .3 }, '传感器没对正', '稳稳地跑，但总偏在一边；摆正了读数也不是零', '重新装正，或标定出 3 cm 零点再减掉'], stale: [{ stale: 2.5 }, '数据中途断流', '前两秒正常，之后突然直愣愣冲出去', '查相机为什么停；控制器发现数据过期就停车'] }, FK = ['delay', 'off', 'sign', 'stale', 'left'];
  const TS = { air: ['架空，线放左边 5 cm', f => ['读到偏差 +5.0 cm', f === 'sign' ? '指令：右转 3 rad/s' : '指令：左转 3 rad/s']], zero: ['车正对线，读偏差', f => [f === 'off' ? '读到 +3.0 cm' : '读到 +0.1 cm']], open: ['关掉控制走 20 cm', f => [f === 'left' ? '车头左转了 81°' : '车头偏了 1°']], stamp: ['从拍照到出指令', f => [f === 'delay' ? '300 ms' : '140 ms']], hz: ['量 /line_error 频率', f => f === 'stale' ? ['0–2.5 s：50 Hz', '2.5 s 之后：没有新消息'] : ['50 Hz，一直稳定']] };
  /* 正式试验：第 i 次的随机条件对两种配置相同（配对） */
  const trial = (T, P, i) => { const r = rng(700 + i), q = Object.assign({}, P, { delay: clamp(.14 + r.n(0, .015), .08, .2), noise: .03, left: clamp(1 + r.n(0, .06), .8, 1.2) }); return lapRun(T, q, clamp(r.n(0, .25), -.6, .6), 100 + i); };
  const sdv = a => { const m = LA.mean(a); return a.length > 1 ? Math.sqrt(LA.sum(a.map(x => (x - m) ** 2)) / (a.length - 1)) : 0; };
  const FIX = [['环境配置不一致', 14, '流水线里从零安装一遍', 3, .7, 'red'], ['接口改了没通知', 10, '接口写进文档，改动要评审', 2, .7, 'orange'], ['等硬件', 8, '先把仿真搭完整', 6, .5, 'purple'], ['合并冲突', 4, '小分支，每天合并', 1, .5, 'blue'], ['录包漏了 TF', 3, '写一个录包脚本', 1, 1, 'teal']];

  RCI.chapter(9, {
    title: '交付与迷你项目', en: 'Delivery and a Mini Project',
    intro: { need: '前 8 章。没全记住也不要紧，每一步都会说明用到了哪一章。', goals: ['写一份让陌生人照着就能跑起来的 README', '分配 10–20 页报告的篇幅，让每个结论都有证据', '看出图表里的误导，画出诚实的图', '算出演示的成功率，并准备后备方案', '亲手把一台循线小车从手动调到自动，并排除故障', '用 20 次试验写出结果表，做一次有用的复盘'] },
    steps: [
      {
        sec: 'A 写下来', title: 'README：陌生人照着做，能跑起来吗',
        why: ['系统做完了，但只有你们几个人会用。', '写清楚，助教、下一届同学和半年后的你都能接着用。', '日常：家具说明书漏一页，装一下午装不上｜工业现场：没有文档的软件，交接时等于重写'],
        q: '系统做完了，别人怎么用得上？',
        body: 'README（字面意思是"先读我"）是项目首页，读者是<b>一个没见过你们项目的人，用一台全新的电脑</b>。七段就够：这是什么、系统要求、安装、运行、应该看到什么、参数和数据在哪、常见问题与联系人。<br>点一段把它删掉，看新人在那里卡多久。<b>检验办法</b>：请一个外人照着做，你在旁边<b>不许说话</b>，他卡住的地方就是要补的地方。交付前打标签固定版本：<code>git tag -a v1.0 -m "final"</code>，再 <code>git push origin v1.0</code>。',
        bodyS: '给来家里帮忙喂猫的朋友留条子：<b>钥匙在哪、猫粮在哪、喂多少、出事打给谁</b>。漏写"猫粮在哪"，他就得翻遍厨房。<br>画面左边是条子，右边是朋友花掉的时间。点一条划掉它，看他多花多久。',
        one: 'README 写给没见过项目的人和一台全新的电脑。', next: '会用了。你做得好不好，靠什么让人信服？',
        mis: '"代码就是最好的文档"——代码说得清怎么做，说不清为什么这样做、要什么版本、数据在哪下载。',
        note: '每段缺失的耗时是示意值，相对大小比具体数字重要。',
        drag: '点一段，删掉或补回',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { s.on = [1, 0, 1, 1, 1, 0, 1]; },
        tap(g, s, [x, y]) { const i = Math.floor((7.2 - y) / (g.narrow ? .95 : .88)); if (x < (g.narrow ? 6.4 : 6.3) && i >= 0 && i < 7) s.on[i] = !s.on[i]; },
        draw(g, s, t) {
          const step = g.narrow ? .95 : .88, hh = step / 2 - .045; g.text(.2, 7.6, 'README.md', { align: 'left', mono: 1, bold: 1, fs: 16 }); let T = 15; RM.forEach(([a, b, m], i) => { const y = 7.2 - (i + .5) * step, on = s.on[i]; if (!on) T += m; const nw = g.narrow, lx = nw ? .25 : .4; g.rect(nw ? .1 : .2, y - hh, nw ? 6.3 : 6, 2 * hh, { fill: on ? 'panel' : 'red', fa: on ? 1 : .07, c: on ? 'green' : 'red', w: on ? 1.5 : 2.5, r: 8 }); g.text(lx, y, a, { align: 'left', bold: 1, fs: g.narrow ? 13 : 14, dy: g.narrow ? -7 : -9, bg: false, c: on ? 'ink' : 'red' }); g.text(lx, y, on ? b : '（没写）', { align: 'left', fs: nw ? 11 : 12.5, dy: g.narrow ? 7 : 10, mono: on && i > 1 && i < 4, bg: false, c: 'mut', max: (nw ? 6.1 : 5.6) * g.ux }); if (!on) g.text(nw ? 6.6 : 6.4, y, `+${m} 分钟`, { align: 'left', bold: 1, c: 'red', fs: 14 }); });
          const h = T / 60, X = 8.75, Y = 4.3, k = seg(t, 0, 1.2), H = 5, f = Math.min(1, T / 380) * k; g.rect(X - .45, Y - 2.5, .9, H, { c: 'mut', w: 2, r: 8 }); g.rect(X - .45, Y - 2.5, .9, H * f, { fill: T > 100 ? 'red' : T > 40 ? 'orange' : 'green', fa: .65, c: null, r: 8 }); g.text(X, 7.25, '新人跑起来要', { fs: 14, c: 'mut' }); g.text(X, 1.35, T < 60 ? `${T} 分钟` : `${fmt(h, 1)} 小时`, { bold: 1, fs: 22, c: T > 100 ? 'red' : T > 40 ? 'orange' : 'green' }); g.text(3.4, g.narrow ? .1 : .55, s.on.every(x => x) ? '七段齐全：照着做就能跑' : `缺 ${s.on.filter(x => !x).length} 段，新人只能猜`, { bold: 1, fs: 17, c: s.on.every(x => x) ? 'green' : 'red' });
        }
      },
      {
        sec: 'A 写下来', title: '报告：每句结论后面跟着证据',
        q: '你做得好不好，靠什么让人信服？',
        body: '官方模块描述写明：每人提交 <b>10–20 页</b>的项目报告；具体模板、语言和截止日期以你的课题组为准。先分配篇幅，再动笔。拖动滑块试着排，下面三条是写作经验：总页数在范围内；实验与结果至少占四分之一；引言不超过四分之一。<br>写法上，每个<b>论断</b>紧跟<b>证据</b>：<table><tr><th>空话</th><th>改成</th></tr><tr><td>系统很稳定</td><td>20 次中 19 次跑完一圈（图 5）</td></tr><tr><td>我们优化了延迟</td><td>从 210 ms 降到 140 ms（表 2）</td></tr></table>写清每一部分是谁做的，引用别人的代码和图。',
        bodyS: '向爸妈要零花钱：说"我最近很努力"没用，<b>拿出成绩单</b>才有用。报告也一样，每说一句"很好"，后面就要跟一个数、一张图。<br>画面里每个小方块是一页纸。拖一拖各部分的页数，看总数有没有落在官方要求的范围里，证据那部分够不够厚。',
        one: '先分篇幅再写；每个论断后面都有数、表或图。', next: '证据常常是图。图该怎么读？',
        ex: { q: '计划写 16 页，实验与结果至少占四分之一，引言最多四分之一。各是几页？', s: ['\\(16\\times\\frac14=4\\)'], a: '实验与结果至少 4 页，引言最多 4 页；剩下 8 页给方法、实现和讨论' },
        mis: '等项目做完再开始写——方法和实现两部分可以边做边写，每次实验当天就存图和表。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: SEC.map(([n], i) => ({ k: 'p' + i, label: n, min: 1, max: 10, step: 1, val: [6, 5, 6, 3, 2][i], unit: ' 页' })),
        draw(g, s) {
          const P = SEC.map((_, i) => s['p' + i]), N = LA.sum(P); let k = 0; P.forEach((n, i) => range(n).forEach(() => { const c = k % 10, r = Math.floor(k / 10), x = .45 + c * .92, y = 6.2 - r * 1.05; g.rect(x, y, .72, .88, { fill: SEC[i][1], fa: .35, c: SEC[i][1], w: 2, r: 4 }); if (r < 3) range(3).forEach(q => g.line(x + .14, y + .66 - q * .2, x + .58, y + .66 - q * .2, { c: SEC[i][1], w: 1.5, a: .6 })); k++; }));
          g.line(.3, 6.08, 9.7, 6.08, { c: 'mut', dash: true, w: 1.5 }); SEC.forEach(([n, c], i) => g.text([1.55, 3.6, 4.85, 6.4, 8.6][i], 7.75, n, { bold: 1, fs: 14, c })); g.text(9.7, 7.35, '虚线 = 10 页，红线 = 20 页', { align: 'right', fs: 13, c: 'mut' }); g.line(.3, 5.03, 9.7, 5.03, { c: 'red', w: 2.5 }); const R = [[N >= 10 && N <= 20, `总页数 ${N}，要求 10–20`], [P[3] / N >= .25, `实验与结果占 ${fmt(P[3] / N * 100, 0)}%，至少 25%`], [P[0] / N <= .25, `引言占 ${fmt(P[0] / N * 100, 0)}%，最多 25%`]]; R.forEach(([ok, t], i) => g.text(.5, (k > 40 ? .95 : 2.6) - i * (k > 40 ? .4 : .62), `${ok ? '✓' : '✗'} ${t}`, { align: 'left', bold: 1, fs: 15, c: ok ? 'green' : 'red' }));
        }
      },
      {
        sec: 'B 讲出来', title: '同一批数据，三种画法',
        g: { q: '一张柱状图里，A 的柱子高度是 B 的 3 倍。A、B 真实数值相差多少？', o: ['一定也差 3 倍', '可能只差 10%', '至少差 2 倍'], a: 1, why: '纵轴从 1.8 开始画时，2.1 和 1.9 的柱子高度是 0.3 和 0.1，看着差 3 倍，其实只差约一成。截断纵轴就能让图骗人。' },
        q: '图该怎么读？',
        body: '同一批数据：A、B 两种方法各 12 次，平均偏差 2.1 cm 和 1.9 cm。<ul><li><b>纵轴截断</b>：柱子差 3 倍，误导</li><li><b>从零开始的柱图</b>：诚实一些，但看不出波动</li><li><b>每个点 + 均值 + 区间</b>：读者自己能判断差别可不可信</li></ul>一张合格的图要有：轴名和<b>单位</b>、试验次数 \\(n\\)、误差棒代表什么（标准差还是置信区间）、色盲也能分清的颜色，以及一句话说明"看哪里、说明了什么"。',
        bodyS: '拍身高照时，<b>只拍两个人的头顶</b>，矮 5 厘米也显得差一大截；拍全身，才知道差不多高。图的纵轴从哪开始，就像照片从哪开始拍。<br>切换三种画法，看的其实是同一批数字。哪种画法让你最想喊"A 差太多了"？哪种让你冷静下来？',
        one: '柱图从零开始；画出每个点，写明单位和次数。', next: '图做好了。现场演示时，万一出错怎么办？',
        ex: { q: 'A、B 为 2.1 和 1.9。纵轴从 1.8 开始，柱高之比是多少？从 0 开始呢？', s: ['\\((2.1-1.8)/(1.9-1.8)=3\\)', '\\(2.1/1.9\\approx1.11\\)'], a: '3 倍对 1.11 倍' },
        mis: '误差棒越短越好看，所以画标准误而不说明——标准误随次数变小，和数据的波动是两回事，必须写清画的是哪一种。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'm', label: '画法', opts: [['cut', '纵轴截断'], ['bar', '从零开始'], ['dot', '每个点 + 区间']], val: 'cut' }],
        draw(g, s) {
          const lo = s.m === 'cut' ? 1.8 : 0, hi = s.m === 'cut' ? 2.13 : 3.3, Y = v => 1.6 + (v - lo) / (hi - lo) * 5.2, C = ['red', 'blue'], N = ['方法 A', '方法 B'], X = [3.4, 6.9]; g.line(1.4, 1.6, 9.2, 1.6, { c: 'mut', w: 2 }); g.line(1.4, 1.6, 1.4, 7, { c: 'mut', w: 2 }); (s.m === 'cut' ? [1.8, 1.9, 2, 2.1] : [0, 1, 2, 3]).forEach(v => { if (!s.locked) g.text(1.25, Y(v), fmt(v, s.m === 'cut' ? 1 : 0), { align: 'right', fs: 13, c: 'mut' }); g.line(1.4, Y(v), 9.2, Y(v), { c: 'line', w: 1 }); }); g.text(1.4, 7.4, s.m === 'cut' ? '偏差' : '平均偏差（cm），越小越好', { fs: 13.5, align: 'left', c: 'mut' });
          DAT.forEach((d, i) => { const m = LA.mean(d), se = sdv(d) / Math.sqrt(12) * 2.2; if (s.m !== 'dot') g.rect(X[i] - .85, 1.6, 1.7, Y(m) - 1.6, { fill: C[i], fa: .6, c: C[i], w: 2 }); else { const r = rng(3 + i); d.forEach(v => g.dot(X[i] + (r() - .5) * 1.3, Y(v), { r: 5, c: C[i], a: .55 })); g.line(X[i], Y(m - se), X[i], Y(m + se), { c: 'ink', w: 4 }); g.line(X[i] - .3, Y(m - se), X[i] + .3, Y(m - se), { c: 'ink', w: 3 }); g.line(X[i] - .3, Y(m + se), X[i] + .3, Y(m + se), { c: 'ink', w: 3 }); g.dot(X[i], Y(m), { r: 8, c: 'ink' }); g.text(X[i] + .95, Y(m), fmt(m, 1), { bold: 1, fs: 15, align: 'left' }); } g.text(X[i], 1.2, N[i] + (s.m === 'dot' ? '（n = 12）' : ''), { bold: 1, fs: 15, c: C[i] }); });
          const M = { cut: ['看着 A 差了 3 倍（误导：纵轴从 1.8 开始，也没写单位）', 'red'], bar: ['只差约 10%，但看不出每次波动多大', 'gold'], dot: ['两个区间大幅重叠：这 12 次还说明不了 B 更好', 'green'] }[s.m]; if (!s.locked) g.text(5, .5, M[0], { bold: 1, fs: 16, c: M[1] }); if (s.m === 'dot') g.text(9.2, 7.4, '黑色竖线：均值的 95% 置信区间', { align: 'right', fs: 12.5, c: 'mut' });
        }
      },
      {
        sec: 'B 讲出来', title: '演示：环节一多，整场还稳吗',
        g: { q: '演示要连着完成 8 个环节，每个环节成功率 95%。整场顺利的机会约多少？', o: ['95%', '约 66%', '约 88%'], a: 1, why: '每一环都要成功，概率相乘：\\(0.95^8\\approx0.66\\)。三场里就有一场出岔子。' },
        why: ['图和报告都好了，最后一关是当场跑给人看。', '提前算出风险，才知道该砍环节、加重试，还是备视频。', '日常：婚礼上戒指、音乐、话筒，总有一样出错｜工业现场：发布会的演示机都有一台一模一样的备机'],
        q: '现场演示时，万一出错怎么办？',
        body: '串起来的 \\(n\\) 个环节，每个成功率 \\(p\\)，整体是 \\(p^n\\)。三个办法：<ul><li><b>减环节</b>：只演最能说明问题的 3–4 步</li><li><b>每步允许重试一次</b>：单步变成 \\(1-(1-p)^2\\)，0.95 变 0.9975</li><li><b>备份视频</b>：提前录一次完整成功的，出错立刻切过去</li></ul>另外：提前一天在<b>同一个场地</b>完整排练，冻结代码，带备用电池，准备一张"出错时谁说什么"的小抄。画面里是 60 场模拟演示。',
        bodyS: '多米诺骨牌，<b>每一块都要倒对</b>，后面才能继续。一块块单看都挺稳，连起来就总有一次停在半路。<br>画面里每一排是一场演示，绿点是顺利的环节，红叉是断掉的地方。把环节减少，或者允许每步重来一次，看红叉少了多少。',
        one: '整体成功率 = 各环相乘；减环节、给重试、备视频。', next: '接下来亲手做一个完整的小项目。先感受一下任务有多难。',
        ex: { q: '5 个环节，每个 90%。整体多少？每步允许重试一次呢？', s: ['\\(0.9^5=0.590\\)', '单步 \\(1-0.1^2=0.99\\)，\\(0.99^5=0.951\\)'], a: '59% 提高到 95%' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'n', label: '环节数', min: 1, max: 10, step: 1, val: 8 }, { k: 'p', label: '每环成功率', min: .7, max: .99, step: .01, val: .95, fmt: v => Math.round(v * 100) + '%' }, { type: 'chips', k: 'r', label: '每步', opts: [[0, '一次机会'], [1, '可重试一次']], val: 0 }],
        draw(g, s, t) {
          const q = s.r ? 1 - (1 - s.p) ** 2 : s.p, r = rng(66), P = Math.pow(q, s.n), M = 60, sh = s.locked ? 0 : Math.min(M, Math.floor(t * 16)); let ok = 0; range(M).forEach(i => { const U = range(10, () => r()), f = U.slice(0, s.n).findIndex(u => u > q), col = Math.floor(i / 20), row = i % 20; if (i < sh) { if (f < 0) ok++; const x0 = .3 + col * 3.25, y = 7.2 - row * .27; range(s.n).forEach(k => { const x = x0 + k * .28; if (f < 0 || k < f) g.dot(x, y, { r: 3.2, c: 'green' }); else if (k === f) g.cross(x, y, { c: 'red', r: 5, w: 2.5 }); else g.dot(x, y, { r: 2, c: 'line' }); }); g.text(x0 + s.n * .28 + .12, y, f < 0 ? '✓' : '✗', { fs: 12, c: f < 0 ? 'green' : 'red', bold: 1 }); } });
          if (s.locked) { g.text(5, 4.5, '先猜一猜', { c: 'mut', fs: 20 }); return; } g.text(5, 1.25, `理论：${fmt(q, 4)} 的 ${s.n} 次方 = ${fmt(P * 100, 0)}%`, { bold: 1, fs: 20, c: P > .9 ? 'green' : P > .7 ? 'gold' : 'red' }); g.text(5, .6, `模拟了 ${sh} 场，顺利 ${ok} 场`, { fs: 15, c: 'mut', bold: 1 }); g.text(5, 7.65, '每一排是一场演示', { fs: 13.5, c: 'mut' });
        }
      },
      {
        sec: 'C 迷你项目', title: '项目开始：先用手开一圈',
        q: '任务是让小车沿黑线跑圈。先问自己：手动开能有多准？',
        body: '迷你项目：<b>循线小车</b>。先写需求（第 2 章）：<ul><li>自动跑完一圈，不丢线（偏离超过 11 cm 算丢）</li><li>一圈不超过 6 秒</li><li>平均偏差（均方根，RMS）小于 2 cm</li></ul>拖右边的摇杆亲手开：往上推是前进，左右是转向。灰车是调好的自动驾驶，给你当标尺。手动开一圈，记下你的成绩，这就是<b>基线</b>：自动控制至少要赢过它。',
        bodyS: '第一次玩遥控车，推一点它就冲出去，回一点又往另一边拐，<b>手忙脚乱</b>。没关系，这个成绩就是起点。<br>拖住摇杆往上推就走，往左推就左拐。灰色的小车是后面几步要做出来的"自动司机"。跑完一圈，看看你和它差多少。',
        one: '先写可测的需求，再测一个基线，后面才有得比。', next: '让小车自己看线、自己转，最简单的办法是什么？',
        note: '仿真设定：车身半径 3 cm，轮距 5 cm，线传感器在车前 3.5 cm，从拍照到出指令共 0.14 秒。整条线长约 1.5 米。',
        drag: '拖动右边的摇杆开车',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [L.cmds('c', '操作', [['回到起点', s => { s.S = start(s.T); s.tr = []; s.j = [8.4, 4.6]; s.go = 0; }]])],
        init(s) { fresh(s, 'bean'); s.G = start(s.T, 40); s.j = [8.4, 4.6]; s.go = 0; s.best = null; },
        draw(g, s, t, dt) {
          const C = [8.4, 4.6], v = clamp((s.j[1] - C[1]) / 1.1, -.4, 1) * 3, w = -clamp((s.j[0] - C[0]) / 1.1, -1, 1) * 4; L.tick(s, dt, .01, h => { step(s.G, { Kp: 8, Kd: 1.5, v: 3, delay: .14 }, h); const S = s.S; if (Math.abs(v) < .1 && Math.abs(w) < .1) return; S.p = L.drive(S.p, v, w, h); if (S.p[0] < .3 || S.p[0] > 6.9 || S.p[1] < 2.2 || S.p[1] > 7.2) { S.p[0] = clamp(S.p[0], .3, 6.9); S.p[1] = clamp(S.p[1], 2.2, 7.2); } S.t += h; S.k++; const q = L.near(S.T, S.p[0], S.p[1]), N = S.T.length; let d = q.i - S.i; if (d > N / 2) d -= N; if (d < -N / 2) d += N; S.i = q.i; S.prog += d; S.E.push(q.e); if (S.k % 4 === 0) { S.H.push([S.t, q.e]); if (S.H.length > 260) S.H.shift(); s.tr.push(S.p.slice(0, 2)); if (s.tr.length > 400) s.tr.shift(); } if (S.prog >= N) { s.best = [S.t, rms(S.E) * 10]; const p = S.p; s.S = start(s.T); s.S.p = p; s.S.i = q.i; } });
          PO(g, s); const q = s.G.p; L.bot(g, q[0], q[1], q[2], { R: .26, c: 'gray', a: .45 }); g.circle(C[0], C[1], 1.1, { c: 'mut', w: 2, fill: 'panel', fa: .7 }); g.text(8.4, 6, '前进', { fs: 13, c: 'mut' }); g.text(7.02, 3.3, '左转', { fs: 13, c: 'mut' }); g.text(9.75, 3.3, '右转', { fs: 13, c: 'mut' }); g.line(C[0], C[1], s.j[0], s.j[1], { c: 'orange', w: 6 });
          g.text(8.4, 7.45, s.best ? `上一圈 ${fmt(s.best[0], 1)} s\n偏差 ${fmt(s.best[1], 1)} cm` : `这一圈 ${fmt(Math.max(0, s.S.prog / s.T.length * 100), 0)}%`, { bold: 1, fs: 16, c: 'blue' }); g.text(8.4, 2.75, '灰车：约 5.6 s，1.5 cm', { fs: 13.5, c: 'mut' }); g.handle('j', s.j, { c: 'orange', min: [C[0] - 1.1, C[1] - .5], max: [C[0] + 1.1, C[1] + 1.1] });
        }
      },
      {
        sec: 'C 迷你项目', title: '第一版：偏多少，转多少',
        g: { q: '小车有 0.14 秒的延迟。把比例增益 Kp 一直往大调，会怎样？', o: ['越大跟得越紧，没有坏处', '先变好，过头后左右摆', '大到一定程度就没变化'], a: 1, why: '太小转不过弯，太大就碰上第 8 章的老问题：增益乘延迟过大，来回摆。' },
        q: '让小车自己看线、自己转，最简单的办法是什么？',
        body: '<b>比例控制</b>（P）：线在左边多远，就往左转多快：\\[\\omega=K_p\\,e\\]\\(e\\) 是前视点到线的距离，线在左为正。拖动 \\(K_p\\) 找规律：太小，弯道里跟不上，丢线；合适，稳稳跟住；太大，左右甩。<br>再把速度从 0.2 提到 0.3 m/s：在这条赛道上，光靠 P 怎么调都会丢线。右边的数字是用同样的参数<b>完整仿真一圈</b>得到的成绩。',
        bodyS: '骑车时看着路边的白线：偏一点就轻轻带一把，<b>偏得多就多打一点</b>。手太软，弯道里就冲出去；手太重，左一下右一下画龙。<br>拖一拖"手的轻重"，找到最顺的位置。然后把车速加上去，看原来好好的手感怎么失灵。',
        one: 'P 控制：偏多少转多少；太小丢线，太大画龙。', next: '速度一提就丢线，缺了什么信息？',
        ex: { q: '\\(K_p=8\\)（每偏 1 dm，转 8 rad/s）。线在左边 2 cm，指令是多少？', s: ['2 cm = 0.2 dm', '\\(8\\times0.2=1.6\\) rad/s'], a: '左转 1.6 rad/s，约每秒 92°' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'Kp', label: '\\(K_p\\)', min: 1, max: 16, step: 1, val: 5 }, { k: 'v', label: '车速', min: 1, max: 4, step: .5, val: 2, fmt: v => (v / 10).toFixed(2) + ' m/s' }],
        init(s) { fresh(s, 'bean'); },
        draw(g, s, t, dt) { const P = { Kp: s.Kp, Kd: 0, v: s.v, delay: .14 }; live(s, P, dt); PO(g, s, P); if (s.locked) return; const o = score(s, P); card(g, 6.6, '仿真一整圈', o.ok ? `${fmt(o.lap, 1)} s` : '丢线', o.ok ? (o.lap < 6 ? 'green' : 'gold') : 'red', '目标：6 s 以内'); card(g, 4.3, '均方根偏差', o.ok ? `${fmt(o.rms, 1)} cm` : '—', o.ok ? (o.rms < 2 ? 'green' : 'gold') : 'red', '目标：2 cm 以内'); g.text(3.5, 7.6, s.S.fail ? '丢线，回到起点重来' : `指令：${s.S.w >= 0 ? '左' : '右'}转 ${fmt(Math.abs(s.S.w), 1)} rad/s`, { bold: 1, fs: 16, c: s.S.fail ? 'red' : 'blue' }); }
      },
      {
        sec: 'C 迷你项目', title: '第二版：加上"偏差正往哪边变"',
        q: '速度一提就丢线，缺了什么信息？',
        body: '只看偏差大小，不知道它<b>正在变大还是变小</b>。加一项变化率，就是 <b>PD（比例-微分）控制</b>：\\[\\omega=K_p\\,e+K_d\\,\\dot e\\]偏差正快速变大，就提前多打一点；正在回来，就提前收手。这一项抵消了一部分延迟，于是 0.3 m/s 也能稳住。<br>\\(\\dot e\\) 对噪声敏感，代码里先做了平滑（第 7 章的滤波）。目标：一圈 6 s 以内、偏差 2 cm 以内。达到后换"急弯"赛道：两个目标很难同时满足，减速更准但更慢，这时该回头和指导者商量需求。',
        bodyS: '倒车入库，老司机不等车身歪了才回方向，看到<b>正在往那边歪</b>就先回一点。新手只看"歪了多少"，老手还看"正往哪边歪、歪得多快"。<br>多出来的滑块就是这份提前量。先把两个目标都调绿，再换急弯试试，别只在一条路上练。',
        one: 'PD = 看偏差大小 + 看偏差变化，能抵消部分延迟。', next: '参数调好了。第二天车却不听话了，怎么查？',
        ex: { q: '\\(K_p=8,\\ K_d=1.5\\)。线在左边 2 cm，且正以每秒 10 cm 的速度靠近中心。指令是多少？', s: ['\\(e=0.2\\) dm，\\(\\dot e=-1\\) dm/s', '\\(8\\times0.2+1.5\\times(-1)=1.6-1.5=0.1\\)'], a: '约 0.1 rad/s：虽然还偏着，但已经在回来，几乎不用再打' },
        mis: '在一条赛道上把参数调到最好就交付——那只是记住了这条赛道。至少在两三种没调过的赛道上验证。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'Kp', label: '\\(K_p\\)', min: 1, max: 16, step: 1, val: 5 }, { k: 'Kd', label: '\\(K_d\\)', min: 0, max: 2.5, step: .25, val: .5 }, { k: 'v', label: '车速', min: 1, max: 5, step: .5, val: 3, fmt: v => (v / 10).toFixed(2) + ' m/s' }, { type: 'chips', k: 'tk', label: '赛道', opts: [['bean', '普通'], ['hard', '急弯'], ['oval', '椭圆']], val: 'bean', on: (v, s) => fresh(s, v) }, { type: 'chips', k: 'sl', label: '弯道减速', opts: [[0, '关'], [1, '开']], val: 0 }],
        init(s) { fresh(s, s.tk || 'bean'); },
        draw(g, s, t, dt) { const P = { Kp: s.Kp, Kd: s.Kd, v: s.v, delay: .14, slow: s.sl }; live(s, P, dt); PO(g, s, P); const o = score(s, P), a = o.ok && o.lap < 6, b = o.ok && o.rms < 2; card(g, 6.6, '仿真一整圈', o.ok ? `${fmt(o.lap, 1)} s` : '丢线', o.ok ? (a ? 'green' : 'gold') : 'red', '目标：6 s 以内'); card(g, 4.3, '均方根偏差', o.ok ? `${fmt(o.rms, 1)} cm` : '—', o.ok ? (b ? 'green' : 'gold') : 'red', '目标：2 cm 以内'); g.text(3.5, 7.6, a && b ? '两个目标都达到了' : s.S.fail ? '丢线，回到起点重来' : '还没达标，继续调', { bold: 1, fs: 17, c: a && b ? 'green' : s.S.fail ? 'red' : 'gold' }); }
      },
      {
        sec: 'C 迷你项目', title: '第二天，它不听话了',
        why: ['参数昨天还好好的，今天一开就出毛病，这是常态。', '按症状提出假设，用一个小测试去证实，比乱改参数快得多。', '日常：车总往左跑，先查胎压，不是先练手劲｜工业现场：故障树、维修手册都按"症状 → 检查 → 原因"组织'],
        q: '车不听话了，怎么一步步查出来？',
        body: '小车身上藏着<b>一个</b>故障，参数和昨天一样。先看<b>症状</b>：它怎么跑、偏差曲线长什么样。再做<b>小测试</b>，每个测试只隔离一环：<table><tr><th>测试</th><th>隔离哪一环</th></tr><tr><td>架空，线放左边</td><td>控制的方向</td></tr><tr><td>车正对线，读偏差</td><td>传感器零点</td></tr><tr><td>关掉控制直走</td><td>电机和轮子</td></tr><tr><td>量时间、量频率</td><td>延迟、断流</td></tr></table>证据够了再下判断。判对了，车会立刻恢复正常。一共五种故障，都试一遍。',
        bodyS: '小孩哭了：先看他怎么哭，再<b>一样样试</b>：摸额头、看尿布、喂奶。每试一样，就排除一种可能。<br>画面左边的车今天犯了毛病。看它怎么跑，再点几个小测试，最后说出你的判断。说对了，它马上就好。',
        one: '症状 → 假设 → 只测一环的小测试 → 修 → 再验证。', next: '修好了。怎么证明它真的可靠？',
        mis: '车偏了就去加大 Kp——如果是传感器没对正，Kp 再大也会稳稳地停在错误的位置上。先找原因，再动参数。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [L.cmds('c1', '小测试', Object.keys(TS).map(k => [TS[k][0], s => { s.nt++; s.log.push(['> ' + TS[k][0], 'blue'], ...TS[k][1](s.f)); s.res = null; }])), L.cmds('c2', '我判断是', ['sign', 'delay', 'left', 'off', 'stale'].map(k => [FT[k][1], s => { s.res = [k === s.f, k]; if (k === s.f) { s.fx = 1; s.S = start(s.T); s.tr = []; } }])), L.cmds('c3', '再来', [['换一个故障', s => s.neu()]])],
        init(s) { fresh(s, 'bean'); s.no = 0; s.neu = () => { s.f = FK[s.no++ % 5]; s.fx = 0; s.nt = 0; s.res = null; s.log = [['先看它怎么跑', 'mut']]; s.S = start(s.T); s.tr = []; s.wa = 0; }; s.neu(); },
        draw(g, s, t, dt) { const P = Object.assign({}, FB, s.fx ? {} : FT[s.f][0]); live(s, P, dt); PO(g, s, P); L.term(g, 6.95, 7.75, 2.95, 5.55, `故障 ${(s.no - 1) % 5 + 1}/5　测了 ${s.nt} 次`, s.log.slice(-13), { fs: 12.5, lh: 1.6 }); if (s.res) g.text(3.5, 7.55, s.res[0] ? `对了：${FT[s.f][1]}。${s.nt} 次测试` : `不是"${FT[s.res[1]][1]}"，再测一测`, { bold: 1, fs: 16, c: s.res[0] ? 'green' : 'red' }); else g.text(3.5, 7.55, s.S.fail ? '丢线了，重来' : '它哪里不对劲？', { bold: 1, fs: 16, c: s.S.fail ? 'red' : 'mut' }); },
        info: s => s.res && s.res[0] ? `<b>症状</b>：${FT[s.f][2]}<br><b>修法</b>：${FT[s.f][3]}` : ''
      },
      {
        sec: 'C 迷你项目', title: '20 次正式试验，写成一张表',
        q: '修好了，怎么证明它真的可靠？',
        body: '一次成功不算数。正式试验前<b>先写好方案</b>：20 次，每次随机起始偏差、传感器噪声、左右轮差异和延迟；丢线算失败；两种配置用<b>同一组</b>随机条件（第 8 章的配对）。<br>配置 A 是只有 P 的旧版（\\(K_p=10\\)，0.20 m/s），配置 B 由你调。跑完得到的这张表，可以直接放进报告：成功次数和区间、偏差和用时的均值 ± 标准差。注意偏差和用时<b>只统计成功的</b>，要在表注里写明。',
        bodyS: '驾校考试不会只看你绕一圈，要<b>换车、换天气、换路线</b>多考几次。两个学员还得考同一套题，才好比较。<br>画面里每个格子是一次考试，绿的过、红的挂。上面一排是旧版，下面一排是你调的。换几组参数，看能不能 20 次全绿。',
        one: '先定方案再试验；报次数、区间、均值 ± 标准差。', next: '项目做完了。下一个项目怎样做得更顺？',
        mis: '失败的那几次"状态不好"，不算进去——剔除数据必须有事先写好的理由，否则就是在挑结果。',
        note: '每一格都真的仿真了一整圈，随机条件的大小为设定值：起始偏差约 ±2.5 cm，左右轮差约 6%，延迟约 140 ± 15 ms。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'Kp', label: 'B 的 \\(K_p\\)', min: 2, max: 16, step: 1, val: 8 }, { k: 'Kd', label: 'B 的 \\(K_d\\)', min: 0, max: 2.5, step: .25, val: 1.5 }, { k: 'v', label: 'B 的车速', min: 1.5, max: 5, step: .5, val: 3, fmt: v => (v / 10).toFixed(2) + ' m/s' }],
        init(s) { s.T = TK.bean(); s.R = [[], []]; s.key = ''; },
        draw(g, s) {
          const PA = { Kp: 10, Kd: 0, v: 2 }, PB = { Kp: s.Kp, Kd: s.Kd, v: s.v }, k = JSON.stringify(PB); if (s.key !== k) { s.key = k; s.R[1] = []; } [PA, PB].forEach((P, j) => { if (s.R[j].length < 20) s.R[j].push(trial(s.T, P, s.R[j].length)); });
          const N = ['A：只有 P', 'B：你的参数'], C = ['orange', 'blue'], Y = [6.55, 4.75]; s.R.forEach((R, j) => { g.text(.3, Y[j] + .75, N[j], { align: 'left', bold: 1, fs: 16, c: C[j] }); range(20).forEach(i => { const o = R[i], x = .3 + i * .472; g.rect(x, Y[j] - .3, .42, .72, { fill: o ? (o.ok ? 'green' : 'red') : 'panel', fa: .55, c: o ? (o.ok ? 'green' : 'red') : 'line', w: 1.5, r: 4 }); if (o && !o.ok) g.text(x + .21, Y[j] + .06, '✗', { bold: 1, fs: 14, c: 'red', bg: false }); }); });
          const X = g.narrow ? [.75, 2.35, 4.15, 6.4, 8.65] : [1.35, 3.55, 5.55, 7.35, 9.1], H = ['配置', '成功', '95% 区间', '偏差 cm', '一圈 s']; g.rect(.2, 1.15, 9.6, 2.55, { fill: 'panel', c: 'mut', w: 1.5, r: 8 }); H.forEach((h, i) => g.text(X[i], 3.3, h, { bold: 1, fs: g.narrow ? 12 : 14, c: 'mut', bg: false })); g.line(.3, 2.95, 9.7, 2.95, { c: 'mut', w: 1.5 }); s.R.forEach((R, j) => { const ok = R.filter(o => o.ok), w = wilson(ok.length, Math.max(1, R.length)), y = 2.45 - j * .8, a = ok.map(o => o.rms), b = ok.map(o => o.lap); [j ? 'B' : 'A', `${ok.length} / ${R.length}`, `${Math.round(w[0] * 100)}–${Math.round(w[1] * 100)}%`, ok.length ? `${fmt(LA.mean(a), 2)} ± ${fmt(sdv(a), 2)}` : '—', ok.length ? `${fmt(LA.mean(b), 1)} ± ${fmt(sdv(b), 1)}` : '—'].forEach((v, i) => g.text(X[i], y, v, { fs: g.narrow ? 12 : 15, bold: 1, c: C[j], bg: false })); }); g.text(5, .65, '表注：偏差和用时只统计成功的试验，± 为标准差', { fs: 13, c: 'mut', max: 9.6 * g.ux });
        }
      },
      {
        sec: 'D 收尾', title: '复盘：时间漏在哪，下次补哪',
        q: '项目做完了，下一个项目怎样做得更顺？',
        body: '<b>复盘</b>问三件事：什么管用、哪里浪费了时间、下次具体改什么。<b>对事不对人</b>，每条改进都要写明<b>谁、何时、怎么算做到</b>。<br>时间总是漏在少数几处。画面里是一个五人小组统计的返工小时数。你只有 <b>6 小时</b>来做改进，点选几项，让下个项目省下的时间最多。看"每花 1 小时能省多少"，而不是看哪个问题最烦人。<br>同时留一份<b>个人贡献记录</b>：做了什么、对应哪些提交和文档。提交次数多不等于贡献大。',
        bodyS: '搬完家想一想：最费劲的是<b>找不到胶带</b>，还是沙发太重？下次多备两卷胶带只要几分钟，换个轻沙发要花大钱。先补又便宜又管用的漏洞。<br>画面里每条横杠是浪费掉的时间，点一下决定要不要花力气去改。只有 6 小时，怎么选省得最多？',
        one: '找出漏得最多、补得最便宜的地方，写成具体行动。', next: '全课到这里结束。选题时回到第 1 章，动手前重看第 4 章。',
        ex: { q: '问题甲：浪费 12 h，改进要 4 h，能减少一半。问题乙：浪费 5 h，改进要 1 h，能减少 80%。先做哪个？', s: ['甲省 6 h，每小时投入省 1.5 h', '乙省 4 h，每小时投入省 4 h'], a: '先做乙；时间够再做甲' },
        note: '各项小时数和减少比例是示意数据。你们自己的数据可以从看板和工时记录里统计。',
        drag: '点一行，决定要不要改进',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { s.on = [0, 0, 1, 0, 0]; },
        tap(g, s, [x, y]) { const i = Math.floor((7.35 - y) / 1.03); if (i >= 0 && i < 5) s.on[i] = !s.on[i]; },
        draw(g, s) {
          let c = 0, v = 0; g.text(.3, 7.65, '返工原因（小时）', { align: 'left', fs: 13.5, c: 'mut' }); g.text(9.7, 7.65, '改进要花 → 能省', { align: 'right', fs: 13.5, c: 'mut' }); FIX.forEach(([n, h, a, k, r, col], i) => { const y = 7.35 - i * 1.03 - .5, on = s.on[i]; if (on) { c += k; v += h * r; } g.rect(.2, y - .45, 9.6, .92, { fill: on ? 'green' : 'panel', fa: on ? .1 : .6, c: on ? 'green' : 'line', w: on ? 3 : 1.5, r: 9 }); g.rect(.35, y - .28, h * .2, .56, { fill: col, fa: .55, c: col, w: 1.5, r: 4 }); if (on) g.rect(.35 + h * .2 * (1 - r), y - .28, h * .2 * r, .56, { fill: 'green', fa: .75, c: null, r: 4 }); g.text(3.4, y, `${n}　${h} h`, { align: 'left', bold: 1, fs: 14, bg: false, dy: -9 }); g.text(3.4, y, a, { align: 'left', fs: 12.5, c: 'mut', bg: false, dy: 10 }); g.text(9.6, y, `${k} h → ${fmt(h * r, 1)} h`, { align: 'right', bold: 1, fs: 14.5, c: on ? 'green' : 'mut', bg: false }); });
          g.text(5, 1.5, `投入 ${c} / 6 小时，下次省 ${fmt(v, 1)} 小时`, { bold: 1, fs: 21, c: c > 6 ? 'red' : v > 19 ? 'green' : 'gold' }); g.text(5, .75, c > 6 ? '超出预算了，去掉一项' : v > 19 ? '这是 6 小时能换来的最好组合' : '还能更好：比一比每小时投入能省多少', { fs: 15, bold: 1, c: 'mut' });
        }
      }
    ],
    quiz: [
      { q: 'README 写完了，怎样检验最有效？', o: ['隔几天自己再从头读一遍', '数一数字数和段落够不够', '请外人照着做，你不插话', '请组长通读一遍后签字确认'], a: 2, e: '你脑子里有太多默认知识，自己读看不出缺口。最好让对方用一台全新的电脑照做。外人卡住的地方，就是缺的内容。' },
      { q: '演示有 5 个环节，每个成功率 95%。整场顺利的机会约是？', o: ['77%', '95%', '25%', '90%'], a: 0, e: '\\(0.95^5\\approx0.774\\)。减到 3 个环节就是 \\(0.857\\)。' },
      { q: '报告里写"新方法明显更稳定"。最好的改法是？', o: ['新方法在统计意义上显著地更加稳定可靠，效果十分突出', '20 次配对试验，丢线 3 次降到 0 次（表 3）', '新方法非常非常稳定，远远超过原来的旧方法', '删掉这句话，让读者自己从曲线图上看出来'], a: 1, e: '给出次数、比较对象和证据位置，读者可以自己判断。' },
      { q: '循线小车左右摆动，越摆越大，丢线。日志显示延迟从 140 ms 变成 300 ms。先做什么？', o: ['加大 Kp，让小车纠偏更快一点', '加快车速，让摆动来不及出现', '整个控制器推倒重写一遍', '降增益和车速，再查延迟来源'], a: 3, e: '增益乘延迟过大。降增益、降速是临时止血，找出延迟来源才是根治。' },
      { q: '小车跑得很稳，但始终偏在线右侧 3 cm。车正对线时读数是 +3.0 cm。原因是？', o: ['Kp 太小，纠偏的力度不够用', '传感器零点偏了 3 cm', '左轮在地面上经常打滑', '控制回路的总延迟太大了'], a: 1, e: '摆正了还读出 3 cm，说明零点错了。控制器忠实地把读数调到零，于是车停在错误的位置。' },
      { q: '正式试验 20 次，有 2 次丢线，你怀疑"那两次电池快没电了"。报告里怎么写？', o: ['照实报 18/20，写明电压和改进建议', '重跑两次，直到凑满 20 次都成功为止', '剔掉那两次，如实写成 18/18 全部成功', '不提这两次，只放成功那些次的演示视频'], a: 0, e: '失败也是结果。把原因和改进写出来，比一个漂亮的 100% 更有价值。' }
    ],
    drills: [
      { q: '小车稳稳地跑，但总偏在一边。测试记录：① 车正对线时读数 +0.1 cm；② 关掉控制直走 20 cm，车头左转了 20°；③ 延迟 140 ms，频率 50 Hz。轮距 5 cm。判断原因，算出两轮大约差百分之几，给出两种修法。', en: 'The robot drives steadily but is always offset to one side. Test record: (a) with the robot exactly centred on the line, the reading is +0.1 cm; (b) with control switched off, after driving straight for 20 cm the heading has turned 20° to the left; (c) the delay is 140 ms and the frequency 50 Hz. The wheel track is 5 cm. Determine the cause, compute by roughly what percentage the two wheels differ, and give two ways to fix it.', s: ['① 排除传感器零点，③ 排除延迟和断流；② 说明不加控制时自己会左转，左轮走得少', '两轮行程差 = 转角 × 轮距 \\(=0.349\\times5=1.75\\) cm', '相对平均行程 20 cm，差 \\(1.75/20\\approx8.7\\%\\)', '修法一：检查左轮（胎、齿轮、电压），再标定，把左轮指令乘约 1.09', '修法二：控制里加积分项，把长期不为零的偏差慢慢补掉；它治标，左轮仍要检查'], a: '左轮偏慢，约慢 8.7%；先修和标定左轮，再考虑积分项' },
      { q: '把迷你项目改成"到点导航"：差速小车从 (0, 0)、朝向 0° 开到 (2, 2) m，途中可能有障碍。① 写出用距离 \\(\\rho\\) 和方位差 \\(\\alpha\\) 的控制律，并算出第一步的指令（\\(v_{max}=0.6\\)，\\(k_\\rho=0.5\\)，\\(k_\\alpha=1.5\\)）。② 列出状态机的状态。③ 写三条可测的验收标准。', en: 'Turn the mini project into "go-to-goal navigation": a differential-drive robot drives from (0, 0) with heading 0° to (2, 2) m, possibly with obstacles on the way. (a) Write down a control law using the distance \\(\\rho\\) and the bearing error \\(\\alpha\\), and compute the first command (\\(v_{max}=0.6\\), \\(k_\\rho=0.5\\), \\(k_\\alpha=1.5\\)). (b) List the states of the state machine. (c) Write three testable acceptance criteria.', s: ['\\(\\rho=\\sqrt{4+4}=2.83\\) m，\\(\\alpha=45°=0.785\\) rad', '\\(v=\\min(0.6,\\ 0.5\\times2.83)=0.6\\)；朝向没对准时要慢，乘 \\(\\cos\\alpha\\)：\\(0.42\\) m/s', '\\(\\omega=1.5\\times0.785=1.18\\) rad/s（α 先归一到 ±180°，第 8 章）', '状态：待命、转向目标、行驶、等待障碍、绕行、到达、求助；急停随处可进', '验收：20 次中至少 18 次到达；停车误差小于 5 cm；与障碍始终保持 30 cm 以上'], a: 'v ≈ 0.42 m/s，ω ≈ 1.18 rad/s；关键是角度归一、对不准就慢、有等待超时和求助出口' },
      { q: '距离交付还有 5 天。现状：小车 10 次里成功 7 次，README 没写，报告只有大纲，演示视频没有。4 个人，每人每天 5 小时。请排一个计划，并说明你会放弃什么。', en: 'There are 5 days left until delivery. Current status: the robot succeeds in 7 out of 10 runs, no README has been written, the report exists only as an outline, and there is no demo video. There are 4 people, each with 5 hours per day. Make a plan and state what you would give up.', s: ['总量 \\(4\\times5\\times5=100\\) 小时，留 15% 缓冲，可用 85 小时', '第 1 天：全员排错半天，按录包找出 3 次失败的共同原因；同时录一段成功的视频保底', '第 2 天：修最常见的一个原因，冻结功能；一人写 README 并找外人试', '第 3 天：按写好的方案跑 20 次正式试验，当天出表和图', '第 4 天：每人写自己负责的报告部分，互相审阅；完整排练演示', '第 5 天：打标签、交付、最后排练，不改代码', '放弃：新功能、更高速度、重构'], a: '先保底（视频、可运行版本），再修最大的一个问题，然后冻结。重点是第 2 天后不再加功能' }
    ],
    summary: [
      { t: 'README', d: '七段；写给外人和全新的电脑；让人照做来检验' },
      { t: '报告与图', d: '10–20 页，论断跟证据；柱图从零开始，标单位和次数' },
      { t: '演示', d: '减环节、给重试、备视频、提前同场地排练', f: 'P=p^{\\,n}' },
      { t: '循线控制', d: 'P 看大小，D 看变化；延迟限制增益', f: '\\omega=K_p e+K_d\\dot e' },
      { t: '排错', d: '症状 → 假设 → 只测一环 → 修 → 再验证' },
      { t: '试验与复盘', d: '先定方案，失败也报；改进要有人、有时间、有标准' }
    ],
    read: [
      { b: 'progit', s: '2.6 节 Tagging', t: '交付前给版本打标签并推送' },
      { b: 'somm', s: '第 24 章 Quality management', t: '看交付物和代码怎样做评审' }
    ]
  });
})();
