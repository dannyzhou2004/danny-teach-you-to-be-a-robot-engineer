#!/usr/bin/env node
/* 自动校验：node tools/validate.mjs <课程id> [章号…]    不带参数 = 全部课程
   检查：结构字段、TeX、测验/猜测下标、每一步在多个时刻和旋钮极值下能否正常绘制（含 NaN）、
   文字是否越出安全区或互相重叠、手机宽度下字压字 / 出屏 / 冲出框、课标条目是否都有章节覆盖。 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2).flatMap(a => a.split(',')).filter(Boolean);
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const COURSES = args[0] ? [args[0]] : fs.readdirSync(path.join(ROOT, 'courses')).filter(d => d[0] !== '_' && fs.existsSync(path.join(ROOT, 'courses', d, 'course.js')));
let E = 0, WN = 0;

function fakeDom(rep) {
  const bad = a => a.some(x => typeof x === 'number' && !Number.isFinite(x));
  const mkCtx = () => { const st = { font: '14px x' }; return new Proxy(st, { get(t, k) { if (k in t) return t[k]; if (k === 'measureText') return s => { const m = /([\d.]+)px/.exec(t.font), f = m ? +m[1] : 14; let w = 0; for (const c of String(s)) w += /[\u2e80-\uffef]/.test(c) ? 1 : 0.56; return { width: w * f }; }; if (/Gradient$/.test(k)) return () => ({ addColorStop() { } }); if (k === 'getImageData') return () => ({ data: [] }); return (...a) => { if (bad(a)) rep.nan = k; }; }, set(t, k, v) { t[k] = v; return true; } }); };
  const el = tag => { const e = { tagName: tag, style: {}, dataset: {}, children: [], className: '', innerHTML: '', textContent: '', offsetWidth: 0, offsetHeight: 0, width: 300, height: 150, appendChild(c) { this.children.push(c); return c; }, append() { }, remove() { }, setAttribute() { }, addEventListener() { }, getBoundingClientRect: () => ({ left: 0, top: 0 }), classList: { add() { }, remove() { }, toggle() { }, contains: () => false }, getContext: () => (e._c ||= mkCtx()) }; e.ownerDocument = doc; return e; };
  const doc = { createElement: el, createElementNS: (_, t) => el(t), body: null }; doc.body = el('body'); return doc;
}
const need = ['sec', 'title', 'body', 'bodyS', 'one'];

/* 手机竖屏 390×800 再画一遍：字号不随画面缩小，桌面上好好的标签到手机上会挤成一团。卡片占下半屏，画面只剩 safe 这一块 */
function phone(st, G2, G3, doc) {
  const W = 390, H = 800, safe = { x: 14, y: 61, w: W - 28, h: 334 }, hit = new Map(), box = new Map(), add = (k, px) => { if ((hit.get(k) || 0) < px) hit.set(k, px); }, cut = s => s.trim().slice(0, 16);
  for (const lvl of ['easy', 'phys']) {
    const s = { lvl, t: 0 }; (st.knobs || []).filter(k => k.k).forEach(k => { s[k.k] = k.val; }); if (st.init) st.init(s);
    const host = doc.createElement('div'); let g2, w3, t = 0; if (st.scene === '2d') { g2 = G2.create(host); g2.resize(W, H, 1); g2.S.safe = safe; } else { w3 = G3.create(host); w3.resize(W, H); w3.S.safe = safe; w3.S.boxes = []; w3.view(st.cam || {}, true); st.build(w3, s); }
    for (const m of [0, 1.5, 4, 9]) {
      for (; t < m; t += 1 / 20) { s.locked = false; s.t = t; if (g2) { st.draw(g2.begin(st.view, t), s, t, 1 / 20); g2.end(); } else if (st.tick) st.tick(w3, s, t, 1 / 20); }
      for (const lk of st.g && !m ? [true, false] : [false]) {
        s.locked = lk; const rc = []; let bx; if (g2) { g2.S.boxes = []; const v = g2.begin(st.view, t), R = v.rect; v.rect = (x, y, w, h, o = {}) => { if (o.fill && o.c !== null) rc.push({ x: Math.min(v.X(x), v.X(x + w)), y: Math.min(v.Y(y), v.Y(y + h)), w: Math.abs(w * v.ux), h: Math.abs(h * v.uy) }); return R(x, y, w, h, o); }; st.draw(v, s, t, 1 / 60); g2.end(); bx = g2.S.boxes; g2.S.boxes = null; } else { if (st.tick) st.tick(w3, s, t, 1 / 60); w3.render(); bx = w3.S.boxes; }
        bx.forEach((b, i) => {
          if (b.rot) return; const out = Math.max(-b.x, b.x + b.w - W); if (out > 6) add(`字出屏：「${cut(b.s)}」`, out);
          for (const q of bx.slice(i + 1)) { if (q.rot || q.s === b.s) continue; const ox = Math.min(b.x + b.w, q.x + q.w) - Math.max(b.x, q.x), oy = Math.min(b.y + b.h, q.y + q.h) - Math.max(b.y, q.y); if (ox > 5 && oy > 5 && ox * oy > .22 * Math.min(b.w * b.h, q.w * q.h)) add(`字压字：「${cut(b.s)}」×「${cut(q.s)}」`, ox); }
          const cx = b.x + b.w / 2, cy = b.y + b.h / 2, r = rc.filter(r => r.w > 60 && r.h > .9 * b.h && cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h).sort((p, q) => p.w * p.h - q.w * q.h)[0]; if (r) { const k = `字冲出框：「${cut(b.s)}」`; box.set(k, Math.min(box.get(k) ?? 1e9, Math.max(r.x - b.x, b.x + b.w - r.x - r.w))); }
        });
      }
    }
  }
  box.forEach((ov, k) => { if (ov > 8) add(k, ov); });   // 取各时刻里最小的：框还在长大的动画不算
  return [...hit].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, px]) => `手机上${k}（${px.toFixed(0)}px）`);
}

