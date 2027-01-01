# 内容编写规范（每门课一份，所有作者 / 智能体都照这个写）

目标读者：刚入学的 RCI 硕士新生，本科背景可能是机械、电子、计算机任意一种，**默认没学过这门课**。学完应当能做出这门课考试里的典型题。
样板章：`courses/in2067/ch01.js`。**动手前先完整读一遍它**，长度、语气、画面密度都以它为准。

## 1. 你能动哪些文件

只写 `courses/<你的课程id>/`：`index.html`（从 `courses/_template/index.html` 原样复制，不改）、`course.js`、`gloss.js`、`ch01.js`、`ch02.js`……
**不要改** `assets/`、`tools/`、`docs/` 和别的课。引擎缺功能或有 bug，在最终报告里写明，自己先绕过去。
课程内多章共用的函数，放在 `course.js` 末尾：`window.LIB_<id> = { … }`。

## 2. 教学要求（有实证依据，见 docs/LEARNING-SCIENCE.md）

1. **一步只讲一个新东西**（分段）。讲不完就拆成两步。
2. **问题链**：每步的 `q` 接住上一步的 `next`；概念第一次出现时先给 `why`（为什么要它 / 有什么用 / 实际用在哪），再说它是什么。
3. **先猜再看** `g`：每章 3–5 处，放在有反直觉结论的地方。错误选项 = 真实的常见误解，不要凑数的离谱选项。`why` 必须立刻讲清对的为什么对。标题、上一步的 `next`、`why` 小框、学习目标和画面在作答前都看得见，不能说出结论：标题写成问句或中性说法。
4. **例题完整示范** `ex`：凡是考试要算的，都给一道小数字的完整手算，只放正确做法。→ `drills`：同类型换数字、换情境，分步提示。→ `quiz`：不给提示。帮助逐级撤掉。
5. **测验考理解和辨别**，不考背诵；把容易混的概念放在一起比（交错）。正确答案的位置要打散。**不能靠猜答对**：四个选项写得一样具体、一样长（正确的那项不能明显最长），理由放进 `e`，不塞进选项；"总是、一定、完全"这类绝对词不能只出现在错误选项里。
6. **画面为讲解服务**：标签贴着物体写；与这一步无关的东西不画；手机上字号不跟着画面缩小，`validate` 报"手机上字压字"时用 `g.narrow` 换版式，不要只缩字号；同一个量在一章里颜色固定；不加装饰。
7. **由浅入深**：第 1 章从日常场景和最小的数学开始；需要的数学第一次用到时当场讲。

## 3. 文字要求

- 简体中文，短句，像面对面讲。术语第一次出现给英文（考试多为英文）；在 `gloss.js` 登记，正文里会自动变成可点的词。配词只认字、不认意思："键和值来**自编码器**"会被当成自编码器，"归一化"会点出"文本归一化"。意思不对的那一步写 `noterm`。
- 画面颜色：默认是深色界面，`ink` 画出来是**白**线，浅色界面才是黑线。文字里别写"黑线""白线""颜色越深"，说"粗线""虚线"或红黄蓝绿这类两种界面都不变的颜色。**改了画面、按钮或默认值，把这一步的 `bodyS`、`one`、`ex` 重读一遍**，旧说法最常留在那里。
- `bodyS`（软核）：用一个贴切的生活比喻把直觉讲透，几乎不出现公式，120–220 字。**比喻要和画面对得上**，不能只是把硬核的话说软。
- `body`（硬核）：准确的定义、公式、考试说法，120–320 字（不含公式）。`hard`（推导）：一步步推，不跳步。
- `mis` 写初学者真会犯的错；`note` 写这一步的简化。两者不必每步都有。
- 不写空话、套话、感叹句、"让我们"。不用"不是……而是……"的句式堆叠。不自夸。
- **全部原创**：不抄教材、讲义、往年题的原文和图；`drills` 是按题型自编的，不能声称是真题。不确定的事实不写；考试形式只按任务里给的官方信息写。

## 4. 数据格式

