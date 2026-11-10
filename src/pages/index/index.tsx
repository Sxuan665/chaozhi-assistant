import { View, Text, ScrollView } from '@tarojs/components'
import Taro from '@tarojs/taro'
import { useState, useEffect } from 'react'
import { Baby, CalendarDays, HeartPulse, Waves, BookOpen, Calculator, GraduationCap, ChevronRight, Sparkles } from 'lucide-react-taro'
import { Card } from '@/components/ui/card'
import { openCalculator, CALCULATORS } from '@/data/calculators'
import './index.css'

// 所有可用工具（用于排序）
const ALL_TOOLS = [
  { id: 'fetal-weight', name: '胎儿体重', icon: Baby },
  { id: 'gestational-age', name: '孕周', icon: CalendarDays },
  { id: 'lvef', name: '射血分数', icon: HeartPulse },
  { id: 'ri-pi-sd', name: '血流指数', icon: Waves },
  { id: 'amniotic-fluid', name: '羊水指数', icon: Baby },
  { id: 'cardiac-output', name: '心输出量', icon: HeartPulse },
  { id: 'thyroid-volume', name: '甲状腺体积', icon: Calculator },
]

const IndexPage = () => {
  const [frequentTools, setFrequentTools] = useState(ALL_TOOLS.slice(0, 4))

  useEffect(() => {
    // 从 localStorage 读取使用次数，按频率排序
    const usageMap: Record<string, number> = {}
    CALCULATORS.forEach((c) => {
      const count = Taro.getStorageSync(`usage_${c.id}`) || 0
      usageMap[c.id] = count
    })

    const sorted = ALL_TOOLS
      .map((t) => ({ ...t, count: usageMap[t.id] || 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4)
      .map(({ id, name, icon }) => ({ id, name, icon }))

    setFrequentTools(sorted)
  }, [])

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
        {/* 常用医算（按使用频率排序） */}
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
            {frequentTools.map((t) => (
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

        {/* 三大功能模块 */}
        <View className="mt-4">
          <Text className="block text-sm font-semibold text-gray-800 mb-3">功能模块</Text>
          <View className="space-y-3">
            {/* 超声测量计算器 */}
            <Card
              className="p-4 flex flex-row items-center gap-3 active:opacity-80"
              onClick={() => Taro.switchTab({ url: '/pages/tools/index' })}
            >
              <View className="w-12 h-12 rounded-xl bg-teal-50 flex items-center justify-center shrink-0">
                <Calculator size={24} color="#0d9488" />
              </View>
              <View className="flex-1">
                <Text className="block text-base font-semibold text-gray-800">超声测量计算器</Text>
                <Text className="block text-xs text-gray-500 mt-1 leading-snug">
                  产科 · 心脏 · 血管 · 小器官 · 腹部
                </Text>
              </View>
              <ChevronRight size={18} color="#9ca3af" />
            </Card>

            {/* 超声英语 */}
            <Card
              className="p-4 flex flex-row items-center gap-3 active:opacity-80"
              onClick={() => Taro.navigateTo({ url: '/pages/english/index' })}
            >
              <View className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                <BookOpen size={24} color="#3b82f6" />
              </View>
              <View className="flex-1">
                <Text className="block text-base font-semibold text-gray-800">超声英语</Text>
                <Text className="block text-xs text-gray-500 mt-1 leading-snug">
                  常用英文术语 · 缩写对照 · 分类浏览
                </Text>
              </View>
              <ChevronRight size={18} color="#9ca3af" />
            </Card>

            {/* 常用知识点 */}
            <Card
              className="p-4 flex flex-row items-center gap-3 active:opacity-80"
              onClick={() => Taro.switchTab({ url: '/pages/learn/index' })}
            >
              <View className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center shrink-0">
                <GraduationCap size={24} color="#f59e0b" />
              </View>
              <View className="flex-1">
                <Text className="block text-base font-semibold text-gray-800">常用知识点</Text>
                <Text className="block text-xs text-gray-500 mt-1 leading-snug">
                  超声术语 · 标准切面 · 检查规范
                </Text>
              </View>
              <ChevronRight size={18} color="#9ca3af" />
            </Card>
          </View>
        </View>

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
