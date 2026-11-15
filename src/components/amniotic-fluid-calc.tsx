import { View, Text } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'
import { Trash2 } from 'lucide-react-taro'

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { AmnioticChart } from '@/components/amniotic-chart'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  AMNIOTIC_GA_MAX,
  AMNIOTIC_GA_MIN,
  AMNIOTIC_METRICS,
  AMNIOTIC_MODEL_NOTE,
  AMNIOTIC_PERCENTILE_LEVELS,
  AMNIOTIC_REFERENCES,
  type AmnioticMetricKey,
  type AmnioticTone,
  assessAmniotic,
  amnioticPercentileOf,
  amnioticPercentileValue,
  formatAmnioticGa,
} from '@/data/amniotic-fluid'

function toNumber(raw: string): number | null {
  if (!raw) return null
  const value = Number(raw)
  if (!Number.isFinite(value) || value <= 0) return null
  return value
}

const TONE_TEXT: Record<AmnioticTone, string> = {
  low: '羊水过少',
  lowBorder: '羊水偏少',
  normal: '羊水正常',
  highBorder: '羊水偏多',
  high: '羊水过多',
}

const TONE_BADGE: Record<AmnioticTone, string> = {
  low: 'bg-red-600 text-white border-red-600',
  lowBorder: 'bg-amber-500 text-white border-amber-500',
  normal: 'bg-teal-600 text-white border-teal-600',
  highBorder: 'bg-orange-500 text-white border-orange-500',
  high: 'bg-red-600 text-white border-red-600',
}

