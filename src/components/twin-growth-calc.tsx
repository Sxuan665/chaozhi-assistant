import { View, Text, ScrollView } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'
import { Trash2 } from 'lucide-react-taro'

import { GrowthChart } from '@/components/growth-chart'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  GROWTH_METRICS,
  type EfwBasis,
  type EfwEstimate,
  type GrowthMetric,
  type GrowthRecord,
  efwBasisLabel,
  percentileOf,
  zScoreOf,
} from '@/data/growth-curves'
import {
  TWIN_GROWTH_NOTE,
  TWIN_GROWTH_STANDARDS,
  estimateTwinFetalWeightDetailed,
  getTwinCurve,
} from '@/data/twin-curves'

const STORAGE_KEY = 'super_uz_twin_growth_records_v2'

/** 双胎曲线孕周范围 */
const GA_MIN = 16
const GA_MAX = 38

type Fetus = 1 | 2

/** 体重录入方式：none 未录入；auto 自动估算；manual 手工录入 */
type EfwMode = 'none' | 'auto' | 'manual'

interface MetricValues {
  bpd: string
  hc: string
  ac: string
  fl: string
  efw: string
}

const EMPTY_VALUES: MetricValues = { bpd: '', hc: '', ac: '', fl: '', efw: '' }

interface TwinRecord {
  id: string
  ga: number
  twin1: Partial<Record<GrowthMetric, number>>
  twin2: Partial<Record<GrowthMetric, number>>
}

const FETUS_COLOR: Record<Fetus, string> = {
  1: '#2563eb',
  2: '#16a34a'
}

function toNumber(raw: string): number {
  const n = parseFloat(raw)
  return Number.isNaN(n) ? 0 : n
}

/** 孕周（单位：周，可含小数）显示为「32周+3天」 */
function formatGa(ga: number): string {
  const w = Math.floor(ga)
  const d = Math.round((ga - w) * 7)
  return d > 0 ? `${w}周+${d}天` : `${w}周`
}

