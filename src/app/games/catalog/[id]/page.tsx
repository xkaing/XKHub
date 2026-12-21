import Link from 'next/link'
import { AppShell } from '@/components/app-shell'
import { CatalogCredit, GameCatalogCover, GameCatalogFacts } from '@/components/games/game-catalog-results'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { requireAdmin } from '@/lib/auth/server'
import { RawgError, type CatalogDetail } from '@/lib/data/rawg'
import { rawgCatalog } from '@/lib/data/rawg.server'

export default async function CatalogDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin(/^[1-9]\d{0,14}$/.test(id) ? `/games/catalog/${id}` : '/games/catalog')
  let game: CatalogDetail | null = null
  let error: string | null = null
  try {
    game = await rawgCatalog.detail(id)
  } catch (cause) {
    const code = cause instanceof RawgError ? cause.code : 'upstream'
    error = code === 'not_found' ? '找不到这条 PS5 游戏记录。'
      : code === 'configuration' ? 'RAWG 尚未配置或密钥无效。'
        : code === 'rate_limit' ? '查询太频繁，请稍后再试。' : '暂时无法访问 RAWG，请稍后重试。'
  }

  return (
    <AppShell>
      <PageHeader eyebrow="Games / RAWG" badge="PS5" title={game?.localizedTitle || game?.title || '游戏详情'} />
      <div>
        <Button asChild variant="outline" size="sm"><Link href="/games/catalog">返回搜索</Link></Button>
      </div>
      <Card>
        <CardContent className="space-y-5 pt-4">
          {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}
          {game && (
            <>
              <div className="flex items-start gap-4">
                <GameCatalogCover game={game} />
                <div className="space-y-2"><GameCatalogFacts game={game} /></div>
              </div>
              <p className="whitespace-pre-line text-sm leading-7">{game.description || 'RAWG 暂无简介。'}</p>
              {game.sourceUrl && <a className="text-sm underline" href={game.sourceUrl}
                target="_blank" rel="noreferrer">在 RAWG 查看原条目</a>}
            </>
          )}
          <CatalogCredit />
        </CardContent>
      </Card>
    </AppShell>
  )
}
