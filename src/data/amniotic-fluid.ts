/**
 * 羊水评估数据层
 *
 * 全部数值来源（参与本页所有计算与判读）：
 *   Owen J, Albert PS, Buck Louis GM, Fuchs KM, Grobman WA, Kim S, D'Alton ME, Wapner R, Wing DA, Grantz KL.
 *   A contemporary amniotic fluid volume chart for the United States: The NICHD Fetal Growth Studies-Singletons.
 *   Am J Obstet Gynecol. 2019;221(1):67.e1-67.e12.
 *   表 1 = 羊水指数（AFI, cm）孕周百分位；表 2 = 最大垂直羊水池（SDP / DVP, cm）孕周百分位
 *   孕周范围 15 ~ 40 周，百分位档位为 3 / 5 / 10 / 50 / 90 / 95 / 97
 *
 * 判读切点：AFI ≤ 5 cm 为羊水过少、AFI ≥ 25 cm 为羊水过多（Owen 2019 中说明的常用切点）；
 * DVP < 2 cm 为羊水过少、DVP > 8 cm 为羊水过多。
 */

export type AmnioticMetricKey = 'dvp' | 'afi'

export interface AmnioticMetric {
  key: AmnioticMetricKey
  /** 全称 */
  name: string
  /** 缩写 */
  abbr: string
  unit: string
  /** 表格标题 */
  tableTitle: string
}

export const AMNIOTIC_METRICS: Record<AmnioticMetricKey, AmnioticMetric> = {
  dvp: {
    key: 'dvp',
    name: '最大羊水深度',
    abbr: 'DVP',
    unit: 'cm',
    tableTitle: '最大羊水深度',
  },
  afi: {
    key: 'afi',
    name: '羊水指数',
    abbr: 'AFI',
    unit: 'cm',
    tableTitle: '羊水指数',
  },
}

export interface AmnioticPercentileLevel {
  key: string
  label: string
  percentile: number
  color: string
}

/** 7 档百分位（顺序与原文表格一致） */
export const AMNIOTIC_PERCENTILE_LEVELS: AmnioticPercentileLevel[] = [
  { key: 'p3', label: '3th', percentile: 3, color: '#e11d48' },
  { key: 'p5', label: '5th', percentile: 5, color: '#1e40af' },
  { key: 'p10', label: '10th', percentile: 10, color: '#2563eb' },
  { key: 'p50', label: '50th', percentile: 50, color: '#16a34a' },
  { key: 'p90', label: '90th', percentile: 90, color: '#ea580c' },
  { key: 'p95', label: '95th', percentile: 95, color: '#7c2d12' },
  { key: 'p97', label: '97th', percentile: 97, color: '#dc2626' },
]

export const AMNIOTIC_GA_MIN = 15
export const AMNIOTIC_GA_MAX = 40

