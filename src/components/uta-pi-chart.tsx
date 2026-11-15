import { View, Text } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'

import {
  type UtaPiCurvePoint,
  UTA_PI_GA_MAX_WEEK,
  UTA_PI_GA_MIN_WEEK,
} from '@/data/uta-pi-curve'

interface UtaPiChartProps {
  points: UtaPiCurvePoint[]
  /** 当前实测点（孕周可为小数，PI 值） */
  point?: { week: number; pi: number }
}

const CHART_HEIGHT = 250
const AXIS_LEFT = 40
const AXIS_BOTTOM = 38
const AXIS_TOP = 12
const AXIS_RIGHT = 12

const PI_MAX = 3

const LEVELS = [
  { label: '5th', key: 'p5' as const, color: '#1f4e9c' },
  { label: '50th', key: 'p50' as const, color: '#4a9e3f' },
  { label: '95th', key: 'p95' as const, color: '#8b4513' },
]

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

export function UtaPiChart({ points, point }: UtaPiChartProps) {
  const [width, setWidth] = React.useState(0)
  const containerId = 'uta-pi-chart-box'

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
  }, [points])

  const plotWidth = Math.max(width - AXIS_LEFT - AXIS_RIGHT, 10)
  const plotHeight = CHART_HEIGHT - AXIS_TOP - AXIS_BOTTOM

  const toX = (week: number) =>
    AXIS_LEFT +
    ((week - UTA_PI_GA_MIN_WEEK) / (UTA_PI_GA_MAX_WEEK - UTA_PI_GA_MIN_WEEK)) * plotWidth
  const toY = (pi: number) => AXIS_TOP + (1 - pi / PI_MAX) * plotHeight

  // 横轴刻度：每 5 周一档，避免标签相互重叠
  const weekTicks: number[] = []
  for (let week = UTA_PI_GA_MIN_WEEK; week <= UTA_PI_GA_MAX_WEEK; week += 5) {
    weekTicks.push(week)
  }
  if (weekTicks[weekTicks.length - 1] !== UTA_PI_GA_MAX_WEEK) {
    weekTicks.push(UTA_PI_GA_MAX_WEEK)
  }

  const piTicks = [0, 0.5, 1, 1.5, 2, 2.5, 3]

  const hasPoint =
    point &&
    Number.isFinite(point.week) &&
    Number.isFinite(point.pi) &&
    point.week >= UTA_PI_GA_MIN_WEEK &&
    point.week <= UTA_PI_GA_MAX_WEEK &&
    point.pi > 0

  return (
    <View>
      {/* 图例 */}
      <View className="flex flex-row flex-wrap items-center justify-center gap-3 mb-1">
        {LEVELS.map((level) => (
          <View key={level.label} className="flex flex-row items-center gap-1">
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
        <Text className="text-xs text-gray-400">纵轴：UtA PI</Text>
      </View>

      {/* 图表区域 */}
      <View
        id={containerId}
        className="relative bg-white rounded"
        style={{ height: CHART_HEIGHT }}
      >
        {/* 网格与 Y 轴刻度 */}
        {piTicks.map((value) => {
          const y = toY(value)
          return (
            <View key={`grid-${value}`}>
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
                  width: AXIS_LEFT - 8,
                  textAlign: 'right',
                }}
              >
                {value % 1 === 0 ? value : value.toFixed(1)}
              </Text>
            </View>
          )
        })}

        {/* X 轴刻度 */}
        {weekTicks.map((week) => (
          <Text
            key={`x-${week}`}
            className="absolute text-xs text-gray-500"
            style={{
              left: toX(week) - 12,
              top: CHART_HEIGHT - AXIS_BOTTOM + 4,
              width: 24,
              textAlign: 'center',
            }}
          >
            {week}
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
        {LEVELS.map((level) => {
          const segments: LineSegmentProps[] = []
          for (let i = 0; i < points.length - 1; i++) {
            segments.push({
              x1: toX(points[i].week),
              y1: toY(points[i][level.key]),
              x2: toX(points[i + 1].week),
              y2: toY(points[i + 1][level.key]),
              color: level.color,
            })
          }
          return segments.map((seg, i) => (
            <LineSegment key={`${level.label}-${i}`} {...seg} />
          ))
        })}

        {/* 实测点 */}
        {hasPoint && point && (
          <View
            className="absolute rounded-full"
            style={{
              left: toX(point.week) - 5,
              top: toY(point.pi) - 5,
              width: 10,
              height: 10,
              backgroundColor: '#111827',
              borderRadius: 5,
            }}
          />
        )}
      </View>
    </View>
  )
}