for (const id of COURSES) {
  const errs = [], warns = [], rep = { nan: null }, dir = 'courses/' + id;
  const doc = fakeDom(rep), g = { console, Math, performance, setTimeout, URLSearchParams, document: doc, __HEADLESS: true, __NOGL: true, devicePixelRatio: 1 }; g.window = g; g.self = g; g.globalThis = g; const cx = vm.createContext(g);
  const run = f => vm.runInContext(read(f), cx, { filename: f });
  try { for (const f of ['assets/vendor/three.min.js', 'assets/js/tex.js', 'assets/js/la.js', 'assets/js/g2.js', 'assets/js/g3.js', 'assets/js/app.js', dir + '/course.js', dir + '/gloss.js']) run(f); } catch (e) { console.log(`✗ ${id}: 加载失败 ${e.message}`); E++; continue; }
  const { RCI, TEX, LA, G2, G3 } = g, C = RCI.courseData, tex = (w, s) => { TEX.errors.length = 0; if (s == null) return; if (typeof s !== 'string') { errs.push(`${w}: 不是字符串`); return; } const out = TEX.html(s); TEX.errors.forEach(e => errs.push(`${w}: TeX ${e}`)); if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s)) errs.push(`${w}: 含控制字符（多半是 \\f \\b \\v \\t 没有双写反斜杠）：${JSON.stringify(s.slice(0, 60))}`); if (/(^|[^\\])\$[^$]+\$/.test(s)) errs.push(`${w}: 用了 $…$，请改成 \\( … \\)`); const plain = out.replace(/<math[\s\S]*?<\/math>/g, '').replace(/<[^>]+>/g, ''); if (/\\[a-zA-Z]{2,}/.test(plain)) errs.push(`${w}: 公式命令漏在 \\( \\) 外面：${plain.match(/.{0,15}\\[a-zA-Z]{2,}.{0,15}/)[0]}`); if (/<b>[^<]*$/.test(s)) errs.push(`${w}: <b> 没有闭合`); };
  RCI.terms.forEach((t, i) => { if (!t.t || !t.d || !t.en) errs.push(`术语 #${i + 1} ${t.t || ''} 缺 t / d / en`); tex(`术语 ${t.t}`, t.t); tex(`术语 ${t.t}`, t.d); });
  { const seen = {}; RCI.terms.forEach(t => (t.k || []).forEach(k => { if (seen[k]) warns.push(`术语重复：${k}`); seen[k] = 1; })); }
  if (!C.syllabus || !C.syllabus.length) errs.push('course.js 缺 syllabus'); (C.syllabus || []).forEach(x => { if (!x.ch || !x.ch.length) errs.push(`课标条目没有章节覆盖：${x.off}`); x.ch.forEach(n => { if (n < 1 || n > C.chapters.length) errs.push(`课标条目 ${x.off} 指向不存在的第 ${n} 章`); }); });
  const W = 1440, Hh = 860, safe = { x: 14 + 518 + 20, y: 100, w: W - 552 - 34, h: Hh - 100 - 78 };
  const sel = args.slice(1).map(Number), list = C.chapters.map((_, i) => i + 1).filter(n => !sel.length || sel.includes(n)); for (const n of sel) if (!list.includes(n)) { console.log(`✗ 没有第 ${n} 章，这次什么都没查`); process.exit(1); } let nSteps = 0, nQ = 0, nD = 0;
  for (const n of list) {
    const f = `${dir}/ch${String(n).padStart(2, '0')}.js`, P = s => `第${n}章${s}`; if (!fs.existsSync(path.join(ROOT, f))) { errs.push(P('') + ' 文件不存在 ' + f); continue; }
    try { run(f); } catch (e) { errs.push(P(' 语法/加载错误：') + e.message); continue; } const ch = RCI.chapters[n]; if (!ch) { errs.push(P(' 没有调用 RCI.chapter(' + n + ')')); continue; }
    if (ch.title !== C.chapters[n - 1].title) errs.push(P(` 标题「${ch.title}」和 course.js 里的「${C.chapters[n - 1].title}」不一致`));
    if (!ch.intro || !ch.intro.goals || ch.intro.goals.length < 3) errs.push(P(' intro.goals 至少 3 条')); if (!ch.summary || ch.summary.length < 4) errs.push(P(' summary 至少 4 条')); if (!ch.quiz || ch.quiz.length < 4) errs.push(P(' quiz 至少 4 题')); if (!ch.drills || ch.drills.length < 2) errs.push(P(' drills 至少 2 题')); if (ch.steps.length < 6) warns.push(P(` 只有 ${ch.steps.length} 步`));
    [ch.intro?.need, ...(ch.intro?.goals || [])].forEach(s => tex(P(' intro'), s)); (ch.summary || []).forEach(x => { tex(P(' 总结'), x.t); tex(P(' 总结'), x.d); if (x.f) tex(P(' 总结'), '\\[' + x.f + '\\]'); });
    const opt = (w, q) => { if (!Array.isArray(q.o) || q.o.length < 2) errs.push(`${w}: 选项不足`); else { if (!(q.a >= 0 && q.a < q.o.length)) errs.push(`${w}: 答案下标越界`); if (new Set(q.o).size !== q.o.length) errs.push(`${w}: 选项重复`); q.o.forEach(o => tex(w, o)); } tex(w, q.q); };
    const qa = {}; (ch.quiz || []).forEach((q, i) => { opt(P(`测验${i + 1}`), q); if (!q.e) errs.push(P(`测验${i + 1} 缺解析 e`)); tex(P(`测验${i + 1}`), q.e); qa[q.a] = (qa[q.a] || 0) + 1; }); if (ch.quiz && Math.max(...Object.values(qa)) >= ch.quiz.length - 0 && ch.quiz.length > 3) warns.push(P(' 测验答案全在同一个位置')); nQ += (ch.quiz || []).length;
    (ch.drills || []).forEach((d, i) => { tex(P(`考题${i + 1}`), d.q); (d.s || []).forEach(x => tex(P(`考题${i + 1}`), x)); if (!d.s || !d.a) errs.push(P(`考题${i + 1} 缺步骤或答案`)); tex(P(`考题${i + 1}`), d.a); ['en', 'de'].forEach(k => tex(P(`考题${i + 1}.${k}`), d[k])); if (C.books && !d.en) warns.push(P(`考题${i + 1} 缺英文题面 en`)); if (d.en && /[\u4e00-\u9fff]/.test(d.en)) errs.push(P(`考题${i + 1} 英文题面里有中文`)); });
    if (C.books && (!ch.read || !ch.read.length)) warns.push(P(' 缺 read（想深入读哪本书的哪一章）')); (ch.read || []).forEach(r => { if (!(C.books || {})[r.b]) errs.push(P(` read 里的书「${r.b}」没在 course.js 的 books 里登记`)); if (!r.s || !r.t) errs.push(P(' read 缺 s（章节）或 t（讲什么）')); }); nD += (ch.drills || []).length;
    let guesses = 0, inter = 0;
    ch.steps.forEach((st, i) => {
      const w = P(`第${i + 1}步「${st.title}」`); nSteps++; need.forEach(k => { if (!st[k]) errs.push(`${w} 缺字段 ${k}`); }); if (i === 0 && !st.q) warns.push(`${w} 缺 q`);
      ['title', 'q', 'body', 'bodyS', 'one', 'oneS', 'next', 'hard', 'mis', 'misS', 'note', 'noteS'].forEach(k => tex(`${w}.${k}`, st[k])); ['why', 'whyS'].forEach(k => { if (st[k]) { if (!Array.isArray(st[k]) || st[k].length !== 3) errs.push(`${w}.${k} 必须是 3 条`); else st[k].forEach(s => tex(`${w}.${k}`, s)); } });
      if (st.g) { guesses++; opt(w + ' 先猜', st.g); if (!st.g.why) errs.push(w + ' 先猜缺 why'); tex(w, st.g.why); } if (st.ex) { tex(w + '.ex', st.ex.q); st.ex.s.forEach(x => tex(w + '.ex', x)); tex(w + '.ex', st.ex.a); if (!st.ex.a) errs.push(w + '.ex 缺答案'); }
      (st.noterm || []).forEach(k => { if (!RCI.terms.some(t => (t.k || [t.t]).includes(k))) errs.push(`${w} noterm 里的「${k}」不在 gloss.js 的匹配词里，要写和 k 一模一样的字`); else if (![st.q, st.body, st.bodyS, st.one, st.oneS, st.next, st.hard, st.mis, st.misS, st.note, st.noteS, ...(st.why || []), ...(st.whyS || []), st.ex?.q, ...(st.ex?.s || []), st.ex?.a].some(x => String(x || '').includes(k))) warns.push(`${w} noterm 里的「${k}」这一步没出现，可以删`); });
      if (st.body && st.body.replace(/\\[\[(][\s\S]*?\\[\])]/g, '').replace(/<[^>]+>/g, '').length > 420) warns.push(`${w} 硬核正文偏长（>420 字），考虑拆成两步`);
      if (st.knobs || st.drag) inter++; if (!['2d', '3d'].includes(st.scene)) { errs.push(`${w} scene 必须是 '2d' 或 '3d'`); return; } if (st.scene === '2d' && !st.draw) { errs.push(`${w} 缺 draw`); return; } if (st.scene === '3d' && !st.build) { errs.push(`${w} 缺 build`); return; }
      const kn = (st.knobs || []).filter(k => k.k), sets = [{}]; kn.forEach(k => { if (k.val === undefined) errs.push(`${w} 旋钮 ${k.k} 缺 val`); if (['t', 'lvl', 'locked', 'dragged'].includes(k.k)) errs.push(`${w} 旋钮的键名不能叫 ${k.k}，引擎自己在用`); if (k.type === 'chips') k.opts.forEach(o => sets.push({ [k.k]: o[0] })); else sets.push({ [k.k]: k.min }, { [k.k]: k.max }); });
      const issues = new Set(), used = new Set();   // used：真被 draw / info 读过的键。IN2375 第 8 章把 s.th 写成 s.t，滑块拖了没反应，画面却照样在动
      for (const lvl of ['easy', 'phys']) for (const [si, set] of sets.entries()) {
        rep.nan = null; const s = new Proxy({ lvl, t: 0 }, { get: (o, k) => (used.add(k), o[k]) }); kn.forEach(k => { s[k.k] = k.val; }); Object.assign(s, set); const tag = si ? `（旋钮 ${JSON.stringify(set)}）` : '';
        try {
          if (st.init) st.init(s); kn.forEach(k => { if (k.on) used.add(k.k); if (k.on && k.k in set) k.on(set[k.k], s); });
          const host = doc.createElement('div'); let g2, w3; if (st.scene === '2d') { g2 = G2.create(host); g2.resize(W, Hh, 1); g2.S.safe = safe; } else { w3 = G3.create(host); w3.resize(W, Hh); w3.S.safe = safe; w3.S.boxes = []; w3.view(st.cam || {}, true); st.build(w3, s); }
          let t = 0; const marks = si ? [0, 3] : [0, 1.5, 4, 9]; for (const m of marks) {
            for (; t < m; t += 1 / 20) { s.locked = false; s.t = t; if (g2) { const v = g2.begin(st.view, t); st.draw(v, s, t, 1 / 20); g2.end(); } else if (st.tick) st.tick(w3, s, t, 1 / 20); }
            for (const lk of st.g && !si && m === 0 ? [true, false] : [false]) { s.locked = lk; let bx; if (g2) { g2.S.boxes = []; const v = g2.begin(st.view, t); st.draw(v, s, t, 1 / 60); g2.end(); bx = g2.S.boxes; g2.S.boxes = null; } else { if (st.tick) st.tick(w3, s, t, 1 / 60); w3.render(); bx = w3.S.boxes; w3.root.traverse(o => { const p = o.position; if (![p.x, p.y, p.z, o.scale.y].every(Number.isFinite) || !o.matrix.elements.every(Number.isFinite)) rep.nan = '3D 物体位置'; }); }
              if (!si) { bx.forEach(b => { if (b.rot) return; const out = Math.max(safe.x - 26 - b.x, b.x + b.w - (W - 4), 52 - b.y, b.y + b.h - (Hh - 20)); if (out > 6) issues.add(`文字越界 ${out.toFixed(0)}px：「${b.s.slice(0, 24)}」`); }); if (g2) for (let a = 0; a < bx.length; a++) for (let b = a + 1; b < bx.length; b++) { const p = bx[a], q = bx[b]; if (p.rot || q.rot || p.s === q.s) continue; const ox = Math.min(p.x + p.w, q.x + q.w) - Math.max(p.x, q.x), oy = Math.min(p.y + p.h, q.y + q.h) - Math.max(p.y, q.y); if (ox > 5 && oy > 5 && ox * oy > .22 * Math.min(p.w * p.h, q.w * q.h)) issues.add(`文字重叠（t=${m}）：「${p.s.slice(0, 18)}」×「${q.s.slice(0, 18)}」`); } } }
          }
          if (rep.nan) errs.push(`${w}${tag} 画出了 NaN/Infinity（${rep.nan}）`); if (st.info) { s.locked = false; const h = st.info(s); tex(`${w}.info${tag}`, h || ''); if (/NaN|undefined|Infinity/.test(h || '')) errs.push(`${w}.info${tag} 输出 NaN/undefined：${h.slice(0, 80)}`); }
        } catch (e) { errs.push(`${w}${tag} 运行出错：${e.message}  ${(e.stack || '').split('\n').find(l => /ch\d\d\.js/.test(l))?.trim() || ''}`); break; }
      }
      const btn = (st.knobs || []).filter(k => !k.k && k.on).map(k => String(k.on)).join(' ');   // 只给按钮用的旋钮（学习率配「走 10 步」）也算有用
      kn.filter(k => !used.has(k.k) && !new RegExp(`\\.${k.k}\\b`).test(btn)).forEach(k => errs.push(`${w} 旋钮 ${k.k}（${k.label || ''}）没有任何代码读它，拖了没反应：检查 draw / info 里的名字`));
      if (!errs.length) try { phone(st, G2, G3, doc).forEach(x => issues.add(x)); } catch (e) { errs.push(`${w} 手机宽度下运行出错：${e.message}`); }
      issues.forEach(x => warns.push(`${w} ${x}`));
    });
    if (guesses < 2) warns.push(P(` "先猜再看"只有 ${guesses} 处（建议 ≥3）`)); if (inter < 3) warns.push(P(` 可操作的步骤只有 ${inter} 处（建议 ≥4）`));
  }
  /* 模拟考：分数要加得起来，每小题都有步骤和答案 */
  if ((!sel.length || sel.includes(1)) && fs.existsSync(path.join(ROOT, dir, 'mock.js'))) {
    try { run(dir + '/mock.js'); } catch (e) { errs.push('mock.js 加载错误：' + e.message); }
    (RCI.mocks || []).forEach((m, k) => {
      const M = `模拟考${k + 1}`; if (!m.title || !(m.min > 0) || !m.aids || !m.probs?.length) errs.push(`${M} 缺 title / min / aids / probs`); let sum = 0; const cov = new Set(), hasDe = (m.probs || []).some(p => (p.parts || []).some(q => q.de));
      (m.probs || []).forEach((p, i) => {
        const w = `${M} 第${i + 1}题`; if (!p.t || !p.te || !p.ch?.length || !p.parts?.length) errs.push(`${w} 缺 t / te / ch / parts`); (p.ch || []).forEach(n => { cov.add(n); if (n < 1 || n > C.chapters.length) errs.push(`${w} 指向不存在的第 ${n} 章`); }); [p.d, p.den].forEach(x => tex(w, x)); if (!!p.d !== !!p.den) errs.push(`${w} 题干 d 和英文 den 要成对`); if (hasDe) { tex(w, p.dde); if (!p.tde || !!p.d !== !!p.dde) errs.push(`${w} 这套卷子有德语，tde（和有题干时的 dde）也要写`); }
        (p.parts || []).forEach((q, j) => { const v = `${w}(${'abcdefghij'[j]})`; if (!q.q || !q.en || !q.s?.length || !q.a || !(q.pts > 0)) errs.push(`${v} 缺 q / en / s / a / pts`); sum += q.pts || 0; [q.q, q.en, q.a, ...(q.s || [])].forEach(x => tex(v, x)); if (/[\u4e00-\u9fff]/.test((q.en || '') + (p.den || '') + (p.te || ''))) errs.push(`${v} 英文题面里有中文`); if (hasDe) { tex(v, q.de); if (!q.de) errs.push(`${v} 这套卷子有德语，缺 de`); if (/[\u4e00-\u9fff]/.test((q.de || '') + (p.dde || '') + (p.tde || ''))) errs.push(`${v} 德语题面里有中文`); } });
      });
      if (sum !== m.pts) errs.push(`${M} 小题分数合计 ${sum}，和 pts ${m.pts} 不一致`); const miss = C.chapters.map((_, i) => i + 1).filter(n => !cov.has(n)); if (miss.length) warns.push(`${M} 没考到第 ${miss.join('、')} 章`); console.log(`  模拟考「${m.title}」${m.min} 分钟 ${m.pts} 分，${m.probs.length} 大题`);
    });
  }
  const ue = [...new Set(errs)], uw = [...new Set(warns)]; E += ue.length; WN += uw.length;
  console.log(`\n== ${id}：${list.length} 章 ${nSteps} 步，测验 ${nQ}，考题 ${nD}，术语 ${RCI.terms.length} ==  错误 ${ue.length}，警告 ${uw.length}`); ue.slice(0, 60).forEach(x => console.log('  ✗ ' + x)); uw.slice(0, 80).forEach(x => console.log('  ! ' + x));
}
console.log(`\n合计：错误 ${E}，警告 ${WN}`); process.exit(E ? 1 : 0);
