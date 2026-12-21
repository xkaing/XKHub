import Image from 'next/image'
import Link from 'next/link'
import { Badge } from '@/components/ui/badge'
import type { CatalogGame } from '@/lib/data/rawg'

export function CatalogCredit() {
  return (
    <p className="text-xs text-muted-foreground">
      游戏资料与图片来自 <a href="https://rawg.io/" target="_blank" rel="noreferrer" className="underline">RAWG</a>。
      地区价格、语言与版本以 PlayStation Store 为准。
    </p>
  )
}

export function GameCatalogFacts({ game }: { game: CatalogGame }) {
  return (
    <>
      {game.localizedTitle && game.localizedTitle !== game.title && (
        <p className="text-sm text-muted-foreground">{game.title}</p>
      )}
      <div className="flex flex-wrap gap-1">
        <Badge variant="secondary">PS5</Badge>
        {game.genres.map((genre) => <Badge key={genre} variant="outline">{genre}</Badge>)}
      </div>
      <p className="text-sm text-muted-foreground">
        {game.ps5Date ? `PS5 发售日：${game.ps5Date}`
          : game.gameDate ? `游戏发售日（不分平台）：${game.gameDate}` : '暂无发售信息'}
      </p>
    </>
  )
}

export function GameCatalogCover({ game }: { game: CatalogGame }) {
  return (
    <div className="relative aspect-video w-24 shrink-0 overflow-hidden bg-muted sm:w-32">
      {game.coverUrl ? (
        <Image src={game.coverUrl} alt="" fill unoptimized sizes="128px" className="object-cover" />
      ) : (
        <span className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">暂无图片</span>
      )}
    </div>
  )
}

export function GameCatalogResults({ games }: { games: CatalogGame[] }) {
  return (
    <ul className="grid gap-3 xl:grid-cols-2">
      {games.map((game) => (
        <li key={game.id} className="flex items-start gap-4 border p-4">
          <GameCatalogCover game={game} />
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="break-words font-semibold">
              <Link className="underline-offset-4 hover:underline focus-visible:underline"
                href={`/games/catalog/${game.id}`}>{game.localizedTitle || game.title}</Link>
            </h2>
            <GameCatalogFacts game={game} />
          </div>
        </li>
      ))}
    </ul>
  )
}
