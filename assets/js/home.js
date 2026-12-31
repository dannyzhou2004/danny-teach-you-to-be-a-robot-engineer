/* 首页：由 catalog.js 生成卡片；已上线课程再读它自己的 course.js（章节表） */
(function () {
  const K = window.CATALOG, D = {}, $ = id => document.getElementById(id), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const SITE = ((typeof document !== 'undefined' && document.documentElement && document.documentElement.dataset && document.documentElement.dataset.site) || 'rci') + '.';
  const get = (k, d) => { try { const v = localStorage.getItem(SITE + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set = (k, v) => { try { localStorage.setItem(SITE + k, JSON.stringify(v)); } catch (e) { } };
  window.RCI = { course: c => { D[c.id] = c; } }; window.R = String.raw;
  const by = Object.fromEntries(K.courses.map(c => [c.id, c])), SEM = { W: '冬季', S: '夏季', WS: '冬 / 夏' }, url = c => `courses/${c.id}/index.html`;
  const S = p => `<svg class="art" viewBox="0 0 86 76" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`, dot = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fffaf2"/>`;
  const ART = {
    arm: S('<path d="M12 70h28M26 68V46L50 18l24 14"/><path d="M74 32l8-5M74 32l4 9"/>' + dot(26, 46) + dot(50, 18) + dot(74, 32)),
    gear: S('<circle cx="34" cy="40" r="17"/><path d="M34 15v8M34 57v8M9 40h8M51 40h8M16 22l6 6M46 52l6 6M52 22l-6 6M22 52l-6 6"/><path d="M34 40L72 14"/><path d="M62 58a30 30 0 0 0 12-26M74 32l-7 5M74 32l6 7"/>' + dot(72, 14) + dot(34, 40)),
    cam: S('<path d="M14 58L70 10M14 58l64 0M14 58l62-26"/><path d="M34 34l8 24V48z" fill="currentColor" fill-opacity=".18"/><path d="M60 14v46l16-6V20z" fill="#fffaf2"/>' + dot(14, 58)),
    tree: S('<path d="M43 14L20 38M43 14l23 24M20 38L10 62M20 38l12 24M66 38v24"/>' + dot(43, 14) + dot(20, 38) + dot(66, 38) + dot(10, 62) + dot(32, 62) + '<circle cx="66" cy="62" r="6" fill="currentColor"/>'),
    fit: S('<path d="M10 8v58h68"/><path d="M14 58C34 56 40 22 76 16"/>' + dot(22, 48, 4) + dot(36, 50, 4) + dot(46, 26, 4) + dot(62, 26, 4)),
    paper: S('<path d="M22 8h30l14 14v46H22z" fill="#fffaf2"/><path d="M52 8v14h14M31 34h26M31 44h26M31 54h16"/>'),
    net: S('<path d="M16 20L43 14M16 20L43 38M16 20L43 62M16 56L43 14M16 56L43 38M16 56L43 62M43 14L72 38M43 38h29M43 62l29-24" stroke-width="2.5"/>' + dot(16, 20) + dot(16, 56) + dot(43, 14) + dot(43, 38) + dot(43, 62) + dot(72, 38, 7)),
    route: S('<path d="M26 26h16v26H26zM56 8h14v26H56z" fill="currentColor" fill-opacity=".18"/><path d="M10 66L20 18 48 20 50 44 78 46" stroke-dasharray="1 7"/>' + dot(10, 66) + dot(78, 46, 7)),
    ctrl: S('<path d="M8 38h70" stroke-width="2.5" stroke-dasharray="4 6"/><path d="M8 68C18 68 20 14 34 14S48 50 58 50 66 38 78 38"/>' + dot(34, 14) + dot(78, 38)),
    box: S('<path d="M10 24V10h14M62 10h14v14M76 52v14H62M24 66H10V52"/><path d="M28 26h26l-4 28H32z" fill="currentColor" fill-opacity=".18"/><path d="M54 32c10-1 10 13-2 13"/>'),
    body: S('<path d="M43 24v22M43 30L22 40l-8-12M43 30l21 10 10-8M43 46L30 70M43 46l13 24"/>' + dot(43, 14, 8) + dot(22, 40, 4) + dot(64, 40, 4) + dot(43, 46, 4)),
    talk: S('<path d="M10 12h66v38H40L26 66V50H10z" fill="#fffaf2"/><path d="M22 26h16M46 26h18M22 37h28"/>'),
    proj: S('<path d="M10 20h30M26 38h32M42 56h34"/><path d="M10 8v60" stroke-width="3"/><circle cx="76" cy="20" r="6" fill="currentColor"/>')
  };
  const prog = c => { const d = D[c.id], p = get('prog.' + c.id, {}); if (!d) return { n: 0, v: 0, done: [] }; let v = 0; const done = []; d.chapters.forEach((_, i) => { const x = p[i + 1]; if (x && x.n) { const q = Math.min(1, x.seen.length / x.n); v += q; if (q >= 1) done.push(i + 1); } }); return { n: d.chapters.length, v, done }; };

  function card(c) {
    const d = D[c.id], p = prog(c), L = get('last.' + c.id, 0), lp = get('prog.' + c.id, {})[L] || {}, fin = lp.at !== undefined && lp.at >= lp.n - 1, last = d && fin && L < d.chapters.length ? L + 1 : L, at = !fin && lp.at > 0 ? lp.at + 1 : 0, pct = p.n ? Math.round(100 * p.v / p.n) : 0;
    return `<article class="card" id="${c.id}" style="--c:${c.color}">${ART[c.art] || ''}
      <div class="tags"><span>${c.code}</span><span>${c.ects} 学分</span>${c.either ? '<span class="alt">二选一</span>' : ''}</div>
      <h3>${esc(c.t)}</h3><p class="en">${esc(c.en)}</p><p class="desc">${esc(c.d)}</p>
      <ul>${c.li.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      <p class="facts">${SEM[c.sem]}学期 · ${c.sws ? c.sws + ' SWS · ' : ''}${esc(c.exam)} · ${esc(c.lang)}</p>
      ${d ? `<div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div><p class="barl">${d.chapters.length} 章 · 已完成 ${p.done.length} 章（${pct}%）</p>
      <details class="chs"><summary>章节目录</summary><ol>${d.chapters.map((x, i) => `<li><a href="${url(c)}#ch${i + 1}"${p.done.includes(i + 1) ? ' class="done"' : ''}>${i + 1} ${esc(x.title)}</a></li>`).join('')}</ol></details>` : ''}
      <a class="go" href="${url(c)}${last ? '#ch' + last : ''}"><span>${last ? `${last > L ? '接着学' : '继续'}第 ${last} 章${at ? ` · 第 ${at} 步` : ''}` : '从第 1 章开始'}</span><span aria-hidden="true">→</span></a>${d ? `<p class="xl"><a href="exam.html?c=${c.id}">考前公式表</a>${/笔试/.test(d.exam) ? `<a href="exam.html?c=${c.id}#mock">模拟考</a>` : ''}</p>` : ''}</article>`;
  }
  const EL = K.courses.filter(c => c.areas), more = {};
  const fact = c => { const f = K.facts && K.facts[c.code]; return f ? [{ W: '冬', S: '夏', WS: '冬夏都开', '?': '不定期' }[f[0]], { E: '英语', D: '德语', DE: '德 / 英' }[f[1]]].filter(Boolean).map(x => ' · ' + x).join('') : ''; };
  const wip = c => { const in_ = `<b>${esc(c.t)}</b><small>${c.code}${c.ects ? ` · ${c.ects} 学分` : ''}${fact(c)}${c.areas.length > 1 ? ` · ${c.areas.split('').join('、')} 两区都列` : ''}<br>${esc(c.en)}</small>${c.why ? `<small class="why">${esc(c.why)}</small>` : ''}${c.mark === 'x' ? '<small class="why">只在规章附件里，2026/27 在线目录没有</small>' : ''}`; return c.status === 'ready' ? `<a class="wip open" style="--c:${c.color || 'var(--blue)'}" href="${url(c)}">${in_}</a>` : `<div class="wip">${in_}</div>`; };
  const wips = l => `<div class="wips">${l.map(wip).join('')}</div>`, rank = c => (c.status === 'ready' ? 0 : c.why ? 1 : c.mark === 'x' ? 3 : 2);
  function elective() {
    const q = $('elq').value.trim().toLowerCase(), hit = c => (c.code + ' ' + c.t + ' ' + c.en + ' ' + c.topic).toLowerCase().includes(q); let n = 0;
    const html = 'GHIJ'.split('').map(a => {
      const all = EL.filter(c => c.areas.includes(a)), l = q ? all.filter(hit) : all, pick = all.filter(c => c.mark || c.why || c.status === 'ready').sort((x, y) => rank(x) - rank(y)), full = !!q || more[a]; n += l.length; if (!l.length) return '';
      const topics = [...new Set(l.map(c => c.topic))];
      return `<div class="area"><h3>${a} · ${K.areas[a].t}<small>${esc(K.areas[a].de)}，${K.areas[a].need}，${q ? '找到' : '清单里'} ${l.length} 门</small></h3>${full ? topics.map(t => `<h4>${t}</h4>${wips(l.filter(c => c.topic === t).sort((x, y) => rank(x) - rank(y)))}`).join('') : wips(pick)}${q ? '' : `<button type="button" class="more" data-a="${a}" aria-expanded="${!!more[a]}">${more[a] ? '收起' : `展开全部 ${all.length} 门`}</button>`}</div>`;
    }).join('');
    $('areas').innerHTML = html || '<p class="none">没找到。试试编号、中文名、官方名或方向，例如 IN2138、控制、Vision。</p>'; $('eln').textContent = q ? `找到 ${n} 条` : '';
  }

  function path(k) {
    set('start', k); document.querySelectorAll('#start button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === k));
    $('pathG').innerHTML = K.path[k].map(([t, ids], i) => `<div class="s"><h3>${t}</h3>${ids.map(id => { const c = by[id], in_ = `${esc(c.t)}<small>${c.code} · ${c.ects} 学分</small>`; return c.status === 'ready' ? `<a href="${url(c)}" style="--c:${c.color}">${in_}</a>` : `<i>${in_}</i>`; }).join('')}${i < 3 ? '<i class="el">+ 选修课</i>' : ''}</div>`).join('');
  }
  function today() {
    const s = get('srs', {}), ks = Object.keys(s), now = Date.now(), due = ks.filter(k => s[k].due <= now).length; $('dueN').textContent = due;
    if (due) { $('dueT').textContent = `今天有 ${due} 题到期`; $('dueD').textContent = `大约 ${Math.max(1, Math.round(Math.min(due, 20) * .7))} 分钟，各门课混着来。`; }
    else if (ks.length) { const n = Math.min(...ks.map(k => s[k].due)); $('dueT').textContent = '今天没有到期的题'; $('dueD').textContent = `题库里有 ${ks.length} 题，下一批在 ${new Date(n).toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}到期。`; $('dueGo').firstElementChild.textContent = '提前练几题'; }
    else { $('dueT').textContent = '今日复习'; $('dueD').textContent = '学完一章，做一次小测验。答过的题会隔几天自动回到这里。'; $('dueGo').hidden = true; }
  }
  function draw() {
    const must = K.courses.filter(c => 'ABCDE'.includes(c.area)), th = by.in2320;
    $('cards').innerHTML = must.map(card).join('') + `<article class="wip thesis"><img src="assets/img/wip-truck.svg" width="92" height="88" alt=""><div><b>${th.t}</b><small>${th.code} · ${th.ects} 学分 · ${esc(th.en)}<br>${esc(th.d)}</small></div></article>`;
    const op = Object.keys(K.open).map(id => by[id]); $('opened').innerHTML = op.map(card).join(''); $('opened').hidden = $('openedT').hidden = !op.length;
    $('elN').textContent = EL.length; $('elJ').textContent = K.electivesSource.totalJ; $('elSrc').href = K.electivesSource.url; $('elSrc').textContent = K.electivesSource.name; elective();
  }
  function syllabus() {
    $('syl').innerHTML = K.courses.filter(c => D[c.id]).map(c => { const d = D[c.id]; return `<details class="sy" style="--c:${c.color}"><summary>${esc(c.t)}<small>${c.code} · ${d.syllabus.length} 条</small></summary><div class="tbl"><table><tr><th>官方条目</th><th>中文</th><th>章</th></tr>${d.syllabus.map(x => `<tr><td>${esc(x.off)}</td><td>${esc(x.zh)}</td><td class="n">${x.ch.map(n => `<a href="${url(c)}#ch${n}">${n}</a>`).join('、')}</td></tr>`).join('')}</table></div>${d.beyond ? `<p>${esc(d.beyond.replace(/<[^>]+>/g, ''))}</p>` : ''}<p>来源：<a href="${d.source.url}">${esc(d.source.name)}</a></p></details>`; }).join('');
  }
  $('src').href = K.source.url; $('src').textContent = K.source.name;
  $('start').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) path(b.dataset.s); });
  $('elq').addEventListener('input', elective);
  $('areas').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; more[a] = !more[a]; elective(); const n = document.querySelector(`[data-a="${a}"]`); n.focus({ preventScroll: true }); if (!more[a]) n.closest('.area').scrollIntoView({ block: 'nearest' }); });
  const named = window.RobotMap && RobotMap.start({ D, by, get, set, url });
  path(get('start', 'W')); today();
  Promise.all(K.courses.filter(c => c.status === 'ready').map(c => new Promise(ok => { const s = document.createElement('script'); s.src = `courses/${c.id}/course.js`; s.onload = s.onerror = ok; document.body.appendChild(s); }))).then(() => { if (named) named(); draw(); syllabus(); const h = location.hash.slice(1); if (h && $(h)) $(h).scrollIntoView(); });
})();
