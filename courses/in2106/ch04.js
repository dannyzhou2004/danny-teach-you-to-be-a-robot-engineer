/* IN2106 第 4 章：可复现的环境——分层差异、版本求交、虚拟环境、Docker、CI、配置、种子、实验记录 */
(function () {
  const { seg, clamp, fmt, range, rng } = LA, L = window.LIB_in2106;
  const LAY = [['操作系统', 'Ubuntu 24.04', 'Ubuntu 22.04', 'crash', '装不上对应的 ROS 2 发行版'], ['ROS 2 发行版', 'jazzy', 'humble', 'crash', '接口和包版本不同，编译报错'], ['系统库', 'opencv 4.6', 'opencv 4.5', 'crash', '找不到库文件，启动就退出'], ['Python 包', 'numpy 1.26', 'numpy 2.1', 'crash', '导入时报错：编译时的版本对不上'], ['你的代码', '提交 a1b2c3', '提交 9f0e1d', 'diff', '能跑，但行为不一样'], ['配置', 'kp = 1.2', 'kp = 2.0', 'diff', '能跑，但小车画龙'], ['数据 / 模型', 'map_v3', 'map_v2', 'diff', '能跑，但定位总差半米']];
  const VER = ['1.21', '1.23', '1.24', '1.25', '1.26', '2.0', '2.1', '2.2'];
  const ENV = { sys: ['/usr/bin', '1.26', '系统'], A: ['~/lineA/venv/bin', '1.26', '项目 A 的环境'], B: ['~/netB/venv/bin', '2.1', '项目 B 的环境'] };
  const DOCK = {
    good: [['FROM ros:jazzy', 0, 'base'], ['RUN apt-get install -y …', 120, 'apt'], ['COPY requirements.txt .', 1, 'req'], ['RUN pip install -r requirements.txt', 90, 'req'], ['COPY src/ ws/src/', 1, 'src'], ['RUN colcon build', 60, 'src']],
    bad: [['FROM ros:jazzy', 0, 'base'], ['RUN apt-get install -y …', 120, 'apt'], ['COPY . ws/', 1, 'src'], ['RUN pip install -r requirements.txt', 90, 'src'], ['RUN colcon build', 60, 'src']]
  };
  const CI = { lint: ['格式检查', 20, .2, 'teal'], unit: ['单元测试', 60, .25, 'green'], img: ['构建镜像', 180, .1, 'blue'], sim: ['仿真测试', 600, .15, 'purple'] }, ORD = { fast: ['lint', 'unit', 'img', 'sim'], slow: ['sim', 'img', 'unit', 'lint'] };
  const expT = o => { let q = 1, e = 0; o.forEach(k => { e += q * CI[k][1]; q *= 1 - CI[k][2]; }); return e; };
  /* 随机搜索调参：真的在跑，代价函数带测量噪声 */
  const search = seed => { const r = rng(seed); let b = 9; return range(40, () => { const J = .12 + 1.5 * [.3, .7, .5, .4].reduce((q, c) => q + (r() - c) ** 2, 0) + Math.abs(r.n(0, .03)); b = Math.min(b, J); return b; }); };

  RCI.chapter(4, {
    title: '可复现的环境', en: 'Reproducible Environments',
    intro: { need: '第 3 章的命令行、环境变量和 Git 提交。', goals: ['列出让"同一份代码"结果不同的七层因素', '手算两个版本约束的交集，判断有没有冲突', '说明虚拟环境和容器各隔离了哪些层', '安排 Dockerfile 的顺序，算出改一行代码要重建多久', '算出不同 CI 顺序的平均反馈时间', '写出一份能让别人重放实验的记录'] },
    steps: [
      {
        sec: 'A 哪里会变', title: '"在我电脑上能跑"',
        g: { q: '两台电脑，代码完全一样。哪种差异最危险？', o: ['操作系统版本不同', 'Python 包版本不同', '配置文件里一个参数不同'], a: 2, why: '前两种多半当场报错，你马上知道。参数不同时程序照样跑，只是结果悄悄变了，可能几周后才有人发现。' },
        why: ['第 3 章让代码有了版本，可代码只是七层里的一层。', '把会变的东西全列出来，才能一层层固定住。', '日常：同一张菜谱，换了烤箱和面粉，蛋糕就塌了｜工业现场：交付时附上"软件物料清单"，精确到每个库的版本'],
        q: '代码一模一样，为什么队友那边跑不起来？',
        body: '程序的行为由一整摞东西共同决定：操作系统、ROS（Robot Operating System）发行版、系统库、Python 包、代码、配置、数据。<b>任何一层不同，结果就可能不同。</b><br>点右边队友那一栏的任意一层，切换"相同 / 不同"，看会发生什么。差异分两种：<b class="no">当场报错</b>（容易发现）和<b style="color:#b7791f">照样能跑但结果变了</b>（最难查）。这一章从下往上，把每一层都固定住。',
        bodyS: '两个人照同一张菜谱烤蛋糕：烤箱不同，可能根本点不着火；面粉牌子不同，蛋糕<b>照样出炉，只是味道怪怪的</b>。第二种更麻烦，因为没人会报警。<br>画面里两摞盒子就是两间厨房。点一点右边的盒子，看哪些会让蛋糕"出不来"，哪些只会让它"怪怪的"。',
        one: '代码只是七层中的一层，每层都要固定。', next: '先从最常打架的一层开始：两个包要的版本不一样怎么办？',
        note: '画面里的版本号和后果是典型例子。每个 ROS 2 发行版只正式支持特定的 Ubuntu 版本，例如 jazzy 对应 24.04，humble 对应 22.04。',
        drag: '点右边一栏的任意一层',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { s.d = range(7, i => i === 5); },
        tap(g, s, [x, y]) { const i = Math.floor((y - 1.5) / .78), [l, r] = g.narrow ? [6.7, 9.9] : [4.6, 7.7]; if (x > l && x < r && i >= 0 && i < 7) s.d[i] = !s.d[i]; },
        draw(g, s) {
          const nw = g.narrow, xa = nw ? 1.7 : 1.9, xb = nw ? 8.3 : 6.15, bw = nw ? 3.2 : 3; g.text(xa, 7.45, '你的电脑', { bold: 1, fs: 16, c: 'blue' }); g.text(xb, 7.45, '队友的电脑', { bold: 1, fs: 16, c: 'purple' }); let w = null; /* 小屏：层名挪到两栏中间，框里只放一行 */
          LAY.forEach(([n, a, b, k, why], i) => { const y = 1.5 + i * .78, d = s.d[i] && !s.locked; const sub = nw ? null : n, ck = k === 'crash' ? 'red' : 'gold'; g.box(xa, y + .37, bw, .68, a, { sub, fs: 14, c: 'blue', w: 1.5 }); g.box(xb, y + .37, bw, .68, d ? b : a, { sub, fs: 14, c: d ? ck : 'purple', w: d ? 3.5 : 1.5 }); if (nw) g.text(5, y + .37, d ? why : n, { fs: 12, bold: d ? 1 : 0, c: d ? ck : 'mut', max: 3.3 * g.ux }); else g.text(4.02, y + .37, d ? '≠' : '=', { bold: 1, fs: 20, c: d ? 'red' : 'line' }); if (d) { if (!nw) g.text(7.85, y + .37, why, { align: 'left', fs: 12.5, c: ck, bold: 1, max: 2.1 * g.ux }); if (!w || k === 'crash') w = k; } });
          g.text(5, .75, s.locked ? '两摞东西，七层都可能不同' : !w ? '七层全同：结果一致' : w === 'crash' ? '队友那边：当场报错' : '队友那边：能跑，但结果变了，没有任何报错', { bold: 1, fs: 17, c: !w ? 'green' : w === 'crash' ? 'red' : 'gold', max: 9.6 * g.ux });
        }
      },
      {
        sec: 'B 固定依赖', title: '版本约束：找两个区间的交集',
        q: '两个包要的版本不一样，怎么办？',
        body: '版本号写成 <b>主.次.补丁</b>，如 1.26.4。习惯约定：主版本变了，表示可能不兼容。所以依赖常写成区间，如 <code>numpy&gt;=1.24,&lt;2</code>。<br>装包工具做的事，就是<b>求所有区间的交集</b>，再从里面挑最新的。交集为空就是<b>依赖冲突</b>。拖动包 B 的下限，看什么时候没有解。<br>区间保证"能装"，保证不了"装得一样"：今天和下个月挑出来的可能不同。要一模一样，得用<b>锁文件</b>把版本钉死：<code>numpy==1.26.4</code>。',
        bodyS: '约人吃饭：小王 6 点到 8 点有空，小李 7 点到 9 点有空，<b>重叠的 7 到 8 点</b>就能约。小李改口说 8 点半以后，那就约不成了。<br>画面里两条横杠是两个包能接受的版本范围，绿色部分是重叠。只说"晚上见"还不够，<b>把几点几分写下来</b>（锁文件），明天别人才能赴同一个约。',
        one: '装包 = 求区间交集；锁文件把结果钉死。', next: '两个项目本身就要不同的版本，怎么同时留在一台电脑上？',
        ex: { q: '包 P 要 <code>numpy&gt;=1.23,&lt;2.0</code>，包 Q 要 <code>numpy&gt;=1.25</code>，包 R 要 <code>numpy!=1.26</code>。可选版本：1.21、1.23、1.24、1.25、1.26、2.0、2.1。装哪个？', s: ['P 留下：1.23、1.24、1.25、1.26', '再加 Q：1.25、1.26', '再加 R：去掉 1.26，只剩 1.25'], a: 'numpy 1.25' },
        mis: '1.9 比 1.10 新——版本号按段比较，次版本 10 大于 9，所以 1.10 更新。',
        drag: '拖动包 B 的下限（橙点）和上限（紫点）',
        scene: '2d', view: { x: [-1.3, 8.2], y: [0, 7.4], free: true },
        init(s) { s.lo = [3, 3.6]; s.hi = [6.5, 3.6]; },
        draw(g, s) {
          s.lo[1] = s.hi[1] = 3.6; const lo = Math.round(clamp(s.lo[0], 0, 7)), hi = Math.max(lo + 1, Math.round(clamp(s.hi[0], 1, 8))), X = i => i, inA = i => i >= 2 && i < 5, inB = i => i >= lo && i < hi, S = range(8).filter(i => inA(i) && inB(i)), best = S.length ? Math.max(...S) : -1;
          g.text(-1.25, 6.75, 'numpy 有这些版本：', { align: 'left', bold: 1, fs: 14 }); VER.forEach((v, i) => { const ok = S.includes(i); g.line(X(i), .9, X(i), 5.9, { c: 'line', w: 1, dash: true }); g.node(X(i), 6.1, v, { r: 23, c: ok ? 'green' : 'line', fill: i === best ? 'green' : 'panel', tc: i === best ? 'white' : ok ? 'green' : 'mut', w: ok ? 3 : 1.5, fs: 13 }); });
          const bar = (a, b, y, c, n) => { g.rect(X(a) - .35, y - .3, b - a - .3, .6, { fill: c, fa: .3, c, w: 2, r: 8 }); g.text(-1.25, y + .62, n, { align: 'left', bold: 1, fs: 13.5, c }); }; bar(2, 5, 4.75, 'blue', '包 A：>=1.24, <2.0'); bar(lo, hi, 3.6, 'orange', `包 B：>=${VER[lo]}${hi < 8 ? ', <' + VER[hi] : ''}`);
          if (S.length) { g.rect(S[0] - .35, 2.05, S.length - .3, .7, { fill: 'green', fa: .35, c: 'green', w: 3, r: 8 }); g.text((S[0] + best) / 2, 2.4, '交集', { bold: 1, c: 'green', bg: false }); } g.text(3.4, 1, S.length ? `装 numpy ${VER[best]}（交集里最新的）` : '没有交集：依赖冲突，装不了', { bold: 1, fs: 19, c: S.length ? 'green' : 'red' });
          g.handle('lo', s.lo, { lockY: true, c: 'orange', min: [0, 0], max: [7, 7], on: p => { p[0] = Math.round(p[0]); }, r: 8 }); g.handle('hi', s.hi, { lockY: true, c: 'purple', min: [1, 0], max: [7.7, 7], r: 8 });
        }
      },
      {
        sec: 'B 固定依赖', title: '虚拟环境：每个项目一个抽屉',
        why: ['上一步：一个环境里找不到交集，就谁也装不了。', '给每个项目单独一套包，冲突自然消失。', '日常：咖啡勺和油漆刷放两个抽屉｜工业现场：同一台工作站维护三代产品，各用各的环境'],
        q: '两个项目要不同的版本，怎么同时留在一台电脑上？',
        body: '你输入 <code>python3</code>，系统按环境变量 <code>PATH</code> 里的目录<b>从左到右</b>找，<b>第一个</b>找到的就用。<br><code>python3 -m venv venv</code> 建一个独立目录，里面有自己的 python 和装包位置。<code>source venv/bin/activate</code> 只做一件事：把这个目录<b>插到 PATH 最前面</b>。<code>deactivate</code> 再拿掉。<br>切换激活状态，看箭头先撞上谁，再看两个项目哪个跑得起来。',
        bodyS: '喊一声"小明"，走廊里<b>离你最近的那个小明</b>先答应。激活虚拟环境，就是把你要的小明请到走廊最前面，后面的小明都还在，只是轮不到他们。<br>画面里从上到下就是走廊。切换一下，看谁先应声，再看两个项目分别满不满意。',
        one: '激活 = 把项目自己的目录插到 PATH 最前面。', next: 'Python 包隔离了，系统库和 ROS 本身怎么办？',
        mis: '激活一次就永远有效——它改的是当前终端的环境变量，换个终端要重新激活（第 3 章）。',
        note: 'ROS 2 有些 Python 依赖是用 apt 装进系统目录的，和 ROS 2 一起用时常要加 <code>--system-site-packages</code>，让环境里也看得到它们。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'e', label: '激活', opts: [['sys', '都不激活'], ['A', '项目 A 的环境'], ['B', '项目 B 的环境']], val: 'sys' }],
        draw(g, s, t) {
          const P = [...(s.e === 'sys' ? [] : [s.e]), 'x', 'sys'], k = seg(t % 5, .3, 1.8), hit = P[0] === 'x' ? 1 : 0; g.text(.3, 7.55, '$ which python3', { align: 'left', mono: 1, bold: 1, fs: 16 }); g.text(.3, 6.95, 'PATH 从上往下找：', { align: 'left', c: 'mut', fs: 14 });
          P.forEach((p, i) => { const y = 6 - i * 1.2, on = i === hit, e = ENV[p]; g.rect(.9, y - .45, 4.2, .9, { fill: 'panel', c: on ? 'green' : 'line', w: on ? 3.5 : 1.5, r: 10 }); g.text(1.1, y, e ? e[0] : '/usr/local/bin', { align: 'left', mono: 1, fs: 14, bg: false, dy: -9 }); g.text(1.1, y, e ? `有 python3，配 numpy ${e[1]}` : '这里没有 python3', { align: 'left', fs: 12.5, c: 'mut', bg: false, dy: 10 }); });
          const yEnd = 6 - hit * 1.2; g.arrow(.5, 6.7, .5, 6.7 - (6.7 - yEnd) * k, { c: 'orange', w: 5 }); if (k > .95) g.text(5.25, yEnd, '找到，停', { align: 'left', bold: 1, c: 'green', fs: 14 });
          const np = ENV[P[hit]][1]; [['项目 A（循线）', '要 numpy < 2', np === '1.26', 'blue'], ['项目 B（训练网络）', '要 numpy >= 2', np === '2.1', 'purple']].forEach(([n, q, ok, c], i) => { const y = 5.6 - i * 2.5; g.rect(6.75, y - .95, 3.05, 1.9, { fill: 'panel', c: ok ? 'green' : 'red', w: 3, r: 14 }); g.text(8.27, y + .5, n, { bold: 1, fs: 14.5, c, bg: false }); g.text(8.27, y, q, { fs: 13.5, bg: false }); g.text(8.27, y - .52, ok ? '能跑' : `拿到 ${np}，跑不了`, { bold: 1, c: ok ? 'green' : 'red', bg: false, fs: 14 }); });
          g.text(5, 1.1, s.e === 'sys' ? '用的是系统自带的那一套，项目 B 没法跑' : `当前终端用的是${ENV[s.e][2]}`, { bold: 1, fs: 16, c: 'orange' });
        }
      },
      {
        sec: 'C 容器', title: 'Docker 镜像：一层层叠起来',
        g: { q: 'Dockerfile 里，先把全部代码拷进去，再装依赖。你只改了一行控制代码，重新构建时会怎样？', o: ['只重新编译代码，依赖不动', '依赖也要重装一遍', '整个镜像从零开始'], a: 1, why: '每条指令是一层，某一层变了，它后面的所有层都作废。代码拷贝排在装依赖前面，改代码就连累了装依赖。' },
        why: ['上一步只隔离了 Python 包，下面三层还是各台电脑各样。', '容器把系统库、ROS、依赖一起打包，换台机器起点完全相同。', '日常：整间厨房装进集装箱搬走，不用在新地方重新配齐｜工业现场：一个机队 50 台车，跑同一个镜像'],
        q: '系统库和 ROS 本身，怎么也固定住？',
        body: '<b>镜像</b>由 Dockerfile 逐行构建，每行生成一层，并<b>缓存</b>。重建时从上往下比：某一层的输入变了，这层和<b>它下面的全部</b>都要重做。<br>所以排序原则是：<b>变得少的放前面，变得多的放后面</b>。先只拷 <code>requirements.txt</code> 并装依赖，最后才拷代码。切换两种写法和"改了什么"，比较重建时间。',
        bodyS: '穿衣服：先内衣，再毛衣，最后外套。<b>想换外套</b>，脱一件就行；想换内衣，得全脱。所以常换的要穿在最外面。<br>把代码放在依赖前面，等于把外套穿在毛衣里面：每改一行代码，毛衣也得脱一次。画面里亮起来的就是要重新穿的。',
        one: '少变的在前，多变的在后；一层变，后面全重做。', next: '镜像做好了。容器跟外面的机器人怎么说话？',
        ex: { q: '装系统包 120 秒，装依赖 90 秒，编译 60 秒（拷贝忽略）。一天改 20 次代码。两种写法各花多久？', s: ['依赖在前：每次只重编译，\\(20\\times60=1200\\) 秒 = 20 分钟', '代码在前：每次重装依赖加编译，\\(20\\times150=3000\\) 秒 = 50 分钟'], a: '20 分钟对 50 分钟，每天差半小时' },
        note: '各步耗时是设定的数字。Ubuntu 24.04 起，系统自带的 pip 默认不让直接往系统里装包，容器里可加 <code>--break-system-packages</code>，主机上请用虚拟环境。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'o', label: '写法', opts: [['bad', '先拷全部代码'], ['good', '先装依赖']], val: 'bad' }, { type: 'chips', k: 'c', label: '改了什么', opts: [['src', '一行代码'], ['req', '依赖清单'], ['apt', '系统包']], val: 'src' }],
        draw(g, s, t) {
          const D = DOCK[s.o], hit = d => d[2] === s.c || (s.o === 'bad' && s.c === 'req' && d[2] === 'src'), i0 = D.findIndex(hit), tot = LA.sum(D.slice(i0).map(d => d[1])), T = s.locked ? 0 : Math.max(0, (t % 7) - .8) * 55; let acc = 0;
          g.text(.3, 7.6, 'Dockerfile（从上往下执行）', { align: 'left', bold: 1, c: 'mut' }); g.text(9.75, 7.6, '这一层', { align: 'right', bold: 1, c: 'mut' });
          D.forEach(([l, d], i) => { const y = 6.75 - i * .92, re = i >= i0 && !s.locked, p = re ? clamp((T - acc) / Math.max(d, 1), 0, 1) : 0; g.rect(.3, y - .38, 7.2, .76, { fill: 'panel', c: re ? 'orange' : 'green', w: re ? 3 : 1.5, r: 9 }); if (re && p > .01) g.rect(.3, y - .38, 7.2 * p, .76, { fill: 'orange', fa: .3, c: null, r: 9 }); g.text(.5, y, l, { align: 'left', mono: 1, fs: 14, bg: false, max: 6.8 * g.ux }); g.text(9.75, y, s.locked ? '' : re ? (d > 1 ? `重做 ${d} 秒` : '重做') : '用缓存', { align: 'right', bold: 1, fs: 14, c: re ? 'orange' : 'green' }); if (re) acc += d; if (i === i0 && !s.locked) g.text(8.05, y + .46, '从这里开始作废', { fs: 12, c: 'red', bold: 1 }); });
          if (!s.locked) g.text(5, .75, `重建共 ${tot} 秒`, { bold: 1, fs: 24, c: tot > 200 ? 'red' : tot > 100 ? 'orange' : 'green' });
        }
      },
      {
        sec: 'C 容器', title: '容器是隔离的，要自己开窗',
        q: '容器跟外面的机器人怎么说话？',
        body: '容器默认有自己的网络、文件和设备视野，什么都看不到。要用什么，就在 <code>docker run</code> 时开哪扇窗：<ul><li><code>--net=host</code>：共用主机网络，和主机、机器人上的 ROS 节点互相发现</li><li><code>-v ~/ws:/ws</code>：把主机目录挂进去，容器删了代码还在</li><li><code>--device /dev/ttyUSB0</code>：让容器看到 USB 串口上的激光雷达</li></ul>开关三扇窗，看三项测试哪几项通过。',
        bodyS: '容器像一间没窗的样板间：里面配齐了，但<b>听不见外面说话，写的字条带不出来，也够不到门口的雷达</b>。<br>每个参数开一扇窗：一扇通声音（网络），一扇能递东西（文件夹），一扇能伸手摸到雷达（设备）。不需要的别开，窗越多，隔离越差。',
        one: '网络、文件、设备，用哪样就显式开哪样。', next: '环境固定了，谁来天天检查它没被改坏？',
        mis: '能看到话题就算通了——有些中间件在"同一台主机"时会改走共享内存，容器和主机的共享内存是分开的，于是列得出话题却收不到数据。常见对策是再加 <code>--ipc=host</code>，或改中间件设置。',
        note: '<code>--net=host</code> 的行为以 Linux 主机为准。Windows、macOS 上的 Docker 跑在虚拟机里，与局域网里的机器人互相发现要另外配置。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'net', label: '网络', opts: [[0, '默认'], [1, '--net=host']], val: 1 }, { type: 'chips', k: 'vol', label: '文件', opts: [[0, '不挂载'], [1, '-v ~/ws:/ws']], val: 0 }, { type: 'chips', k: 'dev', label: '设备', opts: [[0, '不给'], [1, '--device']], val: 0 }],
        draw(g, s, t) {
          g.rect(.25, 1.9, 9.5, 5.2, { c: 'blue', w: 2.5, r: 18, fill: 'blue', fa: .05 }); g.text(.55, 6.75, '主机', { align: 'left', bold: 1, c: 'blue', fs: 16 }); g.rect(4.9, 2.2, 4.5, 4.4, { fill: 'panel', c: 'orange', w: 3.5, r: 16 }); g.text(7.15, 6.2, '容器：你的 ROS 2 程序', { bold: 1, c: 'orange', bg: false, fs: 15 });
          const R = [['net', '机器人上的节点', '订阅 /odom', 5.35, '收到里程计'], ['vol', '~/ws 里的代码', '写入 /ws', 4.05, '删掉容器后代码还在'], ['dev', '激光雷达 ttyUSB0', '读串口', 2.75, '读到激光数据']]; R.forEach(([k, a, b, y]) => { const on = s[k]; g.box(1.9, y, 2.7, .82, a, { fs: 14, c: 'blue' }); g.box(7.6, y, 2.9, .82, b, { fs: 14, c: on ? 'green' : 'line' }); g.line(3.3, y, 4.9, y, { c: on ? 'green' : 'line', w: 4 }); if (on) { g.arrow(4.9, y, 6.1, y, { c: 'green', w: 4 }); range(3).forEach(i => { const u = (t * .7 + i / 3) % 1, v = k === 'vol' ? 1 - u : u; g.dot(3.3 + 2.8 * v, y, { r: 5, c: 'green' }); }); } else g.cross(4.9, y, { c: 'red', r: 9, w: 4 }); });
          R.forEach(([k, , , , n], i) => { const ok = s[k]; g.text(1.75 + i * 3.3, 1.35, `${ok ? '✓' : '✗'} ${n}`, { bold: 1, fs: 14.5, c: ok ? 'green' : 'red' }); }); g.text(5, .55, `docker run --rm -it${s.net ? ' --net=host' : ''}${s.vol ? ' -v ~/ws:/ws' : ''}${s.dev ? ' --device /dev/ttyUSB0' : ''} my_robot`, { mono: 1, fs: 13.5, bold: 1, tag: true, max: 9.2 * g.ux }); g.text(5, 7.55, '--rm：退出后删除容器', { c: 'mut', fs: 13 });
        }
      },
      {
        sec: 'D 自动检查', title: '持续集成：快的、爱坏的先跑',
        why: ['上一步环境能搬走了，但没人每天手动检查。', '每次推送，服务器在干净环境里自动跑一遍，几分钟给结论。', '日常：拼写检查在你打字时就画红线｜工业现场：没有通过流水线的改动进不了主线'],
        q: '谁来天天检查它没被改坏？',
        body: '<b>持续集成</b>（CI）是一条流水线：推送代码 → 依次跑几道检查 → 哪道失败就<b>立刻停</b>并通知你。第 \\(i\\) 道耗时 \\(t_i\\)、失败概率 \\(p_i\\)，平均要等\\[E=t_1+(1-p_1)t_2+(1-p_1)(1-p_2)t_3+\\cdots\\]顺序不影响能不能发现问题，但影响<b>多快</b>发现。互不依赖时，按 \\(t_i/p_i\\) 从小到大排最省：又快又容易失败的在前。切换顺序比较。',
        bodyS: '体检先做什么？量体温一分钟就出结果，核磁要等一小时。发烧的人<b>量完体温就可以先回去治了</b>，没必要排队做完核磁才知道。<br>画面里每个色块是一项检查，越长越慢。看两种排法：红叉出现得越早，你等得越短。按"再推一次"多试几回。',
        one: '先跑又快又容易失败的检查，平均等待最短。', next: '环境和代码都管住了，参数该放哪？',
        ex: { q: '格式检查 20 秒、失败率 20%；单元测试 60 秒、25%；构建镜像 180 秒、10%；仿真 600 秒、15%。按这个顺序，平均等多久？反过来呢？', s: ['顺序：\\(20+0.8\\times60+0.8\\times0.75\\times180+0.8\\times0.75\\times0.9\\times600\\)', '\\(=20+48+108+324=500\\) 秒', '倒序：\\(600+0.85\\times180+0.85\\times0.9\\times60+0.85\\times0.9\\times0.75\\times20\\)', '\\(=600+153+45.9+11.5\\approx810\\) 秒'], a: '约 8.3 分钟对 13.5 分钟' },
        note: '假设各项检查互不依赖、失败相互独立。实际中有的检查要先编译才能跑，那就先满足依赖。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'button', label: '再推一次代码', on: s => { s.n++; s.t0 = s.t; } }],
        init(s) { s.n = 1; s.t0 = 0; },
        draw(g, s, t) {
          const r = rng(77 + s.n * 13), F = {}; Object.keys(CI).forEach(k => { F[k] = r() < CI[k][2]; }); const T = (t - s.t0) * 190, W = 8.9, sc = W / 860; let any = Object.values(F).some(x => x);
          [['fast', '快的、爱坏的在前', 5.2], ['slow', '慢的在前', 2.55]].forEach(([o, n, y]) => { g.text(.5, y + 1.32, n, { align: 'left', bold: 1, fs: 16 }); g.text(9.5, y + 1.32, `平均等 ${fmt(expT(ORD[o]) / 60, 1)} 分钟`, { align: 'right', bold: 1, fs: 15, c: o === 'fast' ? 'green' : 'red' }); let x = 0, stop = false, end = null; ORD[o].forEach(k => { const [nm, d, , c] = CI[k], p = stop ? 0 : clamp((T - x) / d, 0, 1), w = d * sc; g.rect(.5 + x * sc, y, w, .85, { fill: stop ? 'panel' : c, fa: stop ? .5 : .16, c: stop ? 'line' : c, w: 1.5, r: 5 }); if (p > .01) g.rect(.5 + x * sc, y, w * p, .85, { fill: F[k] && p >= 1 ? 'red' : c, fa: .7, c: null, r: 5 }); if (!g.narrow) g.text(.5 + (x + d / 2) * sc, y, d > 150 ? nm : nm.slice(0, 2), { fs: 12.5, dy: 14, c: stop ? 'mut' : c, bold: 1 }); if (F[k] && !stop) { stop = true; if (p >= 1) { g.cross(.5 + (x + d) * sc, y + .42, { c: 'red', r: 10, w: 5 }); end = x + d; } } x += d; }); if (!stop && T >= x) end = x; if (end != null) g.text(.5, y - .62, any ? `${fmt(end / 60, 1)} 分钟后报错，通知你` : `${fmt(end / 60, 1)} 分钟后全部通过，可以合并`, { align: 'left', bold: 1, fs: 14, c: any ? 'red' : 'green' }); });
          if (g.narrow) ORD.fast.forEach((k, i) => g.text(1.25 + i * 2.5, 7.6, '■ ' + CI[k][0], { fs: 12.5, bold: 1, c: CI[k][3] })); /* 小屏：短条下面放不下名字，改用图例 */
          g.text(5, .7, `第 ${s.n} 次推送：` + (any ? '这次代码里有问题：' + Object.keys(F).filter(k => F[k]).map(k => CI[k][0]).join('、') + '会失败' : '这次代码没问题'), { fs: 14, c: 'mut', max: 9.8 * g.ux });
        }
      },
      {
        sec: 'E 可重放', title: '配置不进代码：一层盖一层',
        q: '参数该放在哪里？',
        body: '写死在代码里的数字叫<b>魔法数字</b>：换一台车就要改代码、重新审查。把它们放进配置文件，并分层：<ol><li><code>default.yaml</code>：所有车通用</li><li><code>r1.yaml</code>：只写这台车<b>不同</b>的几项</li><li>命令行：这一次临时改的</li></ol><b>后面的盖住前面的</b>，没写的沿用下层。ROS 2 里写作 <code>--ros-args --params-file default.yaml --params-file r1.yaml -p max_speed:=0.2</code>。切换看最终值从哪一层来。',
        bodyS: '全家的默认口味是微辣；弟弟那碗贴了张纸条"不要辣"；今天他嗓子疼，又口头加了句"也别放葱"。<b>最后说的话最管用</b>，没提到的还按老规矩。<br>画面里三张透明纸叠在一起，从上往下看，第一个有字的格子就是最终值。颜色告诉你它来自哪张纸。',
        one: '默认 < 单机 < 命令行，后者覆盖前者。', next: '参数一样、代码一样，两次结果还是不同，为什么？',
        ex: { q: '默认：<code>max_speed 0.5、kp 1.2、camera on</code>。r2.yaml：<code>kp 0.9</code>。命令行：<code>max_speed:=0.3</code>。最终值？', s: ['max_speed：命令行写了，0.3', 'kp：命令行没写，r2.yaml 写了，0.9', 'camera：都没写，用默认 on'], a: 'max_speed 0.3，kp 0.9，camera on' },
        mis: '给每台车复制一份完整配置再改——以后默认值更新了，十份拷贝没人记得同步。只写差异。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'r', label: '哪台车', opts: [[0, '不指定'], ['r1', 'r1（旧电机）'], ['r2', 'r2（新相机）']], val: 'r1' }, { type: 'chips', k: 'c', label: '命令行', opts: [[0, '不加'], [1, 'max_speed:=0.2']], val: 0 }],
        draw(g, s, t) {
          const K = ['max_speed', 'kp', 'camera', 'rate_hz'], D = { max_speed: '0.5', kp: '1.2', camera: 'cam_a', rate_hz: '20' }, M = { r1: { max_speed: '0.35', kp: '0.9' }, r2: { camera: 'cam_b' } }, LY = [['命令行', 'red', s.c ? { max_speed: '0.2' } : {}], [s.r ? s.r + '.yaml' : '（没有单机文件）', 'orange', s.r ? M[s.r] : {}], ['default.yaml', 'blue', D]];
          K.forEach((k, j) => g.text(3.6 + j * 1.75, 7.45, k, { mono: 1, bold: 1, fs: 14 })); LY.forEach(([n, c, o], i) => { const y = 6.35 - i * 1.35; g.rect(.2, y - .5, 9.6, 1, { fill: c, fa: .07, c, w: 1.5, r: 12 }); g.text(.4, y, n, { align: 'left', bold: 1, c, fs: 14, bg: false, max: 2.2 * g.ux }); K.forEach((k, j) => { if (o[k]) g.box(3.6 + j * 1.75, y, 1.45, .62, o[k], { fs: 15, c, w: 2 }); }); });
          const b = seg(t, .3, 1.5); g.rect(.2, 1.15, 9.6, 1.2, { fill: 'panel', c: 'green', w: 3, r: 12 }); g.text(.4, 1.75, '最终值', { align: 'left', bold: 1, c: 'green', fs: 16, bg: false }); K.forEach((k, j) => { const i = LY.findIndex(l => l[2][k]), c = LY[i][1], x = 3.6 + j * 1.75, y0 = 6.35 - i * 1.35 - .35; g.arrow(x, y0, x, y0 + (2.2 - y0) * b, { c, w: 3 }); if (b > .9) g.box(x, 1.75, 1.45, .7, LY[i][2][k], { fs: 17, c, w: 3, tc: c }); }); g.text(5, .55, '颜色 = 最终值来自哪一层', { c: 'mut', fs: 13 });
        }
      },
      {
        sec: 'E 可重放', title: '随机种子是什么',
        g: { q: '本页的小实验用随机搜索调参：随机试 40 组，记下最低误差。代码和设置都不改，只换随机种子，跑 20 次。最差那次的误差是最好那次的几倍？', o: ['约 1.1 倍', '约 2 倍', '约 10 倍'], a: 1, why: '在这个小实验里，20 次的最终误差从 0.16 到 0.37，差约 2.3 倍，代码一个字没改。随机数由种子决定起点：换种子就换一批尝试，运气成分很大；用回同一个种子，整串数和结果完全重现。' },
        q: '参数一样、代码一样，两次结果还是不同，为什么？',
        body: '训练网络、随机搜索、仿真噪声都用随机数。<b>随机种子</b>固定了随机序列的起点，所以同种子 = 同结果。画面里真的在跑一个"随机搜索调参"：每次随机试一组（4 个）参数，记录到目前为止最低的误差。图里灰线是 20 个种子，橙线是你选的那一个。<br>固定种子是为了<b>重放和排错</b>。做结论则相反：要<b>换多个种子</b>各跑一遍，报告平均和波动，否则你只是挑到了一次好运气。点按钮可以只看一个种子，或把同一个种子再跑一次。',
        bodyS: '洗牌机按下按钮洗出的牌看似随机，其实只要<b>起始位置一样，洗出来的顺序一模一样</b>。想让朋友重演你的那一局，把起始位置告诉他就行。<br>可你要证明"我牌技好"，只给看一局不算数，得多打几局。画面里叠起来的灰线，就是同样的方法在不同牌局里的表现。',
        one: '重放用同一个种子；下结论用多个种子。', next: '那一次实验到底要记下哪些东西？',
        mis: '固定了种子就一定逐位相同——多线程和 GPU 计算的先后顺序可能不同，仍会有微小差异。种子是必要条件，还要看所用库的说明。',
        scene: '2d', view: { x: [-5, 41], y: [-.17, 1.32], free: true },
        knobs: [{ k: 'sd', label: '随机种子', min: 1, max: 30, step: 1, val: 7 }, { type: 'chips', k: 'm', label: '叠加', opts: [[0, '只看这一个'], [1, '再跑一次同种子'], [2, '叠加 20 个种子']], val: 2 }],
        draw(g, s, t) {
          const n = Math.max(2, Math.min(40, Math.floor(t * 14))), P = q => q.slice(0, n).map((y, i) => [i, Math.min(y, 1.25)]), C = search(s.sd); g.axes({ at: [0, 0], xt: [0, 10, 20, 30, 40], yt: [.2, .5, 1], yl: '目前最低误差' }); g.text(20, -.135, '试过的参数组数', { c: 'mut', fs: 13 });
          if (s.m === 2 && !s.locked) { const A = range(20, i => search(100 + i)); A.forEach(q => g.path(P(q), { c: 'gray', w: 1.2, a: .5 })); const f = A.map(q => q[39]); g.text(39, .92, `20 个种子的最终误差\n平均 ${fmt(LA.mean(f), 3)}\n最好 ${fmt(Math.min(...f), 3)}　最差 ${fmt(Math.max(...f), 3)}`, { align: 'right', fs: 14, c: 'mut', bold: 1 }); }
          g.path(P(C), { c: 'orange', w: 4 }); if (s.m === 1 && !s.locked) { g.path(P(search(s.sd)), { c: 'blue', w: 2.5, dash: [4, 9] }); g.text(39, .92, '蓝虚线压在橙线上：完全重合', { align: 'right', bold: 1, c: 'blue', fs: 15 }); } g.text(39, 1.18, `种子 ${s.sd}：最终 ${fmt(C[39], 3)}`, { align: 'right', bold: 1, fs: 17, c: 'orange' });
        }
      },
      {
        sec: 'E 可重放', title: '实验记录：少记一项，就多一堆可能',
        q: '一次实验到底要记下哪些东西？',
        body: '一条能重放的记录至少有五项：<b>代码提交号</b>、<b>配置文件</b>、<b>环境</b>（镜像标签或锁文件）、<b>数据版本</b>、<b>随机种子</b>，再加上命令和结果。<br>少记一项，三周后就要猜。每项有几个候选，要排查的组合数就是<b>相乘</b>。点画面里的格子把它抹掉，看下面的数字怎么涨。<br><code>git rev-parse HEAD</code> 给出提交号（<code>HEAD</code> 指当前所在的提交）；跑之前先用 <code>git status</code> 确认没有未提交的改动，否则提交号对不上实际代码。让程序自动写记录，别靠手抄。',
        bodyS: '好吃的菜没记下用了哪种酱、几成火、哪天买的肉。三周后客人点名要，你只能<b>一种种组合去试</b>：3 种酱、4 种火候、5 批肉，就是 60 锅。<br>画面里五个格子是五项记录。抹掉一格，要试的锅数就乘一次。全抹掉，看看是多少。',
        one: '提交号、配置、环境、数据、种子，五项齐全才能重放。', next: '工具和环境都齐了。下一章：让几个程序互相说话，ROS 2。',
        drag: '点一项把它抹掉或补回来',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { s.o = [0, 1, 0, 0, 0]; },
        tap(g, s, [x, y]) { const i = Math.floor((7.35 - y) / 1.02); if (x > .3 && x < 9.7 && i >= 0 && i < 5) s.o[i] = !s.o[i]; },
        draw(g, s) {
          const F = [['代码提交号', 'a1b2c3', 12, '那几周的 12 次提交'], ['配置文件', 'r1.yaml @ a1b2c3', 5, '改过 5 版'], ['环境', 'my_robot:0.4', 3, '3 个镜像'], ['数据 / 地图', 'corridor_v3', 4, '4 版地图'], ['随机种子', '7', 10, '通常用 1 到 10']]; let N = 1;
          F.forEach(([n, v, k, why], i) => { const y = 7.35 - i * 1.02 - .45, off = s.o[i]; if (off) N *= k; g.rect(.3, y - .42, 9.4, .86, { fill: off ? 'red' : 'panel', fa: off ? .1 : 1, c: off ? 'red' : 'green', w: off ? 2.5 : 1.5, r: 10 }); g.text(.6, y, n, { align: 'left', bold: 1, fs: 15, bg: false }); g.text(3.4, y, off ? '？ 没记' : v, { align: 'left', mono: 1, fs: 15, c: off ? 'red' : 'green', bg: false }); g.text(9.4, y, off ? `× ${k}（${why}）` : '已记录', { align: 'right', fs: 13.5, c: off ? 'red' : 'mut', bg: false, bold: off }); });
          g.text(5, 1.55, N === 1 ? '可以直接重放' : `要试 ${N} 种组合`, { bold: 1, fs: 26, c: N === 1 ? 'green' : 'red' }); g.text(5, .75, N > 1 ? `每次 10 分钟，共 ${N < 6 ? N * 10 + ' 分钟' : fmt(N / 6, N % 6 ? 1 : 0) + ' 小时'}` : 'run_042.json：由程序自动写入', { fs: 14, c: 'mut' });
        }
      }
    ],
    quiz: [
      { q: '两台电脑结果不同，但都没有报错。最应该先查什么？', o: ['两台电脑是否都装了 Docker', '操作系统的语言是否一样', '两台电脑内存和显卡是否相同', '配置、数据版本和提交号'], a: 3, e: '没报错说明依赖大体装对了，"能跑但结果变了"通常来自代码版本、配置或数据的差异。' },
      { q: '包 A 要 <code>x&gt;=2.0,&lt;3.0</code>，包 B 要 <code>x&gt;=1.5,&lt;2.5</code>。x 有 1.8、2.1、2.4、2.7 几个版本。装哪个？', o: ['2.4', '2.7', '1.8', '没有可用版本'], a: 0, e: '交集是 2.0 到 2.5 之间，可选 2.1 和 2.4，取较新的 2.4。' },
      { q: '虚拟环境（venv）<b>不能</b>隔离下面哪一项？', o: ['项目依赖的 numpy 的版本号', '系统装的 OpenCV C++ 库', '项目画图用的 matplotlib', '只给本项目装的小工具包'], a: 1, e: 'venv 只管 Python 包。系统库、ROS 2 本身要用容器这类更外层的隔离。' },
      { q: 'Dockerfile 里哪种顺序在"频繁改代码"时重建最快？', o: ['拷代码 → 装系统包 → 装依赖', '拷代码 → 装依赖 → 装系统包', '装系统包 → 装依赖 → 拷代码', '装依赖 → 拷代码 → 装系统包'], a: 2, e: '代码变得最多，放最后，前面的层都能用缓存。装依赖前只拷依赖清单。' },
      { q: '两道互不依赖的检查：甲 10 分钟、失败率 50%；乙 1 分钟、失败率 10%。先跑哪个平均等得短？', o: ['甲先，它失败的概率高得多', '乙先，它查出错更省时间', '两种顺序平均等得一样久', '顺序无所谓，取决于改动'], a: 1, e: '比较 t/p：乙 \\(1/0.1=10\\)，甲 \\(10/0.5=20\\)，小的在前。甲先：\\(10+0.5\\times1=10.5\\) 分钟；乙先：\\(1+0.9\\times10=10\\) 分钟。差得不多，算了才知道。' },
      { q: '论文里写"我们的方法误差 0.21，种子 42"。最合理的质疑是？', o: ['种子 42 是不是一个质数？', '公开种子会不会被别人抄走？', '换别的种子还这么低吗？', '固定种子是否就不能算数？'], a: 2, e: '给出种子方便重放，这很好。但只有一个种子，无法判断是方法好还是运气好。' }
    ],
    drills: [
      { q: '三道检查互不依赖：A 30 秒、失败率 10%；B 120 秒、30%；C 600 秒、20%。① 用 \\(t/p\\) 规则排序。② 算出最优顺序的平均等待时间。③ C → B → A 的平均等待是多少？', en: 'Three checks are independent of each other: A takes 30 s with failure probability 10%; B takes 120 s with 30%; C takes 600 s with 20%. (a) Order them using the \\(t/p\\) rule. (b) Compute the average waiting time of the optimal order. (c) What is the average waiting time for C → B → A?', s: ['\\(t/p\\)：A \\(30/0.1=300\\)，B \\(120/0.3=400\\)，C \\(600/0.2=3000\\)，顺序 A→B→C', '\\(30+0.9\\times120+0.9\\times0.7\\times600=30+108+378=516\\) 秒', '\\(600+0.8\\times120+0.8\\times0.7\\times30=600+96+16.8=712.8\\) 秒'], a: 'A→B→C，516 秒；倒过来要 712.8 秒' },
      { q: '队友发来消息："我的程序在容器里跑，<code>ros2 topic list</code> 看不到机器人的话题；而且昨天在容器里写的代码今天全没了。启动命令是 <code>docker run --rm -it my_robot</code>。"找出两个原因并给出修改后的命令。', en: 'A teammate writes: "My program runs in a container, and <code>ros2 topic list</code> does not show the robot\'s topics; also, the code I wrote inside the container yesterday is all gone today. The start command is <code>docker run --rm -it my_robot</code>." Find the two causes and give the corrected command.', s: ['看不到话题：默认网络下容器有自己的一张网，发现不了主机和机器人上的节点，加 <code>--net=host</code>（Linux 主机）', '代码丢失：文件写在容器自己的层里，<code>--rm</code> 退出即删。把主机目录挂进去：<code>-v ~/ws:/ws</code>，并在 <code>/ws</code> 里工作', '顺带提醒：代码要提交并推送到远端，挂载不等于备份'], a: '<code>docker run --rm -it --net=host -v ~/ws:/ws my_robot</code>' },
      { q: '你接手一个旧项目，只有代码仓库和一句"成功率 85%"。请列出要向原作者索取的信息，并说明缺了每一项会怎样。', en: 'You take over an old project with only the code repository and the statement "success rate 85%". List the information you would request from the original author, and explain what happens if each item is missing.', s: ['提交号：不知道 85% 对应哪一版代码', '配置：同样的代码，增益和限速不同，结果不同', '环境：Dockerfile、镜像标签或锁文件；缺了连编译都可能过不去', '数据与场地：哪张地图、哪些起点终点、几次试验', '种子与原始结果：没有逐次记录就无法核对 85% 是 17/20 还是 6/7'], a: '提交号、配置、环境、数据与场地、种子、逐次的原始记录。先争取重放出 85%，再开始改进' }
    ],
    summary: [
      { t: '七层因素', d: '系统、ROS、库、包、代码、配置、数据；最怕能跑但结果变了' },
      { t: '版本与锁文件', d: '装包是求交集；锁文件把具体版本钉死' },
      { t: '虚拟环境', d: '只隔离 Python 包；激活就是把目录插到 PATH 最前' },
      { t: 'Docker', d: '少变的层在前；网络、文件、设备要显式打开' },
      { t: '持续集成', d: '快而爱坏的先跑', f: 'E=t_1+(1-p_1)t_2+\\cdots' },
      { t: '能重放的记录', d: '提交号 + 配置 + 环境 + 数据 + 种子；结论要多个种子' }
    ],
    read: [
      { b: 'somm', s: '第 25 章 Configuration management', t: '版本管理、系统构建和发布是怎么规范的' },
      { b: 'ros2', s: 'Tutorials → Intermediate → Managing Dependencies with rosdep', t: '照着装一次 ROS 2 包的系统依赖' }
    ]
  });
})();
