import { View, Text } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'

import {
  type GrowthCurveStandard,
  type GrowthMetric,
  type GrowthRecord,
  PERCENTILE_LEVELS,
  valueAtPercentile,
} from '@/data/growth-curves'

interface GrowthChartProps {
  curve: GrowthCurveStandard
  metric: GrowthMetric
  records: GrowthRecord[]
  unit: string
  /** 孕周显示范围，缺省 16 ~ 40 周 */
  gaMin?: number
  gaMax?: number
}

const GA_MIN = 16
const GA_MAX = 40
const CHART_HEIGHT = 220
const AXIS_LEFT = 42
const AXIS_BOTTOM = 22
const AXIS_TOP = 10
const AXIS_RIGHT = 10

interface LineSegmentProps {
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
}

/** 用旋转的 View 绘制线段（跨端通用，无需 Canvas） */
function LineSegment({ x1, y1, x2, y2, color }: LineSegmentProps) {
  const dx = x2 - x1
  const dy = y2 - y1
  const length = Math.sqrt(dx * dx + dy * dy)
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI
  if (length <= 0) return null
  return (
    <View
      style={{
        position: 'absolute',
        left: x1,
        top: y1 - 1,
        width: length,
        height: 2,
        backgroundColor: color,
        borderRadius: 1,
        transform: `rotate(${angle}deg)`,
        transformOrigin: 'left center',
      }}
    />
  )
}

export function GrowthChart({ curve, metric, records, unit, gaMin = GA_MIN, gaMax = GA_MAX }: GrowthChartProps) {
  const [width, setWidth] = React.useState(0)
  const containerId = 'growth-chart-box'

  React.useEffect(() => {
    const query = Taro.createSelectorQuery()
    query
      .select(`#${containerId}`)
      .boundingClientRect()
      .exec((res: any) => {
        // 小程序端返回数组，H5 端返回单个对象，两端都要兼容
        const rect = Array.isArray(res) ? res[0] : res
        if (rect && rect.width) setWidth(rect.width)
      })
  }, [curve.key, metric, gaMin, gaMax])

  const plotWidth = Math.max(width - AXIS_LEFT - AXIS_RIGHT, 10)
  const plotHeight = CHART_HEIGHT - AXIS_TOP - AXIS_BOTTOM

  // y 轴范围：取 5th ~ 95th 的最小最大值
  let minValue = Number.POSITIVE_INFINITY
  let maxValue = Number.NEGATIVE_INFINITY
  for (let ga = gaMin; ga <= gaMax; ga += 1) {
    const low = valueAtPercentile(curve, metric, ga, PERCENTILE_LEVELS[0].z)
    const high = valueAtPercentile(curve, metric, ga, PERCENTILE_LEVELS[4].z)
    if (low < minValue) minValue = low
    if (high > maxValue) maxValue = high
  }
  records.forEach((r) => {
    const v = r[metric]
    if (typeof v === 'number' && v > 0) {
      if (v < minValue) minValue = v
      if (v > maxValue) maxValue = v
    }
  })
  if (!Number.isFinite(minValue) || !Number.isFinite(maxValue)) {
    minValue = 0
    maxValue = 100
  }
  const span = maxValue - minValue || 1
  minValue -= span * 0.08
  maxValue += span * 0.08

  const toX = (ga: number) => AXIS_LEFT + ((ga - gaMin) / (gaMax - gaMin)) * plotWidth
  const toY = (value: number) =>
    AXIS_TOP + (1 - (value - minValue) / (maxValue - minValue)) * plotHeight

  const gaTicks = Array.from({ length: 7 }, (_, i) =>
    Math.round(gaMin + ((gaMax - gaMin) / 6) * i)
  )
  const valueTicks = [0, 0.25, 0.5, 0.75, 1].map(
    (ratio) => minValue + (maxValue - minValue) * ratio
  )

  return (
    <View>
      {/* 图例 */}
      <View className="flex flex-row flex-wrap items-center justify-center gap-3 mb-2">
        {PERCENTILE_LEVELS.map((level) => (
          <View key={level.label} className="flex flex-row items-center gap-1">
            <View
              className="rounded"
              style={{ width: 14, height: 3, backgroundColor: level.color }}
            />
            <Text className="text-xs text-gray-500">{level.label}</Text>
          </View>
        ))}
      </View>

      {/* 图表区域 */}
      <View
        id={containerId}
        className="relative bg-white rounded"
        style={{ height: CHART_HEIGHT }}
      >
        {/* 网格与刻度 */}
        {valueTicks.map((value, i) => {
          const y = toY(value)
          return (
            <View key={`grid-${i}`}>
              <View
                className="absolute"
                style={{
                  left: AXIS_LEFT,
                  top: y,
                  width: plotWidth,
                  height: 1,
                  backgroundColor: '#e5e7eb',
                }}
              />
              <Text
                className="absolute text-xs text-gray-400"
                style={{
                  left: 0,
                  top: y - 8,
                  width: AXIS_LEFT - 4,
                  textAlign: 'right',
                }}
              >
                {Math.round(value)}
              </Text>
            </View>
          )
        })}

        {/* X 轴刻度 */}
        {gaTicks.map((ga) => (
          <Text
            key={`x-${ga}`}
            className="absolute text-xs text-gray-400"
            style={{
              left: toX(ga) - 12,
              top: CHART_HEIGHT - AXIS_BOTTOM + 4,
              width: 24,
              textAlign: 'center',
            }}
          >
            {ga}
          </Text>
        ))}
        <Text
          className="absolute text-xs text-gray-400"
          style={{ left: AXIS_LEFT, top: CHART_HEIGHT - AXIS_BOTTOM + 4, width: 40 }}
        >
          孕周
        </Text>
        <Text
          className="absolute text-xs text-gray-400"
          style={{ left: 0, top: 0, width: AXIS_LEFT - 4, textAlign: 'right' }}
        >
          {unit}
        </Text>

        {/* 百分位曲线 */}
        {PERCENTILE_LEVELS.map((level) => {
          const segments: LineSegmentProps[] = []
          for (let ga = gaMin; ga < gaMax; ga += 2) {
            const v1 = valueAtPercentile(curve, metric, ga, level.z)
            const v2 = valueAtPercentile(curve, metric, ga + 2, level.z)
            segments.push({
              x1: toX(ga),
              y1: toY(v1),
              x2: toX(ga + 2),
              y2: toY(v2),
              color: level.color,
            })
          }
          return segments.map((seg, i) => <LineSegment key={`${level.label}-${i}`} {...seg} />)
        })}

        {/* 已记录的数据点 */}
        {records.map((record) => {
          const value = record[metric]
          if (typeof value !== 'number' || value <= 0) return null
          return (
            <View
              key={`point-${record.id}-${metric}`}
              className="absolute rounded-full"
              style={{
                left: toX(record.ga) - 4,
                top: toY(value) - 4,
                width: 8,
                height: 8,
                backgroundColor: record.color || '#dc2626',
                borderRadius: 4,
              }}
            />
          )
        })}
      </View>
    </View>
  )
}
