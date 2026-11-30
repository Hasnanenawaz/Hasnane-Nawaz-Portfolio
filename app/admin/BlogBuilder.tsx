'use client'
import { useState, useRef, type ReactNode } from 'react'

// ─── Types ────────────────────────────────────────────────────────────────────
interface StatItem { fig: string; lab: string }
type BlockType = 'heading' | 'text' | 'statstrip' | 'bigstat' | 'compare' | 'local' | 'quote' | 'cta'

interface Block {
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

interface Meta {
  category: string; date: string; read: string
  title: string; stand: string; author: string; role: string; contents: boolean
  answer?: string; sources?: string
}

export type BlogFormData = {
  title: string; excerpt: string; content: string; cover_image: string
  published: boolean; meta_title: string; meta_description: string
}

// ─── ID util ──────────────────────────────────────────────────────────────────
let _uid = 0
const nid = () => 'b' + (++_uid)

// ─── HTML helpers ─────────────────────────────────────────────────────────────
function esc(s: unknown) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}
function countWords(s?: string) {
  return (s || '').trim().split(/\s+/).filter(Boolean).length
}
// One source per line: Title | https://link | Publisher | Year
function parseSources(s?: string) {
  return (s || '').split('\n').map(line => {
    const [title = '', url = '', publisher = '', year = ''] = line.split('|').map(p => p.trim())
    return { title, url, publisher, year }
  }).filter(src => src.title && /^https?:\/\//i.test(src.url))
}
function bold(s: string) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
}
function paras(s: string, lead?: boolean) {
  return (s || '').split(/\n\s*\n/).filter(p => p.trim()).map((p, i) =>
    `<p${lead && i === 0 ? ' class="lead"' : ''}>${bold(p).replace(/\n/g, '<br>')}</p>`
  ).join('\n')
}

function blockToHTML(b: Block, hr: { i: number }): string {
  switch (b.type) {
    case 'heading':
      hr.i++
      return `<h2 id="sec-${hr.i}">${b.kicker ? `<span class="kicker">${esc(b.kicker)}</span>` : ''}${esc(b.text)}</h2>`
    case 'text': return paras(b.body || '', b.lead)
    case 'quote': return `<blockquote class="pull">${esc(b.text)}</blockquote>`
    case 'statstrip': {
      const cells = (b.items || []).filter(it => it.fig || it.lab)
        .map(it => `<div class="s"><div class="fig">${esc(it.fig)}</div><div class="lab">${esc(it.lab)}</div></div>`).join('')
      return `<div class="statstrip">${cells}</div>`
    }
    case 'bigstat':
      return `<div class="stat-aside"><div class="fig">${esc(b.fig)}</div><div class="lab">${esc(b.lab)}</div></div>`
    case 'local': {
      const rows = (b.queries || []).filter(q => q.trim())
        .map(q => `<div class="searchrow"><span class="pin">&#9679;</span> ${esc(q)}<span class="near">${esc(b.near || 'near me')}</span></div>`).join('')
      return `<div class="localbox"><div class="l-head">${esc(b.head)}</div>${rows}</div>`
    }
    case 'compare': {
      const a = Math.max(0, Math.min(100, Number(b.aValue) || 0))
      const bv = Math.max(0, Math.min(a, Number(b.bValue) || 0))
      let cells = ''
      for (let i = 0; i < 100; i++) cells += `<div class="cell${i < bv ? ' mkt' : i < a ? ' pay' : ''}"></div>`
      return `<div class="thesis">${b.title ? `<p class="thesis-head">${esc(b.title)}</p>` : ''}${b.sub ? `<p class="thesis-sub">${esc(b.sub)}</p>` : ''}<div class="grid100">${cells}</div><div class="legend"><span><i class="ip"></i> <b>${a}</b> ${esc(b.aLabel)}</span><span><i class="im"></i> <b>${bv}</b> ${esc(b.bLabel)}</span></div></div>`
    }
    case 'cta':
      return `<div class="ctabox">${b.eyebrow ? `<p class="fc-eyebrow">${esc(b.eyebrow)}</p>` : ''}<h3>${esc(b.heading)}</h3>${b.text ? `<p>${esc(b.text)}</p>` : ''}${b.btn ? `<span class="fc-btn">${esc(b.btn)}</span>` : ''}</div>`
    default: return ''
  }
}

