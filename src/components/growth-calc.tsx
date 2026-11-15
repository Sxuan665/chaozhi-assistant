import { View, Text, ScrollView } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'
import { Trash2 } from 'lucide-react-taro'

import { GrowthChart } from '@/components/growth-chart'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  GROWTH_CURVE_STANDARDS,
  GROWTH_METRICS,
  type GrowthMetric,
  type GrowthRecord,
  efwBasisLabel,
  estimateFetalWeightDetailed,
  getGrowthCurve,
  percentileOf,
  zScoreOf,
} from '@/data/growth-curves'

const STORAGE_KEY = 'super_uz_growth_records_v2'

type DisplayMode = 'percentile' | 'zscore'

interface MetricValues {
  bpd: string
  hc: string
  ac: string
  fl: string
  efw: string
}

const EMPTY_VALUES: MetricValues = { bpd: '', hc: '', ac: '', fl: '', efw: '' }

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

export function GrowthCalc() {
  const [curveKey, setCurveKey] = React.useState('nichd')
  const [display, setDisplay] = React.useState<DisplayMode>('percentile')
  const [weeks, setWeeks] = React.useState('')
  const [days, setDays] = React.useState('')
  const [values, setValues] = React.useState<MetricValues>(EMPTY_VALUES)
  const [records, setRecords] = React.useState<GrowthRecord[]>([])
  const [chartMetric, setChartMetric] = React.useState<GrowthMetric>('bpd')
  const [chartCurveKey, setChartCurveKey] = React.useState('nichd')
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [hint, setHint] = React.useState('')
  /** 体重录入方式：none 未录入；auto 按所选标准公式自动估算；manual 手工录入 */
  const [efwMode, setEfwMode] = React.useState<'none' | 'auto' | 'manual'>('none')

  const curve = getGrowthCurve(curveKey)
  const chartCurve = getGrowthCurve(chartCurveKey)

  React.useEffect(() => {
    try {
      const raw = Taro.getStorageSync(STORAGE_KEY)
      if (raw) setRecords(JSON.parse(raw) as GrowthRecord[])
    } catch (e) {
      console.error('[GrowthCalc] 读取生长记录失败', e)
    }
  }, [])

  // 孕周统一使用「周」（可含小数），与曲线表、图表横轴保持一致
  const ga = toNumber(weeks) + toNumber(days) / 7

  /**
   * 体重换算：优先使用所选标准对应的基准方程；
   * 若测量项不足以满足基准方程，则退到测量项最全的可用方程，并记录实际所用方程。
   */
  const efwEstimate = React.useMemo(() => {
    const input = {
      bpd: toNumber(values.bpd),
      hc: toNumber(values.hc),
      ac: toNumber(values.ac),
      fl: toNumber(values.fl)
    }
    return estimateFetalWeightDetailed(input, curve.efwBasis)
  }, [values.bpd, values.hc, values.ac, values.fl, curve.efwBasis])

  // 自动估算体重，保证与该标准百分位表同源
  React.useEffect(() => {
    if (efwMode !== 'auto') return
    const text = efwEstimate ? String(efwEstimate.grams) : ''
    setValues((prev) => (prev.efw === text ? prev : { ...prev, efw: text }))
  }, [efwEstimate, efwMode])

  const setValue = (key: GrowthMetric, raw: string) => {
    setValues((prev) => ({ ...prev, [key]: raw }))
    if (key === 'efw') {
      // 手工录入的体重不再被自动估算覆盖
      setEfwMode(raw.trim() ? 'manual' : 'none')
      return
    }
    // 测量值变化时开启自动估算（已手工录入体重则保持不变）
    setEfwMode((prev) => (prev === 'none' ? 'auto' : prev))
  }

  const persist = (list: GrowthRecord[]) => {
    setRecords(list)
    try {
      Taro.setStorageSync(STORAGE_KEY, JSON.stringify(list))
    } catch (e) {
      console.error('[GrowthCalc] 保存生长记录失败', e)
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
    const record: GrowthRecord = {
      id: `${Date.now()}`,
      ga,
      bpd: toNumber(values.bpd) || undefined,
      hc: toNumber(values.hc) || undefined,
      ac: toNumber(values.ac) || undefined,
      fl: toNumber(values.fl) || undefined,
      efw: toNumber(values.efw) || undefined,
    }
    persist([...records, record])
    showHint('已记录，可在下方曲线中查看')
  }

  const handleDelete = (index: number) => {
    persist(records.filter((_, i) => i !== index))
  }

  /** 清空所有已录入的数据（孕周、测量值与测量记录） */
  const handleClear = () => {
    setWeeks('')
    setDays('')
    setValues(EMPTY_VALUES)
    setEfwMode('none')
    persist([])
    showHint('已清空输入与测量记录')
  }

  const renderResult = (metric: GrowthMetric) => {
    const value = toNumber(values[metric])
    if (!ga || !value) return '--'
    const z = zScoreOf(curve, metric, ga, value)
    if (display === 'zscore') return `z ${z.toFixed(2)}`
    return `${percentileOf(curve, metric, ga, value).toFixed(1)}%`
  }

  const columnWidth = 'w-16'
  const cellText = 'text-xs text-gray-700 py-2 px-1'

  return (
    <View className="flex flex-col gap-4">
      {/* 曲线标准选择 */}
      <View className="bg-amber-50 border border-amber-200 rounded-lg p-3">
        <View className="flex flex-row items-center justify-between">
          <View className="flex-row items-center flex-1">
            <Text className="text-xs text-amber-700 shrink-0">曲线标准：</Text>
            <Text className="text-sm font-semibold text-amber-800 ml-1">
              {curve.name}（{curve.desc}）
            </Text>
          </View>
          <Text
            className="text-xs text-red-600 shrink-0 ml-2"
            onClick={() => setPickerOpen(true)}
          >
            点击切换
          </Text>
        </View>
        <Text className="block text-xs text-amber-700 mt-1">
          体重按「{efwBasisLabel(efwEstimate?.basis ?? curve.efwBasis)}」换算，与本标准百分位表同源
        </Text>
        {efwEstimate && efwEstimate.basis !== curve.efwBasis && (
          <Text className="block text-xs text-amber-600 mt-1">
            当前测量项不足以使用本标准基准公式（{efwBasisLabel(curve.efwBasis)}），已按「
            {efwBasisLabel(efwEstimate.basis)}」换算
          </Text>
        )}
      </View>

      {/* 输入区 */}
      <Card className="p-4">
        {/* 孕周 */}
        <View className="flex flex-row items-center mb-3">
          <Text className="text-sm text-gray-700 w-28 shrink-0">孕周</Text>
          <View className="w-16">
            <Input
              type="number"
              value={weeks}
              placeholder="周"
              onInput={(e) => setWeeks(e.detail.value)}
            />
          </View>
          <Text className="text-xs text-gray-400 ml-2">周</Text>
          <View className="w-16 ml-3">
            <Input
              type="number"
              value={days}
              placeholder="天"
              onInput={(e) => setDays(e.detail.value)}
            />
          </View>
          <Text className="text-xs text-gray-400 ml-2">天</Text>
          <View className="ml-auto">
            <Button variant="ghost" size="icon" onClick={handleClear}>
              <Trash2 size={18} color="#dc2626" />
            </Button>
          </View>
        </View>

        {/* 百分位 / Z-Score 切换 */}
        <ToggleGroup
          type="single"
          value={display}
          onValueChange={(v) => {
            if (v) setDisplay(v as DisplayMode)
          }}
          className="flex flex-row gap-2 mb-4"
        >
          <ToggleGroupItem
            value="percentile"
            className={
              display === 'percentile'
                ? 'bg-teal-600 text-white border border-teal-600'
                : 'bg-white text-gray-600 border border-gray-200'
            }
          >
            百分位
          </ToggleGroupItem>
          <ToggleGroupItem
            value="zscore"
            className={
              display === 'zscore'
                ? 'bg-teal-600 text-white border border-teal-600'
                : 'bg-white text-gray-600 border border-gray-200'
            }
          >
            Z-Score
          </ToggleGroupItem>
        </ToggleGroup>

        {/* 测量值 */}
        <View className="flex flex-col gap-3">
          {GROWTH_METRICS.map((metric) => (
            <View key={metric.key} className="flex flex-row items-center">
              <Text className="text-sm text-gray-700 w-28 shrink-0">{metric.name}</Text>
              <View className="flex-1">
                <Input
                  type="digit"
                  value={values[metric.key]}
                  placeholder="--"
                  onInput={(e) => setValue(metric.key, e.detail.value)}
                />
              </View>
              <Text className="text-xs text-gray-400 w-8 ml-1 shrink-0">{metric.unit}</Text>
              <View className="w-20 ml-2 shrink-0 bg-teal-50 rounded-md py-2 px-1">
                <Text className="block text-xs text-teal-700 text-center">
                  {renderResult(metric.key)}
                </Text>
              </View>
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
        <Text className="block text-sm font-semibold text-gray-700 mb-2">测量记录</Text>
        <ScrollView scrollX className="w-full">
          <View className="flex flex-row">
            <Text className={`${columnWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              孕周
            </Text>
            {GROWTH_METRICS.map((metric) => (
              <Text
                key={metric.key}
                className={`${columnWidth} ${cellText} text-gray-500 border-b border-gray-100`}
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
            records.map((record, index) => (
              <View key={record.id} className="flex flex-row">
                <Text className={`${columnWidth} ${cellText} border-b border-gray-100`}>
                  {formatGa(record.ga)}
                </Text>
                {GROWTH_METRICS.map((metric) => (
                  <Text
                    key={metric.key}
                    className={`${columnWidth} ${cellText} border-b border-gray-100`}
                  >
                    {record[metric.key] ?? '--'}
                  </Text>
                ))}
                <Text
                  className="w-16 text-xs text-red-500 py-2 px-1 border-b border-gray-100"
                  onClick={() => handleDelete(index)}
                >
                  删除
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </Card>

      {/* 生长曲线 */}
      <Card className="p-4">
        <View className="flex flex-row items-center justify-between mb-2">
          <Text className="text-sm font-semibold text-gray-700">生长曲线</Text>
          <Text className="text-xs text-gray-400">
            {chartCurve.name} · {chartCurve.desc}
          </Text>
        </View>

        <ScrollView scrollX className="w-full mb-2" enhanced showScrollbar={false}>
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
                    chartMetric === metric.key
                      ? 'text-xs text-white'
                      : 'text-xs text-gray-600'
                  }
                >
                  {metric.short}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <ScrollView scrollX className="w-full mb-3" enhanced showScrollbar={false}>
          <View className="flex flex-row gap-2 whitespace-nowrap">
            {GROWTH_CURVE_STANDARDS.map((item) => (
              <View
                key={item.key}
                className={
                  chartCurveKey === item.key
                    ? 'flex-shrink-0 whitespace-nowrap bg-teal-50 border border-teal-600 rounded-md px-2 py-1'
                    : 'flex-shrink-0 whitespace-nowrap bg-white border border-gray-200 rounded-md px-2 py-1'
                }
                onClick={() => setChartCurveKey(item.key)}
              >
                <Text
                  className={
                    chartCurveKey === item.key
                      ? 'text-xs text-teal-700'
                      : 'text-xs text-gray-500'
                  }
                >
                  {item.shortName}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>

        <GrowthChart
          curve={chartCurve}
          metric={chartMetric}
          records={records}
          unit={
            GROWTH_METRICS.find((m) => m.key === chartMetric)?.unit || ''
          }
        />
      </Card>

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
            {GROWTH_CURVE_STANDARDS.map((item) => {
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
                  <Text
                    className={
                      active
                        ? 'text-sm font-semibold text-teal-700'
                        : 'text-sm text-gray-800'
                    }
                  >
                    {item.name}
                  </Text>
                  <Text className="text-xs text-gray-400 ml-2">{item.desc}</Text>
                </View>
              )
            })}
          </View>
        </SheetContent>
      </Sheet>
    </View>
  )
}
