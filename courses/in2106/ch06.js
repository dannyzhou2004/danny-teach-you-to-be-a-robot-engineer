/* IN2106 第 6 章：ROS 2（下）——坐标树、时间戳、同步、录包、可视化、命名、系统化排错 */
(function () {
  const { seg, clamp, fmt, range, rng } = LA, PI = Math.PI, L = window.LIB_in2106;
  const put = ([x, y, a], [u, v]) => [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)];
  const get = ([x, y, a], [X, Y]) => { const u = X - x, v = Y - y; return [u * Math.cos(a) + v * Math.sin(a), -u * Math.sin(a) + v * Math.cos(a)]; };
  const fr = (g, x, y, a, l, n, dx = 0, dy = 18, c = 'ink') => { g.arrow(x, y, x + l * Math.cos(a), y + l * Math.sin(a), { c: 'red', w: 3 }); g.arrow(x, y, x - l * Math.sin(a), y + l * Math.cos(a), { c: 'green', w: 3 }); if (n) g.text(x, y, n, { dx, dy, bold: 1, fs: 13, c }); };
  const xy = (p, k = 2) => `(${fmt(p[0], k)}, ${fmt(p[1], k)})`;
  /* 步 2 的坐标树 */
  const ND = { map: [5, 7.1], odom: [5, 5.75], base_link: [5, 4.4], laser: [2.4, 2.8], camera: [5, 2.8], imu: [7.6, 2.8] };
  /* 步 6 的话题清单：MB/s */
  const BAG = [['/image_raw', '640×480×3 字节 × 30 Hz', 27.648, 'red'], ['/image_raw/compressed', '约 50 kB × 30 Hz', 1.5, 'orange'], ['/scan', '720 个距离 × 4 字节 × 10 Hz', .0288, 'blue'], ['/odom', '约 0.72 kB × 50 Hz', .036, 'green'], ['/tf', '约 0.1 kB × 100 Hz', .01, 'purple']];
  /* 步 9 的排错游戏 */
  const FA = {
    down: ['驱动没启动', '机器人上根本没有 /lidar 节点', '启动驱动，再查它为什么退出：USB 权限、launch 里漏写'],
    name: ['话题名对不上', '驱动发 /front/scan，你听 /scan', '用重映射 -r scan:=front/scan 对齐'],
    qos: ['QoS 不兼容', '驱动尽力而为，你要求可靠', '订阅端改用 qos_profile_sensor_data'],
    dom: ['ROS_DOMAIN_ID 不同', '机器人在 7 号域，你在 0 号域', '两边 export 同一个 ROS_DOMAIN_ID'],
    clk: ['两台电脑时钟不同步', '机器人的钟快了 2 秒，查不到那么新的坐标变换', '用 chrony 之类的服务同步时钟']
  }, FK = Object.keys(FA);
  const OUT = {
    node: f => ['$ ros2 node list', ...(f === 'down' || f === 'dom' ? ['/avoid'] : ['/avoid', '/lidar'])],
    topic: f => ['$ ros2 topic list -t', ...(f === 'name' ? ['/front/scan [sensor_msgs/msg/LaserScan]'] : []), '/scan [sensor_msgs/msg/LaserScan]'],
    info: f => ['$ ros2 topic info /scan --verbose', ...(f === 'qos' || f === 'clk' ? ['发布者 1：/lidar', '  可靠性 BEST_EFFORT', '订阅者 1：/avoid', `  可靠性 ${f === 'qos' ? 'RELIABLE' : 'BEST_EFFORT'}`] : ['发布者 0', '订阅者 1：/avoid', '  可靠性 BEST_EFFORT'])],
    hz: f => ['$ ros2 topic hz /scan', f === 'qos' || f === 'clk' ? 'average rate: 10.0' : '（等了 10 秒，没有输出）'],
    robot: f => ['robot$ ros2 node list', ...(f === 'down' ? ['/avoid'] : f === 'dom' ? ['/lidar'] : ['/avoid', '/lidar'])],
    dom: f => ['$ echo $ROS_DOMAIN_ID', '0', 'robot$ echo $ROS_DOMAIN_ID', f === 'dom' ? '7' : '0'],
    log: f => ['/avoid 的日志：', ...(f === 'qos' ? ['[WARN] offering incompatible QoS.', '  Last incompatible policy: RELIABILITY'] : f === 'clk' ? ['[WARN] Lookup would require', '  extrapolation into the future.'] : ['[INFO] waiting for /scan …'])]
  };

  RCI.chapter(6, {
    title: 'ROS 2（下）：坐标、时间与排错', en: 'ROS 2 Frames, Time and Debugging',
    intro: { need: '第 5 章的节点、话题、QoS；会算二维旋转：转 90 度时 (1, 0) 变成 (0, 1)。', goals: ['把激光坐标系里的点手算到地图坐标系', '看懂坐标树，指出断开或多父亲的错误', '解释 map、odom、base_link 为什么要分三层', '算出时间戳对地图里点的位置有多大影响', '估算录包的大小，用同一段数据反复调试', '按固定顺序排查"收不到数据"'] },
    steps: [
      {
        sec: 'A 坐标树', title: '每个传感器都只说自己的话',
        why: ['第 5 章里数据流通了，可激光说"前方 1 米"，是谁的前方？', '把所有东西换算到同一个坐标系，才能放在一起用。', '日常：你说"我左手边"，得先知道你站哪、朝哪｜工业现场：手眼标定、多传感器融合的第一步'],
        q: '激光说"前面 2 米有障碍"，这是谁的前面？',
        body: '每个部件有自己的<b>坐标系</b>（frame）：<code>laser</code>、车身中心 <code>base_link</code>、房间 <code>map</code>。TF 记录相邻两个坐标系的位置和朝向，要换算就<b>一级一级乘上去</b>：先按激光装在车上的位置，再按车在房间里的位置。\\[p_{map}=R(\\theta)\\,p_{base}+t\\]拖动小车、障碍和朝向，看同一个点在三个坐标系里的三组数字。只动车时，哪组数字不变？',
        bodyS: '朋友打电话说"超市就在我左手边"。你想去，还得知道<b>他站在哪、脸朝哪</b>。知道了，"他的左边"才能变成地图上的一个点。<br>画面里那个橙点只有一个，可激光、车身、房间各报一组数字，都没说错。拖一拖小车，看谁的数字跟着变，谁的不变。',
        one: '同一个点，不同坐标系有不同数字；TF 负责换算。', next: '坐标系一多，它们之间怎么组织？',
        ex: { q: '车在地图 (2, 1)，朝向 90°。激光装在车身前方 0.2 m，方向和车一致。激光看到的点在自己的 (1, 0)。它在地图哪里？', s: ['先到车身：\\((1+0.2,\\ 0)=(1.2,\\ 0)\\)', '转 90°：\\((1.2,0)\\) 变成 \\((0,\\ 1.2)\\)', '加上车的位置：\\((2+0,\\ 1+1.2)=(2,\\ 2.2)\\)'], a: '(2, 2.2)' },
        note: '画面里 base_link 直接挂在 map 下，步骤 3 再加中间的 odom。实际用的是三维变换，朝向用四元数，道理相同。',
        drag: '拖动小车（蓝）和障碍（橙）',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'th', label: '车头朝向', min: -180, max: 180, step: 5, val: 30, unit: '°' }],
        init(s) { s.p = [2.8, 3]; s.q = [5.2, 5.6]; },
        draw(g, s) {
          const O = [.8, 1.1], a = s.th * PI / 180, B = [s.p[0], s.p[1], a], L0 = put(B, [.6, 0]), La = [...L0, a], pb = get(B, s.q), pl = get(La, s.q), pm = [s.q[0] - O[0], s.q[1] - O[1]]; s.pl = pl; s.pb = pb; s.pm = pm;
          g.rect(.8, 1.1, 5.7, 6, { c: 'line', w: 1.5, fill: 'panel', fa: .5 }); range(5, i => { g.line(O[0] + i + 1, 1.1, O[0] + i + 1, 7.1, { c: 'line', w: 1, a: .5 }); g.line(.8, O[1] + i + 1, 6.5, O[1] + i + 1, { c: 'line', w: 1, a: .5 }); }); fr(g, O[0], O[1], 0, .9, 'map', 14, 18);
          g.line(L0[0], L0[1], s.q[0], s.q[1], { c: 'orange', w: 2, dash: true }); L.bot(g, s.p[0], s.p[1], a, { R: .42, a: .35 }); fr(g, s.p[0], s.p[1], a, .85, 'base_link', 0, 34, 'blue'); g.rect(L0[0] - .1, L0[1] - .1, .2, .2, { fill: 'purple', c: null }); fr(g, L0[0], L0[1], a, .45, 'laser', 0, -20, 'purple'); g.dot(s.q[0], s.q[1], { r: 9, c: 'orange' });
          [['laser 里', pl, 'purple', 6.3], ['base_link 里', pb, 'blue', 4.2], ['map 里', pm, 'green', 2.1]].forEach(([n, p, c, y], i) => { g.box(8.35, y, 2.7, 1.15, xy(p), { sub: n, c, w: 3, fs: 18, tc: c }); if (i) g.arrow(8.35, y + 1.45, 8.35, y + .62, { c: 'mut', w: 3 }); g.text(8.35, y + 1.03, ['', '加上安装位置 0.6 m', `转 ${s.th}°，再加车的位置`][i], { fs: 12.5, c: 'mut', dx: 0, dy: 0 }); });
          g.text(3.6, 7.5, '一个障碍，三组数字，说的是同一个点', { bold: 1, fs: 15, c: 'orange' }); g.text(5, .45, '红轴 = x（前），绿轴 = y（左），一格 1 m', { fs: 13, c: 'mut' });
          g.handle('p', s.p, { c: 'blue', min: [1.7, 2], max: [5.6, 6.2] }); g.handle('q', s.q, { c: 'orange', min: [1.2, 1.5], max: [6.2, 6.8] });
        }
      },
      {
        sec: 'A 坐标树', title: '一棵树：每个坐标系只有一个父亲',
        q: '坐标系一多，它们怎么组织？',
        body: '所有坐标系连成一棵<b>树</b>，每条边由某个节点发布。要查 A 到 B，TF 沿着树<b>先上后下</b>走一遍，把沿途的变换乘起来。树上任意两点只有一条路，所以答案唯一。<br>两种坏法：<ul><li><b>断边</b>：没人发布某条边，树裂成两棵</li><li><b>两个父亲</b>：两个节点都发布同一个子坐标系，结果来回跳</li></ul>点两个坐标系查变换，再切换故障。命令：<code>ros2 run tf2_ros tf2_echo map laser</code>、<code>ros2 run tf2_tools view_frames</code>（画出整棵树）。',
        bodyS: '家谱里找亲戚：我和表哥，先往上找到<b>共同的外婆，再往下</b>。只要家谱是一棵树，路就只有一条。<br>要是中间少了一代人的记录，就断了，查不出关系；要是一个孩子登记了两对父母，今天这么算、明天那么算，全乱了。点两个名字试试。',
        one: '一子一父，全树连通，才能查任意两点。', next: 'map 和车身之间，为什么还夹着一个 odom？',
        mis: '"多发一条边更保险"——同一个子坐标系有两个发布者时，位姿会在两个答案之间跳。常见于里程计节点和定位节点都发布 odom → base_link。',
        drag: '依次点两个坐标系',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'f', label: '故障', opts: [[0, '正常'], ['cut', '没人发 base_link → laser'], ['two', 'camera 有两个父亲'], ['typo', '代码里写成 lazer']], val: 0 }],
        init(s) { s.a = 'camera'; s.b = 'laser'; s.n = 0; },
        tap(g, s, [x, y]) { const k = Object.keys(ND).find(k => Math.abs(ND[k][0] - x) < 1 && Math.abs(ND[k][1] - y) < .55); if (k) { if (s.n % 2) s.b = k; else { s.a = k; } s.n++; } },
        draw(g, s, t) {
          const PA = { odom: 'map', base_link: 'odom', laser: s.f === 'cut' ? null : 'base_link', camera: 'base_link', imu: 'base_link' }, up = k => { const r = [k]; while (PA[k]) r.push(k = PA[k]); return r; }, A = up(s.a), B = up(s.b), c = A.find(k => B.includes(k)), way = c ? [...A.slice(0, A.indexOf(c) + 1), ...B.slice(0, B.indexOf(c)).reverse()] : [];
          Object.keys(PA).forEach(k => { const p = k === 'laser' && !PA[k] ? 'base_link' : PA[k], [x1, y1] = ND[p], [x2, y2] = ND[k], cut = !PA[k], on = way.includes(k) && way.includes(p); const dx = x2 - x1, dy = y2 - y1, L0 = Math.hypot(dx, dy), e = .42 / Math.abs(dy) * L0 / L0; g.arrow(x1 + dx * e, y1 + dy * e, x2 - dx * e, y2 - dy * e, { c: cut ? 'red' : on ? 'orange' : 'line', w: on ? 6 : 3, dash: cut }); if (cut) g.cross((x1 + x2) / 2, (y1 + y2) / 2, { c: 'red', r: 11, w: 5 }); });
          if (s.f === 'two') { g.line(5.6, 7.1, 9.2, 7.1, { c: 'red', w: 3 }); g.line(9.2, 7.1, 9.2, 1.95, { c: 'red', w: 3 }); g.line(9.2, 1.95, 5, 1.95, { c: 'red', w: 3 }); g.arrow(5, 1.95, 5, 2.4, { c: 'red', w: 3 }); g.text(8.3, 5.7, '另一个节点也在发\nmap → camera', { c: 'red', bold: 1, fs: 13, bg: true }); }
          Object.keys(ND).forEach(k => { const [x, y] = ND[k], sel = k === s.a || k === s.b; g.box(x, y, 1.9, .78, k, { c: sel ? 'orange' : 'blue', w: sel ? 4 : 2, fs: 15, tc: sel ? 'orange' : 'ink' }); }); if (way.length > 1) { const u = (t * .45) % 1 * (way.length - 1), i = Math.floor(u), f = u - i, p = ND[way[i]], q = ND[way[Math.min(i + 1, way.length - 1)]]; g.dot(p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, { r: 8, c: 'orange', ring: 1 }); }
          [['定位节点发', 6.42], ['轮式里程计发', 5.07], ['固定安装，静态发布', 3.75]].forEach(([n, y]) => g.text(1.2 + .4, y, n, { fs: 12.5, c: 'mut' }));
          const M = s.f === 'typo' ? ['"lazer" passed to lookupTransform argument … does not exist.', 'red', '名字对不上，差一个字母也不行'] : !c ? [`'${s.a}' 和 '${s.b}' … not part of the same tree`, 'red', '树断了：找没人发布的那条边'] : s.f === 'two' && way.includes('camera') ? [t % 1 < .5 ? 'camera 在车前 0.3 m' : 'camera 在房间门口', 'red', '两个答案轮流出现'] : [`${way.join(' → ')}`, 'green', s.a === s.b ? '自己到自己：不用换算' : `路径唯一，乘 ${way.length - 1} 次变换`]; g.text(5, 1.3, M[0], { bold: 1, fs: 15, c: M[1], mono: M[1] === 'red', max: 9.6 * g.ux }); g.text(5, .65, M[2], { fs: 15, c: 'mut', bold: 1 });
        }
      },
      {
        sec: 'A 坐标树', title: 'odom 平滑但会漂，map 准但会跳',
        why: ['上一步的树里，map 和 base_link 之间多了个 odom。', '把"平滑"和"准确"分给两条边，控制和规划各取所需。', '日常：数着步子走，和偶尔抬头看路牌｜工业现场：REP 105 规定了这三层的含义，Nav2 按它工作'],
        q: '为什么要夹一个 odom？',
        body: '<b>里程计</b>（odom → base_link）数轮子转了多少圈，每步都平滑，但误差<b>越积越大</b>。<b>定位</b>（例如 AMCL，即自适应蒙特卡洛定位；或 SLAM，即同时定位与建图）隔一会儿看一次地图，准，但每次修正会让位置<b>跳一下</b>。<br>TF 的办法：车在 odom 里永远平滑；定位只去修改 <b>map → odom</b> 这条边，等于把整张里程计坐标纸挪正。所以刹车、跟踪轨迹这类短时控制用 odom，"去 3 号门"这种全局目标用 map。',
        bodyS: '闭着眼数步子走路，每一步都很稳，走久了却会偏。隔一会儿睁眼看路牌，立刻知道真实位置，但心里的位置会<b>猛地一跳</b>。<br>画面里橙线是只数步子的，越走越歪；绿线是偶尔看路牌的，一直贴着真车，但有小折跳。下面两条曲线是各自的误差。关掉定位看看。',
        one: 'odom 管平滑，map 管准确，定位只改 map → odom。', next: '位置有了，那位置是"什么时候"的位置？',
        ex: { q: '里程计每米多算 2%，走 50 米后误差多大？定位每走 3 米修正一次，修正前最多差多少？', s: ['一直不修：\\(50\\times0.02=1\\) m', '每 3 米修一次：\\(3\\times0.02=0.06\\) m'], a: '1 m 对 6 cm' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'b', label: '转向多算', min: 0, max: 8, step: 1, val: 4, unit: '%' }, { type: 'chips', k: 'c', label: '定位修正', opts: [[1, '每 2.5 秒一次'], [0, '关掉']], val: 1 }],
        init(s) { s.TR = L.track(3.5, 5, 2.4, 1.35, .1, 400); s.i = 0; const a = s.TR[0], b = s.TR[1]; s.o = [a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])]; s.M = [0, 0, 0]; s.T = 0; s.nc = 2.5; s.H = []; s.po = []; s.pm = []; s.r = rng(4); },
        draw(g, s, t, dt) {
          const po = k => { const a = s.TR[k % 400], b = s.TR[(k + 1) % 400]; return [a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])]; }; const est = () => { const p = put(s.M, s.o); return [p[0], p[1], s.M[2] + s.o[2]]; };
          L.tick(s, dt, .03, h => { const p = po(s.i), q = po(++s.i), ds = Math.hypot(q[0] - p[0], q[1] - p[1]), da = L.wrap(q[2] - p[2]); s.o = L.drive(s.o, ds / h, da * (1 + s.b / 100) / h, h); s.T += h; if (s.c && s.T >= s.nc) { s.nc = s.T + 2.5; const a = L.wrap(q[2] - s.o[2]) + s.r.n(0, .01), R = put([0, 0, a], s.o); s.M = [q[0] - R[0] + s.r.n(0, .03), q[1] - R[1] + s.r.n(0, .03), a]; } if (!s.c) s.nc = s.T + .1; const e = est(); s.H.push([s.T, Math.hypot(s.o[0] - q[0], s.o[1] - q[1]), Math.hypot(e[0] - q[0], e[1] - q[1])]); s.po.push(s.o.slice(0, 2)); s.pm.push(e.slice(0, 2)); if (s.H.length > 900) { s.H.shift(); s.po.shift(); s.pm.shift(); } });
          const q = po(s.i), e = est(); s.e = e; g.path(s.TR, { c: 'line', w: 10, close: true, a: .6 }); g.path(s.po, { c: 'orange', w: 2, a: .8 }); g.path(s.pm, { c: 'green', w: 2.5 }); L.bot(g, s.o[0], s.o[1], s.o[2], { R: .26, c: 'orange', a: .45 }); L.bot(g, q[0], q[1], q[2], { R: .3 }); g.dot(e[0], e[1], { r: 5, c: 'green', ring: 1 });
          [['blue', '真车'], ['orange', '只用里程计'], ['green', '加上定位']].forEach(([c, n], i) => { g.dot(7.35, 7.15 - i * .6, { r: 7, c }); g.text(7.65, 7.15 - i * .6, n, { align: 'left', bold: 1, fs: 14, c }); }); const M = s.M; g.box(8.5, 4.5, 2.6, 1.15, `(${fmt(M[0], 2)}, ${fmt(M[1], 2)}, ${fmt(M[2] * 180 / PI, 0)}°)`, { sub: 'map → odom 现在是', c: 'purple', w: 2.5, fs: 14 });
          const x0 = .9, y0 = .75, t0 = Math.max(0, s.T - 27), X = v => x0 + (v - t0) / 27 * 8.7, Y = v => y0 + Math.min(v, 1.5) * 1.2; g.line(x0, y0, 9.6, y0, { c: 'mut', w: 1.5 }); [0, .5, 1, 1.5].forEach(v => { g.line(x0, Y(v), 9.6, Y(v), { c: 'line', w: 1 }); g.text(x0 - .1, Y(v), fmt(v, 1), { align: 'right', fs: 12, c: 'mut' }); }); g.path(s.H.map(h => [X(h[0]), Y(h[1])]), { c: 'orange', w: 3 }); g.path(s.H.map(h => [X(h[0]), Y(h[2])]), { c: 'green', w: 3 }); g.text(5.2, .38, '位置误差（m）随时间', { fs: 13, c: 'mut' });
        }
      },
      {
        sec: 'B 时间', title: '激光点怎么放进地图',
        g: { q: '机器人边转边扫描，激光数据处理花了 0.1 秒。处理完，用"此刻最新"的位姿把点放进地图，会怎样？', o: ['墙会画歪，转得越快越歪', '看不出影响，0.1 秒太短了', '只有超出地图边界的点受影响'], a: 0, why: '激光是 0.1 秒前扫的，那时车头朝向不同。转速 1 rad/s 时朝向差 0.1 弧度，5 米外就偏半米。' },
        q: '位置是"什么时候"的位置？',
        body: '每条消息的 <code>header.stamp</code> 记着<b>测量时刻</b>。TF 存着最近约 10 秒的历史，可以查"那一刻"的变换：<br><code>lookup_transform(\'map\', \'laser\', Time.from_msg(msg.header.stamp), timeout=…)</code><br>用错时刻，旋转中的误差约为 \\[e\\approx r\\,\\omega\\,\\Delta t\\]反过来，查"此刻"常报<b>外推</b>错误 <code>extrapolation into the future</code>：最新的变换还没传到，要给一点超时让它等。切换两种查法，看墙的样子。',
        bodyS: '坐在旋转木马上拍照：照片是<b>刚才</b>拍的，你却按<b>现在</b>的朝向贴到墙上，每张都贴歪一点，来回转就糊成两道影子。按照片上的拍摄时间去贴，就严丝合缝。<br>画面里灰框是真墙，橙点是贴上去的扫描。把延迟和转速调大，看墙怎么裂开。',
        one: '变换要按数据的时间戳查，误差约 r·ω·Δt。', next: '两个传感器的时间对不上，怎么凑成一对？',
        ex: { q: '\\(\\omega=1\\) rad/s，延迟 0.1 s，墙在 5 m 外。偏多少？如果转速降到 0.3 rad/s 呢？', s: ['\\(5\\times1\\times0.1=0.5\\) m', '\\(5\\times0.3\\times0.1=0.15\\) m'], a: '0.5 m；0.15 m' },
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'm', label: '用哪一刻的变换', opts: [['now', '最新的'], ['stamp', '数据时间戳']], val: 'now' }, { k: 'w', label: '转速 ω', min: 0, max: 1.5, step: .1, val: 1, unit: ' rad/s' }, { k: 'd', label: '处理延迟', min: 0, max: 200, step: 10, val: 100, unit: ' ms' }],
        draw(g, s, t) {
          const S = L.boxSeg(.9, 1.3, 8.2, 5.9), C = [5, 4.25], th = u => { const q = ((u % 4) + 4) % 4; return s.w * (q < 2 ? q - 1 : 3 - q); }; g.rect(.9, 1.3, 8.2, 5.9, { c: 'mut', w: 8, a: .35 }); const now = s.locked ? 0 : t, P = [];
          range(36).forEach(j => { const tk = Math.floor(now * 10) / 10 - j * .1, a = th(tk), b = s.m === 'now' ? th(tk + s.d / 1000) : a; range(20).forEach(k => { const f = k / 20 * 2 * PI + j * .07, d = L.ray(C[0], C[1], a + f, S, 12); P.push([C[0] + d * Math.cos(b + f), C[1] + d * Math.sin(b + f), j]); }); });
          if (!s.locked) g.clip(() => P.forEach(([x, y, j]) => g.dot(x, y, { r: 3, c: s.m === 'now' ? 'orange' : 'green', a: 1 - j / 45 }))); L.bot(g, C[0], C[1], th(now), { R: .5 }); g.arc(C[0], C[1], .95, th(now), th(now) + .7 * (((now % 4) + 4) % 4 < 2 ? 1 : -1) * Math.min(1, s.w + .01), { c: 'red', w: 4, head: 1 });
          const e = s.w * s.d / 1000; if (!s.locked) g.text(5, 2.55, s.m === 'now' ? `朝向差 ${fmt(e, 2)} rad，左右两墙（4.1 m 外）偏 ${fmt(e * 4.1, 2)} m` : '点都落在墙上', { bold: 1, fs: 17, c: s.m === 'now' && e > .02 ? 'red' : 'green' }); g.text(5, .6, '灰框 = 真墙；圆点 = 最近 3.6 秒的扫描', { fs: 13, c: 'mut' });
        }
      },
      {
        sec: 'B 时间', title: '两路传感器怎么配对',
        g: { q: '相机 30 Hz，激光 10 Hz，各自打时间戳。要求两条的时间戳完全相等才配对，一秒大约配上几对？', o: ['约 10 对', '约 3 对', '约 0 对'], a: 2, why: '两个设备各按自己的节拍工作，时间戳精确到纳秒，几乎不可能碰巧相等。必须允许一点误差。' },
        q: '两个传感器的时间对不上，怎么凑成一对？',
        body: 'ROS 2 的 <code>message_filters</code> 提供<b>近似同步</b>：两条消息的时间戳相差不超过 <b>slop</b>（容忍度），就当成同一时刻，一起交给你的回调。<br>slop 太小：配不上，回调不触发。太大：把不同时刻的数据硬凑一起，等于重犯上一步的错。经验取法：较快那路周期的一半多一点。相机周期 33 ms，激光时间戳落在两帧之间，最近一帧最多差约 17 ms，取 20–30 ms 就够。',
        bodyS: '两个人约"差不多 7 点"见面。说好<b>误差五分钟以内都算准时</b>，基本都能碰上；要求一秒不差，天天错过；允许差两小时，那就不叫约会了。<br>画面上面是相机，下面是激光，连上线的就是配成对的。拖动容忍度，看配上几对。再把"相机时钟偏差"调大，也就是让相机的钟走快，试一试。',
        one: 'slop 取快的那路周期的一半略多。', next: '调一次就要开一次真车吗？',
        mis: '配上对就说明是同一时刻——如果两台设备的时钟本身差了 80 ms，时间戳再接近也是假的。拖动"相机时钟偏差"看看：对数不少，真实时间差却很大。先同步时钟，再谈配对。',
        note: '画面用"找最近的一条"来配对。真实的 ApproximateTime 算法更讲究，会保证每条消息最多用一次，并尽量让时间差最小。',
        scene: '2d', view: { x: [-140, 1040], y: [0, 8], free: true },
        knobs: [{ k: 'sl', label: '容忍度 slop', min: 1, max: 50, step: 1, val: 8, unit: ' ms' }, { k: 'of', label: '相机时钟偏差', min: 0, max: 100, step: 5, val: 0, unit: ' ms' }],
        draw(g, s, t) {
          const r = rng(12), cam = range(34, i => { const tr = i * 33.33 + r.n(0, 3) - 40; return { tr, st: tr + s.of }; }).filter(c => c.st > -10 && c.st < 1010), lid = range(10, i => 48 + i * 100 + r.n(0, 6)), now = s.locked ? 1000 : Math.min(1000, (t % 6) * 260); let n = 0, wo = 0, tr = 0;
          g.arrow(0, 1.75, 1030, 1.75, { c: 'mut', w: 1.5 }); [0, 200, 400, 600, 800, 1000].forEach(x => g.text(x, 1.75, x + (x ? '' : ' ms'), { dy: 15, c: 'mut', fs: 12 })); g.text(-135, 6.2, '相机\n30 Hz', { align: 'left', bold: 1, c: 'purple', fs: 14 }); g.text(-135, 3.1, '激光\n10 Hz', { align: 'left', bold: 1, c: 'blue', fs: 14 }); g.line(0, 6.2, 1010, 6.2, { c: 'line', w: 1.5 }); g.line(0, 3.1, 1010, 3.1, { c: 'line', w: 1.5 });
          lid.forEach(l => { if (l > now) return; const c = cam.reduce((a, b) => Math.abs(b.st - l) < Math.abs(a.st - l) ? b : a), d = Math.abs(c.st - l), ok = d <= s.sl; if (!s.locked) { if (ok) { n++; wo = Math.max(wo, d); tr = Math.max(tr, Math.abs(c.tr - l)); g.line(c.st, 5.95, l, 3.35, { c: 'green', w: 4 }); } else g.text(l, 3.95, `差 ${fmt(d, 0)}`, { c: 'red', fs: 12 }); } g.dot(l, 3.1, { r: 9, c: ok && !s.locked ? 'green' : 'blue' }); }); cam.forEach(c => { if (c.st <= now) g.dot(c.st, 6.2, { r: 6, c: 'purple' }); }); g.line(now, 1.75, now, 6.8, { c: 'orange', w: 1.5 });
          if (!s.locked) { g.text(450, .85, `配上 ${n} 对`, { bold: 1, fs: 20, c: n > 8 ? 'green' : n > 3 ? 'gold' : 'red' }); g.text(450, 7.4, n ? `时间戳最多差 ${fmt(wo, 0)} ms，真实时刻最多差 ${fmt(tr, 0)} ms` : '没有配上，回调不会触发', { bold: 1, fs: 15, c: tr > 40 ? 'red' : 'mut' }); }
        }
      },
      {
        sec: 'C 重放', title: '录包：把现场带回办公桌',
        g: { q: '640×480 的彩色原始图像，30 Hz，录 10 分钟。大约多大？', o: ['160 MB', '1.6 GB', '16 GB'], a: 2, why: '一帧 \\(640\\times480\\times3\\approx0.92\\) MB，每秒 30 帧约 27.6 MB，600 秒约 16.6 GB。' },
        why: ['前面几步的故障，只在真车跑起来时才出现。', '录下来就能反复重放，改一次算法跑一次，不用占场地。', '日常：比赛录像回放找失误｜工业现场：每次现场故障都要求附一份录包'],
        q: '调一次算法，就要开一次真车吗？',
        body: '<b>录包</b>把话题连同时间戳存进文件：<code>ros2 bag record -o run1 --topics /scan /odom /tf /tf_static</code>。之后<br><code>ros2 bag play run1 --clock</code> 按原来的节奏重放，别的节点分不出真假。<code>--clock</code> 会发布录制时的时间，各节点要加参数 <code>use_sim_time:=true</code> 才会跟着它走，否则时间戳看起来都是"很久以前"。<br>图像最占地方。点画面里的话题开关，看 64 GB 够录多久。',
        bodyS: '教练不会让球员为了看清一个失误，把整场球再踢一遍，他<b>看录像</b>，想看几遍看几遍。<br>录像也占空间：高清原片一会儿就把盘塞满，压缩过的能存很久。画面里每一条是一路数据，点一下决定录不录，看下面的总数。最占地方的那条，一眼就能认出来。',
        one: '一次实验都录包；原始图像最占地方，先压缩。', next: '数据录了几十万条，怎么一眼看出毛病？',
        ex: { q: '激光 720 个距离，每个 4 字节，10 Hz。录 1 小时多大？', s: ['一帧 \\(720\\times4=2880\\) 字节', '每秒 \\(28.8\\) kB', '\\(28.8\\times3600\\approx104\\) MB'], a: '约 0.1 GB，比图像小三个数量级' },
        mis: '忘了录 /tf 和 /tf_static——重放时激光有数据，却没人知道激光装在哪，全都报坐标错误。',
        note: '大小按消息内容估算，没算文件格式的额外开销；压缩图像的大小随画面内容变化。',
        drag: '点一行，决定录不录',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ k: 'm', label: '录制时长', min: 1, max: 60, step: 1, val: 10, unit: ' 分钟' }],
        init(s) { s.on = [1, 0, 1, 1, 1]; },
        tap(g, s, [x, y]) { const i = Math.floor((7.5 - y) / .92); if (i >= 0 && i < 5) s.on[i] = !s.on[i]; },
        draw(g, s) {
          let R = 0; const lk = s.locked; BAG.forEach(([n, d, r, c], i) => { const y = 7.5 - i * .92 - .42, on = s.on[i]; if (on) R += r; g.rect(.2, y - .38, 9.6, .78, { fill: on ? 'panel' : 'bg', c: on ? c : 'line', w: on ? 2.5 : 1, r: 9 }); g.rect(.42, y - .16, .3, .32, { fill: on ? c : 'bg', c: on ? c : 'mut', w: 1.5, r: 4 }); const two = g.narrow ? .18 : 0; /* 小屏：名字和说明分两行 */ g.text(.95, y + two, n, { align: 'left', mono: 1, fs: 13.5, bold: on, bg: false, c: on ? 'ink' : 'mut' }); g.text(g.narrow ? .95 : 4.1, y - two, d, { align: 'left', fs: g.narrow ? 12.8 : 13, c: 'mut', bg: false }); g.text(9.6, y, lk ? '？' : r > 1 ? `${fmt(r, 1)} MB/s` : `${fmt(r * 1000, 0)} kB/s`, { align: 'right', bold: 1, fs: 14, c: on ? c : 'mut', bg: false }); });
          if (lk) return; const G = R * s.m * 60 / 1000, W = 9; g.rect(.5, 1.75, W, .6, { c: 'mut', w: 2, r: 6 }); g.rect(.5, 1.75, W * clamp(G / 64, .002, 1), .6, { fill: G > 64 ? 'red' : 'blue', fa: .6, c: null, r: 6 }); g.text(9.5, 2.62, '64 GB 的盘', { align: 'right', fs: 13, c: 'mut' }); g.text(.5, 2.62, `${s.m} 分钟：${G >= 1 ? fmt(G, 1) + ' GB' : fmt(G * 1000, 0) + ' MB'}`, { align: 'left', bold: 1, fs: 17, c: G > 64 ? 'red' : 'blue' }); const h = R ? 64000 / R / 3600 : 0; g.text(5, 1.1, !R ? '一路都没录' : `这块盘能录 ${h > 2 ? fmt(h, h > 20 ? 0 : 1) + ' 小时' : fmt(h * 60, 0) + ' 分钟'}`, { bold: 1, fs: 18, c: h > 2 ? 'green' : 'orange' }); g.text(5, .45, 'ros2 bag info run1 能看到实际大小和每路条数', { fs: 13, c: 'mut' });
        }
      },
      {
        sec: 'C 重放', title: '可视化：先选好"站在哪看"',
        q: '几十万条数字，怎么一眼看出毛病？',
        body: '<code>rviz2</code> 把消息画成图层：地图、激光点、机器人模型、规划路径。每一层都要换算到同一个<b>固定坐标系</b>（Fixed Frame）才能叠在一起。<br>切换固定坐标系：选 <code>map</code>，房间不动车在走；选 <code>base_link</code>，车不动世界在转。写错名字，什么都画不出来，左侧状态变红。激光点和地图的墙对不齐，说明定位或时间戳有问题。看曲线则用 <code>rqt_plot</code> 或 PlotJuggler。',
        bodyS: '坐火车看窗外，树在往后跑；站在田里看，是火车在跑。<b>站在哪看，画面就不一样</b>，但讲的是同一件事。<br>画面里换一换"站在哪看"。再点左边的图层，把机器人、激光点、地图一层层关掉，看看少了哪层就说不清毛病在哪。',
        one: 'RViz 先看固定坐标系，再看各图层是否对齐。', next: '两台一样的车同时开，话题不就撞名了吗？',
        mis: 'RViz 里看不到激光就是激光坏了——先看 Fixed Frame 有没有写对、话题名和 QoS 是否一致（RViz 每个图层都能单独设 QoS）。',
        drag: '点左边的图层名开关显示',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'f', label: 'Fixed Frame', opts: [['map', 'map'], ['base_link', 'base_link'], ['bad', 'maps（写错）']], val: 'map' }, { type: 'chips', k: 'e', label: '定位', opts: [[0, '准确'], [1, '偏了 10°']], val: 0 }],
        init(s) { s.on = [1, 1, 1, 1]; s.TR = L.track(0, 0, 2.1, 1.3, .1, 300); s.S = [...L.boxSeg(-3.2, -2.4, 6.4, 4.8), ...L.boxSeg(-.7, -.35, 1.4, .7)]; },
        tap(g, s, [x, y]) { const i = Math.floor((6.6 - y) / .85); if (x < 2.6 && i >= 0 && i < 4) s.on[i] = !s.on[i]; },
        draw(g, s, t) {
          const i = Math.floor(t * 16) % 300, a = s.TR[i], b = s.TR[(i + 1) % 300], p = [a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0])], ep = s.e ? [p[0], p[1], p[2] + 10 * PI / 180] : p, bad = s.f === 'bad', V = s.f === 'map' ? q => [6.35 + q[0], 4.15 + q[1]] : q => { const u = get(ep, q); return [6.35 + u[0], 4.15 + u[1]]; }, U = ['地图', '激光点', '机器人', '路径'], C = ['mut', 'red', 'blue', 'green'];
          g.rect(.1, .9, 2.65, 6.75, { fill: 'panel', c: 'line', w: 1.5, r: 10 }); g.text(1.4, 7.25, '图层', { bold: 1, fs: 15, bg: false }); U.forEach((n, j) => { const y = 6.18 - j * .85; g.rect(.3, y - .33, 2.25, .66, { fill: s.on[j] ? C[j] : 'bg', fa: s.on[j] ? .16 : 1, c: bad ? 'red' : s.on[j] ? C[j] : 'line', w: 2, r: 8 }); g.text(1.42, y, n + (bad ? '：错误' : ''), { fs: 14, bold: s.on[j], c: bad ? 'red' : s.on[j] ? 'ink' : 'mut', bg: false }); }); g.text(1.42, 2.4, bad ? '状态：红色' : '状态：正常', { bold: 1, fs: 14, c: bad ? 'red' : 'green', bg: false }); g.text(1.42, 1.65, bad ? 'Frame [maps]\ndoes not exist' : 'Fixed Frame：\n' + s.f, { fs: 12.5, mono: 1, c: bad ? 'red' : 'mut', bg: false });
          g.rect(2.95, .9, 6.95, 6.75, { fill: 'panel', fa: .6, c: 'line', w: 1.5, r: 10 }); if (bad) { g.text(6.4, 4.3, '（什么都画不出来）', { c: 'mut', fs: 17 }); g.text(5, .4, '名字写错，所有图层都没法换算', { bold: 1, fs: 15, c: 'red' }); return; }
          const inn = q => q[0] > 3 && q[0] < 9.85 && q[1] > .95 && q[1] < 7.6; if (s.on[0]) s.S.forEach(([x1, y1, x2, y2]) => { let run = []; range(41, k => { const q = V([x1 + (x2 - x1) * k / 40, y1 + (y2 - y1) * k / 40]); if (inn(q)) run.push(q); else { if (run.length > 1) g.path(run, { c: 'mut', w: 6, a: .6 }); run = []; } }); if (run.length > 1) g.path(run, { c: 'mut', w: 6, a: .6 }); }); if (s.on[3]) { let run = []; s.TR.concat([s.TR[0]]).forEach(q => { const u = V(q); if (inn(u)) run.push(u); else { if (run.length > 1) g.path(run, { c: 'green', w: 2 }); run = []; } }); if (run.length > 1) g.path(run, { c: 'green', w: 2 }); }
          if (s.on[1]) range(60, k => { const f = k / 60 * 2 * PI, d = L.ray(p[0], p[1], p[2] + f, s.S, 9), q = V(put(ep, [d * Math.cos(f), d * Math.sin(f)])); if (inn(q)) g.dot(q[0], q[1], { r: 3.5, c: 'red' }); }); if (s.on[2]) { const q = V(p); L.bot(g, q[0], q[1], s.f === 'map' ? ep[2] : 0, { R: .3 }); }
          g.text(5, .4, s.e ? '激光点和墙对不齐：定位的朝向偏了' : '激光点正好压在墙上：定位正确', { bold: 1, fs: 15, c: s.e ? 'red' : 'green' });
        }
      },
      {
        sec: 'D 排错', title: '命名空间：两台车各开各的',
        g: { q: '两台车跑同一份程序，订阅的话题都写成 /cmd_vel（带开头的斜杠），并分别放进命名空间 r1 和 r2。遥控 r1 会怎样？', o: ['只有放在 r1 的车会动', '两台一起动或都不动', '两个话题自动改名分开'], a: 1, why: '开头带斜杠是绝对名字，命名空间对它不起作用。两台听的是同一个 /cmd_vel：往它发，两台一起动；往 /r1/cmd_vel 发，谁也听不到。' },
        q: '两台一样的车同时开，话题撞名怎么办？',
        body: '名字的规则和文件路径很像：<table><tr><th>代码里写</th><th>节点在 /r1 下，实际是</th></tr><tr><td><code>cmd_vel</code>（相对）</td><td><code>/r1/cmd_vel</code></td></tr><tr><td><code>/cmd_vel</code>（绝对）</td><td><code>/cmd_vel</code></td></tr><tr><td><code>~/debug</code>（私有）</td><td><code>/r1/control/debug</code></td></tr></table>所以代码里<b>一律写相对名字</b>，启动时再加命名空间：<code>--ros-args -r __ns:=/r1</code>。名字对不上又不想改代码，用<b>重映射</b>：<code>-r cmd_vel:=base/cmd_vel</code>。',
        bodyS: '两栋楼都有 101 室。快递写"1 号楼 101"就分得清，这个<b>楼号</b>就是命名空间。可如果门牌直接写死成"全小区 101"，楼号加了也白加。<br>画面里的遥控器往一个地址发指令。换一换代码里的写法和楼号，看哪几台车会动。',
        one: '代码写相对名字，启动时再加命名空间。', next: '工具都齐了。真出了毛病，按什么顺序查？',
        ex: { q: '节点名 <code>control</code>，命名空间 <code>/r2</code>，代码里有 <code>scan</code>、<code>/map</code>、<code>~/error</code>，并加了 <code>-r scan:=front/scan</code>。三个话题的全名？', s: ['scan 先重映射成 front/scan，相对名字，加命名空间', '/map 是绝对名字，不变', '~ 换成 /r2/control'], a: '<code>/r2/front/scan</code>、<code>/map</code>、<code>/r2/control/error</code>' },
        note: 'TF 的坐标系名字不受命名空间影响，多台车时要另外给 frame 加前缀，或把 /tf 也重映射。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [{ type: 'chips', k: 'c', label: '代码里写', opts: [['rel', 'cmd_vel'], ['abs', '/cmd_vel']], val: 'abs' }, { type: 'chips', k: 'n', label: '启动时', opts: [[0, '不加命名空间'], [1, '加 /r1 和 /r2']], val: 1 }, { type: 'chips', k: 'p', label: '遥控器发到', opts: [['/cmd_vel', '/cmd_vel'], ['/r1/cmd_vel', '/r1/cmd_vel']], val: '/cmd_vel' }],
        init(s) { s.x = [4.3, 4.3]; },
        draw(g, s, t, dt) {
          const nm = i => s.c === 'rel' && s.n ? `/r${i + 1}/cmd_vel` : '/cmd_vel', go = [0, 1].map(i => nm(i) === s.p); L.tick(s, dt, .02, h => go.forEach((v, i) => { if (v) { s.x[i] += h * 1.1; if (s.x[i] > 9.4) s.x[i] = 4.3; } })); g.box(1.5, 4.1, 2.4, 1.5, '遥控器', { sub: '发布者', c: 'orange', w: 3, fs: 16 }); if (!s.locked) g.text(1.5, 2.95, s.p, { mono: 1, bold: 1, c: 'orange', fs: 15 });
          [0, 1].forEach(i => { const y = 5.7 - i * 3.2, on = go[i] && !s.locked; g.rect(3.7, y - .95, 6.1, 2.4, { fill: 'panel', fa: .6, c: on ? 'green' : 'line', w: on ? 3 : 1.5, r: 14 }); g.text(3.95, y + 1.1, `车 ${i + 1}  /control 听的是`, { align: 'left', fs: 14, bg: false, c: 'mut' }); if (!s.locked) g.text(9.6, y + 1.1, nm(i), { align: 'right', mono: 1, bold: 1, fs: 15, c: on ? 'green' : 'red', bg: false }); g.line(3.9, y - .62, 9.6, y - .62, { c: 'line', w: 2 }); L.bot(g, s.x[i], y - .1, 0, { R: .42, c: i ? 'purple' : 'blue' }); if (!s.locked) { g.line(2.7, 4.1, 3.7, y + .2, { c: on ? 'green' : 'line', w: on ? 4 : 2, dash: !on }); if (on) { const u = t * 1.5 % 1; g.dot(2.7 + u, 4.1 + (y + .2 - 4.1) * u, { r: 6, c: 'green' }); } } });
          if (!s.locked) g.text(5, .75, go[0] && go[1] ? '两台一起动：听的是同一个名字' : go[0] ? '只有车 1 动，互不干扰' : go[1] ? '只有车 2 动' : '谁也不动：没人听这个名字', { bold: 1, fs: 17, c: go[0] && !go[1] ? 'green' : 'red' }); g.text(5, 7.65, '两台车跑的是同一份代码', { fs: 14, c: 'mut' });
        }
      },
      {
        sec: 'D 排错', title: '排错游戏：避障节点收不到激光',
        q: '真出了毛病，按什么顺序查？',
        body: '从<b>源头到终点</b>逐级问，每条命令排除一半可能（第 3 章的二分）：<ol><li>节点在吗？<code>ros2 node list</code></li><li>两边在同一个域吗？<code>echo $ROS_DOMAIN_ID</code></li><li>名字和类型对吗？<code>ros2 topic list -t</code></li><li>两端 QoS 合得来吗？<code>ros2 topic info 名字 --verbose</code></li><li>数据真在流吗？<code>ros2 topic hz</code></li><li>时间和坐标对吗？看日志里的 TF 报错</li></ol>画面里藏着一个故障。先敲命令收集证据，再选原因。用的命令越少越好。',
        bodyS: '家里灯不亮，电工不会先拆墙。他<b>从源头问起</b>：整栋楼停电吗？总闸跳了吗？灯泡坏了吗？每问一句，就排除一大片。<br>画面里藏着一个毛病。按几个命令看看线索，再选你认为的原因。猜错了不要紧，它会告诉你哪条线索对不上。',
        one: '节点 → 域 → 名字 → QoS → 频率 → 时间和坐标。', next: '下一章：没有真车时，用仿真和传感器模型练手。',
        mis: '一出问题就重启全部——故障暂时消失，原因还在，演示那天它会回来。先取证，再重启。',
        scene: '2d', view: { x: [0, 10], y: [0, 8] },
        knobs: [L.cmds('c1', '取证', [['node list', s => s.run('node')], ['机器人上 node list', s => s.run('robot')], ['ROS_DOMAIN_ID', s => s.run('dom')], ['topic list -t', s => s.run('topic')], ['topic info --verbose', s => s.run('info')], ['topic hz', s => s.run('hz')], ['看节点日志', s => s.run('log')]]), L.cmds('c2', '我判断是', FK.map(k => [FA[k][0], s => s.say(k)])), L.cmds('c3', '再来', [['换一个故障', s => s.neu()]])],
        init(s) { s.no = 0; s.neu = () => { const O = ['name', 'dom', 'qos', 'clk', 'down']; s.f = O[s.no++ % 5]; s.log = [['/avoid 启动了，但不避障。', 'mut'], ['先敲命令取证。', 'mut']]; s.n = 0; s.res = null; }; s.run = k => { s.n++; const o = OUT[k](s.f); s.log.push([o[0], 'blue'], ...o.slice(1)); s.res = null; }; s.say = k => { s.res = [k === s.f, k]; }; s.neu(); },
        draw(g, s) {
          const seen = s.res && s.res[0], N = [['激光驱动', 1.55, 'blue'], ['网络 / 话题', 5, 'orange'], ['/avoid', 8.45, 'green']]; N.forEach(([n, x, c], i) => { g.box(x, 7.1, 2.5, .95, n, { c, w: 2.5, fs: 15 }); if (i) g.arrow(x - 2.15, 7.1, x - 1.3, 7.1, { c: seen ? 'green' : 'red', w: 4, dash: !seen }); }); L.term(g, .3, 6.2, 9.4, 4.15, `第 ${s.no} 个故障　已用 ${s.n} 条命令`, s.log.slice(-10), { fs: 13.5, lh: 1.65 });
          if (!s.res) g.text(5, 1.1, s.n ? '有把握了就选原因' : '先取证，再下结论', { bold: 1, fs: 17, c: 'mut' }); else { const [ok, k] = s.res; g.text(5, 1.4, ok ? `对了，用了 ${s.n} 条命令：${FA[k][1]}` : `不是"${FA[k][0]}"，线索对不上，再查查`, { bold: 1, fs: 17, c: ok ? 'green' : 'red' }); if (ok) g.text(5, .7, FA[k][2], { fs: 14.5, c: 'ink' }); }
        }
      }
    ],
    quiz: [
      { q: '车在地图 (3, 2)，朝向 90°。车身坐标系里的点 (1, 0) 在地图哪里？', o: ['(4, 2)', '(3, 1)', '(3, 3)', '(2, 2)'], a: 2, e: '(1, 0) 转 90° 变成 (0, 1)，加上 (3, 2) 得 (3, 3)。' },
      { q: '定位算法发现车的真实位置和估计差了 20 cm。按惯例它应该修改哪条边？', o: ['map → odom', 'odom → base_link', 'base_link → laser', '三条都改'], a: 0, e: '里程计那条边要保持平滑，激光的安装位置没有变。定位只挪动 odom 在 map 里的位置。' },
      { q: '车以 0.5 rad/s 旋转，激光处理延迟 80 ms，用最新变换放点。6 米外的墙大约偏多少？', o: ['2.4 cm', '4 cm', '48 cm', '24 cm'], a: 3, e: '\\(6\\times0.5\\times0.08=0.24\\) m。' },
      { q: '日志报 <code>Lookup would require extrapolation into the future</code>。含义最可能是？', o: ['查询用的坐标系名字拼写错了', '要查的时刻比最新变换还新', '坐标树上出现了两个父亲节点', '激光雷达断线，没有任何数据'], a: 1, e: 'TF 不会替你预测未来。常见原因：查了"此刻"却没给超时，或两台电脑时钟不同步。' },
      { q: '重放录包时，所有节点都抱怨数据太旧。最可能漏了什么？', o: ['<code>--loop</code> 和 <code>--rate 1.0</code>', '<code>--remap</code> 和 <code>--start-paused</code>', '<code>--clock</code> 和 <code>use_sim_time</code>', '<code>--topics</code> 和 <code>--delay 5</code>'], a: 2, e: '录包里的时间戳是录制那天的。要发布录制时的时钟，并让节点用它，而不是用现在的墙上时间。也就是重放时加 <code>--clock</code>，节点参数设 <code>use_sim_time:=true</code>。' },
      { q: 'RViz 里 Fixed Frame 选 <code>map</code>，激光点整体和墙差一个固定角度，车停着也一样。最不可能的原因是？', o: ['查变换时用错了时间戳', '激光的安装角度写错了', '定位给出的朝向有偏差', '激光装歪了却没改变换'], a: 0, e: '车停着时，过去和现在的变换相同，时间戳用错看不出来。固定的角度差来自安装角或定位。' }
    ],
    drills: [
      { q: '车在 map 中的位姿为 (4, 1)、朝向 180°。相机装在车身前方 0.3 m、左侧 0.1 m，朝向与车一致。相机报告杯子在自己前方 1.2 m、右侧 0.4 m。求杯子在 map 中的坐标。', en: 'The robot\'s pose in map is (4, 1) with heading 180°. The camera is mounted 0.3 m in front of the robot body and 0.1 m to its left, with the same orientation as the robot. The camera reports a cup 1.2 m ahead of itself and 0.4 m to its right. Determine the coordinates of the cup in map.', s: ['相机系：右侧为负 y，杯子 \\((1.2,\\,-0.4)\\)', '车身系：\\((1.2+0.3,\\ -0.4+0.1)=(1.5,\\ -0.3)\\)', '转 180°：两个数都变号，\\((-1.5,\\ 0.3)\\)', '加车的位置：\\((4-1.5,\\ 1+0.3)=(2.5,\\ 1.3)\\)'], a: '(2.5, 1.3)' },
      { q: '一次实验要录 30 分钟：压缩图像（每帧 60 kB，15 Hz）、激光（每帧 5.8 kB，10 Hz）、里程计（0.72 kB，50 Hz）。① 总大小？② 队友想改录 1280×720 的未压缩彩色图像（15 Hz），会变成多大？你怎么建议？', en: 'An experiment is to be recorded for 30 minutes: compressed images (60 kB per frame, 15 Hz), lidar (5.8 kB per scan, 10 Hz), odometry (0.72 kB, 50 Hz). (a) Compute the total size. (b) A teammate wants to record uncompressed 1280×720 colour images (15 Hz) instead. How large does this become, and what do you recommend?', s: ['图像 \\(60\\times15=900\\) kB/s；激光 58 kB/s；里程计 36 kB/s；合计 994 kB/s', '\\(0.994\\times1800\\approx1789\\) MB，约 1.8 GB', '未压缩：\\(1280\\times720\\times3\\times15=41.5\\) MB/s，30 分钟约 74.6 GB', '建议录压缩图像；确实要原图时，只录关键的一两分钟，并先确认硬盘写得动'], a: '约 1.8 GB；约 75 GB。录压缩图，别忘了 /tf 和 /tf_static' },
      { q: '真实场景：你的笔记本和机器人连着同一个 WiFi。机器人上一切正常，笔记本上 <code>ros2 topic list</code> 只看得到自己的话题。写出排查顺序，每步说明看到什么就能排除什么。', en: 'Real-world scenario: your laptop and the robot are connected to the same WiFi. Everything works on the robot, but on the laptop <code>ros2 topic list</code> only shows the laptop\'s own topics. Write down the troubleshooting order and state, for each step, what an observation allows you to rule out.', s: ['<code>ping</code> 机器人：不通是网络问题，后面都不用查', '两边 <code>echo $ROS_DOMAIN_ID</code>：不同就改成一样', '检查有没有限制只在本机发现的环境变量（如较新版本的 <code>ROS_AUTOMATIC_DISCOVERY_RANGE</code>），以及两边用的中间件是否一致', '学校 WiFi 常屏蔽组播，节点互相发现靠它：换自己的路由器或网线验证；若有效，就用发现服务器或静态指定对端', '防火墙：临时在可信网络里验证，再放行所需端口'], a: '网络 → 域编号 → 发现范围和中间件 → 组播 → 防火墙。每次只改一项，改完用 <code>ros2 topic list</code> 验证' }
    ],
    summary: [
      { t: '坐标换算', d: '一级一级乘上去', f: 'p_{map}=R(\\theta)\\,p_{base}+t' },
      { t: '坐标树', d: '一子一父、全树连通；断边和双父亲是两大故障' },
      { t: '三层坐标系', d: 'odom 平滑会漂，map 准会跳；定位只改 map → odom' },
      { t: '时间戳', d: '按数据那一刻查变换', f: 'e\\approx r\\,\\omega\\,\\Delta t' },
      { t: '录包与重放', d: '带上 /tf、/tf_static；重放加 --clock 和 use_sim_time' },
      { t: '排错顺序', d: '节点 → 域 → 名字 → QoS → 频率 → 时间和坐标' }
    ],
    read: [
      { b: 'ros2', s: 'Tutorials → Intermediate → tf2', t: '自己发布和查询坐标变换' },
      { b: 'ros2', s: 'Tutorials → Beginner: CLI tools → Recording and playing back data', t: '练习录包和重放' }
    ]
  });
})();
