import { View, Text } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'

import {
  AMNIOTIC_GA_MAX,
  AMNIOTIC_GA_MIN,
  AMNIOTIC_METRICS,
  AMNIOTIC_PERCENTILE_LEVELS,
  type AmnioticMetricKey,
  amnioticPercentileValue,
} from '@/data/amniotic-fluid'

interface AmnioticChartProps {
  metric: AmnioticMetricKey
  /** 当前孕周（周，含小数） */
  ga?: number | null
  /** 当前测量值 */
  value?: number | null
}

const CHART_HEIGHT = 260
const AXIS_LEFT = 40
const AXIS_BOTTOM = 38
const AXIS_TOP = 12
const AXIS_RIGHT = 12

/** 纵轴上限与步长：AFI 最大 97th 约 24.8 cm，DVP 最大 97th 约 8.8 cm */
const Y_MAX: Record<AmnioticMetricKey, number> = { dvp: 10, afi: 30 }
const Y_STEP: Record<AmnioticMetricKey, number> = { dvp: 2, afi: 5 }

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

export function AmnioticChart({ metric, ga, value }: AmnioticChartProps) {
  const [width, setWidth] = React.useState(0)
  const containerId = 'amniotic-chart-box'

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
  }, [metric])

  const plotWidth = Math.max(width - AXIS_LEFT - AXIS_RIGHT, 10)
  const plotHeight = CHART_HEIGHT - AXIS_TOP - AXIS_BOTTOM
  const yMax = Y_MAX[metric]
  const meta = AMNIOTIC_METRICS[metric]

  const toX = (gaValue: number) =>
    AXIS_LEFT +
    ((gaValue - AMNIOTIC_GA_MIN) / (AMNIOTIC_GA_MAX - AMNIOTIC_GA_MIN)) * plotWidth
  const toY = (v: number) => AXIS_TOP + (1 - v / yMax) * plotHeight

  // 横轴刻度：每 5 周一档，避免标签相互重叠
  const gaTicks: number[] = []
  for (let g = AMNIOTIC_GA_MIN; g <= AMNIOTIC_GA_MAX; g += 5) gaTicks.push(g)
  if (gaTicks[gaTicks.length - 1] !== AMNIOTIC_GA_MAX) gaTicks.push(AMNIOTIC_GA_MAX)

  const yTicks: number[] = []
  for (let v = 0; v <= yMax; v += Y_STEP[metric]) yTicks.push(v)

  const showPoint =
    typeof ga === 'number' &&
    typeof value === 'number' &&
    value > 0 &&
    ga >= AMNIOTIC_GA_MIN &&
    ga <= AMNIOTIC_GA_MAX &&
    value <= yMax

  return (
    <View>
      {/* 图例 */}
      <View className="flex flex-row flex-wrap items-center justify-center gap-3 mb-1">
        {AMNIOTIC_PERCENTILE_LEVELS.map((level) => (
          <View key={level.key} className="flex flex-row items-center gap-1">
            <View
              className="rounded"
              style={{ width: 14, height: 3, backgroundColor: level.color }}
            />
            <Text className="text-xs text-gray-500">{level.label}</Text>
          </View>
        ))}
      </View>

      {/* 纵轴单位说明（独立一行，左对齐，避免与刻度数字重叠） */}
      <View className="flex flex-row items-center justify-start">
        <Text className="text-xs text-gray-400">纵轴：{meta.name} (cm)</Text>
      </View>

      {/* 图表区域 */}
      <View
        id={containerId}
        className="relative bg-white rounded"
        style={{ height: CHART_HEIGHT }}
      >
        {/* 网格与 Y 轴刻度 */}
        {yTicks.map((tick) => {
          const y = toY(tick)
          return (
            <View key={`grid-${tick}`}>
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
                className="absolute text-xs text-gray-500"
                style={{
                  left: 0,
                  top: y - 7,
                  width: AXIS_LEFT - 6,
                  textAlign: 'right',
                }}
              >
                {tick}
              </Text>
            </View>
          )
        })}

        {/* X 轴刻度 */}
        {gaTicks.map((tick) => (
          <Text
            key={`x-${tick}`}
            className="absolute text-xs text-gray-500"
            style={{
              left: toX(tick) - 12,
              top: CHART_HEIGHT - AXIS_BOTTOM + 4,
              width: 24,
              textAlign: 'center',
            }}
          >
            {tick}
          </Text>
        ))}

        {/* X 轴单位（单独一行，位于刻度下方） */}
        <Text
          className="absolute text-xs text-gray-400"
          style={{
            left: AXIS_LEFT,
            top: CHART_HEIGHT - AXIS_BOTTOM + 20,
            width: plotWidth,
            textAlign: 'center',
          }}
        >
          横轴：孕周（周）
        </Text>

        {/* 百分位曲线 */}
        {AMNIOTIC_PERCENTILE_LEVELS.map((level, levelIndex) => {
          const segments: LineSegmentProps[] = []
          for (let g = AMNIOTIC_GA_MIN; g < AMNIOTIC_GA_MAX; g += 0.5) {
            segments.push({
              x1: toX(g),
              y1: toY(amnioticPercentileValue(metric, g, levelIndex)),
              x2: toX(g + 0.5),
              y2: toY(amnioticPercentileValue(metric, g + 0.5, levelIndex)),
              color: level.color,
            })
          }
          return segments.map((seg, i) => (
            <LineSegment key={`${level.key}-${i}`} {...seg} />
          ))
        })}

        {/* 实测点 */}
        {showPoint ? (
          <View
            className="absolute rounded-full"
            style={{
              left: toX(ga as number) - 4,
              top: toY(value as number) - 4,
              width: 8,
              height: 8,
              backgroundColor: '#111827',
              borderRadius: 4,
            }}
          />
        ) : null}
      </View>
    </View>
  )
}
