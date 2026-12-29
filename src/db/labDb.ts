import Dexie, { type Table } from 'dexie'

export interface EmotionPrintRecord {
  id: string
  code: string
  mode: string
  seed: string
  title: string
  params: {
    intensity: number
    order: number
    warmth: number
    distance: number
    flow: number
    time: number
  }
  paletteColors: [string, string, string, string, string]
  thumbnail: string
  createdAt: number
}

export type LostCategory = '声音' | '信件' | '季节' | '场所' | '物件' | '光影'
export type SoundCue = 'none' | 'rain' | 'sea' | 'wind' | 'train' | 'vinyl' | 'room'

export interface LostItemRecord {
  id: string
  code: string
  title: string
  category: LostCategory
  lostDate: string
  lostPlace: string
  description: string
  image: string
  soundCue: SoundCue
  archivedAt: string
  status: 'published' | 'pending'
  curator?: boolean
  createdAt: number
}

export interface DiaryFrameRecord {
  id: string
  date: string
  location: string
  note: string
  image: string
  createdAt: number
}

export interface FictionalBookRecord {
  id: string
  title: string
  author: string
  series: string
  edition: string
  layout: string
  paletteColors: [string, string, string, string, string]
  blurb: string
  createdAt: number
}

class YuyeLabDB extends Dexie {
  emotionPrints!: Table<EmotionPrintRecord, string>
  lostItems!: Table<LostItemRecord, string>
  diaryFrames!: Table<DiaryFrameRecord, string>
  fictionalBooks!: Table<FictionalBookRecord, string>

  constructor() {
    super('YuyeLabArchiveDB')
    this.version(1).stores({
      emotionPrints: 'id, createdAt, mode',
      lostItems: 'id, code, category, status, createdAt',
      diaryFrames: 'id, date, createdAt',
      fictionalBooks: 'id, createdAt',
    })
  }
}

export const labDb = new YuyeLabDB()

