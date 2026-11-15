/**
 * 胎儿生长曲线数据与计算
 *
 * 数据来源：各标准真实文献百分位表（src/data/growth-tables.ts，由原文表格自动生成），
 * 不再使用「中位数 × 对数标准差」的推算分布。
 *
 * 计算方式：
 * 1. 百分位 → Z 值：把表内每个百分位换算为 probit（标准正态分位数）作为锚点，
 *    在 log(测量值) 与 Z 之间做线性插值；
 * 2. Z 值 → 百分位：沿同一映射反向求解；
 * 3. INTERGROWTH-21st 的 EFW 使用 Stirnemann 2020 官方模型解析计算。
 *
 * 孕周（ga）单位统一为「周」，可含小数（32.4 表示 32 周 + 3 天）。
 */

import {
  CHINA_TABLES,
  IG21_TABLES,
  NICHD_TABLES,
  type GrowthPercentileTable,
} from '@/data/growth-tables'

export type GrowthMetric = 'bpd' | 'hc' | 'ac' | 'fl' | 'efw'

export interface GrowthMetricDef {
  key: GrowthMetric
  name: string
  short: string
  unit: string
}

export const GROWTH_METRICS: GrowthMetricDef[] = [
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

/* ------------------------------------------------------------------ *
 * 一、体重估算公式（Hadlock 1985 原始回归方程）
 * ------------------------------------------------------------------ */

/** 体重估算公式所依据的生物测量组合 */
export type EfwBasis = 'bpd_hc_ac_fl' | 'hc_ac_fl' | 'bpd_ac_fl' | 'ac_fl'

export interface FetalWeightInput {
  bpd?: number
  hc?: number
  ac?: number
  fl?: number
}

/** 换算为 cm 后的测量值 */
interface MeasurementCm {
  bpd: number
  hc: number
  ac: number
  fl: number
}

export interface EfwFormula {
  basis: EfwBasis
  label: string
  /** 公式需要的测量项 */
  requires: Array<'bpd' | 'hc' | 'ac' | 'fl'>
  /** 输入 cm，输出 g（Hadlock 原始方程输出即为克） */
  compute: (m: MeasurementCm) => number
}

/**
 * Hadlock 原始回归方程（Am J Obstet Gynecol. 1985;151:333-337）。
 * 四种方程的原始文献平均误差（%差异 Mean±SD）：
 * BPD+AC+FL 7.2±6.1 ／ BPD+HC+AC+FL 7.6±6.3 ／ AC+FL 7.9±6.5 ／ HC+AC+FL 8.3±6.7。
 */
export const EFW_FORMULAS: Record<EfwBasis, EfwFormula> = {
  bpd_hc_ac_fl: {
    basis: 'bpd_hc_ac_fl',
    label: 'Hadlock 四参数（BPD+HC+AC+FL）',
    requires: ['bpd', 'hc', 'ac', 'fl'],
    compute: (m) =>
      Math.pow(
        10,
        1.3596 -
          0.00386 * m.ac * m.fl +
          0.0064 * m.hc +
          0.00061 * m.bpd * m.ac +
          0.0424 * m.ac +
          0.174 * m.fl
      ),
  },
  hc_ac_fl: {
    basis: 'hc_ac_fl',
    label: 'Hadlock 三参数（HC+AC+FL）',
    requires: ['hc', 'ac', 'fl'],
    compute: (m) =>
      Math.pow(
        10,
        1.325 - 0.00326 * m.ac * m.fl + 0.0107 * m.hc + 0.0438 * m.ac + 0.158 * m.fl
      ),
  },
  bpd_ac_fl: {
    basis: 'bpd_ac_fl',
    label: 'Hadlock 三参数（BPD+AC+FL）',
    requires: ['bpd', 'ac', 'fl'],
    compute: (m) =>
      Math.pow(
        10,
        1.335 - 0.0034 * m.ac * m.fl + 0.0316 * m.bpd + 0.0457 * m.ac + 0.1623 * m.fl
      ),
  },
  ac_fl: {
    basis: 'ac_fl',
    label: 'Hadlock 两参数（AC+FL）',
    requires: ['ac', 'fl'],
    compute: (m) =>
      Math.pow(10, 1.304 + 0.05281 * m.ac + 0.1938 * m.fl - 0.004 * m.ac * m.fl),
  },
}

/** 未指定公式时的优选顺序：测量项越全越优先 */
const EFW_BASIS_PRIORITY: EfwBasis[] = [
  'bpd_hc_ac_fl',
  'bpd_ac_fl',
  'hc_ac_fl',
  'ac_fl',
]

export function efwBasisLabel(basis: EfwBasis): string {
  return EFW_FORMULAS[basis].label
}

function toCm(input: FetalWeightInput): MeasurementCm {
  return {
    bpd: (input.bpd || 0) / 10,
    hc: (input.hc || 0) / 10,
    ac: (input.ac || 0) / 10,
    fl: (input.fl || 0) / 10,
  }
}

/**
 * 解析实际可用的体重估算公式
 * @param basis 指定公式；缺省时按测量项完整度自动优选
 */
export function resolveEfwBasisCm(
  input: FetalWeightInput,
  basis?: EfwBasis
): EfwBasis | null {
  const m: MeasurementCm = {
    bpd: input.bpd || 0,
    hc: input.hc || 0,
    ac: input.ac || 0,
    fl: input.fl || 0,
  }
  if (!(m.ac > 0) || !(m.fl > 0)) return null
  if (basis) {
    return EFW_FORMULAS[basis].requires.every((k) => m[k] > 0) ? basis : null
  }
  for (let i = 0; i < EFW_BASIS_PRIORITY.length; i++) {
    const key = EFW_BASIS_PRIORITY[i]
    if (EFW_FORMULAS[key].requires.every((k) => m[k] > 0)) return key
  }
  return null
}

/** 胎儿体重估算（输入单位 cm，输出 g） */
export function estimateFetalWeightCm(
  input: FetalWeightInput,
  basis?: EfwBasis
): number | null {
  const m: MeasurementCm = {
    bpd: input.bpd || 0,
    hc: input.hc || 0,
    ac: input.ac || 0,
    fl: input.fl || 0,
  }
  const key = resolveEfwBasisCm(m, basis)
  if (!key) return null
  return Math.round(EFW_FORMULAS[key].compute(m))
}

/** 胎儿体重估算（输入单位 mm，与生长曲线页面测量值一致，输出 g） */
export function estimateFetalWeight(
  input: FetalWeightInput,
  basis?: EfwBasis
): number | null {
  return estimateFetalWeightCm(toCm(input), basis)
}

export interface EfwEstimate {
  /** 估算体重（克） */
  grams: number
  /** 实际用于换算的方程 */
  basis: EfwBasis
}

/**
 * 按指定标准对应的基准方程换算体重。
 * 若测量项不足以满足该基准方程，则退到测量项最全的可用方程，
 * 并返回实际使用的方程，便于页面如实标注换算口径。
 */
export function estimateFetalWeightDetailed(
  input: FetalWeightInput,
  preferredBasis?: EfwBasis
): EfwEstimate | null {
  const m = toCm(input)
  const key = resolveEfwBasisCm(m, preferredBasis) ?? resolveEfwBasisCm(m)
  if (!key) return null
  return { grams: Math.round(EFW_FORMULAS[key].compute(m)), basis: key }
}

/* ------------------------------------------------------------------ *
 * 二、曲线标准
 * ------------------------------------------------------------------ */

export interface GrowthCurveStandard {
  key: string
  name: string
  shortName: string
  desc: string
  reference: string
  /** 该标准 EFW 百分位表所对应的 Hadlock 公式基准 */
  efwBasis: EfwBasis
  /** 各指标真实百分位表；IG-21st 的 EFW 走解析模型，故为 null */
  tables: Record<GrowthMetric, GrowthPercentileTable | null>
  /** IG-21st EFW 解析模型标记 */
  efwModel?: 'ig21_hadlock'
  /** 有效孕周范围（周） */
  gaRange: [number, number]
}

/**
 * 生长曲线标准集合（均为原文实测百分位表）
 *
 * 1. NICHD 统一标准：EFW 由 HC+AC+FL 计算（Hadlock 三参数）
 * 2. 中国多中心标准：EFW 由 HC+AC+FL 计算（Hadlock 三参数）
 * 3. INTERGROWTH-21st：EFW 采用 Stirnemann 2020 官方 LMS 模型（Hadlock 估算）
 */
export const GROWTH_CURVE_STANDARDS: GrowthCurveStandard[] = [
  {
    key: 'nichd',
    name: 'NICHD 统一标准',
    shortName: 'NICHD',
    desc: '美国 NICHD 胎儿生长研究',
    reference:
      'Grantz KL, et al. Unified standard for fetal growth: the Eunice Kennedy Shriver National Institute of Child Health and Human Development Fetal Growth Studies. Am J Obstet Gynecol. 2022;226(4):S109-S125. doi:10.1016/j.ajog.2021.12.006',
    efwBasis: 'hc_ac_fl',
    tables: {
      bpd: NICHD_TABLES.bpd,
      hc: NICHD_TABLES.hc,
      ac: NICHD_TABLES.ac,
      fl: NICHD_TABLES.fl,
      efw: NICHD_TABLES.efw,
    },
    gaRange: [10, 40],
  },
  {
    key: 'china',
    name: '中国多中心标准',
    shortName: '中国',
    desc: '中国多中心前瞻队列',
    reference:
      'Gong X, Wu T, Wang X, et al. Chinese Fetal Growth: A Multicenter Cohort Study Based on Fetal Ultrasound Measurements. Matern-Fetal Med. 2023;5. doi:10.1097/FM9.0000000000000129',
    efwBasis: 'hc_ac_fl',
    tables: {
      bpd: CHINA_TABLES.bpd,
      hc: CHINA_TABLES.hc,
      ac: CHINA_TABLES.ac,
      fl: CHINA_TABLES.fl,
      efw: CHINA_TABLES.efw,
    },
    gaRange: [12, 40],
  },
  {
    key: 'ig21',
    name: 'INTERGROWTH-21st',
    shortName: 'IG-21st',
    desc: '国际胎儿生长标准',
    reference:
      'Papageorghiou AT, et al. International standards for fetal growth based on serial ultrasound measurements: the Fetal Growth Longitudinal Study of the INTERGROWTH-21st Project. Lancet. 2014;384(9946):869-879. EFW 曲线：Stirnemann J, Salomon LJ, Papageorghiou AT. INTERGROWTH-21st standards for Hadlock’s estimation of fetal weight. Ultrasound Obstet Gynecol. 2020;56(5):946-948. doi:10.1002/uog.22000',
    efwBasis: 'bpd_hc_ac_fl',
    tables: {
      bpd: IG21_TABLES.bpd,
      hc: IG21_TABLES.hc,
      ac: IG21_TABLES.ac,
      fl: IG21_TABLES.fl,
      efw: null,
    },
    efwModel: 'ig21_hadlock',
    gaRange: [14, 40],
  },
]

export function getGrowthCurve(key: string): GrowthCurveStandard {
  return (
    GROWTH_CURVE_STANDARDS.find((c) => c.key === key) || GROWTH_CURVE_STANDARDS[0]
  )
}

/* ------------------------------------------------------------------ *
 * 三、百分位与 Z 值互算
 * ------------------------------------------------------------------ */

/** 标准正态累积分布函数（Abramowitz-Stegun 近似） */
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

const PROBIT_A = [
  -39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269,
  -30.66479806614716, 2.506628277459239,
]
const PROBIT_B = [
  -54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972,
  -13.28068155288572,
]
const PROBIT_C = [
  -0.007784894002430293, -0.3223964580411365, -2.400758277161838,
  -2.549732539343734, 4.374664141464968, 2.938163982698783,
]
const PROBIT_D = [
  0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416,
]

/** 标准正态分位数（累积分布的逆函数），Acklam 有理逼近 */
export function probit(p: number): number {
  if (!(p > 0)) return Number.NEGATIVE_INFINITY
  if (p >= 1) return Number.POSITIVE_INFINITY
  const eps = 0.02425
  if (p < eps) {
    const q = Math.sqrt(-2 * Math.log(p))
    return (
      (((((PROBIT_C[0] * q + PROBIT_C[1]) * q + PROBIT_C[2]) * q + PROBIT_C[3]) * q +
        PROBIT_C[4]) *
        q +
        PROBIT_C[5]) /
      ((((PROBIT_D[0] * q + PROBIT_D[1]) * q + PROBIT_D[2]) * q + PROBIT_D[3]) * q + 1)
    )
  }
  if (p > 1 - eps) {
    const q = Math.sqrt(-2 * Math.log(1 - p))
    return (
      -(((((PROBIT_C[0] * q + PROBIT_C[1]) * q + PROBIT_C[2]) * q + PROBIT_C[3]) * q +
        PROBIT_C[4]) *
        q +
        PROBIT_C[5]) /
      ((((PROBIT_D[0] * q + PROBIT_D[1]) * q + PROBIT_D[2]) * q + PROBIT_D[3]) * q + 1)
    )
  }
  const q = p - 0.5
  const r = q * q
  return (
    (((((PROBIT_A[0] * r + PROBIT_A[1]) * r + PROBIT_A[2]) * r + PROBIT_A[3]) * r +
      PROBIT_A[4]) *
      r +
      PROBIT_A[5]) *
      q /
    (((((PROBIT_B[0] * r + PROBIT_B[1]) * r + PROBIT_B[2]) * r + PROBIT_B[3]) * r +
      PROBIT_B[4]) *
      r +
      1)
  )
}

/** 某孕周下各百分位对应的测量值（相邻孕周线性插值） */
function valuesAtGa(table: GrowthPercentileTable, ga: number): number[] {
  const rows = table.rows
  if (!rows.length) return []
  if (ga <= rows[0][0]) return rows[0].slice(1)
  const last = rows[rows.length - 1]
  if (ga >= last[0]) return last.slice(1)
  for (let i = 0; i < rows.length - 1; i++) {
    const a = rows[i]
    const b = rows[i + 1]
    if (ga >= a[0] && ga <= b[0]) {
      const r = (ga - a[0]) / (b[0] - a[0])
      return a.slice(1).map((v, j) => v + (b[j + 1] - v) * r)
    }
  }
  return last.slice(1)
}

interface Anchor {
  z: number
  ln: number
}

/** 某孕周下的 (Z, log 测量值) 锚点序列 */
function anchorsAtGa(table: GrowthPercentileTable, ga: number): Anchor[] {
  const values = valuesAtGa(table, ga)
  const anchors: Anchor[] = []
  for (let i = 0; i < table.percentiles.length; i++) {
    const v = values[i]
    if (!(v > 0)) continue
    anchors.push({ z: probit(table.percentiles[i] / 100), ln: Math.log(v) })
  }
  return anchors
}

/** 由锚点求 Z 对应的测量值（log 空间线性插值，两端按端段斜率外推） */
function valueFromAnchors(anchors: Anchor[], z: number): number {
  if (!anchors.length) return 0
  const first = anchors[0]
  const last = anchors[anchors.length - 1]
  if (anchors.length < 2) return Math.exp(first.ln)
  if (z <= first.z) {
    const slope = (anchors[1].ln - first.ln) / (anchors[1].z - first.z)
    return Math.exp(first.ln + (z - first.z) * slope)
  }
  if (z >= last.z) {
    const n = anchors.length
    const slope = (last.ln - anchors[n - 2].ln) / (last.z - anchors[n - 2].z)
    return Math.exp(last.ln + (z - last.z) * slope)
  }
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i]
    const b = anchors[i + 1]
    if (z >= a.z && z <= b.z) {
      const r = (z - a.z) / (b.z - a.z)
      return Math.exp(a.ln + (b.ln - a.ln) * r)
    }
  }
  return Math.exp(last.ln)
}

