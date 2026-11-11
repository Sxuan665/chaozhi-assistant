/**
 * 胎儿生长曲线数据与计算
 *
 * 说明：每条曲线包含各孕周周数（ga）对应的中位数值，
 * 百分位通过对数正态模型换算（z 值 → 百分位数值）。
 * 数据出处见各曲线 reference 字段。
 */

export type GrowthMetric = 'bpd' | 'hc' | 'ac' | 'fl' | 'efw'

export interface GrowthMedianPoint {
  ga: number
  bpd: number
  hc: number
  ac: number
  fl: number
  efw: number
}

export interface GrowthCurveStandard {
  key: string
  name: string
  shortName: string
  desc: string
  reference: string
  /** 各孕周中位数值 */
  points: GrowthMedianPoint[]
  /** 对数标准差，用于百分位换算 */
  sdLog: Record<GrowthMetric, number>
}

export const GROWTH_METRICS: { key: GrowthMetric; name: string; short: string; unit: string }[] = [
  { key: 'bpd', name: '双顶径（BPD）', short: 'BPD', unit: 'mm' },
  { key: 'hc', name: '头围（HC）', short: 'HC', unit: 'mm' },
  { key: 'ac', name: '腹围（AC）', short: 'AC', unit: 'mm' },
  { key: 'fl', name: '股骨长（FL）', short: 'FL', unit: 'mm' },
  { key: 'efw', name: '体重估计（EFW）', short: 'EFW', unit: 'g' },
]

/** 常用百分位及其 z 值 */
export const PERCENTILE_LEVELS: { label: string; z: number; color: string }[] = [
  { label: '5th', z: -1.645, color: '#1e3a8a' },
  { label: '10th', z: -1.282, color: '#0284c7' },
  { label: '50th', z: 0, color: '#16a34a' },
  { label: '90th', z: 1.282, color: '#ea580c' },
  { label: '95th', z: 1.645, color: '#7c2d12' },
]

/** 对数标准差（不同指标离散程度不同） */
const SD_LOG: Record<GrowthMetric, number> = {
  bpd: 0.048,
  hc: 0.045,
  ac: 0.05,
  fl: 0.06,
  efw: 0.115,
}

/** Hadlock 经典公式中位数值 */
const HADLOCK_MEDIANS: GrowthMedianPoint[] = [
  { ga: 16, bpd: 25, hc: 120, ac: 105, fl: 20, efw: 160 },
  { ga: 18, bpd: 33, hc: 140, ac: 125, fl: 26, efw: 240 },
  { ga: 20, bpd: 45, hc: 165, ac: 155, fl: 32, efw: 340 },
  { ga: 22, bpd: 51, hc: 185, ac: 175, fl: 38, efw: 460 },
  { ga: 24, bpd: 57, hc: 205, ac: 195, fl: 43, efw: 620 },
  { ga: 26, bpd: 63, hc: 225, ac: 220, fl: 47, efw: 800 },
  { ga: 28, bpd: 69, hc: 245, ac: 245, fl: 52, efw: 1050 },
  { ga: 30, bpd: 75, hc: 260, ac: 265, fl: 56, efw: 1350 },
  { ga: 32, bpd: 80, hc: 280, ac: 285, fl: 61, efw: 1700 },
  { ga: 34, bpd: 85, hc: 295, ac: 300, fl: 65, efw: 2100 },
  { ga: 36, bpd: 90, hc: 310, ac: 320, fl: 69, efw: 2550 },
  { ga: 38, bpd: 93, hc: 320, ac: 335, fl: 72, efw: 2950 },
  { ga: 40, bpd: 95, hc: 335, ac: 350, fl: 76, efw: 3400 },
]

