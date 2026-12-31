# danny-teach-you-to-be-a-robot-engineer

> 把公式动起来看。

![首页：一台可以转动、放大、点进去的立体机器人，学到哪里哪里就亮](docs/preview.jpg)

给慕尼黑工业大学（TUM）硕士 **Robotics, Cognition, Intelligence（RCI）** 新生的中文可视化教程。按官方课标讲完全部必修课，另有六门选修课：卡片点击、一步一问、2D / 3D 画面随手拖。是 [danny-teach-you-to-be-an-engineer](https://github.com/dannyzhou2004/danny-teach-you-to-be-an-engineer) 的机器人篇。

学生自制，与 TUM 没有隶属关系，也未经其审核。考试形式、日期和内容以官方公告为准。

在线看：<https://dannyzhou2004.github.io/danny-teach-you-to-be-a-robot-engineer/>

## 52 秒看懂

[![宣传片预览：拖动滑块让机械臂端平一杯水，再转一转首页的立体机器人](docs/promo.gif)](https://dannyzhou2004.github.io/danny-teach-you-to-be-a-robot-engineer/docs/promo.mp4)

点上面的动图看完整宣传片（有声音，约 4 MB）。旁白是 AI 合成的声音。片中说的 10 门课、130 章是 2026 年 12 月底的数，之后又加了三门选修课。

## 打开

双击 `index.html` 就能用，不用联网、不用安装。放到 GitHub Pages 也可以，`.github/workflows/pages.yml` 已写好。

电脑上首页第一屏是一台立体机器人「造一台机器人」：每学一章，它就多会一样本事，对应的部位会亮起来。拖动旋转，点部位进去看那一区的课，再点一章开始学；左上角的黄色按钮退回来。打不开立体画面的电脑会自动换成平面图。手机上直接列课程。

## 课程

| 编号 | 课程 | 学分 | 学期 | 文件夹 |
|---|---|---|---|---|
| IN2406 | 人工智能基础 | 6 | 冬 | `courses/in2406` |
| IN2064 | 机器学习 | 8 | 冬 | `courses/in2064` |
| IN2067 | 机器人学（与 ED160028 二选一） | 6 | 冬 | `courses/in2067` |
| ED160028 | 机器人动力学（与 IN2067 二选一） | 6 | 夏 | `courses/ed160028` |
| IN2228 | 计算机视觉 II：三维视觉（多视图几何） | 8 | 夏 | `courses/in2228` |
| IN2107 | 硕士研讨课 | 5 | 冬 / 夏 | `courses/in2107` |
| IN2106 | 硕士实践课 | 10 | 冬 / 夏 | `courses/in2106` |
| IN2346 | 深度学习入门（选修） | 6 | 冬 / 夏 | `courses/in2346` |
| IN2138 | 机器人运动规划（选修） | 5 | 夏 | `courses/in2138` |
| EI70140 | 最优控制与决策（选修） | 5 | 冬 / 夏 | `courses/ei70140` |
| IN2375 | 计算机视觉 III：检测、分割与跟踪（选修） | 6 | 冬 | `courses/in2375` |
| IN2068 | 基于传感器的机器人操作与行走（选修） | 3 | 夏 | `courses/in2068` |
| IN2361 | 自然语言处理（选修） | 6 | 冬 | `courses/in2361` |

官方每一条讲在哪一章：[docs/CURRICULUM.md](docs/CURRICULUM.md)。选修课清单共 181 门，做好了上面六门，其余在首页显示为灰色，内容还没写：清单见 [docs/ELECTIVES.md](docs/ELECTIVES.md)，做一门的步骤见 [docs/ADD-ELECTIVE.md](docs/ADD-ELECTIVE.md)。

## 怎么学

电脑上每一步分几幕，一刻只讲一件事：**起因**（为什么要学）→ **选择**（先猜，部分步骤有）→ **后果**（画面当场动给你看）→ **讲解**（动手调，一句话结论）。一章走完，会给你一张「走过的路」。手机上同样的内容排在一张卡片里。

- **软核 / 硬核**：先用软核看懂直觉，再切硬核看公式和推导。
- **小测验、考题演练**：凭记忆做，做完马上看解析。考题能切成英文题面。
- **考前页**：整门课的公式表可以打印；十一门笔试课各有一套自编模拟考，计时、中英文题面（EI70140 另有德文），做完自己打分，告诉你先补哪几章。
- **搜索**：按 `/`，输入中文、英文或德文，直接跳到讲它的那一步。
- **今日复习**：答过的题隔 1、3、7、16、35、80 天回来，各门课混着出。
- 键盘 `←` `→` 翻页，`1` `2` `3` 选答案，空格暂停。默认深色，「更多」里能换浅色。进度只存在本机浏览器；换电脑、换手机时，用首页的「存档」带走，读取时两边进度会合并。

这样设计的依据和局限：[docs/LEARNING-SCIENCE.md](docs/LEARNING-SCIENCE.md)。

## 源码和工具

欢迎提 issue 和 PR，新版本由作者发布，见 [CONTRIBUTING.md](CONTRIBUTING.md)。

```
index.html  review.html  exam.html   首页、今日复习、考前页
paths.html                           如果你想往这个方向：选修怎么排，边改边核对学分
courses/<id>/                每门课：course.js 目录与课标、gloss.js 术语、chNN.js 章节
assets/js/catalog.js         全站课程目录
assets/js/{app,g2,g3,la,tex} 播放器、2D 画布、3D 画布、线性代数、公式
assets/js/{map,map-data,robot3d} 首页地图：交互、数据、立体机器人
tools/                       校验、截图、课标表、新课脚手架（只用 Node，无依赖）
docs/MAP.md                  首页知识地图：决定和改法
docs/AUTHORING.md            编写规范
```

```bash
node tools/validate.mjs            # 全部课程：字段、公式、答案下标、每一步能否画出来
node tools/validate.mjs in2067 3   # 只查一章
node tools/audit.mjs in2067 --list # 教学质量：能不能靠猜、没解释的缩写、先猜时可能露答案
node tools/walk.mjs in2067 1 2     # 真浏览器点一遍（要 Edge 或 Chrome）
node tools/feedback.mjs 记录文件夹  # 汇总学生的存档文件
node tools/curriculum.mjs          # 重新生成课标对照和选修清单
node tools/search-index.mjs        # 重新生成搜索索引（改了标题、结论、术语以后）
node tools/prepublish.mjs          # 发布前检查，全部通过才发
```

## 许可

© 2026 [dannyzhou2004](https://github.com/dannyzhou2004)。本项目按 [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hans) 发布，全文见 [LICENSE](LICENSE)。简单说：

- **可以**：自己学、课堂上用、把原版转给别人，但要署名并附上许可链接。
- **不可以**：用于商业目的；发布修改版，翻译和改编也算。自己私下改着学没关系。
- **贡献**：可以为提 PR 而 fork 和修改，规则见 [CONTRIBUTING.md](CONTRIBUTING.md)。采用的贡献会在 [CONTRIBUTORS.md](CONTRIBUTORS.md) 署名。

以许可证全文为准。three.js、字体等第三方组件按各自的许可，见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。
