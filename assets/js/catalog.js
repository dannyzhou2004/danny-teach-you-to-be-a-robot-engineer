/* 全站课程目录：首页、复习页、脚手架都读这一份。
   依据：FPSO M.Sc. Robotics, Cognition, Intelligence，2024-01-30 版，附件 1（适用于 2024 夏季学期起入学）。
   status: 'ready' = courses/<id>/ 已上线；'planned' = 首页显示灰色卡片。
   选修课在文件后半：electives 是清单（全部灰色），open 是指定要做的。步骤见 docs/ADD-ELECTIVE.md */
window.CATALOG = {
  source: { name: 'FPSO RCI（2024-01-30 版）附件 1', url: 'https://www.tum.de/fileadmin/user_upload_87/gi32rab/Robotics_Cognition_Intelligence_MA_Neufassung_30012024.pdf' },
  areas: {
    A: { t: '机器人学', de: 'Robotics', kind: '必修（二选一）' },
    B: { t: '认知', de: 'Cognition', kind: '必修' },
    C: { t: '智能自主系统', de: 'Intelligent Autonomous Systems', kind: '必修' },
    D: { t: '研讨课', de: 'Seminar', kind: '必修' },
    E: { t: '实践课', de: 'Praktikum', kind: '必修' },
    F: { t: '硕士论文', de: 'Master’s Thesis', kind: '必修' },
    G: { t: '计算', de: 'Computation', kind: '选修', need: '至少 5 学分' },
    H: { t: '机械', de: 'Mechanics', kind: '选修', need: '至少 5 学分' },
    I: { t: '系统与控制', de: 'Systems and Control', kind: '选修', need: '至少 5 学分' },
    J: { t: '跨专业基础', de: 'Überfachliche Grundlagen', kind: '选修', need: '至少 6 学分' }
  },
  /* sem: W 冬 / S 夏 / WS 都有 */
  courses: [
    { id: 'in2406', code: 'IN2406', area: 'C', t: '人工智能基础', en: 'Fundamentals of Artificial Intelligence', ects: 6, sws: '3+2', sem: 'W', exam: '笔试 90–150 分钟', lang: '英', color: '#7a3fc2', status: 'ready', art: 'tree', d: '让机器自己做决定：搜索、约束、逻辑、概率推理，到马尔可夫决策和强化学习。', li: ['每个算法都能单步执行，看它先看哪里、为什么', '手算型考题：完整表格 + 换数字再练'] },
    { id: 'in2064', code: 'IN2064', area: 'C', t: '机器学习', en: 'Machine Learning', ects: 8, sws: '4+2', sem: 'W', exam: '笔试 120–180 分钟', lang: '英', color: '#b36a00', status: 'ready', art: 'fit', d: '从数据里学规律：概率、回归、分类、SVM、高斯过程、神经网络、EM 和降维。', li: ['拖数据点，看模型当场重新训练', '推导一步不跳，矩阵求导用到时再讲'] },
    { id: 'in2067', code: 'IN2067', area: 'A', t: '机器人学', en: 'Robotics', ects: 6, sws: '3+2', sem: 'W', exam: '笔试 90–150 分钟', lang: '英', color: '#1f5fe0', status: 'ready', art: 'arm', either: 1, d: '把一台机械臂变成数学模型：坐标系、DH、正逆运动学、动力学，最后用 PID 控制位置和力。', li: ['3D 机械臂随手转，公式里的每个量都指得出来', 'Craig 约定，贴合官方教材'] },
    { id: 'ed160028', code: 'ED160028', area: 'A', t: '机器人动力学', en: 'Roboterdynamik / Robot Dynamics', ects: 6, sws: '4', sem: 'S', exam: '笔试 90 分钟', lang: '德 / 英', color: '#b3263f', status: 'ready', art: 'gear', either: 1, d: '机械学院的版本，更偏多体动力学：Jourdain 原理、驱动、冗余、轨迹规划和工作空间控制。', li: ['可拆看的机器人实物部件', '术语给全德文，课堂德英双语'] },
    { id: 'in2228', code: 'IN2228', area: 'B', t: '计算机视觉 II：三维视觉', en: 'Computer Vision II: Multiple View Geometry (3D Computer Vision)', ects: 8, sws: '4+2', sem: 'S', exam: '笔试 120–180 分钟', lang: '英', color: '#0f8f6b', status: 'ready', art: 'cam', d: '从几张照片算出相机怎么动、世界长什么样：对极几何、八点算法、光束法平差、稠密重建。', li: ['3D 相机和光线都是真投影算出来的', '线性代数从秩和 SVD 重新讲起'] },
    { id: 'in2107', code: 'IN2107', area: 'D', t: '硕士研讨课', en: 'Master-Seminar', ects: 5, sws: '2', sem: 'WS', exam: '论文 + 报告', lang: '德 / 英', color: '#0b7285', status: 'ready', art: 'paper', d: '读论文、找文献、写 7–14 页综述、上台讲并接受提问，每一步拆开练。', li: ['引用网络、检索式、对比矩阵都能动手', '题目由各教席给，这里教通用能力'] },
    { id: 'in2106', code: 'IN2106', area: 'E', t: '硕士实践课', en: 'Master-Praktikum', ects: 10, sws: '6', sem: 'WS', exam: '项目作业', lang: '德 / 英', color: '#c2410c', status: 'ready', art: 'proj', d: '一学期做出一个能跑的机器人项目：规划、Git、ROS 2、仿真、联调、测试和演示。', li: ['迷你项目可注入故障，练排查', '官方要求每人交 10–20 页，每组最多 5 人；课题由各组定'] },
    { id: 'in2320', code: 'IN2320', area: 'F', t: '硕士论文', en: 'Master’s Thesis', ects: 30, sws: '', sem: 'WS', exam: '论文', lang: '德 / 英', status: 'planned', d: '最后一学期的独立研究。写作和选题方法先看研讨课。' }
  ],
  /* 按开课学期排出的建议路线（不是官方课表） */
  path: {
    W: [['第 1 学期 · 冬', ['in2406', 'in2064', 'in2067']], ['第 2 学期 · 夏', ['in2228', 'in2107']], ['第 3 学期 · 冬', ['in2106']], ['第 4 学期 · 夏', ['in2320']]],
    S: [['第 1 学期 · 夏', ['in2228', 'ed160028']], ['第 2 学期 · 冬', ['in2406', 'in2064']], ['第 3 学期 · 夏', ['in2106', 'in2107']], ['第 4 学期 · 冬', ['in2320']]]
  }
};

