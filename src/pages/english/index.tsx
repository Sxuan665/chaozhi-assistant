import { View, Text, ScrollView } from '@tarojs/components'
import { useState } from 'react'
import { BookOpen, Search } from 'lucide-react-taro'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { ENGLISH_TERMS, ENGLISH_CATEGORIES, type EnglishCategoryKey } from '@/data/english'
import './index.css'

const EnglishPage = () => {
  const [activeTab, setActiveTab] = useState<EnglishCategoryKey>('obstetrics')
  const [search, setSearch] = useState('')

  const filteredTerms = ENGLISH_TERMS.filter((t) => {
    const matchCategory = t.category === activeTab
    const matchSearch = !search ||
      t.en.toLowerCase().includes(search.toLowerCase()) ||
      t.zh.includes(search) ||
      (t.abbr && t.abbr.toLowerCase().includes(search.toLowerCase()))
    return matchCategory && matchSearch
  })

  return (
    <ScrollView scrollY className="h-full bg-gray-50">
      {/* 头部 */}
      <View className="bg-gradient-to-r from-teal-600 to-cyan-600 px-5 pt-6 pb-6">
        <View className="flex items-center gap-2 mb-1">
          <View className="w-7 h-7 rounded-lg bg-white flex items-center justify-center">
            <BookOpen size={16} color="#fff" />
          </View>
          <Text className="block text-xl font-bold text-white">超声英语</Text>
        </View>
        <Text className="block text-sm text-teal-50 leading-relaxed mt-1">
          超声医学常用英文术语对照
        </Text>
      </View>

      <View className="px-4 -mt-3 pb-8">
        {/* 搜索框 */}
        <Card className="p-3 shadow-sm mb-4">
          <View className="flex items-center gap-2">
            <Search size={16} color="#9ca3af" />
            <Input
              className="flex-1 bg-transparent text-sm"
              placeholder="搜索英文/中文/缩写..."
              value={search}
              onInput={(e) => setSearch(e.detail.value)}
            />
          </View>
        </Card>

        {/* 分类 Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as EnglishCategoryKey)}>
          <ScrollView scrollX className="mb-4">
            <TabsList className="w-max gap-1">
              {ENGLISH_CATEGORIES.map((c) => (
                <TabsTrigger key={c.key} value={c.key} className="px-3 py-2 text-xs">
                  {c.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </ScrollView>

          {ENGLISH_CATEGORIES.map((c) => (
            <TabsContent key={c.key} value={c.key}>
              {filteredTerms.length === 0 ? (
                <Card className="p-8 text-center">
                  <Text className="block text-sm text-gray-400">暂无匹配术语</Text>
                </Card>
              ) : (
                <View className="space-y-3">
                  {filteredTerms.map((term, idx) => (
                    <Card key={idx} className="p-4">
                      <View className="flex items-start justify-between mb-2">
                        <View className="flex-1">
                          <Text className="block text-base font-semibold text-gray-800">
                            {term.en}
                          </Text>
                          {term.abbr && (
                            <Text className="block text-xs text-teal-600 font-medium mt-1">
                              {term.abbr}
                            </Text>
                          )}
                        </View>
                        <View className={`px-2 py-1 rounded text-xs ${c.color}`}>
                          {c.name}
                        </View>
                      </View>
                      <Text className="block text-sm text-gray-700 font-medium mb-1">
                        {term.zh}
                      </Text>
                      <Text className="block text-xs text-gray-500 leading-relaxed">
                        {term.desc}
                      </Text>
                    </Card>
                  ))}
                </View>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </View>
    </ScrollView>
  )
}

export default EnglishPage
