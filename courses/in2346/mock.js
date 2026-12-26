(function () {
const R = String.raw;
RCI.mock({
  title: '模拟考 A', min: 90, pts: 90,
  aids: '官方规定没查到，以当期公告为准；练习时建议只用笔和普通计算器',
  probs: [
    {
      t: '评估与线性分类', te: 'Evaluation and linear classification', ch: [1, 2],
      d: R`一个二分类任务。`,
      den: R`Consider a binary classification task.`,
      parts: [
        { pts: 3, q: R`一维训练点：类别 0 在 \(x=1,2,6\)，类别 1 在 \(x=3,4\)。用 3 近邻给 \(x=2.8\) 分类。`, en: R`One-dimensional training points: class 0 at x = 1, 2, 6 and class 1 at x = 3, 4. Classify x = 2.8 with 3 nearest neighbours.`,
          s: [R`距离：到 3 是 0.2，到 2 是 0.8，到 4 是 1.2，到 1 是 1.8，到 6 是 3.2。`, R`最近三个是 3（类 1）、2（类 0）、4（类 1）。`], a: R`类别 1` },
        { pts: 4, q: R`逻辑回归 \(\mathbf w=(2,-1),\ b=0\)。输入 \(\mathbf x=(1,1)\)，真实标签 1。求预测概率和交叉熵损失。`, en: R`Logistic regression with w = (2, −1), b = 0. For input x = (1,1) with true label 1, compute the predicted probability and the cross-entropy loss.`,
          s: [R`\(z=2-1=1\)`, R`\(p=\sigma(1)\approx0.731\)`, R`损失 \(-\ln p\approx0.313\)`], a: R`\(p\approx0.731\)，损失约 0.313` },
        { pts: 2, q: R`为什么不能根据测试集的结果反复改模型？`, en: R`Why should a model not be repeatedly adjusted based on test-set results?`,
          s: [R`那样测试集参与了模型选择。`], a: R`测试分数会偏乐观，不再代表在新数据上的表现；调参应当用验证集。` },
        { pts: 3, q: R`回归中假设 \(y=f_{\mathbf w}(x)+\epsilon\)，\(\epsilon\) 是方差固定的零均值高斯噪声。说明为什么最大似然等价于最小化平方误差。`, en: R`Assume y = f_w(x) + ε with zero-mean Gaussian noise of fixed variance. Show why maximum likelihood is equivalent to minimising the squared error.`,
          s: [R`似然是各样本高斯密度的乘积。`, R`取负对数：\(\frac{1}{2\sigma^2}\sum_i(y_i-f_{\mathbf w}(x_i))^2+\) 与 \(\mathbf w\) 无关的常数。`], a: R`最大化似然就是最小化平方误差和。` }
      ]
    },
    {
      t: '前向与反向传播', te: 'Forward and backward pass', ch: [3, 4],
      d: R`网络无偏置：\(\mathbf z=W_1\mathbf x,\ \mathbf h=\mathrm{ReLU}(\mathbf z),\ y=\mathbf w_2^\top\mathbf h\)，损失 \(L=\tfrac12(y-t)^2\)。\(\mathbf x=(1,2)\)，\(W_1=\begin{bmatrix}1&-1\\0&1\end{bmatrix}\)，\(\mathbf w_2=(2,1)\)，\(t=1\)。`,
      den: R`A network without biases: z = W1 x, h = ReLU(z), y = w2ᵀh with loss L = (y − t)²/2. x = (1,2), W1 has rows (1,−1) and (0,1), w2 = (2,1), t = 1.`,
      parts: [
        { pts: 3, q: R`做一次前向传播，求 \(\mathbf z,\mathbf h,y,L\)。`, en: R`Perform the forward pass and give z, h, y and L.`,
          s: [R`\(\mathbf z=(1-2,\ 2)=(-1,2)\)`, R`\(\mathbf h=(0,2)\)，\(y=2\)`], a: R`\(L=0.5\)` },
        { pts: 2, q: R`这个网络有几个参数？`, en: R`How many parameters does this network have?`,
          s: [R`\(W_1\) 4 个，\(\mathbf w_2\) 2 个。`], a: R`6` },
        { pts: 6, q: R`求 \(\partial L/\partial\mathbf w_2\) 和 \(\partial L/\partial W_1\)。`, en: R`Compute the gradients of L with respect to w2 and W1.`,
          s: [R`\(\partial L/\partial y=y-t=1\)`, R`\(\partial L/\partial\mathbf w_2=1\cdot\mathbf h=(0,2)\)`, R`\(\partial L/\partial\mathbf h=\mathbf w_2=(2,1)\)，ReLU 的导数是 \((0,1)\)，得 \(\partial L/\partial\mathbf z=(0,1)\)`, R`\(\partial L/\partial W_1=(\partial L/\partial\mathbf z)\,\mathbf x^\top\)`], a: R`\((0,2)\)；\(\begin{bmatrix}0&0\\1&2\end{bmatrix}\)` },
        { pts: 3, q: R`学习率 0.1，用普通梯度下降更新 \(\mathbf w_2\) 一次。`, en: R`Update w2 once by plain gradient descent with learning rate 0.1.`,
          s: [R`\((2,1)-0.1\times(0,2)\)`], a: R`\((2,\,0.8)\)` }
      ]
    },
    {
      t: '优化与训练诊断', te: 'Optimization and training diagnostics', ch: [5, 6],
      d: R`用带动量的梯度下降：\(v\leftarrow\beta v+g,\ w\leftarrow w-\eta v\)。`,
      den: R`Gradient descent with momentum: v ← βv + g, w ← w − ηv.`,
      parts: [
        { pts: 4, q: R`\(w=5,\ v=0,\ \beta=0.9,\ \eta=0.1\)，两步的梯度依次为 2 和 1。求两步后的 \(w\)。`, en: R`Start with w = 5 and v = 0, β = 0.9, η = 0.1. The gradients in two steps are 2 and 1. Give w after both steps.`,
          s: [R`\(v=2,\ w=4.8\)`, R`\(v=0.9\times2+1=2.8,\ w=4.8-0.28\)`], a: R`4.52` },
        { pts: 3, q: R`Adam（带偏差修正）的第一步，梯度为 0.02，学习率 0.001，忽略 \(\epsilon\)。参数改变多少？`, en: R`In the first step of Adam with bias correction, the gradient is 0.02 and the learning rate 0.001. Ignoring ε, by how much does the parameter change?`,
          s: [R`修正后 \(\hat m=g\)，\(\hat v=g^2\)。`, R`步长 \(\eta\,g/\sqrt{g^2}\)`], a: R`减小 0.001` },
        { pts: 3, q: R`训练损失 0.05，验证损失 0.60 且还在上升。是什么问题？给出两种应对办法。`, en: R`Training loss is 0.05, validation loss is 0.60 and still rising. What is the problem? Name two remedies.`,
          s: [R`两者差距大且验证损失回升。`], a: R`过拟合；例如数据增广、早停、权重衰减、dropout、更多数据（任两种）。` },
        { pts: 3, q: R`一开始训练损失就基本不下降。写出两项应当先做的检查。`, en: R`The training loss hardly decreases from the start. Name two checks you would do first.`,
          s: [R`先排除代码和设置问题。`], a: R`例如：能否在很小的一批数据上过拟合；初始损失是否合理；学习率是否过小或过大；输入归一化和标签是否正确（任两项）。` }
      ]
    },
    {
      t: '损失、初始化与归一化', te: 'Losses, initialization and normalization', ch: [7, 8],
      d: R`下面各问互相独立。`,
      den: R`The following questions are independent.`,
      parts: [
        { pts: 4, q: R`三类分类的打分是 \((1,0,-1)\)，正确类别是第一个。求它的概率和交叉熵。取 \(e\approx2.718\)。`, en: R`A 3-class classifier outputs scores (1, 0, −1) and the first class is correct. Compute its probability and the cross-entropy. Use e ≈ 2.718.`,
          s: [R`\(e^1,e^0,e^{-1}\approx2.718,\,1,\,0.368\)，和约 4.086`, R`\(p\approx0.665\)`], a: R`\(p\approx0.665\)，损失约 0.408` },
        { pts: 2, q: R`某 ReLU 层每个单元有 50 个输入。按 Kaiming 初始化，权重方差和标准差各是多少？`, en: R`A ReLU layer has 50 inputs per unit. What are the variance and standard deviation of the weights under Kaiming initialization?`,
          s: [R`方差 \(2/n\)`], a: R`方差 0.04，标准差 0.2` },
        { pts: 4, q: R`批归一化层训练时记下某单元的滑动均值 4、滑动方差 9，学到 \(\gamma=2,\ \beta=1\)。测试时只来一个样本，该单元值为 10。忽略 \(\epsilon\)，输出多少？为什么不用这一个样本自己的均值和方差？`, en: R`A batch normalization layer stored a running mean of 4 and a running variance of 9 for a unit and learned \(\gamma=2,\ \beta=1\). At test time a single sample has the value 10. Ignoring \(\epsilon\), what is the output, and why are the statistics of this one sample not used?`,
          s: [R`标准化：\((10-4)/\sqrt9=2\)`, R`再缩放平移：\(2\times2+1\)`], a: R`5。单个样本的均值就是它自己、方差为 0，归一化后什么信息都没了；而且输出不该随同批的其他样本变化。` },
        { pts: 3, q: R`inverted dropout，丢弃概率 \(p=0.25\)。某单元值为 6 且本次被保留。训练时输出多少？测试时呢？为什么这样做？`, en: R`Inverted dropout with drop probability 0.25: a unit with value 6 is kept. What is its output during training and during testing, and why?`,
          s: [R`训练时除以保留概率 0.75。`], a: R`训练 8，测试 6；使两个阶段的期望一致。` }
      ]
    },
    {
      t: '卷积网络', te: 'Convolutional networks', ch: [9, 10],
      d: R`输入是 \(32\times32\times3\) 的图。依次经过：卷积（8 个 \(5\times5\)，步幅 1，不补边）、\(2\times2\) 最大池化（步幅 2）、卷积（16 个 \(3\times3\)，步幅 1，补边 1）。卷积层带偏置。`,
      den: R`The input is a 32×32×3 image passed through: convolution with 8 filters of 5×5 (stride 1, no padding), 2×2 max pooling (stride 2), and convolution with 16 filters of 3×3 (stride 1, padding 1). Convolutions have biases.`,
      parts: [
        { pts: 4, q: R`写出每一层的输出形状。`, en: R`Give the output shape after each layer.`,
          s: [R`\(32-5+1=28\)`, R`池化减半到 14`, R`补边 1 保持 14`], a: R`\(28\times28\times8\)、\(14\times14\times8\)、\(14\times14\times16\)` },
        { pts: 3, q: R`两个卷积层各有多少参数？`, en: R`How many parameters does each convolutional layer have?`,
          s: [R`\((5\cdot5\cdot3+1)\cdot8\)`, R`\((3\cdot3\cdot8+1)\cdot16\)`], a: R`608 和 1168` },
        { pts: 3, q: R`最后一层一个输出的感受野是输入上多大一块？`, en: R`What is the receptive field of one output unit of the last layer?`,
          s: [R`第一层后 5`, R`池化后 \(5+1=6\)，步幅乘积 2`, R`再经 3×3：\(6+2\cdot2=10\)`], a: R`\(10\times10\)` },
        { pts: 2, q: R`64 通道进、64 通道出的 \(3\times3\) 卷积换成深度可分离卷积。权重数（不计偏置）从多少变为多少？`, en: R`Replace a 3×3 convolution with 64 input and 64 output channels by a depthwise separable one. How does the number of weights (without biases) change?`,
          s: [R`\(9\cdot64\cdot64\)`, R`\(9\cdot64+64\cdot64\)`], a: R`36864 变为 4672` },
        { pts: 2, q: R`残差块 \(y=x+F(x)\) 为什么有利于训练很深的网络？`, en: R`Why does a residual block y = x + F(x) help to train very deep networks?`,
          s: [R`看导数。`], a: R`导数是 \(1+F^{\prime}(x)\)，梯度有一条不被连乘削弱的路；要保持原样只需让 \(F\) 接近 0。` }
      ]
    },
    {
      t: '检测与序列', te: 'Detection and sequences', ch: [11, 12],
      d: R`下面各问互相独立。`,
      den: R`The following questions are independent.`,
      parts: [
        { pts: 3, q: R`框用 \((x_0,y_0,x_1,y_1)\) 表示。求 \(A=(0,0,4,4)\) 与 \(B=(2,1,6,5)\) 的 IoU。`, en: R`Boxes are given as (x0, y0, x1, y1). Compute the IoU of A = (0,0,4,4) and B = (2,1,6,5).`,
          s: [R`交：宽 2，高 3，面积 6`, R`并：\(16+16-6=26\)`], a: R`\(6/26\approx0.23\)` },
        { pts: 3, q: R`三个框分数 P 0.9、Q 0.8、R 0.7，\(\mathrm{IoU}(P,Q)=0.6\)，\(\mathrm{IoU}(P,R)=0.2\)，\(\mathrm{IoU}(Q,R)=0.7\)。阈值 0.5，非极大值抑制保留哪些？`, en: R`Three boxes with scores P 0.9, Q 0.8, R 0.7 and IoU(P,Q) = 0.6, IoU(P,R) = 0.2, IoU(Q,R) = 0.7. Which are kept by NMS with threshold 0.5?`,
          s: [R`取 P，删去 Q（0.6 超过阈值）。`, R`R 与 P 只有 0.2，保留；Q 已删，不再影响 R。`], a: R`P 和 R` },
        { pts: 3, q: R`\(h_t=\tanh(h_{t-1}+x_t)\)，\(h_0=0\)，输入 \((1,-1)\)。求 \(h_1,h_2\)。`, en: R`For h_t = tanh(h_{t−1} + x_t) with h_0 = 0 and inputs (1, −1), compute h_1 and h_2.`,
          s: [R`\(h_1=\tanh1\approx0.762\)`, R`\(h_2=\tanh(0.762-1)\)`], a: R`约 0.762 和 −0.234` },
        { pts: 3, q: R`LSTM 里遗忘门和输入门各控制什么？为什么它比普通 RNN 更能保留远处信息？`, en: R`What do the forget and input gates of an LSTM control, and why does it keep long-range information better than a plain RNN?`,
          s: [R`\(c_t=f_t\odot c_{t-1}+i_t\odot\tilde c_t\)`], a: R`遗忘门决定旧细胞状态保留多少，输入门决定写入多少新内容。门接近 1 时细胞状态这条路上的梯度几乎不衰减。` }
      ]
    },
    {
      t: '注意力与生成模型', te: 'Attention and generative models', ch: [13, 14],
      d: R`下面各问互相独立。`,
      den: R`The following questions are independent.`,
      parts: [
        { pts: 4, q: R`单头注意力：查询 \(\mathbf q=(2,0)\)，键 \((1,0)\) 和 \((0,1)\)，对应的值 10 和 30，\(d_k=2\)，按缩放点积计算输出。`, en: R`Single-head attention with query (2,0), keys (1,0) and (0,1), values 10 and 30, and d_k = 2. Compute the scaled dot-product attention output.`,
          s: [R`点积 2 和 0，除以 \(\sqrt2\)：1.414 和 0`, R`权重约 0.804 和 0.196`, R`\(0.804\times10+0.196\times30\)`], a: R`约 13.91` },
        { pts: 2, q: R`因果掩码的作用是什么，施加在哪一步？`, en: R`What does a causal mask do and where is it applied?`,
          s: [R`挡住未来位置。`], a: R`在 softmax 之前把指向未来位置的打分设为负无穷，使其权重为 0。` },
        { pts: 3, q: R`VAE 中 \(\mu=0,\ \sigma=2,\ \varepsilon=-0.5\)。求 \(z\)，以及 KL 项 \(\tfrac12(\mu^2+\sigma^2-1-\ln\sigma^2)\)。取 \(\ln4\approx1.386\)。`, en: R`In a VAE let μ = 0, σ = 2, ε = −0.5. Compute z and the KL term (μ² + σ² − 1 − ln σ²)/2 using ln 4 ≈ 1.386.`,
          s: [R`\(z=0+2\times(-0.5)\)`, R`\(\tfrac12(4-1-1.386)\)`], a: R`\(z=-1\)，KL 约 0.807` },
        { pts: 3, q: R`扩散模型前向：\(x_t=\sqrt{\bar\alpha_t}x_0+\sqrt{1-\bar\alpha_t}\,\varepsilon\)。\(x_0=3,\ \bar\alpha_t=0.64,\ \varepsilon=-1\)。求 \(x_t\)，并说明网络训练时预测什么。`, en: R`With x_t = √ᾱ x0 + √(1−ᾱ) ε, x0 = 3, ᾱ = 0.64 and ε = −1, compute x_t and state what the network is trained to predict.`,
          s: [R`\(0.8\times3+0.6\times(-1)\)`], a: R`\(x_t=1.8\)；网络由 \(x_t\) 和 \(t\) 预测加入的噪声 \(\varepsilon\)。` }
      ]
    }
  ]
});
})();
