/* IN2346 第 4 章：反向传播。拨一下权重 → 导数 → 链式法则 → 加/乘/max/分叉 → 整张图 → 矩阵层 → 数值检查 → 走一步 */
(function () {
  const { fmt, clamp, range } = LA, L = LIB_in2346, n2 = L.n;
  const VIEW = { x: [-.4, 14.6], y: [-.4, 10.4] };
  const relu = v => Math.max(0, v);
  /* 一排节点 + 箭头 */
  const arrow = (g, a, b, c = 'line') => g.arrow(a[0] + .75, a[1], b[0] - .75, b[1], { c, w: 2 });
  /* 前两步的单个权重问题：输出 2w，目标 4 */
  const E1 = w => (2 * w - 4) * (2 * w - 4);
  const curve = (g, o = {}) => L.plot(g, { x: 2, y: 1.2, w: 11, h: 7.6, xr: [0, 4], yr: [0, 16], xl: '权重 w', yl: '损失 E', xt: [0, 1, 2, 3, 4], yt: [0, 4, 8, 12, 16], ...o });
  /* 全图一个神经元的数 */
  const neuron = (x, w = 3, b = -4, y = 1) => {
    const wx = w * x, z = wx + b, a = relu(z), e = a - y, E = e * e;
    const de = 2 * e, da = de, dz = da * (z > 0 ? 1 : 0);
    return { x, w, b, y, wx, z, a, e, E, de, da, dz, dwx: dz, db: dz, dw: dz * x, dx: dz * w };
  };
  /* 仿射层的小例子 */
  const WA = [[1, -1, 0], [2, 0, 1]], GZ = [3, -1];
  const layer = (x1, x2, x3) => {
    const x = [x1, x2, x3];
    return { x, z: WA.map(r => r[0] * x1 + r[1] * x2 + r[2] * x3), dW: GZ.map(g => x.map(v => g * v)), dx: [0, 1, 2].map(j => WA[0][j] * GZ[0] + WA[1][j] * GZ[1]) };
  };
  const cell = (g, x, y, txt, o = {}) => {
    g.rect(x - .65, y - .5, 1.3, 1, { fill: o.fill || 'panel', fa: o.fa == null ? 1 : o.fa, c: o.c || 'line', w: o.w || 1.5, r: 6 });
    g.text(x, y, String(txt).replace('-', '−'), { bold: 1, fs: 15, bg: false, c: o.tc || 'ink' });
  };
  const numGrad = h => (Math.exp(1 + h) - Math.exp(1 - h)) / (2 * h);
  const errOf = k => Math.max(1e-16, Math.abs(numGrad(Math.pow(10, -k)) - Math.E));
  const after = lr => { const w = 3 - lr * 4, b = -4 - lr * 2; return { w, b, z: 2 * w + b, E: (relu(2 * w + b) - 1) ** 2 }; };

  RCI.chapter(4, {
    title: '反向传播', en: 'Back-propagation',
    intro: {
      need: '第 3 章的计算图和前向传播。导数只需要知道"拨一点，结果变多少"，本章从零讲起。学完本章，机器人能算出每个参数该往哪个方向改。',
      goals: ['用小步子量出一个导数', '用链式法则把导数串起来', '说出加、乘、max、分叉四种节点怎样回传', '手算一张小图的全部梯度', '写出一层矩阵层的梯度并用数值法核对']
    },
    steps: [
      {
        sec: 'A 斜率', title: '拨一下权重',
        why: ['网络里有成千上万个数要定。', '最直接的办法：拨一下某个数，看损失变大还是变小。', '日常：拧水龙头看水温往哪边走｜工业现场：调机器时一次只动一个旋钮'],
        q: '怎么知道一个权重该调大还是调小？',
        body: '先看最小的情形：输入固定是 2，输出是 \\(2w\\)，想要得到 4。损失\\[E(w)=(2w-4)^2\\]拖动 \\(w\\)：曲线上点的高度是损失，橙色短线是那一点的切线。切线朝右下方，调大 \\(w\\) 损失会降；朝右上方，就该调小。',
        bodyS: '蒙着眼走山坡：脚下往右是下坡，就往右挪；往右是上坡，就往左挪。坡有多陡，也告诉你这一步影响多大。<br>拖 \\(w\\)，看脚下那一小段坡。',
        one: '斜率的正负决定调大还是调小。', next: '这个"斜率"到底怎么量出来？',
        ex: { q: '\\(w=3\\) 时损失是多少？把 \\(w\\) 调到 2.9 呢？', s: ['\\(E(3)=(6-4)^2=4\\)', '\\(E(2.9)=(5.8-4)^2=3.24\\)'], a: '从 4 降到 3.24' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'w', label: '权重 w', min: 0, max: 4, step: .1, val: 3 }],
        draw(g, s) {
          const P = curve(g); P.fn(E1, { c: 'blue', w: 3 });
          const k = 8 * (s.w - 2), y = E1(s.w);
          P.fn(u => Math.abs(u - s.w) <= .4 ? y + k * (u - s.w) : NaN, { c: 'orange', w: 4 }, 400);
          P.dot(s.w, y, { r: 8, c: 'gold', ring: 'white', w: 2 });
        },
        info: s => `w = ${n2(s.w, 1)}，E = <b>${n2(E1(s.w))}</b>。${s.w > 2.01 ? '往右是上坡：调小 w' : s.w < 1.99 ? '往右是下坡：调大 w' : '在谷底：坡度为 0'}`
      },
      {
        sec: 'A 斜率', title: '步子缩小以后',
        g: { q: '在 w=3 处向右走一小步 h，用"损失的变化 ÷ h"当斜率。h 越缩越小，这个比值会怎样？', o: ['越来越接近一个固定的数', '越来越大，没有尽头', '越来越接近 0'], a: 0, why: '这里比值正好是 8+4h。h 缩小，4h 那部分消失，剩下 8。' },
        why: ['上一步看到切线有陡有缓。', '把"陡"变成一个数，计算机才能用。', '日常：看车速是"这一小会儿走了多远"｜工业现场：传感器用相邻两次读数估计变化率'],
        q: '一个点上的斜率，怎样变成一个数？',
        body: '走一小步 \\(h\\)，比一比\\[\\frac{E(w+h)-E(w)}{h}\\]让 \\(h\\) 越来越小，比值趋向的那个数叫<b>导数</b>（derivative），记作 \\(\\dfrac{dE}{dw}\\)。有好几个参数时，对其中一个求导、别的当常数，叫<b>偏导数</b> \\(\\dfrac{\\partial E}{\\partial w}\\)；全部排在一起就是<b>梯度</b>。切换 \\(h\\) 看比值。',
        bodyS: '量一段路陡不陡：往前走一小步，升高了多少除以走了多远。步子越小，量到的越接近"脚下这一点"的陡度。',
        one: '导数就是步子缩到极小时的"变化比"。', next: '损失是好几步运算套出来的，导数怎么串起来？',
        ex: { q: '用 \\(h=0.1\\) 估计 \\(E(w)=(2w-4)^2\\) 在 \\(w=1\\) 处的导数。', s: ['\\(E(1.1)=3.24,\\ E(1)=4\\)', '\\((3.24-4)/0.1=-7.6\\)'], a: '约 −7.6，精确值是 −8' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'h', label: '步长 h', opts: [[1, '1'], [.1, '0.1'], [.01, '0.01']], val: 1 }],
        draw(g, s) {
          const P = curve(g); P.fn(E1, { c: 'blue', w: 3 });
          const y0 = E1(3);
          P.dot(3, y0, { r: 7, c: 'gold', ring: 'white', w: 2 });
          if (s.locked) { g.text(5, 7, '？', { fs: 42, bold: 1 }); return; }
          const h = s.h, y1 = E1(3 + h), k = (y1 - y0) / h;
          P.fn(u => y0 + k * (u - 3), { c: 'orange', w: 3 }, 600);
          if (y1 <= 16) P.dot(3 + h, y1, { r: 7, c: 'orange', ring: 'white', w: 2 });
          P.line(3, y0, 3 + h, y0, { c: 'mut', dash: [4, 4] });
          g.text(6, 7.4, `比值 = ${n2(k, 2)}`, { bold: 1, fs: 18 });
        },
        info: s => s.locked ? '' : `(E(${n2(3 + s.h, 2)}) − E(3)) / ${s.h} = <b>${n2((E1(3 + s.h) - 4) / s.h, 2)}</b>`
      },
      {
        sec: 'A 斜率', title: '一节一节串起来',
        why: ['损失是好几个简单运算一层层套起来的。', '每个小运算的导数很好算，乘起来就是整条链的导数。', '日常：自行车踏板带链轮，链轮带后轮，转速比相乘｜工业现场：多级减速器的总减速比是各级相乘'],
        q: '运算一层套一层，导数怎么求？',
        body: '把 \\(E=(2w-4)^2\\) 拆成三节：\\(a=2w\\)，\\(b=a-4\\)，\\(E=b^2\\)。每节的<b>局部导数</b>（这一节出口对入口的导数）依次是 2、1、\\(2b\\)。<br><b>链式法则</b>（chain rule）：整条链的导数是各节相乘。\\[\\frac{dE}{dw}=\\frac{dE}{db}\\cdot\\frac{db}{da}\\cdot\\frac{da}{dw}=2b\\cdot1\\cdot2\\]点"往回传"，从右往左乘。',
        bodyS: '齿轮组：第一级把转速放大 2 倍，第二级原样传，第三级再放大几倍。总倍数就是一级一级乘起来。<br>从出口往回数，每过一节乘一次。',
        one: '链式法则：局部导数沿链相乘。', next: '图里不只是一条直链，遇到"加"节点怎么办？',
        ex: { q: '\\(w=4\\) 时用链式法则求 \\(dE/dw\\)。', s: ['\\(a=8,\\ b=4\\)', '\\(2b\\cdot1\\cdot2=8\\cdot2\\)'], a: '16' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '往回传', on(s) { s.k = Math.min(3, s.k + 1); } }, { type: 'button', label: '从头来', on(s) { s.k = 0; } }, { k: 'w', label: '权重 w', min: 0, max: 4, step: .5, val: 3 }],
        init(s) { s.k = 0; },
        draw(g, s) {
          const a = 2 * s.w, b = a - 4, E = b * b;
          const N = [[1.1, 5.4], [4.6, 5.4], [8.4, 5.4], [12.6, 5.4]];
          const lab = ['w', '×2', '−4', '平方'], val = [s.w, a, b, E];
          const grad = [s.k >= 3 ? 4 * b : null, s.k >= 2 ? 2 * b : null, s.k >= 1 ? 2 * b : null, 1];
          for (let i = 0; i < 3; i++) arrow(g, N[i], N[i + 1]);
          N.forEach((p, i) => L.gnode(g, p[0], p[1], lab[i], { w: 1.6, h: 1.3, val: n2(val[i], 1), grad: grad[i] == null ? '?' : n2(grad[i], 1), c: s.k >= 3 - i ? 'gold' : 'line' }));
          g.text(7, 8.8, '上面蓝色：往前算出的值；下面红色：E 对它的导数', { fs: 13, c: 'mut' });
          if (s.k >= 1) g.text(10.5, 2.6, `×2b = ${n2(2 * b, 1)}`, { fs: 14, c: 'red' });
          if (s.k >= 2) g.text(6.5, 2.6, '×1', { fs: 14, c: 'red' });
          if (s.k >= 3) g.text(2.9, 2.6, '×2', { fs: 14, c: 'red' });
        },
        info: s => ['按"往回传"。最右端 E 对自己的导数是 1', '经过平方节点：乘 2b', '经过减 4：局部导数 1，数不变', `经过乘 2：得到 dE/dw = ${n2(4 * (2 * s.w - 4), 1)}`][s.k]
      },
      {
        sec: 'B 四种门', title: '加法节点',
        why: ['计算图里最常见的节点只有几种。', '记住每种节点怎样把梯度往回送，就能徒手反传。', '日常：两人凑钱买东西，总价涨一块，谁多出一块都一样｜工业现场：两个信号相加，任一路偏移都原样进到结果'],
        q: '加法节点怎样往回传梯度？',
        body: '\\(z=a+b\\)。拨 \\(a\\) 一点，\\(z\\) 变同样多；\\(b\\) 也一样。所以两个局部导数都是 1：上游传来的梯度<b>原样复制</b>给每个输入。\\[\\frac{\\partial E}{\\partial a}=\\frac{\\partial E}{\\partial b}=\\frac{\\partial E}{\\partial z}\\]拖动 \\(a,b\\) 和上游梯度，看红色的数。',
        bodyS: '加法节点像一个分发员：拿到一份"要改多少"的意见，复印两份，一人一份。',
        one: '加法门：梯度原样分给两路。', next: '乘法节点呢？它会交换什么吗？',
        ex: { q: '\\(z=a+b+c\\)，上游梯度是 −3。三个输入各收到多少？', s: ['加法的局部导数都是 1'], a: '都是 −3' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'a', label: 'a', min: -4, max: 4, step: 1, val: 3 }, { k: 'b', label: 'b', min: -4, max: 4, step: 1, val: -1 }, { k: 'up', label: '上游梯度', min: -5, max: 5, step: 1, val: 2 }],
        draw(g, s) {
          const A = [3, 7.4], B = [3, 3], Z = [10.5, 5.2];
          g.arrow(3.8, 7.2, 9.6, 5.5, { c: 'line', w: 2 }); g.arrow(3.8, 3.2, 9.6, 4.9, { c: 'line', w: 2 });
          L.gnode(g, A[0], A[1], 'a', { w: 1.6, h: 1.3, val: s.a, grad: s.up });
          L.gnode(g, B[0], B[1], 'b', { w: 1.6, h: 1.3, val: s.b, grad: s.up });
          L.gnode(g, Z[0], Z[1], '+', { w: 1.8, h: 1.5, val: s.a + s.b, grad: s.up, c: 'gold' });
        },
        info: s => `z = ${s.a + s.b}；上游梯度 ${s.up} 复制给 a 和 b`
      },
      {
        sec: 'B 四种门', title: '乘法节点',
        g: { q: '乘法节点 z = x·w，x=100，w=0.01，上游梯度是 1。x 和 w 谁收到的梯度更大？', o: ['x 收到的更大', 'w 收到的更大', '两个一样大'], a: 1, why: 'z 对 x 的导数是 w，对 w 的导数是 x。w 收到 100，x 只收到 0.01。' },
        why: ['权重和输入总是相乘，这是最常见的节点。', '它解释了为什么输入的尺度会影响权重学得快慢。', '日常：单价乘数量，涨价时买得越多影响越大｜工业现场：力臂长一倍，同样的力产生两倍力矩'],
        q: '乘法节点怎样往回传梯度？',
        body: '\\(z=x\\cdot w\\)。\\(x\\) 动一点，\\(z\\) 动 \\(w\\) 倍；\\(w\\) 动一点，\\(z\\) 动 \\(x\\) 倍。所以\\[\\frac{\\partial E}{\\partial x}=w\\cdot\\frac{\\partial E}{\\partial z},\\quad\\frac{\\partial E}{\\partial w}=x\\cdot\\frac{\\partial E}{\\partial z}\\]红色梯度里乘的是<b>对面那个输入</b>。切换两个数，看它们交换。所以把输入放大 100 倍，权重收到的梯度也放大 100 倍。',
        bodyS: '两个人合伙：一个人的功劳要看另一个人出了多少。自己很小、伙伴很大，自己动一点影响就很大。',
        one: '乘法门：梯度乘上对面的输入。', next: '还有一种节点只挑最大的，它怎么分梯度？',
        ex: { q: '\\(z=x\\cdot w\\)，\\(x=4,\\ w=-2\\)，上游梯度 3。求两个梯度。', s: ['\\(\\partial E/\\partial x=w\\cdot3=-6\\)', '\\(\\partial E/\\partial w=x\\cdot3=12\\)'], a: '−6 和 12' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'x', label: 'x', opts: [[.01, '0.01'], [1, '1'], [4, '4'], [100, '100']], val: 100 }, { type: 'chips', k: 'w', label: 'w', opts: [[.01, '0.01'], [-2, '−2'], [3, '3']], val: .01 }],
        draw(g, s) {
          g.arrow(3.8, 7.2, 9.6, 5.5, { c: 'line', w: 2 }); g.arrow(3.8, 3.2, 9.6, 4.9, { c: 'line', w: 2 });
          L.gnode(g, 3, 7.4, 'x', { w: 1.6, h: 1.3, val: n2(s.x, 2), grad: s.locked ? '?' : n2(s.w, 2) });
          L.gnode(g, 3, 3, 'w', { w: 1.6, h: 1.3, val: n2(s.w, 2), grad: s.locked ? '?' : n2(s.x, 2) });
          L.gnode(g, 10.5, 5.2, '×', { w: 1.8, h: 1.5, val: n2(s.x * s.w, 4), grad: 1, c: 'gold' });
        },
        info: s => s.locked ? '' : `x 收到 w = <b>${n2(s.w, 2)}</b>，w 收到 x = <b>${n2(s.x, 2)}</b>`
      },
      {
        sec: 'B 四种门', title: '取最大值的节点',
        why: ['ReLU 就是 max(0, z)。', '它决定梯度走哪一路，也能把梯度整个挡住。', '日常：比赛取最好成绩，差的那次再练也不影响名次｜工业现场：两路传感器取较大值，只有大的那路起作用'],
        q: 'max 节点怎样往回传梯度？',
        body: '\\(z=\\max(a,b)\\)。只有<b>较大的</b>那个输入影响结果，拨较小的一点什么也不变。所以上游梯度全部交给较大的一路，另一路得 0（两者相等时按约定选一路）。<br>ReLU 是 \\(\\max(0,z)\\)：\\(z&gt;0\\) 时梯度通过，\\(z&lt;0\\) 时梯度变 0。拖动 \\(a,b\\)。',
        bodyS: '像岔路口的道闸：只开向数值大的那一边。小的那边什么也收不到，自然学不到东西。',
        one: 'max 门：梯度只走较大的那一路。', next: '一个数同时被两个地方用到，梯度怎么合？',
        ex: { q: '\\(\\mathrm{ReLU}(z)\\)，\\(z=-0.5\\)，上游梯度 7。传给 \\(z\\) 的梯度是多少？', s: ['\\(z&lt;0\\)，输出恒为 0', '拨 \\(z\\) 一点输出不变'], a: '0' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'a', label: 'a', min: -4, max: 4, step: .5, val: 3 }, { k: 'b', label: 'b', min: -4, max: 4, step: .5, val: 1 }, { k: 'up', label: '上游梯度', min: -5, max: 5, step: 1, val: 5 }],
        draw(g, s) {
          const first = s.a >= s.b;
          g.arrow(3.8, 7.2, 9.6, 5.5, { c: first ? 'gold' : 'line', w: first ? 4 : 1.5 }); g.arrow(3.8, 3.2, 9.6, 4.9, { c: first ? 'line' : 'gold', w: first ? 1.5 : 4 });
          L.gnode(g, 3, 7.4, 'a', { w: 1.6, h: 1.3, val: n2(s.a, 1), grad: first ? s.up : 0 });
          L.gnode(g, 3, 3, 'b', { w: 1.6, h: 1.3, val: n2(s.b, 1), grad: first ? 0 : s.up });
          L.gnode(g, 10.5, 5.2, 'max', { w: 1.8, h: 1.5, val: n2(Math.max(s.a, s.b), 1), grad: s.up, c: 'gold' });
        },
        info: s => `较大的是 ${s.a >= s.b ? 'a' : 'b'}，它收到 <b>${s.up}</b>，另一个收到 0`
      },
      {
        sec: 'B 四种门', title: '一个数用了两次',
        g: { q: 'a 同时进两个节点。一路回传给 a 的梯度是 3，另一路是 4。a 的梯度是多少？', o: ['取平均，3.5', '两份相加，7', '取大的那份，4'], a: 1, why: '拨 a 一点，两条路上的变化都会传到 E，总影响是两份之和。' },
        why: ['权重、中间结果常被多处使用。', '每条路都给一份"要改多少"，需要合成一个数。', '日常：一件事影响两笔开支，总账要两笔一起算｜工业现场：同一根母线给两台设备供电，总电流是两路之和'],
        q: '一个变量分叉进两条路，梯度怎么合？',
        body: '设 \\(p=3a\\)，\\(q=a^2\\)，\\(E=p+q\\)。\\(a\\) 一动，两条路都在动，影响叠加：\\[\\frac{\\partial E}{\\partial a}=\\underbrace{3}_{\\text{经 }p}+\\underbrace{2a}_{\\text{经 }q}\\]规则：<b>分叉处回传的梯度相加</b>。PyTorch 里梯度默认也是累加的，所以每步训练前要清零。',
        bodyS: '一个员工同时帮两个部门做事，绩效是两边反馈加起来，不取平均，也不只听一边。',
        one: '分叉处：各条路回来的梯度相加。', next: '四种节点都齐了，把一整张图反着走一遍。',
        ex: { q: '\\(E=a\\cdot a\\)，\\(a=5\\)。用分叉相加求 \\(dE/da\\)。', s: ['乘法门给每路对面的值 5', '两路相加 \\(5+5\\)'], a: '10' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'a', label: 'a', min: -3, max: 3, step: .5, val: 2 }],
        draw(g, s) {
          g.arrow(2.9, 5.6, 6, 7.5, { c: 'line', w: 2 }); g.arrow(2.9, 4.8, 6, 2.9, { c: 'line', w: 2 }); g.arrow(7.8, 7.5, 11, 5.6, { c: 'line', w: 2 }); g.arrow(7.8, 2.9, 11, 4.8, { c: 'line', w: 2 });
          L.gnode(g, 2, 5.2, 'a', { w: 1.6, h: 1.3, val: n2(s.a, 1), grad: s.locked ? '?' : n2(3 + 2 * s.a, 1), c: 'gold' });
          L.gnode(g, 6.9, 7.6, '×3', { w: 1.6, h: 1.2, val: n2(3 * s.a, 1), grad: 1 });
          L.gnode(g, 6.9, 2.8, '平方', { w: 1.6, h: 1.2, val: n2(s.a * s.a, 2), grad: 1 });
          L.gnode(g, 12, 5.2, '+', { w: 1.6, h: 1.3, val: n2(3 * s.a + s.a * s.a, 2), grad: 1 });
          if (!s.locked) { g.text(3.8, 7.6, '回传 3', { c: 'red', fs: 14, bold: 1 }); g.text(3.8, 2.7, `回传 ${n2(2 * s.a, 1)}`, { c: 'red', fs: 14, bold: 1 }); }
        },
        info: s => s.locked ? '' : `dE/da = 3 + 2×${n2(s.a, 1)} = <b>${n2(3 + 2 * s.a, 1)}</b>`
      },
      {
        sec: 'C 整张图', title: '整张图反着走',
        why: ['第 3 章的那个神经元现在可以反着走了。', '从损失出发一次走完，每个参数的梯度都得到了。', '日常：对账从总数往回一笔笔查｜工业现场：从成品缺陷往回追到每道工序'],
        q: '一次反向传播，怎样算出全部梯度？',
        body: '从右端 \\(\\partial E/\\partial E=1\\) 开始，按节点类型往回送：平方给 \\(2(a-y)\\)；减法原样；ReLU 在 \\(z&gt;0\\) 时通过；加法复制；乘法交换。这就是<b>反向传播</b>（back-propagation）。点"往回一步"。<br>代码里一句 <code>E.backward()</code> 就做完：<br><code>w = torch.tensor(3., requires_grad=True)<br>b = torch.tensor(-4., requires_grad=True)<br>x = torch.tensor(2.)<br>E = (torch.relu(w*x+b) - 1)**2<br>E.backward()<br>print(w.grad, b.grad)</code>',
        bodyS: '前面算完一遍，每个工位记着自己的半成品。现在从质检台开始往回传话："成品差了这么多，你这一步该怎么调。"一路传到原料。',
        one: '反向传播：从损失往回，逐节点乘局部导数。', next: '真实网络里是矩阵，梯度是什么形状？',
        mis: '反向传播只是算梯度，它本身不改参数。改参数是优化器的事。',
        note: '代码写法对照过 PyTorch 官方的 autograd 教程（requires_grad、backward()、.grad），本课没有运行这段代码。',
        ex: { q: '同一张图，\\(x=3\\)，其余不变。求 \\(\\partial E/\\partial w\\)。', s: ['\\(z=9-4=5,\\ a=5,\\ e=4\\)', '\\(\\partial E/\\partial z=2\\cdot4=8\\)', '\\(\\partial E/\\partial w=8\\cdot x\\)'], a: '24' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'button', label: '往回一步', on(s) { s.k = Math.min(5, s.k + 1); } }, { type: 'button', label: '从头来', on(s) { s.k = 0; } }, { k: 'x', label: '输入 x', min: -1, max: 4, step: .5, val: 2 }],
        init(s) { s.k = 0; },
        draw(g, s) {
          const v = neuron(s.x), K = s.k, show = (i, val) => K >= i ? n2(val, 1) : '?';
          const N = [[1, 8, 'x', v.x, v.dx, 5], [1, 5, 'w', v.w, v.dw, 5], [4, 6.5, '×', v.wx, v.dwx, 4], [4, 2.6, 'b', v.b, v.db, 4], [6.7, 4.8, '+', v.z, v.dz, 3], [9.1, 4.8, 'ReLU', v.a, v.da, 2], [11.3, 4.8, '−y', v.e, v.de, 1], [13.6, 4.8, '平方', v.E, 1, 0]];
          [[0, 2], [1, 2], [2, 4], [3, 4], [4, 5], [5, 6], [6, 7]].forEach(([i, j]) => g.arrow(N[i][0] + .55, N[i][1], N[j][0] - .7, N[j][1], { c: K >= N[i][5] ? 'red' : 'line', w: 2 }));
          N.forEach(([x, y, lab, val, gr, k]) => L.gnode(g, x, y, lab, { w: 1.3, h: 1.1, val: n2(val, 1), grad: show(k, gr), c: K >= k ? 'red' : 'line' }));
          g.text(11.3, 3, 'y = 1', { fs: 13, c: 'mut', bg: false });
        },
        info: s => { const v = neuron(s.x); return ['最右端梯度是 1。按"往回一步"', `平方节点：2×(${n2(v.a, 1)}−1) = ${n2(v.de, 1)}`, '减法节点：原样传', v.z > 0 ? 'ReLU：z>0，通过' : 'ReLU：z<0，梯度变 0', '加法节点：原样给 wx 和 b', `乘法节点：w 得到 ${n2(v.dw, 1)}，x 得到 ${n2(v.dx, 1)}`][s.k]; }
      },
      {
        sec: 'C 整张图', title: '一整层一起算',
        g: { q: '权重矩阵 W 是 2 行 3 列。损失对 W 的梯度是什么形状？', o: ['3 行 2 列', '2 行 3 列', '长度为 3 的向量'], a: 1, why: '每个权重都有自己的一个梯度，所以梯度和 W 一样是 2 行 3 列。' },
        why: ['真实网络一层有几万个权重，不能一个个画节点。', '用矩阵写一次，代码和考试都用这个形式。', '日常：全班成绩按一张表一起改，表格形状不变｜工业现场：一组传感器的校正量排成和传感器一样的阵列'],
        q: '整层 z=Wx+b 的梯度怎么写？',
        body: '设上游梯度 \\(\\mathbf g=\\partial E/\\partial\\mathbf z\\) 已经有了。逐个元素看，\\(W_{ij}\\) 只经过 \\(z_i\\)，乘法门给它 \\(x_j\\)：\\[\\frac{\\partial E}{\\partial W}=\\mathbf g\\,\\mathbf x^{\\top},\\quad\\frac{\\partial E}{\\partial\\mathbf b}=\\mathbf g,\\quad\\frac{\\partial E}{\\partial\\mathbf x}=\\mathbf W^{\\top}\\mathbf g\\]\\(\\mathbf x\\) 进了好几个 \\(z_i\\)，几路相加，这就是 \\(\\mathbf W^{\\top}\\mathbf g\\)。<b>核对形状</b>：梯度和它对应的变量形状一定相同。这里 \\(\\mathbf g=(3,-1)\\)。',
        bodyS: '一张表格，行是输出、列是输入。每一格的"该改多少" = 这一行的意见 × 这一列的输入。格子数和原表一样。',
        one: '仿射层：dW = g·xᵀ，dx = Wᵀ·g。', next: '手推的梯度对不对，怎么验？',
        hard: '若 \\(\\mathbf x\\) 换成一批数据 \\(\\mathbf X\\in\\mathbb R^{N\\times D}\\)、每行一个样本，\\(\\mathbf Z=\\mathbf X\\mathbf W^{\\top}\\)，则 \\(\\partial E/\\partial\\mathbf W=\\mathbf G^{\\top}\\mathbf X\\)，其中 \\(\\mathbf G\\in\\mathbb R^{N\\times M}\\)。形状核对同样有效。',
        ex: { q: '\\(\\mathbf g=(2,0)\\)，\\(\\mathbf x=(1,3)\\)。求 \\(\\partial E/\\partial W\\)。', s: ['\\(W_{ij}\\) 的梯度是 \\(g_ix_j\\)', '第一行 \\((2,6)\\)，第二行 \\((0,0)\\)'], a: '\\(\\begin{bmatrix}2&6\\\\0&0\\end{bmatrix}\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'x1', label: 'x₁', min: -3, max: 3, step: 1, val: 1 }, { k: 'x2', label: 'x₂', min: -3, max: 3, step: 1, val: 2 }, { k: 'x3', label: 'x₃', min: -3, max: 3, step: 1, val: -1 }],
        draw(g, s) {
          const v = layer(s.x1, s.x2, s.x3), Y = i => 7.6 - i * 1.1;
          g.text(2.6, 8.9, 'W（2×3）', { bold: 1, fs: 16 }); g.text(6.2, 8.9, 'x', { bold: 1, fs: 16 }); g.text(8.8, 8.9, 'z = Wx', { bold: 1, fs: 16 }); g.text(12, 8.9, '上游 g', { bold: 1, fs: 16, c: 'red' });
          WA.forEach((r, i) => r.forEach((w, j) => cell(g, 1.2 + j * 1.4, Y(i), w)));
          v.x.forEach((x, i) => cell(g, 6.2, Y(i), x, { c: 'blue' }));
          v.z.forEach((z, i) => cell(g, 8.8, Y(i), z, { c: 'blue' }));
          GZ.forEach((x, i) => cell(g, 12, Y(i), x, { c: 'red', tc: 'red' }));
          if (s.locked) { g.text(6.2, 2.4, '∂E/∂W 的形状：？', { bold: 1, fs: 20, c: 'red' }); return; }
          g.text(2.6, 4.3, '∂E/∂W', { bold: 1, fs: 15, c: 'red' }); g.text(8.8, 4.3, '∂E/∂x', { bold: 1, fs: 15, c: 'red' });
          v.dW.forEach((r, i) => r.forEach((w, j) => cell(g, 1.2 + j * 1.4, 3.1 - i * 1.1, w, { c: 'red', tc: 'red' })));
          v.dx.forEach((x, i) => cell(g, 8.8, 3.1 - i * 1.1, x, { c: 'red', tc: 'red' }));
          g.text(12, 2.6, `W₁₂ 的梯度\n= g₁·x₂ = ${3 * s.x2}`.replace('-', '−'), { fs: 13, c: 'mut' });
        },
        info: s => s.locked ? '' : `第一行 = 3·x，第二行 = −1·x；∂E/∂x = Wᵀg = (${layer(s.x1, s.x2, s.x3).dx.join(', ')})`
      },
      {
        sec: 'D 核对', title: '步长该取多小',
        g: { q: '用"走一小步看变化"核对手推的梯度。步长 h 是不是越小越准？', o: ['是，越小就越准', '不是，太小反而不准', '步长大小不影响结果'], a: 1, why: '计算机只保留约 16 位有效数字。h 太小时两个损失几乎相同，相减后只剩舍入误差，再除以 h 就被放大。' },
        why: ['手推的梯度很容易写错一个下标。', '数值法慢但直接，用来给解析梯度对答案。', '日常：心算完用计算器按一遍｜工业现场：新传感器先用标准量具比对'],
        q: '怎样检查自己的反向传播写对了？',
        body: '<b>数值梯度检查</b>：每次只拨一个参数，用中心差分\\[\\frac{E(w+h)-E(w-h)}{2h}\\]和反向传播的结果比。下图是对 \\(E=e^{w}\\) 在 \\(w=1\\) 处当场算出的误差，拖动步长的指数。误差先降后升。常用 \\(h\\approx10^{-5}\\)，看相对误差。参数有百万个时逐个拨太慢，只抽查几个。',
        bodyS: '量头发粗细：尺子刻度太粗量不准；硬要放大到极限，手一抖读数就全是噪声。中间某个精度最好。',
        one: '用中心差分抽查梯度，步长取中等大小。', next: '梯度算对了，用它走一步看看。',
        ex: { q: '\\(E=w^2\\)，在 \\(w=3\\) 处用 \\(h=0.1\\) 做中心差分。', s: ['\\(E(3.1)=9.61,\\ E(2.9)=8.41\\)', '\\((9.61-8.41)/0.2\\)'], a: '6，正好等于解析值 \\(2w\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ k: 'p', label: '步长 h = 10 的负几次方', min: 1, max: 13, step: 1, val: 1 }],
        draw(g, s) {
          let P; const P0 = () => { P = L.plot(g, { x: 2.4, y: 1.4, w: 11, h: 7.4, xr: [1, 13], yr: [-12, 0], xl: 'h 越来越小 →', yl: '误差（10 的几次方）', xt: [1, 3, 5, 7, 9, 11, 13], yt: [-12, -9, -6, -3, 0] }); };
          if (s.locked) {
            const Q = L.plot(g, { x: 2.4, y: 1.4, w: 11, h: 7.4, xr: [0, 2], yr: [0, 7], xl: 'w', yl: 'E = eʷ', xt: [0, .5, 1, 1.5, 2], yt: [0, 2, 4, 6] });
            Q.fn(Math.exp, { c: 'blue', w: 3 }); Q.line(.6, Math.exp(.6), 1.4, Math.exp(1.4), { c: 'orange', w: 2.5 });
            [.6, 1, 1.4].forEach((u, i) => { Q.dot(u, Math.exp(u), { r: 7, c: i === 1 ? 'gold' : 'orange', ring: 'white', w: 1.5 }); Q.text(u, 0, ['w−h', 'w', 'w+h'][i], { fs: 13, bold: 1, c: 'orange', dy: -14 }); });
            return;
          }
          P0();
          const pts = range(13, i => [i + 1, clamp(Math.log10(errOf(i + 1)), -12, 0)]);
          P.path(pts, { c: 'blue', w: 2.5 }); pts.forEach(([u, v]) => P.dot(u, v, { r: 4, c: 'blue' }));
          P.dot(s.p, clamp(Math.log10(errOf(s.p)), -12, 0), { r: 9, c: 'gold', ring: 'white', w: 2 });
        },
        info: s => s.locked ? '' : `h = 1e−${s.p}：数值梯度 ${numGrad(Math.pow(10, -s.p)).toFixed(10)}，误差 <b>${errOf(s.p).toExponential(1).replace('-', '−')}</b>`
      },
      {
        sec: 'D 核对', title: '沿梯度走一步',
        why: ['算梯度的目的是改参数。', '每个参数朝梯度的反方向挪一点，损失就下降。', '日常：下山时朝最陡的下坡迈一步｜工业现场：控制器按偏差的方向做小修正'],
        q: '有了梯度，怎样改参数？步子多大合适？',
        body: '整张图那一步里：\\(\\partial E/\\partial w=4\\)，\\(\\partial E/\\partial b=2\\)，当时 \\(E=1\\)。更新\\[w\\leftarrow w-\\eta\\frac{\\partial E}{\\partial w},\\quad b\\leftarrow b-\\eta\\frac{\\partial E}{\\partial b}\\]\\(\\eta\\) 是学习率。切换 \\(\\eta\\)，看一步之后 \\(E\\) 是多少。步子太大会越过谷底，甚至让 ReLU 关掉、梯度变 0。',
        bodyS: '下坡方向知道了，还要决定迈多大。太小走得慢，太大一脚跨到对面山坡上。',
        one: '参数朝梯度反方向挪，步长由学习率定。', next: '下一章：怎样把步子迈得更聪明。',
        ex: { q: '\\(\\eta=0.05\\) 时更新后的 \\(w,b\\) 和 \\(E\\)？输入仍是 2。', s: ['\\(w=3-0.2=2.8,\\ b=-4-0.1=-4.1\\)', '\\(z=5.6-4.1=1.5\\)', '\\(E=(1.5-1)^2\\)'], a: '\\(E=0.25\\)' },
        scene: '2d', view: VIEW,
        knobs: [{ type: 'chips', k: 'lr', label: '学习率', opts: [[.02, '0.02'], [.05, '0.05'], [.1, '0.1'], [.3, '0.3']], val: .02 }],
        draw(g, s) {
          const v = after(s.lr);
          const P = L.plot(g, { x: 1.8, y: 1.4, w: 7, h: 7.2, xr: [0, .35], yr: [0, 1.2], xl: '学习率', yl: '一步后的 E', xt: [0, .1, .2, .3], yt: [0, .5, 1] });
          P.fn(lr => after(lr).E, { c: 'blue', w: 3 }, 300);
          P.dot(s.lr, v.E, { r: 9, c: 'gold', ring: 'white', w: 2 });
          g.text(12, 7, `w = ${n2(v.w, 2)}\nb = ${n2(v.b, 2)}\nz = ${n2(v.z, 2)}`, { bold: 1, fs: 16 });
          g.text(12, 3.8, `E：1 → ${n2(v.E, 2)}`, { bold: 1, fs: 18, c: v.E < 1 ? 'green' : 'red' });
        },
        info: s => { const v = after(s.lr); return v.z <= 0 ? 'z 掉到 0 以下，ReLU 关掉了，梯度变 0' : `一步后 E = <b>${n2(v.E, 2)}</b>`; }
      }
    ],
    quiz: [
      { q: '链式法则说的是：几步运算套在一起时，总导数等于？', o: ['各步局部导数的总和', '最后一步的局部导数', '各步局部导数的乘积', '各步局部导数的平均'], a: 2, e: '沿一条链，局部导数逐个相乘。只有分叉出多条路时，各条路的结果才相加。' },
      { q: '节点 \\(z=a+b\\) 收到上游梯度 4，传给 \\(a\\) 的是？', o: ['1', '2', '4', '8'], a: 2, e: '加法的局部导数是 1，上游梯度原样复制。' },
      { q: '节点 \\(z=a\\cdot b\\)，\\(a=2,\\ b=-5\\)，上游梯度 3。\\(a\\) 收到？', o: ['6', '−15', '−10', '15'], a: 1, e: '乘法门给 \\(a\\) 的是对面的 \\(b\\) 乘上游：\\(-5\\times3\\)。' },
      { q: '\\(\\max(1,4)\\) 收到上游梯度 2。两个输入依次收到？', o: ['2 和 2', '1 和 1', '2 和 0', '0 和 2'], a: 3, e: '只有较大的输入 4 影响输出，梯度全部给它。' },
      { q: '\\(\\mathbf z=\\mathbf W\\mathbf x\\)，\\(\\mathbf W\\) 是 \\(4\\times3\\)。\\(\\partial E/\\partial\\mathbf x\\) 的长度是？', o: ['3', '4', '12', '7'], a: 0, e: '梯度和变量同形状，\\(\\mathbf x\\) 长 3。由 \\(\\mathbf W^{\\top}\\mathbf g\\) 也能看出。' },
      { q: '反向传播和数值梯度比，主要优点是？', o: ['一次反向就得到全部梯度', '不需要做前向计算', '结果一定不含舍入误差', '可以不用写出计算图'], a: 0, e: '数值法每个参数要算两次前向；反向传播一遍就给出所有参数的梯度。它仍需先做前向，也有舍入误差。' }
    ],
    drills: [
      { q: '\\(f=(a+b)\\cdot c\\)，\\(a=1,b=2,c=-4\\)。求 \\(f\\) 和三个偏导。', en: 'Let f = (a + b) * c with a = 1, b = 2, c = -4. Compute f and its partial derivatives with respect to a, b and c.', s: ['前向：\\(q=a+b=3\\)，\\(f=-12\\)', '乘法门：\\(\\partial f/\\partial q=c=-4\\)，\\(\\partial f/\\partial c=q=3\\)', '加法门：\\(\\partial f/\\partial a=\\partial f/\\partial b=-4\\)'], a: '\\(f=-12\\)；\\((-4,-4,3)\\)' },
      { q: '神经元 \\(z=w_1x_1+w_2x_2\\)，\\(a=\\mathrm{ReLU}(z)\\)，\\(E=(a-y)^2\\)。\\(w=(2,-1)\\)，\\(x=(3,1)\\)，\\(y=2\\)。求 \\(\\partial E/\\partial w\\)。', en: 'For z = w1 x1 + w2 x2, a = ReLU(z), E = (a - y)^2 with w = (2, -1), x = (3, 1), y = 2, compute the gradient of E with respect to w.', s: ['\\(z=6-1=5,\\ a=5\\)', '\\(\\partial E/\\partial z=2(5-2)\\cdot1=6\\)', '\\(\\partial E/\\partial w=6\\,\\mathbf x\\)'], a: '\\((18,6)\\)' },
      { q: '层 \\(\\mathbf z=\\mathbf W\\mathbf x\\)，\\(W=\\begin{bmatrix}1&2\\\\0&1\\end{bmatrix}\\)，\\(x=(1,-1)\\)，上游 \\(g=(1,2)\\)。求 \\(\\partial E/\\partial W\\) 和 \\(\\partial E/\\partial x\\)。', en: 'For z = W x with the given W, x = (1, -1) and upstream gradient g = (1, 2), compute dE/dW and dE/dx.', s: ['\\(\\partial E/\\partial W=\\mathbf g\\mathbf x^{\\top}\\)：行 \\((1,-1)\\)、\\((2,-2)\\)', '\\(\\partial E/\\partial\\mathbf x=\\mathbf W^{\\top}\\mathbf g=(1\\cdot1+0\\cdot2,\\ 2\\cdot1+1\\cdot2)\\)'], a: '\\(\\begin{bmatrix}1&-1\\\\2&-2\\end{bmatrix}\\)，\\((1,4)\\)' }
    ],
    summary: [
      { t: '链式法则', d: '局部导数沿链相乘', f: '\\frac{dE}{dw}=\\frac{dE}{da}\\frac{da}{dw}' },
      { t: '加与乘', d: '加法复制，乘法交换', f: 'z=xw:\\ \\partial_x=w\\,g' },
      { t: 'max 与分叉', d: 'max 只给大的一路；分叉处相加', f: 'g_a=g_1+g_2' },
      { t: '仿射层', d: '梯度和变量同形状', f: '\\partial_W E=\\mathbf g\\mathbf x^{\\top}' },
      { t: '梯度检查', d: '中心差分抽查', f: '\\frac{E(w+h)-E(w-h)}{2h}' }
    ],
    read: [
      { b: 'goodfellow', s: '第 6.5 节', t: '读反向传播和计算图的一般写法' },
      { b: 'd2l', s: '第 4.3 节', t: '对照一个两层网络的反向推导' }
    ]
  });
})();
