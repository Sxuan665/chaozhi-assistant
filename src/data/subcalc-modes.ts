/**
 * 子分类计算模式数据
 * 每个子分类可以有多个计算模式，通过 Tabs 切换
 */

import type { CalcParam, CalcFn } from './calculators'
import { num, fmt, pick, rangeFlag } from './calculators'

// 计算模式
export interface CalcMode {
  key: string
  name: string
  desc?: string
  params: CalcParam[]
  calc: CalcFn
  formula?: string
  notice?: string
}

// 子分类计算模式配置
export interface SubCalcConfig {
  categoryKey: string
  subCategoryKey: string
  name: string
  desc?: string
  modes: CalcMode[]
}

// ========== 预产期及孕周估算 ==========

// 1. 末次月经（LMP）→ 预产期
const lmpToEdd: CalcFn = (v) => {
  const lmpDate = v.lmpDate as string
  if (!lmpDate) return []

  const lmp = new Date(lmpDate)
  // Naegele 公式：LMP + 280 天（40 周）
  const edd = new Date(lmp.getTime() + 280 * 24 * 60 * 60 * 1000)

  // 计算当前孕周（如果提供了当前日期）
  const today = v.today ? new Date(v.today as string) : new Date()
  const daysDiff = Math.floor((today.getTime() - lmp.getTime()) / (24 * 60 * 60 * 1000))
  const weeks = Math.floor(daysDiff / 7)
  const days = daysDiff % 7

  return [
    { label: '预产期', value: edd.toISOString().split('T')[0], unit: '' },
    { label: '当前孕周', value: `${weeks}周${days}天`, unit: '' },
    { label: '距预产期', value: String(Math.floor((edd.getTime() - today.getTime()) / (24 * 60 * 60 * 1000))), unit: '天' },
  ]
}

// 2. 头臀长（CRL）→ 孕周
const crlToGa: CalcFn = (v) => {
  const crl = Number(v.crl)
  if (!Number.isFinite(crl) || crl <= 0) return []

  // Hadlock 公式：GA(天) = 8.052 × √CRL + 23.73
  // CRL 单位 mm，适用 7-13 周
  const gaDays = 8.052 * Math.sqrt(crl) + 23.73
  const weeks = Math.floor(gaDays / 7)
  const days = Math.round(gaDays % 7)

  // 推算预产期（如果提供了检查日期）
  const examDate = v.examDate ? new Date(v.examDate as string) : new Date()
  const edd = new Date(examDate.getTime() + (280 - gaDays) * 24 * 60 * 60 * 1000)

  return [
    { label: '孕周', value: `${weeks}周${days}天`, unit: '' },
    { label: '妊娠天数', value: String(Math.round(gaDays)), unit: '天' },
    { label: '推算预产期', value: edd.toISOString().split('T')[0], unit: '' },
  ]
}

// 3. 胚胎移植日期 → 预产期
const ivfToEdd: CalcFn = (v) => {
  const transferDate = v.transferDate as string
  const embryoAge = Number(v.embryoAge) || 3 // 默认 D3 胚胎

  if (!transferDate) return []

  const transfer = new Date(transferDate)
  // 移植日相当于受精后第 embryoAge 天
  // 预产期 = 移植日 + (280 - 14 - embryoAge) 天
  // 因为 LMP 比受精早 14 天
  const edd = new Date(transfer.getTime() + (266 - embryoAge) * 24 * 60 * 60 * 1000)

  return [
    { label: '预产期', value: edd.toISOString().split('T')[0], unit: '' },
    { label: '胚胎类型', value: embryoAge === 3 ? 'D3 卵裂期胚胎' : embryoAge === 5 ? 'D5 囊胚' : `D${embryoAge} 胚胎`, unit: '' },
  ]
}

// 4. 检查日期及孕周 → 推算其他日期
const gaToDate: CalcFn = (v) => {
  const examDate = v.examDate as string
  const weeks = Number(v.weeks)
  const days = Number(v.days) || 0

  if (!examDate || !Number.isFinite(weeks)) return []

  const exam = new Date(examDate)
  const gaDays = weeks * 7 + days

  // 推算 LMP
  const lmp = new Date(exam.getTime() - gaDays * 24 * 60 * 60 * 1000)
  // 推算预产期
  const edd = new Date(lmp.getTime() + 280 * 24 * 60 * 60 * 1000)

  return [
    { label: '推算末次月经', value: lmp.toISOString().split('T')[0], unit: '' },
    { label: '推算预产期', value: edd.toISOString().split('T')[0], unit: '' },
    { label: '当前孕周', value: `${weeks}周${days}天`, unit: '' },
  ]
}

