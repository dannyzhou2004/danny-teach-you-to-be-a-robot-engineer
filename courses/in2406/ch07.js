/* IN2406 第 7 章：一阶逻辑推理 */
(function () {
  const { clamp, seg, range } = LA, L = LIB_in2406;
  /* 项：小写开头的字符串是变量，大写开头是常量，数组 [函数或谓词, 参数…] */
  const P = str => { const s = str.replace(/\s/g, ''); let i = 0; const go = () => { const j = i; while (i < s.length && !'(),'.includes(s[i])) i++; const n = s.slice(j, i); if (s[i] !== '(') return n; const a = [n]; do { i++; a.push(go()); } while (s[i] === ','); i++; return a; }; return go(); };
  const S = t => typeof t === 'string' ? t : t[0] + '(' + t.slice(1).map(S).join(', ') + ')', isV = t => typeof t === 'string' && /^[a-z]/.test(t);
  const sub = (t, th) => typeof t === 'string' ? (t in th ? sub(th[t], th) : t) : [t[0], ...t.slice(1).map(x => sub(x, th))];
  const occ = (v, t) => t === v || (Array.isArray(t) && t.slice(1).some(x => occ(v, x)));
  const unify = (a, b, th = {}, tr = []) => { a = sub(a, th); b = sub(b, th); const lg = (n, ok, h) => tr.push({ a: S(a), b: S(b), n, ok, th: Object.assign({}, h || th) }); if (S(a) === S(b)) { lg('相同，跳过', 1); return th; } const v = isV(a) ? [a, b] : isV(b) ? [b, a] : null; if (v) { if (occ(v[0], v[1])) { lg(`${v[0]} 出现在 ${S(v[1])} 里面：失败`, 0); return null; } const h = Object.assign({}, th, { [v[0]]: v[1] }); lg(`变量 ${v[0]} 换成 ${S(v[1])}`, 1, h); return h; } if (Array.isArray(a) && Array.isArray(b) && a[0] === b[0] && a.length === b.length) { lg('符号相同，逐个比参数', 1); let h = th; for (let i = 1; i < a.length && h; i++) h = unify(a[i], b[i], h, tr); return h; } lg('两个不同的符号：失败', 0); return null; };
  const thS = th => { const k = Object.keys(th); return k.length ? '{ ' + k.map(v => `${v} / ${S(sub(v, th))}`).join('，') + ' }' : '{ }'; };

  /* 门禁小世界 */
  const FACT = ['Holds(Red, K1)', 'Key(K1, D1)', 'Leads(D1, Lab)', 'Robot(Red)', 'Holds(Anna, K2)', 'Key(K2, D2)', 'Leads(D2, Hall)'], RL = [{ n: 'R1', p: ['Holds(x, y)', 'Key(y, d)'], c: 'Opens(x, d)' }, { n: 'R2', p: ['Opens(x, d)', 'Leads(d, r)'], c: 'Enters(x, r)' }, { n: 'R3', p: ['Robot(x)', 'Enters(x, r)'], c: 'Cleans(x, r)' }], rs = r => r.p.join(' ∧ ') + ' ⇒ ' + r.c;
  const RULES = '<br>R1：Holds(x, y) ∧ Key(y, d) ⇒ Opens(x, d)<br>R2：Opens(x, d) ∧ Leads(d, r) ⇒ Enters(x, r)<br>R3：Robot(x) ∧ Enters(x, r) ⇒ Cleans(x, r)<br>';
  /* 前向链接：一轮一轮找出所有能触发的规则 */
  const fc = (facts, rules) => { const F = facts.map(f => ({ t: P(f), r: 0 })), seen = new Set(F.map(f => S(f.t))); for (let rd = 1; rd < 20; rd++) { const nw = [], n = F.length; rules.forEach(r => { const go = (i, th, from) => { if (i === r.p.length) { const t = sub(P(r.c), th), k = S(t); if (!seen.has(k)) { seen.add(k); nw.push({ t, r: rd, by: r.n, from, th }); } return; } range(n, j => { const h = unify(P(r.p[i]), F[j].t, th); if (h) go(i + 1, h, [...from, j]); }); }; go(0, {}, []); }); if (!nw.length) break; F.push(...nw); } return F; };
  const FR = fc(FACT, RL);
  const LAY = FR.map((f, i) => i < 7 ? [[.82, 2.24, 3.66, 5.05, 6.45, 7.92, 9.28][i], 1.6] : null); FR.forEach((f, i) => { if (i >= 7) LAY[i] = [LA.mean(f.from.map(j => LAY[j][0])), 1.6 + f.r * 1.66]; });

  /* 后向链接（SLD）：目标清单 + 代换，返回成功的那条路 */
  const U = '₀₁₂₃₄₅₆₇₈₉', ren = (t, n) => typeof t === 'string' ? (isV(t) ? t + U[n] : t) : [t[0], ...t.slice(1).map(x => ren(x, n))];
  const sld = (gs, th, tr, d) => { if (!gs.length) return tr; const [g0, ...rest] = gs; for (const f of FACT) { const h = unify(g0, P(f), th); if (h) { const r = sld(rest, h, [...tr, { by: '事实 ' + f, gs: rest, th: h }], d); if (r) return r; } } for (const R of RL) { const h = unify(g0, ren(P(R.c), d), th); if (h) { const ng = [...R.p.map(x => ren(P(x), d)), ...rest], r = sld(ng, h, [...tr, { by: `规则 ${R.n}`, gs: ng, th: h }], d + 1); if (r) return r; } } return null; };
  const BCH = [{ by: '问题', gs: [P('Cleans(w, Lab)')], th: {} }, ...sld([P('Cleans(w, Lab)')], {}, [], 1)];

  /* 归结：文字 {n:是否否定, t:项} */
  const lt = s => s[0] === '¬' ? { n: 1, t: P(s.slice(1)) } : { n: 0, t: P(s) }, C = (...a) => a.map(lt), cs = c => c.length ? c.map(l => (l.n ? '¬' : '') + S(l.t)).join(' ∨ ') : '□';
  const rsl = (A, B) => { for (let i = 0; i < A.length; i++) for (let j = 0; j < B.length; j++) if (A[i].n !== B[j].n) { const h = unify(A[i].t, B[j].t); if (h) { const r = [...A.filter((_, k) => k !== i), ...B.filter((_, k) => k !== j)].map(l => ({ n: l.n, t: sub(l.t, h) })); return { c: r, th: h, i, j }; } } return null; };
  const SPN = (() => { const kb = [C('¬Robot(x₃)', '¬Enters(x₃, r₃)', 'Cleans(x₃, r₃)'), C('Robot(Red)'), C('¬Opens(x₂, d₂)', '¬Leads(d₂, r₂)', 'Enters(x₂, r₂)'), C('Leads(D1, Lab)'), C('¬Holds(x₁, y₁)', '¬Key(y₁, d₁)', 'Opens(x₁, d₁)'), C('Holds(Red, K1)'), C('Key(K1, D1)')]; let c = C('¬Cleans(Red, Lab)'); const out = [{ c }]; kb.forEach(k => { const r = rsl(c, k); c = r.c; out.push({ c, side: k, th: r.th }); }); return out; })();
  const RX = { a: [C('¬Robot(x)', 'Charged(x)'), C('Robot(Red)')], b: [C('Likes(Anna, x)', 'Box(x)'), C('¬Likes(y, K1)', 'Robot(y)')], c: [C('¬Robot(x)', 'Owner(F(x), x)'), C('¬Owner(Anna, z)', 'Happy(z)')], d: [C('¬Robot(x)', 'Owner(F(x), x)'), C('¬Owner(y, z)', 'Cares(y, z)')] };

  const UE = { a: ['Key(x, D1)', 'Key(K1, d)'], b: ['Holds(x, y)', 'Holds(Owner(y), K1)'], c: ['Key(K1, x)', 'Key(K2, x)'], d: ['Leads(D1, Room(x))', 'Leads(d, Room(Room(Lab)))'] };
  const UP = { a: ['Likes(Red, x)', 'Likes(x, Anna)', '两句话里的 x 本来互不相干，撞名了'], b: ['Likes(Red, x)', 'Likes(x₁, Anna)', '先把第二句的 x 改名成 x₁，就能合一'], c: ['Holds(x, x)', 'Holds(y, Owner(y))', '出现检查：y 不能等于包含它自己的东西'], d: ['Likes(Red, x)', 'Likes(y, z)', '只绑定必须绑的，x 和 z 保持自由：最一般'] };
  const utab = (g, tr, k, y0) => { const n = Math.min(tr.length, k + 1), nw = g.narrow, tm = x => nw && x.length > 9 ? x.replace('(', '(\n') : x, ac = x => nw ? x.replace(/，|：| 换成 | 出现在 /, m => m.trimEnd() + '\n') : x, th = x => nw ? thS(x).replace(/，/g, '，\n') : thS(x); g.table(.2, y0, [['左边', '右边', '动作', '代换 θ'], ...range(tr.length, i => i < n ? [tm(tr[i].a), tm(tr[i].b), ac(tr[i].n), th(tr[i].th)] : ['', '', '', ''])], { cw: nw ? [2.1, 2.1, 2.7, 2.8] : [2.2, 2.5, 2.5, 2.5], rh: nw ? .9 : .68, head: 1, fs: g.narrow ? 11 : 14, hl: (i, j) => i && i <= n ? (!tr[i - 1].ok ? 'red' : i === n ? 'yellow' : null) : null }); };
  const CNF = [['∀x (Robot(x) ∧ ¬∃y Task(x, y)) ⇒ ∃y (Charger(y) ∧ At(x, y))', '原句：没有任务的机器人，都停在某个充电桩旁'], ['∀x ¬(Robot(x) ∧ ¬∃y Task(x, y)) ∨ ∃y (Charger(y) ∧ At(x, y))', '① 消 ⇒（⇔ 先拆成两个 ⇒）'], ['∀x ¬Robot(x) ∨ ∃y Task(x, y) ∨ ∃y (Charger(y) ∧ At(x, y))', '② 推 ¬：¬∀ 变 ∃¬，¬∃ 变 ∀¬，双重否定消掉'], ['∀x ¬Robot(x) ∨ ∃y Task(x, y) ∨ ∃z (Charger(z) ∧ At(x, z))', '③ 变量改名：每个量词用自己的变量'], ['∀x ¬Robot(x) ∨ Task(x, F(x)) ∨ (Charger(G(x)) ∧ At(x, G(x)))', '④ Skolem 化：∃ 换成函数，参数是外层的 ∀ 变量'], ['¬Robot(x) ∨ Task(x, F(x)) ∨ (Charger(G(x)) ∧ At(x, G(x)))', '⑤ 去掉 ∀：剩下的变量默认都是任意的'], ['(¬Robot(x) ∨ Task(x, F(x)) ∨ Charger(G(x)))  ∧  (¬Robot(x) ∨ Task(x, F(x)) ∨ At(x, G(x)))', '⑥ 分配 ∨：得到 2 个子句']];
  const WHO = [['Red', 'K1', 'D1'], ['Anna', 'K2', 'D2'], ['Red', 'K1', 'D2', 'K2']];

  RCI.chapter(7, {
    title: '一阶逻辑推理', en: 'Inference in First-Order Logic',
    intro: { need: '第 5 章的归结与前向、后向链接，第 6 章的量词。', goals: ['把带量词的句子实例化，并说明命题化为什么会爆炸', '手算合一：给出最一般合一子，或指出为什么失败', '用前向链接和后向链接在一阶知识库里推理', '把一阶句子化成 CNF，包括 Skolem 化', '写出一个完整的一阶归结反驳证明'] },
    steps: [
      {
        sec: 'A 命题化', title: '去掉量词：实例化',
        why: ['知识库里写的是"对所有 x"，机器手上只有 Red、K1 这些具体的东西。', '只要会把量词去掉，就能重新用上一章的命题推理。', '日常：公司规定"人人要打卡"，所以小王要打卡｜工业现场：一条通用工艺规则，套到每一台具体设备上'],
        q: '带量词的句子怎样用到具体的东西上？',
        body: R`<b>全称实例化</b>（universal instantiation, UI）：\(\forall x\,\alpha\) 成立，就可以把 x 换成<b>任意</b>不含变量的项（ground term），想换几次换几次。<br><b>存在实例化</b>（existential instantiation, EI）：\(\exists x\,\alpha\) 成立，就给那个对象起一个<b>从没用过的新名字</b> C1，得到 \(\alpha\) 中 x 换成 C1 的句子。C1 叫 <b>Skolem 常量</b>。只做一次就够，原句可以扔掉。<br>切换"起名"，看用旧名字为什么会出错。`,
        bodyS: '"人人要打卡"：你可以指着小王说"你要打卡"，再指着小李说"你也要"，指谁都行，这是<b>全称</b>。<br>"有人偷了饼干"：你不能指着小王说"就是你"。你只能说"<b>把那个人叫做某甲</b>"，某甲是个新代号。要是随手用了"小王"这个现成名字，就冤枉人了。',
        one: '∀ 可以换成任何具体的项；∃ 只能换成一个全新的名字。', next: '把所有规则都换成具体的，不就回到命题逻辑了？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'u', label: 'x 换成', opts: ['Red', 'Blue', 'Box1'].map(v => [v, v]), val: 'Red' }, { type: 'chips', k: 'e', label: '起名', opts: [['K2', '旧名字 K2'], ['C1', '新名字 C1']], val: 'K2' }],
        draw(g, s) { g.text(5, 7.5, '全称实例化 UI', { bold: 1, c: 'blue', fs: 18 }); g.box(2.4, 6.4, 4.2, .9, '∀x  Robot(x) ⇒ Charged(x)', { fs: 16, c: 'blue' }); g.arrow(4.6, 6.4, 5.5, 6.4, { c: 'blue', w: 3 }); g.box(7.7, 6.4, 4.1, .9, `Robot(${s.u}) ⇒ Charged(${s.u})`, { fs: 16, c: 'green', w: 3 }); g.text(5, 5.35, s.u === 'Box1' ? 'Box1 不是机器人也没关系：前件为假，句子照样成立' : '换成谁都成立，可以反复用', { c: 'green', bold: 1 }); g.line(.3, 4.7, 9.7, 4.7, { c: 'line', w: 2, dash: [6, 6] }); const bad = s.e === 'K2'; g.text(5, 4.2, '存在实例化 EI', { bold: 1, c: 'orange', fs: 18 }); g.box(2.4, 3.1, 4.2, .9, '∃y  Key(y, D1)', { fs: 16, c: 'orange' }); g.arrow(4.6, 3.1, 5.5, 3.1, { c: 'orange', w: 3 }); g.box(7.7, 3.1, 4.1, .9, `Key(${s.e}, D1)`, { fs: 16, c: bad ? 'red' : 'green', w: 3 }); g.text(5, 2, bad ? 'K2 是已知的 D2 的钥匙：我们不知道它能不能开 D1，不能这样写' : 'C1 只是"那把钥匙"的代号，没有多说任何事', { c: bad ? 'red' : 'green', bold: 1, max: 9.4 * g.ux }); g.text(5, 1.2, bad ? '错：无中生有' : '对：没有引入新的假设', { c: bad ? 'red' : 'green', bold: 1, fs: 18 }); }
      },
      {
        sec: 'A 命题化', title: '命题化：行不行',
        g: { q: '一条规则有 3 个变量，世界里有 20 个对象。完全实例化后变成多少条？', o: ['60 条', '6840 条', '8000 条'], a: 2, why: '每个变量各有 20 种换法，互不影响：20×20×20 = 8000。这还只是一条规则。' },
        q: '全部换成具体的，不就行了？',
        body: R`<b>命题化</b>（propositionalization）：把每条全称句换成所有可能的实例，再用命题推理。<br>有 n 个常量、k 个变量的规则，得到 \(n^k\) 条。绝大多数和问题无关。<br>有<b>函数符号</b>更糟：Owner(Red)、Owner(Owner(Red))……项有<b>无穷多个</b>。<br><b>Herbrand 定理</b>保证：若 α 被蕴含，只用有限多个实例就能证明。于是按嵌套深度 0、1、2……逐层试。α <b>不</b>被蕴含时，可能永远试不完。`,
        bodyS: '规定"任何人不得把任何东西借给任何人"。要是给每个可能的组合都单独印一张通知，20 个人、20 样东西，就要印八千张，<b>其中几乎每一张都没人会看</b>。<br>画面里每个小格是一条具体规则，橙色那个才是用得上的。拖动对象数，看格子怎样暴涨。聪明的做法是：<b>先不印，用到谁再填谁</b>。',
        one: R`n 个常量、k 个变量：\(n^k\) 条实例；有函数时无穷多。`, next: '能不能不展开，直接让带变量的规则去匹配事实？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ k: 'n', label: '常量个数 n', min: 2, max: 30, step: 1, val: 6 }, { type: 'chips', k: 'k', label: '规则里的变量', opts: [[1, '1 个'], [2, '2 个'], [3, '3 个']], val: 2 }],
        draw(g, s) { const n = s.n, k = s.locked ? 1 : s.k, dep = k === 3 ? Math.min(n, 12) : 1, w = 5.2, u = w / n; for (let d = dep - 1; d >= 0; d--) { const x = 1.4 + d * .16, y = 1.6 + d * .12; g.rect(x, y, w, k === 1 ? u : w, { fill: 'panel', c: 'purple', w: 1.5 }); if (d === 0) { const st = n > 20 ? 2 : 1; range(Math.floor(n / st) + 1, i => { g.line(x + i * u * st, y, x + i * u * st, y + (k === 1 ? u : w), { c: 'line', w: 1 }); if (k > 1) g.line(x, y + i * u * st, x + w, y + i * u * st, { c: 'line', w: 1 }); }); g.rect(x + u * Math.floor(n * .6), y + (k === 1 ? 0 : u * Math.floor(n * .3)), u, u, { fill: 'orange', c: null }); } } g.text(5, 7.55, { 1: 'Robot(x) ⇒ Charged(x)', 2: 'Robot(x) ∧ Enters(x, r) ⇒ Cleans(x, r)', 3: 'Holds(x, y) ∧ Key(y, d) ⇒ Opens(x, d)' }[k], { bold: 1, fs: 18 }); if (s.locked) return; const N = Math.pow(n, k); g.text(5, 1, `实例数 = ${n}${L.sup(k)} = ${L.big(N)}`, { bold: 1, fs: 22, c: N > 1000 ? 'red' : 'purple' }); g.text(5, .45, '橙色 = 真正用得上的一条', { c: 'orange', bold: 1, fs: 14 }); }
      },
      {
        sec: 'B 合一', title: '提升：带着变量直接推',
        q: '能不能不展开，直接匹配？',
        body: R`找一个<b>代换</b> θ，让规则的每个前提和某个事实<b>变得一模一样</b>，就能直接得出结论：\[\frac{p_1',\dots,p_n'\qquad p_1\land\dots\land p_n\Rightarrow q}{q\theta}\quad(p_i'\theta=p_i\theta)\]这叫<b>广义假言推理</b>（generalized Modus Ponens, GMP）。\(q\theta\) 表示对 q 做代换 θ。它可靠。<br>把命题规则改成能带变量的版本，叫<b>提升</b>（lifting）：只做当下必需的代换。画面里 y 在两个前提中出现，必须换成<b>同一把</b>钥匙。`,
        bodyS: '规则像一张带空格的表格："<b>谁</b>拿着<b>哪把</b>钥匙，这把钥匙开<b>哪扇</b>门，那么<b>谁</b>能开<b>哪扇</b>门。"你拿两张事实卡片去填：Red 拿着 K1，K1 开 D1。空格一填完，结论自动出来。<br>要紧的是<b>同一个空格要填同一样东西</b>。切到"拿错钥匙"，第一张说 K1，第二张说 K2，填不拢，推理就不成立。',
        one: '找到让前提和事实重合的代换 θ，结论也套上 θ。', next: '这个代换 θ，机器怎样自动算出来？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'w', label: '事实', opts: [[0, 'Red 的钥匙'], [1, 'Anna 的钥匙'], [2, '拿错钥匙']], val: 0 }],
        draw(g, s, t) { const w = WHO[s.w], f1 = P(`Holds(${w[0]}, ${w[1]})`), f2 = P(`Key(${w[3] || w[1]}, ${w[2]})`), h1 = unify(P('Holds(x, y)'), f1), h2 = unify(P('Key(y, d)'), f2, h1), k = Math.floor(t / 1.1); g.text(5, 7.5, '规则 R1：Holds(x, y) ∧ Key(y, d) ⇒ Opens(x, d)', { bold: 1, fs: 17 }); g.box(2.6, 6.2, 3, .9, 'Holds(x, y)', { fs: 18, c: 'blue' }); g.box(7.2, 6.2, 3, .9, 'Key(y, d)', { fs: 18, c: 'blue' }); g.box(2.6, 4, 3, .9, S(f1), { fs: 18, c: 'gold' }); g.box(7.2, 4, 3, .9, S(f2), { fs: 18, c: 'gold' }); g.text(.95, 6.2, '前提', { c: 'blue', bold: 1, dx: -8 }); g.text(.95, 4, '事实', { c: 'gold', bold: 1, dx: -8 }); if (k >= 1) { g.line(2.6, 5.7, 2.6, 4.5, { c: 'green', w: 4 }); g.text(2.6, 5.1, `x / ${w[0]}，y / ${w[1]}`, { bold: 1, c: 'green', fs: 16 }); } if (k >= 2) { g.line(7.2, 5.7, 7.2, 4.5, { c: h2 ? 'green' : 'red', w: 4 }); g.text(7.2, 5.1, h2 ? `y 已是 ${w[1]} ✓，d / ${w[2]}` : `y 已是 ${w[1]}，不能又是 ${w[3]} ✗`, { bold: 1, c: h2 ? 'green' : 'red', fs: 15 }); } if (k >= 3) { if (h2) { g.arrow(5, 3.4, 5, 2.5, { c: 'green', w: 4 }); g.box(5, 1.95, 4, 1, S(sub(P('Opens(x, d)'), h2)), { fs: 21, c: 'green', w: 4 }); g.text(5, .9, 'θ = ' + thS(h2), { bold: 1, fs: 16, c: 'purple' }); } else g.text(5, 2, '前提凑不齐，推不出结论', { bold: 1, fs: 20, c: 'red' }); } }
      },
      {
        sec: 'B 合一', title: '合一算法：逐个位置对齐',
        q: '代换 θ 怎样自动算出来？',
        body: R`<b>合一</b>（unification）：\[\mathrm{UNIFY}(p,q)=\theta\quad\text{使}\quad p\theta=q\theta\]从左到右比较，每次<b>先代入已有的 θ</b>：<ul><li>两边相同 → 跳过</li><li>一边是<b>变量</b> → 把它换成另一边（先检查它不出现在另一边里）</li><li>两边都是函数或谓词，名字和参数个数相同 → 逐个比参数</li><li>其他情况 → 失败</li></ul>最后把 θ 里的变量也代换干净。画面的表由算法现场算出。`,
        bodyS: '两张写着填空题的卡片，要填得<b>完全一样</b>。从左往右看：两边字一样，过；一边是空格，就把另一边的字抄进去，<b>而且卡片上所有同名的空格都要跟着填</b>；两边都写了字却不一样，那就没救了。<br>画面里黄色行是当前这一步，最右一列是已经填好的空格。切到第三个例子，看它在哪里卡住。',
        one: '从左到右对齐，变量遇到什么就换成什么，处处同步。', next: '合一时还要留心什么？',
        ex: { q: '合一 P(x, G(y), y) 和 P(G(z), x, B)，其中 B 是常量。', s: ['第 1 个参数：x 对 G(z) → x / G(z)', '第 2 个参数：G(y) 对 x，先代入：G(y) 对 G(z) → y / z', '第 3 个参数：y 对 B，先代入：z 对 B → z / B', '代换干净：x / G(B)，y / B，z / B', '检验：两边都变成 P(G(B), G(B), B) ✓'], a: '{ x / G(B)，y / B，z / B }。考试时一定做最后的检验。' },
        mis: '忘了先代入已有的 θ——第 3 步若直接写 y / B，就丢掉了 y 和 z 的联系。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'e', label: '例子', opts: [['a', '普通'], ['b', '带函数'], ['c', '常量不同'], ['d', '嵌套']], val: 'b', on: (v, s) => L.reset(s) }, L.nav()],
        draw(g, s, t) { const [a, b] = UE[s.e], tr = [], r = unify(P(a), P(b), {}, tr), k = L.k(s, t, tr.length, 1.8); g.box(2.6, 7.2, 4.6, .95, a, { fs: 18, c: 'blue' }); g.box(7.4, 7.2, 4.6, .95, b, { fs: 18, c: 'gold' }); utab(g, tr, k, 6.2); if (k === tr.length - 1) { if (r) { g.text(5, g.narrow ? 1.2 : 1.5, 'θ = ' + thS(r), { bold: 1, fs: 20, c: 'green' }); g.text(5, g.narrow ? .5 : .85, '代入后两边都是 ' + S(sub(P(a), r)), { bold: 1, fs: 15, c: 'green' }); } else g.text(5, g.narrow ? 1.1 : 1.4, '不能合一', { bold: 1, fs: 22, c: 'red' }); } }
      },
      {
        sec: 'B 合一', title: '合一的三个细节',
        g: { q: '规则一说 Likes(Red, x)：Red 喜欢所有东西。规则二说 Likes(x, Anna)：所有人都喜欢 Anna。这两句能直接合一吗？', o: ['能，两边的 x 换成 Anna 就行', '不能，x 没法同时取两个值', '能，两边的 x 换成 Red 就行'], a: 1, why: '第一个参数要求 x = Red，第二个要求 x = Anna，矛盾。可它们说的明明都适用于 Likes(Red, Anna)。毛病出在两句碰巧用了同一个变量名。' },
        q: '合一时还要留心什么？',
        body: R`<ol><li><b>变量撞名</b>：两个不同句子里的 x 互不相干。合一之前先<b>改名</b>（standardizing apart）</li><li><b>出现检查</b>（occurs check）：变量 y 不能换成包含 y 自己的项，如 Owner(y)，否则会无限套下去。这时合一失败</li><li><b>最一般合一子</b>（most general unifier, MGU）：能合一时，答案可能有很多个，要取<b>限制最少</b>的那个。它在变量改名的意义下唯一</li></ol>切换四个例子逐个看。`,
        bodyS: '① 两个班都有个"小明"，老师喊一声，两人一起站起来。开会前先改叫"一班小明""二班小明"。<br>② "我就是我的主人的主人的……"，把自己塞进自己里面，永远写不完，直接判失败。<br>③ 能说"某个人喜欢某样东西"时，别急着说"张三喜欢苹果"。<b>说得越少，以后越灵活</b>。',
        one: '先改名；变量不能套自己；只绑定必须绑的。', next: '会合一了，拿它来推理：从事实往前推。',
        ex: { q: 'Likes(Red, x) 和 Likes(y, z)。{y/Red, x/K1, z/K1} 和 {y/Red, x/z} 都能合一。哪个是 MGU？', s: ['第二个只说 x 和 z 相同，没说是谁', '在第二个的结果上再做 {z/K1}，就得到第一个', '反过来不行：从 K1 变不回变量'], a: '{y / Red, x / z} 更一般，是 MGU。写成 {y / Red, z / x} 也对，只差变量名。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'e', label: '例子', opts: [['a', '撞名'], ['b', '改名后'], ['c', '出现检查'], ['d', '最一般']], val: 'a' }],
        draw(g, s, t) { const [a, b, n] = UP[s.locked ? 'a' : s.e]; g.box(2.6, 7.1, 4.4, .95, a, { fs: 18, c: 'blue' }); g.box(7.4, 7.1, 4.4, .95, b, { fs: 18, c: 'gold' }); if (s.locked) { g.text(5, 4, '？', { fs: 40, bold: 1, c: 'purple' }); return; } const tr = [], r = unify(P(a), P(b), {}, tr); utab(g, tr, Math.floor(t / .9), 6); g.text(5, g.narrow ? 1.75 : 2.2, r ? 'θ = ' + thS(r) : '不能合一', { bold: 1, fs: 20, c: r ? 'green' : 'red' }); L.note(g, 5, g.narrow ? .8 : 1.2, n, { fs: 16, c: r ? 'green' : 'red' }); }
      },
      {
        sec: 'C 链接', title: '一阶前向链接',
        q: '从事实出发，能推出什么？',
        body: '知识库只含<b>一阶确定子句</b>：若干原子句 ⇒ 一个原子句。' + RULES + R`每一轮：对每条规则，找出<b>所有</b>能让前提全部匹配的代换，得到的新事实放进 KB；没有新事实就停。<ul><li>可靠，对确定子句完备</li><li>没有函数符号的（Datalog）一定停</li><li>有函数符号时，若答案不被蕴含，可能永不停止</li></ul>`,
        bodyS: '一群人拿着规则手册，看着黑板上的事实。每一轮，谁发现手里的规则能用上，就把结论写到黑板上；下一轮大家再看新黑板。直到没人能写出新东西。<br>画面从下往上长：最底一行是已知事实，箭头汇到一起就得到新结论。注意右半边：Anna 能进大厅，<b>也被推了出来</b>，虽然我们只关心谁打扫实验室。',
        one: '每轮用所有能用的规则，直到没有新事实。', next: '只关心一个问题，能不能倒着找？',
        ex: { q: 'KB：Conn(x,y) ⇒ Reach(x,y)；Conn(x,y) ∧ Reach(y,z) ⇒ Reach(x,z)。事实 Conn(A,B)、Conn(B,C)、Conn(C,D)。逐轮写出新事实。', s: ['第 1 轮：Reach(A,B)、Reach(B,C)、Reach(C,D)', '第 2 轮：Reach(A,C)、Reach(B,D)', '第 3 轮：Reach(A,D)', '第 4 轮：没有新事实，停'], a: '共 6 条 Reach。没有函数符号，常量有限，所以一定停。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav('轮次')],
        draw(g, s, t) { const rd = L.k(s, t, 5, 2), mx = Math.max(...FR.map(f => f.r)), R0 = Math.min(rd, mx); FR.forEach((f, i) => { if (f.r > R0 || !f.from) return; f.from.forEach(j => g.line(LAY[j][0], LAY[j][1] + .3, LAY[i][0], LAY[i][1] - .32, { c: f.r === R0 && rd <= mx ? 'orange' : 'gray', w: f.r === R0 && rd <= mx ? 4 : 2 })); }); FR.forEach((f, i) => { if (f.r > R0) return; const nw = f.r === R0 && rd > 0 && rd <= mx, str = S(f.t); const bx = g.narrow ? Math.max(2, Math.min(8, LAY[i][0])) : LAY[i][0]; g.box(LAY[i][0], LAY[i][1], i < 7 ? 1.36 : 2.3, g.narrow ? .9 : i < 7 ? .56 : .66, g.narrow ? str.replace('(', '\n(').replace(', ', ',') : str, { fs: g.narrow ? 11 : i < 7 ? 12 : 15, c: i < 7 ? 'gold' : nw ? 'orange' : 'green', w: nw ? 4 : 2.5 }); if (f.by) g.text(bx, LAY[i][1] + (g.narrow ? .45 : .33), `${f.by}${g.narrow ? '\n' : '  '}${thS(Object.fromEntries(Object.keys(f.th).map(k => [k, f.th[k]])))}`, { dy: g.narrow ? -14 : -12, fs: 12, c: 'purple', bold: 1 }); }); g.text(.3, g.narrow ? 7.9 : 7.6, RL.map(r => r.n + '：' + rs(r))[Math.min(2, Math.max(0, R0 - 1))], { align: 'left', fs: 14.5, bold: 1, c: 'purple' }); g.text(5, .95, '已知事实', { c: 'gold', bold: 1 }); L.note(g, 5, .4, rd === 0 ? '第 0 轮：7 条事实' : rd > mx ? `第 ${rd} 轮：没有新事实，停止` : `第 ${rd} 轮：新事实 ${FR.filter(f => f.r === rd).length} 条`, { c: 'orange', fs: 15 }); }
      },
      {
        sec: 'C 链接', title: '一阶后向链接',
        q: '只关心一个问题，能不能倒着找？',
        body: R`问 \(\mathit{Cleans}(w,\mathit{Lab})\)：谁打扫实验室？维护一张<b>目标清单</b>和一个代换 θ：<ol><li>取第一个目标，先代入 θ</li><li>和某条<b>事实</b>合一 → 目标划掉，θ 更新</li><li>或和某条<b>规则的结论</b>合一（规则先改名）→ 换成这条规则的前提</li><li>清单空了 → 成功，θ 就是答案</li></ol>它是深度优先：内存只和证明长度成正比，但可能陷入无限循环或重复劳动。<b>逻辑编程</b>语言 Prolog 用的就是这个办法。`,
        bodyS: '侦探接到问题："谁打扫实验室？"他翻规则：打扫的得是机器人，而且进得去。那么，谁是机器人？档案里有 Red。Red 进得去吗？要能开通往实验室的门……<b>一路追问，直到每个问题都落在档案上</b>。最后回头一看，"谁"已经被填成了 Red。<br>画面每一行是一次的待办清单，橙色是马上要处理的那条。',
        one: '目标换成前提，一路合一，清单清空时 θ 就是答案。', next: '规则不是"若干条件 ⇒ 一个结论"时怎么办？',
        note: '画面只画出成功的那条路。真正的算法在某个选择走不通时会退回去，试下一条事实或规则。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) { const k = L.k(s, t, BCH.length, 1.6), h = .76; g.text(1.45, 7.65, '用了什么', { bold: 1, c: 'purple', fs: 13.5 }); g.text(6.2, 7.65, '目标清单（橙色先处理）', { bold: 1, c: 'orange', fs: 13.5 }); BCH.slice(0, k + 1).forEach((f, i) => { const y = 7.05 - i * h; if (i === k) g.rect(.1, y - .36, 9.8, .72, { fill: 'yellow', fa: .14, c: null, r: 6 }); g.text(1.45, y, f.by, { fs: 13, bold: 1, c: f.by[0] === '规' ? 'purple' : f.by[0] === '事' ? 'gold' : 'ink', bg: false, max: 2.7 * g.ux }); if (!f.gs.length) g.text(3, y, '清单空了：证明完成', { align: 'left', bold: 1, c: 'green', fs: 16, bg: false }); f.gs.forEach((q, j) => { const w = 2.24, X = 2.95 + j * (w + .08); g.rect(X, y - .3, w, .6, { fill: 'panel', c: j ? 'line' : 'orange', w: j ? 1.5 : 3, r: 7 }); g.text(X + w / 2, y, S(sub(q, f.th)), { fs: 14, bold: !j, bg: false, max: w * g.ux - 8 }); }); }); const th = BCH[k].th; g.text(5, .75, `现在 w = ${S(sub('w', th)) === 'w' ? '还不知道' : S(sub('w', th))}`, { bold: 1, fs: 18, c: isV(sub('w', th)) ? 'mut' : 'green' }); }
      },
      {
        sec: 'D 归结', title: '化成 CNF：多了一步 Skolem 化',
        g: { q: '"每台机器人都有一个主人"：∀x ∃y Owner(y, x)。去掉 ∃ 时，y 应该换成什么？', o: ['一个新的常量记号 C1', '一个新的函数 F(x)', '仍用原来的变量 x 本身'], a: 1, why: '用 C1 就成了"所有机器人共用同一个主人"，意思变了。主人随机器人而变，所以要写成 x 的函数 F(x)："x 的主人"。' },
        q: '规则不是"若干条件 ⇒ 一个结论"时怎么办？',
        body: R`归结不限句子形状，但要先化成 CNF。六步：<ol><li>消 ⇔、⇒</li><li>推 ¬（穿过量词要翻面）</li><li>变量改名，各用各的</li><li><b>Skolem 化</b>：\(\exists y\) 去掉，y 换成<b>新函数</b>，参数是<b>外层所有 ∀ 变量</b>；外层没有 ∀ 就用新常量</li><li>去掉 ∀</li><li>分配 ∨</li></ol>结果和原句<b>不等价</b>，但<b>可满足性不变</b>，对反驳证明足够了。`,
        bodyS: '"每个孩子都有一个最爱的玩具。"你想给玩具起名字，不能只起一个"小熊"，那就成了全班爱同一个玩具。应该说"<b>这个孩子的玩具</b>"，孩子不同，玩具跟着不同。这就是函数 F(孩子)。<br>要是说"有一个大家都爱的玩具"，那才是同一个，起一个固定的名字就行。画面一步步变形，每次只做一件事。',
        one: 'Skolem 化：∃ 变量换成外层 ∀ 变量的新函数。', next: '子句准备好了，带变量的归结怎么做？',
        mis: '推 ¬ 之前就做 Skolem 化——"如果有人……"里的 ∃ 在前件里，推完 ¬ 会变成 ∀，不该换成函数。',
        ex: { q: '把 ∀x [(∃y Holds(x,y)) ⇒ Busy(x)] 化成 CNF。', s: ['消 ⇒：∀x ¬(∃y Holds(x,y)) ∨ Busy(x)', '推 ¬：∀x (∀y ¬Holds(x,y)) ∨ Busy(x)', '没有 ∃ 了，不用 Skolem 化；去掉 ∀'], a: '¬Holds(x, y) ∨ Busy(x)' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) { if (s.locked) { g.text(5, 6, '∀x ∃y  Owner(y, x)', { bold: 1, fs: 26 }); g.text(5, 4.4, '每台机器人都有一个主人', { fs: 18, c: 'mut' }); g.text(5, 2.8, '∀x  Owner( ？, x)', { bold: 1, fs: 26, c: 'purple' }); return; } const k = L.k(s, t, 7, 1.8); CNF.forEach(([f, n], i) => { const y = 7.35 - i * 1.06, on = i === k; if (i > k) return; g.rect(.1, y - .47, 9.8, .97, { fill: on ? 'purple' : 'panel', fa: on ? .13 : 1, c: on ? 'purple' : 'line', w: on ? 3 : 1.2, r: 9 }); g.text(.3, y + .25, n, { align: 'left', fs: 13, c: on ? 'purple' : 'mut', bold: 1, bg: false }); g.text(5, y - .16, f, { bold: 1, fs: 15.5, bg: false, max: 9.5 * g.ux }); }); }
      },
      {
        sec: 'D 归结', title: '一阶归结规则',
        q: '带变量的归结怎么做？',
        body: R`两个子句先改名，使变量不重复。若 \(\ell_i\) 与 \(\lnot m_j\) 能合一，\(\theta=\mathrm{UNIFY}(\ell_i,\lnot m_j)\)，则\[\frac{\ell_1\lor\dots\lor\ell_k\qquad m_1\lor\dots\lor m_n}{(\text{除去 }\ell_i\text{、}m_j\text{ 后的全部文字})\,\theta}\]比命题版多两件事：<ul><li>互补的两个文字只需<b>能合一</b>，不必一字不差</li><li>θ 要作用在<b>剩下的每个文字</b>上</li></ul>同一子句内能合一的文字还要合并（factoring），这样归结才反驳完备。`,
        bodyS: '甲说："任何机器人都充满了电。"也就是"<b>要么</b>某样东西不是机器人，<b>要么</b>它有电"。乙说："Red 是机器人。"把"某样东西"填成 Red，一正一反消掉，剩下"Red 有电"。<br>关键：填空是<b>整张卡片一起填</b>，消掉那格填了 Red，剩下那格的空也要填 Red。切换例子，注意第三个为什么消不掉。',
        one: '能合一就能消，剩下的文字全部套上 θ。', next: '来完整地证明一次。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'e', label: '例子', opts: [['a', '最简单'], ['b', '两边都有变量'], ['c', '不能合一'], ['d', '带函数']], val: 'b' }],
        draw(g, s, t) { const [A, B] = RX[s.e], r = rsl(A, B), k = Math.floor(t / 1.1), row = (c, cx, y, col, kill) => { const w = 2.05, tw = c.length * w + (c.length - 1) * .32, x0 = cx - tw / 2; c.forEach((l, i) => { const X = x0 + i * (w + .32), dead = i === kill && k >= 1, z = (l.n ? '¬' : '') + S(l.t); g.rect(X, y - .42, w, .84, { fill: dead ? 'red' : 'panel', fa: dead ? .2 : 1, c: dead ? 'red' : col, w: 3, r: 10 }); g.text(X + w / 2, y, z, { bold: 1, fs: 16, bg: false, max: w * g.ux - 10 }); if (i) g.text(X - .16, y, '∨', { bold: 1, fs: 16 }); }); }; row(A, 2.55, 6.4, 'blue', r ? r.i : 1); row(B, 7.5, 6.4, 'gold', r ? r.j : 0); g.text(2.55, 7.35, '子句一', { c: 'blue', bold: 1 }); g.text(7.5, 7.35, '子句二', { c: 'gold', bold: 1 }); if (k < 1) return; if (!r) { g.text(5, 4.6, 'F(x) 和 Anna：函数对常量，不能合一', { bold: 1, c: 'red', fs: 19 }); g.text(5, 3.6, 'x 的主人是谁，知识库里没有说过', { c: 'mut', fs: 16 }); return; } g.text(5, 4.9, 'θ = ' + thS(r.th), { bold: 1, fs: 20, c: 'purple' }); if (k >= 2) { g.arrow(5, 4.4, 5, 3.4, { c: 'green', w: 4 }); row(r.c, 5, 2.7, 'green', -1); g.text(5, 1.8, '归结式：剩下的文字都套上了 θ', { c: 'green', bold: 1 }); } }
      },
      {
        sec: 'D 归结', title: '完整的一阶归结证明',
        q: '怎样完整地证明一次？',
        body: R`要证 Red 打扫实验室：\(\mathit{Cleans}(\mathit{Red},\mathit{Lab})\)。<ol><li>规则和事实化成子句，每条规则用自己的变量（下标 1、2、3）</li><li>加上反设 \(\lnot\mathit{Cleans}(\mathit{Red},\mathit{Lab})\)</li><li>左边一条"主干"，每步和右边一个子句归结，写明 θ</li><li>得到 □，证毕</li></ol>画面每一行都由归结程序现场算出。想得到"谁"的答案，可以问 \(\exists w\,\mathit{Cleans}(w,\mathit{Lab})\)，证明结束时看 w 被换成了什么。`,
        bodyS: '假设 Red <b>不</b>打扫实验室。那么它要么不是机器人，要么进不去。它是机器人，所以进不去；进不去，说明没有哪扇能开的门通向那里；可是 D1 通向那里，所以它打不开 D1；打不开，就是没拿到对的钥匙；可它明明拿着 K1，K1 正好开 D1。<b>矛盾</b>。<br>画面左边是一条主干，每归结一次往下走一格，句子时长时短，最后什么都不剩。',
        one: '反设加入，沿主干逐个消去，得到 □ 即证毕。', next: '这几种方法，到底该用哪个？',
        ex: { q: '已知：每台机器人都有主人；凡是主人都照顾自己的机器人；Red 是机器人。证明：有人照顾 Red。', s: ['子句：(1) ¬Robot(x) ∨ Owner(F(x), x)　(2) ¬Owner(y,z) ∨ Cares(y,z)　(3) Robot(Red)', '反设 ¬∃w Cares(w,Red) → (4) ¬Cares(w, Red)', '(4)+(2)，θ={y/w, z/Red} → (5) ¬Owner(w, Red)', '(5)+(1)，θ={w/F(Red), x/Red} → (6) ¬Robot(Red)', '(6)+(3) → □'], a: '证毕。照顾 Red 的是 F(Red)，即"Red 的主人"，名字不知道，但存在。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) { const k = L.k(s, t, SPN.length, 1.7), h = .93, br = v => { const p = v.split(' ∨ '), m = Math.ceil(p.length / 2); return g.narrow && p.length > 1 ? p.slice(0, m).join(' ∨ ') + ' ∨\n' + p.slice(m).join(' ∨ ') : v; }; SPN.slice(0, k + 1).forEach((q, i) => { const y = 7.45 - i * h; if (i) { g.line(2.5, y + h - .27, 2.5, y + .28, { c: i === k ? 'orange' : 'gray', w: 3 }); g.line(6.1, y + h * .5, 2.5, y + .28, { c: i === k ? 'orange' : 'gray', w: 2.5 }); const w = q.side.length > 1 ? (g.narrow ? 4.8 : 4.5) : 2.2, sx = g.narrow ? 5.1 : 5.35; g.rect(sx, y + h * .5 - (g.narrow ? .36 : .25), w, g.narrow ? .72 : .5, { fill: 'panel', c: 'gold', w: 2, r: 7 }); g.text(sx + w / 2, y + h * .5, br(cs(q.side)), { fs: g.narrow ? 11 : 12.5, bg: false, max: w * g.ux - 8 }); if (i === k) L.note(g, 5, .4, 'θ = ' + thS(q.th), { c: 'purple', fs: 15 }); } const z = cs(q.c), w = q.c.length > 1 ? 4.7 : 3; g.rect(2.5 - w / 2, y - (g.narrow ? .36 : .27), w, g.narrow ? .72 : .54, { fill: !q.c.length ? 'red' : i === k ? 'yellow' : 'panel', fa: !q.c.length || i === k ? .25 : 1, c: !i || !q.c.length ? 'red' : 'purple', w: i === k ? 3.5 : 2, r: 8 }); g.text(2.5, y, br(i ? z : z + '（反设）'), { fs: g.narrow ? 11 : 14.5, bold: 1, bg: false, max: w * g.ux - 8, c: q.c.length && i ? 'ink' : 'red' }); }); }
      },
      {
        sec: 'D 归结', title: '比一比：该用哪种推理？',
        q: '这几种方法，该用哪个？',
        body: R`<table><tr><th>方法</th><th>能处理</th><th>特点</th></tr><tr><td>命题化</td><td>任意</td><td>实例太多</td></tr><tr><td>前向链接</td><td>确定子句</td><td>数据驱动，会推出无关结论</td></tr><tr><td>后向链接</td><td>确定子句</td><td>目标驱动，省内存，可能循环</td></tr><tr><td>归结</td><td>任意（先化 CNF）</td><td>反驳完备，最通用</td></tr></table>一阶蕴含是<b>半可判定</b>的（semidecidable）：被蕴含时，存在算法一定能在有限步内证出；<b>不</b>被蕴含时，没有算法能保证对所有情况都停下来说"否"。`,
        bodyS: '在无限长的书架上找一本书。书在架上，一本本翻下去<b>总会找到</b>；书不在，你永远不敢说"没有"，因为后面还有没翻的。这就是"半可判定"。<br>画面里的规则是"x 是数，那么 x 的下一个也是数"。问"3 是不是数"，几步就找到；问一件推不出的事，新事实一条条冒出来，永远没有尽头。',
        one: '被蕴含的总能证出；不被蕴含的可能永远不停。', next: '逻辑只有真和假。"多半是"该怎么说？下一章：概率。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'q', label: '问', opts: [['y', 'Num(S(S(S(Zero))))'], ['n', 'Robot(Zero)']], val: 'y', on: (v, s) => { s.t = 0; } }],
        draw(g, s, t) { g.text(5, 7.5, 'KB：Num(Zero)，  Num(x) ⇒ Num(S(x))', { bold: 1, fs: 17 }); const k = Math.floor(t * 1.2), end = s.q === 'y' ? 3 : 1e9, n = Math.min(k, end), top = Math.max(0, n - 6); for (let i = top; i <= n; i++) { const y = 6.5 - (i - top) * .68, z = i <= 5 ? 'S('.repeat(i) + 'Zero' + ')'.repeat(i) : `S(S(…Zero…))　嵌套 ${i} 层`, hit = s.q === 'y' && i === 3; g.box(4.2, y, 5.4, .56, `Num(${z})`, { fs: 14.5, c: hit ? 'green' : i === n ? 'orange' : 'gray', w: hit ? 4 : 2 }); g.text(8, y, `第 ${i} 轮`, { fs: 13, c: 'mut' }); } const hit = s.q === 'y' && n === 3; L.note(g, 5, 1.2, hit ? '找到了：被蕴含，3 轮就证出' : s.q === 'y' ? '还在推……' : `已推 ${n} 轮，还没有 Robot(Zero)，也不敢说"没有"`, { c: hit ? 'green' : 'red', fs: 16 }); if (s.q === 'n') g.text(5, .5, '人一眼能看出推不出；但没有一个算法能对所有问题都看出来', { c: 'mut', fs: 13.5 }); }
      }
    ],
    quiz: [
      { q: 'Holds(x, K1) 和 Holds(Red, y) 的最一般合一子是？', o: ['{ x / Red，y / K1 }', '{ x / K1，y / Red }', '{ x / y }', '不能合一'], a: 0, e: '第一个参数 x 对 Red，第二个参数 K1 对 y。代入后两边都是 Holds(Red, K1)。' },
      { q: 'P(x) 和 P(F(x)) 能合一吗？（同一个 x）', o: ['能，用代换 { x / F(x) } 即可', '能，用代换 { F(x) / x } 即可', '不能，x 出现在 F(x) 里', '不能，两边的谓词名字对不上'], a: 2, e: '出现检查：x 换成 F(x) 后，两边变成 P(F(x)) 和 P(F(F(x)))，永远对不齐。' },
      { q: '∀x ∃y ∀z R(x, y, z) 做 Skolem 化，y 换成？', o: ['新常量 C', 'F(x, z)', 'F(z)', 'F(x)'], a: 3, e: '参数是包住 ∃y 的全称变量，只有 x。∀z 在 ∃y 里面，不算。' },
      { q: '一条规则有 2 个变量，知识库有 50 个常量、没有函数。命题化后这条规则变成几条？', o: ['100', '2500', '52', '1275'], a: 1, e: '每个变量 50 种选择，50² = 2500。' },
      { q: '关于一阶逻辑的归结，哪句是对的？', o: ['对任何问题都保证停机', '只能处理确定子句', '子句集不可满足时，有限步内能导出空子句', 'Skolem 化后得到的句子与原句逻辑等价'], a: 2, e: '这是反驳完备性。不停机的情况出现在结论不被蕴含时；Skolem 化只保持可满足性。' },
      { q: '哪种推理最适合回答"传感器数据不断到来，随时更新所有结论"？', o: ['前向链接', '后向链接', '真值表', '出现检查'], a: 0, e: '前向链接由数据驱动，新事实一来就触发相关规则。后向链接要有问题才动。' }
    ],
    drills: [
      { q: '求最一般合一子，或说明为什么失败。A、B 是常量，F 是函数。(a) P(x, F(B)) 与 P(A, y)　(b) Q(x, x) 与 Q(A, B)　(c) R(F(x), y) 与 R(y, F(A))　(d) T(x, F(x)) 与 T(y, y)', en: R`Find the most general unifier, or explain why unification fails. A and B are constants, F is a function. (a) P(x, F(B)) and P(A, y)　(b) Q(x, x) and Q(A, B)　(c) R(F(x), y) and R(y, F(A))　(d) T(x, F(x)) and T(y, y)`, s: ['(a) x/A；y/F(B)', '(b) x/A 之后，第二个参数是 A 对 B：两个不同常量', '(c) y/F(x)；第二个参数代入后是 F(x) 对 F(A) → x/A；代换干净 y/F(A)', '(d) x/y；第二个参数是 F(y) 对 y：y 出现在 F(y) 里'], a: '(a) {x/A, y/F(B)}　(b) 失败　(c) {x/A, y/F(A)}　(d) 失败（出现检查）' },
      { q: '化成 CNF：(a) ∀x ∃y Likes(x, y)　(b) ∃y ∀x Likes(x, y)　(c) ∀x P(x) ⇒ ∃y (Q(y) ∧ R(x, y))', en: R`Convert to CNF: (a) ∀x ∃y Likes(x, y)　(b) ∃y ∀x Likes(x, y)　(c) ∀x P(x) ⇒ ∃y (Q(y) ∧ R(x, y))`, s: ['(a) ∃y 在 ∀x 里面 → 函数 F(x)', '(b) ∃y 在最外面 → 常量 C', '(c) ¬P(x) ∨ ∃y (Q(y) ∧ R(x,y)) → ¬P(x) ∨ (Q(G(x)) ∧ R(x,G(x))) → 分配'], a: '(a) Likes(x, F(x))　(b) Likes(x, C)　(c) (¬P(x) ∨ Q(G(x))) ∧ (¬P(x) ∨ R(x, G(x)))。注意 (c) 的两个子句用同一个 G。' },
      { q: '规则：Before(x, y) ∧ Before(y, z) ⇒ Before(x, z)。事实：Before(M, N)、Before(N, O)、Before(N, Q)、Before(O, R)。用前向链接逐轮写出所有新事实。', en: R`Rule: Before(x, y) ∧ Before(y, z) ⇒ Before(x, z). Facts: Before(M, N), Before(N, O), Before(N, Q), Before(O, R). Use forward chaining and list all new facts round by round.`, s: ['第 1 轮，中间项 N：(M,O)、(M,Q)；中间项 O：(N,R)', '第 2 轮：(M,O)+(O,R) 或 (M,N)+(N,R) → (M,R)', '第 3 轮：没有新事实'], a: '新事实共 4 条：Before(M,O)、Before(M,Q)、Before(N,R)、Before(M,R)。同一事实有两种推法，只记一次。' },
      { q: '每个箱子在 A 区或 B 区。A 区的东西都贴了标签，B 区的东西也都贴了标签。Box1 是箱子。用归结证明 Box1 贴了标签。为什么前向链接做不了？', en: R`Every box is in zone A or zone B. Everything in zone A is tagged, and everything in zone B is also tagged. Box1 is a box. Prove by resolution that Box1 is tagged. Why can forward chaining not do this?`, s: ['(1) ¬Box(x) ∨ InA(x) ∨ InB(x)　(2) ¬InA(y) ∨ Tag(y)　(3) ¬InB(z) ∨ Tag(z)　(4) Box(Box1)　反设 (5) ¬Tag(Box1)', '(5)+(2)，y/Box1 → (6) ¬InA(Box1)', '(5)+(3)，z/Box1 → (7) ¬InB(Box1)', '(1)+(4)，x/Box1 → (8) InA(Box1) ∨ InB(Box1)', '(8)+(6) → (9) InB(Box1)；(9)+(7) → □'], a: '证毕。子句 (1) 有两个正文字，不是确定子句，前向和后向链接都不能用。' }
    ],
    summary: [
      { t: '实例化', d: '∀ 换任何项；∃ 换全新的名字' },
      { t: '命题化', d: 'n 个常量、k 个变量', f: R`n^k` },
      { t: '合一', d: '先代入，再比较；改名、出现检查、取最一般', f: R`p\theta=q\theta` },
      { t: '前向 / 后向', d: '数据驱动，逐轮推；目标驱动，清单清空即成功' },
      { t: 'Skolem 化', d: '∃ 换成外层 ∀ 变量的函数', f: R`\forall x\,\exists y\,P(x,y)\to P(x,F(x))` },
      { t: '一阶归结', d: '能合一就能消，θ 作用于全部；半可判定' }
    ],
    read: [ { b: 'aima', s: '第 4 版第 9 章 9.1–9.5 节（第 3 版第 9 章）', t: '读合一、前向和后向链接、归结' } ]
  });
})();