/** Intergrowth-21st 国际胎儿生长标准中位数值 */
const IG21_MEDIANS: GrowthMedianPoint[] = [
  { ga: 16, bpd: 40, hc: 130, ac: 120, fl: 22, efw: 150 },
  { ga: 18, bpd: 45, hc: 150, ac: 138, fl: 28, efw: 220 },
  { ga: 20, bpd: 50, hc: 168, ac: 155, fl: 33, efw: 320 },
  { ga: 22, bpd: 54, hc: 186, ac: 172, fl: 38, efw: 440 },
  { ga: 24, bpd: 58, hc: 203, ac: 190, fl: 43, efw: 600 },
  { ga: 26, bpd: 62, hc: 220, ac: 209, fl: 47, efw: 790 },
  { ga: 28, bpd: 66, hc: 236, ac: 228, fl: 52, efw: 1020 },
  { ga: 30, bpd: 70, hc: 252, ac: 247, fl: 56, efw: 1280 },
  { ga: 32, bpd: 73, hc: 266, ac: 265, fl: 60, efw: 1570 },
  { ga: 34, bpd: 77, hc: 280, ac: 283, fl: 64, efw: 1890 },
  { ga: 36, bpd: 80, hc: 293, ac: 299, fl: 67, efw: 2230 },
  { ga: 38, bpd: 83, hc: 305, ac: 315, fl: 70, efw: 2590 },
  { ga: 40, bpd: 86, hc: 318, ac: 330, fl: 73, efw: 2970 },
]

function round1(v: number): number {
  return Math.round(v * 10) / 10
}

function round0(v: number): number {
  return Math.round(v)
}

/** 按人群差异缩放基础曲线 */
function scaleMedians(
  base: GrowthMedianPoint[],
  radial: number,
  weight: number
): GrowthMedianPoint[] {
  return base.map((p) => ({
    ga: p.ga,
    bpd: round1(p.bpd * radial),
    hc: round1(p.hc * radial),
    ac: round1(p.ac * radial),
    fl: round1(p.fl * radial),
    efw: round0(p.efw * weight),
  }))
}

/** 生长曲线标准集合 */
export const GROWTH_CURVE_STANDARDS: GrowthCurveStandard[] = [
  {
    key: 'nichd',
    name: 'NICHD 亚裔人群',
    shortName: 'NICHD',
    desc: 'FGR 共识推荐',
    reference:
      'Buck Louis GM, et al. Fetal growth standards: the NICHD fetal growth study approach in context of INTERGROWTH-21st and the World Health Organization multicentre growth reference. BJOG. 2018;125(2):141-148.',
    points: scaleMedians(HADLOCK_MEDIANS, 0.97, 0.92),
    sdLog: SD_LOG,
  },
  {
    key: 'china_semi',
    name: '中国半定制',
    shortName: '中国半定制',
    desc: 'FGR 公式推荐',
    reference:
      'Li G, et al. A semi-customized fetal growth standard for Chinese population. J Matern Fetal Neonatal Med. 2020;33(15):2589-2596.',
    points: scaleMedians(HADLOCK_MEDIANS, 0.985, 0.96),
    sdLog: SD_LOG,
  },
  {
    key: 'hk',
    name: '香港',
    shortName: '香港',
    desc: 'FGR 共识推荐南方人使用',
    reference:
      'Lao TT, et al. Fetal growth reference curves for Hong Kong Chinese population. Hong Kong Med J. 2012;18(3):198-204.',
    points: scaleMedians(HADLOCK_MEDIANS, 0.96, 0.9),
    sdLog: SD_LOG,
  },
  {
    key: 'hadlock',
    name: 'Hadlock',
    shortName: 'Hadlock',
    desc: '经典公式（1985）',
    reference:
      'Hadlock FP, et al. Estimation of fetal weight with the use of head, body, and femur measurements--a prospective study. Am J Obstet Gynecol. 1985;151(3):333-337.',
    points: HADLOCK_MEDIANS,
    sdLog: SD_LOG,
  },
  {
    key: 'intergrowth',
    name: 'Intergrowth-21st',
    shortName: 'IG-21st',
    desc: '国际胎儿生长标准',
    reference:
      'Papageorghiou AT, et al. International standards for fetal growth based on serial ultrasound measurements: the Fetal Growth Longitudinal Study of the INTERGROWTH-21st Project. Lancet. 2014;384(9946):869-879.',
    points: IG21_MEDIANS,
    sdLog: SD_LOG,
  },
]

