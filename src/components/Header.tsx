import { useEffect, useRef, useState } from 'react'
import { Grid3X3, Menu, Moon, Search, Sun, X } from 'lucide-react'
import { EXPERIMENTS, YUYE_SITES } from '../registry'
import { useLab } from '../state/labStore'

export function Header() {
  const { activePalette, allPalettes, setActivePalette, mode, toggleMode, showGrid, toggleGrid, route, navigate } =
    useLab()
  const dlgRef = useRef<HTMLDialogElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [dialogMode, setDialogMode] = useState<'menu' | 'search'>('menu')

  const openDialog = (kind: 'menu' | 'search') => {
    setDialogMode(kind)
    setQuery('')
    dlgRef.current?.showModal()
    if (kind === 'search') {
      window.setTimeout(() => inputRef.current?.focus(), 60)
    }
  }

  const closeDialog = () => {
    dlgRef.current?.close()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openDialog('search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const q = query.trim().toLowerCase()
  const matchedExp = q
    ? EXPERIMENTS.filter(e =>
        `${e.num} ${e.title} ${e.category} ${e.summary}`.toLowerCase().includes(q)
      )
    : EXPERIMENTS
  const matchedPalettes = q
    ? allPalettes.filter(p => `${p.code} ${p.name} ${p.note} ${p.category}`.toLowerCase().includes(q))
    : []

  const navItems = [
    { label: '目录', href: '#/', match: (r: string) => r === '/' || r === '' },
    { label: '色谱', href: '#/chromat', match: (r: string) => r.startsWith('/chromat') },
    { label: '文字天气', href: '#/weather', match: (r: string) => r.startsWith('/weather') },
    { label: '情绪印刷', href: '#/emotion', match: (r: string) => r.startsWith('/emotion') },
    { label: '失物招领', href: '#/lost', match: (r: string) => r.startsWith('/lost') },
    { label: '规范', href: '#/manual', match: (r: string) => r.startsWith('/manual') },
  ]

  return (
    <>
      <header className="lab-header">
        <div className="lab-header-inner">
          <a
            href="#/"
            className="lab-brand"
            aria-label="YUYE LAB 首页"
            onClick={e => {
              e.preventDefault()
              navigate('/')
            }}
          >
            <img src="./yuye.jpeg" alt="" />
            <span className="yuye-mark">
              YUYE<span className="mark-sub">LAB</span>
            </span>
          </a>

          <nav className="lab-nav" aria-label="主导航">
            {navItems.map(item => (
              <a
                key={item.href}
                href={item.href}
                className={item.match(route) ? 'is-active' : undefined}
                onClick={e => {
                  e.preventDefault()
                  navigate(item.href)
                }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="lab-actions">
            <button
              type="button"
              className="palette-pill-btn"
              title={`当前配色：${activePalette.name}`}
              aria-label={`当前配色 ${activePalette.name}，点击进入裕野色谱`}
              onClick={() => navigate('/chromat')}
            >
              <span className="swatch-mini-row">
                {activePalette.colors.slice(1, 4).map(c => (
                  <i key={c} style={{ background: c }} />
                ))}
              </span>
              <span className="pill-label">{activePalette.name}</span>
            </button>

            <button
              type="button"
              className={`icon-btn${showGrid ? ' is-on' : ''}`}
              aria-label="切换瑞士网格辅助线"
              title="网格辅助线"
              onClick={toggleGrid}
            >
              <Grid3X3 className="icon" />
            </button>

            <button
              type="button"
              className="icon-btn"
              aria-label={mode === 'dark' ? '切换浅色纸面' : '切换深色墨面'}
              title={mode === 'dark' ? '浅色纸面' : '深色墨面'}
              onClick={toggleMode}
            >
              {mode === 'dark' ? <Sun className="icon" /> : <Moon className="icon" />}
            </button>

            <button
              type="button"
              className="icon-btn"
              aria-label="搜索实验与配色"
              title="搜索 (⌘K)"
              onClick={() => openDialog('search')}
            >
              <Search className="icon" />
            </button>

            <button
              type="button"
              className="icon-btn"
              aria-label="打开全屏目录"
              title="目录"
              onClick={() => openDialog('menu')}
            >
              <Menu className="icon" />
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={dlgRef}
        className="lab-dialog"
        aria-label={dialogMode === 'search' ? '搜索实验与配色' : '全屏导航'}
        onClick={e => {
          if (e.target === dlgRef.current) closeDialog()
        }}
      >
        <div className="lab-dialog-inner">
          <div className="lab-dialog-top">
            <span className="yuye-mark">
              YUYE<span className="mark-sub">LAB</span>
            </span>
            <button type="button" className="icon-btn" aria-label="关闭" onClick={closeDialog}>
              <X className="icon" />
            </button>
          </div>

          <div className="dialog-search-wrap">
            <input
              ref={inputRef}
              type="search"
              className="dialog-search-input"
              placeholder="检索实验、配色或编号"
              value={query}
              onChange={e => setQuery(e.target.value)}
            />
          </div>

          <div className="dialog-grid">
            <div>
              <div className="dialog-label">实验目录 · {matchedExp.length}</div>
              <div className="dialog-exp-list">
                {matchedExp.map(exp => (
                  <a
                    key={exp.id}
                    href={`#/${exp.slug}`}
                    className="dialog-exp-item"
                    onClick={e => {
                      e.preventDefault()
                      closeDialog()
                      navigate(`/${exp.slug}`)
                    }}
                  >
                    <span className="num">{exp.num}</span>
                    <strong>{exp.title}</strong>
                    <small>{exp.category}</small>
                  </a>
                ))}
              </div>

              {matchedPalettes.length > 0 && (
                <div style={{ marginTop: 32 }}>
                  <div className="dialog-label">匹配配色 · {matchedPalettes.length}</div>
                  <div className="dialog-exp-list">
                    {matchedPalettes.slice(0, 8).map(pal => (
                      <button
                        key={pal.id}
                        type="button"
                        className="dialog-exp-item"
                        style={{ textAlign: 'left', width: '100%' }}
                        onClick={() => {
                          setActivePalette(pal)
                          closeDialog()
                          navigate('/chromat')
                        }}
                      >
                        <span className="num">{pal.code}</span>
                        <strong>{pal.name}</strong>
                        <span className="swatch-mini-row" style={{ marginLeft: 'auto' }}>
                          {pal.colors.map(c => (
                            <i key={c} style={{ background: c }} />
                          ))}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="dialog-label">四站索引</div>
              <div className="constellation-list">
                {YUYE_SITES.map(site => (
                  <a
                    key={site.name}
                    href={site.href}
                    className="constellation-link"
                    target={site.external ? '_blank' : undefined}
                    rel={site.external ? 'noopener noreferrer' : undefined}
                    onClick={
                      site.external
                        ? undefined
                        : e => {
                            e.preventDefault()
                            closeDialog()
                            navigate('/')
                          }
                    }
                  >
                    <span className="yuye-mark">
                      YUYE<span className="mark-sub">{site.name}</span>
                    </span>
                    <span>{site.label}</span>
                  </a>
                ))}
              </div>
              <div style={{ marginTop: 28 }}>
                <a
                  href="#/manual"
                  className="lab-btn"
                  onClick={e => {
                    e.preventDefault()
                    closeDialog()
                    navigate('/manual')
                  }}
                >
                  设计规范与维护手册
                </a>
              </div>
            </div>
          </div>
        </div>
      </dialog>
    </>
  )
}
