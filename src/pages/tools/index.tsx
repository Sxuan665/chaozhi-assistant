import { useState } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import { ChevronRight } from 'lucide-react-taro'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Card } from '@/components/ui/card'
import { CalcIcon } from '@/components/calc-icon'
import {
  CALC_CATEGORIES,
  getCalculatorsByCategory,
  openCalculator,
  type CalcCategoryKey,
} from '@/data/calculators'
import './index.css'

const ToolsPage = () => {
  const [active, setActive] = useState<CalcCategoryKey>('obstetrics')

  return (
    <ScrollView scrollY className="h-full bg-gray-50">
      <View className="p-4">
        {/* 头部 */}
        <View className="mb-3">
          <Text className="block text-lg font-semibold text-gray-800">医算工具</Text>
          <Text className="block text-xs text-gray-400 mt-1">
            超声临床常用计算公式 · 本地即时运算
          </Text>
        </View>

        {/* 分类分段切换 */}
        <Tabs value={active} onValueChange={(v) => setActive(v as CalcCategoryKey)}>
          <ScrollView scrollX className="w-full mb-3 -mx-1 px-1">
            <TabsList className="w-max flex-nowrap gap-1 h-auto py-1">
              {CALC_CATEGORIES.map((c) => (
                <TabsTrigger key={c.key} value={c.key} className="px-3 py-1 text-sm whitespace-nowrap">
                  {c.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollView>

          {CALC_CATEGORIES.map((c) => (
            <TabsContent key={c.key} value={c.key}>
              <View className="flex flex-col gap-3">
                <Text className="block text-sm text-gray-400 leading-relaxed">{c.desc}</Text>
                {getCalculatorsByCategory(c.key).map((item) => (
                  <Card
                    key={item.id}
                    className="p-4 flex flex-row items-center gap-3 active:opacity-80"
                    onClick={() => openCalculator(item.id)}
                  >
                    <View className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                      <CalcIcon category={c.key} size={20} />
                    </View>
                    <View className="flex-1 flex flex-col gap-1">
                      <Text className="block text-sm font-medium text-gray-800">{item.name}</Text>
                      <Text className="block text-xs text-gray-400 leading-relaxed">{item.desc}</Text>
                    </View>
                    <ChevronRight size={18} color="#9ca3af" />
                  </Card>
                ))}
              </View>
            </TabsContent>
          ))}
        </Tabs>
      </View>
    </ScrollView>
  )
}

export default ToolsPage