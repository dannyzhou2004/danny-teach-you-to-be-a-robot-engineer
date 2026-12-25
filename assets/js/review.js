/* 今日复习：取到期的题，跨课程、跨章打乱。答错的题在本轮末尾再出现一次，但只有第一次作答影响下次日期。 */
(function () {
  const K = window.CATALOG, by = Object.fromEntries(K.courses.map(c => [c.id, c])), $ = id => document.getElementById(id), H = s => TEX.html(s), MAX = 20;
  const C = {}, CH = {}; let cur = null;
  RCI.course = c => { C[c.id] = c; }; RCI.chapter = (n, c) => { CH[cur + '/' + n] = c; }; RCI.gloss = () => { };
  const load = src => new Promise(ok => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(true); s.onerror = () => ok(false); document.body.appendChild(s); });
  async function chapter(id, n) { cur = id; if (!C[id]) await load(`courses/${id}/course.js`); if (!CH[id + '/' + n]) await load(`courses/${id}/ch${String(n).padStart(2, '0')}.js`); return CH[id + '/' + n]; }
  async function items(keys) { const out = []; for (const k of keys) { const [id, n, i] = k.split('/'); if (!by[id]) continue; const c = await chapter(id, +n); if (c && c.quiz[+i]) out.push({ k, id, n: +n, q: c.quiz[+i] }); } return out; }

  async function main() {
    const all = RCI.srs.all(), due = RCI.srs.due(), rng = LA.rng(Date.now() % 1e9);
    let keys = rng.shuffle(due).sort((a, b) => all[a].due - all[b].due).slice(0, MAX), early = false;
    if (!Object.keys(all).length) { $('lead').textContent = '题库还是空的。先学一章，做完小测验，答过的题会隔几天自动回到这里。'; $('box').innerHTML = '<p><a class="go" href="index.html#must"><span>去选一门课</span><span aria-hidden="true">→</span></a></p>'; return; }
    if (!keys.length) { early = true; keys = rng.shuffle(Object.keys(all)).slice(0, 10); }
    $('lead').textContent = early ? `今天没有到期的题。这里随机抽 ${keys.length} 题提前练，不改变原来的复习日期。` : `${due.length} 题到期${due.length > MAX ? `，这一轮先做 ${MAX} 题` : ''}。凭记忆答，别翻资料。`;
    const list = rng.shuffle(await items(keys)), total = list.length, wrong = []; let i = 0, ok = 0, first = 0;
    if (!total) { $('box').innerHTML = '<p>题目没有加载出来，请从课程总览重新进入。</p>'; return; }
    function show() {
      if (i >= list.length) { const left = RCI.srs.due().length; $('box').innerHTML = `<div class="qz"><p class="q">这一轮做完了：${total} 题，第一次就答对 ${ok} 题。</p>${wrong.length ? `<p>值得回去看的章节：</p><ul>${[...new Set(wrong.map(x => x.id + '/' + x.n))].map(s => { const [id, n] = s.split('/'); return `<li><a href="courses/${id}/index.html#ch${n}">${by[id].t} · 第 ${n} 章 ${C[id].chapters[n - 1].title}</a></li>`; }).join('')}</ul>` : ''}<div class="row"><a class="go sub" href="index.html">回课程总览</a>${left ? '<button class="go" type="button" id="more">再来一轮</button>' : ''}</div></div>`; const m = $('more'); if (m) m.onclick = () => location.reload(); return; }
      const x = list[i], again = i >= total, fixed = /第\s*[1-4一二三四]\s*(个|项|条)|选项|前者|后者|上面|以上|都对|都不/.test(x.q.e + x.q.o.join('')), ord0 = LA.range(x.q.o.length, j => j), ord = fixed ? ord0 : rng.shuffle(ord0); /* 解析里提到"第几个"时不打乱选项 */
      $('box').innerHTML = `<div class="qz"><p class="from">${again ? '再试一次' : `第 ${i + 1} / ${total} 题`}</p><p class="q">${H(x.q.q)}</p><div class="o">${ord.map(j => `<button type="button" data-o="${j}">${H(x.q.o[j])}</button>`).join('')}</div><div class="ex" hidden></div><div class="row" hidden><a href="courses/${x.id}/index.html#ch${x.n}">${by[x.id].t} · 第 ${x.n} 章</a><button class="go" type="button"><span>${i + 1 < list.length ? '下一题' : '看结果'}</span><span aria-hidden="true">→</span></button></div></div>`;
      const b = $('box').firstElementChild, bs = [...b.querySelectorAll('[data-o]')];
      b.querySelector('.o').onclick = e => {
        const t = e.target.closest('[data-o]'); if (!t || t.disabled) return; const good = +t.dataset.o === x.q.a; if (!again) RCI.log.pick('q', x.k, +t.dataset.o, x.q.a); bs.forEach(y => { y.disabled = true; if (+y.dataset.o === x.q.a) y.classList.add('right'); }); if (!good) t.classList.add('wrong');
        let when = ''; if (!again) { first++; if (good) ok++; else { wrong.push(x); list.push(x); } if (!early) when = `<br><small>${good ? '' : '本轮末尾会再问一次，'}${RCI.srs.mark(x.k, good)} 天后再见</small>`; }
        const ex = b.querySelector('.ex'); ex.hidden = false; ex.innerHTML = (good ? '<b class="ok">✓ 对了。</b> ' : '<b class="no">✗ 不对。</b> ') + H(x.q.e) + when; const r = b.querySelector('.row'); r.hidden = false; const nx = r.querySelector('button'); nx.querySelector('span').textContent = i + 1 < list.length ? '下一题' : '看结果'; nx.onclick = () => { i++; show(); }; nx.focus({ preventScroll: true });
      };
    }
    show();
  }
  /* 学习记录：导出 / 导入。文件只存在本机，换浏览器前先导出一份。 */
  const SITE = RCI.SITE, KEYS = /^(prog\.|srs$|log$|last\.)/, dump = () => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith(SITE) && KEYS.test(k.slice(SITE.length))).map(k => [k.slice(SITE.length), JSON.parse(localStorage.getItem(k))]));
  const sane = (k, v) => KEYS.test(k) && (k.startsWith('last.') ? Number.isInteger(v) : v && typeof v === 'object' && !Array.isArray(v)); /* 导入的文件不可信：只收认识的键和类型 */
  const tell = s => { $('recMsg').textContent = s; };
  $('recOut').onclick = () => { const d = new Date(), day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'visual-course', site: SITE.slice(0, -1), v: 1, day, data: dump() }, null, 1)], { type: 'application/json' })); a.download = '学习记录-' + day + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); tell('已导出。文件里只有答题和进度，没有个人信息。'); };
  $('recIn').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; try {
      const j = JSON.parse(await f.text()); if (j.app !== 'visual-course' || j.site !== SITE.slice(0, -1) || !j.data) throw 0; let n = 0;
      for (const [k, v] of Object.entries(j.data)) if (sane(k, v)) { localStorage.setItem(SITE + k, JSON.stringify(v)); n++; } tell('已恢复 ' + n + ' 项，正在刷新……'); setTimeout(() => location.reload(), 900);
    } catch (_) { tell('这个文件不是本课程导出的学习记录，没有改动任何内容。'); } e.target.value = '';
  };
  main();
})();
