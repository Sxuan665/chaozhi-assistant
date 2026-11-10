import { useState } from 'react'
import { View, Text, ScrollView } from '@tarojs/components'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Card } from '@/components/ui/card'
import { TERM_SECTIONS, SCAN_SECTIONS, SAFETY_NOTES } from '@/data/learn'
import './index.css'

const LearnPage = () => {
  const [active, setActive] = useState('term')

  return (
    <ScrollView scrollY className="h-full bg-gray-50">
      <View className="p-4">
        <View className="mb-3">
          <Text className="block text-lg font-semibold text-gray-800">学习中心</Text>
          <Text className="block text-xs text-gray-400 mt-1">超声医学生基础 · 术语 · 切面 · 规范</Text>
        </View>

        <Tabs value={active} onValueChange={setActive}>
          <TabsList className="w-full mb-3">
            <TabsTrigger value="term" className="flex-1">术语表</TabsTrigger>
            <TabsTrigger value="scan" className="flex-1">标准切面</TabsTrigger>
            <TabsTrigger value="safe" className="flex-1">安全规范</TabsTrigger>
          </TabsList>

          {/* 术语表 */}
          <TabsContent value="term">
            <View className="flex flex-col gap-4">
              {TERM_SECTIONS.map((sec) => (
                <View key={sec.name}>
                  <Text className="block text-sm text-teal-600 font-medium mb-2">{sec.name}</Text>
                  <View className="flex flex-col gap-2">
                    {sec.items.map((item, idx) => (
                      <Card key={idx} className="p-4">
                        <View className="flex items-baseline justify-between mb-1">
                          <Text className="block text-sm font-semibold text-gray-800">{item.term}</Text>
                          {item.en ? <Text className="block text-xs text-gray-400">{item.en}</Text> : null}
                        </View>
                        <Text className="block text-xs text-gray-500 leading-relaxed">{item.desc}</Text>
                      </Card>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </TabsContent>

          {/* 标准切面 */}
          <TabsContent value="scan">
            <View className="flex flex-col gap-4">
              {SCAN_SECTIONS.map((sec) => (
                <View key={sec.name}>
                  <Text className="block text-sm text-teal-600 font-medium mb-2">{sec.name}</Text>
                  <View className="flex flex-col gap-2">
                    {sec.items.map((item, idx) => (
                      <Card key={idx} className="p-4">
                        <Text className="block text-sm font-semibold text-gray-800 mb-1">{item.term}</Text>
                        <Text className="block text-xs text-gray-500 leading-relaxed">{item.desc}</Text>
                      </Card>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          </TabsContent>

          {/* 安全规范 */}
          <TabsContent value="safe">
            <View className="flex flex-col gap-2">
              {SAFETY_NOTES.map((item, idx) => (
                <Card key={idx} className="p-4">
                  <Text className="block text-sm font-semibold text-gray-800 mb-1">{item.term}</Text>
                  <Text className="block text-xs text-gray-500 leading-relaxed">{item.desc}</Text>
                </Card>
              ))}
            </View>
          </TabsContent>
        </Tabs>
      </View>
    </ScrollView>
  )
}

export default LearnPage