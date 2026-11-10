/**
 * ============================================================================
 * 超智助手 · 学习中心静态资料（术语表 / 标准切面 / 检查规范）
 * 面向超声医学生的基础学习内容。
 * ============================================================================
 */

export interface TermDef {
  term: string
  en?: string
  desc: string
}

export interface SectionDef {
  name: string
  items: TermDef[]
}

// 超声基础术语
export const TERM_SECTIONS: SectionDef[] = [
  {
    name: '回声强度',
    items: [
      { term: '高回声', en: 'Hyperechoic', desc: '回声高于周围正常组织，如结石、钙化灶、强反射界面。' },
      { term: '等回声', en: 'Isoechoic', desc: '回声与周围正常组织接近，需结合边界、包膜等特征判断病变。' },
      { term: '低回声', en: 'Hypoechoic', desc: '回声低于周围正常组织，如实性肿块、均匀疏松组织。' },
      { term: '无回声', en: 'Anechoic', desc: '内部无回声，透声好，多见于囊肿、膀胱、胆囊等含液结构。' },
    ],
  },
  {
    name: '声像图伪像',
    items: [
      { term: '后方声影', en: 'Acoustic shadow', desc: '强反射物（结石、钙化）后方出现的低回声带，提示高衰减。' },
      { term: '侧方声影', en: 'Lateral shadow', desc: '囊肿、结节两侧边缘出现的折射性低回声带。' },
      { term: '后方回声增强', en: 'Posterior enhancement', desc: '含液结构后方透声增强，是典型囊性病变表现。' },
    ],
  },
  {
    name: '多普勒与血流',
    items: [
      { term: '多普勒效应', en: 'Doppler effect', desc: '声源与接收者相对运动导致频率改变，用于测量血流速度与方向。' },
      { term: '脉冲多普勒 PW', en: 'Pulsed wave', desc: '同一晶片发射并接收，可定位取样，但高速血流受限（混叠）。' },
      { term: '连续波多普勒 CW', en: 'Continuous wave', desc: '连续发射接收，可测高速血流（如胸主动脉、重度狭窄），但无距离分辨。' },
      { term: '彩色多普勒', en: 'Color Doppler', desc: '以颜色叠加显示血流方向与速度，朝向探头为红、背离为蓝（约定）。' },
    ],
  },
  {
    name: '血流参数',
    items: [
      { term: '峰值流速 PSV', en: 'Peak systolic velocity', desc: '收缩期最大血流速度，评估狭窄与高动力状态。' },
      { term: '舒张末期流速 EDV', en: 'End-diastolic velocity', desc: '舒张末期最低血流速度，反映下游阻力。' },
      { term: '阻力指数 RI', en: 'Resistance index', desc: 'RI=(PSV−EDV)/PSV，反映血管阻力，阻力增大时升高。' },
      { term: '搏动指数 PI', en: 'Pulsatility index', desc: 'PI=(PSV−EDV)/平均血流速度，对阻力更敏感的分流量血流指标。' },
      { term: 'S/D 比值', en: 'S/D ratio', desc: '收缩期峰值流速与舒张末期流速之比，常用于胎儿脐动脉。' },
    ],
  },
]

// 标准切面
export const SCAN_SECTIONS: SectionDef[] = [
  {
    name: '腹部超声',
    items: [
      { term: '肝右叶经下腔静脉切面', desc: '纵切观察肝右叶、下腔静脉、门静脉右支主干，评估肝脏回声与占位。' },
      { term: '胰腺水平横切面', desc: '横切显示胰头、胰体、胰尾及周围血管（门静脉、肠系膜上动脉）。' },
      { term: '右肾纵切面', desc: '纵切观察肾实质厚度、皮髓质界限、集合系统与输尿管上段。' },
      { term: '脾脏肋间切面', desc: '左肋间斜切显示脾脏长径、厚度及脾门血管。' },
    ],
  },
  {
    name: '产科超声',
    items: [
      { term: '丘脑水平横切面', desc: '测量双顶径(BPD)与头围(HC)的标准平面，需显示透明隔腔、丘脑。' },
      { term: '上腹部横切面', desc: '测量腹围(AC)的标准平面，显示胃泡、门静脉窦，切面需圆整。' },
      { term: '股骨纵切面', desc: '测量股骨长(FL)的平面，显示股骨两端骨化中心，声束与股骨干垂直。' },
      { term: '四腔心切面', desc: '显示胎儿心脏四腔结构，评估左右心对称、房室瓣形态与心包。' },
    ],
  },
  {
    name: '心脏超声',
    items: [
      { term: '胸骨旁左室长轴切面', desc: '评估左室腔、室间隔、主动脉根部、二尖瓣与左房，测左室内径。' },
      { term: '心尖四腔心切面', desc: '显示四个心腔与房室瓣，评估整体与节段性室壁运动。' },
      { term: '胸骨旁短轴切面', desc: '观察左室短轴各节段运动、二尖瓣水平、腱索及乳头肌水平。' },
    ],
  },
  {
    name: '浅表器官',
    items: [
      { term: '甲状腺横切面', desc: '横切显示甲状腺左右叶、峡部与颈动脉/颈内静脉，测厚度。' },
      { term: '甲状腺纵切面', desc: '纵切显示甲状腺长轴，用于测量上下径与结节定位。' },
    ],
  },
]

// 检查规范与安全
export const SAFETY_NOTES: TermDef[] = [
  { term: '机械指数 MI', desc: '反映空化效应风险，产科宜保持低输出，减少固定切面停留时间。' },
  { term: '热指数 TI', desc: '反映组织温升风险，骨骼/胎儿等热敏感区域应降低输出并缩短照射时间。' },
  { term: 'ALARA 原则', desc: '在满足诊断需求的前提下，采用尽可能低、尽可能短的超声输出。' },
  { term: '空腹检查', desc: '胆囊、胰腺、胃肠道检查常规需空腹 8 小时以上，减少肠气干扰。' },
  { term: '憋尿检查', desc: '膀胱、子宫附件（经腹）需适度充盈膀胱作声窗。' },
]