function buildArticleHTML(meta: Meta, blocks: Block[]): string {
  const hr = { i: 0 }
  const headings = blocks.filter(b => b.type === 'heading')
  let out = `<header class="post-head"><p class="eyebrow"><span>${esc(meta.category)}</span><span class="dot"></span><span class="muted">${esc(meta.date)}</span><span class="dot"></span><span class="muted">${esc(meta.read)}</span></p><h1>${esc(meta.title)}</h1>`
  if (meta.stand) out += `<p class="standfirst">${esc(meta.stand)}</p>`
  out += `<div class="byline"><div class="avatar">${esc((meta.author || '?')[0]?.toUpperCase() ?? '?')}</div><div><div class="who">${esc(meta.author)}</div><div class="role">${esc(meta.role)}</div></div></div></header>`
  if (meta.answer?.trim()) out += `<aside class="answerbox"><p class="ab-head">Quick answer</p>${paras(meta.answer)}</aside>`
  if (meta.contents && headings.length >= 2) {
    let li = ''; let n = 0
    blocks.forEach(b => { if (b.type === 'heading') { n++; li += `<li><a href="#sec-${n}"><span class="n">${n}</span> ${esc(b.text)}</a></li>` } })
    out += `<nav class="contents"><h4>In this guide</h4><ol>${li}</ol></nav>`
  }
  blocks.forEach(b => { out += '\n' + blockToHTML(b, hr) })
  const sources = parseSources(meta.sources)
  if (sources.length) {
    const li = sources.map(src => `<li><a href="${esc(src.url)}" target="_blank" rel="noopener nofollow">${esc(src.title)}</a>${[src.publisher, src.year].filter(Boolean).length ? ` <span class="src-meta">${esc([src.publisher, src.year].filter(Boolean).join(', '))}</span>` : ''}</li>`).join('')
    out += `\n<section class="sources"><h4>Sources</h4><ol>${li}</ol></section>`
  }
  return `<div class="hn-article">\n${out}\n</div>`
}

function buildArticleHTMLWithState(meta: Meta, blocks: Block[]): string {
  return buildArticleHTML(meta, blocks) + `\n<!-- builder-state:${JSON.stringify({ meta, blocks })} -->`
}

function parseBuilderState(html: string): { meta: Meta; blocks: Block[] } | null {
  const marker = '<!-- builder-state:'
  const idx = html.lastIndexOf(marker)
  if (idx === -1) return null
  const start = idx + marker.length
  const end = html.lastIndexOf(' -->')
  if (end === -1 || end <= start) return null
  try { return JSON.parse(html.slice(start, end)) } catch { return null }
}