```js
RCI.chapter(3, {
  title, en,
  intro: { need: '需要先知道什么', goals: ['学完能……', …] },     // goals 3–5 条，写成能检验的动作
  steps: [ {
    sec: 'A 小节名',            // 每章 3–5 个小节，按 A B C 排，显示在顶栏，≤8 个字
    title, q, next, one,        // one = 一句话结论，≤40 字
    why: [为什么要它, 有什么用, '日常：…｜工业现场：…'],            // 可选，必须正好 3 条
    g: { q, o: [选项], a: 正确下标, why },                          // 可选
    body, bodyS,                // 必填；可用 <b> <br> <ul><li> <table>
    hard, mis, note, noteS,     // 可选
    noterm: ['归一化'],          // 可选：这几个词在这一步不是术语，别变成能点的。要和 gloss.js 的 k 一模一样
    ex: { q, s: [步骤…], a },   // 可选
    knobs: [ { k:'th', label, min, max, step, val, unit|fmt }, { type:'chips', k:'m', label, opts:[[值,'文字'],…], val }, { type:'button', label, on(s){} } ],
    drag: '拖动蓝点',           // 有 g.handle 时写提示
    info: s => '实时读数 HTML',  // 可选，可含 \\( \\)，每秒刷新约 10 次
    // —— 2D 画面 ——
    scene: '2d', view: { x:[左,右], y:[下,上], free:false },        // free:true 则 x、y 各自拉伸（画函数图时用）
    init(s) {}, draw(g, s, t, dt) {},                               // 每帧调用，t = 本步已播放秒数
    tap(g, s, [x, y]) {},                                           // 可选：点空白处
    // —— 3D 画面 ——
    scene: '3d', cam: { target:[x,y,z], r, th, ph },                // z 轴向上；th 方位角、ph 仰角（弧度）
    build(w, s) {}, tick(w, s, t, dt) {}
  } ],
  quiz:   [ { q, o:[4 个], a, e } ],            // 每章 5–6 题
  drills: [ { q, en, de, s:[步骤], a } ],       // 每章 2–4 题；en 英文题面必写，de 德文可省，条件和数字与中文一致
  summary:[ { t, d, f:'TeX 不带定界符' } ],     // 4–6 格，串起全章；也是考前公式表的内容
  read:   [ { b:'书的键', s:'第几章第几节', t:'去读什么' } ]   // 1–2 条；书登记在 course.js 的 books
});
```

`course.js` 的 `books: { 键: { a:'作者', t:'书名', e:'版本', url, free:true } }`。**章节号查到目录才写**，查不到就写"按索引查某词"。

**模拟考** `courses/<id>/mock.js`（只有笔试课有），在 `exam.html?c=<id>#mock` 里用。总分约等于分钟数，每一章都要考到，数字用脚本重算，不声称是真题：

```js
RCI.mock({ title, min: 90, pts: 90, aids: '允许带什么', probs: [ { t, te, ch:[2,3], d:'共用题干', den:'英文题干',
  parts: [ { pts:4, q, en, s:[步骤], a } ] } ] });
```

用德语考的课再加德语题面：大题 `tde`、题干 `dde`、小题 `de`。要写就整套写全，页面会多出「Deutsch」按钮。

**改了标题、结论或术语，最后跑一次 `node tools/search-index.mjs`**，不然搜索找到的还是旧内容；`prepublish` 会查。

**默认深色**（`data-skin="doc"`，和首页一套；「更多」里能换成浅色，选择会记住）。颜色一律用颜色名，不写死十六进制；写在色块上的字，深色下看不清时画图工具会自动换字色。两种皮肤都要看一眼图。

**宽屏上一步自动分几幕**（`<body data-beat>`），一刻只给一件事，不用为它写数据：`intro` 开场（每章第 1 步的 `intro`）→ `why` 起因（`title` + `why`）→ `guess` 选择（`g.q` + `g.o`，画面定格，按 1 2 3 选）→ `told` 后果（`g.why`，画面当场动起来）→ `main` 讲解（`body`、旋钮、`one`）。没写的那一幕自动跳过；手机上不分幕。所以：`g.why` 要能单独看懂，不要写"如上所述"；选项写短，一行放得下最好；选项里用到画面标签上的词（"相机"），播放器会从选项拉一条线过去。