/* —— 选修清单（默认全部灰色）——
   来源：TUMonline 在线课程树 2026/27 学年（2024 版规章，2026-12-23 查），加上规章附件 1 里有而在线树没有的 4 门。
   每行：[编号, 区, 学分, 中文名（我们的译名）, 官方名, 标记, 一句话说它有什么用（我们写的，非官方）]
   区：G 计算 / H 机械 / I 系统与控制 / J 跨专业；两个字母 = 两区都列了，学分只能算一次
   标记：a = 规章附件 1 里有；x = 附件 1 里有，但在线树里没有
   G、H、I 三区是全的（只去掉了学分认定用的占位条目）；J 区在线有 431 个模块，这里只挑了贴近本专业的 */
window.CATALOG.electivesSource = { name: 'TUMonline 课程树 2026/27', url: 'https://campus.tum.de/tumonline/wbstpcs.showSpoTree?pStpStpNr=5271', totalJ: 431 };
window.CATALOG.electives = {
  "机器人": [
    ['CIT433058', 'G', 3, '多机器人探索中的机器学习', 'Machine Learning for Multi-Robot Exploration'],
    ['IN2068', 'GH', 3, '基于传感器的机器人操作与行走', 'Sensorgeführte Robotische Manipulation und Lokomotion'],
    ['IN2355', 'G', 5, '机器人三维视觉', 'Robotic 3D Vision', '', '把多视图几何直接用到机器人上'],
    ['MW1860', 'H', 3, '在轨动力学与机器人', 'On-Orbit Dynamics and Robotics'],
    ['WZ1339', 'HI', 3, '农业机器人与自动化', 'Robotics and Automation in Agriculture'],
    ['MW0084', 'H', 5, '装配、搬运与工业机器人', 'Montage, Handhabung und Industrieroboter', 'a', '机器人学里的机械臂，放到工厂里用'],
    ['CIT433034', 'I', 3, '高级多指机器人手：灵巧操作与学习', 'Advanced Multi-Fingered Robotic Hands: Dextrous Manipulation and Learning AI'],
    ['IN2376', 'I', 6, '高级机器人控制与学习', 'Advanced Robot Control and Learning'],
    ['CIT433037', 'I', 5, '高级机器人学习与决策', 'Advanced Robot Learning and Decision-Making'],
    ['MW2388', 'I', 6, '应用仿生机器人学', 'Angewandte Biorobotik'],
    ['CIT436000', 'I', 5, '足式机器人', 'Beinroboter'],
    ['EI7263', 'I', 6, '人形机器人的仿生学习', 'Biologically-Inspired Learning for Humanoid Robots'],
    ['IN2222', 'I', 5, '认知系统', 'Cognitive Systems', 'a'],
    ['LRG6301', 'I', 3, 'ROS 入门', 'Einführung in ROS (Robot Operating System)'],
    ['EI7623', 'I', 3, '机器人系统的高级感知', 'Fortgeschrittene Konzepte der Wahrnehmung für Robotersysteme'],
    ['IN2371', 'I', 6, '以人为中心的机器人学基础', 'Fundamentals of Human-Centered Robotics'],
    ['EI7210', 'I', 6, '人形机器人系统', 'Humanoid Robotic Systems', 'a', '人形机器人，把几门必修用在一起'],
    ['EI7231', 'I', 6, '人形机器人传感器与执行器', 'Humanoid Sensors and Actuators'],
    ['CIT433039', 'I', 7, '有嗅觉的智能机器人', 'Intelligent Robots with a Sense of Smell'],
    ['CIT3330000', 'I', 6, '移动机器人入门', 'Introduction to Mobile Robotics', '', '必修主要讲机械臂，这门补上会走的机器人'],
    ['IN2404', 'I', 5, '移动机器人', 'Mobile Robotics', 'x'],
    ['CIT4330000', 'I', 6, '软体机器人入门', 'Introduction to Soft Robotics'],
    ['ED110071', 'I', 3, '研讨课：机器人学中的 AI 与机器学习趋势', 'Master Seminar - Artificial Intelligence und Machine Learning Trends in der Robotik'],
    ['CIT4330007', 'I', 6, '足式机器人建模与控制', 'Modelling and Control of Legged Robots'],
    ['EI7408', 'I', 6, '基于多传感器的机器人动态操作', 'Multi-Sensory Based Robot Dynamic Manipulation'],
    ['IN2308', 'I', 5, '人机交互机器人的编程与控制', 'Programmierung und Regelung für Mensch-Roboterinteraktion'],
    ['IN2373', 'I', 3, '现代轻型机器人的控制', 'Regelung moderner Leichtbauroboter'],
    ['IN2138', 'I', 5, '机器人运动规划', 'Robot Motion Planning', 'a', '机器人学之后最自然的下一门：怎么绕开障碍'],
    ['CIT433059', 'I', 6, '空间人机交互', 'Spatial Human-Robot Interaction']
  ],
  "控制": [
    ['MW1420', 'I', 5, '高级控制', 'Advanced Control'],
    ['CIT4330014', 'I', 6, '机器人控制：从最优控制到强化学习', 'Control for Robotics: from Optimal Control to Reinforcement Learning', '', '官方有效期到 2027 夏季学期，接替它的是 EI70140'],
    ['IN2383', 'I', 5, '信息物理系统的形式化方法', 'Formale Methoden für Cyber-Physical Systems'],
    ['IN2305', 'I', 6, '信息物理系统', 'Cyber-Physical Systems', 'a'],
    ['CIT433060', 'I', 3, '模型预测控制', 'Model Predictive Control'],
    ['MW0573', 'I', 4, '现代控制方法', 'Moderne Methoden der Regelungstechnik'],
    ['MW0538', 'I', 5, '现代控制方法 1', 'Moderne Methoden der Regelungstechnik 1', 'a', '学完 PID 之后，再往上走一门控制'],
    ['MW0539', 'I', 5, '现代控制方法 2', 'Moderne Methoden der Regelungstechnik 2'],
    ['CIT433050', 'HI', 5, '非线性控制系统', 'Nichtlineare Regelungssysteme'],
    ['MW1808', 'I', 5, '非线性控制', 'Nonlinear Control'],
    ['EI70140', 'I', 5, '最优控制与决策', 'Optimal Control and Decision Making', '', '把控制和强化学习接在一起'],
    ['EI5111', 'I', 5, '控制工程 2', 'Regelungs- und Steuerungstechnik 2'],
    ['ED140014', 'I', 5, '控制工程', 'Regelungstechnik'],
    ['MW1340', 'I', 4, '在微控制器上实现控制器', 'Reglerimplementierung auf Mikrocontrollern'],
    ['MW1325', 'I', 5, '自主系统的控制', 'Steuerung autonomer Systeme'],
    ['EI7391', 'I', 5, '网络化控制系统', 'Vernetzte Regelungssysteme']
  ],
  "视觉与三维": [
    ['IN2389', 'G', 8, '高级深度学习与视觉：动态视觉', 'Advanced Deep Learning for Computer Vision: Dynamic Vision'],
    ['IN2390', 'G', 8, '高级深度学习与视觉：视觉计算', 'Advanced Deep Learning for Computer Vision: Visual Computing'],
    ['IN2018', 'G', 6, '增强现实', 'Augmented Reality'],
    ['IN2124', 'G', 5, '成像与可视化的基础数学方法', 'Basic Mathematical Methods for Imaging and Visualization'],
    ['IN2246', 'G', 8, '计算机视觉 I：变分方法', 'Computer Vision I: Variational Methods'],
    ['IN2375', 'G', 6, '计算机视觉 III：检测、分割与跟踪', 'Computer Vision III: Detection, Segmentation, and Tracking', '', '让机器人认出东西、跟住东西，补上必修没有的识别部分'],
    ['IN2133', 'G', 4, '计算机视觉基础', 'Grundlagen von Computer Vision'],
    ['IN2369', 'G', 6, '工业图像处理', 'Industrielle Bildverarbeitung'],
    ['IN2245', 'G', 8, '计算机视觉中的组合优化', 'Kombinatorische Optimierung in Computer Vision'],
    ['IN2357', 'G', 5, '计算机视觉中的机器学习', 'Machine Learning for Computer Vision'],
    ['IN2392', 'G', 6, '三维几何的机器学习', 'Machine Learning for 3D Geometry'],
    ['IN2026', 'G', 5, '可视数据分析', 'Visual Data Analytics', 'a'],
    ['IN2123', 'G', 5, '三维计算机视觉 II', '3D Computer Vision II'],
    ['IN2354', 'G', 6, '3D 扫描与动作捕捉', '3D Scanning & Motion Capture', 'a'],
    ['IN2111', 'G', 6, '三维用户界面', '3D User Interfaces'],
    ['IN2210', 'I', 7, '计算机视觉中的跟踪与检测', 'Tracking and Detection in Computer Vision']
  ],
  "机器学习": [
    ['IN2346', 'G', 6, '深度学习入门', 'Introduction to Deep Learning', 'a', '接着机器学习里的神经网络往下讲'],
    ['CIT433027', 'G', 8, '面向机器人的高级深度学习', 'Advanced Deep Learning for Robotics'],
    ['CIT323007', 'G', 6, '数据科学实践入门', 'A Practical Introduction to Data Science'],
    ['CIT4230003', 'G', 3, '高级机器学习：深度生成模型', 'Advanced Machine Learning: Deep Generative Models'],
    ['CIT4230002', 'G', 5, '高级自然语言处理', 'Advanced Natural Language Processing'],
    ['IN2361', 'G', 6, '自然语言处理', 'Natural Language Processing'],
    ['IN2058', 'G', 5, '基于知识的方法及其应用', 'Anwendungen Wissenbasierter Methoden'],
    ['EI7649', 'G', 6, '近似动态规划与强化学习', 'Approximate Dynamic Programming and Reinforcement Learning'],
    ['IN2028', 'G', 5, '商业分析与机器学习', 'Business Analytics and Machine Learning'],
    ['IN2410', 'G', 8, '因果推断', 'Causality'],
    ['CIT433021', 'G', 5, '基础模型原理', 'Fundamentals of Foundation Models'],
    ['CIT4330001', 'G', 5, '机器学习与信息安全', 'Machine Learning and IT-Security'],
    ['EI70360', 'G', 5, '机器学习与优化', 'Machine Learning and Optimization'],
    ['IN2323', 'G', 5, '图与序列数据的机器学习', 'Machine Learning for Graphs and Sequential Data'],
    ['CIT4230004', 'G', 8, '学习的统计学基础', 'Statistical Foundations of Learning'],
    ['CIT4330017', 'I', 3, '可信机器学习系统', 'Trustworthy Machine Learning Systems'],
    ['CIT433031', 'I', 5, '电子设计自动化与制造中的机器学习', 'Machine Learning for Electronic Design Automation and Manufacturing']
  ],
  "自动驾驶与飞行器": [
    ['IN2356', 'G', 3, '自动驾驶', 'Autonomes Fahren'],
    ['ED150017', 'H', 5, '自动驾驶车辆基础', 'Grundlagen Autonomer Fahrzeuge', '', '把对象从机械臂换成车，H 区里和必修接得最紧'],
    ['ED150039', 'H', 5, '自动驾驶车辆：运动规划与决策', 'Autonomous Vehicles: Motion Planning & Decision Making', '', '接着运动学和决策两门课，讲车怎么选路'],
    ['ED150018', 'H', 3, '实用自动驾驶车辆的开发与设计', 'Entwicklung und Design nützlicher autonomer Fahrzeuge'],
    ['ED150047', 'I', 5, '自动驾驶感知', 'AV Perception'],
    ['MW2352', 'H', 5, '汽车驾驶辅助系统', 'Fahrerassistenzsysteme im Kraftfahrzeug', 'x'],
    ['MW1911', 'H', 5, '车辆工程基础', 'Grundlagen der Fahrzeugtechnik'],
    ['MW1619', 'I', 3, '赛车技术', 'Rennsporttechnik'],
    ['MW0837', 'H', 5, '飞行控制基础', 'Fundamentals of Flight Control'],
    ['LRG6302', 'H', 3, '微型飞行器入门', 'Introduction to Micro Air Vehicles'],
    ['IN2318', 'I', 2, '飞行机器人自主导航', 'Autonomous Navigation for Flying Robots'],
    ['LRG6300', 'I', 5, '自主系统', 'Autonome Systeme'],
    ['EI74371', 'I', 6, '自主系统技术', 'Technik autonomer Systeme'],
    ['MW2261', 'HI', 3, '空间通信与运行', 'Space Communication & Operations']
  ],
  "自动化与机电": [
    ['MW1902', 'H', 5, '自动化技术', 'Automatisierungstechnik', 'a'],
    ['MW0262', 'H', 4, '自动化技术实践课', 'Praktikum Automatisierungstechnik'],
    ['MW0038', 'H', 5, '机电设备技术', 'Mechatronische Gerätetechnik', 'a'],
    ['MW2466', 'H', 3, '自动化中的电驱动：选型与设计', 'Elektrische Antriebstechnik in der Automatisierungstechnik - Auswahl und Auslegung'],
    ['EI0610', 'I', 5, '电驱动：基础与应用', 'Elektrische Antriebe - Grundlagen und Anwendungen'],
    ['EI7495', 'I', 5, '电动汽车的电力电子与驱动', 'Power Electronics and Drives for Electric Vehicles'],
    ['EI7417', 'I', 6, '项目课：驱动系统与电力电子', 'Project Course Drive Systems and Power Electronics'],
    ['EI71107', 'I', 5, '电动出行中的智能方法', 'Intelligente Verfahren in der Elektromobilität'],
    ['MW0080', 'H', 5, '微型传感器与执行器', 'Mikrotechnische Sensoren/Aktoren'],
    ['EI04021', 'H', 5, '机电系统仿真', 'Simulation mechatronischer Systeme'],
    ['IN2061', 'I', 7, '数字信号处理入门', 'Einführung in die digitale Signalverarbeitung', 'a'],
    ['ED180013', 'I', 5, '能源信息学', 'Energie Informatik'],
    ['MW0141', 'I', 3, '基于模型的系统工程', 'Model Based Systems Engineering']
  ],
  "软件与计算": [
    ['IN2060', 'GI', 6, '实时系统', 'Echtzeitsysteme', 'a', '机器人程序为什么必须按时算完'],
    ['IN2010', 'G', 8, '建模与仿真', 'Modelling and Simulation', 'a'],
    ['IN2076', 'G', 6, '高级计算机体系结构', 'Advanced Computer Architecture', 'a'],
    ['IN2189', 'G', 5, '计算机体系结构与网络', 'Computer Architecture and Networks'],
    ['EI70630', 'I', 5, '软硬件协同设计', 'HW/SW Codesign'],
    ['CIT3330001', 'I', 5, '新兴计算技术入门', 'Introduction to Emerging Computing Technologies'],
    ['CIT323000', 'G', 6, 'C++ 编程概念', 'Concepts of C++ Programming'],
    ['IN1503', 'G', 5, '高级编程', 'Advanced Programming'],
    ['IN2309', 'G', 8, '软件工程高级专题', 'Advanced Topics of Software Engineering'],
    ['IN2081', 'G', 5, '软件工程中的模式', 'Muster in der Softwaretechnik'],
    ['IN2084', 'G', 5, '软件测试进阶', 'Fortgeschrittene Themen des Softwaretests'],
    ['IN2147', 'G', 5, '并行编程', 'Parallele Programmierung'],
    ['IN2098', 'G', 5, '移动分布式系统', 'Mobile verteilte Systeme'],
    ['IN2031', 'G', 6, '数据库系统的应用与实现', 'Einsatz und Realisierung von Datenbanksystemen'],
    ['IN2227', 'G', 5, '编译原理 I', 'Compilerbau I'],
    ['IN2041', 'G', 8, '自动机与形式语言', 'Automata and Formal Languages'],
    ['IN2178', 'G', 5, '信息安全工程', 'Security Engineering'],
    ['IN3470', 'G', 5, '安全与隐私专题', 'Ausgewählte Themen aus dem Bereich Sicherheit und Datenschutz'],
    ['IN2359', 'G', 5, '区块链系统工程', 'Blockchain-based Systems Engineering', 'a'],
    ['IN2161', 'G', 3, '支付网络', 'Netzwerke für den Zahlungsverkehr'],
    ['IN2241', 'G', 5, '社交计算', 'Social Computing'],
    ['IN2381', 'G', 5, '量子计算入门', 'Einführung in Quantum Computing'],
    ['IN2400', 'G', 5, '量子计算进阶', 'Fortgeschrittene Konzepte des Quantum Computing'],
    ['IN0019', 'G', 6, '数值编程', 'Numerisches Programmieren'],
    ['IN2005', 'G', 5, '科学计算 I', 'Scientific Computing I'],
    ['IN2001', 'G', 8, '科学计算算法', 'Algorithms for Scientific Computing'],
    ['IN2002', 'G', 4, '科学计算算法 II', 'Algorithms for Scientific Computing II'],
    ['IN2345', 'G', 5, '不确定性量化算法', 'Algorithmen für Uncertainty Quantification'],
    ['IN2236', 'G', 4, '虚拟物理：现代建模与计算机仿真', 'Virtuelle Physik: Moderne Modellierungstechnik und ihr Einsatz in der Computersimulation']
  ],
  "医疗": [
    ['IN2403', 'G', 5, '医学人工智能', 'Artificial Intelligence in Medicine'],
    ['IN2408', 'G', 5, '医学人工智能 II', 'Artificial Intelligence in Medicine II'],
    ['CIT423014', 'G', 6, 'CAMP 1：计算医学与外科中的 AI', 'CAMP 1 – AI in Computational Medicine and Surgery'],
    ['CIT423015', 'G', 6, 'CAMP 2：从手术数据科学到 AI 世界模型', 'CAMP 2 – From Surgical Data Science to AI World Models'],
    ['CIT423008', 'G', 5, '计算机辅助介入与治疗', 'Computer-Assisted Interventions & Therapy'],
    ['IN2022', 'G', 5, '信息技术在医学中的应用 II', 'Informatikanwendungen in der Medizin II'],
    ['IN2409', 'G', 5, '医学成像中的反问题', 'Inverse Problems in Medical Imaging'],
    ['CIT423009', 'G', 5, '医学多模态 AI', 'Multi-modal AI in Medicine'],
    ['CIT423007', 'G', 5, '可信医学 AI', 'Trustworthy AI for Medicine'],
    ['MW1922', 'H', 5, '测量技术与医疗辅助系统', 'Messtechnik und medizinische Assistenzsysteme'],
    ['IN2292', 'I', 6, '手术机器人入门', 'Introduction to Surgical Robotics'],
    ['EI70270', 'I', 5, '神经假体', 'Neuroprosthetics'],
    ['IN2405', 'I', 5, '神经假体：人工肢体', 'Neuroprosthetics: Artificial Limbs'],
    ['MW1817', 'H', 5, '生物力学：基础与建模', 'Biomechanik - Grundlagen und Modellbildung']
  ],
  "机械与设计": [
    ['MW0003', 'H', 5, '产品开发方法', 'Methods of Product Development', 'a'],
    ['WZ8101', 'H', 5, '仿生学', 'Bionik'],
    ['MW0612', 'H', 5, '有限元', 'Finite Elemente'],
    ['MW0620', 'H', 5, '非线性有限元方法', 'Nichtlineare Finite-Element-Methoden'],
    ['MW0850', 'H', 5, '非线性连续介质力学', 'Nichtlineare Kontinuumsmechanik'],
    ['ED160053', 'H', 5, '结构动力学数值方法', 'Numerische Methoden in der Strukturdynamik'],
    ['MW0085', 'H', 5, '多学科设计优化', 'Multidisciplinary Design Optimization']
  ],
  "研究与项目": [
    ['IN2169', 'G', 10, '指导研究', 'Guided Research', 'a'],
    ['IN2257', 'I', 10, '附加硕士实践课', 'Zusätzliches Master-Praktikum', 'a'],
    ['IN3150', 'G', 5, '人工智能与机器人专题', 'Ausgewählte Themen aus dem Bereich Künstliche Intelligenz und Robotik'],
    ['CIT433025', 'I', 5, '6G 通信技术的创业机会（讲座系列）', 'Entrepreneurial Opportunities in 6G Communication Network Technologies (Lecture Series)']
  ],
  "写作与论文": [
    ['IN9036', 'J', 4, '论文写作指导', 'Master Your Thesis!', 'a', '写论文那学期正好用得上'],
    ['CLA10412', 'J', 1, '技术写作', 'Technical Writing (Engineer Your Text!)'],
    ['SZ0453', 'J', 3, '英语：科学报告与写作 C2', 'Englisch - Scientific Presentation and Writing C2'],
    ['SZ0406', 'J', 3, '英语：撰写研究论文 C2', 'Englisch - Writing Academic Research Papers C2'],
    ['SZ0346', 'J', 3, '德语 C1.2：科研与职业沟通', 'Deutsch als Fremdsprache C1.2 - Professionell kommunizieren in Wissenschaft und Beruf']
  ],
  "伦理与法律": [
    ['IN9010', 'J', 4, '科学与伦理研讨课', 'Seminar Wissenschaft und Ethik', 'a'],
    ['IN9003', 'J', 3, '信息法', 'Informatikrecht', 'x'],
    ['SOT87317', 'J', 3, '人工智能伦理', 'Ethics in Artificial Intelligence'],
    ['SOT86062', 'J', 3, '人工智能监管与法律（3 学分版）', 'AI Regulation & Law (3 ECTS)'],
    ['SOT82531', 'J', 6, '人工智能的法律基础', 'Rechtliche Grundlagen Künstlicher Intelligenz'],
    ['SOT86051', 'J', 6, '可解释人工智能研讨课', 'Explainable AI -- A Comprehensive Seminar on Transparent and Ethical AI'],
    ['SOT56307', 'J', 6, '人工智能哲学：关键文本', 'Philosophie der Künstlichen Intelligenz: Schlüsseltexte']
  ],
  "创业与管理": [
    ['WI000159', 'J', 3, '商业计划基础', 'Business Plan - Basic Course (Business Idea and Market)', 'x'],
    ['MGT000159', 'J', 6, '创业启动：商业计划基础', 'Start-up Launchpad - Business Plan Basics'],
    ['IN9006', 'J', 2, '软件小企业创业', 'Entrepreneurship for Small Software-oriented Enterprises', 'a'],
    ['IN9017', 'J', 4, '创办企业', 'Existenzgründung'],
    ['MW2245', 'J', 6, 'Think. Make. Start.', 'Think. Make. Start.'],
    ['IN9011', 'J', 4, '项目管理研讨课', 'Seminar Projektmanagement'],
    ['IN9009', 'J', 4, '自我管理与领导', 'Sich und andere führen'],
    ['IN9028', 'J', 4, '助教教学培训', 'Didaktisches und pädagogisches Training für Tutoren']
  ],
  "认知与思维": [
    ['CLA20803', 'J', 2, '认知科学：思考、认识与知识', 'Cognitive Science: Denken, Erkennen und Wissen'],
    ['ED0141', 'J', 5, '逻辑', 'Logik']
  ]
};
/* 指定要做的选修课写在这里，首页的灰色卡片就变成彩色、可以点进去。例：
   in2346: { color: '#2f7d5b', sem: 'S', sws: '2+2', exam: '笔试 90–150 分钟', lang: '英' } */
