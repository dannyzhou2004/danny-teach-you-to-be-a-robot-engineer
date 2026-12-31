RCI.gloss([
  { k: ['自由度'], t: '自由度', en: 'degree of freedom (DoF)', de: 'Freiheitsgrad', d: '要把一个系统摆成确定的样子，最少需要几个互相独立的数。' },
  { k: ['位形', '构型'], t: '位形', en: 'configuration', de: 'Konfiguration', d: '机器人全身摆成什么样的一组数：身体在哪、朝哪、各关节转到多少。' },
  { k: ['浮动基座'], t: '浮动基座', en: 'floating base', de: 'schwebende Basis', d: '机器人的身体没有固定在地上，它自己的位置和朝向也是要说明的量。' },
  { k: ['任务空间'], t: '任务空间', en: 'task space', de: 'Aufgabenraum', d: '描述任务用的那组量，例如手的位置和朝向。' },
  { k: ['冗余'], t: '冗余', en: 'redundancy', de: 'Redundanz', d: '关节能变的数比任务要求的数多；多出来的部分可以换个姿势而手不动。' },
  { k: ['欠驱动'], t: '欠驱动', en: 'underactuation', de: 'Unteraktuierung', d: '电机数比自由度少，有些量没法直接用电机推动。' },
  { k: ['重心', '质心'], t: '重心（质心）', en: 'center of mass', de: 'Schwerpunkt', d: '按质量加权的平均位置。整个机器人的运动里，它只听外力的。' },
  { k: ['接触力'], t: '接触力', en: 'contact force', de: 'Kontaktkraft', d: '两个东西碰在一起时互相给对方的力，例如地面给脚、杯子给手指。' },
  { k: ['摩擦系数'], t: '摩擦系数', en: 'coefficient of friction', de: 'Reibungskoeffizient', d: '记作 μ，没有单位。沿表面方向的摩擦力最多是垂直压力的 μ 倍。' },
  { k: ['移动操作'], t: '移动操作', en: 'mobile manipulation', de: 'mobile Manipulation', d: '机器人一边移动身体一边用手干活。' },
  { k: ['行走'], t: '行走', en: 'locomotion', de: 'Lokomotion', d: '机器人让自己的身体从一处到另一处，用腿或者轮子。' },
  { k: ['逆运动学'], t: '逆运动学', en: 'inverse kinematics', de: 'inverse Kinematik', d: '已知手要到哪里，反过来求各关节角。' },
  { k: ['旋转矩阵'], t: '旋转矩阵', en: 'rotation matrix', de: 'Rotationsmatrix', d: '一个 3×3（平面里 2×2）的表，各列是转动后的坐标轴在原坐标系里的方向。' },
  { k: ['欧拉角'], t: '欧拉角', en: 'Euler angles', de: 'Eulerwinkel', d: '用三次绕轴转动的角度记姿态，常见的是横滚、俯仰、偏航。' },
  { k: ['万向锁'], t: '万向锁', en: 'gimbal lock', de: 'Gimbal Lock', d: '欧拉角在某个中间角处有两个角变成同一个效果，少掉一个可调方向。' },
  { k: ['轴角'], t: '轴角', en: 'axis-angle', de: 'Achse-Winkel-Darstellung', d: '用一根单位轴和一个转角描述姿态。' },
  { k: ['叉乘'], t: '叉乘', en: 'cross product', de: 'Kreuzprodukt', d: '两个向量得到一个与两者都垂直的向量。' },
  { k: ['反对称矩阵'], t: '反对称矩阵', en: 'skew-symmetric matrix', de: 'schiefsymmetrische Matrix', d: '转置等于自己取负的矩阵；乘向量等于做一次叉乘。' },
  { k: ['so(3)'], t: 'so(3)', en: 'so(3)', de: 'so(3)', d: '全体 3×3 反对称矩阵，对应角速度。' },
  { k: ['矩阵指数', '指数映射'], t: '指数映射', en: 'exponential map', de: 'Exponentialabbildung', d: '把一个反对称矩阵乘角度变成旋转矩阵的运算。' },
  { k: ['Rodrigues 公式'], t: 'Rodrigues 公式', en: "Rodrigues' formula", de: 'Rodrigues-Formel', d: '由单位轴和角度直接写出旋转矩阵的公式。' },
  { k: ['螺旋运动'], t: '螺旋运动', en: 'screw motion', de: 'Schraubbewegung', d: '绕一根轴转动的同时沿这根轴平移。' },
  { k: ['速度螺旋'], t: '速度螺旋', en: 'twist', de: 'Twist / Geschwindigkeitsschraube', d: '把原点处的线速度和角速度合成的 6 个数。' },
  { k: ['se(3)'], t: 'se(3)', en: 'se(3)', de: 'se(3)', d: '装着角速度和线速度的 4×4 矩阵的全体，对应速度螺旋。' },
  { k: ['余向量'], t: '余向量', en: 'covector', de: 'Kovektor', d: '与向量配对得到一个数的量，例如力；换坐标时用 A 的逆转置。' },
  { k: ['张量'], t: '张量', en: 'tensor', de: 'Tensor', d: '按固定规则随坐标变换的数表，惯量、刚度是两个下标的张量。' },
  { k: ['度量'], t: '度量', en: 'metric', de: 'Metrik', d: '规定长度怎么算的正定矩阵。' },
  { k: ['惯量矩阵'], t: '惯量矩阵', en: 'inertia matrix', de: 'Trägheitsmatrix', d: '把速度变成动能的矩阵，也把加速度变成力。' },
  { k: ['加权伪逆'], t: '加权伪逆', en: 'weighted pseudo-inverse', de: 'gewichtete Pseudoinverse', d: '按给定度量挑最小解的伪逆。' },
  { k: ['伪逆'], t: '伪逆', en: 'pseudo-inverse', de: 'Pseudoinverse', d: '方程解不止一个时，挑出长度最短那个解的矩阵。' },
  { k: ['手上惯量'], t: '手上惯量', en: 'task-space (operational space) inertia', de: 'aufgabenbezogene Trägheitsmatrix', d: '把手的速度变成动能的矩阵 Λ。' },
  { k: ['雅可比'], t: '雅可比矩阵', en: 'Jacobian', de: 'Jacobi-Matrix', d: '把关节速度换成手速度的矩阵。' },
  { k: ['奇异'], t: '奇异', en: 'singularity', de: 'Singularität', d: '雅可比降秩的姿势，某些手速做不出来。' }
  ,{ k: ['零空间'], t: '零空间', en: 'null space', de: 'Nullraum', d: '让任务量不变的全部关节速度，也就是雅可比乘它等于零的那些。' }
  ,{ k: ['阻尼伪逆'], t: '阻尼伪逆', en: 'damped least squares', de: 'gedämpfte Pseudoinverse', d: '在伪逆里加一个阻尼项，奇异附近关节速度不会爆掉。' }
  ,{ k: ['ZMP', '零力矩点'], t: '零力矩点', en: 'zero moment point', de: 'Nullmomentenpunkt', d: '地面合力的作用点：绕它的水平合力矩为零。' }
  ,{ k: ['IBVS'], t: '图像伺服', en: 'image-based visual servoing', de: 'bildbasierte Regelung', d: '直接用画面上的误差来控制相机或手的运动。' }
  ,{ k: ['PBVS'], t: '位姿伺服', en: 'position-based visual servoing', de: 'positionsbasierte Regelung', d: '先从图像算出位姿，再按位姿误差控制。' }
]);
