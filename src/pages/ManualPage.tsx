import { ArrowLeft } from 'lucide-react'
import { useLab } from '../state/labStore'

const DEPS = [
  { name: 'react / react-dom', ver: '^19.1.0', license: 'MIT', role: '界面与组件状态' },
  { name: '@radix-ui/react-*', ver: 'Latest', license: 'MIT', role: '无障碍滑块、开关、页签、弹层与抽屉' },
  { name: 'react-colorful', ver: 'Latest', license: 'MIT', role: '现代轻量取色器组件' },
  { name: 'culori', ver: 'Latest', license: 'MIT', role: 'OKLCH 感知均匀色彩空间与对比度计算' },
  { name: 'vite', ver: '^7.1.0', license: 'MIT', role: '静态构建与本地预览' },
  { name: 'gsap', ver: '^3.12.7', license: 'Standard', role: '克制的入场微动效' },
  { name: 'lenis', ver: '^1.2.3', license: 'MIT', role: '平滑滚动（遵循减少动态偏好）' },
  { name: 'simplex-noise', ver: '^4.0.3', license: 'MIT', role: '流场、天气与情绪噪声' },
  { name: 'd3-contour', ver: '^4.0.2', license: 'ISC', role: '情绪印刷厂真实等高线' },
  { name: 'html-to-image', ver: '^1.11.13', license: 'MIT', role: '封面、快照与展品卡 PNG 导出' },
  { name: 'dexie', ver: '^4.0.11', license: 'Apache-2.0', role: 'IndexedDB 本地数据存储' },
  { name: 'lucide-react', ver: '^0.487.0', license: 'ISC', role: '统一细线图标系统' },
]

export function ManualPage() {
  const { navigate } = useLab()

  return (
    <article className="manual-article">
      <a
        href="#/"
        className="studio-back"
        onClick={e => {
          e.preventDefault()
          navigate('/')
        }}
      >
        <ArrowLeft className="icon" style={{ width: 16, height: 16 }} />
        返回目录
      </a>

      <h1>设计规范与维护手册</h1>

      <section className="manual-section">
        <h2>一、与个人主页统一的视觉体系</h2>
        <div className="manual-swatches">
          {[
            ['主背景纸面', '#FFFFFF'],
            ['卡片底色', '#FBFBFB'],
            ['柔和冷灰', '#F6F7F9'],
            ['裕野天蓝', '#1F95F2'],
            ['深石板墨', '#11161D'],
            ['辅助文字', '#636C78'],
          ].map(([label, hex]) => (
            <div key={label}>
              <div className="manual-swatch-block" style={{ background: hex }} />
              <div style={{ fontSize: 14.5 }}>{label}</div>
              <div className="mono" style={{ fontSize: 13, color: 'var(--muted)' }}>{hex}</div>
            </div>
          ))}
        </div>
        <p>
          YUYE LAB 与个人主页（<code>kangjs.cc</code>）共享完全一致的设计语言：纯白底色（深色 <code>#141414</code>）、<code>#FBFBFB</code> 卡片表面、<code>#F6F7F9</code> 冷灰垫底、<code>hsl(207 90% 54%)</code> 裕野天蓝、双层渐进磨砂玻璃顶栏、圆形液态玻璃按钮、<code>16px / 17px / 19px / 26px</code> 圆角卡片与胶囊分段控件。
        </p>
        <p>
          品牌标识沿用细长体 <code>Tall</code> 与右上角天蓝光点，正文与标题使用自托管 <code>IBM Plex Sans</code> 与 <code>Yuye Text SC</code>。全站正文锁定 <code>16px</code>，输入框不小于 <code>16px</code>，移动端参数自动收纳至圆角底部抽屉。
        </p>
      </section>

      <section className="manual-section">
        <h2>二、开源依赖与许可证清单</h2>
        <div style={{ overflowX: 'auto' }}>
          <table className="manual-table">
            <thead>
              <tr>
                <th>依赖包</th>
                <th>版本</th>
                <th>许可证</th>
                <th>用途</th>
              </tr>
            </thead>
            <tbody>
              {DEPS.map(d => (
                <tr key={d.name}>
                  <td className="mono">{d.name}</td>
                  <td className="mono" style={{ color: 'var(--muted)' }}>{d.ver}</td>
                  <td>{d.license}</td>
                  <td style={{ color: 'var(--ink-secondary)' }}>{d.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="manual-section">
        <h2>三、部署与自建后端</h2>
        <p>
          执行 <code>npm run build</code> 后将 <code>dist/</code> 上传至 Ubuntu + 宝塔站点根目录即可静态运行。因配置了相对路径 <code>base: &apos;./&apos;</code> 与 Hash 路由，同时兼容 GitHub Pages 子路径与独立域名根目录。
        </p>
        <p>
          《失物招领处》默认以浏览器本地 IndexedDB 演示；如需多人匿名投稿与审核，可部署开源单文件后端 <strong>PocketBase</strong>，并配置 <code>VITE_POCKETBASE_URL</code> 重新构建。
        </p>
      </section>
    </article>
  )
}
