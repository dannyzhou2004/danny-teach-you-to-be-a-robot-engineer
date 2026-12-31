RCI.course({
  id: 'in2361', code: 'IN2361', title: '自然语言处理', en: 'Natural Language Processing', color: '#3b3f9e', version: 1,
  intro: '人对机器人说一句 "Bring me the red cup from the kitchen table, and put it here."（把厨房桌上的红杯子拿给我，再把它放在这儿）。机器人要听懂它，得先切开文字、猜词、分清词性和句子结构、弄明白 it 指什么。这门课一章解决一个麻烦。',
  exam: '笔试 120 分钟：考能不能理解并复述现代自然语言处理的基本概念、算法和模型。学期中每个主题给一批自测练习题，考试从里面出一部分，另加新题；学期末有补考。能带什么、能不能用计算器：没查到，以当期公告为准',
  source: { name: 'TUMonline 模块描述 IN2361（2026-12-31 查阅）', url: 'https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1493755' },
  books: {
    jm: { a: 'Daniel Jurafsky, James H. Martin', t: 'Speech and Language Processing', e: '第 3 版草稿，作者网站免费；章节号按 2026-08-19 版（以后版本章号可能变）', url: 'https://web.stanford.edu/~jurafsky/slp3/', free: true }
  },
  chapters: [
    { title: '把文字切开', en: 'Words and Tokens' },
    { title: '猜下一个词', en: 'N-gram Language Models' },
    { title: '情感分析', en: 'Sentiment Analysis' },
    { title: '词性标注', en: 'Part-of-Speech Tagging' },
    { title: '命名实体识别', en: 'Named Entity Recognition' },
    { title: '形式文法', en: 'Formal Grammars' },
    { title: '句法分析', en: 'Constituency Parsing' },
    { title: '依存分析', en: 'Dependency Parsing' },
    { title: '词向量', en: 'Word Embeddings' },
    { title: '词义消歧', en: 'Word Sense Disambiguation' },
    { title: '神经网络与预训练', en: 'Neural Networks and Pretraining' },
    { title: '谁对谁做了什么', en: 'Semantic Roles and Information Extraction' },
    { title: '指代消解', en: 'Coreference Resolution' },
    { title: '机器翻译', en: 'Machine Translation' },
    { title: '大语言模型与综合', en: 'Large Language Models and Wrap-up' }
  ],
  /* 官方条目逐条列，原文来自模块描述；ch 是讲它的章号 */
  syllabus: [
    { off: 'Text Normalization, Tokenization, N-Grams', zh: '文本归一化、切词、N 元语法', ch: [1, 2] },
    { off: 'Part-of-Speech-Tagging', zh: '词性标注', ch: [4] },
    { off: 'Formal grammars for English and related approaches', zh: '英语的形式文法和相关方法', ch: [6] },
    { off: 'Syntactic, Statistical and Dependency Parsing', zh: '句法、统计与依存分析', ch: [7, 8] },
    { off: 'Word Embeddings (Word2Vec, GloVe etc.)', zh: '词向量（Word2Vec、GloVe 等）', ch: [9] },
    { off: 'Word Sense Disambiguation', zh: '词义消歧', ch: [10] },
    { off: 'Sentiment Analysis', zh: '情感分析', ch: [3] },
    { off: 'Information Extraction', zh: '信息抽取', ch: [12] },
    { off: 'Semantic Role Labelling', zh: '语义角色标注', ch: [12] },
    { off: 'Co-Reference Resolution', zh: '指代消解', ch: [13] },
    { off: 'Named Entity Recognition and Classification', zh: '命名实体识别与分类', ch: [5] },
    { off: 'Machine Translation', zh: '机器翻译', ch: [14] },
    { off: 'Modern Neural Network approaches', zh: '现代神经网络方法', ch: [11, 15] }
  ],
  beyond: '第 1 章的编辑距离、第 1 章对中文没有空格的简单处理、第 15 章的综合任务（把一句话变成机器人的步骤），官方条目没有逐字列出：前两个是归一化和切词里绕不开的工具，后一个把全课串到机器人身上。'
});

