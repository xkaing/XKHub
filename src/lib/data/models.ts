import type { ModelItem } from '../../types/index'

export function normalizeModelSeries(value: string | null) {
  const series = value?.trim().toUpperCase()
  if (!series) return null

  const seriesMap: Record<string, string> = {
    'WARHAMMER 40K': 'WARHAMMER 40,000',
    荷鲁斯之乱: 'THE HORUS HERESY',
    星际战士2: 'SPACE MARINE 2',
    秘密关卡: 'SECRET LEVEL',
  }

  return seriesMap[series] ?? series
}

export function parseTags(value: string) {
  return value
    .split(/[,，\n]/)
    .map((tag) => tag.trim())
    .filter(Boolean)
}

export function isValidProductUrl(value: string) {
  if (!value.trim()) return true
  if (/\s/.test(value.trim())) return false
  try {
    const url = new URL(value.trim())
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
  } catch {
    return false
  }
}

export function getModelSummary(items: ModelItem[]) {
  const totalOriginal = items.reduce((sum, item) => sum + (item.originalPrice ?? 0), 0)
  const totalPrepaid = items.reduce((sum, item) => sum + (item.status === 'preorder' ? item.purchasePrice ?? 0 : 0), 0)
  const totalPaid = items.reduce((sum, item) => sum + (item.status !== 'preorder' ? item.purchasePrice ?? 0 : 0), 0)
  const totalDiscount = totalOriginal - totalPaid - totalPrepaid
  const seriesCounts = Array.from(
    items.reduce((counts, item) => {
      const series = normalizeModelSeries(item.series) ?? '未分类'
      counts.set(series, (counts.get(series) ?? 0) + 1)
      return counts
    }, new Map<string, number>())
  )
    .map(([name, count]) => ({ name, count }))
    .sort((first, second) => second.count - first.count || first.name.localeCompare(second.name, 'zh-CN'))

  return {
    totalCount: items.length,
    ownedCount: items.filter((item) => item.status === 'owned').length,
    giftedCount: items.filter((item) => item.status === 'gifted').length,
    preorderCount: items.filter((item) => item.status === 'preorder').length,
    totalOriginal,
    totalPaid,
    totalPrepaid,
    totalDiscount,
    seriesCounts,
  }
}
