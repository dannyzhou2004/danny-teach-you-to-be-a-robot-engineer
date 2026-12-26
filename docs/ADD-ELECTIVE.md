# 怎样做一门选修课

清单在 [ELECTIVES.md](ELECTIVES.md)，共 181 门，首页全部显示为灰色。需要哪门再做哪门。

1. **选课**：记下编号，例如 `IN2346`。清单外的课先在 `assets/js/catalog.js` 的 `electives` 里加一行，`G` 计算、`H` 机械、`I` 系统与控制、`J` 跨专业。
2. **生成文件**：`node tools/new-course.mjs in2346`。得到 `courses/in2346/` 下的 `index.html`、`course.js`、`gloss.js`、`ch01.js`，已有文件不会被覆盖。同时会放一个 `.gitignore`，它是**草稿标记**：在它删掉之前，git 不收这门课，`prepublish` 也不查，所以写到一半不影响发布。
3. **先抄课标**：把官方模块描述的内容条目逐条写进 `course.js` 的 `syllabus`，再排章节。
4. **写内容**：照 [AUTHORING.md](AUTHORING.md)，样板是 `courses/in2067/ch01.js`。
5. **检查**：`node tools/validate.mjs in2346`，错误清零；`node tools/audit.mjs in2346 --list` 看题目能不能靠猜答对；`node tools/shot.mjs in2346 1 1,2,3,4 out.png` 看画面。
6. **上线**：删掉 `courses/in2346/.gitignore`，再在 `catalog.js` 末尾的 `open` 里加一行，卡片就从灰色变成彩色、可以点进去：

   ```js
   window.CATALOG.open = {
     in2346: { color: '#2f7d5b', sem: 'WS', exam: '笔试 90 分钟', lang: '英', art: 'net', d: '一两句讲这门课教机器人什么', li: ['三条', '看点', '各一句'] }
   };
   ```

   首页会出现它的大卡片，课标对照、今日复习会自动认到它。`art` 的图标在 `home.js` 的 `ART` 里挑或加。它在知识地图上补哪个零件，见 [MAP.md](MAP.md) 的"怎么改"。最后跑 `node tools/curriculum.mjs` 更新文档。

课程之间互不依赖。从 `open` 里删掉那一行，卡片就变回灰色，课程文件不受影响。
