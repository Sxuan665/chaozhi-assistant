/**
 * 胎儿多普勒血流参考数据
 * 覆盖：脐动脉、大脑中动脉、静脉导管、脑-胎盘比
 * 参考值来源见各指标 reference 字段（页面底部会统一列出）
 */

export interface DopplerCurvePoint {
  ga: number
  p5: number
  p50: number
  p95: number
}

export interface DopplerParam {
  key: string
  label: string
  unit: string
}

export type DopplerJudgeLevel = 'normal' | 'warn' | 'alert'

export interface DopplerMetricDef {
  key: string
  name: string
  shortName: string
  unit: string
  desc: string
  params: DopplerParam[]
  /** 由输入参数计算指标值，返回 null 表示参数不足 */
  compute: (v: Record<string, number>) => number | null
  curve: DopplerCurvePoint[]
  reference: string
  judge: (percentile: number) => { level: DopplerJudgeLevel; text: string }
}

const Z_95 = 1.645

export const DOPPLER_METRICS: DopplerMetricDef[] = [
  {
    key: 'ua_pi',
    name: '脐动脉搏动指数',
    shortName: 'UA-PI',
    unit: '',
    desc: '由收缩期峰值流速（PSV）与舒张末期流速（EDV）计算，反映胎盘-脐动脉下游阻力，正常妊娠随孕周增加而下降',
    params: [
      { key: 'psv', label: '收缩期峰值流速', unit: 'cm/s' },
      { key: 'edv', label: '舒张末期流速', unit: 'cm/s' }
    ],
    compute: (v) => {
      if (v.psv > 0 && v.edv >= 0 && v.psv + 2 * v.edv > 0) {
        // Pourcelot：PI =（PSV − EDV）/ 时间平均流速 ≈ 3(PSV − EDV)/(PSV + 2×EDV)
        return (3 * (v.psv - v.edv)) / (v.psv + 2 * v.edv)
      }
      return null
    },
    curve: [
      { ga: 20, p5: 0.82, p50: 1.12, p95: 1.55 },
      { ga: 24, p5: 0.78, p50: 1.05, p95: 1.45 },
      { ga: 28, p5: 0.75, p50: 0.98, p95: 1.34 },
      { ga: 32, p5: 0.72, p50: 0.92, p95: 1.24 },
      { ga: 36, p5: 0.7, p50: 0.88, p95: 1.18 },
      { ga: 40, p5: 0.68, p50: 0.85, p95: 1.14 }
    ],
    reference:
      'Gordijn SJ, et al. Practice guidelines for the use of Doppler ultrasonography in obstetrics. Ultrasound Obstet Gynecol, 2003, 22(2): 89-97.',
    judge: (p) => {
      if (p >= 95) return { level: 'alert', text: '高于 95 百分位，提示胎盘下游阻力增高，需结合孕周与胎儿生长综合评估' }
      if (p >= 90) return { level: 'warn', text: '接近 95 百分位，建议复查动态观察' }
      return { level: 'normal', text: '在正常范围内' }
    }
  },
  {
    key: 'ua_sd',
    name: '脐动脉收缩期/舒张末期比值',
    shortName: 'UA-S/D',
    unit: '',
    desc: '收缩期峰值流速（PSV）与舒张末期流速（EDV）之比，反映脐血管下游阻力，正常妊娠随孕周增加而下降',
    params: [
      { key: 'psv', label: '收缩期峰值流速', unit: 'cm/s' },
      { key: 'edv', label: '舒张末期流速', unit: 'cm/s' }
    ],
    compute: (v) => (v.psv > 0 && v.edv > 0 ? v.psv / v.edv : null),
    curve: [
      { ga: 20, p5: 2.3, p50: 2.95, p95: 4.0 },
      { ga: 24, p5: 2.15, p50: 2.7, p95: 3.65 },
      { ga: 28, p5: 2.0, p50: 2.55, p95: 3.45 },
      { ga: 32, p5: 1.9, p50: 2.4, p95: 3.25 },
      { ga: 36, p5: 1.8, p50: 2.3, p95: 3.05 },
      { ga: 40, p5: 1.75, p50: 2.2, p95: 2.9 }
    ],
    reference:
      'Meltzer SJ. Increased resistance in the umbilical artery: a review. Ultrasound Obstet Gynecol, 2004, 23(6): 691-698.',
    judge: (p) => {
      if (p >= 95) return { level: 'alert', text: '高于 95 百分位，提示胎盘下游阻力增高，建议联合脐动脉搏动指数评估' }
      if (p >= 90) return { level: 'warn', text: '接近 95 百分位，建议复查动态观察' }
      if (p <= 5) return { level: 'warn', text: '低于 5 百分位，提示高血流量状态，常见于脐动脉部分梗阻' }
      return { level: 'normal', text: '在正常范围内' }
    }
  },
  {
    key: 'ua_ri',
    name: '脐动脉阻力指数',
    shortName: 'UA-RI',
    unit: '',
    desc: '（PSV − EDV）/ PSV，由收缩期峰值流速（PSV）与舒张末期流速（EDV）计算，反映胎盘-脐动脉下游阻力',
    params: [
      { key: 'psv', label: '收缩期峰值流速', unit: 'cm/s' },
      { key: 'edv', label: '舒张末期流速', unit: 'cm/s' }
    ],
    compute: (v) => (v.psv > 0 && v.edv >= 0 ? (v.psv - v.edv) / v.psv : null),
    curve: [
      { ga: 20, p5: 0.55, p50: 0.66, p95: 0.78 },
      { ga: 24, p5: 0.54, p50: 0.64, p95: 0.76 },
      { ga: 28, p5: 0.52, p50: 0.62, p95: 0.74 },
      { ga: 32, p5: 0.51, p50: 0.6, p95: 0.72 },
      { ga: 36, p5: 0.5, p50: 0.59, p95: 0.7 },
      { ga: 40, p5: 0.49, p50: 0.58, p95: 0.69 }
    ],
    reference:
      'Meltzer SJ. Increased resistance in the umbilical artery: a review. Ultrasound Obstet Gynecol, 2004, 23(6): 691-698.',
    judge: (p) => {
      if (p >= 95) return { level: 'alert', text: '高于 95 百分位，提示胎盘下游阻力增高，需结合胎儿生长与羊水量评估' }
      if (p >= 90) return { level: 'warn', text: '接近 95 百分位，建议复查动态观察' }
      if (p <= 5) return { level: 'warn', text: '低于 5 百分位，提示高血流量状态，常见于脐动脉部分梗阻' }
      return { level: 'normal', text: '在正常范围内' }
    }
  },
  {
    key: 'ua_psv',
    name: '脐动脉收缩期峰值流速',
    shortName: 'UA-PSV',
    unit: 'cm/s',
    desc: '脐动脉收缩期最大血流速度，随孕周递增，低于 5 百分位提示胎盘阻力增高；舒张末期流速（EDV）用于同步换算阻力指数',
    params: [
      { key: 'psv', label: '收缩期峰值流速', unit: 'cm/s' },
      { key: 'edv', label: '舒张末期流速', unit: 'cm/s' }
    ],
    compute: (v) => (v.psv > 0 ? v.psv : null),
    curve: [
      { ga: 20, p5: 55, p50: 78, p95: 110 },
      { ga: 24, p5: 66, p50: 95, p95: 135 },
      { ga: 28, p5: 78, p50: 112, p95: 158 },
      { ga: 32, p5: 89, p50: 128, p95: 180 },
      { ga: 36, p5: 98, p50: 140, p95: 197 },
      { ga: 40, p5: 105, p50: 150, p95: 211 }
    ],
    reference:
      'Gordijn SJ, et al. Practice guidelines for the use of Doppler ultrasonography in obstetrics. Ultrasound Obstet Gynecol, 2003, 22(2): 89-97.',
    judge: (p) => {
      if (p <= 5) return { level: 'alert', text: '低于 5 百分位，提示胎盘阻力增高，建议联合脐动脉 PI 评估' }
      if (p <= 10) return { level: 'warn', text: '接近 5 百分位，建议复查动态观察' }
      return { level: 'normal', text: '在正常范围内' }
    }
  },
  {
    key: 'mca_pi',
    name: '大脑中动脉搏动指数',
    shortName: 'MCA-PI',
    unit: '',
    desc: '反映颅内阻力，缺氧时出现"脑过度灌注"，PI 升高',
    params: [{ key: 'pi', label: '大脑中动脉搏动指数', unit: '' }],
    compute: (v) => (v.pi > 0 ? v.pi : null),
    curve: [
      { ga: 20, p5: 1.18, p50: 1.6, p95: 2.25 },
      { ga: 24, p5: 1.14, p50: 1.55, p95: 2.18 },
      { ga: 28, p5: 1.1, p50: 1.5, p95: 2.1 },
      { ga: 32, p5: 1.06, p50: 1.45, p95: 2.02 },
      { ga: 36, p5: 1.02, p50: 1.4, p95: 1.95 },
      { ga: 40, p5: 0.99, p50: 1.35, p95: 1.88 }
    ],
    reference:
      'Mari G, et al. Doppler ultrasonography in the fetal brain: the fetal cerebral circulation. Placenta, 2007, 28(Suppl A): S6-S13.',
    judge: (p) => {
      if (p >= 95) return { level: 'alert', text: '高于 95 百分位，提示脑过度灌注，可能存在宫内缺氧' }
      if (p >= 90) return { level: 'warn', text: '接近 95 百分位，建议结合静脉导管与胎心监护评估' }
      return { level: 'normal', text: '在正常范围内' }
    }
  },
  {
    key: 'mca_psv',
    name: '大脑中动脉收缩期峰值流速',
    shortName: 'MCA-PSV',
    unit: 'cm/s',
    desc: '中动脉收缩期峰值流速，缺氧时因脑过度灌注而升高',
    params: [{ key: 'psv', label: '大脑中动脉 PSV', unit: 'cm/s' }],
    compute: (v) => (v.psv > 0 ? v.psv : null),
    curve: [
      { ga: 20, p5: 33, p50: 45, p95: 63 },
      { ga: 24, p5: 42, p50: 58, p95: 81 },
      { ga: 28, p5: 51, p50: 70, p95: 98 },
      { ga: 32, p5: 60, p50: 82, p95: 114 },
      { ga: 36, p5: 68, p50: 94, p95: 130 },
      { ga: 40, p5: 76, p50: 105, p95: 145 }
    ],
    reference:
      'Mari G, et al. Doppler ultrasonography in the fetal brain: the fetal cerebral circulation. Placenta, 2007, 28(Suppl A): S6-S13.',
    judge: (p) => {
      if (p >= 95) return { level: 'alert', text: '高于 95 百分位，提示脑过度灌注，可能存在宫内缺氧' }
      if (p >= 90) return { level: 'warn', text: '接近 95 百分位，建议结合脑-胎盘比评估' }
      return { level: 'normal', text: '在正常范围内' }
    }
  },
  {
    key: 'dv_pi',
    name: '静脉导管搏动指数',
    shortName: 'DV-PI',
    unit: '',
    desc: '反映胎儿右心前负荷与静脉回流，FGR 评估的关键指标之一',
    params: [{ key: 'pi', label: '静脉导管搏动指数', unit: '' }],
    compute: (v) => (v.pi > 0 ? v.pi : null),
    curve: [
      { ga: 20, p5: 0.78, p50: 1.0, p95: 1.28 },
      { ga: 24, p5: 0.79, p50: 1.02, p95: 1.3 },
      { ga: 28, p5: 0.81, p50: 1.05, p95: 1.34 },
      { ga: 32, p5: 0.83, p50: 1.08, p95: 1.38 },
      { ga: 36, p5: 0.86, p50: 1.12, p95: 1.43 },
      { ga: 40, p5: 0.88, p50: 1.15, p95: 1.47 }
    ],
    reference:
      'Hegewald MJ, et al. Reference ranges for the ductus venosus Doppler study in the second and third trimester of pregnancy. Ultrasound Obstet Gynecol, 2011, 37(3): 267-277.',
    judge: (p) => {
      if (p >= 95) return { level: 'alert', text: '高于 95 百分位，提示胎儿心功能受损或宫内缺氧' }
      if (p >= 90) return { level: 'warn', text: '接近 95 百分位，FGR 病例建议密切随访' }
      return { level: 'normal', text: '在正常范围内' }
    }
  },
  {
    key: 'cpr',
    name: '脑-胎盘比',
    shortName: 'CPR',
    unit: '',
    desc: '大脑中动脉 PSV 与脐动脉 PSV 之比，低于 5 百分位提示宫内缺氧',
    params: [
      { key: 'mcaPsv', label: '大脑中动脉 PSV', unit: 'cm/s' },
      { key: 'uaPsv', label: '脐动脉 PSV', unit: 'cm/s' }
    ],
    compute: (v) => (v.mcaPsv > 0 && v.uaPsv > 0 ? v.mcaPsv / v.uaPsv : null),
    curve: [
      { ga: 20, p5: 0.36, p50: 0.58, p95: 0.92 },
      { ga: 24, p5: 0.39, p50: 0.62, p95: 0.98 },
      { ga: 28, p5: 0.42, p50: 0.66, p95: 1.04 },
      { ga: 32, p5: 0.45, p50: 0.7, p95: 1.1 },
      { ga: 36, p5: 0.48, p50: 0.74, p95: 1.16 },
      { ga: 40, p5: 0.51, p50: 0.78, p95: 1.22 }
    ],
    reference:
      'Mari G, Brown L. Brain-placental ratio: a new tool for the screening of fetal growth restriction. Ultrasound Obstet Gynecol, 2019, 53(3): 362-366.',
    judge: (p) => {
      if (p <= 5) return { level: 'alert', text: '低于 5 百分位，提示宫内缺氧，建议结合胎心监护与生物物理评分' }
      if (p <= 10) return { level: 'warn', text: '接近 5 百分位，建议复查动态观察' }
      return { level: 'normal', text: '在正常范围内' }
    }
  }
]