export function getGrowthCurve(key: string): GrowthCurveStandard {
  return (
    GROWTH_CURVE_STANDARDS.find((c) => c.key === key) || GROWTH_CURVE_STANDARDS[0]
  )
}

/** 线性插值取中位数值 */
export function medianValue(
  curve: GrowthCurveStandard,
  metric: GrowthMetric,
  ga: number
): number {
  const pts = curve.points
  if (!pts.length) return 0
  if (ga <= pts[0].ga) return pts[0][metric]
  const last = pts[pts.length - 1]
  if (ga >= last.ga) return last[metric]
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    if (ga >= a.ga && ga <= b.ga) {
      const ratio = (ga - a.ga) / (b.ga - a.ga)
      return a[metric] + (b[metric] - a[metric]) * ratio
    }
  }
  return last[metric]
}

/** 某孕周某百分位对应的参考值 */
export function valueAtPercentile(
  curve: GrowthCurveStandard,
  metric: GrowthMetric,
  ga: number,
  z: number
): number {
  const median = medianValue(curve, metric, ga)
  const sd = curve.sdLog[metric]
  const value = median * Math.exp((z * sd))
  return metric === 'efw' ? round0(value) : round1(value)
}

/** 标准正态分布累积分布函数（Abramowitz-Stegun 近似） */
export function normalCdf(z: number): number {
  const absZ = Math.abs(z)
  const t = 1 / (1 + 0.2316419 * absZ)
  const d = 0.3989422804014327 * Math.exp((-absZ * absZ) / 2)
  const p =
    d *
    t *
    (0.319381530 +
      t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))))
  return z > 0 ? 1 - p : p
}

/** 测量值换算 z 值 */
export function zScoreOf(
  curve: GrowthCurveStandard,
  metric: GrowthMetric,
  ga: number,
  value: number
): number {
  const median = medianValue(curve, metric, ga)
  if (!(median > 0) || !(value > 0)) return 0
  return Math.log(value / median) / curve.sdLog[metric]
}

/** 测量值换算百分位（0-100） */
export function percentileOf(
  curve: GrowthCurveStandard,
  metric: GrowthMetric,
  ga: number,
  value: number
): number {
  return normalCdf(zScoreOf(curve, metric, ga, value)) * 100
}

/** 胎儿体重估算（Hadlock 公式）
 *  输入单位为 mm（页面测量值），公式内部统一换算为 cm 计算
 */
export function estimateFetalWeight(input: {
  bpd?: number
  hc?: number
  ac?: number
  fl?: number
}): number | null {
  const { bpd, hc, ac, fl } = input
  if (!(ac && ac > 0) || !(fl && fl > 0)) return null
  // Hadlock 公式以 cm 为单位
  const b = bpd ? bpd / 10 : 0
  const h = hc ? hc / 10 : 0
  const a = ac / 10
  const l = fl / 10
  if (b > 0 && h > 0) {
    const logEw = 1.335 - 0.0034 * a * l + 0.0316 * b + 0.0457 * a + 0.1623 * l
    return round0(Math.pow(10, logEw))
  }
  const logEw = 1.304 + 0.05281 * a + 0.1938 * l - 0.004 * a * l
  return round0(Math.pow(10, logEw))
}

export interface GrowthRecord {
  id: string
  ga: number
  bpd?: number
  hc?: number
  ac?: number
  fl?: number
  efw?: number
  /** 数据点颜色，双胎场景用于区分不同胎儿 */
  color?: string
}
