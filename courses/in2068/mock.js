/* IN2068 模拟考（自编题，不是真题） */
(function () {
const R = String.raw;
RCI.mock({
  title: '模拟考 A', min: 60, pts: 60,
  aids: '能带哪些辅助材料没查到，以当期公告为准；练习时建议只用笔、普通计算器和一页自己写的公式',
  probs: [
    {
      t: '四个说理小题', te: 'Four short explanations', ch: [1, 3, 10, 12],
      d: R`每小题两三句话说清楚即可。`,
      den: R`Answer each question in two or three sentences.`,
      parts: [
        { pts: 2, q: R`人形机器人的躯干位姿为什么不能只靠关节电机改变？靠什么改变？`, en: R`Why can a humanoid not move its floating base with joint motors alone, and what moves it?`,
          s: [R`躯干的 6 个量没有电机。`, R`整个人的动量只能由外力（重力和接触力）改变。`],
          a: R`躯干 6 维没有直接驱动；靠脚或手与环境的接触力（加上重力）改变整体动量，从而移动躯干。` },
        { pts: 2, q: R`坐标换成 \(\mathbf v'=\mathbf A\mathbf v\) 后，力为什么按 \(\mathbf A^{-\top}\) 变？`, en: R`If velocities transform as \(\mathbf v'=\mathbf A\mathbf v\), why do forces transform with \(\mathbf A^{-\top}\)?`,
          s: [R`功率 \(\mathbf f^{\top}\mathbf v\) 与坐标无关。`],
          a: R`要对任意 \(\mathbf v\) 都有 \(\mathbf f'^{\top}\mathbf A\mathbf v=\mathbf f^{\top}\mathbf v\)，所以 \(\mathbf f'=\mathbf A^{-\top}\mathbf f\)。` },
        { pts: 2, q: R`机器人重心向前加速时，零力矩点相对重心的地面投影移向哪边？为什么这限制了加速度？`, en: R`When the centre of mass accelerates forward, where does the ZMP move relative to its ground projection, and why does this limit the acceleration?`,
          s: [R`平面模型 \(p=x-(h/g)\ddot x\)。`],
          a: R`移向后方。零力矩点必须留在支撑区域里，所以加速度被脚的后沿限制。` },
        { pts: 2, q: R`图像伺服和位姿伺服的误差各定义在哪里？各举一个缺点。`, en: R`Where is the error defined in image-based and in position-based visual servoing? Name one drawback of each.`,
          s: [R`一个在像面上，一个在三维位姿上。`],
          a: R`图像伺服：像点之差，大转角时相机路线可能绕远后退。位姿伺服：重建出的位姿之差，对标定和模型误差敏感，目标点可能滑出画面。` }
      ]
    },
    {
      t: '合成转动的轴和角', te: 'Axis and angle of a composed rotation', ch: [2],
      d: R`\(\mathbf R=\mathbf R_z(90^\circ)\,\mathbf R_x(90^\circ)\)。`,
      den: R`Let \(\mathbf R=\mathbf R_z(90^\circ)\,\mathbf R_x(90^\circ)\).`,
      parts: [
        { pts: 3, q: R`求 \(\mathbf R\) 的转角和单位转轴。`, en: R`Find the rotation angle and the unit axis of \(\mathbf R\).`,
          s: [R`相乘得 \(\mathbf R=\begin{bmatrix}0&0&1\\1&0&0\\0&1&0\end{bmatrix}\)。`, R`\(\cos\theta=(\mathrm{tr}\,\mathbf R-1)/2=-0.5\)。`, R`轴由反对称部分给出，再除以 \(2\sin\theta\)。`],
          a: R`\(\theta=120^\circ\)，轴 \((1,1,1)/\sqrt3\)` },
        { pts: 2, q: R`点 \((1,2,3)\) 转到哪里？再转两次同样的 \(\mathbf R\) 呢？`, en: R`Where does the point (1, 2, 3) go? And after applying \(\mathbf R\) twice more?`,
          s: [R`直接乘矩阵。`, R`三次一共 360°。`],
          a: R`\((3,1,2)\)；三次后回到 \((1,2,3)\)` }
      ]
    },
    {
      t: '手端的惯量与控制', te: 'Inertia and control at the hand', ch: [4, 5],
      d: R`某姿势下手端惯量 \(\boldsymbol\Lambda=\mathrm{diag}(2,\,0.5)\) kg，手上重力项 \(\mathbf p=(0,15)\) N，雅可比 \(\mathbf J=\begin{bmatrix}-0.4&0\\0.3&0.3\end{bmatrix}\)。手几乎静止，速度项忽略。`,
      den: R`At a given posture the operational-space inertia is \(\boldsymbol\Lambda=\mathrm{diag}(2,0.5)\) kg, the gravity force at the hand is \(\mathbf p=(0,15)\) N and \(\mathbf J=\begin{bmatrix}-0.4&0\\0.3&0.3\end{bmatrix}\). The hand is nearly at rest; velocity terms are neglected.`,
      parts: [
        { pts: 2, q: R`要手以 \(\mathbf a^*=(1,-3)\) m/s² 起步，手上虚拟力多大？`, en: R`Which hand force produces the initial acceleration \(\mathbf a^*=(1,-3)\) m/s²?`,
          s: [R`\(\mathbf F=\boldsymbol\Lambda\mathbf a^*+\mathbf p\)。`], a: R`\(\mathbf F=(2,\ 13.5)\) N` },
        { pts: 2, q: R`对应的关节力矩？`, en: R`What are the corresponding joint torques?`,
          s: [R`\(\boldsymbol\tau=\mathbf J^{\top}\mathbf F\)。`], a: R`\(\boldsymbol\tau=(3.25,\ 4.05)\) N·m` },
        { pts: 4, q: R`控制律 \(\mathbf F=\boldsymbol\Lambda(k_p\mathbf e-k_v\dot{\mathbf x})+\mathbf p\)，\(k_p=400\) s⁻²。临界阻尼的 \(k_v\)？手里多了没建模的 0.2 kg，竖直方向停下时偏差多大？`, en: R`With \(\mathbf F=\boldsymbol\Lambda(k_p\mathbf e-k_v\dot{\mathbf x})+\mathbf p\) and \(k_p=400\) s⁻², find the critically damping \(k_v\) and the vertical steady-state error caused by an unmodelled mass of 0.2 kg in the hand.`,
          s: [R`每个方向 \(\ddot e+k_v\dot e+k_pe=0\)，临界时 \(k_v=2\sqrt{k_p}\)。`, R`停下时控制力多出的部分抵消多出的重力：\(\Lambda_yk_pe=mg\)。`],
          a: R`\(k_v=40\) s⁻¹；\(e=1.962/200=9.8\) mm（偏下）` }
      ]
    },
    {
      t: '两连杆逆运动学', te: 'Inverse kinematics of a two-link arm', ch: [6],
      d: R`平面两连杆，\(l_1=0.5\) m，\(l_2=0.4\) m，\(q_2\) 是相对角。`,
      den: R`A planar two-link arm has link lengths \(l_1=0.5\) m and \(l_2=0.4\) m; \(q_2\) is the relative joint angle.`,
      parts: [
        { pts: 4, q: R`手要到 \((0.6,\,0.3)\)。求全部解（角度制）。`, en: R`Find all joint-angle solutions that place the hand at (0.6, 0.3). Give angles in degrees.`,
          s: [R`\(\cos q_2=(x^2+y^2-l_1^2-l_2^2)/(2l_1l_2)=(0.45-0.41)/0.4=0.1\)。`, R`\(q_1=\operatorname{atan2}(y,x)-\operatorname{atan2}(l_2\sin q_2,\ l_1+l_2\cos q_2)\)。`, R`\(q_2\) 正负各一支。`],
          a: R`\((q_1,q_2)=(-9.8^\circ,\ 84.3^\circ)\) 或 \((63.0^\circ,\ -84.3^\circ)\)` },
        { pts: 4, q: R`另一个目标 \((0.55,\,0.35)\)，从 \(\mathbf q=(0^\circ,90^\circ)\) 出发做一步牛顿迭代。给出新的关节角（弧度）和这时手离目标的距离。`, en: R`For the target (0.55, 0.35), take one Newton step from \(\mathbf q=(0^\circ,90^\circ)\). Give the new joint angles in radians and the remaining distance to the target.`,
          s: [R`此时手在 \((0.5,0.4)\)，误差 \((0.05,-0.05)\)。`, R`\(\mathbf J=\begin{bmatrix}-0.4&-0.4\\0.5&0\end{bmatrix}\)，解 \(\mathbf J\,\delta\mathbf q=\mathbf e\)。`, R`\(\delta\mathbf q=(-0.1,\,-0.025)\)，再代回正运动学。`],
          a: R`\(\mathbf q=(-0.100,\ 1.546)\) rad；距离约 4.0 mm` }
      ]
    },
    {
      t: '两层任务', te: 'Two tasks with priority', ch: [7],
      d: R`三关节。第一任务 \(\mathbf J_1=[1,0,1]\)，\(\dot x_1=2\)；第二任务 \(\mathbf J_2=[0,1,1]\)，\(\dot x_2=2.5\)。`,
      den: R`A three-joint robot has a primary task \(\mathbf J_1=[1,0,1]\), \(\dot x_1=2\), and a secondary task \(\mathbf J_2=[0,1,1]\), \(\dot x_2=2.5\).`,
      parts: [
        { pts: 3, q: R`只做第一任务的最小范数解 \(\dot{\mathbf q}_1\)，以及零空间投影矩阵 \(\mathbf N_1\)。`, en: R`Find the minimum-norm solution for task 1 alone and the null-space projector \(\mathbf N_1\).`,
          s: [R`\(\mathbf J_1^{+}=(1,0,1)^{\top}/2\)。`, R`\(\mathbf N_1=\mathbf I-\mathbf J_1^{+}\mathbf J_1\)。`],
          a: R`\(\dot{\mathbf q}_1=(1,0,1)\)；\(\mathbf N_1=\begin{bmatrix}0.5&0&-0.5\\0&1&0\\-0.5&0&0.5\end{bmatrix}\)` },
        { pts: 3, q: R`按优先级加入第二任务，求 \(\dot{\mathbf q}\) 并验算两个任务。`, en: R`Add task 2 with lower priority, find \(\dot{\mathbf q}\) and check both tasks.`,
          s: [R`\(\dot{\mathbf q}=\dot{\mathbf q}_1+(\mathbf J_2\mathbf N_1)^{+}(\dot x_2-\mathbf J_2\dot{\mathbf q}_1)\)。`, R`\(\mathbf J_2\mathbf N_1=[-0.5,\,1,\,0.5]\)，平方和 1.5，余量 1.5。`],
          a: R`\(\dot{\mathbf q}=(0.5,\,1,\,1.5)\)；两个任务都满足` }
      ]
    },
    {
      t: '两指抓杯子', te: 'A two-finger grasp', ch: [8],
      d: R`0.8 kg 的杯子，两个硬点接触的手指水平对夹，指面摩擦系数 0.5。`,
      den: R`A cup of mass 0.8 kg is held by two opposing point fingers with friction coefficient 0.5.`,
      parts: [
        { pts: 3, q: R`以 2 m/s² 向上提起时，每个手指的法向力至少多大？`, en: R`What minimum normal force per finger is needed while lifting with 2 m/s² upward acceleration?`,
          s: [R`两指摩擦力之和要等于 \(m(g+a)\)。`, R`\(2\mu N\ge m(g+a)\)。`], a: R`\(N\ge9.45\) N` },
        { pts: 2, q: R`若两接触点的连线和接触法线成 30°，这个抓取还是力封闭的吗？`, en: R`If the line joining the contacts makes 30° with the contact normals, is the grasp still force-closed?`,
          s: [R`两点接触要求连线落在两个摩擦锥内，半角 \(\arctan0.5=26.6^\circ\)。`], a: R`不是：30° 超过 26.6°。` }
      ]
    },
    {
      t: '两手抬箱子', te: 'Two hands lifting a box', ch: [9],
      d: R`4 kg 的箱子静止水平端着。左手抓点在重心左侧 0.2 m，右手在右侧 0.3 m，只考虑竖直力。`,
      den: R`A 4 kg box is held level and at rest. The left hand grips 0.2 m to the left of the centre of mass, the right hand 0.3 m to the right; consider vertical forces only.`,
      parts: [
        { pts: 3, q: R`两手各承担多大的竖直力？两手再水平对压 10 N，合力变不变？`, en: R`How much vertical force does each hand carry? If both hands additionally squeeze horizontally with 10 N, does the resultant change?`,
          s: [R`力矩平衡：\(0.2f_1=0.3f_2\)，且 \(f_1+f_2=mg\)。`, R`对压的两个力在同一直线上、大小相等方向相反。`],
          a: R`左 23.5 N，右 15.7 N；合力和合力矩不变，那是内力。` }
      ]
    },
    {
      t: '走路时的两个点', te: 'Capture point and ZMP', ch: [10],
      d: R`倒立摆模型，重心高 0.8 m，脚底支撑区从踝前后 \(-0.08\) 到 \(0.14\) m。`,
      den: R`In the linear inverted pendulum model the centre of mass is 0.8 m high; the support region of the foot reaches from −0.08 m to 0.14 m.`,
      parts: [
        { pts: 2, q: R`重心在 \(x=0\)、向前速度 0.5 m/s。捕获点在哪？`, en: R`The CoM is at x = 0 with forward velocity 0.5 m/s. Where is the capture point?`,
          s: [R`\(\omega=\sqrt{g/h}=3.50\) s⁻¹，\(\xi=x+\dot x/\omega\)。`], a: R`\(\xi=0.143\) m` },
        { pts: 2, q: R`这一刻不迈步能停住吗？`, en: R`Can the robot stop without taking a step?`,
          s: [R`看捕获点在不在支撑区里。`], a: R`不能：0.143 m 略超出前沿 0.14 m（按本模型）。` },
        { pts: 2, q: R`另一时刻 \(x=0.02\) m、\(\ddot x=1.5\) m/s²。零力矩点在哪？脚会绕哪条边翻？`, en: R`At another instant x = 0.02 m and the acceleration is 1.5 m/s². Where is the ZMP, and which edge would the foot tip about?`,
          s: [R`\(p=x-(h/g)\ddot x\)。`], a: R`\(p=-0.102\) m，超出后沿 \(-0.08\) m，会绕后沿翻。` }
      ]
    },
    {
      t: '轮式底盘', te: 'A wheeled base', ch: [11],
      d: R`独轮车模型 \(\dot x=v\cos\theta,\ \dot y=v\sin\theta,\ \dot\theta=\omega\)。`,
      den: R`Consider the unicycle model \(\dot x=v\cos\theta,\ \dot y=v\sin\theta,\ \dot\theta=\omega\).`,
      parts: [
        { pts: 3, q: R`前视距离 \(b=0.25\) m，\(\theta=180^\circ\)。要让前视点以 \((0.3,\,0.1)\) m/s 移动，\(v,\omega\) 是多少？`, en: R`With look-ahead distance b = 0.25 m and θ = 180°, find v and ω such that the look-ahead point moves with velocity (0.3, 0.1) m/s.`,
          s: [R`\(v=u_x\cos\theta+u_y\sin\theta\)，\(\omega=(-u_x\sin\theta+u_y\cos\theta)/b\)。`], a: R`\(v=-0.3\) m/s（倒车），\(\omega=-0.4\) rad/s` },
        { pts: 3, q: R`从 \(\theta=0\) 出发：前进 0.5 m、左转 60°、后退 0.5 m、右转 60°。净位移多少？说明这和不能侧滑有没有矛盾。`, en: R`Starting with θ = 0, drive 0.5 m forward, turn 60° left, drive 0.5 m backward, turn 60° right. What is the net displacement, and does it contradict the no-slip constraint?`,
          s: [R`\(\Delta x=d(1-\cos\varphi)\)，\(\Delta y=-d\sin\varphi\)。`], a: R`\((0.25,\,-0.433)\) m。不矛盾：约束限制的是瞬时速度，组合动作仍能到达侧面。` }
      ]
    },
    {
      t: '看着画面控制', te: 'Image Jacobian and servoing', ch: [12],
      d: R`归一化像点 \((x,y)=(-0.2,\,0.3)\)，深度 \(Z=1.5\) m。`,
      den: R`A normalised image point (x, y) = (−0.2, 0.3) has depth Z = 1.5 m.`,
      parts: [
        { pts: 3, q: R`相机速度 \(\mathbf v=(0.1,\,0,\,0.2)\) m/s，绕光轴 \(\omega_z=0.5\) rad/s。求像点速度。`, en: R`The camera moves with v = (0.1, 0, 0.2) m/s and rotates about its optical axis with ωz = 0.5 rad/s. Find the image-point velocity.`,
          s: [R`\(\dot x=-v_x/Z+xv_z/Z+y\omega_z\)。`, R`\(\dot y=-v_y/Z+yv_z/Z-x\omega_z\)。`], a: R`\((\dot x,\dot y)=(0.057,\ 0.140)\) s⁻¹` },
        { pts: 2, q: R`固定相机闭环，周期 0.1 s，增益 4 s⁻¹，每步像素误差乘 \(1-T\lambda r\)。深度估计比 \(r\) 在什么范围内收敛？`, en: R`A fixed-camera loop with period 0.1 s and gain 4 s⁻¹ multiplies the pixel error by \(1-T\lambda r\) each step. For which depth ratios r does it converge?`,
          s: [R`\(\lvert1-0.4r\rvert<1\)。`], a: R`\(0<r<5\)` }
      ]
    }
  ]
});
})();