`s` 是这一步自己的状态（换步、重播、切难度时重建），旋钮值就在 `s[k]`；`s.lvl` 是 `'easy' | 'phys'`；`s.locked` 为真表示还没猜，这时**不要在画面里露答案**。
`course.js` 的字段照 `courses/in2067/course.js`：`syllabus` 必须把官方条目**逐条**列出并映射到章节，一条都不能漏；超出官方条目的内容在 `beyond` 里说明理由。`gloss.js` 每门课 40–90 个词，每条要有 `k`（正文里认得出的写法）、`t`、`en`、`d`，尽量给 `de`。别把"点""线"这类日常词登记成 `k`。

### 公式

行内 `\( … \)`，独立一行 `\[ … \]`，**不要用 `$`**。普通引号字符串里反斜杠要写两个：`'\\(\\mathbf R\\)'`；`'\t' '\f' '\b' '\v' '\n' '\r'` 开头的命令（`\theta \frac \beta \vec \nabla \rho`）漏写一个就会坏，校验器会报。也可以用全局的 `R`（= `String.raw`）模板：``R`\(\theta\)` ``，但里面不能出现 `${` 和反引号；若局部变量也叫 R，就别用它。
支持：上下标、`\frac \sqrt \binom`、希腊字母、`\mathbf \boldsymbol \mathbb \mathcal \mathrm \text`、`\hat \dot \ddot \bar \tilde \vec \widehat \overline`、`\sum \prod \int \max \min \arg\max`、`\left \right \big`、`matrix pmatrix bmatrix vmatrix cases array aligned`、`\underbrace \overbrace \xrightarrow \boxed \textcolor{red|blue|green|orange|purple|teal|gray|gold}{…}`、常用关系和箭头。独立公式宽度别超过约 38 个字符，太长用 `aligned` 换行。

### 2D 工具（`g`，位置用世界坐标，y 向上；粗细、半径、字号用像素）

`g.line(x1,y1,x2,y2,o)` `g.arrow(…,{label,head,both,lk,lo})` `g.path(pts,{close,fill,fa})` `g.poly` `g.curve(p0,c1,c2,p1)` `g.dot(x,y,{r,c,label,ring,dy})` `g.cross` `g.circle(x,y,R世界半径,o)` `g.ellipse(x,y,rx,ry,rot,o)` `g.cov(均值,协方差,k倍σ,o)` `g.rect(左,下,宽,高,{fill,c,r,label})` `g.box(中心x,中心y,宽,高,文字,{sub,fill,c})` `g.text(x,y,字,{c,fs,align,bold,dx,dy,tag,rot,max})`（可 `\n` 换行）`g.tex(x,y,'TeX',{fs,c,align,tag})` `g.plot(f,a,b,{c,area:0})`（area 是填充到的 y 值，填到横轴写 0） `g.grid(step)` `g.axes({xl,yl,xt,yt,at})` `g.arc(x,y,R,a0,a1,{label,wedge,head})` `g.frame(x,y,角,长)` `g.heat(f或矩阵,{x,y,n,cm:'heat|blue|div|gray|green',vals})` `g.table(左,上,rows,{cw,rh,head,hl:(行,列)=>颜色})` `g.bars(x,y,w,h,数组,{labels,vals,c,max})` `g.node(x,y,字,{r,fill,c,sub})` `g.edge(x1,y1,x2,y2,{r,label,curve,arrow,c})` `g.meter(x,y,字)` `g.handle('id',s.p,{c,label,lockX,lockY,min,max,on})`（`s.p=[x,y]` 会被直接改写）`g.panel(u0,v0,u1,v1,{title,x,y,free,frame})`（把画面切成几块，返回子画布，v 从上往下）`g.clip(fn)`。
公共样式 `o`：`c` 颜色名、`w` 线宽、`a` 透明度、`dash`、`fill`、`fa`。颜色名：`ink mut line panel bg white blue red green gold orange purple teal pink gray sky yellow`（两套皮肤自动换色，**不要写死十六进制**）。`g.narrow` 为真表示手机竖屏。

### 3D 工具（`w`，全部 z 轴向上、右手系；位姿是 4×4 数组）

