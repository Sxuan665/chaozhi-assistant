import { View, Text } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'

export interface ChartLine {
  points: { ga: number; value: number }[]
  color: string
  label: string
}

export interface ChartMarker {
  ga: number
  value: number
  color?: string
}

interface PercentileChartProps {
  lines: ChartLine[]
  markers?: ChartMarker[]
  unit?: string
  gaMin?: number
  gaMax?: number
  height?: number
  compact?: boolean
  chartId?: string
}

const AXIS_LEFT_BASE = 38
const AXIS_BOTTOM = 20
const AXIS_TOP = 8
const AXIS_RIGHT = 8

interface LineSegmentProps {
  x1: number
  y1: number
  x2: number
  y2: number
  color: string
  width?: number
}

/** 用旋转的 View 绘制线段（跨端通用，无需 Canvas） */
function LineSegment({ x1, y1, x2, y2, color, width = 2 }: LineSegmentProps) {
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
        top: y1 - width / 2,
        width: length,
        height: width,
        backgroundColor: color,
        borderRadius: width,
        transform: `rotate(${angle}deg)`,
        transformOrigin: 'left center',
      }}
    />
  )
}

/** 通用百分位曲线图 */
export function PercentileChart({
  lines,
  markers = [],
  unit = '',
  gaMin = 20,
  gaMax = 40,
  height = 200,
  compact = false,
  chartId = 'percentile-chart-box'
}: PercentileChartProps) {
  const [width, setWidth] = React.useState(0)
  // 紧凑模式（缩略图）收窄左侧刻度区，让绘图区更大
  const axisLeft = compact ? 24 : AXIS_LEFT_BASE

  React.useEffect(() => {
    let timer: any = null
    const measure = (retry: number) => {
      const query = Taro.createSelectorQuery()
      query
        .select(`#${chartId}`)
        .boundingClientRect()
        .exec((res: any) => {
          // 小程序端返回数组，H5 端返回单个对象，两端都要兼容
          const rect = Array.isArray(res) ? res[0] : res
          if (rect && rect.width) {
            setWidth(rect.width)
          } else if (retry > 0) {
            timer = setTimeout(() => measure(retry - 1), 120)
          }
        })
    }
    measure(3)
    return () => {
      if (timer) clearTimeout(timer)
    }
  }, [chartId, lines.length])

  const allValues: number[] = []
  lines.forEach((line) => line.points.forEach((p) => allValues.push(p.value)))
  markers.forEach((m) => allValues.push(m.value))

  if (!allValues.length || !width) {
    return (
      <View id={chartId} className="w-full flex items-center justify-center bg-gray-50 rounded-lg">
        <Text className="block text-xs text-gray-400">暂无数据</Text>
      </View>
    )
  }

  let minV = Math.min(...allValues)
  let maxV = Math.max(...allValues)
  if (minV === maxV) {
    minV -= 1
    maxV += 1
  }
  const pad = (maxV - minV) * 0.12
  minV -= pad
  maxV += pad

  const plotW = width - axisLeft - AXIS_RIGHT
  const plotH = height - AXIS_TOP - AXIS_BOTTOM

  const xOf = (ga: number) => axisLeft + ((ga - gaMin) / (gaMax - gaMin)) * plotW
  const yOf = (v: number) => AXIS_TOP + (1 - (v - minV) / (maxV - minV)) * plotH

  const yTicks = [maxV, (maxV + minV) / 2, minV]
  const xTicks: number[] = []
  const step = compact ? 10 : 4
  for (let g = Math.ceil(gaMin / step) * step; g <= gaMax; g += step) xTicks.push(g)

  return (
    <View id={chartId} className="relative w-full" style={{ height }}>
      {/* 横向网格线与 Y 轴刻度 */}
      {yTicks.map((tick, i) => (
        <View key={`y${i}`}>
          <View
            className="absolute"
            style={{
              left: axisLeft,
              top: yOf(tick),
              width: plotW,
              height: 1,
              backgroundColor: '#e5e7eb'
            }}
          />
          <Text
            className="absolute text-gray-400"
            style={{ left: 0, top: yOf(tick) - 8, width: axisLeft - 4, fontSize: compact ? 8 : 10 }}
          >
            {tick.toFixed(tick < 10 ? 2 : 1)}
          </Text>
        </View>
      ))}

      {/* 坐标轴 */}
      <View
        className="absolute bg-gray-300"
        style={{ left: axisLeft, top: AXIS_TOP, width: 1, height: plotH }}
      />
      <View
        className="absolute bg-gray-300"
        style={{ left: axisLeft, top: AXIS_TOP + plotH, width: plotW, height: 1 }}
      />

      {/* X 轴孕周刻度 */}
      {xTicks.map((tick) => (
        <Text
          key={`x${tick}`}
          className="absolute text-gray-400"
          style={{ left: xOf(tick) - 10, top: AXIS_TOP + plotH + 4, width: 24, fontSize: compact ? 8 : 10 }}
        >
          {tick}
        </Text>
      ))}

      {/* 曲线 */}
      {lines.map((line, li) => (
        <View key={`l${li}`}>
          {line.points.slice(0, -1).map((p, i) => (
            <LineSegment
              key={i}
              x1={xOf(p.ga)}
              y1={yOf(p.value)}
              x2={xOf(line.points[i + 1].ga)}
              y2={yOf(line.points[i + 1].value)}
              color={line.color}
            />
          ))}
        </View>
      ))}

      {/* 测量点 */}
      {markers.map((m, i) => (
        <View
          key={`m${i}`}
          className="absolute rounded-full"
          style={{
            left: xOf(m.ga) - 4,
            top: yOf(m.value) - 4,
            width: 8,
            height: 8,
            backgroundColor: m.color || '#0d9488',
            borderWidth: 2,
            borderColor: '#ffffff'
          }}
        />
      ))}

      {/* 图例 */}
      {!compact && (
        <View className="absolute flex flex-row flex-wrap" style={{ left: axisLeft, top: 0 }}>
          {lines.map((line, i) => (
            <View key={`lg${i}`} className="flex flex-row items-center mr-3 mb-1">
              <View
                className="rounded-full"
                style={{ width: 10, height: 3, backgroundColor: line.color, marginRight: 4 }}
              />
              <Text className="block text-gray-500" style={{ fontSize: 10 }}>
                {line.label}
                {unit ? `(${unit})` : ''}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}
