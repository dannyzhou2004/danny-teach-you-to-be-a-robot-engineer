/* IN2361 第 6 章：形式文法。短语 → 重写规则和树 → 一句两种读法 → 数树、正则与范式 */
(function () {
  const { range } = LA, L = LIB_in2361, chip = L.chip;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const CAT = L.CAT, layout = L.layout, tree = L.tree;
  const NPw = w => ['NP', w];
  const PPof = (p, np) => ['PP', ['P', p], np];
  const TOOL = ['VP', ['VP', ['V', 'pick up'], ['NP', NPw('the cup'), PPof('on', NPw('the shelf'))]], PPof('with', NPw('the gripper'))];
  const SHELF = ['VP', ['V', 'pick up'], ['NP', NPw('the cup'), PPof('on', ['NP', NPw('the shelf'), PPof('with', NPw('the gripper'))])]];
  const SIMPLE = ['S', ['VP', ['V', 'bring'], ['NP', ['Det', 'the'], ['N', 'cup']]]];
  const CAT_N = [1, 2, 5, 14, 42];

  RCI.chapter(6, {
    title: '形式文法', en: 'Formal Grammars',
    intro: {
      need: '第 4 章的词性。学完本章，机器人能看出"把架子上的杯子用夹爪拿起来"有两种读法，知道该问一句还是该挑一种。',
      goals: ['说出名词短语、动词短语、介词短语', '按上下文无关文法写出推导并画树', '数出一句话有几棵句法树', '区分正则和上下文无关能做什么', '把几条规则化成乔姆斯基范式']
    },
    steps: [
      {
        sec: 'A 成分', title: '词不是排成一条线',
        g: { q: 'Put the red cup on the table（把红杯子放到桌上）。哪一段能整个换成 it（它）而句子仍通顺？', o: ['cup on the（杯子在那）', 'the red cup（红杯子）', 'Put the red（放这红的）'], a: 1, why: 'the red cup 是一个整体，换成 it 得到 Put it on the table。' },
        why: ['机器人要知道哪几个词合起来指一个东西。', '这种"打包"结构是句法分析要找的对象。', '日常：读长句子时先分组｜工业现场：图纸把零件分成组件'],
        q: '怎样知道哪几个词是一组？',
        body: '一段能整体替换、移动的词叫一个<b>成分</b>（constituent）。把句子层层分组就得到树状结构。<br>常用检验：能用一个代词替换吗？能整段挪到别处吗？<br>画面切换要替换的段，看换完是否通顺。',
        bodyS: '像收拾行李：零碎东西装进小袋，小袋装进大箱。词先打包成小组，小组再打包成更大的组。',
        one: '能整体替换或移动的一段是一个成分。', next: '成分有哪几种常见类型？',
        ex: { q: 'I saw the small robot yesterday 中，哪段能换成 it？', s: ['the small robot 能换：I saw it yesterday'], a: 'the small robot' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'p', label: '换掉哪段', opts: [[0, 'the red cup'], [1, 'cup on'], [2, 'on the table']], val: 1 }],
        draw(g, s) {
          const S = ['Put', 'the', 'red', 'cup', 'on', 'the', 'table'], R = [[1, 3, 'it'], [3, 4, 'it'], [4, 6, 'there']][s.p];
          const hl = S.map((w, i) => (i >= R[0] && i <= R[1] ? 'gold' : null));
          S.forEach((w, i) => chip(g, .15 + i * 1.68, 6, 1.58, w, { h: 1.1, fs: 17, c: hl[i] }));
          if (s.locked) { g.text(6, 3, '哪一段能整个换掉？', { bold: 1, fs: 22 }); return; }
          const out = S.slice(0, R[0]).concat(R[2], S.slice(R[1] + 1)).join(' ');
          g.arrow(6, 5.6, 6, 4.4, { c: 'mut' }); g.text(6, 3.4, out, { bold: 1, fs: 24, c: s.p === 1 ? 'red' : 'green', max: 11.4 * g.ux });
          g.text(6, 1.9, s.p === 1 ? '读不通：cup on 不是一个成分' : '读得通：换掉的是一个成分', { bold: 1, c: s.p === 1 ? 'red' : 'green' });
        }
      },
      {
        sec: 'A 成分', title: '四种常见的包',
        why: ['后面的规则都用这些类别名。', '考试要求认出并标注。', '日常：文件夹按内容贴标签｜工业现场：装配体分为主件和附件'],
        q: '英语里常见的短语有哪些？',
        body: '<b>名词短语</b>（noun phrase，<b>NP</b>）：the red cup，以名词为核心。<br><b>动词短语</b>（verb phrase，<b>VP</b>）：bring the cup，以动词为核心。<br><b>介词短语</b>（prepositional phrase，<b>PP</b>）：on the table，介词 + 名词短语。<br>整句记作 <b>S</b>（sentence）。决定短语类型的那个核心词叫<b>中心词</b>。点按钮看句中的短语。',
        bodyS: '每个包按最重要的那样东西命名：装的主角是名词，就叫名词短语。',
        one: 'NP、VP、PP、S：按中心词命名。', next: '怎么把"包里有什么"写成规则？',
        ex: { q: 'the box on the shelf 是什么短语？里面还套着什么？', s: ['中心词 box → NP', '里面有 PP：on the shelf', 'PP 里又有 NP：the shelf'], a: 'NP，内含 PP，PP 内含 NP' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '看哪种', opts: [['NP', 'NP'], ['VP', 'VP'], ['PP', 'PP']], val: 'NP' }],
        draw(g, s) {
          const S = ['bring', 'the', 'cup', 'on', 'the', 'table'], R = { NP: [[1, 2], [4, 5], [1, 5]], VP: [[0, 5]], PP: [[3, 5]] }[s.k];
          S.forEach((w, i) => chip(g, .3 + i * 1.9, 6.6, 1.8, w, { h: 1.1, fs: 18 }));
          R.forEach(([a, b], n) => { const x0 = .3 + a * 1.9, x1 = .3 + b * 1.9 + 1.8, y = 5.9 - n * 1.1; g.rect(x0, y - .35, x1 - x0, .7, { fill: CAT[s.k], fa: .25, c: CAT[s.k] }); g.text((x0 + x1) / 2, y, s.k, { bold: 1, fs: 16 }); });
          g.text(6, 1.6, `${s.k}：这句里找到 ${R.length} 个`, { bold: 1, fs: 20 });
        }
      },
      {
        sec: 'B 规则和树', title: '一条规则改写一次',
        why: ['规则把"包里有什么"写得精确，电脑能执行。', '考试会让你写推导。', '日常：菜谱里"酱汁 = 油 + 醋 + 盐"｜工业现场：BOM 表一层层展开'],
        q: '怎样用规则生成一个句子？',
        body: '<b>上下文无关文法</b>（context-free grammar，<b>CFG</b>）由四样组成：<b>非终结符</b>（S、NP 等类别）、<b>终结符</b>（词）、<b>产生式规则</b> \\(A\\to\\beta\\)、起始符 S。"上下文无关"是说改写 A 时不看它左右是什么。<br>从 S 出发反复套规则，直到全是词，这串过程叫<b>推导</b>。每次都改写最左边那个非终结符，叫<b>最左推导</b>。本例规则：S→VP，VP→V NP，NP→Det N，V→bring，Det→the，N→cup。按"改写一步"。',
        bodyS: '像套娃拆开：拿到 S，按说明换成里面的东西，直到全部换成真正的词。',
        one: '从 S 反复改写到全是词，就是推导。', next: '同一个推导过程能画成图吗？',
        ex: { q: '规则 S→NP VP，NP→robots，VP→V NP，V→lift，NP→boxes。写最左推导。', s: ['S ⇒ NP VP ⇒ robots VP', '⇒ robots V NP', '⇒ robots lift NP ⇒ robots lift boxes'], a: '5 次改写' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '改写一步', on(s) { s.k = Math.min(6, s.k + 1); } }, { type: 'button', label: '重来', on(s) { s.k = 0; } }],
        init(s) { s.k = 2; },
        draw(g, s) {
          const D = [['S', ''], ['VP', 'S → VP'], ['V NP', 'VP → V NP'], ['bring NP', 'V → bring'], ['bring Det N', 'NP → Det N'], ['bring the N', 'Det → the'], ['bring the cup', 'N → cup']];
          g.text(6, 8.2, `第 ${s.k} 步`, { bold: 1, c: 'mut' });
          D.slice(0, s.k + 1).forEach(([str, rule], i) => { const y = 7.3 - i * 1.05; g.text(4.2, y, str, { bold: 1, fs: i === s.k ? 22 : 16, c: i === s.k ? 'gold' : 'ink' }); if (rule) g.text(9.4, y, rule, { fs: 14, c: 'mut' }); });
        },
        info: s => `已改写 ${s.k} 次（共 6 次）`
      },
      {
        sec: 'B 规则和树', title: '推导画成一棵树',
        why: ['树一眼看出谁包着谁。', '同一棵树可以对应几种改写顺序。', '日常：家谱图｜工业现场：装配树'],
        q: '推导和树是什么关系？',
        body: '每用一条规则 \\(A\\to B\\,C\\)，就在节点 A 下面长出子节点 B、C。叶子是词。这就是<b>句法树</b>（parse tree）。<br>先改写哪个符号（最左先还是最右先）不影响树的形状，树只记"谁分成了谁"。点任一节点看它用了哪条规则。',
        bodyS: '树就是推导的照片：不管先拆哪个盒子，最后拆出来的层次一样。',
        one: '树记录层次，改写顺序不同树仍相同。', next: '有限几条规则能生成多少句子？',
        ex: { q: '上面这棵树有几个非终结符节点？', s: ['S、VP、V、NP、Det、N'], a: '6 个' },
        scene: '2d', view: VIEW,
        drag: '点节点看规则',
        knobs: [{ type: 'button', label: '清除', on(s) { s.n = -1; } }],
        init(s) { s.n = 1; },
        tap(g, s, [x, y]) { layout(SIMPLE, 2, 10, 8, 1.2).forEach((n, i) => { if (Math.abs(x - n.x) < .7 && Math.abs(y - n.y) < .5) s.n = i; }); },
        draw(g, s) {
          const it = layout(SIMPLE, 2, 10, 8, 1.2), sel = it[s.n];
          tree(g, SIMPLE, 2, 10, 8, 1.2, { fs: 18, wf: 18, hl: (n, i) => sel && (i === s.n || sel.kids.some(c => c.x === it[i].x && c.y === it[i].y)) });
          if (sel) g.text(6, .35, `${sel.lab} → ${sel.word || sel.kids.map(k => k.lab).join(' ')}`, { bold: 1, fs: 18, c: 'green' });
        },
        info: s => (s.n < 0 ? '点一个节点' : '绿色是选中的节点和它的子节点')
      },
      {
        sec: 'B 规则和树', title: '一条规则套自己',
        g: { q: '只有有限几条规则，其中有 NP → NP PP（名词短语后面还能接介词短语）。这套文法能生成多少个不同的句子？', o: ['最多十几个', '等于规则条数', '无穷多个'], a: 2, why: 'NP 可以一层层加 PP，每多一层就是一个新句子。' },
        why: ['语言里同一种结构常常一层套一层。', '要弄清几条规则能管多大范围。', '日常：俄罗斯套娃｜工业现场：子装配里还有子装配'],
        q: '递归规则带来什么？',
        body: '<b>递归</b>：规则右边又出现左边的符号。NP → NP PP 可反复套用：the cup on the box on the table on …<br>有限条规则因此能生成无穷多句子。拖动 PP 的层数看句子变长。',
        bodyS: '"盒子里的盒子里的盒子"可以一直说下去。一条规则允许自己套自己，句子就没有上限。',
        one: '递归让有限规则生成无限句子。', next: '套得多了，会不会同一句有两种拆法？',
        ex: { q: 'the cup 后面接 2 个 PP，一共用几次 NP → NP PP（左递归接法）？', s: ['每接一个 PP 用一次'], a: '2 次' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: 'PP 层数', min: 0, max: 4, step: 1, val: 1 }],
        draw(g, s) {
          const P = ['on the box', 'by the door', 'in the lab', 'at the back'];
          g.text(6, 8.2, `叠了 ${s.n} 层 PP`, { bold: 1, fs: 18 });
          chip(g, 3.5, 6.2, 5, 'bring the cup', { h: 1, fs: 18, c: 'gold' });
          range(s.n, i => chip(g, 3.5, 4.9 - i * 1.15, 5, P[i], { h: 1, fs: 18, c: 'purple' }));
          if (s.locked) g.text(6, 1, '能生成多少个句子？', { bold: 1, fs: 22 });
        }
      },
      {
        sec: 'C 歧义', title: '夹爪是工具，还是在架子上？',
        g: { q: '指令：pick up the cup on the shelf with the gripper。下面哪种说法对？', o: ['只有一种意思，机器人照做', '有两种以上读法，动作可能不同', '这句话不合语法，需要重说'], a: 1, why: 'with the gripper 可以说明"用什么拿"，也可以说明"哪个架子"。' },
        why: ['指令含糊时机器人会做错事。', '执行之前要先弄清一句话到底在说什么。', '日常：朋友说"帮我看看那个拿伞的人"，你得先问清楚｜工业现场：操作单写得不清楚会出事故'],
        q: '一句话怎么会有两棵树？',
        body: '同一串词能套出不同的树，就是<b>结构歧义</b>（structural ambiguity）。这里 PP "with the gripper" 可以挂在<b>动词短语</b>上（用夹爪去拿），也可以挂在 the shelf 上（放着夹爪的那个架子）。<br>树不同，机器人做的事不同：前者用夹爪抓；后者只是去那个架子，用什么抓没有说。画面并排对比（手机上切换看）。',
        bodyS: '同一句话两种拆包方式。包法不同，意思就不同，机器人照哪种做，结果也不同。',
        one: 'PP 挂在哪儿，决定机器人怎么做。', next: 'PP 越多，树有多少棵？',
        ex: { q: 'I saw the man with a telescope 两种读法？', s: ['with a telescope 挂在 VP：我用望远镜看', '挂在 NP：那人带着望远镜'], a: '工具 或 特征' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '哪种读法', opts: [[0, '树 A'], [1, '树 B']], val: 0 }],
        draw(g, s) {
          if (s.locked) { g.text(6, 8, 'pick up the cup on the shelf with the gripper', { bold: 1, fs: 16, max: 11.4 * g.ux }); g.text(6, 4.5, '这句话只有一种意思吗？', { bold: 1, fs: 24 }); return; }
          const cap = ['树 A：用夹爪拿架子上的杯子', '树 B：拿"放着夹爪的架子"上的杯子'];
          const one = (t, x0, x1, c, col) => { g.text((x0 + x1) / 2, 8.55, c, { bold: 1, fs: g.narrow ? 13 : 12, c: col, max: (x1 - x0) * g.ux }); tree(g, t, x0, x1, 7.6, .7, { fs: g.narrow ? 13 : 12, wf: g.narrow ? 11 : 11 }); };
          if (g.narrow) one(s.w ? SHELF : TOOL, .1, 11.9, cap[s.w], s.w ? 'purple' : 'gold');
          else { g.rect(s.w ? 6.05 : .02, .1, 5.9, 8.9, { fill: s.w ? 'purple' : 'gold', fa: .1, c: null }); one(TOOL, .05, 5.9, cap[0], 'gold'); one(SHELF, 6.1, 11.95, cap[1], 'purple'); g.line(6, .2, 6, 8.9, { c: 'line', w: 1.5, dash: [4, 5] }); }
        },
        info: s => (s.w ? '机器人：先找放着夹爪的那个架子，去拿上面的杯子；用什么拿，话里没说' : '机器人：找到架子上的杯子，用自己的夹爪抓起来')
      },
      {
        sec: 'C 歧义', title: '数一数有几棵树',
        g: { q: '上一步的文法里，一个动词、一个名词短语后面接 3 个 PP。可能的树有几棵？', o: ['4 棵', '8 棵', '14 棵'], a: 2, why: '接 1、2、3 个 PP 分别有 2、5、14 棵，这串数叫卡特兰数。' },
        why: ['歧义数量涨得很快，穷举所有树不现实。', '考试常让数某句话有几棵树。', '日常：几个孩子排成队有多少种分组｜工业现场：装配顺序的可能数'],
        q: '歧义数量随 PP 个数怎么涨？',
        body: '每个 PP 要挂到前面某个还"开着"的节点上，而且不能交叉。对本课这套文法（VP→V NP、VP→VP PP、NP→NP PP、PP→P NP），\\(k\\) 个 PP 的树数依次是 1、2、5、14、42（\\(k=0\\)–4），即<b>卡特兰数</b>。<br>增长很快，下一章用表格避免一棵棵列。拖动 \\(k\\)。',
        bodyS: '每多一个"带……的""在……的"，可能的拆法不只多一种，而是翻好几倍。',
        one: 'k 个 PP 的树数是卡特兰数：2、5、14、42。', next: '这样的规则和更简单的"正则"有什么不同？',
        ex: { q: 'see the man with the telescope 只有 1 个 PP，几棵树？', s: ['挂 VP 或挂 NP'], a: '2 棵' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'k', label: 'PP 个数', min: 0, max: 4, step: 1, val: 2 }],
        draw(g, s) {
          g.text(6, 8.3, `动词 + 名词短语 + ${s.k} 个 PP`, { bold: 1, fs: 18 });
          if (s.locked) { g.text(6, 4.5, '3 个 PP 时几棵树？', { bold: 1, fs: 24 }); return; }
          L.hbars(g, 1, 7.2, CAT_N.map((v, i) => [`k=${i}`, i === s.k ? v : i < s.k ? v : 0, i <= s.k ? String(v) : '', i === s.k ? 'gold' : 'blue']), { max: 42, bw: 8, lw: 2, lh: 1.15 });
          g.text(6, .9, `k = ${s.k}：${CAT_N[s.k]} 棵树`, { bold: 1, fs: 22, c: 'gold' });
        }
      },
      {
        sec: 'D 能力与范式', title: '层层嵌套的句子',
        g: { q: '像 the cup that the robot that I built dropped broke（我造的那个机器人摔过的那只杯子碎了）这样层层嵌套，要求名词和动词一一配对、层数不限。只靠有限状态（正则文法）能管住吗？', o: ['能，多加几个状态就行', '能，只要规则写得够长', '不能，它记不住任意层数'], a: 2, why: '有限状态只能记有限种情况，层数不限时配对数对不上。' },
        why: ['知道一种工具的边界，才知道何时换工具。', '考试常问正则与上下文无关的区别。', '日常：读一个套了好几层从句的长句很费劲｜工业现场：控制程序要处理层层嵌套的任务'],
        q: '为什么需要比正则更强的文法？',
        body: '<b>正则语言</b>对应有限状态机：只有有限个状态，记不了任意大的计数。经典例子 \\(a^nb^n\\)（n 个 a 后跟 n 个 b）不是正则的，但 CFG 一条递归规则就够：S → a S b | a b。<br>英语的中心嵌套就是这种配对。规则 S → a S b 每套一层同时加一个 a 和一个 b。拖动层数。',
        bodyS: '要记住"进了几层门，就得出几层门"。有限状态机只有几个固定指示灯，层数一多就记乱了。',
        one: '任意层配对超出正则能力，需要 CFG。', next: '解析算法要求规则长什么样？',
        ex: { q: '用 S → a S b | a b 推导 aaabbb，用几次规则？', s: ['两次 aSb', '一次 ab'], a: '3 次' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '层数 n', min: 1, max: 5, step: 1, val: 3 }],
        draw(g, s) {
          if (s.locked) { g.text(6, 7, 'the cup that the robot', { bold: 1, fs: 19 }); g.text(6, 5.8, 'that I built dropped broke', { bold: 1, fs: 19 }); g.text(6, 4.4, '我造的机器人摔过的杯子碎了', { fs: 14, c: 'mut' }); g.text(6, 3, '有限状态机管得住吗？', { bold: 1, fs: 22 }); return; }
          const step = 10 / (2 * s.n);
          range(s.n, i => { const x0 = 1 + i * step, x1 = 11 - i * step, y = 6.5 - i * .9; chip(g, x0 + .05, y, step - .1, 'a', { h: .8, c: 'gold', fs: 18 }); chip(g, x1 - step + .05, y, step - .1, 'b', { h: .8, c: 'blue', fs: 18 }); g.line(x0 + step / 2, y, x1 - step / 2, y, { c: 'line', w: 1.5 }); });
          g.text(6, 1.2, `${'a'.repeat(s.n)}${'b'.repeat(s.n)}：${s.n} 对`, { bold: 1, fs: 22 });
        }
      },
      {
        sec: 'D 能力与范式', title: '改成"两个孩子"的形状',
        why: ['下一章的 CKY 算法只吃两种规则。', '考试会让你做这个转换。', '日常：把大任务拆成两两合并｜工业现场：把多件装配拆成两两装配'],
        q: '怎样把任意 CFG 规则化成乔姆斯基范式？',
        body: '<b>乔姆斯基范式</b>（Chomsky normal form，<b>CNF</b>）只允许 \\(A\\to B\\,C\\)（两个非终结符）或 \\(A\\to w\\)（一个词）。三步：<br>① 右边超过两个：引入新符号两两切开。② 单元规则 \\(A\\to B\\)：把 B 的规则抄给 A。③ 两个符号的规则里混着词：给词配一个新类别。<br>本课假定文法里没有空规则。化完生成的句子不变。按"下一步"。',
        bodyS: '规则右边太长就分两段捆；只有一个"儿子"就直接过继；混着的单词先给它办个身份证。',
        one: '化成 A→BC 或 A→词，生成的句子不变。', next: '除了短语结构，还有别的描述办法吗？',
        ex: { q: '把 S → NP V NP 化成 CNF。', s: ['右边三个，引入 X → V NP', 'S → NP X'], a: 'S→NP X，X→V NP' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '下一步', on(s) { s.k = Math.min(3, s.k + 1); } }, { type: 'button', label: '重来', on(s) { s.k = 0; } }],
        init(s) { s.k = 0; },
        draw(g, s) {
          const R = [['S → VP', 'VP → V NP PP', 'NP → NP and NP'], ['S → VP', 'VP → V X1', 'X1 → NP PP', 'NP → NP X2', 'X2 → and NP'], ['S → V X1', 'VP → V X1', 'X1 → NP PP', 'NP → NP X2', 'X2 → and NP'], ['S → V X1', 'VP → V X1', 'X1 → NP PP', 'NP → NP X2', 'X2 → C NP', 'C → and']][s.k];
          g.text(6, 8.4, ['原来的规则', '① 切开长规则', '② 消掉单元规则 S → VP', '③ 给混在中间的词配类别'][s.k], { bold: 1, fs: 18, c: 'gold', max: 11.4 * g.ux });
          R.forEach((r, i) => chip(g, 2.5, 7 - i * 1.15, 7, r, { h: 1, fs: 18 }));
        },
        info: s => `第 ${s.k} 步，共 3 步`
      },
      {
        sec: 'D 能力与范式', title: '别的文法流派',
        why: ['短语结构只是描述句子的一种方式。', '考试可能让你认出几个流派的区别。', '日常：同一张地图有地形图和地铁图｜工业现场：同一台机器有结构图和接线图'],
        q: '除了短语结构树，还有哪些主要的文法？',
        body: '<b>依存文法</b>：直接标"哪个词修饰哪个词"，不设短语节点（第 8 章）。<br><b>组合范畴语法</b>（combinatory categorial grammar，CCG）：给词很丰富的类别，如 bring 是 VP/NP（右边接一个 NP 就成 VP），靠少数组合规则拼起来。<br>其他还有基于特征合一的文法（如 HPSG）。点按钮对比同一句 bring the cup。',
        bodyS: '一种画法是"打包"，一种画法是"牵线"，一种画法是给每个词写好"缺什么"。',
        one: '短语结构、依存、CCG 是不同的描述方式。', next: '有了文法，机器怎样把树找出来？',
        ex: { q: 'CCG 里 the 是 NP/N，cup 是 N。两个合起来是什么？', s: ['NP/N 向右接一个 N'], a: 'NP' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '画法', opts: [[0, '短语结构'], [1, '依存'], [2, 'CCG']], val: 0 }],
        draw(g, s) {
          if (s.m === 0) { tree(g, ['VP', ['V', 'bring'], ['NP', ['Det', 'the'], ['N', 'cup']]], 2, 10, 7.6, 2, { fs: 18, wf: 20 }); g.text(6, .9, '节点是短语', { c: 'mut', bold: 1 }); return; }
          ['bring', 'the', 'cup'].forEach((w, i) => chip(g, 2 + i * 3, 3, 2.4, w, { h: 1.1, fs: 22 }));
          if (s.m === 1) { g.path([[3.2, 4.2], [4.2, 7], [8.6, 7], [9.2, 4.2]], { c: 'gold', w: 3 }); g.arrow(9.1, 4.7, 9.2, 4.15, { c: 'gold', w: 3 }); g.text(6.2, 7.5, '动词 → 宾语', { bold: 1, c: 'gold' }); g.path([[8.8, 4.2], [8, 5.2], [6.6, 5.2], [6.2, 4.2]], { c: 'blue', w: 3 }); g.arrow(6.35, 4.6, 6.2, 4.15, { c: 'blue', w: 3 }); g.text(7.4, 5.7, '限定', { bold: 1, c: 'blue' }); g.text(6, 1.4, '只有词和词之间的连线', { c: 'mut', bold: 1 }); return; }
          ['VP/NP', 'NP/N', 'N'].forEach((t, i) => g.text(3.2 + i * 3, 5, t, { bold: 1, fs: 18, c: ['gold', 'gray', 'blue'][i] }));
          g.line(5.2, 5.8, 10.2, 5.8, { c: 'line', w: 2 }); g.text(7.7, 6.4, 'NP', { bold: 1, fs: 20, c: 'blue' }); g.line(2, 7, 10.2, 7, { c: 'line', w: 2 }); g.text(6, 7.7, 'VP', { bold: 1, fs: 22, c: 'gold' }); g.text(6, 1.4, '类别写着"还缺什么"', { c: 'mut', bold: 1 });
        }
      }
    ],
    quiz: [
      { q: '判断几个词是不是一个成分，常用什么检验？', o: ['看它们的字母数是否相近', '看它们能否整体被代词替换', '看它们在语料里出现多不多', '看它们是否按字母顺序排列'], a: 1, e: '成分可以整体替换或移动。' },
      { q: '上下文无关文法里"上下文无关"指的是？', o: ['生成的句子没有上下文含义', '改写一个符号时不看左右邻居', '规则里不允许出现任何词', '同一符号只能改写一次'], a: 1, e: '\\(A\\to\\beta\\) 对任何位置的 A 都能用。' },
      { q: '一套文法要能生成无穷多个句子，需要什么？', o: ['规则条数无穷多', '词表里有无穷多词', '规则之间带有递归', '起始符不止一个'], a: 2, e: '递归让同一规则反复套用。' },
      { q: '结构歧义指什么？', o: ['一个词有多种不同的含义', '一个词有多种可能的词性', '一句话能套出多棵不同的树', '两句话拼写完全相同'], a: 2, e: '同一串词对应多棵句法树。' },
      { q: '乔姆斯基范式允许哪两种规则？', o: ['右边两个非终结符，或一个词', '右边一个非终结符，或两个词', '右边任意长，只要有递归', '右边三个符号，不能有词'], a: 0, e: '\\(A\\to BC\\) 或 \\(A\\to w\\)。' },
      { q: '为什么 \\(a^nb^n\\) 不能用有限状态机识别？', o: ['它的字母表里一共只有两个字母', '它需要记住任意大的 a 个数', '每个字符串长度都是偶数', '它要求从右向左阅读'], a: 1, e: 'n 可以任意大，状态数却是有限的。' }
    ],
    drills: [
      {
        q: '规则：S → NP VP，VP → V NP，NP → Det N，Det → the，N → robot，N → box，V → lifts。写出 the robot lifts the box 的最左推导。', en: 'Rules: S → NP VP, VP → V NP, NP → Det N, Det → the, N → robot, N → box, V → lifts. Give the leftmost derivation of "the robot lifts the box".',
        s: ['S ⇒ NP VP ⇒ Det N VP ⇒ the N VP ⇒ the robot VP', '⇒ the robot V NP ⇒ the robot lifts NP', '⇒ the robot lifts Det N ⇒ the robot lifts the N ⇒ the robot lifts the box'], a: '共 9 次改写'
      },
      {
        q: '用本课文法，watch the robot in the lab with the camera 有几棵树？列出 with the camera 可以挂在哪里。', en: 'With the grammar of this chapter, how many parse trees does "watch the robot in the lab with the camera" have? Where can "with the camera" attach?',
        s: ['2 个 PP → 5 棵', 'with the camera 可挂 VP（用摄像头看）、the robot（带摄像头的机器人）、the lab（有摄像头的实验室）', '挂的位置和 in the lab 的挂法组合后共 5 种'], a: '5 棵'
      },
      {
        q: '把规则 S → NP V NP PP 化成乔姆斯基范式。', en: 'Convert the rule S → NP V NP PP into Chomsky normal form.',
        s: ['引入 X1 → NP PP', '引入 X2 → V X1', 'S → NP X2'], a: 'S→NP X2，X2→V X1，X1→NP PP'
      },
      {
        q: '文法 S → VP，VP → V NP，V → lift，NP → boxes。化成乔姆斯基范式。', en: 'Convert the grammar S → VP, VP → V NP, V → lift, NP → boxes into Chomsky normal form.',
        s: ['只有 S → VP 是单元规则', '把 VP 的规则抄给 S：S → V NP', '删掉 S → VP；VP 从 S 出发用不到了，也可删'], a: 'S→V NP，V→lift，NP→boxes'
      }
    ],
    summary: [
      { t: '成分', d: 'NP、VP、PP 按中心词命名，能整体替换。' },
      { t: 'CFG', d: '非终结符、终结符、规则、起始符；从 S 推导到词。' },
      { t: '歧义', d: '一串词多棵树；k 个 PP 是卡特兰数。' },
      { t: '能力', d: '递归生成无限句；任意配对超出正则。' },
      { t: 'CNF', d: '只留 A→BC 和 A→词。', f: 'A\\to B\\,C,\\quad A\\to w' }
    ],
    read: [
      { b: 'jm', s: '第 19 章 Context-Free Grammars and Constituency Parsing', t: '成分、CFG、乔姆斯基范式和歧义' },
      { b: 'jm', s: '附录 F Context-Free Grammars 与附录 G CCG', t: '更完整的英语文法和组合范畴语法' }
    ]
  });
})();
