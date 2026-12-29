import { YUYE_SITES } from '../registry'
import { useLab } from '../state/labStore'

export function Footer() {
  const { navigate } = useLab()

  return (
    <footer className="lab-footer">
      <div className="horizon-card">
        <div className="horizon-directory">
          <div className="horizon-signature">
            <a
              href="#/"
              onClick={e => {
                e.preventDefault()
                navigate('/')
              }}
            >
              YUYE LAB
            </a>
            <small>© 2026 Kang Junshu</small>
          </div>

          <div className="horizon-col">
            <h3>四站</h3>
            {YUYE_SITES.map(site => (
              <a
                key={site.name}
                href={site.href}
                target={site.external ? '_blank' : undefined}
                rel={site.external ? 'noopener noreferrer' : undefined}
                onClick={
                  site.external
                    ? undefined
                    : e => {
                        e.preventDefault()
                        navigate('/')
                      }
                }
              >
                {site.label}
              </a>
            ))}
          </div>

          <div className="horizon-col">
            <h3>实验室</h3>
            <a href="#/chromat" onClick={e => { e.preventDefault(); navigate('/chromat') }}>裕野色谱</a>
            <a href="#/weather" onClick={e => { e.preventDefault(); navigate('/weather') }}>文字的天气</a>
            <a href="#/emotion" onClick={e => { e.preventDefault(); navigate('/emotion') }}>情绪印刷厂</a>
            <a href="#/lost" onClick={e => { e.preventDefault(); navigate('/lost') }}>失物招领处</a>
          </div>

          <div className="horizon-col">
            <h3>说明</h3>
            <a href="#/manual" onClick={e => { e.preventDefault(); navigate('/manual') }}>设计规范</a>
            <a href="https://github.com/kangjunshu/yuye-lab" target="_blank" rel="noopener noreferrer">GitHub</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
