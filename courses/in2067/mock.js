(function () {
const R = String.raw;
RCI.mock({
  title: '模拟考 A', min: 90, pts: 90,
  aids: '以当年公告为准。课程官网 2026/27 冬季学期页面写的是闭卷，可带一张手写 A4 纸的正反两面',
  probs: [
    {
      t: '两次固定轴旋转', te: 'Two rotations about fixed axes', ch: [1],
      d: R`坐标系 {B} 起初与 {A} 重合。先绕固定轴 \(\hat{\mathbf x}_A\) 转 90°，再绕固定轴 \(\hat{\mathbf z}_A\) 转 30°。取 \(\cos30^\circ=0.866\)。`,
      den: R`Frame {B} initially coincides with frame {A}. It is first rotated by 90° about the fixed axis \(\hat{\mathbf x}_A\), and then by 30° about the fixed axis \(\hat{\mathbf z}_A\). Use \(\cos30^\circ=0.866\).`,
      parts: [
        { pts: 2, q: R`求 \({}^{A}_{B}\mathbf R\)。`, en: R`Compute \({}^{A}_{B}\mathbf R\).`,
          s: [R`绕固定轴的旋转，后做的乘在左边：\({}^{A}_{B}\mathbf R=\mathbf R_z(30^\circ)\,\mathbf R_x(90^\circ)\)。顺序写反是这题最常见的丢分。`,
            R`相乘：\(\begin{bmatrix}0.866&-0.5&0\\0.5&0.866&0\\0&0&1\end{bmatrix}\begin{bmatrix}1&0&0\\0&0&-1\\0&1&0\end{bmatrix}\)，乘右边这个矩阵，相当于把左边矩阵的第 2、3 列换位，新的第 3 列取负。`],
          a: R`\({}^{A}_{B}\mathbf R=\begin{bmatrix}0.866&0&0.5\\0.5&0&-0.866\\0&1&0\end{bmatrix}\)` },
        { pts: 2, q: R`一点在 {B} 中是 \({}^{B}\mathbf p=(2,0,4)\)，两原点重合。求 \({}^{A}\mathbf p\)。`, en: R`A point has coordinates \({}^{B}\mathbf p=(2,0,4)\) in {B}; the two origins coincide. Compute \({}^{A}\mathbf p\).`,
          s: [R`已知 B 里的坐标、要 A 里的坐标，直接乘 \({}^{A}_{B}\mathbf R\)，不用转置。`,
            R`第 1 行：\(0.866\times2+0.5\times4=3.732\)；第 2 行：\(0.5\times2-0.866\times4=-2.464\)；第 3 行：0。`,
            R`检查长度：旋转不改变长度，\(3.732^2+2.464^2\approx20=2^2+4^2\)。`],
          a: R`\({}^{A}\mathbf p=(3.73,\ -2.46,\ 0)\)` },
        { pts: 2, q: R`若第二次改为绕转过之后的 \(\hat{\mathbf z}_B\) 转 30°，写出乘积顺序，并给出新矩阵第 3 行。结果与 (a) 相同吗？`, en: R`Suppose the second rotation is instead a rotation of 30° about the rotated axis \(\hat{\mathbf z}_B\). Write down the order of the product and give the third row of the new matrix. Is the result the same as in (a)?`,
          s: [R`绕自身轴的旋转依次右乘：\(\mathbf R_x(90^\circ)\,\mathbf R_z(30^\circ)\)。`,
            R`第 3 行 = \(\mathbf R_x(90^\circ)\) 的第 3 行 \((0,1,0)\) 乘 \(\mathbf R_z\)，取出 \(\mathbf R_z\) 的第 2 行。`],
          a: R`\(\mathbf R_x(90^\circ)\mathbf R_z(30^\circ)\)，第 3 行 \((0.5,\ 0.866,\ 0)\)；和 (a) 不同，旋转不可交换。` }
      ]
    },
    {
      t: '俯视相机看工件', te: 'A downward-looking camera', ch: [2],
      d: R`相机固定在工作台上方。\({}^{0}_{C}\mathbf T\)：相机相对底座绕 x 轴转 180°，原点在 \((0.5,\ 0.2,\ 1.2)\)。\({}^{C}_{O}\mathbf T\)：工件相对相机绕 z 轴转 90°，原点在 \((0.1,\ -0.3,\ 1.0)\)。单位 m。`,
      den: R`A camera is fixed above the work table. \({}^{0}_{C}\mathbf T\): relative to the base, the camera is rotated by 180° about x and its origin is at \((0.5,\ 0.2,\ 1.2)\). \({}^{C}_{O}\mathbf T\): relative to the camera, the object is rotated by 90° about z and its origin is at \((0.1,\ -0.3,\ 1.0)\). All lengths are in m.`,
      parts: [
        { pts: 3, q: R`求工件在底座中的位姿 \({}^{0}_{O}\mathbf T\)。`, en: R`Compute the pose \({}^{0}_{O}\mathbf T\) of the object in the base frame.`,
          s: [R`下标相消：\({}^{0}_{O}\mathbf T={}^{0}_{C}\mathbf T\,{}^{C}_{O}\mathbf T\)。`,
            R`\(\mathbf R_x(180^\circ)=\mathrm{diag}(1,-1,-1)\)。旋转部分 \(\mathrm{diag}(1,-1,-1)\,\mathbf R_z(90^\circ)\)：第 2、3 行变号。`,
            R`位置：把 \((0.1,-0.3,1.0)\) 的后两个分量变号得 \((0.1,0.3,-1.0)\)，再加相机原点。漏加原点是常见错误。`],
          a: R`\({}^{0}_{O}\mathbf T=\begin{bmatrix}0&-1&0&0.6\\-1&0&0&0.5\\0&0&-1&0.2\\0&0&0&1\end{bmatrix}\)` },
        { pts: 2, q: R`求 \({}^{C}_{0}\mathbf T\)（底座在相机中的位姿）。`, en: R`Compute \({}^{C}_{0}\mathbf T\), the pose of the base frame relative to the camera.`,
          s: [R`齐次变换的逆：旋转取 \(\mathbf R^{\top}\)，平移取 \(-\mathbf R^{\top}\mathbf t\)。`,
            R`\(\mathbf R^{\top}=\mathrm{diag}(1,-1,-1)\)，\(\mathbf R^{\top}\mathbf t=(0.5,\,-0.2,\,-1.2)\)，取负。`],
          a: R`\({}^{C}_{0}\mathbf T=\begin{bmatrix}1&0&0&-0.5\\0&-1&0&0.2\\0&0&-1&1.2\\0&0&0&1\end{bmatrix}\)` },
        { pts: 1, q: R`为什么不能把 4×4 的 \(\mathbf T\) 直接转置当作逆？`, en: R`Why is the inverse of a 4×4 transform \(\mathbf T\) not simply its transpose?`,
          s: [R`正交矩阵才有逆等于转置；看 \(\mathbf T\) 的列长度是否为 1。`],
          a: R`只有左上角 3×3 是正交的；带平移的 \(\mathbf T\) 整体不是正交矩阵，转置会把平移挪到最后一行。` }
      ]
    },
    {
      t: '球坐标机械臂的 DH 与正运动学', te: 'DH parameters and forward kinematics of a spherical arm', ch: [3, 4],
      d: R`一台 RRP 机械臂。关节 1 绕竖直轴 \(\hat{\mathbf z}_1\) 转动；关节 2 绕水平轴转动，与轴 1 垂直相交于离地高 \(h\) 处；关节 3 是移动关节，轴线与轴 2 垂直相交，伸出量 \(d_3>0\) 从该交点量到末端点 P。\(\theta_2=0\) 时手臂竖直向下；\(\theta_1=0,\ \theta_2=90^\circ\) 时手臂水平指向底座 \(\hat{\mathbf x}_0\)。\(\{0\}\) 放在地面。`,
      den: R`Consider an RRP manipulator. Joint 1 rotates about the vertical axis \(\hat{\mathbf z}_1\). Joint 2 rotates about a horizontal axis that intersects axis 1 at right angles at height \(h\) above the floor. Joint 3 is prismatic; its axis intersects axis 2 at right angles, and the extension \(d_3>0\) is measured from that intersection to the end point P. For \(\theta_2=0\) the arm points vertically downwards; for \(\theta_1=0,\ \theta_2=90^\circ\) the arm is horizontal and points along \(\hat{\mathbf x}_0\) of the base. Frame {0} is located on the floor.`,
      parts: [
        { pts: 5, q: R`按改进 DH 列出三行参数。`, en: R`Set up the three rows of the modified DH table.`,
          s: [R`\(\{0\}\) 在地面、\(\{1\}\) 原点在两轴交点，所以第 1 行 \(d_1=h\)，其余为 0。`,
            R`轴 1、2 相交，\(a_1=0\)；轴 2 水平，绕 \(\hat{\mathbf x}_1\) 从 \(\hat{\mathbf z}_1\) 转 \(90^\circ\) 得到。`,
            R`轴 2、3 相交，\(a_2=0\)；\(\alpha_2=90^\circ\) 使 \(\hat{\mathbf z}_3=\sin\theta_2\,\hat{\mathbf x}_1-\cos\theta_2\,\hat{\mathbf z}_1\)，正好符合题目的零位。\(\alpha_2\) 的正负号要用零位检查一次。`],
          a: R`\((\alpha_{i-1},a_{i-1},d_i,\theta_i)\)：\((0,0,h,\theta_1)\)、\((90^\circ,0,0,\theta_2)\)、\((90^\circ,0,d_3,0)\)` },
        { pts: 4, q: R`写出末端点 P 在底座中的坐标。`, en: R`Give the coordinates of the end point P in the base frame.`,
          s: [R`从交点出发，沿手臂走 \(d_3\)。手臂方向的竖直分量是 \(-\cos\theta_2\)，水平分量是 \(\sin\theta_2\)。`,
            R`水平分量再按 \(\theta_1\) 分到 x、y 两个方向，高度别漏掉 \(h\)。`],
          a: R`\(x=d_3s_2c_1,\ y=d_3s_2s_1,\ z=h-d_3c_2\)` },
        { pts: 2, q: R`取 \(h=1.0\) m，\(\theta_1=30^\circ,\ \theta_2=60^\circ,\ d_3=0.8\) m。求 P。`, en: R`Let \(h=1.0\) m, \(\theta_1=30^\circ,\ \theta_2=60^\circ\) and \(d_3=0.8\) m. Compute P.`,
          s: [R`先算水平伸出 \(d_3s_2=0.8\times0.866=0.693\) m。`, R`\(x=0.693\times0.866\)，\(y=0.693\times0.5\)，\(z=1-0.8\times0.5\)。`],
          a: R`P = \((0.6,\ 0.346,\ 0.6)\) m` }
      ]
    },
    {
      t: '工作台上的抓取点', te: 'A grasp point on the table', ch: [2, 5],
      d: R`平面 2R 臂，肩在底座原点，\(l_1=0.8\) m，\(l_2=0.5\) m。工作台坐标系 {T} 相对底座转 90°，原点在 \((0.2,\ 0.1)\)。工件在 {T} 中的位置是 \((0.6,\ -0.5)\)。`,
      den: R`A planar 2R arm has its shoulder at the base origin, with \(l_1=0.8\) m and \(l_2=0.5\) m. The table frame {T} is rotated by 90° relative to the base and its origin is at \((0.2,\ 0.1)\). The workpiece is located at \((0.6,\ -0.5)\) in {T}.`,
      parts: [
        { pts: 2, q: '求工件在底座中的坐标。', en: 'Compute the coordinates of the workpiece in the base frame.',
          s: [R`先旋转后平移：\({}^{0}\mathbf p=\mathbf R(90^\circ)\,{}^{T}\mathbf p+\mathbf t\)。`, R`转 90°：\((x,y)\to(-y,x)=(0.5,\ 0.6)\)，再加原点。`],
          a: R`\((0.7,\ 0.7)\) m` },
        { pts: 4, q: '求末端到达工件的全部关节角。', en: 'Compute all joint angle solutions that place the end effector on the workpiece.',
          s: [R`\(r^2=0.98\)。余弦定理：\(\cos\theta_2=\dfrac{0.98-0.64-0.25}{2\times0.8\times0.5}=0.1125\)。`,
            R`\(\theta_2=\pm83.5^\circ\)。正负两支都要写，只写一支会丢一半分。`,
            R`目标方向 \(\beta=45^\circ\)。修正角 \(\psi=\operatorname{atan2}(0.5s_2,\ 0.8+0.5c_2)=\operatorname{atan2}(\pm0.497,\ 0.856)=\pm30.1^\circ\)。`,
            R`\(\theta_1=\beta-\psi\)，符号与 \(\theta_2\) 配对。`],
          a: R`\((\theta_1,\theta_2)=(14.9^\circ,\ 83.5^\circ)\) 或 \((75.1^\circ,\ -83.5^\circ)\)` },
        { pts: 2, q: R`肩关节限位 \(0^\circ\le\theta_1\le60^\circ\)，肘关节限位 \(|\theta_2|\le120^\circ\)。哪组解可用？另外，在肘关节限位下，目标离底座的距离 \(r\) 最小能是多少？`, en: R`The joint limits are \(0^\circ\le\theta_1\le60^\circ\) for the shoulder and \(|\theta_2|\le120^\circ\) for the elbow. Which solution is admissible? Also determine the smallest distance \(r\) of a goal from the base that the elbow limit still permits.`,
          s: [R`逐组对照限位：\(75.1^\circ\) 超出肩限位。`, R`肘弯得越多目标越近：\(r^2_{\min}=l_1^2+l_2^2+2l_1l_2\cos120^\circ=0.89-0.4=0.49\)。几何上的内圈是 0.3 m，限位把它推到更外面。`],
          a: R`只有 \((14.9^\circ,\ 83.5^\circ)\) 可用；\(r\ge0.7\) m。` }
      ]
    },
    {
      t: '平面 3R 臂的雅可比与静力', te: 'Jacobian and statics of a planar 3R arm', ch: [6, 7],
      d: R`平面 3R 臂，\(l=(0.5,\ 0.4,\ 0.2)\) m。输出量取末端位置和朝向 \((x,y,\phi)\)，当前姿势 \(\theta=(90^\circ,\ -90^\circ,\ 90^\circ)\)。`,
      den: R`A planar 3R arm has \(l=(0.5,\ 0.4,\ 0.2)\) m. The outputs are the end-effector position and orientation \((x,y,\phi)\), and the current configuration is \(\theta=(90^\circ,\ -90^\circ,\ 90^\circ)\).`,
      parts: [
        { pts: 4, q: R`求当前姿势下的雅可比 \(\mathbf J\)。`, en: R`Compute the Jacobian \(\mathbf J\) in this configuration.`,
          s: [R`先写绝对角：\(\theta_1=90^\circ,\ \theta_{12}=0^\circ,\ \theta_{123}=90^\circ\)。正弦余弦里用的是累加角，用错成单个关节角是高频错误。`,
            R`第 \(j\) 列的前两行由第 \(j\) 个关节以外的各杆决定：x 行是 \(-\) 对应正弦项之和，y 行是对应余弦项之和。`,
            R`第 3 行全是 1：每个关节都让末端朝向转同样的量。`],
          a: R`\(\mathbf J=\begin{bmatrix}-0.7&-0.2&-0.2\\0.4&0.4&0\\1&1&1\end{bmatrix}\)` },
        { pts: 2, q: R`算 \(\det\mathbf J\)，并说出这台臂什么时候奇异。`, en: R`Compute \(\det\mathbf J\) and state when this arm is singular.`,
          s: [R`按第 1 行展开，三项是 \(-0.28,\ +0.08,\ 0\)。`, R`通式 \(\det\mathbf J=l_1l_2\sin\theta_2\)，和 \(\theta_3\) 无关。代 \(\theta_2=-90^\circ\) 核对。`],
          a: R`\(\det\mathbf J=-0.2\)；\(\theta_2=0^\circ\) 或 \(180^\circ\)（前两杆共线）时奇异。` },
        { pts: 3, q: R`末端对外施加力 \((F_x,F_y)=(20,\,-30)\) N 和力矩 \(M=5\) N·m，静止、不计重力。求关节力矩。`, en: R`The end effector exerts a force \((F_x,F_y)=(20,\,-30)\) N and a moment \(M=5\) N·m on the environment; the arm is at rest and gravity is neglected. Compute the joint torques.`,
          s: [R`\(\boldsymbol\tau=\mathbf J^{\top}(F_x,F_y,M)^{\top}\)：用 \(\mathbf J\) 的列去点乘力向量。忘记转置是这里最常丢分的地方。`,
            R`\(\tau_1=-14-12+5\)，\(\tau_2=-4-12+5\)，\(\tau_3=-4+0+5\)。`],
          a: R`\(\boldsymbol\tau=(-21,\ -11,\ 1)\) N·m` },
        { pts: 3, q: R`要让末端以 \(\dot x=0,\ \dot y=0.2\) m/s 运动且朝向不变，关节速度是多少？`, en: R`Which joint velocities move the end effector with \(\dot x=0,\ \dot y=0.2\) m/s while keeping its orientation constant?`,
          s: [R`解 \(\mathbf J\dot{\boldsymbol\theta}=(0,\,0.2,\,0)\)。第 2 行给出 \(\dot\theta_1+\dot\theta_2=0.5\)。`,
            R`第 3 行给出 \(\dot\theta_3=-0.5\)。代回第 1 行解出 \(\dot\theta_1=0\)。`],
          a: R`\(\dot{\boldsymbol\theta}=(0,\ 0.5,\ -0.5)\) rad/s` }
      ]
    },
    {
      t: '竖直平面内的伸缩臂：拉格朗日法', te: 'Lagrangian dynamics of a telescopic arm in a vertical plane', ch: [9],
      d: R`机械臂在竖直平面内：关节 1 转动，\(\theta\) 从水平量起；关节 2 沿臂伸缩。转动部分对关节 1 轴的转动惯量为 \(I_1\)，质量 \(m_1\)，质心固定在离轴 \(c\) 处。滑块是质点 \(m_2\)，离轴距离 \(r\)。无摩擦。`,
      den: R`An arm moves in a vertical plane: joint 1 is revolute, with \(\theta\) measured from the horizontal; joint 2 extends along the arm. The rotating part has moment of inertia \(I_1\) about the axis of joint 1, mass \(m_1\), and its centre of mass is fixed at distance \(c\) from the axis. The slider is a point mass \(m_2\) at distance \(r\) from the axis. There is no friction.`,
      parts: [
        { pts: 4, q: R`写出动能 \(K\) 和势能 \(U\)。`, en: R`Write down the kinetic energy \(K\) and the potential energy \(U\).`,
          s: [R`滑块速度有径向 \(\dot r\) 和切向 \(r\dot\theta\) 两个互相垂直的分量，平方相加。漏掉 \(\dot r^2\) 或 \(r^2\dot\theta^2\) 之一都会让后面全错。`,
            R`\(I_1\) 是关于关节轴的值，不用再加 \(m_1c^2\)。势能以轴的高度为零点。`],
          a: R`\(K=\tfrac12(I_1+m_2r^2)\dot\theta^2+\tfrac12m_2\dot r^2\)，\(U=(m_1c+m_2r)\,g\sin\theta\)` },
        { pts: 5, q: R`推导关节力矩 \(\tau\) 和推力 \(f\) 的方程。`, en: R`Derive the equations for the joint torque \(\tau\) and the joint force \(f\).`,
          s: [R`\(\dfrac{\partial L}{\partial\dot\theta}=(I_1+m_2r^2)\dot\theta\)。对时间求导时 \(r\) 也在变，多出 \(2m_2r\dot r\dot\theta\)，这是最常漏的一项。`,
            R`\(\dfrac{\partial L}{\partial\theta}=-(m_1c+m_2r)g\cos\theta\)。`,
            R`对 \(r\)：\(\dfrac{d}{dt}(m_2\dot r)=m_2\ddot r\)，\(\dfrac{\partial L}{\partial r}=m_2r\dot\theta^2-m_2g\sin\theta\)。`],
          a: R`\[\begin{aligned}\tau&=(I_1+m_2r^2)\ddot\theta+2m_2r\dot r\dot\theta+(m_1c+m_2r)gc_\theta\\f&=m_2\ddot r-m_2r\dot\theta^2+m_2gs_\theta\end{aligned}\]` },
        { pts: 4, q: R`取 \(I_1=0.5\) kg·m²，\(m_1=4\) kg，\(c=0.25\) m，\(m_2=2\) kg，\(g=9.81\)。在 \(\theta=60^\circ,\ r=0.6\) m，\(\dot\theta=2\) rad/s，\(\dot r=0.5\) m/s，\(\ddot\theta=1\) rad/s²，\(\ddot r=0\) 时求 \(\tau,\ f\)，并指出哪项是科氏项、哪项是离心项。`, en: R`Let \(I_1=0.5\) kg·m², \(m_1=4\) kg, \(c=0.25\) m, \(m_2=2\) kg and \(g=9.81\). For \(\theta=60^\circ,\ r=0.6\) m, \(\dot\theta=2\) rad/s, \(\dot r=0.5\) m/s, \(\ddot\theta=1\) rad/s² and \(\ddot r=0\), compute \(\tau\) and \(f\), and identify the Coriolis term and the centrifugal term.`,
          s: [R`\(M_{11}=0.5+2\times0.36=1.22\)。`, R`\(\tau=1.22+2\times2\times0.6\times0.5\times2+2.2\times9.81\times0.5=1.22+2.4+10.79\)。`,
            R`\(f=-2\times0.6\times4+2\times9.81\times0.866=-4.8+16.99\)。`,
            '两个不同速度的乘积是科氏项；同一个速度的平方是离心项。'],
          a: R`\(\tau=14.4\) N·m，\(f=12.2\) N；\(2m_2r\dot r\dot\theta\) 是科氏项，\(-m_2r\dot\theta^2\) 是离心项。` }
      ]
    },
    {
      t: '单杆的轨迹、受力与仿真', te: 'Trajectory, forces and simulation of a single link', ch: [8, 10],
      d: R`均匀细杆，质量 3 kg，长 0.8 m，一端铰接在竖直平面内，\(\theta\) 从水平量起。要求用三次多项式在 2 s 内从静止的 \(\theta=0\) 转到静止的 \(\theta=\pi/2\)。\(g=9.81\)，无摩擦。`,
      den: R`A uniform slender rod of mass 3 kg and length 0.8 m is hinged at one end and moves in a vertical plane; \(\theta\) is measured from the horizontal. It shall move with a cubic polynomial in 2 s from rest at \(\theta=0\) to rest at \(\theta=\pi/2\). Use \(g=9.81\); there is no friction.`,
      parts: [
        { pts: 3, q: R`求 \(\theta(t)\) 的系数，并给出 \(t=1\) s 时的 \(\theta,\ \dot\theta,\ \ddot\theta\)。`, en: R`Determine the coefficients of \(\theta(t)\) and give \(\theta,\ \dot\theta,\ \ddot\theta\) at \(t=1\) s.`,
          s: [R`起止速度为 0：\(a_0=a_1=0\)，\(a_2=3\Delta/T^2\)，\(a_3=-2\Delta/T^3\)。`, R`对称中点：\(\theta=\Delta/2\)，\(\dot\theta=1.5\Delta/T\)，\(\ddot\theta=0\)。`],
          a: R`\(\theta=1.178\,t^2-0.393\,t^3\)；\(t=1\)：\(45^\circ\)，1.178 rad/s，0` },
        { pts: 4, q: R`用牛顿–欧拉法求 \(t=1\) s 时铰链给杆的力和电机力矩。`, en: R`Use the Newton–Euler method to compute, at \(t=1\) s, the force the hinge exerts on the rod and the motor torque.`,
          s: [R`质心离轴 0.4 m。\(\ddot\theta=0\)，只有向心加速度 \(\omega^2\times0.4=0.555\) m/s²，指向铰链：\((-0.393,\,-0.393)\)。`,
            R`\(\mathbf F=m(\mathbf a_C-\mathbf g)\)，\(\mathbf g=(0,-9.81)\)，所以竖直分量要加 9.81。忘记重力或符号反了最常见。`,
            R`对铰链取矩：\(\tau=I_{O}\ddot\theta+mg\,(L/2)\cos45^\circ\)，这时第一项为 0。`],
          a: R`\(\mathbf F\approx(-1.18,\ 28.3)\) N，\(\tau\approx8.32\) N·m` },
        { pts: 2, q: R`\(t=0\) 时电机要出多大力矩？和 (b) 比较。`, en: R`Which motor torque is required at \(t=0\)? Compare it with (b).`,
          s: [R`起点 \(\ddot\theta=2a_2=2.356\) rad/s²，\(I_O=mL^2/3=0.64\) kg·m²。`, R`\(\tau=0.64\times2.356+3\times9.81\times0.4\)。`],
          a: R`\(13.3\) N·m，大于中点的 8.32：起点既要加速，力臂又最长。` },
        { pts: 3, q: R`手臂静止停在 \(45^\circ\) 时电机突然断电。取 \(\Delta t=0.05\) s，分别用半隐式欧拉和显式欧拉走一步，给出新的 \(\theta\)。`, en: R`The rod is at rest at \(45^\circ\) when the motor is switched off. With \(\Delta t=0.05\) s, perform one step of semi-implicit Euler and one step of explicit Euler, and give the new \(\theta\) for each.`,
          s: [R`正向动力学：\(\ddot\theta=-8.32/0.64=-13.0\) rad/s²。`, R`两种方法的速度一样：\(\dot\theta=-13.0\times0.05=-0.650\) rad/s。`,
            R`半隐式用新速度：\(\Delta\theta=-0.650\times0.05=-0.0325\) rad \(=-1.86^\circ\)。显式用旧速度 0，角度不动。`],
          a: R`半隐式 \(43.1^\circ\)；显式 \(45^\circ\)` }
      ]
    },
    {
      t: 'PID 与计算力矩设计', te: 'Design of a PID and a computed-torque controller', ch: [11],
      d: R`单关节：\(I\ddot\theta+b\dot\theta+mgr\cos\theta=\tau\)，\(I=0.9\) kg·m²，\(b=1.8\) N·m·s，\(mgr=6\) N·m。`,
      den: R`A single joint obeys \(I\ddot\theta+b\dot\theta+mgr\cos\theta=\tau\) with \(I=0.9\) kg·m², \(b=1.8\) N·m·s and \(mgr=6\) N·m.`,
      parts: [
        { pts: 4, q: R`调节到常值目标 \(\theta_d\)，用重力补偿加 PD。要求 \(\omega_n=12\) rad/s、临界阻尼，求 \(k_p,\ k_d\)。`, en: R`The joint is regulated to a constant target \(\theta_d\) by PD control with gravity compensation. Require \(\omega_n=12\) rad/s and critical damping; compute \(k_p\) and \(k_d\).`,
          s: [R`控制律 \(\tau=k_pe-k_d\dot\theta+mgr\cos\theta\)，代入得误差方程 \(I\ddot e+(b+k_d)\dot e+k_pe=0\)。`,
            R`和 \(I(s^2+24s+144)\) 逐项比：\(k_p=144I\)，\(b+k_d=24I\)。`,
            R`\(I\) 不是 1，必须乘上；摩擦 \(b\) 已经提供了一部分阻尼，要从 \(24I\) 里扣掉。`],
          a: R`\(k_p=129.6\) N·m/rad，\(k_d=19.8\) N·m·s/rad` },
        { pts: 4, q: R`再加积分项 \(k_i\int e\,dt\)，保持上面的 \(k_p,k_d\)。求稳定时 \(k_i\) 的范围。`, en: R`An integral term \(k_i\int e\,dt\) is added, keeping the gains \(k_p\) and \(k_d\) from above. Find the range of \(k_i\) for which the loop is stable.`,
          s: [R`求导一次得三阶特征方程 \(0.9s^3+21.6s^2+129.6s+k_i=0\)。`, R`三阶 Routh：系数全正，且 \(a_2a_1>a_3a_0\)，即 \(21.6\times129.6>0.9k_i\)。首项系数不是 1 时别忘了它。`],
          a: R`\(0<k_i<3110\) N·m/(rad·s)` },
        { pts: 2, q: R`不加积分，有 3 N·m 的恒定未知扰动时稳态误差多大？`, en: R`Without the integral term, how large is the steady-state error for an unknown constant disturbance of 3 N·m?`,
          s: [R`稳态时导数为 0，只剩 \(k_pe=3\)。`], a: R`\(e_{ss}=3/129.6=0.0231\) rad \(\approx1.33^\circ\)` },
        { pts: 3, q: R`改为跟踪轨迹 \(\theta_d(t)\)，写出计算力矩控制律，仍取 \(\omega_n=12\) rad/s、临界阻尼，并写出无扰动时的误差方程。`, en: R`Now the joint shall track a trajectory \(\theta_d(t)\). State the computed-torque control law for \(\omega_n=12\) rad/s and critical damping, and give the error equation without disturbances.`,
          s: [R`分解：\(\tau=I\,u+b\dot\theta+mgr\cos\theta\)，对象变成单位质量 \(\ddot\theta=u\)。`, R`单位质量上的增益不再乘 \(I\)：\(k_v=24\)，\(k_p=144\)；别忘前馈 \(\ddot\theta_d\)。`],
          a: R`\(\tau=0.9(\ddot\theta_d+24\dot e+144e)+1.8\dot\theta+6\cos\theta\)；\(\ddot e+24\dot e+144e=0\)` }
      ]
    },
    {
      t: '台面上的滑动加工', te: 'Sliding a tool on a flat surface', ch: [12],
      d: R`手持工具，平底贴在水平台面上，沿约束坐标系的 x 方向以 0.1 m/s 滑动，同时以 8 N 向下压。z 轴向上，忽略摩擦。\(f\) 指手对环境的力。`,
      den: R`A tool is held with its flat bottom against a horizontal table. It slides along the x axis of the constraint frame at 0.1 m/s while pressing downwards with 8 N. The z axis points upwards; friction is neglected. \(f\) denotes the force the hand exerts on the environment.`,
      parts: [
        { pts: 4, q: '列出自然约束、人工约束和选择矩阵（1 = 控力）。', en: 'State the natural constraints, the artificial constraints and the selection matrix (1 = force-controlled).',
          s: [R`平底贴台面：不能沿 z 平移，也不能绕 x、y 倾斜。这三个方向速度为 0。`,
            R`另外三个方向（沿 x、y 平移，绕 z 转）没有东西挡，对应的力或力矩为 0。`,
            R`每个方向上自然约束管了一个量，人工约束就管另一个；\(f_z\) 向下压，取负号。`],
          a: R`自然：\(v_z=0,\ \omega_x=\omega_y=0,\ f_x=f_y=0,\ n_z=0\)；人工：\(v_x=0.1,\ v_y=0,\ \omega_z=0,\ f_z=-8,\ n_x=n_y=0\)；\(\mathbf S=\mathrm{diag}(0,0,1,1,1,0)\)` },
        { pts: 3, q: R`z 方向：等效质量 \(m=2\) kg，台面刚度 \(k_e=5000\) N/m，\(x\) 为压入深度（取向下为正），\(f=k_ex\)。控制律 \(F=f_d+k_{pf}(f_d-f)-k_{df}\dot x\)，\(k_{pf}=3\)。求临界阻尼的 \(k_{df}\)。`, en: R`In the z direction the effective mass is \(m=2\) kg and the table stiffness is \(k_e=5000\) N/m; \(x\) is the penetration depth (positive downwards) and \(f=k_ex\). The control law is \(F=f_d+k_{pf}(f_d-f)-k_{df}\dot x\) with \(k_{pf}=3\). Compute \(k_{df}\) for critical damping.`,
          s: [R`对象 \(m\ddot x=F-f\)，代入控制律：\(m\ddot x+k_{df}\dot x+(1+k_{pf})k_ex=(1+k_{pf})f_d\)。`,
            R`临界阻尼 \(k_{df}=2\sqrt{m(1+k_{pf})k_e}=2\sqrt{2\times4\times5000}\)。漏掉 \(1+k_{pf}\) 是常见错误。`],
          a: R`\(k_{df}=400\) N·s/m` },
        { pts: 2, q: '若有 4 N 的未知恒定摩擦力沿 z 方向阻碍运动，稳态力误差是多少？', en: 'If an unknown constant friction force of 4 N opposes the motion in the z direction, what is the steady-state force error?',
          s: [R`稳态 \(\dot x=\ddot x=0\)：\((1+k_{pf})k_ex=(1+k_{pf})f_d-4\)。`, R`\(e_f=f_d-f=4/(1+k_{pf})\)。`],
          a: R`\(e_f=1\) N` }
      ]
    }
  ]
});
})();