`w.ground({size,step,z})` `w.frame(T,长,{label,op})` `w.arrow(a,b,{c,r})` `w.cyl(a,b,r,{c})` `w.line(pts,{c,r,dash})` `w.sphere(p,r,{c,op})` `w.box(中心,[sx,sy,sz],{c,op,T})` `w.plane(T,[w,h],{c,op})` `w.poly(pts,{c,op})` `w.points(pts,{r,c,colors})` `w.surf(f,{x,y,n,colorBy})` `w.camera3(T相机到世界,{d,w,h,label})` `w.arm(各关节位姿数组,{r,c,joints})` `w.group()`（`{in:组}` 放进组里）`w.label('id','文字或 \\(TeX\\)',[x,y,z],'red|blue|green|gold|dark|dim|meter')`。
更新：`arrow/cyl.set(a,b)`、`line/points/poly.set(pts)`、`frame/camera3/group.set(T)`、`box/plane.setT(T)`、`sphere/box.at(p)`、`arm.set(Ts)`、`surf.set(f)`、`label.at(p).set(字).show(b)`；所有物体有 `.show(b) .color(c) .op(a)`。在 `build` 里建，在 `tick` 里只更新，**不要每帧新建物体**。

### 数学库 `LA`

`mul add sub scale T inv det solve lstsq pinv svd eigSym rank nullvec chol dot cross norm unit outer I diag zeros`，`rot2 rotx roty rotz axisAngle expSO3 logSO3 expSE3 hat vee rt(R,t) invT pt(T,p) R(T) t(T) dh(θ,d,a,α) dhc(α,a,d,θ) chain(Ts)`，`clamp lerp ease seg(t,a,b) linspace range sum mean wrap deg rad sigmoid softmax gauss mvn rng(seed) rk4(f,x,h) fmt(x,n) tex(A,n)`。随机数一律用 `LA.rng(种子)`，保证每次一样。

## 5. 画面要求

- 每一步都要有**自己的**画面，表达这一步的核心关系；不能只是把正文写成大字，也不要连着几步用同一张图不变。
- 每章至少 4 步可以动手（旋钮 / 拖拽 / 按钮），算法类内容做成能单步执行或自动播放的动画。
- 动画 2–6 秒内讲完重点，之后停住或循环；用 `LA.seg(t, 起, 止)` 分段。循环动画用 `t % 周期`。
- 画面里的数字必须是**现算的**，和公式一致；画的仿真要真的按方程积分。
- 文字不重叠、不出界、不压住关键图形；字号 ≥12。标签尽量短。画布文字里单个字母后写 `x_A`、`T_max`、`x^2` 会自动画成上下标；也可以用 Unicode 下标 θ₁ x₀。

## 6. 自查流程（每写完 2–3 章就跑一次）

```bash
node tools/validate.mjs <课程id> 3 4        # 错误必须清零；警告逐条看，越界和重叠要修
node tools/shot.mjs <课程id> 3 1,2,3,4 <临时目录>/c3a.png            # 硬核；然后用 Read 看图
node tools/shot.mjs <课程id> 3 5,6,7,8 <临时目录>/c3b.png lvl=easy t=3
node tools/audit.mjs <课程id> --list          # 能不能靠猜答对、没解释的缩写、动手比例；“选最长/最短能对”都不高过“瞎猜应为”10 个点
```

截图一次最多 6 步，同时最多开 2 个。**每一步都至少看过一次截图**，看：画面讲清楚了吗、字压字了吗、数字对吗。
**每个例题、考题、测验里的数值答案，都用 node 脚本（可 `require` `assets/js/la.js`）重算一遍再写进去。**

## 7. 省着用（额度有限）

- 每章一次写完整个文件，不要先写骨架再反复改；修小问题用 Edit 改那几行，不重写整章。
- 看图用大拼图：`k=0.5 cols=3`，一张放 6 步，一章两张就够；有问题的步才单独放大看。
- 校验器输出只看错误和警告，用 `2>/dev/null | head -30`。不要重复读已经读过的文件。
- 测验的解析里别写"第 2 个选项"，直接说内容：复习时选项顺序会打乱。
