import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { Baby, CalendarDays, HeartPulse, Waves, BookOpen, ChevronRight, Sparkles } from 'lucide-react-taro'
import { Card } from '@/components/ui/card'
import { CalcIcon } from '@/components/calc-icon'
import { CALC_CATEGORIES, openCalculator, type CalcCategoryKey } from '@/data/calculators'
import './index.css'

// 常用快捷计算
const QUICK_TOOLS = [
  { id: 'fetal-weight', name: '胎儿体重', icon: Baby },
  { id: 'gestational-age', name: '孕周', icon: CalendarDays },
  { id: 'lvef', name: '射血分数', icon: HeartPulse },
  { id: 'ri-pi-sd', name: '血流指数', icon: Waves },
]

const IndexPage = () => {
  const goCategory = (cat: CalcCategoryKey, isObstetrics: boolean) => {
    const c = CALC_CATEGORIES.find((x) => x.key === cat)
    if (!c) return
    Taro.switchTab({ url: '/pages/tools/index' })
    void isObstetrics
  }

  return (
    <ScrollView scrollY className="h-full bg-gray-50">
      {/* 品牌头部 */}
      <View className="bg-gradient-to-r from-teal-600 to-cyan-600 px-5 pt-6 pb-8">
        <View className="flex items-center gap-2 mb-1">
          <View className="w-7 h-7 rounded-lg bg-white flex items-center justify-center">
            <Sparkles size={16} color="#fff" />
          </View>
          <Text className="block text-xl font-bold text-white">超智助手</Text>
        </View>
        <Text className="block text-sm text-teal-50 leading-relaxed mt-1">
          超声医生诊断好帮手 · 医学生学习好伙伴
        </Text>
        <Text className="block text-xs text-teal-100 leading-relaxed mt-2">
          临床常用超声计算公式 · 本地即时运算，无需等待
        </Text>
      </View>

      <View className="px-4 -mt-4 pb-8">
        {/* 常用医算 */}
        <Card className="p-4 shadow-sm">
          <View className="flex items-center justify-between mb-3">
            <Text className="block text-sm font-semibold text-gray-800">常用医算</Text>
            <View
              className="flex items-center"
              onClick={() => Taro.switchTab({ url: '/pages/tools/index' })}
            >
              <Text className="block text-xs text-teal-600">全部工具</Text>
              <ChevronRight size={14} color="#0d9488" />
            </View>
          </View>
          <View className="grid grid-cols-4 gap-2">
            {QUICK_TOOLS.map((t) => (
              <View
                key={t.id}
                className="flex flex-col items-center gap-2 py-2 active:opacity-70"
                onClick={() => openCalculator(t.id)}
              >
                <View className="w-11 h-11 rounded-xl bg-teal-50 flex items-center justify-center">
                  <t.icon size={22} color="#0d9488" />
                </View>
                <Text className="block text-xs text-gray-600">{t.name}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* 分类导航 */}
        <View className="mt-4">
          <Text className="block text-sm font-semibold text-gray-800 mb-3">工具分类</Text>
          <View className="grid grid-cols-2 gap-3">
            {CALC_CATEGORIES.map((c) => (
              <Card
                key={c.key}
                className="p-4 flex flex-row items-center gap-3 active:opacity-80"
                onClick={() => goCategory(c.key, c.key === 'obstetrics')}
              >
                <View className="w-9 h-9 rounded-lg bg-teal-50 flex items-center justify-center shrink-0">
                  <CalcIcon category={c.key} size={18} />
                </View>
                <View className="flex-1">
                  <Text className="block text-sm font-medium text-gray-800">{c.name}</Text>
                  <Text className="block text-xs text-gray-400 mt-1 leading-snug">{c.desc}</Text>
                </View>
              </Card>
            ))}
          </View>
        </View>

        {/* 学习中心入口 */}
        <Card
          className="mt-4 p-4 flex flex-row items-center gap-3 bg-teal-50 border-teal-100 active:opacity-80"
          onClick={() => Taro.switchTab({ url: '/pages/learn/index' })}
        >
          <View className="w-10 h-10 rounded-xl bg-white flex items-center justify-center">
            <BookOpen size={20} color="#0d9488" />
          </View>
          <View className="flex-1">
            <Text className="block text-sm font-semibold text-gray-800">医学生学习中心</Text>
            <Text className="block text-xs text-teal-600 mt-1">超声术语 · 标准切面 · 检查规范</Text>
          </View>
          <ChevronRight size={18} color="#0d9488" />
        </Card>

        {/* 底部说明 */}
        <View className="mt-6 px-2">
          <Text className="block text-center text-xs text-gray-400 leading-relaxed">
            本工具所有计算仅为临床辅助与教学参考
            {'\n'}不构成医疗建议，请以专业医生诊断为准
          </Text>
        </View>
      </View>
    </ScrollView>
  )
}

export default IndexPage