/* 本课多章共用的小语料（自己写的机器人指令，只有 30 句，结论只对它成立） */
window.LIB_in2361 = (function () {
  const L = {};
  L.corpus = [
    'bring me the red cup', 'bring me the blue cup', 'put the cup on the table', 'put the cup here', 'take the spoon to the kitchen',
    'bring the red plate to me', 'put the plate on the shelf', 'find the blue box', 'open the drawer', 'close the drawer',
    'put the spoon in the drawer', 'bring me a glass of water', 'take the cup from the table', 'put it next to the sink', 'clean the table in the kitchen',
    'bring me the green apple', 'put the apple in the bowl', 'move the chair to the window', 'turn off the lamp', 'pick up the red ball',
    'give the ball to the child', 'take the book to the office', 'put the book on the desk', 'find my keys', 'water the small plant',
    'bring the towel from the bathroom', 'hang the towel on the hook', 'carry the basket upstairs', 'wipe the sticky floor', 'fill the kettle with water'
  ];
  /* 切词：小写，只留字母和数字 */
  L.words = s => s.toLowerCase().match(/[a-z0-9]+/g) || [];
  /* 画面：一个词片，左下角 (x,y)。c = 底色颜色名 */
  L.chip = (g, x, y, w, t, o = {}) => {
    const h = o.h || .8;
    g.rect(x, y, w, h, { fill: o.c || 'panel', fa: o.c ? (o.fa || .28) : 1, c: o.c || 'line', w: o.lw || 1.5, r: 6, a: o.a });
    g.text(x + w / 2, y + h / 2, t, { fs: o.fs || 15, bold: 1, bg: false, max: w * g.ux - 6, c: o.tc, a: o.a });
    return x + w;
  };
  /* 一行词片，整行居中于 cx。items = [[文字, 颜色]] */
  L.row = (g, items, cx, y, o = {}) => {
    const cw = o.cw || .3, pad = o.pad || .5, gap = o.gap == null ? .15 : o.gap, ws = items.map(([t]) => Math.max(o.min || .7, String(t).length * cw + pad));
    const W = ws.reduce((a, b) => a + b, 0) + gap * (items.length - 1), k = Math.min(1, (o.max || 11.6) / W); let x = cx - W * k / 2;
    const at = [];
    items.forEach(([t, c], i) => { L.chip(g, x, y, ws[i] * k, t, { c, h: o.h, fs: o.fs }); at.push([x, x + ws[i] * k]); x += (ws[i] + gap) * k; });
    return at;
  };
  /* 多词片居中换行 */
  L.flow2 = (g, items, cx, y, o = {}) => { const max = o.max || 11.4, cw = .3, pad = .5; let line = [], lines = [line], W = 0; items.forEach(it => { const w = Math.max(.7, it[0].length * cw + pad) + .15; if (W + w > max && line.length) { line = []; lines.push(line); W = 0; } line.push(it); W += w; }); lines.forEach((ln, i) => L.row(g, ln, cx, y - i * 1.2, { h: 1, fs: 16 })); };
  /* 横条图：items = [[名字, 数值, 右侧文字, 颜色]]，x/y 为左上角 */
  L.hbars = (g, x, y, items, o = {}) => {
    const lh = o.lh || 1, lw = o.lw || 2.4, bw = o.bw || 6, max = o.max || Math.max(...items.map(r => r[1]), 1e-9);
    items.forEach(([name, v, txt, c], i) => {
      const yy = y - i * lh;
      g.text(x + lw - .25, yy - lh / 2, name, { bold: 1, align: 'right', fs: o.fs || 15, max: (lw - .2) * g.ux });
      g.rect(x + lw, yy - lh * .82, Math.max(.04, bw * v / max), lh * .64, { fill: c || 'blue', fa: .8, c: null, r: 3 });
      g.text(x + lw + Math.max(.04, bw * v / max) + .2, yy - lh / 2, txt == null ? String(v) : txt, { bold: 1, align: 'left', fs: o.fs || 15 });
    });
  };
  /* N 元计数：句子前补 n-1 个 <s>，后面加 </s> */
  L.grams = (sents, n) => {
    const C = new Map(), H = new Map();
    sents.forEach(s => {
      const w = [...Array(Math.max(1, n - 1)).fill('<s>'), ...L.words(s), '</s>'];
      for (let i = Math.max(1, n - 1); i < w.length; i++) {
        const h = w.slice(i - n + 1, i).join(' '), k = h + '|' + w[i];
        C.set(k, (C.get(k) || 0) + 1); H.set(h, (H.get(h) || 0) + 1);
      }
    });
    return { C, H, n };
  };
  /* 历史 h 后面各个词的次数，从多到少 */
  L.next = (M, h) => [...M.C].filter(([k]) => k.startsWith(h + '|')).map(([k, v]) => [k.slice(h.length + 1), v]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  /* 第 2 章手算用的 5 句小语料 */
  L.mini = ['bring me the cup', 'bring me the spoon', 'put the cup here', 'take the cup', 'give me the plate'];
  /* 不在 30 句里的新句子，用来数"没见过" */
  L.fresh = ['bring me the red ball', 'put the book on the shelf', 'take the blue plate to the sink', 'open the box on the table', 'give me the green cup', 'move the basket to the office'];
  /* 第 6–8 章画句法树 */
  L.CAT = { S: 'ink', Adj: 'teal', VP: 'gold', NP: 'blue', PP: 'purple', V: 'gold', P: 'purple', Det: 'gray', N: 'blue' };
  /* 树：[类别, 子树…]，叶子是 [类别, '词'] */
  L.leaves = t => (typeof t[1] === 'string' ? 1 : t.slice(1).reduce((a, c) => a + L.leaves(c), 0));
  L.depth = t => (typeof t[1] === 'string' ? 1 : 1 + Math.max(...t.slice(1).map(L.depth)));
  L.layout = (t, x0, x1, top, bot) => {
    const n = L.leaves(t), D = L.depth(t), w = (x1 - x0) / n, dy = (top - bot) / D, out = [];
    let k = 0;
    const go = (node, d) => {
      if (typeof node[1] === 'string') { const it = { lab: node[0], word: node[1], x: x0 + w * (k + .5), y: top - d * dy, wy: bot, kids: [] }; k++; out.push(it); return it; }
      const kids = node.slice(1).map(c => go(c, d + 1)), it = { lab: node[0], x: (kids[0].x + kids[kids.length - 1].x) / 2, y: top - d * dy, kids }; out.push(it); return it;
    };
    go(t, 0); return out;
  };
  L.tree = (g, t, x0, x1, top, bot, o = {}) => {
    const it = L.layout(t, x0, x1, top, bot);
    it.forEach(n => { n.kids.forEach(c => g.line(n.x, n.y - .2, c.x, c.y + .25, { c: 'line', w: 1.8 })); if (n.word) g.line(n.x, n.y - .2, n.x, n.wy + .25, { c: 'line', w: 1.8, dash: [3, 4] }); });
    it.forEach((n, i) => { g.text(n.x, n.y, n.lab, { bold: 1, fs: o.fs || 13, c: o.hl && o.hl(n, i) ? 'green' : L.CAT[n.lab] || 'ink' }); if (n.word) g.text(n.x, n.wy, n.word, { fs: o.wf || 13, bold: 1 }); });
    return it;
  };
  return L;
})();
