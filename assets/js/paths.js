/* 「如果你想往这个方向」paths.html：六个方向，各给一种走法，学生自己换课，学分和学期当场核对。
   core 不碰页面，tools/paths-check.mjs 直接测。规则来源：FPSO RCI 2024-01-30 附件 1、§ 38；APSO § 10（2026-12-10 版）。 */
(function () {
  const K = window.CATALOG, D = window.PATHS, F = K.facts, C = Object.fromEntries(K.courses.map(c => [c.code, c])), RCI = window.RCI = window.RCI || {}, ARMS = ['IN2067', 'ED160028'], MUST = ['IN2406', 'IN2064', 'IN2228', 'IN2107', 'IN2106'];
  const term = (st, i) => (i % 2 ? (st === 'W' ? 'S' : 'W') : st), T = { W: '冬', S: '夏' };
  const sem = c => C[c].areas ? (F[c] ? F[c][0] : '') : C[c].sem, need = c => (F[c] && F[c][3] ? F[c][3].split(' ') : []), lang = c => F[c] ? F[c][1] : C[c].areas ? '' : /英/.test(C[c].lang) ? 'E' : 'D', isMust = c => !C[c].areas;
  /* 一个方向的起始表：必修按 catalog 的路线放，A 区换成另一门就跟着学期走 */
  function start(dir, st, arm) {
    const m = [0, 1, 2].map(i => K.path[st][i][1].map(id => id.toUpperCase()).filter(c => !ARMS.includes(c))), at = [0, 1, 2].find(i => C[arm].sem === term(st, i)); m[at].push(arm);
    D.dirs.find(d => d.id === dir).plan[st].forEach((l, i) => m[i].push(...l)); return m;
  }
  /* 两区都列的课只能算一次：试遍各种放法，取缺口最小的 */
  function zones(codes) {
    const E = codes.filter(c => C[c].areas), two = E.filter(c => C[c].areas.length > 1).slice(0, 10), base = { G: 0, H: 0, I: 0, J: 0 }; E.filter(c => !two.includes(c)).forEach(c => { base[C[c].areas[0]] += C[c].ects; }); let best = null, bs = Infinity;
    for (let b = 0; b < 1 << two.length; b++) { const z = { ...base }; two.forEach((c, i) => { z[C[c].areas[b >> i & 1]] += C[c].ects; }); const s = ['G', 'H', 'I'].reduce((q, k) => q + Math.max(0, 5 - z[k]), 0); if (s < bs) { bs = s; best = z; } } return best;
  }
  const nm = c => `「${C[c].t}」`;
  function check(m, st, de) {
    const all = m.flat(), z = zones(all), bad = [], tip = [], where = {}; m.forEach((l, i) => l.forEach(c => { where[c] = i; })); const arm = ARMS.filter(c => c in where), ghi = z.G + z.H + z.I;
    MUST.filter(c => !(c in where)).forEach(c => bad.push(`少了必修 ${nm(c)}`)); if (arm.length !== 1) bad.push('A 区的两门要正好选一门，官方不让两门都考');
    for (const [k, t] of [['G', '计算'], ['H', '机械'], ['I', '系统与控制']]) if (z[k] < 5) bad.push(`${t}（${k} 区）至少 5 学分，还差 ${5 - z[k]}`);
    if (ghi < 41) bad.push(`G、H、I 三区合计至少 41 学分，还差 ${41 - ghi}`); if (z.J < 6) bad.push(`跨专业（J 区）至少 6 学分，还差 ${6 - z.J}`);
    m.forEach((l, i) => { const t = term(st, i), n = l.reduce((s, c) => s + C[c].ects, 0);
      l.forEach(c => { const s = sem(c); if (s === '?' || !s) tip.push(`${nm(c)}${s ? '不定期开' : '官方没写哪学期开'}，先问清楚再排`); else if (!s.includes(t)) bad.push(`${nm(c)}只在${T[s]}季开，放在第 ${i + 1} 学期（${T[t]}）上不了`);
        need(c).forEach(p => { const q = ARMS.includes(p) ? arm[0] : p; if (!q || !(q in where)) tip.push(`${nm(c)}官方建议先会${nm(p)}，表里没有它`); else if (where[q] > i) bad.push(`${nm(c)}排在${nm(q)}前面了，官方建议先会后者`); else if (where[q] === i) tip.push(`${nm(c)}和${nm(q)}同一学期上：官方建议先会后者，会累一些`); });
        if (!de && lang(c) === 'D') tip.push(`${nm(c)}用德语上`); });
      if (n > 34) tip.push(`第 ${i + 1} 学期 ${n} 学分，偏满`); if (n < 24) tip.push(`第 ${i + 1} 学期只有 ${n} 学分，偏少`); });
    return { z, ghi, el: ghi + z.J, sum: all.reduce((s, c) => s + C[c].ects, 0) + 30, per: m.map(l => l.reduce((s, c) => s + C[c].ects, 0)), bad, tip };
  }
  RCI.pathCore = { start, check, term, sem, need, lang, ARMS, MUST };
  if (typeof document === 'undefined' || !document.getElementById('pgrid')) return;

  /* ---------- 页面 ---------- */
  const P = (document.documentElement.dataset.site || 'rci') + '.', $ = id => document.getElementById(id), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const get = (k, d) => { try { const v = localStorage.getItem(P + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set = (k, v) => { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) { } };
  const okPlan = m => Array.isArray(m) && m.length === 3 && m.every(l => Array.isArray(l) && l.every(c => C[c])), M = window.ROBOT_MAP;
  const pl = get('plan', {}); let dir = D.dirs.some(d => d.id === pl.d) ? pl.d : null, de = !!pl.de, mine = pl.m && typeof pl.m === 'object' ? pl.m : {}, st = get('start', 'W') === 'S' ? 'S' : 'W', arm = { in2067: 'IN2067', ed160028: 'ED160028' }[get('robLine', '')] || (st === 'W' ? 'IN2067' : 'ED160028'), undo = null, pick = null;
  { const h = location.hash.slice(1); if (D.dirs.some(d => d.id === h)) dir = h; }
  const key = () => [dir, st, arm].join('.'), cur = () => okPlan(mine[key()]) ? mine[key()] : start(dir, st, arm), keep = () => set('plan', { d: dir, de: de ? 1 : 0, m: mine });
  const put = (m, msg) => { undo = { k: key(), m: mine[key()] || null }; mine[key()] = m; keep(); draw(); say(msg, true); };
  const say = (t, u) => { $('pmsg').innerHTML = t ? `${esc(t)}${u ? ' <button type="button" class="lk" data-undo>撤销</button>' : ''}` : ''; };
  const LN = { E: '英语', D: '德语', DE: '德语或英语', '': '语言没写' }, SN = { W: '冬', S: '夏', WS: '冬夏都开', '?': '不定期', '': '学期没写' }, url = c => F[c] ? K.modUrl(F[c][2]) : null;
  const meta = c => `${C[c].ects} 学分 · ${SN[sem(c)]} · ${LN[lang(c)]}${C[c].areas ? ' · ' + C[c].areas.split('').join(' / ') + ' 区' : ''}`;
  const card = (c, i) => { const x = C[c], u = url(c), mu = isMust(c), t = i < 2 && (sem(c) || '').includes(term(st, i + 1)), b = i > 0 && (sem(c) || '').includes(term(st, i - 1)), ar = ARMS.includes(c);
    return `<div class="pc${mu ? ' must' : ''}" style="--c:${mu ? x.color : D.dirs.find(d => d.id === dir).c}"><b>${esc(x.t)}</b><small>${c} · ${meta(c)}</small>${D.why[c] ? `<p>${esc(D.why[c])}</p>` : x.why ? `<p>${esc(x.why)}。</p>` : ''}<div class="pa np">${mu ? (x.status === 'ready' ? `<a href="courses/${x.id}/index.html">去学</a>` : '') + (ar ? `<button type="button" data-arm>换成 ${ARMS.find(a => a !== c)}</button>` : '') : `<button type="button" data-swap="${c}" data-i="${i}">换一门</button><button type="button" data-del="${c}" data-i="${i}" aria-label="去掉 ${esc(x.t)}">去掉</button>`}${b ? `<button type="button" data-mv="${c}" data-i="${i}" data-to="${i - 1}" aria-label="把 ${esc(x.t)} 挪到第 ${i} 学期">← 前移</button>` : ''}${t ? `<button type="button" data-mv="${c}" data-i="${i}" data-to="${i + 1}" aria-label="把 ${esc(x.t)} 挪到第 ${i + 2} 学期">后移 →</button>` : ''}${u ? `<a href="${u}" target="_blank" rel="noopener">官方页 ↗</a>` : ''}</div></div>`; };
  function dirs() { $('pdirs').innerHTML = D.dirs.map(d => `<button type="button" class="pd" data-d="${d.id}" aria-pressed="${d.id === dir}" style="--c:${d.c}"><small>${d.if}</small><b>${d.t}</b></button>`).join(''); }
  function draw() {
    dirs(); document.querySelectorAll('#pst button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === st)); document.querySelectorAll('#pde button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.g === '1') === de)); $('pbody').hidden = !dir; if (!dir) return;
    const d = D.dirs.find(x => x.id === dir), m = cur(), r = check(m, st, de), own = okPlan(mine[key()]), ch = id => { const [c, n] = id.split('-'); return `<a href="courses/${c}/index.html#ch${n}">${esc(M.stops[c][n - 1][0])}</a><small>${c.toUpperCase()} 第 ${n} 章</small>`; };
    $('pabout').style.setProperty('--c', d.c); $('pabout').innerHTML = `<h2>${d.if}</h2><div class="pq"><div><h3>平时在做什么</h3><p>${d.day}</p></div><div><h3>先问自己</h3><ul>${d.ask.map(a => `<li>${a}</li>`).join('')}</ul></div><div><h3>想试试味道，先翻必修的这几章</h3><ul class="pch">${d.base.map(b => `<li>${ch(b)}</li>`).join('')}</ul></div><div><h3>必修之外还差什么</h3><p>${d.gap}</p></div></div>`;
    $('pgrid').innerHTML = m.map((l, i) => `<section class="ps"><h3>第 ${i + 1} 学期 · ${T[term(st, i)]}<small>${r.per[i]} 学分</small></h3>${[...l].sort((a, b) => isMust(b) - isMust(a)).map(c => card(c, i)).join('')}<button type="button" class="padd np" data-add="${i}">+ 加一门</button></section>`).join('') + `<section class="ps"><h3>第 4 学期 · ${T[term(st, 3)]}<small>30 学分</small></h3><div class="pc must" style="--c:#6b625a"><b>硕士论文</b><small>IN2320 · 30 学分 · 冬夏都可以</small><p>题目常从实践课、研讨课里长出来，前三个学期多留意教席在做什么。</p></div></section>`;
    const q = (t, v, n) => `<div class="pm${v >= n ? ' ok' : ''}"><span>${t}</span><b>${v}<small> / ${n}</small></b><i style="width:${Math.min(100, v / n * 100)}%"></i></div>`, li = (L, k) => L.map(x => `<li class="${k}">${esc(x)}</li>`).join('');
    $('psum').innerHTML = `<div class="pms">${q('总学分', r.sum, 120)}${q('计算 G', r.z.G, 5)}${q('机械 H', r.z.H, 5)}${q('系统与控制 I', r.z.I, 5)}${q('G + H + I', r.ghi, 41)}${q('跨专业 J', r.z.J, 6)}</div>${r.bad.length ? `<ul>${li(r.bad, 'no')}</ul>` : '<p class="yes">学分、各区下限、开课学期和先后顺序都对得上。</p>'}${r.tip.length ? `<ul>${li(r.tip, 'tip')}</ul>` : ''}`;
    $('preset').hidden = !own; if (location.hash.slice(1) !== dir) history.replaceState(null, '', '#' + dir);
  }
  /* 换课、加课的单子：这学期开、语言合适、表里没有的；和这个方向有关的排前面 */
  function list(i, out, qy) {
    const m = cur(), used = new Set(m.flat()), t = term(st, i), o = out && C[out], rel = new Set(D.dirs.find(d => d.id === dir).plan.W.concat(D.dirs.find(d => d.id === dir).plan.S).flat()), top = new Set(K.courses.filter(c => rel.has(c.code)).map(c => c.topic)), q = qy.trim().toLowerCase();
    return K.courses.filter(c => c.areas && F[c.code] && c.ects && !used.has(c.code) && sem(c.code).includes(t) && (de || lang(c.code) !== 'D') && (!q || (c.code + ' ' + c.t + ' ' + c.en + ' ' + c.topic).toLowerCase().includes(q))).map(c => ({ c, s: (rel.has(c.code) ? 8 : 0) + (top.has(c.topic) && c.area !== 'J' ? 3 : 0) + (o && o.topic === c.topic ? 4 : 0) + (o && [...c.areas].some(a => o.areas.includes(a)) ? 5 : 0) + (D.why[c.code] || c.why ? 1 : 0) })).sort((a, b) => b.s - a.s || a.c.code.localeCompare(b.c.code)).map(x => x.c);
  }
  const dlg = $('pdlg'); let back = null;
  function fill() {
    const l = list(pick.i, pick.out, $('pfq').value), m = cur(), base = check(m, st, de).bad;
    $('pfl').innerHTML = l.slice(0, 60).map(c => { const n = m.map((x, i) => i === pick.i ? x.filter(y => y !== pick.out).concat(c.code) : x), bad = check(n, st, de).bad.filter(b => !base.includes(b)); return `<li><button type="button" data-in="${c.code}"><b>${esc(c.t)}</b><small>${c.code} · ${meta(c.code)}</small>${D.why[c.code] || c.why ? `<span>${esc(D.why[c.code] || c.why + '。')}</span>` : `<span class="en">${esc(c.en)}</span>`}${bad.length ? `<em>换进来以后：${esc(bad[0])}</em>` : ''}</button></li>`; }).join('') || '<li class="none">没有符合的。试试别的词，或者把上面的"德语课"打开。</li>'; $('pfn').textContent = `${l.length} 门${l.length > 60 ? '，先列 60 门，输入关键词再找' : ''}`;
  }
  function open(i, out, el) { pick = { i, out }; back = el; $('pft').textContent = out ? `把「${C[out].t}」换成` : `第 ${i + 1} 学期加一门`; $('pfs').textContent = `只列${T[term(st, i)]}季开的${de ? '' : '、能用英语上的'}课`; $('pfq').value = ''; fill(); dlg.showModal(); $('pfl').scrollTop = 0; }
  dlg.addEventListener('close', () => { if (back && back.isConnected) back.focus({ preventScroll: true }); }); $('pfq').addEventListener('input', fill); dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('[data-x]')) dlg.close(); const b = e.target.closest('[data-in]'); if (!b) return; const m = cur().map((l, i) => i === pick.i ? pick.out ? l.map(c => c === pick.out ? b.dataset.in : c) : l.concat(b.dataset.in) : l), o = pick.out; dlg.close(); put(m, o ? `换好了：${C[o].t} → ${C[b.dataset.in].t}。` : `加上了 ${C[b.dataset.in].t}。`); });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || dlg.contains(b)) return; const x = b.dataset, i = +x.i;
    if (x.d) { const first = !dir; dir = x.d; keep(); draw(); say(''); if (first || innerWidth < 760) $('pabout').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' }); document.querySelector(`[data-d="${dir}"]`).focus({ preventScroll: true }); }
    else if (x.s) { st = x.s; set('start', st); if (!get('robLine', null)) arm = st === 'W' ? 'IN2067' : 'ED160028'; draw(); say(''); }
    else if (x.g) { de = x.g === '1'; keep(); draw(); }
    else if ('arm' in x) { arm = ARMS.find(a => a !== arm); set('robLine', arm.toLowerCase()); draw(); say(`A 区换成了 ${C[arm].t}（${T[C[arm].sem]}季开），表按它重排了。`); }
    else if (x.swap) open(i, x.swap, b); else if (x.add) open(+x.add, null, b);
    else if (x.del) put(cur().map((l, j) => j === i ? l.filter(c => c !== x.del) : l), `去掉了 ${C[x.del].t}。`);
    else if (x.mv) put(cur().map((l, j) => j === i ? l.filter(c => c !== x.mv) : j === +x.to ? l.concat(x.mv) : l), `${C[x.mv].t} 挪到了第 ${+x.to + 1} 学期。`);
    else if ('undo' in x && undo) { if (undo.m) mine[undo.k] = undo.m; else delete mine[undo.k]; undo = null; keep(); draw(); say('撤销了。'); }
    else if (b.id === 'preset') { undo = { k: key(), m: mine[key()] }; delete mine[key()]; keep(); draw(); say('回到了开始的走法。', true); } else if (b.id === 'pprint') print();
  });
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h !== dir && D.dirs.some(d => d.id === h)) { dir = h; keep(); draw(); } });
  $('pdate').textContent = K.factsDate; draw();
})();
