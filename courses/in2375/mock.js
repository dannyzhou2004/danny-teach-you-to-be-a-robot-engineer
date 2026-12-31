/* IN2375 模拟考：自编题，不是往年题。90 分钟 90 分，覆盖全部 14 章 */
(function () {
  const R = String.raw;
  RCI.mock({
    title: '模拟考', min: 90, pts: 90,
    aids: '官方描述只说笔试 90 分钟；能带什么、能不能用计算器，以当年公告为准。本卷数字手算得动',
    probs: [
      { t: '检测打分', te: 'Scoring a detector', ch: [1],
        d: R`一类物体共有 3 个真框。检测器给出 5 个框，按分数从高到低判定为：对、错、对、错、对。`,
        den: R`There are 3 ground-truth boxes of one class. A detector returns 5 boxes; sorted by decreasing score they are: TP, FP, TP, FP, TP.`,
        parts: [
          { pts: 6, q: R`依次写出前 1 到前 5 个框的查准率和查全率。`, en: R`Give precision and recall after each of the 5 boxes.`, s: [R`查准率 = 已对的个数 ÷ 已看的个数`, R`查全率 = 已对的个数 ÷ 3`], a: R`查准率 1、1/2、2/3、1/2、3/5；查全率 1/3、1/3、2/3、2/3、1` },
          { pts: 4, q: R`用插值后的台阶（全部查全率点）算 AP。`, en: R`Compute AP using the interpolated precision at all recall points.`, s: [R`三段查全率各宽 1/3`, R`各段取它右边最大的查准率：1、2/3、3/5`, R`\((1+2/3+3/5)/3\)`], a: R`约 0.756` }
        ] },
      { t: '两阶段和一阶段', te: 'Two-stage and one-stage detectors', ch: [2, 3],
        parts: [
          { pts: 6, q: R`锚框中心 (100, 80)、宽 64、高 128；真框中心 (116, 64)、宽 128、高 64。写出四个编码量。`, en: R`An anchor is centred at (100, 80) with width 64 and height 128; the ground-truth box is centred at (116, 64) with width 128 and height 64. Give the four regression targets.`, s: [R`\(t_x=(116-100)/64\)，\(t_y=(64-80)/128\)`, R`\(t_w=\ln(128/64)\)，\(t_h=\ln(64/128)\)`], a: R`\((0.25,\,-0.125,\,0.693,\,-0.693)\)` },
          { pts: 3, q: R`特征图 50×38，每个位置 9 个锚框。一共多少个锚框？`, en: R`A feature map of size 50 x 38 has 9 anchors per location. How many anchors are there in total?`, s: [R`\(50\times38\times9\)`], a: R`17100` },
          { pts: 3, q: R`某样本的正确类概率 \(p_t=0.7\)，\(\gamma=2\)。焦点损失是交叉熵的多少倍？损失值是多少？`, en: R`A sample assigns probability 0.7 to its correct class and gamma = 2. By which factor does the focal loss reduce the cross-entropy, and what is its value?`, s: [R`因子 \((1-p_t)^\gamma=0.09\)`, R`\(0.09\times(-\ln0.7)\)`], a: R`0.09 倍；约 0.0321` },
          { pts: 2, q: R`最早版 YOLO 式输出：每边 \(S=9\) 格、每格 2 个框、5 类。输出多少个数？`, en: R`A YOLO-style head uses a 9 x 9 grid, 2 boxes per cell and 5 classes. How many numbers does it output?`, s: [R`每格 \(2\times5+5=15\)`, R`\(9\times9\times15\)`], a: R`1215` }
        ] },
      { t: '用点检测与一对一匹配', te: 'Point-based detection and matching', ch: [4, 5],
        parts: [
          { pts: 3, q: R`特征点在原图 (200, 120)，预测到左、上、右、下四边的距离为 30、20、90、60。写出框。`, en: R`A location (200, 120) predicts distances 30, 20, 90 and 60 to the left, top, right and bottom sides. Give the box.`, s: [R`左上 \((200-30,\,120-20)\)，右下 \((200+90,\,120+60)\)`], a: R`(170, 100, 290, 180)` },
          { pts: 3, q: R`接上题，算中心度。`, en: R`Compute the center-ness of that location.`, s: [R`\(\sqrt{\frac{30}{90}\cdot\frac{20}{60}}\)`], a: R`1/3` },
          { pts: 4, q: R`3 个预测和 3 个真物体的匹配代价按行为 (5, 2, 8)、(3, 7, 4)、(6, 1, 9)。求总代价最小的一对一匹配。`, en: R`The matching cost matrix between 3 predictions (rows) and 3 objects has rows (5,2,8), (3,7,4), (6,1,9). Find the minimum-cost one-to-one matching.`, s: [R`6 种排法逐个加`, R`\(5+4+1=10\) 最小`], a: R`预测 1→物体 1，2→3，3→2，总代价 10` }
        ] },
      { t: '两种分割', te: 'Semantic and instance segmentation', ch: [6, 7],
        parts: [
          { pts: 2, q: R`三层 3×3 卷积，步幅 1，空洞率 1、2、4。感受野多宽？`, en: R`Three 3x3 convolutions with stride 1 have dilation rates 1, 2 and 4. How wide is the receptive field?`, s: [R`\(1+2\times(1+2+4)\)`], a: R`15` },
          { pts: 4, q: R`两类的混淆矩阵（行是真值，列是预测）为 (70, 10)、(8, 12)。求像素准确率和 mIoU。`, en: R`A two-class confusion matrix (rows: truth, columns: prediction) has rows (70,10) and (8,12). Compute pixel accuracy and mIoU.`, s: [R`准确率 \(82/100\)`, R`IoU：\(70/88\) 和 \(12/30\)`], a: R`0.82；约 0.598` },
          { pts: 3, q: R`四个角的值：左上 3、右上 11、左下 5、右下 17。求点 (0.25, 0.5) 的双线性插值。`, en: R`Corner values are 3 (top left), 11 (top right), 5 (bottom left) and 17 (bottom right). Interpolate bilinearly at (0.25, 0.5).`, s: [R`上边 \(0.75\times3+0.25\times11=5\)`, R`下边 \(0.75\times5+0.25\times17=8\)`, R`中间取一半`], a: R`6.5` },
          { pts: 3, q: R`步幅 16，框左边 x = 151。向下取整让左边偏了几个像素？RoIAlign 怎么避免？`, en: R`With stride 16 a box starts at x = 151. What pixel offset does flooring cause, and how does RoIAlign avoid it?`, s: [R`\(\lfloor151/16\rfloor=9\)，\(9\times16=144\)`, R`保留小数坐标，在非整数点上插值取样`], a: R`7 像素；不取整、用双线性插值` }
        ] },
      { t: '全景质量', te: 'Panoptic quality', ch: [8],
        d: R`某一类有 3 对配上，IoU 为 0.85、0.75、0.65；另有 1 个多报、2 个漏掉。`,
        den: R`One class has 3 matched pairs with IoU 0.85, 0.75 and 0.65, plus 1 false positive and 2 false negatives.`,
        parts: [
          { pts: 6, q: R`求 SQ、RQ、PQ。`, en: R`Compute SQ, RQ and PQ.`, s: [R`\(\mathrm{SQ}=2.25/3\)`, R`\(\mathrm{RQ}=3/(3+0.5+1)\)`, R`相乘`], a: R`0.75；2/3；0.5` },
          { pts: 2, q: R`为什么 IoU 大于 0.5 就能直接配对，不用解指派问题？`, en: R`Why does an IoU above 0.5 determine the matching without solving an assignment problem?`, s: [R`全景结果里区域互不重叠`, R`两个不重叠的区域不可能都盖住同一区域的一半以上`], a: R`配对自动唯一` }
        ] },
      { t: '单目标与多目标跟踪', te: 'Single and multiple object tracking', ch: [9, 10],
        parts: [
          { pts: 3, q: R`模板 [1, 2, 3]，窗口 [3, 1, 5]。归一化互相关是多少？`, en: R`Compute the normalised cross-correlation of template [1,2,3] and window [3,1,5].`, s: [R`减均值：[−1, 0, 1] 和 [0, −2, 2]`, R`\(2/(\sqrt2\sqrt8)\)`], a: R`0.5` },
          { pts: 3, q: R`上一帧位置 20，速度 3，本帧观测 27，K = 0.5。求纠正后的位置。`, en: R`Last position 20, velocity 3, measurement 27, K = 0.5. Give the corrected position.`, s: [R`预测 23`, R`\(23+0.5\times4\)`], a: R`25` },
          { pts: 4, q: R`一段视频共 40 个真框：漏检 5、误报 2、身份切换 1。求 MOTA。`, en: R`A sequence has 40 ground-truth boxes, 5 misses, 2 false positives and 1 identity switch. Compute MOTA.`, s: [R`\(1-(5+2+1)/40\)`], a: R`0.8` },
          { pts: 4, q: R`同一段视频，整段最优身份匹配得 IDTP = 28。求 IDF1。`, en: R`For the same sequence the best global identity matching gives IDTP = 28. Compute IDF1.`, s: [R`预测框数 \(40-5+2=37\)`, R`IDFP \(=37-28=9\)，IDFN \(=40-28=12\)`, R`\(56/(56+9+12)\)`], a: R`约 0.727` }
        ] },
      { t: '图上跟踪与视频分割', te: 'Graph-based tracking and video segmentation', ch: [11, 12],
        parts: [
          { pts: 4, q: R`进出场费用各 1.5，两个检测 p = 0.8，中间边费用 0.7。检测费用取 ln((1−p)/p)。这条轨迹费用多少？该选吗？`, en: R`Entry and exit cost 1.5 each, two detections have p = 0.8 and the edge between them costs 0.7; node cost is ln((1-p)/p). What is the track cost, and should it be selected?`, s: [R`节点各 \(\ln0.25=-1.386\)`, R`\(1.5-1.386+0.7-1.386+1.5\)`], a: R`约 0.93，大于 0，不选` },
          { pts: 2, q: R`链上节点只和邻居传消息。相距 4 条边的两个节点至少几轮后能互相影响？`, en: R`In message passing along a chain, after how many rounds can two nodes that are 4 edges apart influence each other?`, s: [R`每轮传一条边`], a: R`4 轮` },
          { pts: 4, q: R`预测掩码 300 像素，真值 360，交 270；边界查准 0.75、查全 0.9。求 J、F 和 J&F。`, en: R`The predicted mask has 300 pixels, the ground truth 360 and they share 270; boundary precision is 0.75 and recall 0.9. Compute J, F and J&F.`, s: [R`\(J=270/390\)`, R`\(F=2\times0.75\times0.9/1.65\)`, R`取平均`], a: R`约 0.692；约 0.818；约 0.755` }
        ] },
      { t: '三维与预测', te: '3D detection and trajectory prediction', ch: [13, 14],
        parts: [
          { pts: 4, q: R`盒子 A 占 x∈[0,2]、y∈[0,2]、z∈[0,2]；盒子 B 占 x∈[1,3]、y∈[0,2]、z∈[0,1]。求三维 IoU。`, en: R`Box A spans x in [0,2], y in [0,2], z in [0,2]; box B spans x in [1,3], y in [0,2], z in [0,1]. Compute the 3D IoU.`, s: [R`重叠 1、2、1，交 2`, R`体积 8 和 4，并 10`], a: R`0.2` },
          { pts: 2, q: R`f = 600，cx = 320。点 X = 1.2 m、Z = 4 m 投影到 u 多少？`, en: R`With f = 600 and cx = 320, what is u for a point with X = 1.2 m and Z = 4 m?`, s: [R`\(600\times0.3+320\)`], a: R`500` },
          { pts: 3, q: R`一条预测三步的偏差为 0.3、0.4、0.8 m。求 ADE 和 FDE。`, en: R`A predicted trajectory has errors 0.3, 0.4 and 0.8 m over three steps. Compute ADE and FDE.`, s: [R`平均 \(1.5/3\)`, R`最后一步`], a: R`0.5 m；0.8 m` },
          { pts: 3, q: R`上一步位置 (1, 4)，当前 (1.4, 3.7)。匀速模型预测 3 步后在哪？`, en: R`The previous position was (1,4) and the current one is (1.4,3.7). Where does the constant velocity model put the target 3 steps later?`, s: [R`每步 \((0.4,-0.3)\)`, R`\((1.4,3.7)+3\times(0.4,-0.3)\)`], a: R`(2.6, 2.8)` }
        ] }
    ]
  });
})();