/** 羊水指数（AFI, cm）：键为孕周，值为 3/5/10/50/90/95/97 百分位 */
const AFI_TABLE: Record<number, number[]> = {
  15: [6.9, 7.3, 7.9, 10.4, 13.8, 14.9, 15.7],
  16: [7.3, 7.7, 8.3, 10.9, 14.4, 15.6, 16.4],
  17: [7.6, 8.0, 8.7, 11.4, 15.1, 16.3, 17.1],
  18: [8.0, 8.4, 9.1, 12.0, 15.8, 17.0, 17.9],
  19: [8.4, 8.8, 9.5, 12.6, 16.5, 17.8, 18.8],
  20: [8.8, 9.2, 10.0, 13.1, 17.2, 18.6, 19.6],
  21: [9.2, 9.6, 10.4, 13.7, 17.9, 19.4, 20.4],
  22: [9.5, 10.0, 10.8, 14.2, 18.6, 20.1, 21.1],
  23: [9.8, 10.3, 11.1, 14.6, 19.1, 20.7, 21.7],
  24: [10.0, 10.5, 11.3, 14.9, 19.6, 21.1, 22.2],
  25: [10.1, 10.6, 11.5, 15.1, 19.8, 21.4, 22.5],
  26: [10.1, 10.6, 11.5, 15.2, 20.0, 21.6, 22.7],
  27: [10.1, 10.6, 11.4, 15.1, 20.0, 21.6, 22.7],
  28: [9.9, 10.5, 11.3, 15.0, 19.9, 21.5, 22.7],
  29: [9.7, 10.3, 11.1, 14.8, 19.8, 21.4, 22.6],
  30: [9.5, 10.1, 10.9, 14.7, 19.7, 21.4, 22.6],
  31: [9.3, 9.9, 10.7, 14.5, 19.6, 21.4, 22.6],
  32: [9.1, 9.7, 10.5, 14.4, 19.7, 21.5, 22.8],
  33: [8.9, 9.4, 10.3, 14.3, 19.8, 21.7, 23.0],
  34: [8.6, 9.2, 10.1, 14.2, 19.9, 21.9, 23.3],
  35: [8.4, 8.9, 9.9, 14.1, 20.1, 22.2, 23.7],
  36: [8.0, 8.6, 9.6, 13.9, 20.3, 22.6, 24.2],
  37: [7.7, 8.2, 9.2, 13.7, 20.4, 22.8, 24.6],
  38: [7.2, 7.8, 8.7, 13.3, 20.4, 22.9, 24.8],
  39: [6.6, 7.2, 8.1, 12.7, 20.0, 22.7, 24.7],
  40: [5.9, 6.4, 7.4, 11.9, 19.3, 22.1, 24.1],
}

/** 最大垂直羊水池（SDP / DVP, cm）：键为孕周，值为 3/5/10/50/90/95/97 百分位 */
const DVP_TABLE: Record<number, number[]> = {
  15: [2.2, 2.3, 2.5, 3.4, 4.5, 4.9, 5.1],
  16: [2.3, 2.4, 2.6, 3.5, 4.7, 5.1, 5.3],
  17: [2.4, 2.5, 2.8, 3.7, 4.9, 5.3, 5.6],
  18: [2.5, 2.7, 2.9, 3.8, 5.1, 5.5, 5.8],
  19: [2.6, 2.8, 3.0, 4.0, 5.3, 5.7, 6.0],
  20: [2.8, 2.9, 3.1, 4.2, 5.5, 6.0, 6.3],
  21: [2.9, 3.0, 3.3, 4.3, 5.7, 6.2, 6.6],
  22: [3.0, 3.1, 3.4, 4.5, 6.0, 6.5, 6.8],
  23: [3.1, 3.2, 3.5, 4.6, 6.2, 6.7, 7.0],
  24: [3.1, 3.3, 3.6, 4.8, 6.3, 6.8, 7.2],
  25: [3.2, 3.4, 3.7, 4.8, 6.4, 7.0, 7.3],
  26: [3.2, 3.4, 3.7, 4.9, 6.5, 7.1, 7.4],
  27: [3.2, 3.4, 3.7, 4.9, 6.6, 7.1, 7.5],
  28: [3.2, 3.4, 3.7, 4.9, 6.6, 7.1, 7.5],
  29: [3.2, 3.4, 3.7, 4.9, 6.6, 7.2, 7.6],
  30: [3.2, 3.4, 3.7, 4.9, 6.6, 7.2, 7.6],
  31: [3.2, 3.3, 3.6, 4.9, 6.7, 7.3, 7.7],
  32: [3.1, 3.3, 3.6, 4.9, 6.7, 7.4, 7.8],
  33: [3.1, 3.3, 3.6, 5.0, 6.8, 7.5, 7.9],
  34: [3.1, 3.3, 3.6, 5.0, 7.0, 7.6, 8.1],
  35: [3.0, 3.2, 3.6, 5.0, 7.1, 7.8, 8.3],
  36: [3.0, 3.2, 3.5, 5.0, 7.2, 8.0, 8.5],
  37: [2.9, 3.1, 3.4, 5.0, 7.3, 8.1, 8.7],
  38: [2.8, 3.0, 3.3, 4.9, 7.3, 8.2, 8.8],
  39: [2.6, 2.8, 3.2, 4.8, 7.2, 8.1, 8.8],
  40: [2.4, 2.6, 2.9, 4.6, 7.1, 8.0, 8.7],
}

