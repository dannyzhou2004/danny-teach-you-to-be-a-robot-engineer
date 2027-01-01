/* IN2106 第 5 章：ROS 2（上）——节点、话题、消息、执行器、队列、QoS、服务、动作、launch 与参数 */
(function () {
  const { seg, clamp, fmt, range, rng } = LA, PI = Math.PI, L = window.LIB_in2106;
  /* 单线程执行器排程：定时器每 50 ms 一次、耗时 5 ms；图像每 100 ms 一帧、耗时 C ms。定时器优先，非抢占 */
  function sched(C, multi) {
    const A = [], B = [], END = 1000; let nt = 0, pend = null, ni = 0, now = 0, drop = 0;
    if (multi) { for (let k = 0; k * 50 < END; k++) A.push([k * 50, 5, k * 50]); let f = 0; for (let k = 0; k * 100 < END; k++) { if (f > k * 100) { drop++; continue; } B.push([k * 100, C]); f = k * 100 + C; } return { A, B, drop }; }
    while (now < END) { while (ni * 100 <= now) { if (pend != null) drop++; pend = ni * 100; ni++; } if (nt <= now) { A.push([now, 5, nt]); now += 5; nt = (Math.floor((now - 5) / 50) + 1) * 50; } else if (pend != null) { B.push([now, C]); pend = null; now += C; } else now = Math.min(nt, ni * 100); }
    return { A, B, drop };
  }
  /* 队列仿真：发布 f Hz，处理每条 c 秒，只留最新 N 条。返回处理开始时数据的年龄 */
  const QOS = { be: '尽力而为', re: '可靠' }, DUR = { vo: '不留旧消息', tl: '给晚到的补发' };

  RCI.chapter(5, {
    title: 'ROS 2（上）：节点与通信', en: 'ROS 2 Nodes and Communication',
    intro: { need: '第 3 章的进程、环境变量；第 4 章的配置文件。能看懂十几行 Python 就够。', goals: ['画出一台小车的节点和话题图，说明为什么要拆', '算出给定线速度、角速度时小车的转弯半径', '说清回调由谁调用、慢回调有什么影响', '算出取到的数据有多旧，选对 QoS', '为一件事选对通信方式：话题、服务还是动作', '看懂 launch 文件，并在运行时改参数'] },
    steps: [
      {
        sec: 'A 节点', title: '为什么要拆成一个个小程序',
        g: { q: '相机驱动偶尔会崩溃。把相机、定位、控制全写在一个大程序里，相机崩了会怎样？', o: ['只有图像没了，其余照常', '整个程序退出，控制也没了', '系统会自动重启相机部分'], a: 1, why: '同一个进程里，一处崩溃会带走全部。拆成多个进程，操作系统把它们隔开，只死一个。' },
        why: ['前四章备好了工具，现在要写真正的机器人软件。', '拆开以后，每人写一块、单独测试、单独重启。', '日常：餐厅里点单、做菜、收银各有专人｜工业现场：自动驾驶软件由上百个独立模块组成'],
        q: '一台机器人的软件，为什么不写成一个大程序？',
        body: 'ROS 2 把系统拆成许多<b>节点</b>（node），每个节点只管一件事：读相机、读激光、算位置、算控制。节点通常是独立的<b>进程</b>，靠<b>中间件</b>互相传消息，可以分布在不同电脑上。<br>好处有三：隔离故障、并行开发、替换方便（仿真相机换成真相机，别的节点不用改）。切换两种结构，再按"相机崩溃"。',
        bodyS: '一家小店，老板一个人收银、炒菜、送餐。他一感冒，<b>整家店关门</b>。换成三个人各管一摊，收银员请假，厨房还能继续。<br>画面里每个盒子是一个人。切到"多个节点"，再让相机崩掉，看下面的小车还走不走。',
        one: '一个节点只做一件事，崩一个不连累全部。', next: '拆开之后，它们怎么互相递东西？',
        note: 'ROS 2 也允许把几个节点装进同一个进程（组件，component）来省掉数据拷贝，那时就失去了进程隔离。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'm', label: '结构', opts: [['one', '一个大程序'], ['many', '多个节点']], val: 'many' }, L.cmds('cmd', '操作', [['相机崩溃', s => { s.dead = 1; s.man = 1; }], ['重启相机', s => { s.dead = 0; s.man = 1; }]])],
        init(s) { s.dead = 0; s.x = .8; },
        draw(g, s, t, dt) {
          if (!s.man && t > 2.5) s.dead = 1; const one = s.m === 'one', all = one && s.dead; L.tick(s, dt, .02, h => { s.x += (all ? 0 : s.dead ? .55 : 1.1) * h; if (s.x > 9.4) s.x = .6; });
          const N = { cam: ['相机', 1.6, 6.4], scan: ['激光', 1.6, 3.9], loc: ['定位', 4.6, 5.15], ctl: ['控制', 7.2, 5.15], base: ['底盘', 9.05, 3.5] }, E = [['cam', 'loc'], ['scan', 'loc'], ['loc', 'ctl'], ['ctl', 'base']]; if (one) { g.rect(.4, 2.95, 9.4, 4.35, { fill: all ? 'red' : 'orange', fa: .1, c: all ? 'red' : 'orange', w: 3, r: 18 }); g.text(5, 6.9, all ? '进程已退出' : '一个进程', { bold: 1, fs: 16, c: all ? 'red' : 'orange' }); }
          E.forEach(([a, b], i) => { const [, x1, y1] = N[a], [, x2, y2] = N[b], off = all || (s.dead && a === 'cam'); g.arrow(x1 + .85, y1, x2 - .87, y2, { c: off ? 'line' : 'mut', w: 2.5 }); if (!off) { const u = (t * 1.1 + i * .3) % 1; g.dot(x1 + .85 + (x2 - x1 - 1.72) * u, y1 + (y2 - y1) * u, { r: 5, c: 'green' }); } });
          Object.keys(N).forEach(k => { const [n, x, y] = N[k], off = all || (s.dead && k === 'cam'); g.box(x, y, 1.65, .95, n, { c: off ? 'red' : one ? 'line' : 'blue', w: off ? 3.5 : 2, fs: 16, sub: off ? '停了' : k === 'loc' && s.dead ? '只用激光' : '运行中', sc: off ? 'red' : 'green' }); });
          g.line(.2, 1.15, 9.8, 1.15, { c: 'mut', w: 2 }); L.bot(g, s.x, 1.55, 0, { R: .4, c: all ? 'red' : 'blue' }); g.text(5, .55, all ? '控制没了，车失控或停死' : s.dead ? '只剩激光定位，降速继续走' : '正常行驶', { bold: 1, fs: 16, c: all ? 'red' : s.dead ? 'gold' : 'green' });
        }
      },
      {
        sec: 'A 节点', title: '话题：往广播里喊，谁爱听谁听',
        q: '拆开之后，节点怎么互相递东西？',
        body: '<b>话题</b>（topic）是一条有名字的数据流，例如 <code>/scan</code>。<b>发布者</b>往里放消息，<b>订阅者</b>来一条就触发一次回调。双方<b>互不认识</b>：发布者不知道有几个人在听，多一个订阅者也不用改它的代码。<br>画面真的按设定频率发消息。增减订阅者，看每个接收端各自收到一份。<br>查看命令：<code>ros2 topic list</code>（有哪些话题）、<code>ros2 topic echo /scan</code>（看内容）、<code>ros2 topic hz /scan</code>（量频率）。',
        bodyS: '电台主播对着话筒说话，<b>不知道有几台收音机开着</b>；谁想听，调到那个频道就行。新来一位听众，主播什么都不用改。<br>画面左边是主播，中间是频道，右边是收音机。把频率调高、听众加多，看小圆点怎样一份变成好几份。',
        one: '话题 = 有名字的数据流，发布和订阅互不认识。', next: '消息里到底装了什么？',
        mis: '话题会"存着"数据等人来取——默认情况下，发出去那一刻没在听的就错过了。想补发要设 QoS，后面会讲。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'f', label: '发布频率', min: 1, max: 10, step: 1, val: 3, unit: ' Hz' }, { k: 'n', label: '订阅者数量', min: 0, max: 3, step: 1, val: 2 }],
        init(s) { s.m = []; s.T = 0; s.nx = .3; s.id = 0; s.rx = [[], [], []]; },
        draw(g, s, t, dt) {
          L.tick(s, dt, .01, h => { s.T += h; if (s.T >= s.nx) { s.m.push({ b: s.T, id: ++s.id, n: s.n }); s.nx = s.T + 1 / s.f; } s.m.forEach(q => { if (!q.d && s.T - q.b > 1.1) { q.d = 1; range(q.n).forEach(i => s.rx[i].push(s.T)); } }); s.m = s.m.filter(q => s.T - q.b < 1.3); s.rx = s.rx.map(r => r.filter(x => s.T - x < 3)); });
          const Y = i => 4.2 + (s.n - 1) * 1.05 - i * 2.1; g.box(1.45, 4.2, 2.1, 1.5, '激光驱动', { c: 'blue', w: 3, sub: '发布者', fs: 16 }); g.rect(3.9, 3.75, 2.2, .9, { fill: 'orange', fa: .15, c: 'orange', w: 3, r: 20 }); g.text(5, 4.2, '/scan', { mono: 1, bold: 1, fs: 18, c: 'orange', bg: false }); g.line(2.5, 4.2, 3.9, 4.2, { c: 'line', w: 3 });
          const N = ['定位', '避障', '录包']; range(s.n).forEach(i => { g.line(6.1, 4.2, 7.5, Y(i), { c: 'line', w: 3 }); g.box(8.55, Y(i), 2.1, 1.25, N[i], { c: 'green', w: 3, sub: `实测 ${fmt(s.rx[i].length / Math.min(3, Math.max(.4, s.T - 1.1)), 1)} Hz`, fs: 16 }); });
          s.m.forEach(q => { const u = (s.T - q.b) / 1.1; if (u < .5) g.dot(2.5 + 1.4 * u * 2, 4.2, { r: 7, c: 'orange' }); else range(q.n).forEach(i => { const v = Math.min(1, u * 2 - 1); g.dot(6.1 + 1.4 * v, 4.2 + (Y(i) - 4.2) * v, { r: 7, c: 'orange' }); }); });
          g.text(5, 7.45, `已发布 ${s.id} 条，发布者的代码始终没变`, { bold: 1, fs: 15, c: 'mut' }); g.text(5, .75, s.n ? '每个订阅者各得一份' : '没人听，照样在发', { bold: 1, fs: 16, c: s.n ? 'green' : 'gold' });
        }
      },
      {
        sec: 'B 消息', title: '消息有固定格式：以 Twist 为例',
        why: ['上一步只看到"有东西在传"，双方得对格式有共识。', '类型和单位写死在约定里，相机组和控制组才不会各说各话。', '日常：寄快递必须填那几栏，少一栏就退回｜工业现场：英制公制没对齐，曾让一颗火星探测器损毁'],
        q: '消息里到底装了什么？',
        body: '每个话题只能有一种<b>消息类型</b>。指挥底盘最常用 <code>geometry_msgs/msg/Twist</code>：<code>linear.x</code> 是前进速度 \\(v\\)（m/s），<code>angular.z</code> 是转向角速度 \\(\\omega\\)（rad/s），逆时针为正。<br>差速小车只用这两个数。两个都不为零时走圆弧，半径 \\[r=\\frac{v}{\\omega}\\]拖动两个滑块开车，下面会给出等价的命令。看结构用 <code>ros2 interface show geometry_msgs/msg/Twist</code>。',
        bodyS: '开车只要两样东西：<b>油门踩多深，方向打多少</b>。Twist 就是这么一张只有两栏要填的小条子。<br>拖一拖：只踩油门走直线，只打方向原地转，两样一起就画圈。方向打得越狠，圈越小。往左打是正数。',
        one: 'Twist：linear.x 管前进，angular.z 管转弯，半径 = v / ω。', next: '那我自己怎么写一个发 Twist 的节点？',
        ex: { q: '\\(v=0.5\\) m/s，\\(\\omega=0.25\\) rad/s。转弯半径多大？绕一整圈要多久？', s: ['\\(r=0.5/0.25=2\\) m', '一圈转过 \\(2\\pi\\) 弧度：\\(2\\pi/0.25=25.1\\) s'], a: '半径 2 m，约 25.1 秒一圈' },
        mis: '把角速度填成 90 想转 90 度——单位是弧度每秒，90 rad/s 等于每秒转 14 圈多。',
        note: '约定（REP 103）：x 向前，y 向左，z 向上，长度米，角度弧度。有些较新的底盘驱动要求带时间戳的 <code>TwistStamped</code>，先用 <code>ros2 topic info</code> 查清类型。',
        scene: '2d', view: { x: [-5, 5], y: [-4, 4] },
        knobs: [{ k: 'v', label: '\\(v\\) linear.x', min: -.5, max: 1, step: .05, val: .6, unit: ' m/s' }, { k: 'w', label: '\\(\\omega\\) angular.z', min: -1.5, max: 1.5, step: .05, val: .4, unit: ' rad/s' }],
        init(s) { s.p = [-1, -1.6, 0]; s.tr = []; },
        draw(g, s, t, dt) {
          L.tick(s, dt, .02, h => { s.p = L.drive(s.p, s.v * 1.6, s.w * 1.6, h); if (s.p[0] > 4.8) s.p[0] = -4.8; if (s.p[0] < -4.8) s.p[0] = 4.8; if (s.p[1] > 3.2) s.p[1] = -3; if (s.p[1] < -3) s.p[1] = 3.2; s.tr.push(s.p.slice(0, 2)); if (s.tr.length > 500) s.tr.shift(); });
          g.grid(1); let q = []; s.tr.forEach((p, i) => { if (i && Math.hypot(p[0] - s.tr[i - 1][0], p[1] - s.tr[i - 1][1]) > 1) { g.path(q, { c: 'orange', w: 3, a: .7 }); q = []; } q.push(p); }); g.path(q, { c: 'orange', w: 3, a: .7 });
          const [x, y, a] = s.p; if (Math.abs(s.w) > .04 && Math.abs(s.v) > .02) { const r = s.v / s.w, cx = x - r * Math.sin(a), cy = y + r * Math.cos(a); if (Math.abs(r) < 4) { g.circle(cx, cy, r, { c: 'mut', dash: true, w: 1.2 }); g.line(cx, cy, x, y, { c: 'purple', w: 2 }); g.dot(cx, cy, { r: 4, c: 'purple' }); g.text((cx + x) / 2, (cy + y) / 2, `r = ${fmt(Math.abs(r), 2)} m`, { c: 'purple', bold: 1, dy: -12 }); } }
          L.bot(g, x, y, a, { R: .4 }); if (Math.abs(s.v) > .02) g.arrow(x, y, x + 1.3 * s.v * Math.cos(a) + .45 * Math.sign(s.v) * Math.cos(a), y + 1.3 * s.v * Math.sin(a) + .45 * Math.sign(s.v) * Math.sin(a), { c: 'red', w: 4 }); if (Math.abs(s.w) > .04) g.arc(x, y, .72, a, a + s.w * 1.2, { c: 'blue', w: 4, head: 1 });
          g.text(0, 3.72, `"{linear: {x: ${s.v.toFixed(2)}}, angular: {z: ${s.w.toFixed(2)}}}"`, { mono: 1, fs: 14, bold: 1, tag: true }); g.text(0, -3.65, '方格边长 1 m；开出边界会从对面回来（动画按 1.6 倍速播放）', { c: 'mut', fs: 12.5 });
        },
        info: s => `<code>ros2 topic pub -r 10 /cmd_vel geometry_msgs/msg/Twist "{linear: {x: ${s.v.toFixed(2)}}, angular: {z: ${s.w.toFixed(2)}}}"</code>`
      },
      {
        sec: 'B 消息', title: '写、编译、source、运行：四步各管什么',
        g: { q: '一个 Python 节点，之前用普通的 colcon build 编译过。现在改了 control.py，没重新编译就直接 ros2 run，跑的是哪一版？', o: ['刚刚改完的那个新版', '上次编译出的旧版', '都不跑，提示先编译'], a: 1, why: '普通的 colcon build 把代码复制进 install/，ros2 run 跑的是那份复制件，而且没有任何提示。编译时加 --symlink-install，install/ 改为链接回源码，改已有的 .py 才会直接生效；C++ 无论怎样都要重新编译。' },
        q: '自己怎么写一个节点，并让它跑起来？',
        body: '节点放在<b>包</b>里，包放在工作空间的 <code>src/</code> 下。改完代码要走三步：<ol><li><code>colcon build</code>：编译并安装到 <code>install/</code></li><li><code>source install/setup.bash</code>：让<b>这个终端</b>找得到它</li><li><code>ros2 run 包名 可执行名</code></li></ol>普通的 <code>colcon build</code> 把 .py 复制一份到 <code>install/</code>，改了源码要重新编译。Python 包可以改用 <code>colcon build --symlink-install</code>：<code>install/</code> 链接回源码，改已有的 .py 不用重编译（新增文件或入口仍要编译，已在运行的节点要重启）；C++ 改了就要编译。切换两种编法，再按按钮走流程。',
        bodyS: '面包店：你改了配方（源码），<b>不烤一炉新的</b>（编译），货架上摆的还是昨天的面包。烤好了，还得告诉这个店员货架在哪（source），他才拿得到。<br>画面下面四格是配方、货架、店员、客人吃到的。随便按，看客人吃到的是第几版。',
        one: '改 → build → source → run；漏了 build，跑的常是旧版。', next: '节点写好了，里面的回调是谁在调用？',
        mis: '在新终端里 ros2 run 报 Package not found，就去重装——多半只是忘了 source。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'l', label: '编译方式', opts: [['copy', '普通 build'], ['link', '--symlink-install']], val: 'copy' }, L.cmds('cmd', '操作', [['改源码', s => { s.src++; s.m = ['源码到了 v' + s.src, 'ink']; }], ['colcon build', s => { s.ins = s.src; s.lk = s.l === 'link'; s.m = [s.lk ? 'install/ 现在链接到源码' : 'install/ 复制到 v' + s.ins, 'green']; }], ['source install/setup.bash', s => { if (!s.ins) { s.m = ['install/ 还不存在，先 build', 'red']; return; } s.so = 1; s.m = ['这个终端找得到包了', 'green']; }], ['ros2 run', s => { if (!s.so) { s.run = 0; s.m = ["Package 'line_robot' not found", 'red']; return; } s.run = s.lk ? s.src : s.ins; s.m = s.run < s.src ? [`跑起来了，但跑的是旧的 v${s.run}`, 'gold'] : [`正在运行 v${s.run}，是最新的`, 'green']; }], ['开新终端', s => { s.so = 0; s.run = 0; s.m = ['新终端：还没 source 过', 'ink']; }]])],
        init(s) { s.src = 2; s.ins = 1; s.lk = false; s.so = 1; s.run = 0; s.m = ['编译过 v1；源码刚改成 v2，还没重新编译', 'ink']; },
        draw(g, s) {
          const nw = g.narrow; /* 小屏：长行拆成两行，面板加高 */ L.term(g, .2, 7.8, 5.7, nw ? 4.75 : 4.25, 'src/line_robot/line_robot/control.py', [['class Control(Node):', 'blue'], '  def __init__(self):', "    super().__init__('control')", ...(nw ? ['    self.pub =', '      self.create_publisher(', "        Twist, 'cmd_vel', 10)", '    self.create_timer(', '      0.05, self.step)'] : ["    self.pub = self.create_publisher(", "        Twist, 'cmd_vel', 10)", '    self.create_timer(0.05, self.step)']), ['  def step(self):', 'blue'], `    msg = Twist()      # v${s.src}`, `    msg.linear.x = 0.${s.src % 10}`, '    self.pub.publish(msg)'], { fs: 12.5 });
          const eff = s.lk ? s.src : s.ins, B = [['源码 src/', 'v' + s.src, 'blue'], ['install/', s.locked ? '？' : 'v' + eff + (s.lk ? '（链接）' : ''), s.locked ? 'mut' : eff === s.src ? 'green' : 'gold'], ['这个终端', s.so ? '已 source' : '没 source', s.so ? 'green' : 'red'], ['正在运行', s.run ? 'v' + s.run : '—', !s.run ? 'mut' : s.run < s.src ? 'gold' : 'green']]; B.forEach(([n, v, c], i) => { const x = 1.35 + i * 2.43; g.box(x, 2.35, 2, 1.25, v, { sub: n, c, w: 3, fs: 16, tc: c }); if (i) g.arrow(x - 1.41, 2.35, x - 1.02, 2.35, { c: 'mut', w: 2.5 }); });
          g.rect(6.2, 3.65, 3.6, 4.1, { fill: 'panel', c: 'line', w: 1.5, r: 12 });[['blue', 'create_publisher：', '类型、话题名、队列长度'], ['orange', 'create_timer：', '每 0.05 秒调用一次 step'], ['green', '节点名 control：', 'ros2 node list 里看得到']].forEach(([c, a, b], i) => { const y = 7.05 - i * 1.25; g.text(6.45, y, a, { align: 'left', bold: 1, c, fs: 14, bg: false }); g.text(6.45, y - .42, b, { align: 'left', fs: 13, bg: false, c: 'mut', max: 3.2 * g.ux }); });
          g.text(5, .75, s.m[0], { bold: 1, fs: 18, c: s.m[1] });
        }
      },
      {
        sec: 'C 时间', title: '执行器：是谁在调用回调',
        g: { q: '同一个节点里，控制回调每 50 ms 跑一次，图像回调每次要算 150 ms。默认设置下，控制还能保持 20 Hz 吗？', o: ['能，两个回调各跑各的', '不能，控制只能排队干等', '能，控制会打断图像回调'], a: 1, why: '默认是单线程执行器，一次只跑一个回调，而且不会中途打断。图像算 150 ms，控制就空 150 ms 以上，车上表现为"代码没错，车却一顿一顿"。控制回路超时是抖动和急停的常见原因。' },
        why: ['上一步写的 step 函数，是由"执行器"来调用的。', '看懂它，才知道每个回调什么时候轮得到运行。', '日常：客服中心怎样把来电分给坐席｜工业现场：排查车上问题时，常要量每个回调花了多久'],
        q: '回调函数是谁、在什么时候调用的？',
        body: '<b>执行器</b>（executor）是一个循环：看看哪个回调就绪了，调用它，<b>等它返回</b>，再看下一个。默认单线程，不抢占。<br>画面里绿块是控制回调（应该每 50 ms 一次，耗时 5 ms），紫块是图像回调。拖动图像耗时，看绿块之间的<b>空档</b>。<br>办法：把慢计算挪到单独的节点；或用多线程执行器，并把两个回调放进不同的<b>回调组</b>（callback group）。',
        bodyS: '邮局只有一个窗口。你每五分钟来寄一封信，十秒钟就好；可前面那位在寄五十个包裹，<b>你只能站着等</b>。<br>绿色小块是你，紫色大块是寄包裹的人。把他的时间拖长，看你被耽误多久。切到两个窗口，你又准时了。',
        one: '回调要短；慢活单开节点或换多线程执行器。', next: '回调来不及处理时，新消息去了哪里？',
        ex: { q: '单线程。控制周期 50 ms、耗时 5 ms；图像 10 Hz、耗时 120 ms。控制实际能到多少 Hz？', s: ['每 100 ms 来一帧，要算 120 ms：图像总有活在等', '控制跑完 5 ms，马上被下一帧占住 120 ms，两次控制相隔 \\(5+120=125\\) ms', '\\(1000/125=8\\) 次每秒；错过的触发不会补'], a: '约 8 Hz，不到应有的一半；图像也处理不完，会丢帧' },
        mis: '在回调里 time.sleep(1) 等一等——这 1 秒里整个节点聋了。要等就用定时器。',
        scene: '2d', view: { x: [-130, 1040], y: [0, 8], free: true },
        knobs: [{ k: 'C', label: '图像回调耗时', min: 10, max: 200, step: 5, val: 150, unit: ' ms' }, { type: 'chips', k: 'm', label: '执行器', opts: [[0, '单线程'], [1, '多线程 + 分组']], val: 0 }],
        draw(g, s, t) {
          const R = sched(s.C, s.m), now = s.locked ? 0 : Math.min(1000, (t % 7) * 220), gaps = R.A.slice(1).map((a, i) => a[0] - R.A[i][0]), mx = Math.max(...gaps); s.r = R.A.length; s.mx = mx; s.drop = R.drop;
          range(21).forEach(i => g.line(i * 50, 4.85, i * 50, 6.4, { c: 'line', w: 1 })); g.text(-125, 5.45, '控制', { align: 'left', bold: 1, c: 'green', fs: 15 }); g.text(-125, 3.15, '图像', { align: 'left', bold: 1, c: 'purple', fs: 15 }); g.text(500, 6.85, '细线 = 控制本该触发的时刻（每 50 ms）', { c: 'mut', fs: 13 });
          R.A.forEach(([a, d]) => { if (a < now) g.rect(a, 5, 9, 1, { fill: 'green', c: null, r: 1 }); }); R.B.forEach(([a, d]) => { if (a < now) g.rect(a, 2.7, Math.min(d, now - a, 1000 - a), 1, { fill: 'purple', fa: .65, c: 'purple', w: 1, r: 3 }); });
          const j = gaps.indexOf(mx); if (now > R.A[j + 1][0]) { const a = R.A[j][0], b = R.A[j + 1][0]; g.arrow(a + 9, 4.45, b, 4.45, { c: mx > 60 ? 'red' : 'green', w: 2.5, both: 1 }); g.text((a + b) / 2, 4.45, `空了 ${fmt(mx, 0)} ms`, { c: mx > 60 ? 'red' : 'green', bold: 1, fs: 14, dy: 15 }); }
          g.arrow(0, 2.1, 1020, 2.1, { c: 'mut', w: 1.5 }); [0, 200, 400, 600, 800, 1000].forEach(x => g.text(x, 2.1, x + (x ? '' : ' ms'), { dy: 15, c: 'mut', fs: 12 })); g.line(now, 2.1, now, 6.5, { c: 'orange', w: 2 }); if (!s.locked) g.text(500, .85, `1 秒内控制执行了 ${R.A.length} 次（应为 20 次）`, { bold: 1, fs: 18, c: R.A.length < 19 ? 'red' : 'green' });
        },
        info: s => `控制实际 <b>${s.r}</b> Hz，最长空档 <b>${fmt(s.mx || 0, 0)} ms</b>，图像丢了 ${s.drop} 帧`
      },
      {
        sec: 'C 时间', title: '队列长度该设多少',
        g: { q: '相机 30 Hz，你的处理只能做到 10 Hz。为了"不丢数据"，把队列长度从 1 改成 100，会怎样？', o: ['更好，每一帧都不会漏掉', '画面变旧，约晚 3.3 秒', '没区别，延迟和原来一样'], a: 1, why: '处理不过来，队列必然填满。满了以后每次取出的都是队里最老的那条，排了 100 帧的队，\\(100/30\\approx3.3\\) 秒。丢帧也一帧没少。' },
        q: '来不及处理时，新消息去了哪里？',
        body: '订阅时的数字 <code>10</code> 是<b>队列长度</b> \\(N\\)（QoS 里的 keep last N）：最多存 \\(N\\) 条，满了就扔最老的。<br>发布 \\(f\\) Hz，处理速度跟不上时，队列总是满的，每次取到的那条已经等了大约 \\[\\text{数据年龄}\\approx\\frac{N}{f}\\]画面里数字是消息编号。控制和避障要的是<b>最新</b>数据，用 \\(N=1\\)；要逐条记录（录包、统计）才用长队列，并保证处理得过来。',
        bodyS: '网红店排队：店员一分钟做一杯，一分钟来三个人。队伍允许排 100 人，你拿到奶茶时，<b>点单已经是很久以前的事</b>。只允许 1 个人等，虽然走了很多客人，但拿到的都是刚点的。<br>开车避障要的是"刚刚看到的"，宁可漏几帧，也别看半分钟前的路况。',
        one: '跟不上时，数据年龄 ≈ 队列长度 ÷ 发布频率。', next: '网线不稳、消息丢了，要不要重发？',
        ex: { q: '激光 20 Hz，处理每帧 100 ms，队列长度 10。车速 1 m/s。取到的数据有多旧？车已经走了多远？', s: ['处理能力 10 Hz，小于 20 Hz，队列会满', '年龄 \\(\\approx10/20=0.5\\) s', '走过 \\(1\\times0.5=0.5\\) m，再加上处理的 0.1 m'], a: '约 0.5 秒旧，算完时车已开出约 0.6 m' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'f', label: '发布频率 f', min: 5, max: 30, step: 1, val: 30, unit: ' Hz' }, { k: 'c', label: '每条处理耗时', min: 20, max: 200, step: 10, val: 100, unit: ' ms' }, { k: 'N', label: '队列长度 N', min: 1, max: 20, step: 1, val: 10, on: (v, s) => { while (s.q && s.q.length > v) { s.q.shift(); s.drop++; } } }],
        init(s) { s.q = []; s.T = 0; s.nx = 0; s.id = 0; s.busy = 0; s.cur = null; s.drop = 0; s.done = 0; s.age = 0; s.H = []; },
        draw(g, s, t, dt) {
          L.tick(s, dt * .5, .005, h => { s.T += h; if (s.T >= s.nx) { s.q.push({ id: ++s.id, b: s.T }); s.nx += 1 / s.f; if (s.q.length > s.N) { s.q.shift(); s.drop++; } } if (s.cur && s.T >= s.busy) { s.done++; s.cur = null; } if (!s.cur && s.q.length) { s.cur = s.q.shift(); s.busy = s.T + s.c / 1000; s.age = s.T - s.cur.b; s.H.push([s.T, s.age]); if (s.H.length > 60) s.H.shift(); } });
          g.box(1, 6.3, 1.6, 1, '相机', { sub: `最新 #${s.id}`, c: 'blue', w: 3 }); g.box(9.05, 6.3, 1.6, 1, '处理', { sub: s.cur ? `正在算 #${s.cur.id}` : '空闲', c: 'purple', w: 3 }); g.rect(2.1, 5.45, 5.85, 1.7, { fill: 'panel', c: 'orange', w: 2, r: 10 }); g.text(5, 7.5, `队列（最多 ${s.N} 条）`, { bold: 1, c: 'orange', fs: 15 });
          const cw = 5.65 / 10; range(s.N).forEach(i => { const m = s.q[i], r = Math.floor(i / 10), x = 7.85 - (i % 10 + 1) * cw, y = 6.35 - r * .8; g.rect(x + .03, y, cw - .06, .68, { fill: m ? 'orange' : 'line', fa: m ? .25 + .5 * Math.min(1, (s.T - m.b) / .7) : .15, c: m ? 'orange' : 'line', w: 1, r: 4 }); if (m) g.text(x + cw / 2, y + .34, m.id, { fs: 12, bg: false, bold: 1 }); }); g.arrow(1.82, 6.3, 2.08, 6.3, { c: 'mut' }); g.arrow(7.98, 6.3, 8.23, 6.3, { c: 'mut' });
          const over = s.f * s.c / 1000 > 1; g.text(.5, 4.75, '取出来时，数据已经多旧（秒）', { align: 'left', bold: 1, fs: 14, c: 'mut' }); const y0 = 1.6, sy = 2.7 / 1.2, th = over ? s.N / s.f : 0; g.line(.9, y0, 9.6, y0, { c: 'mut', w: 1.5 }); [0, .5, 1].forEach(v => { g.text(.8, y0 + v * sy, fmt(v, 1), { align: 'right', fs: 12, c: 'mut' }); g.line(.9, y0 + v * sy, 9.6, y0 + v * sy, { c: 'line', w: 1 }); }); if (over && th < 1.2 && !s.locked) { g.line(.9, y0 + th * sy, 9.6, y0 + th * sy, { c: 'green', dash: true, w: 2 }); g.text(9.6, y0 + th * sy, `N / f = ${fmt(th, 2)} s`, { align: 'right', c: 'green', bold: 1, dy: -12, fs: 13 }); } const t0 = Math.max(0, s.T - 5); g.path(s.H.filter(q => q[0] >= t0).map(q => [.9 + (q[0] - t0) / 5 * 8.7, y0 + Math.min(q[1], 1.2) * sy]), { c: 'red', w: 3.5 });
          g.text(5, .75, `取出的数据约 ${fmt(s.age, 2)} 秒前的；已处理 ${s.done}，丢弃 ${s.drop}`, { bold: 1, fs: 17, c: s.age > .15 ? 'red' : 'green' });
        },
        info: s => `每秒来 ${s.f} 条，每秒能处理 ${fmt(1000 / s.c, 1)} 条：${s.f * s.c / 1000 > 1 ? '<b class="no">跟不上，队列会满</b>' : '<b class="ok">跟得上</b>'}（动画为 0.5 倍速）`
      },
      {
        sec: 'D QoS', title: '可靠性：要不要重发',
        g: { q: '发布端设成"尽力而为"，订阅端要求"可靠"。会发生什么？', o: ['自动按可靠的方式传给订阅端', '自动降级成尽力而为来传', '连接不上，一条都收不到'], a: 2, why: '订阅端的要求比发布端承诺的更高，ROS 2 判为不兼容，直接不建立连接。这是"话题明明在，却收不到"的头号原因。' },
        why: ['上一步是处理太慢，这一步是路上会丢。', '无线网络丢包很常见，要按数据的性质选对策。', '日常：直播卡了就跳过，挂号信必须签收｜工业现场：激光、图像用尽力而为，地图和指令用可靠'],
        q: '无线网丢包了，要不要重发？',
        body: '<b>QoS</b> 里的可靠性有两档：<ul><li><b>尽力而为</b>（best effort）：丢了就算了，不拖累后面</li><li><b>可靠</b>（reliable）：丢了就重发，保证送到，但会产生等待</li></ul>连接规则是"<b>发布端承诺的 ≥ 订阅端要求的</b>"。四种搭配里只有"尽力而为发、可靠收"连不上。传感器驱动常用 <code>qos_profile_sensor_data</code>，它是尽力而为；默认是可靠、长度 10。查两端设置：<code>ros2 topic info /scan --verbose</code>。',
        bodyS: '看球赛直播，画面卡一下，<b>跳过去接着看</b>；要是非得补上刚才那两秒，后面就一直慢两秒。寄合同相反，丢了必须补寄。<br>画面里橙点是路上丢过、正在重发的包，红叉是丢了就没了的包。"可靠"会补，但看它后面的包也被堵住了。最后把"尽力而为发 + 可靠收"配在一起试试。',
        one: '订阅端要求不能高于发布端承诺，否则连不上。', next: '那比发布者晚启动的订阅者，能拿到之前发过的东西吗？',
        note: '画面里重发固定多花 0.35 秒，且要按顺序交付；真实的重发时间取决于网络和中间件。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'p', label: '发布端', opts: [['be', '尽力而为'], ['re', '可靠']], val: 're' }, { type: 'chips', k: 'q', label: '订阅端', opts: [['be', '尽力而为'], ['re', '可靠']], val: 're' }, { k: 'l', label: '丢包率', min: 0, max: .5, step: .05, val: .25, fmt: v => Math.round(v * 100) + '%' }],
        draw(g, s, t) {
          const ok = !(s.p === 'be' && s.q === 're'), rel = s.p === 're' && s.q === 're', r = rng(9), N = 16, P = []; let last = 0; range(N).forEach(i => { const b = i * .3; let d = .25, k = 0; while (r() < s.l && k < 4) k++; const lost = k > 0; let a = b + d + (rel ? k * .35 : 0); if (rel) { a = Math.max(a, last); last = a; } P.push({ b, a, lost, k }); });
          g.box(1.3, 6.2, 2.1, 1.4, '激光驱动', { sub: s.locked ? QOS.be : QOS[s.p], c: 'blue', w: 3, fs: 16 }); g.box(8.7, 6.2, 2.1, 1.4, '避障', { sub: QOS[s.q], c: 'green', w: 3, fs: 16 }); if (s.locked) { g.text(5, 6.2, '？', { fs: 40, bold: 1, c: 'mut' }); return; }
          const T = t % 7; if (!ok) { g.line(2.4, 6.2, 4.6, 6.2, { c: 'line', w: 4 }); g.line(5.4, 6.2, 7.6, 6.2, { c: 'line', w: 4 }); g.cross(5, 6.2, { c: 'red', r: 16, w: 6 }); g.text(5, 5.2, '不兼容：没有建立连接', { bold: 1, c: 'red', fs: 17 }); } else { g.line(2.4, 6.2, 7.6, 6.2, { c: 'line', w: 4 }); P.forEach((q, i) => { if (T < q.b) return; const gone = q.lost && !rel, tl = q.a - q.b, u = (T - q.b) / tl; if (u < 1) { if (gone && u > .5) { if (u < 1) g.cross(5, 6.2, { c: 'red', r: 8, w: 4 }); return; } const v = q.lost && rel ? (u < .4 ? u * 1.2 : u < .55 ? .48 : .48 + (u - .55) / .45 * .52) : u; g.dot(2.4 + 5.2 * v, 6.2, { r: 8, c: q.lost ? 'orange' : 'green' }); } }); }
          g.text(.4, 4.3, '每条消息：发出 → 交到手里', { align: 'left', bold: 1, c: 'mut', fs: 14 }); const X = v => .5 + v * 1.55; P.forEach((q, i) => { const y = 3.85 - i * .175, got = ok && (rel || !q.lost); if (T < q.b) return; g.dot(X(q.b), y, { r: 3.5, c: 'blue' }); if (got && T >= q.a) { g.line(X(q.b), y, X(q.a), y, { c: q.a - q.b > .3 ? 'orange' : 'green', w: 3 }); g.dot(X(q.a), y, { r: 3.5, c: 'green' }); } else if (!got) g.cross(X(q.b) + .25, y, { c: 'red', r: 4, w: 2 }); });
          const n = ok ? P.filter(q => rel || !q.lost).length : 0, w = Math.max(...P.map(q => q.a - q.b)); g.text(5, .5, !ok ? '收到 0 / 16' : rel ? `收到 16 / 16，但最慢的一条晚了 ${fmt(w, 2)} 秒` : `收到 ${n} / 16，都很及时`, { bold: 1, fs: 18, c: !ok ? 'red' : rel && w > .4 ? 'orange' : 'green' });
        }
      },
      {
        sec: 'D QoS', title: '持久性：晚到的人拿不拿得到地图',
        q: '比发布者晚启动的订阅者，能拿到之前发过的东西吗？',
        body: '地图节点往往只在启动时发<b>一次</b> <code>/map</code>。之后才启动的节点收不收得到，看<b>持久性</b>（durability）：<ul><li><b>volatile</b>（默认）：只送给当时在场的</li><li><b>transient local</b>：发布者留着最近的消息，新订阅者一来就补发</li></ul><b>两端都要设</b>成 transient local 才会补发。只有订阅端设、发布端没设，属于要求过高，连不上。在 Python 里：<code>QoSProfile(depth=1, durability=DurabilityPolicy.TRANSIENT_LOCAL)</code>。',
        bodyS: '老师在上课铃响时说了一次作业。迟到的同学：如果老师<b>只说一遍</b>，他就不知道；如果老师把作业<b>写在黑板上</b>，几点进来都看得到。<br>拖动"订阅者第几秒启动"，再切换老师的习惯。还有第三种情况：同学坚持要看黑板，可老师根本没写，那就谈不拢。',
        one: '只发一次的数据（地图、静态变换）用 transient local，两端都设。', next: '有些事要的是"一问一答"，不是持续播报，怎么办？',
        mis: '命令行 ros2 topic echo /map 看得到地图，我的节点就一定收得到——echo 会先查发布端的设置，自动选一套合得来的 QoS；你的节点不会，得自己写对。',
        scene: '2d', view: { x: [-1.1, 10.4], y: [0, 8], free: true },
        knobs: [{ type: 'chips', k: 'p', label: '发布端', opts: [['vo', 'volatile'], ['tl', 'transient local']], val: 'vo' }, { type: 'chips', k: 'q', label: '订阅端', opts: [['vo', 'volatile'], ['tl', 'transient local']], val: 'vo' }, { k: 'j', label: '订阅者第几秒启动', min: 0, max: 9, step: .5, val: 5, unit: ' s' }],
        draw(g, s, t) {
          const T = Math.min(10, (t % 8) * 2), bad = s.p === 'vo' && s.q === 'tl', both = s.p === 'tl' && s.q === 'tl', pub = 2, got = bad ? null : s.j <= pub ? pub : both ? s.j : null;
          g.arrow(0, 1.9, 10.2, 1.9, { c: 'mut', w: 1.5 }); [0, 2, 4, 6, 8, 10].forEach(x => g.text(x, 1.9, x + ' s', { dy: 15, c: 'mut', fs: 12 })); g.text(-1.05, 6.1, '地图\n节点', { align: 'left', bold: 1, c: 'blue', fs: 14 }); g.text(-1.05, 3.5, '导航\n节点', { align: 'left', bold: 1, c: 'green', fs: 14 });
          g.rect(0, 5.75, Math.min(T, 10), .7, { fill: 'blue', fa: .22, c: 'blue', w: 1.5, r: 6 }); if (T > s.j) g.rect(s.j, 3.15, Math.min(T, 10) - s.j, .7, { fill: 'green', fa: .22, c: 'green', w: 1.5, r: 6 }); if (T >= pub) { g.dot(pub, 6.1, { r: 11, c: 'orange' }); g.text(pub, 6.1, '发布 /map 一次', { dy: -42, bold: 1, c: 'orange', fs: 14 }); if (s.p === 'tl') { g.line(pub, 6.1, Math.min(T, 10), 6.1, { c: 'orange', w: 4, dash: true }); if (T > 5) g.text(6.4, 7.05, '留着最近一条', { c: 'orange', fs: 13 }); } }
          g.line(s.j, 2, s.j, 6.9, { c: 'line', dash: true, w: 1.5 }); if (T >= s.j) g.text(s.j, 2.75, '启动', { c: 'green', bold: 1, fs: 13, dx: s.j < 1 ? 14 : 0 }); if (got != null && T >= got) { const k = seg(T, got, got + .8); g.arrow(got, 5.7, got, 5.7 - 1.75 * Math.max(.05, k), { c: 'orange', w: 4 }); if (k > .9) g.dot(got, 3.5, { r: 11, c: 'orange' }); } if (bad && T > Math.max(s.j, pub)) { g.cross(Math.max(s.j, pub) + .4, 4.8, { c: 'red', r: 12, w: 5 }); }
          const done = T > Math.max(pub, s.j) + .6; g.text(4.8, .55, !done ? '…' : bad ? '不兼容：订阅端要求补发，发布端没承诺' : got == null ? '来晚了，永远等不到地图' : s.j > pub ? '一启动就补发到手' : '当时在场，直接收到', { bold: 1, fs: 18, c: !done ? 'mut' : got == null ? 'red' : 'green' });
        }
      },
      {
        sec: 'E 问与做', title: '服务：一问一答，但别在回调里死等',
        q: '"保存地图"这种事，要的是一个回话，怎么办？',
        body: '<b>服务</b>（service）是一问一答：客户端发请求，服务端处理后回应答。例如 <code>ros2 service call /reset std_srvs/srv/Trigger</code>。适合<b>很快做完</b>的事：清零、切换模式、查询。<br>典型死锁：在回调里发请求，然后<b>同步等应答</b>。应答到了，也得由执行器来处理；可唯一的线程正卡在这个回调里等它。谁也动不了。正确做法：<code>call_async()</code> 发出去就返回，等结果来了再由另一个回调处理。',
        bodyS: '你是前台唯一的接线员。打电话问仓库"货到了吗"，然后<b>举着话筒站着等</b>回电。仓库确实回电了，可你占着线，电话打不进来，于是你永远在等。<br>正确做法是挂掉，继续接别的电话，仓库回电时自然会响。画面里切换两种做法，看上面那条线程有没有被卡死。',
        one: '服务做快事；在回调里用异步调用，别同步死等。', next: '"开到门口"要几十秒，中途还想喊停，用什么？',
        mis: '用服务来取连续的传感器数据——每次都要来回一趟，又慢又多余，连续数据用话题。',
        scene: '2d', view: { x: [-1.6, 10.4], y: [0, 8], free: true },
        knobs: [{ type: 'chips', k: 'm', label: '在回调里怎么调', opts: [['sync', '发请求后同步等'], ['async', 'call_async 后返回']], val: 'sync' }],
        draw(g, s, t) {
          const T = Math.min(10, (t % 8) * 1.7), sy = s.m === 'sync', on = (a, b) => clamp((T - a) / (b - a), 0, 1), bar = (a, b, y, c, n) => { const w = (b - a) * on(a, b); if (w > .01) { g.rect(a, y - .4, w, .8, { fill: c, fa: .4, c, w: 2, r: 5 }); if (n && on(a, b) > (g.narrow ? .7 : .5)) g.text((a + b) / 2, y, n, { fs: 12.5, bold: 1, bg: false }); } };
          [['客户端\n唯一的线程', 5.9, 'blue'], ['服务端', 3, 'purple']].forEach(([n, y, c]) => { g.text(-1.55, y, n, { align: 'left', bold: 1, fs: 13, c }); g.line(0, y - .55, 10, y - .55, { c: 'line', w: 1 }); }); g.arrow(0, 1.75, 10.2, 1.75, { c: 'mut', w: 1.5 }); g.text(10.1, 1.75, '时间', { dy: 14, c: 'mut', fs: 12, align: 'right' });
          if (sy) { bar(1, 10, 5.9, 'red', '回调 A：等应答，占着线程不放'); } else { bar(1, 1.8, 5.9, 'blue', 'A'); range(5).forEach(i => bar(2.2 + i * .75, 2.6 + i * .75, 5.9, 'green', '')); bar(6.1, 7, 5.9, 'orange', '收应答'); range(4).forEach(i => bar(7.3 + i * .7, 7.7 + i * .7, 5.9, 'green', '')); if (T > 4) g.text(3.9, 6.75, '其他回调照常执行', { c: 'green', bold: 1, fs: 13 }); }
          bar(2.2, 5.4, 3, 'purple', '保存地图'); const q = on(1.4, 2.2); if (q > .05) g.arrow(1.4, 5.4, 1.4 + .8 * q, 5.4 - 1.95 * q, { c: 'orange', w: 3.5, label: q > .9 ? '请求' : '', lk: .5 }); const a = on(5.4, 6.1); if (a > .05) g.arrow(5.4, 3.45, 5.4 + .7 * a, 3.45 + 1.9 * a, { c: 'orange', w: 3.5, label: a > .9 ? '应答' : '', lk: .4, lo: 22 });
          if (sy && T > 6.3) { g.box(7.9, 4.5, 2.9, .8, '应答在排队，没人来取', { c: 'red', w: 2.5, fs: 13 }); g.text(5, .75, '死锁：程序不报错，也永远不动', { bold: 1, fs: 18, c: 'red' }); } else if (!sy && T > 7.2) g.text(5, .75, '应答按时处理，别的事一件没耽误', { bold: 1, fs: 18, c: 'green' });
        }
      },
      {
        sec: 'E 问与做', title: '动作：有目标、有进度、能取消',
        why: ['服务适合一眨眼的事；开到门口要几十秒，还可能反悔。', '动作 = 目标 + 持续反馈 + 最终结果 + 随时取消。', '日常：外卖下单后看骑手位置，出发前还能取消｜工业现场：Nav2 导航、机械臂轨迹执行都用动作'],
        q: '要几十秒才做完的事，用什么通信？',
        body: '<b>动作</b>（action，由<b>动作服务器</b>执行）分三段：发<b>目标</b> → 过程中不断收到<b>反馈</b> → 结束给<b>结果</b>，中途可以<b>取消</b>。命令：<code>ros2 action send_goal 名字 类型 "{…}" --feedback</code>。<table><tr><th>选哪种</th><th>特点</th><th>例子</th></tr><tr><td>话题</td><td>连续、单向、多听众</td><td>激光、速度指令</td></tr><tr><td>服务</td><td>一问一答、很快</td><td>清零、查询</td></tr><tr><td>动作</td><td>耗时、有进度、可取消</td><td>导航到点、抓取</td></tr></table>',
        bodyS: '叫外卖：下单（目标），App 上看骑手一点点靠近（反馈），最后收到"已送达"（结果），出发前还能取消。<b>打电话问一句</b>是服务，<b>听广播</b>是话题。<br>画面里点一下"发目标"，看右边的消息记录：先是接受，接着一条条进度，最后是结果。跑到一半按"取消"看看。',
        one: '连续用话题，快问快答用服务，耗时可取消用动作。', next: '五六个节点，每次都要一个个手动启动吗？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [L.cmds('cmd', '操作', [['发目标', s => { if (s.st === 'run') return; s.x = 1; s.v = 0; s.st = 'run'; s.fb = 0; s.man = 1; s.log = [['> 目标：x = 5.5 m', 'orange'], ['< 已接受', 'green']]; }], ['取消', s => { if (s.st === 'run') { s.st = 'can'; s.log.push(['> 请求取消', 'orange']); } }]])],
        init(s) { s.x = 1; s.v = 0; s.st = 'idle'; s.log = [['（还没有目标）', 'mut']]; s.fb = 0; },
        draw(g, s, t, dt) {
          if (!s.man && !s.locked && s.st === 'idle' && t > .8) { s.st = 'run'; s.log = [['> 目标：x = 5.5 m', 'orange'], ['< 已接受', 'green']]; }
          L.tick(s, dt, .01, h => { if (s.st === 'run' || s.st === 'can') { const left = 5.5 - s.x, goal = s.st === 'can' ? 0 : Math.min(1, Math.sqrt(Math.max(0, 2 * .8 * left))); s.v += clamp(goal - s.v, -1.2 * h, .9 * h); s.x += Math.max(0, s.v) * h; s.fb += h; if (s.st === 'run' && s.fb > .5) { s.fb = 0; s.log.push([`< 反馈：还剩 ${fmt(left, 2)} m`, 'ink']); } if (s.st === 'run' && left < .02) { s.st = 'ok'; s.log.push(['< 结果：成功到达', 'green']); } if (s.st === 'can' && s.v <= .001) { s.st = 'end'; s.log.push([`< 结果：已取消，停在 ${fmt(s.x, 2)} m`, 'red']); } } });
          s.log = s.log.slice(-11); g.line(.3, 3.4, 6.1, 3.4, { c: 'mut', w: 2 }); g.line(5.5, 3.4, 5.5, 5, { c: 'green', w: 3 }); g.poly([[5.5, 5], [6.1, 4.75], [5.5, 4.5]], { fill: 'green', c: null }); L.bot(g, s.x, 3.85, 0, { R: .45 }); g.line(1, 2.9, 5.5, 2.9, { c: 'line', w: 9 }); g.line(1, 2.9, Math.max(1.01, s.x), 2.9, { c: 'orange', w: 9 }); g.text(3.25, 2.35, `进度 ${fmt((s.x - 1) / 4.5 * 100, 0)}%`, { bold: 1, c: 'orange', fs: 15 });
          g.box(1.7, 6.7, 2.5, 1.1, '任务节点', { sub: '动作客户端', c: 'blue', w: 2.5 }); g.box(4.9, 6.7, 2.5, 1.1, '导航节点', { sub: '动作服务器', c: 'purple', w: 2.5 }); g.arrow(2.98, 6.95, 3.62, 6.95, { c: 'orange', w: 3 }); g.arrow(3.62, 6.45, 2.98, 6.45, { c: 'green', w: 3 }); L.term(g, 6.4, 7.7, 3.45, 6.5, '动作消息', s.log, { fs: 13, lh: 2 }); g.text(3.25, 1, { idle: '等待目标', run: '执行中，随时可以取消', can: '正在减速停车', ok: '完成', end: '已取消' }[s.st], { bold: 1, fs: 17, c: s.st === 'ok' ? 'green' : s.st === 'end' ? 'red' : 'orange' });
        }
      },
      {
        sec: 'F 启动', title: 'launch 与参数：一条命令全拉起',
        q: '五六个节点，每次都要一个个手动启动吗？',
        body: '<b>launch 文件</b>把"启动哪些节点、各带什么参数、名字怎么改"写在一起：<code>ros2 launch line_robot bringup.launch.py</code>。<br><b>参数</b>是节点对外公开的设置，可以在启动时给，也能在运行中改：<code>ros2 param list</code> 看有哪些，<code>ros2 param set /control max_speed 0.8</code> 立刻生效（前提是节点代码会处理参数变化）。运行中改的值<b>重启就没了</b>，满意的数值要写回 YAML 文件（按缩进写的配置文件）。拖动滑块试试。',
        bodyS: '开演前，舞台监督照着一张单子喊："灯光、音响、幕布，<b>各就各位</b>。"单子上还写着音量调到几格。launch 文件就是这张单子。<br>演出中觉得声音小，可以当场拧大一点；但<b>不改单子，明天开演又回到老样子</b>。拖动滑块看小车马上变快，再按"重启"。',
        one: 'launch 管启动，参数管设置；满意的参数要写回文件。', next: '节点都跑起来了，可激光说的"前面"是谁的前面？下一章：坐标、时间和排错。',
        mis: 'launch 文件里写在前面的先启动完——节点几乎同时启动，不保证顺序。节点要自己能等别人就绪。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'ms', label: 'max_speed（运行中改）', min: .1, max: 1.5, step: .05, val: .5, unit: ' m/s' }, { type: 'button', label: '重启 launch', on: s => { s.ms = .5; s.i = 0; s.up = 0; } }],
        init(s) { s.i = 0; s.up = 0; s.TR = L.track(7.7, 2.3, 1.75, 1.25, .1, 200); s.d = 0; },
        draw(g, s, t, dt) {
          L.tick(s, dt, .02, h => { s.up += h; if (s.up > 1.6) s.d = (s.d + s.ms * h / .05) % 200; }); const n = s.up > .5 ? s.up > .8 ? s.up > 1.1 ? 3 : 2 : 1 : 0;
          L.term(g, .15, 7.85, 5.55, 5.1, 'bringup.launch.py', g.narrow ? ['def generate_launch_description():', '  return LaunchDescription([', ["  Node(package='line_robot',", 'blue'], ["    executable='camera'),", 'blue'], ["  Node(package='line_robot',", 'purple'], ["    executable='control',", 'purple'], ['    parameters=[', 'orange', 'orange'], ["      {'max_speed': 0.5}],", 'orange', 'orange'], ["    remappings=[('cmd_vel',", 'purple'], ["      'base/cmd_vel')]),", 'purple'], ["  Node(package='line_robot',", 'green'], ["    executable='base'),", 'green'], '  ])'] : ['def generate_launch_description():', '  return LaunchDescription([', ["    Node(package='line_robot',", 'blue'], ["         executable='camera'),", 'blue'], ["    Node(package='line_robot',", 'purple'], ["         executable='control',", 'purple'], ["         parameters=[{'max_speed': 0.5}],", 'orange', 'orange'], ["         remappings=[('cmd_vel',", 'purple'], ["                      'base/cmd_vel')]),", 'purple'], ["    Node(package='line_robot',", 'green'], ["         executable='base'),", 'green'], '  ])'], { fs: 12.2, lh: 1.5 });
          [['camera', 'blue'], ['control', 'purple'], ['base', 'green']].forEach(([k, c], i) => { g.box(7.75, 7.3 - i * 1.15, 2.4, .72, '/' + k, { c: n > i ? c : 'line', w: n > i ? 3 : 1.2, tc: n > i ? c : 'mut', fs: 15 }); if (i) g.arrow(7.75, 7.3 - i * 1.15 + .78, 7.75, 7.3 - i * 1.15 + .38, { c: n > i ? 'orange' : 'line', w: 2.5 }); }); g.text(7.95, 5.57, 'base/cmd_vel', { align: 'left', mono: 1, fs: 12, c: 'orange' });
          g.path(s.TR, { c: 'line', w: 12, close: true }); const i = Math.floor(s.d), a = s.TR[i], b = s.TR[(i + 1) % 200]; L.bot(g, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]), { R: .28 }); g.text(7.7, 2.3, `${fmt(s.ms, 2)} m/s`, { bold: 1, fs: 16, c: 'orange' });
          const ch = Math.abs(s.ms - .5) > .001; g.text(.2, 2.1, ch ? `$ ros2 param set /control max_speed ${s.ms.toFixed(2)}` : '$ ros2 launch line_robot bringup.launch.py', { align: 'left', mono: 1, fs: 12.5, bold: 1, max: g.narrow ? 5.3 * g.ux : 0 }); g.text(.2, 1.35, ch ? '现在的值和文件里的 0.5 不一样，重启就丢' : '参数来自 launch 文件', { align: 'left', fs: 14, bold: 1, c: ch ? 'red' : 'green' });
        }
      }
    ],
    quiz: [
      { q: '想知道 <code>/scan</code> 实际每秒来几条消息，用哪条命令？', o: ['ros2 topic echo /scan', 'ros2 topic hz /scan', 'ros2 node list', 'ros2 param get /scan rate'], a: 1, e: '<code>hz</code> 量实际频率；<code>echo</code> 显示内容；<code>node list</code> 列节点。' },
      { q: '小车 \\(v=0.6\\) m/s，要沿半径 1.5 m 的圆逆时针走。<code>angular.z</code> 填多少？', o: ['2.5', '0.9', '-0.4', '0.4'], a: 3, e: '\\(\\omega=v/r=0.6/1.5=0.4\\) rad/s，逆时针为正。' },
      { q: '相机 30 Hz，订阅端每帧处理 100 ms，队列长度 5。稳定后取到的图像大约多旧？', o: ['0.17 秒', '0.5 秒', '5 秒', '0，因为总是最新的'], a: 0, e: '队列会满，年龄约 \\(5/30\\approx0.17\\) 秒。用 \\(5\\times0.1\\) 算是常见误区：满了会扔旧的，队里永远是最近 5 帧。' },
      { q: '<code>ros2 topic list</code> 看得到 <code>/scan</code>，<code>ros2 topic hz</code> 也正常，但你的节点回调从来不触发。最可疑的是？', o: ['激光雷达硬件已经坏了，没发数', '话题里其实没有任何数据在流动', '订阅要求可靠，驱动发尽力而为', '电脑太慢，回调被系统丢掉了'], a: 2, e: '话题在、有频率，说明数据在流动。自己的节点收不到，先用 <code>ros2 topic info /scan --verbose</code> 比对两端的 QoS，再查话题名是否一致。' },
      { q: '下列任务与通信方式的搭配，哪个最合适？', o: ['编码器读数（每秒固定 50 次）→ 服务', '抓起杯子（要 10 秒，可中止）→ 动作', '里程计清零（瞬间就能做完）→ 动作', '导航到厨房（要走一分钟）→ 话题'], a: 1, e: '耗时、要进度、可取消，用动作。编码器是连续数据，用话题；重置一眨眼就完，用服务。' },
      { q: '控制回调和一个 200 ms 的检测回调在同一个单线程节点里。哪个改法<b>无效</b>？', o: ['检测单独拆成节点，跑在另一个进程里', '换多线程执行器，两个回调分到不同组', '检测换成只要 5 ms 左右的轻量算法', '定时器改成每 10 ms 触发一次'], a: 3, e: '定时器设得再密，线程被占着也执行不了。问题在占线程的那 200 ms。' }
    ],
    drills: [
      { q: '为一台"沿走廊送快递"的小车设计节点图。硬件：激光、相机、差速底盘。写出至少 5 个节点，它们之间的话题名、消息类型和大致频率。', en: 'Design a node graph for a small robot that "delivers parcels along a corridor". Hardware: lidar, camera, differential-drive base. Give at least 5 nodes, together with the topic names, message types and approximate frequencies between them.', s: ['驱动层：激光节点发 <code>/scan</code>（<code>sensor_msgs/msg/LaserScan</code>，10 Hz）；相机节点发 <code>/image_raw</code>（<code>sensor_msgs/msg/Image</code>，30 Hz）；底盘节点发 <code>/odom</code>（<code>nav_msgs/msg/Odometry</code>，50 Hz）、收 <code>/cmd_vel</code>', '感知层：定位节点收 <code>/scan</code>、<code>/odom</code>，输出位姿（20 Hz）；门牌识别节点收图像，发识别结果（5 Hz）', '决策层：任务节点用动作让导航节点"开到 3 号门"；导航节点发 <code>/cmd_vel</code>（<code>Twist</code>，20 Hz）', '检查：每条线两端类型一致；传感器数据用尽力而为、短队列；每个节点能单独启动测试'], a: '参考图：激光、相机、底盘、定位、识别、导航、任务。判断标准：一个节点一件事，名字、类型、频率写全，耗时任务用动作' },
      { q: '避障节点收 <code>/scan</code>（20 Hz），队列长度 10，处理每帧 80 ms；车速 1.5 m/s。① 会不会堆积？② 数据多旧？③ 等算完时车走了多远？④ 队列改成 1 呢？', en: 'An obstacle avoidance node subscribes to <code>/scan</code> (20 Hz) with queue length 10 and needs 80 ms to process each message; the vehicle speed is 1.5 m/s. (a) Do messages pile up? (b) How old is the data? (c) How far has the vehicle travelled by the time processing is finished? (d) What if the queue length is changed to 1?', s: ['处理能力 \\(1/0.08=12.5\\) Hz \\(<20\\) Hz，会堆满', '年龄约 \\(10/20=0.5\\) s', '到算完共 \\(0.5+0.08=0.58\\) s，走 \\(1.5\\times0.58=0.87\\) m', '队列为 1：最多等 \\(1/20=0.05\\) s，共 0.13 s，走约 0.195 m'], a: '会堆积；约 0.5 秒旧；0.87 m；改成 1 后不超过约 0.2 m' },
      { q: '组员的节点里有这样一段：收到按钮话题的回调中，用 <code>client.call(request)</code> 同步调用"开夹爪"服务，程序一按按钮就卡死，没有报错。解释原因，给出两种改法。', en: 'A teammate\'s node contains the following: inside the callback of a button topic, the "open gripper" service is called synchronously with <code>client.call(request)</code>. As soon as the button is pressed, the program freezes without any error. Explain the cause and give two ways to fix it.', s: ['默认单线程执行器：回调占着唯一的线程', '同步调用要等应答；应答到达后要由执行器处理，而执行器正被这个回调占着，形成死锁', '改法一：<code>future = client.call_async(request)</code>，再用 <code>future.add_done_callback(…)</code> 处理结果，回调立刻返回', '改法二：多线程执行器，并把客户端和按钮订阅放进不同的回调组'], a: '单线程死锁；首选异步调用，其次多线程加分组' }
    ],
    summary: [
      { t: '节点与话题', d: '一个节点一件事；发布与订阅互不认识' },
      { t: 'Twist', d: 'linear.x 前进，angular.z 逆时针为正', f: 'r=\\dfrac{v}{\\omega}' },
      { t: '执行器', d: '默认单线程、不抢占；慢回调会吃掉控制频率' },
      { t: '队列', d: '跟不上时，越长越旧；控制用 1', f: '\\text{年龄}\\approx\\dfrac{N}{f}' },
      { t: 'QoS', d: '发布端承诺 ≥ 订阅端要求；地图用 transient local' },
      { t: '话题 / 服务 / 动作', d: '连续 / 快问快答 / 耗时可取消；launch 一次拉起，参数写回文件' }
    ],
    read: [
      { b: 'ros2', s: 'Tutorials → Beginner: CLI tools', t: '对着 turtlesim 敲一遍节点、话题、服务、参数、动作命令' },
      { b: 'ros2', s: 'Tutorials → Beginner: Client libraries', t: '从建工作空间、colcon build 到自己写发布订阅节点' }
    ]
  });
})();
