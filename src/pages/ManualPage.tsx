import { ArrowLeft } from 'lucide-react'
import { useLab } from '../state/labStore'

const DEPS = [
  { name: 'react / react-dom', ver: '^19.1.0', license: 'MIT', role: '界面与组件状态' },
  { name: 'vite', ver: '^7.1.0', license: 'MIT', role: '静态构建与本地预览' },
  { name: 'gsap', ver: '^3.12.7', license: 'Standard / GreenSock', role: '首页目录入场与微交互动画' },
  { name: 'lenis', ver: '^1.2.3', license: 'MIT', role: '平滑滚动（遵循减少动态效果偏好）' },
  { name: 'simplex-noise', ver: '^4.0.3', license: 'MIT', role: '风的形状、文字天气与情绪流体噪声' },
  { name: 'd3-contour', ver: '^4.0.2', license: 'ISC', role: '情绪印刷厂真实等高线（Marching Squares）' },
  { name: 'html-to-image', ver: '^1.11.13', license: 'MIT', role: '书籍封面、时间快照、情绪海报与失物卡片 PNG 导出' },
  { name: 'dexie', ver: '^4.0.11', license: 'Apache-2.0', role: 'IndexedDB 本地收藏、日记、书店与失物档案' },
  { name: 'lucide-react', ver: '^0.487.0', license: 'ISC', role: '统一细线图标系统' },
]

export function ManualPage() {
  const { navigate } = useLab()

  return (
    <div style={{ padding: 'clamp(28px, 4vw, 52px) 0', maxWidth: 940 }}>
      <a
        href="#/"
        className="back-link"
        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--muted)', fontSize: 13, marginBottom: 18 }}
        onClick={e => {
          e.preventDefault()
          navigate('/')
        }}
      >
        <ArrowLeft className="icon" style={{ width: 14, height: 14 }} />
        返回目录
      </a>

      <h1 style={{ fontSize: 'clamp(30px, 4vw, 46px)', fontWeight: 500, letterSpacing: '0.02em', marginBottom: 28 }}>
        设计规范与维护手册
      </h1>

      <section style={{ borderTop: '1px solid var(--rule)', padding: '26px 0' }}>
        <h2 style={{ fontSize: 20, fontWeight: 500, marginBottom: 14 }}>一、视觉与网格规范</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 18 }}>
          {[
            ['微暖米白底纸', '#F7F5F0'],
            ['卡片纸面', '#FCFBF8'],
            ['品牌深蓝', '#1F4068'],
            ['识别蓝点', '#1CD0FD'],
            ['墨色正文', '#16191E'],
          ].map(([label, hex]) => (
            <div key={label} style={{ border: '1px solid var(--rule)', padding: 12, background: 'var(--paper-card)' }}>
              <div style={{ height: 42, background: hex, border: '1px solid rgba(0,0,0,0.08)', marginBottom: 8 }} />
              <div style={{ fontSize: 13 }}>{label}</div>
              <div className="mono" style={{ fontSize: 11.5, color: 'var(--muted)' }}>{hex}</div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 14.5, color: 'var(--ink-soft)', lineHeight: 1.9 }}>
          品牌标识沿用裕野主页的细长体 <code>Tall</code> 与右上角蓝点，正文使用自托管 <code>IBM Plex Sans</code> 与 <code>Yuye Text SC</code>。全局默认开启 12 列瑞士网格（点击顶栏网格按钮可随时显示辅助线），圆角严格克制在 <code>2px</code>，避免浮夸渐变、毛玻璃与无意义的装饰小字。
        </p>
      </section>

      <section style={{ borderTop: '1px solid var(--rule)', padding: '26px 0' }}>
        <h2 style={{ fontSize: 20, fontWeight: 500, marginBottom: 14 }}>二、开源依赖与许可证清单</h2>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--rule-strong)', textAlign: 'left', color: 'var(--muted)' }}>
                <th style={{ padding: '10px 8px' }}>依赖包</th>
                <th style={{ padding: '10px 8px' }}>版本</th>
                <th style={{ padding: '10px 8px' }}>许可证</th>
                <th style={{ padding: '10px 8px' }}>用途</th>
              </tr>
            </thead>
            <tbody>
              {DEPS.map(d => (
                <tr key={d.name} style={{ borderBottom: '1px solid var(--rule)' }}>
                  <td className="mono" style={{ padding: '10px 8px' }}>{d.name}</td>
                  <td className="mono" style={{ padding: '10px 8px', color: 'var(--muted)' }}>{d.ver}</td>
                  <td style={{ padding: '10px 8px' }}>{d.license}</td>
                  <td style={{ padding: '10px 8px', color: 'var(--ink-soft)' }}>{d.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section style={{ borderTop: '1px solid var(--rule)', padding: '26px 0' }}>
        <h2 style={{ fontSize: 20, fontWeight: 500, marginBottom: 14 }}>三、Ubuntu + 宝塔静态部署与自建审核后端</h2>
        <p style={{ fontSize: 14.5, color: 'var(--ink-soft)', lineHeight: 1.9, marginBottom: 12 }}>
          执行 <code>npm run build</code> 后将 <code>dist/</code> 上传至宝塔站点根目录即可运行。因配置了相对路径 <code>base: &apos;./&apos;</code> 与 Hash 路由，既支持子路径 GitHub Pages，也支持独立域名根目录。
        </p>
        <p style={{ fontSize: 14.5, color: 'var(--ink-soft)', lineHeight: 1.9 }}>
          《失物招领处》默认以浏览器本地 IndexedDB 运行；若需开启多人匿名投稿与人工审核，可在同机启动轻量级开源单文件后端 <strong>PocketBase</strong>，通过宝塔 Nginx 反代并设置环境变量 <code>VITE_POCKETBASE_URL</code> 重新构建。完整步骤见仓库 <code>docs/MAINTENANCE.md</code>。
        </p>
      </section>
    </div>
  )
}
