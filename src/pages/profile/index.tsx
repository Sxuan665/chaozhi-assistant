import { View, Text, ScrollView } from '@tarojs/components'
import { Sparkles, ShieldCheck, Info, BookOpen } from 'lucide-react-taro'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Card, CardContent } from '@/components/ui/card'
import { CALCULATORS, CALC_CATEGORIES } from '@/data/calculators'
import { TERM_SECTIONS, SCAN_SECTIONS } from '@/data/learn'
import './index.css'

const STATS = [
  { label: '医算公式', value: CALCULATORS.length },
  { label: '工具分类', value: CALC_CATEGORIES.length },
  { label: '术语条目', value: TERM_SECTIONS.reduce((s, x) => s + x.items.length, 0) },
  { label: '标准切面', value: SCAN_SECTIONS.reduce((s, x) => s + x.items.length, 0) },
]

const ProfilePage = () => {
  return (
    <ScrollView scrollY className="h-full bg-gray-50">
      {/* 用户头部 */}
      <View className="bg-gradient-to-r from-teal-600 to-cyan-600 px-5 pt-8 pb-6 flex items-center gap-3">
        <Avatar className="w-14 h-14">
          <AvatarFallback className="bg-white text-teal-600 text-lg font-bold">超</AvatarFallback>
        </Avatar>
        <View>
          <Text className="block text-lg font-bold text-white">超声医学生</Text>
          <Text className="block text-sm text-teal-50 mt-1">专注超声诊断 · 学习与日常</Text>
        </View>
      </View>

      <View className="px-4 -mt-4 pb-8">
        {/* 数据统计 */}
        <Card className="p-4 shadow-sm">
          <View className="grid grid-cols-4 gap-2">
            {STATS.map((s) => (
              <View key={s.label} className="flex flex-col items-center gap-1">
                <Text className="block text-lg font-bold text-teal-600">{s.value}</Text>
                <Text className="block text-xs text-gray-400 text-center leading-tight">{s.label}</Text>
              </View>
            ))}
          </View>
        </Card>

        {/* 医算说明 */}
        <Card className="mt-4 p-4">
          <View className="flex items-center gap-2 mb-2">
            <BookOpen size={18} color="#0d9488" />
            <Text className="block text-sm font-semibold text-gray-800">医算工具说明</Text>
          </View>
          <Text className="block text-xs text-gray-500 leading-relaxed">
            超智助手收录产科胎儿、心脏、血管血流、小器官等超声临床常用计算公式，
            采用业界公认公式（如 Hadlock 胎儿体重、Teichholz 射血分数、血 RI/PI 指数等），
            全部在本地即时运算，无需网络等待，结果实时更新并给出参考区间提示。
          </Text>
        </Card>

        {/* 免责声明 */}
        <Card className="mt-4 bg-amber-50 border-amber-100">
          <CardContent className="p-4 flex gap-3">
            <View className="shrink-0 pt-1">
              <ShieldCheck size={18} color="#d97706" />
            </View>
            <View>
              <Text className="block text-sm font-semibold text-amber-800 mb-1">免责声明</Text>
              <Text className="block text-xs text-amber-700 leading-relaxed">
                本应用提供的所有计算与资料仅供临床辅助参考和医学教学使用，
                不构成医疗建议或诊断依据。具体诊疗请以专业超声医师的检查结果和临床判断为准。
              </Text>
            </View>
          </CardContent>
        </Card>

        {/* 关于 */}
        <Card className="mt-4 p-4">
          <View className="flex items-center gap-2 mb-2">
            <Info size={18} color="#0d9488" />
            <Text className="block text-sm font-semibold text-gray-800">关于超智助手</Text>
          </View>
          <View className="flex flex-row items-center gap-2 mt-1">
            <Sparkles size={16} color="#0d9488" />
            <Text className="block text-sm text-gray-700">超智助手</Text>
            <View className="ml-auto">
              <Text className="block text-xs text-gray-400">版本 v1.0.0</Text>
            </View>
          </View>
          <Text className="block text-xs text-gray-400 leading-relaxed mt-2">
            为超声医生与医学生设计的工作与学习助手，旨在提升日常效率、夯实专业基础。
          </Text>
        </Card>

        <View className="mt-6 px-2">
          <Text className="block text-center text-xs text-gray-400">
            超智助手 · 让超声更有智慧
          </Text>
        </View>
      </View>
    </ScrollView>
  )
}

export default ProfilePage