/* EI70140 模拟考 A（自编练习，不是真题）。de / dde / tde 是德语题面，考题页目前只显示中英文 */
(function () {
const R = String.raw;
RCI.mock({
  title: '模拟考 A', min: 90, pts: 90,
  aids: '以当年公告为准。本卷按闭卷、可带非编程计算器来设计；官方允许的辅助工具没有查证',
  probs: [
    {
      t: '两步动态规划与值迭代', te: 'Two-step dynamic programming and value iteration', tde: 'Zweistufige dynamische Programmierung und Werteiteration', ch: [1, 2, 3],
      d: R`系统 \(x_{k+1}=x_k+u_k\)。代价 \(J=\sum_{k=0}^{1}(x_k^2+2u_k^2)+3x_2^2\)。`,
      den: R`Consider \(x_{k+1}=x_k+u_k\) with cost \(J=\sum_{k=0}^{1}(x_k^2+2u_k^2)+3x_2^2\).`,
      dde: R`Gegeben ist \(x_{k+1}=x_k+u_k\) mit den Kosten \(J=\sum_{k=0}^{1}(x_k^2+2u_k^2)+3x_2^2\).`,
      parts: [
        { pts: 4, q: R`倒推求 \(V_1(x)\) 和最优反馈 \(u_1(x)\)。`, en: R`Compute \(V_1(x)\) and the optimal feedback \(u_1(x)\) by backward recursion.`, de: R`Bestimmen Sie durch Rückwärtsrekursion \(V_1(x)\) und die optimale Rückführung \(u_1(x)\).`,
          s: [R`\(V_2=3x^2\)。\(V_1=\min_u\,[x^2+2u^2+3(x+u)^2]\)。`, R`对 \(u\) 求导：\(4u+6(x+u)=0\)，\(u=-0.6x\)。`, R`代回：\(V_1=(1+\tfrac{2\cdot3}{2+3})x^2=2.2x^2\)。`],
          a: R`\(u_1=-0.6x,\ V_1=2.2x^2\)` },
        { pts: 3, q: R`求 \(x_0=3\) 时的 \(u_0\) 和最优总代价。`, en: R`For \(x_0=3\), give \(u_0\) and the optimal total cost.`, de: R`Geben Sie für \(x_0=3\) die Größe \(u_0\) und die optimalen Gesamtkosten an.`,
          s: [R`\(4u+4.4(x+u)=0\Rightarrow u_0=-\tfrac{11}{21}x\)。`, R`\(V_0=(1+\tfrac{2\cdot2.2}{4.2})x^2=\tfrac{43}{21}x^2\)。`],
          a: R`\(u_0=-11/7\approx-1.571\)，\(J^*=129/7\approx18.43\)` },
        { pts: 3, q: R`若 \(x_1\) 比预期多出 0.5，比较"照原计划的 \(u_1\)"和"反馈 \(u_1(x_1)\)"从第 1 步起的代价。`, en: R`Suppose \(x_1\) is 0.5 larger than planned. Compare the cost-to-go from stage 1 for the originally planned \(u_1\) and for the feedback \(u_1(x_1)\).`, de: R`Angenommen, \(x_1\) ist um 0,5 größer als geplant. Vergleichen Sie die Restkosten ab Stufe 1 für das ursprünglich geplante \(u_1\) und für die Rückführung \(u_1(x_1)\).`,
          s: [R`原计划 \(x_1=10/7\)，\(u_1=-6/7\)；实际 \(x_1=27/14\approx1.929\)。`, R`反馈：\(2.2x_1^2\approx8.18\)。`, R`开环：\(x_1^2+2(6/7)^2+3(x_1-6/7)^2\approx8.63\)。`],
          a: R`反馈 8.18，开环 8.63：反馈更小` },
        { pts: 4, q: R`时域无穷长、阶段代价仍为 \(x^2+2u^2\)。从 \(P_0=0\) 做两次值迭代，再求不动点和最优反馈。`, en: R`For the infinite horizon with stage cost \(x^2+2u^2\), perform two value iteration steps from \(P_0=0\), then find the fixed point and the optimal feedback.`, de: R`Führen Sie für unendlichen Horizont mit den Stufenkosten \(x^2+2u^2\) zwei Werteiterationen ab \(P_0=0\) durch und bestimmen Sie den Fixpunkt und die optimale Rückführung.`,
          s: [R`\(P_{i+1}=1+\dfrac{2P_i}{2+P_i}\)。`, R`\(P_1=1\)，\(P_2=5/3\)。`, R`\(P=1+2P/(2+P)\Rightarrow P^2-P-2=0\)，取正根。`],
          a: R`\(P=2,\ u=-\tfrac{P}{2+P}x=-0.5x\)` }
      ]
    },
    {
      t: '不稳定系统的 LQR', te: 'LQR for an unstable system', tde: 'LQR für ein instabiles System', ch: [4],
      d: R`\(x_{k+1}=2x_k+u_k\)，代价 \(\sum_k(3x_k^2+u_k^2)\)，无穷时域。`,
      den: R`Consider \(x_{k+1}=2x_k+u_k\) with the infinite-horizon cost \(\sum_k(3x_k^2+u_k^2)\).`,
      dde: R`Betrachten Sie \(x_{k+1}=2x_k+u_k\) mit den Kosten \(\sum_k(3x_k^2+u_k^2)\) über unendlichen Horizont.`,
      parts: [
        { pts: 4, q: R`写出并解离散代数里卡蒂方程。`, en: R`State and solve the discrete algebraic Riccati equation.`, de: R`Stellen Sie die diskrete algebraische Riccati-Gleichung auf und lösen Sie sie.`,
          s: [R`\(P=3+4P-\dfrac{4P^2}{1+P}\)。`, R`整理：\(P^2-6P-3=0\)，取正根。`],
          a: R`\(P=3+2\sqrt3\approx6.46\)` },
        { pts: 3, q: R`求增益 \(K\)（\(u=-Kx\)）和闭环极点。`, en: R`Compute the gain \(K\) (\(u=-Kx\)) and the closed-loop pole.`, de: R`Berechnen Sie die Verstärkung \(K\) (\(u=-Kx\)) und den Pol des geschlossenen Kreises.`,
          s: [R`\(K=\dfrac{2P}{1+P}\)。`, R`极点 \(2-K\)。`],
          a: R`\(K=\sqrt3\approx1.73\)，极点 \(2-\sqrt3\approx0.27\)` },
        { pts: 3, q: R`输入权重趋于无穷大时，闭环极点趋向多少？说明为什么不是 2。`, en: R`Where does the closed-loop pole tend as the input weight goes to infinity? Explain why it is not 2.`, de: R`Wohin strebt der Pol des geschlossenen Kreises, wenn das Eingangsgewicht gegen unendlich geht? Begründen Sie, warum es nicht 2 ist.`,
          s: [R`输入权重记作 \(r\)：\(P=3+\dfrac{4Pr}{r+P}\)，即 \(P^2-(3r+3)P-3r=0\)。`, R`\(r\) 很大时正根 \(P\approx3r\)，于是 \(K=\dfrac{2P}{r+P}\to\dfrac{6r}{4r}=1.5\)。`, R`极点 \(2-K\to0.5\)。不会停在 2：那要求 \(K=0\)，状态发散、代价无穷大。`],
          a: R`趋向 \(0.5\)` }
      ]
    },
    {
      t: '带约束的优化与内点法', te: 'Constrained optimization and interior-point method', tde: 'Beschränkte Optimierung und Innere-Punkte-Verfahren', ch: [5, 6],
      d: R`考虑 \(\min_{u}\,(u_1-2)^2+(u_2-1)^2\)，约束 \(u_1+u_2\le1\)。`,
      den: R`Consider \(\min_{u}\,(u_1-2)^2+(u_2-1)^2\) subject to \(u_1+u_2\le1\).`,
      dde: R`Gegeben sei \(\min_{u}\,(u_1-2)^2+(u_2-1)^2\) unter der Nebenbedingung \(u_1+u_2\le1\).`,
      parts: [
        { pts: 5, q: R`写出 KKT 条件并求解。`, en: R`Write down the KKT conditions and solve them.`, de: R`Stellen Sie die KKT-Bedingungen auf und lösen Sie sie.`,
          s: [R`\(2(u_1-2)+\lambda=0,\ 2(u_2-1)+\lambda=0\)，\(\lambda\ge0\)，\(\lambda(u_1+u_2-1)=0\)。`, R`无约束解 \((2,1)\) 不可行，约束激活。`, R`\(u_1-u_2=1,\ u_1+u_2=1\)。`],
          a: R`\(u^*=(1,0),\ \lambda=2\)` },
        { pts: 2, q: R`上限从 1 放宽到 1.1，最优值大约变化多少？`, en: R`The bound is relaxed from 1 to 1.1. Approximately how does the optimal value change?`, de: R`Die Schranke wird von 1 auf 1,1 gelockert. Wie ändert sich der optimale Wert näherungsweise?`,
          s: [R`乘子是最优值对上限的灵敏度：\(\Delta J\approx-\lambda\,\Delta b\)。`],
          a: R`约减小 0.2（精确值从 2 降到 1.805）` },
        { pts: 3, q: R`对一维问题 \(\min(u-2)^2\)，\(u\le1\)，加对数障碍 \(-\mu\log(1-u)\)。\(\mu=0.1\) 时的极小点是多少？`, en: R`For \(\min(u-2)^2\) with \(u\le1\), add the logarithmic barrier \(-\mu\log(1-u)\). Find the minimizer for \(\mu=0.1\).`, de: R`Für \(\min(u-2)^2\) mit \(u\le1\) wird die logarithmische Barriere \(-\mu\log(1-u)\) addiert. Bestimmen Sie den Minimierer für \(\mu=0{,}1\).`,
          s: [R`\(2(u-2)+\dfrac{\mu}{1-u}=0\)。`, R`\(2u^2-6u+4-\mu=0\)，取 \(u<1\) 的根 \(u=\tfrac{3-\sqrt{1+2\mu}}{2}\)。`],
          a: R`\(u\approx0.952\)` },
        { pts: 2, q: R`\(\mu\to0\) 时这个极小点趋向哪里？说明障碍法的含义。`, en: R`What happens to the minimizer as \(\mu\to0\), and what does this say about barrier methods?`, de: R`Was geschieht mit dem Minimierer für \(\mu\to0\), und was folgt daraus für Barriereverfahren?`,
          s: [R`代入上式。`], a: R`趋向约束解 \(u=1\)；从可行域内部沿中心路径逼近边界上的最优点` }
      ]
    },
    {
      t: '最小能量与最短时间', te: 'Minimum energy and minimum time', tde: 'Energieminimale und zeitoptimale Steuerung', ch: [7],
      d: R`双积分器 \(\dot p=v,\ \dot v=u\)，从 \(p=-1,v=0\) 到 \(p=0,v=0\)。`,
      den: R`A double integrator \(\dot p=v,\ \dot v=u\) is steered from \(p=-1,v=0\) to \(p=0,v=0\).`,
      dde: R`Ein Doppelintegrator \(\dot p=v,\ \dot v=u\) wird von \(p=-1,v=0\) nach \(p=0,v=0\) gesteuert.`,
      parts: [
        { pts: 4, q: R`终端时间固定 \(T=2\)，最小化 \(\int_0^2\tfrac12u^2\,dt\)。用庞特里亚金原理说明 \(u^*\) 的形式并求出它。`, en: R`With fixed \(T=2\), minimize \(\int_0^2\tfrac12u^2\,dt\). Use Pontryagin's principle to derive the form of \(u^*\) and compute it.`, de: R`Minimieren Sie bei fester Endzeit \(T=2\) das Integral \(\int_0^2\tfrac12u^2\,dt\). Leiten Sie mit dem Pontrjagin-Prinzip die Form von \(u^*\) her und berechnen Sie sie.`,
          s: [R`\(H=\tfrac12u^2+\lambda_1v+\lambda_2u\)；\(\dot\lambda_1=0,\ \dot\lambda_2=-\lambda_1\)，故 \(\lambda_2\) 线性，\(u=-\lambda_2\) 也线性：\(u=a+bt\)。`, R`末速度零：\(2a+2b=0\)。末位置：\(-1+2a+\tfrac43b=0\)。`],
          a: R`\(u^*(t)=1.5(1-t)\)` },
        { pts: 2, q: R`求对应的最小能量。`, en: R`Compute the minimal cost.`, de: R`Berechnen Sie die minimalen Kosten.`,
          s: [R`\(\tfrac12\cdot2.25\int_0^2(1-t)^2dt=\tfrac12\cdot2.25\cdot\tfrac23\)。`], a: R`0.75` },
        { pts: 4, q: R`改为 \(|u|\le1\)、时间最短。给出控制律、切换时刻和最短时间。`, en: R`Now minimize the final time subject to \(|u|\le1\). Give the control, the switching instant and the minimal time.`, de: R`Minimieren Sie nun die Endzeit unter \(|u|\le1\). Geben Sie die Steuerung, den Umschaltzeitpunkt und die minimale Zeit an.`,
          s: [R`时间最优为 bang-bang，最多切换一次。`, R`加速 \(t_s\)、再等时间减速：\(2\cdot\tfrac12t_s^2=1\)。`],
          a: R`\(u=+1\ (t<1)\)，\(u=-1\ (t>1)\)，\(T^*=2\)` }
      ]
    },
    {
      t: '带终端代价和扰动的 MPC', te: 'MPC with terminal cost and disturbance', tde: 'MPC mit Endkosten und Störung', ch: [8, 9, 10],
      d: R`\(x^+=x+u\)，\(|u|\le1\)。单步 MPC：\(\min_u\ x^2+u^2+Px_1^2\)，\(x_1=x+u\)，\(P=1.618\)（阶段代价 \(x^2+u^2\) 的里卡蒂解）。`,
      den: R`Consider \(x^+=x+u\) with \(|u|\le1\) and the one-step MPC problem \(\min_u x^2+u^2+Px_1^2\), \(x_1=x+u\), where \(P=1.618\) solves the Riccati equation for the stage cost \(x^2+u^2\).`,
      dde: R`Betrachten Sie \(x^+=x+u\) mit \(|u|\le1\) und das Ein-Schritt-MPC-Problem \(\min_u x^2+u^2+Px_1^2\), \(x_1=x+u\), wobei \(P=1{,}618\) die Riccati-Gleichung zu den Stufenkosten \(x^2+u^2\) löst.`,
      parts: [
        { pts: 4, q: R`从 \(x=3\) 出发，求闭环前三步的输入和状态。`, en: R`Starting at \(x=3\), compute the first three closed-loop inputs and states.`, de: R`Berechnen Sie ausgehend von \(x=3\) die ersten drei Eingänge und Zustände des geschlossenen Kreises.`,
          s: [R`无约束解 \(u=-\dfrac{P}{1+P}x=-0.618x\)，超界就截断。`, R`\(x=3,2\) 时截到 \(-1\)；\(x=1\) 时 \(u=-0.618\)。`],
          a: R`\(u=-1,-1,-0.618\)；\(x=2,\ 1,\ 0.382\)` },
        { pts: 3, q: R`给出 LQR 律 \(u=-0.618x\) 不违反输入约束的最大不变集。`, en: R`Give the largest invariant set on which the LQR law \(u=-0.618x\) satisfies the input constraint.`, de: R`Geben Sie die größte invariante Menge an, auf der das LQR-Gesetz \(u=-0{,}618x\) die Stellgrößenbeschränkung einhält.`,
          s: [R`要 \(0.618|x|\le1\)。`, R`闭环 \(x^+=0.382x\)，绝对值只减不增，所以该区间不变。`],
          a: R`\(|x|\le1.618\)` },
        { pts: 3, q: R`以该集合为终端约束时，单步 MPC 的可行域是什么？为什么递归可行？`, en: R`With this set as terminal constraint, what is the feasible set of the one-step MPC, and why is it recursively feasible?`, de: R`Was ist mit dieser Menge als Endbedingung der zulässige Bereich der Ein-Schritt-MPC, und warum ist sie rekursiv zulässig?`,
          s: [R`需要某个 \(|u|\le1\) 使 \(|x+u|\le1.618\)。`, R`下一状态落在终端集内，而终端集包含在可行域内。`],
          a: R`\(|x|\le2.618\)；下一状态在终端集里，从那里仍有可行解` },
        { pts: 4, q: R`加扰动 \(x^+=x+u+w\)，\(|w|\le0.2\)。用 \(u=v-0.618(x-z)\) 做管子 MPC，求误差界和名义输入 \(v\) 的收紧约束。`, en: R`Add a disturbance \(x^+=x+u+w\) with \(|w|\le0.2\). For tube MPC with \(u=v-0.618(x-z)\), compute the error bound and the tightened constraint on \(v\).`, de: R`Nun gilt \(x^+=x+u+w\) mit \(|w|\le0{,}2\). Berechnen Sie für die Tube-MPC mit \(u=v-0{,}618(x-z)\) die Fehlerschranke und die verschärfte Beschränkung für \(v\).`,
          s: [R`\(e^+=0.382e+w\)，界为 \(0.2/(1-0.382)\)。`, R`\(|v|\le1-0.618\times0.324\)。`],
          a: R`\(|e|\le0.324\)，\(|v|\le0.8\)` }
      ]
    },
    {
      t: '学模型与机会约束', te: 'Model learning and chance constraints', tde: 'Modelllernen und Wahrscheinlichkeitsrestriktionen', ch: [11, 12],
      d: R`模型 \(y=bu+\epsilon\)，\(\epsilon\sim\mathcal N(0,0.25)\)，先验 \(b\sim\mathcal N(0,1)\)。数据 \((u,y)=(1,0.6),(2,0.9)\)。`,
      den: R`Consider \(y=bu+\epsilon\) with \(\epsilon\sim\mathcal N(0,0.25)\) and prior \(b\sim\mathcal N(0,1)\). The data are \((u,y)=(1,0.6),(2,0.9)\).`,
      dde: R`Gegeben sei \(y=bu+\epsilon\) mit \(\epsilon\sim\mathcal N(0;0{,}25)\) und dem Prior \(b\sim\mathcal N(0,1)\). Die Daten sind \((u,y)=(1;0{,}6),(2;0{,}9)\).`,
      parts: [
        { pts: 4, q: R`求 \(b\) 的后验均值和方差。`, en: R`Compute the posterior mean and variance of \(b\).`, de: R`Berechnen Sie A-posteriori-Mittelwert und -Varianz von \(b\).`,
          s: [R`精度 \(=1+(1+4)/0.25=21\)。`, R`均值 \(=\dfrac{(0.6+1.8)/0.25}{21}=\dfrac{9.6}{21}\)。`],
          a: R`均值 0.457，方差 \(1/21\approx0.048\)` },
        { pts: 3, q: R`给出 \(u=1.5\) 处新观测 \(y\) 的预测分布。`, en: R`Give the predictive distribution of a new observation \(y\) at \(u=1.5\).`, de: R`Geben Sie die Prädiktionsverteilung einer neuen Beobachtung \(y\) bei \(u=1{,}5\) an.`,
          s: [R`均值 \(1.5\times0.457\)。`, R`方差 \(=1.5^2/21+0.25\)。`],
          a: R`\(\mathcal N(0.686,\ 0.357)\)` },
        { pts: 3, q: R`要求 \(\Pr(y\le1.5)\ge95\%\)（\(\kappa=1.645\)）。\(u=1.5\) 满足吗？`, en: R`We require \(\Pr(y\le1.5)\ge95\%\) (\(\kappa=1.645\)). Does \(u=1.5\) satisfy this?`, de: R`Gefordert ist \(\Pr(y\le1{,}5)\ge95\,\%\) (\(\kappa=1{,}645\)). Erfüllt \(u=1{,}5\) diese Bedingung?`,
          s: [R`\(0.686+1.645\sqrt{0.357}\approx1.67\)。`], a: R`不满足（1.67 大于 1.5）` },
        { pts: 4, q: R`另一个高斯过程（\(k(x,x)=1\)，噪声方差 0.25）只有一个观测 \(y_1=1\)。某查询点与它的核值为 0.8。求均值和方差；若观测值变成 3，方差变吗？`, en: R`A separate Gaussian process (\(k(x,x)=1\), noise variance 0.25) has one observation \(y_1=1\). The kernel value between a test point and the data point is 0.8. Compute mean and variance. Does the variance change if the observation were 3?`, de: R`Ein weiterer Gauß-Prozess (\(k(x,x)=1\), Rauschvarianz 0,25) hat eine Beobachtung \(y_1=1\). Der Kernwert zwischen Testpunkt und Datenpunkt ist 0,8. Berechnen Sie Mittelwert und Varianz. Ändert sich die Varianz, wenn die Beobachtung 3 wäre?`,
          s: [R`\(\mu=0.8\times1/1.25\)。`, R`\(v=1-0.8^2/1.25\)。公式里没有 \(y\)。`],
          a: R`均值 0.64，方差 0.488；方差不变` }
      ]
    },
    {
      t: '强化学习的三种更新', te: 'Three reinforcement learning updates', tde: 'Drei Lernupdates im Reinforcement Learning', ch: [13, 14],
      d: R`\(Q(A,\ell)=2\)，状态 B 的两个动作价值为 \(Q(B,1)=1,\ Q(B,2)=5\)。在 A 做 \(\ell\) 得 \(r=-1\) 到 B，行为策略接着实际选了动作 1。\(\gamma=0.9,\ \alpha=0.5\)。`,
      den: R`Let \(Q(A,\ell)=2\), \(Q(B,1)=1\), \(Q(B,2)=5\). Taking \(\ell\) in A yields \(r=-1\) and leads to B, where the behaviour policy then actually chooses action 1. \(\gamma=0.9\), \(\alpha=0.5\).`,
      dde: R`Es gelte \(Q(A,\ell)=2\), \(Q(B,1)=1\), \(Q(B,2)=5\). Die Aktion \(\ell\) in A liefert \(r=-1\) und führt nach B, wo die Verhaltensstrategie tatsächlich Aktion 1 wählt. \(\gamma=0{,}9\), \(\alpha=0{,}5\).`,
      parts: [
        { pts: 3, q: R`做 SARSA 更新。`, en: R`Perform the SARSA update.`, de: R`Führen Sie das SARSA-Update durch.`,
          s: [R`目标 \(-1+0.9\times1=-0.1\)。`], a: R`\(Q(A,\ell)=0.95\)` },
        { pts: 3, q: R`做 Q-learning 更新。`, en: R`Perform the Q-learning update.`, de: R`Führen Sie das Q-Learning-Update durch.`,
          s: [R`目标 \(-1+0.9\times5=3.5\)。`], a: R`\(Q(A,\ell)=2.75\)` },
        { pts: 2, q: R`若该回合实际回报依次为 \(-1,0,4\) 后结束，做蒙特卡洛更新（步长 0.5）。`, en: R`If the episode's rewards are \(-1,0,4\) and it then ends, perform the Monte Carlo update with step size 0.5.`, de: R`Falls die Episode die Belohnungen \(-1,0,4\) liefert und dann endet, führen Sie das Monte-Carlo-Update mit Schrittweite 0,5 durch.`,
          s: [R`\(G=-1+0+0.81\times4=2.24\)。`], a: R`\(Q(A,\ell)=2.12\)` },
        { pts: 2, q: R`上面哪个算法是异策略的？一句话说明。`, en: R`Which of the algorithms above is off-policy? Explain in one sentence.`, de: R`Welches der obigen Verfahren ist off-policy? Begründen Sie in einem Satz.`,
          s: [R`看目标里的下一动作从哪来。`], a: R`Q-learning：目标对下一动作取最大，与实际选了什么无关` }
      ]
    },
    {
      t: '策略梯度与安全过滤', te: 'Policy gradient and safety filter', tde: 'Policy Gradient und Sicherheitsfilter', ch: [15],
      d: R`高斯策略 \(u\sim\mathcal N(\mu,1)\)，当前 \(\mu=0.5\)。`,
      den: R`Consider a Gaussian policy \(u\sim\mathcal N(\mu,1)\) with current mean \(\mu=0.5\).`,
      dde: R`Betrachten Sie eine Gauß-Strategie \(u\sim\mathcal N(\mu,1)\) mit dem aktuellen Mittelwert \(\mu=0{,}5\).`,
      parts: [
        { pts: 3, q: R`抽到 \(u=1.5\)，回报 \(G=2\)，基线 \(b=-1\)，步长 0.1。求新的 \(\mu\)。`, en: R`The sample is \(u=1.5\) with return \(G=2\), baseline \(b=-1\) and step size 0.1. Compute the new \(\mu\).`, de: R`Die Stichprobe ist \(u=1{,}5\) mit Return \(G=2\), Baseline \(b=-1\) und Schrittweite 0,1. Berechnen Sie das neue \(\mu\).`,
          s: [R`\(\nabla_\mu\log\pi=u-\mu=1\)。`, R`梯度估计 \(1\times(2-(-1))=3\)。`], a: R`\(\mu=0.8\)` },
        { pts: 3, q: R`系统 \(x^+=x+0.5u\)，安全集 \(x\le1\)，当前 \(x=0.8\)，策略给 \(u=0.8\)。安全过滤后的输入是多少？`, en: R`For \(x^+=x+0.5u\) with safe set \(x\le1\), the state is \(x=0.8\) and the policy proposes \(u=0.8\). What input does the safety filter apply?`, de: R`Für \(x^+=x+0{,}5u\) mit der sicheren Menge \(x\le1\) gilt \(x=0{,}8\), die Strategie schlägt \(u=0{,}8\) vor. Welchen Eingang gibt der Sicherheitsfilter aus?`,
          s: [R`要求 \(0.8+0.5u\le1\)，取离 0.8 最近的可行值。`], a: R`\(u=0.4\)` }
      ]
    }
  ]
});
})();