/** 由锚点反解测量值对应的 Z 值 */
function zFromAnchors(anchors: Anchor[], value: number): number {
  if (!anchors.length) return 0
  const ln = Math.log(value)
  const first = anchors[0]
  const last = anchors[anchors.length - 1]
  if (anchors.length < 2) return 0
  if (ln <= first.ln) {
    const slope = (anchors[1].ln - first.ln) / (anchors[1].z - first.z)
    return first.z + (ln - first.ln) / slope
  }
  if (ln >= last.ln) {
    const n = anchors.length
    const slope = (last.ln - anchors[n - 2].ln) / (last.z - anchors[n - 2].z)
    return last.z + (ln - last.ln) / slope
  }
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i]
    const b = anchors[i + 1]
    if (ln >= a.ln && ln <= b.ln) {
      const r = (ln - a.ln) / (b.ln - a.ln)
      return a.z + (b.z - a.z) * r
    }
  }
  return last.z
}

/* ------------------------------------------------------------------ *
 * 四、INTERGROWTH-21st 的 Hadlock EFW 模型（Stirnemann 2020 官方方程）
 *
 * λ(GA) = 9.43643 + 9.41579·(GA/10)^-2 - 83.54220·log(GA/10)·(GA/10)^-2
 * μ(GA) = -2.42272 + 1.86478·GA^0.5 - 1.93299e-5·GA^3
 * σ(GA) = 0.0193557 + 0.0310716·(GA/10)^-2 - 0.0657587·log(GA/10)·(GA/10)^-2（变异系数）
 * Y = log(EFW)；Z = [σ·λ]^-1·[(Y/μ)^λ - 1]；Cα = exp(μ·[Zα·σ·λ + 1]^(1/λ))
 * ------------------------------------------------------------------ */

