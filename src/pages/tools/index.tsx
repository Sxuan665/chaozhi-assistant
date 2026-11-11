import { View, Text, ScrollView } from '@tarojs/components'
import { ChevronRight } from 'lucide-react-taro'
import { Card } from '@/components/ui/card'
import { CalcIcon } from '@/components/calc-icon'
import {
  CALC_CATEGORIES,
  getCalculatorsByCategory,
  openCalculator,
} from '@/data/calculators'
import './index.css'

const ToolsPage = () => {
  return (
    <ScrollView scrollY className="h-full bg-gray-50">
      <View className="p-4">
        {/* 头部 */}
        <View className="mb-4">
          <Text className="block text-lg font-semibold text-gray-800">医算工具</Text>
          <Text className="block text-xs text-gray-400 mt-1">
            超声临床常用计算公式 · 本地即时运算
          </Text>
        </View>

        {/* 所有分类直接展开 */}
        <View className="flex flex-col gap-6">
          {CALC_CATEGORIES.map((c) => (
            <View key={c.key} className="flex flex-col gap-2">
              {/* 分类标题 */}
              <View className="flex flex-row items-center gap-2 mb-1">
                <View className="w-8 h-8 rounded-lg bg-teal-50 flex items-center justify-center">
                  <CalcIcon category={c.key} size={16} />
                </View>
                <View className="flex-1">
                  <Text className="block text-sm font-semibold text-gray-800">{c.name}</Text>
                  <Text className="block text-xs text-gray-400">{c.desc}</Text>
                </View>
              </View>

              {/* 公式列表 */}
              <View className="flex flex-col gap-2">
                {getCalculatorsByCategory(c.key).map((item) => (
                  <Card
                    key={item.id}
                    className="p-3 flex flex-row items-center gap-3 active:opacity-80"
                    onClick={() => openCalculator(item.id)}
                  >
                    <View className="flex-1 flex flex-col gap-1">
                      <Text className="block text-sm font-medium text-gray-800">{item.name}</Text>
                      <Text className="block text-xs text-gray-400 leading-relaxed">{item.desc}</Text>
                    </View>
                    <ChevronRight size={16} color="#9ca3af" />
                  </Card>
                ))}
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  )
}

export default ToolsPage