// 5. 预产期 → 反推末次月经
const eddToLmp: CalcFn = (v) => {
  const eddDate = v.eddDate as string
  if (!eddDate) return []

  const edd = new Date(eddDate)
  // LMP = EDD - 280 天
  const lmp = new Date(edd.getTime() - 280 * 24 * 60 * 60 * 1000)

  // 计算当前孕周
  const today = new Date()
  const daysDiff = Math.floor((today.getTime() - lmp.getTime()) / (24 * 60 * 60 * 1000))
  const weeks = Math.floor(daysDiff / 7)
  const days = daysDiff % 7

  return [
    { label: '推算末次月经', value: lmp.toISOString().split('T')[0], unit: '' },
    { label: '当前孕周', value: `${weeks}周${days}天`, unit: '' },
  ]
}

// 预产期及孕周估算配置
export const OB_GA_CONFIG: SubCalcConfig = {
  categoryKey: 'obstetrics',
  subCategoryKey: 'ob_ga',
  name: '预产期及孕周估算',
  desc: '多种方法估算孕周和预产期',
  modes: [
    {
      key: 'lmp',
      name: '末次月经（LMP）',
      desc: '根据末次月经日期计算预产期和当前孕周',
      params: [
        { key: 'lmpDate', label: '末次月经日期', unit: '', type: 'date', required: true },
        { key: 'today', label: '当前日期（可选）', unit: '', type: 'date', required: false },
      ],
      calc: lmpToEdd,
      formula: 'Naegele 公式：预产期（EDD）= LMP + 280 天',
      notice: '适用于月经规律（28天周期）的孕妇',
    },
    {
      key: 'crl',
      name: '头臀长（CRL）',
      desc: '根据早孕期头臀长推算孕周',
      params: [
        { key: 'crl', label: 'CRL', unit: 'mm', required: true },
        { key: 'examDate', label: '检查日期（可选）', unit: '', type: 'date', required: false },
      ],
      calc: crlToGa,
      formula: 'Hadlock 公式：GA（天）= 8.052 × √CRL + 23.73',
      notice: '适用于孕 7-13 周，CRL 范围 10-84mm',
    },
    {
      key: 'ivf',
      name: '胚胎移植',
      desc: '根据胚胎移植日期计算预产期',
      params: [
        { key: 'transferDate', label: '移植日期', unit: '', type: 'date', required: true },
        { key: 'embryoAge', label: '胚胎天数（D3=3, D5=5）', unit: '', required: true },
      ],
      calc: ivfToEdd,
      formula: '预产期（EDD）= 移植日 + (266 - 胚胎天数)\n\n说明：D3 指第3天卵裂期胚胎（胚胎天数=3），D5 指第5天囊胚（胚胎天数=5）',
      notice: '适用于试管婴儿（IVF）妊娠',
    },
    {
      key: 'ga_to_date',
      name: '检查日期及孕周推算',
      desc: '根据检查日期和已知孕周推算其他日期',
      params: [
        { key: 'examDate', label: '检查日期', unit: '', type: 'date', required: true },
        { key: 'weeks', label: '孕周（周）', unit: '', required: true },
        { key: 'days', label: '妊娠天数（天）', unit: '', required: false },
      ],
      calc: gaToDate,
      formula: 'LMP = 检查日 - 妊娠天数；预产期（EDD）= LMP + 280 天',
    },
    {
      key: 'edd_to_lmp',
      name: '预产期反推',
      desc: '根据预产期反推末次月经',
      params: [
        { key: 'eddDate', label: '预产期', unit: '', type: 'date', required: true },
      ],
      calc: eddToLmp,
      formula: 'LMP = 预产期（EDD）- 280 天',
    },
  ],
}

// ========== 胎儿生长及胎儿体重估算 ==========

// 生长曲线标准配置
export interface GrowthCurveStandard {
  key: string
  name: string
  desc: string
  reference: string
}

