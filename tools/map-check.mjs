#!/usr/bin/env node
/* 核对知识地图：node tools/map-check.mjs [links]     加 links 把跨课连线列成表，给作者过目
   查：站数和课程章数一致、每站有一句话、每章只出现在一个区、连线两端存在且不重复、缺的零件在选修清单里。 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export function mapCheck() {
  const w = { D: {} }; w.window = w; w.R = String.raw; w.RCI = { course: c => { w.D[c.id] = c; } }; vm.createContext(w);
  const run = f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), w); run('assets/js/la.js'); run('assets/js/catalog.js'); run('assets/js/map-data.js');
  const M = w.ROBOT_MAP, K = w.CATALOG, bad = [], n = id => M.stops[id]?.length || 0, ok = s => { const [c, k] = s.split('-'); return +k >= 1 && +k <= n(c); };
  for (const c of K.courses.filter(c => 'ABCDE'.includes(c.area) && c.status === 'ready')) { run(`courses/${c.id}/course.js`); if (n(c.id) !== w.D[c.id].chapters.length) bad.push(`${c.id}：地图 ${n(c.id)} 站，课程 ${w.D[c.id].chapters.length} 章`); }
  const seen = {}; for (const [z, x] of Object.entries(M.zones)) for (const [c, a, b] of x.lines) for (let i = a; i <= b; i++) { const s = `${c}-${i}`; if (!ok(s)) bad.push(`${z} 区没有这一站：${s}`); if (seen[s]) bad.push(`${s} 放了两个区`); seen[s] = z; }
  for (const c in M.stops) M.stops[c].forEach(([nav, plain], i) => { if (!seen[`${c}-${i + 1}`]) bad.push(`${c}-${i + 1} 没有放进任何区`); if (!nav || !plain) bad.push(`${c}-${i + 1} 缺短名或说明`); });
  const L = new Set(); for (const [a, b, why] of M.links) { if (!ok(a) || !ok(b)) bad.push(`连线指向不存在的站：${a} → ${b}`); if (!why) bad.push(`连线没写理由：${a} → ${b}`); if (L.has(a + b)) bad.push(`连线重复：${a} → ${b}`); L.add(a + b); }
  for (const x of Object.values(M.missing)) if (!K.courses.some(c => c.code === x.code)) bad.push(`选修清单里没有 ${x.code}`);
  for (const c of K.courses.filter(c => 'GHI'.includes(c.area) && c.status === 'ready')) { run(`courses/${c.id}/course.js`); const e = M.extra[c.id]?.length || 0; if (e !== w.D[c.id].chapters.length) bad.push(`${c.id}：地图 extra ${e} 章，课程 ${w.D[c.id].chapters.length} 章`); if (!Object.values(M.missing).some(x => x.code === c.code)) bad.push(`${c.code} 已上线，地图上没有它补的零件`); }
  return { bad, M, D: w.D, stops: Object.keys(seen).length };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { bad, M, D, stops } = mapCheck(), t = s => { const [c, k] = s.split('-'); return `${D[c].code} 第 ${k} 章 ${D[c].chapters[k - 1].title}`; };
  if (process.argv[2] === 'links') M.links.forEach(([a, b, why], i) => console.log(`| ${i + 1} | ${t(a)} | ${t(b)} | ${why} |`));
  bad.forEach(x => console.log('✗ ' + x)); console.log(bad.length ? `${bad.length} 处不对` : `一致：${stops} 站，${M.links.length} 条连线`); process.exit(bad.length ? 1 : 0);
}
