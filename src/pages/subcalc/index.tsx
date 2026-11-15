import { useState, useMemo } from 'react'
import { View, Text, ScrollView, Picker } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { ArrowLeft } from 'lucide-react-taro'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { GrowthCalc } from '@/components/growth-calc'
import { DopplerCalc } from '@/components/doppler-calc'
import { TwinGrowthCalc } from '@/components/twin-growth-calc'
import { NtCalc } from '@/components/nt-calc'
import { UtaPiCalc } from '@/components/uta-pi-calc'
import { BoneGrowthCalc } from '@/components/bone-growth-calc'
import { AmnioticFluidCalc } from '@/components/amniotic-fluid-calc'
import { getSubCalcConfig } from '@/data/subcalc-modes'
import { GROWTH_CURVE_STANDARDS } from '@/data/growth-curves'
import './index.css'

const SubCalcPage = () => {
  const router = useRouter()
  const categoryKey = router.params.category || ''
  const subCategoryKey = router.params.sub || ''

  const config = useMemo(() => getSubCalcConfig(categoryKey, subCategoryKey), [categoryKey, subCategoryKey])

  const [activeMode, setActiveMode] = useState<string>(config?.modes[0]?.key || '')
  const [values, setValues] = useState<Record<string, string | number>>({})
  const [results, setResults] = useState<Array<{ label: string; value: string; unit: string }>>([])

  const isGrowthPage = subCategoryKey === 'ob_growth'
  const isDopplerPage = subCategoryKey === 'ob_doppler'
  const isTwinPage = subCategoryKey === 'ob_twin'
  const isNtPage = subCategoryKey === 'ob_nt'
  const isUtaPiPage = subCategoryKey === 'ob_utapi'
  const isBonePage = subCategoryKey === 'ob_bone'
  const isAmnioticPage = subCategoryKey === 'ob_amniotic'

  if (!config) {
    return (
      <View className="h-full flex items-center justify-center bg-gray-50">
        <Text className="text-gray-400">暂无计算配置</Text>
      </View>
    )
  }

  const currentMode = config.modes.find((m) => m.key === activeMode) || config.modes[0]

  const handleInputChange = (key: string, value: string | number) => {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  const handleDateChange = (key: string, e: any) => {
    const value = e.detail.value
    handleInputChange(key, value)
  }

  const handleCalculate = () => {
    // 检查必填项
    const missing = currentMode.params.filter((p) => p.required && (values[p.key] === undefined || values[p.key] === ''))
    if (missing.length > 0) {
      Taro.showToast({ title: `请填写${missing[0].label}`, icon: 'none' })
      return
    }

    try {
      const res = currentMode.calc(values)
      setResults(res)
    } catch (err) {
      Taro.showToast({ title: '计算出错', icon: 'none' })
    }
  }

  const handleReset = () => {
    setValues({})
    setResults([])
  }

  const handleBack = () => {
    Taro.navigateBack()
  }

  return (
    <ScrollView scrollY className="h-full bg-gray-50">
      <View className="p-4">
        {/* 头部 */}
        <View className="flex flex-row items-center gap-2 mb-4">
          <Button variant="ghost" size="icon" onClick={handleBack}>
            <ArrowLeft size={20} color="#374151" />
          </Button>
          <View className="flex-1">
            <Text className="block text-lg font-semibold text-gray-800">{config.name}</Text>
            {config.desc && <Text className="block text-xs text-gray-400">{config.desc}</Text>}
          </View>
        </View>

        {/* 胎儿生长评估：专用布局（含曲线标准切换、百分位与生长曲线图） */}
        {isGrowthPage ? (
          <GrowthCalc />
        ) : isDopplerPage ? (
          <DopplerCalc />
        ) : isTwinPage ? (
          <TwinGrowthCalc />
        ) : isNtPage ? (
          <NtCalc />
        ) : isUtaPiPage ? (
          <UtaPiCalc />
        ) : isBonePage ? (
          <BoneGrowthCalc />
        ) : isAmnioticPage ? (
          <AmnioticFluidCalc />
        ) : (
          <>
        {/* Tabs 切换计算模式 */}
        <Tabs value={activeMode} onValueChange={setActiveMode}>
          <ScrollView scrollX className="mb-4">
            <TabsList className="w-max flex-nowrap">
              {config.modes.map((mode) => (
                <TabsTrigger key={mode.key} value={mode.key} className="text-xs whitespace-nowrap px-3">
                  {mode.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollView>

          {/* 当前模式的计算区域 */}
          {config.modes.map((mode) => (
            <TabsContent key={mode.key} value={mode.key}>
              <Card className="p-4">
                {/* 模式说明 */}
                {mode.desc && (
                  <Text className="block text-xs text-gray-500 mb-4">{mode.desc}</Text>
                )}

                {/* 输入参数 */}
                <View className="flex flex-col gap-4 mb-4">
                  {mode.params.map((param) => (
                    <View key={param.key} className="flex flex-col gap-2">
                      <Label className="text-sm font-medium text-gray-700">
                        {param.label}
                        {param.required && <Text className="text-red-500 ml-1">*</Text>}
                        {param.unit && <Text className="text-gray-400 ml-1">({param.unit})</Text>}
                      </Label>
                      {param.type === 'date' ? (
                        <Picker mode="date" value={values[param.key] as string} onChange={(e) => handleDateChange(param.key, e)}>
                          <View className="w-full h-10 px-3 rounded-lg border border-gray-200 bg-white flex items-center">
                            <Text className={values[param.key] ? 'text-gray-800' : 'text-gray-400'}>
                              {values[param.key] ? String(values[param.key]) : '请选择日期'}
                            </Text>
                          </View>
                        </Picker>
                      ) : (
                        <Input
                          type="digit"
                          placeholder={`请输入${param.label}`}
                          value={values[param.key] !== undefined ? String(values[param.key]) : ''}
                          onInput={(e) => handleInputChange(param.key, e.detail.value)}
                        />
                      )}
                    </View>
                  ))}
                </View>

                {/* 操作按钮 */}
                <View className="flex flex-row gap-2 mb-4">
                  <Button onClick={handleCalculate} className="flex-1 bg-teal-600 hover:bg-teal-700">
                    计算
                  </Button>
                  <Button variant="outline" onClick={handleReset} className="flex-1">
                    重置
                  </Button>
                </View>

                {/* 公式说明 */}
                {mode.formula && (
                  <View className="bg-gray-50 rounded-lg p-3 mb-3">
                    <Text className="block text-xs text-gray-500 font-medium mb-1">计算公式</Text>
                    <Text className="block text-xs text-gray-600">{mode.formula}</Text>
                  </View>
                )}

                {/* 注意事项 */}
                {mode.notice && (
                  <View className="bg-amber-50 rounded-lg p-3 mb-3">
                    <Text className="block text-xs text-amber-700">{mode.notice}</Text>
                  </View>
                )}

                {/* 计算结果 */}
                {results.length > 0 && (
                  <View className="bg-teal-50 rounded-lg p-4">
                    <Text className="block text-sm font-semibold text-teal-800 mb-3">计算结果</Text>
                    <View className="flex flex-col gap-2">
                      {results.map((r, i) => (
                        <View key={i} className="flex flex-row justify-between items-center">
                          <Text className="text-sm text-gray-600">{r.label}</Text>
                          <Text className="text-base font-semibold text-teal-700">
                            {r.value}
                            {r.unit && <Text className="text-xs text-gray-400 ml-1">{r.unit}</Text>}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </Card>
            </TabsContent>
          ))}
        </Tabs>
          </>
        )}

        {/* 参考文献（仅胎儿生长页面显示） */}
        {isGrowthPage && (
          <Card className="p-4 mt-4">
            <Text className="block text-sm font-semibold text-gray-700 mb-3">参考文献</Text>
            <View className="flex flex-col gap-3">
              {GROWTH_CURVE_STANDARDS.map((curve) => (
                <View key={curve.key} className="flex flex-col gap-1">
                  <Text className="text-xs font-medium text-gray-800">{curve.name}</Text>
                  <Text className="text-xs text-gray-500">{curve.reference}</Text>
                </View>
              ))}
            </View>
          </Card>
        )}
      </View>
    </ScrollView>
  )
}

export default SubCalcPage
