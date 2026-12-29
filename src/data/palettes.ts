export interface LabPalette {
  id: string
  code: string
  name: string
  note: string
  category: '海雾' | '纸墨' | '日暮' | '胶片' | '建筑'
  colors: [string, string, string, string, string] // [bg, surface, primary, accent, ink]
}

export const COLOR_ROLES = ['底纸', '辅面', '主色', '点睛', '墨色'] as const

export const PALETTES: LabPalette[] = [
  {
    id: 'beibu-dusk',
    code: 'YC-01',
    name: '北部湾的傍晚',
    note: '潮退之后的浅灰蓝与最后一缕橘粉天际。',
    category: '海雾',
    colors: ['#F4F2EE', '#CFD9E0', '#244A6E', '#D18C6D', '#18212B'],
  },
  {
    id: 'unsent-letter',
    code: 'YC-02',
    name: '未寄出的信',
    note: '泛黄信纸、旧邮票与干透的靛蓝钢笔墨。',
    category: '纸墨',
    colors: ['#F7F3EA', '#E3D7C3', '#2B425E', '#A85745', '#231F1B'],
  },
  {
    id: 'after-rain-blue',
    code: 'YC-03',
    name: '雨后蓝调',
    note: '操场积水倒映出的低饱和青空与云影。',
    category: '海雾',
    colors: ['#F2F5F7', '#C8D8E4', '#1F5F8B', '#5BA4C4', '#14202C'],
  },
  {
    id: 'asakusa-snow',
    code: 'YC-04',
    name: '浅草初雪',
    note: '朱漆屋檐与冷白积雪之间的克制对照。',
    category: '建筑',
    colors: ['#F8F7F4', '#DFDCD5', '#3A434D', '#B63E32', '#17191D'],
  },
  {
    id: 'october-pine',
    code: 'YC-05',
    name: '十月松林',
    note: '山谷薄雾下沉静的墨绿与枯叶赭。',
    category: '胶片',
    colors: ['#F1F2EE', '#CBD3C9', '#2E4C42', '#9C7A54', '#161E1B'],
  },
  {
    id: 'old-bookshop',
    code: 'YC-06',
    name: '旧书店黄昏',
    note: '木质书架与四十瓦钨丝灯留下的暖调阴影。',
    category: '纸墨',
    colors: ['#F5EFE4', '#DBCDB8', '#5E4432', '#B8763F', '#201812'],
  },
  {
    id: 'porcelain-cool',
    code: 'YC-07',
    name: '白瓷微凉',
    note: '博物馆玻璃柜里的青白釉与素灰衬底。',
    category: '纸墨',
    colors: ['#F4F6F6', '#D7DFDF', '#526B72', '#8BA7A8', '#1A2224'],
  },
  {
    id: 'changan-night',
    code: 'YC-08',
    name: '长安夏夜',
    note: '古城墙灯带与深夜石青色天幕。',
    category: '建筑',
    colors: ['#F3F0EC', '#C9CDD4', '#23314A', '#C98A4B', '#121620'],
  },
  {
    id: 'film-400',
    code: 'YC-09',
    name: '老胶片 400',
    note: '略带青灰暗部与暖肤高光的负片色调。',
    category: '胶片',
    colors: ['#F2EFE8', '#D3CFC4', '#3D5659', '#C47B5B', '#1C1D1B'],
  },
  {
    id: 'sea-fog',
    code: 'YC-10',
    name: '海雾未散',
    note: '清晨五点半还没看清防波堤的银灰海面。',
    category: '海雾',
    colors: ['#F3F4F4', '#D6DCDE', '#637682', '#9DB0BA', '#1D2429'],
  },
  {
    id: 'ginkgo-window',
    code: 'YC-11',
    name: '银杏落窗',
    note: '教学楼北窗的秋日明黄与水泥灰墙。',
    category: '日暮',
    colors: ['#F7F5EE', '#E4DEC7', '#4E564E', '#C99B2E', '#1E201C'],
  },
  {
    id: 'deep-echo',
    code: 'YC-12',
    name: '深海回声',
    note: '潜入十米水深后只剩群青与灰白浮泡。',
    category: '海雾',
    colors: ['#EDF1F5', '#BAC8D6', '#102C49', '#3B7EA1', '#0D1824'],
  },
  {
    id: 'rainy-alley',
    code: 'YC-13',
    name: '青砖雨巷',
    note: '梅雨季湿透的青砖、瓦檐和石阶苔痕。',
    category: '建筑',
    colors: ['#F1F1EE', '#CFD2CE', '#3F4B52', '#6F8272', '#171C1E'],
  },
  {
    id: 'ink-trace',
    code: 'YC-14',
    name: '纸间墨痕',
    note: '极端克制的瑞士排印黑白灰与一滴朱砂。',
    category: '纸墨',
    colors: ['#F7F5F0', '#E3E0D8', '#33363B', '#A63A32', '#121316'],
  },
  {
    id: 'kamakura-sunset',
    code: 'YC-15',
    name: '落日镰仓',
    note: '电车驶过平交道时斜照在海面的淡玫金。',
    category: '日暮',
    colors: ['#F8F2EE', '#DFC9C2', '#3B5673', '#D47F6A', '#1E1D21'],
  },
  {
    id: 'winter-radio',
    code: 'YC-16',
    name: '冬夜电台',
    note: '深夜调频表盘上微亮的暖琥珀与静默墨底。',
    category: '胶片',
    colors: ['#EFECE6', '#C9C4BA', '#29323D', '#C2813B', '#14171B'],
  },
]
