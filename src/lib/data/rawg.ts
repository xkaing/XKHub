const API = 'https://api.rawg.io/api/games'
export const PS5_PLATFORM = 187
export const MAX_CATALOG_QUERY = 72
const PAGE_SIZE = 16
const aliases = [
  { title: 'Black Myth: Wukong', slug: 'black-myth-wukong', labels: ['黑神话：悟空', '黑神话悟空', '黑神話悟空'] },
  { title: 'Stellar Blade', slug: 'stellar-blade', labels: ['剑星', '劍星'] },
  { title: 'Grand Theft Auto VI', slug: 'grand-theft-auto-vi', labels: ['GTA 6', 'GTA6', 'GTA VI'] },
]

export type CatalogGame = {
  id: number
  title: string
  localizedTitle: string | null
  coverUrl: string | null
  sourceUrl: string | null
  genres: string[]
  ps5Date: string | null
  gameDate: string | null
}
export type CatalogDetail = CatalogGame & { description: string | null }

export class RawgError extends Error {
  readonly code: 'configuration' | 'query' | 'rate_limit' | 'not_found' | 'upstream'
  constructor(code: RawgError['code']) {
    super(code)
    this.code = code
  }
}

function aliasKey(value: string) {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')
}

export function prepareCatalogQuery(value: string) {
  const clean = value.normalize('NFKC').trim().replace(/\s+/gu, ' ')
  if (clean.length > MAX_CATALOG_QUERY || /\p{C}/u.test(clean) || (clean.match(/[\p{L}\p{N}]/gu)?.length ?? 0) < 2) {
    throw new RawgError('query')
  }
  return aliases.find(({ labels }) => labels.some((label) => aliasKey(label) === aliasKey(clean)))?.title ?? clean
}

const obj = (x: unknown) =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? x as Record<string, unknown> : null
const arr = (x: unknown): unknown[] => Array.isArray(x) ? x : []
const str = (x: unknown) => typeof x === 'string' && x.trim() ? x.trim() : null
const date = (x: unknown) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) ? x : null

function cover(value: unknown) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return url.origin === 'https://media.rawg.io' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

export function parseCatalogGame(value: unknown): CatalogGame | null {
  const row = obj(value)
  const id = row?.id
  const title = str(row?.name)
  if (!row || typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1 || !title) throw new RawgError('upstream')
  const platform = arr(row.platforms).map(obj).find((entry) => obj(entry?.platform)?.id === PS5_PLATFORM)
  if (!platform) return null
  const slug = str(row.slug)
  return {
    id,
    title,
    localizedTitle: aliases.find((alias) => alias.slug === slug || aliasKey(alias.title) === aliasKey(title))
      ?.labels.find((label) => /\p{Script=Han}/u.test(label)) ?? null,
    coverUrl: cover(row.background_image),
    sourceUrl: slug && /^[a-z\d-]+$/i.test(slug) ? `https://rawg.io/games/${slug}` : null,
    genres: [...new Set(arr(row.genres).flatMap((genre) => str(obj(genre)?.name) ?? []))].slice(0, 3),
    ps5Date: date(platform.released_at),
    gameDate: date(row.released),
  }
}

export function parseCatalogGames(payload: unknown): CatalogGame[] {
  const rows = obj(payload)?.results
  if (!Array.isArray(rows)) throw new RawgError('upstream')
  const games = new Map<number, CatalogGame>()
  for (const row of rows) {
    const game = parseCatalogGame(row)
    if (game && !games.has(game.id)) games.set(game.id, game)
  }
  return [...games.values()]
}

export function createRawgCatalog(apiKey: string | undefined, fetcher: typeof fetch = fetch) {
  const key = apiKey?.trim()
  const cache = new Map<string, { expires: number; value: CatalogGame[] | CatalogDetail }>()
  const pending = new Map<string, Promise<CatalogGame[] | CatalogDetail>>()
  let cooldown = 0

  async function load<T extends CatalogGame[] | CatalogDetail>(
    cacheKey: string, url: URL, parse: (value: unknown) => T,
  ) {
    if (!key) throw new RawgError('configuration')
    const cached = cache.get(cacheKey)
    if (cached && cached.expires > Date.now()) return cached.value as T
    const inFlight = pending.get(cacheKey)
    if (inFlight) return inFlight as Promise<T>
    if (cooldown > Date.now() || pending.size >= 4) throw new RawgError('rate_limit')
    url.searchParams.set('key', key)

    const operation = (async () => {
      try {
        const response = await fetcher(url, {
          headers: { Accept: 'application/json' },
          redirect: 'error',
          cache: 'no-store',
          signal: AbortSignal.timeout(6000),
        })
        if (response.status === 401 || response.status === 403) throw new RawgError('configuration')
        if (response.status === 404) throw new RawgError('not_found')
        if (response.status === 429) {
          const header = response.headers.get('Retry-After')
          const seconds = header && /^\d+$/.test(header) ? Number(header) : 10
          cooldown = Date.now() + Math.min(120, Math.max(1, seconds)) * 1000
          throw new RawgError('rate_limit')
        }
        if (!response.ok) throw new RawgError('upstream')
        const value = parse(await response.json())
        cache.delete(cacheKey)
        if (cache.size >= 64) {
          const oldest = cache.keys().next().value
          if (oldest !== undefined) cache.delete(oldest)
        }
        cache.set(cacheKey, { value, expires: Date.now() + (Array.isArray(value) && !value.length ? 60_000 : 900_000) })
        return value
      } catch (error) {
        throw error instanceof RawgError ? error : new RawgError('upstream')
      }
    })().finally(() => { pending.delete(cacheKey) })
    pending.set(cacheKey, operation)
    return operation
  }

  return {
    async search(query: string) {
      const term = prepareCatalogQuery(query)
      const url = new URL(API)
      url.search = new URLSearchParams({ search: term, platforms: String(PS5_PLATFORM), page_size: String(PAGE_SIZE) }).toString()
      return load(`search:${term.toLowerCase()}`, url, parseCatalogGames)
    },
    async detail(id: string) {
      if (!/^[1-9]\d{0,14}$/.test(id)) throw new RawgError('not_found')
      return load(`detail:${id}`, new URL(`${API}/${id}`), (data): CatalogDetail => {
        const game = parseCatalogGame(data)
        if (!game || String(game.id) !== id) throw new RawgError('not_found')
        return { ...game, description: str(obj(data)?.description_raw) }
      })
    },
  }
}
