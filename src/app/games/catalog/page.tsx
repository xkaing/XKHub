import Link from 'next/link'
import { AppShell } from '@/components/app-shell'
import { CatalogCredit, GameCatalogResults } from '@/components/games/game-catalog-results'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { requireAdmin } from '@/lib/auth/server'
import { MAX_CATALOG_QUERY, RawgError, type CatalogGame } from '@/lib/data/rawg'
import { isRawgConfigured, rawgCatalog } from '@/lib/data/rawg.server'

const messages = {
  configuration: 'RAWG 尚未配置或密钥无效，请检查服务器环境变量。',
  query: '请输入至少 2 个字母、数字或汉字，最多 72 个字符。',
  rate_limit: '查询太频繁，请稍后再试。',
  upstream: '暂时无法访问 RAWG，请稍后重试。',
  not_found: 'RAWG 搜索暂时不可用，请稍后重试。',
}

export default async function GameCatalogPage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[] }>
}) {
  await requireAdmin('/games/catalog')
  const { q } = await searchParams
  const query = typeof q === 'string' ? q.trim() : ''
  const configured = isRawgConfigured()
  let results: CatalogGame[] | null = null
  let error: string | null = configured ? null : messages.configuration
  if (configured && query) {
    try {
      results = await rawgCatalog.search(query)
    } catch (cause) {
      error = messages[cause instanceof RawgError ? cause.code : 'upstream']
    }
  }

  return (
    <AppShell>
      <PageHeader eyebrow="Games / RAWG" badge="PS5" title="查游戏"
        description="搜索 PlayStation 5 游戏资料。不需要先在 PSN 玩过，也不会修改奖杯或时长。" />
      <div>
        <Button asChild variant="outline" size="sm"><Link href="/games">返回 PSN 奖杯</Link></Button>
      </div>
      <Card>
        <CardHeader><CardTitle>游戏目录</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <form action="/games/catalog" method="get" className="space-y-2">
            <label htmlFor="game-query" className="text-sm font-medium">游戏名称</label>
            <div className="flex items-center gap-3">
              <Input id="game-query" name="q" type="search" defaultValue={query.slice(0, MAX_CATALOG_QUERY)}
                placeholder="例如：黑神话：悟空、Stellar Blade" required minLength={2} maxLength={MAX_CATALOG_QUERY} />
              <Button type="submit" disabled={!configured}>搜索</Button>
            </div>
          </form>
          {error && <p role="alert" className="border p-3 text-sm text-muted-foreground">{error}</p>}
          {results?.length === 0 && (
            <p className="border border-dashed p-4 text-sm text-muted-foreground">没找到 PS5 游戏。可以试试英文原名或缩短关键词。</p>
          )}
          {results && results.length > 0 && (
            <>
              <p className="text-sm text-muted-foreground">显示 {results.length} 条结果</p>
              <GameCatalogResults games={results} />
            </>
          )}
          <CatalogCredit />
        </CardContent>
      </Card>
    </AppShell>
  )
}
