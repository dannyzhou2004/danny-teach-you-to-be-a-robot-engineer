#!/usr/bin/env node
/* 发布前检查：node tools/prepublish.mjs [--fast]
   全部课程校验 + 断链 + 本机路径、邮箱、密钥、学习记录有没有混进来。--fast 跳过课程校验。
   全部通过才退出 0。真浏览器走查太慢，不在这里，需要时用 walk.mjs。 */
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import vm from 'node:vm'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), bad = [], files = [], drafts = [], say = (ok, t) => console.log((ok ? '✓ ' : '✗ ') + t);
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (['.git', 'node_modules', '.claude'].includes(e.name)) continue; const f = path.join(d, e.name); if (e.isDirectory() && fs.existsSync(path.join(f, '.gitignore'))) { drafts.push(e.name); continue; } e.isDirectory() ? walk(f) : files.push(f); } })(ROOT);
const rel = f => path.relative(ROOT, f).replaceAll('\\', '/'), step = (t, l) => { say(!l.length, t + (l.length ? `：${l.length} 处` : '')); l.slice(0, 12).forEach(x => console.log('    ' + x)); bad.push(...l); };
/* 还没写完的课：文件夹里有一个写着 * 的 .gitignore，git 不收它，这里也不查；写完审过，删掉那个文件再上线 */
if (drafts.length) console.log('· 草稿，不发布：' + drafts.join(' '));
step('草稿没有提前上线', (s => drafts.filter(d => new RegExp(`^\\s*${d}\\s*:`, 'm').test(s)).map(d => `catalog.js 的 open 里有 ${d}，但 courses/${d}/.gitignore 还在`))(fs.readFileSync(path.join(ROOT, 'assets/js/catalog.js'), 'utf8').split('window.CATALOG.open')[1] || ''));
const text = files.filter(f => /\.(html|js|mjs|css|md|json|yml|txt|svg)$/.test(f) && !/[\\/]vendor[\\/]/.test(f) && !f.endsWith('prepublish.mjs')), RULE = [['本机路径', /[A-Za-z]:[\\/]+(?:Users|ClaudeWorkspace)[\\/]|\/(?:Users|home)\/[a-z0-9_-]+\/|scratchpad/i], ['邮箱', /[\w.+-]+@[\w-]+\.(?:de|com|org|net|edu)\b/i], ['密钥', /gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|sk-[A-Za-z0-9-]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY/], ['学习记录', /"app"\s*:\s*"(?:visual-course|rci-course)"/]];
for (const [n, r] of RULE) step(`没有混进${n}`, text.flatMap(f => { const L = fs.readFileSync(f, 'utf8').split('\n'), i = L.findIndex(l => r.test(l)); return i < 0 ? [] : [`${rel(f)}:${i + 1}  ${(r.exec(L[i])[0]).slice(0, 50)}`]; }));
step('没有超过 10 MB 的文件', files.filter(f => fs.statSync(f).size > 1e7).map(rel));
if (fs.existsSync(path.join(ROOT, 'tools/map-check.mjs'))) step('知识地图和课程对得上', (await import('./map-check.mjs')).mapCheck().bad);
if (fs.existsSync(path.join(ROOT, 'tools/save-check.mjs'))) step('存档的合并和清洗都对', (await import('./save-check.mjs')).saveCheck());
if (fs.existsSync(path.join(ROOT, 'tools/paths-check.mjs'))) step('六个方向的走法都合规章', (await import('./paths-check.mjs')).pathsCheck().bad);
if (fs.existsSync(path.join(ROOT, 'tools/search-index.mjs'))) step('搜索索引是最新的', (await import('./search-index.mjs')).fresh() ? [] : ['跑一次 node tools/search-index.mjs']);
step('必要文件都在', ['index.html', 'review.html', 'exam.html', 'paths.html', 'README.md', 'THIRD-PARTY-NOTICES.md', '.nojekyll', '.github/workflows/pages.yml'].filter(f => !fs.existsSync(path.join(ROOT, f))));
step('网页里没有断链，也没有引用网上的脚本', files.filter(f => f.endsWith('.html') && !/_template|[\\/]tools[\\/]/.test(f)).flatMap(f => [...fs.readFileSync(f, 'utf8').matchAll(/<(script|link|img|a)\b[^>]*?\b(?:src|href)="([^"#?]*)[^"]*"/g)].flatMap(([, tag, u]) => !u || /^(mailto|data):/.test(u) ? [] : /^(https?:)?\/\//.test(u) ? tag === 'a' ? [] : [`${rel(f)} 引用了 ${u}`] : fs.existsSync(path.join(path.dirname(f), decodeURIComponent(u))) ? [] : [`${rel(f)} → ${u}`])));
const ids = fs.readdirSync(path.join(ROOT, 'courses')).filter(d => d[0] !== '_' && !drafts.includes(d) && fs.existsSync(path.join(ROOT, 'courses', d, 'course.js')));
step('模板里的占位文字都换掉了', files.filter(f => /^(assets\/js\/catalog|courses\/(?!_)[^/]+\/(course|gloss|mock|ch\d+))\.js$/.test(rel(f))).flatMap(f => fs.readFileSync(f, 'utf8').split('\n').flatMap((l, i) => { const m = /^\s*\/\//.test(l) ? null : /一句话说清教什么|亮点一|写给谁、学完能做什么|示例术语/.exec(l); return m ? [`${rel(f)}:${i + 1}  ${m[0]}`] : []; })));
/* 课标：每条都有章节，章节都在 */
step('官方条目都有章节覆盖', ids.flatMap(id => { let c; const g = { RCI: { course: x => { c = x; }, chapter() { }, gloss() { } }, R: String.raw, Math, console }; g.window = g; vm.createContext(g); vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/js/la.js'), 'utf8'), g); vm.runInContext(fs.readFileSync(path.join(ROOT, 'courses', id, 'course.js'), 'utf8'), g); return [...(c.syllabus || []).filter(x => !x.ch?.length || x.ch.some(n => n < 1 || n > c.chapters.length)).map(x => `${id}：${x.off}`), ...c.chapters.flatMap((_, n) => fs.existsSync(path.join(ROOT, 'courses', id, `ch${String(n + 1).padStart(2, '0')}.js`)) ? [] : [`${id} 缺第 ${n + 1} 章`])]; }));
/* 逐章校验：按 3 章一份拆开并行，免得最长的一门拖在最后 */
if (!process.argv.includes('--fast')) {
  const q = ids.flatMap(id => { const n = fs.readdirSync(path.join(ROOT, 'courses', id)).filter(f => /^ch\d+\.js$/.test(f)).map(f => +f.slice(2, 4)).sort((a, b) => a - b), o = []; for (let i = 0; i < n.length; i += 3) o.push([id, n.slice(i, i + 3)]); return o; }), R = Object.fromEntries(ids.map(id => [id, { n: 0, e: 0, w: 0, l: [] }]));
  await Promise.all(Array.from({ length: Math.max(2, Math.min(8, os.cpus().length - 2)) }, async () => { while (q.length) { const [id, c] = q.shift(); await new Promise(ok => { const p = spawn(process.execPath, [path.join(ROOT, 'tools/validate.mjs'), id, ...c.map(String)], { cwd: ROOT }); let o = ''; p.stdout.on('data', d => o += d); p.on('close', code => { const m = /合计：错误 (\d+)，警告 (\d+)/.exec(o), r = R[id]; if (!m || code !== 0) { r.e += m ? +m[1] || 1 : 1; r.l.push(m ? `第 ${c.join('、')} 章：\n` + o.split('\n').filter(x => x.trim() && !/^(==|合计)/.test(x)).slice(0, 6).join('\n') : `第 ${c.join('、')} 章：校验没跑完`); } else r.w += +m[2]; r.n += c.length; ok(); }); }); } }));
  for (const id of ids) { const r = R[id]; say(!r.e, `校验 ${id}：${r.n} 章，错误 ${r.e}，警告 ${r.w}`); r.l.forEach(x => console.log('    ' + x)); if (r.e) bad.push(id); }
}
console.log(bad.length ? `\n不能发布：${bad.length} 处要处理` : '\n可以发布'); process.exit(bad.length ? 1 : 0);
