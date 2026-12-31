# 选修课清单

本文件由 `node tools/curriculum.mjs` 生成，不要手改；数据在 `assets/js/catalog.js`。

共 181 门，已做 6 门，其余在首页显示为灰色。来源：[TUMonline 课程树 2026/27](https://campus.tum.de/tumonline/wbstpcs.showSpoTree?pStpStpNr=5271)（2026-12-23 查）和[规章附件 1](https://www.tum.de/fileadmin/user_upload_87/gi32rab/Robotics_Cognition_Intelligence_MA_Neufassung_30012024.pdf)。目录每学期会变，选课前以官方为准。

- 学分要求：G、H、I 三区合计至少 41 学分，每区至少 5；J 区至少 6。
- G、H、I 三区是全的，只去掉了学分认定用的占位条目。J 区官方有 431 个模块，多为语言课和软技能课，这里只列贴近本专业的，全部见 [ELECTIVES-J.md](ELECTIVES-J.md)。
- 中文名是我们的译名；“先看这几门”是我们的意见，不是官方推荐。
- 开课学期和授课语言见首页的选修卡片；想按方向看，打开 [paths.html](../paths.html)。

## 先看这几门

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2355 | 机器人三维视觉 | Robotic 3D Vision | 5 | G | 把多视图几何直接用到机器人上 |
| MW0084 | 装配、搬运与工业机器人 | Montage, Handhabung und Industrieroboter | 5 | H | 机器人学里的机械臂，放到工厂里用 |
| EI7210 | 人形机器人系统 | Humanoid Robotic Systems | 6 | I | 人形机器人，把几门必修用在一起 |
| CIT3330000 | 移动机器人入门 | Introduction to Mobile Robotics | 6 | I | 必修主要讲机械臂，这门补上会走的机器人 |
| IN2138 | 机器人运动规划 | Robot Motion Planning | 5 | I | **已做**；机器人学之后最自然的下一门：怎么绕开障碍 |
| CIT4330014 | 机器人控制：从最优控制到强化学习 | Control for Robotics: from Optimal Control to Reinforcement Learning | 6 | I | 官方有效期到 2027 夏季学期，接替它的是 EI70140 |
| MW0538 | 现代控制方法 1 | Moderne Methoden der Regelungstechnik 1 | 5 | I | 学完 PID 之后，再往上走一门控制 |
| EI70140 | 最优控制与决策 | Optimal Control and Decision Making | 5 | I | **已做**；把控制和强化学习接在一起 |
| IN2375 | 计算机视觉 III：检测、分割与跟踪 | Computer Vision III: Detection, Segmentation, and Tracking | 6 | G | **已做**；让机器人认出东西、跟住东西，补上必修没有的识别部分 |
| IN2346 | 深度学习入门 | Introduction to Deep Learning | 6 | G | **已做**；接着机器学习里的神经网络往下讲 |
| ED150017 | 自动驾驶车辆基础 | Grundlagen Autonomer Fahrzeuge | 5 | H | 把对象从机械臂换成车，H 区里和必修接得最紧 |
| ED150039 | 自动驾驶车辆：运动规划与决策 | Autonomous Vehicles: Motion Planning & Decision Making | 5 | H | 接着运动学和决策两门课，讲车怎么选路 |
| IN2060 | 实时系统 | Echtzeitsysteme | 6 | G、I | 机器人程序为什么必须按时算完 |
| IN9036 | 论文写作指导 | Master Your Thesis! | 4 | J | 写论文那学期正好用得上 |

## G · 计算（Computation，至少 5 学分）

### 机器人

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| CIT433058 | 多机器人探索中的机器学习 | Machine Learning for Multi-Robot Exploration | 3 | G |  |
| IN2068 | 基于传感器的机器人操作与行走 | Sensorgeführte Robotische Manipulation und Lokomotion | 3 | G、H | **已做** |
| IN2355 | 机器人三维视觉 | Robotic 3D Vision | 5 | G | 把多视图几何直接用到机器人上 |

### 视觉与三维

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2389 | 高级深度学习与视觉：动态视觉 | Advanced Deep Learning for Computer Vision: Dynamic Vision | 8 | G |  |
| IN2390 | 高级深度学习与视觉：视觉计算 | Advanced Deep Learning for Computer Vision: Visual Computing | 8 | G |  |
| IN2018 | 增强现实 | Augmented Reality | 6 | G |  |
| IN2124 | 成像与可视化的基础数学方法 | Basic Mathematical Methods for Imaging and Visualization | 5 | G |  |
| IN2246 | 计算机视觉 I：变分方法 | Computer Vision I: Variational Methods | 8 | G |  |
| IN2375 | 计算机视觉 III：检测、分割与跟踪 | Computer Vision III: Detection, Segmentation, and Tracking | 6 | G | **已做**；让机器人认出东西、跟住东西，补上必修没有的识别部分 |
| IN2133 | 计算机视觉基础 | Grundlagen von Computer Vision | 4 | G |  |
| IN2369 | 工业图像处理 | Industrielle Bildverarbeitung | 6 | G |  |
| IN2245 | 计算机视觉中的组合优化 | Kombinatorische Optimierung in Computer Vision | 8 | G |  |
| IN2357 | 计算机视觉中的机器学习 | Machine Learning for Computer Vision | 5 | G |  |
| IN2392 | 三维几何的机器学习 | Machine Learning for 3D Geometry | 6 | G |  |
| IN2026 | 可视数据分析 | Visual Data Analytics | 5 | G |  |
| IN2123 | 三维计算机视觉 II | 3D Computer Vision II | 5 | G |  |
| IN2354 | 3D 扫描与动作捕捉 | 3D Scanning & Motion Capture | 6 | G |  |
| IN2111 | 三维用户界面 | 3D User Interfaces | 6 | G |  |

### 机器学习

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2346 | 深度学习入门 | Introduction to Deep Learning | 6 | G | **已做**；接着机器学习里的神经网络往下讲 |
| CIT433027 | 面向机器人的高级深度学习 | Advanced Deep Learning for Robotics | 8 | G |  |
| CIT323007 | 数据科学实践入门 | A Practical Introduction to Data Science | 6 | G |  |
| CIT4230003 | 高级机器学习：深度生成模型 | Advanced Machine Learning: Deep Generative Models | 3 | G |  |
| CIT4230002 | 高级自然语言处理 | Advanced Natural Language Processing | 5 | G |  |
| IN2361 | 自然语言处理 | Natural Language Processing | 6 | G | **已做** |
| IN2058 | 基于知识的方法及其应用 | Anwendungen Wissenbasierter Methoden | 5 | G |  |
| EI7649 | 近似动态规划与强化学习 | Approximate Dynamic Programming and Reinforcement Learning | 6 | G |  |
| IN2028 | 商业分析与机器学习 | Business Analytics and Machine Learning | 5 | G |  |
| IN2410 | 因果推断 | Causality | 8 | G |  |
| CIT433021 | 基础模型原理 | Fundamentals of Foundation Models | 5 | G |  |
| CIT4330001 | 机器学习与信息安全 | Machine Learning and IT-Security | 5 | G |  |
| EI70360 | 机器学习与优化 | Machine Learning and Optimization | 5 | G |  |
| IN2323 | 图与序列数据的机器学习 | Machine Learning for Graphs and Sequential Data | 5 | G |  |
| CIT4230004 | 学习的统计学基础 | Statistical Foundations of Learning | 8 | G |  |

### 自动驾驶与飞行器

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2356 | 自动驾驶 | Autonomes Fahren | 3 | G |  |

### 软件与计算

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2060 | 实时系统 | Echtzeitsysteme | 6 | G、I | 机器人程序为什么必须按时算完 |
| IN2010 | 建模与仿真 | Modelling and Simulation | 8 | G |  |
| IN2076 | 高级计算机体系结构 | Advanced Computer Architecture | 6 | G |  |
| IN2189 | 计算机体系结构与网络 | Computer Architecture and Networks | 5 | G |  |
| CIT323000 | C++ 编程概念 | Concepts of C++ Programming | 6 | G |  |
| IN1503 | 高级编程 | Advanced Programming | 5 | G |  |
| IN2309 | 软件工程高级专题 | Advanced Topics of Software Engineering | 8 | G |  |
| IN2081 | 软件工程中的模式 | Muster in der Softwaretechnik | 5 | G |  |
| IN2084 | 软件测试进阶 | Fortgeschrittene Themen des Softwaretests | 5 | G |  |
| IN2147 | 并行编程 | Parallele Programmierung | 5 | G |  |
| IN2098 | 移动分布式系统 | Mobile verteilte Systeme | 5 | G |  |
| IN2031 | 数据库系统的应用与实现 | Einsatz und Realisierung von Datenbanksystemen | 6 | G |  |
| IN2227 | 编译原理 I | Compilerbau I | 5 | G |  |
| IN2041 | 自动机与形式语言 | Automata and Formal Languages | 8 | G |  |
| IN2178 | 信息安全工程 | Security Engineering | 5 | G |  |
| IN3470 | 安全与隐私专题 | Ausgewählte Themen aus dem Bereich Sicherheit und Datenschutz | 5 | G |  |
| IN2359 | 区块链系统工程 | Blockchain-based Systems Engineering | 5 | G |  |
| IN2161 | 支付网络 | Netzwerke für den Zahlungsverkehr | 3 | G |  |
| IN2241 | 社交计算 | Social Computing | 5 | G |  |
| IN2381 | 量子计算入门 | Einführung in Quantum Computing | 5 | G |  |
| IN2400 | 量子计算进阶 | Fortgeschrittene Konzepte des Quantum Computing | 5 | G |  |
| IN0019 | 数值编程 | Numerisches Programmieren | 6 | G |  |
| IN2005 | 科学计算 I | Scientific Computing I | 5 | G |  |
| IN2001 | 科学计算算法 | Algorithms for Scientific Computing | 8 | G |  |
| IN2002 | 科学计算算法 II | Algorithms for Scientific Computing II | 4 | G |  |
| IN2345 | 不确定性量化算法 | Algorithmen für Uncertainty Quantification | 5 | G |  |
| IN2236 | 虚拟物理：现代建模与计算机仿真 | Virtuelle Physik: Moderne Modellierungstechnik und ihr Einsatz in der Computersimulation | 4 | G |  |

### 医疗

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2403 | 医学人工智能 | Artificial Intelligence in Medicine | 5 | G |  |
| IN2408 | 医学人工智能 II | Artificial Intelligence in Medicine II | 5 | G |  |
| CIT423014 | CAMP 1：计算医学与外科中的 AI | CAMP 1 – AI in Computational Medicine and Surgery | 6 | G |  |
| CIT423015 | CAMP 2：从手术数据科学到 AI 世界模型 | CAMP 2 – From Surgical Data Science to AI World Models | 6 | G |  |
| CIT423008 | 计算机辅助介入与治疗 | Computer-Assisted Interventions & Therapy | 5 | G |  |
| IN2022 | 信息技术在医学中的应用 II | Informatikanwendungen in der Medizin II | 5 | G |  |
| IN2409 | 医学成像中的反问题 | Inverse Problems in Medical Imaging | 5 | G |  |
| CIT423009 | 医学多模态 AI | Multi-modal AI in Medicine | 5 | G |  |
| CIT423007 | 可信医学 AI | Trustworthy AI for Medicine | 5 | G |  |

### 研究与项目

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2169 | 指导研究 | Guided Research | 10 | G |  |
| IN3150 | 人工智能与机器人专题 | Ausgewählte Themen aus dem Bereich Künstliche Intelligenz und Robotik | 5 | G |  |

## H · 机械（Mechanics，至少 5 学分）

### 机器人

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| MW1860 | 在轨动力学与机器人 | On-Orbit Dynamics and Robotics | 3 | H |  |
| WZ1339 | 农业机器人与自动化 | Robotics and Automation in Agriculture | 3 | H、I |  |
| MW0084 | 装配、搬运与工业机器人 | Montage, Handhabung und Industrieroboter | 5 | H | 机器人学里的机械臂，放到工厂里用 |

### 控制

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| CIT433050 | 非线性控制系统 | Nichtlineare Regelungssysteme | 5 | H、I |  |

### 自动驾驶与飞行器

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| ED150017 | 自动驾驶车辆基础 | Grundlagen Autonomer Fahrzeuge | 5 | H | 把对象从机械臂换成车，H 区里和必修接得最紧 |
| ED150039 | 自动驾驶车辆：运动规划与决策 | Autonomous Vehicles: Motion Planning & Decision Making | 5 | H | 接着运动学和决策两门课，讲车怎么选路 |
| ED150018 | 实用自动驾驶车辆的开发与设计 | Entwicklung und Design nützlicher autonomer Fahrzeuge | 3 | H |  |
| MW2352 | 汽车驾驶辅助系统 | Fahrerassistenzsysteme im Kraftfahrzeug | 5 | H | 只在规章附件里，在线目录没有 |
| MW1911 | 车辆工程基础 | Grundlagen der Fahrzeugtechnik | 5 | H |  |
| MW0837 | 飞行控制基础 | Fundamentals of Flight Control | 5 | H |  |
| LRG6302 | 微型飞行器入门 | Introduction to Micro Air Vehicles | 3 | H |  |
| MW2261 | 空间通信与运行 | Space Communication & Operations | 3 | H、I |  |

### 自动化与机电

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| MW1902 | 自动化技术 | Automatisierungstechnik | 5 | H |  |
| MW0262 | 自动化技术实践课 | Praktikum Automatisierungstechnik | 4 | H |  |
| MW0038 | 机电设备技术 | Mechatronische Gerätetechnik | 5 | H |  |
| MW2466 | 自动化中的电驱动：选型与设计 | Elektrische Antriebstechnik in der Automatisierungstechnik - Auswahl und Auslegung | 3 | H |  |
| MW0080 | 微型传感器与执行器 | Mikrotechnische Sensoren/Aktoren | 5 | H |  |
| EI04021 | 机电系统仿真 | Simulation mechatronischer Systeme | 5 | H |  |

### 医疗

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| MW1922 | 测量技术与医疗辅助系统 | Messtechnik und medizinische Assistenzsysteme | 5 | H |  |
| MW1817 | 生物力学：基础与建模 | Biomechanik - Grundlagen und Modellbildung | 5 | H |  |

### 机械与设计

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| MW0003 | 产品开发方法 | Methods of Product Development | 5 | H |  |
| WZ8101 | 仿生学 | Bionik | 5 | H |  |
| MW0612 | 有限元 | Finite Elemente | 5 | H |  |
| MW0620 | 非线性有限元方法 | Nichtlineare Finite-Element-Methoden | 5 | H |  |
| MW0850 | 非线性连续介质力学 | Nichtlineare Kontinuumsmechanik | 5 | H |  |
| ED160053 | 结构动力学数值方法 | Numerische Methoden in der Strukturdynamik | 5 | H |  |
| MW0085 | 多学科设计优化 | Multidisciplinary Design Optimization | 5 | H |  |

## I · 系统与控制（Systems and Control，至少 5 学分）

### 机器人

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| CIT433034 | 高级多指机器人手：灵巧操作与学习 | Advanced Multi-Fingered Robotic Hands: Dextrous Manipulation and Learning AI | 3 | I |  |
| IN2376 | 高级机器人控制与学习 | Advanced Robot Control and Learning | 6 | I |  |
| CIT433037 | 高级机器人学习与决策 | Advanced Robot Learning and Decision-Making | 5 | I |  |
| MW2388 | 应用仿生机器人学 | Angewandte Biorobotik | 6 | I |  |
| CIT436000 | 足式机器人 | Beinroboter | 5 | I |  |
| EI7263 | 人形机器人的仿生学习 | Biologically-Inspired Learning for Humanoid Robots | 6 | I |  |
| IN2222 | 认知系统 | Cognitive Systems | 5 | I |  |
| LRG6301 | ROS 入门 | Einführung in ROS (Robot Operating System) | 3 | I |  |
| EI7623 | 机器人系统的高级感知 | Fortgeschrittene Konzepte der Wahrnehmung für Robotersysteme | 3 | I |  |
| IN2371 | 以人为中心的机器人学基础 | Fundamentals of Human-Centered Robotics | 6 | I |  |
| EI7210 | 人形机器人系统 | Humanoid Robotic Systems | 6 | I | 人形机器人，把几门必修用在一起 |
| EI7231 | 人形机器人传感器与执行器 | Humanoid Sensors and Actuators | 6 | I |  |
| CIT433039 | 有嗅觉的智能机器人 | Intelligent Robots with a Sense of Smell | 7 | I |  |
| CIT3330000 | 移动机器人入门 | Introduction to Mobile Robotics | 6 | I | 必修主要讲机械臂，这门补上会走的机器人 |
| IN2404 | 移动机器人 | Mobile Robotics | 5 | I | 只在规章附件里，在线目录没有 |
| CIT4330000 | 软体机器人入门 | Introduction to Soft Robotics | 6 | I |  |
| ED110071 | 研讨课：机器人学中的 AI 与机器学习趋势 | Master Seminar - Artificial Intelligence und Machine Learning Trends in der Robotik | 3 | I |  |
| CIT4330007 | 足式机器人建模与控制 | Modelling and Control of Legged Robots | 6 | I |  |
| EI7408 | 基于多传感器的机器人动态操作 | Multi-Sensory Based Robot Dynamic Manipulation | 6 | I |  |
| IN2308 | 人机交互机器人的编程与控制 | Programmierung und Regelung für Mensch-Roboterinteraktion | 5 | I |  |
| IN2373 | 现代轻型机器人的控制 | Regelung moderner Leichtbauroboter | 3 | I |  |
| IN2138 | 机器人运动规划 | Robot Motion Planning | 5 | I | **已做**；机器人学之后最自然的下一门：怎么绕开障碍 |
| CIT433059 | 空间人机交互 | Spatial Human-Robot Interaction | 6 | I |  |

### 控制

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| MW1420 | 高级控制 | Advanced Control | 5 | I |  |
| CIT4330014 | 机器人控制：从最优控制到强化学习 | Control for Robotics: from Optimal Control to Reinforcement Learning | 6 | I | 官方有效期到 2027 夏季学期，接替它的是 EI70140 |
| IN2383 | 信息物理系统的形式化方法 | Formale Methoden für Cyber-Physical Systems | 5 | I |  |
| IN2305 | 信息物理系统 | Cyber-Physical Systems | 6 | I |  |
| CIT433060 | 模型预测控制 | Model Predictive Control | 3 | I |  |
| MW0573 | 现代控制方法 | Moderne Methoden der Regelungstechnik | 4 | I |  |
| MW0538 | 现代控制方法 1 | Moderne Methoden der Regelungstechnik 1 | 5 | I | 学完 PID 之后，再往上走一门控制 |
| MW0539 | 现代控制方法 2 | Moderne Methoden der Regelungstechnik 2 | 5 | I |  |
| MW1808 | 非线性控制 | Nonlinear Control | 5 | I |  |
| EI70140 | 最优控制与决策 | Optimal Control and Decision Making | 5 | I | **已做**；把控制和强化学习接在一起 |
| EI5111 | 控制工程 2 | Regelungs- und Steuerungstechnik 2 | 5 | I |  |
| ED140014 | 控制工程 | Regelungstechnik | 5 | I |  |
| MW1340 | 在微控制器上实现控制器 | Reglerimplementierung auf Mikrocontrollern | 4 | I |  |
| MW1325 | 自主系统的控制 | Steuerung autonomer Systeme | 5 | I |  |
| EI7391 | 网络化控制系统 | Vernetzte Regelungssysteme | 5 | I |  |

### 视觉与三维

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2210 | 计算机视觉中的跟踪与检测 | Tracking and Detection in Computer Vision | 7 | I |  |

### 机器学习

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| CIT4330017 | 可信机器学习系统 | Trustworthy Machine Learning Systems | 3 | I |  |
| CIT433031 | 电子设计自动化与制造中的机器学习 | Machine Learning for Electronic Design Automation and Manufacturing | 5 | I |  |

### 自动驾驶与飞行器

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| ED150047 | 自动驾驶感知 | AV Perception | 5 | I |  |
| MW1619 | 赛车技术 | Rennsporttechnik | 3 | I |  |
| IN2318 | 飞行机器人自主导航 | Autonomous Navigation for Flying Robots | 2 | I |  |
| LRG6300 | 自主系统 | Autonome Systeme | 5 | I |  |
| EI74371 | 自主系统技术 | Technik autonomer Systeme | 6 | I |  |

### 自动化与机电

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| EI0610 | 电驱动：基础与应用 | Elektrische Antriebe - Grundlagen und Anwendungen | 5 | I |  |
| EI7495 | 电动汽车的电力电子与驱动 | Power Electronics and Drives for Electric Vehicles | 5 | I |  |
| EI7417 | 项目课：驱动系统与电力电子 | Project Course Drive Systems and Power Electronics | 6 | I |  |
| EI71107 | 电动出行中的智能方法 | Intelligente Verfahren in der Elektromobilität | 5 | I |  |
| IN2061 | 数字信号处理入门 | Einführung in die digitale Signalverarbeitung | 7 | I |  |
| ED180013 | 能源信息学 | Energie Informatik | 5 | I |  |
| MW0141 | 基于模型的系统工程 | Model Based Systems Engineering | 3 | I |  |

### 软件与计算

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| EI70630 | 软硬件协同设计 | HW/SW Codesign | 5 | I |  |
| CIT3330001 | 新兴计算技术入门 | Introduction to Emerging Computing Technologies | 5 | I |  |

### 医疗

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2292 | 手术机器人入门 | Introduction to Surgical Robotics | 6 | I |  |
| EI70270 | 神经假体 | Neuroprosthetics | 5 | I |  |
| IN2405 | 神经假体：人工肢体 | Neuroprosthetics: Artificial Limbs | 5 | I |  |

### 研究与项目

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN2257 | 附加硕士实践课 | Zusätzliches Master-Praktikum | 10 | I |  |
| CIT433025 | 6G 通信技术的创业机会（讲座系列） | Entrepreneurial Opportunities in 6G Communication Network Technologies (Lecture Series) | 5 | I |  |

## J · 跨专业基础（Überfachliche Grundlagen，至少 6 学分）

### 写作与论文

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN9036 | 论文写作指导 | Master Your Thesis! | 4 | J | 写论文那学期正好用得上 |
| CLA10412 | 技术写作 | Technical Writing (Engineer Your Text!) | 1 | J |  |
| SZ0453 | 英语：科学报告与写作 C2 | Englisch - Scientific Presentation and Writing C2 | 3 | J |  |
| SZ0406 | 英语：撰写研究论文 C2 | Englisch - Writing Academic Research Papers C2 | 3 | J |  |
| SZ0346 | 德语 C1.2：科研与职业沟通 | Deutsch als Fremdsprache C1.2 - Professionell kommunizieren in Wissenschaft und Beruf | 3 | J |  |

### 伦理与法律

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| IN9010 | 科学与伦理研讨课 | Seminar Wissenschaft und Ethik | 4 | J |  |
| IN9003 | 信息法 | Informatikrecht | 3 | J | 只在规章附件里，在线目录没有 |
| SOT87317 | 人工智能伦理 | Ethics in Artificial Intelligence | 3 | J |  |
| SOT86062 | 人工智能监管与法律（3 学分版） | AI Regulation & Law (3 ECTS) | 3 | J |  |
| SOT82531 | 人工智能的法律基础 | Rechtliche Grundlagen Künstlicher Intelligenz | 6 | J |  |
| SOT86051 | 可解释人工智能研讨课 | Explainable AI -- A Comprehensive Seminar on Transparent and Ethical AI | 6 | J |  |
| SOT56307 | 人工智能哲学：关键文本 | Philosophie der Künstlichen Intelligenz: Schlüsseltexte | 6 | J |  |

### 创业与管理

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| WI000159 | 商业计划基础 | Business Plan - Basic Course (Business Idea and Market) | 3 | J | 只在规章附件里，在线目录没有 |
| MGT000159 | 创业启动：商业计划基础 | Start-up Launchpad - Business Plan Basics | 6 | J |  |
| IN9006 | 软件小企业创业 | Entrepreneurship for Small Software-oriented Enterprises | 2 | J |  |
| IN9017 | 创办企业 | Existenzgründung | 4 | J |  |
| MW2245 | Think. Make. Start. | Think. Make. Start. | 6 | J |  |
| IN9011 | 项目管理研讨课 | Seminar Projektmanagement | 4 | J |  |
| IN9009 | 自我管理与领导 | Sich und andere führen | 4 | J |  |
| IN9028 | 助教教学培训 | Didaktisches und pädagogisches Training für Tutoren | 4 | J |  |

### 认知与思维

| 编号 | 课程 | 官方名 | 学分 | 区 | 说明 |
|---|---|---|---|---|---|
| CLA20803 | 认知科学：思考、认识与知识 | Cognitive Science: Denken, Erkennen und Wissen | 2 | J |  |
| ED0141 | 逻辑 | Logik | 5 | J |  |