window.CATALOG.open = {
  in2346: { color: '#a61e8c', sem: 'WS', exam: '笔试 90 分钟', lang: '英', art: 'net', d: '接着机器学习里的神经网络往下讲：怎么训练得动、怎么看图、怎么读一句话，直到让机器人认出杯子。', li: ['小网络在页面里当场训练，学习率调坏了马上看得见', '卷积、残差、注意力，每个尺寸和参数量都能手算', '每个部件写出 PyTorch 里对应的名字'] },
  in2138: { color: '#5c7a12', sem: 'S', exam: '笔试 75 分钟，闭卷', lang: '英', art: 'route', d: '让机器人自己找一条不撞东西的路，再用概率把传感器的误差补回来，走进陌生房间也能边走边画地图。', li: ['换障碍、改步长，看每种算法哪里会卡住', '卡尔曼滤波和粒子滤波，每一步都能手算', '最后把找路、定位、建图连成一次拿杯子'] },
  ei70140: { color: '#475b8a', sem: 'WS', exam: '笔试 90 分钟', lang: '德 / 英', art: 'ctrl', d: '算出每一刻该用多大力：动态规划、LQR、模型预测控制，再到从数据和试错里学。', li: ['全课围着一件小事：把小车停到杯子前', '每种方法都现场求解，改限制、加风，看它守不守得住', '模拟考有中文、英文、德文三种题面'] },
  in2375: { color: '#c2255c', sem: 'W', exam: '笔试 90 分钟', lang: '英', art: 'box', d: '从一张照片里圈出每只杯子、描出轮廓，再在视频里一直盯住它：被手挡一下，也认得还是那一只。', li: ['检测、分割、跟踪，每个分数都能手算', '拖动框和门槛，看漏掉谁、错认谁', '最后按延迟，把手伸到杯子将到的位置'] },
  in2068: { color: '#6b4f2a', sem: 'S', exam: '笔试 60 分钟', lang: '英', art: 'body', d: '全身一起干活：手端着杯子走直线，手肘让开障碍，两只手不较劲，脚和轮子把身体送到位。', li: ['几件事做不到全部时，先保要紧的那件', '捏多紧、脚放哪、会不会翻，都当场算给你看', '最后边看边拿，杯子被碰开也够得着'] },
  in2361: { color: '#3b3f9e', sem: 'W', exam: '笔试 120 分钟', lang: '英', art: 'talk', d: '让机器人听懂"把红杯子拿来，放在这儿"：切词、理结构、弄清"它"指谁，一直讲到大语言模型。', li: ['全课用同一批机器人指令，一章多听懂一层', '维特比、CKY、注意力，每张表都能一格格手算', '听不清、做不到时，机器人知道该问哪一句'] }
};
(K => { for (const topic in K.electives) for (const [code, areas, ects, t, en, mark = '', why = ''] of K.electives[topic]) { const id = code.toLowerCase(), o = K.open[id]; K.courses.push({ id, code, area: areas[0], areas, ects, t, en, topic, mark, why, status: o ? 'ready' : 'planned', ...o }); } })(window.CATALOG);
