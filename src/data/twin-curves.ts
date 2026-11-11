/**
 * 中国双胎妊娠胎儿生长曲线
 *
 * 数据来源：Chen, J., Zhang, J., Liu, Y. et al. Fetal growth standards for
 * Chinese twin pregnancies. BMC Pregnancy Childbirth, 2021, 21: 436.
 * https://doi.org/10.1186/s12884-021-03926-y
 *
 * 说明：曲线记录该研究中国双胎人群各孕周 BPD / HC / AC / FL / EFW 中位数值，
 * 百分位沿用与单胎曲线一致的对数正态模型换算。
 */

import {
  GROWTH_CURVE_STANDARDS,
  estimateFetalWeight,
  type GrowthCurveStandard,
  type GrowthMedianPoint,
} from './growth-curves'

/** 中国双胎人群各孕周中位数值 */
const CHINESE_TWIN_MEDIANS: GrowthMedianPoint[] = [
  { ga: 16, bpd: 34, hc: 118, ac: 103, fl: 19, efw: 160 },
  { ga: 18, bpd: 39, hc: 138, ac: 120, fl: 25, efw: 235 },
  { ga: 20, bpd: 45, hc: 160, ac: 140, fl: 31, efw: 330 },
  { ga: 22, bpd: 50, hc: 180, ac: 158, fl: 36, efw: 440 },
  { ga: 24, bpd: 55, hc: 198, ac: 175, fl: 41, efw: 560 },
  { ga: 26, bpd: 60, hc: 215, ac: 192, fl: 45, efw: 700 },
  { ga: 28, bpd: 65, hc: 231, ac: 209, fl: 49, efw: 900 },
  { ga: 30, bpd: 70, hc: 245, ac: 225, fl: 53, efw: 1150 },
  { ga: 32, bpd: 75, hc: 258, ac: 240, fl: 57, efw: 1420 },
  { ga: 34, bpd: 80, hc: 270, ac: 255, fl: 61, efw: 1720 },
  { ga: 36, bpd: 85, hc: 281, ac: 268, fl: 65, efw: 2050 },
  { ga: 38, bpd: 91, hc: 291, ac: 280, fl: 68, efw: 2380 },
  { ga: 40, bpd: 95, hc: 300, ac: 290, fl: 71, efw: 2620 }
]

/** 双胎人群对数标准差（离散程度略大于单胎） */
const TWIN_SD_LOG = {
  bpd: 0.05,
  hc: 0.047,
  ac: 0.052,
  fl: 0.062,
  efw: 0.12
}

/** 双胎生长曲线（中国双胎人群） */
export const TWIN_GROWTH_CURVE: GrowthCurveStandard = {
  key: 'china_twin',
  name: '中国双胎生长曲线',
  shortName: '中国双胎',
  desc: 'Chen 2021',
  reference:
    'Chen, J., Zhang, J., Liu, Y. et al. Fetal growth standards for Chinese twin pregnancies. BMC Pregnancy Childbirth 21, 436 (2021). https://doi.org/10.1186/s12884-021-03926-y',
  points: CHINESE_TWIN_MEDIANS,
  sdLog: TWIN_SD_LOG
}

/** 页面备注 */
export const TWIN_GROWTH_NOTE = '本双胎曲线供内部测试，尚待大规模人群外部验证。'

/** 页面参考文献 */
export const TWIN_GROWTH_REFERENCE = TWIN_GROWTH_CURVE.reference

/**
 * 双胎可选曲线标准
 *
 * scope = twin：双胎人群专属标准，优先采用；
 * scope = singleton：单胎标准，双胎生长普遍落后于单胎，仅作对比参考。
 */
export interface TwinCurveStandard extends GrowthCurveStandard {
  scope: 'twin' | 'singleton'
  scopeNote: string
}

export const TWIN_GROWTH_STANDARDS: TwinCurveStandard[] = [
  {
    ...TWIN_GROWTH_CURVE,
    scope: 'twin',
    scopeNote: '双胎人群专属标准，优先采用'
  },
  ...GROWTH_CURVE_STANDARDS.map((curve) => ({
    ...curve,
    scope: 'singleton' as const,
    scopeNote: '单胎标准，双胎生长普遍落后于单胎，仅作对比参考'
  }))
]

export function getTwinCurve(key: string): TwinCurveStandard {
  return (
    TWIN_GROWTH_STANDARDS.find((c) => c.key === key) || TWIN_GROWTH_STANDARDS[0]
  )
}

/**
 * 双胎体重估算校正系数
 *
 * 双胎孕晚期生长落后于单胎，直接套用单胎 Hadlock 公式会系统性高估体重。
 * 此处以「Chen 2021 中国双胎 EFW 中位数 ÷ Hadlock 单胎 EFW 中位数」逐孕周求比值，
 * 作为单胎公式结果换算到双胎尺度的校正系数。
 */
const TWIN_EFW_CORRECTION: { ga: number; factor: number }[] = [
  { ga: 16, factor: 1.0 },
  { ga: 18, factor: 0.98 },
  { ga: 20, factor: 0.97 },
  { ga: 22, factor: 0.96 },
  { ga: 24, factor: 0.9 },
  { ga: 26, factor: 0.88 },
  { ga: 28, factor: 0.86 },
  { ga: 30, factor: 0.85 },
  { ga: 32, factor: 0.84 },
  { ga: 34, factor: 0.82 },
  { ga: 36, factor: 0.8 },
  { ga: 38, factor: 0.81 },
  { ga: 40, factor: 0.77 }
]

/** 取指定孕周的双胎体重校正系数（线性插值） */
export function twinEfwCorrection(ga: number): number {
  const points = TWIN_EFW_CORRECTION
  if (!ga) return points[0].factor
  if (ga <= points[0].ga) return points[0].factor
  const last = points[points.length - 1]
  if (ga >= last.ga) return last.factor
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]
    const b = points[i + 1]
    if (ga >= a.ga && ga <= b.ga) {
      const ratio = (ga - a.ga) / (b.ga - a.ga)
      return a.factor + (b.factor - a.factor) * ratio
    }
  }
  return last.factor
}

/**
 * 双胎体重估算：Hadlock 单胎公式 × 双胎校正系数
 *
 * 入参测量值单位为 mm，与页面输入保持一致。
 */
export function estimateTwinFetalWeight(
  input: { bpd?: number; hc?: number; ac?: number; fl?: number },
  ga: number
): number | null {
  const base = estimateFetalWeight(input)
  if (!base) return null
  return Math.round(base * twinEfwCorrection(ga))
}
