import { YUYE_SITES } from '../registry'
import { useLab } from '../state/labStore'

export function Footer() {
  const { navigate } = useLab()

  return (
    <footer className="lab-footer">
      <div className="lab-footer-inner">
        <div className="footer-constellation">
          {YUYE_SITES.map(site => (
            <a
              key={site.name}
              href={site.href}
              className="footer-site"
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
              <span className="yuye-mark">
                YUYE<span className="mark-sub">{site.name}</span>
              </span>
              <small>{site.label}</small>
            </a>
          ))}
        </div>

        <div className="footer-bottom">
          <span>裕野设计实验室 · 浏览器本地计算与静态归档</span>
          <div className="footer-bottom-links">
            <a
              href="#/manual"
              onClick={e => {
                e.preventDefault()
                navigate('/manual')
              }}
            >
              设计规范
            </a>
            <a href="https://github.com/kangjunshu/yuye-lab" target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
