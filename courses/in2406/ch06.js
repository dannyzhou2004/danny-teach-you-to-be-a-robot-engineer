/* IN2406 第 6 章：一阶逻辑 */
(function () {
  const { clamp, seg, range } = LA, L = LIB_in2406, TF = b => b ? '真' : '假';
  /* 一阶公式求值：['all','x',f] ['ex','x',f] ['=',a,b] ['not'|'and'|'or'|'imp'|'iff',…] [谓词, 项…]；项 = 变量或对象名 */
  const OP = { not: 1, and: 1, or: 1, imp: 1, iff: 1 };
  const fo = (f, W, e = {}) => { const [h, ...a] = f, tm = x => x in e ? e[x] : x; if (h === 'all') return W.dom.every(d => fo(a[1], W, Object.assign({}, e, { [a[0]]: d }))); if (h === 'ex') return W.dom.some(d => fo(a[1], W, Object.assign({}, e, { [a[0]]: d }))); if (h === '=') return tm(a[0]) === tm(a[1]); if (h === 'not') return !fo(a[0], W, e); if (h === 'and') return a.every(x => fo(x, W, e)); if (h === 'or') return a.some(x => fo(x, W, e)); if (h === 'imp') return !fo(a[0], W, e) || fo(a[1], W, e); if (h === 'iff') return fo(a[0], W, e) === fo(a[1], W, e); return !!W.rel[h](...a.map(tm)); }; void OP;
  /* 仓库小世界：2 台机器人，3 个箱子 */
  const DOM = ['红', '蓝', '甲', '乙', '丙'], mk = s => ({ dom: DOM, rel: { Robot: x => x === '红' || x === '蓝', Box: x => '甲乙丙'.includes(x), Charged: x => !!s.ch[x], Heavy: x => !!s.hv[x], Carries: (x, y) => s.car.some(([a, b]) => a === x && b === y) } });
  const init = s => { s.ch = { 红: 1, 蓝: 1 }; s.hv = { 甲: 1 }; s.car = [['红', '甲'], ['蓝', '乙']]; };
  const WP = { 红: [1.3, 6.3], 蓝: [1.3, 4.3], 甲: [4.4, 6.5], 乙: [4.4, 4.5], 丙: [6.7, 5.4] };
  const world = (g, s, o = {}) => { s.car.forEach(([a, b]) => g.arrow(WP[a][0] + .55, WP[a][1], WP[b][0] - .6, WP[b][1], { c: 'purple', w: 4, label: o.noc ? null : 'Carries', lk: .5, fs: 13 })); ['红', '蓝'].forEach(r => { const [x, y] = WP[r]; L.bot(g, x, y - .55, 1.25, { c: r === '红' ? 'red' : 'blue' }); g.text(x, y - .55, `${r === '红' ? 'Red' : 'Blue'}　${s.ch[r] ? '有电' : '没电'}`, { dy: 13, bold: 1, fs: 13.5, c: s.ch[r] ? 'green' : 'mut' }); }); ['甲', '乙', '丙'].forEach((b, i) => { const [x, y] = WP[b], hv = s.hv[b]; g.rect(x - .5, y - .45, 1, .9, { fill: hv ? 'orange' : 'panel', fa: hv ? .4 : 1, c: hv ? 'orange' : 'gold', w: 3, r: 6 }); g.text(x, y, 'Box' + (i + 1), { bold: 1, bg: false, dy: -6 }); g.text(x, y, hv ? '重' : '轻', { fs: 13, bg: false, dy: 11, c: hv ? 'orange' : 'mut', bold: 1 }); }); };
  const tapW = (g, s, [x, y]) => Object.keys(WP).forEach(k => { if (Math.hypot(WP[k][0] - x, WP[k][1] - y) < .75) { const m = '甲乙丙'.includes(k) ? s.hv : s.ch; m[k] = m[k] ? 0 : 1; } });
  const EN = { 红: 'Red', 蓝: 'Blue', 甲: 'Box1', 乙: 'Box2', 丙: 'Box3' };
  const NM = ['安', '波', '辰', '丹'];

  /* 语法着色 */
  const SY = {
    a: { s: [['∀', 'q'], ['x', 'v'], [' ', ''], ['Robot', 'p'], ['(', ''], ['x', 'v'], [')', ''], [' ⇒ ', 'c'], ['Charged', 'p'], ['(', ''], ['x', 'v'], [')', '']], z: '每台机器人都有电' },
    b: { s: [['Carries', 'p'], ['(', ''], ['Red', 'k'], [', ', ''], ['Box1', 'k'], [')', ''], [' ∧ ', 'c'], ['Heavy', 'p'], ['(', ''], ['Box1', 'k'], [')', '']], z: 'Red 拿着 Box1，而且 Box1 很重' },
    c: { s: [['∃', 'q'], ['y', 'v'], [' ', ''], ['Carries', 'p'], ['(', ''], ['Red', 'k'], [', ', ''], ['y', 'v'], [')', ''], [' ∧ ', 'c'], ['Owner', 'f'], ['(', ''], ['y', 'v'], [')', ''], [' = ', 'c'], ['Anna', 'k']], z: 'Red 拿着某样东西，它的主人是 Anna' }
  }, CAT = { q: ['量词', 'red'], v: ['变量', 'blue'], p: ['谓词：是真是假', 'purple'], k: ['常量：一个对象', 'green'], f: ['函数：对象 → 对象', 'orange'], c: ['联结词、等号', 'mut'] };

  const TRS = [
    ['所有重箱子都被某台机器人拿着', '∀x (Box(x) ∧ Heavy(x)) ⇒ ∃r (Robot(r) ∧ Carries(r, x))', '∀x Box(x) ∧ Heavy(x) ∧ ∃r …', '用 ∧ 就成了"世上一切都是重箱子"', ['all', 'x', ['imp', ['and', ['Box', 'x'], ['Heavy', 'x']], ['ex', 'r', ['and', ['Robot', 'r'], ['Carries', 'r', 'x']]]]]],
    ['没有机器人拿着重箱子', '¬∃r ∃x (Robot(r) ∧ Box(x) ∧ Heavy(x) ∧ Carries(r, x))', '∃r ∃x ¬(…)', '那只是说"有一对不满足"', ['not', ['ex', 'r', ['ex', 'x', ['and', ['Robot', 'r'], ['Box', 'x'], ['Heavy', 'x'], ['Carries', 'r', 'x']]]]]],
    ['只有有电的机器人才拿东西', '∀r (Robot(r) ∧ ∃x Carries(r, x)) ⇒ Charged(r)', '∀r (Robot(r) ∧ Charged(r)) ⇒ ∃x Carries(r, x)', '方向反了："只有 A 才 B"是 B ⇒ A', ['all', 'r', ['imp', ['and', ['Robot', 'r'], ['ex', 'x', ['Carries', 'r', 'x']]], ['Charged', 'r']]]],
    ['有一个箱子没人拿', '∃x (Box(x) ∧ ¬∃r Carries(r, x))', '∃x Box(x) ⇒ ¬∃r Carries(r, x)', '∃ 配 ⇒ 几乎总是真，没说出内容', ['ex', 'x', ['and', ['Box', 'x'], ['not', ['ex', 'r', ['Carries', 'r', 'x']]]]]]
  ];
  const KEP = [['① 明确要回答的问题', '电机什么时候会转？\n哪些输入会让它转？'], ['② 收集相关知识', '信号只有 0 和 1；\n或门：有一个 1 就出 1；与门：全 1 才出 1'], ['③ 定词汇', '常量 G1、G2、I1、I2、I3；函数 Type(g)、\nIn(n, g)、Out(g)、Signal(t)；谓词 Connected(a, b)'], ['④ 写通用公理', '∀a,b Connected(a,b) ⇒ Signal(a) = Signal(b)\n∀g Type(g)=OR ⇒ (Signal(Out(g))=1 ⇔ ∃n Signal(In(n,g))=1)'], ['⑤ 写这个具体电路', 'Type(G1)=OR，Type(G2)=AND，\nConnected(I1, In(1,G1))，Connected(Out(G1), In(1,G2)) …'], ['⑥ 提问', '∃i₁,i₂,i₃ 使 Signal(Out(G2)) = 1？\n答案：一组组代换'], ['⑦ 调试', '答不出来或答错，多半是漏了公理，\n例如忘了写 0 ≠ 1']];

  RCI.chapter(6, {
    title: '一阶逻辑', en: 'First-Order Logic',
    intro: { need: '第 5 章的联结词和真值表。', goals: ['分清常量、谓词、函数、变量、项、原子句', '在一个给定的小世界里判断带量词的句子是真是假', '给 ∀ 和 ∃ 选对联结词，并会否定带量词的句子', '把日常句子翻译成一阶逻辑，用等词表达"恰好一个"', '按七个步骤为一个小领域建知识库'] },
    steps: [
      {
        sec: 'A 语言', title: '一句话管住一百间房',
        why: ['命题逻辑里，每间房的规则都要单独写一条，房间越多越长。', '一阶逻辑能直接谈论对象、对象的性质、对象之间的关系，一句话覆盖全部。', '日常：说"所有的猫都怕水"，不用给每只猫各说一遍｜工业现场：设备本体库、产品配置规则都用这种"对每个……"的写法'],
        q: '100 间房要写 100 遍规则吗？',
        body: R`命题逻辑只有"事实"，每个事实一个符号。<b>一阶逻辑</b>（first-order logic, FOL）认为世界由三样东西构成：<ul><li><b>对象</b>（objects）：房间、机器人、箱子</li><li><b>关系</b>（relations）：红的、重的、相邻、拿着</li><li><b>函数</b>（functions）：某物的主人、某门的输出</li></ul>于是"房间潮，当且仅当某个相邻的房间漏水"只要一句：\[\forall x\ \mathit{Damp}(x)\Leftrightarrow\exists y\,\big(\mathit{Adj}(x,y)\land \mathit{Leak}(y)\big)\]房间再多也不用改。`,
        bodyS: '命题逻辑像<b>一页页手写的便条</b>："1 号房潮说明 2 号漏""2 号房潮说明 1 号或 3 号漏"……房子加一间，便条就要加一张，旁边那张还得改。<br>一阶逻辑像一条<b>写在墙上的规定</b>："哪间潮，隔壁就有一间漏。"拖动房间数，左边的便条越堆越高，右边永远是那一句。',
        one: '一阶逻辑能谈论对象、关系和"所有""存在"。', next: '这句话里的符号，各自是什么身份？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'n', label: '房间数', min: 3, max: 100, step: 1, val: 8 }],
        draw(g, s, t) {
          const u = '₀₁₂₃₄₅₆₇₈₉', sb = n => String(n).split('').map(d => u[d]).join(''), rule = i => `D${sb(i)} ⇔ ` + [i - 1, i + 1].filter(j => j >= 1 && j <= s.n).map(j => 'L' + sb(j)).join(' ∨ '); g.text(2.4, 7.6, `命题逻辑：${s.n} 条规则`, { bold: 1, c: 'red', fs: 17 }); const show = Math.min(11, s.n), k = Math.min(show, Math.floor(t * 6) + 1); range(k, i => { const j = s.n <= 11 || i < 9 ? i + 1 : i === 9 ? 0 : s.n; g.rect(.5, 6.95 - i * .56 - .24, 3.8, .48, { fill: 'red', fa: .07, c: 'line', w: 1.2, r: 5 }); g.text(2.4, 6.95 - i * .56, j ? rule(j) : '……', { bold: 1, fs: 14.5, bg: false }); });
          g.text(7.3, 7.6, '一阶逻辑：1 条', { bold: 1, c: 'green', fs: 17 }); g.rect(4.75, 4.6, 5.1, 1.9, { fill: 'green', fa: .1, c: 'green', w: 3, r: 12 }); g.text(7.3, 5.9, '∀x  Damp(x) ⇔', { bold: 1, fs: 17, bg: false }); g.text(7.3, 5.15, '∃y (Adj(x, y) ∧ Leak(y))', { bold: 1, fs: 17, bg: false }); const m = Math.min(s.n, 20), w = 4.8 / m, lk = Math.floor(t) % m; range(m, i => { const damp = Math.abs(i - lk) === 1; g.rect(4.9 + i * w, 2.6, w * .92, .9, { fill: i === lk ? 'blue' : damp ? 'sky' : 'panel', fa: i === lk ? .8 : damp ? .5 : 1, c: 'line', w: 1.2, r: 3 }); }); g.text(7.3, 2.2, '深蓝 = 漏水，浅蓝 = 潮', { fs: 13, c: 'mut' }); if (s.n > 20) g.text(7.3, 1.8, '（只画前 20 间）', { fs: 12, c: 'mut' });
        }
      },
      {
        sec: 'A 语言', title: '语法：认一认每个符号的身份',
        q: '句子里的符号，各自是什么身份？',
        body: R`<ul><li><b>常量</b>（constant）：指一个对象，如 \(\mathit{Red}\)、\(\mathit{Box1}\)</li><li><b>变量</b>（variable）：\(x,y\)，待定的对象</li><li><b>函数</b>（function）：输入对象，输出<b>对象</b>，如 \(\mathit{Owner}(y)\)</li><li><b>谓词</b>（predicate）：输入对象，输出<b>真假</b>，如 \(\mathit{Heavy}(x)\)</li><li><b>量词</b>（quantifier）：\(\forall\) 任意，\(\exists\) 存在</li></ul><b>项</b>（term）指一个对象：常量、变量、函数套项。<b>原子句</b>：谓词加项，或 \(\text{项}=\text{项}\)。约定：变量小写开头，其余大写开头。`,
        bodyS: '学英语先分词性。这里也一样：<br>• <b>名字</b>（常量）：Red，指着那台红色的机器人。<br>• <b>代词</b>（变量）：它，指谁还没定。<br>• <b>"……的主人"</b>（函数）：给它一个东西，它还你一个人。<br>• <b>"……很重"</b>（谓词）：给它一个东西，它只回答对或不对。<br>最容易混的是最后两个：还给你<b>一样东西</b>的是函数，还给你<b>对错</b>的是谓词。',
        one: '项指对象；谓词加上项，才成了能判真假的句子。', next: '符号写好了，它们到底指什么？',
        mis: 'Heavy(Owner(x)) 可以写，Owner(Heavy(x)) 不行——谓词的结果是真假，不是对象，不能再塞进函数里。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'e', label: '句子', opts: [['a', '每台都有电'], ['b', '拿着重箱子'], ['c', '主人是 Anna']], val: 'c' }],
        draw(g, s, t) { const E = SY[s.e], W = E.s.map(([x, c]) => x.length * (c === 'c' || c === '' ? .17 : .185) + (c ? .06 : 0)), tw = LA.sum(W), sc = Math.min(1.35, 9.4 / tw); let x = 5 - tw * sc / 2; g.text(5, 7.2, E.z, { bold: 1, fs: 18, c: 'mut' }); const cats = [...new Set(E.s.map(q => q[1]).filter(Boolean))], hot = cats[Math.floor(t * .8) % cats.length]; E.s.forEach(([w, c], i) => { const ww = W[i] * sc; if (c && c !== 'c') g.rect(x - .01, 5.2, ww, .8, { fill: CAT[c][1], fa: c === hot ? .3 : .1, c: c === hot ? CAT[c][1] : null, w: 2, r: 5 }); g.text(x + ww / 2, 5.6, w.trim() || ' ', { mono: 1, bold: 1, fs: 21, bg: false, c: c ? CAT[c][1] : 'ink', max: ww * g.ux + 4 }); x += ww; }); Object.keys(CAT).forEach((c, i) => { const X = i % 2 ? 5.3 : .8, Y = 3.6 - Math.floor(i / 2) * .95, on = cats.includes(c); g.rect(X, Y - .35, 3.9, .7, { fill: CAT[c][1], fa: c === hot ? .3 : .1, c: c === hot ? CAT[c][1] : 'line', w: 2, r: 8, a: on ? 1 : .35 }); g.text(X + 1.95, Y, CAT[c][0], { bold: 1, c: CAT[c][1], bg: false, a: on ? 1 : .4 }); }); }
      },
      {
        sec: 'A 语言', title: '语义：对着一个世界判真假',
        q: '符号到底指什么？',
        body: R`<b>模型</b>由两部分组成：<ul><li><b>论域</b>（domain）：一组对象，至少一个。这里 5 个：两台机器人、三个箱子</li><li><b>解释</b>（interpretation）：常量指哪个对象，谓词对哪些对象成立，函数把谁变成谁</li></ul>原子句 \(\mathit{Carries}(\mathit{Red},\mathit{Box1})\) 为真，当且仅当 Red 指的对象和 Box1 指的对象<b>之间确实有这个关系</b>。<br>蕴含的定义不变：KB 为真的所有模型里 α 都真。但论域可以任意大，模型有无穷多个，<b>不能再靠列真值表</b>。`,
        bodyS: '剧本上写着"Red 拿着 Box1"。这句话对不对，得<b>看台上</b>：谁演 Red？哪个道具是 Box1？他手里真拿着吗？剧本是句子，舞台就是模型。换一个剧团，同一句台词可能就不对了。<br>点画面里的箱子和机器人，改变舞台：箱子变重变轻，机器人有电没电。下面的句子跟着变真变假。',
        one: '模型 = 一组对象 + 每个符号指什么；真假要对着模型看。', next: '带"所有"的句子，要逐个对象检查吗？',
        ex: { q: '论域只有 2 个对象，一个常量、一个二元谓词。有多少种不同的解释？', s: ['常量可以指 2 个对象中的任一个：2 种', R`二元谓词对 \(2\times2=4\) 个有序对各定真假：\(2^4=16\) 种`, '相乘'], a: '32 种。这还只是论域大小为 2 的情况。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点箱子：轻 / 重；点机器人：有电 / 没电', init, tap: tapW,
        draw(g, s) { world(g, s); const W = mk(s), Q = [[['Carries', '红', '甲'], 'Carries(Red, Box1)'], [['Carries', '红', '乙'], 'Carries(Red, Box2)'], [['Heavy', '甲'], 'Heavy(Box1)'], [['and', ['Charged', '蓝'], ['not', ['Heavy', '丙']]], 'Charged(Blue) ∧ ¬Heavy(Box3)']]; g.table(1, 3.1, [['句子', '在这个世界里'], ...Q.map(([f, n]) => [n, TF(fo(f, W))])], { cw: [5, 2.6], rh: .54, head: 1, fs: 15, hl: (i, j) => i && j ? (fo(Q[i - 1][0], W) ? 'green' : 'red') : null }); g.text(8.7, 6.7, '论域：\n5 个对象', { bold: 1, c: 'mut' }); }
      },
      {
        sec: 'B 量词', title: '"所有"怎么写',
        g: { q: '"所有机器人都有电"，写成哪个？', o: ['∀x Robot(x) ∧ Charged(x)', '∀x Robot(x) ⇒ Charged(x)', '两个意思一样'], a: 1, why: '用 ∧ 的意思是"世上每样东西都是机器人，而且都有电"，箱子不是机器人，立刻为假。用 ⇒ 时，不是机器人的对象自动通过。' },
        q: '带"所有"的句子要逐个检查吗？',
        body: R`<b>全称量词</b>（universal quantifier）：\(\forall x\,P\) 为真，当且仅当把 x 换成<b>论域里每一个对象</b>，P 都真。相当于一长串"与"：\[P(\mathit{Red})\land P(\mathit{Blue})\land P(\mathit{Box1})\land\dots\]"所有 A 都是 B"写成 \[\forall x\ A(x)\Rightarrow B(x)\]不是 A 的对象，前件为假，蕴含自动为真，等于不管它。切换两种写法，看表里箱子那几行。点机器人改变有没有电。`,
        bodyS: '门卫的规定："<b>如果</b>你是员工，<b>就</b>要戴胸牌。"访客没戴胸牌，不违规，规定跟他无关。<br>要是写成"每个人都是员工，而且都戴胸牌"，来一个访客，这句话就错了。<br>画面里逐行检查 5 个对象。箱子不是机器人，用"如果……就"的写法自动放行；用"而且"的写法，三个箱子全都亮红灯。',
        one: '"所有 A 都是 B"：∀x A(x) ⇒ B(x)。', next: '那"有一个"呢，也配 ⇒ 吗？',
        mis: '如果一台机器人也没有，"所有机器人都有电"是假的——恰恰相反，它为真：没有反例。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点机器人：有电 / 没电', knobs: [{ type: 'chips', k: 'c', label: '写法', opts: [['imp', '用 ⇒'], ['and', '用 ∧（错）']], val: 'imp' }], init(s) { init(s); s.car = []; }, tap: tapW,
        draw(g, s, t) { world(g, s); const W = mk(s), c = s.locked ? 'imp' : s.c, k = s.locked ? -1 : Math.floor(t * 2.5), f = x => [c, ['Robot', x], ['Charged', x]], all = DOM.every(x => fo(f(x), W)); g.table(.4, g.narrow ? 2.7 : 3.4, [['x 换成', 'Robot(x)', 'Charged(x)', s.locked ? 'Robot(x) ? Charged(x)' : `Robot(x) ${c === 'imp' ? '⇒' : '∧'} Charged(x)`], ...DOM.map((x, i) => [EN[x], TF(fo(['Robot', x], W)), TF(fo(['Charged', x], W)), i <= k ? TF(fo(f(x), W)) : ''])], { cw: [1.7, 1.8, 1.9, 3.6], rh: .46, head: 1, fs: 14, hl: (i, j) => i && j === 3 && i - 1 <= k ? (fo(f(DOM[i - 1]), W) ? 'green' : 'red') : null }); if (!s.locked) L.note(g, 7.9, 7.3, `整句：${TF(all)}`, { fs: 19, c: all ? 'green' : 'red' }); }
      },
      {
        sec: 'B 量词', title: '"存在"怎么写',
        g: { q: '现在所有箱子都是轻的。句子 ∃x Box(x) ⇒ Heavy(x) 是真是假？', o: ['假，因为现在没有一个重箱子', '真，拿机器人当 x 就成立', '无法判断，要看 x 取哪个对象'], a: 1, why: 'x 取 Red：Box(Red) 为假，蕴含自动为真，整句就真了。它根本没说"有重箱子"。这就是 ∃ 不能配 ⇒ 的原因。' },
        q: '"有一个"也配 ⇒ 吗？',
        body: R`<b>存在量词</b>（existential quantifier）：\(\exists x\,P\) 为真，当且仅当<b>至少有一个对象</b>让 P 为真。相当于一长串"或"：\[P(\mathit{Red})\lor P(\mathit{Blue})\lor P(\mathit{Box1})\lor\dots\]"有的 A 是 B"写成 \[\exists x\ A(x)\land B(x)\]用 ⇒ 的话，随便一个不是 A 的对象就让整句为真，等于没说。<br>口诀：<b>∀ 配 ⇒，∃ 配 ∧</b>。点箱子改变轻重，看两种写法什么时候不一致。`,
        bodyS: '找人："屋里有没有一位<b>既是</b>医生<b>又</b>会开车的？"你要指出一个同时满足两条的人。<br>要是问成"屋里有没有一位，<b>如果</b>他是医生<b>就</b>会开车"，随便拉一个厨师出来都算数，因为他不是医生，这句话对他不起作用。问了等于没问。<br>画面里把箱子都变轻，再比较两种写法。',
        one: '"有的 A 是 B"：∃x A(x) ∧ B(x)。', next: '一句话里同时有"所有"和"存在"，次序要紧吗？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点箱子：轻 / 重', knobs: [{ type: 'chips', k: 'c', label: '写法', opts: [['and', '用 ∧'], ['imp', '用 ⇒（错）']], val: 'imp' }], init(s) { init(s); s.car = []; s.hv = {}; }, tap: tapW,
        draw(g, s, t) { world(g, s); const W = mk(s), k = s.locked ? -1 : Math.floor(t * 2.5), f = x => [s.c, ['Box', x], ['Heavy', x]], any = DOM.some(x => fo(f(x), W)), real = DOM.some(x => fo(['and', ['Box', x], ['Heavy', x]], W)); g.table(.4, g.narrow ? 2.7 : 3.4, [['x 换成', 'Box(x)', 'Heavy(x)', `Box(x) ${s.c === 'imp' ? '⇒' : '∧'} Heavy(x)`], ...DOM.map((x, i) => [EN[x], TF(fo(['Box', x], W)), TF(fo(['Heavy', x], W)), i <= k ? TF(fo(f(x), W)) : ''])], { cw: [1.7, 1.8, 1.9, 3.6], rh: .46, head: 1, fs: 14, hl: (i, j) => i && j === 3 && i - 1 <= k ? (fo(f(DOM[i - 1]), W) ? 'green' : 'red') : null }); if (!s.locked) { L.note(g, 7.9, 7.4, `整句：${TF(any)}`, { fs: 19, c: any ? 'green' : 'red' }); g.text(8.1, 6.75, `实际：${real ? '有' : '没有'}重箱子`, { bold: 1, c: any === real ? 'mut' : 'red' }); } }
      },
      {
        sec: 'B 量词', title: '两个量词：次序不能乱换',
        q: '"所有"和"存在"的次序要紧吗？',
        body: R`\(\mathit{Knows}(x,y)\)：x 认识 y。<ul><li>\(\forall x\,\exists y\ \mathit{Knows}(x,y)\)：每个人都认识<b>某个人</b>，可以各不相同</li><li>\(\exists y\,\forall x\ \mathit{Knows}(x,y)\)：有<b>同一个人</b>，被所有人认识</li></ul>第二句更强：它成立时第一句一定成立，反过来不行。<br>两个<b>相同</b>的量词可以交换：\(\forall x\forall y\equiv\forall y\forall x\)，\(\exists x\exists y\equiv\exists y\exists x\)。<br>看矩阵：第一句是"每一行都有绿格"，第二句是"有一列全绿"。点格子试试。`,
        bodyS: '"每把锁都有一把钥匙能开"和"有一把钥匙能开所有的锁"，差得远了：前者是普通的家，后者是<b>万能钥匙</b>。<br>画面里一行是一个人，绿格是他认识谁。第一句问："<b>每一行</b>都有绿的吗？"第二句问："有没有<b>一整列</b>都是绿的？"点格子，造一个只有第一句成立的世界。',
        one: '∀x∃y：各有各的；∃y∀x：同一个管所有。', next: '"不是所有"和"没有一个"，怎么写才对？',
        ex: { q: '论域 {1, 2, 3}，Less(x,y) 表示 x < y。判断 ∀x∃y Less(x,y) 和 ∃y∀x (Less(x,y) ∨ x = y)。', s: ['第一句：x=1 有 2；x=2 有 3；x=3 没有更大的 → 假', '第二句：取 y=3，1<3、2<3、3=3 → 真'], a: '第一句假，第二句真。若论域换成全体整数，第一句真，第二句假：真假依赖模型。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点格子：认识 / 不认识', init(s) { s.K = [[0, 1, 0, 0], [0, 0, 1, 0], [1, 0, 0, 0], [0, 0, 1, 0]]; },
        tap(g, s, [x, y]) { const j = Math.floor((x - 1.6) / 1.05), i = Math.floor((6.6 - y) / 1.05); if (i >= 0 && i < 4 && j >= 0 && j < 4) s.K[i][j] = s.K[i][j] ? 0 : 1; },
        draw(g, s) { const u = 1.05, a = s.K.every(r => r.some(Boolean)), c = range(4, j => s.K.every(r => r[j])), b = c.some(Boolean); g.text(3.7, 7.7, 'y（被认识的人）', { c: 'mut', fs: 13.5 }); NM.forEach((n, i) => { g.text(1.6 + (i + .5) * u, 7, n, { bold: 1, fs: 17 }); g.text(1.25, 6.6 - (i + .5) * u, n, { bold: 1, fs: 17 }); NM.forEach((_, j) => g.rect(1.6 + j * u, 6.6 - (i + 1) * u, u * .94, u * .94, { fill: s.K[i][j] ? 'green' : 'panel', fa: s.K[i][j] ? .7 : 1, c: 'line', w: 1.5, r: 6 })); const ok = s.K[i].some(Boolean); g.text(1.6 + 4.2 * u, 6.6 - (i + .5) * u, ok ? '有' : '无', { bold: 1, c: ok ? 'green' : 'red', align: 'left' }); g.text(1.6 + (i + .5) * u, 6.6 - 4 * u, c[i] ? '全绿' : '不全', { dy: 15, fs: 13, bold: 1, c: c[i] ? 'green' : 'mut' }); }); g.text(.55, 4.6, 'x', { c: 'mut' }); [['∀x ∃y Knows(x, y)', '每一行都有绿格？', a, 5.6], ['∃y ∀x Knows(x, y)', '有一整列全绿？', b, 3.6]].forEach(([f, z, v, y]) => { g.rect(6.8, y - .75, 3.05, 1.6, { fill: v ? 'green' : 'red', fa: .12, c: v ? 'green' : 'red', w: 3, r: 12 }); g.text(8.32, y + .45, f, { bold: 1, fs: g.narrow ? 11 : 15.5, bg: false }); g.text(8.32, y, z, { fs: 13.5, c: 'mut', bg: false }); g.text(8.32, y - .42, TF(v), { bold: 1, fs: 18, c: v ? 'green' : 'red', bg: false }); }); L.note(g, 5, .9, b ? '第二句成立时，第一句一定成立' : a ? '第一句成立，第二句不成立' : '第一句不成立，第二句也不可能成立', { fs: 16, c: 'purple' }); }
      },
      {
        sec: 'B 量词', title: '否定带量词的句子',
        g: { q: '"不是所有的灯都亮"，等于下面哪句？', o: ['所有的灯都不亮', '至少有一盏灯不亮', '没有一盏灯是亮的'], a: 1, why: '只要有一盏不亮，"全都亮"就不成立。"所有的灯都不亮"强得多，那是"没有一盏亮"。' },
        q: '"不是所有"和"没有一个"怎么写？',
        body: R`否定穿过量词，量词就翻面（量词版的德摩根）：\[\begin{aligned}\lnot\forall x\,P&\equiv\exists x\,\lnot P\\ \lnot\exists x\,P&\equiv\forall x\,\lnot P\\ \forall x\,P&\equiv\lnot\exists x\,\lnot P\\ \exists x\,P&\equiv\lnot\forall x\,\lnot P\end{aligned}\]否定"所有 A 都是 B"：\[\lnot\forall x\,(A\Rightarrow B)\equiv\exists x\,(A\land\lnot B)\]也就是<b>举出一个反例</b>。因为 \(\lnot(A\Rightarrow B)\equiv A\land\lnot B\)。`,
        bodyS: '一排灯。"全亮"的反面，不用全灭，<b>灭一盏</b>就够了。"有一盏亮"的反面，才是<b>全灭</b>。<br>点画面里的灯，看四句话两两结成对子：左边亮绿的时候，右边一定也亮绿，永远同步。记法："非"字往里走一步，撞上量词，就把它翻个个儿。',
        one: '¬ 穿过量词，∀ 变 ∃，∃ 变 ∀。', next: '"恰好一个""至少两个"，又该怎么说？',
        ex: { q: '否定这句话并化简：∀x (Robot(x) ⇒ ∃y Carries(x, y))。', s: ['¬ 穿过 ∀：∃x ¬(Robot(x) ⇒ ∃y Carries(x,y))', '否定蕴含：∃x (Robot(x) ∧ ¬∃y Carries(x,y))', '¬ 穿过 ∃：∃x (Robot(x) ∧ ∀y ¬Carries(x,y))'], a: '∃x (Robot(x) ∧ ∀y ¬Carries(x, y))：有一台机器人两手空空。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点灯：开 / 关', init(s) { s.b = [1, 1, 0, 1, 1]; },
        tap(g, s, [x, y]) { if (y > 5 && y < 7.4) { const i = Math.round((x - 1.6) / 1.7); if (i >= 0 && i < 5) s.b[i] = s.b[i] ? 0 : 1; } },
        draw(g, s) { s.b.forEach((b, i) => { const x = 1.6 + i * 1.7; if (b) g.circle(x, 6.3, .85, { fill: 'yellow', fa: .18, c: null }); g.circle(x, 6.3, .5, { fill: b ? 'yellow' : 'line', c: b ? 'orange' : 'gray', w: 3 }); g.rect(x - .2, 5.5, .4, .32, { fill: 'gray', c: null, r: 3 }); }); if (s.locked) { g.text(5, 3.5, '不是所有的灯都亮', { bold: 1, fs: 20 }); return; } const all = s.b.every(Boolean), any = s.b.some(Boolean), Q = [['¬∀x On(x)', !all, '∃x ¬On(x)', '不是全亮 = 有一盏不亮'], ['¬∃x On(x)', !any, '∀x ¬On(x)', '没有一盏亮 = 全都不亮'], ['∀x On(x)', all, '¬∃x ¬On(x)', '全亮 = 没有不亮的'], ['∃x On(x)', any, '¬∀x ¬On(x)', '有一盏亮 = 不是全都不亮']]; Q.forEach(([a, v, b, z], i) => { const y = 4.35 - i * .98; [[.4, a], [3.7, b]].forEach(([x, f]) => { g.rect(x, y - .36, 2.8, .72, { fill: v ? 'green' : 'line', fa: v ? .25 : .4, c: v ? 'green' : 'line', w: 2.5, r: 9 }); g.text(x + 1.4, y, f, { bold: 1, fs: 16, bg: false }); }); g.text(3.45, y, '≡', { bold: 1, fs: 20 }); g.text(6.75, y, z, { align: 'left', fs: 13.5, c: v ? 'green' : 'mut', bold: v }); }); }
      },
      {
        sec: 'B 量词', title: '等词：说清"几个"',
        q: '"恰好一个""至少两个"怎么说？',
        body: R`\(t_1=t_2\) 表示两个项指<b>同一个对象</b>。有了它就能数数：<ul><li>至少两个：\(\exists x,y\ H(x)\land H(y)\land\lnot(x=y)\)</li><li>至多一个：\(\forall x,y\ H(x)\land H(y)\Rightarrow x=y\)</li><li>恰好一个：\(\exists x\ H(x)\land\forall y\,(H(y)\Rightarrow y=x)\)，简写 \(\exists!x\,H(x)\)</li></ul>不写 \(\lnot(x=y)\) 的话，x 和 y 可以指同一个箱子。<br>标准语义下，<b>两个不同的名字也可能指同一个对象</b>，要另外写 \(\mathit{Red}\neq\mathit{Blue}\)。`,
        bodyS: '小明说"我有一个会弹琴的哥哥，还有一个会游泳的哥哥"。他有几个哥哥？<b>可能只有一个</b>，又会弹琴又会游泳。想说两个，必须补一句"他们不是同一个人"。<br>逻辑不会替你默认"换了名字就是换了人"。点画面里的箱子，看表里几句话各在什么时候成立，注意"恰好一个"就是"至少一个"加"至多一个"。',
        one: '数个数靠等词；不写 ≠，两个变量可以是同一个。', next: '规矩都齐了，来练翻译。',
        note: '数据库采用另一套约定：不同名字必是不同对象、没写的就是假、论域只有提到的对象（database semantics）。一阶逻辑的标准语义没有这些默认。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点箱子：轻 / 重', init(s) { s.b = [1, 0, 0, 0]; },
        tap(g, s, [x, y]) { if (y > 5.2 && y < 7.4) { const i = Math.round((x - 1.7) / 2.2); if (i >= 0 && i < 4) s.b[i] = s.b[i] ? 0 : 1; } },
        draw(g, s) { s.b.forEach((b, i) => { const x = 1.7 + i * 2.2; g.rect(x - .7, 5.6, 1.4, 1.3, { fill: b ? 'orange' : 'panel', fa: b ? .45 : 1, c: b ? 'orange' : 'gold', w: 3, r: 8 }); g.text(x, 6.25, b ? '重' : '轻', { bold: 1, fs: 18, bg: false, c: b ? 'orange' : 'mut' }); }); const W = { dom: [0, 1, 2, 3], rel: { H: i => s.b[i] } }, H = x => ['H', x], Q = [['至少一个', '∃x H(x)', ['ex', 'x', H('x')]], ['至少两个', '∃x,y H(x) ∧ H(y) ∧ ¬(x = y)', ['ex', 'x', ['ex', 'y', ['and', H('x'), H('y'), ['not', ['=', 'x', 'y']]]]]], ['至多一个', '∀x,y H(x) ∧ H(y) ⇒ x = y', ['all', 'x', ['all', 'y', ['imp', ['and', H('x'), H('y')], ['=', 'x', 'y']]]]], ['恰好一个', '∃x H(x) ∧ ∀y (H(y) ⇒ y = x)', ['ex', 'x', ['and', H('x'), ['all', 'y', ['imp', H('y'), ['=', 'y', 'x']]]]]], ['漏写 ≠', '∃x,y H(x) ∧ H(y)', ['ex', 'x', ['ex', 'y', ['and', H('x'), H('y')]]]]], v = Q.map(q => fo(q[2], W)); g.table(.3, 4.8, [['意思', '公式（H = 重）', '现在'], ...Q.map((q, i) => [q[0], q[1], TF(v[i])])], { cw: [1.9, 5.9, 1.6], rh: .66, head: 1, fs: 16, hl: (i, j) => i && j === 2 ? (v[i - 1] ? 'green' : 'red') : null }); g.text(5, 7.5, `重箱子：${s.b.filter(Boolean).length} 个`, { bold: 1, fs: 17, c: 'orange' }); }
      },
      {
        sec: 'C 使用', title: '翻译：从日常话到公式',
        q: '怎样把日常句子写成公式？',
        body: '四步：<ol><li>找<b>对象和关系</b>：定好谓词，写明参数次序</li><li>找<b>量词</b>：所有、每个、任何 → ∀；有、某个、存在 → ∃；没有 → ¬∃</li><li>搭骨架：∀ 配 ⇒，∃ 配 ∧</li><li>拿一个小世界检验：造一个该为假的情况，看公式是否真的为假</li></ol>两个常考的方向：<b>"只有 A 才 B"</b>是 B ⇒ A；<b>"除非"</b>通常译成 ∨。切换句子，点画面改变世界，检验公式。',
        bodyS: '翻译外语，逐字翻常常出错，要先问清楚<b>"什么情况下这句话是假的"</b>。<br>"只有有电的机器人才拿东西"：什么时候是假话？找到一台<b>没电却拿着东西</b>的。所以公式要能抓住这种情况。如果你写的公式抓不住它，说明方向写反了。<br>点一点画面里的机器人和箱子，亲手造出反例。',
        one: '先问"什么情况下它是假的"，再写公式。', next: '句子写好放进知识库，怎样提问、怎样得到答案？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点箱子和机器人改变世界', knobs: [{ type: 'chips', k: 'e', label: '句子', opts: TRS.map((q, i) => [i, ['重箱子都有人拿', '没人拿重箱子', '只有有电的才拿', '有箱子没人拿'][i]]), val: 0 }], init, tap: tapW,
        draw(g, s) { world(g, s, { noc: 1 }); const [z, ok, bad, why, f] = TRS[s.e], v = fo(f, mk(s)); g.text(8.6, 6.8, TF(v), { bold: 1, fs: 30, c: v ? 'green' : 'red' }); g.text(8.6, 6.1, '在这个世界里', { fs: 13, c: 'mut' }); g.text(5, 3.15, '"' + z + '"', { bold: 1, fs: 18 }); g.rect(.3, 1.85, 9.4, .8, { fill: 'green', fa: .13, c: 'green', w: 2.5, r: 9 }); g.text(5, 2.25, '✓　' + ok, { bold: 1, fs: 16, bg: false, max: 9 * g.ux }); g.rect(.3, .75, 9.4, .8, { fill: 'red', fa: .1, c: 'red', w: 1.5, r: 9 }); g.text(5, 1.15, '✗　' + bad, { fs: 15, bg: false, max: 9 * g.ux }); g.text(5, .4, why, { c: 'red', bold: 1, fs: 14 }); }
      },
      {
        sec: 'C 使用', title: '告诉它，再问它：得到一组代换',
        q: '怎样提问、怎样得到答案？',
        body: R`用 <b>TELL</b> 放入两类句子：<ul><li><b>公理</b>（axiom）：通用规则。常用"当且仅当"写<b>定义</b>：\(\mathit{Busy}(r)\Leftrightarrow\mathit{Robot}(r)\land\exists x\,\mathit{Carries}(r,x)\)</li><li><b>事实</b>：这个具体世界的原子句</li></ul>由公理推出来的句子叫<b>定理</b>（theorem）。提问有两种：<ul><li><b>ASK</b>：是或否</li><li><b>ASKVARS</b>：返回所有让句子成立的<b>代换</b>（substitution），如 \(\{r/\mathit{Red}\}\)，读作"r 换成 Red"</li></ul>`,
        bodyS: '问图书馆员："有没有讲搜索的书？"她只说"有"，这是 ASK。你其实想问的是<b>"哪几本"</b>，她给你一张书单，这就是 ASKVARS。书单上每一行写着"把空格填成什么，这句话就对了"。<br>切换问题，看画面下方列出的答案；点机器人和箱子，书单会跟着变。',
        one: 'ASK 回答是或否，ASKVARS 回答"换成谁就成立"。', next: '从零给一个新领域建知识库，有没有固定的流程？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点箱子和机器人改变世界', knobs: [{ type: 'chips', k: 'q', label: '问', opts: [['a', 'Busy(r)'], ['b', 'Carries(r, x)'], ['c', '拿着重物的 r'], ['d', '没人拿的箱子 x']], val: 'b' }], init, tap: tapW,
        draw(g, s) { world(g, s); const W = mk(s), D = { a: ['Busy(r)', ['r'], ['and', ['Robot', 'r'], ['ex', 'x', ['Carries', 'r', 'x']]]], b: ['Carries(r, x)', ['r', 'x'], ['Carries', 'r', 'x']], c: ['∃x Carries(r, x) ∧ Heavy(x)', ['r'], ['ex', 'x', ['and', ['Carries', 'r', 'x'], ['Heavy', 'x']]]], d: ['Box(x) ∧ ¬∃r Carries(r, x)', ['x'], ['and', ['Box', 'x'], ['not', ['ex', 'r', ['Carries', 'r', 'x']]]]] }[s.q], ans = []; const go = (i, e) => { if (i === D[1].length) { if (fo(D[2], W, e)) ans.push(e); return; } DOM.forEach(d => go(i + 1, Object.assign({}, e, { [D[1][i]]: d }))); }; go(0, {}); L.note(g, 5, 3.05, `ASKVARS( KB,  ${D[0]} )`, { fs: 17, c: 'purple' }); if (!ans.length) g.text(5, 1.7, '没有答案（空集）', { bold: 1, fs: 17, c: 'red' }); ans.slice(0, 4).forEach((e, i) => { const w = 9.4 / Math.max(2, ans.length); g.rect(.3 + i * w, 1.2, w * .94, .95, { fill: 'green', fa: .15, c: 'green', w: 2.5, r: 10 }); g.text(.3 + (i + .47) * w, 1.68, '{ ' + D[1].map(v => v + ' / ' + EN[e[v]]).join('，') + ' }', { bold: 1, fs: 16, bg: false, max: w * g.ux - 14 }); }); g.text(5, .6, `${ans.length} 组代换`, { c: 'mut', bold: 1 }); }
      },
      {
        sec: 'C 使用', title: '知识工程：七步建一个知识库',
        q: '有没有固定的流程？',
        body: '<b>知识工程</b>（knowledge engineering）：把一个领域写成知识库的过程。<ol><li>明确要回答哪些<b>问题</b></li><li>收集相关的<b>领域知识</b></li><li>定<b>词汇</b>：谓词、函数、常量（得到<b>本体</b> ontology）</li><li>写<b>通用公理</b></li><li>写这个<b>具体实例</b></li><li>向推理程序<b>提问</b></li><li><b>调试</b>：答案不对，多半是公理漏了或太弱</li></ol>画面以传送带的启动电路为例：或门 G1、与门 G2。问：哪些输入能让电机转？',
        bodyS: '写一本菜谱也是这几步：<b>给谁吃、想做什么菜</b>（问题）→ 请教大厨（收集）→ 统一叫法，"少许"到底是几克（词汇）→ 写通用做法（公理）→ 今天冰箱里有什么（实例）→ 照着做一次（提问）→ 太咸了，改（调试）。<br>初学者最常跳过<b>第 1 步和第 3 步</b>，结果写了一堆规则，却回答不了真正的问题。',
        one: '问题 → 知识 → 词汇 → 公理 → 实例 → 提问 → 调试。', next: '知识库写好了，机器到底怎样自动推出答案？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav('七步')],
        draw(g, s, t) { const k = L.k(s, t, 7, 2.2), c = Math.floor(t * .9) % 8, I = k >= 5 ? [(c >> 2) & 1, (c >> 1) & 1, c & 1] : [1, 0, 1], o1 = I[0] | I[1], o2 = o1 & I[2], col = b => b ? 'green' : 'gray', wi = (P, b) => g.path(P, { c: col(b), w: b ? 5 : 2.5 }); wi([[1.5, 7.2], [3.2, 7.2]], I[0]); wi([[1.5, 6.4], [3.2, 6.4]], I[1]); wi([[1.5, 5.2], [5.2, 5.2], [5.2, 6], [5.8, 6]], I[2]); wi([[4.4, 6.8], [5.8, 6.8]], o1); wi([[7, 6.4], [8.2, 6.4]], o2); g.box(3.8, 6.8, 1.2, 1.2, '或', { c: 'blue', w: 3, sub: 'G1', fs: 18 }); g.box(6.4, 6.4, 1.2, 1.2, '与', { c: 'purple', w: 3, sub: 'G2', fs: 18 });[['I1 启动按钮', 7.2], ['I2 远程启动', 6.4], ['I3 门已关好', 5.2]].forEach(([n, y], i) => { g.text(1.4, y, n, { align: 'right', bold: 1, fs: 13.5 }); g.dot(1.6, y, { r: 9, c: col(I[i]) }); g.text(1.6, y, String(I[i]), { c: 'white', fs: 12, bold: 1, bg: false }); }); g.circle(8.75, 6.4, .5, { fill: o2 ? 'green' : 'panel', c: col(o2), w: 3 }); g.text(8.75, 6.4, 'M', { bold: 1, fs: 18, bg: false, c: o2 ? 'white' : 'ink' }); g.text(8.75, 5.9, o2 ? '电机转' : '电机停', { dy: 13, bold: 1, c: col(o2) }); KEP.forEach((q, i) => { const on = i === k; g.rect(.15 + i * 1.39, 3.85, 1.3, .5, { fill: on ? 'purple' : i < k ? 'green' : 'panel', fa: on ? .9 : i < k ? .25 : 1, c: on ? 'purple' : 'line', w: 2, r: 8 }); g.text(.8 + i * 1.39, 4.1, ['问题', '知识', '词汇', '公理', '实例', '提问', '调试'][i], { bold: 1, fs: 13.5, c: on ? 'white' : 'ink', bg: false }); }); g.rect(.3, 1, 9.4, 2.5, { fill: 'panel', c: 'purple', w: 2.5, r: 14 }); g.text(5, 3, KEP[k][0], { bold: 1, fs: 18, c: 'purple', bg: false }); g.text(5, 2, KEP[k][1], { fs: 15.5, bg: false, max: 9 * g.ux }); if (k >= 5) g.text(5, .55, '逐组试：8 组输入里有 3 组让电机转：(1,0,1)、(0,1,1)、(1,1,1)', { bold: 1, c: 'green', fs: 14 }); }
      }
    ],
    quiz: [
      { q: '"每个学生都交了作业"应写成？', o: ['∀x Student(x) ∧ Handed(x)', '∃x Student(x) ⇒ Handed(x)', '∀x Student(x) ⇒ Handed(x)', '∃x Student(x) ∧ Handed(x)'], a: 2, e: '"所有 A 都是 B"用 ∀ 配 ⇒。用 ∧ 就等于说世上一切都是学生。' },
      { q: 'Mother(x) 作为函数时，Mother(Tom) 的值是？', o: ['一个真值，真或者假', '一个对象：Tom 的母亲', '一个关于 Tom 的新谓词', '一个还没确定取值的变量'], a: 1, e: '函数返回对象，谓词才返回真假。想说"x 是 y 的母亲"这件事对不对，要用谓词 IsMother(x, y)。' },
      { q: '¬∃x (Robot(x) ∧ Broken(x)) 等价于？', o: ['∃x (Robot(x) ∧ ¬Broken(x))', '∀x (Robot(x) ∧ ¬Broken(x))', '¬∀x (Robot(x) ⇒ Broken(x))', '∀x (Robot(x) ⇒ ¬Broken(x))'], a: 3, e: '¬∃ 变成 ∀¬；¬(A ∧ B) ≡ ¬A ∨ ¬B ≡ A ⇒ ¬B。意思是"没有坏的机器人 = 每台机器人都没坏"。' },
      { q: '∃y ∀x Likes(x, y) 成立时，下面哪句一定成立？', o: ['∀x ∃y Likes(x, y)', '∀y ∃x ¬Likes(x, y)', '∃x ∀y Likes(x, y)', '∀x ∀y Likes(x, y)'], a: 0, e: '有一个人人都喜欢的 y，那每个 x 当然都至少喜欢这个 y。反过来不成立。' },
      { q: '"Anna 至少有两辆车"的正确写法是？', o: ['∃x,y Car(x) ∧ Car(y) ∧ Owns(Anna,x) ∧ Owns(Anna,y)', '∃x,y Car(x) ∧ Car(y) ∧ Owns(Anna,x) ∧ Owns(Anna,y) ∧ ¬(x = y)', '∃x,y Car(x) ∧ Car(y) ∧ ¬(x = y) ⇒ Owns(Anna,x) ∧ Owns(Anna,y)', '∃x Car(x) ∧ Owns(Anna,x) ∧ x > 1'], a: 1, e: '不写 ¬(x = y)，x 和 y 可以指同一辆车，只有一辆时句子也为真。∃ 配 ⇒ 的写法只要找到一对让前件为假的 x、y 就成立，等于什么都没说。' },
      { q: '为什么一阶逻辑不能像命题逻辑那样靠列出所有模型来推理？', o: ['因为一阶逻辑的句子没有模型', '因为带变量的谓词本身没法判出真假', '因为论域大小不限，模型列不完', '因为连单个模型也无法检查'], a: 2, e: '论域可以是 1 个、2 个……乃至无穷多个对象，解释的方式也极多，列不完。需要下一章的推理规则。' }
    ],
    drills: [
      { q: '用谓词 Dog(x)、Cat(x)、Chases(x, y) 翻译：(a) 每只狗都追某只猫。(b) 有一只猫被所有的狗追。(c) 没有猫追狗。', en: R`Using the predicates Dog(x), Cat(x), Chases(x, y), translate: (a) Every dog chases some cat. (b) There is a cat that is chased by all dogs. (c) No cat chases a dog.`, s: ['(a) 每只狗 → ∀x Dog(x) ⇒ …；某只猫 → ∃y Cat(y) ∧ …', '(b) 先定那只猫 → ∃y Cat(y) ∧ …；所有的狗 → ∀x Dog(x) ⇒ …', '(c) 没有 → ¬∃；或者 ∀ 配 ⇒ ¬'], a: '(a) ∀x Dog(x) ⇒ ∃y (Cat(y) ∧ Chases(x,y))　(b) ∃y Cat(y) ∧ ∀x (Dog(x) ⇒ Chases(x,y))　(c) ¬∃x,y (Cat(x) ∧ Dog(y) ∧ Chases(x,y))，或 ∀x,y (Cat(x) ∧ Dog(y)) ⇒ ¬Chases(x,y)' },
      { q: '论域 {a, b, c}。P 对 a、b 成立；Q 对 b、c 成立。判断：(1) ∀x P(x) ⇒ Q(x)　(2) ∃x P(x) ∧ Q(x)　(3) ∀x P(x) ∨ Q(x)　(4) ∃x ¬P(x) ∧ ¬Q(x)。', en: R`Domain {a, b, c}. P holds for a and b; Q holds for b and c. Determine the truth of: (1) ∀x P(x) ⇒ Q(x)　(2) ∃x P(x) ∧ Q(x)　(3) ∀x P(x) ∨ Q(x)　(4) ∃x ¬P(x) ∧ ¬Q(x).`, s: ['(1) a：P 真 Q 假 → 假，整句假', '(2) b 同时满足 → 真', '(3) a 有 P，b 都有，c 有 Q → 真', '(4) 每个对象至少满足一个 → 假（正好是 (3) 的否定）'], a: '(1) 假，反例 a；(2) 真；(3) 真；(4) 假。' },
      { q: '否定并把 ¬ 推到最里面：∀x ∃y (P(x) ∧ R(x, y))。', en: R`Negate the following and push ¬ all the way inwards: ∀x ∃y (P(x) ∧ R(x, y)).`, s: ['¬∀x ∃y (…) ≡ ∃x ¬∃y (…)', '≡ ∃x ∀y ¬(P(x) ∧ R(x,y))', '德摩根：∃x ∀y (¬P(x) ∨ ¬R(x,y))'], a: '∃x ∀y (¬P(x) ∨ ¬R(x, y))，也可写成 ∃x ∀y (P(x) ⇒ ¬R(x, y))。' },
      { q: '用 Teaches(p, c)、Prof(p)、Course(c) 写出"每门课恰好由一位教授来教"。', en: R`Using Teaches(p, c), Prof(p), Course(c), express "every course is taught by exactly one professor".`, s: ['每门课：∀c Course(c) ⇒ …', '恰好一位：∃p (Prof(p) ∧ Teaches(p,c) ∧ ∀q (…⇒ q = p))'], a: '∀c Course(c) ⇒ ∃p (Prof(p) ∧ Teaches(p,c) ∧ ∀q ((Prof(q) ∧ Teaches(q,c)) ⇒ q = p))' }
    ],
    summary: [
      { t: '三样东西', d: '对象、关系（谓词）、函数' },
      { t: '模型', d: '论域 + 解释；真假要对着模型判断' },
      { t: '所有', d: '∀ 配 ⇒', f: R`\forall x\ A(x)\Rightarrow B(x)` },
      { t: '存在', d: '∃ 配 ∧', f: R`\exists x\ A(x)\land B(x)` },
      { t: '否定', d: '穿过量词就翻面', f: R`\lnot\forall x\,P\equiv\exists x\,\lnot P` },
      { t: '知识工程', d: '问题、知识、词汇、公理、实例、提问、调试' }
    ],
    read: [ { b: 'aima', s: '第 4 版第 8 章 8.1–8.4 节（第 3 版第 8 章）', t: '读一阶逻辑的语法、语义和知识工程' } ]
  });
})();
