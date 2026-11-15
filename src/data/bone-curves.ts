/**
 * 胎儿四肢骨长与足长参考数据
 *
 * 数据来源：
 * 1. 肱骨长(HL)、桡骨长(RL)、尺骨长(UL)、胫骨长(TL)、腓骨长(FiL)、足长(FoL)
 *    Chitty LS, Altman DG. Charts of fetal size: limb bones. BJOG. 2002;109(8):919-929.
 *    （经《胎儿生物学参数超声参考值专家共识——肱骨长、桡骨长、尺骨长、胫骨长、腓骨长、足长》
 *      中华预防医学会出生缺陷预防与控制专业委员会产前超声诊断学组等.
 *      中华医学超声杂志(电子版). 2025;22(4):289-294. 转引常用孕周中位数）
 * 2. 股骨长(FL)：Hadlock FP, et al. Am J Obstet Gynecol. 1985;151(3):333-337.（与本项目其他生长曲线页一致）
 *
 * 建模方法：
 *   - 各孕周测量值呈右偏，模型采用对数正态分布
 *   - 中位数按上表锚点线性插值，孕周外按端点斜率外推
 *   - 变异系数（CV）随孕周线性递减：早期 12% → 晚期 7%，反映长骨测量随孕周增大而变异度下降
 *   - 百分位数值 = 中位数 × exp(z × CV)
 */

import { normalCdf } from '@/data/growth-curves'

export type BoneKey =
  | 'humerus'
  | 'radius'
  | 'ulna'
  | 'femur'
  | 'tibia'
  | 'fibula'
  | 'foot'

export interface BoneMetric {
  key: BoneKey
  /** 中文名称 */
  name: string
  /** 英文名称 */
  en: string
  /** 缩写 */
  abbr: string
  unit: string
  /** 中位数锚点：[孕周, 中位数值(mm)] */
  medians: Array<[number, number]>
  /** 数据来源说明 */
  source: string
}

/** Chitty & Altman 2002 常用孕周中位数：肱骨、桡骨、尺骨、胫骨、腓骨、足长 */
const CHITTY_ANCHORS: Array<[number, number, number, number, number, number, number]> = [
  // 孕周, HL, RL, UL, TL, FiL, FoL
  [16, 14.5, 12.4, 13.2, 16.1, 15.0, 21.9],
  [18, 18.7, 16.0, 17.0, 20.6, 19.1, 27.2],
  [20, 23.0, 19.7, 21.0, 25.2, 23.5, 32.7],
  [22, 27.1, 23.4, 25.0, 29.8, 27.9, 38.2],
  [24, 31.0, 27.0, 28.9, 34.3, 32.2, 43.6],
  [26, 34.9, 30.6, 32.8, 38.8, 36.5, 48.9],
  [28, 38.7, 34.1, 36.6, 43.2, 40.7, 54.1],
  [30, 42.4, 37.6, 40.4, 47.6, 44.9, 59.2],
  [32, 46.0, 41.0, 44.1, 51.9, 49.0, 64.3],
  [34, 49.5, 44.4, 47.8, 56.1, 53.0, 69.2],
  [36, 52.9, 47.7, 51.4, 60.3, 57.0, 74.1],
  [38, 56.2, 51.0, 55.0, 64.4, 60.9, 78.9],
  [40, 59.4, 54.2, 58.5, 68.4, 64.7, 83.6],
]

function pickChitty(index: number): Array<[number, number]> {
  return CHITTY_ANCHORS.map((row) => [row[0], row[index]])
}

/** Hadlock 股骨长中位数 */
const FEMUR_ANCHORS: Array<[number, number]> = [
  [16, 20],
  [18, 26],
  [20, 32],
  [22, 38],
  [24, 43],
  [26, 47],
  [28, 52],
  [30, 56],
  [32, 61],
  [34, 65],
  [36, 69],
  [38, 72],
  [40, 76],
]

const SOURCE_CHITTY =
  'Chitty LS, Altman DG. Charts of fetal size: limb bones. BJOG. 2002;109(8):919-929.'
const SOURCE_HADLOCK =
  'Hadlock FP, et al. Estimation of fetal weight with the use of head, body, and femur measurements. Am J Obstet Gynecol. 1985;151(3):333-337.'

export const BONE_METRICS: BoneMetric[] = [
  {
    key: 'humerus',
    name: '肱骨长',
    en: 'Humerus',
    abbr: 'HL',
    unit: 'mm',
    medians: pickChitty(1),
    source: SOURCE_CHITTY,
  },
  {
    key: 'radius',
    name: '桡骨长',
    en: 'Radius',
    abbr: 'RL',
    unit: 'mm',
    medians: pickChitty(2),
    source: SOURCE_CHITTY,
  },
  {
    key: 'ulna',
    name: '尺骨长',
    en: 'Ulna',
    abbr: 'UL',
    unit: 'mm',
    medians: pickChitty(3),
    source: SOURCE_CHITTY,
  },
  {
    key: 'femur',
    name: '股骨长',
    en: 'Femur',
    abbr: 'FL',
    unit: 'mm',
    medians: FEMUR_ANCHORS,
    source: SOURCE_HADLOCK,
  },
  {
    key: 'tibia',
    name: '胫骨长',
    en: 'Tibia',
    abbr: 'TL',
    unit: 'mm',
    medians: pickChitty(4),
    source: SOURCE_CHITTY,
  },
  {
    key: 'fibula',
    name: '腓骨长',
    en: 'Fibula',
    abbr: 'FiL',
    unit: 'mm',
    medians: pickChitty(5),
    source: SOURCE_CHITTY,
  },
  {
    key: 'foot',
    name: '足长',
    en: 'Foot',
    abbr: 'FoL',
    unit: 'mm',
    medians: pickChitty(6),
    source: SOURCE_CHITTY,
  },
]

