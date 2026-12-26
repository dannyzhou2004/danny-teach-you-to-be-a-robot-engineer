#!/usr/bin/env node
/* 生成搜索索引：node tools/search-index.mjs    改了课程的标题、结论或术语以后重跑；--check 只看是不是最新的
   输出 assets/js/search-index.js：每一步的标题、问题、结论，加上每个术语（中 / 英 / 德）第一次出现在哪一步。 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), OUT = 'assets/js/search-index.js', read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
/* 公式只留下能搜的字母和数字；短的保留，长的去掉 */
const SYM = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ', eta: 'η', theta: 'θ', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν', xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', phi: 'φ', varphi: 'φ', chi: 'χ', psi: 'ψ', omega: 'ω', Delta: 'Δ', Sigma: 'Σ', Pi: 'Π', Omega: 'Ω', Lambda: 'Λ', Phi: 'Φ', top: 'ᵀ', times: '×', cdot: '·', le: '≤', leq: '≤', ge: '≥', geq: '≥', ne: '≠', neq: '≠', approx: '≈', sim: '~', to: '→', infty: '∞', circ: '°', pm: '±', in: '∈', sum: 'Σ', partial: '∂', nabla: '∇', ell: 'ℓ', quad: ' ', mid: '|', propto: '∝' };
const plain = s => String(s ?? '').replace(/\\[\[(]([\s\S]*?)\\[\])]/g, (_, m) => { const t = m.replace(/\\(?:mathbf|boldsymbol|mathrm|text|dot|hat|bar|vec|mathcal|left|right)\b/g, '').replace(/\\([A-Za-z]+)\s*/g, (_, w) => SYM[w] || ' ' + w + ' ').replace(/[{}^_\\&]/g, '').replace(/\s+/g, ' ').trim(); return t.length <= 24 ? t : '…'; }).replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&amp;/g, '&').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();
export function build() {
  const g0 = { window: {} }; vm.createContext(g0); vm.runInContext(read('assets/js/catalog.js'), g0); const ids = g0.window.CATALOG.courses.filter(c => c.status === 'ready').map(c => c.id).filter(id => fs.existsSync(path.join(ROOT, 'courses', id, 'course.js'))), courses = {}, steps = [], terms = [];
  for (const id of ids) {
    const D = { ch: {}, t: [] }, g = { console, Math, setTimeout, performance, R: String.raw, TEX: { html: s => s, errors: [] }, G2: {}, G3: {}, document: { createElement: () => ({ style: {} }) } };
    g.RCI = { course: c => { D.c = c; }, gloss: a => D.t.push(...a), chapter: (n, c) => { D.ch[n] = c; }, mock() { } }; g.window = g; g.self = g; vm.createContext(g); const run = f => vm.runInContext(read(f), g, { filename: f });
    run('assets/js/la.js'); run(`courses/${id}/course.js`); run(`courses/${id}/gloss.js`); D.c.chapters.forEach((_, i) => run(`courses/${id}/ch${String(i + 1).padStart(2, '0')}.js`));
    courses[id] = { code: D.c.code, t: D.c.title, color: D.c.color, ch: D.c.chapters.map(c => c.title) };
    const all = Object.entries(D.ch).flatMap(([n, c]) => c.steps.map((s, i) => ({ n: +n, i, s, raw: [s.title, s.q, s.body, s.bodyS, s.one, s.hard].map(plain).join(' ') })));
    all.forEach(x => steps.push([id, x.n, x.i + 1, plain(x.s.title), plain(x.s.one), plain(x.s.q)]));
    D.t.forEach(t => { const k = (t.k || [t.t]).map(plain), hit = k.map(q => all.find(x => plain(x.s.title).includes(q))).find(Boolean) || all.find(x => k.some(q => x.raw.includes(q))); terms.push([id, hit ? hit.n : 0, hit ? hit.i + 1 : 0, plain(t.t), [t.en, t.de].filter(Boolean).join(' · '), k.filter(q => q !== plain(t.t)).join(' '), plain(t.d)]); });
  }
  return `/* 由 tools/search-index.mjs 生成，不要手改 */\nwindow.RCI_INDEX = ${JSON.stringify({ courses, steps, terms }).replace(/\],\[/g, '],\n[')};\n`;
}
export const fresh = () => fs.existsSync(path.join(ROOT, OUT)) && read(OUT).replace(/\r\n/g, '\n') === build();
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--check')) { const ok = fresh(); console.log(ok ? '搜索索引是最新的' : '搜索索引过期了，跑一次 node tools/search-index.mjs'); process.exit(ok ? 0 : 1); }
  const s = build(); fs.writeFileSync(path.join(ROOT, OUT), s); console.log(`${OUT}：${(s.length / 1024).toFixed(0)} 千字符`);
}
