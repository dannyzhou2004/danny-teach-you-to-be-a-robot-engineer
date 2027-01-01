/* IN2361 第 10 章：词义消歧。义项 → Lesk → 带标签的做法 → 评估 */
(function () {
  const { fmt, range } = LA, L = LIB_in2361, chip = L.chip;
  const R = String.raw;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const STOP = ['a', 'an', 'the', 'of', 'to', 'for', 'with', 'on', 'in', 'is', 'and', 'you', 'it', 'by', 'from', 'that', 'my', 'me', 'please'];
  const content = s => [...new Set(L.words(s).filter(w => !STOP.includes(w)))];
  /* 本章自己写的两个义项 */
  const SENSES = [
    { name: '老鼠', gloss: 'small animal with a long tail that eats food', eg: 'the mouse ran under the table' },
    { name: '鼠标', gloss: 'small device you move by hand to control a computer screen', eg: 'click the left button of the mouse' }
  ];
  const SENT = { food: 'the mouse ate the food on the table', screen: 'move the mouse to the top of the screen', click: 'click the mouse twice' };
  const overlap = (sent, k, eg) => { const sig = content(SENSES[k].gloss + (eg ? ' ' + SENSES[k].eg : '')); return content(sent).filter(w => w !== 'mouse' && sig.includes(w)); };
  /* 标好义项的小训练集：mouse 出现时的上下文 */
  const TRAIN = [[0, 'cat chased mouse'], [0, 'mouse ate cheese'], [0, 'mouse hid under table'], [1, 'plug mouse into laptop'], [1, 'click mouse button'], [1, 'wireless mouse needs battery'], [1, 'move mouse on desk']];
  /* 上下文向量（手工设定的 2 维：[活物味, 电子味]） */
  const CV = { cat: [5, 0], cheese: [4, 0], hid: [3, 1], table: [2, 2], desk: [1, 3], laptop: [0, 5], click: [0, 5], battery: [1, 4] };
  const CENT = [[4, 1], [1, 4]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1], cos = (a, b) => dot(a, b) / Math.sqrt(dot(a, a) * dot(b, b));
  const near = v => [cos(v, CENT[0]), cos(v, CENT[1])];

  RCI.chapter(10, {
    title: '词义消歧', en: 'Word Sense Disambiguation',
    intro: {
      need: '第 3 章的朴素贝叶斯、第 9 章的向量和余弦。学完本章，机器人听到 bring me the mouse，能先分清要的是老鼠还是鼠标。',
      goals: ['说清义项和词义消歧是什么', '手算 Lesk 的重合数', '解释最常见义项基线为什么重要', '用最近义项向量判断一个词的意思', '看懂消歧的评价数字']
    },
    steps: [
      {
        sec: 'A 义项', title: '一个词，几个意思',
        why: ['机器人拿错东西，常常是因为词有两个意思。', '第 9 章一个词只有一个向量，分不开这些意思。', '日常："打开"可以是开门，也可以是开机｜工业现场："bus" 是公交车还是总线'],
        q: '同一个词形，机器怎么知道是哪个意思？',
        g: { q: 'mouse 既是老鼠也是鼠标。机器人听到 click the mouse twice（点两下鼠标），靠什么判断是哪一个？', o: ['周围的词，比如 click', '这个词里的字母是怎么拼的', '它在整个语料里一共出现几次'], a: 0, why: '拼写和总次数对两个意思完全一样，只有上下文不同。' },
        body: '一个词的每个意思叫一个<b>义项</b>（sense）。从上下文判断此处是哪个义项，叫<b>词义消歧</b>（word sense disambiguation，WSD）。<br>两个意思毫无关系叫<b>同形异义</b>（如 bat：蝙蝠、球棒）；意思相关叫<b>多义</b>（如 paper：纸、论文）。分得多细要看用途。点按钮换句子，自己先猜再看。',
        bodyS: '中文的"打"有打电话、打水、打架。人一看后面的词就懂，机器得学会同样的事。',
        one: '词义消歧：按上下文选义项。', next: '有哪些义项，从哪里查？',
        ex: { q: '句子 the mouse ran into its hole（钻进了洞）里，mouse 是哪个义项？靠哪个词？', s: ['ran（跑）和 hole（洞）都指向活物'], a: '老鼠' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [['food', '吃东西'], ['screen', '屏幕'], ['click', '点击']], val: 'click' }],
        draw(g, s) {
          const k = s.s === 'food' ? 0 : 1;
          L.flow2(g, L.words(SENT[s.s]).map(w => [w, w === 'mouse' ? 'gold' : null]), 6, 7.2);
          SENSES.forEach((x, i) => chip(g, 2 + i * 4.4, 3, 3.6, x.name, { h: 1.6, fs: 22, c: !s.locked && i === k ? 'green' : null }));
          g.text(6, 1.6, '这里是哪一个？', { c: 'mut' });
        },
        info: s => (s.locked ? '先猜一猜' : `这句里是 <b>${SENSES[s.s === 'food' ? 0 : 1].name}</b>`)
      },
      {
        sec: 'A 义项', title: '义项清单从哪来',
        why: ['要选义项，先得有候选清单。', '清单的分法决定了题目有多难。', '日常：查词典时一个词条下有编号｜工业现场：零件库里同名零件分几个型号'],
        q: '候选义项记在哪里？',
        body: '清单叫<b>义项库</b>（sense inventory）。最常用的是 <b>WordNet</b>：把意思相同的词归成一个<b>同义词集合</b>（synset），附上<b>释义</b>（gloss）和例句，还记着"是一种"之类的关系。<br>画面是我们仿照它的格式自己写的两条，不是 WordNet 原文。点按钮看哪条。分得太细时，连人标注也常不一致。',
        bodyS: '像一本字典：mouse 下面第 1 条是小动物，第 2 条是电脑配件，每条配一句解释和一个例子。',
        one: '义项库 = 每个义项的释义、例句和关系。', next: '不学任何东西，能答对多少？',
        ex: { q: '一个词有 3 个义项，另一个有 2 个。要同时给两个词选义项，组合几种？', s: ['3 × 2'], a: '6' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '义项', opts: [[0, '第 1 条'], [1, '第 2 条']], val: 0 }],
        draw(g, s) {
          const x = SENSES[s.k];
          g.text(6, 8, `mouse · 第 ${s.k + 1} 条：${x.name}`, { bold: 1, fs: 20, c: 'gold' });
          g.text(6, 6.3, '释义', { c: 'mut' }); g.text(6, 5.4, x.gloss, { bold: 1, fs: 16, max: 11.4 * g.ux });
          g.text(6, 3.5, '例句', { c: 'mut' }); g.text(6, 2.6, x.eg, { bold: 1, fs: 16, max: 11.4 * g.ux });
        },
        info: s => `义项名：${SENSES[s.k].name}`
      },
      {
        sec: 'A 义项', title: '永远猜最常见的',
        why: ['评价任何方法，先要知道"什么都不做"能得几分。', '不知道这条底线，分数高低没法判断。', '日常：听人说"准确率很高"，要问一句和什么比｜工业现场：新检测设备要和现行做法对比'],
        q: '不看上下文能做到多准？',
        g: { q: '某个词在标注语料里，义项甲出现 9 次，义项乙 1 次。一个系统无论什么句子都答"甲"。在同样分布的测试集上，大约对多少？', o: ['50%', '90%', '10%'], a: 1, why: '每次答甲，正好在 9/10 的情况下对。' },
        body: '这叫<b>最常见义项基线</b>（most frequent sense baseline）。它很强：很多词的义项分布非常偏。一个新方法如果超不过它，等于没用上下文。<br>代价也明显：少见的义项永远错。拖动甲的占比。',
        bodyS: '大多数情况说"苹果"是指水果，不查上下文也能蒙对大半，可指手机时就全错。',
        one: '基线：永远选最常见的义项。', next: '怎样真正用上下文？',
        ex: { q: '测试集 50 句里，甲义项 35 句。总答甲的正确率？', s: ['35 ÷ 50'], a: '70%' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'p', label: '甲义项占几成', min: 5, max: 10, step: 1, val: 9 }],
        draw(g, s) {
          const n = s.locked ? 9 : s.p;
          range(10, i => chip(g, .65 + i * 1.08, 6, 1, i < n ? '甲' : '乙', { c: i < n ? 'blue' : 'gold', h: 1.2, fs: 16 }));
          if (s.locked) { g.text(6, 3.6, '总答甲，对多少？', { bold: 1, fs: 22 }); return; }
          g.text(6, 4.2, `总答甲：对 ${s.p}/10`, { bold: 1, fs: 24, c: 'green' }); g.text(6, 2.6, `乙义项的 ${10 - s.p} 句全部答错`, { bold: 1, c: 'red' });
        },
        info: s => (s.locked ? '先猜一猜' : `基线正确率 ${s.p * 10}%`)
      },
      {
        sec: 'B 词典法', title: '数一数重合的词',
        why: ['没有标好的训练数据时也要能干活。', '词典释义本身就是线索。', '日常：读说明书时拿场景和每条释义对照｜工业现场：用零件手册里的描述匹配故障工单'],
        q: '只有词典，怎样选义项？',
        body: R`<b>简化 Lesk 算法</b>：对每个义项，数"句子里的实词"和"它释义、例句里的实词"有几个相同；选重合最多的。the、of 这类虚词先去掉，歧义词本身也不算。\[\text{选}\ \arg\max_{s}\ |\,\text{上下文}\cap\text{签名}(s)\,|\]签名就是释义（加例句）里的词。\(\arg\max\) 是"取让这个数最大的那个"。两张卡：老鼠的释义是 small animal with a long tail that eats food，例句 the mouse ran under the table；鼠标的释义是 small device you move by hand to control a computer screen，例句 click the left button of the mouse。按词形比，ate 和 eats 不算撞上。点按钮换句子。`,
        bodyS: '手里拿着两张说明卡，看你这句话和哪张卡撞词多，就选哪张。',
        one: 'Lesk：和释义重合最多的义项胜出。', next: '重合为零怎么办？',
        ex: { q: '释义 A 含 {hot, drink, leaf}，释义 B 含 {plant, green, field}。句子实词 {pour, hot, drink}。选哪个？', s: ['A 重合 hot、drink，共 2', 'B 重合 0'], a: 'A' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [['food', '吃东西'], ['screen', '屏幕']], val: 'food' }],
        draw(g, s) {
          const sent = SENT[s.s];
          L.flow2(g, content(sent).map(w => [w, w === 'mouse' ? 'gold' : null]), 6, 7.6);
          SENSES.forEach((x, k) => { const o = overlap(sent, k, true); chip(g, .6, 4.3 - k * 2.2, 2.2, x.name, { h: 1.2, fs: 18 }); g.text(3.2, 4.9 - k * 2.2, o.length ? `重合：${o.join('、')}` : '重合：无', { bold: 1, align: 'left', c: o.length ? 'green' : 'mut', fs: 16, max: 6 * g.ux }); g.text(11, 4.9 - k * 2.2, String(o.length), { bold: 1, fs: 24, c: 'gold' }); });
        },
        info: s => { const a = overlap(SENT[s.s], 0, true).length, b = overlap(SENT[s.s], 1, true).length; return `选 <b>${SENSES[a >= b ? 0 : 1].name}</b>（${a} 对 ${b}）`; }
      },
      {
        sec: 'B 词典法', title: '重合太少怎么办',
        why: ['释义很短，常常一个词都撞不上。', '一个都撞不上时，两个义项分不出高下。', '日常：只看词条的一行解释，常常看不出是不是这个意思｜工业现场：手册写得太简略，对不上现场的说法'],
        q: '怎样让签名更有料？',
        g: { q: 'click the mouse twice（点两下鼠标）只和"释义"比，一个词也没撞上。把例句 click the left button of the mouse 也算进去呢？', o: ['两边还是照样一个都撞不上', '鼠标义项能撞上 click', '两边撞上的词变得一样多'], a: 1, why: '例句里正好有 click，老鼠义项的释义和例句里都没有它。' },
        body: '做法：把例句、相关义项的释义一起并进签名；也可以给各词按 IDF（第 9 章）加权，让稀有词分量更大。<br>原版 Lesk（1986）是让句中各词的释义彼此比重合；简化版只拿上下文去比，更常用。切换要不要例句。',
        bodyS: '说明卡太短就往里夹几张例子，撞上的机会就多了。',
        one: '扩充签名（例句、相关释义、权重）能提高重合。', next: '如果手里有标好义项的句子呢？',
        ex: { q: '签名原有 {tail, animal}，并入例句后多了 {hole, ran}。句子实词 {ran, hole}，重合数从几变几？', s: ['原来 0', '现在 ran、hole 共 2'], a: '从 0 到 2' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'e', label: '例句', opts: [[0, '只用释义'], [1, '加上例句']], val: 1 }],
        draw(g, s) {
          L.flow2(g, content(SENT.click).map(w => [w, w === 'mouse' ? 'gold' : null]), 6, 7.5);
          SENSES.forEach((x, k) => { const sig = content(x.gloss + (s.e && !s.locked ? ' ' + x.eg : '')).filter(w => w !== 'mouse'); g.text(.5, 5.8 - k * 3.6, x.name, { bold: 1, align: 'left', fs: 18 }); L.flow2(g, sig.map(w => [w, !s.locked && content(SENT.click).includes(w) ? 'green' : null]), 6.6, 5.8 - k * 3.6, { max: 9.4 }); });
        },
        info: s => (s.locked ? '先猜一猜' : `重合：老鼠 ${overlap(SENT.click, 0, !!s.e).length}，鼠标 ${overlap(SENT.click, 1, !!s.e).length}`)
      },
      {
        sec: 'C 学着分', title: '有标注时，当分类做',
        why: ['有人标好义项的语料时，上下文可以直接学。', '这就是第 3 章的文本分类换了标签。', '日常：见多了例子就会分｜工业现场：用标过的工单学分类'],
        q: '怎样从例句里学会分义项？',
        body: '把每个歧义词当成一道分类题：类别是它的义项，特征是周围的词（窗口内的词、相邻词、词性）。可以直接用<b>朴素贝叶斯</b>或逻辑回归（第 3 章）。<br>画面是我们造的 7 条标注。挑一个词，看它在两类里出现几次。缺点：每个词要单独学，标注很贵。',
        bodyS: '给机器看几条"这句是老鼠、这句是鼠标"的例子，它记住哪些词常跟哪一类走。',
        one: '监督消歧 = 对每个歧义词做分类。', next: '标注太贵，有没有省事的办法？',
        ex: { q: '标注集里甲义项 3 句、乙义项 4 句。甲的先验？', s: ['3 ÷ 7'], a: '3/7' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '看哪个词', opts: [['cheese', 'cheese'], ['click', 'click'], ['desk', 'desk']], val: 'cheese' }],
        draw(g, s) {
          TRAIN.forEach(([c, t], i) => { const has = L.words(t).includes(s.w); chip(g, .8, 7.7 - i * 1.05, 7.4, t, { h: .85, fs: 15, c: has ? 'gold' : null }); chip(g, 8.6, 7.7 - i * 1.05, 2.4, SENSES[c].name, { h: .85, c: c ? 'blue' : 'green' }); });
        },
        info: s => `含 ${s.w} 的：老鼠 ${TRAIN.filter(([c, t]) => !c && L.words(t).includes(s.w)).length} 句，鼠标 ${TRAIN.filter(([c, t]) => c && L.words(t).includes(s.w)).length} 句`
      },
      {
        sec: 'C 学着分', title: '找最近的义项',
        why: ['每个词单独训练一个分类器太费事。', '词和义项很多，要一个省事的办法。', '日常：认识的人多了，没法给每人定一套规则｜工业现场：缺陷种类多，逐个写判据写不过来'],
        q: '向量怎样帮忙消歧？',
        g: { q: '两个义项向量：老鼠 (4, 1)，鼠标 (1, 4)。新句子的上下文向量是 (3, 1)。最近的是哪个义项？', o: ['老鼠', '鼠标', '两个一样近'], a: 0, why: '(3, 1) 和 (4, 1) 方向几乎一样，和 (1, 4) 差得远。' },
        body: R`<b>最近义项</b>（1-nearest-neighbor）：每个义项的向量，取它在标注语料里各次出现的<b>上下文向量的平均</b>；新词算出上下文向量 \(\mathbf c\)，选余弦最大的义项。\[\hat s=\arg\max_{s}\cos(\mathbf c,\mathbf v_s)\]画面的 2 维向量是手工设的：横轴"活物味"，纵轴"电子味"。拖动新句子向量。第 11 章会说怎样得到这种上下文向量。`,
        bodyS: '每个义项插一面小旗，新句子落到哪面旗附近，就算哪个意思。',
        one: '最近义项：上下文向量找最像的义项向量。', next: '怎么知道做得好不好？',
        ex: { q: '义项甲的两次出现，向量 (2, 0) 和 (4, 2)。甲的义项向量？', s: ['各分量求平均'], a: '(3, 1)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'x', label: '活物味', min: 0, max: 5, step: 1, val: 3 }, { k: 'y', label: '电子味', min: 0, max: 5, step: 1, val: 1 }],
        draw(g, s) {
          const o = [1.4, 1.2], P = v => [o[0] + v[0] * 1.2, o[1] + v[1] * 1.2];
          g.arrow(o[0], o[1], o[0] + 6.6, o[1], { c: 'line' }); g.arrow(o[0], o[1], o[0], o[1] + 6.6, { c: 'line' }); g.text(8.3, 1.2, '活物味', { c: 'mut' }); g.text(1.4, 8.4, '电子味', { c: 'mut' });
          CENT.forEach((v, k) => { const p = P(v); g.arrow(o[0], o[1], p[0], p[1], { c: k ? 'blue' : 'green', w: 3 }); g.text(p[0] + .2, p[1] + .4, SENSES[k].name, { bold: 1, c: k ? 'blue' : 'green' }); });
          const v = s.locked ? [3, 1] : [s.x, s.y], p = P(v); g.arrow(o[0], o[1], p[0], p[1], { c: 'gold', w: 3 }); g.text(p[0] + .3, p[1] - .45, '新句子', { bold: 1, c: 'gold' });
          if (!s.locked && (s.x || s.y)) { const n = near(v); g.text(9.8, 6, `与老鼠 ${fmt(n[0], 3)}`, { bold: 1, c: 'green' }); g.text(9.8, 5, `与鼠标 ${fmt(n[1], 3)}`, { bold: 1, c: 'blue' }); }
        },
        info: s => { if (s.locked) return '先猜一猜'; if (!s.x && !s.y) return '零向量没有方向'; const n = near([s.x, s.y]); return Math.abs(n[0] - n[1]) < 1e-9 ? '两个一样近' : `选 <b>${SENSES[n[0] > n[1] ? 0 : 1].name}</b>`; }
      },
      {
        sec: 'D 评估', title: '分数要和基线比',
        why: ['单看正确率看不出上下文有没有用。', '考试常问为什么需要基线和上限。', '日常：考 60 分好不好看全班｜工业现场：新检测方案要和现行方案比'],
        q: '70% 的正确率算好吗？',
        body: '<b>准确率</b> = 选对的次数 ÷ 总次数。要和两条线比：下面是<b>最常见义项基线</b>，上面是<b>人工标注的一致率</b>（两个标注员有多少次标得一样），机器通常很难超过人自己都达不成一致的程度。<br>拖动你的系统分数。',
        bodyS: '考试成绩要看平均分和满分。基线是"全蒙同一个选项能得几分"，一致率是"老师们自己能统一到什么程度"。',
        one: '好坏要对着基线和人工一致率看。', next: '拿不准的时候，机器人该怎么办？',
        ex: { q: '基线 65%，你的系统 71%。提高了几个百分点？', s: ['71 − 65'], a: '6 个百分点' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'a', label: '你的系统（%）', min: 40, max: 95, step: 5, val: 70 }],
        draw(g, s) {
          const X = v => 1 + (v - 30) / 70 * 10;
          g.line(1, 4, 11, 4, { c: 'mut', w: 2 });
          [[75, '基线', 'red'], [90, '人工一致', 'blue']].forEach(([v, t, c]) => { g.line(X(v), 3.4, X(v), 4.6, { c, w: 4 }); g.text(X(v), 2.7, `${t} ${v}%`, { bold: 1, c }); });
          g.rect(X(s.a) - .2, 4.3, .4, .7, { fill: 'gold', c: null, r: 4 }); g.text(X(s.a), 5.8, `你的 ${s.a}%`, { bold: 1, c: 'gold', fs: 18 });
          g.text(6, 1, '这些数字是演示用的假设值', { c: 'mut', fs: 14 });
        },
        info: s => (s.a < 75 ? '没超过基线' : s.a === 75 ? '和基线打平' : s.a > 90 ? '超过人工一致率，先检查是否数据泄漏' : '超过基线')
      },
      {
        sec: 'D 评估', title: '分数很接近的时候',
        why: ['机器人选出义项以后，还得照着它去做事。', '两个义项的分数有时只差一点点。', '日常：两个同名的收件人，快递该送给谁｜工业现场：两种零件外形几乎一样'],
        q: '把握不够时机器人该怎么办？',
        g: { q: '两个义项的余弦相似度是 0.71 和 0.69。机器人最稳妥的做法是什么？', o: ['直接选分数高的 0.71 那个义项，不打扰人', '在两个义项里随机挑一个先试试看', '开口问："是老鼠还是鼠标？"'], a: 2, why: '差距只有 0.02，几乎是五五开，问一句成本很低。' },
        body: '可以设一个<b>差距阈值</b>：最高分和次高分相差小于阈值时，不猜，改问人。阈值调大问得多、错得少；调小问得少、错得多。这个权衡和第 3 章的查准查全类似。<br>真实系统还要看词义清单有没有覆盖这种用法。拖动阈值。',
        bodyS: '像带新人：拿不准就问一句，不丢人。问得太频繁也招人烦，所以要定个尺度。',
        one: '分差小就问人，是机器人该有的保守。', next: '词向量都靠邻居学，能不能让模型直接读整句？',
        ex: { q: '阈值 0.1。两个分数 0.80 和 0.65，问不问？', s: ['差 0.15，大于 0.1'], a: '不问，直接选高的' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'th', label: '差距阈值（百分之）', min: 0, max: 30, step: 5, val: 10 }],
        draw(g, s) {
          const CASES = [[.92, .39], [.71, .69], [.80, .65], [.77, .74]];
          CASES.forEach(([a, b], i) => { const ask = !s.locked && a - b < s.th / 100; chip(g, 1, 6.8 - i * 1.6, 4.4, `${a.toFixed(2)} 对 ${b.toFixed(2)}`, { h: 1.2, fs: 18 }); chip(g, 6, 6.8 - i * 1.6, 4.6, s.locked ? '？' : ask ? '开口问' : '直接选', { h: 1.2, fs: 18, c: s.locked ? null : ask ? 'gold' : 'green' }); });
        },
        info: s => { if (s.locked) return '先猜一猜'; const d = [.53, .02, .15, .03], k = d.filter(x => x < s.th / 100 - 1e-9).length; return `4 句里问 ${k} 句`; }
      }
    ],
    quiz: [
      { q: '词义消歧要解决的是哪件事？', o: ['给句子里每个词标上词性', '把不同的词合并成一类', '判断此处用的是哪个义项', '从句子里找出人名地名'], a: 2, e: '词性和实体是别的任务。' },
      { q: '最常见义项基线的做法是什么？', o: ['总选标注里最多见的那个义项', '总选词典里排在最后的义项', '每次在所有义项里随机挑一个', '选和上下文重合最少的义项'], a: 0, e: '它不看上下文。' },
      { q: '简化 Lesk 算法比较的是什么？', o: ['两个义项的释义彼此', '句子的词性序列与释义', '上下文与义项签名的重合', '句子长度与释义长度'], a: 2, e: '签名是释义（和例句）里的词。' },
      { q: '监督式消歧的主要困难是什么？', o: ['算法只能处理两个义项的情况', '需要大量标好义项的语料', '无法利用周围的词作特征', '只对名词成立，对动词无效'], a: 1, e: '每个词都要有标注。' },
      { q: '人工标注一致率通常用来说明什么？', o: ['数据集里一共有多少句子', '最低应当达到的分数线', '模型训练需要多少时间', '任务本身能达到的上限'], a: 3, e: '人都分不清的地方，机器很难分得更好。' }
    ],
    drills: [
      { q: '义项甲的签名实词：{water, river, side, land}。义项乙：{money, account, keep, office}。句子实词：{keep, money, near, river}。用简化 Lesk 选哪个？', en: 'Sense A signature {water, river, side, land}; sense B signature {money, account, keep, office}; context words {keep, money, near, river}. Which does simplified Lesk choose?', s: ['甲重合 river：1', '乙重合 keep、money：2'], a: '义项乙' },
      { q: R`义项向量 \(\mathbf v_1=(3,4)\)，\(\mathbf v_2=(4,-3)\)，上下文向量 \(\mathbf c=(0,2)\)。用余弦选义项。`, en: 'Sense vectors v1=(3,4), v2=(4,−3), context vector c=(0,2). Choose the sense by cosine similarity.', s: [R`\(\cos(\mathbf c,\mathbf v_1)=8/(2\times5)=0.8\)`, R`\(\cos(\mathbf c,\mathbf v_2)=-6/10=-0.6\)`], a: '义项 1（0.8 对 −0.6）' },
      { q: '测试集 40 句，甲义项 24 句、乙 16 句。系统在甲上对 21 句，乙上对 10 句。系统准确率和最常见义项基线各多少？', en: 'Test set: 40 sentences, 24 of sense A and 16 of sense B. The system gets 21 of A and 10 of B right. Give accuracy and the most-frequent-sense baseline.', s: ['系统：31 ÷ 40', '基线：总答甲，24 ÷ 40'], a: '77.5% 和 60%' }
    ],
    summary: [
      { t: '义项', d: '词的每个意思；清单里有释义和例句。' },
      { t: '最常见义项', d: '不看上下文的强基线。' },
      { t: '简化 Lesk', d: '上下文和签名重合最多者胜。' },
      { t: '监督与最近义项', d: '用标注学分类，或找最近的义项向量。', f: R`\hat s=\arg\max_s\cos(\mathbf c,\mathbf v_s)` },
      { t: '评价', d: '对着基线和人工一致率看准确率。' }
    ],
    read: [{ b: 'jm', s: '附录 Word Senses and WordNet', t: '义项、WordNet、Lesk 和监督做法。' }]
  });
})();
