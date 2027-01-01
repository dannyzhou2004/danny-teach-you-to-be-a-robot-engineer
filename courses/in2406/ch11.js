/* IN2406 第 11 章：理性决策一：效用 */
(function () {
  const { clamp, seg, range, lerp } = LA, L = LIB_in2406, n2 = x => L.n(x, 2), n3 = x => L.n(x, 3);
  /* 选路问题：近路（户外）怕雨，远路（室内）稳妥 */
  const UT = { near: { dry: 100, rain: 10 }, far: { dry: 60, rain: 60 } }, eu = (a, p) => (1 - p) * UT[a].dry + p * UT[a].rain, bestU = p => Math.max(eu('near', p), eu('far', p));
  /* 有噪声的预报：hit=下雨时报雨，fa=没雨时报雨 */
  const voi = (p, hit, fa) => { const pr = p * hit + (1 - p) * fa, ps = 1 - pr, qr = pr ? p * hit / pr : 0, qs = ps ? p * (1 - hit) / ps : 0; const u0 = bestU(p), u1 = pr * bestU(qr) + ps * bestU(qs); return { pr, ps, qr, qs, u0, u1, v: u1 - u0, ur: bestU(qr), us: bestU(qs) }; };
  const pie = (g, x, y, R, ps, cols, t0 = 0) => { let a = Math.PI / 2 + t0; ps.forEach((p, i) => { if (p <= 0) return; const P = [[x, y], ...range(41, k => { const b = a - 2 * Math.PI * p * k / 40; return [x + R * Math.cos(b), y + R * Math.sin(b)]; })]; g.poly(P, { fill: cols[i], fa: .65, c: 'ink', w: 1.5 }); const m = a - Math.PI * p; if (p > .06) g.text(x + R * .6 * Math.cos(m), y + R * .6 * Math.sin(m), n2(p), { bold: 1, fs: 16, bg: false }); a -= 2 * Math.PI * p; }); };
  const ACT = [{ n: '乘电梯', o: p => [['不挤', 1 - p, 90, 'green'], ['拥挤', p, 30, 'orange']] }, { n: '走坡道', o: () => [['顺利', .95, 80, 'green'], ['翻倒', .05, -100, 'red']] }, { n: '走户外', o: () => [['没雨', .6, 100, 'green'], ['下雨', .4, 20, 'blue']] }], EU = o => o.reduce((a, [, p, u]) => a + p * u, 0);
  const BOT = [['甲', [.9, .3, .5]], ['乙', [.5, .8, .7]], ['丙', [.2, .9, .9]]], ATT = ['价格低', '续航长', '载重大'];

  RCI.chapter(11, {
    title: '理性决策一：效用', en: 'Rational Decisions I: Utility',
    intro: { need: '第 8 章的条件概率与贝叶斯公式，第 9 章的网络画法。', goals: ['用彩票的写法表示不确定的结果，说出偏好公理的作用', '计算期望效用并选出最优行动', '由效用函数判断风险态度，算出确定性等价', '判断严格占优与随机占优，会用加权的多属性效用', '评估决策网络，并完整手算信息价值'] },
    steps: [
      {
        sec: 'A 效用', title: '每个行动都是一张彩票',
        why: ['概率只告诉你"可能发生什么"，没说"该怎么做"。', '把结果的好坏也写成数，和概率合在一起，就能算出最好的行动。', '日常：要不要提前出门、要不要买延保｜工业现场：机器人选路、排产、设备是现在修还是再撑一周'],
        q: '知道了可能性，该怎么做决定？',
        body: R`一个行动的结果不确定，就写成<b>彩票</b>（lottery）：\[L=[p_1,S_1;\ p_2,S_2;\ \dots;\ p_n,S_n],\quad \textstyle\sum p_i=1\]结果 \(S_i\) 也可以又是一张彩票。智能体对彩票有<b>偏好</b>：<ul><li>\(A\succ B\)：更喜欢 A</li><li>\(A\sim B\)：无所谓</li><li>\(A\succsim B\)：A 不比 B 差</li></ul><b>决策论 = 概率论 + 效用论</b>。画面三张转盘就是送货机器人的三条路，指针停在哪里由概率决定。`,
        bodyS: '三个抽奖转盘摆在面前：一个又大又稳，偶尔抽到小奖；一个大奖很多，却有一小块画着"翻倒"；还有一个要看天气。你只能转一个。<br>光看"哪块面积大"不够，还要看<b>每一块写的是什么</b>。这一章就学怎样把"面积"和"写的是什么"合成一个数，再比大小。',
        one: '行动 = 彩票：一组结果，各有各的概率。', next: '喜欢和不喜欢，有没有一定要遵守的规矩？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'p', label: '电梯拥挤的概率', min: 0, max: 1, step: .05, val: .3 }],
        draw(g, s, t) { ACT.forEach((a, i) => { const x = 1.75 + i * 3.25, o = a.o(s.p), th = t * 1.1 + i, u = (th / (2 * Math.PI)) % 1; pie(g, x, 5, 1.35, o.map(q => q[1]), o.map(q => q[3])); g.arrow(x, 5, x + 1.15 * Math.sin(2 * Math.PI * u), 5 + 1.15 * Math.cos(2 * Math.PI * u), { c: 'ink', w: 4 }); g.text(x, 6.9, a.n, { bold: 1, fs: 18 }); const hit = u < o[0][1] ? 0 : 1; o.forEach((q, j) => g.text(x, 3.15 - j * .5, `${n2(q[1])}：${q[0]}`, { bold: hit === j, fs: 15, c: hit === j ? q[3] : 'mut' })); g.text(x, g.narrow ? 1.75 : 1.9, `L = [${n2(o[0][1])}, ${o[0][0]}；${g.narrow ? '\n' : ''}${n2(o[1][1])}, ${o[1][0]}]`, { fs: g.narrow ? 11 : 13.5 }); }); L.note(g, 5, .9, '选行动，就是选一张彩票', { fs: 17, c: 'purple' }); }
      },
      {
        sec: 'A 效用', title: '偏好要守哪些规矩',
        g: { q: '有人说：我喜欢 A 胜过 B，喜欢 B 胜过 C，又喜欢 C 胜过 A。这样的人会怎样？', o: ['没什么问题，个人口味', '会被人一圈圈地骗走钱', '无法做任何选择'], a: 1, why: '他手里有 A。用 C 加一块钱换他的 A，他愿意；用 B 加钱换 C，也愿意；再用 A 换 B，还愿意。转一圈东西没变，钱少了三块。' },
        q: '偏好有没有一定要遵守的规矩？',
        body: '理性偏好的六条公理：<ul><li><b>可比较</b>：A ≻ B、B ≻ A、A ∼ B 三者必居其一</li><li><b>传递</b>：A ≻ B 且 B ≻ C，则 A ≻ C</li><li><b>连续</b>：A ≻ B ≻ C，则有某个 p 使 [p, A; 1−p, C] ∼ B</li><li><b>可替换</b>：无所谓的两样，在彩票里可以互换</li><li><b>单调</b>：A ≻ B 时，更喜欢 A 概率更大的彩票</li><li><b>可分解</b>：多层彩票按概率规则压成一层</li></ul>违反传递性就会陷入<b>金钱泵</b>（money pump）。',
        bodyS: '小明用贴纸换贴纸。他觉得老虎比狮子好，狮子比熊好，可又觉得熊比老虎好。小红看出来了，跟他说："给我一毛钱，用好的换你手里的。"<b>换了一圈，小明手里还是那张贴纸，钱却越来越少</b>。<br>画面就是这个循环，看右边的钱怎样往下掉。规矩不是要管你喜欢什么，只是要你<b>别自相矛盾</b>。',
        one: '公理只要求偏好前后一致；不一致就会被榨干。', next: '守了这些规矩，能得到什么好处？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        draw(g, s, t) { const P = [[2.9, 6.4], [4.9, 3], [.9, 3]], N = ['A', 'B', 'C'], k = s.locked ? 0 : Math.floor(t / 1.1), hold = [0, 2, 1][k % 3], nx = [0, 2, 1][(k + 1) % 3], f = s.locked ? 0 : seg(t / 1.1 - k, .3, .9);[[0, 1], [1, 2], [2, 0]].forEach(([a, b]) => { g.edge(...P[a], ...P[b], { r: 34, w: 4, c: 'gray' }); g.text((P[a][0] + P[b][0]) / 2, (P[a][1] + P[b][1]) / 2, '≻', { bold: 1, fs: 19, c: 'red' }); }); N.forEach((n, i) => g.node(...P[i], n, { r: 34, fs: 22, fill: i === hold ? 'orange' : 'panel', tc: i === hold ? 'white' : 'ink', c: i === hold ? 'orange' : 'ink', w: 3 })); g.text(2.9, 1.8, '箭头从更喜欢的指向较不喜欢的', { fs: 13.5, c: 'mut' }); if (s.locked) return; g.dot(lerp(P[hold][0], P[nx][0], f), lerp(P[hold][1], P[nx][1], f) + .7, { r: 10, c: 'green' }); const M = Math.max(0, 20 - k); g.text(7.8, 7, `钱：${M} 元`, { bold: 1, fs: 22, c: M < 8 ? 'red' : 'green' }); range(M, i => g.rect(6.6 + (i % 5) * .5, 2 + Math.floor(i / 5) * .95, .42, .8, { fill: 'gold', c: 'orange', w: 1.5, r: 5 })); L.note(g, 5, .8, M ? `手里 ${N[hold]}，付 1 元换成更喜欢的 ${N[nx]}` : '钱被榨干，手里还是原来的东西', { fs: 17, c: 'red' }); }
      },
      {
        sec: 'A 效用', title: '效用函数一定存在，但不唯一',
        q: '守了公理，有什么好处？',
        body: R`<b>定理</b>（冯·诺依曼、摩根斯坦）：偏好满足这些公理，就<b>存在</b>实数函数 U，使\[A\succ B\iff U(A)>U(B),\qquad U([p_1,S_1;\dots;p_n,S_n])=\sum_i p_i\,U(S_i)\]于是理性等于<b>最大化期望效用</b>（MEU）。<br>U 不唯一：\(U'(S)=a\,U(S)+b\)，\(a>0\)，行为完全一样。没有不确定性时，任何<b>保持次序</b>的函数都行。拖动 a、b，看排名是否改变。`,
        bodyS: '温度可以用摄氏，也可以用华氏，数字不同，但<b>哪天更热不会变</b>。效用也一样：所有的数都乘 3 再加 50，选出来的还是同一个。<br>把 a 拖到负数，就像把温度计倒过来，最冷的成了最热的，选择全乱了。<br>注意：智能体不必真的在脑子里算效用，只要它的选择前后一致，旁人就能替它写出一个效用函数来。',
        one: '偏好一致 ⇒ 存在效用；乘正数、加常数不改变选择。', next: '那就来算一次期望效用。',
        mis: '效用 100 就是"两倍好"于 50——零点和单位都可以随便改，比值没有意义，差的比例才有。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'a', label: '乘以 a', min: -1.5, max: 2, step: .1, val: 1 }, { k: 'b', label: '加上 b', min: -60, max: 60, step: 5, val: 0 }],
        draw(g, s) { const U = ACT.map(a => EU(a.o(.3))), V = U.map(u => s.a * u + s.b), top = V.indexOf(Math.max(...V)), t0 = U.indexOf(Math.max(...U)), y0 = 3.6, k = .022; g.line(.5, y0, 9.5, y0, { c: 'ink', w: 2 }); g.text(.45, y0, '0', { align: 'right', c: 'mut' }); ACT.forEach((a, i) => { const x = 2 + i * 3, h = clamp(V[i] * k, -2.6, 3.9), col = i === top ? 'green' : 'gray'; g.rect(x - .7, Math.min(y0, y0 + h), 1.4, Math.abs(h), { fill: col, fa: .75, c: null, r: 4 }); g.text(x, y0 + h, L.n(V[i], 1), { dy: h >= 0 ? -14 : 14, bold: 1, fs: 18, c: i === top ? 'green' : 'ink' }); g.text(x, 7.75, a.n, { bold: 1, fs: 16, c: i === top ? 'green' : 'mut' }); }); L.note(g, 5, .45, s.a > 0 ? `U' = ${n2(s.a)}·U + ${s.b}：最优仍是${ACT[top].n}` : s.a === 0 ? 'a = 0：所有行动变得一样，信息全丢了' : `a 为负：最优变成${ACT[top].n}，偏好被颠倒`, { fs: 17, c: s.a > 0 && top === t0 ? 'green' : 'red' }); }
      },
      {
        sec: 'A 效用', title: '期望效用：乘一乘，加一加',
        q: '来算一次：走哪条路？',
        body: R`<b>期望效用</b>（expected utility）：\[EU(a\mid \mathbf e)=\sum_{s'}P(\mathrm{Result}(a)=s'\mid a,\mathbf e)\,U(s')\]<b>最大期望效用原则</b>：选 \(\arg\max_a EU(a\mid\mathbf e)\)。<br>拥挤概率 0.3 时：<ul><li>电梯 0.7×90 + 0.3×30 = <b>72</b></li><li>坡道 0.95×80 − 0.05×100 = 71</li><li>户外 0.6×100 + 0.4×20 = 68</li></ul>拖动拥挤概率，看什么时候该换路。概率很小但后果严重的事（翻倒 −100），也会把期望拉低。`,
        bodyS: '每条路打一个总分：把每种结局的分数按<b>发生的可能性打折</b>，再加起来。电梯七成时候得 90 分，三成时候得 30 分，平均下来 72 分。三条路比一比，挑最高的。<br>画面里每个方块的宽是可能性，高是分数，<b>面积就是它的贡献</b>；往下的红块是要扣掉的面积。',
        one: '期望效用 = 概率 × 效用，全部相加，取最大。', next: '结果是钱的时候，效用就等于钱数吗？',
        ex: { q: '电梯拥挤概率是多少时，电梯和坡道一样好？', s: ['电梯：90(1−p) + 30p = 90 − 60p', '坡道：71', '90 − 60p = 71 → p = 19/60'], a: 'p ≈ 0.317。超过它就走坡道。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'p', label: '电梯拥挤的概率', min: 0, max: 1, step: .05, val: .3 }],
        draw(g, s) { const E = ACT.map(a => EU(a.o(s.p))), top = E.indexOf(Math.max(...E)), k = .034; ACT.forEach((a, i) => { const x0 = .45 + i * 3.25, w = 2.6, y0 = 3; let x = x0; g.line(x0 - .1, y0, x0 + w + .1, y0, { c: 'ink', w: 2 }); a.o(s.p).forEach(([n, p, u, c]) => { const ww = Math.max(p * w, .001), h = u * k * (u < 0 ? .45 : 1); g.rect(x, Math.min(y0, y0 + h), ww, Math.abs(h), { fill: c, fa: .55, c: 'ink', w: 1.2, r: 2 }); if (ww > .5) g.text(x + ww / 2, y0 + h / 2, `${n}\n${u}`, { bold: 1, fs: 14.5, bg: false }); else if (p) g.text(x + ww / 2, y0 + h, `${n} ${u}`, { fs: 13, dy: u < 0 ? 12 : -10, bold: 1, dx: -10 }); x += ww; }); g.line(x0, y0 + E[i] * k, x0 + w, y0 + E[i] * k, { c: 'purple', w: 3, dash: [6, 5] }); g.text(x0 + w / 2, 7.6, a.n, { bold: 1, fs: 18, c: i === top ? 'green' : 'ink' }); g.text(x0 + w / 2, 7, `EU = ${L.n(E[i], 1)}`, { bold: 1, fs: 19, c: i === top ? 'green' : 'purple' }); }); L.note(g, 5, .6, `选 ${ACT[top].n}：期望效用 ${L.n(E[top], 1)}（紫线 = 平均高度）`, { fs: 17, c: 'green' }); }
      },
      {
        sec: 'B 风险', title: '风险态度：稳拿还是搏一把',
        g: { q: '二选一：稳拿 400 元；或者抛硬币，正面拿 1000 元、反面拿 0 元。大多数人会选？', o: ['抛硬币，平均更多', '稳拿 400 元', '两者一样'], a: 1, why: '从 0 到 400 元带来的满足，比从 600 到 1000 元更多。平均钱数更大，不代表平均满足更大。' },
        q: '效用就等于钱数吗？',
        body: R`<b>期望金额</b>（EMV）是钱的平均，期望效用是满足的平均。画面取 \(U(x)=(x/1000)^{\rho}\)：<ul><li>\(\rho<1\)：曲线<b>下凹</b>，\(U(L)<U(\mathrm{EMV})\)，<b>风险厌恶</b></li><li>\(\rho=1\)：直线，<b>风险中性</b></li><li>\(\rho>1\)：上凸，<b>风险偏好</b></li></ul><b>确定性等价</b>（certainty equivalent, CE）：和彩票一样好的那笔确定的钱。<b>保险费</b>（insurance premium）= EMV − CE。\(\rho=0.5\) 时 CE = 250，保险费 250。`,
        bodyS: '肚子很饿时，第一个包子值千金，第十个就吃不下了。<b>东西越多，再多一点带来的开心越少</b>。所以"一半机会十个包子、一半机会饿肚子"，不如稳稳拿到四个。<br>保险公司就靠这个活着：你愿意多付一点钱，换掉那个可怕的坏结果。拖动曲线弯的程度，看红点"相当于稳拿多少钱"怎样移动。',
        one: '下凹 = 怕风险；CE 是与彩票等价的确定金额。', next: '一个人的效用曲线，怎么测出来？',
        ex: { q: 'U(x) = √x。彩票 [0.5, 900 元; 0.5, 100 元]。求 EMV、EU、CE 和保险费。', s: ['EMV = 500', 'EU = 0.5×30 + 0.5×10 = 20', 'CE：√x = 20 → x = 400', '保险费 = 500 − 400'], a: 'CE 400 元，保险费 100 元。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'r', label: '弯曲 ρ', min: .3, max: 2.5, step: .1, val: .5 }, { k: 'p', label: '拿 1000 的概率', min: .05, max: .95, step: .05, val: .5 }],
        draw(g, s) { const p = g.panel(0, 0, 1, .8, { x: [-90, 1060], y: [-.12, 1.1] }), U = x => Math.pow(x / 1000, s.r), r = s.locked ? 1 : s.r; p.axes({ at: [0, 0], xt: [200, 400, 600, 800, 1000], yt: [0, .5, 1] }); p.text(1000, -.09, '元', { c: 'mut', dx: 20 }); p.text(60, 1.06, '效用 U', { bold: 1, c: 'blue' }); if (s.locked) { p.text(500, .5, '满足随钱数怎样变化？', { fs: 18, bold: 1, c: 'purple' }); return; } void r; p.plot(U, 0, 1000, { c: 'blue', w: 4 }); p.line(0, 0, 1000, 1, { c: 'gray', w: 2, dash: [6, 5] }); const emv = 1000 * s.p, eu0 = s.p, ce = 1000 * Math.pow(eu0, 1 / s.r); p.dot(0, 0, { r: 7, c: 'ink' }); p.dot(1000, 1, { r: 7, c: 'ink' }); p.line(emv, 0, emv, U(emv), { c: 'gold', w: 2.5, dash: [5, 5] }); p.dot(emv, U(emv), { r: 8, c: 'gold' }); p.dot(emv, eu0, { r: 8, c: 'purple' }); p.line(Math.min(ce, emv), eu0, Math.max(ce, emv), eu0, { c: 'red', w: 4 }); p.line(ce, eu0, ce, 0, { c: 'red', w: 3 }); p.dot(ce, eu0, { r: 9, c: 'red' }); p.text(ce, 0, `CE ${Math.round(ce)}`, { dy: 30, bold: 1, c: 'red', fs: 15 }); p.text(emv, 0, `EMV ${Math.round(emv)}`, { dy: 48, bold: 1, c: 'gold', fs: 15 }); p.text(emv, eu0, `EU = ${n2(eu0)}`, { dx: 48, dy: 12, bold: 1, c: 'purple', fs: 14.5 }); g.text(5, g.narrow ? .35 : 1.1, s.r < .95 ? `风险厌恶：愿付保险费 ${Math.round(emv - ce)} 元` : s.r > 1.05 ? `风险偏好：要多给 ${Math.round(ce - emv)} 元才肯放弃彩票` : '风险中性：只看平均金额', { bold: 1, fs: g.narrow ? 15 : 19, c: s.r < .95 ? 'red' : 'mut' }); }
      },
      {
        sec: 'B 风险', title: '怎样测出一个人的效用',
        q: '效用曲线怎么测出来？',
        body: R`<b>标准彩票</b>（standard lottery）法：<ol><li>最好的结果定为 \(u_\top=1\)，最坏的定为 \(u_\bot=0\)</li><li>对任一中间结果 S，问："<b>稳得 S</b>，还是要彩票 \([p,u_\top;\ 1-p,u_\bot]\)？"</li><li>调 p，直到你觉得<b>无所谓</b>，此时 \(U(S)=p\)</li></ol>依据是连续公理和期望效用公式：\(U(S)=p\cdot1+(1-p)\cdot0\)。拖动滑块，找到你自己的无所谓点，四种结果的效用就排好了。`,
        bodyS: '想知道你多喜欢"第二喜欢的玩具"？拿它和一个转盘比：转盘上绿色一块是最喜欢的，红色一块是什么都没有。绿色很大时你会选转盘，绿色很小时你会选玩具。中间有一个大小，<b>让你左右为难</b>，那块绿色占多少，你对这个玩具的喜欢就是多少分。<br>动手试试，每个人的答案都不一样，没有对错。',
        one: '和"最好/最坏"的彩票比，无所谓时的 p 就是效用。', next: '好坏不止一个方面，既要快又要便宜，怎么比？',
        note: '真人常常违反公理。Kahneman 和 Tversky（1979）的实验里，多数人选"稳得 3000"而不选"80% 得 4000"，却又选"20% 得 4000"而不选"25% 得 3000"。前者要求 U(3000) > 0.8·U(4000)，后者要求它小于，自相矛盾（取 U(0)=0）。MEU 说的是应当怎样做，不是人实际怎样做。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'o', label: '结果 S', opts: [[0, '晚到 10 分钟'], [1, '晚到 1 小时'], [2, '包装压坏'], [3, '送错人']], val: 0, on: (v, s) => { s.p = s.U[v]; } }, { k: 'p', label: '准时送达的概率 p', min: 0, max: 1, step: .01, val: .9, on: (v, s) => { s.U[s.o] = v; } }],
        init(s) { s.U = [.9, .6, .45, .2]; s.p = .9; },
        draw(g, s) { const N = ['晚到 10 分钟', '晚到 1 小时', '包装压坏', '送错人']; g.box(2.2, 6, 3.4, 1.3, N[s.o], { fs: 19, c: 'blue', w: 4 }); g.text(2.2, 7.1, '稳得', { bold: 1, fs: 16, c: 'blue' }); g.text(4.6, 6, '∼', { bold: 1, fs: 34, c: 'purple' }); g.text(4.6, 5.3, '无所谓？', { fs: 14, c: 'purple' }); pie(g, 7.2, 5.9, 1.35, [s.p, 1 - s.p], ['green', 'red']); g.text(7.2, 7.6, '标准彩票', { bold: 1, fs: 16 }); g.text(8.7, 6.9, '准时送达', { bold: 1, c: 'green', align: 'left', fs: 13.5 }); g.text(8.7, 5.2, '包裹丢失', { bold: 1, c: 'red', align: 'left', fs: 13.5 }); const y = 2.3; g.line(.8, y, 9.2, y, { c: 'ink', w: 3 }); [['丢失', 0, 'red'], ['准时', 1, 'green']].forEach(([n, u, c]) => { g.dot(.8 + 8.4 * u, y, { r: 9, c }); g.text(.8 + 8.4 * u, y, `${n} ${u}`, { dy: 22, bold: 1, c }); }); s.U.forEach((u, i) => { const x = .8 + 8.4 * u, on = i === s.o; g.dot(x, y, { r: on ? 11 : 7, c: on ? 'orange' : 'blue' }); g.text(x, y, `${N[i]} ${n2(u)}`, { dy: i % 2 ? 24 : -24, bold: on, fs: 13.5, c: on ? 'orange' : 'blue' }); }); L.note(g, 5, .6, `U(${N[s.o]}) = ${n2(s.p)}`, { fs: 19, c: 'orange' }); }
      },
      {
        sec: 'C 属性', title: '占优：不用打分就能淘汰',
        q: '好坏不止一个方面，怎么比？',
        body: R`<b>严格占优</b>（strict dominance）：方案 A 在<b>每个</b>属性上都比 B 好，B 直接淘汰，不需要效用函数。<br><b>随机占优</b>（stochastic dominance）：结果是分布时，比较<b>累积分布</b>。属性越大越好时，A 占优 B，若对一切 x\[P(X_A\le x)\ \le\ P(X_B\le x)\]即 A 的累积曲线处处不高于 B，且某处更低。这时<b>任何</b>单调递增的效用函数都认为 A 不比 B 差。曲线<b>相交</b>就分不出来，要靠效用。`,
        bodyS: '买书包：甲又便宜又结实，乙又贵又不结实，不用犹豫，<b>乙直接出局</b>。<br>结果不确定时也有类似的办法：两家快递，如果无论你定哪个标准，"达标的机会"都是甲比乙大，那也不用再想。<br>画面第一幅，点一下画面就能把橙色的点移过去，看灰色区域里谁被淘汰；第二幅，看两条曲线有没有交叉。',
        one: '处处不差、某处更好，就占优，对手直接淘汰。', next: '谁也不占优谁的时候，怎样打总分？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '第一幅：点画面移动橙色方案', knobs: [{ type: 'chips', k: 'm', label: '看', opts: [['a', '严格占优'], ['b', '随机占优']], val: 'a' }, { k: 'c', label: 'A 的中心', min: 2, max: 8, step: .25, val: 5.5 }, { k: 'w', label: 'A 的宽度', min: .5, max: 3, step: .25, val: 1.5 }],
        init(s) { s.q = [3.2, 3.4]; }, tap(g, s, [x, y]) { if (s.m === 'a' && x > 1 && x < 9.5 && y > 1.4 && y < 7.6) s.q = [x, y]; },
        draw(g, s) { if (s.m === 'a') { const O = [['甲', 2.2, 6.3], ['乙', 4.9, 4.6], ['丙', 7.7, 2.6], ['丁', 6.6, 6.2]], q = s.q; g.arrow(1, 1.3, 9.7, 1.3, { c: 'ink', w: 2 }); g.arrow(1, 1.3, 1, 7.7, { c: 'ink', w: 2 }); g.text(9.2, .95, '时间（越小越好）', { align: 'right', fs: 14, c: 'mut' }); g.text(1.15, 7.7, '费用（越小越好）', { align: 'left', fs: 14, c: 'mut' }); g.rect(q[0], q[1], 9.6 - q[0], 7.5 - q[1], { fill: 'gray', fa: .22, c: null, r: 0 }); const out = []; O.forEach(([n, x, y]) => { const d = x > q[0] && y > q[1]; if (d) out.push(n); g.node(x, y, n, { r: 22, fs: 17, fill: d ? 'line' : 'sky', tc: d ? 'mut' : 'ink', c: d ? 'gray' : 'blue', w: 3 }); if (d) g.cross(x, y, { r: 15, c: 'red', w: 4 }); }); g.node(q[0], q[1], '新', { r: 22, fs: 17, fill: 'orange', tc: 'white', c: 'orange' }); const by = O.filter(([, x, y]) => x < q[0] && y < q[1]).map(o => o[0]); L.note(g, 5, .45, by.length ? `新方案被 ${by.join('、')} 占优，出局` : out.length ? `又慢又贵的 ${out.join('、')} 被淘汰` : '没有谁占优谁：各有长短', { fs: 17, c: by.length ? 'red' : 'purple' }); return; } const a0 = s.c - s.w, a1 = s.c + s.w, b0 = 3, b1 = 6, cdf = (x, lo, hi) => clamp((x - lo) / (hi - lo), 0, 1), p = g.panel(0, 0, 1, .32, { title: '收益的分布', x: [-.4, 11.5], y: [-.05, 1.1] }), q = g.panel(0, .36, 1, .84, { title: '累积分布 P(X ≤ x)', x: [-.4, 11.5], y: [-.1, 1.14] }); p.rect(b0, 0, b1 - b0, 1 / (b1 - b0), { fill: 'blue', fa: .4, c: 'blue', w: 2.5, r: 0 }); p.rect(a0, 0, a1 - a0, 1 / (a1 - a0), { fill: 'orange', fa: .4, c: 'orange', w: 2.5, r: 0 }); p.line(0, 0, 11, 0, { c: 'ink', w: 1.5 }); q.axes({ at: [0, 0], xt: [2, 4, 6, 8, 10], yt: [0, .5, 1] }); q.path([[0, 0], [b0, 0], [b1, 1], [11, 1]], { c: 'blue', w: 4 }); q.path([[0, 0], [a0, 0], [a1, 1], [11, 1]], { c: 'orange', w: 4 }); void cdf; const A = a0 >= b0 && a1 >= b1 && (a0 > b0 || a1 > b1), B = a0 <= b0 && a1 <= b1 && (a0 < b0 || a1 < b1); g.text(5, .85, A ? 'A（橙）的曲线处处不高于 B：A 随机占优' : B ? 'B（蓝）的曲线处处不高于 A：B 随机占优' : a0 === b0 && a1 === b1 ? '两个分布一样' : '曲线相交：分不出，要看效用函数', { bold: 1, fs: 18, c: A ? 'orange' : B ? 'blue' : 'red' }); }
      },
      {
        sec: 'C 属性', title: '多属性效用：加权打分', noterm: ['价值函数'],
        q: '谁也不占优谁时，怎样打总分？',
        body: R`属性多时，直接问每种组合的效用，问题数指数增长，要靠<b>偏好结构</b>简化。<br><b>偏好独立</b>（preference independence）：比较属性 1、2 的取舍时，不受属性 3 取何值影响。若所有属性<b>相互偏好独立</b>，价值函数可写成相加的形式：\[V(x_1,\dots,x_n)=\sum_i w_i\,V_i(x_i)\]这是对<b>确定</b>结果的。有不确定性时需要更强的<b>效用独立</b>，一般得到含乘积项的形式。拖动权重看谁夺冠。`,
        bodyS: '挑机器人：甲便宜，但电池不耐用；丙又耐用又有力，可是贵；乙样样中等。先给每一项打 0 到 1 的分，再问自己<b>"我有多在乎这一项"</b>，按在乎的程度加起来。<br>不过有的东西不能分开打分：左鞋和右鞋，单独一只毫无用处。这种情况，简单相加就不对了。',
        one: '相互偏好独立时，总价值 = 各属性加权和。', next: '变量一多，怎样把决定也画进网络里？',
        ex: { q: '权重：价格 0.4，续航 0.3，载重 0.3。算甲、乙、丙的总分。', s: ['甲：0.4×0.9 + 0.3×0.3 + 0.3×0.5 = 0.60', '乙：0.4×0.5 + 0.3×0.8 + 0.3×0.7 = 0.65', '丙：0.4×0.2 + 0.3×0.9 + 0.3×0.9 = 0.62'], a: '乙最高，0.65。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'a', label: '价格的权重', min: 0, max: 1, step: .05, val: .4 }, { k: 'b', label: '续航占剩下的', min: 0, max: 1, step: .05, val: .5, fmt: v => Math.round(v * 100) + '%' }],
        draw(g, s) { const w = [s.a, (1 - s.a) * s.b, (1 - s.a) * (1 - s.b)], C = ['gold', 'green', 'blue'], V = BOT.map(b => LA.sum(b[1].map((v, i) => v * w[i]))), top = V.indexOf(Math.max(...V)); ATT.forEach((a, i) => { const x = 1.6 + i * 3.1; g.rect(x - (g.narrow ? .75 : .25), 7.25, .4, .4, { fill: C[i], fa: .75, c: null, r: 3 }); g.text(x + (g.narrow ? -.25 : .3), 7.45, `${a}${g.narrow ? '\n' : '　'}权重 ${n2(w[i])}`, { align: 'left', bold: 1, fs: g.narrow ? 11 : 15 }); }); BOT.forEach(([n, v], i) => { const y = 5.8 - i * 1.65; let x = 1.5; g.text(1.2, y, n, { bold: 1, fs: 22, c: i === top ? 'purple' : 'ink', align: 'right' }); v.forEach((q, j) => { const ww = q * w[j] * 7; g.rect(x, y - .42, ww, .84, { fill: C[j], fa: .75, c: 'panel', w: 1, r: 2 }); if (ww > .85) g.text(x + ww / 2, y, `${n2(q)}×${n2(w[j])}`, { fs: 13, bold: 1, bg: false }); x += ww; }); g.text(x + .15, y, n3(V[i]), { align: 'left', bold: 1, fs: 20, c: i === top ? 'purple' : 'ink' }); }); L.note(g, 5, .8, `总分最高：${BOT[top][0]}`, { fs: 18, c: 'purple' }); }
      },
      {
        sec: 'D 信息', title: '决策网络：把行动画进网络',
        q: '怎样把决定也画进网络？',
        body: R`<b>决策网络</b>（decision network）在贝叶斯网络上加两种结点：<ul><li><b>椭圆</b>：机会结点，随机变量</li><li><b>方框</b>：决策结点，由你选</li><li><b>菱形</b>：效用结点，父结点是直接影响好坏的变量</li></ul>求解：<ol><li>代入证据</li><li>对决策的<b>每个取值</b>：当作证据，求效用父结点的后验，算期望效用</li><li>选最大的</li></ol>例：不看预报，近路 0.7×100+0.3×10 = 73，远路 60，选近路。`,
        bodyS: '骨牌图里多了两样东西：<b>方块是你自己能推的</b>，推哪边由你；<b>菱形是记分牌</b>，它只看最后谁倒了。椭圆还是老天爷决定的。<br>怎么玩？先假装推"近路"，算算记分牌平均多少分；再假装推"远路"，算一遍；选高的。切换预报：报了雨，老天爷那块牌的可能性就变了，选择也跟着变。',
        one: '每个决策试一遍，算期望效用，取最大。', next: '看预报要花钱。这条信息值多少？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'f', label: '预报', opts: [['n', '没看'], ['r', '报雨'], ['s', '报晴']], val: 'n' }],
        draw(g, s) { const v = voi(.3, .9, .2), p = s.f === 'n' ? .3 : s.f === 'r' ? v.qr : v.qs, E = ['near', 'far'].map(a => eu(a, p)), b = E[0] >= E[1] ? 0 : 1; L.net(g, { W: [2, 6.9], F: [2, 5], A: [5.4, 6.9], U: [5.4, 5] }, [['W', 'F'], ['W', 'U'], ['A', 'U'], ['F', 'A']], { rx: 1, ry: .42, fs: 16, names: { W: '下雨', F: '预报', A: '选路', U: '效用' }, node: n => n === 'A' ? { shape: 'box', fill: 'orange', fa: .35, c: 'orange', w: 4 } : n === 'U' ? { shape: 'dia', fill: 'green', fa: .3, c: 'green', w: 4 } : n === 'F' && s.f !== 'n' ? { fill: 'purple', fa: .4, c: 'purple', w: 4, sub: s.f === 'r' ? '= 报雨' : '= 报晴' } : {}, edge: (a, c) => a === 'F' && c === 'A' ? { dash: [7, 5], c: 'purple' } : {} }); g.text(3.6, 6.15, '先看到', { c: 'purple', fs: 13, bold: 1, dx: 26, dy: 4 }); g.table(7, 7.4, [['效用', '没雨', '下雨'], ['近路', 100, 10], ['远路', 60, 60]], { cw: [.9, .95, .95], rh: .55, head: 1, fs: 14.5 }); g.table(7, 5.4, [['P(预报|天气)', '报雨', '报晴'], ['下雨', '0.9', '0.1'], ['没雨', '0.2', '0.8']], { cw: [1.3, .75, .75], rh: .5, head: 1, fs: 13 }); g.text(5, 3.5, `P(下雨${s.f === 'n' ? '' : s.f === 'r' ? ' | 报雨' : ' | 报晴'}) = ${n3(p)}`, { bold: 1, fs: 19, c: 'blue' }); ['近路', '远路'].forEach((n, i) => { const y = 2.6 - i * .95, on = i === b; g.rect(.4, y - .4, 9.2, .8, { fill: on ? 'green' : 'panel', fa: on ? .2 : 1, c: on ? 'green' : 'line', w: on ? 4 : 1.5, r: 9 }); const a = i ? 'far' : 'near'; g.text(5, y, `${n}：${n3(1 - p)}×${UT[a].dry} + ${n3(p)}×${UT[a].rain} = ${L.n(E[i], 1)}${on ? '　← 选它' : ''}`, { bold: on, fs: 17, bg: false }); }); }
      },
      {
        sec: 'D 信息', title: '信息价值：看一眼值多少',
        why: ['收集信息要花时间和钱，不是越多越好。', '信息的价值能提前算出来：它平均能让决定改善多少。', '日常：值不值得为买手机去看十篇测评｜工业现场：该不该停机做一次检测，该装哪种传感器'],
        q: '这条信息值多少钱？',
        body: R`<b>信息价值</b>（value of perfect information, VPI）：看到 \(E_j\) 后再决定，比现在就决定，期望效用平均多多少：\[\mathrm{VPI}_{\mathbf e}(E_j)=\Big(\sum_k P(e_{jk}\mid\mathbf e)\,\max_a EU(a\mid\mathbf e,e_{jk})\Big)-\max_a EU(a\mid\mathbf e)\]"perfect"指<b>准确得知 \(E_j\) 的值</b>，而 \(E_j\) 本身可以是有误差的预报。<br>默认数字：看预报 80.9，不看 73，<b>值 7.9</b>。预报若百分之百准，值 15。`,
        bodyS: '出门前要不要花钱问一句天气？想象两种人生：一种<b>不问就走</b>，平均 73 分；一种<b>问了再走</b>，听说有雨就走远路，听说天晴就走近路，平均 80.9 分。<b>差出来的 7.9 分，就是这句话的价钱</b>。要价比它低，就问；比它高，就别问。<br>把"雨时报雨"往下拖到和"晴时报雨"一样大，看这句话怎样变得一文不值。',
        one: '信息价值 = 看了再决定的平均 − 现在就决定的。', next: '什么时候信息最值钱，什么时候一文不值？',
        ex: { q: '完整手算默认数字：P(雨)=0.3，雨时报雨 0.9，晴时报雨 0.2。', s: ['不看：max(73, 60) = 73', 'P(报雨) = 0.3×0.9 + 0.7×0.2 = 0.41；P(雨|报雨) = 0.27/0.41 ≈ 0.659', '报雨：近路 0.341×100 + 0.659×10 ≈ 40.7，远路 60 → 选远路 60', 'P(报晴) = 0.59；P(雨|报晴) = 0.03/0.59 ≈ 0.051', '报晴：近路 ≈ 95.4 → 选近路', '平均：0.41×60 + 0.59×95.4 = 24.6 + 56.3 = 80.9'], a: 'VPI = 80.9 − 73 = 7.9' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'p', label: 'P(下雨)', min: 0, max: 1, step: .05, val: .3 }, { k: 'h', label: '雨时报雨', min: 0, max: 1, step: .05, val: .9 }, { k: 'f', label: '晴时报雨', min: 0, max: 1, step: .05, val: .2 }],
        draw(g, s) { const v = voi(s.p, s.h, s.f), nm = p => eu('near', p) >= eu('far', p) ? '近路' : '远路'; g.box(2.1, 6.9, 3.6, 1, '现在就决定', { fs: 17, c: 'gray', w: 3 }); g.arrow(4, 6.9, 5.2, 6.9, { c: 'gray', w: 3 }); g.box(7.4, 6.9, 4.2, 1, `${nm(s.p)}，EU = ${L.n(v.u0, 1)}`, { fs: 18, c: 'gray', w: 3 }); g.box(1.5, 3.7, 2.4, 1, '先看预报', { fs: 17, c: 'purple', w: 4 }); [[5.1, '报雨', v.pr, v.qr, v.ur, 'blue'], [2.3, '报晴', v.ps, v.qs, v.us, 'gold']].forEach(([y, n, q, r, u, c]) => { g.line(2.75, 3.7, 4.2, y, { c, w: 2 + 8 * q }); g.text(3.35, (3.7 + y) / 2, n3(q), { bold: 1, fs: 16, c, dy: y > 3.7 ? -14 : 14 }); if (q > 0) { g.rect(4.25, y - .72, 5.5, 1.44, { fill: c, fa: .12, c, w: 3, r: 12 }); g.text(7, y + .34, `${n}：P(雨) = ${n3(r)}`, { bold: 1, fs: 15.5, bg: false }); g.text(7, y - .3, `近 ${L.n(eu('near', r), 1)}，远 60 → ${nm(r)} ${L.n(u, 1)}`, { bold: 1, fs: 17, bg: false }); } }); L.note(g, 5, .95, `${n3(v.pr)}×${L.n(v.ur, 1)} + ${n3(v.ps)}×${L.n(v.us, 1)} = ${L.n(v.u1, 1)}${g.narrow ? '\n' : '；'}价值 = ${L.n(v.u1, 1)} − ${L.n(v.u0, 1)} = ${L.n(v.v, 1)}`, { fs: g.narrow ? 14 : 17, c: v.v > .05 ? 'green' : 'red' }); if (v.v <= .05) g.text(5, .35, '不管预报说什么，决定都一样，所以不值钱', { c: 'red', bold: 1, fs: 14 }); }
      },
      {
        sec: 'D 信息', title: '信息什么时候值钱',
        g: { q: '下面哪种情况，去问天气最值得？', o: ['几乎肯定会下雨，淋雨的损失又很大', '眼下两路难分高下，优劣全看天气', '晴雨难料，但两条路受天气的影响一样'], a: 1, why: '几乎确定的时候，问不问都会做同样的决定；两条路受天气影响一样时，知道了也不会换路。只有答案很可能改变决定，而且改对了好处很大，信息才值钱。' },
        q: '什么时候最值钱，什么时候一文不值？',
        body: R`信息价值的性质：<ul><li><b>不为负</b>：最差也就是不理它。（指平均而言，单次可能坏事）</li><li><b>不能相加</b>：\(\mathrm{VPI}(E_j,E_k)\ne\mathrm{VPI}(E_j)+\mathrm{VPI}(E_k)\)，两份相同的报告不值两倍</li><li><b>与次序无关</b>：先看哪个，总价值相同</li></ul>画面：蓝线是"现在就决定"，绿线是"完全知道天气再决定"，差距就是信息价值。它在两种行动打平处最大：\(100-90p=60\)，\(p\approx0.444\)，价值约 22.2。`,
        bodyS: '你已经打定主意要去看电影，再问"影评好不好"就是浪费时间，<b>因为答案不会改变你的决定</b>。正犹豫看电影还是打球，一句影评就值大钱。<br>拖动下雨的可能性：最左边几乎肯定没雨，绿线蓝线贴在一起；中间某处差得最远；最右边又贴上了。',
        one: '会改变决定的信息才值钱；价值从不为负。', next: '一次决定会算了。一连串决定，前一步影响后一步，怎么办？',
        mis: '传感器越多越好——每多一个都要问：它的读数会改变我的行动吗？不会，就是白花钱。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'p', label: 'P(下雨)', min: 0, max: 1, step: .01, val: .3 }],
        draw(g, s) { const p = g.panel(0, 0, 1, .82, { x: [-.09, 1.08], y: [-8, 112] }), q = s.p, pf = x => (1 - x) * 100 + x * 60; p.axes({ at: [0, 0], xt: [.25, .5, .75, 1], yt: [0, 20, 40, 60, 80, 100] }); p.text(1.03, 6, 'P(雨)', { c: 'mut' }); p.plot(x => eu('near', x), 0, 1, { c: 'gold', w: 2.5, dash: [7, 5] }); p.plot(() => 60, 0, 1, { c: 'gray', w: 2.5, dash: [7, 5] }); p.text(.88, eu('near', .88), '近路', { dy: -14, bold: 1, c: 'gold' }); p.text(.12, 60, '远路', { dy: 14, bold: 1, c: 'gray' }); if (s.locked) return; const X = range(61, i => i / 60); p.path([...X.map(x => [x, pf(x)]), ...X.slice().reverse().map(x => [x, bestU(x)])], { fill: 'green', fa: .15, c: null, close: true }); p.path(X.map(x => [x, bestU(x)]), { c: 'blue', w: 5 }); p.plot(pf, 0, 1, { c: 'green', w: 5 }); p.text(.62, pf(.62), '知道天气再决定', { dy: -16, bold: 1, c: 'green', dx: 26 }); p.text(.72, 60, '现在就决定', { dy: 16, bold: 1, c: 'blue' }); p.line(q, bestU(q), q, pf(q), { c: 'red', w: 6 }); p.dot(q, bestU(q), { r: 8, c: 'blue' }); p.dot(q, pf(q), { r: 8, c: 'green' }); const v = pf(q) - bestU(q); g.text(5, g.narrow ? .7 : 1, `信息价值 = ${L.n(pf(q), 1)} − ${L.n(bestU(q), 1)} = ${L.n(v, 1)}`, { bold: 1, fs: g.narrow ? 15 : 21, c: 'red' }); g.text(5, g.narrow ? .2 : .4, v < 4 ? '决定基本已经明了，问了也不改' : Math.abs(q - .444) < .06 ? '两条路打平附近：最值钱' : '有可能改变决定', { fs: 15, c: 'mut' }); }
      }
    ],
    quiz: [
      { q: 'U(x)=√x，彩票 [0.5, 100 元; 0.5, 0 元] 的确定性等价是？', o: ['50 元', '25 元', '5 元', '10 元'], a: 1, e: 'EU = 0.5×10 = 5，√x = 5 → 25 元。比期望金额 50 元少，说明风险厌恶。' },
      { q: '下面哪种变换<b>不会</b>改变不确定情况下的理性选择？', o: ["U' = U²", "U' = −U", "U' = ln(U+1)", "U' = 3U + 7"], a: 3, e: '只有乘正数加常数能保证所有彩票的次序不变。平方、对数虽然保持确定结果的次序，但会改变风险态度。' },
      { q: '信息价值可能是负的吗？', o: ['不会，大不了忽略它', '会，信息有时会误导人', '只有完美信息才不会', '看决策者的风险态度'], a: 0, e: '对期望效用最大化的智能体，平均来说看了不会更差。购买信息的费用要另外减去。' },
      { q: '决策网络中，菱形表示？', o: ['决策结点', '机会结点', '效用结点', '证据结点'], a: 2, e: '方框是决策，椭圆是机会，菱形是效用。' },
      { q: 'A 随机占优 B，意味着？', o: ['A 的任一结果都好过 B 的任一结果', 'A 的期望值更高，同时方差也更小', '只有风险中性的人才会更喜欢 A', 'A 对任何递增的效用函数都不吃亏'], a: 3, e: '随机占优是分布之间的比较，不要求每次结果都更好，也与风险态度无关。' },
      { q: '违反传递性的偏好，最直接的后果是？', o: ['概率加起来不等于 1', '能被人一圈圈榨走钱', '没法对任何两个结果表态', '所有彩票的期望效用都相等'], a: 1, e: 'A≻B≻C≻A 时，每一步他都愿意付一点钱交换，转一圈回到原处。' }
    ],
    drills: [
      { q: '三个行动，两种天气，P(晴)=0.6。效用（晴，雨）：X (80, 10)，Y (50, 45)，Z (45, 40)。(a) 有没有被占优的？(b) 选哪个？(c) P(晴) 为多少时 X 和 Y 一样？', en: R`Three actions, two kinds of weather, P(sunny)=0.6. Utilities (sunny, rainy): X (80, 10), Y (50, 45), Z (45, 40). (a) Is any action dominated? (b) Which one do you choose? (c) For which P(sunny) are X and Y equally good?`, s: ['(a) Y 在两种天气下都优于 Z → Z 被严格占优', '(b) X：0.6×80+0.4×10 = 52；Y：0.6×50+0.4×45 = 48', '(c) 80p+10(1−p) = 50p+45(1−p) → 30p = 35(1−p)'], a: '(a) Z 出局　(b) 选 X，52　(c) p = 35/65 ≈ 0.538' },
      { q: 'U(x)=ln(x)。你有 100 元。赌局：一半机会财产变成 200，一半机会变成 50。(a) 期望金额？(b) 接受吗？(c) 确定性等价？', en: R`U(x)=ln(x). You have 100 yuan. Gamble: with one half your wealth becomes 200, with one half it becomes 50. (a) What is the expected monetary value? (b) Do you accept? (c) What is the certainty equivalent?`, s: ['(a) 0.5×200 + 0.5×50 = 125', '(b) EU = 0.5(ln200 + ln50) = 0.5·ln(10000) = ln100，和不赌一样', '(c) CE = 100'], a: '(a) 125 元　(b) 无所谓，EU 恰好等于 ln100　(c) 100 元，保险费 25 元。' },
      { q: '行动 A：好天气 50，坏天气 −10；行动 B：总是 20。P(好)=0.6。(a) 现在选哪个？(b) 准确得知天气，价值多少？', en: R`Action A: 50 in good weather, −10 in bad weather; action B: always 20. P(good)=0.6. (a) Which do you choose now? (b) How much is exact knowledge of the weather worth?`, s: ['(a) A：0.6×50 − 0.4×10 = 26；B：20 → 选 A', '(b) 好 → A 得 50；坏 → B 得 20；平均 0.6×50 + 0.4×20 = 38'], a: '(a) A，26　(b) 38 − 26 = 12' },
      { q: '买一台二手电机：好的概率 0.7，好则 +200，坏则 −150；不买 0。检测费 20：好电机通过率 0.9，坏电机通过率 0.3。该不该检测？', en: R`You may buy a second-hand motor: it is good with probability 0.7, worth +200 if good and −150 if bad; not buying gives 0. A test costs 20: a good motor passes with 0.9, a bad motor passes with 0.3. Should you test?`, s: ['不检测：0.7×200 − 0.3×150 = 95 → 买', '通过：0.63+0.09 = 0.72；P(好|通过) = 0.875；EU(买) = 175 − 18.75 = 156.25', '不通过：0.28；P(好|不通过) = 0.07/0.28 = 0.25；EU(买) = 50 − 112.5 < 0 → 不买，0', '检测后平均：0.72×156.25 = 112.5'], a: '信息价值 112.5 − 95 = 17.5，低于 20 元的检测费：不检测，直接买。' }
    ],
    summary: [
      { t: '彩票', d: '结果加概率', f: R`[p_1,S_1;\dots;p_n,S_n]` },
      { t: '期望效用', d: '概率乘效用，选最大', f: R`\sum_i p_i\,U(S_i)` },
      { t: '不唯一', d: '正仿射变换不改变选择', f: R`U'=aU+b,\ a>0` },
      { t: '风险厌恶', d: 'U 下凹；保险费 = EMV − CE' },
      { t: '占优', d: '处处不差、某处更好，直接淘汰对手' },
      { t: '信息价值', d: '看了再决定，减去现在就决定；不为负', f: R`\sum_k P(e_k)\max_a EU-\max_a EU` }
    ],
    read: [ { b: 'aima', s: '第 4 版第 16 章 16.1–16.6 节（第 3 版第 16 章）', t: '读效用理论、决策网络和信息价值' } ]
  });
})();
