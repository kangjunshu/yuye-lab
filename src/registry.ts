export type LabCategory =
  | '全部'
  | '色彩与排版'
  | '文字与气象'
  | '影像与时间'
  | '声音与生成'
  | '构成与尺度'

export interface LabExperiment {
  id: string
  num: string
  slug: string
  title: string
  category: Exclude<LabCategory, '全部'>
  accent: string
  summary: string
  wide?: boolean
  featured?: boolean
  paletteLinked?: boolean
}

export const LAB_CATEGORIES: LabCategory[] = [
  '全部',
  '色彩与排版',
  '文字与气象',
  '影像与时间',
  '声音与生成',
  '构成与尺度',
]

export const EXPERIMENTS: LabExperiment[] = [
  {
    id: 'chromat',
    num: '01',
    slug: 'chromat',
    title: '裕野色谱',
    category: '色彩与排版',
    accent: '#1F4068',
    summary: '原创配色档案、随机生成、图片取色、对比预览与海报导出。',
    featured: true,
    paletteLinked: true,
  },
  {
    id: 'kerning',
    num: '02',
    slug: 'kerning',
    title: '字间',
    category: '色彩与排版',
    accent: '#2B425E',
    summary: '中文字体、字距、行距、竖排与瑞士网格海报实验。',
    wide: true,
    paletteLinked: true,
  },
  {
    id: 'darkroom',
    num: '03',
    slug: 'darkroom',
    title: '暗房',
    category: '影像与时间',
    accent: '#5E4432',
    summary: '胶片颗粒、色散、印刷网点与纸上质感处理。',
    wide: true,
    paletteLinked: true,
  },
  {
    id: 'hours',
    num: '04',
    slug: 'hours',
    title: '光阴',
    category: '影像与时间',
    accent: '#3F4B52',
    summary: '年度、月度、每日时间进度可视化与数字排版。',
  },
  {
    id: 'preface',
    num: '05',
    slug: 'preface',
    title: '序章 · 虚构书店',
    category: '色彩与排版',
    accent: '#A85745',
    summary: '文学书籍封面生成与一座只陈列虚构书目的书店。',
    paletteLinked: true,
  },
  {
    id: 'frames',
    num: '06',
    slug: 'frames',
    title: '一日一帧',
    category: '影像与时间',
    accent: '#2E4C42',
    summary: '以日期、照片和一句短注组成的极简摄影档案。',
  },
  {
    id: 'ambient',
    num: '07',
    slug: 'ambient',
    title: '人间白噪音',
    category: '声音与生成',
    accent: '#526B72',
    summary: '纯本地合成的雨声、海浪、松风与黑胶环境播放器。',
  },
  {
    id: 'credits',
    num: '08',
    slug: 'credits',
    title: '散场 · 字幕',
    category: '影像与时间',
    accent: '#23314A',
    summary: '电影标题卡、双语字幕画幅与可滚动演职员表。',
    paletteLinked: true,
  },
  {
    id: 'soundform',
    num: '09',
    slug: 'soundform',
    title: '声形',
    category: '声音与生成',
    accent: '#1F5F8B',
    summary: '将声音频谱转化为同心环、柱阵与墨迹视觉海报。',
    paletteLinked: true,
  },
  {
    id: 'wind',
    num: '10',
    slug: 'wind',
    title: '风的形状',
    category: '声音与生成',
    accent: '#3B7EA1',
    summary: '交互式气象流场画布，用墨线描绘风速与湍流。',
    wide: true,
    paletteLinked: true,
  },
  {
    id: 'pattern',
    num: '11',
    slug: 'pattern',
    title: '织纹 · 构成 · 印记',
    category: '构成与尺度',
    accent: '#B63E32',
    summary: '东方几何织纹、包豪斯构成海报与极简藏书章生成。',
    wide: true,
    paletteLinked: true,
  },
  {
    id: 'format',
    num: '12',
    slug: 'format',
    title: '帧间 · 光谱 · 尺度',
    category: '构成与尺度',
    accent: '#C98A4B',
    summary: '视频分镜抽帧、24 小时昼夜光谱与纸张电影画幅比较。',
  },
  {
    id: 'weather',
    num: '13',
    slug: 'weather',
    title: '文字的天气',
    category: '文字与气象',
    accent: '#2D5670',
    summary: '让输入的诗句与正文置身风、雨、雪、雾、晴日、海浪与夜晚之中。',
    wide: true,
    paletteLinked: true,
  },
  {
    id: 'emotion',
    num: '14',
    slug: 'emotion',
    title: '情绪印刷厂',
    category: '构成与尺度',
    accent: '#9E4438',
    summary: '以六个抽象情绪参数驱动等高线、流体、网点与实验字体海报印刷。',
    wide: true,
    paletteLinked: true,
  },
  {
    id: 'lost',
    num: '15',
    slug: 'lost',
    title: '失物招领处',
    category: '影像与时间',
    accent: '#4A5859',
    summary: '收藏消逝之物的虚构档案馆：海风、停电的晚自习与未寄出的信。',
    wide: true,
  },
]

export const YUYE_SITES = [
  { name: 'HOME', label: '个人主页', href: 'https://kangjs.cc/', external: true },
  { name: 'BLOG', label: '文学与思想', href: 'https://kangjs.cc/blog/', external: true },
  { name: 'LAB', label: '设计与技术实验', href: '#/', external: false },
  { name: 'INDEX', label: '作品与年度档案', href: 'https://kangjunshu.github.io/yuye-studio/', external: true },
]

export const SAMPLE_PHOTOS = [
  { id: 's0', label: '海堤', src: './samples/0.webp' },
  { id: 's1', label: '蓝调', src: './samples/1.webp' },
  { id: 's4', label: '山雾', src: './samples/4.webp' },
  { id: 's8', label: '日暮', src: './samples/8.webp' },
  { id: 's11', label: '窗光', src: './samples/11.webp' },
  { id: 's13', label: '远岸', src: './samples/13.webp' },
]
