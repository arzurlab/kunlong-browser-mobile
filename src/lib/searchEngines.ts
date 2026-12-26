export interface SearchEngineDef {
  id: SearchEngineId
  name: string
  shortName: string
  searchUrl: string
  homeUrl: string
  color: string
  bangs: string[]
  description: string
}

export type SearchEngineId = 'duckduckgo' | 'google' | 'bing' | 'brave' | 'ecosia' | 'startpage'

export const SEARCH_ENGINES: Record<SearchEngineId, SearchEngineDef> = {
  duckduckgo: {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    shortName: 'DDG',
    searchUrl: 'https://duckduckgo.com/?q=%s',
    homeUrl: 'https://duckduckgo.com',
    color: '#DE5833',
    bangs: ['!ddg', '!d', '@ddg'],
    description: 'Private web search'
  },
  google: {
    id: 'google',
    name: 'Google',
    shortName: 'Google',
    searchUrl: 'https://www.google.com/search?q=%s',
    homeUrl: 'https://www.google.com',
    color: '#4285F4',
    bangs: ['!g', '@google'],
    description: 'Google web search'
  },
  bing: {
    id: 'bing',
    name: 'Bing',
    shortName: 'Bing',
    searchUrl: 'https://www.bing.com/search?q=%s',
    homeUrl: 'https://www.bing.com',
    color: '#00897B',
    bangs: ['!b', '@bing'],
    description: 'Microsoft Bing search'
  },
  brave: {
    id: 'brave',
    name: 'Brave',
    shortName: 'Brave',
    searchUrl: 'https://search.brave.com/search?q=%s',
    homeUrl: 'https://search.brave.com',
    color: '#FB542B',
    bangs: ['!br', '@brave'],
    description: 'Independent private index'
  },
  ecosia: {
    id: 'ecosia',
    name: 'Ecosia',
    shortName: 'Ecosia',
    searchUrl: 'https://www.ecosia.org/search?q=%s',
    homeUrl: 'https://www.ecosia.org',
    color: '#36ACB8',
    bangs: ['!e', '@ecosia'],
    description: 'Search that plants trees'
  },
  startpage: {
    id: 'startpage',
    name: 'Startpage',
    shortName: 'Startpage',
    searchUrl: 'https://www.startpage.com/sp/search?query=%s',
    homeUrl: 'https://www.startpage.com',
    color: '#6573FF',
    bangs: ['!sp', '@startpage'],
    description: 'Google results, zero tracking'
  }
}

export const SEARCH_ENGINE_LIST: SearchEngineDef[] = Object.values(SEARCH_ENGINES)
export const DEFAULT_ENGINE: SearchEngineId = 'duckduckgo'
export const START_PAGE_URL = 'kunlong://start'
export const PRIVATE_START_URL = 'kunlong://private'

export function isPrivateStartPage(url: string | null | undefined): boolean {
  return url === PRIVATE_START_URL
}

export function isStartPageUrl(url: string | null | undefined): boolean {
  return url === START_PAGE_URL || url === PRIVATE_START_URL
}

export function isSearchEngineId(id: string | null | undefined): id is SearchEngineId {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(SEARCH_ENGINES, id)
}

export interface ParsedBang {
  engineId: SearchEngineId
  cleanQuery: string
  bang: string
}

const BANG_LOOKUP = new Map<string, { engineId: SearchEngineId; bang: string }>()
for (const engine of SEARCH_ENGINE_LIST) {
  for (const bang of engine.bangs) {
    BANG_LOOKUP.set(bang.toLowerCase(), { engineId: engine.id, bang: bang.toLowerCase() })
  }
}

export function parseSearchBang(raw: string): ParsedBang | null {
  const trimmed = raw.trim()
  if (!trimmed) return null

  const leading = /^([!@][a-zA-Z0-9_-]+)(?:\s+([\s\S]*))?$/.exec(trimmed)
  if (leading) {
    const hit = BANG_LOOKUP.get(leading[1].toLowerCase())
    if (hit) {
      return { engineId: hit.engineId, cleanQuery: (leading[2] ?? '').trim(), bang: hit.bang }
    }
  }

  const trailing = /^([\s\S]+?)\s+([!@][a-zA-Z0-9_-]+)$/.exec(trimmed)
  if (trailing) {
    const hit = BANG_LOOKUP.get(trailing[2].toLowerCase())
    if (hit) {
      return { engineId: hit.engineId, cleanQuery: trailing[1].trim(), bang: hit.bang }
    }
  }

  return null
}

