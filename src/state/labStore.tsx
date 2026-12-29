import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { PALETTES, type LabPalette } from '../data/palettes'

interface LabContextValue {
  activePalette: LabPalette
  allPalettes: LabPalette[]
  favorites: string[]
  customPalettes: LabPalette[]
  setActivePalette: (palette: LabPalette) => void
  toggleFavorite: (id: string) => void
  saveCustomPalette: (palette: LabPalette) => void
  deleteCustomPalette: (id: string) => void
  mode: 'light' | 'dark'
  toggleMode: () => void
  showGrid: boolean
  toggleGrid: () => void
  toast: string | null
  notify: (msg: string) => void
  route: string
  navigate: (hashPath: string) => void
}

const LabContext = createContext<LabContextValue | null>(null)

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

export function LabProvider({ children }: { children: React.ReactNode }) {
  const [customPalettes, setCustomPalettes] = useState<LabPalette[]>(() =>
    readJson<LabPalette[]>('yuyeLabCustomPalettes', [])
  )
  const [favorites, setFavorites] = useState<string[]>(() =>
    readJson<string[]>('yuyeLabFavorites', ['beibu-dusk', 'after-rain-blue', 'ink-trace'])
  )
  const [activeId, setActiveId] = useState<string>(() => {
    try {
      return localStorage.getItem('yuyeLabActivePalette') || PALETTES[0].id
    } catch {
      return PALETTES[0].id
    }
  })
  const [mode, setMode] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('yuyeLabModeV3') === 'light' ? 'light' : 'dark'
    } catch {
      return 'dark'
    }
  })
  const [showGrid, setShowGrid] = useState<boolean>(() =>
    document.documentElement.classList.contains('show-grid')
  )
  const [toast, setToast] = useState<string | null>(null)
  const [route, setRoute] = useState<string>(() => {
    const h = window.location.hash.replace(/^#/, '')
    return h.startsWith('/') ? h : '/'
  })

  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace(/^#/, '')
      setRoute(h.startsWith('/') ? h : '/')
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const navigate = useCallback((hashPath: string) => {
    const normalized = hashPath.startsWith('#') ? hashPath : `#${hashPath.startsWith('/') ? hashPath : `/${hashPath}`}`
    if (window.location.hash === normalized) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    window.location.hash = normalized
  }, [])

  const allPalettes = useMemo(() => [...customPalettes, ...PALETTES], [customPalettes])

  const activePalette = useMemo(
    () => allPalettes.find(p => p.id === activeId) || PALETTES[0],
    [allPalettes, activeId]
  )

  const notify = useCallback((msg: string) => {
    setToast(msg)
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = window.setTimeout(() => setToast(null), 2000)
    return () => window.clearTimeout(t)
  }, [toast])

  const setActivePalette = useCallback((p: LabPalette) => {
    setActiveId(p.id)
    try {
      localStorage.setItem('yuyeLabActivePalette', p.id)
    } catch {}
  }, [])

  const toggleFavorite = useCallback((id: string) => {
    setFavorites(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
      try {
        localStorage.setItem('yuyeLabFavorites', JSON.stringify(next))
      } catch {}
      return next
    })
  }, [])

  const saveCustomPalette = useCallback((palette: LabPalette) => {
    setCustomPalettes(prev => {
      const next = [palette, ...prev.filter(p => p.id !== palette.id)].slice(0, 24)
      try {
        localStorage.setItem('yuyeLabCustomPalettes', JSON.stringify(next))
      } catch {}
      return next
    })
    setActiveId(palette.id)
    try {
      localStorage.setItem('yuyeLabActivePalette', palette.id)
    } catch {}
  }, [])

  const deleteCustomPalette = useCallback((id: string) => {
    setCustomPalettes(prev => {
      const next = prev.filter(p => p.id !== id)
      try {
        localStorage.setItem('yuyeLabCustomPalettes', JSON.stringify(next))
      } catch {}
      return next
    })
  }, [])

  const toggleMode = useCallback(() => {
    setMode(prev => {
      const next = prev === 'dark' ? 'light' : 'dark'
      if (next === 'dark') document.documentElement.dataset.mode = 'dark'
      else delete document.documentElement.dataset.mode
      try {
        localStorage.setItem('yuyeLabModeV3', next)
      } catch {}
      return next
    })
  }, [])

  const toggleGrid = useCallback(() => {
    setShowGrid(prev => {
      const next = !prev
      document.documentElement.classList.toggle('show-grid', next)
      try {
        localStorage.setItem('yuyeLabGrid', next ? '1' : '0')
      } catch {}
      return next
    })
  }, [])

  return (
    <LabContext.Provider
      value={{
        activePalette,
        allPalettes,
        favorites,
        customPalettes,
        setActivePalette,
        toggleFavorite,
        saveCustomPalette,
        deleteCustomPalette,
        mode,
        toggleMode,
        showGrid,
        toggleGrid,
        toast,
        notify,
        route,
        navigate,
      }}
    >
      {children}
    </LabContext.Provider>
  )
}

export function useLab() {
  const ctx = useContext(LabContext)
  if (!ctx) throw new Error('useLab must be used inside LabProvider')
  return ctx
}
