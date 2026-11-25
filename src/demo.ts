import type { Definition, Figure, Formula, Paper, Rect } from './types'

function rect(x: number, y: number, w: number, h: number): Rect {
  return { x: x / 612, y: y / 792, w: w / 612, h: h / 792 }
}

const figures: Figure[] = [
  { key: 'figure:1', page: 3, rect: rect(121, 54, 373, 307), caption: 'HORP 框架：策略引导、性能感知优化和熵调节对抗训练。',
    originalCaption: 'Schematic of the HORP method illustrating the integration of policy-guided learning, adaptive performance-aware policy optimization, and entropy-regulated adversarial training into the iterative robustness enhancement method.' },
  { key: 'figure:2', page: 10, rect: rect(75, 467, 481, 189), caption: '四个实验环境中 PPO 变体在自然与对抗条件下的表现分布。',
    originalCaption: 'Performance distribution analysis of PPO variants under natural and adversarial conditions across four experimental domains. Box plots summarize reward statistics over 50 episodic trials per run, with results aggregated across 10 random seeds (0–9). Box boundaries mark interquartile ranges (25th–75th percentiles), central crosses denote median values, and whiskers extend to extreme observations.' },
  { key: 'figure:3', page: 11, rect: rect(98, 53, 416, 593), caption: '四个环境中，在不同扰动预算下对 PPO 智能体的鲁棒性评估。',
    originalCaption: 'Evaluating the robustness of PPO agents under varying budget constraints ε across three distinct attack methods in four different environments, where state perturbations adhere to ‖s − ŝ‖∞ ≤ ε. Each point on this graph represents the mean outcome over 50 episodes, averaged across 10 random seeds (0–9).' },
  { key: 'figure:4', page: 12, rect: rect(62, 53, 480, 513), caption: '不同参数设置下的性能曲线。阴影表示均值周围的半个标准差。',
    originalCaption: 'Shaded regions represent half standard deviation around mean performance across 50 trials per configuration over 10 random seeds (0–9).' },
  { key: 'figure:5', page: 13, rect: rect(50, 54, 510, 168), caption: '在 Hopper 和 Walker2d 环境中，不同 PPO 变体的性能进展。',
    originalCaption: 'Performance progression of PPO variants under natural and adversarial conditions across Hopper and Walker2d environments. Each subplot illustrates the relationship between environmental interaction steps and policy performance. Shaded regions denote 95% confidence intervals computed over 50 evaluation episodes across 10 random seeds (0–9).' },
  { key: 'figure:6', page: 13, rect: rect(53, 264, 499, 186), caption: '在 PA-AD 扰动下，对不同初始教师策略的敏感性分析。',
    originalCaption: 'Sensitivity analysis comparing different initial teacher policies and their HORP-enhanced counterparts under PA-AD attack in Hopper and Walker2d environments. Solid bars represent initial teacher policies; hatched bars show performance after HORP enhancement. Results display mean rewards with 95% confidence intervals over 50 evaluation episodes [10 random seeds (0–9)]. (a) Hopper. (b) Walker2d.' },
  { key: 'figure:7', page: 13, rect: rect(48, 498, 251, 130), caption: '指导损失与最优扰动状态分布的消融实验。',
    originalCaption: 'Ablation performance of the guidance-enhanced policy loss Lg and the optimal perturbed states distribution P* under natural conditions and various attacks in (a) Hopper and (b) Walker2d environments.' },
  { key: 'table:I', page: 10, rect: rect(48, 111, 514, 346), caption: '各算法在自然和对抗条件下的平均回报与标准差。',
    originalCaption: 'Average episode rewards ± standard deviation over 50 episodes for five baselines across four environments, with each result obtained using 10 random seeds (0–9).' },
]

