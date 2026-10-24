'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { Bar, BarChart, Cell, Label, LabelList, Pie, PieChart, XAxis, YAxis } from 'recharts'

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { ModelChartData } from '@/lib/data/model-chart-types'

type PieChartData = {
  name: string
  label: string
  value: number
  fill: string
}

const monthlyChartConfig = {
  count: {
    label: '购买数量',
    color: 'var(--chart-1)',
  },
  amount: {
    label: '实付金额',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig

const seriesChartConfig = {
  value: {
    label: '模型数量',
  },
  'WARHAMMER 40,000': {
    label: 'WARHAMMER 40,000',
    color: 'var(--chart-3)',
  },
  'THE HORUS HERESY': {
    label: 'THE HORUS HERESY',
    color: 'var(--chart-4)',
  },
  'SPACE MARINE 2': {
    label: 'SPACE MARINE 2',
    color: 'var(--chart-1)',
  },
  'SECRET LEVEL': {
    label: 'SECRET LEVEL',
    color: 'var(--chart-2)',
  },
  未分类: {
    label: '未分类',
    color: 'var(--chart-5)',
  },
} satisfies ChartConfig

const priceRangeChartConfig = {
  value: {
    label: '实付金额',
  },
  '1-200': {
    label: '1-200',
    color: 'var(--chart-3)',
  },
  '200-400': {
    label: '200-400',
    color: 'var(--chart-4)',
  },
  '400+': {
    label: '400以上',
    color: 'var(--chart-5)',
  },
} satisfies ChartConfig

const chartColors = ['var(--chart-3)', 'var(--chart-4)', 'var(--chart-1)', 'var(--chart-2)', 'var(--chart-5)']

export function HomeModelCharts({ data }: { data: ModelChartData }) {
  const [metric, setMetric] = useState<'count' | 'amount'>('count')
  const monthlyData = data.monthly
  const seriesData = toPieData(new Map(data.series.map(({ name, value }) => [name, value])), formatSeriesLabel)
  const priceRangeData = toPieData(new Map(data.priceRanges.map(({ name, value }) => [name, value])), (name) => name)
  const totalModels = seriesData.reduce((sum, item) => sum + item.value, 0)
  const totalAmount = priceRangeData.reduce((sum, item) => sum + item.value, 0)

  return (
    <section className="grid gap-4">
      <Card>
        <CardHeader className="gap-4 sm:flex sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1.5">
            <CardTitle className="text-2xl">月度模型趋势</CardTitle>
            <CardDescription className="text-base">按购买月份统计{monthlyChartConfig[metric].label}。</CardDescription>
          </div>
          <ButtonGroup aria-label="月度趋势指标">
            <Button variant={metric === 'count' ? 'default' : 'outline'} aria-pressed={metric === 'count'} onClick={() => setMetric('count')}>数量</Button>
            <Button variant={metric === 'amount' ? 'default' : 'outline'} aria-pressed={metric === 'amount'} onClick={() => setMetric('amount')}>金额</Button>
          </ButtonGroup>
        </CardHeader>
        <CardContent>
          {monthlyData.length > 0 ? (
            <ChartContainer config={monthlyChartConfig} className="h-[340px] w-full">
              <BarChart accessibilityLayer data={monthlyData} margin={{ top: 28, right: 18, left: 18, bottom: 8 }}>
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={16} className="text-sm" />
                <YAxis hide />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      formatter={(value, name) => {
                        const label = name === 'amount' ? '实付金额' : '购买数量'
                        const displayValue =
                          name === 'amount' && typeof value === 'number'
                            ? formatCurrency(value)
                            : `${value} 个`

                        return (
                          <>
                            <span className="text-muted-foreground">{label}</span>
                            <span className="ml-auto font-mono font-medium tabular-nums">{displayValue}</span>
                          </>
                        )
                      }}
                    />
                  }
                />
                <Bar key={metric} dataKey={metric} fill={`var(--color-${metric})`} radius={0}>
                  <LabelList
                    dataKey={metric}
                    position="top"
                    className="fill-foreground"
                    fontSize={13}
                    formatter={(value) => metric === 'amount' ? formatCompactCurrency(Number(value ?? 0)) : `${value} 个`}
                  />
                </Bar>
              </BarChart>
            </ChartContainer>
          ) : (
            <ChartEmptyState label="暂无月度模型数据" />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <DistributionPieChart
          title="系列分布"
          description="按模型系列统计收藏占比。"
          data={seriesData}
          config={seriesChartConfig}
          emptyLabel="暂无系列数据"
          centerValue={totalModels.toLocaleString('zh-CN')}
          centerLabel="模型总数"
          valueFormatter={(value) => `${value.toLocaleString('zh-CN')} 个`}
        />
        <DistributionPieChart
          title="价格区间"
          description="按实付金额区间汇总金额占比。"
          data={priceRangeData}
          config={priceRangeChartConfig}
          emptyLabel="暂无价格数据"
          centerValue={formatCompactCurrency(totalAmount)}
          centerLabel="总金额"
          valueFormatter={formatCurrency}
        />
      </div>
    </section>
  )
}

function DistributionPieChart({
  title,
  description,
  data,
  config,
  emptyLabel,
  centerValue,
  centerLabel,
  valueFormatter,
}: {
  title: string
  description: string
  data: PieChartData[]
  config: ChartConfig
  emptyLabel: string
  centerValue: string
  centerLabel: string
  valueFormatter: (value: number) => string
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-2xl">{title}</CardTitle>
        <CardDescription className="text-base">{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length > 0 ? (
          <ChartContainer config={config} className="mx-auto h-[320px] w-full">
            <PieChart accessibilityLayer>
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    nameKey="name"
                    hideLabel
                    formatter={(value, name) => (
                      <>
                        <span className="text-muted-foreground">{name}</span>
                        <span className="ml-auto font-mono font-medium tabular-nums">
                          {valueFormatter(Number(value ?? 0))}
                        </span>
                      </>
                    )}
                  />
                }
              />
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={76}
                outerRadius={112}
                strokeWidth={5}
              >
                {data.map((item) => (
                  <Cell key={item.name} fill={item.fill} />
                ))}
                <Label
                  content={({ viewBox }) => {
                    if (viewBox && 'cx' in viewBox && 'cy' in viewBox) {
                      return (
                        <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                          <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-3xl font-bold">
                            {centerValue}
                          </tspan>
                          <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 24} className="fill-muted-foreground text-sm">
                            {centerLabel}
                          </tspan>
                        </text>
                      )
                    }

                    return null
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>
        ) : (
          <ChartEmptyState label={emptyLabel} />
        )}
      </CardContent>
    </Card>
  )
}

function ChartEmptyState({ label }: { label: string }) {
  return <div className="flex h-[320px] items-center justify-center text-sm text-muted-foreground">{label}</div>
}

function toPieData(counts: Map<string, number>, formatLabel: (value: string) => string): PieChartData[] {
  return Array.from(counts, ([name, value], index) => ({
    name,
    label: formatLabel(name),
    value,
    fill: chartColors[index % chartColors.length],
  }))
    .filter((item) => item.value > 0)
    .sort((first, second) => second.value - first.value)
}

function formatSeriesLabel(series: string) {
  if (series === 'WARHAMMER 40,000') return '40K'
  if (series === 'THE HORUS HERESY') return 'HERESY'
  if (series === 'SPACE MARINE 2') return 'SM2'
  if (series === 'SECRET LEVEL') return 'SECRET'
  return series.length > 10 ? `${series.slice(0, 10)}...` : series
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat('zh-CN', {
    style: 'currency',
    currency: 'CNY',
    maximumFractionDigits: 2,
  }).format(value)
}

function formatCompactCurrency(value: number) {
  if (value >= 10000) return `¥${(value / 10000).toFixed(1)}万`
  if (value >= 1000) return `¥${(value / 1000).toFixed(1)}k`
  return `¥${Math.round(value)}`
}