// ─── Preview CSS (self-contained for iframe) ──────────────────────────────────
const PREVIEW_CSS = `@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Inter:wght@400;500;600;700&display=swap');
body{margin:0;background:#F4EEE2;padding:clamp(16px,4vw,36px)}
.hn-article{--paper:#F4EEE2;--paper-2:#EBE3D3;--rule:#D6CBB4;--ink:#262B20;--ink-soft:#5A6150;--forest:#2E4A33;--forest-deep:#1C2E20;--marigold:#BE862A;max-width:42rem;margin:0 auto;font-family:'Newsreader',Georgia,serif;color:var(--ink);font-size:1.18rem;line-height:1.72}
.hn-article p{margin:0 0 1.45rem}
.hn-article strong{font-weight:600;color:var(--forest)}
.hn-article .eyebrow{font-family:'Inter',sans-serif;font-size:12px;font-weight:600;letter-spacing:.16em;text-transform:uppercase;color:var(--marigold);margin:0 0 18px;display:flex;gap:13px;align-items:center;flex-wrap:wrap}
.hn-article .eyebrow .dot{width:4px;height:4px;border-radius:50%;background:var(--rule)}
.hn-article .eyebrow .muted{color:var(--ink-soft)}
.hn-article h1{font-family:'Bricolage Grotesque',sans-serif;font-weight:700;color:var(--forest);font-size:clamp(2.1rem,5vw,3.3rem);line-height:1.05;letter-spacing:-.02em;margin:0 0 22px}
.hn-article .standfirst{font-size:clamp(1.15rem,2.2vw,1.38rem);line-height:1.55;color:var(--ink-soft);margin:0 0 28px}
.hn-article .byline{display:flex;align-items:center;gap:13px;padding-top:20px;border-top:1px solid var(--rule);margin-bottom:8px}
.hn-article .avatar{width:42px;height:42px;border-radius:50%;flex:0 0 auto;background:var(--forest);color:var(--paper);font-family:'Bricolage Grotesque',sans-serif;font-weight:600;font-size:17px;display:flex;align-items:center;justify-content:center}
.hn-article .byline .who{font-family:'Inter',sans-serif;font-size:14px;font-weight:600;color:var(--ink)}
.hn-article .byline .role{font-family:'Inter',sans-serif;font-size:12.5px;color:var(--ink-soft)}
.hn-article .contents{font-family:'Inter',sans-serif;background:var(--paper-2);border:1px solid var(--rule);border-radius:12px;padding:18px 22px;margin:30px 0}
.hn-article .contents h4{font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-soft);margin:0 0 12px}
.hn-article .contents ol{list-style:none;margin:0;padding:0}
.hn-article .contents li{margin:0 0 4px}
.hn-article .contents a{display:flex;gap:11px;align-items:baseline;text-decoration:none;color:var(--ink-soft);font-size:14px;padding:5px 0}
.hn-article .contents a:hover{color:var(--forest)}
.hn-article .contents .n{font-weight:700;color:var(--marigold);min-width:16px}
.hn-article .lead{font-size:1.3rem;line-height:1.6;color:var(--ink)}
.hn-article .lead::first-letter{font-family:'Bricolage Grotesque',sans-serif;font-weight:700;color:var(--forest);float:left;font-size:3.3em;line-height:.74;padding:6px 12px 0 0}
.hn-article h2{font-family:'Bricolage Grotesque',sans-serif;font-weight:600;color:var(--forest);font-size:clamp(1.5rem,3vw,1.95rem);line-height:1.12;letter-spacing:-.015em;margin:2.8rem 0 1.2rem;display:flex;flex-direction:column;gap:9px;scroll-margin-top:24px}
.hn-article h2 .kicker{font-family:'Inter',sans-serif;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--marigold);display:inline-flex;align-items:center;gap:10px}
.hn-article h2 .kicker::before{content:'';width:24px;height:2px;background:var(--marigold);display:inline-block}
.hn-article .pull{font-style:italic;color:var(--forest);font-size:clamp(1.35rem,3vw,1.7rem);line-height:1.4;border-top:1px solid var(--rule);border-bottom:1px solid var(--rule);padding:1.5rem 0;margin:2.4rem 0}
.hn-article .thesis{background:var(--paper-2);border:1px solid var(--rule);border-radius:14px;padding:clamp(20px,3.5vw,32px);margin:2rem 0}
.hn-article .thesis-head{font-family:'Inter',sans-serif;font-size:12px;font-weight:600;letter-spacing:.13em;text-transform:uppercase;color:var(--ink-soft);margin:0 0 5px}
.hn-article .thesis-sub{font-size:1.03rem;margin:0 0 20px;max-width:30rem;line-height:1.5}
.hn-article .grid100{display:grid;grid-template-columns:repeat(20,1fr);gap:5px;max-width:420px}
.hn-article .cell{aspect-ratio:1;border-radius:2.5px;background:#E3DAC8}
.hn-article .cell.pay{background:var(--forest);opacity:.55}
.hn-article .cell.mkt{background:var(--marigold)}
.hn-article .legend{display:flex;gap:22px;flex-wrap:wrap;margin-top:18px;font-family:'Inter',sans-serif;font-size:13px;color:var(--ink-soft)}
.hn-article .legend span{display:inline-flex;align-items:center;gap:8px}
.hn-article .legend i{width:11px;height:11px;border-radius:3px;display:inline-block}
.hn-article .legend .ip{background:var(--forest);opacity:.55}
.hn-article .legend .im{background:var(--marigold)}
.hn-article .legend b{color:var(--ink);font-weight:600}
.hn-article .statstrip{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:1px;background:var(--rule);border:1px solid var(--rule);border-radius:12px;overflow:hidden;margin:2rem 0}
.hn-article .statstrip .s{background:var(--paper-2);padding:20px 18px}
.hn-article .statstrip .fig{font-family:'Bricolage Grotesque',sans-serif;font-weight:700;color:var(--marigold);font-size:clamp(1.6rem,4vw,2.1rem);line-height:1;letter-spacing:-.02em}
.hn-article .statstrip .lab{font-family:'Inter',sans-serif;font-size:12.5px;color:var(--ink-soft);line-height:1.35;margin-top:8px}
.hn-article .stat-aside{border-left:3px solid var(--marigold);padding:4px 0 4px 22px;margin:2rem 0}
.hn-article .stat-aside .fig{font-family:'Bricolage Grotesque',sans-serif;font-weight:700;color:var(--forest);font-size:clamp(2.1rem,5vw,2.8rem);line-height:1;letter-spacing:-.02em}
.hn-article .stat-aside .lab{font-family:'Inter',sans-serif;font-size:14px;color:var(--ink-soft);margin-top:8px;max-width:24rem;line-height:1.45}
.hn-article .localbox{background:var(--paper-2);border:1px solid var(--rule);border-radius:12px;padding:18px 20px;margin:2rem 0}
.hn-article .localbox .l-head{font-family:'Inter',sans-serif;font-size:11.5px;font-weight:600;letter-spacing:.13em;text-transform:uppercase;color:var(--ink-soft);margin-bottom:13px}
.hn-article .searchrow{display:flex;align-items:center;gap:11px;padding:11px 14px;margin-bottom:9px;background:var(--paper);border:1px solid var(--rule);border-radius:999px;font-family:'Inter',sans-serif;font-size:14.5px;color:var(--ink)}
.hn-article .searchrow:last-child{margin-bottom:0}
.hn-article .searchrow .pin{color:var(--marigold)}
.hn-article .searchrow .near{margin-left:auto;font-size:12px;color:var(--ink-soft);font-weight:500}
.hn-article .ctabox{background:var(--forest-deep);color:var(--paper);border-radius:14px;padding:clamp(28px,5vw,44px);margin:2.6rem 0}
.hn-article .ctabox .fc-eyebrow{font-family:'Inter',sans-serif;font-size:12px;font-weight:600;letter-spacing:.15em;text-transform:uppercase;color:var(--marigold);margin:0 0 14px}
.hn-article .ctabox h3{font-family:'Bricolage Grotesque',sans-serif;font-weight:600;font-size:clamp(1.5rem,3.5vw,2.1rem);line-height:1.12;margin:0 0 14px;color:var(--paper)}
.hn-article .ctabox p{font-size:1.05rem;color:#CFD6C2;margin:0 0 22px;line-height:1.55}
.hn-article .ctabox .fc-btn{font-family:'Inter',sans-serif;font-size:14px;font-weight:600;background:var(--marigold);color:#241a06;border-radius:999px;padding:12px 22px;display:inline-block}
.hn-article .answerbox{background:var(--paper-2);border:1px solid var(--rule);border-left:3px solid var(--marigold);border-radius:12px;padding:18px 22px;margin:28px 0}
.hn-article .answerbox .ab-head{font-family:'Inter',sans-serif;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--marigold);margin:0 0 8px}
.hn-article .answerbox p:last-child{margin-bottom:0}
.hn-article .sources{font-family:'Inter',sans-serif;border-top:1px solid var(--rule);margin-top:2.6rem;padding-top:18px}
.hn-article .sources h4{font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-soft);margin:0 0 10px}
.hn-article .sources ol{margin:0;padding-left:20px;font-size:14px;line-height:1.55;color:var(--ink-soft)}
.hn-article .sources li{margin:0 0 6px}
.hn-article .sources a{color:var(--forest)}
@media(max-width:540px){.hn-article .grid100{grid-template-columns:repeat(10,1fr)}.hn-article .lead::first-letter{font-size:2.8em}}`

