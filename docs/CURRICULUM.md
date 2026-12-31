# 课标对照

本文件由 `node tools/curriculum.mjs` 生成，不要手改。

依据：[FPSO RCI（2024-01-30 版）附件 1](https://www.tum.de/fileadmin/user_upload_87/gi32rab/Robotics_Cognition_Intelligence_MA_Neufassung_30012024.pdf)，适用于 2024 夏季学期起入学的学生；各课内容取自 TUMonline 模块描述。选课和考试以官方最新公告为准。

## 必修部分（43 学分 + 论文 30 学分）

| 区 | 编号 | 课程 | 学分 | SWS | 学期 | 考核 |
|---|---|---|---|---|---|---|
| A | IN2067 | 机器人学（Robotics），二选一 | 6 | 3+2 | 冬 | 笔试 90–150 分钟 |
| A | ED160028 | 机器人动力学（Roboterdynamik / Robot Dynamics），二选一 | 6 | 4 | 夏 | 笔试 90 分钟 |
| B | IN2228 | 计算机视觉 II：三维视觉（Computer Vision II: Multiple View Geometry (3D Computer Vision)） | 8 | 4+2 | 夏 | 笔试 120–180 分钟 |
| C | IN2406 | 人工智能基础（Fundamentals of Artificial Intelligence） | 6 | 3+2 | 冬 | 笔试 90–150 分钟 |
| C | IN2064 | 机器学习（Machine Learning） | 8 | 4+2 | 冬 | 笔试 120–180 分钟 |
| D | IN2107 | 硕士研讨课（Master-Seminar） | 5 | 2 | 冬 / 夏 | 论文 + 报告 |
| E | IN2106 | 硕士实践课（Master-Praktikum） | 10 | 6 | 冬 / 夏 | 项目作业 |
| F | IN2320 | 硕士论文（Master’s Thesis） | 30 | – | 冬 / 夏 | 论文 |

选修 47 学分：G、H、I 三区合计至少 41 学分且每区至少 5；J 区至少 6。第 2 学期结束前，A、B、C 区至少通过一门考试。

## IN2406 人工智能基础

14 章。来源：[TUMonline 模块描述 IN2406](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=3106358)

| 官方条目 | 中文 | 章 |
|---|---|---|
| Task environments | 任务环境 | 1 |
| The structure of intelligent agents | 智能体的结构 | 1 |
| Solving problems by searching | 用搜索求解问题（问题形式化） | 2、3 |
| Breadth-first search | 广度优先搜索 | 2 |
| Uniform-cost search | 一致代价搜索 | 2 |
| Depth-first search | 深度优先搜索 | 2 |
| Depth-limited search | 深度受限搜索 | 2 |
| Iterative deepening search | 迭代加深搜索 | 2 |
| Greedy best-first search | 贪心最佳优先搜索 | 3 |
| A* search | A* 搜索 | 3 |
| Defining constraint satisfaction problems | 约束满足问题的定义 | 4 |
| Backtracking search for constraint satisfaction problems | 约束满足的回溯搜索 | 4 |
| Heuristics for backtracking search | 回溯搜索的启发式 | 4 |
| Interleaving search and inference | 搜索与推理交替（前向检查、弧一致） | 4 |
| The structure of constraint satisfaction problems | 约束满足问题的结构 | 4 |
| Logical agents: propositional logic | 逻辑智能体：命题逻辑 | 5 |
| Propositional theorem proving | 命题定理证明 | 5 |
| Syntax and semantics of first-order logic | 一阶逻辑的语法与语义 | 6 |
| Using first-order logic | 使用一阶逻辑 | 6 |
| Knowledge engineering in first-order logic | 一阶逻辑中的知识工程 | 6 |
| Reducing first-order inference to propositional inference | 把一阶推理化为命题推理 | 7 |
| Unification and lifting | 合一与提升 | 7 |
| Forward chaining | 前向链接 | 5、7 |
| Backward chaining | 后向链接 | 5、7 |
| Resolution | 归结 | 5、7 |
| Acting under uncertainty | 在不确定下行动 | 8 |
| Basics of probability theory | 概率论基础 | 8 |
| Bayesian networks | 贝叶斯网络 | 9 |
| Inference in Bayesian networks | 贝叶斯网络中的推断 | 9 |
| Approximate inference in Bayesian networks | 贝叶斯网络中的近似推断 | 9 |
| Time and uncertainty | 时间与不确定性 | 10 |
| Inference in hidden Markov models: filtering | HMM 推断：滤波 | 10 |
| Inference in hidden Markov models: prediction | HMM 推断：预测 | 10 |
| Inference in hidden Markov models: smoothing | HMM 推断：平滑 | 10 |
| Inference in hidden Markov models: most likely explanation | HMM 推断：最可能解释 | 10 |
| Approximate inference in hidden Markov models | HMM 中的近似推断 | 10 |
| Introduction to utility theory | 效用理论入门 | 11 |
| Utility functions | 效用函数 | 11 |
| Decision networks | 决策网络 | 11 |
| The value of information | 信息价值 | 11 |
| Markov decision processes | 马尔可夫决策过程 | 12 |
| Value iteration | 价值迭代 | 12 |
| Policy iteration | 策略迭代 | 12 |
| Partially observable Markov decision processes | 部分可观测马尔可夫决策过程 | 12 |
| Types of learning | 学习的类型 | 13 |
| Supervised learning | 监督学习 | 13 |
| Learning decision trees | 学习决策树 | 13 |
| Reinforcement learning | 强化学习 | 13 |
| Robot hardware | 机器人硬件 | 14 |
| Robotic perception | 机器人感知 | 14 |
| Path planning | 路径规划 | 14 |
| Planning uncertain movements | 不确定运动的规划 | 14 |
| Control of movements | 运动控制 | 14 |
| Application domains | 应用领域 | 14 |
| Learning outcome: analyze problems of AI and judge how difficult it is to solve them | 学习成果：分析 AI 问题并判断求解难度 | 1、2、14 |
| Learning outcome: critically assess the advantages and disadvantages of logics | 学习成果：评价逻辑的优缺点 | 5、6、7 |
| Learning outcome: advantages and disadvantages of probabilistic and logic-based reasoning | 学习成果：概率推理与逻辑推理的优缺点 | 8 |

官方条目之外：官方模块描述把内容分成九块，这里按"由易到难"拆成十四章。少数内容没有单独写在官方条目里，但属于条目的必要部分：第 5 章的 CNF 转换（归结的前提）、第 9 章的 d-分离（判断条件独立的标准方法）、第 13 章的探索策略（主动强化学习的前提）。参考书按官方列表：Russell & Norvig《Artificial Intelligence: A Modern Approach》第 4 版。例子、数字和图均为本课自编。

## IN2064 机器学习

14 章。来源：[TUMonline 模块描述 IN2064（2026/27 冬季学期查阅）](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=456537)

| 官方条目 | 中文 | 章 |
|---|---|---|
| Wahrscheinlichkeitstheorie / probability theory | 概率论 | 1、3、4 |
| kNN | k 近邻 | 2 |
| k-means | k 均值聚类 | 11 |
| lineare Methoden / linear regression and classification | 线性方法：线性回归与线性分类 | 5、6 |
| Bayes-Regel | 贝叶斯公式 | 1、3、6 |
| MLE-Schätzer | 最大似然估计 | 3、4、5 |
| MAP-Schätzer | 最大后验估计 | 3、5 |
| Erwartungs-Maximierung / expectation maximisation | 期望最大化（EM） | 12 |
| nichtlineare neuronale Netze und Fehlerpropagierung / neural network | 非线性神经网络与误差反向传播 | 10 |
| Mixturmodelle | 混合模型 | 11、12 |
| Stützvektormaschinen / SVM | 支持向量机 | 8、9 |
| stochastische Suche | 随机搜索 | 7 |
| unüberwachtes Lernen / unsupervised learning | 无监督学习 | 11、12、13 |
| multi-variate gaussian | 多元高斯分布 | 4 |
| kernels | 核方法 | 9 |
| constrained optimisation | 约束优化 | 8 |
| GP | 高斯过程 | 9 |
| learning theory | 学习理论 | 14 |

官方条目之外：第 7 章的梯度下降、牛顿法和 Adam 没有单独列在官方条目里，但逻辑回归和神经网络的训练离不开它们，所以和"随机搜索"放在同一章。评价指标（准确率、召回率）、自编码器和 t-SNE 是为了让"选算法"和"无监督学习"讲得完整。决策树、隐私、公平性没有出现在官方模块描述里，这里不设章；当学期课堂讲不讲，以老师发布的课程页为准。

## IN2067 机器人学

12 章。来源：[TUMonline 模块描述 IN2067（2026/27 冬季学期查阅）](https://campus.tum.de/tumonline/wbModHb.wbShowMHBReadOnly?pKnotenNr=261359)

| 官方条目 | 中文 | 章 |
|---|---|---|
| Coordinate Systems (Denavit-Hartenberg) | 坐标系（DH 约定） | 1、2、3 |
| Forwards kinematics | 正运动学 | 4 |
| Inverse kinematics | 逆运动学 | 5 |
| Newton-Euler / Lagrange analysis | 牛顿–欧拉 / 拉格朗日分析 | 8、9 |
| Dynamic modeling of the manipulator | 机械臂动力学建模 | 6、7、10 |
| PID control of position and force | 位置与力的 PID 控制 | 11、12 |

官方条目之外：雅可比、静力和轨迹没有单独列在官方条目里，但它们是动力学建模和控制绕不开的一步，也在官方教材 Craig《Introduction to Robotics》的主线上，所以单独成章。

## ED160028 机器人动力学

14 章。来源：[TUMonline 模块描述 MW0867 Roboterdynamik（ED160028 的旧编号，系里页面写作 MW0867/ED160028；2026-12-23 查阅，内容条目取自该描述）](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1838219)

| 官方条目 | 中文 | 章 |
|---|---|---|
| die Struktur zu analysieren (steife serielle Roboter) | 分析刚性串联机器人的结构 | 1、3 |
| physische Komponenten gängiger Roboter | 常见机器人的实物部件 | 1、9 |
| Kinematik: Relativkinematik | 相对运动学 | 4 |
| Kinematik: Rekursive Berechnung | 递推计算 | 4、8 |
| Kinematik: Denavit-Hartenberg Parameter | DH 参数 | 3 |
| Kinematik: Homogene Transformation | 齐次变换 | 2 |
| Kinematik: Direkte und Inverse Kinematik | 正运动学与逆运动学 | 3、5 |
| Kinematik: Redundante Roboter | 冗余机器人 | 6 |
| Kinetik: Prinzipien von d'Alembert und Jourdain | d’Alembert 原理与 Jourdain 原理 | 7 |
| Kinetik: Newton-Euler-Gleichungen | 牛顿–欧拉方程 | 8 |
| Kinetik: Antriebsdynamik | 驱动动力学 | 9 |
| Kinetik: Direkte und Inverse Dynamik | 正动力学与逆动力学 | 9 |
| Kinetik: Bewegungsgleichung im Arbeitsraum | 工作空间的运动方程 | 10 |
| Trajektorienplanung: Bahn- und Trajektoriebeschreibung | 路径与轨迹的描述 | 11 |
| Trajektorienplanung: Umweltmodellierung | 环境建模 | 12 |
| Trajektorienplanung: Suche nach möglichen Bewegungen | 搜索可行的运动 | 12 |
| Trajektorienplanung: Optimierung der Bewegungen | 运动的优化 | 12 |
| Regelung: Gelenkraum und Arbeitsraum | 关节空间与工作空间控制 | 13、14 |
| Regelung: Zentrale und dezentrale Regelung | 集中式与分散式控制 | 13 |
| Regelung: Kraft- und Positionsregelung | 力控制与位置控制 | 14 |

官方条目之外：官方先修要求写着"技术力学基础：相对运动学、动量定理与角动量定理"。这门课把这些从头讲一遍，所以旋转矩阵、雅可比、惯性张量都有单独的步骤，不要求学过别的机器人课。

## IN2228 计算机视觉 II：三维视觉

16 章。来源：[TUMonline 模块描述 IN2228；章节和练习题目对照 TUM 计算机视觉组课程页 3D Computer Vision（2026 夏季学期）](https://cvg.cit.tum.de/teaching/ss2026/3dcv)

| 官方条目 | 中文 | 章 |
|---|---|---|
| review of the main concepts of linear algebra: matrix rank | 线性代数复习：向量空间、秩、核与像 | 1 |
| linear algebra: SVD | 线性代数复习：特征值、SVD、伪逆、最小二乘 | 2 |
| linear algebra: various matrix groups | 矩阵群 GL / SL / O / SO / E / SE | 2、3 |
| camera motion | 相机运动、刚体运动、李代数 | 3 |
| perspective projection | 透视投影 | 4 |
| camera calibration | 相机标定 | 5、9 |
| epipolar geometry | 对极几何 | 7 |
| the epipolar constraint | 对极约束 | 7 |
| the 8-point algorithm | 八点算法 | 8、9 |
| multiview matrices | 多视图矩阵 | 10 |
| rank constraints | 秩约束 | 10 |
| bundle adjustment | 光束法平差 | 11 |
| reconstruction of dense geometry | 稠密几何重建 | 13 |
| implemented in Matlab | Matlab 实现 | 8、11、14 |
| Chapter 01: Mathematical Background - Linear Algebra | 讲义第 1 章：数学基础——线性代数 | 1、2 |
| Chapter 02: Representing a Moving Scene | 讲义第 2 章：运动场景的表示 | 3 |
| Chapter 03: Perspective Projection | 讲义第 3 章：透视投影（含标定） | 4、5 |
| Chapter 04: Estimating Point Correspondence | 讲义第 4 章：对应点估计 | 6 |
| Chapter 05: Reconstruction from Two Views - Linear Algorithms | 讲义第 5 章：两视图重建的线性算法 | 7、8、9 |
| Chapter 06: Bundle Adjustment & Nonlinear Optimization | 讲义第 6 章：光束法平差与非线性优化 | 11 |
| Chapter 07: Direct Methods for Visual SLAM | 讲义第 7 章：直接法视觉 SLAM | 12 |
| Chapter 08: 3D Computer Vision in Practice | 讲义第 8 章：实践中的三维视觉 | 13、15 |
| Chapter 09: Recent Developments in 3D Computer Vision | 讲义第 9 章：三维视觉的新进展 | 14、16 |
| Exercise 1: Groups, Vector Spaces, Inner Products, SVD | 练习 1：群、向量空间、内积、SVD | 1、2 |
| Exercise 2: Representing a Moving Scene | 练习 2：运动场景的表示 | 3 |
| Exercise 3: Perspective Projection | 练习 3：透视投影 | 4、5 |
| Exercise 4: Estimating Point Correspondence | 练习 4：对应点估计 | 6 |
| Exercise 5: Reconstruction from Two Views - Linear Algorithms | 练习 5：两视图重建的线性算法 | 7、8、9 |
| Exercise 6: Reconstruction from Multiple Views | 练习 6：多视图重建 | 10 |
| Exercise 7: Bundle Adjustment & Nonlinear Optimization | 练习 7：光束法平差与非线性优化 | 11 |
| Exercise 8: Photometric Optimization | 练习 8：光度优化 | 12 |

官方条目之外：相机标定的棋盘平面法、RANSAC、符号距离融合没有单独列在官方条目里：前两者是标定和对应点估计在实际里绕不开的一步，后者是稠密重建最常用的融合方式，所以各占一两步。2026 版讲义不再单独设"多视图重建"和"变分多视图重建"两章，但模块描述仍写着多视图矩阵、秩约束和稠密几何，练习 6 也还在考，所以第 10、13 章保留。第 14、16 章的学习方法只作概览。

## IN2107 硕士研讨课

8 章。来源：[TUMonline 模块描述 IN2107（2026/27 冬季学期查阅）](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1248712)

| 官方条目 | 中文 | 章 |
|---|---|---|
| Familiarize themselves with a challenging scientific topic | 熟悉一个有难度的科学主题 | 1、2 |
| Independent assessment of a scientifically demanding theme | 独立评估有难度的科学主题 | 2、4 |
| Dealing with scientific literature: researching | 处理科学文献：检索 | 3 |
| Dealing with scientific literature: evaluating | 处理科学文献：评价 | 2、4 |
| Dealing with scientific literature: citing | 处理科学文献：引用 | 6 |
| Preparation of a seminar paper with an overview of sources | 写带文献综述的研讨论文 | 5、6 |
| Written part (7-14 pages), 50 % | 书面论文 7–14 页，占一半成绩 | 1、5 |
| Presentation and discussion of scientific results | 报告与讨论科学结果 | 7、8 |
| Presentation with discussion (30-60 minutes), 50 %; supported by visual media | 报告加讨论 30–60 分钟，占一半成绩；用投影等视觉媒体 | 1、7 |
| Analyze and comparatively evaluate the results | 分析并比较性地评价结果 | 4、8 |
| Respond to questions, suggestions and discussion points; critically reflect on results | 回应提问、建议和讨论点；批判性地反思结果 | 8 |
| Participate in the discussion on the work of the other participants | 参与对其他同学工作的讨论（也计入评价） | 8 |
| Registration only through the matching system (CIT web page) | 报名只走匹配系统，不走 TUMonline（学院网页） | 1 |
| Complete and correct citations to avoid plagiarism (CIT web page) | 完整、正确地引用，避免抄袭（学院网页） | 6 |

官方条目之外：统计基础（均值、标准误、p 值）、论文写作句式和报告练习没有单独列在官方条目里，但"评价"和"比较性评价"离不开前者，"写论文"和"做报告"离不开后两者。全课共用一个虚构的示例题目"让机械臂抓取透明物体"，其中论文 A 到 L 以及它们的数字都是自编的，不是真实文献；真实的方法论文献会给出作者、年份和刊物。

## IN2106 硕士实践课

9 章。来源：[TUMonline 模块描述 IN2106（版本 2，2026-12-23 查阅）；另据 RCI 考试规章 FPSO 附件 1 与学院公开课题列表](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1248717)

| 官方条目 | 中文 | 章 |
|---|---|---|
| FPSO: Pflichtmodul Praktikum – IN2106 Master-Praktikum, 6 SWS, 10 Credits, Projektarbeit, DE/EN | 必修实践课：6 学时/周、10 学分、项目作业、德语或英语 | 1 |
| 300 hours total: 90 contact hours, 210 self-study hours | 总工作量 300 小时：面授 90，自主 210 | 1、2 |
| project work (10-20 pages) per student | 考核：每人 10–20 页的项目作业 | 1、9 |
| phases of a software project: definition, design | 项目阶段：定义、设计 | 1、2 |
| phases of a software project: development, implementation | 项目阶段：开发、实现 | 3、4、5、6、7、8 |
| phases of a software project: testing | 项目阶段：测试 | 4、7、8、9 |
| phases of a software project: documentation; results are documented in written form | 项目阶段：文档；结果以书面形式记录 | 3、4、9 |
| teams of up to 5 students; work in a goal-oriented way | 最多 5 人一组，目标明确地协作 | 1、2、3 |
| methodologically clean and solution-oriented approach | 方法规范、面向解决问题的开发方式 | 2、3、4、8 |
| rigorous software engineering … according to a specification and with tight schedule | 按规格说明、在紧的时间表下做严格的软件工程 | 2、3、4、8 |
| Implementation of a software application or subapplication in teams | 小组实现一个软件应用或其中一部分 | 5、6、8、9 |
| Application specific methods and systems according to the current state of the art | 使用符合当前技术水平的专用方法和系统（这里以 ROS 2、仿真、传感器融合为例） | 5、6、7、8 |
| Techniques for documentation of results or intermediate results in application development | 记录最终结果与中间结果的方法 | 3、4、9 |
| The individual phases of system building are to be documented | 系统构建的每个阶段都要有文档 | 2、9 |
| content varies by chair: databases, compiler construction, information systems, networks, groupware, graphics, robotics, image processing | 内容随课题组变化，可来自数据库、编译器、网络、图形学、机器人、图像处理等方向 | 1 |
| platform for collaborative work, software development environment, application specific tools | 协作平台、软件开发环境、专用工具 | 2、3、4、5、6 |

官方条目之外：官方描述只规定工作方式，没有指定任何具体工具，也没有统一的知识点清单。ROS 2、Git、Docker、仿真、传感器模型、安全、实验统计这些内容，是依据公开课题列表里的机器人类课题挑出来的共同基础，属于本课程的选择，不是官方条目。你的课题若不用 ROS 2，第 5、6 章的思路（拆模块、带时间戳、分坐标系）仍然适用。旧版德文描述还要求"用报告展示中间结果"，现行版本没有这一句，但很多课题组仍会安排，所以第 9 章也讲了演示。

## IN2068 基于传感器的机器人操作与行走

12 章。来源：[TUMonline 模块描述 IN2068（2026-12-31 查阅）](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=261771)

| 官方条目 | 中文 | 章 |
|---|---|---|
| Einführung: Manipulation und Lokomotion mit komplexen Robotersystemen | 导论：复杂机器人系统的操作与行走 | 1 |
| Grundbegriffe der Differentialgeometrie in der Robotik: Orientierungsdarstellungen, so3, se3 | 机器人学里的微分几何基本概念：姿态表示、so(3)、se(3) | 2 |
| Koordinatentransformationen für Vektoren, Konvektoren, Tensoren | 向量、余向量、张量的坐标变换（官网拼作 Konvektoren，指 Kovektoren） | 3 |
| Aufgabenorientierte Regelung: Entkopplung im Task-Raum | 面向任务的控制：在任务空间里解耦 | 5 |
| Aufstellung der Robotergleichungen und Regelung in aufgabenbezogenen Koordinaten | 在任务坐标里建立机器人方程并控制 | 4、5 |
| Redundante Systeme, Mikro-/Makromanipulation | 冗余系统、宏—微操作 | 6、7 |
| Inverse Kinematik | 逆运动学 | 6 |
| Aufgaben-Priorisierung: kartesische und in Nullraum-Koordinaten | 任务优先级：笛卡尔坐标和零空间坐标 | 7 |
| Bewegungssteuerung paralleler Roboter: Zweiarmsysteme, Anthropomorphe Hände, Humanoide Manipulatoren, Laufroboter | 并联机器人的运动控制：双臂、仿人手、仿人操作臂、步行机器人 | 9、10 |
| Greifplanung | 抓取规划 | 8 |
| Mobile Manipulation | 移动操作 | 11、12 |
| Visual Servoing | 视觉伺服 | 12 |
| Mobile nichtholonome Robotersysteme | 非完整约束的移动机器人 | 11 |

官方条目之外：官方条目没有逐字列出的两处：第 1 章的自由度计数和接触力算身体加速度，是后面各章的共同起点；第 8 章的摩擦锥和力封闭，是"抓取规划"里绕不开的工具。

## IN2138 机器人运动规划

14 章。来源：[TUMonline 模块描述 IN2138](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=473874)

| 官方条目 | 中文 | 章 |
|---|---|---|
| complete knowledge about the environment | 环境完全已知时的规划 | 1、3、4、5、6 |
| partial knowledge of the local area | 只知道身边一小片时的规划 | 2、7 |
| probabilistic sampling in high-dimensional spaces | 高维空间里的概率采样 | 8、9、10 |
| bug-algorithms | Bug 算法 | 2 |
| direct planning methods for planar robots | 平面机器人的直接规划方法 | 1、3、4、5、6、7 |
| probabilistic road-maps | 概率路线图 | 8、9、10 |
| Kalman Filter techniques … to compensate errors in the data | 用卡尔曼滤波类方法补偿数据里的误差 | 11、12 |
| build maps of the environment based on Simultaneous Localization and Mapping (SLAM) | 用 SLAM（同时定位与建图）建环境地图 | 14 |
| particle filtering approaches | 粒子滤波方法 | 13、14 |

官方条目之外：章节顺序照课程主页大纲的几大块（表示、规划、概率路线图、扩张性、传感器融合）。构型空间、覆盖式规划、RRT 一类单次查询方法、扩张性分析、EKF 与 UKF 没有逐字写在模块描述里，它们是理解上面这些条目绕不开的部分。

## EI70140 最优控制与决策

15 章。来源：[TUMonline 模块描述 EI70140 与教席课程页（2026-12-25 查阅）](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1772070)

| 官方条目 | 中文 | 章 |
|---|---|---|
| Optimale Steuerung: Dynamic Programming (DP), Bellman Gleichung | 最优控制：动态规划与贝尔曼方程 | 1、2 |
| Value Iteration und Policy Iteration | 价值迭代与策略迭代 | 3 |
| Linear-quadratische Regler | 线性二次调节器 | 4 |
| Iterative Algorithmen der optimalen Steuerung | 迭代最优控制算法 | 7 |
| Grundlagen der Optimierung: Diskretisierung, KKT Bedingungen, Konvexität | 优化基础：离散化、KKT 条件、凸性 | 5、6 |
| QP und SQP Methoden | QP 与 SQP 方法 | 6 |
| Modellprädiktive Regelung (MPC): Lineares MPC | 模型预测控制：线性 MPC | 8 |
| Stabilität und Feasibility | 稳定性与可行性 | 9 |
| Nichtlineares und robustes MPC, Praktische Betrachtungen | 非线性与鲁棒 MPC、实际实现问题 | 10 |
| Modell-Lernen: Deterministische Ansätze (z.B. Lineare Regression, Neuronale Netze) | 模型学习：确定性方法（线性回归、神经网络） | 11 |
| Probabilistische Ansätze (z.B. Bayes lineare Regression, Gauss Prozesse) | 模型学习：概率方法（贝叶斯线性回归、高斯过程） | 11、12 |
| Reinforcement Learning (RL): Markov Entscheidungsprozess, State-Value Function, Action Value Function | 强化学习：马尔可夫决策过程、状态价值与动作价值 | 13 |
| Modellbasiertes RL | 基于模型的强化学习 | 13 |
| Modellfreies RL (z.B. Monte Carlo, Q-Learning) | 无模型强化学习（蒙特卡洛、Q-learning） | 14 |
| Aktuelle Forschungsfragen und Anwendungen | 当前研究问题与应用 | 15 |

官方条目之外：庞特里亚金极小值原理（第 7 章）、高斯过程 MPC（第 12 章）、经验回放（第 14 章）、深度强化学习、离线强化学习、安全学习（第 15 章）不在现行模块描述里，出现在本课前身 CIT4330014（Control for Robotics: from Optimal Control to Reinforcement Learning）的官方描述中，教席页写明那门课已改为本课。

## IN2375 计算机视觉 III：检测、分割与跟踪

14 章。来源：[TUMonline 模块描述 IN2375（2026-12-31 查）](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1733754)

| 官方条目 | 中文 | 章 |
|---|---|---|
| Proposal-based object detection (Faster-RCNN) | 基于候选区域的目标检测 | 1、2 |
| One-stage detectors (YOLO, SSD, RetinaNet) | 一阶段检测器 | 3 |
| Point-based detection | 基于点的检测 | 4 |
| Instance segmentation (Mask-RCNN) | 实例分割 | 7 |
| Semantic segmentation | 语义分割 | 6 |
| Panoptic segmentation | 全景分割 | 8 |
| Video object segmentation (OSVOS) | 视频物体分割 | 12 |
| Visual object tracking | 视觉单目标跟踪 | 9 |
| Multiple object tracking | 多目标跟踪 | 10、11 |
| Graph neural networks for object tracking | 用图神经网络做跟踪 | 11 |
| 3D object tracking | 三维目标跟踪 | 13 |
| Trajectory prediction | 轨迹预测 | 14 |

官方条目之外：第 1 章先把任务、框的重合度、去重和评分讲清，后面每一章都要用。第 5 章（用 Transformer 检测）不在模块描述的条目里，2022 年夏季学期公开讲课表的第 6 讲讲 Transformer 及其在视觉里的用法，所以单独成章。

## IN2346 深度学习入门

14 章。来源：[TUMonline 模块描述 IN2346](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1334293)

| 官方条目 | 中文 | 章 |
|---|---|---|
| Introduction to the history of Deep Learning and its applications | 深度学习的历史与应用 | 1 |
| Machine learning basics 1: linear classification, maximum likelihood | 机器学习基础一：线性分类、最大似然 | 1、2 |
| Machine learning basics 2: logistic regression, perceptron | 机器学习基础二：逻辑回归、感知机 | 2 |
| Introduction to neural networks and their optimization | 神经网络及其优化入门 | 3、4 |
| Stochastic Gradient Descent (SGD) and Back-propagation | 随机梯度下降与反向传播 | 4、5 |
| Training Neural Networks Part 1: regularization, activation functions, weight initialization, gradient flow, batch normalization, hyperparameter optimization | 训练网络（一）：正则化、激活函数、权重初始化、梯度流、批归一化、超参数优化 | 6、7、8 |
| Training Neural Networks Part 2: parameter updates, ensembles, dropout | 训练网络（二）：参数更新、集成、dropout | 5、8 |
| Convolutional Neural Networks, ConvLayers, Pooling, etc. | 卷积神经网络、卷积层、池化等 | 9、10 |
| Applications of CNNs: e.g., object detection (from MNIST to ImageNet), visualizing CNN (DeepDream) | 卷积网络的应用：目标检测（从 MNIST 到 ImageNet）、可视化（DeepDream） | 10、11 |
| Overview and introduction to Recurrent networks and LSTMs | 循环网络与 LSTM 概览 | 12 |
| Recent developments in deep learning in the community | 深度学习的新进展 | 13、14 |
| Overview of research and introduction to advanced deep learning lectures | 研究概览，引向进阶深度学习课程 | 14 |

官方条目之外：第 1 章的最近邻、训练/验证/测试划分，第 13 章的 Transformer 细节，官方条目没有逐字列出：前两个是后面所有训练步骤的起点，后一个是"新进展"里现在用得最多的结构。

## IN2361 自然语言处理

15 章。来源：[TUMonline 模块描述 IN2361（2026-12-31 查阅）](https://campus.tum.de/tumonline/WBMODHB.wbShowMHBReadOnly?pKnotenNr=1493755)

| 官方条目 | 中文 | 章 |
|---|---|---|
| Text Normalization, Tokenization, N-Grams | 文本归一化、切词、N 元语法 | 1、2 |
| Part-of-Speech-Tagging | 词性标注 | 4 |
| Formal grammars for English and related approaches | 英语的形式文法和相关方法 | 6 |
| Syntactic, Statistical and Dependency Parsing | 句法、统计与依存分析 | 7、8 |
| Word Embeddings (Word2Vec, GloVe etc.) | 词向量（Word2Vec、GloVe 等） | 9 |
| Word Sense Disambiguation | 词义消歧 | 10 |
| Sentiment Analysis | 情感分析 | 3 |
| Information Extraction | 信息抽取 | 12 |
| Semantic Role Labelling | 语义角色标注 | 12 |
| Co-Reference Resolution | 指代消解 | 13 |
| Named Entity Recognition and Classification | 命名实体识别与分类 | 5 |
| Machine Translation | 机器翻译 | 14 |
| Modern Neural Network approaches | 现代神经网络方法 | 11、15 |

官方条目之外：第 1 章的编辑距离、第 1 章对中文没有空格的简单处理、第 15 章的综合任务（把一句话变成机器人的步骤），官方条目没有逐字列出：前两个是归一化和切词里绕不开的工具，后一个把全课串到机器人身上。