export function TwinGrowthCalc() {
  const [weeks, setWeeks] = React.useState('')
  const [days, setDays] = React.useState('')
  const [values, setValues] = React.useState<Record<Fetus, MetricValues>>({
    1: EMPTY_VALUES,
    2: EMPTY_VALUES
  })
  const [records, setRecords] = React.useState<TwinRecord[]>([])
  const [chartMetric, setChartMetric] = React.useState<GrowthMetric>('bpd')
  const [curveKey, setCurveKey] = React.useState('china_twin')
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [efwMode, setEfwMode] = React.useState<Record<Fetus, EfwMode>>({ 1: 'none', 2: 'none' })
  const [openItems, setOpenItems] = React.useState<string[]>(['ref'])
  const [hint, setHint] = React.useState('')

  const curve = getTwinCurve(curveKey)
  React.useEffect(() => {
    try {
      const raw = Taro.getStorageSync(STORAGE_KEY)
      if (raw) setRecords(JSON.parse(raw) as TwinRecord[])
    } catch (e) {
      console.error('[TwinGrowthCalc] 读取双胎生长记录失败', e)
    }
  }, [])

  // 孕周统一使用「周」（可含小数），与曲线表、图表横轴保持一致
  const ga = toNumber(weeks) + toNumber(days) / 7

  /**
   * 各胎体重换算结果：优先使用所选标准对应的基准方程，
   * 测量项不足时退到测量项最全的可用方程，并记录实际所用方程。
   */
  const efwDetails = React.useMemo(() => {
    const map: Record<Fetus, EfwEstimate | null> = { 1: null, 2: null }
    const twins: Fetus[] = [1, 2]
    twins.forEach((f) => {
      map[f] = estimateTwinFetalWeightDetailed(
        {
          bpd: toNumber(values[f].bpd),
          hc: toNumber(values[f].hc),
          ac: toNumber(values[f].ac),
          fl: toNumber(values[f].fl)
        },
        curve.efwBasis
      )
    })
    return map
  }, [values, curve.efwBasis])

  /** 实际用于换算的方程（两胎口径可能不同，去重展示） */
  const efwBasisUsed = React.useMemo(() => {
    const list: EfwBasis[] = []
    const twins: Fetus[] = [1, 2]
    twins.forEach((f) => {
      const basis = efwDetails[f]?.basis
      if (basis && !list.includes(basis)) list.push(basis)
    })
    return list
  }, [efwDetails])

  // 填写腹围与股骨长后自动估算两个胎儿的体重
  React.useEffect(() => {
    setValues((prev) => {
      let changed = false
      const next: Record<Fetus, MetricValues> = { ...prev }
      const twins: Fetus[] = [1, 2]
      twins.forEach((f) => {
        if (efwMode[f] !== 'auto') return
        const detail = efwDetails[f]
        const text = detail ? String(detail.grams) : ''
        if (text !== next[f].efw) {
          next[f] = { ...next[f], efw: text }
          changed = true
        }
      })
      return changed ? next : prev
    })
  }, [efwDetails, efwMode])

  const setValue = (f: Fetus, key: GrowthMetric, raw: string) => {
    setValues((prev) => ({ ...prev, [f]: { ...prev[f], [key]: raw } }))
    if (key === 'efw') {
      // 手工输入的体重不再被自动估算覆盖
      setEfwMode((prev) => ({ ...prev, [f]: raw.trim() ? 'manual' : 'none' }))
      return
    }
    // 测量值变化时开启自动估算（已手工录入体重则保持不变）
    setEfwMode((prev) => (prev[f] === 'none' ? { ...prev, [f]: 'auto' } : prev))
  }

  const persist = (list: TwinRecord[]) => {
    setRecords(list)
    try {
      Taro.setStorageSync(STORAGE_KEY, JSON.stringify(list))
    } catch (e) {
      console.error('[TwinGrowthCalc] 保存双胎生长记录失败', e)
    }
  }

  const showHint = (message: string) => {
    setHint(message)
    setTimeout(() => setHint(''), 2000)
  }

  const handleRecord = () => {
    if (!ga) {
      showHint('请先填写孕周')
      return
    }
    const build = (f: Fetus): Partial<Record<GrowthMetric, number>> => {
      const source = values[f]
      const out: Partial<Record<GrowthMetric, number>> = {}
      GROWTH_METRICS.forEach((metric) => {
        const n = toNumber(source[metric.key])
        if (n > 0) out[metric.key] = n
      })
      return out
    }
    const record: TwinRecord = {
      id: `${Date.now()}`,
      ga,
      twin1: build(1),
      twin2: build(2)
    }
    persist([...records, record])
    showHint('已记录，可在下方曲线中查看')
  }

  const handleClear = () => {
    setValues({ 1: { ...EMPTY_VALUES }, 2: { ...EMPTY_VALUES } })
    setEfwMode({ 1: 'none', 2: 'none' })
    showHint('已清空输入')
  }

  const handleDelete = (index: number) => {
    persist(records.filter((_, i) => i !== index))
  }

  /** 实时百分位(Z-score)：超出 10%~90% 区间判定为异常并标红 */
  const renderPercentile = (f: Fetus, metric: GrowthMetric) => {
    const raw = toNumber(values[f][metric])
    if (!ga || !(raw > 0)) {
      return <Text className="block text-xs text-gray-300">--</Text>
    }
    const z = zScoreOf(curve, metric, ga, raw)
    const p = percentileOf(curve, metric, ga, raw)
    const abnormal = p < 10 || p > 90
    return (
      <Text className={abnormal ? 'block text-xs text-red-500' : 'block text-xs text-gray-400'}>
        {p.toFixed(1)}%({z.toFixed(3)})
      </Text>
    )
  }

  /** 两个胎儿的全部记录，转换为通用生长记录结构（用颜色区分胎儿） */
  const allRecords: GrowthRecord[] = React.useMemo(() => {
    const list: GrowthRecord[] = []
    records.forEach((record) => {
      list.push({ id: `${record.id}-1`, ga: record.ga, ...record.twin1, color: FETUS_COLOR[1] })
      list.push({ id: `${record.id}-2`, ga: record.ga, ...record.twin2, color: FETUS_COLOR[2] })
    })
    return list
  }, [records])

  const cellWidth = 'w-16'
  const gaCellWidth = 'w-20'
  const cellText = 'text-xs text-gray-700 py-2 px-1'

  return (
    <View className="flex flex-col gap-4">
      {/* 曲线标准选择提示条 */}
      <View className="bg-amber-50 border border-amber-200 rounded-lg p-3">
        <View className="flex flex-row items-center justify-between">
          <View className="flex-row items-center flex-1">
            <Text className="block text-xs text-amber-700 shrink-0">曲线标准：</Text>
            <Text className="block text-sm font-semibold text-amber-800 ml-1">
              {curve.name}（{curve.desc}）
            </Text>
          </View>
          <Text
            className="block text-xs text-red-600 shrink-0 ml-2"
            onClick={() => setPickerOpen(true)}
          >
            点击切换
          </Text>
        </View>
        <Text className="block text-xs text-amber-700 mt-1">{curve.scopeNote}</Text>
        {efwBasisUsed.length > 0 && (
          <Text className="block text-xs text-amber-700 mt-1">
            体重按「{efwBasisUsed.map(efwBasisLabel).join(' / ')}」换算，与本标准百分位表同源
          </Text>
        )}
        {efwBasisUsed.some((b) => b !== curve.efwBasis) && (
          <Text className="block text-xs text-amber-600 mt-1">
            当前测量项不足以使用本标准基准公式（{efwBasisLabel(curve.efwBasis)}），已按实际可用方程换算
          </Text>
        )}
      </View>

      {/* 输入区 */}
      <Card className="p-4">
        {/* 孕周 */}
        <View className="flex flex-row items-center mb-3">
          <Text className="block text-sm text-gray-700 w-16 shrink-0">孕周</Text>
          <View className="w-16">
            <Input
              type="number"
              value={weeks}
              placeholder="周"
              onInput={(e) => setWeeks(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 ml-2 shrink-0">周</Text>
          <View className="w-14 ml-2">
            <Input
              type="number"
              value={days}
              placeholder="天"
              onInput={(e) => setDays(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 ml-2 shrink-0">天</Text>
          <View className="ml-auto pl-2">
            <Button variant="outline" size="icon" onClick={handleClear}>
              <Trash2 size={16} color="#6b7280" />
            </Button>
          </View>
        </View>

        {/* 胎儿标签：分别与下方胎儿1、胎儿2 的输入列对齐 */}
        <View className="flex flex-row items-center mb-3">
          <View className="w-40 shrink-0" />
          <View className="flex-1 flex flex-row">
            <Badge
              variant="outline"
              className="bg-white text-blue-600 border-blue-600 whitespace-nowrap"
            >
              胎儿1
            </Badge>
          </View>
          <View className="w-6 ml-1 shrink-0" />
          <View className="flex-1 ml-2 flex flex-row">
            <Badge
              variant="outline"
              className="bg-white text-green-600 border-green-600 whitespace-nowrap"
            >
              胎儿2
            </Badge>
          </View>
          <View className="w-6 ml-1 shrink-0" />
        </View>

        {/* 双列测量输入：左列为胎儿1，右列为胎儿2，测量值下方实时显示百分位(Z-score) */}
        <View className="flex flex-col gap-3">
          {GROWTH_METRICS.map((metric) => (
            <View key={metric.key} className="flex flex-col">
              <View className="flex flex-row items-center">
                <Text className="block text-sm text-gray-700 w-40 shrink-0">{metric.name}</Text>
                <View className="flex-1">
                  <Input
                    type="digit"
                    value={values[1][metric.key]}
                    placeholder="--"
                    onInput={(e) => setValue(1, metric.key, e.detail.value)}
                  />
                </View>
                <Text className="block text-xs text-gray-400 w-6 ml-1 shrink-0">{metric.unit}</Text>
                <View className="flex-1 ml-2">
                  <Input
                    type="digit"
                    value={values[2][metric.key]}
                    placeholder="--"
                    onInput={(e) => setValue(2, metric.key, e.detail.value)}
                  />
                </View>
                <Text className="block text-xs text-gray-400 w-6 ml-1 shrink-0">{metric.unit}</Text>
              </View>
              <View className="flex flex-row items-center mt-1">
                <Text className="block text-xs text-gray-400 w-40 shrink-0">百分位(Z-score)：</Text>
                <View className="flex-1">{renderPercentile(1, metric.key)}</View>
                <View className="flex-1 ml-2">{renderPercentile(2, metric.key)}</View>
              </View>
            </View>
          ))}
        </View>

        <Button className="w-full mt-4" onClick={handleRecord}>
          查看曲线
        </Button>
        <Text className="block text-xs text-blue-600 text-center mt-2">
          ⚠ 继续添加记录显示生长趋势
        </Text>
        {hint ? (
          <Text className="block text-xs text-teal-600 text-center mt-1">{hint}</Text>
        ) : null}
      </Card>

      {/* 记录表格 */}
      <Card className="p-4">
        <Text className="block text-sm font-semibold text-gray-700 mb-2">测量记录</Text>
        <ScrollView scrollX className="w-full" enhanced showScrollbar={false}>
          <View className="flex flex-row">
            <Text className={`${gaCellWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              孕周
            </Text>
            <Text className="w-6 text-xs text-gray-500 py-2 px-1 border-b border-gray-100" />
            {GROWTH_METRICS.map((metric) => (
              <Text
                key={metric.key}
                className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}
              >
                {metric.short}
              </Text>
            ))}
            <Text className="w-16 text-xs text-gray-500 py-2 px-1 border-b border-gray-100">
              操作
            </Text>
          </View>
          {records.length === 0 ? (
            <Text className="block text-xs text-gray-400 py-3">暂无记录，点击上方按钮记录</Text>
          ) : (
            records.map((record, index) => {
              const gaText = formatGa(record.ga)
              return (
                <View key={record.id} className="flex flex-col">
                  {([1, 2] as Fetus[]).map((f) => {
                    const source = f === 1 ? record.twin1 : record.twin2
                    return (
                      <View key={f} className="flex flex-row items-center">
                        <View
                          className={`${gaCellWidth} ${cellText} border-b border-gray-100 flex flex-row items-center`}
                        >
                          <Text className="block text-xs text-gray-700">{f === 1 ? gaText : ''}</Text>
                        </View>
                        <View className="w-6 flex flex-row items-center justify-center border-b border-gray-100">
                          <View
                            className="w-4 h-4 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: FETUS_COLOR[f] }}
                          >
                            <Text className="block text-white text-xs">{f}</Text>
                          </View>
                        </View>
                        {GROWTH_METRICS.map((metric) => (
                          <Text
                            key={metric.key}
                            className={`${cellWidth} ${cellText} border-b border-gray-100`}
                          >
                            {source[metric.key] ?? '--'}
                          </Text>
                        ))}
                        <Text
                          className="w-16 text-xs text-red-500 py-2 px-1 border-b border-gray-100"
                          onClick={() => handleDelete(index)}
                        >
                          {f === 1 ? '删除' : ''}
                        </Text>
                      </View>
                    )
                  })}
                </View>
              )
            })
          )}
        </ScrollView>
        <Text className="block text-xs text-gray-400 mt-2">
          提示：点击行尾「删除」可移除该次记录；① 胎儿1 ② 胎儿2
        </Text>
      </Card>

      {/* 图表区 */}
      <Card className="p-4">
        {/* 指标切换 */}
        <ScrollView scrollX className="w-full mb-3" enhanced showScrollbar={false}>
          <View className="flex flex-row gap-2 whitespace-nowrap">
            {GROWTH_METRICS.map((metric) => (
              <View
                key={metric.key}
                className={
                  chartMetric === metric.key
                    ? 'flex-shrink-0 whitespace-nowrap bg-teal-600 rounded-md px-3 py-1'
                    : 'flex-shrink-0 whitespace-nowrap bg-gray-100 rounded-md px-3 py-1'
                }
                onClick={() => setChartMetric(metric.key)}
              >
                <Text
                  className={
                    chartMetric === metric.key ? 'block text-xs text-white' : 'block text-xs text-gray-600'
                  }
                >
                  {metric.short}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* 当前指标的评估结果 */}
        <ScrollView scrollX className="w-full mb-3" enhanced showScrollbar={false}>
          <View className="flex flex-row">
            <Text className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              孕周
            </Text>
            <Text className="w-4 text-xs text-gray-500 py-2 border-b border-gray-100" />
            <Text className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              {chartMetric.toUpperCase()}
            </Text>
            <Text className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              Z-score
            </Text>
            <Text className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              百分位数
            </Text>
          </View>
          {allRecords.length === 0 ? (
            <Text className="block text-xs text-gray-400 py-3">暂无记录</Text>
          ) : (
            allRecords.map((record) => {
              const value = record[chartMetric]
              const hasValue = typeof value === 'number' && value > 0
              const z = hasValue
                ? zScoreOf(curve, chartMetric, record.ga, value)
                : 0
              const p = hasValue
                ? percentileOf(curve, chartMetric, record.ga, value)
                : 0
              return (
                <View key={record.id} className="flex flex-row items-center">
                  <Text className={`${cellWidth} ${cellText} border-b border-gray-100`}>
                    {formatGa(record.ga)}
                  </Text>
                  <View className="w-4 flex flex-row items-center justify-center border-b border-gray-100">
                    <View
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: record.color || '#9ca3af' }}
                    />
                  </View>
                  <Text className={`${cellWidth} ${cellText} border-b border-gray-100`}>
                    {hasValue ? value : '--'}
                  </Text>
                  <Text className={`${cellWidth} ${cellText} border-b border-gray-100`}>
                    {hasValue ? z.toFixed(2) : '--'}
                  </Text>
                  <Text className={`${cellWidth} ${cellText} border-b border-gray-100`}>
                    {hasValue ? `${p.toFixed(1)}%` : '--'}
                  </Text>
                </View>
              )
            })
          )}
        </ScrollView>

        <Text className="block text-sm font-semibold text-gray-700 text-center mb-2">
          {chartMetric.toUpperCase()}生长曲线 - 双胎（{curve.shortName}）
        </Text>
        <GrowthChart
          curve={curve}
          metric={chartMetric}
          records={allRecords}
          unit={GROWTH_METRICS.find((m) => m.key === chartMetric)?.unit || ''}
          gaMin={GA_MIN}
          gaMax={GA_MAX}
        />
      </Card>

      {/* 备注与参考文献 */}
      <Card className="p-4">
        <Accordion
          type="multiple"
          value={openItems}
          onValueChange={(v) => setOpenItems(Array.isArray(v) ? v : [v])}
        >
          <AccordionItem value="note">
            <AccordionTrigger className="text-sm text-gray-700">备注</AccordionTrigger>
            <AccordionContent>
              <Text className="block text-sm text-red-600 leading-relaxed">{TWIN_GROWTH_NOTE}</Text>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="ref">
            <AccordionTrigger className="text-sm text-gray-700">参考文献</AccordionTrigger>
            <AccordionContent>
              <View className="flex flex-col gap-2">
                {TWIN_GROWTH_STANDARDS.map((item) => (
                  <View key={item.key} className="flex flex-col">
                    <Text className="block text-xs text-gray-600">
                      {item.name}（{item.scope === 'twin' ? '双胎专属' : '单胎参考'}）
                    </Text>
                    <Text className="block text-xs text-gray-500 leading-relaxed">
                      {item.reference}
                    </Text>
                  </View>
                ))}
              </View>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Card>

      {/* 胎儿颜色说明 */}
      <View className="flex flex-row items-center justify-center gap-4">
        <View className="flex flex-row items-center gap-1">
          <View
            className="w-2 h-2 rounded"
            style={{ backgroundColor: FETUS_COLOR[1] }}
          />
          <Text className="block text-xs text-gray-500">胎儿1</Text>
        </View>
        <View className="flex flex-row items-center gap-1">
          <View
            className="w-2 h-2 rounded"
            style={{ backgroundColor: FETUS_COLOR[2] }}
          />
          <Text className="block text-xs text-gray-500">胎儿2</Text>
        </View>
      </View>
      {/* 曲线标准选择弹窗（底部弹出） */}
      <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
        <SheetContent
          side="bottom"
          className="bg-white rounded-t-2xl p-4"
          style={{ position: 'fixed', left: 0, right: 0, bottom: 0 }}
        >
          <SheetHeader className="mb-3 pr-8">
            <SheetTitle className="text-base font-semibold text-gray-800">
              选择曲线标准
            </SheetTitle>
          </SheetHeader>
          <View className="flex flex-col gap-2">
            {TWIN_GROWTH_STANDARDS.map((item) => {
              const active = item.key === curve.key
              return (
                <View
                  key={item.key}
                  className={
                    active
                      ? 'flex flex-row items-center justify-between rounded-lg border border-teal-300 bg-teal-50 px-3 py-3'
                      : 'flex flex-row items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-3'
                  }
                  onClick={() => {
                    setCurveKey(item.key)
                    setPickerOpen(false)
                  }}
                >
                  <View className="flex flex-col flex-1">
                    <Text
                      className={
                        active
                          ? 'block text-sm font-semibold text-teal-700'
                          : 'block text-sm text-gray-800'
                      }
                    >
                      {item.name}
                    </Text>
                    <Text className="block text-xs text-gray-400 mt-1">{item.scopeNote}</Text>
                  </View>
                  <Text className="block text-xs text-gray-400 ml-2 shrink-0">{item.desc}</Text>
                </View>
              )
            })}
          </View>
        </SheetContent>
      </Sheet>
    </View>
  )
}