// ─── Constants ────────────────────────────────────────────────────────────────
const S = {
  forest: '#2E4A33', forestDeep: '#1C2E20', marigold: '#BE862A',
  paper: '#F4EEE2', paper2: '#EBE3D3', rule: '#D6CBB4',
  ink: '#262B20', inkSoft: '#5A6150', white: '#ffffff',
}

const TYPE_LABELS: Record<BlockType, string> = {
  heading: 'Heading', text: 'Paragraph', statstrip: 'Stat strip',
  bigstat: 'Big stat', compare: 'Comparison grid', local: 'Local search box',
  quote: 'Pull quote', cta: 'Call to action',
}

const BLOCK_TEMPLATES: Record<BlockType, () => Block> = {
  heading: () => ({ id: nid(), type: 'heading', kicker: '', text: 'New section heading' }),
  text: () => ({ id: nid(), type: 'text', body: 'Write your paragraph here. Use **two stars** around words you want **emphasised**.', lead: false }),
  statstrip: () => ({ id: nid(), type: 'statstrip', items: [{ fig: '00%', lab: 'what this number means' }, { fig: '', lab: '' }, { fig: '', lab: '' }] }),
  bigstat: () => ({ id: nid(), type: 'bigstat', fig: '00%', lab: 'What this number means' }),
  compare: () => ({ id: nid(), type: 'compare', title: 'The gap', sub: 'A one-line setup for the comparison.', aLabel: 'first group', aValue: 90, bLabel: 'second group', bValue: 13 }),
  local: () => ({ id: nid(), type: 'local', head: 'What your customers are typing', queries: ['service in your city', 'another search query'], near: 'near me' }),
  quote: () => ({ id: nid(), type: 'quote', text: 'A short, memorable line worth pulling out.' }),
  cta: () => ({ id: nid(), type: 'cta', eyebrow: 'Next step', heading: 'A clear call to action.', text: 'One line on what they get.', btn: 'Button text' }),
}

const ADD_BLOCKS: { type: BlockType; label: string }[] = [
  { type: 'heading', label: '+ Heading' },
  { type: 'text', label: '+ Paragraph' },
  { type: 'statstrip', label: '+ Stat strip' },
  { type: 'bigstat', label: '+ Big stat' },
  { type: 'compare', label: '+ Comparison' },
  { type: 'local', label: '+ Local search' },
  { type: 'quote', label: '+ Pull quote' },
  { type: 'cta', label: '+ Call to action' },
]

// ─── Shared sub-components ────────────────────────────────────────────────────
function Fld({ label, value, onChange, rows, type, placeholder, mono }: {
  label: string; value: string; onChange: (v: string) => void
  rows?: number; type?: string; placeholder?: string; mono?: boolean
}) {
  const base = {
    width: '100%', padding: '10px 14px', borderRadius: 9,
    border: `1px solid ${S.rule}`, background: S.white,
    color: S.ink, fontSize: mono ? 13 : 15,
    fontFamily: mono ? 'ui-monospace, Consolas, monospace' : 'inherit',
    lineHeight: '1.5', boxSizing: 'border-box' as const, outline: 'none',
  }
  return (
    <label style={{ display: 'block', marginBottom: 14 }}>
      <span style={{ display: 'block', fontSize: 13, fontWeight: 500, color: S.ink, marginBottom: 6 }}>
        {label}
      </span>
      {rows
        ? <textarea rows={rows} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} style={{ ...base, resize: 'vertical' }} />
        : <input type={type || 'text'} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} style={base} />
      }
    </label>
  )
}