export function isLocalOrPrivateAddress(input: string): boolean {
  const withoutPath = input.split(/[/?#]/, 1)[0] || ''
  let host = withoutPath.toLowerCase()

  if (host.startsWith('[')) {
    const end = host.indexOf(']')
    if (end === -1) return false
    host = host.slice(1, end)
    return host === '::1' || host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')
  }

  const colonIdx = host.lastIndexOf(':')
  if (colonIdx !== -1 && /^\d+$/.test(host.slice(colonIdx + 1))) {
    host = host.slice(0, colonIdx)
  }

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.lan') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa')
  ) {
    return true
  }

  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host)
  if (!m) return false
  const [a, b, c, d] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])]
  if (a > 255 || b > 255 || c > 255 || d > 255) return false
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127)
  )
}

export function isUrl(input: string): boolean {
  const trimmed = input.trim()
  if (!trimmed || /\s/.test(trimmed)) return false
  if (isStartPageUrl(trimmed)) return true
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      new URL(trimmed)
      return true
    } catch {
      return false
    }
  }
  if (/^([a-z0-9-]+\.)*localhost(:\d+)?([/?#].*)?$/i.test(trimmed)) return true
  if (/^\[::1\](:\d+)?([/?#].*)?$/i.test(trimmed)) return true
  if (/^(\d{1,3}\.){3}\d{1,3}(:\d+)?([/?#].*)?$/.test(trimmed)) return true
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)*\.(local|lan|internal|home\.arpa)(:\d+)?([/?#].*)?$/i.test(trimmed))
    return true
  if (/^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z]{2,})+(:\d+)?([/?#].*)?$/.test(trimmed)) {
    try {
      new URL(`https://${trimmed}`)
      return true
    } catch {
      return false
    }
  }
  return false
}

export function normalizeUrl(input: string): string {
  const trimmed = input.trim()
  if (isStartPageUrl(trimmed)) return trimmed
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `${isLocalOrPrivateAddress(trimmed) ? 'http' : 'https'}://${trimmed}`
}

export function buildSearchUrl(query: string, engine: string): string {
  const def = isSearchEngineId(engine) ? SEARCH_ENGINES[engine] : SEARCH_ENGINES[DEFAULT_ENGINE]
  return def.searchUrl.replace('%s', encodeURIComponent(query.trim()))
}

export function resolveNavigationInput(raw: string, defaultEngine: string): string {
  const trimmed = raw.trim()
  if (!trimmed) {
    const def = isSearchEngineId(defaultEngine)
      ? SEARCH_ENGINES[defaultEngine]
      : SEARCH_ENGINES[DEFAULT_ENGINE]
    return def.homeUrl
  }
  if (isStartPageUrl(trimmed)) return trimmed

  const bang = parseSearchBang(trimmed)
  if (bang) {
    if (!bang.cleanQuery) return SEARCH_ENGINES[bang.engineId].homeUrl
    return buildSearchUrl(bang.cleanQuery, bang.engineId)
  }

  if (isUrl(trimmed)) return normalizeUrl(trimmed)
  return buildSearchUrl(trimmed, defaultEngine)
}

// ---------------------------------------------------------------------------
// Quick Answers (safe recursive-descent math, unit conversion, CSS colors)
// ---------------------------------------------------------------------------

export interface QuickAnswer {
  type: 'math' | 'unit' | 'color'
  title: string
  subtitle: string
  value: string
  colorHex?: string
}

function evaluateColorAnswer(trimmed: string): QuickAnswer | null {
  let r: number
  let g: number
  let b: number

  const hexMatch = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(trimmed)
  if (hexMatch) {
    const h = hexMatch[1]
    if (h.length === 3) {
      r = parseInt(h[0] + h[0], 16)
      g = parseInt(h[1] + h[1], 16)
      b = parseInt(h[2] + h[2], 16)
    } else {
      r = parseInt(h.slice(0, 2), 16)
      g = parseInt(h.slice(2, 4), 16)
      b = parseInt(h.slice(4, 6), 16)
    }
  } else {
    const rgbMatch = /^rgb\(\s*(\d{1,3})\s*(?:,\s*|\s+)(\d{1,3})\s*(?:,\s*|\s+)(\d{1,3})\s*\)$/i.exec(trimmed)
    if (!rgbMatch) return null
    r = Number(rgbMatch[1])
    g = Number(rgbMatch[2])
    b = Number(rgbMatch[3])
    if (r > 255 || g > 255 || b > 255) return null
  }

  const hex = `#${[r, g, b].map((n) => n.toString(16).padStart(2, '0')).join('').toUpperCase()}`
  return {
    type: 'color',
    title: hex,
    subtitle: `${hex} · rgb(${r}, ${g}, ${b})`,
    value: hex,
    colorHex: hex
  }
}

type UnitDimension = 'length' | 'mass' | 'temp' | 'volume' | 'data'
interface UnitDef {
  dimension: UnitDimension
  symbol: string
  toBase: number
}

const UNITS: Record<string, UnitDef> = {
  km: { dimension: 'length', symbol: 'km', toBase: 1000 },
  m: { dimension: 'length', symbol: 'm', toBase: 1 },
  cm: { dimension: 'length', symbol: 'cm', toBase: 0.01 },
  mm: { dimension: 'length', symbol: 'mm', toBase: 0.001 },
  mi: { dimension: 'length', symbol: 'mi', toBase: 1609.344 },
  mile: { dimension: 'length', symbol: 'mi', toBase: 1609.344 },
  miles: { dimension: 'length', symbol: 'mi', toBase: 1609.344 },
  ft: { dimension: 'length', symbol: 'ft', toBase: 0.3048 },
  in: { dimension: 'length', symbol: 'in', toBase: 0.0254 },
  kg: { dimension: 'mass', symbol: 'kg', toBase: 1000 },
  g: { dimension: 'mass', symbol: 'g', toBase: 1 },
  mg: { dimension: 'mass', symbol: 'mg', toBase: 0.001 },
  lb: { dimension: 'mass', symbol: 'lb', toBase: 453.59237 },
  lbs: { dimension: 'mass', symbol: 'lb', toBase: 453.59237 },
  oz: { dimension: 'mass', symbol: 'oz', toBase: 28.349523125 },
  c: { dimension: 'temp', symbol: '°C', toBase: 1 },
  f: { dimension: 'temp', symbol: '°F', toBase: 1 },
  k: { dimension: 'temp', symbol: 'K', toBase: 1 },
  l: { dimension: 'volume', symbol: 'L', toBase: 1 },
  ml: { dimension: 'volume', symbol: 'mL', toBase: 0.001 },
  gal: { dimension: 'volume', symbol: 'gal', toBase: 3.785411784 },
  kb: { dimension: 'data', symbol: 'KB', toBase: 1 / 1024 },
  mb: { dimension: 'data', symbol: 'MB', toBase: 1 },
  gb: { dimension: 'data', symbol: 'GB', toBase: 1024 },
  tb: { dimension: 'data', symbol: 'TB', toBase: 1024 * 1024 }
}

function evaluateUnitAnswer(trimmed: string): QuickAnswer | null {
  const m = /^([+-]?\d+(?:\.\d+)?)\s*°?\s*([a-zA-Z]+)\s+(?:to|in|into|=|->)\s*°?\s*([a-zA-Z]+)$/i.exec(trimmed)
  if (!m) return null
  const amount = Number(m[1])
  const from = UNITS[m[2].toLowerCase()]
  const to = UNITS[m[3].toLowerCase()]
  if (!Number.isFinite(amount) || !from || !to || from.dimension !== to.dimension || from.symbol === to.symbol) {
    return null
  }
  let res: number
  if (from.dimension === 'temp') {
    const c = from.symbol === '°C' ? amount : from.symbol === '°F' ? ((amount - 32) * 5) / 9 : amount - 273.15
    res = to.symbol === '°C' ? c : to.symbol === '°F' ? (c * 9) / 5 + 32 : c + 273.15
  } else {
    res = (amount * from.toBase) / to.toBase
  }
  if (!Number.isFinite(res)) return null
  const formatted = `${Number(res.toPrecision(10))} ${to.symbol}`
  return {
    type: 'unit',
    title: formatted,
    subtitle: `${amount} ${from.symbol} = ${formatted}`,
    value: formatted
  }
}

type Token =
  | { k: 'num'; v: number }
  | { k: 'op'; v: '+' | '-' | '*' | '/' | '%' | '^' }
  | { k: 'lp' }
  | { k: 'rp' }

function evaluateMathAnswer(trimmed: string): QuickAnswer | null {
  const tokens: Token[] = []
  let i = 0
  while (i < trimmed.length) {
    const ch = trimmed[i]
    if (/\s/.test(ch)) {
      i++
      continue
    }
    if (ch === '*' && trimmed[i + 1] === '*') {
      tokens.push({ k: 'op', v: '^' })
      i += 2
      continue
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '%' || ch === '^') {
      tokens.push({ k: 'op', v: ch })
      i++
      continue
    }
    if (ch === '(') {
      tokens.push({ k: 'lp' })
      i++
      continue
    }
    if (ch === ')') {
      tokens.push({ k: 'rp' })
      i++
      continue
    }
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      const m = /^(?:\d+\.?\d*|\.\d+)/.exec(trimmed.slice(i))
      if (!m || trimmed[i + m[0].length] === '.') return null
      tokens.push({ k: 'num', v: Number(m[0]) })
      i += m[0].length
      continue
    }
    return null
  }
  if (tokens.length < 3) return null

  let pos = 0
  let usedOp = false
  const parseAddSub = (): number => {
    let left = parseMulDiv()
    while (pos < tokens.length) {
      const tok = tokens[pos]
      if (tok.k === 'op' && (tok.v === '+' || tok.v === '-')) {
        pos++
        usedOp = true
        const right = parseMulDiv()
        left = tok.v === '+' ? left + right : left - right
      } else {
        break
      }
    }
    return left
  }
  const parseMulDiv = (): number => {
    let left = parsePower()
    while (pos < tokens.length) {
      const tok = tokens[pos]
      if (tok.k === 'op' && (tok.v === '*' || tok.v === '/' || tok.v === '%')) {
        pos++
        usedOp = true
        const right = parsePower()
        if ((tok.v === '/' || tok.v === '%') && right === 0) return NaN
        left = tok.v === '*' ? left * right : tok.v === '/' ? left / right : left % right
      } else {
        break
      }
    }
    return left
  }
  const parsePower = (): number => {
    let base = parsePrimary()
    const tok = tokens[pos]
    if (tok && tok.k === 'op' && tok.v === '^') {
      pos++
      usedOp = true
      base = Math.pow(base, parsePower())
    }
    return base
  }
  const parsePrimary = (): number => {
    const t = tokens[pos++]
    if (!t) throw new Error('eof')
    if (t.k === 'op' && (t.v === '+' || t.v === '-')) {
      const v = parsePrimary()
      return t.v === '-' ? -v : v
    }
    if (t.k === 'num') return t.v
    if (t.k === 'lp') {
      const v = parseAddSub()
      if (tokens[pos++]?.k !== 'rp') throw new Error('paren')
      return v
    }
    throw new Error('token')
  }

  try {
    const result = parseAddSub()
    if (pos !== tokens.length || !usedOp || !Number.isFinite(result)) return null
    const formatted = String(Number(result.toPrecision(12)))
    return { type: 'math', title: formatted, subtitle: `${trimmed} = ${formatted}`, value: formatted }
  } catch {
    return null
  }
}

export function evaluateQuickAnswer(raw: string): QuickAnswer | null {
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 160) return null
  return evaluateColorAnswer(trimmed) || evaluateUnitAnswer(trimmed) || evaluateMathAnswer(trimmed)
}
