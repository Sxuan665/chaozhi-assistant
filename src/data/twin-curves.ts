/**
 * 中国双胎妊娠胎儿生长曲线
 *
 * 数据来源：Chen J, Zhang J, Liu Y, et al. Fetal growth standards for Chinese
 * twin pregnancies. BMC Pregnancy Childbirth. 2021;21:436.
 * https://doi.org/10.1186/s12884-021-03926-y
 *
 * 说明：
 * 1. 体重表为原文 Table 2 的 EFW 百分位（EFW 按四参数 Hadlock 公式换算后取对数分布），
 *    分单绒毛膜（MC，14-36 周）、双绒毛膜（DC，14-38 周）与合并（MC & DC，14-38 周）三套；
 * 2. 超声测量表为原文 Table 3 的 MC & DC 合并百分位（14-38 周）；
 * 3. 双胎体重不再额外乘「校正系数」——原文百分位本身即基于双胎人群实测数据。
 */

import {
  CHEN_TWIN_SONO_TABLES,
  CHEN_TWIN_WEIGHT_DC,
  CHEN_TWIN_WEIGHT_MC,
  CHEN_TWIN_WEIGHT_MCDC,
} from '@/data/twin-tables'
import {
  EFW_FORMULAS,
  GROWTH_CURVE_STANDARDS,
  estimateFetalWeightDetailed,
  type EfwBasis,
  type EfwEstimate,
  type FetalWeightInput,
  type GrowthCurveStandard,
} from './growth-curves'

/** 原文参考文献 */
export const TWIN_GROWTH_REFERENCE =
  'Chen J, Zhang J, Liu Y, et al. Fetal growth standards for Chinese twin pregnancies. BMC Pregnancy Childbirth. 2021;21:436. doi:10.1186/s12884-021-03926-y'

/** 页面备注 */
export const TWIN_GROWTH_NOTE =
  '曲线取自 Chen 2021 中国双胎人群（398 例）实测数据：体重为原文 EFW 百分位' +
  '（EFW 按四参数 Hadlock 公式 BPD+HC+AC+FL 换算），超声测量为原文 Table 3 百分位；' +
  '原文提示 MC 与 DC 体重差异无统计学意义，故临床优先使用 MC & DC 合并标准。'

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
    key: 'china_twin',
    name: '中国双胎（MC & DC）',
    shortName: '中国双胎',
    desc: 'Chen 2021 · 398 例',
    reference: TWIN_GROWTH_REFERENCE,
    efwBasis: 'bpd_hc_ac_fl',
    tables: {
      bpd: CHEN_TWIN_SONO_TABLES.bpd,
      hc: CHEN_TWIN_SONO_TABLES.hc,
      ac: CHEN_TWIN_SONO_TABLES.ac,
      fl: CHEN_TWIN_SONO_TABLES.fl,
      efw: CHEN_TWIN_WEIGHT_MCDC,
    },
    gaRange: [14, 38],
    scope: 'twin',
    scopeNote: '双胎人群专属标准（单绒毛膜与双绒毛膜合并），优先采用',
  },
  {
    key: 'china_twin_mc',
    name: '中国双胎（单绒毛膜 MC）',
    shortName: '双胎 MC',
    desc: 'Chen 2021 · MC 亚组',
    reference: TWIN_GROWTH_REFERENCE,
    efwBasis: 'bpd_hc_ac_fl',
    tables: {
      bpd: CHEN_TWIN_SONO_TABLES.bpd,
      hc: CHEN_TWIN_SONO_TABLES.hc,
      ac: CHEN_TWIN_SONO_TABLES.ac,
      fl: CHEN_TWIN_SONO_TABLES.fl,
      efw: CHEN_TWIN_WEIGHT_MC,
    },
    gaRange: [14, 36],
    scope: 'twin',
    scopeNote: '单绒毛膜双胎体重标准（原文 MC 亚组，14-36 周）',
  },
  {
    key: 'china_twin_dc',
    name: '中国双胎（双绒毛膜 DC）',
    shortName: '双胎 DC',
    desc: 'Chen 2021 · DC 亚组',
    reference: TWIN_GROWTH_REFERENCE,
    efwBasis: 'bpd_hc_ac_fl',
    tables: {
      bpd: CHEN_TWIN_SONO_TABLES.bpd,
      hc: CHEN_TWIN_SONO_TABLES.hc,
      ac: CHEN_TWIN_SONO_TABLES.ac,
      fl: CHEN_TWIN_SONO_TABLES.fl,
      efw: CHEN_TWIN_WEIGHT_DC,
    },
    gaRange: [14, 38],
    scope: 'twin',
    scopeNote: '双绒毛膜双胎体重标准（原文 DC 亚组）',
  },
  ...GROWTH_CURVE_STANDARDS.map((curve) => ({
    ...curve,
    scope: 'singleton' as const,
    scopeNote: '单胎标准，双胎生长普遍落后于单胎，仅作对比参考',
  })),
]

export function getTwinCurve(key: string): TwinCurveStandard {
  return (
    TWIN_GROWTH_STANDARDS.find((c) => c.key === key) || TWIN_GROWTH_STANDARDS[0]
  )
}

/**
 * 双胎体重估算
 *
 * 入参测量值单位为 mm（与页面输入一致），默认使用原文所用的四参数 Hadlock 公式；
 * 当 BPD 或 HC 缺失时自动退化为可用参数更少的方程。
 */
export function estimateTwinFetalWeightDetailed(
  input: FetalWeightInput,
  basis: EfwBasis = 'bpd_hc_ac_fl'
): EfwEstimate | null {
  return estimateFetalWeightDetailed(input, basis)
}

/** 双胎体重公式说明（用于页面提示） */
export function twinEfwFormulaLabel(basis: EfwBasis = 'bpd_hc_ac_fl'): string {
  return EFW_FORMULAS[basis].label
}
