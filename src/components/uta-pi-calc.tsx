import { View, Text } from '@tarojs/components'
import * as React from 'react'
import { Trash2 } from 'lucide-react-taro'

import { UtaPiChart } from '@/components/uta-pi-chart'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  UTA_PI_GA_MAX_WEEK,
  UTA_PI_GA_MIN_WEEK,
  UTA_PI_MODEL_NOTE,
  UTA_PI_REFERENCE,
  utaPiCurvePoints,
  utaPiPercentile,
  utaPiPercentiles,
} from '@/data/uta-pi-curve'

function toNumber(raw: string): number {
  const n = parseFloat(raw)
  return Number.isNaN(n) ? 0 : n
}

function formatPi(value: number | null): string {
  if (value === null) return '0'
  return value.toFixed(2)
}

export function UtaPiCalc() {
  const [gaWeek, setGaWeek] = React.useState('')
  const [gaDay, setGaDay] = React.useState('')
  const [pi, setPi] = React.useState('')
  const [openItems, setOpenItems] = React.useState<string[]>(['ref'])

  const weekNum = toNumber(gaWeek)
  const dayNum = toNumber(gaDay)
  const piNum = toNumber(pi)

  const hasGa =
    weekNum >= UTA_PI_GA_MIN_WEEK &&
    weekNum <= UTA_PI_GA_MAX_WEEK &&
    dayNum >= 0 &&
    dayNum <= 6 &&
    gaWeek !== ''

  const days = weekNum * 7 + dayNum
  const hasPi = piNum > 0 && pi !== ''

  const percentile = hasGa && hasPi ? utaPiPercentile(days, piNum) : null
  const refValues = hasGa ? utaPiPercentiles(days) : null

  const isAbnormal = percentile !== null && (percentile >= 95 || percentile <= 5)

  const curvePoints = React.useMemo(() => utaPiCurvePoints(), [])

  const handleClear = () => {
    setGaWeek('')
    setGaDay('')
    setPi('')
  }

  return (
    <View className="flex flex-col gap-3">
      {/* 输入区 */}
      <Card className="p-4">
        <View className="flex flex-row items-center justify-between mb-3">
          <Text className="block text-sm font-semibold text-teal-700 flex-1">
            子宫动脉搏动指数（UtA PI）
          </Text>
          <Button variant="ghost" size="icon" onClick={handleClear}>
            <Trash2 size={18} color="#dc2626" />
          </Button>
        </View>

        <View className="flex flex-row items-center gap-2 mb-3">
          <Text className="block text-sm text-gray-700 w-24 shrink-0">测量孕周：</Text>
          <View className="w-16">
            <Input
              type="number"
              value={gaWeek}
              placeholder="周"
              placeholderClass="text-gray-300"
              onInput={(e) => setGaWeek(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 w-6 shrink-0">周</Text>
          <View className="w-16">
            <Input
              type="number"
              value={gaDay}
              placeholder="天"
              placeholderClass="text-gray-300"
              onInput={(e) => setGaDay(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 w-6 shrink-0">天</Text>
        </View>

        <View className="flex flex-row items-center gap-2">
          <Text className="block text-sm text-gray-700 w-24 shrink-0">测量值：</Text>
          <View className="w-24">
            <Input
              type="digit"
              value={pi}
              placeholder="0"
              placeholderClass="text-gray-300"
              onInput={(e) => setPi(e.detail.value)}
            />
          </View>
          <Text className="block text-xs text-gray-400 w-8 shrink-0">PI</Text>
        </View>

        {gaWeek !== '' && !hasGa && (
          <Text className="block text-xs text-red-500 mt-2">
            孕周需在 {UTA_PI_GA_MIN_WEEK} 周 ~ {UTA_PI_GA_MAX_WEEK} 周 +6 天之间
          </Text>
        )}
      </Card>

      {/* 结果卡片 */}
      <Card className="p-4 shadow-sm">
        <View className="flex flex-row items-center justify-center gap-2">
          <Text className="block text-xs text-gray-500">UtA PI测量值对应百分位点：</Text>
          <Text
            className={
              isAbnormal
                ? 'block text-2xl font-bold text-red-600'
                : 'block text-2xl font-bold text-teal-700'
            }
          >
            {percentile === null ? '0' : percentile.toFixed(1)}
          </Text>
          <Text className="block text-xs text-gray-500">%</Text>
        </View>

        <Text className="block text-center text-sm font-semibold text-blue-600 mt-4">
          - 该孕周对应 -
        </Text>

        <View className="flex flex-col gap-2 mt-3">
          <View className="flex flex-row items-center justify-center gap-2">
            <Text className="block text-xs text-gray-500 w-40 text-right">UtA PI第5百分位数：</Text>
            <Text className="block text-sm font-medium text-gray-700 w-24 text-center">
              {formatPi(refValues ? refValues.p5 : null)}
            </Text>
            <Text className="block text-xs text-gray-400 w-8 shrink-0" />
          </View>
          <View className="flex flex-row items-center justify-center gap-2">
            <Text className="block text-xs text-gray-500 w-40 text-right">
              UtA PI第50百分位数：
            </Text>
            <Text className="block text-sm font-medium text-gray-700 w-24 text-center">
              {formatPi(refValues ? refValues.p50 : null)}
            </Text>
            <Text className="block text-xs text-gray-400 w-8 shrink-0" />
          </View>
          <View className="flex flex-row items-center justify-center gap-2">
            <Text className="block text-xs text-gray-500 w-40 text-right">
              UtA PI第95百分位数：
            </Text>
            <Text className="block text-sm font-medium text-gray-700 w-24 text-center">
              {formatPi(refValues ? refValues.p95 : null)}
            </Text>
            <Text className="block text-xs text-gray-400 w-8 shrink-0" />
          </View>
        </View>
      </Card>

      {/* 提示 */}
      <View className="bg-amber-50 border border-amber-200 rounded-lg p-3">
        <Text className="block text-xs text-orange-600 leading-relaxed">
          注：当UtA PI≥95th百分位数时，提示子宫动脉阻力升高，建议结合孕周、胎儿生长及母体血压综合评估，必要时转诊至产前诊断中心或胎儿医学中心。
        </Text>
        <Text className="block text-xs text-amber-700 mt-1 leading-relaxed">
          判读要点：UtA PI 随孕周进行性下降（11 周中位约 1.79，34 周约 0.70，41 周约 0.65），必须按孕周判读，不宜跨孕周直接比较。
        </Text>
      </View>

      {/* UtA PI 曲线 */}
      <Card className="p-4">
        <Text className="block text-center text-sm font-semibold text-gray-700 mb-2">
          UtA PI 曲线
        </Text>
        <UtaPiChart
          points={curvePoints}
          point={
            hasGa && hasPi ? { week: weekNum + dayNum / 7, pi: piNum } : undefined
          }
        />
      </Card>

      {/* 参考文献 */}
      <Card className="p-4">
        <Accordion
          type="multiple"
          value={openItems}
          onValueChange={(v) => setOpenItems(Array.isArray(v) ? v : [v])}
        >
          <AccordionItem value="ref">
            <AccordionTrigger className="text-sm text-gray-700">参考文献</AccordionTrigger>
            <AccordionContent>
              <View className="flex flex-col gap-2">
                <View className="flex flex-col">
                  <Text className="block text-xs font-medium text-gray-700">
                    子宫动脉平均搏动指数孕周参考范围（Gómez 2008）
                  </Text>
                  <Text className="block text-xs text-gray-500 leading-relaxed">
                    {UTA_PI_REFERENCE}
                  </Text>
                </View>
                <View className="flex flex-col">
                  <Text className="block text-xs font-medium text-gray-700">
                    子宫动脉多普勒评估实践建议（FIGO 2019 共识）
                  </Text>
                  <Text className="block text-xs text-gray-500 leading-relaxed">
                    Alfirevic Z, Bilano CM, Zaragoza E, et al. Doppler uterine artery waveform
                    analysis in the assessment of growth restriction. Ultrasound Obstet Gynecol.
                    2020;55(1):137-143.
                  </Text>
                </View>
                <Text className="block text-xs text-gray-400 leading-relaxed">
                  {UTA_PI_MODEL_NOTE}
                </Text>
              </View>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Card>
    </View>
  )
}
