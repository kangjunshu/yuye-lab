export type CurationGroupId =
  | 'color-visual'
  | 'type-editorial'
  | 'image-sound'
  | 'time-nature'
  | 'emotion-memory'

export interface CurationGroup {
  id: CurationGroupId
  title: string
  note: string
}

export interface LabExperiment {
  id: string
  num: string
  slug: string
  title: string
  group: CurationGroupId
  accent: string
  shaderName: string
  shaderLabel: string
  summary: string
  span?: 'feature' | 'half' | 'wide' | 'narrow' | 'third'
  paletteLinked?: boolean
}

export const CURATION_GROUPS: CurationGroup[] = [
  { id: 'color-visual', title: '色彩与视觉', note: '从光谱秩序到几何纹样，让颜色和图形自己说话。' },
  { id: 'type-editorial', title: '文字与排版', note: '汉字间隙、纸面网格与书籍装帧的数字实验。' },
  { id: 'image-sound', title: '影像与声音', note: '暗房质感、银幕画幅，以及看得见的声波与白噪音。' },
  { id: 'time-nature', title: '时间与自然', note: '把流动的一年、风向与气象变化落到纸面上。' },
  { id: 'emotion-memory', title: '情绪与记忆', note: '用算法印制抽象心境，用档案保存消逝之物。' },
]

export const EXPERIMENTS: LabExperiment[] = [
  {
    id: 'chromat',
    num: '01',
    slug: 'chromat',
    title: '裕野色谱',
    group: 'color-visual',
    accent: '#4FB6FF',
    shaderName: 'Iridescence',
    shaderLabel: 'RB · Iridescence',
    summary: '原创配色档案、OKLCH 调色、图片取色、对比度校验与海报导出。',
    span: 'feature',
    paletteLinked: true,
  },
  {
    id: 'pattern',
    num: '11',
    slug: 'pattern',
    title: '织纹 · 构成 · 印记',
    group: 'color-visual',
    accent: '#F06A5E',
    shaderName: 'RippleGrid',
    shaderLabel: 'RB · RippleGrid',
    summary: '东方几何织纹、包豪斯构成海报与极简藏书章生成。',
    span: 'half',
    paletteLinked: true,
  },
  {
    id: 'format',
    num: '12',
    slug: 'format',
    title: '帧间 · 光谱 · 尺度',
    group: 'color-visual',
    accent: '#F2B166',
    shaderName: 'Prism',
    shaderLabel: 'RB · Prism',
    summary: '24 小时昼夜光谱、纸张与电影画幅对比以及视频分镜抽帧。',
    span: 'half',
  },
  {
    id: 'kerning',
    num: '02',
    slug: 'kerning',
    title: '字间',
    group: 'type-editorial',
    accent: '#6BA8FF',
    shaderName: 'DotGrid',
    shaderLabel: 'RB · DotGrid',
    summary: '中文字体、字距、行距、竖排与网格海报排版实验。',
    span: 'wide',
    paletteLinked: true,
  },
  {
    id: 'preface',
    num: '05',
    slug: 'preface',
    title: '序章 · 虚构书店',
    group: 'type-editorial',
    accent: '#E0846C',
    shaderName: 'Silk',
    shaderLabel: 'RB · Silk',
    summary: '文学书籍封面设计与一座只陈列虚构书目的小书店。',
    span: 'narrow',
    paletteLinked: true,
  },
  {
    id: 'darkroom',
    num: '03',
    slug: 'darkroom',
    title: '暗房',
    group: 'image-sound',
    accent: '#C9966E',
    shaderName: 'Dither',
    shaderLabel: 'RB · Dither',
    summary: '胶片颗粒、色散、印刷网点与前后对比处理。',
    span: 'wide',
    paletteLinked: true,
  },
  {
    id: 'credits',
    num: '08',
    slug: 'credits',
    title: '散场 · 字幕',
    group: 'image-sound',
    accent: '#7A9EFF',
    shaderName: 'SideRays',
    shaderLabel: 'RB · SideRays',
    summary: '宽银幕双语字幕、电影标题卡与滚动演职员表。',
    span: 'narrow',
    paletteLinked: true,
  },
  {
    id: 'soundform',
    num: '09',
    slug: 'soundform',
    title: '声形',
    group: 'image-sound',
    accent: '#48D1FF',
    shaderName: 'MagicRings',
    shaderLabel: 'RB · MagicRings',
    summary: '将实时声波频谱转化为同心声环、柱阵与墨迹海报。',
    span: 'half',
    paletteLinked: true,
  },
  {
    id: 'ambient',
    num: '07',
    slug: 'ambient',
    title: '人间白噪音',
    group: 'image-sound',
    accent: '#59C7B9',
    shaderName: 'SoftAurora',
    shaderLabel: 'RB · SoftAurora',
    summary: '浏览器本地合成雨声、海浪、松风与黑胶环境音。',
    span: 'half',
  },
  {
    id: 'hours',
    num: '04',
    slug: 'hours',
    title: '光阴',
    group: 'time-nature',
    accent: '#88A6FF',
    shaderName: 'LightPillar',
    shaderLabel: 'RB · LightPillar',
    summary: '年度、月度与今日时间进度的安静可视化。',
    span: 'third',
  },
  {
    id: 'wind',
    num: '10',
    slug: 'wind',
    title: '风的形状',
    group: 'time-nature',
    accent: '#58C4F6',
    shaderName: 'Threads',
    shaderLabel: 'RB · Threads',
    summary: '随指针与湍流变化的交互式气象流场画布。',
    span: 'third',
    paletteLinked: true,
  },
  {
    id: 'weather',
    num: '13',
    slug: 'weather',
    title: '文字的天气',
    group: 'time-nature',
    accent: '#7EC8FF',
    shaderName: 'Galaxy',
    shaderLabel: 'RB · Galaxy',
    summary: '让诗句与正文置身风、雨、雪、雾、晴日、海浪与夜晚之中。',
    span: 'third',
    paletteLinked: true,
  },
  {
    id: 'emotion',
    num: '14',
    slug: 'emotion',
    title: '情绪印刷厂',
    group: 'emotion-memory',
    accent: '#FF7066',
    shaderName: 'Plasma',
    shaderLabel: 'RB · Plasma',
    summary: '六个抽象参数驱动等高线、流体、网点与实验字体海报印制。',
    span: 'wide',
    paletteLinked: true,
  },
  {
    id: 'lost',
    num: '15',
    slug: 'lost',
    title: '失物招领处',
    group: 'emotion-memory',
    accent: '#8F9BFF',
    shaderName: 'DarkVeil',
    shaderLabel: 'RB · DarkVeil',
    summary: '收藏海风、停电的晚自习与未寄出信件的虚构档案馆。',
    span: 'narrow',
  },
  {
    id: 'frames',
    num: '06',
    slug: 'frames',
    title: '一日一帧 · 画幅',
    group: 'emotion-memory',
    accent: '#63D6AD',
    shaderName: 'LightRays',
    shaderLabel: 'RB · LightRays',
    summary: '以日期、画幅构图线与一句话短注归档日常影像。',
    span: 'feature',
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
