#!/usr/bin/env node
/* 新课脚手架：node tools/new-course.mjs <课程id>
   从 assets/js/catalog.js 读课程信息，生成 courses/<id>/{index.html,course.js,gloss.js,ch01.js}。不会覆盖已有文件，也不改 catalog.js。 */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), id = (process.argv[2] || '').toLowerCase(), g = {}; g.window = g;
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'assets/js/catalog.js'), 'utf8'), g);
const c = g.CATALOG.courses.find(x => x.id === id);
if (!c) { console.error(`catalog.js 里没有课程 "${id}"。先在 electives 清单里加一行，再运行。已有的 id：\n` + g.CATALOG.courses.map(x => x.id).join(' ')); process.exit(1); }
const dir = path.join(ROOT, 'courses', id), J = JSON.stringify; fs.mkdirSync(dir, { recursive: true });
const put = (f, s) => { const p = path.join(dir, f); if (fs.existsSync(p)) return console.log('已存在，跳过 ' + f); fs.writeFileSync(p, s); console.log('已生成 ' + f); };
put('.gitignore', '*\n');   // 草稿标记：写完审过再删，删之前 git 不收、prepublish 不查
put('index.html', fs.readFileSync(path.join(ROOT, 'courses/_template/index.html'), 'utf8'));
put('course.js', `RCI.course({
  id: ${J(id)}, code: ${J(c.code)}, title: ${J(c.t)}, en: ${J(c.en)}, color: ${J(c.color || '#1f5fe0')}, version: 1,
  intro: '一句话说清这门课教什么。',
  exam: '考试形式（照官方模块描述写）',
  source: { name: 'TUMonline 模块描述 ${c.code}', url: 'https://campus.tum.de/' },
  chapters: [
    { title: '第一章标题', en: 'Chapter title' }
  ],
  // 官方条目逐条列，一条都不能漏；ch 是讲它的章号
  syllabus: [
    { off: 'Official item', zh: '中文', ch: [1] }
  ],
  beyond: '超出官方条目的内容，以及为什么要讲。'
});
`);
put('gloss.js', `RCI.gloss([
  { k: ['示例术语'], t: '示例术语', en: 'example term', de: 'Beispielbegriff', d: '一两句话解释。' }
]);
`);
put('ch01.js', `/* ${c.code} 第 1 章 */
(function () {
  const { seg, fmt } = LA;
  RCI.chapter(1, {
    title: '第一章标题', en: 'Chapter title',
    intro: { need: '需要先知道什么', goals: ['学完能……', '学完能……', '学完能……'] },
    steps: [
      {
        sec: 'A 小节', title: '第一步标题', q: '这一步要回答的问题？',
        body: '准确的说法，公式写成 \\\\(y=kx\\\\)。', bodyS: '用一个生活比喻把直觉讲透。',
        one: '一句话结论。', next: '留给下一步的问题？',
        scene: '2d', view: { x: [-1, 5], y: [-1, 4] },
        knobs: [{ k: 'a', label: '斜率 k', min: -1, max: 1, step: .1, val: .5 }],
        draw(g, s, t) { g.grid(1); g.axes({ xl: 'x', yl: 'y' }); g.plot(x => s.a * x, 0, 4 * seg(t, 0, 1.5) + .01, { c: 'blue', w: 3 }); },
        info: s => '现在 k = ' + fmt(s.a, 1)
      }
    ],
    quiz: [], drills: [], summary: []
  });
})();
`);
console.log(`\n下一步：\n  1. 照 docs/AUTHORING.md 写内容\n  2. node tools/validate.mjs ${id}\n  3. 写完审过，删掉 courses/${id}/.gitignore（草稿标记），再在 assets/js/catalog.js 末尾的 open 里加一行：${id}: { color: '#2f7d5b' }，首页就从灰色变成彩色`);
