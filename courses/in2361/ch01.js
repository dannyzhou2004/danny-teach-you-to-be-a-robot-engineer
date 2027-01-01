/* IN2361 第 1 章：把文字切开。写法 → 切词 → 子词 → 差几步 */
(function () {
  const { fmt, clamp, range, seg } = LA, L = LIB_in2361;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const esc = s => s.replace(/</g, '&lt;');

  /* 一个词片：左下角 (x,y)。返回右边界 */
  const chip = (g, x, y, w, t, o = {}) => {
    g.rect(x, y, w, o.h || .8, { fill: o.c || 'panel', fa: o.c ? (o.fa || .28) : 1, c: o.c || 'line', w: o.lw || 1.5, r: 6 });
    g.text(x + w / 2, y + (o.h || .8) / 2, t, { fs: o.fs || 15, bold: 1, bg: false, mono: o.mono, max: w * g.ux - 6, c: o.tc });
    return x + w;
  };
  /* 按字数给宽度，超出右边就换行。items = [[文字, 颜色]] */
  const flow = (g, items, x0, y, o = {}) => {
    const cw = o.cw || .34, pad = o.pad || .45, gap = o.gap || .18, max = o.max || 11.6, lh = o.lh || 1;
    let x = x0;
    items.forEach(([t, c, fa]) => { const w = Math.max(.6, t.length * cw + pad); if (x + w > max + .01) { x = x0; y -= lh; } chip(g, x, y, w, t, { c, fa, h: o.h, fs: o.fs }); x += w + gap; });
    return y;
  };

  /* —— 第 1、2 步：逐字符比较 —— */
  const CMD = 'bring me the cup';
  const HEARD = ['bring me the cup', 'Bring me the cup!', 'bring me the cups', 'fetch me the cup'];
  const norm = (s, low, punct) => { let t = s; if (low) t = t.toLowerCase(); if (punct) t = t.replace(/[.,!?]/g, ''); return t; };
  const SAID = ['Bring me the cup', 'bring me the cup.', 'BRING ME THE CUP', 'Bring me the cup!', 'bring me the cups'];

  /* —— 第 3 步：词干规则和小词典 —— */
  const FORMS = [['cups', 'cup'], ['walked', 'walk'], ['putting', 'put'], ['brought', 'bring'], ['bring', 'bring']];
  const stem = w => w.endsWith('ing') ? w.slice(0, -3) : w.endsWith('ed') ? w.slice(0, -2) : w.endsWith('s') ? w.slice(0, -1) : w;

  /* —— 第 4 步：词次和词种 —— */
  const SENT = 'put the cup on the table and the spoon in the cup';
  const growth = (() => { const seen = new Set(), P = [[0, 0, 0]]; let n = 0; L.corpus.forEach((s, i) => { L.words(s).forEach(w => { n++; seen.add(w); }); P.push([i + 1, n, seen.size]); }); return P; })();

  /* —— 第 5 步：三种英语切法 —— */
  const EN = "Don't drop Dr. Lee's 3.5-litre jug.";
  const CUTS = [
    s => s.split(' '),
    s => s.match(/\w+|[^\w\s]/g),
    s => s.match(/Dr\.|\w+(?=n't)|n't|'s|\d+(?:\.\d+)?|\w+|[^\w\s]/g)
  ];

  /* —— 第 6 步：中文词典切法 —— */
  const ZH = '把手机拿来';
  const DICT = ['把', '手', '把手', '手机', '机', '拿', '来', '拿来'];
  const fwd = s => { const out = []; let i = 0; while (i < s.length) { let j = s.length; while (j > i + 1 && !DICT.includes(s.slice(i, j))) j--; out.push(s.slice(i, j)); i = j; } return out; };
  const bwd = s => { const out = []; let j = s.length; while (j > 0) { let i = 0; while (i < j - 1 && !DICT.includes(s.slice(i, j))) i++; out.unshift(s.slice(i, j)); j = i; } return out; };

  /* —— 第 7 步：整词、字母、子词 —— */
  const WORDVOCAB = ['cup', 'mat', 'tea', 'pot', 'table'];
  const PIECES = ['cup', 'mat', 'tea', 'pot', 's'];
  const longest = (w, list) => { const out = []; let i = 0; while (i < w.length) { let j = w.length; while (j > i + 1 && !list.includes(w.slice(i, j))) j--; out.push(w.slice(i, j)); i = j; } return out; };

  /* —— 第 8、9 步：子词合并 —— */
  const BPEW = [['cup', 6], ['cups', 3], ['cut', 2], ['map', 4], ['mat', 2]];
  const pairCounts = words => { const m = new Map(); words.forEach(([t, n]) => { for (let i = 0; i + 1 < t.length; i++) { const k = t[i] + ' ' + t[i + 1]; m.set(k, (m.get(k) || 0) + n); } }); return [...m].sort((a, b) => b[1] - a[1]); };
  const merge = (toks, a, b) => { const out = []; for (let i = 0; i < toks.length; i++) { if (toks[i] === a && toks[i + 1] === b) { out.push(a + b); i++; } else out.push(toks[i]); } return out; };
  const HIST = (() => { let words = BPEW.map(([w, n]) => [w.split(''), n]); const H = [{ words, rules: [] }]; for (let k = 0; k < 4; k++) { const [key, n] = pairCounts(words)[0], [a, b] = key.split(' '); words = words.map(([t, c]) => [merge(t, a, b), c]); H.push({ words, rules: [...H[k].rules, [a, b, n]] }); } return H; })();
  const RULES = HIST[4].rules;
  const applyRules = (w, k) => RULES.slice(0, k).reduce((t, [a, b]) => merge(t, a, b), w.split(''));

  /* —— 第 10–12 步：编辑距离 —— */
  const table = (a, b) => { const D = range(a.length + 1, i => range(b.length + 1, j => i === 0 ? j : j === 0 ? i : 0)); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return D; };
  const back = (a, b) => { const D = table(a, b), ops = []; let i = a.length, j = b.length; while (i > 0 || j > 0) { if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { ops.unshift([a[i - 1], b[j - 1], a[i - 1] === b[j - 1] ? '同' : '换']); i--; j--; } else if (i > 0 && D[i][j] === D[i - 1][j] + 1) { ops.unshift([a[i - 1], '—', '删']); i--; } else { ops.unshift(['—', b[j - 1], '插']); j--; } } return ops; };
  const SPO = 'spoon', SOAP = 'soap', DT = table(SPO, SOAP);
  const STEPSW = [['spoon', '原词'], ['soon', '删掉 p'], ['soan', '第二个 o 换成 a'], ['soap', 'n 换成 p']];
  const KNOWN = ['table', 'cable', 'cup', 'cap', 'spoon', 'soap'];

  RCI.chapter(1, {
    title: '把文字切开', en: 'Words and Tokens',
    intro: {
      need: '只要认识英文字母、会数数和做加法。学完本章，机器人拿到一句话能把它整理成统一写法、切成一段段，听错一个字母时还能找回最接近的已知词。',
      goals: ['说出为什么逐字比较听不懂人话，以及归一化各步各丢掉什么', '数出一段文字的词次和词种', '手算两三次子词合并（BPE），并用学到的规则切一个新词', '填一张编辑距离表，读出最少步数', '指出中文分词和英语切词各自的难处']
    },
    steps: [
      {
        sec: 'A 写法', title: '差一个感叹号，指令还在吗',
        g: { q: '机器人的指令表里存着 bring me the cup（把杯子拿给我）。你打进去的是 Bring me the cup!。程序用逐个字符比对的办法查表，结果是？', o: ['查得到，两句意思一样', '查不到，有字符对不上', '查得到，大小写会被忽略'], a: 1, why: '逐字比对只认字符。大写 B 和小写 b 是两个字符，多出来的感叹号也是一个字符。' },
        why: ['机器人最先拿到的是一串字符，意思要靠它自己从字符里挖出来。', '同一句话，人打出来的样子常常不完全一样。', '日常：同一个地址，每个人填法不同｜工业现场：扫码、手输、语音录进来的型号格式各异'],
        q: '机器人怎样判断两句话一样？',
        body: '这门课叫<b>自然语言处理</b>：让计算机处理人说的话和写的字。全课围着一句指令转：Bring me the red cup from the kitchen table, and put it here.（把厨房桌上的红杯子拿给我，再放到这儿。）最省事的办法是拿整句和指令表逐个字符比较。比较的是<b>字符串</b>（string）：长度相同、每个位置的字符都相同，才算一样。<br>结果是同一个意思的多种写法全部失败。本章先把文字整理好，再切开；机器人因此能认出写法不同的同一个词。切换下面的几种说法看看。',
        bodyS: '想象一位只会对暗号的门卫：暗号是"芝麻开门"，你说"芝麻，开门！"，他照样不让进。<br>画面上排是门卫手里的暗号，下排是你实际说的话，一个字一个格。红格就是对不上的地方。门卫不会猜你的意思，他只会一格一格对。',
        one: '逐字比较只认字符，不认意思。', next: '大写、标点这类差别，能不能先抹平再比？',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'v', label: '你打进去的', opts: [[0, '原样'], [1, 'Bring…!'], [2, '…cups'], [3, 'fetch…']], val: 1 }],
        draw(g, s, t) {
          const h = HEARD[s.v], n = Math.max(CMD.length, h.length), c = 11.4 / 18, x0 = 6 - n * c / 2;
          const row = (str, y, other) => range(str.length, i => { const bad = !s.locked && str[i] !== other[i]; chip(g, x0 + i * c, y, c * .94, str[i] === ' ' ? '␣' : str[i], { c: bad ? 'red' : null, fs: 15, h: 1 }); });
          g.text(6, 7.9, '指令表里存着', { bold: 1, c: 'mut' }); row(CMD, 6.5, h);
          g.text(6, 5.5, '你打进去的', { bold: 1, c: 'mut' }); row(h, 4.1, CMD);
          if (!s.locked && t > .4) g.text(6, 2.4, h === CMD ? '完全相同 → 执行' : '有字符对不上 → 听不懂', { bold: 1, fs: 20, c: h === CMD ? 'green' : 'red' });
          if (s.locked) g.text(6, 2.4, '查表结果：？', { bold: 1, fs: 20 });
          g.text(6, 1, '␣ 表示空格', { c: 'mut', fs: 12 });
        },
        info: s => HEARD[s.v] === CMD ? '两串完全一样。' : `两串不一样：<b>${esc(HEARD[s.v])}</b> ≠ <b>${CMD}</b>`
      },
      {
        sec: 'A 写法', title: '先整理，再比较',
        why: ['很多差别不改变指令的意思，可以在比较之前抹掉。', '整理过的文字，指令表只要存一种写法。', '日常：搜索框里打大写小写都能搜到｜工业现场：录入物料编号时系统自动转大写、去空格'],
        q: '哪些写法差别可以先抹掉？',
        body: '把文字整理成统一写法叫<b>归一化</b>（normalization）。两个常用动作：<br>1. <b>大小写折叠</b>（case folding）：全部改成小写。<br>2. <b>去标点</b>：删掉 . , ! ? 这类符号。<br>每个动作都在丢信息。US（United States，美国）和 us（我们）小写后分不开；问号没了，问句和命令也分不开。做什么、做几步，要看任务。打开两个开关，看五种说法里有几种能匹配上。',
        bodyS: '像进门前先把鞋底的泥刮掉：泥（大小写、标点）不影响你是谁。<br>可是刮得太狠会刮掉有用的东西。"US"和"us"一刮就成了同一个词。刮什么，要看你在找什么。',
        one: '归一化抹掉无关差别，代价是丢一些信息。', next: 'cups 和 cup 差一个字母，也是这类差别吗？',
        mis: '归一化做得越多越好。做得越多，丢掉的信息越多：有些任务要靠大写认出人名和地名。',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'low', label: '全部小写', opts: [[0, '关'], [1, '开']], val: 0 }, { type: 'chips', k: 'punct', label: '去标点', opts: [[0, '关'], [1, '开']], val: 0 }],
        draw(g, s) {
          g.text(3.4, 8.5, '说法', { bold: 1, c: 'mut' }); g.text(8.6, 8.5, '整理之后', { bold: 1, c: 'mut' });
          SAID.forEach((x, i) => {
            const y = 7 - i * 1.3, v = norm(x, s.low, s.punct), ok = v === norm(CMD, s.low, s.punct);
            chip(g, .3, y, 5.4, x, { h: 1, fs: 14 }); chip(g, 6.1, y, 4.8, v, { h: 1, fs: 14, c: ok ? 'green' : 'red' });
            g.text(11.45, y + .5, ok ? '✓' : '✗', { bold: 1, fs: 20, c: ok ? 'green' : 'red' });
          });
          g.text(6, .7, `要匹配的指令：${CMD}`, { bold: 1, fs: 14 });
        },
        info: s => `5 种说法里匹配上 <b>${SAID.filter(x => norm(x, s.low, s.punct) === CMD).length}</b> 种`
      },
      {
        sec: 'A 写法', title: '同一个词的不同样子',
        why: ['cup 和 cups 指同一种东西，指令表不该分开存。', '英语靠词尾表示复数和时态，不合并就要把每种样子都记一遍。', '日常：查词典时查原形，不查过去式｜工业现场：故障日志里 failed、fails 要归到同一类'],
        q: 'cups、brought 怎样换回 cup、bring？',
        body: '两种做法：<br><b>词干提取</b>（stemming）：按规则砍词尾。这里的规则是：结尾是 ing 就去掉，否则是 ed 就去掉，否则是 s 就去掉。快，但会砍错。<br><b>词形还原</b>（lemmatization）：查词典，找到词的原形（lemma）。brought → bring 这类不规则变化只有词典能处理。<br>真实的词干提取器规则多得多，能避开一部分错误，但仍然是按规则砍。切换两种做法对比。',
        bodyS: '词干提取像用剪刀：看见尾巴就剪，剪得快，偶尔把脑袋也剪掉（bring 被剪成 br）。<br>词形还原像翻字典：查一下 brought 原来是谁家的孩子。慢一点，但不会认错。',
        one: '砍词尾快但会错；查词典准但要有词典。', next: '整理好之后，一段话里到底有多少个词？',
        note: '这里的词典只有这 5 个词。真实的词形还原还要知道词性：saw 作名词是"锯子"，作动词要还原成 see。',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '做法', opts: [[0, '原样'], [1, '砍词尾'], [2, '查词典']], val: 1 }],
        draw(g, s) {
          g.text(2.2, 8.4, '遇到的词', { bold: 1, c: 'mut' }); g.text(6.2, 8.4, '整理后', { bold: 1, c: 'mut' }); g.text(9.8, 8.4, '应该是', { bold: 1, c: 'mut' });
          FORMS.forEach(([w, base], i) => {
            const y = 7 - i * 1.3, v = s.m === 0 ? w : s.m === 1 ? stem(w) : base;
            chip(g, .7, y, 3, w, { h: 1 }); chip(g, 4.7, y, 3, v, { h: 1, c: v === base ? 'green' : 'red' }); chip(g, 8.7, y, 2.2, base, { h: 1 });
          });
        },
        info: s => `对上 <b>${FORMS.filter(([w, b]) => (s.m === 0 ? w : s.m === 1 ? stem(w) : b) === b).length}</b> / ${FORMS.length} 个`
      },
      {
        sec: 'B 切词', title: '这句话里有几个词',
        g: { q: '一句话 put the cup on the table and the spoon in the cup（把杯子放桌上，勺子放杯子里）。不同的词有几个？', o: ['12 个', '9 个', '8 个'], a: 2, why: '一共出现 12 次，可是 the 出现 4 次、cup 出现 2 次。去掉重复，剩 8 个不同的词。' },
        why: ['后面所有的统计都要数词，先得说清数的是什么。', '词表多大、没见过的词有多常见，都由这两个数决定。', '日常：一本书很厚，用到的字却就几千个｜工业现场：上万条工单里，不同的零件名远少于总次数'],
        q: '"有多少个词"有两种数法，分别是什么？',
        body: '<b>词次</b>（token）：出现几次算几个。<br><b>词种</b>（type）：不同的词有几个，重复只算一次。所有词种放在一起就是<b>词表</b>（vocabulary），大小常记作 \\(|V|\\)。<br>画面下方是 30 句我们自己写的机器人指令。读的句子越多，词次涨得快，词种涨得慢，但一直在涨：总会遇到没见过的词。这个结论只来自这几十句；大语料上也能观察到同样的趋势。拖动句数。',
        bodyS: '数一把硬币：一共几枚是<b>词次</b>，有几种面值是<b>词种</b>。<br>拖滑块多读几句：硬币越来越多，面值的种类涨得慢，可时不时还是会冒出一种新的。机器人永远会碰到没听过的词。',
        one: '词次数总次数，词种数不同的词。', next: '上面默认词已经切好了。到底在哪里下刀？',
        ex: { q: 'the dog saw the cat and the cat ran（狗看见了猫，猫跑了）。词次和词种各是多少？', s: ['逐个数：the, dog, saw, the, cat, and, the, cat, ran，词次 9', '去掉重复：the, dog, saw, cat, and, ran，词种 6'], a: '词次 9，词种 6' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '读了几句指令', min: 1, max: 30, step: 1, val: 8 }],
        draw(g, s) {
          const W = SENT.split(' '), first = w => [...new Set(W)].indexOf(w), col = ['blue', 'green', 'gold', 'purple', 'orange', 'teal', 'pink', 'red'];
          flow(g, W.map(w => [w, s.locked ? null : col[first(w)]]), .4, 8, { max: 11.6 });
          if (s.locked) { g.text(6, 4.6, '不同的词有几个？', { bold: 1, fs: 20 }); return; }
          const [n, tok, typ] = growth[s.n], p = g.panel(0, .4, 1, 1, { x: [0, 31], y: [0, 180], pad: { l: 42, r: 16, t: 12, b: 30 } });
          p.axes({ xt: [10, 20, 30], yt: [50, 100, 150], xl: '句数' });
          p.path(growth.map(r => [r[0], r[1]]), { c: 'blue', w: 2, a: .35 }); p.path(growth.map(r => [r[0], r[2]]), { c: 'gold', w: 2, a: .35 });
          p.path(growth.slice(0, n + 1).map(r => [r[0], r[1]]), { c: 'blue', w: 4 }); p.path(growth.slice(0, n + 1).map(r => [r[0], r[2]]), { c: 'gold', w: 4 });
          p.dot(n, tok, { c: 'blue', r: 6 }); p.dot(n, typ, { c: 'gold', r: 6 });
          p.text(3, 160, `词次 ${tok}`, { c: 'blue', bold: 1, align: 'left' }); p.text(3, 130, `词种 ${typ}`, { c: 'gold', bold: 1, align: 'left' });
        },
        info: s => `读了 ${s.n} 句：词次 <b>${growth[s.n][1]}</b>，词种 <b>${growth[s.n][2]}</b>`
      },
      {
        sec: 'B 切词', title: '按空格切够不够',
        why: ['标点和缩写常常粘在词上。', '切得不一样，后面数出来的数全不一样。', '日常：短信里 don\'t 是一个词还是两个词｜工业现场：型号 M3.5 被拆成 M3、.、5 就查不到零件'],
        q: '英语有空格，直接按空格切行不行？',
        body: '把文字切成一段段<b>词元</b>（token）叫<b>切词</b>（tokenization）。三种切法：<br>按空格：jug. 带着句号，和 jug 成了两个词。<br>标点全拆开：Don\'t 碎成 Don、\'、t，3.5 碎成 3、.、5。<br>规则加例外：Don\'t → Do + n\'t（do 和 not），Lee\'s → Lee + \'s，Dr. 和 3.5 整个保留。<br>切成什么样是约定，不同任务可以不同；同一个系统从头到尾要用同一套。',
        bodyS: '切蛋糕：只沿着现成的缝（空格）切，上面的樱桃和蜡烛（标点）还粘着；见缝就剁，蛋糕成了渣。<br>好的切法是记住几条例外：小数点不能切开，Dr. 里的点不能切开。',
        one: '切词规则要管标点、缩写和数字。', next: '中文连空格都没有，怎么办？',
        note: '这里的规则只够切这一句。真实的切词器用一大串这样的规则和例外表，或者改用后面讲的子词。',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '切法', opts: [[0, '按空格'], [1, '标点全拆'], [2, '规则+例外']], val: 0 }],
        draw(g, s) {
          g.text(6, 8.2, EN, { bold: 1, fs: 17, max: 11.4 * g.ux });
          g.arrow(6, 7.4, 6, 6.4, { c: 'mut' });
          flow(g, CUTS[s.m](EN).map(w => [w, 'blue']), .5, 5, { cw: .36, pad: .55, lh: 1.25, h: .95, max: 11.5 });
        },
        info: s => `切出 <b>${CUTS[s.m](EN).length}</b> 个词元`
      },
      {
        sec: 'B 切词', title: '中文：哪里是词的边界',
        g: { q: '词典里有：把、手、把手、手机、机、拿、来、拿来。规则是从左往右，每次取词典里最长的词。"把手机拿来"会切成什么？', o: ['把 / 手机 / 拿来', '把手 / 机 / 拿来', '把 / 手 / 机 / 拿 / 来'], a: 1, why: '从最左边开始，"把手"比"把"长，所以先拿走"把手"，剩下的"机"只能单独成词。' },
        why: ['中文词之间没有空格，切错一处，意思全变。', '这个小例子说明：只靠词典和固定规则不够。', '日常："南京市长江大桥"类的句子能读出两种意思｜工业现场：语音指令转成文字后，要先分词才能查动作和物体'],
        q: '没有空格时，怎么决定词的边界？',
        body: '中文的这一步叫<b>分词</b>（word segmentation）。一个简单办法是<b>最大匹配</b>：手里有一本词典，从左往右，每次取词典里能匹配上的最长一段。<br>它会错：这句话从左取会得到"把手"（门把手的把手）。从右往左做同样的事，这句碰巧切对，换一句又可能错。现在的系统多靠数据学习，或者直接按字和子词切。考试和文法以英语为主，中文点到这里。',
        bodyS: '像吃一串没分开的糖葫芦：贪心的人每次能咬多长就咬多长。<br>"把手"确实在词典里，也确实更长，于是他一口咬下"把手"，剩下一个孤零零的"机"。换个方向咬试试。',
        one: '中文没有空格，最长匹配会切错。', next: '不管中英文，没见过的词总会出现。怎么办？',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '切法', opts: [[0, '一字一切'], [1, '从左取最长'], [2, '从右取最长']], val: 1 }],
        draw(g, s) {
          g.text(6, 8.2, ZH, { bold: 1, fs: 26 });
          g.text(6, 6.9, '词典：' + DICT.join('、'), { c: 'mut', fs: 14, max: 11.4 * g.ux });
          if (s.locked) { g.text(6, 4, '从左取最长会切成？', { bold: 1, fs: 20 }); return; }
          const P = s.m === 0 ? ZH.split('') : s.m === 1 ? fwd(ZH) : bwd(ZH), W = P.reduce((a, p) => a + p.length * 1.1 + .4, 0) + (P.length - 1) * .25;
          let x = 6 - W / 2; P.forEach(p => { const w = p.length * 1.1 + .4; chip(g, x, 3.8, w, p, { c: s.m === 1 && (p === '把手' || p === '机') ? 'red' : 'blue', h: 1.4, fs: 24 }); x += w + .25; });
          if (s.m === 1) g.text(6, 2.3, '"把手"被当成门把手', { c: 'red', bold: 1, fs: 16 });
          if (s.m === 2) g.text(6, 2.3, '这一句碰巧切对', { c: 'green', bold: 1, fs: 16 });
        },
        info: s => `切出 ${(s.m === 0 ? ZH.split('') : s.m === 1 ? fwd(ZH) : bwd(ZH)).join(' / ')}`
      },
      {
        sec: 'C 子词', title: '没见过的词拆成片',
        why: ['词表再大也装不下所有词：新产品名、复合词、拼错的词都会出现。', '把新词拆成认识的小片，模型就还能读它。', '日常：没见过"云盘"也能从"云"和"盘"猜个大概｜工业现场：新零件型号由已知的系列号和规格号拼成'],
        q: '词表里没有的词，怎么读进来？',
        body: '三种单位：<br><b>整词</b>：词表外的词只能记成一个"不认识"（常写作 UNK），信息全丢。<br><b>单个字母</b>：什么都拼得出来，但序列很长，单个字母几乎没有意思。<br><b>子词</b>（subword）：常见的片段整块保留，少见的词拆成几片。<br>这一步先假设碎片表已经有了：cup、mat、tea、pot、s 和全部字母，从左取最长。下一步讲这张表怎么从数据里学出来。',
        bodyS: '乐高积木。只卖拼好的成品（整词），店里没有的造型你就买不到；只卖最小的颗粒（字母），什么都能拼但要拼很久。<br>最好的办法是备一些常用的组合件，再配少量颗粒。',
        one: '子词让新词拆成认识的几片。', next: '哪些片段值得单独保留？谁来决定？',
        ex: { q: '碎片表：pan、cake、s 和全部字母。新词 pancakes 从左取最长会切成什么？', s: ['从开头看，表里能匹配的最长一段是 pan', '剩下 cakes，开头最长的是 cake', '最后剩 s'], a: 'pan cake s，3 个词元' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '新词', opts: [['teapot', 'teapot'], ['cupmats', 'cupmats']], val: 'teapot' }, { type: 'chips', k: 'u', label: '单位', opts: [[0, '整词'], [1, '字母'], [2, '子词']], val: 0 }],
        draw(g, s) {
          g.text(6, 8.2, `新词：${s.w}`, { bold: 1, fs: 22 });
          g.text(6, 7, `整词表：${WORDVOCAB.join('、')}`, { c: 'mut', fs: 14, max: 11.4 * g.ux });
          g.arrow(6, 6.3, 6, 5.2, { c: 'mut' });
          const P = s.u === 0 ? [WORDVOCAB.includes(s.w) ? s.w : 'UNK'] : s.u === 1 ? s.w.split('') : longest(s.w, PIECES);
          const W = P.reduce((a, p) => a + p.length * .5 + .8, 0) + (P.length - 1) * .15; let x = 6 - W / 2;
          P.forEach(p => { const w = p.length * .5 + .8; chip(g, x, 3.6, w, p, { c: p === 'UNK' ? 'red' : 'blue', h: 1.2, fs: 20 }); x += w + .15; });
          g.text(6, 2.2, s.u === 0 ? '整个词都读不出来' : s.u === 1 ? '读得出，但碎得没有意思' : '读得出，每片都有意思', { bold: 1, fs: 17, c: s.u === 0 ? 'red' : s.u === 1 ? 'gold' : 'green' });
        },
        info: s => `${s.w} → ${s.u === 0 ? 1 : s.u === 1 ? s.w.length : longest(s.w, PIECES).length} 个词元`
      },
      {
        sec: 'C 子词', title: '数一数，谁最常挨在一起',
        g: { q: '语料里：cup 出现 6 次，cups 3 次，cut 2 次，map 4 次，mat 2 次。全部先拆成字母。最先应当合并哪一对相邻字母？', o: ['c 和 u', 'u 和 p', 'm 和 a'], a: 0, why: 'c 后面紧跟 u 的次数是 6+3+2=11；u 后面跟 p 是 6+3=9；m 后面跟 a 是 4+2=6。数的是带次数的总和。' },
        why: ['子词表要从数据里学，不能靠人一个个写。', '这一步就是考试常让手算的子词合并。', '日常：新词、网名天天冒出来，词典收不全｜工业现场：零件编号太多，列不完'],
        q: '子词表怎样从数据里学出来？',
        body: '这个算法叫<b>子词合并</b>（byte pair encoding，BPE）：<br>1. 所有词拆成单个字符。<br>2. 数每一对<b>相邻</b>碎片出现多少次（每个词乘上它的次数）。<br>3. 把最多的一对合成一个新碎片，记下这条合并规则。<br>4. 回到第 2 步，直到合并够次数为止。合并几次是事先定的。<br>按按钮一次做一轮。合并后要重新数：c 和 u 合成 cu 之后，原来的 u p 变成 cu p。',
        bodyS: '派对上总在一起的两个人，登记成"一对"，下次按一个人算。然后重新看：这"一对"又常和谁在一起？<br>按按钮，看画面右边的排行榜，每轮第一名被合并。',
        one: '每轮合并最常见的相邻一对。', next: '规则学好了，一个新词怎么切？',
        ex: { q: '语料只有 no 出现 3 次，not 出现 2 次，on 出现 4 次。第一次合并哪一对？', s: ['相邻对：n o 出现 3+2=5 次，o t 出现 2 次，o n 出现 4 次', '注意顺序：o n 和 n o 是两对不同的相邻对', '最多的是 n o'], a: '合并 n 和 o 成 no' },
        note: '这里省掉了一件事：真实系统会给词的开头或结尾加一个记号，区分"词中间的 up"和"独立的 up"。本页不加记号。两对次数并列时要另定规则，这份语料避开了并列。',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '合并一次', on(s) { s.k = Math.min(4, s.k + 1); } }, { type: 'button', label: '重来', on(s) { s.k = 0; } }],
        init(s) { s.k = 0; },
        draw(g, s) {
          const k = s.locked ? 0 : s.k, H = HIST[k], last = k ? H.rules[k - 1] : null;
          g.text(2.9, 8.5, '语料（词 × 次数）', { bold: 1, c: 'mut' }); g.text(9.2, 8.5, '相邻对的次数', { bold: 1, c: 'mut' });
          H.words.forEach(([T, n], i) => {
            const y = 6.9 - i * 1.25; let x = .3; T.forEach(t => { const w = .5 + t.length * .42; chip(g, x, y, w, t, { c: last && t === last[0] + last[1] ? 'green' : t.length > 1 ? 'blue' : null, h: .95 }); x += w + .08; });
            g.text(5.3, y + .48, `×${n}`, { bold: 1, c: 'gold' });
          });
          if (s.locked) { g.text(9.2, 4.5, '？', { bold: 1, fs: 40 }); return; }
          const P = pairCounts(H.words).slice(0, 5);
          P.forEach(([key, n], i) => { const y = 6.9 - i * 1.1; chip(g, 7, y, 2.6, key.replace(' ', ' + '), { c: i === 0 && k < 4 ? 'gold' : null, h: .9 }); g.rect(9.9, y + .2, n / 11 * 1.3, .5, { fill: i === 0 && k < 4 ? 'gold' : 'blue', c: null, r: 2 }); g.text(9.9 + n / 11 * 1.3 + .4, y + .45, String(n), { bold: 1 }); });
          if (k >= 4) g.text(9.2, 1.1, '已合并 4 次，停', { c: 'mut', bold: 1 });
        },
        info: s => s.k ? `学到的规则：${HIST[s.k].rules.map(([a, b, n], i) => `${i + 1}. ${a}+${b}（${n} 次）`).join('　')}` : '还没有合并。'
      },
      {
        sec: 'C 子词', title: '用学到的规则切新词',
        why: ['训练只做一次，之后每句话都按同一套规则切。', '新词也能切，不需要重新训练。', '日常：学会了偏旁部首，生字也能拆开认｜工业现场：量产时用固定的工艺卡，新订单照着卡走'],
        q: '新词 cupmat（杯垫）不在语料里，怎么切？',
        body: '先把新词拆成字母，再按<b>学到的先后顺序</b>逐条套规则：<br>1. c+u　2. cu+p　3. m+a　4. ma+p<br>每条规则只在两个碎片正好相邻时生效。cupmat → cu p m a t → cup m a t → cup ma t。第 4 条用不上，因为 ma 后面是 t。<br>顺序不能换：第 2 条要等第 1 条先造出 cu。第 7 步临时用过"从左取最长"，子词合并切新词用的是这里的办法。拖滑块，看每条规则做了什么。',
        bodyS: '一张按顺序打勾的清单：先粘 c 和 u，再把 p 粘上去，再粘 m 和 a……<br>轮到某一条时，如果词里没有这对邻居，就跳过。拖滑块看碎片一步步变大。',
        one: '新词按学到的顺序逐条合并。', next: '听错一个字母的词，切开也认不出来。怎么找回它？',
        ex: { q: '用同样的四条规则切 mapcup。', s: ['拆开：m a p c u p', '规则 1（c+u）：m a p cu p', '规则 2（cu+p）：m a p cup', '规则 3（m+a）：ma p cup', '规则 4（ma+p）：map cup'], a: 'map cup，2 个词元' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '新词', opts: [['cupmat', 'cupmat'], ['mapcup', 'mapcup'], ['caps', 'caps']], val: 'cupmat' }, { k: 'n', label: '套用前几条规则', min: 0, max: 4, step: 1, val: 4 }],
        draw(g, s) {
          g.text(6, 8.5, '规则（按学到的顺序）', { bold: 1, c: 'mut' });
          RULES.forEach(([a, b], i) => { const on = i < s.n; chip(g, .5 + i * 2.85, 6.9, 2.5, `${i + 1}. ${a}+${b}`, { c: on ? 'blue' : null, h: 1 }); });
          g.text(6, 5.6, `新词：${s.w}`, { bold: 1, fs: 20 });
          const T = applyRules(s.w, s.n), W = T.reduce((a, t) => a + t.length * .55 + .7, 0) + (T.length - 1) * .2; let x = 6 - W / 2;
          T.forEach(t => { const w = t.length * .55 + .7; chip(g, x, 3, w, t, { c: t.length > 1 ? 'green' : 'gray', h: 1.4, fs: 22 }); x += w + .2; });
        },
        info: s => `${s.w} → <b>${applyRules(s.w, s.n).join(' ')}</b>（${applyRules(s.w, s.n).length} 个词元）`
      },
      {
        sec: 'D 差几步', title: '两个词差多远',
        g: { q: '把 spoon（勺子）改成 soap（肥皂），每次只能插入、删除或替换一个字母。最少几步？', o: ['3 步', '2 步', '4 步'], a: 0, why: '删掉 p，第二个 o 换成 a，n 换成 p：三步。长度差 1，至少要删一个；a 在 spoon 里根本没有，末尾的 n 和 p 也对不上，两步不够。' },
        why: ['人会打错字，语音识别会听错。', '要找"最像的已知词"，先得有个"像不像"的数。', '日常：手机输入法的纠错建议｜工业现场：把手写工单里的零件名对回标准名录'],
        q: '怎样用一个数说明两个词有多像？',
        body: '<b>编辑距离</b>（minimum edit distance）：把一个词改成另一个词最少需要几步。允许三种操作，本课每种记 1：<br><b>插入</b>一个字母、<b>删除</b>一个字母、<b>替换</b>一个字母。相同的字母对上不花钱。<br>有的教材和题目把替换记 2（等于一删一插），考试以题面为准。<br>拖滑块，看 spoon 一步步变成 soap。',
        bodyS: '改错别字的最少笔数。每次只能添一个、划掉一个或改一个。<br>同样两个词可以有很多种改法，距离取最省的那一种。笔数越少，两个词越像。',
        one: '编辑距离是最少的增、删、换次数。', next: '词一长，改法多得数不过来。怎么保证找到最少的？',
        ex: { q: 'hat（帽子）改成 hot（热），最少几步？cat（猫）改成 cart（小车）呢？', s: ['hat 和 hot 只有中间一个字母不同：替换 a 为 o', 'cat 比 cart 少一个字母：在 a 后插入 r'], a: '都是 1 步' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'k', label: '做了几步', min: 0, max: 3, step: 1, val: 3 }],
        draw(g, s) {
          const k = s.locked ? 0 : s.k;
          const tiles = (w, y, col) => { let x = 6 - w.length * 1.3 / 2; w.split('').forEach((ch, i) => { chip(g, x, y, 1.15, ch, { c: col(i), h: 1.3, fs: 24 }); x += 1.3; }); };
          g.text(6, 8.4, '起点', { c: 'mut', bold: 1 }); tiles('spoon', 6.7, () => null);
          if (!s.locked) { const w = STEPSW[k][0], hit = [-1, -1, 2, 3][k]; tiles(w, 3.9, i => i === hit ? 'gold' : null); g.text(6, 5.9, k ? `第 ${k} 步：${STEPSW[k][1]}` : '现在', { bold: 1, c: 'gold' }); }
          g.text(6, 2.9, '目标', { c: 'mut', bold: 1 }); tiles('soap', 1.2, () => 'green');
        },
        info: s => `${STEPSW[s.k][0]}：花了 <b>${s.k}</b> 步`
      },
      {
        sec: 'D 差几步', title: '把小答案记在表里',
        why: ['改法的数目随长度爆炸，逐个试不现实。', '长词的答案能由短一点的词的答案拼出来。', '日常：算长途最短路时记下到每个路口的最短距离｜工业现场：比对两段基因或两条操作记录用的是同一张表'],
        q: '怎样不重复计算就找到最少步数？',
        body: '记 \\(D[i][j]\\) 为"源词前 \\(i\\) 个字母改成目标词前 \\(j\\) 个字母"的最少步数。第一行、第一列好填：从空串变出 \\(j\\) 个字母要插 \\(j\\) 次。其余每格看三个邻居取最小：\\[D[i][j]=\\min\\begin{cases}D[i-1][j]+1&\\text{删}\\\\ D[i][j-1]+1&\\text{插}\\\\ D[i-1][j-1]+c&\\text{换}\\end{cases}\\]两个字母相同时 \\(c=0\\)，否则 \\(c=1\\)。右下角就是答案。这种"记表重用"的办法叫<b>动态规划</b>（dynamic programming）。',
        bodyS: '填一张格子纸。每个格子只问三个邻居：上面的、左边的、左上角的。谁加上这一步的花费最少，就抄谁的。<br>按按钮一格格填，看黄格怎么从三个蓝格里挑。',
        one: '每格 = 三个邻居加花费后的最小值。', next: '表给出了步数。具体是哪几步？',
        hard: '为什么只看三个邻居：最优改法的最后一步只有三种可能。删掉源词第 \\(i\\) 个字母，之前要把前 \\(i-1\\) 个改成目标前 \\(j\\) 个；插入目标第 \\(j\\) 个字母，之前要把前 \\(i\\) 个改成前 \\(j-1\\) 个；把第 \\(i\\) 个换成（或对上）第 \\(j\\) 个，之前是前 \\(i-1\\) 改成前 \\(j-1\\)。前面那段也必须是最优的，否则换成更省的会让总数更小。',
        ex: { q: '把 on 改成 no，编辑距离是多少？', s: ['边界：第一行 0 1 2，第一列 0 1 2', 'o 对 n：min(1+1, 1+1, 0+1)=1；o 对 o：min(2+1, 1+1, 1+0)=1', 'n 对 n：min(1+1, 2+1, 1+0)=1；n 对 o：min(上 1+1, 左 1+1, 左上 1+1)=2'], a: '2' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '填一格', on(s) { s.c = Math.min(20, s.c + 1); } }, { type: 'button', label: '填一行', on(s) { s.c = Math.min(20, (Math.floor(s.c / 4) + 1) * 4); } }, { type: 'button', label: '重来', on(s) { s.c = 0; } }],
        init(s) { s.c = 1; },
        draw(g, s) {
          const cw = 1.25, rh = 1.05, x0 = 2.2, y0 = 7.6, ci = s.c ? Math.floor((s.c - 1) / 4) + 1 : 0, cj = s.c ? (s.c - 1) % 4 + 1 : 0;
          g.text(x0 + cw * 2.9, 8.7, '目标 soap →', { c: 'mut', bold: 1 }); g.text(.7, 4.3, '源\nspoon\n↓', { c: 'mut', bold: 1 });
          range(5, j => g.text(x0 + (j + .5) * cw, y0 + .4, j ? SOAP[j - 1] : '""', { bold: 1, fs: 18, c: j && j === cj ? 'gold' : 'ink' }));
          range(6, i => g.text(x0 - .45, y0 - (i + .5) * rh, i ? SPO[i - 1] : '""', { bold: 1, fs: 18, c: i && i === ci ? 'gold' : 'ink' }));
          range(6, i => range(5, j => {
            const done = i === 0 || j === 0 || (i - 1) * 4 + j <= s.c, cur = i === ci && j === cj, src = s.c && ((i === ci - 1 && j === cj) || (i === ci && j === cj - 1) || (i === ci - 1 && j === cj - 1));
            chip(g, x0 + j * cw, y0 - (i + 1) * rh, cw * .94, done ? String(DT[i][j]) : '', { c: cur ? 'gold' : src ? 'blue' : null, h: rh * .92, fs: 17 });
          }));
          if (s.c === 20) g.text(10.4, 1.9, '右下角\n= 答案', { c: 'green', bold: 1 });
        },
        info: s => { if (!s.c) return '第一行和第一列已经填好。'; const i = Math.floor((s.c - 1) / 4) + 1, j = (s.c - 1) % 4 + 1, c = SPO[i - 1] === SOAP[j - 1] ? 0 : 1; return `\\(D[${i}][${j}]=\\min(${DT[i - 1][j]}+1,\\ ${DT[i][j - 1]}+1,\\ ${DT[i - 1][j - 1]}+${c})=${DT[i][j]}\\)`; }
      },
      {
        sec: 'D 差几步', title: '倒着走，找回最像的词',
        noterm: ['退回'],
        why: ['纠错时要知道改了哪里，还要在词表里挑最近的。', '把前面的工具接起来：机器人听错一个字母也能对回已知词。', '日常：搜索框的"你是不是想找"｜工业现场：扫描识别错一个字符时，从名录里匹配型号'],
        q: '怎样知道改了哪几步，并挑出最近的已知词？',
        body: '从右下角开始，每次问"这个数是从哪个邻居来的"，一路退回左上角，叫<b>回溯</b>（backtrace）。走左上是换或对上，走上是删，走左是插。可能有并列的几条路，步数相同。<br>找最近的词：对词表里每个词都算一次距离，取最小。画面下方是最近那个词的逐位对照。距离只看字母，不懂意思：cup 和 cap 只差一步，东西完全不同。',
        bodyS: '走完迷宫后，沿着自己撒的面包屑走回去，就知道每一步怎么来的。<br>再把手里的"听错的词"和每个认识的词比一比，挑笔数最少的那个。',
        one: '回溯得到操作；取距离最小的词来纠错。', next: '词切好、认出来了。下一个词最可能是什么？',
        mis: '距离最小的词一定是对的。距离只看字母，可能有好几个并列，也可能全都不对，需要上下文来定。',
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '听到的词', opts: [['tabel', 'tabel'], ['spon', 'spon'], ['cop', 'cop']], val: 'tabel' }],
        draw(g, s, t) {
          const D = KNOWN.map(w => [w, table(s.w, w)[s.w.length][w.length]]), min = Math.min(...D.map(d => d[1]));
          g.text(6, 8.5, `听到：${s.w}　和每个已知词的距离`, { bold: 1, fs: 16 });
          D.forEach(([w, d], i) => { const y = 7 - Math.floor(i / 2) * 1.15, x = .6 + (i % 2) * 5.6; chip(g, x, y, 3.6, w, { c: d === min ? 'green' : null, h: .9 }); g.text(x + 4.3, y + .45, String(d), { bold: 1, fs: 19, c: d === min ? 'green' : 'ink' }); });
          const best = D.find(d => d[1] === min)[0], O = back(s.w, best), c = 1.2, x0 = 6 - O.length * c / 2, n = Math.floor(seg(t, .3, 2.3) * O.length + .001);
          const ties = D.filter(d => d[1] === min).map(d => d[0]); if (ties.length > 1) g.text(6, 3.55, `并列：${ties.join(' 和 ')} 距离都是 ${min}`, { bold: 1, c: 'green', fs: 15 });
          g.text(x0 - .9, 2.95, '听到', { c: 'mut', fs: 13 }); g.text(x0 - .9, 1.85, '改成', { c: 'mut', fs: 13 });
          O.forEach(([a, b, op], i) => { const cl = op === '同' ? null : 'gold'; chip(g, x0 + i * c, 2.5, c * .9, a, { c: cl, h: .9 }); chip(g, x0 + i * c, 1.4, c * .9, b, { c: cl, h: .9 }); if (i < n || t > 2.3) g.text(x0 + i * c + c * .45, .75, op, { bold: 1, c: cl || 'mut' }); });
        },
        info: s => { const D = KNOWN.map(w => [w, table(s.w, w)[s.w.length][w.length]]), min = Math.min(...D.map(d => d[1])), b = D.filter(d => d[1] === min).map(d => d[0]); return `最近的是 <b>${b.join('、')}</b>，距离 ${min}${b.length > 1 ? '（并列，画面对照第一个）' : ''}`; }
      }
    ],
    quiz: [
      { q: '归一化时把所有字母改成小写，最主要的代价是什么？', o: ['文本里的词次总数会跟着变少', '程序运行时占用的内存会变大', '靠大小写区分的词会混在一起', '空格分开的两个词会粘成一个'], a: 2, e: '例如 US 和 us 小写后是同一个字符串。改大小写不会增减词，也不会动空格。' },
      { q: '一段话 the box is on the shelf and the key is in the box。下面哪个说法对？', o: ['词次 13，词种 8', '词次 13，词种 13', '词次 8，词种 13', '词次 11，词种 8'], a: 0, e: '逐个数共 13 个词次。去掉重复后只有 the、box、is、on、shelf、and、key、in 这 8 个词种。' },
      { q: '子词合并训练中，选哪一对来合并？', o: ['在词表里出现位置最靠前的一对', '字母表顺序排在最前面的一对', '让合并后碎片长度最长的一对', '按词频加权后相邻次数最多的一对'], a: 3, e: '每个词里的相邻对要乘上这个词的出现次数再相加，取总数最大的一对。位置、字母顺序和长度都不参与。' },
      { q: '两个词的编辑距离是 0，说明什么？', o: ['两个词意思相同但写法可以不同', '两个词的字符序列完全相同', '两个词长度相同但有一个字母不同', '两个词只有第一个字母不一样'], a: 1, e: '距离 0 表示不需要任何插入、删除、替换。编辑距离只看字符，和意思无关。' },
      { q: '词干提取和词形还原的区别，哪句话对？', o: ['前者查词典找原形，后者按规则砍掉词尾', '前者按规则砍掉词尾，后者查词典找原形', '前者只处理动词，后者只处理名词复数', '前者用于中文分词，后者用于英语切词'], a: 1, e: '砍词尾快，但 brought 这类不规则变化砍不出 bring；查词典能处理，代价是要有词典。' },
      { q: '中文分词用从左取最长匹配，主要风险是什么？', o: ['开头凑出一个更长的词，挤坏后面的边界', '词典越大，每个字就越容易被单独切开', '遇到阿拉伯数字时程序一定会停下来', '句子越短，切出的词元数量反而越多'], a: 0, e: '"把手机拿来"里左边先拿走了"把手"，剩下的"机"只能单独成词。' }
    ],
    drills: [
      {
        q: '语料词频：pan 5 次，pans 2 次，pot 4 次，can 3 次，dot 2 次。用子词合并（BPE）做前 3 次合并（不加词尾记号），再用这 3 条规则切新词 pancot。', en: 'Corpus counts: pan 5, pans 2, pot 4, can 3, dot 2. Run the first 3 BPE merges (no end-of-word symbol), then segment the new word "pancot" with these 3 rules.',
        s: ['拆成字母后数相邻对：a n = 5+2+3 = 10，p a = 5+2 = 7，o t = 4+2 = 6，p o = 4，c a = 3', '第 1 次合并 a+n → an。重新数：p an = 7，o t = 6，p o = 4，c an = 3', '第 2 次合并 p+an → pan。重新数：o t = 6，p o = 4，c an = 3', '第 3 次合并 o+t → ot', '切 pancot：p a n c o t → p an c o t → pan c o t → pan c ot'], a: '规则 a+n、p+an、o+t；pancot → pan c ot'
      },
      {
        q: '求 bowl 改成 blow 的编辑距离（插入、删除、替换各记 1），并给出一种改法。', en: 'Compute the minimum edit distance from "bowl" to "blow" (insertion, deletion and substitution cost 1 each) and give one edit sequence.',
        s: ['第一行、第一列：0 1 2 3 4', '逐行填表，第 b 行：1 0 1 2 3', '第 o 行：2 1 1 1 2', '第 w 行：3 2 2 2 1', '第 l 行：4 3 2 3 2，右下角是 2', '回溯：删掉末尾的 l，在 b 后面插入 l'], a: '距离 2：插入 l、删掉末尾 l'
      },
      {
        q: '句子 "The cup is next to the other cup, and the lid is on the cup." 先全部小写、去掉逗号和句号，再数词次和词种。', en: 'Lowercase the sentence "The cup is next to the other cup, and the lid is on the cup.", remove the comma and the period, then count tokens and types.',
        s: ['整理后：the cup is next to the other cup and the lid is on the cup', '逐个数：15 个词次', '不同的词：the、cup、is、next、to、other、and、lid、on'], a: '词次 15，词种 9'
      },
      {
        q: '按这套规则切 "I can\'t pay Mr. Fox\'s $4.50 bill."：Mr. 整个保留；can\'t 切成 ca 和 n\'t；\'s 单独成词元；带小数点的数整个保留；其余标点和符号单独成词元。和只按空格切相比，各有几个词元？', en: 'Tokenize "I can\'t pay Mr. Fox\'s $4.50 bill." with these rules: keep "Mr." whole; split "can\'t" into "ca" and "n\'t"; make "\'s" its own token; keep decimal numbers whole; every other punctuation mark or symbol is its own token. How many tokens do you get, and how many with whitespace splitting only?',
        s: ['按空格：I | can\'t | pay | Mr. | Fox\'s | $4.50 | bill.', '按规则：I | ca | n\'t | pay | Mr. | Fox | \'s | $ | 4.50 | bill | .', '分别数一数'], a: '按空格 7 个，按规则 11 个'
      }
    ],
    summary: [
      { t: '归一化', d: '大小写、标点、词形整理成统一写法；每一步都丢一点信息。' },
      { t: '词次与词种', d: '总出现次数和不同词的个数；词表大小随语料一直增长。' },
      { t: '切词', d: '英语要管标点缩写数字；中文没有空格，最长匹配会切错。' },
      { t: '子词合并', d: '反复合并最常相邻的一对；新词按学到的顺序套规则。' },
      { t: '编辑距离', d: '三个邻居取最小，右下角是答案，回溯得到操作。', f: 'D[i][j]=\\min(D[i-1][j]+1,\\,D[i][j-1]+1,\\,D[i-1][j-1]+c)' }
    ],
    read: [
      { b: 'jm', s: '第 2 章 Words and Tokens，2.4 节', t: '子词合并的训练和编码' },
      { b: 'jm', s: '第 2 章 Words and Tokens，2.9 节', t: '最小编辑距离和动态规划表' }
    ]
  });
})();
