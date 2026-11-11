export default defineAppConfig({
  pages: [
    'pages/index/index',
    'pages/tools/index',
    'pages/learn/index',
    'pages/english/index',
    'pages/profile/index',
    'pages/calc/index',
    'pages/subcalc/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#0d9488',
    navigationBarTitleText: '超智助手',
    navigationBarTextStyle: 'white'
  },
  tabBar: {
    color: '#9ca3af',
    selectedColor: '#0d9488',
    backgroundColor: '#ffffff',
    borderStyle: 'black',
    list: [
      {
        pagePath: 'pages/index/index',
        text: '首页',
        iconPath: './assets/tabbar/house.png',
        selectedIconPath: './assets/tabbar/house-active.png'
      },
      {
        pagePath: 'pages/tools/index',
        text: '医算',
        iconPath: './assets/tabbar/calculator.png',
        selectedIconPath: './assets/tabbar/calculator-active.png'
      },
      {
        pagePath: 'pages/learn/index',
        text: '学习',
        iconPath: './assets/tabbar/book-open.png',
        selectedIconPath: './assets/tabbar/book-open-active.png'
      },
      {
        pagePath: 'pages/profile/index',
        text: '我的',
        iconPath: './assets/tabbar/user.png',
        selectedIconPath: './assets/tabbar/user-active.png'
      }
    ]
  }
})