function IBtn({ label, onClick, disabled, danger }: {
  label: string; onClick: () => void; disabled?: boolean; danger?: boolean
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} style={{
      width: 26, height: 26, borderRadius: 6, border: `1px solid ${S.rule}`,
      background: S.paper, cursor: disabled ? 'not-allowed' : 'pointer',
      color: danger ? '#9b3d2e' : S.inkSoft, fontSize: 13,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      opacity: disabled ? 0.3 : 1, flexShrink: 0, fontFamily: 'inherit', lineHeight: '1',
    }}>
      {label}
    </button>
  )
}

// ─── Block card ────────────────────────────────────────────────────────────────
function BlockCard({ block, idx, total, onUpdate, onMove, onRemove }: {
  block: Block; idx: number; total: number
  onUpdate: (b: Block) => void; onMove: (dir: -1 | 1) => void; onRemove: () => void
}) {
  const u = (patch: Partial<Block>) => onUpdate({ ...block, ...patch })
  const items = block.items || [{ fig: '', lab: '' }, { fig: '', lab: '' }, { fig: '', lab: '' }]

  return (
    <div style={{ background: S.white, border: `1px solid ${S.rule}`, borderRadius: 11, padding: 14, marginBottom: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: S.forest }}>
          {TYPE_LABELS[block.type]}
        </span>
        <div style={{ display: 'flex', gap: 4 }}>
          <IBtn label="▲" onClick={() => onMove(-1)} disabled={idx === 0} />
          <IBtn label="▼" onClick={() => onMove(1)} disabled={idx === total - 1} />
          <IBtn label="✕" onClick={onRemove} danger />
        </div>
      </div>

      {block.type === 'heading' && (<>
        <Fld label="Kicker (small label above)" value={block.kicker || ''} onChange={v => u({ kicker: v })} />
        <Fld label="Heading text" value={block.text || ''} onChange={v => u({ text: v })} rows={2} />
      </>)}

      {block.type === 'text' && (<>
        <Fld label="Paragraph text (**word** = bold, blank line = new paragraph)" value={block.body || ''} onChange={v => u({ body: v })} rows={5} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: S.inkSoft, cursor: 'pointer', marginTop: 2 }}>
          <input type="checkbox" checked={!!block.lead} onChange={e => u({ lead: e.target.checked })} style={{ accentColor: S.marigold }} />
          Opening paragraph (drop cap)
        </label>
      </>)}

      {block.type === 'quote' && (
        <Fld label="Quote text" value={block.text || ''} onChange={v => u({ text: v })} rows={3} />
      )}

      {block.type === 'statstrip' && (<>
        {[0, 1, 2].map(i => (
          <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <Fld label={`Figure ${i + 1}`} value={items[i]?.fig || ''} onChange={v => {
              const n = [...items]; if (!n[i]) n[i] = { fig: '', lab: '' }; n[i].fig = v; u({ items: n })
            }} />
            <Fld label={`Label ${i + 1}`} value={items[i]?.lab || ''} onChange={v => {
              const n = [...items]; if (!n[i]) n[i] = { fig: '', lab: '' }; n[i].lab = v; u({ items: n })
            }} />
          </div>
        ))}
        <p style={{ fontSize: 11, color: S.inkSoft, margin: '2px 0 0' }}>Leave a pair blank to drop that column. Up to 3.</p>
      </>)}

      {block.type === 'bigstat' && (<>
        <Fld label="Big figure" value={block.fig || ''} onChange={v => u({ fig: v })} />
        <Fld label="Label" value={block.lab || ''} onChange={v => u({ lab: v })} rows={2} />
      </>)}

      {block.type === 'compare' && (<>
        <Fld label="Box title" value={block.title || ''} onChange={v => u({ title: v })} />
        <Fld label="Box subtitle" value={block.sub || ''} onChange={v => u({ sub: v })} rows={2} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Fld label="Value A (0–100)" value={String(block.aValue ?? '')} onChange={v => u({ aValue: Number(v) })} type="number" />
          <Fld label="Label A" value={block.aLabel || ''} onChange={v => u({ aLabel: v })} />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Fld label="Value B (0–100)" value={String(block.bValue ?? '')} onChange={v => u({ bValue: Number(v) })} type="number" />
          <Fld label="Label B" value={block.bLabel || ''} onChange={v => u({ bLabel: v })} />
        </div>
        <p style={{ fontSize: 11, color: S.inkSoft, margin: '2px 0 0' }}>A = larger group (green), B = subset (gold).</p>
      </>)}

      {block.type === 'local' && (<>
        <Fld label="Box heading" value={block.head || ''} onChange={v => u({ head: v })} />
        <Fld label="Search queries (one per line)" value={(block.queries || []).join('\n')} onChange={v => u({ queries: v.split('\n') })} rows={4} />
        <Fld label="Tag on the right" value={block.near || 'near me'} onChange={v => u({ near: v })} />
      </>)}

      {block.type === 'cta' && (<>
        <Fld label="Eyebrow" value={block.eyebrow || ''} onChange={v => u({ eyebrow: v })} />
        <Fld label="Heading" value={block.heading || ''} onChange={v => u({ heading: v })} rows={2} />
        <Fld label="Body text" value={block.text || ''} onChange={v => u({ text: v })} rows={2} />
        <Fld label="Button label" value={block.btn || ''} onChange={v => u({ btn: v })} />
      </>)}
    </div>
  )
}