interface Ig21Params {
  mu: number
  lambda: number
  sigma: number
}

function ig21Params(ga: number): Ig21Params {
  const x = ga / 10
  const xInv2 = Math.pow(x, -2)
  const lg = Math.log(x)
  return {
    mu: -2.42272 + 1.86478 * Math.sqrt(ga) - 1.93299e-5 * Math.pow(ga, 3),
    lambda: 9.43643 + 9.41579 * xInv2 - 83.5422 * lg * xInv2,
    sigma: 0.0193557 + 0.0310716 * xInv2 - 0.0657587 * lg * xInv2,
  }
}

/** IG-21st Hadlock EFW：给定孕周与 Z 值求体重（g） */
function ig21EfwValue(ga: number, z: number): number {
  const p = ig21Params(ga)
  if (Math.abs(p.lambda) < 1e-8) {
    return Math.exp(p.mu * Math.exp(p.sigma * z))
  }
  const base = 1 + z * p.sigma * p.lambda
  if (base <= 0) return 0
  return Math.exp(p.mu * Math.pow(base, 1 / p.lambda))
}

/** IG-21st Hadlock EFW：给定孕周与体重（g）求 Z 值 */
function ig21EfwZ(ga: number, value: number): number {
  const p = ig21Params(ga)
  const y = Math.log(value)
  if (Math.abs(p.lambda) < 1e-8) {
    return Math.log(y / p.mu) / p.sigma
  }
  return (Math.pow(y / p.mu, p.lambda) - 1) / (p.sigma * p.lambda)
}