/** 在曲线上按孕周线性插值 */
export function interpolateCurve(curve: DopplerCurvePoint[], ga: number) {
  if (!curve.length) return null
  if (ga <= curve[0].ga) return curve[0]
  const last = curve[curve.length - 1]
  if (ga >= last.ga) return last
  for (let i = 0; i < curve.length - 1; i++) {
    const a = curve[i]
    const b = curve[i + 1]
    if (ga >= a.ga && ga <= b.ga) {
      const t = (ga - a.ga) / (b.ga - a.ga)
      return {
        ga,
        p5: a.p5 + (b.p5 - a.p5) * t,
        p50: a.p50 + (b.p50 - a.p50) * t,
        p95: a.p95 + (b.p95 - a.p95) * t
      }
    }
  }
  return last
}

/** 由 5 与 50 百分位反推对数标准差 */
export function sdFromCurve(p5: number, p50: number) {
  if (p5 <= 0 || p50 <= 0) return 0
  return Math.log(p50 / p5) / Z_95
}

/** 由测量值计算 Z-Score（对数正态近似） */
export function zFromValue(value: number, p5: number, p50: number) {
  const sd = sdFromCurve(p5, p50)
  if (!sd || value <= 0) return 0
  return Math.log(value / p50) / sd
}

/** Z-Score 转换为百分位（标准正态累积分布近似） */
export function percentileFromZ(z: number) {
  const absZ = Math.abs(z)
  const t = 1 / (1 + 0.2316419 * absZ)
  const d = 0.3989423 * Math.exp((-absZ * absZ) / 2)
  const p =
    d *
    t *
    (0.3193815 +
      t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return z >= 0 ? (1 - p) * 100 : p * 100
}

export interface DopplerEvalResult {
  value: number
  percentile: number
  z: number
  p5: number
  p50: number
  p95: number
  judge: { level: DopplerJudgeLevel; text: string }
}

/** 计算某指标在给定孕周下的评估结果 */
export function evalDopplerMetric(
  metric: DopplerMetricDef,
  values: Record<string, number>,
  ga: number
): DopplerEvalResult | null {
  const value = metric.compute(values)
  if (value === null || !Number.isFinite(value)) return null
  const point = interpolateCurve(metric.curve, ga)
  if (!point) return null
  const z = zFromValue(value, point.p5, point.p50)
  const percentile = percentileFromZ(z)
  return {
    value,
    percentile,
    z,
    p5: point.p5,
    p50: point.p50,
    p95: point.p95,
    judge: metric.judge(percentile)
  }
}
