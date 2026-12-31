/* 知识地图「造一台机器人」。内容在 map-data.js，规划在 docs/MAP.md。
   home.js 一开始就调用 RobotMap.start({ D, by, get, set, url })，等各门课的目录读完再调用它返回的函数，补上章的全名。窄屏由样式整个藏起来，首页照旧。 */
window.RobotMap = { start({ D, by, get, set, url }) {
  const M = window.ROBOT_MAP, $ = id => document.getElementById(id), root = $('map'); if (!M || !root) return;
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'), LINKS = M.linksReady || new URLSearchParams(location.search).get('links') === '1';
  const Z = M.zones, zoneOf = {}, span = ([c, a, b]) => Array.from({ length: b - a + 1 }, (_, i) => `${c}-${a + i}`), at = id => { const [c, n] = id.split('-'); return { c, n: +n, nav: M.stops[c][n - 1][0], plain: M.stops[c][n - 1][1], level: M.stops[c][n - 1][2], t: D[c]?.chapters[n - 1]?.title || M.stops[c][n - 1][0], href: `${url(by[c])}#ch${n}` }; };
  for (const z in Z) Z[z].lines.forEach(l => span(l).forEach(id => { zoneOf[id] = z; }));

  /* ---------- 进度：看完全部步骤亮一半，小测验答对八成全亮 ---------- */
  const prog = {}, read = () => [...Object.keys(M.stops), ...Object.keys(M.extra)].forEach(c => { prog[c] = get('prog.' + c, {}); }); read();
  const info = id => { const [c, n] = id.split('-'), p = prog[c][n] || {}, seen = p.n ? Math.min(1, (p.seen || []).length / p.n) : 0, lv = (p.quiz || 0) >= .8 ? 1 : seen >= 1 ? .5 : 0; return { seen, lv, quiz: p.quiz, n: p.n, k: (p.seen || []).length, at: p.at }; };
  const touched = c => Object.values(prog[c]).reduce((s, p) => s + (p.seen || []).length, 0);
  let arm = get('robLine', null); if (!M.either.includes(arm)) arm = touched(M.either[1]) > touched(M.either[0]) ? M.either[1] : M.either[0];
  const off = c => M.either.includes(c) && c !== arm, need = z => Z[z].lines.filter(l => !off(l[0])).flatMap(span), share = ids => ids.reduce((s, id) => s + info(id).lv, 0) / ids.length, pct = v => Math.round(v * 100) + '%';
  /* 选修课补上的零件：那门课上线了才有 id 和进度 */
  const gear = k => { const x = M.missing[k], c = Object.values(by).find(c => c.code === x.code), rd = !!c && c.status === 'ready' && !!M.extra[c.id], ids = rd ? M.extra[c.id].map((_, i) => `${c.id}-${i + 1}`) : []; return { x, c, rd, ids, v: rd ? share(ids) : 0 }; };
  /* 推荐的下一站：先接着上次学的那门，再按建议顺序 */
  function next() { const order = [arm, 'in2406', 'in2064', 'in2228', 'in2106', 'in2107'], begun = order.filter(c => { const l = get('last.' + c, 0); return l && touched(c); }), list = [...begun, ...order].flatMap(c => { const l = begun.includes(c) ? get('last.' + c, 1) : 1, ids = M.stops[c].map((_, i) => `${c}-${i + 1}`); return [...ids.slice(l - 1), ...ids.slice(0, l - 1)]; }); return list.find(id => info(id).lv < .5) || list.find(id => info(id).lv < 1); }

  /* ---------- 底图 ---------- */
  const name = s => s.includes(' ') ? s.split(' ').map(w => `<u>${esc(w)}</u>`).join(' ') : esc(s);   // 有空格的只在空格处换行
  const zone = z => `<section class="mz" data-z="${z}"><button type="button" class="mzh" data-zone="${z}"><b>${Z[z].t}</b><span>${Z[z].q}</span></button>${Z[z].lines.map((l, i) => `<div class="ml" data-c="${l[0]}" data-l="${z}${i}" style="--c:${by[l[0]].color}">${i && Z[z].lines[i - 1][0] === l[0] ? '' : `<small>${by[l[0]].code} ${esc(by[l[0]].t)}</small>`}<div class="ms">${span(l).map(id => `<button type="button" class="st" data-id="${id}"><i>${at(id).n}</i><span>${name(at(id).nav)}</span></button>`).join('')}</div></div>`).join('')}</section>`;
  const EYE = '#1b8a5a', robot = `<svg id="bot" viewBox="0 0 240 430" role="group" aria-label="机器人">
    <ellipse cx="112" cy="414" rx="84" ry="9" fill="rgba(80,58,24,.12)"/>
    <g data-part="ear" class="miss"><path d="M58 62h-12v26h12M166 62h12v26h-12"/></g>
    <g data-part="think"><rect class="sh" x="58" y="18" width="108" height="98" rx="26"/><path class="f" data-f="in2406" d="M108 30c-22-4-38 8-36 22 1 9 14 14 36 12z"/><path class="f" data-f="in2064" d="M116 30c22-4 38 8 36 22-1 9-14 14-36 12z"/></g>
    <g data-part="deep" class="miss"><circle cx="112" cy="47" r="9"/></g>
    <g data-part="see"><rect class="sh" x="70" y="72" width="84" height="30" rx="15"/><circle class="f" data-f="see" cx="92" cy="87" r="10"/><circle class="f" data-f="see" cx="132" cy="87" r="10"/><circle cx="95" cy="84" r="3" fill="#fff"/><circle cx="135" cy="84" r="3" fill="#fff"/></g>
    <rect class="sh" x="102" y="116" width="20" height="16"/>
    <rect class="sh" x="62" y="132" width="100" height="128" rx="20"/>
    <g data-part="power" class="ext"><rect x="88" y="168" width="48" height="66" rx="8"/><rect x="102" y="161" width="20" height="7" rx="2"/><path d="M115 180l-12 22h9l-3 20 13-25h-9z"/></g>
    <g data-part="shop"><path class="sh" d="M92 260h40v84H92z"/><rect class="f" data-f="shop" x="48" y="344" width="128" height="40" rx="14"/><circle class="sh" cx="74" cy="394" r="17"/><circle class="sh" cx="150" cy="394" r="17"/></g>
    <g data-part="road" class="miss"><path d="M98 344v-14h28v14z"/><path d="M88 330q24-20 48 0"/></g>
    <g data-part="body" class="miss"><path d="M84 272h56v34H84zM84 283h56M84 295h56"/></g>
    <g class="armL"><path class="lk" data-part="move" d="M48 150L28 216"/><path class="lk in" data-part="move" data-f="move" d="M48 150L28 216"/><path class="lk" data-part="move" d="M28 216L40 278"/><path class="lk in" data-part="move" data-f="move" d="M28 216L40 278"/><path class="gr" d="M34 284l-7 18 7 8M46 282l8 16-5 10"/><circle class="f jt" data-part="force" data-f="force" cx="48" cy="150" r="14"/><circle class="f jt" data-part="force" data-f="force" cx="28" cy="216" r="11"/></g>
    <g class="armR"><path class="lk" data-part="move" d="M176 150L200 212"/><path class="lk in" data-part="move" data-f="move" d="M176 150L200 212"/><g class="fore"><path class="lk" data-part="move" d="M200 212L192 270"/><path class="lk in" data-part="move" data-f="move" d="M200 212L192 270"/><path class="gr" d="M186 275l-8 17 6 9M198 275l7 17-6 9"/><g data-part="touch" class="miss"><circle cx="192" cy="292" r="19"/></g><g class="cup2"><path d="M182 286h20l-3 24h-14z"/></g><circle class="f jt" data-part="force" data-f="force" cx="200" cy="212" r="11"/></g><circle class="f jt" data-part="force" data-f="force" cx="176" cy="150" r="14"/></g>
    <g class="cup"><path d="M184 340h48M190 340v66M226 340v66" class="tb2"/><path d="M198 312h22l-3 27h-16z"/><path d="M219 318c9-1 9 13-1 13" fill="none"/><g data-part="gaze" class="miss"><path d="M188 314v-10h11M225 304h11v10M236 336v10h-11M199 346h-11v-10" fill="none"/><rect x="188" y="304" width="48" height="42" fill="transparent" stroke="none"/></g></g>
  </svg>`;
  root.innerHTML = `<div class="r3" id="r3"></div><div class="mw" id="mw"><div class="mcol">${zone('see')}${zone('move')}${zone('shop')}</div><div class="mbot"><p class="mmis">总任务：<b>${M.mission}</b></p>${robot}</div><div class="mcol">${zone('think')}${zone('force')}<section class="mz pw" data-z="power"><button type="button" class="mzh" data-zone="power"><b>${M.power.t}</b><span>另一个网站</span></button><div class="ml"><div class="ms">${M.power.stops.map(([n], i) => `<button type="button" class="st ex" data-ex="${i}"><i>↗</i><span>${n}</span></button>`).join('')}</div></div></section></div></div><aside class="mside" id="mside" aria-live="polite"></aside>`;
  $('mw').insertAdjacentHTML('afterbegin', '<svg class="mwire" aria-hidden="true"></svg>'); $('mw').insertAdjacentHTML('beforeend', '<svg class="mwire over" aria-hidden="true"></svg>');
  const mw = $('mw'), wire = mw.querySelector('.mwire'), over = mw.querySelector('.over'), side = $('mside'), stop = Object.fromEntries([...mw.querySelectorAll('.st[data-id]')].map(b => [b.dataset.id, b])), pos = {};

  /* ---------- 上色 ---------- */
  const armColor = () => by[arm].color, mix = (c, v) => v <= 0 ? 'var(--card)' : `color-mix(in srgb, ${c} ${Math.round(18 + 82 * v)}%, #fffaf2)`;
  function paint() {
    const v = { in2406: share(M.stops.in2406.map((_, i) => `in2406-${i + 1}`)), in2064: share(M.stops.in2064.map((_, i) => `in2064-${i + 1}`)) }, col = { see: EYE, move: armColor(), force: armColor(), shop: by.in2106.color, in2406: by.in2406.color, in2064: by.in2064.color }; for (const z of ['see', 'move', 'force', 'shop']) v[z] = share(need(z)); col.see = by.in2228.color;
    root.querySelectorAll('[data-f]').forEach(e => { const k = e.dataset.f; e.style.setProperty('--f', mix(col[k], v[k])); e.style.setProperty('--k', col[k]); });
    Object.keys(M.missing).forEach(k => { const g = gear(k), e = root.querySelector(`#bot [data-part=${k}]`); e.classList.toggle('got', g.rd); if (g.rd) { e.style.setProperty('--f', mix(g.c.color, g.v)); e.style.setProperty('--k', g.c.color); } });
    root.classList.toggle('done', ['see', 'move', 'force', 'shop', 'in2406', 'in2064'].every(k => v[k] >= 1));
    const nx = next(); for (const id in stop) { const x = info(id), b = stop[id]; b.dataset.lv = x.lv; b.classList.toggle('some', !x.lv && x.seen > 0); b.classList.toggle('next', id === nx); b.setAttribute('aria-label', `${by[at(id).c].t} 第 ${at(id).n} 章 ${at(id).t}，${x.lv === 1 ? '全亮' : x.lv ? '半亮' : x.k ? '学了一部分' : '还没学'}${id === nx ? '，推荐的下一站' : ''}`); }
    root.querySelectorAll('.ml[data-c]').forEach(l => l.classList.toggle('off', off(l.dataset.c))); if (r3) r3.paint();
  }

  /* ---------- 排版和连线 ---------- */
  const ANCHOR = { see: [72, 87], move: [30, 232], force: [186, 156], think: [166, 52], shop: [50, 364], power: [136, 206] };
  function layout() {
    if (!mw.offsetWidth) return;
    root.querySelectorAll('.ms').forEach(g => { const n = g.children.length, w = g.clientWidth, c = [1, 2, 3, 4].map(r => Math.ceil(n / r)).find(c => w / c >= 42) || 4; g.style.setProperty('--n', c); [...g.children].forEach((b, i) => { const r = Math.floor(i / c), k = i % c; b.style.gridRow = r + 1; b.style.gridColumn = (r % 2 ? c - 1 - k : k) + 1; }); });
    const B = mw.getBoundingClientRect(), P = e => { const r = e.getBoundingClientRect(); return [r.left - B.left + r.width / 2, r.top - B.top + r.height / 2]; }, bot = $('bot').getBoundingClientRect(), S = bot.width / 240;
    for (const id in stop) pos[id] = P(stop[id].firstElementChild);
    let h = ''; root.querySelectorAll('.ml').forEach(l => {
      const pts = [...l.querySelectorAll('.st')].map(b => P(b.firstElementChild)), z = l.closest('.mz').dataset.z, [ax, ay] = ANCHOR[z], a = [bot.left - B.left + ax * S, bot.top - B.top + ay * S], c = l.dataset.c ? by[l.dataset.c].color : '#8b857b', f = p => p.map(v => v.toFixed(1)).join(' ');
      h += `<path d="M${pts.map(f).join('L')}" style="stroke:${c}" class="${off(l.dataset.c) ? 'off' : ''}"/>`;
      if (off(l.dataset.c)) return;
      const left = z === 'see' || z === 'move' || z === 'shop', p = pts.reduce((m, q) => (left ? q[0] > m[0] : q[0] < m[0]) ? q : m), mid = left ? bot.left - B.left - 4 - (z === 'move' ? 6 : z === 'shop' ? 12 : 0) : bot.right - B.left + 4 + (l.dataset.c === 'in2064' ? 6 : z === 'power' ? 12 : 0);
      h += `<path class="tie" style="stroke:${c}" d="M${f(p)}H${mid.toFixed(1)}V${a[1].toFixed(1)}H${a[0].toFixed(1)}"/>`;
    }); wire.innerHTML = h; arcs();
  }
  let sel = null, hot = [], r3 = null;
  function arcs() {
    if (!mw.offsetWidth || !Object.keys(pos).length) return;
    over.innerHTML = '<defs><marker id="mh" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="#1d1b19"/></marker></defs>' + hot.map(([a, b]) => { const [x1, y1] = pos[a], [x2, y2] = pos[b], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, k = Math.min(60, L * .18) * (dx < 0 ? 1 : -1), cx = (x1 + x2) / 2 - dy / L * k, cy = (y1 + y2) / 2 + dx / L * k, cut = (x, y, r) => { const d = Math.hypot(cx - x, cy - y) || 1; return `${(x + (cx - x) / d * r).toFixed(1)} ${(y + (cy - y) / d * r).toFixed(1)}`; }; return `<path marker-end="url(#mh)" d="M${cut(x1, y1, 15)}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${cut(x2, y2, 17)}"/>`; }).join('');
  }

  /* ---------- 说明栏 ---------- */
  const tag = id => `<em style="color:${by[at(id).c].color}">${by[at(id).c].code} 第 ${at(id).n} 章</em>`, row = (id, txt) => `<li><button type="button" data-go="${id}"><b>${esc(at(id).nav)}</b> ${tag(id)}<small>${esc(txt)}</small></button></li>`;
  const bar = (v, c) => `<span class="mbar"><i style="width:${v * 100}%;background:${c}"></i></span>`;
  const state = id => { const x = info(id); return x.lv === 1 ? '全亮：小测验答对八成以上。' : x.lv ? '半亮：步骤都看完了，小测验答对八成就全亮。' : x.k ? `看到 ${x.k} / ${x.n} 步。` : '还没学。'; };
  const start = id => { const x = info(id); return `<a class="go" style="--c:${by[at(id).c].color}" href="${at(id).href}"><span>${x.lv === 1 ? '再看一遍' : x.lv ? '去做小测验' : x.k ? '接着学' : '开始学'}</span><span aria-hidden="true">→</span></a>`; };
  const pick = () => `<div class="mpick" role="group" aria-label="二选一">${M.either.map(c => `<button type="button" data-arm="${c}" aria-pressed="${c === arm}">${by[c].code} ${esc(by[c].t)}</button>`).join('')}</div>`;
  const course = c => { const k = by[c]; return `<div class="mcourse" style="--c:${k.color}"><b>${k.code}　${esc(k.t)}</b><small>${esc(k.en)}</small><small>${k.ects} 学分，${{ W: '冬季', S: '夏季', WS: '冬季和夏季' }[k.sem]}开课，${esc(k.exam)}</small></div>`; };
  function show(v) {
    sel = v; hot = []; root.classList.remove('dim'); Object.values(stop).forEach(b => b.classList.remove('on', 'near')); root.querySelectorAll('[data-part].on').forEach(e => e.classList.remove('on')); let h; const back = '<button type="button" class="mback" data-home>← 回到总览</button>';
    if (!v) {
      const nx = next(), P = [['see'], ['think'], ['move'], ['force'], ['shop']].map(([z]) => [z, share(need(z))]);
      h = `<h3>学一站，机器人就多会一样</h3><p>五个区合起来，就是一台会干活的机器人。圆点是一章，点一下看它让机器人多会了什么。</p>${nx ? `<div class="mnx"><small>${touched(at(nx).c) ? '接着学' : '从这里开始'}</small><b>${esc(at(nx).t)}</b><span>${esc(at(nx).plain)}</span>${start(nx)}</div>` : '<div class="mnx"><b>全亮了。</b><span>必修课的部分造完了。剩下的零件靠选修课补上。</span></div>'}
        <h4>拿一次杯子，每个部位做什么</h4><ul class="mparts">${P.map(([z, x]) => `<li><button type="button" data-zone="${z}"><b>${Z[z].part}</b><span class="mpc">${pct(x)}</span><small>${Z[z].job}</small><small class="mcs">${[...new Set(Z[z].lines.map(l => l[0]))].filter(c => !off(c)).map(c => `${by[c].code} ${esc(by[c].t)}`).join('<br>')}</small>${bar(x, z === 'see' ? by.in2228.color : z === 'think' ? by.in2406.color : z === 'shop' ? by.in2106.color : armColor())}</button></li>`).join('')}</ul>
        <h4>必修课还缺的零件，靠选修课补</h4><ul class="mparts">${Object.keys(M.missing).map(k => [k, gear(k)]).sort((a, b) => b[1].rd - a[1].rd).map(([k, g]) => `<li${g.rd ? '' : ' class="gray"'}><button type="button" data-miss="${k}"><b>${g.x.t}</b>${g.rd ? `<span class="mpc">${pct(g.v)}</span>` : ''}<small>${g.x.job}</small><small class="mcs">${g.x.code} ${esc(g.c.t)}${g.rd ? '' : '，还没做'}</small>${g.rd ? bar(g.v, g.c.color) : ''}</button></li>`).join('')}</ul><p class="mleg"><i></i>还没学 <i data-lv=".5"></i>看完了 <i data-lv="1"></i>小测验过了</p>`;
    } else if (v.id) {
      const id = v.id, x = at(id), L = LINKS ? M.links.filter(l => l[0] === id || l[1] === id) : []; hot = L; const other = L.map(l => l[0] === id ? l[1] : l[0]); root.classList.add('dim'); stop[id].classList.add('on'); other.forEach(o => stop[o].classList.add('near'));
      const pre = L.filter(l => l[1] === id), suc = L.filter(l => l[0] === id);
      h = `${back}${course(x.c)}<h3><small>第 ${x.n} 章</small> ${esc(x.t)}</h3><p class="mpl"><small>机器人因此多会了</small>${esc(x.plain)}。</p><p>${state(id)}</p>${off(x.c) ? `<p class="mnote">${by[x.c].code} 和 ${by[arm].code} 二选一，学一门就够。你现在选的是 ${by[arm].code}。</p>` : ''}${start(id)}${pre.length ? `<h4>学过这些会更轻松</h4><ul>${pre.map(l => row(l[0], l[2])).join('')}</ul>` : ''}${suc.length ? `<h4>学完它，这些会更轻松</h4><ul>${suc.map(l => row(l[1], l[2])).join('')}</ul>` : ''}`;
    } else if (v.zone === 'power') {
      h = `${back}<h3>${M.power.t}</h3><p>${M.power.p}</p><ul>${M.power.stops.map(([n, p, u]) => `<li><a href="${encodeURI(M.power.base + u)}"><b>${n} ↗</b><small>${p}</small></a></li>`).join('')}</ul>`; root.querySelector('[data-part=power]').classList.add('on');
    } else if (v.zone) {
      const z = v.zone, ids = need(z); root.classList.add('dim'); Object.keys(stop).forEach(id => { if (zoneOf[id] === z) stop[id].classList.add('near'); });
      h = `${back}<h3>${Z[z].t}<small>　${Z[z].part}</small></h3><p>${Z[z].p}</p><p><b>拿杯子时：</b>${Z[z].job}。</p>${Z[z].lines.some(l => M.either.includes(l[0])) ? `<p>这两门课二选一，学一门这一区就能全亮。你选哪门？</p>${pick()}` : ''}<p>亮了 ${pct(share(ids))}，共 ${ids.length} 站。</p>${[...new Set(ids.map(id => at(id).c))].map(c => `${course(c)}<ul>${ids.filter(id => at(id).c === c).map(id => `<li class="mc" data-lv="${info(id).lv}" style="--c:${by[at(id).c].color}"><button type="button" data-go="${id}"><i>${at(id).n}</i><b>${esc(at(id).nav)}</b><small>${esc(at(id).plain)}</small></button></li>`).join('')}</ul>`).join('')}`;
    } else { const { x, c, rd, ids, v: sh } = gear(v.miss); root.querySelector(`[data-part=${v.miss}]`).classList.add('on'); h = `${back}<h3>${x.t}<small>　${rd ? '选修课补上的零件' : '还缺的零件'}</small></h3><p><b>拿杯子时：</b>${x.job}。</p><p>${x.p}</p>${rd ? '' : `<p class="mnote"><b>${x.code} ${esc(c.t)}</b><br>${esc(c.en)}，${c.ects} 学分，选修。这门课还没做。</p>`}${rd ? `<p>亮了 ${pct(sh)}，共 ${ids.length} 章。</p>${course(c.id)}<a class="go" style="--c:${c.color}" href="${url(c)}"><span>去学</span><span aria-hidden="true">→</span></a><ul>${ids.map((id, i) => `<li class="mc" data-lv="${info(id).lv}" style="--c:${c.color}"><a href="${url(c)}#ch${i + 1}"><i>${i + 1}</i><b>${esc(M.extra[c.id][i][0])}</b><small>${esc(M.extra[c.id][i][1])}</small></a></li>`).join('')}</ul>` : '<p><a href="#elective">看全部选修课</a></p>'}`; }
    side.innerHTML = h; side.scrollTop = 0; arcs(); if (r3) r3.focus(v);
    /* 返回按钮：从一章退回这个部位，从部位退回整台机器人；和 Esc 一样 */
    const bk = $('mback'); bk.hidden = !v; bk.textContent = v && v.id ? `← 返回「${Z[zoneOf[v.id]].t}」` : '← 返回整台机器人';
  }
  /* ---------- 立体 / 平面 ----------
     立体的画面在 robot3d.js，和平面图共用右边的说明栏。three.js 很大，等首页画完再读；读不了或显卡不支持就用平面图。 */
  const hero = root.closest('.hero'), stage = $('r3'), tabs = $('mview'), load = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.body.appendChild(s); }), wide = matchMedia('(min-width:901px)');
  const zoneColor = z => z === 'move' || z === 'force' ? armColor() : z === 'see' ? by.in2228.color : z === 'think' ? by.in2406.color : by.in2106.color;
  const enter = id => { if (r3) r3.dive(); setTimeout(() => { location.href = at(id).href; }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 420); };
  const api = { M, by, at, zoneOf, info, off, next, pct, zoneColor, zoneShare: z => share(need(z)), side: () => side, pick: v => show(v), done: () => root.classList.contains('done'), tooSlow: () => { if (!/[?&]debug\b/.test(location.search) && get('mapView', null) !== '3d') setMode('2d'); }, say: id => stop[id].getAttribute('aria-label'), gear,
    shares: () => { const all = c => share(M.stops[c].map((_, i) => `${c}-${i + 1}`)), o = { in2406: { v: all('in2406'), c: by.in2406.color }, in2064: { v: all('in2064'), c: by.in2064.color } }; for (const z of ['see', 'move', 'force', 'shop']) o[z] = { v: share(need(z)), c: zoneColor(z) }; return o; } };
  let loading = null;
  function setMode(m, save) {
    if (save) set('mapView', m); const flat = m === '2d' || !wide.matches; hero.classList.toggle('d3', !flat); tabs.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === (m === '2d' ? '2d' : '3d')));
    if (flat) { layout(); arcs(); return; } if (r3) { r3.resize(); r3.wake(); r3.focus(sel); return; }
    loading = loading || (window.THREE ? Promise.resolve() : load('assets/vendor/three.min.js')).then(() => load('assets/js/robot3d.js')).then(() => { r3 = Robot3D.create(stage, api); r3.focus(sel); hero.classList.add('ready'); if (/[?&]debug\b/.test(location.search)) window.__r3 = r3; }).catch(e => { console.warn('立体地图打不开，改用平面图：', e); r3 = null; tabs.hidden = true; setMode('2d'); });
  }
  wide.addEventListener('change', () => setMode(get('mapView', '3d')));
  addEventListener('pageshow', e => { if (e.persisted) { if (r3) r3.undive(); read(); paint(); show(sel); } });
  tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.view) setMode(b.dataset.view, true); });
  $('mback').addEventListener('click', () => { show(sel && sel.id ? { zone: zoneOf[sel.id] } : null); if (!sel && r3) r3.reset(); });
  $('mzoom').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !r3) return; if (b.dataset.z === '0') show(null); else r3.zoom(+b.dataset.z * 260); if (b.dataset.z === '0') r3.reset(); });

  root.addEventListener('click', e => {
    const t = e.target.closest('[data-id],[data-go],[data-zone],[data-miss],[data-arm],[data-home],[data-ex],[data-part]'); if (!t) { if (sel && e.target.closest('#mw')) show(null); return; } const d = t.dataset;
    if (d.arm) { arm = d.arm; set('robLine', arm); paint(); layout(); show(sel); side.querySelector(`[data-arm="${arm}"]`)?.focus({ preventScroll: true }); }
    else if (d.id && r3 && hero.classList.contains('d3') && sel && sel.id === d.id) enter(d.id);
    else if (d.id || d.go) show({ id: d.id || d.go }); else if (d.zone) show({ zone: d.zone }); else if (d.ex) show({ zone: 'power' }); else if (d.miss) show({ miss: d.miss }); else if (d.part) show(M.missing[d.part] ? { miss: d.part } : { zone: d.part }); else show(null);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && sel && (root.contains(document.activeElement) || (hero.classList.contains('d3') && scrollY < innerHeight / 2))) show(sel.id && hero.classList.contains('d3') ? { zone: zoneOf[sel.id] } : null); });
  paint(); show(null); layout(); setMode(new URLSearchParams(location.search).get('map') || get('mapView', '3d')); if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(layout)).observe(mw); if (document.fonts) document.fonts.ready.then(layout);
  return () => show(sel);
} };