export const GROWTH_CURVE_STANDARDS: GrowthCurveStandard[] = [
  {
    key: 'nichd',
    name: 'NICHD 亚裔人群',
    desc: 'FGR 共识推荐',
    reference: 'Buck Louis GM, et al. Fetal growth standards: the NICHD fetal growth study approach in context of INTERGROWTH-21st and the World Health Organization multicentre growth reference. BJOG. 2018;125(2):141-148.',
  },
  {
    key: 'china_semi',
    name: '中国半定制',
    desc: 'FGR 公式推荐',
    reference: 'Li G, et al. A semi-customized fetal growth standard for Chinese population. J Matern Fetal Neonatal Med. 2020;33(15):2589-2596.',
  },
  {
    key: 'hk',
    name: '香港',
    desc: 'FGR 共识推荐南方人使用',
    reference: 'Lao TT, et al. Fetal growth reference curves for Hong Kong Chinese population. Hong Kong Med J. 2012;18(3):198-204.',
  },
  {
    key: 'hadlock',
    name: 'Hadlock',
    desc: '经典公式（1985）',
    reference: 'Hadlock FP, et al. Estimation of fetal weight with the use of head, body, and femur measurements--a prospective study. Am J Obstet Gynecol. 1985;151(3):333-337.',
  },
  {
    key: 'intergrowth',
    name: 'Intergrowth-21st',
    desc: '国际胎儿生长标准',
    reference: 'Papageorghiou AT, et al. International standards for fetal growth based on serial ultrasound measurements: the Fetal Growth Longitudinal Study of the INTERGROWTH-21st Project. Lancet. 2014;384(9946):869-879.',
  },
]

// 胎儿体重估算（Hadlock 公式）
const calcFetalWeight: CalcFn = (v) => {
  const ac = num(v.ac)
  const fl = num(v.fl)
  if (!(ac > 0) || !(fl > 0)) {
    return [{ label: '计算', value: '请填写腹围与股骨长', unit: '', flag: 'warn' }]
  }
  const hasFull = pick(v, 'bpd', 'hc', 'ac', 'fl').length === 4
  const bpd = num(v.bpd)
  const hc = num(v.hc)
  let logW: number
  if (hasFull) {
    logW =
      1.3596 +
      0.00061 * bpd * hc +
      0.0424 * ac +
      0.174 * fl +
      0.00061 * bpd * ac -
      0.00386 * ac * fl
  } else {
    logW = 1.304 + 0.05281 * ac + 0.1938 * fl - 0.004 * ac * fl
  }
  const weightKg = Math.pow(10, logW)
  const weightG = weightKg * 1000
  const flag = weightG <= 0 ? 'warn' : rangeFlag(weightG, 2500, 4000)
  return [
    {
      label: hasFull ? '胎儿体重 EFW (4参数)' : '胎儿体重 EFW (腹围+股骨长)',
      value: fmt(weightG, 0),
      unit: 'g',
      ref: '正常足月约 2500–4000 g',
      flag: flag as any,
    },
  ]
}

const OB_GROWTH_CONFIG: SubCalcConfig = {
  categoryKey: 'obstetrics',
  subCategoryKey: 'ob_growth',
  name: '胎儿生长及胎儿体重估算',
  desc: '根据超声测量参数估算胎儿体重，支持多种生长曲线标准',
  modes: [
    {
      key: 'fetal_weight',
      name: '胎儿体重估算',
      desc: '根据双顶径（BPD）/ 头围（HC）/ 腹围（AC）/ 股骨长（FL）估测胎儿体重',
      params: [
        { key: 'ga', label: '孕周（GA）', unit: '周', placeholder: '如 38', step: '1', min: '0' },
        { key: 'bpd', label: '双顶径（BPD）', unit: 'cm', placeholder: '如 9.2', step: '0.1', min: '0' },
        { key: 'hc', label: '头围（HC）', unit: 'cm', placeholder: '如 33.0', step: '0.1', min: '0' },
        { key: 'ac', label: '腹围（AC）（必填）', unit: 'cm', placeholder: '如 33.5', step: '0.1', min: '0', required: true },
        { key: 'fl', label: '股骨长（FL）（必填）', unit: 'cm', placeholder: '如 7.0', step: '0.1', min: '0', required: true },
      ],
      calc: calcFetalWeight,
      formula: 'Hadlock 公式（1985）：\n全参数(4参数)：Log₁₀EFW = 1.3596 + 0.00061·BPD·HC + 0.0424·AC + 0.174·FL + 0.00061·BPD·AC − 0.00386·AC·FL\n仅腹围+股骨长：Log₁₀EFW = 1.304 + 0.05281·AC + 0.1938·FL − 0.004·AC·FL\n结果单位：kg',
      notice: '腹围（AC）和股骨长（FL）为必填项；如填写双顶径（BPD）和头围（HC），将使用4参数公式计算更精确结果。',
    },
  ],
}

// 所有子分类配置（后续可扩展）
export const SUBCALC_CONFIGS: Record<string, SubCalcConfig> = {
  ob_ga: OB_GA_CONFIG,
  ob_growth: OB_GROWTH_CONFIG,
}

// 获取子分类配置
export function getSubCalcConfig(_categoryKey: string, subCategoryKey: string): SubCalcConfig | null {
  return SUBCALC_CONFIGS[subCategoryKey] || null
}
