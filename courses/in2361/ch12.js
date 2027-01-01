/* IN2361 第 12 章：谁对谁做了什么。语义角色 → 关系抽取 → 事件与填表 */
(function () {
  const { fmt, range } = LA, L = LIB_in2361, chip = L.chip;
  const R = String.raw;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const ROLE = { 施事: 'gold', 受事: 'blue', 工具: 'purple', 接收者: 'green', 终点: 'teal' };
  const SENT = {
    active: { w: [['Ana', '施事'], ['cut', null], ['the rope', '受事'], ['with a knife', '工具']], zh: 'Ana 用刀割断了绳子' },
    passive: { w: [['The rope', '受事'], ['was cut', null], ['by Ana', '施事'], ['with a knife', '工具']], zh: '绳子被 Ana 用刀割断了' }
  };
  const GIVE = [['Ana', 'Arg0', '给的人'], ['gave', null, '动词 give'], ['Ben', 'Arg2', '接收者'], ['the key', 'Arg1', '给出的东西']];
  /* 关系抽取的小语料 */
  const DOC = [
    ['The wrench is in the toolbox', true],
    ['The hammer is in the drawer', true],
    ['The cup is near the drawer', false],
    ['I left the key inside the toolbox', true],
    ['The box is in trouble', false],
    ['The screw lies in the tray', true]
  ];
  /* 模式 "X is in the Y" 与 "X is in / inside / lies in the Y" */
  const PAT = [/^The (\w+) is in the (\w+)$/, /^(?:The|I left the) (\w+) (?:is in|inside|lies in) the (\w+)$/, /^(?:The|I left the) (\w+) (?:is in|inside|lies in|is near) the (\w+)$/];
  const extract = k => DOC.map(([s]) => { const m = s.match(PAT[k]); return m ? [m[1], m[2]] : null; });
  const score = k => { const out = extract(k); const tp = out.filter((m, i) => m && DOC[i][1]).length, n = out.filter(Boolean).length, gold = DOC.filter(x => x[1]).length, p = n ? tp / n : 0, r = tp / gold; return { tp, n, gold, p, r, f: p + r ? 2 * p * r / (p + r) : 0 }; };

  RCI.chapter(12, {
    title: '谁对谁做了什么', en: 'Semantic Roles and Information Extraction',
    intro: {
      need: '第 5 章的实体、第 8 章的依存弧、第 3 章的查准查全。学完本章，机器人从 Ana gave Ben the key 里能说出：给的人是 Ana，接收的是 Ben，东西是钥匙。',
      goals: ['说出常见语义角色', '看懂 PropBank 和 FrameNet 的标法', '比较三种关系抽取做法', '算抽取结果的查准和查全', '把一段话填进表格']
    },
    steps: [
      {
        sec: 'A 角色', title: '换个说法，意思没变',
        why: ['机器人要知道谁做、对什么做、用什么做。', '同一件事可以有好几种说法，程序不能只认一种。', '日常：转述一件事，各人开头的词不一样｜工业现场：交接记录里同一故障写法各异'],
        q: '语法主语总是"做事的人"吗？',
        g: { q: 'The rope was cut by Ana（绳子被 Ana 割断）。"做割这个动作的人"是谁？', o: ['The rope', 'Ana', 'cut'], a: 1, why: '被动句里语法主语是被割的东西，做动作的人在 by 后面。' },
        body: '<b>语义角色</b>（semantic role）说的是一个成分在事件里干什么：<b>施事</b>（做动作的）、<b>受事</b>（承受动作的）、<b>工具</b>、接收者、终点等。施事指有意去做的一方；风、飞来的球这类没有意志的起因，通常另叫<b>致使者</b>（英文叫 force）。它和语法主语、宾语不是一回事。切换主动和被动。',
        bodyS: '一场戏里每个词都有角色：谁打、打了谁、拿什么打。不管台词语序怎么换，角色不变。',
        one: '语义角色跟着事件走，不跟着语序走。', next: '这些角色名字从哪里来、怎么记？',
        ex: { q: 'Ben opened the door with a key（Ben 用钥匙开门）。the door 和 a key 各是什么角色？', s: ['门被打开：受事', '钥匙用来开：工具'], a: '受事、工具' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '说法', opts: [['active', '主动'], ['passive', '被动']], val: 'active' }],
        draw(g, s) {
          const x = SENT[s.s]; L.row(g, x.w.map(([w]) => [w, null]), 6, 6.6, { h: 1.2, fs: 18, min: 1.6 });
          g.text(6, 8.4, x.zh, { c: 'mut' });
          if (s.locked) return;
          let col = 0; x.w.filter(([, r]) => r).forEach(([w, r]) => { chip(g, 1 + col * 3.6, 3, 3, `${r}：${w}`, { c: ROLE[r], h: 1.3, fs: 16 }); col++; });
        },
        info: s => (s.locked ? '先猜一猜' : '两种说法里，三个角色一一对上')
      },
      {
        sec: 'A 角色', title: 'PropBank：给动词编号角色',
        why: ['角色名要有统一约定，机器才能学。', '不同动词的角色很难用一套通用名字。', '日常：每个菜谱列自己的几样主料｜工业现场：每种工序有自己的参数编号'],
        q: '语料里角色怎么标？',
        body: '<b>PropBank</b> 在句法树上给每个动词的论元编号：<b>Arg0</b> 多为施事，<b>Arg1</b> 多为受事，后面的号随动词而定；另有时间、地点等附加成分（ArgM）。同一个号在不同动词里意思可能不同，要查该动词的说明。<br>画面是 give 的标法：Arg0 给的人，Arg1 东西，Arg2 接收者。点词看。',
        bodyS: '给一个动词发一张表：第 0 栏谁做，第 1 栏对什么，其余栏这个动词自己规定。',
        one: 'PropBank：按动词编号的论元。', next: '能不能按"场景"而不按单个动词来分？',
        ex: { q: 'Ana gave Ben the key 里，the key 标哪个号？', s: ['give 的 Arg1 是给出的东西'], a: 'Arg1' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'i', label: '词', opts: GIVE.map((x, i) => [i, x[0]]), val: 0 }],
        draw(g, s) {
          GIVE.forEach(([w, a], i) => chip(g, .6 + i * 2.8, 5.8, 2.5, w, { h: 1.3, fs: 18, c: s.i === i ? 'gold' : null }));
          const [w, a, d] = GIVE[s.i]; g.text(6, 4, a || '这是谓词', { bold: 1, fs: 30, c: 'gold' }); g.text(6, 2.4, d, { bold: 1, fs: 18 });
        },
        info: s => `${GIVE[s.i][0]}：${GIVE[s.i][2]}`
      },
      {
        sec: 'A 角色', title: 'FrameNet：按场景分角色',
        why: ['buy 和 sell 说的是同一场交易。', '按场景分能让不同动词共享角色。', '日常：同一场婚礼，新郎新娘宾客的角色固定｜工业现场：同一次换型，操作员、设备、物料角色固定'],
        q: '框架语义和 PropBank 有什么不同？',
        body: '<b>FrameNet</b> 按<b>框架</b>（frame，一种场景）组织：例如"交易"框架里有<b>框架元素</b>买方、卖方、货物、钱。buy、sell、pay 都唤起它，但各自把不同角色放在主语位置。框架元素只在自己的框架里有效，名字也更具体。<br>这一步简化了什么：FrameNet 实际把买和卖分成两个相关的框架（Commerce_buy 从买方看，Commerce_sell 从卖方看），这里合并成一个"交易"来讲。切换动词看主语是谁。',
        bodyS: '一场买卖里，"买"从买家角度说，"卖"从卖家角度说，可台上的人是同一批。',
        one: 'FrameNet：角色属于场景框架。', next: '有了标注，机器怎样自动标角色？',
        ex: { q: 'Ana sold Ben a bike（Ana 把车卖给 Ben）。在交易框架里 Ben 是什么？', s: ['接收货物、付钱的一方'], a: '买方' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'v', label: '动词', opts: [['buy', 'buy'], ['sell', 'sell']], val: 'buy' }],
        draw(g, s) {
          const buy = s.v === 'buy';
          L.row(g, [[buy ? 'Ben' : 'Ana', buy ? 'green' : 'gold'], [buy ? 'bought' : 'sold', null], [buy ? 'a bike' : 'Ben', buy ? 'blue' : 'green'], [buy ? 'from Ana' : 'a bike', buy ? 'gold' : 'blue']], 6, 6.6, { h: 1.2, fs: 18, min: 2 });
          ['买方 = Ben', '卖方 = Ana', '货物 = a bike'].forEach((t, i) => chip(g, 3, 4.2 - i * 1.4, 6, t, { h: 1.1, fs: 18, c: ['green', 'gold', 'blue'][i] }));
        },
        info: s => `主语是${s.v === 'buy' ? '买方' : '卖方'}`
      },
      {
        sec: 'B 抽关系', title: '自动标角色',
        why: ['语料里没见过的句子也要能标。', '句法结构是强线索。', '日常：看句子结构先找动词再问"谁、什么"｜工业现场：按单据固定位置读字段'],
        q: '机器怎样标语义角色？',
        body: '常见做法是两步：先在依存树或短语树上找动词的<b>论元</b>，再给每个论元分类（第 3 章的分类器，或第 11 章的网络）。特征包括：和动词的依存关系、是否被动、词本身。下面是 4 条手写规则的玩具版，切换句子看哪条被用。规则版遇到没写到的结构就失灵，所以实际用学出来的分类器。',
        bodyS: '先找动词，再看谁是它的主语、宾语，被动句就把两个角色对调。',
        one: '找论元，再分类。', next: '除了动作的角色，实体之间还有静态关系。',
        ex: { q: '依存树上，主动句动词的 nsubj（主语）通常标哪个语义角色？', s: ['主动句里主语常是做动作者'], a: '施事' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [['active', '主动'], ['passive', '被动']], val: 'active' }],
        draw(g, s) {
          const RULES = [['主动 + 主语', '施事'], ['主动 + 宾语', '受事'], ['被动 + 主语', '受事'], ['被动 + by 短语', '施事']];
          const x = SENT[s.s]; L.row(g, x.w.map(([w]) => [w, null]), 6, 7.4, { h: 1.1, fs: 17, min: 1.6 });
          RULES.forEach(([c, r], i) => { const on = s.s === 'active' ? i < 2 : i >= 2; chip(g, 1.4, 5.3 - i * 1.3, 5.4, c, { h: 1, c: on ? 'gold' : null }); chip(g, 7.4, 5.3 - i * 1.3, 3, r, { h: 1, c: on ? ROLE[r] : null }); });
        },
        info: s => `${s.s === 'active' ? '主动' : '被动'}句用前 ${s.s === 'active' ? '两' : '后两'}条规则`
      },
      {
        sec: 'B 抽关系', title: '写模式去捞',
        why: ['很多事实藏在固定句型里。', '模式便宜、准，但漏得多。', '日常：在简历里找"毕业于 XX"｜工业现场：在日志里按固定格式抓故障代码'],
        q: '怎样从文字里抽出"东西在哪"？',
        body: '<b>关系抽取</b>（relation extraction）找出实体之间的关系，如 located-in(wrench, toolbox)。最简单的是<b>模式匹配</b>：写 "X is in the Y" 这样的句型去捞。画面 6 句里 4 句真的表达了"在里面"。切换模式的宽窄，看抽到几条；near 是"在旁边"，加进去就会抽错。',
        bodyS: '拿着一个模子去套句子，套得进就记一条。模子太窄漏掉很多，太宽又会套错。',
        one: '模式匹配：准但漏。', next: '想多抽一些，能不能让机器从例子里学？',
        ex: { q: '一条模式抽出 3 条，其中 3 条正确，语料里实际有 6 条。查准和查全？', s: ['3/3', '3/6'], a: '100% 和 50%' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '模式', opts: [[0, '只用 is in'], [1, '加上 inside、lies in'], [2, '再加 near']], val: 0 }],
        draw(g, s) {
          const out = extract(s.k);
          DOC.forEach(([t], i) => { const m = out[i], ok = m && DOC[i][1]; chip(g, .4, 7.7 - i * 1.25, 7.4, t, { h: 1, fs: 14, c: m ? (ok ? 'green' : 'red') : null }); g.text(8.2, 8.2 - i * 1.25, m ? `(${m[0]}, ${m[1]})` : '没抽到', { align: 'left', bold: 1, fs: 14, c: m ? (ok ? 'green' : 'red') : 'mut' }); });
        },
        info: s => { const r = score(s.k); return `抽到 ${r.n} 条，对 ${r.tp} 条（实际共有 ${r.gold} 条）`; }
      },
      {
        sec: 'B 抽关系', title: '从例子里学',
        noterm: ['对数'],
        why: ['模式写不完所有说法。', '有标注就能训练分类器。', '日常：看多了广告就认得各种推销话术｜工业现场：用标过的故障描述训练分类'],
        q: '有监督的关系抽取怎么做？',
        body: '<b>监督做法</b>：对句子里每一对实体，判断它们之间是什么关系（或没关系）。特征用实体类型（第 5 章）、两词之间的词、依存路径（第 8 章），或直接用第 11 章的预训练模型。好处是能覆盖多种说法；代价是要大量人工标注。拖动实体个数看要判断几对。',
        bodyS: '两两配对，每一对问一句"你俩什么关系"。人越多，对数涨得越快。',
        one: '监督抽取：对每对实体分类。', next: '标注太贵，有没有偷懒的办法？',
        ex: { q: '句子里有 3 个实体，要判断几个无序对？', s: ['3 × 2 ÷ 2'], a: '3' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '实体个数', min: 2, max: 7, step: 1, val: 4 }],
        draw(g, s) {
          const pts = range(s.n, i => [6 + 3.4 * Math.cos(2 * Math.PI * i / s.n + Math.PI / 2), 4.4 + 3.2 * Math.sin(2 * Math.PI * i / s.n + Math.PI / 2)]);
          for (let i = 0; i < s.n; i++) for (let j = i + 1; j < s.n; j++) g.line(pts[i][0], pts[i][1], pts[j][0], pts[j][1], { c: 'blue', w: 1.5, a: .7 });
          pts.forEach((p, i) => { g.rect(p[0] - .45, p[1] - .35, .9, .7, { fill: 'panel', c: 'line', r: 6 }); g.text(p[0], p[1], `E${i + 1}`, { bold: 1, bg: false }); });
          g.text(1.2, 8.2, `${s.n * (s.n - 1) / 2} 对`, { bold: 1, fs: 26, c: 'gold' });
        },
        info: s => `${s.n} 个实体，无序对 ${s.n * (s.n - 1) / 2} 个`
      },
      {
        sec: 'B 抽关系', title: '拿数据库当老师',
        why: ['手工标注贵。', '训练抽取器又需要很多带标注的句子。', '日常：请人一句句标注，几天也标不了多少｜工业现场：维修记录成千上万，没人有空逐条打标'],
        q: '不手工标也能有训练数据吗？',
        g: { q: '事实库里写着"扳手在工具箱里"。于是把语料里所有同时出现 wrench 和 toolbox 的句子都标为"在里面"。会出什么问题？', o: ['这样标出来的样本一定太少', '有些句子并没有说这层关系', '模型拿这种样本根本训不了'], a: 1, why: '"把扳手从工具箱里拿出来"也会被标成"在里面"，这是噪声。' },
        body: '这叫<b>远程监督</b>（distant supervision，Mintz 等 2009）：假设"含有库中实体对的句子，表达了库里的那个关系"。假设常常不成立，所以样本有噪声；改进方法之一是只要求这批句子里<b>至少一句</b>成立。切换两句看哪句是噪声。',
        bodyS: '你知道两个人是夫妻，就把所有提到他俩的照片都当"夫妻照"。可有些只是他们在开会。',
        one: '远程监督：自动打标，样本带噪声。', next: '抽出来的结果怎样打分？',
        ex: { q: '自动标了 10 句。人工把 10 句全查了一遍，有 3 句并没有说该关系。噪声比例？', s: ['3 ÷ 10'], a: '30%' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'i', label: '句子', opts: [[0, '第 1 句'], [1, '第 2 句']], val: 0 }],
        draw(g, s) {
          const S = ['The wrench is in the toolbox', 'Take the wrench out of the toolbox'];
          g.text(6, 8.2, '事实库：(wrench, in, toolbox)', { bold: 1, c: 'gold' });
          S.forEach((t, i) => chip(g, 1, 5.8 - i * 1.8, 10, t, { h: 1.2, fs: 16, c: s.i === i ? 'blue' : null }));
          if (s.locked) return;
          g.text(6, 1.6, s.i === 0 ? '句子确实说了"在里面"：好样本' : '句子说的是"拿出去"：噪声样本', { bold: 1, fs: 18, c: s.i === 0 ? 'green' : 'red', max: 11.4 * g.ux });
        },
        info: s => (s.locked ? '先猜一猜' : `看第 ${s.i + 1} 句`)
      },
      {
        sec: 'B 抽关系', title: '抽得准不准',
        why: ['抽取结果要进数据库，错的会一路传下去。', '漏掉和抽错是两种代价。', '日常：清单漏项和写错项后果不同｜工业现场：漏报和误报要分开看'],
        q: '抽取系统怎么评分？',
        body: R`和第 3 章一样：\[P=\frac{\text{抽对的}}{\text{抽出的}},\quad R=\frac{\text{抽对的}}{\text{实际有的}},\quad F_1=\frac{2PR}{P+R}\]抽出的三元组要与标准答案完全一致才算对。拖动两个数看指标。`,
        bodyS: '抽出来的有几成是对的（查准），该抽的抽到了几成（查全）。',
        one: '查准看对错，查全看漏没漏。', next: '事情除了"谁对谁"，还有"什么时候"。',
        ex: { q: '系统抽出 8 条对 4 条，实际 6 条。F1？', s: ['P = 4/8 = 0.5，R = 4/6', 'F1 = 2×4/(8+6)'], a: '约 0.57' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '抽出几条', min: 4, max: 10, step: 1, val: 5 }, { k: 'tp', label: '其中对几条', min: 0, max: 4, step: 1, val: 4 }],
        draw(g, s) {
          const gold = 6, p = s.tp / s.n, r = s.tp / gold;
          L.hbars(g, .8, 6.8, [['查准 P', p, fmt(p, 3), 'blue'], ['查全 R', r, fmt(r, 3), 'purple'], ['F1', p + r ? 2 * p * r / (p + r) : 0, fmt(p + r ? 2 * p * r / (p + r) : 0, 3), 'green']], { max: 1, lh: 1.6, bw: 7, lw: 2.4 });
          g.text(6, 1.4, `实际有 ${gold} 条`, { c: 'mut' });
        },
        info: s => `F1 = 2×${s.tp}/(${s.n}+6)`
      },
      {
        sec: 'C 事件与表', title: '先后顺序',
        noterm: ['归一化'],
        why: ['做任务要按顺序。', '顺序弄反，事情可能就做不成。', '日常：菜谱看错一步，整道菜重来｜工业现场：装配工序颠倒要返工'],
        q: '怎样知道几件事的先后？',
        g: { q: 'Before you pour the tea, boil the water（倒茶之前先把水烧开）。哪件事先发生？', o: ['boil the water（烧水）', 'pour the tea（往杯子里倒茶）', '两件事恰好同时发生'], a: 0, why: 'before 引出后发生的事，主句"烧水"在它之前做。' },
        body: '<b>事件抽取</b>找出发生了什么（事件）、谁参与；<b>时间关系</b>判断两个事件谁先谁后。线索有 before、after、then、时态等。时间表达（tomorrow、at noon）常要归一化成具体时刻。切换说法。',
        bodyS: '菜谱里"下锅前先把油烧热"，看到"前"字就知道要倒过来做。',
        one: '时间关系决定执行顺序。', next: '把事件、角色、时间收成一张表。',
        ex: { q: 'After you close the door, lock it（关门后锁门）。顺序？', s: ['after 引出先发生的事'], a: '先关门，再锁' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '说法', opts: [['before', 'Before…'], ['after', 'After…']], val: 'before' }],
        draw(g, s) {
          const b = s.w === 'before', txt = b ? 'Before you pour the tea, boil the water' : 'After you boil the water, pour the tea';
          g.text(6, 7.6, txt, { bold: 1, fs: 17, max: 11.4 * g.ux });
          if (s.locked) return;
          chip(g, 1.2, 3.8, 4.2, '1. boil the water', { h: 1.4, c: 'blue', fs: 17 }); g.arrow(5.5, 4.5, 6.5, 4.5, { c: 'gold', w: 3 }); chip(g, 6.6, 3.8, 4.2, '2. pour the tea', { h: 1.4, c: 'green', fs: 17 });
        },
        info: s => (s.locked ? '先猜一猜' : '两种说法顺序相同')
      },
      {
        sec: 'C 事件与表', title: '填一张表',
        why: ['机器人执行要结构化的参数。', '填不上的格子说明还得问。', '日常：快递单上缺地址就发不出｜工业现场：工单缺料号就派不了工'],
        q: '一句话怎样变成机器人能用的记录？',
        g: { q: 'Put the red cup on the shelf at noon（中午把红杯子放到架子上）。表里哪一格最可能填不上？', o: ['放什么', '放到哪', '谁来做'], a: 2, why: '这是祈使句，没有写主语；机器人按常识认定是听话的自己，但文字里没有。' },
        body: '<b>填表</b>（slot filling）：按一个<b>模板</b>从文本里抽值。对指令，可设执行者、动作、对象、终点、时间。缺的格子可以按默认值补，或者反问。这里的默认值要清楚标出来，避免把猜的当成听到的。切换两条指令。',
        bodyS: '像填快递单：寄什么、寄哪、几点。单子上缺一项就打电话问。',
        one: '填表：文字变结构化记录，缺项要标明。', next: '指令里常有"它""那里"，它们指谁？',
        ex: { q: '模板有 3 格，文字只填上 2 格。缺的应当怎么办？', s: ['按默认值补（标明是默认）或反问'], a: '补默认值或反问' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'i', label: '指令', opts: [[0, '指令 1'], [1, '指令 2']], val: 0 }],
        draw(g, s) {
          const C = [['Put the red cup on the shelf at noon', [null, 'put', 'the red cup', 'the shelf', 'noon']], ['Take the key to Ben', [null, 'take', 'the key', 'Ben', null]]];
          const [t, v] = C[s.i];
          g.text(6, 8, t, { bold: 1, fs: 17, max: 11.4 * g.ux });
          ['执行者', '动作', '对象', '终点', '时间'].forEach((k, i) => { chip(g, 2, 6.2 - i * 1.3, 2.4, k, { h: 1.05 }); chip(g, 4.8, 6.2 - i * 1.3, 5, s.locked ? '' : v[i] || '（没说，需默认或反问）', { h: 1.1, c: s.locked ? null : v[i] ? 'green' : 'gold', fs: 16 }); });
        },
        info: s => (s.locked ? '先猜一猜' : s.i ? '执行者和时间没写' : '只有执行者没写，其余能从文字里填')
      }
    ],
    quiz: [
      { q: '语义角色里的"工具"指什么？', o: ['动作的发出者', '动作最后到达的地方', '用来完成动作的东西', '被动作改变的东西'], a: 2, e: '如"用钥匙开门"里的钥匙。' },
      { q: 'PropBank 与 FrameNet 的主要区别是什么？', o: ['一个按动词编号，一个按场景分角色', '一个只标名词，一个只标动词', '一个靠人工，一个完全自动生成', '一个给德语用，一个给英语用'], a: 0, e: '编号论元对比框架元素。' },
      { q: '远程监督的关键假设是什么？', o: ['每个句子只会含有一个实体', '含库中实体对的句子表达该关系', '人工标注永远比库里的事实少', '所有关系都能用同一个模式匹配'], a: 1, e: '假设常常不成立，所以有噪声。' },
      { q: '只靠少量手写模式抽关系，典型表现是什么？', o: ['查全高，查准低', '两项都接近满分', '查准和查全都没法计算', '查准较高，漏掉很多'], a: 3, e: '模式写不全所有说法。' },
      { q: '填表时某格文字里没提到，稳妥做法是什么？', o: ['随意填一个看起来合理的值', '把整张表丢弃不用', '标明缺失，用默认值或反问', '从相邻格子复制一个值'], a: 2, e: '别把猜的当听到的。' }
    ],
    drills: [
      { q: 'The window was broken by the ball（窗户被球打破了）。给 The window 和 the ball 标语义角色。', en: 'In “The window was broken by the ball”, give the semantic roles of “the window” and “the ball”.', s: ['被动句：主语是承受者', 'by 短语是造成动作的东西', '球没有意志，不算施事，叫致使者（英文叫 force）'], a: 'window 受事；ball 致使者（不是有意的施事）' },
      { q: '抽取系统输出 12 条，其中 9 条对；标准答案共 15 条。求 P、R、F1。', en: 'A system outputs 12 tuples, 9 correct; gold has 15. Compute P, R, F1.', s: ['P = 9/12 = 0.75', 'R = 9/15 = 0.6', 'F1 = 2×9/(12+15)'], a: '0.75、0.6、约 0.667' },
      { q: 'Before you close the box, put the key in it（合上盒子前把钥匙放进去）。写出两个动作的执行顺序，以及 it 指什么。', en: 'For “Before you close the box, put the key in it”, give the order of the actions and the referent of “it”.', s: ['before 引出后发生的动作', 'it 前面最近的可容纳的东西是 the box'], a: '先把钥匙放进盒子，再合上盒子；it 指 the box' }
    ],
    summary: [
      { t: '语义角色', d: '施事、受事、工具等，不随语序变。' },
      { t: 'PropBank / FrameNet', d: '按动词编号；按场景框架分角色。' },
      { t: '关系抽取', d: '模式、监督、远程监督三条路。' },
      { t: '远程监督', d: '用事实库自动打标，样本有噪声。' },
      { t: '事件与填表', d: '找事件、定先后、填模板，缺项要标明。' }
    ],
    read: [{ b: 'jm', s: '第 21、22 章 Information Extraction 与 Semantic Role Labeling', t: '关系和事件抽取、PropBank、FrameNet。' }]
  });
})();