// ─── Pre-publish checklist ────────────────────────────────────────────────────
function blockText(b: Block) {
  return [b.text, b.body, b.fig, b.lab, b.title, b.sub, b.heading, ...(b.items || []).flatMap(it => [it.fig, it.lab])]
    .filter(Boolean).join(' ')
}

function estimateReadTime(meta: Meta, blocks: Block[]) {
  const words = countWords([meta.title, meta.stand, meta.answer, ...blocks.map(blockText)].join(' '))
  return `${Math.max(1, Math.round(words / 200))} min read`
}

function buildChecklist(meta: Meta, blocks: Block[], form: BlogFormData) {
  const answerWords = countWords(meta.answer)

  const isFaqHeading = (b: Block) => b.type === 'heading' && /\bfaqs?\b|frequently asked/i.test(b.text || '')
  const faqIdx = blocks.findIndex(isFaqHeading)
  let faqCount = 0
  if (faqIdx !== -1) {
    const rest = blocks.slice(faqIdx + 1)
    const end = rest.findIndex(b => b.type === 'heading')
    faqCount = (end === -1 ? rest : rest.slice(0, end))
      .filter(b => b.type === 'text' && /\?\s*$/.test((b.body || '').split('\n')[0].replace(/\*\*/g, '')))
      .length
  }

  const questionHeadings = blocks.filter(b => b.type === 'heading' && !isFaqHeading(b) && /\?\s*$/.test(b.text || '')).length

  const allText = [meta.stand, meta.answer, ...blocks.map(blockText)].join(' ')
  const hasStats = blocks.some(b => b.type === 'statstrip' || b.type === 'bigstat' || b.type === 'compare')
    || /\d+(\.\d+)?\s?%|\b(research|study|survey|report|data)\s+(shows|found|says|suggests)\b/i.test(allText)
  const sourceCount = parseSources(meta.sources).length

  const metaTitle = (form.meta_title || meta.title).trim().length
  const metaDesc = (form.meta_description || meta.stand).trim().length

  return [
    {
      ok: answerWords >= 40 && answerWords <= 60,
      label: 'Quick answer of 40–60 words',
      hint: answerWords ? `Now ${answerWords} words.` : 'Add a quick answer that answers the title question directly.',
    },
    {
      ok: faqCount >= 5 && faqCount <= 8,
      label: 'FAQ with 5–8 questions',
      hint: `Found ${faqCount}. Add a "Frequently Asked Questions" heading, then one paragraph per question: the question on the first line, a one-sentence direct answer below it.`,
    },
    {
      ok: questionHeadings >= 2,
      label: 'At least 2 main headings phrased the way people ask',
      hint: `Found ${questionHeadings}. For example: "How much should a small business spend on Meta Ads?" with the answer in its first sentence.`,
    },
    {
      ok: !hasStats || sourceCount > 0,
      label: 'Every statistic or "research shows" has a real source',
      hint: 'This post has numbers or research claims. Add where they came from in Sources.',
    },
    {
      ok: metaTitle > 0 && metaTitle <= 60 && metaDesc >= 140 && metaDesc <= 160,
      label: 'Meta title up to 60 and description 140–160 characters',
      hint: `Now ${metaTitle} and ${metaDesc}.`,
    },
  ]
}

// ─── Layout helpers ───────────────────────────────────────────────────────────
const sectionHead = {
  fontSize: 12, fontWeight: 600, letterSpacing: '.16em', textTransform: 'uppercase' as const,
  color: S.inkSoft, margin: '0 0 14px',
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ background: '#fafaf8', border: `1px solid ${S.rule}`, borderRadius: 14, padding: '18px 20px 6px', marginBottom: 20 }}>
      <div style={sectionHead}>{title}</div>
      {children}
    </div>
  )
}

const DEFAULT_META: Meta = {
  category: 'Guide', date: '', read: '5 min read',
  title: '', stand: '', author: 'Hasnane', role: 'Social Media Marketer', contents: true,
  answer: '', sources: '',
}

