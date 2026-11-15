import { View, Text, ScrollView } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'
import { Trash2 } from 'lucide-react-taro'

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { BoneChart } from '@/components/bone-chart'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import {
  BONE_METRICS,
  BONE_MODEL_NOTE,
  BONE_PERCENTILE_LEVELS,
  BONE_REFERENCES,
  type BoneKey,
  type BoneRecord,
  bonePercentile,
  boneZScore,
  formatGa,
} from '@/data/bone-curves'

type DisplayMode = 'percentile' | 'zscore'

const STORAGE_KEY = 'bone_growth_records'

const EMPTY_VALUES: Record<BoneKey, string> = {
  humerus: '',
  radius: '',
  ulna: '',
  femur: '',
  tibia: '',
  fibula: '',
  foot: '',
}

const cellWidth = 'w-16 shrink-0'
const cellText = 'text-xs py-2 px-1'

function toNumber(raw: string): number | null {
  if (!raw) return null
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) return null
  return value
}

export function BoneGrowthCalc() {
  const [weeks, setWeeks] = React.useState('')
  const [days, setDays] = React.useState('')
  const [values, setValues] = React.useState<Record<BoneKey, string>>(EMPTY_VALUES)
  const [mode, setMode] = React.useState<DisplayMode>('percentile')
  const [records, setRecords] = React.useState<BoneRecord[]>([])
  const [chartMetric, setChartMetric] = React.useState<BoneKey>('humerus')
  const [openItems, setOpenItems] = React.useState<string[]>(['ref'])

  // 读取历史记录
  React.useEffect(() => {
    try {
      const raw = Taro.getStorageSync(STORAGE_KEY)
      if (raw) setRecords(JSON.parse(raw) as BoneRecord[])
    } catch (e) {
      console.error('[BoneGrowthCalc] 读取骨骼发育记录失败', e)
    }
  }, [])

  /** 孕周（单位：周，含小数） */
  const ga = React.useMemo(() => {
    const w = toNumber(weeks)
    if (w === null) return null
    const d = toNumber(days) || 0
    const value = w + d / 7
    return value >= 12 && value <= 42 ? value : null
  }, [weeks, days])

  const persist = (list: BoneRecord[]) => {
    setRecords(list)
    try {
      Taro.setStorageSync(STORAGE_KEY, JSON.stringify(list))
    } catch (e) {
      console.error('[BoneGrowthCalc] 保存骨骼发育记录失败', e)
    }
  }

  const setValue = (key: BoneKey, raw: string) => {
    setValues((prev) => ({ ...prev, [key]: raw }))
  }

  /** 清空所有已录入的数据（孕周、各骨长测量值与测量记录） */
  const handleClear = () => {
    setWeeks('')
    setDays('')
    setValues(EMPTY_VALUES)
    persist([])
    Taro.showToast({ title: '已清空输入与测量记录', icon: 'none' })
  }

  const handleRecord = () => {
    if (ga === null) {
      Taro.showToast({
        title: weeks !== '' ? '孕周需在 12~42 周之间' : '请先输入孕周',
        icon: 'none',
      })
      return
    }
    const next: Partial<Record<BoneKey, number>> = {}
    BONE_METRICS.forEach((metric) => {
      const value = toNumber(values[metric.key])
      if (value !== null) next[metric.key] = value
    })
    if (Object.keys(next).length === 0) {
      Taro.showToast({ title: '请至少输入一项测量值', icon: 'none' })
      return
    }
    const record: BoneRecord = {
      id: `${Date.now()}`,
      ga,
      values: next,
    }
    persist([...records, record])
  }

  const handleDelete = (index: number) => {
    persist(records.filter((_, i) => i !== index))
  }

  /** 当前指标下所有记录的实测点 */
  const chartPoints = React.useMemo(() => {
    const list: Array<{ ga: number; value: number }> = []
    records.forEach((record) => {
      const value = record.values[chartMetric]
      if (typeof value === 'number' && value > 0) {
        list.push({ ga: record.ga, value })
      }
    })
    return list
  }, [records, chartMetric])

  const renderResult = (metricKey: BoneKey) => {
    if (ga === null) {
      return <Text className="block text-xs text-gray-300 text-center">--</Text>
    }
    const metric = BONE_METRICS.find((m) => m.key === metricKey)
    if (!metric) return null
    const value = toNumber(values[metricKey])
    if (value === null) {
      return <Text className="block text-xs text-gray-300 text-center">--</Text>
    }
    const z = boneZScore(metric, ga, value)
    const p = bonePercentile(metric, ga, value)
    const abnormal = p < 10 || p > 90 || Math.abs(z) > 2
    const color = abnormal ? 'text-red-600' : 'text-teal-700'
    if (mode === 'zscore') {
      return (
        <Text className={`block text-xs ${color} text-center`}>{z.toFixed(2)}</Text>
      )
    }
    return <Text className={`block text-xs ${color} text-center`}>{p.toFixed(1)}%</Text>
  }

  const currentMetric =
    BONE_METRICS.find((m) => m.key === chartMetric) || BONE_METRICS[0]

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
              placeholderClass="text-gray-300"
              onInput={(e) => setWeeks(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 ml-2 shrink-0">周</Text>
          <View className="w-14 ml-2">
            <Input
              type="number"
              value={days}
              placeholder="天"
              placeholderClass="text-gray-300"
              onInput={(e) => setDays(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 ml-2 shrink-0">天</Text>
          <View className="ml-auto pl-2">
            <Button variant="ghost" size="icon" onClick={handleClear}>
              <Trash2 size={18} color="#dc2626" />
            </Button>
          </View>
        </View>

        {weeks !== '' && ga === null && (
          <Text className="block text-xs text-red-500 mb-3">
            孕周需在 12 周 ~ 42 周之间
          </Text>
        )}

        {/* 显示方式切换 */}
        <View className="flex flex-row items-center mb-3">
          <Text className="block text-sm text-gray-700 w-16 shrink-0">显示</Text>
          <ToggleGroup
            type="single"
            value={mode}
            onValueChange={(v) => {
              if (v) setMode(v as DisplayMode)
            }}
          >
            <ToggleGroupItem value="percentile">百分位</ToggleGroupItem>
            <ToggleGroupItem value="zscore">Z-Score</ToggleGroupItem>
          </ToggleGroup>
        </View>

        {/* 测量输入 */}
        <View className="flex flex-col gap-2">
          {BONE_METRICS.map((metric) => (
            <View key={metric.key} className="flex flex-row items-center">
              <Text className="block text-sm text-gray-700 w-32 shrink-0">
                {metric.name} {metric.en}
              </Text>
              <View className="w-24">
                <Input
                  type="digit"
                  value={values[metric.key]}
                  placeholder="--"
                  placeholderClass="text-gray-300"
                  onInput={(e) => setValue(metric.key, e.detail.value)}
                />
              </View>
              <Text className="block text-xs text-gray-400 w-8 ml-1 shrink-0">
                {metric.unit}
              </Text>
              <View className="w-16 ml-2 shrink-0 border border-teal-600 rounded px-1 py-1">
                {renderResult(metric.key)}
              </View>
            </View>
          ))}
        </View>

        <Button className="w-full mt-4" onClick={handleRecord}>
          记录数据查看曲线
        </Button>
        <Text className="block text-xs text-blue-600 text-center mt-2">
          ⚠ 继续添加记录显示生长趋势
        </Text>
      </Card>

      {/* 记录表格 */}
      <Card className="p-4">
        <Text className="block text-sm font-semibold text-gray-700 mb-2">测量记录</Text>
        <ScrollView scrollX className="w-full" enhanced showScrollbar={false}>
          <View className="flex flex-row">
            <Text className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              孕周
            </Text>
            {BONE_METRICS.map((metric) => (
              <Text
                key={metric.key}
                className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}
              >
                {metric.abbr}
              </Text>
            ))}
            <Text className="w-16 text-xs text-gray-500 py-2 px-1 border-b border-gray-100">
              操作
            </Text>
          </View>
          {records.length === 0 ? (
            <Text className="block text-xs text-gray-400 py-3">
              暂无记录，点击上方按钮记录
            </Text>
          ) : (
            records.map((record, index) => (
              <View key={record.id} className="flex flex-row items-center">
                <Text className={`${cellWidth} ${cellText} border-b border-gray-100`}>
                  {formatGa(record.ga)}
                </Text>
                {BONE_METRICS.map((metric) => (
                  <Text
                    key={metric.key}
                    className={`${cellWidth} ${cellText} border-b border-gray-100`}
                  >
                    {record.values[metric.key] ?? '--'}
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
        <Text className="block text-xs text-gray-400 mt-2">
          提示：点击行尾「删除」可移除该次记录
        </Text>
      </Card>

      {/* 图表区 */}
      <Card className="p-4">
        {/* 指标切换 */}
        <ScrollView scrollX className="w-full mb-3" enhanced showScrollbar={false}>
          <View className="flex flex-row gap-2 whitespace-nowrap">
            {BONE_METRICS.map((metric) => (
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
                      ? 'block text-xs text-white'
                      : 'block text-xs text-gray-600'
                  }
                >
                  {metric.name}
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
              {currentMetric.abbr}
            </Text>
            <Text className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              Z-score
            </Text>
            <Text className={`${cellWidth} ${cellText} text-gray-500 border-b border-gray-100`}>
              百分位数
            </Text>
          </View>
          {chartPoints.length === 0 ? (
            <Text className="block text-xs text-gray-400 py-3">暂无记录</Text>
          ) : (
            chartPoints.map((point, index) => {
              const z = boneZScore(currentMetric, point.ga, point.value)
              const p = bonePercentile(currentMetric, point.ga, point.value)
              const abnormal = p < 10 || p > 90
              return (
                <View key={`eval-${index}`} className="flex flex-row items-center">
                  <Text className={`${cellWidth} ${cellText} border-b border-gray-100`}>
                    {formatGa(point.ga)}
                  </Text>
                  <Text className={`${cellWidth} ${cellText} border-b border-gray-100`}>
                    {point.value}
                  </Text>
                  <Text
                    className={`${cellWidth} ${cellText} border-b border-gray-100 ${abnormal ? 'text-red-600' : 'text-gray-700'}`}
                  >
                    {z.toFixed(2)}
                  </Text>
                  <Text
                    className={`${cellWidth} ${cellText} border-b border-gray-100 ${abnormal ? 'text-red-600' : 'text-gray-700'}`}
                  >
                    {p.toFixed(1)}%
                  </Text>
                </View>
              )
            })
          )}
        </ScrollView>

        <Text className="block text-sm font-semibold text-gray-700 text-center mb-2">
          {currentMetric.name} {currentMetric.en} 曲线
        </Text>
        <BoneChart metric={currentMetric} points={chartPoints} />

        <Text className="block text-xs text-gray-400 mt-2">
          曲线标准：{BONE_PERCENTILE_LEVELS.map((l) => l.label).join(' / ')} 百分位
        </Text>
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
              <Text className="block text-sm text-gray-700 leading-relaxed">
                {BONE_MODEL_NOTE}
              </Text>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="ref">
            <AccordionTrigger className="text-sm text-gray-700">参考文献</AccordionTrigger>
            <AccordionContent>
              {BONE_REFERENCES.map((ref, index) => (
                <View key={`ref-${index}`} className="mb-2">
                  <Text className="block text-xs text-gray-500 leading-relaxed">
                    {index + 1}. {ref.text}
                  </Text>
                  <Text className="block text-xs text-gray-400 leading-relaxed">
                    用途：{ref.label}
                  </Text>
                </View>
              ))}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Card>
    </View>
  )
}
