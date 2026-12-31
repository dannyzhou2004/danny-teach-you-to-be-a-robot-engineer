/* IN2361 第 13 章：指代消解。提及 → 判断与合并 → 评分 */
(function () {
  const { fmt, range } = LA, L = LIB_in2361, chip = L.chip;
  const R = String.raw;
  const VIEW = { x: [0, 12], y: [0, 9] };
  /* 一段话里的 5 个提及和两两分数（手工设定） */
  const M = ['Ana', 'the cup', 'it', 'she', 'the lid'];
  const SC = { '0-1': .02, '0-2': .03, '0-3': .9, '0-4': .02, '1-2': .85, '1-3': .05, '1-4': .2, '2-3': .04, '2-4': .55, '3-4': .03 };
  /* 阈值以上的对连起来，传递合并 */
  const cluster = th => {
    const p = M.map((_, i) => i), f = i => (p[i] === i ? i : (p[i] = f(p[i])));
    Object.entries(SC).forEach(([k, v]) => { if (v >= th - 1e-9) { const [a, b] = k.split('-').map(Number); p[f(a)] = f(b); } });
    const g = {}; M.forEach((_, i) => (g[f(i)] = g[f(i)] || []).push(i));
    return Object.values(g);
  };
  /* 评分：gold 与 sys 是"提及编号的组"的列表 */
  const GOLD = [[1, 2, 3], [4, 5]];
  const SYS = { a: [[1, 2], [3, 4, 5]], b: [[1, 2, 3], [4, 5]], c: [[1], [2], [3], [4], [5]] };
  const inter = (a, b) => a.filter(x => b.includes(x)).length;
  const muc = (key, resp) => { let num = 0, den = 0; key.forEach(K => { const parts = resp.filter(S => inter(K, S)).length + K.filter(x => !resp.some(S => S.includes(x))).length; num += K.length - parts; den += K.length - 1; }); return den ? num / den : 0; };
  const b3 = (key, resp) => { const all = key.flat(); return all.reduce((s, m) => { const K = key.find(x => x.includes(m)), S = resp.find(x => x.includes(m)) || [m]; return s + inter(K, S) / K.length; }, 0) / all.length; };
  const f1 = (p, r) => (p + r ? 2 * p * r / (p + r) : 0);
  const groups = (g, gs, y, title, col) => {
    g.text(.4, y + .45, title, { align: 'left', bold: 1, c: 'mut', fs: 14 });
    let x = 2.6;
    gs.forEach((c, i) => { const w = c.length * 1.1 + .2; g.rect(x, y, w, .95, { fill: ['blue', 'gold', 'green', 'purple', 'teal'][i % 5], fa: .3, c: col || null, r: 8 }); c.forEach((m, j) => g.text(x + .65 + j * 1.1, y + .48, String(m), { bold: 1, fs: 18, bg: false })); x += w + .25; });
  };

  RCI.chapter(13, {
    title: '指代消解', en: 'Coreference Resolution',
    intro: {
      need: '第 5 章的实体、第 3 章的查准查全。学完本章，机器人听到 take the cup from Ana and give it back to her，能说出 it 是杯子、her 是 Ana。',
      goals: ['说清提及和指代链', '用语法线索排除不可能的指代对象', '描述两两判断和排序两种模型', '手算 MUC 分数', '手算 B³ 分数']
    },
    steps: [
      {
        sec: 'A 提及与链', title: '"它"指的是谁',
        why: ['指令里到处是代词。', '认不出指的是谁，动作就没有对象。', '日常："把它给他"得知道两个"他""它"是谁｜工业现场：工单写"该件"要对上具体零件'],
        q: '怎样知道代词指向哪个东西？',
        g: { q: 'Put the cup on the plate and bring it here（把杯子放到盘子上，然后把它拿过来）。仅凭语法，it 能指谁？', o: ['一定是盘子，因为它离 it 更近', '杯子或盘子都说得通', '一定是杯子，因为它先被提到'], a: 1, why: '两个名词都是单数、无生命，语法上都能当 it；要靠常识和上下文。' },
        body: '一段话里指代某个实体的词或短语叫<b>提及</b>（mention）：名字、名词短语、代词都算。指向同一个实体的提及组成一条<b>指代链</b>（coreference chain）。代词在后、所指在前叫<b>回指</b>（anaphora），前面被指的叫<b>先行词</b>（antecedent）。切换 it 指谁。',
        bodyS: '故事里"小明、他、那个男孩"指同一个人，读者自动串起来。机器要学会串。',
        one: '指向同一实体的提及组成一条链。', next: '哪些候选可以先排掉？',
        ex: { q: 'Ben lost his key. He found it（Ben 丢了钥匙。他找到了它）。有几条链？', s: ['Ben、his、He 一条', 'his key、it 一条'], a: '2 条' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'i', label: 'it 指', opts: [[0, '杯子'], [1, '盘子']], val: 0 }],
        draw(g, s) {
          const W = ['Put', 'the cup', 'on', 'the plate', 'and', 'bring', 'it', 'here'];
          const at = L.row(g, W.map(w => [w, w === 'it' ? 'gold' : null]), 6, 4.2, { h: 1.1, fs: 17, min: .9, max: 11.6 });
          if (s.locked) return;
          const t = s.i ? 3 : 1, x0 = (at[6][0] + at[6][1]) / 2, x1 = (at[t][0] + at[t][1]) / 2;
          g.path(range(33, k => { const u = k / 32; return [x0 + (x1 - x0) * u, 5.4 + 1.8 * Math.sin(Math.PI * u)]; }), { c: 'green', w: 2.6 }); g.arrow(x1 + .08, 5.6, x1, 5.35, { c: 'green', w: 2.6 });
          g.text(6, 2, s.i ? '把盘子拿过来（杯子在上面）' : '把杯子拿过来', { bold: 1, c: 'green' });
        },
        info: s => (s.locked ? '先猜一猜' : `it → ${s.i ? '盘子' : '杯子'}`)
      },
      {
        sec: 'A 提及与链', title: '提及从哪来',
        why: ['要先圈出所有提及，才能分组。', '有些词看起来像提及其实不是。', '日常：读文章先标出所有人和物｜工业现场：先抽出所有零件提及再对号'],
        q: '怎样找出提及？',
        body: '常用做法：先圈出所有名词短语、代词和专有名词（靠第 4、6 章的词性和短语结构），再让模型打分。注意 It is raining（下雨了）里的 it <b>不指任何东西</b>，叫虚指，要排掉。现在的端到端模型把"找提及"和"分组"一起学。点按钮看。',
        bodyS: '先把句子里所有能"指东西"的词画圈，再决定哪些圈是同一个东西。"天在下雨"里的 it 不画圈。',
        one: '提及检测：先圈出所有可能指东西的短语。', next: '圈出来了，哪些组合一定不行？',
        ex: { q: 'It is late. Ana left the door open（天晚了。Ana 没关门）。哪些是提及？', s: ['It 虚指，不算', 'Ana、the door 是提及'], a: 'Ana、the door' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '句子', opts: [[0, '有所指'], [1, '虚指']], val: 0 }],
        draw(g, s) {
          const W = s.s ? ['It', 'is', 'raining', '.'] : ['Ana', 'opened', 'it', '.'];
          const on = s.s ? [] : [0, 2];
          L.row(g, W.map((w, i) => [w, on.includes(i) ? 'gold' : null]), 6, 4.6, { h: 1.4, fs: 22, min: 1.4, gap: .3 });
          g.text(6, 2.6, s.s ? 'It 是虚指，不圈' : '圈出 2 个提及', { bold: 1, c: s.s ? 'red' : 'green', fs: 18 });
        },
        info: s => (s.s ? '这句没有可指代的提及' : 'Ana 和 it 各是一个提及')
      },
      {
        sec: 'A 提及与链', title: '先用规矩排除',
        why: ['一句话前后能当指代对象的词往往不止一个。', '全部打分又费事又容易错。', '日常：听人说"他"，屋里有好几个人｜工业现场：工单里的"该件"前面提过好几个零件'],
        q: '哪些线索能排除或优先某个对象？',
        g: { q: 'Ana gave Ben the books. They were heavy（Ana 把书给了 Ben。它们很重）。They 最可能指谁？', o: ['Ana（第一个出现的人）', 'Ben（离 They 最近的人）', 'the books（那些书）'], a: 2, why: 'They 是复数，只有 the books 是复数名词。' },
        body: '<b>硬约束</b>：单复数要一致、人和物要分得开；him、her、them 这类作宾语的代词，一般不能指同一小句的主语（she saw her 里两个人不是同一个；所有格 his、her 则可以）。<b>软偏好</b>：离得近、作主语、和前面结构平行、同一段话里常被提到的更可能。常识有时压过偏好：the trophy didn\'t fit in the suitcase because it was too big（奖杯放不进箱子，因为它太大了）。切换代词。',
        bodyS: '像挑嫌疑人：性别、人数对不上的先排除，再看谁离现场最近。',
        one: '硬约束排除，软偏好排序。', next: '把这些线索交给模型，它怎么做决定？',
        ex: { q: '候选有 the boxes（复数）和 the box（单数），代词是 it。留下哪个？', s: ['it 是单数'], a: 'the box' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'p', label: '代词', opts: [['They', 'They'], ['He', 'He'], ['She', 'She']], val: 'They' }],
        draw(g, s) {
          const C = [['Ana', 'She'], ['Ben', 'He'], ['the books', 'They']];
          g.text(6, 8, `${s.p} ?`, { bold: 1, fs: 24, c: 'gold' });
          C.forEach(([n, p], i) => chip(g, 1 + i * 3.5, 4, 3, n, { h: 1.6, fs: 20, c: s.locked ? null : p === s.p ? 'green' : 'red' }));
        },
        info: s => (s.locked ? '先猜一猜' : '绿色通过约束，红色被排除（这里性别按常见名字习惯假定）')
      },
      {
        sec: 'B 模型', title: '两两判断再合并',
        why: ['把分组问题拆成一串是/否题，容易训练。', '判完还要拼成链。', '日常：两两问"这两张照片是同一个人吗"｜工业现场：两两判断两条报警是否同一故障'],
        q: '怎样从"两个是否同指"得到整条链？',
        g: { q: '模型认为 the cup 和 it 同指（分数 0.85），it 和 the lid 同指（0.55）。阈值 0.5，做传递合并后会怎样？', o: ['三个提及全都并成一条链', '只保留分数高的那一对提及', '两对各自成链，互不相干'], a: 0, why: '传递合并：甲连乙、乙连丙，甲丙就在一组，即使 cup 和 lid 只有 0.2。' },
        body: '<b>两两模型</b>（mention-pair）：对每对提及估计"同指"的概率，超过阈值就连边，再把连在一起的全部合并成链（传递闭包）。缺点正是刚才那种：一条错边能把两条链粘在一起。画面分数是手工设的。拖动阈值看链怎样分合。',
        bodyS: '朋友的朋友也算一伙。只要有一座搭错的桥，两个团伙就被并成一个。',
        one: '两两判断简单，但错一条边会连锁。', next: '能不能让每个代词直接在候选里挑一个？',
        ex: { q: '3 个提及要判断几对？', s: ['3 × 2 ÷ 2'], a: '3' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'th', label: '阈值（百分之）', min: 10, max: 95, step: 5, val: 50 }],
        draw(g, s) {
          const pos = [[1.6, 6], [4.4, 3.2], [6.4, 6.4], [3.6, 7.6], [9, 4]];
          const th = s.th / 100;
          if (!s.locked) Object.entries(SC).forEach(([k, v]) => { if (v >= th - 1e-9) { const [a, b] = k.split('-').map(Number); const dx = pos[b][0] - pos[a][0], dy = pos[b][1] - pos[a][1], t = Math.min(.95 / Math.abs(dx || 1e-9), .55 / Math.abs(dy || 1e-9)); g.line(pos[a][0] + dx * t, pos[a][1] + dy * t, pos[b][0] - dx * t, pos[b][1] - dy * t, { c: 'green', w: 3 }); g.text((pos[a][0] + pos[b][0]) / 2, (pos[a][1] + pos[b][1]) / 2 + .3, String(v), { bold: 1, c: 'green' }); } });
          M.forEach((m, i) => chip(g, pos[i][0] - .9, pos[i][1] - .5, 1.8, m, { h: 1, c: 'blue', fs: 16 }));
          if (!s.locked) g.text(6, 1.2, cluster(th).map(c => `{${c.map(i => M[i]).join(', ')}}`).join('  '), { bold: 1, c: 'gold', max: 11.6 * g.ux });
        },
        info: s => (s.locked ? '先猜一猜' : `阈值 ${s.th / 100}：${cluster(s.th / 100).length} 条链`)
      },
      {
        sec: 'B 模型', title: '直接挑一个先行词',
        why: ['判断"是否"不如直接比较谁更像。', '不会出现每对都弱弱地为真。', '日常：直接问"最可能是哪位"｜工业现场：把新报警归给最像的一次历史事件'],
        q: '排序模型和两两模型差在哪？',
        body: R`<b>提及排序</b>（mention-ranking）：对当前提及，给前面所有候选打分，再加一个"不指任何人/新实体"的选项，经 softmax 后取最大。训练时让正确先行词的概率大。\[\hat a=\arg\max_{a\in\{\varepsilon,\,a_1,\dots\}}s(i,a)\]\(\varepsilon\) 表示"开一条新链"。拖动"新实体"的分数看什么时候选它。`,
        bodyS: '每个代词在候选人里投一票，也可以投"都不是，是个新人"。',
        one: '排序模型：从所有候选里挑一个或开新链。', next: '模型做完，怎么评分？',
        ex: { q: '分数：ε 0.2，甲 1.5，乙 0.9。选谁？', s: ['取最大'], a: '甲' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'e', label: '新实体 ε 的分数', min: -1, max: 3, step: 1, val: 0 }],
        draw(g, s) {
          const C = [['ε（新实体）', s.e], ['the cup', 2], ['Ana', -.5]], m = Math.max(...C.map(c => c[1])), e = C.map(c => Math.exp(c[1] - m)), z = e.reduce((a, b) => a + b, 0), p = e.map(x => x / z);
          g.text(6, 8.2, '当前提及：it', { bold: 1, fs: 20, c: 'gold' });
          L.hbars(g, .4, 6.6, C.map(([n, sc], i) => [n, p[i], `${sc} → ${fmt(p[i], 2)}`, i === p.indexOf(Math.max(...p)) ? 'green' : 'blue']), { max: 1, lh: 1.6, bw: 5.6, lw: 3 });
        },
        info: s => (s.e >= 2 ? (s.e === 2 ? '和 the cup 并列' : '选新实体') : '选 the cup')
      },
      {
        sec: 'C 评分', title: '分组对不对，怎样打分',
        why: ['链是分组，不能像标签那样逐个判对错。', '要看分组的重叠情况。', '日常：分班结果和标准名单比对｜工业现场：故障归类结果和人工归类比对'],
        q: '为什么不能只数"对了几个"？',
        body: '指代的答案是<b>分组</b>：提及被分成几条链，链的名字并不重要。所以要比"哪些提及被放在一起"。常见指标有 MUC（看链接）、<b>B³</b>（看每个提及）、CEAF 等，实际报告常取几个的平均（CoNLL 分数：MUC、B³、\\(\\text{CEAF}_e\\) 的 F1 平均）。画面是标准答案和几个系统分组。切换。',
        bodyS: '评分看谁和谁分在一组，组叫一号还是二号没关系。',
        one: '指代评分比较分组。', next: 'MUC 怎么算？',
        ex: { q: '标准 {1,2}{3}；系统 {3}{2,1}。分组一样吗？', s: ['顺序无关'], a: '一样' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '系统', opts: [['a', '系统 A'], ['b', '系统 B'], ['c', '系统 C']], val: 'a' }],
        draw(g, s) { groups(g, GOLD, 5.6, '标准'); groups(g, SYS[s.s], 3, '系统'); g.text(6, 1.2, `共 5 个提及：1–5`, { c: 'mut' }); },
        info: s => `系统${s.s.toUpperCase()} 分成 ${SYS[s.s].length} 组`
      },
      {
        sec: 'C 评分', title: 'MUC：数链接',
        why: ['考试常让手算。', '一条长 n 的链要 n−1 个链接。', '日常：把几个人串成朋友链要几根线｜工业现场：把同批零件连起来要几条连接'],
        q: '什么叫"链接数"？',
        body: R`一组 \(n\) 个提及至少要 \(n-1\) 个链接。<b>查全率</b>：对每个标准链 \(K\)，数它被系统切成几块 \(p(K)\)：\[R=\frac{\sum_K(|K|-|p(K)|)}{\sum_K(|K|-1)}\]<b>查准率</b>把两边调换。画面系统 A 的计算逐行列出。弱点：单个提及的链没有链接，算不进分数。点按钮看查全和查准。`,
        bodyS: '一条链要几根线连起来；系统把它拆成几段，就少了几根线。',
        one: 'MUC 数缺了几根链接。', next: '另一种按每个提及打分的办法。',
        ex: { q: '标准链 {1,2,3}，系统分成 {1,2}、{3}。这条链的链接查全是多少？', s: ['要 2 根，现存 3−2=1 根'], a: '1/2' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'd', label: '看哪个', opts: [['R', '查全'], ['P', '查准']], val: 'R' }],
        draw(g, s) {
          groups(g, GOLD, 6.8, '标准'); groups(g, SYS.a, 5.4, '系统 A');
          const key = s.d === 'R' ? GOLD : SYS.a, resp = s.d === 'R' ? SYS.a : GOLD;
          key.forEach((K, i) => { const n = resp.filter(S => inter(K, S)).length; g.text(.8, 3.6 - i * 1, `${s.d === 'R' ? '标准' : '系统'}组 {${K.join(',')}}：切成 ${n} 块，链接 ${K.length - n} / ${K.length - 1}`, { align: 'left', bold: 1, fs: 16, max: 10.6 * g.ux }); });
          g.text(6, 1, `${s.d} = ${fmt(muc(key, resp), 3)}`, { bold: 1, fs: 22, c: 'green' });
        },
        info: s => `MUC ${s.d}`
      },
      {
        sec: 'C 评分', title: 'B³：每个提及打一次分',
        why: ['B³ 能照顾到单独成组的提及。', '大链和小链按提及个数加权。', '日常：问每个人"和你一组的有几个是对的"｜工业现场：每件产品分别检查归类'],
        q: '从单个提及的角度怎样评分？',
        g: { q: '系统把所有提及都单独成一组。B³ 查准率（每个提及所在系统组里，正确同组的比例）会是多少？', o: ['0（没有一对被分在一起，全错）', '0.5（对一半错一半，正好折中）', '1（每组只有自己，当然对）'], a: 2, why: '系统组只有自己，自己总在正确组里，所以每个提及查准 1；查全会很低。' },
        body: R`对提及 \(m\)，记 \(K_m\) 为它所在的标准组，\(S_m\) 为系统组：\[P_m=\frac{|K_m\cap S_m|}{|S_m|},\qquad R_m=\frac{|K_m\cap S_m|}{|K_m|}\]对所有提及取平均得到 B³ 的 \(P\)、\(R\)，再算 \(F_1\)。切换系统看数字。极端情况要小心：全部单独成组，查准是 1、查全很低。`,
        bodyS: '轮流问每个提及：和你同组的人里有几成是真的一伙？你真正的一伙里有几成被找齐了？',
        one: 'B³：逐个提及算查准查全再平均。', next: '分数算清了，机器人用的时候呢？',
        ex: { q: '某提及的标准组有 4 个，系统组有 2 个，两者都在标准组里。P 和 R？', s: ['交集 2'], a: 'P = 1，R = 0.5' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 's', label: '系统', opts: [['a', '系统 A'], ['c', '全部单独']], val: 'a' }],
        draw(g, s) {
          groups(g, GOLD, 6.8, '标准'); if (s.locked) return;
          const S = SYS[s.s]; groups(g, S, 5.4, '系统');
          const all = [1, 2, 3, 4, 5];
          all.forEach((m, i) => { const K = GOLD.find(x => x.includes(m)), Sm = S.find(x => x.includes(m)), n = inter(K, Sm); g.text(1.4 + i * 2.3, 4, `提及 ${m}`, { bold: 1, c: 'mut' }); g.text(1.4 + i * 2.3, 3, `P ${n}/${Sm.length}`, { bold: 1 }); g.text(1.4 + i * 2.3, 2.1, `R ${n}/${K.length}`, { bold: 1 }); });
          g.text(6, .8, `B³ P = ${fmt(b3(S, GOLD), 3)}，R = ${fmt(b3(GOLD, S), 3)}`, { bold: 1, fs: 20, c: 'green', max: 11.4 * g.ux });
        },
        info: s => (s.locked ? '先猜一猜' : `F1 = ${fmt(f1(b3(SYS[s.s], GOLD), b3(GOLD, SYS[s.s])), 3)}`)
      },
      {
        sec: 'C 评分', title: '机器人要动手了',
        why: ['指错东西的代价可能很高。', '模型有时也拿不准指的是哪个。', '日常：让人"把那个拿来"，对方拿错了｜工业现场：拆错了部件要停机'],
        q: '指代不清时怎么办？',
        g: { q: 'Put the cup on the plate and bring it here。模型给 it→杯子 0.52、it→盘子 0.48。机器人最好怎么做？', o: ['问一句"拿杯子还是盘子？"', '直接拿分数高一点的杯子', '两样都拿过来让主人自己挑'], a: 0, why: '两个分数几乎相等，问一句代价远低于拿错。' },
        body: '和第 10 章一样：差距小于阈值就问。这里还能用场景信息帮忙：摄像头看到杯子在盘子上，"拿盘子过来"会连杯子一起拿，问法可以更具体。指代消解只给出可能性，决定要结合世界。拖动分差阈值。',
        bodyS: '拿不准就问，别猜。问得具体一点："蓝色那个吗？"',
        one: '分差小就问，并给出具体选项。', next: '下一章：把一种语言换成另一种。',
        ex: { q: '两个分数 0.70 和 0.30，阈值 0.2。问不问？', s: ['差 0.4 > 0.2'], a: '不问' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'th', label: '差距阈值（百分之）', min: 0, max: 30, step: 2, val: 10 }],
        draw(g, s) {
          chip(g, 1.4, 6, 4, 'it → 杯子 0.52', { h: 1.4, fs: 18, c: 'blue' }); chip(g, 6.6, 6, 4, 'it → 盘子 0.48', { h: 1.4, fs: 18, c: 'gold' });
          if (s.locked) return;
          const ask = .04 < s.th / 100;
          g.text(6, 3.4, ask ? '机器人：拿杯子还是盘子？' : '机器人：直接拿杯子', { bold: 1, fs: 22, c: ask ? 'purple' : 'green', max: 11.4 * g.ux });
        },
        info: s => (s.locked ? '先猜一猜' : `分差 0.04，阈值 ${s.th / 100}`)
      }
    ],
    quiz: [
      { q: '指代链是指什么？', o: ['按出现顺序排列的全部名词', '指向同一实体的一组提及', '代词和动词组成的搭配', '句法树里从根到叶的路径'], a: 1, e: '同一个实体的各种叫法。' },
      { q: 'It is snowing 里的 it 应当怎么处理？', o: ['当成虚指，不归入任何链', '归到前文最近的名词上', '归到全文第一个名词上', '单独开一条链，算一个实体'], a: 0, e: '它不指任何东西。' },
      { q: '两两模型加传递合并的主要风险是什么？', o: ['不能处理超过两个提及', '永远把代词排在链首', '一条错边把两条链粘起来', '阈值越高链的数量越少'], a: 2, e: '传递性会放大错误。' },
      { q: '提及排序模型里"ε"代表什么？', o: ['分数全部相同时的平局', '句子末尾的标点符号', '当前提及开一条新链', '阈值以下的所有候选'], a: 2, e: '不指向前面任何人。' },
      { q: 'MUC 分数的一个弱点是什么？', o: ['只对代词起作用', '单独一个提及的链不计分', '查准率永远等于查全率', '需要人工给链起名字'], a: 1, e: '没有链接可数。' }
    ],
    drills: [
      { q: '标准 {1,2}、{3,4,5,6}；系统 {1,2,3,4,5,6}。求 MUC 查全和查准。', en: 'Gold {1,2},{3,4,5,6}; system {1,2,3,4,5,6}. Compute MUC recall and precision.', s: ['查全：两组都没被切开，(1+3)/(1+3)', '查准：系统组被标准切成 2 块，(6−2)/(6−1)'], a: 'R = 1，P = 0.8' },
      { q: '同上题的分组，求 B³ 查准和查全。', en: 'For the same groups, compute B³ precision and recall.', s: ['查全：每个提及都找齐了自己的标准组', '查准：提及 1、2 各 2/6，提及 3–6 各 4/6', '平均：(2×1/3 + 4×2/3)/6'], a: 'R = 1，P = 5/9 ≈ 0.556' },
      { q: 'Ana told Mia that she was late（Ana 告诉 Mia 她迟到了）。只看单复数和性别，she 有几个候选？怎样进一步决定？', en: 'In “Ana told Mia that she was late”, how many candidates are there for “she” by agreement alone? How to decide further?', s: ['两个名字都单数女性', '软偏好：主语优先；常识和上下文'], a: '2 个（Ana、Mia）；偏好主语 Ana，拿不准就问' }
    ],
    summary: [
      { t: '提及与链', d: '指同一实体的提及成一条链。' },
      { t: '约束与偏好', d: '单复数、人物类型硬排除；距离、主语软排序。' },
      { t: '两两与排序', d: '连边再合并；或直接挑先行词或开新链。' },
      { t: 'MUC', d: '数链接。', f: R`R=\frac{\sum(|K|-|p(K)|)}{\sum(|K|-1)}` },
      { t: 'B³', d: '逐提及算查准查全再平均。' }
    ],
    read: [{ b: 'jm', s: '第 24 章 Coreference Resolution', t: '提及、模型和评分指标。' }]
  });
})();
