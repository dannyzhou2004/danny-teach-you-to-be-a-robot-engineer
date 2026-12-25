#!/usr/bin/env node
/* 批量截图：node tools/shot.mjs <课程id> <章号> <步号,逗号分隔(≤6)> <输出.png> [t=6] [lvl=phys|easy] [w=1440] [h=860] [cols=2] [k=0.62] [x=&skin=doc]
   跨课程拼图：第 3 个参数写成 课程.章.步,课程.章.步…（前两个随便填）。看"先猜"锁定时的画面：x=&lock=1
   用本机 Edge/Chrome 无头模式，把几步拼在一张图里。 */
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url'; import { slot } from './slot.mjs';
const [id, ch, steps, out, ...rest] = process.argv.slice(2), o = Object.fromEntries(rest.map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; })), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const n = steps.split(',').length, W = +(o.w || 1440), H = +(o.h || 860), k = +(o.k || .62), cols = Math.min(n, +(o.cols || 2)), rows = Math.ceil(n / cols), bin = [process.env.BROWSER_BIN, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => f && fs.existsSync(f));
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
await slot();
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(path.normalize(ROOT)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0, '127.0.0.1', () => {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'rci-shot-')), q = new URLSearchParams({ course: id, ch, steps, t: o.t || 6, lvl: o.lvl || 'phys', cols, w: W, h: H, k, x: o.x || '', ...(steps.includes('.') && { list: steps }) }), url = o.url ? `http://127.0.0.1:${srv.address().port}/${o.url}` : `http://127.0.0.1:${srv.address().port}/tools/sheet.html?${q}`, size = o.url ? `${W},${H}` : `${Math.round(cols * W * k + 8 * (cols + 1))},${Math.round(rows * H * k + 8 * (rows + 1))}`;
  const p = spawn(bin, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', '--no-first-run', '--user-data-dir=' + prof, '--window-size=' + size, '--virtual-time-budget=' + (o.budget || 7000), '--screenshot=' + path.resolve(out), url], { stdio: 'ignore' });
  try { os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { }   // 让位给用户正在用的程序
  const to = setTimeout(() => p.kill(), 55000); p.on('exit', () => { clearTimeout(to); srv.close(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true }); } catch { } console.log(fs.existsSync(out) ? '已保存 ' + path.resolve(out) : '截图失败'); process.exit(0); }, 300); });
});
