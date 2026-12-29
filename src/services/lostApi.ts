import { ensureLabSeeded, labDb, SEED_LOST_ITEMS, type LostItemRecord } from '../db/labDb'

const POCKETBASE_URL = (import.meta.env.VITE_POCKETBASE_URL as string | undefined)?.replace(/\/$/, '')

export const lostBackendMode = POCKETBASE_URL ? 'pocketbase' : 'local'

export async function listLostItems(includePending = false): Promise<LostItemRecord[]> {
  if (POCKETBASE_URL) {
    try {
      const filter = includePending ? '' : `?filter=${encodeURIComponent("status='published'")}`
      const res = await fetch(`${POCKETBASE_URL}/api/collections/lost_items/records${filter}&sort=-created`)
      if (res.ok) {
        const json = await res.json()
        return (json.items || []).map((r: Record<string, string>) => ({
          id: r.id,
          code: r.code,
          title: r.title,
          category: (r.category || '物件') as LostItemRecord['category'],
          lostDate: r.lostDate || '',
          lostPlace: r.lostPlace || '',
          description: r.description || '',
          image: r.image ? `${POCKETBASE_URL}/api/files/lost_items/${r.id}/${r.image}` : './samples/0.webp',
          soundCue: (r.soundCue || 'none') as LostItemRecord['soundCue'],
          archivedAt: (r.created || '').slice(0, 10),
          status: (r.status || 'published') as 'published' | 'pending',
          createdAt: Date.parse(r.created || '') || Date.now(),
        }))
      }
    } catch {
      // Fallback to local archive silently if PocketBase is unreachable
    }
  }

  await ensureLabSeeded()
  try {
    const items = await labDb.lostItems.orderBy('createdAt').reverse().toArray()
    if (!items.length) return SEED_LOST_ITEMS
    return includePending ? items : items.filter(i => i.status === 'published')
  } catch {
    return SEED_LOST_ITEMS
  }
}

export async function submitLostItem(item: Omit<LostItemRecord, 'id' | 'code' | 'archivedAt' | 'status' | 'createdAt'>): Promise<LostItemRecord> {
  const now = new Date()
  const all = await listLostItems(true)
  const nextNum = String(all.length + 1).padStart(3, '0')
  const record: LostItemRecord = {
    ...item,
    id: `lf-u-${Date.now()}`,
    code: `LF-${now.getFullYear()}-${nextNum}`,
    archivedAt: now.toISOString().slice(0, 10),
    status: 'pending',
    createdAt: Date.now(),
  }

  if (POCKETBASE_URL) {
    const res = await fetch(`${POCKETBASE_URL}/api/collections/lost_items/records`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code: record.code,
        title: record.title,
        category: record.category,
        lostDate: record.lostDate,
        lostPlace: record.lostPlace,
        description: record.description,
        soundCue: record.soundCue,
        status: 'pending',
      }),
    })
    if (res.ok) return record
  }

  await ensureLabSeeded()
  await labDb.lostItems.put(record)
  return record
}

export async function moderateLostItem(id: string, action: 'approve' | 'reject'): Promise<void> {
  await ensureLabSeeded()
  if (action === 'approve') {
    await labDb.lostItems.update(id, { status: 'published' })
  } else {
    await labDb.lostItems.delete(id)
  }
}

export function encodeSharePayload(item: LostItemRecord): string {
  const slim = {
    code: item.code,
    title: item.title,
    category: item.category,
    lostDate: item.lostDate,
    lostPlace: item.lostPlace,
    description: item.description,
    soundCue: item.soundCue,
    archivedAt: item.archivedAt,
    image: item.image.startsWith('data:') ? './samples/0.webp' : item.image,
  }
  const bytes = new TextEncoder().encode(JSON.stringify(slim))
  let bin = ''
  bytes.forEach(b => (bin += String.fromCharCode(b)))
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeSharePayload(encoded: string): LostItemRecord | null {
  try {
    const padded = encoded.replace(/-/g, '+').replace(/_/g, '/')
    const bin = atob(padded)
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
    const parsed = JSON.parse(new TextDecoder().decode(bytes))
    return {
      id: `share-${parsed.code || '000'}`,
      code: String(parsed.code || 'LF-SHARE'),
      title: String(parsed.title || '未命名失物'),
      category: parsed.category || '物件',
      lostDate: String(parsed.lostDate || ''),
      lostPlace: String(parsed.lostPlace || ''),
      description: String(parsed.description || ''),
      image: typeof parsed.image === 'string' && parsed.image.startsWith('./') ? parsed.image : './samples/0.webp',
      soundCue: parsed.soundCue || 'none',
      archivedAt: String(parsed.archivedAt || ''),
      status: 'published',
      createdAt: Date.now(),
    }
  } catch {
    return null
  }
}
