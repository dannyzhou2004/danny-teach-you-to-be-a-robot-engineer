/* IN2406 第 8 章：不确定性与概率 */
(function () {
  const { clamp, seg, range, lerp } = LA, L = LIB_in2406, n3 = x => L.n(x, 3), n4 = x => L.n(x, 4);
  /* 电机：F 坏，V 振动，H 发热。给定 F，V 与 H 条件独立 */
  const PF = .1, PV = { 1: .8, 0: .1 }, PH = { 1: .5, 0: .2 }, bn = (b, p) => b ? p : 1 - p, J = (f, v, h) => bn(f, PF) * bn(v, PV[f]) * bn(h, PH[f]);
  const VH = [[1, 1], [1, 0], [0, 1], [0, 0]], CELL = []; [1, 0].forEach(f => VH.forEach(([v, h]) => CELL.push({ f, v, h, p: J(f, v, h) })));
  const sumP = fn => CELL.filter(fn).reduce((a, c) => a + c.p, 0), X0 = 1.9, CW = 1.95, Y0 = 6.1, CH = 1.25;
  const joint = (g, st, o = {}) => { VH.forEach(([v, h], j) => g.text(X0 + (j + .5) * CW, Y0 + .32, `${v ? '振动' : '不振'}，${h ? '发热' : '不热'}`, { fs: 14, bold: 1, c: 'mut' }));['坏 F', '好 ¬F'].forEach((z, i) => g.text(X0 - .85, Y0 - (i + .5) * CH, z, { bold: 1, fs: 16, c: i ? 'green' : 'red' })); CELL.forEach((c, i) => { const r = Math.floor(i / 4), j = i % 4, x = X0 + j * CW, y = Y0 - (r + 1) * CH, q = st(c, i) || {}; g.rect(x + .03, y + .03, CW - .06, CH - .06, { fill: q.fill || 'panel', fa: q.fa == null ? 1 : q.fa, c: q.c || 'line', w: q.w || 1.5, r: 7, a: q.a == null ? 1 : q.a }); g.text(x + CW / 2, y + CH / 2, q.t || n3(c.p), { fs: 19, bold: 1, bg: false, c: q.tc || 'ink', a: q.a == null ? 1 : q.a }); }); void o; };
  const hit = ([x, y]) => { const j = Math.floor((x - X0) / CW), r = Math.floor((Y0 - y) / CH); return j >= 0 && j < 4 && r >= 0 && r < 2 ? r * 4 + j : -1; };
  /* 马赛克图：横向是 V，纵向是 H */
  const mosaic = (g, x, y, w, h, pv, h1, h0, o = {}) => { const wv = w * pv; [[x, wv, h1, 1], [x + wv, w - wv, h0, 0]].forEach(([X, W, p, v]) => { g.rect(X, y, W, h, { fill: 'panel', c: 'ink', w: 2 }); g.rect(X, y, W, h * p, { fill: v ? 'orange' : 'sky', fa: .65, c: 'ink', w: 2 }); if (W > .5) g.text(X + W / 2, y + h * p / 2, n3(p), { bold: 1, fs: 15, bg: false }); else g.text(X + W / 2, y + h * p, n3(p), { bold: 1, fs: 14, dy: -11 }); }); g.text(x + wv / 2, y - .02, o.a || '振动', { dy: 13, fs: 13, bold: 1, c: 'orange' }); g.text(x + wv + (w - wv) / 2, y - .02, o.b || '不振动', { dy: 13, fs: 13, bold: 1, c: 'blue' }); };

  const CAU = ['电机坏', '缺润滑油', '正常'], PRI = [.05, .15, .8], SYM = ['振动', '发热', '异响', '电流高'], LIK = [[.8, .5, .4, .9], [.5, .6, .9, .3], [.1, .2, .05, .05]];
  const nb = o => { const u = CAU.map((_, c) => o.reduce((a, x, i) => a * (x === 1 ? LIK[c][i] : x === 0 ? 1 - LIK[c][i] : 1), PRI[c])), z = LA.sum(u); return { u, z, p: u.map(q => q / z) }; };

  RCI.chapter(8, {
    title: '不确定性与概率', en: 'Uncertainty and Probability',
    intro: { need: '小数和分数的加减乘除。知道概率是 0 到 1 之间的数就行。', goals: ['从联合分布表算出任意边缘概率和条件概率', '熟练使用乘法规则、链式法则、归一化', '判断独立与条件独立，并数出能省多少参数', '用贝叶斯公式从"原因→现象"反推"现象→原因"', '手算朴素贝叶斯的多证据诊断'] },
    steps: [
      {
        sec: 'A 基础', title: '为什么非真即假不够用',
        why: ['"振动就是坏了"：错，也可能只是没拧紧。例外永远列不完。', '用 0 到 1 之间的数表示相信的程度，就能在信息不全时也作出合理的决定。', '日常：天气预报说"降水概率 70%"｜工业现场：预测性维护系统给每台设备一个故障概率，超过某个值才派人'],
        q: '逻辑规则总有例外，怎么办？',
        body: R`用逻辑写诊断规则会碰壁：<ul><li><b>太繁琐</b>（laziness）：例外列不完</li><li><b>理论无知</b>：没有完整的机理</li><li><b>实际无知</b>：有机理，也没法测全所有数据</li></ul><b>概率</b>把这些无知概括成一个<b>信念度</b>（degree of belief）。它不是说世界本身半真半假，而是说在现有信息下有多相信。<br>画面是 500 台电机的统计。切换两条"规则"，看各有多少例外。`,
        bodyS: '妈妈看到你咳嗽，会说"多半是着凉了"，不会说"一定是着凉"。<b>"多半"两个字很有用</b>：它承认可能出错，又足够让她去倒一杯热水。<br>画面里每个点是一台电机，红的是坏了的，蓝框里的在振动。"振动就是坏"：蓝框里还有许多不红的。"坏就会振动"：框外也有几个红的。两条规则都不成立，只能说"多半"。',
        one: '概率 = 在现有信息下，有多相信一件事。', next: '这个"相信的程度"，要守什么规矩？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'r', label: '规则', opts: [['a', '振动 ⇒ 坏'], ['b', '坏 ⇒ 振动']], val: 'a' }],
        draw(g, s, t) { const u = .34; let id = 0; const cnt = [40, 45, 10, 405], grp = [[1, 1], [0, 1], [1, 0], [0, 0]]; const lx = .65 - u / 2, m1 = lx + 4 * u, m2 = lx + 5 * u, ty = 8.02, my = ty - 5 * u, by = ty - 20 * u; g.poly([[lx, ty], [m2, ty], [m2, my], [m1, my], [m1, by], [lx, by]], { fill: 'sky', fa: .25, c: 'blue', w: 3 }); cnt.forEach((c, k) => range(c, () => { const i = id++, x = .65 + Math.floor(i / 20) * u, y = 8.02 - (i % 20 + .5) * u, [f, v] = grp[k], ex = s.r === 'a' ? v && !f : f && !v; g.dot(x, y, { r: ex ? 7.5 : 5.5, c: f ? 'red' : 'gray', a: ex ? 1 : f ? .85 : v ? .8 : .35 }); if (ex) g.circle(x, y, .14 + .02 * Math.sin(t * 4), { c: 'orange', w: 2.5 }); })); g.text(1.2, .95, '振动 85 台', { bold: 1, c: 'blue', fs: 14 }); g.text(5.6, .95, '不振动 415 台', { bold: 1, c: 'mut', fs: 14 }); L.note(g, 5, .4, s.r === 'a' ? '振动的 85 台里，45 台其实没坏：只有 47% 坏了' : '坏的 50 台里，10 台不振动：只有 80% 振动', { c: 'orange', fs: 16 }); }
      },
      {
        sec: 'A 基础', title: '概率的语言和三条公理',
        q: '"相信的程度"要守什么规矩？',
        body: R`<b>样本空间</b> \(\Omega\)：所有可能的世界，互不重叠。<b>随机变量</b>：如 F（坏不坏），取值有真有假；也可以有多个值。命题就是一组世界，概率是这组世界的概率之和。<ol><li>\(0\le P(\omega)\le1\)</li><li>\(\sum_{\omega}P(\omega)=1\)</li><li>\(P(A\lor B)=P(A)+P(B)-P(A\land B)\)</li></ol>推论：\(P(\lnot A)=1-P(A)\)。<br>写法：\(P(a)\) 是一个数，粗体 \(\mathbf P(A)\) 是整个分布，如 \(\langle0.1,0.9\rangle\)。`,
        bodyS: '把"所有可能"当成一根长 1 米的木尺。上午下雨占一段，下午下雨占一段，两段可能<b>重叠</b>（全天都下）。想知道"今天会不会下雨"，把两段加起来，但重叠的部分量了两次，<b>要减掉一次</b>。<br>拖动三个滑块。如果三个数自相矛盾，画面会变红：这样的"信念"没法成立。',
        one: '总和为 1；"或"要减去重叠的部分。', next: '变量一多，怎样把所有可能都写下来？',
        ex: { q: 'P(上午下雨)=0.4，P(下午下雨)=0.35，P(都下)=0.15。求全天无雨的概率。', s: ['P(至少一次) = 0.4 + 0.35 − 0.15 = 0.6', 'P(无雨) = 1 − 0.6'], a: '0.4' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'a', label: 'P(A)', min: 0, max: 1, step: .05, val: .4 }, { k: 'b', label: 'P(B)', min: 0, max: 1, step: .05, val: .35 }, { k: 'c', label: 'P(A ∧ B)', min: 0, max: 1, step: .05, val: .15 }],
        draw(g, s) { const { a, b, c } = s, u = a + b - c, ok = c <= Math.min(a, b) + 1e-9 && u <= 1 + 1e-9, x = p => .6 + p * 8.8; g.rect(x(0), 3.6, 8.8, 1.2, { fill: 'panel', c: 'ink', w: 2 }); g.text(5, 7.4, '所有可能的世界 = 长度 1', { c: 'mut', fs: 15 }); g.line(x(0), 7, x(1), 7, { c: 'mut', w: 2 }); const bx = ok ? a - c : 0; g.rect(x(0), 5.6, 8.8 * a, .8, { fill: 'blue', fa: .4, c: 'blue', w: 3, r: 5 }); g.text(x(a / 2), 6, 'A：上午下雨 ' + n3(a), { bold: 1, fs: 14.5, bg: false }); if (ok) { g.rect(x(bx), 2, 8.8 * b, .8, { fill: 'orange', fa: .4, c: 'orange', w: 3, r: 5 }); g.text(x(bx + b / 2), 2.4, 'B：下午下雨 ' + n3(b), { bold: 1, fs: 14.5, bg: false }); g.rect(x(0), 3.6, 8.8 * u, 1.2, { fill: 'green', fa: .25, c: 'green', w: 3 }); if (c > 0) { g.rect(x(a - c), 3.6, 8.8 * c, 1.2, { fill: 'purple', fa: .4, c: 'purple', w: 2 }); g.line(x(a - c), 6.4, x(a - c), 2, { c: 'purple', w: 1.5, dash: [5, 5] }); g.line(x(a), 6.4, x(a), 2, { c: 'purple', w: 1.5, dash: [5, 5] }); if (c >= .1) g.text(x(a - c / 2), 4.2, '重叠', { bold: 1, bg: false, c: 'purple' }); } if (1 - u > .12) g.text(x((1 + u) / 2), 4.2, '无雨 ' + n3(1 - u), { bg: false, bold: 1, c: 'mut' }); g.text(5, 1, `P(A ∨ B) = ${n3(a)} + ${n3(b)} − ${n3(c)} = ${n3(u)}`, { bold: 1, fs: 19, c: 'green' }); } else { g.text(5, 4.2, c > Math.min(a, b) + 1e-9 ? '重叠比其中一段还长' : '合起来超过了 1', { bold: 1, fs: 18, c: 'red' }); g.text(5, 1, '这组数不可能是概率', { bold: 1, fs: 19, c: 'red' }); } }
      },
      {
        sec: 'A 基础', title: '联合分布：一张表装下全部',
        g: { q: '20 个真假变量，联合分布表要写多少个数？', o: ['40 个', '400 个', '约一百万个'], a: 2, why: R`每多一个变量，格子数翻倍：\(2^{20}=1\,048\,576\)。因为总和为 1，可以少写一个，但还是一百万个。` },
        q: '怎样把所有可能都写下来？',
        body: R`<b>全联合分布</b>（full joint distribution）给每个可能的世界一个概率。电机例子有 3 个真假变量：坏 F、振动 V、发热 H，共 \(2^3=8\) 格，总和为 1。<br>任何命题的概率 = <b>它成立的那些格子加起来</b>。例如\[P(F\lor V)=0.04+0.04+0.01+0.01+0.018+0.072=0.19\]点格子自己加加看。<br>表能回答一切问题，代价是 n 个真假变量要 \(2^n\) 格。`,
        bodyS: '想象一个抽屉柜，每个抽屉对应一种情形：坏而且振动而且发热、坏而且振动但不热……一共 8 个抽屉。1000 颗豆子按可能性分进去。<b>想知道"坏了"有多大可能？把写着"坏"的抽屉里的豆子数一数</b>。<br>点几个抽屉，下面会报总数。这个柜子什么问题都能答，毛病是变量一多，抽屉多得放不下。',
        one: '任何命题的概率 = 它成立的格子相加。', next: '只关心其中一个变量，怎样从大表得到小表？',
        ex: { q: '用这张表求 P(坏 且 不振动) 和 P(振动 或 发热)。', s: ['P(F ∧ ¬V) = 0.01 + 0.01 = 0.02', 'P(V ∨ H) = 1 − P(¬V ∧ ¬H) = 1 − (0.01 + 0.648)'], a: '0.02 和 0.342。"或"的问题常常用"全都不"来反着算更快。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点格子：选中 / 取消', knobs: [{ type: 'chips', k: 'p', label: '命题', opts: [['f', 'F'], ['v', 'V'], ['fv', 'F ∨ V'], ['nn', '¬V ∧ ¬H'], ['0', '清空']], val: 'fv', on: (v, s) => { const f = { f: c => c.f, v: c => c.v, fv: c => c.f || c.v, nn: c => !c.v && !c.h, 0: () => 0 }[v]; s.on = CELL.map(c => f(c) ? 1 : 0); } }],
        init(s) { s.on = CELL.map(c => c.f || c.v ? 1 : 0); }, tap(g, s, p) { const i = hit(p); if (i >= 0) s.on[i] = s.on[i] ? 0 : 1; },
        draw(g, s) { joint(g, (c, i) => s.on[i] && !s.locked ? { fill: 'gold', fa: .4, c: 'orange', w: 4 } : {}); g.text(5, 7.4, '电机：坏 F、振动 V、发热 H', { bold: 1, fs: 17 }); if (s.locked) return; const q = CELL.filter((_, i) => s.on[i]), tot = q.reduce((a, c) => a + c.p, 0); g.text(5, 2.6, q.length ? q.map(c => n3(c.p)).join(' + ') : '还没选', { fs: 16, c: 'mut', max: 9.4 * g.ux }); g.text(5, 1.8, `= ${n3(tot)}`, { bold: 1, fs: 28, c: 'orange' }); g.rect(1, .7, 8, .5, { fill: 'panel', c: 'ink', w: 1.5 }); g.rect(1, .7, 8 * tot, .5, { fill: 'orange', c: null }); }
      },
      {
        sec: 'A 基础', title: '边缘化：把不关心的加掉',
        q: '只关心一个变量，怎样从大表得到小表？',
        body: R`<b>边缘化</b>（marginalization，也叫 summing out）：对不关心的变量的所有取值求和：\[P(y)=\sum_z P(y,z)\]例如\[P(V)=0.04+0.04+0.018+0.072=0.17\]配合条件概率写，叫<b>全概率公式</b>（conditioning）：\[P(y)=\sum_z P(y\mid z)\,P(z)\]同一个数：\(P(V)=0.8\times0.1+0.1\times0.9=0.17\)。<br>切换要保留的变量，看哪几格合并。`,
        bodyS: '成绩单上有每个班每个人的分数。校长只想看各班总分，就把每班的一行<b>加起来写在边上</b>，"边缘"这个名字就是这么来的。<br>画面里保留"振动"时，颜色相同的格子合并成一个数。不管从哪边加，最后所有小数加起来还是 1。',
        one: '不关心的变量，把它的每个取值都加进来。', next: '已经知道它在振动，坏的可能性变成多少？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'v', label: '只保留', opts: [['f', '坏 F'], ['v', '振动 V'], ['h', '发热 H']], val: 'v' }],
        draw(g, s, t) { const k = s.v, nm = { f: ['F', '¬F'], v: ['V', '¬V'], h: ['H', '¬H'] }[k]; g.text(5, 7.4, `把另外两个变量加掉，只留 ${nm[0]}`, { bold: 1, fs: 17 }); joint(g, c => ({ fill: c[k] ? 'orange' : 'blue', fa: .3, c: c[k] ? 'orange' : 'blue', w: 3 })); const a = seg(t, .4, 1.6);[1, 0].forEach((b, i) => { const p = sumP(c => !!c[k] === !!b), y = 2.4 - i * 1.15; g.rect(2.2, y - .38, 6.2, .76, { fill: 'panel', c: 'line', w: 1.5, r: 5 }); g.rect(2.2, y - .38, 6.2 * p * a, .76, { fill: b ? 'orange' : 'blue', fa: .7, c: null, r: 5 }); g.text(2, y, `P(${nm[i]})`, { align: 'right', bold: 1, fs: 17, c: b ? 'orange' : 'blue' }); g.text(8.6, y, n3(p), { align: 'left', bold: 1, fs: 18 }); }); g.text(5, .4, '两个数加起来等于 1', { c: 'mut', fs: 14 }); }
      },
      {
        sec: 'A 基础', title: '条件概率：看到证据，缩小世界',
        q: '已知它在振动，坏的可能性是多少？',
        body: R`<b>条件概率</b>：已知 b 发生，只看 b 成立的世界，再重新归一：\[P(a\mid b)=\frac{P(a\land b)}{P(b)},\quad P(b)>0\]例：\(P(F\mid V)=\dfrac{0.08}{0.17}\approx0.471\)。先验 0.1，看到振动后升到 0.471。<br><b>归一化</b>写法：\(\mathbf P(F\mid v)=\alpha\,\mathbf P(F,v)\)，\(\alpha\) 是让总和为 1 的常数。先算 \(\langle0.08,0.09\rangle\)，再除以总和 0.17，不必单独求 \(P(v)\)。`,
        bodyS: '找一个朋友，他在 8 个房间中的某一间，每间可能性不同。有人告诉你"他在有窗的房间"。没窗的房间全部划掉，剩下的<b>按原来的比例放大</b>，直到加起来又是 1。<br>画面里点选证据，不符合的格子变灰，剩下的除以总和。证据没有让剩下的格子互相改变比例，只是整体放大。',
        one: '划掉不符的世界，剩下的按比例放大到总和 1。', next: '反过来，能不能用条件概率拼出联合概率？',
        mis: 'P(a|b) 和 P(b|a) 是一回事——坏的电机 80% 振动，但振动的电机只有约 47% 是坏的。',
        ex: { q: '求 P(F | V, H) 和 P(F | H)。', s: ['P(F,V,H)=0.04，P(¬F,V,H)=0.018，总和 0.058', '0.04 / 0.058 ≈ 0.690', 'P(F,H)=0.04+0.01=0.05，P(¬F,H)=0.018+0.162=0.18，总和 0.23', '0.05 / 0.23 ≈ 0.217'], a: 'P(F|V,H) ≈ 0.690，P(F|H) ≈ 0.217。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'e', label: '看到', opts: [['0', '什么都没看'], ['v', '振动'], ['h', '发热'], ['vh', '振动又发热'], ['nv', '不振动']], val: 'v' }],
        draw(g, s, t) { const ok = { 0: () => 1, v: c => c.v, h: c => c.h, vh: c => c.v && c.h, nv: c => !c.v }[s.e], z = sumP(ok), a = seg(t, 1, 2), f = sumP(c => c.f && ok(c)); joint(g, c => ok(c) ? { fill: c.f ? 'red' : 'green', fa: .25, c: c.f ? 'red' : 'green', w: 3, t: a < 1 ? n3(c.p) : n3(c.p / z) } : { a: .22 }); g.text(5, 7.4, a < 1 ? '划掉不符合证据的格子' : `剩下的除以总和 ${n3(z)}`, { bold: 1, fs: 17, c: 'purple' }); [['看之前 P(F)', PF, 2.5], ['看之后 P(F | 证据)', f / z, 1.4]].forEach(([l, p, y], i) => { const w = 5.4; g.text(3.2, y, l, { align: 'right', bold: 1, fs: 14.5 }); g.rect(3.4, y - .35, w, .7, { fill: 'green', fa: .25, c: 'line', w: 1.5, r: 4 }); g.rect(3.4, y - .35, w * (i ? lerp(PF, p, a) : p), .7, { fill: 'red', fa: .75, c: null, r: 4 }); g.text(8.95, y, n3(i ? lerp(PF, p, a) : p), { align: 'left', bold: 1, fs: 18, c: 'red' }); }); g.text(5, .5, `${n3(f)} ÷ ${n3(z)} = ${n3(f / z)}`, { c: 'mut', fs: 15, bold: 1 }); }
      },
      {
        sec: 'B 规则', title: '乘法规则和链式法则',
        q: '能不能用条件概率拼出联合概率？',
        body: R`把定义移项，得到<b>乘法规则</b>（product rule）：\[P(a\land b)=P(a\mid b)\,P(b)\]反复使用，得到<b>链式法则</b>（chain rule）：\[P(x_1,\dots,x_n)=\prod_{i=1}^{n}P(x_i\mid x_1,\dots,x_{i-1})\]例：\(P(F,V,H)=P(F)P(V\mid F)P(H\mid F,V)=0.1\times0.8\times0.5=0.04\)。<br>它对<b>任何次序</b>都成立，不需要独立假设。下一章的贝叶斯网络就建立在它上面。`,
        bodyS: '抽奖分三关：第一关过的可能是 1/10，过了第一关，第二关过的可能是 8/10，都过了，第三关是一半。全过的可能就是<b>三个数连乘</b>。<br>画面是一棵分岔树，每走一步乘上路边的数，走到最右边，就得到联合表里那一格。八条路的结果加起来正好是 1。',
        one: '一步步乘条件概率，就得到联合概率。', next: '有些变量彼此无关，能不能省掉条件？',
        ex: { q: '袋里 5 红 3 蓝，不放回地摸三次。求"红、红、蓝"的概率。', s: ['P(红)=5/8', 'P(红|红)=4/7', 'P(蓝|红红)=3/6'], a: '5/8 × 4/7 × 3/6 = 60/336 = 5/28 ≈ 0.179' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav('沿哪条路')],
        draw(g, s, t) { const k = L.k(s, t, 8, 1.5), y3 = i => 7.35 - i * .93, y2 = i => (y3(2 * i) + y3(2 * i + 1)) / 2, y1 = i => (y2(2 * i) + y2(2 * i + 1)) / 2, y0 = (y1(0) + y1(1)) / 2, cur = CELL[k], X = [.7, 3, 5.4, 7.7], ln = (x1, a, x2, b, on, l) => { g.line(x1, a, x2, b, { c: on ? 'orange' : 'line', w: on ? 5 : 2 }); g.text(lerp(x1, x2, .6), lerp(a, b, .6), l, { fs: on ? 15 : 13, bold: on, c: on ? 'orange' : 'mut' }); };[1, 0].forEach((f, i) => { const A = cur.f === f; ln(X[0], y0, X[1], y1(i), A, n3(bn(f, PF)));[1, 0].forEach((v, j) => { const B = A && cur.v === v, id = i * 2 + j; ln(X[1], y1(i), X[2], y2(id), B, n3(bn(v, PV[f])));[1, 0].forEach((h, m) => ln(X[2], y2(id), X[3], y3(id * 2 + m), B && cur.h === h, n3(bn(h, PH[f])))); g.node(X[2], y2(id), v ? 'V' : '¬V', { r: 17, fs: 13.5, fill: B ? 'orange' : 'panel', tc: B ? 'white' : 'ink', c: 'ink' }); }); g.node(X[1], y1(i), f ? 'F' : '¬F', { r: 19, fs: 15, fill: A ? 'orange' : 'panel', tc: A ? 'white' : 'ink', c: 'ink' }); }); g.dot(X[0], y0, { r: 8, c: 'ink' }); CELL.forEach((c, i) => { const on = i === k; g.node(X[3], y3(i), c.h ? 'H' : '¬H', { r: 14, fs: 12.5, fill: on ? 'orange' : 'panel', tc: on ? 'white' : 'ink', c: 'ink' }); g.text(8.2, y3(i), n3(c.p), { align: 'left', bold: 1, fs: on ? 18 : 15, c: on ? 'orange' : 'ink' }); }); g.text(5.2, .28, `${n3(bn(cur.f, PF))} × ${n3(bn(cur.v, PV[cur.f]))} × ${n3(bn(cur.h, PH[cur.f]))} = ${n3(cur.p)}`, { bold: 1, fs: 17, c: 'orange' }); }
      },
      {
        sec: 'B 规则', title: '独立：互不影响',
        q: '有些变量彼此无关，能省掉什么？',
        body: R`<b>独立</b>（independence）：知道 b，对 a 的看法不变：\[P(a\mid b)=P(a)\iff P(a\land b)=P(a)\,P(b)\]画面是马赛克图：横宽是振动的概率，彩色高度是发热的条件概率。<b>两列一样高，就是独立</b>。<br>n 个互相独立的真假变量只要 n 个数，而不是 \(2^n-1\) 个。可惜完全独立很少见：振动和发热就不独立，\(P(V,H)=0.058\)，而 \(P(V)P(H)=0.17\times0.23=0.0391\)。`,
        bodyS: '抛硬币的结果，跟今天下不下雨没有关系：下雨天正面一半，晴天正面也是一半。点"下雨与硬币"，画面里左右两列的彩色一样高。<br>可振动和发热不是这样：在振动的电机里，发热的占三成多；不振动的里，只有两成。知道一个，就会改变对另一个的看法，因为它们<b>背后有同一个原因</b>。',
        one: '独立：P(a, b) = P(a)·P(b)，两列一样高。', next: '不独立的两个现象，背后有共同原因，能不能还是省一点？',
        ex: { q: '4 个独立的真假变量，需要几个数？不作任何假设呢？', s: ['独立：每个变量 1 个数，共 4 个', R`一般：\(2^4-1=15\) 个`], a: '4 对 15。变量到 20 个时，是 20 对 1 048 575。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'e', label: '例子', opts: [['a', '下雨与硬币'], ['b', '振动与发热']], val: 'b' }],
        draw(g, s) { const b = s.e === 'b', pv = b ? sumP(c => c.v) : .3, h1 = b ? sumP(c => c.v && c.h) / pv : .5, h0 = b ? sumP(c => !c.v && c.h) / (1 - pv) : .5, ph = pv * h1 + (1 - pv) * h0; mosaic(g, 1.6, 2.4, 6.8, 4.8, pv, h1, h0, b ? {} : { a: '下雨', b: '不下雨' }); g.line(1.4, 2.4 + 4.8 * ph, 8.6, 2.4 + 4.8 * ph, { c: 'purple', w: 3, dash: [8, 6] }); g.text(8.65, 2.4 + 4.8 * ph, `整体 ${n3(ph)}`, { align: 'left', bold: 1, c: 'purple', fs: 14 }); g.text(1.3, 4.8, b ? '彩色 = 发热' : '彩色 = 正面', { fs: 13, c: 'mut', rot: Math.PI / 2 }); g.text(5, 1.3, `P(${b ? 'V, H' : '雨, 正'}) = ${n4(pv * h1)}，　P·P = ${n3(pv)} × ${n3(ph)} = ${n4(pv * ph)}`, { bold: 1, fs: 16.5 }); L.note(g, 5, .55, b ? '两列不一样高：不独立' : '两列一样高：独立', { c: b ? 'red' : 'green', fs: 17 }); }
      },
      {
        sec: 'B 规则', title: '知道原因以后，现象之间还有牵连吗',
        g: { q: '已经确定电机坏了。这时再告诉你"它在振动"，你对"它发热"的看法会变吗？', o: ['会，发热的可能性变大', '不会，看法和原来一样', '会，发热的可能性变小'], a: 1, why: '振动本来是通过"多半坏了"来提示发热的。既然已经知道坏了，这条线索就用完了。在这个模型里，发热的概率就是 0.5，振不振动都一样。' },
        q: '有共同原因时，能省一点吗？',
        body: R`<b>条件独立</b>（conditional independence）：给定 F 后，V 与 H 独立：\[P(V,H\mid F)=P(V\mid F)\,P(H\mid F)\]等价地 \(P(H\mid F,V)=P(H\mid F)\)。画面按 F 拆成两幅马赛克图，<b>每一幅里</b>两列都一样高；合在一起却不一样高。<br>参数：\(P(F)\)、\(P(V\mid F)\)、\(P(V\mid\lnot F)\)、\(P(H\mid F)\)、\(P(H\mid\lnot F)\)，共 5 个，而不是 7 个。一个原因、n 个现象时是 \(2n+1\) 个，从指数降到线性。`,
        bodyS: '地上湿和路人打伞总是一起出现，好像有关系。其实都是<b>因为下雨</b>。一旦你抬头看见在下雨，"地湿"对"有没有人打伞"就不再提供新消息了。<br>画面左边只看坏的电机，右边只看好的。每一幅里左右两列一样高。它俩的"关系"，全是由坏和好的比例混合出来的。',
        one: '知道共同原因后，几个现象互不提供新信息。', next: '我们知道"坏会导致振动"，怎样反过来问"振动说明坏"？',
        mis: '条件独立就是独立——两者互不包含。V 与 H 给定 F 后独立，但不给定时不独立。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'm', label: '看', opts: [['s', '按 F 拆开'], ['a', '合在一起']], val: 's' }],
        draw(g, s) { if (s.locked) { const wv = 6 * PV[1]; g.text(5, 7.4, '只看坏的电机 F', { bold: 1, fs: 17, c: 'red' }); [[2, wv, '振动', 'orange'], [2 + wv, 6 - wv, '不振动', 'blue']].forEach(([X, W, n, c]) => { g.rect(X, 2.4, W, 4.6, { fill: 'panel', c: 'ink', w: 2 }); g.text(X + W / 2, 4.7, '？', { bold: 1, fs: 24, c: 'purple', bg: false }); g.text(X + W / 2, 2.38, n, { dy: 13, fs: 13, bold: 1, c }); }); L.note(g, 5, .9, '两列里，发热各占多少？', { c: 'purple', fs: 17 }); return; } if (s.m === 'a') { const pv = sumP(c => c.v); mosaic(g, 2, 2.4, 6, 4.6, pv, sumP(c => c.v && c.h) / pv, sumP(c => !c.v && c.h) / (1 - pv)); g.text(5, 7.4, '所有电机', { bold: 1, fs: 17 }); L.note(g, 5, .9, '两列不一样高：不独立', { c: 'red', fs: 17 }); return; } [[1, .5, '只看坏的 F（占 10%）', 'red'], [0, 5.3, '只看好的 ¬F（占 90%）', 'green']].forEach(([f, x, z, c]) => { mosaic(g, x, 2.6, 4.2, 4, PV[f], PH[f], PH[f]); g.text(x + 2.1, 7.1, z, { bold: 1, fs: 16, c }); g.text(x + 2.1, 1.7, `P(V,H | ${f ? 'F' : '¬F'}) = ${n3(PV[f])} × ${n3(PH[f])} = ${n3(PV[f] * PH[f])}`, { bold: 1, fs: 14.5 }); }); L.note(g, 5, .75, '每一幅里两列都一样高：给定 F 后独立', { c: 'green', fs: 17 }); }
      },
      {
        sec: 'C 贝叶斯', title: '贝叶斯公式：从现象反推原因',
        why: ['手册上写的是"坏的零件有 90% 会报警"，而你想知道的是"报警的零件有多少是坏的"。', '贝叶斯公式把方向倒过来，机器人的感知几乎都靠它。', '日常：体检某项呈阳性，想知道自己真得病的可能有多大｜工业现场：视觉质检报警后，真正有缺陷的比例'],
        g: { q: '2% 的零件是坏的。坏零件 90% 会报警，好零件 5% 会误报。现在报警了，它真坏的可能性大约是？', o: ['约 90%', '约 50%', '约 27%'], a: 2, why: '1000 个零件：20 个坏的里 18 个报警；980 个好的里 49 个误报。报警的 67 个中只有 18 个真坏，约 27%。好零件太多，误报也就多。' },
        q: '怎样从"坏→振动"反推"振动→坏"？',
        body: R`乘法规则写两遍，再相除，得到<b>贝叶斯公式</b>（Bayes' rule）：\[P(c\mid e)=\frac{P(e\mid c)\,P(c)}{P(e)}=\alpha\,P(e\mid c)\,P(c)\]<ul><li>\(P(c)\)：<b>先验</b>（prior），看到证据之前</li><li>\(P(e\mid c)\)：<b>似然</b>（likelihood），原因导致现象，通常较稳定、好测</li><li>\(P(c\mid e)\)：<b>后验</b>（posterior）</li><li>\(P(e)=\sum_c P(e\mid c)P(c)\)：归一化</li></ul>忽略先验是最常见的错误（base rate fallacy）。`,
        bodyS: '村里 1000 个人，只有 20 个是真侦探。真侦探 90% 会戴帽子，普通人也有 5% 戴帽子。迎面来了个戴帽子的，他是侦探吗？<br>数一数：18 个侦探戴帽子，可普通人里也有 49 个戴帽子。<b>67 顶帽子下面，只有 18 个是侦探</b>。<br>拖动"坏的比例"，看它从 2% 变大时，报警才越来越可信。',
        one: R`后验 ∝ 似然 × 先验：\(P(c\mid e)=\alpha P(e\mid c)P(c)\)。`, next: '又来了第二条证据，怎么继续更新？',
        ex: { q: '用公式重算上面的 27%。', s: ['P(坏)P(报|坏) = 0.02 × 0.9 = 0.018', 'P(好)P(报|好) = 0.98 × 0.05 = 0.049', '总和 P(报) = 0.067', '0.018 / 0.067 ≈ 0.269'], a: '约 0.269' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'p', label: '坏的比例（先验）', min: .005, max: .5, step: .005, val: .02, fmt: v => L.n(v * 100, 1) + '%' }, { k: 'd', label: '坏的会报警', min: .5, max: 1, step: .01, val: .9, fmt: v => Math.round(v * 100) + '%' }, { k: 'f', label: '好的误报', min: 0, max: .3, step: .01, val: .05, fmt: v => Math.round(v * 100) + '%' }],
        draw(g, s) { const nb0 = Math.round(1000 * s.p), a = Math.round(1000 * s.p * s.d), b = Math.round(1000 * (1 - s.p) * s.f), u = .176, W = 50; range(1000, i => { const x = .65 + (i % W) * u, y = 7.55 - Math.floor(i / W) * u * 1.12, bad = i < nb0, al = bad ? i < a : i >= 1000 - b; g.dot(x, y, { r: al && !s.locked ? 6 : 4, c: bad ? 'red' : al && !s.locked ? 'orange' : 'gray', a: al && !s.locked ? 1 : bad ? .75 : .35 }); }); g.text(5, 3.25, '1000 个零件', { c: 'mut', fs: 13.5 }); if (s.locked) return; const post = s.p * s.d / (s.p * s.d + (1 - s.p) * s.f); g.text(1, 2.55, '报警的：', { bold: 1, align: 'left' }); const w = 6.2, q = a / Math.max(1, a + b); g.rect(2.4, 2.2, w * q, .7, { fill: 'red', c: null, r: 3 }); g.rect(2.4 + w * q, 2.2, w * (1 - q), .7, { fill: 'orange', c: null, r: 3 }); g.text(2.4 + w / 2, 1.75, `真坏 ${a} 个（红）　误报 ${b} 个（橙）`, { bold: 1, fs: 15 }); g.text(5, g.narrow ? .75 : .85, `P(坏 | 报警) = ${n4(s.p * s.d)} ÷ (${n4(s.p * s.d)} + ${n4((1 - s.p) * s.f)})${g.narrow ? '\n' : ' '}= ${n3(post)}`, { bold: 1, fs: g.narrow ? 15 : 19, c: 'red' }); }
      },
      {
        sec: 'C 贝叶斯', title: '证据一条条来，信念一步步改',
        q: '又来了第二条证据，怎么继续更新？',
        body: R`两条证据在给定原因时条件独立，就能<b>逐条</b>更新：\[P(F\mid v,h)=\alpha\,P(h\mid F)\,\underbrace{P(v\mid F)P(F)}_{\propto\,P(F\mid v)}\]上一步的后验就是下一步的先验。先看振动还是先看发热，结果一样。<br>手算用<b>胜算</b>（odds）更快，\(o=\dfrac{P(F)}{P(\lnot F)}\)，每条证据乘一个<b>似然比</b>：\[\tfrac{0.1}{0.9}\times\tfrac{0.8}{0.1}\times\tfrac{0.5}{0.2}=\tfrac{20}{9}\ \Rightarrow\ P=\tfrac{20}{29}\approx0.690\]`,
        bodyS: '天平左边放"坏了"，右边放"没坏"。一开始右边重得多。看到振动，左边加码；看到发热，左边再加一点。<b>先加哪块砝码，最后都停在同一个位置</b>。<br>点一点画面下方的证据，改变顺序或换成"没看到"。没看到振动，也是证据，它会往"没坏"那边加码。',
        one: '后验当先验，逐条更新；次序不影响结果。', next: '证据有很多条，原因也不止两个，怎么办？',
        mis: '同一条证据可以反复用——把同一次振动读数用两遍，等于凭空制造信心。只有条件独立的新证据才能再乘。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点证据：有 / 没有 / 没测', knobs: [{ type: 'chips', k: 'o', label: '先看', opts: [['v', '振动'], ['h', '发热']], val: 'v' }], init(s) { s.e = { v: 1, h: 1 }; },
        tap(g, s, [x, y]) { if (y < 1.6) { const k = x < 5 ? 'v' : 'h'; s.e[k] = s.e[k] === 1 ? 0 : s.e[k] === 0 ? -1 : 1; } },
        draw(g, s, t) { const ord = s.o === 'v' ? ['v', 'h'] : ['h', 'v'], nm = { v: ['振动', PV], h: ['发热', PH] }; let p = PF; const st = [{ l: '先验', p }]; ord.forEach(k => { const e = s.e[k]; if (e < 0) { st.push({ l: nm[k][0] + '：没测', p, r: 1 }); return; } const a = bn(e, nm[k][1][1]), b = bn(e, nm[k][1][0]); p = p * a / (p * a + (1 - p) * b); st.push({ l: (e ? '有' : '没有') + nm[k][0], p, r: a / b, a, b }); }); st.forEach((q, i) => { const a = seg(t, i * .7, i * .7 + .5), x = 1.7 + i * 3.3, H = 4.4; g.rect(x - .7, 2.5, 1.4, H, { fill: 'green', fa: .22, c: 'line', w: 1.5, r: 5 }); const pp = i ? lerp(st[i - 1].p, q.p, a) : q.p; g.rect(x - .7, 2.5, 1.4, H * pp, { fill: 'red', fa: .75, c: null, r: 5 }); g.text(x, 2.5 + H * pp, n3(pp), { dy: -14, bold: 1, fs: 18, c: 'red' }); g.text(x, 7.35, q.l, { bold: 1, fs: 16 }); if (i) { g.arrow(x - 2.45, 4.7, x - .85, 4.7, { c: 'purple', w: 3 }); g.text(x - 1.65, 5.2, `× ${n3(q.r)}`, { bold: 1, c: 'purple', fs: 17 }); if (q.a != null) g.text(x - 1.65, 4.25, `${n3(q.a)} / ${n3(q.b)}`, { c: 'mut', fs: 13 }); } }); ['v', 'h'].forEach((k, i) => { const e = s.e[k], x = 1.6 + i * 3.8; g.rect(x, .55, 3, .85, { fill: e === 1 ? 'orange' : e === 0 ? 'sky' : 'panel', fa: .5, c: 'ink', w: 2, r: 12 }); g.text(x + 1.5, .97, `${nm[k][0]}：${e === 1 ? '有' : e === 0 ? '没有' : '没测'}`, { bold: 1, fs: 16, bg: false }); }); }
      },
      {
        sec: 'C 贝叶斯', title: '朴素贝叶斯：许多条证据',
        q: '证据很多条，原因也不止两个，怎么办？',
        body: R`<b>朴素贝叶斯</b>（naive Bayes）假设：给定原因 C，<b>所有现象都条件独立</b>：\[P(c\mid e_1,\dots,e_n)=\alpha\,P(c)\prod_{i}P(e_i\mid c)\]<ul><li>对每个原因算一个乘积，再归一化</li><li><b>没测的现象直接跳过</b></li><li>测了但没有的，乘 \(1-P(e_i\mid c)\)</li></ul>"朴素"是因为假设常常不完全成立，但参数只随现象数线性增长，分类效果往往不错，概率值则容易过于自信。`,
        bodyS: '三位嫌疑人："电机坏了""缺润滑油""一切正常"。每来一条线索，每个人的嫌疑都乘上"如果是他，会不会留下这种线索"。最后看谁的数最大。<br>点画面里的四种症状，在"有、没有、没测"之间切换，看三根柱子怎样此消彼长。只有异响时，头号嫌疑是谁？再加上电流高呢？',
        one: '每个原因：先验乘上各条证据的似然，再归一化。', next: '有的现象互相影响，不能都当独立。怎样画清楚谁影响谁？',
        ex: { q: '水泵：先验 坏 0.05、缺油 0.15、正常 0.8。观察到"振动"和"电流高"，发热、异响没测。求后验。<br>出现现象的概率（坏 / 缺油 / 正常）：<br>振动 0.8 / 0.5 / 0.1<br>电流高 0.9 / 0.3 / 0.05', s: ['坏：0.05 × 0.8 × 0.9 = 0.036', '缺油：0.15 × 0.5 × 0.3 = 0.0225', '正常：0.8 × 0.1 × 0.05 = 0.004', '总和 0.0625'], a: '坏 0.576，缺油 0.36，正常 0.064。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点症状：有 / 没有 / 没测', init(s) { s.o = [1, -1, -1, 1]; },
        tap(g, s, [x, y]) { const i = Math.floor((x - .4) / 2.35); if (y > 6 && y < 7.7 && i >= 0 && i < 4) s.o[i] = s.o[i] === 1 ? 0 : s.o[i] === 0 ? -1 : 1; },
        draw(g, s) { const r = nb(s.o); SYM.forEach((n, i) => { const o = s.o[i], x = .4 + i * 2.35; g.rect(x, 6.3, 2.15, 1.1, { fill: o === 1 ? 'orange' : o === 0 ? 'sky' : 'panel', fa: .5, c: 'ink', w: 2, r: 12 }); g.text(x + 1.07, 7.05, n, { bold: 1, fs: 16, bg: false }); g.text(x + 1.07, 6.62, o === 1 ? '有' : o === 0 ? '没有' : '没测（跳过）', { fs: 13.5, bg: false, c: o < 0 ? 'mut' : 'ink' }); }); const top = r.p.indexOf(Math.max(...r.p)); CAU.forEach((c, i) => { const y = 5.1 - i * 1.65, col = ['red', 'gold', 'green'][i]; g.text(1.9, y, c, { align: 'right', bold: 1, fs: 17, c: col }); g.rect(2.1, y - .4, 5.6, .8, { fill: 'panel', c: 'line', w: 1.5, r: 5 }); g.rect(2.1, y - .4, 5.6 * r.p[i], .8, { fill: col, fa: .75, c: null, r: 5 }); g.text(7.9, y, n3(r.p[i]), { align: 'left', bold: 1, fs: 20, c: i === top ? col : 'ink' }); const fac = [n3(PRI[i])].concat(s.o.map((o, j) => o === 1 ? n3(LIK[i][j]) : o === 0 ? n3(1 - LIK[i][j]) : null).filter(Boolean)); g.text(2.1, y - .67, `${fac.join(' × ')} = ${L.n(r.u[i], 5)}`, { align: 'left', fs: 13.5, c: 'mut' }); }); L.note(g, 5, .5, `总和 ${L.n(r.z, 5)}，最可能：${CAU[top]}`, { fs: 17, c: ['red', 'gold', 'green'][top] }); }
      }
    ],
    quiz: [
      { q: 'P(a, b)=0.12，P(b)=0.4。P(a | b) 是？', o: ['0.048', '0.3', '0.52', '0.28'], a: 1, e: '0.12 / 0.4 = 0.3。0.048 是把两数相乘，方向反了。' },
      { q: '6 个真假变量，不作任何独立假设，联合分布有几个可自由选的数？', o: ['6', '12', '36', '63'], a: 3, e: R`\(2^6=64\) 格，总和为 1 去掉一个自由度，剩 63。` },
      { q: '下面哪一条<b>总是</b>成立，不需要任何独立假设？', o: ['P(a, b, c) = P(a) P(b | a) P(c | a, b)', 'P(a, b) = P(a) P(b)', 'P(a, b, c) = P(a | b) P(b | c) P(c | a)', 'P(a, b | c) = P(a | c) P(b | c)'], a: 0, e: '这是链式法则。P(a) P(b) 那条要求独立，带 | c 的那条要求条件独立，绕成一圈的那条一般不成立。' },
      { q: '坏的概率 0.1，坏时报警 0.8，好时报警 0.2。报警后坏的概率？', o: ['约 0.80', '约 0.64', '约 0.31', '约 0.08'], a: 2, e: '0.08 / (0.08 + 0.18) = 0.08 / 0.26 ≈ 0.308。先验低，后验远低于 0.8。' },
      { q: 'V 与 H 给定 F 后条件独立。下面哪句一定对？', o: ['P(V, H) = P(V) P(H)', 'P(H | F, V) = P(H | F)', 'P(H | F, V) = P(H | V)', 'P(F, V) = P(F) P(V)'], a: 1, e: '已知 F 后，V 不再改变对 H 的看法。不知道 F 时，V 与 H 一般不独立。' },
      { q: '朴素贝叶斯里，某个现象没有测量，应该怎样处理？', o: ['当作没出现，乘它的补概率', '乘 0.5', '整个样本作废', '跳过它，不乘任何因子'], a: 3, e: '对没测的变量求和，P(e|c) + P(¬e|c) = 1，正好不影响乘积。' }
    ],
    drills: [
      { q: '联合分布：P(a,b)=0.18，P(a,¬b)=0.12，P(¬a,b)=0.42，P(¬a,¬b)=0.28。求 P(a)、P(b)、P(a|b)、P(a∨b)，并判断 a、b 是否独立。', en: R`Joint distribution: P(a,b)=0.18, P(a,¬b)=0.12, P(¬a,b)=0.42, P(¬a,¬b)=0.28. Compute P(a), P(b), P(a|b), P(a∨b), and decide whether a and b are independent.`, s: ['P(a)=0.18+0.12=0.30；P(b)=0.18+0.42=0.60', 'P(a|b)=0.18/0.60=0.30', 'P(a∨b)=0.30+0.60−0.18=0.72', 'P(a)P(b)=0.30×0.60=0.18 = P(a,b)'], a: '0.30、0.60、0.30、0.72；独立。' },
      { q: '5% 的焊点有缺陷。相机对缺陷焊点报警 80%，对好焊点误报 10%。(a) 一次报警后缺陷的概率？(b) 两台条件独立的同型相机都报警呢？', en: R`5% of solder joints are defective. A camera raises an alarm for 80% of defective joints and falsely for 10% of good joints. (a) What is the probability of a defect after one alarm? (b) And if two conditionally independent cameras of the same type both raise an alarm?`, s: ['(a) 0.05×0.8=0.04；0.95×0.1=0.095；0.04/0.135', '(b) 0.05×0.8²=0.032；0.95×0.1²=0.0095；0.032/0.0415'], a: '(a) ≈ 0.296　(b) ≈ 0.771。用胜算：1/19 × 8 × 8 = 64/19，概率 64/83。' },
      { q: '朴素贝叶斯：邮件是垃圾的先验 0.4。P(含"免费"|垃圾)=0.5，P(含"免费"|正常)=0.05；P(含"会议"|垃圾)=0.1，P(含"会议"|正常)=0.4。一封信含"免费"，不含"会议"。求它是垃圾的概率。', en: R`Naive Bayes: the prior that an e-mail is spam is 0.4. P(contains "free" | spam)=0.5, P(contains "free" | normal)=0.05; P(contains "meeting" | spam)=0.1, P(contains "meeting" | normal)=0.4. An e-mail contains "free" but not "meeting". Compute the probability that it is spam.`, s: ['垃圾：0.4×0.5×(1−0.1)=0.18', '正常：0.6×0.05×(1−0.4)=0.018', '0.18 / 0.198'], a: '≈ 0.909' },
      { q: '一个原因变量有 3 个取值，6 个真假现象在给定原因后条件独立。需要几个参数？完整联合分布要几个？', en: R`A cause variable has 3 values, and 6 Boolean effects are conditionally independent given the cause. How many parameters are needed? How many does the full joint distribution need?`, s: ['原因：3 − 1 = 2 个', '每个现象，对每个原因值 1 个数：6 × 3 = 18 个', R`完整：\(3\times2^6-1=191\)`], a: '20 个，对比 191 个。' }
    ],
    summary: [
      { t: '边缘化', d: '不关心的加掉', f: R`P(y)=\sum_z P(y,z)` },
      { t: '条件概率', d: '划掉不符的，再归一化', f: R`P(a\mid b)=\frac{P(a,b)}{P(b)}` },
      { t: '链式法则', d: '总是成立', f: R`\prod_i P(x_i\mid x_1,\dots,x_{i-1})` },
      { t: '条件独立', d: '知道原因后互不影响', f: R`P(v,h\mid f)=P(v\mid f)P(h\mid f)` },
      { t: '贝叶斯公式', d: '后验 ∝ 似然 × 先验', f: R`P(c\mid e)=\alpha P(e\mid c)P(c)` },
      { t: '朴素贝叶斯', d: '所有现象给定原因后独立', f: R`\alpha P(c)\prod_i P(e_i\mid c)` }
    ],
    read: [ { b: 'aima', s: '第 4 版第 12 章 12.1–12.6 节（第 3 版第 13 章）', t: '读概率基础、贝叶斯公式和朴素贝叶斯' } ]
  });
})();
