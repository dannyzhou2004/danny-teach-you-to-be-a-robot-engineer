/* ED160028 模拟考 A：自编题，不是真题。90 分钟、90 分。 */
(function () {
  const R = String.raw;
  RCI.mock({
    title: '模拟考 A', min: 90, pts: 90,
    aids: '书写工具和课程统一发的公式摘要（照模块描述；以当年公告为准）。可用非编程计算器。取 g = 9.81 m/s²。',
    probs: [
      { t: '关节部件与减速器', te: 'Joint components and gearboxes', ch: [1], parts: [
        { pts: 3, q: '协作机器人的一个关节模块里，除电机外再说出三个部件，各用一句话说明它的作用。', en: 'Apart from the motor, name three components of a joint module of a collaborative robot and state the function of each in one sentence.',
          s: [R`任选三个写全，每个"名称 + 作用"算 1 分。只写名称不写作用，常丢一半分`, R`可选：<b>保持制动器</b>（断电时弹簧压紧，防止手臂掉落）；<b>编码器</b>（测转角）；<b>减速器</b>（降转速、增力矩）；<b>力矩传感器</b>（测传到连杆上的力矩）`],
          a: '例：保持制动器（断电锁住）、编码器（测转角）、减速器（增大力矩）。' },
        { pts: 3, q: R`谐波减速器的刚轮固定、柔轮输出，柔轮 120 齿、刚轮 122 齿。电机 3600 r/min、0.4 N·m，效率 70%。求减速比、输出转速和力矩，并说明输出转向。`, en: R`A harmonic drive has a fixed circular spline and the flexspline as output; the flexspline has 120 teeth, the circular spline 122. The motor runs at 3600 r/min with 0.4 N·m, efficiency 70%. Compute the gear ratio, output speed and output torque, and state the direction of rotation of the output.`,
          s: [R`减速比看齿数差：\(i=\dfrac{z_F}{z_C-z_F}=\dfrac{120}{2}=60\)。分母是差值，写成 \(122/120\) 就错了`, R`转速只除以 \(i\)：\(3600/60=60\) r/min。效率不影响转速`, R`力矩乘 \(i\) 再乘效率：\(0.4\times60\times0.7=16.8\) N·m`, R`刚轮固定时输出与输入<b>反向</b>`],
          a: '60；60 r/min；16.8 N·m；与电机反向。' },
        { pts: 2, q: '一个平面并联机构：一个动平台由三条支链撑在地面上，每条支链是两根杆、三个转动关节。求自由度。', en: 'A planar parallel mechanism consists of a moving platform supported on the ground by three legs, each made of two links and three revolute joints. Determine its number of degrees of freedom.',
          s: [R`会动的刚体：平台 1 个加杆 \(3\times2=6\)，\(n=7\)（地面不算）`, R`关节 \(g=3\times3=9\)，\(F=3n-2g=21-18=3\)`],
          a: '3 个自由度。' }
      ] },
      { t: '俯视相机与伸缩臂', te: 'Overhead camera and a revolute–prismatic arm', ch: [2, 3], parts: [
        { pts: 3, q: R`相机装在工作台上方朝下看：相机系 \(\{C\}\) 由底座系 \(\{0\}\) 绕 x 轴转 180° 得到，原点在底座系中为 \((0.5,\ 0.2,\ 1.0)\) m。相机量到工件 \({}^{C}\mathbf p=(0.1,\ 0.3,\ 0.8)\) m。写出 \({}^{0}_{C}\mathbf T\)，求工件在底座系里的坐标。`, en: R`A camera above the workbench looks downwards: the camera frame \(\{C\}\) is obtained from the base frame \(\{0\}\) by a rotation of 180° about x, and its origin is at \((0.5,\ 0.2,\ 1.0)\) m in the base frame. The camera measures the workpiece at \({}^{C}\mathbf p=(0.1,\ 0.3,\ 0.8)\) m. Write down \({}^{0}_{C}\mathbf T\) and compute the workpiece coordinates in the base frame.`,
          s: [R`绕 x 转 180°：y、z 轴反向，\(\mathbf R=\mathrm{diag}(1,-1,-1)\)`, R`\[{}^{0}_{C}\mathbf T=\begin{bmatrix}1&0&0&0.5\\0&-1&0&0.2\\0&0&-1&1.0\\0&0&0&1\end{bmatrix}\]`, R`先转后加平移：\((0.1,-0.3,-0.8)+(0.5,0.2,1.0)\)。常见错误是漏加平移`],
          a: R`\({}^{0}\mathbf p=(0.6,\ -0.1,\ 0.2)\) m` },
        { pts: 3, q: R`求上一问的逆变换 \({}^{C}_{0}\mathbf T\) 的平移部分，并说明它的几何意义。`, en: R`Determine the translational part of the inverse transformation \({}^{C}_{0}\mathbf T\) and explain its geometric meaning.`,
          s: [R`逆变换的平移是 \(-\mathbf R^{\top}\mathbf t\)，不能只写 \(-\mathbf t\)`, R`\(\mathbf R^{\top}=\mathrm{diag}(1,-1,-1)\)，\(\mathbf R^{\top}\mathbf t=(0.5,-0.2,-1.0)\)，取负号`, R`几何意义：底座原点在相机系里的坐标；z = 1.0 表示它在相机正前方 1 m 深处`],
          a: R`\((-0.5,\ 0.2,\ 1.0)\) m，即底座原点在相机系中的位置。` },
        { pts: 4, q: R`另有一台 RP 机械臂：关节 1 绕竖直的 \(z_0\) 轴转；关节 2 是水平伸缩的移动关节，与关节 1 轴在高 0.4 m 处相交。取 \(\alpha_1=+90^\circ\)，写出标准 DH 表和末端位置，并代入 \(q_1=30^\circ,\ q_2=0.6\) m。`, en: R`Consider an RP arm: joint 1 rotates about the vertical axis \(z_0\); joint 2 is a horizontal prismatic joint whose axis intersects that of joint 1 at a height of 0.4 m. With \(\alpha_1=+90^\circ\), write down the standard DH table and the end-effector position, and evaluate it for \(q_1=30^\circ,\ q_2=0.6\) m.`,
          s: [R`两轴相交，所以 \(a_1=0\)。行的顺序是 \((\theta,\ d,\ a,\ \alpha)\)：第 1 行 \((q_1,\ 0.4,\ 0,\ 90^\circ)\)`, R`移动关节的变量在 \(d\)：第 2 行 \((0,\ q_2,\ 0,\ 0)\)。把变量写进 \(\theta\) 是常见丢分点`, R`\(z_1\) 在底座系里是 \((\sin q_1,\ -\cos q_1,\ 0)\)`, R`末端 = \((0,0,0.4)+q_2\,z_1\)`],
          a: R`\(\mathbf p=(q_2\sin q_1,\ -q_2\cos q_1,\ 0.4)\)；代入得 \((0.3,\ -0.520,\ 0.4)\) m` }
      ] },
      { t: '时间律与避障', te: 'Time scaling and collision-free planning', ch: [11, 12], parts: [
        { pts: 4, q: R`一个关节从静止到静止转 1.2 rad，用五次多项式。限速 1.5 rad/s，限加速度 4 rad/s²。求最短用时，并指出哪个限制起作用。`, en: R`A joint turns by 1.2 rad from rest to rest using a quintic polynomial. The speed limit is 1.5 rad/s and the acceleration limit 4 rad/s². Compute the minimum duration and state which limit is active.`,
          s: [R`五次多项式两端静止：\(\dot q_{\max}=1.875\Delta/T\)，\(\ddot q_{\max}=5.774\Delta/T^2\)。别套梯形速度的公式`, R`速度限制：\(T\ge1.875\times1.2/1.5=1.5\) s`, R`加速度限制：\(T\ge\sqrt{5.774\times1.2/4}=1.32\) s`, R`两个都要满足，取<b>较大</b>的一个`],
          a: '1.5 s，由速度限制决定。' },
        { pts: 2, q: R`用上面的时间律，\(t=T/4\) 时关节转过了多少弧度？`, en: R`For this time law, through what angle has the joint turned at \(t=T/4\)?`,
          s: [R`\(u=0.25\)，\(s(u)=10u^3-15u^4+6u^5=0.1563-0.0586+0.0059=0.1035\)`, R`\(1.2\times0.1035\)。时间过了四分之一，路程只走了约十分之一，因为起步时加速度从零开始`],
          a: '0.124 rad。' },
        { pts: 3, q: R`平面里一根连杆是从 \((0.2,\ 0.1)\) 到 \((0.8,\ 0.9)\) 的胶囊，半径 0.06 m；圆形障碍物圆心 \((0.8,\ 0.3)\)、半径 0.2 m。求净距，判断是否碰撞。`, en: R`In the plane, a link is a capsule from \((0.2,\ 0.1)\) to \((0.8,\ 0.9)\) with radius 0.06 m; a circular obstacle is centred at \((0.8,\ 0.3)\) with radius 0.2 m. Compute the clearance and decide whether there is a collision.`,
          s: [R`\(\mathbf b-\mathbf a=(0.6,0.8)\)，长度平方 1；\(\mathbf p-\mathbf a=(0.6,0.2)\)`, R`投影参数 \(u=0.36+0.16=0.52\)，在 0–1 之间（超出时要截断）`, R`最近点 \((0.512,\ 0.516)\)，到圆心距离 \(\sqrt{0.288^2+0.216^2}=0.36\) m`, R`减去<b>两个</b>半径：\(0.36-0.06-0.2\)`],
          a: '净距 0.10 m，不碰撞。' },
        { pts: 3, q: '六轴机械臂要穿过一个狭窄开口。有人提议只用势场法。指出一个风险，给出一个更合适的方法，并说明它能保证什么、不能保证什么。', en: 'A six-axis arm has to pass through a narrow opening. Someone proposes using a potential field method only. Point out one risk, suggest a more suitable method, and state what it does and does not guarantee.',
          s: [R`风险：吸引力和排斥力抵消处形成<b>局部极小</b>，停在半路；开口两侧的排斥还会把通道堵死（1 分）`, R`方法：在构型空间里用 RRT 或 PRM 这类采样方法（1 分）`, R`保证：概率完备，即有解时采样数趋于无穷就能找到。不保证有限时间内找到、不保证路径最短，没找到也不能证明无解（1 分）`],
          a: '势场会陷局部极小；改用 RRT / PRM：只有概率完备，不保证最优。' }
      ] },
      { t: '驱动与末端动力学', te: 'Actuator and task-space dynamics', ch: [9, 10], parts: [
        { pts: 4, q: R`水平面内的单关节：负载惯量 0.8 kg·m²，转子惯量 \(2\times10^{-5}\) kg·m²，\(i=100\)，电机转矩 0.3 N·m，关节侧摩擦 6 N·m，忽略减速器效率损失。求关节角加速度；不计摩擦时的最佳减速比是多少？`, en: R`A single joint moving in a horizontal plane has a load inertia of 0.8 kg·m², rotor inertia \(2\times10^{-5}\) kg·m², \(i=100\), motor torque 0.3 N·m and joint-side friction 6 N·m; neglect gearbox losses. Compute the joint angular acceleration. What is the optimal gear ratio if friction is neglected?`,
          s: [R`转子折到关节侧要乘 \(i^2\)：\(10^4\times2\times10^{-5}=0.2\) kg·m²。只乘 \(i\) 是最常见的错`, R`电机力矩折到关节侧乘 \(i\)：30 N·m，再减摩擦`, R`\(\ddot q=(30-6)/(0.8+0.2)\)`, R`惯量匹配：\(i^*=\sqrt{J_L/J_M}=\sqrt{4\times10^4}\)`],
          a: R`\(\ddot q=24\) rad/s²；\(i^*=200\)` },
        { pts: 4, q: R`水平面内的双连杆，杆长都是 0.5 m，质量集中在杆端 \(m_1=2\) kg、\(m_2=1\) kg，\(\mathbf q=(0^\circ,90^\circ)\)。写出末端惯量矩阵 \(\boldsymbol\Lambda\)，并解释两个方向为什么轻重不同。`, en: R`A two-link arm in a horizontal plane has link lengths of 0.5 m and point masses \(m_1=2\) kg, \(m_2=1\) kg at the link ends; \(\mathbf q=(0^\circ,90^\circ)\). Determine the task-space inertia matrix \(\boldsymbol\Lambda\) and explain why the two directions differ.`,
          s: [R`此时大臂沿 x，小臂沿 y`, R`沿 x 推：小臂绕肘转就能让开，肘部不动，只有末端 1 kg`, R`沿 y 推：顶着小臂把肘部一起带走，\(2+1=3\) kg`, R`公式核对：\(\boldsymbol\Lambda=\mathbf J^{-\top}\mathbf M\mathbf J^{-1}\)，\(\mathbf M=\begin{bmatrix}1&0.25\\0.25&0.25\end{bmatrix}\)`],
          a: R`\(\boldsymbol\Lambda=\mathrm{diag}(1,\ 3)\) kg` },
        { pts: 2, q: R`末端以 0.4 m/s 撞到刚度 30 kN/m 的被夹住的部位。分别沿 x 和沿 y 运动时，估算撞击力。`, en: R`The end effector hits a clamped body part with stiffness 30 kN/m at 0.4 m/s. Estimate the impact force for motion along x and along y.`,
          s: [R`动能全部变成弹性能：\(F=v\sqrt{mk}\)，\(m\) 取该方向的末端惯量 1 kg 和 3 kg`, R`\(0.4\sqrt{30000}\)，\(0.4\sqrt{90000}\)。刚度要先换成 N/m`],
          a: '沿 x 约 69 N，沿 y 120 N。' },
        { pts: 2, q: R`同一姿势，末端要对环境施加力 \(\mathbf F=(-8,\ 12)\) N。求两个关节力矩。`, en: R`In the same configuration the end effector is to exert the force \(\mathbf F=(-8,\ 12)\) N on the environment. Compute the two joint torques.`,
          s: [R`\(\mathbf J=\begin{bmatrix}-0.5&-0.5\\0.5&0\end{bmatrix}\)`, R`\(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\)。用的是转置，写成 \(\mathbf J\mathbf F\) 或 \(\mathbf J^{-1}\mathbf F\) 都错`],
          a: R`\(\boldsymbol\tau=(10,\ 4)\) N·m` }
      ] },
      { t: '三连杆的速度、加速度与冗余', te: 'Velocity, acceleration and redundancy of a 3R arm', ch: [4, 5, 6],
        d: R`平面 3R 机械臂，\(l=(0.5,\ 0.4,\ 0.2)\) m，\(\mathbf q=(90^\circ,\ -90^\circ,\ 90^\circ)\)。任务只要求末端位置。`, den: R`A planar 3R arm has \(l=(0.5,\ 0.4,\ 0.2)\) m and \(\mathbf q=(90^\circ,\ -90^\circ,\ 90^\circ)\). The task only concerns the end-effector position.`, parts: [
        { pts: 3, q: R`求末端位置和 2×3 的平动雅可比 \(\mathbf J\)。`, en: R`Compute the end-effector position and the 2×3 translational Jacobian \(\mathbf J\).`,
          s: [R`累加角：90°、0°、90°。肘 \((0,0.5)\)，第三关节 \((0.4,0.5)\)，末端 \((0.4,0.7)\)`, R`第 \(i\) 列 = 关节 \(i\) 到末端的向量逆时针转 90°：向量是 \((0.4,0.7)\)、\((0.4,0.2)\)、\((0,0.2)\)`],
          a: R`末端 \((0.4,\ 0.7)\) m；\(\mathbf J=\begin{bmatrix}-0.7&-0.2&-0.2\\0.4&0.4&0\end{bmatrix}\)` },
        { pts: 2, q: R`\(\dot{\mathbf q}=(1,\ -1,\ 2)\) rad/s，求末端速度。`, en: R`Compute the end-effector velocity for \(\dot{\mathbf q}=(1,\ -1,\ 2)\) rad/s.`,
          s: [R`\(\dot x=-0.7+0.2-0.4=-0.9\)`, R`\(\dot y=0.4-0.4+0=0\)`],
          a: R`\((-0.9,\ 0)\) m/s` },
        { pts: 4, q: R`仍取 \(\dot{\mathbf q}=(1,\ -1,\ 2)\) rad/s，\(\ddot{\mathbf q}=\mathbf 0\)。求末端加速度。它为什么不是零？`, en: R`With \(\dot{\mathbf q}=(1,\ -1,\ 2)\) rad/s and \(\ddot{\mathbf q}=\mathbf 0\), compute the end-effector acceleration. Why is it not zero?`,
          s: [R`各杆角速度要<b>累加</b>：\(\omega=(1,\ 0,\ 2)\) rad/s`, R`角加速度全为零，只剩向心项 \(\mathbf a=-\sum\omega_i^2\mathbf r_i\)`, R`\(\mathbf r_1=(0,0.5)\)，\(\mathbf r_2=(0.4,0)\)，\(\mathbf r_3=(0,0.2)\)：\(\mathbf a=-1\cdot(0,0.5)-0-4\cdot(0,0.2)\)`, R`关节匀速时各杆仍在转，速度方向在变，即 \(\dot{\mathbf J}\dot{\mathbf q}\ne\mathbf 0\)`],
          a: R`\((0,\ -1.3)\) m/s²` },
        { pts: 3, q: R`求零空间方向，并说明沿这个方向运动时手臂在做什么。`, en: R`Determine the direction of the null space and describe what the arm does when moving along it.`,
          s: [R`零空间同时垂直于 \(\mathbf J\) 的两行，取两行叉乘：\((0.08,\ -0.08,\ -0.2)\)`, R`化简为 \((2,-2,-5)\)；代回两行验算都得 0`, R`关节在动而末端瞬时速度为零，即自运动`],
          a: R`\(\mathbf n\propto(2,\ -2,\ -5)\)：末端不动的内部运动。` },
        { pts: 2, q: R`\(\mathbf q=(90^\circ,0,0)\) 是否奇异？末端瞬时不能朝哪个方向动？`, en: R`Is \(\mathbf q=(90^\circ,0,0)\) singular? In which direction can the end effector not move instantaneously?`,
          s: [R`三根杆都沿 y，各关节到末端的向量沿 y，转 90° 后只有 x 分量`, R`\(\mathbf J\) 的第二行全零，秩降为 1。冗余臂也会奇异`],
          a: '奇异；不能沿 y 方向（手臂伸直的方向）运动。' }
      ] },
      { t: '桌面滑块与吊块', te: 'Block on a table with a hanging mass', ch: [7],
        d: R`光滑水平桌面上的滑块 \(m_1=4\) kg，一侧用弹簧 \(k=80\) N/m 连到墙上，另一侧经光滑轻滑轮用不可伸长的轻绳吊着 \(m_2=1\) kg。\(q\) 是滑块朝滑轮方向的位移，从弹簧原长量起。`, den: R`A block of mass \(m_1=4\) kg on a smooth horizontal table is connected to a wall on one side by a spring with \(k=80\) N/m; on the other side an inextensible massless rope runs over a smooth massless pulley to a hanging mass \(m_2=1\) kg. \(q\) is the displacement of the block towards the pulley, measured from the unstretched length of the spring.`, parts: [
        { pts: 4, q: R`用 d’Alembert 原理列运动方程，求平衡位置和固有角频率。`, en: R`Use d'Alembert's principle to derive the equation of motion, and determine the equilibrium position and the natural angular frequency.`,
          s: [R`虚位移：滑块水平 \(\delta q\)，吊块向下 \(\delta q\)。桌面支持力与虚位移垂直；绳拉力对两个物体的虚功抵消`, R`\((m_1\ddot q+kq)\,\delta q+(m_2\ddot q-m_2g)\,\delta q=0\)`, R`\(5\ddot q+80q=9.81\)。惯性项是 \(m_1+m_2\)，只写 \(m_1\) 会丢分`, R`\(q^*=9.81/80\)，\(\omega_0=\sqrt{80/5}\)`],
          a: R`\(5\ddot q+80q=9.81\)；\(q^*=0.123\) m，\(\omega_0=4\) rad/s` },
        { pts: 3, q: R`滑块在 \(q=0\) 处静止释放，求这一瞬间绳的拉力。`, en: R`The block is released from rest at \(q=0\). Compute the rope tension at this instant.`,
          s: [R`此刻弹簧力为 0：\(\ddot q=9.81/5=1.962\) m/s²`, R`单独看滑块（拉力对整体是约束力，要拆开才出现）：\(S=m_1\ddot q\)`, R`用吊块验算：\(9.81-S=1\times1.962\)。拉力不等于 \(m_2g\)`],
          a: R`\(S=7.85\) N` },
        { pts: 3, q: '虚位移和真实位移有什么区别？为什么理想约束力在运动方程里不出现？', en: 'What is the difference between a virtual and a real displacement? Why do ideal constraint forces not appear in the equations of motion?',
          s: [R`虚位移：时间冻结、与约束相容的假想无穷小位移；真实位移随时间发生，约束随时间变化时两者可以不同（2 分）`, R`理想约束力与一切虚位移垂直，虚功为零，投影后自动消失（1 分）`],
          a: '虚位移在冻结的时刻取、与约束相容；理想约束力对它不做功。' }
      ] },
      { t: '关节控制与接触', te: 'Joint control and contact', ch: [13, 14], parts: [
        { pts: 2, q: R`关节惯量 1.5 kg·m²。要求 \(\omega_n=12\) rad/s、\(D=1\)，求 PD 增益。`, en: R`A joint has an inertia of 1.5 kg·m². Determine the PD gains for \(\omega_n=12\) rad/s and \(D=1\).`,
          s: [R`\(k_p=J\omega_n^2=1.5\times144\)`, R`\(k_d=2DJ\omega_n=2\times1.5\times12\)`],
          a: R`\(k_p=216\) N·m/rad，\(k_d=36\) N·m·s/rad` },
        { pts: 2, q: R`用上面的 PD，不做重力补偿，关节上有恒定的重力矩 9 N·m。求静差（以度为单位）。`, en: R`With these PD gains and without gravity compensation, a constant gravity torque of 9 N·m acts on the joint. Compute the steady-state error in degrees.`,
          s: [R`静止时 \(\dot q=0\)，只剩 \(k_pe=9\)；\(k_d\) 不起作用`, R`\(e=9/216=0.0417\) rad，再换成度`],
          a: R`2.39°` },
        { pts: 2, q: R`减速器扭转刚度 1500 N·m/rad。按经验上限判断 \(\omega_n=12\) rad/s 是否可用。`, en: R`The torsional stiffness of the gearbox is 1500 N·m/rad. Using the rule of thumb, decide whether \(\omega_n=12\) rad/s is admissible.`,
          s: [R`锁住电机时 \(\omega=\sqrt{1500/1.5}=31.6\) rad/s`, R`经验上限取一半：15.8 rad/s`],
          a: '可用（12 < 15.8）。' },
        { pts: 2, q: R`控制律 \(\boldsymbol\tau=\mathbf K_p\mathbf e-\mathbf K_d\dot{\mathbf q}+\mathbf g(\mathbf q)\)（目标固定）。写出李雅普诺夫函数和它的导数，并说明为什么最后停在目标上。`, en: R`For the control law \(\boldsymbol\tau=\mathbf K_p\mathbf e-\mathbf K_d\dot{\mathbf q}+\mathbf g(\mathbf q)\) with a constant target, state a Lyapunov function and its derivative, and explain why the arm comes to rest at the target.`,
          s: [R`\(V=\tfrac12\dot{\mathbf q}^{\top}\mathbf M\dot{\mathbf q}+\tfrac12\mathbf e^{\top}\mathbf K_p\mathbf e\)，\(\dot V=-\dot{\mathbf q}^{\top}\mathbf K_d\dot{\mathbf q}\le0\)（1 分）`, R`\(\dot V\) 恒为零要求 \(\dot{\mathbf q}\equiv0\)，代回方程得 \(\mathbf K_p\mathbf e=0\)，故 \(\mathbf e=0\)。只说 \(\dot V\le0\) 不够（1 分）`],
          a: R`\(\dot V=-\dot{\mathbf q}^{\top}\mathbf K_d\dot{\mathbf q}\)；能停住不动的只有 \(\mathbf e=0\)。` },
        { pts: 2, q: R`位置控制的机器人（末端刚度 2000 N/m）去压刚度 50000 N/m 的面，目标点设在表面下 8 mm。求接触力。`, en: R`A position-controlled robot with an end-effector stiffness of 2000 N/m presses against a surface with stiffness 50000 N/m; the target point lies 8 mm below the surface. Compute the contact force.`,
          s: [R`两根弹簧串联：\(k=\dfrac{2000\times50000}{52000}=1923\) N/m`, R`\(F=1923\times0.008\)。直接用 50000 会大出几十倍`],
          a: '约 15.4 N。' },
        { pts: 2, q: R`用球头笔在水平白板上写字，z 轴为板面法向，忽略摩擦。按 \((x,y,z,\) 绕 x, 绕 y, 绕 z\()\) 的顺序写出选择矩阵（1 = 力控）。`, en: R`A ball-point tool writes on a horizontal whiteboard; z is the surface normal and friction is neglected. Write down the selection matrix in the order \((x,y,z,\) rot x, rot y, rot z\()\), with 1 meaning force controlled.`,
          s: [R`环境只挡住沿 z 的移动（压进板子），这个方向控力`, R`球头是点接触，三个转动板面都不限制，归位置控制。套用"擦桌面"的答案会丢分`],
          a: R`\(\mathbf S=\mathrm{diag}(0,0,1,0,0,0)\)` }
      ] },
      { t: '小车摆臂的动力学', te: 'Dynamics of a cart with a swinging rod', ch: [8],
        d: R`竖直平面内：关节 1 是水平移动关节（位移 \(q_1\)），带着质量 \(m_1=3\) kg 的滑座；滑座上的转动关节带一根匀质杆，\(m_2=2\) kg、长 0.8 m，\(q_2\) 从竖直向下方向量起。\(\tau_1\) 是沿 \(q_1\) 的推力，\(\tau_2\) 是关节 2 力矩。`, den: R`In a vertical plane, joint 1 is a horizontal prismatic joint (displacement \(q_1\)) carrying a carriage of mass \(m_1=3\) kg. A revolute joint on the carriage holds a uniform rod with \(m_2=2\) kg and length 0.8 m; \(q_2\) is measured from the downward vertical. \(\tau_1\) is the force along \(q_1\) and \(\tau_2\) the torque at joint 2.`, parts: [
        { pts: 5, q: R`写出杆质心的平动雅可比和杆的角速度雅可比，求质量矩阵 \(\mathbf M(\mathbf q)\)。`, en: R`Write down the translational Jacobian of the rod's centre of mass and the rotational Jacobian of the rod, and derive the mass matrix \(\mathbf M(\mathbf q)\).`,
          s: [R`质心在距关节 \(a=0.4\) m 处：\((q_1+a\sin q_2,\ -a\cos q_2)\)`, R`\(\mathbf J_T=\begin{bmatrix}1&a\cos q_2\\0&a\sin q_2\end{bmatrix}\)，\(\mathbf J_R=[0\ \ 1]\)；滑座只有 \(\mathbf J_{T1}=\begin{bmatrix}1&0\\0&0\end{bmatrix}\)`, R`\(\mathbf M=m_1\mathbf J_{T1}^{\top}\mathbf J_{T1}+m_2\mathbf J_T^{\top}\mathbf J_T+\mathbf J_R^{\top}I_S\mathbf J_R\)`, R`\(I_S=\tfrac1{12}\times2\times0.8^2=0.1067\)。漏掉 \(I_S\)、或在这里误用 \(\tfrac13ml^2\)（会重复计平动部分）都很常见`],
          a: R`\[\mathbf M=\begin{bmatrix}5&0.8\cos q_2\\0.8\cos q_2&0.427\end{bmatrix}\]` },
        { pts: 3, q: R`写出速度项和重力项。`, en: R`Determine the velocity-dependent terms and the gravity terms.`,
          s: [R`速度项来自 \(m_2\mathbf J_T^{\top}\dot{\mathbf J}_T\dot{\mathbf q}\)：质心的向心加速度 \((-a\sin q_2,\ a\cos q_2)\,\dot q_2^2\)`, R`投到第 1 行得 \(-m_2a\sin q_2\,\dot q_2^2\)；投到第 2 行抵消为 0`, R`重力势能 \(V=-m_2ga\cos q_2\)，对 \(\mathbf q\) 求导`],
          a: R`\(\mathbf c=(-0.8\sin q_2\,\dot q_2^2,\ 0)\)，\(\mathbf g=(0,\ 7.85\sin q_2)\)` },
        { pts: 2, q: R`\(q_2=30^\circ,\ \dot q_2=2\) rad/s，\(\ddot{\mathbf q}=(1,\ 3)\)（单位 m/s²、rad/s²）。求 \(\tau_1,\tau_2\)。`, en: R`For \(q_2=30^\circ,\ \dot q_2=2\) rad/s and \(\ddot{\mathbf q}=(1,\ 3)\) (in m/s² and rad/s²), compute \(\tau_1\) and \(\tau_2\).`,
          s: [R`\(M_{12}=0.8\times0.866=0.693\)；\(\mathbf M\ddot{\mathbf q}=(7.08,\ 1.97)\)`, R`\(\mathbf c=(-1.6,\ 0)\)，\(\mathbf g=(0,\ 3.92)\)`, R`三项相加`],
          a: R`\(\tau_1=5.48\) N，\(\tau_2=5.90\) N·m` },
        { pts: 2, q: R`给出两条能检查 \(\mathbf M\) 是否合理的性质，并对你的结果验证一条。`, en: R`Give two properties that can be used to check whether \(\mathbf M\) is plausible, and verify one of them for your result.`,
          s: [R`对称、正定（两条各 0.5 分）`, R`正定验证：\(5>0\)，\(\det=5\times0.427-0.64\cos^2q_2\ge1.49>0\)（1 分）`],
          a: '对称且正定；任意 q₂ 下行列式都大于零。' }
      ] }
    ]
  });
})();
