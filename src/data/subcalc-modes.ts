/**
 * 子分类计算模式数据
 * 每个子分类可以有多个计算模式，通过 Tabs 切换
 */

import type { CalcParam, CalcFn } from './calculators'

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
    { label: '孕天数', value: String(Math.round(gaDays)), unit: '天' },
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
      formula: 'Naegele 公式：预产期（EDD）= 末次月经（LMP）+ 280 天',
      notice: '适用于月经规律（28天周期）的孕妇',
    },
    {
      key: 'crl',
      name: '头臀长（CRL）',
      desc: '根据早孕期头臀长推算孕周',
      params: [
        { key: 'crl', label: '头臀长（CRL）', unit: 'mm', required: true },
        { key: 'examDate', label: '检查日期（可选）', unit: '', type: 'date', required: false },
      ],
      calc: crlToGa,
      formula: 'Hadlock 公式：孕周（GA，天）= 8.052 × √头臀长（CRL）+ 23.73',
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
        { key: 'days', label: '孕天（天）', unit: '', required: false },
      ],
      calc: gaToDate,
      formula: '末次月经（LMP）= 检查日 - 孕天数；预产期（EDD）= LMP + 280 天',
    },
    {
      key: 'edd_to_lmp',
      name: '预产期反推',
      desc: '根据预产期反推末次月经',
      params: [
        { key: 'eddDate', label: '预产期', unit: '', type: 'date', required: true },
      ],
      calc: eddToLmp,
      formula: '末次月经（LMP）= 预产期（EDD）- 280 天',
    },
  ],
}

// 所有子分类配置（后续可扩展）
export const SUBCALC_CONFIGS: Record<string, SubCalcConfig> = {
  ob_ga: OB_GA_CONFIG,
}

// 获取子分类配置
export function getSubCalcConfig(_categoryKey: string, subCategoryKey: string): SubCalcConfig | null {
  return SUBCALC_CONFIGS[subCategoryKey] || null
}
