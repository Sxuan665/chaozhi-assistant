import Taro from '@tarojs/taro'

import {
  efwBasisLabel,
  estimateFetalWeightCm,
  resolveEfwBasisCm,
} from '@/data/growth-curves'

/**
 * ============================================================================
 * 超智助手 · 医算公式库（数据驱动的计算配置）
 * 全部采用业界公认的临床超声计算公式，本地即时运算，无网络依赖。
 * 新增公式只需在此数据文件中增加一条配置即可，无需改动计算器页面。
 * ============================================================================
 */

// 参数定义：一个输入项
export interface CalcParam {
  key: string
  label: string
  unit: string
  placeholder?: string
  type?: 'number' | 'date'
  step?: string
  min?: string
  max?: string
  required?: boolean
  desc?: string
}

// 结果项：一个输出值
export interface CalcResult {
  label: string
  value: string
  unit: string
  ref?: string // 参考值区间说明
  flag?: 'normal' | 'warn' | 'danger' // 结果语义色：normal 青 / warn 琥珀 / danger 红
}

// 计算函数：入参为 Record<key, number/string>，返回结果数组
export type CalcFn = (v: Record<string, any>) => CalcResult[]

// 单个计算器描述
export interface CalculatorDef {
  id: string
  category: string // 对应分类 key
  subCategory?: string // 可选子分类 key
  name: string
  desc: string
  params: CalcParam[]
  calc: CalcFn
  formula?: string // 公式说明文案
  notice?: string // 注意事项
}

// 子分类
export interface CalcSubCategory {
  key: string
  name: string
  icon?: string
  desc?: string
}

// 分类
export type CalcCategoryKey = 'obstetrics' | 'cardiac' | 'vascular' | 'smallparts' | 'abdomen' | 'other'

export interface CalcCategory {
  key: CalcCategoryKey
  name: string
  icon: string
  desc: string
  subCategories?: CalcSubCategory[]
}

export const CALC_CATEGORIES: CalcCategory[] = [
  {
    key: 'obstetrics',
    name: '产科胎儿',
    icon: 'Baby',
    desc: '胎儿体重、孕周、羊水等产科超声常用评估',
    subCategories: [
      { key: 'ob_ga', name: '预产期及孕周估算', desc: '末次月经、CRL 等孕周评估' },
      { key: 'ob_growth', name: '胎儿生长及胎儿体重估算', desc: 'Hadlock 等体重估算公式' },
      { key: 'ob_twin', name: '双胎生长曲线', desc: '双胎妊娠生长评估' },
      { key: 'ob_doppler', name: '胎儿多普勒血流', desc: '脐动脉、MCA 等血流参数' },
      { key: 'ob_nt', name: '颈项透明层（NT）', desc: 'NT 测量与风险评估' },
      { key: 'ob_utapi', name: '孕妇子宫动脉搏动指数（Uta-PI）', desc: '子宫动脉血流评估' },
      { key: 'ob_bone', name: '胎儿骨骼发育', desc: '股骨长、肱骨长等骨骼评估' },
      { key: 'ob_amniotic', name: '羊水评估', desc: '羊水指数、最大深度等' },
    ],
  },
  { key: 'cardiac', name: '心脏', icon: 'Activity', desc: '左室射血分数、心排量等心脏超声参数' },
  { key: 'vascular', name: '血管血流', icon: 'Waves', desc: '阻力指数、搏动指数、S/D 比值等血流动力学' },
  { key: 'smallparts', name: '小器官', icon: 'Syringe', desc: '甲状腺、肾脏等器官体积估算' },
  { key: 'abdomen', name: '腹部', icon: 'Stethoscope', desc: '常用腹部分析辅助计算' },
  { key: 'other', name: '其他综合', icon: 'Calculator', desc: '体表面积、BMI 等通用医学计算' },
]

// ---------- 工具函数 ----------
export const num = (v: any): number => {
  const n = parseFloat(v)
  return Number.isNaN(n) ? NaN : n
}
export const fmt = (n: number, digits = 1): string => {
  if (!Number.isFinite(n)) return '—'
  return n.toFixed(digits)
}
export const pick = (v: Record<string, any>, ...keys: string[]) =>
  keys.filter((k) => k in v && v[k] !== '' && num(v[k]) === num(v[k]))

