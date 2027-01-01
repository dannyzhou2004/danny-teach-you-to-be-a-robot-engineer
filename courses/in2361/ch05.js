/* IN2361 第 5 章：命名实体识别。名字段 → BIO 标签 → 条件随机场打分 → 按整段评分 */
(function () {
  const { fmt, range } = LA, L = LIB_in2361, chip = L.chip;
  const VIEW = { x: [0, 12], y: [0, 9] };
  const TG = ['O', 'B', 'I'], TC = { O: null, B: 'gold', I: 'teal' };
  const W = ['the', 'meeting', 'room'];
  const E = [{ O: 3, B: 1, I: 0 }, { O: 1, B: 2, I: 3 }, { O: 1, B: 1, I: 3 }];
  const START = { O: 0, B: 0, I: -5 };
  const T = { O: { O: 1, B: 1, I: -5 }, B: { O: 0, B: -1, I: 2 }, I: { O: 1, B: -1, I: 1 } };
  const score = y => y.reduce((a, t, i) => a + E[i][t] + (i ? T[y[i - 1]][t] : START[t]), 0);
  const V = [], BP = [];
  W.forEach((w, i) => {
    V.push({}); BP.push({});
    TG.forEach(k => {
      if (!i) { V[0][k] = START[k] + E[0][k]; return; }
      let best = 'O'; TG.forEach(j => { if (V[i - 1][j] + T[j][k] > V[i - 1][best] + T[best][k]) best = j; });
      BP[i][k] = best; V[i][k] = V[i - 1][best] + T[best][k] + E[i][k];
    });
  });
  const sgn = x => (x < 0 ? '−' + -x : String(x));
  /* BIO 标签串还原成实体段 */
  const spans = tags => { const out = []; let cur = null; tags.forEach((t, i) => { if (t === 'B') { cur = [i, i]; out.push(cur); } else if (t === 'I' && cur && cur[1] === i - 1) cur[1] = i; else cur = null; }); return out; };
  const words = (g, ws, tags, y, o = {}) => {
    const step = Math.min(3, 11.4 / ws.length), x0 = 6 - step * ws.length / 2;
    ws.forEach((w, i) => { const x = x0 + i * step; chip(g, x + .06, y, step - .12, w, { h: 1.05, fs: o.fs || 18, c: o.hl ? o.hl[i] : null }); if (tags && tags[i]) chip(g, x + .06, y - 1.2, step - .12, tags[i], { h: .95, fs: 14, c: tags[i][0] === 'B' ? 'gold' : tags[i][0] === 'I' ? 'teal' : null }); });
  };
  const cx = i => 3.9 + i * 3, cy = j => 6 - j * 1.9;
  const header = g => { W.forEach((w, i) => g.text(cx(i), 7.9, w, { bold: 1, fs: 17 })); TG.forEach((k, j) => g.text(1.2, cy(j), k, { bold: 1, fs: 18, c: TC[k] || 'ink' })); };
  const cell = (g, i, j, text, o = {}) => chip(g, cx(i) - 1.05, cy(j) - .55, 2.1, text, { h: 1.1, fs: 18, c: o.c, lw: o.lw });
  const GOLD = [['OBJ', 2, 3], ['LOC', 6, 7], ['TIME', 9, 9]];
  const SENT = ['Put', 'the', 'red', 'cup', 'in', 'the', 'meeting', 'room', 'on', 'Monday'];
  const prf = pred => { const tp = pred.filter(p => GOLD.some(q => q[0] === p[0] && q[1] === p[1] && q[2] === p[2])).length; const P = tp / pred.length, R = tp / GOLD.length; return { tp, fp: pred.length - tp, fn: GOLD.length - tp, P, R, F: P + R ? 2 * P * R / (P + R) : 0 }; };

  RCI.chapter(5, {
    title: '命名实体识别', en: 'Named Entity Recognition',
    intro: {
      need: '第 4 章的词性标注和维特比表。学完本章，机器人能从"Bring me the red cup from the kitchen table"里圈出 red cup 是要拿的东西、kitchen table 是去找的地方。',
      goals: ['说出什么是命名实体和常见类型', '用 BIO 标签表示和还原实体段', '手算一条标签序列的 CRF 分数', '用表格找出分数最高的标签序列', '按整段算查准率、查全率和 F1']
    },
    steps: [
      {
        sec: 'A 名字', title: '把话里的名字圈出来',
        why: ['机器人执行指令，要先知道哪几个词指东西、哪几个指地方。', '很多应用的第一步就是从文本里抽出名字。', '日常：从短信里认出时间地点自动建日程｜工业现场：从维修记录里抽出设备编号'],
        q: '什么叫命名实体？',
        body: '<b>命名实体</b>（named entity）是文本里指称某类事物的一段词。找出它的起止位置并标上类型，叫<b>命名实体识别</b>（named entity recognition，NER）。<br>常见类型：<b>PER</b> 人名、<b>ORG</b> 组织名、<b>LOC</b> 地点名，外加时间、金额等。任务也可以自定类型，机器人指令里常用"物体"OBJ 和"地点"LOC。画面切换类型看圈出的段。',
        bodyS: '像用荧光笔读信：人名涂黄、地名涂绿、时间涂蓝。涂的是一段词，不一定只有一个词。',
        one: 'NER = 找出名字段的起止，再给类型。', next: '认名字难在哪儿？',
        ex: { q: 'Ana flies to Tokyo on Friday：找出人名、地点、时间。', s: ['Ana 是人名 PER', 'Tokyo 是地点 LOC', 'Friday 是时间 TIME'], a: 'PER、LOC、TIME 各一段' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '看哪一类', opts: [['OBJ', '物体'], ['LOC', '地点'], ['TIME', '时间']], val: 'OBJ' }],
        draw(g, s) {
          g.text(6, 8.3, '把红杯子周一放到会议室。', { bold: 1, fs: 16, max: 11.4 * g.ux });
          const G = GOLD.find(e => e[0] === s.k), hl = SENT.map((w, i) => (i >= G[1] && i <= G[2] ? 'gold' : null));
          words(g, SENT.slice(0, 5), null, 5.9, { hl: hl.slice(0, 5), fs: 17 }); words(g, SENT.slice(5), null, 4.4, { hl: hl.slice(5), fs: 17 });
          g.text(6, 2.6, `${s.k}：${SENT.slice(G[1], G[2] + 1).join(' ')}`, { bold: 1, fs: 24, c: 'gold' }); g.text(6, 1.3, `占 ${G[2] - G[1] + 1} 个词`, { c: 'mut', bold: 1 });
        }
      },
      {
        sec: 'A 名字', title: '一句话里的两个 May',
        g: { q: '句子 May will visit Berlin in May. 里两个 May 是同一类实体吗？', o: ['是，拼写一样类型就一样', '不是，一个是人一个是月份', '都不是实体，是情态动词'], a: 1, why: '句首的 May 会去访问，是个人；in May 是时间。类型要看上下文。' },
        why: ['名单查起来快，但语言没那么规矩。', '要先看清它在哪里会出错。', '日常："张扬"出现在句子里，不一定指一个人｜工业现场："Atlas"在不同文件里指的东西不同'],
        q: '只查一张名单行不行？',
        body: 'NER 有两类难处：<br><b>类型歧义</b>：May 可能是人名、月份，也可能是情态动词。<br><b>边界</b>：New York 是一段还是两段？the University of Munich 里 Munich 单独算地点吗？通常按标注规范取最长的一段。<br>名单（词典）有帮助，但要靠上下文判断。点按钮看两个 May。',
        bodyS: '认人要看场合。同样叫"小王"，在办公室是同事，在菜单上是一道菜。名字是什么，得看它周围的词。',
        one: '难在类型歧义和边界，都要看上下文。', next: '怎么把"这一段是名字"写成每个词的标签？',
        ex: { q: 'I may go in May：两个 may 各是什么？', s: ['第一个在动词前，是情态动词', '第二个在 in 后，是月份'], a: '情态动词；时间' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'w', label: '看哪个 May', opts: [[0, '句首'], [1, '句尾']], val: 0 }],
        draw(g, s) {
          const S = ['May', 'will', 'visit', 'Berlin', 'in', 'May'], at = s.w ? 5 : 0;
          words(g, S, null, 5.6, { hl: S.map((w, i) => (i === at ? 'gold' : null)), fs: 17 });
          if (s.locked) { g.text(6, 2.8, '两个 May 同一类吗？', { bold: 1, fs: 22 }); return; }
          g.text(6, 3.4, s.w ? '前面是 in → 时间 TIME' : '后面是 will visit → 人名 PER', { bold: 1, fs: 20, c: 'gold', max: 11.4 * g.ux });
        }
      },
      {
        sec: 'B 标签', title: '开头、里面、外面',
        why: ['要让逐词分类器输出"段"，需要一种逐词的记号。', '有了标签，就能直接套用序列标注。', '日常：给队伍里每个人发"排头/队员"的牌子｜工业现场：给流水线零件标"批次首件/同批/散件"'],
        q: '一段词的起止怎么用逐词标签表示？',
        body: '<b>BIO 标签</b>：段的第一个词标 <b>B</b>（begin），段内其余词标 <b>I</b>（inside），不在任何段里的词标 <b>O</b>（outside）。带类型时写作 B-LOC、I-LOC。<br>例：the/O meeting/B-LOC room/I-LOC。这样 NER 就变成了每个词选一个标签的<b>序列标注</b>，和词性标注同一个框架。按钮切换看两种实体。',
        bodyS: '像给座位发牌：这张写"第一个"，后面几张写"同一组"，其余写"不相干"。看牌就能数出有几组人。',
        one: 'B 开头、I 里面、O 外面。', next: '为什么一定要区分 B 和 I？',
        ex: { q: 'Ana flies to Lab Three 标 BIO（Ana=PER，Lab Three=LOC）。', s: ['Ana：B-PER', 'flies、to：O', 'Lab：B-LOC，Three：I-LOC'], a: 'B-PER O O B-LOC I-LOC' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'k', label: '显示', opts: [[0, '带类型'], [1, '只看 BIO']], val: 0 }],
        draw(g, s) {
          const S = ['red', 'cup', 'to', 'Lab', 'Three'], full = ['B-OBJ', 'I-OBJ', 'O', 'B-LOC', 'I-LOC'];
          words(g, S, full.map(t => (s.k ? t[0] : t)), 5.5);
          g.text(6, 2.4, '两段：red cup（OBJ）和 Lab Three（LOC）', { bold: 1, fs: 16, max: 11.4 * g.ux });
        }
      },
      {
        sec: 'B 标签', title: '两个人名挨在一起',
        g: { q: 'Give Ana Ben\'s cup（把 Ben 的杯子给 Ana）里两个人名紧挨着。假如标签只有 I 和 O、没有 B，会出什么问题？', o: ['两个人名会被并成一段', '两个人名都会被漏掉', '第二个人名类型会变'], a: 0, why: 'I-PER I-PER 分不清是一个两词的人名还是两个单词人名；B 标出新一段的起点。' },
        why: ['紧挨着的同类实体很常见，尤其在列表里。', '标签得能说清一段从哪开始、到哪结束。', '日常：清单里两样东西写在一起，中间没有标点｜工业现场：两个零件号印在同一行'],
        q: 'B 标签到底解决什么？',
        body: '只有 I/O 时，连续的同类实体没有分界。BIO 用 <b>B</b> 表示"从这里新开一段"，于是 Ana/B-PER Ben/B-PER 是两段。<br>代价是标签数从 \\(n+1\\) 变成 \\(2n+1\\)（\\(n\\) 种实体类型）。画面切换两种记法看分段结果。',
        bodyS: '两队人紧挨着站，只说"队员"分不开。给每队第一个人戴红帽子，就一眼看出是两队。',
        one: 'B 标出新段起点，相邻同类才分得开。', next: '给定一串标签，怎么读出实体？',
        ex: { q: '4 种实体类型，BIO 一共几种标签？', s: ['\\(2\\times4+1\\)'], a: '9' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '记法', opts: [[0, '只有 I 和 O'], [1, 'BIO']], val: 1 }],
        draw(g, s) {
          const S = ['Give', 'Ana', 'Ben', "'s", 'cup'];
          if (s.locked) { words(g, S, null, 5.2); g.text(6, 2.6, '没有 B 会怎样？', { bold: 1, fs: 22 }); return; }
          words(g, S, s.m ? ['O', 'B-PER', 'B-PER', 'O', 'O'] : ['O', 'I-PER', 'I-PER', 'O', 'O'], 5.6);
          g.text(6, 2.3, s.m ? '读出两段：Ana ｜ Ben' : '读出一段："Ana Ben"', { bold: 1, fs: 20, c: s.m ? 'green' : 'red', max: 11.4 * g.ux });
        }
      },
      {
        sec: 'B 标签', title: '从标签还原实体',
        why: ['模型输出的是标签串，下游要的是实体段。', '考题常给标签让你列出实体。', '日常：看打卡记录还原谁在哪个时段上班｜工业现场：从状态位序列还原每次故障的起止'],
        q: '怎样从一串 BIO 标签读出所有实体段？',
        body: '从左到右扫：遇 <b>B</b> 开一个新段；紧接着的同类 <b>I</b> 归进这段；遇 <b>O</b> 或另一个 B，上一段结束。<br>孤立的 I（前面不是 B 或同类 I）是不合法的标签串，本课画面里直接丢掉（实际评分脚本有时当作新段开头）。改四个标签看读出几段。',
        bodyS: '沿着队伍走：见到红帽子开始记一队，后面的队员记进这队，见到路人就收工。',
        one: 'B 开段，同类 I 续段，O 或 B 收段。', next: '孤立的 I 能不能事先禁止掉？',
        ex: { q: '标签 B-OBJ I-OBJ O O B-LOC I-LOC 对应 red cup in the meeting room。实体？', s: ['位置 1–2 一段 OBJ', '位置 5–6 一段 LOC'], a: 'red cup（OBJ）、meeting room（LOC）' },
        scene: '2d', view: VIEW,
        knobs: ['a', 'b', 'c', 'd'].map((k, i) => ({ type: 'chips', k, label: ['red', 'cup', 'Lab', 'Three'][i], opts: TG.map(t => [t, t]), val: ['B', 'I', 'B', 'I'][i] })),
        draw(g, s) {
          const S = ['red', 'cup', 'Lab', 'Three'], tags = [s.a, s.b, s.c, s.d], sp = spans(tags);
          words(g, S, tags, 6.2);
          const bad = tags.some((t, i) => t === 'I' && (!i || tags[i - 1] === 'O'));
          g.text(6, 3.3, sp.length ? `读出 ${sp.length} 段` : '一段也没有', { bold: 1, fs: 20 });
          g.text(6, 2.1, sp.map(([a, b]) => `【${S.slice(a, b + 1).join(' ')}】`).join(' '), { bold: 1, fs: 20, c: 'gold', max: 11.4 * g.ux });
          if (bad) g.text(6, .9, '有孤立的 I：这串不合法', { bold: 1, c: 'red' });
        },
        info: s => `读出 <b>${spans([s.a, s.b, s.c, s.d]).length}</b> 段`
      },
      {
        sec: 'C 打分', title: '标签之间互相管',
        g: { q: '逐词分类器各自挑分最高的标签，给出 the/O meeting/I room/I。这串有什么毛病？', o: ['O 出现得太早，应该放句尾', 'I 前面是 O，这段没有开头', '两个 I 连着，同类不能重复'], a: 1, why: 'I 只能接在 B 或 I 后面。逐词独立决定时，没人管相邻标签配不配。' },
        why: ['逐词独立分类时，每个词各管各的。', '前后标签放在一起看，可能说不通。', '日常：几个人分头填同一张日程表，填完对不上｜工业现场：各工位自己定参数，合起来装不上'],
        q: '怎样让模型知道哪些标签能相邻？',
        body: '给每对相邻标签一个<b>转移分数</b>：O→I 给很低的分（这里 −5），B→I 给高分。再给每个词的每个标签一个<b>发射分数</b>（这个词像不像该标签）。整串的分数是两者相加。<br>这就是线性链<b>条件随机场</b>（conditional random field，CRF）打分的直觉。画面切换上一个标签看一行转移分。',
        bodyS: '每个词自己投票选标签，同时有一本"搭配手册"：哪两个标签能挨着，挨着加几分、扣几分。最后比总分。',
        one: '总分 = 每个词的发射分 + 相邻标签的转移分。', next: '一整串的分数怎么算？',
        ex: { q: 'B→I 分 2，O→I 分 −5。同样发射分下，B I 比 O I 多多少？', s: ['2 − (−5)'], a: '7 分' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'p', label: '上一个标签', opts: TG.map(t => [t, t]), val: 'O' }],
        draw(g, s) {
          if (s.locked) { words(g, W, ['O', 'I', 'I'], 6); g.text(6, 2.6, '这串标签哪里不对？', { bold: 1, fs: 22 }); return; }
          g.text(6, 8.2, `上一个是 ${s.p}，转到下一个标签的分`, { bold: 1, fs: 16, max: 11.4 * g.ux });
          TG.forEach((k, i) => { const x = 1 + i * 3.6, v = T[s.p][k]; chip(g, x, 5, 2.8, `→ ${k}`, { h: 1.2, fs: 20 }); chip(g, x, 3.3, 2.8, sgn(v), { h: 1.2, fs: 24, c: v < -2 ? 'red' : v > 1 ? 'green' : null }); });
          g.text(6, 1.6, '红色很低（几乎不让走），绿色鼓励', { c: 'mut', fs: 14, max: 11.4 * g.ux });
        }
      },
      {
        sec: 'C 打分', title: '算一整串的总分',
        why: ['要挑最好的标签串，得能给任一串打分。', '考试常直接让算一条序列。', '日常：把一套穿搭的单品分和搭配分加起来｜工业现场：每步得分加切换代价'],
        q: '给定句子和标签串，总分怎么算？',
        body: '\\[\\text{score}(y)=\\sum_{i=1}^{n}\\big[e_i(y_i)+t(y_{i-1},y_i)\\big]\\]\\(e_i\\) 是第 \\(i\\) 个词的发射分，\\(t\\) 是转移分，第一个词用起始分 O:0、B:0、I:−5。<br>例：O B I = 发射 3+2+3 = 8，转移 0+1+2 = 3，共 11。切换三个标签看总分。注意 meeting 单看发射，I（3）比 B（2）高。',
        bodyS: '一站一站走：每站加上"这个词像这个标签"的分，再加上"从上一个标签走过来"的分。全加起来。',
        one: '逐词加发射分和转移分。', next: '27 条串里哪条最高，要全试吗？',
        ex: { q: 'the meeting room 标 O O O 的分数？（the-O 3，meeting-O 1，room-O 1；O→O 1）', s: ['发射 3+1+1=5', '转移 0+1+1=2'], a: '7' },
        scene: '2d', view: VIEW,
        knobs: W.map((w, i) => ({ type: 'chips', k: 'abc'[i], label: w, opts: TG.map(t => [t, t]), val: ['O', 'B', 'I'][i] })),
        draw(g, s) {
          const y = [s.a, s.b, s.c];
          words(g, W, y, 6.9);
          y.forEach((t, i) => { const x = 6 + (i - 1) * 3; g.text(x, 4.2, `发射 ${sgn(E[i][t])}`, { bold: 1, fs: 16 }); const v = i ? T[y[i - 1]][t] : START[t]; g.text(x, 3.2, `${i ? '转移' : '起始'} ${sgn(v)}`, { bold: 1, fs: 16, c: v < -2 ? 'red' : 'mut' }); });
          g.text(6, 1.5, `总分 = ${sgn(score(y))}`, { bold: 1, fs: 26, c: score(y) === 11 ? 'green' : 'ink' });
        },
        info: s => `标签 ${s.a} ${s.b} ${s.c} 的总分：<b>${sgn(score([s.a, s.b, s.c]))}</b>`
      },
      {
        sec: 'C 打分', title: '还是填那张表',
        g: { q: '上一章的维特比是"上一列 × 转移，取最大，再乘发射"。分数改成相加之后，表该怎么填？', o: ['每列单独取发射最大就行', '把上一列全部相加再取平均', '上一列加转移取最大，再加发射'], a: 2, why: '结构完全一样，只是乘号换成加号。和对数域里的维特比是同一个式子。' },
        why: ['最好的标签串同样不必穷举。', '一张表就能解出，考试会让填。', '日常：走迷宫时记到每个格子的最好得分｜工业现场：带切换代价的排程'],
        q: 'CRF 怎样找总分最高的标签串？',
        body: '\\[v_i(k)=\\max_j\\big[v_{i-1}(j)+t(j,k)\\big]+e_i(k)\\]第一列是起始分加发射分。记回指针，末列取最大再倒推。本例末列最大是 I=11，回指 B，再回指 O，得 <b>O B I</b>：meeting room 是一段。<br>按"填一格"，点已填的格子看来路。',
        bodyS: '每个格子问上一列三个邻居：你的分加上走过来的分，谁最高？抄过来，再加这个词的分。',
        one: '上一列先加转移，取最大，再加发射。', next: '分数怎么变成概率？',
        drag: '点格子看来路',
        ex: { q: '上一列 O=3、B=1、I=−5；转到 B：O→B 1、B→B −1、I→B −1；meeting 作 B 发射 2。\\(v(B)\\)？', s: ['3+1=4，1−1=0，−5−1=−6', '取 4（来自 O），加 2'], a: '6，来自 O' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '填一格', on(s) { s.f = Math.min(9, s.f + 1); s.sel = [(s.f - 1) % 3, Math.floor((s.f - 1) / 3)]; } }, { type: 'button', label: '全部填', on(s) { s.f = 9; s.sel = [2, 2]; } }, { type: 'button', label: '重来', on(s) { s.f = 3; s.sel = null; } }],
        init(s) { s.f = 3; s.sel = null; },
        tap(g, s, [x, y]) { range(9, n => { const i = Math.floor(n / 3), j = n % 3; if (n < s.f && Math.abs(x - cx(i)) < 1.05 && Math.abs(y - cy(j)) < .6) s.sel = [j, i]; }); },
        draw(g, s) {
          header(g);
          if (s.locked) { range(9, n => cell(g, Math.floor(n / 3), n % 3, '')); g.text(6, .9, '乘法换成加法后怎么填？', { bold: 1, fs: 16 }); return; }
          const sel = s.sel, k = sel && TG[sel[0]];
          if (sel && sel[1] > 0) range(3, j => { const from = BP[sel[1]][k] === TG[j]; g.arrow(cx(sel[1] - 1) + 1.1, cy(j), cx(sel[1]) - 1.1, cy(sel[0]), { c: from ? 'green' : 'line', w: from ? 4 : 1.5 }); });
          range(9, n => { const i = Math.floor(n / 3), j = n % 3, isSel = sel && sel[0] === j && sel[1] === i; cell(g, i, j, n < s.f ? sgn(V[i][TG[j]]) : '', { c: isSel ? 'gold' : sel && sel[1] === i + 1 && BP[sel[1]][k] === TG[j] ? 'green' : null, lw: isSel ? 4 : 1.5 }); });
          if (sel && sel[1] > 0) { const i = sel[1]; g.text(6, .9, `max(${TG.map(j => sgn(V[i - 1][j] + T[j][k])).join(', ')}) + ${E[i][k]} = ${sgn(V[i][k])}　← 来自 ${BP[i][k]}`, { bold: 1, fs: 15, max: 11.6 * g.ux }); }
          else g.text(6, .9, '第一列 = 起始分 + 发射分', { c: 'mut', bold: 1, fs: 14 });
        },
        info: s => { if (!s.sel || !s.sel[1]) return `已填 ${s.f} / 9 格`; const [j, i] = s.sel, k = TG[j]; return `${k}（${W[i]}）：${TG.map(a => `${a} 来 ${sgn(V[i - 1][a])}+${sgn(T[a][k])}`).join('，')}`; }
      },
      {
        sec: 'C 打分', title: '分数变成概率',
        noterm: ['归一化'],
        why: ['训练时要说"正确那串的可能性有多大"。', '分数可正可负，不能直接当概率。', '日常：把评委打分换成胜出的比例｜工业现场：把多个故障假设的得分换成占比'],
        q: 'CRF 怎样把一串的总分换成概率？',
        body: '取指数变成正数，再除以所有标签串的总和：\\[P(y\\mid x)=\\frac{e^{\\text{score}(y)}}{\\sum_{y\'}e^{\\text{score}(y\')}}\\]分母要对全部 \\(K^n\\) 串求和，实际用类似维特比的递推（把取最大换成求和）。训练就是让正确串占的比例变大。<br>和 HMM 的区别：CRF 直接建模 \\(P(\\text{标签}\\mid\\text{词})\\)，发射分可以用任意特征（大小写、前后词）。拖三个候选的 \\(e^{\\text{score}}\\)。',
        bodyS: '每个候选有个"气势值"（指数后的分）。某一串的概率就是它的气势占全场的几成。',
        one: '取指数再归一化，得到整串的概率。', next: '模型给出实体段之后，怎么判对错？',
        ex: { q: '只有三条候选，\\(e^{\\text{score}}\\) 分别是 6、3、1。第一条的概率？', s: ['总和 10', '6/10'], a: '0.6' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'a', label: '串甲 e^分', min: 1, max: 20, step: 1, val: 6 }, { k: 'b', label: '串乙 e^分', min: 1, max: 20, step: 1, val: 3 }, { k: 'c', label: '串丙 e^分', min: 1, max: 20, step: 1, val: 1 }],
        draw(g, s) {
          const z = s.a + s.b + s.c;
          g.text(6, 8.3, `分母 = ${s.a} + ${s.b} + ${s.c} = ${z}`, { bold: 1, fs: 18 });
          L.hbars(g, 1, 7, [['串甲', s.a / z, fmt(s.a / z, 2), 'blue'], ['串乙', s.b / z, fmt(s.b / z, 2), 'gold'], ['串丙', s.c / z, fmt(s.c / z, 2), 'purple']], { max: 1, bw: 7, lw: 2.4, lh: 1.6 });
          g.text(6, 1.4, '三个概率加起来是 1', { c: 'mut', bold: 1 });
        },
        info: s => `串甲概率 = ${s.a} / ${s.a + s.b + s.c}`
      },
      {
        sec: 'D 评分', title: '差一个词算不算对',
        g: { q: '正确答案是 red cup（物体）一段。系统只圈了 cup。按通行的整段评分，这次怎么记？', o: ['记对一半，半个正确', '记对，类型没有错', '多报一段，又漏一段'], a: 2, why: '整段评分要求起点、终点、类型全对。cup 不算对（多报一段），red cup 没被找到（漏一段）。' },
        why: ['下游拿到的是圈出来的一段一段文字。', '圈得不完全准时怎么记分，要先约定好。', '日常：抄电话号码抄错了一位｜工业现场：零件号只录了一半'],
        q: '实体识别按什么单位评分？',
        body: '按<b>实体段</b>评：一个预测段只有<b>起点、终点、类型</b>都和某个正确段完全一样才算真正例（TP）。其余预测段是假正例（FP），没被命中的正确段是假负例（FN），再按第 3 章的公式算查准率、查全率、F1。<br>拖动第一段的起点和终点看分数。',
        bodyS: '像找名字的考试：圈多一个词、少一个词、类型写错，这一题都不给分。不给半分。',
        one: '起止和类型全对才算对，错一段同时记 FP 和 FN。', next: '一组结果整体的分怎么算？',
        ex: { q: '正确 2 段，系统报 2 段，其中 1 段完全对、1 段边界错。P、R？', s: ['TP=1，FP=1，FN=1'], a: 'P = R = 0.5' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'p', label: '预测起点（第几个词）', min: 2, max: 4, step: 1, val: 4 }, { k: 'q', label: '预测终点（第几个词）', min: 4, max: 5, step: 1, val: 4 }],
        draw(g, s) {
          const S = SENT.slice(0, 5);
          g.text(1.3, 8.3, '正确', { bold: 1, c: 'green' }); words(g, S, null, 6.9, { hl: S.map((w, i) => (i === 2 || i === 3 ? 'green' : null)), fs: 16 });
          g.text(1.3, 5.3, '系统', { bold: 1, c: 'gold' }); words(g, S, null, 3.9, { hl: S.map((w, i) => (i >= s.p - 1 && i <= s.q - 1 ? 'gold' : null)), fs: 16 });
          if (s.locked) { g.text(6, 1.8, '这次怎么记？', { bold: 1, fs: 22 }); return; }
          const ok = s.p === 3 && s.q === 4;
          g.text(6, 1.8, ok ? 'TP = 1，FP = 0，FN = 0' : 'TP = 0，FP = 1，FN = 1', { bold: 1, fs: 22, c: ok ? 'green' : 'red' });
        }
      },
      {
        sec: 'D 评分', title: '整批结果算一个 F1',
        why: ['报告里通常给一个 F1。', '考题给几段正确和预测，让手算。', '日常：体检漏诊和误诊都要记｜工业现场：缺陷检测同时看漏检和误检'],
        q: '多段实体时 F1 怎么算？',
        body: '先数 TP、FP、FN，再算 \\[P=\\frac{TP}{TP+FP},\\quad R=\\frac{TP}{TP+FN},\\quad F_1=\\frac{2PR}{P+R}\\]画面里正确答案是三段。切换系统输出的好坏，对照数字。多个类型时可按第 3 章的宏平均或微平均汇总。<br>只看逐词准确率会很高，因为多数单词是 O。',
        bodyS: '把找到的名字摊开数：完全对的几个、乱报的几个、漏掉的几个，再套公式。',
        one: '先数三个数，再套 P、R、F1。', next: '名字认出来了。整句话的结构又怎么描述？',
        ex: { q: '正确 3 段，系统报 4 段，其中完全对 2 段。F1？', s: ['P = 2/4，R = 2/3', 'F1 = 2×2/(4+3)'], a: '4/7 ≈ 0.57' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'm', label: '系统', opts: [[0, '边界错'], [1, '多报'], [2, '全对']], val: 0 }],
        draw(g, s) {
          const pred = [[['OBJ', 3, 3], ['LOC', 6, 7], ['TIME', 9, 9]], [['OBJ', 2, 3], ['LOC', 6, 7], ['TIME', 9, 9], ['LOC', 5, 5]], GOLD][s.m];
          const name = e => `${e[0]}:${SENT.slice(e[1], e[2] + 1).join(' ')}`;
          g.text(6, 8.3, `正确：${GOLD.map(name).join('　')}`, { bold: 1, fs: 14, c: 'green', max: 11.4 * g.ux });
          g.text(6, 7.1, `系统：${pred.map(name).join('　')}`, { bold: 1, fs: 14, c: 'gold', max: 11.4 * g.ux });
          const m = prf(pred);
          [['TP', m.tp, 'green'], ['FP', m.fp, 'red'], ['FN', m.fn, 'red']].forEach(([n, v, c], i) => chip(g, 1 + i * 3.5, 4.4, 3, `${n} = ${v}`, { h: 1.3, fs: 22, c }));
          g.text(6, 2.7, `P = ${fmt(m.P, 2)}　R = ${fmt(m.R, 2)}`, { bold: 1, fs: 20 }); g.text(6, 1.3, `F1 = ${fmt(m.F, 2)}`, { bold: 1, fs: 26 });
        }
      }
    ],
    quiz: [
      { q: 'BIO 记法里的 B 表示什么？', o: ['这个词是一个实体段的最后一个词', '这个词在任何实体段的外面', '这个词是一个实体段的第一个词', '这个词的类型还没有确定下来'], a: 2, e: 'B = begin，段的开头。' },
      { q: '有 3 种实体类型时，BIO 一共有几种标签？', o: ['4 种', '7 种', '6 种', '9 种'], a: 1, e: '每种类型各有 B 和 I，再加一个 O：2×3+1 = 7。' },
      { q: '标签串里出现 O 后面紧跟 I-LOC，说明什么？', o: ['这是一个只有一个词的地点段', '这段地点和前一段应当合并', '这串标签不符合 BIO 规则', '前一个词也属于这个地点段'], a: 2, e: 'I 只能接在同类的 B 或 I 后面。' },
      { q: 'CRF 里转移分数的作用是什么？', o: ['衡量相邻两个标签搭配得好不好', '衡量一个词像不像某个标签', '统计语料里每个词一共出现几次', '决定句子应该在哪里切开'], a: 0, e: '发射分管"词和标签"，转移分管"标签和标签"。' },
      { q: '整段评分时，预测段比正确段少了一个词，记作什么？', o: ['按词的比例记一部分分数', '只记一个漏掉的正确段', '只记一个多报的错误段', '一个假正例加一个假负例'], a: 3, e: '预测段没对上（FP），正确段没被找到（FN）。' },
      { q: '为什么不用逐词准确率评价实体识别？', o: ['逐词准确率算起来比 F1 更慢', '多数词是 O，全判 O 也能得高分', '逐词准确率没有办法处理多种实体类型', '它要求知道每个词的词性标签'], a: 1, e: 'O 占绝大多数，什么都不找也很"准"。' }
    ],
    drills: [
      {
        q: '句子 Send the box to Dock Four at noon。标签依次是 O O B-OBJ O B-LOC I-LOC O B-TIME。列出实体段和类型。', en: 'For "Send the box to Dock Four at noon" with tags O O B-OBJ O B-LOC I-LOC O B-TIME, list the entity spans and their types.',
        s: ['第 3 个词 B-OBJ：box，下一个是 O，结束', '第 5、6 个词：Dock Four（LOC）', '第 8 个词：noon（TIME）'], a: 'box(OBJ)、Dock Four(LOC)、noon(TIME)'
      },
      {
        q: '两个词 go left，标签 O、B。起始分 O 0、B 0；转移 O→O 1、O→B 2、B→O 0、B→B −1；发射 go：O 4、B 1；left：O 1、B 3。用表格找最高分标签串。', en: 'Words "go left", tags O and B. Start O 0, B 0; transitions O→O 1, O→B 2, B→O 0, B→B −1; emissions go: O 4, B 1; left: O 1, B 3. Find the best tag sequence.',
        s: ['第一列：O=4，B=1', 'O(left)：max(4+1, 1+0)=5，加 1 得 6', 'B(left)：max(4+2, 1−1)=6，加 3 得 9', '末列最大 B=9，回指 O'], a: 'O B，总分 9'
      },
      {
        q: '上题中只考虑 O O 和 O B 两条串，它们的总分是 6 和 9。按 CRF，O B 的概率是多少（用 e 表示即可）？', en: 'Considering only the two sequences O O (score 6) and O B (score 9), what is the CRF probability of O B? Express it with e.',
        s: ['\\(e^9/(e^6+e^9)\\)', '上下同除以 \\(e^6\\)：\\(e^3/(1+e^3)\\)', '\\(e^3\\approx20.1\\)'], a: '约 0.95'
      },
      {
        q: '正确实体 5 段，系统报 4 段，其中 3 段起止和类型全对，1 段类型错。求 P、R、F1。', en: 'There are 5 gold entities; the system predicts 4, of which 3 match exactly and 1 has the wrong type. Compute precision, recall and F1.',
        s: ['TP=3，FP=1，FN=2', 'P=3/4，R=3/5', '\\(F_1=2\\cdot3/(4+5)\\)'], a: 'P=0.75，R=0.6，F1=2/3'
      }
    ],
    summary: [
      { t: 'NER', d: '找出名字段的起止并给类型：PER、ORG、LOC 等。' },
      { t: 'BIO', d: 'B 开头、I 里面、O 外面，共 2n+1 种标签。' },
      { t: 'CRF 打分', d: '发射分加转移分；取指数归一化成概率。', f: '\\text{score}(y)=\\sum_i [e_i(y_i)+t(y_{i-1},y_i)]' },
      { t: '解码', d: '同维特比，乘换成加。', f: 'v_i(k)=\\max_j[v_{i-1}(j)+t(j,k)]+e_i(k)' },
      { t: '评分', d: '按整段，起止类型全对才算；看 F1。' }
    ],
    read: [
      { b: 'jm', s: '第 18 章 Sequence Labeling for Parts of Speech and Named Entities', t: '实体、BIO 标签、条件随机场和评价' }
    ]
  });
})();
