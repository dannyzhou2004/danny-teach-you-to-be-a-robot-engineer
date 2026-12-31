/* IN2068 第 1 章：复杂机器人。主线：一台有两只手、会走路的机器人去端一杯水 */
(function () {
  const { fmt, clamp, seg, ease, rad, range } = LA, L = LIB_in2068, G = L.G, R = String.raw, PI = Math.PI;
  const neg = v => String(v).replace('-', '−');
  const floor = (g, x1, x2, y = 0) => { g.line(x1, y, x2, y, { c: 'mut', w: 3 }); };

  /* 第 1 步：固定手臂和会走的机器人 */
  const drawReach = (g, s, t) => {
    floor(g, -.6, 3.8);
    const d = s.d, mobile = s.who === 'walk';
    const bx = mobile ? Math.max(0, d - .5) * ease(seg(t, .2, 1.8)) : 0, sh = [bx, .9];
    if (mobile) { g.rect(bx - .22, .12, .44, .9, { fill: 'blue', fa: .25, c: 'blue', w: 2, r: 10 }); g.circle(bx, 1.17, .12, { fill: 'blue', fa: .25, c: 'blue', w: 2 }); g.circle(bx - .12, .08, .08, { c: 'ink', w: 3 }); g.circle(bx + .12, .08, .08, { c: 'ink', w: 3 }); }
    else { g.rect(-.16, 0, .32, .9, { fill: 'gray', fa: .5, c: 'gray', w: 2, r: 3 }); g.circle(0, .9, .75, { c: 'line', w: 2, dash: true }); g.text(0, 1.78, '够得着的圈：半径 0.75 m', { c: 'mut', fs: 13 }); }
    const cup = [d, .82];
    g.rect(d - .14, 0, .28, .72, { fill: 'gray', fa: .25, c: 'gray', w: 1.5, r: 2 }); L.cup(g, d, .72);
    const [e, h] = L.ik2(sh, cup, .4, .35, 1); L.chain(g, [sh, e, h]); g.dot(...h, { r: 7, c: 'red', ring: 'white', w: 2 });
    const ok = Math.hypot(h[0] - cup[0], h[1] - cup[1]) < .02;
    g.text(1.5, 2.25, ok ? '手到了杯子' : '够不着', { bold: 1, fs: 20, c: ok ? 'green' : 'red' });
  };

  /* 第 2 步：三关节平面臂 */
  const armPts = (q, l) => { let a = 0, p = [0, 0]; const P = [p]; q.forEach((x, i) => { a += x; p = [p[0] + l[i] * Math.cos(a), p[1] + l[i] * Math.sin(a)]; P.push(p); }); return P; };

  /* 第 3 步：身体没固定的平面机器人 */
  const floatRobot = (g, c, phi, qa, o = {}) => {
    const rot = (x, y) => [c[0] + x * Math.cos(phi) - y * Math.sin(phi), c[1] + x * Math.sin(phi) + y * Math.cos(phi)];
    g.poly([rot(-.35, -.55), rot(.35, -.55), rot(.35, .55), rot(-.35, .55)], { fill: 'blue', fa: .25, c: 'blue', w: 2.5 });
    [1, -1].forEach(k => { const sh = rot(.35 * k, .35), a1 = phi + (k > 0 ? qa : PI - qa), e = [sh[0] + .75 * Math.cos(a1), sh[1] + .75 * Math.sin(a1)], a2 = a1 + k * .8, h = [e[0] + .65 * Math.cos(a2), e[1] + .65 * Math.sin(a2)]; L.chain(g, [sh, e, h], { w: 8 }); g.dot(...h, { r: 6, c: 'red' }); });
    if (o.axes) { const x = rot(.8, 0), y = rot(0, .8); g.arrow(c[0], c[1], ...x, { c: 'green', w: 3 }); g.arrow(c[0], c[1], ...y, { c: 'green', w: 3 }); g.dot(...c, { r: 5, c: 'green' }); }
  };

  /* 第 4 步：指尖不动的三连杆臂。phi = 最后一节的朝向 */
  const L3 = [1, .9, .5], TIP = [1.35, .75];
  const selfPose = (phi, k = 1) => { const w = [TIP[0] - L3[2] * Math.cos(phi), TIP[1] - L3[2] * Math.sin(phi)], [e] = L.ik2([0, 0], w, L3[0], L3[1], k); return [[0, 0], e, w, TIP]; };

  /* 第 5 步：脚踩实时身体怎么带动腿。平面双腿，每条腿髋、膝、踝 3 个电机 */
  const legPose = (body, foot, k) => { const hip = [body[0] + .22 * k, body[1] - .35], ankle = [foot[0], foot[1] + .12], [kn, an] = L.ik2(hip, ankle, .72, .72, 1); return [hip, kn, an, [an[0] + .25, an[1] - .12]]; };

  /* 第 6 步：腾空时挥手臂。身体 40 kg，两只手臂的质量各当作一个 5 kg 的点 */
  const MB = 40, MA = 5;
  const flight = (t, swing) => {
    const tau = t % .85, c = [1.5 + 1.8 * tau, 1.5 + 4.2 * tau - G * tau * tau / 2];
    const a = -PI / 2 + swing * ease(seg(tau, .1, .65)), r = [Math.cos(a) * .9, Math.sin(a) * .9 + .3];
    const body = [c[0] - 2 * MA * r[0] / (MB + 2 * MA), c[1] - 2 * MA * r[1] / (MB + 2 * MA)];
    return { c, body, hand: [body[0] + r[0], body[1] + r[1]], tau };
  };

  /* 第 7 步：脚底力 */
  const contact = s => { const lim = s.mu * s.fz, over = Math.abs(s.fx) > lim + 1e-9, fx = over ? Math.sign(s.fx) * lim : s.fx; return { lim, over, fx, ax: fx / 50, az: s.fz / 50 - G }; };

  /* 第 8 步：推箱子。机器人 50 kg，箱子 40 kg、箱子和地面 μ = 0.4 */
  const push = s => { const boxLim = .4 * 40 * G, robLim = s.mu * 50 * G, who = s.F <= Math.min(boxLim, robLim) ? 'none' : boxLim < robLim ? 'box' : 'robot'; return { boxLim, robLim, who, F: Math.min(s.F, Math.min(boxLim, robLim)) }; };

  const CH = ['复杂机器人', '转动与刚体运动', '速度和力是两种量', '手上的动力学', '手上的控制', '多出来的关节', '任务排先后', '抓握与抓取规划', '多臂与灵巧手', '用腿走路', '轮子底盘', '看着去拿与综合'];
  const SKILL = { pose: { ch: [2, 3], t: '说清手朝哪、往哪动' }, force: { ch: [4, 5], t: '手上想怎么使劲就怎么使' }, many: { ch: [6, 7], t: '一边端杯子一边做别的' }, grasp: { ch: [8, 9], t: '两只手、五根指头抓稳' }, move: { ch: [10, 11], t: '走过去、开过去' }, see: { ch: [12], t: '看着杯子去拿' } };

  RCI.chapter(1, {
    title: '复杂机器人', en: 'Complex Robot Systems',
    intro: { need: 'IN2067 里的机械臂：关节、关节角、正运动学大概是什么意思。力等于质量乘加速度。忘了也没关系，用到时再讲。', goals: ['数出一台机器人的自由度，包括没固定的身体', '算出做一件事时多出来几个自由度', '由脚底的接触力算出整台机器人的加速度', '判断脚会不会打滑、推东西时谁先动', '说出操作和行走的共同点'] },
    steps: [
      {
        sec: 'A 数自由度', title: '杯子在房间另一头',
        why: ['这门课的机器人要自己走过去端水，固定在桌上的手臂做不到。', '先看清固定手臂差在哪，后面十一章一样一样补上。', '日常：坐着只能拿到手边的杯子，远一点就得站起来走过去｜工业现场：固定机械臂只能加工送到它面前的工件'],
        q: '固定在原地的机械臂，为什么端不来远处的水？',
        body: '固定机械臂的底座拧在地上，手能到的地方是一个有限的范围，叫<b>工作空间</b>（workspace）。要到范围外干活，机器人得让<b>身体</b>动起来，这叫<b>行走</b>（locomotion，腿和轮子都算）。一边移动身体一边用手，叫<b>移动操作</b>（mobile manipulation）。<br>这样的机器人（比如两只手加两条腿或一个轮子底盘）就是本课说的<b>复杂机器人系统</b>。切换机器人类型，拖杯子的距离。',
        bodyS: '你坐在椅子上，胳膊再长也只能摸到一圈以内的东西。想拿对面桌上的水杯，只能站起来走过去。固定机械臂就是一个永远站不起来的人。',
        one: '身体能移动，干活的范围才不被一个圈框住。', next: '身体一动，机器人身上要管的量多了多少？',
        scene: '2d', view: { x: [-1, 3.8], y: [-.3, 2.5] },
        knobs: [{ type: 'chips', k: 'who', label: '机器人', opts: [['fix', '固定手臂'], ['walk', '能移动']], val: 'fix' }, { k: 'd', label: '杯子离底座（米）', min: .3, max: 3, step: .1, val: 2 }],
        draw: drawReach,
        info: s => s.who === 'fix' ? `固定手臂：肩到杯子 ${fmt(Math.hypot(s.d, .08), 2)} m，臂长 0.75 m` : `能移动：身体先走 ${fmt(Math.max(0, s.d - .5), 1)} m，再伸手`
      },
      {
        sec: 'A 数自由度', title: '几个数能定住一条手臂',
        why: ['要控制一台机器人，先得知道要同时管几个量。', '这个数决定后面矩阵有多大。', '日常：台灯支架有几个能拧的关节，就要拧几处才能摆好｜工业现场：六轴机械臂的"六轴"就是这个数'],
        q: '什么叫一个自由度？',
        body: '把系统摆成唯一确定的样子，最少需要几个<b>互相独立</b>的数，这个数就是<b>自由度</b>（degree of freedom, DoF）。这一组数本身叫<b>位形</b>（configuration），记作 \\(\\mathbf q\\)。<br>固定在地上的手臂，每个转动关节贡献一个角，\\(n\\) 个关节就是 \\(n\\) 个自由度。画面里的平面臂有 3 个关节，拖三个滑块，三个数定下整条手臂。',
        bodyS: '一扇门只要说"开到多少度"，一个数就够，它有 1 个自由度。三节的台灯支架要说三个角度，少一个就还有地方能晃。',
        one: '自由度 = 定住姿态最少要几个独立的数。', next: '手臂的底座固定着。身体也能动时怎么数？',
        ex: { q: '一条 6 个转动关节的固定机械臂，再装一个能开合的夹爪（两指同步，一个数就够），一共几个自由度？', s: ['手臂 6 个关节角', '夹爪开口 1 个数'], a: '7' },
        scene: '2d', view: { x: [-1.6, 3.2], y: [-1, 2.6] },
        knobs: [{ k: 'q1', label: '关节 1（°）', min: 0, max: 150, step: 5, val: 40 }, { k: 'q2', label: '关节 2（°）', min: -120, max: 120, step: 5, val: 35 }, { k: 'q3', label: '关节 3（°）', min: -120, max: 120, step: 5, val: -50 }],
        draw(g, s) {
          const q = [s.q1, s.q2, s.q3].map(rad), P = armPts(q, [1, .9, .6]);
          g.rect(-.25, -.45, .5, .45, { fill: 'gray', fa: .5, c: 'gray', r: 3 }); floor(g, -.9, .9, -.45);
          L.chain(g, P, { w: 11, r: 9 }); g.dot(...P[3], { r: 7, c: 'red', ring: 'white', w: 2 });
          [0, 1, 2].forEach(i => g.text(P[i][0], P[i][1], `q${'₁₂₃'[i]}`, { dy: 22, dx: 4, bold: 1, c: 'orange' }));
          g.text(.7, 2.35, `q = (${neg(s.q1)}°, ${neg(s.q2)}°, ${neg(s.q3)}°)`, { bold: 1, fs: 18 });
        },
        info: () => '三个数全定下，手臂就一点也不能动了：自由度 <b>3</b>'
      },
      {
        sec: 'A 数自由度', title: '数一台人形机器人',
        g: { q: '一台人形机器人全身有 30 个关节电机。要说清它整个人摆成什么样、在哪里，需要几个数？', o: ['30 个', '33 个', '36 个'], a: 2, why: '除了 30 个关节角，还要说身体本身：三维空间里位置 3 个数、朝向 3 个数。30 + 6 = 36。' },
        why: ['要控制一台会走的机器人，先得把它的状态写全。', '这组数后面走路、移动操作都要用。', '日常：向别人描述照片里一个人的样子｜工业现场：移动机器人向调度系统上报自己的状态'],
        q: '身体能在空间里随便动时，位形还要多写什么？',
        body: '身体没有固定，叫<b>浮动基座</b>（floating base）。位形要写成两部分：\\[\\mathbf q=(\\text{身体的位置和朝向},\\ \\text{关节角})\\]空间里一个刚体：位置 3 个数（x、y、z），朝向 3 个数。所以浮动基座固定加 6；平面里只有 x、y、转角，加 3。<br>画面是平面版本：拖绿点移动身体，拖滑块转身子、抬手臂。',
        bodyS: '一张照片里的人，你把他每个关节的弯曲角度都抄下来，还是画不出他。得先知道他站在房间哪儿、是直立还是侧躺，这就是身体自己的那几个数。',
        one: '浮动基座：空间里多 6 个自由度，平面里多 3 个。', next: '自由度这么多，做一件事用得完吗？',
        ex: { q: '一台人形：两条腿各 6 个关节，两条手臂各 7 个，腰 1 个，头 2 个。自由度共几个？', s: ['关节：\\(6\\times2+7\\times2+1+2=29\\)', '身体：空间浮动基座加 6'], a: '35' },
        scene: '2d', view: { x: [-.6, 6.6], y: [-.4, 5.4] },
        knobs: [{ k: 'ph', label: '身体转角（°）', min: -90, max: 90, step: 5, val: 15 }, { k: 'qa', label: '手臂抬起（°）', min: -60, max: 90, step: 5, val: 10 }],
        init(s) { s.p = [3, 2.2]; },
        drag: '拖绿点移动身体',
        draw(g, s) {
          floatRobot(g, s.p, rad(s.ph), rad(s.qa), { axes: true });
          if (s.locked) { g.text(3, 4.9, '30 个关节电机的人形', { bold: 1, fs: 18 }); g.text(3, .3, '要几个数？', { bold: 1, fs: 22, c: 'gold' }); return; }
          g.handle('b', s.p, { c: 'green', min: [1.2, 1], max: [4.8, 3.6] });
          g.text(3, 4.9, `身体：x=${fmt(s.p[0], 1)}，y=${fmt(s.p[1], 1)}，转角 ${neg(s.ph)}°`, { bold: 1, c: 'green' });
          g.text(3, .3, '这台平面机器人：3 + 4 = 7 个数', { bold: 1, fs: 17 });
        },
        info: s => s.locked ? '' : '空间里的 30 关节人形：6 + 30 = <b>36</b>'
      },
      {
        sec: 'B 多和少', title: '指尖停住以后',
        g: { q: '平面里一条 3 关节手臂，指尖已经停在目标点上不许动。手臂的形状还能变吗？', o: ['能，肘部可以连续地移动', '不能，目标定下形状也就定', '会在两种固定的形状之间跳'], a: 0, why: '指尖位置只占 2 个数，关节有 3 个，剩下 1 个还能自由变。肘部可以连续移动，指尖纹丝不动。' },
        why: ['做一件事要用到几个关节，得会算清。', '考试常问：某个任务下多出几个自由度。', '日常：用手指按住桌上的一粒米｜工业现场：七轴机械臂在夹具旁边作业'],
        q: '关节能变的数比任务需要的多，会怎样？',
        body: '描述任务的量组成<b>任务空间</b>（task space）。平面里指尖位置是 2 个数；再要求朝向就是 3 个。空间里手的位置加朝向是 6 个。<br>关节自由度 \\(n\\) 比任务要的 \\(m\\) 多，叫<b>冗余</b>（redundant），多出 \\[n-m\\]个。画面里 \\(n=3,\\ m=2\\)，多出 1 个。拖滑块改最后一节的朝向，肘跟着走，指尖不动。求这些关节角叫<b>逆运动学</b>（inverse kinematics），这里解有无穷多个。',
        bodyS: '手指按住桌上一粒米，胳膊肘还能往里收、往外张。按米这件事没有把你整条胳膊钉死，剩下的自由可以用来做别的。',
        one: '多出来的自由度 = 关节数 − 任务要的数。', next: '再多的关节，身体那 6 个数上有电机吗？',
        note: '这里没有考虑关节限位和自己碰自己，真机上可动范围会小一些。',
        ex: { q: '7 关节机械臂要把手放到指定位置和朝向，多出几个自由度？两条这样的手臂、两只手都指定位置和朝向呢？', s: ['单臂：\\(7-6=1\\)', '双臂：\\(14-12=2\\)'], a: '1 个和 2 个' },
        scene: '2d', view: { x: [-.8, 2.5], y: [-.7, 2] },
        knobs: [{ k: 'ph', label: '最后一节朝向（°）', min: -60, max: 100, step: 2, val: 10 }],
        draw(g, s, t) {
          const phi = rad(s.locked ? 10 : s.ph + 0), P = selfPose(phi);
          if (!s.locked) [-60, -20, 20, 60, 100].forEach(a => { const Q = selfPose(rad(a)); g.path(Q, { c: 'gray', w: 2, a: .35 }); });
          g.rect(-.22, -.35, .44, .35, { fill: 'gray', fa: .5, c: 'gray', r: 3 }); floor(g, -.6, .6, -.35);
          L.chain(g, P, { w: 11, r: 9 }); g.circle(...TIP, .09, { c: 'red', w: 3 }); g.dot(...TIP, { r: 6, c: 'red' });
          g.text(TIP[0], TIP[1], '目标', { dx: 34, bold: 1, c: 'red' });
          if (!s.locked) g.text(.85, 1.85, '灰线：同一个指尖的其他姿势', { c: 'mut', fs: 13 });
        },
        info: s => { if (s.locked) return ''; const P = selfPose(rad(s.ph)); return `肘的位置 (${fmt(P[1][0], 2)}, ${fmt(P[1][1], 2)})，指尖一直在 (1.35, 0.75)`; }
      },
      {
        sec: 'B 多和少', title: '有几个数没有电机管',
        why: ['身体的位置和朝向没有对应的电机。', '这是走路机器人和固定手臂最根本的不同。', '日常：躺在冰面上的人，四肢乱动也很难把自己挪到想去的地方｜工业现场：固定机械臂每个自由度都有电机，足式机器人没有'],
        q: '电机数比自由度少时，身体靠什么定住？',
        body: '电机只装在关节里。空间人形 36 个自由度、30 个电机，有 6 个量没有电机直接推，叫<b>欠驱动</b>（underactuated）。<br>脚踩实了（整个脚底贴住，不滑不翘），这只脚的位置和朝向就固定住，每只固定掉一些数：空间里 6 个，平面里 3 个。<br>画面换成更简单的平面双腿，数和上面的空间人形不同：身体 3 + 每腿 3 个关节 = 9 个数，电机 6 个。切换踩地情况，拖身体看腿怎么跟。',
        bodyS: '腾在半空时，你能摆出任何姿势，却没法靠扭腰让自己换个地方。脚踩住地面后，一蹬腿身体就走了：地面帮你管住了那几个没电机的量。',
        one: '脚踩实，身体才能被关节电机间接管住。', next: '地面到底给了机器人什么？',
        note: '"踩实"要求接触力一直合格（下面几步讲什么叫合格）；脚一滑或一翘，这些约束就没了。',
        ex: { q: '空间人形有 36 个自由度，两只脚都踩实，还剩几个数能自由变？', s: ['每只踩实的脚固定 6 个数', '\\(36-6\\times2\\)'], a: '24' },
        scene: '2d', view: { x: [-1.6, 1.8], y: [-.5, 2.6] },
        knobs: [{ type: 'chips', k: 'st', label: '脚', opts: [[0, '都腾空'], [1, '左脚踩实'], [2, '两脚踩实']], val: 2 }],
        init(s) { s.p = [0, 1.65]; },
        drag: '拖绿点移动身体',
        draw(g, s) {
          const b = s.p, st = +s.st, home = [-.45, .45];
          floor(g, -1.4, 1.6);
          [-1, 1].forEach((k, i) => {
            const fixed = i < st, foot = fixed ? [home[i], 0] : [b[0] + home[i], b[1] - 1.4];
            const P = legPose(b, foot, k); L.chain(g, P, { c: fixed ? 'blue' : 'gray', w: 9 });
            if (fixed) g.line(foot[0] - .08, 0, foot[0] + .33, 0, { c: 'red', w: 7 });
          });
          g.rect(b[0] - .32, b[1] - .35, .64, .65, { fill: 'blue', fa: .25, c: 'blue', w: 2.5, r: 8 });
          g.handle('b', s.p, { c: 'green', min: [-.35, 1.5], max: [.35, 1.75] });
          g.text(.1, 2.4, `9 个数 − 固定掉 ${3 * st} = ${9 - 3 * st} 个自由`, { bold: 1, fs: 18 });
        },
        info: s => +s.st === 0 ? '腾空：9 个自由度、6 个电机，身体的 3 个数没有电机直接推' : +s.st === 1 ? '左脚踩实：右腿悬着，身体可以靠左腿的电机挪动' : '两脚踩实：只剩 3 个自由的数，正好是身体的 x、y、转角；6 个电机还有余力互相较劲'
      },
      {
        sec: 'C 靠接触', title: '空中挥手，重心走不走',
        g: { q: '机器人跳起腾空，落地前使劲把双臂挥向右上方。整台机器人的重心轨迹会因此改变吗？', o: ['会整体往右多走出一段', '仍然沿原来的抛物线走', '会整体往上多升高一截'], a: 1, why: '手臂给身体的力和身体给手臂的力成对抵消，算整台机器人时只剩重力。身体往反方向让了一点，重心不动。' },
        why: ['得知道哪些东西能改变机器人整体的运动，哪些不能。', '走路、跳跃、推东西都从这一条出发。', '日常：体操运动员在空中做动作｜工业现场：带机械臂的卫星在轨道上干活'],
        q: '只动自己的关节，能改变整台机器人的运动吗？',
        body: '把整台机器人当一个整体：内部关节之间的力成对出现、互相抵消。剩下的只有<b>外力</b>。总质量 \\(m\\) 的重心 \\(\\mathbf c\\)（按质量加权的平均位置）满足\\[m\\ddot{\\mathbf c}=m\\mathbf g+\\sum \\mathbf f_{\\text{接触}}\\]\\(\\ddot{\\mathbf c}\\) 是重心的加速度，\\(\\mathbf g\\) 是向下的 9.81 m/s²。腾空时接触力为零，重心只做抛体运动。画面身体 40 kg、两臂共 10 kg（两条手臂重叠着画成一条）。',
        bodyS: '你从台阶跳下来时，手臂怎么划，身体这一团东西的中心仍照同一条弧线落下。手往右伸，身子就往左让一点，两下刚好抵消。',
        hard: '对第 \\(i\\) 个部件写牛顿第二定律：\\(m_i\\ddot{\\mathbf p}_i=m_i\\mathbf g+\\mathbf f_i^{\\text{外}}+\\sum_j\\mathbf f_{ij}\\)。全部相加，由 \\(\\mathbf f_{ij}=-\\mathbf f_{ji}\\) 内力项为零，左边正是 \\(m\\ddot{\\mathbf c}\\)（因为 \\(m\\mathbf c=\\sum m_i\\mathbf p_i\\)）。',
        note: '把每条手臂的质量放在手上当一个点，没算身体的转动。重心走抛物线这一点与这些简化无关。',
        one: '重心只听外力：重力和接触力。', next: '那脚能从地面要到多大的力？',
        scene: '2d', view: { x: [.6, 4.2], y: [0, 3.35] },
        knobs: [{ k: 'sw', label: '手臂挥动角（°）', min: 0, max: 180, step: 10, val: 150 }],
        draw(g, s, t) {
          floor(g, .8, 4, .25);
          const locked = s.locked, F = flight(locked ? 0 : t * .5, rad(s.sw));
          const arc = range(41, i => flight(i * .0212, 0).c); g.path(arc, { c: 'gray', w: 2, dash: true });
          g.rect(F.body[0] - .22, F.body[1] - .45, .44, .9, { fill: 'blue', fa: .25, c: 'blue', w: 2.5, r: 10 });
          L.chain(g, [[F.body[0], F.body[1] + .3], F.hand], { w: 8 }); g.dot(...F.hand, { r: 9, c: 'blue' });
          g.dot(...F.c, { r: 7, c: 'gold', ring: 'white', w: 2 }); g.text(F.c[0], F.c[1], '重心', { dx: -34, bold: 1, c: 'gold' });
          g.text(2.4, 3.18, locked ? '腾空中，手臂要往右上方挥' : '虚线：抛体轨迹', { bold: 1 });
        },
        info: s => { if (s.locked) return ''; const F = flight(.8, rad(s.sw)), F0 = flight(.8, 0); return `比起手臂一直垂着，身体多让开了 <b>${fmt(Math.hypot(F.body[0] - F0.body[0], F.body[1] - F0.body[1]) * 100, 0)} cm</b>，重心位置一样`; }
      },
      {
        sec: 'C 靠接触', title: '脚底能给多大的力',
        why: ['身体的加速度全靠脚底的力，这个力有限度。', '决定机器人能多快起步、会不会打滑。', '日常：冰上起步一蹬就滑｜工业现场：湿地面上的搬运机器人必须放慢加速'],
        q: '接触力有什么限制？',
        body: '地面只能<b>推</b>脚，不能拉：垂直力 \\(f_z\\ge0\\)。沿地面的力靠摩擦，最多是\\[|f_x|\\le\\mu f_z\\]\\(\\mu\\) 是<b>摩擦系数</b>，没有单位。超过上限就打滑（这里把打滑时的摩擦力也按 \\(\\mu f_z\\) 算）。于是 \\(\\ddot c_x=f_x/m,\\ \\ddot c_z=f_z/m-g\\)。画面里 \\(m=50\\) kg，\\(f\\) 是两只脚合起来的力；真机上每只脚还要各自满足这两条。红箭头必须落在虚线夹角里。',
        bodyS: '推冰箱时脚底一滑，就是你想要的水平力超过了地面肯给的量。压得越实、地面越糙，肯给的越多；人跳在半空，一点也要不到。',
        one: '脚底力只能推，水平分量不超过 μ 倍垂直力。', next: '手推东西，又会对身体做什么？',
        ex: { q: '50 kg 机器人脚底合力 \\(f_x=100\\) N、\\(f_z=490.5\\) N。重心加速度是多少？若 \\(\\mu=0.6\\)、不让重心上下动，水平加速度最大多少？', s: ['\\(\\ddot c_x=100/50=2\\)，\\(\\ddot c_z=490.5/50-9.81=0\\)', '不上下动即 \\(f_z=mg\\)，于是 \\(\\ddot c_x\\le\\mu g=0.6\\times9.81\\)'], a: '(2, 0) m/s²；最大约 5.89 m/s²' },
        scene: '2d', view: { x: [-3, 3], y: [-.5, 4.6] },
        knobs: [{ k: 'fx', label: '想要的水平力（N）', min: -400, max: 400, step: 20, val: 100 }, { k: 'fz', label: '垂直力（N）', min: 0, max: 900, step: 30, val: 480 }, { k: 'mu', label: '摩擦系数 μ', min: .1, max: 1, step: .05, val: .5 }],
        draw(g, s) {
          const c = contact(s), k = .0042, h = Math.atan(s.mu), o = [0, 0];
          floor(g, -2.8, 2.8);
          g.line(0, 0, -3.9 * Math.sin(h), 3.9 * Math.cos(h), { c: 'mut', w: 2, dash: true }); g.line(0, 0, 3.9 * Math.sin(h), 3.9 * Math.cos(h), { c: 'mut', w: 2, dash: true });
          if (s.fz > 0) g.arrow(...o, c.fx * k, s.fz * k, { c: 'red', w: 5 });
          if (c.over && s.fz > 0) g.arrow(...o, clamp(s.fx * k, -2.8, 2.8), s.fz * k, { c: 'gray', w: 2, dash: true });
          g.line(-.28, 0, .28, 0, { c: 'blue', w: 10 });
          g.text(0, 4.35, c.over ? '要的力超过上限：脚打滑' : s.fz === 0 ? '脚没压地：什么力都没有' : '在夹角里：脚不滑', { bold: 1, fs: 18, c: c.over || s.fz === 0 ? 'red' : 'green' });
        },
        info: s => { const c = contact(s); return `地面实际给的水平力 ${neg(fmt(c.fx, 0))} N（上限 ${fmt(c.lim, 0)} N）<br>重心加速度：水平 <b>${neg(fmt(c.ax, 2))}</b>，竖直 <b>${neg(fmt(c.az, 2))}</b> m/s²`; }
      },
      {
        sec: 'C 靠接触', title: '推一个很重的箱子',
        g: { q: '50 kg 的机器人站在很滑的地面上（μ = 0.2），用手推一个又重又涩的箱子。手上的力越加越大，谁会先动？', o: ['箱子先往前面滑动', '两个东西一起滑动', '机器人先往后滑动'], a: 2, why: '箱子要约 157 N 才动，而机器人脚下最多给约 98 N 的摩擦。箱子把同样大的力反推给手，先顶不住的是机器人。' },
        why: ['推东西是机器人最常见的手上活之一。', '这一步把"用手干活"和"站稳走路"连在一起。', '日常：在地板上挪一件重家具｜工业现场：移动底盘上的机械臂用力拧螺丝'],
        q: '手上用力，身体会受到什么？',
        body: '作用力和反作用力：手推箱子 \\(F\\)，箱子就反推手 \\(F\\)。想站着不动，脚底要给出向前的 \\(F\\)，于是 \\(F\\le\\mu_{\\text{脚}}\\,m_{\\text{机}}g\\)。箱子要动则需 \\(F>\\mu_{\\text{箱}}\\,m_{\\text{箱}}g\\)。哪个上限小，哪个先动。画面箱子 40 kg、\\(\\mu_{\\text{箱}}=0.4\\)。拖力，切换地面。<br>操作和行走是同一件事：<b>通过接触改变运动</b>，一个改变物体的，一个改变自己的。',
        bodyS: '在滑地板上推一个沉箱子，你使的劲越大，自己退得越快。箱子不在乎你胳膊多有力，它只看你脚底抓不抓得住。',
        one: '操作和行走都靠接触力，而且互相牵连。', next: '端着一杯水，身体能多快起步？',
        note: '按缓慢加力算，把静摩擦和滑动摩擦当作同一个 μ，也没考虑机器人被推得向后翻（第 10 章）。',
        ex: { q: '接着画面的数：地面换成 \\(\\mu=0.5\\)，箱子和机器人谁先动？', s: ['机器人上限 \\(0.5\\times50\\times9.81=245\\) N', '箱子门槛 \\(0.4\\times40\\times9.81=157\\) N'], a: '箱子先动' },
        scene: '2d', view: { x: [-1.6, 2.4], y: [-.4, 2.3] },
        knobs: [{ k: 'F', label: '手上想使的力 F（N）', min: 0, max: 260, step: 10, val: 160 }, { type: 'chips', k: 'mu', label: '脚下 μ', opts: [[.2, '0.2 很滑'], [.5, '0.5 一般']], val: .2 }],
        draw(g, s, t) {
          s.mu = +s.mu; const p = push(s), m = s.locked || p.who === 'none' ? 0 : ease(seg(t % 3, .3, 2.2)) * .48, xr = p.who === 'robot' ? -m : 0, xb = p.who === 'box' ? m : 0, rx = xr + .42;
          floor(g, -1.5, 2.3);
          g.rect(rx - .62, .18, .42, 1.1, { fill: 'blue', fa: .25, c: 'blue', w: 2.5, r: 10 }); g.circle(rx - .41, 1.46, .14, { fill: 'blue', fa: .25, c: 'blue', w: 2 });
          L.chain(g, [[rx - .5, .2], [rx - .62, .02]], { w: 8 }); L.chain(g, [[rx - .32, .2], [rx - .2, .02]], { w: 8 });
          /* 手始终贴在箱子上，手臂从弯到快伸直 */
          const [e, h] = L.ik2([rx - .32, 1.05], [xb + .45, .8], .45, .45, -1); L.chain(g, [[rx - .32, 1.05], e, h], { w: 8 }); g.dot(...h, { r: 6, c: 'red' });
          g.rect(xb + .45, 0, .85, 1.05, { fill: 'gold', fa: .3, c: 'gold', w: 2.5, r: 4 }); g.text(xb + .87, .5, '40 kg', { bold: 1 });
          if (s.locked) { g.text(.4, 2.05, '地面很滑，力越加越大', { bold: 1 }); return; }
          if (s.F > 0) { g.arrow(xb + .45, 1.2, xb + .45 + p.F * .004, 1.2, { c: 'red', w: 4 }); g.arrow(h[0], 1.45, h[0] - p.F * .004, 1.45, { c: 'purple', w: 4 }); g.text(xb + .45, 1.2, '手推箱子', { c: 'red', fs: 13, bold: 1, align: 'left', dy: -12 }); g.text(h[0], 1.45, '箱子反推手', { c: 'purple', fs: 13, bold: 1, align: 'right', dy: -12 }); }
          g.text(.4, 2.05, p.who === 'robot' ? '机器人向后滑' : p.who === 'box' ? '箱子向前滑' : '谁都不动', { bold: 1, fs: 20, c: p.who === 'none' ? 'ink' : 'red' });
        },
        info: s => { if (s.locked) return ''; const p = push({ F: s.F, mu: +s.mu }); return `脚底上限 <b>${fmt(p.robLim, 0)} N</b>，箱子门槛 <b>${fmt(p.boxLim, 0)} N</b>；两手实际传出的力 ${fmt(p.F, 0)} N`; }
      },
      {
        sec: 'D 端杯水', title: '端着水能多快起步',
        why: ['身体怎么加速，杯里的水就跟着受什么。', '手上的任务会反过来限制脚下怎么走。', '日常：端着满碗汤走路，不敢一下子迈大步｜工业现场：运液体的移动机器人限制加减速'],
        q: '手里的水，对身体的加速度有什么要求？',
        body: '杯子水平加速 \\(a\\) 时，水面倾斜角 \\(\\theta\\) 满足\\[\\tan\\theta=\\frac{a}{g}\\]杯口半径 \\(r\\)，一侧水面升高 \\(r\\,a/g\\)。水面离杯口 \\(h\\)，不洒要求 \\(a\\le g\\,h/r\\)。脚底另有上限 \\(\\mu g\\)。机器人实际能用的加速度取两者中<b>小的那个</b>。画面 \\(r=4\\) cm。拖加速度，切换水的多少和地面。',
        bodyS: '公交车一起步，杯里的水就往后涌。起步越猛，涌得越高。水倒得满，就只能慢慢起步；地面滑，也只能慢慢起步。两条里管得严的那条说了算。',
        hard: '在随杯子一起加速的视角里，水除了受重力 \\(\\mathbf g\\)，还像受到向后的 \\(-\\mathbf a\\)。静止时水面垂直于合成方向，合成方向偏离竖直 \\(\\arctan(a/g)\\)，水面就倾斜同样的角。',
        note: '这是加速度稳定后的水面。突然起步时水会晃过头，真机要留更大的余量。',
        one: '能用的加速度由水和脚底里更严的那个决定。', next: '这门课怎么一步步教会机器人做完这件事？',
        ex: { q: '\\(r=4\\) cm，水面离杯口 1 cm，\\(\\mu=0.5\\)。最大加速度？', s: ['水：\\(g\\,h/r=9.81\\times1/4=2.45\\) m/s²', '脚底：\\(\\mu g=4.9\\) m/s²'], a: '2.45 m/s²（水管得更严）' },
        scene: '2d', view: { x: [-3.2, 3.2], y: [-1.6, 2.9] },
        knobs: [{ k: 'a', label: '身体加速度 a（m/s²）', min: 0, max: 6, step: .1, val: 2 }, { type: 'chips', k: 'h', label: '水面离杯口', opts: [[1, '1 cm'], [2, '2 cm']], val: 1 }, { type: 'chips', k: 'mu', label: '地面 μ', opts: [[.2, '0.2'], [.5, '0.5']], val: .5 }],
        draw(g, s) {
          const h = +s.h, mu = +s.mu, wl = G * h / 4, fl = mu * G, tan = s.a / G;
          const R4 = 1.2, top = 1.8, level = top - h * R4 / 4, rise = R4 * tan, spill = s.a > wl + 1e-9, hi = Math.min(level + rise, top), lo = level - rise;
          g.poly([[-R4, -.2], [R4, -.2], [R4, lo], [-R4, hi]], { fill: 'sky', fa: .5, c: 'sky', w: 2 });
          g.path([[-R4, top], [-R4, -.2], [R4, -.2], [R4, top]], { c: 'ink', w: 4 });
          g.line(-R4 - .3, level, R4 + .3, level, { c: 'mut', w: 1.5, dash: true });
          if (s.a > 0) g.arrow(1.6, .7, 1.6 + s.a * .22, .7, { c: 'green', w: 5 });
          g.text(2.2, 1.05, '加速度', { c: 'green', bold: 1 });
          if (spill) { g.dot(-R4 - .18, top - .1, { r: 6, c: 'sky' }); g.dot(-R4 - .3, top - .45, { r: 5, c: 'sky' }); }
          const slip = s.a > fl + 1e-9;
          g.text(0, 2.55, spill && slip ? '水洒了，脚也打滑' : spill ? '水洒了' : slip ? '脚打滑' : '水没洒，脚不滑', { bold: 1, fs: 19, c: spill || slip ? 'red' : 'green' });
          g.text(0, -.8, `水的上限 ${fmt(wl, 2)}    脚底上限 ${fmt(fl, 2)}  (m/s²)`, { bold: 1 });
        },
        info: s => { const wl = G * +s.h / 4, fl = +s.mu * G; return `水面倾角 ${fmt(LA.deg(Math.atan(s.a / G)), 1)}°；能用的最大加速度 <b>${fmt(Math.min(wl, fl), 2)} m/s²</b>，这次由${wl < fl ? '水' : '脚底'}决定`; }
      },
      {
        sec: 'D 端杯水', title: '一章添一种本事',
        why: ['端一杯水要用到好几种能力，缺一种就做不成。', '知道每章补哪一块，学的时候不迷路。', '日常：学做一道菜，先认清要练刀工、火候、调味｜工业现场：移动操作项目按定位、移动、抓取分模块'],
        q: '从"数自由度"到"端到水"，还缺什么？',
        body: '本章的式子只说清了<b>整台</b>机器人受力怎么动。端水还需要：描述手的姿态和速度（第 2、3 章），让手按想要的方式出力（第 4、5 章），利用多出来的关节同时做几件事（第 6、7 章），两手抓稳（第 8、9 章），用腿或轮子过去（第 10、11 章），看着目标做完（第 12 章）。点一种本事看它在哪几章。',
        bodyS: '就像教一个孩子帮你倒水：先认得左右上下，再会轻拿轻放，再能边走边看路。每样单独练，最后串起来。',
        one: '十二章，逐个给机器人补齐端水要的本事。', next: '手朝哪边，该用什么数来写？下一章讲姿态。',
        scene: '2d', view: { x: [0, 10], y: [0, 9] },
        knobs: [{ type: 'chips', k: 'sk', label: '想要的本事', opts: [['pose', '说清姿态'], ['force', '手上用力'], ['many', '一心多用'], ['grasp', '抓稳'], ['move', '过去'], ['see', '看着拿']], val: 'pose' }],
        draw(g, s) {
          const k = SKILL[s.sk];
          g.text(5, 8.55, k.t, { bold: 1, fs: 19, c: 'gold' });
          CH.forEach((n, i) => {
            const col = g.narrow ? 0 : i < 6 ? 0 : 1, x = g.narrow ? .8 : .35 + col * 4.9, y = g.narrow ? 7.85 - i * .66 : 7.6 - (i % 6) * 1.2, h = g.narrow ? .56 : .95, w = g.narrow ? 8.4 : 4.4, on = k.ch.includes(i + 1);
            g.rect(x, y - h, w, h, { fill: on ? 'gold' : 'panel', fa: on ? .45 : 1, c: on ? 'gold' : 'line', w: on ? 3 : 1.2, r: 8 });
            g.text(x + .25, y - h / 2, `${i + 1}  ${n}`, { align: 'left', bold: on, fs: g.narrow ? 13 : 14, bg: false });
          });
        },
        info: s => `${SKILL[s.sk].t}：第 ${SKILL[s.sk].ch.join('、')} 章`
      }
    ],
    quiz: [
      { q: '一台固定机械臂和一台同样关节数的人形上半身装在腿上。位形描述上最本质的区别是什么？', o: ['人形连杆的质量分布要复杂得多', '人形的关节转动速度要快得多', '人形要多写身体自身的位置朝向', '人形夹爪的开合方式要多得多'], a: 2, e: '腿上的身体没有固定，位置 3 个数、朝向 3 个数都要写进位形。速度、质量和夹爪样式与"有没有浮动基座"无关。' },
      { q: '平面里一条 4 关节手臂只要求指尖到某点（不管朝向），多出几个自由度？', o: ['2 个', '1 个', '0 个', '4 个'], a: 0, e: '任务要 2 个数，关节 4 个，4 − 2 = 2。若还要求指尖朝向，任务变成 3 个数，才是多出 1 个。' },
      { q: '腾空的机器人只靠转动自己的关节，下面哪一项做不到？', o: ['改变四肢之间的相对角度', '让手相对身体移到别处', '让身体和手臂朝相反的两个方向挪', '让重心离开原来的抛体轨迹'], a: 3, e: '内力成对抵消，重心只听重力和接触力。腾空没有接触力，重心轨迹改不了；身体和手臂可以互相让开。' },
      { q: '站着的机器人脚下 μ = 0.4、垂直合力 600 N。水平合力最多能有多大？', o: ['240 N', '600 N', '1500 N', '360 N'], a: 0, e: '上限是 μ 乘垂直力：0.4 × 600 = 240 N。600 N 是垂直力本身，1500 是除以 μ，360 是 (1 − μ) 倍。' },
      { q: '移动底盘上的机械臂用力推一扇很沉的门，底盘自己向后滑了。原因是什么？', o: ['手臂各个电机能给出的力矩实在不够大', '底盘受到的反推力超过了地面摩擦', '手臂的自由度比任务要求的数少了很多', '底盘上没有装足够数量的可动关节'], a: 1, e: '门把手给手的反作用力和手推门的力一样大，最后要靠地面摩擦抵消；超过 μ 倍压力就滑。电机能出力，才推得出这么大的反作用。' },
      { q: '两只脚的脚底完全贴地不滑时，空间人形哪种说法成立？', o: ['身体的 6 个数多了 6 个电机', '关节电机可以经由腿间接移动身体', '重心从这时起就不再受重力的影响了', '自由度比腾空时更多了'], a: 1, e: '脚固定后，身体位姿和腿的关节角绑在一起，电机转腿就带动身体。没有新增电机，重力照样作用，固定脚让能自由变的数变少。' }
    ],
    drills: [
      { q: '一台人形：两条手臂各 7 个关节，两条腿各 6 个，腰 3 个，没有头部关节。(1) 共几个自由度、几个量没有电机？(2) 两脚踩实，两只手都要指定位置和朝向，还多出几个？', en: 'A humanoid has two 7-joint arms, two 6-joint legs and a 3-joint waist (no head joints). (1) How many degrees of freedom does it have, and how many are unactuated? (2) With both feet flat on the ground and the full pose of both hands prescribed, how many degrees of freedom are left?', s: ['关节数：\\(7\\times2+6\\times2+3=29\\)，即电机数', '浮动基座加 6：\\(29+6=35\\)，没有电机的是这 6 个', '两脚踩实固定 \\(2\\times6=12\\)，两手指定位姿又要 \\(2\\times6=12\\)'], a: '35 个自由度，6 个无电机；剩 \\(35-12-12=11\\) 个' },
      { q: '60 kg 的机器人两脚接触力（水平，垂直）：左 (30, 250) N，右 (60, 400) N，μ = 0.5。脚会打滑吗？重心加速度是多少？', en: 'A 60 kg robot has contact forces (horizontal, vertical) of (30, 250) N on the left foot and (60, 400) N on the right foot, with friction coefficient 0.5. Does a foot slip? What is the acceleration of the center of mass?', s: ['逐脚查：\\(30\\le0.5\\times250=125\\)，\\(60\\le0.5\\times400=200\\)，都不滑', '合力 \\((90,\\ 650)\\) N', '\\(\\ddot c_x=90/60\\)，\\(\\ddot c_z=650/60-9.81\\)'], a: '不打滑；\\(\\ddot{\\mathbf c}\\approx(1.50,\\ 1.02)\\) m/s²' },
      { q: '70 kg 的机器人（脚下 μ = 0.3）推一个 30 kg 的箱子（箱子与地面 μ = 0.5）。力慢慢加大，谁先动，在多大的力时？', en: 'A 70 kg robot (foot friction coefficient 0.3) pushes a 30 kg box (box–floor friction coefficient 0.5). The pushing force is slowly increased. What moves first, and at which force?', s: ['机器人能站住的上限：\\(0.3\\times70\\times9.81=206\\) N', '箱子起动需要：\\(0.5\\times30\\times9.81=147\\) N', '较小的那个先到'], a: '箱子先动，约 147 N' },
      { q: '机器人端着水起步。杯口半径 3.5 cm，水面离杯口 1.4 cm，地面 μ = 0.35。不洒水也不打滑的最大水平加速度是多少？', en: 'A robot starts walking while carrying water. The cup rim radius is 3.5 cm, the water surface is 1.4 cm below the rim, and the floor friction coefficient is 0.35. What is the largest horizontal acceleration without spilling or slipping (steady water surface)?', s: ['水：\\(a\\le g\\,h/r=9.81\\times1.4/3.5=3.92\\) m/s²', '脚底：\\(a\\le\\mu g=0.35\\times9.81=3.43\\) m/s²', '取两者中小的'], a: '约 3.43 m/s²，这次由脚底决定' }
    ],
    summary: [
      { t: '数自由度', d: '关节角之外，浮动身体在空间加 6、平面加 3', f: 'n=6+n_{\\text{关节}}' },
      { t: '多出来的', d: '关节能变的数比任务要的多，可换姿势', f: 'n-m' },
      { t: '欠驱动', d: '身体没有电机；踩实的脚让电机间接管身体', f: '36-6\\times2=24' },
      { t: '重心', d: '只听外力，内部关节改不了它', f: 'm\\ddot{\\mathbf c}=m\\mathbf g+\\sum\\mathbf f' },
      { t: '接触限制', d: '只能推；水平力有摩擦上限', f: 'f_z\\ge0,\\ |f_x|\\le\\mu f_z' },
      { t: '端水', d: '杯里的水限制身体加速度', f: 'a\\le\\min(gh/r,\\ \\mu g)' }
    ],
    read: [
      { b: 'mls', s: '第 1 章（Introduction）', t: '看看灵巧操作这个领域从哪里来，全书讲什么' },
      { b: 'spong', s: '第 1 章（Introduction）', t: '复习机械臂、自由度和工作空间的基本说法' }
    ]
  });
})();
