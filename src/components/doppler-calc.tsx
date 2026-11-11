import { View, Text, ScrollView } from '@tarojs/components'
import * as React from 'react'

import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PercentileChart, type ChartLine, type ChartMarker } from '@/components/percentile-chart'
import {
  DOPPLER_METRICS,
  type DopplerMetricDef,
  evalDopplerMetric,
  interpolateCurve
} from '@/data/doppler-curves'

const GA_MIN = 20
const GA_MAX = 40

/** 按孕周采样曲线点，得到更平滑的折线 */
function sampleCurve(metric: DopplerMetricDef, pick: 'p5' | 'p50' | 'p95') {
  const points: { ga: number; value: number }[] = []
  for (let ga = GA_MIN; ga <= GA_MAX; ga += 1) {
    const p = interpolateCurve(metric.curve, ga)
    if (p) points.push({ ga, value: p[pick] })
  }
  return points
}

const JUDGE_STYLE = {
  normal: { box: 'bg-emerald-50', text: 'text-emerald-700', label: '正常' },
  warn: { box: 'bg-amber-50', text: 'text-amber-700', label: '关注' },
  alert: { box: 'bg-red-50', text: 'text-red-700', label: '异常' }
} as const

export function DopplerCalc() {
  const [weeks, setWeeks] = React.useState('')
  const [days, setDays] = React.useState('')
  const [metricKey, setMetricKey] = React.useState(DOPPLER_METRICS[0].key)
  /** metricKey -> paramKey -> 输入值 */
  const [inputs, setInputs] = React.useState<Record<string, Record<string, string>>>({})

  const ga = React.useMemo(() => {
    const w = Number(weeks)
    const d = Number(days)
    if (!Number.isFinite(w) || w <= 0) return null
    return w * 7 + (Number.isFinite(d) && d > 0 ? d : 0)
  }, [weeks, days])

  const setInput = (metric: string, param: string, value: string) => {
    setInputs((prev) => ({
      ...prev,
      [metric]: { ...(prev[metric] || {}), [param]: value }
    }))
  }

  /** 计算所有指标的结果 */
  const results = React.useMemo(() => {
    const map: Record<string, ReturnType<typeof evalDopplerMetric>> = {}
    DOPPLER_METRICS.forEach((metric) => {
      const raw = inputs[metric.key] || {}
      const values: Record<string, number> = {}
      metric.params.forEach((p) => {
        const v = Number(raw[p.key])
        if (Number.isFinite(v)) values[p.key] = v
      })
      map[metric.key] = ga ? evalDopplerMetric(metric, values, ga) : null
    })
    return map
  }, [inputs, ga])

  const current = DOPPLER_METRICS.find((m) => m.key === metricKey) || DOPPLER_METRICS[0]
  const currentResult = results[current.key]

  /** 当前指标曲线 */
  const currentLines: ChartLine[] = [
    { points: sampleCurve(current, 'p95'), color: '#dc2626', label: '95th' },
    { points: sampleCurve(current, 'p50'), color: '#0d9488', label: '50th' },
    { points: sampleCurve(current, 'p5'), color: '#2563eb', label: '5th' }
  ]
  const currentMarkers: ChartMarker[] =
    currentResult && ga ? [{ ga, value: currentResult.value, color: '#f59e0b' }] : []

  const references = Array.from(new Set(DOPPLER_METRICS.map((m) => m.reference)))

  return (
    <View>
      {/* 孕周输入 */}
      <Card className="p-4 mb-3">
        <View className="flex flex-row items-center">
          <Text className="block text-sm font-medium text-gray-700">孕周</Text>
          <View className="w-16 ml-3">
            <Input
              type="number"
              value={weeks}
              placeholder="周"
              onInput={(e) => setWeeks(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 ml-2">周</Text>
          <View className="w-14 ml-3">
            <Input
              type="number"
              value={days}
              placeholder="天"
              onInput={(e) => setDays(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 ml-2">天</Text>
          {ga ? (
            <Text className="block text-xs text-teal-600 ml-auto">{ga} 天</Text>
          ) : (
            <Text className="block text-xs text-gray-400 ml-auto">请输入孕周</Text>
          )}
        </View>
      </Card>

      {/* 指标切换 */}
      <ScrollView scrollX className="w-full mb-3" enhanced showScrollbar={false}>
        <View className="flex flex-row gap-2 whitespace-nowrap">
          {DOPPLER_METRICS.map((metric) => (
            <View
              key={metric.key}
              className={
                metricKey === metric.key
                  ? 'flex-shrink-0 whitespace-nowrap bg-teal-600 rounded-lg px-3 py-2'
                  : 'flex-shrink-0 whitespace-nowrap bg-gray-100 rounded-lg px-3 py-2'
              }
              onClick={() => setMetricKey(metric.key)}
            >
              <Text
                className={
                  metricKey === metric.key
                    ? 'block text-xs text-white font-medium'
                    : 'block text-xs text-gray-600'
                }
              >
                {metric.shortName}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* 测量输入与结果 */}
      <Card className="p-4 mb-3">
        <View className="flex flex-row items-center mb-1">
          <Text className="block text-base font-semibold text-gray-800">{current.name}</Text>
          <Text className="block text-xs text-gray-400 ml-2">{current.shortName}</Text>
        </View>
        <Text className="block text-xs text-gray-500 mb-3">{current.desc}</Text>

        {current.params.map((param) => (
          <View key={param.key} className="flex flex-row items-center mb-3">
            <Text className="block text-sm text-gray-600 w-40 shrink-0">{param.label}</Text>
            <View className="w-28 ml-2">
              <Input
                type="digit"
                value={(inputs[current.key] || {})[param.key] || ''}
                placeholder="--"
                onInput={(e) => setInput(current.key, param.key, e.detail.value)}
              />
            </View>
            <Text className="block text-xs text-gray-400 ml-2 w-10 shrink-0">{param.unit}</Text>
          </View>
        ))}

        {currentResult ? (
          <View>
            <View className="flex flex-row items-center bg-teal-50 rounded-lg p-3 mb-2">
              <View className="flex flex-col">
                <Text className="block text-xs text-gray-500">百分位</Text>
                <Text className="block text-2xl font-bold text-teal-700">
                  {currentResult.percentile.toFixed(1)}
                </Text>
              </View>
              <View className="flex flex-col ml-6">
                <Text className="block text-xs text-gray-500">Z-Score</Text>
                <Text className="block text-2xl font-bold text-gray-700">
                  {currentResult.z >= 0 ? '+' : ''}
                  {currentResult.z.toFixed(2)}
                </Text>
              </View>
              <View className="flex flex-col ml-auto items-end">
                <Text className="block text-xs text-gray-500">测量值</Text>
                <Text className="block text-2xl font-bold text-gray-800">
                  {currentResult.value.toFixed(2)}
                  {current.unit ? ` ${current.unit}` : ''}
                </Text>
              </View>
            </View>

            <View className="flex flex-row items-center justify-between bg-gray-50 rounded-lg px-3 py-2 mb-2">
              <Text className="block text-xs text-gray-500">5th 参考值</Text>
              <Text className="block text-sm font-medium text-gray-700">
                {currentResult.p5.toFixed(2)}
                {current.unit ? ` ${current.unit}` : ''}
              </Text>
            </View>
            <View className="flex flex-row items-center justify-between bg-gray-50 rounded-lg px-3 py-2 mb-2">
              <Text className="block text-xs text-gray-500">50th 中位值</Text>
              <Text className="block text-sm font-medium text-gray-700">
                {currentResult.p50.toFixed(2)}
                {current.unit ? ` ${current.unit}` : ''}
              </Text>
            </View>
            <View className="flex flex-row items-center justify-between bg-gray-50 rounded-lg px-3 py-2 mb-3">
              <Text className="block text-xs text-gray-500">95th 参考值</Text>
              <Text className="block text-sm font-medium text-gray-700">
                {currentResult.p95.toFixed(2)}
                {current.unit ? ` ${current.unit}` : ''}
              </Text>
            </View>

            <View className={`rounded-lg p-3 ${JUDGE_STYLE[currentResult.judge.level].box}`}>
              <Text
                className={`block text-sm font-medium ${JUDGE_STYLE[currentResult.judge.level].text}`}
              >
                {JUDGE_STYLE[currentResult.judge.level].label}：{currentResult.judge.text}
              </Text>
            </View>
          </View>
        ) : (
          <View className="bg-gray-50 rounded-lg p-4">
            <Text className="block text-sm text-gray-400">
              请输入孕周与{current.params.length > 1 ? '各项测量值' : '测量值'}，自动计算百分位
            </Text>
          </View>
        )}
      </Card>

      {/* 当前指标曲线 */}
      <Card className="p-4 mb-3">
        <Text className="block text-sm font-semibold text-gray-800 mb-2">
          {current.shortName} 百分位曲线
        </Text>
        <PercentileChart
          lines={currentLines}
          markers={currentMarkers}
          unit={current.unit}
          gaMin={GA_MIN}
          gaMax={GA_MAX}
          height={210}
          chartId={`doppler-chart-${current.key}`}
        />
      </Card>

      {/* 各指标曲线一览 */}
      <Card className="p-3 mb-3">
        <Text className="block text-gray-700 font-medium" style={{ fontSize: 12 }}>
          各指标曲线
        </Text>
        <Text className="block text-gray-400" style={{ fontSize: 10 }}>
          点击卡片可切换上方主图
        </Text>
        <View className="flex flex-row flex-wrap mt-1">
          {DOPPLER_METRICS.map((metric) => {
            const result = results[metric.key]
            const lines: ChartLine[] = [
              { points: sampleCurve(metric, 'p95'), color: '#dc2626', label: '95th' },
              { points: sampleCurve(metric, 'p50'), color: '#0d9488', label: '50th' },
              { points: sampleCurve(metric, 'p5'), color: '#2563eb', label: '5th' }
            ]
            const markers: ChartMarker[] =
              result && ga ? [{ ga, value: result.value, color: '#f59e0b' }] : []
            return (
              <View
                key={metric.key}
                className={
                  metricKey === metric.key
                    ? 'w-1/3 pl-1 pr-1 mb-1 rounded bg-teal-50 p-1'
                    : 'w-1/3 pl-1 pr-1 mb-1 rounded bg-white p-1'
                }
                onClick={() => setMetricKey(metric.key)}
              >
                <View className="flex flex-row items-center justify-between">
                  <Text className="block text-gray-700" style={{ fontSize: 10 }}>
                    {metric.shortName}
                  </Text>
                  {result ? (
                    <Text className="block text-teal-600" style={{ fontSize: 10 }}>
                      {result.percentile.toFixed(0)}th
                    </Text>
                  ) : null}
                </View>
                <PercentileChart
                  lines={lines}
                  markers={markers}
                  gaMin={GA_MIN}
                  gaMax={GA_MAX}
                  height={52}
                  compact
                  chartId={`doppler-mini-${metric.key}`}
                />
              </View>
            )
          })}
        </View>
      </Card>

      {/* 参考文献 */}
      <Card className="p-4 mb-4">
        <Text className="block text-sm font-semibold text-gray-800 mb-2">参考文献</Text>
        {references.map((ref, i) => (
          <Text key={i} className="block text-xs text-gray-500 mb-1 leading-relaxed">
            {i + 1}. {ref}
          </Text>
        ))}
      </Card>
    </View>
  )
}