export const SEED_LOST_ITEMS: LostItemRecord[] = [
  {
    id: 'lf-001',
    code: 'LF-2026-001',
    title: '五点二十的防波堤海风',
    category: '季节',
    lostDate: '2025-10-14',
    lostPlace: '广西北海 · 银滩西侧防波堤',
    description:
      '那天课表排得很松，下午五点多骑车到海边时，风刚从南面转过来，带着一点没晒干的盐味。坐在水泥阶梯上等天色从灰白沉成淡蓝，后来再回到同一个位置，风向早就换了。',
    image: './samples/0.webp',
    soundCue: 'sea',
    archivedAt: '2026-01-12',
    status: 'published',
    curator: true,
    createdAt: 1768200000000,
  },
  {
    id: 'lf-002',
    code: 'LF-2026-002',
    title: '高三晚自习停电的那十分钟',
    category: '光影',
    lostDate: '2024-11-08',
    lostPlace: '河南驻马店 · 教学楼四楼靠窗',
    description:
      '日光灯管啪地熄下去的一瞬间，整栋楼突然安静半拍，紧接着走廊里亮起十几束手机手电的光。没人翻试卷了，有人推开窗户说外面起风了。十分钟后来电，大家又低头写完最后两道大题。',
    image: './samples/11.webp',
    soundCue: 'room',
    archivedAt: '2026-01-15',
    status: 'published',
    curator: true,
    createdAt: 1768400000000,
  },
  {
    id: 'lf-003',
    code: 'LF-2026-003',
    title: '没有寄出的明信片',
    category: '信件',
    lostDate: '2025-07-21',
    lostPlace: '西安 · 书院门旧书铺门口邮筒',
    description:
      '邮票贴好了，地址也写得比平时工整。在邮筒前站了两分钟，发现背面那句话写得太长，反而不知道怎么结尾。后来它一直夹在笔记本第六十页里，搬宿舍时再翻出来，边角已经微微卷起。',
    image: './samples/8.webp',
    soundCue: 'wind',
    archivedAt: '2026-02-02',
    status: 'published',
    curator: true,
    createdAt: 1769000000000,
  },
  {
    id: 'lf-004',
    code: 'LF-2026-004',
    title: '旧广播室里多出来的一声叹气',
    category: '声音',
    lostDate: '2025-09-29',
    lostPlace: '北海 · 校园实验楼二层录音间',
    description:
      '剪辑校庆旁白时，在两段波形中间发现一秒多没消掉的底噪——有人把耳机摘下来，对着关着灯的玻璃窗轻声说了一句“终于录完了”。导成成品时按规范剪掉了，但总觉得那才是整条片子最真实的地方。',
    image: './samples/1.webp',
    soundCue: 'vinyl',
    archivedAt: '2026-02-18',
    status: 'published',
    curator: true,
    createdAt: 1770000000000,
  },
  {
    id: 'lf-005',
    code: 'LF-2026-005',
    title: '去年夏天的最后一场阵雨',
    category: '季节',
    lostDate: '2025-08-30',
    lostPlace: '驻马店 · 放学后的梧桐路',
    description:
      '雨来得很快，只下了二十分钟。屋檐底下挤满了等车的人，柏油路面上浮起一层淡淡的土腥气。雨停后云缝漏下一线斜阳，大家都以为夏天还很长，其实返校那天早晚已经要加外套了。',
    image: './samples/4.webp',
    soundCue: 'rain',
    archivedAt: '2026-03-01',
    status: 'published',
    curator: true,
    createdAt: 1771000000000,
  },
  {
    id: 'lf-006',
    code: 'LF-2026-006',
    title: '铁轨旁放学后的风',
    category: '场所',
    lostDate: '2024-05-19',
    lostPlace: '城郊 · 废弃支线道口',
    description:
      '黄昏时分道口早已没有火车经过，栏杆漆面剥落得像旧地图。偶尔和同学绕远路经过，把书包搭在肩上慢慢走，什么重大的话题也没聊，只记得草坡上的风一直往东吹。',
    image: './samples/13.webp',
    soundCue: 'train',
    archivedAt: '2026-03-11',
    status: 'published',
    curator: true,
    createdAt: 1772000000000,
  },
  {
    id: 'lf-007',
    code: 'LF-2026-007',
    title: '褪色的社团工作牌',
    category: '物件',
    lostDate: '2025-12-03',
    lostPlace: '大礼堂后台 · 左侧音控桌旁',
    description:
      '亚克力外壳上有一道搬三脚架时刮出来的细痕，挂绳蓝得发灰。活动散场后人群走空，只剩它留在贴满胶带的桌面上。等我想起折回去找时，灯已经全关了。',
    image: './samples/0.webp',
    soundCue: 'room',
    archivedAt: '2026-03-22',
    status: 'published',
    curator: true,
    createdAt: 1773000000000,
  },
  {
    id: 'lf-008',
    code: 'LF-2026-008',
    title: '十七岁那天借出的耳机',
    category: '声音',
    lostDate: '2023-10-06',
    lostPlace: '北站候车厅 · 东侧长椅',
    description:
      '发车前还剩十五分钟，把右边那只耳机递过去，歌刚好放到间奏。列车广播催了一遍又一遍，后来各自换了城市、换了歌单，那首曲子的前奏再响起时，耳朵却还记得那天的音量。',
    image: './samples/8.webp',
    soundCue: 'train',
    archivedAt: '2026-04-02',
    status: 'published',
    curator: true,
    createdAt: 1774000000000,
  },
]

