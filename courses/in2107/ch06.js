/* IN2107 第 6 章：引用与学术诚信。原始来源、要不要引、改写与抄袭、标记位置、BibTeX、参考文献、生成式 AI */
(function () {
  const { seg, fmt, clamp, lerp, range } = LA, L = LIB_in2107, V = { x: [0, 12.5], y: [0, 10] };
  let mc = null; try { mc = document.createElement('canvas').getContext('2d'); } catch (e) { /* 校验器里没有画布 */ }
  const mw = (s, fs, b) => { if (mc) { mc.font = `${b ? 800 : 500} ${fs}px ${G2.FONT}`; const w = mc.measureText(s).width; if (w > 0) return w; } return L.width(s, fs); };
  /* 彩色分段文字：toks=[{s,c,bg,bold,line}]，返回占用高度（世界单位） */
  const flow = (g, x, y, toks, w, fs, lh = 1.75) => {
    const fk = L.fk(g), W = w * g.ux, LH = fs * fk * lh / g.uy; let cx = 0, cy = y - LH / 2, run = null; const put = () => { if (!run || !run.s) return; const a = x + run.x / g.ux, b = mw(run.s, fs * fk, run.t.bold) / g.ux, k = run.t; if (k.bg) g.rect(a, cy - LH * .42, b, LH * .84, { fill: k.bg, fa: .3, c: null, r: 3 }); g.text(a, cy, run.s, { align: 'left', fs, c: k.c || 'ink', bold: k.bold, bg: false }); };
    toks.forEach(k => (k.s.match(/[A-Za-z0-9.,:;()\/\-–"&%'\[\]=]+\s?|\s|[^]/gu) || []).forEach(u => { const d = mw(u, fs * fk, k.bold); if (cx + d > W && cx > 0 && !/^[，。；：、”」）,.]/.test(u)) { put(); run = null; cx = 0; cy -= LH; } if (!run || run.t !== k) { put(); run = { s: '', x: cx, t: k }; } run.s += u; cx += d; })); put(); return y - cy + LH / 2;
  };
  const mark = (v, src, n = 4) => { const m = Array(v.length).fill(false); for (let i = 0; i + n <= v.length; i++) if (src.includes(v.slice(i, i + n))) for (let j = 0; j < n; j++) m[i + j] = true; return m; };
  const runs = (v, m, bg) => { const o = []; [...v].forEach((c, i) => { const l = o[o.length - 1]; if (l && l.h === m[i]) l.s += c; else o.push({ s: c, h: m[i], bg: m[i] ? bg : null }); }); return o; };

  RCI.chapter(6, {
    title: '引用与学术诚信', en: 'Citation and Academic Integrity',
    intro: { need: '第 5 章的段落写法；知道论文末尾有参考文献表。', goals: ['沿着引用链查清一个数字，并决定该引哪一篇', '判断一句话要不要标出处，标在哪里', '区分直接引用、改写、概括和抄袭', '从 BibTeX 生成完整的文献条目，并查出参考文献表里的错误', '按教席规定使用生成式 AI，并逐条核对它给出的文献'] },
    steps: [
      {
        sec: 'A 为何引', title: '别人文章里的数字，引谁',
        why: ['上一章写比较句时用了很多数字，每个数字都来自某篇论文。', '数字常常被转手好几次，出处要讲究。', '日常：新闻里常见"研究显示"这几个字｜研讨课：报告时常有人问某个数字出自哪里'],
        g: { q: '综述 S 写道"D 的方法成功率约 90%"。你想用这个数字，应该引谁？', o: ['引综述 S，因为你是在那里看到的', '去读 D 的原文，核对后引 D', '两篇都不引，写"据报道"'], a: 1, why: '转述常常丢掉条件或四舍五入。只有打开原文，才知道数字是多少、在什么条件下测的。功劳也该记给做出成果的人。' },
        q: '别人的数字，从哪里引？',
        body: '<b>原始来源</b>（primary source）是最先给出这个结果的论文；转述它的综述、博客、新闻是<b>二手来源</b>。<br>点画面里的任一站，看从那里抄数字，你的论文会写成什么。每传一手，圆牌上的<b>条件</b>就掉几个，数字也往好听的方向漂。<br>做法：在二手来源里发现线索，<b>顺着它的参考文献找到原文</b>，读到那张表，再引原文。实在找不到原文时，才写"转引自"，并把两者都列清楚。',
        bodyS: '一杯果汁，每经过一个人的手就兑一次水，还贴上更漂亮的标签。到你手里时，标签写着"纯天然百分百"，杯子里几乎是水。<br>点不同的站，看你接到的是哪一杯。<b>走到源头</b>那一站，才有完整的条件和准确的数字。注意第二站就已经变味了：它并没有恶意，只是图省事，少写了几个字。',
        one: '引你读过的原文，别引别人的转述。', next: '是不是每句话都要标出处？',
        note: '四个来源和数字都是虚构的，用来演示失真的过程。',
        drag: '点任意一站，从那里引用',
        scene: '2d', view: V,
        init(s) { s.k = 2; s.v = 86; s.N = [['论文 D', '原始来源', 86, [1, 1, 1], '成功率 86%（200 次，单个物体，300–600 lx）[D]'], ['综述 S', '二手', 90, [1, 1, 0], '成功率约 90%（室内，单个物体）[S]'], ['博客', '三手', 95, [0, 1, 0], '对单个物体的成功率超过 95% [博客]'], ['新闻', '四手', 100, [0, 0, 0], '机器人已经能可靠地抓取玻璃杯 [新闻]']]; s.C = ['200 次', '单个物体', '300–600 lx']; },
        tap(g, s, p) { s.N.forEach((_, i) => { if (Math.abs(p[0] - (1.6 + i * 3.1)) < 1.4 && p[1] > 3.3) s.k = i; }); },
        draw(g, s, t, dt) {
          const X = i => (s.locked ? 4.7 : 1.6) + i * 3.1; s.N.forEach(([n, d, v, q, w], i) => {
            if (s.locked && i > 1) return;
            const x = X(i), on = i === s.k && !s.locked, c = ['green', 'gold', 'orange', 'red'][i]; g.rect(x - 1.35, 3.4, 2.7, 5.9, { fill: on ? c : 'panel', fa: on ? .13 : .8, c: on ? c : 'line', w: on ? 3.5 : 1.5, r: 14 }); g.text(x, 8.85, n, { bold: 1, fs: 18, c, bg: false }); g.text(x, 8.3, d, { fs: 13, c: 'mut', bg: false }); g.text(x, 7.25, s.locked && i === 0 ? '？' : i < 3 ? (i ? (i === 1 ? '约 ' : '> ') : '') + v + '%' : '"可靠"', { bold: 1, fs: 24, bg: false });
            s.C.forEach((z, j) => { if (s.locked) return; const y = 6.2 - j * .85; if (q[j]) { g.rect(x - 1.12, y - .32, 2.24, .64, { fill: 'teal', fa: .16, c: 'teal', r: 10 }); g.text(x, y, j === 2 && i === 1 ? '室内' : z, { fs: 13.5, c: 'teal', bold: 1, bg: false }); } else if (j === 2 && i === 1) { g.rect(x - 1.12, y - .32, 2.24, .64, { fill: 'gold', fa: .16, c: 'gold', r: 10 }); g.text(x, y, '"室内"', { fs: 13.5, c: 'gold', bold: 1, bg: false }); } else { g.rect(x - 1.12, y - .32, 2.24, .64, { c: 'red', dash: true, w: 1.2, r: 10, a: .5 }); g.text(x, y, '条件丢失', { fs: 12.5, c: 'red', a: .75, bg: false }); } });
            if (i < (s.locked ? 1 : 3)) { const u = (t * .5 + i * .33) % 1; g.arrow(x + 1.4, 8.6, x + 1.7, 8.6, { c: 'mut', w: 3 }); g.dot(lerp(x + 1.3, x + 1.8, u), 8.6, { r: 4, c: 'orange', a: 1 - u }); }
          });
          const N = s.N[s.k], c = ['green', 'gold', 'orange', 'red'][s.k]; g.rect(.3, .3, 11.9, 2.6, { fill: 'panel', c: s.locked ? 'line' : c, w: 2.5, r: 14 }); g.text(.7, 2.4, '你的论文里会写成：', { align: 'left', fs: 14, c: 'mut', bg: false }); g.text(6.25, 1.65, s.locked ? '先猜一猜' : N[4], { bold: 1, fs: 19, bg: false, max: 11.4 * g.ux }); if (!s.locked) g.text(6.25, .8, ['数字和条件都完整，读者能直接核对', '数字被凑整，光照条件变成了含糊的"室内"', '次数和光照都没了，数字又涨了 5 个点', '没有数字，没有条件，无法核对'][s.k], { fs: 15, c, bold: 1, bg: false });
        }
      },
      {
        sec: 'A 为何引', title: '要标出处，还是不用标',
        why: ['知道了引原文，还得知道哪些句子需要引。', '漏标会被当成占用别人的成果，满篇乱标又看不出哪些是你的想法。', '日常：说"今天周三"不用证明，说"这药有效"要拿出依据｜研讨课：每写一句就问"这是谁说的、谁做的"'],
        q: '是不是每句话都要标出处？',
        body: '判断只问一句：<b>这个内容是从别人那里来的吗？</b><br>• <b>要标</b>：别人的数据、观点、方法、图表、代码，以及借来的思路和文章结构；<br>• <b>不用标</b>：人人都知道的常识，你自己的工作、计算和判断。<br>学院的行为守则把<b>图、数据、表格、代码、思路和提纲</b>都算在内，"照着重画的图"也算。<br>拿不准就标。多标一条最多显得啰唆，漏标一条可能是诚信问题。画面中间是一句话，点左边或右边把它分进去。',
        bodyS: '借东西要写借条，用自己家的东西不用写。难点只在于分清<b>哪样是借的</b>：思路、图、代码看上去没有标价，其实都有主人。<br>中间的卡片一张张来，点左边写借条，点右边算自己的。分错了卡片会变红。八张卡片都分完以后，数一数两个格子各有几张：借来的东西往往比你以为的多。',
        one: '来自别人的内容就标，常识和自己的判断不用标。', next: '标了出处之后，原文能怎么用？',
        drag: '点左边或右边的格子，给卡片分类',
        knobs: [{ type: 'button', label: '重新来', on(s) { s.i = 0; s.r = []; } }],
        scene: '2d', view: V,
        init(s) { s.i = 0; s.r = []; s.p = [6.25, 7.6]; s.Q = [['D 在统一评测上的成功率是 74%。', 1, '别人测的数据'], ['水在标准大气压下约 100 °C 沸腾。', 0, '常识'], ['照着论文 H 的图 2 重新画的流程图', 1, '重画的图也要标'], ['本文把 14 篇论文分成三类。', 0, '你自己的工作'], ['改自网上公开代码的抓取规划函数', 1, '代码和文字一样'], ['"感知、规划、执行"的章节结构来自一篇综述', 1, '借来的结构'], ['综合表 3，本文认为 I 更适合仓库。', 0, '你的判断，表 3 已标出处'], ['人们拿玻璃杯时更依赖触觉。', 1, '研究结论，读者会问依据']]; },
        tap(g, s, p) { if (s.i >= 8 || p[1] > 6.4) return; const v = p[0] < 6.25 ? 1 : 0; s.r.push(v); s.i++; s.fx = 1; },
        draw(g, s, t, dt) {
          s.fx = Math.max(0, (s.fx || 0) - (dt || 0) * 3); [['要标出处', 'blue', .3], ['不用标', 'green', 6.4]].forEach(([n, c, x], j) => { g.rect(x, .3, 5.8, 5.9, { fill: c, fa: .08, c, w: 2.5, r: 16 }); g.text(x + 2.9, 5.75, n, { bold: 1, fs: 18, c, bg: false }); let k = 0; s.r.forEach((v, i) => { if (v !== (j ? 0 : 1)) return; const q = s.Q[i], ok = v === q[1], y = 4.75 - k++ * .84; g.rect(x + .2, y - .12, 5.4, .74, { fill: ok ? 'panel' : 'red', fa: ok ? 1 : .12, c: ok ? 'line' : 'red', w: ok ? 1 : 2, r: 8 }); g.text(x + .4, y + .25, `${ok ? '✓' : '✗'} ${q[0]}`, { align: 'left', fs: 13, c: ok ? 'ink' : 'red', bg: false, max: 5.1 * g.ux }); }); });
          if (s.i < 8) { const y = 7.0 + s.fx * 1.5; g.rect(1.8, y, 8.9, 2, { fill: 'panel', c: 'ink', w: 2.5, r: 14, a: 1 - s.fx }); g.text(6.25, y + 1.2, s.Q[s.i][0], { bold: 1, fs: 19, bg: false, a: 1 - s.fx, max: 8.5 * g.ux }); g.text(6.25, y + .45, `第 ${s.i + 1} / 8 张　← 点左边　　点右边 →`, { fs: 13.5, c: 'mut', bg: false, a: 1 - s.fx }); } else { const n = s.r.filter((v, i) => v === s.Q[i][1]).length; g.text(6.25, 8.3, `对了 ${n} / 8`, { bold: 1, fs: 30, c: n === 8 ? 'green' : 'orange', bg: false }); g.text(6.25, 7.4, n === 8 ? '全部分对' : '红色的几张再想想：内容是谁的？', { fs: 15, c: 'mut', bg: false }); }
        },
        info: s => s.i ? `上一张：${s.r[s.i - 1] === s.Q[s.i - 1][1] ? '<span class="ok">对。</span>' : '<b class="no">再想想。</b>'}${s.Q[s.i - 1][2]}，${s.Q[s.i - 1][1] ? '要标出处' : '不用标'}` : '从第一张开始。'
      },
      {
        sec: 'B 改写', title: '引用、改写、概括，还是抄袭',
        g: { q: '把原句里的几个词换成同义词，句子结构不变，末尾标了出处 [D]。这样可以吗？', o: ['不行，句子结构还是别人的', '可以，已经标了出处就行', '可以，换掉三个以上的词就够'], a: 0, why: '出处说明了内容的来源，却没有说明措辞的来源。读者会以为这些措辞是你写的。要么加引号照抄，要么合上原文用自己的结构重写。' },
        why: ['上一步解决了要不要标，这一步解决怎样使用原文。', '三种正当用法各有写法，弄清区别才知道自己在做哪一种。', '日常：转述朋友的话，和假装是自己说的，是两回事｜研讨课：是否查重以你的教席为准；评分者往往一眼就能看出文风突变'],
        q: '标了出处之后，原文能怎么用？',
        body: '<b>直接引用</b>：一字不差，加引号，标出处。<b>改写</b>（paraphrase）：用自己的结构重说一个意思，标出处。<b>概括</b>（summary）：把几篇压成一句，标出处。<br>切换六种写法。黄色标出的是和原文<b>连续四个字以上相同</b>的部分，由程序现算。<br>做出真正的改写：读懂原文 → <b>合上</b> → 讲给自己听 → 写下来 → 打开原文核对事实 → 标出处。<br>重合率只是提醒，<b>没有"低于百分之几就安全"的线</b>：重合为零、没有出处，同样是占用别人的思想，属于<b>抄袭</b>。',
        bodyS: '同学借你一篇作文。照抄并写明"这段是他写的"，可以；看完合上本子，用自己的话讲一遍并说"这是他的想法"，也可以；把"漂亮"换成"美丽"再交上去，<b>谁都看得出来</b>。<br>逐个切换，看黄色痕迹和下面两盏检查灯。第三种最容易误以为没事。第五种正好相反，藏得最深。',
        one: '照抄加引号，改写换结构，两者都要标出处。', next: '出处标记具体贴在哪个位置？',
        note: '原文是为本课编写的虚构例句。学院守则要求逐字引用加引号，意译也要标出处，而且标记要紧挨着所引内容。',
        knobs: [{ type: 'chips', k: 'k', label: '写法', opts: [[0, '① 加引号'], [1, '② 照抄'], [2, '③ 换几个词'], [3, '④ 重新组织'], [4, '⑤ 忘标出处'], [5, '⑥ 概括']], val: 2 }],
        scene: '2d', view: V,
        init(s) { s.src = '透明物体会让深度相机产生大片空洞，因此我们先用彩色图像补全深度，再交给原有的抓取规划器。'; s.T = [['D 的作者写道："我们先用彩色图像补全深度，再交给原有的抓取规划器" [D]。', 1, 1, 1, '直接引用，正当', '措辞属于原作者，引号说明了这一点。'], ['透明物体会让深度相机产生大片空洞，因此我们先用彩色图像补全深度，再交给原有的抓取规划器 [D]。', 0, 1, 0, '照抄没加引号，不行', '读者会以为这句话是你写的。加上引号，或者重写。'], ['透明物品会使深度相机出现大片空洞，所以他们先用彩色图片补全深度，再交给已有的抓取规划器 [D]。', 0, 1, 0, '只换了词，不行', '语序和结构原封不动。标了出处也不够。'], ['D 没有改动规划器，而是在感知端解决问题：缺失的距离值由颜色信息推断出来 [D]。', 1, 1, 1, '真正的改写，正当', '换了切入点和句式，事实不变，出处清楚。'], ['缺失的距离值可以由颜色信息推断出来，这样就不必改动规划器。', 1, 0, 1, '没有出处，不行', '重合率几乎为零，可是想法来自 D。这也是抄袭。'], ['一类方法只修补感知的输入，其余模块保持不变 [D, K]。', 1, 1, 1, '概括，正当', '把两篇论文的共同点压成一句，适合写综述。']]; },
        draw(g, s, t) {
          const T = s.T[s.k], ma = mark(T[0], s.src), ms = mark(s.src, T[0]), cnt = [...T[0]].filter(c => /[\u4e00-\u9fff]/.test(c)).length, hit = [...T[0]].filter((c, i) => ma[i] && /[\u4e00-\u9fff]/.test(c)).length, pc = Math.round(100 * hit / cnt); s.pc = pc;
          g.rect(.3, 7, 11.9, 2.6, { fill: 'panel', c: 'mut', w: 1.5, r: 12 }); g.text(.65, 9.2, '原文（论文 D，虚构）', { align: 'left', bold: 1, fs: 14, c: 'mut', bg: false }); flow(g, .65, 8.85, runs(s.src, s.locked ? ms.map(() => false) : ms, 'gold'), 11.2, g.ux < 40 ? 12.5 : 18);
          const ok = T[1] && T[2], c = s.locked ? 'line' : ok ? 'green' : 'red'; g.rect(.3, 3.7, 11.9, 2.9, { fill: s.locked ? 'panel' : c, fa: s.locked ? 1 : .07, c, w: 3, r: 12 }); g.text(.65, 6.2, '你的写法', { align: 'left', bold: 1, fs: 14, c: 'mut', bg: false }); flow(g, .65, 5.85, runs(T[0], s.locked ? ma.map(() => false) : ma, 'gold'), 11.2, g.ux < 40 ? 12.5 : 18);
          if (s.locked) return; g.text(1.7, 2.85, pc + '%', { bold: 1, fs: 32, c: 'gold', bg: false }); g.text(1.7, 2.1, '与原文连续重合', { fs: 13, c: 'mut', bg: false }); g.rect(.4, 1.3, 2.6, .3, { fill: 'line', fa: .6, c: null, r: 6 }); g.rect(.4, 1.3, 2.6 * pc / 100, .3, { fill: 'gold', c: null, r: 6 });
          [[T[2], '有出处'], [T[1], s.k === 0 ? '照抄处有引号' : '措辞或结构是自己的']].forEach(([v, n], i) => { const y = 2.75 - i * .95; g.dot(3.9, y, { r: 11, c: v ? 'green' : 'red' }); g.text(3.9, y, v ? '✓' : '✗', { bold: 1, fs: 14, c: 'white', bg: false }); g.text(4.3, y, n, { align: 'left', fs: 14.5, bg: false, max: 3 * g.ux }); }); g.rect(7.4, .5, 4.8, 2.85, { fill: c, fa: .12, c, w: 2, r: 12 }); g.text(9.8, 2.7, T[4], { bold: 1, fs: 17, c, bg: false }); L.para(g, 7.7, 2.25, T[5], 4.25, { fs: 14 });
        }
      },
      {
        sec: 'B 改写', title: '标记贴在哪里，读者才查得到',
        g: { q: '第一句已经标了 [H]。隔了一句，又用到 H 的另一个数字。还要再标吗？', o: ['不用，同一来源标过一次就管到底', '改成只在段末合标一次更清爽', '要，在这个数字旁边再标一次'], a: 2, why: '标记只管紧挨着它的内容。隔了别的句子，读者分不清这个数字是 H 的还是你自己的，所以同一来源也要再标。' },
        q: '出处标记具体贴在哪个位置？',
        body: '规则：标记<b>紧挨着</b>它支持的那部分内容，放在前面或后面都行。<br>一句话里两个数字来自两篇论文，就标两处；一个说法由两篇共同支持，写在一起，如 [H, I]；<b>自己的判断不标</b>，并用"本文认为""因此"等词让读者看出这是你说的。<br>同一来源再次使用，<b>需要再标一次</b>，前面标过不能管到后面。<br>点画面里每一行末尾的小方块，换标记，直到四行都变绿。绿线表示读者能顺着找到正确的论文。',
        bodyS: '冰箱里四个饭盒，两个是室友的。只在冰箱门上贴一张"有些是室友的"，谁也不敢动。每个盒子<b>各贴各的名字</b>，自己的那盒不贴，一目了然。<br>点每行后面的方块贴标签，把每盒都对上主人。先按一下"只在段末贴一次"，看看连线乱成什么样，再一个个改过来，体会读者找路的感觉。',
        one: '标记紧挨着内容；自己的判断不标，但要说明是自己的。', next: '除了文字，图、代码、翻译、合作怎么算？',
        drag: '点每行右边的方块，切换标记',
        knobs: [{ type: 'button', label: '只在段末贴一次', on(s) { s.v = [0, 0, 0, 3]; } }, { type: 'button', label: '看参考贴法', on(s) { s.v = [1, 2, 3, 0]; } }],
        scene: '2d', view: V,
        init(s) { s.v = [0, 0, 0, 3]; s.a = [1, 2, 3, 0]; s.O = ['无', '[H]', '[I]', '[H, I]']; s.T = [['H 在统一评测上达到 84%，', 'H 的数据'], ['I 达到 82%。', 'I 的数据'], ['两者都先重建三维形状，再规划抓取。', '两篇共同的做法'], ['因此本文认为，要求实时的仓库应优先考虑 I。', '你自己的判断']]; },
        tap(g, s, p) { s.T.forEach((_, i) => { if (L.hit(p, 7.1, 7.2 - i * 1.75, 1.7, 1.3)) s.v[i] = (s.v[i] + 1) % 4; }); },
        draw(g, s, t) {
          if (s.locked) { [['H 在统一评测上达到 84%。', '[H]'], ['两种方法都先重建三维形状。', ''], ['H 每次感知耗时 2.5 秒。', '？']].forEach(([x, m], i) => { const y = 6.9 - i * 2; g.rect(1.2, y, 10.1, 1.4, { fill: 'panel', c: m === '？' ? 'blue' : 'line', w: 2.5, r: 12 }); g.text(1.7, y + .7, x, { align: 'left', bold: 1, fs: 17, bg: false }); if (m) g.text(10.5, y + .7, m, { bold: 1, fs: m === '？' ? 28 : 19, c: m === '？' ? 'blue' : 'ink', bg: false }); }); g.text(6.25, 9.3, '同一段里的三句话', { fs: 15, c: 'mut', bg: false }); return; }
          const N = [[11.3, 7.2, 'H'], [11.3, 3.6, 'I']]; g.text(11.3, 9.2, '参考文献', { bold: 1, fs: 15, c: 'mut', bg: false });
          s.T.forEach(([x, w], i) => { const y = 7.2 - i * 1.75, v = s.v[i], ok = v === s.a[i], c = s.locked ? 'line' : ok ? 'green' : 'red'; [0, 1].forEach(j => { const has = v >> j & 1, need = s.a[i] >> j & 1; if (s.locked) return; if (has && need) g.line(8.8, y + .65, N[j][0] - .45, N[j][1], { c: 'green', w: 3 }); else if (has) g.line(8.8, y + .65, N[j][0] - .45, N[j][1], { c: 'red', w: 2.5 }); else if (need) g.line(8.8, y + .65, N[j][0] - .45, N[j][1], { c: 'red', w: 1.5, dash: true, a: .6 }); }); g.rect(.3, y, 6.6, g.ux < 40 ? 1.55 : 1.3, { fill: ok && !s.locked ? 'green' : 'panel', fa: ok && !s.locked ? .1 : 1, c, w: 2.5, r: 10 }); const nw = g.ux < 40; g.text(.6, y + (nw ? 1.06 : .85), nw ? L.wrap(x, 6.1 * g.ux, 13) : x, { align: 'left', bold: 1, fs: nw ? 13 : 15.5, bg: false, max: nw ? 0 : 6.2 * g.ux }); g.text(.6, y + (nw ? .22 : .32), s.locked ? '' : w, { align: 'left', fs: 12.5, c: 'mut', bg: false }); L.btn(g, 7.1, y, 1.7, 1.3, s.O[v], { on: v > 0, c: s.locked ? 'gray' : ok ? 'green' : 'red', fs: 17 }); });
          N.forEach(([x, y, n]) => { L.page(g, x - .45, y - .65, .95, 1.3); g.text(x, y, n, { bold: 1, fs: 20, bg: false }); }); const n = s.v.filter((v, i) => v === s.a[i]).length; g.text(6.25, .85, s.locked ? '' : n === 4 ? '每个数字都查得到，每个判断都有主人' : `${n} / 4 句标对了。实线：你标的；红虚线：缺的`, { bold: 1, fs: 16, c: n === 4 ? 'green' : 'mut', bg: false });
        }
      },
      {
        sec: 'B 改写', title: '六个真实会遇到的情形',
        why: ['前面讲的是句子，实际写作里还有图、代码、翻译和合作。', '提前判断一遍，交稿前就不会措手不及。', '日常：拿别人的照片发朋友圈，说一声是谁拍的｜研讨课：违规的后果从不及格到取消学籍都有，写在考试规定里'],
        q: '图、代码、翻译、合作怎么算？',
        body: '把每一行的圆点拖到你认为对的一栏，放对了就能看到理由。三栏是：<b>没问题</b>；<b>要补说明</b>（补上出处、许可或标注就行）；<b>不能这样做</b>。<br>依据是学院《学生行为守则》的几条：图、表、代码、思路都要注明作者，<b>重画的图也算</b>；团队合作只在明确允许时才行，而且每个人的贡献要看得出来。<br>守则也写明，作弊的后果从该门考试不及格，直到取消学习资格。<b>拿不准时，动手前先问指导老师</b>，这一步没有任何代价。',
        bodyS: '过安检的传送带上有六件行李。有的直接放行，有的要<b>打开贴个标签</b>，有的<b>根本不能带</b>。<br>拖动圆点，当一回安检员。你会发现大多数问题出在"忘了贴标签"，补上就好；真正不能带的，都是在<b>隐瞒或编造</b>。先凭直觉拖一遍：放对了会冒出理由，放错了只提示"再想想"。哪一件第一次放错，就记哪一件。',
        one: '忘标的补上，编造和隐瞒不行，拿不准先问。', next: '该引的都知道了，条目本身怎么写才规范？',
        note: '第 3 行（重复使用自己的旧作业）各处规定不同，以你的教席和考试规定为准。',
        drag: '把每行的圆点拖到一栏里',
        scene: '2d', view: V,
        init(s) { s.T = [['照着论文 H 的图 2 重画，图注写"自绘"', 1, '写"根据 [H] 图 2 重画"'], ['把英文论文的一段译成中文放进正文，标了 [H]', 1, '说明是翻译并当作引用，或真正改写'], ['把上学期自己的作业整段放进来，没有说明', 2, '隐瞒了重复提交，先问教席'], ['和同学讨论一篇论文的难点，然后各自写作', 0, '可以；用了对方的具体想法要注明'], ['演示程序改自开源代码，没写来源', 1, '写明来源，并遵守它的许可证'], ['没找到原文，就编了一个页码', 2, '编造出处，后果严重']]; s.X = [7.75, 9.45, 11.15]; s.h = s.T.map((_, i) => [6.5, 7.85 - i * 1.4]); s.v = Array(6).fill(-1); },
        draw(g, s, t) {
          [['没问题', 'green'], ['要补说明', 'gold'], ['不能', 'red']].forEach(([n, c], j) => { g.rect(s.X[j] - .8, .2, 1.6, 9.3, { fill: c, fa: .1, c: null, r: 10 }); g.text(s.X[j], 9.1, n, { bold: 1, fs: 15, c, bg: false }); }); let k = 0;
          s.T.forEach(([x, a, w], i) => { const y = 7.85 - i * 1.4, v = s.v[i], ok = v === a; k += ok; g.rect(.2, y - .58, 5.9, 1.16, { fill: v < 0 ? 'panel' : ok ? 'green' : 'red', fa: v < 0 ? 1 : .1, c: v < 0 ? 'line' : ok ? 'green' : 'red', w: 2, r: 10 }); const nw = g.ux < 40; g.text(.4, y + (v < 0 ? 0 : nw ? .16 : .22), nw ? L.wrap(`${i + 1}　${x}`, 5.4 * g.ux, 11) : `${i + 1}　${x}`, { align: 'left', bold: 1, fs: nw ? 11 : 13.5, bg: false, max: 5.6 * g.ux }); if (v >= 0) g.text(.8, y - (nw ? .46 : .28), ok ? w : '再想想', { align: 'left', fs: nw ? 10.5 : 12.5, c: ok ? 'green' : 'red', bg: false, max: 5.2 * g.ux }); g.line(6.5, y, 11.8, y, { c: 'mut', w: 2, dash: true, a: .5 }); g.handle('c' + i, s.h[i], { c: v < 0 ? 'ink' : ok ? 'green' : 'red', r: 10, lockY: true, min: [6.4, 0], max: [11.8, 10], on: q => { s.v[i] = q[0] < 6.9 ? -1 : s.X.reduce((b, x, j) => Math.abs(x - q[0]) < Math.abs(s.X[b] - q[0]) ? j : b, 0); } }); }); s.k = k;
        },
        info: s => `判断正确 ${s.k || 0} / 6`
      },
      {
        sec: 'C 工具', title: 'BibTeX：填一次，格式自动换',
        why: ['引用一多，手写参考文献必然出错、漏项、格式乱。', '把每篇文献存成一条记录，换格式只要改一个设置。', '日常：通讯录存一次号码，不用每次重抄｜研讨课：教席给什么模板，就换成什么样式'],
        q: '条目怎么写才规范？',
        body: '<b>BibTeX</b> 是文献的结构化记录：一个引用键（这里是 <code>keshav2007</code>），加上一组字段。LaTeX 按<b>样式</b>把字段拼成条目，正文里写 <code>&#92;cite{keshav2007}</code>。<br>点左边任一字段，把它拿掉，看右边哪里出现缺口。再切换两种常见样式：<b>编号制</b>在正文写 [1]，<b>作者–年份制</b>写 (Keshav, 2007)。<br>从网站导出的 BibTeX <b>经常有错</b>：标题里的专有名词大小写丢失、缺页码、会议名写成预印本。导入后逐条对照原文首页。用哪种样式，以你的教席为准。',
        bodyS: '填一张快递单：收件人、街道、邮编、电话各有一格。快递公司 A 把邮编印在前面，公司 B 印在后面，<b>你只填一次</b>。少填一格，包裹就可能寄丢。<br>点左边，擦掉一格，看右边哪一段变成红色的窟窿；再换一家"快递公司"。收件人和街道都缺了，再好的快递员也送不到。',
        one: '字段填全、对照原文，样式交给工具。', next: '几十条拼成一张表，最常出哪些错？',
        note: '例子是真实文献：S. Keshav (2007), How to Read a Paper, ACM SIGCOMM Computer Communication Review 37(3), 83–84。它也是第 2 章三遍读法的出处。两种样式按常见写法简化。',
        drag: '点左边的字段，拿掉或放回',
        knobs: [{ type: 'chips', k: 'm', label: '样式', opts: [['num', '编号制 [1]'], ['ay', '作者–年份制']], val: 'num' }],
        scene: '2d', view: V,
        init(s) { s.F = [['author', 'Keshav, Srinivasan', 'red'], ['title', 'How to Read a Paper', 'blue'], ['journal', 'ACM SIGCOMM Computer Communication Review', 'green'], ['volume', '37', 'orange'], ['number', '3', 'purple'], ['pages', '83--84', 'teal'], ['year', '2007', 'pink'], ['doi', '10.1145/1273445.1273458', 'gray']]; s.on = {}; s.F.forEach(f => { s.on[f[0]] = 1; }); },
        tap(g, s, p) { s.F.forEach(([k], i) => { if (L.hit(p, .3, 7.65 - i * .86, 6, .76)) s.on[k] = +!s.on[k]; }); },
        draw(g, s, t) {
          g.rect(.1, .55, 6.4, 9, { fill: 'panel', c: 'line', r: 12 }); g.text(.4, 9, '@article{keshav2007,', { align: 'left', bold: 1, fs: 16, bg: false }); s.F.forEach(([k, v, c], i) => { const y = 7.65 - i * .86, on = s.on[k]; g.rect(.3, y, 6, .76, { fill: on ? c : 'panel', fa: on ? .13 : 1, c: on ? c : 'red', w: 1.5, dash: on ? null : true, r: 7 }); g.text(.5, y + .38, k, { align: 'left', bold: 1, fs: 14, c: on ? c : 'gray', bg: false }); g.text(1.95, y + .38, on ? `= {${g.ux < 40 && v.length > 17 ? v.slice(0, 14) + '…' : v}},` : '（已拿掉）', { align: 'left', fs: g.ux < 40 ? 11.5 : v.length > 30 ? 12 : 14, c: on ? 'ink' : 'red', bg: false, max: 4.2 * g.ux }); }); g.text(.4, 1, '}', { align: 'left', bold: 1, fs: 16, bg: false });
          const C = {}, P = (k, x) => { const on = s.on[k]; return { s: on ? x : ' [缺 ' + k + '] ', c: on ? s.F.find(f => f[0] === k)[2] : 'red', bold: 1, bg: on ? null : 'red' }; }, T = x => ({ s: x, c: 'mut' });
          const num = [T('[1] '), P('author', 'S. Keshav'), T(', '), P('title', '"How to read a paper,"'), T(' '), P('journal', 'ACM SIGCOMM Computer Communication Review'), T(', vol. '), P('volume', '37'), T(', no. '), P('number', '3'), T(', pp. '), P('pages', '83–84'), T(', '), P('year', '2007'), T('. doi: '), P('doi', '10.1145/1273445.1273458')], ay = [P('author', 'Keshav, S.'), T(' ('), P('year', '2007'), T('). '), P('title', 'How to read a paper'), T('. '), P('journal', 'ACM SIGCOMM Computer Communication Review'), T(', '), P('volume', '37'), T('('), P('number', '3'), T('), '), P('pages', '83–84'), T('. doi: '), P('doi', '10.1145/1273445.1273458')];
          g.text(9.5, 9.2, '正文里', { bold: 1, fs: 14, c: 'mut', bg: false }); g.rect(6.8, 7.1, 5.5, 1.75, { fill: 'panel', c: 'line', r: 12 }); flow(g, 7.05, 8.65, [T('先用十分钟读一遍，再决定要不要细读 '), s.m === 'num' ? { s: '[1]', c: 'blue', bold: 1 } : { s: s.on.author && s.on.year ? '(Keshav, 2007)' : '(缺作者或年份)', c: s.on.author && s.on.year ? 'blue' : 'red', bold: 1 }, T('。')], 5, g.ux < 40 ? 11.5 : 16);
          g.text(9.5, 6.4, '参考文献表里', { bold: 1, fs: 14, c: 'mut', bg: false }); const miss = s.F.filter(f => !s.on[f[0]]).map(f => f[0]); g.rect(6.8, g.ux < 40 ? 1.15 : 2.2, 5.5, g.ux < 40 ? 4.9 : 3.85, { fill: 'panel', c: miss.length ? 'red' : 'green', w: 2.5, r: 12 }); flow(g, 7.05, 5.8, s.m === 'num' ? num : ay, 5, g.ux < 40 ? 11 : 16); s.miss = miss; g.text(9.5, g.ux < 40 ? .55 : 1.35, miss.length ? '缺：' + miss.join('、') : '字段完整', { bold: 1, fs: 17, c: miss.length ? 'red' : 'green', bg: false, max: 5.4 * g.ux });
        },
        info: s => { const m = s.miss || []; return !m.length ? '期刊论文的基本字段：作者、题目、期刊、卷、期、页码、年份，外加 DOI。' : m.includes('author') || m.includes('title') || m.includes('year') ? '<b class="no">缺了关键字段，读者很难找到这篇论文。</b>' : '仍可能找到，但条目不完整。'; }
      },
      {
        sec: 'C 工具', title: '参考文献表体检',
        g: { q: '表里的 [5] 你读过、很受启发，可正文一次也没引它。要留在表里吗？', o: ['读过并受启发，就该列上', '删掉，除非在正文里引它', '挪到表的最后，单独放着'], a: 1, why: '正文和文献表要一一对应：表里有的，正文都要出现。确实受了启发，就在正文里引它，让读者知道启发了哪一点。' },
        q: '一张文献表最常出哪些错？',
        body: '左边是正文里出现的编号，右边是文献表。连线说明两边对得上。点有问题的条目，<b>第一次点看病因，第二次点就修好</b>。<br>交稿前核对四件事：<br>① <b>一一对应</b>：没有多出的，也没有缺的；<br>② <b>字段完整</b>：作者、题目、出处、年份；<br>③ <b>版本正确</b>：已经正式发表的，引正式版；<br>④ <b>不重复</b>，网页要有标题、网址和访问日期。<br>用 BibTeX 时，①基本由工具保证，②到④仍要靠你自己看。',
        bodyS: '婚礼签到：名单上的人都要到场，到场的人都要在名单上。多一个是走错门的，少一个是忘了请的；同一个人签了两次，就空出一把椅子。<br>先看连线，找出<b>没有伙伴</b>的编号，再点开每一条，治好它的病。注意最底下那个红色的：请柬发出去了，名单上却没有他，只能回正文里查他是谁。',
        one: '正文和文献表一一对应，字段齐、版本对、不重复。', next: '能不能让 AI 直接给一份参考文献？',
        note: '这些条目是虚构的，作者 "Beispiel"（示例）和 "Muster"（样本）都不是真人。',
        drag: '点条目：先看问题，再点一次修好',
        scene: '2d', view: V,
        init(s) { s.v = [0, 0, 0, 0, 0, 0]; s.R = [['Beispiel, A. (2021). Grasping glass. Example Journal, 4(2), 11–19.', '', ''], ['Muster, B. Depth completion. Example Conf.', '缺年份', 'Muster, B. (2022). Depth completion. Example Conf., 30–38.'], ['https://example.org/robot', '只有网址', 'Example Lab. Robot demo. https://example.org/robot（访问日期 2026-05-04）'], ['Beispiel, C. (2023). Fast fields. arXiv preprint.', '已有正式发表版', 'Beispiel, C. (2024). Fast fields. Example Conf., 101–109.'], ['Muster, D. (2019). Robot history. Example Press.', '正文没有引用它', '（从表中删除）'], ['Beispiel, A. (2021). Grasping glass. Example J.', '和 [1] 是同一篇', '（并入 [1]）']]; },
        tap(g, s, p) { s.R.forEach((r, i) => { if (r[1] && L.hit(p, 3.4, 7.85 - i * 1.32, 8.9, 1.15)) s.v[i] = Math.min(2, s.v[i] + 1); }); },
        draw(g, s, t) {
          g.text(1.3, 9.45, '正文引用', { bold: 1, fs: 15, c: 'mut', bg: false }); g.text(7.8, 9.45, '参考文献表（虚构）', { bold: 1, fs: 15, c: 'mut', bg: false }); const Y = i => 8.42 - i * 1.32, fix = s.v.filter(v => v === 2).length;
          [[1, 0], [2, 1], [3, 2], [4, 3], [6, 5]].forEach(([n, i], k) => { const y = 8.42 - k * 1.32, m = s.v[i] === 2 && i === 5 ? 0 : i, c = s.locked ? 'mut' : s.R[i][1] && s.v[i] < 2 ? 'orange' : 'green'; g.curve([1.75, y], [2.5, y], [2.6, Y(m)], [3.35, Y(m)], { c, w: 2.5 }); g.node(1.3, y, i === 5 && s.v[5] === 2 ? '[1]' : `[${n}]`, { r: 20, fill: c, c: 'white', tc: 'white', fs: 15 }); }); const y7 = 1.82; g.node(1.3, y7, '[7]', { r: 20, fill: s.locked ? 'mut' : 'red', c: 'white', tc: 'white', fs: 15 }); if (!s.locked) g.line(1.75, y7, 2.4, y7, { c: 'red', dash: true, w: 2.5 }); if (!s.locked) g.text(1.3, .95, '表里没有这一条', { fs: 12.5, bold: 1, c: 'red', bg: false });
          s.R.forEach((r, i) => { const y = 7.85 - i * 1.32, v = s.v[i], bad = r[1] && v < 2, gone = v === 2 && i > 3, c = s.locked ? 'line' : gone ? 'gray' : !bad ? 'green' : v ? 'red' : 'orange'; g.rect(3.4, y, 8.9, 1.15, { fill: v === 1 ? 'red' : 'panel', fa: v === 1 ? .1 : 1, c, w: v === 1 ? 3 : 2, r: 10, a: gone ? .6 : 1, dash: gone ? true : null }); g.text(3.6, y + (v === 1 ? .78 : .57), g.ux < 40 ? (v === 1 ? `[${i + 1}]　${r[0].slice(0, 26)}…` : L.wrap(`[${i + 1}]　${v === 2 ? r[2] : r[0]}`, 8.4 * g.ux, 11)) : `[${i + 1}]　${v === 2 ? r[2] : r[0]}`, { align: 'left', fs: g.ux < 40 ? 11 : 13.5, c: gone ? 'gray' : 'ink', bg: false, max: 8.7 * g.ux }); if (v === 1) g.text(4.2, y + .3, '问题：' + r[1] + '。再点一次修好', { align: 'left', bold: 1, fs: 13.5, c: 'red', bg: false }); }); s.fix = fix;
        },
        info: s => `已修好 ${s.fix || 0} / 5 条。[7] 要靠你自己补：打开正文，查出引的是哪篇，再加进表里。`
      },
      {
        sec: 'D 用 AI', title: 'AI 给的参考文献',
        g: { q: 'AI 给的一条参考文献，DOI 打得开，题目和作者也对得上。引用它之前还差什么？', o: ['不差什么，它的确真实存在', '按目标会议的格式重排一遍', '翻开原文，看它是否这么说'], a: 2, why: '存在只说明这篇论文是真的，不说明它支持你那句话：聊天机器人可能把真文献和假结论拼在一起。要翻到原文里对应的表或段落。' },
        why: ['很多人找文献时会先问一问聊天机器人。', '它给的列表能不能用，关系到整篇论文能不能信。', '日常：聊天机器人也常被用来问菜谱和路线｜研讨课：参考文献表是评分者容易抽查的地方'],
        q: 'AI 列的参考文献能直接用吗？',
        body: '生成式 AI 里的语言模型按概率续写文字，它会写出<b>不存在的论文</b>，也会把真论文配上<b>没有说过的结论</b>。每条文献过三道门：<br>① <b>存在吗</b>：在出版社、DOI 解析页或学术搜索里查到，作者、题目、年份全对；<br>② <b>打开了吗</b>：拿到全文，不只看标题；<br>③ <b>支持这句话吗</b>：找到那张表、那一段。<br>点画面里的门，打开或关掉检查，看混进参考文献表的是什么。这三道门对<b>任何来源</b>的文献都适用，包括综述里转引的。',
        bodyS: '海关三道查验：<b>证件是真的吗</b>？<b>箱子打开看过吗</b>？<b>里面的东西和申报的一样吗</b>？<br>关掉第一道，假护照就大摇大摆进来；关掉第三道，证件齐全的箱子里装着别的东西。点一点闸门，数数右边仓库里混进几个不是绿色的。把三道门全打开再数一遍：剩下的不多，可是每一件你都敢当面拆开给人看。',
        one: '存在、打开过、支持这句话，三关全过才能引。', next: '那写作时到底能不能用 AI？',
        note: '10 条里各类的数量是虚构的，用来演示筛选。不同模型、不同题目，出错的比例差别很大。',
        drag: '点闸门，打开或关掉这道检查',
        scene: '2d', view: V,
        init(s) { s.on = [1, 0, 0]; s.K = [0, 3, 0, 1, 0, 2, 1, 0, 3, 1]; s.G = [['① 存在吗', '查 DOI、作者、题目'], ['② 打开了吗', '拿到全文'], ['③ 支持吗', '找到那张表']]; s.m = ['真实而且支持', '不存在', '拿不到全文', '存在，但没这么说']; s.c = ['green', 'red', 'gold', 'purple']; },
        tap(g, s, p) { [3.4, 6, 8.6].forEach((x, i) => { if (Math.abs(p[0] - x) < 1.2 && p[1] > 1.6) s.on[i] = +!s.on[i]; }); },
        draw(g, s, t) {
          const X = [3.4, 6, 8.6], on = s.locked ? [0, 0, 0] : s.on; g.text(1, 9.3, g.ux < 40 ? 'AI 列表' : 'AI 列的 10 条', { bold: 1, fs: 15, bg: false }); if (!s.locked) X.forEach((x, i) => { const o = on[i]; g.rect(x - .16, 2.3, .32, 5.9, { fill: o ? 'blue' : 'line', fa: o ? .75 : .5, c: null, r: 4 }); g.rect(x - 1.15, 8.35, 2.3, 1.3, { fill: o ? 'blue' : 'panel', fa: o ? .15 : 1, c: o ? 'blue' : 'line', w: 2, r: 10 }); g.text(x, 9.23, s.G[i][0], { bold: 1, fs: 15, c: o ? 'blue' : 'gray', bg: false }); g.text(x, 8.68, o ? (g.ux < 40 ? ['查 DOI', '拿全文', '找那张表'][i] : s.G[i][1]) : '没有检查', { fs: 12, c: o ? 'mut' : 'red', bg: false }); }); g.rect(10.1, 2.1, 2.2, 6.3, { fill: 'panel', c: 'ink', w: 2, r: 12 }); g.text(11.2, 9.2, '你的参考文献', { bold: 1, fs: 15, bg: false }); let good = 0, bad = 0;
          s.K.forEach((k, i) => { const y = 7.8 - i * .58, stop = k && on[k - 1] ? X[k - 1] - .42 : 11.2, u = clamp((t % 7 - i * .15) / 3, 0, 1), x = s.locked ? 1 : Math.min(lerp(1, 11.2, u), stop); const see = !s.locked && (u >= 1 || x >= stop - .01); g.dot(x, y, { r: 11, c: see ? s.c[k] : 'gray' }); if (k && stop < 11 && x >= stop - .01) g.cross(x, y, { r: 7, c: 'white' }); if (stop > 11) k ? bad++ : good++; g.line(1, y, 10.1, y, { c: 'line', w: 1, a: .6 }); });
          if (!s.locked) { [0, 1, 2, 3].forEach(k => { const nw = g.ux < 40, x = nw ? 1.5 + (k % 2) * 6 : .5 + k * 3, y = nw ? 1.6 - Math.floor(k / 2) * .55 : 1.35; g.dot(x, y, { r: nw ? 6 : 8, c: s.c[k] }); g.text(x + .3, y, s.m[k], { align: 'left', fs: 13.5, bg: false }); }); g.text(6.25, .5, bad ? `混进来 ${bad} 条有问题的` : `只留下 ${good} 条，每一条都站得住`, { bold: 1, fs: 18, c: bad ? 'red' : 'green', bg: false }); }
        }
      },
      {
        sec: 'D 用 AI', title: '能不能用 AI：先读规定，再留记录',
        why: ['上一步讲怎么核对，还有一个更早的问题：允许用吗？', '规定因教席而异，记录让你说得清用在哪里。', '日常：考试前先看清能不能带计算器｜研讨课：预备会上就问清楚，别等交稿前一晚'],
        q: '写作时到底能不能用 AI？',
        body: '学院的说明是：考试须独立完成，<b>只能使用允许的辅助手段</b>。哪些 AI 用法算允许，<b>以你的教席为准</b>，没有写就去问，最好留下书面答复。<br>下面切换四种<b>假想的</b>规定，看同一件事的灯怎么变。点绿色的用法，把它记进右边的<b>使用记录</b>：工具、用途、用在哪、怎么核对。<br>不论规定怎样，三条不变：你对每一句话负责；AI 不能当文献来源；别把未公开的稿件和他人数据传上去。',
        bodyS: '开车进一个陌生的城市，<b>先看路牌</b>。有的街可以停车，有的要买票，有的不许停；没有牌子的地方，下来问一句，别赌运气。<br>切换四种路牌，看灯的颜色怎么变。绿灯的事做完，顺手在<b>行车记录</b>上写一笔，将来有人问起，你翻开就能回答。一路记下来只花几秒，事后回忆却常常想不全。',
        one: '先读规定，没写就问；用了就记，记了就声明。', next: '论文写好了，另外一半分数在台上。下一章：做报告。',
        note: '四种规定的措辞都是为练习编写的，不是任何教席的真实规定。',
        drag: '点绿色的用法，加进使用记录',
        knobs: [{ type: 'chips', k: 'r', label: '假如规定写着', opts: [[0, '可用于改语言，须声明'], [1, '可以使用，逐项说明'], [2, '不得使用'], [3, '什么都没写']], val: 0, on(v, s) { s.log = {}; } }],
        scene: '2d', view: V,
        init(s) { s.log = {}; s.U = [['检查语法和拼写', '全文', '逐条看过修改'], ['润色自己写的句子', '第 2–4 节', '对照原意改回两处'], ['帮忙找文献线索', '检索阶段', '每篇都查到并读了原文'], ['总结一篇论文', '读书卡初稿', '对照原文重写'], ['代写整段正文', '—', '—']]; s.S = [[0, 0, 1, 1, 2], [0, 0, 0, 0, 1], [1, 2, 2, 2, 2], [1, 1, 1, 1, 1]]; },
        tap(g, s, p) { s.U.forEach((_, i) => { if (L.hit(p, .3, 7.35 - i * 1.4, 5.7, 1.2) && s.S[s.r][i] === 0) s.log[i] = s.log[i] ? 0 : 1; }); },
        draw(g, s, t) {
          g.text(3.1, 9.2, '想拿 AI 做的事', { bold: 1, fs: 16, bg: false }); g.text(9.3, 9.2, '使用记录（附在论文后）', { bold: 1, fs: 16, bg: false }); s.U.forEach(([n], i) => { const y = 7.35 - i * 1.4, v = s.S[s.r][i], c = ['green', 'gold', 'red'][v], on = s.log[i]; g.rect(.3, y, 5.7, 1.2, { fill: c, fa: on ? .25 : .1, c, w: on ? 3.5 : 2, r: 12 }); g.dot(.95, y + .6, { r: 13, c }); g.text(.95, y + .6, ['✓', '?', '✗'][v], { bold: 1, fs: 15, c: 'white', bg: false }); g.text(1.5, y + .6, n, { align: 'left', bold: 1, fs: g.ux < 40 ? 12.5 : 16, bg: false }); g.text(5.8, y + .6, ['可以', '先问', '不行'][v], { align: 'right', bold: 1, fs: g.ux < 40 ? 11.5 : 14, c, bg: false }); });
          g.rect(6.5, .7, 5.7, 7.85, { fill: 'panel', c: 'line', w: 2, r: 12 }); const K = s.U.map((_, i) => i).filter(i => s.log[i]); if (!K.length) g.text(9.35, 4.8, s.S[s.r].includes(0) ? '点左边绿色的用法，\n记录就会出现在这里' : s.r === 2 ? '这份规定下，记录应当是空的' : '先发邮件问指导老师，\n得到书面答复再动手', { fs: 16, c: 'mut', bg: false }); K.forEach((i, j) => { const y = 6.75 - j * 1.8; g.rect(6.7, y, 5.3, 1.6, { fill: 'green', fa: .08, c: 'green', r: 8 }); g.text(6.95, y + 1.25, s.U[i][0], { align: 'left', bold: 1, fs: 15, c: 'green', bg: false }); g.text(6.95, y + .78, '用在：' + s.U[i][1], { align: 'left', fs: 13.5, bg: false }); g.text(6.95, y + .34, '核对：' + s.U[i][2], { align: 'left', fs: 13.5, bg: false }); });
        },
        info: s => ['"改语言"只包括前两项。找文献、做总结没有写明，要问。', '即使写了"可以"，代写正文也关系到什么算你自己的贡献，要问清。', '连语法检查器算不算都要问一句，其他一律不用。', '没写不等于允许。全部先问。'][s.r]
      }
    ],
    quiz: [
      { q: '你在一篇综述里读到"K 的成功率为 80%"，想写进论文。最好的做法是？', o: ['引用综述', '找到 K 的原文，核对数字和条件，再引 K', '两篇都不引，数字很常见', '引用综述，并把数字改成"约 80%"'], a: 1, e: '原文才有完整条件。综述是线索，它的参考文献表能带你找到 K。' },
      { q: '下面哪一项不需要标出处？', o: ['别人论文里的一张图，你重新画了一遍', '从开源项目改写来的一段程序', '你根据自己整理的对比表得出的判断', '从同学那里借来的文章结构'], a: 2, e: '自己的判断是你的贡献，表里的数据已经各自标过出处。重画的图、改写的代码和借来的结构都来自别人。' },
      { q: '一句改写与原文没有任何四字以上的重合，也没有标出处，内容是原文独有的发现。这属于？', o: ['正当改写', '常识', '概括', '抄袭'], a: 3, e: '改写解决的是措辞，出处解决的是思想的归属。查重软件可能查不出来，但它占用了别人的思想，仍然是抄袭。' },
      { q: '前一段标过 [H]，这一段又用了 H 的另一个数字。要怎么做？', o: ['再标一次 [H]', '不用标，前面标过了', '写"同上"', '在参考文献表里再列一条 H'], a: 0, e: '标记只管紧挨着的内容，再次使用就再标一次。参考文献表里每篇只出现一条。' },
      { q: '从网站导出 BibTeX 以后，最应该做什么？', o: ['不用检查，直接编译就行', '把标题里的词统一改成大写', '对照原文首页核对各个字段', '删掉 DOI，让条目更短一些'], a: 2, e: '自动导出常缺页码、弄错大小写，或仍是预印本信息，所以要核对作者、题目、出处、年份和页码。DOI 能帮读者直接找到原文，应当保留。' },
      { q: '教席的说明里没有提到生成式 AI。怎么理解？', o: ['没写就等于允许，用了也不必特意说明', '没写就是完全禁止，也不必问', '只要查不出来就行', '还不清楚，动手前去问并留下书面答复'], a: 3, e: '考试只能使用允许的辅助手段，没写明就说明界限不清楚。问一句的成本很低，猜错的后果很重。' }
    ],
    drills: [
      { q: '材料。原文（虚构，论文 P）："在低速情况下，行人更愿意从机器人右侧绕行；当速度超过每秒一米时，这种偏好消失。"学生写道："在低速情形下，行人更乐意从机器人右边绕行；当速度超过每秒一米时，这种偏好就没有了 [P]。"判断问题在哪里，并写出一个真正的改写。', en: "Original text (fictitious, paper P): \"At low speeds, pedestrians are more willing to pass the robot on its right side; when the speed exceeds one metre per second, this preference disappears.\" A student writes: \"Under low-speed conditions, pedestrians are happier to go around the robot on its right-hand side; when the speed exceeds one metre per second, this preference is gone [P].\" State what is wrong and write a genuine paraphrase.", s: ['逐段对照：语序、分句、条件顺序完全一样，只换了"情形""乐意""右边""没有了"。', '有出处，但措辞和结构是原作者的，读者会误以为是学生写的。', '重写：合上原文，换一个切入点，例如从"速度"说起。'], a: '问题：只换同义词，结构照搬。参考改写："机器人的速度会改变行人的绕行习惯：低于每秒一米时，多数人走右侧；再快一些，左右就没有明显差别了 [P]。"' },
      { q: '材料："抓取透明物体的方法可以分为三类 [1–14]。先补全深度的方法成功率在 74% 到 80% 之间，先重建形状的方法更高。我们认为后者更有前途 [8]。"指出三处引用问题并改正。', en: "A paper states: \"Methods for grasping transparent objects can be divided into three classes [1–14]. Methods that first complete the depth achieve success rates between 74% and 80%, and methods that first reconstruct the shape achieve higher rates. We consider the latter more promising [8].\" Identify three citation problems and correct them.", s: ['[1–14] 一次打包十四篇，读者不知道哪篇属于哪一类。', '74% 和 80% 是别人的数据，没有标出处；"更高"没有给数字。', '"我们认为"是自己的判断，却标了 [8]：到底是谁的看法？'], a: '参考："这些方法可以分为三类：端到端检测 [B, G]、先补全深度 [D, K]、先重建形状 [E, H, I]。先补全深度的成功率为 74% [D] 和 80% [K]；先重建形状为 76% [E] 到 84% [H]。本文认为后者更有前途，理由是……"如果这个看法确实来自 [8]，就写"[8] 的作者认为"' },
      { q: '材料（BibTeX，虚构）：@article{x, author={Muster, B.}, title={robot grasping with nerf}, journal={arXiv}, year={2022}}。原文首页显示：作者 B. Muster 和 C. Beispiel，题目 Robot Grasping with NeRF，发表于 Example Conference 2023，第 55–63 页。列出要改的地方。', en: "A (fictitious) BibTeX entry reads: @article{x, author={Muster, B.}, title={robot grasping with nerf}, journal={arXiv}, year={2022}}. The first page of the paper shows: authors B. Muster and C. Beispiel, title Robot Grasping with NeRF, published in Example Conference 2023, pages 55–63. List everything that has to be changed.", s: ['作者漏了一位。', '题目里的专有缩写 NeRF 大小写不对；在 BibTeX 里用花括号保护：{NeRF}。', '已经正式发表，类型应为会议论文，年份 2023，补上会议名和页码。', '引用键 x 没有意义，几十条以后会混乱。'], a: '@inproceedings{muster2023nerf, author={Muster, B. and Beispiel, C.}, title={Robot Grasping with {NeRF}}, booktitle={Example Conference}, year={2023}, pages={55--63}}' },
      { q: '材料：假设你的教席写明"可以用生成式 AI 改进语言，须在附录说明"。你用某工具润色了第 2、3 节的英文，并让它推荐了五篇文献，其中两篇查不到。写一段使用说明，并判断哪一步超出了规定。', en: "Assume your chair states that \"generative AI may be used to improve language; this must be declared in the appendix\". You used a tool to polish the English of Sections 2 and 3, and you asked it to recommend five references, two of which cannot be found. Write a statement of use and state which step went beyond the rule.", s: ['改语言：在允许范围内，要写工具、用途、位置、核对方式。', '推荐文献：规定没有提到，超出"改进语言"，应当先问。', '查不到的两篇绝不能引用；查到的三篇也要读过原文，确认支持你的说法。'], a: '参考说明："第 2、3 节的英文用〔工具名和版本〕润色，所有修改由作者逐条检查，内容和论点由作者负责。"找文献一步应先征得同意；得到同意后再补一句："用它获得了检索线索，文中所引文献均由作者查证并阅读原文。"' }
    ],
    summary: [
      { t: '原始来源', d: '二手转述会丢条件、改数字；引你读过的原文' },
      { t: '要不要标', d: '别人的数据、观点、图、代码、思路要标；常识和自己的判断不标' },
      { t: '三种用法', d: '照抄加引号，改写换结构，概括抓共同点，全部标出处' },
      { t: '标记位置', d: '紧挨着所支持的内容；再次使用再标一次' },
      { t: '文献表', d: '正文与表一一对应；字段齐、版本对、不重复' },
      { t: '生成式 AI', d: '先读教席规定，没写就问；文献过三道门；留使用记录' }
    ],
    read: [
      { b: 'tum', s: 'Fundamentals 与 Q&A 部分', t: '为什么引、引什么、何时引，以及图和数据的引法' },
      { b: 'craft', s: '第 12 章 12.1、12.3、12.9 节', t: '概述、改写、直接引用的区别，防止无意抄袭' }
    ]
  });
})();
