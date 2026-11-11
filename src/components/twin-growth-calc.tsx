import { View, Text, ScrollView } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'
import { ArrowDownToLine, ChartColumn, Trash2 } from 'lucide-react-taro'

import { GrowthChart } from '@/components/growth-chart'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  GROWTH_METRICS,
  type GrowthMetric,
  type GrowthRecord,
  estimateFetalWeight,
  percentileOf,
  zScoreOf,
} from '@/data/growth-curves'
import {
  TWIN_GROWTH_CURVE,
  TWIN_GROWTH_NOTE,
  TWIN_GROWTH_REFERENCE,
} from '@/data/twin-curves'

const STORAGE_KEY = 'super_uz_twin_growth_records'

/** 双胎曲线孕周范围 */
const GA_MIN = 16
const GA_MAX = 38

type Fetus = 1 | 2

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

export function TwinGrowthCalc() {
  const [weeks, setWeeks] = React.useState('')
  const [days, setDays] = React.useState('')
  const [fetus, setFetus] = React.useState<Fetus>(1)
  const [values, setValues] = React.useState<Record<Fetus, MetricValues>>({
    1: EMPTY_VALUES,
    2: EMPTY_VALUES
  })
  const [records, setRecords] = React.useState<TwinRecord[]>([])
  const [chartMetric, setChartMetric] = React.useState<GrowthMetric>('bpd')
  const [openItems, setOpenItems] = React.useState<string[]>(['ref'])
  const [hint, setHint] = React.useState('')

  React.useEffect(() => {
    try {
      const raw = Taro.getStorageSync(STORAGE_KEY)
      if (raw) setRecords(JSON.parse(raw) as TwinRecord[])
    } catch (e) {
      console.error('[TwinGrowthCalc] 读取双胎生长记录失败', e)
    }
  }, [])

  const ga = toNumber(weeks) * 7 + toNumber(days)

  // 填写腹围与股骨长后自动估算胎儿体重（两个胎儿分别估算）
  React.useEffect(() => {
    setValues((prev) => {
      let changed = false
      const next: Record<Fetus, MetricValues> = { ...prev }
      const twins: Fetus[] = [1, 2]
      twins.forEach((f) => {
        if (next[f].efw) return
        const efw = estimateFetalWeight({
          bpd: toNumber(next[f].bpd),
          hc: toNumber(next[f].hc),
          ac: toNumber(next[f].ac),
          fl: toNumber(next[f].fl)
        })
        if (efw) {
          next[f] = { ...next[f], efw: String(efw) }
          changed = true
        }
      })
      return changed ? next : prev
    })
  }, [values])

  const setValue = (f: Fetus, key: GrowthMetric, raw: string) => {
    setValues((prev) => ({ ...prev, [f]: { ...prev[f], [key]: raw } }))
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
    setValues((prev) => ({ ...prev, [fetus]: { ...EMPTY_VALUES } }))
    showHint(`已清空胎儿${fetus}的输入`)
  }

  const handleDelete = (index: number) => {
    persist(records.filter((_, i) => i !== index))
  }

  /** 当前胎儿对应的记录，转换为通用生长记录结构 */
  const activeRecords: GrowthRecord[] = React.useMemo(
    () =>
      records.map((record) => ({
        id: record.id,
        ga: record.ga,
        ...(fetus === 1 ? record.twin1 : record.twin2)
      })),
    [records, fetus]
  )

  const cellWidth = 'w-16'
  const cellText = 'text-xs text-gray-700 py-2 px-1'

  return (
    <View className="flex flex-col gap-4">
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

        {/* 胎儿切换 */}
        <View className="flex flex-row items-center justify-center gap-4 mb-4">
          <Button
            size="sm"
            variant={fetus === 1 ? 'default' : 'outline'}
            className={fetus === 1 ? 'bg-blue-600 text-white border-blue-600' : ''}
            onClick={() => setFetus(1)}
          >
            胎儿1
          </Button>
          <Button
            size="sm"
            variant={fetus === 2 ? 'default' : 'outline'}
            className={fetus === 2 ? 'bg-green-600 text-white border-green-600' : ''}
            onClick={() => setFetus(2)}
          >
            胎儿2
          </Button>
        </View>

        {/* 双列测量输入：左列为胎儿1，右列为胎儿2 */}
        <View className="flex flex-col gap-3">
          {GROWTH_METRICS.map((metric) => (
            <View key={metric.key} className="flex flex-row items-center">
              <Text className="block text-sm text-gray-700 w-28 shrink-0">{metric.name}</Text>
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
          ))}
        </View>

        <Button className="w-full mt-4" onClick={handleRecord}>
          记录数据查看曲线
        </Button>
        {hint ? (
          <Text className="block text-xs text-teal-600 text-center mt-2">{hint}</Text>
        ) : null}
      </Card>

      {/* 记录表格 */}
      <Card className="p-4">
        <Text className="block text-sm font-semibold text-gray-700 mb-2">
          测量记录（胎儿{fetus}）
        </Text>
        <ScrollView scrollX className="w-full" enhanced showScrollbar={false}>
          <View className="flex flex-row">
            <Text className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              孕周
            </Text>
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
              const source = fetus === 1 ? record.twin1 : record.twin2
              return (
                <View key={record.id} className="flex flex-row">
                  <Text className={`${cellWidth} ${cellText} border-b border-gray-100`}>
                    {record.ga.toFixed(1)}
                  </Text>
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
                    删除
                  </Text>
                </View>
              )
            })
          )}
        </ScrollView>
        <Text className="block text-xs text-gray-400 mt-2">
          提示：点击行尾「删除」可移除当前行数据
        </Text>
      </Card>

      {/* 图表区 */}
      <Card className="p-4">
        <View className="flex flex-row items-center justify-center gap-2 mb-3">
          <ArrowDownToLine size={16} color="#ea580c" />
          <Text className="block text-sm text-orange-600">请点击切换图表</Text>
          <View className="p-1 rounded border border-emerald-500">
            <ChartColumn size={16} color="#10b981" />
          </View>
        </View>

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
          {activeRecords.length === 0 ? (
            <Text className="block text-xs text-gray-400 py-3">暂无记录</Text>
          ) : (
            activeRecords.map((record) => {
              const value = record[chartMetric]
              const hasValue = typeof value === 'number' && value > 0
              const z = hasValue
                ? zScoreOf(TWIN_GROWTH_CURVE, chartMetric, record.ga, value)
                : 0
              const p = hasValue
                ? percentileOf(TWIN_GROWTH_CURVE, chartMetric, record.ga, value)
                : 0
              return (
                <View key={record.id} className="flex flex-row">
                  <Text className={`${cellWidth} ${cellText} border-b border-gray-100`}>
                    {record.ga.toFixed(1)}
                  </Text>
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
          {chartMetric.toUpperCase()}生长曲线 - 双胎
        </Text>
        <GrowthChart
          curve={TWIN_GROWTH_CURVE}
          metric={chartMetric}
          records={activeRecords}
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
              <Text className="block text-xs text-gray-500 leading-relaxed">
                {TWIN_GROWTH_REFERENCE}
              </Text>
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
    </View>
  )
}
