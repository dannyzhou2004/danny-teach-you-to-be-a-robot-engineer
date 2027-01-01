/* EI70140 第 3 章：价值迭代与策略迭代。无限时域 → 折扣 → 定常方程 → 价值迭代 → 收缩 → 停止 → 策略评估 → 改进 → 比较 */
(function () {
  const R = String.raw, L = LIB_ei70140, { seg, fmt, range, clamp } = LA;

  /* —— 两个状态：状态 1（手偏了）、状态 2（对准了）。状态 2 里不花钱、不离开。
     状态 1 可以"等"（代价 2，原地）或"调"（代价 3，到状态 2） —— */
  const vi2 = (g, n, v0 = 0) => { const out = [[v0, 0, null]]; let V = v0; for (let k = 1; k <= n; k++) { const a = 2 + g * V, b = 3; V = Math.min(a, b); out.push([V, 0, a <= b ? 'wait' : 'fix']); } return out; };

  /* —— 走廊：格子 0…8，8 是杯子。挪一格：花 1，0.8 成功；跳两格：花 1.5，0.9 成功（末一格不能跳），失败原地 —— */
  const NC = 8, GA = .9;
  const ACT = [{ c: 1, d: 1, p: .8 }, { c: 1.5, d: 2, p: .9 }];
  const q = (V, s, a, gm) => { if (s + a.d > NC) return Infinity; return a.c + gm * (a.p * V[s + a.d] + (1 - a.p) * V[s]); };
  const sweep = (V, gm) => V.map((_, s) => s === NC ? 0 : Math.min(...ACT.map(a => q(V, s, a, gm))));
  const viHist = (gm, n) => { const out = [Array(NC + 1).fill(0)]; for (let k = 0; k < n; k++) out.push(sweep(out[k], gm)); return out; };
  /* 策略评估：解线性方程组（从 7 往 0 逐个解） */
  const evalPi = (pi, gm) => { const V = Array(NC + 1).fill(0); for (let s = NC - 1; s >= 0; s--) { const a = ACT[pi[s]]; V[s] = (a.c + gm * a.p * V[s + a.d]) / (1 - gm * (1 - a.p)); } return V; };
  const improve = (V, pi, gm) => pi.map((p, s) => { const a = q(V, s, ACT[0], gm), b = q(V, s, ACT[1], gm); return b < a - 1e-9 ? 1 : a < b - 1e-9 ? 0 : p; });
  const piHist = gm => { let pi = Array(NC).fill(0); const out = []; for (let k = 0; k < 9; k++) { const V = evalPi(pi, gm), np = improve(V, pi, gm); out.push({ pi, V }); if (np.join() === pi.join()) break; pi = np; } return out; };
  const star = gm => viHist(gm, 400)[400];
  const dist = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

  /* 第 9 步：杯子不再免费，对准后继续出力每步花 0.2，于是账单里总有"以后"，γ 的影响才看得出来 */
  const HOLD = .2;
  const sweepH = (V, gm) => V.map((_, s) => s === NC ? HOLD + gm * V[NC] : Math.min(...ACT.map(a => q(V, s, a, gm))));
  const slow = gm => {
    let T = Array(NC + 1).fill(0);
    for (let i = 0; i < 2500; i++) T = sweepH(T, gm);
    const vi = [Array(NC + 1).fill(0)];
    let rounds = null;
    for (let k = 1; k <= 1500; k++) { vi.push(sweepH(vi[k - 1], gm)); if (dist(vi[k], T) <= .01) { rounds = k; break; } }
    let pi = Array(NC).fill(0);
    const pis = [];
    for (let k = 0; k < 9; k++) {
      const V = Array(NC + 1).fill(0);
      V[NC] = HOLD / (1 - gm);
      for (let st = NC - 1; st >= 0; st--) { const a = ACT[pi[st]]; V[st] = (a.c + gm * a.p * V[st + a.d]) / (1 - gm * (1 - a.p)); }
      pis.push(dist(V, T));
      const np = improve(V, pi, gm);
      if (np.join() === pi.join()) break;
      pi = np;
    }
    return { vi: vi.map(v => dist(v, T)), pis, rounds };
  };
  const cache = {};
  const slowC = gm => cache[gm] || (cache[gm] = slow(gm));
  /* 走廊画面：每格写值；pol 画动作箭头 */
  const corridor = (g, v0, v1, V, o = {}) => {
    const p = g.panel(.02, v0, .98, v1, { title: g.narrow ? null : o.title, x: [-.6, NC + .6], y: [-1.2, 1.4], free: true, pad: { l: 4, r: 4, t: o.title && !g.narrow ? 28 : 6, b: 4 } });
    range(NC + 1, i => i).forEach(s => {
      const goal = s === NC;
      p.rect(s - .46, -.55, .92, 1.1, { fill: goal ? 'green' : 'blue', fa: goal ? .22 : clamp(.06 + (V ? V[s] / 12 : 0), .06, .5), c: goal ? 'green' : 'line', w: 1.5, r: 6 });
      p.text(s, -.85, goal ? '杯子' : String(s), { c: goal ? 'green' : 'mut', fs: 12, bg: false, bold: goal });
      if (V && !o.blank) p.text(s, o.pol ? .18 : 0, goal ? '0' : fmt(V[s], g.narrow ? 1 : 2), { bold: 1, fs: g.narrow ? 11 : 15, bg: false });
      if (o.pol && !goal) { const a = o.pol[s]; p.text(s, -.28, a ? '»跳' : '›挪', { c: a ? 'orange' : 'mut', bold: 1, fs: g.narrow ? 11 : 13, bg: false }); }
    });
    return p;
  };

  /* —— 小车格子（无限时域版）—— */
  const G = L.GRID, key = L.key;
  const gridVI = (gm, n) => { let V = {}; G.P.forEach(p => G.V.forEach(v => { V[key(p, v)] = 0; })); const out = [V]; for (let k = 0; k < n; k++) { const W = {}, pi = {}; G.P.forEach(p => G.V.forEach(v => { let best = Infinity, bu = null; G.U.forEach(u => { const s = L.gridStep(p, v, u); if (!s) return; const J = L.gridCost(p, u) + gm * out[k][key(...s)]; if (J < best - 1e-9) { best = J; bu = u; } }); W[key(p, v)] = best; pi[key(p, v)] = bu; })); W.pi = pi; out.push(W); } return out; };
  const board = (g, v0, v1, title) => g.panel(.02, v0, .98, v1, { title: g.narrow ? null : title, x: [-5.25, .6], y: [-3, 2.5], free: true, pad: { l: 4, r: 4, t: g.narrow ? 6 : 28, b: 4 } });
  const drawGrid = (p, V, o = {}) => {
    G.P.forEach(a => G.V.forEach(b => {
      const z = V[key(a, b)], fin = isFinite(z), hl = o.hl && o.hl[0] === a && o.hl[1] === b;
      p.rect(a - .46, b - .46, .92, .92, { fill: hl ? 'gold' : fin ? 'blue' : 'gray', fa: hl ? .45 : fin ? clamp(.05 + z / 70, .05, .45) : .06, c: hl ? 'gold' : 'line', w: hl ? 3 : 1, r: 6 });
      p.text(a, b, fin ? fmt(z, 1) : '✕', { bold: 1, fs: p.narrow ? 12 : 15, bg: false, dy: o.pol && fin ? -8 : 0, c: fin ? 'ink' : 'mut' });
      if (o.pol && fin) { const u = o.pol[key(a, b)]; p.text(a, b, u > 0 ? '→ +1' : u < 0 ? '← −1' : '· 0', { c: u ? 'orange' : 'mut', fs: 11, bold: 1, bg: false, dy: 11 }); }
    }));
    G.P.forEach(a => p.text(a, -2.75, 'p=' + String(a).replace('-', '−'), { c: 'mut', fs: 12, bg: false }));
    G.V.forEach(b => p.text(-4.85, b, 'v=' + String(b).replace('-', '−'), { c: 'mut', fs: 12, bg: false }));
  };

  RCI.chapter(3, {
    title: '价值迭代与策略迭代', en: 'Value and Policy Iteration',
    intro: {
      need: '第 2 章的值函数、贝尔曼方程和期望。解一个一元一次方程。',
      goals: ['说出没有终点时为什么要打折扣', '对两三个状态手算若干轮价值迭代', '用收缩性质估计离最优还差多少', '做一次策略评估和一次策略改进', '说出两种迭代各自的代价和适用场合']
    },
    steps: [
      {
        sec: 'A 没终点', title: '一直走下去，账单会不会无限大',
        q: '手要一直稳在杯子前，没有"最后一步"。总代价怎么算？',
        why: ['学完这一章，机器人多会一件事：为一件没完没了的任务算出一套固定的反应。', '没有终点时，没有地方可以开始倒推，得换一个办法。', '日常：房间要一直保持整洁，没有"打扫完"的那天｜工业现场：恒温控制、平衡控制都要长期运行'],
        g: { q: '每步都花 1，永远走下去。把第 k 步的花费打个对折 k 次（乘 0.5 的 k 次方），总和是多少？', o: ['无限大，因为步数无限', '正好等于 2', '大约 1.5 左右'], a: 1, why: '1 + 0.5 + 0.25 + … 越加越接近 2，永远加不过它。' },
        body: R`给第 \(k\) 步的代价乘上 \(\gamma^k\)，\(0\le\gamma<1\) 叫<b>折扣因子</b>（discount factor）：\[J=\sum_{k=0}^{\infty}\gamma^k\,\ell(\mathbf x_k,u_k)\]越远的账越不值钱。步数无限，叫<b>无限时域</b>（infinite horizon）。每步都花 \(c\) 时总和是 \(c/(1-\gamma)\)，有限。\(\gamma=0.9\) 时，10 步后的账还剩约 35%。`,
        bodyS: '今天的 100 元比一年后的 100 元更要紧。越往后的花费，在账本上记得越小，小到后面可以忽略，总账就不会爆掉。<br>拖动折扣，看柱子缩得快还是慢，累计线停在哪个高度。',
        one: '折扣让无限长的账单变成有限的数。', next: '没有终点，"还剩几步"还有意义吗？',
        hard: R`几何级数：\(S=\sum_{k=0}^{n}\gamma^k\)，\(S-\gamma S=1-\gamma^{n+1}\)，故 \(S=\frac{1-\gamma^{n+1}}{1-\gamma}\to\frac1{1-\gamma}\)。如果不打折扣，需要系统最终到达代价为零的状态（如停稳的小车），总和才有限。LQR（第 4 章）就是后一种。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'g', label: '折扣 \\(\\gamma\\)', min: .1, max: .95, step: .05, val: .5 }],
        draw(g, s, t) {
          const gm = s.locked ? .5 : s.g, p = g.panel(.02, .04, .98, .96, { title: '每步花 1', x: [-.5, 24], y: [-2, 22], pad: { l: 32, r: 10, t: 30, b: 8 } });
          p.axes({ at: [-.5, 0], yt: [5, 10, 15, 20] });
          const n = s.locked ? 1 : Math.min(23, Math.floor(t * 8) + 1); let acc = 0, pts = [];
          range(n, k => k).forEach(k => { const v = gm ** k; acc += v; p.rect(k - .3, 0, .6, v, { fill: 'blue', fa: .85, c: null }); pts.push([k, acc]); });
          if (s.locked) { p.text(12, 10, '总和 = ？', { bold: 1, c: 'gold', fs: 20 }); return; }
          p.path(pts, { c: 'gold', w: 3 });
          p.line(-.5, 1 / (1 - gm), 24, 1 / (1 - gm), { c: 'green', dash: true, w: 2 });
          p.text(17, 1 / (1 - gm), '极限 1/(1−γ) = ' + fmt(1 / (1 - gm)), { c: 'green', bold: 1, dy: -12, fs: 13 });
          p.text(12, -1.4, '步数 k', { c: 'mut', fs: 12 });
        },
        info: s => R`\(\gamma=${fmt(s.g)}\)：总和趋向 \(1/(1-\gamma)=${fmt(1 / (1 - s.g))}\)`
      },
      {
        sec: 'A 没终点', title: '从哪一步看起都一样',
        q: '无限时域里，值函数还需要下标 k 吗？',
        why: ['有终点时，"还剩几步"决定策略；没有终点时，它永远是无限步。', '值函数和策略都和时间无关，一张表就够用。', '日常：长期习惯不取决于今天是第几天｜工业现场：控制器里只放一套固定增益'],
        body: R`两个状态：<b>1（手偏了）</b>可以"等"（花 2，还在 1）或"调"（花 3，到 2）；<b>2（对准了）</b>不花钱、不离开。\(\gamma\) 取 0.5。<br>值函数与时间无关，满足<b>定常贝尔曼方程</b>（两边都含未知的 \(V\)）：\[V(x)=\min_u\big[\ell(x,u)+\gamma V(f(x,u))\big]\]\(V(2)=0\)，\(V(1)=\min\big(2+\gamma V(1),\ 3\big)\)。倒推做不了，因为没有起点。`,
        bodyS: '问"我一直走下去要花多少"，和问"从明天起一直走下去要花多少"，是同一个问题。于是答案里不再有日期，只剩你现在在哪。<br>画面里两个圆是两种处境，箭头是能做的事。注意：要算状态 1 的账单，账单本身出现在右边。',
        one: '没有终点，值函数和策略都不再随时间变化。', next: '左右两边都有 V，怎么解这种方程？',
        scene: '2d', view: { x: [-.6, 8.6], y: [-.4, 4.6] },
        draw(g, s) {
          g.node(1.4, 2.1, '1', { r: 34, c: 'blue' }); g.node(6.4, 2.1, '2', { r: 34, c: 'green' });
          g.edge(1.4, 2.1, 6.4, 2.1, { r: 34, arrow: true, c: 'orange', w: 3 });
          g.arc(1.4, 3.1, .75, -.9, 4.05, { c: 'blue', w: 2.5, head: true });
          g.arc(6.4, 3.1, .75, -.9, 4.05, { c: 'green', w: 2, head: true });
          g.text(3.9, 2.4, '调：花 3', { c: 'orange', bold: 1, fs: 16 }); g.text(1.4, 4.2, '等：花 2', { c: 'blue', bold: 1, fs: 16 }); g.text(6.4, 4.2, '花 0', { c: 'green', bold: 1, fs: 16 });
          g.text(1.4, .85, '手偏了', { c: 'mut' }); g.text(6.4, .85, '对准了', { c: 'mut' });
          g.text(3.9, .1, 'V(1) = min( 2 + 0.5·V(1) ,  3 )', { bold: 1, c: 'gold', fs: g.narrow ? 13 : 17 });
        }
      },
      {
        sec: 'B 价值迭代', title: '从零猜起，代一代看',
        q: '方程右边也有 V，能不能先猜一个，再一遍遍修正？',
        why: ['有终点时的倒推，换一个角度就是"把上一轮的值代进去"。', '反复代入直到不变，就得到方程的解。', '日常：估预算先拍个数，每月照实修正｜工业现场：离线算表常用的就是这个循环'],
        g: { q: 'γ = 0.5，从 V=0 起步反复代入。状态 1 的最好动作会一直是"等"吗？', o: ['不会，第三轮起改选"调"', '会，因为等比调便宜', '两个动作轮流交替出现'], a: 0, why: '第一轮只看眼前：等 2 小于调 3。第 2 轮等要背上以后的账：2 + 0.5×2 = 3，和调打平；第 3 轮等是 2 + 0.5×3 = 3.5，调更划算。' },
        body: R`<b>价值迭代</b>（value iteration）：取任意 \(V_0\)（常取 0），反复做\[V_{k+1}(x)=\min_u\big[\ell+\gamma V_k(f(x,u))\big]\]直到几乎不变。这里 \(V(1)\)：第 1 轮 \(\min(2,3)=2\)，第 2 轮 \(\min(2+1,3)=3\)，之后一直是 3。取最小的那个动作就是当前的策略。\(\gamma\) 大于 1/3 时最终改选"调"，改选的轮次随 \(\gamma\) 而变；小于 1/3 时一直选"等"。`,
        bodyS: '你不知道一条路到底要花多少，就先写 0，再每轮用"邻居上一轮写的数"更新自己的数。更新几次，数字就不再动了。<br>拖动轮数看状态 1 的账单往上长，停在真值上，选的动作也跟着换。',
        one: '价值迭代：把上一轮的值代入右边，直到不变。', next: '凭什么它一定会停下来？',
        ex: { q: R`\(\gamma=0.5\)，\(V_0=0\)。写出 \(V_1(1),V_2(1),V_3(1)\) 和对应动作。`, s: [R`\(V_1=\min(2+0.5\times0,\ 3)=2\)，选等`, R`\(V_2=\min(2+0.5\times2,\ 3)=\min(3,3)=3\)`, R`\(V_3=\min(2+0.5\times3,\ 3)=\min(3.5,3)=3\)，选调`], a: R`\(2,\ 3,\ 3\)；收敛于 \(V(1)=3\)，选"调"` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k', label: '轮数 \\(k\\)', min: 0, max: 8, step: 1, val: 1 }, { k: 'g', label: '折扣 \\(\\gamma\\)', min: .2, max: .8, step: .05, val: .5 }],
        draw(g, s) {
          const gm = s.locked ? .5 : s.g, h = vi2(gm, s.locked ? 0 : s.k);
          const p = g.panel(.02, .04, .98, .96, { title: '状态 1 的 V', x: [-.6, 8.6], y: [-.9, 4], pad: { l: 30, r: 10, t: 30, b: 8 } });
          p.axes({ at: [-.6, 0], yt: [1, 2, 3], xt: [0, 2, 4, 6, 8] });
          p.line(-.6, 2 + gm * h[h.length - 1][0], 8.6, 2 + gm * h[h.length - 1][0], { c: 'blue', dash: true, a: s.locked ? 0 : .6 });
          p.line(-.6, 3, 8.6, 3, { c: 'orange', dash: true });
          p.text(8.4, 3, '调 = 3', { c: 'orange', align: 'right', dy: -10, bold: 1, fs: 13 });
          if (s.locked) { p.dot(0, 0, { r: 7, c: 'gold' }); p.text(4, 1.5, '下一轮会走到哪？', { bold: 1, c: 'gold' }); return; }
          p.text(8.4, 2 + gm * h[h.length - 1][0], '等 = 2 + γV', { c: 'blue', align: 'right', dy: 14, bold: 1, fs: 13 });
          p.path(h.map((r, i) => [i, r[0]]), { c: 'gold', w: 3 });
          h.forEach((r, i) => { p.dot(i, r[0], { r: 7, c: r[2] === 'fix' ? 'orange' : r[2] === 'wait' ? 'blue' : 'gray' }); p.text(i, r[0], fmt(r[0]), { dy: -15, bold: 1, fs: 13 }); });
        },
        info: s => { const h = vi2(s.g, s.k), r = h[h.length - 1]; const tie = r[2] && Math.abs(2 + s.g * h[h.length - 2][0] - 3) < 1e-9; return R`第 ${s.k} 轮：\(V(1)=${fmt(r[0])}\)${r[2] ? (tie ? '，两个动作打平' : '，动作是"' + (r[2] === 'wait' ? '等' : '调') + '"') : ''}`; }
      },
      {
        sec: 'B 价值迭代', title: '两份起步值，越走越近',
        q: '起步值随便猜，最后答案会一样吗？',
        why: ['如果结果取决于起步值，这个方法就不可靠。', '每一轮差距至少缩小为原来的 γ 倍。', '日常：两个人从不同估价出发，按同一张账单修正，估价越来越像｜工业现场：上次算好的表常直接当下次的起步值'],
        body: R`贝尔曼算子 \(T\)（"代一轮"这个操作）是<b>收缩</b>的：对任意两个值表\[\max_x|TV(x)-TW(x)|\le\gamma\max_x|V(x)-W(x)|\]用 \(\gamma<1\)，每轮差距至少缩到 \(\gamma\) 倍，于是唯一的不动点 \(V^\ast\) 存在，从哪里起步都走向它。<br>走廊是一排格子 0 到 8，8 是杯子，到了就不再花钱。每格有两个动作：挪一格（花 1，成功率 0.8），跳两格（花 1.5，成功率 0.9，第 7 格不能跳）；失败就停在原地。画面跑两份起步值：全 0 和全 15。`,
        bodyS: '两张草稿，一张全写 0，一张全写得很大。每代一轮，两张之间最大的差，至少缩小一成（γ=0.9 时）。多代几轮，它们就分不出来了。<br>拖动轮数，看两条曲线靠拢。',
        one: '收缩保证有唯一答案，起步值只影响快慢。', next: '实际计算时，几轮以后可以停？',
        hard: R`对最小值有 \(|\min_u f(u)-\min_u g(u)|\le\max_u|f(u)-g(u)|\)。取 \(f=\ell+\gamma V(x')\)、\(g=\ell+\gamma W(x')\)，差是 \(\gamma|V(x')-W(x')|\le\gamma\|V-W\|_\infty\)。因此 \(\|TV-TW\|_\infty\le\gamma\|V-W\|_\infty\)，Banach 不动点定理给出存在唯一性。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k', label: '轮数 \\(k\\)', min: 0, max: 30, step: 1, val: 3 }],
        draw(g, s) {
          let A = Array(NC + 1).fill(0), B = Array(NC + 1).fill(15); B[NC] = 0;
          for (let i = 0; i < s.k; i++) { A = sweep(A, GA); B = sweep(B, GA); }
          const p = g.panel(.02, .04, .98, .96, { title: '走廊里每格的值（γ = 0.9）', x: [-.6, NC + .4], y: [-1.5, 16.5], pad: { l: 30, r: 10, t: 30, b: 10 } });
          p.axes({ at: [-.6, 0], yt: [5, 10, 15] });
          const P = V => V.map((v, i) => [i, v]);
          p.path(P(star(GA)), { c: 'green', w: 2, dash: true });
          p.path(P(A), { c: 'blue', w: 3 }); p.path(P(B), { c: 'red', w: 3 });
          range(NC + 1, i => i).forEach(i => { p.dot(i, A[i], { r: 4, c: 'blue' }); p.dot(i, B[i], { r: 4, c: 'red' }); p.text(i, 0, String(i), { dy: 14, c: 'mut', fs: 12 }); });
          p.text(4.6, 15.5, '红：从 15 起步', { c: 'red', bold: 1, fs: 13 }); p.text(4.6, 14, '蓝：从 0 起步', { c: 'blue', bold: 1, fs: 13 }); p.text(4.6, 12.5, '虚线：真值', { c: 'green', bold: 1, fs: 13 });
        },
        info: s => { let A = Array(NC + 1).fill(0), B = Array(NC + 1).fill(15); B[NC] = 0; for (let i = 0; i < s.k; i++) { A = sweep(A, GA); B = sweep(B, GA); } return R`两份值最大相差 <b>${fmt(dist(A, B))}</b>，上界 \(0.9^{${s.k}}\times15=${fmt(15 * GA ** s.k)}\)`; }
      },
      {
        sec: 'B 价值迭代', title: '还差多少，可以停了吗',
        q: '真值不知道，怎么知道现在离它还有多远？',
        why: ['实际只能看到两轮之间的变化量。', '收缩性质给出一个由变化量算出的误差上界。', '日常：估算收敛了，相邻两次几乎一样｜工业现场：控制器离线计算按精度要求设定停止条件'],
        body: R`由收缩性可以推出\[\max_x|V_k(x)-V^\ast(x)|\le\frac{\gamma}{1-\gamma}\max_x|V_k-V_{k-1}|\]右边只用到手上已有的两轮。\(\gamma=0.9\)、本轮最大变化 0.01，则误差不超过 \(0.09\)。\(\gamma\) 越接近 1，系数 \(\gamma/(1-\gamma)\) 越大，同样的变化量说明的精度越差。`,
        bodyS: '你一次次修改估价，改动越来越小。问题是：改动很小，是因为快到了，还是因为走得太慢？乘上一个"放大系数"就能知道最多还差多少。<br>画面里蓝线是实际误差，橙线是只看变化量给出的上界，橙线总在蓝线上方。',
        one: '误差上界 = γ/(1−γ) × 这一轮的最大变化。', next: '回到小车：用它算一张表会怎样？',
        ex: { q: R`\(\gamma=0.8\)，\(\|V_k-V_{k-1}\|_\infty=0.05\)。\(V_k\) 离 \(V^\ast\) 最多多远？`, s: [R`系数 \(\gamma/(1-\gamma)=0.8/0.2=4\)`, R`\(4\times0.05=0.2\)`], a: R`最多 \(0.2\)` },
        hard: R`\(\|V_k-V^\ast\|\le\|V_k-V_{k+1}\|+\|V_{k+1}-V^\ast\|\le\gamma\|V_{k-1}-V_k\|+\gamma\|V_k-V^\ast\|\)，移项得 \((1-\gamma)\|V_k-V^\ast\|\le\gamma\|V_k-V_{k-1}\|\)。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'g', label: '折扣 \\(\\gamma\\)', min: .5, max: .97, step: .01, val: .9 }],
        draw(g, s) {
          const gm = s.g, V = viHist(gm, 40), T = star(gm);
          const p = g.panel(.02, .04, .98, .96, { title: '误差和上界（纵轴每格乘 10）', x: [0, 41], y: [-5, 3], pad: { l: 40, r: 10, t: 30, b: 16 } });
          p.axes({ at: [0, -5], xt: [10, 20, 30, 40], yt: [-4, -3, -2, -1, 0, 1, 2], yn: ['0.0001', '0.001', '0.01', '0.1', '1', '10', '100'] });
          const lg = v => Math.max(-5, Math.log10(v || 1e-9));
          p.path(range(40, k => [k + 1, lg(dist(V[k + 1], T))]), { c: 'blue', w: 3 });
          p.path(range(40, k => [k + 1, lg(gm / (1 - gm) * dist(V[k + 1], V[k]))]), { c: 'orange', w: 3 });
          p.text(25, 2.5, '橙：由变化量算的上界', { c: 'orange', bold: 1, fs: 13 }); p.text(25, 1.8, '蓝：真正的误差', { c: 'blue', bold: 1, fs: 13 });
          p.text(20, -4.7, '轮数', { c: 'mut', fs: 12 });
        },
        info: s => { const gm = s.g, V = viHist(gm, 400); let k = 1; while (k < 400 && gm / (1 - gm) * dist(V[k], V[k - 1]) > .01) k++; return R`要让上界低于 \(0.01\)，需要约 <b>${k}</b> 轮`; }
      },
      {
        sec: 'B 价值迭代', title: '小车上的价值迭代',
        q: '把第 2 章的棋盘做成无终点版本，一轮轮会看到什么？',
        why: ['这是控制里价值迭代最常见的样子：一张状态网格。', '能看到每格的数一轮轮改，几轮后稳住。', '日常：每天通勤后改一改对路上时间的估计，慢慢就稳了｜工业现场：低维系统离线算出的策略直接用作控制器'],
        body: R`代价 \(p^2+u^2\)，\(\gamma=0.9\)，\(V_0=0\)。每轮对 25 个格子做同一件事。✕ 是怎样推都避不开出界的状态，值是无穷大。<br>前几轮变化很大，以后越来越小；推力箭头比值更早固定下来。最后这张箭头表就是一个<b>定常策略</b>。`,
        bodyS: '每个格子不停向邻居打听"你那边现在估多少"，自己跟着改。传得久了，全盘的数字稳定下来，每格写着"往哪推"。<br>拖动轮数，留意箭头和数字哪个先停止变化。',
        one: '一轮轮代入后，箭头表固定下来，就是最优反馈。', next: '能不能换一个思路：直接改策略？',
        note: '格子推法和代价沿用第 2 章，为的是能看清每个数。',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'k', label: '轮数 \\(k\\)', min: 1, max: 20, step: 1, val: 2 }],
        draw(g, s) { const h = gridVI(GA, s.k), V = h[s.k]; drawGrid(board(g, .02, .98, '第 ' + s.k + ' 轮的值和箭头'), V, { pol: V.pi }); },
        info: s => { const h = gridVI(GA, s.k), a = h[s.k], b = h[s.k - 1]; let d = 0, ch = 0; G.P.forEach(p => G.V.forEach(v => { const k = key(p, v); if (isFinite(a[k])) d = Math.max(d, a[k] - b[k]); })); if (s.k > 1) { const prev = h[s.k - 1].pi; G.P.forEach(p => G.V.forEach(v => { if (a.pi[key(p, v)] !== prev[key(p, v)]) ch++; })); } return `本轮最大变化 ${fmt(d)}，改了箭头的格子 <b>${s.k > 1 ? ch : '—'}</b> 个`; }
      },
      {
        sec: 'C 策略迭代', title: '固定一套做法，账单多少',
        q: '不取最小，只照一套固定做法走到底，要花多少？',
        why: ['想改进一套做法，得先知道它现在的好坏。', '固定动作以后，方程没有取最小，是一组线性方程。', '日常：先按现在的作息记一个月账，再决定改哪里｜工业现场：评估一套已有控制器的代价'],
        g: { q: '两状态问题里固定"总是等"（γ = 0.5），从状态 1 出发的总代价是多少？', o: ['无限大，因为一直原地不动', '2，只需付一次等待的费用', '4，账单越滚越接近这个数'], a: 2, why: 'V = 2 + 0.5V 解出 V = 4。打折扣以后，永远等下去的账单也是有限的。' },
        body: R`给定策略 \(\pi\)，它的值函数满足\[V^\pi(x)=\ell(x,\pi(x))+\gamma V^\pi(f(x,\pi(x)))\]没有 \(\min\)，未知数只有 \(V^\pi\)，是线性方程组。求解它叫<b>策略评估</b>（policy evaluation）。随机时右边换成期望。走廊里固定"总是挪一格"（成功率 0.8），每格方程是\[V(s)=1+0.9\big[0.8V(s+1)+0.2V(s)\big]\]从靠近杯子的一格往回解。`,
        bodyS: '先别急着改，照旧做法过一遍，记下每个位置到终点要花多少。账记清楚了，才知道哪一步可以省。<br>画面里每一格写着这套做法下的花费。',
        one: '策略评估：固定动作，解线性方程组得到它的账单。', next: '账单有了，怎么改出更好的做法？',
        ex: { q: R`走廊里"挪一格"成功率 0.8、花 1，\(\gamma=0.9\)，\(V(8)=0\)。求 \(V(7)\)。`, s: [R`\(V(7)=1+0.9(0.8\times0+0.2V(7))=1+0.18V(7)\)`, R`\(0.82\,V(7)=1\)`], a: R`\(V(7)\approx1.22\)` },
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'n', label: '从右往左解出几格', min: 0, max: 8, step: 1, val: 3 }],
        draw(g, s) {
          const V = evalPi(Array(NC).fill(0), GA), shown = s.locked ? null : V.map((v, i) => i >= NC - s.n ? v : 0);
          const p = corridor(g, .2, .75, shown, { title: '固定做法：总是挪一格', pol: Array(NC).fill(0), blank: true });
          if (!s.locked) range(NC + 1, i => i).forEach(i => { if (i >= NC - s.n) p.text(i, .18, i === NC ? '0' : fmt(V[i], g.narrow ? 1 : 2), { bold: 1, fs: g.narrow ? 11 : 15, bg: false }); else p.text(i, .18, '?', { c: 'mut', bold: 1, bg: false }); });
          else g.text(.5, .12, '两状态问题：总是等，V(1) = ？', { bold: 1, c: 'gold' });
        },
        info: s => { if (!s.n) return R`\(V(8)=0\) 是已知的起点`; const i = NC - s.n, V = evalPi(Array(NC).fill(0), GA); return R`\(V(${i})=\dfrac{1+0.9\times0.8\times ${fmt(V[i + 1])}}{1-0.9\times0.2}=${fmt(V[i])}\)`; }
      },
      {
        sec: 'C 策略迭代', title: '挑更省的动作，再评估',
        q: '拿到现有做法的账单后，怎么改？',
        why: ['账单有了，每个状态换一个动作试一试，只要更省就换。', '改完再评估，直到没有可换的。', '日常：按账单改掉最贵的习惯，再记一个月｜工业现场：离线优化控制器常这样一轮轮改进'],
        body: R`<b>策略改进</b>（policy improvement）：用 \(V^\pi\) 在每个状态做一步贪心\[\pi'(x)=\arg\min_u\big[\ell(x,u)+\gamma V^\pi(f(x,u))\big]\]得到的 \(\pi'\) 处处不比 \(\pi\) 差。<b>评估 → 改进</b>交替直到不变，叫<b>策略迭代</b>（policy iteration）。动作和状态有限时，只需有限轮。画面里从"总是挪"出发。`,
        bodyS: '照现在的账单，每个位置问一句："换个动作能不能更省？"能就换。换完重新记账，再问一遍，直到没有人想换。<br>拖轮数，看哪些格子从"挪"改成"跳"，账单跟着往下掉。',
        one: '策略迭代：评估一次，贪心改一次，反复到不变。', next: '它和价值迭代比，哪个快？',
        mis: '改进一步之后的策略就是最优的——要反复到策略不再变化。',
        hard: R`改进定理：设 \(Q^\pi(x,u)=\ell+\gamma V^\pi(x')\)。若对每个 \(x\) 有 \(Q^\pi(x,\pi'(x))\le V^\pi(x)\)，则 \(V^{\pi'}\le V^\pi\)。把不等式不断代入自身即可证明。有限个策略，每轮严格变好或停止，所以有限步终止。`,
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'i', label: '第几次评估', min: 1, max: 3, step: 1, val: 1 }],
        draw(g, s) {
          const H = piHist(GA), h = H[Math.min(s.i, H.length) - 1];
          corridor(g, .02, .46, h.V, { title: '这套做法的账单', pol: h.pi });
          const p = g.panel(.02, .5, .98, .98, { title: '每格 V（γ = 0.9）', x: [-.6, NC + .4], y: [-1.2, 8], pad: { l: 30, r: 10, t: 30, b: 10 } });
          p.axes({ at: [-.6, 0], yt: [2, 4, 6] });
          H.slice(0, s.i).forEach((q, k) => p.path(q.V.map((v, i) => [i, v]), { c: k === s.i - 1 ? 'gold' : 'gray', w: k === s.i - 1 ? 3 : 1.5 }));
          range(NC + 1, i => i).forEach(i => p.text(i, 0, String(i), { dy: 14, c: 'mut', fs: 12 }));
        },
        info: s => { const H = piHist(GA), h = H[s.i - 1], nxt = improve(h.V, h.pi, GA), ch = nxt.filter((v, i) => v !== h.pi[i]).length; return `\\(V(0)=${fmt(h.V[0])}\\)。下一次改进会换掉 <b>${ch}</b> 格的动作${ch ? '' : '，策略已经不变'}`; }
      },
      {
        sec: 'D 怎么选', title: '两种迭代，谁快谁省',
        q: '价值迭代和策略迭代，各自贵在哪里？',
        why: ['考试常要求比较两种方法。', '知道差别，才能按问题规模挑。', '日常：小步快走和隔很久走一大步｜工业现场：状态少用策略迭代，状态很多用价值迭代或近似'],
        g: { q: '走廊里对准后保持也要花 0.2。γ 从 0.9 提高到 0.99，价值迭代要达到同样精度，轮数会怎样？', o: ['增加到原来的十倍以上', '大约减少到原来的一半左右', '几乎不变，和 γ 没有关系'], a: 0, why: '每轮误差最多缩到 γ 倍。走廊里 γ = 0.9 要约 50 轮，0.99 要七百多轮。' },
        body: R`<table><tr><th></th><th>价值迭代</th><th>策略迭代</th></tr><tr><td>每轮</td><td>扫一遍状态取最小</td><td>解一组线性方程 + 一次贪心</td></tr><tr><td>每轮代价</td><td>\(O(n^2m)\)</td><td>约 \(O(n^3)\)</td></tr><tr><td>轮数</td><td>随 \(1/(1-\gamma)\) 增长</td><td>通常很少</td></tr></table>\(n\) 是状态数，\(m\) 是动作数。\(O(n^3)\) 读作"大约和 \(n\) 的立方成正比"。画面仍是走廊，只改一处：对准以后手还要出力，每步花 0.2，账单里永远有"以后"。`,
        bodyS: '价值迭代像爬楼梯，每步很小但很便宜；策略迭代像坐电梯，每次要开门关门花点时间，几下就到顶。<br>调高 γ，看蓝线越拖越长，金线几乎不受影响。',
        one: '价值迭代每轮便宜、轮数多；策略迭代相反。', next: '拿到策略以后，怎么当控制器用？',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        knobs: [{ k: 'g', label: '折扣 \\(\\gamma\\)', min: .7, max: .99, step: .01, val: .9 }],
        draw(g, s) {
          const gm = s.locked ? .9 : Math.round(s.g * 100) / 100, H = slowC(gm);
          const xm = H.rounds > 400 ? 1000 : H.rounds > 200 ? 400 : H.rounds > 100 ? 200 : 80;
          const p = g.panel(.02, .04, .98, .96, { title: '离最优还差多少（每格乘 10）', x: [0, xm], y: [-5, 3], pad: { l: 46, r: 10, t: 30, b: 16 } });
          p.axes({ at: [0, -5], xt: range(4, i => (i + 1) * xm / 4), yt: [-4, -2, 0, 2], yn: ['0.0001', '0.01', '1', '100'] });
                    const lg = v => Math.max(-5, Math.log10(v || 1e-9));
          p.clip(() => p.path(H.vi.slice(1, xm + 1).map((v, k) => [k + 1, lg(v)]), { c: 'blue', w: 3 }));
          const P = H.pis.map((v, i) => [i + 1, lg(v)]);
          p.path(P, { c: 'gold', w: 3 }); P.forEach(q => p.dot(q[0], q[1], { r: 6, c: 'gold' }));
          if (s.locked) p.text(40, -3.6, 'γ = 0.99 时会怎样？', { bold: 1, c: 'gold' });
          p.text(xm * .6, 2.4, '蓝：价值迭代（每轮）', { c: 'blue', bold: 1, fs: 13 }); p.text(xm * .6, 1.6, '金：策略迭代（每次）', { c: 'gold', bold: 1, fs: 13 });
        },
        info: s => { const H = slowC(Math.round(s.g * 100) / 100); return `γ=${fmt(s.g)}：价值迭代误差降到 0.01 用 <b>${H.rounds || '1500 多'}</b> 轮；策略迭代评估 ${H.pis.length} 次就停`; }
      },
      {
        sec: 'D 怎么选', title: '箭头表就是控制器',
        q: '收敛得到的策略，拿来控制小车是什么样子？',
        why: ['这是做这一切的目的：一个随状态反应的固定控制器。', '小车走到哪一格，就按哪一格的箭头推。', '日常：养成的习惯，看见情况自然反应｜工业现场：固定增益控制器长期运行'],
        body: R`收敛后\[\pi^\ast(x)=\arg\min_u\big[\ell(x,u)+\gamma V^\ast(f(x,u))\big]\]这张表和时间无关，在线查表即可。点任意格子，小车按箭头一路走到目标。它天然是闭环的：被推到别处就按别处的箭头走。下一章 LQR 处理同样的无限时域问题，只是状态连续、答案是一个公式。`,
        bodyS: '一张固定的路标图，指到哪走哪，永远有效。<br>点格子选起点，看小车沿箭头走到目标停住。挑靠右又跑得快的格子，会看到 ✕：已经来不及了。',
        one: '定常最优策略就是一个固定的反馈控制器。', next: '下一章：状态连续时，线性系统加二次代价有现成公式。',
        drag: '点格子选起点',
        scene: '2d', view: { x: [0, 1], y: [0, 1], free: true },
        init(s) { s.p = [-4, 0]; s.t0 = 0; },
        tap(g, s, q) { const b = board(g, 0, 1, ' '), [a, c] = b.inv(g.X(q[0]), g.Y(q[1])).map(Math.round); if (G.P.includes(a) && G.V.includes(c)) { s.p = [a, c]; s.t0 = s.t; } },
        draw(g, s, t) {
          const h = gridVI(GA, 40), V = h[40], way = [s.p];
          for (let i = 0; i < 8; i++) { const [a, b] = way[way.length - 1], u = V.pi[key(a, b)]; if (u == null || !isFinite(V[key(a, b)]) || (a === 0 && b === 0)) break; way.push(L.gridStep(a, b, u)); }
          const n = Math.floor((t - (s.t0 || 0)) / .7) % (way.length + 2), m = Math.min(n, way.length - 1);
          const p = board(g, .02, .98, '收敛后的值和箭头');
          drawGrid(p, V, { pol: V.pi, hl: way[m] });
          way.slice(0, m + 1).forEach((q, i) => { if (i) p.line(way[i - 1][0], way[i - 1][1], q[0], q[1], { c: 'gold', w: 2.5, a: .7 }); });
        },
        info: s => { const V = gridVI(GA, 40)[40], z = V[key(...s.p)]; return isFinite(z) ? `起点 (${s.p})：折扣后总代价 ${fmt(z)}` : `起点 (${s.p})：<b class="no">怎样推都会出界</b>`; }
      }
    ],
    quiz: [
      { q: '折扣因子 γ 趋近 1，意味着什么？', o: ['迭代会收敛得更快', '只有眼前的代价才重要', '远处的代价几乎同样重要', '总代价一定变成负数'], a: 2, e: 'γ^k 衰减慢，以后的账几乎全算数；同时收缩变慢，需要更多轮。' },
      { q: '无限时域里，最优策略 π(x) 和时间的关系是？', o: ['与时间无关，只看状态', '每一步都必须换一张表', '只在最后几步有变化', '取决于已经走过的步数'], a: 0, e: '从任何时刻往后看都是无限步，所以同一个状态永远做同样的事。' },
      { q: '价值迭代中，"收缩"保证的是什么？', o: ['有限轮后值一定精确相等', '每一轮的策略都不再改变', '每一轮的值都单调减小', '任何起步值都收敛到同一解'], a: 3, e: '收缩给出唯一不动点和几何收敛，但值可以单调增加，也不一定有限轮精确。' },
      { q: '策略评估解的是哪种方程？', o: ['只含终端代价的单个方程', '固定动作后的线性方程组', '带最小值的非线性方程', '每个状态各自独立的方程'], a: 1, e: '固定动作后没有 min，V 之间是线性关系，但彼此耦合。' },
      { q: '状态很少、γ 很接近 1 时，通常更合适的是？', o: ['两者轮数相同，任选其一', '策略迭代，因为轮数很少', '两种都不能收敛，换别的', '价值迭代，因为每轮便宜'], a: 1, e: '价值迭代轮数随 1/(1−γ) 增长；状态少时解线性方程很便宜。' },
      { q: '“总是等”策略下 V(1)=2+0.5V(1)。V(1) 等于？', o: ['2.5', '3', '2', '4'], a: 3, e: '0.5V(1)=2，得 4。' }
    ],
    drills: [
      { en: R`Two states, \(\gamma=0.5\). In A: action "stay" costs 3 and stays in A, action "move" costs 4 and goes to B. In B: cost 1, stay in B. Starting with \(V_0=0\), compute two sweeps of value iteration.`, de: R`Zwei Zustände, \(\gamma=0{,}5\). In A: Aktion "bleiben" kostet 3 und bleibt in A, Aktion "gehen" kostet 4 und führt nach B. In B: Kosten 1, bleibt in B. Berechnen Sie ausgehend von \(V_0=0\) zwei Iterationen der Wertiteration.`, q: R`两个状态，\(\gamma=0.5\)。A："停"花 3 留在 A，"走"花 4 到 B。B：花 1 留在 B。从 \(V_0=0\) 起做两轮价值迭代。`, s: [R`第 1 轮：\(V(A)=\min(3,4)=3\)，\(V(B)=1\)`, R`第 2 轮：停 \(3+0.5\times3=4.5\)，走 \(4+0.5\times1=4.5\)`, R`\(V(B)=1+0.5\times1=1.5\)`], a: R`\(V_2=(4.5,\ 1.5)\)，A 处两个动作暂时打平` },
      { en: R`For the same two-state problem perform one step of policy iteration starting from "stay" in A: evaluate the policy, then improve it.`, de: R`Führen Sie für dasselbe Problem einen Schritt der Strategieiteration aus, beginnend mit "bleiben" in A: erst Bewertung, dann Verbesserung.`, q: R`同一问题，从"在 A 停"出发做一步策略迭代：先评估，再改进。`, s: [R`\(V(B)=1+0.5V(B)\Rightarrow 2\)`, R`\(V(A)=3+0.5V(A)\Rightarrow 6\)`, R`改进：停 \(3+0.5\times6=6\)，走 \(4+0.5\times2=5\)`], a: R`改为"走"，新值 \(V(A)=5\)` },
      { en: R`Value iteration with \(\gamma=0.5\) gives \(\|V_1-V_0\|_\infty=4\). How many sweeps \(k\) guarantee \(\|V_k-V^*\|_\infty\le0.1\)? Use \(\|V_k-V^*\|_\infty\le\frac{\gamma^k}{1-\gamma}\|V_1-V_0\|_\infty\).`, de: R`Die Wertiteration mit \(\gamma=0{,}5\) liefert \(\|V_1-V_0\|_\infty=4\). Wie viele Iterationen \(k\) garantieren \(\|V_k-V^*\|_\infty\le0{,}1\)? Verwenden Sie \(\|V_k-V^*\|_\infty\le\frac{\gamma^k}{1-\gamma}\|V_1-V_0\|_\infty\).`, q: R`\(\gamma=0.5\)，\(\|V_1-V_0\|_\infty=4\)。用 \(\|V_k-V^\ast\|\le\dfrac{\gamma^k}{1-\gamma}\|V_1-V_0\|\)，最少几轮保证误差 \(\le0.1\)？`, s: [R`上界 \(=\dfrac{0.5^k}{0.5}\times4=8\times0.5^k\)`, R`\(k=6\)：\(0.125\)；\(k=7\)：\(0.0625\)`], a: R`\(k=7\)` },
      { en: R`A robot is at distance 1 from its goal. The action costs 1 and reaches the goal with probability 0.5, otherwise it stays. The goal is free and absorbing, \(\gamma=0.8\). Compute the value of repeating this action. Is a second action with sure cost 2 better?`, de: R`Ein Roboter ist 1 Schritt vom Ziel entfernt. Die Aktion kostet 1 und erreicht das Ziel mit Wahrscheinlichkeit 0,5, sonst bleibt er. Das Ziel ist kostenfrei und absorbierend, \(\gamma=0{,}8\). Berechnen Sie den Wert, diese Aktion zu wiederholen. Ist eine zweite Aktion mit sicheren Kosten 2 besser?`, q: R`离目标 1 格。动作花 1，以 0.5 到达，否则原地；目标不花钱、不离开，\(\gamma=0.8\)。一直用这个动作的值是多少？另有一个花 2 必到的动作，是否更好？`, s: [R`\(V=1+0.8\times0.5V=1+0.4V\)`, R`\(V=1/0.6\approx1.67\)`, R`用另一个动作的 Q 值是 \(2+0=2\)`], a: R`\(V\approx1.67<2\)，不换` }
    ],
    summary: [
      { t: '折扣', d: '无限长账单变有限', f: R`\sum\gamma^k\ell_k` },
      { t: '定常贝尔曼方程', d: '两边都含 V', f: R`V=\min_u[\ell+\gamma V(f)]` },
      { t: '价值迭代', d: '反复代入直到不变', f: R`V_{k+1}=TV_k` },
      { t: '收缩与停止', d: '差距每轮缩 γ 倍', f: R`\|V_k-V^*\|\le\frac{\gamma}{1-\gamma}\|V_k-V_{k-1}\|` },
      { t: '策略评估', d: '固定动作，解线性方程组', f: R`V^\pi=\ell_\pi+\gamma V^\pi(f_\pi)` },
      { t: '策略迭代', d: '评估与贪心改进交替', f: R`\pi'=\arg\min_u[\ell+\gamma V^\pi(f)]` }
    ],
    read: [
      { b: 'sb', s: '讲策略评估、策略迭代、价值迭代的部分', t: '看策略评估、改进、策略迭代和价值迭代' },
      { b: 'bertsekas', s: '第 2 卷折扣问题部分', t: '看收缩映射给出的收敛证明' }
    ]
  });
})();
