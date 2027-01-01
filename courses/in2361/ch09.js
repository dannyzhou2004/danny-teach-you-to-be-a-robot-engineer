/* IN2361 第 9 章：词向量。邻居 → 加权 → 学出向量 → 类比与偏见 */
(function () {
  const { fmt, range, sigmoid } = LA, L = LIB_in2361, chip = L.chip;
  const R = String.raw;
  const VIEW = { x: [0, 12], y: [0, 9] };
  /* 本章自己写的 20 句 */
  const C = [
    'pour hot tea into the cup', 'pour hot coffee into the mug', 'wash the dirty cup', 'wash the dirty mug', 'drink tea from the cup',
    'drink coffee from the mug', 'fill the cup with water', 'fill the mug with milk', 'open the top drawer', 'close the top drawer',
    'open the front door', 'close the front door', 'lock the front door', 'lock the top drawer', 'put the cup on the shelf',
    'put the mug on the shelf', 'push the door to close it', 'pull the drawer to open it', 'pour cold water into the cup', 'pour cold milk into the mug'
  ];
  const STOP = ['the', 'a', 'it', 'to', 'into', 'from', 'on', 'with'];
  const WIN = 3;
  const neigh = (w, win = WIN) => {
    const m = {};
    C.forEach(s => { const t = L.words(s).filter(x => !STOP.includes(x)); t.forEach((x, i) => { if (x === w) for (let j = Math.max(0, i - win); j <= Math.min(t.length - 1, i + win); j++) if (j !== i) m[t[j]] = (m[t[j]] || 0) + 1; }); });
    return m;
  };
  const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const cos = (a, b) => { const n = Math.sqrt(dot(a, a) * dot(b, b)); return n ? dot(a, b) / n : 0; };
  const cosMap = (a, b) => { const k = [...new Set([...Object.keys(a), ...Object.keys(b)])]; return cos(k.map(x => a[x] || 0), k.map(x => b[x] || 0)); };
  const WORDS = ['cup', 'mug', 'drawer', 'door'];
  /* TF-IDF 的三篇短文 */
  const DOCS = ['厨房记录', '书房记录', '车间记录'];
  const TF = { the: [9, 8, 7], cup: [4, 1, 0], book: [0, 5, 0], wrench: [0, 0, 6] };
  const idf = w => Math.log10(3 / TF[w].filter(x => x > 0).length);
  const pmi = (j, w, c, n) => (j ? Math.log2((j * n) / (w * c)) : -Infinity);
  const axes = (g, o) => { g.arrow(o[0] - .3, o[1], o[0] + 6.5, o[1], { c: 'line', w: 1.5 }); g.arrow(o[0], o[1] - .3, o[0], o[1] + 5.6, { c: 'line', w: 1.5 }); };
  const vec = (g, o, v, k, c, name) => { g.arrow(o[0], o[1], o[0] + v[0] * k, o[1] + v[1] * k, { c, w: 3 }); g.text(o[0] + v[0] * k + .1, o[1] + v[1] * k + .3, name, { bold: 1, c, fs: 15 }); };
  /* 负采样的一步：目标词向量 w，一个真邻居 p，一个随机词 n */
  const START = { w: [1, .2], p: [-.2, 1], n: [1, -.1] };
  const sgns = (s, eta) => {
    const a = sigmoid(dot(s.p, s.w)) - 1, b = sigmoid(dot(s.n, s.w));
    return {
      p: s.p.map((x, i) => x - eta * a * s.w[i]),
      n: s.n.map((x, i) => x - eta * b * s.w[i]),
      w: s.w.map((x, i) => x - eta * (a * s.p[i] + b * s.n[i]))
    };
  };
  const run = (k, eta) => { let s = START; for (let i = 0; i < k; i++) s = sgns(s, eta); return s; };
  /* 类比：手工摆的 2 维点 */
  const PT = { dog: [2, 2], puppy: [2.4, 5.6], cat: [6.4, 2.4], kitten: [6.9, 5.9], cup: [9.6, 3.4] };
  /* 偏见演示：engineer 旁边 he / she 的次数 */
  const biasCos = he => { const eng = [he, 10 - he, 5], HE = [1, 0, 0], SHE = [0, 1, 0]; return [cos(eng, HE), cos(eng, SHE)]; };

  RCI.chapter(9, {
    title: '词向量', en: 'Word Embeddings',
    intro: {
      need: '第 3 章的词袋、第 2 章的对数。向量和点积在 IN2064 里用过，本章会从头带一遍。学完本章，机器人知道 cup 和 mug 是差不多的东西，没教过 mug 也能猜着办。',
      goals: ['用邻居词的次数给一个词造向量', '手算余弦相似度、TF-IDF 和点互信息', '手算负采样的一步更新', '说清 word2vec 和 GloVe 各在拟合什么', '指出词向量会带上语料里的偏见']
    },
    steps: [
      {
        sec: 'A 邻居', title: '从周围的词猜意思',
        why: ['机器人遇到没教过的词不能直接卡住。', '前几章把每个词当成互不相干的符号，cup 和 mug 毫无关系。', '日常：读外语时靠上下文猜生词｜工业现场：从工单里的搭配认出一个零件的俗称'],
        q: '一个没见过的词，怎样知道它大概是什么？',
        g: { q: '你从没见过 blick 这个词，只读到：pour hot blick（倒热的 blick）、drink blick（喝 blick）、a cup of blick（一杯 blick）。它最像什么？', o: ['一件摆着的家具', '一种能喝的东西', '一个手上的动作'], a: 1, why: '它常和 pour（倒）、drink（喝）、cup（杯子）出现在一起，这些词多半跟饮料在一起。' },
        body: '这个想法叫<b>分布假说</b>（distributional hypothesis）：出现在相似环境里的词，意思也相近。环境就是一个词左右几个词的<b>窗口</b>。<br>画面是在本章自己写的 20 句里数出来的邻居（先去掉 the、to 这类虚词，再取左右各 3 个词）。只有 20 句，结论只对它们成立。切换目标词。',
        bodyS: '看一个人常跟谁在一起，大致能猜出他是做什么的。看一个词常跟谁在一起，大致能猜出它的意思。',
        one: '意思相近的词，邻居也相近。', next: '这些次数怎样整理成能比较的东西？',
        ex: { q: '句子 wash the dirty cup 里，先去掉 the，目标词 cup、窗口 3，邻居有哪些？', s: ['剩下 wash、dirty、cup', 'cup 左边两个都在窗口里'], a: 'wash 和 dirty' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '目标词', opts: WORDS.map(w => [w, w]), val: 'cup' }],
        draw(g, s) {
          if (s.locked) { ['pour hot blick', 'drink blick', 'a cup of blick'].forEach((t, i) => chip(g, 3, 6.4 - i * 1.6, 6, t, { h: 1.1, fs: 20 })); return; }
          const rows = Object.entries(neigh(s.w)).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 7);
          g.text(6, 8.5, `${s.w} 的邻居（次数最多的 7 个）`, { bold: 1 });
          L.hbars(g, 1.5, 7.9, rows.map(([w, n]) => [w, n, String(n), 'blue']), { max: 4, lh: 1, bw: 6, lw: 2.2 });
        },
        info: s => (s.locked ? '先猜一猜' : `语料 20 句，${s.w} 出现 ${C.filter(x => L.words(x).includes(s.w)).length} 次`)
      },
      {
        sec: 'A 邻居', title: '一个词变成一串数',
        why: ['要让程序比较两个词，得把词变成数。', '邻居次数天然就是一串数。', '日常：用口味打分描述一道菜｜工业现场：用一组尺寸描述一个零件'],
        q: '邻居次数怎样变成向量？',
        body: '把所有可能的邻居排成固定顺序，目标词和每个邻居一起出现几次，依次写下来，就是它的<b>向量</b>。所有词的向量叠起来是<b>共现矩阵</b>（co-occurrence matrix）。<br>画面挑了 5 个邻居当列。cup 和 mug 两行很像，door 那行完全不同。切换窗口大小，看数字怎样变。',
        bodyS: '给每个词发一张同样的问卷："跟 pour 一起出现过几次？跟 open 呢？"问卷上的一排数字就代表这个词。',
        one: '共现矩阵的一行，就是一个词的向量。', next: '两串数怎样算"像不像"？',
        ex: { q: '列依次是 (pour, open, shelf)。某词和 pour 一起 3 次、和 shelf 一起 1 次、没和 open 一起过。向量？', s: ['按列的顺序写'], a: '(3, 0, 1)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '窗口', opts: [[1, '左右 1 个'], [3, '左右 3 个']], val: 3 }],
        draw(g, s) {
          const cols = ['pour', 'wash', 'shelf', 'open', 'close'];
          cols.forEach((c, j) => g.text(3.6 + j * 1.7, 7.6, c, { bold: 1, c: 'mut', fs: 15 }));
          WORDS.forEach((w, i) => {
            const m = neigh(w, s.k); g.text(1.6, 6.3 - i * 1.3, w, { bold: 1, fs: 17 });
            cols.forEach((c, j) => { const v = m[c] || 0; g.rect(2.9 + j * 1.7, 5.75 - i * 1.3, 1.4, 1.1, { fill: 'blue', fa: .08 + v * .2, c: 'line', r: 4 }); g.text(3.6 + j * 1.7, 6.3 - i * 1.3, String(v), { bold: 1, fs: 18, bg: false }); });
          });
          g.text(6, .7, '颜色越浓表示一起出现得越多', { c: 'mut', fs: 14 });
        },
        info: s => `窗口左右 ${s.k} 个词`
      },
      {
        sec: 'A 邻居', title: '两串数怎样算像',
        why: ['常见词的次数整体都大，直接比大小会被带偏。', '要先说清"像"到底指什么。', '日常：热门店和冷门店的顾客人数差很多，口味却可能相近｜工业现场：两条产线产量差很多，要比它们的缺陷情况'],
        q: '两个向量怎样算相似？',
        g: { q: '词甲的向量是 (2, 1)，词乙是 (6, 3)。乙出现得多，各项正好是甲的 3 倍。按"邻居的比例"看，它们有多像？', o: ['差了 3 倍', '毫不相关', '完全一样'], a: 2, why: '两个邻居的比例都是 2 比 1，只是总次数不同。' },
        body: R`常用<b>余弦相似度</b>（cosine similarity），就是两个向量夹角的余弦：\[\cos(\mathbf a,\mathbf b)=\frac{\mathbf a\cdot\mathbf b}{|\mathbf a|\,|\mathbf b|}\]分子是<b>点积</b>（对应位置相乘再相加），分母是两个向量的长度。次数都不为负时，结果在 0 到 1 之间：1 表示方向相同，0 表示没有共同的邻居。拖动乙的两个分量。`,
        bodyS: '把两个词画成两支箭，只看它们指的方向差多少。箭长一点短一点（词常见一点少见一点）不影响。',
        one: '余弦相似度 = 点积除以两个长度。', next: '有些邻居跟谁都常在一起，该不该一样算？',
        ex: { q: 'a = (1, 2)，b = (2, 1)。余弦相似度？', s: ['点积 1×2+2×1=4', '长度都是 √5', '4 ÷ 5'], a: '0.8' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'x', label: '乙的第 1 项', min: 0, max: 6, step: 1, val: 6 }, { k: 'y', label: '乙的第 2 项', min: 0, max: 6, step: 1, val: 3 }],
        draw(g, s) {
          const o = [1.2, 1.2]; axes(g, o);
          g.text(7.9, 1.2, '和 pour 一起', { c: 'mut', fs: 13, align: 'left' }); g.text(1.2, 7.3, '和 wash 一起', { c: 'mut', fs: 13 });
          if (s.locked) { vec(g, o, [2, 1], .9, 'blue', '甲 (2, 1)'); g.text(8.6, 5.5, '乙 = (6, 3)', { bold: 1, fs: 18 }); return; }
          vec(g, o, [s.x, s.y], .9, 'gold', `乙 (${s.x}, ${s.y})`); vec(g, o, [2, 1], .9, 'blue', '甲 (2, 1)');
          g.text(9.4, 5.5, s.x || s.y ? `cos = ${fmt(cos([2, 1], [s.x, s.y]), 3)}` : '零向量没有方向', { bold: 1, fs: 20, c: 'green', max: 4.8 * g.ux });
        },
        info: s => (s.locked ? '先猜一猜' : `cup 和 mug：${fmt(cosMap(neigh('cup'), neigh('mug')), 2)}；cup 和 door：${fmt(cosMap(neigh('cup'), neigh('door')), 2)}（用全部邻居算的，不止上一步那 5 列）`)
      },
      {
        sec: 'B 加权', title: '到处都有的词不值钱',
        why: ['the 出现得最多，却说明不了任何东西。', '要给每个词一个分量：能区分东西的词分量大。', '日常：简历上人人都写"认真负责"，没有区分度｜工业现场：每张工单都有的字段对分类没用'],
        q: '怎样让没有区分度的词自动变轻？',
        body: R`<b>TF-IDF</b> 把两件事相乘。\(\text{tf}\)：这个词在这篇里出现几次；\(\text{idf}\)：\[\text{idf}=\log_{10}\frac{N}{\text{df}},\qquad w=\text{tf}\times\text{idf}\]\(N\) 是文章总数，\(\text{df}\) 是含这个词的文章数。每篇都有的词，idf 是 0。<br>画面是 3 篇记录里 4 个词的次数。切换词。常见变体会对 tf 也取对数，这里用最简单的一种。`,
        bodyS: '一个词要想"有代表性"，得在这一篇里常见，在别的篇里少见。每篇都有的 the 直接清零。',
        one: 'TF-IDF：本篇常见、别处少见的词分量大。', next: '能不能直接问"这两个词碰在一起是不是超出了巧合"？',
        ex: { q: '共 4 篇，某词只在 1 篇里出现 3 次。那一篇里它的权重？', s: [R`\(\text{idf}=\log_{10}4\approx0.602\)`, '3 × 0.602'], a: '约 1.81' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '词', opts: Object.keys(TF).map(w => [w, w]), val: 'cup' }],
        draw(g, s) {
          const df = TF[s.w].filter(x => x > 0).length;
          DOCS.forEach((d, j) => { chip(g, 1 + j * 3.5, 6.4, 3, d, { h: 1, fs: 16 }); g.text(2.5 + j * 3.5, 5.5, `tf = ${TF[s.w][j]}`, { bold: 1, fs: 18 }); g.text(2.5 + j * 3.5, 4.4, `权重 ${fmt(TF[s.w][j] * idf(s.w), 2)}`, { bold: 1, fs: 18, c: 'green' }); });
          g.text(6, 2.6, `含 ${s.w} 的有 ${df} 篇`, { bold: 1 }); g.text(6, 1.5, `idf = log₁₀(3/${df}) = ${fmt(idf(s.w), 3)}`, { bold: 1, c: 'gold', fs: 18 });
        },
        info: s => `${s.w} 的 idf = ${fmt(idf(s.w), 3)}`
      },
      {
        sec: 'B 加权', title: '超出巧合多少',
        why: ['两个常见词经常碰面，可能只是因为都常见。', '要拿实际次数和"纯属巧合时的次数"比。', '日常：天天在食堂碰到同事不稀奇，在外地碰到才稀奇｜工业现场：两个报警同时出现得比偶然多，才值得查因果'],
        q: '怎样知道两个词的搭配是不是真有关系？',
        body: R`<b>点互信息</b>（pointwise mutual information，PMI）：\[\text{PMI}(w,c)=\log_2\frac{P(w,c)}{P(w)\,P(c)}\]分母是两词互不相干时一起出现的概率。大于 0 是比巧合多，等于 0 是正好巧合，小于 0 是比巧合少。小语料里负值很不可靠，常把负值改成 0，叫 <b>PPMI</b>（positive PMI）。<br>画面：共 100 对，目标词占 20 对，邻居词占 10 对。拖动两者一起出现的次数。`,
        bodyS: '按两个词各自的常见程度，先算"瞎碰"能碰上几次，再看实际碰上几次。多出来的部分才说明有关系。',
        one: 'PMI 拿实际共现和巧合共现比。', next: '这样的表又大又稀疏，能不能直接学出短向量？',
        ex: { q: '共 64 对，目标词 16 对，邻居词 8 对，一起 4 对。PMI？', s: [R`\(P(w,c)=4/64,\ P(w)P(c)=\tfrac{16}{64}\cdot\tfrac{8}{64}=2/64\)`, R`\(\log_2 2\)`], a: '1' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'j', label: '一起出现几对', min: 0, max: 10, step: 1, val: 6 }],
        draw(g, s) {
          const v = pmi(s.j, 20, 10, 100);
          g.text(6, 8.3, '共 100 对 · 目标词 20 对 · 邻居词 10 对', { bold: 1, fs: 15, max: 11.4 * g.ux });
          L.hbars(g, .6, 7, [['瞎碰应有', 2, '2 对', 'gray'], ['实际', s.j, `${s.j} 对`, 'blue']], { max: 10, lh: 1.3, bw: 7, lw: 2.8 });
          g.text(6, 3, s.j ? `PMI = log₂(${s.j}/2) = ${fmt(v, 2)}` : 'PMI = 负无穷', { bold: 1, fs: 20 });
          g.text(6, 1.6, `PPMI = ${fmt(Math.max(0, v), 2)}`, { bold: 1, fs: 22, c: 'green' });
        },
        info: s => (s.j > 2 ? '比巧合多' : s.j === 2 ? '正好是巧合' : '比巧合少，PPMI 记为 0')
      },
      {
        sec: 'C 学向量', title: '与其数，不如让它猜',
        why: ['共现矩阵的列和词表一样多，几万列大多是 0。', '短而稠密的向量好算，也能让没直接碰过面的词变近。', '日常：记一个人的几个特点，而不是他见过的每个人｜工业现场：用几十个特征描述一个零件'],
        q: '怎样得到几百维的短向量？',
        body: '<b>word2vec</b> 的做法之一（skip-gram）：让模型回答"这个词是不是那个词的邻居"。语料里真挨着的一对是<b>正例</b>；随手从词表里抽一个词配对，当<b>反例</b>，叫<b>负采样</b>（negative sampling）。标签由语料自己给出，不用人标。<br>反例怎么抽：抽中某个词的机会和它出现次数的 3/4 次方成正比。比如两个词出现 1 次和 16 次，\\(1^{3/4}=1\\)、\\(16^{3/4}=8\\)，按 1/9 和 8/9 抽；照原次数抽则是 1/17 和 16/17，可见少见的词机会变大了一些。这和后面 GloVe 里的 3/4 是两回事：那里是给损失加权。<br>每个词的向量从随机数开始，训练到能分清正反例。拖动窗口位置看一对对样本。',
        bodyS: '玩一个配对游戏：原文里真挨着的两个词答"是"，乱抓的一对答"不是"。玩得越好，向量里记下的东西越多。',
        one: '负采样：真邻居当正例，随机词当反例。', next: '一次训练具体把向量挪到哪？',
        ex: { q: '句子 pour hot tea，目标词 hot、窗口 1，每个正例配 2 个反例。正反例各几对？', s: ['邻居是 pour、tea：正例 2 对', '每对配 2 个反例'], a: '正例 2 对，反例 4 对' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'i', label: '目标词是第几个', min: 1, max: 6, step: 1, val: 3 }],
        draw(g, s) {
          const t = L.words(C[0]), i = s.i - 1, pos = [t[i - 1], t[i + 1]].filter(Boolean), NEG = ['drawer', 'lock', 'door', 'pull'];
          L.row(g, t.map((w, k) => [w, k === i ? 'gold' : Math.abs(k - i) === 1 ? 'green' : null]), 6, 7, { h: 1, fs: 16 });
          g.text(3.2, 5.5, '正例（真邻居）', { bold: 1, c: 'green' }); g.text(8.8, 5.5, '反例（随机抽）', { bold: 1, c: 'red' });
          pos.forEach((w, k) => { chip(g, 1.2, 3.9 - k * 1.3, 4, `${t[i]} · ${w}`, { c: 'green', h: 1 }); chip(g, 6.8, 3.9 - k * 1.3, 4, `${t[i]} · ${NEG[(i + k) % 4]}`, { c: 'red', h: 1 }); });
          g.text(6, .8, '这里窗口 1，每个正例配 1 个反例', { c: 'mut', fs: 14 });
        },
        info: s => `目标词 <b>${L.words(C[0])[s.i - 1]}</b>`
      },
      {
        sec: 'C 学向量', title: '一步更新做什么',
        why: ['训练就是一步步改向量。', '考试常要求手算一步。', '日常：调收音机，往清楚的方向拧一点｜工业现场：按偏差方向微调一个参数'],
        q: '一步更新把三个向量往哪里挪？',
        g: { q: '目标词向量要"认出"真邻居、"拒绝"随机词。训练一步后，两个点积最可能怎样变？', o: ['与邻居的变大，与随机词的变小', '与邻居的变大，与随机词的也变大', '与邻居的变小，与随机词的也变小'], a: 0, why: '邻居那对要判成"是"，所以点积要变大；随机那对要判成"不是"，点积要变小。' },
        body: R`模型认为是邻居的概率是 \(\sigma(\mathbf c\cdot\mathbf w)\)，\(\sigma(x)=1/(1+e^{-x})\) 把任意数压到 0 和 1 之间。一个正例 \(\mathbf p\)、一个反例 \(\mathbf n\) 的损失：\[L=-\ln\sigma(\mathbf p\cdot\mathbf w)-\ln\sigma(-\mathbf n\cdot\mathbf w)\]沿梯度反方向走，步长 \(\eta\)：\[\mathbf p\leftarrow\mathbf p-\eta\,(\sigma(\mathbf p\cdot\mathbf w)-1)\,\mathbf w\]\[\mathbf n\leftarrow\mathbf n-\eta\,\sigma(\mathbf n\cdot\mathbf w)\,\mathbf w\]\(\mathbf w\) 同时按另一侧的梯度更新：\[\mathbf w\leftarrow\mathbf w-\eta\,[(\sigma(\mathbf p\cdot\mathbf w)-1)\mathbf p+\sigma(\mathbf n\cdot\mathbf w)\,\mathbf n]\]拖动步数。`,
        bodyS: '蓝箭是目标词。每练一次，绿箭（真邻居）往它靠，红箭（随机词）往外推，它自己也跟着动一点。',
        one: '正例点积调大，反例点积调小。', next: '还有别的学法吗？',
        ex: { q: 'w = (1, 0)，正例 p = (0, 1)，η = 1。只更新 p，新的 p？', s: [R`\(\mathbf p\cdot\mathbf w=0\)，\(\sigma(0)=0.5\)`, R`\(\mathbf p-1\times(0.5-1)\,\mathbf w=(0,1)+0.5\,(1,0)\)`], a: '(0.5, 1)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '训练步数', min: 0, max: 8, step: 1, val: 3 }],
        draw(g, s) {
          const o = [5, 3.6], v = run(s.locked ? 0 : s.n, .5), k = 2.4;
          g.line(.8, o[1], 9.6, o[1], { c: 'line' }); g.line(o[0], .6, o[0], 8.2, { c: 'line' });
          vec(g, o, v.w, k, 'blue', 'w 目标'); vec(g, o, v.p, k, 'green', 'p 邻居'); vec(g, o, v.n, k, 'red', 'n 随机');
          if (!s.locked) { g.text(9.6, 7.8, `p·w = ${fmt(dot(v.p, v.w), 2)}`, { bold: 1, c: 'green' }); g.text(9.6, 6.9, `n·w = ${fmt(dot(v.n, v.w), 2)}`, { bold: 1, c: 'red' }); }
        },
        info: s => { if (s.locked) return '先猜一猜'; const v = run(s.n, .5); return `损失 ${fmt(-Math.log(sigmoid(dot(v.p, v.w))) - Math.log(sigmoid(-dot(v.n, v.w))), 3)}（步长 0.5）`; }
      },
      {
        sec: 'C 学向量', title: '另一条路：拟合次数表',
        why: ['word2vec 一次只看一个窗口。', '整张共现表里的全局比例也很有信息。', '日常：既看每天的小票，也看全年账单｜工业现场：单条日志和月度统计结合着看'],
        q: 'GloVe 想让向量满足什么？',
        body: R`<b>GloVe</b>（global vectors）先数好整张共现表 \(X\)，再让两个词向量的点积接近共现次数的对数：\[\mathbf w_i\cdot\tilde{\mathbf w}_j+b_i+\tilde b_j\approx\ln X_{ij}\]\(\tilde{\mathbf w}_j\) 是"作为邻居时"的向量，\(b\) 是偏置（每个词各自的常数）。训练时按次数加权 \(f(X_{ij})=\min(1,(X_{ij}/x_{\max})^{3/4})\)：罕见搭配轻一些，次数很大的不再加重。原论文取 \(x_{\max}=100\)。拖动次数看权重。`,
        bodyS: '把整本账先记好，然后给每个词找一组数，让两组数一对就能还原出它们一起出现的次数（的对数）。不太可靠的小数目少信一点。',
        one: 'GloVe：点积拟合共现次数的对数。', next: '学出来的向量能做什么有意思的事？',
        ex: { q: 'x_max = 100，某对词一起出现 16 次，权重是多少？', s: [R`\(0.16^{3/4}\)`, R`\(16^{3/4}=8\)，\(100^{3/4}\approx31.6\)`], a: '约 0.253' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'x', label: '共现次数', min: 1, max: 160, step: 1, val: 20 }],
        draw(g, s) {
          const X = v => 1.2 + v / 160 * 9.6, Y = v => 1.6 + v * 5, f = v => Math.min(1, Math.pow(v / 100, .75));
          g.arrow(1.2, 1.6, 11.4, 1.6, { c: 'mut' }); g.arrow(1.2, 1.6, 1.2, 7.4, { c: 'mut' });
          g.path(range(161, i => [X(i), Y(f(i))]), { c: 'blue', w: 3 });
          g.line(X(s.x), 1.6, X(s.x), Y(f(s.x)), { c: 'gold', dash: [4, 4] }); g.rect(X(s.x) - .12, Y(f(s.x)) - .12, .24, .24, { fill: 'gold', c: null, r: 4 });
          g.text(1.2, 7.9, '权重', { bold: 1, c: 'mut' }); g.text(10.6, .9, '次数', { bold: 1, c: 'mut' }); g.text(X(100), .9, '100', { c: 'mut' });
          g.text(6, 8.2, `f(${s.x}) = ${fmt(f(s.x), 3)}`, { bold: 1, fs: 20, c: 'gold' });
        },
        info: s => `ln ${s.x} = ${fmt(Math.log(s.x), 2)}（这对词的拟合目标）`
      },
      {
        sec: 'D 用与偏见', title: '向量还能做加减',
        why: ['向量之间的差可能对应一种固定的关系。', '这能补出没见过的对应词。', '日常：北和南的方向差，在哪个城市都一样｜工业现场：从 M6 到 M8 螺栓的规格差，可以套到别的系列'],
        q: '"小狗对狗，等于什么对猫"能算出来吗？',
        g: { q: '在一组好的词向量里，算 puppy − dog + cat（小狗减狗加猫），结果最靠近哪个词？', o: ['dog（狗，原来那个）', 'cup（杯子）', 'kitten（小猫）'], a: 2, why: 'puppy − dog 大致是"幼年"这个方向，从 cat 沿同一方向走，就到 kitten 附近。' },
        body: R`类比题做法：算 \(\mathbf x=\mathbf v_{puppy}-\mathbf v_{dog}+\mathbf v_{cat}\)，在词表里找和 \(\mathbf x\) 最近的词，通常要排除题目里的三个词。<br>画面的点是为了演示<b>手工摆的 2 维点</b>，不是训练出来的。真实向量有几百维，类比只在一部分关系上好用。切换最后加到哪个词上。`,
        bodyS: '从"狗"走到"小狗"是一段固定的路。站在"猫"上照样走一遍，落脚处附近应该是"小猫"。',
        one: '差向量可以表示关系，但不总成立。', next: '向量从语料学来，语料里的偏向会不会一起学走？',
        ex: { q: 'a = (1, 1)，b = (1, 4)，c = (5, 2)。b − a + c？', s: ['(1−1+5, 4−1+2)'], a: '(5, 5)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'c', label: '加到谁上', opts: [['cat', 'cat'], ['cup', 'cup']], val: 'cat' }],
        draw(g, s) {
          Object.entries(PT).forEach(([w, p]) => { g.rect(p[0] - .13, p[1] - .13, .26, .26, { fill: 'blue', c: null, r: 5 }); g.text(p[0], p[1] - .5, w, { bold: 1, fs: 16 }); });
          if (s.locked) return;
          const d = [PT.puppy[0] - PT.dog[0], PT.puppy[1] - PT.dog[1]], c = PT[s.c], x = [c[0] + d[0], c[1] + d[1]];
          g.arrow(PT.dog[0], PT.dog[1], PT.puppy[0], PT.puppy[1], { c: 'gold', w: 2.6 }); g.arrow(c[0], c[1], x[0], x[1], { c: 'gold', w: 2.6 });
          g.rect(x[0] - .18, x[1] - .18, .36, .36, { c: 'green', w: 2.5, r: 8 }); g.text(x[0], x[1] + .55, 'x', { bold: 1, c: 'green', fs: 18 });
        },
        info: s => { if (s.locked) return '先猜一猜'; const d = [PT.puppy[0] - PT.dog[0], PT.puppy[1] - PT.dog[1]], c = PT[s.c], x = [c[0] + d[0], c[1] + d[1]], best = Object.entries(PT).filter(([w]) => !['puppy', 'dog', s.c].includes(w)).map(([w, p]) => [w, Math.hypot(p[0] - x[0], p[1] - x[1])]).sort((a, b) => a[1] - b[1])[0]; return `最近的词：<b>${best[0]}</b>，距离 ${fmt(best[1], 2)}` + (best[1] > 2 ? '（太远，这个类比不成立）' : ''); }
      },
      {
        sec: 'D 用与偏见', title: '语料的偏向会被学走',
        why: ['向量只反映语料里谁和谁常在一起。', '机器人用了带偏向的向量，判断也会偏。', '日常：只看过红苹果的小孩以为苹果都是红的｜工业现场：只用一条产线的数据训练，换线就失灵'],
        q: '词向量里的偏见从哪里来？',
        body: '如果语料里 engineer（工程师）多数时候和 he（他）一起出现，向量就会让 engineer 离 he 比离 she（她）近。这叫<b>偏见</b>（bias）：它反映语料的写法，不说明事实上谁能做什么。<br>画面是一个三列的小演示：假设 engineer 和 he、she 共出现 10 次，另和 robot 出现 5 次。拖动 he 占几次。<br>处理办法有调整语料、修正向量和检查下游结果，都不能保证清干净。',
        bodyS: '机器人读什么书，就学什么偏向。书里总说"工程师，他……"，它就以为工程师默认是男的。这是书的问题，它分不出来。',
        one: '向量带着语料的偏向，用之前要检查。', next: '一个词只有一个向量，可有些词有好几个意思。',
        ex: { q: '向量按 (he, she, robot) 排列。engineer = (6, 4, 5)。它和 he = (1, 0, 0) 的余弦？', s: ['点积 6', '长度 √(36+16+25)=√77≈8.775'], a: '约 0.684' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'h', label: '10 次里和 he 几次', min: 0, max: 10, step: 1, val: 8 }],
        draw(g, s) {
          const [a, b] = biasCos(s.h);
          g.text(6, 8.2, `engineer = (${s.h}, ${10 - s.h}, 5)`, { bold: 1, fs: 18 });
          L.hbars(g, .8, 6.6, [['和 he', a, fmt(a, 3), 'blue'], ['和 she', b, fmt(b, 3), 'purple']], { max: 1, lh: 1.6, bw: 7, lw: 2.4 });
          g.text(6, 2, s.h === 5 ? '两边一样近' : s.h > 5 ? '偏向 he' : '偏向 she', { bold: 1, fs: 22, c: 'gold' });
        },
        info: () => '这是为演示造的次数，不是真实语料统计'
      }
    ],
    quiz: [
      { q: '分布假说说的是什么？', o: ['长得像的词意思也相近', '环境相似的词意思也相近', '出现次数多的词意思相近', '词典里排得近的词相近'], a: 1, e: '看的是周围常出现哪些词。' },
      { q: '某个词在全部文章里都出现过，它的 idf 是多少？', o: ['1', '等于文章总数', '0', '无穷大'], a: 2, e: 'N/df 等于 1，对数为 0。' },
      { q: '余弦相似度为什么适合比较词向量？', o: ['它只看方向，词的常见程度影响小', '它只看长度，常见的词会排在前面', '它只数相同的维度，不用做乘法', '它总是给出大于 1 的数，便于排序'], a: 0, e: '向量整体放大几倍，余弦不变。' },
      { q: 'word2vec 的训练标签从哪里来？', o: ['语言学家逐对标注', '从一本同义词词典抄来', '由另一个更大的模型打分', '语料里词和词是否挨着'], a: 3, e: '真挨着的是正例，随机配的是反例。' },
      { q: 'PPMI 把什么改成了 0？', o: ['大于 1 的 PMI', '负的 PMI', '所有虚词的次数', '对角线上的数'], a: 1, e: '负值在小语料里很不可靠。' },
      { q: '关于词向量里的偏见，哪句话对？', o: ['只要向量维数足够高就会消失', '只在基于次数的向量里才出现', '来自语料里词的搭配方式', '是余弦公式本身引入的'], a: 2, e: '学的是语料的写法。' }
    ],
    drills: [
      { q: R`向量 \(\mathbf a=(3,0,4)\)，\(\mathbf b=(4,0,3)\)。求余弦相似度。`, en: 'Compute the cosine similarity of a = (3,0,4) and b = (4,0,3).', s: ['点积 12 + 0 + 12 = 24', '两个长度都是 5', '24 ÷ 25'], a: '0.96' },
      { q: '语料共 100 个词对，目标词出现在 20 对里，邻居词出现在 10 对里，两者一起 8 对。求 PMI（以 2 为底）。', en: 'Out of 100 word pairs, the target occurs in 20, the context word in 10, both together in 8. Compute PMI (base 2).', s: [R`\(P(w,c)=0.08\)`, R`\(P(w)P(c)=0.2\times0.1=0.02\)`, R`\(\log_2 4\)`], a: '2' },
      { q: R`负采样一步：\(\mathbf w=(0,2)\)，正例 \(\mathbf p=(1,0)\)，反例 \(\mathbf n=(0,0)\)，\(\eta=0.1\)。只更新 \(\mathbf p\) 和 \(\mathbf n\)。`, en: 'One negative-sampling step with w = (0,2), positive p = (1,0), negative n = (0,0), learning rate 0.1. Update p and n only.', s: [R`两个点积都是 0，\(\sigma=0.5\)`, R`\(\mathbf p'=(1,0)-0.1\times(-0.5)\times(0,2)=(1,0.1)\)`, R`\(\mathbf n'=(0,0)-0.1\times0.5\times(0,2)=(0,-0.1)\)`], a: 'p = (1, 0.1)，n = (0, −0.1)' },
      { q: '词按 16 和 81 次出现。按次数的 3/4 次方抽反例，只有这两个词时各以多大概率被抽到？', en: 'Two words occur 16 and 81 times. With negative sampling proportional to count^(3/4), what are their probabilities?', s: [R`\(16^{3/4}=8\)`, R`\(81^{3/4}=27\)`, '8/35 和 27/35'], a: '约 0.23 和 0.77' }
    ],
    summary: [
      { t: '分布假说', d: '邻居相似的词，意思相近。' },
      { t: '余弦相似度', d: '只比方向。', f: R`\cos=\frac{\mathbf a\cdot\mathbf b}{|\mathbf a||\mathbf b|}` },
      { t: 'TF-IDF 与 PPMI', d: '给次数加权：突出有区分度、超出巧合的搭配。', f: R`\text{PMI}=\log_2\frac{P(w,c)}{P(w)P(c)}` },
      { t: 'word2vec', d: '用负采样学短向量：正例点积调大，反例调小。' },
      { t: 'GloVe', d: '让点积加偏置拟合共现次数的对数。' },
      { t: '偏见', d: '向量带着语料的偏向，用前检查。' }
    ],
    read: [{ b: 'jm', s: '第 5 章 Embeddings', t: '共现、TF-IDF、PMI、word2vec 和偏见都在这一章。' }]
  });
})();
