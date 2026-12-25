/* 存档：把学习进度从一台机器带到另一台。RCI.save() 打开面板（首页，别的页面链到 index.html#save）。
   进度都在浏览器的 localStorage 里；存档 = 这些数据的一份拷贝，下载成文件，或压成一段文字复制走。
   读取是合并，不是覆盖：看过的步取并集，复习题以最近答的那次为准，偏好只在这台机器没设过时才用存档的。
   存档来自外面，不可信：clean() 只收认识的键，每个值都重新拼成数字或固定的词。 */
(function () {
  const RCI = window.RCI = window.RCI || {}, DAY = 864e5, GAP = [1, 3, 7, 16, 35, 80], HEAD = 'RCI1.';
  const SITE = ((typeof document !== 'undefined' && document.documentElement.dataset.site) || 'rci');
  /* ---------- 数据：清洗、合并、统计（不碰页面，tools/save-check.mjs 直接测） ---------- */
  const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, QK = /^[a-z0-9][a-z0-9_-]{0,30}\/\d{1,2}\/\d{1,3}$/, T = v => int(v, 1, 9e15) ? v : 0;
  const pick = (o, kr, f) => { const r = {}; for (const [k, v] of Object.entries(obj(o))) if (kr.test(k)) { const x = f(v); if (x !== undefined) r[k] = x; } return r; };
  const num = (a, b) => v => int(v, a, b) ? v : undefined, one = L => v => L.includes(v) ? v : undefined;
  const RULE = [
    [/^prog\.[a-z0-9][a-z0-9_-]{0,30}$/, v => pick(v, /^\d{1,2}$/, c => { if (!Array.isArray(c?.seen)) return; const r = { seen: [...new Set(c.seen.filter(i => int(i, 0, 199)))] }; if (int(c.n, 1, 200)) r.n = c.n; if (int(c.at, 0, 199)) r.at = c.at; if (typeof c.quiz === 'number' && c.quiz >= 0 && c.quiz <= 1) r.quiz = c.quiz; const g = pick(c.g, /^\d{1,3}$/, num(0, 9)); if (Object.keys(g).length) r.g = g; return r; })],
    [/^last\.[a-z0-9][a-z0-9_-]{0,30}$/, num(1, 99)],
    [/^srs$/, v => pick(v, QK, x => int(x?.b, 0, GAP.length - 1) && T(x.due) ? { b: x.b, due: x.due } : undefined)],
    [/^log$/, v => { const e = x => int(x?.n, 1, 1e6) && int(x.ok, 0, x.n) ? { n: x.n, ok: x.ok, w: pick(x.w, /^\d$/, num(1, 1e6)) } : undefined; return { q: pick(v?.q, QK, e), g: pick(v?.g, QK, e), u: pick(v?.u, QK, x => x ? 1 : undefined) }; }],
    [/^mock\.[a-z0-9][a-z0-9_-]{0,30}\.\d$/, v => { if (!v || typeof v.left !== 'number' || !(v.left >= 0 && v.left <= 36000)) return; return { left: v.left, done: v.done ? 1 : 0, sc: pick(v.sc, /^\d{1,2}\.\d$/, num(0, 100)), at: T(v.at) }; }],
    [/^now$/, v => /^[a-z0-9][a-z0-9_-]{0,30}$/.test(v?.c) && int(v.ch, 1, 99) ? { c: v.c, ch: v.ch, t: T(v.t) } : undefined],
    [/^plan$/, v => { const m = pick(v?.m, /^[a-z]{2,8}\.[WS]\.[A-Z0-9]{4,12}$/, l => Array.isArray(l) && l.length === 3 && l.every(x => Array.isArray(x) && x.length <= 30 && x.every(c => /^[A-Z]{2,4}\d{3,9}$/.test(c))) ? l.map(x => [...x]) : undefined); return { d: /^[a-z]{2,8}$/.test(v?.d) ? v.d : null, de: v?.de ? 1 : 0, m }; }],
    [/^level$/, one(['easy', 'phys'])], [/^look$/, one(['doc', 'toy'])], [/^qlang$/, one(['q', 'en', 'de'])], [/^start$/, one(['W', 'S'])], [/^robLine$/, v => /^[a-z0-9]{1,12}$/.test(v) ? v : undefined], [/^hard$/, one([true, false])], [/^speed$/, one([.25, .5, 1, 2])], [/^toured$/, one([1])]
  ];
  const clean = d => { const r = {}; for (const [k, v] of Object.entries(obj(d))) { const x = RULE.find(([re]) => re.test(k)); if (!x) continue; const y = x[1](v); if (y !== undefined) r[k] = y; } return r; };
  const uni = (a, b, f) => { const r = { ...a }; for (const k in b) r[k] = k in a ? f(a[k], b[k]) : b[k]; return r; };
  /* a = 这台机器，b = 存档；两边都清洗过 */
  function merge(a, b, bDay) {
    const newer = (b.now?.t || bDay || 0) > (a.now?.t || (Object.keys(a).some(k => /^prog\./.test(k)) ? 1 : 0));   // 存档比这台机器新？
    const M = { 'prog.': (x, y) => uni(x, y, (p, q) => { const [n, o] = newer ? [q, p] : [p, q], r = { seen: [...new Set([...p.seen, ...q.seen])] }; const N = n.n ?? o.n, at = n.at ?? o.at, Q = Math.max(p.quiz ?? -1, q.quiz ?? -1), g = { ...o.g, ...n.g }; if (N) r.n = N; if (at !== undefined) r.at = at; if (Q >= 0) r.quiz = Q; if (Object.keys(g).length) r.g = g; return r; }),
      'last.': (x, y) => newer ? y : x,
      'srs': (x, y) => uni(x, y, (p, q) => { const t = z => z.due - GAP[z.b] * DAY; return t(q) > t(p) || (t(q) === t(p) && q.b < p.b) ? q : p; }),
      'log': (x, y) => { const more = (p, q) => q.n > p.n ? q : p; return { q: uni(x.q, y.q, more), g: uni(x.g, y.g, more), u: { ...x.u, ...y.u } }; },
      'mock.': (x, y) => x.done !== y.done ? (x.done ? x : y) : y.at > x.at ? y : x,
      'plan': (x, y) => newer ? { d: y.d || x.d, de: y.de, m: { ...x.m, ...y.m } } : { d: x.d || y.d, de: x.de, m: { ...y.m, ...x.m } },
      'now': (x, y) => newer ? y : x };
    return Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => { if (!(k in b)) return [k, a[k]]; if (!(k in a)) return [k, b[k]]; const f = M[Object.keys(M).find(p => p.endsWith('.') ? k.startsWith(p) : k === p)]; return [k, f ? f(a[k], b[k]) : a[k]]; }));
  }
  const stat = d => { let steps = 0, chs = 0, mocks = 0; for (const [k, v] of Object.entries(d)) { if (k.startsWith('prog.')) for (const c of Object.values(v)) { steps += c.seen.length; if (c.n && c.seen.length >= c.n) chs++; } if (k.startsWith('mock.') && v.done) mocks++; } return { steps, chs, mocks, quiz: Object.keys(d.srs || {}).length }; };
  RCI.saveCore = { clean, merge, stat };
  if (typeof document === 'undefined') return;

  /* ---------- 读写 ---------- */
  const P = SITE + '.', $ = (m, s) => m.querySelector(s), esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const raw = k => { try { return JSON.parse(localStorage.getItem(P + k)); } catch (e) { return null; } };
  const here = () => clean(Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith(P)).map(k => [k.slice(P.length), raw(k.slice(P.length))]).filter(x => x[1] !== null)));
  /* 撤销只在读取之后什么都没变时才给：又学了新东西再撤销，会把新进度一起丢掉 */
  const sign = d => { const t = JSON.stringify(Object.keys(d).sort().map(k => [k, d[k]])); let h = 7; for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return t.length + ':' + h; };
  const write = d => { for (const [k, v] of Object.entries(d)) localStorage.setItem(P + k, JSON.stringify(v)); };
  const two = n => String(n).padStart(2, '0'), day = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
  const pack = () => ({ app: 'visual-course', site: SITE, v: 2, day: day(), data: here() });
  const flow = async (bytes, S, max) => { const r = new Blob([bytes]).stream().pipeThrough(S).getReader(), out = []; let n = 0; for (; ;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > max) { r.cancel(); throw new Error('太大'); } out.push(value); } return new Uint8Array(await new Blob(out).arrayBuffer()); };
  async function code() { let b = new TextEncoder().encode(JSON.stringify(pack())), z = 'j'; if (window.CompressionStream) { b = await flow(b, new CompressionStream('gzip'), 2e7); z = 'z'; } let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return HEAD + z + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '.'; }
  async function parse(txt) {
    let s = txt.trim(); if (s.length > 8e6) throw new Error('这不像存档：太大了。');
    if (s[0] !== '{') { s = s.replace(/\s+/g, ''); const i = s.indexOf(HEAD); if (i < 0) throw new Error('没认出来。存档码以 RCI1. 开头，要整段复制。'); s = s.slice(i + HEAD.length); const e = s.indexOf('.'); if (e < 0) throw new Error('存档码不完整，末尾少了一截。整段重新复制一次，或者改用文件。'); try { let b = Uint8Array.from(atob(s.slice(1, e).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (s[0] === 'z') { if (!window.DecompressionStream) throw 0; b = await flow(b, new DecompressionStream('gzip'), 2e7); } s = new TextDecoder().decode(b); } catch (_) { throw new Error('存档码坏了，或这个浏览器太旧读不了。改用存档文件试试。'); } }
    let j; try { j = JSON.parse(s); } catch (_) { throw new Error('这个文件打不开，不是存档。'); }
    if (!j || j.app !== 'visual-course' || !j.data) throw new Error('这不是本教程的存档，什么都没改。'); if (j.site !== SITE) throw new Error('这是另一个教程的存档，什么都没改。');
    const d = clean(j.data); if (!Object.keys(d).length) throw new Error('存档是空的，什么都没改。'); return { day: /^\d{4}-\d\d-\d\d$/.test(j.day) ? j.day : '', d };
  }

  /* ---------- 面板 ---------- */
  const css = `#save{position:fixed;inset:0;z-index:90;background:rgba(6,10,20,.66);display:flex;justify-content:center;align-items:flex-start;padding:7vh 14px 14px;overflow:auto;font:16px/1.6 "Libre Franklin","PingFang SC","Microsoft YaHei",sans-serif}
#save .sb{position:relative;width:min(680px,100%);background:#131f36;color:#eef3ff;border:1px solid #33456b;border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.5);padding:22px 24px 20px}
#save h2{margin:0 48px 4px 0;font-size:25px}#save h3{margin:20px 0 4px;font-size:18px}#save p{margin:4px 0 10px;color:#c3cfe4}#save b{color:#fff}
#save button,#save .fl,#save .goon{font:inherit;font-weight:700;color:#eef3ff;background:#22335a;border:1px solid #4a628f;border-radius:12px;padding:9px 16px;cursor:pointer;text-decoration:none;display:inline-block}#save .m{background:#ffc65a;border-color:#ffc65a;color:#1a1400}#save button:hover,#save .fl:hover{border-color:#9db8ee}
#save .x{position:absolute;right:16px;top:16px;padding:4px 13px}#save .r{display:flex;gap:10px;flex-wrap:wrap;margin:8px 0}#save .fl{position:relative;overflow:hidden}#save .fl input{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%}#save .fl:focus-within,#save button:focus-visible,#save a:focus-visible{outline:3px solid #6ea2ff;outline-offset:2px}
#save textarea{display:block;width:100%;box-sizing:border-box;height:74px;margin:8px 0;padding:9px 12px;border-radius:12px;border:1.5px solid #4a628f;background:#0b1424;color:#fff;font:14px/1.45 ui-monospace,Consolas,monospace;resize:vertical;word-break:break-all}
#save .out{padding:12px 14px;margin:12px 0 0;border-radius:12px;background:#0b1424;border:1px solid #33456b}#save .out:empty{display:none}#save .out p:last-child{margin-bottom:0}#save .bad{border-color:#ff8d7a}@media (max-width:600px){#save{padding:10px 8px}#save .sb{padding:18px 16px}}`;
  const line = s => s.steps || s.quiz || s.mocks ? `看过 <b>${s.steps}</b> 步，学完 <b>${s.chs}</b> 章，题库 <b>${s.quiz}</b> 题${s.mocks ? `，模拟考 <b>${s.mocks}</b> 套` : ''}` : '还没有进度';
  const name = n => { const c = window.CATALOG?.courses.find(c => c.id === n.c); return c ? `${esc(c.t)} 第 ${n.ch} 章` : ''; };
  RCI.save = function (msg) {
    document.getElementById('save')?.remove(); if (!document.getElementById('savecss')) { const s = document.createElement('style'); s.id = 'savecss'; s.textContent = css; document.head.appendChild(s); }
    const from = document.activeElement, now = here(), me = stat(now), m = document.createElement('div'), last = raw('saved'), old = raw('undo')?.sign === sign(now); m.id = 'save'; let got = null;
    m.innerHTML = `<div class="sb" role="dialog" aria-modal="true" aria-label="存档"><button class="x" type="button" data-x>关闭</button><h2>存档</h2>
      <p>进度只在这个浏览器里，不会上传。换电脑、换手机、换浏览器，或者清缓存之前，存一份带走。</p>${msg ? `<div class="out" role="status">${msg}</div>` : ''}
      <p>这台机器：${line(me)}${T(last) ? `。上次存档：${day(new Date(last))}` : ''}</p>
      <h3>1　在旧机器上存</h3><div class="r"><button class="m" type="button" data-file>下载存档文件</button><button type="button" data-code>复制存档码</button></div><p>文件用 U 盘、网盘或邮件带走。存档码是一段文字，发到自己的聊天窗口就行。</p><div class="out" data-o1 role="status"></div>
      <h3>2　在新机器上读</h3><div class="r"><label class="fl">选存档文件<input type="file" accept=".json,application/json"></label></div><textarea aria-label="粘贴存档码" placeholder="或者把存档码粘贴到这里" spellcheck="false"></textarea><div class="out" data-o2 role="status"></div>
      ${old ? '<div class="r"><button type="button" data-undo>撤销上次读取</button></div>' : ''}<p style="font-size:14px;margin-bottom:0">读取是合并：两边的进度都留着，旧存档不会冲掉新进度。</p></div>`;
    document.body.appendChild(m); const o1 = $(m, '[data-o1]'), o2 = $(m, '[data-o2]'), ta = $(m, 'textarea');
    const off = () => { m.remove(); removeEventListener('keydown', key, true); if (location.hash === '#save') history.replaceState(null, '', location.pathname + location.search); if (from?.isConnected) from.focus?.(); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); return off(); } if (e.key !== 'Tab') return; const f = [...m.querySelectorAll('button,a[href],input,textarea')], i = f.indexOf(document.activeElement); if (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } };
    const stamp = () => { try { localStorage.setItem(P + 'saved', Date.now()); } catch (e) { } }, no = (o, t) => { o.className = 'out bad'; o.textContent = t; };
    async function look(txt) {
      got = null; try { got = await parse(txt); } catch (e) { return no(o2, e.message || '读不了，什么都没改。'); }
      const a = here(), r = merge(a, got.d, Date.parse(got.day) || 0), x = stat(a), y = stat(r); o2.className = 'out';
      o2.innerHTML = `<p>存档${got.day ? `（${got.day} 存的）` : ''}：${line(stat(got.d))}。</p><p>读取后这台机器：${line(y)}${y.steps > x.steps ? `，多了 <b>${y.steps - x.steps}</b> 步` : ''}。</p><div class="r"><button class="m" type="button" data-go>读取</button></div>`;
    }
    m.addEventListener('click', async e => {
      if (e.target === m) return off(); const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if ('x' in d) off();
      else if ('file' in d) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(pack(), null, 1)], { type: 'application/json' })); a.download = `学习存档-${day()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); stamp(); o1.className = 'out'; o1.textContent = `已下载“学习存档-${day()}.json”。里面只有进度、答题和偏好，没有个人信息。`; }
      else if ('code' in d) { const c = await code(); let ok = false; try { await navigator.clipboard.writeText(c); ok = true; } catch (_) { } o1.className = 'out'; o1.innerHTML = `<p>${ok ? `已复制，共 ${c.length} 个字。` : '浏览器不让自动复制，请全选下面这段，自己复制。'}${c.length > 4000 ? '有点长，有的聊天软件会截断，保险起见用文件。' : ''}</p>${ok ? '' : '<textarea readonly aria-label="存档码"></textarea>'}`; const t = $(o1, 'textarea'); if (t) { t.value = c; t.focus(); t.select(); } stamp(); }
      else if ('go' in d && got) { const a = here(); try { localStorage.removeItem(P + 'undo'); write(merge(a, got.d, Date.parse(got.day) || 0)); localStorage.setItem(P + 'undo', JSON.stringify({ sign: sign(here()), d: a })); } catch (_) { write(a); return no(o2, '浏览器的存储空间不够，没有读取。'); } sessionStorage.setItem(P + 'saveMsg', 'in' + JSON.stringify(got.d.now || null)); location.hash = ''; location.reload(); }
      else if ('undo' in d) { const u = clean(raw('undo')?.d); Object.keys(here()).forEach(k => localStorage.removeItem(P + k)); write(u); localStorage.removeItem(P + 'undo'); sessionStorage.setItem(P + 'saveMsg', 'undo'); location.hash = ''; location.reload(); }
    });
    $(m, 'input[type=file]').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > 8e6) no(o2, '这不像存档：太大了。'); else await look(await f.text()); e.target.value = ''; };
    ta.oninput = () => { if (ta.value.trim()) look(ta.value); else { o2.className = 'out'; o2.textContent = ''; } };
    addEventListener('keydown', key, true); $(m, '.x').focus({ preventScroll: true });
  };
  /* 首页：按钮上的字、读完刷新后的结果、别的页面用 #save 打开 */
  const fresh = !stat(here()).steps; document.querySelectorAll('[data-save]').forEach(b => { b.onclick = () => RCI.save(); const w = b.querySelector('span'); if (fresh && w) w.textContent = '在别的机器学过？读存档'; });
  const say = sessionStorage.getItem(P + 'saveMsg'); sessionStorage.removeItem(P + 'saveMsg');
  if (say?.startsWith('in')) { const b = clean({ now: JSON.parse(say.slice(2)) }).now, me = here().now, at = [b, me].filter((n, i, L) => n && name(n) && !(i && L[0] && L[0].c === n.c && L[0].ch === n.ch)); RCI.save(`<p><b>读好了，可以接着学。</b></p><div class="r">${at.map((n, i) => `<a class="goon${i ? '' : ' m'}" href="courses/${n.c}/index.html#ch${n.ch}">${i ? '这台机器上次学到' : '接着学'}：${name(n)}</a>`).join('')}</div>`); } else if (say === 'undo') RCI.save('<p><b>已撤销，回到读取之前的样子。</b></p>');
  else if (location.hash === '#save') RCI.save(); addEventListener('hashchange', () => { if (location.hash === '#save') RCI.save(); });
})();