export function AmnioticFluidCalc() {
  const [weeks, setWeeks] = React.useState('')
  const [days, setDays] = React.useState('')
  const [dvp, setDvp] = React.useState('')
  const [afi, setAfi] = React.useState('')
  const [chartMetric, setChartMetric] = React.useState<AmnioticMetricKey>('dvp')
  const [openItems, setOpenItems] = React.useState<string[]>(['ref'])

  /** 孕周（单位：周，含小数） */
  const ga = React.useMemo(() => {
    const w = toNumber(weeks)
    if (w === null) return null
    const d = toNumber(days) || 0
    const value = w + d / 7
    return value >= AMNIOTIC_GA_MIN && value <= AMNIOTIC_GA_MAX ? value : null
  }, [weeks, days])

  const dvpValue = toNumber(dvp)
  const afiValue = toNumber(afi)

  /** 清空所有已录入的数据（孕周、最大羊水深度与羊水指数） */
  const handleClear = () => {
    setWeeks('')
    setDays('')
    setDvp('')
    setAfi('')
    Taro.showToast({ title: '已清空输入', icon: 'none' })
  }

  const metricValue = (metric: AmnioticMetricKey) =>
    metric === 'dvp' ? dvpValue : afiValue

  /** 参考表：当前孕周下各百分位参考值 */
  const renderTable = (metric: AmnioticMetricKey) => {
    const meta = AMNIOTIC_METRICS[metric]
    const value = metricValue(metric)
    const hit =
      ga !== null && value !== null ? amnioticPercentileOf(metric, ga, value) : null

    return (
      <View className="mb-4">
        <Text className="block text-center text-sm font-semibold text-gray-700 mb-2">
          {meta.tableTitle}
        </Text>
        <View className="bg-white rounded-lg border border-gray-100 overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="h-8 px-1 py-1 text-xs bg-teal-600 text-white justify-center whitespace-nowrap">
                  孕周
                </TableHead>
                {AMNIOTIC_PERCENTILE_LEVELS.map((level) => (
                  <TableHead
                    key={level.key}
                    className="h-8 px-1 py-1 text-xs bg-teal-600 text-white justify-center whitespace-nowrap"
                  >
                    {level.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="px-1 py-2 text-xs text-gray-600 justify-center whitespace-nowrap">
                  {ga === null ? '--' : formatAmnioticGa(ga)}
                </TableCell>
                {AMNIOTIC_PERCENTILE_LEVELS.map((level, index) => {
                  const isHit = hit !== null && hit.levelIndex === index
                  const isMedian = hit === null && level.key === 'p50'
                  const cellClass = [
                    'px-1 py-2 text-xs justify-center whitespace-nowrap',
                    isHit ? 'bg-teal-50 font-semibold text-teal-700' : 'text-gray-600',
                    isMedian ? 'text-blue-600' : '',
                  ].join(' ')
                  return (
                    <TableCell key={level.key} className={cellClass}>
                      {ga === null
                        ? '--'
                        : amnioticPercentileValue(metric, ga, index).toFixed(1)}
                    </TableCell>
                  )
                })}
              </TableRow>
            </TableBody>
          </Table>
        </View>
        {hit && value !== null ? (
          <Text className="block text-xs text-teal-700 mt-1">
            实测 {value.toFixed(1)} {meta.unit}，位于 {hit.rangeText}（高亮列）
          </Text>
        ) : null}
      </View>
    )
  }

  /** 结果行：测量值 + 百分位 + 判读 */
  const renderResult = (metric: AmnioticMetricKey) => {
    const meta = AMNIOTIC_METRICS[metric]
    const value = metricValue(metric)
    const hasValue = value !== null && ga !== null

    if (!hasValue) {
      return (
        <View className="flex flex-row items-center py-2">
          <View className="flex-1">
            <Text className="block text-xs text-gray-500">
              {meta.name} {meta.abbr}
            </Text>
            <Text className="block text-2xl font-bold text-gray-300">--</Text>
          </View>
          <Text className="block text-xs text-gray-400">
            {ga === null
              ? weeks !== ''
                ? `孕周需在 ${AMNIOTIC_GA_MIN} ~ ${AMNIOTIC_GA_MAX} 周`
                : '请先输入孕周'
              : '请输入测量值'}
          </Text>
        </View>
      )
    }

    const current = value as number
    const assessment = assessAmniotic(metric, current)
    const percentile = amnioticPercentileOf(metric, ga as number, current)
    const p3 = amnioticPercentileValue(metric, ga as number, 0)
    const p97 = amnioticPercentileValue(metric, ga as number, 6)

    return (
      <View className="flex flex-row items-center py-2">
        <View className="flex-1">
          <Text className="block text-xs text-gray-500">
            {meta.name} {meta.abbr}
          </Text>
          <View className="flex flex-row items-baseline">
            <Text className="block text-2xl font-bold text-teal-700">
              {current.toFixed(1)}
            </Text>
            <Text className="block text-sm text-gray-500 ml-1">{meta.unit}</Text>
          </View>
          <Text className="block text-xs text-gray-400">
            该孕周参考范围 {p3.toFixed(1)} ~ {p97.toFixed(1)} {meta.unit}
          </Text>
        </View>
        <View className="flex flex-col items-end">
          <Badge className={TONE_BADGE[assessment.tone]}>
            {TONE_TEXT[assessment.tone]}
          </Badge>
          <Text className="block text-xs text-gray-600 mt-1">{percentile.rangeText}</Text>
        </View>
      </View>
    )
  }

  return (
    <View className="flex flex-col gap-4">
      {/* 输入区 */}
      <Card className="p-4">
        {/* 孕周 */}
        <View className="flex flex-row items-center mb-3">
          <Text className="block text-sm text-gray-700 w-24 shrink-0">测量孕周</Text>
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
            孕周需在 {AMNIOTIC_GA_MIN} 周 ~ {AMNIOTIC_GA_MAX} 周之间
          </Text>
        )}

        {/* 测量值 */}
        <View className="flex flex-row items-center mb-3">
          <Text className="block text-sm text-gray-700 w-24 shrink-0">
            最大羊水深度
          </Text>
          <View className="w-24">
            <Input
              type="digit"
              value={dvp}
              placeholder="--"
              placeholderClass="text-gray-300"
              onInput={(e) => setDvp(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 ml-1 shrink-0">cm</Text>
          <Text className="block text-xs text-gray-400 ml-2 shrink-0">DVP</Text>
        </View>

        <View className="flex flex-row items-center">
          <Text className="block text-sm text-gray-700 w-24 shrink-0">羊水指数</Text>
          <View className="w-24">
            <Input
              type="digit"
              value={afi}
              placeholder="--"
              placeholderClass="text-gray-300"
              onInput={(e) => setAfi(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 ml-1 shrink-0">cm</Text>
          <Text className="block text-xs text-gray-400 ml-2 shrink-0">AFI</Text>
        </View>
      </Card>

      {/* 结果区 */}
      <Card className="p-4">
        <Text className="block text-sm font-semibold text-gray-700 mb-1">评估结果</Text>
        <View className="h-px bg-gray-100 mb-1" />
        {renderResult('dvp')}
        <View className="h-px bg-gray-100" />
        {renderResult('afi')}
      </Card>

      {/* 该孕周羊水参考表 */}
      <View>
        <Text className="block text-center text-base font-semibold text-teal-600 mb-3">
          - 该孕周羊水参考表 -
        </Text>
        {renderTable('dvp')}
        {renderTable('afi')}
      </View>

      {/* 曲线图 */}
      <View>
        <Tabs
          value={chartMetric}
          onValueChange={(v) => {
            if (v) setChartMetric(v as AmnioticMetricKey)
          }}
        >
          <TabsList className="w-full">
            <TabsTrigger value="dvp" className="flex-1 text-sm">
              最大羊水深度
            </TabsTrigger>
            <TabsTrigger value="afi" className="flex-1 text-sm">
              羊水指数
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <Text className="block text-center text-sm font-semibold text-gray-700 my-2">
          {chartMetric === 'dvp' ? '最大羊水深度曲线' : '羊水指数曲线'}
        </Text>
        <AmnioticChart
          metric={chartMetric}
          ga={ga}
          value={metricValue(chartMetric)}
        />
      </View>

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
                {AMNIOTIC_MODEL_NOTE}
              </Text>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="ref">
            <AccordionTrigger className="text-sm text-gray-700">参考文献</AccordionTrigger>
            <AccordionContent>
              {AMNIOTIC_REFERENCES.map((ref, index) => (
                <View key={ref.id} className="mb-2">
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