// ─── Public component ─────────────────────────────────────────────────────────
export function BlogBuilder({ form, onChange, onSave, onCancel, saving, isUpdate, cover }: {
  form: BlogFormData
  onChange: (patch: Partial<BlogFormData>) => void
  onSave: () => void
  onCancel: () => void
  saving: boolean
  isUpdate: boolean
  cover: ReactNode
}) {
  const [init] = useState(() => {
    const saved = parseBuilderState(form.content)
    if (saved) {
      _uid = Math.max(_uid, ...saved.blocks.map(b => Number(b.id.slice(1)) || 0))
      return { meta: { ...DEFAULT_META, ...saved.meta }, blocks: saved.blocks, lost: false }
    }
    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
    const legacyText = form.content.trim() && !form.content.includes('hn-article') ? form.content : ''
    return {
      meta: { ...DEFAULT_META, date: today, title: form.title, stand: form.excerpt },
      blocks: legacyText ? [{ id: nid(), type: 'text' as const, body: legacyText, lead: false }] : [],
      lost: form.content.includes('hn-article'),
    }
  })
  const [meta, setMeta] = useState<Meta>(init.meta)
  const [blocks, setBlocks] = useState<Block[]>(init.blocks)
  const [showMeta, setShowMeta] = useState(true)
  const metaRef = useRef(meta)
  const blocksRef = useRef(blocks)
  metaRef.current = meta
  blocksRef.current = blocks

  function emit(m: Meta, bs: Block[]) {
    onChange({ content: buildArticleHTMLWithState(m, bs), title: m.title, excerpt: m.stand })
  }

  function updateMeta(patch: Partial<Meta>) {
    const next = { ...metaRef.current, ...patch }
    setMeta(next); emit(next, blocksRef.current)
  }
  function updateBlocks(next: Block[]) {
    setBlocks(next); emit(metaRef.current, next)
  }
  function addBlock(type: BlockType) { updateBlocks([...blocksRef.current, BLOCK_TEMPLATES[type]()]) }
  function moveBlock(idx: number, dir: -1 | 1) {
    const bs = [...blocksRef.current]
    const o = idx + dir;
    [bs[idx], bs[o]] = [bs[o], bs[idx]]
    updateBlocks(bs)
  }
  function removeBlock(idx: number) { updateBlocks(blocksRef.current.filter((_, i) => i !== idx)) }
  function updateBlock(idx: number, b: Block) {
    const bs = [...blocksRef.current]; bs[idx] = b; updateBlocks(bs)
  }

  const checks = buildChecklist(meta, blocks, form)
  const passed = checks.filter(ch => ch.ok).length
  const canSave = !!form.title.trim() && !saving
  const saveLabel = saving ? 'Saving…' : !form.published ? 'Save draft' : isUpdate ? 'Update post' : 'Publish post'

  const previewSrc = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${PREVIEW_CSS}</style></head><body>${buildArticleHTML(meta, blocks)}</body></html>`

  return (
    <div style={{ border: `1px solid ${S.rule}`, borderRadius: 16, overflow: 'hidden', boxShadow: '0 2px 14px rgba(0,0,0,0.09)' }}>

      {/* Top bar */}
      <div style={{ background: S.forestDeep, padding: '14px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <span style={{ color: S.paper, fontWeight: 700, fontSize: 20 }}>Blog Builder</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <span style={{ color: '#A9B39C', fontSize: 13 }}>Preview updates as you type</span>
          <button type="button" onClick={onCancel} style={{
            fontSize: 15, fontWeight: 500, color: S.paper, background: 'transparent',
            border: '1px solid rgba(255,255,255,0.3)', borderRadius: 9, padding: '8px 16px',
            cursor: 'pointer', fontFamily: 'inherit',
          }}>
            ← Cancel
          </button>
        </div>
      </div>

      {/* Split panel */}
      <div style={{ display: 'flex', height: 'calc(100vh - 200px)', minHeight: 620 }}>

        {/* Left: controls */}
        <div style={{ width: 460, flexShrink: 0, overflowY: 'auto', padding: '20px 22px', borderRight: `1px solid ${S.rule}`, background: S.paper }}>

          {init.lost && (
            <div style={{
              background: '#fef9ec', border: '1px solid #f5d88a', borderRadius: 10,
              padding: '10px 14px', marginBottom: 16, fontSize: 13, color: '#855a12', lineHeight: 1.5,
            }}>
              <strong>Note:</strong> The saved block data for this post couldn&apos;t be recovered, so the content would need rebuilding. Click <strong>← Cancel</strong> to leave without changing anything.
            </div>
          )}

          {/* Post header */}
          <button type="button" onClick={() => setShowMeta(v => !v)} style={{
            width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0 12px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontFamily: 'inherit',
          }}>
            <span style={{ ...sectionHead, margin: 0 }}>Post Header</span>
            <span style={{ fontSize: 12, color: S.inkSoft }}>{showMeta ? '▲' : '▼'}</span>
          </button>

          {showMeta && (
            <div style={{ background: '#fafaf8', border: `1px solid ${S.rule}`, borderRadius: 14, padding: '18px 20px 6px', marginBottom: 22 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                <Fld label="Category" value={meta.category} onChange={v => updateMeta({ category: v })} />
                <Fld label="Date" value={meta.date} onChange={v => updateMeta({ date: v })} />
                <Fld label="Read time" value={meta.read} onChange={v => updateMeta({ read: v })} />
              </div>
              <button type="button" onClick={() => updateMeta({ read: estimateReadTime(metaRef.current, blocksRef.current) })} style={{
                background: 'none', border: 'none', padding: 0, margin: '-4px 0 16px', cursor: 'pointer',
                color: S.forest, fontSize: 14, textDecoration: 'underline', fontFamily: 'inherit',
              }}>
                Estimate read time from content
              </button>
              <Fld label="Article title (h1 in the post)" value={meta.title} onChange={v => updateMeta({ title: v })} rows={2} />
              <Fld label="Standfirst / intro summary" value={meta.stand} onChange={v => updateMeta({ stand: v })} rows={3}
                placeholder="Also used on blog cards and in Google results" />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <Fld label="Author name" value={meta.author} onChange={v => updateMeta({ author: v })} />
                <Fld label="Author tagline" value={meta.role} onChange={v => updateMeta({ role: v })} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, color: S.ink, cursor: 'pointer', marginBottom: 14 }}>
                <input type="checkbox" checked={meta.contents} onChange={e => updateMeta({ contents: e.target.checked })} style={{ accentColor: S.marigold, width: 16, height: 16 }} />
                Show &ldquo;In this guide&rdquo; list (needs 2+ headings)
              </label>
            </div>
          )}

          {/* Content blocks */}
          <div style={sectionHead}>Content Blocks</div>

          {blocks.length === 0 && (
            <div style={{ border: `2px dashed ${S.rule}`, borderRadius: 12, padding: '26px 16px', textAlign: 'center', color: S.inkSoft, fontSize: 15, marginBottom: 12 }}>
              Add your first block below
            </div>
          )}

          {blocks.map((b, idx) => (
            <BlockCard key={b.id} block={b} idx={idx} total={blocks.length}
              onUpdate={nb => updateBlock(idx, nb)}
              onMove={dir => moveBlock(idx, dir)}
              onRemove={() => removeBlock(idx)}
            />
          ))}

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '4px 0 24px' }}>
            {ADD_BLOCKS.map(({ type, label }) => (
              <button key={type} type="button" onClick={() => addBlock(type)} style={{
                fontSize: 13, fontWeight: 500, color: S.forest, background: S.paper2,
                border: `1px dashed ${S.rule}`, borderRadius: 999, padding: '8px 14px',
                cursor: 'pointer', fontFamily: 'inherit',
              }}>
                {label}
              </button>
            ))}
          </div>

          <Section title="Answers & Trust">
            <Fld label={`Quick answer (40–60 words, now ${countWords(meta.answer)})`} value={meta.answer || ''}
              onChange={v => updateMeta({ answer: v })} rows={4}
              placeholder="Answer the title question directly in the first sentence. Shown in a box at the top; AI tools quote it." />
            <Fld label="Sources (one per line: Title | https://link | Publisher | Year)" value={meta.sources || ''}
              onChange={v => updateMeta({ sources: v })} rows={3} mono
              placeholder="Social Media Benchmark Report | https://... | Hootsuite | 2026" />
          </Section>

          <Section title={`Before you publish (${passed}/${checks.length})`}>
            {checks.map(ch => (
              <div key={ch.label} style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                <span style={{ color: ch.ok ? S.forest : '#9a5a12', fontWeight: 700, fontSize: 15, lineHeight: '22px', width: 12, flexShrink: 0 }}>
                  {ch.ok ? '✓' : '!'}
                </span>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 600, lineHeight: '22px', color: ch.ok ? S.forest : '#9a5a12' }}>{ch.label}</div>
                  {!ch.ok && <div style={{ fontSize: 14, lineHeight: 1.6, color: S.inkSoft, marginTop: 2 }}>{ch.hint}</div>}
                </div>
              </div>
            ))}
            <p style={{ fontSize: 13, color: S.inkSoft, margin: '0 0 14px' }}>These are reminders; you can still publish.</p>
          </Section>

          <Section title="Cover image">
            <div style={{ marginBottom: 14 }}>{cover}</div>
          </Section>

          <Section title="SEO & Publish">
            <Fld label={`Meta title (max 60, now ${form.meta_title.length})`} value={form.meta_title}
              onChange={v => onChange({ meta_title: v })} placeholder="Defaults to the article title" />
            <Fld label={`Meta description (140–160, now ${form.meta_description.length})`} value={form.meta_description}
              onChange={v => onChange({ meta_description: v })} rows={3} placeholder="Defaults to the standfirst" />
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 15, color: S.ink, cursor: 'pointer', marginBottom: 14 }}>
              <input type="checkbox" checked={form.published} onChange={e => onChange({ published: e.target.checked })}
                style={{ width: 16, height: 16, accentColor: S.forest }} />
              Publish (visible on /blog)
            </label>
          </Section>

          {!form.title.trim() && (
            <p style={{ fontSize: 13, color: S.inkSoft, margin: '0 0 10px' }}>Add an article title to save.</p>
          )}
          <button type="button" onClick={onSave} disabled={!canSave} style={{
            width: '100%', padding: '16px', borderRadius: 10, border: 'none',
            background: canSave ? '#2c5a2e' : '#bbb', color: S.white,
            fontWeight: 700, fontSize: 17, cursor: canSave ? 'pointer' : 'not-allowed', fontFamily: 'inherit',
          }}>
            {saveLabel}
          </button>
        </div>

        {/* Right: live preview */}
        <div style={{ flex: 1, background: '#E4DBC9', overflow: 'hidden' }}>
          <iframe srcDoc={previewSrc} title="Blog preview" style={{ width: '100%', height: '100%', border: 0, display: 'block' }} />
        </div>
      </div>
    </div>
  )
}
