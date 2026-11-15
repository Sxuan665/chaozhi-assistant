import { View, Text } from '@tarojs/components'
import * as React from 'react'
import Taro from '@tarojs/taro'

import {
  type NtCurveStandard,
  NT_CRL_MAX,
  NT_CRL_MIN,
  ntValueAtPercentile,
} from '@/data/nt-curve'

interface NtChartProps {
  curve: NtCurveStandard
  /** 当前实测点（CRL mm、NT mm） */
  point?: { crl: number; nt: number }
}

const CHART_HEIGHT = 250
const AXIS_LEFT = 44
const AXIS_BOTTOM = 38
const AXIS_TOP = 12
const AXIS_RIGHT = 12

const NT_MAX = 4

const LEVELS = [
  { label: '5th', percentile: 5, color: '#1f4e9c' },
  { label: '50th', percentile: 50, color: '#4a9e3f' },
  { label: '95th', percentile: 95, color: '#8b4513' },
  { label: '99th', percentile: 99, color: '#e02020' },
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

export function NtChart({ curve, point }: NtChartProps) {
  const [width, setWidth] = React.useState(0)
  const containerId = 'nt-chart-box'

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
  }, [curve.key])

  const plotWidth = Math.max(width - AXIS_LEFT - AXIS_RIGHT, 10)
  const plotHeight = CHART_HEIGHT - AXIS_TOP - AXIS_BOTTOM

  const toX = (crl: number) =>
    AXIS_LEFT + ((crl - NT_CRL_MIN) / (NT_CRL_MAX - NT_CRL_MIN)) * plotWidth
  const toY = (nt: number) => AXIS_TOP + (1 - nt / NT_MAX) * plotHeight

  // 横轴刻度：每 5mm 一档，避免标签相互重叠
  const crlTicks: number[] = []
  for (let crl = NT_CRL_MIN; crl <= NT_CRL_MAX; crl += 5) crlTicks.push(crl)

  const ntTicks = [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4]

  const hasPoint =
    point &&
    Number.isFinite(point.crl) &&
    Number.isFinite(point.nt) &&
    point.crl >= NT_CRL_MIN &&
    point.crl <= NT_CRL_MAX &&
    point.nt > 0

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
        <Text className="text-xs text-gray-400">纵轴：NT (mm)</Text>
      </View>

      {/* 图表区域 */}
      <View
        id={containerId}
        className="relative bg-white rounded"
        style={{ height: CHART_HEIGHT }}
      >
        {/* 网格与 Y 轴刻度 */}
        {ntTicks.map((value) => {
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
        {crlTicks.map((crl) => (
          <Text
            key={`x-${crl}`}
            className="absolute text-xs text-gray-500"
            style={{
              left: toX(crl) - 12,
              top: CHART_HEIGHT - AXIS_BOTTOM + 4,
              width: 24,
              textAlign: 'center',
            }}
          >
            {crl}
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
          横轴：CRL (mm)
        </Text>

        {/* 百分位曲线 */}
        {LEVELS.map((level) => {
          const segments: LineSegmentProps[] = []
          for (let crl = NT_CRL_MIN; crl < NT_CRL_MAX; crl += 1) {
            segments.push({
              x1: toX(crl),
              y1: toY(ntValueAtPercentile(curve, crl, level.percentile)),
              x2: toX(crl + 1),
              y2: toY(ntValueAtPercentile(curve, crl + 1, level.percentile)),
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
              left: toX(point.crl) - 5,
              top: toY(point.nt) - 5,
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
