/* IN2361 第 4 章：词性标注。词性 → 隐马尔可夫模型 → 维特比 → 对数和生词 */
(function () {
  const { fmt, range, seg } = LA, L = LIB_in2361, chip = L.chip;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const TG = ['V', 'D', 'N'], ZH = { V: '动词', D: '限定词', N: '名词' }, TC = { V: 'gold', D: 'purple', N: 'blue' };
  const PI = { V: .2, D: .1, N: .7 };
  const A = { V: { V: .1, D: .6, N: .3 }, D: { V: .1, D: 0, N: .9 }, N: { V: .5, D: .3, N: .2 } };
  const B = { water: { V: .2, D: 0, N: .1 }, the: { V: 0, D: .5, N: 0 }, plant: { V: .1, D: 0, N: .2 } };
  const WORDS = ['water', 'the', 'plant'];
  /* 维特比：v[t][标签] 和来路 bp[t][标签] */
  const viterbi = (words, pi, a, b, tags) => {
    const v = [], bp = [];
    words.forEach((w, t) => {
      v.push({}); bp.push({});
      tags.forEach(k => {
        if (!t) { v[0][k] = pi[k] * b[w][k]; return; }
        let best = tags[0]; tags.forEach(j => { if (v[t - 1][j] * a[j][k] > v[t - 1][best] * a[best][k]) best = j; });
        bp[t][k] = best; v[t][k] = v[t - 1][best] * a[best][k] * b[w][k];
      });
    });
    let last = tags[0]; tags.forEach(k => { if (v[words.length - 1][k] > v[words.length - 1][last]) last = k; });
    const path = [last]; for (let t = words.length - 1; t > 0; t--) path.unshift(bp[t][path[0]]);
    return { v, bp, path };
  };
  const VT = viterbi(WORDS, PI, A, B, TG);
  const num = x => x === 0 ? '0' : String(+x.toPrecision(3));
  /* 表格格子的位置 */
  const cx = t => 3.9 + t * 3, cy = i => 6 - i * 1.9;
  const header = g => { WORDS.forEach((w, t) => g.text(cx(t), 7.9, w, { bold: 1, fs: 18 })); TG.forEach((k, i) => g.text(1.2, cy(i), `${k}\n${ZH[k]}`, { bold: 1, fs: 14, c: TC[k] })); };
  const cell = (g, t, i, text, o = {}) => chip(g, cx(t) - 1.05, cy(i) - .55, 2.1, text, { h: 1.1, fs: 17, c: o.c, lw: o.lw, fa: o.fa });
  const tagrow = (g, words, tags, y, o = {}) => { words.forEach((w, t) => { const x = 6 + (t - (words.length - 1) / 2) * 3.2; chip(g, x - 1.3, y, 2.6, w, { h: 1, fs: 19 }); if (tags[t]) chip(g, x - 1.3, y - 1.25, 2.6, `${tags[t]} ${ZH[tags[t]]}`, { h: .95, c: TC[tags[t]] || null, fs: 14 }); }); };

  RCI.chapter(4, {
    title: '词性标注', en: 'Part-of-Speech Tagging',
    intro: {
      need: '第 2 章的条件概率、连乘和对数。学完本章，机器人能分清一句话里的 water 是"水"还是"浇水"，才知道要不要去浇。',
      goals: ['说出几种词性以及为什么同一个词有多种', '从带标签语料数出转移和发射概率', '手算一条标签序列的分数', '手算维特比表并回溯出最优标签序列', '说出生词怎么猜词性']
    },
    steps: [
      {
        sec: 'A 词性', title: '同一个 book，不同的活',
        g: { q: '两句话：I read a book（我读一本书）和 Book a table（订一张桌子）。第二句里的 Book 是什么词性？', o: ['名词，指一本书', '动词，意思是预订', '限定词，指某一张'], a: 1, why: '它后面跟着 a table，是让人去做的动作，是动词。同一个拼写，词性要看它在句子里干什么。' },
        why: ['机器人听到一句话，要知道哪个词是动作、哪个是东西。', '词性是后面句法分析的第一层。', '日常：中文"锁"可以是一把锁，也可以是上锁｜工业现场：指令里 park 可能是停车，也可能是公园'],
        q: '同一个词在不同句子里，词性会不同吗？',
        body: '<b>词性</b>（part of speech，POS）是词在句子里扮演的语法角色。给每个词标上词性叫<b>词性标注</b>（POS tagging）。难点在<b>歧义</b>：book 可以是名词也可以是动词。<br>看上下文才能定：a 后面多半是名词，句首的祈使句多半是动词。画面切换两句话看标签。',
        bodyS: '同一个演员，在这部戏里演医生，在那部戏里演病人。词也一样，演什么角色要看剧本（这一句话）。',
        one: '词性取决于上下文，同一个词可能有几种。', next: '词性到底有哪几类？',
        ex: { q: 'I will book a flight 和 This book is red 里的 book 分别是什么？', s: ['will 后面跟动词原形', 'This 后面跟名词'], a: '动词；名词' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [[0, '读书'], [1, '订桌子']], val: 1 }],
        draw(g, s) {
          const W = s.s ? ['book', 'a', 'table'] : ['read', 'a', 'book'], T = ['V', 'D', 'N'];
          g.text(6, 8.1, s.s ? 'Book a table.（订一张桌子。）' : 'I read a book.（我读一本书。）', { bold: 1, fs: 16, max: 11.4 * g.ux });
          W.forEach((w, t) => { const x = 6 + (t - 1) * 3.2; chip(g, x - 1.3, 5.2, 2.6, w, { h: 1.1, fs: 22, c: w === 'book' ? 'gold' : null }); });
          if (s.locked) { g.text(6, 2.8, 'book 在这里是什么词性？', { bold: 1, fs: 20, max: 11.4 * g.ux }); return; }
          W.forEach((w, t) => { const x = 6 + (t - 1) * 3.2; chip(g, x - 1.3, 3.5, 2.6, `${T[t]} ${ZH[T[t]]}`, { h: 1, c: TC[T[t]], fs: 15 }); });
          g.text(6, 1.8, s.s ? '句首祈使：book 是动作' : 'a 后面跟名词', { c: 'mut', bold: 1 });
        }
      },
      {
        sec: 'A 词性', title: '给每个词贴一个标签',
        why: ['要先有一套固定的标签，模型才能数数。', '考试里会给标签集，让你按它标。', '日常：图书分类号有固定的一套｜工业现场：零件分类代码要统一'],
        q: '常见的词性有哪些？',
        body: '本课用通用词性标签（Universal POS tags）里的几个：<br><b>NOUN</b> 名词（cup 杯子）　<b>VERB</b> 动词（bring 拿来）<br><b>ADJ</b> 形容词（red 红）　<b>ADV</b> 副词（slowly 慢慢地）<br><b>DET</b> <b>限定词</b>（the、a，指明哪一个）<br><b>ADP</b> <b>介词</b>（on、from，表示位置方向）<br><b>PRON</b> <b>代词</b>（it、me，代替名词）<br>考试也可能用别的标签集（如 NN、VB、DT）。点标签看例词。',
        bodyS: '给句子里的每个词发一个胸牌：名词、动词、形容词……胸牌写好了，后面分析句子就知道谁是谁。',
        one: '名、动、形、副、限定、介、代是常见词性。', next: '最省事的自动标法是什么？',
        ex: { q: 'Put it on the red table 逐词标词性。', s: ['Put 动词 VERB，it 代词 PRON', 'on 介词 ADP，the 限定词 DET', 'red 形容词 ADJ，table 名词 NOUN'], a: 'VERB PRON ADP DET ADJ NOUN' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'p', label: '看哪个标签', opts: [['NOUN', '名词'], ['VERB', '动词'], ['DET', '限定词'], ['ADP', '介词']], val: 'DET' }],
        draw(g, s) {
          const S = [['Put', 'VERB'], ['it', 'PRON'], ['on', 'ADP'], ['the', 'DET'], ['red', 'ADJ'], ['table', 'NOUN']];
          g.text(6, 8.2, 'Put it on the red table.（把它放到红桌子上。）', { bold: 1, fs: 14, max: 11.4 * g.ux });
          S.forEach(([w, t], i) => { const x = .25 + i * 1.95; chip(g, x, 5.6, 1.8, w, { h: 1.1, c: t === s.p ? 'gold' : null, fs: 18 }); chip(g, x, 4.3, 1.8, t, { h: .95, c: t === s.p ? 'gold' : null, fs: 14 }); });
          const E = { NOUN: ['名词', 'cup、table、water'], VERB: ['动词', 'bring、put、water'], DET: ['限定词', 'the、a、this'], ADP: ['介词', 'on、from、to'] }[s.p];
          g.text(6, 2.6, E[0], { bold: 1, fs: 24, c: 'gold' }); g.text(6, 1.4, `例词：${E[1]}`, { fs: 16 });
        }
      },
      {
        sec: 'A 词性', title: '最省事的办法',
        g: { q: '语料里 water 作名词 8 次、作动词 2 次。规则是"每个词总选它最常见的词性"。water the plant（给植物浇水）里的 water 会标成什么？', o: ['名词，因为次数多', '动词，因为后面是 the', '不标，需要人来判'], a: 0, why: '规则只看 water 自己的统计，永远给名词，看不到后面的 the。' },
        why: ['先要一个最笨的基线，才知道复杂模型好在哪。', '基线能得几分，不试一下不知道。', '日常：做难事之前，先看看最省力的做法能走多远｜工业现场：上新系统前，先记下老办法的成绩'],
        q: '只用每个词自己的统计能做到多好？',
        body: '<b>最常见标签基线</b>（most frequent tag baseline）：每个词标它在训练语料里出现最多的词性。简单，且很难打败得多。<br>它错在不看上下文：water 一律标名词。要纠正，就得把前后的标签也算进去。拖名词和动词次数看选择。',
        bodyS: '像一个只凭名声判断人的人：water 出名的是"水"，那就永远当它是水。偶尔它在浇花，他还当它是一杯水。',
        one: '基线不看上下文，多词性的词会标错。', next: '怎样把"前一个词的词性"也考虑进来？',
        ex: { q: '语料里 park 作名词 3 次、动词 9 次。基线标什么？', s: ['动词次数多'], a: '动词' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: 'water 作名词的次数', min: 0, max: 10, step: 1, val: 8 }, { k: 'v', label: 'water 作动词的次数', min: 0, max: 10, step: 1, val: 2 }],
        draw(g, s) {
          g.text(6, 8.2, 'water 在语料里被标成', { bold: 1 });
          L.hbars(g, 1.2, 7.2, [['名词 N', s.n, String(s.n), 'blue'], ['动词 V', s.v, String(s.v), 'gold']], { max: 10, bw: 6.5, lw: 3, lh: 1.4 });
          if (s.locked) { g.text(6, 2.5, '基线会标成？', { bold: 1, fs: 22 }); return; }
          const t = s.n >= s.v ? 'N' : 'V';
          g.text(6, 2.5, `基线给 water 标：${t} ${ZH[t]}`, { bold: 1, fs: 22, c: TC[t] });
        }
      },
      {
        sec: 'B 模型', title: '词性之间爱跟着谁',
        why: ['上下文从哪里来？从"前一个标签"来。', '限定词后面多半是名词，这个规律能数出来。', '日常："的"后面多半是名词｜工业现场：某道工序后面常跟着哪道'],
        q: '前一个词性怎样影响下一个？',
        body: '<b>转移概率</b>（transition）：前一个标签是 \\(t_{i-1}\\) 时，当前标签是 \\(t_i\\) 的概率，\\(P(t_i\\mid t_{i-1})\\)。从带标签语料里数数得到，第 2 章的二元模型换了对象：词换成标签。每一行加起来是 1。<br>画面里 V = 动词，D = 限定词，N = 名词。第一个词另有<b>初始概率</b> \\(\\pi\\)（句子从某标签开头的概率）。切换上一行。',
        bodyS: '认识几个同事的习惯：这个人进门后通常先开灯，那个人通常先倒水。转移概率就是"谁后面常跟着谁"。',
        one: '转移概率：上一个标签到下一个标签。', next: '标签定了，为什么选中这个词？',
        ex: { q: '语料里 DET 出现 20 次，后面接 NOUN 16 次。\\(P(\\text{NOUN}\\mid\\text{DET})\\)？', s: ['16/20'], a: '0.8' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'p', label: '上一个标签', opts: [['V', '动词'], ['D', '限定词'], ['N', '名词']], val: 'D' }],
        draw(g, s) {
          g.text(6, 8.3, `上一个是 ${s.p}（${ZH[s.p]}）时，下一个是`, { bold: 1, fs: 15, max: 11.4 * g.ux });
          L.hbars(g, 1, 7, TG.map(k => [`${k} ${ZH[k]}`, A[s.p][k], num(A[s.p][k]), TC[k]]), { max: 1, bw: 6.5, lw: 3.4, lh: 1.5 });
          g.text(6, 1.6, `三个加起来 = ${fmt(TG.reduce((a, k) => a + A[s.p][k], 0), 1)}`, { bold: 1 });
        }
      },
      {
        sec: 'B 模型', title: '标签定了，吐出哪个词',
        why: ['模型还要解释看到的词。', '同一标签下各词的常见程度不同。', '日常：先定菜系，再看点哪道菜｜工业现场：先定故障类型，再看它产生什么读数'],
        q: '标签怎样对应到词？',
        body: '<b>发射概率</b>（emission）：某个标签之下出现某个词的概率，\\(P(w\\mid t)\\)。分母是这个标签出现的总次数，例如 \\(P(\\text{water}\\mid\\text{V})=C(\\text{water, V})/C(\\text{V})\\)。注意方向：是"给定词性，出哪个词"，不是反过来。<br>把标签当看不见的<b>状态</b>、词当看到的<b>观测</b>、只看前一个状态，就是<b>隐马尔可夫模型</b>（hidden Markov model，HMM）。画面里只列了 3 个词的发射值，其余分给了别的词。',
        bodyS: '你看不见别人心里想的是哪类词（状态），只能听见说出来的词（观测）。发射概率就是"想的是这一类时，说出这个词的机会"。',
        one: '发射概率：标签吐出词。HMM = 隐状态 + 观测。', next: '给一整串标签，怎么算它有多合理？',
        ex: { q: '语料里 V 出现 50 次，其中 water 占 10 次。\\(P(\\text{water}\\mid\\text{V})\\)？', s: ['10/50'], a: '0.2' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '看到的词', opts: [['water', 'water'], ['the', 'the'], ['plant', 'plant']], val: 'water' }],
        draw(g, s) {
          g.text(6, 8.3, `P(${s.w} | 标签)`, { bold: 1, fs: 18 });
          L.hbars(g, 1, 7, TG.map(k => [`${k} ${ZH[k]}`, B[s.w][k], num(B[s.w][k]), TC[k]]), { max: .6, bw: 6.5, lw: 3.4, lh: 1.5 });
          g.text(6, 1.6, '竖着读：同一个词，各标签给它的机会', { c: 'mut', fs: 13, max: 11.4 * g.ux });
        }
      },
      {
        sec: 'B 模型', title: '一条标签序列得几分',
        why: ['要挑最合理的标签串，先得能给任一串打分。', '考试常直接让算一条序列。', '日常：把一条路线每段的通过率相乘｜工业现场：一条工艺路线每步良率连乘'],
        q: '给定词串和一串标签，分数怎么算？',
        body: '把转移和发射逐词相乘：\\[P=\\pi_{t_1}P(w_1\\mid t_1)\\prod_{i=2}^{n}P(t_i\\mid t_{i-1})P(w_i\\mid t_i)\\]例：water the plant 标 V D N：\\(0.2\\times0.2\\times0.6\\times0.5\\times0.9\\times0.2=0.00216\\)。任何一项为 0，整串为 0。切换三个标签。',
        bodyS: '沿着你猜的标签走一遍：从头开始，每一站乘上"走到这种词性的机会"和"这个词性说出这个词的机会"。乘到最后就是得分。',
        one: '分数 = 初始 × 发射 × 转移 × 发射……', next: '把所有标签串都打一遍分，可行吗？',
        ex: { q: 'water the plant 标 N D N 的分数？', s: ['\\(\\pi_N=0.7\\)，\\(P(\\text{water}\\mid N)=0.1\\)', 'N→D 0.3，the 在 D 下 0.5', 'D→N 0.9，plant 在 N 下 0.2', '\\(0.7\\times0.1\\times0.3\\times0.5\\times0.9\\times0.2\\)'], a: '0.00189' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'a', label: 'water', opts: [['V', 'V'], ['N', 'N']], val: 'V' }, { type: 'chips', k: 'b', label: 'the', opts: [['D', 'D'], ['N', 'N']], val: 'D' }, { type: 'chips', k: 'c', label: 'plant', opts: [['N', 'N'], ['V', 'V']], val: 'N' }],
        draw(g, s) {
          const T = [s.a, s.b, s.c];
          tagrow(g, WORDS, T, 7);
          const f = [[`π(${T[0]})`, PI[T[0]]], [`P(water|${T[0]})`, B.water[T[0]]], [`P(${T[1]}|${T[0]})`, A[T[0]][T[1]]], [`P(the|${T[1]})`, B.the[T[1]]], [`P(${T[2]}|${T[1]})`, A[T[1]][T[2]]], [`P(plant|${T[2]})`, B.plant[T[2]]]];
          f.forEach(([n, v], i) => { const x = 2.1 + (i % 3) * 3.9, y = 3.6 - Math.floor(i / 3) * 1.2; g.text(x, y + .35, n, { c: 'mut', fs: 13 }); g.text(x, y - .25, num(v), { bold: 1, fs: 17, c: v ? 'ink' : 'red' }); });
          const P = f.reduce((a, [, v]) => a * v, 1);
          g.text(6, .7, `全部相乘 = ${num(P)}`, { bold: 1, fs: 21, c: P ? 'green' : 'red' });
        },
        info: s => { const T = [s.a, s.b, s.c], P = PI[T[0]] * B.water[T[0]] * A[T[0]][T[1]] * B.the[T[1]] * A[T[1]][T[2]] * B.plant[T[2]]; return `标签 ${T.join(' ')} 的分数：<b>${num(P)}</b>`; }
      },
      {
        sec: 'C 维特比', title: '把所有标签串都试一遍？',
        g: { q: '3 种标签，一句 5 个词的话。一共有多少条不同的标签串？', o: ['15 条', '125 条', '243 条'], a: 2, why: '每个词 3 种选择，5 个词是 3×3×3×3×3 = 243。' },
        noterm: ['动词'],
        why: ['逐串打分在长句上根本算不完。', '许多串前半段相同，重复计算可以省掉。', '日常：找最短路时不会把每条路从头走一遍｜工业现场：长工序组合的最优方案不能穷举'],
        q: '能不能不枚举就找到最好的标签串？',
        body: '\\(K\\) 种标签、\\(n\\) 个词有 \\(K^n\\) 条标签串。\\(K=45\\)（常见标签集大小）、\\(n=20\\) 时是天文数字。<br>关键观察：走到第 \\(i\\) 个词、标签为 \\(k\\) 的所有串里，<b>只需记住分数最高的那一条</b>，因为后面的乘积只依赖 \\(k\\)。这就是动态规划，这里叫<b>维特比算法</b>（Viterbi algorithm）。拖动词数看两种做法的工作量。',
        bodyS: '到每个车站，只记到这里最好的那条路。其他路既然已经输在半路，后面走得一样，就永远追不回来。',
        one: '每个标签只留最好的一条，不用穷举。', next: '具体怎么一格格填？',
        ex: { q: '4 种标签、3 个词，穷举多少条？维特比表格几个格子？', s: ['\\(4^3=64\\)', '4 行 × 3 列 = 12'], a: '64 条；12 格' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'n', label: '句子词数', min: 1, max: 12, step: 1, val: 5 }],
        draw(g, s) {
          g.text(6, 8.2, `${s.n} 个词，3 种标签`, { bold: 1, fs: 18 });
          if (s.locked) { g.text(6, 4.5, '一共几条标签串？', { bold: 1, fs: 22 }); return; }
          const all = Math.pow(3, s.n), vit = 9 * Math.max(0, s.n - 1) + 3;
          chip(g, .6, 4.2, 5.2, `逐串：${all} 条`, { c: 'red', h: 1.7, fs: 22 }); chip(g, 6.2, 4.2, 5.2, `维特比：约 ${vit} 次`, { c: 'green', h: 1.7, fs: 22 });
          g.text(6, 2.6, '逐串每多一个词就乘 3；维特比每多一个词加 9', { c: 'mut', fs: 14, max: 11.4 * g.ux });
        }
      },
      {
        sec: 'C 维特比', title: '一格一格填维特比表',
        g: { q: 'water 这一列：N 的分数 0.07，V 的分数 0.04。最终最好的标签串里，water 标什么？', o: ['名词 N，这一格分数高', '动词 V，和后词接得好', '两个各占一半分数'], a: 1, why: '后一格 D 从 V 来的分数 0.04×0.6=0.024，比从 N 来的 0.07×0.3=0.021 高。当前一格最大不代表整条路最好。' },
        why: ['这是考试最典型的手算题。', '每一格只看上一列，算一次就记下。', '日常：填一张从起点到各路口的最短时间表｜工业现场：生产排程里逐级选最优前序'],
        q: '一格的值和来路怎么算？',
        body: '\\(v_i(k)\\) = 前 \\(i\\) 个词、第 \\(i\\) 个标签为 \\(k\\) 的最好分数。<br>第一列：\\(v_1(k)=\\pi_k\\,P(w_1\\mid k)\\)。<br>之后：\\[v_i(k)=\\max_j\\big[v_{i-1}(j)\\,P(k\\mid j)\\big]\\cdot P(w_i\\mid k)\\]\\(j\\) 是上一列的任一标签。记下取到最大的 \\(j\\)（<b>回指针</b>）。画面按"填一格"，点任一已填格看它从哪来。',
        bodyS: '每个格子问上一列三个邻居："从你那儿过来，分数会是多少？"挑最高的抄过来，再乘上这个词的机会，并记下是谁。',
        one: '上一列先乘转移，取最大，再乘发射，记下来路。', next: '表填满了，整串标签怎么读出来？',
        drag: '点格子看来路',
        ex: { q: '已知上一列 V=0.04，N=0.07；\\(P(D\\mid V)=0.6\\)，\\(P(D\\mid N)=0.3\\)，\\(P(\\text{the}\\mid D)=0.5\\)。\\(v_2(D)\\) 和来路？', s: ['从 V：0.04×0.6=0.024', '从 N：0.07×0.3=0.021', '取大 0.024，乘 0.5'], a: '0.012，来自 V' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '填一格', on(s) { s.f = Math.min(9, s.f + 1); s.sel = [(s.f - 1) % 3, Math.floor((s.f - 1) / 3)]; } }, { type: 'button', label: '全部填', on(s) { s.f = 9; s.sel = [2, 2]; } }, { type: 'button', label: '重来', on(s) { s.f = 3; s.sel = null; } }],
        init(s) { s.f = 3; s.sel = null; },
        tap(g, s, [x, y]) { range(9, n => { const t = Math.floor(n / 3), i = n % 3; if (n < s.f && Math.abs(x - cx(t)) < 1.05 && Math.abs(y - cy(i)) < .6) s.sel = [i, t]; }); },
        draw(g, s) {
          header(g);
          if (s.locked) { TG.forEach((k, i) => cell(g, 0, i, num(VT.v[0][k]), { c: k === 'N' ? 'gold' : null })); range(2, t => range(3, i => cell(g, t + 1, i, ''))); return; }
          const sel = s.sel, k = sel && TG[sel[0]];
          if (sel && sel[1] > 0) range(3, j => { const from = VT.bp[sel[1]][k] === TG[j]; g.arrow(cx(sel[1] - 1) + 1.1, cy(j), cx(sel[1]) - 1.1, cy(sel[0]), { c: from ? 'green' : 'line', w: from ? 4 : 1.5 }); });
          range(9, n => { const t = Math.floor(n / 3), i = n % 3, filled = n < s.f, isSel = sel && sel[0] === i && sel[1] === t; cell(g, t, i, filled ? num(VT.v[t][TG[i]]) : '', { c: isSel ? 'gold' : sel && sel[1] === t + 1 && VT.bp[sel[1]][k] === TG[i] ? 'green' : null, lw: isSel ? 4 : 1.5 }); });
          if (sel && sel[1] > 0) { const t = sel[1], best = VT.bp[t][k]; g.text(6, .9, `max(${TG.map(j => num(VT.v[t - 1][j] * A[j][k])).join(', ')}) × ${num(B[WORDS[t]][k])} = ${num(VT.v[t][k])}　← 来自 ${best}`, { bold: 1, fs: 14, max: 11.6 * g.ux }); }
          else g.text(6, .9, '第一列 = 初始概率 × 发射概率', { c: 'mut', bold: 1, fs: 14 });
        },
        info: s => { if (!s.sel || !s.sel[1]) return `已填 ${s.f} / 9 格`; const [i, t] = s.sel, k = TG[i]; return `${k}（${WORDS[t]}）：三个来路 ${TG.map(j => `${j} ${num(VT.v[t - 1][j])}×${num(A[j][k])}`).join('、')}`; }
      },
      {
        sec: 'C 维特比', title: '沿回指针倒着读',
        why: ['表里最后一列只告诉你最高分。', '要得到整串标签，顺着回指针倒回去。', '日常：按地图上记下的上一站一路回溯｜工业现场：从最终产品反查工艺路径'],
        q: '填完表，最好的标签串怎样读出来？',
        body: '在最后一列找分数最大的标签，沿它记下的回指针往左，直到第一列，再把顺序倒过来。本例末列最大是 N（0.00216）→ 来自 D → 来自 V，得 <b>V D N</b>：water 是动词"浇水"。机器人现在知道要做什么了。<br>注意第一列最大的是 N，回溯后选的却是 V。按按钮一步步回溯。',
        bodyS: '到终点后沿着面包屑走回起点。别看半路哪一步最高，只看能拼成整条最好路线的那串。',
        one: '末列取最大，沿回指针倒推。', next: '小数越乘越小，长句怎么办？',
        ex: { q: '一张表末列 V=0.001、N=0.004，N 的回指针指向 D，D 的回指针指向 V。标签串？', s: ['末列取 N', '回指 D，再回指 V', '倒过来'], a: 'V D N' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '回溯一步', on(s) { s.k = Math.min(3, s.k + 1); } }, { type: 'button', label: '重来', on(s) { s.k = 0; } }],
        init(s) { s.k = 3; },
        draw(g, s) {
          header(g); const done = s.k;
          for (let t = 1; t < 3; t++) TG.forEach((k, i) => { if (VT.v[t][k] === 0) return; const j = TG.indexOf(VT.bp[t][k]), on = done > 2 - t && VT.path[t] === k; g.arrow(cx(t) - 1.1, cy(i), cx(t - 1) + 1.1, cy(j), { c: on ? 'green' : 'line', w: on ? 4 : 1.5 }); });
          range(3, t => range(3, i => { const k = TG[i], on = VT.path[t] === k && done > 2 - t; cell(g, t, i, num(VT.v[t][k]), { c: on ? 'green' : null, lw: on ? 4 : 1.5 }); }));
          g.text(6, .9, `读到的标签：${range(3, t => (done > 2 - t ? VT.path[t] : '?')).join(' ')}`, { bold: 1, fs: 20, c: done === 3 ? 'green' : 'ink' });
        },
        info: s => `回溯了 ${s.k} 步`
      },
      {
        sec: 'D 长句与生词', title: '连乘改成相加',
        g: { q: '把维特比里的所有概率换成它们的对数、乘法换成加法。每一格挑出的"最大来路"会变吗？', o: ['不变，对数不改大小顺序', '会变，对数里小数更大', '有时变，要看数值大小'], a: 0, why: '对数是单调递增的：\\(a>b\\) 就有 \\(\\log a>\\log b\\)，所以每个 max 选同一个。' },
        why: ['长句的连乘会下溢成 0（第 2 章）。', '这么小的数，得想办法让计算机存得住。', '日常：很小的数连着乘，手机计算器也会显示 0｜工业现场：长链路的可靠度逐级相乘，数字越来越小'],
        q: '长句子里的极小数怎么处理？',
        body: '所有项取对数后，递推变成 \\[\\log v_i(k)=\\max_j\\big[\\log v_{i-1}(j)+\\log P(k\\mid j)\\big]+\\log P(w_i\\mid k)\\]对数里 0 是负无穷，永远不会被选中。分数之间的大小关系不变，回溯结果完全相同。画面切换两种写法，看同一张表的两种读数（以 10 为底）。',
        bodyS: '数很小的时候记"几位小数"比记数本身容易。对数就是在记位数，乘一次变成加一次。',
        one: '取对数后相加，选出的路不变。', next: '遇到语料里从没见过的词怎么办？',
        ex: { q: '\\(\\log_{10}0.04\\approx-1.40\\)，\\(\\log_{10}0.6\\approx-0.22\\)。求 \\(\\log_{10}(0.04\\times0.6)\\)。', s: ['两个对数相加'], a: '−1.62' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '显示', opts: [[0, '概率'], [1, '对数']], val: 1 }],
        draw(g, s) {
          header(g);
          if (s.locked) { range(3, t => range(3, i => cell(g, t, i, ''))); g.text(6, .9, '换成对数后，最大来路会变吗？', { bold: 1, fs: 16 }); return; }
          range(3, t => range(3, i => { const v = VT.v[t][TG[i]]; cell(g, t, i, s.m ? (v ? Math.log10(v).toFixed(2).replace('-', '−') : '−∞') : num(v), { c: VT.path[t] === TG[i] ? 'green' : null }); }));
          g.text(6, .9, '绿格还是同一条路：V D N', { bold: 1, c: 'green' });
        },
        info: s => `同一张表，${s.m ? '以 10 为底的对数' : '原始概率'}`
      },
      {
        sec: 'D 长句与生词', title: '没见过的词靠长相',
        why: ['发射表里没有生词，它的概率全是 0，整串作废。', '词的拼写本身有线索。', '日常：见到没见过的"XX 化"能猜它是动词或名词｜工业现场：新型号编码按前缀归类'],
        q: '生词的词性怎么猜？',
        body: '从<b>词形特征</b>估 \\(P(t\\mid\\text{特征})\\)：<br>结尾 -ing、-ed 多是动词；-ly 多是副词；-tion 多是名词；首字母大写多是专有名词；含数字多是数。<br>常见做法：用训练语料里只出现一次的词来估生词的行为（它们最像生词）。切换生词看线索。',
        bodyS: '认识陌生人先看衣着：穿白大褂的多半是医生。词穿着后缀和大小写的衣服，可以先猜个大概。',
        one: '用后缀、大小写等线索给生词估概率。', next: '单个词有了标签。几个词连起来的名字怎么识别？',
        ex: { q: '训练语料里只出现一次、以 -ing 结尾的词有 20 个，其中动词 15 个、名词 5 个。生词以 -ing 结尾时 \\(P(\\text{V})\\)？', s: ['15/20'], a: '0.75' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '生词', opts: [['gripping', 'gripping'], ['slowly', 'slowly'], ['Franka', 'Franka'], ['RX-7', 'RX-7']], val: 'gripping' }],
        draw(g, s) {
          const F = { gripping: ['结尾 -ing', '多半是动词 VERB', 'gold'], slowly: ['结尾 -ly', '多半是副词 ADV', 'purple'], Franka: ['首字母大写', '多半是专有名词', 'blue'], 'RX-7': ['含有数字', '多半是编号或数', 'teal'] }[s.w];
          chip(g, 3, 5.8, 6, s.w, { h: 1.6, fs: 30, c: F[2] });
          g.arrow(6, 5.4, 6, 4.4, { c: 'mut' }); g.text(6, 3.7, `线索：${F[0]}`, { bold: 1, fs: 18 }); g.text(6, 2.2, F[1], { bold: 1, fs: 22, c: F[2] });
        }
      }
    ],
    quiz: [
      { q: '"最常见标签基线"对同一个词在不同句子里会怎样？', o: ['按相邻词的词性来回切换', '总是给出同一个词性标签', '按句子长度决定词性', '看到生词时改用前一个词的标签'], a: 1, e: '它只查每个词自己的统计，看不到上下文。' },
      { q: '发射概率 \\(P(w\\mid t)\\) 的分母是什么？', o: ['词 \\(w\\) 在语料里出现的次数', '语料里全部词的总次数', '标签 \\(t\\) 在语料里出现的次数', '所有标签的种类数'], a: 2, e: '是"给定标签，出哪个词"，分母是这个标签出现了多少次。' },
      { q: '维特比为什么只保留每个标签最好的一条路径？', o: ['其余路径的概率会变成零', '后续的乘积只依赖当前标签', '较差路径需要另外一张表', '最好路径一定包含最常见标签'], a: 1, e: '从当前标签往后的所有因子和走到这里的路无关，差的那条永远追不上。' },
      { q: '把概率换成对数之后，回溯得到的标签串怎样？', o: ['与原来完全相同', '长句子上会略有不同', '需要用除法重新算', '会偏向分数小的那串'], a: 0, e: '对数单调递增，每个最大值选同一个来路。' },
      { q: '隐马尔可夫模型里"隐"指的是什么？', o: ['转移概率表', '词表的大小', '每个词的标签', '回指针'], a: 2, e: '词能看到，标签看不到，要从词推回去。' },
      { q: '下面哪条线索对猜生词是动词最有帮助？', o: ['首字母是大写', '以 -ed 结尾', '以 -ly 结尾', '含有数字符号'], a: 1, e: '-ed 常是过去式动词；大写多是专有名词，-ly 多是副词。' }
    ],
    drills: [
      {
        q: '两个标签 N、V。\\(\\pi_N=0.6,\\ \\pi_V=0.4\\)；转移 \\(P(N\\mid N)=0.3,\\ P(V\\mid N)=0.7,\\ P(N\\mid V)=0.8,\\ P(V\\mid V)=0.2\\)；发射 fish：N 0.5、V 0.3；swim：N 0.1、V 0.6。用维特比标 fish swim。', en: 'Tags N, V. π(N)=0.6, π(V)=0.4; P(N|N)=0.3, P(V|N)=0.7, P(N|V)=0.8, P(V|V)=0.2; emissions fish: N 0.5, V 0.3; swim: N 0.1, V 0.6. Tag "fish swim" with Viterbi.',
        s: ['第一列：N=0.6×0.5=0.30，V=0.4×0.3=0.12', 'N(swim)：max(0.30×0.3, 0.12×0.8)=max(0.09, 0.096)=0.096，×0.1=0.0096，来自 V', 'V(swim)：max(0.30×0.7, 0.12×0.2)=max(0.21, 0.024)=0.21，×0.6=0.126，来自 N', '末列最大是 V=0.126，回指 N'], a: 'fish = N，swim = V'
      },
      {
        q: '同一张表，求标签串 V N 的分数，和最优串比一比。', en: 'With the same model, compute the score of the tag sequence V N for "fish swim" and compare it with the best sequence.',
        s: ['\\(\\pi_V=0.4\\)，发射 0.3', '\\(P(N\\mid V)=0.8\\)，swim 在 N 下 0.1', '\\(0.4\\times0.3\\times0.8\\times0.1=0.0096\\)', '最优 0.126 大得多'], a: '0.0096'
      },
      {
        q: '语料里 NOUN 出现 40 次，其中后面接 VERB 10 次；cup 被标为 NOUN 4 次。求 \\(P(\\text{VERB}\\mid\\text{NOUN})\\) 和 \\(P(\\text{cup}\\mid\\text{NOUN})\\)。', en: 'In a tagged corpus NOUN occurs 40 times, 10 of which are followed by VERB; "cup" is tagged NOUN 4 times. Compute P(VERB|NOUN) and P(cup|NOUN).',
        s: ['转移：10/40', '发射：4/40'], a: '0.25 和 0.1'
      }
    ],
    summary: [
      { t: '词性', d: '名、动、形、副、限定、介、代；看上下文定。' },
      { t: 'HMM', d: '转移概率管标签顺序，发射概率管标签出词。', f: '\\pi,\\;P(t_i\\mid t_{i-1}),\\;P(w_i\\mid t_i)' },
      { t: '序列分数', d: '初始乘发射乘转移，连乘到底。' },
      { t: '维特比', d: '每格取上一列最大乘发射，记回指针，末尾回溯。', f: 'v_i(k)=\\max_j[v_{i-1}(j)P(k\\mid j)]P(w_i\\mid k)' },
      { t: '生词', d: '用后缀、大小写、数字等线索估。' }
    ],
    read: [
      { b: 'jm', s: '第 18 章 Sequence Labeling for Parts of Speech and Named Entities', t: '词性、HMM 标注和维特比' },
      { b: 'jm', s: '附录 A Hidden Markov Models', t: '隐马尔可夫模型的完整讲法' }
    ]
  });
})();
