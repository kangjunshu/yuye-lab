import { ArrowLeft } from 'lucide-react'
import { EXPERIMENTS } from '../registry'
import { useLab } from '../state/labStore'

const DEPS = [
  { name: 'react / react-dom', ver: '^19.1.0', license: 'MIT', role: '界面与组件状态' },
  { name: 'react-bits (src)', ver: '17+6', license: 'MIT / Apache', role: '17 个独立 WebGL2/Canvas 背景与 6 个交互组件' },
  { name: 'gsap', ver: '^3.12.7', license: 'Standard', role: '页面转场、ScrollTrigger 视差与入场编排' },
  { name: 'lenis', ver: '^1.2.3', license: 'MIT', role: '与 ScrollTrigger 同步的平滑滚动' },
  { name: '@radix-ui/react-*', ver: 'Latest', license: 'MIT', role: '无障碍滑块、开关、页签、弹层与抽屉' },
  { name: 'react-colorful', ver: 'Latest', license: 'MIT', role: '现代轻量取色器组件' },
  { name: 'culori', ver: '^4.0.2', license: 'MIT', role: 'OKLCH 色阶、色盲模拟与对比度计算' },
  { name: 'node-vibrant', ver: '^4.0.4', license: 'MIT', role: '图像语义色板提取（Vibrant / Muted）' },
  { name: 'exifr', ver: '^7.1.3', license: 'MIT', role: '真实照片 EXIF 元数据与拍摄参数读取' },
  { name: 'wavesurfer.js', ver: '^8.1.7', license: 'BSD-3', role: '本地音频交互波形播放器' },
  { name: 'tone', ver: '^15.1.22', license: 'MIT', role: '空间和声合成、混响与实时频谱分析' },
  { name: 'qrcode', ver: '^1.5.4', license: 'MIT', role: '失物档案与书籍封面的可扫码二维码' },
  { name: 'vite', ver: '^7.1.0', license: 'MIT', role: '静态构建、按需分包与本地预览' },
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

      <h1>设计规范与 WebGL2 架构</h1>

      <section className="manual-section">
        <h2>一、暗黑曜石工作室视觉体系（v3.0）</h2>
        <div className="manual-swatches">
          {[
            ['曜石底空', '#050609'],
            ['烟熏玻璃', '#0D1017'],
            ['裕野天蓝', '#38A5FF'],
            ['冷白主墨', '#F2F5FA'],
            ['次级银灰', '#A9B4C4'],
            ['弱化铭文', '#8490A4'],
          ].map(([label, hex]) => (
            <div key={label}>
              <div className="manual-swatch-block" style={{ background: hex }} />
              <div style={{ fontSize: 14.5 }}>{label}</div>
              <div className="mono" style={{ fontSize: 13, color: 'var(--muted)' }}>{hex}</div>
            </div>
          ))}
        </div>
        <p>
          YUYE LAB v3.0 融合 <strong>Unseen Studio</strong> 的暗黑电影感、<strong>GSAP</strong> 入场编排与 <strong>React Bits</strong> 官方开源 WebGL2 着色器库。首页与全部 15 个实验页、规范页均拥有彼此独立的实时动态背景，并配有半透明烟熏玻璃容器与「纯享背景」模式切换。
        </p>
      </section>

      <section className="manual-section">
        <h2>二、17 个独立 React Bits 着色器映射</h2>
        <div style={{ overflowX: 'auto' }}>
          <table className="manual-table">
            <thead>
              <tr>
                <th>页面</th>
                <th>着色器模块</th>
                <th>主题色</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>首页（/）</td>
                <td className="mono">Aurora</td>
                <td className="mono" style={{ color: '#38A5FF' }}>#1F95F2 / #5227FF</td>
              </tr>
              {[...EXPERIMENTS].sort((a, b) => a.num.localeCompare(b.num)).map(exp => (
                <tr key={exp.id}>
                  <td>{exp.num} {exp.title}</td>
                  <td className="mono">{exp.shaderName}</td>
                  <td className="mono" style={{ color: exp.accent }}>{exp.accent}</td>
                </tr>
              ))}
              <tr>
                <td>规范手册（/manual）</td>
                <td className="mono">Topography</td>
                <td className="mono" style={{ color: '#38A5FF' }}>#38A5FF</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="manual-section">
        <h2>三、开源依赖与许可证清单</h2>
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
        <h2>四、部署与自建后端</h2>
        <p>
          所有 17 个着色器组件均通过 <code>React.lazy()</code> 独立分包，仅在进入对应页面时加载并在离开时释放 WebGL 上下文。执行 <code>npm run build</code> 后将 <code>dist/</code> 上传至 Ubuntu + 宝塔或 GitHub Pages 即可静态运行。
        </p>
      </section>
    </article>
  )
}
