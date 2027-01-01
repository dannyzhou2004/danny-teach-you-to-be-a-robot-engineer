/* 课程播放器：分步卡片 + 软核/硬核 + 先猜再看 + 小沙盒 + 测验 / 考题 / 术语 / 课标对照。
   数据来自 courses/<id>/course.js（RCI.course）、gloss.js（RCI.gloss）、chNN.js（RCI.chapter）。 */
(function (root) {
  const RCI = root.RCI = { courseData: null, chapters: {}, terms: [], errors: [] };
  RCI.course = c => { RCI.courseData = c; };
  RCI.chapter = (n, c) => { RCI.chapters[n] = c; };
  RCI.gloss = list => { RCI.terms.push(...list); };
  RCI.mock = m => { (RCI.mocks = RCI.mocks || []).push(m); };   // 整门课的模拟考，courses/<id>/mock.js，在 exam.html 里用
  root.R = String.raw;
  /* 本地存储按站点分开：几个教程挂在同一个域名下（例如 github.io）时，进度互不干扰。站点名写在 <html data-site="…"> */
  const SITE = RCI.SITE = ((typeof document !== 'undefined' && document.documentElement && document.documentElement.dataset && document.documentElement.dataset.site) || 'rci') + '.';
  const store = RCI.store = { get(k, d) { try { const v = localStorage.getItem(SITE + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(SITE + k, JSON.stringify(v)); } catch (e) { } } };
  /* 间隔复习：答对升一格、答错回到第 0 格；各格间隔（天）。依据见 docs/LEARNING-SCIENCE.md */
  const GAP = [1, 3, 7, 16, 35, 80], DAY = 864e5;
  RCI.srs = {
    all: () => store.get('srs', {}),
    mark(key, ok) { const d = store.get('srs', {}), x = d[key] || { b: -1 }; x.b = ok ? Math.min(GAP.length - 1, x.b + 1) : 0; x.due = new Date(new Date().setHours(0, 0, 0, 0)).getTime() + GAP[x.b] * DAY; d[key] = x; store.set('srs', d); return GAP[x.b]; },
    due: () => { const d = store.get('srs', {}), t = Date.now(); return Object.keys(d).filter(k => d[k].due <= t); }
  };
  /* 学习记录（只存在本机浏览器）：第一次作答的对错、错选了哪一项、哪一步标了"没看懂"。
     存档文件用 tools/feedback.mjs 汇总，就知道该改哪一步。 */
  RCI.log = {
    all: () => store.get('log', { q: {}, g: {}, u: {} }),
    pick(kind, key, j, a) { const d = RCI.log.all(), x = d[kind][key] = d[kind][key] || { n: 0, ok: 0, w: {} }; x.n++; if (j === a) x.ok++; else x.w[j] = (x.w[j] || 0) + 1; store.set('log', d); },
    lost(key, on) { const d = RCI.log.all(); if (on === undefined) return !!d.u[key]; if (on) d.u[key] = 1; else delete d.u[key]; store.set('log', d); return on; }
  };
  if (typeof document === 'undefined' || root.__HEADLESS) return;

  const $ = id => document.getElementById(id), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'), H = s => root.TEX.html(s);
  const Q = new URLSearchParams(location.search), SHOT = Q.has('shot'); root.__SHOT = SHOT;
  const two = n => String(n).padStart(2, '0');

  RCI.boot = function () {
    const C = RCI.courseData, NCH = C.chapters.length;
    const CH = Math.min(NCH, Math.max(1, parseInt((location.hash.match(/#ch(\d+)/) || [])[1] || store.get('last.' + C.id, 1))));
    /* 换过章之后按浏览器后退 / 前进：历史条目上记着章号，和当前这章不同就重新载入 */
    addEventListener('popstate', e => { if (e.state && e.state.ch && e.state.ch !== CH) location.reload(); });
    addEventListener('hashchange', () => { if (history.state && history.state.ch) return; if (/#ch\d+/.test(location.hash)) { history.replaceState(null, '', location.pathname + location.hash); location.reload(); } });
    const s = document.createElement('script'); s.src = 'ch' + two(CH) + '.js?v=' + (C.version || 1);
    s.onload = () => { if (!RCI.chapters[CH]) return showErr('第 ' + CH + ' 章的脚本没有注册内容'); start(C, CH, RCI.chapters[CH]); };
    s.onerror = () => showErr('第 ' + CH + ' 章加载失败：' + s.src); document.body.appendChild(s);
  };
  function showErr(m) { RCI.errors.push(m); console.error('[RCI]', m); let e = $('err'); if (!e) { e = document.createElement('div'); e.id = 'err'; document.body.appendChild(e); } e.textContent = m; }

  /* ---------- 术语链接 ---------- */
  function glossary() {
    const keys = []; RCI.terms.forEach((g, i) => (g.k || [g.t]).forEach(k => keys.push([k, i]))); keys.sort((a, b) => b[0].length - a[0].length);
    if (!keys.length) return { link() { }, close() { } };
    const map = new Map(keys), re = new RegExp(keys.map(([k]) => { const e = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return /^[\x20-\x7e]+$/.test(k) ? '(?<![A-Za-z0-9])' + e + '(?![A-Za-z0-9])' : e; }).join('|'), 'g');
    const box = document.createElement('div'); box.id = 'gloss'; box.hidden = true; document.body.appendChild(box);
    const close = () => { box.hidden = true; };
    function open(i, el) { const g = RCI.terms[i]; box.innerHTML = `<button class="x" type="button" aria-label="关闭">×</button><h4>${H(g.t)}</h4><div class="tr">${[g.en && 'EN ' + esc(g.en), g.de && 'DE ' + esc(g.de)].filter(Boolean).join('　·　')}</div><div>${H(g.d)}</div>`; box.hidden = false; const r = el.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight; /* 放在卡片外面，不盖住正在读的字：宽屏放右边，手机放卡片上方 */ const c = $('card').getBoundingClientRect(), side = c.right + 12 + w < innerWidth - 8; box.style.left = (side ? c.right + 12 : LA.clamp(r.left, 12, innerWidth - w - 12)) + 'px'; box.style.top = LA.clamp(side ? r.top - 14 : c.top - h - 8 > 8 ? c.top - h - 8 : r.top - h - 8 > 8 ? r.top - h - 8 : r.bottom + 8, 8, Math.max(8, innerHeight - h - 12)) + 'px'; box.querySelector('.x').onclick = close; }
    document.addEventListener('click', e => { const b = e.target.closest('.term'); if (b) { e.stopPropagation(); open(+b.dataset.t, b); } else if (!e.target.closest('#gloss')) close(); });
    function link(el, used, skip = []) { if (!el) return; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('math,button,summary,h2,.chh,a,select,output') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT }), ns = []; while (w.nextNode()) ns.push(w.currentNode); ns.forEach(n => { const s = n.nodeValue; re.lastIndex = 0; let m, p = 0, f = null; while ((m = re.exec(s))) { const i = map.get(m[0]); if (used.has(i) || skip.includes(m[0])) continue; used.add(i); f = f || document.createDocumentFragment(); f.append(s.slice(p, m.index)); const b = document.createElement('button'); b.type = 'button'; b.className = 'term'; b.dataset.t = i; b.textContent = m[0]; f.append(b); p = m.index + m[0].length; } if (f) { f.append(s.slice(p)); n.replaceWith(f); } }); }
    return { link, close };
  }

  /* 弹层。solid：做题用，点空白不关；返回的 m 关掉后还能 m.on() 再打开，里面的作答都在 */
  function modal(html, solid) {
    const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="in" role="dialog" aria-modal="true"><button class="x" type="button" aria-label="关闭">×</button>${html}</div>`; let from = null;
    const off = () => { m.remove(); removeEventListener('keydown', k); if (from && from.isConnected) from.focus(); };
    const k = e => { if (e.key === 'Escape') return off(); if (e.key !== 'Tab') return; const f = [...m.querySelectorAll('button,a[href],input,select,summary')].filter(x => !x.disabled && x.offsetParent), a = document.activeElement, i = f.indexOf(a); if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); } };
    m.addEventListener('click', e => { if ((e.target === m && !solid) || e.target.closest('.x')) off(); });
    m.on = () => { const a = document.activeElement; from = a && a !== document.body && a.matches(':focus-visible') ? a : null; addEventListener('keydown', k); document.body.appendChild(m); m.querySelector('.x').focus({ preventScroll: true }); return m; }; m.off = off; return m.on();
  }

  function start(C, CH, ch) {
    document.documentElement.style.setProperty('--c', C.color || 'var(--acc)'); store.set('last.' + C.id, CH);
    document.title = `第 ${CH} 章 ${ch.title} · ${C.title} ${C.code}`;
    $('code').textContent = C.code; $('code').title = C.title + ' · ' + C.en;
    $('chSel').innerHTML = C.chapters.map((c, i) => `<option value="${i + 1}"${i + 1 === CH ? ' selected' : ''}>第 ${i + 1} 章 · ${esc(c.title)}</option>`).join('');
    $('chSel').onchange = e => { location.hash = '#ch' + e.target.value; };
    const steps = ch.steps, G = glossary();
    let level = Q.get('lvl') || store.get('level', 'easy'), hard = Q.has('hard') || store.get('hard', false), labels = true, speed = store.get('speed', 1), paused = false, idx = 0, T = 0, st = null, s = {}, broken = false;
    /* 一步分几幕，一刻只给一件事：intro 开场 → why 起因 → guess 选择（选完在原地看后果）→ main 讲解。
       只在宽屏上分幕；手机上一直是 main，整张卡片照旧。当前这一幕写在 <body data-beat>，样式全看它。 */
    const film = () => innerWidth > 760 && innerHeight > 500; let beat = 'main';
    const beats = () => !film() ? ['main'] : [idx === 0 && ch.intro && 'intro', S2('why') && 'why', gOf() && 'guess', 'main'].filter(Boolean);
    const scene = () => beat === 'guess' && !locked() ? 'told' : beat;
    const guessed = {}, prog = store.get('prog.' + C.id, {}); prog[CH] = prog[CH] || { seen: [] }; prog[CH].n = steps.length;
    /* 猜过的题和停在哪一步都记着：刷新、下次再来，接着学 */
    if (!SHOT) Object.entries(prog[CH].g || {}).forEach(([i, j]) => { const x = steps[i] && steps[i].g; if (x && x.o[j] !== undefined) guessed[i] = j; });
    const saveProg = () => { if (!SHOT) store.set('prog.' + C.id, prog); };
    const S2 = k => level === 'easy' && st[k + 'S'] ? st[k + 'S'] : st[k];
    const gOf = () => level === 'easy' && st.gS ? Object.assign({}, st.g, st.gS) : st.g, locked = () => !!gOf() && guessed[idx] == null;

    /* ---------- 舞台 ---------- */
    const g2 = G2.create($('stage2')); let w3 = null; const need3 = steps.some(x => x.scene === '3d');
    if (need3) { try { w3 = G3.create($('stage3')); } catch (e) { showErr('这台设备打不开 WebGL，3D 画面无法显示：' + e.message); } }
    function safe() { const W = innerWidth, Hh = innerHeight, tb = $('top').getBoundingClientRect().bottom; let r; if (W <= 760) { const c = $('card').getBoundingClientRect(); r = { x: 14, y: tb + 6, w: W - 28, h: Math.max(80, c.top - tb - 56) }; } else if (film() && beat !== 'main') { const n = scene(); r = { x: 40, y: tb + 14, w: W - 80, h: Math.max(160, $('card').getBoundingClientRect().top - tb - 14 - (n === 'told' ? 64 : 22)) }; } else { const cw = $('card').offsetWidth + 14; r = { x: cw + 34, y: tb + 16, w: W - cw - 34 - 34, h: Hh - tb - 16 - 78 }; } safe.to = r; if (SHOT || !safe.ok || !film() || calm) aim(r); return r; }
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, aim = r => { safe.ok = 1; g2.S.safe = Object.assign({}, r); if (w3) w3.S.safe = g2.S.safe; };
    /* 换幕时画面滑到新位置，不是一跳 */
    const glide = dt => { const a = g2.S.safe, b = safe.to; if (!b || !safe.ok) return; const k = 1 - Math.exp(-dt * 7), d = ['x', 'y', 'w', 'h'].map(q => b[q] - a[q]); if (d.every(v => Math.abs(v) < .5)) return void (d.some(v => v) && aim(b)); aim({ x: a.x + d[0] * k, y: a.y + d[1] * k, w: a.w + d[2] * k, h: a.h + d[3] * k }); };
    /* 工具栏多高、卡片多高写进样式变量：卡片永远在工具栏下面，倍速条永远在卡片上面 */
    const vars = () => { const t = Math.ceil($('top').getBoundingClientRect().bottom), c = $('card').offsetHeight, q = document.documentElement.style; if (t !== vars.t) q.setProperty('--toph', (vars.t = t) + 'px'); if (c !== vars.c) { q.setProperty('--cardh', (vars.c = c) + 'px'); if (film() && beat !== 'main' && safe.ok) safe(); } };
    if (root.ResizeObserver) { const o = new ResizeObserver(() => requestAnimationFrame(vars)); o.observe($('card')); o.observe($('top')); }
    const bigK = () => innerWidth <= 760 ? 1 : innerHeight >= 1000 ? 1.35 : innerHeight >= 820 ? 1.22 : 1.12;
    /* 画布上的字放大以后互相碰到了，就把这一步的画布字缩回来一档，最小回到原来的大小 */
    const crash = () => { const L = (g2.S.boxes || []).filter(b => !b.rot && !b.tex); return L.some((a, i) => L.some((c, j) => j > i && Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x) > 5 && Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y) > 6)); };
    const shy = () => { while (g2.S.fk > 1 && st.scene !== '3d' && crash()) { g2.S.fk = Math.max(1, g2.S.fk - .08); frame(0, true); } };
    function size() { vars(); g2.S.fk = bigK(); safe.ok = 0; const d = Math.min(2, devicePixelRatio || 1); g2.resize(innerWidth, innerHeight, d); if (w3) w3.resize(innerWidth, innerHeight); safe(); }
    addEventListener('resize', () => { const f = film.on; size(); if (st && f !== film()) { beat = 'main'; if (film() && locked()) beat = 'guess'; render(); } refit(); });
    if (document.fonts) document.fonts.ready.then(() => refit());
    function skin(n) { document.body.dataset.skin = n; g2.S.skin = n; if (w3) w3.setSkin(n); $('bSkin').textContent = n === 'doc' ? '换成浅色' : '换成深色'; $('bSkin').removeAttribute('aria-pressed'); if (st && st.scene === '3d') { const o = s; enter(); (st.knobs || []).forEach(k => { if (k.k && o[k.k] !== undefined) { s[k.k] = o[k.k]; if (k.on) guard('旋钮', () => k.on(s[k.k], s)); } }); knobs(); } }
    g2.onDrag = () => { s.dragged = true; dirty = true; };
    g2.onTap = (x, y) => { if (st && st.tap && g2.cur) { try { st.tap(g2.cur, s, g2.cur.inv(x, y)); } catch (e) { showErr(e.message); } dirty = true; } };
    let dirty = false;
    const guard = (what, f) => { if (broken) return; try { f(); } catch (e) { broken = true; showErr(`第 ${idx + 1} 步 ${what} 出错：${e.message}`); console.error(e); } };
    function enter() {
      T = 0; broken = false; s = { lvl: level, t: 0 }; (st.knobs || []).forEach(k => { if (k.k && k.val !== undefined) s[k.k] = k.val; });
      const is3 = st.scene === '3d' && w3; $('stage3').hidden = !is3; $('stage2').hidden = !!is3;
      guard('init', () => { if (st.init) st.init(s); });
      if (is3) guard('build', () => { w3.clear(); w3.view(st.cam || {}, SHOT || !w3.once); w3.once = 1; if (st.build) st.build(w3, s); });
      frame(0, true); // 先画一帧：按钮和读数要用到 draw/tick 里算出的状态
    }
    function frame(dt, draw) {
      s.locked = locked(); if (!s.locked) T += dt; s.t = T;
      if (st.scene === '3d' && w3) { w3.S.labels = labels; guard('tick', () => { if (st.tick) st.tick(w3, s, T, dt); }); w3.stepCam(Math.max(dt, .016)); if (draw) w3.render(); }
      else { g2.S.labels = labels; if (g2.S.boxes) g2.S.boxes.length = 0; guard('draw', () => { const g = g2.cur = g2.begin(st.view, T); try { st.draw(g, s, T, dt); } finally { g2.end(); } }); }
    }

    /* ---------- 卡片 ---------- */
    const secs = []; steps.forEach((x, i) => { if (!secs.find(y => y.n === x.sec)) secs.push({ n: x.sec, i }); });
    $('secs').innerHTML = secs.map(x => `<button type="button" data-i="${x.i}">${esc(x.n)}</button>`).join('');
    $('secs').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
    function info() { if (st.info && !locked()) { let h = ''; guard('info', () => { h = st.info(s) || ''; }); if (h !== info.h) { $('cInfo').innerHTML = H(h); info.h = h; } } else if (info.h !== '') { $('cInfo').innerHTML = ''; info.h = ''; } }
    const told = (g, pk) => film() ? `<div class="tv ${pk === g.a ? 'yes' : 'nope'}"><p class="tr1"><b>${pk === g.a ? '✓ 猜对了' : '✗ 没猜对'}</b><span>你选了：${H(g.o[pk])}</span>${pk === g.a ? '' : `<span class="tright">正确的是：${H(g.o[g.a])}</span>`}</p><p class="gw">${H(g.why)}</p></div>` : `<p><b>你猜的：</b>${H(g.o[pk])} ${pk === g.a ? '<span class="ok">✓ 对了</span>' : '<span class="no">✗ 正确答案：' + H(g.o[g.a]) + '</span>'}</p><p class="gw">${H(g.why)}</p>`;
    /* 宽屏上卡片占满左边一栏，字号跟着内容走：每一步挑一档放得下的最大字号，长的步骤用最小档、卡片内滚动。
       每一幕各挑各的。 */
    const fitted = {}, sizes = () => beat !== 'main' ? (innerHeight >= 1000 ? [1.5, 1.4, 1.3, 1.2, 1.1, 1] : innerHeight >= 820 ? [1.25, 1.18, 1.1, 1, .92] : [1.1, 1.02, .95, .88, .82]) : innerHeight >= 1000 ? [2, 1.9, 1.8, 1.7, 1.6, 1.5] : innerHeight >= 820 ? [1.75, 1.65, 1.55, 1.45, 1.35, 1.25, 1.18] : [1.6, 1.5, 1.4, 1.3, 1.25, 1.18, 1.12];
    function fit() {
      const c = $('card'); if (innerWidth <= 760 || innerHeight <= 500) { c.style.removeProperty('--u'); return; }
      const key = [CH, idx, level, hard, scene()].join(), put = u => c.style.setProperty('--u', u);
      /* 太宽的公式单独缩，不连累整张卡片的字 */
      const slim = () => c.querySelectorAll('.eq,.info,.exs,.exa').forEach(e => { e.style.fontSize = ''; const k = e.clientWidth / e.scrollWidth; if (e.clientWidth && k < .995) e.style.fontSize = Math.max(13, parseFloat(getComputedStyle(e).fontSize) * k * .98) + 'px'; });
      if (fitted[key]) { put(fitted[key]); return slim(); }
      const pick = () => { const L = sizes(); for (const u of L) { put(u); slim(); if (c.scrollHeight <= c.clientHeight) return u; } return L[L.length - 1]; };
      const u = pick();
      put(fitted[key] = u);
    }
    const refit = () => { for (const k in fitted) delete fitted[k]; if (st) place(); };
    function render() {
      if (!beats().includes(beat)) beat = 'main'; if (film() && beat === 'main' && locked()) beat = 'guess'; film.on = film(); if (film()) document.body.dataset.beat = scene(); else delete document.body.dataset.beat; g2.S.boxes = film() ? g2.S.boxes || [] : null; if (film.on && $('wires')) $('wires').innerHTML = '';
      $('cSec').textContent = st.sec + (st.knobs ? ' · 小沙盒' : ''); $('cStep').textContent = `第 ${idx + 1} / ${steps.length} 步`; $('cProg').style.width = (idx + 1) / steps.length * 100 + '%';
      $('cTitle').innerHTML = H(st.title); $('cQ').innerHTML = H(st.q); $('cQ').hidden = !st.q;
      const w = S2('why'); $('cWhy').innerHTML = w ? ['为什么要它', '有什么用', level === 'easy' ? '实际用在哪' : '工程里'].map((h, i) => w[i] ? `<dt>${h}</dt><dd>${i === 2 ? w[i].split('｜').map(p => '<span class="wl">' + H(p.replace(/^([^：<]{1,8})：/, '<b>$1：</b>')) + '</span>').join('') : H(w[i])}</dd>` : '').join('') : '';
      $('cIntro').innerHTML = idx === 0 && ch.intro ? `<div class="chh"><small>${esc(C.code)}　${esc(C.title)}</small><strong>第 ${CH} 章　${H(ch.title)}</strong><i>${esc(ch.en || '')}</i></div><details class="intro" ${film() || CH === 1 || !prog[CH].seen.length ? 'open' : ''}><summary>开始之前</summary>${ch.intro.need ? '<div><b>需要先知道：</b>' + H(ch.intro.need) + '</div>' : ''}<div><b>学完这一章，你能：</b><ol>${ch.intro.goals.map(x => '<li>' + H(x) + '</li>').join('')}</ol></div>${CH > 1 ? '<div style="margin-top:8px"><button class="btn" type="button" data-warm>先回忆 3 题（来自前面几章）</button></div>' : ''}</details>` : '';
      const g = gOf(), lk = locked();
      if (g && !lk) $('cGuess').innerHTML = told(g, guessed[idx]);
      else if (g) { const ord = g.o.map((_, i) => i).sort((x, y) => ((x * 7 + idx) % 5) - ((y * 7 + idx) % 5)); $('cGuess').innerHTML = `<p><b>先猜一猜：</b>${H(g.q)}</p><div class="go">${ord.map((j, n) => `<button class="btn" type="button" data-g="${j}"><kbd>${n + 1}</kbd><span>${H(g.o[j])}</span></button>`).join('')}</div><p class="gs">动画已暂停，讲解先收起来。猜错没关系，猜完再看。</p>`; }
      else $('cGuess').innerHTML = '';
      $('card').classList.toggle('locked', lk);
      $('cTxt').innerHTML = H(S2('body')); $('cHard').innerHTML = hard && st.hard ? H(st.hard) : ''; $('bHard').disabled = !st.hard; $('bHard').title = st.hard ? '' : '这一步没有推导';
      $('cOne').innerHTML = H(S2('one')); $('cNext').innerHTML = H(st.next || ''); $('cNext').hidden = !st.next;
      $('dEx').hidden = !st.ex; if (st.ex) $('cEx').innerHTML = `<p><b>${H(st.ex.q)}</b></p><ol class="exs">${st.ex.s.map(x => '<li>' + H(x) + '</li>').join('')}</ol><div class="exa">答：${H(st.ex.a)}</div>`;
      $('dMis').hidden = !S2('mis'); $('cMis').innerHTML = H(S2('mis') || ''); $('dNote').hidden = !S2('note'); $('cNote').innerHTML = H(S2('note') || '');
      $('dNote').querySelector('summary').textContent = level === 'easy' && st.noteS ? '比喻在这里不准的地方' : '这一步简化了什么';
      const used = new Set();['cQ', 'cIntro', 'cWhy', 'cTxt', 'cHard', 'cOne', 'cNext', 'cEx', 'cMis', 'cNote'].forEach(i => G.link($(i), used, st.noterm)); G.close();
      lostMark(); const L = beats(), at = L.indexOf(beat), last = idx === steps.length - 1, fin = last && beat === 'main'; $('bPrev').disabled = idx === 0 && at === 0; $('bPrev').textContent = at > 0 ? '返回' : '上一步'; $('bNext').textContent = beat === 'intro' ? '开始' : beat === 'why' ? (gOf() && locked() ? '来选一个' : '往下看') : scene() === 'guess' ? '跳过这一步' : beat === 'guess' ? '看讲解' : last ? (film() ? '看走过的路' : '做小测验') : '下一步'; $('bNext').classList.toggle('pri', scene() !== 'guess'); $('bNext').dataset.end = fin ? 1 : '';
      $('cEnd').hidden = !last; $('cEnd').innerHTML = last ? `<button class="btn" type="button" data-e="f">看走过的路</button><button class="btn" type="button" data-e="q">做小测验</button>${ch.summary ? '<button class="btn" type="button" data-e="s">看本章总结图</button>' : ''}${ch.drills ? '<button class="btn" type="button" data-e="d">考题演练</button>' : ''}${CH < NCHOf() ? `<button class="btn pri" type="button" data-e="n">下一章：${esc(C.chapters[CH].title)} →</button>` : `<a class="btn pri" href="../../exam.html?c=${C.id}">这门课学完了，去考前页 →</a>`}<button class="btn" type="button" data-e="r">从头再看</button>` : '';
      document.querySelectorAll('#secs button').forEach(b => b.setAttribute('aria-current', steps[+b.dataset.i].sec === st.sec));
      knobs(); info.h = null; info();
      $('card').classList.toggle('hasg', !!g); place(); safe();
    }
    /* 挑字号，再看要紧的东西露没露出来。还没猜时，选项必须一眼看得到：先收起"开始之前"，还不够就把猜题提到前面。
       宽屏上旋钮落到折叠线以下时，把旋钮和读数提到讲解前面（和手机一样） */
    function place() {
      const c = $('card'); c.classList.remove('tight', 'kup'); fit(); if (SHOT || (film() && beat !== 'main')) return;
      if (locked()) { const it = $('cIntro').querySelector('details'); if (!guessSeen() && it) it.open = false; if (!guessSeen()) c.classList.add('tight'); }
      else if (innerWidth > 760 && innerHeight > 500 && $('cKnobs').childElementCount && $('cKnobs').getBoundingClientRect().bottom + c.scrollTop > document.querySelector('.nav').getBoundingClientRect().top) c.classList.add('kup');
    }
    const guessSeen = () => { const c = $('card'), n = document.querySelector('.nav'); return c.scrollHeight <= c.clientHeight + 2 || $('cGuess').getBoundingClientRect().bottom + c.scrollTop <= n.getBoundingClientRect().top; };
    function seeGuess() { const b = $('cGuess').getBoundingClientRect(), n = document.querySelector('.nav').getBoundingClientRect(); const top = innerWidth <= 760 ? 44 : 6; /* 手机上步数那一行是吸顶的 */ if (b.bottom > n.top - 6) $('card').scrollTop += Math.max(0, Math.min(b.bottom - n.top + 6, b.top - $('card').getBoundingClientRect().top - top)); }
    const NCHOf = () => C.chapters.length, lostMark = () => { const on = RCI.log.lost(`${C.id}/${CH}/${idx}`), b = $('bLost'); b.setAttribute('aria-pressed', on); b.textContent = on ? '已标记：没看懂' : '这步没看懂'; };
    function knobs() {
      const box = $('cKnobs'); box.innerHTML = st.drag ? `<div class="dragtip">✋ ${esc(st.drag === true ? '画面里的圆点可以拖' : st.drag)}</div>` : '';
      (st.knobs || []).forEach(k => {
        /* 读数常用 draw 里算出的状态，所以先画再更新读数；滑块拖动很密，留到下一帧一起做 */
        const changed = () => { guard('旋钮', () => { if (k.on) k.on(s[k.k], s); }); if (k.type === 'chips') { frame(0, true); info(); } else dirty = true; };
        if (k.type === 'chips') { const r = document.createElement('div'); r.className = 'chipsrow'; r.innerHTML = `<span>${H(k.label)}</span>` + k.opts.map(([v, t], i) => `<button class="btn" type="button" data-i="${i}" aria-pressed="${s[k.k] === v}">${H(t)}</button>`).join(''); r.onclick = e => { const b = e.target.closest('button'); if (!b) return; s[k.k] = k.opts[+b.dataset.i][0]; r.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); changed(); }; box.appendChild(r); return; }
        if (k.type === 'button') { /* 连着的几个动作按钮排在同一行 */ let r = box.lastElementChild; if (!r || !r.matches('.acts')) { r = document.createElement('div'); r.className = 'chipsrow acts'; box.appendChild(r); } const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.innerHTML = H(k.label); b.onclick = () => { guard('按钮', () => k.on(s)); frame(0, true); knobs(); info(); }; r.appendChild(b); return; }
        const f = v => k.fmt ? k.fmt(v) : LA.fmt(v, k.step >= 1 ? 0 : k.step >= .1 ? 1 : 2) + (k.unit || ''), l = document.createElement('label'); l.className = 'ctl'; l.innerHTML = `<span>${H(k.label)}</span><input type="range" min="${k.min}" max="${k.max}" step="${k.step}" value="${s[k.k]}"><output>${f(s[k.k])}</output>`; const i = l.querySelector('input'); i.oninput = () => { s[k.k] = +i.value; l.querySelector('output').textContent = f(s[k.k]); changed(); }; box.appendChild(l);
      });
    }
    function url() { if (!SHOT) try { history.replaceState({ ch: CH }, '', location.pathname + '?step=' + (idx + 1) + '#ch' + CH); } catch (e) { } }
    function go(i, b) { idx = LA.clamp(i, 0, steps.length - 1); st = steps[idx]; if (!prog[CH].seen.includes(idx)) prog[CH].seen.push(idx); prog[CH].at = idx; saveProg(); store.set('now', { c: C.id, ch: CH, t: Date.now() }); document.body.classList.remove('cardmin'); beat = b || (SHOT ? Q.get('beat') || 'main' : beats()[0]); g2.S.fk = bigK(); enter(); render(); cut(); $('card').scrollTop = 0; if (!film() && locked() && !SHOT) seeGuess(); url(); }
    /* 换幕的淡入；选项飘上来 */
    function cut() { const c = $('card'); if (SHOT || calm) return; c.classList.remove('cut'); void c.offsetWidth; c.classList.add('cut'); }
    function setBeat(b) { beat = b; render(); cut(); $('card').scrollTop = 0; }
    function next() { const L = beats(), k = L.indexOf(beat); if (scene() !== 'guess' && k < L.length - 1) return setBeat(L[k + 1]); if (idx === steps.length - 1) return film() ? flow() : quiz(); go(idx + 1); }
    function prev() { const L = beats(), k = L.indexOf(beat); if (k > 0) return setBeat(L[k - 1]); if (idx > 0) go(idx - 1, film() ? 'main' : null); }
    /* 选项里提到了画面上某个标签，就从选项拉一条线过去；只认"唯一一个选项提到它"的，拿不准就不连 */
    const wires = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); wires.id = 'wires'; document.body.appendChild(wires);
    function wire() {
      const B = [...document.querySelectorAll('#cGuess [data-g]')], T0 = $('stage3').hidden ? (g2.S.boxes || []).filter(b => !b.tex).map(b => [b.s, b.x + b.w / 2, b.y + b.h + 3]) : [...document.querySelectorAll('#stage3 .lbl')].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return [e.textContent, r.left + r.width / 2, r.bottom + 2]; });
      const seen = new Set(), P = []; T0.forEach(([t, x, y]) => { const k = (t.match(/[\u4e00-\u9fff]{2,}/) || [])[0]; if (!k) return; const h = B.filter(b => b.textContent.includes(k)); if (h.length !== 1 || seen.has(h[0])) return; const r = h[0].getBoundingClientRect(); if (y > r.top - 12) return; seen.add(h[0]); P.push(`<path d="M${(r.left + r.width / 2).toFixed(1)} ${r.top.toFixed(1)}V${((r.top + y) / 2).toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`); });
      const h = P.join(''); if (h !== wire.h) wires.innerHTML = wire.h = h;
    }
    function restart() { Object.keys(guessed).forEach(k => delete guessed[k]); delete prog[CH].g; go(0); }
    $('cGuess').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; if (st.g && guessed[idx] === undefined) RCI.log.pick('g', `${C.id}/${CH}/${idx}`, +b.dataset.g, st.g.a); guessed[idx] = +b.dataset.g; (prog[CH].g = prog[CH].g || {})[idx] = guessed[idx]; saveProg(); enter(); render(); cut(); $('card').scrollTop = 0; if (!film()) seeGuess(); };
    { const b = document.createElement('button'); b.id = 'bLost'; b.className = 'lost'; b.type = 'button'; b.title = '只记在这个浏览器里，可以在「今日复习」页导出'; document.querySelector('.nav').insertBefore(b, document.querySelector('.nav .hint')); }
    $('bLost').onclick = () => { RCI.log.lost(`${C.id}/${CH}/${idx}`, !RCI.log.lost(`${C.id}/${CH}/${idx}`)); lostMark(); };
    $('bPrev').onclick = prev; $('bReplay').onclick = () => { enter(); render(); }; $('bNext').onclick = next;
    $('cEnd').onclick = e => { const b = e.target.closest('[data-e]'); if (!b) return; ({ f: flow, q: quiz, s: summary, d: drills, r: restart, n: () => { location.hash = '#ch' + (CH + 1); } })[b.dataset.e](); };
    $('cIntro').addEventListener('click', e => { if (e.target.closest('[data-warm]')) warmup(); });
    $('card').addEventListener('click', e => { if (e.target.closest('.k') && innerWidth <= 760) { document.body.classList.toggle('cardmin'); $('card').scrollTop = 0; safe(); } });
    $('cWhy').addEventListener('click', e => { if (innerWidth <= 760 && !e.target.closest('.term')) $('cWhy').classList.toggle('all'); });

    /* ---------- 弹层内容 ---------- */
    const kept = {};
    function quiz() { if (kept.q) return kept.q.on(); const m = kept.q = modal(`<h3>第 ${CH} 章小测验</h3><p class="sub">先别翻回去看，凭记忆答。每题点一个选项，马上看解析。共 ${ch.quiz.length} 题。<span id="qs"></span></p>` + ch.quiz.map((q, i) => `<div class="qz" data-q="${i}"><p>${i + 1}. ${H(q.q)}</p><div class="go">${q.o.map((o, j) => `<button class="btn" type="button" data-o="${j}">${H(o)}</button>`).join('')}</div><div class="ex" hidden></div></div>`).join('') + '<button class="btn" type="button" data-redo hidden>重做一遍</button>', true); let ok = 0, n = 0; m.addEventListener('click', e => { if (e.target.closest('[data-redo]')) { m.off(); kept.q = null; quiz(); return; } const b = e.target.closest('[data-o]'); if (!b) return; const box = b.closest('.qz'), q = ch.quiz[+box.dataset.q]; if (box.done) return; box.done = 1; n++; const j = +b.dataset.o, r = j === q.a; ok += r; b.classList.add(r ? 'right' : 'wrong'); box.querySelectorAll('[data-o]')[q.a].classList.add('right'); const gap = RCI.srs.mark(`${C.id}/${CH}/${box.dataset.q}`, !!r); RCI.log.pick('q', `${C.id}/${CH}/${box.dataset.q}`, j, q.a); const x = box.querySelector('.ex'); x.hidden = false; x.innerHTML = (r ? '<span class="ok">✓ 对了。</span> ' : '<span class="no">✗ 不对。</span> ') + H(q.e) + `<br><small style="color:var(--mut)">这题 ${gap} 天后会出现在「今日复习」里</small>`; m.querySelector('#qs').textContent = `　已答 ${n}，答对 ${ok}`; if (n === ch.quiz.length) { m.querySelector('[data-redo]').hidden = false; prog[CH].quiz = Math.max(prog[CH].quiz || 0, ok / n); store.set('prog.' + C.id, prog); } }); }
    /* 开课前回忆：从前面几章随机抽 3 题（间隔 + 交错） */
    function warmup() {
      const pre = LA.range(CH - 1, i => i + 1), r = LA.rng(Date.now() % 1e9), want = [CH - 1, ...r.shuffle(pre.slice(0, -1)).slice(0, 2)].filter(n => n > 0), load = n => new Promise(res => { if (RCI.chapters[n]) return res(); const x = document.createElement('script'); x.src = 'ch' + two(n) + '.js'; x.onload = x.onerror = res; document.body.appendChild(x); });
      Promise.all(want.map(load)).then(() => { let pool = []; want.forEach(n => { const c = RCI.chapters[n]; if (c) r.shuffle(c.quiz.map((q, i) => ({ q, n, i }))).slice(0, 3).forEach((x, k) => pool.push(Object.assign(x, { k }))); }); pool = r.shuffle(pool.sort((a, b) => a.k - b.k).slice(0, 3));
        const m = modal(`<h3>先回忆 3 题</h3><p class="sub">来自前面几章，凭记忆答。想不起来也值得先试一次，再看解析。</p>` + pool.map((x, i) => `<div class="qz" data-q="${i}"><p>${H(x.q.q)} <small style="color:var(--mut);font-weight:500">第 ${x.n} 章</small></p><div class="go">${x.q.o.map((o, j) => `<button class="btn" type="button" data-o="${j}">${H(o)}</button>`).join('')}</div><div class="ex" hidden></div></div>`).join(''), true);
        m.addEventListener('click', e => { const b = e.target.closest('[data-o]'); if (!b) return; const box = b.closest('.qz'), x = pool[+box.dataset.q]; if (box.done) return; box.done = 1; const ok = +b.dataset.o === x.q.a; b.classList.add(ok ? 'right' : 'wrong'); box.querySelectorAll('[data-o]')[x.q.a].classList.add('right'); RCI.srs.mark(`${C.id}/${x.n}/${x.i}`, ok); RCI.log.pick('q', `${C.id}/${x.n}/${x.i}`, +b.dataset.o, x.q.a); const y = box.querySelector('.ex'); y.hidden = false; y.innerHTML = (ok ? '<span class="ok">✓ 对了。</span> ' : '<span class="no">✗ 不对。</span> ') + H(x.q.e); }); });
    }
    /* 题面语言：考试用英文（个别课还有德文），考题可以切过去练。解答仍是中文。选过的语言会记住 */
    const LG = { q: '中文', en: 'English', de: 'Deutsch' }, langs = L => { const k = Object.keys(LG).filter(x => L.some(d => d[x])); return k.length < 2 ? '' : `<div class="chipsrow lang" role="group" aria-label="题面语言"><span>题面</span>${k.map(x => `<button class="btn" type="button" data-lang="${x}">${LG[x]}</button>`).join('')}</div>`; };
    function speak(m, L) { const put = k => { m.querySelectorAll('[data-lq]').forEach((e, i) => { e.innerHTML = H(L[i][k] || L[i].q); e.lang = L[i][k] && k !== 'q' ? k : 'zh-CN'; }); m.querySelectorAll('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === k)); }; const want = store.get('qlang', 'q'); put(L.some(d => d[want]) ? want : 'q'); m.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) { store.set('qlang', b.dataset.lang); put(b.dataset.lang); } }); }
    const reads = () => ch.read && C.books ? `<div class="reads"><h4>想深入，去读</h4>${ch.read.map(r => { const b = C.books[r.b], t = `${esc(b.a)}《${esc(b.t)}》${b.e ? `<small>${esc(b.e)}</small>` : ''}`; return `<p><b>${b.url ? `<a href="${esc(b.url)}" target="_blank" rel="noopener">${t}</a>` : t}</b>${b.free ? '<i>可免费看</i>' : ''}<br>${esc(r.s)}：${H(r.t)}</p>`; }).join('')}</div>` : '';
    function drills() { if (!ch.drills) return; if (kept.d) return kept.d.on(); const m = kept.d = modal(`<h3>第 ${CH} 章考题演练</h3><p class="sub">按这门课的考试题型原创编写（不是真题）。先自己动笔，再一步一步对答案。</p>${langs(ch.drills)}` + ch.drills.map((d, i) => `<div class="qz" data-d="${i}"><p>${i + 1}. <span data-lq>${H(d.q)}</span></p><div class="st"></div><button class="btn" type="button" data-more>看第 1 步提示</button></div>`).join(''), true); speak(m, ch.drills); m.addEventListener('click', e => { const b = e.target.closest('[data-more]'); if (!b) return; const box = b.closest('.qz'), d = ch.drills[+box.dataset.d]; box.n = (box.n || 0) + 1; const p = document.createElement('div'), fin = box.n > d.s.length; p.className = fin ? 'exa' : 'step'; p.innerHTML = fin ? '答：' + H(d.a) : H(d.s[box.n - 1]); box.querySelector('.st').appendChild(p); if (fin) b.remove(); else b.textContent = box.n === d.s.length ? '看答案' : `看第 ${box.n + 1} 步`; }); }
    /* 走过的路：每一步一行，选过的连成一条线。绿 = 选对，橙 = 选错，虚线 = 没走的路 */
    function flow() {
      const W = steps.filter(x => x.g), hit = steps.filter((x, i) => x.g && guessed[i] === x.g.a).length, m = modal(`<h3>第 ${CH} 章　你走过的路</h3><p class="sub">${prog[CH].seen.length} / ${steps.length} 步看过${W.length ? `，${W.length} 个选择里猜对 ${hit} 个` : ''}。点任意一步可以回去。</p><div class="fl"><svg></svg>${steps.map((x, i) => { const g = x.g && (level === 'easy' && x.gS ? Object.assign({}, x.g, x.gS) : x.g), pk = guessed[i], sn = prog[CH].seen.includes(i); return `<div class="fr${sn ? '' : ' un'}" data-i="${i}"><button type="button" class="fn${g ? '' : ' on'}"><i>${i + 1}</i><span>${H(x.title)}</span></button>${g ? `<div class="fo">${g.o.map((o, j) => `<div class="${pk == null ? 'fq' : j === pk ? (j === g.a ? 'on good' : 'on bad') : j === g.a ? 'right' : ''}">${pk == null ? '还没选' : H(o)}</div>`).join('')}</div>` : ''}</div>`; }).join('')}</div><div class="fe"><button class="btn pri" type="button" data-e="q">做小测验</button>${ch.summary ? '<button class="btn" type="button" data-e="s">看本章总结图</button>' : ''}${ch.drills ? '<button class="btn" type="button" data-e="d">考题演练</button>' : ''}${CH < NCHOf() ? `<button class="btn" type="button" data-e="n">下一章：${esc(C.chapters[CH].title)} →</button>` : ''}<button class="btn" type="button" data-e="r">忘掉选择，重走一遍</button></div>`); m.classList.add('flow');
      const box = m.querySelector('.fl'), draw = () => { const R = box.getBoundingClientRect(), P = [...box.querySelectorAll('.fr')].map(r => r.matches('.un') ? null : r.querySelector('.fo .on') || r.querySelector('.fn')).map(e => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left - R.left + (e.matches('.fn') ? 26 : r.width / 2), r.top - R.top, r.bottom - R.top]; }); let d = ''; P.forEach((p, i) => { const q = P[i + 1]; if (p && q) { const y = (p[2] + q[1]) / 2; d += `M${p[0]} ${p[2]}C${p[0]} ${y} ${q[0]} ${y} ${q[0]} ${q[1]}`; } }); box.firstChild.innerHTML = `<path d="${d}"/>`; }; draw(); if (document.fonts) document.fonts.ready.then(draw);
      m.addEventListener('click', e => { const b = e.target.closest('[data-e]'), r = e.target.closest('.fr'); if (b) { m.off(); ({ q: quiz, s: summary, d: drills, r: restart, n: () => { location.hash = '#ch' + (CH + 1); } })[b.dataset.e](); } else if (r) { m.off(); go(+r.dataset.i); } });
    }
    function summary() { const m = modal(`<h3>第 ${CH} 章总结：${H(ch.title)}</h3><p class="sub">${esc(ch.en || '')}</p><div class="sumg">${ch.summary.map((f, i) => `<div class="f" data-n="${i + 1}"><h4>${H(f.t)}</h4><p>${H(f.d)}</p>${f.f ? H('\\[' + f.f + '\\]') : ''}</div>`).join('')}</div>${reads()}`); m.querySelectorAll('.f .eq').forEach(q => { const k = q.clientWidth / q.scrollWidth; if (k < 1) q.style.fontSize = Math.max(k * .98, .72) + 'em'; }); }
    function map() { modal(`<h3>${esc(C.title)} <small style="font-weight:500;color:var(--mut)">${esc(C.code)} · ${esc(C.en)}</small></h3><p class="sub">${H(C.intro || '')}</p><div class="chgrid">${C.chapters.map((c, i) => { const p = prog[i + 1], k = p && p.n ? p.seen.length / p.n : 0; return `<a href="#ch${i + 1}" ${i + 1 === CH ? 'aria-current="true"' : ''}><b>第 ${i + 1} 章 · ${esc(c.title)}</b><small>${esc(c.en || '')}</small><div class="bar"><i style="width:${k * 100}%"></i></div></a>`; }).join('')}</div><h3 style="font-size:18px">课标对照</h3><p class="sub">左边是官方模块描述里的内容条目，右边是对应章节。考试：${esc(C.exam || '')}　来源：<a href="${C.source.url}" target="_blank" rel="noopener">${esc(C.source.name)}</a></p><table><tr><th>官方条目</th><th>中文</th><th>在哪几章</th></tr>${C.syllabus.map(x => `<tr><td>${esc(x.off)}</td><td>${esc(x.zh)}</td><td>${x.ch.map(n => `<a href="#ch${n}">第 ${n} 章</a>`).join('、')}</td></tr>`).join('')}</table>${C.beyond ? `<p class="sub">${H(C.beyond)}</p>` : ''}`); }
    function glossList() { const m = modal(`<h3>术语表</h3><p class="sub">考试用英文，所以每个词都给了英文（和常用德文）。正文里蓝色带虚线的词也能点。</p><input class="find" placeholder="输入中文 / English / Deutsch 过滤" aria-label="过滤术语"><div class="gl">${RCI.terms.map(g => `<div><b>${H(g.t)}</b> <small>${esc([g.en, g.de].filter(Boolean).join(' · '))}</small><br>${H(g.d)}</div>`).join('')}</div>`), items = [...m.querySelectorAll('.gl>div')]; m.querySelector('.find').oninput = e => { const v = e.target.value.trim().toLowerCase(); items.forEach(x => { x.hidden = v && !x.textContent.toLowerCase().includes(v); }); }; }
    /* 考前页（公式表、模拟考）、搜索、报错。报错只带课程和步骤号，不带任何个人信息；仓库地址写在 <html data-repo> */
    const REPO = document.documentElement.dataset.repo, menu = [];
    { const a = document.createElement('a'); a.className = 'btn'; a.id = 'bExam'; a.href = '../../exam.html?c=' + C.id; a.textContent = '考前公式表'; menu.push(a); }
    { const a = document.createElement('a'); a.className = 'btn'; a.id = 'bSave'; a.href = '../../index.html#save'; a.textContent = '存档 / 换电脑'; menu.push(a); }
    if (REPO) { const a = document.createElement('a'); a.className = 'btn'; a.id = 'bBug'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '这里有错'; a.title = '到 GitHub 上告诉作者（要有 GitHub 账号）'; a.href = REPO + '/issues/new'; a.addEventListener('click', () => { const w = `${C.code} 第 ${CH} 章第 ${idx + 1} 步`; a.href = `${REPO}/issues/new?title=${encodeURIComponent('[内容] ' + w + '：')}&body=${encodeURIComponent(`位置：${w}「${st.title.replace(/<[^>]+>/g, '')}」（${level === 'easy' ? '软核' : '硬核'}）\n\n哪里不对：\n\n应该是什么，依据是哪本书或哪个网页：\n`)}`; }); menu.push(a); }
    { const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.id = 'bFind'; b.textContent = '搜索'; b.title = '在全部课程里找一个概念（快捷键 /）'; const open = () => RCI.find ? RCI.find('../../') : (() => { const x = document.createElement('script'); x.src = '../../assets/js/search.js'; x.onload = () => RCI.find('../../'); document.body.appendChild(x); })(); b.onclick = open; document.querySelector('.tb').prepend(b); addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && !document.querySelector('.modal,#tour,#find')) { e.preventDefault(); open(); } }); }
    $('bMap').onclick = map; $('bQuiz').onclick = quiz; $('bDrill').onclick = drills; $('bDrill').hidden = !ch.drills; $('bGloss').onclick = glossList;

    /* ---------- 工具栏 ---------- */
    { const d = document.createElement('div'); d.className = 'more'; d.innerHTML = '<button class="btn" type="button" aria-expanded="false">更多 ▾</button><div></div>'; const tg = v => { d.classList.toggle('open', v); d.firstChild.setAttribute('aria-expanded', d.classList.contains('open')); }; d.firstChild.onclick = () => tg(); ['bLbl', 'bSkin', 'bTour'].forEach(i => d.lastChild.appendChild($(i))); menu.forEach(a => d.lastChild.appendChild(a)); document.querySelector('.tb').appendChild(d); document.addEventListener('click', e => { if (!d.contains(e.target) || e.target.closest('#bTour')) tg(false); }); addEventListener('keydown', e => { if (e.key === 'Escape') tg(false); }); }
    const mark = () => { document.querySelectorAll('#lvl button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === level)); $('bHard').setAttribute('aria-pressed', !!hard); $('bLbl').setAttribute('aria-pressed', labels); document.querySelectorAll('#spd [data-v]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === speed)); $('pause').classList.toggle('on', paused); $('pause').textContent = paused ? '▶ 继续' : '⏸ 暂停'; };
    $('lvl').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.l === level) return; level = b.dataset.l; store.set('level', level); s.lvl = level; mark(); render(); };
    $('bHard').onclick = () => { hard = !hard; store.set('hard', hard); mark(); render(); };
    $('bLbl').onclick = () => { labels = !labels; mark(); }; $('bSkin').onclick = () => { skin(document.body.dataset.skin === 'doc' ? 'toy' : 'doc'); store.set('look', document.body.dataset.skin); };
    $('spd').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'pause') paused = !paused; else { speed = +b.dataset.v; store.set('speed', speed); } mark(); };
    /* 鼠标点过的按钮不留焦点，不然空格会再按它一次；键盘 Tab 过去的照旧 */
    document.addEventListener('click', e => { const b = e.detail && e.target.closest('button,summary'); if (b && b === document.activeElement) b.blur(); });
    addEventListener('keydown', e => { if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || document.querySelector('.modal,#tour,#find')) return; if (film() && scene() === 'guess' && /^[1-9]$/.test(e.key)) { const b = document.querySelectorAll('#cGuess [data-g]')[e.key - 1]; if (b) b.click(); } else if (e.key === 'ArrowRight') { if (film() && scene() === 'guess') { cut(); return; } /* 先选，不能一路按过去 */ if (film() || idx < steps.length - 1) next(); else $('cEnd').scrollIntoView({ block: 'nearest' }); } else if (e.key === 'ArrowLeft') $('bPrev').click(); else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); paused = !paused; mark(); } });
    function tour() { const L = [['#card', '讲解卡片', '一刻只讲一件事：先看起因，再选一个，马上看到后果，最后看讲解。按 → 往下走，按 1 2 3 选。'], ['#lvl', '软核 / 硬核', '软核用比喻讲直觉；硬核给公式和考试要的说法。先软后硬，随时切换。'], ['#bHard', '推导', '打开后，卡片里会多出一步步的推导过程。'], ['#stage', '画面', '3D 画面拖一拖能转视角、滚轮缩放；2D 画面里会"呼吸"的圆点可以拖。'], ['#bMap', '地图与课标', '看全部章节、学习进度，以及官方课标的每一条在哪一章。'], ['#bQuiz', '小测验与考题', '学完一章，先做小测验，再做考题演练。']]; let i = 0; const el = document.createElement('div'); el.id = 'tour'; el.innerHTML = '<div class="spot"></div><div class="bub"></div>'; document.body.appendChild(el); const show = () => { const [q, t, d] = L[i], sf = g2.S.safe, n = q === '#stage' ? null : document.querySelector(q), r = n ? (n.scrollIntoView({ block: 'nearest', inline: 'center' }), n.getBoundingClientRect()) : { left: sf.x, top: sf.y, width: sf.w, height: sf.h, right: sf.x + sf.w, bottom: sf.y + sf.h }; const sp = el.firstChild.style; sp.left = r.left - 5 + 'px'; sp.top = r.top - 5 + 'px'; sp.width = r.width + 10 + 'px'; sp.height = r.height + 10 + 'px'; const b = el.lastChild; b.innerHTML = `<small>新手指南 · ${i + 1} / ${L.length}</small><b>${t}</b>${d}<div><button class="btn" data-x>跳过</button><button class="btn pri" data-n>${i === L.length - 1 ? '开始学' : '下一条'}</button></div>`; const w = b.offsetWidth, h = b.offsetHeight; b.style.left = LA.clamp(r.right + 16 + w < innerWidth ? r.right + 16 : r.left, 12, innerWidth - w - 12) + 'px'; const side = r.right + 16 + w < innerWidth, below = r.bottom + 14 + h < innerHeight - 12; b.style.top = LA.clamp(side ? r.top : below ? r.bottom + 14 : r.top - h - 16, 12, innerHeight - h - 12) + 'px'; }; el.onclick = e => { if (e.target.closest('[data-x]') || (e.target.closest('[data-n]') && ++i >= L.length)) { el.remove(); $('top').scrollLeft = 0; store.set('toured', 1); return; } if (e.target.closest('[data-n]')) show(); }; show(); }
    $('bTour').onclick = tour;

    /* ---------- 启动 ---------- */
    size(); skin(Q.get('skin') || store.get('look', 'doc')); mark(); { const at = prog[CH].at; idx = LA.clamp(Q.has('step') || SHOT ? (parseInt(Q.get('step')) || 1) - 1 : at > 0 && at < steps.length - 1 ? at : 0, 0, steps.length - 1); }
    if (SHOT) { if (!Q.has('lock')) steps.forEach((x, i) => { if (x.g) guessed[i] = x.g.a; }); go(idx); const t1 = parseFloat(Q.get('t') || '6'); for (let i = 0; i < t1 * 30; i++) frame(1 / 30, false); render(); $('card').scrollTop = Q.has('bottom') ? 1e5 : 0; const show = () => { safe(); frame(0, true); }; show(); setTimeout(show, 60); setTimeout(show, 400); document.body.dataset.ready = '1'; return; }
    go(idx); if (!store.get('toured', 0)) setTimeout(tour, 500);
    let last = performance.now(), tick = 0; (function loop(t) { const dt = Math.max(0, Math.min(.05, (t - last) / 1000)) /* 首帧的时间戳可能早于 last */; last = t; if (!document.hidden) { glide(dt); if (film() && scene() === 'guess' && tick % 3 === 0) wire(); if (tick % 12 === 0) shy(); frame(paused ? 0 : dt * speed, true); if (++tick % 6 === 0 || dirty) { dirty = false; info(); } } requestAnimationFrame(loop); })(last);
  }
})(typeof window !== 'undefined' ? window : globalThis);
