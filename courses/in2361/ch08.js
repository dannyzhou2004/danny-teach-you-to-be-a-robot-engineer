/* IN2361 第 8 章：依存分析。词与词的关系 → 移进和两种连弧 → 分类器选动作 → 整图找最大树 → UAS/LAS */
(function () {
  const { range } = LA, L = LIB_in2361, chip = L.chip, tree = L.tree;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const W = ['ROOT', 'Bring', 'me', 'the', 'red', 'cup'];
  /* [支配词下标, 从属词下标, 关系名] */
  const GOLD = [[0, 1, 'root'], [1, 2, 'iobj'], [5, 3, 'det'], [5, 4, 'amod'], [1, 5, 'obj']];
  const ZH = { root: '根', iobj: '间接宾语', det: '限定', amod: '形容词修饰', obj: '宾语' };
  const SEQ = ['SH', 'SH', 'RA', 'SH', 'SH', 'SH', 'LA', 'LA', 'RA', 'RA'];
  const NAME = { SH: '移进', LA: '左弧', RA: '右弧' };
  /* 做一步动作，返回新状态和新弧；不合法返回 null */
  const act = (c, a) => {
    const st = c.st.slice(), arcs = c.arcs.slice();
    let buf = c.buf, arc = null;
    if (a === 'SH') { if (buf >= W.length) return null; st.push(buf); buf++; }
    else {
      if (st.length < 2) return null;
      const top = st[st.length - 1], sec = st[st.length - 2];
      if (a === 'LA') { if (sec === 0) return null; arc = [top, sec]; st.splice(st.length - 2, 1); }
      else { arc = [sec, top]; st.pop(); }
      arcs.push(arc);
    }
    return { st, buf, arcs, arc };
  };
  const START = () => ({ st: [0], buf: 1, arcs: [] });
  const run = k => SEQ.slice(0, k).reduce((c, a) => act(c, a), START());
  /* 画词和弧：arcs = [[头,尾,标签,颜色]] */
  const sentence = (g, words, arcs, y, o = {}) => {
    const n = words.length, step = 11.4 / n, x = i => .3 + step * (i + .5);
    words.forEach((w, i) => chip(g, x(i) - step / 2 + .08, y - .5, step - .16, w, { h: 1, fs: o.fs || 16, c: o.hl && o.hl[i] }));
    /* 同一个词上的几条弧：按另一端的位置左右错开 */
    const off = arcs.map(() => [0, 0]);
    words.forEach((w, i) => {
      const at = []; arcs.forEach(([h, d], k) => { if (h === i) at.push([k, 0, d]); if (d === i) at.push([k, 1, h]); });
      at.sort((p, q) => (p[2] < i) === (q[2] < i) ? q[2] - p[2] : p[2] - q[2]);
      at.forEach(([k, end], n) => { off[k][end] = (n - (at.length - 1) / 2) * Math.min(.36, step * .7 / at.length); });
    });
    const tags = [];
    arcs.forEach(([h, d, lab, c, up = 0], k) => {
      const x0 = x(h) + off[k][0], x1 = x(d) + off[k][1], lift = Math.min(o.max || 3.8, .5 + (Math.abs(h - d) - 1) * (o.lift || .9)) + up, top = y + .55 + lift;
      const pts = range(33, i => { const t = i / 32; return [x0 + (x1 - x0) * t, y + .55 + lift * Math.sin(Math.PI * t) ** .55]; });
      g.path(pts, { c: c || 'gold', w: 2.4 }); g.arrow(pts[30][0], pts[30][1], x1, y + .53, { c: c || 'gold', w: 2.4 });
      if (lab) tags.push([(x0 + x1) / 2, top + .25, lab, c || 'gold']);
    });
    tags.forEach(([tx, ty, lab, c]) => g.text(tx, ty, lab, { bold: 1, fs: o.lfs || 12, c }));
    return x;
  };
  const goldArcs = () => GOLD.map(([h, d, l]) => [h, d, l, 'gold']);
  const stackView = (g, c, o = {}) => {
    g.text(1, 3.6, '栈', { bold: 1, c: 'gold' }); c.st.forEach((i, k) => chip(g, 1.6 + k * 1.45, 3.1, 1.35, W[i], { h: 1, fs: 15, c: k >= c.st.length - 2 && !o.plain ? 'gold' : null }));
    g.text(1, 2.1, '缓冲', { bold: 1, c: 'teal' }); range(W.length - c.buf, k => chip(g, 1.6 + k * 1.45, 1.6, 1.35, W[c.buf + k], { h: 1, fs: 15, c: 'teal' }));
  };
  /* 整图打分：红(2)和杯子(3) 的头 */
  const SC = { '0-1': 10, '0-2': 2, '0-3': 3, '1-2': 4, '1-3': 8, '2-1': 1, '2-3': 9, '3-1': 2, '3-2': 11 };
  const M = ['ROOT', 'Bring', 'red', 'cup'];
  const NPc = ['NP', ['Det', 'the'], ['N', 'cup']];

  RCI.chapter(8, {
    title: '依存分析', en: 'Dependency Parsing',
    intro: {
      need: '第 6 章的树和第 7 章的两种读法。学完本章，机器人能直接读出"拿的是什么、给谁、什么颜色的"，不必先搭短语树。',
      goals: ['说出支配词和从属词，认出主语和宾语', '用移进、左弧、右弧手动分析一句话', '说出分类器怎样选动作', '在打分图里找出最大生成树', '计算 UAS 和 LAS']
    },
    steps: [
      {
        sec: 'A 关系', title: '谁修饰谁',
        g: { q: '短语 the red cup（那个红杯子）里，哪个词是"主角"，其余词都依靠它？', o: ['cup（杯子）', 'red（红色）', 'the（那个）'], a: 0, why: '去掉 the 和 red 仍是一个杯子；它们都在修饰 cup，cup 是支配词。' },
        why: ['机器人要知道动作作用在哪个词上。', '短语结构树没有直接写出词和词的关系。', '日常：一长串修饰语里，要抓住到底在说什么｜工业现场：零件清单要能看出谁属于谁'],
        q: '词和词之间有什么关系？',
        body: '<b>依存分析</b>（dependency parsing）给每个词指一个<b>支配词</b>（head，它依靠的那个词），这个词叫<b>从属词</b>（dependent）。箭头从支配词指向从属词，并带关系名。<br>常见关系：<b>主语</b>（做动作的）、<b>宾语</b>（被作用的东西）、<b>间接宾语</b>（给谁）。整句有一个虚拟的 ROOT。点词看它依靠谁。',
        bodyS: '每个词都要找一个"靠山"：形容词靠名词，名词靠动词。靠山之间连成一张树状关系图。',
        one: '每个词指向一个支配词，箭头带关系名。', next: '这和短语结构树有什么不同？',
        ex: { q: 'The robot lifts a box：robot、box 依靠谁，分别什么关系？', s: ['lifts → robot，主语', 'lifts → box，宾语'], a: '都依靠 lifts（箭头从 lifts 指出）' },
        scene: '2d', view: VIEW,
        drag: '点单词看靠山',
        knobs: [{ type: 'button', label: '全部显示', on(s) { s.sel = -1; } }],
        init(s) { s.sel = 5; },
        tap(g, s, [x, y]) { range(5, i => { const cx = .3 + 1.9 * (i + 1.5); if (Math.abs(x - cx) < .95 && Math.abs(y - 3.4) < .7) s.sel = i + 1; }); },
        draw(g, s) {
          if (s.locked) { sentence(g, W.slice(3), [], 3.4, { fs: 22 }); g.text(6, 7, '哪个词是主角？', { bold: 1, fs: 22 }); return; }
          const arcs = s.sel < 0 ? goldArcs() : goldArcs().filter(a => a[1] === s.sel);
          sentence(g, W, arcs, 3.4, { fs: 18, hl: W.map((w, i) => (i === s.sel ? 'gold' : null)) });
          if (s.sel > 0) { const a = GOLD.find(e => e[1] === s.sel); g.text(6, 1.5, `${W[s.sel]} ← ${W[a[0]]}：${ZH[a[2]]}`, { bold: 1, fs: 22, c: 'gold' }); }
          else g.text(6, 1.5, '箭头指向从属词', { c: 'mut', bold: 1 });
        }
      },
      {
        sec: 'A 关系', title: '一棵树的三个条件',
        why: ['算法要保证结果是合法的树。', '考试常问什么算依存树。', '日常：家谱里每个人只有一位直属上级｜工业现场：装配层级图不能绕圈'],
        q: '一组箭头怎样才算依存树？',
        body: '① 每个词（除 ROOT）<b>恰好一个</b>支配词。② 从 ROOT 能走到每个词。③ 没有环。<br>节点就是词本身，没有 NP、VP 节点；相比短语树，它更适合语序自由的语言，也能直接读出"谁对谁做了什么"。按钮切换两种画法看同一句。',
        bodyS: '每个人有且只有一个上司，往上追总能追到总经理，谁也不能当自己上司的上司。',
        one: '单一支配词、连通、无环。', next: '箭头会不会交叉？',
        ex: { q: '5 个词的句子，依存树有几条边（含 ROOT）？', s: ['每个词一条入边'], a: '5 条' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '画法', opts: [[0, '依存'], [1, '短语']], val: 0 }],
        draw(g, s) {
          if (s.m) { tree(g, ['VP', ['V', 'Bring'], ['NP', 'me'], ['NP', ['Det', 'the'], ['Adj', 'red'], ['N', 'cup']]], .8, 11.2, 8, 1.4, { fs: 16, wf: 16 }); g.text(6, .5, '短语树：多出 VP、NP 节点', { c: 'mut', bold: 1 }); return; }
          sentence(g, W, goldArcs(), 3, { fs: 18 }); g.text(6, 1.2, '依存树：节点只有词', { c: 'mut', bold: 1 });
        }
      },
      {
        sec: 'A 关系', title: '箭头能不能交叉',
        why: ['下面的移进算法只能画不交叉的树。', '认清限制才知道何时换方法。', '日常：画路线图时尽量不让线打结｜工业现场：布线图里交叉线要单独处理'],
        q: '什么是投射性？',
        body: '把词排成一行、弧都画在上方，如果<b>没有两条弧交叉</b>，这棵树叫<b>投射</b>（projective）的。英语多数句子如此。<br>插进来的从句会造成交叉：I saw a robot yesterday that was red（我昨天看见一个红色的机器人）里，robot → red（从句修饰 robot，通行标法以 red 为从句中心）跨过了 saw → yesterday。按钮切换看两句。',
        bodyS: '像插座线：正常接不会打结；有个修饰语隔得很远挂回去，线就交叉了。',
        one: '无交叉 = 投射；移进法只能处理投射树。', next: '怎样自动建这些箭头？',
        ex: { q: '弧 (1,4) 和 (2,6) 会交叉吗？', s: ['两端按 1<2<4<6 交错排列'], a: '会' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'c', label: '句子', opts: [[0, '无交叉'], [1, '有交叉']], val: 0 }],
        draw(g, s) {
          if (!s.c) { sentence(g, W, goldArcs(), 2.6, { fs: 18 }); g.text(6, 1, '弧两两嵌套或并排', { c: 'green', bold: 1 }); return; }
          const S = ['I', 'saw', 'a', 'robot', 'yesterday', 'that', 'was', 'red'];
          sentence(g, S, [[1, 0, '', 'gold'], [1, 3, '', 'gold'], [3, 2, '', 'gold'], [1, 4, '', 'red'], [3, 7, '', 'red'], [7, 5, '', 'gold'], [7, 6, '', 'gold']], 2.6, { fs: 15, lift: .5 });
          g.text(6, 1, '红色两条弧交叉', { c: 'red', bold: 1 });
        }
      },
      {
        sec: 'B 移进归约', title: '三个动作',
        why: ['不枚举所有树，一步步建。', '每个词至多进出一次，步数和词数成正比。', '日常：整理书桌时先拿起再决定归哪｜工业现场：传送带上逐件处理'],
        q: '怎样一步步把弧建出来？',
        body: '用一个<b>栈</b>（已读、待处理）和一个<b>缓冲区</b>（没读的词）。三种动作（arc-standard）：<br><b>移进</b> SHIFT：缓冲区第一个词入栈。<br><b>左弧</b> LEFT-ARC：栈顶支配次顶，次顶出栈。<br><b>右弧</b> RIGHT-ARC：次顶支配栈顶，栈顶出栈。<br>出栈的是从属词。自己按按钮试试。',
        bodyS: '手里有一摞牌（栈）和一叠未发的牌（缓冲区）。要么翻一张上来，要么让最上面两张确定一个从属关系。',
        one: '移进、左弧、右弧；出栈的是从属词。', next: '什么时候可以做右弧？',
        ex: { q: '栈 [ROOT, red, cup]，做 LEFT-ARC 后得到什么？', s: ['cup 支配 red，red 出栈'], a: '栈 [ROOT, cup]，弧 cup→red' },
        scene: '2d', view: VIEW,
        knobs: ['SH', 'LA', 'RA'].map(a => ({ type: 'button', label: `${NAME[a]} ${a}`, on(s) { const n = act(s.c, a); if (!n) { s.msg = '这一步现在不能做'; return; } s.c = n; s.msg = n.arc && !GOLD.some(e => e[0] === n.arc[0] && e[1] === n.arc[1]) ? '这条弧和正确树不一样' : ''; } })).concat([{ type: 'button', label: '重来', on(s) { s.c = START(); s.msg = ''; } }]),
        init(s) { s.c = START(); s.msg = ''; },
        draw(g, s) {
          sentence(g, W, s.c.arcs.map(([h, d]) => [h, d, '', GOLD.some(e => e[0] === h && e[1] === d) ? 'green' : 'red']), 5, { fs: 16, lift: .4, max: 2.4 });
          stackView(g, s.c);
          g.text(6, .6, s.msg || '金色是栈顶两个词', { bold: 1, c: s.msg ? 'red' : 'mut', fs: 16 });
        },
        info: s => `栈里 ${s.c.st.length} 个，缓冲区 ${W.length - s.c.buf} 个，已建 ${s.c.arcs.length} 条弧`
      },
      {
        sec: 'B 移进归约', title: '现在能做右弧吗',
        g: { q: '栈里是 [ROOT, Bring]，缓冲区还有 me、the、red、cup。现在就做右弧（ROOT → Bring），会怎样？', o: ['没有影响，后面的词照样能一个个挂到它上面', 'Bring 出栈，后面的词再也挂不到它上面', '这一步会自动变成左弧，箭头改从 Bring 指向 ROOT'], a: 1, why: '出栈的词不会再回来。必须等它的所有从属词都挂好，才能让它出栈。' },
        why: ['动作一旦做了就收不回来。', '这是移进归约法最容易错的地方。', '日常：交卷之后不能再改｜工业现场：胶固化以后拆不开'],
        q: '什么时候可以让一个词出栈？',
        body: '规则：让词 x 出栈（给它找到支配词）之前，<b>x 的所有从属词必须已经连好</b>。右弧尤其要当心：Bring 还缺宾语 cup 和间接宾语 me，这时把它交给 ROOT，cup 就没有机会了。画面对比现在做和最后做。',
        bodyS: '员工要先把手下都安排好才能离岗。走了就回不来。',
        one: '从属词没挂完的词不能出栈。', next: '按正确顺序从头走一遍。',
        ex: { q: '栈 [ROOT, see, robots]，缓冲区还有 in the lab（修饰 robots）。能马上右弧 see → robots 吗？', s: ['robots 还缺从属词 lab'], a: '不能' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '何时右弧', opts: [[0, '现在'], [1, '最后']], val: 1 }],
        draw(g, s) {
          if (s.locked) { stackView(g, { st: [0, 1], buf: 2 }); g.text(6, 7, '现在右弧会怎样？', { bold: 1, fs: 22 }); return; }
          const arcs = s.m ? goldArcs() : [[0, 1, 'root', 'red']];
          sentence(g, W, arcs, 3.2, { fs: 18 });
          g.text(6, 1.2, s.m ? '所有从属词连好了，再让 Bring 出栈' : 'me、cup 再也挂不到 Bring 上', { bold: 1, c: s.m ? 'green' : 'red', fs: 17, max: 11.4 * g.ux });
        }
      },
      {
        sec: 'B 移进归约', title: '从头走一遍',
        g: { q: '一句有 n 个词（不含 ROOT），用移进、左弧、右弧建完整棵树，一共要做几步？', o: ['n 步', 'n² 步', '2n 步'], a: 2, why: '每个词移进一次（n 步），又被一条弧移出栈一次（n 步），共 2n 步。' },
        why: ['考试常让写完整动作序列。', '要知道写到哪里算写完，心里才有数。', '日常：出门前对着清单一项项打钩｜工业现场：节拍估算要先知道总共几个动作'],
        q: '完整的动作序列长什么样？',
        body: '本例序列：SH SH <b>RA</b>（Bring→me） SH SH SH <b>LA</b>（cup→red） <b>LA</b>（cup→the） <b>RA</b>（Bring→cup） <b>RA</b>（ROOT→Bring），共 10 步。终点：栈里只剩 ROOT，缓冲区空。按"下一步"看每一步的栈和弧。',
        bodyS: '像记账：先按顺序拿起词，两个能定下关系就连线并收走一个，直到桌上只剩根。',
        one: 'n 个词要 2n 步，最后只剩 ROOT。', next: '机器怎么知道每步选哪个动作？',
        ex: { q: '句子 I see robots 的动作序列？', s: ['SH SH LA(see→I)', 'SH RA(see→robots) RA(ROOT→see)'], a: 'SH SH LA SH RA RA' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '下一步', on(s) { s.k = Math.min(SEQ.length, s.k + 1); } }, { type: 'button', label: '上一步', on(s) { s.k = Math.max(0, s.k - 1); } }],
        init(s) { s.k = 3; },
        draw(g, s) {
          if (s.locked) { stackView(g, START(), { plain: true }); g.text(6, 7, '建完整棵树要几步？', { bold: 1, fs: 22 }); return; }
          const c = run(s.k);
          sentence(g, W, c.arcs.map(([h, d]) => [h, d, '', 'green']), 5, { fs: 16, lift: .4, max: 2.4 });
          stackView(g, c);
          g.text(6, .6, s.k ? `第 ${s.k} 步：${NAME[SEQ[s.k - 1]]}` : '开始', { bold: 1, fs: 18, c: 'gold' });
        },
        info: s => `${s.k} / ${SEQ.length} 步：${SEQ.slice(0, s.k).join(' ') || '（空）'}`
      },
      {
        sec: 'C 选动作', title: '分类器来选动作',
        why: ['自动分析时没有标准答案告诉你。', '把当前状态变成特征，用分类器打分。', '日常：看到某种局面就知道下一步怎么走棋｜工业现场：按传感器状态选下一步指令'],
        q: '机器怎样决定每一步的动作？',
        body: '把当前状态（栈顶、次顶、缓冲区头等）写成<b>特征</b>，分类器给 SH、LA、RA 各打一个分，挑最高的。训练数据来自标好的树：可以推出每个状态下的正确动作（<b>神谕</b>，oracle）。<br>画面是极简线性打分：改特征看总分。合法性另外检查。',
        bodyS: '每个局面像一张体检单，分类器看指标，决定下一步最该做什么。',
        one: '状态 → 特征 → 分类器打分 → 选动作。', next: '每步贪心，会有什么毛病？',
        ex: { q: '分数 SH=1、LA=3、RA=2，选哪个？', s: ['取最大'], a: 'LA' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'p', label: '次顶词性', opts: [['A', '形容词'], ['V', '动词']], val: 'A' }, { type: 'chips', k: 'b', label: '缓冲区', opts: [[0, '空'], [1, '还有词']], val: 0 }],
        draw(g, s) {
          const R = s.p === 'A' ? [0, 3, 0] : [1, 0, 2], B = s.b ? [2, 0, 0] : [-5, 0, 0], T = R.map((v, i) => v + B[i]), best = T.indexOf(Math.max(...T));
          g.text(6, 8.3, '总分 = 次顶词性的分 + 缓冲区的分', { bold: 1, fs: 16, max: 11.4 * g.ux });
          ['SH', 'LA', 'RA'].forEach((a, i) => { const x = .8 + i * 3.6; chip(g, x, 6, 3.2, `${NAME[a]} ${a}`, { h: 1.1, fs: 18, c: i === best ? 'green' : null }); g.text(x + 1.6, 5, `${R[i]} + ${B[i]}`.replace(/-/g, '−'), { c: 'mut', fs: 16 }); chip(g, x, 3, 3.2, String(T[i]).replace('-', '−'), { h: 1.4, fs: 28, c: i === best ? 'green' : null }); });
          g.text(6, 1.4, `选 ${NAME[['SH', 'LA', 'RA'][best]]}`, { bold: 1, fs: 24, c: 'green' });
        },
        info: () => '分数越大越优先；不合法的动作直接排除'
      },
      {
        sec: 'D 整图与评分', title: '贪心之外：整张图找树',
        g: { q: '让每个词独立挑分数最高的支配词（Bring 选 ROOT，red 选 cup，cup 选 red）。结果有什么问题？', o: ['总分太低，离最好的那棵树还差着很大一截', 'red 和 cup 互为支配词，成了环', 'ROOT 下面一个从属词都没分到，整棵树是空的'], a: 1, why: 'red 指向 cup、cup 又指向 red，构成一个环，不是树。' },
        why: ['贪心的每一步无法反悔。', '每个词只顾自己挑，整体未必还是一棵树。', '日常：每个人只挑自己最顺手的活｜工业现场：各段管线分别最短，拼起来未必能用'],
        q: '怎样找总分最高的依存树？',
        body: '<b>基于图的依存分析</b>：给每条可能的弧 \\(h\\to d\\) 一个分，树的分是弧分之和，目标是<b>最大生成树</b>（maximum spanning tree）。直接让每个词取最高入边，可能成环。<br>画面列出分数，选 red 和 cup 各自的支配词看总分。Bring 固定由 ROOT 支配。',
        bodyS: '每个词投票选上司，可能两个人互选对方。要拆开这个环，同时让总分最高。',
        one: '弧打分，找最大生成树；直接取最高可能成环。', next: '成了环怎么拆？',
        ex: { q: '弧分 ROOT→a 5、a→b 10、b→a 9、ROOT→b 4。最好的树？', s: ['ROOT→a→b：15', 'ROOT→b→a：13'], a: 'ROOT→a→b，15 分' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'r', label: 'red 的支配词', opts: [[0, 'ROOT'], [1, 'Bring'], [3, 'cup']], val: 3 }, { type: 'chips', k: 'c', label: 'cup 的支配词', opts: [[0, 'ROOT'], [1, 'Bring'], [2, 'red']], val: 2 }],
        draw(g, s) {
          const heads = { 1: 0, 2: s.r, 3: s.c }, total = SC['0-1'] + SC[`${s.r}-2`] + SC[`${s.c}-3`], cycle = s.r === 3 && s.c === 2;
          const arcs = [[0, 1, String(SC['0-1']), 'gold'], [s.r, 2, String(SC[`${s.r}-2`]), cycle && !s.locked ? 'red' : 'gold'], [s.c, 3, String(SC[`${s.c}-3`]), cycle && !s.locked ? 'red' : 'gold', cycle ? 1.1 : 0]];
          sentence(g, M, arcs, 4, { fs: 20, lift: .9, lfs: 15 });
          g.text(6, 2.4, `分数表：ROOT→red ${SC['0-2']}　ROOT→cup ${SC['0-3']}　Bring→red ${SC['1-2']}　Bring→cup ${SC['1-3']}`, { fs: 12, c: 'mut', max: 11.8 * g.ux });
          g.text(6, 1.8, `cup→red ${SC['3-2']}　red→cup ${SC['2-3']}`, { fs: 12, c: 'mut' });
          if (!s.locked) g.text(6, .7, cycle ? `总分 ${total}，但成环，不是树` : `总分 ${total}，是一棵树`, { bold: 1, fs: 20, c: cycle ? 'red' : 'green' });
        }
      },
      {
        sec: 'D 整图与评分', title: '拆环挑损失最小的',
        why: ['考试常考小图上的拆环。', '这就是最大生成树算法的核心一步。', '日常：团队里两人互为上级时，让代价小的那位换上级｜工业现场：去掉一段回路时选损失最小的'],
        q: '环怎样拆开？',
        body: 'Chu-Liu/Edmonds 思路：环里每个词改选一个<b>环外</b>支配词，损失 = 原分 − 新分。选损失最小的那一处拆。<br>本例：拆 red（改为 Bring→red 4），损失 11−4=7；拆 cup（改为 Bring→cup 8），损失 9−8=1。选后者，总分 10+11+9−1=<b>29</b>。更大的图要把环缩成点后递归。',
        bodyS: '环里必须有一个人换上司。谁换了损失最小就让谁换。',
        one: '环内每点算损失，拆损失最小的一条。', next: '分析结果怎么打分？',
        ex: { q: '环中 x 的原分 7、环外最好 3；y 原分 6、环外最好 5。拆哪个？', s: ['x 损失 4，y 损失 1'], a: '拆 y' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'b', label: '拆谁', opts: [[0, '不拆'], [1, 'red'], [2, 'cup']], val: 0 }],
        draw(g, s) {
          const r = s.b === 1 ? 1 : 3, c = s.b === 2 ? 1 : 2, total = SC['0-1'] + SC[`${r}-2`] + SC[`${c}-3`];
          sentence(g, M, [[0, 1, '10', 'gold'], [r, 2, String(SC[`${r}-2`]), s.b ? 'gold' : 'red'], [c, 3, String(SC[`${c}-3`]), s.b ? 'gold' : 'red', s.b ? 0 : 1.1]], 4, { fs: 20, lift: .9, lfs: 15 });
          g.text(6, 1.6, s.b === 0 ? 'red ⇄ cup 成环' : s.b === 1 ? '损失 11 − 4 = 7，总分 23' : '损失 9 − 8 = 1，总分 29', { bold: 1, fs: 22, c: s.b === 2 ? 'green' : s.b === 1 ? 'gold' : 'red' });
        },
        info: s => (s.b ? '拆后是一棵树' : '先选一个词改挂到环外')
      },
      {
        sec: 'D 整图与评分', title: '头对了，名字对不对',
        g: { q: '某个词的支配词指对了，但关系名标错了（宾语标成主语）。下面哪种记法对？', o: ['只看头算对，连关系名一起看算错', '两种分都算对，关系名不重要', '两种分都算错，标错就全错'], a: 0, why: '无标记分只看支配词；有标记分要求支配词和关系名都对。' },
        why: ['一棵依存树可能一部分对、一部分错。', '考试常让算分数，得先说清怎么记。', '日常：快递单上有几项填对、几项填错｜工业现场：验收时一项项核对'],
        q: '依存分析怎么打分？',
        body: '<b>UAS</b>（unlabeled attachment score，无标记依存正确率）：支配词正确的词占比。<br><b>LAS</b>（labeled attachment score）：支配词<b>和</b>关系名都正确的词占比。两者分母都是词数（本例 5 个）。LAS 不会超过 UAS。拖错头和错名的个数。',
        bodyS: '一个看"挂得对不对"，另一个看"挂得对且名字也叫对了"。',
        one: 'UAS 只看头，LAS 头和关系名都要对。', next: '回到机器人：两种挂法怎么选？',
        ex: { q: '10 个词里 8 个头对，其中 7 个关系名也对。UAS、LAS？', s: ['8/10，7/10'], a: '0.8，0.7' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'h', label: '头错的词数', min: 0, max: 5, step: 1, val: 0 }, { k: 'l', label: '仅关系名错的词数', min: 0, max: 5, step: 1, val: 1 }],
        draw(g, s) {
          const h = s.h, l = Math.min(s.l, 5 - h);
          g.text(6, 8.3, '5 个词', { bold: 1, fs: 18 });
          range(5, i => { const bad = i < h ? 'red' : i < h + l ? 'gold' : 'green'; chip(g, .6 + i * 2.2, 6, 2, W[i + 1], { h: 1.1, fs: 18, c: s.locked ? null : bad }); });
          if (s.locked) { g.text(6, 3.5, '头对、名字错，怎么记？', { bold: 1, fs: 20 }); return; }
          g.text(6, 4.9, '绿：全对　金：名字错　红：头错', { c: 'mut', fs: 14, max: 11.4 * g.ux });
          g.text(6, 3.2, `UAS = ${5 - h}/5`, { bold: 1, fs: 26 }); g.text(6, 1.6, `LAS = ${5 - h - l}/5`, { bold: 1, fs: 26, c: 'gold' });
        }
      },
      {
        sec: 'D 整图与评分', title: '带把手的箱子还是用把手搬',
        why: ['第 7 章的歧义在依存里就是 handles 挂到谁上。', '机器人据此决定动作。', '日常："带把手的箱子"和"用把手搬箱子"｜工业现场：说明书里"带垫圈的螺栓"与"用垫圈固定螺栓"'],
        q: '依存树怎样表达两种读法？',
        body: '短语树里是 PP 挂在 NP 还是 VP；依存树里是 <b>handles 的支配词是 box 还是 move</b>。一条弧的差别，动作就不同：前者搬那个带把手的箱子，后者用把手去搬箱子。所以后续模块只要读这条弧。<br><br>弧上的缩写：obj 宾语，det 限定词，case 介词，nmod 名词的修饰语，obl 动词的补充说明。',
        bodyS: '两种理解只差一根线：线接到"箱子"还是接到"搬"上。',
        one: '歧义在依存树里就是一条弧的归属。', next: '树认出结构了。词的意思本身又怎样表示？',
        ex: { q: 'see the man with a telescope 两种依存差在哪？', s: ['telescope 挂在 see 上：用望远镜看', '挂在 man 上：带望远镜的人'], a: '支配词是 see 还是 man' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'h', label: 'handles 挂在', opts: [[0, 'box'], [1, 'move']], val: 0 }],
        draw(g, s) {
          const S = ['move', 'the', 'box', 'with', 'handles'];
          sentence(g, S, [[0, 2, 'obj', 'gold'], [2, 1, 'det', 'gray'], [4, 3, 'case', 'gray'], [s.h ? 0 : 2, 4, s.h ? 'obl' : 'nmod', 'purple']], 2.8, { fs: 20, lift: .75 });
          g.text(6, 1.2, s.h ? '机器人：抓着把手搬箱子' : '机器人：搬那个带把手的箱子', { bold: 1, fs: 20, c: 'purple', max: 11.4 * g.ux });
        }
      }
    ],
    quiz: [
      { q: '依存树里箭头从哪指向哪？', o: ['从从属词指向支配词', '从支配词指向从属词', '从左边词指向右边词', '从长词指向短词'], a: 1, e: '本课和通行画法：头指向它的从属词。' },
      { q: '下面哪项<b>不是</b>依存树的要求？', o: ['每个词恰好一个支配词', '从 ROOT 能到达每个词', '所有弧只能向右指', '图里不能出现环'], a: 2, e: '弧可以向左，比如 cup → the。' },
      { q: '左弧（LEFT-ARC）执行后哪个词出栈？', o: ['栈顶的那个词', '缓冲区第一个词', '两个词一起出栈', '栈里次顶的词'], a: 3, e: '栈顶支配次顶，次顶是从属词。' },
      { q: '一句 6 个词的话，移进归约需要几步？', o: ['12 步', '6 步', '18 步', '36 步'], a: 0, e: '2n 步。' },
      { q: '基于转移的贪心分析有什么主要弱点？', o: ['步数随词数指数增长', '早期选错动作后无法撤回', '只能处理单词很短的语言', '需要先画出短语结构树'], a: 1, e: '出栈的词不会回来。' },
      { q: 'LAS 比 UAS 多要求什么？', o: ['句子长度相同', '关系名称正确', '支配词距离更近', '分析速度更快'], a: 1, e: '有标记分要求关系名也对。' }
    ],
    drills: [
      {
        q: '写出 the dog barks 的动作序列（the ← dog 限定，dog ← barks 主语，ROOT → barks）。', en: 'Give the transition sequence for "the dog barks" (the is the det of dog, dog is the subject of barks, barks is the root).',
        s: ['SH the，SH dog → LA(dog→the)', 'SH barks → LA(barks→dog)', 'RA(ROOT→barks)', '共 6 步 = 2×3'], a: 'SH SH LA SH LA RA'
      },
      {
        q: '8 个词，支配词指对 6 个，其中 5 个关系名也对。求 UAS 和 LAS。', en: 'For 8 words, 6 heads are correct and 5 of those also have the correct label. Compute UAS and LAS.',
        s: ['UAS = 6/8', 'LAS = 5/8'], a: '0.75 和 0.625'
      },
      {
        q: '弧分：ROOT→x 8、ROOT→y 6、x→y 12、y→x 11。找最大生成树。', en: 'Arc scores: ROOT→x 8, ROOT→y 6, x→y 12, y→x 11. Find the maximum spanning tree.',
        s: ['取最高入边：x 选 y(11)，y 选 x(12)，成环', '拆 x：8，损失 3；拆 y：6，损失 6', '拆 x：ROOT→x→y = 8+12 = 20'], a: 'ROOT→x→y，总分 20'
      },
      {
        q: '某状态下分类器权重：特征甲给 (SH 1, LA 2, RA 0)，特征乙给 (SH 0, LA −1, RA 3)。两个特征都开时选哪个动作？', en: 'Feature A contributes (SH 1, LA 2, RA 0) and feature B contributes (SH 0, LA −1, RA 3). Which action wins when both are active?',
        s: ['相加：SH 1、LA 1、RA 3'], a: 'RIGHT-ARC（3 分）'
      }
    ],
    summary: [
      { t: '依存树', d: '每词一个支配词，从 ROOT 连通无环。' },
      { t: '投射', d: '弧不交叉；移进归约只建投射树。' },
      { t: '转移法', d: '移进、左弧、右弧，分类器选动作，2n 步。' },
      { t: '图方法', d: '弧打分，找最大生成树，环要拆。' },
      { t: '评分', d: 'UAS 看头，LAS 看头和关系名。' }
    ],
    read: [
      { b: 'jm', s: '第 20 章 Dependency Parsing', t: '关系、转移法、图方法和评价' }
    ]
  });
})();
