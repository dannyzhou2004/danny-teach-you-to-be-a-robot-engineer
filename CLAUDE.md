# 课程项目规范

给慕尼黑工业大学机器人硕士（RCI）新生的中文可视化互动教程。7 门必修课 87 章、6 门选修课 84 章（IN2346、IN2138、EI70140、IN2375、IN2068、IN2361）已写完；其余选修课只列清单。纯静态网页，没有构建步骤，没有要安装的依赖，双击 `index.html` 就能用。

## 先读哪份

| 要做什么 | 读 |
|---|---|
| 写或改章节 | `docs/AUTHORING.md`，再完整读样板章 `courses/in2067/ch01.js` |
| 新开一门选修课 | `docs/ADD-ELECTIVE.md`，清单在 `docs/ELECTIVES.md` |
| 改首页的知识地图 | `docs/MAP.md`，内容在 `assets/js/map-data.js` |
| 改「如果你想往这个方向」 | `assets/js/paths-data.js` 开头的说明；开课学期等官方数据在 `elective-facts.js` |
| 查官方要求和章节的对应 | `docs/CURRICULUM.md`（自动生成，不手改） |
| 想知道为什么这样设计 | `docs/LEARNING-SCIENCE.md` |

## 不能破坏的约定

- **离线可用。** 不引用网上的脚本、字体、图片，不用 ES 模块（双击打开时会被浏览器拦住）。
- **路径全用相对的。** 整个文件夹搬到哪里、挂在哪个网址下都要能打开。
- **课程编号和题目顺序是学生进度的钥匙。** 浏览器里存的记录按 `课程/章/题号` 对应，改编号、调换或插入题目，老学生的记录就会对错。只能在末尾加题；改题面和选项文字可以，正确答案的下标 `a` 不动。
- **存储前缀** 由 `<html data-site="…">` 决定，默认 `rci`，不要改。新加要存的东西，在 `assets/js/save.js` 的 `RULE` 里登记，不然学生换机器会丢。
- **引擎和课程分开。** 课程只写 `courses/<id>/`；`assets/`、`tools/`、`docs/` 影响所有课，改完要全部重查。
- **课标一条不漏。** `course.js` 的 `syllabus` 用官方原文短语，每条都要有章节覆盖。
- **原创。** 不抄教材、讲义和往年题；自编题不能说成真题。首页保留"学生自制，与 TUM 没有隶属关系"。

- **不说"选课建议"。** 用"如果你想往这个方向"的说法，摆出一种走法，由学生自己定。开课学期、语言、先修只写官方页上查到的，并注明日期。

## 内容的底线

- 正确性第一：数字自己重算，能真跑的真跑，拿不准的不写。
- 学生不能靠猜答对：选项一样长、一样具体，解析里不提选项位置。
- 先猜的步骤，在 `s.locked` 为真时，画面、标签和标题都不能露答案。
- 零基础能看懂：术语第一次出现就解释，缩写写全称或登记进 `gloss.js`。

## 检查（都在本文件夹里运行）

```
node tools/validate.mjs in2067 3          会不会坏：格式、公式、每一步能否画出来
node tools/audit.mjs in2067 --list        教得好不好：能不能靠猜、没解释的缩写、可能露答案
node tools/walk.mjs in2067 1 2 3 4 par=2  真浏览器点一遍（要 Edge 或 Chrome）
node tools/shot.mjs in2067 3 1,2,3 out.png           截图
node tools/shot.mjs x 1 in2067.3.1,in2067.4.5 out.png "x=&lock=1"   看先猜时露没露答案
node tools/dump.mjs in2067 3 num          导出文字，核对数字用
node tools/feedback.mjs 放记录的文件夹    汇总学生导出的学习记录
node tools/save-check.mjs                 改了存档或要存的东西后跑
node tools/paths-check.mjs list             改了方向、选修数据或目录后跑：每张表都要合规章
node tools/search-index.mjs               改了标题、结论或术语后重新生成搜索索引
node tools/curriculum.mjs                 改了课标或目录后重新生成对照表
```

**改一章算做完：** `validate` 0 错误，`walk` 0 问题，改过的数字重算过，改过的画面看过截图。
**改引擎算做完：** 13 门课全部重新 `validate` 和 `walk`。整门课一起跑较慢，按课分开并行。

## 协作

- 一门课同一时间只有一个人（或一个会话）在写。
- 发布由作者安排，发布前跑 `node tools/prepublish.mjs`，不通过就不发。许可证是 CC BY-NC-ND 4.0（作者选定，不要改），贡献规则见 `CONTRIBUTING.md`；采用了别人的贡献，要记进 `CONTRIBUTORS.md`。第三方组件见 `THIRD-PARTY-NOTICES.md`。
- 学生的学习记录是私人数据，只在本机汇总，不放进仓库。
