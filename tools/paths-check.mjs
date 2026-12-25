#!/usr/bin/env node
/* 「如果你想往这个方向」的核对：node tools/paths-check.mjs     六个方向 × 冬夏入学 × A 区两种选法。
   冬季配 IN2067、夏季配 ED160028 是默认走法，一条规则都不能违反；另一种选法也不能违反。改了 paths-data.js、elective-facts.js 或 catalog.js 以后跑。 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export function pathsCheck() {
  const w = {}; w.window = w; vm.createContext(w); for (const f of ['catalog', 'elective-facts', 'map-data', 'paths-data', 'paths']) vm.runInContext(fs.readFileSync(path.join(ROOT, `assets/js/${f}.js`), 'utf8'), w, { filename: f });
  const { start, check, lang, sem, ARMS } = w.RCI.pathCore, K = w.CATALOG, D = w.PATHS, codes = new Set(K.courses.map(c => c.code)), bad = [], rows = [], used = new Set();
  for (const c of [...Object.keys(K.facts), ...Object.keys(D.why)]) if (!codes.has(c)) bad.push(`${c} 不在目录里`);
  for (const [c, f] of Object.entries(K.facts)) { if (!['W', 'S', 'WS', '?', ''].includes(f[0]) || !['E', 'D', 'DE', ''].includes(f[1]) || !Number.isInteger(f[2])) bad.push(`${c} 的学期、语言或页面编号写错了`); (f[3] || '').split(' ').filter(Boolean).forEach(p => { if (!codes.has(p)) bad.push(`${c} 的先修 ${p} 不在目录里`); }); }
  for (const d of D.dirs) {
    d.base.forEach(b => { const [c, n] = b.split('-'); if (!w.ROBOT_MAP.stops[c]?.[n - 1]) bad.push(`${d.t}：没有 ${b} 这一章`); });
    for (const st of ['W', 'S']) for (const arm of ARMS) {
      const n = `${d.t} · ${st === 'W' ? '冬' : '夏'}季入学 · ${arm}`, unknown = d.plan[st].flat().filter(c => !codes.has(c)); if (unknown.length) { bad.push(`${n}：目录里没有 ${unknown}`); continue; }
      const m = start(d.id, st, arm), r = check(m, st, false), all = m.flat(), dup = all.filter((c, i) => all.indexOf(c) !== i); r.bad.forEach(x => bad.push(`${n}：${x}`)); if (dup.length) bad.push(`${n}：重复了 ${dup}`);
      all.forEach(c => { used.add(c); if (!D.why[c]) bad.push(`${c} 没写它让机器人多会了什么`); if (lang(c) === 'D') bad.push(`${n}：${c} 只用德语上`); if (sem(c) === '?' || !sem(c)) bad.push(`${n}：${c} 不确定哪学期开`); });
      rows.push([n, r.per.join(' + ') + ' + 30 = ' + r.sum, `G${r.z.G} H${r.z.H} I${r.z.I} 合计 ${r.ghi}，J${r.z.J}`, r.tip.join('；')]);
    }
  }
  /* 规则本身也要会报错 */
  const m = start('hand', 'W', 'IN2067'), t = (f, re) => { const n = m.map(l => [...l]); f(n); if (!check(n, 'W', false).bad.some(x => re.test(x))) bad.push(`核对规则失灵：该报"${re.source}"没报`); };
  t(n => n[0].push('ED160028'), /正好选一门/); t(n => { n[1] = n[1].filter(c => c !== 'IN9006'); }, /J 区/); t(n => { n[2] = n[2].filter(c => c !== 'EI7210'); }, /41/); t(n => n[0].push('IN2138'), /只在夏季开/); t(n => { n[0] = n[0].filter(c => c !== 'IN2346').concat('IN2375'); n[1].push('IN2346'); }, /前面了/); t(n => { n[1] = n[1].filter(c => c !== 'IN2228'); }, /少了必修/);
  return { bad: [...new Set(bad)], rows, used: used.size };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const r = pathsCheck(); if (process.argv.includes('list')) r.rows.forEach(x => console.log(x.join('  |  '))); r.bad.forEach(x => console.log('✗ ' + x)); console.log(r.bad.length ? `${r.bad.length} 处不对` : `一致：${r.rows.length} 张表，用到 ${r.used} 门课`); process.exit(r.bad.length ? 1 : 0); }