const formulas: Formula[] = [
  { id: 'eq1', number: '1', title: '策略价值与动作价值',
    latex: String.raw`\begin{aligned} V^\pi(s)&=\mathbb E_{\tau\sim\pi}[\sum_{t=0}^{T}\gamma^t r(s_t,a_t)\mid s_0=s]\\ Q^\pi(s,a)&=\mathbb E_{\tau\sim\pi}[\sum_{t=0}^{T}\gamma^t r(s_t,a_t)\mid s_0=s,a_0=a]\end{aligned}`,
    description: '有限时域内，按策略采样轨迹得到的期望折扣回报。', anchor: { page: 4, rect: rect(49, 83, 253, 44) } },
  { id: 'eq2', number: '2', title: '扰动下的价值函数',
    latex: String.raw`\begin{aligned} \hat V^{\pi\circ\nu}(s)&=\mathbb E[\sum_t\gamma^t r(s_t,a_t)\mid s_0=s]\\ \hat Q^{\pi\circ\nu}(s,a)&=\mathbb E[\sum_t\gamma^t r(s_t,a_t)\mid s_0=s,a_0=a]\end{aligned}`,
    description: '动作按扰动观测下的策略采样，状态转移依然使用环境的转移核。', anchor: { page: 4, rect: rect(49, 226, 253, 73) } },
  { id: 'eq3', number: '3', title: '策略价值差',
    latex: String.raw`Q_{\theta_S\mid\theta_T}(s,a)=Q^{\pi_{\theta_S}}(s,a)-\max_{\hat a\in[\underline a,\overline a]}Q^{\pi_{\theta_S}}(s,\hat a)`,
    description: '定义 1。比较学生动作的价值和教师可达动作集合在学生价值函数下的最大值。', anchor: { page: 4, rect: rect(49, 648, 253, 32) } },
  { id: 'eq4', number: '4', title: '教师动作范围',
    latex: String.raw`\underline a=\min_{\hat s\in B(s)}\pi_{\theta_T}(\hat s),\qquad\overline a=\max_{\hat s\in B(s)}\pi_{\theta_T}(\hat s)`,
    description: '采用扰动集合中教师输出的极值确定动作范围。', anchor: { page: 4, rect: rect(49, 702, 253, 31) } },
  { id: 'eq7', number: '7', title: '策略分布差',
    latex: String.raw`D_{\theta_S\mid\theta_T}(s,a)=\pi_{\theta_S}(a\mid s)-\pi_{\theta_T}(a\mid s)`,
    description: '定义 3。同一状态和动作上，学生与教师策略的概率或概率密度差。', anchor: { page: 4, rect: rect(312, 304, 251, 25) } },
  { id: 'eq8', number: '8', title: '高斯策略的密度界',
    latex: String.raw`\begin{aligned}\underline\pi_{\theta_S}(a\mid s)&=\frac{e^{-\overline d(a,\underline a_S,\overline a_S)/2}}{((2\pi)^i\det\Sigma)^{0.5}}\\ \overline\pi_{\theta_T}(a\mid s)&=\frac{e^{-\underline d(a,\underline a_T,\overline a_T)/2}}{((2\pi)^i\det\Sigma)^{0.5}}\end{aligned}`,
    description: '连续动作下，对角高斯策略的概率密度界。', anchor: { page: 4, rect: rect(312, 351, 251, 76) } },
  { id: 'eq11', number: '11', title: '策略指导奖励',
    latex: String.raw`\begin{aligned}\phi_{\theta_S\mid\theta_T}(s,a)&=\operatorname{sgn}(Q_{\theta_S\mid\theta_T}(s,a))\\&\quad\cdot\max\bigl(0,Q_{\theta_S\mid\theta_T}(s,a)\\&\qquad\quad\cdot D_{\theta_S\mid\theta_T}(s,a)\bigr)\end{aligned}`,
    refs: ['eq3', 'eq7'], description: '定义 4。原文明确引用定义 1 与定义 3，将价值差和分布差组合为指导信号。图 1 展示它在整体方法中的位置。', anchor: { page: 5, rect: rect(49, 48, 253, 29) } },
  { id: 'eq15', number: '15', title: '指导价值函数',
    latex: String.raw`V_{\theta_S\mid\theta_T}^{\phi}(s)=\mathbb E_{\tau\sim\pi_{\theta_S},s_0=s}\!\left[\sum_{t=0}^{T}\gamma^t\phi_{\theta_S\mid\theta_T}(s_t,a_t)\right]`,
    description: '对指导奖励沿轨迹计算期望折扣和。', anchor: { page: 5, rect: rect(49, 544, 253, 40) } },
  { id: 'eq16', number: '16', title: 'Bellman 指导算子',
    latex: String.raw`(\mathcal TV)(s)=\sum_{a\in A}\pi_{\theta_S}(a\mid s)\sum_{s'\in S}p(s'\mid s,a)[\phi_{\theta_S\mid\theta_T}(s,a)+\gamma V(s')]`,
    refs: ['eq15'], description: '定理 2 紧接式 (15)，明确以该指导价值函数为对象陈述 Bellman 方程。', anchor: { page: 5, rect: rect(49, 678, 253, 47) } },
]

const definitions: Definition[] = [
  ['s', '状态', '环境中的真实状态。'],
  ['a', '动作', '策略在状态下选择的动作。'],
  ['\\pi', '策略', '从状态映射到动作分布的策略。'],
  ['\\theta', '策略参数', '下标 S 表示学生，下标 T 表示教师。'],
  ['\\gamma', '折扣因子', '对未来回报的折扣系数。'],
  ['\\tau', '轨迹', '策略与环境交互得到的状态和动作序列。'],
  ['r', '奖励', '环境提供的即时回报。'],
  ['Q', '动作价值 / 价值差', '上标策略时表示动作价值，带教师学生下标时表示论文定义的价值差。'],
  ['V', '状态价值', '指定初始状态下的期望价值。'],
  ['D', '分布差', '衡量学生策略和教师策略的动作选择差异。'],
  ['\\phi', '指导奖励', '由策略价值差与策略分布差构造的即时信号。'],
  ['\\nu', '扰动映射', '改变策略的观测状态。'],
  ['\\Sigma', '高斯协方差', '连续动作策略中的对角协方差矩阵。'],
].map(([symbol, name, description]) => ({ symbol, name, description }))

export const demoId = 'demo-horp'
export const demoDoi = 'https://doi.org/10.1109/TNNLS.2026.3670947'
export const baseUrl = import.meta.env.BASE_URL
export const asset = (name: string) => new URL(baseUrl + name, document.baseURI).href

export const demoOutline = [
  ['引言', 1, .569, .08], ['相关研究', 2, .597, .08], ['方法', 3, .566, .51],
  ['实验与分析', 9, .578, .08], ['HORP-PPO 评估', 9, .599, .51], ['结论', 14, .118, .51],
] as const

export function newPaper(id: string, title: string, file?: Blob): Paper {
  return { id, title, file, openedAt: Date.now(), progress: { page: 1, zoom: 1 },
    figures: {}, pins: [], formulas: [], definitions: [], relations: [], notes: [], reports: [] }
}

export function demoPaper(): Paper {
  return {
    ...newPaper(demoId, 'Robust Reinforcement Learning via Leveraging Historically Optimal Policy With Regulation of Performance'),
    authors: 'Qinglong Chen · Fei Zhu',
    source: 'IEEE Transactions on Neural Networks and Learning Systems',
    pages: 15,
    figures: Object.fromEntries(figures.map(figure => [figure.key, figure])),
    formulas,
    definitions,
  }
}
