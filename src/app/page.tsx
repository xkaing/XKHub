import { ArrowDown, Box, Trophy } from 'lucide-react'
import { PublicShell } from '@/components/public-shell'
import { Button } from '@/components/ui/button'

export default function Home() {
  return (
    <PublicShell>
      <section className="flex min-h-[55vh] flex-col justify-center py-14 sm:py-24">
        <p className="mb-6 text-xs font-semibold tracking-[0.24em] text-muted-foreground">XKAI / PERSONAL SPACE</p>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-6xl lg:text-7xl">收藏热爱，<br /><span className="text-primary dark:text-teal-400">记录日常。</span></h1>
        <p className="mt-7 max-w-lg text-base leading-8 text-muted-foreground sm:text-lg">这里是潇凯的个人空间。从战锤模型到 PlayStation 奖杯，把喜欢的事物与走过的旅程，慢慢收集起来。</p>
        <div className="mt-9"><Button asChild variant="outline" className="gap-3"><a href="#collections">看看这里<ArrowDown className="size-4" /></a></Button></div>
      </section>
      <section id="collections" className="scroll-mt-8 border-t py-12 sm:py-16" aria-labelledby="collections-title">
        <div className="mb-8 flex items-baseline justify-between gap-4"><h2 id="collections-title" className="text-xl font-semibold">我的兴趣收藏</h2><span className="text-xs tracking-widest text-muted-foreground">COLLECTIONS</span></div>
        <div className="grid gap-6 md:grid-cols-2">
          <article className="border bg-card p-7 sm:p-9"><Box className="mb-10 size-7 text-primary dark:text-teal-400" strokeWidth={1.5} /><p className="mb-3 text-xs tracking-widest text-muted-foreground">01 / WARHAMMER</p><h3 className="text-2xl font-semibold">微缩世界，宏大故事。</h3><p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">收藏战锤里的角色与阵营，记录每一件模型从期待到入库的过程。</p></article>
          <article className="border bg-card p-7 sm:p-9"><Trophy className="mb-10 size-7 text-primary dark:text-teal-400" strokeWidth={1.5} /><p className="mb-3 text-xs tracking-widest text-muted-foreground">02 / PLAYSTATION</p><h3 className="text-2xl font-semibold">每座奖杯，都是回忆。</h3><p className="mt-4 max-w-md text-sm leading-7 text-muted-foreground">从第一次探索到白金时刻，留下游戏中的投入、发现与成就。</p></article>
        </div>
      </section>
    </PublicShell>
  )
}
