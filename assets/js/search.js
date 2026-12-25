/* 全站搜索：RCI.find(根目录相对路径) 打开。第一次打开才加载索引（search-index.js，由 tools/search-index.mjs 生成）。
   首页和章节页共用，样式写在这里，不依赖那两页的样式表。 */
(function () {
  const RCI = window.RCI = window.RCI || {}, esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const css = `#find{position:fixed;inset:0;z-index:90;background:rgba(6,10,20,.66);display:flex;justify-content:center;align-items:flex-start;padding:8vh 14px 14px;font:16px/1.55 "Libre Franklin","PingFang SC","Microsoft YaHei",sans-serif}
#find .fb{width:min(760px,100%);max-height:84vh;display:flex;flex-direction:column;background:#131f36;color:#eef3ff;border:1px solid #33456b;border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.5);overflow:hidden}
#find .fh{display:flex;gap:10px;padding:14px;border-bottom:1px solid #33456b}#find input{flex:1;min-width:0;font:inherit;font-size:19px;padding:10px 14px;border-radius:12px;border:1.5px solid #4a628f;background:#0b1424;color:#fff}#find input:focus{outline:3px solid #6ea2ff;outline-offset:1px}
#find button{font:inherit;font-weight:700;color:inherit;background:#22335a;border:1px solid #4a628f;border-radius:12px;padding:6px 14px;cursor:pointer}
#find .fr{overflow:auto;padding:6px 10px 12px}#find .fm{padding:10px 8px;margin:0;color:#b4c1d8;font-size:14.5px}
#find a{display:block;padding:10px 12px;border-radius:12px;color:inherit;text-decoration:none;border-left:4px solid var(--c)}#find a+a{margin-top:4px}#find a:hover,#find a.on{background:#22335a}
#find a b{font-size:17px}#find a small{display:block;color:#b4c1d8;font-size:13.5px}#find a span{display:block;font-size:14.5px;color:#d5def0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}#find mark{background:#ffc65a;color:#1a1400;border-radius:3px;padding:0 1px}
#find .tg{display:inline-block;margin-right:8px;padding:0 8px;border-radius:99px;border:1px solid #ffc65a;color:#ffc65a;font-size:12px;font-weight:700}`;
  let ready = null;
  const load = base => ready || (ready = new Promise((ok, no) => { if (window.RCI_INDEX) return ok(); const s = document.createElement('script'); s.src = base + 'assets/js/search-index.js'; s.onload = ok; s.onerror = () => { ready = null; no(); }; document.body.appendChild(s); }));
  /* 词按空格拆开，每个都要出现；写在标题和术语名里的排前面 */
  function search(v) {
    const X = window.RCI_INDEX, w = v.toLowerCase().split(/\s+/).filter(Boolean), out = []; if (!w.length) return out;
    const score = f => { let s = 0; for (const q of w) { let b = 0; f.forEach(([t, k]) => { const i = t.toLowerCase().indexOf(q); if (i >= 0) b = Math.max(b, k + (t.toLowerCase() === q ? 6 : i === 0 ? 2 : 0)); }); if (!b) return 0; s += b; } return s / w.length; };
    X.terms.forEach(([c, n, i, t, en, k, d]) => { const s = score([[t, 12], [en, 10], [k, 9], [X.courses[c].code, .5], [d, 1]]); if (s && n) out.push({ s, c, n, i, t, x: d, en, term: 1 }); });
    X.steps.forEach(([c, n, i, t, one, q]) => { const s = score([[t, 8], [one, 4], [q, 3], [X.courses[c].ch[n - 1], 2], [X.courses[c].t + ' ' + X.courses[c].code, .5]]); if (s) out.push({ s, c, n, i, t, x: one }); });
    return out.sort((a, b) => b.s - a.s);
  }
  RCI.find = function (base) {
    if (document.getElementById('find')) return; if (!document.getElementById('findcss')) { const s = document.createElement('style'); s.id = 'findcss'; s.textContent = css; document.head.appendChild(s); }
    const from = document.activeElement, m = document.createElement('div'); m.id = 'find'; m.innerHTML = '<div class="fb" role="dialog" aria-modal="true" aria-label="搜索课程"><div class="fh"><input type="search" placeholder="输入一个概念，中文、英文都行" aria-label="搜索课程内容" autocomplete="off" spellcheck="false"><button type="button">关闭</button></div><div class="fr" aria-live="polite"></div></div>'; document.body.appendChild(m);
    const inp = m.querySelector('input'), box = m.querySelector('.fr'), tip = t => { box.innerHTML = `<p class="fm">${t}</p>`; }; let at = -1, timer = 0;
    const off = () => { m.remove(); removeEventListener('keydown', key, true); if (from && from.isConnected && from.focus) from.focus(); };
    const hi = t => { let h = esc(t); inp.value.trim().split(/\s+/).filter(q => q.length > 1 || /[^\x00-\x7f]/.test(q)).forEach(q => { h = h.replace(new RegExp('(' + esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'gi'), '<mark>$1</mark>'); }); return h; };
    const draw = () => { const v = inp.value.trim(); at = -1; if (!v) return tip('输入中文、英文或德文，找到讲它的那一步。'); const X = window.RCI_INDEX, L = search(v); if (!L.length) return tip('没找到。换个说法试试，比如用英文术语，或者只写关键的两个字。'); box.innerHTML = `<p class="fm">${L.length > 40 ? `找到 ${L.length} 处，先列最相关的 40 处` : `找到 ${L.length} 处`}</p>` + L.slice(0, 40).map(r => { const c = X.courses[r.c]; return `<a href="${base}courses/${r.c}/index.html?step=${r.i}#ch${r.n}" style="--c:${c.color}"><b>${r.term ? '<i class="tg" style="font-style:normal">术语</i>' : ''}${hi(r.t)}</b>${r.en ? ` <small style="display:inline">${hi(r.en)}</small>` : ''}<span>${hi(r.x)}</span><small>${c.code} ${esc(c.t)} · 第 ${r.n} 章 ${esc(c.ch[r.n - 1])} · 第 ${r.i} 步</small></a>`; }).join(''); };
    function key(e) { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); return off(); } const A = [...box.querySelectorAll('a')]; if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && A.length) { e.preventDefault(); at = (at + (e.key === 'ArrowDown' ? 1 : A.length - (at < 0 ? 0 : 1))) % A.length; A.forEach((a, i) => a.classList.toggle('on', i === at)); A[at].scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter' && document.activeElement === inp && A.length) { e.preventDefault(); A[Math.max(0, at)].click(); } else if (e.key === 'Tab') { const F = [inp, m.querySelector('button'), ...A], i = F.indexOf(document.activeElement); e.preventDefault(); F[(i + (e.shiftKey ? F.length - 1 : 1) + F.length) % F.length].focus(); } e.stopPropagation(); }
    addEventListener('keydown', key, true); m.addEventListener('click', e => { if (e.target === m || e.target.closest('button')) return off(); const a = e.target.closest('a'); /* 同一门课里只有章或步变了，浏览器不会自己重新载入 */ if (a && a.pathname === location.pathname && !e.ctrlKey && !e.metaKey) { e.preventDefault(); const same = a.search === location.search; if (a.href === location.href) return off(); location.href = a.href; if (same) location.reload(); } });
    inp.oninput = () => { clearTimeout(timer); timer = setTimeout(draw, 90); }; inp.focus(); tip('正在准备……'); load(base).then(draw, () => tip('索引没有加载出来，请刷新页面再试。'));
  };
})();