export function amnioticTable(metric: AmnioticMetricKey): Record<number, number[]> {
  return metric === 'afi' ? AFI_TABLE : DVP_TABLE
}

/** 取指定孕周、指定百分位档位的参考值（孕周可含小数，按整周线性插值） */
export function amnioticPercentileValue(
  metric: AmnioticMetricKey,
  ga: number,
  levelIndex: number
): number {
  const table = amnioticTable(metric)
  const clamped = Math.min(Math.max(ga, AMNIOTIC_GA_MIN), AMNIOTIC_GA_MAX)
  const low = Math.floor(clamped)
  const high = Math.ceil(clamped)
  const v1 = table[low][levelIndex]
  const v2 = table[high][levelIndex]
  if (low === high) return v1
  return v1 + ((v2 - v1) * (clamped - low)) / (high - low)
}

export interface AmnioticPercentileResult {
  /** 测量值所在的百分位档位下标；低于 3rd 时为 0，高于 97th 时为 6 */
  levelIndex: number
  /** 档位名称，如 '50th' */
  label: string
  /** 区间描述，如 'P50 ~ P90' */
  rangeText: string
  /** 低于 3 百分位 */
  below: boolean
  /** 高于 97 百分位 */
  above: boolean
}

/** 判断测量值落在哪一百分位档位 */
export function amnioticPercentileOf(
  metric: AmnioticMetricKey,
  ga: number,
  value: number
): AmnioticPercentileResult {
  const levels = AMNIOTIC_PERCENTILE_LEVELS
  const values = levels.map((_, index) => amnioticPercentileValue(metric, ga, index))

  if (value < values[0]) {
    return {
      levelIndex: 0,
      label: `<${levels[0].label}`,
      rangeText: `低于 ${levels[0].label}`,
      below: true,
      above: false,
    }
  }
  if (value > values[values.length - 1]) {
    return {
      levelIndex: values.length - 1,
      label: `>${levels[levels.length - 1].label}`,
      rangeText: `高于 ${levels[levels.length - 1].label}`,
      below: false,
      above: true,
    }
  }
  // 恰好落在某个档位值上时，直接归入该档
  for (let i = 0; i < values.length; i += 1) {
    if (Math.abs(value - values[i]) < 0.005) {
      const isLast = i === levels.length - 1
      return {
        levelIndex: i,
        label: levels[i].label,
        rangeText: isLast
          ? levels[i].label
          : `${levels[i].label} ~ ${levels[i + 1].label}`,
        below: false,
        above: false,
      }
    }
  }
  for (let i = 0; i < values.length - 1; i += 1) {
    if (value >= values[i] && value <= values[i + 1]) {
      return {
        levelIndex: i,
        label: levels[i].label,
        rangeText: `${levels[i].label} ~ ${levels[i + 1].label}`,
        below: false,
        above: false,
      }
    }
  }
  return {
    levelIndex: levels.length - 1,
    label: levels[levels.length - 1].label,
    rangeText: levels[levels.length - 1].label,
    below: false,
    above: true,
  }
}

export type AmnioticTone = 'low' | 'lowBorder' | 'normal' | 'highBorder' | 'high'

export interface AmnioticAssessment {
  tone: AmnioticTone
  /** 结论，如 '羊水过少' */
  text: string
  /** 结论说明 */
  detail: string
}