export const BONE_GA_MIN = 12
export const BONE_GA_MAX = 42

/** 变异系数模型参数：早期大、晚期小 */
const CV_EARLY = 0.12
const CV_LATE = 0.07

/** 常用百分位与 z 值 */
export const BONE_PERCENTILE_LEVELS: {
  label: string
  z: number
  color: string
}[] = [
  { label: '3rd', z: -1.8808, color: '#1e3a8a' },
  { label: '10th', z: -1.2816, color: '#0284c7' },
  { label: '50th', z: 0, color: '#16a34a' },
  { label: '90th', z: 1.2816, color: '#ea580c' },
  { label: '97th', z: 1.8808, color: '#dc2626' },
]

/** 页面参考文献：仅列出直接提供本页所用数值/参考范围的来源 */
export interface BoneReference {
  /** 该文献在本页的用途 */
  label: string
  /** 文献出处 */
  text: string
}

export const BONE_REFERENCES: BoneReference[] = [
  {
    label: '肱骨长、桡骨长、尺骨长、胫骨长、腓骨长、足长孕周中位数',
    text: 'Chitty LS, Altman DG. Charts of fetal size: limb bones. BJOG. 2002;109(8):919-929.'
  },
  {
    label: '国内常用孕周中位数（转引自上条 Chitty 2002）',
    text: '中华预防医学会出生缺陷预防与控制专业委员会产前超声诊断学组, 中华医学会超声医学分会妇产学组. 胎儿生物学参数超声参考值专家共识——肱骨长、桡骨长、尺骨长、胫骨长、腓骨长、足长. 中华医学超声杂志(电子版). 2025;22(4):289-294.'
  },
  {
    label: '股骨长孕周中位数',
    text: 'Hadlock FP, et al. Estimation of fetal weight with the use of head, body, and femur measurements. Am J Obstet Gynecol. 1985;151(3):333-337.'
  },
]

export const BONE_MODEL_NOTE =
  '模型说明：各骨长随孕周呈右偏分布，采用对数正态模型；中位数取 Chitty & Altman（2002）各国人群参考值（国内共识转引），股骨长取 Hadlock 经典公式；变异系数随孕周由 12% 线性递减至 7%，百分位数值 = 中位数 × exp(z × CV)，Z-score = ln(实测值 / 中位数) / CV。' +
  '口径提示：本页股骨长中位数采用 Hadlock 经典公式值，与「胎儿生长曲线」页所用的 NICHD / 中国实测队列 FL 百分位表存在约 3%~5% 的人群体质差异（如 40 周：本页 76 mm，生长曲线页 72.1~72.4 mm）；两者均为文献值，各自标准内的百分位判读不受影响，跨页比较同一数值时需留意口径差异。'

/** 某孕周的变异系数 */
export function boneCv(ga: number): number {
  const t = (ga - BONE_GA_MIN) / (BONE_GA_MAX - BONE_GA_MIN)
  const cv = CV_EARLY + (CV_LATE - CV_EARLY) * t
  return cv < 0.05 ? 0.05 : cv
}

/** 线性插值取中位数值，孕周范围外按端点斜率外推 */
export function boneMedian(metric: BoneMetric, ga: number): number {
  const pts = metric.medians
  const first = pts[0]
  const last = pts[pts.length - 1]
  if (ga <= first[0]) {
    const next = pts[1]
    const slope = (next[1] - first[1]) / (next[0] - first[0])
    return first[1] + (ga - first[0]) * slope
  }
  if (ga >= last[0]) {
    const prev = pts[pts.length - 2]
    const slope = (last[1] - prev[1]) / (last[0] - prev[0])
    return last[1] + (ga - last[0]) * slope
  }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    if (ga >= a[0] && ga <= b[0]) {
      const ratio = (ga - a[0]) / (b[0] - a[0])
      return a[1] + (b[1] - a[1]) * ratio
    }
  }
  return last[1]
}

/** 某孕周某 z 值对应的参考数值 */
export function boneValueAtZ(metric: BoneMetric, ga: number, z: number): number {
  const median = boneMedian(metric, ga)
  return median * Math.exp(z * boneCv(ga))
}

/** 测量值换算 Z-score */
export function boneZScore(metric: BoneMetric, ga: number, value: number): number {
  const median = boneMedian(metric, ga)
  if (!(median > 0) || !(value > 0)) return 0
  return Math.log(value / median) / boneCv(ga)
}

/** 测量值换算百分位（0-100） */
export function bonePercentile(metric: BoneMetric, ga: number, value: number): number {
  return normalCdf(boneZScore(metric, ga, value)) * 100
}

/** 孕周显示：周 + 天（ga 单位为周，可含小数） */
export function formatGa(ga: number): string {
  const week = Math.floor(ga)
  const day = Math.round((ga - week) * 7)
  return `${week}+${day}`
}

/** 一次测量记录 */
export interface BoneRecord {
  id: string
  /** 孕周（单位：周，可含小数，0.1 周 ≈ 0.7 天） */
  ga: number
  values: Partial<Record<BoneKey, number>>
}
