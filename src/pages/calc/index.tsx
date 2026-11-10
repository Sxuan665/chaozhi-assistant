import { useMemo, useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'
import Taro, { useRouter } from '@tarojs/taro'
import { ChevronLeft } from 'lucide-react-taro'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { CALC_CATEGORIES, getCalculator, type CalcResult } from '@/data/calculators'
import './index.css'

const FLAG_COLOR: Record<string, string> = {
  normal: 'text-teal-600',
  warn: 'text-amber-600',
  danger: 'text-red-600',
}

const CalcPage = () => {
  const router = useRouter()
  const id = String(router.params.id || '')
  const def = getCalculator(id)
  const [values, setValues] = useState<Record<string, string>>({})

  // 记录使用次数
  useEffect(() => {
    if (id) {
      const key = `usage_${id}`
      const count = Taro.getStorageSync(key) || 0
      Taro.setStorageSync(key, count + 1)
    }
  }, [id])

  const categoryName = useMemo(() => {
    if (!def) return ''
    return CALC_CATEGORIES.find((c) => c.key === def.category)?.name || ''
  }, [def])

  const handleChange = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  // 实时计算结果
  const results = useMemo<CalcResult[]>(() => {
    if (!def) return []
    try {
      return def.calc(values)
    } catch {
      return [{ label: '计算', value: '参数有误，请检查', unit: '', flag: 'warn' }]
    }
  }, [def, values])

  if (!def) {
    return (
      <View className="flex flex-col items-center justify-center h-screen p-8 bg-gray-50">
        <Text className="block text-gray-500 text-sm mb-4">未找到该计算器</Text>
        <Button onClick={() => Taro.switchTab({ url: '/pages/tools/index' })}>
          <Text>返回医算中心</Text>
        </Button>
      </View>
    )
  }

  const allFilled = def.params.every((p) => values[p.key] !== '' && values[p.key] !== undefined)

  return (
    <View className="min-h-screen bg-gray-50 pb-16">
      {/* 顶部返回 */}
      <View className="sticky top-0 z-10 bg-white border-b border-gray-100 px-4 py-3 flex items-center gap-2">
        <View className="w-8 h-8 flex items-center justify-center active:opacity-60" onClick={() => Taro.navigateBack({ fail: () => Taro.switchTab({ url: '/pages/tools/index' }) })}>
          <ChevronLeft size={22} color="#0d9488" />
        </View>
        <View className="flex-1">
          <Text className="block text-base font-semibold text-gray-800">{def.name}</Text>
          <Text className="block text-xs text-gray-400">{categoryName}</Text>
        </View>
      </View>

      {/* 参数输入 */}
      <View className="p-4">
        <Card>
          <CardContent className="p-4 flex flex-col gap-4">
            <Text className="block text-sm font-medium text-gray-700">参数输入</Text>
            {def.params.map((p) => (
              <View key={p.key} className="flex flex-col gap-2">
                <View className="flex items-center justify-between">
                  <View className="flex items-center gap-1">
                    <Text className="block text-sm text-gray-600">{p.label}</Text>
                    {p.required && <Text className="block text-xs text-red-500">*</Text>}
                  </View>
                  <Text className="block text-xs text-gray-400">{p.unit}</Text>
                </View>
                <Input
                  type={(p.type === 'date' ? 'date' : 'number') as any}
                  placeholder={p.placeholder}
                  value={values[p.key] || ''}
                  onInput={(e) => handleChange(p.key, e.detail.value)}
                />
              </View>
            ))}
          </CardContent>
        </Card>

        {/* 结果判读 */}
        <View className="mt-4">
          <Card>
            <CardContent className="p-4 flex flex-col gap-1">
              <Text className="block text-sm font-medium text-gray-700 mb-1">
                {allFilled ? '结果判读' : '结果判读（尚未填全）'}
              </Text>
              {results.map((r, i) => (
                <View
                  key={i}
                  className={`flex items-baseline justify-between py-2 border-b last:border-b-0 ${i === 0 ? '' : 'border-gray-50'}`}
                >
                  <Text className="block text-sm text-gray-500 flex-1">{r.label}</Text>
                  <View className="flex items-baseline gap-2">
                    <Text className={`block text-xl font-bold tabular-nums ${FLAG_COLOR[r.flag || 'normal']}`}>
                      {r.value}
                    </Text>
                    {r.unit ? <Text className="block text-xs text-gray-400">{r.unit}</Text> : null}
                  </View>
                </View>
              ))}
              {results.some((r) => r.ref) && (
                <View className="mt-2 pt-2 border-t border-dashed border-gray-200">
                  {results
                    .filter((r) => r.ref)
                    .map((r, i) => (
                      <Text key={i} className={`block text-xs ${FLAG_COLOR[r.flag || 'warn']} leading-relaxed`}>
                        · {r.label}：{r.ref}
                      </Text>
                    ))}
                </View>
              )}
            </CardContent>
          </Card>
        </View>

        {/* 公式与说明 */}
        <View className="mt-4 flex flex-col gap-3">
          {def.formula ? (
            <Card className="bg-teal-50 border-teal-100">
              <CardContent className="p-4">
                <Text className="block text-xs font-semibold text-teal-700 mb-1">计算公式</Text>
                <Text className="block text-xs text-gray-600 whitespace-pre-line leading-relaxed">{def.formula}</Text>
              </CardContent>
            </Card>
          ) : null}
          {def.notice ? (
            <Card>
              <CardContent className="p-4">
                <Text className="block text-xs font-semibold text-gray-600 mb-1">注意事项</Text>
                <Text className="block text-xs text-gray-400 leading-relaxed">{def.notice}</Text>
              </CardContent>
            </Card>
          ) : null}
          <View className="bg-amber-50 border border-amber-100 rounded-xl p-3">
            <Text className="block text-xs text-amber-600 leading-relaxed">
              本工具仅用于临床辅助参考与教学，计算结果不能替代专业医生诊断。请结合实际临床情况综合判断。
            </Text>
          </View>
        </View>
      </View>
    </View>
  )
}

export default CalcPage