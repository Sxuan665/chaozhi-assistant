import { useState } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { ChevronRight, ArrowLeft } from 'lucide-react-taro'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CalcIcon } from '@/components/calc-icon'
import {
  CALC_CATEGORIES,
  getCalculatorsByCategory,
  getCalculatorsBySubCategory,
  openCalculator,
  type CalcCategoryKey,
} from '@/data/calculators'
import { getSubCalcConfig } from '@/data/subcalc-modes'
import './index.css'

const ToolsPage = () => {
  const [selectedCategory, setSelectedCategory] = useState<CalcCategoryKey | null>(null)
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null)

  // 第一级：显示分类列表
  if (!selectedCategory) {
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

          {/* 分类卡片列表 */}
          <View className="flex flex-col gap-3">
            {CALC_CATEGORIES.map((c) => (
              <Card
                key={c.key}
                className="p-4 flex flex-row items-center gap-3 active:opacity-80"
                onClick={() => setSelectedCategory(c.key)}
              >
                <View className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center">
                  <CalcIcon category={c.key} size={24} />
                </View>
                <View className="flex-1 flex flex-col gap-1">
                  <Text className="block text-base font-semibold text-gray-800">{c.name}</Text>
                  <Text className="block text-xs text-gray-400">{c.desc}</Text>
                </View>
                <ChevronRight size={20} color="#9ca3af" />
              </Card>
            ))}
          </View>
        </View>
      </ScrollView>
    )
  }

  const category = CALC_CATEGORIES.find((c) => c.key === selectedCategory)

  // 第二级：显示子分类列表（仅当分类有 subCategories 时）
  if (category?.subCategories && !selectedSubCategory) {
    return (
      <ScrollView scrollY className="h-full bg-gray-50">
        <View className="p-4">
          {/* 头部：返回 + 分类标题 */}
          <View className="flex flex-row items-center gap-2 mb-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setSelectedCategory(null)}
            >
              <ArrowLeft size={20} color="#374151" />
            </Button>
            <View className="flex-1">
              <Text className="block text-lg font-semibold text-gray-800">{category.name}</Text>
              <Text className="block text-xs text-gray-400">{category.desc}</Text>
            </View>
          </View>

          {/* 子分类卡片列表 */}
          <View className="flex flex-col gap-2">
            {category.subCategories.map((sub) => {
              const hasSubCalc = getSubCalcConfig(selectedCategory, sub.key) !== null
              return (
                <Card
                  key={sub.key}
                  className="p-4 flex flex-row items-center gap-3 active:opacity-80"
                  onClick={() => {
                    if (hasSubCalc) {
                      // 有计算模式配置，直接跳转到计算页面
                      Taro.navigateTo({
                        url: `/pages/subcalc/index?category=${selectedCategory}&sub=${sub.key}`,
                      })
                    } else {
                      // 没有配置，显示公式列表
                      setSelectedSubCategory(sub.key)
                    }
                  }}
                >
                  <View className="flex-1 flex flex-col gap-1">
                    <Text className="block text-sm font-medium text-gray-800">{sub.name}</Text>
                    {sub.desc && <Text className="block text-xs text-gray-400">{sub.desc}</Text>}
                  </View>
                  <ChevronRight size={16} color="#9ca3af" />
                </Card>
              )
            })}
          </View>
        </View>
      </ScrollView>
    )
  }

  // 第三级：显示公式列表
  const calculators = selectedSubCategory
    ? getCalculatorsBySubCategory(selectedCategory, selectedSubCategory)
    : getCalculatorsByCategory(selectedCategory)

  const subCategoryName = selectedSubCategory
    ? category?.subCategories?.find((s) => s.key === selectedSubCategory)?.name
    : null

  return (
    <ScrollView scrollY className="h-full bg-gray-50">
      <View className="p-4">
        {/* 头部：返回 + 标题 */}
        <View className="flex flex-row items-center gap-2 mb-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              if (selectedSubCategory) {
                setSelectedSubCategory(null)
              } else {
                setSelectedCategory(null)
              }
            }}
          >
            <ArrowLeft size={20} color="#374151" />
          </Button>
          <View className="flex-1">
            <Text className="block text-lg font-semibold text-gray-800">
              {subCategoryName || category?.name}
            </Text>
            <Text className="block text-xs text-gray-400">
              {subCategoryName ? category?.name : category?.desc}
            </Text>
          </View>
        </View>

        {/* 公式列表 */}
        <View className="flex flex-col gap-2">
          {calculators.length === 0 ? (
            <Card className="p-6 text-center">
              <Text className="block text-sm text-gray-400">暂无公式，敬请期待</Text>
            </Card>
          ) : (
            calculators.map((item) => (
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
            ))
          )}
        </View>
      </View>
    </ScrollView>
  )
}

export default ToolsPage
