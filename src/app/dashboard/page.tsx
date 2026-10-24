import { requireAdmin } from '@/lib/auth/server'
import Link from 'next/link'

import { AppShell } from '@/components/app-shell'
import { HomeModelCharts } from '@/components/home/model-charts'
import { PageHeader } from '@/components/page-header'
import { Button } from '@/components/ui/button'
import { getModelChartData } from '@/lib/data/models.server'

export default async function Dashboard() {
  await requireAdmin('/dashboard')
  const data = await getModelChartData()

  return (
    <AppShell>
      <PageHeader
        eyebrow="XKHub"
        title="个人数据总览"
        description="记录模型收藏，查看购买趋势与 PSN 奖杯进度。"
      />
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline"><Link href="/models">模型收藏</Link></Button>
        <Button asChild variant="outline"><Link href="/games">PSN 奖杯</Link></Button>
      </div>
      <HomeModelCharts data={data} />
    </AppShell>
  )
}