/** 依据常用切点对测量值进行判读 */
export function assessAmniotic(
  metric: AmnioticMetricKey,
  value: number
): AmnioticAssessment {
  if (metric === 'afi') {
    if (value <= 5) {
      return {
        tone: 'low',
        text: '羊水过少',
        detail: 'AFI ≤ 5 cm，提示羊水过少（羊水过少切点）',
      }
    }
    if (value < 8) {
      return {
        tone: 'lowBorder',
        text: '羊水偏少',
        detail: 'AFI 5 ~ 8 cm，低于常用正常区间下限',
      }
    }
    if (value <= 24) {
      return {
        tone: 'normal',
        text: '羊水正常',
        detail: 'AFI 8 ~ 24 cm，位于常用正常区间',
      }
    }
    if (value < 25) {
      return {
        tone: 'highBorder',
        text: '羊水偏多',
        detail: 'AFI 24 ~ 25 cm，略高于常用正常区间上限',
      }
    }
    return {
      tone: 'high',
      text: '羊水过多',
      detail: 'AFI ≥ 25 cm，提示羊水过多',
    }
  }

  if (value < 2) {
    return {
      tone: 'low',
      text: '羊水过少',
      detail: '最大垂直羊水池 < 2 cm，提示羊水过少',
    }
  }
  if (value < 3) {
    return {
      tone: 'lowBorder',
      text: '羊水偏少',
      detail: '最大垂直羊水池 2 ~ 3 cm，羊水偏少',
    }
  }
  if (value <= 8) {
    return {
      tone: 'normal',
      text: '羊水正常',
      detail: '最大垂直羊水池 3 ~ 8 cm，羊水正常',
    }
  }
  if (value <= 10) {
    return {
      tone: 'highBorder',
      text: '羊水偏多',
      detail: '最大垂直羊水池 8 ~ 10 cm，羊水偏多',
    }
  }
  return {
    tone: 'high',
    text: '羊水过多',
    detail: '最大垂直羊水池 > 10 cm，提示羊水过多',
  }
}

/** 孕周文本，如 28 周 3 天 → '28+3' */
export function formatAmnioticGa(ga: number): string {
  const weeks = Math.floor(ga)
  const days = Math.round((ga - weeks) * 7)
  if (days === 0) return `${weeks}`
  if (days === 7) return `${weeks + 1}`
  return `${weeks}+${days}`
}

export const AMNIOTIC_MODEL_NOTE =
  '参考数据取自 NICHD Fetal Growth Studies-Singletons（美国 1719 例低危单胎妊娠，15~40 周共 6 次超声随访），' +
  '采用线性混合模型与三次样条拟合，分别给出羊水指数（AFI）与最大垂直羊水池（SDP/DVP）的 3、5、10、50、90、95、97 百分位。' +
  'AFI 在 26 周达峰、SDP 在 33 周达峰，孕 35 周后二者均呈下降趋势。' +
  '本页判读沿用常用切点：AFI ≤ 5 cm 为羊水过少、AFI ≥ 25 cm 为羊水过多；DVP < 2 cm 为羊水过少、DVP > 8 cm 为羊水过多。' +
  '该文指出 3rd 与 97th 百分位的 AFI 值均落在上述常用切点区间内，且极端百分位值随孕周波动较大，' +
  '因此单一切点判读应结合孕周、胎儿生长及母体情况综合判断。'

export const AMNIOTIC_REFERENCES = [
  {
    id: 'owen2019',
    text:
      'Owen J, Albert PS, Buck Louis GM, Fuchs KM, Grobman WA, Kim S, D’Alton ME, Wapner R, Wing DA, Grantz KL. ' +
      'A contemporary amniotic fluid volume chart for the United States: The NICHD Fetal Growth Studies-Singletons. ' +
      'Am J Obstet Gynecol. 2019;221(1):67.e1-67.e12.',
    label: 'AFI 与最大垂直羊水池的孕周百分位参考表（本页曲线、参考表数据来源）及羊水过少/过多切点依据',
  },
  {
    id: 'magann2000',
    text:
      'Magann EF, Sanderson M, Martin JN, Chauhan S. ' +
      'The amniotic fluid index, single deepest pocket and two-diameter pocket in normal human pregnancy. ' +
      'Am J Obstet Gynecol. 2000;182(6):1581-1588.',
    label: 'AFI 四象限测量法与最大垂直羊水池测量的方法学依据',
  },
]
