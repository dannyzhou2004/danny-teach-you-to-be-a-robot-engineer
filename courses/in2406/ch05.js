/* IN2406 第 5 章：命题逻辑 */
(function () {
  const { clamp, seg, range } = LA, L = LIB_in2406, ev = L.ev, show = L.show, TF = b => b ? '真' : '假';
  /* 漏水的房间：L_i = i 号房漏水，D_i = i 号房潮；潮 ⇔ 隔壁漏水 */
  const RULE = [['iff', 'D₁', 'L₂'], ['iff', 'D₂', ['or', 'L₁', 'L₃']]], WORLDS = L.models(['L₁', 'L₂', 'L₃']).map(m => Object.assign(m, { 'D₁': m['L₂'], 'D₂': m['L₁'] || m['L₃'] })).reverse();
  const KBS = [[['not', 'L₁']], [['not', 'L₁'], ['not', 'D₁']], [['not', 'L₁'], ['not', 'D₁'], 'D₂']], QS = { a: ['not', 'L₂'], b: 'L₃' };
  const rooms = (g, x, y, w, m, o = {}) => range(3, i => { const X = x + i * w, k = 'L' + '₁₂₃'[i], v = m[k]; g.rect(X, y, w * .94, w * .8, { fill: v ? 'blue' : 'panel', fa: v ? .28 : 1, c: o.c || 'line', w: 1.6, r: 5 }); if (v) g.text(X + w * .47, y + w * .4, o.small ? '漏' : '漏水', { bold: 1, bg: false, c: 'blue', fs: o.fs || 14 }); else if (v === undefined) g.text(X + w * .47, y + w * .4, '？', { bold: 1, bg: false, c: 'mut', fs: o.fs || 18 }); if (o.num) g.text(X + w * .47, y + w * .8, i + 1 + ' 号', { dy: -11, fs: 12.5, c: 'mut' }); });

  /* 语法树 */
  const OPS = { not: '¬', and: '∧', or: '∨', imp: '⇒', iff: '⇔' };
  const toTree = f => { const N = []; const go = (x, p) => { const id = N.length; N.push({ id, p, d: p == null ? 0 : N[p].d + 1, f: x, s: typeof x === 'string' ? x : OPS[x[0]] }); if (typeof x !== 'string') x.slice(1).forEach(y => go(y, id)); }; go(f, null); const K = N.map(() => []); N.forEach(n => { if (n.p != null) K[n.p].push(n.id); }); let c = 0; const X = []; const lay = i => { if (!K[i].length) { X[i] = c++; return; } K[i].forEach(lay); X[i] = LA.mean(K[i].map(j => X[j])); }; lay(0); return { N, X, W: Math.max(1, c - 1), one: c === 1, D: Math.max(1, ...N.map(n => n.d)) }; };
  const drawTree = (g, T, box, o = {}) => { const px = i => T.one ? (box[0] + box[1]) / 2 : box[0] + (box[1] - box[0]) * T.X[i] / T.W, py = d => box[3] - (box[3] - box[2]) * d / T.D; T.N.forEach(n => { if (n.p != null) g.edge(px(n.p), py(n.d - 1), px(n.id), py(n.d), { r: o.r || 22, arrow: false, w: 2.5 }); }); const pos = []; T.N.forEach(n => { const v = o.m ? ev(n.f, o.m) : null, leaf = typeof n.f === 'string'; pos.push([px(n.id), py(n.d), n.f]); g.node(px(n.id), py(n.d), n.s, { r: o.r || 22, fs: 19, fill: o.m ? (v ? 'green' : 'red') : leaf ? 'sky' : 'panel', tc: o.m ? 'white' : 'ink', c: o.m ? (v ? 'green' : 'red') : leaf ? 'blue' : 'purple', w: 3 }); if (o.m) g.text(px(n.id), py(n.d), TF(v), { fs: 12.5, bold: 1, dx: (o.r || 22) + 14, c: v ? 'green' : 'red' }); }); return pos; };
  const FORM = { a: ['and', ['not', 'P'], 'Q'], b: ['not', ['and', 'P', 'Q']], c: ['imp', ['or', 'P', ['and', 'Q', 'R']], 'S'], d: ['iff', 'P', ['imp', 'Q', ['not', 'R']]] };

  /* CNF 转换的两个例子：每一步都是真公式，画面里现场核对真值表 */
  const CN = {
    a: { v: ['D₂', 'L₁', 'L₃'], st: [[['iff', 'D₂', ['or', 'L₁', 'L₃']], '原式'], [['and', ['imp', 'D₂', ['or', 'L₁', 'L₃']], ['imp', ['or', 'L₁', 'L₃'], 'D₂']], '① 消去 ⇔：拆成两个 ⇒'], [['and', ['or', ['not', 'D₂'], 'L₁', 'L₃'], ['or', ['not', ['or', 'L₁', 'L₃']], 'D₂']], '② 消去 ⇒：X ⇒ Y 换成 ¬X ∨ Y'], [['and', ['or', ['not', 'D₂'], 'L₁', 'L₃'], ['or', ['and', ['not', 'L₁'], ['not', 'L₃']], 'D₂']], '③ ¬ 往里推：德摩根律'], [['and', ['or', ['not', 'D₂'], 'L₁', 'L₃'], ['or', ['not', 'L₁'], 'D₂'], ['or', ['not', 'L₃'], 'D₂']], '④ ∨ 对 ∧ 分配：得到 3 个子句']] },
    b: { v: ['P', 'Q', 'R'], st: [[['not', ['imp', ['and', 'P', 'Q'], 'R']], '原式'], [['not', ['imp', ['and', 'P', 'Q'], 'R']], '① 没有 ⇔，跳过'], [['not', ['or', ['not', ['and', 'P', 'Q']], 'R']], '② 消去 ⇒'], [['and', ['and', 'P', 'Q'], ['not', 'R']], '③ ¬ 往里推，双重否定消掉'], [['and', 'P', 'Q', ['not', 'R']], '④ 已经是 ∧ 连起来的：3 个单元子句']] }
  };
  const same = (f, h, v) => L.models(v).every(m => ev(f, m) === ev(h, m));
  const LAW = { dm: ['德摩根', ['not', ['and', 'P', 'Q']], ['or', ['not', 'P'], ['not', 'Q']]], imp: ['蕴含消去', ['imp', 'P', 'Q'], ['or', ['not', 'P'], 'Q']], con: ['逆否', ['imp', 'P', 'Q'], ['imp', ['not', 'Q'], ['not', 'P']]], bad: ['逆命题（不等价）', ['imp', 'P', 'Q'], ['imp', 'Q', 'P']], dis: ['分配', ['or', 'P', ['and', 'Q', 'R']], ['and', ['or', 'P', 'Q'], ['or', 'P', 'R']]] };

  /* 归结：子句 = 文字数组，'-X' 表示 ¬X */
  const lit = x => x[0] === '-' ? '¬' + x.slice(1) : x, cl = c => c.length ? c.map(lit).join(' ∨ ') : '□ 空子句', neg = x => x[0] === '-' ? x.slice(1) : '-' + x;
  const res = (a, b, x) => [...new Set([...a.filter(q => q !== x), ...b.filter(q => q !== neg(x))])];
  const RES = { a: [['-D₂', 'L₁', 'L₃'], ['D₂'], '-D₂'], b: [['P', 'Q'], ['-P', 'Q'], 'P'], c: [['P', 'Q'], ['-P', '-Q'], 'P'] };
  /* 反驳证明：每条 = 子句 或 由谁归结得到 */
  const PF = (() => { const C = [{ c: ['-D₂', 'L₁', 'L₃'], w: '规则 D₂ ⇔ L₁ ∨ L₃' }, { c: ['D₂'], w: '感知：2 号房潮' }, { c: ['-L₁'], w: '1 号房没漏' }, { c: ['-L₃'], w: '反设 ¬α' }]; [[0, 1, '-D₂'], [4, 2, 'L₁'], [5, 3, 'L₃']].forEach(([i, j, x]) => C.push({ c: res(C[i].c, C[j].c, x), i, j, x })); return C; })();

  /* Horn：机器人能不能送货 */
  const HN = { A: '电量足', B: '传感器正常', K: '有地图', G: '夹爪正常', M: '能移动', N: '能导航', Q: '能送货' }, HR = [[['A', 'B'], 'M'], [['M', 'K'], 'N'], [['N', 'G'], 'Q'], [['Q', 'A'], 'M']], HF = ['A', 'B', 'G', 'K'];
  const FC = (() => { const cnt = HR.map(r => r[0].length), inf = [], ag = HF.slice(), tr = [{ p: null, cnt: cnt.slice(), ag: ag.slice(), inf: [], n: '事实放进待办清单；计数器 = 前提个数' }]; while (ag.length) { const p = ag.shift(); if (inf.includes(p)) { tr.push({ p, cnt: cnt.slice(), ag: ag.slice(), inf: inf.slice(), n: `${p} 已处理过，跳过` }); continue; } inf.push(p); const f = []; HR.forEach(([pre, h], i) => { if (pre.includes(p)) { cnt[i]--; if (!cnt[i]) { ag.push(h); f.push(h); } } }); tr.push({ p, cnt: cnt.slice(), ag: ag.slice(), inf: inf.slice(), f, n: `处理 ${p}` + (f.length ? `：推出 ${f.join('、')}` : '：还没有规则凑齐') }); if (p === 'Q') { tr[tr.length - 1].n = '处理 Q：目标成立，停止'; break; } } return tr; })();
  const HP = { A: [1, 4.8], B: [1, 3.3], K: [3.3, 5.6], M: [3.6, 4], N: [5.9, 4.4], G: [6.2, 2.7], Q: [8.7, 3.7] };
  /* 后向链接：目标展开的过程 */
  const BC = [['Q', '要证 Q：找结论是 Q 的规则 R3'], ['N', 'R3 要求 N 和 G：先证 N'], ['M', 'N 由 R2 得到，要求 M 和 K：先证 M'], ['A', 'M 由 R1 得到，要求 A 和 B：A 是事实 ✓'], ['B', 'B 是事实 ✓，所以 M 成立'], ['K', 'K 是事实 ✓，所以 N 成立'], ['G', 'G 是事实 ✓，所以 Q 成立']], BT = { Q: [5, 6.9], N: [3.3, 5.2], G: [7, 5.2], M: [2.2, 3.5], K: [4.8, 3.5], A: [1.2, 1.8], B: [3.2, 1.8] }, BE = [['Q', 'N'], ['Q', 'G'], ['N', 'M'], ['N', 'K'], ['M', 'A'], ['M', 'B']], BDONE = { A: 3, B: 4, M: 4, K: 5, N: 5, G: 6, Q: 6 };

  const tt = (vars, cols) => '<table><tr>' + vars.concat(cols.map(c => c[0])).map(x => `<th>${x}</th>`).join('') + '</tr>' + L.models(vars).map(m => '<tr>' + vars.map(v => `<td>${m[v] ? 1 : 0}</td>`).join('') + cols.map(c => `<td>${ev(c[1], m) ? '<b>1</b>' : 0}</td>`).join('') + '</tr>').join('') + '</table>';
  const KE = ['and', ['imp', 'P', 'Q'], ['imp', ['not', 'P'], 'R']], AE = ['or', 'Q', 'R'];

  RCI.chapter(5, {
    title: '命题逻辑', en: 'Propositional Logic',
    intro: { need: '只要会说"如果……那么……"。真假用 1 和 0 表示。第 2 章的"完备"会再用到。', goals: ['把一句话写成命题公式，并按优先级正确地读出结构', '用真值表判断蕴含、等价、有效、可满足', '把任意公式一步步化成 CNF', '用归结反驳证明一个结论', '对 Horn 知识库手算前向链接和后向链接'] },
    steps: [
      {
        sec: 'A 语言', title: '会推理的智能体：告诉它，再问它',
        why: ['搜索只会在给定的图上找路，不会从"看到什么"推出"没看到什么"。', '把知识写成句子放进知识库，机器能推出从没直接告诉过它的事。', '日常：地上湿、天没下雨，所以有人洒了水｜工业现场：故障诊断系统从几个报警推断坏的是哪个阀门'],
        q: '机器怎样自己推出新的事实？',
        body: R`<b>基于知识的智能体</b>有一个<b>知识库</b>（knowledge base, KB）：一组用形式语言写的句子。两种操作：<ul><li><b>TELL</b>：把新句子放进去</li><li><b>ASK</b>：问某句话能不能从 KB 推出来</li></ul>画面：3 间房排成一排，隔壁漏水，这间就潮。\(L_i\) 表示 i 号房漏水，\(D_i\) 表示 i 号房潮。规则：\(D_1\Leftrightarrow L_2\)，\(D_2\Leftrightarrow L_1\lor L_3\)。机器人只能感到自己所在房间潮不潮，却能推出别的房间漏不漏。`,
        bodyS: '侦探不必亲眼看见凶手。他把线索一条条记在本子上，然后问自己：<b>有了这些，还能推出什么？</b><br>画面里的小机器人就是侦探。它在 1 号房，地面干爽，于是断定隔壁 2 号没漏，敢走过去；到了 2 号发现地面潮，1 号又没漏，那漏水的只能是 3 号。它<b>从没去过 3 号房</b>。右边的本子，绿色的行是它自己推出来的。',
        one: '知识库装句子；TELL 放进去，ASK 问能推出什么。', next: '句子要写成机器能读的样子，规矩是什么？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) {
          const F = [['站在 1 号房，这里没漏水', 'TELL ¬L₁'], ['感觉：1 号房不潮', 'TELL ¬D₁'], ['问：2 号房安全吗？', 'ASK ¬L₂ → 是'], ['走到 2 号房，感觉：潮', 'TELL D₂'], ['问：3 号房漏水吗？', 'ASK L₃ → 是']], k = L.k(s, t, 5, 1.8), m = { 'L₁': false }; if (k >= 2) m['L₂'] = false; if (k >= 4) m['L₃'] = true;
          rooms(g, .4, 5, 3.1, m, { num: 1, fs: 20 }); const at = k >= 3 ? 1 : 0; L.bot(g, .4 + at * 3.1 + .75, 5.1, 1.3); g.text(.4 + at * 3.1 + 2.1, 5.3, at ? '潮' : '不潮', { c: 'blue', bold: 1, fs: 15 }); if (k >= 2 && !at) g.text(5, 6.1, '安全', { c: 'green', bold: 1, fs: 18 });
          g.text(2.4, 3.9, F[k][0], { bold: 1, fs: 16 }); L.note(g, 2.4, 3.1, F[k][1], { c: k === 2 || k === 4 ? 'green' : 'purple', fs: 17 });
          const K = ['规则：D₁ ⇔ L₂', '规则：D₂ ⇔ L₁ ∨ L₃', '¬L₁', '¬D₁', '¬L₂（推出来的）', 'D₂', 'L₃（推出来的）'], n = k + 3; g.rect(5.2, .4, 4.5, 4, { fill: 'panel', c: 'purple', w: 2, r: 12 }); g.text(7.45, 4.05, '知识库', { bold: 1, c: 'purple', bg: false }); K.slice(0, n).forEach((l, i) => { const d = i === 4 || i === 6; if (i === n - 1) g.rect(5.35, 3.65 - i * .45 - .22, 4.2, .43, { fill: d ? 'green' : 'gold', fa: .22, c: null, r: 5 }); g.text(5.5, 3.65 - i * .45, l, { align: 'left', bold: d || i === n - 1, c: d ? 'green' : 'ink', bg: false, fs: 14.5 }); });
        }
      },
      {
        sec: 'A 语言', title: '语法：什么样的句子算合法',
        g: { q: '¬P ∧ Q 该怎么读？', o: ['¬(P ∧ Q)：P 和 Q 不会同时都成立', '(¬P) ∧ Q：P 不成立，而且 Q 成立', '两种读法都可以'], a: 1, why: '¬ 的优先级最高，只管紧跟着的那一个。要否定整体，必须写括号：¬(P ∧ Q)。' },
        q: '句子的规矩是什么？',
        body: R`<b>语法</b>（syntax）规定怎样写。<ul><li><b>原子句</b>：一个命题符号，如 \(P\)、\(L_1\)，非真即假；还有常量 True、False</li><li><b>复合句</b>：用五个联结词（connective）拼起来：<br>\(\lnot\) 非，\(\land\) 与，\(\lor\) 或，\(\Rightarrow\) 蕴含（若……则），\(\Leftrightarrow\) 当且仅当</li></ul>优先级从高到低：\[\lnot,\ \land,\ \lor,\ \Rightarrow,\ \Leftrightarrow\]<b>文字</b>（literal）是原子句或它的否定。拿不准就加括号。`,
        bodyS: '算术里先乘除后加减，2+3×4 不会读错。逻辑也有"先算谁"：<b>非</b>最紧，像贴在字上的负号；然后是<b>与</b>，像乘；再是<b>或</b>，像加；最松的是"<b>如果……那么</b>"和"<b>当且仅当</b>"。<br>画面把句子拆成一棵树：<b>越靠下的越先算</b>，树根是最后算的那个联结词。切换句子，看括号怎样改变树的形状。',
        one: '优先级：¬ 最高，然后 ∧、∨、⇒、⇔。', next: '句子写对了，怎么判断它是真是假？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'f', label: '句子', opts: Object.keys(FORM).map(k => [k, show(FORM[k])]), val: 'a' }],
        draw(g, s) { const f = FORM[s.locked ? 'a' : s.f]; g.text(5, 7.3, show(f), { bold: 1, fs: 27 }); if (s.locked) { g.text(5, 4, '哪个联结词是树根？', { fs: 17, c: 'mut' }); return; } drawTree(g, toTree(f), [2, 8, 1.5, 6], { r: 27 }); L.note(g, 5, .5, `最后算的是树根：${toTree(f).N[0].s}`, { c: 'purple' }); }
      },
      {
        sec: 'A 语言', title: '语义：真值表说了算',
        g: { q: '"如果 1+1=3，那么月亮是方的"，在命题逻辑里这句话是真是假？', o: ['假，因为两件事都不是事实', '真，因为前件是假的', '无法判断，两句之间没有因果'], a: 1, why: 'P ⇒ Q 只承诺"P 成立时 Q 也成立"。P 不成立，就没有违背承诺，所以为真。唯一为假的情况：P 真而 Q 假。' },
        q: '怎么判断一句话是真是假？',
        body: R`<b>语义</b>（semantics）规定句子的真假。一个<b>模型</b>（model）就是给每个符号定好真假。五个联结词的规则见画面里的<b>真值表</b>。<br>容易错的两个：<ul><li>\(\lor\) 是"至少一个"，两个都真也算真</li><li>\(P\Rightarrow Q\) 只在 <b>P 真 Q 假</b>时为假；它不表示因果</li></ul>\(P\Leftrightarrow Q\) 为真，当且仅当两边真假相同。<br>复合句从树叶往上逐层算。点画面下方的叶子 P、Q、R 翻转真假，看结果怎样传到树根。`,
        bodyS: '爸爸说："<b>如果</b>你考满分，我<b>就</b>带你去游乐园。"什么时候他食言了？只有一种：<b>考了满分却没带</b>。没考满分，带不带都不算食言。这就是"蕴含"。<br>画面下方的树，叶子是基本事实，绿色为真，红色为假。点一片叶子把它翻过来，颜色会一层层往上变，像推倒多米诺骨牌。',
        one: 'P ⇒ Q 只在"P 真而 Q 假"时为假。', next: '知道了一些句子为真，哪些别的句子一定也为真？',
        ex: { q: 'P=真，Q=假，R=假。求 (P ∧ ¬Q) ⇒ R 的真假。', s: ['¬Q = 真', 'P ∧ ¬Q = 真 ∧ 真 = 真', '真 ⇒ 假 = 假'], a: '假' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, drag: '点叶子 P、Q、R 翻转真假',
        init(s) { s.m = { P: true, Q: false, R: false }; s.T = toTree(['imp', ['and', 'P', ['not', 'Q']], 'R']); },
        tap(g, s, [x, y]) { (s.pos || []).forEach(([a, b, f]) => { if (typeof f === 'string' && Math.hypot(a - x, b - y) < .5) s.m[f] = !s.m[f]; }); },
        draw(g, s) {
          const M = [[1, 1], [1, 0], [0, 1], [0, 0]], C = [['not', 'P'], ['and', 'P', 'Q'], ['or', 'P', 'Q'], ['imp', 'P', 'Q'], ['iff', 'P', 'Q']], cur = M.findIndex(([p, q]) => !!p === s.m.P && !!q === s.m.Q); const T = [['P', 'Q', ...C.map(c => show(c))], ...M.map(([p, q]) => [TF(p), TF(q), ...C.map((c, j) => s.locked && j === 3 ? '？' : TF(ev(c, { P: !!p, Q: !!q })))])]; g.table(.2, 7.8, T, { cw: [1, 1, 1.3, 1.5, 1.5, 1.6, 1.6], rh: .58, head: 1, fs: 15.5, hl: (i, j) => i === cur + 1 && !s.locked ? 'yellow' : null, tc: (i, j) => i && j > 1 && T[i][j] !== '？' ? (T[i][j] === '真' ? 'green' : 'red') : null });
          if (s.locked) return; g.text(5, 4.4, '(P ∧ ¬Q) ⇒ R', { bold: 1, fs: 18 }); s.pos = drawTree(g, s.T, [2.6, 7.4, .6, 3.7], { r: 21, m: s.m });
        }
      },
      {
        sec: 'B 蕴含', title: '蕴含：每个可能的世界都这样',
        q: '哪些别的句子一定也为真？',
        body: R`句子 α 为真的所有模型记作 \(M(\alpha)\)。<b>蕴含</b>（entailment）：\[KB\models\alpha\iff M(KB)\subseteq M(\alpha)\]读法：凡是 KB 为真的世界，α 也为真。<br>画面是全部 8 种漏水情况。<b class="ok">绿框</b>是和知识库相符的世界，紫底是 α 成立的世界。绿框全都有紫底，就是蕴含。<br>注意 \(KB\not\models\alpha\) 不等于 \(KB\models\lnot\alpha\)：可能两边都推不出，信息不够。`,
        bodyS: '把所有可能的世界摆成一排照片。每得到一条线索，就<b>翻掉不符的照片</b>。剩下的照片里，如果张张都显示"3 号房漏水"，那 3 号房就一定漏水，不用再查。<br>如果剩下的照片里有的漏有的不漏，那只能说"还不知道"。切换线索的多少，看剩下几张；再切换问题，看是不是张张符合。',
        one: R`\(KB\models\alpha\)：KB 为真的世界里，α 都为真。`, next: '世界多起来，怎么系统地检查？',
        mis: '推不出 α 就说明 α 是假的——也可能只是信息不够，要再检查能不能推出 ¬α。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'n', label: '知识库', opts: [[0, '只知 1 号没漏'], [1, '+ 1 号不潮'], [2, '+ 2 号潮']], val: 1 }, { type: 'chips', k: 'q', label: '问 α', opts: [['a', '2 号没漏 ¬L₂'], ['b', '3 号漏 L₃']], val: 'a' }],
        draw(g, s, t) {
          const K = KBS[s.n], q = QS[s.q]; let n = 0, good = 0; WORLDS.forEach((m, i) => { const x = .25 + (i % 4) * 2.45, y = 5.3 - Math.floor(i / 4) * 2.35, a = seg(t, i * .1, i * .1 + .3), kb = K.every(f => ev(f, m)), al = ev(q, m); if (kb) { n++; if (al) good++; } g.rect(x, y, 2.2, 1.95, { fill: al ? 'purple' : 'panel', fa: al ? .2 : 1, c: kb ? 'green' : 'line', w: kb ? 5 : 1.5, r: 10, a: kb ? 1 : .45 * a + .1 }); rooms(g, x + .16, y + .85, .64, m, { small: 1, fs: 13 }); g.text(x + 1.1, y + .42, kb ? '相符' : '排除', { fs: 13, bold: 1, bg: false, c: kb ? 'green' : 'mut' }); });
          const yes = n === good, no = good === 0; L.note(g, 5, 1.9, `相符的世界 ${n} 个，其中 α 成立 ${good} 个`, { fs: 16 }); g.text(5, 1, yes ? 'KB ⊨ α：一定成立' : no ? 'KB ⊨ ¬α：一定不成立' : '两边都推不出：信息不够', { bold: 1, fs: 21, c: yes ? 'green' : no ? 'red' : 'orange' });
        }
      },
      {
        sec: 'B 蕴含', title: '用真值表做推理',
        q: '怎么系统地检查？',
        body: R`<b>模型检查</b>（model checking）：列出全部真值组合，凡 KB 为真的行，检查 α 是否也为真。<br>从 KB 推导出 α 记作 \(KB\vdash_i\alpha\)（算法 i 推出 α）。推理算法的两个标准：<ul><li><b>可靠</b>（sound）：推出来的都真的被蕴含</li><li><b>完备</b>（complete）：凡被蕴含的都推得出来</li></ul>真值表法两条都满足，但有 n 个符号就要 \(2^n\) 行。命题蕴含是 co-NP 完全问题，目前没有已知方法能保证所有情况都快。`,
        bodyS: '最笨但最可靠的办法：把所有情况列一张大表，一行行看。前提全对的行，结论也对吗？只要有一行"前提对、结论错"，就是反例，推理不成立。<br>画面里的扫描线一行行往下走，<b>绿色的行</b>才需要查。笨办法的代价是每多一个符号，表就长一倍：30 个符号就有十亿多行，所以后面要找更聪明的办法。',
        one: R`真值表可靠又完备，但要 \(2^n\) 行。`, next: '不画整张表，能不能像代数那样变形？',
        ex: { q: '用真值表判断：(P ⇒ Q) ∧ (¬P ⇒ R) 是否蕴含 Q ∨ R？', s: ['列 2³ = 8 行，1 表示真，0 表示假：', tt(['P', 'Q', 'R'], [['P⇒Q', ['imp', 'P', 'Q']], ['¬P⇒R', ['imp', ['not', 'P'], 'R']], ['KB', KE], ['Q∨R', AE]]), 'KB 为 1 的有 4 行，这 4 行里 Q ∨ R 都是 1'], a: '蕴含成立。直观上：P 真就有 Q，P 假就有 R，总有一个。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav('逐行检查')],
        draw(g, s, t) { const k = L.k(s, t, 9, .8), M = L.models(['P', 'Q', 'R']), T = [['P', 'Q', 'R', 'P ⇒ Q', '¬P ⇒ R', 'KB', 'α = Q ∨ R'], ...M.map((m, i) => [TF(m.P), TF(m.Q), TF(m.R), ...(i <= k ? [['imp', 'P', 'Q'], ['imp', ['not', 'P'], 'R'], KE, AE].map(f => TF(ev(f, m))) : ['', '', '', ''])])]; g.text(5, 7.6, 'KB = (P ⇒ Q) ∧ (¬P ⇒ R)', { bold: 1, fs: 18 }); g.table(.3, 7.1, T, { cw: [1, 1, 1, 1.5, 1.6, 1.4, 1.9], rh: .6, head: 1, fs: 15, hl: (i, j) => !i || i > k + 1 ? null : ev(KE, M[i - 1]) ? 'green' : i === k + 1 ? 'yellow' : null }); const ok = M.slice(0, k + 1).filter(m => ev(KE, m)).length; L.note(g, 5, .9, k > 7 ? 'KB 为真的 4 行里 α 都为真：KB ⊨ α' : `已查 ${k + 1} 行，KB 为真的有 ${ok} 行，α 都为真`, { c: k > 7 ? 'green' : 'mut', fs: 16 }); }
      },
      {
        sec: 'B 蕴含', title: '等价、有效、可满足',
        q: '能不能像代数那样变形？',
        body: R`<b>逻辑等价</b> \(\alpha\equiv\beta\)：所有模型里真假相同。常用的：<ul><li>蕴含消去 \(P\Rightarrow Q\equiv\lnot P\lor Q\)</li><li>逆否 \(P\Rightarrow Q\equiv\lnot Q\Rightarrow\lnot P\)</li><li>德摩根 \(\lnot(P\land Q)\equiv\lnot P\lor\lnot Q\)</li><li>分配 \(P\lor(Q\land R)\equiv(P\lor Q)\land(P\lor R)\)</li></ul><b>有效</b>（valid，重言式）：所有模型都真。<b>可满足</b>（satisfiable）：至少一个模型真。<br>两条桥梁：\(KB\models\alpha\) 当且仅当 \(KB\Rightarrow\alpha\) 有效，也当且仅当 <b>\(KB\land\lnot\alpha\) 不可满足</b>。`,
        bodyS: '两句话说法不同，但在<b>每一种情况下</b>对错都一样，就是等价，可以随意替换。例如"下雨就打伞"等于"没打伞说明没下雨"。<br>但"打伞就说明下雨"就是另一回事了：晴天也有人打伞遮阳。切到"逆命题（不等价）"这个例子，看哪一行两边不同。<br>最后那座桥最有用：想证明一件事，就<b>假设它不对</b>，看会不会闹出矛盾。',
        one: '要证 KB ⊨ α，只需证明 KB ∧ ¬α 不可能成立。', next: '想让机器自动找矛盾，句子先要写成统一的格式。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'l', label: '定律', opts: Object.keys(LAW).map(k => [k, LAW[k][0]]), val: 'dm' }],
        draw(g, s, t) { const [n, a, b] = LAW[s.l], v = s.l === 'dis' ? ['P', 'Q', 'R'] : ['P', 'Q'], M = L.models(v), k = Math.floor(t * 3); g.text(5, 7.4, `${show(a)}　${same(a, b, v) ? '≡' : '≢'}　${show(b)}`, { bold: 1, fs: 21, c: same(a, b, v) ? 'green' : 'red' }); const T = [[...v, show(a), show(b), '相同？'], ...M.map((m, i) => [...v.map(x => TF(m[x])), ...(i <= k ? [TF(ev(a, m)), TF(ev(b, m)), ev(a, m) === ev(b, m) ? '✓' : '✗'] : ['', '', ''])])]; g.table(.6, 6.5, T, { cw: [...v.map(() => .9), 2.6, 2.9, 1.1].map(w => w * (v.length === 3 ? .95 : 1.05)), rh: v.length === 3 ? .56 : .75, head: 1, fs: 15.5, hl: (i, j) => i && i <= k + 1 && j === v.length + 2 ? (ev(a, M[i - 1]) === ev(b, M[i - 1]) ? 'green' : 'red') : null }); L.note(g, 5, .8, same(a, b, v) ? '每一行都相同：等价' : '有两行不同：逆命题不等价', { c: same(a, b, v) ? 'green' : 'red', fs: 16 }); }
      },
      {
        sec: 'C 归结', title: '化成 CNF：四步走',
        why: ['归结规则只认一种格式：一堆"或"用"与"连起来。', '任何命题公式都能化成这种格式，所以一个规则就能处理一切。', '日常：把各种零钱都换成一元硬币，投币机才认｜工业现场：芯片验证和 SAT 求解器的标准输入就是 CNF'],
        q: '统一的格式是什么？',
        body: R`<b>子句</b>（clause）：若干文字用 \(\lor\) 连起来，如 \(\lnot D_2\lor L_1\lor L_3\)。<br><b>合取范式</b>（conjunctive normal form, CNF）：若干子句用 \(\land\) 连起来。<ol><li><b>消 ⇔</b>：\(\alpha\Leftrightarrow\beta\) 换成 \((\alpha\Rightarrow\beta)\land(\beta\Rightarrow\alpha)\)</li><li><b>消 ⇒</b>：\(\alpha\Rightarrow\beta\) 换成 \(\lnot\alpha\lor\beta\)</li><li><b>推 ¬</b>：用德摩根和双重否定，让 ¬ 只贴着符号</li><li><b>分配</b>：把 \(\lor\) 分配到 \(\land\) 里面</li></ol>考试要求每一步写一行。`,
        bodyS: '收纳有固定步骤：先拆大箱子，再拆小盒子，把标签贴到每件东西上，最后按格子摆好。顺序乱了就要返工。<br>化 CNF 也一样：<b>先拆双箭头，再拆单箭头，再把"非"推到最里面，最后展开括号</b>。画面每一步只动一处，下方会拿真值表核对"意思没变"。',
        one: '消 ⇔ → 消 ⇒ → 推 ¬ → 分配，得到"与"连起来的"或"。', next: '格式统一了，用什么规则来找矛盾？',
        ex: { q: '把 (P ∨ Q) ⇒ R 化成 CNF。', s: ['没有 ⇔', '消 ⇒：¬(P ∨ Q) ∨ R', '推 ¬：(¬P ∧ ¬Q) ∨ R', '分配：(¬P ∨ R) ∧ (¬Q ∨ R)'], a: '(¬P ∨ R) ∧ (¬Q ∨ R)，两个子句。' },
        mis: '¬(P ∨ Q) 写成 ¬P ∨ ¬Q——推进去时"或"要变成"与"：¬P ∧ ¬Q。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'e', label: '例子', opts: [['a', 'D₂ ⇔ L₁ ∨ L₃'], ['b', '¬(P ∧ Q ⇒ R)']], val: 'a', on: (v, s) => L.reset(s) }, L.nav()],
        draw(g, s, t) { const E = CN[s.e], k = L.k(s, t, 5, 1.6); E.st.forEach(([f, n], i) => { const y = 7 - i * 1.32, on = i === k; if (i > k) return; g.rect(.2, y - .56, 9.6, 1.16, { fill: on ? 'purple' : 'panel', fa: on ? .13 : 1, c: on ? 'purple' : 'line', w: on ? 3 : 1.2, r: 10 }); g.text(.5, y + .3, n, { align: 'left', fs: 13, c: on ? 'purple' : 'mut', bold: 1, bg: false }); g.text(5, y - .18, show(f), { bold: 1, fs: 18, bg: false, max: 9.2 * g.ux }); }); if (k) { const ok = same(E.st[k][0], E.st[k - 1][0], E.v); g.text(5, .6, `真值表核对（${2 ** E.v.length} 行）：和上一行${ok ? '等价 ✓' : '不等价 ✗'}`, { c: ok ? 'green' : 'red', bold: 1, fs: 15 }); } }
      },
      {
        sec: 'C 归结', title: '归结规则：两个子句怎么合',
        g: { q: '子句 P ∨ Q 和 ¬P ∨ ¬Q 归结，能一次把 P、Q 都消掉，得到空子句吗？', o: ['能，P 和 Q 两对都互补，一起消掉', '不能，一步归结只能消掉一对互补文字', '不能归结，两对互补时规则失效'], a: 1, why: 'P=真、Q=假 时两个子句都成立，说明它们不矛盾，当然推不出空子句。每次归结只允许消去一对互补文字：消掉 P 那一对，剩下 Q ∨ ¬Q，恒真，没有信息。' },
        q: '用什么规则来找矛盾？',
        body: R`<b>归结</b>（resolution）：两个子句含有互补的文字 \(\ell\) 和 \(\lnot\ell\)，就可以合成一个新子句：\[\frac{\ell\lor A\qquad\lnot\ell\lor B}{A\lor B}\]<b>为什么可靠</b>：\(\ell\) 为真时，第二个子句要求 B 成立；为假时，第一个要求 A 成立；总之 \(A\lor B\) 成立。<br>两条规矩：<b>一次只消一对</b>；重复的文字合并（factoring）。<br>\(\ell\) 和 \(\lnot\ell\) 归结得到<b>空子句</b> \(\square\)，表示矛盾。`,
        bodyS: '甲说："要么下雨，要么有人洒水。"乙说："要么没下雨，要么街上有伞。"天到底下没下雨？不管下没下，<b>"有人洒水"和"街上有伞"至少有一个成立</b>。中间那个"下雨"被消掉了，这就是归结。<br>画面里红色的一对就是互相抵消的。切到第三个例子，注意剩下的是一句废话，不是矛盾。',
        one: '一对互补文字相消，剩下的用"或"连起来；一次只消一对。', next: '怎样用它证明一个结论？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [{ type: 'chips', k: 'e', label: '例子', opts: [['a', '普通'], ['b', '合并重复'], ['c', '两对互补']], val: 'a' }],
        draw(g, s, t) { const [a, b, x] = RES[s.locked ? 'c' : s.e], k = s.locked ? 0 : seg(t, .6, 1.4), k2 = s.locked ? 0 : seg(t, 1.6, 2.4), r = res(a, b, x), row = (c, cx, y, col, kill) => { const w = 1.15, tw = c.length * w + (c.length - 1) * .35, x0 = cx - tw / 2; c.forEach((l, i) => { const X = x0 + i * (w + .35), dead = l === kill; g.rect(X, y - .4, w, .8, { fill: dead && k > .5 ? 'red' : 'panel', fa: dead && k > .5 ? .25 : 1, c: dead && k > .5 ? 'red' : col, w: 3, r: 10 }); g.text(X + w / 2, y, lit(l), { bold: 1, fs: 19, bg: false }); if (dead) g.line(X + .08, y - .3, X + .08 + (w - .16) * k, y - .3 + .6 * k, { c: 'red', w: 4, a: k > 0 ? 1 : 0 }); if (i) g.text(X - .175, y, '∨', { bold: 1, fs: 17 }); }); if (!c.length) g.text(cx, y, '□', { fs: 34 }); }; row(a, 2.6, 6.3, 'blue', x); row(b, 7.6, 6.3, 'gold', neg(x)); g.text(2.6, 7.2, '子句一', { c: 'blue', bold: 1 }); g.text(7.6, 7.2, '子句二', { c: 'gold', bold: 1 }); if (s.locked) { g.text(5, 3, '？', { fs: 40, bold: 1, c: 'purple' }); return; } g.arrow(2.6, 5.6, 2.6 + 2 * k2, 5.6 - 1.7 * k2, { c: 'mut', w: 3, a: k2 > 0 ? 1 : 0 }); g.arrow(7.6, 5.6, 7.6 - 2.2 * k2, 5.6 - 1.7 * k2, { c: 'mut', w: 3, a: k2 > 0 ? 1 : 0 }); if (k2 > .9) { row(r, 5, 3.1, 'green'); g.text(5, 2.2, '归结式', { c: 'green', bold: 1 }); L.note(g, 5, 1.1, { a: '消去 D₂，剩下 L₁ ∨ L₃', b: '剩 Q ∨ Q，合并成一个 Q', c: 'Q ∨ ¬Q 恒真，没有用处，不是矛盾' }[s.e], { fs: 16, c: s.e === 'c' ? 'red' : 'green' }); } }
      },
      {
        sec: 'C 归结', title: '归结反驳：假设它错，闹出矛盾',
        q: '怎样用归结证明一个结论？',
        body: R`要证 \(KB\models\alpha\)，证明 \(KB\land\lnot\alpha\) 不可满足：<ol><li>把 KB 和 <b>\(\lnot\alpha\)</b> 都化成 CNF，列出子句</li><li>反复挑两个子句归结，新子句加进来</li><li>得到空子句 \(\square\) → 矛盾 → \(\alpha\) 被证明</li><li>再也产生不出新子句 → KB 不蕴含 \(\alpha\)</li></ol><b>归结对命题逻辑是反驳完备的</b>：子句集不可满足时，一定能归结出空子句（ground resolution theorem）。符号有限，子句种数也有限，所以一定停得下来。`,
        bodyS: '辩论里的归谬法："好，就算你说得对，3 号房没漏水。那么 2 号房潮说明 1 号或 3 号漏，1 号没漏，所以 3 号漏。可你刚说 3 号没漏！"<b>自相矛盾，所以你错了。</b><br>画面从上往下看：三条已知加上一条假设，两两相消，越来越短，最后什么都不剩。那个空方块就是"矛盾"。',
        one: '加上 ¬α，归结出空子句 □，就证明了 α。', next: '归结很强但可能很慢。知识都是"如果……那么"时，有没有更快的办法？',
        ex: { q: 'KB：D₂ ⇔ (L₁ ∨ L₃)，D₂，¬L₁。用归结证明 L₃。', s: ['CNF 子句：(1) ¬D₂∨L₁∨L₃　(2) ¬L₁∨D₂　(3) ¬L₃∨D₂　(4) D₂　(5) ¬L₁', '加入反设：(6) ¬L₃', '(1)+(4) 消 D₂ → (7) L₁∨L₃', '(7)+(5) 消 L₁ → (8) L₃', '(8)+(6) 消 L₃ → □'], a: '得到空子句，所以 KB ⊨ L₃。每一步都要写清用了哪两条、消了谁。' },
        mis: '忘了否定结论就开始归结——直接把 α 加进去，证明不了任何事。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) { const k = L.k(s, t, 4, 1.7), pos = [[1.5, 6.6], [4, 6.6], [6.2, 5], [8, 3.4], [2.75, 5], [4.4, 3.4], [6.2, 1.8]]; PF.forEach((q, i) => { if (i >= 4 && i > 3 + k) return; if (q.i != null) { [q.i, q.j].forEach(j => g.line(pos[j][0], pos[j][1] - .38, pos[i][0], pos[i][1] + .38, { c: i === 3 + k ? 'orange' : 'gray', w: i === 3 + k ? 3.5 : 2 })); } }); PF.forEach((q, i) => { if (i >= 4 && i > 3 + k) return; const nw = i === 3 + k && k, g0 = i === 3, w = Math.max(1.5, cl(q.c).length * .2 + .5); g.box(pos[i][0], pos[i][1], w, .76, cl(q.c), { fs: 17, c: !q.c.length ? 'red' : g0 ? 'red' : i < 4 ? 'blue' : 'purple', fill: !q.c.length ? 'red' : 'panel', fa: !q.c.length ? .18 : 1, w: nw ? 4 : 2.5 }); if (q.w) g.text(pos[i][0], pos[i][1] + .38, q.w, { dy: -12, fs: 12.5, c: g0 ? 'red' : 'mut', bold: g0 }); }); const c = PF[3 + k]; L.note(g, 5, .55, k ? `消去 ${lit(c.x).replace('¬', '')}：得到 ${cl(c.c)}` : '四个子句：三条已知，一条反设', { fs: 16, c: k === 3 ? 'red' : 'purple' }); }
      },
      {
        sec: 'D 链接', title: 'Horn 子句与前向链接',
        why: ['归结最坏要指数时间，大知识库等不起。', '很多实际规则是"几个条件 ⇒ 一个结论"，这种形式能在线性时间内推完。', '日常：凑齐三样材料就能开火做菜｜工业现场：设备联锁逻辑、专家系统的规则引擎'],
        q: '知识都是"如果……那么"时，有没有更快的办法？',
        body: R`<b>Horn 子句</b>：<b>最多一个</b>正文字的子句。恰好一个的叫<b>确定子句</b>（definite clause），可写成 \(P_1\land\dots\land P_k\Rightarrow Q\)；一个也没有的叫目标子句。<br><b>前向链接</b>（forward chaining）从事实出发：<ol><li>每条规则记一个计数器 = 还没满足的前提数</li><li>从待办清单取一个事实，含它的规则计数减 1</li><li>减到 0，结论放进待办清单</li></ol>用的规则是<b>假言推理</b>（Modus Ponens）。它可靠；对确定子句，凡是被蕴含的原子句都推得出；时间与 KB 大小成<b>线性</b>。`,
        bodyS: '厨房里一张张菜谱贴在墙上，每张写着"还缺几样"。每到一样食材，就在用到它的菜谱上减 1；<b>减到 0，这道菜就做好了</b>，它自己又成了别的菜的食材。<br>画面里从左往右点亮：电量足、传感器正常 → 能移动；加上地图 → 能导航；加上夹爪 → 能送货。方块里的数字就是"还缺几样"。',
        one: '事实到齐一个减一个，减到 0 就推出结论。', next: '如果只想问一件事，该怎么办？',
        ex: { q: '规则 R1：A∧B⇒M；R2：M∧K⇒N；R3：N∧G⇒Q；R4：Q∧A⇒M。事实 A、B、G、K。用前向链接判断 Q，列出计数器。', s: ['待办清单先进先出，初始 A、B、G、K。', '<table><tr><th>处理</th><th>R1</th><th>R2</th><th>R3</th><th>R4</th><th>推出</th><th>待办</th></tr>' + FC.map(f => `<tr><td>${f.p || '初始'}</td>${f.cnt.map(c => `<td>${c}</td>`).join('')}<td>${(f.f || []).join('、') || '—'}</td><td>${f.ag.join('、') || '空'}</td></tr>`).join('') + '</table>'], a: 'Q 成立。R4 形成了环，但每个符号只处理一次，不会打转。' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) { const k = L.k(s, t, FC.length, 1.4), f = FC[k], J = [[2.5, 4], [4.8, 4.75], [7.5, 3.45]]; HR.slice(0, 3).forEach(([pre, h], i) => { pre.forEach(p => g.edge(...HP[p], ...J[i], { r1: 24, r2: 13, arrow: false, w: f.inf.includes(p) ? 4 : 2, c: f.inf.includes(p) ? 'green' : 'gray' })); g.edge(...J[i], ...HP[h], { r1: 13, r2: 24, w: f.cnt[i] ? 2 : 4, c: f.cnt[i] ? 'gray' : 'green' }); g.rect(J[i][0] - .17, J[i][1] - .19, .34, .38, { fill: f.cnt[i] ? 'panel' : 'green', c: f.cnt[i] ? 'orange' : 'green', w: 2.5, r: 4 }); g.text(...J[i], String(f.cnt[i]), { bold: 1, bg: false, c: f.cnt[i] ? 'orange' : 'white', fs: 14 }); }); Object.keys(HP).forEach(p => { const on = f.inf.includes(p), w = f.ag.includes(p); g.node(...HP[p], p, { r: g.narrow ? 16 : 24, fs: g.narrow ? 14 : 17, fill: on ? 'green' : w ? 'sky' : 'panel', tc: on ? 'white' : 'ink', c: f.p === p ? 'orange' : on ? 'green' : w ? 'blue' : 'ink', w: f.p === p ? 5 : 2.5, sub: HN[p], sfs: 13 }); }); L.row(g, 2, 7.6, f.ag.map(a => ({ t: a, c: 'blue' })), { w: .75, h: .6, title: '待办清单' }); g.table(1.2, g.narrow ? 1.35 : 1.75, [g.narrow ? ['还缺', 'R1', 'R2', 'R3', 'R4'] : ['还缺几个前提', 'R1：A∧B⇒M', 'R2：M∧K⇒N', 'R3：N∧G⇒Q', 'R4：Q∧A⇒M'], ['计数器', ...f.cnt]], { cw: [1.6, 1.6, 1.6, 1.6, 1.6], rh: .5, head: 1, fs: 13, hl: (i, j) => i && j && !f.cnt[j - 1] ? 'green' : null }); g.text(5.8, 7.3, f.n, { align: 'left', bold: 1, c: 'orange', fs: 14.5, max: 4 * g.ux }); }
      },
      {
        sec: 'D 链接', title: '只问一件事时，以及逻辑的长短处',
        g: { q: '知识库有一万条规则，你只想知道一个具体问题的答案。哪种更合适？', o: ['前向链接，把所有结论都推出来再查', '后向链接，从问题倒着找需要的前提', '两者都要先把知识库展开一遍'], a: 1, why: '前向链接会推出一大堆和问题不相干的结论；后向链接只碰和问题有关的规则，常常远少于整个知识库。前向链接适合"新数据不断来，要随时更新所有结论"。' },
        q: '只想问一件事呢？',
        body: R`<b>后向链接</b>（backward chaining）从目标 q 倒着走：q 是事实就成立；否则找结论为 q 的规则，把它的前提逐个当成新目标。要记住<b>正在证的目标</b>，再遇到就放弃，避免打转。它是<b>目标驱动</b>，前向链接是<b>数据驱动</b>。<br><b>命题逻辑的长处</b>：语义精确，结论保证正确，可以否定、析取，知识和算法分开。<br><b>短处</b>：表达力弱，"每间房……"要逐间写；非真即假，说不出"多半"；一般情形推理是指数时间。`,
        bodyS: '前向像撒网，捞上来什么算什么；后向像<b>查案</b>：要证明他在现场，就要证明他有钥匙；要证明有钥匙，就去查登记簿……一路追问，直到落在事实上。<br>画面里从树顶的问题往下展开，绿色是已经落实的。它不会去管和 Q 无关的规则。<br>命题逻辑最大的麻烦是啰嗦：100 间房要写 100 遍同样的规则。',
        one: '前向：数据推结论；后向：问题追前提。', next: '100 间房写 100 遍？需要一种能说"每一间"的语言：一阶逻辑。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] }, knobs: [L.nav()],
        draw(g, s, t) { const k = s.locked ? 0 : L.k(s, t, BC.length, 1.5), seen = BC.slice(0, k + 1).map(b => b[0]), dn = v => !s.locked && BDONE[v] <= k; BE.forEach(([a, b]) => { const on = seen.includes(b); g.edge(...BT[a], ...BT[b], { r: 25, w: dn(b) ? 4 : 2, c: dn(b) ? 'green' : on ? 'orange' : 'line' }); }); Object.keys(BT).forEach(v => { const on = seen.includes(v); g.node(...BT[v], v, { r: 25, fs: 18, a: on ? 1 : .35, fill: dn(v) ? 'green' : on ? 'yellow' : 'panel', tc: dn(v) ? 'white' : 'ink', c: dn(v) ? 'green' : on ? 'orange' : 'gray', w: 3, sub: HN[v] + (HF.includes(v) ? '（事实）' : ''), sfs: 12.5 }); });[['Q', '全部都要：R3'], ['N', 'R2'], ['M', 'R1']].forEach(([v, l]) => { if (seen.includes(v) && !s.locked) g.text(BT[v][0], BT[v][1], l, { dx: 48, fs: 12.5, c: 'purple', bold: 1, align: 'left', dy: -4 }); }); L.note(g, 5, .5, s.locked ? '问：Q 成立吗？' : BC[k][1], { fs: 15, c: k === BC.length - 1 ? 'green' : 'orange' }); }
      }
    ],
    quiz: [
      { q: R`公式 \(P\Rightarrow Q\) 什么时候为假？`, o: ['P 假、Q 真', 'P、Q 都假', 'P 真、Q 假', 'P、Q 都真'], a: 2, e: '蕴含只在"前件真、后件假"时为假。前件为假时总是真。' },
      { q: R`要用归结证明 \(KB\models\alpha\)，第一步应该？`, o: [R`把 \(\lnot\alpha\) 加入 KB，全部化成 CNF`, R`把 \(\alpha\) 加入 KB，然后再全部化成 CNF`, '列出 KB 的真值表', '把 KB 的每个子句取反'], a: 0, e: R`归结是反驳法：证明 \(KB\land\lnot\alpha\) 不可满足，也就是导出空子句。` },
      { q: '下面哪个<b>不是</b> Horn 子句？', o: [R`\(\lnot P\lor\lnot Q\lor R\)`, R`\(P\lor Q\lor\lnot R\)`, R`\(\lnot P\lor\lnot Q\)`, R`\(P\)`], a: 1, e: R`Horn 子句最多一个正文字，\(P\lor Q\lor\lnot R\) 有两个。\(\lnot P\lor\lnot Q\) 没有正文字，是目标子句，也属于 Horn。` },
      { q: R`用可靠且完备的推理算法，既推不出 \(\alpha\)，也推不出 \(\lnot\alpha\)，说明什么？`, o: ['知识库自相矛盾', 'α 在现实里既不真也不假', 'α 在任何模型里都为假', '知识库给的信息还不够'], a: 3, e: '和 KB 相符的模型里，有的 α 真，有的 α 假。自相矛盾的 KB 反而什么都能推出。' },
      { q: R`\(\lnot(P\lor\lnot Q)\) 等价于？`, o: [R`\(\lnot P\lor Q\)`, R`\(\lnot P\land\lnot Q\)`, R`\(\lnot P\land Q\)`, R`\(P\land\lnot Q\)`], a: 2, e: R`德摩根：或变与，每项取反，\(\lnot\lnot Q=Q\)。` },
      { q: '一个推理算法"可靠"是什么意思？', o: ['凡是被蕴含的句子，它都能推得出', '凡是它推得出的，知识库都蕴含', '它总能在有限步内停下来给结果', '它花的时间和知识库大小成正比'], a: 1, e: '可靠：不乱说。完备：不漏说。两者是不同的性质。' }
    ],
    drills: [
      { q: R`把 \(P\Leftrightarrow(Q\land R)\) 化成 CNF，每步写一行。`, en: R`Convert \(P\Leftrightarrow(Q\land R)\) to CNF, writing one line per step.`, s: ['消 ⇔：(P ⇒ (Q∧R)) ∧ ((Q∧R) ⇒ P)', '消 ⇒：(¬P ∨ (Q∧R)) ∧ (¬(Q∧R) ∨ P)', '推 ¬：(¬P ∨ (Q∧R)) ∧ (¬Q ∨ ¬R ∨ P)', '分配：(¬P∨Q) ∧ (¬P∨R) ∧ (¬Q∨¬R∨P)'], a: '(¬P ∨ Q) ∧ (¬P ∨ R) ∧ (P ∨ ¬Q ∨ ¬R)，3 个子句。' },
      { q: '已知：P ∨ Q；P ⇒ R；Q ⇒ S；¬R。用归结证明 S。', en: R`Given: P ∨ Q; P ⇒ R; Q ⇒ S; ¬R. Prove S by resolution.`, s: ['子句：(1) P∨Q　(2) ¬P∨R　(3) ¬Q∨S　(4) ¬R　反设 (5) ¬S', '(2)+(4) 消 R → (6) ¬P', '(1)+(6) 消 P → (7) Q', '(3)+(7) 消 Q → (8) S', '(8)+(5) → □'], a: '导出空子句，S 得证。归结的次序可以不同，只要每一步写清楚。' },
      { q: '用真值表判断：KB = (A ∨ B) ∧ (¬A ∨ C) 是否蕴含 (a) B ∨ C，(b) C。', en: R`Use a truth table to decide whether KB = (A ∨ B) ∧ (¬A ∨ C) entails (a) B ∨ C, (b) C.`, s: ['列 8 行：', tt(['A', 'B', 'C'], [['KB', ['and', ['or', 'A', 'B'], ['or', ['not', 'A'], 'C']]], ['B∨C', ['or', 'B', 'C']]]), 'KB 为真的行：(1,1,1)、(1,0,1)、(0,1,1)、(0,1,0)'], a: '(a) 蕴含，4 行里 B∨C 都为真，这也正是归结规则。(b) 不蕴含，反例 A=0，B=1，C=0。' },
      { q: '规则：A∧B⇒C；C∧D⇒E；B∧E⇒F；F⇒D。事实：A、B、D。用前向链接（先进先出）判断 F，写出每步的计数器。再说明若没有事实 D 会怎样。', en: R`Rules: A∧B⇒C; C∧D⇒E; B∧E⇒F; F⇒D. Facts: A, B, D. Use forward chaining (first in, first out) to decide F, showing the counters at every step. Then explain what happens without the fact D.`, s: ['初始计数 2、2、2、1；待办 A、B、D', '处理 A：1、2、2、1。处理 B：0、2、1、1 → 推出 C，待办 D、C', '处理 D：0、1、1、1。处理 C：0、0、1、1 → 推出 E', '处理 E：0、0、0、1 → 推出 F。处理 F：目标成立'], a: 'F 成立，推出的次序 C、E、F。若没有 D：只能推出 C；E 缺 D，D 要靠 F，F 又要靠 E，绕成一圈，所以 D、E、F 都推不出。' }
    ],
    summary: [
      { t: '蕴含', d: 'KB 为真的世界里 α 都为真', f: R`M(KB)\subseteq M(\alpha)` },
      { t: '⇒ 的真假', d: '只有前真后假才是假', f: R`P\Rightarrow Q\equiv\lnot P\lor Q` },
      { t: 'CNF 四步', d: '消 ⇔，消 ⇒，推 ¬，分配' },
      { t: '归结', d: '一次消一对互补文字', f: R`\frac{\ell\lor A\quad\lnot\ell\lor B}{A\lor B}` },
      { t: '反驳证明', d: '加入 ¬α，导出空子句', f: R`KB\land\lnot\alpha\ \vdash\ \square` },
      { t: 'Horn 链接', d: '前向：数据驱动；后向：目标驱动；线性时间', f: R`P_1\land\dots\land P_k\Rightarrow Q` }
    ],
    read: [ { b: 'aima', s: '第 4 版第 7 章 7.1–7.5 节（第 3 版第 7 章）', t: '读命题逻辑的语义和定理证明' },
      { b: 'poole', s: '第 5 章', t: '免费网页版，读命题与推理' } ]
  });
})();
