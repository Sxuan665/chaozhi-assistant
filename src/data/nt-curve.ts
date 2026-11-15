/**
 * NT（颈项透明层）参考数据
 *
 * 数据来源：
 * 1. FMF NT chart（Wright D, et al. Ultrasound Obstet Gynecol. 2008;31(3):376-383，
 *    基于 96 127 例大样本的 NT 混合模型）
 *    - CRL 45 mm：中位 NT 1.2 mm，P95 2.1 mm
 *    - CRL 84 mm：中位 NT 1.9 mm，P95 2.7 mm
 *    - P99 基本不随 CRL 变化，约 3.5 mm
 * 2. 中国人群（Tang B, et al. J Ultrasound Med. 1993;12(2):186-190，24 892 例中国胎儿，CRL 45-80 mm）
 *    - 中位数回归式：NT = 0.020 × CRL + 0.218（CRL 45 mm 时 1.12 mm，CRL 80 mm 时 1.82 mm）
 *    - P95：CRL 45 mm 时 1.89 mm，CRL 80 mm 时 2.75 mm
 *
 * 说明：P5 与 P99 中，未被原始文献直接给出的部分，由该人群 P50-P95 的离散度
 * 按对数正态分布（σ = ln(P95/P50) / 1.6449）推算，仅作参考。
 */

export interface NtPercentilePoint {
  crl: number
  p5: number
  p50: number
  p95: number
  p99: number
}

export interface NtCurveStandard {
  key: string
  name: string
  shortName: string
  desc: string
  reference: string
  note: string
  points: NtPercentilePoint[]
}

export const NT_CRL_MIN = 45
export const NT_CRL_MAX = 84

/** 标准正态分位数 */
const Z_95 = 1.6449
const Z_99 = 2.3263

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** 两点线性插值（超出锚点范围时外推） */
function anchor(x: number, x0: number, y0: number, x1: number, y1: number): number {
  if (x1 === x0) return y0
  return lerp(y0, y1, (x - x0) / (x1 - x0))
}

/** 对数正态离散度 σ */
function sigmaLog(p50: number, p95: number): number {
  return Math.log(p95 / p50) / Z_95
}

/** FMF（国际通用）参考曲线 */
function buildFmfPoints(): NtPercentilePoint[] {
  const points: NtPercentilePoint[] = []
  for (let crl = NT_CRL_MIN; crl <= NT_CRL_MAX; crl++) {
    const p50 = anchor(crl, 45, 1.2, 84, 1.9)
    const p95 = anchor(crl, 45, 2.1, 84, 2.7)
    const s = sigmaLog(p50, p95)
    const p5 = p50 * Math.exp(-Z_95 * s)
    // 文献报道 99th 百分位约 3.5 mm 且基本不随 CRL 变化
    const p99 = 3.5
    points.push({ crl, p5, p50, p95, p99 })
  }
  return points
}

/** 中国人群参考曲线（Tang 1993，CRL 45-80 mm，80 mm 以上线性外推） */
function buildChinaPoints(): NtPercentilePoint[] {
  const points: NtPercentilePoint[] = []
  for (let crl = NT_CRL_MIN; crl <= NT_CRL_MAX; crl++) {
    const p50 = 0.02 * crl + 0.218
    const p95 = anchor(crl, 45, 1.89, 80, 2.75)
    const s = sigmaLog(p50, p95)
    const p5 = p50 * Math.exp(-Z_95 * s)
    const p99 = p50 * Math.exp(Z_99 * s)
    points.push({ crl, p5, p50, p95, p99 })
  }
  return points
}

export const NT_CURVE_STANDARDS: NtCurveStandard[] = [
  {
    key: 'fmf',
    name: 'FMF（国际通用）',
    shortName: 'FMF',
    desc: 'CRL 45-84 mm，混合模型参考',
    reference:
      'Wright D, Kagan KO, Molina FS, Gazzoni A, Nicolaides KH. A mixture model of nuchal translucency thickness in screening for chromosomal defects. Ultrasound Obstet Gynecol. 2008;31(3):376-383.',
    note: '基于混合模型大样本数据（n = 96 127）；P99 采用文献报道值 3.5 mm，P5 由对数正态模型推算。',
    points: buildFmfPoints(),
  },
  {
    key: 'china',
    name: '中国人群（Tang 1993）',
    shortName: '中国人群',
    desc: '24 892 例中国胎儿，CRL 45-80 mm',
    reference:
      'Tang B, Huang Y, He T, et al. Distribution of fetal nuchal translucency thickness in normal Chinese fetuses with crown-rump length of 45-80 mm. J Ultrasound Med. 1993;12(2):186-190.',
    note: '中位数取原文回归式 NT = 0.020 × CRL + 0.218；P5、P99 由对数正态模型推算，CRL > 80 mm 为线性外推。',
    points: buildChinaPoints(),
  },
]

