// Shared by the admin Blog Builder (writes this state) and the public post page (reads it).
export interface StatItem { fig: string; lab: string }
export type BlockType = 'heading' | 'text' | 'statstrip' | 'bigstat' | 'compare' | 'local' | 'quote' | 'cta'

export interface Block {
  id: string; type: BlockType
  kicker?: string; text?: string
  body?: string; lead?: boolean
  items?: StatItem[]
  fig?: string; lab?: string
  title?: string; sub?: string
  aLabel?: string; aValue?: number; bLabel?: string; bValue?: number
  head?: string; queries?: string[]; near?: string
  eyebrow?: string; heading?: string; btn?: string
}

export interface Meta {
  category: string; date: string; read: string
  title: string; stand: string; author: string; role: string; contents: boolean
  answer?: string; sources?: string
}

export function parseBuilderState(html: string): { meta: Meta; blocks: Block[] } | null {
  const marker = '<!-- builder-state:'
  const idx = html.lastIndexOf(marker)
  if (idx === -1) return null
  const start = idx + marker.length
  const end = html.lastIndexOf(' -->')
  if (end === -1 || end <= start) return null
  try { return JSON.parse(html.slice(start, end)) } catch { return null }
}