/* ------------------------------------------------------------------ *
 * 五、对外查询接口
 * ------------------------------------------------------------------ */

/** 某孕周某百分位对应的参考值（z 为标准正态 Z 值） */
export function valueAtPercentile(
  curve: GrowthCurveStandard,
  metric: GrowthMetric,
  ga: number,
  z: number
): number {
  if (metric === 'efw' && curve.efwModel === 'ig21_hadlock') {
    return Math.round(ig21EfwValue(ga, z))
  }
  const table = curve.tables[metric]
  if (!table) return 0
  const value = valueFromAnchors(anchorsAtGa(table, ga), z)
  return metric === 'efw' ? Math.round(value) : Math.round(value * 10) / 10
}

/** 某孕周的中位参考值 */
export function medianValue(
  curve: GrowthCurveStandard,
  metric: GrowthMetric,
  ga: number
): number {
  return valueAtPercentile(curve, metric, ga, 0)
}

/** 测量值换算 z 值 */
export function zScoreOf(
  curve: GrowthCurveStandard,
  metric: GrowthMetric,
  ga: number,
  value: number
): number {
  if (!(value > 0)) return 0
  if (metric === 'efw' && curve.efwModel === 'ig21_hadlock') {
    return ig21EfwZ(ga, value)
  }
  const table = curve.tables[metric]
  if (!table) return 0
  return zFromAnchors(anchorsAtGa(table, ga), value)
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

export interface GrowthRecord {
  id: string
  /** 孕周，单位：周（可含小数） */
  ga: number
  bpd?: number
  hc?: number
  ac?: number
  fl?: number
  efw?: number
  /** 数据点颜色，双胎场景用于区分不同胎儿 */
  color?: string
}
