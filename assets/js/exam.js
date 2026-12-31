/* 考前页 exam.html?c=<课程id>（#mock 直接看模拟考）
   公式表：把每章的 summary 和教材指路汇成一页，可打印。
   模拟考：courses/<id>/mock.js。计时、中英文题面（写了 de / dde / tde 的卷子还有德语）；交卷后才看得到解答，自己对着打分，再告诉你先补哪几章。 */
(function () {
  const K = window.CATALOG, $ = id => document.getElementById(id), H = s => TEX.html(s), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), store = RCI.store;
  const list = K.courses.filter(c => c.status === 'ready'), id = (list.find(c => c.id === new URLSearchParams(location.search).get('c')) || list[0]).id;
  const load = src => new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(true); s.onerror = () => ok(false); document.body.appendChild(s); }), two = n => String(n).padStart(2, '0'), ABC = 'abcdefghij';
  $('pick').innerHTML = list.map(c => `<option value="${c.id}"${c.id === id ? ' selected' : ''}>${esc(c.code)} ${esc(c.t)}</option>`).join('');
  $('pick').onchange = e => { location.href = 'exam.html?c=' + e.target.value + location.hash; };
  let C, chs = [], tick = 0;
  const link = n => `<a href="courses/${id}/index.html#ch${n}">第 ${n} 章 ${esc(C.chapters[n - 1].title)}</a>`;

  function sheet() {
    $('lead').innerHTML = `${chs.length < C.chapters.length ? '下面' : '全部'} ${chs.length} 章的要点和公式汇成一页。考试允许带什么，以当年公告为准。`;
    const B = C.books || {}, book = r => { const b = B[r.b]; if (!b) return ''; const t = `${esc(b.a)}《${esc(b.t)}》`; return `<li>${b.url ? `<a href="${esc(b.url)}" target="_blank" rel="noopener">${t}</a>` : t}${b.e ? `（${esc(b.e)}）` : ''}，${esc(r.s)}：${H(r.t)}</li>`; };
    $('box').innerHTML = `<div class="np row2"><button class="go" type="button" data-print><span>打印，或存成 PDF</span></button></div>` + chs.map(c => `<section class="sh"><h2><a href="courses/${id}/index.html#ch${c.no}">${c.no}　${esc(c.title)}</a><small>${esc(c.en || '')}</small></h2><div class="sg">${c.summary.map(f => `<div><h3>${H(f.t)}</h3><p>${H(f.d)}</p>${f.f ? H('\\[' + f.f + '\\]') : ''}</div>`).join('')}</div>${c.read ? `<ul class="rd">${c.read.map(book).join('')}</ul>` : ''}</section>`).join('');
  }

  /* ---------- 模拟考 ---------- */
  const key = k => `mock.${id}.${k}`, mm = s => `${Math.floor(s / 60)}:${two(Math.floor(s % 60))}`;
  function mock() {
    clearInterval(tick); const M = RCI.mocks || []; $('lead').textContent = M.length ? '按这门课的考试说明自编的完整卷子，不是真题。先别看解答，拿纸笔整套做完。' : '';
    if (!M.length) { $('box').innerHTML = `<div class="box"><p>这门课没有笔试，不出模拟卷。${esc(C.exam)}</p></div>`; return; }
    $('box').innerHTML = M.map((m, k) => { const s = store.get(key(k), null); return `<div class="box mk"><h2>${esc(m.title)}</h2><p><b>${m.min} 分钟</b>，${m.pts} 分，${m.probs.length} 大题。</p><p>可以带：${esc(m.aids)}</p>${s && s.done ? `<p>上次成绩：<b>${sum(m, s)} / ${m.pts}</b></p>` : ''}<div class="row2"><button class="go" type="button" data-go="${k}"><span>${s && !s.done ? '接着做' : s ? '看上次的卷子' : '开始计时'}</span></button>${s ? `<button class="go sub" type="button" data-new="${k}">重新做一遍</button>` : ''}</div></div>`; }).join('');
  }
  const sum = (m, s) => m.probs.reduce((a, p, i) => a + p.parts.reduce((b, _, j) => b + (s.sc[i + '.' + j] || 0), 0), 0);
  function paper(k) {
    const m = RCI.mocks[k], s = store.get(key(k), null) || { left: m.min * 60, done: 0, sc: {} }, save = () => { s.at = Date.now(); store.set(key(k), s); }; const hasDe = m.probs.some(p => p.parts.some(q => q.de)); let lg = store.get('qlang', 'q'), stop = false; if (lg === 'de' && !hasDe) lg = 'q'; save();
    const T = (zh, e, d) => H(lg === 'en' ? e || zh : lg === 'de' ? d || e || zh : zh), say = (zh, e, d) => lg === 'en' ? e : lg === 'de' ? d : zh;
    function draw() {
      const y = scrollY; $('lead').textContent = s.done ? '对着解答给自己打分：步骤对、算错数，给一部分分。打完看最下面先补哪几章。' : '写在纸上，不用在这里输入。做完点"交卷"，才会出现解答。';
      $('box').innerHTML = `<div class="tbar np${s.done ? ' dn' : ''}"><b id="clk">${s.done ? '已交卷' : mm(s.left)}</b>${s.done ? `<span>自评 <b id="tot"></b> / ${m.pts}</span>` : `<button type="button" class="more" data-stop>${stop ? '继续' : '暂停'}</button>`}<span class="pill">${[['q', '中文'], ['en', 'English']].concat(hasDe ? [['de', 'Deutsch']] : []).map(([k, n]) => `<button type="button" data-lg="${k}" aria-pressed="${lg === k}">${n}</button>`).join('')}</span><button type="button" class="more" data-print>打印</button>${s.done ? '<button type="button" class="more" data-quit>返回</button>' : '<button type="button" class="more" data-done>交卷</button>'}</div>
      <div class="paper" lang="${say('zh-CN', 'en', 'de')}"><header><h2>${esc(C.code)} ${esc(say(C.title, C.en, C.de || C.en))}</h2><p>${say(`${esc(m.title)}（自编，不是真题）· ${m.min} 分钟 · ${m.pts} 分`, `Mock exam (written for practice, not a past paper) · ${m.min} minutes · ${m.pts} points`, `Übungsklausur (selbst erstellt, keine Altklausur) · ${m.min} Minuten · ${m.pts} Punkte`)}</p></header>${m.probs.map((p, i) => `<section class="pb"><h3>${say('第', 'Problem', 'Aufgabe')} ${i + 1}${say(' 题', '', '')}　${esc(say(p.t, p.te, p.tde || p.te))} <small>${p.parts.reduce((a, q) => a + q.pts, 0)} ${say('分', 'points', 'Punkte')}</small></h3>${p.d ? `<div class="stem">${T(p.d, p.den, p.dde)}</div>` : ''}${p.parts.map((q, j) => `<div class="pt"><div class="pq"><b>(${ABC[j]})</b><div>${T(q.q, q.en, q.de)}</div><small>${q.pts} ${say('分', 'P', 'P')}</small></div>${s.done ? `<div class="sol" lang="zh-CN"><ol>${q.s.map(x => `<li>${H(x)}</li>`).join('')}</ol><p class="ans">答：${H(q.a)}</p><div class="sc np" role="group" aria-label="给这一小题打分"><span>我得</span>${LA.range(q.pts + 1, v => v).map(v => `<button type="button" data-sc="${i}.${j}" data-v="${v}" aria-pressed="${s.sc[i + '.' + j] === v}">${v}</button>`).join('')}</div></div>` : ''}</div>`).join('')}</section>`).join('')}</div><div id="rep" class="np"></div>`;
      if (s.done) report(); scrollTo(0, y);
    }
    function report() {
      $('tot').textContent = sum(m, s); const all = m.probs.reduce((a, p) => a + p.parts.length, 0), n = Object.keys(s.sc).length, W = {};
      if (n < all) { $('rep').innerHTML = `<div class="box"><p>还有 ${all - n} 小题没打分。</p></div>`; return; }
      m.probs.forEach((p, i) => { const full = p.parts.reduce((a, q) => a + q.pts, 0), got = p.parts.reduce((a, _, j) => a + s.sc[i + '.' + j], 0); if (got < full * .7) p.ch.forEach(c => { W[c] = Math.max(W[c] || 0, 1 - got / full); }); });
      const w = Object.entries(W).sort((a, b) => b[1] - a[1]); $('rep').innerHTML = `<div class="box"><h2>${sum(m, s)} / ${m.pts}</h2>${w.length ? `<p>得分不到七成的大题用到了这些章，先补前面的：</p><ul>${w.map(([c]) => `<li>${link(+c)}</li>`).join('')}</ul>` : '<p>每道大题都拿到了七成以上。隔几天用"今日复习"保持。</p>'}<p class="fine">这是自己打的分，不能换算成 TUM 的成绩。</p></div>`;
    }
    $('box').onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.lg) { lg = d.lg; store.set('qlang', lg); draw(); }
      else if ('stop' in d) { stop = !stop; b.textContent = stop ? '继续' : '暂停'; }
      else if ('done' in d) { if (d.done !== '1') { d.done = '1'; b.textContent = '确定交卷？'; setTimeout(() => { if (b.isConnected) { d.done = ''; b.textContent = '交卷'; } }, 4000); return; } clearInterval(tick); s.done = 1; save(); draw(); scrollTo(0, 0); }
      else if ('quit' in d) { $('box').onclick = click; mock(); scrollTo(0, 0); } else if (d.sc) { s.sc[d.sc] = +d.v; save(); b.parentNode.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); report(); } else if ('print' in d) print();
    };
    draw(); clearInterval(tick); let last = Date.now(); if (!s.done) tick = setInterval(() => { const now = Date.now(), dt = (now - last) / 1000; last = now; if (stop) return; s.left = Math.max(0, s.left - dt); save(); const c = $('clk'); if (!c) return clearInterval(tick); c.textContent = s.left > 0 ? mm(s.left) : '时间到'; c.classList.toggle('late', s.left < 600); }, 1000);
  }
  const click = e => { const b = e.target.closest('button'); if (!b) return; if ('print' in b.dataset) print(); else if (b.dataset.go) { paper(+b.dataset.go); scrollTo(0, 0); } else if (b.dataset.new) { store.set(key(+b.dataset.new), null); paper(+b.dataset.new); scrollTo(0, 0); } };
  function show() { clearInterval(tick); const t = location.hash === '#mock' ? 'mock' : 'sheet'; document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); $('box').onclick = click; t === 'mock' ? mock() : (sheet(), fit()); }
  /* 公式比卡片宽：宽屏让卡片占两格，窄屏缩一点字号；缩到八成还放不下就保持原样，左右滑着看 */
  const fit = () => { for (const g of document.querySelectorAll('.sg')) { const two = getComputedStyle(g).gridTemplateColumns.split(' ').length > 1; for (const d of g.children) { d.classList.remove('wide'); const e = d.querySelector('.eq'); if (!e) continue; e.style.fontSize = ''; const over = () => e.scrollWidth - e.clientWidth > 1; if (over() && two) d.classList.add('wide'); for (let k = 95; over() && k >= 80; k -= 5) e.style.fontSize = k + '%'; if (over()) e.style.fontSize = ''; } } };
  document.fonts && document.fonts.ready.then(fit); addEventListener('resize', fit);
  $('tabs').onclick = e => { const b = e.target.closest('button'); if (b) { if (location.hash === '#' + b.dataset.t) show(); else location.hash = b.dataset.t; } }; addEventListener('hashchange', show);

  (async () => {
    if (!await load(`courses/${id}/course.js`)) { $('lead').textContent = '课程没有加载出来，请从课程总览重新进入。'; return; }
    C = RCI.courseData; const ok = await Promise.all(C.chapters.map((_, i) => (async f => await load(f) || (await new Promise(r => setTimeout(r, 800)), load(f + '?again')))(`courses/${id}/ch${two(i + 1)}.js`))); chs = C.chapters.map((_, i) => RCI.chapters[i + 1] && { ...RCI.chapters[i + 1], no: i + 1 }).filter(Boolean);
    if (/笔试/.test(C.exam)) await load(`courses/${id}/mock.js`);
    document.title = `考前 · ${C.title} ${C.code}`; $('h').textContent = C.title; $('h').style.setProperty('--c', C.color); document.documentElement.style.setProperty('--c', C.color); show(); if (ok.includes(false)) $('lead').textContent += ' 有章节没加载出来，请刷新。'; document.body.dataset.ready = 1;
  })();
})();
