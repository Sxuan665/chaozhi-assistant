import { View, Text } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'

import {
  type BoneMetric,
  BONE_PERCENTILE_LEVELS,
  boneValueAtZ,
} from '@/data/bone-curves'

interface BoneChartProps {
  metric: BoneMetric
  /** 当前指标下的实测点 */
  points?: Array<{ ga: number; value: number }>
}

const CHART_HEIGHT = 260
const AXIS_LEFT = 40
const AXIS_BOTTOM = 38
const AXIS_TOP = 12
const AXIS_RIGHT = 12

const GA_MIN = 14
const GA_MAX = 41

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

export function BoneChart({ metric, points }: BoneChartProps) {
  const [width, setWidth] = React.useState(0)
  const containerId = 'bone-chart-box'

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
  }, [metric.key])

  const plotWidth = Math.max(width - AXIS_LEFT - AXIS_RIGHT, 10)
  const plotHeight = CHART_HEIGHT - AXIS_TOP - AXIS_BOTTOM

  // 纵轴上限：取该指标 41 周的 97th 百分位，向上取整到 10 的倍数
  const max97 = boneValueAtZ(metric, GA_MAX, 1.8808)
  const yMax = Math.max(Math.ceil(max97 / 10) * 10, 20)

  const toX = (ga: number) =>
    AXIS_LEFT + ((ga - GA_MIN) / (GA_MAX - GA_MIN)) * plotWidth
  const toY = (value: number) => AXIS_TOP + (1 - value / yMax) * plotHeight

  // 横轴刻度：每 4 周一档，避免标签相互重叠
  const gaTicks: number[] = []
  for (let ga = GA_MIN; ga <= GA_MAX; ga += 4) gaTicks.push(ga)
  if (gaTicks[gaTicks.length - 1] !== GA_MAX) gaTicks.push(GA_MAX)

  // 纵轴刻度：按量级选择步长
  const yStep = yMax <= 30 ? 5 : yMax <= 60 ? 10 : 20
  const yTicks: number[] = []
  for (let v = 0; v <= yMax; v += yStep) yTicks.push(v)

  return (
    <View>
      {/* 图例 */}
      <View className="flex flex-row flex-wrap items-center justify-center gap-3 mb-1">
        {BONE_PERCENTILE_LEVELS.map((level) => (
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
        <Text className="text-xs text-gray-400">纵轴：{metric.name} (mm)</Text>
      </View>

      {/* 图表区域 */}
      <View
        id={containerId}
        className="relative bg-white rounded"
        style={{ height: CHART_HEIGHT }}
      >
        {/* 网格与 Y 轴刻度 */}
        {yTicks.map((value) => {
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
                  width: AXIS_LEFT - 6,
                  textAlign: 'right',
                }}
              >
                {value}
              </Text>
            </View>
          )
        })}

        {/* X 轴刻度 */}
        {gaTicks.map((ga) => (
          <Text
            key={`x-${ga}`}
            className="absolute text-xs text-gray-500"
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
        {BONE_PERCENTILE_LEVELS.map((level) => {
          const segments: LineSegmentProps[] = []
          for (let ga = GA_MIN; ga < GA_MAX; ga += 0.5) {
            segments.push({
              x1: toX(ga),
              y1: toY(boneValueAtZ(metric, ga, level.z)),
              x2: toX(ga + 0.5),
              y2: toY(boneValueAtZ(metric, ga + 0.5, level.z)),
              color: level.color,
            })
          }
          return segments.map((seg, i) => (
            <LineSegment key={`${level.label}-${i}`} {...seg} />
          ))
        })}

        {/* 实测点 */}
        {(points || []).map((point, index) =>
          point.value > 0 &&
          point.ga >= GA_MIN &&
          point.ga <= GA_MAX &&
          point.value <= yMax ? (
            <View
              key={`pt-${index}`}
              className="absolute rounded-full"
              style={{
                left: toX(point.ga) - 4,
                top: toY(point.value) - 4,
                width: 8,
                height: 8,
                backgroundColor: '#111827',
                borderRadius: 4,
              }}
            />
          ) : null
        )}
      </View>
    </View>
  )
}