export const SEED_DIARY_FRAMES: DiaryFrameRecord[] = [
  { id: 'df-1', date: '2026.12.26', location: '北海 · 防波堤', note: '风把天边的蓝吹得很薄，适合慢门。', image: './samples/0.webp', createdAt: 1798200000000 },
  { id: 'df-2', date: '2026.12.19', location: '北海 · 操场北侧', note: '雨停二十分钟，水洼里刚好留下一片天空。', image: './samples/1.webp', createdAt: 1797600000000 },
  { id: 'df-3', date: '2026.11.28', location: '桂北 · 山道', note: '雾一直没有散开，远处的树只剩轮廓。', image: './samples/4.webp', createdAt: 1795800000000 },
  { id: 'df-4', date: '2026.11.09', location: '镰仓 · 平交道', note: '电车开过去之后，海面忽然安静下来。', image: './samples/8.webp', createdAt: 1794100000000 },
  { id: 'df-5', date: '2026.10.22', location: '北艺 · 东楼窗边', note: '五点钟的斜光刚好落在桌面边缘。', image: './samples/11.webp', createdAt: 1792600000000 },
  { id: 'df-6', date: '2026.10.05', location: '北部湾 · 远岸', note: '退潮以后，整片沙滩像一张没印完的纸。', image: './samples/13.webp', createdAt: 1791100000000 },
]

export const SEED_BOOKS: FictionalBookRecord[] = [
  {
    id: 'bk-1',
    title: '潮汐备忘录',
    author: '裕野',
    series: '海岸文库 01',
    edition: '初版 · 2026',
    layout: 'swiss',
    paletteColors: ['#F4F2EE', '#CFD9E0', '#244A6E', '#D18C6D', '#18212B'],
    blurb: '记录十二次没来得及拍下来的退潮时刻。',
    createdAt: 1798000000000,
  },
  {
    id: 'bk-2',
    title: '未寄出的信',
    author: '林叙',
    series: '纸间丛书 04',
    edition: '虚构印本',
    layout: 'iwanami',
    paletteColors: ['#F7F3EA', '#E3D7C3', '#2B425E', '#A85745', '#231F1B'],
    blurb: '七封贴好邮票却一直留在抽屉里的信件。',
    createdAt: 1797000000000,
  },
  {
    id: 'bk-3',
    title: '夜行电台',
    author: '周明远',
    series: '声音档案 02',
    edition: '夜间特辑',
    layout: 'vertical',
    paletteColors: ['#EFECE6', '#C9C4BA', '#29323D', '#C2813B', '#14171B'],
    blurb: '凌晨一点以后，调频表盘上残留的二十三句旁白。',
    createdAt: 1796000000000,
  },
  {
    id: 'bk-4',
    title: '构成与留白',
    author: '陈安',
    series: '网格手册 07',
    edition: '第二印',
    layout: 'bauhaus',
    paletteColors: ['#F7F5F0', '#E3E0D8', '#33363B', '#A63A32', '#121316'],
    blurb: '关于印刷边距、铅字间隙与秩序感的日常笔记。',
    createdAt: 1795000000000,
  },
  {
    id: 'bk-5',
    title: '十月松林',
    author: '陆知行',
    series: '北风随笔 03',
    edition: '限量编号',
    layout: 'minimal',
    paletteColors: ['#F1F2EE', '#CBD3C9', '#2E4C42', '#9C7A54', '#161E1B'],
    blurb: '在山间薄雾里步行四天之后写下的短篇。',
    createdAt: 1794000000000,
  },
  {
    id: 'bk-6',
    title: '雨后操场',
    author: '苏晴',
    series: '校园影集 09',
    edition: '摄影画册',
    layout: 'swiss',
    paletteColors: ['#F2F5F7', '#C8D8E4', '#1F5F8B', '#5BA4C4', '#14202C'],
    blurb: '暴雨刚停时跑道上的积水与晚霞倒影。',
    createdAt: 1793000000000,
  },
]

let seeded = false
export async function ensureLabSeeded() {
  if (seeded) return
  seeded = true
  try {
    if ((await labDb.lostItems.count()) === 0) {
      await labDb.lostItems.bulkPut(SEED_LOST_ITEMS)
    }
    if ((await labDb.diaryFrames.count()) === 0) {
      await labDb.diaryFrames.bulkPut(SEED_DIARY_FRAMES)
    }
    if ((await labDb.fictionalBooks.count()) === 0) {
      await labDb.fictionalBooks.bulkPut(SEED_BOOKS)
    }
  } catch {
    // IndexedDB unavailable in restricted private browsing
  }
}
