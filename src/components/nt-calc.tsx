import { View, Text } from '@tarojs/components'
import * as React from 'react'
import { Trash2 } from 'lucide-react-taro'

import { NtChart } from '@/components/nt-chart'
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
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  NT_CRL_MAX,
  NT_CRL_MIN,
  NT_CURVE_STANDARDS,
  crlToGaText,
  getNtCurve,
  ntPercentileOf,
  ntPercentileValues,
} from '@/data/nt-curve'

function toNumber(raw: string): number {
  const n = parseFloat(raw)
  return Number.isNaN(n) ? 0 : n
}

function formatMm(value: number | null): string {
  if (value === null) return '0'
  return value.toFixed(2)
}

export function NtCalc() {
  const [curveKey, setCurveKey] = React.useState('fmf')
  const [crl, setCrl] = React.useState('')
  const [nt, setNt] = React.useState('')
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const [openItems, setOpenItems] = React.useState<string[]>(['ref'])

  const curve = getNtCurve(curveKey)
  const crlNum = toNumber(crl)
  const ntNum = toNumber(nt)

  const hasCrl = crlNum >= NT_CRL_MIN && crlNum <= NT_CRL_MAX
  const hasNt = ntNum > 0

  const percentile = hasCrl && hasNt ? ntPercentileOf(curve, crlNum, ntNum) : null
  const refValues = hasCrl ? ntPercentileValues(curve, crlNum) : null

  const isAbnormal = percentile !== null && (percentile >= 95 || percentile <= 5)

  const handleClear = () => {
    setCrl('')
    setNt('')
  }

  return (
    <View className="flex flex-col gap-3">
      {/* 参考标准切换 */}
      <View className="bg-teal-50 border border-teal-200 rounded-lg p-3">
        <View className="flex flex-row items-center justify-between">
          <View className="flex-row items-center flex-1">
            <Text className="block text-xs text-teal-700 shrink-0">参考标准：</Text>
            <Text className="block text-sm font-semibold text-teal-800 ml-1">
              {curve.name}
            </Text>
          </View>
          <Text
            className="block text-xs text-teal-600 shrink-0 ml-2"
            onClick={() => setPickerOpen(true)}
          >
            点击切换
          </Text>
        </View>
        <Text className="block text-xs text-teal-600 mt-1">{curve.note}</Text>
      </View>

      {/* 输入区 */}
      <Card className="p-4">
        <View className="flex flex-row items-center gap-2 mb-3">
          <Text className="block text-base text-gray-700 flex-1">头臀径(CRL)测量值：</Text>
          <View className="w-24">
            <Input
              type="digit"
              value={crl}
              placeholder="0"
              placeholderClass="text-gray-300"
              onInput={(e) => setCrl(e.detail.value)}
            />
          </View>
          <Text className="block text-base text-gray-700 w-8 shrink-0">mm</Text>
          <Button variant="ghost" size="icon" onClick={handleClear}>
            <Trash2 size={18} color="#dc2626" />
          </Button>
        </View>
        <View className="flex flex-row items-center gap-2">
          <Text className="block text-base text-gray-700 flex-1">NT测量值：</Text>
          <View className="w-24">
            <Input
              type="digit"
              value={nt}
              placeholder="0"
              placeholderClass="text-gray-300"
              onInput={(e) => setNt(e.detail.value)}
            />
          </View>
          <Text className="block text-base text-gray-700 w-8 shrink-0">mm</Text>
        </View>
        {!hasCrl && crl !== '' && (
          <Text className="block text-xs text-red-500 mt-2">
            CRL 需在 {NT_CRL_MIN}-{NT_CRL_MAX} mm 之间（11-13 周+6 天）
          </Text>
        )}
      </Card>

      {/* 结果卡片 */}
      <Card className="p-4 shadow-sm">
        <View className="flex flex-row items-center justify-center gap-2">
          <Text className="block text-base text-gray-800">NT测量值对应百分位点：</Text>
          <Text
            className={
              isAbnormal
                ? 'block text-2xl font-semibold text-red-600'
                : 'block text-2xl font-semibold text-teal-600'
            }
          >
            {percentile === null ? '0' : percentile.toFixed(1)}
          </Text>
          <Text className="block text-base text-gray-800">%</Text>
        </View>

        <Text className="block text-center text-base text-blue-600 mt-4">- CRL对应 -</Text>

        <View className="flex flex-col gap-2 mt-3">
          <View className="flex flex-row items-center justify-center gap-2">
            <Text className="block text-base text-gray-800 w-40 text-right">CRL对应孕周：</Text>
            <Text className="block text-lg font-semibold text-blue-600 w-24 text-center">
              {hasCrl ? crlToGaText(crlNum) : '—'}
            </Text>
            <Text className="block text-base text-gray-800 w-8 shrink-0" />
          </View>
          <View className="flex flex-row items-center justify-center gap-2">
            <Text className="block text-base text-gray-800 w-40 text-right">NT第50百分位数：</Text>
            <Text className="block text-xl font-semibold text-blue-600 w-24 text-center">
              {formatMm(refValues ? refValues.p50 : null)}
            </Text>
            <Text className="block text-base text-gray-800 w-8 shrink-0">mm</Text>
          </View>
          <View className="flex flex-row items-center justify-center gap-2">
            <Text className="block text-base text-gray-800 w-40 text-right">NT第95百分位数：</Text>
            <Text className="block text-xl font-semibold text-blue-600 w-24 text-center">
              {formatMm(refValues ? refValues.p95 : null)}
            </Text>
            <Text className="block text-base text-gray-800 w-8 shrink-0">mm</Text>
          </View>
          <View className="flex flex-row items-center justify-center gap-2">
            <Text className="block text-base text-gray-800 w-40 text-right">NT第99百分位数：</Text>
            <Text className="block text-xl font-semibold text-blue-600 w-24 text-center">
              {formatMm(refValues ? refValues.p99 : null)}
            </Text>
            <Text className="block text-base text-gray-800 w-8 shrink-0">mm</Text>
          </View>
        </View>
      </Card>

      {/* 提示 */}
      <View className="bg-amber-50 border border-amber-200 rounded-lg p-3">
        <Text className="block text-sm text-orange-600 leading-relaxed">
          注：当NT值≥95th百分位数时，建议至产前诊断中心或胎儿医学中心咨询。
        </Text>
        <Text className="block text-xs text-amber-700 mt-1 leading-relaxed">
          固定切点：NT ≥ 2.5 mm 提示风险增加；≥ 3.0 mm 为增厚 NT；≥ 3.5 mm 达 99th 百分位，建议遗传咨询及侵入性产前诊断。
        </Text>
      </View>

      {/* NT 曲线 */}
      <Card className="p-4">
        <Text className="block text-center text-base text-gray-600 mb-2">NT曲线</Text>
        <NtChart
          curve={curve}
          point={hasCrl && hasNt ? { crl: crlNum, nt: ntNum } : undefined}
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
                {NT_CURVE_STANDARDS.map((item) => (
                  <View key={item.key} className="flex flex-col">
                    <Text className="block text-xs font-medium text-gray-700">
                      {item.name}（{item.desc}）
                    </Text>
                    <Text className="block text-xs text-gray-500 leading-relaxed">
                      {item.reference}
                    </Text>
                  </View>
                ))}
                <View className="flex flex-col">
                  <Text className="block text-xs font-medium text-gray-700">孕周换算</Text>
                  <Text className="block text-xs text-gray-500 leading-relaxed">
                    Hadlock FP, Shah YP, Kanon DJ, Lindsey JV. Fetal crown-rump length: reevaluation of relation to menstrual age (5-18 weeks) with high-resolution real-time US. Radiology. 1992;182(2):501-504.
                  </Text>
                </View>
                <Text className="block text-xs text-gray-400 leading-relaxed">
                  百分位换算：P5-P50、P50-P95、P95-P99 区间采用线性插值反解；P5 与 P99 中未被原始文献直接给出的数值按该人群 P50-P95 离散度以对数正态模型推算，仅供参考。
                </Text>
              </View>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Card>

      {/* 参考标准选择弹窗 */}
      <Sheet open={pickerOpen} onOpenChange={setPickerOpen}>
        <SheetContent
          side="bottom"
          className="bg-white rounded-t-2xl p-4"
          style={{ position: 'fixed', left: 0, right: 0, bottom: 0 }}
        >
          <SheetHeader className="mb-3 pr-8">
            <SheetTitle className="text-base font-semibold text-gray-800">
              选择 NT 参考标准
            </SheetTitle>
          </SheetHeader>
          <View className="flex flex-col gap-2">
            {NT_CURVE_STANDARDS.map((item) => {
              const active = item.key === curve.key
              return (
                <View
                  key={item.key}
                  className={
                    active
                      ? 'flex flex-row items-center justify-between rounded-lg border border-teal-300 bg-teal-50 px-3 py-3'
                      : 'flex flex-row items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-3'
                  }
                  onClick={() => {
                    setCurveKey(item.key)
                    setPickerOpen(false)
                  }}
                >
                  <View className="flex flex-col flex-1">
                    <Text
                      className={
                        active
                          ? 'block text-sm font-semibold text-teal-700'
                          : 'block text-sm text-gray-800'
                      }
                    >
                      {item.name}
                    </Text>
                    <Text className="block text-xs text-gray-400 mt-1">{item.note}</Text>
                  </View>
                  <Text className="block text-xs text-gray-400 ml-2 shrink-0">{item.desc}</Text>
                </View>
              )
            })}
          </View>
        </SheetContent>
      </Sheet>
    </View>
  )
}