/** 参考值判断辅助 */
export const rangeFlag = (val: number, low: number, high: number): 'normal' | 'danger' =>
  val < low || val > high ? 'danger' : 'normal'

// 末次月经解析（兼容 iOS 的日期解析问题，手动拼）
function parseLMP(y: number, m: number, d: number): Date {
  return new Date(y, m - 1, d)
}
function pad(n: number): string {
  return String(n).padStart(2, '0')
}

// ============================================================================
// 公式库
// ============================================================================
export const CALCULATORS: CalculatorDef[] = [
  // ---------------------------------------------------------------- 产科胎儿
  {
    id: 'fetal-weight',
    category: 'obstetrics',
    subCategory: 'ob_growth',
    name: '胎儿体重估算 (Hadlock)',
    desc: '根据双顶径（BPD）/ 头围（HC）/ 腹围（AC）/ 股骨长（FL）估测胎儿体重，产科常规评估胎儿生长。',
    params: [
      { key: 'bpd', label: '双顶径（BPD）', unit: 'cm', placeholder: '如 9.2', step: '0.1', min: '0' },
      { key: 'hc', label: '头围（HC）', unit: 'cm', placeholder: '如 33.0', step: '0.1', min: '0' },
      { key: 'ac', label: '腹围（AC）（必填）', unit: 'cm', placeholder: '如 33.5', step: '0.1', min: '0', required: true },
      { key: 'fl', label: '股骨长（FL）（必填）', unit: 'cm', placeholder: '如 7.0', step: '0.1', min: '0', required: true },
    ],
    formula:
      'Hadlock 回归方程（1985，输入单位 cm）：\n' +
      '四参数：Log₁₀EFW = 1.3596 − 0.00386·AC·FL + 0.0064·HC + 0.00061·BPD·AC + 0.0424·AC + 0.174·FL\n' +
      'BPD+AC+FL：Log₁₀EFW = 1.335 − 0.0034·AC·FL + 0.0316·BPD + 0.0457·AC + 0.1623·FL\n' +
      'HC+AC+FL：Log₁₀EFW = 1.325 − 0.00326·AC·FL + 0.0107·HC + 0.0438·AC + 0.158·FL\n' +
      'AC+FL：Log₁₀EFW = 1.304 + 0.05281·AC + 0.1938·FL − 0.004·AC·FL\n' +
      '结果单位：g（Hadlock 方程输出即为克，无需换算）',
    notice:
      '按可获得的测量项自动选方程：四参数（BPD+HC+AC+FL）> BPD+AC+FL > HC+AC+FL > AC+FL；' +
      '原始文献平均误差约 7–8%。',
    calc: (v) => {
      const input = { bpd: num(v.bpd), hc: num(v.hc), ac: num(v.ac), fl: num(v.fl) }
      const basis = resolveEfwBasisCm(input)
      if (!basis) {
        return [{ label: '计算', value: '请填写腹围与股骨长', unit: '', flag: 'warn' }]
      }
      const weightG = estimateFetalWeightCm(input, basis) || 0
      const flag = weightG <= 0 ? 'warn' : rangeFlag(weightG, 2500, 4000)
      return [
        {
          label: `胎儿体重 EFW（${efwBasisLabel(basis)}）`,
          value: fmt(weightG, 0),
          unit: 'g',
          ref: '正常足月约 2500–4000 g',
          flag: flag as any,
        },
      ]
    },
  },
  {
    id: 'fetal-weight-ig21',
    category: 'obstetrics',
    subCategory: 'ob_growth',
    name: '胎儿体重估算 (IG-21st 新公式)',
    desc: 'INTERGROWTH-21st 团队 2017 年提出的新公式，仅需腹围与头围，适用于未测 BPD/FL 时。',
    params: [
      { key: 'ac', label: '腹围（AC）（必填）', unit: 'cm', placeholder: '如 33.5', step: '0.1', min: '0', required: true },
      { key: 'hc', label: '头围（HC）（必填）', unit: 'cm', placeholder: '如 33.0', step: '0.1', min: '0', required: true },
    ],
    formula:
      'Stirnemann 2017（UOG 49:478-486）：\n' +
      'ln(EFW/g) = 5.084820 − 54.06633·(AC/100)³ − 95.80076·(AC/100)³·ln(AC/100) + 3.136370·(HC/100)',
    notice:
      '该公式在 INTERGROWTH-21st 人群中建立并验证：40 周第 3/50/97 百分位约 2554 / 3338 / 4121 g。',
    calc: (v) => {
      const ac = num(v.ac)
      const hc = num(v.hc)
      if (!(ac > 0) || !(hc > 0)) {
        return [{ label: '计算', value: '请填写腹围与头围', unit: '', flag: 'warn' }]
      }
      const x = ac / 100
      const logEfw =
        5.08482 -
        54.06633 * Math.pow(x, 3) -
        95.80076 * Math.pow(x, 3) * Math.log(x) +
        3.13637 * (hc / 100)
      const weightG = Math.exp(logEfw)
      const flag = rangeFlag(weightG, 2500, 4000)
      return [
        {
          label: '胎儿体重 EFW（IG-21st 新公式）',
          value: fmt(weightG, 0),
          unit: 'g',
          ref: '正常足月约 2500–4000 g',
          flag,
        },
      ]
    },
  },
  {
    id: 'gestational-age',
    category: 'obstetrics',
    subCategory: 'ob_ga',
    name: '孕周评估 (LMP)',
    desc: '以末次月经（LMP）计算当前孕周与预产期，孕期保健与超声随访的基础。',
    params: [
      { key: 'lmpY', label: '末次月经 · 年', unit: '年', placeholder: '如 2024', type: 'number', min: '2000', max: '2100', required: true },
      { key: 'lmpM', label: '末次月经 · 月', unit: '月', placeholder: '如 6', type: 'number', min: '1', max: '12', required: true },
      { key: 'lmpD', label: '末次月经 · 日', unit: '日', placeholder: '如 15', type: 'number', min: '1', max: '31', required: true },
    ],
    formula: '孕周 = 自 LMP 至今日的停经天数 ÷ 7\nEDD = LMP + 280 天',
    notice: '适用于规律月经周期者；孕早期仍以超声 CRL 校正孕周更准确。',
    calc: (v) => {
      const y = num(v.lmpY)
      const m = num(v.lmpM)
      const d = num(v.lmpD)
      // 校验输入
      const dayOfMonth = new Date(y, m, 0).getDate()
      if (!(y >= 2000 && y <= 2100) || m < 1 || m > 12 || d < 1 || d > dayOfMonth) {
        return [{ label: '计算', value: '请填写有效日期', unit: '', flag: 'warn' }]
      }
      const lmp = parseLMP(y, m, d)
      const today = new Date()
      if (lmp.getTime() > today.getTime()) {
        return [{ label: '计算', value: '末次月经不能晚于今天', unit: '', flag: 'warn' }]
      }
      const days = Math.floor((today.getTime() - lmp.getTime()) / 86400000)
      const weeks = Math.floor(days / 7)
      const extra = days % 7
      const edd = new Date(lmp.getTime() + 280 * 86400000)
      let flag: 'normal' | 'warn' = 'normal'
      if (days > 294 || days < 0) flag = 'warn'
      return [
        { label: '当前孕周', value: `${weeks} 周 + ${extra} 天`, unit: '', ref: '孕期 0–42 周', flag },
        { label: '停经天数', value: fmt(days, 0), unit: '天' },
        { label: '预产期（EDD）', value: `${edd.getFullYear()}-${pad(edd.getMonth() + 1)}-${pad(edd.getDate())}`, unit: '', ref: 'LMP + 280 天' },
      ]
    },
  },
  {
    id: 'amniotic-fluid',
    category: 'obstetrics',
    subCategory: 'ob_amniotic',
    name: '羊水指数（AFI）',
    desc: '四象限深度之和，评估羊水过多 / 过少，孕期超声常规。',
    params: [
      { key: 'q1', label: '右上象限深度', unit: 'cm', placeholder: '如 4.0', step: '0.1', min: '0', required: true },
      { key: 'q2', label: '左上象限深度', unit: 'cm', placeholder: '如 3.5', step: '0.1', min: '0', required: true },
      { key: 'q3', label: '右下象限深度', unit: 'cm', placeholder: '如 3.0', step: '0.1', min: '0', required: true },
      { key: 'q4', label: '左下象限深度', unit: 'cm', placeholder: '如 4.5', step: '0.1', min: '0', required: true },
    ],
    formula: '羊水指数（AFI）= Q1 + Q2 + Q3 + Q4（四象限最大羊水深度之和）',
    notice:
      'AFI 随孕周变化明显，5–24 cm 仅为成人常用粗略参考区间；判断羊水过少/过多应结合孕周参考表。',
    calc: (v) => {
      const values = ['q1', 'q2', 'q3', 'q4'].map((k) => num(v[k]))
      if (values.some((x) => !(x >= 0))) {
        return [{ label: '计算', value: '请填写四个象限深度', unit: '', flag: 'warn' }]
      }
      const afi = values.reduce((a, b) => a + b, 0)
      let msg = '正常'
      let flag: 'normal' | 'warn' | 'danger' = 'normal'
      if (afi < 5) {
        msg = '羊水过少'
        flag = 'danger'
      } else if (afi > 24) {
        msg = '羊水过多'
        flag = 'danger'
      } else if (afi >= 5 && afi < 8) {
        msg = '羊水偏少'
        flag = 'warn'
      }
      return [
        { label: '羊水指数 AFI', value: fmt(afi, 1), unit: 'cm', ref: '正常 5–24 cm', flag },
        { label: '判断', value: msg, unit: '', flag },
      ]
    },
  },

  // ---------------------------------------------------------------- 心脏
  {
    id: 'lvef',
    category: 'cardiac',
    name: '左室射血分数（LVEF）(Teichholz)',
    desc: '由左室舒张/收缩末期内径推算舒张末期容积（EDV）、收缩末期容积（ESV）与射血分数。',
    params: [
      { key: 'lvdd', label: '舒张末期内径（LVEDD）', unit: 'cm', placeholder: '如 5.0', step: '0.1', min: '0', required: true },
      { key: 'lvds', label: '收缩末期内径（LVESD）', unit: 'cm', placeholder: '如 3.2', step: '0.1', min: '0', required: true },
    ],
    formula: 'Teichholz 法：\nEDV = 7/(2.4+LVEDD) × LVEDD³\nESV = 7/(2.4+LVESD) × LVESD³\n每搏输出量（SV）= EDV − ESV；LVEF = SV/EDV × 100%',
    notice: '仅适用于心肌形态大致正常者；节段性室壁运动异常时建议用 Simpson 双平面法。',
    calc: (v) => {
      const lvdd = num(v.lvdd)
      const lvds = num(v.lvds)
      if (!(lvdd > 0) || !(lvds > 0)) {
        return [{ label: '计算', value: '请填写舒张与收缩末期内径', unit: '', flag: 'warn' }]
      }
      if (lvds > lvdd) {
        return [{ label: '计算', value: '收缩末期内径不应大于舒张末期内径', unit: '', flag: 'warn' }]
      }
      const edv = (7 / (2.4 + lvdd)) * lvdd * lvdd * lvdd
      const esv = (7 / (2.4 + lvds)) * lvds * lvds * lvds
      const sv = edv - esv
      const ef = edv > 0 ? (sv / edv) * 100 : 0
      let grade = '正常（≥50%）'
      let flag: 'normal' | 'warn' | 'danger' = 'normal'
      if (ef >= 40 && ef < 50) {
        grade = '轻度减低'
        flag = 'warn'
      } else if (ef >= 30 && ef < 40) {
        grade = '中度减低'
        flag = 'danger'
      } else if (ef < 30) {
        grade = '重度减低'
        flag = 'danger'
      }
      return [
        { label: '左室舒张末期容积 EDV', value: fmt(edv), unit: 'ml' },
        { label: '左室收缩末期容积 ESV', value: fmt(esv), unit: 'ml' },
        { label: '每搏输出量 SV', value: fmt(sv), unit: 'ml' },
        { label: '射血分数 LVEF', value: fmt(ef, 0), unit: '%', ref: '正常 ≥50%', flag },
        { label: '程度评估', value: grade, unit: '', flag },
      ]
    },
  },
  {
    id: 'cardiac-output',
    category: 'cardiac',
    name: '心输出量 CO',
    desc: '由每搏量(TMH法)与心率计算每分钟心排血量。',
    params: [
      { key: 'hr', label: '心率 HR', unit: '次/分', placeholder: '如 75', min: '20', max: '250', required: true },
      { key: 'lvdd', label: '舒张末期内径 LVEDD', unit: 'cm', placeholder: '如 5.0', step: '0.1', min: '0', required: true },
      { key: 'lvds', label: '收缩末期内径 LVESD', unit: 'cm', placeholder: '如 3.2', step: '0.1', min: '0', required: true },
    ],
    formula: 'SV(TMH) = 7/(2.4+LVEDD)·LVEDD³ − 7/(2.4+LVESD)·LVESD³\nCO = SV × HR',
    notice: '静息心排量参考约 4–8 L/min，受心率、体表面积与负荷状态影响。',
    calc: (v) => {
      const hr = num(v.hr)
      const lvdd = num(v.lvdd)
      const lvds = num(v.lvds)
      if (!(hr > 0) || !(lvdd > 0) || !(lvds > 0)) {
        return [{ label: '计算', value: '请完整填写参数', unit: '', flag: 'warn' }]
      }
      if (lvds > lvdd) {
        return [{ label: '计算', value: '收缩末期内径不应大于舒张末期内径', unit: '', flag: 'warn' }]
      }
      const edv = (7 / (2.4 + lvdd)) * lvdd * lvdd * lvdd
      const esv = (7 / (2.4 + lvds)) * lvds * lvds * lvds
      const sv = edv - esv
      const co = ((sv * hr) / 1000)
      return [
        { label: '每搏输出量 SV', value: fmt(sv), unit: 'ml' },
        { label: '心输出量 CO', value: fmt(co, 2), unit: 'L/min', ref: '静息约 4–8 L/min', flag: rangeFlag(co, 4, 8) as any },
      ]
    },
  },

  // ---------------------------------------------------------------- 血管血流
  {
    id: 'ri-pi-sd',
    category: 'vascular',
    name: '血流指数 RI / PI / S-D',
    desc: '由脉冲多普勒 PSV、EDV、TAMAX 计算阻力指数、搏动指数与 S/D 比值。',
    params: [
      { key: 'psv', label: '峰值流速 PSV', unit: 'cm/s', placeholder: '如 45', min: '0', required: true },
      { key: 'edv', label: '舒张末期流速 EDV', unit: 'cm/s', placeholder: '如 18', min: '0', required: true },
      { key: 'tamax', label: '平均最大流速 TAMAX', unit: 'cm/s', placeholder: '如 30', min: '0', required: true },
    ],
    formula: '阻力指数 RI = (PSV − EDV) / PSV\n搏动指数 PI = (PSV − EDV) / TAMAX\nS/D = PSV / EDV',
    notice: '参考值随检查血管与孕周不同而显著变化。示例：孕晚期脐动脉 RI 约 0.5–0.7、S/D < 3.0。',
    calc: (v) => {
      const psv = num(v.psv)
      const edv = num(v.edv)
      const tamax = num(v.tamax)
      if (!(psv > 0) || !(edv > 0) || !(tamax > 0)) {
        return [{ label: '计算', value: '请完整填写三个流速', unit: '', flag: 'warn' }]
      }
      if (edv >= psv) {
        return [{ label: '计算', value: '舒张末期流速应小于峰值流速', unit: '', flag: 'warn' }]
      }
      const ri = (psv - edv) / psv
      const pi = (psv - edv) / tamax
      const sd = psv / edv
      return [
        { label: '阻力指数 RI', value: fmt(ri, 2), unit: '', ref: '孕晚期脐动脉 ≈0.5–0.7', flag: ri > 0.75 ? ('warn' as any) : 'normal' },
        { label: '搏动指数 PI', value: fmt(pi, 2), unit: '' },
        { label: 'S/D 比值', value: fmt(sd, 2), unit: '', ref: '孕晚期脐动脉 <3.0', flag: sd >= 3 ? ('warn' as any) : 'normal' },
      ]
    },
  },

  // ---------------------------------------------------------------- 小器官
  {
    id: 'thyroid-volume',
    category: 'smallparts',
    name: '甲状腺体积',
    desc: '按椭球体积公式估算左、右叶体积与甲状腺总体积。',
    params: [
      { key: 'lL', label: '左叶长 L', unit: 'cm', placeholder: '如 4.0', step: '0.1', min: '0', required: true },
      { key: 'lW', label: '左叶宽 W', unit: 'cm', placeholder: '如 1.8', step: '0.1', min: '0', required: true },
      { key: 'lD', label: '左叶厚 D', unit: 'cm', placeholder: '如 1.5', step: '0.1', min: '0', required: true },
      { key: 'rL', label: '右叶长 L', unit: 'cm', placeholder: '如 4.2', step: '0.1', min: '0', required: true },
      { key: 'rW', label: '右叶宽 W', unit: 'cm', placeholder: '如 1.9', step: '0.1', min: '0', required: true },
      { key: 'rD', label: '右叶厚 D', unit: 'cm', placeholder: '如 1.6', step: '0.1', min: '0', required: true },
    ],
    formula: '单叶体积 = 0.479 × L × W × D（椭球近似）\n总体积 = 左叶 + 右叶',
    notice: '成人甲状腺总体积参考约 10–20 ml；超限常提示甲状腺肿大，需结合临床。',
    calc: (v) => {
      const keys = ['lL', 'lW', 'lD', 'rL', 'rW', 'rD']
      const nums = keys.map((k) => num(v[k]))
      if (nums.some((x) => !(x > 0))) {
        return [{ label: '计算', value: '请完整填写左、右叶三维径线', unit: '', flag: 'warn' }]
      }
      const [lL, lW, lD, rL, rW, rD] = nums
      const left = 0.479 * lL * lW * lD
      const right = 0.479 * rL * rW * rD
      const total = left + right
      return [
        { label: '左叶体积', value: fmt(left, 1), unit: 'ml' },
        { label: '右叶体积', value: fmt(right, 1), unit: 'ml' },
        { label: '甲状腺总体积', value: fmt(total, 1), unit: 'ml', ref: '成人约 10–20 ml', flag: rangeFlag(total, 10, 20) as any },
      ]
    },
  },
  {
    id: 'kidney-volume',
    category: 'smallparts',
    name: '肾脏体积',
    desc: '按椭球体积公式估算成人单侧肾脏体积。',
    params: [
      { key: 'len', label: '肾脏长', unit: 'cm', placeholder: '如 10.5', step: '0.1', min: '0', required: true },
      { key: 'wid', label: '肾脏宽', unit: 'cm', placeholder: '如 5.0', step: '0.1', min: '0', required: true },
      { key: 'ap', label: '肾脏厚(前后径)', unit: 'cm', placeholder: '如 4.5', step: '0.1', min: '0', required: true },
    ],
    formula: '肾脏体积 = 0.49 × L × W × AP',
    notice: '成人单侧肾脏体积参考约 110–200 ml，随体表面积与年龄变化。',
    calc: (v) => {
      const len = num(v.len)
      const wid = num(v.wid)
      const ap = num(v.ap)
      if (!(len > 0) || !(wid > 0) || !(ap > 0)) {
        return [{ label: '计算', value: '请完整填写径线', unit: '', flag: 'warn' }]
      }
      const vol = 0.49 * len * wid * ap
      return [
        { label: '肾脏体积', value: fmt(vol, 1), unit: 'ml', ref: '成人参考 110–200 ml', flag: rangeFlag(vol, 110, 200) as any },
      ]
    },
  },

  // ---------------------------------------------------------------- 其他
  {
    id: 'bsa',
    category: 'other',
    name: '体表面积 BSA (Du Bois)',
    desc: '由身高体重计算体表面积，用于心排指数等参数标准化。',
    params: [
      { key: 'h', label: '身高', unit: 'cm', placeholder: '如 170', min: '50', max: '250', required: true },
      { key: 'w', label: '体重', unit: 'kg', placeholder: '如 60', min: '2', max: '300', required: true },
    ],
    formula: 'BSA(m²) = 0.007184 × W^0.425 × H^0.725',
    calc: (v) => {
      const h = num(v.h)
      const w = num(v.w)
      if (!(h > 0) || !(w > 0)) {
        return [{ label: '计算', value: '请填写身高与体重', unit: '', flag: 'warn' }]
      }
      const bsa = 0.007184 * Math.pow(w, 0.425) * Math.pow(h, 0.725)
      return [
        { label: '体表面积 BSA', value: fmt(bsa, 2), unit: 'm²', ref: '成人约 1.5–2.0 m²' },
      ]
    },
  },
  {
    id: 'bmi',
    category: 'other',
    name: '体质指数 BMI + BSA',
    desc: 'BMI 与体表面积综合计算，辅助体型评估。',
    params: [
      { key: 'h', label: '身高', unit: 'cm', placeholder: '如 170', min: '50', max: '250', required: true },
      { key: 'w', label: '体重', unit: 'kg', placeholder: '如 60', min: '2', max: '300', required: true },
    ],
    formula: 'BMI = 体重(kg) / 身高(m)²\nBSA = 0.007184 × W^0.425 × H^0.725',
    calc: (v) => {
      const h = num(v.h)
      const w = num(v.w)
      if (!(h > 0) || !(w > 0)) {
        return [{ label: '计算', value: '请填写身高与体重', unit: '', flag: 'warn' }]
      }
      const bmi = w / Math.pow(h / 100, 2)
      const bsa = 0.007184 * Math.pow(w, 0.425) * Math.pow(h, 0.725)
      let grade = '正常'
      let flag: 'normal' | 'warn' | 'danger' = 'normal'
      if (bmi < 18.5) {
        grade = '偏瘦'
        flag = 'warn'
      } else if (bmi >= 24 && bmi < 28) {
        grade = '超重'
        flag = 'warn'
      } else if (bmi >= 28) {
        grade = '肥胖'
        flag = 'danger'
      }
      return [
        { label: 'BMI', value: fmt(bmi, 1), unit: 'kg/m²', ref: '正常 18.5–23.9', flag },
        { label: '体型判断', value: grade, unit: '', flag },
        { label: '体表面积 BSA', value: fmt(bsa, 2), unit: 'm²' },
      ]
    },
  },
]

// 按分类取计算器
export function getCalculatorsByCategory(key: CalcCategoryKey): CalculatorDef[] {
  return CALCULATORS.filter((c) => c.category === key)
}

// 按子分类取计算器
export function getCalculatorsBySubCategory(categoryKey: CalcCategoryKey, subCategoryKey: string): CalculatorDef[] {
  return CALCULATORS.filter((c) => c.category === categoryKey && c.subCategory === subCategoryKey)
}

export function getCalculator(id: string): CalculatorDef | undefined {
  return CALCULATORS.find((c) => c.id === id)
}

// 页内跳转
export function openCalculator(id: string) {
  Taro.navigateTo({ url: `/pages/calc/index?id=${id}` })
}

// 图标映射（供首页/分类页使用）
export const CATEGORY_ICONS: Record<CalcCategoryKey, string> = {
  obstetrics: 'Baby',
  cardiac: 'Activity',
  vascular: 'Waves',
  smallparts: 'Syringe',
  abdomen: 'Stethoscope',
  other: 'Calculator',
}