export default typeof definePageConfig === 'function'
  ? definePageConfig({ navigationBarTitleText: '医算' })
  : { navigationBarTitleText: '医算' }