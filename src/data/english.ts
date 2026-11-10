// 超声英语词汇数据

export interface EnglishTerm {
  en: string
  zh: string
  abbr?: string
  desc: string
  category: 'obstetrics' | 'cardiac' | 'vascular' | 'abdomen' | 'small-organ'
}

export const ENGLISH_TERMS: EnglishTerm[] = [
  // 产科
  { en: 'Biparietal Diameter', zh: '双顶径', abbr: 'BPD', desc: '胎儿头部两侧顶骨之间的距离', category: 'obstetrics' },
  { en: 'Head Circumference', zh: '头围', abbr: 'HC', desc: '胎儿头部周长', category: 'obstetrics' },
  { en: 'Abdominal Circumference', zh: '腹围', abbr: 'AC', desc: '胎儿腹部周长', category: 'obstetrics' },
  { en: 'Femur Length', zh: '股骨长', abbr: 'FL', desc: '胎儿大腿骨长度', category: 'obstetrics' },
  { en: 'Estimated Fetal Weight', zh: '估计胎儿体重', abbr: 'EFW', desc: '根据超声测量估算的胎儿体重', category: 'obstetrics' },
  { en: 'Amniotic Fluid Index', zh: '羊水指数', abbr: 'AFI', desc: '四个象限羊水深度之和', category: 'obstetrics' },
  { en: 'Crown-Rump Length', zh: '头臀长', abbr: 'CRL', desc: '胎儿头顶到臀部的长度', category: 'obstetrics' },
  { en: 'Nuchal Translucency', zh: '颈项透明层', abbr: 'NT', desc: '胎儿颈后透明带厚度', category: 'obstetrics' },
  { en: 'Gestational Age', zh: '孕周', abbr: 'GA', desc: '从末次月经第一天算起的妊娠周数', category: 'obstetrics' },
  { en: 'Expected Date of Delivery', zh: '预产期', abbr: 'EDD', desc: '预计分娩日期', category: 'obstetrics' },

  // 心脏
  { en: 'Left Ventricular Ejection Fraction', zh: '左室射血分数', abbr: 'LVEF', desc: '左心室每搏输出量占舒张末期容积的百分比', category: 'cardiac' },
  { en: 'Left Ventricular End-Diastolic Dimension', zh: '左室舒张末期内径', abbr: 'LVEDD', desc: '左心室舒张末期的内径', category: 'cardiac' },
  { en: 'Left Ventricular End-Systolic Dimension', zh: '左室收缩末期内径', abbr: 'LVESD', desc: '左心室收缩末期的内径', category: 'cardiac' },
  { en: 'Stroke Volume', zh: '每搏输出量', abbr: 'SV', desc: '每次心跳心室射出的血量', category: 'cardiac' },
  { en: 'Cardiac Output', zh: '心输出量', abbr: 'CO', desc: '每分钟心室射出的血量', category: 'cardiac' },
  { en: 'Left Atrium', zh: '左心房', abbr: 'LA', desc: '心脏左侧上方腔室', category: 'cardiac' },
  { en: 'Right Atrium', zh: '右心房', abbr: 'RA', desc: '心脏右侧上方腔室', category: 'cardiac' },
  { en: 'Left Ventricle', zh: '左心室', abbr: 'LV', desc: '心脏左侧下方腔室', category: 'cardiac' },
  { en: 'Right Ventricle', zh: '右心室', abbr: 'RV', desc: '心脏右侧下方腔室', category: 'cardiac' },
  { en: 'Interventricular Septum', zh: '室间隔', abbr: 'IVS', desc: '左右心室之间的间隔', category: 'cardiac' },

  // 血管
  { en: 'Peak Systolic Velocity', zh: '收缩期峰值流速', abbr: 'PSV', desc: '收缩期血流最大速度', category: 'vascular' },
  { en: 'End Diastolic Velocity', zh: '舒张末期流速', abbr: 'EDV', desc: '舒张末期血流速度', category: 'vascular' },
  { en: 'Resistance Index', zh: '阻力指数', abbr: 'RI', desc: '反映血管阻力的指标', category: 'vascular' },
  { en: 'Pulsatility Index', zh: '搏动指数', abbr: 'PI', desc: '反映血管搏动性的指标', category: 'vascular' },
  { en: 'Systolic/Diastolic Ratio', zh: '收缩/舒张比值', abbr: 'S/D', desc: '收缩期与舒张期流速之比', category: 'vascular' },
  { en: 'Intima-Media Thickness', zh: '内中膜厚度', abbr: 'IMT', desc: '血管内膜与中膜的总厚度', category: 'vascular' },
  { en: 'Time-Averaged Maximum Velocity', zh: '时间平均最大流速', abbr: 'TAMAX', desc: '一个心动周期内最大流速的平均值', category: 'vascular' },

  // 腹部
  { en: 'Liver', zh: '肝脏', desc: '人体最大的实质性器官', category: 'abdomen' },
  { en: 'Kidney', zh: '肾脏', desc: '泌尿系统主要器官', category: 'abdomen' },
  { en: 'Spleen', zh: '脾脏', desc: '人体最大的淋巴器官', category: 'abdomen' },
  { en: 'Pancreas', zh: '胰腺', desc: '兼具内分泌和外分泌功能的器官', category: 'abdomen' },
  { en: 'Gallbladder', zh: '胆囊', desc: '储存和浓缩胆汁的囊状器官', category: 'abdomen' },
  { en: 'Portal Vein', zh: '门静脉', desc: '收集腹腔脏器血液汇入肝脏的静脉', category: 'abdomen' },

  // 小器官
  { en: 'Thyroid', zh: '甲状腺', desc: '颈部内分泌腺体', category: 'small-organ' },
  { en: 'Breast', zh: '乳腺', desc: '乳房腺体组织', category: 'small-organ' },
  { en: 'Testis', zh: '睾丸', desc: '男性生殖腺', category: 'small-organ' },
  { en: 'Prostate', zh: '前列腺', desc: '男性附属腺体', category: 'small-organ' },
  { en: 'Salivary Gland', zh: '唾液腺', desc: '分泌唾液的腺体', category: 'small-organ' },
]

export const ENGLISH_CATEGORIES = [
  { key: 'obstetrics', name: '产科', color: 'bg-pink-50 text-pink-700' },
  { key: 'cardiac', name: '心脏', color: 'bg-red-50 text-red-700' },
  { key: 'vascular', name: '血管', color: 'bg-blue-50 text-blue-700' },
  { key: 'abdomen', name: '腹部', color: 'bg-amber-50 text-amber-700' },
  { key: 'small-organ', name: '小器官', color: 'bg-purple-50 text-purple-700' },
] as const

export type EnglishCategoryKey = typeof ENGLISH_CATEGORIES[number]['key']
