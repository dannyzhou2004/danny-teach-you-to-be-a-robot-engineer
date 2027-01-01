/* IN2106 第 3 章：工程工具箱——命令行、管道、环境变量、信号、Git、三方合并、二分查找、代码审查 */
(function () {
  const { seg, clamp, fmt, range, rng } = LA, PI = Math.PI, L = window.LIB_in2106;
  /* ---- 迷你文件系统 ---- */
  const FS = { n: '~', k: [{ n: 'ros2_ws', k: [{ n: 'src', k: [{ n: 'line_robot', k: [{ n: 'package.xml' }, { n: 'control.py' }] }] }, { n: 'README.md' }] }, { n: 'logs', k: [{ n: 'run1.log' }] }] };
  const at = p => p.reduce((d, n) => d.k.find(x => x.n === n), FS), flat = (d, p = [], o = []) => { o.push({ n: d.n, p, dir: !!d.k }); (d.k || []).forEach(c => flat(c, p.concat(c.n), o)); return o; };
  const sh = (s, c) => { const pr = '~' + s.cwd.map(x => '/' + x).join('') + '$ '; s.h.push([pr + c, 'ink']); const [a, b] = c.split(' '); if (a === 'pwd') s.h.push(['/home/you' + s.cwd.map(x => '/' + x).join(''), 'green']); else if (a === 'ls') s.h.push([at(s.cwd).k.map(x => x.n + (x.k ? '/' : '')).join('  '), 'green']); else if (b === '..') { if (s.cwd.length) s.cwd = s.cwd.slice(0, -1); } else if (b === '~') s.cwd = []; else { const d = at(s.cwd).k.find(x => x.n === b && x.k); if (d) s.cwd = s.cwd.concat(b); else s.h.push([`cd: ${b}: No such file or directory`, 'red']); } s.h = s.h.slice(-11); };
  /* ---- 日志 ---- */
  const LOG = (() => { const r = rng(21), M = { INFO: ['frame ok', 'pose updated', 'goal received'], WARN: ['frame late 80 ms', 'low battery'], ERROR: ['timeout', 'no data'] }, N = ['camera', 'lidar', 'control'], K = ['INFO', 'INFO', 'INFO', 'WARN', 'ERROR', 'INFO', 'ERROR', 'INFO']; return range(16, i => { const k = K[(i * 3 + Math.floor(r() * 2)) % 8], n = r.pick(N); return { k, n, t: `[${fmt(12 + i * .35, 1)}] [${k}] [${n}] ${r.pick(M[k])}` }; }); })();
  /* ---- 迷你 Git ---- */
  const anc = (C, a, b) => { /* a 是不是 b 的祖先（含自己） */ const st = [b], seen = {}; while (st.length) { const x = st.pop(); if (x === a) return true; if (seen[x]) continue; seen[x] = 1; C[x].p.forEach(q => st.push(q)); } return false; };
  const gitNew = s => { s.C = [{ p: [], l: 0 }, { p: [0], l: 0 }, { p: [1], l: 0 }]; s.ref = { main: 2 }; s.cur = 'main'; s.msg = ['一开始：main 上有 3 次提交', 'ink']; };
  const G = {
    commit(s) { if (s.C.length > 13) { s.msg = ['画面放不下了，点"重来"', 'mut']; return; } s.C.push({ p: [s.ref[s.cur]], l: s.cur === 'main' ? 0 : 1 }); s.ref[s.cur] = s.C.length - 1; s.msg = [`在 ${s.cur} 上新增提交 c${s.C.length - 1}，标签 ${s.cur} 前进一格`, 'green']; },
    branch(s) { if (s.ref.feature != null) { s.msg = ["fatal: a branch named 'feature' already exists", 'red']; return; } s.ref.feature = s.ref[s.cur]; s.cur = 'feature'; s.msg = ['多了一个标签 feature，指向同一次提交，没有复制任何文件', 'green']; },
    sw(s, b) { if (s.ref[b] == null) { s.msg = [`fatal: invalid reference: ${b}`, 'red']; return; } s.cur = b; s.msg = [`现在站在 ${b} 上`, 'green']; },
    merge(s) { if (s.ref.feature == null) { s.msg = ['merge: feature - not something we can merge', 'red']; return; } if (s.cur !== 'main') { s.msg = ['先 git switch main：合并是"把别人合进我脚下这条"', 'orange']; return; } const m = s.ref.main, f = s.ref.feature; if (anc(s.C, f, m)) { s.msg = ['Already up to date.', 'mut']; return; } if (anc(s.C, m, f)) { s.ref.main = f; s.msg = ['Fast-forward：main 没有自己的新提交，标签直接前移', 'green']; return; } s.C.push({ p: [m, f], l: 0 }); s.ref.main = s.C.length - 1; s.msg = [`生成合并提交 c${s.C.length - 1}，它有两个父提交`, 'green']; }
  };
  const CODE = [['def on_scan(self, msg):'], ['    d = min(msg.ranges)', '激光没打到东西会给 inf，坏点可能是 NaN 或 0。要先滤掉超出 range_min / range_max 的读数'], ['    ang = msg.angle_min + 5', '5 是什么？ROS 里角度一律用弧度，这里多半想加 5 度；而且是没解释的数字'], ['    cmd = Twist()'], ['    if d < 0.5:'], ['        cmd.linear.x = 0.5', '逻辑写反：离得近反而往前冲。该停的分支里应该是 0.0'], ['    else:'], ['        cmd.linear.x = 0.0'], ['    self.pub.publish(cmd)'], ['    time.sleep(1.0)', '在回调里睡 1 秒，单线程执行器被堵住，后面的激光全部排队（第 5 章细讲）']];

  RCI.chapter(3, {
    title: '工程工具箱：命令行与 Git', en: 'Shell, Git and Code Review',
    intro: { need: '会用鼠标开文件夹就行，没碰过命令行也没关系。命令以 Linux 的 bash 为准。', goals: ['在命令行里走到指定目录，并用管道从日志里捞出想要的行', '说清环境变量传给谁、不传给谁', '说出 Ctrl+C 和 kill -9 对一台正在动的机器人有什么不同', '画出提交、分支、合并的图，判断是快进还是三方合并', '按规则手工解决一次合并冲突，用二分法定位出错的提交', '审查一段回调代码，指出常见的四类错误'] },
    steps: [
      {
        sec: 'A 命令行', title: '你总是站在某个目录里',
        why: ['机器人上通常没有屏幕，只能用 SSH 连上去打字。', '搞清楚"我现在站在哪"，命令行就懂了一半。', '日常：在楼里打电话说"我在三楼东侧"｜工业现场：远程登录车载电脑，看日志、重启程序'],
        q: '没有鼠标和文件夹图标，怎么在电脑里走动？',
        body: '文件系统是一棵树。终端任何时刻都<b>站在某个目录</b>，叫当前目录。<br><ul><li><code>pwd</code>：我在哪</li><li><code>ls</code>：这里有什么</li><li><code>cd 名字</code>：走进下一层；<code>cd ..</code> 回上一层；<code>cd ~</code> 回家</li></ul>相对路径从当前目录算起，绝对路径从 <code>/</code> 算起。点按钮试试：在 <code>~</code> 里直接 <code>cd src</code> 会报错，因为它不在<b>脚下这一层</b>。',
        bodyS: '想象在一栋没有灯的大楼里，手里只有对讲机。<code>pwd</code> 是问"我在几楼"，<code>ls</code> 是问"这层有哪些门"，<code>cd</code> 是推门进去。<br>左边的树是楼层图，<b>橙色那格</b>是你站的地方。门不在这一层就推不开，会听到一句"没有这扇门"。',
        one: '命令都相对于"当前目录"起作用，先 pwd 再动手。', next: '走到日志文件跟前了，几万行怎么找出有用的那几行？',
        mis: '报 No such file or directory 就以为文件丢了——十有八九是站错了目录，先 pwd 和 ls。',
        note: '这里是模拟的小文件系统，真实系统里还有权限、隐藏文件等。命令的行为与 bash 一致。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [L.cmds('cmd', '输入', ['pwd', 'ls', 'cd ros2_ws', 'cd src', 'cd logs', 'cd ..', 'cd ~'].map(c => [c, s => sh(s, c)]))],
        init(s) { s.cwd = []; s.h = []; sh(s, 'pwd'); sh(s, 'ls'); },
        draw(g, s) {
          const F = flat(FS), key = s.cwd.join('/'); F.forEach((f, i) => { const d = f.p.length, x = .4 + d * .62, y = 7.4 - i * .72, on = f.dir && f.p.join('/') === key; if (d) { const pi = F.findIndex(q => q.p.join('/') === f.p.slice(0, -1).join('/')), py = 7.4 - pi * .72; g.path([[x - .42, py - .26], [x - .42, y], [x - .1, y]], { c: 'line', w: 2 }); } g.rect(x - .05, y - .26, 2.35, .52, { fill: on ? 'orange' : 'panel', fa: on ? .25 : 1, c: on ? 'orange' : 'line', w: on ? 3 : 1.2, r: 7 }); g.text(x + .1, y, f.n + (f.dir && d ? '/' : ''), { align: 'left', mono: 1, fs: 14, bg: false, bold: f.dir, c: f.dir ? 'blue' : 'ink' }); });
          const c = F.findIndex(f => f.dir && f.p.join('/') === key); g.text(2.9 + s.cwd.length * .62, 7.4 - c * .72, '你在这里', { align: 'left', bold: 1, c: 'orange', fs: 14 });
          L.term(g, 5.35, 7.75, 4.55, 6.9, '终端', s.h, { fs: 12.5, lh: 1.75 });
        }
      },
      {
        sec: 'A 命令行', title: '管道：小命令接成流水线',
        q: '日志有几万行，怎么捞出有用的那几行？',
        body: '每个命令读一串文字、吐一串文字。竖线 <code>|</code>（<b>管道</b>）把前一个的输出接到后一个的输入：<br><code>cat run1.log | grep ERROR | grep camera | wc -l</code><br><code>grep 词</code> 只放行含这个词的行，<code>wc -l</code> 数行数。逐段接上，看哪些行被拦下。<br>另外两个常用的：<code>tail -f 文件</code> 盯着新写进来的行，<code>命令 &gt; 文件</code> 把输出存盘（会<b>覆盖</b>原文件，追加用 <code>&gt;&gt;</code>）。',
        bodyS: '淘米：倒进来一盆，第一道筛子挡掉石子，第二道挡掉碎米，最后数一数还剩几粒。每道筛子只干一件事，<b>接起来</b>就很能干。<br>画面左边是一整份日志。每接一道筛子，被挡下的行就变淡。最后那一格只吐出一个数字。',
        one: 'grep 筛选、wc 计数，用 | 接起来。', next: '换个终端再跑同一条命令，还认得吗？',
        mis: '把 > 当成"追加"——它会先清空文件。辛苦跑一小时的日志可能就这样没了。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'n', label: '接到第几段', opts: [[1, 'cat'], [2, '+ grep ERROR'], [3, '+ grep camera'], [4, '+ wc -l']], val: 3 }],
        draw(g, s, t) {
          const F = [() => true, q => q.k === 'ERROR', q => q.n === 'camera'], cmd = ['cat run1.log', '| grep ERROR', '| grep camera', '| wc -l'], pass = q => F.slice(0, s.n).every(f => f(q)), kc = { INFO: 'mut', WARN: 'gold', ERROR: 'red' }, kp = LOG.filter(pass);
          cmd.forEach((c, i) => { const x = 1.3 + i * 2.46, on = i < s.n; g.box(x, 7.45, 2.25, .62, c, { c: on ? 'orange' : 'line', w: on ? 3 : 1.2, fs: 14, tc: on ? 'ink' : 'mut' }); if (i) g.arrow(x - 1.42, 7.45, x - 1.14, 7.45, { c: on ? 'orange' : 'line', w: 3 }); });
          g.rect(.2, .5, 5.9, 6.35, { fill: 'panel', c: 'line', w: 1.5, r: 10 }); LOG.forEach((q, i) => { const ok = pass(q), y = 6.55 - i * .385, k = ok ? 1 : 1 - .78 * seg(t, .3 + i * .05, .8 + i * .05); if (ok && s.n > 1) g.rect(.28, y - .18, 5.74, .36, { fill: 'green', fa: .14, c: null, r: 4 }); g.text(.4, y, q.t, { align: 'left', mono: 1, fs: 12.5, c: kc[q.k], bg: false, a: k, max: 5.6 * g.ux }); });
          g.arrow(6.25, 3.7, 6.75, 3.7, { c: 'orange', w: 4 }); g.rect(6.9, .5, 2.95, 6.35, { fill: 'panel', c: 'green', w: 2, r: 10 }); g.text(8.37, 6.45, '最后吐出来的', { bold: 1, c: 'green', fs: 14, bg: false }); if (s.n === 4) { g.text(8.37, 3.8, kp.length, { fs: 52, bold: 1, bg: false }); g.text(8.37, 2.6, '行', { fs: 16, c: 'mut', bg: false }); } else { g.text(8.37, 3.8, `${kp.length} 行`, { fs: 30, bold: 1, bg: false }); g.text(8.37, 2.9, `共 ${LOG.length} 行进来`, { fs: 13, c: 'mut', bg: false }); }
        }
      },
      {
        sec: 'B 进程', title: '环境变量：一张"名字 = 值"的表',
        g: { q: '你在终端 A 里执行了 source /opt/ros/jazzy/setup.bash，ros2 命令能用了。新开一个终端 B，直接打 ros2，会怎样？', o: ['能用，因为软件已经装好了', '提示找不到这个命令', '能用，但第一次要等几秒'], a: 1, why: 'source 改的是终端 A 这个进程自己的环境变量。B 是另一个进程，两边互不影响。想每次都有，就写进 ~/.bashrc。' },
        why: ['上一步的命令都在一个终端里。项目里你会同时开五六个。', '搞懂变量传给谁，能省下最常见的一类"昨天还好好的"。', '日常：游戏开局前调好的音量和按键设置｜工业现场：同一份程序靠环境变量区分该连哪台机器人'],
        q: '换个终端再跑同一条命令，还认得吗？',
        body: '每个<b>进程</b>带着自己的一张"名字 = 值"表，叫<b>环境变量</b>。规则只有两条：<br>① 启动子进程时，把<b>导出过</b>（<code>export</code>）的变量<b>复制</b>一份给它。<br>② 之后各改各的，孩子改了不会传回父亲，兄弟之间也看不到。<br>所以 <code>bash env.sh</code> 白跑：变量设在一个孩子里，它一退出就没了。<code>source env.sh</code> 是让<b>当前</b>终端自己逐行执行，变量才留得下来。<br>装好的软件也要过这一关：终端找命令，只翻环境变量 <code>PATH</code> 里列的目录，<code>source setup.bash</code> 就是把 ROS 2 的目录加进去。',
        bodyS: '爸爸出门前给孩子抄了一张电话本。孩子在自己那张上改号码，<b>爸爸手里那张不会变</b>；隔壁邻居更是一个号码都没有。<br>画面里每个方框是一个终端或程序，里面那行就是它的小抄。先按 <code>bash env.sh</code> 再运行程序，看它拿到没有；再换 <code>source env.sh</code> 试一次。',
        one: '变量随进程走：复制给子进程，不回传，不外传。', next: '程序跑起来了，怎么让它停？',
        mis: '改了 ~/.bashrc 马上生效——它只在新开终端时执行。已经开着的终端要再 source 一次。',
        note: 'ROS 2 的安装路径里 jazzy 是发行版代号，换成你们装的那个。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [L.cmds('cmd', '操作', [['ROBOT=r1', s => { s.A = { v: 'r1', e: s.A.e }; s.m = s.A.e ? '改了值，仍然是导出状态' : '只在终端 A 里有，没有导出'; }], ['export ROBOT=r1', s => { s.A = { v: 'r1', e: true }; s.m = '已导出：以后启动的子进程会拿到一份拷贝'; }], ['bash env.sh', s => { s.k = 'sh'; s.kv = 'r1'; s.t0 = s.t; s.m = '子进程里设好了，但它马上退出，A 没有变'; }], ['source env.sh', s => { s.A = { v: 'r1', e: true }; s.k = ''; s.m = '终端 A 自己执行了脚本，变量留下来了'; }], ['在 A 里运行 python3 show.py', s => { s.k = 'py'; s.kv = s.A.e ? s.A.v : null; s.t0 = s.t; s.m = s.kv ? '拿到了拷贝' : 'KeyError：没拿到 ROBOT'; }], ['在 B 里运行 python3 show.py', s => { s.k = 'pyB'; s.kv = null; s.t0 = s.t; s.m = 'B 没有设过，什么都拿不到'; }], ['清空', s => { s.A = { v: null, e: false }; s.k = ''; s.m = 'env.sh 的内容：export ROBOT=r1'; }]])],
        init(s) { s.A = { v: null, e: false }; s.k = ''; s.m = 'env.sh 的内容：export ROBOT=r1'; s.t0 = 0; },
        draw(g, s, t) {
          const box = (x, y, n, v, e, c, a = 1) => { g.rect(x, y, 3.9, 2, { fill: 'panel', c, w: 2.5, r: 14, a }); g.text(x + .25, y + 1.6, n, { align: 'left', bold: 1, fs: 15, c, bg: false, a }); g.rect(x + .25, y + .3, 3.4, .85, { fill: v ? 'green' : 'line', fa: v ? .16 : .25, c: v ? 'green' : 'line', w: 1.5, r: 8, a }); g.text(x + 1.95, y + .73, v ? `ROBOT = ${v}${e ? '  已导出' : e === false ? '  未导出' : ''}` : 'ROBOT 不存在', { mono: 1, fs: 14, bold: !!v, bg: false, c: v ? 'green' : 'mut', a }); };
          if (s.locked) { box(.4, 5.2, '终端 A', null, null, 'blue'); box(5.7, 5.2, '终端 B', null, null, 'purple'); return; }
          box(.4, 5.2, '终端 A', s.A.v, s.A.e, 'blue'); box(5.7, 5.2, '终端 B', null, null, 'purple'); g.line(5, 1.6, 5, 7.4, { c: 'line', w: 2, dash: true });
          if (s.k) { const u = t - s.t0, B = s.k === 'pyB', x = B ? 5.7 : .4, gone = s.k === 'sh' && u > 2.4; g.arrow(x + 1.95, 5.1, x + 1.95, 4.05, { c: s.kv && s.k !== 'sh' ? 'green' : 'mut', w: 3 }); g.text(x + 2.1, 4.55, s.k === 'sh' ? '启动子进程' : s.kv ? '复制一份' : '没东西可复制', { align: 'left', fs: 13, c: 'mut' }); box(x, 1.95, s.k === 'sh' ? '子进程 bash env.sh' : '子进程 show.py', s.kv, undefined, gone ? 'gray' : 'orange', gone ? .35 : 1); if (gone) g.text(x + 1.95, 1.6, '已退出，变量跟着消失', { c: 'red', bold: 1, fs: 14 }); }
          g.text(5, .75, s.m, { bold: 1, fs: 16, c: /KeyError|没有变|拿不到/.test(s.m) ? 'red' : 'orange' });
        }
      },
      {
        sec: 'B 进程', title: 'Ctrl+C 和 kill -9：两种停法',
        g: { q: '控制程序每 0.05 秒给底盘发一次"前进 0.5 m/s"。底盘没加任何保护，你用 kill -9 强行结束这个程序。5 秒后小车在哪？', o: ['停在强行结束程序的地方', '又往前开了约 2.5 米', '往前滑几厘米就自己停住'], a: 1, why: '底盘只认最后收到的那条指令。kill -9 不给程序收尾的机会，"发一条零速度"那行代码没执行，小车照 0.5 m/s 又开 5 秒，就是 2.5 米。' },
        q: '程序跑起来了，怎么让它停？',
        body: '操作系统用<b>信号</b>通知进程：<ul><li><code>Ctrl+C</code> 发 SIGINT：程序可以捕获它，先收尾（发零速度、关文件）再退出</li><li><code>kill -9 编号</code> 发 SIGKILL：系统直接抹掉进程，<b>收尾代码不会执行</b></li></ul>查编号用 <code>ps aux | grep 名字</code>。所以有两件事都要做：控制程序在退出前发零速度；底盘自己有<b>看门狗</b>，超过规定时间没收到新指令就停。第 8 章会专门讲。',
        bodyS: '对司机说"到站停车"，他会打灯、靠边、拉手刹。把司机<b>瞬间变没</b>，车还挂着挡往前走。<br>画面里两种停法各试一次。再打开"底盘看门狗"：它像副驾驶，<b>半秒没听到司机说话就自己踩刹车</b>。有了它，程序怎么死都不要紧。',
        one: 'SIGINT 能收尾，SIGKILL 不能；真机上必须有看门狗兜底。', next: '程序会跑会停了。改坏了代码，怎么回到昨天的样子？',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'wd', label: '底盘看门狗', opts: [[0, '没有'], [1, '0.5 秒没指令就停']], val: 0 }, { type: 'button', label: 'Ctrl+C', on: s => { if (s.st === 'run') { s.st = 'int'; s.t1 = s.T; } } }, { type: 'button', label: 'kill -9', on: s => { if (s.st === 'run') { s.st = 'dead'; s.t1 = s.T; } } }, { type: 'button', label: '重新启动', on: s => { s.st = 'run'; s.x = 1; s.v = 0; s.T = 0; s.log = null; s.auto = 1; s.cmd = .5; s.x1 = null; } }],
        init(s) { s.st = 'run'; s.x = 1; s.v = 0; s.T = 0; s.last = 0; s.cmd = .5; s.x1 = null; },
        draw(g, s, t, dt) {
          L.tick(s, dt, .01, h => { s.T += h; if (!s.auto && s.st === 'run' && s.T > 3) { s.st = 'dead'; s.t1 = s.T; } if (s.st === 'run') { s.cmd = .5; s.last = s.T; } else if (s.st === 'int') { s.cmd = 0; s.last = s.T; } if (s.wd && s.T - s.last > .5) s.cmd = 0; const goal = s.hit ? 0 : s.cmd; s.v += clamp(goal - s.v, -1.5 * h, 1.5 * h); s.x += s.v * h * 1.6; s.hit = s.x > 8.35; if (s.hit) { s.x = 8.35; s.v = 0; } });
          const alive = s.st === 'run', y = 2.35; g.line(.3, y - .52, 9.7, y - .52, { c: 'mut', w: 2 }); g.rect(8.85, y - .52, .45, 2, { fill: 'gray', c: 'ink', w: 2 }); g.text(9.07, y + 1.75, '墙', { bold: 1 }); L.bot(g, s.x, y, 0, { R: .5, c: s.hit ? 'red' : 'blue' }); if (s.v > .02) g.arrow(s.x + .6, y, s.x + .6 + s.v * 2, y, { c: 'orange', w: 4, label: `${fmt(s.v, 1)} m/s`, lk: .5, lo: -16 });
          if (s.st !== 'run' && s.x1 == null) s.x1 = s.x; if (s.hit) g.text(6.2, y + 1.05, '撞墙：底盘还在执行最后一条指令', { bold: 1, c: 'red', fs: 17 }); else if (s.x1 != null) g.text(5, y + 1.05, `程序结束后又走了 ${fmt((s.x - s.x1) / 1.6, 1)} m`, { bold: 1, fs: 16, c: 'orange' });
          g.rect(.4, 4.75, 4.2, 2.7, { fill: 'panel', c: alive ? 'green' : 'red', w: 2.5, r: 14 }); g.text(2.5, 7.05, '控制程序（进程 4711）', { bold: 1, bg: false }); g.text(2.5, 6.3, alive ? '运行中：每 0.05 秒发一次 0.5 m/s' : s.st === 'int' ? '收到 SIGINT：先发零速度，再退出' : '被 SIGKILL 抹掉，来不及发零速度', { fs: 13.5, bg: false, c: alive ? 'green' : s.st === 'int' ? 'orange' : 'red', max: 4 * g.ux }); g.text(2.5, 5.45, alive ? '●' : '✕', { fs: 26, c: alive && (t * 4) % 1 < .5 ? 'green' : alive ? 'line' : 'red', bg: false });
          g.rect(5.4, 4.75, 4.2, 2.7, { fill: 'panel', c: 'blue', w: 2.5, r: 14 }); g.text(7.5, 7.05, '底盘控制器', { bold: 1, bg: false }); const age = Math.max(0, s.T - s.last), cut = s.wd && age > .5; g.text(7.5, 6.35, `最后指令：${fmt(cut ? 0 : s.cmd || 0, 1)} m/s`, { fs: 15, bg: false }); g.text(7.5, 5.75, `已经 ${fmt(age, 1)} 秒没有新指令`, { fs: 13.5, bg: false, c: age > .5 ? 'red' : 'mut' }); g.text(7.5, 5.15, s.wd ? (cut ? '看门狗触发，停车' : '看门狗：待命') : '没有看门狗', { fs: 13.5, bold: 1, bg: false, c: cut ? 'green' : s.wd ? 'blue' : 'mut' }); if (alive) { const u = (t * 2) % 1; g.dot(4.6 + .8 * u, 6.1, { r: 5, c: 'orange' }); } g.arrow(4.65, 6.1, 5.35, 6.1, { c: alive ? 'orange' : 'line', w: 2.5 });
          g.text(5, .75, '不操作的话，第 3 秒会自动 kill -9 一次', { fs: 13, c: 'mut', a: s.auto ? 0 : 1 });
        }
      },
      {
        sec: 'C Git 基础', title: '三个区：改了、选中、存下',
        g: { q: '改了 a.py，执行 git add a.py，然后又改了一次 a.py，接着 git commit。提交里存的是哪一版？', o: ['第二次改完的最新版本', '两版都会存进去', 'add 时的那一版'], a: 2, why: 'commit 封存的是暂存区。第二次修改只在工作目录里，要再 add 一次才会进去。' },
        why: ['上一步只会让程序停，不会让代码"倒带"。', '每个能工作的状态都留一张快照，改坏了随时回去。', '日常：游戏打 Boss 之前先存档｜工业现场：现场出问题，第一句话就是"跑的是哪个提交？"'],
        q: '改坏了代码，怎么回到昨天的样子？',
        body: '<b>Git</b> 把一份文件分在三处：<ul><li><b>工作目录</b>：你正在编辑的</li><li><b>暂存区</b>：打算放进下一次快照的，<code>git add 文件</code></li><li><b>仓库</b>：已经封存的提交，<code>git commit -m "说明"</code></li></ul><code>git status</code> 告诉你三处差在哪，<code>git restore 文件</code> 用暂存区的版本盖掉工作目录的改动。画面里的数字是文件版本号，三处不一样就标红。',
        bodyS: '寄快递：桌上摊着一堆东西（工作目录），挑几样放进箱子（暂存区），封箱贴单（提交）。<b>封箱之后又从桌上改了一样，箱子里的不会变</b>。<br>点按钮让文件在三格之间流动。连着"改、add、再改、commit"走一遍，看箱子里装的是第几版。',
        one: 'commit 存的是暂存区；add 之后再改，要再 add。', next: '两个人同时改，怎么不互相踩？',
        mis: '把录包、数据集、模型权重都提交进去——Git 会永远记住每一版大文件，仓库很快没法克隆。大文件放共享盘，仓库里用 .gitignore 挡掉，只记下载方法。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [L.cmds('cmd', '操作', [['改 control.py', s => { s.f[0].w = ++s.f[0].n; s.m = ['编辑器里改了 control.py', 'ink']; }], ['改 config.yaml', s => { s.f[1].w = ++s.f[1].n; s.m = ['编辑器里改了 config.yaml', 'ink']; }], ['git add control.py', s => { s.f[0].i = s.f[0].w; s.m = ['control.py 当前这一版放进暂存区', 'green']; }], ['git add -A', s => { s.f.forEach(f => { f.i = f.w; }); s.m = ['所有改动放进暂存区', 'green']; }], ['git commit', s => { const ch = s.f.filter(f => f.i !== f.h); if (!ch.length) { s.m = ['没有暂存的改动，提交不会产生', 'red']; return; } s.f.forEach(f => { f.h = f.i; }); s.nc++; s.m = [`新提交 #${s.nc}，包含：${ch.map(f => f.nm + ' v' + f.h).join('，')}`, 'green']; }], ['git restore control.py', s => { s.f[0].w = s.f[0].i; s.m = ['丢掉工作目录里的改动，回到暂存区那版', 'orange']; }]])],
        init(s) { s.f = [{ nm: 'control.py', w: 2, i: 1, h: 1, n: 2 }, { nm: 'config.yaml', w: 1, i: 1, h: 1, n: 1 }]; s.nc = 1; s.m = ['control.py 已经改过一次，还没 add', 'ink']; },
        draw(g, s) {
          const Z = [['工作目录', 'w', 'blue'], ['暂存区', 'i', 'orange'], ['仓库（最新提交）', 'h', 'green']]; Z.forEach(([n, k, c], j) => { const x = .3 + j * 3.25; g.rect(x, 3.15, 2.9, 4.3, { fill: 'panel', c, w: 2.5, r: 14 }); g.text(x + 1.45, 7.05, n, { bold: 1, c, fs: 16, bg: false }); s.f.forEach((f, i) => { const y = 5.75 - i * 1.5, df = (k === 'w' && f.w !== f.i) || (k === 'i' && f.i !== f.h); g.rect(x + .25, y - .55, 2.4, 1.1, { fill: df ? 'red' : c, fa: .13, c: df ? 'red' : c, w: df ? 3 : 1.5, r: 9 }); g.text(x + 1.45, y + .2, f.nm, { mono: 1, fs: 13, bg: false }); g.text(x + 1.45, y - .22, 'v' + f[k], { bold: 1, fs: 18, bg: false, c: df ? 'red' : c }); }); });
          g.arrow(3.22, 5.1, 3.53, 5.1, { c: 'orange', w: 4 }); g.arrow(6.47, 5.1, 6.78, 5.1, { c: 'green', w: 4 }); g.text(3.4, 7.75, 'git add', { mono: 1, fs: 13, c: 'orange', bold: 1 }); g.text(6.6, 7.75, 'git commit', { mono: 1, fs: 13, c: 'green', bold: 1 });
          const a = s.f.filter(f => f.i !== f.h).map(f => f.nm), b = s.f.filter(f => f.w !== f.i).map(f => f.nm); L.term(g, .3, 2.85, 9.4, 1.95, 'git status', a.length || b.length ? [['已暂存，等待提交：' + (a.join('  ') || '（无）'), a.length ? 'green' : 'mut'], ['改了但没暂存：' + (b.join('  ') || '（无）'), b.length ? 'red' : 'mut']] : [['nothing to commit, working tree clean', 'mut']], { fs: 14 }); g.text(5, .42, s.m[0], { bold: 1, fs: 15, c: s.m[1] });
        }
      },
      {
        sec: 'C Git 基础', title: '分支只是一个会动的标签',
        q: '两个人同时改，怎么不互相踩？',
        body: '每次<b>提交</b>记着自己的父提交，串起来就是一张图。<b>分支</b>是贴在某次提交上的标签，新提交时，脚下的标签往前挪。<br><code>git switch -c feature</code> 新贴一个标签并站上去，开销几乎为零。<br>回到 main 后 <code>git merge feature</code>：main 没有自己的新提交 → <b>快进合并</b>，只挪标签；两边都有新提交 → 生成一个<b>有两个父亲</b>的合并提交。用按钮把两种情况都做出来。',
        bodyS: '写小说：主线写到第 3 章，你想试一个不同的结局。复印全书太费事，<b>在第 3 章夹一张书签</b>，从那里另起一行写就行。<br>满意了再并回主线。主线这期间没动过，直接把"主线"书签挪到新结局；主线也写了新内容，就要多写一章把两条线接起来。',
        one: '分支 = 指向提交的标签；合并 = 快进，或新增一个双亲提交。', next: '两边改了同一行，Git 听谁的？',
        mis: '开分支会把代码复制一份——没有复制，只多了一个指针。所以每个小功能都可以开一个分支，合完就删。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [L.cmds('cmd', '操作', [['git commit', G.commit], ['git switch -c feature', G.branch], ['git switch main', s => G.sw(s, 'main')], ['git switch feature', s => G.sw(s, 'feature')], ['git merge feature', G.merge], ['重来', gitNew]].map(([label, f]) => [label, s => { s.man = 1; f(s); }]))],
        init(s) { gitNew(s); s.k = 0; },
        draw(g, s, t) {
          const D = [G.branch, G.commit, G.commit, x => G.sw(x, 'main'), G.commit, G.merge]; if (!s.man && !s.locked && s.k < D.length && t > 1 + s.k * 1.1) D[s.k++](s);
          const X = i => .8 + i * Math.min(1.05, 8.6 / Math.max(1, s.C.length - 1)), Y = l => l ? 5.6 : 3.5; g.text(.2, g.narrow ? 7.6 : 6.75, '每个圆 = 一次提交，箭头指向父提交', { align: 'left', c: 'mut', fs: 13 });
          s.C.forEach((c, i) => c.p.forEach((p, k) => g.edge(X(i), Y(c.l), X(p), Y(s.C[p].l), { r: 20, c: k ? 'purple' : 'mut', w: 2.5 }))); s.C.forEach((c, i) => g.node(X(i), Y(c.l), 'c' + i, { r: 19, c: c.p.length > 1 ? 'purple' : c.l ? 'blue' : 'orange', w: 3, fs: 14 }));
          const tag = (n, c, up) => { const i = s.ref[n]; if (i == null) return; const l = s.C[i].l, y = Y(l) + (up ? 1 : -1), on = s.cur === n; g.arrow(X(i), y - (up ? .22 : -.22), X(i), Y(l) + (up ? .32 : -.32), { c, w: 2.5 }); g.rect(X(i) - .62, y - .24, 1.24, .5, { fill: c, fa: on ? .9 : .18, c, w: 2, r: 8 }); g.text(X(i), y, n, { bold: 1, fs: 14, bg: false, c: on ? 'white' : c }); if (on) g.text(X(i), y + (up ? .48 : -.5), 'HEAD', { fs: 12, bold: 1, c }); };
          tag('main', 'orange', false); tag('feature', 'blue', true); g.text(5, .8, s.msg[0], { bold: 1, fs: 16, c: s.msg[1] });
        }
      },
      {
        sec: 'D 协作', title: '合并冲突：两边都动了同一处',
        q: '两边改了同一行，Git 听谁的？',
        body: '<b>三方合并</b>拿三份文件比：共同祖先 B、你的 O、对方的 T。逐处判断（紧挨着的几行算<b>一处</b>）：<ul><li>只有一边改了 → 用改过的那边</li><li>两边改得一样 → 就用它</li><li>两边改得不同 → <b>冲突</b>，交给人</li></ul>Git 会在文件里插入<b>冲突标记</b>：<code>&lt;&lt;&lt;&lt;&lt;&lt;&lt;</code> 到 <code>=======</code> 是你的，到 <code>&gt;&gt;&gt;&gt;&gt;&gt;&gt;</code> 是对方的。解决办法：和对方商量，改成正确的内容，<b>删掉三行标记</b>，再 <code>git add</code>、<code>git commit</code>。',
        bodyS: '两个人各拿一份同样的菜单去改。你改了汤，他改了甜点，合起来没问题。可你把汤改成番茄，他把<b>同一道汤</b>改成南瓜，秘书没法替你们决定，只能两个都写上，画个框送回来。<br>切换画面里的情况，看哪一行会被框起来。',
        one: '只有"同一处、改法不同"才冲突，由人决定留什么。', next: '合完之后出了问题，怎么知道是哪一次弄坏的？',
        ex: { q: '三个参数在文件里彼此隔着几行没动过的内容。祖先：<code>v: 0.5 / kp: 1.0 / hz: 20</code>。你改成 <code>v: 0.5 / kp: 1.5 / hz: 20</code>，对方改成 <code>v: 0.8 / kp: 1.5 / hz: 10</code>。三方合并结果？', s: ['v：只有对方改 → 0.8', 'kp：两边都改成 1.5，相同 → 1.5', 'hz：只有对方改 → 10'], a: '<code>v: 0.8 / kp: 1.5 / hz: 10</code>，没有冲突。如果这三行紧挨着，Git 会当成一处：两边改得不同，报冲突' },
        mis: '没有冲突就等于合对了——Git 只比文字，不懂含义。你把函数改名，他新写了一处调用旧名字的代码，合并一路绿灯，运行就报错。所以合并后要跑测试。',
        note: 'Git 按"块"比较：两边的改动之间至少隔着一行没动过的内容，才会分开判断；紧挨着就算同一处。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'm', label: '两边改了什么', opts: [['diff', '不同的行'], ['same', '同一行，值不同'], ['eq', '同一行，值相同']], val: 'same' }],
        draw(g, s, t) {
          const B = ['max_speed: 0.5', 'kp: 1.0', 'rate_hz: 20', 'frame: base_link'], O = B.slice(), T = B.slice(); O[1] = 'kp: 1.5'; if (s.m === 'diff') T[3] = 'frame: base_footprint'; else T[1] = s.m === 'eq' ? 'kp: 1.5' : 'kp: 0.8';
          const out = [], cf = []; B.forEach((b, i) => { if (O[i] === T[i]) out.push([O[i], O[i] !== b ? 'green' : 'ink']); else if (O[i] === b) out.push([T[i], 'purple']); else if (T[i] === b) out.push([O[i], 'blue']); else { cf.push(i); out.push(['<<<<<<< HEAD', 'red', 'red'], [O[i], 'blue', 'red'], ['=======', 'red', 'red'], [T[i], 'purple', 'red'], ['>>>>>>> feature', 'red', 'red']); } });
          const mk = (A, c) => A.map((l, i) => l === B[i] ? l : [l, c, c]), k = seg(t, .6, 1.4), nw = g.narrow;
          if (nw) { /* 手机：三份文件只列可能不同的两行，排成小表，把高度让给合并结果 */
            g.rect(.15, 5.55, 9.7, 2.35, { fill: 'panel', c: 'line', w: 1.5, r: 10 }); g.text(.35, 7.58, '另两行三份相同', { align: 'left', fs: 12, c: 'mut', bg: false }); g.text(3.1, 7.58, 'kp', { align: 'left', mono: 1, fs: 13, c: 'mut', bg: false }); g.text(5.3, 7.58, 'frame', { align: 'left', mono: 1, fs: 13, c: 'mut', bg: false });
            [['祖先 B', B, 'ink'], ['你的 O', O, 'blue'], ['对方 T', T, 'purple']].forEach(([n, A, c], i) => { const y = 7.03 - i * .56; g.text(.35, y, n, { align: 'left', bold: 1, fs: 14, c, bg: false }); [[1, 3.1], [3, 5.3]].forEach(([j, x]) => { const d = A[j] !== B[j]; g.text(x, y, A[j].split(': ')[1], { align: 'left', mono: 1, fs: 14, bold: d, c: d ? c : 'ink', bg: false }); }); });
          } else { L.term(g, .1, 7.85, 3.2, 2.4, '你的 O（HEAD）', mk(O, 'blue'), { fs: 16, c: 'blue' }); L.term(g, 3.4, 7.85, 3.2, 2.4, '共同祖先 B', B, { fs: 16 }); L.term(g, 6.7, 7.85, 3.2, 2.4, '对方的 T（feature）', mk(T, 'purple'), { fs: 16, c: 'purple' }); }
          if (k > .5) { if (!nw) { g.arrow(1.7, 5.4, 2.4, 4.6, { c: 'blue', w: 3 }); g.arrow(5, 5.4, 5, 5, { c: 'mut', w: 3 }); g.arrow(8.3, 5.4, 7.6, 4.6, { c: 'purple', w: 3 }); } else g.arrow(5, 5.52, 5, 5.22, { c: 'mut', w: 3 });
            L.term(g, nw ? .15 : 2, nw ? 5.15 : 4.95, nw ? 9.7 : 6, nw ? 4.55 : 4.4, cf.length ? '合并结果：有冲突，等人处理' : '合并结果：自动完成', out, { fs: nw ? (cf.length ? 15 : 17) : cf.length ? 19 : 22, lh: cf.length ? (nw ? 1.35 : 1.55) : 2, c: cf.length ? 'red' : 'green' }); g.text(5, .22, { diff: '改在不同的行，各取所改', same: '同一行，一个 1.5 一个 0.8，机器不敢替你选', eq: '两边碰巧改得一样，不算冲突' }[s.m], { bold: 1, fs: 15, c: cf.length ? 'red' : 'green' }); }
        }
      },
      {
        sec: 'D 协作', title: '二分查找：揪出弄坏它的那次提交',
        g: { q: '两周前还好好的，中间有 100 次提交，现在小车会画龙。每次检查要跑一遍测试。最多要试几次就一定能找到弄坏它的那次提交？', o: ['大约 50 次', '大约 7 次', '大约 100 次'], a: 1, why: '每试一次中间那个，范围就减半：100→50→25→13→7→4→2→1，7 次。' },
        q: '合完出了问题，怎么知道是哪一次弄坏的？',
        body: '已知最老的提交是好的，最新的是坏的。每次检查中间那个：坏的，说明祸根在它或更早；好的，说明在它之后。\\(N\\) 个候选最多要试 \\[\\lceil\\log_2 N\\rceil\\ \\text{次}\\]<code>git bisect start</code>，<code>git bisect bad</code>，<code>git bisect good 旧提交</code>，之后每测一次回答 good 或 bad，Git 会自动跳到下一个该测的。有自动测试时，<code>git bisect run 脚本</code> 连人都不用守着。',
        bodyS: '一串 100 个灯泡，某一个之后全灭了。从头一个个查太慢。<b>掰中间那个看亮不亮</b>：亮，坏的在后半；不亮，在前半。每次扔掉一半。<br>看画面：黄框是还有嫌疑的范围，每试一次就缩一半。拖动"真凶位置"，次数几乎不变。',
        one: '每次砍掉一半，100 次提交最多试 7 次。', next: '能不能在合进主线之前就把问题挡下来？',
        ex: { q: '一次真机测试要 15 分钟，中间有 60 次提交。逐个倒着查最坏要多久？二分呢？', s: ['逐个：\\(60\\times15=900\\) 分钟 = 15 小时', '二分：\\(\\lceil\\log_2 60\\rceil=6\\) 次，\\(6\\times15=90\\) 分钟'], a: '15 小时对 1.5 小时' },
        mis: '一次提交塞进两百处修改——二分只能指到"哪一次提交"。提交越小，指得越准。',
        note: '要求"坏了以后一直坏"。如果故障时有时无，每个点要多测几次才能下判断。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'N', label: '提交数 N', min: 8, max: 120, step: 1, val: 100 }, { k: 'q', label: '真凶位置', min: 0, max: 1, step: .01, val: .64, fmt: v => Math.round(v * 100) + '%' }],
        draw(g, s, t) {
          const N = s.N, bad = 1 + Math.round(s.q * (N - 1)); let lo = 0, hi = N; const H = []; while (hi - lo > 1) { const m = Math.floor((lo + hi) / 2), b = m >= bad; H.push([m, b, lo, hi]); if (b) hi = m; else lo = m; } s.H = H; s.bad = bad;
          const k = s.locked ? 0 : Math.min(H.length, Math.floor(t / .9)), C = 20, R = Math.ceil(N / C), P = i => [.55 + ((i - 1) % C) * .47, 7.3 - Math.floor((i - 1) / C) * .55], cur = k < H.length ? H[k] : null, l = k ? (H[k - 1][1] ? H[k - 1][2] : H[k - 1][0]) : 0, h = k ? (H[k - 1][1] ? H[k - 1][0] : H[k - 1][3]) : N;
          range(N, i => i + 1).forEach(i => { const [x, y] = P(i), sus = i > l && i <= h; if (sus && !s.locked) g.rect(x - .22, y - .26, .44, .52, { fill: 'yellow', fa: .35, c: null, r: 3 }); g.dot(x, y, { r: 7, c: sus || s.locked ? 'gray' : i <= l ? 'green' : 'red', a: sus ? 1 : .45 }); }); H.slice(0, k).forEach(([m, b], j) => { const [x, y] = P(m); g.dot(x, y, { r: 10, c: b ? 'red' : 'green', ring: 'white' }); g.text(x, y, j + 1, { c: 'white', bold: 1, fs: 12, bg: false }); }); if (cur && !s.locked) { const [x, y] = P(cur[0]); g.circle(x, y, .24 + .05 * Math.sin(t * 8), { c: 'orange', w: 3.5 }); }
          const y0 = 7.3 - R * .55; if (k === H.length && !s.locked) { const [x, y] = P(bad); g.circle(x, y, .3, { c: 'red', w: 4 }); }
          g.text(5, y0 - .15, s.locked ? `${N} 次提交，从旧到新` : k < H.length ? `第 ${k + 1} 次：测第 ${cur[0]} 号，还剩 ${h - l} 个嫌疑` : `试了 ${H.length} 次，抓到第 ${bad} 号`, { bold: 1, fs: 17, c: k === H.length ? 'red' : 'orange' });
          const w = 9, yb = y0 - 1; [[0, N], ...H.map(([m, b, a, c]) => b ? [a, m] : [m, c])].slice(0, k + 1).forEach(([a, b], i) => { const y = yb - i * .3; if (y > .1) { g.rect(.5, y, w, .2, { fill: 'line', fa: .3, c: null, r: 2 }); g.rect(.5 + w * a / N, y, Math.max(.04, w * (b - a) / N), .2, { fill: 'orange', c: null, r: 2 }); } });
        },
        info: s => `理论上限 \\(\\lceil\\log_2 ${s.N}\\rceil=${Math.ceil(Math.log2(s.N))}\\) 次，这次用了 <b>${(s.H || []).length}</b> 次`
      },
      {
        sec: 'D 协作', title: '代码审查：四只眼睛看一遍',
        why: ['上一步是事后抓凶手，这一步是合入前拦下来。', '另一个人读一遍，既抓错，又让至少两个人懂这段代码。', '日常：寄出重要邮件前请同事看一眼｜工业现场：主线设了保护，没有别人批准就合不进去'],
        q: '能不能在合进主线之前就把问题挡下来？',
        body: '常见流程：主线 <code>main</code> 受保护，谁也不能直接推；每个改动开一个短分支，推上去，提一个<b>合并请求</b>（GitLab 叫 merge request（MR），GitHub 叫 pull request（PR））；自动测试通过、一名组员批准，才能合入。<br><b>代码审查</b>的重点：边界情况、单位和坐标系、正负号和条件方向、会不会堵住别的任务。画面里这段激光回调里藏着 <b>4 处</b>问题，点一下你怀疑的行。',
        bodyS: '自己写的作文，错别字读十遍也看不见，同桌扫一眼就挑出来了。代码也一样。<br>画面里是一段"看到近处有东西就停车"的程序，<b>藏了四个错</b>。像玩找茬一样点出可疑的行。点对了会告诉你为什么，点错了会变灰。',
        one: '小分支 + 自动测试 + 一人批准，主线才能一直可用。', next: '代码没问题，换台电脑却跑不起来。下一章：可复现的环境。',
        mis: '审查是挑刺、伤感情——评论针对代码，说清"会在什么情况下出错"，并给出建议。改动控制在两三百行以内，别人才看得完。',
        drag: '点画面里的代码行',
        knobs: [{ type: 'button', label: '全部揭晓', on: s => { CODE.forEach((c, i) => { if (c[1]) s.f[i] = 1; }); s.sel = 5; } }],
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        init(s) { s.f = {}; s.sel = null; },
        tap(g, s, [x, y]) { const i = Math.floor((7.1 - y) / .46); if (x > .2 && x < 9.8 && i >= 0 && i < CODE.length) { s.f[i] = 1; s.sel = i; } },
        draw(g, s) {
          g.rect(.2, 2.3, 9.6, 5.45, { fill: 'panel', c: 'line', w: 1.5, r: 12 }); g.text(.5, 7.45, 'safety_stop.py', { align: 'left', bold: 1, fs: 13, c: 'mut', bg: false });
          CODE.forEach(([l, why], i) => { const y = 7.1 - (i + .5) * .46, on = s.f[i]; if (on) g.rect(.3, y - .21, 9.4, .42, { fill: why ? 'red' : 'gray', fa: .18, c: null, r: 5 }); if (s.sel === i) g.rect(.3, y - .21, 9.4, .42, { c: why ? 'red' : 'gray', w: 2, r: 5 }); g.text(.55, y, i + 1, { fs: 12, c: 'mut', bg: false, mono: 1 }); g.text(1, y, l.replace(/ /g, '\u00a0'), { align: 'left', mono: 1, fs: 15, bg: false }); if (on) g.text(9.5, y, why ? '有问题' : '这行没问题', { align: 'right', fs: 13, bold: 1, bg: false, c: why ? 'red' : 'mut' }); });
          const n = CODE.filter((c, i) => c[1] && s.f[i]).length, w = s.sel != null ? CODE[s.sel][1] || '这一行本身没有问题，再找找' : '点一行试试：它在什么情况下会出错？'; g.text(5, 1.45, w.length > 34 ? w.slice(0, 34) + '\n' + w.slice(34) : w, { fs: 15, bold: 1, c: s.sel != null && CODE[s.sel][1] ? 'red' : 'mut' }); g.text(5, .45, n === 4 ? '四处全找到，可以写评论请对方修改' : `找到 ${n} / 4`, { bold: 1, fs: 15, c: n === 4 ? 'green' : 'orange' });
        }
      }
    ],
    quiz: [
      { q: '你在 <code>~/ros2_ws/src</code> 里，想回到 <code>~/ros2_ws</code>。用哪条？', o: ['cd ros2_ws', 'cd ..', 'pwd ..', 'ls ros2_ws'], a: 1, e: '<code>..</code> 是上一层。<code>cd ros2_ws</code> 会在 src 里面找一个叫 ros2_ws 的子目录，找不到。' },
      { q: '队友说："我跑了 <code>bash setup.sh</code>，里面有 export，可是变量还是没有。"原因是？', o: ['脚本里写 export 是不起作用的', '要重启电脑后变量才会生效', '需要用管理员权限运行脚本', '变量设在子进程里，没传回来'], a: 3, e: '子进程的改动不会传回来，它一退出变量就没了。<code>source setup.sh</code> 让当前终端自己执行。' },
      { q: '调试时程序卡死，Ctrl+C 没反应，机器人还在低速前进。最稳妥的第一个动作是？', o: ['按下硬件急停按钮', '多按几次 Ctrl+C', 'kill -9 结束进程', '拔掉电脑的网线'], a: 0, e: '先让机器安全，再处理软件。kill -9 之后底盘可能继续执行最后一条速度。' },
      { q: 'main 停在 c2，你从 c2 开出 feature 并提交了 c3、c4；期间没人动 main。合并后历史里多了几个提交？', o: ['1 个，一个新的合并提交', '2 个，两条分支各记一个', '0 个，main 直接前移', '没法提交，两边会先起冲突'], a: 2, e: 'c2 是 c4 的祖先，main 直接挪到 c4，这叫快进合并。只有两边都有新提交时才需要合并提交。' },
      { q: '祖先里 <code>kp: 1.0</code>；你没动这行，对方改成 <code>kp: 2.0</code>。合并结果是？', o: ['冲突', 'kp: 2.0', 'kp: 1.0', 'kp: 1.5'], a: 1, e: '只有一边改了，用改过的那边，不冲突。' },
      { q: '下面哪样东西不该提交进 Git？', o: ['launch 文件', 'README', '参数配置 config.yaml', '一段 8 GB 的录包'], a: 3, e: '大的二进制文件会让仓库永久变大。放到共享存储，在 README 里写清楚从哪里取、对应哪个提交。' }
    ],
    drills: [
      { q: '日志每行形如 <code>[时间] [级别] [节点] 内容</code>。写一条命令：统计 <code>run1.log</code> 里 lidar 节点的 WARN 有多少行，并把这些行<b>追加</b>保存到 <code>lidar_warn.txt</code>（可以分成两条写）。', en: 'Each log line has the form <code>[time] [level] [node] message</code>. Write a command that counts the WARN lines of the lidar node in <code>run1.log</code> and <b>appends</b> these lines to <code>lidar_warn.txt</code> (you may write it as two commands).', s: ['先筛级别再筛节点：<code>grep WARN run1.log | grep lidar</code>', '计数：在后面接 <code>| wc -l</code>', '保存用 <code>&gt;&gt;</code>，因为要求追加，用 <code>&gt;</code> 会覆盖'], a: '<code>grep WARN run1.log | grep lidar | wc -l</code>；<code>grep WARN run1.log | grep lidar &gt;&gt; lidar_warn.txt</code>' },
      { q: '历史：main 依次有 c0、c1。从 c1 开出 feature，在上面提交 c2、c3。切回 main 提交 c4，然后合并 feature 得到 c5。① 画图写出每个提交的父提交。② c5 之后 main、feature 各指向谁？③ 这时再合并一次 feature 会怎样？', en: 'History: main contains c0 and c1 in this order. Branch feature is created from c1 and receives commits c2 and c3. You switch back to main, commit c4, and then merge feature, which yields c5. (a) Draw the graph and state the parent(s) of every commit. (b) After c5, which commits do main and feature point to? (c) What happens if you merge feature once more?', s: ['c1 的父是 c0；c2 的父是 c1；c3 的父是 c2；c4 的父是 c1', '合并时 main 在 c4、feature 在 c3，互不为祖先，所以产生双亲提交：c5 的父是 c4 和 c3', '合并只移动脚下的标签 main，feature 不动', '再合并：c3 已经是 c5 的祖先，没有东西可合'], a: 'main → c5，feature → c3；再次合并显示 Already up to date' },
      { q: '组员把学习率、最高速度、话题名都写死在代码里，提交说明写"改了一些东西"，一次改了 900 行、涉及 5 个功能。请写出三条具体的审查意见，并说明各自会带来什么问题。', en: 'A team member hard-coded the learning rate, the maximum speed and the topic names, wrote "changed some stuff" as the commit message, and changed 900 lines covering 5 features in one go. Give three specific code review comments, and explain what problem each of these issues would cause.', s: ['拆分：900 行 5 个功能拆成 5 个合并请求。否则没人能认真看完，出错时二分法也只能指到这一大坨', '说明：写清"为什么改、怎么验证"，例如"限速从 0.8 降到 0.5：走廊测试时刹车距离不够"。否则三周后没人知道原因', '参数：速度、话题名移到配置文件或启动参数。否则换一台机器人就要改代码、重新审查'], a: '拆小、写清原因与验证方法、参数移出代码。意见要指出后果并给出做法' }
    ],
    summary: [
      { t: '命令行', d: '先弄清站在哪：pwd、ls、cd；用 | 接小命令' },
      { t: '环境变量', d: '导出后复制给子进程，不回传、不外传；source 才改当前终端' },
      { t: '信号', d: 'Ctrl+C 能收尾，kill -9 不能；真机要有看门狗' },
      { t: 'Git 三区', d: '工作目录 → 暂存区 → 仓库；commit 只存暂存区' },
      { t: '分支与合并', d: '标签前移是快进；两边都动了就三方合并，同处不同改才冲突' },
      { t: '二分定位', d: '提交越小，定位越准', f: '\\lceil\\log_2 N\\rceil' }
    ],
    read: [
      { b: 'progit', s: '第 2、3 章（Git Basics、Git Branching）', t: '把三个区、分支与合并在真仓库里走一遍' },
      { b: 'progit', s: '7.10 节 Debugging with Git', t: '看 git bisect 定位出错提交的完整用法' }
    ]
  });
})();