export function getNtCurve(key: string): NtCurveStandard {
  return NT_CURVE_STANDARDS.find((c) => c.key === key) || NT_CURVE_STANDARDS[0]
}

/** 取指定 CRL 处的 P5 / P50 / P95 / P99（CRL 方向线性插值） */
export function ntPercentileValues(
  curve: NtCurveStandard,
  crl: number
): { p5: number; p50: number; p95: number; p99: number } {
  const pts = curve.points
  const clamped = Math.min(Math.max(crl, NT_CRL_MIN), NT_CRL_MAX)
  const index = Math.min(Math.floor(clamped - NT_CRL_MIN), pts.length - 2)
  const a = pts[index]
  const b = pts[index + 1]
  const t = clamped - NT_CRL_MIN - index
  return {
    p5: lerp(a.p5, b.p5, t),
    p50: lerp(a.p50, b.p50, t),
    p95: lerp(a.p95, b.p95, t),
    p99: lerp(a.p99, b.p99, t),
  }
}

/** 指定 CRL、百分位对应的 NT 值（mm） */
export function ntValueAtPercentile(
  curve: NtCurveStandard,
  crl: number,
  percentile: number
): number {
  const v = ntPercentileValues(curve, crl)
  const anchors: Array<[number, number]> = [
    [5, v.p5],
    [50, v.p50],
    [95, v.p95],
    [99, v.p99],
  ]
  if (percentile <= 5) {
    const slope = (v.p50 - v.p5) / 45
    return v.p5 + (percentile - 5) * slope
  }
  for (let i = 0; i < anchors.length - 1; i++) {
    const [p0, v0] = anchors[i]
    const [p1, v1] = anchors[i + 1]
    if (percentile <= p1) {
      return lerp(v0, v1, (percentile - p0) / (p1 - p0))
    }
  }
  const slope = (v.p99 - v.p95) / 4
  return v.p99 + (percentile - 99) * slope
}

/** 给定 CRL 与 NT 实测值，反算其百分位（%） */
export function ntPercentileOf(curve: NtCurveStandard, crl: number, nt: number): number {
  const v = ntPercentileValues(curve, crl)
  let percentile: number
  if (nt <= v.p50) {
    // 5th 以下为线性外推
    percentile = 5 + ((nt - v.p5) / (v.p50 - v.p5)) * 45
  } else if (nt <= v.p95) {
    percentile = 50 + ((nt - v.p50) / (v.p95 - v.p50)) * 45
  } else if (nt <= v.p99) {
    percentile = 95 + ((nt - v.p95) / (v.p99 - v.p95)) * 4
  } else {
    percentile = 99 + ((nt - v.p99) / (v.p99 - v.p95)) * 4
  }
  return Math.min(Math.max(percentile, 0.1), 99.9)
}

/** CRL 换算孕周（Hadlock：GA 天数 = 8.052 × √CRL + 23.73） */
export function crlToGaText(crl: number): string {
  if (!Number.isFinite(crl) || crl <= 0) return '—'
  const days = 8.052 * Math.sqrt(crl) + 23.73
  const weeks = Math.floor(days / 7)
  const rest = Math.round(days % 7)
  return `${weeks}周${rest}天`
}

/** NT 参考范围与固定切点说明 */
export const NT_FIXED_CUTOFFS = [
  { value: 2.5, note: 'NT ≥ 2.5 mm 提示风险增加' },
  { value: 3.0, note: 'NT ≥ 3.0 mm 为增厚 NT' },
  { value: 3.5, note: 'NT ≥ 3.5 mm 达 99th 百分位，建议遗传咨询/侵入性产前诊断' },
]
