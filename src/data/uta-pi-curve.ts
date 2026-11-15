/**
 * 子宫动脉平均搏动指数（UtA PI）孕周参考范围
 *
 * 数据来源：
 * Gómez O, Figueras F, Fernández S, Bennasar M, Martínez JM, Puerto B, Gratacós E.
 * Reference ranges for uterine artery mean pulsatility index at 11-41 weeks of gestation.
 * Ultrasound Obstet Gynecol. 2008 Aug;32(2):128-132.
 *
 * 该研究为 620 例单胎孕妇的前瞻性横断面研究（11-41 周，每个完成孕周 20 例），
 * 经自然对数变换后二次多项式回归：
 *   ln(mean UtA-PI) = 1.39 - 0.012 × GA + 0.0000198 × GA²   （GA 以天计）
 * 文献报道：11 周 mean 1.79 / P95 2.70；34 周 mean 0.70 / P95 0.99；41 周 mean 0.65 / P95 0.89。
 *
 * 本模块在该回归基础上按对数正态分布还原第 5/50/95 百分位：
 * σ(GA) 由文献给出的三个 P95 锚点反解后分段线性插值，因此 11/34/41 周的 P95 与原文完全一致。
 */

export const UTA_PI_GA_MIN_WEEK = 11
export const UTA_PI_GA_MAX_WEEK = 41

export const UTA_PI_REFERENCE =
  'Gómez O, Figueras F, Fernández S, Bennasar M, Martínez JM, Puerto B, Gratacós E. ' +
  'Reference ranges for uterine artery mean pulsatility index at 11-41 weeks of gestation. ' +
  'Ultrasound Obstet Gynecol. 2008 Aug;32(2):128-132.'

export const UTA_PI_MODEL_NOTE =
  '模型说明：采用 Gómez 等 2008 年对数变换后的二次多项式回归（GA 以天计）计算中位数，' +
  '并按对数正态分布还原第 5/95 百分位（σ 由原文 11、34、41 周的 P95 反解后分段线性插值）。'

// ln(mean PI) = A + B × GA + C × GA²
const MEDIAN_A = 1.39
const MEDIAN_B = -0.012
const MEDIAN_C = 0.0000198

// 正态分布 95th 百分位对应的 z 值
const Z95 = 1.645

/** σ(GA) 锚点：[妊娠天数, σ]，由原文 11/34/41 周 P95 反解得到 */
const SIGMA_ANCHORS: Array<[number, number]> = [
  [77, 0.24934],
  [238, 0.20317],
  [287, 0.18631],
]

/** 中位数（mean UtA-PI） */
export function utaPiMedian(days: number): number {
  return Math.exp(MEDIAN_A + MEDIAN_B * days + MEDIAN_C * days * days)
}

/** 对数标准差 σ（随孕周递减） */
export function utaPiSigma(days: number): number {
  const anchors = SIGMA_ANCHORS
  const first = anchors[0]
  const last = anchors[anchors.length - 1]
  if (days <= first[0]) {
    const next = anchors[1]
    return first[1] + ((days - first[0]) / (next[0] - first[0])) * (next[1] - first[1])
  }
  for (let i = 0; i < anchors.length - 1; i++) {
    const [x0, y0] = anchors[i]
    const [x1, y1] = anchors[i + 1]
    if (days <= x1) return y0 + ((days - x0) / (x1 - x0)) * (y1 - y0)
  }
  const prev = anchors[anchors.length - 2]
  const slope = (last[1] - prev[1]) / (last[0] - prev[0])
  return last[1] + (days - last[0]) * slope
}

export interface UtaPiPercentiles {
  p5: number
  p50: number
  p95: number
}

/** 某一妊娠天数对应的第 5/50/95 百分位 UtA PI */
export function utaPiPercentiles(days: number): UtaPiPercentiles {
  const median = utaPiMedian(days)
  const sigma = utaPiSigma(days)
  return {
    p5: median * Math.exp(-Z95 * sigma),
    p50: median,
    p95: median * Math.exp(Z95 * sigma),
  }
}

/** 误差函数近似（Abramowitz & Stegun 7.1.26） */
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1
  const ax = Math.abs(x)
  const t = 1 / (1 + 0.3275911 * ax)
  const poly = ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t
  const y = 1 - poly * Math.exp(-ax * ax)
  return sign * y
}

/** 标准正态分布累积概率 */
export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2))
}

/**
 * 实测 UtA PI 对应的百分位（0-100）
 * 采用对数正态模型：z = [ln(PI) - ln(median)] / σ，再经 Φ(z) 转换
 */
export function utaPiPercentile(days: number, pi: number): number {
  if (!(pi > 0) || !Number.isFinite(pi)) return 0
  const median = utaPiMedian(days)
  const sigma = utaPiSigma(days)
  if (!(median > 0) || !(sigma > 0)) return 0
  const z = (Math.log(pi) - Math.log(median)) / sigma
  return normalCdf(z) * 100
}

export interface UtaPiCurvePoint {
  week: number
  p5: number
  p50: number
  p95: number
}

/** 11-41 周逐周曲线点 */
export function utaPiCurvePoints(): UtaPiCurvePoint[] {
  const points: UtaPiCurvePoint[] = []
  for (let week = UTA_PI_GA_MIN_WEEK; week <= UTA_PI_GA_MAX_WEEK; week++) {
    const v = utaPiPercentiles(week * 7)
    points.push({ week, p5: v.p5, p50: v.p50, p95: v.p95 })
  }
  return points
}
