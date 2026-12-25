/* 全机排队：同时开的无头浏览器不超过 核数/4 个（至少 2，环境变量 COURSE_SLOTS 可改）。
   几个会话一起截图、走查时，不排队会把 CPU 占满，大家都变慢，还会截出黑图、误报超时。
   用法：await slot()。占住一个只在本机可见的端口当位子；进程结束或被杀，系统立刻收回，不会留下死锁。 */
import net from 'node:net'; import os from 'node:os';
const N = +process.env.COURSE_SLOTS || Math.max(2, Math.floor(os.cpus().length / 4)), BASE = +process.env.COURSE_SLOT_PORT || 47310;
const take = port => new Promise(ok => { const s = net.createServer(c => c.destroy()); s.once('error', () => ok(false)); s.listen({ port, host: '127.0.0.1', exclusive: true }, () => { s.unref(); ok(true); }); });
export async function slot() {
  for (let i = 0; ; i++) {
    for (let k = 0; k < N; k++) if (await take(BASE + k)) return;
    if (i === 6) console.error('别的截图或走查在跑，排队中…');
    await new Promise(r => setTimeout(r, 400 + Math.random() * 300));
  }
}
