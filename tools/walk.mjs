#!/usr/bin/env node
/* 浏览器走查：node tools/walk.mjs <课程id> [章号…] [par=4]     不带章号 = 整门课
   用本机 Edge / Chrome 无头模式真的点一遍：猜题、滑块两端、按钮、拖圆点、重播、小测验。validate 查不到的运行时问题在这里现形。 */
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url'; import { slot } from './slot.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), av = process.argv.slice(2), par = +(av.find(a => a.startsWith('par=')) || 'par=4').slice(4), [id, ...chs] = av.filter(a => !a.includes('=')).flatMap(a => a.split(',')).filter(Boolean);
if (!id) { console.error('用法：node tools/walk.mjs <课程id> [章号…] [par=4]'); process.exit(1); }
const all = fs.readdirSync(path.join(ROOT, 'courses', id)).map(f => /^ch(\d+)\.js$/.exec(f)?.[1]).filter(Boolean).map(Number).sort((a, b) => a - b), list = (chs.length ? chs.map(Number) : all).map(n => `${id}.${n}`);
const bin = [process.env.BROWSER_BIN, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(f => f && fs.existsSync(f)); if (!bin) { console.error('没找到 Edge / Chrome，可用环境变量 BROWSER_BIN 指定'); process.exit(1); }
const MT = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }; let proc, prof, timer;
const end = code => { clearTimeout(timer); proc?.kill(); srv.close(); setTimeout(() => { try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5 }); } catch { } process.exit(code); }, 500); };
await slot();
const srv = http.createServer((q, r) => {
  if (q.method === 'POST' && q.url === '/__done') { let b = ''; q.on('data', c => { b += c; }).on('end', () => { r.end(); report(JSON.parse(b)); }); return; }
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(path.normalize(ROOT)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MT[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
}).listen(0, '127.0.0.1', () => {
  prof = fs.mkdtempSync(path.join(os.tmpdir(), 'walk-')); proc = spawn(bin, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-first-run', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--user-data-dir=' + prof, '--window-size=1280,860', '--remote-debugging-port=0', `http://127.0.0.1:${srv.address().port}/tools/walk.html?par=${par}&list=${list.join(',')}`], { stdio: 'ignore' });
  try { os.setPriority(proc.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { }   // 让位给用户正在用的程序
  timer = setTimeout(() => { console.error('✗ 走查超时，没有拿到结果。分批跑（每批 4–8 章）再试'); end(1); }, 30000 + 40000 * list.length);
});
function report(R) {
  R.sort((a, b) => a.ch - b.ch); const sum = k => R.reduce((x, r) => x + r[k], 0), bad = R.filter(r => r.errs.length); R.forEach(r => { r.errs.slice(0, 12).forEach(e => console.log(`  ✗ ${r.id} 第${r.ch}章 ${e}`)); r.noHandle.forEach(t => console.log(`  ! ${r.id} 第${r.ch}章 ${t} 写着"可以拖"，但没找到能拖的点`)); });
  console.log(`== ${id}：走完 ${R.length} 章 ${sum('steps')} 步，猜题 ${sum('guesses')}，旋钮 ${sum('knobs')}，拖动 ${sum('drags')}；有问题的章 ${bad.length} ==`); end(bad.length ? 1 : 0);
}
