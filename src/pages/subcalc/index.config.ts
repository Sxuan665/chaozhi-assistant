export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '计算工具' })
  : { navigationBarTitleText: '计算工具' }
